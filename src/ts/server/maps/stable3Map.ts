import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, ServerEntity, MapUsage } from '../serverInterfaces';
import { World, goToMap } from '../world';
import {
	addSpawnPointIndicators, createAddToMap, createDrinkingFountain, createKuler,
	createStableDoor, createVendingMachine, upscaleTiles
} from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MessageType, ServerFlags } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
//import { placeInColumn, placeInRow } from '../mapBuildings';
import * as ctrl from '../controllers';
import { deserializeTilesFromString } from '../../common/compress';
import { setEntityAnimation, } from '../entityUtils';
import { stableDoorAlarmAnimation, stableDoorAnimation } from '../../common/entities';
import { teleportTo, unholdItem } from '../playerUtils';
import { vendingMachineTradeItems } from '../tradeItems';
import { sayToAll } from '../chat';
import { createCoolDownGive, createHoverVoid } from '../controllerUtils';
import { SECOND } from '../../common/constants';
import { empty, sample } from '../../common/utils';
import { setFacingRight, setOverrideZ } from '../../common/entities/entityUtils';
import { hasFlag } from '../../common/utils';
import { Holiday, MapType, Season } from '../../common/interfaces/commonInterfaces';
import { mainMinimapMap } from './utils/minimap';
//import { setEntityAnimation, stopMoving } from '../entityUtils';
//import { stableDoorAlarmAnimation } from '../../common/entities';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable3.json'), 'utf8'));
upscaleTiles(8, 12, deserializeTilesFromString(mapData.tiles), TileType.Grate);

function removeSeasonalObjects(world: World, map: ServerMap) {
	const remove: ServerEntity[] = [];

	for (const region of map.__regions) {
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

export function createStable3Map(world: World): ServerMap {
	const map = createServerMap(
		'stable3', MapType.Stable, 14, 15, mainMinimapMap(15, 59, world.holiday), TileType.None,
		MapUsage.Public, world
	);

	map.spawnArea = rect(50, 57, 3, 3);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor3', rect(50, 57, 3, 3));
	map.spawns.set('stableFloor3Left', rect(39, 58, 1, 0.25));
	map.spawns.set('stableFloor3Right', rect(63, 58, 1, 0.25));

	const { addWorld: add, addScreen} = createAddToMap(world, map);
	const ctrls = map.controllers;
	ctrls.push(new ctrl.UpdateController(map));

	function addSeasonalObjects(world: World, map: ServerMap, _season: Season, holiday: Holiday) {
		const isHalloween = holiday === Holiday.Halloween;
		const isNewYears = holiday === Holiday.NewYears;
		const isChristmas = holiday === Holiday.Christmas;

		function add(entity: ServerEntity) {
			entity.serverFlags! |= ServerFlags.Seasonal;
			return world.addEntity(entity, map);
		}

		if (isHalloween) {
			add(entities.jackoOn(50.46875, 30));
			add(entities.jackoOn(27.65625, 58.042));
			addScreen(setOverrideZ(entities.jackoOnNoCollider(1648, 960), 59));
			addScreen(setOverrideZ(entities.jackoOnNoCollider(873, 486), 38));
			addScreen(setOverrideZ(entities.jackoOnNoCollider(2225, 851), 26));
			addScreen(setOverrideZ(entities.jackoOnNoCollider(1495, 1669), 75));
			addScreen(setOverrideZ(entities.jackoOnNoCollider(1868, 1992), 75));

			add(entities.halloweenBannerBats(40.46875, 57));
			add(entities.halloweenBannerJackos(64.40625, 57));
			add(entities.halloweenBannerBloodwings(52.65625, 63));
		}
		if (isNewYears || isChristmas) {
			add(entities.giftBig2(53.531, 54.5));
			add(entities.giftBig1(52.531, 39.583));
			add(setOverrideZ(entities.gift6(51.438, 40.25), 58));
			add(entities.giftPilePine(51.531, 30.083));
			add(entities.giftPile5(50.438, 28.375));
			add(setFacingRight(entities.giftBig1(52.375, 28)));
			add(entities.gift1(52.813, 28.792));
			add(entities.gift6(49.688, 29.417));
			add(entities.giftBig2(52.969, 29.292));
			add(entities.gift4(36.594, 25.833));
			add(entities.giftBig1(19.75, 55.458));
			add(entities.gift3(19.125, 55.625));
			add(entities.giftPile1(77.781, 58.167));
			add(entities.gift6(78.469, 57.625));
			add(entities.xmasTreeTiny1(86.375, 41.792));
			add(entities.xmasTreeTiny2(44.875, 56.292));
		}
		if (isNewYears) { //!ONLY for NewYears, NOT for Christmas
			add(entities.confetti2(22.938, 56.292));
			add(entities.confetti5(29.406, 60.625));
			add(entities.confettiPile2(49.781, 55.583));
			add(entities.confetti2(52.688, 57.542));
			add(entities.confetti1(48.594, 45.833));
			add(entities.confettiPile3(48.313, 32.792));
			add(entities.confettiPile4(58.625, 28.625));
			add(entities.confetti5(50.938, 40.333));
			add(entities.confetti4(52.625, 49.708));
			add(entities.confetti1(41.125, 28.75));
			add(entities.confetti5(62.094, 30));
			add(entities.confetti3(58.938, 37.083));
			add(entities.confetti3(54.25, 45.458));
			add(entities.confettiPile2(20.094, 60.417));
			add(entities.confettiPile4(65.969, 58.083));
			add(entities.confetti5(58.969, 57.125));
			add(entities.confetti3(67.844, 60.958));
			add(entities.confetti2(76.906, 59.083));
			add(entities.confetti1(82.875, 55.708));
			add(entities.confettiPile4(81.188, 60.208));
			add(entities.confetti4(72.906, 23.458));
			add(entities.confetti3(66.719, 26));
			add(entities.confetti2(73.844, 31.583));
			add(entities.confetti2(54.594, 24.708));
			add(entities.confetti2(31.344, 25.333));
			add(entities.confetti5(35.969, 30.833));
			add(entities.confettiPile4(34.406, 19.5));
			add(entities.confettiPile3(27.406, 31.917));
		}
	}

	function updateStable3MapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
		removeSeasonalObjects(world, map);
		addSeasonalObjects(world, map, season, holiday);

		for (const controller of map.controllers) {
			controller.initialize(world.now / 1000);
		}
	}

	const stableElevator = add(entities.stableElevatorOpen(38, 57));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
	const stableElevator2 = add(entities.stableElevatorOpen(62, 57));
	stableElevator2.interact = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
	createStableDoor(21.5, 55, '', world, map);
	createStableDoor(51.5, 54, '', world, map);
	createStableDoor(81.5, 55, '', world, map);

	createStableDoor(51.5, 63, '', world, map);

	createStableDoor(45.5, 74, '', world, map);
	createStableDoor(57.5, 74, '', world, map);

	createStableDoor(51.5, 81, '', world, map);
	createStableDoor(41.5, 87, '', world, map);
	createStableDoor(51.5, 87, '', world, map);
	createStableDoor(61.5, 87, '', world, map);
	createStableDoor(41.5, 98, '', world, map);
	createStableDoor(61.5, 98, '', world, map);

	createVendingMachine(84.3125, 62.25, 'left', world, map, [], vendingMachineTradeItems);
	createVendingMachine(37.875, 76, 'right', world, map, [], vendingMachineTradeItems);

	const decontaminationArc = (x: number, y: number) => {
		const alarm = entities.stableDoorAlarmDecontamination(x, y);
		const spray = entities.stableDoorDecontaminationSpray(x, y);
		const trigger: ServerEntity = entities.triggerDoor(x, y - 0.25);
		let triggered = false;

		add(entities.stableWallArcDecontamination(x, y));
		add(trigger);
		add(alarm);

		trigger.trigger = (_, _client) => {
			// _client.actionParam(-1, Action.Freeze, true);
			// setTimeout(() => {
			// 	_client.actionParam(-1, Action.Freeze, false);
			// }, SECOND);
			if (triggered) return;
			triggered = true;
			setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAon);
			add(spray);
			remove(trigger);

			setTimeout(() => {
				remove(spray);
				add(trigger);
				setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAblank);
				triggered = false;
			}, SECOND * 5);
		};

		return trigger;
	};

	//const bookTypesGreenRed = [
	//	entities.bookHeldGreen, entities.bookHeldRed
	//].map(e => e.type);
	const bookTypesBluePurple = [
		entities.bookHeldBlue, entities.bookHeldPurple
	].map(e => e.type);

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	decontaminationArc(41.5, 94.25);
	decontaminationArc(41.5, 90.5);
	decontaminationArc(61.5, 94.25);
	decontaminationArc(61.5, 90.5);

	//into pool
	add(entities.ladderInteractible(17.03125, 43.66)).trigger = (_, client) => teleportTo(client, 18, 45.5);
	add(entities.ladderInteractible(25.125, 43.66)).trigger = (_, client) => teleportTo(client, 25, 45.5);
	//from pool
	add(entities.ladderInteractible(17, 44.5)).trigger = (_, client) => teleportTo(client, 17.75, 43.5);
	add(entities.ladderInteractible(25.15625, 44.5)).trigger = (_, client) => teleportTo(client, 25.25, 43.5);

	//stable door NO ACCESS
	const addNoAccess = (x: number, y: number) => {
		const door = add(entities.stableDoor(x, y));
		setEntityAnimation(door, stableDoorAnimation.Closed);
		const terminalOn = entities.terminalDoorDenied(x - 1.1875, y);
		const terminalOff = add(entities.terminalDoorOff(x - 1.1875, y));
		const light = entities.stableDoorLightRed(x - 1.1875, y - 1.25);

		add(entities.stableDoorAlarm(x, y));
		add(entities.stableWallDoorArc(x, y));

		let active = false;
		const activate = () => {
			if (active) return;
			active = true;
			setTimeout(() => sayToAll(terminalOn, 'ACCESS DENIED', 'ACCESS DENIED', MessageType.NPCRed, empty), 15);
			add(terminalOn);
			remove(terminalOff);
			add(light);

			setTimeout(() => {
				active = false;
				remove(terminalOn);
				add(terminalOff);
				remove(light);
				active = false;
			}, SECOND * 5);
		};
		terminalOff.interact = activate;
		terminalOff.boop = activate;
	};
	addNoAccess(51.5, 21);
	//pool colliders
	add(entities.collider4x09(19, 52));
	add(entities.collider105x3(13.25, 48.25));
	add(entities.collider105x1(14.75, 50.25));
	add(entities.collider105x2(15.5, 50.25));
	add(entities.collider105x2(26, 50.25));
	add(entities.collider4x09(15.5, 52));
	add(entities.collider4x09(23, 52));
	add(entities.collider105x1(26.75, 50.25));
	add(entities.collider105x1(28.25, 50.25));
	add(entities.collider4x125(19.5, 43.75));
	add(entities.collider105x3(13.25, 44.75));
	add(entities.collider4x125(15.5, 43.75));
	add(entities.collider2x105(15, 44.75));
	add(entities.collider2x105(14, 44.75));
	add(entities.collider105x3(28.25, 44.75));
	add(entities.collider105x3(28.25, 47.75));
	add(entities.collider2x105(26, 44.75));
	add(entities.collider2x105(27, 44.75));
	add(entities.collider4x125(23.5, 43.75));

	const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	hvoid(10, 44.5, 11, false);
	hvoid(24.75, 19.5, 19, false);
	hvoid(37, 39.75, 15, false);
	hvoid(44.75, 54.75, 2, false);
	hvoid(16.75, 58.75, 8, false);
	hvoid(32, 44.5, 11, false);
	hvoid(36, 68, 13, false);
	hvoid(37.75, 83.5, 17, false);
	hvoid(33, 102, 10, false);
	hvoid(43.75, 22.208333333333332, 3, false);
	hvoid(38.25, 20.5, 6, false);

	hvoid(92, 44.5, 11, false);//
	hvoid(77.25, 19.5, 19, false);//
	hvoid(65, 39.75, 15, false);//
	hvoid(57.25, 54.75, 2, false);//
	hvoid(85.25, 58.75, 8, false);//
	hvoid(70, 44.5, 11, false);//
	hvoid(66, 68, 13, false);//
	hvoid(64.25, 83.5, 17, false);//
	hvoid(69, 102, 10, false);//
	hvoid(58.25, 22.208333333333332, 3, false); //
	hvoid(63.75, 20.5, 6, false);//
	add(setOverrideZ(entities.drinkWorldMug(28.25, 19.083), 1)).interact = createCoolDownGive(entities.mug1Inv.type);
	add(setOverrideZ(entities.drinkWorldMug(91.344, 47.167), 25)).interact = createCoolDownGive(entities.mug1Inv.type);
	add(setFacingRight(entities.drinkWorldMug(52.313, 90.083))).interact = createCoolDownGive(entities.mug1Inv.type);
	add(entities.stableLibraryBookOpen3(26.6875, 29.625)).interact = createCoolDownGive(entities.bookHeldBlue.type);
	add(entities.stableLibraryBook1Tall(87.625, 46)).interact = createCoolDownGive(entities.bookHeldPurple.type);
	add(entities.stableLibraryBookPile2(52.53125, 89.625)).interact = createCoolDownGive(sample(bookTypesBluePurple));
	add(entities.stableLibraryBook2Tall(52.53125, 90)).interact = createCoolDownGive(entities.bookHeldGreen.type);
	add(entities.teapot1(85.71875, 44.125)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	add(entities.baton(35.75, 25.208333333333332)).interact = createCoolDownGive(entities.baton.type);

	const extinguisherGive = createCoolDownGive(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmount(63.5, 98.125)).interact = extinguisherGive;
	add(entities.extinguisher1wallmount(39.5, 98)).interact = extinguisherGive;
	add(entities.extinguisher1wallmount(24.5, 55)).interact = extinguisherGive;
	add(entities.extinguisher1wallmount(54.53125, 55)).interact = extinguisherGive;
	add(entities.extinguisher1wallmount(78.5, 55)).interact = extinguisherGive;

	createDrinkingFountain(53.5625, 77, 'left', add);
	createDrinkingFountain(84.5625, 57, 'left', add);
	createDrinkingFountain(66.5625, 57.5, 'left', add);
	createDrinkingFountain(49.28125, 77, 'right', add);
	createDrinkingFountain(36.28125, 57.5, 'right', add);
	createDrinkingFountain(18.28125, 57, 'right', add);

	createKuler(34.4375, 29.75, add);
	createKuler(51.5, 40, add);

	add(entities.collider1x1NE(47.969, 31.000));
	add(entities.collider1x1NE(48.969, 32.000));
	add(entities.collider1x1SE(49.000, 26.542));
	add(entities.collider1x1SE(48.000, 27.500));
	add(entities.collider1x1SW(53.000, 26.542));
	add(entities.collider1x1SW(53.96875, 27.500));
	add(entities.collider1x1NW(53.031, 32.000));
	add(entities.collider1x1NW(54.031, 31.000));
	add(entities.collider2x2(47.625, 28.500));
	add(entities.collider2x2(53.406, 28.500));
	add(entities.collider2x2(50.000, 31.125));
	add(entities.collider2x2(50.000, 26.375));
	add(entities.collider1x2(51.875, 26.375));
	add(entities.collider2x1(53.406, 30.042));
	add(entities.collider2x1(47.625, 30.042));
	add(entities.collider1x2(52.000, 31.125));
	add(entities.collider1x4(49.125, 27.000));
	add(entities.collider1x4(52.750, 27.000));
	add(entities.collider4x1(49.375, 30.875));
	add(entities.collider1x1(53.094, 31.000));

	//!!!!!!!!!!!!!!!
	add(entities.stableWallGardenGraffitiLeft1(38, 26));
	add(entities.stableWallGardenGraffitiLeft2(42, 26));
	add(entities.stableWallGardenGraffitiMiddle1(45, 21));
	add(entities.stableWallGardenGraffitiMiddle2(49, 21));
	add(entities.stableWallGardenGraffitiMiddle3(53, 21));
	add(entities.stableWallGardenGraffitiRight1(58, 26));
	add(entities.stableWallGardenGraffitiRight2(61, 26));

	add(entities.stableLabMachine1(76.09375, 41));
	add(entities.stableLabMachine2(77.625, 41));

	add(entities.stableLabMachine2Anim1(79.375, 41));
	add(entities.stableLabMachine2Anim2A(79.34375, 41));
	add(entities.stableLabMachine2Anim2B(78.59375, 41));
	add(entities.stableLabMachine2Anim3A(78, 41));
	add(entities.stableLabMachine2Anim3B(78.3125, 41));
	add(entities.stableLabMachine2Anim3C(78.40625, 41));
	add(entities.stableLabMachine2Anim3D(77.34375, 41));
	add(entities.stableLabMachine2Anim4(78.3125, 41));
	add(entities.stableLabMachine2Anim5(77.84375, 41));

	add(entities.neonStableV(26, 21));
	add(entities.stableWallLongNoCover(26, 19));
	add(entities.stableWallTopCorner1(25.75, 19));
	add(entities.workbenchStable(27.09375, 20.208333333333332));
	add(entities.stableWallTopSide(25.75, 23));
	add(entities.stableWallTopSideShort(25.75, 20));
	add(entities.stableWallLongNoCover(29, 18));
	add(entities.stableWallTopCorner4(28.75, 19));
	add(entities.stableWallTopCorner1(28.75, 18));
	add(entities.table1metal(28.5, 19.041666666666668));
	// Added: 10 / 1799
	add(entities.stellar1metal(29.90625, 18.625));
	addScreen(setOverrideZ(entities.ducttape(970, 448), 32));
	addScreen(setOverrideZ(entities.board1(953, 448), 41));
	addScreen(setOverrideZ(entities.board1(939, 448), 34));
	addScreen(setOverrideZ(entities.plateBlue(916, 458), 2));
	add(entities.benchMetal2(31.375, 22.333333333333332));
	add(entities.woodenpallet2(31.375, 20.875));
	add(entities.woodenpallet2(30.15625, 20.875));
	add(entities.woodenpallet2(31.375, 22.125));
	// Added: 20 / 1799
	add(entities.woodenpallet2(30.15625, 22.125));
	add(entities.clock1(28.5, 19));
	add(entities.neonStableH(27, 19));
	add(entities.neonStableH(30, 18));
	add(setFacingRight(entities.neonStableV(38, 21)));
	add(entities.stableWallLongNoCover(32, 18));
	add(entities.stableWallLongNoCover(35, 19));
	add(entities.stableWallTopCorner2(35, 18));
	add(entities.stableWallTopCorner3(35, 19));
	add(entities.table1metal(35.46875, 19.041666666666668));
	// Added: 30 / 1799
	add(entities.stellar1metal(34.03125, 18.625));
	add(entities.posterholderwork(32, 18));
	add(entities.posterHardworkTall(32, 18));
	add(entities.deadSpritebotHeadTall(33.75, 18.625));
	add(entities.terminal1down(35.53125, 19.125));
	add(entities.stableWallTopCorner2(38, 19));
	add(entities.stableWallTopSide(38, 22));
	add(entities.workbenchStable(36.875, 20.208333333333332));
	add(entities.clock2(35.5, 19));
	add(entities.neonStableH(36, 19));
	// Added: 40 / 1799
	add(entities.neonStableH(33, 18));
	add(entities.barrel1khaki(34.28125, 23.5));
	add(entities.cartWheel(32.8125, 23.666666666666668));
	add(entities.table1metal(33.15625, 22.125));
	add(entities.benchMetalLong(32.03125, 20.875));
	add(entities.woodenpallet2(32.59375, 22.125));
	add(entities.woodenpallet2(32.59375, 20.875));
	add(entities.gardenBush1(47.0625, 23.458333333333332));
	add(entities.gardenFlower1A(47.1875, 21.25));
	// Added: 50 / 1799
	add(entities.gardenFlower2B(46.65625, 21.625));
	add(entities.stableBorderCorner1B(47.84375, 22.375));
	add(entities.stableBorderCorner1B(46.84375, 23.375));
	add(entities.stableBorderZig(46.875, 23.375));
	add(entities.stableGardenPlantGrape1(47.40625, 22));
	add(entities.gardenFlower1C(45.40625, 23));
	add(entities.stableWallTopSide(44.75, 22));
	add(entities.stableWallTopCorner1(44.75, 19.708333333333332));
	// Added: 60 / 1799
	add(entities.gardenFlower2A(48.96875, 22.541666666666668));
	add(entities.stableBorderCorner4(49, 21.5));
	add(entities.stableBorderVertical(49.84375, 20.5));
	add(entities.neonStableHTall(48, 21));
	add(entities.gardenFlower1B(53.59375, 22.375));
	add(entities.stableBorderCorner2B(54, 22.375));
	add(entities.stableBorderCorner2B(55, 23.375));
	add(setFacingRight(entities.stableBorderZig(56.125, 23.375)));
	add(entities.gardenFlower2C(55.75, 23.458333333333332));
	add(entities.stableBorderCorner3(53, 21.5));
	// Added: 70 / 1799
	add(entities.stableBorderVertical(53, 20.5));
	add(entities.neonStableHTall(54, 21));
	add(entities.stableGardenPlantGrape1(55.5625, 22));
	add(entities.gardenBush3(56.9375, 23.458333333333332));
	add(entities.gardenFlower1B(56.53125, 21.375));
	add(entities.stableWallTopSide(58, 22));
	add(entities.stableWallTopCorner2(58, 19.708333333333332));
	add(entities.neonStableV(65, 21));
	add(entities.collider4x1(68, 18));
	add(entities.stableWallLongNoCover(65, 19));
	// Added: 80 / 1799
	add(entities.stableWallTopCorner1(64.75, 19));
	add(entities.stableWallTopCorner4(67.75, 19));
	add(entities.stableWallTopCorner1(67.75, 18));
	add(entities.stableWallTopSide(64.75, 22));
	add(entities.gardenZemlya2(66, 19.458333333333332));
	add(entities.stableGardenUVlightVertical2(65.96875, 19.375));
	add(setFacingRight(entities.stableGardenPlantPotatoGrown(69.4375, 22.125)));
	add(setFacingRight(entities.stableGardenPlantPotatoGrown(71.59375, 21.291666666666668)));
	add(entities.stableGardenPlantPotatoGrown(70.8125, 22.041666666666668));
	add(setFacingRight(entities.stableGardenPlantPotato1(70.125, 22.166666666666668)));
	// Added: 90 / 1799
	add(entities.stableGardenPlantPotato1(70.84375, 21.125));
	add(entities.stableGardenPlantPotato1(71.4375, 22.291666666666668));
	add(entities.stableGardenPlantPotatoGrown(70.125, 21.125));
	add(entities.stableGardenPlantPotato1(69.71875, 21.166666666666668));
	add(entities.stableGardenPlantRadish1(66.21875, 19.666666666666668));
	add(setFacingRight(entities.stableGardenPlantRadish1(65.75, 20.041666666666668)));
	add(setFacingRight(entities.stableGardenPlantRadish2(66.125, 20.375)));
	add(entities.stableGardenPlantRadish3(65.8125, 20.666666666666668));
	add(setFacingRight(entities.stableGardenPlantRadish1(66.0625, 21.291666666666668)));
	add(entities.stableGardenPlantRadish1(65.75, 21.875));
	// Added: 100 / 1799
	add(entities.stableGardenPlantRadish2(66.125, 22.041666666666668));
	add(setFacingRight(entities.stableGardenPlantRadish1(65.8125, 23.166666666666668)));
	add(setFacingRight(entities.stableGardenPlantRadish1(65.84375, 22.541666666666668)));
	add(entities.stableGardenPlantRadish3(66.1875, 23));
	add(entities.stableGardenPlantRadish2(66.125, 23.791666666666668));
	add(entities.stableGardenPlantRadish3(66.25, 20.791666666666668));
	add(entities.neonStableHOff(66, 19));
	add(entities.stableWallLongNoCover(68, 18));
	add(entities.gardenZemlya1(71.03125, 18.75));
	add(entities.stableGardenPlantGrape2(71.03125, 18.916666666666668));
	// Added: 110 / 1799
	add(entities.gardenZemlya3(71, 21));
	add(entities.stableGardenUVlight(71, 22.375));
	add(entities.neonStableH(69, 18));
	add(entities.stableWallNoCover(71, 18));
	add(setFacingRight(entities.neonStableV(77, 21)));
	add(entities.stableGardenPlantPotatoGrown(72.5, 21.5));
	add(entities.stableGardenPlantPotatoGrown(72.125, 22.166666666666668));
	add(entities.stableWallLeftNoCover(74, 19));
	add(entities.stableWallNoCover(75, 19));
	add(entities.stableWallNoBordersNoCover(76, 19));
	// Added: 120 / 1799
	add(entities.stableWallNoCover(72, 18));
	add(entities.stableWallNoBordersNoCover(73, 18));
	add(entities.stableWallTopCorner2(74, 18));
	add(entities.stableWallTopCorner3(74, 19));
	add(entities.neonStableHOff(75, 19));
	add(entities.neonStableH(72, 18));
	add(entities.stableWallTopCorner2(77, 19));
	add(entities.stableWallTopSide(77, 22));
	add(entities.gardenTomatPlant(76.03125, 19.125));
	add(entities.gardenTomatPlant(76.03125, 20.25));
	// Added: 130 / 1799
	add(entities.gardenTomatPlant(76.03125, 21.375));
	add(entities.gardenTomatPlant(76.03125, 22.5));
	add(entities.gardenTomatPlant(76.03125, 23.625));
	add(entities.gardenTomatPlant(76.03125, 24.75));
	add(entities.neonStableV(26, 25.25));
	add(entities.neonStableV(26, 29.75));
	add(entities.stableWallTopSide(25.75, 31));
	add(entities.stableWallTopSide(25.75, 29));
	add(entities.stableWallTopSide(25.75, 26));
	add(entities.woodenpallet3(26.1875, 27.875));
	add(entities.woodenpallet3(26.1875, 29.125));
	add(entities.benchtableTaburet(26.6875, 26.75));
	// Added: 140 / 1799
	add(entities.collider4x1(60, 66));
	add(entities.collider2x1(64, 66));

	add(entities.stablePowerPasteInSide(68.21875, 105.625));
	add(entities.stablePowerPasteIn(27.25, 28.083333333333332));
	add(entities.stablePowerPasteInSide(26.6875, 28.208333333333332));
	add(entities.stableProjStand(26.90625, 29.25));
	add(entities.woodenpallet2(29.375, 30.291666666666668));
	add(entities.stableFurnitureDresserBack(26.84375, 26.666666666666668));
	add(entities.woodenpallet3(26.1875, 26.625));
	add(entities.movecart(26.96875, 31.458333333333332));
	add(entities.basket(26.4375, 29.875));
	add(entities.floorlamp(29.6875, 30.583333333333332));
	// Added: 150 / 1799
	add(entities.retrolampaoffA(30.3125, 30.541666666666668));
	add(entities.alarmclock(30.0625, 31.833333333333332));
	add(entities.woodenpallet3(31.8125, 27.958333333333332));
	add(entities.woodenpallet3(31.8125, 29.208333333333332));
	add(entities.stablePowerMainframe2(28.96875, 25));
	add(entities.stablePowerMainframe2RedOffline(28.96875, 25));
	add(entities.woodenpallet3(28.3125, 24.166666666666668));
	add(setFacingRight(entities.neonStableV(38, 25.5)));
	add(entities.stableWallTopFixMedbay(38, 28.958333333333332));
	add(entities.gardenBush1(39, 26.75));
	// Added: 160 / 1799
	add(entities.gardenFlower1B(39.78125, 27.541666666666668));
	add(entities.gardenFlower2C(38.53125, 27));
	add(entities.stableBorderHorizontal(39, 27.375));
	add(entities.stableBorderHorizontal(38, 27.375));
	add(entities.stableBorderCorner2B(39.84375, 31.541666666666668));
	add(entities.stableBorderHorizontal(38.84375, 31.541666666666668));
	add(entities.stableWallTopMiddleSideLeft(38, 26));
	add(entities.stableWallTopSide(38, 24));
	add(entities.stableWallMiddle(38, 28));
	add(entities.stableBorderHorizontal(37.84375, 31.541666666666668));
	// Added: 170 / 1799
	add(entities.cctv2(38.46875, 26));
	add(entities.stableWallTopSideShort(38, 27));
	add(entities.cabinetGlass2ruined1(33, 30));
	add(entities.broomstanding(34.25, 29.958333333333332));
	add(entities.woodenpallet3(33.125, 29.208333333333332));
	add(entities.woodenpallet3(34.4375, 29.208333333333332));
	add(entities.woodenpallet3(34.4375, 27.958333333333332));
	add(entities.woodenpallet3(33.15625, 27.958333333333332));
	add(entities.saloonCabinet2(33, 30));
	// Added: 180 / 1799
	add(entities.stableFurnitureCabinetWood2(34.15625, 28.958333333333332));
	add(entities.stableFurnitureDresserLeft2(33.0625, 27.916666666666668));
	add(entities.barrel1red(33.84375, 24.375));
	add(entities.brick(33, 24));
	add(entities.ammobox2(36.1875, 24.958333333333332));
	add(entities.ammobox3(35.75, 24.625));
	add(entities.woodenpallet2(35.3125, 24.25));
	add(entities.stableWallTopSideShortDouble(44.75, 24));
	// Added: 190 / 1799
	add(entities.gardenBush2(41.34375, 27.458333333333332));
	add(entities.gardenBush3(43.71875, 26.5));
	add(entities.gardenFlower2A(42.5, 26.625));
	add(entities.stableBorderHorizontal(41, 27.375));
	add(entities.stableBorderHorizontal(40, 27.375));
	add(entities.stableBorderHorizontal(43, 27.375));
	add(entities.stableBorderHorizontal(42, 27.375));
	add(entities.neonStableHTall(42, 26));
	add(entities.gardenBush2(46.09375, 27.083333333333332));
	// Added: 200 / 1799
	add(entities.gardenFlower1A(46.4375, 24.375));
	add(entities.gardenFlower2B(45.4375, 27.291666666666668));
	add(entities.gardenFlower2C(46.03125, 25.833333333333332));
	add(entities.gardenFlower2C(44, 27.458333333333332));
	add(entities.stableBorderCorner4(46, 26.5));
	add(entities.stableBorderHorizontal(45.15625, 27.375));
	add(entities.stableBorderHorizontal(45, 27.375));
	add(entities.stableBorderHorizontal(44, 27.375));
	add(entities.stableBorderVertical(46.84375, 24.5));
	add(entities.stableBorderVertical(46.84375, 25.5));
	// Added: 210 / 1799
	add(entities.stableBorderCorner1(45, 31.541666666666668));
	add(entities.gardenPochva5(45.5625, 24.75));
	add(entities.gardenPochva6(45.75, 24.75));
	add(entities.wateringcanBigLeft(45.625, 24.083333333333332));
	add(entities.stableBorderCorner2B(45.844, 31.541666666666668));
	add(entities.gardenTree1C(45, 27));
	add(entities.gardenLemons1C(45, 27));
	add(entities.gardenTree1A(43, 27));
	add(entities.gardenTree3B(41, 27));
	add(entities.gardenOranges3B(41, 27));
	// Added: 220 / 1799
	add(entities.gardenApples1A(43, 27));
	add(entities.gardenTreeMainListva(51.5, 29.5));
	add(entities.gardenTreeMainShadow(51.5, 29.5));
	add(entities.gardenTreeMainBase(51.5, 27));
	add(entities.gardenTreeMainTrunk(51.5, 29.5));
	add(entities.stableWallTopSideShortDouble(58, 24));
	add(entities.gardenBush2(56.625, 27.375));
	add(entities.gardenBush3(59.15625, 26.458333333333332));
	// Added: 230 / 1799
	add(entities.gardenFlower1C(57.28125, 24.458333333333332));
	add(entities.gardenFlower2B(59.6875, 27.458333333333332));
	add(entities.gardenFlower2B(57.46875, 26.5));
	add(entities.gardenFlower2C(56.8125, 25.541666666666668));
	add(entities.stableBorderCorner3(56, 26.5));
	add(entities.stableBorderHorizontal(57, 27.375));
	add(entities.stableBorderHorizontal(58, 27.375));
	add(entities.stableBorderHorizontal(59, 27.375));
	add(entities.stableBorderVertical(56, 24.5));
	add(entities.stableBorderVertical(56, 25.5));
	// Added: 240 / 1799
	add(entities.gardenBush1(63.34375, 26.541666666666668));
	add(entities.gardenBush2(60.96875, 27.625));
	add(entities.gardenFlower1B(63.8125, 27.375));
	add(entities.gardenFlower2C(62.59375, 26.458333333333332));
	add(entities.stableBorderHorizontal(60, 27.375));
	add(entities.stableBorderHorizontal(61, 27.375));
	add(entities.stableBorderHorizontal(62, 27.375));
	add(entities.stableBorderHorizontal(63, 27.375));
	add(entities.stableBorderCorner1B(62, 31.541666666666668));
	add(entities.stableBorderHorizontal(63.15625, 31.541666666666668));
	// Added: 250 / 1799
	add(entities.neonStableHTall(60, 26));
	add(entities.stableBorderCorner2(57, 31.541666666666668));
	add(entities.stableBorderCorner1(56, 31.541666666666668));
	add(entities.stableBorderVertical(56, 31.625));
	add(entities.gardenTree2A(58, 27));
	add(entities.gardenTree2B(60, 27));
	add(entities.gardenTree2C(62, 27));
	add(entities.gardenOranges2C(62, 27));
	add(entities.gardenApples2B(60, 27));
	add(entities.gardenLemons2A(58, 27));
	// Added: 260 / 1799
	add(entities.neonStableV(65, 25.5));
	add(entities.stableWallTopFixMedbay(64.75, 28.958333333333332));
	add(entities.stableGardenPlantRadish3(65.8125, 24));
	add(entities.stableGardenPlantPumpkinsGrown(70, 25.666666666666668));
	add(entities.stableGardenPlantPumpkins4(71.375, 25.666666666666668));
	add(entities.stableGardenPlantPumpkinsGrown(71.75, 25.625));
	add(entities.stableGardenPlantPumpkins3(71.59375, 26));
	add(entities.stableGardenPlantPumpkinsFlower4(71.375, 25.666666666666668));
	add(entities.stableGardenPlantPumpkins2(69.625, 25.125));
	add(entities.stableGardenPlantPumpkins1(69.9375, 25.791666666666668));
	// Added: 270 / 1799
	add(entities.stableGardenPlantPumpkins3(71.5625, 25.25));
	add(entities.gardenZemlya3(71, 25));
	add(entities.gardenZemlya3(71, 29));
	add(entities.stableGardenUVlight(71, 26.375));
	add(entities.stableGardenUVlight(71, 30.375));
	add(entities.stableBorderHorizontal(64, 27.375));
	add(entities.stableBorderHorizontal(64.15625, 31.541666666666668));
	add(entities.stableWallTopMiddleSideRight(64.75, 26));
	add(entities.stableWallMiddle(64.75, 28));
	add(entities.stableGardenUVlightVertical1(65.96875, 24.75));
	// Added: 280 / 1799
	add(entities.stableWallTopSide(64.75, 24));
	add(entities.gardenPochva2(65.84375, 25.666666666666668));
	add(entities.stableWallTopSideShort(64.75, 27));
	add(entities.cctv1(63.53125, 26));
	add(entities.gardenPochva5(69.5625, 31.5));
	add(entities.gardenPochva6(69.6875, 31.541666666666668));
	add(entities.wateringcanSmallLeft(69.625, 31.666666666666668));
	add(entities.stableGardenPlantPotato1(70.4375, 30.041666666666668));
	add(setFacingRight(entities.stableGardenPlantPotato1(71.8125, 29.25)));
	add(entities.stableGardenPlantPotatoGrown(69.75, 29.25));
	// Added: 290 / 1799
	add(setFacingRight(entities.stableGardenPlantPotatoGrown(71.4375, 30.333333333333332)));
	add(entities.stableGardenPlantPotatoGrown(70.875, 29.333333333333332));
	add(setFacingRight(entities.stableGardenPlantPotato1(69.71875, 30.25)));
	add(setFacingRight(entities.neonStableV(77, 25.25)));
	add(setFacingRight(entities.neonStableVOff(77, 29.75)));
	add(entities.stableWallTopSide(77, 28));
	add(entities.stableWallTopSide(77, 25));
	add(entities.stableWallTopSide(77, 31));
	add(entities.gardenZemlya2(76.03125, 26.041666666666668));
	add(entities.stableGardenUVlightVertical1(76, 31.333333333333332));
	// Added: 300 / 1799
	add(entities.stableGardenUVlightVertical2(76, 25.958333333333332));
	add(entities.carrot4(75.84375, 30.458333333333332));
	add(entities.carrot4(76.25, 26.75));
	add(entities.carrot4(75.8125, 28.583333333333332));
	add(entities.carrot1(75.8125, 26.958333333333332));
	add(entities.carrot1(76.1875, 28.875));
	add(entities.carrot1b(75.84375, 29.666666666666668));
	add(entities.carrot2(76.15625, 30.25));
	add(entities.carrot2(75.84375, 27.791666666666668));
	add(entities.carrot2b(76.125, 26.125));
	// Added: 310 / 1799
	add(entities.carrot2b(76.1875, 27.5));
	add(entities.carrot1b(76.1875, 28.166666666666668));
	add(setFacingRight(entities.stableGardenPlantPotatoGrown(72.4375, 30.125)));
	add(entities.neonStableV(26, 34));
	add(entities.stableWallHalfSingle(27, 36));
	add(entities.stableWallTopCorner3(25.75, 36));
	add(entities.stableWallTopSide(25.75, 34));
	add(entities.stableWallHalfLeft1(26, 36));
	// Added: 320 / 1799
	add(entities.stableWallMiddle(25.75, 36));
	add(entities.benchtableTable(27.625, 35.458333333333336));
	add(entities.benchtableBenchRuined(27.4375, 33.166666666666664));
	add(entities.stableWallHalf(31, 36));
	add(entities.stableWallHalf(28, 36));
	add(entities.benchtableTableRuinedB(30.65625, 35.458333333333336));
	add(entities.crate3ASide(31.59375, 35.458333333333336));
	add(entities.crate3A(31.75, 33.875));
	add(setFacingRight(entities.neonStableV(38, 33)));
	// Added: 330 / 1799
	add(entities.stableWallTopMiddleCenterTop(38.5, 32.166666666666664));
	add(entities.stableWallHalf(34, 36));
	add(entities.crate1A(32.96875, 35.708333333333336));
	add(entities.crate1A(32.875, 34.541666666666664));
	add(entities.crate3ASide(33.8125, 35.708333333333336));
	add(entities.stableWallHalfRight1(37, 36));
	add(entities.stableWallTopSide(38, 38));
	add(entities.stableWallTopMiddleSideRight(38, 36));
	add(entities.stableWallTopSideShortDouble(38, 33));
	add(entities.stableWallTopSide(38, 36));
	// Added: 340 / 1799
	add(entities.gardenBush3(39.125, 32.833333333333336));
	add(entities.gardenFlower1A(39.8125, 33.375));
	add(entities.gardenFlower1B(38.6875, 36.083333333333336));
	add(entities.gardenFlower2A(38.4375, 39.291666666666664));
	add(entities.stableGardenPlantPumpkins2(38.8125, 38.208333333333336));
	add(entities.stableGardenPlantPumpkinsFlower1(39.0625, 36.833333333333336));
	add(entities.stableGardenPlantPumpkinsFlower3(39.71875, 39.041666666666664));
	add(entities.stableGardenPlantPumpkinsFlower4(38.53125, 33.958333333333336));
	add(setFacingRight(entities.stableGardenPlantRadish1(38.625, 33.333333333333336)));
	add(entities.stableGardenPlantPotato1(39.21875, 34.166666666666664));
	// Added: 350 / 1799
	add(entities.neonStableV(38.25, 38));
	add(entities.neonStableV(38.25, 33));
	add(entities.retrochairleftA(34.09375, 33.75));
	add(entities.retrochairrightB(37.375, 32.083333333333336));
	add(entities.wagonCoverBlue(36.84375, 35.5));
	add(entities.stableSchoolSit(34.53125, 34.833333333333336));
	add(entities.stableSchoolSit(35.09375, 33.791666666666664));
	add(entities.stableSchoolSit(35.3125, 34.666666666666664));
	// Added: 360 / 1799
	add(entities.gardenTree2A(39.09375, 35.958333333333336));
	add(entities.gardenLemons2A(39.09375, 35.958333333333336));
	add(entities.stableGardenPlantPumpkins4(39.90625, 36.458333333333336));
	add(entities.stableBorderVertical(40.84375, 39.666666666666664));
	add(entities.stableBorderVertical(40.84375, 38.666666666666664));
	add(entities.stableBorderVertical(40.84375, 37.666666666666664));
	add(entities.stableBorderVertical(40.84375, 36.666666666666664));
	add(entities.stableBorderVertical(40.84375, 35.666666666666664));
	add(entities.stableBorderVertical(40.84375, 34.666666666666664));
	add(entities.stableBorderVertical(40.84375, 33.666666666666664));
	// Added: 370 / 1799
	add(entities.stableBorderVertical(40.84375, 32.666666666666664));
	add(entities.gardenBush1(40.40625, 34.666666666666664));
	add(entities.gardenFlower2C(40.15625, 35.125));
	add(entities.stableGardenPlantRadish1(40.25, 37.625));
	add(entities.carrot1b(40.5, 35.875));
	add(entities.carrot1b(40.46875, 39.583333333333336));
	add(entities.stableBorderVertical(45, 34.5));
	add(entities.stableBorderVertical(45, 35.5));
	add(entities.stableBorderVertical(45, 36.5));
	add(entities.stableBorderVertical(45, 39.5));
	// Added: 380 / 1799
	add(entities.stableBorderVertical(45, 38.5));
	add(entities.stableBorderVertical(45, 33.5));
	add(entities.stableBorderVertical(45, 37.5));
	add(entities.stableBorderVertical(45, 32.5));
	add(entities.gardenBush3(45.59375, 38.583333333333336));
	add(entities.gardenBush1(47.5, 34.708));
	add(entities.gardenFlower2B(45.28125, 32.833333333333336));
	add(entities.gardenFlower2C(47.125, 36.791666666666664));
	add(entities.gardenFlower1A(45.5, 38.083333333333336));
	add(entities.gardenFlower1A(45.53125, 35.041666666666664));
	// Added: 390 / 1799
	add(entities.gardenFlower1B(46.34375, 34.125));
	add(entities.gardenFlower1C(47.03125, 35.333333333333336));
	add(setFacingRight(entities.stableGardenPlantPotato1(46.53125, 32.833333333333336)));
	add(entities.stableGardenPlantPumpkinsGrown(46.8125, 38.5));
	add(entities.stableGardenPlantRadish2(47.84375, 35.708333333333336));
	add(entities.stableGardenPlantRadish2(45.3125, 35.666666666666664));
	add(entities.stableGardenPlantSapling(45.65625, 33.875));
	add(entities.gardenFlower2A(45.875, 37.166666666666664));
	add(entities.stableBorderCorner2B(46.844, 33.583333333333336));
	add(setFacingRight(entities.stableBorderZig(48.969, 34.541666666666664)));
	// Added: 400 / 1799
	add(setFacingRight(entities.stableBorderZig(47.969, 33.583333333333336)));
	add(entities.stableBorderVertical(46.844, 32.666666666666664));
	add(entities.gardenTree1C(40.1875, 38.208333333333336));
	add(entities.gardenTree2B(40.28125, 33.208333333333336));
	add(entities.gardenTree1A(46.03125, 32.958333333333336));
	add(entities.gardenTree1B(46, 35.708333333333336));
	add(entities.gardenTree1C(47.90625, 37.166666666666664));
	add(entities.gardenTree2A(46.03125, 39.083333333333336));
	add(entities.gardenApples2B(40.28125, 33.208333333333336));
	add(entities.gardenApples1A(46.03125, 32.958333333333336));
	// Added: 410 / 1799
	add(entities.gardenLemons1C(40.1875, 38.208333333333336));
	add(entities.gardenLemons1C(47.90625, 37.166666666666664));
	add(entities.gardenLemons1B(46, 35.708333333333336));
	add(entities.gardenLemons2A(46.03125, 39.083333333333336));
	add(entities.stableGardenPlantRadish2(47.875, 39.208333333333336));
	add(entities.stableGardenPlantPumpkins2(47.78125, 37.958333333333336));
	add(entities.gardenFlower1C(40.1875, 38.791666666666664));
	add(entities.stableBorderVertical(48.84375, 36.5));
	add(entities.stableBorderVertical(48.84375, 35.5));
	add(entities.stableBorderVertical(48.84375, 38.5));
	// Added: 420 / 1799
	add(entities.stableBorderVertical(48.84375, 37.5));
	add(entities.stableBorderVertical(48.84375, 39.5));
	add(entities.gardenFlower1B(48.5, 36.041666666666664));
	add(entities.stableBorderVertical(54, 35.5));
	add(entities.stableBorderVertical(54, 36.5));
	add(entities.stableBorderVertical(54, 39.5));
	add(entities.stableBorderVertical(54, 38.5));
	add(entities.stableBorderVertical(54, 37.5));
	add(entities.gardenBush3(55.96875, 34.75));
	add(entities.gardenFlower1B(54.40625, 36.125));
	// Added: 430 / 1799
	add(entities.gardenFlower2B(54.4375, 39.875));
	add(entities.gardenFlower1C(54.4375, 37.625));
	add(entities.stableGardenPlantPotato1(54.75, 36.833333333333336));
	add(entities.stableGardenPlantPumpkins4(54.53125, 38.583333333333336));
	add(entities.stableGardenPlantPumpkinsFlower2(55.1875, 35.75));
	add(setFacingRight(entities.stableGardenPlantRadish2(55.78125, 36.291666666666664)));
	add(entities.stablePillarBase(51.5, 37.5));
	add(entities.stablePillar(51.5, 39));
	add(entities.neonStableH(51, 39));
	add(entities.stableBorderCorner2(48, 34.541666666666664));
	// Added: 440 / 1799
	add(entities.stableBorderCorner1(54, 34.541666666666664));
	add(entities.stableBorderCorner4(54.15625, 33.666666666666664));
	add(entities.stableBorderCorner1B(55, 33.5));
	add(entities.stableBorderCorner4(55.15625, 32.625));
	add(entities.stableBorderZig(55.03125, 33.5));
	add(entities.gardenTree2A(55.3125, 38));
	add(entities.gardenFlower2B(55.46875, 35.958333333333336));
	add(entities.gardenLemons2A(55.3125, 38));
	add(setFacingRight(entities.stableGardenPlantPumpkins3(48.5, 36.541666666666664)));
	add(setFacingRight(entities.stableGardenPlantRadish2(48.5, 37.875)));
	// Added: 450 / 1799
	add(setFacingRight(entities.stableGardenPlantRadish1(55.78125, 36.291666666666664)));
	add(setFacingRight(entities.stableGardenPlantPumpkins3(55.71875, 39.166666666666664)));
	add(entities.stableBorderVertical(57.84375, 32.5));
	add(entities.stableBorderVertical(57.84375, 33.5));
	add(entities.stableBorderVertical(57.84375, 34.5));
	add(entities.stableBorderVertical(57.84375, 38.5));
	add(entities.stableBorderVertical(57.84375, 35.5));
	add(entities.stableBorderVertical(57.84375, 39.5));
	add(entities.stableBorderVertical(57.84375, 37.5));
	add(entities.stableBorderVertical(57.84375, 36.5));
	// Added: 460 / 1799
	add(entities.gardenBush3(57.3125, 37.208333333333336));
	add(entities.gardenFlower1C(57.5625, 36.25));
	add(entities.gardenFlower1B(56.40625, 35.416666666666664));
	add(entities.stableGardenPlantPumpkins2(57.125, 38.75));
	add(entities.stableGardenPlantPumpkins3(57.375, 35.25));
	add(entities.stableGardenPlantPumpkinsFlower3(57.375, 33.333333333333336));
	add(entities.stableGardenPlantRadish1(56.6875, 33.583333333333336));
	add(entities.stableBorderVertical(62, 39.666666666666664));
	add(entities.stableBorderVertical(62, 38.666666666666664));
	add(entities.stableBorderVertical(62, 37.666666666666664));
	// Added: 470 / 1799
	add(entities.stableBorderVertical(62, 36.666666666666664));
	add(entities.stableBorderVertical(62, 35.666666666666664));
	add(entities.stableBorderVertical(62, 34.666666666666664));
	add(entities.stableBorderVertical(62, 33.666666666666664));
	add(entities.stableBorderVertical(62, 32.666666666666664));
	add(entities.stableGardenPlantPotatoGrown(62.5625, 32.791666666666664));
	add(setFacingRight(entities.stableGardenPlantRadish2(62.5625, 34.625)));
	add(entities.carrot1(63.5625, 32.75));
	add(entities.gardenBush1(63.71875, 37.75));
	add(entities.gardenBush3(63.03125, 34.041666666666664));
	// Added: 480 / 1799
	add(entities.gardenBush3(62.6875, 39.583333333333336));
	add(entities.gardenFlower1C(63, 37));
	add(entities.stableGardenPlantPumpkinsGrown(63.75, 35.166666666666664));
	add(entities.stableGardenPlantPumpkins3(62.5625, 37.291666666666664));
	add(entities.carrot1b(62.75, 36));
	add(entities.gardenFlower1A(56.53125, 32.75));
	add(entities.gardenTree1A(62.84375, 33.458333333333336));
	add(entities.gardenTree1B(63.90625, 35.875));
	add(entities.gardenTree1C(62.78125, 38.166666666666664));
	add(entities.gardenTree2B(56.875, 36));
	// Added: 490 / 1799
	add(entities.gardenTree2C(56.90625, 33.166666666666664));
	add(entities.stableGardenPlantRadish3(57.4375, 39.875));
	add(entities.gardenApples1A(62.84375, 33.458333333333336));
	add(entities.gardenApples2B(56.875, 36));
	add(entities.gardenLemons1C(62.78125, 38.166666666666664));
	add(entities.gardenLemons1B(63.90625, 35.875));
	add(entities.gardenOranges2C(56.90625, 33.166666666666664));
	add(entities.gardenFlower2C(56.21875, 37.375));
	add(entities.stableGardenPlantPumpkins2(56.125, 38));
	add(entities.neonStableVOff(65, 33));
	// Added: 500 / 1799
	add(entities.stableWallTopMiddleCenterTop(65.25, 32.166666666666664));
	add(entities.stableWallHalf(66, 36));
	add(entities.stableWallTopSide(64.75, 38));
	add(entities.stableWallHalfLeft1(65, 36));
	add(entities.stableWallTopMiddleSideLeft(64.75, 36));
	add(entities.gardenFlower2C(64.28125, 39.416666666666664));
	add(entities.stableGardenPlantPumpkins2(64.09375, 36.666666666666664));
	add(entities.carrot2b(64.4375, 37.875));
	add(entities.stableWallTopSide(64.75, 34));
	add(entities.stableSchoolSit(66.4375, 34.166666666666664));
	// Added: 510 / 1799
	add(entities.barrel2blue(65.40625, 32.458333333333336));
	add(entities.barrel2blue(65.5625, 33.208333333333336));
	add(entities.barrel1blueTall(65.46875, 32.458333333333336));
	add(setFacingRight(entities.neonStableV(64.75, 38)));
	add(setFacingRight(entities.neonStableV(64.75, 33)));
	add(entities.stableWallHalf(69, 36));
	add(entities.crate1B(71.09375, 34.541666666666664));
	add(entities.crate1B(71.09375, 35.541666666666664));
	add(entities.crate3BSide(71.90625, 34.625));
	add(entities.woodenpallet2(70.4375, 33.625));
	// Added: 520 / 1799
	add(entities.woodenpallet1(70.4375, 35.625));
	add(entities.woodenpallet1(71.6875, 35.625));
	add(entities.woodenpallet2(71.6875, 33.625));
	add(entities.benchtableTable(68.625, 35.458333333333336));
	add(setOverrideZ(entities.drinkWorldWaterBottle(68.063, 35.542), 27));

	add(entities.stableSchoolSit(68.3125, 33));
	add(entities.gardenFlower2C(64.4375, 33));
	add(setFacingRight(entities.stableGardenPlantPumpkins3(64.28125, 39.833333333333336)));
	add(setFacingRight(entities.neonStableVOff(77, 34)));
	add(entities.stableWallHalf(72, 36));
	// Added: 530 / 1799
	add(entities.stableWallHalfSingle(75, 36));
	add(entities.crate3A(75.03125, 35.708333333333336));
	add(entities.gardenPochva3(75.25, 35));
	add(entities.crate1B(72.03125, 35.541666666666664));
	add(entities.wateringcanSmallLeft(72.5625, 34.708333333333336));
	add(entities.stableWallHalfRight1(76, 36));
	add(entities.stableWallTopCorner4(77, 36));
	add(entities.stableWallTopSide(77, 34));
	add(entities.crate1A(76.375, 34.5));
	add(entities.crate1A(76.15625, 35.833333333333336));
	// Added: 540 / 1799
	add(entities.crateCover1(76.15625, 35.833333333333336));
	add(entities.crateCover3(76.375, 34.5));
	add(entities.stableFurnitureCabinetMetalLeft(76.625, 33.541666666666664));
	add(entities.stableWallMiddle2(77, 36));
	add(entities.stableWallNoCover(11, 44));
	add(entities.stableWallTopCorner1(11.75, 43));
	add(entities.stableWallTopCorner4(11.75, 44));
	add(entities.stableWallTopCorner1(11, 44));
	add(entities.stableWallTopSide(11, 47));
	add(entities.neonStableV(11.25, 46));
	// Added: 550 / 1799
	add(entities.stableWallNoCover(12, 43));
	add(entities.stableWallNoCover(13, 43));
	add(entities.stableWallNoCover(15, 42));
	add(entities.stableWallNoCover(14, 42));
	add(entities.stableWallTopCorner1(13.75, 42));
	add(entities.stableWallTopCorner1(15.75, 41));
	add(entities.stableWallTopCorner4(13.75, 43));
	add(entities.stableWallTopCorner4(15.75, 42));
	add(entities.stablePoolWatertile(14, 44));
	add(entities.stablePoolDivingBoard(13.125, 47.625));
	// Added: 560 / 1799
	add(entities.stableDrain2(13.59375, 44.791666666666664));
	add(entities.posterPoolTall(15, 42));
	add(entities.posterholder(15, 42));
	add(entities.stablePoolNotes2(13, 43));
	add(entities.stablePoolNotes1(12, 43));
	add(entities.stablePoolWatertileLeft(15, 44));
	add(entities.stableWallLongNoCover(16, 41));
	add(entities.stableWallLongNoCover(19, 41));
	add(entities.stablePoolWatertile(16, 43));
	add(entities.stablePoolWatertile(17, 43));
	// Added: 570 / 1799
	add(entities.stablePoolWatertile(18, 43));
	add(entities.stablePoolWatertile(19, 43));
	add(entities.stablePoolLadder(17.0625, 43.75));
	add(entities.locker1metalside(16.3125, 41.666666666666664));
	add(entities.locker2metal(16.9375, 41.5));
	add(entities.locker2metal(17.5625, 41.5));
	add(entities.locker1metal(18.8125, 41.5));
	add(entities.locker2metal(19.4375, 41.5));
	add(entities.locker1metal(18.1875, 41.5));
	add(entities.stableDrain1(16.40625, 42.958333333333336));
	// Added: 580 / 1799

	add(entities.neonStableH(17, 41));
	add(entities.stableWallLongNoCover(22, 41));
	add(entities.stablePoolWatertile(20, 43));
	add(entities.stablePoolWatertile(21, 43));
	add(entities.stablePoolWatertile(22, 43));
	add(entities.stablePoolWatertile(23, 43));
	// Added: 590 / 1799
	add(entities.locker1metal(23.5625, 41.5));
	add(entities.clock2(21.46875, 41));
	add(entities.stablePoolHooks(22, 41));
	add(entities.stablePoolHooks(20, 41));
	add(entities.benchMetalLong(21.53125, 41.083));
	add(entities.stablePoolTowel3(21.9375, 41.083));
	add(entities.stablePoolTowel1Tall(20.21875, 41.083));
	add(entities.stablePoolTowel2Tall(22.78125, 41.083));
	add(entities.neonStableH(21, 41));
	add(entities.stableWallNoCover(25, 41));
	// Added: 600 / 1799
	add(entities.stableWallLeftNoCover(27, 42));
	add(entities.stableWallTopCorner2(27, 41));
	add(entities.stableWallTopCorner3(27, 42));
	add(entities.stablePoolWatertile(24, 43));
	add(entities.stablePoolWatertile(25, 43));
	add(entities.stablePoolWatertile(26, 43));
	add(entities.stablePoolLadder(25.125, 43.75));
	add(entities.locker2metal(24.15625, 41.5));
	add(entities.locker1metal(24.78125, 41.5));
	add(entities.locker1metal(26.03125, 41.5));
	// Added: 610 / 1799
	add(entities.locker1metal(25.40625, 41.5));
	add(entities.locker1metalside(26.65625, 41.666666666666664));
	add(entities.stablePoolKrug1(27.71875, 44.125));
	add(entities.stableDrain1(26.625, 42.958333333333336));
	add(entities.stablePoolPuddle2(24.375, 42.833333333333336));
	add(entities.stablePoolWatertileRight(27, 44));
	add(entities.stableWallNoBordersNoCover(26, 41));
	add(entities.neonStableH(25, 41));
	add(entities.stableWallLeftNoCover(29, 43));
	add(entities.stableWallLeftNoCover(31, 44));
	// Added: 620 / 1799
	add(entities.stableWallTopCorner2(29, 42));
	add(entities.stableWallTopCorner2(31, 43));
	add(entities.stableWallTopCorner3(31, 44));
	add(entities.stableWallTopCorner3(29, 43));
	add(entities.stableWallTopCorner2(31.75, 44));
	add(entities.stableWallTopSide(31.75, 47));
	add(entities.stableDrain2(29.4375, 44.791666666666664));
	add(entities.posterPoolTall(28, 42));
	add(entities.posterholder(28, 42));
	add(entities.stablePipes3(29, 43));
	// Added: 630 / 1799
	add(entities.stablePipes4(30, 43));
	add(entities.stablePoolWatertile(28, 44));
	add(entities.stableWallNoBordersNoCover(28, 42));
	add(entities.stableWallNoBordersNoCover(30, 43));
	add(setFacingRight(entities.neonStableV(31.75, 46)));
	add(entities.stableWallTopSide(38, 46));
	add(entities.stableWallTopSide(38, 43));
	add(entities.stableWallTopSide(38, 40));
	add(entities.gardenBush2(38.6875, 42.708333333333336));
	add(entities.gardenBush3(38.875, 40.958333333333336));
	// Added: 640 / 1799
	add(entities.gardenFlower2C(38.46875, 44.25));
	add(entities.gardenFlower1A(38.9375, 46.708333333333336));
	add(entities.gardenFlower1B(39.9375, 45.5));
	add(entities.stableGardenPlantPumpkinsGrown(39.53125, 43.791666666666664));
	add(entities.stableGardenPlantPumpkinsFlower1(38.4375, 46.333333333333336));
	add(entities.stableGardenPlantRadish3(39.03125, 45.458333333333336));
	add(setFacingRight(entities.stableGardenPlantPotatoGrown(39.375, 41.75)));
	add(entities.neonStableV(38.25, 44));
	add(entities.gardenBush1(39.96875, 47.291666666666664));
	add(entities.gardenTree3C(39.0625, 44.916666666666664));
	// Added: 650 / 1799
	add(entities.gardenTree1B(39.09375, 40.333333333333336));
	add(entities.gardenApples3C(39.0625, 44.916666666666664));
	add(entities.gardenLemons1B(39.09375, 40.333333333333336));
	add(entities.stableGardenPlantPumpkins1(39.84375, 40.291666666666664));
	add(setFacingRight(entities.stableGardenPlantRadish2(39.53125, 47.87)));
	add(entities.carrot1b(38.53125, 47.916666666666664));
	add(entities.stableBorderCorner3(40.84375, 47.666666666666664));
	add(entities.stableBorderVertical(40.84375, 46.666666666666664));
	add(entities.stableBorderVertical(40.84375, 45.666666666666664));
	add(entities.stableBorderVertical(40.84375, 44.666666666666664));
	// Added: 660 / 1799
	add(entities.stableBorderVertical(40.84375, 43.666666666666664));
	add(entities.stableBorderVertical(40.84375, 42.666666666666664));
	add(entities.stableBorderVertical(40.84375, 41.666666666666664));
	add(entities.stableBorderVertical(40.84375, 40.666666666666664));
	add(entities.gardenFlower2B(40.34375, 42.458333333333336));
	add(entities.stableGardenPlantPumpkinsFlower2(40.46875, 46));
	add(entities.stableGardenPlantPumpkinsFlower4(40.3125, 41.333333333333336));
	add(entities.stableGardenPlantRadish2(40.40625, 44.416666666666664));
	add(entities.stableBorderCorner3(45, 43.5));
	add(entities.stableBorderVertical(45, 40.5));
	// Added: 670 / 1799
	add(entities.stableBorderVertical(45, 41.5));
	add(entities.stableBorderVertical(45, 42.5));
	add(entities.stableBorderHorizontal(46, 44.375));
	add(entities.stableBorderHorizontal(47, 44.375));
	add(entities.gardenBush1(46.6875, 43.75));
	add(entities.gardenFlower2B(46.75, 41.958333333333336));
	add(entities.gardenFlower2A(46.9375, 40.041666666666664));
	add(entities.gardenFlower2C(46, 43.291666666666664));
	add(entities.stableGardenPlantPotato1(46.1875, 41.25));
	add(entities.stableGardenPlantPumpkinsFlower1(47.28125, 42.083333333333336));
	// Added: 680 / 1799
	add(entities.stableGardenPlantPumpkinsFlower4(45.65625, 44));
	add(entities.stableGardenPlantRadish2(45.4375, 42.208333333333336));
	add(entities.gardenTree3B(40.03125, 46.791666666666664));
	add(entities.gardenTree1A(40.125, 42.791666666666664));
	add(entities.gardenTree2B(47.8125, 40.541666666666664));
	add(entities.gardenTree2C(45.96875, 42.333333333333336));
	add(entities.gardenTree3A(47.78125, 43.916666666666664));
	add(entities.stableGardenPlantPotato1(47.5625, 41.291666666666664));
	add(entities.gardenApples1A(40.125, 42.791666666666664));
	add(entities.gardenApples2B(47.8125, 40.541666666666664));
	// Added: 690 / 1799
	add(entities.gardenOranges3B(40.03125, 46.791666666666664));
	add(entities.gardenOranges3A(47.78125, 43.916666666666664));
	add(entities.gardenOranges2C(45.96875, 42.333333333333336));
	add(entities.stableGardenPlantPumpkins3(45.53125, 40));
	add(entities.stableBorderCorner4(48, 43.5));
	add(entities.stableBorderVertical(48.84375, 40.5));
	add(entities.stableBorderVertical(48.84375, 41.5));
	add(entities.stableBorderVertical(48.84375, 42.5));
	add(entities.gardenFlower1A(48.25, 40.416666666666664));
	add(setFacingRight(entities.stableGardenPlantPotato1(48.40625, 43.125)));
	// Added: 700 / 1799
	add(entities.stableGardenPlantPumpkins2(48.3125, 41.791666666666664));
	add(entities.table1metalDouble(38.156, 107.625));
	add(entities.table1metal(36.813, 107.417));
	add(entities.benchMetal(51.125, 43));
	add(entities.benchMetal(51.8125, 43));
	add(entities.stableBorderCorner3(54, 43.5));
	add(entities.stableBorderVertical(54, 40.5));
	add(entities.stableBorderVertical(54, 41.5));
	add(entities.stableBorderVertical(54, 42.5));
	add(entities.stableBorderHorizontal(55, 44.375));
	add(entities.gardenBush3(54.65625, 43.5));
	add(entities.gardenFlower2A(55.28125, 44.166666666666664));
	// Added: 710 / 1799
	add(entities.stableGardenPlantPotatoGrown(55.75, 43));
	add(entities.stableGardenPlantPumpkins3(55.34375, 40.125));
	add(entities.stableGardenPlantRadish1(54.53125, 42.083333333333336));
	add(entities.gardenFlower2B(48, 44.291666666666664));
	add(entities.gardenTree1B(55.1875, 42.416666666666664));
	add(entities.gardenLemons1B(55.1875, 42.416666666666664));
	add(entities.stableGardenPlantPumpkins1(54.96875, 40.791666666666664));
	add(entities.stableBorderVertical(57.84375, 40.5));
	add(entities.stableBorderVertical(57.84375, 41.5));
	// Added: 720 / 1799
	add(entities.stableBorderVertical(57.84375, 42.5));
	add(entities.stableBorderHorizontal(56, 44.375));
	add(entities.stableBorderCorner4(57, 43.5));
	add(entities.gardenFlower1C(56.90625, 41.875));
	add(entities.gardenFlower1C(56.375, 40.125));
	add(entities.stableGardenPlantPotatoGrown(57.21875, 43.166666666666664));
	add(setFacingRight(entities.stableGardenPlantRadish1(56.125, 44.041666666666664)));
	add(entities.stableGardenPlantRadish3(57.1875, 41.083333333333336));
	add(entities.stableGardenPlantSapling(57.28125, 44.375));
	add(entities.stableBorderCorner4(61.15625, 47.666666666666664));
	// Added: 730 / 1799
	add(entities.stableBorderVertical(62, 46.666666666666664));
	add(entities.stableBorderVertical(62, 45.666666666666664));
	add(entities.stableBorderVertical(62, 44.666666666666664));
	add(entities.stableBorderVertical(62, 43.666666666666664));
	add(entities.stableBorderVertical(62, 42.666666666666664));
	add(entities.stableBorderVertical(62, 41.666666666666664));
	add(entities.stableBorderVertical(62, 40.666666666666664));
	add(entities.gardenBush2(62.78125, 47.666666666666664));
	add(entities.gardenFlower1A(62.5625, 40.583333333333336));
	add(entities.gardenFlower2A(63.4375, 43));
	// Added: 740 / 1799
	add(entities.gardenFlower2C(62.4375, 45.916666666666664));
	add(entities.stableGardenPlantRadish2(62.4375, 46.333333333333336));
	add(entities.stableGardenPlantRadish1(62.375, 41.333333333333336));
	add(entities.stableGardenPlantPumpkinsFlower3(62.59375, 43.208333333333336));
	add(entities.stableGardenPlantPumpkinsFlower2(63.375, 44.041666666666664));
	add(entities.stableGardenPlantPumpkins4(62.78125, 45.166666666666664));
	add(entities.stableGardenPlantPotato1(63.09375, 41.916666666666664));
	add(entities.stableGardenPlantPotatoGrown(63.78125, 47.333333333333336));
	add(entities.carrot4(63.15625, 43.333333333333336));
	add(entities.gardenTree2A(63.875, 40.666666666666664));
	// Added: 750 / 1799
	add(entities.gardenTree2B(62.78125, 42.75));
	add(entities.gardenTree2C(63.84375, 44.791666666666664));
	add(entities.gardenTree3A(62.8125, 47.041666666666664));
	add(entities.gardenTree1A(56.90625, 43.875));
	add(entities.gardenTree1C(56.90625, 40.416666666666664));
	add(entities.gardenApples2B(62.78125, 42.75));
	add(entities.gardenApples1A(56.90625, 43.875));
	add(entities.gardenLemons1C(56.90625, 40.416666666666664));
	add(entities.gardenOranges3A(62.8125, 47.041666666666664));
	add(entities.gardenOranges2C(63.84375, 44.791666666666664));
	// Added: 760 / 1799
	add(entities.gardenLemons2A(63.875, 40.666666666666664));
	add(entities.gardenBush3(56.3125, 41.375));
	add(entities.stableWallTopSide(64.75, 46));
	add(entities.stableWallTopSide(64.75, 44));
	add(entities.gardenBush1(64.21875, 44.625));
	add(entities.gardenFlower1B(64.34375, 45.833333333333336));
	add(entities.stableGardenPlantPumpkinsFlower2(64.28125, 41.541666666666664));
	add(entities.carrot4(64.78125, 40.666666666666664));
	add(entities.stableWallTopSide(64.75, 41));
	add(setFacingRight(entities.neonStableV(64.75, 43.958333333333336)));
	// Added: 770 / 1799
	add(entities.stableWallNoCover(71, 44));
	add(entities.stableWallTopCorner1(71, 44));
	add(entities.stableWallTopSide(71, 47));
	add(entities.stableWallTopCorner1(71.75, 43));
	add(entities.stableWallTopCorner4(71.75, 44));
	add(entities.stableRailingFrontEntranceLeft(71, 45));
	add(entities.stableLabCabinet(71.28125, 46.083333333333336));
	add(entities.neonStableV(71.25, 46));
	// Added: 780 / 1799
	add(entities.stableWallNoCover(74, 42));
	// Added: 790 / 1799
	add(entities.stableWallNoCover(73, 43));
	add(entities.stableWallNoCover(72, 43));
	add(entities.stableWallNoCover(75, 42));
	add(entities.stableWallTopCorner1(73.75, 42));
	add(entities.stableWallTopCorner1(75.75, 41));
	add(entities.stableWallTopCorner4(73.75, 43));
	add(entities.stableWallTopCorner4(75.75, 42));
	add(entities.stableRailingFrontMiddle(72, 45));
	add(entities.stableRailingFrontMiddle(73, 45));
	add(entities.stableRailingFrontMiddle(74, 45));
	// Added: 800 / 1799
	add(entities.stableRailingFrontMiddle(75, 45));
	add(entities.stableLabCabinetHanging(74.125, 42));
	add(entities.stableLabCabinetHanging(72.125, 43));
	add(entities.stableLabCabinet(73.65625, 46.083333333333336));
	add(entities.table1metalstableonly(74.09375, 42.5));
	add(entities.table1metalstableonlyDouble(72.875, 43.5));
	add(entities.stableWallLongNoCover(76, 41));
	add(entities.stableWallLongNoCover(79, 41));
	// Added: 810 / 1799
	add(entities.stableRailingFrontLeft(76, 46));
	add(entities.stableRailingFrontLeft1(79, 47));
	add(entities.stableRailingFrontMiddle(78, 46));
	add(entities.stableRailingFrontMiddle(77, 46));
	add(entities.stableLabShelf(79.78125, 41.125));
	add(entities.stableLabShelf(76.1875, 47.166666666666664));
	add(entities.stableLabShelf(78.09375, 47.166666666666664));
	add(entities.stableLabPotion1Yellow(79.40625, 47.208333333333336));
	add(entities.stableLabShelfStuff(76.46875, 47.208333333333336));
	add(entities.neonStableH(79, 41));
	// Added: 820 / 1799
	add(entities.stableWallLongNoCover(82, 41));
	add(entities.stableRailingFrontRight1(83, 47));
	add(entities.stableRailingFrontLeft2(80, 46));
	add(entities.stableRailingFrontRight2(83, 46));
	add(entities.stableLabTable(83.75, 44.083333333333336));
	add(entities.stableLabShelf(81.5625, 41.125));
	add(entities.stableLabShelf(83.1875, 47.166666666666664));
	add(entities.stableLabPotion2Red(81.6875, 41.125));
	add(entities.stableLabShelfStuff(81.8125, 41.125));
	add(entities.stableStairsVertical3(80.03125, 44.958333333333336));
	// Added: 830 / 1799
	add(entities.neonStableH(83, 41));
	add(entities.stableWallNoCover(85, 41));
	add(entities.stableWallTopCorner2(87, 41));
	add(entities.stableWallTopCorner3(87, 42));
	add(entities.stableRailingFrontRight(86, 46));
	add(entities.stableRailingFrontMiddle(85, 46));
	add(entities.stableRailingFrontMiddle(84, 46));
	add(entities.stableRailingFrontMiddle(87, 45));
	add(entities.stableLabCabinetHanging(87.125, 42));
	add(entities.stableLabShelf(85.09375, 47.166666666666664));
	// Added: 840 / 1799
	add(entities.table1metalDouble(88.1875, 45.791666666666664));
	add(entities.table1metal(87.5625, 46.875));
	add(entities.terminal1diag2(84.28125, 44.916666666666664));
	add(entities.stableLabGoggles(87.25, 46.875));
	add(entities.flowerpot1(87.5625, 45.833333333333336));
	addScreen(setOverrideZ(entities.plateBlue(2718, 1059), -3));
	add(entities.stableWallLeftNoCover(87, 42));
	add(entities.stableWallNoBordersNoCover(86, 41));
	// Added: 850 / 1799
	add(entities.stablePowerArtTable(87.03125, 42.041666666666664));
	add(entities.stableLabWhiteboard(85.21875, 41.208333333333336));
	add(entities.stableWallTopCorner2(89, 42));
	add(entities.stableWallTopCorner2(91, 43));
	add(entities.stableWallTopCorner3(89, 43));
	add(entities.stableWallTopCorner3(91, 44));
	add(entities.stableWallTopCorner2(91.75, 44));
	add(entities.stableWallTopSide(91.75, 47));
	add(entities.stableRailingFrontEntranceRight(91, 45));
	add(entities.stableRailingFrontMiddle(88, 45));
	// Added: 860 / 1799
	add(entities.stableRailingFrontMiddle(90, 45));
	add(entities.stableRailingFrontMiddle(89, 45));
	add(entities.stableLabCabinetHanging(89.125, 43));
	add(entities.table1metalDouble(90.6875, 45.791666666666664));
	add(entities.table1metal(91.25, 46.791666666666664));
	add(entities.terminal1leftTall(90.90625, 47.083333333333336));
	add(entities.terminal1downTall(88.4375, 46.833333333333336));
	add(entities.stableSchoolSit(88.78125, 46.875));
	// Added: 870 / 1799
	add(entities.stableSchoolSit(90.0625, 46.875));

	add(entities.stableLabPencil2(90.0625, 46.5));
	addScreen(setOverrideZ(entities.clipboardWorldLying(2889, 1099), 3));
	addScreen(setOverrideZ(entities.plateBlue(2912, 1100), 5));
	add(entities.stableWallLeftNoCover(89, 43));
	add(entities.stableWallLeftNoCover(91, 44));
	add(entities.stableWallNoBordersNoCover(88, 42));
	add(entities.stableWallNoBordersNoCover(90, 43));
	add(entities.crate1A(90.5, 44.166666666666664));
	// Added: 880 / 1799
	add(entities.cardboardbox(89.4375, 44.125));
	add(entities.toolboxFull(90.625, 44.708333333333336));
	add(entities.stableLabGoggles(89.46875, 44.208333333333336));
	add(setFacingRight(entities.neonStableV(91.75, 46)));
	add(entities.stableWallHalfSideMiddle(11.75, 53));
	add(entities.stableWallTopCorner3(11, 52));
	add(entities.stableWallTopSide(11, 50));
	add(entities.stableWallHalfLeftCorner1(11, 52));
	add(entities.neonStableV(11.25, 50));
	add(entities.stableWallHalfSideMiddle(15.75, 55));
	// Added: 890 / 1799
	add(entities.stableWallHalfSingle(15, 54));
	add(entities.stableWallHalfSingle(14, 54));
	add(entities.stableWallHalfSingle(12, 53));
	add(entities.stableWallHalfSingle(13, 53));
	add(entities.stableWallHalfSideMiddle(13.75, 54));
	add(entities.stablePoolSignWetFloor(13.3125, 49.375));
	add(entities.stablePoolPuddle1(12.75, 48.458333333333336));
	add(entities.stablePoolPuddle2(13.09375, 48.333333333333336));
	add(entities.stableDrain2(13.59375, 49.791666666666664));
	add(entities.stableWallHalfSideCornerLeft(13.75, 53));
	// Added: 900 / 1799
	add(entities.stableWallHalfSideCornerLeft(15.75, 54));
	add(entities.stableWall(18, 55));
	add(entities.stableWall(19, 55));
	add(entities.stableWallHalfSingle(16, 55));
	add(entities.stableWallTopMiddleTop(17.75, 55));
	add(entities.cctv2(18.375, 55));
	add(entities.stableDrain1(16.40625, 52));
	add(entities.stableWallHalfRight2(17, 55));
	add(entities.stablePipes1(18.9375, 55));
	add(entities.neonStableH(19, 55));
	// Added: 910 / 1799
	add(entities.stableWall(23, 55));
	add(entities.medkitWall2(23.5, 55));
	add(entities.neonStableH(23, 55));
	add(entities.stableWallHalfSingle(26, 55));
	add(entities.stableWallHalfSideMiddleLeft(27, 55));
	add(entities.stableWallHalfSingle(27, 54));
	add(entities.stableWallTopMiddleTop(25, 55));
	add(entities.stableDrain1(26.625, 52));
	// Added: 920 / 1799
	add(entities.stableWallHalfSideCornerRight(27, 54));
	add(entities.stableWallHalfLeft2(25, 55));
	add(entities.stableWallNoBorders(24, 55));
	add(entities.stableWallHalfSingle(28, 54));
	add(entities.stableWallHalfSingle(29, 53));
	add(entities.stableWallHalfSingle(30, 53));
	add(entities.stableWallHalfSideMiddleLeft(29, 54));
	add(entities.stableWallHalfSideMiddleLeft(31, 53));
	add(entities.stableWallTopCorner4(31.75, 52));
	add(entities.stableWallTopSide(31.75, 50));
	// Added: 930 / 1799
	add(entities.stableDrain2(29.4375, 49.791666666666664));
	add(entities.stableWallHalfRightCorner1(31, 52));
	add(entities.stableWallHalfSideCornerRight(29, 53));
	add(setFacingRight(entities.neonStableV(31.75, 50)));
	add(entities.gardenBush2(39.40625, 50.333333333333336));
	add(entities.gardenFlower2B(38.6875, 49.916666666666664));
	add(entities.stableWallHalf(39, 51));
	add(entities.elevatorFloor(39.5, 54.75));
	add(entities.stableWallHalfLeft1(38, 51));
	add(entities.stableWallTopCorner3(38, 51));
	// Added: 940 / 1799
	add(entities.stableWallTopSide(38, 49));
	add(entities.carrot2b(39.375, 49.208333333333336));
	add(entities.neonStableV(38.25, 49));
	add(entities.gardenTree3A(39.125, 48.625));
	add(entities.gardenOranges3A(39.125, 48.625));
	add(entities.gardenBush2(43.59375, 49.583333333333336));
	add(entities.gardenBush3(41.5625, 50.416666666666664));
	add(entities.gardenFlower2A(40.15625, 49.833333333333336));
	add(entities.stableWallHalf(42, 51));
	add(entities.stableBorderHorizontal(42.84375, 48.541666666666664));
	// Added: 950 / 1799
	add(entities.stableBorderHorizontal(41.84375, 48.541666666666664));
	add(entities.stableBorderHorizontal(43.84375, 48.541666666666664));
	add(entities.gardenFlower1A(41.75, 49.458333333333336));
	add(entities.stableGardenPlantRadish3(41, 49.875));
	add(setFacingRight(entities.stableGardenPlantRadish2(43.96875, 49.75)));
	add(entities.gardenBush2(46.6875, 50.666666666666664));
	add(entities.gardenFlower1A(47.375, 52.416666666666664));
	add(entities.gardenFlower1A(45.6875, 49.25));
	add(entities.gardenFlower2A(44.96875, 50.125));
	add(entities.stableWallTopCorner2(45.75, 51));
	// Added: 960 / 1799
	add(entities.stableWallTopSide(45.75, 54));
	add(entities.stableWallTopCorner1(47.75, 55));
	add(entities.stableWallHalfRight2(45, 51));
	add(entities.stableBorderHorizontal(47, 48.541666666666664));
	add(entities.stableBorderHorizontal(46, 48.541666666666664));
	add(entities.stableBorderHorizontal(44.84375, 48.541666666666664));
	add(entities.gardenFlower2B(46.5625, 54.375));
	add(entities.stableGardenPlantRadish3(46.40625, 52));
	add(entities.stableGardenPlantRadish1(47, 49.625));
	add(entities.carrot4(47.34375, 53.625));
	// Added: 970 / 1799
	add(entities.carrot2b(46.0625, 50.291666666666664));
	add(entities.gardenBush2(46.5625, 54.5));
	add(entities.gardenPochva2(46.375, 55.291666666666664));
	add(entities.neonStableV(46, 53));
	add(entities.gardenTree1A(46.875, 52.708333333333336));
	add(entities.gardenTree1B(47.78125, 50.541666666666664));
	add(entities.gardenTree1C(46.125, 49.541666666666664));
	add(entities.gardenTree2A(44.40625, 50.25));
	add(entities.gardenTree2B(42.59375, 49.583333333333336));
	add(entities.gardenTree2C(40.6875, 50.25));
	// Added: 980 / 1799
	add(entities.gardenApples2B(42.59375, 49.583333333333336));
	add(entities.gardenApples1A(46.875, 52.708333333333336));
	add(entities.gardenLemons2A(44.40625, 50.25));
	add(entities.gardenLemons1C(46.125, 49.541666666666664));
	add(entities.gardenLemons1B(47.78125, 50.541666666666664));
	add(entities.gardenOranges2C(40.6875, 50.25));
	add(entities.gardenFlower2C(42.8125, 49.958333333333336));
	add(entities.stableGardenPlantSapling(47.40625, 55));
	add(entities.stableWall(49, 54));
	add(entities.stableWall(48, 55));
	// Added: 990 / 1799
	add(entities.stableWallTopCorner1(48.75, 54));
	add(entities.stableWallTopCorner4(48.75, 55));
	add(entities.stableBorderCorner2(48, 48.541666666666664));
	add(entities.stableBorderVertical(48.84375, 50.5));
	add(entities.stableBorderVertical(48.84375, 51.5));
	add(entities.stableBorderVertical(48.84375, 52.5));
	add(entities.stableBorderVertical(48.84375, 49.5));
	add(entities.cctv2(48.375, 55));
	add(entities.medkitWall1(48.5, 55));
	add(entities.stablePipes3(49.0625, 54));
	// Added: 1000 / 1799
	add(entities.stableGardenPlantRadish3(48.15625, 51.625));
	add(setFacingRight(entities.stableGardenPlantPotato1(48.125, 49.666666666666664)));
	add(entities.carrot3(48.15625, 54.291666666666664));
	add(entities.stableWallTopCorner2(55, 55));
	add(entities.gardenFlower1B(54.59375, 50.958333333333336));
	add(entities.gardenFlower2A(55.78125, 51.708333333333336));
	add(entities.cctv1(54.25, 55));
	add(entities.stableWallTopCorner3(54, 55));
	add(entities.stableWallTopCorner2(54, 54));
	add(entities.stableWallNoBorders(53, 54));
	// Added: 1010 / 1799
	add(entities.stableWallLeft2(54, 55));
	add(entities.stableBorderCorner1(54, 48.541666666666664));
	add(entities.stableBorderHorizontal(55, 48.541666666666664));
	add(entities.stableBorderVertical(54, 49.5));
	add(entities.stableBorderVertical(54, 50.5));
	add(entities.stableBorderVertical(54, 51.5));
	add(entities.stableBorderVertical(54, 52.5));
	add(setFacingRight(entities.stableGardenPlantRadish2(54.8125, 49.583333333333336)));
	// Added: 1020 / 1799
	add(entities.stableGardenPlantRadish1(55.40625, 53.375));
	add(setFacingRight(entities.stableGardenPlantPotatoGrown(55.09375, 50.291666666666664)));
	add(entities.carrot4(54.71875, 53.708333333333336));
	add(entities.carrot4(54.875, 51.416666666666664));
	add(entities.trashCan7(55.9375, 54.875));
	add(entities.gardenTree2A(55.1875, 51.208333333333336));
	add(entities.gardenLemons2A(55.1875, 51.208333333333336));
	add(entities.gardenBush1(57.0625, 49.583333333333336));
	add(entities.gardenBush2(59.3125, 50.375));
	add(entities.gardenFlower1B(56.21875, 49.791666666666664));
	// Added: 1030 / 1799
	add(entities.gardenFlower2A(59.5, 49.458333333333336));
	add(entities.stableWallHalf(58, 51));
	add(entities.stableWallTopCorner1(57, 51));
	add(entities.stableWallTopSide(57, 54));
	add(entities.stableWallHalfLeft2(57, 51));
	add(entities.stableBorderHorizontal(59.09375, 48.541666666666664));
	add(entities.stableBorderHorizontal(58.09375, 48.541666666666664));
	add(entities.stableBorderHorizontal(57.09375, 48.541666666666664));
	add(entities.stableBorderHorizontal(56, 48.541666666666664));
	add(entities.gardenFlower1C(56.15625, 54.166666666666664));
	// Added: 1040 / 1799
	add(entities.stableGardenPlantRadish3(56.59375, 52.458333333333336));
	add(entities.stableGardenPlantPumpkins1(58.0625, 49.666666666666664));
	add(entities.carrot2b(56.625, 54.958333333333336));
	add(entities.gardenBush3(56.1875, 55.583333333333336));
	add(setFacingRight(entities.neonStableV(57, 53)));
	add(entities.gardenBush2(63.625, 49.583333333333336));
	add(entities.gardenBush3(61.375, 49.541666666666664));
	add(entities.gardenFlower2A(63.4375, 50.083333333333336));
	add(entities.gardenFlower2B(60.875, 49.958333333333336));
	add(entities.stableWallHalf(61, 51));
	// Added: 1050 / 1799
	add(entities.elevatorFloor(63.5, 54.75));
	add(entities.stableBorderHorizontal(60.09375, 48.541666666666664));
	add(entities.gardenTree3B(63.8125, 48.875));
	add(entities.gardenTree3C(62.0625, 50.25));
	add(entities.gardenTree1A(60.25, 49.458333333333336));
	add(entities.gardenTree1B(58.40625, 50.416666666666664));
	add(entities.gardenTree1C(56.59375, 49.666666666666664));
	add(entities.gardenTree2B(56.0625, 53.25));
	add(entities.gardenFlower1B(63.09375, 48.416666666666664));
	// Added: 1060 / 1799
	add(entities.gardenApples2B(56.0625, 53.25));
	add(entities.gardenApples1A(60.25, 49.458333333333336));
	add(entities.gardenApples3C(62.0625, 50.25));
	add(entities.gardenLemons1C(56.59375, 49.666666666666664));
	add(entities.gardenLemons1B(58.40625, 50.416666666666664));
	add(entities.gardenOranges3B(63.8125, 48.875));
	add(entities.stableWallHalfRight1(64, 51));
	add(entities.stableWallTopSide(64.75, 49));
	add(entities.stableWallTopCorner4(64.75, 51));
	add(entities.carrot2b(64.28125, 49.541666666666664));
	// Added: 1070 / 1799
	add(setFacingRight(entities.neonStableV(64.75, 49)));
	add(entities.stableWallTopCorner3(71, 52));
	add(entities.stableWallTopSide(71, 50));
	add(entities.stableWallHalfSideMiddle(71.75, 53));
	add(entities.stableWallHalfLeftCorner1(71, 52));
	add(entities.neonStableV(71.25, 50));
	add(entities.stableWallHalfSingle(74, 54));
	add(entities.stableWallHalfSingle(73, 53));
	add(entities.stableWallHalfSingle(72, 53));
	add(entities.stableWallHalfSideMiddle(73.75, 54));
	// Added: 1080 / 1799
	add(entities.stableWallHalfSideMiddle(75.75, 55));
	add(entities.stableWallHalfSingle(75, 54));
	add(entities.stableLabTable(72.90625, 49.125));
	add(entities.stableLabPotion4Green(73.125, 49.333333333333336));
	add(entities.stableLabPotionMixing(73.71875, 49.333333333333336));
	addScreen(setOverrideZ(entities.clipboardWorldHanging(2341, 1179), -30));
	add(entities.stableWallHalfSideCornerLeft(73.75, 53));
	add(entities.stableWallHalfSideCornerLeft(75.75, 54));
	add(entities.stableWall(78, 55));
	add(entities.stableWall(79, 55));
	// Added: 1090 / 1799
	add(entities.stableWallHalfSingle(76, 55));
	add(entities.stableWallTopMiddleTop(77.75, 55));
	add(entities.stableLabTable(76.96875, 51.916666666666664));
	add(entities.stableLabTable(76.96875, 49.125));
	add(entities.stableLabPotion2Green(78.03125, 52));
	add(entities.stableLabPotion1Red(77.03125, 51.916666666666664));
	add(entities.stableLabPotion3Yellow(77.375, 52.25));
	add(entities.stableLabGorelka(78.625, 52));
	add(entities.stableLabMicroscope(78.78125, 49.625));
	add(entities.stableLabMicroscope(77.21875, 49.125));
	// Added: 1100 / 1799
	addScreen(setOverrideZ(entities.clipboardWorldLying(2514, 1179), -8));
	add(entities.stableLabPencil(78.625, 49.208333333333336));
	add(entities.medkitWall2(79.5, 55));
	add(entities.stableWallHalfRight2(77, 55));
	add(entities.neonStableH(79, 55));
	add(entities.stableWall(83, 55));
	add(entities.neonStableH(83, 55));
	add(entities.stableWallHalfSingle(87, 54));
	// Added: 1110 / 1799
	add(entities.stableWallHalfSideMiddleLeft(87, 55));
	add(entities.stableWallHalfSingle(86, 55));
	add(entities.stableWallTopMiddleTop(85, 55));
	add(entities.cctv1(84.25, 55));
	add(entities.stableWallHalfSideCornerRight(87, 54));
	add(entities.stableWallHalfLeft2(85, 55));
	add(entities.stableWallNoBorders(84, 55));
	add(entities.stableLabTable2(84.46875, 49.708333333333336));
	add(entities.stableLabMicroscope(84.8125, 49.75));
	add(entities.stableLabGorelka(84.875, 50.541666666666664));
	// Added: 1120 / 1799
	add(entities.stableWallHalfSingle(88, 54));
	add(entities.stableWallHalfSingle(89, 53));
	add(entities.stableWallHalfSingle(90, 53));
	add(entities.stableWallHalfSideMiddleLeft(89, 54));
	add(entities.stableWallHalfSideMiddleLeft(91, 53));
	add(entities.stableWallTopCorner4(91.75, 52));
	add(entities.stableWallTopSide(91.75, 50));
	add(entities.stableWallHalfRightCorner1(91, 52));
	add(entities.stableWallHalfSideCornerRight(89, 53));
	add(setFacingRight(entities.neonStableV(91.75, 50)));
	// Added: 1130 / 1799
	add(entities.stableWallHalfSingle(19, 63));
	add(entities.stableWallTopCorner3(17.75, 63));
	add(entities.stableWallTopSide(17.75, 61));
	add(entities.stableWallTopSide(17.75, 58));
	add(entities.stableWallMiddle(17.75, 63));
	add(entities.stableWallHalfLeft1(18, 63));
	add(entities.neonStableV(18, 60));
	add(entities.stableWallHalf(23, 63));
	add(entities.stableWallHalf(20, 63));
	// Added: 1140 / 1799
	add(entities.stableWallHalf(26, 63));
	add(entities.stableWallLongNoCover(27, 58));
	add(entities.stableWallNoCover(26, 58));
	add(entities.stableWallLeftNoCover(25, 58));
	add(entities.stableWallTopCorner3(25, 58));
	add(entities.stableWallTopSideShort(25, 56));
	add(entities.cctv2(25.375, 58));
	add(entities.ventFanOff(26.5, 58));
	add(entities.stableWallLongNoCover(30, 58));
	add(entities.stableWallHalf(29, 63));
	// Added: 1150 / 1799
	add(entities.benchMetal2(28.4375, 58));
	add(entities.posterholder(31.5, 58));
	add(entities.posterPinkieTall(31.5, 58));
	add(entities.stablePipes2(29.65625, 58));
	add(entities.neonStableH(28, 58));
	add(entities.stableWallHalf(32, 63));
	add(entities.stableWallLongNoCover(33, 58));
	add(entities.stableWallHalfSingle(35, 63));
	add(entities.benchMetal2(34.4375, 58));
	add(entities.stableWallTopCorner4(35.75, 58));
	// Added: 1160 / 1799
	add(entities.stableWallTopCorner1(35.75, 57));
	add(entities.neonStableH(34, 58));
	add(entities.elevatorTop(39.5, 56.75));
	add(entities.stableWallHalf(37, 62));
	add(entities.stableWallNoCover(36, 57));
	add(entities.stableWallNoCover(37, 57));
	add(entities.stableWallHalfSingle(36, 62));
	add(entities.elevatorlamp(39.5, 57));
	add(entities.cctv2(36.375, 57));
	add(entities.ventFanOn(37.5, 57));
	// Added: 1170 / 1799
	add(entities.stableWallHalfSideMiddleLeft(36, 63));
	add(entities.stableWallHalfSideCornerRight(36, 62));
	add(entities.stableWallNoCover(41, 57));
	add(entities.stableWallNoCover(42, 57));
	add(entities.stableWallLongNoCover(43, 56));
	add(entities.stableWallTopCorner4(42.75, 57));
	add(entities.stableWallTopCorner1(42.75, 56));
	add(entities.stableWallHalf(40, 62));
	add(entities.stableWallHalfSideMiddleLeft(43, 62));
	// Added: 1180 / 1799
	add(entities.stableWallHalfSingle(43, 61));
	add(entities.cctv2(43.375, 56));
	add(entities.posterSafeTall(42, 57));
	add(entities.posterholderSafe(42, 57));
	add(entities.stableWallHalfSideCornerRight(43, 61));
	add(entities.intercom(43.5, 56));
	add(entities.stableWall(46, 56));
	add(entities.stableWallHalfRight1(47, 61));
	add(entities.stableWallTopMiddleBottom(45.75, 56));
	add(entities.stableWallHalf(44, 61));
	// Added: 1190 / 1799
	add(entities.ventFanOn(44.5, 56));
	add(entities.benchMetal2(46.4375, 56));
	add(entities.stableWallTopCorner4(47.75, 56));
	add(entities.stableWall(47, 56));
	add(entities.neonStableH(46, 56));
	add(entities.stableWallTopCorner2(48, 61));
	add(entities.stableWall(48, 62));
	add(entities.stableWallTopCorner3(48, 62));
	add(entities.stableWall(49, 63));
	add(entities.stableWallTopMiddleSideLeft(48.75, 63));
	// Added: 1200 / 1799
	add(entities.stableWallTopCorner2(48.75, 62));

	add(entities.stableWallHalfLeft1(55, 61));
	add(entities.stableWallTopCorner3(55, 56));
	add(entities.stableWall(54, 62));
	add(entities.stableWallTopCorner1(54.75, 61));
	add(entities.stableWallTopCorner4(54.75, 62));
	add(entities.stableWallTopMiddleSideRight(54, 63));
	add(entities.stableWallTopCorner1(54, 62));
	add(entities.stableWallLeft(55, 56));
	// Added: 1210 / 1799
	add(entities.stableWallNoBorders(53, 63));
	add(entities.stablePipes2(53, 63));
	add(entities.stableWallHalfSingle(56, 61));
	add(entities.stableWallHalf(57, 61));
	add(entities.stableWallTopMiddleBottom(57, 56));
	add(entities.cctv1(59.25, 56));
	add(entities.ventFanOn(58.5, 56));
	add(entities.benchMetal2(56.4375, 56));
	add(entities.stableWallHalfSideMiddle(59.75, 62));
	add(entities.stableWallHalfSideCornerLeft(59.75, 61));
	// Added: 1220 / 1799
	add(entities.stableWallNoBordersNoCover(59, 56));
	add(entities.stablePipes4(57.34375, 56));
	add(entities.stableWall(56, 56));
	add(entities.stableWallNoCover(57, 56));
	add(entities.stableWallNoCover(58, 56));
	add(entities.neonStableH(56, 56));
	add(entities.elevatorTop(63.5, 56.75));
	add(entities.stableWallNoCover(61, 57));
	add(entities.stableWallHalf(63, 62));
	add(entities.stableWallHalf(60, 62));
	// Added: 1230 / 1799
	add(entities.elevatorlamp(63.5, 57));
	add(entities.posterholderSafe(61, 57));
	add(entities.posterSafeTall(61, 57));
	add(entities.stableWallTopCorner2(60, 56));
	add(entities.stableWallTopCorner3(60, 57));
	add(entities.stableWallLeftNoCover(60, 57));
	add(entities.stableWallNoCover(65, 57));
	add(entities.stableWallTopCorner2(67, 57));
	add(entities.stableWallTopCorner3(67, 58));
	add(entities.stableWallHalfSingle(67, 63));
	// Added: 1240 / 1799
	add(entities.stableWallHalfSideMiddle(66.75, 63));
	add(entities.stableWallHalfSingle(66, 62));
	add(entities.cctv1(66.25, 57));
	add(entities.ventFanOff(65.5, 57));
	add(entities.stableWallHalfSideCornerLeft(66.75, 62));
	add(entities.stableWallLeftNoCover(67, 58));
	add(entities.stableWallNoBordersNoCover(66, 57));

	add(entities.stableWallLongNoCover(71, 58));
	// Added: 1250 / 1799
	add(entities.stableWallHalf(71, 63));
	add(entities.stableWallHalf(68, 63));
	add(entities.benchMetal2(68.4375, 58));
	add(entities.posterholder(71.5, 58));
	add(entities.posterHangTall(71.5, 58));
	add(entities.stableWallLongNoCover(68, 58));

	add(entities.neonStableH(68, 58));
	// Added: 1260 / 1799
	add(entities.stableWallLongNoCover(74, 58));
	add(entities.stableWallHalf(74, 63));
	add(entities.benchMetal2(74.4375, 58));
	add(entities.neonStableH(74, 58));
	add(entities.stableWallHalf(77, 63));
	add(entities.stableWallNoCover(77, 58));
	add(entities.stableWallTopCorner4(77.75, 58));
	add(entities.stableWallTopSideShort(77.75, 56));
	add(entities.cctv1(77.25, 58));
	add(entities.ventFanOn(76.5, 58));
	// Added: 1270 / 1799
	add(entities.stablePipes5(75, 58));
	add(entities.stableWallHalf(80, 63));
	add(entities.stableWallHalfSingle(83, 63));
	add(entities.stableWallTopSide(85, 61));
	add(entities.stableWallTopSide(85, 58));
	add(entities.stableWallTopCorner4(85, 63));
	add(entities.stableWallHalfRight1(84, 63));
	add(entities.stableWallMiddle2(85, 63));
	add(setFacingRight(entities.neonStableV(85, 60)));
	// Added: 1280 / 1799
	add(entities.stableWallLongNoCover(37, 66));
	add(entities.stableWallTopSide(37, 69));
	add(entities.stableWallTopCorner1(37, 66));
	add(entities.stablePowerPipe(37.125, 66));
	add(entities.stableRailingLeft(37, 71));
	add(entities.stableRailingBackMiddle(37.84375, 71));
	add(entities.stableRailingBackRight3(38.78125, 71));
	add(entities.stablePowerTerminal(38.46875, 71.75));
	add(entities.stablePowerTerminalScan(38.46875, 71.75));
	add(entities.stablePowerTerminalPixels(38.46875, 71.75));
	// Added: 1290 / 1799
	add(entities.neonStableV(37.25, 70));
	add(entities.stableWallLeftNoCover(43, 67));
	add(entities.stableWallTopCorner2(43, 66));
	add(entities.stableWallTopCorner3(43, 67));
	add(entities.stableWallNoBordersNoCover(42, 66));
	add(entities.stableWallNoCover(40, 66));
	add(entities.stableWallNoCover(41, 66));
	add(entities.stablePowerGeneratorMonitorB(40.78125, 68.29166666666667));
	add(entities.stablePowerGeneratorMonitorScan(40.78125, 68.29166666666667));
	add(entities.stableStairsL(41.5, 68.95833333333333));
	add(setFacingRight(entities.stableStairsL(61.5, 68.95833333333333)));
	// Added: 1300 / 1799
	add(entities.stableRailingVertical(43.0625, 67));
	add(entities.neonStableH(41, 66));
	add(entities.stableWallLongNoCover(46, 67));
	add(entities.stableWallNoCover(44, 67));
	add(entities.stableWallNoCover(45, 67));
	// Added: 1310 / 1799
	//add(entities.stablePowerGenerator1(46.6875, 68.5));
	//add(entities.stablePowerTerminalPipes(44.5625, 68.04166666666667));
	//add(entities.stablePowerGeneratorGlass(45.5625, 68.5));
	//add(entities.stablePowerGeneratorGem(45.5625, 68.5));
	//add(entities.stablePowerGeneratorGlass(46.25, 68.5));
	//add(entities.stablePowerGeneratorGem(46.25, 68.5));
	add(entities.terminal2Green(44.09375, 67));
	add(entities.stablePowerGenerator2b(45.21875, 69.125));

	add(entities.stablePipesVentilationCorner1(16.68750, 41));
	add(setFacingRight(entities.stablePipesVentilationCorner1(19.3125, 41)));
	add(entities.stablePipesVentilation(17.53125, 41));
	add(entities.stablePipesHorizontal(18.56250, 41));
	add(entities.stablePipesVentilationCorner1(67.68750, 58.000));
	add(setFacingRight(entities.stablePipesVentilationCorner1(70.31250, 58.000)));
	add(entities.stablePipesVentilation(69.46875, 58.000));
	add(entities.stablePipesHorizontal(68.56250, 58));
	add(setFacingRight(entities.stablePipesVentilationCorner1(49.375, 63)));
	add(setFacingRight(entities.stablePipesVentilationCorner1(46.34375, 67.125)));
	add(entities.stablePipesHorizontal(44.59375, 67.125));
	add(entities.stablePipesVentilation(43.56250, 67.125));
	add(entities.stablePipesVentilation(45.50000, 67.125));
	add(entities.collider3x1nofly(45.25, 66.875));
	add(entities.stablePipesVentilationCorner1(62.43750, 66.000));
	add(entities.stablePipesVentilation(64.21875, 66.000));
	add(entities.stablePipesHorizontal(63.31250, 66.000));
	add(entities.stablePipesVentilationZig(65.21875, 66.000));
	add(entities.stablePipesVentilationCorner1(46.65625, 81.000));
	add(setFacingRight(entities.stablePipesVentilationCorner1(47.34375, 81.000)));


	add(entities.stablePipes3(43.46875, 67));
	add(entities.stablePipes2(47.25, 67));
	add(entities.stableWallTopCorner4(48.75, 67));
	add(entities.stableWallTopSide(48.75, 65));
	add(entities.stableWallTopMiddleSideRight(48.75, 67));
	// Added: 1320 / 1799
	add(entities.stableWallTopSide(48.75, 70));
	add(entities.neonStableV(49, 65));
	add(setFacingRight(entities.neonStableV(48.75, 70)));
	add(entities.stableWallTopSide(54, 65));
	add(entities.stableWallTopCorner3(54, 67));
	add(entities.stableWallTopMiddleSideLeft(54, 67));
	add(entities.stableWallTopSide(54, 70));
	add(entities.stableWallLeftNoCover(54, 67));
	add(entities.stableWallLongNoCover(55, 67));
	// Added: 1330 / 1799
	add(entities.table1metal(54.71875, 68.08333333333333));
	add(entities.table1metal(54.71875, 67.08333333333333));
	add(entities.terminal1rightTall(54.34375, 68.75));
	add(entities.posterWoodenboardTallSecurityNoCover(54.9375, 67));
	add(entities.stableSchoolSit(55.9375, 67.16666666666667));
	add(setFacingRight(entities.neonStableV(54, 65)));
	add(entities.neonStableV(54.25, 70));
	add(entities.stableWallTopCorner4(59.75, 67));
	add(entities.stableWallNoCover(58, 67));
	add(entities.stableWallNoCover(59, 67));
	// Added: 1340 / 1799
	add(entities.stableWallTopCorner1(59.75, 66));
	add(entities.stableRailingVertical(59.65625, 67.04166666666667));
	add(entities.erTech3(59.25, 68.83333333333333));
	add(entities.posterHardworkTall(56.96875, 67));
	add(entities.posterholderwork(56.96875, 67));
	add(entities.stableWallLongNoCover(63, 66));
	add(entities.stableWallLongNoCover(60, 66));
	add(entities.stableRailingBackLeft3(63.1875, 71));
	add(entities.stableRailingBackLeftRight1(63.71875, 71));
	// Added: 1350 / 1799
	add(entities.stablePowerPasteIns(61.5625, 67.41666666666667));

	add(setFacingRight(entities.stablePowerMainframe2(63.96875, 71.79166666666667)));
	add(entities.stablePowerMainframe2Red(63.96875, 71.79166666666667));
	add(entities.neonStableH(61, 66));
	add(entities.stableWallTopCorner2(65.75, 66));
	add(entities.stableWallTopSideShort(65.75, 67));
	add(entities.stableWallTopSide(65.75, 70));
	// Added: 1360 / 1799
	add(entities.stableRailingRight(65, 71));
	add(entities.stableRailingBackMiddle(64.3125, 71));
	add(entities.stablePowerPasteIns(64.40625, 67.41666666666667));
	add(entities.stablePowerMainframe2(65.34375, 71.79166666666667));
	add(entities.stablePowerMainframe2(64.65625, 71.79166666666667));
	add(entities.stablePowerMainframe2Red(64.65625, 71.79166666666667));
	add(entities.stablePowerMainframe2Red(65.34375, 71.79166666666667));
	add(setFacingRight(entities.neonStableV(65.75, 70)));
	add(entities.stableWallTopSide(37, 72));
	// Added: 1370 / 1799
	add(entities.stableWallHalf(39, 77));
	add(entities.stableWallTopCorner3(37, 77));
	add(entities.stableWindowLeft(38, 74));
	add(entities.stableWindow1(39, 74));
	add(entities.stableWallHalfSingle(38, 77));
	add(entities.stableWallHalfLeft1(37, 77));
	add(entities.stableWall(37, 74));
	add(entities.stableWallTopMiddleSideLeft(37, 74));
	add(entities.stableWallTopSideShort(37, 75));
	add(entities.neonStableH(39, 74));
	// Added: 1380 / 1799
	add(entities.stableWallHalf(42, 77));
	add(entities.stableWindow1(40, 74));
	add(entities.stableWindow1(41, 74));
	add(entities.stableWindow1(42, 74));
	add(entities.benchMetalLong(41, 74));
	add(entities.neonStableH(42, 74));
	add(entities.stableWallHalf(45, 77));
	add(entities.stableWindowRight(43, 74));
	add(entities.stableWall(47, 74));
	add(entities.stableWallTopSide(48.75, 79));
	// Added: 1390 / 1799
	add(entities.stableWallTopCorner2(48.75, 77));
	add(entities.stableWall(48, 74));
	add(entities.stableWallTopCorner4(48.75, 74));
	add(entities.stableWallTopSideShortDouble(48.75, 72));
	add(entities.cctvMoving(48.25, 74));
	add(entities.stableWallHalfRight2(48, 77));
	add(entities.stableWallMiddleBehind(48.75, 74));
	add(entities.neonStableV(49, 79));
	add(entities.neonStableV(49, 72.5));
	add(entities.stableWallTopSide(54, 79));
	// Added: 1400 / 1799
	add(entities.stableWallHalf(55, 77));
	add(entities.stableWallTopCorner1(54, 77));
	add(entities.stableWallTopCorner3(54, 74));
	add(entities.stableWallTopSideShortDouble(54, 72));
	add(entities.stableWallLeft(54, 74));
	add(entities.stableWall(55, 74));
	add(entities.cctvMoving(54.25, 74));
	add(entities.stableWallHalfLeft2(54, 77));
	add(entities.stableWallMiddleBehind(54, 74));
	add(setFacingRight(entities.neonStableV(54, 79)));
	// Added: 1410 / 1799
	add(setFacingRight(entities.neonStableV(54, 72.5)));
	add(entities.stableWallHalf(58, 77));
	add(entities.stableWindowLeft(59, 74));
	add(entities.stableWindow1(60, 74));
	add(entities.stableWindow2(61, 74));
	add(entities.stableWindow1(62, 74));
	add(entities.stableWindow1(63, 74));
	add(entities.stableWallHalf(61, 77));
	// Added: 1420 / 1799
	add(entities.benchMetalLong(62, 74));
	add(entities.neonStableH(60, 74));
	add(entities.neonStableH(63, 74));
	add(entities.stableWallTopCorner4(65.75, 77));
	add(entities.stableWindowRight(64, 74));
	add(entities.stableWallTopMiddleSideRight(65.75, 74));
	add(entities.stableWallTopSideShortDouble(65.75, 72));
	add(entities.stableWallTopSideShort(65.75, 75));
	add(entities.stableWallHalfSingle(64, 77));
	add(entities.stableWallHalfRight1(65, 77));
	// Added: 1430 / 1799
	add(entities.stableWall(65, 74));
	add(entities.stableWallTopCorner1(38.75, 83));
	add(entities.stableWallTopMiddleSideLeft(38.75, 87));
	add(entities.stableWallLongNoCover(39, 83));
	add(entities.stableWallTopSide(38.75, 85));
	add(entities.ventFanOn(39.5, 83));
	add(entities.stableWall(39, 87));
	add(entities.locker1metalside(39.28125, 84.04166666666667));
	add(entities.locker1metalside(39.28125, 84.91666666666667));
	add(entities.stableWallTopCorner1(41.75, 82));
	// Added: 1440 / 1799
	add(entities.stableWallTopCorner4(41.75, 83));
	add(entities.stableWallLongNoCover(42, 82));
	add(entities.pipe(40.46875, 83));
	add(entities.stableWallLong(43, 87));
	add(entities.stableDecontaminationSuitsHelmets(42.5, 82.75));
	add(entities.stableDecontaminationSuitsHelmets(43.46875, 82.75));
	add(entities.cctv2(42.34375, 82));
	add(entities.neonStableH(43, 82));
	add(entities.stableWallLong(47, 87));
	add(entities.stableWallTopCorner4(44.75, 82));
	// Added: 1450 / 1799
	add(entities.stableWallLongNoCover(45, 81));
	add(entities.stableWallTopCorner1(44.75, 81));
	add(entities.stableWallTopMiddleTop(44, 87));
	add(entities.stableWall(46, 87));
	add(entities.stableFurnitureCabinetMetal2(45.1875, 87.70833333333333));
	add(entities.stableDecontaminationSuits(46.03125, 81.625));
	add(entities.ventFanOn(45.5, 81));
	add(entities.stableDecontaminationSuitsHelmets(44.4375, 82.75));
	add(entities.stableFurnitureCabinetMetal1(47, 87.70833333333333));
	add(entities.stableWall(49, 81));
	add(entities.stableWallNoCover(48, 81));
	add(entities.stableWallTopMiddleBottom(48.75, 81));
	add(entities.stableWallTopSideShort(48.75, 80));
	add(entities.trashbin2b(48.34375, 87.54166666666667)).interact = (_, { pony }) => unholdItem(pony);
	add(entities.ventFanOff(48.5, 81));
	add(entities.stableDecontaminationSuits(48.3125, 81.625));
	add(entities.cctvMoving(49.25, 87));
	add(entities.medkitWall1(49.5, 87));
	// Added: 1470 / 1799
	add(entities.neonStableH(49, 81));
	add(entities.stableWallLong(53, 87));
	add(entities.stableWall(53, 81));
	add(entities.stableWallTopMiddleBottom(54, 81));
	add(entities.stableWallTopSideShort(54, 80));
	add(entities.stableWallNoCover(54, 81));
	add(entities.ventFanOn(54.5, 81));
	add(entities.stableWallNoCover(55, 81));
	add(entities.stableDecontaminationSuitsOpen(54.375, 81.66666666666667));
	// Added: 1480 / 1799
	add(entities.posterholder(54, 87));
	add(entities.posterHangTall(54, 87));
	add(entities.neonStableH(53, 81));
	add(entities.stableWallTopCorner3(58, 82));
	add(entities.stableWallTopCorner2(58, 81));
	add(entities.stableWallTopMiddleTop(58.75, 87));
	add(entities.stableWall(56, 87));
	// Added: 1490 / 1799
	add(entities.stableWallLeftNoCover(58, 82));
	add(entities.stableWallNoCover(56, 81));
	add(entities.stableWallNoCover(59, 82));
	add(entities.stableWallNoBordersNoCover(57, 81));
	add(entities.stableDecontaminationSuitsHelmets(59.53125, 82.75));
	add(entities.stableDecontaminationSuits(56.65625, 81.66666666666667));
	add(entities.ventFanOn(57.5, 81));
	add(entities.stableWallLong(57, 87));
	add(entities.stableDecontaminationSuitsHelmets(58.5625, 82.75));
	// Added: 1500 / 1799
	add(entities.neonStableH(59, 82));
	add(entities.stableWallTopCorner2(61, 82));
	add(entities.stableWallTopCorner3(61, 83));
	add(entities.ventFanOn(63.5, 83));
	add(entities.pipe(62.46875, 83));
	add(entities.stableWallLeftNoCover(61, 83));
	add(entities.stableWallNoCover(62, 83));
	add(entities.stableWallNoCover(63, 83));
	add(entities.stableWallNoBordersNoCover(60, 82));
	add(entities.stableDecontaminationSuitsHelmets(60.5, 82.75));
	// Added: 1510 / 1799
	add(entities.stableWall(63, 87));
	add(entities.locker1metalside(63.65625, 86.66666666666667));
	add(entities.locker1metalside(63.65625, 85.79166666666667));
	add(entities.locker1metalside(63.65625, 84.91666666666667));
	add(entities.locker1metalside(63.65625, 84.04166666666667));
	add(entities.cctv1(60.25, 82));
	add(entities.intercom(61.5, 83));
	add(entities.stableWallTopCorner2(64, 83));
	add(entities.stableWallTopMiddleSideRight(64, 87));
	add(entities.stableWallTopSide(64, 85));
	// Added: 1520 / 1799
	add(entities.stableWallTopSide(38.75, 95));
	add(entities.stableWallTopSide(38.75, 90));
	add(entities.stableWallTopSide(38.75, 92.875));
	add(entities.neonStableV(39, 92));
	add(setFacingRight(entities.neonStableV(44, 92)));
	add(entities.trashbin1(44.65625, 88.75));
	add(entities.stableWindowLeft(46, 95));
	add(entities.posterholderwork(45.5, 95));
	add(entities.stableWallTopSide(44, 90));
	add(entities.stableWallTopSide(44, 93));
	// Added: 1530 / 1799
	add(entities.stableWindow1(47, 95));
	add(entities.stableWall(45, 95));
	add(entities.stableWall(44, 95));
	add(entities.stableWallTopMiddleSideLeft(44, 95));
	add(setFacingRight(entities.stablePowerArtTableSide(54.875, 69.45833333333333)));
	add(setFacingRight(entities.stablePowerArtTableSide(44.875, 89.29166666666667)));
	add(entities.table1metal(44.75, 91.875));
	add(entities.table1metal(44.75, 92.875));
	add(entities.table1metal(44.75, 93.875));
	add(entities.table1metal(45.625, 93.875));
	add(entities.table1metal(44.75, 90.875));
	// Added: 1540 / 1799
	add(entities.stableSchoolSit(45.96875, 92.375));
	add(entities.posterHardworkTall(45.5, 95));
	add(entities.neonStableH(47, 95));
	add(entities.neonStableV(44.25, 91));
	add(entities.table1metal(50.1875, 88.91666666666667));
	add(entities.table1metal(51.0625, 89.91666666666667));
	add(entities.stableSchoolSit(51.53125, 89.33333333333333));
	add(entities.stableSchoolSit(49.5625, 92.70833333333333));
	add(entities.stableSchoolSit(50.8125, 92.70833333333333));
	add(entities.terminal1diag2(51.0625, 90.79166666666667));
	// Added: 1550 / 1799
	add(entities.stableWindow1(48, 95));
	add(entities.stableWindow1(50, 95));
	add(entities.stableWindow1(51, 95));
	add(entities.stableWindow2(49, 95));
	add(entities.erTech5(48.90625, 94.58333333333333));
	add(entities.table1metal(50.1875, 89.91666666666667));
	add(entities.table1metal(51.9375, 89.91666666666667));
	add(entities.erTech5(51.5, 94.58333333333333));
	add(entities.stableSchoolSit(48.1875, 92.70833333333333));
	addScreen(entities.clipboardWorldLying(1606, 2134));
	// Added: 1560 / 1799
	add(entities.stableLabPencil2(50.28125, 89.70833333333333));
	add(entities.flowerpot1(50.1875, 90.04166666666667));
	add(entities.neonStableH(50, 95));
	add(entities.stableSchoolSit(52.25, 92.70833333333333));
	add(entities.stableSchoolSit(53.40625, 92.70833333333333));
	add(entities.stableWindow1(53, 95));
	add(entities.stableWindow1(54, 95));
	add(entities.stableWindow2(52, 95));
	add(entities.erTech5(54.09375, 94.58333333333333));
	add(entities.stableWindow1(55, 95));
	// Added: 1570 / 1799
	add(entities.table1metal(52.8125, 89.91666666666667));
	add(entities.table1metal(52.8125, 88.91666666666667));

	add(entities.stablePowerMainframe2(55.53125, 87.66666666666667));
	add(entities.stablePowerMainframe2(56.21875, 87.66666666666667));
	add(entities.stablePowerMainframe2(56.90625, 87.66666666666667));
	add(entities.stablePowerMainframe2(57.59375, 87.66666666666667));
	add(entities.stablePowerMainframe2(58.28125, 87.66666666666667));
	add(entities.stablePowerMainframe2Red(55.53125, 87.66666666666667));
	add(entities.stablePowerMainframe2Red2(56.21875, 87.66666666666667));
	add(entities.stablePowerMainframe2Red2(56.90625, 87.66666666666667));
	add(entities.stablePowerMainframe2Red(57.59375, 87.66666666666667));
	add(entities.stablePowerMainframe2Red2(58.28125, 87.66666666666667));
	add(entities.stablePowerMainframe2(55.53125, 89.83333333333333));
	add(entities.stablePowerMainframe2(56.21875, 89.83333333333333));
	add(entities.stablePowerMainframe2(56.90625, 89.83333333333333));
	add(entities.stablePowerMainframe2(57.59375, 89.83333333333333));
	add(entities.stablePowerMainframe2(58.28125, 89.83333333333333));
	add(entities.stablePowerMainframe2Red2(55.53125, 89.83333333333333));
	add(entities.stablePowerMainframe2Red(56.21875, 89.83333333333333));
	add(entities.stablePowerMainframe2Red2(56.90625, 89.83333333333333));
	add(entities.stablePowerMainframe2Red(57.59375, 89.83333333333333));
	add(entities.stablePowerMainframe2Red(58.28125, 89.83333333333333));
	add(entities.stablePowerMainframe2(35.3125, 100.70833333333333));
	add(entities.stablePowerMainframe2(34.625, 100.70833333333333));
	add(entities.stablePowerMainframe2(36, 100.70833333333333));
	add(entities.stablePowerMainframe2(36.6875, 100.70833333333333));
	add(entities.stablePowerMainframe2Red(35.3125, 100.70833333333333));
	add(entities.stablePowerMainframe2Red(34.625, 100.70833333333333));
	add(entities.stablePowerMainframe2Red2(36, 100.70833333333333));
	add(entities.stablePowerMainframe2Red(36.6875, 100.70833333333333));
	add(entities.stablePowerMainframe2(35.3125, 104.375));
	add(entities.stablePowerMainframe2(34.625, 104.375));
	add(entities.stablePowerMainframe2(36, 104.375));
	add(entities.stablePowerMainframe2(36.6875, 104.375));
	add(entities.stablePowerMainframe2Red2(35.3125, 104.375));
	add(entities.stablePowerMainframe2Red(34.625, 104.375));
	add(entities.stablePowerMainframe2Red2(36, 104.375));
	add(entities.stablePowerMainframe2Red(36.6875, 104.375));

	add(entities.stableSchoolSit(54.8125, 92.70833333333333));
	add(entities.neonStableH(52, 95));
	add(entities.neonStableH(55, 95));
	add(entities.erTech3(58.34375, 92.04166666666667));
	// Added: 1580 / 1799
	add(entities.stableWallTopSide(58.75, 90));
	add(entities.stableWallTopSide(58.75, 93));
	add(entities.stableWall(57, 95));
	add(entities.stableWindowRight(56, 95));
	add(entities.erTech3(58.34375, 94.41666666666667));
	add(entities.posterholderwork(57.5, 95));
	add(entities.posterHardworkTall(57.5, 95));
	add(entities.stableWall(58, 95));
	add(entities.stableWallTopMiddleSideRight(58.75, 95));
	// Added: 1590 / 1799
	add(entities.stableSchoolSit(57.15625, 90.66666666666667));
	add(entities.stableSchoolSit(57.03125, 93.16666666666667));
	add(entities.neonStableV(59, 92));
	add(setFacingRight(entities.neonStableV(58.75, 91)));
	add(setFacingRight(entities.neonStableV(64, 92)));
	add(entities.stableWallTopSide(64, 89.125));
	add(entities.stableWallTopSide(64, 93));
	// Added: 1600 / 1799
	add(entities.stableWallTopSide(64, 91));
	add(entities.stableWallTopSide(34, 103));
	add(entities.stableWallTopCorner1(34, 100));
	add(entities.stableWallNoCover(35, 100));
	add(entities.stableWallNoCover(34, 100));
	add(entities.stableWallLongNoCover(36, 100));
	add(entities.stableWallTopMiddleSideLeft(38.75, 98));
	add(entities.stableWallTopCorner4(38.75, 100));
	// Added: 1610 / 1799
	add(entities.stableWallTopSide(38.75, 96));
	add(entities.stableWall(39, 98));
	add(entities.cctv2(39.375, 98));
	add(entities.stablePipes5(38, 100));
	add(entities.stablePowerArtTable(37.09375, 103.16666666666667));
	add(entities.intercom(37.5, 100));
	// Added: 1620 / 1799
	add(entities.neonStableV(39, 99));
	add(entities.neonStableH(36, 100));
	add(entities.collider4x1(46, 100));
	add(entities.stableRailingSideLeft(43, 102));
	add(entities.stableRailingSideLeft(43, 103));
	add(entities.stableRailingFrontMechanicusLeft(42.9375, 101));
	add(entities.stableWall(43, 98));
	add(entities.stablePipes2(43.03125, 98));
	add(entities.stableRailingFrontMiddle(47, 101));
	add(entities.stableRailingFrontMechanicusRight2(45.90625, 101));
	// Added: 1630 / 1799
	add(entities.stableStairsVertical1(44, 100));
	add(entities.stableRailingFrontLeft4(44, 99.75));
	add(entities.stableRailingFrontRight4(46, 99.75));
	add(entities.erTech6(44.3125, 97));
	add(entities.stableWallMiddle2(44, 98));
	add(entities.stableWallTopCorner4(44, 98));
	add(entities.stableWallTopSideShort(44, 96));
	add(entities.neonStableV(44.25, 97));
	add(entities.collider4x1(50, 100));
	add(entities.stableRailingFrontMiddle(50, 101));
	// Added: 1640 / 1799
	add(entities.stableRailingFrontMiddle(51, 101));
	add(entities.stableRailingFrontMiddle(49, 101));
	add(entities.stableRailingFrontMiddle(48, 101));
	add(entities.stablePowerTerminal(51.8125, 102.75));
	add(entities.stablePowerTerminalScan(51.8125, 102.75));
	add(entities.stablePowerTerminalPixels(51.8125, 102.75));
	add(entities.erTech5(51.53125, 100.25));
	add(entities.erTech5(48.375, 100.25));
	add(entities.stableRailingFrontMiddle(53, 101));
	add(entities.stableRailingFrontMiddle(54, 101));
	// Added: 1650 / 1799
	add(entities.stableRailingFrontMiddle(55, 101));
	add(entities.stableRailingFrontMiddle(52, 101));
	add(entities.erTech5(54.78125, 100.25));
	add(entities.stableRailingFrontMechanicusRight(58.90625, 101));
	add(entities.stableRailingFrontMechanicusLeft2(56, 101));
	add(entities.stableStairsVertical1(57, 100));
	add(entities.stableRailingFrontLeft4(57, 99.75));
	add(entities.stableRailingFrontRight4(59, 99.75));
	add(entities.stableWall(59, 98));
	add(entities.erTech3(58.34375, 97));
	// Added: 1660 / 1799
	add(entities.stableWallMiddle(58.75, 98));
	add(entities.stableWallTopCorner3(58.75, 98));
	add(entities.stableWallTopSideShort(58.75, 96));
	add(entities.stablePipes3(59.03125, 98));
	add(setFacingRight(entities.neonStableV(58.75, 97)));
	add(entities.stableRailingSideRight(60, 102));
	add(entities.stableRailingSideRight(60, 103));
	add(entities.cctv1(63.25, 98));
	// Added: 1670 / 1799
	add(setFacingRight(entities.neonStableV(64, 99)));
	add(entities.stableWallNoBorders(63, 98));
	add(entities.stableWallLongNoCover(65, 100));
	add(entities.stableWallTopMiddleSideRight(64, 98));
	add(entities.stableWallTopSide(64, 96));
	add(entities.stableWallTopCorner3(64, 100));
	add(entities.stableWallLeftNoCover(64, 100));
	add(entities.stablePowerGeneratorMonitor(66.4375, 102.79166666666667));
	add(entities.stablePowerGeneratorMonitorScan(66.4375, 102.79166666666667));
	add(entities.stablePipes4(64, 100));
	// Added: 1680 / 1799
	add(entities.stablePipes1(67, 100));
	add(entities.neonStableH(66, 100));
	add(entities.stableWallTopSide(68.75, 103));
	add(entities.stableWallNoCover(68, 100));
	add(entities.stableWallTopCorner2(68.75, 100));
	add(entities.stableWallTopCorner3(34, 109));
	add(entities.stableWallHalfLeft1(34, 109));
	add(entities.stableWallHalf(35, 109));
	add(entities.stableWallTopSide(34, 106));
	add(entities.stableWallTopSideShort(34, 107));
	// Added: 1690 / 1799
	add(entities.stableFurnitureCabinetMetalRight(34.65625, 108.625));
	add(entities.neonStableV(34.25, 105));
	add(entities.stableWallHalfSingle(39, 111));
	add(entities.stableWallHalfSingle(38, 109));
	add(entities.stableWallHalfSideMiddle(38.75, 111));
	add(entities.stableWallHalfSideCornerLeft(38.75, 109));
	add(entities.cardboardbox(39.53125, 110.04166666666667));
	addScreen(setOverrideZ(entities.blowtorch(1279, 2660), 19));
	// Added: 1700 / 1799
	addScreen(setOverrideZ(entities.screwdriverProp(1211, 2584), -10));
	add(entities.terminal1diag1(38.46875, 108.58333333333333));
	addScreen(setOverrideZ(entities.wrench(1173, 2579), 7));
	addScreen(setOverrideZ(entities.clipboardWorldLying(1170, 2578), -3));
	add(entities.stableWallHalf(40, 111));
	// Added: 1710 / 1799
	add(entities.stableWallHalf(43, 111));
	add(entities.stableRailingSideLeft(43, 109));
	add(entities.stableRailingSideLeft(43, 110));
	add(entities.stableRailingSideLeft(43, 111));
	add(entities.stellar1metal(40.0625, 110.79166666666667));
	add(entities.stellar1metal(41.875, 110.79166666666667));
	add(entities.stableRailingSideLeft(43, 104));
	add(entities.stableRailingSideLeft(43, 105));
	add(entities.stableRailingSideLeft(43, 106));
	add(entities.stableRailingSideLeft(43, 107));
	// Added: 1720 / 1799
	add(entities.stableRailingSideLeft(43, 108));
	add(entities.stablePowerTerminalPipes(43.65625, 106.375));
	add(entities.crateEnclave(40.59375, 110.17));
	addScreen(setOverrideZ(entities.ducttape(1354, 2660), 33));
	addScreen(setOverrideZ(entities.radio1(1330, 2660), 59));
	add(entities.stableWallHalf(46, 111));
	add(entities.stablePowerTerminalPipes(46.9375, 109.16666666666667));
	add(entities.stablePowerGeneratorGem(47.9375, 109.70833333333333));
	add(entities.stablePowerGeneratorGlass(47.9375, 109.70833333333333));
	add(entities.stablePowerGenerator1(45.78125, 106.91666666666667));
	// Added: 1730 / 1799
	add(entities.stablePowerGeneratorGem(44.65625, 106.91666666666667));
	add(entities.stablePowerGeneratorGem(47.9375, 104));
	add(entities.stablePowerGeneratorGlass(44.65625, 106.91666666666667));
	add(entities.stablePowerGeneratorGlass(47.9375, 104));
	add(entities.stablePowerGeneratorGlass(45.34375, 106.91666666666667));
	add(entities.stablePowerGeneratorGem(45.34375, 106.91666666666667));
	add(entities.stableWallHalf(49, 111));
	add(entities.stablePowerGenerator1(49.0625, 109.70833333333333));
	add(entities.stablePowerGenerator1(49.0625, 104));
	add(entities.stablePowerGeneratorGlass(48.625, 104));
	// Added: 1740 / 1799
	add(entities.stablePowerGeneratorGlass(48.625, 109.70833333333333));
	add(entities.stablePowerGeneratorGem(48.625, 104));
	add(entities.stablePowerGeneratorGem(48.625, 109.70833333333333));
	add(entities.stableWallHalf(52, 111));
	add(entities.stableWallHalf(55, 111));
	add(entities.stablePowerGenerator1(54.9375, 109.70833333333333));
	add(entities.stablePowerTerminalPipes(52.8125, 109.16666666666667));
	add(entities.stablePowerGeneratorGem(53.8125, 109.70833333333333));
	add(entities.stablePowerGeneratorGlass(53.8125, 109.70833333333333));
	add(entities.stablePowerGenerator1(54.9375, 104));
	// Added: 1750 / 1799
	add(entities.stablePowerGeneratorGem(53.8125, 104));
	add(entities.stablePowerGeneratorGlass(53.8125, 104));
	add(entities.stablePowerGeneratorGlass(54.5, 109.70833333333333));
	add(entities.stablePowerGeneratorGlass(54.5, 104));
	add(entities.stablePowerGeneratorGem(54.5, 109.70833333333333));
	add(entities.stablePowerGeneratorGem(54.5, 104));
	add(entities.stableWallHalf(58, 111));
	add(entities.stablePowerGenerator1(58.375, 106.91666666666667));
	add(entities.stablePowerTerminalPipes(56.25, 106.375));
	add(entities.stablePowerGeneratorGem(57.25, 106.91666666666667));
	// Added: 1760 / 1799
	add(entities.stablePowerGeneratorGlass(57.25, 106.91666666666667));
	add(entities.stablePowerGeneratorGlass(57.9375, 106.91666666666667));
	add(entities.stablePowerGeneratorGem(57.9375, 106.91666666666667));
	add(entities.stableWallHalfSingle(62, 111));
	add(entities.stableWallHalfSingle(61, 111));
	add(entities.stableWallHalfSingle(63, 111));
	add(entities.stableRailingSideRight(60, 109));
	add(entities.stableRailingSideRight(60, 110));
	add(entities.stableRailingSideRight(60, 111));
	add(entities.crate1A(60.625, 110.70833333333333));
	// Added: 1770 / 1799
	add(entities.crate1A(60.84375, 109.5));
	add(entities.crate1A(61.65625, 110.79166666666667));
	add(entities.crate1ATall(61.03125, 111.04166666666667));
	add(entities.crateCover1Tall(61.03125, 111.04166666666667));
	add(entities.cardboardbox(63.46875, 110.66666666666667));
	add(entities.stableRailingSideRight(60, 104));
	add(entities.stableRailingSideRight(60, 105));
	add(entities.stableRailingSideRight(60, 106));
	add(entities.stableRailingSideRight(60, 107));
	add(entities.stableRailingSideRight(60, 108));
	// Added: 1780 / 1799
	add(entities.stableWallHalfSingle(64, 109));
	add(entities.stableWallHalfSideMiddleLeft(64, 111));
	add(entities.stableWallHalf(65, 109));
	add(entities.stableWallHalfSideCornerRight(64, 109));
	add(entities.stablePowerPasteIns(67, 105));
	add(entities.stablePowerPasteIns(67, 108));
	add(entities.blowtorch(65.5, 107.75));
	add(entities.toolboxFull(65.21875, 108.625));
	add(entities.stableWallTopCorner4(68.75, 109));
	add(entities.stableWallHalfRight1(68, 109));
	// Added: 1790 / 1799
	add(entities.stableWallTopSide(68.75, 106));
	add(entities.stableWallTopSideShort(68.75, 107));
	add(setFacingRight(entities.neonStableV(68.75, 105)));
	add(entities.stableWallHalfSideShort(38.75, 112));
	add(entities.stableWallHalfSideShort(64, 112));

	add(entities.gastank3Big(32.813, 18.833));
	add(entities.gastankSmall(33.375, 19.125));
	add(entities.gastank2Tall(35.125, 29.375));
	add(entities.gascanLeftAngle(35.406, 29.750));
	add(entities.gascan2RightLongAngle(29.469, 24.417));

	//add(entities.stableGardenUVlightLight(70.626, 21.750)); not visible due to bright white light
	add(entities.stableGardenUVlightLight(70.625, 25.875));
	add(entities.stableGardenUVlightLight(70.656, 30.25));
	//add(entities.stableGardenUVlightLightVertical(65.875, 21.750)); not visible due to bright white light
	add(entities.stableGardenUVlightLightVertical(76, 29.5));

	add(entities.stableElevatorShadow(38.96875, 56.875));
	add(entities.stableElevatorShadow(62.96875, 56.875));

	add(entities.ventFanOn(40.500, 26.000));
	add(entities.ventFanOn(62.500, 26.000));
	add(entities.ventFanOn(73.500, 18.000));
	add(entities.ventFanOn(68.500, 18.000));
	add(entities.ventFanOn(29.500, 18.000));
	add(entities.ventFanOff(34.500, 18.000));

	add(entities.ventFanOnGarden(46.5, 21));
	add(entities.ventFanOnGarden(56.5, 21));

	add(entities.collider2x1(72, 18));
	add(entities.collider1x1(76, 34));
	add(entities.collider1x1(46.5, 55));
	add(entities.collider3x1(54, 100));

	updateStable3MapSeason(world, map, world.season, world.holiday);
	map.updateMap = (world: World, map: ServerMap, season: Season, holiday: Holiday) => {
		updateStable3MapSeason(world, map, season, holiday);
	};

	ctrls.push(new ctrl.UpdateController(map));

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
