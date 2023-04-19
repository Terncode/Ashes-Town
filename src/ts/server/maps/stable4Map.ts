import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, Holiday, ServerFlags, Season } from '../../common/interfaces';
import { hasFlag } from '../../common/utils';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { setEntityName } from '../entityUtils';
import { createCoolDownGive/*, createHoverVoid*/ } from '../controllerUtils';
import * as ctrl from '../controllers';
//import { placeInRow, placeInColumn } from '../mapBuildings';
import { vendingMachineTradeItems } from '../tradeItems';
import { holdItem } from '../playerUtils';
import { createStableDoor, createVendingMachine, pickConfetti, addSpawnPointIndicators } from './utils/mapUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable4.json'), 'utf8'));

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
	}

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

export function createStable4Map(world: World): ServerMap {
	const map = createServerMap('stable4', MapType.Stable, 15, 15, TileType.None, MapUsage.Public);

	map.spawnArea = rect(24.25, 52.75, 2.15, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor4', rect(20, 34.5, 1, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	createStableDoor(38.5, 35, '', world, map);

	//stable door open
	add(entities.stableWallDoor(24, 43));
	add(entities.stableWallDoorArc(25.5, 43));
	add(entities.stableDoorBottom(25.53125, 42.125));
	add(entities.terminalDoorOff(24.3125, 43));

	add(entities.vaultdoorInside (24.4375, 59));
	add(entities.trigger3x1(25.34375, 55)).trigger = (_, client) => goToMap(world, client, 'cave', 'stableEntrance');

	//signs
	add(entities.stabletec(24.5, 34));
	add(entities.stabletec(33.5, 28));

	//elevator
	add(entities.elevatorFloor(20.5, 31.75));
	add(entities.elevatorTop(20.5, 33.75));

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
	add(entities.pipe(15.59375, 36));
	add(entities.pipe(40.34375, 31));

	//overmare room
	add(entities.stableWindowLeft(30, 35));
	add(entities.stableWindow1(31, 35));
	add(entities.stableWindow2(32, 35));
	add(entities.stableWindow1(33, 35));
	add(entities.stableWindow1(34, 35));
	add(entities.stableWindow2(35, 35));
	add(entities.stableWindowRight(36, 35));


	add(entities.benchMetal(40.40625, 31.75));
	add(entities.locker1metal(37.59375, 28.541666666666668));
	add(entities.locker2metal(36.96875, 28.541666666666668));
	add(entities.cabinetoffice1tall(36.34375, 28.125));
	add(entities.cabinetoffice1tall(35.71875, 28.125));
	add(entities.stableStandLibrary2(34.09375, 30.291666666666668));
	add(entities.retrochairrightA(37.15625, 28.875));
	add(entities.terminal1diag2(36.5, 30.416666666666668));
	add(entities.clipboardLying(37.6875, 30.625));
	add(entities.flowerpot1tall3(34.4375, 30.583333333333332));
	add(entities.teapot1tall(35.375, 30.291666666666668)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	add(entities.mug1Tall2(34.96875, 30.5)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1Tall2(34.75, 30.291666666666668)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.table1metal(29.71875, 28));
	add(entities.table1metal(29.71875, 29));
	add(entities.terminal1right(29.71875, 28.041666666666668));
	add(entities.terminal1right(29.71875, 29.041666666666668));
	add(entities.extinguisher1wallmountGlass(30.5, 28));
	add(entities.extinguisher1wallmount(30.5, 28)).interact = createCoolDownGive(entities.extinguisher1held.type);
	add(entities.benchMetal(29.65625, 31.75));
	add(entities.benchMetal2(34.6875, 34.25));
	add(entities.benchMetal2(31.375, 34.25));

	/*const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	hvoid(14, 36.5, 10, false);
	hvoid(15, 46.75, 9, false);
	hvoid(20, 55.75, 4, false);
	hvoid(32, 48.75, 11, false);
	hvoid(41, 31.5, 17, false);
	hvoid(28, 28.5, 6, false);
	hvoid(38.25, 28.5, 3, false);
	add(entities.sewersVoid(15.75, 35.5));

	updateStableMapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateStableMapSeason;

	//const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	//hvoid(15.875, 35.5, 1, false);*/


	createVendingMachine(28.03125, 35, '', world, map, [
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


	add(entities.erTech1(16.28125, 45));
	add(entities.erTech2(16.28125, 47.5));
	add(entities.erTech3(20.25, 45));

	add(entities.erTech3(31, 45.625));

	add(entities.erTech4(20.0625, 51));
	add(entities.retrochairleftA(19.0625, 49.5));

	add(entities.erTech5(28.53125, 49.34));

	add(entities.benchMetal(16.65625, 49.375));

	add(entities.extinguisher1wallmount(16.4375, 36)).interact = createCoolDownGive(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmountGlass(16.4375, 36));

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
	add(entities.cookiePony(38.563, 42.208));
	add(entities.cookies1(38.063, 39.292));
	add(entities.drinkpink1(34.531, 41.167));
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
	add(kuler(29.71875, 35.625));
	add(entities.flowerpot1(30.625, 35.25));
	add(entities.table1metal(30.625, 35.084));

	//walls
	add(entities.stableWallHalf(33, 45));
	add(entities.stableWallHalf(36, 45));
	add(entities.stableWallHalfSingle(39, 45));
	add(entities.stableWall(40, 35));
	add(entities.stableWallLongNoCover(22, 34));
	add(entities.stableWallLongNoCover(25, 34));
	add(entities.stableWallNoCover(17, 34));
	add(entities.stableWallNoCover(18, 34));
	add(entities.stableWallNoCover(15, 36));
	add(entities.stableWallNoCover(16, 36));
	add(entities.stableWallNoCover(28, 34));
	add(entities.stableWallLong(21, 43));
	add(entities.stableWall(16, 43));
	add(entities.stableWall(31, 43));
	add(entities.stableWallLongNoCover(29, 28));
	add(entities.stableWallLongNoCover(32, 28));
	add(entities.stableWallLongNoCover(35, 28));
	add(entities.stableWallTopCorner1(29, 28));
	add(entities.stableWallTopCorner2(40.75, 31));
	add(entities.stableWallTopMiddleSideRight(29, 34));
	add(entities.stableWallTopMiddleSideRight(40.75, 35));
	add(entities.stableWallTopCorner2(31.75, 43));
	add(entities.stableWallTopCorner1(15, 36));
	add(entities.stableWallTopCorner4(16.75, 36));
	add(entities.stableWallTopCorner1(16.75, 34));
	add(entities.stableWallLeftNoCover(15, 43));
	add(entities.stableWallTopSide(15, 39));
	add(entities.stableWallTopSide(15, 42));
	add(entities.stableWallTopSide(40.75, 38));
	add(entities.stableWallTopSide(40.75, 41));
	add(entities.stableWallTopSideShortDouble(40.75, 33));
	add(entities.stableWallTopSide(29, 31));
	add(entities.stableWallTopSideShort(29, 32));
	add(entities.stableWallHalfRight1(40, 45));
	add(entities.stableWallTopCorner4(40.75, 45));
	add(entities.stableWallTopSideShortDouble(40.75, 43));
	add(entities.stableWallHalfLeft1(32, 45));
	add(entities.stableWallTopMiddleSideLeft(31.75, 45));
	add(entities.stableWallTopSide(31.75, 48));
	add(entities.stableWallTopSide(31.75, 51));
	add(entities.stableWallTopSide(31.75, 54));
	add(entities.stableWallTopSide(16, 46));
	add(entities.stableWallTopSide(16, 49));
	add(entities.stableWallTopSideShortDouble(16, 51));
	add(entities.stableInWallConcrete(17, 43));
	add(entities.stableInWallConcrete(19, 43));
	add(entities.stableWall(18, 43));
	add(entities.stableWall(20, 43));
	add(entities.stableWallTopMiddleTop(16, 43));
	add(entities.stableWallTopMiddleTop(21, 43));
	add(entities.stableWallTopSideShortEndBottom(21, 45));
	add(entities.stableWallTopSideShort(21, 44));
	add(entities.stableWallHalfLeft2(16, 52));
	add(entities.stableWallHalfRight1(20, 52));
	add(entities.stableWallHalf(17, 52));
	add(entities.stableWallTopSideShortEndTop(21, 48));
	add(entities.stableWallTopSide(21, 55));
	add(entities.stableWallTopMiddleSideRight(21, 52));
	add(entities.stableWallMiddle(21, 46));
	add(entities.stableWallTopSideShortDouble(21, 50));
	add(entities.stableWall(29, 35));

	add(entities.stableWall(27, 43));
	add(entities.stableWall(29, 43));
	add(entities.stableInWallConcrete(28, 43));
	add(entities.stableInWallConcrete(30, 43));
	add(entities.stableWallTopSideShortEndBottom(29, 35));
	add(entities.stableWallMiddle(29, 36));
	add(entities.stableWallTopMiddleSideLeft(29, 35));
	add(entities.stableWallLeftNoCover(38, 31));
	add(entities.stableInWallNoCover(39, 31));
	add(entities.stableWallNoCover(40, 31));
	add(entities.stableWallTopCorner2(38, 28));
	add(entities.stableWallTopSideShortDouble(38, 30));
	add(entities.stableWallNoCover(21, 58));
	add(entities.stableWallNoCover(22, 58));
	add(entities.stableWallLeftNoCover(30, 58));
	add(entities.stableWallNoCover(31, 58));
	add(entities.stableWallTopMiddleSideLeft(21, 58));
	add(entities.stableWallTopSideShort(21, 56));
	add(entities.stableWallTopMiddleSideRight(31.75, 58));
	add(entities.stableWallTopSideShortDouble(31.75, 56));
	add(entities.stableWallTopShortEndLeft(30, 58));
	add(entities.stableWallTopShortEndRight(22, 58));

	add(entities.posterholderSafe(23, 43));
	add(entities.posterSafeTall(23, 43));
	add(entities.cctvMoving(24.03125, 43));
	add(entities.terminalStableOnline(27.094, 43));
	add(entities.medkitWall1(29.5, 43));
	add(entities.terminalStableOnline(18.094, 34));
	add(entities.cctv2(17.344, 34));
	add(entities.trashbin2b(40.3125, 35.625));
	add(entities.medkitWall1(26.5, 34));
	add(entities.cctv1(40.125, 35));
	add(entities.medkitWall1(38.5, 31));
	add(entities.benchMetal2(24.438, 34));
	add(entities.benchMetal(21.625, 43.042));
	add(entities.benchMetal(21.625, 47.25));
	add(entities.benchMetal(31.375, 47.25));
	add(entities.ventFanOn(31.5, 28));
	add(entities.ventFanOn(35.5, 28));
	add(entities.posterHardworkTall(22.5, 34));
	add(entities.posterholderwork(22.5, 34));

	add(entities.neonStable2(15.344, 39));
	add(entities.neonStable3(40.625, 39));
	add(entities.neonStable1(31, 35));
	add(entities.neonStable1(35, 35));
	add(entities.neonStable1(30, 28));
	add(entities.neonStable1(36, 28));
	add(entities.neonStable1(24, 34));
	add(entities.neonStable2(16.344, 45));
	add(entities.neonStable2(16.344, 50));
	add(entities.neonStable2(21.344, 56));
	add(entities.neonStable3(31.625, 56));
	add(entities.neonStable2(21.344, 44));
	add(entities.neonStable3(31.625, 44));

	add(entities.stableRailingFrontLeft(27, 50));
	add(entities.stableRailingFrontMiddle(28, 50));
	add(entities.stableRailingFrontMiddle(29, 50));
	add(entities.stableRailingFrontMiddle(30, 50));
	add(entities.stableRailingFrontMiddle(22, 50));
	add(entities.stableRailingFrontRight(23, 50));
	add(entities.stableRailingFrontEntranceLeft(21, 50));
	add(entities.stableRailingFrontEntranceRight(31, 50));
	add(entities.stableRailingFrontEntranceLeft2(24, 48));
	add(entities.stableRailingFrontEntranceRight2(27, 48));
	add(entities.stableStairsVertical3(24, 47.75));

	const ctrls = map.controllers;

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.confettiGun], 3, pickConfetti, undefined, undefined, undefined,
		() => world.holiday === Holiday.NewYears));

	ctrls.push(new ctrl.UpdateController(map));

	if(DEVELOPMENT || BETA) {
		const xxx = 5;
		const yyy = 5;
		const yyy1 = 0;
		const yyy2 = 0;
		const yyy3 = 4;
		const yyy4 = 4;
		const xxx1 = 0;
		const xxx2 = 4;
		const xxx3 = 0;
		const xxx4 = 4;
		add(entities.signQuestion(0 + xxx + xxx1, 0 + yyy + yyy1 - 1));
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		add(entities.triggerHouseDoor(0 + xxx + xxx1, 0 + yyy + yyy1)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
		
		add(entities.signQuestion(0 + xxx + xxx2, 0 + yyy + yyy2 - 1));
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		add(entities.triggerHouseDoor(0 + xxx + xxx2, 0 + yyy + yyy2)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2Right');
		
		add(entities.signQuestion(0 + xxx + xxx3, 0 + yyy + yyy3 - 1));
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		add(entities.triggerHouseDoor(0 + xxx + xxx3, 0 + yyy + yyy3)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
		
		add(entities.signQuestion(0 + xxx + xxx4, 0 + yyy + yyy4 - 1));
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');
		add(entities.triggerHouseDoor(0 + xxx + xxx4, 0 + yyy + yyy4)).trigger = (_, client) => goToMap(world, client, 'stable4', 'stableFloor4');

		add(entities.stableElevatorOpen(35, 5))
		add(entities.stableElevatorOpen(60, 5));

		add(entities.testmap4(14, 3));
	}

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
