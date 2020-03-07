import * as fs from 'fs';
import * as entities from '../../common/entities';
import { rect } from '../../common/rect';
import { TileType, MapType } from '../../common/interfaces';
import { createServerMap, deserializeMap, snapshotTiles } from '../serverMap';
import { World, goToMap } from '../world';
import { ServerMap, ServerEntity, MapUsage } from '../serverInterfaces';
import { pathTo } from '../paths';
import { addSpawnPointIndicators } from '../mapUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'sewers.json'), 'utf8'));

export function createSewersMap(world: World): ServerMap {
	const mapSize = 18;
	const map = createServerMap('custom', MapType.Sewers, mapSize, mapSize, TileType.None, MapUsage.Public);

	// initialize tiles
	map.tilesLocked = true;
    deserializeMap(map, mapData);
    
    map.spawnArea = rect(map.width / 2, map.height / 2, 0, 0);
    map.spawns.set('entrance1', rect(47.025, 27.9, 1, 1));
    map.spawns.set('entrance-top', rect(60.75, 4.5, 1.5, 1));
    map.spawns.set('entrance-left', rect(10 * 0.9, 93 * 0.9, 2, 2));
    map.spawns.set('entrance-bottomleft', rect(30 * 0.9, 138 * 0.9, 2, 2));
    map.spawns.set('entrance-bottomright', rect(119.5 * 0.9, 128 * 0.9, 2, 2));
    map.spawns.set('entrance-topleft', rect(126.5 * 0.9, 47 * 0.9, 2, 2));
    
    if (!DEVELOPMENT) {
		snapshotTiles(map);
	}

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	//Triggers
	add(entities.sewersLadder(47.5, 27));
	add(entities.triggerManhole(47.5, 27)).trigger = (_, client) => goToMap(world, client, '', 'manhole1');

	add(entities.sewersLadder(61.5, 4));
	add(entities.triggerManhole(61.5, 4)).trigger = (_, client) => goToMap(world, client, '', 'manhole-top');

	//Upper
	add(entities.sewersWall1(61.5, 4));
	add(entities.sewersWall1(58.875, 4));
	add(entities.sewersWall1(64.125, 4));

	return map;
}
