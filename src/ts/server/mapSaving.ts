import * as entities from '../common/entities';
import { getEntityTypeName } from '../common/entities';
import { TileType } from '../common/interfaces';
import { isPony } from '../common/pony';
import { mockPaletteManager } from '../common/ponyInfo';
import { getTile } from '../common/worldMap';
import { ServerEntity, ServerMap } from './serverInterfaces';
import { setTile } from './serverMap';
import { World } from './world';

export interface SerializedMap {
	entities: { type: string, x: number, y: number }[];
	tiles: { type: TileType, x: number, y: number }[];
	height: number;
	width: number;
	id: string;
}

export type EntityFilterFn = (entity: ServerEntity) => boolean;
export function clearMapEntities(world: World, map: ServerMap, filter: EntityFilterFn = () => true) {
	const entitiesToRemove: ServerEntity[] = [];
	for (let i = 0; i < map.regions.length; i++) {
		for (let j = 0; j < map.regions[i].entities.length; j++) {
			if (filter(map.regions[i].entities[j])) {
				entitiesToRemove.push(map.regions[i].entities[j]);
			}
		}
	}
	let i = 0;
	while (entitiesToRemove.length) {
		console.log('stuck', i, entitiesToRemove.length)
		if (world.removeEntity(entitiesToRemove.shift()!, map)) {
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

export function clearMap(world: World, map: ServerMap, fn?: EntityFilterFn) {
	const removedEntities = clearMapEntities(world, map, fn);
	const changeTiles = clearMapTiles(map, map.defaultTile);
	return { removedEntities, changeTiles };
}

export function serializeMapIgnore(entity: ServerEntity) {
	return (!isPony(entity) && entity.type !== entities.item.type && !entity.trigger && !entity.update && !entity.wayPoints && !entity.interact);
}

export function serializeMap(map: ServerMap): SerializedMap {
	const entities: SerializedMap['entities'] = [];
	const tiles: SerializedMap['tiles'] = [];
	for (let i = 0; i < map.regions.length; i++) {
		for (let j = 0; j < map.regions[i].entities.length; j++) {
			if (serializeMapIgnore(map.regions[i].entities[j])) {
				const entity = map.regions[i].entities[j];
				entities.push({ type: getEntityTypeName(entity.type), x: entity.x , y: entity.y });
			}
		}
	}

	for (let y = 0, i = 8; y < map.height; y++) {
		for (let x = 0; x < map.width; x++ , i++) {
			tiles.push({ type: getTile(map, x, y), x, y});
		}
	}
	return { entities, tiles, height: map.height, width: map.width, id: map.id };
}

export function deserializeMap(world: World, map: ServerMap, data: SerializedMap) {
	if (data.height !== map.height || data.width !== map.width) {
		throw new Error(`Map is incompatible with this map`);
	}
	clearMap(world, map, serializeMapIgnore);

	const empty = {};
	for (const entity of data.entities) {
		const type = entities.getEntityType(entity.type);
		if (type !== 0) {
			const createdEntity = entities.createAnEntity(type, 0, entity.x, entity.y, empty, mockPaletteManager, world);
			world.addEntity(createdEntity, map);
		}
	}
	for (const tile of data.tiles) {
		setTile(map, tile.x, tile.y, tile.type);
	}
}
