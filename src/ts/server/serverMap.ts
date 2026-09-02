import { writeFileAsync, readFileAsync, writeFileSync } from 'fs';
import { fromByteArray } from 'base64-js';
import {
	TileType, MapInfo, MapState, defaultMapState, Rect, ServerFlags, EntityFlags, MapFlags,
	EntityState, WallType, EntityOrPonyOptions, WorldMapFileData, MinimapDetailsServer
} from '../common/interfaces/interfaces';
import { distanceSquaredXY, containsPoint, hasFlag, removeItem, bruteUniqueName, includes } from '../common/utils';
import { POSITION_MAX } from '../common/movementUtils';
import { getEntityTypeName, getEntityType, createAnEntity, placeableHouseEntitiesMap, item } from '../common/entities';
import { deserializeTiles, deserializeTilesFromString } from '../common/compress';
import { rect } from '../common/rect';
import { snapshotRegionTiles, setRegionTile, createServerRegion, getSizeOfRegion, cloneServerRegion } from './serverRegion';
import { ServerEntity, ServerRegion, ServerMap, MapUsage, WallsHistory, IClient } from './serverInterfaces';
import { getTileColor } from '../common/colors';
import { World } from './world';
import { REGION_SIZE, REGION_HEIGHT, REGION_WIDTH, tileWidth, tileHeight } from '../common/constants';
import { pathTo } from './paths';
import { createCanvas } from './canvasUtilsNode';
import { setEntityName, updateEntity } from './entityUtils';
import { WallController } from './controllers/wallController';
import { updateRegion, getExpectedRegion, transferToRegion } from './regionUtils';
import { isOutsideMap, canCollideWith, } from '../common/collision';
import { getRegion, getRegionGlobal, invalidateRegionsCollider, invalidateRegionsWalkable } from '../common/region';
import { hasWalkableFlag } from '../common/walkable';
import { mapEditableObjectLimit, mapEditableWallLimit } from './playerUtils';
import { LightController } from './controllers/lightController';
import { isPony } from '../common/entities/entityUtils';
import { getTile } from '../common/tileUtils';
import { decodeStringFromUint8Array, encodeString } from '../common/binary/binaryUTF8';
import { BYTE_LEN_UINT16, BYTE_LEN_UINT8 } from '../common/binary/binaryConstants';
import { getBufferLengthWithLength, getAnyLength, getLength } from '../common/binary/binaryLength';
import { readCoordX, readCoordY, writeCoordX, writeCoordY } from '../common/encoders/updateDecoder';
import { createBinaryWriter, getWriterBuffer, writeAny, writeLength, writeUint16, writeUint8, writeUint8Array } from '../common/binary/binaryWriter';
import { createBinaryReader, readAny, readLength, readUint16, readUint8, readUint8Array } from '../common/binary/binaryReader';
import fs from 'fs';
import { Account } from './db';
import { MapType } from '../common/interfaces/commonInterfaces';
import { mockPaletteManager } from '../common/paletteManager';
import { MapId } from '../common/interfaces/adminInterfaces';

const MAP_SAVE_VERSION = 2;

export interface EntityData {
	type: string;
	x: number;
	y: number;
	options?: any;
	name?: string;
}

export interface MapData {
	width: number;
	height: number;
	tiles?: string;
	entities?: EntityData[];
	walls?: string;
}

export interface MapLoadOptions {
	offsetX?: number;
	offsetY?: number;
	loadOnlyTiles?: boolean;
	loadEntities?: boolean;
	loadEntitiesAsEditable?: boolean;
	loadWalls?: boolean;
}

export interface MapSaveOptions {
	saveTiles?: boolean;
	saveEntities?: boolean;
	saveOnlyEditableEntities?: boolean;
	saveWalls?: boolean;
}

// TODO: convert this into class
export function createServerMap(
	id: MapId, type: MapType, regionsX: number, regionsY: number, minimap: MinimapDetailsServer,
	defaultTile = TileType.None, usage = MapUsage.Public, world: World,
	initRegions = true
): ServerMap {
	const width = regionsX * REGION_SIZE;
	const height = regionsY * REGION_SIZE;
	const regions: ServerRegion[] = [];
	const state: MapState = { ...defaultMapState };
	const spawnArea = rect(0, 0, 1, 1);
	const lockedTiles = new Set<number>();
	const regionOptChecks: ServerRegion[][] = [];

	if (regionsX <= 0 || regionsY <= 0 || width > POSITION_MAX || height > POSITION_MAX) {
		throw new Error('Invalid map parameters');
	}

	const serverMap: ServerMap = {
		world, minimap, id, usage, type, flags: MapFlags.None, width, height, state,
		__regions: regions, regionsX, regionsY, defaultTile, spawnArea, lockedTiles,
		spawns: new Map(), respawns: [], instance: undefined, lastUsed: Date.now(), controllers: [],
		dontUpdateTilesAndColliders: false, tilesLocked: false, editingLocked: false,
		clientCount: 0, editableWallLimits: 0, regionOptChecks, firearmUsage: 0,
		hasHouse: false, tileChangeRange: 0, editableEntitiesCount: 0, editableObjectLimits: 0};

	if (initRegions) {
		for (let ry = 0; ry < regionsY; ry++) {
			for (let rx = 0; rx < regionsX; rx++) {
				regions.push(createServerRegion(rx, ry, defaultTile));
			}
		}
		const len = regions.length * 2;
		for (let i = 0; i < len; i++) {
			const region = regions[i % regions.length];
			regionOptChecks.push(getCrossRegions(region, serverMap, regions.length < i));
		}
	}

	return serverMap;
}

export function serverMapInstanceFromTemplate(map: ServerMap): ServerMap {
	const {
		id, usage, type, flags, width, height, state, regionsX, regionsY, defaultTile, spawnArea, lockedTiles, world, minimap
	} = map;

	const regions = map.__regions.map(cloneServerRegion);

	const newMap: ServerMap = {
		minimap,
		id, usage, type, flags, width, height, state: { ...state }, world,
		__regions: regions,
		regionsX, regionsY, defaultTile, spawnArea,
		lockedTiles, spawns: new Map(), respawns: [], instance: undefined, lastUsed: Date.now(),
		controllers: [], dontUpdateTilesAndColliders: true, tilesLocked: map.tilesLocked,
		editingLocked: false, hasHouse: false, tileChangeRange: 0, editableEntitiesCount: 0,
		editableObjectLimits: 0, clientCount: 0, firearmUsage: 0,
		regionOptChecks: [],
	};
	const len = regions.length * 2;
	for (let i = 0; i < len; i++) {
		const region = regions[i % regions.length];
		newMap.regionOptChecks.push(getCrossRegions(region, newMap, regions.length < i));
	}
	return newMap;
}

export function copyMapTiles(target: ServerMap, source: ServerMap) {
	for (let i = 0; i < target.__regions.length; i++) {
		const srcRegion = source.__regions[i];
		const tgtRegion = target.__regions[i];
		tgtRegion.tiles.set(srcRegion.tiles);
		tgtRegion.tileIndices.set(srcRegion.tileIndices);
		tgtRegion.encodedTiles = srcRegion.encodedTiles;
		tgtRegion.colliderDirty = true;
	}
}

export function getMapInfo(map: ServerMap): MapInfo {
	return {
		type: map.type,
		flags: map.flags,
		regionsX: map.regionsX,
		regionsY: map.regionsY,
		defaultTile: map.defaultTile,
		editableArea: map.editableArea,
		tileChangeRange: map.tileChangeRange,
		minimap: map.minimap.details,
	};
}

export function getSizeOfMap(map: ServerMap) {
	const memory = map.__regions.reduce((sum, r) => sum + getSizeOfRegion(r), 0);
	const entities = map.__regions.reduce((sum, r) => sum + r.entities.length, 0);
	return { memory, entities };
}

export function setTile(map: ServerMap, x: number, y: number, type: TileType) {
	const region = getRegionGlobal(map, x, y);

	if (region) {
		const regionX = Math.floor(x) - region.x * REGION_SIZE;
		const regionY = Math.floor(y) - region.y * REGION_SIZE;
		setRegionTile(map, region, regionX, regionY, type);
	}
}

export function snapshotTiles(map: ServerMap) {
	for (const region of map.__regions) {
		snapshotRegionTiles(region);
	}
}

export function lockTile(map: ServerMap, x: number, y: number) {
	const index = getTileKey(x, y, map);
	map.lockedTiles.add(index);
}

export function lockTiles(map: ServerMap, x: number, y: number, w: number, h: number) {
	for (let iy = 0; iy < h; iy++) {
		for (let ix = 0; ix < w; ix++) {
			lockTile(map, x + ix, y + iy);
		}
	}
}

export function isTileLocked(map: ServerMap, x: number, y: number) {
	const index = getTileKey(x, y, map);
	return map.lockedTiles.has(index);
}

export function getTileKey(x: number, y: number, map: ServerMap) {
	return ((x | 0) + (y | 0) * map.width);
}

export function serializeTiles(map: ServerMap) {
	const tilesData: number[] = [];
	const data: number[] = [];
	const { width, height } = map;

	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			tilesData.push(getTile(map, x, y));
		}
	}

	for (let i = 0; i < tilesData.length; i++) {
		const tile = tilesData[i];
		let count = 1;

		while (tilesData.length > (i + 1) && tilesData[i + 1] === tile && count < 255) {
			count++;
			i++;
		}

		data.push(count, tile);
	}

	return new Uint8Array(data);
}

export function serializeMap(map: ServerMap): MapData {
	const { width, height } = map;
	const tiles = fromByteArray(serializeTiles(map));
	return { width, height, tiles };
}

export function deserializeMap(map: ServerMap, { tiles, width }: MapData, { offsetX = 0, offsetY = 0 }: MapLoadOptions = {}) {
	const decodedTiles = deserializeTilesFromString(tiles!);

	for (let i = 0; i < decodedTiles.length; i++) {
		const x = i % width;
		const y = Math.floor(i / width);
		setTile(map, x + offsetX, y + offsetY, decodedTiles[i]);
	}
}

export function saveMap(map: ServerMap, saveOptions: MapSaveOptions): MapData {
	const data: MapData = { width: map.width, height: map.height };

	if (saveOptions.saveTiles) {
		data.tiles = serializeMap(map).tiles;
	}

	if (saveOptions.saveEntities) {
		data.entities = [];

		for (const region of map.__regions) {
			for (const entity of region.entities) {
				if (!hasFlag(entity.serverFlags, ServerFlags.DoNotSave) && !hasFlag(entity.flags, EntityFlags.Debug)) {
					if (saveOptions.saveOnlyEditableEntities && !hasFlag(entity.state, EntityState.Editable))
						continue;

					const options = entity.options && Object.keys(entity.options).length > 0 ? entity.options : undefined;
					const name = entity.name;
					data.entities.push({ type: getEntityTypeName(entity.type), x: entity.x, y: entity.y, options, name });
				}
			}
		}
	}

	if (saveOptions.saveWalls) {
		const controller = map.controllers.find(c => c instanceof WallController) as WallController | undefined;

		if (controller) {
			data.walls = controller.serializeUser();
		}
	}

	return data;
}

export async function saveMapToFile(map: ServerMap, fileName: string, options: MapSaveOptions) {
	const data = saveMap(map, options);
	const json = JSON.stringify(data, null, 2);
	await writeFileAsync(fileName, json, 'utf8');
}

export async function saveMapToFileBinary(map: ServerMap, fileName: string) {
	const tiles = serializeTiles(map);
	const buffer = new Uint8Array(4 + 4 + tiles.byteLength);
	const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
	view.setInt32(0, map.width, true);
	view.setInt32(4, map.height, true);
	buffer.set(tiles, 8);
	await writeFileAsync(fileName, Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength));
}

export async function saveMapToFileBinaryAlt(map: ServerMap, fileName: string) {
	const buffer = Buffer.alloc(4 + 4 + map.width * map.height);
	buffer.writeUInt32LE(map.width, 0);
	buffer.writeUInt32LE(map.height, 4);

	for (let y = 0, i = 8; y < map.height; y++) {
		for (let x = 0; x < map.width; x++ , i++) {
			buffer.writeUInt8(getTile(map, x, y), i);
		}
	}

	await writeFileAsync(fileName, buffer);
}

export async function saveEntitiesToFile(map: ServerMap, fileName: string) {
	const lines: string[] = [];

	for (const region of map.__regions) {
		for (const entity of region.entities) {
			lines.push(`${getEntityTypeName(entity.type)} ${entity.x} ${entity.y}`);
		}
	}

	await writeFileAsync(fileName, lines.join('\n'), 'utf8');
}

export function loadMap(world: World, map: ServerMap, data: MapData, loadOptions: MapLoadOptions) {
	if (data.tiles) {
		deserializeMap(map, data, loadOptions);
	}

	if (loadOptions.loadOnlyTiles)
		return;

	if (loadOptions.loadEntitiesAsEditable) {
		const entitiesToRemove: ServerEntity[] = [];

		for (const region of map.__regions) {
			for (const entity of region.entities) {
				if (!isPony(entity) && hasFlag(entity.state, EntityState.Editable)) {
					entitiesToRemove.push(entity);
				}
			}
		}

		for (const entity of entitiesToRemove) {
			world.removeEntity(entity, map);
		}
	}

	map.editableEntitiesCount = 0;

	if (loadOptions.loadEntities && data.entities) {
		for (const { x, y, type, name, options } of data.entities) {
			const typeNumber = getEntityType(type);
			if (typeNumber !== 0) {
				const entity = createAnEntity(typeNumber, 0, x, y, options, mockPaletteManager, world);

				if (name) {
					setEntityName(entity, name);
				}

				if (loadOptions.loadEntitiesAsEditable) {
					entity.state |= EntityState.Editable;
					if (!entity.options) {
						entity.options = {};
					}
					entity.options.editable = true;
				}

				world.addEntity(entity, map);
				map.editableEntitiesCount++;
			}
		}
	}

	if (loadOptions.loadWalls && data.walls) {
		const controller = map.controllers.find(c => c instanceof WallController) as WallController | undefined;

		if (controller) {
			controller.deserializeUser(data.width, data.height, data.walls);
		}
	}
}

export async function loadMapFromFile(world: World, map: ServerMap, fileName: string, options: MapLoadOptions) {
	const json = await readFileAsync(fileName, 'utf8');
	const data = JSON.parse(json);
	loadMap(world, map, data, options);
}

export function saveRegionCollider(region: ServerRegion) {
	const canvas = createCanvas(REGION_WIDTH, REGION_HEIGHT);
	const context = canvas.getContext('2d')!;
	context.fillStyle = 'white';
	context.fillRect(0, 0, canvas.width, canvas.height);

	context.fillStyle = '#eee';

	for (let y = 0, i = 0; y < REGION_SIZE; y++ , i++) {
		for (let x = 0; x < REGION_SIZE; x++ , i++) {
			if ((i % 2) === 0) {
				context.fillRect(x * tileWidth, y * tileHeight, tileWidth, tileHeight);
			}
		}
	}

	context.globalAlpha = 0.8;
	context.fillStyle = 'red';

	for (let y = 0; y < REGION_HEIGHT; y++) {
		for (let x = 0; x < REGION_WIDTH; x++) {
			if (region.collider[x + y * REGION_WIDTH]) {
				context.fillRect(x, y, 1, 1);
			}
		}
	}

	writeFileSync(pathTo('store', 'collider.png'), canvas.toBuffer());
}

function distanceSquaredToRegion(x: number, y: number, region: ServerRegion) {
	const left = region.x * REGION_SIZE;
	const top = region.y * REGION_SIZE;
	const right = left + REGION_SIZE;
	const bottom = top + REGION_SIZE;
	const dx = x < left ? (left - x) : (x > right ? (x - right) : 0);
	const dy = y < left ? (top - y) : (y > bottom ? (y - bottom) : 0);
	return dx * dx + dy * dy;
}

export function findClosestEntity(
	map: ServerMap, originX: number, originY: number, predicate: (entity: ServerEntity) => boolean
): ServerEntity | undefined {
	let minX = Math.floor(originX / REGION_SIZE);
	let minY = Math.floor(originY / REGION_SIZE);
	let maxX = minX;
	let maxY = minY;

	let closest: ServerEntity | undefined = undefined;
	let closestDist = Number.MAX_VALUE;

	while (minX >= 0 || minY >= 0 || maxX < map.regionsX || maxY < map.regionsY) {
		let regionsChecked = 0;

		for (let y = minY; y <= maxY; y++) {
			for (let x = minX; x <= maxX; x = (x === maxX || y === minY || y === maxY) ? x + 1 : maxX) {
				if (x >= 0 && y >= 0 && x < map.regionsX && y < map.regionsY) {
					const region = getRegion(map, x, y);

					if (distanceSquaredToRegion(originX, originY, region) < closestDist) {
						regionsChecked++;

						for (const entity of region.entities) {
							if (predicate(entity)) {
								const dist = distanceSquaredXY(originX, originY, entity.x, entity.y);

								if (dist < closestDist) {
									closest = entity;
									closestDist = dist;
								}
							}
						}
					}
				}
			}
		}

		if (!regionsChecked) {
			break;
		}

		minX -= 1;
		minY -= 1;
		maxX += 1;
		maxY += 1;
	}

	return closest;
}

export function findEntities(map: ServerMap, predicate: (entity: ServerEntity) => boolean): ServerEntity[] {
	const entities: ServerEntity[] = [];

	for (const region of map.__regions) {
		for (const entity of region.entities) {
			if (predicate(entity)) {
				entities.push(entity);
			}
		}
	}

	return entities;
}

// TODO: maybe only regions in bounds, instead of adding 1 region border ?
function forEachRegionInBounds(map: ServerMap, bounds: Rect, callback: (region: ServerRegion) => void) {
	const minX = Math.max(0, Math.floor(bounds.x / REGION_SIZE) - 1) | 0;
	const minY = Math.max(0, Math.floor(bounds.y / REGION_SIZE) - 1) | 0;
	const maxX = Math.min(Math.floor((bounds.x + bounds.w) / REGION_SIZE) + 1, map.regionsX - 1) | 0;
	const maxY = Math.min(Math.floor((bounds.y + bounds.h) / REGION_SIZE) + 1, map.regionsY - 1) | 0;

	for (let ry = minY; ry <= maxY; ry++) {
		for (let rx = minX; rx <= maxX; rx++) {
			const region = getRegion(map, rx, ry);
			callback(region);
		}
	}
}

export function findEntitiesInBounds(map: ServerMap, bounds: Rect) {
	const result: ServerEntity[] = [];

	forEachRegionInBounds(map, bounds, region => {
		for (const entity of region.entities) {
			if (containsPoint(0, 0, bounds, entity.x, entity.y)) {
				result.push(entity);
			}
		}
	});

	return result;
}

export function updateMapState(map: ServerMap, update: Partial<MapState>) {
	Object.assign(map.state, update);

	for (const region of map.__regions) {
		for (const client of region.subClients) {
			client.mapUpdate(map.state);
		}
	}
}

export function hasAnyClients(map: ServerMap) {
	for (const region of map.__regions) {
		if (region.subClients.length > 0) {
			return true;
		}
	}

	return false;
}

export function createMinimap(world: World, map: ServerMap) {
	const { width, height } = map;
	const buffer = new Uint32Array(width * height);

	for (let y = 0; y < map.height; y++) {
		for (let x = 0; x < map.width; x++) {
			const tile = getTile(map, x, y);
			buffer[x + y * width] = getTileColor(tile, world.season);
		}
	}

	// map.entities = info.entities
	// 	.map(({ type, id, x, y }) => createAnEntity(type, id, x, y, {}, mockPaletteManager));

	// for (let i = 1; i <= 2; i++) {
	// 	for (const e of map.entities) {
	// 		if (e.minimap && e.minimap.order === i) {
	// 			const { color, rect } = e.minimap;
	// 			mapContext.fillStyle = colorToCSS(color);
	// 			mapContext.fillRect(Math.round(e.x + rect.x), Math.round(e.y + rect.y), rect.w, rect.h);
	// 		}
	// 	}
	// }

	// canvas.width = mapCanvas.width * scale;
	// canvas.height = mapCanvas.height * scale;
	// const context = canvas.getContext('2d')!;
	// context.save();

	// if (scale >= 1) {
	// 	disableImageSmoothing(context);
	// }

	// context.scale(scale, scale);
	// context.drawImage(mapCanvas, 0, 0);
	// context.restore();

	return new Uint8Array(buffer.buffer);
}

export function moveEntity(entity: ServerEntity, x: number, y: number, map: ServerMap) {
	const beforeMoveRegion = getExpectedRegion(entity, map);
	entity.x = x;
	entity.y = y;
	const afterMoveRegion = getExpectedRegion(entity, map);
	const regionChanged = beforeMoveRegion === afterMoveRegion;
	if (beforeMoveRegion) {
		if (canCollideWith(entity)) {
			removeItem(beforeMoveRegion.colliders, entity);
			invalidateRegionsCollider(beforeMoveRegion, map);
		}
		if (hasWalkableFlag(entity)) {
			removeItem(beforeMoveRegion.walkableMaps, entity);
			invalidateRegionsWalkable(beforeMoveRegion, map);
		}
	}

	if (regionChanged) {
		if (afterMoveRegion) {
			if (canCollideWith(entity)) {
				removeItem(beforeMoveRegion.colliders, entity);
				invalidateRegionsCollider(beforeMoveRegion, map);
			}
			if (hasWalkableFlag(entity)) {
				removeItem(beforeMoveRegion.walkableMaps, entity);
				invalidateRegionsWalkable(beforeMoveRegion, map);
			}
		}
		transferToRegion(entity, afterMoveRegion, map);
	} else {
		updateEntity(entity, regionChanged);
		updateRegion(entity, map);
	}

}

export function setWalls(serverMap: ServerMap, startX: number, startY: number, endX: number, endY: number, isXAxis: boolean, wallType: WallType): WallsHistory[] | undefined {
	const wallController = serverMap.controllers.find(w => w instanceof WallController) as WallController | undefined;
	if (wallController) {
		if (startX > endX) {
			let temp = startX;
			startX = endX;
			endX = temp;
		}
		if (startY > endY) {
			let temp = startY;
			startY = endY;
			endY = temp;
		}

		if (isXAxis) {
			endX--;
		} else {
			endY--;
		}

		const wallsHistory: WallsHistory[] = [];
		for (let y = startY; y <= endY; y++) {
			for (let x = startX; x <= endX; x++) {
				const type = wallController.setWall(x, y, isXAxis, wallType);
				wallsHistory.push({x, y, type, isXAxis});
			}
		}
		return wallsHistory;
	}

	return undefined;
}

export function setWall(serverMap: ServerMap, x: number, y: number, isXAxis: boolean, wallType: WallType): WallsHistory[] | undefined {
	const wallController = serverMap.controllers.find(w => w instanceof WallController) as WallController | undefined;
	if (wallController) {
		const type = wallController.setWall(x, y, isXAxis, wallType);
		return [{ x, y, type, isXAxis }];
	}
	return undefined;
}

export function setWallsToHistory(serverMap: ServerMap, history: WallsHistory[]): WallsHistory[] | undefined {
	const wallController = serverMap.controllers.find(w => w instanceof WallController) as WallController | undefined;
	if (wallController) {
		const wallsHistory: WallsHistory[] = [];
		for (const {x, y, isXAxis, type } of history) {
			const prevType = wallController.setWall(x, y, isXAxis, type);
			wallsHistory.push({x, y, isXAxis, type: prevType});
		}
		return wallsHistory;
	}
	return undefined;
}

export function getWallType(serverMap: ServerMap, x: number, y: number, isXAxis: boolean): WallType {
	const wallController = serverMap.controllers.find(c => c instanceof WallController) as (WallController | undefined);
	return wallController ? wallController.getWallTypeAt(x, y, isXAxis) : WallType.None;
}

export function getWallsCount(serverMap: ServerMap) {
	const wallController = serverMap.controllers.find(c => c instanceof WallController) as (WallController | undefined);
	if (wallController) return wallController.count;
	return undefined;
}

const clientCoolDown = new Map<IClient, number>();

export function addMapEditCooldown(client: IClient, cont: number, now: number) {
	clientCoolDown.set(client, Math.max(clientCoolDown.get(client) || 0, cont + now));
}

export function isMapEditCooled(client: IClient, now: number) {
	const time = clientCoolDown.get(client);
	if (!time) return false;
	return time > now;
}

export function clearCoolDown(client: IClient) {
	clientCoolDown.delete(client);
}

export function isOutsideEditableArea(x: number, y: number, map: ServerMap): boolean {
	if (!map.editableArea) return isOutsideMap(x, y, map);
	const rect = map.editableArea;
	return x < rect.x || y < rect.y || x >= rect.x + rect.w  || y >= rect.y + rect.h;
}

export function isPrivateMap(map: ServerMap) {
	return map.id === 'house' || map.id === 'island' || map.id === 'house2';
}

export function incrementEditableEntitiesCount(map: ServerMap, entity: ServerEntity) {
	if (map.id === 'house' || map.id === 'house2') {
		if (placeableHouseEntitiesMap.get(entity.type)) {
			map.editableEntitiesCount++;
			return true;
		}
	}
	return false;
}

export function decrementEditableEntitiesCount(map: ServerMap, entity: ServerEntity) {
	if (map.editableEntitiesCount <= 0) {
		return false;
	}

	if (map.id === 'house' || map.id === 'house2') {
		if (placeableHouseEntitiesMap.get(entity.type)) {
			map.editableEntitiesCount--;
			return true;
		}
	}
	return false;
}

export function setMapLimits(map: ServerMap, client: IClient) {
	const objectLimit = mapEditableObjectLimit(map, client);
	const wallLimit = mapEditableWallLimit(map, client);

	map.editableObjectLimits = objectLimit || 0;
	map.editableWallLimits = wallLimit;
}

export function addLightToLightController(map: ServerMap, entity: ServerEntity) {
	if (hasFlag(entity.flags, EntityFlags.OnOff)) {
		const lightController = map.controllers.find(c => c instanceof LightController) as (LightController | undefined);
		if (lightController) {
			lightController.addLightEntity(entity);
		}
	}
}

export function removeLightFromLightController(map: ServerMap, entity: ServerEntity) {
	if (hasFlag(entity.flags, EntityFlags.OnOff)) {
		const lightController = map.controllers.find(c => c instanceof LightController) as (LightController | undefined);
		if (lightController) {
			lightController.removeLightEntity(entity);
		}
	}
}
type EntityFilterFn = (entity: ServerEntity) => boolean;


export function encodeOneEntity(entity: ServerEntity, strings: Map<string, number> = new Map()) {
	const typeName = getEntityTypeName(entity.type);
	const x = entity.x;
	const y = entity.y;
	const options = entity.options;
	const entityName = encodeString(typeName);
	const name = encodeString(entity.name || null);

	const size = getBufferLengthWithLength(entityName) + getBufferLengthWithLength(name) + BYTE_LEN_UINT16 + BYTE_LEN_UINT16  + BYTE_LEN_UINT16 + getAnyLength(entity.options, strings);
	const writer = createBinaryWriter(size);
	writeUint8Array(writer, entityName);
	writeUint8Array(writer, name);
	writeCoordX(writer, x);
	writeCoordY(writer, y);
	writeUint16(writer, entity.state);
	writeAny(writer, options, strings);
	return getWriterBuffer(writer);
}

export function encodeEntities(entities: ServerEntity[], strings: Map<string, number> = new Map()) {
	const entityBuffers: Uint8Array[] = entities.map(e => encodeOneEntity(e, strings));
	const sizes = entityBuffers.map(e => getBufferLengthWithLength(e));
	let size = getLength(sizes.length);
	for (const s of sizes) {
		size += s;
	}
	const writer = createBinaryWriter(size);
	writeLength(writer, sizes.length);
	for (const buffer of entityBuffers) {
		writeUint8Array(writer, buffer);
	}
	return getWriterBuffer(writer);
}

export function clearMapEntities(world: World, map: ServerMap, filter: EntityFilterFn = () => true) {
	const entitiesToRemove: ServerEntity[] = [];
	for (let i = 0; i < map.__regions.length; i++) {
		for (let j = 0; j < map.__regions[i].entities.length; j++) {
			if (filter(map.__regions[i].entities[j])) {
				entitiesToRemove.push(map.__regions[i].entities[j]);
			}
		}
	}
	let i = 0;
	while (entitiesToRemove.length) {
		const entity = entitiesToRemove.shift()!;
		if (world.removeEntity(entity, map)) {
			if (entity.deLoad) {
				entity.deLoad();
			}
			i++;
		}
	}
	return i;
}

export function clearMapTiles(map: ServerMap, tileType = TileType.Grass) {
	let c = 0;
	for (let y = 0, i = 8; y < map.height; y++) {
		for (let x = 0; x < map.width; x++, i++) {
			if (getTile(map, x, y) !== tileType) {
				setTile(map, x, y, tileType);
				c++;
			}
		}
	}
	return c;
}

export function clearMap(world: World, map: ServerMap, everything: boolean) {
	const removedEntities = clearMapEntities(world, map, everything ? everythingFilter : safeEntityFilter);
	const changeTiles = clearMapTiles(map, map.defaultTile);
	return { removedEntities, changeTiles };
}


export interface DecodedEntity {
	typeName: string;
	name: string | null;
	x: number,
	y: number,
	state: number;
	options: EntityOrPonyOptions | null
}

export function decodeOneEntity(buffer: Uint8Array, strings: string[], version: number): DecodedEntity {
	const reader = createBinaryReader(buffer);
	const typeName = decodeStringFromUint8Array(readUint8Array(reader))!;
	const name = decodeStringFromUint8Array(readUint8Array(reader));
	const x = readCoordX(reader);
	const y = readCoordY(reader);
	let state = 0;
	if (version > 1) {
		state = readUint16(reader);
	}

	const options = readAny(reader, strings, false);

	return { typeName, name, x, y, options, state };
}

export function decodeEntities(buffer: Uint8Array, version: number) {
	const reader = createBinaryReader(buffer);
	const length = readLength(reader);
	const strings: string[] = [];
	const entities: DecodedEntity[] = [];
	for (let i = 0; i < length; i++) {
		entities.push(decodeOneEntity(readUint8Array(reader)!, strings, version));
	}
	return entities;
}

export function serializeMapEverything(map: ServerMap, accountId: string, filter: EntityFilterFn = (entity) => !entity.client) {
	const entities: ServerEntity[] = [];
	for (const region of map.__regions) {
		for (const entity of region.entities) {
			if (filter(entity)) {
				entities.push(entity);
			}
		}
	}
	const date = encodeString(new Date().toISOString());
	const mapName = encodeString(map.id);
	const accountIdBuffer = encodeString(accountId);
	const width = map.width;
	const height = map.height;
	const tileBuffer = serializeTiles(map);

	const entityBuffer = encodeEntities(entities, new Map());
	const size = BYTE_LEN_UINT8 +
	getBufferLengthWithLength(date) +
	getBufferLengthWithLength(mapName) +
	getBufferLengthWithLength(accountIdBuffer) +
	BYTE_LEN_UINT16 + BYTE_LEN_UINT16 + getBufferLengthWithLength(tileBuffer) + getBufferLengthWithLength(entityBuffer);
	const writer = createBinaryWriter(size);
	writeUint8(writer, MAP_SAVE_VERSION);
	writeUint8Array(writer, date);
	writeUint8Array(writer, accountIdBuffer);
	writeUint8Array(writer, mapName);
	writeUint16(writer, width);
	writeUint16(writer, height);
	writeUint8Array(writer, tileBuffer);
	writeUint8Array(writer, entityBuffer);

	return getWriterBuffer(writer);
}

export interface SerializedMap {
	date: Date;
	mapName: string;
	width: number;
	height: number;
	tiles: number[];
	entities: DecodedEntity[];
}

export interface SerializeEditorCache {
	date: Date;
	accountId: string;
	mapName: string;
	entities: DecodedEntity[];
}

export function deserializeMapEverything(buffer: Uint8Array): SerializedMap {
	const reader = createBinaryReader(buffer);
	const version = readUint8(reader);
	if (version === 1 || version === MAP_SAVE_VERSION) {
		const dateString = decodeStringFromUint8Array(readUint8Array(reader))!;
		const date = new Date(dateString);
		/*const accountId = */ decodeStringFromUint8Array(readUint8Array(reader))!;
		const mapName = decodeStringFromUint8Array(readUint8Array(reader)) || 'main';
		const width = readUint16(reader);
		const height = readUint16(reader);
		const tiles = deserializeTiles(readUint8Array(reader)!);
		const entities = decodeEntities(readUint8Array(reader)!, version);
		return {
			date, mapName, width, height, tiles, entities,
		};
	} else {
		throw new Error(`Map deserializer missing for version ${version}`);
	}
}

const safeEntityFilter = (entity: ServerEntity) => (!isPony(entity) && entity.type !== item.type && !entity.trigger && !entity.doNotDeload && !entity.bobs && !entity.serverUpdate && !entity.update && !entity.wayPoints && !entity.interact);
const everythingFilter = (entity: ServerEntity) => !entity.client && entity.type !== item.type && !entity.doNotDeload;


const mapStoreLocation = ['store', 'map-saves'];
const ex = '.atmap';
export async function saveMapInStore(map: ServerMap, everything: boolean, accountId: string, name?: string) {
	const dirPath = pathTo(...mapStoreLocation);
	if (!fs.existsSync(dirPath)) {
		await fs.promises.mkdir(dirPath);
	}
	name = name || map.id;
	const buffer = serializeMapEverything(map, accountId, everything ? everythingFilter : safeEntityFilter);
	const uniqueName = await bruteUniqueName(name, ex, name => fs.existsSync(pathTo(...[...mapStoreLocation, name])));
	const actualLocation = pathTo(...[...mapStoreLocation, uniqueName]);
	await fs.promises.writeFile(actualLocation, buffer);
	return uniqueName;
}

function applySerializedMap(world: World, targetMap: ServerMap, serializedMap: SerializedMap, recreate: boolean) {
	if (targetMap.width !== serializedMap.width || targetMap.height !== serializedMap.height) {
		throw new Error('Map size incompatible!');
	}
	if (recreate) {
		clearMap(world, targetMap, false);
	}
	for (let y = 0, i = 0; y < targetMap.height; y++) {
		for (let x = 0; x < targetMap.width; x++ , i++) {
			world.setTile(targetMap, x, y, serializedMap.tiles[i]);
		}
	}
	let failed = 0;
	let loaded = 0;

	for (const decodedEntity of serializedMap.entities) {
		const typeNumber = getEntityType(decodedEntity.typeName);
		if (typeNumber !== 0) {
			const entity = createAnEntity(typeNumber, 0, decodedEntity.x, decodedEntity.y, decodedEntity.options || {}, mockPaletteManager, world);
			if (decodedEntity.state) {
				entity.state = decodedEntity.state;
			}
			world.addEntity(entity, targetMap);
			loaded++;
		} else {
			failed++;
		}
	}


	return { failed, loaded };
}

export async function loadMapFromStore(world: World, serverMap: ServerMap, mapName: string, recreate: boolean) {
	const dirPath = pathTo(...mapStoreLocation);
	if (!fs.existsSync(dirPath)) {
		await fs.promises.mkdir(dirPath);
	}
	const mapLocations = [mapName, `${mapName}${ex}`];
	for (const mapName of mapLocations) {
		const path = pathTo(...[...mapStoreLocation, mapName]);
		if (fs.existsSync(path)) {
			const buffer = await fs.promises.readFile(path);

			const serializedMap = deserializeMapEverything(new Uint8Array(buffer));
			const data = applySerializedMap(world, serverMap, serializedMap, recreate);
			return {
				...data,
				mapName
			};
		}
	}
	return null;
}

const mapStoreCacheLocation = ['store', 'map-saves-cache'];
const ex2 = '.atcachemap';
export async function saveMapEditorCache(world: World, map: ServerMap, accountId: string, name?: string) {
	const dirPath = pathTo(...mapStoreCacheLocation);
	if (!fs.existsSync(dirPath)) {
		await fs.promises.mkdir(dirPath);
	}
	name = name || map.id;
	const uniqueName = await bruteUniqueName(name, ex2, name => fs.existsSync(pathTo(...[...mapStoreCacheLocation,  name])));
	const mapEntities = Array.from(world.editorAdded);
	const allEntities: ServerEntity[] = [];
	for (const [, entities] of mapEntities) {
		for (const added of entities) {
			for (const entity of added.entities) {
				const worldMap = world.maps.find(m => m.__regions.some(r => includes(r.entities, entity)));
				if (worldMap === map) {
					allEntities.push(entity);
				}
			}
		}
	}
	const entityBuffer = encodeEntities(allEntities, new Map());
	const date = new Date().toISOString();
	const dateString = encodeString(date);
	const accountIdBuffer = encodeString(accountId);
	const mapName = encodeString(map.id);
	const size = BYTE_LEN_UINT8 + getBufferLengthWithLength(dateString) + getBufferLengthWithLength(accountIdBuffer) + getBufferLengthWithLength(mapName) + getBufferLengthWithLength(entityBuffer);
	const writer = createBinaryWriter(size);
	writeUint8(writer, MAP_SAVE_VERSION);
	writeUint8Array(writer, dateString);
	writeUint8Array(writer, accountIdBuffer);
	writeUint8Array(writer, mapName);
	writeUint8Array(writer, entityBuffer);
	const actualLocation = pathTo(...[...mapStoreCacheLocation, uniqueName]);
	await fs.promises.writeFile(actualLocation, getWriterBuffer(writer));
	return uniqueName;
}

export async function getMapInfos(): Promise<WorldMapFileData[]> {
	const dirPath = pathTo(...mapStoreLocation);
	if (!fs.existsSync(dirPath)) {
		return [];
	}
	const files = await fs.promises.readdir(dirPath);
	const filteredFiles = files.filter(f => f.endsWith(ex));
	const mapInfos: WorldMapFileData[] = [];
	const accountsCache = new Map<string, string>();
	for (const fileName of filteredFiles) {
		try {
			const buffer = await fs.promises.readFile(pathTo(...[...mapStoreLocation, fileName]));
			const reader = createBinaryReader(new Uint8Array(buffer));
			const version = readUint8(reader);
			if (version === MAP_SAVE_VERSION || version === 1) {
				const date = decodeStringFromUint8Array(readUint8Array(reader))!;
				const accountId = decodeStringFromUint8Array(readUint8Array(reader))!;
				const mapName = decodeStringFromUint8Array(readUint8Array(reader))!;
				let accountName = accountsCache.get(accountId);
				try {
					if (!accountName) {
						const account = await Account.findById(accountId);
						if (account) {
							accountsCache.set(accountId, account.name);
							accountName = account.name;
						}
					}
				} catch {}
				accountName = accountName || accountId;
				mapInfos.push({
					accountName,
					date,
					mapName,
					fileName
				});
			}
		} catch { }
	}
	return mapInfos;
}


export function deserializeEditorCache(buffer: Uint8Array): SerializeEditorCache {
	const reader = createBinaryReader(buffer);
	const version = readUint8(reader);
	if (version === 1 || version === MAP_SAVE_VERSION) {
		const date = decodeStringFromUint8Array(readUint8Array(reader))!;
		const accountId = decodeStringFromUint8Array(readUint8Array(reader))!;
		const actualMapName = decodeStringFromUint8Array(readUint8Array(reader))!;
		const entities = decodeEntities(readUint8Array(reader)!, version);
		return {
			date: new Date(date),
			accountId,
			mapName: actualMapName,
			entities
		};
	}
	throw new Error(`Cache deserializer missing for version ${version}`);
}


export async function loadMapCache(world: World, map: ServerMap, mapName: string, accountId: string) {
	const dirPath = pathTo(...mapStoreCacheLocation);
	if (!fs.existsSync(dirPath)) {
		await fs.promises.mkdir(dirPath);
	}
	const mapLocations = [mapName, `${mapName}${ex2}`];
	for (const mapName of mapLocations) {
		const path = pathTo(...[...mapStoreCacheLocation, mapName]);
		if (fs.existsSync(path)) {
			const buffer = await fs.promises.readFile(path);
			const { entities } = deserializeEditorCache(new Uint8Array(buffer));
			let failed = 0;
			let loaded = 0;

			for (const decodedEntity of entities) {
				const typeName = decodedEntity.typeName;
				const typeNumber = getEntityType(typeName);
				const arr = world.editorAdded.get(accountId) || [];
				world.editorAdded.set(accountId, arr);
				if (typeNumber !== 0) {
					const entity = createAnEntity(typeNumber, 0, decodedEntity.x, decodedEntity.y, decodedEntity.options || {}, mockPaletteManager, world);
					if (decodedEntity.state) {
						entity.state = decodedEntity.state;
					}

					world.addEntity(entity, map);
					const obj = arr.find(a => a.name === typeName);
					if (obj) {
						obj.entities.push(entity);
					} else {
						arr.push({name: decodedEntity.typeName, entities: [entity]});
					}
					loaded++;
				} else {
					failed++;
				}
			}
			return { mapName, loaded, failed };

		}
	}
	return null;
}


export async function getMapCacheInfos(): Promise<WorldMapFileData[]> {
	const dirPath = pathTo(...mapStoreCacheLocation);
	if (!fs.existsSync(dirPath)) {
		return [];
	}
	const files = await fs.promises.readdir(dirPath);
	const filteredFiles = files.filter(f => f.endsWith(ex2));
	const mapInfos: WorldMapFileData[] = [];
	const accountsCache = new Map<string, string>();
	for (const fileName of filteredFiles) {
		try {
			const buffer = await fs.promises.readFile(pathTo(...[...mapStoreCacheLocation, fileName]));
			const reader = createBinaryReader(new Uint8Array(buffer));
			const version = readUint8(reader);
			if (version === MAP_SAVE_VERSION || version === 1) {
				const date = decodeStringFromUint8Array(readUint8Array(reader))!;
				const accountId = decodeStringFromUint8Array(readUint8Array(reader))!;
				const mapName = decodeStringFromUint8Array(readUint8Array(reader))!;
				let accountName = accountsCache.get(accountId);
				try {
					if (!accountName) {
						const account = await Account.findById(accountId);
						if (account) {
							accountsCache.set(accountId, account.name);
							accountName = account.name;
						}
					}
				} catch {}
				accountName = accountName || accountId;
				mapInfos.push({
					accountName,
					date,
					mapName,
					fileName
				});
			}
		} catch { }
	}
	return mapInfos;
}

function getCrossRegions(region: ServerRegion, map: ServerMap, right: boolean): ServerRegion[] {
	const regionCenter = region;
	const regionIndex = map.__regions.indexOf(region);
	const regionTop = map.__regions[regionIndex - map.regionsX];
	const regionBottom = map.__regions[regionIndex + map.regionsX];
	let sideRegion1: ServerRegion | undefined = undefined;
	let sideRegion2: ServerRegion | undefined = undefined;
	let sideRegion3: ServerRegion | undefined = undefined;

	if (right) {
		if (regionCenter.x < map.regionsX - 1) {
			sideRegion1 = map.__regions[regionIndex + 1 - map.regionsX];
			sideRegion2 = map.__regions[regionIndex + 1];
			sideRegion3 = map.__regions[regionIndex + 1 + map.regionsX];
		}
	} else {
		if (regionCenter.x > 0) {
			sideRegion1 = map.__regions[regionIndex - 1 - map.regionsX];
			sideRegion2 = map.__regions[regionIndex - 1];
			sideRegion3 = map.__regions[regionIndex - 1 + map.regionsX];
		}
	}
	return [regionCenter, regionTop, regionBottom, sideRegion1, sideRegion2, sideRegion3].filter(r => r) as ServerRegion[];
}
