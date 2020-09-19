import * as fs from 'fs';
import { pathTo } from '../paths';
//import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, MapType, WallType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
//import { give } from '../controllerUtils';
//import { give, createSign } from '../controllerUtils';
//import { holdItem, unholdItem } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'boatrentals.json'), 'utf8'));

export function createBoatRentalsMap(world: World): ServerMap {
	const map = createServerMap('boatrentals', MapType.Saloon, 2, 1, TileType.None, MapUsage.Public);

	map.spawnArea = rect(3, 6, 2, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('boatrentals', rect(3, 6, 2, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

const topWall = 0;

const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.top = 0;

	if (wallController.toggleWall) {
		for (let x = 1; x < map.width - 1 ; x++) {
			wallController.toggleWall(x, topWall, true, WallType.Saloon);

			if (x !== 3 && x !== 4) {
				wallController.toggleWall(x, map.height, true, WallType.Saloon);
			}
		}

		for (let y = topWall; y < map.height; y++) {
			wallController.toggleWall(1, y, false, WallType.Saloon);
			wallController.toggleWall(map.width - 1, y, false, WallType.Saloon);
		}
	}

	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

/*	add(entities.saloonsofa2(22.09375, 5.792));
	add(entities.saloonsofa3(22.09375, 8.875));
	add(entities.saloonsofa2(22.09375, 8.92));
	add(entities.saloonsofa3(22.09375, 12));
	add(entities.saloonsofa2(22.09375, 12.042));
	add(entities.saloonsofa3(22.09375, 15.125)); */

	//aaaaaaaaaaaaaaaa

	//const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

//aaaaaaaaaaaaaaaaa

//aaaaaaaaaaaaaaaaa


	add(entities.collider3x1nofly(4.5, 3.5));


	add(entities.trigger3x1(4, 7.75)).trigger = (_, client) => goToMap(world, client, '', 'boats');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
