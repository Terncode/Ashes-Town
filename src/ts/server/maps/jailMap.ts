import * as fs from 'fs';
import { pathTo } from '../paths';
//import { sample } from 'lodash';
import { ServerMap, MapUsage } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createAddToMap, mainMinimapMap } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { UpdateController, WallController } from '../controllers';
import { TileType, WallType, /*LeaveReason*/ } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { setFacingRight, setOverrideZ } from '../../common/entities/entityUtils';
import { lDeathOutOfBounds } from '../localization/langMisc';
import { killPlayer } from '../playerUtils';
import { createNPCNeutral } from '../npc/NPCNeutral';
import { point } from '../../common/utils';
import { MapType } from '../../common/interfaces/commonInterfaces';
//import { placeInRow } from '../mapBuildings';
import { createCoolDownGive } from '../controllerUtils';
//import { give } from '../controllerUtils';
//import { give, createSign } from '../controllerUtils';
//import { holdItem, unholdItem } from '../playerUtils';
//import { killPlayer } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'jail.json'), 'utf8'));

export function createJailMap(world: World): ServerMap {
	const map = createServerMap('jail', MapType.Interior, 4, 3, mainMinimapMap(307, 36), TileType.None, MapUsage.Public, world);

	map.spawnArea = rect(6, 21.5, 3, 0.5);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('jail', rect(6, 21.5, 3, 0.5));

	const { addScreen, addWorld: add } = createAddToMap(world, map);

	const npcs = [
		createNPCNeutral([
			point(14.84, 14.44),
			point(15.06, 21.92),
			point(19.18, 21.83),
			point(19.98, 21.67),
			point(15.16, 21.71),
			point(14.89, 16.38),
			point(19.5, 16.42),
			point(15.19, 16.33),
			point(14.88, 10.64),
			point(15.09, 9.79),
			point(15.8, 9.46),
			point(15.18, 10.25),
			point(14.97, 14.97),
			point(5.97, 15.25),
			point(6.03, 17.83),
			point(9.34, 18.03),
			point(6.26, 18.21),
			point(6.03, 15.85),
			point(9.29, 14.56),
		].reverse(),  'green', world),
		createNPCNeutral([
			point(18.563, 14.125),
		], 'batty', world),
	];
	npcs.forEach(npc => add(npc));

	const livedin = true;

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
			if (x !== 9 && x !== 10 && x !== 14 && x !== 15 &&  x !== 25 && x !== 26) {
				wallController.toggleWall(x, 20, true, WallType.Interior);
			}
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

		for (let x = 4; x < 12 ; x++) {
			if (x !== 5 && x !== 6) {
				wallController.toggleWall(x, 17, true, WallType.Interior);
			}
		}

		for (let x = 4; x < 28 ; x++) {
			if ((x !== 5 && x !== 6 && x !== 14 && x !== 15)) {
				wallController.toggleWall(x, 13, true, WallType.Interior);
			}
		}
	}

	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;


	if (livedin) {
		add(entities.posterTwilightTall(17.50000, 20.125));

		add(entities.jailBarsDoor(14.78125, 8.75));
		add(entities.jailBarsDoor(25.0625, 8.75));

		//add(entities.jailHoleBig(4.09375, 13.125));
		add(entities.jailDoorwayWall(4.938, 13.125));

		add(entities.kuler(11.5, 20.75));
		add(entities.powergenerator1(27.28125, 19.5));

		add(entities.mrebox(27.21875, 6.417));
		add(entities.mrebox(23.625, 8.375));
		add(entities.mreboxTall(23.59375, 8.375));
		add(entities.mreboxTall2(27.15625, 7.000));

		add(setOverrideZ(entities.ammoCrateGreenText(18.063, 20.875), 28));
		add(setOverrideZ(entities.ammoCrateBrown(18.063, 20.875), 14));
		add(entities.ammoCrateGreenText(18.063, 20.875));
		add(setOverrideZ(entities.ammoCrateGreen(16.5, 20.792), 14));
		add(entities.ammoCrateBrownText(16.5, 20.792));
		add(setOverrideZ(entities.ammoCrateBrownText(22.563, 13.792), 23)); //on table
		add(entities.ammoCrateGreen(9.219, 12.75));
		add(setOverrideZ(entities.ammoCrateGreen(12.875, 8.417), 14));
		add(entities.ammoCrateBrown(12.875, 8.417));
		add(setOverrideZ(entities.ammoCrateBrown(23.875, 20.292), 11)); //on benches

		add(setOverrideZ(entities.ammobox2(22.938, 20.292), 10));

		add(entities.bedroll(27.375, 7.375));


		add(entities.floorlampOn(16.625, 14.125));


		add(entities.table1metalstableonlyDouble(10.25, 9.625));
		add(entities.gunsmithRifleFlippedTall(10.21875, 9.833333333333334));
		add(entities.stableLibraryBookOpen2(11.34375, 9.583333333333334));
		add(entities.floorlampOn(11.25, 9.25));
		add(setFacingRight(entities.stableLabPencil2(11.75, 9.625)));
		add(entities.radiosetFullTall1(21.188, 15.292));
		add(entities.gascanLeftLongAngleTall1(22.5625, 20.291666666666668));
		add(setOverrideZ(entities.crateEnclave(22.281, 5.833), 9));
		add(entities.crateEnclave(22.281, 5.833));
		add(entities.crateEnclave(4.84375, 5.792));
		add(entities.toysPosters(20.500, 5.125));
		add(entities.clock1(16.219, 5.125));
		add(entities.stableLibraryBookOpen3Tall(12.375, 5.167));
		add(entities.crowbarTall(4.813, 5.833));
	} else {
		add(entities.posterTwilightTall(19.375, 5.125));

		add(entities.retrochairrightB(22.15625, 7.125));
		add(entities.trashCan4(20.84375, 5.458));
		add(entities.trashCan1(18.68750, 5.208));
		add(entities.trashCan6(18.56250, 5.375));
		add(entities.stableLibraryBookOpen1(19.75, 5.167));
		add(entities.crate3BSide(22.46875, 6.125));
		add(entities.clock1(20.84375, 5.125));
		//add(entities.emptyglass(19.84375, 5.208));
		add(entities.gascanRightLongAngle(22.21875, 6.5));
		add(entities.kuler(21.75, 5.75));
		add(entities.trashBychki3(20.71875, 6.542));


		add(entities.lanternOn(5.25, 13.5));

		add(entities.jailDoorwayWall(4.9375, 13.125));
		add(entities.jailDoor(5.28125, 13.084));

		add(entities.jailDoor(25.34375, 20.084));


		add(entities.jailBarsDoor(16.15625, 8.75));
		add(entities.jailBarsDoor(26.21875, 8.75));
		add(entities.bloodwall3(26.06250, 5.125));
		add(entities.bloodfloor2(25.50000, 5.250));
		add(entities.bloodfloor3(25.21875, 5.083));
		add(entities.bloodwall1(25.46875, 5.208));
		add(entities.deadPony2(14.09375, 6.750));
		add(entities.skull2(13.46875, 6.958));
		add(entities.bloodfloor2(13.15625, 6.792));
		add(entities.bloodfloor3(12.75000, 6.708));
		add(entities.skeleton2(16.12500, 7.875));
		add(entities.skeleton1(26.06250, 5.375));
		add(entities.skull4(26.12500, 5.417));
		add(entities.graffitiA2(24.00000, 5.125));
		add(entities.plateGray(24.00000, 7.292));
		add(setFacingRight(entities.radroachDead(24.53125, 7.583)));
		add(setFacingRight(entities.skeleton1(27.31250, 14.208)));
		add(entities.shells7(26.25000, 14.958));
		add(setFacingRight(entities.pistol9mm(27.09375, 14.583)));
		add(entities.bloodfloor2(26.62500, 13.958));
		add(entities.bloodfloor3(25.93750, 14.292));
		add(entities.bloodfloor2(26.43750, 14.083));
		add(entities.bloodwall2(25.28125, 14.000));

		add(entities.trigger4x4(4, 5)).trigger = (_, client) => {
			killPlayer(client, lDeathOutOfBounds);
		};
		add(entities.trigger4x4(8, 5)).trigger = (_, client) => {
			killPlayer(client, lDeathOutOfBounds);
		};
		add(entities.trigger4x4(4, 9)).trigger = (_, client) => {
			killPlayer(client, lDeathOutOfBounds);
		};
		add(entities.trigger4x4(8, 9)).trigger = (_, client) => {
			killPlayer(client, lDeathOutOfBounds);
		};

		add(entities.trigger3x3(26.5, 13)).trigger = (_, client) => {
			killPlayer(client, lDeathOutOfBounds);
		};
		add(entities.trigger4x4(25, 16)).trigger = (_, client) => {
			killPlayer(client, lDeathOutOfBounds);
		};
	}

	add(entities.jailBarsDoor(19.75, 8.75));
	add(entities.jailBarsWallLong(13.78125, 8.75));
	add(entities.jailBarsWall(19.78125, 8.75));
	add(entities.jailBarsWall(24.78125, 8.75));


	add(entities.benchMetal2(23.46875, 20.250));
	add(entities.benchMetal2Tall1(23.46875, 20.250));
	add(entities.benchMetal2Tall2(23.46875, 20.250));

	add(entities.jailSink(27.4375, 20.5));

	add(entities.jailDoorway(5.28125, 5.125));
	add(entities.jailDoor(5.28125, 5.125));
	add(entities.terminalStableOffline(4.3125, 5.125));

	addScreen(setFacingRight(setOverrideZ(entities.chemStation(574, 331), 46)));
	addScreen(entities.chemProbirki(554, 340));

	add(entities.jailBed(13.3125, 5.125));
	add(entities.jailBedSide1(13.3125, 5.125));
	add(entities.jailBedSide2(13.3125, 5.125));

	add(entities.jailBed(16.1875, 5.125));
	add(entities.jailBedSide1(16.1875, 5.125));
	add(entities.jailBedSide2(16.1875, 5.125));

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
	add(entities.jailDoorwayWall2(25, 20.125));
	add(entities.jailDoorwayWall(13.9375, 13.125));

	add(entities.jailDoorwayWall(4.9375, 17.125));

	add(entities.benchMetal(4.563, 20.167));
	add(entities.benchMetal2(6.4375, 20.25));

	add(entities.bucket(25.5625, 5.666));
	add(entities.broomstanding(25.9375, 5.333));

	//office


	add(entities.guncabinetBroken(8, 5.792));
	add(entities.guncabinet(9.5, 5.792));
	add(entities.guncabinetOpen(11, 5.792));
	add(entities.guncabinetOpenBroken(8, 9));
	add(entities.guncabinetBroken(9.5, 9));
	add(entities.guncabinet(11, 9));
	add(entities.guncabinet(11, 8.625));
	add(entities.guncabinet(9.5, 8.625));
	add(entities.guncabinet(8, 8.625));


	add(entities.table1metalstableonlyDouble(9.96875, 19.375));
	add(entities.stableSchoolSit(8.25, 13.167));
	add(entities.cabinetoffice1tall(7.68750, 17.333));
	add(entities.cabinetoffice1tall(10.59375, 17.375));
	add(entities.cabinetoffice1tall(9.87500, 17.333));
	add(entities.cabinetoffice1tall(9.18750, 17.375));
	add(entities.cabinetoffice1tall(8.43750, 17.417));
	add(entities.locker2metal(11.34375, 17.667));
	add(entities.locker1metalside(4.56250, 19.250));
	add(entities.locker1metalside(4.46875, 18.417));
	add(entities.locker1metalside(4.53125, 17.583));

	addScreen(setOverrideZ(entities.terminal1right(560, 332), 6));
	add(entities.terminal1rightTall(21.000, 15.125));
	add(entities.terminal1rightTall(20.81250, 18.833));
	add(entities.terminal1rightTall(17.12500, 19.000));
	add(entities.flowerpot1tall(20.18750, 13.917));
	addScreen(setOverrideZ(entities.stableLibraryBookPile2Tall(608, 330), 4));
	add(entities.floorhanger(4.5625, 13.66));
	add(entities.gascan2RightAngle(25.59375, 15.208));
	add(entities.gastank3Small(26.03125, 14.625));
	add(entities.gastankTall(25.50000, 14.500));
	add(entities.medkitWall2(19.00000, 20.125));
	add(entities.medkitWall2(22.00000, 20.125));
	add(entities.radio1Tall3(27.15625, 7.083333333333333));
	add(entities.safe2(16.31250, 13.83));
	add(entities.tablefan1tall(9.9, 13.667));
	add(entities.toolboxFull(8.938, 9.667));
	add(entities.trashbin2a(12.62500, 20.750));
	add(entities.trashbin1(21.78125, 16.958));
	add(setFacingRight(entities.fridgeMediumOldFront(11.25000, 14)));
	add(entities.table1metalstableonlyDouble(9.81250, 13.625));
	add(entities.table1metalstableonlyDouble(10.87500, 12.250));
	add(entities.table3metal(11.5, 9.583333333333334));
	add(entities.benchMetal(4.56250, 6.500));
	add(entities.benchMetal(4.56250, 9.500));
	add(entities.plateGrayTall1(21.250, 13.792));
	add(entities.plateGrayTall1(9.78125, 14.291666666666666));
	addScreen(setOverrideZ(entities.drinkWorldSparkleCola(305, 328), 25));
	addScreen(setOverrideZ(entities.drinkWorldMug(333, 328), 20)).interact = createCoolDownGive(entities.drinkMugFreeHeld.type);
	addScreen(setOverrideZ(entities.drinkWorldMug(554, 333), 15)).interact = createCoolDownGive(entities.drinkMugFreeHeld.type);
	addScreen(setFacingRight(setOverrideZ(entities.drinkWorldMug(754, 367), 99))).interact = createCoolDownGive(entities.drinkMugFreeHeld.type);
	addScreen(setOverrideZ(entities.drinkWorldMug(687, 430), 32)).interact = createCoolDownGive(entities.drinkMugFreeHeld.type);

	add(entities.tableL2(21.87500, 17.875));
	add(entities.tableL2(18.00000, 17.958));
	add(entities.tableL1(18.00000, 13.750));
	add(entities.tableL1(21.87500, 13.750));
	add(entities.retrochairrightB(23, 14));
	add(entities.retrochairrightB(19.094, 17.083));
	add(entities.retrochairrightB(18.938, 13.792));
	add(entities.posterWoodenboardTallSecurityNoCover(12.96875, 13.125));
	add(entities.posterVictory2Tall(7.75000, 20.125));
	add(entities.cabinetoffice1tall(23.71875, 13.375));
	add(entities.cabinetoffice1tall(20.06250, 13.333));
	add(entities.locker1metalside(24.46875, 13.875));
	add(entities.locker1metalside(24.46875, 14.750));
	add(entities.locker1metalside(24.53125, 15.625));
	add(entities.locker1metalside(24.46875, 16.500));
	add(entities.locker1metalside(24.53125, 17.458));
	add(entities.locker1metalside(24.46875, 18.55));
	add(entities.stableFurnitureCabinetMetalRight(12.62500, 19.500));
	add(setFacingRight(entities.jailSink(12.5625, 13.458)));
	add(entities.toiletOldSide2(27.37500, 17.000));
	add(entities.sinkRuinedSide2(27.59375, 15.000));
	add(entities.stableFurnitureCabinetMetal2(26, 14.000));

	add(entities.posterPinkieTall(20.50000, 20.125));
	add(entities.posterVictoryTall(26.71875, 13.125));
	add(entities.posterHangTall(21.12500, 13.125));
	add(entities.posterPeaceTall(23.50000, 20.125));

	add(entities.posterWoodenboardTallSecurityNoCover(5.50000, 20.125));

	add(entities.bowl2Tall(9.313, 13.917));

	add(entities.saloonLightInsideBig(10.750, 15));
	add(entities.saloonLightInsideBig(16.750, 15));
	add(entities.saloonLightInsideBig(24.750, 15));

	//locker room


	//add(entities.trigger5x4(18, 5)).trigger = (_, client) => {
	//	killPlayer(client, LeaveReason.Outbounds, true);
	//}

	add(entities.trigger3x1(7.5, 22.75)).trigger = (_, client) => goToMap(world, client, 'main', 'jail');

	map.controllers.push(new UpdateController(map));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}


	//TODO
	//! TODO - put under season flag
	/*add(entities.xmasTreeTiny1(96.281, 83.208));
	add(entities.xmasTreeTiny3(108, 20.792));
	add(entities.xmasTreeTiny1(16.781, 235.625));
	add(entities.xmasTreeTiny2(337.5, 251.917));
	add(entities.xmasTreeTiny1(10.844, 20.458));
	add(entities.giftBig1(19.531, 14.958));
	add(entities.gift6(19.031, 15.458));
	add(setOverrideZ(entities.gift4(11.375, 14.042), 64));
	add(entities.giftBig2(6.906, 5.75));
	add(setOverrideZ(entities.gift3(18.406, 20.917), 51));
	add(entities.giftBig2(22.313, 21.292));
	add(entities.gift1(22.875, 21.042));
	placeInRow(3.97, 5.208, 24, 1, entities.meshuraVertical, add);
	placeInRow(3.97, 13.208, 24, 1, entities.meshuraVertical, add);
	placeInRow(3.97, 20.208, 24, 1, entities.meshuraVertical, add);*/
	return map;
}
