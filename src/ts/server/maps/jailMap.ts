import * as fs from 'fs';
import { pathTo } from '../paths';
//import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, MapType, WallType, /*LeaveReason*/ } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
//import { give } from '../controllerUtils';
//import { give, createSign } from '../controllerUtils';
//import { holdItem, unholdItem } from '../playerUtils';
//import { killPlayer } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'jail.json'), 'utf8'));

export function createJailMap(world: World): ServerMap {
	const map = createServerMap('jail', MapType.Sewers, 4, 3, TileType.None, MapUsage.Public, world);

	map.spawnArea = rect(6, 22, 3, 0.5);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('jail', rect(6, 22, 3, 0.5));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	const topWall = 5;

	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.isTall = (x, y) => {
		if (x > 3 && x < map.width - 4 && y === 23) {
			return false;
		}
		return true;
	};
	wallController.top = 5;

	if (wallController.toggleWall) {
		for (let x = 4; x < 28 ; x++) {
			wallController.toggleWall(x, topWall, true, WallType.Interior);

			if (x !== 6 && x !== 7 && x !== 8 ) {
				wallController.toggleWall(x, 23, true, WallType.Interior);
			}
		}

		for (let y = topWall; y < 23; y++) {
			wallController.toggleWall(4, y, false, WallType.Interior);
			wallController.toggleWall(28, y, false, WallType.Interior);
		}

		for (let y = topWall; y < 21; y++) {
			if (y !== 14 && y !== 15) {
				wallController.toggleWall(12, y, false, WallType.Interior);
			}
		}

		for (let x = 4; x < 28; x++) {
			if (x !== 9 && x !== 10 && x !== 14 && x !== 15 && x !== 22 && x !== 23 &&  x !== 25 && x !== 26) {
				wallController.toggleWall(x, 20, true, WallType.Interior);
			}
		}

		for (let y = 13; y < 20; y++) {
			wallController.toggleWall(21, y, false, WallType.Interior);
		}

		for (let y = 13; y < 20; y++) {
			wallController.toggleWall(25, y, false, WallType.Interior);
		}

		for (let y = topWall; y < 9; y++) {
			wallController.toggleWall(18, y, false, WallType.Interior);
			wallController.toggleWall(23, y, false, WallType.Interior);
		}

		for (let x = 12; x < 28 ; x++) {
			wallController.toggleWall(x, topWall, true, WallType.Interior);
		}

		for (let x = 4; x < 28 ; x++) {
			if (x !== 6 && x !== 7 && x !== 8 && x !== 14 && x !== 15) {
				wallController.toggleWall(x, 13, true, WallType.Interior);
			}
		}
	}

	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

	add(entities.superlight(7, 7));
	add(entities.superlight(23, 10));
	add(entities.superlight(18, 21));

	add(entities.toilet1ruined(22.09375, 5.25));
	add(entities.toilet1ruined(27.09375, 5.25));

	add(entities.jailBarsWallLong(13.78125, 8.75));
	add(entities.jailBarsWall(19.78125, 8.75));
	add(entities.jailBarsWall(24.78125, 8.75));

	//add(entities.jaildoor(14.59375, 8.75));
	//add(entities.jaildoor(18.59375, 8.75));
	//add(entities.jaildoor(22.59375, 8.75));

	add(entities.jailSink(27.21875, 20.5));
	add(entities.jailSink(11.21875, 13.5));

	add(entities.jailDoorway(5.28125, 5.125));
	add(entities.jailDoor(5.28125, 5.125));
	add(entities.terminalStableOffline(4.3125, 5.125));

	add(entities.jailBed(13.3125, 5.125));
	add(entities.jailBedSide1(13.3125, 5.125));
	add(entities.jailBedSide2(13.3125, 5.125));

	add(entities.jailBed(19.3125, 5.125));
	add(entities.jailBedSide1(19.3125, 5.125));
	add(entities.jailBedSide2(19.3125, 5.125));

	add(entities.jailBed(24.3125, 5.125));
	add(entities.jailBedSide1(24.3125, 5.125));
	add(entities.jailBedSide2(24.3125, 5.125));


	add(entities.jailBarsWallLongUnder(12.125, 8.3));
	add(entities.jailBarsWallUnder(18.125, 8.3));
	add(entities.jailBarsWallUnder(23.125, 8.3));

	add(entities.jailWindow(8.9375, 20.125));
	add(entities.jailWindowWall(8.9375, 20.125));

	add(entities.jailDoorwayWall(13.9375, 20.125));
	add(entities.jailDoorwayWall(21.9375, 20.125));
	add(entities.jailDoorwayWall2(25, 20.125));
	add(entities.jailDoorwayWall(13.9375, 13.125));

	add(entities.benchMetal(4.563, 20.167));
	add(entities.benchMetal2(6.4375, 20.25));

	add(entities.jailHoleBig(5.9375, 13.125));

	add(entities.stellar1metal(27.094, 13.75));
	add(entities.bucketwater(26.031, 13.667));
	add(entities.broomstanding(25.781, 13.333));

	//office
	add(entities.cabinetoffice1tall(20.406, 13.25));
	add(entities.cabinetoffice1tall(19.156, 13.25));
	add(entities.cabinetoffice1tall(19.781, 13.25));
	add(entities.posterWoodenboardTall(16.75, 13.125));

	add(entities.benchMetal2(16.625, 5.125));
	add(entities.benchMetal(12.656, 6.25));

	add(entities.jailBarsDoor(14.78125, 8.75));
	add(entities.jailBarsDoor(19.75, 8.75));
	add(entities.jailBarsDoor(25.0625, 8.75));

	//locker room
	add(entities.fridge1(23.09375, 13.67));
	add(entities.fridge1(24.25, 13.84));
	add(entities.benchMetal(24.40625, 15.125));
	add(entities.benchMetal(24.3125, 17.46));
	add(entities.locker1metalside(21.4375, 15.875));
	add(entities.locker1metalside(21.4375, 16.75));
	add(entities.locker1metalside(21.4375, 17.625));
	add(entities.locker1metalside(21.4375, 18.5));
	add(entities.table1metal(22.09375, 13.17));

	//add(entities.trigger5x4(18, 5)).trigger = (_, client) => {
	//	killPlayer(client, LeaveReason.Outbounds, true);
	//}

	add(entities.trigger3x1(7.5, 22.75)).trigger = (_, client) => goToMap(world, client, 'main', 'boats');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
