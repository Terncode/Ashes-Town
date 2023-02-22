import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createStableDoor, createVendingMachine, upscaleTiles } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, MessageType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
//import { placeInColumn, placeInRow } from '../mapBuildings';
import * as ctrl from '../controllers';
import { deserializeTiles } from '../../common/compress';
import { setEntityAnimation } from '../entityUtils';
import { stableDoorAlarmAnimation, stableDoorAnimation } from '../../common/entities';
import { teleportTo } from '../playerUtils';
import { vendingMachineTradeItems } from '../tradeItems';
import { sayToAll } from '../chat';
import { createHoverVoid } from '../controllerUtils';
//import { setEntityAnimation, stopMoving } from '../entityUtils';
//import { stableDoorAlarmAnimation } from '../../common/entities';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable3.json'), 'utf8'));
upscaleTiles(8, 12, deserializeTiles(mapData.tiles), TileType.Grate);

export function createStable3Map(world: World): ServerMap {
	const map = createServerMap('stable3', MapType.Stable, 14, 15, TileType.None);

	map.spawnArea = rect(50, 57, 3, 3);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor3', rect(50, 57, 3, 3));
	map.spawns.set('stableFloor3Left', rect(39, 58, 1, 0.25));
	map.spawns.set('stableFloor3Right', rect(63, 58, 1, 0.25));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const ctrls = map.controllers;
	ctrls.push(new ctrl.UpdateController(map));

	const interactibles = false;
	if (!interactibles) {	const stableElevator = add(entities.stableElevatorOpen(38, 57));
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
			let delay = 5;
			add(entities.stableWallArcDecontamination(x, y));
			const trigger: ServerEntity = entities.triggerDoor(x, y - 0.25);
			let activated = false;
			add(trigger);
			add(alarm);

			trigger.serverUpdate = delta => {
				delay -= delta;
				trigger.trigger = () => {
					//stopMoving(client.pony, Date.now());
					if (!activated) {
						//if (delay < 0) {
						setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAon);
						add(spray);
						remove(trigger);
						activated = true;
						delay = 5;
					}
				};
				if (activated && delay < 0) {
					remove(spray);
					add(trigger);
					setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAblank);
					activated = false;
				}
			};
			return trigger;
		};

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
		const addNOACCESS = (x: number, y: number) => {
			const door = add(entities.stableDoor(x, y));
			setEntityAnimation(door, stableDoorAnimation.Closed);
			const terminalOn = add(entities.terminalDoorDenied(x - 1.1875, y));
			const terminalOff = add(entities.terminalDoorOff(x - 1.1875, y));
			add(entities.stableDoorAlarm(x, y));
			add(entities.stableWallDoorArc(x, y));
			const light = add(entities.stableDoorLightRed(x - 1.1875, y - 1.25));
			remove(terminalOn);
			remove(light);

			let boopDelay = 5;
			let activated = false;

			terminalOff.boopY = 0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5;
			terminalOff.boopX = 0;
			terminalOff.boop = () => {
				if (boopDelay < 0) {
					setTimeout(() => sayToAll(terminalOff, 'ACCESS DENIED', 'ACCESS DENIED', MessageType.NPCRed, {}), 15);
					add(terminalOn);
					add(light);
					boopDelay = 5;
					activated = true;
				}
			};
			terminalOff.interact = () => {
				if (boopDelay < 0) {
					setTimeout(() => sayToAll(terminalOff, 'ACCESS DENIED', 'ACCESS DENIED', MessageType.NPCRed, {}), 15);
					add(terminalOn);
					add(light);
					boopDelay = 5;
					activated = true;
				}
			};

			door.serverUpdate = delta => {
				boopDelay -= delta;

				if (boopDelay < 0 && activated) {
					remove(terminalOn);
					remove(light);
					activated = false;
				}
			};
		};
		addNOACCESS(51.5, 21);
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
	}

	//!!!!!!!!!!!!!!!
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

	add(entities.neonStable2(26.09375, 21));
	add(entities.neonStable2(26.09375, 25.25));
	add(entities.neonStable2(26.09375, 29.75));
	add(entities.neonStable2(26.09375, 34));
	add(entities.neonStable3(76.875, 21));
	add(entities.neonStable3(76.875, 25.25));
	add(entities.neonStable3(76.875, 29.75));
	add(entities.neonStable3(76.875, 34));

	add(entities.neonStable3(37.875, 21));
	add(entities.neonStable3(37.875, 25.5));
	add(entities.neonStable3(37.875, 33));
	add(entities.neonStable2(65.09375, 21));
	add(entities.neonStable2(65.09375, 25.5));
	add(entities.neonStable2(65.09375, 33));


	add(entities.stableWallTopFixMedbay(38, 28.959));
	add(entities.stableWallTopFixMedbay(64.75, 28.959));
	add(entities.stableWallTopMiddleCenterTop(38.5, 32.167));
	add(entities.stableWallTopMiddleCenterTop(65.25, 32.167));
	add(entities.collider1x1(76, 34));
	add(entities.collider4x1(68, 18));
	add(entities.collider2x1(72, 18));
	add(entities.collider1x1(46.5, 55));
	add(entities.collider4x1(46, 100));
	add(entities.collider4x1(50, 100));
	add(entities.collider3x1(54, 100));
	// Added: 10 / 2062
	add(entities.stableWallLongNoCover(26, 19));
	add(entities.stableWallTopCorner1(25.75, 19));
	add(entities.workbenchStable(27.09375, 20.208333333333332));
	add(entities.stableWallTopSide(25.75, 23));
	add(entities.stableWallTopSideShort(25.75, 20));
	add(entities.stableWallLongNoCover(29, 18));
	add(entities.stableWallTopCorner4(28.75, 19));
	add(entities.stableWallTopCorner1(28.75, 18));
	add(entities.table1metal(28.5, 19.041666666666668));
	add(entities.stellar1metal(29.90625, 18.66));
	// Added: 20 / 2062
	add(entities.board1Tall2(29.59375, 18.75));
	add(entities.board1Tall3(29.96875, 18.66));
	add(entities.ducttapeTall1(30.1875, 18.708));
	add(entities.bowlBlueTall(28.3125, 19.208333333333332));
	add(entities.mug1(28.25, 19.083333333333332));
	add(entities.benchMetal2(31.375, 22.333333333333332));
	add(entities.woodenpalette2(31.375, 20.875));
	add(entities.woodenpalette2(30.15625, 20.875));
	add(entities.woodenpalette2(31.375, 22.125));
	add(entities.woodenpalette2(30.15625, 22.125));
	// Added: 30 / 2062
	add(entities.clock1(28.5, 19));
	add(entities.neonStable1(27, 19));
	add(entities.neonStable1(30, 18));
	add(entities.stableWallLongNoCover(32, 18));
	add(entities.stableWallLongNoCover(35, 19));
	add(entities.stableWallTopCorner2(35, 18));
	add(entities.stableWallTopCorner3(35, 19));
	add(entities.table1metal(35.46875, 19.041666666666668));
	add(entities.stellar1metal(34.03125, 18.66));
	// Added: 40 / 2062
	add(entities.posterholderwork(32, 18));
	add(entities.posterHardworkTall(32, 18));
	add(entities.deadSpritebotHeadTall(33.75, 18.66));
	add(entities.terminal1down(35.53125, 19.125));
	add(entities.stableWallTopCorner2(38, 19));
	add(entities.stableWallTopSide(38, 22));
	add(entities.workbenchStable(36.875, 20.208333333333332));
	add(entities.clock2(35.5, 19));
	add(entities.neonStable1(36, 19));
	// Added: 50 / 2062
	add(entities.neonStable1(33, 18));
	add(entities.barrel1blue(34.28125, 23.5));
	add(entities.cartWheel(32.8125, 23.666666666666668));
	add(entities.table1metal(33.15625, 22.125));
	add(entities.benchMetalLong(32.03125, 20.875));
	add(entities.woodenpalette2(32.59375, 22.125));
	add(entities.woodenpalette2(32.59375, 20.875));
	add(entities.gardenBush1(47.0625, 23.458333333333332));
	add(entities.gardenFlower1A(47.1875, 21.25));
	add(entities.gardenFlower2B(46.65625, 21.625));
	// Added: 60 / 2062
	add(entities.stableBorderCorner1B(47.84375, 22.375));
	add(entities.stableBorderCorner1B(46.84375, 23.375));
	add(entities.stableBorderZig1(46.875, 23.375));
	add(entities.stableWallTall(47, 21));
	add(entities.stableWallTall(45, 21));
	add(entities.stableWallTall(46, 21));
	add(entities.stableGardenPlantGrape1(47.40625, 22));
	add(entities.gardenFlower1C(45.40625, 23));
	add(entities.neonStable2(45.09375, 22.25));
	add(entities.stableWallTopSide(44.75, 22.708333333333332));
	// Added: 70 / 2062
	add(entities.stableWallTopCorner1(44.75, 19.708333333333332));
	add(entities.stableWallTall(51, 21));
	add(entities.gardenFlower2A(48.96875, 22.541666666666668));
	add(entities.stableWallTall(48, 21));
	add(entities.stableWallTall(49, 21));
	add(entities.stableWallTall(50, 21));
	add(entities.stableBorderCorner4(49, 21.5));
	add(entities.stableBorderVertical(49.84375, 20.5));
	// Added: 80 / 2062
	add(entities.neonStable1Tall(48, 21));
	add(entities.gardenFlower1B(53.59375, 22.375));
	add(entities.stableBorderCorner2B(54, 22.375));
	add(entities.stableBorderCorner2B(55, 23.375));
	add(entities.stableBorderZig2(55, 23.375));
	add(entities.stableWallTall(52, 21));
	add(entities.stableWallTall(53, 21));
	add(entities.stableWallTall(54, 21));
	add(entities.stableWallTall(55, 21));
	add(entities.gardenFlower2C(55.75, 23.458333333333332));
	// Added: 90 / 2062
	add(entities.stableBorderCorner3(53, 21.5));
	add(entities.stableBorderVertical(53, 20.5));
	add(entities.neonStable1Tall(54, 21));
	add(entities.gardenBush3(56.9375, 23.458333333333332));
	add(entities.gardenFlower1B(56.53125, 21.375));
	add(entities.stableWallTall(56, 21));
	add(entities.stableWallTall(57, 21));
	add(entities.stableGardenPlantGrape1(55.5625, 22));
	add(entities.neonStable3(57.875, 22.25));
	add(entities.stableWallTopSide(58, 22.708333333333332));
	// Added: 100 / 2062
	add(entities.stableWallTopCorner2(58, 19.708333333333332));
	add(entities.stableWallLongNoCover(65, 19));
	add(entities.stableWallTopCorner1(64.75, 19));
	add(entities.stableWallTopCorner4(67.75, 19));
	add(entities.stableWallTopCorner1(67.75, 18));
	add(entities.stableWallTopSide(64.75, 22));
	add(entities.gardenZemlya2(66, 19.458333333333332));
	add(entities.stableGardenUVlightVertical2(65.96875, 19.375));
	// Added: 110 / 2062
	add(entities.stableGardenPlantPotatoGrownFlip(69.438, 22.125));
	add(entities.stableGardenPlantPotatoGrownFlip(71.594, 21.292));
	add(entities.stableGardenPlantPotatoGrown(72.531, 21.500));
	add(entities.stableGardenPlantPotatoGrown(70.813, 22.042));
	add(entities.stableGardenPlantPotato1Flip(70.125, 22.167));
	add(entities.stableGardenPlantPotatoGrown(72.125, 22.208));
	add(entities.stableGardenPlantPotato1(70.844, 21.125));
	add(entities.stableGardenPlantPotato1(71.438, 22.292));
	add(entities.stableGardenPlantPotatoGrown(70.156, 21.125));
	add(entities.stableGardenPlantPotato1(69.719, 21.208));
	add(entities.stableGardenPlantRadish1(66.219, 19.667));
	add(entities.stableGardenPlantRadish1Flip(65.781, 20.083));
	add(entities.stableGardenPlantRadish2Flip(66.156, 20.375));
	add(entities.stableGardenPlantRadish3(65.813, 20.708));
	add(entities.stableGardenPlantRadish1Flip(66.063, 21.333));
	add(entities.stableGardenPlantRadish1(65.781, 21.875));
	add(entities.stableGardenPlantRadish2(66.125, 22.083));
	add(entities.stableGardenPlantRadish1Flip(65.813, 23.208));
	add(entities.stableGardenPlantRadish1Flip(65.844, 22.583));
	add(entities.stableGardenPlantRadish3(66.188, 23.000));
	add(entities.stableGardenPlantRadish2(66.156, 23.792));
	add(entities.stableGardenPlantRadish3(66.250, 20.833));
	add(entities.stableGardenPlantRadish3(65.813, 24.000));
	add(entities.stableGardenPlantPumpkinsGrown(70.000, 25.667));
	add(entities.stableGardenPlantPumpkins4(71.406, 25.667));
	add(entities.stableGardenPlantPumpkinsGrown(71.750, 25.625));
	add(entities.stableGardenPlantPumpkins3(71.594, 26.000));
	add(entities.stableGardenPlantPumpkinsFlower4(71.375, 25.708));
	add(entities.stableGardenPlantPumpkins2(69.656, 25.125));
	add(entities.stableGardenPlantPumpkins1(69.938, 25.833));
	add(entities.stableGardenPlantPumpkins3(71.563, 25.250));
	add(entities.neonStable1(66, 19));
	add(entities.stableWallLongNoCover(68, 18));
	add(entities.gardenZemlya1(71.03125, 18.75));
	add(entities.stableGardenPlantGrape2(71.03125, 18.958));
	//add(entities.stableGardenPlantGrape2(71.03125, 18.875));

	add(entities.gardenZemlya3(71.031, 21.000));
	add(entities.gardenZemlya3(71.031, 25.000));
	add(entities.gardenZemlya3(71.031, 29.000));
	add(entities.stableGardenUVlight(71.000, 22.375));
	add(entities.stableGardenUVlight(71.000, 26.375));
	add(entities.stableGardenUVlight(71.000, 30.375));
	// Added: 120 / 2062
	add(entities.neonStable1(69, 18));
	add(entities.stableWallNoCover(71, 18));
	add(entities.stableWallLeftNoCover(74, 19));
	add(entities.stableWallNoCover(75, 19));
	add(entities.stableWallNoBordersNoCover(76, 19));
	add(entities.stableWallNoCover(72, 18));
	add(entities.stableWallNoBordersNoCover(73, 18));
	add(entities.stableWallTopCorner2(74, 18));
	add(entities.stableWallTopCorner3(74, 19));
	// Added: 130 / 2062
	add(entities.neonStable1(75, 19));
	add(entities.neonStable1(72, 18));
	add(entities.stableWallTopCorner2(77, 19));
	add(entities.stableWallTopSide(77, 22));
	add(entities.gardenZemlya2(76.03125, 19.458333333333332));
	add(entities.stableGardenUVlightVertical2(76, 19.375));
	// Added: 140 / 2062
	add(entities.stableWallTopSide(25.75, 31));
	add(entities.stableWallTopSide(25.75, 29));
	add(entities.stableWallTopSide(25.75, 26));
	add(entities.woodenpalette3(26.1875, 27.875));
	add(entities.woodenpalette3(26.1875, 29.125));
	add(entities.benchtableTaburet(26.6875, 26.75));
	add(entities.stableLibraryBookOpen3(26.6875, 29.625));
	add(entities.stablePowerPasteIn(27.25, 28.083333333333332));
	// Added: 150 / 2062
	add(entities.stablePowerPasteInSide(26.6875, 28.208333333333332));
	add(entities.stableProjStand(26.90625, 29.25));
	add(entities.woodenpalette2(29.375, 30.291666666666668));
	add(entities.stableFurnitureDresserBack(26.84375, 26.666666666666668));
	add(entities.woodenpalette3(26.1875, 26.625));
	add(entities.movecart(26.96875, 31.458333333333332));
	add(entities.basket(26.4375, 29.875));
	add(entities.floorlamp(29.6875, 30.583333333333332));
	add(entities.retrolampaoffA(30.3125, 30.583));
	add(entities.alarmclock(30.0625, 31.833333333333332));
	// Added: 160 / 2062

	add(entities.woodenpalette3(31.8125, 27.958333333333332));
	add(entities.woodenpalette3(31.8125, 29.208333333333332));
	add(entities.stablePowerMainframe2(28.96875, 25));
	add(entities.woodenpalette3(28.3125, 24.166666666666668));
	add(entities.stableWallNoCover(38, 26));
	add(entities.gardenBush1(39, 26.75));
	add(entities.gardenFlower1B(39.65625, 27.625));
	add(entities.gardenFlower2C(38.53125, 27));
	// Added: 170 / 2062
	add(entities.stableWallDiag1(39, 26));
	add(entities.stableBorderHorizontal(39, 27.375));
	add(entities.stableBorderHorizontal(38, 27.375));
	add(entities.stableBorderCorner2B(39.84375, 31.541666666666668));
	add(entities.stableBorderHorizontal(38.84375, 31.541666666666668));
	add(entities.stableWallTopMiddleSideLeft(38, 26));
	add(entities.stableWallTopSide(38, 24));
	add(entities.stableWallMiddle(38, 28));
	add(entities.stableBorderHorizontal(37.84375, 31.541666666666668));
	add(entities.cctv2(38.375, 26));
	// Added: 180 / 2062
	add(entities.stableWallTopSideShort(38, 27));
	add(entities.cabinetglass2ruined1(33, 30));
	add(entities.kuler(34.4375, 29.75));
	add(entities.broomstanding(34.25, 29.958333333333332));
	add(entities.woodenpalette3(33.125, 29.208333333333332));
	add(entities.woodenpalette3(34.4375, 29.208333333333332));
	add(entities.woodenpalette3(34.4375, 27.958333333333332));
	add(entities.woodenpalette3(33.15625, 27.958333333333332));
	add(entities.salooncabinet2(33, 30));
	// Added: 190 / 2062
	add(entities.stableFurnitureCabinetWood2(34.15625, 28.958333333333332));
	add(entities.stableFurnitureDresserLeft2(33.0625, 27.916666666666668));
	add(entities.barrel1red(33.84375, 24.375));
	add(entities.brick(33, 24));
	add(entities.baton(35.75, 25.208333333333332));
	add(entities.ammobox2(36.1875, 24.958333333333332));
	add(entities.ammobox3(35.75, 24.625));
	add(entities.woodenpalette2(35.3125, 24.25));
	add(entities.stableWallTall(42, 26));
	add(entities.gardenTree1A(40.5, 27));
	// Added: 200 / 2062
	add(entities.gardenTree3C(42.65625, 27));
	add(entities.gardenBush2(41.4375, 27.375));
	add(entities.gardenBush3(43.71875, 26.5));
	add(entities.gardenFlower2A(43.21875, 26.875));
	add(entities.stableBorderHorizontal(41, 27.375));
	add(entities.stableBorderHorizontal(40, 27.375));
	add(entities.stableBorderHorizontal(43, 27.375));
	add(entities.stableBorderHorizontal(42, 27.375));
	add(entities.apple(40.03125, 27.083333333333332));
	add(entities.stableWallTall(43, 26));
	// Added: 210 / 2062
	add(entities.neonStable1Tall(42, 26));
	add(entities.gardenTree2B(44.65625, 27));
	add(entities.gardenBush2(46.09375, 27.083333333333332));
	add(entities.gardenFlower1A(46.4375, 24.375));
	add(entities.gardenFlower2B(45.4375, 27.708333333333332));
	add(entities.gardenFlower2C(45.8125, 25.833333333333332));
	add(entities.gardenFlower2C(44, 27.458333333333332));
	add(entities.stableBorderCorner4(46, 26.5));
	add(entities.stableBorderHorizontal(45.15625, 27.375));
	add(entities.stableBorderHorizontal(45, 27.375));
	// Added: 220 / 2062
	add(entities.stableBorderHorizontal(44, 27.375));
	add(entities.stableBorderVertical(46.84375, 24.5));
	add(entities.stableBorderVertical(46.84375, 25.5));
	add(entities.stableWallTall(44, 26));
	add(entities.stableBorderHorizontal(47, 31.541666666666668));
	add(entities.stableBorderHorizontal(46, 31.541666666666668));
	add(entities.stableBorderCorner1(45, 31.541666666666668));
	add(entities.gardenPochva5(45.5625, 24.75));
	add(entities.gardenPochva6(45.75, 24.75));
	add(entities.gardenLeika1(45.625, 24.083333333333332));
	// Added: 230 / 2062
	add(entities.stableWallTopCorner4Tall(44.75, 26));
	add(entities.stableBorderCorner2(48, 31.541666666666668));
	add(entities.stableBorderHorizontal(55, 31.541666666666668));
	add(entities.stableBorderCorner1(54, 31.541666666666668));
	add(entities.gardenTree2C(58.125, 27));
	add(entities.gardenBush2(56.625, 27.375));
	add(entities.gardenBush3(59.15625, 26.458333333333332));
	add(entities.gardenFlower1C(57.28125, 24.458333333333332));
	add(entities.gardenFlower2B(59.6875, 27.708333333333332));
	add(entities.gardenFlower2B(57.46875, 26.5));
	// Added: 240 / 2062
	add(entities.gardenFlower2C(56.8125, 25.541666666666668));
	add(entities.stableBorderCorner3(56, 26.5));
	add(entities.stableBorderHorizontal(57, 27.375));
	add(entities.stableBorderHorizontal(58, 27.375));
	add(entities.stableBorderHorizontal(59, 27.375));
	add(entities.stableBorderVertical(56, 24.5));
	add(entities.stableBorderVertical(56, 25.5));
	add(entities.stableBorderHorizontal(56, 31.541666666666668));
	add(entities.stableBorderCorner2(57, 31.541666666666668));
	add(entities.stableWallTall(59, 26));
	// Added: 250 / 2062
	add(entities.stableWallTall(58, 26));
	add(entities.stableWallTopCorner3Tall(58, 26));
	add(entities.stableWallTallLeft(58, 26));
	add(entities.gardenTree3A(60.0625, 27));
	add(entities.gardenTree1B(62.03125, 27));
	add(entities.gardenBush1(63.34375, 26.542));
	add(entities.gardenBush2(60.96875, 27.625));
	add(entities.gardenFlower1B(63.8125, 27.375));
	add(entities.gardenFlower2C(62.59375, 26.458333333333332));
	add(entities.stableBorderHorizontal(60, 27.375));
	// Added: 260 / 2062
	add(entities.stableBorderHorizontal(61, 27.375));
	add(entities.stableBorderHorizontal(62, 27.375));
	add(entities.stableBorderHorizontal(63, 27.375));
	add(entities.stableBorderCorner1B(62, 31.541666666666668));
	add(entities.stableBorderHorizontal(63.15625, 31.541666666666668));
	add(entities.stableWallDiag2(61, 26));
	add(entities.stableWallTall(60, 26));
	add(entities.neonStable1Tall(60, 26));
	add(entities.gardenLemons1B(62, 27));
	add(entities.stableBorderHorizontal(64, 27.375));
	// Added: 270 / 2062
	add(entities.stableBorderHorizontal(64.15625, 31.541666666666668));
	add(entities.stableWallTopMiddleSideRight(64.75, 26));
	add(entities.stableWallMiddle(64.75, 28));
	add(entities.stableGardenUVlightVertical1(65.96875, 24.75));
	add(entities.stableWallTopSide(64.75, 24));
	add(entities.gardenPochva2(65.84375, 25.666666666666668));
	add(entities.stableWallNoCover(64, 26));
	add(entities.stableWallTopSideShort(64.75, 27));
	add(entities.cctv1(64.15625, 26));
	// Added: 280 / 2062
	add(entities.gardenPochva5(69.5625, 31.5));
	add(entities.gardenPochva6(69.6875, 31.541666666666668));
	add(entities.gardenLeika3(69.625, 31.666666666666668));

	add(entities.stableWallTopSide(77, 28));
	add(entities.stableWallTopSide(77, 25));
	add(entities.stableWallTopSide(77, 31));
	add(entities.stableGardenUVlightVertical1(76, 24.75));
	add(entities.gardenZemlya2(76.03125, 26.041666666666668));
	// Added: 300 / 2062
	add(entities.stableGardenUVlightVertical1(76, 31.333333333333332));
	add(entities.stableGardenUVlightVertical2(76, 25.958333333333332));
	add(entities.stableWallHalfSingle(27, 36));
	add(entities.stableWallTopCorner3(25.75, 36));
	add(entities.stableWallTopSide(25.75, 34));
	add(entities.stableWallHalfLeft1(26, 36));
	// Added: 310 / 2062
	add(entities.stableWallMiddle(25.75, 36));
	add(entities.benchtableTable(27.625, 35.458333333333336));
	add(entities.benchtableBenchRuined(27.4375, 33.166666666666664));
	add(entities.stableWallHalf(31, 36));
	add(entities.stableWallHalf(28, 36));
	add(entities.benchtableTableRuinedB(30.65625, 35.458333333333336));
	add(entities.benchSeat(28.40625, 34.708333333333336));
	add(entities.crate3ASide(31.59375, 35.458333333333336));
	add(entities.crate3A(31.75, 33.875));
	// Added: 320 / 2062
	add(entities.stableWallHalf(34, 36));
	add(entities.crate1A(32.96875, 35.708333333333336));
	add(entities.crate1A(32.875, 34.541666666666664));
	add(entities.crate3ASide(33.8125, 35.708333333333336));
	add(entities.stableWallHalfRight1(37, 36));
	add(entities.stableWallTopSide(38, 38));
	add(entities.stableWallTopMiddleSideRight(38, 36));
	add(entities.stableWallTopSideShortDouble(38, 33));
	add(entities.stableWallTopSide(38, 36));
	add(entities.gardenTree3C(39.0625, 36.291666666666664));
	// Added: 330 / 2062
	add(entities.gardenBush3(39.125, 32.833333333333336));
	add(entities.gardenFlower1A(39.8125, 33.375));
	add(entities.gardenFlower1B(38.59375, 36.083333333333336));
	add(entities.gardenFlower1C(39.6875, 38.041666666666664));
	add(entities.gardenFlower2A(38.4375, 39.291666666666664));
	add(entities.stableGardenPlantPumpkins4(39.65625, 35.666666666666664));
	add(entities.stableGardenPlantPumpkins2(38.5, 37.625));
	add(entities.stableGardenPlantPumpkinsFlower1(39.09375, 37));
	add(entities.stableGardenPlantPumpkinsFlower3(39.71875, 39.041666666666664));
	add(entities.stableGardenPlantPumpkinsFlower4(38.53125, 33.958333333333336));
	// Added: 340 / 2062
	add(entities.stableGardenPlantRadish1Flip(38.4375, 33.125));
	add(entities.stableGardenPlantPotato1(39.21875, 33.708333333333336));
	add(entities.neonStable2(38.34375, 38));
	add(entities.neonStable2(38.34375, 33));
	add(entities.retrochairleftA(34.09375, 33.75));
	add(entities.retrochairrightB(37.375, 32.083333333333336));
	add(entities.cartBody(36.84375, 35.625));
	add(entities.cartBodyBack(37, 35));
	add(entities.cartCover2(36.84375, 35.625));
	add(entities.stableSchoolSit(34.53125, 34.833333333333336));
	// Added: 350 / 2062
	add(entities.stableSchoolSit(35.09375, 33.791666666666664));
	add(entities.stableSchoolSit(35.3125, 34.666666666666664));
	add(entities.stableBorderVertical(40.84375, 39.666666666666664));
	add(entities.stableBorderVertical(40.84375, 38.666666666666664));
	add(entities.stableBorderVertical(40.84375, 37.666666666666664));
	add(entities.stableBorderVertical(40.84375, 36.666666666666664));
	add(entities.stableBorderVertical(40.84375, 35.666666666666664));
	add(entities.stableBorderVertical(40.84375, 34.666666666666664));
	add(entities.stableBorderVertical(40.84375, 33.666666666666664));
	// Added: 360 / 2062
	add(entities.stableBorderVertical(40.84375, 32.666666666666664));
	add(entities.gardenTree2C(40.25, 38.583333333333336));
	add(entities.gardenBush1(40.40625, 34.666666666666664));
	add(entities.gardenFlower2C(40.46875, 35.416666666666664));
	add(entities.stableGardenPlantRadish1(40.25, 37.625));
	add(entities.carrot1b(40.46875, 36.125));
	add(entities.carrot1b(40.375, 39.583333333333336));
	add(entities.gardenTree1C(40.09375, 33.625));
	add(entities.gardenLemons1C(40.09375, 33.625));
	add(entities.stableBorderVertical(45, 34.5));
	// Added: 370 / 2062
	add(entities.stableBorderVertical(45, 35.5));
	add(entities.stableBorderVertical(45, 36.5));
	add(entities.stableBorderVertical(45, 39.5));
	add(entities.stableBorderVertical(45, 38.5));
	add(entities.stableBorderVertical(45, 33.5));
	add(entities.stableBorderVertical(45, 37.5));
	add(entities.stableBorderVertical(45, 32.5));
	add(entities.gardenTree2A(47.84375, 32.791666666666664));
	add(entities.gardenTree3A(46.25, 34.333333333333336));
	add(entities.gardenTree1B(47.875, 36.166666666666664));
	// Added: 380 / 2062
	add(entities.gardenTree3C(46.1875, 37.5));
	add(entities.gardenTree3B(47.84375, 39.541666666666664));
	add(entities.gardenBush3(45.65625, 37.083333333333336));
	add(entities.gardenBush1(46.96875, 33.083333333333336));
	add(entities.gardenFlower2B(45.28125, 32.833333333333336));
	add(entities.gardenFlower2C(46.9375, 37.166666666666664));
	add(entities.gardenFlower1A(45.5, 38.083333333333336));
	add(entities.gardenFlower1A(45.78125, 34.416666666666664));
	add(entities.gardenFlower1B(46.5625, 33.708333333333336));
	add(entities.gardenFlower1C(46.96875, 34.708333333333336));
	// Added: 390 / 2062
	add(entities.stableGardenPlantPotato1(47.96875, 34.25));
	add(entities.stableGardenPlantPotato1Flip(45.75, 33.166666666666664));
	add(entities.stableGardenPlantPumpkins1(45.40625, 34.708333333333336));
	add(entities.stableGardenPlantPumpkins2(47.21875, 35.75));
	add(entities.stableGardenPlantPumpkinsGrown(46.8125, 38.5));
	add(entities.stableGardenPlantRadish2(47.09375, 35.125));
	add(entities.stableGardenPlantRadish2(45.3125, 35.666666666666664));
	add(entities.stableGardenPlantRadish2Flip(47.0625, 37.416666666666664));
	add(entities.stableGardenPlantSapling(45.625, 33.458333333333336));
	add(entities.stableBorderVertical(48.84375, 32.5));
	// Added: 400 / 2062
	add(entities.stableBorderVertical(48.84375, 33.5));
	add(entities.stableBorderVertical(48.84375, 34.5));
	add(entities.stableBorderVertical(48.84375, 36.5));
	add(entities.stableBorderVertical(48.84375, 35.5));
	add(entities.stableBorderVertical(48.84375, 38.5));
	add(entities.stableBorderVertical(48.84375, 37.5));
	add(entities.stableBorderVertical(48.84375, 39.5));
	add(entities.gardenFlower2A(48.46875, 32.833333333333336));
	add(entities.gardenFlower1B(48.5, 36.041666666666664));
	add(entities.stableGardenPlantPumpkins3Flip(48.28125, 33.166666666666664));
	// Added: 410 / 2062
	add(entities.benchMetal(51.1875, 32.208333333333336));
	add(entities.benchMetal(51.8125, 32.208333333333336));
	add(entities.stableBorderVertical(54, 32.5));
	add(entities.stableBorderVertical(54, 33.5));
	add(entities.stableBorderVertical(54, 34.5));
	add(entities.stableBorderVertical(54, 35.5));
	add(entities.stableBorderVertical(54, 36.5));
	add(entities.stableBorderVertical(54, 39.5));
	add(entities.stableBorderVertical(54, 38.5));
	add(entities.stableBorderVertical(54, 37.5));
	// Added: 420 / 2062
	add(entities.gardenTree2A(55.25, 32.625));
	add(entities.gardenTree1A(55.25, 35.916666666666664));
	add(entities.gardenTree2C(55.3125, 39.375));
	add(entities.gardenBush3(55.96875, 34.75));
	add(entities.gardenFlower1A(55.84375, 33.125));
	add(entities.gardenFlower1B(54.40625, 36.125));
	add(entities.gardenFlower2B(54.4375, 39.875));
	add(entities.gardenFlower2C(55.96875, 38.666666666666664));
	add(entities.gardenFlower2B(54.4375, 33.125));
	add(entities.gardenFlower1C(54.4375, 37.625));
	// Added: 430 / 2062
	add(entities.stableGardenPlantPotato1(54.75, 36.833333333333336));
	add(entities.stableGardenPlantPumpkins2(54.375, 33.833333333333336));
	add(entities.stableGardenPlantPumpkins4(54.53125, 38.583333333333336));
	add(entities.stableGardenPlantPumpkinsFlower2(54.625, 35.166666666666664));
	add(entities.stableGardenPlantRadish2Flip(55.78125, 36.291666666666664));
	add(entities.stableGardenPlantRadish3(54.375, 34.75));
	add(entities.stablePillarBase(51.5, 37.5));
	add(entities.stablePillar(51.5, 39));
	add(entities.neonStable1(51, 39));
	add(entities.stableBorderVertical(57.84375, 32.5));
	// Added: 440 / 2062
	add(entities.stableBorderVertical(57.84375, 33.5));
	add(entities.stableBorderVertical(57.84375, 34.5));
	add(entities.stableBorderVertical(57.84375, 38.5));
	add(entities.stableBorderVertical(57.84375, 35.5));
	add(entities.stableBorderVertical(57.84375, 39.5));
	add(entities.stableBorderVertical(57.84375, 37.5));
	add(entities.stableBorderVertical(57.84375, 36.5));
	add(entities.gardenTree3B(56.875, 34.083333333333336));
	add(entities.gardenTree1B(56.90625, 37.416666666666664));
	add(entities.gardenBush3(57.3125, 37.208333333333336));
	// Added: 450 / 2062
	add(entities.gardenFlower1C(57.59375, 36.5));
	add(entities.gardenFlower1B(56.21875, 35.125));
	add(entities.stableGardenPlantPotatoGrownFlip(57.40625, 34.5));
	add(entities.stableGardenPlantPumpkins2(57.46875, 37.833333333333336));
	add(entities.stableGardenPlantPumpkins3(56.40625, 36.875));
	add(entities.stableGardenPlantPumpkins3Flip(57.5, 39.958333333333336));
	add(entities.stableGardenPlantPumpkinsFlower3(57.34375, 33));
	add(entities.stableGardenPlantRadish1(56.1875, 33.291666666666664));
	add(entities.stableGardenPlantRadish1Flip(56.21875, 37.958333333333336));
	add(entities.gardenLemons1B(56.90625, 37.416666666666664));
	// Added: 460 / 2062
	add(entities.stableBorderVertical(62, 39.666666666666664));
	add(entities.stableBorderVertical(62, 38.666666666666664));
	add(entities.stableBorderVertical(62, 37.666666666666664));
	add(entities.stableBorderVertical(62, 36.666666666666664));
	add(entities.stableBorderVertical(62, 35.666666666666664));
	add(entities.stableBorderVertical(62, 34.666666666666664));
	add(entities.stableBorderVertical(62, 33.666666666666664));
	add(entities.stableBorderVertical(62, 32.666666666666664));
	add(entities.stableGardenPlantPotatoGrown(62.59375, 33.166666666666664));
	add(entities.stableGardenPlantRadish2Flip(62.53125, 34.125));
	// Added: 470 / 2062
	add(entities.carrot1(63.1875, 33.541666666666664));
	add(entities.gardenTree2C(63.84375, 38.583333333333336));
	add(entities.gardenTree3B(62.875, 36.041666666666664));
	add(entities.gardenBush1(63.59375, 37.458333333333336));
	add(entities.gardenBush3(63.25, 34.5));
	add(entities.gardenBush3(62.65625, 39.25));
	add(entities.gardenFlower2C(63.1875, 34.375));
	add(entities.gardenFlower1C(63, 37));
	add(entities.stableGardenPlantPumpkinsGrown(63.8125, 35.583333333333336));
	add(entities.stableGardenPlantPumpkins3(62.53125, 37.791666666666664));
	// Added: 480 / 2062
	add(entities.carrot1b(62.40625, 35.541666666666664));
	add(entities.gardenTree3A(63.875, 34.166666666666664));
	add(entities.stableWallHalf(66, 36));
	add(entities.stableWallTopSide(64.75, 38));
	add(entities.stableWallHalfLeft1(65, 36));
	add(entities.stableWallTopMiddleSideLeft(64.75, 36));
	add(entities.gardenFlower2C(64.28125, 39.416666666666664));
	add(entities.stableGardenPlantPumpkins3Flip(64.03125, 32.875));
	add(entities.stableGardenPlantPumpkins2(64.1875, 34.5));
	add(entities.carrot2b(64.65625, 37.5));
	// Added: 490 / 2062
	add(entities.stableWallTopSide(64.75, 34));
	add(entities.stableSchoolSit(66.4375, 34.166666666666664));
	add(entities.barrel2blue(65.40625, 32.458333333333336));
	add(entities.barrel2blue(65.5625, 33.208333333333336));
	add(entities.barrel1blueTall(65.46875, 32.458333333333336));
	add(entities.neonStable3(64.625, 38));
	add(entities.neonStable3(64.625, 33));
	add(entities.stableWallHalf(69, 36));
	add(entities.crate1B(71.09375, 34.541666666666664));
	// Added: 500 / 2062
	add(entities.crate1B(71.09375, 35.541666666666664));
	add(entities.crate3BSide(71.90625, 34.625));
	add(entities.woodenpalette2(70.4375, 33.66));
	add(entities.woodenpalette1(70.4375, 35.66));
	add(entities.woodenpalette1(71.6875, 35.66));
	add(entities.woodenpalette2(71.6875, 33.66));
	add(entities.benchtableTable(68.625, 35.458333333333336));
	add(entities.water1Tall(68.09375, 35.916666666666664));
	add(entities.stableSchoolSit(68.3125, 33));
	add(entities.stableWallHalf(72, 36));
	// Added: 510 / 2062
	add(entities.stableWallHalfSingle(75, 36));
	add(entities.crate3A(75.03125, 35.708333333333336));
	add(entities.gardenPochva3(75.25, 35));
	add(entities.crate1B(72.03125, 35.541666666666664));
	add(entities.gardenLeika3(72.5625, 34.708333333333336));
	add(entities.stableWallHalfRight1(76, 36));
	add(entities.stableWallTopCorner4(77, 36));
	add(entities.stableWallTopSide(77, 34));
	add(entities.crate1A(76.375, 34.5));
	add(entities.crate1A(76.15625, 35.833333333333336));
	// Added: 520 / 2062
	add(entities.crateCover1(76.15625, 35.833333333333336));
	add(entities.crateCover3(76.375, 34.5));
	add(entities.stableFurnitureCabinetMetalLeft(76.625, 33.541666666666664));
	add(entities.stableWallMiddle2(77, 36));
	add(entities.stableWallNoCover(11, 44));
	add(entities.stableWallTopCorner1(11.75, 43));
	add(entities.stableWallTopCorner4(11.75, 44));
	add(entities.stableWallTopCorner1(11, 44));
	add(entities.stableWallTopSide(11, 47));
	// Added: 530 / 2062
	add(entities.neonStable2(11.34375, 46));
	add(entities.stableWallNoCover(12, 43));
	add(entities.stableWallNoCover(13, 43));
	add(entities.stableWallNoCover(15, 42));
	add(entities.stableWallNoCover(14, 42));
	add(entities.stableWallTopCorner1(13.75, 42));
	add(entities.stableWallTopCorner1(15.75, 41));
	add(entities.stableWallTopCorner4(13.75, 43));
	add(entities.stableWallTopCorner4(15.75, 42));
	add(entities.stablePoolWatertile(14, 44));
	// Added: 540 / 2062
	add(entities.stablePoolDivingBoard(13.125, 47.625));
	add(entities.stableDrain2(13.59375, 44.791666666666664));
	add(entities.posterPoolTall(15, 42));
	add(entities.posterholder(15, 42));
	add(entities.stablePoolNotes2(13, 43));
	add(entities.stablePoolNotes1(12, 43));
	add(entities.stablePoolWatertileLeft(15, 44));
	add(entities.stableWallLongNoCover(16, 41));
	add(entities.stableWallLongNoCover(19, 41));
	add(entities.stablePoolWatertile(16, 43));
	// Added: 550 / 2062
	add(entities.stablePoolWatertile(17, 43));
	add(entities.stablePoolWatertile(18, 43));
	add(entities.stablePoolWatertile(19, 43));
	add(entities.stablePoolLadder(17.0625, 43.75));
	add(entities.locker1metalside(16.3125, 41.666666666666664));
	add(entities.locker2metal(16.9375, 41.5));
	add(entities.locker2metal(17.5625, 41.5));
	add(entities.locker1metal(18.8125, 41.5));
	add(entities.locker2metal(19.4375, 41.5));
	add(entities.locker1metal(18.1875, 41.5));
	// Added: 560 / 2062
	add(entities.stableDrain1(16.40625, 42.958333333333336));
	add(entities.stablePipesVentilationCorner2(16.25, 41));
	add(entities.stablePipesHorizontal2(17.03125, 41.25));
	add(entities.stablePipesVentilationCorner1(18.84375, 41));
	add(entities.stablePipesVentilation2(17.84375, 41));
	add(entities.neonStable1(17, 41));
	add(entities.stableWallLongNoCover(22, 41));
	add(entities.stablePoolWatertile(20, 43));
	add(entities.stablePoolWatertile(21, 43));
	add(entities.stablePoolWatertile(22, 43));
	// Added: 570 / 2062
	add(entities.stablePoolWatertile(23, 43));
	add(entities.locker1metal(23.5625, 41.5));
	add(entities.clock2(21.46875, 41));
	add(entities.stablePoolHooks(22, 41));
	add(entities.stablePoolHooks(20, 41));
	add(entities.benchMetalLong(21.53125, 41));
	add(entities.stablePoolTowel3(21.9375, 41));
	add(entities.stablePoolTowel1Tall(20.21875, 41));
	add(entities.stablePoolTowel2Tall(22.78125, 41));
	add(entities.neonStable1(21, 41));
	// Added: 580 / 2062
	add(entities.stableWallNoCover(25, 41));
	add(entities.stableWallLeftNoCover(27, 42));
	add(entities.stableWallTopCorner2(27, 41));
	add(entities.stableWallTopCorner3(27, 42));
	add(entities.stablePoolWatertile(24, 43));
	add(entities.stablePoolWatertile(25, 43));
	add(entities.stablePoolWatertile(26, 43));
	add(entities.stablePoolLadder(25.125, 43.75));
	add(entities.locker2metal(24.15625, 41.5));
	add(entities.locker1metal(24.78125, 41.5));
	// Added: 590 / 2062
	add(entities.locker1metal(26.03125, 41.5));
	add(entities.locker1metal(25.40625, 41.5));
	add(entities.locker1metalside(26.65625, 41.666666666666664));
	add(entities.stablePoolKrug1(27.71875, 44.125));
	add(entities.stableDrain1(26.625, 42.958333333333336));
	add(entities.stablePoolPuddle2(24.375, 42.833333333333336));
	add(entities.stablePoolWatertileRight(27, 44));
	add(entities.stableWallNoBordersNoCover(26, 41));
	add(entities.neonStable1(25, 41));
	add(entities.stableWallLeftNoCover(29, 43));
	// Added: 600 / 2062
	add(entities.stableWallLeftNoCover(31, 44));
	add(entities.stableWallTopCorner2(29, 42));
	add(entities.stableWallTopCorner2(31, 43));
	add(entities.stableWallTopCorner3(31, 44));
	add(entities.stableWallTopCorner3(29, 43));
	add(entities.stableWallTopCorner2(31.75, 44));
	add(entities.stableWallTopSide(31.75, 47));
	add(entities.stableDrain2(29.4375, 44.791666666666664));
	add(entities.posterPoolTall(28, 42));
	add(entities.posterholder(28, 42));
	// Added: 610 / 2062
	add(entities.stablePipes3(29, 43));
	add(entities.stablePipes4(30, 43));
	add(entities.stablePoolWatertile(28, 44));
	add(entities.stableWallNoBordersNoCover(28, 42));
	add(entities.stableWallNoBordersNoCover(30, 43));
	add(entities.neonStable3(31.625, 46));
	add(entities.stableWallTopSide(38, 46));
	add(entities.stableWallTopSide(38, 43));
	add(entities.stableWallTopSide(38, 40));
	add(entities.gardenTree3C(39.0625, 45.5));
	// Added: 620 / 2062
	add(entities.gardenBush1(39.96875, 47.125));
	add(entities.gardenBush2(38.6875, 42.708333333333336));
	add(entities.gardenBush3(39.59375, 40.625));
	add(entities.gardenFlower2C(38.59375, 45.125));
	add(entities.gardenFlower1A(39.78125, 47.833333333333336));
	add(entities.gardenFlower1B(39.9375, 45.5));
	add(entities.stableGardenPlantPumpkinsGrown(39.125, 43.958333333333336));
	add(entities.stableGardenPlantPumpkinsFlower1(38.4375, 46.333333333333336));
	add(entities.stableGardenPlantRadish3(38.375, 43.375));
	add(entities.stableGardenPlantPotatoGrownFlip(39.59375, 42.291666666666664));
	// Added: 630 / 2062
	add(entities.gardenTree2B(38.96875, 40.875));
	add(entities.neonStable2(38.34375, 44));
	add(entities.stableBorderCorner3(40.84375, 47.666666666666664));
	add(entities.stableBorderVertical(40.84375, 46.666666666666664));
	add(entities.stableBorderVertical(40.84375, 45.666666666666664));
	add(entities.stableBorderVertical(40.84375, 44.666666666666664));
	add(entities.stableBorderVertical(40.84375, 43.666666666666664));
	add(entities.stableBorderVertical(40.84375, 42.666666666666664));
	add(entities.stableBorderVertical(40.84375, 41.666666666666664));
	add(entities.stableBorderVertical(40.84375, 40.666666666666664));
	// Added: 640 / 2062
	add(entities.gardenTree2C(40.28125, 43.25));
	add(entities.gardenFlower2B(40.3125, 43.208333333333336));
	add(entities.gardenFlower2C(40.65625, 40.5));
	add(entities.stableGardenPlantPumpkins1(40.34375, 40.666666666666664));
	add(entities.stableGardenPlantPumpkinsFlower2(40.5625, 45.875));
	add(entities.stableGardenPlantPumpkinsFlower4(40.4375, 41.916666666666664));
	add(entities.stableGardenPlantRadish2(40.40625, 44.416666666666664));
	add(entities.gardenTree2C(40.25, 47.416666666666664));
	add(entities.stableBorderCorner3(45, 43.5));
	add(entities.stableBorderVertical(45, 40.5));
	// Added: 650 / 2062
	add(entities.stableBorderVertical(45, 41.5));
	add(entities.stableBorderVertical(45, 42.5));
	add(entities.stableBorderHorizontal(46, 44.375));
	add(entities.stableBorderHorizontal(47, 44.375));
	add(entities.gardenTree1B(46.15625, 40.75));
	add(entities.gardenTree1B(46.21875, 44.083333333333336));
	add(entities.gardenTree3B(47.8125, 42.833333333333336));
	add(entities.gardenBush1(46.6875, 43.75));
	add(entities.gardenFlower2B(45.25, 41.458333333333336));
	add(entities.gardenFlower2B(47.84375, 43.875));
	// Added: 660 / 2062
	add(entities.gardenFlower2A(46.9375, 40.041666666666664));
	add(entities.gardenFlower2C(45.65625, 43.416666666666664));
	add(entities.stableGardenPlantPotato1(45.9375, 41.583333333333336));
	add(entities.stableGardenPlantPumpkins3(45.4375, 40.208333333333336));
	add(entities.stableGardenPlantPumpkinsFlower1(47.28125, 42.083333333333336));
	add(entities.stableGardenPlantPumpkinsFlower4(45.71875, 44.291666666666664));
	add(entities.stableGardenPlantRadish2(45.28125, 42.208333333333336));
	add(entities.stableGardenPlantRadish2(46.59375, 40.375));
	add(entities.stableBorderCorner4(48, 43.5));
	add(entities.stableBorderVertical(48.84375, 40.5));
	// Added: 670 / 2062
	add(entities.stableBorderVertical(48.84375, 41.5));
	add(entities.stableBorderVertical(48.84375, 42.5));
	add(entities.gardenFlower1A(48, 40.791666666666664));
	add(entities.stableGardenPlantPotato1Flip(48.40625, 43.125));
	add(entities.stableGardenPlantPumpkins2(48.3125, 41.791666666666664));
	add(entities.benchMetal(51.15625, 43));
	add(entities.benchMetal(51.78125, 43));
	add(entities.stableBorderCorner3(54, 43.5));
	add(entities.stableBorderVertical(54, 40.5));
	add(entities.stableBorderVertical(54, 41.5));
	// Added: 680 / 2062
	add(entities.stableBorderVertical(54, 42.5));
	add(entities.stableBorderHorizontal(55, 44.375));
	add(entities.gardenTree3C(55.28125, 42.666666666666664));
	add(entities.gardenBush3(54.65625, 43.5));
	add(entities.gardenBush3(55.5, 40.166666666666664));
	add(entities.gardenFlower2A(55.28125, 44.166666666666664));
	add(entities.stableGardenPlantPotatoGrown(54.71875, 41.208333333333336));
	add(entities.stableGardenPlantPumpkins3(55.6875, 42.125));
	add(entities.stableGardenPlantRadish1(54.53125, 42.083333333333336));
	add(entities.stableBorderVertical(57.84375, 40.5));
	// Added: 690 / 2062
	add(entities.stableBorderVertical(57.84375, 41.5));
	add(entities.stableBorderVertical(57.84375, 42.5));
	add(entities.stableBorderHorizontal(56, 44.375));
	add(entities.stableBorderCorner4(57, 43.5));
	add(entities.gardenTree3B(56.8125, 44.083333333333336));
	add(entities.gardenTree3B(56.875, 40.791666666666664));
	add(entities.gardenFlower1C(57.625, 41.625));
	add(entities.gardenFlower1C(56.15625, 41.083333333333336));
	add(entities.stableGardenPlantPotatoGrown(57.34375, 43.666666666666664));
	add(entities.stableGardenPlantPumpkins1(56, 43.375));
	// Added: 700 / 2062
	add(entities.stableGardenPlantRadish1Flip(56.0625, 43.916666666666664));
	add(entities.stableGardenPlantRadish3(57.1875, 41.083333333333336));
	add(entities.stableGardenPlantSapling(57.28125, 44.375));
	add(entities.stableBorderCorner4(61.15625, 47.666666666666664));
	add(entities.stableBorderVertical(62, 46.666666666666664));
	add(entities.stableBorderVertical(62, 45.666666666666664));
	add(entities.stableBorderVertical(62, 44.666666666666664));
	add(entities.stableBorderVertical(62, 43.666666666666664));
	add(entities.stableBorderVertical(62, 42.666666666666664));
	add(entities.stableBorderVertical(62, 41.666666666666664));
	// Added: 710 / 2062
	add(entities.stableBorderVertical(62, 40.666666666666664));
	add(entities.gardenTree1C(62.78125, 45.5));
	add(entities.gardenTree3B(63.9375, 43.208333333333336));
	add(entities.gardenBush2(62.78125, 47.666666666666664));
	add(entities.gardenFlower1A(62.5625, 40.416666666666664));
	add(entities.gardenFlower2A(63.4375, 43));
	add(entities.gardenFlower2C(62.4375, 45.916666666666664));
	add(entities.stableGardenPlantRadish2(62.78125, 44.416666666666664));
	add(entities.stableGardenPlantRadish1(62.375, 41.333333333333336));
	add(entities.stableGardenPlantPumpkinsFlower3(62.5, 43.083333333333336));
	// Added: 720 / 2062
	add(entities.stableGardenPlantPumpkinsFlower2(63.5625, 43.791666666666664));
	add(entities.stableGardenPlantPumpkins4(63.75, 45.208333333333336));
	add(entities.stableGardenPlantPumpkins3Flip(63.78125, 40.041666666666664));
	add(entities.stableGardenPlantPotato1(63, 42.125));
	add(entities.stableGardenPlantPotatoGrown(62.75, 47));
	add(entities.carrot4(63.15625, 43.333333333333336));
	add(entities.gardenTree1A(62.84375, 41.125));
	add(entities.gardenLemons1C(62.78125, 45.5));
	add(entities.stableWallTopSide(64.75, 46));
	add(entities.stableWallTopSide(64.75, 44));
	// Added: 730 / 2062
	add(entities.gardenBush1(64.21875, 44.625));
	add(entities.gardenFlower1B(64.59375, 46.208333333333336));
	add(entities.stableGardenPlantPumpkinsFlower2(64.53125, 42.083333333333336));
	add(entities.carrot4(64.78125, 40.666666666666664));
	add(entities.stableWallTopSide(64.75, 41));
	add(entities.neonStable3(64.625, 43.958333333333336));
	add(entities.stableWallNoCover(71, 44));
	add(entities.stableWallTopCorner1(71, 44));
	add(entities.stableWallTopSide(71, 47));
	add(entities.stableWallTopCorner1(71.75, 43));
	// Added: 740 / 2062
	add(entities.stableWallTopCorner4(71.75, 44));
	add(entities.stableRailingFrontEntranceLeft(71, 45));
	add(entities.stableLabCabinet(71.28125, 46.083333333333336));
	add(entities.neonStable2(71.34375, 46));
	add(entities.stableWallNoCover(74, 42));
	add(entities.stableWallNoCover(73, 43));
	add(entities.stableWallNoCover(72, 43));
	add(entities.stableWallNoCover(75, 42));
	add(entities.stableWallTopCorner1(73.75, 42));
	add(entities.stableWallTopCorner1(75.75, 41));
	// Added: 750 / 2062
	add(entities.stableWallTopCorner4(73.75, 43));
	add(entities.stableWallTopCorner4(75.75, 42));
	add(entities.stableRailingFrontMiddle(72, 45));
	add(entities.stableRailingFrontMiddle(73, 45));
	add(entities.stableRailingFrontMiddle(74, 45));
	add(entities.stableRailingFrontMiddle(75, 45));
	add(entities.stableLabCabinetHanging(74.125, 42));
	add(entities.stableLabCabinetHanging(72.125, 43));
	add(entities.stableLabCabinet(73.65625, 46.083333333333336));
	add(entities.table1metalstableonly(72.09375, 43.5));
	// Added: 760 / 2062
	add(entities.table1metalstableonly(72.96875, 43.5));
	add(entities.table1metalstableonly(74.09375, 42.5));
	add(entities.table1metalstableonly(74.96875, 42.5));
	add(entities.stableWallLongNoCover(76, 41));
	add(entities.stableWallLongNoCover(79, 41));
	add(entities.stableRailingFrontLeft(76, 46));
	add(entities.stableRailingFrontLeft1(79, 47));
	add(entities.stableRailingFrontMiddle(78, 46));
	add(entities.stableRailingFrontMiddle(77, 46));
	add(entities.stableLabShelf(79.78125, 41.125));
	add(entities.stableLabShelf(76.1875, 47.166666666666664));
	add(entities.stableLabShelf(78.09375, 47.166666666666664));
	add(entities.stableLabPotion1Yellow(79.40625, 47.208333333333336));
	add(entities.stableLabShelfStuff(76.46875, 47.208333333333336));
	// Added: 780 / 2062
	add(entities.neonStable1(79, 41));
	add(entities.stableWallLongNoCover(82, 41));
	add(entities.stableRailingFrontRight1(83, 47));
	add(entities.stableRailingFrontLeft2(80, 46));
	add(entities.stableRailingFrontRight2(83, 46));
	add(entities.stableLabTable(83.75, 44.083333333333336));
	add(entities.stableLabShelf(81.5625, 41.125));
	// Added: 790 / 2062
	add(entities.stableLabShelf(83.1875, 47.166666666666664));
	add(entities.stableLabPotion2Red(81.6875, 41.125));
	add(entities.stableLabShelfStuff(81.8125, 41.125));
	add(entities.stableStairsVertical3(80.03125, 44.958333333333336));
	add(entities.neonStable1(83, 41));
	add(entities.stableWallNoCover(85, 41));
	add(entities.stableWallTopCorner2(87, 41));
	add(entities.stableWallTopCorner3(87, 42));
	add(entities.stableRailingFrontRight(86, 46));
	add(entities.stableRailingFrontMiddle(85, 46));
	// Added: 800 / 2062
	add(entities.stableRailingFrontMiddle(84, 46));
	add(entities.stableRailingFrontMiddle(87, 45));
	add(entities.stableLabCabinetHanging(87.125, 42));
	add(entities.stableLabShelf(85.09375, 47.166666666666664));
	add(entities.table1metal(87.5625, 45.791666666666664));
	add(entities.table1metal(87.5625, 46.791666666666664));
	add(entities.terminal1diag2(84.28125, 44.916666666666664));
	add(entities.stableLabGoggles(87.25, 46.791666666666664));
	add(entities.stableLibraryBook1Tall(87.59375, 45.791666666666664));
	add(entities.flowerpot1(87.40625, 46.083333333333336));
	// Added: 810 / 2062
	add(entities.bowlBlueTall(84.625, 44.416666666666664));
	add(entities.teapot1(85.71875, 44.125));
	add(entities.stableWallLeftNoCover(87, 42));
	add(entities.stableWallNoBordersNoCover(86, 41));
	add(entities.stablePowerArtTable(87.03125, 42.041666666666664));
	add(entities.stableLabWhiteboard(85.21875, 41.208333333333336));
	add(entities.stableWallTopCorner2(89, 42));
	add(entities.stableWallTopCorner2(91, 43));
	add(entities.stableWallTopCorner3(89, 43));
	add(entities.stableWallTopCorner3(91, 44));
	// Added: 820 / 2062
	add(entities.stableWallTopCorner2(91.75, 44));
	add(entities.stableWallTopSide(91.75, 47));
	add(entities.stableRailingFrontEntranceRight(91, 45));
	add(entities.stableRailingFrontMiddle(88, 45));
	add(entities.stableRailingFrontMiddle(90, 45));
	add(entities.stableRailingFrontMiddle(89, 45));
	add(entities.stableLabCabinetHanging(89.125, 43));
	add(entities.table1metal(88.4375, 45.791666666666664));
	add(entities.table1metal(90.375, 45.791666666666664));
	add(entities.table1metal(91.25, 45.791666666666664));
	// Added: 830 / 2062
	add(entities.table1metal(91.25, 46.791666666666664));
	add(entities.terminal1leftTall(90.90625, 47.083333333333336));
	add(entities.terminal1downTall(88.4375, 46.833333333333336));
	add(entities.stableSchoolSit(88.78125, 46.875));
	add(entities.stableSchoolSit(90.0625, 46.875));
	add(entities.mug1Tall1(91.3125, 47.875));
	add(entities.stableLabPencil2(90.0625, 46.5));
	add(entities.clipboardLying(90.3125, 46.791666666666664));
	add(entities.bowlBlueTall(90.96875, 45.833333333333336));
	add(entities.stableWallLeftNoCover(89, 43));
	// Added: 840 / 2062
	add(entities.stableWallLeftNoCover(91, 44));
	add(entities.stableWallNoBordersNoCover(88, 42));
	add(entities.stableWallNoBordersNoCover(90, 43));
	add(entities.crate1A(90.5, 44.166666666666664));
	add(entities.cardboardbox(89.4375, 44.125));
	add(entities.toolboxFull(90.625, 44.708333333333336));
	add(entities.stableLabGoggles(89.46875, 44.208333333333336));
	add(entities.neonStable3(91.625, 46));
	// Added: 850 / 2062

	add(entities.stableWallHalfSideMiddle(11.75, 53));
	add(entities.stableWallTopCorner3(11, 52));
	add(entities.stableWallTopSide(11, 50));
	add(entities.stableWallHalfLeftCorner1(11, 52));
	// Added: 860 / 2062
	add(entities.neonStable2(11.34375, 50));
	add(entities.stableWallHalfSideMiddle(15.75, 55));
	add(entities.stableWallHalfSingle(15, 54));
	add(entities.stableWallHalfSingle(14, 54));
	add(entities.stableWallHalfSingle(12, 53));
	add(entities.stableWallHalfSingle(13, 53));
	add(entities.stableWallHalfSideMiddle(13.75, 54));
	add(entities.stablePoolSignWetFloor(13.3125, 49.375));
	add(entities.stablePoolPuddle1(12.75, 48.458333333333336));
	// Added: 870 / 2062
	add(entities.stablePoolPuddle2(13.09375, 48.333333333333336));
	add(entities.stableDrain2(13.59375, 49.791666666666664));
	add(entities.stableWallHalfSideCornerLeft(13.75, 53));
	add(entities.stableWallHalfSideCornerLeft(15.75, 54));
	add(entities.stableWall(18, 55));
	add(entities.stableWall(19, 55));
	add(entities.stableWallHalfSingle(16, 55));
	add(entities.stableWallTopMiddleTop(17.75, 55));
	add(entities.cctv2(18.375, 55));
	add(entities.stableDrain1(16.40625, 52));
	// Added: 880 / 2062
	add(entities.stableWallHalfRight2(17, 55));
	add(entities.stablePipes1(18.9375, 55));
	add(entities.neonStable1(19, 55));
	add(entities.stableWall(23, 55));
	add(entities.medkitWall2(23.5, 55));
	add(entities.neonStable1(23, 55));
	add(entities.stableWallHalfSingle(26, 55));
	add(entities.stableWallHalfSideMiddleLeft(27, 55));
	add(entities.stableWallHalfSingle(27, 54));
	// Added: 890 / 2062
	add(entities.stableWallTopMiddleTop(25, 55));
	add(entities.extinguisher1wallmount(24.5, 55));
	add(entities.extinguisher1wallmountGlass(24.5, 55));
	add(entities.stableDrain1(26.625, 52));
	add(entities.stableWallHalfSideCornerRight(27, 54));
	add(entities.stableWallHalfLeft2(25, 55));
	add(entities.stableWallNoBorders(24, 55));
	add(entities.stableWallHalfSingle(28, 54));
	add(entities.stableWallHalfSingle(29, 53));
	add(entities.stableWallHalfSingle(30, 53));
	// Added: 900 / 2062
	add(entities.stableWallHalfSideMiddleLeft(29, 54));
	add(entities.stableWallHalfSideMiddleLeft(31, 53));
	add(entities.stableWallTopCorner4(31.75, 52));
	add(entities.stableWallTopSide(31.75, 50));
	add(entities.stableDrain2(29.4375, 49.791666666666664));
	add(entities.stableWallHalfRightCorner1(31, 52));
	add(entities.stableWallHalfSideCornerRight(29, 53));
	add(entities.neonStable3(31.625, 50));
	add(entities.gardenTree1B(39.21875, 49.75));
	add(entities.gardenBush2(39.40625, 50.333333333333336));
	// Added: 910 / 2062
	add(entities.gardenFlower2B(38.59375, 50.166666666666664));
	add(entities.stableWallHalf(39, 51));
	add(entities.elevatorFloor(39.5, 54.75));
	add(entities.stableWallHalfLeft1(38, 51));
	add(entities.stableWallTopCorner3(38, 51));
	add(entities.stableWallTopSide(38, 49));
	add(entities.stableGardenPlantRadish2Flip(39.6875, 48.25));
	add(entities.carrot2b(39.5625, 49.041666666666664));
	add(entities.carrot1b(38.625, 48.333333333333336));
	add(entities.neonStable2(38.34375, 49));
	// Added: 920 / 2062
	add(entities.gardenLemons1B(39.21875, 49.75));
	add(entities.gardenTree2A(42.5625, 49.666666666666664));
	add(entities.gardenBush2(43.59375, 49.583333333333336));
	add(entities.gardenBush3(41.5625, 50.416666666666664));
	add(entities.gardenFlower2A(40.15625, 49.458333333333336));
	add(entities.stableWallHalf(42, 51));
	add(entities.stableBorderHorizontal(42.84375, 48.541666666666664));
	add(entities.stableBorderHorizontal(41.84375, 48.541666666666664));
	add(entities.stableBorderHorizontal(43.84375, 48.541666666666664));
	add(entities.gardenFlower1A(41.90625, 49.625));
	// Added: 930 / 2062
	add(entities.stableGardenPlantRadish3(41.40625, 49.375));
	add(entities.stableGardenPlantRadish2Flip(43.6875, 49.958333333333336));
	add(entities.gardenLemons2A(42.5625, 49.666666666666664));
	add(entities.gardenTree2C(44.78125, 50.416666666666664));
	add(entities.gardenBush2(46.6875, 50.666666666666664));
	add(entities.gardenFlower1A(47.46875, 51.875));
	add(entities.gardenFlower1A(45.6875, 49.25));
	add(entities.gardenFlower2A(44.1875, 50.583333333333336));
	add(entities.stableWallTopCorner2(45.75, 51));
	add(entities.stableWallTopSide(45.75, 54));
	// Added: 940 / 2062
	add(entities.stableWallTopCorner1(47.75, 55));
	add(entities.stableWallHalfRight2(45, 51));
	add(entities.stableBorderHorizontal(47, 48.541666666666664));
	add(entities.stableBorderHorizontal(46, 48.541666666666664));
	add(entities.stableBorderHorizontal(44.84375, 48.541666666666664));
	add(entities.gardenTree2B(47.4375, 49.75));
	add(entities.gardenTree2C(47, 53));
	add(entities.gardenFlower2B(46.5625, 54.375));
	add(entities.stableGardenPlantRadish3(46.15625, 51.708333333333336));
	add(entities.stableGardenPlantRadish1(46.5625, 49.583333333333336));
	// Added: 950 / 2062
	add(entities.carrot4(47.5, 53.375));
	add(entities.carrot2b(46.0625, 50.291666666666664));
	add(entities.gardenBush2(46.5625, 54.5));
	add(entities.gardenPochva2(46.375, 55.33));
	add(entities.neonStable2(46.09375, 53));
	add(entities.stableWall(49, 54));
	add(entities.stableWall(48, 55));
	add(entities.stableWallTopCorner1(48.75, 54));
	add(entities.stableWallTopCorner4(48.75, 55));
	// Added: 960 / 2062
	add(entities.stableBorderCorner2(48, 48.541666666666664));
	add(entities.stableBorderVertical(48.84375, 50.5));
	add(entities.stableBorderVertical(48.84375, 51.5));
	add(entities.stableBorderVertical(48.84375, 52.5));
	add(entities.stableBorderVertical(48.84375, 49.5));
	add(entities.cctv2(48.375, 55));
	add(entities.medkitWall1(48.5, 55));
	add(entities.stablePipes3(49.0625, 54));
	add(entities.stableGardenPlantSapling(48.21875, 50.5));
	add(entities.stableGardenPlantRadish3(48.15625, 51.625));
	// Added: 970 / 2062
	add(entities.stableGardenPlantPotato1Flip(48.125, 49.666666666666664));
	add(entities.carrot3(48.09375, 54.625));
	add(entities.stableWallTopCorner2(55, 55));
	add(entities.gardenFlower1B(54.59375, 50.958333333333336));
	add(entities.gardenFlower2A(55.96875, 52.291666666666664));
	add(entities.cctv1(54.25, 55));
	add(entities.stableWallTopCorner3(54, 55));
	add(entities.stableWallTopCorner2(54, 54));
	add(entities.stableWallNoBorders(53, 54));
	add(entities.stableWallLeft2(54, 55));
	// Added: 980 / 2062
	add(entities.stableBorderCorner1(54, 48.541666666666664));
	add(entities.stableBorderHorizontal(55, 48.541666666666664));
	add(entities.stableBorderVertical(54, 49.5));
	add(entities.stableBorderVertical(54, 50.5));
	add(entities.stableBorderVertical(54, 51.5));
	add(entities.stableBorderVertical(54, 52.5));
	add(entities.extinguisher1wallmount(54.53125, 55));
	add(entities.extinguisher1wallmountGlass(54.53125, 55));
	add(entities.gardenTree1B(55.65625, 49.833333333333336));
	add(entities.stableGardenPlantRadish2Flip(54.8125, 49.583333333333336));
	// Added: 990 / 2062
	add(entities.stableGardenPlantRadish1(55.40625, 53.375));
	add(entities.stableGardenPlantPotatoGrownFlip(55.15625, 50.791666666666664));
	add(entities.carrot4(55.4375, 54.208333333333336));
	add(entities.carrot4(54.875, 51.416666666666664));
	add(entities.trashCan7(55.9375, 54.875));
	add(entities.gardenLemons1B(55.65625, 49.833333333333336));
	add(entities.gardenTree1C(58.34375, 50.375));
	add(entities.gardenBush1(57.0625, 49.583333333333336));
	add(entities.gardenBush2(59.3125, 50.375));
	// Added: 1000 / 2062
	add(entities.gardenFlower1B(56.5, 49.166666666666664));
	add(entities.gardenFlower2A(59.5625, 49.375));
	add(entities.stableWallHalf(58, 51));
	add(entities.stableWallTopCorner1(57, 51));
	add(entities.stableWallTopSide(57, 54));
	add(entities.stableWallHalfLeft2(57, 51));
	add(entities.stableBorderHorizontal(59.09375, 48.541666666666664));
	add(entities.stableBorderHorizontal(58.09375, 48.541666666666664));
	add(entities.stableBorderHorizontal(57.09375, 48.541666666666664));
	add(entities.stableBorderHorizontal(56, 48.541666666666664));
	// Added: 1010 / 2062
	add(entities.gardenTree3A(56, 53));
	add(entities.gardenFlower1C(56.5, 54.208333333333336));
	add(entities.stableGardenPlantRadish3(56.5, 52.333333333333336));
	add(entities.stableGardenPlantPumpkins1(58.6875, 49.458333333333336));
	add(entities.carrot2b(56.625, 54.958333333333336));
	add(entities.gardenBush3(56.1875, 55.584));
	add(entities.neonStable3(56.875, 53));
	add(entities.gardenLemons1C(58.34375, 50.375));
	add(entities.gardenTree3B(60.3125, 49.625));
	add(entities.gardenTree2A(62.5625, 50.166666666666664));
	// Added: 1020 / 2062
	add(entities.gardenBush2(63.625, 49.583333333333336));
	add(entities.gardenBush3(61.25, 49.541666666666664));
	add(entities.gardenFlower2A(63.3125, 50.25));
	add(entities.gardenFlower2B(60.84375, 50.583333333333336));
	add(entities.stableWallHalf(61, 51));
	add(entities.elevatorFloor(63.5, 54.75));
	add(entities.stableBorderHorizontal(60.09375, 48.541666666666664));
	add(entities.apple2(62.8125, 49.708333333333336));
	add(entities.gardenTree3A(63.84375, 48.458333333333336));
	add(entities.gardenLemons2A(62.5625, 50.166666666666664));
	// Added: 1030 / 2062
	add(entities.gardenFlower1B(64.5625, 49.541666666666664));
	add(entities.stableWallHalfRight1(64, 51));
	add(entities.stableWallTopSide(64.75, 49));
	add(entities.stableWallTopCorner4(64.75, 51));
	add(entities.carrot2b(64.09375, 49.916666666666664));
	add(entities.neonStable3(64.625, 49));
	add(entities.stableWallTopCorner3(71, 52));
	add(entities.stableWallTopSide(71, 50));
	add(entities.stableWallHalfSideMiddle(71.75, 53));
	add(entities.stableWallHalfLeftCorner1(71, 52));
	// Added: 1040 / 2062
	add(entities.neonStable2(71.34375, 50));
	add(entities.stableWallHalfSingle(74, 54));
	add(entities.stableWallHalfSingle(73, 53));
	add(entities.stableWallHalfSingle(72, 53));
	add(entities.stableWallHalfSideMiddle(73.75, 54));
	add(entities.stableWallHalfSideMiddle(75.75, 55));
	add(entities.stableWallHalfSingle(75, 54));
	add(entities.stableLabTable(72.90625, 49.125));
	add(entities.stableLabPotion4Green(73.125, 49.333333333333336));
	add(entities.stableLabPotionMixing(73.71875, 49.333333333333336));
	// Added: 1050 / 2062
	add(entities.clipboardHanging(73.1875, 49.375));
	add(entities.stableWallHalfSideCornerLeft(73.75, 53));
	add(entities.stableWallHalfSideCornerLeft(75.75, 54));
	add(entities.stableWall(78, 55));
	add(entities.stableWall(79, 55));
	add(entities.stableWallHalfSingle(76, 55));
	add(entities.stableWallTopMiddleTop(77.75, 55));
	add(entities.stableLabTable(76.96875, 51.916666666666664));
	add(entities.stableLabTable(76.96875, 49.125));
	add(entities.stableLabPotion2Green(78.03125, 52));
	// Added: 1060 / 2062
	add(entities.stableLabPotion1Red(77.03125, 51.916666666666664));
	add(entities.stableLabPotion3Yellow(77.375, 52.25));
	add(entities.stableLabGorelka(78.625, 52));
	add(entities.stableLabMicroscope(78.78125, 49.625));
	add(entities.stableLabMicroscope(77.21875, 49.125));
	add(entities.clipboardLying(78.59375, 50.5));
	add(entities.stableLabPencil(78.625, 49.208333333333336));
	add(entities.extinguisher1wallmount(78.5, 55));
	add(entities.extinguisher1wallmountGlass(78.5, 55));
	add(entities.medkitWall2(79.5, 55));
	// Added: 1070 / 2062
	add(entities.stableWallHalfRight2(77, 55));
	add(entities.neonStable1(79, 55));
	add(entities.stableWall(83, 55));
	add(entities.neonStable1(83, 55));
	add(entities.stableWallHalfSingle(87, 54));
	add(entities.stableWallHalfSideMiddleLeft(87, 55));
	add(entities.stableWallHalfSingle(86, 55));
	add(entities.stableWallTopMiddleTop(85, 55));
	add(entities.cctv1(84.25, 55));
	add(entities.stableWallHalfSideCornerRight(87, 54));
	// Added: 1080 / 2062
	add(entities.stableWallHalfLeft2(85, 55));
	add(entities.stableWallNoBorders(84, 55));
	add(entities.stableLabTable2(84.46875, 49.708333333333336));
	add(entities.stableLabMicroscope(84.8125, 49.75));
	add(entities.stableLabGorelka(84.875, 50.541666666666664));

	add(entities.stableWallHalfSingle(88, 54));
	add(entities.stableWallHalfSingle(89, 53));
	add(entities.stableWallHalfSingle(90, 53));
	add(entities.stableWallHalfSideMiddleLeft(89, 54));
	// Added: 1090 / 2062
	add(entities.stableWallHalfSideMiddleLeft(91, 53));
	add(entities.stableWallTopCorner4(91.75, 52));
	add(entities.stableWallTopSide(91.75, 50));
	add(entities.stableWallHalfRightCorner1(91, 52));
	add(entities.stableWallHalfSideCornerRight(89, 53));
	add(entities.neonStable3(91.625, 50));
	// Added: 1110 / 2062
	add(entities.stableWallHalfSingle(19, 63));
	add(entities.stableWallTopCorner3(17.75, 63));
	add(entities.stableWallTopSide(17.75, 61));
	add(entities.stableWallTopSide(17.75, 58));
	add(entities.stableWallMiddle(17.75, 63));
	add(entities.stableWallHalfLeft1(18, 63));
	add(entities.neonStable2(18.09375, 60));
	add(entities.stableWallHalf(23, 63));
	add(entities.stableWallHalf(20, 63));
	add(entities.stableWallHalf(26, 63));
	// Added: 1120 / 2062
	add(entities.stableWallLongNoCover(27, 58));
	add(entities.stableWallNoCover(26, 58));
	add(entities.stableWallLeftNoCover(25, 58));
	add(entities.stableWallTopCorner3(25, 58));
	add(entities.stableWallTopSideShort(25, 56));
	add(entities.cctv2(25.375, 58));
	add(entities.ventFanOff(26.5, 58));
	add(entities.stableWallLongNoCover(30, 58));
	add(entities.stableWallHalf(29, 63));
	add(entities.benchMetal2(28.4375, 58));
	// Added: 1130 / 2062
	add(entities.posterholder(31.5, 58));
	add(entities.posterPinkieTall(31.5, 58));
	add(entities.stablePipes2(29.65625, 58));
	add(entities.neonStable1(28, 58));
	add(entities.stableWallHalf(32, 63));
	add(entities.stableWallLongNoCover(33, 58));
	add(entities.stableWallHalfSingle(35, 63));
	add(entities.benchMetal2(34.4375, 58));
	add(entities.stableWallTopCorner4(35.75, 58));
	add(entities.stableWallTopCorner1(35.75, 57));
	// Added: 1140 / 2062
	add(entities.neonStable1(34, 58));
	add(entities.elevatorTop(39.5, 56.75));
	add(entities.stableWallHalf(37, 62));
	add(entities.stableWallNoCover(36, 57));
	add(entities.stableWallNoCover(37, 57));
	add(entities.stableWallHalfSingle(36, 62));
	add(entities.elevatorlamp(39.5, 57));
	add(entities.cctv2(36.375, 57));
	add(entities.ventFanOn(37.5, 57));
	add(entities.stableWallHalfSideMiddleLeft(36, 63));
	// Added: 1150 / 2062
	add(entities.stableWallHalfSideCornerRight(36, 62));
	add(entities.stableWallNoCover(41, 57));
	add(entities.stableWallNoCover(42, 57));
	add(entities.stableWallLongNoCover(43, 56));
	add(entities.stableWallTopCorner4(42.75, 57));
	add(entities.stableWallTopCorner1(42.75, 56));
	add(entities.stableWallHalf(40, 62));
	add(entities.stableWallHalfSideMiddleLeft(43, 62));
	add(entities.stableWallHalfSingle(43, 61));
	add(entities.cctv2(43.375, 56));
	// Added: 1160 / 2062
	add(entities.posterSafeTall(42, 57));
	add(entities.posterholderSafe(42, 57));
	add(entities.stableWallHalfSideCornerRight(43, 61));
	add(entities.intercom(43.5, 56));
	add(entities.stableWall(46, 56));
	add(entities.stableWallHalfRight1(47, 61));
	add(entities.stableWallTopMiddleBottom(45.75, 56));
	add(entities.stableWallHalf(44, 61));
	add(entities.ventFanOn(44.5, 56));
	add(entities.benchMetal2(46.4375, 56));
	// Added: 1170 / 2062
	add(entities.stableWallTopCorner4(47.75, 56));
	add(entities.stableWall(47, 56));
	add(entities.neonStable1(46, 56));
	add(entities.stableWallTopCorner2(48, 61));
	add(entities.stableWall(48, 62));
	add(entities.stableWallTopCorner3(48, 62));
	add(entities.stableWall(49, 63));
	add(entities.stableWallTopMiddleSideLeft(48.75, 63));
	add(entities.stableWallTopCorner2(48.75, 62));
	add(entities.stablePipesVentilationCorner1(48.96875, 63));
	// Added: 1180 / 2062
	add(entities.stableWallHalfLeft1(55, 61));
	add(entities.stableWallTopCorner3(55, 56));
	add(entities.stableWall(54, 62));
	add(entities.stableWallTopCorner1(54.75, 61));
	add(entities.stableWallTopCorner4(54.75, 62));
	add(entities.stableWallTopMiddleSideRight(54, 63));
	add(entities.stableWallTopCorner1(54, 62));
	add(entities.stableWallLeft(55, 56));
	add(entities.stableWallNoBorders(53, 63));
	add(entities.stablePipes2(53, 63));
	// Added: 1190 / 2062
	add(entities.stableWallHalfSingle(56, 61));
	add(entities.stableWallHalf(57, 61));
	add(entities.stableWallTopMiddleBottom(57, 56));
	add(entities.cctv1(59.25, 56));
	add(entities.ventFanOn(58.5, 56));
	add(entities.benchMetal2(56.4375, 56));
	add(entities.stableWallHalfSideMiddle(59.75, 62));
	add(entities.stableWallHalfSideCornerLeft(59.75, 61));
	add(entities.stableWallNoBordersNoCover(59, 56));
	// Added: 1200 / 2062
	add(entities.stablePipes4(57.34375, 56));
	add(entities.stableWall(56, 56));
	add(entities.stableWallNoCover(57, 56));
	add(entities.stableWallNoCover(58, 56));
	add(entities.neonStable1(56, 56));
	add(entities.elevatorTop(63.5, 56.75));
	add(entities.stableWallNoCover(61, 57));
	add(entities.stableWallHalf(63, 62));
	add(entities.stableWallHalf(60, 62));
	add(entities.elevatorlamp(63.5, 57));
	// Added: 1210 / 2062
	add(entities.posterholderSafe(61, 57));
	add(entities.posterSafeTall(61, 57));
	add(entities.stableWallTopCorner2(60, 56));
	add(entities.stableWallTopCorner3(60, 57));
	add(entities.stableWallLeftNoCover(60, 57));
	add(entities.stableWallNoCover(65, 57));
	add(entities.stableWallTopCorner2(67, 57));
	add(entities.stableWallTopCorner3(67, 58));
	add(entities.stableWallHalfSingle(67, 63));
	add(entities.stableWallHalfSideMiddle(66.75, 63));
	// Added: 1220 / 2062
	add(entities.stableWallHalfSingle(66, 62));
	add(entities.cctv1(66.25, 57));
	add(entities.ventFanOff(65.5, 57));
	add(entities.stableWallHalfSideCornerLeft(66.75, 62));
	add(entities.stableWallLeftNoCover(67, 58));
	add(entities.stableWallNoBordersNoCover(66, 57));
	add(entities.stablePipesVentilationCorner2(67.25, 58));
	add(entities.stablePipesVentilation2(67.90625, 58));
	add(entities.stableWallLongNoCover(71, 58));
	add(entities.stableWallHalf(71, 63));
	// Added: 1230 / 2062
	add(entities.stableWallHalf(68, 63));
	add(entities.benchMetal2(68.4375, 58));
	add(entities.posterholder(71.5, 58));
	add(entities.posterHangTall(71.5, 58));
	add(entities.stableWallLongNoCover(68, 58));
	add(entities.stablePipesVentilationCorner1(69.90625, 58));
	add(entities.stablePipesVentilation1(68.90625, 58));
	add(entities.neonStable1(68, 58));
	add(entities.stableWallLongNoCover(74, 58));
	add(entities.stableWallHalf(74, 63));
	// Added: 1240 / 2062
	add(entities.benchMetal2(74.4375, 58));
	add(entities.neonStable1(74, 58));
	add(entities.stableWallHalf(77, 63));
	add(entities.stableWallNoCover(77, 58));
	add(entities.stableWallTopCorner4(77.75, 58));
	add(entities.stableWallTopSideShort(77.75, 56));
	add(entities.cctv1(77.25, 58));
	add(entities.ventFanOn(76.5, 58));
	add(entities.stablePipes5(75, 58));
	add(entities.stableWallHalf(80, 63));
	// Added: 1250 / 2062
	add(entities.stableWallHalfSingle(83, 63));
	add(entities.stableWallTopSide(85, 61));
	add(entities.stableWallTopSide(85, 58));
	add(entities.stableWallTopCorner4(85, 63));
	add(entities.stableWallHalfRight1(84, 63));
	add(entities.stableWallMiddle2(85, 63));
	add(entities.neonStable3(84.875, 60));
	add(entities.stableWallLongNoCover(37, 66));
	// Added: 1260 / 2062
	add(entities.stableWallTopSide(37, 69));
	add(entities.stableWallTopCorner1(37, 66));
	add(entities.stablePowerPipe(37.53125, 66));
	add(entities.stableRailingLeft(37, 71));
	add(entities.stableRailingBackMiddle(37.84375, 71));
	add(entities.stableRailingBackRight3(38.78125, 71));
	add(entities.stablePowerTerminal(38.46875, 71.75));
	add(entities.stablePowerTerminalScan(38.46875, 71.75));
	add(entities.stablePowerTerminalPixels(38.46875, 71.75));
	add(entities.neonStable2(37.34375, 70));
	add(entities.stableWallLeftNoCover(43, 67));
	add(entities.stableWallTopCorner2(43, 66));
	// Added: 1270 / 2062
	add(entities.stableWallTopCorner3(43, 67));
	add(entities.stableWallNoBordersNoCover(42, 66));
	add(entities.stableWallNoCover(40, 66));
	add(entities.stableWallNoCover(41, 66));
	add(entities.stablePowerGeneratorMonitor(40.78125, 68.29166666666667));
	add(entities.stablePowerGeneratorMonitorScan(40.78125, 68.29166666666667));
	add(entities.stableStairsL2(40, 68.95833333333333));
	add(entities.stableRailingVertical(43.0625, 67));
	add(entities.stablePipesHorizontal1(42.9375, 67.41666666666667));
	add(entities.stablePipes3(43.46875, 67));
	add(entities.stablePipesVentilation2(43.9375, 67.16666666666667));
	// Added: 1280 / 2062
	add(entities.neonStable1(41, 66));
	add(entities.stableWallLongNoCover(46, 67));
	add(entities.stableWallNoCover(44, 67));
	add(entities.stableWallNoCover(45, 67));
	add(entities.stablePowerGenerator1(46.6875, 68.5));
	add(entities.stablePowerTerminalPipes(44.5625, 68.04166666666667));
	add(entities.stablePowerGeneratorGlass(45.5625, 68.5));
	add(entities.stablePowerGeneratorGem(45.5625, 68.5));
	add(entities.stablePipes2(47.25, 67));
	add(entities.stablePipesHorizontal1(44.875, 67.41666666666667));
	// Added: 1290 / 2062
	add(entities.stablePipesVentilationCorner1(45.875, 67.16666666666667));
	add(entities.stablePowerGeneratorGlass(46.25, 68.5));
	add(entities.stablePowerGeneratorGem(46.25, 68.5));
	add(entities.stableWallTopCorner4(48.75, 67));
	add(entities.stableWallTopSide(48.75, 65));
	add(entities.stableWallTopMiddleSideRight(48.75, 67));
	add(entities.stableWallTopSide(48.75, 70));
	add(entities.neonStable2(49.09375, 65));
	add(entities.neonStable3(48.625, 70));
	add(entities.stableWallTopSide(54, 65));
	// Added: 1300 / 2062
	add(entities.stableWallTopCorner3(54, 67));
	add(entities.stableWallTopMiddleSideLeft(54, 67));
	add(entities.stableWallTopSide(54, 70));
	add(entities.stableWallLeftNoCover(54, 67));
	add(entities.stableWallLongNoCover(55, 67));
	add(entities.stablePowerArtTable2b(54.6875, 69.45833333333333));
	add(entities.table1metal(54.6875, 68.08333333333333));
	add(entities.table1metal(54.6875, 67.08333333333333));
	add(entities.terminal1rightTall(54.34375, 68.75));
	add(entities.posterWoodenboardTallSecurity(55, 67.08333333333333));
	// Added: 1310 / 2062
	add(entities.stableSchoolSit(55.9375, 67.16666666666667));
	add(entities.neonStable3(53.875, 65));
	add(entities.neonStable2(54.34375, 70));
	add(entities.stableWallTopCorner4(59.75, 67));
	add(entities.stableWallNoCover(58, 67));
	add(entities.stableWallNoCover(59, 67));
	add(entities.stableWallTopCorner1(59.75, 66));
	add(entities.stableRailingVertical(59.65625, 67.04166666666667));
	add(entities.erTech4(58.78125, 68.83333333333333));
	add(entities.posterHardworkTall(56.96875, 67));
	// Added: 1320 / 2062
	add(entities.posterholderwork(56.96875, 67));
	add(entities.stableWallLongNoCover(63, 66));
	add(entities.stableWallLongNoCover(60, 66));
	add(entities.stableStairsL1(60, 68.95833333333333));
	add(entities.stableRailingBackLeft3(63.1875, 71));
	add(entities.stableRailingBackLeftRight1(63.71875, 71));
	add(entities.stablePowerPasteIns(61.5625, 67.41666666666667));
	add(entities.stablePipesHorizontal2(63.84375, 66.25));
	add(entities.stablePipesVentilation2(62.71875, 66));
	add(entities.stablePipesVentilationCorner4(62.0625, 66));
	// Added: 1330 / 2062
	add(entities.stablePowerMainframe2(63.96875, 71.79166666666667));
	add(entities.stablePowerMainframe2Red(63.96875, 71.79166666666667));
	add(entities.neonStable1(61, 66));
	add(entities.stableWallTopCorner2(65.75, 66));
	add(entities.stableWallTopSideShort(65.75, 67));
	add(entities.stableWallTopSide(65.75, 70));
	add(entities.stableRailingRight(65, 71));
	add(entities.stableRailingBackMiddle(64.3125, 71));
	add(entities.stablePowerPasteIns(64.40625, 67.41666666666667));
	add(entities.stablePipesVentilationZig1(64.65625, 66));
	// Added: 1340 / 2062
	add(entities.stablePowerMainframe2(65.34375, 71.79166666666667));
	add(entities.stablePowerMainframe2(64.65625, 71.79166666666667));
	add(entities.stablePowerMainframe2Red(64.65625, 71.79166666666667));
	add(entities.stablePowerMainframe2Red(65.34375, 71.79166666666667));
	add(entities.neonStable3(65.625, 70));
	add(entities.stableWallTopSide(37, 72));
	add(entities.stableWallHalf(39, 77));
	add(entities.stableWallTopCorner3(37, 77));
	// Added: 1350 / 2062
	add(entities.stableWindowLeft(38, 74));
	add(entities.stableWindow1(39, 74));
	add(entities.stableWallHalfSingle(38, 77));
	add(entities.stableWallHalfLeft1(37, 77));
	add(entities.stableWall(37, 74));
	add(entities.stableWallTopMiddleSideLeft(37, 74));
	add(entities.stableWallTopSideShort(37, 75));
	add(entities.neonStable2(37.34375, 75.5));
	add(entities.stableWallHalf(42, 77));
	add(entities.stableWindow1(40, 74));
	// Added: 1360 / 2062
	add(entities.stableWindow1(41, 74));
	add(entities.stableWindow1(42, 74));
	add(entities.benchMetalLong(41.5, 74));
	add(entities.neonStable1(41, 74));
	add(entities.stableWallHalf(45, 77));
	add(entities.stableWindowRight(43, 74));
	add(entities.stableWallTopSide(48.75, 79));
	// Added: 1370 / 2062
	add(entities.stableWallTopCorner2(48.75, 77));
	add(entities.stableWall(47, 74));
	add(entities.stableWall(48, 74));
	add(entities.stableWallTopCorner4(48.75, 74));
	add(entities.stableWallTopSideShortDouble(48.75, 72));
	add(entities.cctvMoving(48.25, 74));
	add(entities.stableWallHalfRight2(48, 77));
	add(entities.stableWallMiddleBehind(48.75, 74));
	add(entities.neonStable2(49.09375, 79));
	add(entities.neonStable2(49.09375, 72.5));
	add(entities.stableWallTopSide(54, 79));
	// Added: 1380 / 2062
	add(entities.stableWallHalf(55, 77));
	add(entities.stableWallTopCorner1(54, 77));
	add(entities.stableWallTopCorner3(54, 74));
	add(entities.stableWallTopSideShortDouble(54, 72));
	add(entities.stableWallLeft(54, 74));
	add(entities.stableWall(55, 74));
	add(entities.cctvMoving(54.25, 74));
	add(entities.stableWallHalfLeft2(54, 77));
	add(entities.stableWallMiddleBehind(54, 74));
	add(entities.neonStable3(53.875, 79));
	// Added: 1390 / 2062
	add(entities.neonStable3(53.875, 72.5));
	add(entities.stableWallHalf(58, 77));
	add(entities.stableWindowLeft(59, 74));
	add(entities.stableWindow1(60, 74));
	add(entities.stableWindow2(61, 74));
	add(entities.stableWindow1(62, 74));
	add(entities.stableWindow1(63, 74));
	// Added: 1400 / 2062
	add(entities.stableWallHalf(61, 77));
	add(entities.benchMetalLong(61.5, 74));
	add(entities.neonStable1(61, 74));
	add(entities.stableWallTopCorner4(65.75, 77));
	add(entities.stableWindowRight(64, 74));
	add(entities.stableWallTopMiddleSideRight(65.75, 74));
	add(entities.stableWallTopSideShortDouble(65.75, 72));
	add(entities.stableWallTopSideShort(65.75, 75));
	add(entities.stableWallHalfSingle(64, 77));
	add(entities.stableWallHalfRight1(65, 77));
	// Added: 1410 / 2062
	add(entities.stableWall(65, 74));
	add(entities.neonStable3(65.625, 75.5));
	add(entities.stableWallTopCorner1(38.75, 83));
	add(entities.stableWallTopMiddleSideLeft(38.75, 87));
	add(entities.stableWallLongNoCover(39, 83));
	add(entities.stableWallTopSide(38.75, 85));
	add(entities.ventFanOn(39.5, 83));
	add(entities.stableWall(39, 87));
	// Added: 1420 / 2062
	add(entities.locker1metalside(39.28125, 84.04166666666667));
	add(entities.locker1metalside(39.28125, 84.91666666666667));
	add(entities.stableWallTopCorner1(41.75, 82));
	add(entities.stableWallTopCorner4(41.75, 83));
	add(entities.stableWallLongNoCover(42, 82));
	add(entities.pipe(40.46875, 83));
	add(entities.stableWallLong(43, 87));
	add(entities.stableDecontaminationSuitsHelmets(42.5, 82.75));
	add(entities.stableDecontaminationSuitsHelmets(43.46875, 82.75));
	add(entities.cctv2(42.34375, 82));
	// Added: 1430 / 2062
	add(entities.neonStable1(43, 82));
	add(entities.stableWallLong(47, 87));
	add(entities.stableWallTopCorner4(44.75, 82));
	add(entities.stableWallLongNoCover(45, 81));
	add(entities.stableWallTopCorner1(44.75, 81));
	add(entities.stableWallTopMiddleTop(44, 87));
	add(entities.stableWall(46, 87));
	add(entities.stableFurnitureCabinetMetal2(45.1875, 87.70833333333333));
	add(entities.stableDecontaminationSuits(46.03125, 81.625));
	add(entities.ventFanOn(45.5, 81));
	// Added: 1440 / 2062
	add(entities.stableDecontaminationSuitsHelmets(44.4375, 82.75));
	add(entities.stableFurnitureCabinetMetal1(47, 87.70833333333333));
	add(entities.stablePipesVentilationCorner3(46.9375, 81));
	add(entities.stablePipesVentilationCorner4(46.28125, 81));
	add(entities.stableWall(49, 81));
	add(entities.stableWallNoCover(48, 81));
	add(entities.stableWallTopMiddleBottom(48.75, 81));
	add(entities.stableWallTopSideShort(48.75, 80));
	add(entities.trashbin2b(48.34375, 87.54166666666667));
	// Added: 1450 / 2062
	add(entities.ventFanOff(48.5, 81));
	add(entities.stableDecontaminationSuits(48.3125, 81.625));
	add(entities.cctvMoving(49.25, 87));
	add(entities.medkitWall1(49.5, 87));
	add(entities.neonStable1(49, 81));
	add(entities.stableWallLong(53, 87));
	add(entities.stableWall(53, 81));
	add(entities.stableWallTopMiddleBottom(54, 81));
	add(entities.stableWallTopSideShort(54, 80));
	add(entities.stableWallNoCover(54, 81));
	// Added: 1460 / 2062
	add(entities.stablePowerMainframe2(55.46875, 87.66666666666667));
	add(entities.ventFanOn(54.5, 81));
	add(entities.stableWallNoCover(55, 81));
	add(entities.stableDecontaminationSuitsOpen(54.375, 81.66666666666667));
	add(entities.posterholder(54, 87.125));
	add(entities.posterHangTall(54, 87.125));
	add(entities.neonStable1(53, 81));

	add(entities.stableWallTopCorner3(58, 82));
	// Added: 1470 / 2062
	add(entities.stableWallTopCorner2(58, 81));
	add(entities.stableWallTopMiddleTop(58.75, 87));
	add(entities.stableWall(56, 87));
	add(entities.stablePowerMainframe2(56.15625, 87.66666666666667));
	add(entities.stablePowerMainframe2(56.84375, 87.66666666666667));
	add(entities.stablePowerMainframe2(57.53125, 87.66666666666667));
	add(entities.stableWallLeftNoCover(58, 82));
	add(entities.stableWallNoCover(56, 81));
	add(entities.stableWallNoCover(59, 82));
	add(entities.stableWallNoBordersNoCover(57, 81));
	// Added: 1480 / 2062
	add(entities.stableDecontaminationSuitsHelmets(59.53125, 82.75));
	add(entities.stableDecontaminationSuits(56.65625, 81.66666666666667));
	add(entities.ventFanOn(57.5, 81));
	add(entities.stableWallLong(57, 87));
	add(entities.stableDecontaminationSuitsHelmets(58.5625, 82.75));
	add(entities.stablePowerMainframe2(58.21875, 87.66666666666667));
	add(entities.neonStable1(59, 82));
	add(entities.stableWallTopCorner2(61, 82));
	add(entities.stableWallTopCorner3(61, 83));
	add(entities.ventFanOn(63.5, 83));
	// Added: 1490 / 2062
	add(entities.pipe(62.46875, 83));
	add(entities.stableWallLeftNoCover(61, 83));
	add(entities.stableWallNoCover(62, 83));
	add(entities.stableWallNoCover(63, 83));
	add(entities.stableWallNoBordersNoCover(60, 82));
	add(entities.stableDecontaminationSuitsHelmets(60.5, 82.75));
	add(entities.stableWall(63, 87));
	add(entities.locker1metalside(63.65625, 86.66666666666667));
	add(entities.locker1metalside(63.65625, 85.79166666666667));
	add(entities.locker1metalside(63.65625, 84.91666666666667));
	// Added: 1500 / 2062
	add(entities.locker1metalside(63.65625, 84.04166666666667));
	add(entities.cctv1(60.25, 82));
	add(entities.intercom(61.5, 83));
	add(entities.stableWallTopCorner2(64, 83));
	add(entities.stableWallTopMiddleSideRight(64, 87));
	add(entities.stableWallTopSide(64, 85));
	add(entities.stableWallTopSide(38.75, 95));
	add(entities.stableWallTopSide(38.75, 90));
	add(entities.stableWallTopSide(38.75, 92.875));
	// Added: 1510 / 2062
	add(entities.neonStable2(39.09375, 92));
	add(entities.neonStable3(43.84375, 92));
	add(entities.trashbin1(44.5625, 88.66666666666667));
	add(entities.stableWindowLeft(46, 95));
	add(entities.posterholderwork(44.96875, 95));
	add(entities.stableWallTopSide(44, 90));
	// Added: 1520 / 2062
	add(entities.stableWallTopSide(44, 93));
	add(entities.stableWindow1(47, 95));
	add(entities.stableWall(45, 95));
	add(entities.stableWall(44, 95));
	add(entities.stableWallTopMiddleSideLeft(44, 95));
	add(entities.stablePowerArtTable2b(44.6875, 89.29166666666667));
	add(entities.table1metal(44.71875, 91.875));
	add(entities.table1metal(44.71875, 92.875));
	add(entities.table1metal(44.71875, 93.875));
	add(entities.table1metal(45.59375, 93.875));
	// Added: 1530 / 2062
	add(entities.table1metal(44.71875, 90.875));
	add(entities.stableSchoolSit(45.96875, 92.375));
	add(entities.posterHardworkTall(44.96875, 95));
	add(entities.neonStable1(47, 95));
	add(entities.neonStable2(44.34375, 91));
	add(entities.table1metal(50.1875, 88.91666666666667));
	add(entities.table1metal(51.0625, 89.91666666666667));
	add(entities.stableSchoolSit(51.53125, 89.33333333333333));
	add(entities.stableSchoolSit(49.5625, 92.70833333333333));
	add(entities.stableSchoolSit(50.8125, 92.70833333333333));
	// Added: 1540 / 2062
	add(entities.terminal1diag2(51.0625, 90.79166666666667));
	add(entities.stableWindow1(48, 95));
	add(entities.stableWindow1(50, 95));
	add(entities.stableWindow1(51, 95));
	add(entities.stableWindow2(49, 95));
	add(entities.erTech5(48.90625, 94.58333333333333));
	add(entities.table1metal(50.1875, 89.91666666666667));
	add(entities.table1metal(51.9375, 89.91666666666667));
	add(entities.erTech5(51.5, 94.58333333333333));
	add(entities.stableSchoolSit(48.1875, 92.70833333333333));
	// Added: 1550 / 2062
	add(entities.clipboardLying3(50.21875, 89.33333333333333));
	add(entities.stableLabPencil2(50.28125, 89.70833333333333));
	add(entities.flowerpot1(50.1875, 90.04166666666667));
	add(entities.neonStable1(50, 95));
	add(entities.stableSchoolSit(52.25, 92.70833333333333));
	add(entities.stableSchoolSit(53.40625, 92.70833333333333));
	add(entities.stableWindow1(53, 95));
	add(entities.stableWindow1(54, 95));
	add(entities.stableWindow2(52, 95));
	add(entities.erTech5(54.09375, 94.58333333333333));
	// Added: 1560 / 2062
	add(entities.stableWindow1(55, 95));
	add(entities.table1metal(52.8125, 89.91666666666667));
	add(entities.table1metal(52.8125, 88.91666666666667));
	add(entities.stablePowerMainframe2(55.46875, 89.83333333333333));
	add(entities.stableSchoolSit(54.8125, 92.70833333333333));
	add(entities.stableLibraryBookPile2(52.53125, 89.625));
	add(entities.stableLibraryBook2Tall(52.53125, 90));
	add(entities.mug1Tall1(52.15625, 91.54166666666667));
	add(entities.neonStable1(52, 95));
	add(entities.neonStable1(55, 95));
	// Added: 1570 / 2062
	add(entities.erTech3(57.96875, 92.04166666666667));
	add(entities.stableWallTopSide(58.75, 90));
	add(entities.stableWallTopSide(58.75, 93));
	add(entities.stableWall(57, 95));
	add(entities.stableWindowRight(56, 95));
	add(entities.erTech4(57.84375, 94.41666666666667));
	// Added: 1580 / 2062
	add(entities.posterholderwork(57.96875, 95));
	add(entities.posterHardworkTall(57.96875, 95));
	add(entities.stableWall(58, 95));
	add(entities.stableWallTopMiddleSideRight(58.75, 95));
	add(entities.stablePowerMainframe2(58.21875, 89.83333333333333));
	add(entities.stablePowerMainframe2(57.53125, 89.83333333333333));
	add(entities.stablePowerMainframe2(56.84375, 89.83333333333333));
	add(entities.stablePowerMainframe2(56.15625, 89.83333333333333));
	add(entities.stableSchoolSit(57.15625, 90.66666666666667));
	add(entities.stableSchoolSit(57.03125, 93.16666666666667));
	// Added: 1590 / 2062
	add(entities.neonStable2(59.09375, 92));
	add(entities.neonStable3(58.625, 91));
	add(entities.neonStable3(63.875, 92));
	add(entities.stableWallTopSide(64, 89.125));
	add(entities.stableWallTopSide(64, 93));
	add(entities.stableWallTopSide(64, 91));
	add(entities.stableWallTopSide(34, 103));
	add(entities.stableWallTopCorner1(34, 100));
	add(entities.stableWallNoCover(35, 100));
	add(entities.stableWallNoCover(34, 100));
	// Added: 1600 / 2062
	add(entities.stablePowerMainframe2(35.3125, 100.70833333333333));
	add(entities.stablePowerMainframe2(34.625, 100.70833333333333));
	add(entities.stableWallLongNoCover(36, 100));
	add(entities.stableWallTopMiddleSideLeft(38.75, 98));
	add(entities.stableWallTopCorner4(38.75, 100));
	add(entities.stableWallTopSide(38.75, 96));
	add(entities.stableWall(39, 98));
	add(entities.extinguisher1wallmount(39.5, 98));
	add(entities.extinguisher1wallmountGlass(39.5, 98));
	add(entities.cctv2(39.375, 98));
	// Added: 1610 / 2062
	add(entities.stablePowerMainframe2(36, 100.70833333333333));
	add(entities.stablePowerMainframe2(36.6875, 100.70833333333333));
	add(entities.stablePipes5(38, 100));
	add(entities.stablePowerArtTable(37.09375, 103.16666666666667));
	add(entities.intercom(37.5, 100));
	add(entities.neonStable2(39.09375, 99));
	add(entities.neonStable1(36, 100));
	add(entities.stableRailingSideLeft(43, 102));
	add(entities.stableRailingSideLeft(43, 103));
	add(entities.stableRailingFrontMechanicusLeft(42.9375, 101));
	// Added: 1620 / 2062
	add(entities.stableWall(43, 98));
	add(entities.stablePipes2(43.03125, 98));
	add(entities.stableRailingFrontMiddle(47, 101));
	add(entities.stableRailingFrontMechanicusRight2(45.90625, 101));
	add(entities.stableStairsVertical1(44, 100));
	add(entities.stableRailingFrontLeft4(44, 99.75));
	add(entities.stableRailingFrontRight4(46, 99.75));
	add(entities.erTech6(44.3125, 97.25));
	add(entities.stableWallMiddle2(44, 98));
	add(entities.stableWallTopCorner4(44, 98));
	// Added: 1630 / 2062
	add(entities.stableWallTopSideShort(44, 96));
	add(entities.neonStable2(44.34375, 97));
	add(entities.stableRailingFrontMiddle(50, 101));
	add(entities.stableRailingFrontMiddle(51, 101));
	add(entities.stableRailingFrontMiddle(49, 101));
	add(entities.stableRailingFrontMiddle(48, 101));
	add(entities.stablePowerTerminal(51.8125, 102.75));
	add(entities.stablePowerTerminalScan(51.8125, 102.75));
	add(entities.stablePowerTerminalPixels(51.8125, 102.75));
	add(entities.erTech5(51.53125, 100.25));
	add(entities.erTech5(48.375, 100.25));
	// Added: 1640 / 2062
	add(entities.stableRailingFrontMiddle(53, 101));
	add(entities.stableRailingFrontMiddle(54, 101));
	add(entities.stableRailingFrontMiddle(55, 101));
	add(entities.stableRailingFrontMiddle(52, 101));
	add(entities.erTech5(54.78125, 100.25));
	add(entities.stableRailingFrontMechanicusRight(58.90625, 101));
	add(entities.stableRailingFrontMechanicusLeft2(56, 101));
	add(entities.stableStairsVertical1(57, 100));
	add(entities.stableRailingFrontLeft4(57, 99.75));
	add(entities.stableRailingFrontRight4(59, 99.75));
	// Added: 1650 / 2062
	add(entities.stableWall(59, 98));
	add(entities.erTech3(57.8125, 97.29166666666667));
	add(entities.stableWallMiddle(58.75, 98));
	add(entities.stableWallTopCorner3(58.75, 98));
	add(entities.stableWallTopSideShort(58.75, 96));
	add(entities.stablePipes3(59.03125, 98));
	add(entities.neonStable3(58.65625, 97));
	add(entities.stableRailingSideRight(60, 102));
	add(entities.stableRailingSideRight(60, 103));
	add(entities.cctv1(63.25, 98));
	// Added: 1660 / 2062
	add(entities.extinguisher1wallmount(63.5, 98.125));
	add(entities.extinguisher1wallmountGlass(63.5, 98.125));
	add(entities.neonStable3(63.84375, 99));
	add(entities.stableWallNoBorders(63, 98));
	add(entities.stableWallLongNoCover(65, 100));
	add(entities.stableWallTopMiddleSideRight(64, 98));
	add(entities.stableWallTopSide(64, 96));
	add(entities.stableWallTopCorner3(64, 100));
	add(entities.stableWallLeftNoCover(64, 100));
	// Added: 1670 / 2062
	add(entities.stablePowerGeneratorMonitorB(66.40625, 102.79166666666667));
	add(entities.stablePowerGeneratorMonitorScan(66.40625, 102.79166666666667));
	add(entities.stablePipes4(64, 100));
	add(entities.stablePipes1(67, 100));
	add(entities.neonStable1(66, 100));
	add(entities.stableWallTopSide(68.75, 103));
	add(entities.stableWallNoCover(68, 100));
	add(entities.stableWallTopCorner2(68.75, 100));
	add(entities.stableWallTopCorner3(34, 109));
	add(entities.stableWallHalfLeft1(34, 109));
	add(entities.stableWallHalf(35, 109));
	// Added: 1680 / 2062
	add(entities.stableWallTopSide(34, 106));
	add(entities.stableWallTopSideShort(34, 107));
	add(entities.stableFurnitureCabinetMetalRight(34.65625, 108.625));
	add(entities.stablePowerMainframe2(35.3125, 104.375));
	add(entities.stablePowerMainframe2(34.625, 104.375));
	add(entities.neonStable2(34.34375, 105));
	add(entities.stableWallHalfSingle(39, 111));
	add(entities.stableWallHalfSingle(38, 109));
	add(entities.stableWallHalfSideMiddle(38.75, 111));
	add(entities.stableWallHalfSideCornerLeft(38.75, 109));
	// Added: 1690 / 2062
	add(entities.cardboardbox(39.53125, 110.04166666666667));
	add(entities.blowtorchTall2(39.96875, 110.875));
	add(entities.table1metal(38.53125, 107.66666666666667));
	add(entities.table1metal(37.65625, 107.66666666666667));
	add(entities.table1metal(36.78125, 107.66666666666667));
	add(entities.screwdriver(37.8125, 108.08333333333333));
	add(entities.stablePowerMainframe2(36, 104.375));
	add(entities.stablePowerMainframe2(36.6875, 104.375));
	add(entities.terminal1diag1(38.625, 108.58333333333333));
	add(entities.wrenchTall(37.03125, 107.79166666666667));
	// Added: 1700 / 2062
	add(entities.clipboardLying(36.6875, 108.58333333333333));
	add(entities.stableWallHalf(40, 111));
	add(entities.stableWallHalf(43, 111));
	add(entities.stableRailingSideLeft(43, 109));
	add(entities.stableRailingSideLeft(43, 110));
	add(entities.stableRailingSideLeft(43, 111));
	add(entities.stellar1metal(40.0625, 110.79166666666667));
	add(entities.stellar1metal(41.875, 110.79166666666667));
	add(entities.stableRailingSideLeft(43, 104));
	add(entities.stableRailingSideLeft(43, 105));
	// Added: 1710 / 2062
	add(entities.stableRailingSideLeft(43, 106));
	add(entities.stableRailingSideLeft(43, 107));
	add(entities.stableRailingSideLeft(43, 108));
	add(entities.stablePowerTerminalPipes(43.65625, 106.45833333333333));
	add(entities.crateEnclave(40.8125, 110.41666666666667));
	add(entities.ducttapeTall1(42.1875, 110.79166666666667));
	add(entities.radio1Tall3(41.5625, 111.5));
	add(entities.stableWallHalf(46, 111));
	add(entities.stablePowerTerminalPipes(46.9375, 109.5));
	add(entities.stablePowerGeneratorGem(47.9375, 109.95833333333333));
	// Added: 1720 / 2062
	add(entities.stablePowerGeneratorGlass(47.9375, 109.95833333333333));
	add(entities.stablePowerGenerator1(45.78125, 106.91666666666667));
	add(entities.stablePowerGeneratorGem(44.65625, 106.91666666666667));
	add(entities.stablePowerGeneratorGem(47.90625, 104));
	add(entities.stablePowerGeneratorGlass(44.65625, 106.91666666666667));
	add(entities.stablePowerGeneratorGlass(47.90625, 104));
	add(entities.stablePowerGeneratorGlass(45.34375, 106.91666666666667));
	add(entities.stablePowerGeneratorGem(45.34375, 106.91666666666667));
	add(entities.stableWallHalf(49, 111));
	add(entities.stablePowerGenerator1(49.0625, 109.95833333333333));
	// Added: 1730 / 2062
	add(entities.stablePowerGenerator1(49.03125, 104));
	add(entities.stablePowerGeneratorGlass(48.59375, 104));
	add(entities.stablePowerGeneratorGlass(48.625, 109.95833333333333));
	add(entities.stablePowerGeneratorGem(48.59375, 104));
	add(entities.stablePowerGeneratorGem(48.625, 109.95833333333333));
	add(entities.stableWallHalf(52, 111));
	add(entities.stableWallHalf(55, 111));
	add(entities.stablePowerGenerator1(54.9375, 109.95833333333333));
	add(entities.stablePowerTerminalPipes(52.8125, 109.5));
	add(entities.stablePowerGeneratorGem(53.8125, 109.95833333333333));
	// Added: 1740 / 2062
	add(entities.stablePowerGeneratorGlass(53.8125, 109.95833333333333));
	add(entities.stablePowerGenerator1(55, 104.08333333333333));
	add(entities.stablePowerGeneratorGem(53.875, 104.08333333333333));
	add(entities.stablePowerGeneratorGlass(53.875, 104.08333333333333));
	add(entities.stablePowerGeneratorGlass(54.5, 109.95833333333333));
	add(entities.stablePowerGeneratorGlass(54.5625, 104.08333333333333));
	add(entities.stablePowerGeneratorGem(54.5, 109.95833333333333));
	add(entities.stablePowerGeneratorGem(54.5625, 104.08333333333333));
	add(entities.stableWallHalf(58, 111));
	add(entities.stablePowerGenerator1(58.59375, 106.91666666666667));
	// Added: 1750 / 2062
	add(entities.stablePowerTerminalPipes(56.46875, 106.45833333333333));
	add(entities.stablePowerGeneratorGem(57.46875, 106.91666666666667));
	add(entities.stablePowerGeneratorGlass(57.46875, 106.91666666666667));
	add(entities.stablePowerGeneratorGlass(58.15625, 106.91666666666667));
	add(entities.stablePowerGeneratorGem(58.15625, 106.91666666666667));
	add(entities.stableWallHalfSingle(62, 111));
	add(entities.stableWallHalfSingle(61, 111));
	add(entities.stableWallHalfSingle(63, 111));
	add(entities.stableRailingSideRight(60, 109));
	add(entities.stableRailingSideRight(60, 110));
	// Added: 1760 / 2062
	add(entities.stableRailingSideRight(60, 111));
	add(entities.crate1A(60.625, 110.70833333333333));
	add(entities.crate1A(60.84375, 109.5));
	add(entities.crate1A(61.65625, 110.79166666666667));
	add(entities.crate1ATall(61.03125, 111.04166666666667));
	add(entities.crateCover1Tall(61.03125, 111.04166666666667));
	add(entities.cardboardbox(63.46875, 110.66666666666667));
	add(entities.stableRailingSideRight(60, 104));
	add(entities.stableRailingSideRight(60, 105));
	add(entities.stableRailingSideRight(60, 106));
	// Added: 1770 / 2062
	add(entities.stableRailingSideRight(60, 107));
	add(entities.stableRailingSideRight(60, 108));
	add(entities.stableWallHalfSingle(64, 109));
	add(entities.stableWallHalfSideMiddleLeft(64, 111));
	add(entities.stableWallHalf(65, 109));
	add(entities.stableWallHalfSideCornerRight(64, 109));
	add(entities.stablePowerPasteIns(67, 105));
	add(entities.stablePowerPasteIns(67, 108));
	add(entities.blowtorch(65.5, 107.75));
	add(entities.toolboxFull(65.21875, 108.66));
	// Added: 1780 / 2062
	add(entities.stableWallTopCorner4(68.75, 109));
	add(entities.stableWallHalfRight1(68, 109));
	add(entities.stableWallTopSide(68.75, 106));
	add(entities.stableWallTopSideShort(68.75, 107));
	add(entities.neonStable3(68.625, 105));

	// Added: 2060 / 2062
	add(entities.stableWallHalfSideShort(38.75, 112));
	add(entities.stableWallHalfSideShort(64, 112));


	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
