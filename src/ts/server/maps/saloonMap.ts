import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, pickConfetti } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, MapType, Holiday } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { setEntityName } from '../entityUtils';
//import { holdItem } from '../playerUtils';
import * as ctrl from '../controllers';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'saloonBigger.json'), 'utf8'));

export function createSaloonMap(world: World): ServerMap {
	const map = createServerMap('saloonSpawn', MapType.None, 3, 2, TileType.None, MapUsage.Public);

	map.spawnArea = rect(24, 53, 4, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('saloonMain', rect(12, 14, 2, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);


add(entities.terminalOn (29.5, 43.09));
//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));


add(entities.triggerHouseDoor(19.5, 32.8)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2');

const topWall = 3;

const wallController = new WallController(world, map, entities.saloonWalls);
	map.controllers.push(wallController);
	wallController.top = 3;

	if (wallController.toggleWall) {
		for (let x = 0; x < map.width; x++) {
			wallController.toggleWall(x, topWall, TileType.WallH);

			if (x !== 12 && x !== 13) {
				wallController.toggleWall(x, map.height, TileType.WallH);
			}
		}

		for (let y = topWall; y < map.height; y++) {
			wallController.toggleWall(0, y, TileType.WallV);
			wallController.toggleWall(map.width, y, TileType.WallV);
		}
	}

	wallController.lockOuterWalls = true;

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	add(entities.saloongun (20, 3.25));
	add(entities.saloonsofa1 (22, 5));
	add(entities.saloonsofa2 (22, 7));
	add(entities.saloonsofa3 (22, 9));

	add(entities.stool2 (2.5, 4.84));
	add(entities.stool2 (3.5, 4.84));
	add(entities.stool2 (4.5, 4.84));
	add(entities.stool2 (5.5, 4.84));
	add(entities.stool2 (6.5, 4.84));

	add(entities.jukeboxOn (15, 3.5));

	add(entities.table2 (2.5, 9));
	add(entities.table2 (2.5, 12));

	add(entities.saloonstand1 (3.34375, 4.5));
	add(entities.saloonstand2 (6.46875, 3.21));
	add(entities.salooncabinet1 (2.09375, 3.59));
	add(entities.cabinetglass2 (2.09375, 3.625));

	add(entities.collider3x1nofly (1.1875, 4));
	add(entities.collider3x1nofly (3, 4));
	add(entities.collider3x1nofly (4.5625, 4));
	add(entities.collider1x3nofly (6.03125, 2));
	add(entities.collider1x3nofly (6.5625, 2));

	add(entities.drinksshelf (1.8125, 3.4));
	add(entities.drinksshelf (4.40625, 3.4));

	add(entities.trigger3x1(13, 15.375)).trigger = (_, client) => goToMap(world, client, '', 'saloon');

	//xmas pile
	const boxOfXmasWeapons = add(entities.boxXmasWeapons(30.125, 35.5));
		setEntityName(boxOfXmasWeapons, 'Box of xmas weapons!');

	const ctrls = map.controllers;

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.confettiGun], 3, pickConfetti, undefined, undefined, undefined,
		() => world.holiday === Holiday.NewYears));

	ctrls.push(new ctrl.UpdateController(map));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
