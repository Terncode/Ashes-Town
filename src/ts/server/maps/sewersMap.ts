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
	const map = createServerMap('sewers', MapType.Sewers, mapSize, mapSize, TileType.None, MapUsage.Public);

	// initialize tiles
	map.tilesLocked = true;
    deserializeMap(map, mapData);
    
    map.spawnArea = rect(map.width / 2, map.height / 2, 0, 0);
    map.spawns.set('entrance1', rect(47.025, 27.9, 1, 1));
    map.spawns.set('entrance-top', rect(60.75, 4.5, 1.5, 1));
    map.spawns.set('entrance-left', rect(10 * 0.9, 93 * 0.9, 2, 2));
    map.spawns.set('entrance-bottomleft', rect(27, 124, 2, 1.5));
    map.spawns.set('entrance-bottomright', rect(108, 115, 2, 1.5));
    map.spawns.set('entrance-topright', rect(114, 42, 1, 1));
    
    if (!DEVELOPMENT) {
		snapshotTiles(map);
	}

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	//Spawn upper
	add(entities.sewersLadder(47.5, 27));
	add(entities.triggerManhole(47.5, 27)).trigger = (_, client) => goToMap(world, client, '', 'manhole1');
	
	add(entities.sewersWall1(61.5, 4));
	add(entities.sewersWall1(58.875, 4));
	add(entities.sewersWall1(64.125, 4));

	//Spawn top
	add(entities.sewersLadder(61.5, 4.042));
	add(entities.triggerManhole(61.5, 4)).trigger = (_, client) => goToMap(world, client, '', 'manhole-top');

	add(entities.sewersWall1(47.5, 27));
	add(entities.sewersWall2(44.875, 27));
	add(entities.sewersWall2(50.125, 27));

	//Spawn boat
	add(entities.sewersLadder(10, 83));
	add(entities.triggerManhole(10, 83)).trigger = (_, client) => goToMap(world, client, '', 'manhole-boat');
	
	add(entities.sewersWall2(10, 83));
	add(entities.sewersWall2(7.375, 83));
	add(entities.sewersWall1(12.625, 83));

	//Spawn bottomleft
	add(entities.sewersLadder(28, 123));
	add(entities.triggerManhole(28, 123)).trigger = (_, client) => goToMap(world, client, '', 'manhole-bottomleft');
	
	add(entities.sewersWall2(28, 123));
	add(entities.sewersWall2(25.375, 123));
	add(entities.sewersWallCornerLeft(25.375, 123.25));
	add(entities.sewersWall1(30.625, 123));

	//Spawn bottomright
	add(entities.sewersLadder(109, 114));
	add(entities.triggerManhole(109, 114)).trigger = (_, client) => goToMap(world, client, '', 'manhole-bottomright');
	
	add(entities.sewersWall2(109, 114));
	add(entities.sewersWall2(106.375, 114));
	add(entities.sewersWall1(111.625, 114));
	add(entities.sewersWallCornerRight(114.25, 114.25));

	//Spawn topright
	add(entities.sewersLadder(114.5, 41));
	add(entities.triggerManhole(114.5, 41)).trigger = (_, client) => goToMap(world, client, '', 'manhole-topright');
	
	add(entities.sewersWall2(114.5, 41));
	add(entities.sewersWall1(111.875, 41));
	add(entities.sewersWallCornerRight(117.1526, 41.25));

	return map;
}
