import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createVendingMachine } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, Holiday, ServerFlags, Season } from '../../common/interfaces';
import { hasFlag } from '../../common/utils';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { setEntityAnimation, setEntityName } from '../entityUtils';
import { createCoolDownGive, createHoverVoid, createSignWithText } from '../controllerUtils';
import * as ctrl from '../controllers';
import { vendingMachineTradeItems } from '../tradeItems';
import { holdItem, decreasesDrunk } from '../playerUtils';
import { createWarp, createWarpFromPoint, createWarpToPoint, linkWarp, Warp, WarpFrom, WarpTo } from '../../common/warp';
import { lOutOfOrder, lStableElevator, lStableFloorName } from '../localization/langMaps';
import { stableFurnitureDrinkFountainAnimation } from '../../common/entities';


const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable1.json'), 'utf8'));

function removeSeasonalObjects(world: World, map: ServerMap) {
	const remove: ServerEntity[] = [];

	for (const region of map.regions) {
		for (const entity of region.entities) {
			if (hasFlag(entity.serverFlags, ServerFlags.Seasonal)) {
				remove.push(entity);
			}
		}
	}

	for (const entity of remove) {
		world.removeEntity(entity, map);
		if (entity.serverUpdate) {
			delete entity.serverUpdate;
		}
	}
}

function addSeasonalObjects(world: World, map: ServerMap, _season: Season, holiday: Holiday) {
	const isHalloween = holiday === Holiday.Halloween;
	const isNewYears = holiday === Holiday.NewYears;
	const isChristmas = holiday === Holiday.Christmas;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	if (isHalloween) {
		add(createSignWithText(29.594, 35, 'Days without an accident', `"0"`, entities.halloweenNoteAccident));
		add(entities.bloodfloor3(27.594, 34.5));
		add(entities.bloodfloor2(27.938, 34.708));
		add(entities.halloweenBannerJackosTall(29.531, 35));
		add(entities.jacko75(20.156, 36.959));
		add(entities.jacko47(45.469, 27.625));
		add(entities.jacko27(24.188, 15.5));
		add(entities.halloweenBannerBloodwingsTall(16.5, 26));
		add(entities.halloweenBannerBatsTall(42.46875, 26));
	}

	if (isChristmas || isNewYears) {
		add(entities.meshuraVertical(24, 35));
		add(entities.meshuraVertical(25, 35));
		add(entities.meshuraVertical(26, 35));
		add(entities.meshuraVertical(27, 35));
		add(entities.meshuraVertical(28, 35));
		add(entities.meshuraVertical(29, 35));
		add(entities.meshuraVertical(30, 35));
		add(entities.meshuraVertical(31, 35));
		add(entities.meshuraVertical(32, 35));
		add(entities.meshuraVertical(13, 26));
		add(entities.meshuraVertical(14, 26));
		add(entities.meshuraVertical(15, 26));
		add(entities.meshuraVertical(16, 26));
		add(entities.meshuraVertical(17, 26));
		add(entities.meshuraVertical(39, 26));
		add(entities.meshuraVertical(40, 26));
		add(entities.meshuraVertical(41, 26));
		add(entities.meshuraVertical(42, 26));
		add(entities.meshuraVertical(43, 26));
		add(entities.meshuraVerticalEndLeft(23, 35));
		add(entities.meshuraVerticalEndLeft(12, 26));
		add(entities.meshuraVerticalEndLeft(38, 26));
		add(entities.meshuraVerticalEndRight(44, 26));
		add(entities.meshuraVerticalEndRight(33, 35));
		add(entities.meshuraVerticalEndRight(18, 26));
		add(entities.xmasTreeTiny1(14.281, 26.250));
		add(entities.xmasTreeTiny3(34.188, 15.917));
		add(entities.giftPile1(39.094, 26.292));
		add(entities.gift4(14.531, 26.542));
		add(entities.giftPile4(18.063, 26.042));
		add(entities.giftPile3(25.344, 35.417));
		add(entities.giftBig1(34.469, 35.708));
		add(entities.gift6(37.563, 35.667));

		add(entities.xmasMeshuraWall2(12.40625, 27));
		add(entities.xmasMeshuraWall1(43.1875, 27));
	}

	if (isNewYears) {
		add(entities.confetti1(32.65625, 29.084));
		add(entities.confetti1(35.6875, 30.1668));
		add(entities.confetti1(19.59375, 37.833333333333336));
		add(entities.confetti2(17, 38.125));
		add(entities.confetti2(18.875, 35.833333333333336));
		add(entities.confetti1(24.875, 35.5414));
		add(entities.confetti1(27.0625, 37.792));
		add(entities.confetti1(35.375, 38.5414));
		add(entities.confetti1(33.28125, 37.167));

		// master 160223
		// add(entities.newYearBanner(24.375, 27));
		// add(entities.confetti1(28.84375, 26.125));
		// add(entities.confetti4(32.75, 30.75));
		// add(entities.confetti1(40.125, 28.5));
		// add(entities.confetti3(43.03125, 31.75));
		// add(entities.confetti2(20.84375, 40));
		// add(entities.confetti2(14.40625, 27.625));
		// add(entities.confetti2(18.65625, 31));
		// add(entities.confetti1(24.875, 29));
		// add(entities.confetti2(27.0625, 36));
		// add(entities.confetti1(35.375, 38.5414));
		// add(entities.confetti1(29.75, 44.75));

		add(entities.confetti1(37.65625, 36.5414));
	}
}

export function updateStableMapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createStableMap(world: World): ServerMap {
	const map = createServerMap('stable', MapType.Stable, 7, 6, TileType.None, MapUsage.Public);


	map.spawnArea = rect(27, 29, 3, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor1Cave', rect(27.5, 45, 2, 0.75));
	map.spawns.set('stableFloor1Left', rect(15, 27, 1, 1));
	map.spawns.set('stableFloor1Right', rect(41, 27, 1, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	const drinkingFountain = (x: number, y: number, type: 'right' | 'left') => {
		let fountainType = entities.dummy;
		let water = entities.dummy(x, y);
		let delay = 5;

		switch (type) {
			case 'right':
				fountainType = entities.stableFurnitureDrinkFountainRight;
				water = entities.stableFurnitureDrinkFountainWaterRight(x, y);
				break;
			case 'left':
				fountainType = entities.stableFurnitureDrinkFountainLeft;
				water = entities.stableFurnitureDrinkFountainWaterLeft(x, y);
				break;
		}
		add(water);
		const fountain = world.addEntity(fountainType(x, y), map);

		fountain.serverUpdate = delta => {
			delay -= delta;
			fountain.interact = (_, client ) => {
				if (delay < 0) {
					setEntityAnimation(water, stableFurnitureDrinkFountainAnimation.water);
					delay = 5;
					decreasesDrunk(client, 1);
					const options = client.pony.options;
					if (options && (options.hold === entities.emptyglassHeld.type)) {
						holdItem(client.pony, entities.water2held.type);
					}
				} else if (delay < 1) {
					setEntityAnimation(water, stableFurnitureDrinkFountainAnimation.nowater);
				}
			};
		};
		//setEntityName(fountain, 'Drinking fountain');
		return fountain;
	};
	drinkingFountain(11.3125, 30.5, 'right');
	drinkingFountain(45.53125, 30.5, 'left');
	//stable door open
	add(entities.stableWallDoorNoCol(27, 35));
	add(entities.stableWallDoorArc(28.5, 35));
	add(entities.stableDoorBottom(28.53125, 34.125));
	add(entities.terminalDoorOff(27.3125, 35));

	add(entities.vaultdoorInside (24.4375, 59));

	add(entities.trigger4x1(26.5, 46.5)).trigger = (_, client) => goToMap(world, client, 'cave', 'stableEntranceCave');

	//elevators
	add(entities.elevatorFloor(15.5, 23.75));
	add(entities.stableElevatorOpen(40, 26)).interact = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2');
	add(entities.elevatorTop(15.5, 25.75));
	add(entities.elevatorlamp(15.5, 26));
	//add(entities.triggerHouseDoor(15.5, 24.75)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2');
	add(entities.stableElevatorShadow(14.969, 25.875));

	add(entities.elevatorFloor(41.5, 23.75));
	add(entities.stableElevatorOpen(14, 26)).interact = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Left');
	add(entities.elevatorlamp(41.5, 26));
	add(entities.elevatorTop(41.5, 25.75));
	//add(entities.triggerHouseDoor(41.5, 24.75)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
	add(entities.stableElevatorShadow(40.969, 25.875));

	add(entities.mug1Tall2(33.875, 21.21)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.teapot1tall(34.53125, 43.125)).interact = createCoolDownGive(entities.teapot1heldFree.type);

	const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	hvoid(9.75, 27.5, 11, false);
	hvoid(46.25, 27.5, 11, false);
	hvoid(18.75, 16.5, 10, false);
	hvoid(37.25, 16.5, 10, false);
	hvoid(18, 39.75, 7, false);
	hvoid(38, 39.75, 7, false);
	hvoid(22, 47.75, 4, false);
	hvoid(34, 47.75, 4, false);
	add(entities.sewersVoidThin(19.25, 26.5));
	add(entities.sewersVoidThin(37.25, 26.5));

	updateStableMapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateStableMapSeason;

	//const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	//hvoid(15.875, 35.5, 1, false);


	createVendingMachine(13.125, 27, '', world, map, [
		entities.vendingCola,
		entities.vendingEmpty1,
		entities.vendingCola,
		entities.vendingPink,
		entities.vendingPink,
		entities.vendingEmpty2,
		entities.vendingLemon,
		entities.vendingEmpty3,
		entities.vendingLemon,
	], vendingMachineTradeItems);
	createVendingMachine(43.875, 27, '', world, map, [
		entities.vendingEmpty1,
		entities.vendingEmpty1,
		entities.vendingCola,
		entities.vendingPink,
		entities.vendingEmpty2,
		entities.vendingPink,
		entities.vendingLemon,
		entities.vendingLemon,
		entities.vendingEmpty3,
	], vendingMachineTradeItems);


	function kuler(x: number, y: number) {
		const kuler = entities.kuler(x, y) as ServerEntity;
		kuler.interact = (_, client ) => {
			const options = client.pony.options;
			if (options && (!options.hold || options.hold === entities.emptyglassHeld.type)) {
				holdItem(client.pony, entities.water2held.type);
			}
		};
		setEntityName(kuler, 'Water dispenser');
		return kuler;
	}
	add(kuler(30.78125, 21.71));

	const ctrls = map.controllers;

	ctrls.push(new ctrl.UpdateController(map));
	add(entities.intercom(20.5, 16));
	add(entities.intercom(17.5, 26));
	add(entities.intercom(39.5, 26));
	add(entities.intercom(26.5, 35));
	add(entities.boxPassword(30.90625, 15.71));
	add(entities.stableWallTopCorner1(19.75, 16));
	add(entities.stableWallLongNoCover(21, 15));
	add(entities.stableWallLongNoCover(24, 15));
	add(entities.stableWallNoCover(20, 16));
	add(entities.stableWallTopSide(19.75, 19));
	add(entities.stableWallTopCorner1(20.75, 15));
	add(entities.stableWallTopCorner4(20.75, 16));
	add(entities.neonStable2(20.09375, 18));
	add(entities.ventFanOff(21.5, 15));
	// Added: 10 / 337
	add(entities.retrochairleftA(20.8125, 18.625));
	add(entities.terminal1leftStable(22.1875, 18.709));
	add(entities.stableSchoolSit(23.5, 19.209));
	add(entities.stableSchoolSit(23.5, 17.334));
	add(entities.cabinetoffice1tall(21.34375, 15.209));
	add(entities.cabinetoffice1tall(21.96875, 15.209));
	add(entities.cabinetoffice1tall(22.59375, 15.209));
	add(entities.posterHardworkTall(25.5, 15));
	add(entities.posterholderwork(25.5, 15));
	add(entities.table1metalstableonly(23.5, 15.5));
	// Added: 20 / 337
	add(entities.table1metalstableonly(24.375, 15.5));
	add(entities.stableWallLongNoCover(30, 15));
	add(entities.stableWallLongNoCover(27, 15));
	add(entities.stableWallLongNoCover(33, 15));
	add(entities.stableWallTopMiddleTop(26.75, 15));
	add(entities.stableWallTopMiddleTop(30, 15));
	add(entities.stableWallMiddleNoCollider(26.75, 18));
	add(entities.stableWallMiddleNoCollider(30, 18));
	add(entities.stableWallTopSideShortEndTop(30, 19.75));
	add(entities.stableWallTopSideShortEndTop(26.75, 19.75));
	// Added: 30 / 337
	add(entities.stableWallTopSideShortEndBottom(26.75, 17));
	add(entities.stableWallTopSideShortEndBottom(30, 17));
	add(entities.stableWallTopSideShort(30, 16));
	add(entities.stableWallTopSideShort(26.75, 16));
	add(entities.neonStable3(29.875, 20.75));
	add(entities.neonStable2(27.09375, 20.75));
	add(entities.stellar1metal(32.28125, 15.75));
	add(entities.stellar1metal(33.75, 15.75));
	add(entities.mrebox(30.75, 20.5));
	// Added: 40 / 337
	add(entities.mrebox(31.15625, 19.792));
	add(entities.mrebox(31.78125, 20.5));
	add(entities.mreboxTall2(31.28125, 20.9164));
	add(entities.ammobox3(33.1875, 20.625));
	add(entities.ammobox2(32.65625, 20.209));
	add(entities.terminalBackCropped(32.03125, 15.75));
	add(entities.board1Tall3(33.78125, 15.75));
	add(entities.board1Tall3(33.375, 15.9594));
	add(entities.stabletec(28.5, 15));
	add(entities.bowlBlueStackCropped(33.25, 15.75));
	// Added: 50 / 337
	add(entities.stableWallTopCorner2(37, 16));
	add(entities.stableWallTopSide(37, 19));
	add(entities.stableWallLeftNoCover(36, 16));
	add(entities.stableWallTopCorner2(36, 15));
	add(entities.stableWallTopCorner3(36, 16));
	add(entities.neonStable3(36.875, 18));
	add(entities.stellar1metal(35.21875, 15.75));
	add(entities.crate1A(36.5, 19.5414));
	add(entities.crate1A(36.09375, 20.6664));
	add(entities.crateCover3(36.5, 19.5414));
	// Added: 60 / 337
	add(entities.crateCover1(36.09375, 20.6664));
	add(entities.crate3ASide(35.28125, 20.75));
	add(entities.crateEnclave(35.09375, 16.375));
	add(entities.ammobox1green(34.25, 20.709));
	add(entities.gunsmithMess(35.125, 16.25));
	add(entities.bucketwater(36.4375, 16.459));
	add(entities.ventFanOn(35.5, 15));
	add(entities.stableWallNoCover(11, 27));
	// Added: 70 / 337
	add(entities.stableWallTopCorner1(10.75, 27));
	add(entities.stableWallNoCover(12, 26));
	add(entities.stableWallTopCorner1(11.75, 26));
	add(entities.stableWallTopCorner4(11.75, 27));
	add(entities.stableWallNoCover(17, 26));
	add(entities.extinguisher1wallmount(18.5, 26)).interact = createCoolDownGive(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmountGlass(18.5, 26));
	add(entities.benchMetal(11.5, 28));
	add(entities.stableInWallConcreteNoCover(13, 26));
	// Added: 80 / 337
	add(entities.stableWallTopCorner2(19, 26));
	add(entities.stableWallNoCover(18, 26));
	add(entities.stableWallHalfLeft1(20, 21));
	add(entities.stableWallHalf(21, 21));
	add(entities.stableWallHalfSingle(25, 21));
	add(entities.stableWallHalfSingle(24, 21));
	add(entities.stableWallLong(20, 27));
	add(entities.stableWindowLeft(23, 27));
	add(entities.stableWindowRight(25, 27));
	// Added: 90 / 337
	add(entities.stableWindow1(24, 27));
	add(entities.stableWallTopSide(19.75, 24));
	add(entities.stableWallTopMiddleSideLeft(19.75, 21));
	add(entities.stableWallTopSideShort(19.75, 25));
	add(entities.posterholder(21.5, 27));
	add(entities.posterPeaceTall(21.5, 27));
	add(entities.benchMetal2(21.4375, 27.084));
	add(entities.stableWallLeftNoCover(19, 27));
	add(entities.cctv1(19.25, 27));
	add(entities.trashbin2b(11.5, 27.625));
	add(entities.trashbin2b(45.5, 27.625));
	// Added: 100 / 337
	add(entities.stableWallTopMiddleBottom(19.75, 27));
	add(entities.neonStable1(24, 27));
	add(entities.neonStable2(20.09375, 24));
	add(entities.retrochairleftA(20.8125, 24.875));
	add(entities.terminal1leftStable(22.25, 25));
	add(entities.stableSchoolSit(23.5, 25.834));
	add(entities.stableSchoolSit(23.5, 24));
	add(entities.stableFurnitureCabinetWood1(20.875, 21.584));
	add(entities.cabinetoffice1tall(22.0625, 21.1668));
	// Added: 110 / 337
	add(entities.cabinetoffice1tall(22.6875, 21.1668));
	add(entities.stellar1metal(25.96875, 21.709));
	add(entities.stableWall(26, 27));
	add(entities.stableWallHalfRight2(26, 21));
	add(entities.stableWallHalfLeft2(30, 21));
	add(entities.stableWallHalf(31, 21));
	add(entities.stableWindowLeft(31, 27));
	add(entities.stableWindow1(32, 27));
	add(entities.stableWindowRight(33, 27));
	add(entities.stableWallLeft(30, 27));
	// Added: 120 / 337
	add(entities.stableWallTopSideShort(30, 26));
	add(entities.stableWallTopCorner4(26.75, 27));
	add(entities.stableWallTopMiddleSideRight(26.75, 21));
	add(entities.stableWallTopMiddleSideLeft(30, 21));
	add(entities.cctv1(26.25, 27));
	add(entities.cctv2(30.375, 27));
	add(entities.stableWallMiddleNoCollider(26.75, 22));
	add(entities.stableWallMiddleNoCollider(30, 22));
	add(entities.stableWallTopSideShort(26.75, 25));
	add(entities.stableWallTopSideShort(30, 25));
	// Added: 130 / 337
	add(entities.stableWallTopSideShortEndTop(26.75, 23.5));
	add(entities.stableWallTopSideShortEndTop(30, 23.5));
	add(entities.stableWallTopSideShort(30, 24));
	add(entities.stableWallTopSideShort(26.75, 24));
	add(entities.stableWallMiddleBehind(26.75, 27));
	add(entities.stableWallMiddleBehind(30, 27));
	add(entities.neonStable1(32, 27));
	add(entities.neonStable2(27.09375, 26));
	add(entities.neonStable3(29.875, 26));
	add(entities.stableWallTopFixMedbay(26.75, 22.959));
	// Added: 140 / 337
	add(entities.stableWallTopFixMedbay(30, 22.959));
	add(entities.fridge1clean(32.65625, 21.625));
	add(entities.kitchencabinet3(33.71875, 21.042));
	add(entities.table2metal(32.1875, 24.959));
	add(entities.stableSchoolSit(32.28125, 24.042));
	add(entities.stableSchoolSit(30.75, 25.334));
	add(entities.stableCards(32.1875, 25.084));
	add(entities.stableSchoolSit(33.75, 25.334));
	add(entities.table3metal(31.75, 21.042));
	add(entities.stableLibraryBookPile2(31.46875, 21.625));
	// Added: 150 / 337
	add(entities.stableWallTopCorner1(37.75, 26));
	add(entities.stableWallTopCorner4(37.75, 27));
	add(entities.stableWallNoCover(38, 26));
	add(entities.stableWallNoCover(39, 26));
	add(entities.stableWallHalfSingle(35, 21));
	add(entities.stableWallHalfSingle(34, 21));
	add(entities.stableWallLong(34, 27));
	add(entities.stableWallTopSide(37, 24));
	add(entities.stableWallTopMiddleSideRight(37, 21));
	// Added: 160 / 337
	add(entities.stableWallTopMiddleBottom(37, 27));
	add(entities.stableWallTopSideShort(37, 25));
	add(entities.posterholderSafe(35.5, 27));
	add(entities.posterSafeTall(35.5, 27));
	add(entities.benchMetal2(35.46875, 27.084));

	add(entities.cctv2(37.375, 27));
	add(entities.stableWallNoCover(37, 27));
	add(entities.stableWallHalfRight1(36, 21));
	// Added: 170 / 337
	add(entities.medkitWall2(38.46875, 26));
	add(entities.neonStable3(36.875, 24));
	add(entities.kitchensink1(34.65625, 21.042));
	add(entities.kitchencabinet1(35.59375, 21.042));
	add(entities.kitchencabinet3(36.53125, 21.042));
	add(entities.table2metal(36.125, 24.917));
	add(entities.stableSchoolSit(34.65625, 25.209));
	add(entities.stableSchoolSit(36.21875, 24.167));
	// Added: 180 / 337
	add(entities.bowlBlueTall(35.9375, 25));
	add(entities.lemonade1Tall1(36.625, 26.459));
	add(entities.sparkleCola1Tall3(36.78125, 21.95));
	add(entities.sparkleCola1Tall(36.34375, 21.917));
	add(entities.bottle1Tall3(36.5625, 21.625));
	add(entities.cookies1Tall2(35.5625, 21.584));
	add(entities.stableWallTopCorner2(46, 27));
	add(entities.stableWallTopCorner2(45, 26));
	add(entities.stableWallLeftNoCover(45, 27));
	add(entities.benchMetal(45.5, 28));
	// Added: 190 / 337
	add(entities.stableInWallConcreteNoCover(43, 26));
	add(entities.stableWallNoCover(44, 26));
	add(entities.stableWallTopCorner3(10.75, 35));
	add(entities.stableWallHalf(13, 36));
	add(entities.stableWallHalfLeft2(12, 36));
	add(entities.stableWall(11, 35));
	add(entities.stableWallHalfSingle(17, 36));
	add(entities.stableWallHalfSingle(16, 36));
	add(entities.stableWallTopCorner2(12, 35));
	add(entities.stableWallTopSide(10.75, 33));
	// Added: 200 / 337
	add(entities.stableWallTopSide(10.75, 30));
	add(entities.stableWallMiddle(10.75, 35));
	add(entities.benchMetal(11.5, 31));
	add(entities.neonStable2(11.09375, 29));
	add(entities.neonStable2(11.09375, 33));

	add(entities.stableFurnitureDrinkFountainRight(11.3125, 30.5));

	add(entities.benchMetal2(14, 35));
	add(entities.benchMetal2(17, 35));
	add(entities.stableWallLong(19, 35));
	// Added: 210 / 337
	add(entities.stableWallLong(24, 35));
	add(entities.stableWallTopMiddleTop(23, 35));
	add(entities.stableWallTopCorner1(19, 35));
	add(entities.stableWallHalfRight1(18, 36));
	add(entities.retrochairleftA(21.28125, 35.084));
	add(entities.cardboardbox(19.75, 35.792));
	add(entities.stableWall(22, 35));
	add(entities.stableWall(23, 35));
	add(entities.posterSafeTall(25, 35));
	add(entities.posterholderSafe(25, 35));
	// Added: 220 / 337
	add(entities.posterHangTall(21, 35));
	add(entities.posterholder(21, 35.042));
	add(entities.stableWallTopMiddleSideRightNoCol(19, 36));
	add(entities.erTech1(23.28125, 36.959));
	add(entities.erTech4(22.09375, 36.75));
	add(entities.cardboardbox(19.875, 36.75));
	add(entities.mreboxTall2(19.84375, 36.959));
	// add(entities.mreboxTall2(19.84375, 36.917)); // master 160223

	add(entities.stableWallTopMiddleTop(33.75, 35));
	add(entities.stableWall(33, 35));
	// Added: 230 / 337
	add(entities.stableWall(31, 35));
	add(entities.stableInWallConcrete(30, 35));
	add(entities.stableInWallConcrete(32, 35));
	add(entities.medkitWall2(31.46875, 35));
	add(entities.benchMetal(33.3125, 35.5));
	add(entities.cctvMoving(26.1875, 35));
	add(entities.stableWallHalfLeft1(38, 36));
	add(entities.stableWallHalf(39, 36));
	add(entities.stableWallTopMiddleSideLeftNoCol(37.75, 36));
	// Added: 240 / 337
	add(entities.stableWallLong(35, 35));
	add(entities.stableWall(34, 35));
	add(entities.stableWallTopCorner2(37.75, 35));
	add(entities.wallsweapons1(35.96875, 35));
	add(entities.ammobox1green(34.6875, 35.625));
	add(entities.ammobox3(35.75, 35.45833333333333));
	add(entities.ammobox2(35.40625, 35.959));
	add(entities.ammobox1556white(34.6875, 35.667));
	add(entities.radiosetRadioTall(34.40625, 35.625));
	add(entities.benchMetal(37.28125, 36.417));
	// Added: 250 / 337
	add(entities.locker2metal(37.375, 35.5));
	add(entities.benchMetal2(40, 35));
	add(entities.stableWallTopCorner4(46, 35));
	add(entities.stableWall(45, 35));
	add(entities.stableWallHalfSingle(42, 36));
	add(entities.stableWallHalfSingle(43, 36));
	add(entities.stableWallTopCorner1(44.75, 35));
	add(entities.stableWallTopCorner4(44.75, 36));
	add(entities.stableWallHalfRight1(44, 36));
	// Added: 260 / 337
	add(entities.stableWallTopSide(46, 33));
	add(entities.stableWallTopSide(46, 30));
	add(entities.stableWallMiddle2(46, 35));
	add(entities.benchMetal(45.5, 31));
	add(entities.neonStable3(45.875, 29));
	add(entities.neonStable3(45.875, 33));

	add(entities.stableFurnitureDrinkFountainLeft(45.53125, 30.5));

	add(entities.benchMetal2(43, 35));
	add(entities.stableWallTopMiddleSideRight(23, 44));
	add(entities.stableWallHalfRight1(22, 44));
	// Added: 270 / 337
	add(entities.stableWallHalfLeft2(19, 44));
	add(entities.stableWallTopSide(23, 44));
	add(entities.stableWallTopSide(19, 43));
	add(entities.stableWallTopSide(19, 40));
	add(entities.stableWallTopSide(23, 37));
	add(entities.stableWallMiddleNoCollider(23, 38));
	add(entities.stableWallTopSide(19, 38));
	add(entities.stableRailingFrontEntranceLeft(23, 42));
	add(entities.stableRailingFrontMiddle(24, 42));
	add(entities.stableRailingFrontMiddle(25, 42));
	// Added: 280 / 337
	add(entities.stableWallHalfSingle(21, 44));
	add(entities.stableWallHalfSingle(20, 44));
	add(entities.erTech2(19.28125, 41.4164));
	add(entities.erTech1(19.25, 43.5));
	add(entities.erTech5(25.09375, 41.375));
	add(entities.stableWallMiddleBehind(23, 43));
	add(entities.stableWallTopSideShortEndTop(23, 41.5));
	add(entities.neonStable2(19.34375, 40));
	add(entities.neonStable2(23.34375, 37));
	// Added: 290 / 337
	add(entities.stableWallMiddleNoCollider(33.75, 38));
	add(entities.stableWallTopSide(33.75, 37));
	add(entities.stableWallTopMiddleSideLeft(33.75, 44));
	add(entities.stableWallTopSide(33.75, 44));
	add(entities.stableRailingFrontEntranceRight(33, 42));
	add(entities.stableRailingFrontLeft1(26, 43));
	add(entities.stableRailingFrontEntranceLeft2(27, 41));
	add(entities.stableStairsVertical3(27, 41));
	add(entities.stableRailingFrontEntranceRight2(30, 41));
	add(entities.stableRailingFrontMiddle(32, 42));
	// Added: 300 / 337
	add(entities.stableRailingFrontMiddle(31, 42));
	add(entities.stableRailingFrontRight1(30, 43));
	add(entities.stableWallTopSideShortEndTop(33.75, 41.5));
	add(entities.stableWallMiddleBehind(33.75, 43));
	add(entities.neonStable3(33.625, 37));
	add(entities.stableWallHalfRight2(37, 44));
	add(entities.stableWallTopSide(37.75, 42.75));
	add(entities.stableWallTopSide(37.75, 39.75));
	add(entities.stableWallTopSide(37.75, 38));
	// Added: 310 / 337
	add(entities.stableWallHalfSingle(35, 44));
	add(entities.stableWallHalfSingle(36, 44));
	add(entities.table1metal(34.46875, 42.375));
	add(entities.neonStable3(37.625, 40));
	add(entities.barrel1blue(34.5, 42.167));
	add(entities.barrel1khaki(34.4375, 41.334));
	add(entities.stableWallHalfLeft1(34, 44));
	add(entities.brick(34.75, 43.75));
	// Added: 320 / 337
	add(entities.benchMetal(37.28125, 39));
	add(entities.crate1B(37.25, 43.25));
	add(entities.crate1B(36.25, 43.4164));
	add(entities.crateCover2(37.25, 43.25));
	add(entities.stableWallTopCorner3(23, 50));
	add(entities.stableWallLeftNoCover(23, 50));
	add(entities.stableWallNoCover(24, 50));
	add(entities.stableWallTopSide(23, 49));
	add(entities.stableWallTopSide(23, 46));
	add(entities.neonStable2(23.34375, 47));
	// Added: 330 / 337
	add(entities.vaultdoorInside(26.4375, 51));
	add(entities.stableWallTopCorner4(33.75, 50));
	add(entities.stableWallNoCover(32, 50));
	add(entities.stableWallNoCover(33, 50));
	add(entities.stableWallTopSide(33.75, 48));
	add(entities.stableWallTopSide(33.75, 46));
	add(entities.neonStable3(33.625, 47));
	add(entities.collider2x1(30.5, 20));

	add(entities.stableStandOffice1(22.1875, 17.67));
	add(entities.stableStandOffice1(22.1875, 23.67));
	add(entities.stableStandOffice2(22.1875, 21));
	add(entities.stableStandOffice2(22.1875, 27));

	if (!DEVELOPMENT || !BETA) {
		add(entities.neonStableNone(40, 30));
		add(entities.neonStableNone(17, 30));
		add(entities.neonStableNone(23, 38));
		add(entities.neonStableNone(29, 37));
		add(entities.neonStableNone(35, 38.125));
	}

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}

export function createStableElevators(world: World, stable1: ServerMap, stable2: ServerMap, stable3?: ServerMap) {
	createWarp({
		name: lStableElevator, world,
		warps: createLeftElevator(stable1, stable2, stable3)
	});


	createWarp({
		name: lStableElevator, world,
		warps: createRightElevator(stable1, stable2, stable3)
	});

}

const trigger = entities.triggerHouseDoor;
function createLeftElevator(stable1: ServerMap, stable2: ServerMap, stable3?: ServerMap): Warp {
	const from: WarpFrom[] = [];
	const to: WarpTo[] = [];

	const stable1El = linkWarp(
		createWarpFromPoint(stable1, 15.5, 25, trigger),
		createWarpToPoint('stable', lStableFloorName[0], 'stableFloor1Left'));
	from.push(stable1El.from);
	to.push(stable1El.to);

	const stable2El = linkWarp(
		createWarpFromPoint(stable2, 36.5, 63, trigger),

		createWarpToPoint('stable2', lStableFloorName[1], 'stableFloor2Left'));
	from.push(stable2El.from);
	to.push(stable2El.to);

	if (stable3) {

		const stable3El = linkWarp(
			createWarpFromPoint(stable3, 10.5, 6, trigger),
			createWarpToPoint('stable3', lStableFloorName[2], 'stableFloor3Left'));
		from.push(stable3El.from);
		to.push(stable3El.to);
	} else {
		const stable3El = linkWarp(
			// warping back to stable2 since stable3 is not ready
			createWarpFromPoint(stable2, 10.5, 6, trigger),
			//createWarpToPoint('stable3', lStableFloorName[2], 'stableFloor3Left'));
			createWarpToPoint('stable2', lStableFloorName[2], 'stableFloor2Left'));
		stable3El.to.disabled = lOutOfOrder;
		from.push(stable3El.from);
		to.push(stable3El.to);
	}

	return { from, to };
}

function createRightElevator(stable1: ServerMap, stable2: ServerMap, stable3?: ServerMap): Warp {
	const from: WarpFrom[] = [];
	const to: WarpTo[] = [];

	const stable1El = linkWarp(
		createWarpFromPoint(stable1, 41.5, 25, trigger),
		createWarpToPoint('stable', lStableFloorName[0], 'stableFloor1Right'));
	from.push(stable1El.from);
	to.push(stable1El.to);


	const stable2El = linkWarp(
		createWarpFromPoint(stable2, 61.5, 63, trigger),
		createWarpToPoint('stable2', lStableFloorName[1], 'stableFloor2Right'));
	from.push(stable2El.from);
	to.push(stable2El.to);

	if (stable3) {
		const stable3El = linkWarp(
			createWarpFromPoint(stable3, 36, 5, trigger),
			createWarpToPoint('stable3', lStableFloorName[2], 'stableFloor3Right'));
		from.push(stable3El.from);
		to.push(stable3El.to);
	} else {
		const stable3El = linkWarp(
			// warping back to stable2 since stable3 is not ready
			createWarpFromPoint(stable2, 36, 5, trigger),
			//createWarpToPoint('stable3', lStableFloorName[2], 'stableFloor3Right'));
			createWarpToPoint('stable2', lStableFloorName[2], 'stableFloor2Right'));
		stable3El.to.disabled = lOutOfOrder;
		from.push(stable3El.from);
		to.push(stable3El.to);
	}

	return { from, to };
}
