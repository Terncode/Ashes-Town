import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import {createSignWithText} from '../controllerUtils';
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

	add(entities.newtable1 (9, 10));

	add(createSignWithText(18, 9, 'meem', '      Decide which stool to use\nPut round tables?\nFill empty space in the middle\nAdd wall horns\nFix vertical sofa backs\nDraw horizontal tables\nPossibly re-do cabinet (and medical cabinet?)\nFix player being able to get rendered behind shelves and cabinet', entities.sign));

	const saloonSofa = (x: number, y: number, facingLeft = true) => {
		add(entities.saloonsofaback(x, y));

		if (facingLeft) {
			add(entities.saloonsofa5(x - 0.09, y - 2.458));
		} else {
			add(entities.saloonsofa4(x - 1.031, y - 2.458));
		};
	};
	saloonSofa(11, 5.625, true);
	saloonSofa(15.125, 5.625, false);
	saloonSofa(15.34375, 5.625, true);
	saloonSofa(19.46875, 5.625, false);
	saloonSofa(0.3125, 15.875, true);
	saloonSofa(4.4375, 15.875, false);
	saloonSofa(4.65625, 15.875, true);
	saloonSofa(8.78125, 15.875, false);
	saloonSofa(9, 15.875), true;
	saloonSofa(13.125, 15.875, false);

	add(entities.saloonsofa2(22.09375, 5.792));
	add(entities.saloonsofa3(22.09375, 8.875));
	add(entities.saloonsofa2(22.09375, 8.92));
	add(entities.saloonsofa3(22.09375, 12));
	add(entities.saloonsofa2(22.09375, 12.042));
	add(entities.saloonsofa3(22.09375, 15.125));

	add(entities.lanternOnWall(9, 3.25));

	add(entities.saloonstool1(10, 9));
	add(entities.saloonstool2(11, 9));
	add(entities.saloonstool3(12, 9));
	add(entities.saloonstool4(13, 9));

	add(entities.saloongun(20, 3.25));

	add(entities.newtable2(13.0625, 3.167));
	add(entities.newtable2(17.40625, 3.167));
	add(entities.newtable2(2.375, 13.3));
	add(entities.newtable2(6.71875, 13.3));
	add(entities.newtable2(11.0625, 13.3));
	
	add(entities.jukeboxOn(23, 3.75));

	add(entities.saloonstand1(4.71875, 5.75));
	add(entities.saloonstand2(8.75, 3.17));
	add(entities.salooncabinet1(2.09375, 3.59));
	add(entities.cabinetglass2(2.09375, 3.625));

	add(entities.collider3x1nofly(1.75, 4.5));
	add(entities.collider3x1nofly(4.5625, 4.5));
	add(entities.collider3x1nofly(7.1875, 4.5));
	add(entities.collider3x1nofly(1.75, 5));
	add(entities.collider3x1nofly(4.5625, 5));
	add(entities.collider3x1nofly(7.1875, 5));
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
