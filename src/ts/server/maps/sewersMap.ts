import * as fs from 'fs';
import * as entities from '../../common/entities';
import * as ctrl from '../controllers';
import { rect } from '../../common/rect';
import { TileType, MapType } from '../../common/interfaces';
import { createServerMap, deserializeMap, snapshotTiles } from '../serverMap';
import { World, goToMap } from '../world';
import { ServerMap, ServerEntity, MapUsage } from '../serverInterfaces';
import { pathTo } from '../paths';
import { addSpawnPointIndicators, pickCandy } from '../mapUtils';
import { createSewersSideWallsMaker } from '../controllerUtils';
import { randomPosition } from '../controllers';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'sewers.json'), 'utf8'));

export function createSewersMap(world: World): ServerMap {
	const mapSize = 13;
	const map = createServerMap('sewers', MapType.Sewers, mapSize, mapSize, TileType.None, MapUsage.Public);

	// initialize tiles
	map.tilesLocked = true;
	deserializeMap(map, mapData);

	map.spawnArea = rect(map.width / 2 - 0.5, map.height / 2 + 1, 0, 0);
	map.spawns.set('entrance1', rect(47.025, 27.9, 1, 1));
	map.spawns.set('entrance-top', rect(60.75, 4.5, 1.5, 1));
	map.spawns.set('entrance-left', rect(27.91, 60.5, 2, 1.5));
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
		add(entities.sewersLowerShadow(x, y + 0.042));
		add(entities.sewersWallLower(x, y));
	};

	const addLowerTile = (x: number, y: number, noCollide?: boolean) => {
		if (!noCollide) {
			add(entities.sewerDarkTile(x, y));
			add(entities.sewersLowerShadow(x, y + 0.042));
		} else {
			add(entities.sewerDarkTileNoCollider(x, y));
			add(entities.sewersLowerShadow(x, y + 0.042));
		}
	};

	//colliders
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
	add(entities.collider3x1nofly(34.63, 55.33));
	add(entities.collider3x1nofly(37.63, 55.33));
	add(entities.collider1x1nofly(39.63, 55.88));
	add(entities.collider1x1nofly(39.63, 58.29));
	add(entities.collider1x1nofly(45.41, 58.21));
	add(entities.collider1x1nofly(45.41, 55.71));
	add(entities.collider3x1nofly(45.41, 55.33));
	add(entities.collider3x1nofly(47.28, 55.33));
	add(entities.collider1x3nofly(49.31, 52.33));
	add(entities.collider1x1nofly(49.31, 51.33));
	add(entities.collider1x1nofly(49.59, 51.17));
	add(entities.collider1x2nofly(52.56, 51.88));
	add(entities.collider1x1nofly(49.41, 45.92));
	add(entities.collider1x1nofly(49.66, 46.92));
	add(entities.collider1x3nofly(52.63, 43.58));
	add(entities.collider1x1nofly(52.63, 46.58));
	add(entities.collider1x1nofly(52.38, 46.92));
	add(entities.collider1x1nofly(52.63, 40.96));
	add(entities.collider1x1nofly(58.41, 40.96));
	add(entities.collider1x2nofly(58.41, 43.46));
	add(entities.collider1x2nofly(63.63, 43.46));
	add(entities.collider1x1nofly(63.63, 41.13));
	add(entities.collider1x1nofly(69.41, 41.00));
	add(entities.collider1x1nofly(60.13, 33.92));
	add(entities.collider1x3nofly(62.66, 27.13));
	add(entities.collider1x3nofly(62.66, 30.13));
	add(entities.collider1x1nofly(62.66, 33.13));
	add(entities.collider1x1nofly(62.38, 33.92));
	add(entities.collider1x3nofly(69.41, 43.67));
	add(entities.collider1x3nofly(69.41, 46.63));
	add(entities.collider1x3nofly(69.41, 49.67));
	add(entities.collider1x2nofly(69.59, 52.63));
	add(entities.collider1x3nofly(72.66, 47.00));
	add(entities.collider1x3nofly(72.66, 50.04));
	add(entities.collider1x3nofly(72.66, 53.04));
	add(entities.collider1x1nofly(72.94, 56.17));
	add(entities.collider1x1nofly(72.44, 55.75));
	add(entities.collider1x1nofly(69.59, 63.00));
	add(entities.collider1x1nofly(72.44, 84.00));
	add(entities.collider1x3nofly(94.41, 47.04));
	add(entities.collider1x3nofly(94.41, 50.00));
	add(entities.collider1x3nofly(94.41, 53.00));
	add(entities.collider1x1nofly(94.59, 56.00));
	add(entities.collider1x1nofly(61.44, 94.00));
	add(entities.collider1x1nofly(40.41, 31.13));
	add(entities.collider1x1nofly(33.41, 32.83));
	add(entities.collider1x3nofly(36.63, 26.83));
	add(entities.collider1x2nofly(36.63, 31.13));
	add(entities.collider1x1nofly(35.97, 32.83));
	add(entities.collider1x3nofly(40.41, 26.75));
	add(entities.collider1x1nofly(49.59, 59));

	//trash
	add(entities.sewersTrash1(55.00, 28.00));
	add(entities.sewersTrash1(44.00, 29.96));
	add(entities.sewersTrash1(44.78, 42.71));
	add(entities.sewersTrash1(83.97, 42.21));
	add(entities.sewersTrash1(66.88, 61.46));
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
	add(entities.sewersTrash1(42.56, 50.96));
	add(entities.sewersTrash1(55.75, 48.67));
	add(entities.sewersTrash1(81.25, 49.79));
	add(entities.sewersTrash1(90.25, 51.96));
	add(entities.sewersTrash1(67.66, 50.13));

	//lights
	add(entities.neon1(54, 27.5));
	add(entities.neon1(35.00, 27.50));
	add(entities.neon1(40.00, 41.50));
	add(entities.neon1(74.00, 41.50));
	add(entities.neon1(94.00, 41.50));
	add(entities.neon1(84.00, 41.50));
	add(entities.neon1(89.00, 81.50));
	add(entities.neon1(65.00, 91.50));
	add(entities.neon1(44.00, 99.50));
	add(entities.neon1(31.00, 60.50));
	add(entities.neon2(23.13, 47.00));
	add(entities.neon2(36.13, 74.00));
	add(entities.neon2(71.13, 70.00));
	add(entities.neon2(61.13, 6.00));
	add(entities.neon3(61.78, 21.00));
	add(entities.neon3(51.72, 57.50));
	add(entities.neon3(96.75, 63.00));

	//Spawn upper
	add(entities.sewersLadder(47.5, 27));
	add(entities.triggerManhole(47.5, 27)).trigger = (_, client) => goToMap(world, client, '', 'manhole1');

	add(entities.sewersWall1(61.5, 4));
	add(entities.sewersWallCornerLeft(61.5, 4));
	add(entities.sewersWallCornerRight(64.125, 4));

	addSewerWall(60.1, 4.25, 31, false);
	addSewerWall(62.97, 4.25, 31, false);

	//Spawn top
	add(entities.sewersLadder(61.5, 4.042));
	add(entities.triggerManhole(61.5, 4)).trigger = (_, client) => goToMap(world, client, '', 'manhole-top');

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
	add(entities.sewersWall1(58.6, 27));
	add(entities.sewersWallCornerRight(61.25, 27));

	add(entities.sewersWallArc(52, 27));
	add(entities.graffitiA1(56, 27));

	add(entities.skeleton1(42, 27.25));
	add(entities.bloodwall3(42.1875, 27));
	add(entities.pistol10mm(41.9375, 27.625));
	add(entities.shells7(42.625, 27.75));
	add(entities.graffitiA6(40.5, 27));
	add(entities.sewersWallCornerLeft(64.375, 27));
	add(entities.sewersWall1(64.375, 27));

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
	addLowerTile(34, 33, true);
	addLowerTile(36, 33, true);
	addLowerTile(42, 32);
	addLowerTile(44, 32);
	addLowerTile(46, 32);
	addLowerTile(48, 32);
	addLowerTile(50, 32);
	addLowerTile(52, 32);
	addLowerTile(54, 32);
	addLowerTile(56, 32);
	addLowerTile(58, 32);
	addLowerTile(59, 32);
	addLowerTile(61, 34, true);
	addLowerTile(62, 34, true);

	add(entities.sewersWallCornerLeft(23.5, 45));
	add(entities.sewersWall2(23.5, 45));
	add(entities.sewersWall1(23.5 + w1, 45));
	add(entities.sewersWall2(23.5 + w1 * 2, 45));
	add(entities.sewersWall2(23.5 + w1 * 3, 45));
	add(entities.sewersWall1(31.625, 45));
	add(entities.sewersWallCornerRight(34.25, 45));
	addLowerTile(26, 45, true);
	addLowerTile(28, 45, true);
	addLowerTile(30, 45, true);
	addLowerTile(32, 45, true);
	addLowerTile(34, 48);
	addLowerTile(35, 48);
	add(entities.sewersBridgeHorizontal(26, 45.75));
	add(entities.sewersBridgeHorizontal(28, 45.75));
	add(entities.sewersBridgeHorizontal(30, 45.75));
	add(entities.sewersBridgeHorizontal(32, 45.75));

	add(entities.sewersBridgeVertical(61.91, 34.083333333333336));
	add(entities.sewersBridgeVertical(61.91, 36.375));

	add(entities.sewerPipeAlt1a(46.16, 33.25));
	add(entities.sewerPipeAlt1b(47.6, 34.13));
	add(entities.sewerPipeAlt1b(48.813, 34.13));
	add(entities.sewerPipeAlt1c(50.0313, 33.25));

	add(entities.sewerPipeAlt2a(55, 33.5));
	add(entities.sewerPipeAlt2b(55.125, 34.71));
	add(entities.sewerPipeAlt2c(55.125, 35.38));
	add(entities.sewerPipeAlt2b(55.125, 36.5));
	add(entities.sewerPipeAlt2b(55.125, 37.38));
	add(entities.sewerPipeAlt2b(55.125, 38.25));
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
	add(entities.sewersWall2(58.5, 41));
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

	addLowerTile(60, 45);
	addLowerTile(62, 45);
	addLowerTile(63, 45);
	add(entities.sewerPipeAlt1a(63.188, 46.25));
	add(entities.sewerPipeAlt1b(64.625, 47.125));
	add(entities.sewerPipeAlt1b(65.844, 47.125));
	add(entities.sewerPipeAlt1b(67.063, 47.125));
	add(entities.sewerPipeAlt1b(68.28125, 47.125));
	add(entities.sewerPipeAlt1b(69.5, 47.125));

	add(entities.sewerPipeAlt2a(60.5, 46.5));
	add(entities.sewerPipeAlt2b(60.63, 47.71));
	add(entities.sewerPipeAlt2b(60.63, 48.583333333333336));
	add(entities.sewerPipeAlt2b(60.63, 49.46));
	add(entities.caveCover(60, 50));
	add(entities.caveCover(60, 51));

	addLowerTile(51, 47, true);
	addLowerTile(52, 47, true);
	add(entities.sewersBridgeVertical(51.938, 47.083333333333336));
	add(entities.sewersBridgeVertical(51.938, 49.375));

	addLowerTile(37, 44);
	addLowerTile(39, 44);
	addLowerTile(41, 44);
	addLowerTile(43, 44);
	addLowerTile(45, 44);
	addLowerTile(47, 44);
	addLowerTile(49, 44);
	add(entities.sewerPipeAlt1c(36.72, 45.25));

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

	add(entities.sewersRail3(59.00, 32.00));
	add(entities.sewersRail2(42.00, 32.00));
	add(entities.sewersRail1(44.00, 32.00));
	add(entities.sewersRail1(47.00, 32.00));
	add(entities.sewersRail1(49.00, 32.00));
	add(entities.sewersRail1(51.00, 32.00));
	add(entities.sewersRail1(53.00, 32.00));
	add(entities.sewersRail1(56.00, 32.00));

	add(entities.sewersRail2(74.00, 45.00));
	add(entities.sewersRail3(94.00, 45.00));
	add(entities.sewersRail1(76.00, 45.00));
	add(entities.sewersRail1(79.00, 45.00));
	add(entities.sewersRail1(81.00, 45.00));
	add(entities.sewersRail1(83.00, 45.00));
	add(entities.sewersRail1(86.00, 45.00));
	add(entities.sewersRail1(88.00, 45.00));
	add(entities.sewersRail1(90.00, 45.00));
	add(entities.sewersRail1(92.00, 45.00));
	add(entities.sewersRail1(39.00, 44.00));
	add(entities.sewersRail1(41.00, 44.00));
	add(entities.sewersRail1(47.00, 44.00));
	add(entities.sewersRail3(49.00, 44.00));

	//Spawn boat
	add(entities.sewersLadder(28.94, 60));
	add(entities.triggerManhole(28.94, 60)).trigger = (_, client) => goToMap(world, client, '', 'manhole-boat');

	add(entities.sewersWallCornerLeft(26.313, 60));
	add(entities.sewersWall2(26.313, 60));
	add(entities.sewersWall2(28.94, 60));
	add(entities.sewersWall1(31.563, 60));
	add(entities.sewersCorner4(25, 59.5));
	add(entities.sewersWall1(33.63, 60));
	add(entities.sewersWallCornerRight(36.25, 60));
	addSewerWall(25.47, 59.5, 13);
	add(entities.sewersCornerT3(35, 59.25));
	add(entities.sewersSide(35.1, 58.75));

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
	addSewerWall(37.91, 62, 50, false);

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
	add(entities.triggerManhole(41.94, 99)).trigger = (_, client) => goToMap(world, client, '', 'manhole-bottomleft');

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
	add(entities.sewersLadder(91, 81));
	add(entities.triggerManhole(91, 81)).trigger = (_, client) => goToMap(world, client, '', 'manhole-bottomright');

	addSewerWall(70.1, 66, 34, false);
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
	add(entities.sewersWall2(93.594, 81));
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
	add(entities.triggerManhole(96.5, 41)).trigger = (_, client) => goToMap(world, client, '', 'manhole-topright');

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

	addLowerTile(74, 45);
	addLowerTile(76, 45);
	addLowerTile(78, 45);
	addLowerTile(80, 45);
	addLowerTile(82, 45);
	addLowerTile(84, 45);
	addLowerTile(86, 45);
	addLowerTile(88, 45);
	addLowerTile(90, 45);
	addLowerTile(92, 45);
	addLowerTile(94, 45);

	add(entities.sewerPipeAlt2a(75, 46.5));
	add(entities.sewerPipeAlt2b(75.13, 47.71));
	add(entities.sewerPipeAlt2c(75.13, 48.38));
	add(entities.sewerPipeAlt2b(75.13, 49.5));
	add(entities.sewerPipe1water(74.28, 50.5));

	add(entities.sewerPipeAlt1a(82, 46.38));
	add(entities.sewerPipeAlt1b(83.44, 47.25));
	add(entities.sewerPipeAlt1b(84.66, 47.25));
	add(entities.sewerPipeAlt1b(85.88, 47.25));
	add(entities.sewerPipeAlt1b(87.1, 47.25));
	add(entities.sewerPipeAlt1b(88.313, 47.25));
	add(entities.sewerPipeAlt1c(89.5313, 46.38));

	const ctrls = map.controllers;

	ctrls.push(new ctrl.UpdateController(map));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.candy1], 2, pickCandy, undefined, undefined, randomPosition));

	return map;
}
