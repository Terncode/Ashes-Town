import { fromByteArray } from 'base64-js';
import { MapId } from '../../../common/interfaces/adminInterfaces';
import { MapType } from '../../../common/interfaces/commonInterfaces';
import {
	EntityFlags, EntityOrPonyOptions, EntityState, Rect, TileType
} from '../../../common/interfaces/interfaces';
import { IClient, MapUsage, ServerMap } from '../../serverInterfaces';
import { createServerMap, serializeTiles, setTile } from '../../serverMap';
import { goToMap, World } from '../../world';
import { mainMinimapMap } from './minimap';
import { deserializeTilesFromString } from '../../../common/compress';
import * as paths from '../../paths';
import * as fs from 'fs';
import { MINUTE } from '../../../common/constants';
import { createFSSafeName, removeItem } from '../../../common/utils';
import { createAnEntity, getEntityType, getEntityTypeName } from '../../../common/entities';
import { mockPaletteManager } from '../../../common/paletteManager';
import { entitySerialization } from '../../entitySerializer/entitySerialization';
import { controllersDefined } from '../../controllers/controllerUtils';

interface EventConfig {
	maps: MapData[];
}

const configDir = ['store','event-configs'];
const settingsPath = paths.pathTo('store', `settings.json`);
const eventSetting = paths.pathTo('store', `event-settings.json`);
const eventSettingCopy = paths.pathTo('store', `event-settings-copy.json`);

interface Serialization<A> {
    type: string;
    data: A;
}

interface SerializedEntity<A = any> {
	id: number;
    type: string;
    x: number;
    y: number;
	z?: number;
	flags: EntityFlags;
	state: EntityState;
	options?: EntityOrPonyOptions;
    data?: Serialization<A>;
}

interface MapData {
    name: string;
    id: string;
	spawnArea: Rect;
	spawns: [string, Rect][],
	type: MapType;
	defaultTile: TileType;
    width: number;
    height: number;
	regionsX: number;
	regionsY: number;
    tiles: string;
    entities: SerializedEntity[];
    controllers: Serialization<string>[];
}

export function serializePublicMap(map: ServerMap, name: string) {
	const mapData: MapData = {
		name,
		id: map.id,
		spawnArea: map.spawnArea,
		spawns: Array.from(map.spawns),
		type: map.type,
		defaultTile: map.defaultTile,
		regionsX: map.regionsX,
		regionsY: map.regionsY,
		height: map.height,
		width: map.width,
		tiles: fromByteArray(serializeTiles(map)),
		entities: serializeEntities(map),
		controllers: map.controllers.map(e => {
			return {
				type: e.name,
				data: e.serialize()
			};
		}),
	};

	return mapData;
}

function serializeEntities(map: ServerMap) {
	const entitiesSerialized: SerializedEntity<any>[] = [];
	for (const { entities } of map.__regions) {
		for (const entity of entities) {
			if (!entity.client && !entity.preventSave) {
				entitiesSerialized.push({
					id: entity.id,
					type: getEntityTypeName(entity.type),
					x: entity.x,
					y: entity.y,
					z: entity.z,
					state: entity.state,
					flags: entity.flags,
					options: entity.options,
					data: entity.data,
				});
			}
		}
	}
	return entitiesSerialized;
}

function deserializeEntities(entities: SerializedEntity<any>[], map: ServerMap, world: World) {
	for (const entity of entities) {
		const type = getEntityType(entity.type);
		if (type) {
			const createdEntity = createAnEntity(
				getEntityType(entity.type), entity.id, entity.x, entity.y,
				entity.options, mockPaletteManager, world
			);
			if (entity.z) {
				createdEntity.z = entity.z;
			}
			if (entity.flags) {
				createdEntity.flags = entity.flags;
			}
			if (entity.state) {
				createdEntity.state = entity.state;
			}
			entitySerialization(createdEntity, world, entity.data);
			world.addEntity(createdEntity, map);
		}
	}
}

export function deserializePublicMap(world: World, mapData: MapData, force = false) {
	if (!force && world.maps.some(e => e.id === mapData.id)) {
		throw new Error('Map with same id already presented');
	}

	const map = createServerMap(
		mapData.id as MapId, mapData.type ?? MapType.None, mapData.regionsX, mapData.regionsY,
		mainMinimapMap(undefined, undefined, world.holiday), mapData.defaultTile ?? TileType.Grass, MapUsage.Public, world
	);

	if (mapData.spawnArea) {
		map.spawnArea = mapData.spawnArea;
	}

	if (mapData.spawns) {
		map.spawns = new Map(mapData.spawns);
	}

	const decodedTiles = deserializeTilesFromString(mapData.tiles);
	for (let y = 0, i = 0; y < map.height; y++) {
		for (let x = 0; x < map.width; x++ , i++) {
			setTile(map, x, y, decodedTiles[i]);
		}
	}

	world.maps.push(map);
	deserializeEntities(mapData.entities, map, world);
	return map;
}

export function moveAllClientsFromMapToMap(world: World, from: ServerMap, to: ServerMap) {
	if (!(world.maps.some(e => e.id === from.id) && world.maps.some(e => e.id === to.id))) {
		throw new Error('Maps are not on world');
	}
	const clients = new Set<IClient>();
	for (const region of from.__regions) {
		for (const client of region.subClients) {
			if (!clients.has(client)) {
				clients.add(client);
				goToMap(world, client, to.id);
			}
		}
	}
	return clients;
}

export function takeEventSnapshot(world: World): EventConfig {
	return {
		maps: world.maps.map(map => serializePublicMap(map, map.id)),
	};
}

export function applyEventSnapshot(world: World, config: EventConfig) {
	const toRemove = [...world.maps];
	for (let i = 0; i < config.maps.length; i++) {
		const mapData = config.maps[i];
		const serverMap = deserializePublicMap(world, mapData, true);
		if (i === 0) {
			for (const mapToRemove of toRemove) {
		 		moveAllClientsFromMapToMap(world, mapToRemove, serverMap);
		 	}
		}
		for (let j = 0; j < mapData.controllers.length; j++) {
			const ctrl = mapData.controllers[j];
			const defined = controllersDefined.find(e => e.name === ctrl.type);
			if (defined) {
				try {
					const controller = defined.ctrl.deserialize(ctrl.data, world);
					serverMap.controllers.push(controller);
					controller.initialize?.(Date.now());
				} catch (error) {
					console.error(ctrl.type, error);
				}
			} else {
				console.log(`Missing controller ${ctrl.type}`);
			}
		}
	}
	for (const map of toRemove) {
		removeItem(world.maps, map);
	}
}

export function prepareEvent(world: World): boolean {
	let applied = false;
	if (fs.existsSync(eventSetting)) {
		const raw = fs.readFileSync(eventSetting, 'utf-8');
		const configR = JSON.parse(raw) as EventConfig;
		applyEventSnapshot(world, configR);
		applied = true;
	}


	setInterval(() => {
		saveEvent(world);
	}, MINUTE * 5);
	return applied;
}

export async function saveEvent(world: World, fileName?: string) {
	const data = takeEventSnapshot(world);
	if (fileName) {
		const dir = paths.pathTo(...configDir);
		if (!fs.existsSync(dir)) {
			fs.mkdirSync(dir);
		}
		const file = paths.pathTo(...configDir, `${createFSSafeName(fileName)}.json`);
		await fs.promises.writeFile(file, JSON.stringify(data), 'utf-8');
		return file;
	} else {
		if (fs.existsSync(eventSetting)) {
			await fs.promises.copyFile(eventSetting, eventSettingCopy);
		}
		await fs.promises.writeFile(eventSetting, JSON.stringify(data), 'utf-8');
		return eventSetting;
	}
}


export function saveEventConfig(aConfig: EventConfig) {
	return fs.promises.writeFile(settingsPath, JSON.stringify(aConfig), 'utf8');
}

