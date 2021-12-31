import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity, EntityUpdateBase } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createstableKitty, pickConfetti, createstableKittyXmas, createstableKittyHalloween, createStableDoor, createVendingMachine, createNpc } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, ServerFlags, Holiday, MessageType, Season, EntityState, UpdateFlags } from '../../common/interfaces';
import { rect } from '../../common/rect';
import { stableDoorAnimation } from '../../common/entities';
import { createCoolDownGive, createHoverVoid } from '../controllerUtils';
import { teleportTo, holdItem } from '../playerUtils';
import { pushUpdateEntityToClient, setEntityAnimation, setEntityName } from '../entityUtils';
import * as entities from '../../common/entities';
import * as ctrl from '../controllers';
import { point, hasFlag } from '../../common/utils';
import { sayToAll } from '../chat';
import { placeInRow, placeInColumn, xmasTree } from '../mapBuildings';
import { foodItemTrade, vendingMachineTradeItems } from '../tradeItems';
import { setPonyState } from '../../common/entityUtils';
import { createTrade, openClientTrade } from '../trade';
import { createSpeechDialogue, muffinTimeDialogues } from '../dialogues';
import { definedLocalization } from '../../client/gameUtils';


const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable2.json'), 'utf8'));
//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
//const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable2floor3.json'), 'utf8'));
//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!

//trader
const foodTraderMessage = definedLocalization.define({
	default: 'Feeling hungry?',
	ru: 'Как насчёт подкрепиться?'
});
const foodTrader= point(8.15625, 11.92);
const traderTraderRef = createTrade(foodTrader.x, foodTrader.y);
traderTraderRef.updateTrades(foodItemTrade, foodTraderMessage);

const createFoodTrader = (x: number, y: number, holiday: Holiday, add: (serverEntity: ServerEntity) => ServerEntity) => {
	let info = '';
	if (holiday === Holiday.Halloween) {
		info = 'IBK0h2KeQBdRMCTnyI48HA1KSUrfYiOSYTrMhhf/rhLGawDGaACIb0U5HA+EcEd1m83M4/1LY4F7IJUEEAAVggEAA24AJ+AAYAB0FIQsEpSwilKCkMhjk4AGIQqAYxjHMjhIY8AAwAoBQgIQWCVLZgBWtA4hCteQpCghGAAShIA=';
	} else if (holiday === Holiday.Christmas || holiday === Holiday.NewYears) {
		info = 'IBS0h2KeQBdRMCTnyI48HA3l5eWgABl4ABP///+SYTrMhhf/rhLGawDGaACIb0U5HA+EcEd1m83M4/1LY4F7IJUEEAAVggEAA24AJ+AAYAB0FIQsEpSwilKCOGAMc5zE4AIIQrcdKOEh0wADACgFSghBYLY12AFe8ECEK+JCkKCU5ABSVA==';
	} else {
		info = 'IBS0h2KeQBdRMCTnyI48HA3///86RmJNVHtHV3ySYTrMhhf/rhLGawDGaACIb0U5HA+EcEd1m83M4/1LY4F7IJUEEAAVggEAA24AJ+AAYAB0FIQsEpSwilKCkADE4AHIQqAhCEGQjhIk0AAwAoBUoIQWC2NdgBXvBAhCviQpCglOQAUlQA==';
	}
	const npc = createNpc(x, y, 'Muffin Time', info, add,	false, client => openClientTrade(client, traderTraderRef.trader));
	npc.state = setPonyState(npc.state, EntityState.FacingRight);
	const dialogue = createSpeechDialogue({
		...muffinTimeDialogues,
		entity: npc,
	});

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
	npc.serverUpdate = (delta) => {
		dialogue.update(delta);
	};
};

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
	const isNewYears = holiday === Holiday.NewYears;
	const isChristmas = holiday === Holiday.Christmas;
	const isHalloween = holiday === Holiday.Halloween;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	function addEntities(entities: ServerEntity[]) {
		return entities.map(add);
	}

	const catWaypoints = [
		point(4.75, 14.5),
		point(12.5, 14.125),
		point(22, 14.75),
		point(18.5, 14.75),
		point(15.56, 20.83),
		point(15.56, 23.83),
		point(25.16, 22.83),
		point(26.28, 18.13),
		point(28.59, 19.13),
		point(29.41, 22.38),
		point(32, 27),
		point(21, 26),
		point(12, 27),
		point(10, 34),
		point(18.25, 33),
		point(28, 34),
		point(31, 33.5),
		point(34, 30),
		point(34.5, 34),
		point(42, 33),
		point(44, 36.5),
		point(51, 33),
		point(44, 33),
		point(42, 25),
		point(39.5, 22.25),
		point(34.25, 24.1),
		point(34.25, 16),
		point(33.5, 13.25),
		point(32, 15.25),
		point(34.75, 22.25),
		point(34, 26),
		point(23.28, 26.83),
		point(15.56, 22.33),
		point(16, 20),
		point(9, 18.5),
		point(8.5, 14),
	];

	if (isChristmas || isNewYears) {
		add(entities.gingerbreadhouseTall(23.5, 14.5));
		add(entities.table1metal(23.5, 14.25));
	} else {
		add(entities.pizzabox1(23.5, 14.3));
		add(entities.table1metal(23.5, 14.25));
	}

	if (isChristmas || isNewYears) {
		add(entities.xmasTreeTiny2(10.156, 10.292));
		add(entities.xmasTreeTiny1(10.281, 38.167));
		add(entities.xmasTreeTiny3(51.469, 39.5));
		add(entities.xmasTreeTiny1(45.625, 17.75));
		add(entities.xmasTreeTiny2(28.65625, 32.17));
		xmasTree(27.59375, 22.375, add);
		add(entities.giftPile4(26.406, 23.292));
		add(entities.giftPile2(28.469, 23.5));
		//stableKittyxmas
		addEntities(createstableKittyXmas(catWaypoints));
		//left column
		add(entities.meshura2left(13.71875, 32.42));
		add(entities.meshura1(13.96875, 32));
		add(entities.meshura1(15, 32));
		add(entities.meshura1(16, 32));
		add(entities.meshura1(17, 32));
		add(entities.meshura1(18, 32));
		add(entities.meshura1(19, 32));
		add(entities.meshura2right(20.03125, 32.42));

		//right column
		add(entities.meshura2left(34.71875, 32.42));
		add(entities.meshura1(34.96875, 32));
		add(entities.meshura1(36, 32));
		add(entities.meshura1(37, 32));
		add(entities.meshura1(38, 32));
		add(entities.meshura1(39, 32));
		add(entities.meshura1(40, 32));
		add(entities.meshura2right(41.03125, 32.42));

		//kitchen
		add(entities.meshura1kitchen(3, 10));
		add(entities.meshura1kitchen(4, 10));
		add(entities.meshura1kitchen(5, 10));
		add(entities.meshura1kitchen(6, 10));
		add(entities.meshura1kitchen(7, 10));
		add(entities.meshura1kitchen(8, 10));
		add(entities.meshura1kitchen(9, 10));
		add(entities.meshura1kitchen(10, 10));
		add(entities.meshura1kitchen(11, 10));
		add(entities.meshura1kitchen(12, 10));
		add(entities.meshura1kitchen(13, 10));
		add(entities.meshura1kitchen(14, 10));
		add(entities.meshura1kitchen(15, 10));
		add(entities.meshura1kitchen(16, 10));
		add(entities.meshura1kitchen(17, 10));
		add(entities.meshura1kitchen(18, 10));
		add(entities.meshura1kitchen(19, 10));
		add(entities.meshura1kitchen(20, 10));
		add(entities.meshura1kitchen(21, 10));
		add(entities.meshura1kitchen(22, 10));
		add(entities.meshura1kitchen(23, 10));
		add(entities.meshura1kitchen(24, 10));


		add(entities.stableWallSideShort(3, 10.125));
	}

	if (isHalloween) {
		add(entities.halloweenBannerBloodwings(16.5, 22));
		add(entities.halloweenBannerJackos(28.40625, 32));
		addEntities(createstableKittyHalloween(catWaypoints));
		add(entities.skull4(21.28125, 45.8));
		add(entities.bloodfloor2(19.71875, 45.55));
		add(entities.bloodFan(18.1875, 32));
		add(entities.bloodStableDoor(26.875, 10));
		add(entities.jacko27(11.15625, 12.417));
		add(entities.jacko27(6.59375, 40.084));
		add(entities.jacko27(41.46875, 17.67));
		add(entities.jacko65(50.53125, 22.125));
		add(entities.jackoOn(24.53125, 46.625));
		add(entities.jacko62(46.375, 17.625));
		add(entities.jacko75(5.5, 4.625));
	}

	if (!isChristmas && !isNewYears && ! isHalloween) {
		addEntities(createstableKitty(catWaypoints));
	}

	if (isNewYears) {
		add(entities.newYearBanner(36.34375, 22.042));

		add(entities.confetti4(9.21875, 10.25));
		add(entities.confetti4(5.15625, 12));
		add(entities.confettiPile3(5.46875, 11.75));
		add(entities.confetti2(10.84375, 13.67));
		add(entities.confetti4(11.28125, 14.125));
		add(entities.confetti4(14.46875, 15));
		add(entities.confettiPile1(8.34375, 10.5));
		add(entities.confetti2(18.0625, 16));
		add(entities.confetti4(20.4375, 14.875));
		add(entities.confetti1(32.0625, 11.25));
		add(entities.confetti3(30.75, 12.59));
		add(entities.confettiPile3(28.84375, 13.46));
		add(entities.confetti4(33.6875, 13.875));
		add(entities.confetti4(47.375, 10.375));
		add(entities.confetti4(4.75, 23.42));
		add(entities.confettiPile3(8.15625, 15.625));
		add(entities.confetti1(9.5625, 23.375));
		add(entities.confetti4(9.28125, 18.21));
		add(entities.confetti4(14.8125, 20.25));
		add(entities.confetti1(16.21875, 22.34));
		add(entities.confetti3(30.4375, 16.59));
		add(entities.confetti5(27.46875, 17.5));
		add(entities.confetti1(36.03125, 22.625));
		add(entities.confetti2(32.625, 23.8));
		add(entities.confetti3(38.46875, 22.96));
		add(entities.confettiPile2(33.21875, 17.75));
		add(entities.confettiPile2(38.21875, 16.375));
		add(entities.confetti1(42.625, 23.125));
		add(entities.confetti1(47.71875, 17.92));
		add(entities.confetti4(47.375, 23));
		add(entities.confettiPile3(44.90625, 23.1));
		add(entities.confetti2(11.28125, 27.59));
		add(entities.confetti3(12.25, 24.59));
		add(entities.confetti1(23.78125, 24.46));
		add(entities.confetti2(22.46875, 27.5));
		add(entities.confetti3(21.875, 24.42));
		add(entities.confetti1(32.78125, 27.375));
		add(entities.confetti2(44.875, 28.1));
		add(entities.confetti4(43.96875, 25.55));
		add(entities.confetti1(7.53125, 33));
		add(entities.confettiPile2(4.78125, 32.875));
		add(entities.confettiPile1(19.375, 11));
		add(entities.confetti1(26.53125, 11));
		add(entities.confetti2(28.8125, 19));
		add(entities.confetti3(26.21875, 14));
		add(entities.confetti3(24.625, 22.25));
		add(entities.confetti3(12.65625, 32.84));
		add(entities.confetti3(11.1875, 33.8));
		add(entities.confetti3(10.90625, 32.8));
		add(entities.confetti5(8.28125, 39.46));
		add(entities.confetti1(21.40625, 33));
		add(entities.confetti3(23.40625, 33.34));
		add(entities.confetti3(22.8125, 39.42));
		add(entities.confetti1(28.125, 39.67));
		add(entities.confettiPile1(25.40625, 32.25));
		add(entities.confetti2(33.15625, 32.8));
		add(entities.confetti3(39.78125, 33.59));
		add(entities.confetti1(44.5625, 32.75));
		add(entities.confetti4(47.90625, 39.75));
		add(entities.confetti4(39.75, 40.709));
		add(entities.confetti4(48.71875, 33.3));
		add(entities.confettiPile3(50.6875, 34));
		add(entities.confetti1(5.125, 42.625));
		add(entities.confetti3(7.4375, 40.75));
		add(entities.confetti3(4.5625, 41.875));
		add(entities.confettiPile2(4.4375, 39.5));
		add(entities.confetti1(9.96875, 40.96));
		add(entities.confetti3(17.1875, 41));
		add(entities.confetti3(16.28125, 40.17));
		add(entities.confettiPile2(21.65625, 41.21));
		add(entities.confetti3(31.53125, 40.25));
		add(entities.confetti3(28, 28.5625));
		add(entities.confetti3(25.875, 44.875));
		add(entities.confetti1(23.59375, 44.5));
		add(entities.confetti2(31.21875, 44.75));
		add(entities.confetti4(30.3125, 38.5));
		add(entities.confetti5(30.65625, 40.59));
		add(entities.confetti1(38.84375, 44));
		add(entities.confetti3(35.59375, 42.75));
		add(entities.confetti3(33, 43.5));
		add(entities.confetti1(46.71875, 40.67));
		add(entities.confetti3(45.0625, 41.5));
	}
	createFoodTrader(foodTrader.x, foodTrader.y, world.holiday, add);
}

function updateStable2MapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createStable2Map(world: World): ServerMap {
	const map = createServerMap('stable2', MapType.Stable, 7, 7, TileType.None, MapUsage.Public);

	map.spawnArea = rect(25, 33, 5, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor2', rect(27, 32.5, 1, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	createStableDoor(32.5, 22, false, world, map);
	createStableDoor(39.5, 22, false, world, map);
	createStableDoor(8.5, 38, true, world, map);
	//createStableDoor(27.5, 38, false, world, map);
	createStableDoor(38.5, 38, false, world, map);
	createStableDoor(47.5, 38, false, world, map);
	createStableDoor(39.5, 16, false, world, map);
	createStableDoor(49.5, 17, false, world, map);

	add(entities.collider3x1nofly(26.03125, 9.125));

	//stable door NO ACCESS
	const addNOACCESS = (x: number, y: number) => {
		const door = add(entities.stableDoor(x, y));
		setEntityAnimation(door, stableDoorAnimation.Closed);
		const terminalOn = add(entities.terminalDoorDenied(x - 1.1875, y));
		const terminalOff = add(entities.terminalDoorOff(x - 1.1875, y));
		add(entities.stableDoorAlarm(x, y));
		const wall = add(entities.stableWallDoorNoCover(x, y));
		const light = add(entities.stableDoorLightRed(x - 1.1875, y - 1.25));
		remove(terminalOn);
		remove(light);
		add(entities.stableWallDoorArc(x, y));
		let boopDelay = 5;
		let activated = false;

		wall.boopY = 0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5;
		wall.boopX = -1.25 | -1.26 | -1.27 | -1.28 | -1.29;
		wall.boop = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(terminalOff, 'ACCESS DENIED', 'ACCESS DENIED', MessageType.Supporter1, {}), 15);
				add(terminalOn);
				add(light);
				boopDelay = 5;
				activated = true;
			}
		};
		wall.interact = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(terminalOff, 'ACCESS DENIED', 'ACCESS DENIED', MessageType.Supporter1, {}), 15);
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
	addNOACCESS(27.5, 10);
	add(entities.stableDoorBottomTransp(27.5, 9.125));

	//extra triggers
	const addExtraTrigger = (x: number, y: number) => {
		const trigger = add(entities.triggerStableDoorTall(x, y));
		trigger .trigger = (_, client) => world.kick(client, 'unstuck');
	};
	addExtraTrigger(40.53125, 15.85);
	addExtraTrigger(7.40625, 38.25);
	addExtraTrigger(48.78125, 38);
	addExtraTrigger(39.78125, 38);
	addExtraTrigger(25.84375, 38.125);
	addExtraTrigger(25.90625, 38.5);
	addExtraTrigger(9.46875, 38.125);
	addExtraTrigger(9.40625, 38.625);
	add(entities.triggerStableDoorTall2(38.4375, 16.34)).trigger = (_, client) => world.kick(client, 'unstuck');


	//const addStableDoorOpen = (x: number, y: number) => {
	//	const entity = add(entities.stableDoor(x, y));
	//	setEntityAnimation(entity, stableDoorAnimation.Open);
	//};
	//addStableDoorOpen(16.5, 22);

	//walls
	add(entities.stableWallSecurityNoCover(38.625, 10));
	add(entities.stableWallSecurityNoCover(41.59375, 10));
	add(entities.stableWallSecurityNoCover(44.59375, 10));
	add(entities.stableWallSecurityNoCover(47.59375, 10));
	add(entities.stableWallSecurityNoCover(50.5625, 10));

	//kitty doors
	add(entities.stableWallKitty(34.5, 22));
	add(entities.stableKittyDoor1(34.5, 22.05));
	add(entities.stableKittyDoor2(34.65625, 21.8));

	add(entities.stableWallArc(15.5, 22));

	//corridor benches
	add(entities.benchMetal2(48.9375, 32));
	add(entities.benchMetal2(5.9375, 32));
	add(entities.benchMetal2(43.9375, 22));
	add(entities.benchMetal2(48.9375, 22));

	//things
	add(entities.stablecafestand1(6.3125, 12.42));
	add(entities.stablecafestand2(11.125, 10.042));
	add(entities.stablecafestand3(3.125, 12.25));
	add(entities.cafestandglass1(6.3125, 12.42));
	add(entities.cafestandglass2(11.125, 10.084));
	add(entities.radio1Tall(6.3125, 12.46));

	add(entities.collider3x1nofly(5.40625, 12.375));
	add(entities.collider3x1nofly(7.875, 12.375));
	add(entities.collider3x1nofly(9.125, 12.375));
	add(entities.collider3x1nofly(5.40625, 12.125));
	add(entities.collider3x1nofly(7.875, 12.125));
	add(entities.collider1x3nofly(10.34375, 9.84));
	add(entities.collider1x3nofly(11.125, 9.84));

	//kitchen
	add(entities.mug1tall(13.21875, 9.21)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1tall(13.34375, 9.375)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1tall(13.75, 9.46)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1tall(13.53125, 9.55)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1tall(13.25, 9.71)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1tall(13.65625, 9.8)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.teapot1tall(13.65625, 9.09)).interact = createCoolDownGive(entities.teapot1heldFree.type);

	add(entities.radio1Tall(8.75, 4.25));

	add(entities.stableWallArcKitchen(5.5, 10));
	add(entities.stableWallArcKitchenDoors(5.5, 10));
	add(entities.stableWallSingle(6.5, 10));
	add(entities.stableWindowKitchen(8.5, 10));

	add(entities.stellar1metal(3.875, 4.542));
	add(entities.fridge2clean(5.25, 4.375));
	add(entities.fridge2clean(6.46875, 4.375));
	add(entities.fridge2clean(7.6875, 4.375));
	add(entities.table1metalstableonly(8.4375, 4.25));
	add(entities.microwaveTall(14.375, 4.5));
	add(entities.oven(10.5, 4.09));
	add(entities.oven(11.46875, 4.09));
	add(entities.oven(12.4375, 4.09));
	add(entities.ovenside(9.78125, 4.2));
	add(entities.pan1(10.125, 4.209)).interact = createCoolDownGive(entities.pan2.type);
	add(entities.pan1(12.5625, .209)).interact = createCoolDownGive(entities.pan2.type);
	add(entities.pan2(11.3125, 4.625)).interact = createCoolDownGive(entities.pan2.type);
	add(entities.benchMetal(14.5, 5.375));

	add(entities.kitchencabinet1(13.40625, 4.09));
	add(entities.kitchencabinet2(14.375, 4.09));
	add(entities.bowl2Tall(13.4375, 4.25));
	add(entities.knifeTall(4, 4.59));

	add(entities.table1metal(11.65625, 8.75));
	add(entities.table1metal(12.5625, 8.75));
	add(entities.table1metal(13.46875, 8.75));
	add(entities.table1metal(14.375, 8.75));

	add(entities.teapot1tall(9.03125, 4.375)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	add(entities.mug1tall(8.6875, 4.5)).interact = createCoolDownGive(entities.mug1.type);

	add(entities.neonStable1(6.5, 4));
	add(entities.neonStable1(11.5, 4));

	add(entities.metalshelf1(3.125, 12.625));
	add(entities.lemonade2Tall2(3.28125, 12.625));
	add(entities.drapis1Tall2(3.25, 12.625));
	add(entities.sparkleCola1Tall2(3.28125, 12.625));
	add(entities.evergrain1Tall2(3.25, 12.625));
	add(entities.collider1x3nofly(3, 10));
	add(entities.benchMetal(14.5, 11.125));
	add(entities.table2metal(16, 11));
	add(entities.benchMetal(17.59375, 11.125));

	add(entities.benchMetal(20.5, 11.125));
	add(entities.table2metal(22, 11));
	add(entities.benchMetal(23.59375, 11.125));

	add(entities.benchMetal(4, 16.125));
	add(entities.table2metal(5.5, 16));
	add(entities.benchMetal(7.09375, 16.125));

	add(entities.benchMetal(10.5, 16.125));
	add(entities.table2metal(12, 16));
	add(entities.benchMetal(13.59375, 16.125));

	add(entities.benchMetal(20.5, 16.125));
	add(entities.table2metal(22, 16));
	add(entities.benchMetal(23.59375, 16.125));

	/*add(entities.benchMetal(23, 41.125));
	add(entities.table2metal(24.5, 41));
	add(entities.benchMetal(26, 41.125));
	add(entities.benchMetal2(24.5, 40.25));
	add(entities.benchMetal2(24.5, 43.625));

	add(entities.benchMetal(29, 41.125));
	add(entities.table2metal(30.5, 41));
	add(entities.benchMetal(32, 41.125));
	add(entities.benchMetal2(30.5, 43.625));
	add(entities.retrotvsquare(30.5, 41.125));
	add(entities.retrotvsquarenoise(30.5, 41.125));*/

	//living quarters
	//left room
	add(entities.benchMetal2(35.40625, 38));
	add(entities.bedLeft(35.34375, 41.5));
	add(entities.bedLeft(35.34375, 43.5));
	add(entities.bedLeft(35.34375, 45.5));
	add(entities.bedLeft(35.34375, 47.5));
	add(entities.bedRight(41.6875, 41.5));
	add(entities.bedRight(41.6875, 43.5));
	add(entities.bedRight(41.6875, 45.5));
	add(entities.bedRight(41.6875, 47.5));
	//right room
	add(entities.benchMetal2(44.40625, 38));
	add(entities.bedLeft(44.34375, 41.5));
	add(entities.bedLeft(44.34375, 43.5));
	add(entities.bedLeft(44.34375, 45.5));
	add(entities.bedLeft(44.34375, 47.5));
	add(entities.bedRight(50.6875, 41.5));
	add(entities.bedRight(50.6875, 43.5));
	add(entities.bedRight(50.6875, 45.5));
	add(entities.bedRight(50.6875, 47.5));


	//terminals
	/*add(entities.terminal(4.5, 22.042));
	add(entities.terminalScan(4.59375, 22.042));
	add(entities.terminalButtons(4.625, 22.042));
	add(entities.terminalOn(30.8125, 38.05));
	add(entities.terminalScan(30.90625, 38.05));
	add(entities.terminalButtons(30.93755, 38.05));*/
	add(entities.terminalStableOnline(4.09375, 22));
	add(entities.terminalStableOnline(40.09375, 38));
	add(entities.terminalStableOffline(49.09375, 38));

	add(entities.terminal1leftStable(42.375, 38.042));
	add(entities.table1metal(42.375, 38));
	add(entities.terminal1leftStable(51.375, 38.042));
	add(entities.table1metal(51.375, 38));

	//crates
	add(entities.crate1A(36.25, 19.71));
	add(entities.crate1ATall(35.9375, 19.75));
	add(entities.crate1B(35.3125, 18.71));
	add(entities.crate1B(36.40625, 18.59));


	add(entities.collider2x1nofly(34.46875, 18.625));
	add(entities.collider2x1nofly(34.46875, 18.792));

	//security room
	add(entities.stablecagenew1(38.625, 12));
	add(entities.stablecagenew1(40.97, 12));
	add(entities.stablecagenew1(43.3125, 12));

	add(entities.stableWallMiddleCenterBottomNoColliderSecurity(39.21875, 12));
	add(entities.stableWallMiddleCenterBottomNoColliderSecurity(41.5625, 12));
	add(entities.stableWallMiddleCenterBottomNoColliderSecurity(43.90625, 12));

	add(entities.wallsweapons2(48.59375, 10)).interact = createCoolDownGive(entities.baton.type);
	add(entities.mane6shelf(42.65625, 16.042));
	add(entities.radio1Tall(41.3125, 16.125));
	add(entities.posterWoodenboardTallSecurity(42.9375, 16.042));
	add(entities.cabinetoffice1tall(44.53125, 16.042));

	add(entities.stableWallSideShortNoCollider(11, 41));
	add(entities.stableWallSideShortNoCollider(11, 42));
	add(entities.stableWallMiddleCenterBottom(44.875, 18.75));
	add(entities.stableWallMiddleCenterBottomMedical(10.875, 42.75));
	add(entities.stableWallMiddleCenterBottomMedical(16.875, 46));

	add(entities.cctvscreen(46.0625, 10.042));
	add(entities.cctvscreenscan(46.15625, 10.084));

	add(entities.benchMetal(48, 11.25));
	add(entities.benchMetal(49, 11.25));

	add(entities.stableWallMiddleSideRight(52, 17));
	add(entities.stableWallMiddleSideLeft(45, 17));

	add(entities.stablesecuritystand1(41.78125, 17.67));
	add(entities.stablesecuritystand2(40.78125, 16.084));
	add(entities.stablesecuritystand3(44.40625, 17.67));

	add(entities.terminal1rightTall(40.90625, 17.709));
	add(entities.retrochairrightA(42.5, 16.34));

	add(entities.locker2metal(50.21875, 10.42));
	add(entities.locker2metal(50.875, 10.42));
	add(entities.locker2metal(51.53125, 10.42));

	add(entities.locker1metalside(51.53125, 10.96));
	add(entities.locker1metalside(51.53125, 11.84));
	add(entities.locker1metalside(51.53125, 12.71));
	add(entities.locker1metalside(51.53125, 13.59));
	add(entities.locker1metalside(51.53125, 14.46));
	add(entities.locker1metalside(51.53125, 15.34));

	add(entities.locker1metalside(45.4375, 12.71));
	add(entities.locker1metalside(45.4375, 13.59));
	add(entities.locker1metalside(45.4375, 14.46));
	add(entities.locker1metalside(45.4375, 15.34));

	add(entities.muffin1tall(51.34375, 10.46));
	add(entities.tablefan1tall(42.875, 18));

	//hospital room
	add(entities.trashbin2b(11.46875, 46.5));
	add(entities.table1metal(10.25, 38.1));
	add(entities.table1metal(10.25, 39.1));
	add(entities.stablemedicalsofa1(3.125, 41.625));
	add(entities.stablemedicalsofa2(3.125, 45.5));
	add(entities.hospitalbedRight(12.3125, 38));
	add(entities.hospitalbedRight(12.3125, 40));
	add(entities.hospitalbedRight(12.3125, 44.34));
	add(entities.hospitalbedLeft(20.75, 38.1));
	add(entities.hospitalbedLeft(20.75, 40.125));
	add(entities.hospitalbedLeft(20.75, 42.55));
	add(entities.hospitalbedLeft(20.75, 45.375));
	add(entities.hospitalbedLeft(20.75, 48));
	add(entities.posterHospitalxray1(13.5, 38));
	add(entities.posterHospitalxray2(18.6875, 38));
	add(entities.posterWoodenboardTall(5.09375, 38));
	add(entities.cabinetoffice1tall(3.4375, 38.1));
	add(entities.cabinetoffice1tall(4.09375, 38.1));
	add(entities.stablemedicalstand1(5.71875, 40.084));
	add(entities.stablemedicalstand2(6.03125, 38.0417));
	add(entities.stablemedicalstand3(3.125, 40.084));
	add(entities.radio1Tall(6.34375, 38.084));
	add(entities.terminal1leftTall(6.15625, 38.125));
	add(entities.retrochairleftA(5.1875, 38.084));
	add(entities.flowerpot1(6.59375, 38.59));

	add(entities.medTable(4.25, 46.8));
	add(entities.medTable(6.4375, 46.8));
	add(entities.clipboardLying(4.875, 46.8));
	add(entities.terminal1downTall(4.15625, 46.8));
	add(entities.cabinetglass1(9.875, 46.625));
	add(entities.medicalCabinet(9.875, 46.625));
	add(entities.medShirma(20.65625, 39.75));
	add(entities.medTumba2(12.21875, 40));
	add(entities.medTumba(11.625, 42.042));
	add(entities.ivstand2(11.53125, 39.5));
	add(entities.medTumba2(21.40625, 44.833));
	add(entities.medTumba2(21.25, 42.167));
	add(entities.medTumba2(21.375, 47.5));
	add(entities.ivstand1(21.1875, 39.5));
	add(entities.ivstand2(20.6875, 44.042));
	add(entities.ivstand1(20.84375, 46.708));
	add(entities.table3metal(17.5625, 39.05));
	add(entities.table1metal(17.59375, 38.042));
	add(entities.stellar1metal(15.28125, 38.67));
	add(entities.bandagesShelfClean1(15.03125, 38.67));
	add(entities.bandagesShelfClean2(15.1875, 38.67));
	add(entities.medkitShelf1(15.625, 38.67));
	add(entities.table3metal(16.46875, 38));
	add(entities.flowerpot1(17.40625, 38.09));
	add(entities.clipboardHanging(12.90625, 38));
	add(entities.clipboardHanging(20.56250, 40.125));
	add(entities.clipboardHanging(20.1875, 45.375));
	add(entities.clipboardLying(11.71875, 42.042));
	add(entities.potionpurple(17.6875, 38.292));
	add(entities.potionred(17.46875, 39.17));
	add(entities.medTumba(7.9375, 46.75));
	add(entities.syringeorange(16.40625, 38.21));
	add(entities.table1metal(5.46875, 48.375));
	add(entities.retrochairleftA(4.125, 48.375));
	add(entities.retrochairleftA(7.125, 48.375));
	add(entities.table1metal(8.5, 48.34));
	add(entities.terminal1left(5.46875, 48.417));
	add(entities.terminal1left(8.5, 48.375));


	//extinguishers
	const extinguisherGive = createCoolDownGive(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmount(6.5, 22)).interact = extinguisherGive;
	add(entities.extinguisher1wallmount(37.5625, 16)).interact = extinguisherGive;
	add(entities.extinguisher1wallmount(12.5, 10)).interact = extinguisherGive;
	add(entities.extinguisher1wallmount(6.5, 10)).interact = extinguisherGive;
	add(entities.extinguisher1wallmount(35.53125, 32)).interact = extinguisherGive;
	add(entities.extinguisher1wallmountGlass(6.5, 22));
	add(entities.extinguisher1wallmountGlass(37.5625, 16));
	add(entities.extinguisher1wallmountGlass(12.5, 10));
	add(entities.extinguisher1wallmountGlass(6.5, 10));
	add(entities.extinguisher1wallmountGlass(35.53125, 32));

	//intercoms
	add(entities.intercom(15.5, 32));
	add(entities.intercom(42.5, 22));
	add(entities.intercom(21.5, 10));

	//medkits
	add(entities.medkitWall1(39.46875, 32));
	add(entities.medkitWall1(46.46875, 22));
	add(entities.medkitWall1(51.46875, 17));
	add(entities.medkitWall1(22.46875, 10));
	add(entities.medkitWall1(10.40625, 38));
	add(entities.medkitWall1(41.46875, 38));
	add(entities.medkitWall1(50.46875, 38));
	add(entities.medkitWall1(29.40625, 10));

	//cctvs
	add(entities.cctv2(7.125, 10));
	add(entities.cctvMoving(13.21875, 22));
	add(entities.cctvMoving(34.21875, 22));
	add(entities.cctv1(41.21875, 22));
	add(entities.signExit(27.5, 32));
	add(entities.cctv1(21.21875, 38));
	add(entities.cctvMoving(17.1875, 10));
	add(entities.cctv2(11.40625, 38));
	add(entities.cctv2(3.40625, 22));
	add(entities.cctvMoving(19.15625, 32));
	add(entities.cctv2(27.40625, 38));
	add(entities.cctv2(37.40625, 16));
	add(entities.cctv1(43.75, 12));
	add(entities.cctv2(45.40625, 17));
	add(entities.cctv1(51.15625, 17));

	//fans
	add(entities.ventFanOn(15.5, 32));
	add(entities.ventFanOn(39.5, 32));
	add(entities.ventFanOff(18.5, 32));
	add(entities.ventFanOff(36.5, 32));

	//pipe
	add(entities.pipe(16.625, 10));
	add(entities.pipe(34.3125, 10));
	add(entities.pipe(29.34375, 32));
	add(entities.pipe(3.4375, 32));
	add(entities.pipe(22.5, 38));

	add(entities.workbenchStable(31.125, 11));

	add(entities.stellar1metal(35.625, 10.625));
	add(entities.ducttapeTall1 (35.25, 10.625)).interact = createCoolDownGive(entities.ducttape.type);
	add(entities.blowtorchTall (35.875, 10.75)).interact = createCoolDownGive(entities.blowtorch.type);
	add(entities.bucketwater (32.5625, 10.5));
	add(entities.broomstanding (32.28125, 10.125));
	//cages
	add(entities.cage1(34.4375, 11.25));
	add(entities.cage1top(34.4375, 11.875));
	add(entities.cage1(36, 16));
	add(entities.cage1top(36, 16.625));
	add(entities.cage2new(30.75, 14.75));
	add(entities.cage2newtop(30.75, 15.6666666666667));

	//lights
	add(entities.neonStable1(46.5, 22));
	add(entities.neonStable1(6.5, 10));
	add(entities.neonStable1(19.5, 38));
	add(entities.neonStable1(30.5, 38));
	add(entities.neonStable1(36.5, 22));
	add(entities.neonStable1(35.5, 38));
	add(entities.neonStable1(44.5, 38));

	add(entities.neonStable1(24.5, 38));

	add(entities.neonStable2(22.21875, 43));
	add(entities.neonStable3(33.75, 43));

	add(entities.neonStable1(48.5625, 10));
	add(entities.neonStable1(6.5, 22));
	add(entities.neonStable1(5.5, 38));
	add(entities.neonStable1(13.5, 38));
	add(entities.neonStable1(15.5, 22));
	add(entities.neonStable2(11.21875, 41));
	add(entities.neonStable2(34.21875, 43));
	add(entities.neonStable2(37.21875, 18.5));
	add(entities.neonStable2(3.21875, 16));
	add(entities.neonStable2(43.21875, 43));
	add(entities.neonStable3(10.75, 41));
	add(entities.neonStable3(21.75, 43));
	add(entities.neonStable3(42.75, 43));
	add(entities.neonStable3(51.75, 43));

	//food
	add(entities.bowl1(5.125, 16.75));
	add(entities.bowl2(15.625, 12.375));
	add(entities.soup1(5.9375, 16.875));
	add(entities.muffin1(12.34375, 16.25));
	add(entities.muffin1(3.875, 12.2917));
	add(entities.lemonade1(12.5, 16.042));
	add(entities.bowl4(12.40625, 17.25));
	add(entities.pie1(21.5, 11.666666666666666));
	add(entities.salad1(22.46875, 11.1));
	add(entities.banana(11.5, 16.625));
	add(entities.chickenplate1(22.40625, 16.09));
	add(entities.mug1(22.625, 11.875)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.cookies1Tall(16.5, 11.292)).interact = createCoolDownGive(entities.cookie.type);
	add(entities.sparklecola1(5.34375, 16.25));
	add(entities.sparklecola1(5.78125, 16.792));
	add(entities.sparklecola1(16.25, 11.46));
	add(entities.whiskey1(21.625, 12.292));
	add(entities.bottle1(15.875, 11.875));
	add(entities.bottle2(22.1875, 16.71));
	add(entities.apple(22.21875, 11.042));
	add(entities.orange(21.6875, 17.25));
	add(entities.croissant1Tall(10.375, 12.459));
	add(entities.croissant1(21.53125, 16.71));
	add(entities.whiskey1(43.5, 49.75));

	//posters
	add(entities.posterPeaceTall(17, 32));
	add(entities.posterholder(17, 32));

	add(entities.posterVictoryTall(32.78125, 10));


	add(entities.posterPinkieTall(49, 32));
	add(entities.posterholder(49, 32));

	add(entities.posterHardworkTall(17.5, 22));
	add(entities.posterholderwork(17.5, 22));

	add(entities.posterHardworkTall(15, 10));
	add(entities.posterholderwork(15, 10));

	add(entities.posterVictory2Tall(46.90625, 17));


	add(entities.posterTwilightTall(6, 32));
	add(entities.posterholder(6, 32));

	add(entities.posterSafeTall(38, 32));
	add(entities.posterholderSafe(38, 32));

	//signs
	add(entities.stabletec(19.5, 10));
	add(entities.stabletec(36.5, 22));


	//trash bin
	add(entities.trashbin2b(4.3125, 32.5));
	add(entities.trashbin2b(51.40625, 32.5));
	add(entities.trashbin2b(24.53125, 10.375));

	//elevator
	add(entities.elevatorFloor(27.5, 29.75));
	add(entities.elevatorTop(27.5, 31.75));

	//door
	const stableElevator = add(entities.stableElevatorOpen(27.5, 32));
	add(entities.elevatorlamp(27.5, 32));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
	add(entities.triggerHouseDoor(27.5, 30.8)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
	//trigger = (_, client) => world.kick(client, 'unstuck');
	add(entities.stableElevatorShadow(26.96875, 31.875));

	const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	hvoid(1.875, 5, 49, false);
	hvoid(15.125, 4.625, 6, false);
	hvoid(52.125, 11, 43, false);
	hvoid(3.125, 31.75, 5, true);
	add(entities.sewersVoid(7.875, 31.75));
	hvoid(14.125, 31.75, 5, true);
	add(entities.sewersVoid(18.875, 31.75));
	hvoid(35.125, 31.75, 5, true);
	add(entities.sewersVoid(39.875, 31.75));
	hvoid(46.125, 31.75, 5, true);
	add(entities.sewersVoid(50.875, 31.75));
	add(entities.sewersVoid(25.125, 31.75));
	add(entities.sewersVoid(28.875, 31.75));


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

	//add(kuler(30.97, 49.63));
	add(kuler(46.375, 17.625));
	add(kuler(19, 10.625));

	createVendingMachine(50.21875, 22.125, world, map, [
		entities.vendingCola,
		entities.vendingCola,
		entities.vendingEmpty1,
		entities.vendingPink,
		entities.vendingPink,
		entities.vendingPink,
		entities.vendingEmpty3,
		entities.vendingLemon,
		entities.vendingLemon,
	], vendingMachineTradeItems);

	if (BETA) {
		add(entities.triggerHouseDoor(27.5, 10.625)).trigger = (_, client) => teleportTo(client, 27.46875, 6.25);
		add(entities.routePole(26.53125, 10.5));
		add(entities.routePole(28.46875, 10.875));
		add(entities.routePole(26.53125, 10.875));
		add(entities.routePole(28.46875, 10.5));

		map.spawns.set('stable3Exit', rect(41, 5, 1, 1));

		add(entities.stableWallNoCover(26.5, 4));
		add(entities.stableWallNoCover(29.5, 4));
		add(entities.stableWallNoCover(32.5, 4));
		add(entities.stableWallNoCover(35.5, 4));
		add(entities.stableWallNoCover(38.5, 4));
		add(entities.stableElevatorOpen(41.5, 4));
		add(entities.stableElevatorShadow(40.96875, 3.875));
		add(entities.stableWallNoCover(43.5, 4));
		add(entities.stableWallSide(25, 6.042));
		add(entities.stableWallSide(25, 8.75));
		add(entities.stableWallSide(45, 8.5));
		add(entities.stableWallSide(45, 6.042));
		add(entities.stableWallTopLeft(25, 4));
		add(entities.stableWallTop(27, 4));
		add(entities.stableWallTop(30, 4));
		add(entities.stableWallTop(33.38, 3));
		add(entities.stableWallTop(33, 4));
		add(entities.stableWallTop(36, 4));
		add(entities.stableWallTop(38.69, 2.29));
		add(entities.stableWallTop(39, 4));
		add(entities.stableWallTop(42, 4));
		add(entities.stableWallTop(43, 4));
		add(entities.stableWallTopRight(45, 4));
		add(entities.elevatorTop(41.5, 4));
		add(entities.elevatorFloor(41.5, 1.75));
		add(entities.elevatorlamp(41.5, 4));
		add(entities.cctv1(39.21875, 4));
		add(entities.pipe(27, 4));
		add(entities.ventFanOff(31.5, 4));
		add(entities.ventFanOff(34.5, 4));
		add(entities.triggerHouseDoor(41.5, 2.75)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
	}

	const ctrls = map.controllers;

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.confettiGun], 10, pickConfetti, undefined, undefined, undefined,
		() => world.holiday === Holiday.NewYears));

	updateStable2MapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateStable2MapSeason;

	ctrls.push(new ctrl.UpdateController(map));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	add(entities.neonStable1(22.5, 10));
	add(entities.neonStable3(24.75, 16));
	add(entities.neonStable1(27.5, 10));
	add(entities.neonStable2(30.21875, 16));

	//walls
	placeInRow(30.5, 10, 2, 3, entities.stableWallNoCover, add);
	placeInRow(4.5, 4, 4, 3, entities.stableWallNoCover, add);
	placeInRow(16.5, 10, 3, 3, entities.stableWallNoCover, add);

	add(entities.stableWallSingleNoCover(3.5, 32));
	add(entities.stableInWallNoCover(4, 32));
	add(entities.stableWallSingleNoCover(5.5, 32));
	add(entities.stableWallSingleNoCover(6.5, 32));
	add(entities.stableInWallNoCover(7, 32));
	add(entities.stableWallSingleNoCover(8.5, 32));

	placeInRow(15.5, 32, 2, 3, entities.stableWallNoCover, add);
	placeInRow(36.5, 32, 2, 3, entities.stableWallNoCover, add);

	placeInRow(4.5, 28, 2, 3, entities.stableWallTop, add);
	placeInRow(15.5, 28, 2, 3, entities.stableWallTop, add);
	placeInRow(36.5, 28, 2, 3, entities.stableWallTop, add);
	placeInRow(47.5, 28, 2, 3, entities.stableWallTop, add);

	placeInRow(4.5, 32, 2, 3, entities.stableWallTop, add);
	placeInRow(15.5, 32, 2, 3, entities.stableWallTop, add);
	placeInRow(36.5, 32, 2, 3, entities.stableWallTop, add);
	placeInRow(47.5, 32, 2, 3, entities.stableWallTop, add);

	add(entities.stableWallSingleNoCover(46.5, 32));
	add(entities.stableInWallNoCover(47, 32));
	add(entities.stableWallSingleNoCover(48.5, 32));
	add(entities.stableWallSingleNoCover(49.5, 32));
	add(entities.stableInWallNoCover(50, 32));
	add(entities.stableWallSingleNoCover(51.5, 32));

	placeInRow(42.5, 22, 2, 3, entities.stableWallLong, add);

	placeInRow(11.5, 38, 4, 3, entities.stableWallMedical, add);


	//POOP
	add(entities.trashbin2b(26.46875, 38.75));
	add(entities.benchMetal2(24.5, 43.46));
	add(entities.benchMetal2(24.5, 48.5));
	add(entities.benchMetal(22.96875, 44.375));
	add(entities.benchMetal(22.96875, 46.25));
	add(entities.benchMetal(26.09375, 44.375));
	add(entities.benchMetal(26.09375, 46.25));
	add(entities.table2metal(24.5, 44.25));
	add(entities.table2metal(24.5, 46.125));
	add(entities.stableCards(24.5, 44.25));

	add(entities.terminalStableOnline(28.09375, 38));
	add(entities.stableProjStand(28, 40.5));
	add(entities.stableProjMic(28, 40.5));
	add(entities.table3metal(27.5, 38.05));
	add(entities.flowerpot1(27.34375, 38.09));
	add(entities.stableProj(30.59375, 48));
	add(entities.table1metal(30.625, 48));
	add(entities.stableProjScreen(30.65625, 38.725));
	const keki = 1.5;
	add(entities.benchMetal2(28.96875, 42.25));
	add(entities.benchMetal2(31.96875, 42.25));
	add(entities.benchMetal2(28.96875, 42.25 + keki*1));
	add(entities.benchMetal2(31.96875, 42.25 + keki*1));
	add(entities.benchMetal2(28.96875, 42.25 + keki*2));
	add(entities.benchMetal2(31.96875, 42.25 + keki*2));
	add(entities.benchMetal2(28.96875, 42.25 + keki*3));
	add(entities.benchMetal2(31.96875, 42.25 + keki*3));


	add(entities.locker2metal(32.875, 38.5));
	add(entities.locker1metal(33.53125, 38.5));

	add(entities.locker1metalside(33.53125, 39.042));
	add(entities.locker1metalside(33.53125, 39.92));

	add(entities.stableWallSideNoCollider(27, 40));
	add(entities.stableWallMiddleCenterBottom(26.875, 41));

	add(entities.stableWallMiddleTop(27, 38));

	add(entities.stableWallSingle(29.5, 38));
	add(entities.stableWallSingle(22.5, 38));
	add(entities.stableWallLong(27.5, 38));
	createStableDoor(24.5, 38, false, world, map);

	add(entities.stableWallSingle(3.5, 10));
	add(entities.stableWallLong(11.5, 10));
	add(entities.stableWallSingle(13.5, 10));
	add(entities.stableWallSingle(14.5, 10));
	add(entities.stableWallSingleNoCover(24.5, 10));
	add(entities.stableWallSingleNoCover(25.5, 10));
	add(entities.stableWallSingleNoCover(35.5, 10));
	add(entities.stableWallSingleNoCover(36.5, 10));

	add(entities.stableWallSingle(3.5, 22));
	add(entities.stableWallSingle(4.5, 22));
	add(entities.stableInWall(5, 22));

	add(entities.stableWallSingle(6.5, 22));
	add(entities.stableWallSingle(13.5, 22));
	add(entities.stableWallSingle(17.5, 22));
	add(entities.stableWallSingle(24.5, 22));

	add(entities.stableWallSingle(37.5, 16));
	add(entities.stableWallLong(42.5, 16));
	add(entities.stableWallSingle(44.5, 16));
	add(entities.stableWallLong(46.5, 17));
	add(entities.stableWallSingle(51.5, 17));


	add(entities.stableWallSingle(47.5, 22));
	add(entities.stableWallSingle(48.5, 22));
	add(entities.stableInWall(49, 22));

	add(entities.stableWallSingle(50.5, 22));
	add(entities.stableWallSingle(51.5, 22));

	add(entities.stableWallLong(26.5, 28));
	add(entities.stableWallSingle(28.5, 28));
	add(entities.stableWallSingle(29.5, 28));
	add(entities.stableWallSingleNoCover(25.5, 32));
	add(entities.stableWallSingleNoCover(29.5, 32));

	add(entities.stableWallSingle(30.5, 22));
	add(entities.stableWallLong(36.5, 22));

	add(entities.stableWallLong(41.5, 38));

	add(entities.stableWallMedical(4.5, 38));
	add(entities.stableWallSingleMedical(6.5, 38));
	add(entities.stableWallLong(50.5, 38));

	add(entities.stableWallLong(31.5, 38));
	add(entities.stableWallSingle(33.5, 38));

	add(entities.stableWindowLeft(7, 22));
	add(entities.stableWindow1(8, 22));
	add(entities.stableWindow2(9, 22));
	add(entities.stableWindow1(10, 22));
	add(entities.stableWindow1(11, 22));
	add(entities.stableWindowRight(12, 22));
	add(entities.stableWindowLeft(18, 22));
	add(entities.stableWindow2(19, 22));
	add(entities.stableWindow1(20, 22));
	add(entities.stableWindow2(21, 22));
	add(entities.stableWindow1(22, 22));
	add(entities.stableWindowRight(23, 22));

	add(entities.stableWindowLeft(34, 38));
	add(entities.stableWindow1(35, 38));
	add(entities.stableWindowRight(36, 38));

	add(entities.stableWindowLeft(43, 38));
	add(entities.stableWindow2(44, 38));
	add(entities.stableWindowRight(45, 38));


	placeInColumn(3, 6, 9, 3, entities.stableWallSide, add);
	placeInColumn(3, 34, 7, 3, entities.stableWallSide, add);
	add(entities.stableWallSideShort(3, 31));

	placeInColumn(52, 24, 3, 3, entities.stableWallSide, add);
	placeInColumn(52, 34, 7, 3, entities.stableWallSide, add);
	add(entities.stableWallSideShort(52, 31));

	add(entities.stableWallSide(52, 12.5));
	add(entities.stableWallSide(52, 15.5));
	add(entities.stableWallSide(52, 19));
	add(entities.stableWallSide(52, 21));
	add(entities.stableWallSideShort(52, 31));

	placeInColumn(37, 12, 4, 3, entities.stableWallSide, add);

	placeInColumn(45, 10, 9, 1, entities.stableWallSideShort, add);

	placeInColumn(25, 12, 4, 3, entities.stableWallSide, add);
	placeInColumn(30, 12, 4, 3, entities.stableWallSide, add);

	placeInColumn(15, 6, 2, 3, entities.stableWallSide, add);

	const columnWall = (x: number, y: number)  => {
		add(entities.stableWallSideNoCollider(x, y));
		add(entities.stableWallSideShort(x, y + 1));
		add(entities.stableWallSideBehind(x, y + 2));
	};
	columnWall(9, 30);
	columnWall(14, 30);
	columnWall(20, 30);
	columnWall(25, 30);
	columnWall(30, 30);
	columnWall(35, 30);
	columnWall(41, 30);
	columnWall(46, 30);

	placeInColumn(22, 43, 3, 2, entities.stableWallSide, add);
	placeInColumn(34, 43, 3, 2, entities.stableWallSide, add);
	placeInColumn(43, 43, 3, 2, entities.stableWallSide, add);

	placeInRow(5.5, 50, 6, 3, entities.stableWallHalfMedical, add);
	placeInRow(23.5, 50, 4, 3, entities.stableWallHalf, add);
	placeInRow(36.5, 50, 5, 3, entities.stableWallHalf, add);
	add(entities.stableWallHalfLeftMedical(11.5, 46));
	add(entities.stableWallHalfMedical(12.5, 46));
	add(entities.stableWallHalfLeftMedical(3.5, 50));
	add(entities.stableWallHalfLeftMedical(11.5, 50));
	add(entities.stableWallHalfLeft(22.5, 50));
	add(entities.stableWallHalfLeft(34.5, 50));
	add(entities.stableWallHalfLeft(43.5, 50));

	add(entities.stableWallHalfLeftMedical(3.5, 46));
	placeInRow(3.5, 46, 3, 3, entities.stableWallHalfMedical, add);
	add(entities.stableWallHalfRightMedical(10.5, 46));


	add(entities.stableWallHalfRightMedical(10.5, 50));
	add(entities.stableWallHalfRightMedical(21.5, 50));
	add(entities.stableWallHalfRight(33.5, 50));
	add(entities.stableWallHalfRight(42.5, 50));
	add(entities.stableWallHalfRight(51.5, 50));

	placeInRow(4.5, 4, 4, 3, entities.stableWallTop, add);
	placeInRow(4.5, 10, 16, 3, entities.stableWallTop, add);
	placeInRow(4.5, 22, 7, 3, entities.stableWallTop, add);
	placeInRow(31.5, 22, 7, 3, entities.stableWallTop, add);
	placeInRow(4.5, 28, 2, 3, entities.stableWallTop, add);
	placeInRow(15.5, 28, 2, 3, entities.stableWallTop, add);
	placeInRow(36.5, 28, 2, 3, entities.stableWallTop, add);
	placeInRow(47.5, 28, 2, 3, entities.stableWallTop, add);
	placeInRow(4.5, 28, 2, 3, entities.stableWallLong, add);
	placeInRow(15.5, 28, 2, 3, entities.stableWallLong, add);
	placeInRow(36.5, 28, 2, 3, entities.stableWallLong, add);
	placeInRow(47.5, 28, 2, 3, entities.stableWallLong, add);
	placeInRow(4.5, 38, 16, 3, entities.stableWallTop, add);
	placeInRow(46.5, 17, 2, 3, entities.stableWallTop, add);
	placeInRow(38.5, 16, 2, 3, entities.stableWallTop, add);

	add(entities.stableWallSideBehind(37, 21.75));

	add(entities.stableWallTopShort(51.5, 38));
	add(entities.stableWallTopShort(51.5, 17));
	add(entities.stableWallTopShort(51.5, 22));
	add(entities.stableWallTopShort(51.5, 10));
	add(entities.stableWallTopShort(24.5, 22));
	add(entities.stableWallTop(26.5, 28));
	add(entities.stableWallTop(28.5, 28));
	add(entities.stableWallSideNoCollider(11, 40));
	add(entities.stableWallSideBehindNoCollider(11, 40));
	add(entities.stableWallSideNoCollider(17, 40));

	add(entities.stableWallSide(17, 43));
	add(entities.stableWallSide(17, 45));

	add(entities.stableWallTop(26.5, 32));
	add(entities.stableWallTop(28.5, 32));
	add(entities.stableWallTop(43.5, 16));

	add(entities.stableWallSideShort(39.34375, 10));
	add(entities.stableWallSideShort(39.34375, 11));
	add(entities.stableWallSideShort(41.6875, 10));
	add(entities.stableWallSideShort(41.6875, 11));
	add(entities.stableWallSideShort(44.03125, 10));
	add(entities.stableWallSideShort(44.03125, 11));

	add(entities.stableWallSideBehind(22, 49.75));

	add(entities.stableWallSideBehindNoCollider(11, 49.75));

	add(entities.stableWallSideBehind(34, 49.75));

	add(entities.stableWallSideShort(22, 48));
	add(entities.stableWallSideShort(34, 48));
	add(entities.stableWallSideShort(43, 48));

	add(entities.stableWallSideBehind(43, 49.75));

	//add(entities.stableWallSideShortNoCollision(13, 46));

	add(entities.stableWallHalf(49.5, 50));

	add(entities.stableWallMiddleBottom(15, 10));
	add(entities.stableWallMiddleBottom(43, 50));
	add(entities.stableWallMiddleBottom(34, 50));
	add(entities.stableWallMiddleBottom(22, 50));
	add(entities.stableWallTopCenter(10.5, 46));
	add(entities.stableWallMiddleCenterBottomMedicalShortCollider(10.875, 46.34));
	add(entities.stableWallMiddleBottomNoCollision(11, 50));
	add(entities.stableWallTopLeft(35, 28));
	add(entities.stableWallTopLeft(25, 28));
	add(entities.stableWallTopLeft(14, 28));
	add(entities.stableWallTopLeft(46, 28));
	add(entities.stableWallTopLeft(3, 4));
	add(entities.stableWallTopRight(9, 28));
	add(entities.stableWallTopRight(20, 28));
	add(entities.stableWallTopRight(30, 28));
	add(entities.stableWallTopRight(41, 28));
	add(entities.stableWallTopRight(52, 10));
	add(entities.stableWallTopRight(15, 4));
	add(entities.stableWallTopShortLeft(10.5, 50));
	add(entities.stableWallTopShortLeft(21.5, 50));
	add(entities.stableWallTopShortLeft(33.5, 50));
	add(entities.stableWallTopShortLeft(42.5, 50));
	add(entities.stableWallTopShortLeft(51.5, 50));
	add(entities.stableWallTopShortRight(43.125, 50));
	add(entities.stableWallTopShortRight(34.125, 50));
	add(entities.stableWallTopShortRight(22.125, 50));
	add(entities.stableWallTopShortRight(11.125, 50));
	add(entities.stableWallTopShortRight(3.125, 50));

	add(entities.stableWallTopShortLeft(10.5, 46));
	add(entities.stableWallTopShortRight(11.125, 46));

	add(entities.stableWallTopRight(15, 4));
	add(entities.stableWallMiddleSideLeft(3, 22));
	add(entities.stableWallMiddleSideLeft(3, 10));
	add(entities.stableWallMiddleSideLeft(3, 32));
	add(entities.stableWallMiddleSideLeft(3, 28));
	add(entities.stableWallMiddleSideLeft(3, 38));
	add(entities.stableWallMiddleSideLeft(14, 32));
	add(entities.stableWallMiddleSideLeft(25, 32));
	add(entities.stableWallMiddleSideLeft(35, 32));
	add(entities.stableWallMiddleSideLeft(46, 32));
	add(entities.stableWallMiddleSideLeft(45, 17));
	add(entities.stableWallMiddleSideRight(52, 17));
	add(entities.stableWallMiddleSideRight(52, 22));
	add(entities.stableWallMiddleSideRight(52, 28));
	add(entities.stableWallMiddleSideRight(52, 32));
	add(entities.stableWallMiddleSideRight(52, 38));
	add(entities.stableWallMiddleSideRight(41, 32));
	add(entities.stableWallMiddleSideRight(30, 32));
	add(entities.stableWallMiddleSideRight(20, 32));
	add(entities.stableWallMiddleSideRight(9, 32));

	add(entities.stableWallMiddleBottom(37, 22));
	add(entities.stableWallMiddleTop(41.6875, 10));
	add(entities.stableWallMiddleTop(44.03125, 10));
	add(entities.stableWallMiddleTop(45, 10));
	add(entities.stableWallMiddleTop(37, 10));
	add(entities.stableWallMiddleTop(39.34375, 10));
	add(entities.stableWallMiddleTop(11, 38));
	add(entities.stableWallMiddleTop(17, 38));
	add(entities.stableWallMiddleTop(22, 38));
	add(entities.stableWallMiddleTop(34, 38));
	add(entities.stableWallMiddleTop(43, 38));
	add(entities.stableWallMiddleTop(30, 10));
	add(entities.stableWallMiddleTop(25, 10));
	add(entities.stableWallMiddleSideLeft(3, 46));
	add(entities.stableWallMiddleSideLeft(3, 50));
	add(entities.stableWallMiddleSideRight(52, 50));
	add(entities.stableWallSideNoCollider(22, 40));
	add(entities.stableWallSideNoCollider(34, 40));
	add(entities.stableWallSideNoCollider(43, 40));
	add(entities.stableWallSideBehind(25, 22));
	add(entities.stableWallSideBehind(30, 22));
	add(entities.stableWallMiddleSideLeft(30, 22));
	add(entities.stableWallMiddleSideRight(25, 22));
	add(entities.stableWallSideBehind(15, 9.75));
	add(entities.stableWallMiddleCenterTop(11.375, 45.59));
	add(entities.stableWallMiddleCenterTop(11.375, 49.25));

	add(entities.stableWallMiddleSideRight(45, 16));
	add(entities.stableWallMiddleSideLeft(37, 16));

	add(entities.stableWallShadowSmall(25, 21.5));
	add(entities.stableWallShadowSmall(29.875, 21.5));
	add(entities.stableWallShadowSmall(45.875, 31.5));
	add(entities.stableWallShadowSmall(41, 31.5));
	add(entities.stableWallShadowSmall(34.875, 31.5));
	add(entities.stableWallShadowSmall(302, 31.5));
	add(entities.stableWallShadowSmall(24.875, 31.5));
	add(entities.stableWallShadowSmall(20, 31.5));
	add(entities.stableWallShadowSmall(13.875, 31.5));
	add(entities.stableWallShadowSmall(9, 31.5));

	return map;
}
