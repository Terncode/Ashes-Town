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

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'mischouseinterior1.json'), 'utf8'));

export function createHouseInterior1(world: World): ServerMap {
	const map = createServerMap('mischouseinterior1', MapType.House, 2, 2, TileType.None, MapUsage.Public);

	map.spawnArea = rect(12, 12, 2, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('mischouseinterior1', rect(12, 12, 2, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.fridge2(14.96875, 3.75));
	add(entities.mug1Tall1(11.6875, 7.75));
	add(entities.benchtableTableRuinedSmallerB(11.21875, 7.75));
	add(entities.benchtableTaburetB (11.125, 5.25));
	//add(entities.window8broken(4.15625, 3.125));
	add(entities.toilet1(2.25, 3.125));
	add(entities.sink1(1, 3.25));
	add(entities.safe1(0.6875, 8.625));
	add(entities.tablefan1tall(10.09375, 8.875));
	add(entities.radio1tall2(13.65625, 4.125));
	add(entities.benchtableTableRuinedSmallerB(3, 12));
	add(entities.bowlplacedTall1(12.65625, 3.75));
	add(entities.bowlplacedTall2(10.9375, 7.75));


	add(entities.sofa2(2.125, 8.25));
	add(entities.tvSmallBack(3.40625, 14));
	add(entities.table1(3.375, 13.375));
	add(entities.floorlamp(5.09375, 8.625));
	add(entities.tumba(9.25, 8.75));
	add(entities.alarmclock(3.5, 5.875));

	//add(entities.salooncabinet1A (8.75, 3.67));
	//add(entities.bottle1Tall3 (9.1875, 3.67));
	//add(entities.cabinetglass2 (8.75, 3.67));

	add(entities.painting2 (11.15625, 3.125));
	add(entities.clock1(6.40625, 3.125));

	add(entities.bed3Left(4.15625, 3.17));
	add(entities.skeleton1(3.90625, 3.375));
	//add(entities.picture1(6.6875, 3.17));
	//add(entities.picture2(7.84375, 3.17));
	add(entities.nightstand1side(3.625, 5.792));
	//add(entities.flowerpot1tall2(3.71875, 4.375));
	add(entities.shelf1(4.40625, 3.125));
	add(entities.oven(10.90625, 3.375));
	add(entities.kitchensink1(11.875, 3.375));
	add(entities.kitchencabinet2(12.8125, 3.375));
	add(entities.kitchencabinet1(13.75, 3.375));

const topWall = 3;
const wallController = new WallController(world, map, entities.interiorWalls);
	map.controllers.push(wallController);
	wallController.top = 3;

	if (wallController.toggleWall) {
		for (let x = 0; x < map.width; x++) {
			wallController.toggleWall(x, topWall, TileType.WallH);
			//entrance
			if (x !== 12 && x !== 13) {
				wallController.toggleWall(x, 15, TileType.WallH);
			}
			//bedroom kitchen doors
			if (x !== 7 &&  x !== 8 && x !== 13 && x !== 14) {
				wallController.toggleWall(x, 8, TileType.WallH);
			}
		}
			//kitchen wall
		for (let y = topWall; y < 8; y++) {
			wallController.toggleWall(10, y, TileType.WallV);
		}
			//toilet wall
			for (let y = topWall; y < 6; y++) {
			wallController.toggleWall(3, y, TileType.WallV);
		}

		for (let y = 8; y < 15; y++) {
			if (y !== 10 && y !== 11 && y !== 12) {
				wallController.toggleWall(6, y, TileType.WallV);
			}
		}

		for (let y = topWall; y < 15; y++) {
			wallController.toggleWall(0, y, TileType.WallV);
			wallController.toggleWall(map.width, y, TileType.WallV);
		}
	}

	wallController.lockOuterWalls = true;

	add(entities.trigger3x1(13, 14)).trigger = (_, client) => goToMap(world, client, '', 'mischouseinterior1exit');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
