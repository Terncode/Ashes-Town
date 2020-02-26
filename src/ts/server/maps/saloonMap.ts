import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'saloonRedwood.json'), 'utf8'));

export function createSaloonMap(world: World): ServerMap {
	const map = createServerMap('saloonSpawn', MapType.None, 3, 2, TileType.None, MapUsage.Public);

	map.spawnArea = rect(24, 53, 4, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('saloonMain', rect(17, 14, 2, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);


add(entities.terminalOn (29.5, 43.09));

const topWall = 3;

const wallController = new WallController(world, map, entities.saloonWalls);
	map.controllers.push(wallController);
	wallController.top = 3;

	if (wallController.toggleWall) {
		for (let x = 0; x < map.width; x++) {
			wallController.toggleWall(x, topWall, TileType.WallH);

			if (x !== 17 && x !== 18) {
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

	add(entities.newtable2 (10.875, 4.875));

	add(entities.newtable1 (5, 9));
	add(entities.newtable1 (5, 13));
	add(entities.newtable1 (9, 9));
	add(entities.newtable1 (9, 13));


	add(entities.saloongun (20, 3.25));
	//add(entities.saloonsofa1 (22, 5));
	add(entities.saloonsofaback  (11, 5.792));
	add(entities.saloonsofaback  (15.125, 5.792));
	add(entities.saloonsofaback  (15.34375, 5.792));
	add(entities.saloonsofaback  (19.46875, 5.792));
	add(entities.saloonsofa5  (10.90625, 3.17));
	add(entities.saloonsofa5  (10.90625, 3.17));
	add(entities.saloonsofa4  (14.09375, 3.17));
	add(entities.saloonsofa4  (18.4375, 3.17));

	add(entities.saloonsofa2  (22.09375, 5.792));
	add(entities.saloonsofa3  (22.09375, 8.875));
	add(entities.saloonsofa2  (22.09375, 8.92));
	add(entities.saloonsofa3  (22.09375, 12));
	add(entities.saloonsofa2  (22.09375, 12.042));
	add(entities.saloonsofa3  (22.09375, 15.125));

	add(entities.saloonsofaback  (0.3125, 15.875));
	add(entities.saloonsofaback  (4.4375, 15.875));
	add(entities.saloonsofaback  (4.65625, 15.875));
	add(entities.saloonsofaback  (8.78125, 15.875));
	add(entities.saloonsofaback  (9, 15.875));
	add(entities.saloonsofaback  (13.125, 15.875));

	add(entities.saloonsofa5  (0.21875, 13.25));
	add(entities.saloonsofa4  (3.40625, 13.25));
	add(entities.saloonsofa5  (4.5625, 13.25));
	add(entities.saloonsofa4  (7.75, 13.25));
	add(entities.saloonsofa5  (8.90625, 13.25));
	add(entities.saloonsofa4  (12.09375, 13.25));

	add(entities.newtable2  (13.0625, 3.17));
	add(entities.newtable2  (17.40625, 3.17));
	add(entities.newtable2  (2.375, 13.3));
	add(entities.newtable2  (6.71875, 13.3));
	add(entities.newtable2  (11.0625, 13.3));
	
	add(entities.stool2 (2.5, 5.75));
	add(entities.stool2 (3.5, 5.75));
	add(entities.stool2 (4.5, 5.75));
	add(entities.stool2 (5.5, 5.75));
	add(entities.stool2 (6.5, 5.75));
	add(entities.jukeboxOn (15, 3.5));

	add(entities.table2 (2.5, 9));
	add(entities.table2 (2.5, 12));

	add(entities.saloonstand1 (3.59375, 5.17));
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

	add(entities.trigger3x1(18, 15.375)).trigger = (_, client) => goToMap(world, client, '', 'saloon');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
