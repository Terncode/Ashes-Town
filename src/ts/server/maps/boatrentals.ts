import * as fs from 'fs';
import { pathTo } from '../paths';
//import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, WallType } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { MapType } from '../../common/interfaces/commonInterfaces';
import { mainMinimapMap } from './utils/minimap';
//import { give } from '../controllerUtils';
//import { give, createSign } from '../controllerUtils';
//import { holdItem, unholdItem } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'boatrentals.json'), 'utf8'));

export function createBoatRentalsMap(world: World): ServerMap {
	const map = createServerMap(
		'boatrentals', MapType.Saloon, 2, 2, mainMinimapMap(76, 84, world.holiday), TileType.None,
		MapUsage.Public, world
	);

	map.spawnArea = rect(5, 9.5, 2, 0.5);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('boatrentals', rect(5, 9.5, 2, 0.5));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	const topWall = 4;

	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.top = 4;

	if (wallController.toggleWall) {
		for (let x = 2; x < 14 ; x++) {
			wallController.toggleWall(x, topWall, true, WallType.Saloon);

			if (x !== 5 && x !== 6) {
				wallController.toggleWall(x, 11, true, WallType.Saloon);
			}
		}

		for (let y = topWall; y < 11; y++) {
			wallController.toggleWall(2, y, false, WallType.Saloon);
			wallController.toggleWall(14, y, false, WallType.Saloon);
		}
	}

	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;


	add(entities.apple(7, 7));


	add(entities.trigger3x1(6, 10.75)).trigger = (_, client) => goToMap(world, client, 'main', 'boats');

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
