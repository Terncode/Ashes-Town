import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createAddToMap } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { UpdateController, WallController } from '../controllers';
import { TileType, WallType } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { setFacingRight, setOverrideZ } from '../../common/entities/entityUtils';
import { sample } from '../../common/utils';
import { MapType } from '../../common/interfaces/commonInterfaces';
import { createCoolDownGive } from '../controllerUtils';
import { unholdItem } from '../playerUtils';
import { mainMinimapMap } from './utils/minimap';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'motel.json'), 'utf8'));

export function createMotelMap(world: World): ServerMap {
	const map = createServerMap(
		'motel', MapType.Interior, 8, 5, mainMinimapMap(307, 36, world.holiday), TileType.Grass,
		MapUsage.Public, world
	);

	map.spawnArea = rect(30, 19, 0.5, 0.5);
	map.tilesLocked = true;

	deserializeMap(map, mapData);

	map.spawns.set('motelRoom1', rect(10, 17, 2, 0.5));
	map.spawns.set('motelRoom2', rect(17, 17, 2, 0.5));
	map.spawns.set('motelRoom3', rect(34, 17, 2, 0.5));
	map.spawns.set('motelRoom4', rect(41, 17, 2, 0.5));
	map.spawns.set('motelRoom5', rect(58, 17, 2, 0.5));
	map.spawns.set('motelRoom6', rect(10, 34, 2, 0.5));
	map.spawns.set('motelRoom7', rect(17, 34, 2, 0.5));
	map.spawns.set('motelRoom8', rect(34, 34, 2, 0.5));
	map.spawns.set('motelRoom9', rect(41, 34, 2, 0.5));

	const { addScreen, addWorld: add } = createAddToMap(world, map);

	//const bookTypesGreenRed = [
	//	entities.bookHeldGreen, entities.bookHeldRed
	//].map(e => e.type);
	const bookTypesBluePurple = [
		entities.bookHeldBlue, entities.bookHeldPurple
	].map(e => e.type);

	//const topWall = 5;

	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.isTall = (x, y) => {
		if (x > 3 && x < map.width - 4) {
			if (y !== 6 && y !== 23) {
				return false;
			}
		}
		return true;
	};
	wallController.top = 6;

	if (wallController.toggleWall) {
		const doorwayR1 = 10;
		const doorwayR2 = 11;
		const doorwayL1 = 5;
		const doorwayL2 = 6;
		const shiftX2 = 12;
		const shiftX3 = 24;
		const shiftX4 = 36;
		const shiftX5 = 48;
		const shiftY = 17;
		//!room Right Top 1
		//top wall
		for (let x = 4; x < 9 ; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior3);
		}
		for (let x = 9; x < 13; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior2);
		}
		//toilet
		for (let x = 4; x < 9 ; x++) {
			wallController.toggleWall(x, 9, true, WallType.Interior2);
		}
		for (let y = 6; y < 9; y++) {
			if (y !== 7) {
				wallController.toggleWall(9, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 4; x < 13; x++) {
			if (x !== doorwayR1 && x !== doorwayR2) {
				wallController.toggleWall(x, 18, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6; y < 18; y++) {
			wallController.toggleWall(4 + shiftX2, y, false, WallType.Interior2);
		}
		for (let y = 6; y < 18; y++) {
			wallController.toggleWall(13 + shiftX2, y, false, WallType.Interior2);
		}
		//!room Left Top 2
		//top wall
		for (let x = 8 + shiftX2; x < 13 + shiftX2; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior3);
		}
		for (let x = 4 + shiftX2; x < 8 + shiftX2; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior2);
		}
		//toilet
		for (let x = 8 + shiftX2; x < 13 + shiftX2; x++) {
			wallController.toggleWall(x, 9, true, WallType.Interior2);
		}
		for (let y = 6 ; y < 9; y++) {
			if (y !== 7) {
				wallController.toggleWall(8 + shiftX2, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 4 + shiftX2; x < 13 + shiftX2; x++) {
			if (x !== doorwayL1 + shiftX2 && x !== doorwayL2 + shiftX2) {
				wallController.toggleWall(x, 18, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6; y < 18; y++) {
			wallController.toggleWall(4, y, false, WallType.Interior2);
		}
		for (let y = 6; y < 18; y++) {
			wallController.toggleWall(13, y, false, WallType.Interior2);
		}
		//!room Right Top 3
		//top wall
		for (let x = 4 + shiftX3; x < 9 + shiftX3; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior3);
		}
		for (let x = 9 + shiftX3; x < 13 + shiftX3; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior2);
		}
		//toilet
		for (let x = 4 + shiftX3; x < 9 + shiftX3; x++) {
			wallController.toggleWall(x, 9, true, WallType.Interior2);
		}
		for (let y = 6; y < 9; y++) {
			if (y !== 7) {
				wallController.toggleWall(9 + shiftX3, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 4 + shiftX3; x < 13 + shiftX3; x++) {
			if (x !== doorwayR1 + shiftX3 && x !== doorwayR2 + shiftX3) {
				wallController.toggleWall(x, 18, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6; y < 18; y++) {
			wallController.toggleWall(4 + shiftX3, y, false, WallType.Interior2);
		}
		for (let y = 6; y < 18; y++) {
			wallController.toggleWall(13 + shiftX3, y, false, WallType.Interior2);
		}
		//!room Left Top 4
		//top wall
		for (let x = 8 + shiftX4; x < 13 + shiftX4; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior3);
		}
		for (let x = 4 + shiftX4; x < 8 + shiftX4; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior2);
		}
		//toilet
		for (let x = 8 + shiftX4; x < 13 + shiftX4; x++) {
			wallController.toggleWall(x, 9, true, WallType.Interior2);
		}
		for (let y = 6; y < 9; y++) {
			if (y !== 7) {
				wallController.toggleWall(8 + shiftX4, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 4 + shiftX4; x < 13 + shiftX4; x++) {
			if (x !== doorwayL1 + shiftX4 && x !== doorwayL2 + shiftX4) {
				wallController.toggleWall(x, 18, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6; y < 18; y++) {
			wallController.toggleWall(4 + shiftX4, y, false, WallType.Interior2);
		}
		for (let y = 6; y < 18; y++) {
			wallController.toggleWall(13 + shiftX4, y, false, WallType.Interior2);
		}
		//!room Right Top 5
		//top wall
		for (let x = 4 + shiftX5; x < 9 + shiftX5; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior3);
		}
		for (let x = 9 + shiftX5; x < 13 + shiftX5; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior2);
		}
		//toilet
		for (let x = 4 + shiftX5; x < 9 + shiftX5; x++) {
			wallController.toggleWall(x, 9, true, WallType.Interior2);
		}
		for (let y = 6; y < 9; y++) {
			if (y !== 7) {
				wallController.toggleWall(9 + shiftX5, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 4 + shiftX5; x < 13 + shiftX5; x++) {
			if (x !== doorwayR1 + shiftX5 && x !== doorwayR2 + shiftX5) {
				wallController.toggleWall(x, 18, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6; y < 18; y++) {
			wallController.toggleWall(4 + shiftX5, y, false, WallType.Interior2);
		}
		for (let y = 6; y < 18; y++) {
			wallController.toggleWall(13 + shiftX5, y, false, WallType.Interior2);
		}

		//!room Right Bottom 1
		//top wall
		for (let x = 4; x < 9 ; x++) {
			wallController.toggleWall(x, 6 + shiftY, true, WallType.Interior3);
		}
		for (let x = 9; x < 13; x++) {
			wallController.toggleWall(x, 6 + shiftY, true, WallType.Interior2);
		}
		//toilet
		for (let x = 4; x < 9 ; x++) {
			wallController.toggleWall(x, 9 + shiftY, true, WallType.Interior2);
		}
		for (let y = 6 + shiftY; y < 9 + shiftY; y++) {
			if (y !== 7 + shiftY) {
				wallController.toggleWall(9, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 4; x < 13; x++) {
			if (x !== doorwayR1 && x !== doorwayR2) {
				wallController.toggleWall(x, 18 + shiftY, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6 + shiftY; y < 18 + shiftY; y++) {
			wallController.toggleWall(4 + shiftX2, y, false, WallType.Interior2);
		}
		for (let y = 6 + shiftY; y < 18 + shiftY; y++) {
			wallController.toggleWall(13 + shiftX2, y, false, WallType.Interior2);
		}
		//!room Left Bottom 2
		//top wall
		for (let x = 8 + shiftX2; x < 13 + shiftX2; x++) {
			wallController.toggleWall(x, 6 + shiftY, true, WallType.Interior3);
		}
		for (let x = 4 + shiftX2; x < 8 + shiftX2; x++) {
			wallController.toggleWall(x, 6 + shiftY, true, WallType.Interior2);
		}
		//toilet
		for (let x = 8 + shiftX2; x < 13 + shiftX2; x++) {
			wallController.toggleWall(x, 9 + shiftY, true, WallType.Interior2);
		}
		for (let y = 6 + shiftY ; y < 9 + shiftY; y++) {
			if (y !== 7 + shiftY) {
				wallController.toggleWall(8 + shiftX2, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 4 + shiftX2; x < 13 + shiftX2; x++) {
			if (x !== doorwayL1 + shiftX2 && x !== doorwayL2 + shiftX2) {
				wallController.toggleWall(x, 18 + shiftY, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6 + shiftY; y < 18 + shiftY; y++) {
			wallController.toggleWall(4, y, false, WallType.Interior2);
		}
		for (let y = 6 + shiftY; y < 18 + shiftY; y++) {
			wallController.toggleWall(13, y, false, WallType.Interior2);
		}
		//!room Right Bottom 3
		//top wall
		for (let x = 4 + shiftX3; x < 9 + shiftX3; x++) {
			wallController.toggleWall(x, 6 + shiftY, true, WallType.Interior3);
		}
		for (let x = 9 + shiftX3; x < 13 + shiftX3; x++) {
			wallController.toggleWall(x, 6 + shiftY, true, WallType.Interior2);
		}
		//toilet
		for (let x = 4 + shiftX3; x < 9 + shiftX3; x++) {
			wallController.toggleWall(x, 9 + shiftY, true, WallType.Interior2);
		}
		for (let y = 6 + shiftY; y < 9 + shiftY; y++) {
			if (y !== 7 + shiftY) {
				wallController.toggleWall(9 + shiftX3, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 4 + shiftX3; x < 13 + shiftX3; x++) {
			if (x !== doorwayR1 + shiftX3 && x !== doorwayR2 + shiftX3) {
				wallController.toggleWall(x, 18 + shiftY, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6 + shiftY; y < 18 + shiftY; y++) {
			wallController.toggleWall(4 + shiftX3, y, false, WallType.Interior2);
		}
		for (let y = 6 + shiftY; y < 18 + shiftY; y++) {
			wallController.toggleWall(13 + shiftX3, y, false, WallType.Interior2);
		}
		//!room Left Bottom 4
		//top wall
		for (let x = 8 + shiftX4; x < 13 + shiftX4; x++) {
			wallController.toggleWall(x, 6 + shiftY, true, WallType.Interior3);
		}
		for (let x = 4 + shiftX4; x < 8 + shiftX4; x++) {
			wallController.toggleWall(x, 6 + shiftY, true, WallType.Interior2);
		}
		//toilet
		for (let x = 8 + shiftX4; x < 13 + shiftX4; x++) {
			wallController.toggleWall(x, 9 + shiftY, true, WallType.Interior2);
		}
		for (let y = 6 + shiftY; y < 9 + shiftY; y++) {
			if (y !== 7 + shiftY) {
				wallController.toggleWall(8 + shiftX4, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 4 + shiftX4; x < 13 + shiftX4; x++) {
			if (x !== doorwayL1 + shiftX4 && x !== doorwayL2 + shiftX4) {
				wallController.toggleWall(x, 18 + shiftY, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6 + shiftY; y < 18 + shiftY; y++) {
			wallController.toggleWall(4 + shiftX4, y, false, WallType.Interior2);
		}
		for (let y = 6 + shiftY; y < 18 + shiftY; y++) {
			wallController.toggleWall(13 + shiftX4, y, false, WallType.Interior2);
		}
		//!room Right Bottom 5
		//top wall
		for (let x = 4 + shiftX5; x < 9 + shiftX5; x++) {
			wallController.toggleWall(x, 6 + shiftY, true, WallType.Interior3);
		}
		for (let x = 9 + shiftX5; x < 13 + shiftX5; x++) {
			wallController.toggleWall(x, 6 + shiftY, true, WallType.Interior2);
		}
		//toilet
		for (let x = 4 + shiftX5; x < 9 + shiftX5; x++) {
			wallController.toggleWall(x, 9 + shiftY, true, WallType.Interior2);
		}
		for (let y = 6 + shiftY; y < 9 + shiftY; y++) {
			if (y !== 7 + shiftY) {
				wallController.toggleWall(9 + shiftX5, y, false, WallType.Interior2);
			}
		}
		//doorway
		for (let x = 4 + shiftX5; x < 13 + shiftX5; x++) {
			if (x !== doorwayR1 + shiftX5 && x !== doorwayR2 + shiftX5) {
				wallController.toggleWall(x, 18 + shiftY, true, WallType.Interior2);
			}
		}
		//sidewalls
		for (let y = 6 + shiftY; y < 18 + shiftY; y++) {
			wallController.toggleWall(4 + shiftX5, y, false, WallType.Interior2);
		}
		for (let y = 6 + shiftY; y < 18 + shiftY; y++) {
			wallController.toggleWall(13 + shiftX5, y, false, WallType.Interior2);
		}
	}
	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

	add(entities.triggerDoor(11, 18)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut1');
	add(entities.triggerDoor(18, 18)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut2');
	add(entities.triggerDoor(35, 18)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut3');
	add(entities.triggerDoor(42, 18)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut4');
	add(entities.triggerDoor(59, 18)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut5');
	add(entities.triggerDoor(11, 35)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut6');
	add(entities.triggerDoor(18, 35)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut7');
	add(entities.triggerDoor(35, 35)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut8');
	add(entities.triggerDoor(42, 35)).trigger = (_, client) => goToMap(world, client, 'main', 'motelOut9');


	addScreen(setOverrideZ(entities.stableLibraryBookPile2Tall(70, 70), 4)).interact = createCoolDownGive(sample(bookTypesBluePurple));
	add(entities.trashbin2a(5, 5)).interact = (_, { pony }) => unholdItem(pony);
	addScreen(setOverrideZ(entities.drinkWorldMug(50, 35), 20)).interact = createCoolDownGive(entities.mug1Inv.type);
	add(setFacingRight(entities.jailSink(3, 3)));
	addScreen(setOverrideZ(entities.bowl2(60, 60), 9));

	//locker room

	addScreen(entities.floorhanger(399, 424));
	addScreen(entities.floorhanger(531, 420));
	addScreen(entities.floorhanger(1300, 423));
	addScreen(entities.floorhanger(1924, 425));
	addScreen(entities.floorhanger(315, 821));
	addScreen(entities.floorhanger(539, 830));
	addScreen(entities.floorhanger(1160, 831));
	addScreen(entities.floorhanger(1303, 837));
	addScreen(entities.floorhanger(1936, 833));
	addScreen(entities.bedDoubleDown(215, 226));
	addScreen(entities.kitchenCornerBackRight(149, 407));
	addScreen(entities.kitchenSinkRight(149, 387));
	addScreen(entities.kitchenCabinetRight(149, 366));
	addScreen(entities.kitchenCabinetBack(180, 407));
	addScreen(entities.kitchenCabinetBack(210, 407));
	addScreen(entities.kitchenCabinetBack(240, 407));
	addScreen(entities.kitchenCornerRight(533, 150));
	addScreen(entities.kitchensink1(564, 150));
	addScreen(entities.kitchenCabinetRight(533, 171));
	addScreen(entities.kitchenCabinetRight(533, 192));
	addScreen(entities.ovenRotated2(533, 213));
	addScreen(entities.bedDoubleDown(715, 222));
	addScreen(entities.bedDoubleDown(982, 223));
	addScreen(entities.bedDoubleRight(1522, 281));
	addScreen(entities.bedDoubleDown(1752, 222));
	addScreen(entities.kitchenCornerBackRight(917, 407));
	addScreen(entities.kitchenCornerRight(917, 346));
	addScreen(entities.kitchenSinkRight(917, 387));
	addScreen(entities.kitchencabinet3(948, 346));
	addScreen(entities.kitchencabinet1(978, 346));
	addScreen(entities.kitchenCabinetRight(917, 367));
	addScreen(entities.kitchenCabinetBack(948, 407));
	addScreen(entities.kitchenCabinetBack(978, 407));
	addScreen(entities.kitchenCabinetBack(1008, 407));
	addScreen(entities.kitchenCabinetBack(1038, 407));

	addScreen(entities.toiletOldSide(148, 168));
	addScreen(entities.toiletOldSide(916, 168));
	addScreen(entities.toiletOldSide2(1548, 168));
	addScreen(entities.toiletRuinedSide(1684, 168));
	addScreen(entities.toiletRuinedSide(148, 576));
	addScreen(entities.toiletOldSide2(780, 576));
	addScreen(entities.toiletRuinedSide(916, 576));
	addScreen(entities.toiletOldSide2(1548, 597));
	addScreen(entities.toiletOldSide(1684, 576));
	addScreen(setFacingRight(entities.bathOldSide(269, 162)));
	addScreen(entities.bathOldSide(671, 163));
	addScreen(entities.bathRuinedSide(934, 163));
	addScreen(entities.bathOldSide(1438, 209));
	addScreen(setFacingRight(entities.bathOldSide(1801, 163)));
	addScreen(entities.bathRuinedSide(1746, 569));
	addScreen(entities.bathRuined(1550, 564));
	addScreen(setFacingRight(entities.bathOldSide(1036, 617)));
	addScreen(entities.bathOldSide(706, 572));
	addScreen(entities.bathOldSide(220, 569));
	addScreen(entities.sink1ruined(176, 559));
	addScreen(entities.sinkOld(208, 151));
	addScreen(entities.toiletOld(752, 148));
	addScreen(entities.sinkOldSide2(788, 166));
	addScreen(entities.sinkOld(1008, 151));
	addScreen(entities.sink1ruined(1488, 150));
	addScreen(setOverrideZ(entities.sinkOldSide(1677, 148), 9));
	addScreen(entities.sinkOldSide2(788, 596));
	addScreen(entities.sinkOld(944, 558));
	addScreen(setOverrideZ(entities.sinkOldSide(1421, 556), 8));
	addScreen(setOverrideZ(entities.sinkOldSide(1677, 556), 10));

	//add(entities.trigger5x4(18, 5)).trigger = (_, client) => {
	//	killPlayer(client, LeaveReason.Outbounds, true);
	//}


	map.controllers.push(new UpdateController(map));

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
