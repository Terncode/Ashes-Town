import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, mainMinimapMap } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController, LightController, UpdateController } from '../controllers';
import { TileType, WallType } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { MapType } from '../../common/interfaces/commonInterfaces';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'mischouse1.json'), 'utf8'));

export function createHouseInterior1(world: World): ServerMap {
	const map = createServerMap('mischouseinterior1', MapType.House, 2, 2, mainMinimapMap(88, 144), TileType.None, MapUsage.Public, world);

	map.spawnArea = rect(12, 11.25, 2, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('mischouseinterior1', rect(12, 12, 2, 1));

	map.controllers.push(new LightController(world, map));
	map.controllers.push(new UpdateController(map));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.fridgeHugeOldFront(15.063, 4.25));
	add(entities.mug1Tall1(11.6875, 7.75));
	add(entities.benchtableTableRuinedSmallerB(11.21875, 7.75));
	add(entities.benchtableTaburetB (11.125, 5.25));
	//add(entities.window8broken(4.15625, 3.125));
	add(entities.toilet1ruined(3.25, 3.125));
	add(entities.sink1ruined(2, 3.25));
	add(entities.tablefan1tall(10.09375, 8.875));
	add(entities.radio1Tall2(13.65625, 4.125));
	add(entities.benchtableTableRuinedSmallerB(3, 11.5));
	add(entities.plateGrayTall1(12.65625, 3.75));
	add(entities.plateGrayTall2(10.9375, 7.75));


	add(entities.sofa2(3.2813, 8.25));
	add(entities.tvSmallBackNoCollider(3.375, 12.875));
	add(entities.table1(3.3125, 12.375));
	add(entities.floorlamp(5.09375, 8.625));
	add(entities.tumba(9.25, 8.75));

	add(entities.painting2 (11.15625, 3.125));
	//add(entities.clock1(6.40625, 3.125));

	add(entities.salooncabinet2(8.90625, 3.75));
	add(entities.cabinetglass2ruined1(8.90625, 3.75));

	add(entities.bedDoubleLeft(5.15625, 3.17));
	add(entities.skeleton1(4.90625, 3.375));
	add(entities.nightstand1side(4.625, 5.792));
	add(entities.shelf1(5.40625, 3.125));
	add(entities.whiskey1Tall2(4.90625, 3.84));
	add(entities.oven(10.90625, 3.375));
	add(entities.kitchensink1(11.875, 3.375));
	add(entities.kitchencabinet2(12.8125, 3.375));
	add(entities.kitchencabinet1(13.75, 3.375));

	const topWall = 3;
	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.top = 3;

	if (wallController.toggleWall) {
		for (let x = 1; x < map.width; x++) {
			wallController.toggleWall(x, topWall, true, WallType.Interior2);
			//entrance
			if (x !== 12 && x !== 13) {
				wallController.toggleWall(x, 14, true, WallType.Interior2);
			}
			//bedroom kitchen doors
			if (x !== 7 &&  x !== 8 && x !== 13 && x !== 14) {
				wallController.toggleWall(x, 8, true, WallType.Interior2);
			}
		}
		//kitchen wall
		for (let y = topWall; y < 8; y++) {
			wallController.toggleWall(10, y, false, WallType.Interior2);
		}
		//toilet wall
		for (let y = topWall; y < 6; y++) {
			wallController.toggleWall(4, y, false, WallType.Interior2);
		}

		for (let y = 8; y < 14; y++) {
			if (y !== 10 && y !== 11 && y !== 12) {
				wallController.toggleWall(6, y, false, WallType.Interior2);
			}
		}

		for (let y = topWall; y < 14; y++) {
			wallController.toggleWall(1, y, false, WallType.Interior2);
			wallController.toggleWall(map.width, y, false, WallType.Interior2);
		}
	}

	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

	add(entities.trigger3x1(13, 13.25)).trigger = (_, client) => goToMap(world, client, 'main', 'mischouseinterior1exit');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
