import * as fs from 'fs';
import * as entities from '../../common/entities';
import * as ctrl from '../controllers';
import { random } from 'lodash';
import { rect } from '../../common/rect';
import { TileType, MapType, Holiday, ServerFlags  } from '../../common/interfaces';
import { createServerMap, deserializeMap, snapshotTiles } from '../serverMap';
import { World, goToMap } from '../world';
import { ServerMap, ServerEntity, MapUsage } from '../serverInterfaces';
import { pathTo } from '../paths';
import { addSpawnPointIndicators, pickCandy } from '../mapUtils';
import { createSewersSideWallsMaker, createSignWithText, createHoverVoid } from '../controllerUtils';
import { randomPosition } from '../controllers';
import { teleportTo } from '../playerUtils';
import { setEntityAnimation } from '../entityUtils';
import { bubbletestAnim } from '../../common/entities';
import { SECOND, MINUTE } from '../../common/constants';
import { hasFlag, point } from '../../common/utils';
import { spawnGhoul } from '../serverUtils';
import { placeInRow } from '../mapBuildings';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'sewers4.json'), 'utf8'));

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

function addSeasonalObjects(world: World, map: ServerMap, holiday: Holiday) {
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

export function updateSewersMapSeason(world: World, map: ServerMap, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, holiday);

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

	const addLowerTile = (x: number, y: number, side: number, noCollide?: boolean, ) => {
		if (side === 1 && noCollide) {
			add(entities.sewerUnderwall1NoCollider(x, y));
			//add(entities.sewersLowerShadow(x, y));
		}
		if (side === 2 && noCollide) {
			add(entities.sewerUnderwall2NoCollider(x, y));
			//add(entities.sewersLowerShadow(x, y));
		}
		if (side === 3 && noCollide) {
			add(entities.sewerUnderwall3NoCollider(x, y));
			//add(entities.sewersLowerShadow(x, y));
		}
		if (side === 1 && noCollide === false) {
			add(entities.sewerUnderwall1(x, y));
			//add(entities.sewersLowerShadow(x, y));
		}
		if (side === 2 && noCollide === false) {
			add(entities.sewerUnderwall2(x, y));
			//add(entities.sewersLowerShadow(x, y));
		}
		if (side === 3 && noCollide === false) {
			add(entities.sewerUnderwall3(x, y));
			//add(entities.sewersLowerShadow(x, y));
		}
	};

	//colliders
	add(entities.collider1x2nofly(49.6875, 49.875));
	
	add(entities.collider1x1nofly(36.00, 37.13));
	add(entities.collider1x2nofly(35.66, 46.00));
	add(entities.collider1x1nofly(33.50, 37.13));
	add(entities.collider1x1nofly(32.41, 44.71));
	add(entities.collider1x1nofly(32.41, 47.33));
	add(entities.collider1x1nofly(24.63, 44.96));
	add(entities.collider1x3nofly(24.63, 47.21));
	add(entities.collider1x3nofly(24.63, 50.21));
	add(entities.collider1x3nofly(24.63, 53.21));
	add(entities.collider1x1nofly(24.63, 56.21));
	add(entities.collider1x1nofly(37.44, 59.00));
	add(entities.collider1x1nofly(34.59, 63.00));

	add(entities.collider3x1nofly(37.63, 55.333333333333336));
	add(entities.collider1x1nofly(39.63, 55.88));
	add(entities.collider1x1nofly(39.63, 58.29));
	add(entities.collider1x1nofly(45.41, 58.21));
	add(entities.collider1x1nofly(45.41, 55.71));
	add(entities.collider3x1nofly(45.41, 55.333333333333336));
	add(entities.collider3x1nofly(47.28125, 55.333333333333336));
	//add(entities.collider1x1nofly(49.59, 51.17));
	add(entities.collider1x1nofly(52.63, 40.96));
	add(entities.collider1x1nofly(58.41, 40.96));
	add(entities.collider1x2nofly(58.41, 43.46));
	add(entities.collider1x2nofly(63.63, 43.46));
	add(entities.collider1x1nofly(63.63, 41.13));
	add(entities.collider1x1nofly(69.41, 41.00));
	add(entities.collider1x3nofly(62.66, 27.13));
	add(entities.collider1x3nofly(62.66, 30.13));
	add(entities.collider1x1nofly(62.66, 33.13));
	add(entities.collider1x1nofly(62.38, 33.959));
	add(entities.collider1x3nofly(69.41, 43.4167));
	add(entities.collider1x3nofly(69.41, 46.63));
	add(entities.collider1x3nofly(69.41, 49.67));
	add(entities.collider1x2nofly(69.59, 52.63));
	add(entities.collider105x3nofly(72.4375, 44.834));
	add(entities.collider105x3nofly(72.4375, 47.00));
	add(entities.collider105x3nofly(72.4375, 50.04));
	add(entities.collider105x3nofly(72.4375, 53.04));
	add(entities.collider1x1nofly(72.94, 56.17));
	add(entities.collider1x1nofly(72.44, 55.75));
	add(entities.collider1x1nofly(69.59, 63.00));
	add(entities.collider1x1nofly(72.44, 84.00));
	add(entities.collider105x3nofly(94.0625, 44.834));
	add(entities.collider105x3nofly(94.0625, 47.04));
	add(entities.collider105x3nofly(94.0625, 50.00));
	add(entities.collider105x3nofly(94.0625, 53.00));
	add(entities.collider1x1nofly(94.59, 56.00));
	add(entities.collider1x1nofly(61.44, 94.00));
	add(entities.collider1x1nofly(40.41, 31.13));
	add(entities.collider1x1nofly(33.41, 32.83));
	add(entities.collider1x3nofly(36.63, 26.83));
	add(entities.collider1x2nofly(36.63, 31.13));
	add(entities.collider1x1nofly(35.97, 32.83));
	add(entities.collider1x3nofly(40.41, 26.75));
	add(entities.collider1x1nofly(49.59, 59));

	// add(entities.collider4x4nofly(45.28125, 51.333333333333336));
	// add(entities.collider4x4nofly(41.41, 52.583333333333336));

	// add(entities.collider4x4nofly(37.28125, 51.333333333333336));

	// add(entities.collider4x4nofly(26.63, 53.00));
	// add(entities.collider4x4nofly(26.63, 49.04));

	//add(entities.collider1x4nofly(40.47, 52.63));
	//add(entities.collider4x3nofly(41.28125, 50.88));

	add(entities.collider4x1nofly(73.40625, 46.75));
	add(entities.collider4x1nofly(77.40625, 46.75));
	add(entities.collider4x1nofly(81.40625, 46.75));
	add(entities.collider3x1nofly(85.1875, 46.75));

	add(entities.collider2x1nofly(64.625, 30.875));

	//trash
	add(entities.sewersTrash1(55.00, 28.00));
	add(entities.sewersTrash1(44.00, 29.96));
	add(entities.sewersTrash1(44.78, 42.71));
	add(entities.sewersTrash1(83.97, 42.21));
	add(entities.sewersTrash1(64, 61.46));
	add(entities.sewersTrash1(23.22, 56.00));
	add(entities.sewersTrash1(96.47, 53.79));
	add(entities.sewersTrash1(36.53, 74.71));
	add(entities.sewersTrash1(80.13, 82.67));
	add(entities.sewersTrash1(57.25, 100.29));
	add(entities.sewersTrash2(46.69, 100.17));
	add(entities.sewersTrash2(65.06, 92.00));
	add(entities.sewersTrash2(71.63, 57.58));
	add(entities.sewersTrash2(51.22, 61.13));
	add(entities.sewersTrash2(96.41, 78.38));
	add(entities.sewersTrash2(60.25, 41.79));
	add(entities.sewersTrash2(35.47, 46.25));
	add(entities.sewersTrash2(61.66, 31.25));
	add(entities.sewersTrash2(50.06, 27.83));
	add(entities.sewersTrash2(34.38, 28.71));
	add(entities.sewersTrash2(60.59, 10.17));
	//add(entities.sewersTrash1(42.56, 50.96));
	//add(entities.sewersTrash1(55.75, 48.67));
	//add(entities.sewersTrash1(81.25, 49.79));
	//add(entities.sewersTrash1(90.25, 51.96));
	//add(entities.sewersTrash1(67.66, 50.13));

	//lights
	add(entities.neon1(54.03125, 27.5));
	add(entities.neon1(35.00, 27.50));
	add(entities.neonOff(40.00, 41.50));
	add(entities.neon1(74.00, 41.50));
	add(entities.neon1(94.00, 41.50));
	add(entities.neon1(84.00, 41.50));
	add(entities.neon1(89.00, 81.50));
	add(entities.neon1(65.00, 91.50));
	add(entities.neon1(44.00, 99.50));
	add(entities.neon1(31.00, 60.50));
	add(entities.neonOff2(23.13, 47.00));
	add(entities.neon2(36.13, 74.00));
	add(entities.neon2(71.13, 70.00));
	add(entities.neon2(61.13, 6.00));
	add(entities.neon3(61.78125, 21.00));
	add(entities.neon3(51.72, 57.50));
	add(entities.neon3(96.75, 63.00));

	add(createSignWithText(30, 60, 'Harbor', `Harbor`, entities.sewerSign));
	add(createSignWithText(43, 99, 'Waste dump', `Waste dump`, entities.sewerSign));
	add(createSignWithText(89.75, 81, 'Park', `Park`, entities.sewerSign));
	add(createSignWithText(95.5, 41, 'Lake', `Lake`, entities.sewerSign));
	add(createSignWithText(62.40625, 4, 'Hill', `Hill`, entities.sewerSign));
	add(createSignWithText(46.5, 27, 'Spawn', `Spawn`, entities.sewerSign));

	//Spawn upper
	add(entities.sewersLadder(47.5, 27));
	add(entities.triggerManhole(47.5, 26.625)).trigger = (_, client) => goToMap(world, client, '', 'manhole1');

	add(entities.sewersWall1(61.5, 4));
	add(entities.sewersWallCornerLeft(61.5, 4));
	add(entities.sewersWallCornerRight(64.125, 4));

	addSewerWall(60.1, 4.25, 30, false);
	addSewerWall(62.97, 4.25, 31, false);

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

	add(entities.sewerPipe3(63.5, 29));
	add(entities.sewerPipe2(63.5, 29));
	add(entities.sewerPipe1a(63.5, 30));
	add(entities.sewerPipe2(63.5, 30.25));
	add(entities.sewerPipe1b(63.5, 31.25));
	add(entities.sewerPipe1water(63.5, 31.25));

	addLowerWall(64, 27);
	addLowerWall(66, 27);

	addSewerWall(33.1, 27.25, 24, false);

	addLowerWall(38, 27);
	addLowerWall(40, 27);
	addLowerTile(34, 33, 1, true);
	addLowerTile(35, 33, 2, true);
	addLowerTile(36, 33, 2, true);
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
	addLowerTile(56, 32, 2, true);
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

	addLowerTile(37, 44, 1, false);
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
	addLowerTile(76, 45, 2, false);
	addLowerTile(77, 45, 2, false);
	addLowerTile(78, 45, 2, false);
	addLowerTile(79, 45, 2, false);
	addLowerTile(80, 45, 2, false);
	addLowerTile(81, 45, 2, false);
	addLowerTile(82, 45, 2, false);
	addLowerTile(83, 45, 2, false);
	addLowerTile(84, 45, 2, false);
	addLowerTile(85, 45, 2, false);
	addLowerTile(86, 45, 2, false);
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

	add(entities.sewerPipeAlt1aW(46.15625, 32.125));
	add(entities.sewerPipeAlt1bW(47.59375, 33.125));
	add(entities.sewerPipeAlt1bW(48.8125, 33.125));
	add(entities.sewerPipeAlt1cW(50.03125, 32.125));

	//add(entities.sewerPipeAlt2a(55, 33.459));
	//add(entities.sewerPipeAlt2b(55.125, 34.75));
	add(entities.sewerPipeAlt2c(55.125, 35.417));
	add(entities.sewerPipeAlt2b(55.125, 36.542));
	add(entities.sewerPipeAlt2b(55.125, 37.417));
	add(entities.sewerPipeAlt2b(55.125, 38.292));
	add(entities.caveCover(54.5, 39));

	add(entities.sewersBridgeVertical(35.5, 33.042));
	add(entities.sewersBridgeVertical(35.5, 35.333333333333336));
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
	addSewerWall(66.91, 27.25, 18, false);
	add(entities.sewersWall2(65.438, 27));
	add(entities.sewersWallCornerRight(68.063, 27));
	add(entities.sewersCorner4(63, 40.5));
	addSewerWall(63.375, 40.5, 5);
	add(entities.sewersCorner1(66.813, 40.25));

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

	//add(entities.sewerPipeAlt1a(63.188, 46.292));
	//add(entities.sewerPipeAlt1b(64.625, 47.25));
	//add(entities.sewerPipeAlt1b(65.844, 47.25));
	//add(entities.sewerPipeAlt1b(67.063, 47.25));
	//add(entities.sewerPipeAlt1b(68.28125, 47.25));
	//add(entities.sewerPipeAlt1b(69.5, 47.25));

	//add(entities.sewerPipeAlt2a(60.5, 46.459));
	//add(entities.sewerPipeAlt2b(60.63, 47.75));
	//add(entities.sewerPipeAlt2b(60.63, 48.625));
	//add(entities.sewerPipeAlt2b(60.63, 49.5));
	add(entities.caveCover(60, 50));
	add(entities.caveCover(60, 51));

	add(entities.sewersBridgeVertical(51.938, 48.0417));

	add(entities.sewerPipeAlt1c2(36.72, 46.084));
	add(entities.collider1x1nofly(37.03125, 45.875));

	add(entities.sewersCorner4(59.188, 51.5));
	addSewerWall(59.63, 51.5, 6);
	add(entities.sewersCorner3(63.813, 51.5));
	addSewerWall(63.91, 51.88, 5, false);
	add(entities.sewersCorner2(64, 55.5));
	addSewerWall(64.25, 55.75, 8);
	add(entities.sewersCorner3(70, 55.75));
	addSewerWall(70.1, 56.25, 5, false);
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
	addSewerWall(52.91, 56.25, 5, false);
	addSewerWall(53.313, 55.75, 8);
	add(entities.sewersCorner1(59, 55.5));
	addSewerWall(59.1, 52, 5, false);

	add(entities.sewersRail3(59.1875, 32.00));
	add(entities.sewersRail2(42.00, 32.00));
	add(entities.sewersRail1(43.5, 32.00));
	add(entities.sewersRail1(48.00, 32.00));
	add(entities.sewersRail2(52.00, 32.00));
	add(entities.sewersRail1(57.00, 32.00));

	add(entities.sewersRailNo(56.21875, 32.00));
	add(entities.sewersRailNo(52.75, 32.00));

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
	add(entities.sewersRail3(81.65625, 45));
	add(entities.sewersRail2(84.5625, 45));
	add(entities.sewersRail1(86.0625, 45));
	add(entities.sewersRail3(88.25, 45));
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
	addSewerWall(50.1, 62, 5, false);
	add(entities.sewersCorner2(50.19, 65.25));
	addSewerWall(50.63, 65.5, 26);
	add(entities.sewersCorner3(70, 65.5));
	addSewerWall(37.91, 62, 15, false);
	addSewerWall(37.91, 80, 25, false);
	add(entities.sewersSide(37.90625, 98.375));

	addSewerWall(22.1, 45.25, 27, false);
	add(entities.sewersCorner2(22.19, 65.25));
	addSewerWall(22.44, 65.5, 17);
	add(entities.sewersCorner3(35, 65.5));

	add(entities.sewersCorner4(73, 58.5));
	addSewerWall(73.375, 58.5, 29);
	add(entities.sewersCorner3(95, 58.5));
	addSewerWall(95.1, 58.75, 30, false);
	addSewerWall(97.94, 41.25, 60, false);

	//Spawn bottomleft
	add(entities.sewersLadder(41.94, 99));
	add(entities.triggerManhole(41.94, 98.625)).trigger = (_, client) => goToMap(world, client, '', 'manhole-bottomleft');

	add(entities.sewersWall2(41.94, 99));
	add(entities.sewersWall2(39.313, 99));
	add(entities.sewersWallCornerLeft(39.3125, 99));
	add(entities.sewersWall1(44.56, 99));
	add(entities.sewersWallCornerRight(60.25, 99.00));
	add(entities.sewersWall1(47.16, 99.00));
	add(entities.sewersWall2(49.78, 99.00));
	add(entities.sewersWall2(52.38, 99.00));
	add(entities.sewersWall1(55.03, 99.00));
	add(entities.sewersWall1(57.63, 99.00));

	add(entities.sewersWallCornerLeft(60.50, 91.00));
	add(entities.sewersWall2(60.50, 91.00));
	add(entities.sewersWall1(63.13, 91.00));
	add(entities.sewersWall1(65.75, 91.00));
	add(entities.sewersWall2(68.38, 91.00));
	add(entities.sewersWallCornerRight(71.25, 91.00));
	add(entities.sewersWall2(68.63, 91.00));

	addSewerWall(59.1, 91.25, 11, false);

	addSewerWall(35.1, 66, 51, false);
	add(entities.sewersCorner2(35.19, 104.25));
	addSewerWall(35.66, 104.5, 35);
	add(entities.sewersCorner1(61.813, 104.25));

	//Spawn bottomright
	add(entities.sewersWallArc(84.84375, 81));
	add(entities.graffitiA1(75, 81));

	add(entities.sewersLadder(91, 81));
	add(entities.triggerManhole(91, 80.625)).trigger = (_, client) => goToMap(world, client, '', 'manhole-bottomright');

	addSewerWall(70.1, 66, 10, false);
	addSewerWall(70.1, 80.25, 15, false);
	addSewerWall(72.91, 58.75, 30, false);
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
	addSewerWall(72.91, 87, 13, false);
	add(entities.sewersCorner1(72.813, 96.25));
	addSewerWall(62.44, 96.5, 14);
	add(entities.sewersCorner4(62, 96.5));
	addSewerWall(61.91, 97, 10, false);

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

	add(entities.sewerPipeAlt2a(76, 46.459));
	add(entities.sewerPipeAlt2b(76.13, 47.75));
	add(entities.sewerPipeAlt2c(76.13, 48.375));
	add(entities.sewerPipeAlt2b(76.13, 49.5));
	add(entities.sewerPipe1water(75.28, 50.5));

	add(entities.sewerPipeAlt1a2(81.84375, 47.0834));
	add(entities.sewerPipeAlt1b(83.28125, 47.25));
	add(entities.sewerPipeAlt1b(84.5, 47.25));
	add(entities.sewerPipeAlt1b(85.71875, 47.25));
	add(entities.sewerPipeAlt1c2(86.9375, 47.0834));

	//add(entities.collider1x3nofly(84.5625, 46.5));
	//add(entities.collider1x2nofly(84.5625, 49.375));
	//add(entities.collider3x1nofly(85.5625, 50.625));
	//add(entities.collider3x1nofly(88.5625, 50.625));
	//add(entities.collider3x1nofly(91.53125, 50.625));

	add(entities.collider1x1nofly(36.0625, 46));
	add(entities.collider1x3nofly(36.0625, 47));
	//add(entities.collider3x2nofly(36.375, 49.625));
	//add(entities.collider3x2nofly(39.375, 49.625));
	//add(entities.collider3x2nofly(42.375, 49.625));
	//add(entities.collider3x2nofly(45.375, 49.625));
	//add(entities.collider3x2nofly(47.625, 49.625));

	add(entities.collider1x1nofly(61.688, 57.458));
	add(entities.collider2x1nofly(35.063, 49.4));
	add(entities.collider2x4nofly(74.969, 47.125));
	add(entities.collider4x1nofly(81.063, 46.625));
	add(entities.collider4x1nofly(77.094, 46.333));
	add(entities.collider4x1nofly(73.156, 46.375));

	add(entities.lanternOn(70.625, 54.125));
	add(entities.collider1x1(70.1875, 53.625));
	add(entities.lanternOn(63.15625, 41.5));
	add(entities.collider1x1(62.625, 40.875));
	add(entities.sewersCorner1a(60, 27));
	add(entities.sewersCorner3(66.8125, 27));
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


	add(entities.neonOff(44, 27.5));
	add(entities.neon1(51.5, 41.5));
	add(entities.neonOff(28.8125, 45.5));
	add(entities.neon2(23.125, 63.25));
	add(entities.neonOff2(38.59375, 87));
	add(entities.neonOff3(34.25, 102));
	add(entities.neonOff(53.375, 99.5));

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
	hvoid(67, 28, 14, false);
	hvoid(58, 92, 8, false);
	hvoid(35, 105.75, 28, true);

	hvoid(39.75, 70, 4, false);
	hvoid(46.5, 70, 2, false);
	hvoid(40.875, 81, 11, false);
	hvoid(53.125, 81, 11, false);
	hvoid(54.6875, 72, 2, false);

	hvoid(39, 91.5, 14, true);

	add(entities.collider1x1nofly(52.5625, 77));
	add(entities.collider1x1nofly(37.4375, 77));
	add(entities.collider1x1nofly(41.4375, 77));
	add(entities.collider1x1nofly(41.4375, 87.5));
	add(entities.collider1x1nofly(52.5625, 87.5));
	add(entities.collider1x1nofly(69.5625, 77));


	add(entities.sewersVoid(38, 73));
	add(entities.sewersVoid(69, 73));
	add(entities.sewersVoid(73, 81));
	add(entities.sewersVoid(94, 81));
	add(entities.sewersVoidThin(25, 60));
	add(entities.sewersVoidThin(34, 60));
	add(entities.sewersVoidThin(37.03125, 41));
	add(entities.sewersVoidThin(58.90625, 41));
	add(entities.sewersVoidThin(63, 41));
	//489 void entities total

	add(entities.sewersPlatform1(36.00, 45.875));
	add(entities.sewersPlatform1(43.00, 45.875));
	add(entities.sewersPlatform1(37.00, 45.875));
	add(entities.sewersPlatform1(38.00, 45.875));
	add(entities.sewersPlatform1(40.00, 45.875));
	add(entities.sewersPlatform2(41.00, 45.875));
	add(entities.sewersPlatform2(39.00, 45.875));
	add(entities.sewersPlatform2(42.00, 45.875));
	add(entities.sewersPlatform2(44.00, 45.875));
	add(entities.sewersPlatform1(45.00, 45.875));
	add(entities.sewersPlatform1(46.00, 45.875));
	add(entities.sewersPlatform2(47.00, 45.875));
	add(entities.sewersPlatform1(48.00, 45.875));
	add(entities.sewersPlatform2(49.00, 45.875));
	add(entities.sewersLadder2(45.50, 46.083333333333336));
	add(entities.ladderInteractible(45.09375, 43.75)).trigger = (_, client) => teleportTo(client, 45.75, 46.75);
	add(entities.ladderInteractible(45.09375, 45.375)).trigger = (_, client) => teleportTo(client, 45.75, 43.5);

	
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

	add(entities.sewersPlatform1(88.00, 46.875));
	add(entities.sewersPlatform1(85.00, 46.875));
	add(entities.sewersPlatform2(86.00, 46.875));
	add(entities.sewersPlatform2(87.00, 46.875));
	add(entities.sewersPlatform2(89.00, 46.875));
	add(entities.sewersPlatform1(90.00, 46.875));
	add(entities.sewersPlatform1(91.00, 46.875));
	add(entities.sewersPlatform2(92.00, 46.875));
	add(entities.sewersPlatform1(93.00, 46.875));
	add(entities.sewersPlatform2(94.00, 46.875));
	add(entities.sewersLadder2(90, 47.0417));
	add(entities.ladderInteractible(89.59375, 44.75)).trigger = (_, client) => teleportTo(client, 89.75, 47.75);
	add(entities.ladderInteractible(89.59375, 46.375)).trigger = (_, client) => teleportTo(client, 89.75, 44.5);
	//add(entities.collider3x1nofly(85.40625, 46.75));

	add(entities.sewerPipeAlt2aW(60.50, 45.13));
	add(entities.sewerPipeAlt2bW(60.5, 46.42));
	add(entities.sewerPipeAlt2bW(60.5, 47.29));
	add(entities.sewerPipeAlt2bW(60.5, 48.17));
	add(entities.sewerPipeAlt1aW(63.19, 45.13));
	add(entities.sewerPipeAlt1bW(64.63, 46.13));
	add(entities.sewerPipeAlt1bW(65.84375, 46.13));
	add(entities.sewerPipeAlt1bW(67.0625, 46.13));
	add(entities.sewerPipeAlt1bW(68.28125, 46.13));
	add(entities.sewerPipeAlt1bW(69.5, 46.13));
	add(entities.sewersBridgeVerticalShorter(51.9375, 50.709));
	add(entities.sewerPipeAlt2aW(55.00, 32.13));
	add(entities.sewerPipeAlt2bW(55, 33.42));


	add(entities.collider1x1nofly(63.3125, 44.84));
	add(entities.collider1x1nofly(63.3125, 45.417));
	add(entities.collider2x1nofly(62, 46.5417));
	add(entities.collider1x2nofly(61.875, 44.834));
	add(entities.collider1x1nofly(54.4375, 34.5));
	add(entities.collider1x1nofly(59.40625, 44.834));

	add(entities.collider1x2nofly(44.84375, 31.875));
	add(entities.collider1x2nofly(50.34375, 31.875));
	add(entities.collider3x1nofly(46.25, 31.875));
	add(entities.collider1x1nofly(48.9375, 31.875));
	add(entities.collider1x1nofly(45.8125, 33.542));
	add(entities.collider1x1nofly(49.375, 33.542));
	add(entities.collider1x1nofly(46.25, 32.417));
	add(entities.collider1x1nofly(48.9375, 32.417));

	add(entities.graffitiA3(88.75, 46.625));

	add(entities.lanternOn(38.9375, 48.25));
	add(entities.sewersBed3(37.8125, 46.125));
	add(entities.sewersBed6(36.78125, 46.875));

	add(entities.sofa2(92.09375, 47));

	add(entities.collider1x3nofly(35.0625, 43.834));
	add(entities.collider1x2nofly(35.0625, 46));

	add(entities.collider1x1nofly(53.90625, 31.875));
	add(entities.collider1x1nofly(55.125, 31.875));

	add(entities.sewersBed4(81.75, 41));
	add(entities.bottle1(81.9375, 42));


	add(entities.sewerPipeAlt2aW(34.375, 48.125));
	add(entities.sewerPipeAlt2bW (34.375, 49.375));
	add(entities.sewerPipeAlt2bW (34.375, 50.25));
	add(entities.sewerPipeAlt2bW (34.375, 51.125));
	add(entities.sewerPipeAlt2bW (34.375, 52));
	add(entities.sewerPipeAlt2bW (34.375, 52.875));
	add(entities.sewerPipeAlt2bW (34.375, 53.75));
	add(entities.sewerPipeAlt2bWnocol (34.375, 54.625));
	add(entities.sewerPipeAlt2bWnocol (34.375, 55.5));
	add(entities.sewerPipeAlt2bWnocol (34.375, 56.375));
	add(entities.sewersVoidThin(33, 60));

	add(entities.collider1x1nofly(33.28125, 47.83));
	add(entities.collider1x1nofly(34.50, 47.83));
	//add(entities.collider3x3nofly(30.50, 51.00));
	//add(entities.collider3x3nofly(30.50, 54.00));
	//add(entities.collider3x1nofly(30.50, 50.00));
	add(entities.collider1x2nofly(32.50, 48.00));
	add(entities.collider1x1nofly(33.28125, 56.00));
	add(entities.collider1x1nofly(34.5625, 57.00));
	add(entities.collider4x1nofly(34.50, 55.34));
	//add(entities.collider2x3nofly(35.38, 52.50));
	//add(entities.collider2x3nofly(35.38, 50.00));

	add(entities.collider105x3nofly(49.1875, 43.834));
	add(entities.collider105x2nofly(49.1875, 46.625));
	add(entities.collider105x2nofly(49.1875, 48.333));
	add(entities.collider105x3nofly(49.1875, 51.75));
	add(entities.collider105x2nofly(49.1875, 54.334));
	add(entities.collider105x3nofly(52.34375, 43.084));
	add(entities.collider105x2nofly(52.34375, 46));
	add(entities.collider105x2nofly(52.4375, 51.875));

	add(entities.sewersWallCornerLeft(39.3125, 73));
	add(entities.sewersWall1(39.3125, 73));
	add(entities.sewersWallCornerRight(42, 73));
	add(entities.sewersCorner4(40.9375, 68.75));
	addSewerWall(40.84375, 69.25, 5, false);
	add(entities.sewersCorner3(46.3125, 68.75));
	addSewerWall(46.40625, 69.25, 2, false);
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
	addSewerWall(54.59375, 71.5, 2, false);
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
	addSewerWall(41.96875, 80.25, 13, false);
	add(entities.sewersCorner2(42.0625, 90));
	addSewerWall(42.53125, 90.25, 14, true);
	add(entities.sewersCorner1(52.9375, 90));
	addSewerWall(53.03125, 80.25, 13, false);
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

	placeInRow(46.34375, 70.625, 19, 0.4375, entities.sewerUnderwallSmall1, world, map);
	placeInRow(40.875, 68.375, 13, 0.4375, entities.sewerUnderwallSmall1, world, map);
	placeInRow(41.65625, 77.67, 3, 0.4375, entities.sewerUnderwallSmall1, world, map);
	placeInRow(47.03125, 77.67, 14, 0.4375, entities.sewerUnderwallSmall1, world, map);

	add(entities.collider1x1nofly(42.40625, 77));
	add(entities.collider1x1nofly(42.625, 76));
	add(entities.collider1x2nofly(46.40625, 76));

	add(entities.collider4x1nofly(50.21875, 72.125));
	add(entities.collider3x1nofly(47.375, 72.125));
	add(entities.collider1x2nofly(46.40625, 72.875));
	add(entities.collider1x2nofly(42.625, 72.875));
	add(entities.collider2x1nofly(41.09375, 72.125));

	add(entities.collider1x2nofly(42.6875, 76.25));
	add(entities.collider1x2nofly(46.40625, 77.67));

	add(entities.sewersLadder3(49.8125, 79.5));
	add(entities.ladderInteractible(49.40625, 77.75)).trigger = (_, client) => teleportTo(client, 49.375, 80);
	add(entities.ladderInteractible(49.40625, 79)).trigger = (_, client) => teleportTo(client, 49.375, 76.75);

	add(entities.sewersBed5(50.9375, 85.375));
	add(entities.sewersBed4(50.21875, 86.625));
	add(entities.sewerPipeAlt1aWTall1(45.59375, 68.792));

	add(entities.neon1(50.75, 71.5));
	add(entities.neon1(57.875, 73.5));
	add(entities.neonOff(66.5, 73.5));
	add(entities.neon2(43, 85));
	add(entities.neon3(51.84375, 85));
	add(entities.neon1(43.5625, 69.292));

	add(entities.collider4x1nofly(46.8125, 70));
	add(entities.collider4x1nofly(41.1875, 68));
	add(entities.collider1x1nofly(45.03125, 68));
	add(entities.collider1x1nofly(46.4375, 67.75));
	add(entities.collider1x4nofly(39.625, 68));
	add(entities.collider1x1nofly(39.625, 72));
	add(entities.collider4x4nofly(43.375, 70.875));
	add(entities.collider4x4nofly(41.09375, 69));
	add(entities.collider1x1nofly(45.0625, 70));

add(entities.deadSpritebot1(22.28125, 45.125));
add(entities.deadSpritebot2(22.28125, 44.917));
add(entities.deadSpritebotHead(24.1875, 45.375));
add(entities.screwdriver(22.9375, 45.75));
add(entities.blowtorch(24.4375, 45.5));
add(entities.bloodfloor3(21.84375, 44.917));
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

	if (BETA) {
		const bubbletest = (x: number, y: number) => {
			const entity = add(entities.bubbletest(x, y));
			let delay = 5;

			entity.serverUpdate = delta => {
				delay -= delta;

				if (delay < 0) {

						setEntityAnimation(entity, bubbletestAnim.bubbletestFr);
						delay = random(41, 141, true);

				}
			};
		};
		bubbletest(27.09, 50.29);
		bubbletest(32.59, 51.79);
		bubbletest(28.66, 54.79);
		bubbletest(37.75, 51.21);
		bubbletest(41.41, 55.67);
		bubbletest(45.34, 53.42);
		bubbletest(48.25, 51.17);
		bubbletest(54.63, 46.00);
		bubbletest(57.56, 48.75);
		bubbletest(65.16, 45.08);
		bubbletest(67.94, 49.21);
		bubbletest(63.00, 48.29);
		bubbletest(77.16, 48.58);
		bubbletest(82.28, 50.63);
		bubbletest(93.63, 53.08);
		bubbletest(76.88, 54.71);
		bubbletest(74.69, 52.88);
		bubbletest(73.59, 48.79);
		bubbletest(66.00, 29.67);
		bubbletest(63.88, 32.58);
		bubbletest(65.34, 36.63);
		bubbletest(59.53, 36.92);
		bubbletest(56.53, 35.13);
		bubbletest(52.19, 34.67);
		bubbletest(42.50, 35.33);
		bubbletest(39.72, 34.88);
		bubbletest(36.31, 36.83);
		bubbletest(39.81, 29.13);
		bubbletest(33.28, 35.46);
	}

	const ctrls = map.controllers;


	ctrls.push(new ctrl.UpdateController(map));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.candy1], 1, pickCandy, undefined, undefined, randomPosition));

	updateSewersMapSeason(world, map, world.holiday);

	return map;
}
