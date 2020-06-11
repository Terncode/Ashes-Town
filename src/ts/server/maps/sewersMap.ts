import * as fs from 'fs';
import * as entities from '../../common/entities';
import { rect } from '../../common/rect';
import { TileType, MapType } from '../../common/interfaces';
import { createServerMap, deserializeMap, snapshotTiles } from '../serverMap';
import { World, goToMap } from '../world';
import { ServerMap, ServerEntity, MapUsage } from '../serverInterfaces';
import { pathTo } from '../paths';
import { addSpawnPointIndicators } from '../mapUtils';
import { createSewersSideWallsMaker } from '../controllerUtils';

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
	const addSewerWall = createSewersSideWallsMaker(world, map);

	//lights
	add(entities.neon1(49, 27.5));
	add(entities.neon1(54, 27.5));
	add(entities.neon1(59, 27.5));
	add(entities.neon1(64.25, 27.5));

	//Spawn upper
	add(entities.sewersLadder(47.5, 27));
	add(entities.triggerManhole(47.5, 27)).trigger = (_, client) => goToMap(world, client, '', 'manhole1');
	
	add(entities.sewersWall1(61.5, 4));
	add(entities.sewersWallCornerLeft(61.5, 4));
	add(entities.sewersWallCornerRight(64.125, 4));

	addSewerWall(60.1, 4.25, 31, false);
	addSewerWall(62.97, 4.25, 31, false);

	//Spawn top
	add(entities.sewersLadder(61.5, 4.042));
	add(entities.triggerManhole(61.5, 4)).trigger = (_, client) => goToMap(world, client, '', 'manhole-top');

	const w1 = 26.5;
	const w2 = 2.625;
	add(entities.sewersWallCornerLeft(26.5, 27));
	add(entities.sewersWall2(w1, 27));
	add(entities.sewersWall1(w1 + w2, 27));
	add(entities.sewersWall2(w1 + w2*2, 27));
	add(entities.sewersWall2(w1 + w2*3, 27));
	add(entities.sewersWall2(w1 + w2*4, 27));
	add(entities.sewersWall1(w1 + w2*5, 27));
	add(entities.sewersWall1(w1 + w2*6, 27));
	add(entities.sewersWall2(w1 + w2*7, 27));
	add(entities.sewersWall1(w1 + w2*8, 27));
	add(entities.sewersWall2(w1 + w2*9, 27));
	add(entities.sewersWall2(w1 + w2*10, 27));
	add(entities.sewersWall2(w1 + w2*11, 27));
	add(entities.sewersWall1(w1 + w2*12, 27));
	add(entities.sewersWall1(58.6, 27));
	add(entities.sewersWallCornerRight(61.25, 27));

	add(entities.sewersWallArc(52, 27));
	add(entities.graffitiA1(56, 27));

	add(entities.skeleton1(42, 27.25));
	add(entities.bloodwall3(42.1875, 27));
	add(entities.tenMm(41.9375, 27.625));
	add(entities.shells7(42.625, 27.75));
	add(entities.graffitiA6(40.5, 27));

	add(entities.sewersWallCornerLeft(64.375, 27));
	add(entities.sewersWall1(64.375, 27));

	add(entities.sewerPipe3 (63.5, 27));
	add(entities.sewerPipe2 (63.5, 27));
	add(entities.sewerPipe1a(63.5, 28));
	add(entities.sewerPipe2 (63.5, 28.25));
	add(entities.sewerPipe1b (63.5, 29.25));
	add(entities.sewerPipe1water (63.5, 29.25));

	add(entities.sewerDrenagefloor(51.375, 30.84));
	add(entities.sewerDrenagefloorLeft(51.375, 29.875));
	add(entities.sewerDrenagefloor1(52.28125, 29.875));
	add(entities.sewerDrenagefloor2(53.1875, 29.875));
	add(entities.sewerDrenagefloor3(54.09375, 29.875));
	add(entities.sewerDrenagefloorRight(55.09375, 29.875));
	add(entities.sewerDrenagefloor(55, 30.84));

	addSewerWall(25.1, 27.25, 50, false);
	add(entities.sewersCorner4(28, 32.5));
	addSewerWall(27.91, 33, 40, false);
	addSewerWall(28.469, 32.5, 20);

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
	add(entities.sewersWallCornerRight(114.25, 114));

	//Spawn topright
	add(entities.sewersLadder(114.5, 41));
	add(entities.triggerManhole(114.5, 41)).trigger = (_, client) => goToMap(world, client, '', 'manhole-topright');
	
	add(entities.sewersWall2(114.5, 41));
	add(entities.sewersWall1(111.875, 41));
	add(entities.sewersWallCornerRight(117.1526, 41));

	return map;
}
