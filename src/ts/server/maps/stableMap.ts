import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity, EntityUpdateBase } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, pickConfetti, createStableDoor, createVendingMachine, createNpc } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, Holiday, ServerFlags, Season, EntityState, UpdateFlags } from '../../common/interfaces';
import { hasFlag } from '../../common/utils';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { pushUpdateEntityToClient } from '../entityUtils';
import { createCoolDownGive, createHoverVoid, createSignWithText } from '../controllerUtils';
import * as ctrl from '../controllers';
import { placeInRow, placeInColumn } from '../mapBuildings';
import { vendingMachineTradeItems } from '../tradeItems';
import { setPonyState } from '../../common/entityUtils';
import { createRandomDialogue, overmareDialogueFullHalloween, overmareDialogueFullChristmas, overmareDialogueFull, overmareDialogueFullNewYear } from '../dialogues';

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
		add(entities.halloweenBannerJackos(26.5625, 43));
		add(entities.halloweenBannerBatsTall(34.4375, 35));
		add(entities.bloodwall2(29.3, 35.05));
		add(entities.bloodfloor2(24.9375, 42.55));
		add(entities.bloodchipper(24.65625, 42.25));
		add(entities.bloodfloor3(29.4375, 28.2083));
		add(entities.jacko27(32.6875, 29.875));
		add(entities.jackoOn(25.3125, 34.042));
		add(createSignWithText(26.59375, 43, 'Note', `Days since last accident: 0. (TOLD YOU NOT TO PLAY WITH THE HECKIN DOORS)`, entities.halloweenNoteAccident));
	}

	const addOvermare = (x: number, y: number) => {
		let info= '';
		if (isChristmas || isNewYears) {
			info = 'IBP08/SEymvxs8+4kL/l5eWpDg40TGM2W36KpMZsaGa/s043LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYRwwBTGMX5OAB4RRWBCVLX/AKipnBCCwa57/mCEYyBCc5AhOcgAhIA==';
		} else if (isHalloween) {
			info = 'IBX08/SEymvxs8+4kL9JSEnhYh70uCY7OztAVXVGU3SKpMZsaGa/s043LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYQgsCmOjycAEwiioClsa1X8AqCmO4IQWD4Rj8wSnOgJVrQEq1oAEqA==';
		} else {
			info = 'IBH08/SEymvxs8+4kL80TGM2W36KpMZsaGa/s043LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYCcACwiisBjoSn+AVFCuCEFgtjW/MDnvgB0YwA6MYAA6AA==';
		}
		const npc = createNpc(x, y, 'Overmare',  info, add);
		if(npc.serverFlags) {
			npc.serverFlags! |= ServerFlags.Seasonal;
		} else {
			npc.serverFlags = ServerFlags.Seasonal;
		}
		npc.state = setPonyState(npc.state, EntityState.PonySitting);
		npc.state |=  EntityState.FacingRight;
		npc.options = { npc : true };
		const dialogues = createRandomDialogue(isHalloween ? {...overmareDialogueFullHalloween, entity: npc} : isChristmas ? {...overmareDialogueFullChristmas, entity: npc} : isNewYears ? {...overmareDialogueFullNewYear, entity: npc} : {...overmareDialogueFull, entity: npc});
		const region = npc.region;
		if(region) {
			const update: EntityUpdateBase ={
				entity: npc,
				flags: UpdateFlags.State
			};
			for (let i = 0; i < region.clients.length; i++) {
				pushUpdateEntityToClient(region.clients[i], update);
			}
		}

		npc.serverUpdate = delta => {
			dialogues.update(delta);
		};
	};
	addOvermare(33.5625, 29.67);
	add(entities.npcOvermareTable(33.5625, 29.75));
	add(entities.npcOvermareChair(33.21875, 29.34));
	if (!isHalloween) {
		add(createSignWithText(32.6875, 28.92, 'Note', `Be Unwavering.`, entities.overmareWorkplaceStatuette));
	}
	if (isChristmas || isNewYears) {
		//const boxOfXmas = add(entities.crateXmasWeapons(29.75, 36));
		//setEntityName(boxOfXmas, 'Box of holiday weapons!');

		add(entities.stablexmastree2(36.3125, 38.375));
		add(entities.stablexmastreestump(36.34375, 38.25));
		add(entities.giftPilePine(36.25, 39.25));
		add(entities.xmasTreeTiny1(31.59375, 28.17));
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

	createStableDoor(38.5, 35, false, world, map);

	//stable door open
	add(entities.stableWallDoor(25.5, 43));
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
	add(entities.stableWallMiddleSideLeft(21, 58.125));
	add(entities.stableWallMiddleSideRight(32, 58.125));
	add(entities.neonStable3(31.75, 47));
	add(entities.neonStable3(31.75, 54));
	add(entities.neonStable2(21.21875, 54));

	add(entities.stableWallMiddleTop(21, 43));
	add(entities.stableWallNoCover(30.5, 28));
	add(entities.stableWallNoCover(36.5, 28));
	add(entities.stableWallNoCover(33.5, 28));
	add(entities.stableInWallNoCover(39, 31));
	add(entities.stableWallSingleNoCover(38.5, 31));
	add(entities.stableWallMiddleSideLeft(38, 31));
	add(entities.stableWallSingleNoCover(40.5, 31));
	add(entities.stableWallSingleNoCover(15.5, 36));
	add(entities.stableWallSingleNoCover(22.5, 34));
	add(entities.stableWallSingleNoCover(17.5, 34));
	add(entities.stableWallSingleNoCover(18.5, 34));
	add(entities.stableWallSingleNoCover(16.5, 36));
	add(entities.stableWallMiddleSideRight(17, 36));
	add(entities.stableWallNoCover(24.5, 34));
	add(entities.stableWallSingleNoCover(26.5, 34));
	add(entities.stableWallSingleNoCover(27.5, 34));
	add(entities.stableWallSingleNoCover(28.5, 34));
	add(entities.stableWallSingle(29.5, 35));
	add(entities.stableWallMiddleCenterBottom (28.875, 36.5));
	add(entities.stableWallMiddleSideLeft(29, 35));
	add(entities.stableWallMiddleSideRight(29, 34));
	add(entities.stableWallSingle(40.5, 35));
	add(entities.stableWallMiddleSideRight(41, 35));
	add(entities.stableWallMiddleSideLeft(15, 43));

	add(entities.stableWallHalf(34.5, 45));
	add(entities.stableWallHalf(37.5, 45));
	add(entities.stableWallHalf(38.5, 45));
	add(entities.stableWallHalfLeft(32.5, 45));

	add(entities.stableWallMiddleSideLeft(32, 45));
	add(entities.stableWallHalfRight(40.5, 45));
	add(entities.stableWallMiddleSideRight(41, 45));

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
	const stableElevator = add(entities.stableElevatorOpen(20.5, 34));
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

	add(entities.stableWallSingle(15.5, 43));
	add(entities.stableWallSingle(16.5, 43));
	add(entities.stableInWallConcrete(17, 43));
	add(entities.stableWallSingle(18.5, 43));
	add(entities.stableInWallConcrete(19, 43));
	add(entities.stableWallSingle(20.5, 43));
	add(entities.stableWallLong(22.5, 43));

	placeInColumn(41, 31, 14, 1, entities.stableWallSideShort, add);
	placeInColumn(29, 28, 9, 1, entities.stableWallSideShort, add);
	placeInColumn(15, 36, 10, 1, entities.stableWallSideShort, add);
	placeInColumn(32, 48, 4, 3, entities.stableWallSide, add);
	placeInColumn(38, 28, 3, 1, entities.stableWallSideShort, add);
	placeInColumn(17, 34, 2, 1, entities.stableWallSideShort, add);
	add(entities.stableWallSideShort(21, 58));
	add(entities.stableWallSideShort(32, 58));

	add(entities.stableWallTopRight(38, 28));
	add(entities.stableWallTopRight(41, 31));
	add(entities.stableWallTopRight(32, 43));
	add(entities.stableWallTopLeft(15, 36));
	add(entities.stableWallTopLeft(17, 34));
	add(entities.stableWallTopLeft(29, 28));
	add(entities.stableWallTop(39.5, 31));
	add(entities.stableWallTop(30, 43));
	add(entities.stableWallTopShort(16, 36));
	add(entities.stableWallSideShort(17, 34));
	add(entities.stableWallSide(41, 47));
	add(entities.stableWallTopShortRight(32.125, 45));
	add(entities.stableWallTopShortLeft(40.5, 45));
	add(entities.stableWallSideBehind(38, 31));
	add(entities.stableWallSideBehind(17, 36));
	add(entities.stableWallLong(22.5, 43));

	add(entities.stableWallSingle(27.5, 43));
	add(entities.stableInWallConcrete(28, 43));
	add(entities.stableWallSingle(29.5, 43));
	add(entities.stableInWallConcrete(30, 43));
	add(entities.stableWallSingle(31.5, 43));

	add(entities.stableWallSingle(21.5, 58));
	add(entities.stableWallSingle(22.5, 58));
	add(entities.stableWallSingle(30.5, 58));
	add(entities.stableWallSingle(31.5, 58));
	add(entities.stableWallTopShort(22, 58.125));
	add(entities.stableWallTopShort(22.46875, 58.125));
	add(entities.stableWallTopShort(30.53125, 58.125));
	add(entities.stableWallTopShort(31, 58.125));

	//medkits
	add(entities.medkitWall1(35.46875, 28));
	add(entities.medkitWall1(29.46875, 43));
	add(entities.medkitWall1(26.46875, 34));

	add(entities.stableWallSideNoCollider(32, 45));
	add(entities.stableWallSideNoCollider(32, 47));

	add(entities.benchMetal(21.5, 43.125));
	add(entities.benchMetal(21.5, 48.125));

	add(entities.stableWallSide(21, 54.75));
	add(entities.stableWallSide(21, 57));


	add(entities.stableWallMiddleSideRight(21, 52.5));

	add(entities.stableWallMiddleTop(16, 43));
	add(entities.stableWallSideNoCollider(16, 45.5));
	placeInColumn(16, 48.5, 3, 3, entities.stableWallSide, add);

	add(entities.stableWallHalfLeft(16.5, 52.5));
	add(entities.stableWallHalf(18.5, 52.5));
	add(entities.stableWallHalfRight(20.5, 52.5));

	add(entities.stableWallMiddleSideLeft(16, 52.5));
	add(entities.stableWallMiddleSideRight(21, 52.5));

	add(entities.collider1x1nofly(20.65625, 48.875));

	add(entities.erTech1(16.1875, 45));
	add(entities.erTech2(16.1875, 47.5));
	add(entities.erTech3(20.09375, 45));

	add(entities.erTech3(31.09375, 45.625));

	add(entities.erTech4(19.9375, 51));
	add(entities.retrochairleftA(19.0625, 49.5));

	add(entities.erTech5(28.53125, 49.875));

	add(entities.stableWallTopShortRight(16.125, 52.5));
	add(entities.stableWallTopShortLeft(20.5, 52.5));
	add(entities.stableWallMiddleCenterTop(21.375, 49.875));
	add(entities.stableWallSideNoCollider(21, 45));
	add(entities.stableWallMiddleCenterBottom(20.875, 46));

	add(entities.stableWallSideShort(21, 51));
	add(entities.stableWallSideNoCollider(21, 51.625));

	add(entities.benchMetal(16.53125, 47.625));
	add(entities.benchMetal(16.53125, 49.875));

	add(entities.cctvMoving(18.21875, 43));
	add(entities.medkitWall1(18.46875, 43));

	add(entities.benchMetal(39.563, 41.125));
	add(entities.table2metal(34.9375, 41));
	add(entities.table2metal(36.46875, 41));
	add(entities.table2metal(38.031, 41));
	add(entities.table2metal(38.031, 39.042));
	add(entities.benchMetal(39.594, 38.958));
	add(entities.benchMetal2(35.281, 43.375));
	add(entities.benchMetal2(37.719, 43.333));
	add(entities.benchMetal2(38, 38.083));
	add(entities.benchMetal(33.531, 41.083));
	add(entities.sparklecola1(38.5, 42.125));
	add(entities.cookiePony(38.563, 42.209));
	add(entities.cookies1(38.063, 39.292));
	add(entities.drinkpink1(34.531, 41.167));
	add(entities.flowerpot1(29.75, 35.25));
	add(entities.lemonade1(34.719, 42.083));
	add(entities.lemonade1(35.469, 42.167));
	add(entities.lemonade1(36.969, 42.042));
	add(entities.lemonade1(38.563, 39.208));
	add(entities.lemonade2(36.34375, 41.5));
	add(entities.drapis1(38.031, 41.625));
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
