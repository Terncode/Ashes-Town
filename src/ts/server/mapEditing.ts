import { PONY_TYPE, SECOND } from '../common/constants';
import {
	changeTileTool, changeWallsTool, cloneEntitiesTool, colorEntitiesTool, createAnEntity, moveEntitiesTool,
	placeableHouseEntitiesMap, placeEntitiesTool, removeEntitiesTool, walls, wallTypesEntities
} from '../common/entities';
import { moveOnlyEntities, tools } from '../common/entities/entitiesCategories';
import { isEditable } from '../common/entities/entityUtils';
import { entities as entityDescriptors } from '../common/entities/register';
import {
	editableWallsHouse, EntityState, HistoryActionResult, houseTiles, isValidModTile, MapFlags, RoleState, ServerFlags, TileType,
	tileTypeNames, WallType
} from '../common/interfaces/interfaces';
import { mockPaletteManager } from '../common/paletteManager';
import { roundPositionX, roundPositionY } from '../common/positionUtils';
import { getRegionUnsafe } from '../common/region';
import { getTile } from '../common/tileUtils';
import { clamp, hasFlag, includes } from '../common/utils';
import { saySystemLocalized } from './chat';
import {
	lCannotRedo, lCannotUndo, lHouseLocked, lNotAllowedToChange, lNothingToRedo, lNothingToUndo, lTooManyObjects,
	lTooManyWalls, lWaitAfterLargeEdit
} from './localization/langServerActions';
import { bindMapUndoRedo, holdItem, isHoldingArr } from './playerUtils';
import { IClient, ServerEntity, ServerMap } from './serverInterfaces';
import {
	addMapEditCooldown, decrementEditableEntitiesCount, getWallsCount, getWallType, incrementEditableEntitiesCount,
	isMapEditCooled, isOutsideEditableArea, moveEntity, setWall
} from './serverMap';

type EditFlag = MapFlags.EditableEntities | MapFlags.EditableTiles | MapFlags.EditableWalls;
type ObjectEdit = 'move' | 'remove' | 'replace';
type ApplyEdit = (client: IClient, isUndo: boolean) => HistoryActionResult;

interface ObjectLook {
	type: number;
	state: EntityState;
	options: ServerEntity['options'];
	serverFlags: ServerFlags | undefined;
}

interface TileChange {
	x: number;
	y: number;
	from: TileType;
	to: TileType;
}

interface WallChange {
	x: number;
	y: number;
	isXAxis: boolean;
	from: WallType;
	to: WallType;
}

const FREE_TILES = 16;
const FREE_WALLS = 4;
const COOLDOWN_BASE = SECOND / 4;
const COOLDOWN_PER_TILE = 10;
const COOLDOWN_PER_WALL = 50;
const MAX_COOLDOWN = SECOND * 10;
const LATE_MESSAGE_TIME = SECOND * 5;

const PLACE_TOOLS = [placeEntitiesTool.type, cloneEntitiesTool.type, removeEntitiesTool.type];
const REMOVE_TOOLS = [removeEntitiesTool.type];
const MOVE_TOOLS = [moveEntitiesTool.type, placeEntitiesTool.type, removeEntitiesTool.type];
const REPLACE_TOOLS = [colorEntitiesTool.type];
const TILE_TOOLS = [changeTileTool.type];
const WALL_TOOLS = [changeWallsTool.type];

const KEPT_STATE = EntityState.Editable | EntityState.FacingRight | EntityState.OverrideZ;

export function holdTool(client: IClient, type: number) {
	if (client.dead || client.isSwitchingMap)
		return;

	if (!tools.some(tool => tool.type === type))
		return client.reporter.danger('Tried to hold invalid tool', `type: ${type}`);

	holdItem(client.pony, type);
}

export function undoRedo(client: IClient, isRedo: boolean) {
	if (client.dead || client.isSwitchingMap)
		return;

	const { mapUndo } = client;
	const hadEntry = !!mapUndo && (isRedo ? mapUndo.redo(client) : mapUndo.undo(client));

	if (!hadEntry) {
		saySystemLocalized(client, isRedo ? lNothingToRedo : lNothingToUndo);
	}
}

export function shouldEditTiles(client: IClient) {
	return hasFlag(client.map.flags, MapFlags.EditableTiles) || (isMapEditor(client) && isHoldingArr(client, TILE_TOOLS));
}

export function placeObject(client: IClient, x: number, y: number, type: number, flags: ServerFlags) {
	const { map } = client;

	if (!canEditMap(client, MapFlags.EditableEntities) || !isHoldingArr(client, PLACE_TOOLS))
		return;

	const positionX = roundPositionX(x);
	const positionY = roundPositionY(y);

	if (!canUseObjectType(client, type) || isOutsideEditableArea(positionX, positionY, map))
		return client.reporter.danger('Tried to place invalid object', `type: ${type} x: ${x} y: ${y}`);

	if (!hasRoomForObject(client))
		return;

	const entity: ServerEntity = createAnEntity(type, 0, positionX, positionY, {}, mockPaletteManager, map.world);
	entity.state |= EntityState.Editable;

	if (isMapEditor(client) && flags) {
		entity.serverFlags = (entity.serverFlags || 0) | flags;
	}

	addObject(map, entity);
	addToHistory(client, MapFlags.EditableEntities, 0, (client, isUndo) =>
		isUndo ? takeObject(client, map, entity) : returnObject(client, map, entity, true));
}

export function removeObject(client: IClient, entityId: number) {
	const { map } = client;

	if (!canEditMap(client, MapFlags.EditableEntities) || !isHoldingArr(client, REMOVE_TOOLS))
		return;

	const entity = findObject(map, entityId);

	if (!entity)
		return;

	if (entity.options?.ownershipCRC)
		return map.world.serverServices.services.temporaryEntities.removeFireEntity(client, entity);

	if (!canChangeObject(client, entity, 'remove'))
		return reportInvalidTarget(client, entity, 'remove');

	if (deleteObject(map, entity)) {
		addToHistory(client, MapFlags.EditableEntities, 0, (client, isUndo) =>
			isUndo ? returnObject(client, map, entity, false) : takeObject(client, map, entity));
	}
}

export function moveObject(client: IClient, entityId: number, x: number, y: number) {
	const { map } = client;

	if (!canEditMap(client, MapFlags.EditableEntities) || !isHoldingArr(client, MOVE_TOOLS))
		return;

	const entity = findObject(map, entityId);

	if (!entity)
		return;

	if (!canChangeObject(client, entity, 'move'))
		return reportInvalidTarget(client, entity, 'move');

	const from = { x: entity.x, y: entity.y };
	const to = { x: roundPositionX(x), y: roundPositionY(y) };

	if (isOutsideEditableArea(to.x, to.y, map))
		return client.reporter.danger('Tried to move object outside of the editable area', `x: ${x} y: ${y}`);

	if (from.x === to.x && from.y === to.y)
		return;

	moveEntity(entity, to.x, to.y, map);
	addToHistory(client, MapFlags.EditableEntities, 0, (client, isUndo) => changeExisting(client, map, entity, 'move', () => {
		const target = isUndo ? from : to;
		moveEntity(entity, target.x, target.y, map);
	}));
}

export function replaceObject(client: IClient, entityId: number, type: number, flags: ServerFlags) {
	const { map } = client;

	if (!canEditMap(client, MapFlags.EditableEntities) || !isHoldingArr(client, REPLACE_TOOLS))
		return;

	const entity = findObject(map, entityId);

	if (!entity)
		return;

	if (!canChangeObject(client, entity, 'replace'))
		return reportInvalidTarget(client, entity, 'replace');

	if (!canUseObjectType(client, type))
		return client.reporter.danger('Tried to replace object with invalid type', `type: ${type}`);

	if (entity.type === type)
		return;

	const created: ServerEntity = createAnEntity(type, 0, entity.x, entity.y, {}, mockPaletteManager, map.world);
	const options = entity.options && { ...entity.options };
	const from: ObjectLook = { type: entity.type, state: entity.state, options, serverFlags: entity.serverFlags };
	const to: ObjectLook = {
		type,
		state: created.state | (entity.state & KEPT_STATE),
		options,
		serverFlags: isMapEditor(client) && flags ? ((entity.serverFlags || 0) | flags) : entity.serverFlags,
	};

	setObjectLook(map, entity, to);
	addToHistory(client, MapFlags.EditableEntities, 0, (client, isUndo) => {
		if (!isUndo && !canUseObjectType(client, type))
			return refuseChange(client);

		return changeExisting(client, map, entity, 'replace', () => setObjectLook(map, entity, isUndo ? from : to));
	});
}

export function changeTiles(client: IClient, startX: number, startY: number, numX: number, numY: number, type: TileType) {
	const { map } = client;

	if (!canEditMap(client, MapFlags.EditableTiles) || !isHoldingArr(client, TILE_TOOLS))
		return;

	const isValidArea = [startX, startY, numX, numY].every(Number.isInteger) &&
		startX >= 0 && startY >= 0 && startX < map.width && startY < map.height && numX > 0 && numY > 0;

	if (!isValidArea || !canUseTileType(client, type))
		return client.reporter.danger('Tried to change invalid tiles', `${[startX, startY, numX, numY].join(', ')} type: ${type}`);

	const endX = Math.min(startX + numX, map.width);
	const endY = Math.min(startY + numY, map.height);
	const planned: TileChange[] = [];

	for (let y = startY; y < endY; y++) {
		for (let x = startX; x < endX; x++) {
			const from = getTile(map, x, y);

			if (from !== type) {
				planned.push({ x, y, from, to: type });
			}
		}
	}

	if (isWaiting(client, getTilesCooldown(planned.length)))
		return;

	const changes = applyTiles(map, planned, false);

	if (changes.length) {
		const cooldown = getTilesCooldown(changes.length);
		startCooldown(client, cooldown);
		addToHistory(client, MapFlags.EditableTiles, cooldown, (client, isUndo) => {
			if (!isUndo && !canUseTileType(client, type))
				return refuseChange(client);

			return applyTiles(map, changes, isUndo).length ? HistoryActionResult.Success : HistoryActionResult.Fail;
		});
	}
}

export function changeWall(client: IClient, x: number, y: number, isXAxis: boolean, type: WallType) {
	changeWallLine(client, x, y, 1, isXAxis, type);
}

export function changeWalls(client: IClient, startX: number, startY: number, endX: number, endY: number, type: WallType) {
	const isXAxis = startY === endY;
	const length = isXAxis ? Math.abs(endX - startX) : Math.abs(endY - startY);

	if (!length || (!isXAxis && startX !== endX))
		return client.reporter.danger('Tried to change invalid walls', [startX, startY, endX, endY].join(', '));

	changeWallLine(client, Math.min(startX, endX), Math.min(startY, endY), length, isXAxis, type);
}

function changeWallLine(client: IClient, x: number, y: number, length: number, isXAxis: boolean, type: WallType) {
	const { map } = client;

	if (!canEditMap(client, MapFlags.EditableWalls) || !isHoldingArr(client, WALL_TOOLS))
		return;

	const endX = isXAxis ? x + length : x;
	const endY = isXAxis ? y : y + length;
	const isValidLine = [x, y, length].every(Number.isInteger) && x >= 0 && y >= 0 && endX <= map.width && endY <= map.height;

	if (!isValidLine || !canUseWallType(client, type))
		return client.reporter.danger('Tried to change invalid walls', `${[x, y, endX, endY].join(', ')} type: ${type}`);

	const planned: WallChange[] = [];

	for (let i = 0; i < length; i++) {
		const wallX = isXAxis ? x + i : x;
		const wallY = isXAxis ? y : y + i;
		const from = getWallType(map, wallX, wallY, isXAxis);

		if (from !== type) {
			planned.push({ x: wallX, y: wallY, isXAxis, from, to: type });
		}
	}

	if (!hasRoomForWalls(client, planned, false) || isWaiting(client, getWallsCooldown(planned.length)))
		return;

	const changes = applyWalls(map, planned, false);

	if (changes.length) {
		const cooldown = getWallsCooldown(changes.length);
		startCooldown(client, cooldown);
		addToHistory(client, MapFlags.EditableWalls, cooldown, (client, isUndo) => {
			if (!isUndo && !canUseWallType(client, type))
				return refuseChange(client);

			if (!hasRoomForWalls(client, changes, isUndo))
				return HistoryActionResult.Cooled;

			return applyWalls(map, changes, isUndo).length ? HistoryActionResult.Success : HistoryActionResult.Fail;
		});
	}
}

function isMapEditor(client: IClient) {
	return !!client.map.world.featureFlags.editor && client.mod >= RoleState.Admin;
}

function canEditMap(client: IClient, flag: EditFlag) {
	const { map, party } = client;

	if (client.dead || client.isSwitchingMap)
		return false;

	if (!hasFlag(map.flags, flag) && !isMapEditor(client)) {
		if (Date.now() - client.lastMapSwitch > LATE_MESSAGE_TIME) {
			client.reporter.danger('Tried to edit map that is not editable', `map: ${map.id}`);
		}
		return false;
	}

	if (map.editingLocked && party && party.leader !== client) {
		saySystemLocalized(client, lHouseLocked);
		return false;
	}

	return true;
}

function canUseObjectType(client: IClient, type: number) {
	if (isMapEditor(client))
		return type > 0 && type !== PONY_TYPE && !!entityDescriptors[type] && !includes(wallTypesEntities, type);

	return placeableHouseEntitiesMap.has(type);
}

function canUseTileType(client: IClient, type: TileType) {
	if (isMapEditor(client))
		return isValidModTile(type) && !!tileTypeNames[type] && tileTypeNames[type] !== 'null';

	return houseTiles.some(tile => tile.type === type);
}

function canUseWallType(client: IClient, type: WallType) {
	return type === WallType.None || (isMapEditor(client) ? !!walls[type] : editableWallsHouse.some(wall => wall.type === type));
}

function canChangeObject(client: IClient, entity: ServerEntity, edit: ObjectEdit) {
	const isMoveOnly = includes(moveOnlyEntities, entity.type);

	if (entity.client || entity.type === PONY_TYPE || includes(wallTypesEntities, entity.type) || entity.options?.ownershipCRC)
		return false;

	if (isMoveOnly && edit !== 'move')
		return false;

	if (isMapEditor(client))
		return true;

	const hasEditableOption = !!entity.options?.editable;

	if (!hasFlag(entity.state, EntityState.Editable) && !hasEditableOption)
		return false;

	return !!isEditable(entity) || isMoveOnly || (edit === 'remove' && hasEditableOption);
}

function reportInvalidTarget(client: IClient, entity: ServerEntity, edit: ObjectEdit) {
	client.reporter.danger(`Tried to ${edit} object that is not editable`, `id: ${entity.id} type: ${entity.type}`);
}

function isOnMap(map: ServerMap, entity: ServerEntity) {
	const { region } = entity;
	return map.world.getEntityById(entity.id) === entity && !!region && getRegionUnsafe(map, region.x, region.y) === region;
}

function findObject(map: ServerMap, entityId: number) {
	const entity = map.world.getEntityById(entityId);
	return entity && isOnMap(map, entity) ? entity : undefined;
}

function hasRoomForObject(client: IClient) {
	const { map } = client;

	if (hasFlag(map.flags, MapFlags.EditableEntities) && map.editableEntitiesCount >= map.editableObjectLimits) {
		saySystemLocalized(client, lTooManyObjects);
		return false;
	}

	return true;
}

function hasRoomForWalls(client: IClient, changes: WallChange[], isUndo: boolean) {
	const { map } = client;
	const limit = map.editableWallLimits;

	if (limit === undefined || !hasFlag(map.flags, MapFlags.EditableWalls))
		return true;

	const added = changes.filter(({ x, y, isXAxis, from, to }) =>
		(isUndo ? from : to) !== WallType.None && getWallType(map, x, y, isXAxis) === WallType.None).length;

	if (added && (getWallsCount(map) || 0) + added > limit) {
		saySystemLocalized(client, lTooManyWalls);
		return false;
	}

	return true;
}

function addObject(map: ServerMap, entity: ServerEntity) {
	entity.id = 0;
	map.world.addEntity(entity, map);
	incrementEditableEntitiesCount(map, entity);
}

function deleteObject(map: ServerMap, entity: ServerEntity) {
	if (!map.world.removeEntity(entity, map))
		return false;

	decrementEditableEntitiesCount(map, entity);
	return true;
}

function setObjectLook(map: ServerMap, entity: ServerEntity, { type, state, options, serverFlags }: ObjectLook) {
	const replacement: ServerEntity = createAnEntity(type, 0, entity.x, entity.y, {}, mockPaletteManager, map.world);
	replacement.state = state;
	replacement.options = options && { ...options };
	replacement.serverFlags = serverFlags;
	decrementEditableEntitiesCount(map, entity);
	map.world.replaceEntity(entity, replacement, map);
	incrementEditableEntitiesCount(map, entity);
}

function changeExisting(client: IClient, map: ServerMap, entity: ServerEntity, edit: ObjectEdit, change: () => void) {
	if (!isOnMap(map, entity))
		return HistoryActionResult.Fail;

	if (!canChangeObject(client, entity, edit))
		return refuseChange(client);

	change();
	return HistoryActionResult.Success;
}

function takeObject(client: IClient, map: ServerMap, entity: ServerEntity) {
	return changeExisting(client, map, entity, 'remove', () => deleteObject(map, entity));
}

function returnObject(client: IClient, map: ServerMap, entity: ServerEntity, checkType: boolean) {
	if (isOnMap(map, entity))
		return HistoryActionResult.Fail;

	if (checkType && !canUseObjectType(client, entity.type))
		return refuseChange(client);

	if (!hasRoomForObject(client))
		return HistoryActionResult.Cooled;

	addObject(map, entity);
	return HistoryActionResult.Success;
}

function applyTiles(map: ServerMap, changes: TileChange[], isUndo: boolean) {
	return changes.filter(({ x, y, from, to }) => {
		const before = getTile(map, x, y);
		map.world.setTile(map, x, y, isUndo ? from : to);
		return getTile(map, x, y) !== before;
	});
}

function applyWalls(map: ServerMap, changes: WallChange[], isUndo: boolean) {
	return changes.filter(({ x, y, isXAxis, from, to }) => {
		const before = getWallType(map, x, y, isXAxis);
		setWall(map, x, y, isXAxis, isUndo ? from : to);
		return getWallType(map, x, y, isXAxis) !== before;
	});
}

function getTilesCooldown(count: number) {
	return count > FREE_TILES ? clamp(COOLDOWN_BASE + count * COOLDOWN_PER_TILE, 0, MAX_COOLDOWN) : 0;
}

function getWallsCooldown(count: number) {
	return count > FREE_WALLS ? clamp(COOLDOWN_BASE + count * COOLDOWN_PER_WALL, 0, MAX_COOLDOWN) : 0;
}

function isWaiting(client: IClient, cooldown: number) {
	if (cooldown && isMapEditCooled(client, Date.now())) {
		saySystemLocalized(client, lWaitAfterLargeEdit);
		return true;
	}

	return false;
}

function startCooldown(client: IClient, cooldown: number) {
	if (cooldown) {
		addMapEditCooldown(client, cooldown, Date.now());
	}
}

function refuseChange(client: IClient) {
	saySystemLocalized(client, lNotAllowedToChange);
	return HistoryActionResult.Cooled;
}

function addToHistory(author: IClient, flag: EditFlag, cooldown: number, apply: ApplyEdit) {
	const { map } = author;

	if (!author.mapUndo) {
		bindMapUndoRedo(author, map, !!map.world.featureFlags.editor);
	}

	author.mapUndo?.addActionToHistory({
		undoRedo: (isUndo, client) => {
			if (client.map !== map) {
				saySystemLocalized(client, isUndo ? lCannotUndo : lCannotRedo);
				return HistoryActionResult.Fail;
			}

			if (!canEditMap(client, flag) || isWaiting(client, cooldown))
				return HistoryActionResult.Cooled;

			const result = apply(client, isUndo);

			if (result === HistoryActionResult.Success) {
				startCooldown(client, cooldown);
			} else if (result === HistoryActionResult.Fail) {
				saySystemLocalized(client, isUndo ? lCannotUndo : lCannotRedo);
			}

			return result;
		}
	});
}
