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

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'saloon.json'), 'utf8'));

export function createSaloonMap(world: World): ServerMap {
	const map = createServerMap('saloonSpawn', MapType.Saloon, 3, 2, TileType.None, MapUsage.Public);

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

	const saloonSofa = (x: number, y: number, facingLeft = true) => {
		add(entities.saloonsofaback(x, y));

		if (facingLeft) {
			add(entities.saloonsofa5(x - 0.09, y - 2.20833333333333));
		} else {
			add(entities.saloonsofa4(x - 1.031, y - 2.20833333333333));
		};
	};
	saloonSofa(11, 5.5, true);
	saloonSofa(15.125, 5.5, false);
	saloonSofa(17.34375, 5.5, true);
	saloonSofa(21.46875, 5.5, false);
	saloonSofa(0.3125, 15.875, true);
	saloonSofa(4.4375, 15.875, false);
	//saloonSofa(4.65625, 15.875, true);
	//saloonSofa(8.78125, 15.875, false);
	saloonSofa(9, 15.875), true;
	saloonSofa(13.125, 15.875, false);

/*	add(entities.saloonsofa2(22.09375, 5.792));
	add(entities.saloonsofa3(22.09375, 8.875));
	add(entities.saloonsofa2(22.09375, 8.92));
	add(entities.saloonsofa3(22.09375, 12));
	add(entities.saloonsofa2(22.09375, 12.042));
	add(entities.saloonsofa3(22.09375, 15.125)); */

	add(entities.lanternOnWall(9, 3.25));

	add(entities.saloonstool4(2.5, 5.75));
	add(entities.saloonstool4(3.5, 5.75));
	add(entities.saloonstool4(4.5, 5.75));
	add(entities.saloonstool4(5.5, 5.75));
	add(entities.saloonstool4(6.5, 5.75));
	add(entities.saloonstool4(7.5, 5.75));
	add(entities.saloonstool4(8.5, 5.75));

	add(entities.newtable1(6.75, 12));
	//add(entities.saloonstool3(5.5, 11.5));
	//add(entities.saloonstool3(6.75, 12.625));
	//add(entities.saloonstool3(7.96875, 11.5));
	//add(entities.saloonstool3(6.75, 10.25));
	add(entities.newtable1(19, 8.5));
	//add(entities.saloonstool3(18.75, 7.5));
	//add(entities.saloonstool3(20, 8.625));
	//add(entities.saloonstool3(21.21875, 7.5));
	//add(entities.saloonstool3(20, 6.25));
	add(entities.newtable1(21, 13));
	add(entities.saloonstool3(19.75, 12.5));
	add(entities.saloonstool3(21, 13.625));
	add(entities.saloonstool3(22.21875, 12.5));
	add(entities.saloonstool3(21, 11.25));
	add(entities.newtable1(13.5, 9.5));
	add(entities.saloonstool3(12.25, 9));
	add(entities.saloonstool3(13.5, 10.125));
	add(entities.saloonstool3(14.78125, 9));
	add(entities.saloonstool3(13.5, 7.75));

	add(entities.saloongun(20, 3.25));

	add(entities.newtable2(13.0625, 3.167));
	add(entities.newtable2(19.40625, 3.167));
	add(entities.newtable2(2.375, 13.3));
	//add(entities.newtable2(6.71875, 13.3));
	add(entities.newtable2(11.0625, 13.3));
	
	add(entities.jukeboxOn(23, 3.75));

	add(entities.saloonstand1(4.71875, 5.75));
	add(entities.saloonstand2(8.75, 3.17));
	add(entities.salooncabinet1 (22.875, 3.67));
	add(entities.cabinetglass2 (22.875, 3.709));

	add(entities.collider3x1nofly(1.3125, 4.5));
	add(entities.collider3x1nofly(4.25, 4.5));
	add(entities.collider3x1nofly(7.1875, 4.5));
	add(entities.collider3x1nofly(1.3125, 5.375));
	add(entities.collider3x1nofly(4.25, 5.375));
	add(entities.collider3x1nofly(7.1875, 5.375));
	add(entities.collider1x3nofly(8.3125, 2));
	add(entities.collider1x3nofly(9.1875, 2));

	add(entities.drinksshelf(1.8125, 3.4));
	add(entities.drinksshelf(4.40625, 3.4));

	add(entities.trigger3x1(18, 15.375)).trigger = (_, client) => goToMap(world, client, '', 'saloon');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
