import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity, NPC } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, pickConfetti, createStableDoor, createVendingMachine } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, Holiday, ServerFlags, Season, EntityState } from '../../common/interfaces';
import { hasFlag } from '../../common/utils';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { setEntityName } from '../entityUtils';
import { createCoolDownGive, createHoverVoid, createSignWithText } from '../controllerUtils';
import * as ctrl from '../controllers';
import { encryptInfo } from '../characterUtils';
import { placeInRow, placeInColumn } from '../mapBuildings';
import { vendingMachineTradeItems } from '../tradeItems';
import { setPonyState } from '../../common/entityUtils';
import { createRandomDialogue, overmareDialogueFullHalloween, overmareDialogueFullChristmas, overmareDialogueFull } from '../dialogues';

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
		add(entities.bloodwall2(29.3, 35.05));
		add(entities.bloodfloor2(38.75, 38));
		add(entities.bloodfloor3(29.4375, 28.2083));

		add(entities.jackoOn(25.3125, 34.042));
		add(entities.jackoStable1(30.15625, 28.67));
	}

		const addOvermare = (x: number, y: number) => {
			const entity = add(entities.pony(x, y)) as NPC;
			entity.state = setPonyState(entity.state, EntityState.FacingRight);
			entity.state = setPonyState(entity.state, EntityState.PonySitting);
			setEntityName(entity, 'Overmare');
			if (isChristmas || isNewYears) {
				add(entities.npcOvermareChristmasHat(x, y));
				entity.encryptedInfoSafe = encryptInfo('IBX08/SEymvxs8+4kL9JSEnhYh70uCY7Ozs0TGM2W36KpMZsaGa/s043LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYQgsCmOjycAEwiisClsa3+AVFjuCEFg+EY/MEpzoCVa0BKtaABKg');
			} else if (isHalloween) {
				add(entities.npcOvermareHalloweenHat(x, y));
				entity.encryptedInfoSafe = encryptInfo('IBX08/SEymvxs8+4kL9JSEnhYh70uCY7OztAVXVGU3SKpMZsaGa/s043LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYQgsCmOjycAEwiioClsa1X8AqCmO4IQWD4Rj8wSnOgJVrQEq1oAEqA==');
			} else {
				entity.encryptedInfoSafe = encryptInfo('IBH08/SEymvxs8+4kL80TGM2W36KpMZsaGa/s043LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYCcACwiisBjoSn+AVFCuCEFgtjW/MDnvgB0YwA6MYAA6AA==');
			}
			entity.options = { npc : true };
			const dialogues = createRandomDialogue(isHalloween ? {...overmareDialogueFullHalloween, entity} : isChristmas ? {...overmareDialogueFullChristmas, entity} : {...overmareDialogueFull, entity});
			entity.serverUpdate = delta => {
				dialogues.update(delta);
			};
		};
		addOvermare(33.5625, 29.67);
		add(entities.npcOvermareTable(33.5625, 29.75));
		add(entities.npcOvermareChair(33.21875, 29.34));
		add(createSignWithText(32.6875, 28.92, 'Statuette', `Be Unwavering.`, entities.overmareWorkplaceStatuette));

	if (isChristmas || isNewYears) {
		//const boxOfXmas = add(entities.crateXmasWeapons(29.75, 36));
		//setEntityName(boxOfXmas, 'Box of holiday weapons!');

		add(entities.stablexmastree2(36.3125, 38.375));
		add(entities.stablexmastreestump(36.34375, 38.25));
		add(entities.giftPilePine(36.25, 39.25));
	}

	if (isNewYears) {
		add(entities.confetti1(32.65625, 29.083333333333332));
		add(entities.confetti1(35.6875, 30.166666666666668));
		add(entities.confetti1(19.59375, 37.833333333333336));
		add(entities.confetti2(17, 38.125));
		add(entities.confetti2(18.875, 35.833333333333336));
		add(entities.confetti1(24.875, 35.541666666666664));
		add(entities.confetti1(27.0625, 37.791666666666664));
		add(entities.confetti1(35.375, 38.541666666666664));
		add(entities.confetti1(33.28125, 37.166666666666664));
		add(entities.confetti1(37.65625, 36.541666666666664));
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
	const map = createServerMap('stable', MapType.Stable, 7, 7, TileType.None, MapUsage.Public);

	map.spawnArea = rect(24.25, 52.75, 2.15, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor1', rect(20, 34.5, 1, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	createStableDoor(38.5, 35, '', world, map);

	//stable door open
	add(entities.stableWallDoor(24, 43));
	add(entities.stableWallDoorArc(25.5, 43));
	add(entities.stableDoorBottom(25.53125, 42.125));
	add(entities.terminalDoorOff(24.3125, 43));

	//stable entrace stabledoor room vault

	add(entities.terminalStableOnline(18.09375, 34));
	add(entities.terminalStableOnline(27.09375, 43));

	add(entities.benchMetal(31.5, 46.5));

	add(entities.erDerp1 (21.125, 50.46));
	add(entities.erDerp2 (31.78125, 50.46));
	add(entities.erWallLeft(24.03125, 49));
	add(entities.erThingy(24.0625, 50.46));
	add(entities.erWallRight(26.96875, 49));
	add(entities.erStairs(24.1875, 48.875));
	add(entities.erWallMiddle(21.125, 50.46));
	add(entities.erWallMiddle(21.625, 50.46));
	add(entities.erWallMiddle(22.125, 50.46));
	add(entities.erWallMiddle(22.625, 50.46));
	add(entities.erWallMiddle(23.125, 50.46));
	add(entities.erWallMiddle2(23.625, 50.46));
	add(entities.erWallMiddle(27.125, 50.46));
	add(entities.erWallMiddle(27.625, 50.46));
	add(entities.erWallMiddle(28.125, 50.46));
	add(entities.erWallMiddle(28.625, 50.46));
	add(entities.erWallMiddle(29.125, 50.46));
	add(entities.erWallMiddle(29.625, 50.46));
	add(entities.erWallMiddle(30.125, 50.46));
	add(entities.erWallMiddle(30.625, 50.46));
	add(entities.erWallMiddle(31.125, 50.46));
	add(entities.erWallMiddle(31.625, 50.46));

	add(entities.vaultdoorInside (24.4375, 59));
	add(entities.stableWallTopMiddleSideLeft(21, 58.125));
	add(entities.stableWallTopMiddleSideRight(32, 58.125));
	add(entities.neonStable3(31.75, 47));
	add(entities.neonStable3(31.75, 54));
	add(entities.neonStable2(21.21875, 54));

	add(entities.stableWallTopMiddleTop(21, 43));
	//add(entities.stableWallNoCoverBad(30.5, 28));
	//add(entities.stableWallNoCoverBad(36.5, 28));
	//add(entities.stableWallNoCoverBad(33.5, 28));
	add(entities.stableInWallNoCover(39, 31));
	//add(entities.stableWallSingleBadNoCover(38.5, 31));
	add(entities.stableWallTopMiddleSideLeft(38, 31));
	//add(entities.stableWallSingleBadNoCover(40.5, 31));
	//add(entities.stableWallSingleBadNoCover(15.5, 36));
	//add(entities.stableWallSingleBadNoCover(22.5, 34));
	//add(entities.stableWallSingleBadNoCover(17.5, 34));
	//add(entities.stableWallSingleBadNoCover(18.5, 34));
	//add(entities.stableWallSingleBadNoCover(16.5, 36));
	add(entities.stableWallTopMiddleSideRight(17, 36));
	//add(entities.stableWallNoCoverBad(24.5, 34));
	//add(entities.stableWallSingleBadNoCover(26.5, 34));
	//add(entities.stableWallSingleBadNoCover(27.5, 34));
	//add(entities.stableWallSingleBadNoCover(28.5, 34));
	//add(entities.stableWallSingleBad(29.5, 35));
	add(entities.stableWallMiddle (28.875, 36.5));
	add(entities.stableWallTopMiddleSideLeft(29, 35));
	add(entities.stableWallTopMiddleSideRight(29, 34));
	//add(entities.stableWallSingleBad(40.5, 35));
	add(entities.stableWallTopMiddleSideRight(41, 35));
	add(entities.stableWallTopMiddleSideLeft(15, 43));

	add(entities.stableWallHalf(33, 45));
	add(entities.stableWallHalf(36, 45));
	add(entities.stableWallHalfSingle(39, 45));
	//add(entities.stableWallHalfLeft(32, 45));

	add(entities.stableWallTopMiddleSideLeft(32, 45));
	//add(entities.stableWallHalfRight(40, 45));
	add(entities.stableWallTopMiddleSideRight(41, 45));

	//add(entities.stableDoorBottom (37.5, 34.5));

	add(entities.posterSafeTall(22.96875, 43));
	add(entities.posterholderSafe(22.96875, 43));

	add(entities.posterHardworkTall(22.5, 34));
	add(entities.posterholderwork(22.5, 34));
	add(entities.trashbin2b(40.46875, 35.625));

	add(entities.neonStable1(24.5, 34));
	add(entities.neonStable2(15.21875, 39));

	add(entities.neonStable2(32.21875, 43.625));
	add(entities.neonStable3(40.75, 39.25));

	add(entities.cctv1(38.28125, 31));

	add(entities.cctv1(40.1875, 35));
	add(entities.cctvMoving(24.03125, 43));
	add(entities.cctv2(17.34375, 34));

	add(entities.benchMetal2(24.46875, 34));


	add(entities.ventFanOn(31.5, 28));

	add(entities.trigger3x1(25.34375, 55)).trigger = (_, client) => goToMap(world, client, 'cave', 'stableEntrance');

	//signs
	add(entities.stabletec(24.5, 34));
	add(entities.stabletec(33.5, 28));

	//neon lights

	//elevator
	add(entities.elevatorFloor(20.5, 31.75));
	add(entities.elevatorTop(20.5, 33.6666666666667));

	//door
	const stableElevator = add(entities.stableElevatorOpen(19, 34));
	add(entities.stableElevatorShadow(19.96875, 33.875));
	add(entities.elevatorlamp(20.5, 34));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2');
	add(entities.triggerHouseDoor(20.5, 32.8)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2');

	//door triggers
	add(entities.triggerStableDoorTall(39.71875, 35)).trigger = (_, client) => world.kick(client, 'unstuck');
	add(entities.triggerStableDoorTall(39.75, 35.25)).trigger = (_, client) => world.kick(client, 'unstuck');
	//pipes
	add(entities.pipe(15.53125, 36));
	add(entities.pipe(40.4375, 31));

	//overmare room
	add(entities.neonStable1(31.5, 35));
	add(entities.neonStable1(35.5, 35));
	add(entities.stableWindowLeft(30, 35));
	add(entities.stableWindow1(31, 35));
	add(entities.stableWindow2(32, 35));
	add(entities.stableWindow1(33, 35));
	add(entities.stableWindow1(34, 35));
	add(entities.stableWindow2(35, 35));
	add(entities.stableWindowRight(36, 35));

	add(entities.neonStable1(30.5, 28));
	add(entities.neonStable1(36.5, 28));

	add(entities.locker2metal(29.5, 28.542));
	add(entities.locker1metal(30.125, 28.542));
	add(entities.cabinetoffice1tall(30.75, 28.125));

	add(entities.extinguisher1wallmount (36.5, 28)).interact = createCoolDownGive(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmountGlass (36.5, 28));

	add(entities.benchMetal(40.53125, 31.75));

	add(entities.table1metal(29.625, 29.625));
	add(entities.table1metal(29.625, 30.625));
	add(entities.terminal1right(29.625, 29.67));
	add(entities.terminal1right(29.625, 30.67));

	add(entities.table1metal(37.3125, 29.8));
	add(entities.terminal1left(37.3125, 29.84));
	add(entities.erTech4(36.96875, 29.78));

	add(entities.extinguisher1wallmount (16.4375, 36)).interact = createCoolDownGive(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmountGlass (16.4375, 36));

	updateStableMapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateStableMapSeason;

	const hvoid = createHoverVoid(world, map);
		//false = V, true = H
	hvoid(15.875, 35.5, 1, false);
	hvoid(13.875, 36.5, 11, false);
	hvoid(14.875, 46.75, 9, false);
	hvoid(19.875, 56.25, 4, false);
	hvoid(32.125, 48.75, 11, false);
	hvoid(38.125, 28.5, 3, false);
	hvoid(27.875, 28.875, 6, false);
	hvoid(41.125, 31.25, 18, false);

	createVendingMachine(27.25, 34.125, world, map, [
		entities.vendingEmpty1,
		entities.vendingEmpty1,
		entities.vendingCola,
		entities.vendingEmpty2,
		entities.vendingEmpty2,
		entities.vendingEmpty2,
		entities.vendingLemon,
		entities.vendingEmpty3,
		entities.vendingLemon,
	], vendingMachineTradeItems);


	placeInRow(18.5, 34, 4, 3, entities.stableWallTop, add);
	placeInRow(16.5, 43, 5, 3, entities.stableWallTop, add);
	placeInRow(31, 35, 4, 3, entities.stableWallTop, add);
	placeInRow(30.5, 28, 3, 3, entities.stableWallTop, add);

	//add(entities.stableWallSingleBad(15.5, 43));
	//add(entities.stableWallSingleBad(16.5, 43));
	add(entities.stableInWallConcrete(17, 43));
	//add(entities.stableWallSingleBad(18.5, 43));
	add(entities.stableInWallConcrete(19, 43));
	//add(entities.stableWallSingleBad(20.5, 43));
	//add(entities.stableWallLongBad(22.5, 43));

	placeInColumn(41, 31, 14, 1, entities.stableWallTopSideShort, add);
	placeInColumn(29, 28, 9, 1, entities.stableWallTopSideShort, add);
	placeInColumn(15, 36, 10, 1, entities.stableWallTopSideShort, add);
	placeInColumn(32, 48, 4, 3, entities.stableWallTopSide, add);
	placeInColumn(38, 28, 3, 1, entities.stableWallTopSideShort, add);
	placeInColumn(17, 34, 2, 1, entities.stableWallTopSideShort, add);
	add(entities.stableWallTopSideShort(21, 58));
	add(entities.stableWallTopSideShort(32, 58));

	add(entities.stableWallTopCorner4(38, 28));
	add(entities.stableWallTopCorner4(41, 31));
	add(entities.stableWallTopCorner4(32, 43));
	add(entities.stableWallTopCorner3(15, 36));
	add(entities.stableWallTopCorner3(17, 34));
	add(entities.stableWallTopCorner3(29, 28));
	add(entities.stableWallTop(39.5, 31));
	add(entities.stableWallTop(30, 43));
	add(entities.stableWallTopShort(16, 36));
	add(entities.stableWallTopSideShort(17, 34));
	add(entities.stableWallTopSide(41, 47));
	//add(entities.stableWallTopShortRight(32.125, 45));
	//add(entities.stableWallTopShortLeft(40.5, 45));
	add(entities.stableWallTopSideBehind(38, 31));
	add(entities.stableWallTopSideBehind(17, 36));
	//add(entities.stableWallLongBad(22.5, 43));

	//add(entities.stableWallSingleBad(27.5, 43));
	add(entities.stableInWallConcrete(28, 43));
	//add(entities.stableWallSingleBad(29.5, 43));
	add(entities.stableInWallConcrete(30, 43));
	//add(entities.stableWallSingleBad(31.5, 43));

	//add(entities.stableWallSingleBad(21.5, 58));
	//add(entities.stableWallSingleBad(22.5, 58));
	//add(entities.stableWallSingleBad(30.5, 58));
	//add(entities.stableWallSingleBad(31.5, 58));
	add(entities.stableWallTopShort(22, 58.125));
	add(entities.stableWallTopShort(22.46875, 58.125));
	add(entities.stableWallTopShort(30.53125, 58.125));
	add(entities.stableWallTopShort(31, 58.125));

	//medkits
	add(entities.medkitWall1(35.46875, 28));
	add(entities.medkitWall1(29.46875, 43));
	add(entities.medkitWall1(26.46875, 34));

	add(entities.stableWallTopSideNoCollider(32, 45));
	add(entities.stableWallTopSideNoCollider(32, 47));
		
	add(entities.benchMetal(21.5, 43.125));
	add(entities.benchMetal(21.5, 48.125));

	add(entities.stableWallTopSide(21, 54.75));
	add(entities.stableWallTopSide(21, 57));


	add(entities.stableWallTopMiddleSideRight(21, 52.5));

	add(entities.stableWallTopMiddleTop(16, 43));
	placeInColumn(16, 45.5, 4, 3, entities.stableWallTopSide, add);

	//add(entities.stableWallHalfLeft(16.5, 52.5));
	add(entities.stableWallHalf(18.5, 52.5));	
	//add(entities.stableWallHalfRight(20.5, 52.5));

	add(entities.stableWallTopMiddleSideLeft(16, 52.5));
	add(entities.stableWallTopMiddleSideRight(21, 52.5));

	add(entities.collider1x1nofly(20.65625, 48.875));

	add(entities.erTech1(16.1875, 45));
	add(entities.erTech2(16.1875, 47.5));
	add(entities.erTech3(20.09375, 45));

	add(entities.erTech3(31.09375, 45.625));

	add(entities.erTech4(19.9375, 51));
	add(entities.retrochairleftA(19.0625, 49.5));

	add(entities.erTech5(28.53125, 49.875));

	//add(entities.stableWallTopShortRight(16.125, 52.5));
	//add(entities.stableWallTopShortLeft(20.5, 52.5));
	add(entities.stableWallTopMiddleCenterTop(21.375, 49.875));
	add(entities.stableWallTopSideNoCollider(21, 45));
	add(entities.stableWallMiddle(20.875, 46));

	add(entities.stableWallTopSideShort(21, 51));
	add(entities.stableWallTopSideNoCollider(21, 51.625));

	add(entities.benchMetal(16.53125, 47.625));
	add(entities.benchMetal(16.53125, 49.875));

	add(entities.cctvMoving(18.21875, 43));
	add(entities.medkitWall1(18.46875, 43));

	add(entities.benchMetal(39.563, 41.125));
	add(entities.table2metal(34.969, 41));
	add(entities.table2metal(36.5, 41));
	add(entities.table2metal(38.031, 41));
	add(entities.table2metal(38.031, 39.042));
	add(entities.benchMetal(39.594, 38.958));
	add(entities.benchMetal2(35.281, 43.375));
	add(entities.benchMetal2(37.719, 43.333));
	add(entities.benchMetal2(38, 38.083));
	add(entities.benchMetal(33.531, 41.083));
	add(entities.sparklecola1(38.5, 42.125));
	add(entities.cookiePony(38.563, 42.208));
	add(entities.cookies1(38.063, 39.292));
	add(entities.drinkpink1(34.531, 41.167));
	add(entities.flowerpot1(29.75, 35.25));
	add(entities.lemonade1(34.719, 42.083));
	add(entities.lemonade1(35.469, 42.167));
	add(entities.lemonade1(36.969, 42.042));
	add(entities.lemonade1(38.563, 39.208));
	add(entities.lemonade2(36.34375, 41.5));
	add(entities.lemonade2(38.031, 41.542));
	add(entities.lemonade2(37.75, 39.167));
	add(entities.muffin1(34.531, 42.333));
	add(entities.emptyglass(36.25, 42.25));
	add(entities.emptyglass(38.5625, 41));
	add(entities.emptyglass(37.563, 40.208));
	add(entities.table1metal(29.75, 35.125));

	const ctrls = map.controllers;

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.confettiGun], 3, pickConfetti, undefined, undefined, undefined,
		() => world.holiday === Holiday.NewYears));

	ctrls.push(new ctrl.UpdateController(map));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
