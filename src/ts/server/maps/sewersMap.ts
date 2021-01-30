import * as fs from 'fs';
import * as entities from '../../common/entities';
import * as ctrl from '../controllers';
import { random } from 'lodash';
import { rect } from '../../common/rect';
import { TileType, MapType, Holiday, ServerFlags, Season } from '../../common/interfaces';
import { createServerMap, deserializeMap, snapshotTiles } from '../serverMap';
import { World, goToMap } from '../world';
import { ServerMap, ServerEntity, MapUsage } from '../serverInterfaces';
import { pathTo } from '../paths';
import { addSpawnPointIndicators, createRadroach, pickCandy } from '../mapUtils';
import { createSewersSideWallsMaker, createSignWithText, createHoverVoid } from '../controllerUtils';
import { randomPosition } from '../controllers';
import { teleportTo } from '../playerUtils';
import { setEntityAnimation } from '../entityUtils';
import { sewerBubbleAnim } from '../../common/entities';
import { SECOND, MINUTE } from '../../common/constants';
import { hasFlag, point } from '../../common/utils';
import { spawnGhoul } from '../serverUtils';
import { placeInColumn, placeInRow } from '../mapBuildings';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'sewers.json'), 'utf8'));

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
	}
}

function addSeasonalObjects(world: World, map: ServerMap, _season: Season, holiday: Holiday) {
	const isHalloween = holiday === Holiday.Halloween;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	if (isHalloween) {
		add(entities.jackoOn(39.625, 46.5));
		add(entities.jackoTrader1(82.09375, 47.25));
		add(entities.jackoMain1(64.09375, 31.25));
		add(entities.jackoOn(76.75, 81.25));
		add(entities.jackoOn(39.625, 99.375));
	}
}

function updateSewersMapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createSewersMap(world: World): ServerMap {
	const mapSize = 13;
	const map = createServerMap('sewers', MapType.Sewers, mapSize, mapSize, TileType.None, MapUsage.Public);

	// initialize tiles
	map.tilesLocked = true;
	deserializeMap(map, mapData);

	map.spawnArea = rect(map.width / 2 - 0.5, map.height / 2 + 1, 0, 0);
	map.spawns.set('entrance1', rect(47.025, 27.9, 1, 1));
	map.spawns.set('entrance-top', rect(60.75, 4.75, 1.5, 1));
	map.spawns.set('entrance-left', rect(27.91, 61.25, 2, 1.5));
	map.spawns.set('entrance-bottomleft', rect(41, 100, 2, 1.5));
	map.spawns.set('entrance-bottomright', rect(90, 82, 2, 1.5));
	map.spawns.set('entrance-topright', rect(96, 42, 1, 1));

	if (!DEVELOPMENT) {
		snapshotTiles(map);
	}

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const addSewerWall = createSewersSideWallsMaker(world, map);

	const addLowerWall = (x: number, y: number) => {
		add(entities.sewersLowerShadow(x, y));
		add(entities.sewersLowerShadow(x + 1, y));
		add(entities.sewersWallLower(x, y));
	};
	const addLowerWall2 = (x: number, y: number) => {
		add(entities.sewersLowerShadow2(x, y));
		add(entities.sewersLowerShadow2(x + 1, y));
		add(entities.sewersWallLower2(x, y));
	};

	const addLowerTile = (x: number, y: number, side: number, noCollide?: boolean, ) => {
		if (side === 1 && noCollide) {
			add(entities.sewerUnderwall1NoCollider(x, y));
		}
		if (side === 2 && noCollide) {
			add(entities.sewerUnderwall2NoCollider(x, y));
		}
		if (side === 3 && noCollide) {
			add(entities.sewerUnderwall3NoCollider(x, y));
		}
		if (side === 1 && noCollide === false) {
			add(entities.sewerUnderwall1(x, y));
		}
		if (side === 2 && noCollide === false) {
			add(entities.sewerUnderwall2(x, y));
		}
		if (side === 3 && noCollide === false) {
			add(entities.sewerUnderwall3(x, y));
		}
	};

	//trash
	add(entities.sewersTrash1(55, 28));
	add(entities.sewersTrash1(44, 29.96));
	add(entities.sewersTrash1(44.78, 42.71));
	add(entities.sewersTrash1(83.97, 42.21));
	add(entities.sewersTrash1(64, 61.46));
	add(entities.sewersTrash1(23.22, 56));
	add(entities.sewersTrash1(96.47, 53.79));
	add(entities.sewersTrash1(36.53, 74.71));
	add(entities.sewersTrash1(80.13, 82.67));
	add(entities.sewersTrash1(57.25, 100.29));
	add(entities.sewersTrash2(46.69, 100.17));
	add(entities.sewersTrash2(65.06, 92));
	add(entities.sewersTrash2(71.63, 57.58));
	add(entities.sewersTrash2(51.22, 61.13));
	add(entities.sewersTrash2(96.41, 78.38));
	add(entities.sewersTrash2(60.25, 41.79));
	add(entities.sewersTrash2(35.47, 46.25));
	add(entities.sewersTrash2(61.66, 31.25));
	add(entities.sewersTrash2(50.06, 27.83));
	add(entities.sewersTrash2(34.38, 28.71));
	add(entities.sewersTrash2(60.59, 10.17));

	//lights
	add(entities.neonRusty1(53.84375, 27));
	add(entities.neonRusty1(35, 27));
	add(entities.neonRusty1off(40, 41));
	add(entities.neonRusty1(74, 41));
	add(entities.neonRusty1(94, 41));
	add(entities.neonRusty1(84, 41));
	add(entities.neonRusty1(89, 81));
	add(entities.neonRusty1off(78, 41));
	add(entities.neonRusty1(65, 91));
	add(entities.neonRusty1(44, 99));
	add(entities.neonRusty1(31, 60));
	add(entities.neonRusty2off(22.125, 47));
	add(entities.neonRusty2(35.28125, 74));
	add(entities.neonRusty2(70.28125, 70));
	add(entities.neonRusty2(60.28125, 8));
	add(entities.neonRusty3(62.75, 21));
	add(entities.neonRusty3(52.6875, 58));
	add(entities.neonRusty2(70.28125, 58));
	add(entities.neonRusty3(97.71875, 63));

	add(createSignWithText(30, 60, 'Harbor', `Harbor`, entities.sewerSign));
	add(createSignWithText(43, 99, 'Waste dump', `Waste dump`, entities.sewerSign));
	add(createSignWithText(89.75, 81, 'Park', `Park`, entities.sewerSign));
	add(createSignWithText(95.5, 41, 'Lake', `Lake`, entities.sewerSign));
	add(createSignWithText(62.40625, 4, 'Hill', `Hill`, entities.sewerSign));
	add(createSignWithText(46.5, 27, 'Tradepost', `Tradepost`, entities.sewerSign));

	//Spawn upper
	add(entities.sewersLadder(47.5, 27));
	add(entities.triggerManhole(47.5, 26.625)).trigger = (_, client) => goToMap(world, client, '', 'manhole1');

	add(entities.sewersWall1(61.5, 4));
	add(entities.sewersWallCornerLeft(61.5, 4));
	add(entities.sewersWallCornerRight(64.125, 4));

	addSewerWall(60.1, 5.25, 30, false);
	addSewerWall(62.97, 5.25, 30, false);
	add(entities.sewersSide(62.97, 27.25));
	//Spawn top
	add(entities.sewersLadder(61.5, 4.042));
	add(entities.triggerManhole(61.5, 3.625)).trigger = (_, client) => goToMap(world, client, '', 'manhole-top');

	const w1 = 2.625;
	add(entities.sewersWallCornerLeft(34.5, 27));
	add(entities.sewersWall2(34.5, 27));
	add(entities.sewersWall1(34.5 + w1, 27));
	add(entities.sewersWall2(34.5 + w1 * 2, 27));
	add(entities.sewersWall2(34.5 + w1 * 3, 27));
	add(entities.sewersWall2(34.5 + w1 * 4, 27));
	add(entities.sewersWall1(34.5 + w1 * 5, 27));
	add(entities.sewersWall1(34.5 + w1 * 6, 27));
	add(entities.sewersWall2(34.5 + w1 * 7, 27));
	add(entities.sewersWall1(34.5 + w1 * 8, 27));
	add(entities.sewersWall2(34.5 + w1 * 9, 27));
	add(entities.sewersWall1(58.5625, 27));
	add(entities.sewersWallCornerRight(61.25, 27));

	add(entities.sewersWallArc(53.84375, 27));
	add(entities.graffitiA2(81, 41));


	add(entities.skeleton1(42, 27.25));
	add(entities.bloodwall3(42.1875, 27));
	add(entities.pistol10mm(41.9375, 27.625));
	add(entities.shells7(42.625, 27.75));
	add(entities.graffitiA6(40.5, 27));
	add(entities.sewersWallCornerLeft(64.375, 27));
	add(entities.sewersWall1(64.375, 27));

	add(entities.graffitiA7(31.375, 45));

	add(entities.graffitiCybermancy(67, 91));

	// addLowerWall(64, 27);
	// addLowerWall(66, 27);

	addSewerWall(33.1, 28.25, 23, false);
	add(entities.sewersSide(33.1, 45));

	addLowerWall(38, 27);
	addLowerWall(40, 27);
	addLowerTile(34, 33, 1, true);
	addLowerTile(35, 33, 2, true);
	addLowerTile(36, 33, 2, false);
	addLowerTile(37, 33, 3, false);

	addLowerTile(42, 32, 1, false);
	addLowerTile(43, 32, 2, false);
	addLowerTile(44, 32, 2, false);
	addLowerTile(45, 32, 2, false);
	addLowerTile(46, 32, 2, true);
	addLowerTile(47, 32, 2, true);
	addLowerTile(48, 32, 2, true);
	addLowerTile(49, 32, 2, true);
	addLowerTile(50, 32, 2, true);
	addLowerTile(51, 32, 2, true);
	addLowerTile(52, 32, 2, false);
	addLowerTile(53, 32, 2, false);
	addLowerTile(54, 32, 2, false);
	addLowerTile(55, 32, 2, true);
	addLowerTile(56, 32, 2, false);
	addLowerTile(57, 32, 2, false);
	addLowerTile(58, 32, 2, false);
	addLowerTile(59, 32, 2, false);
	addLowerTile(60, 32, 3, false);

	addLowerTile(61, 34, 1, true);
	addLowerTile(62, 34, 2, true);
	addLowerTile(63, 34, 3, true);

	addLowerTile(60, 45, 1, true);
	addLowerTile(61, 45, 2, true);
	addLowerTile(62, 45, 2, false);
	addLowerTile(63, 45, 2, true);
	addLowerTile(64, 45, 3, true);

	addLowerTile(51, 48, 1, true);
	addLowerTile(52, 48, 2, true);
	addLowerTile(53, 48, 3, true);

	addLowerTile(34, 48, 1, true);
	addLowerTile(35, 48, 2, true);
	addLowerTile(36, 48, 3, false);

	addLowerWall(26, 45);
	addLowerWall(28, 45);
	addLowerWall(30, 45);
	addLowerWall(32, 45);

	addLowerTile(37, 44, 1, true);
	addLowerTile(38, 44, 2, false);
	addLowerTile(39, 44, 2, false);
	addLowerTile(40, 44, 2, false);
	addLowerTile(41, 44, 2, false);
	addLowerTile(42, 44, 2, false);
	addLowerTile(43, 44, 2, false);
	addLowerTile(44, 44, 2, false);
	addLowerTile(45, 44, 2, false);
	addLowerTile(46, 44, 2, false);
	addLowerTile(47, 44, 2, false);
	addLowerTile(48, 44, 2, false);
	addLowerTile(49, 44, 2, false);
	addLowerTile(50, 44, 3, false);

	addLowerTile(74, 45, 1, false);
	addLowerTile(75, 45, 2, false);
	addLowerTile(76, 45, 2, true);
	addLowerTile(77, 45, 2, false);
	addLowerTile(78, 45, 2, true);
	addLowerTile(79, 45, 2, true);
	addLowerTile(80, 45, 2, true);
	addLowerTile(81, 45, 2, true);
	addLowerTile(82, 45, 2, true);
	addLowerTile(83, 45, 2, true);
	addLowerTile(84, 45, 2, true);
	addLowerTile(85, 45, 2, true);
	addLowerTile(86, 45, 2, true);
	addLowerTile(87, 45, 2, false);
	addLowerTile(88, 45, 2, false);
	addLowerTile(89, 45, 2, false);
	addLowerTile(90, 45, 2, false);
	addLowerTile(91, 45, 2, false);
	addLowerTile(92, 45, 2, false);
	addLowerTile(93, 45, 2, false);
	addLowerTile(94, 45, 2, false);
	addLowerTile(95, 45, 3, false);

	add(entities.sewersWallCornerLeft(23.5, 45));
	add(entities.sewersWall2(23.5, 45));
	add(entities.sewersWall1(23.5 + w1, 45));
	add(entities.sewersWall2(23.5 + w1 * 2, 45));
	add(entities.sewersWall2(23.5 + w1 * 3, 45));
	add(entities.sewersWall1(31.625, 45));
	add(entities.sewersWallCornerRight(34.25, 45));
	add(entities.sewersBridgeHorizontal(26, 45.75));
	add(entities.sewersBridgeHorizontal(28, 45.75));
	add(entities.sewersBridgeHorizontal(30, 45.75));
	add(entities.sewersBridgeHorizontal(32, 45.75));

	add(entities.sewersBridgeVertical(61.91, 34.083333333333336));
	add(entities.sewersBridgeVertical(61.91, 36.375));

	add(entities.caveCover(54.5, 39));

	add(entities.sewersBridgeVertical(34.6875, 33.042));
	add(entities.sewersBridgeVertical(34.6875, 35.34));
	add(entities.sewersBridgeHorizontal(38, 29.5));
	add(entities.sewersBridgeHorizontal(40, 29.5));

	add(entities.sewersWallCornerLeft(38.344, 41));
	add(entities.sewersWall2(38.344, 41));
	add(entities.sewersWall1(38.344 + w1, 41));
	add(entities.sewersWall2(38.344 + w1 * 2, 41));
	add(entities.sewersWall1(38.344 + w1 * 3, 41));
	add(entities.sewersWall1(38.344 + w1 * 4, 41));
	add(entities.sewersWall2(38.344 + w1 * 5, 41));
	add(entities.sewersWall2(38.344 + w1 * 6, 41));
	add(entities.sewersWall1(38.344 + w1 * 7, 41));
	add(entities.sewersWall2(58.46875, 41));
	add(entities.sewersWallCornerRight(61.16, 41));

	add(entities.sewersCorner4(37.0313, 40.5));
	addSewerWall(37.5, 40.5, 30);
	add(entities.sewersCorner3(59.9063, 40.5));
	//add(entities.sewersWall2(65.6875, 27));
	add(entities.sewersCorner4(63, 40.5));
	addSewerWall(63.375, 40.5, 5);

	addLowerWall(54, 41);
	addLowerWall(56, 41);
	addLowerWall(58, 41);
	add(entities.sewersBridgeHorizontal(54, 42));
	add(entities.sewersBridgeHorizontal(56, 42));
	add(entities.sewersBridgeHorizontal(58, 42));
	addLowerWall(65, 41);
	addLowerWall(67, 41);
	addLowerWall(69, 41);
	add(entities.sewersBridgeHorizontal(65, 42));
	add(entities.sewersBridgeHorizontal(67, 42));
	add(entities.sewersBridgeHorizontal(69, 42));

	add(entities.caveCover(60, 50));
	add(entities.caveCover(60, 51));

	add(entities.sewersBridgeVertical(51.938, 48.0417));

	add(entities.sewersCorner4(59.188, 51.5));
	addSewerWall(59.63, 51.5, 6);
	add(entities.sewersCorner3(63.813, 51.5));
	addSewerWall(63.91, 52.88, 5, false);
	add(entities.sewersCorner2(64, 55.5));
	addSewerWall(64.25, 55.75, 8);
	add(entities.sewersCorner3(70, 55.75));
	addSewerWall(70.1, 57.25, 5, false);
	add(entities.sewersWallCornerLeft(54.313, 60));
	add(entities.sewersWall2(54.313, 60));
	add(entities.sewersWall1(54.313 + w1, 60));
	add(entities.sewersWall2(54.313 + w1 * 2, 60));
	add(entities.sewersWall1(54.313 + w1 * 3, 60));
	add(entities.sewersWall1(54.313 + w1 * 4, 60));
	add(entities.sewersWall2(54.313 + w1 * 5, 60));
	add(entities.sewersWall2(68.594, 60));
	add(entities.sewersWallCornerRight(71.25, 60));
	add(entities.sewersCorner4(53, 55.75));
	addSewerWall(52.91, 57.25, 5, false);
	addSewerWall(53.313, 55.75, 8);
	add(entities.sewersCorner1(59, 55.5));
	addSewerWall(59.1, 53, 5, false);

	add(entities.sewersRail3(59.1875, 32));
	add(entities.sewersRail2(42, 32));
	add(entities.sewersRail1(43.5, 32));
	add(entities.sewersRail1(48, 32));
	add(entities.sewersRail2(52, 32));
	add(entities.sewersRail1(57, 32));

	add(entities.sewersRailNo(56.21875, 32));
	add(entities.sewersRailNo(52.75, 32));

	add(entities.sewersRailNo(47.21875, 32));
	add(entities.sewersRailNo(49.25, 32));
	add(entities.sewersRailNo(44.75, 32));

	add(entities.sewersRail2(37, 44));
	add(entities.sewersRail1(38.5, 44));
	add(entities.sewersRail1(40.5, 44));
	add(entities.sewersRail3(42.6875, 44));

	add(entities.sewersRail2(47.59375, 44));
	add(entities.sewersRail3(49.28125, 44));

	add(entities.sewersRail2(73.96875, 45));
	add(entities.sewersRail1(75.46875, 45));
	add(entities.sewersRail1(77.46875, 45));
	add(entities.sewersRail1(79.46875, 45));

	add(entities.sewersRail1(81.46875, 45));
	add(entities.sewersRail3(83.65625, 45));

	add(entities.sewersRailNo(86.8125, 45));
	add(entities.sewersRail1(87.59375, 45));
	add(entities.sewersRailNo(88.84375, 45));

	add(entities.sewersRail2(92.59375, 45));
	add(entities.sewersRail3(94.28125, 45));
	//Spawn boat
	add(entities.sewersLadder(28.94, 60));
	add(entities.triggerManhole(28.94, 59.625)).trigger = (_, client) => goToMap(world, client, '', 'manhole-boat');

	add(entities.sewersWallCornerLeft(26.313, 60));
	add(entities.sewersWall2(26.313, 60));
	add(entities.sewersWall2(28.94, 60));
	add(entities.sewersWall1(31.563, 60));
	add(entities.sewersCorner4(25, 59.5));
	add(entities.sewersWall1(33.63, 60));
	add(entities.sewersWallCornerRight(36.25, 60));
	addSewerWall(25.47, 59.5, 13);
	add(entities.sewersCornerT3(35, 59.25));

	add(entities.sewersBridgeHorizontal(41, 56.75));
	add(entities.sewersBridgeHorizontal(43, 56.75));
	add(entities.sewersBridgeHorizontal(45, 56.75));

	add(entities.sewersCorner4(38, 61.5));
	addSewerWall(38.25, 61.5, 16);
	add(entities.sewersCorner3(50, 61.5));
	addSewerWall(50.1, 63, 4, false);
	add(entities.sewersSide(50.09375, 65.5));
	add(entities.sewersCorner2(50.19, 65.25));
	addSewerWall(50.63, 65.5, 26);
	add(entities.sewersCorner3(70, 65.5));
	addSewerWall(37.91, 63, 14, false);
	add(entities.sewersSide(37.90625, 73.25));
	addSewerWall(37.91, 81, 25, false);
	add(entities.sewersSide(37.90625, 99.25));

	addSewerWall(22.1, 46.25, 27, false);
	add(entities.sewersCorner2(22.19, 65.25));
	addSewerWall(22.44, 65.5, 17);
	add(entities.sewersCorner3(35, 65.5));

	add(entities.sewersCorner4(73, 58.5));
	addSewerWall(73.375, 58.5, 29);
	add(entities.sewersCorner3(95, 58.5));
	addSewerWall(95.1, 59.75, 29, false);
	add(entities.sewersSide(95.09375, 81));
	addSewerWall(97.94, 42.25, 60, false);

	//Spawn bottomleft
	add(entities.sewersLadder(41.94, 99));
	add(entities.triggerManhole(41.94, 98.625)).trigger = (_, client) => goToMap(world, client, '', 'manhole-bottomleft');

	add(entities.sewersWall2(41.94, 99));
	add(entities.sewersWall2(39.313, 99));
	add(entities.sewersWallCornerLeft(39.3125, 99));
	add(entities.sewersWall1(44.56, 99));
	add(entities.sewersWallCornerRight(60.25, 99));
	add(entities.sewersWall1(47.16, 99));
	add(entities.sewersWall2(49.78, 99));
	add(entities.sewersWall2(52.38, 99));
	add(entities.sewersWall1(55.03, 99));
	add(entities.sewersWall1(57.63, 99));

	add(entities.sewersWallCornerLeft(60.50, 91));
	add(entities.sewersWall1(59.9375, 91));
	add(entities.sewersWall1(60.75, 91));
	add(entities.sewersWall2(63.375, 91));
	add(entities.sewersWall1(65.9375, 91));
	add(entities.sewersWall2(68.5625, 91));
	add(entities.sewersWallCornerRight(71.25, 91));

	addSewerWall(59.1, 92.25, 10, false);

	addSewerWall(35.1, 67, 51, false);
	add(entities.sewersCorner2(35.19, 104.25));
	addSewerWall(35.66, 104.5, 35);
	add(entities.sewersCorner1(61.813, 104.25));

	//Spawn bottomright
	add(entities.sewersWallArc(84.84375, 81));
	add(entities.graffitiA1(75, 81));

	add(entities.sewersLadder(91, 81));
	add(entities.triggerManhole(91, 80.625)).trigger = (_, client) => goToMap(world, client, '', 'manhole-bottomright');

	addSewerWall(70.1, 67, 9, false);
	add(entities.sewersSide(70.09375, 73.25));
	addSewerWall(70.1, 81.25, 14, false);
	addSewerWall(72.91, 59.75, 29, false);
	add(entities.sewersSide(72.90625, 81.25));
	add(entities.sewersWallCornerLeft(74.313, 81));
	add(entities.sewersWall2(74.313, 81));
	add(entities.sewersWall1(74.313 + w1, 81));
	add(entities.sewersWall2(74.313 + w1 * 2, 81));
	add(entities.sewersWall1(74.313 + w1 * 3, 81));
	add(entities.sewersWall1(74.313 + w1 * 4, 81));
	add(entities.sewersWall2(74.313 + w1 * 5, 81));
	add(entities.sewersWall1(74.313 + w1 * 6, 81));
	add(entities.sewersWall1(74.313 + w1 * 7, 81));
	add(entities.sewersWall2(93.5625, 81));
	add(entities.sewersWallCornerRight(96.25, 81));

	add(entities.sewersCorner4(73, 86.5));
	addSewerWall(73.38, 86.5, 33);
	add(entities.sewersCorner1(97.844, 86.25));
	addSewerWall(72.91, 88, 12, false);
	add(entities.sewersSide(72.90625, 96.5));
	add(entities.sewersCorner1(72.813, 96.25));
	addSewerWall(62.44, 96.5, 14);
	add(entities.sewersCorner4(62, 96.5));
	addSewerWall(61.91, 98, 10, false);

	//Spawn topright
	add(entities.sewersLadder(96.5, 41));
	add(entities.triggerManhole(96.5, 40.625)).trigger = (_, client) => goToMap(world, client, '', 'manhole-topright');
	add(entities.sewersWallCornerRight(99.1, 41));
	add(entities.sewersWall1(64.313, 41));
	add(entities.sewersWall1(64.313 + w1, 41));
	add(entities.sewersWall2(64.313 + w1 * 2, 41));
	add(entities.sewersWall1(64.313 + w1 * 3, 41));
	add(entities.sewersWall2(64.313 + w1 * 4, 41));
	add(entities.sewersWall1(64.313 + w1 * 5, 41));
	add(entities.sewersWall1(64.313 + w1 * 6, 41));
	add(entities.sewersWall2(64.313 + w1 * 7, 41));
	add(entities.sewersWall2(64.313 + w1 * 8, 41));
	add(entities.sewersWall1(64.313 + w1 * 9, 41));
	add(entities.sewersWall2(64.313 + w1 * 10, 41));
	add(entities.sewersWall1(64.313 + w1 * 11, 41));
	add(entities.sewersWall2(64.313 + w1 * 12, 41));
	add(entities.sewersWall2(96.47, 41));
	add(entities.sewersWallCornerLeft(64.3125, 41));
	add(entities.lanternOn(63.15625, 41.25));
	add(entities.sewersCorner1a(60, 27));
	//add(entities.sewersCorner3(66.8125, 27));
	add(entities.sewersCorner4(60.1875, 4));
	add(entities.sewersCorner3(62.875, 4));
	add(entities.sewersCorner4(33.1875, 27));
	add(entities.sewersCorner1a(33, 45));
	add(entities.sewersCorner4(22.1875, 45));
	add(entities.sewersCorner1a(35, 60));
	add(entities.sewersCorner1a(59, 99));
	add(entities.sewersCorner4(59.1875, 91));
	add(entities.sewersCorner1a(70, 91));
	add(entities.sewersCorner1a(95, 81));
	add(entities.sewersCorner3(97.84375, 41));
	add(entities.sewersCorner1a(59.90625, 41));
	add(entities.neonRusty1off(45, 27));
	add(entities.neonRusty1(51.5, 41));
	add(entities.neonRusty1off(28.8125, 45));
	add(entities.neonRusty2(22.28125, 63.25));
	add(entities.neonRusty3off(38, 87));
	add(entities.neonRusty2off(35.125, 102));
	add(entities.neonRusty1off(53.375, 99));
	add(entities.barrel1yellow(59.625, 92.375));
	add(entities.barrel1red(59.90625, 91.75));
	add(entities.barrel1khakiTall(59.90625, 91.75));
	add(entities.whiskey1(39.6875, 56.375));
	add(entities.bloodfloor2(57.65625, 60.25));
	add(entities.bloodwall2(53.5625, 99));
	add(entities.bloodfloor3(54.375, 99));
	add(entities.bloodfloor4(49.1875, 99.125));
	add(entities.cage1top(64.15625, 60.75));
	add(entities.cage1(64.15625, 60.125));
	add(entities.cage1top(86.9375, 48.209));
	add(entities.cage1(86.9375, 47.584));
	add(entities.cage1top(85.8125, 49.209));
	add(entities.cage1(85.8125, 48.584));

	//void
		//false = V, true = H
	const hvoid = createHoverVoid(world, map);
	hvoid(53, 57, 4, false);
	hvoid(54, 57, 6, true);
	hvoid(59.1875, 52.75, 5, false);
	hvoid(60.1875, 52.75, 3, true);
	hvoid(62.8125, 52.75, 5, false);
	hvoid(63, 57, 7, true);
	hvoid(69, 58, 3, false);
	hvoid(73, 59.75, 22, false);
	hvoid(74, 59.75, 21, true);
	hvoid(94, 60.75, 21, false);
	hvoid(73, 87.75, 26, true);
	hvoid(73, 88.75, 10, false);
	hvoid(98.03125, 42, 46, false);
	hvoid(38, 62.75, 11, false);
	hvoid(38, 81, 19, false);
	hvoid(34, 66.75, 40, false);
	hvoid(21, 46, 21, false);
	hvoid(22, 66.75, 12, true);
	hvoid(39, 62.75, 11, true);
	hvoid(49, 63.75, 4, false);
	hvoid(50, 66.75, 19, true);
	hvoid(69, 66.75, 7, false);
	hvoid(69, 81, 11, false);
	hvoid(62, 97.75, 8, false);
	hvoid(63, 97.75, 10, true);
	hvoid(32, 28, 18, false);
	hvoid(59, 5, 23, false);
	hvoid(63.0625, 5, 23, false);
	hvoid(58, 92, 8, false);
	hvoid(35, 105.75, 28, true);
	hvoid(39.75, 70, 4, false);
	hvoid(46.5, 70, 2, false);
	hvoid(40.875, 81, 11, false);
	hvoid(53.125, 81, 11, false);
	hvoid(54.6875, 72, 2, false);
	hvoid(39, 91.5, 14, true);

	hvoid(67, 27.5, 3, false);
	hvoid(77.84375, 22.75, 7, false);
	hvoid(83.15625, 22.75, 7, false);
	hvoid(87.03125, 30.5, 8, false);
	hvoid(72.8125, 12.25, 11, false);
	hvoid(98.03125, 6.75, 14, false);
	hvoid(92.84375, 6, 6, false);

	hvoid(73, 22.75, 5, true);
	hvoid(84.09375, 22.75, 4, true);
	hvoid(67, 37.75, 20, true);
	hvoid(67, 37.75, 4, false);
	hvoid(88.09375, 19.75, 4, false);
	hvoid(89.09375, 19.75, 5, true);
	//hvoid(xxxxxx, false);

	add(entities.sewersVoid(38, 73));
	add(entities.sewersVoid(69, 73));
	add(entities.sewersVoid(73, 81));
	add(entities.sewersVoid(94, 81));

	placeInRow(37.03125, 41, 23, 1, entities.sewersVoidThin, world, map);
	placeInRow(63, 41, 24, 1, entities.sewersVoidThin, world, map);
	placeInRow(25, 60, 10, 1, entities.sewersVoidThin, world, map);

	add(entities.sewersPlatform1(36, 44));
	add(entities.sewersPlatform1(43, 44));
	add(entities.sewersPlatform1(37, 44));
	add(entities.sewersPlatform1(38, 44));
	add(entities.sewersPlatform1(40, 44));
	add(entities.sewersPlatform2(41, 44));
	add(entities.sewersPlatform2(39, 44));
	add(entities.sewersPlatform2(42, 44));
	add(entities.sewersPlatform2(44, 44));
	add(entities.sewersPlatform1(45, 44));
	add(entities.sewersPlatform1(46, 44));
	add(entities.sewersPlatform2(47, 44));
	add(entities.sewersPlatform1(48, 44));
	add(entities.sewersPlatform2(49, 44));
	add(entities.sewersLadder2(45.50, 44));
	add(entities.ladderInteractible(45.09375, 43.75)).trigger = (_, client) => teleportTo(client, 45.5, 46.5);
	add(entities.ladderInteractible(45.09375, 45.625)).trigger = (_, client) => teleportTo(client, 45.5, 43.5);

	add(entities.sewersLadder2(36, 33));
	add(entities.ladderInteractible(35.5625, 32.75)).trigger = (_, client) => teleportTo(client, 36.25, 36);
	add(entities.ladderInteractible(35.5625, 34.75)).trigger = (_, client) => teleportTo(client, 36, 32.75);


	/*add(entities.triggerPlatform(37, 49.625)).trigger = (_, client) => teleportTo(client, client.pony.x + 1, client.pony.y + 1.25);
	add(entities.triggerPlatform(38, 49.625)).trigger = (_, client) => teleportTo(client, client.pony.x + 1, client.pony.y + 1.25);
	add(entities.triggerPlatformLong(39, 49.625)).trigger = (_, client) => teleportTo(client, client.pony.x, client.pony.y + 1.25);
	add(entities.triggerPlatformLong(42, 49.625)).trigger = (_, client) => teleportTo(client, client.pony.x, client.pony.y + 1.25);
	add(entities.triggerPlatformLong(44, 49.625)).trigger = (_, client) => teleportTo(client, client.pony.x, client.pony.y + 1.25);
	add(entities.triggerPlatform(47, 49.625)).trigger = (_, client) => teleportTo(client, client.pony.x - 1, client.pony.y + 1.25);
	add(entities.triggerPlatform(48, 49.625)).trigger = (_, client) => teleportTo(client, client.pony.x - 1, client.pony.y + 1.25);

	add(entities.triggerPlatform(37, 50.0417)).trigger = (_, client) => teleportTo(client, client.pony.x + 1, client.pony.y - 1.25);
	add(entities.triggerPlatform(38, 50.0417)).trigger = (_, client) => teleportTo(client, client.pony.x + 1, client.pony.y - 1.25);
	add(entities.triggerPlatformLong(39, 50.0417)).trigger = (_, client) => teleportTo(client, client.pony.x, client.pony.y - 1.25);
	add(entities.triggerPlatformLong(42, 50.0417)).trigger = (_, client) => teleportTo(client, client.pony.x, client.pony.y - 1.25);
	add(entities.triggerPlatformLong(44, 50.0417)).trigger = (_, client) => teleportTo(client, client.pony.x, client.pony.y - 1.25);
	add(entities.triggerPlatform(47, 50.0417)).trigger = (_, client) => teleportTo(client, client.pony.x - 1, client.pony.y - 1.25);
	add(entities.triggerPlatform(48, 50.0417)).trigger = (_, client) => teleportTo(client, client.pony.x - 1, client.pony.y - 1.25);*/

	add(entities.sewersPlatform1(88, 45));
	add(entities.sewersPlatform1(85, 45));
	add(entities.sewersPlatform2(86, 45));
	add(entities.sewersPlatform2(87, 45));
	add(entities.sewersPlatform2(89, 45));
	add(entities.sewersPlatform1(90, 45));
	add(entities.sewersPlatform1(91, 45));
	add(entities.sewersPlatform2(92, 45));
	add(entities.sewersPlatform1(93, 45));
	add(entities.sewersPlatform2(94, 45));
	add(entities.sewersLadder2(90, 45));
	add(entities.ladderInteractible(89.59375, 44.75)).trigger = (_, client) => teleportTo(client, 90, 47.75);
	add(entities.ladderInteractible(89.59375, 46.625)).trigger = (_, client) => teleportTo(client, 90, 44.25);

	add(entities.graffitiA3(88.75, 45));

	add(entities.lanternOn(38.9375, 48.25));
	add(entities.sewersBed3(37.8125, 46.125));
	add(entities.sewersBed6(36.78125, 46.875));

	add(entities.sofa2(92.75, 47));


	add(entities.sewersBed4(81.75, 41));
	add(entities.bottle2(81.9375, 41.125));

	add(entities.sewersWallCornerLeft(39.3125, 73));
	add(entities.sewersWall1(39.3125, 73));
	add(entities.sewersWallCornerRight(42, 73));
	add(entities.sewersCorner4(40.9375, 68.75));
	addSewerWall(40.84375, 70.25, 5, false);
	add(entities.sewersCorner3(46.3125, 68.75));
	addSewerWall(46.40625, 70.25, 2, false);
	add(entities.sewersWall2(42.25, 68.75));
	add(entities.sewersWall1(44.875, 68.75));
	add(entities.sewersWallCornerRight(47.5625, 68.75));
	add(entities.sewersCorner2(46.5, 70.75));
	add(entities.sewersWallCornerLeft(47.8125, 71));
	add(entities.sewersWall2(47.8125, 71));
	add(entities.sewersWall1(50.4375, 71));
	add(entities.sewersWall2(53.0625, 71));
	add(entities.sewersWallCornerRight(55.75, 71));
	add(entities.sewersCorner3(54.5, 71));
	addSewerWall(54.59375, 72.5, 2, false);
	add(entities.sewersWallCornerLeft(42.25, 68.75));
	add(entities.sewersWallCornerLeft(56, 73));
	add(entities.sewersWall2(56, 73));
	add(entities.sewersWall1(58.625, 73));
	add(entities.sewersWall2(61.25, 73));
	add(entities.sewersWall2(63.875, 73));
	add(entities.sewersWall1(66.5, 73));
	add(entities.sewersWall1(68.5625, 73));
	add(entities.sewersWallCornerRight(71.25, 73));
	add(entities.sewersWallCornerRight(71.25, 73));
	//under

	add(entities.sewersCorner4(38, 79.75));
	addSewerWall(38.46875, 79.75, 5, true);
	add(entities.sewersCorner3(41.875, 79.75));
	addSewerWall(41.96875, 81.25, 13, false);
	add(entities.sewersCorner2(42.0625, 90));
	addSewerWall(42.53125, 90.25, 14, true);
	add(entities.sewersCorner1(52.9375, 90));
	addSewerWall(53.03125, 81.25, 13, false);
	add(entities.sewersCorner4(53.125, 79.75));
	addSewerWall(53.59375, 79.75, 22, true);
	add(entities.sewersCorner3(70, 79.75));


	add(entities.sewersBridgeHorizontalSmall(44, 74.75));
	add(entities.sewersBridgeHorizontalSmall(46, 74.75));
	add(entities.sewerUnderwallSmall2(41.8125, 68.375));
	add(entities.sewerUnderwallSmall2(47.78125, 77.67));
	add(entities.sewerUnderwallSmall3(46.3125, 70.625));
	add(entities.sewerUnderwallSmall3(42.96875, 77.67));
	add(entities.sewerUnderwallSmall3(47, 77.67));

	placeInRow(46.34375, 70.625, 19, 0.4375, entities.sewerUnderwallSmall1Col, world, map);
	placeInRow(40.875, 68.375, 13, 0.4375, entities.sewerUnderwallSmall1Col, world, map);
	placeInRow(41.65625, 77.67, 3, 0.4375, entities.sewerUnderwallSmall1, world, map);
	placeInRow(47.03125, 77.67, 14, 0.4375, entities.sewerUnderwallSmall1, world, map);
	placeInRow(74, 10.625, 32, 0.4375, entities.sewerUnderwallSmall1, world, map);


	add(entities.sewersLadder3(49.8125, 77.667));
	add(entities.ladderInteractible(49.40625, 77.625)).trigger = (_, client) => teleportTo(client, 49.375, 80);
	add(entities.ladderInteractible(49.40625, 78.875)).trigger = (_, client) => teleportTo(client, 49.375, 76.75);

	add(entities.sewersBed5(50.9375, 85.375));
	add(entities.sewersBed4(50.21875, 86.625));

	add(entities.neonRusty1(50.75, 71));
	add(entities.neonRusty1(57.875, 73));
	add(entities.neonRusty1off(66.5, 73));
	add(entities.neonRusty2(42.15625, 85));
	add(entities.neonRusty3(52.8125, 85));
	add(entities.neonRusty1(43.5625, 68.7917));

	add(entities.sewersBridgeVerticalShort(51.9375, 50.7084));

	//wall corners
	add(entities.collider1x1nofly(37.4375, 59));
	add(entities.collider1x1nofly(34.5625, 63));
	add(entities.collider1x1nofly(94.5625, 56));
	add(entities.collider1x1nofly(97.46875, 83));
	add(entities.collider1x1nofly(72.4375, 84));
	add(entities.collider1x1nofly(69.5625, 67));
	add(entities.collider1x1nofly(69.5625, 77));
	add(entities.collider1x1nofly(69.5625, 63));
	add(entities.collider1x1nofly(69.5625, 53));
	add(entities.collider1x1nofly(72.4375, 56));
	add(entities.collider1x1nofly(63.375, 49));
	add(entities.collider1x1nofly(58.625, 49));
	add(entities.collider1x1nofly(52.4375, 53));
	add(entities.collider1x1nofly(49.5625, 59));
	add(entities.collider1x1nofly(37.4375, 77));
	add(entities.collider1x1nofly(41.4375, 77));
	add(entities.collider1x1nofly(41.4375, 87));
	add(entities.collider1x1nofly(52.5625, 87));
	add(entities.collider1x1nofly(52.5625, 77));
	add(entities.collider1x1nofly(61.4375, 94));

	//borders
	add(entities.collider125x4(24.4375, 48));
	add(entities.collider125x4(24.4375, 52));
	add(entities.collider125x2(24.4375, 56));
	add(entities.collider125x3(36.5, 26.834));
	add(entities.collider125x4(36.5, 31.375));

	add(entities.collider125x4(62.5, 28.84));
	add(entities.collider2x1nofly(63.5, 27.96));
	add(entities.collider1x3(63.90625, 28.5));

	add(entities.collider125x4(62.5, 84));
	add(entities.collider125x4(62.5, 32));
	add(entities.collider125x1(62.5, 35.5));
	add(entities.collider125x4(52.5, 44));
	add(entities.collider125x3(52.5, 47.375));
	add(entities.collider125x4(49.1875, 43.709));
	add(entities.collider125x3(49.1875, 47.375));
	add(entities.collider4x1(45.78125, 55.5834));
	add(entities.collider125x1(49.1875, 51.75));
	add(entities.collider125x4(49.1875, 52.584));
	add(entities.collider125x2(52.4375, 51.75));
	add(entities.collider125x4(72.4375, 47));
	add(entities.collider125x4(72.4375, 51));
	add(entities.collider125x4(72.4375, 55));
	add(entities.collider125x4(94.0625, 44.709));
	add(entities.collider125x4(94.0625, 47.25));
	add(entities.collider125x4(94.0625, 51.25));
	add(entities.collider125x4(94.0625, 55));
	add(entities.collider125x2(40.0625, 27.5));
	add(entities.collider125x3(40.0625, 31.375));
	add(entities.collider125x1(45.0625, 55.584));
	add(entities.collider125x1(45.0625, 55.584));
	add(entities.collider1x4nofly(39.6875, 69));
	add(entities.collider1x1nofly(46, 70));
	add(entities.collider125x1(42.1875, 77));
	add(entities.collider1x3(59.09375, 33.542));
	add(entities.collider125x3(58.0625, 44.375));
	add(entities.collider125x2(69.0625, 44.34));
	add(entities.collider125x4(69.0625, 46.625));
	add(entities.collider125x3(69.0625, 50));
	add(entities.collider4x1(35, 55.584));
	add(entities.collider2x1(38.5625, 55.584));
	add(entities.collider05wide(35.625, 37.75));
	add(entities.collider05wide(36.46875, 37.75));
	add(entities.collider05wide(37, 37.75));
	add(entities.collider125x3(63.46875, 43.209));
	add(entities.collider1x1(34.5625, 57.0417));
	add(entities.collider125x3(35.3125, 47.375));
	add(entities.collider1x1(34.75, 49.375));
	add(entities.collider125x3(32, 47.375));
	add(entities.collider1x2(24.4375, 46.834));
	add(entities.collider125x4(58.0625, 43.4584));
	add(entities.collider125x3(72.4375, 44.709));
	add(entities.collider125x3(69.0625, 43.334));
	add(entities.collider125x4(69.0625, 46.667));
	add(entities.collider125x3(69.0625, 50));
	add(entities.collider1x1(24.4375, 45.17));
	add(entities.collider1x3(59.59375, 31.75));
	add(entities.collider1x1(74.65625, 45));
	add(entities.collider3x2nofly(37, 27.25));
	add(entities.collider1x2nofly(40, 27.25));
	add(entities.collider4x1(79, 45));
	add(entities.collider2x1(83, 45));
	add(entities.collider2x1(77.5, 45));
	add(entities.collider2x1(47, 32));
	add(entities.collider125x2(46.0625, 72.875));
	add(entities.collider125x2(42.5, 72.875));
	add(entities.collider3x075(46.0625, 72.75));
	add(entities.collider3x075(49.0625, 72.75));
	add(entities.collider3x075(52.0625, 72.75));
	add(entities.collider3x075(41, 72.75));
	add(entities.collider3x075(38, 72.75));
	add(entities.collider1x1(45.5625, 56));
	add(entities.collider125x2(35.3125, 45.625));
	add(entities.collider1x1(35.3125, 43.709));
	add(entities.collider1x1(35.3125, 44.25));
	add(entities.collider1x1(36, 44));
	add(entities.collider125x1(46.0625, 77));
	add(entities.collider1x2(42.6875, 77.709));
	add(entities.collider1x3nofly(45.46875, 69.625));

	add(entities.barrel2blue(55.40625, 73.625));
	add(entities.lanternOn(37.96875, 73.167));

	add(entities.sewerPipeVS(33.15625, 48));
	add(entities.sewerPipeV(33.15625, 49.25));
	add(entities.sewerPipeV(33.15625, 50.125));
	add(entities.sewerPipeV(33.15625, 51));
	add(entities.sewerPipeV(33.15625, 51.875));
	add(entities.sewerPipeV(33.15625, 52.75));
	add(entities.sewerPipeV(33.15625, 53.625));
	add(entities.sewerPipeVNoL(33.15625, 54.5));
	add(entities.sewerPipeVNoL(33.15625, 55.375));
	add(entities.sewerPipeVNoL(33.15625, 56.25));
	add(entities.sewerPipeVS(53.65625, 32));
	add(entities.sewerPipeV(53.65625, 33.25));
	add(entities.sewerPipeV(53.65625, 34.125));
	add(entities.sewerPipeV(53.65625, 35));
	add(entities.sewerPipeV(53.65625, 35.875));
	add(entities.sewerPipeV(53.65625, 36.75));
	add(entities.sewerPipeTR(45.125, 32));
	add(entities.sewerPipeH(46.75, 32));
	add(entities.sewerPipeH(47.9375, 32));
	add(entities.sewerPipeTL(49.15625, 32));
	add(entities.sewerPipeVS(59.40625, 45));
	add(entities.sewerPipeV(59.40625, 46.25));
	add(entities.sewerPipeV(59.40625, 47.125));
	add(entities.sewerPipeV(59.40625, 48));
	add(entities.sewerPipeTR(62.21875, 45));
	add(entities.sewerPipeH(63.875, 45));
	add(entities.sewerPipeH(65.09375, 45));
	add(entities.sewerPipeH(66.3125, 45));
	add(entities.sewerPipeH(67.53125, 45));
	add(entities.sewerPipeH(68.75, 45));
	add(entities.sewerPipeVS(74.4375, 45));
	add(entities.sewerPipeV(74.4375, 46.25));
	add(entities.sewerPipeV(74.4375, 47));
	add(entities.sewerPipeVEnd(74.4375, 47.875));
	add(entities.sewerPipeVT(74.4375, 46.67));
	add(entities.sewerPipeVT(53.65625, 36.292));

	add(entities.sewerPipeBig(64.96875, 27));
	add(entities.sewerPipeBigWater(64.96875, 27));

	add(entities.sewerPipeTR(77.09375, 45));
	add(entities.sewerPipeH(78.75, 45));
	add(entities.sewerPipeH(79.96875, 45));
	add(entities.sewerPipeH(81.1875, 45));
	add(entities.sewerPipeH(82.40625, 45));
	add(entities.sewerPipeH(83.625, 45));
	add(entities.sewerPipeTL(84.875, 45));
	add(entities.sewerPipeTL(36, 44));

	add(entities.deadSpritebot1(22.28125, 45.125));
	add(entities.deadSpritebot2(22.28125, 44.917));
	add(entities.deadSpritebotHead(24.1875, 45.375));
	add(entities.screwdriver(22.9375, 45.75));
	add(entities.blowtorch(24.4375, 45.5));
	add(entities.bloodfloor3(21.84375, 44.917));


	add(entities.trashbottlebroken1(27.031, 60.375));
	add(entities.trashbottlebroken1(95.563, 59.125));
	add(entities.trashbottlebroken2(94.531, 47.250));
	add(entities.trashbottlebroken2(62.500, 39.125));
	add(entities.trashbottlebroken3(36.594, 27.125));
	add(entities.trashbottlebroken4(39.781, 46.250));
	add(entities.trashbottlebroken5(67.594, 60.125));
	add(entities.trashbottle2(81.625, 41.250));
	add(entities.trashbottlebroken1(47.594, 73.125));
	add(entities.trashbottlebroken2(47.313, 73.250));
	add(entities.trashbottlebroken3(48.438, 99.125));
	add(entities.trashbottlebroken4(97.563, 82.125));
	add(entities.whiskey1(75.344, 48.750));
	add(entities.trashbottlebroken5(60.594, 4.125));

	//const w1 = 2.625;
	//add(entities.sewersWallCornerLeft(34.5, 27));
	add(entities.sewersCorner4(37.0313, 40.5));
	addSewerWall(37.5, 40.5, 30);
	add(entities.sewersCorner3(59.9063, 40.5));
	placeInColumn(66.90625, 28.25, 4, 0.75, entities.sewersSide, world, map);
	placeInColumn(66.90625, 31.25, 10, 0.75, entities.sewersSideNoCol, world, map);
	placeInColumn(66.90625, 37.59, 5, 0.75, entities.sewersSide, world, map);
	add(entities.sewersWall2(65.6875, 27));
	add(entities.sewersWallCornerRight(68.063, 27));
	add(entities.sewersCorner4(63, 40.5));
	addSewerWall(63.375, 40.5, 5);
	add(entities.sewersCorner1(66.813, 40.25));
	add(entities.collider1x1nofly(78.40625, 19));
	add(entities.collider1x1nofly(82.59375, 19));
	add(entities.collider1x1nofly(78.40625, 27.125));
	add(entities.collider1x1nofly(82.59375, 27.125));

	const m5 = 68;
	const m6 = 2;
	const m7 = 29;
	add(entities.sewersLowerShadow(65, 27));
	add(entities.sewersWallLower(65, 27));
	addLowerWall(66, 27);
	addLowerWall2(m5, m7);
	addLowerWall2(m5 + m6, m7);
	addLowerWall2(m5 + m6 * 2, m7);
	addLowerWall2(m5 + m6 * 3, m7);
	addLowerWall2(m5 + m6 * 4, m7);
	addLowerWall2(m5 + m6 * 5, m7);
	addLowerWall2(84, m7);
	addLowerWall2(86, m7);

	add(entities.sewerUnderwall3(64, 29));

	const m1 = 75;
	const m2 = 11;
	add(entities.sewersWall2(m1, m2));
	add(entities.sewersWall1(m1 + w1, m2));
	add(entities.sewersWall2(m1 + w1 * 2, m2));
	add(entities.sewersWall1(m1 + w1 * 3, m2));
	add(entities.sewersWall1(m1 + w1 * 3, m2));
	add(entities.sewersWall1(m1 + w1 * 4, m2));
	add(entities.sewersWall2(m1 + w1 * 5, m2));
	add(entities.sewersWall2(m1 + w1 * 6, m2));
	add(entities.sewersWall2(m1 + w1 * 6, m2));
	add(entities.sewersWall1(92.40625, m2));
	add(entities.sewersWallCornerRight(95.09375, m2));

	add(entities.sewersWall2(84, m2));
	add(entities.sewersWall2(86, m2));

	addSewerWall(78.9375, 23, 10, false);
	addSewerWall(83.0625, 23, 10, false);

	add(entities.sewersCorner1(86.84375, 36.25));
	add(entities.sewersCorner2(83.15625, 29.25));
	/*
	add(entities.sewersCorner1(86.84375, 40.25));

	add(entities.sewersCorner1(86.84375, 40.25));
	add(entities.sewersCorner1(86.84375, 40.25));

	add(entities.sewersCorner1(86.84375, 40.25));
	add(entities.sewersCorner1(86.84375, 40.25));

	add(entities.sewersCorner1(86.84375, 40.25));
	add(entities.sewersCorner1(86.84375, 40.25));*/
	placeInRow(73.71875, 15.67, 12, 0.4375, entities.sewerUnderwallSmall1, world, map);
	add(entities.sewerUnderwallSmall3(78.96875, 15.67));
	placeInRow(83.03125, 15.67, 12, 0.4375, entities.sewerUnderwallSmall1, world, map);
	add(entities.sewerUnderwallSmall3(83, 15.67));

	addSewerWall(60.1, 5.25, 30, false);

	//add(entities.sewersCorner1(wwwwwwwwwwwwww));


	add(entities.sewersCorner1(66.8125, 40.25));
	add(entities.sewersCorner1(78.84375, 29.25));
	add(entities.sewersCorner3(86.84375, 29.5));
	add(entities.sewersSideTopLower(86.25, 29));
	add(entities.sewersCorner3(78.84375, 21.5));
	add(entities.sewersCorner3(66.8125, 27));
	placeInRow(67.25, 29, 16, 0.75, entities.sewersSideTopLower, world, map); //qqqqqq
	//add(entities.sewersSideTopLower(78.28125, 29));
	placeInRow(83.625, 29, 4, 0.75, entities.sewersSideTopLower, world, map); //qqqqqq
	addSewerWall(86.9375, 31, 8, false);
	add(entities.sewersSide(86.9375, 36.625));
	add(entities.sewersCorner4(83.15625, 21.5));

	add(entities.sewersCorner3(97.84375, 6));
	add(entities.sewersCorner1(87.90625, 21.25));

	add(entities.sewersCorner4(88.09375, 18.5));
	add(entities.sewersCorner1(97.84375, 18.25));
	addSewerWall(88.5625, 18.5, 12, true);
	addSewerWall(83.625, 21.5, 6, true);
	addSewerWall(74.4375, 21.5, 6, true);

	add(entities.sewersCorner4(74, 11));
	add(entities.sewersCorner2(74, 21.25));

	addSewerWall(73.90625, 12.5, 13, false);
	addSewerWall(88, 20, 3, false);
	addSewerWall(97.9375, 7.5, 16, false);

	addSewerWall(67.25, 36.5, 26);
	add(entities.sewersSideTop(86.34375, 36.5));

	add(entities.sewersBridgeHorizontalSmall(80, 13.75));
	add(entities.sewersBridgeHorizontalSmall(82, 13.75));
	add(entities.sewersLadder3(76.46875, 15.67));
	add(entities.ladderInteractible(76.0625, 15.625)).trigger = (_, client) => teleportTo(client, 76.4375, 18);
	add(entities.ladderInteractible(76.0625, 16.875)).trigger = (_, client) => teleportTo(client, 76.4375, 15.375);

	add(entities.sewersSideTop(93.25, 18.5));
	add(entities.sewersVoid(77.84375, 29.5));
	add(entities.sewersVoid(83.15625, 29.5));

	add(entities.sewerUnderwallSmall2(86.09375, 15.67));

	add(entities.collider4x1nofly(88.5, 15.71));
	add(entities.collider4x1nofly(92.5, 15.71));
	add(entities.collider1x1nofly(96.5, 15.71));
	const m4 = 10.46;
	add(entities.collider4x1nofly(74, m4));
	add(entities.collider4x1nofly(78, m4));
	add(entities.collider4x1nofly(82, m4));
	add(entities.collider4x1nofly(86, m4));
	add(entities.collider4x1nofly(90, m4));
	add(entities.collider1x1nofly(93.40625, m4));

	const m8 = 12.71;
	add(entities.collider3x075(73.96875, m8));
	add(entities.collider3x075(76.71875, m8));
	add(entities.collider3x075(83.40625, m8));
	add(entities.collider3x075(85.65625, m8));
	add(entities.collider125x1(78.5, m8));
	add(entities.collider125x1(82.0625, m8));
	add(entities.collider125x2(87.15625, 11.125));

	add(entities.neonRusty1(77, 11));
	add(entities.neonRusty1(84, 11));
	add(entities.neonRusty1(91, 11));
	add(entities.neonRusty1(96, 6));


	add(entities.sewersBed1(93.625, 14.125));
	add(entities.sewersBed3(95.34375, 6.125));
	add(entities.sewersBed5(88.34375, 11.125));
	add(entities.sewersBed6(97.03125, 6.625));
	/*add(entities.neonRusty1());
	add(entities.neonRusty1());
	add(entities.neonRusty1());
	add(entities.neonRusty1());*/

	add(entities.sewersWall2(94.96875, 6));
	add(entities.sewersWall1(96.71875, 6));
	add(entities.sewersCorner4(94.03125, 6));
	addSewerWall(93.9375, 7.5, 6, false);
	add(entities.sewersSideTop(97.375, 18.5));

	if (!DEVELOPMENT) {
		add(entities.noflyarea1x1(66.4375, 29.125));
		add(entities.noflyarea4x4(66.4375, 30.125));
		add(entities.noflyarea4x4(74, 11));
		add(entities.noflyarea4x4(74, 15));
		add(entities.noflyarea4x4(82, 15));
		add(entities.noflyarea4x4(82, 11));
		add(entities.noflyarea4x4(86, 11));
		add(entities.noflyarea4x4(78, 15));
		add(entities.noflyarea4x4(78, 11));
		add(entities.noflyarea4x4(90, 11));
		add(entities.noflyarea1x4(86, 15));
		add(entities.noflyarea4x4(79, 19));
		add(entities.noflyarea4x4(79, 23));
		add(entities.noflyarea4x4(67, 29));
		add(entities.noflyarea4x4(71, 29));
		add(entities.noflyarea4x4(75, 29));
		add(entities.noflyarea4x4(79, 29));
		add(entities.noflyarea4x4(83, 29));
		add(entities.noflyarea4x1(88, 15));
		add(entities.noflyarea1x4(87, 15));
		add(entities.noflyarea4x1(92, 15));
		add(entities.noflyarea2x1(96, 15));
		add(entities.noflyarea4x1(79, 27));
		add(entities.noflyarea4x1(79, 28));
		add(entities.noflyarea4x1(67, 33));
		add(entities.noflyarea4x1(71, 33));
		add(entities.noflyarea4x1(75, 33));
		add(entities.noflyarea4x1(79, 33));
		add(entities.noflyarea4x1(83, 33));
		add(entities.noflyarea4x4(94, 11));
		add(entities.noflyarea4x4(94, 7));
		add(entities.noflyarea4x1(94, 6));
	}

	const addEntities = (entities: ServerEntity[]) => entities.map(add);
	addEntities(createRadroach([
		point(94.74, 11.89),
		point(96.9, 10.38),
		point(97.15, 13.33),
		point(93.46, 13.11),
		point(93.01, 15.26),
		point(86.51, 15.33),
		point(84.01, 13.58),
		point(88.69, 13.64),
		point(90.76, 12.04),
	]));
	addEntities(createRadroach([
		point(96.43, 6.94),
		point(97.44, 8.4),
		point(96.92, 15.01),
		point(95.06, 13.17),
		point(89.36, 14.65),
		point(76.93, 14.46),
		point(78.01, 14.93),
		point(74.86, 15.1),
		point(74.97, 13.56),
		point(77.82, 13.61),
		point(78.49, 14.5),
		point(78.49, 14.5),
		point(85.99, 14.47),
		point(90.33, 13.67),
		point(95.45, 12.61),
		point(95.52, 10.06),
	]));
	/*addEntities(createRadroach([
			aaaa
	]));*/

	add(entities.sewersLadder4(64.46875, 27));
	add(entities.ladderInteractible(63.15625, 27)).trigger = (_, client) => teleportTo(client, 65.296875, 30.5625);
	add(entities.ladderInteractible(64.21875, 29.25)).trigger = (_, client) => teleportTo(client, 62.828125, 28.1875);


	addEntities(createRadroach([
		point(36.4, 40.39),
		point(34.55, 41.01),
		point(34.13, 30.07),
		point(45.72, 30.03),
		point(49.02, 27.81),
		point(60.55, 27.82),
		point(62.43, 25.98),
		point(62.26, 30.44),
		point(60.12, 29.88),
		point(49.91, 30.85),
		point(44.05, 27.75),
		point(42.52, 30.15),
		point(36.51, 30.16),
		point(35.98, 32.07),
		point(34.3, 31.52),
		point(34.35, 38.71),
	]));
	addEntities(createRadroach([
		point(35.58, 46.77),
		point(22.78, 46.54),
		point(24.23, 53.65),
		point(23.28, 62.29),
		point(26.14, 60.67),
		point(34.88, 62.25),
		point(37.33, 60.04),
		point(36.72, 56.98),
		point(40.45, 57.4),
		point(47.89, 57.48),
		point(47.2, 56.77),
		point(50.88, 57.69),
		point(52.01, 62.05),
		point(66.41, 61.8),
		point(69.97, 60.91),
		point(72.3, 64.49),
		point(72.2, 55.96),
		point(70.2, 50.73),
		point(72.29, 47.97),
		point(72.44, 41.67),
		point(80.28, 41.47),
		point(87.24, 44.16),
		point(95.4, 43.67),
		point(97.29, 46.65),
		point(97.16, 42.01),
		point(90.26, 41.45),
		point(83.77, 44.06),
		point(71.24, 42.94),
		point(63.4, 42.56),
		point(62.59, 44.04),
		point(61.87, 39.84),
		point(61.06, 42.15),
		point(58.09, 43.03),
		point(50.99, 42.91),
		point(52.38, 46.91),
		point(50.86, 46.19),
		point(52.36, 41.81),
		point(37.49, 41.7),
		point(34.25, 42.64),
	]));
	//aaaaaaa

	spawnGhoul({
		points: [
			point(64.15625, 61.875),
			point(79.8125, 83),
			point(51.78125, 99),
			point(42.9375, 57.875),
			point(41.875, 41),
			point(51.4375, 28),
			point(55.71875, 42.375),
		],
		map,
		world,
		presenceTime: () => SECOND * 1.75,
		reSpawnTime: () => random(MINUTE * 40, MINUTE * 50),
	});

	const bubble = (x: number, y: number) => {
		const entity = add(entities.sewerBubble(x, y));
		let delay = 5;

		entity.serverUpdate = delta => {
			delay -= delta;

			if (delay < 0) {
				setEntityAnimation(entity, sewerBubbleAnim.sewerBubbleFr);
				delay = random(41, 141, true);
			}
		};
	};
	bubble(27.09, 50.29);
	bubble(32.59, 51.79);
	bubble(28.66, 54.79);
	bubble(37.75, 51.21);
	bubble(41.41, 55.67);
	bubble(45.34, 53.42);
	bubble(48.25, 51.17);
	bubble(54.63, 46);
	bubble(57.56, 48.75);
	bubble(65.16, 45.08);
	bubble(67.94, 49.21);
	bubble(63, 48.29);
	bubble(77.16, 48.58);
	bubble(82.28, 50.63);
	bubble(93.63, 53.08);
	bubble(76.88, 54.71);
	bubble(74.69, 52.88);
	bubble(73.59, 48.79);
	bubble(66, 29.67);
	bubble(63.88, 32.58);
	bubble(65.34, 36.63);
	bubble(59.53, 36.92);
	bubble(56.53, 35.13);
	bubble(52.19, 34.67);
	bubble(42.50, 35.33);
	bubble(39.72, 34.88);
	bubble(37.59375, 32);
	bubble(39.81, 29.13);
	bubble(35, 37);
	bubble(81.719, 23.125);
	bubble(71.594, 29.583);
	bubble(75.844, 31.667);
	bubble(79.750, 32.667);
	bubble(81.156, 30.042);
	bubble(85.063, 32.083);
	bubble(68.281, 32.625);
	bubble(74.750, 17.958);
	bubble(86.313, 12);
	bubble(82.125, 12.417);
	bubble(82.438, 17.833);

	const ctrls = map.controllers;


	ctrls.push(new ctrl.UpdateController(map));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.candy1], 1, pickCandy, undefined, undefined, randomPosition));

	updateSewersMapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateSewersMapSeason;

	return map;
}
