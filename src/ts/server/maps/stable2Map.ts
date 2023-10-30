import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World } from '../world';
import { addSpawnPointIndicators, createstableKitty, pickConfetti, createstableKittyXmas, createstableKittyHalloween, createStableDoor, createVendingMachine, createDrinkingFountain, createKuler, mainMinimapMap } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, ServerFlags } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import { createCoolDownGive, createHoverVoid, createSignWithText } from '../controllerUtils';
import * as entities from '../../common/entities';
import * as ctrl from '../controllers';
import { point, hasFlag } from '../../common/utils';
//import { placeInRow, placeInColumn } from '../mapBuildings';
import { vendingMachineTradeItems } from '../tradeItems';
import { createNPCMuffinTime } from '../npc/NPCMuffinTime';
import { createNPCOvermare } from '../npc/NPCOverMare';
import { createNPCMehanika } from '../npc/NPCMehanika';
import { setFacingRight } from '../../common/entities/entityUtils';
import { placeRandom } from '../mapBuildings';
import { Season, MapType, Holiday } from '../../common/interfaces/commonInterfaces';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable2.json'), 'utf8'));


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
		point(49.73, 80.69),
		point(47.52, 83.39),
		point(50.64, 86.54),
		point(55.46, 85.67),
		point(57.17, 56.12),
		point(67, 55.52),
		point(67.04, 61.88),
		point(71.34, 61.15),
		point(72.9, 71.24),
		point(70.96, 85.42),
		point(60.71, 85.63),
		point(57.31, 81.2),
		point(50.52, 81.31),
		point(42.79, 81.05),
		point(38.93, 82.29),
		point(41.66, 84.95),
		point(52.55, 85.51),
		point(56.43, 84.61),
		point(58.76, 81.2),
		point(58.71, 76.82),
		point(43.01, 77.27),
		point(41.55, 78.25),
		point(35.11, 77.72),
		point(38.2, 77.57),
		point(41.16, 76.22),
		point(41.89, 70.04),
		point(56.15, 69.94),
		point(57.05, 44.45),
		point(48.91, 43.06),
		point(48.88, 36.71),
		point(46.03, 36.42),
		point(45.75, 34.46),
		point(47.63, 34),
		point(48.24, 36.31),
		point(48.95, 37.62),
		point(49.2, 43.71),
		point(54.46, 43.54),
		point(55.72, 48.45),
		point(69.48, 47.25),
		point(72.04, 47.62),
		point(67.23, 48.07),
		point(56.4, 47.63),
		point(56.34, 56.86),
		point(45.46, 55.55),
		point(52.24, 55.85),
		point(40.61, 55.89),
		point(30.13, 55.66),
		point(29.56, 61.75),
		point(26.88, 61.83),
		point(25.79, 67.96),
		point(19.74, 68.66),
		point(12.01, 68.77),
		point(18.43, 69.23),
		point(22.01, 71.55),
		point(21.56, 66.87),
		point(25.48, 67.16),
		point(26.29, 85.53),
		point(37.76, 84.89),
		point(40.02, 87.7),
		point(47.16, 86.43),
		point(53.75, 87.08),
		point(56.97, 87.08),
		point(58.62, 90.82),
		point(57.66, 86.34),
		point(66.47, 85.3),
		point(72.83, 84.96),
		point(71.23, 79.05),
		point(72.3, 67.44),
		point(76.37, 66.85),
		point(73.22, 66.66),
		point(72.21, 62.24),
		point(69.06, 61.97),
		point(68.16, 56.42),
		point(51.89, 54.2),
		point(41.48, 54.33),
		point(42.64, 37.51),
		point(36.84, 36.76),
		point(41.33, 36.7),
		point(42.14, 31.55),
		point(55.3, 31.04),
		point(56.06, 38.69),
		point(59.27, 36.55),
		point(57.15, 37.12),
		point(56.24, 43.59),
		point(49.22, 43.48),
		point(48.97, 47.78),
		point(46.14, 48.08),
		point(45.58, 50.59),
		point(48.17, 49.77),
		point(49.22, 48.17),
		point(48.8, 43.88),
		point(43.03, 43.56),
		point(41.74, 47.99),
		point(26.47, 47.65),
		point(28.41, 48.82),
		point(40.98, 47.62),
		point(43.14, 63.62),
		point(39.36, 67.32),
		point(40.26, 74.15),
		point(46.39, 73.65),
		point(47.78, 72.75),
		point(48.25, 68.17),
		point(50.84, 67.58),
		point(51.59, 70.21),
		point(58.63, 70.75),
		point(56.34, 77.25),
		point(50.72, 76.96),
		point(48.95, 74.82),
	].reverse();

	if (isChristmas || isNewYears) {
		add(entities.stablexmastree2(49, 73.5));
		add(entities.stablexmastreestump(49 - 0.03125, 73.5 - 0.125));
		add(entities.giftPilePine(48.90625, 74.125));

		add(entities.meshuraVertical(44.000, 64.000));
		add(entities.meshuraVertical(45.000, 64.000));
		add(entities.meshuraVertical(46.000, 64.000));
		add(entities.meshuraVertical(47.000, 64.000));
		add(entities.meshuraVertical(48.000, 64.000));
		add(entities.meshuraVertical(49.000, 64.000));
		add(entities.meshuraVertical(50.000, 64.000));
		add(entities.meshuraVertical(51.000, 64.000));
		add(entities.meshuraVertical(52.000, 64.000));
		add(entities.meshuraVertical(53.000, 64.000));
		add(entities.meshuraCorner3(44.000, 64.000));
		add(entities.meshuraHorizontalRight(44.000, 63.000));
		add(entities.meshuraHorizontalRight(44.000, 62.000));
		add(entities.meshuraHorizontalRight(44.000, 61.000));
		add(entities.meshuraHorizontalRight(44.000, 60.000));
		add(entities.meshuraHorizontalRight(44.000, 59.000));
		add(entities.meshuraHorizontalRight(44.000, 58.000));
		add(entities.meshuraCorner1(44.000, 58.000));
		add(entities.meshuraCorner2(54.000, 58));
		add(entities.meshuraHorizontalLeft(54.000, 58.000));
		add(entities.meshuraHorizontalLeft(54.000, 59.000));
		add(entities.meshuraHorizontalLeft(54.000, 60.000));
		add(entities.meshuraHorizontalLeft(54.000, 61.000));
		add(entities.meshuraHorizontalLeft(54.000, 62.000));
		add(entities.meshuraHorizontalLeft(54.000, 63.000));
		add(entities.meshuraCorner4(53.938, 64.000));
		add(entities.giftPile1(38.969, 46.333));
		add(entities.giftPile4(51.250, 29.375));
		add(entities.gift5(40.875, 29.417));
		add(entities.giftPile5(43.000, 22.167));
		add(entities.gift3(42.063, 22.333));
		add(entities.giftPile1(50.906, 13.917));
		add(entities.giftPile4(69.031, 54.458));
		add(entities.giftPile2(11.844, 72.083));
		add(entities.giftPile3(27.688, 93.833));
		add(entities.giftBig2(19.500, 80.917));
		add(entities.gift5(15.281, 90.333));
		add(entities.giftPile1(54.500, 92.708));
		add(entities.giftPile4(79.219, 95.000));
		add(entities.gift5(78.938, 94.708));
		add(entities.gift3(70.500, 89.375));
		add(entities.giftBig2(86.375, 65.417));
		add(entities.gift5(80.906, 64.500));
		add(entities.giftBig1(64.844, 65.375));
		add(entities.xmasTreeTiny1(68.375, 74.083));
		add(entities.xmasTreeTiny3(44.844, 92.375));
		add(entities.xmasTreeTiny2(17.531, 68.292));
		add(entities.xmasTreeTiny1(38.688, 30.792));
		add(entities.xmasTreeTiny2(52.625, 11.250));
		add(entities.gift5(37.969, 16.125));
		add(entities.giftBig1(32.656, 13.750));
		add(entities.gift3(39.750, 14.083));
		add(entities.giftPile2(60.281, 16.917));

		add(entities.xmasMeshuraWall1(44.5, 68.5));
		add(entities.xmasMeshuraWall1(52.5, 68.5));
		add(entities.xmasMeshuraWall2(44.5, 83.5));
		add(entities.xmasMeshuraWall1(52.5, 83.5));
		add(entities.xmasMeshuraWall1(12.96875, 92.125));
		add(entities.xmasMeshuraWall1(41.03125, 15.875));
		add(entities.xmasMeshuraWall2(67.5625, 30));
		add(entities.xmasMeshuraWall1(72.28125, 61));
		add(entities.xmasMeshuraWall2(83.875, 64.625));
		add(entities.xmasMeshuraWall2(74.5625, 83));
		add(entities.xmasMeshuraWall1(78.5625, 83));
		add(entities.xmasMeshuraWall2(82.5625, 83));
	}

	if (isChristmas || isNewYears) {
		//!TODO
		//add(setFacingRight(entities.neonStableVTempo(43.875, 61.5));
		//add(entities.neonStable2Tempo(54.09375, 61.5));
	} else if (isHalloween) {
		add(setFacingRight(entities.neonStableV(44, 61)));
		add(entities.neonStableV(54, 61));
	}

	if (isChristmas || isNewYears) {
		addEntities(createstableKittyXmas(catWaypoints));
	} else if (isHalloween) {
		addEntities(createstableKittyHalloween(catWaypoints));
	} else {
		addEntities(createstableKitty(catWaypoints));
	}

	if (isNewYears) {
		add(entities.newYearBannerSaloon(49, 64));
		add(entities.confetti1(42.250, 64.958));
		add(entities.confetti1(49.125, 77.167));
		add(entities.confetti1(38.469, 77.583));
		add(entities.confetti1(50.500, 86.083));
		add(entities.confetti1(59.438, 79.875));
		add(entities.confetti1(56.563, 55.792));
		add(entities.confetti1(52.938, 30.625));
		add(entities.confetti4(48.938, 30.250));
		add(entities.confetti3(44.938, 31.500));
		add(entities.confetti2(42.250, 30.000));
		add(entities.confetti5(42.844, 42.208));
		add(entities.confetti3(38.063, 46.708));
		add(entities.confetti5(40.406, 38.083));
		add(entities.confetti1(57.250, 36.458));
		add(entities.confetti2(54.156, 43.417));
		add(entities.confetti3(48.594, 44.417));
		add(entities.confetti5(43.406, 55.958));
		add(entities.confetti2(20.719, 66.083));
		add(entities.confetti3(19.219, 69.417));
		add(entities.confetti3(39.750, 69.125));
		add(entities.confetti3(55.969, 67.292));
		add(entities.confetti3(59.094, 74.125));
		add(entities.confetti3(48.688, 79.125));
		add(entities.confetti3(50.531, 70.083));
		add(entities.confetti3(47.563, 67.083));
		add(entities.confetti3(42.500, 77.500));
		add(entities.confetti3(39.656, 81.417));
		add(entities.confetti2(39.906, 67.875));
		add(entities.confetti2(41.813, 72.708));
		add(entities.confetti2(47.969, 68.417));
		add(entities.confetti2(50.063, 67.042));
		add(entities.confetti2(49.906, 82.542));
		add(entities.confetti2(41.969, 84.000));
		add(entities.confetti2(49.688, 92.417));
		add(entities.confetti5(45.000, 97.792));
		add(entities.confetti5(37.000, 91.792));
		add(entities.confetti5(58.531, 85.875));
		add(entities.confetti5(30.813, 90.208));
		add(entities.confettiPile4(47.875, 75.625));
		add(entities.confettiPile3(50.313, 70.167));
		add(entities.confettiPile3(42.344, 69.583));
		add(entities.confettiPile4(56.156, 77.500));
		add(entities.confettiPile4(57.094, 69.333));
		add(entities.confettiPile1(41.875, 76.708));
		add(entities.confettiPile1(48.313, 81.333));
		add(entities.confettiPile1(47.781, 70.667));
		add(entities.confettiPile2(49.875, 68.625));
		add(entities.confettiPile2(50.125, 79.917));
		add(entities.confettiPile2(40.969, 80.542));
		add(entities.confettiPile2(38.875, 75.917));
		add(entities.confettiPile4(56.625, 72.625));
		add(entities.confettiPile3(55.313, 70.500));
		add(entities.confettiPile3(50.563, 76.583));
		add(entities.confettiPile3(46.781, 84.375));
		add(entities.confetti5(46.219, 81.250));
		add(entities.confetti5(46.063, 73.667));
		add(entities.confetti3(52.719, 73.583));
		add(entities.confetti3(51.750, 65.750));
		add(entities.confetti3(37.563, 65.000));
		add(entities.confetti2(40.594, 56.375));
		add(entities.confetti4(67.344, 56.083));
		add(entities.confetti2(77.375, 67.750));
		add(entities.confetti1(72.219, 76.167));
		add(entities.confetti1(68.031, 90.917));
		add(entities.confettiPile3(67.594, 96.250));
		add(entities.confetti5(75.563, 91.208));
		add(entities.confetti2(75.938, 95.750));
		add(entities.confetti4(71.875, 95.667));
		add(entities.confetti2(37.406, 96.000));
		add(entities.confetti2(55.375, 98.917));
		add(entities.confetti3(60.469, 95.917));
		add(entities.confetti5(43.375, 89.292));
		add(entities.confetti1(26.125, 95.292));
		add(entities.confetti2(18.438, 82.417));
		add(entities.confettiPile1(16.625, 72.625));
		add(entities.confettiPile2(30.781, 62.000));
		add(entities.confettiPile4(30.156, 54.792));
		add(entities.confetti4(29.563, 43.750));
		add(entities.confetti2(34.750, 31.875));
		add(entities.confettiPile4(28.938, 31.458));
		add(entities.confettiPile3(26.938, 32.458));
		add(entities.confettiPile1(61.531, 31.125));
		add(entities.confetti5(70.438, 31.417));
		add(entities.confetti3(68.375, 32.417));
		add(entities.confettiPile2(69.125, 41.458));
		add(entities.confettiPile4(62.969, 40.917));
		add(entities.confettiPile1(63.500, 42.583));
		add(entities.confetti2(71.094, 42.042));
		add(entities.confetti4(57.594, 47.833));
		add(entities.confetti2(69.156, 47.792));
		add(entities.confetti3(62.906, 46.583));
		add(entities.confetti2(72.625, 69.667));
		add(entities.confetti5(69.750, 84.708));
		add(entities.confettiPile1(60.563, 84.375));
		add(entities.confettiPile3(57.844, 93.958));
		add(entities.confettiPile4(14.188, 64.625));
	}

	if (isHalloween) {

		add(entities.halloweenBannerBloodwingsTall(62.5, 64));
		add(entities.halloweenBannerJackosTall(37.40625, 64));
		add(entities.halloweenBannerBatsTall(47.5, 97));
		add(entities.jackoOn(27.344, 90.167));
		add(entities.jacko90(17.031, 72));
		add(entities.jacko65(39.188, 40.625));
		add(entities.jackoOn(35.094, 14.583));
		add(entities.jacko90(41.688, 16));
		add(entities.halloweenBannerBloodwingsTall(40.5, 22));
		add(entities.halloweenBannerBatsTall(44.5, 29));
		add(entities.halloweenBannerJackosTall(55.5625, 29));
		add(entities.jacko27(71.594, 30.292));
		add(entities.jacko47(61.813, 69.459));
		add(entities.jacko32(37.375, 70.5));
		add(entities.jacko47(71.844, 91.5));
		add(entities.jacko65(80.594, 95.583));
		add(entities.jacko90(46.906, 91.833));
		add(entities.jackoOn(45.375, 75.375));
	}
	if (isChristmas && isNewYears) {
		add(entities.gingerbreadhouse(52.96875, 78.59));
	} else {
		add(entities.pizzaBoxMeat(52.96875, 78.45833333333333));
	}
	/*if (!isChristmas && !isNewYears) {
		addEntities(createstableKitty(catWaypoints));
		// for (let i = 0; i < catWaypoints.length; i++) {
		// 	const copyArray = [...catWaypoints];
		// 	copyArray.splice(0, i).forEach(e => copyArray.push(e));
		// 	addEntities(createstableKitty(catWaypoints));
		// }
	}*/
	add(createSignWithText(45.625, 92.08333333333333, 'Statuette', `Be Unwavering.`, entities.overmareWorkplaceStatuette));
}

function updateStable2MapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createStable2Map(world: World): ServerMap {
	const map = createServerMap('stable2', MapType.Stable, 12, 14, mainMinimapMap(15, 59), TileType.None, MapUsage.Public, world);

	map.spawnArea = rect(45, 55, 8, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor2', rect(36, 64.5, 1, 0.25));
	map.spawns.set('stableFloor2Left', rect(36, 65, 1, 0.25));
	map.spawns.set('stableFloor2Right', rect(61, 65, 1, 0.25));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const npcs = [
		createNPCMuffinTime(35.90625, 71.5, map, world),
		createNPCOvermare(46.6875, 92.83333333333333, world),
		createNPCMehanika(62.25, 71.5, map, world)
	];
	npcs.forEach(npc => add(npc));

	//doors
	createStableDoor(39.5, 22, '', world, map);
	createStableDoor(58.5, 22, '', world, map);
	createStableDoor(43.5, 29, '', world, map);
	createStableDoor(54.5, 29, '', world, map);
	createStableDoor(27.5, 36, '', world, map);
	createStableDoor(36.5, 36, '', world, map);
	createStableDoor(61.5, 36, '', world, map);
	createStableDoor(70.5, 36, '', world, map);
	createStableDoor(27.5, 46, '', world, map);
	createStableDoor(36.5, 46, '', world, map);
	createStableDoor(61.5, 46, '', world, map);
	createStableDoor(70.5, 46, '', world, map);
	createStableDoor(77.5, 64, '', world, map);
	createStableDoor(30.5, 89, 'medical', world, map);
	createStableDoor(67.5, 89, 'security', world, map);
	createStableDoor(77.5, 89, 'security', world, map);
	createStableDoor(83.5, 95, 'security', world, map);
	createStableDoor(46.5, 97, '', world, map);


	//stable door NO ACCESS
	//extra triggers
	const addExtraTrigger = (x: number, y: number) => {
		const trigger = add(entities.triggerStableDoorTall(x, y));
		trigger .trigger = (_, client) => world.kick(client, 'unstuck');
	};
	addExtraTrigger(59.625, 45.333333333333336);
	addExtraTrigger(75.5, 89);

	addExtraTrigger(28.5, 89.125);
	addExtraTrigger(32.09375, 89.125);

	addExtraTrigger(41.53125, 28.375);
	addExtraTrigger(56.46875, 28.375);

	addExtraTrigger(38.4375, 45.5);
	addExtraTrigger(38.40625, 45.292);
	addExtraTrigger(38.71875, 45.5);
	/*
	addExtraTrigger(7.40625, 38.25);
	addExtraTrigger(48.78125, 38);
	addExtraTrigger(39.78125, 38);
	addExtraTrigger(25.84375, 38.125);
	addExtraTrigger(25.90625, 38.5);
	addExtraTrigger(9.46875, 38.125);
	addExtraTrigger(9.40625, 38.625);
	add(entities.triggerStableDoorTall2(38.4375, 16.34)).trigger = (_, client) => world.kick(client, 'unstuck');*/


	//const addStableDoorOpen = (x: number, y: number) => {
	//	const entity = add(entities.stableDoor(x, y));
	//	setEntityAnimation(entity, stableDoorAnimation.Open);
	//};
	//addStableDoorOpen(16.5, 22);

	//interactibles
	add(entities.lemonade1Tall1(39.4375, 35.83333333333333)).interact = createCoolDownGive(entities.lemonade1held.type);
	add(entities.water2(31.625, 76)).interact = createCoolDownGive(entities.water2held.type);
	add(entities.water2(44.40625, 78.91666666666667)).interact = createCoolDownGive(entities.water2held.type);
	add(entities.water2(33.0625, 20.708333333333332)).interact = createCoolDownGive(entities.water2held.type);
	add(entities.water2(32.71875, 20.833333333333332)).interact = createCoolDownGive(entities.water2held.type);
	add(entities.cookiePony(45.9375, 92.75));
	add(entities.cookies1Tall(33.96875, 20.833333333333332));
	add(entities.teapot1(83.0625, 89.08333333333334)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	add(entities.teapot1tall(26.40625, 93.08333333333334)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	add(entities.teapot1(52.71875, 75.25)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	add(entities.teapot1(35.78125, 78.66666666666667)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	add(entities.mug1(53.5, 75.58333333333333)).interact = createCoolDownGive(entities.mug1.type);
	add(setFacingRight(entities.mug1(34.75, 79.08333333333333))).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1(34.65625, 78.70833333333333)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1(35.40625, 78.66666666666667)).interact = createCoolDownGive(entities.mug1.type);
	add(setFacingRight(entities.mug1(33.96875, 78.625))).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1(34.34375, 78.58333333333333)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1Tall2(26.53125, 40.70833333333333)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1(22.0625, 74.08333333333333)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1(33.90625, 79.08333333333333)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1(34.34375, 79)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1(35.15625, 79)).interact = createCoolDownGive(entities.mug1.type);
	add(setFacingRight(entities.mug1(34.96875, 78.625))).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1(35.53125, 79.08333333333333)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1Tall2(63.65625, 93.58333333333334)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1Tall2(25.9375, 93.09)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1Tall2(26.09375, 93.34)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1Tall1(41.96875, 93.91666666666666)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.mug1(83.5, 89.25)).interact = createCoolDownGive(entities.mug1.type);
	add(entities.baton(83.15625, 89.58333333333334)).interact = createCoolDownGive(entities.baton.type);
	add(entities.wallsweapons2(82.0625, 89)).interact = createCoolDownGive(entities.baton.type);

	add(entities.pan1(32.21875, 79.5));
	add(entities.pan2(29.15625, 75.5));

	add(entities.stableLibraryBookOpen1(73.03125, 30.75)).interact = createCoolDownGive(entities.bookHeldRed.type);
	add(entities.stableLibraryBookPile1Tall(25.15625, 40.41666666666667)).interact = createCoolDownGive(entities.bookHeldGreen.type);
	add(entities.stableLibraryBook1Tall(31.15625, 41.16666666666667)).interact = createCoolDownGive(entities.bookHeldPurple.type);
	add(entities.stableLibraryBookPile2Tall(20.78125, 63.75)).interact = createCoolDownGive(entities.bookHeldBlue.type);
	add(entities.stableLibraryBookPile1Tall(45.53125, 13.875)).interact = createCoolDownGive(entities.bookHeldGreen.type);
	add(entities.stableLibraryBookOpen2(41.65625, 93.45833333333334)).interact = createCoolDownGive(entities.bookHeldPurple.type);
	add(entities.stableLibraryBookPile2(22.125, 85.292)).interact = createCoolDownGive(entities.bookHeldBlue.type);
	add(entities.stableLibraryBookOpen3(12.5, 73.75)).interact = createCoolDownGive(entities.bookHeldBlue.type);
	add(entities.stableLibraryBook2(12, 74.125)).interact = createCoolDownGive(entities.bookHeldGreen.type);
	add(entities.stableLibraryBookOpen1(20.84375, 74.33333333333333)).interact = createCoolDownGive(entities.bookHeldRed.type);
	add(entities.stableLibraryBook1(21.625, 74.20833333333333)).interact = createCoolDownGive(entities.bookHeldPurple.type);
	add(entities.stableLibraryBookPile1(21.25, 73.95833333333333)).interact = createCoolDownGive(entities.bookHeldGreen.type);
	add(entities.stableLibraryBookOpen2(17.21875, 74.04166666666667)).interact = createCoolDownGive(entities.bookHeldPurple.type);
	add(entities.stableLibraryBookPile1Tall(53.34375, 11.875)).interact = createCoolDownGive(entities.bookHeldGreen.type);
	add(entities.stableLibraryBookPile2Tall(51.90625, 21.666666666666668)).interact = createCoolDownGive(entities.bookHeldBlue.type);
	add(entities.stableLibraryBook2Tall(47.625, 20.875)).interact = createCoolDownGive(entities.bookHeldGreen.type);
	add(entities.stableLibraryBook1Tall(45.40625, 18.416666666666668)).interact = createCoolDownGive(entities.bookHeldPurple.type);
	add(entities.stableLibraryBookOpen3Tall(45.3125, 23.375)).interact = createCoolDownGive(entities.bookHeldBlue.type);
	add(entities.stableLibraryBookOpen3Tall(49.53125, 16.041666666666668)).interact = createCoolDownGive(entities.bookHeldBlue.type);
	//extinguishers
	const extinguisherGive = createCoolDownGive(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmount(57.5, 29)).interact = extinguisherGive;
	add(entities.extinguisher1wallmountGlass(57.5, 29));
	add(entities.extinguisher1wallmount(38.5, 54)).interact = extinguisherGive;
	add(entities.extinguisher1wallmountGlass(38.5, 54));
	add(entities.extinguisher1wallmount(59.5, 54)).interact = extinguisherGive;
	add(entities.extinguisher1wallmountGlass(59.5, 54));
	add(entities.extinguisher1wallmount(62.40625, 89)).interact = extinguisherGive;
	add(entities.extinguisher1wallmountGlass(62.40625, 89));
	add(entities.extinguisher1wallmount(24.53125, 60)).interact = extinguisherGive;
	add(entities.extinguisher1wallmountGlass(24.53125, 60));


	//elevator
	add(entities.signExit(36.5, 64));
	add(entities.elevatorFloor(36.5, 61.75));
	add(entities.elevatorTop(36.5, 63.75));
	add(entities.elevatorlamp(36.5, 64));
	add(entities.stableElevatorOpen(35, 64));
	add(entities.stableElevatorShadow(35.96875, 63.875));
	//add(entities.triggerHouseDoor(36.5, 62.75)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1left');

	add(entities.signExit(61.5, 64));
	add(entities.elevatorFloor(61.5, 61.75));
	add(entities.elevatorTop(61.5, 63.75));
	add(entities.elevatorlamp(61.5, 64));
	add(entities.stableElevatorOpen(60, 64));
	add(entities.stableElevatorShadow(60.96875, 63.875));

	const hvoid = createHoverVoid(world, map);
	//false = V, true = H

	hvoid(23, 30.5, 23, false);
	hvoid(74, 30.5, 23, false);
	hvoid(9, 65, 15, false);
	hvoid(11, 81, 20, false);
	hvoid(34, 101.75, 3, false);
	hvoid(88, 65, 15, false);
	hvoid(86, 81, 20, false);
	hvoid(63, 101.75, 3, false);
	hvoid(70.25, 54.5, 6, false);
	hvoid(26.75, 54.5, 6, false);

	hvoid(80.25, 60.5, 4, false);
	hvoid(16.75, 60.5, 4, false);


	hvoid(32.25, 61.75, 3, false);
	hvoid(38.75, 61.75, 3, false);
	hvoid(44.25, 61.75, 3, false);
	hvoid(52.75, 61.75, 3, false);
	hvoid(58.25, 61.75, 3, false);
	hvoid(64.75, 61.75, 3, false);

	hvoid(41.75, 11.5, 4, false);
	hvoid(40.25, 12.5, 3, false);
	hvoid(31, 13.75, 15, false);

	hvoid(55.25, 11.5, 4, false);
	hvoid(56.75, 12.5, 3, false);
	hvoid(66, 13.75, 15, false);


	add(entities.sewersVoid(58.25, 53.75));
	add(entities.sewersVoid(38.75, 53.75));
	add(entities.sewersVoid(57.25, 28.75));
	add(entities.sewersVoid(58.25, 29.5));
	add(entities.sewersVoid(39.75, 28.75));
	add(entities.sewersVoid(38.75, 29.5));
	add(entities.sewersVoid(61.25, 83.75));
	add(entities.sewersVoid(68.75, 83.75));
	add(entities.sewersVoid(28.25, 83.75));
	add(entities.sewersVoid(35.75, 83.75));

	add(entities.sewersVoid(74.25, 79.75));
	add(entities.sewersVoid(22.75, 79.75));


	createKuler(80.53125, 95.5, add);
	createKuler(63.5, 68.70833333333333, add);


	createDrinkingFountain(34.53125, 92.33333333333334, 'left', add);
	createDrinkingFountain(63.53125, 64.33333333333333, 'left', add);
	createDrinkingFountain(24.5625, 36.33333333333333, 'right', add);
	createDrinkingFountain(40.3125, 30.33333333333333, 'right', add);
	createDrinkingFountain(57.53125, 30.33333333333333, 'left', add);
	createDrinkingFountain(73.28125, 46.33333333333333, 'left', add);
	createDrinkingFountain(28.3125, 55.33333333333333, 'right', add);
	createDrinkingFountain(74.5625, 64.25, 'right', add);
	createDrinkingFountain(63.34375, 91.91666666666666, 'right', add);
	createDrinkingFountain(32.53125, 22.375, 'right', add);
	createDrinkingFountain(65.3125, 22.375, 'left', add);

	//vending
	createVendingMachine(73, 61, '', world, map, [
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

	createVendingMachine(34.6875, 67.45833333333333, 'right', world, map, [], vendingMachineTradeItems);
	createVendingMachine(24.96875, 49.625, 'right', world, map, [], vendingMachineTradeItems);
	createVendingMachine(72.9375, 39.45833333333333, 'left', world, map, [], vendingMachineTradeItems);

	//add(entities.vending1(73, 60.04166666666667));
	//add(entities.vendingSideRight(34.6875, 67.45833333333333));
	//add(entities.vendingSideRight(24.96875, 49.625));
	//add(entities.vendingSideLeft(72.9375, 39.45833333333333));


	//map
	add(entities.apple(65.25, 41.417));
	add(entities.grapeGreen(65.094, 41.5));
	add(entities.grapeGreen(65.281, 41.5));
	add(entities.grapeGreen(65.219, 41.625));
	add(entities.table2metal(60.375, 40.917));
	add(entities.stableCards(60.375, 40.917));
	add(entities.stableFurnitureCabinetMetalRight(58.65625, 45.583333333333336));
	add(entities.benchMetal2(60.375, 40.167));
	add(entities.benchMetal(58.844, 41));
	add(entities.stableSchoolSit(62.031, 41.333));
	add(entities.whiskey1(60.125, 42));
	add(entities.stableWallLongNoCover(24, 30));

	add(entities.stableInWallNoCover(27, 30));
	add(entities.stableWallTopCorner1(24, 30));
	add(entities.stableWallTopSideShort(24, 31));
	add(entities.stableWallNoCover(29, 30));
	add(entities.stableWallNoCover(28, 30));
	add(entities.stableFurnitureCabinetMetal2(25.15625, 30.70833333333333));
	add(entities.stableFurnitureCabinetMetal1(27, 30.667));
	add(entities.cardboardbox(24.750, 31.458));
	add(entities.toolboxFull(24.875, 32.125));
	add(entities.ducttapeTall1(24.375, 31.5));
	add(entities.wrench(25.313, 31.5));
	add(setFacingRight(entities.screwdriverPropTall(24.75, 32.125)));
	add(entities.tablefan2tall(24.969, 31.459));
	add(entities.powergenerator1(25.844, 31.167));

	add(entities.stableWallLongNoCover(34, 30));
	add(entities.stableWallLongNoCover(37, 30));
	add(entities.bedLeft(33.34375, 30.125));
	add(entities.bedRight(30.6875, 30.125));
	add(entities.stableWallLongNoCover(30, 30));
	add(entities.locker1metal(37.5625, 30.58333333333333));
	add(entities.table1metalstableonly(36.21875, 30.41666666666667));
	add(entities.stableWallNoCover(33, 30));

	add(entities.stableWallTopMiddleTop(31.875, 30));
	add(entities.stableWallTopSideShort(31.875, 31));
	add(entities.flowerpot1tall2(36.65625, 30.41666666666667));
	add(entities.table1metal(31.375, 31.125));
	add(entities.trashbottle2(31.34375, 31.33333333333333));
	add(entities.stableWallHalf(37, 25));

	add(entities.stableWallTopCorner3(32, 25));
	add(entities.stableWallHalfLeft2(32, 25));
	add(entities.stableWallHalf(35, 25));
	add(entities.stableWallTopSideShort(32, 24));
	add(entities.stableWallHalfSingle(33, 25));
	add(entities.stableWallHalfSingle(34, 25));
	add(entities.stableWallNoCover(40, 29));

	add(entities.stableWall(41, 29));
	add(entities.stableWall(45, 29));

	add(entities.locker1metalside(39.4375, 31.125));
	add(entities.locker2metal(38.8125, 30.58333333333333));
	add(entities.locker1metal(38.1875, 30.58333333333333));
	add(entities.cctv2(40.34375, 29));
	add(entities.medkitWall1(40.46875, 29));
	add(entities.stableWallTopMiddleSideRight(39.75, 30));
	add(entities.stableWallTopCorner1(39.75, 29));
	add(entities.stableWallTopMiddleBottom(40.75, 29));
	add(entities.stableWallTopSideShortDouble(40.75, 27));

	add(entities.neonStableH(45, 29));
	add(entities.locker1metal(39.4375, 30.58333333333333));
	add(entities.locker1metalside(39.4375, 31.959));
	add(entities.stableWallHalfRight2(40, 25));
	add(entities.stableWallTopCorner2(40.75, 25));
	add(entities.stableWindow2(48, 29));
	add(entities.stableWindow2(49, 29));
	add(entities.stableWindow2(50, 29));
	add(entities.stableWindowRight(51, 29));
	add(entities.stableWall(52, 29));

	add(entities.stableWindow2(47, 29));
	add(entities.stableWindowLeft(46, 29));
	//add(entities.stableWallDoor(53, 29));
	add(entities.neonStableH(52, 29));
	//add(entities.stableWallDoorArc(54.5, 29));
	add(entities.stableWallNoCover(57, 29));
	add(entities.stableWallLongNoCover(58, 30));
	add(entities.stableWallLongNoCover(61, 30));
	add(entities.pipe(61.46875, 30));
	add(entities.cctv1(57.25, 29));


	add(entities.stableWallTopCorner2(58, 29));
	add(entities.stableWallTopMiddleSideLeft(58, 30));
	add(entities.stableWallTopSideShortDouble(57, 27));
	add(entities.stableWallTopMiddleBottom(57, 29));
	add(entities.stableWall(56, 29));
	add(entities.cabinetoffice1tall(58.59375, 30.209));
	add(entities.cabinetoffice1tall(59.21875, 30.209));

	add(entities.boxPassword(60.09375, 30.54166666666667));
	add(entities.clipboardLying4(59.875, 30.66666666666667));
	add(entities.terminalStableOnline(60.09375, 30));
	add(entities.stableWallHalfLeft2(57, 25));
	add(entities.stableWallHalf(59, 25));
	add(entities.stableWallTopCorner1(57, 25));
	add(entities.stableWallHalfSingle(58, 25));
	add(entities.stableWallLongNoCover(64, 30));
	add(entities.stableWallLongNoCover(68, 30));

	add(entities.bedRight(64.6875, 30.125));
	add(entities.bedLeft(67.34375, 30.125));
	add(entities.stableWallTopMiddleTop(65.875, 30));
	add(entities.stableWallNoCover(67, 30));
	add(entities.clock2(62.46875, 30));
	add(entities.table1metal(66.59375, 31.125));
	add(entities.table1metal(65.375, 31.125));
	add(entities.apple(65.375, 31.33333333333333));
	add(entities.banana(65.34375, 31.58333333333333));

	add(entities.stableWallHalfRight2(65, 25));
	add(entities.stableWallHalf(62, 25));
	add(entities.stableWallTopSideShort(65.75, 20));
	add(entities.stableWallTopSideShortDouble(65.75, 24));
	add(entities.stableSchoolSit(72.21875, 30.91666666666667));
	add(entities.terminal1downTall(72.40625, 30.70833333333333));
	add(entities.table1metal(73.25, 31.625));
	add(entities.plateBlueTall(73, 31.70833333333333));
	add(entities.table1metal(73.25, 30.625));

	add(entities.table1metalstableonly(72.8125, 30.29166666666667));
	add(entities.stableWallTopCorner2(73.75, 30));
	add(entities.stableWallLongNoCover(71, 30));
	add(entities.table1metalstableonly(71.0625, 30.29166666666667));
	add(entities.trashbin1(70.71875, 30.20833333333333));
	add(entities.table1metalstableonly(71.9375, 30.29166666666667));
	add(entities.posterVictory2Tall(68, 30));
	add(entities.toysBall(73.406, 32.958));
	add(entities.toysBear(67.53125, 30.167));
	//add(entities.stableWallDoor(26, 36));

	add(entities.stableWall(24, 36));
	add(entities.cctv2(24.46875, 36));
	add(entities.stableWallTopMiddleSideLeft(24, 36));
	add(entities.stableWallTopSide(24, 34));
	add(entities.stableWallTopSideShortDouble(24, 38));
	add(entities.stableWindowLeft(29, 36));
	add(entities.stableWall(25, 36));
	add(entities.neonStableV(24.25, 38));
	//add(entities.stableWallDoor(35, 36));

	add(entities.stableWindowLeft(32, 36));
	add(entities.stableWindowRight(31, 36));
	add(entities.stableWindow1(30, 36));
	add(entities.stableWindow2(33, 36));
	add(entities.stableWindowRight(34, 36));
	add(entities.bedLeft(33.34375, 34.75));
	add(entities.benchMetal2(30.375, 36.04166666666667));
	add(entities.benchMetal2(33.5, 36.04166666666667));
	add(entities.medkitWall1(31.96875, 36));
	add(entities.stableFurnitureDresserLeft1(39.469, 32.542));
	add(entities.stableFurnitureCabinetMetalRight(32.5, 32.958));

	add(entities.stableFurnitureDresserLeft1(31.59375, 32.54166666666667));
	add(entities.stableWallTopMiddleBottom(31.875, 36));
	add(entities.stableWallTopSide(31.875, 34));
	add(entities.stableWallMiddleBehind(31.875, 36));
	add(entities.bedRight(30.6875, 34.75));
	add(setFacingRight(entities.neonStableV(31.875, 33)));
	add(entities.neonStableV(32.125, 33));
	add(entities.table1metal(32.59375, 33.5));
	add(entities.table1metal(31.375, 33.5));
	add(entities.bandagesShelfClean1(32.5, 34.708333333333336));

	add(entities.bandagesShelfClean1(32.78125, 34.666666666666664));
	add(entities.potionred(32.53125, 33.875));
	add(entities.radio1(31.375, 33.70833333333333));
	add(entities.stableWall(39, 36));
	add(entities.stableWallTopCorner4(39.75, 36));
	add(entities.stableWallTopSide(39.75, 33));
	add(entities.stableWallTopSideShort(39.75, 34));
	add(entities.stableWall(38, 36));
	add(entities.stableWallMiddleBehind(39.75, 36));
	add(entities.stableRailingBackLeft(44, 33));

	add(entities.stableRailingBackMiddle(45, 33));
	add(entities.stableRailingSideLeft(44, 34));
	add(entities.stableRailingSideLeft(44, 35));
	add(entities.stableRailingSideLeft(44, 36));
	add(entities.stableRailingSideLeft(44, 37));
	add(entities.stableRailingSideLeft(44, 38));
	add(entities.stableRailingSideLeft(44, 39));
	add(entities.neonStableV(40, 33));
	add(entities.benchMetal(44.53125, 35));
	add(entities.intercom(38.5, 36));

	add(entities.crate3ASide(39.4375, 35.29166666666667));
	add(entities.crate3A(39.21875, 35.875));
	add(entities.stableRailingBackMiddle(46, 33));
	add(entities.stableRailingBackMiddle(47, 33));
	add(entities.stableRailingBackMiddle(48, 33));
	add(entities.stableRailingBackMiddle(49, 33));
	add(entities.stableRailingBackMiddle(50, 33));
	add(entities.stableRailingBackMiddle(51, 33));
	add(entities.stableRailingBackMiddle(52, 33));

	add(entities.stableRailingBackRight(53, 33));
	add(entities.stableRailingFrontLeft4(48, 38.75));
	add(entities.stableRailingFrontRight4(50, 38.75));
	add(entities.stableStairsVertical1(48, 38.75));
	add(entities.gardenTree1A(47, 38));
	add(entities.gardenTree1C(51, 38));
	add(entities.gardenTree2C(47, 35));
	add(entities.gardenTree1A(51, 35));
	add(entities.gardenTree3B(47, 49));
	add(entities.gardenTree2A(51, 49));
	add(entities.gardenTree1A(47, 52));
	add(entities.gardenTree2C(51, 52));
	add(entities.gardenTree3B(53, 40));
	add(entities.gardenTree1C(53, 47));
	add(entities.gardenTree2C(45, 40));
	add(entities.gardenTree1A(45, 47));
	add(entities.benchMetal(53.46875, 35));
	//add(entities.stableWallDoor(60, 36));

	add(entities.stableWallLeft(58, 36));
	add(entities.stableWallTopSide(58, 35));
	add(entities.stableWallTopSideShortDouble(58, 32));
	add(entities.stableWall(59, 36));
	add(entities.stableWallMiddleBehind(58, 36));
	add(entities.stableRailingSideRight(54, 34));
	add(entities.stableRailingSideRight(54, 38));
	add(entities.stableRailingSideRight(54, 37));
	add(entities.stableRailingSideRight(54, 36));
	add(entities.stableRailingSideRight(54, 35));

	add(entities.stableRailingSideRight(54, 39));
	add(setFacingRight(entities.neonStableV(58, 33)));
	add(entities.intercom(59.5, 36));
	add(entities.stableWindow2(64, 36));
	add(entities.stableWindowRight(65, 36));
	add(entities.stableWindowLeft(66, 36));
	add(entities.stableWindow1(67, 36));
	add(entities.stableWindowRight(68, 36));
	add(entities.stableWindowLeft(63, 36));
	add(entities.bedRight(64.6875, 34.75));

	add(entities.bedLeft(67.34375, 34.75));
	add(entities.medkitWall1(65.96875, 36));
	add(entities.benchMetal2(64.40625, 36));
	add(entities.benchMetal2(67.5, 36));
	add(entities.stableFurnitureDresserLeft1(65.59375, 32.54166666666667));
	add(entities.stableFurnitureDresserRight1(66.375, 32.54166666666667));
	add(entities.stableWallTopMiddleBottom(65.875, 36));
	add(entities.stableWallTopSide(65.875, 33));
	add(entities.stableWallTopSideShort(65.875, 34));
	add(entities.stableWallMiddleBehind(65.875, 36));

	//add(entities.stableWallDoor(69, 36));
	add(setFacingRight(entities.neonStableV(65.875, 33)));
	add(entities.neonStableV(66.125, 33));
	add(entities.table1metal(65.375, 33.5));
	add(entities.table1metal(66.59375, 33.5));
	add(entities.sparkleCola1Tall(66.25, 33.04166666666667));
	add(entities.flowerpot1tall2(66.59375, 34.16666666666667));
	add(entities.stableWall(73, 36));
	add(entities.cctv1(73.125, 36));
	add(entities.stableWallTopSide(73.75, 36));

	add(entities.stableWallTopMiddleSideRight(73.75, 36));
	add(entities.stableWallTopSideShortDouble(73.75, 38));
	add(entities.stableWallTopSide(73.75, 33));
	add(entities.stableWall(72, 36));
	add(setFacingRight(entities.neonStableV(73.75, 38)));
	//add(entities.stableWallDoor(26, 46));
	add(entities.stableWall(24, 46));

	add(entities.table1metalstableonly(25.03125, 40.41666666666667));
	add(entities.table1metalstableonly(25.90625, 40.41666666666667));
	add(entities.trashbin1(24.625, 40.375));
	add(entities.terminal1downTall(26.0625, 40.83333333333333));
	add(entities.stableGymCarpet3(24.969, 40.833));
	add(entities.stableSchoolSit(26.031, 41.125));
	add(entities.cctv2(24.46875, 46));
	add(entities.stableWallTopMiddleSideLeft(24, 40));
	add(entities.stableWallTopMiddleSideLeft(24, 46));
	add(entities.stableWallTopSide(24, 44));
	add(entities.stableWallTopSideShort(24, 41));
	add(entities.stableWindowLeft(29, 46));

	add(entities.stableWall(25, 46));
	add(entities.floorhanger(27.3125, 40.5));
	add(entities.posterVictoryTall(28, 40));
	add(entities.stableWallLong(37, 40));
	add(entities.stableWallLong(34, 40));
	add(entities.stableWall(24, 40));
	add(entities.stableWallLong(25, 40));
	add(entities.stableWallLong(28, 40));
	add(entities.stableWallLong(31, 40));
	add(entities.stableWindowRight(31, 46));

	add(entities.stableWindowLeft(32, 46));
	add(entities.stableWindow1(33, 46));
	//add(entities.stableWallDoor(35, 46));
	add(entities.stableWindowRight(34, 46));
	add(entities.bedLeft(33.34375, 40.125));
	add(entities.bedLeft(33.34375, 44.75));
	add(entities.bedRight(30.6875, 40.125));
	add(entities.bedRight(30.6875, 44.75));
	add(entities.benchMetal2(33.5, 46));
	add(entities.medkitWall1(31.96875, 46));

	add(entities.stellar1metal(37.5625, 40.625));
	add(entities.stableFurnitureDresserLeft1(31.59375, 42.5));
	add(entities.stableFurnitureDresserRight1(32.375, 42.5));
	add(entities.stableWallTopMiddleTop(31.875, 40));
	add(entities.stableWallTopSide(31.875, 43));
	add(entities.stableWallTopMiddleBottom(31.875, 46));
	add(entities.stableWallTopSideShort(31.875, 44));
	add(entities.stableWallMiddleBehind(31.875, 45.959));
	add(entities.stableWindow2(30, 46));

	add(entities.benchMetal2(30.375, 46));
	add(entities.neonStableV(32.125, 42));
	add(setFacingRight(entities.neonStableV(31.875, 42)));
	add(entities.shelterBooks2(37.46875, 40.625));
	add(entities.shelterBooks2(37.59375, 40.625));
	add(entities.table1metal(32.59375, 43.5));
	add(entities.table1metal(31.375, 43.5));
	add(entities.table1metal(31.375, 41.125));

	add(entities.table1metal(32.59375, 41.125));
	add(entities.tablefan2tall(32.59375, 44.625));
	add(entities.terminalStableOnline(35.09375, 40));
	add(entities.stableWall(39, 46));
	add(entities.stellar1metal(38.96875, 40.625));
	add(entities.stableWallTopCorner4(39.75, 46));
	add(entities.stableWallTopSide(39.75, 44));
	add(entities.stableWallTopSideShort(39.75, 41));
	add(entities.stableWallTopCorner2(39.75, 40));

	add(entities.stableWall(38, 46));
	add(entities.stableWallMiddleBehind(39.75, 46));
	add(entities.stableRailingFrontLeft(44, 41));
	add(entities.stableRailingFrontMiddle(45, 41));
	add(entities.stableRailingSideLeft(44, 47));
	add(entities.stableRailingBackLeft(44, 45));
	add(entities.stableRailingSideLeft(44, 46));
	add(entities.stableRailingBackMiddle(45, 45));
	add(entities.neonStableV(40, 43));
	add(entities.benchMetal2(45.5, 42.04166666666667));
	add(entities.benchMetal2(45.5, 44.5));
	add(entities.intercom(38.5, 46));
	add(entities.shelterBooks3(38.90625, 40.625));
	add(entities.shelterBooks3(39, 40.625));
	add(entities.stableFurnitureCabinetMetalLeft(39.344, 45.542));
	add(entities.stableRailingFrontLeft3(47, 41));
	add(entities.stableRailingFrontLeft2(47, 41));
	add(entities.stableRailingFrontRight(53, 41));
	add(entities.stableRailingFrontRight2(51, 41));

	add(entities.stableRailingFrontRight1(50, 41));
	add(entities.stableRailingFrontMiddle(52, 41));
	add(entities.stableRailingBackLeft2(47, 45));
	add(entities.stableRailingBackLeft3(47, 46));
	add(entities.stableRailingBackLeft4(48, 46));
	add(entities.stableRailingBackLeftRight1(46, 45));
	add(entities.stableRailingBackLeftRight1(51.125, 45));
	add(entities.stableRailingBackRight2(51, 45));
	add(entities.stableRailingBackRight3(50, 46));
	add(entities.stableRailingBackRight4(50, 46));

	add(entities.stableRailingBackMiddle(52, 45));
	add(entities.stableRailingBackRight(53, 45));
	add(entities.stableRailingFrontLeft1(46, 42));
	add(entities.stableRailingFrontRight1(51, 42));
	add(entities.stableStairsVertical2(48, 45.75));
	add(entities.benchMetal2(52.5, 42));
	add(entities.benchMetal2(52.5, 44.5));
	add(entities.stableWallLong(58, 40));

	//add(entities.stableWallDoor(60, 46));
	add(entities.stableWallLeft(58, 46));
	add(entities.stableWallTopSide(58, 45));
	add(entities.stableWallTopCorner1(58, 40));
	add(entities.stableWallTopSideShortDouble(58, 42));
	add(entities.stableWall(59, 46));
	add(entities.stableWallMiddleBehind(58, 46));
	add(entities.stableRailingSideRight(54, 47));
	add(entities.stableRailingSideRight(54, 46));
	add(setFacingRight(entities.neonStableV(58, 43)));

	add(entities.intercom(59.5, 46));
	add(entities.painting1(60.1875, 40.08333333333333));

	add(entities.stableWallLong(61, 40));
	add(entities.stableWallLong(64, 40));
	add(entities.stableWallLong(67, 40));
	add(entities.stableWallLong(70, 40));
	add(entities.stableWall(73, 40));

	add(entities.stableWindowRight(65, 46));
	add(entities.stableWindowLeft(66, 46));
	add(entities.stableWindow1(67, 46));
	add(entities.stableWindow1(64, 46));
	add(entities.stableWindowLeft(63, 46));
	add(entities.bedRight(64.6875, 40.125));
	add(entities.bedRight(64.6875, 44.75));
	add(entities.bedLeft(67.34375, 40.125));
	add(entities.bedLeft(67.34375, 44.75));

	add(entities.medkitWall1(65.96875, 46));
	add(entities.benchMetal2(64.40625, 46));
	add(entities.benchMetal2(67.5, 46.08333333333333));
	add(entities.stableFurnitureDresserLeft1(65.59375, 42.54166666666667));
	add(entities.stableFurnitureDresserRight1(66.375, 42.54166666666667));
	add(entities.stableWallTopMiddleTop(65.875, 40));
	add(entities.stableWallTopSide(65.875, 43));
	add(entities.stableWallTopMiddleBottom(65.875, 46));
	add(entities.stableWallTopSideShort(65.875, 44));
	add(entities.stableWallMiddleBehind(65.875, 46));

	add(entities.stableWindowRight(68, 46));
	//add(entities.stableWallDoor(69, 46));
	add(setFacingRight(entities.neonStableV(65.90625, 43)));
	add(entities.neonStableV(66.125, 43));
	add(entities.table1metal(65.375, 41.125));
	add(entities.table1metal(65.375, 43.5));
	add(entities.table1metal(66.59375, 41.125));
	add(entities.table1metal(66.59375, 43.5));

	add(entities.rose(66.59375, 43.54166666666667));
	add(entities.alarmclock(65.1875, 44.41666666666667));
	add(entities.plateBlueTall(64.96875, 41.375));
	add(entities.stableWall(72, 46));
	add(entities.cctv1(73.125, 46));

	add(entities.stableWallTopMiddleSideRight(73.75, 46));
	add(entities.stableWallTopMiddleSideRight(73.75, 40));
	add(entities.stableWallTopSide(73.75, 43));
	add(entities.stableWallTopSideShort(73.75, 44));
	add(entities.stableWall(73, 46));
	add(entities.safe2(73.28125, 40.959));
	add(entities.hockeystick(71.1875, 40.20833333333333));
	add(entities.table1metal(72.28125, 40.04166666666667));

	add(entities.table1metal(71.40625, 40.04166666666667));
	add(entities.board1Tall(71.34375, 40.91666666666667));
	add(entities.toolboxFull(70.5625, 40.70833333333333));
	add(entities.radio2(72.28125, 40.25));
	add(entities.pipe(29.46875, 54));
	add(entities.stableWallLongNoCover(28, 54));
	add(entities.stableWallTopCorner1(27.75, 54));
	add(entities.stableWallTopCorner3(24, 50));
	add(entities.stableWallTopSideShortDouble(24, 48));

	add(entities.stableWallHalfLeft2(24, 50));
	add(entities.stableWallHalf(27, 50));
	add(entities.stableWallHalfSingle(26, 50));
	add(entities.stableWallHalfSingle(25, 50));
	add(entities.neonStableV(24.25, 48));
	add(entities.stableWallLongNoCover(31, 54));
	add(entities.stableWallHalf(36, 50));
	add(entities.cctv2(30.34375, 54));

	add(entities.ventFanOn(31.5, 54));
	add(entities.ventFanOff(37.5, 54));
	add(entities.posterholderwork(34.375, 54));
	add(entities.posterHardworkTall(34.375, 54));
	add(entities.benchMetal2(32.5, 54));
	add(entities.benchMetal2(36.25, 54));
	add(entities.stableWallHalf(33, 50));
	add(entities.stableWallLongNoCover(34, 54));
	add(entities.stableWallLongNoCover(37, 54));
	add(entities.stableWallHalf(30, 50));

	add(entities.intercom(37.5, 54));

	add(entities.stableWallTopCorner2(39.75, 50));
	add(entities.stableWallTopCorner4(39.75, 54));
	add(entities.stableWallTopSideShortDouble(39.75, 52));
	add(entities.stableWallHalfRight2(39, 50));
	add(entities.stableRailingSideLeft(44, 48));
	add(entities.stableRailingSideLeft(44, 49));

	add(entities.stableRailingSideLeft(44, 50));
	add(entities.stableRailingSideLeft(44, 51));
	add(entities.stableRailingFrontLeft(44, 53));
	add(entities.stableRailingFrontMiddle(45, 53));
	add(entities.trashbin2b(39.5, 54.5));
	add(entities.neonStableV(40, 52));
	add(entities.benchMetal(44.53125, 49));
	add(entities.stableRailingFrontRight(53, 53));
	add(entities.stableRailingFrontMiddle(46, 53));
	add(entities.stableRailingFrontMiddle(47, 53));

	add(entities.stableRailingFrontMiddle(48, 53));
	add(entities.stableRailingFrontMiddle(49, 53));
	add(entities.stableRailingFrontMiddle(50, 53));
	add(entities.stableRailingFrontMiddle(51, 53));
	add(entities.stableRailingFrontMiddle(52, 53));
	add(entities.benchMetal(53.46875, 49));

	add(entities.stableWallLongNoCover(61, 54));
	add(entities.ventFanOff(60.5, 54));

	add(entities.benchMetal2(61.5, 54));
	add(entities.stableWallHalf(59, 50));
	add(entities.stableWallLeftNoCover(58, 54));
	add(entities.stableWallNoCover(59, 54));

	add(entities.stableWallNoCover(60, 54));
	add(entities.stableWallTopCorner1(58, 50));
	add(entities.stableWallTopSide(58, 53));
	add(entities.stableWallHalfLeft2(58, 50));
	add(entities.stableRailingSideRight(54, 51));
	add(entities.stableRailingSideRight(54, 50));
	add(entities.stableRailingSideRight(54, 49));
	add(entities.stableRailingSideRight(54, 48));
	add(entities.trashbin2b(58.5, 54.5));
	add(setFacingRight(entities.neonStableV(58, 52)));

	add(entities.intercom(60.5, 54));
	add(entities.stableWallLongNoCover(64, 54));
	add(entities.stableWallNoCover(67, 54));
	add(entities.stableWallNoCover(68, 54));
	add(entities.stableWallNoBordersNoCover(69, 54));
	add(entities.ventFanOn(66.5, 54));
	add(entities.pipe(68.46875, 54));
	add(entities.cctv1(67.21875, 54));
	add(entities.posterholderwork(63.46875, 54));
	add(entities.posterHardworkTall(63.46875, 54));
	add(entities.benchMetal2(65.25, 54));
	add(entities.stableWallHalf(62, 50));

	add(entities.stableWallHalf(65, 50));
	add(entities.stableWallHalf(68, 50));
	add(entities.stableWallTopCorner2(70, 54));
	add(entities.stableWallTopCorner4(73.75, 50));
	add(entities.stableWallTopSide(73.75, 48));
	add(entities.stableWallHalfRight2(73, 50));
	add(entities.stableWallHalfSingle(72, 50));
	add(entities.stableWallHalfSingle(71, 50));
	add(setFacingRight(entities.neonStableV(73.75, 48)));

	add(entities.stableWallLongNoCover(18, 60));
	add(entities.stableWallLongNoCover(21, 60));
	add(entities.stableWallTopCorner1(17.75, 60));
	add(entities.stableWallTopSide(17.75, 63));
	add(entities.stableStandLibrary2(19.84375, 63.58333333333333));
	add(entities.stableStandLibrary1(18, 63.58333333333333));
	add(entities.stableLibraryBookshelfLong(20.46875, 60.5));
	add(entities.stableLibraryBookshelfSide(18.3125, 61.41666666666667));
	add(entities.stableLibraryBookshelf(18.71875, 60.5));
	add(entities.stableLibraryBookshelfLong(10.96875, 64.5));
	add(entities.stableLibraryBookshelfSideLong(10.5625, 65));
	add(entities.stableLibraryBookshelfLong(10.96875, 68));
	add(entities.stableLibraryBookshelfSideLong(10.5625, 68.66666666666667));
	add(entities.stableLibraryBookshelfLong(10.96875, 71.75));
	add(entities.stableLibraryBookshelfLong(14.25, 64.5));
	add(entities.stableLibraryBookshelfLong(14.25, 68));
	add(entities.stableLibraryBookshelfLong(14.25, 71.75));
	add(setFacingRight(entities.stableLibraryBookshelfSide(23.4375, 71.54166666666667)));
	add(entities.stableLibraryBookshelfLong(58.53125, 13.583333333333334));
	add(entities.stableLibraryBookshelfLong(62.28125, 13.583333333333334));

	const shelfBooks = [entities.stableLibraryBookshelfBooks1, entities.stableLibraryBookshelfBooks2, entities.stableLibraryBookshelfBooks3, entities.stableLibraryBookshelfBooks4, entities.stableLibraryBookshelfBooks5, entities.stableLibraryBookshelfBooks6];
	placeRandom(10.96875, 71.750, shelfBooks, add);
	placeRandom(12.50000, 71.750, shelfBooks, add);
	placeRandom(15.78125, 71.750, shelfBooks, add);
	placeRandom(10.96875, 68.000, shelfBooks, add);
	placeRandom(14.25000, 64.500, shelfBooks, add);
	placeRandom(10.96875, 64.500, shelfBooks, add);
	placeRandom(12.50000, 64.500, shelfBooks, add);
	placeRandom(15.78125, 64.500, shelfBooks, add);
	placeRandom(18.71875, 60.500, shelfBooks, add);
	placeRandom(20.46875, 60.500, shelfBooks, add);
	placeRandom(22.00000, 60.500, shelfBooks, add);
	placeRandom(12.50000, 68.000, shelfBooks, add);
	placeRandom(14.25000, 68.000, shelfBooks, add);
	placeRandom(15.78125, 68.000, shelfBooks, add);
	placeRandom(14.25000, 71.750, shelfBooks, add);
	placeRandom(58.53125, 13.583333333333334, shelfBooks, add);
	placeRandom(60.0625, 13.583333333333334, shelfBooks, add);
	placeRandom(62.28125, 13.583333333333334, shelfBooks, add);
	placeRandom(63.8125, 13.583333333333334, shelfBooks, add);


	add(entities.stableWallNoCover(27, 60));
	add(entities.retrochairrightA(23, 62.29166666666667));
	add(entities.terminal1diag2(22.28125, 63.625));
	add(entities.cctvMoving(27.21875, 60));
	add(entities.stableWallNoCover(25, 60));
	add(entities.stableWallNoCover(24, 60));

	add(entities.stableInWallConcreteNoCover(26, 60));
	add(entities.stableWallTopCorner4(27.75, 60));

	add(entities.stableWallTopSide(27.75, 57));
	add(entities.stableWallTopSideShort(27.75, 58));
	add(entities.stableWallTopMiddleTop(23.75, 60));
	add(entities.stableWallTopSide(23.75, 63));
	add(entities.stableWallTopSideBehind(23.75, 61.125));
	add(entities.terminalStableOnline(25.09375, 60));
	add(entities.stableWallHalf(33, 58));
	add(entities.stableWallHalf(36, 58));
	add(entities.stableWallTopSideShortDouble(32, 60));

	add(entities.stableWallTopCorner1(32, 58));
	add(entities.stableWallTopSideShortDouble(32, 62));
	add(entities.stableWallHalfLeft2(32, 58));
	add(setFacingRight(entities.neonStableV(32, 61)));
	add(entities.stableWallHalf(45, 58));
	add(entities.stableWallTopSide(44, 63));
	add(entities.stableWallTopCorner1(44, 58));
	add(entities.stableWallTopSideShortDouble(44, 60));
	add(entities.stableWallTopCorner2(39.75, 58));

	add(entities.stableWallTopSide(39.75, 62));
	add(entities.stableWallTopSideShort(39.75, 59));
	add(entities.stableWallHalfRight2(39, 58));
	add(entities.stableWallHalfLeft2(44, 58));
	add(entities.neonStableV(40, 61));
	add(entities.stableWallHalf(50, 58));
	add(entities.stableWallHalfSingle(49, 58));
	add(entities.stableWallHalfSingle(48, 58));
	add(entities.stableWallTopSide(53.75, 63));

	add(entities.stableWallTopCorner2(53.75, 58));
	add(entities.stableWallTopSideShortDouble(53.75, 60));
	add(entities.stableWallHalfRight2(53, 58));
	add(entities.stableWallHalf(59, 58));
	add(entities.stableWallTopCorner1(58, 58));
	add(entities.stableWallTopSideShortDouble(58, 60));
	add(entities.stableWallTopSide(58, 63));
	add(entities.ventFanOn(59.53125, 64));
	add(entities.stableWallHalfLeft2(58, 58));

	add(setFacingRight(entities.neonStableV(58, 61)));
	add(entities.stableWallHalf(62, 58));
	add(entities.stableWallTopSideShortDouble(65.75, 60));
	add(entities.stableWallTopSide(65.75, 63));
	add(entities.stableWallTopCorner2(65.75, 58));
	add(entities.stableWallHalfRight2(65, 58));
	add(entities.neonStableV(66, 61));
	add(entities.stableWallNoBordersNoCover(73, 60));

	add(entities.stableWallLongNoCover(74, 60));
	add(entities.stableWallNoCover(77, 60));
	add(entities.stableWallNoCover(78, 60));
	add(entities.stableWallNoBordersNoCover(79, 60));
	add(entities.locker1metal(75.15625, 60.54166666666667));
	add(entities.locker1metal(75.78125, 60.54166666666667));
	add(entities.locker2metal(76.40625, 60.54166666666667));
	add(entities.locker1metal(77.03125, 60.54166666666667));
	add(entities.locker1metal(77.65625, 60.54166666666667));
	add(entities.stableWallNoCover(72, 60));
	add(entities.cctvMoving(70.21875, 60));


	add(entities.stableInWallConcreteNoCover(71, 60));
	add(entities.stableWallTopSide(70, 57));
	add(entities.stableWallTopMiddleTop(74, 60));
	add(entities.stableWallTopSideShortDouble(74, 62));
	add(entities.stableWallLeftNoCover(70, 60));
	add(entities.stableWallTopSideShortDouble(70, 59));
	add(entities.locker1metalside(74.53125, 61.08333333333333));
	add(entities.locker1metalside(74.53125, 61.91666666666667));
	add(entities.locker1metalside(74.53125, 62.79166666666667));
	add(entities.benchMetal2(77, 61.5));

	add(entities.benchMetal2(77, 62.16666666666667));
	add(entities.neonStableV(74.25, 62));
	add(entities.locker1metal(74.53125, 60.54166666666667));
	add(entities.locker1metal(78.28125, 60.54166666666667));
	add(entities.locker2metal(78.90625, 60.54166666666667));
	add(entities.stableWallTopSideBehind(80, 63.959));
	add(entities.stableWallTopCorner2(80, 60));
	add(entities.stableWallTopSideShortDouble(80, 62));
	add(entities.locker2metal(79.53125, 60.54166666666667));
	add(entities.stableWallLongNoCover(10, 64));
	add(entities.stableWallLongNoCover(13, 64));
	add(entities.stableWallTopSide(10, 71));
	add(entities.stableWallTopSide(10, 68));
	add(entities.stableWallTopCorner1(10, 64));
	add(entities.stableWallTopSideShort(10, 65));

	add(entities.stableWallLongNoCover(15, 64));
	add(entities.stableWallTopCorner4(17.75, 64));

	add(entities.trashbin2b(17.8125, 64.70833333333333));
	add(entities.stableWallMiddle(23.75, 66));
	add(entities.stellar1metal(28.96875, 66.75));
	add(entities.stellar1metal(28.96875, 69.29166666666667));

	add(entities.stellar1metal(28.96875, 71.83333333333333));
	add(entities.stableWallHalfSingle(29, 64));
	add(entities.stableWallTopSideShortDouble(28, 66));
	add(entities.stableWallTopSide(28, 69));

	add(entities.stableWallTopSide(23.75, 74));
	add(entities.stableWallTopSideShort(23.75, 71));

	add(entities.stableWallTopCorner1(28, 64));
	add(entities.stableWallHalfLeft2(28, 64));
	add(entities.stableWallTopSideShort(23.75, 64));
	add(entities.stableWallTopSideShortEndBottom(23.75, 65));
	add(entities.stableWallTopSideShortEndTop(23.75, 70));

	add(entities.plateBlueStackCropped2(28.75, 66.75));
	add(entities.plateBlueStackCropped(28.65625, 66.75));
	add(entities.neonStableV(24, 65));
	add(entities.neonStableV(24, 71));
	add(entities.drinksStellar2(28.96875, 66.75));
	add(entities.table1metal(28.8125, 64.04166666666667));
	add(entities.terminal1right(28.78125, 64.08333333333333));
	add(entities.stableCans1B(28.96875, 69.29166666666667));
	add(entities.stableCans2B(28.96875, 69.29166666666667));

	add(entities.stableCans3A(28.96875, 69.29166666666667));
	add(entities.stableCans1A(28.96875, 71.83333333333333));
	add(entities.stableCans2B(28.96875, 71.83333333333333));
	add(entities.stableCans3B(28.96875, 71.83333333333333));
	add(entities.stableWallLong(34, 68));
	add(entities.stellar1metal(30.4375, 66.75));
	add(entities.stellar1metal(30.4375, 69.29166666666667));
	add(entities.stellar1metal(30.4375, 71.83333333333333));
	add(entities.fridgeHugeCleanFront(34.71875, 69));

	add(entities.fridgeHugeCleanFront(36.0625, 69));
	add(entities.stableWallHalfSingle(30, 64));
	add(entities.stableWallLongNoCover(32, 64));
	add(entities.stableWallTopMiddleBottom(32, 64));
	add(entities.stableWallTopCorner2(36.75, 68));
	add(entities.stableWallMiddleNoCollider(36.75, 70));
	add(entities.stableWallMiddleNoCollider(33.75, 70));
	add(entities.stableWallTopSide(33.75, 67));
	add(entities.stableWallHalfRight1(31, 64));
	add(entities.stableWallTopMiddleTop(33.75, 64));

	add(entities.stableWallTopMiddleSideLeft(33.75, 68));
	add(entities.stableWallTopSideShortEndBottom(33.75, 69));
	add(entities.stableWallTopSideShortEndBottom(36.75, 69));
	add(entities.mrebox(32.46875, 64.70833333333333));
	add(entities.mrebox(33.09375, 65.41666666666667));
	add(entities.neonStableV(37, 69));
	add(entities.plateBlueStackCropped(30.21875, 66.75));
	add(entities.neonStableH(32, 64));

	add(entities.drinksStellar(30.4375, 66.75));
	add(entities.fruitStellar(30.4375, 69.29166666666667));
	add(entities.mreTall(33.09375, 65.41666666666667));
	add(entities.mreboxTall(32.8125, 64.70833333333333));
	add(entities.stableStandCafe(37.15625, 70.45833333333333));
	add(entities.stableStandCafeGlass(37.15625, 70.45833333333333));
	add(entities.stableCans4A(30.4375, 71.83333333333333));
	add(entities.stableCans2A(30.4375, 71.83333333333333));
	add(entities.stableCans3A(30.4375, 71.83333333333333));
	add(entities.cctv2(39.34375, 64));

	add(entities.ventFanOn(38.5, 64));
	add(entities.stableWallNoCover(38, 64));
	add(entities.stableWallNoCover(39, 64));
	add(entities.stableInWallConcreteNoCover(45, 64));
	add(entities.stableWallLeftNoCover(44, 64));
	add(entities.stableWallTopCorner4(39.75, 64));
	add(setFacingRight(entities.neonStableV(44.15625, 68)));
	add(entities.neonStableV(45.84375, 68));
	add(entities.table2metal(44.96875, 71.04166666666667));

	add(entities.benchMetal(43.4375, 71));
	add(entities.bottle1(45.4375, 71.5));
	add(entities.soup1(44.59375, 71.08333333333333));
	add(entities.stableWallLongNoCover(46, 64));
	add(entities.stableWallLongNoCover(49, 64));
	add(entities.stableWallNoCover(53, 64));
	add(entities.ventFanOff(46.5, 64));
	add(entities.ventFanOn(51.5, 64));
	add(entities.stabletec(49, 64));

	add(entities.stableInWallConcreteNoCover(52, 64));
	add(entities.stableWallTopCorner4(53.75, 64));
	add(entities.neonStableH(50, 64));
	add(setFacingRight(entities.neonStableV(52.15625, 68)));
	add(entities.neonStableV(53.84375, 68));
	add(entities.neonStableH(47, 64));
	add(entities.table2metal(52.96875, 71));
	add(entities.stableProjStand(49.03125, 66));
	add(entities.stableProjMic(48.3125, 66));
	add(entities.benchMetal(46.5625, 71));

	add(entities.benchMetal(51.4375, 71));
	add(entities.chickenplate1(52.78125, 71.20833333333333));
	add(entities.pie1(53.21875, 71.875));
	add(entities.cctv1(58.25, 64));
	add(entities.stableWallNoCover(59, 64));
	add(entities.stableWallLeftNoCover(58, 64));
	add(entities.stableWall(61, 68));
	add(entities.stableWall(62, 68));
	add(entities.stableWallNoBorders(63, 68));
	add(entities.stableWallTopCorner1(61, 68));
	add(entities.stableWallMiddleNoCollider(61, 70));

	add(entities.stableWallTopSideShortEndBottom(61, 69));
	add(setFacingRight(entities.neonStableV(61, 69)));
	add(entities.barrel1blueTall(61.78125, 68.66666666666667));
	add(entities.barrel1khaki(61.65625, 68.625));
	add(entities.barrel1yellow(61.75, 69.45833333333333));
	add(entities.benchMetal(54.5625, 71));
	add(entities.stableStandWorkshop(60.875, 70.45833333333333));
	add(entities.screwdriverProp(61.0625, 71.20833333333333));
	add(entities.radio1Tall(61.09375, 70.5));

	add(entities.terminal1right(60.9375, 70.5));
	add(entities.stableWallNoCover(65, 64));
	add(entities.stableWallNoCover(64, 64));
	add(entities.stellar1metal(68.9375, 66.75));
	add(entities.stellar1metal(67.46875, 66.75));
	add(entities.stellar1metal(67.46875, 69.29166666666667));
	add(entities.stellar1metal(68.9375, 69.29166666666667));
	add(entities.crate2A(67.34375, 69.75));
	add(entities.boxPassword(69.15625, 64.625));
	add(entities.boxPassword(68.15625, 64.54166666666667));

	add(entities.stableWallNoBordersNoCover(63, 64));
	add(entities.stableWallHalfSingle(67, 64));
	add(entities.stableWallHalfSingle(68, 64));
	add(entities.stableWallTopMiddleBottom(65.75, 64));
	add(entities.stableWallTopCorner2(69.75, 64));
	add(entities.stableWallTopSide(69.75, 67));
	add(entities.stableWallTopSide(69.75, 70));
	add(entities.stableWallTopSideShort(69.75, 71));
	add(entities.stableWallMiddleNoCollider(64, 70));

	add(entities.stableWallTopMiddleTop(64, 64));
	add(entities.stableWallTopSide(64, 67));
	add(entities.stableWallHalfLeft1(66, 64));
	add(entities.stableWallHalfRight2(69, 64));
	add(entities.crate3ATall(68.59375, 64.625));
	add(entities.stableWallTopMiddleSideRight(64, 68));
	add(entities.stableWallTopSideShortEndBottom(64, 69));
	add(entities.bedroll(64.625, 65.625));
	add(entities.brick(68.09375, 69.45833333333333));

	add(entities.cartWheel(67.3125, 64.16666666666667));
	add(entities.deadSpritebotHeadTall(69.03125, 66.75));
	add(entities.baseballbat1Tall(67.46875, 66.75));
	add(entities.board1Tall2(67.46875, 66.75));
	add(entities.board1Tall(67.46875, 66.75));
	add(entities.board1Tall3(67.46875, 66.75));
	add(entities.crowbarTall(67.46875, 66.75));
	add(entities.terminalBackCropped(69, 69.29166666666667));
	add(entities.terminalBackCropped2(67.46875, 69.29166666666667));
	add(entities.terminalFrontCropped2(69.25, 69.29166666666667));

	add(entities.terminal1downTall(67.3125, 69.75));
	add(entities.terminalFrontCropped(67.59375, 69.29166666666667));
	add(entities.neonStableH(65, 64));
	add(entities.crate1A(64.78125, 65.29166666666667));
	add(entities.crate1B(65.78125, 65));
	add(entities.crate1ATall2(64.90625, 65.29166666666667));
	add(entities.clock1(62.46875, 68));
	add(entities.barrel1red(62.53125, 69));
	add(entities.collider105x1(65.15625, 64.45833333333333));
	//add(entities.stableWallDoor(76, 64));


	//add(entities.stableWallDoorArc(77.5, 64));
	add(entities.stableWallTopMiddleSideLeft(74, 64));
	add(entities.stableWallMiddleNoCollider(74, 66));
	add(entities.stableWallTopSideShortEndTop(74, 70));
	add(entities.stableWallTopSideShort(74, 71));

	add(entities.stableWallTopSideShortEndBottom(74, 65));
	add(entities.stableWall(74, 64));
	add(entities.stableWall(75, 64));
	add(setFacingRight(entities.neonStableV(74, 65)));
	add(entities.neonStableV(74.25, 65));
	add(setFacingRight(entities.neonStableV(74, 71)));
	add(entities.neonStableV(74.25, 71));
	add(entities.stableWallLongNoCover(80, 64));
	add(entities.stableWallLongNoCover(83, 64));

	add(entities.stableGymWeight1(79.9375, 64.20833333333333));
	add(entities.stableGymWeight2Table(82.21875, 64.5));
	add(entities.stableGymWeight2Table(84.375, 64.5));
	add(entities.stableGymWeight2Weight(82.1875, 64.625));
	add(entities.stableGymWeight2Weight(84.34375, 64.625));


	add(entities.stableGymCarpet3(80, 68));
	add(entities.stableGymCarpet2(78.5, 70));

	add(entities.stableGymCarpet1(81.5, 70));
	add(entities.stableWallTopMiddleBottom(80, 64));
	add(entities.stableWall(79, 64));
	add(entities.posterSportTall(81.5, 64));
	add(entities.posterholder(81.5, 64));
	add(entities.neonStableH(84, 64));
	add(entities.stableWallNoCover(87, 64));
	add(entities.stableWallNoCover(86, 64));

	add(entities.stableGymWeight2Weight(86.46875, 64.625));
	add(entities.stableGymWeight2Table(86.5, 64.5));

	add(entities.stableWallTopCorner2(87.75, 64));
	add(entities.stableWallTopSide(87.75, 67));
	add(entities.stableWallTopSide(87.75, 70));
	add(entities.shelterSofaRight(10.21875, 73.5));
	add(entities.shelterSofaBack(10.34375, 75.54166666666667));
	add(entities.shelterSofaLeft(13.71875, 73.5));
	add(entities.table2metal(12.625, 73.75));

	add(entities.stableWallHalf(11, 76));
	add(entities.stableWallTopCorner3(10, 76));
	add(entities.stableWallTopSide(10, 74));
	add(entities.stableWallHalfLeft2(10, 76));
	add(entities.shelterSofaBack(14.75, 75.54166666666667));
	add(entities.shelterSofaRight(14.625, 73.5));
	add(entities.shelterSofaLeft(18.09375, 73.5));
	add(entities.shelterSofaRight(19, 73.5));

	add(entities.table2metal(17.03125, 73.75));
	add(entities.table2metal(21.40625, 73.75));
	add(entities.shelterSofaBack(19.125, 75.54166666666667));
	add(entities.stableWallHalf(14, 76));
	add(entities.stableWallHalf(17, 76));

	add(entities.stableWallHalf(20, 76));
	add(entities.stableWallTopSideBehind(15.96875, 79.959));
	add(entities.stableWallTopSideBehind(19.78125, 79.959));
	add(entities.shelterSofaBack(23.4375, 75.54166666666667));
	add(entities.shelterSofaLeft(22.4375, 73.5));
	add(entities.stableWallLong(28, 73));
	add(entities.kitchencabinet1(29.75, 73.29166666666667));
	add(entities.ovenRotated2(28.78125, 74.959));
	add(entities.ovenRotated2(28.78125, 75.79166666666667));
	add(entities.kitchenCornerRight(28.78125, 73.29166666666667));

	add(entities.kitchenCabinetRight(28.78125, 74.125));
	add(entities.ovenRotated2(28.78125, 76.625));
	add(entities.ovenRotated2(28.78125, 77.45833333333333));
	add(entities.kitchenCabinetRight(28.78125, 78.29166666666667));
	add(entities.kitchenCornerBackRight(28.78125, 79.125));
	add(entities.kitchenCabinetBack(29.75, 79.125));
	add(entities.stableWallTopSide(28, 72));
	add(entities.stableWallTopSide(28, 76));
	add(entities.stableWallTopSide(28, 79));
	add(entities.stableWallTopSideShortDouble(23.75, 78));

	add(entities.stableWallTopMiddleSideLeft(28, 73));
	add(entities.stableWallTopMiddleSideRight(23.75, 76));
	add(entities.stableWallHalfRight2(23, 76));
	add(entities.bowl2Tall(28.8125, 73.625));
	add(entities.microwaveTall(29.75, 73.70833333333333));
	add(entities.benchMetal(24.375, 77));
	add(entities.neonStableV(28.25, 76));
	add(entities.stableWallLong(31, 73));
	add(entities.kitchencabinet1(32.5625, 73.29166666666667));

	add(entities.kitchensink1(31.625, 73.29166666666667));
	add(entities.kitchensink1(30.6875, 73.29166666666667));
	add(entities.table1metal(34.03125, 78.54166666666667));
	add(entities.table1metal(34.90625, 78.54166666666667));
	add(entities.table1metal(35.78125, 78.54166666666667));
	add(entities.table2metal(31.25, 75.375));
	add(entities.table2metal(32.78125, 75.375));
	add(entities.kitchenCabinetBack(30.6875, 79.125));
	add(entities.kitchenCabinetBack(31.625, 79.125));
	add(entities.kitchenCabinetBack(32.5625, 79.125));

	add(entities.stableWallMiddleNoCollider(36.75, 77));
	add(entities.stableWallTopMiddleSideRight(33.75, 73));
	add(entities.stableWallTopSideShortEndBottom(33.75, 74));
	add(entities.stableWallMiddleNoCollider(33.75, 75));
	add(entities.stableWallTopSideShortEndBottom(36.75, 76));
	add(entities.stableWallTopSideShortEndTop(36.75, 75));
	add(entities.bowl1(33.125, 76.04166666666667));
	add(entities.bowl4(31.1875, 75.959));
	add(entities.knife(31.0625, 76.5));
	add(entities.plateBlue(31.90625, 76.20833333333333));
	add(entities.stableWallTopFixMedbay(33.75, 73));

	add(entities.bowl2(32.1875, 75.70833333333333));
	add(entities.radio1Tall(32.53125, 73.66666666666667));
	add(entities.neonStableV(37, 76));
	add(entities.plateBlueStack(32.65625, 76.29166666666667));
	add(entities.broomstanding(33.25, 73.25));
	add(entities.bucketwater(33.375, 73.79166666666667));


	add(entities.table2metal(44.96875, 78.04166666666667));
	add(entities.table2metal(44.96875, 74.5));
	add(entities.benchMetal(43.4375, 74.5));
	add(entities.benchMetal(43.4375, 78));
	add(entities.salad1(44.59375, 78.125));
	add(entities.bowl1(45.3125, 72.29166666666667));
	add(entities.plateBlue(45.40625, 75.16666666666667));
	add(entities.sparklecola1(45.5, 78.125));
	add(entities.drinkpink1(44.75, 74.58333333333333));

	add(entities.table2metal(52.96875, 78));
	add(entities.benchMetal(46.5625, 74.5));
	add(entities.benchMetal(46.5625, 78));
	add(entities.benchMetal(51.4375, 78));
	add(entities.benchMetal(51.4375, 74.5));
	add(entities.table2metal(52.96875, 74.5));
	add(entities.lemonade2(52.53125, 72.25));
	add(entities.croissant1(53.40625, 74.54166666666667));

	add(entities.stableWallMiddleNoCollider(61, 77));
	add(entities.stableWallTopSideShortEndTop(61, 75));
	add(entities.stableWallTopSideShortEndBottom(61, 76));
	add(setFacingRight(entities.neonStableV(61, 76)));
	add(entities.benchMetal(54.53125, 78));
	add(entities.benchMetal(54.53125, 74.45833333333333));
	add(entities.stableWallLong(67, 73));
	add(entities.workbenchStable(65.25, 74));
	add(entities.crate1A(69.25, 72.66666666666667));

	add(entities.crateCover3(69.25, 72.70833333333333));
	add(entities.crate3ASide(68.375, 72.79166666666667));
	add(entities.cardboardbox(64.875, 72.16666666666667));
	add(entities.mrebox(65.75, 72.625));
	add(entities.mreboxTall2(65.03125, 72.959));
	add(entities.stellar1metal(64.5625, 79.45833333333333));
	add(entities.stellar1metal(66.03125, 79.45833333333333));
	add(entities.stellar1metal(67.5, 79.45833333333333));
	add(entities.stellar1metal(68.96875, 79.45833333333333));
	add(entities.stableWallTopMiddleSideRight(69.75, 73));

	add(entities.stableWallTopSide(69.75, 76));
	add(entities.stableWallTopSide(69.75, 79));
	add(entities.stableWallLeft(64, 73));
	add(entities.stableWall(65, 73));
	add(entities.stableWall(66, 73));
	add(entities.stableWallMiddleBehind(64, 75));
	add(entities.stableWallTopMiddleSideLeft(64, 73));
	add(entities.stableWallTopSideShortEndBottom(64, 74));
	add(entities.stableWallTopFixMedbay(64, 73));
	add(entities.ammobox2(69.3125, 78.91666666666667));

	add(entities.bandagesShelfClean2(64.9375, 79.45833333333333));
	add(entities.ducttapeTall1(65.46875, 74));
	add(setFacingRight(entities.screwdriverPropTall(65.8125, 79.625)));
	add(entities.terminalBackCropped2(67.75, 79.45833333333333));
	add(entities.cardboardbox(63.3125, 79.625));
	add(entities.stableFurnitureCabinetMetal1(68.8125, 73.66666666666667));
	add(entities.stableFurnitureCabinetMetal2(67.09375, 73.66666666666667));
	add(entities.table1metalstableonly(65.03125, 75.875));
	add(entities.table1metalstableonly(65.90625, 75.875));
	add(entities.table1metalstableonly(66.75, 75.875));

	add(entities.table1metalstableonly(67.625, 75.875));
	add(entities.alarmclock(65.53125, 75.91666666666667));
	add(entities.clipboardLying3(65.3125, 75.875));
	add(entities.blowtorchTall2(66.21875, 76.33333333333333));
	add(entities.gunsmithRifleFlippedTall(67.71875, 76));
	add(setFacingRight(entities.screwdriverPropTall(66.84375, 76)));
	add(entities.tablefan2tall(66.4375, 76.04166666666667));
	add(entities.toolboxFull(69.3125, 74.33333333333333));
	add(setFacingRight(entities.neonStableV(69.75, 76)));

	add(entities.collider4x1(64, 79));
	add(entities.collider105x1(68, 79));


	add(entities.stableGymTreadmillBehindLeft(74.5625, 70.75));
	add(entities.stableGymTreadmillTopLeft(74.5625, 71.75));
	add(entities.stableGymTreadmillFloorLeft(74.5625, 70.25));
	add(entities.stableGymTreadmillAnimated1Left(75.34375, 70.625));

	add(entities.stableGymTreadmillAnimated2Right(86.03125, 70.625));
	add(entities.stableGymTreadmillBehindRight(85.21875, 70.75));
	add(entities.stableGymTreadmillTopRight(85.25, 71.75));
	add(entities.stableGymTreadmillFloorRight(85.25, 70.25));

	add(entities.stableGymTreadmillBehindLeft(74.5625, 73.79166666666667));
	add(entities.stableGymTreadmillTopLeft(74.5625, 74.79166666666667));
	add(entities.stableGymTreadmillFloorLeft(74.5625, 73.29166666666667));
	add(entities.stableGymTreadmillAnimated2Left(75.34375, 73.66666666666667));

	add(entities.stableGymTreadmillBehindRight(85.21875, 73.79166666666667));
	add(entities.stableGymTreadmillTopRight(85.25, 74.79166666666667));
	add(entities.stableGymTreadmillFloorRight(85.25, 73.29166666666667));
	add(entities.stableGymTreadmillAnimated2Right(86.03125, 73.66666666666667));
	/*
	function treadmill (x: number, y: number, right: boolean, fast: boolean) {
		if (right) {
			add(entities.stableGymTreadmillBehind(x, y + 0.5));
			add(entities.stableGymTreadmillTop(x, y + 1.5));
			add(entities.stableGymTreadmillFloor(x, y));

			if (fast) {
				add(entities.stableGymTreadmillAnimated1(x + 0.78125, y + 0.375));
			} else {
				add(entities.stableGymTreadmillAnimated2(x + 0.78125, y + 0.375));
			}
		} else {
			add(setFacingRight(entities.stableGymTreadmillBehind(x, y + 0.5)));
			add(setFacingRight(entities.stableGymTreadmillTop(x, y + 1.5)));
			add(setFacingRight(entities.stableGymTreadmillFloor(x, y)));

			if (fast) {
				add(setFacingRight(entities.stableGymTreadmillAnimated1(x - 0.78125, y + 0.375)));
			} else {
				add(setFacingRight(entities.stableGymTreadmillAnimated2(x - 0.78125, y + 0.375)));
			}
		}

	}

	add(entities.stableGymTreadmillTowel(74.21875, 71.75));
	treadmill(74.5625, 70.25, true, true);
	treadmill(87.4375, 70.25, false, false);
	treadmill(74.5625, 73.375, true, false);
	treadmill(87.4375, 73.375, false, true);
	*/

	add(entities.stableWallHalf(75, 76));
	add(entities.stableWallTopMiddleSideLeft(74, 76));
	add(entities.stableWallTopSideShortDouble(74, 78));

	add(entities.stableWallTopSide(74, 74));
	add(entities.stableWallHalfLeft2(74, 76));
	add(entities.benchMetal(73.625, 77));

	add(entities.stableGymCarpet3(81.5, 74));
	add(entities.stableGymCarpet3(78.5, 72));
	add(entities.stableGymCarpet1(78.5, 74));

	add(entities.stableGymCarpet2(81.5, 72));
	add(entities.stableWallHalf(84, 76));
	add(entities.stableWallHalf(81, 76));
	add(entities.stableWallHalf(78, 76));
	add(entities.stableWallTopSide(87.75, 73));
	add(entities.stableWallTopSideShort(87.75, 74));
	add(entities.stableWallTopCorner4(87.75, 76));
	add(entities.stableWallHalfRight2(87, 76));
	add(setFacingRight(entities.neonStableV(87.75, 74)));

	add(entities.stableWallHalfMedSingle(13, 85));
	add(entities.bedLeft(13.46875, 83.33333333333333));
	add(entities.medTumba(12.625, 82.91666666666667));
	add(entities.ivstand2(12.71875, 83.125));
	add(entities.stableLabShelf(12.375, 85.08333333333333));
	add(entities.bandagesShelfClean1(13.25, 85.16666666666667));
	add(entities.stableLabPotion1Yellow(12.59375, 85.16666666666667));
	add(entities.stableLabPotion2Red(12.53125, 81.08333333333333));
	add(entities.bandagesShelfClean1(12.4375, 81.375));
	add(entities.bandagesShelfClean1(13.0625, 81));

	add(entities.stableLabPotion2Red(13.65625, 85.08333333333333));
	add(entities.bandagesShelfClean2(12.90625, 85.45833333333333));
	add(entities.bandagesShelfClean2(13.59375, 85.45833333333333));
	add(entities.stableWallLongMedicalNoCover(12, 80));
	add(entities.posterHospitalxray1(13.15625, 80));
	add(entities.table1metalstableonly(12.3125, 80.41666666666667));
	add(entities.table1metalstableonly(13.3125, 80.41666666666667));
	add(entities.medkitShelf1(13.8125, 80.41666666666667));
	add(entities.stableWallTopMiddleSideLeft(12, 85));
	add(entities.stableWallTopSide(12, 83));

	add(entities.stableWallTopCorner1(12, 80));
	add(entities.stableWallHalfMedLeft2(12, 85));
	add(entities.neonStableV(12.25, 83));
	add(entities.clipboardLying3(12.53125, 86.625));
	add(entities.potionred(12.90625, 86.54166666666667));
	add(entities.table1metal(12.71875, 86.41666666666667));
	add(entities.syringeblue(12.78125, 86.83333333333333));
	add(entities.stableWallHalfMedSingle(21, 85));
	add(entities.locker1metal(15.40625, 85.375));
	add(entities.trashbin1(21.53125, 85.125));

	add(entities.stableWallLongMedicalNoCover(15, 80));
	add(entities.stableWallLongMedicalNoCover(18, 80));
	add(entities.posterHospitalxray2(14.90625, 80));
	add(entities.medicalCabinet(17.03125, 80.45833333333333));
	add(entities.medicalCabinet(18.90625, 80.45833333333333));
	add(entities.locker1metal(20.59375, 80.5));
	add(entities.locker2metal(21.21875, 80.5));
	add(entities.locker1metal(21.84375, 80.5));
	add(entities.stableWallHalfMedSingle(14, 85));
	add(entities.stableWallLongMedicalNoCover(21, 80));

	add(entities.stableWallMiddleMedicalNoCollider(20, 86));
	add(entities.stableWallMiddleMedicalNoCollider(15.75, 86));
	add(entities.stableWallMiddleMedicalNoCollider(20, 81));
	add(entities.stableWallMiddleMedicalNoCollider(15.75, 81));
	add(entities.stableWallTopMiddleTop(15.75, 80));
	add(entities.stableWallTopMiddleTop(20, 80));
	add(entities.stableWallMiddleMedicalNoCollider(15.75, 83.875));
	add(entities.stableWallMiddleMedicalNoCollider(20, 83.875));
	add(entities.stableWallTopMiddleSideRight(15.75, 85));
	add(entities.stableWallHalfMedLeft2(20, 85));

	add(entities.stableWallHalfMedRight1(15, 85));
	add(entities.stableWallTopMiddleSideLeft(20, 85));
	add(entities.stableWallTopFixMedbay(15.75, 85));
	add(entities.stableWallTopFixMedbay(20, 85));
	add(entities.stableWallTopFixMedbay(20, 86.959));
	add(entities.stableWallTopFixMedbay(15.75, 86.959));
	add(entities.stableWallTopFixMedbay(20, 81.959));
	add(entities.stableWallTopFixMedbay(15.75, 81.959));
	add(entities.neonStableV(16, 84.875));
	add(setFacingRight(entities.neonStableV(20, 84.875)));

	add(entities.table1metalstableonly(21.9375, 85.25));
	add(entities.locker2metal(14.78125, 85.375));
	add(entities.cabinetglass1(17.03125, 80.5));
	add(entities.cabinetglass1(18.90625, 80.5));
	add(entities.bedRight(22.5625, 83.29166666666667));
	add(entities.table3metal(23.375, 82.33333333333333));
	add(entities.ventFanOn(29.5, 84));
	add(entities.cctv1(28.25, 84));
	add(entities.table1metalstableonly(22.8125, 85.25));

	add(entities.terminal1downTall(23.25, 85.70833333333333));
	add(entities.stableWallHalf(29, 80));
	add(entities.stableWallLeftNoCover(28, 84));
	add(entities.stableWallNoCover(29, 84));
	add(entities.stableWallTopMiddleSideLeft(28, 80));
	add(entities.stableWallTopSide(28, 83));
	add(entities.stableWallTopMiddleSideRight(23.75, 80));
	add(entities.stableWallTopSide(23.75, 83));
	add(entities.stableWallTopMiddleSideRight(23.75, 85));
	add(entities.stableWallTopSideShortDouble(23.75, 87));

	add(entities.stableWallHalfLeft2(28, 80));
	add(setFacingRight(entities.neonStableV(23.75, 83)));
	add(entities.neonStableV(24, 83));
	add(entities.posterholderSafe(22.9375, 80));
	add(entities.intercom(29.5, 84));
	add(entities.stableWallHalfMedRight2(23, 85));
	add(entities.stableWallHalfMedSingle(22, 85));
	add(entities.medTumba2(23.375, 87.959));
	add(entities.posterHangTall(22.9375, 80));
	add(entities.plateBlueTall(23.0625, 82.375));

	add(entities.stableWallNoCover(36, 84));
	add(entities.stableWallLongNoCover(31, 84));
	add(entities.stableWallNoCover(35, 84));
	add(entities.posterholder(32.5, 84));
	add(entities.posterTwilightTall(32.5, 84));
	add(entities.benchMetal2(32.5, 84));
	add(entities.ventFanOff(35.5, 84));
	add(entities.cctv2(36.34375, 84));
	add(entities.stableWallHalf(32, 80));
	add(entities.stableWallHalfSingle(35, 80));

	add(entities.stableInWallConcreteNoCover(30, 84));
	add(entities.stableInWallConcreteNoCover(34, 84));
	add(entities.stableWallTopSideShortDouble(36.75, 82));
	add(entities.stableWallTopCorner4(36.75, 84));
	add(entities.stableWallTopCorner2(36.75, 80));
	add(entities.stableWallTopSideBehind(36.75, 80.66666666666667));
	add(entities.stableWallHalfRight2(36, 80));
	add(entities.neonStableV(37, 82));
	add(setFacingRight(entities.neonStableV(44.15625, 83)));

	add(entities.stablePillarBase(53, 82));
	add(entities.stablePillarBase(45, 82));
	add(entities.stablePillarBase(53, 67));
	add(entities.stablePillarBase(45, 67));
	add(entities.stablePillar(53, 83.5));
	add(entities.stablePillar(45, 83.5));
	add(entities.stablePillar(53, 68.5));
	add(entities.stablePillar(45, 68.5));

	add(entities.neonStableV(45.84375, 83));
	add(setFacingRight(entities.neonStableV(52.15625, 83)));
	add(entities.neonStableV(53.84375, 83));
	add(entities.cctv1(61.25, 84));
	add(entities.stableWallLeftNoCover(61, 84));
	add(entities.stableWallTopSide(61, 83));
	add(entities.stableWallTopCorner1(61, 80));
	add(entities.stableWallTopSideBehind(61, 81.29166666666667));
	add(setFacingRight(entities.neonStableV(61, 82)));

	add(entities.stableWallHalfLeft2(61, 80));
	add(entities.stableWallLongNoCover(64, 84));
	add(entities.stableWallNoCover(62, 84));
	add(entities.stableWallNoCover(68, 84));
	add(entities.stableWallNoCover(69, 84));
	add(entities.posterholder(65.5, 84));
	add(entities.posterPeaceTall(65.5, 84));
	add(entities.benchMetal2(65.5, 84.08333333333333));
	add(entities.ventFanOff(62.5, 84));
	add(entities.ventFanOn(68.5, 84));

	add(entities.cctv2(69.34375, 84.04166666666667));
	add(entities.stableInWallConcreteNoCover(63, 84));
	add(entities.stableInWallConcreteNoCover(67, 84));
	add(entities.stableWallHalf(65, 80));
	add(entities.stableWallHalfSingle(68, 80));
	add(entities.stableWallTopCorner4(69.75, 84));
	add(entities.stableWallTopMiddleSideRight(69.75, 80));
	add(entities.stableWallTopSide(69.75, 83));
	add(entities.bandagesShelfClean2(67.53125, 80.16666666666667));
	add(entities.ducttapeTall1(66.25, 80.20833333333333));

	add(entities.stableWallHalfRight2(69, 80));
	add(entities.stableWallHalf(62, 80));
	add(entities.intercom(68.5, 84));
	add(entities.toilet1(77.15625, 80.04166666666667));
	add(entities.toilet1(81.125, 80.04166666666667));
	add(entities.toilet1(84.9375, 80.04166666666667));
	add(entities.stableJailBarsWall(74.125, 83));
	add(entities.stableJailBarsDoor(76.625, 83));
	add(entities.stableWallLongSecurityNoCover(77, 80));
	add(entities.stableSecurityBedSide1(75.40625, 80));
	add(entities.stableSecurityBedSide2(75.40625, 80));
	add(entities.stableWallLongSecurityNoCover(74, 80));
	add(entities.stableSecurityBed(75.40625, 80));

	add(entities.stableWallTopSide(74, 87));
	add(entities.stableWallTopSide(74, 84));
	add(entities.stableWallTopMiddleSideLeft(74, 80));
	add(entities.stableWallTopSideShort(74, 81));
	add(entities.stableWallTopMiddleTop(77.875, 80));
	add(entities.stableWallMiddleSecurityNoCollider(77.875, 83));
	add(entities.stableWallTopSideShortEndBottom(77.875, 82));
	add(entities.stableWallTopSideShort(77.875, 81));
	add(setFacingRight(entities.neonStableV(74, 83)));
	add(entities.neonStableV(74.25, 86));

	add(entities.stableJailBarsWall(78.125, 83));
	add(entities.stableJailBarsDoor(80.625, 83));
	add(entities.stableJailBarsDoor(84.625, 83));
	add(entities.stableJailBarsWall(82.125, 83));
	add(entities.stableSecurityBed(79.25, 80));
	add(entities.stableSecurityBedSide1(79.28125, 80));
	add(entities.stableSecurityBedSide2(79.21875, 80));
	add(entities.jailBed(83.28125, 80));
	add(entities.jailBedSide1(83.3125, 80));
	add(entities.jailBedSide2(83.25, 80));

	add(entities.stableWallLongSecurityNoCover(79.96875, 80));
	add(entities.stableWallLongSecurityNoCover(82.96875, 80));
	add(entities.stableWallTopSide(85.75, 87));
	add(entities.stableWallTopSide(85.75, 84));
	add(entities.stableWallTopCorner2(85.75, 80));
	add(entities.stableWallTopSideShort(85.75, 81));
	add(entities.stableWallTopMiddleTop(81.875, 80));
	add(entities.stableWallMiddleSecurityNoCollider(81.875, 83));
	add(entities.stableWallTopSideShortEndBottom(81.875, 82));
	add(entities.stableWallTopSideShort(81.875, 81));

	add(setFacingRight(entities.neonStableV(85.75, 86)));
	add(entities.stableWallHalfMedSingle(13, 90));
	add(entities.hospitalbedRight(13.5625, 92.16666666666666));
	add(entities.hospitalbedRight(13.5625, 94.16666666666666));
	add(entities.medTable(13.1875, 90.66666666666666));
	add(entities.medShirma(13.46875, 92.125));
	add(entities.bedLeft(13.46875, 88.29166666666666));
	add(entities.stableWallTopSide(12, 93));
	add(entities.stableWallTopMiddleSideLeft(12, 90));
	add(entities.stableWallTopSide(12, 88));

	add(entities.stableWallHalfMedLeft2(12, 90));
	add(entities.neonStableV(12.25, 88));
	add(entities.neonStableV(12.25, 94));
	add(entities.stableWallHalfMedSingle(21, 90));
	add(entities.table1metalstableonly(21.15625, 95.20833333333334));
	add(entities.ivstand1(20.4375, 95.16666666666666));
	add(entities.locker2metal(20.53125, 90.41666666666666));
	add(entities.hospitalbedRight(17.28125, 94.16666666666666));
	add(entities.ivstand2(16.5, 95.58333333333334));
	add(entities.clipboardHanging(14.28125, 92.29166666666666));

	add(entities.clipboardHanging(17.90625, 94.25));
	add(entities.clipboardHanging(14.28125, 94.25));
	add(entities.cctvMoving(15.375, 90));
	add(entities.clipboardHanging(21.90625, 90.25));
	add(entities.ivstand1(20.84375, 95.45833333333334));
	add(entities.medTumba(14.59375, 90.58333333333334));
	add(entities.stableWallHalfMedSingle(14, 90));
	add(entities.stableWallMiddleMedicalNoCollider(20, 91));
	add(entities.stableWallTopCorner3(20, 95));
	add(entities.stableWallTopMiddleSideLeft(20, 90));

	add(entities.stableWallHalfMedLeft2(20, 90));
	add(entities.stableWallHalfMedLeft2(20, 95));
	add(entities.stableWallHalfMedRight2(15, 90));
	add(entities.stableWallTopCorner4(15.75, 90));
	add(entities.stableWallTopFixMedbay(20, 95));
	add(entities.stableWallTopFixMedbay(15.75, 90));
	add(entities.stableWallTopFixMedbay(20, 90));
	add(entities.stableWallTopFixMedbay(20, 91.95833333333334));
	add(entities.stableWallHalfMedSingle(21, 95));
	add(entities.bedRight(22.53125, 93.29166666666666));

	add(entities.ivstand1(23.40625, 92.16666666666666));
	add(entities.ivstand2(23, 91.79166666666666));
	//add(entities.stableWallDoorMedical(29, 89));
	add(entities.table1metalstableonly(22.90625, 95.20833333333334));
	add(entities.hospitalbedLeft(22.5625, 90.125));
	add(entities.stableWallMedical(25, 89));
	add(entities.stableWallMedical(24, 89));
	add(entities.retrochairleftA(26.3125, 89.29166666666666));
	add(entities.cabinetoffice1tall(25.03125, 89.04166666666666));
	add(entities.cabinetoffice1tall(24.40625, 89.04166666666666));

	add(entities.posterWoodenboardTallSecurity(26.03125, 89.04166666666666));
	add(entities.tablefan2tall(27.28125, 89.25));
	add(entities.terminal1leftTall(27.15625, 89.29166666666666));
	add(entities.flowerpot1(27.59375, 89.708));
	add(entities.bedRight(22.5625, 88.29166666666666));
	add(entities.stableSofaL4(29.8125, 93.125));
	add(entities.cctv2(24.34375, 89));
	add(entities.stableWallHalfMedSingle(22, 90));
	add(entities.stableWallLongMedical(26, 89));

	add(entities.stableWallTopMiddleSideLeft(23.75, 89));
	add(entities.stableWallTopMiddleSideRight(23.75, 90));
	add(entities.stableWallTopSide(23.75, 93));
	add(entities.stableWallTopCorner4(23.75, 95));
	add(entities.stableWallHalfMedRight2(23, 90));
	add(entities.stableWallHalfMedRight2(23, 95));
	add(setFacingRight(entities.neonStableV(23.75, 88)));
	add(setFacingRight(entities.neonStableV(23.75, 93)));
	add(entities.neonStableV(24, 93));
	add(entities.neonStableH(27, 89));

	add(entities.intercom(28.5, 89));
	add(entities.stableWallHalfMedSingle(22, 95));
	add(entities.table1metalstableonly(22.03125, 95.20833333333334));
	add(entities.flowerpot1tall3(23.3125, 88));
	add(entities.stableStandMedbay2(25.6875, 93.08333333333334));
	add(entities.stableStandMedbay3(27.5625, 89.25));
	add(entities.stableStandMedbay1(24, 93.08333333333334));
	//add(entities.stableWallDoorArc(30.5, 89));

	add(entities.table1metal(32.75, 94.95833333333334));
	add(entities.table1metal(31, 94.95833333333334));
	add(entities.table1metal(31.875, 94.95833333333334));
	add(entities.table1metal(32.75, 93.95833333333334));
	add(entities.stableWallLong(35, 89));
	add(entities.posterHospitalxray1(33.4375, 89));
	add(entities.table1metalstableonly(32.5, 89.45833333333334));
	add(entities.table1metalstableonly(33.375, 89.45833333333334));

	add(entities.cctv2(37.34375, 89));
	add(entities.stableSofaL3(33.84375, 93.29166666666666));
	add(entities.stableWallLongMedical(32, 89));
	add(entities.stableWallTopMiddleTop(35, 89));
	add(entities.stableWallTopSide(35, 92));
	add(entities.stableWallTopSide(35, 95));
	add(entities.stableWallTopShortEndRight(37, 89));
	add(entities.stableRailingBackMiddle(35.84375, 95));
	add(entities.stableRailingBackMiddle(36.84375, 95));
	add(entities.stableRailingLeft(35, 95));

	add(entities.stableRailingMiddleLeftFix(37.84375, 95));
	add(entities.stableRailingVertical(37.65625, 89.04166666666666));
	add(setFacingRight(entities.neonStableV(35, 93)));
	add(entities.neonStableV(35.25, 91));
	add(entities.stableRailingVerticalLeft(37.84375, 93.16666666666666));
	add(entities.table1metal(35.8125, 90));
	add(entities.stableFurnitureCabinetMetalRight(35.65625, 94.70833333333334));
	add(entities.terminal1right(35.84375, 90.084));

	add(entities.metalshelf1(41.25, 95.04166666666666));
	add(entities.stableWindowLeft(41, 91));
	add(entities.stableWindow2(42, 91));
	add(entities.stableWindow2(43, 91));
	add(entities.stableWindowRight(44, 91));
	add(entities.stableWallLong(45, 91));
	add(entities.sparkleCola1Tall2(41.375, 95.20833333333334));
	add(setFacingRight(entities.stableStairsL(39.5, 91)));
	add(entities.stableWallTopCorner1(41, 91));

	add(entities.stableWallTopSideShortDouble(41, 93));
	add(entities.neonStableH(43, 91));
	add(entities.plateBlueTall(41.46875, 92.625));
	add(entities.table1metal(41.71875, 92.45833333333334));
	add(entities.table1metal(41.71875, 93.45833333333334));
	add(entities.lemonade2Tall2(41.375, 95.20833333333334));
	add(entities.evergrain1Tall2(41.34375, 95.16666666666666));
	add(entities.drapis1Tall2(41.34375, 95.20833333333334));
	add(entities.stableSchoolSit(42.96875, 93));

	add(entities.stableWallTopMiddleTop(52, 91));
	add(entities.npcOvermareTable(46.53125, 92.91666666666667));
	add(entities.npcOvermareChair(46.34375, 92.5));
	add(entities.locker1metalside(51.65625, 92.542));
	add(entities.locker1metalside(51.65625, 91.67));

	add(entities.stellar1metal(53.03125, 91.66666666666666));
	add(entities.stableWindowLeft(48, 91));
	add(entities.stableWindow2(50, 91));
	add(entities.stableWindowRight(51, 91));
	add(entities.stableWallLong(52, 91));
	add(entities.mane6shelf(53.46875, 91.04166666666666));
	add(entities.stableWallMiddleNoCollider(52, 93));
	add(entities.stableWallTopSideShortEndBottom(52, 92));
	add(entities.stableWallTopSideShortEndTop(52, 95));
	add(entities.neonStableH(49, 91));

	add(entities.table1metal(52.71875, 95.125));
	add(entities.terminal1right(52.6875, 95.16666666666666));
	add(entities.stableWindow1(49, 91));
	add(entities.medkitShelf1(52.6875, 91.66666666666666));
	add(entities.bandagesShelfClean1(53.59375, 91.83333333333334));
	add(entities.bandagesShelfClean1(53.3125, 91.66666666666666));
	add(entities.stellar1metal(54.5, 91.66666666666666));
	add(entities.posterHardworkTall(55.875, 91.04166666666666));
	add(entities.posterholderwork(55.875, 91.04166666666666));
	add(entities.stableWall(55, 91));

	add(entities.stableWall(56, 91));
	add(entities.bedDown(56.15625, 94.375));
	add(entities.cctv1(60.25, 89));
	add(entities.medkitWall1(61.46875, 89));
	add(entities.stableStairsL(58.5, 91));
	add(entities.stableWallTopSideShortDouble(56.75, 93));
	add(entities.stableWallTopCorner2(56.75, 91));
	add(entities.stableWall(61, 89));
	add(entities.stableWallLeft(60, 89));
	add(entities.stableWallTopShortEndLeft(60, 89));

	add(entities.stableRailingBackMiddle(60.3125, 95));
	add(entities.stableRailingBackMiddle(61.3125, 95));
	add(entities.stableRailingVerticalRight(60, 93.16666666666666));
	add(entities.stableRailingVertical(60.0625, 89));
	add(entities.stableFurnitureDresserFront1(56.0625, 91.20833333333334));
	add(entities.erTech3(62.34375, 92.5));
	add(entities.erTech3(62.34375, 94.625));
	add(entities.terminalFrontCropped(54.71875, 91.66666666666666));
	add(entities.shelterBooks2(54.40625, 91.66666666666666));
	add(entities.shelterBooks2(54.53125, 91.66666666666666));

	add(entities.flowerpot1tall(54.84375, 91.875));
	//add(entities.stableWallDoorSecurity(66, 89));
	//add(entities.stableWallDoorArc(67.5, 89));
	add(entities.benchMetal2(64.125, 89.08333333333334));
	add(entities.benchMetal(63.375, 89.625));
	add(entities.posterPinkieTall(69.96875, 89));
	add(entities.posterholder(69.96875, 89));
	add(entities.retrochairleftA(65.28125, 94.04166666666666));
	add(entities.tablefan2tall(65.5625, 93.70833333333334));
	add(entities.clipboardLying(65.28125, 93.95833333333334));

	add(entities.radio1Tall(64.03125, 93.5));
	add(entities.table1metalstableonly(64.46875, 91.04166666666666));
	add(entities.posterWoodenboardTallSecurity(64.90625, 89.04166666666666));

	add(entities.stableWallLongSecurity(63, 89));
	add(entities.stableWallLongSecurity(69, 89));
	add(entities.stableWallTopMiddleTop(62.75, 89));
	add(entities.stableWallTopSide(62.75, 92));
	add(entities.stableWallTopSide(62.75, 95));

	add(entities.cctv2(63.34375, 89));
	add(entities.stableWallTopSideBehind(62.75, 91.20833333333334));
	add(entities.stableWall(62, 89));
	add(entities.stableRailingRight(62, 95));
	add(entities.neonStableH(65, 89));
	add(entities.neonStableV(63, 93));
	add(setFacingRight(entities.neonStableV(62.75, 91)));
	add(entities.stableStandSecurity1(62.5625, 93.45833333333334));
	add(entities.stableStandSecurity2(66.5625, 93.45833333333334));

	add(entities.terminal1left(66.59375, 93.70833333333334));
	add(entities.flowerpot1tall2(64.90625, 91.04166666666666));
	//add(entities.stableWallDoorArc(77.5, 89));
	add(entities.stableWallLongSecurity(72, 89));
	//add(entities.stableWallDoorSecurity(76, 89));
	add(entities.benchMetal(70.5, 89.25));
	add(entities.benchMetal(70.5, 91.625));
	add(entities.benchMetal2(73, 92.375));
	add(entities.benchMetal2(73, 94.04166666666666));

	add(entities.stableProjScreen(73.15625, 89.5));
	add(entities.stableProjStand(72.125, 91.33333333333334));
	add(entities.stableProjMic(72.15625, 91.33333333333334));
	add(entities.stableProj(73.34375, 90.16666666666666));
	add(entities.table1metal(73.34375, 90.16666666666666));
	add(entities.benchMetal(77.96875, 90.66666666666666));
	add(entities.benchMetal(77.96875, 92.58333333333334));
	add(entities.stableWallTopSideBehind(74, 88.58333333333334));
	add(entities.stableWallMiddleSecurityNoCollider(74, 88.95833333333334));
	add(entities.stableWallTopMiddleTop(70.875, 89));

	add(entities.stableWallTopSide(70.875, 92));
	add(entities.stableWallMiddleSecurityNoCollider(70.875, 95));
	add(entities.stableWallTopSideShortEndBottom(70.875, 94));
	add(entities.stableWallTopSideShort(70.875, 93));
	add(entities.stableWallTopMiddleBottom(74, 89));
	add(entities.stableWallSecurity(75, 89));
	add(entities.neonStableH(75, 89));
	add(entities.neonStableV(71.125, 93));
	add(setFacingRight(entities.neonStableV(70.875, 93)));
	add(entities.intercom(75.5, 89.04166666666666));

	add(entities.stableWallSecurity(84, 89));
	add(entities.stableWallLongSecurity(81, 89));
	add(entities.stableWallSecurity(85, 89));
	add(entities.benchMetal2(81.84375, 88.16666666666666));
	add(entities.benchMetal2(84.46875, 88.16666666666666));
	add(entities.locker1metalside(80.5625, 89.625));
	add(entities.locker1metalside(80.5625, 90.5));
	add(entities.locker1metalside(80.5625, 91.375));
	add(entities.locker1metalside(80.5625, 92.20833333333334));
	add(entities.locker1metalside(80.5625, 93.08333333333334));

	add(entities.locker1metalside(79.65625, 90.5));
	add(entities.locker1metalside(79.65625, 91.375));
	add(entities.locker1metalside(79.65625, 92.20833333333334));
	add(entities.locker1metalside(79.65625, 93.08333333333334));
	add(entities.locker1metalside(79.65625, 93.95833333333334));
	add(entities.benchMetal(81.90625, 90.66666666666666));
	add(entities.locker1metalside(80.5625, 93.95833333333334));
	add(entities.locker1metalside(80.5625, 94.70833333333334));
	add(entities.locker1metalside(79.65625, 89.625));

	add(entities.benchMetal(81.90625, 92.58333333333334));
	add(entities.table1metal(83.1875, 89.04166666666666));
	add(entities.stableSchoolSit(84.53125, 89.292));
	//add(entities.stableWallDoorSecurity(82, 95));
	add(entities.cctv2(80.34375, 95));
	add(entities.stableSecurityMonitor(83.4375, 89));
	add(entities.stableSecurityMonitorShadow(83.4375, 89));
	add(entities.stableSecurityMonitorScan(83.4375, 89));
	add(entities.stableWallTopMiddleSideRight(85.75, 95));

	add(entities.stableWallTopMiddleSideRight(85.75, 89));
	add(entities.stableWallTopSide(85.75, 92));
	add(entities.stableWallTopSideShort(85.75, 93));
	add(entities.stableWallSecurity(81, 95));
	add(entities.stableWallTopSide(80, 94));
	add(entities.stableWallSecurityLeft(80, 95));
	add(entities.stableWallSecurity(85, 95));
	add(entities.stableWallTopMiddleTop(80, 89));
	add(entities.stableWallMiddleSecurityBehind(80, 95));
	add(entities.stableWallSecurity(79, 89));

	add(entities.stableWallSecurity(80, 89));
	add(entities.stableWallTopSideShortDouble(80, 91));
	add(entities.neonStableV(80.25, 94));
	add(entities.neonStableV(80.25, 90));
	add(entities.locker1metalside(79.65625, 94.70833333333334));
	add(entities.muffin1tall(80.53125, 90.70833333333334));
	add(entities.table3metal(85.375, 91.41666666666666));
	add(entities.table3metal(85.375, 92.125));
	add(entities.pistol10mm(85.375, 91.5));
	add(entities.pistol10mm(85.375, 91.91666666666666));

	add(entities.pistol10mm(85.375, 92.375));
	add(entities.stableWallHalfMed(13, 98));
	add(entities.hospitalbedRight(13.5625, 96.125));
	add(entities.stableWallTopSide(12, 96));
	add(entities.stableWallHalfMedLeft2(12, 98));
	add(entities.stableWallTopSideShort(12, 97));
	add(entities.stableWallHalfMed(19, 98));
	add(entities.stableWallHalfMed(16, 98));

	add(entities.hospitalbedRight(17.3125, 96.125));
	add(entities.clipboardHanging(18, 96.20833333333334));
	add(entities.clipboardHanging(14.28125, 96.20833333333334));
	add(entities.stableWallHalfMed(28, 98));
	add(entities.stableWallHalfMed(25, 98));
	add(entities.stableWallHalfMed(22, 98));
	add(entities.stableSofaL2(29.8125, 97.875));
	add(entities.stableSofaL1(29.75, 97.33333333333334));
	add(entities.stableWallHalfMed(31, 98));
	add(entities.stableWallHalf(36, 101));

	add(entities.stableWallTopMiddleSideRight(35, 98));
	add(entities.stableWallTopSideShort(35, 96));
	add(entities.stableWallHalfMedRight1(34, 98));
	add(entities.stableWallHalfLeft2(35, 101));
	add(entities.stableWallTopSideShortDouble(35, 100));
	add(entities.neonStableV(35.25, 99));
	add(entities.stableWallHalf(39, 101));
	add(entities.stableWallHalf(42, 101));
	add(entities.stableWallHalf(45, 101));
	//add(entities.stableWallDoor(45, 97));

	add(entities.benchMetal2(42.9375, 97));
	add(entities.stableWindowRight(44, 97));
	add(entities.stableWallTop(42, 97));
	add(entities.stableWallTop(45, 97));
	add(setFacingRight(entities.stableStairs(38.4375, 97.125)));
	add(entities.stableWallTopSide(41, 96));
	add(entities.stableWallTopCorner3(41, 97));
	add(entities.stableWallMiddleBehind(41, 97));
	add(entities.neonStableH(43, 97));
	add(entities.stableRailingOvermareLeft(39.0625, 97));

	add(entities.stableWindow1(42, 97));
	add(entities.stableWindow1(43, 97));
	add(entities.stableWindowLeftLeft(41, 97));
	add(entities.stableWallHalf(48, 101));
	add(entities.stableWallHalf(51, 101));
	add(entities.benchMetal2(49.9375, 97));
	//add(entities.stableWallDoorArc(46.5, 97));
	add(entities.stableWallLong(52, 97));
	add(entities.stableWindowRight(51, 97));
	add(entities.stableWindow2(49, 97));

	add(entities.stableWindowLeft(48, 97));
	add(entities.trashbin1(52.71875, 96.459));
	add(entities.stableWallTop(48, 97));
	add(entities.stableWallTop(51, 97));
	add(entities.stableWallTop(53, 97));
	add(entities.stableWallTopMiddleBottom(52, 97));
	add(entities.stableWallMiddleBehind(52, 97));
	add(entities.neonStableH(49, 97));
	add(entities.stableWindow1(50, 97));
	add(entities.stableWallHalf(57, 101));

	add(entities.stableWallHalfSingle(61, 101));
	add(entities.stableWallHalfSingle(60, 101));
	add(entities.stableWall(56, 97));
	add(entities.stableWall(55, 97));
	add(entities.stableWallHalf(54, 101));
	add(entities.stabletec(54.5, 97));
	add(entities.cctv1(56.21875, 97));
	add(entities.stableStairs(59.5625, 97.125));
	add(entities.stableWallTopSide(56.75, 96));
	add(entities.stableWallTopCorner4(56.75, 97));

	add(entities.stableWallMiddleBehind(56.75, 97));
	add(entities.stableRailingOvermareRight(56.59375, 97));
	add(entities.table3metal(55.1875, 96.08333333333334));
	add(entities.alarmclock(55, 96.875));
	add(entities.locker1metalBack(63.4375, 97.79166666666666));
	add(entities.locker1metalBack(64.6875, 97.79166666666666));
	add(entities.locker1metalBack(64.0625, 97.79166666666666));
	add(entities.stableWallHalfSecurity(67, 98));
	add(entities.stableWallHalfSecurity(64, 98));

	add(entities.metalshelf1(63, 97.66666666666666));
	add(entities.stableWallTopMiddleSideLeft(62.75, 98));
	add(entities.stableWallTopSideShort(62.75, 96));
	add(entities.stableWallTopSideShortDouble(62.75, 100));
	add(entities.stableWallHalfRight2(62, 101));
	add(entities.stableWallHalfSecurityLeft1(63, 98));
	add(setFacingRight(entities.neonStableV(62.75, 99)));
	add(entities.stableStandSecurity3(66.5625, 97.25));
	add(entities.collider105x1(65.03125, 97.25));
	add(entities.stableWallHalfSecurity(76, 98));

	add(entities.stableWallHalfSecurity(73, 98));
	add(entities.stableWallHalfSecurity(70, 98));
	add(entities.stableWallHalfSecurity(82, 98));
	add(entities.stableWallHalfSecurity(79, 98));
	add(entities.stableWallTopCorner4(85.75, 98));
	add(entities.stableWallTopSideShort(85.75, 96));
	add(entities.stableWallHalfSecurityRight2(85, 98));

	add(entities.collider1x1(18.4375, 600.5));
	add(entities.collider1x1(62, 68));

	add(entities.stableWallLongNoCover(32, 13));
	add(entities.toysPosters(33, 13));
	add(entities.toysAlphabet(35, 13));
	add(entities.toysEaselCollider(32.5625, 13.083333333333334));
	add(entities.toysEasel(32.75, 13.208333333333334));
	add(entities.toysPalette(33.34375, 13.291666666666666));

	add(entities.toysBear(34.96875, 13.333333333333334));
	add(entities.table3metal(35.84375, 13.666666666666666));
	add(entities.table3metal(36.5, 13.666666666666666));
	add(entities.retrotvsquare(36.1875, 13.875));
	add(entities.tvShow(36.1875, 13.875));
	add(entities.tvScan(36.1875, 13.875));
	add(entities.toysCabinet2(38.4375, 13.5));
	add(entities.toysDuck(39.59375, 13.791666666666666));
	add(entities.toysDuckLine(39.125, 13.333333333333334));
	add(entities.toysXylophone(37.1875, 13.375));

	add(entities.stableWallTopCorner1(32, 13));
	add(entities.stableWallLongNoCover(35, 13));
	add(entities.stableWallNoCover(38, 13));
	add(entities.stableWallNoBordersNoCover(39, 13));
	add(entities.toysCabinet1(38.4375, 13.5));
	add(entities.stableSchoolCarpet(36.25, 15));
	add(entities.toysCubes(37.15625, 15.833333333333334));
	add(entities.retrochairleftA(43.78125, 12.333333333333332));
	add(entities.flowerpot1tall2(43.375, 13.875));
	add(entities.stableStandSchool(43, 13.875));

	add(entities.stableWallLongNoCover(45, 11));
	add(entities.stableSchoolBoard(47.5, 11));
	add(entities.stableWallTopCorner2(40, 13));
	add(entities.stableWallTopCorner1(42.75, 11));
	add(entities.stableWallTopSide(42.75, 13));
	add(entities.stableWallNoCover(44, 11));
	add(entities.stableWallNoCover(43, 11));
	add(entities.terminal1diag1(44.71875, 13.9592));
	add(entities.neonStableV(43, 13));

	add(entities.stableWallLongNoCover(40, 15));
	add(entities.stableWallTopMiddleSideLeft(40, 15));
	add(entities.stableWallTopMiddleSideRight(42.75, 15));
	add(entities.stableFurnitureCabinetMetal1(41.5, 15.875));
	add(entities.ventFanOn(44.5, 11));
	add(entities.posterholderwork(46.0625, 11));
	add(entities.posterHardworkTall(46.0625, 11));
	add(entities.stableWallLongNoCover(48, 11));
	add(entities.stableProjStand(50.25, 13.541666666666666));
	add(entities.stableProjMic(49.625, 13.541666666666666));

	add(entities.stableWallLongNoCover(51, 11));
	add(entities.stableWallTopCorner2(55, 11));
	add(entities.stableWallTopSide(55, 14));
	add(entities.stableWallNoCover(54, 11));
	add(setFacingRight(entities.neonStableV(55, 13)));
	add(entities.stableWallLongNoCover(55, 15));
	add(entities.stableWallTopMiddleSideLeft(55, 15));
	add(entities.stellar1metal(53.875, 11.75));
	add(entities.ventFanOn(53.5, 11));
	add(entities.ducttapeTall1(54.1875, 11.75));

	add(entities.board1Tall2(53.625, 11.791666666666666));
	add(entities.board1Tall3(53.5, 11.75));
	add(entities.medkitShelf1(54.21875, 11.75));
	add(entities.shelterFlagTall(51.28125, 11));
	add(entities.stableWallLongNoCover(58, 13));
	add(entities.stableWallLongNoCover(61, 13));
	add(entities.stableWallTopCorner1(57.75, 13));

	add(entities.stableWallTopCorner4(57.75, 15));
	add(entities.stableWallTopMiddleSideRight(57.75, 15));
	add(entities.stableFurnitureCabinetMetal2(56.46875, 15.875));
	add(entities.stableWallTopCorner2(65.75, 13));
	add(entities.stableWallNoCover(64, 13));
	add(entities.stableWallNoCover(65, 13));
	add(entities.stableSchoolSit(64.09375, 15.333333333333334));
	add(entities.table3metal(65.28125, 15.458333333333334));
	add(entities.terminal1leftTall(64.90625, 15.625));
	add(entities.stableWallTopSide(32, 19));

	add(entities.stableWindowLeft(33, 22));
	add(entities.stableWallTopMiddleSideLeft(32, 22));
	add(entities.neonStableV(32.25, 19));
	add(entities.stableWindowRight(37, 22));
	add(entities.stableWindow2(35, 22));
	add(entities.stableWindow1(34, 22));
	add(entities.stableWindow1(36, 22));
	add(entities.table1metal(32.90625, 20.666666666666668));
	add(entities.stableWall(32, 22));
	add(entities.table1metal(33.875, 20.666666666666668));

	add(entities.orange(33, 21.25));
	add(entities.toysBlocks(35.03125, 17.333333333333332));
	add(entities.toysDrumsticks(33.53125, 17.375));
	add(entities.toysDrum(33.09375, 17.166666666666668));
	add(entities.stableWallTopSideShortDouble(32, 23));
	add(entities.stableWallTopSideShort(32, 20));
	add(entities.stableWallTopSide(32, 16));

	add(entities.neonStableV(32.25, 23));
	add(entities.table3metal(45.65625, 18.416666666666668));
	add(entities.table3metal(45.71875, 20.875));
	add(entities.stableSchoolSit(45.625, 19.208333333333332));
	add(entities.stableSchoolSit(45.6875, 21.666666666666668));
	add(entities.stableWall(42, 22));
	add(entities.stableWallTopSide(42.75, 21));
	add(entities.stableWallTopSide(42.75, 18));
	add(entities.stableWallTopCorner4(42.75, 22));

	add(entities.stableWall(41, 22));
	add(entities.neonStableV(43, 19));
	add(entities.posterSafeTall(42, 22));
	add(entities.posterholderSafe(42, 22));
	add(entities.stableWallMiddleBehind(42.75, 22));
	add(entities.stableFurnitureCabinetMetalLeft(42.34375, 21.791666666666668));
	add(entities.stableFurnitureDresserLeft1(42.4375, 18.333333333333332));
	add(entities.stableFurnitureDresserLeft1(42.4375, 17.125));
	add(entities.table3metal(47.8125, 18.458333333333332));
	add(entities.table3metal(47.875, 20.875));

	add(entities.stableSchoolSit(47.8125, 19.208333333333332));
	add(entities.stableSchoolSit(45.625, 16.833333333333332));
	add(entities.stableSchoolSit(47.8125, 16.833333333333332));
	add(entities.locker1metalside(43.3125, 21.333333333333332));
	add(entities.locker1metalside(43.3125, 20.458333333333332));
	add(entities.locker1metalside(43.3125, 19.583333333333332));
	add(entities.locker1metalside(43.3125, 18.708333333333332));
	add(entities.locker1metalside(43.3125, 17.833333333333332));
	add(entities.locker1metalside(43.3125, 16.9592));

	add(entities.stableWallMiddleNoCollider(40, 16));
	add(entities.toysBox(40.53125, 16.083333333333332));
	add(entities.table3metal(45.625, 16.041666666666668));
	add(entities.table3metal(47.8125, 16.041666666666668));
	add(entities.table3metal(45.71875, 23.375));
	add(entities.table3metal(47.84375, 23.333333333333332));
	add(entities.stableSchoolSit(47.90625, 21.708333333333332));
	add(entities.stableLabPencil(47.84375, 23.375));
	add(setFacingRight(entities.neonStableV(42.75, 19)));

	add(entities.table3metal(49.96875, 18.458333333333332));
	add(entities.table3metal(52.125, 18.458333333333332));
	add(entities.table3metal(50, 20.875));
	add(entities.table3metal(52.125, 20.875));
	add(entities.stableSchoolSit(49.96875, 19.208333333333332));
	add(entities.stableSchoolSit(52.1875, 19.208333333333332));
	add(entities.stableSchoolSit(50, 21.666666666666668));
	add(entities.stableSchoolSit(52.1875, 21.666666666666668));
	add(entities.stableWallTopSide(55, 20));

	add(entities.stableWallTopSideShort(55, 21));
	add(entities.stableWallLeft(55, 22));
	add(entities.stableWallMiddleBehind(55, 22));
	add(entities.stableSchoolSit(49.9375, 16.833333333333332));
	add(entities.stableSchoolSit(52.1875, 16.875));
	add(entities.locker1metalside(54.65625, 21.333333333333332));
	add(entities.locker1metalside(54.65625, 20.458333333333332));
	add(entities.locker1metalside(54.65625, 19.583333333333332));
	add(entities.locker1metalside(54.65625, 18.708333333333332));
	add(entities.locker1metalside(54.65625, 17.833333333333332));

	add(entities.locker1metalside(54.65625, 16.9592));
	add(entities.stableWallTopSide(55, 17));
	add(entities.table3metal(49.9375, 16.041666666666668));
	add(entities.table3metal(52.125, 16.041666666666668));
	add(entities.apple(52.28125, 16.166666666666668));
	add(entities.table3metal(50, 23.375));
	add(entities.table3metal(52.125, 23.333333333333332));
	add(entities.stableSchoolSit(45.78125, 24.166666666666668));
	add(entities.stableSchoolSit(47.875, 24.166666666666668));
	add(entities.stableSchoolSit(50, 24.166666666666668));
	add(entities.stableSchoolSit(52.125, 24.166666666666668));
	add(entities.pear(49.84375, 23.416666666666668));
	add(entities.toysBear(52.25, 18.5));

	add(entities.neonStableV(55.25, 19));
	add(setFacingRight(entities.neonStableV(55, 19)));
	add(entities.table3metal(61.75, 21));
	add(entities.terminal1up(61.71875, 21.041666666666668));
	add(entities.stableWindowLeft(60, 22));
	add(entities.table3metal(63.28125, 21));
	add(entities.terminal1up(63.25, 21.041666666666668));
	add(entities.stableWindow1(62, 22));
	add(entities.stableWindow1(63, 22));
	add(entities.table3metal(60.34375, 21));

	add(entities.stableWall(56, 22));
	add(entities.terminal1up(60.3125, 21.041666666666668));
	add(entities.stableSchoolSit(60.34375, 20.166666666666668));
	add(entities.stableSchoolSit(61.78125, 20.166666666666668));
	add(entities.stableSchoolSit(63.28125, 20.166666666666668));
	add(entities.stableWindow2(61, 22));
	add(entities.posterTwilightTall(56, 22));
	add(entities.posterholder(56, 22));
	add(entities.stableWallMiddleNoCollider(57.75, 16));
	add(entities.stableWallTopSide(65.75, 19));

	add(entities.stableWallTopMiddleSideRight(65.75, 22));
	add(entities.stableWindowRight(64, 22));
	add(setFacingRight(entities.neonStableV(65.75, 19)));
	add(entities.table3metal(64.65625, 21));
	add(entities.stableSchoolSit(64.625, 20.166666666666668));
	add(entities.terminal1up(64.625, 21.041666666666668));
	add(entities.table3metal(65.34375, 18.791666666666668));
	add(entities.stableSchoolSit(64.09375, 18.666666666666668));
	add(entities.terminal1leftTall(64.90625, 18.9592));
	add(entities.stableWall(65, 22));

	add(entities.table3metal(65.3125, 17.083333333333332));
	add(entities.terminal1leftTall(65, 17.25));
	add(entities.stableWallTopSide(65.75, 16));
	add(entities.stableSchoolSit(64.15625, 16.9592));
	add(setFacingRight(entities.neonStableV(65.75, 23)));


	//garden
	add(entities.gardenBush1(46.125, 33.375));
	add(entities.gardenBush2(52.281, 34.25));
	add(entities.gardenBush2(46.313, 40.417));
	add(entities.gardenBush3(51.281, 39.292));
	add(entities.gardenBush1(49.5, 34.875));
	add(entities.gardenBush1(44.625, 51.25));
	add(entities.gardenBush1(53.375, 47.917));
	add(entities.gardenBush2(53, 52.167));
	add(entities.gardenBush2(46.031, 45.458));
	add(entities.gardenBush3(50.063, 51.583));
	add(entities.gardenBush3(45.375, 47.625));
	add(entities.gardenBush3(52.156, 45.375));
	add(entities.gardenBush3(44.750, 34.917));
	add(entities.gardenFlower1B(49.8125, 50.875));
	add(entities.gardenFlower1C(53.1875, 48.125));
	add(entities.gardenFlower2B(52.9375, 51.25));
	add(entities.gardenFlower1C(50.65625, 51.875));
	add(entities.gardenFlower2A(48.125, 51.25));
	add(entities.gardenFlower2C(49.28125, 52.042));

	add(entities.gardenFlower2A(52.03125, 52.209));
	add(entities.gardenFlower1A(53.65625, 51.042));
	add(entities.gardenFlower1A(47.6875, 52.542));
	add(entities.gardenFlower1A(45.25, 51.333333333333336));
	add(entities.gardenFlower1C(46.625, 48.916666666666664));
	add(entities.gardenFlower2C(44.65625, 48.75));
	add(entities.gardenFlower2A(44.71875, 51.9596));
	add(entities.gardenFlower2B(46.125, 52.209));
	add(entities.gardenFlower1A(51.3125, 45.333333333333336));
	add(entities.gardenFlower1B(53.71875, 46.625));
	add(entities.gardenFlower1C(51.71875, 40.542));
	add(entities.gardenFlower2C(52.09375, 46.5));
	add(entities.gardenFlower1A(46, 46.416666666666664));
	add(entities.gardenFlower2A(46.5625, 45.625));

	add(entities.gardenFlower2B(44.59375, 46.583333333333336));
	add(entities.gardenFlower1C(45.0625, 47.833333333333336));
	add(entities.gardenFlower1A(51.375, 38.291666666666664));
	add(entities.gardenFlower1A(48.5, 33.209));
	add(entities.gardenFlower1B(53.375, 39.75));
	add(entities.gardenFlower1C(50, 33.625));
	add(entities.gardenFlower2B(50.34375, 39.625));
	add(entities.gardenFlower1C(52.3125, 37.542));
	add(entities.gardenFlower2B(53.09375, 33.416666666666664));

	add(entities.gardenFlower2C(51.78125, 34.791666666666664));
	add(entities.gardenFlower2B(49.78125, 35.125));
	add(entities.gardenFlower1A(53.5, 34.791666666666664));
	add(entities.gardenFlower2A(48, 34.583333333333336));
	add(entities.gardenFlower1A(45.34375, 34.9596));
	add(entities.gardenFlower1A(46.0625, 38.916666666666664));
	add(entities.gardenFlower1B(46.5625, 34.291666666666664));
	add(entities.gardenFlower2B(44.6875, 37.125));
	add(entities.gardenFlower2C(45.3125, 39.916666666666664));
	add(entities.gardenFlower2C(44.875, 33.791666666666664));

	add(entities.gardenFlower2A(47.75, 38.666666666666664));
	add(entities.gardenFlower2A(44.4375, 39.458333333333336));


	add(entities.stablePowerMainframe2(35.65625, 89.75));
	add(entities.stablePowerMainframe2Red(35.65625, 89.75));
	add(entities.stablePowerMainframe2(36.40625, 89.75));
	add(entities.stablePowerMainframe2Red(36.40625, 89.75));
	add(entities.stablePowerMainframe(46.5, 91.75));
	add(entities.stablePowerMainframeRed(44.78125, 91.75));
	add(entities.stablePowerMainframeRed(47.9375, 91.75));
	add(entities.stablePowerMainframeTerminal(46.5, 91.75));

	add(entities.gastank3Small(65.5625, 65.708));
	add(entities.gascanRightLongAngle(66.0625, 65.459));
	add(entities.gastank2Tall(69.313, 67.333));

	if (!DEVELOPMENT) {
		add(entities.neonStableNone(45, 75));
		add(entities.neonStableNone(53, 75));
		add(entities.neonStableNone(47, 38));
		add(entities.neonStableNone(52, 38));
		add(entities.neonStableNone(47, 49));
		add(entities.neonStableNone(52, 49));
		add(entities.neonStableNone(48.5, 11));
		add(entities.neonStableNone(48.5, 21));
		add(entities.neonStableNone(60.5, 17));
		add(entities.neonStableNone(39.5, 17));
		add(entities.neonStableNone(34, 55));
		add(entities.neonStableNone(34, 76));
		add(entities.neonStableNone(31, 95));
		add(entities.neonStableNone(54.75, 98.625));
		add(entities.neonStableNone(65, 76));
		add(entities.neonStableNone(63, 55));
		add(entities.neonStableNone(80.6875, 70.5));
		add(entities.neonStableNoneLibrary(79.5, 65.5));
	}

	const ctrls = map.controllers;

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.confettiGun], 10, pickConfetti, undefined, undefined, undefined,
		() => world.holiday === Holiday.NewYears));

	updateStable2MapSeason(world, map, world.season, world.holiday);
	map.updateMap = (world: World, map: ServerMap, season: Season, holiday: Holiday) => {
		updateStable2MapSeason(world, map, season, holiday);
		npcs.forEach(npc => npc.onWorldStateChange(world, map, season, holiday));
	};

	ctrls.push(new ctrl.UpdateController(map));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
