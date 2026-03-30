import {
	Entity, Point, TileType, Rect, MapInfo, Camera, Region, MapState, defaultMapState, Pony,
	EntityFlags, WorldMap, EntityState, canWalk, MapFlags,
	WalkableState, BodyAnimation, GraphicsQuality,
} from '../common/interfaces/interfaces';
import {
	removeItem, array, pushUniq, containsPoint, removeItemFast, hasFlag, point
} from '../common/utils';
import { isBoundsVisible, } from '../common/camera';
import {
	getRegionTile, setRegionTile, getRegionElevation, setRegionElevation,
	worldToRegionX, worldToRegionY, generateRegionCollider, invalidateRegionsCollider,
	generateRegionWalkableMap, invalidateRegionsWalkable, getRegionGlobal, getRegion,
	setColliderDirty, doRelativeToRegion, setTilesDirty
} from '../common/region';
import {
	splash, splashSewer, splashSwamp, splashRadioactive, item, breathStand, breathWalk
} from '../common/entities';
import {
	releaseEntity, isMoving, isDrawable, isPonyFlying, isPony, hasHeadTurned
} from '../common/entities/entityUtils';
import {
	updatePonyEntity, invalidatePalettesForPony, ensurePonyInfoDecoded, isPonyOnTheGround,
	addHeadEffect,
} from './pony';
import {
	getTileHeight, updateTileIndices, waterHeight, isSewerTile, isSwampTile, getTile, isInWaterAt,
	getTileIndexFromMap, getFootstep
} from '../common/tileUtils';
import { toScreenX, toScreenY, toScreenYWithZ, toWorldZ, toWorldY } from '../common/positionUtils';
import { hasDrawLight, hasLightSprite } from './draw';
import { PonyTownGame } from './game';
import { WATER_FPS, PONY_TYPE, REGION_SIZE, PONY_IN_WATER_HEIGHT } from '../common/constants';
import { updatePosition, canCollideWith } from '../common/collision';
import { PaletteManager } from '../graphics/paletteManager';
import { timeEnd, timeStart } from '../common/timing';
import { playEffect } from './handlers';
import { isFlyingDown, standing, trotting, walking } from '../common/ponyStates';
import { WeatherHandler } from './weather/weatherHandler';
import { getWalkableState, hasWalkableFlag } from '../common/walkable';
import { canAddItemToInventory, getInventorySlotsCount } from '../common/inventory';
import { updateBullets } from './gunsLogic';
import { pickAny } from '../common/bounds';
import { MapType, Season } from '../common/interfaces/commonInterfaces';
import { AnimatorState } from '../common/animator';
import { setPaletteManager } from '../common/paletteManager';
import { canPickup } from './clientUtils';
import { PONY_HEIGHT } from '../common/ponyBounds';

const defaultMapInfo: MapInfo = {
	type: MapType.None,
	flags: MapFlags.None,
	regionsX: 0,
	regionsY: 0,
	defaultTile: TileType.None,
	tileChangeRange: 0,
	minimap: {
		name: 'main',
		regionsX: 0,
		regionsY: 0,
	}
};

export function createWorldMap(
	info = defaultMapInfo, state: MapState = { ...defaultMapState }
): WorldMap {
	const {
		type, flags, regionsX, regionsY, defaultTile,
		editableArea, tileChangeRange, minimap
	} = info;
	const map: WorldMap = {
		type,
		flags,
		tileTime: 0,
		__entities: [],
		__entitiesDrawable: [],
		__entitiesWithNames: [],
		__entitiesWithChat: [],
		__entitiesWithAlwaysVisibleTags: [],
		__entitiesWithHealth: [],
		__entitiesMoving: [],
		__entitiesTriggers: [],
		__entitiesLight: [],
		__entitiesLightSprite: [],
		__entitiesById: new Map<number, Entity>(),
		__poniesToDecode: [],
		regionsX,
		regionsY,
		__regions: array(regionsX * regionsY, undefined),
		defaultTile,
		width: regionsX * REGION_SIZE,
		height: regionsY * REGION_SIZE,
		minRegionX: 0,
		minRegionY: 0,
		maxRegionX: 0,
		maxRegionY: 0,
		tileChangeRange,
		state,
		minimap,
		editableArea,
	};

	updateMinMaxRegion(map);

	return map;
}

export function removeRegions(map: WorldMap, coords: number[], weatherHandler: WeatherHandler) {
	if (coords.length === 0)
		return;

	const entitiesToRemove = new Set<Entity>();

	for (let i = 0; i < coords.length; i += 2) {
		const x = coords[i];
		const y = coords[i + 1];
		const index = x + y * map.regionsX;
		const region = map.__regions[index];

		if (region) {
			for (const entity of region.entities) {
				entitiesToRemove.add(entity);
				releaseEntity(entity);
				if (entity.children) {
					for (const child of entity.children) {
						entitiesToRemove.add(child);
						releaseEntity(child);
					}
				}
				map.__entitiesById.delete(entity.id);
			}
			weatherHandler.removeOldRegion(region);
		}

		map.__regions[index] = undefined;
		setTilesDirty(map, x * REGION_SIZE - 1, y * REGION_SIZE - 1, REGION_SIZE + 2, REGION_SIZE + 2);
	}

	removeEntitiesFromEntities(map, entitiesToRemove);
	updateMinMaxRegion(map);
}

export function setRegion(map: WorldMap, x: number, y: number, region: Region) {
	if (x >= 0 && y >= 0 && x < map.regionsX && y < map.regionsY) {
		const index = x + y * map.regionsX;
		const oldRegion = map.__regions[index];

		if (oldRegion) {
			DEVELOPMENT && !TESTS && console.error(`Region already set (${x}, ${y})`);

			for (const e of oldRegion.entities.slice()) {
				releaseAndRemoveEntityFromMap(map, e);
			}
		}

		map.__regions[index] = undefined;
		setTilesDirty(map, x * REGION_SIZE - 1, y * REGION_SIZE - 1, REGION_SIZE + 2, REGION_SIZE + 2);
		map.__regions[index] = region;
		updateMinMaxRegion(map);
	} else {
		DEVELOPMENT && !TESTS && console.error(`Invalid region coords (${x}, ${y})`);
	}
}

export function findEntityById(map: WorldMap, id: number) {
	return map.__entitiesById.get(id);
}

export function addEntity(map: WorldMap, entity: Entity) {
	const region = getRegionGlobal(map, entity.x, entity.y);

	if (!region) {
		throw new Error(`Missing region at ${entity.x} ${entity.y}`);
	} else {
		addEntityToMapRegion(map, region, entity);
	}
}

export function removeEntity(map: WorldMap, entity: Entity) {
	removeEntityFromMapRegion(map, entity);
	releaseAndRemoveEntityFromMap(map, entity);
}

function releaseAndRemoveEntityFromMap(map: WorldMap, entity: Entity) {
	releaseEntity(entity);
	removeEntityFromEntities(map, entity);
}

export function removeEntityDirectly(map: WorldMap, entity: Entity) {
	forEachRegion(map, region => {
		const removed = removeEntityFromRegion(region, entity, map);

		if (removed) {
			releaseEntity(entity);
			removeEntityFromEntities(map, entity);
			return false;
		} else {
			return true;
		}
	});
}

export function setTile(map: WorldMap, worldX: number, worldY: number, type: TileType) {
	const region = getRegionGlobal(map, worldX, worldY);

	if (!region)
		return;

	const x = Math.floor(worldX - region.x * REGION_SIZE);
	const y = Math.floor(worldY - region.y * REGION_SIZE);

	const old = getRegionTile(region, x, y);
	setRegionTile(region, x, y, type);

	setTilesDirty(map, worldX - 1, worldY - 1, 3, 3);

	if (canWalk(old) !== canWalk(type)) {
		setColliderDirty(map, region, x, y);
	}
}

export function setTileAtRegion(map: WorldMap, regionX: number, regionY: number, x: number, y: number, type: TileType) {
	setTile(map, regionX * REGION_SIZE + x, regionY * REGION_SIZE + y, type);
}

export function getElevation(map: WorldMap, x: number, y: number) {
	const region = getRegionGlobal(map, x, y);
	return region ? getRegionElevation(region, x - region.x * REGION_SIZE, y - region.y * REGION_SIZE) : 0;
}

export function setElevation(map: WorldMap, x: number, y: number, value: number) {
	doRelativeToRegion(map, x, y, (region, x, y) => setRegionElevation(region, x, y, value));
}

export function forEachRegion(map: WorldMap, callback: (region: Region) => boolean | void) {
	for (let y = map.minRegionY; y <= map.maxRegionY; y++) {
		for (let x = map.minRegionX; x <= map.maxRegionX; x++) {
			const region = getRegion(map, x, y);

			if (region && callback(region) === false) {
				return;
			}
		}
	}
}

function updateMinMaxRegion(map: WorldMap) {
	map.minRegionX = map.regionsX;
	map.minRegionY = map.regionsY;
	map.maxRegionX = 0;
	map.maxRegionY = 0;

	for (let y = 0; y < map.regionsY; y++) {
		for (let x = 0; x < map.regionsX; x++) {
			if (getRegion(map, x, y)) {
				map.minRegionX = Math.min(x, map.minRegionX);
				map.minRegionY = Math.min(y, map.minRegionY);
				map.maxRegionX = Math.max(x, map.maxRegionX);
				map.maxRegionY = Math.max(y, map.maxRegionY);
			}
		}
	}

	map.maxRegionX = Math.min(map.maxRegionX, map.regionsX - 1);
	map.maxRegionY = Math.min(map.maxRegionY, map.regionsY - 1);
}

export function addEntityToRegion(region: Region, entity: Entity, map: WorldMap) {
	region.entities.push(entity);

	if (canCollideWith(entity)) {
		region.colliders.push(entity);
		invalidateRegionsCollider(region, map);
	}

	if (hasWalkableFlag(entity)) {
		region.walkableMaps.push(entity);
		invalidateRegionsWalkable(region, map);
	}
}

export function removeEntityFromRegion(region: Region, entity: Entity, map: WorldMap) {
	const removed = removeItemFast(region.entities, entity);

	if (removed && canCollideWith(entity)) {
		removeItemFast(region.colliders, entity);
		invalidateRegionsCollider(region, map);
	}

	if (hasWalkableFlag(entity)) {
		removeItemFast(region.walkableMaps, entity);
		invalidateRegionsWalkable(region, map);
	}
	return removed;
}

export function replaceEntityUpdateColliders(region: Region, oldEntity: Entity, newEntity: Entity, map: WorldMap) {
	let shouldInvalidateCollider = false;
	let shouldInvalidateWalkable = false;
	if (canCollideWith(oldEntity)) {
		removeItemFast(region.colliders, oldEntity);
		shouldInvalidateCollider = true;
	}
	if (canCollideWith(newEntity)) {
		region.colliders.push(newEntity);
		shouldInvalidateCollider = true;
	}
	if (hasWalkableFlag(oldEntity)) {
		removeItemFast(region.walkableMaps, oldEntity);
		shouldInvalidateWalkable = true;
	}
	if (hasWalkableFlag(newEntity)) {
		region.walkableMaps.push(newEntity);
		shouldInvalidateWalkable = true;
	}

	if (shouldInvalidateCollider) {
		invalidateRegionsCollider(region, map);
	}
	if (shouldInvalidateWalkable) {
		invalidateRegionsWalkable(region, map);
	}
}


export function addDrawable(map: WorldMap, entity: Entity) {
	if (isDrawable(entity)) {
		pushUniq(map.__entitiesDrawable, entity);
	}

	if (hasDrawLight(entity)) {
		pushUniq(map.__entitiesLight, entity);
	}

	if (hasLightSprite(entity)) {
		pushUniq(map.__entitiesLightSprite, entity);
	}
}


export function addEntityToMapRegion(map: WorldMap, region: Region, entity: Entity) {
	if (entity.id !== 0) {
		const existing = map.__entitiesById.get(entity.id);

		if (existing) {
			DEVELOPMENT && !TESTS && console.error(`Adding duplicate entity ${entity.id} (` +
				`${worldToRegionX(existing.x, map)}, ${worldToRegionY(existing.y, map)} => ` +
				`${worldToRegionX(entity.x, map)}, ${worldToRegionY(entity.y, map)})`);

			removeEntity(map, existing);
		}

		map.__entitiesById.set(entity.id, entity);
	}

	if (isPony(entity) && entity.__palettePonyInfo === undefined) {
		map.__poniesToDecode.push(entity);
	}

	addEntityToRegion(region, entity, map);
	pushUniq(map.__entities, entity);

	addDrawable(map, entity);
	if (entity.children) {
		for (let i = 0; i < entity.children.length; i++) {
			addDrawable(map, entity.children[i]);
			pushUniq(map.__entities, entity.children[i]);
		}
	}

	if (isMoving(entity)) {
		pushUniq(map.__entitiesMoving, entity);
	}

	if (entity.rtBounds.triggerBounds !== undefined) {
		pushUniq(map.__entitiesTriggers, entity);
	}

	if (entity.npc) {
		pushUniq(map.__entitiesWithAlwaysVisibleTags, entity);
	}
}

export function removeDrawable(map: WorldMap, entity: Entity) {
	if (isDrawable(entity)) {
		removeItem(map.__entitiesDrawable, entity);
	}

	if (hasDrawLight(entity)) {
		removeItemFast(map.__entitiesLight, entity);
	}

	if (hasLightSprite(entity)) {
		removeItemFast(map.__entitiesLightSprite, entity);
	}
}

function removeEntityFromEntities(map: WorldMap, entity: Entity) {
	map.__entitiesById.delete(entity.id);
	removeItemFast(map.__entities, entity);
	removeItem(map.__entitiesWithChat, entity);
	removeItem(map.__entitiesWithNames, entity);
	removeItem(map.__entitiesWithHealth, entity);


	removeDrawable(map, entity);

	if (isMoving(entity)) {
		removeItemFast(map.__entitiesMoving, entity);
	}

	if (isPony(entity)) {
		removeItemFast(map.__poniesToDecode, entity);
	}

	if (entity.rtBounds.triggerBounds !== undefined) {
		removeItemFast(map.__entitiesTriggers, entity);
	}

	if (entity.npc) {
		removeItemFast(map.__entitiesWithAlwaysVisibleTags, entity);
	}

	if (entity.children) {
		for (let i = 0; i < entity.children.length; i++) {
			removeDrawable(map, entity.children[i]);
			removeItemFast(map.__entities, entity.children[i]);
		}
	}
}

function removeEntitiesFromEntities(map: WorldMap, set: Set<Entity>) {
	if (set.size > 0) {
		const filter = (entity: Entity) => !set.has(entity);
		map.__entities = map.__entities.filter(filter);
		map.__entitiesDrawable = map.__entitiesDrawable.filter(filter);
		map.__entitiesWithChat = map.__entitiesWithChat.filter(filter);
		map.__entitiesWithNames = map.__entitiesWithNames.filter(filter);
		map.__entitiesWithHealth = map.__entitiesWithHealth.filter(filter);
		map.__entitiesWithAlwaysVisibleTags = map.__entitiesWithAlwaysVisibleTags.filter(filter);
		map.__entitiesMoving = map.__entitiesMoving.filter(filter);
		map.__poniesToDecode = map.__poniesToDecode.filter(filter);
		map.__entitiesLight = map.__entitiesLight.filter(filter);
		map.__entitiesLightSprite = map.__entitiesLightSprite.filter(filter);
		map.__entitiesTriggers = map.__entitiesTriggers.filter(filter);
	}
}

function removeEntityFromMapRegion(map: WorldMap, entity: Entity) {
	forEachRegion(map, region => !removeEntityFromRegion(region, entity, map));
}

export function updateEntitiesWithNames(map: WorldMap, hover: Point, player: Entity) {
	for (let i = map.__entitiesWithNames.length - 1; i >= 0; i--) {
		const entity = map.__entitiesWithNames[i];
		if (!entity.nameVisible && !pickAny(entity, hover)) {
			map.__entitiesWithNames.splice(i, 1);
		}
	}

	const regionX = worldToRegionX(hover.x, map);
	const regionY = worldToRegionY(hover.y, map);

	const minX = Math.max(0, regionX - 1) | 0;
	const minY = Math.max(0, regionY - 1) | 0;
	const maxX = Math.min(regionX + 1, map.regionsX - 1) | 0;
	const maxY = Math.min(regionY + 1, map.regionsY - 1) | 0;

	for (let ry = minY; ry <= maxY; ry++) {
		for (let rx = minX; rx <= maxX; rx++) {
			const region = getRegion(map, rx, ry);

			if (region !== undefined) {
				for (const e of region.entities) {
					if (e.name !== undefined && (e.nameVisible || pickAny(e, hover))) {
						if (e !== player) {
							pushUniq(map.__entitiesWithNames, e);
						}
						if (e.healthBar !== undefined) {
							pushUniq(map.__entitiesWithHealth, e);
						}
					}
				}
			}
		}
	}
}

export function updateEntitiesCoverLifted(map: WorldMap, player: Entity, hideObjects: boolean, delta: number) {
	const playerX = toScreenX(player.x);
	const playerY = toScreenYWithZ(player.y, player.z);

	for (const e of map.__entitiesDrawable) {
		if (e.rtBounds.coverBounds !== undefined) {
			e.coverLifted = hideObjects || containsPoint(toScreenX(e.x), toScreenY(e.y), e.rtBounds.coverBounds, playerX, playerY);

			const lifting = e.coverLifting || 0;

			if (e.coverLifted && lifting < 1) {
				e.coverLifting = Math.min(lifting + delta * 2, 1);
			} else if (!e.coverLifted && lifting > 0) {
				e.coverLifting = Math.max(lifting - delta * 2, 0);
			}
		}
	}
}

export function updateEntitiesTriggers(map: WorldMap, player: Pony, game: PonyTownGame) {
	const canItem = (entity: Entity) => {
		if (entity.type === item.type) {
			if (!canPickup(game.settings)) {
				return false;
			}
			const items = entity.items;
			if (!items)
				return false;
			for (let i = 0; i < items.length; i++) {
				const canAdd = canAddItemToInventory(items[i], game.__inventory, getInventorySlotsCount(game.__model.supporter));
				if (canAdd) {
					return true;
				}
			}
			return false;
		}
		return true;
	};

	for (const e of map.__entitiesTriggers) {
		const on = (e.triggerTall || isPonyOnTheGround(player)) &&
			containsPoint(e.x, e.y, e.rtBounds.triggerBounds!, player.x, player.y) && canItem(e);

		if (e.triggerOn !== on) {
			if (on) {
				game.send(server => server.interact(e.id, false));
			}

			e.triggerOn = on;
		}
	}
}

export function updateMap(map: WorldMap, delta: number) {
	map.tileTime += delta * WATER_FPS;

	forEachRegion(map, region => {
		if (region.tilesDirty) {
			updateTileIndices(region, map);
		}

		if (region.colliderDirty) {
			generateRegionCollider(region, map);
		}

		if (region.walkableMapDirty) {
			generateRegionWalkableMap(region, map);
		}

	});
	updateBullets(map, delta);
}


export function getMapHeightAt(map: WorldMap, x: number, y: number, gameTime: number) {
	const walkableState = getWalkableState(x, y, map, PONY_IN_WATER_HEIGHT);
	if (hasFlag(walkableState, WalkableState.Bobbing)) {
		const frame = ((gameTime / 1000) * WATER_FPS) | 0;
		return waterHeight[frame % waterHeight.length];
	} else if (hasFlag(walkableState, WalkableState.Walkable)) {
		return 0;
	}
	return getTileHeight(getTile(map, x, y), getTileIndexFromMap(map, x, y), x, y, map.type);
}


function waterSplash(map: WorldMap, x: number, y: number) {
	const tile = getTile(map, x, y);
	const sewerTile = isSewerTile(tile);
	const swampTile = isSwampTile(tile);

	switch (map.type) {
		case MapType.Cave: {
			if (sewerTile) {
				return splashRadioactive;
			}
			break;
		}
		case MapType.Sewers: {
			return splashSewer;
		}
	}
	return swampTile ? splashSwamp : splash;
}

enum AllowDirection {
	None = 0,
	Up = 1,
	Down = 2,
	Left = 4,
	Right = 8,
	LeftUp = 16,
	RightUp = 32,
	LeftDown = 64,
	RightDown = 128,
}

enum ExtendedBoolean {
	None,
	True,
	False
}

interface IHoofPrint {
	frame: number;
	directions: AllowDirection;
	prints: Point[];
}

const walkDefs = new Map<AnimatorState<Readonly<BodyAnimation>>, IHoofPrint[]>();

function mkHoofStep(index: number, x: number, y: number, direction: AllowDirection): IHoofPrint {
	return { frame: index, prints: [point(x, y)], directions: direction };
}

const diagonalR = AllowDirection.LeftDown | AllowDirection.RightUp;
const diagonalL = AllowDirection.RightDown | AllowDirection.LeftUp;

const commonFootStep: IHoofPrint[] = [
	mkHoofStep(0, 0.25, 0.10, diagonalR),
	mkHoofStep(2, -0.25, -0.10, diagonalR),
	mkHoofStep(4, 0.25, 0.10, diagonalR),
	mkHoofStep(6, -0.25, -0.10, diagonalR),
	mkHoofStep(8, 0.25, 0.10, diagonalR),
	mkHoofStep(10, -0.25, -0.10, diagonalR),
	mkHoofStep(12, 0.25, 0.10, diagonalR),
	mkHoofStep(14, -0.25, -0.10, diagonalR),

	mkHoofStep(0, 0.25, -0.10, diagonalL),
	mkHoofStep(2, -0.25, 0.10, diagonalL),
	mkHoofStep(4, 0.25, -0.10, diagonalL),
	mkHoofStep(6, -0.25, 0.10, diagonalL),
	mkHoofStep(8, 0.25, -0.10, diagonalL),
	mkHoofStep(10, -0.25, 0.10, diagonalL),
	mkHoofStep(12, 0.25, -0.10, diagonalL),
	mkHoofStep(14, -0.25, 0.10, diagonalL),

	mkHoofStep(2,  0.25, 0, AllowDirection.Left | AllowDirection.Right),
	mkHoofStep(6,  0.25, -0.20, AllowDirection.Left | AllowDirection.Right),
	mkHoofStep(10, 0.25, 0, AllowDirection.Left | AllowDirection.Right),
	mkHoofStep(14, 0.25, -0.20, AllowDirection.Left | AllowDirection.Right),

	mkHoofStep(0,   0.25, -0.10, AllowDirection.Up | AllowDirection.Down),
	mkHoofStep(2,  -0.25, -0.10, AllowDirection.Up | AllowDirection.Down),
	mkHoofStep(4,   0.25, -0.10, AllowDirection.Up | AllowDirection.Down),
	mkHoofStep(6,  -0.25, -0.10, AllowDirection.Up | AllowDirection.Down),
	mkHoofStep(8,   0.25, -0.10, AllowDirection.Up | AllowDirection.Down),
	mkHoofStep(10, -0.25, -0.10, AllowDirection.Up | AllowDirection.Down),
	mkHoofStep(12,  0.25, -0.10, AllowDirection.Up | AllowDirection.Down),
	mkHoofStep(14, -0.25, -0.10, AllowDirection.Up | AllowDirection.Down),
];

walkDefs.set(trotting, commonFootStep);

walkDefs.set(walking, commonFootStep);

walkDefs.set(standing, [{
	frame: 0,
	directions: AllowDirection.None,
	prints: [
		point(-0.15, -0.20),
		point(0.25, -0.20),
		point(0.15, -0.35),
		point(-0.25, -0.35)
	]
}]);

function matchesDirection(entity: Entity, direction: AllowDirection) {
	const right = entity.vx === 0 ? ExtendedBoolean.None : (
		entity.vx > 0 ? ExtendedBoolean.True : ExtendedBoolean.False
	);

	const down = entity.vy === 0 ? ExtendedBoolean.None : (
		entity.vy > 0 ? ExtendedBoolean.True : ExtendedBoolean.False
	);

	if (down === ExtendedBoolean.True && right === ExtendedBoolean.True &&
		hasFlag(direction, AllowDirection.RightDown))
		return true;

	if (down === ExtendedBoolean.False && right === ExtendedBoolean.True &&
		hasFlag(direction, AllowDirection.RightUp))
		return true;

	if (down === ExtendedBoolean.True && right === ExtendedBoolean.False &&
		hasFlag(direction, AllowDirection.LeftDown))
		return true;

	if (down === ExtendedBoolean.False && right === ExtendedBoolean.False &&
		hasFlag(direction, AllowDirection.LeftUp))
		return true;
	if (down === ExtendedBoolean.None && right === ExtendedBoolean.True && hasFlag(direction, AllowDirection.Right))
		return true;

	if (down === ExtendedBoolean.None && right === ExtendedBoolean.False && hasFlag(direction, AllowDirection.Left))
		return true;

	if (down === ExtendedBoolean.True && right === ExtendedBoolean.None && hasFlag(direction, AllowDirection.Down))
		return true;

	if (down === ExtendedBoolean.False && right === ExtendedBoolean.None && hasFlag(direction, AllowDirection.Up))
		return true;

	if (down === ExtendedBoolean.None && right === ExtendedBoolean.None &&
		hasFlag(direction, AllowDirection.None))
		return true;

	return false;
}

export function updateEntities(game: PonyTownGame, gameTime: number, delta: number, safe: boolean) {
	TIMING && timeStart('updateEntities');

	const map = game.__map;
	const outsideMap = map.type === MapType.Island || map.type === MapType.None;
	const winter = game.season === Season.Winter;

	for (let i = 0; i < map.__entitiesMoving.length; i++) {
		const entity = map.__entitiesMoving[i];
		updatePosition(entity, delta, map);
	}

	for (const entity of map.__entities) {
		const flags = entity.flags;

		if (!hasFlag(entity.state, EntityState.OverrideZ)) {
			if ((flags & EntityFlags.Bobbing) !== 0) {
				const bobs = entity.bobs!;
				const frame = (((gameTime / 1000) * entity.bobsFps!) | 0) % bobs.length;
				entity.z = toWorldZ(bobs[frame]);
			} else if ((flags & EntityFlags.StaticY) === 0) {
				entity.z = getMapHeightAt(map, entity.x, entity.y, game.time);
			}
		}

		if (entity.type === PONY_TYPE) {
			const pony = entity as Pony;
			updatePonyEntity(pony, delta, gameTime, safe);
			if (winter && outsideMap) {
				pony.breathTime -= delta;
				if (pony.breathTime < 0) {
					if (pony.vx || pony.vy) {
						if (!hasHeadTurned(pony)) {
							setPaletteManager(game.paletteManager);
							addHeadEffect(pony, breathWalk(0, 0));
						}
					} else {
						setPaletteManager(game.paletteManager);
						addHeadEffect(pony, breathStand(0, 0));
					}
					pony.batch = undefined;
					pony.breathTime = Math.random() * 6 + 3;
				}
			}

			if (!pony.batch) {
				game.audioEngine?.entityNoise.soudify(pony);
				const map = game.__map;
				if (outsideMap && (game.settings.browser.graphicsQuality || 0) > GraphicsQuality.Low) {
					const state = getWalkableState(pony.x, pony.y, map, PONY_HEIGHT);
					if (state === WalkableState.Unset && pony.animator.state &&
							pony.footstepFrame !== pony.ponyState.animationFrame) {
						const footstep = getFootstep(
							game.season, game.holiday, map.state.weather, map, pony.x, pony.y);
						const defs = walkDefs.get(pony.animator.state);
						if (footstep  && defs) {
							const def = defs.find(e => e.frame === pony.ponyState.animationFrame &&
								matchesDirection(pony, e.directions));
							if (def) {
								setPaletteManager(game.paletteManager);
								for (let i = 0; i < def.prints.length; i++) {
									const print = def.prints[i];
									const x = pony.x + print.x;
									const y = (pony.y + print.y) - 0.2;
									if (getWalkableState(x, y, game.__map, PONY_HEIGHT, false) === WalkableState.Unset) {
										effectEntity(footstep(x, y), game.__map, 5);
									}
								}
							}
						}
						pony.footstepFrame = pony.ponyState.animationFrame;
					}
				}
			}

			const wasSwimming = pony.swimming;
			if (!isPonyFlying(pony)) {
				const walkableState = getWalkableState(pony.x, pony.y, map, PONY_IN_WATER_HEIGHT);
				if (walkableState) {
					pony.swimming = false;
					if (hasFlag(walkableState, WalkableState.Bobbing) && isInWaterAt(map, pony.x, pony.y, PONY_IN_WATER_HEIGHT)) {
						const frame = (((gameTime / 1000) * WATER_FPS) | 0);
						pony.z = waterHeight[frame % waterHeight.length];
					}
				} else {
					pony.swimming = isInWaterAt(map, pony.x, pony.y, PONY_IN_WATER_HEIGHT);
				}
			} else {
				pony.swimming = false;
			}
			//pony.swimming = !isPonyFlying(pony) && !!pickAnyEntities(map, point(pony.x, pony.y)).length && isInWaterAt(map, pony.x, pony.y, PONY_IN_WATER_HEIGHT, false);

			if (wasSwimming !== pony.swimming) {
				const splashEffect = waterSplash(map, pony.x, pony.y);
				if (isFlyingDown(pony.animator.state)) {
					setTimeout(() => {
						if (pony.swimming) {
							playEffect(game, pony, splashEffect.type);
						}
					}, 400);
				} else {
					playEffect(game, pony, splashEffect.type);
				}
			}
		} else if (entity.update !== undefined) {
			entity.update(delta, gameTime);
		}

		if ((flags & EntityFlags.OnOff) !== 0) {
			const on = (entity.state & EntityState.On) !== 0;

			if (entity.lightOn !== undefined) {
				entity.lightOn = on;
			}

			if (entity.lightSpriteOn !== undefined) {
				entity.lightSpriteOn = on;
			}
		}

		if ((flags & EntityFlags.Light) !== 0) {
			if (entity.lightOn) {
				const move = delta * 0.2;

				if (Math.abs(entity.lightScale! - entity.lightTarget!) < move) {
					entity.lightScale = entity.lightTarget;
					entity.lightTarget = 1 - Math.random() * 0.15;
				} else {
					entity.lightScale! += entity.lightScale! < entity.lightTarget! ? move : -move;
				}
			}
		}
	}

	for (let i = map.__entitiesWithChat.length - 1; i >= 0; i--) {
		const entity = map.__entitiesWithChat[i];
		const says = entity.says!;

		if (says.timer) {
			says.timer -= delta;

			if (says.timer < 0) {
				says.timer = 0;
				entity.says = undefined;
				map.__entitiesWithChat.splice(i, 1);
			}
		}
		if (says.typingTime !== undefined) {
			says.typingTime += delta * 2;
		}
	}

	for (let i = map.__entitiesWithHealth.length - 1; i >= 0; i--) {
		const entity = map.__entitiesWithHealth[i];
		const healthBar = entity.healthBar!;
		healthBar.time += delta * 2;
		if (healthBar.time > 10) {
			entity.healthBar!.diff = 0;
			map.__entitiesWithHealth.splice(i, 1);
		}
		for (let j = healthBar.numbers.length - 1; j >= 0; j--) {
			healthBar.numbers[j].time += delta * 25;
			if (healthBar.numbers[j]!.time > 50) {
				healthBar.numbers.splice(j, 1);
			}
		}
	}

	TIMING && timeEnd();
}

export function invalidatePalettes(entities: Entity[]) {
	for (const entity of entities) {
		if (isPony(entity)) {
			invalidatePalettesForPony(entity);
		}
	}
}

export function ensureAllVisiblePoniesAreDecoded(map: WorldMap, camera: Camera, paletteManager: PaletteManager) {
	const poniesToDecode = map.__poniesToDecode;

	if (!poniesToDecode.length)
		return;

	const decode = new Set<number>();

	for (let i = 0; i < poniesToDecode.length; i++) {
		const pony = poniesToDecode[i];

		if (isBoundsVisible(camera, pony.rtBounds.bounds, pony.x, pony.y)) {
			decode.add(i);
		}
	}

	if (!decode.size)
		return;

	if (decode.size > 100) {
		paletteManager.deduplicate = false;
	}

	map.__poniesToDecode = poniesToDecode.filter((pony, i) => {
		if (pony.__palettePonyInfo !== undefined) {
			return false;
		} else if (decode.has(i)) {
			ensurePonyInfoDecoded(pony);
			return false;
		} else {
			return true;
		}
	});

	if (decode.size > 100) {
		paletteManager.deduplicate = true;
	}
}

export function switchEntityRegion(map: WorldMap, entity: Entity, x: number, y: number) {
	removeEntityFromMapRegion(map, entity);

	const region = getRegionGlobal(map, x, y);

	if (region) {
		addEntityToRegion(region, entity, map);
	} else {
		releaseAndRemoveEntityFromMap(map, entity);
	}
}

export function getRegionBoundsCords(region: Region) {
	const xMin = region.x * REGION_SIZE;
	const xMax = xMin + REGION_SIZE;
	const yMin = region.y * REGION_SIZE;
	const yMax = yMin + REGION_SIZE;
	return {xMin, xMax, yMin, yMax};
}

export function pickAnyPoints(points: Point[][], rect: Rect) {
	const worldRect = {
		h: toWorldY(rect.h),
		y: toWorldY(rect.y),
		x: toWorldY(rect.x),
		w: toWorldY(rect.w)
	};
	const pickedPoints: Point[] = [];
	for (const point of points) {
		const selected = point.filter(p =>
			p.x > worldRect.x && p.x < worldRect.x + worldRect.w && p.y > worldRect.y && p.y < worldRect.y + worldRect.h);
		selected.forEach(p => pickedPoints.push(p));
	}
	return pickedPoints;
}

export function effectEntity(entity: Entity, map: WorldMap, lifetime: number) {
	const region = getRegionGlobal(map, entity.x, entity.y);
	if (region) {
		const updateCopy = entity.update;
		entity.update = (delta: number, gameTime: number) => {
			lifetime -= delta;
			if (lifetime < 0) {
				removeEntity(map, entity);
			} else if (updateCopy)
				return updateCopy.apply(entity, [delta, gameTime]);
		};
		addEntityToMapRegion(map, region, entity);
	}
}
