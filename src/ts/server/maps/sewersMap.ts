import * as fs from 'fs';
import * as entities from '../../common/entities';
import * as ctrl from '../controllers';
import { random } from 'lodash';
import { rect } from '../../common/rect';
import { TileType, MapType, Holiday, ServerFlags, Season, MapFlags } from '../../common/interfaces';
import { createServerMap, deserializeMap, snapshotTiles } from '../serverMap';
import { World, goToMap } from '../world';
import { ServerMap, ServerEntity, MapUsage } from '../serverInterfaces';
import { pathTo } from '../paths';
import { addSpawnPointIndicators, convertToKillable, createRadroach, pickCandy, /*createNpcCrazy*/ } from '../mapUtils';
import { createSignWithText, createHoverVoid } from '../controllerUtils';
import { randomPosition } from '../controllers';
import { teleportTo } from '../playerUtils';
import { setEntityAnimation, setEntityName } from '../entityUtils';
import { ParticleRadiationAnimation, sewerBubbleAnim } from '../../common/entities';
import { SECOND, MINUTE } from '../../common/constants';
import { hasFlag, point } from '../../common/utils';
import { spawnGhoul } from '../serverUtils';
import { placeInColumn } from '../mapBuildings';
import { inv_wpn_melee_unique_krivbekhavi, invRose, invMRE, invBanana, invApple, invPear, invMango, invMuffin, invLime, invCarrot, invLemon, inv_medicine_carex } from '../../common/inventory';
import { holdWeapons } from '../../common/weapons/weaponCommon';
import { ChaserBehavior, createTriggerPoint, DeadlyChaseNPC, Spawnable, SpawnableEntity } from '../npc/deadlyChaseNPC';

//const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'sewersExpanded.json'), 'utf8'));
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
	const addRadiationParticle = (x: number, y: number) => {
		const entity = add(entities.particlesRadiation(x, y));

		let delay = 5;

		entity.serverUpdate = delta => {
			delay -= delta;

			if (delay < 0) {
				const rand = Math.random();

				if (rand < 0.5) {
					setEntityAnimation(entity, ParticleRadiationAnimation.particlesRadiationFrames2);
					delay = random(1, 3, true);
				} else {
					setEntityAnimation(entity, ParticleRadiationAnimation.particlesRadiationFrames2back);
					delay = random(1, 3, true);
				}
			}
		};
	};

	const addRadiationParticles = (x: number, y: number) => {
		const rand = Math.random() * 0.2;

		addRadiationParticle(x - 0.45, y - 1 + rand * 0.5);
		addRadiationParticle(x + 0.094 - 0.45 + rand, y - 0.7 + 0.625 + rand);
		addRadiationParticle(x + 0.2813 - 0.45 + rand, y - 0.7 + 0.875 + rand);
		addRadiationParticle(x + 0.6563 - 0.45 + rand, y - 0.7 + 0.75 + rand);
		addRadiationParticle(x + 0.813 - 0.45 + rand, y - 0.7 + 0.375 + rand);
		addRadiationParticle(x + 0.938 - 0.45 + rand, y - 0.7 + rand);
	};

	if (isHalloween) {
		const sewersLadder1 = add(entities.sewersLadder(29, 60)); //boat
		const sewersLadder2 = add(entities.sewersLadder(47.5, 27)); //upper
		const sewersLadder5 = add(entities.sewersLadder(42, 99)); //bottom left
		setEntityName(sewersLadder1, 'A mysterious force is keeping you in');
		setEntityName(sewersLadder2, 'A mysterious force is keeping you in');
		setEntityName(sewersLadder5, 'A mysterious force is keeping you in');

		add(entities.jackoOn(39.625, 46.5));
		add(entities.jackoOn(75.28125, 47.42));
		add(entities.jackoOn(76.75, 81.25));
		add(entities.jackoOn(39.625, 99.375));

		add(entities.barrel(56.719, 28.000));
		add(entities.barrel(34.531, 28.375));
		add(entities.barrel(48.500, 46.542));
		add(entities.barrelTall(49.125, 47.208));
		add(entities.barrel2redleak1(49.156, 47.125));
		add(entities.barrel(97.313, 42.500));
		add(entities.barrel(96.625, 41.750));
		add(entities.barrelTall(96.750, 41.875));
		add(entities.barrel2redleak1(97.281, 83.917));
		add(entities.barrel2redleak1(52.656, 99.833));
		add(entities.barrel(22.719, 47.208));
		add(entities.barrel(40.469, 73.750));
		add(entities.barrelTall(40.563, 73.792));
		add(entities.barrelTall(59.656, 92.458));
		add(entities.barrel(60.844, 91.875));
		add(entities.barrel(59.750, 93.583));
		add(entities.barrel(72.063, 93.333));
		add(entities.barrel(35.781, 102.167));
		add(entities.barrel(36.156, 38.875));
		add(entities.barrel(48.500, 85.625));
		add(entities.barrel(49.469, 85.875));
		add(entities.barrel(44.375, 85.833));
		add(entities.barrelTall(48.500, 85.625));
		add(entities.barrelTall(49.406, 85.958));
		add(entities.barrel(47.000, 85.500));
		add(entities.barrelTall(44.438, 85.875));
		add(entities.barrel(45.250, 88.167));
		add(entities.barrel(91.313, 81.667));
		add(entities.barrel(88.500, 47.333));
		add(entities.barrel(63.344, 44.500));
		add(entities.barrelTall(63.375, 44.583));
		addRadiationParticles(56.719, 28.000);
		addRadiationParticles(34.531, 28.375);
		addRadiationParticles(48.500, 46.542);
		addRadiationParticles(49.156, 47.125);
		addRadiationParticles(97.313, 42.500);
		addRadiationParticles(96.625, 41.750);
		addRadiationParticles(97.281, 83.917);
		addRadiationParticles(52.656, 99.833);
		addRadiationParticles(22.719, 47.208);
		addRadiationParticles(40.469, 73.750);
		addRadiationParticles(60.844, 91.875);
		addRadiationParticles(59.750, 93.583);
		addRadiationParticles(72.063, 93.333);
		addRadiationParticles(35.781, 102.167);
		addRadiationParticles(36.156, 38.875);
		addRadiationParticles(48.500, 85.625);
		addRadiationParticles(49.469, 85.875);
		addRadiationParticles(44.375, 85.833);
		addRadiationParticles(47.000, 85.500);
		addRadiationParticles(45.250, 88.167);
		addRadiationParticles(91.313, 81.667);
		addRadiationParticles(88.500, 47.333);
		addRadiationParticles(63.344, 44.500);

		add(entities.graffitiGrippa(47.75, 99));
		add(entities.triggerManhole(61.5, 6.625)).trigger = (_, client) => goToMap(world, client, 'main', 'manhole-top');
	} else {
		//Spawn top
		add(entities.sewersLadder(29, 60)); //boat
		add(entities.sewersLadder(47.5, 27)); //upper
		add(entities.sewersLadder(42, 99)); //bottom left
		add(entities.triggerManhole(61.5, 6.625)).trigger = (_, client) => goToMap(world, client, 'main', 'manhole-top');

		//Spawn bottomleft
		add(entities.triggerManhole(42, 98.625)).trigger = (_, client) => goToMap(world, client, 'main', 'manhole-bottomleft');

		//Spawn bottomright
		add(entities.triggerManhole(91, 80.625)).trigger = (_, client) => goToMap(world, client, 'main', 'manhole-bottomright');

		//Spawn topright
		add(entities.triggerManhole(96.5, 40.625)).trigger = (_, client) => goToMap(world, client, 'main', 'manhole-topright');
		add(entities.lanternOn(63.15625, 41.25));

		//Spawn upper
		add(entities.triggerManhole(47.5, 26.625)).trigger = (_, client) => goToMap(world, client, 'main', 'manhole1');

		//Spawn boat
		add(entities.triggerManhole(29, 59.625)).trigger = (_, client) => goToMap(world, client, 'main', 'manhole-boat');
	}

	add(entities.sewersLadder(61.5, 7)); //top
	add(entities.sewersLadder(96.5, 41)); //topright
	add(entities.sewersLadder(91, 81)); //bottomright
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
	map.flags |= MapFlags.EnableMelee;
	map.flags |= MapFlags.NoFly;
	// initialize tiles
	map.tilesLocked = true;
	deserializeMap(map, mapData);

	map.spawnArea = rect(map.width / 2 - 0.5, map.height / 2 + 1, 0, 0);
	map.spawns.set('entrance1', rect(47, 28, 1, 1));
	map.spawns.set('entrance-top', rect(61, 8, 1, 1));
	map.spawns.set('entrance-left', rect(28, 61, 2, 1));
	map.spawns.set('entrance-bottomleft', rect(41, 100, 2, 1));
	map.spawns.set('entrance-bottomright', rect(90, 82, 2, 1));
	map.spawns.set('entrance-topright', rect(96, 42, 1, 1));

	if (!DEVELOPMENT) {
		snapshotTiles(map);
	}

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	if (DEVELOPMENT) {
		add(entities.trigger2x2(10, 10)).trigger = (_, client) => teleportTo(client, 91, 114);
		add(entities.trigger2x2(10, 10)).trigger = (_, client) => teleportTo(client, 91, 114);
		add(entities.trigger2x2(10, 10)).trigger = (_, client) => teleportTo(client, 91, 114);
		add(entities.trigger2x2(10, 10)).trigger = (_, client) => teleportTo(client, 91, 114);
	}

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

	//new walls
	add(entities.sewersWallCornerRight(70, 60));
	add(entities.sewersWallCornerRight(70, 73));
	add(entities.sewersWallCornerRight(95, 81));
	add(entities.sewersWallCornerRight(60, 41));
	add(entities.sewersWallCornerRight(60, 27));
	add(entities.sewersWallCornerRight(33, 45));
	add(entities.sewersWallCornerRight2(35, 60));
	add(entities.sewersWallCornerRight(41, 73));
	add(entities.sewersWallCornerRight(59, 99));
	add(entities.sewersWallCornerRight(70, 91));
	add(entities.sewersWallCornerLeft(63, 27));
	add(entities.sewersWallCornerLeft(37, 41));
	add(entities.sewersWallCornerLeft(63, 41));
	add(entities.sewersWallCornerLeft(53, 60));
	add(entities.sewersWallCornerLeft(25, 60));
	add(entities.sewersWallCornerLeft(38, 73));
	add(entities.sewersWallCornerLeft(55, 73));
	add(entities.sewersWallCornerLeft(73, 81));
	add(entities.sewersWallCornerLeft(38, 99));
	add(entities.sewersWallCornerLeft(47, 71));


	const cracks = [entities.sewersWallCracks1, entities.sewersWallCracks2, entities.sewersWallCracks3, entities.sewersWallCracks4, entities.sewersWallCracks5, entities.sewersWallCracks6, entities.sewersWallBrick1, entities.sewersWallBrick2, entities.sewersWallBrick3, entities.sewersWallBrick4];

	function wallcracks(x: number, y: number) {
		const ran1 = random(0, 9, false);
		const ran2 = random(0, 9, false);

		add(cracks[ran1](x, y));
		if (ran1 !== ran2) {
			add(cracks[ran2](x, y));
		}
	}

	function wall1(x: number, y: number) {
		add(entities.sewersWall1(x, y));
	}
	function wall3(x: number, y: number) {
		add(entities.sewersWall3(x, y));
		wallcracks(x, y);
	}

	wall3(53, 60);
	wall3(37, 41);
	wall3(40, 41);
	wall3(46, 41);
	wall3(43, 41);
	wall3(49, 41);
	wall3(52, 41);
	wall3(55, 41);
	wall3(56, 60);
	wall3(59, 60);
	wall3(62, 60);
	wall3(65, 60);
	wall3(63, 41);
	wall3(66, 41);
	wall3(69, 41);
	wall3(72, 41);
	wall3(75, 41);
	wall3(78, 41);
	wall3(84, 41);
	wall3(81, 41);
	wall3(87, 41);
	wall3(90, 41);
	wall1(96, 41);
	wall1(97, 41);
	wall3(93, 41);
	wall3(73, 81);
	wall3(79, 81);
	wall3(76, 81);
	wall3(85, 81);
	wall3(88, 81);
	wall3(91, 81);
	wall3(41, 69);
	wall3(47, 71);
	wall3(50, 71);
	wall3(55, 73);
	wall3(44, 69);
	wall3(58, 73);
	wall3(61, 73);
	wall3(64, 73);
	wall3(67, 73);
	wall3(38, 99);
	wall3(41, 99);
	wall3(44, 99);
	wall3(47, 99);
	wall3(50, 99);
	wall3(53, 99);
	wall3(56, 99);
	wall3(59, 91);
	wall3(62, 91);
	wall3(65, 91);
	wall3(25, 60);
	wall3(28, 60);
	wall3(31, 60);
	wall3(30, 45);
	wall3(27, 45);
	wall3(24, 45);
	wall3(57, 27);
	wall3(54, 27);
	wall3(48, 27);
	wall3(45, 27);
	wall3(42, 27);
	wall3(39, 27);
	wall3(36, 27);
	wall3(33, 27);
	wall3(63, 27);
	wall1(66, 27);
	wall1(58, 41);
	wall1(59, 41);
	wall1(23, 45);
	wall1(22, 45);
	wall1(34, 60);
	wall1(53, 71);
	wall1(54, 71);
	wall3(38, 73);
	wall1(68, 91);
	wall1(69, 91);
	wall1(94, 81);
	wall1(68, 60);
	wall1(69, 60);
	wall3(60, 7);

	add(entities.sewersCorner1(60, 8));
	add(entities.sewersCorner2(63, 8));
	add(entities.sewersCorner1(33, 28));
	add(entities.sewersCorner1(22, 46));
	add(entities.sewersCorner1(37.8125, 62.75));
	add(entities.sewersCorner1(41, 70));
	add(entities.sewersCorner1(59, 92));
	add(entities.sewersCorner2(67, 28));
	add(entities.sewersCorner2(98, 42));
	add(entities.sewersCorner2(95.1875, 59.75));
	add(entities.sewersCorner2(70.1875, 80.75));
	add(entities.sewersCorner2(70.1875, 66.75));
	add(entities.sewersCorner2(70.1875, 56.75));
	add(entities.sewersCorner1(72.8125, 59.75));
	add(entities.sewersCorner1(52.8125, 56.75));
	add(entities.sewersCorner1(58.8125, 52.75));
	add(entities.sewersCorner2(50.1875, 62.75));
	add(entities.sewersCorner3(22, 66));
	add(entities.sewersCorner2(35.1875, 66.75));
	add(entities.sewersCorner2(47, 70));
	add(entities.sewersCorner2(55, 72));
	add(entities.sewersCorner1(72.8125, 87.75));
	add(entities.sewersCorner1(61.8125, 97.75));
	add(entities.sewersCorner4(73, 97));
	add(entities.sewersCorner4(62, 105));
	add(entities.sewersCorner3(35, 105));
	add(entities.sewersCorner3(42, 91));
	add(entities.sewersCorner4(53, 91));
	add(entities.sewersCorner1(52.8125, 80.75));
	add(entities.sewersCorner2(64.1875, 52.75));
	add(entities.sewersCorner3(64, 56));
	add(entities.sewersCorner4(59, 56));
	add(entities.sewersCorner3(50, 66));
	add(entities.sewersCorner4(98, 87));
	add(entities.sewersCorner1(37.8125, 80.75));
	add(entities.sewersCorner2(42.1875, 80.75));
	add(entities.sewersCorner4(67, 40));
	add(entities.sewersCorner1(62.8125, 40.75));
	add(entities.sewersCorner2(60.1875, 40.75));
	add(entities.sewersCorner1(36.8125, 40.75));
	add(entities.sewersTop3(63.1875, 40));
	add(entities.sewersTop3(37.1875, 40));
	add(entities.sewersTop3(43.1875, 40));
	add(entities.sewersTop3(40.1875, 40));
	add(entities.sewersTop3(46.1875, 40));
	add(entities.sewersTop3(49.1875, 40));
	add(entities.sewersTop3(52.1875, 40));
	add(entities.sewersTop3(55.1875, 40));
	add(entities.sewersTop3(57, 40));
	add(entities.sewersTop1(65.75, 40));
	add(entities.sewersTop3(22.375, 66));
	add(entities.sewersTop3(25.375, 66));
	add(entities.sewersTop3(28.375, 66));
	add(entities.sewersTop3(31.375, 66));
	add(entities.sewersTop1(33.8125, 66));
	add(entities.sewersTop3(38.1875, 62));
	add(entities.sewersTop3(41.1875, 62));
	add(entities.sewersTop3(44.1875, 62));
	add(entities.sewersTop3(46.8125, 62));
	add(entities.sewersTop3(50.375, 66));
	add(entities.sewersTop3(53.375, 66));
	add(entities.sewersTop3(56.375, 66));
	add(entities.sewersTop3(59.375, 66));
	add(entities.sewersTop3(62.375, 66));
	add(entities.sewersTop3(65.375, 66));
	add(entities.sewersTop3(66.8125, 66));
	add(entities.sewersTop3(53.1875, 80));
	add(entities.sewersTop3(56.1875, 80));
	add(entities.sewersTop3(59.1875, 80));
	add(entities.sewersTop3(62.1875, 80));
	add(entities.sewersTop3(65.1875, 80));
	add(entities.sewersTop3(66.90625, 80));
	add(entities.sewersTop3(73.1875, 87));
	add(entities.sewersTop3(76.1875, 87));
	add(entities.sewersTop3(79.1875, 87));
	add(entities.sewersTop3(82.1875, 87));
	add(entities.sewersTop3(85.1875, 87));
	add(entities.sewersTop3(88.1875, 87));
	add(entities.sewersTop3(91.1875, 87));
	add(entities.sewersTop3(94.1875, 87));
	add(entities.sewersTop1(96.71875, 87));
	add(entities.sewersTop3(91.8125, 59));
	add(entities.sewersTop3(88.8125, 59));
	add(entities.sewersTop3(85.8125, 59));
	add(entities.sewersTop3(82.8125, 59));
	add(entities.sewersTop3(79.8125, 59));
	add(entities.sewersTop3(76.8125, 59));
	add(entities.sewersTop3(73.8125, 59));
	add(entities.sewersTop1(73.1875, 59));
	add(entities.sewersTop3(64.375, 56));
	add(entities.sewersTop3(66.8125, 56));
	add(entities.sewersTop3(59.1875, 52));
	add(entities.sewersTop3(60.8125, 52));
	add(entities.sewersTop3(53.1875, 56));
	add(entities.sewersTop3(55.625, 56));
	add(entities.sewersTop3(62.1875, 97));
	add(entities.sewersTop3(65.1875, 97));
	add(entities.sewersTop3(68.1875, 97));
	add(entities.sewersTop3(69.625, 97));
	add(entities.sewersTop3(35.375, 105));
	add(entities.sewersTop3(38.375, 105));
	add(entities.sewersTop3(41.375, 105));
	add(entities.sewersTop3(44.375, 105));
	add(entities.sewersTop3(47.375, 105));
	add(entities.sewersTop3(50.375, 105));
	add(entities.sewersTop3(53.375, 105));
	add(entities.sewersTop3(56.375, 105));
	add(entities.sewersTop3(58.625, 105));
	add(entities.sewersTop3(42.375, 91));
	add(entities.sewersTop3(45.375, 91));
	add(entities.sewersTop3(48.375, 91));
	add(entities.sewersTop3(49.625, 91));
	add(entities.sewersTop3(38.1875, 80));
	add(entities.sewersTop1(40.8125, 80));

	placeInColumn(60, 9, 19, 1, entities.sewersSide, add);
	placeInColumn(62.8125, 9, 19, 1, entities.sewersSide, add);
	placeInColumn(33, 29, 17, 1, entities.sewersSide, add);
	placeInColumn(22, 47, 20, 1, entities.sewersSide, add);
	placeInColumn(37.8125, 64, 10, 1, entities.sewersSide, add);
	placeInColumn(41, 71, 3, 1, entities.sewersSide, add);
	placeInColumn(42, 82, 10, 1, entities.sewersSide, add);
	placeInColumn(52.8125, 82, 10, 1, entities.sewersSide, add);
	placeInColumn(37.8125, 82, 18, 1, entities.sewersSide, add);
	placeInColumn(35, 68, 38, 1, entities.sewersSide, add);

	placeInColumn(59, 93, 7, 1, entities.sewersSide, add);
	placeInColumn(61.8125, 99, 7, 1, entities.sewersSide, add);
	placeInColumn(72.8125, 89, 9, 1, entities.sewersSide, add);
	placeInColumn(70, 82, 10, 1, entities.sewersSide, add);

	placeInColumn(70, 58, 3, 1, entities.sewersSide, add);
	placeInColumn(72.8125, 61, 21, 1, entities.sewersSide, add);
	placeInColumn(70, 68, 6, 1, entities.sewersSide, add);
	placeInColumn(95, 61, 21, 1, entities.sewersSide, add);
	placeInColumn(97.8125, 43, 45, 1, entities.sewersSide, add);


	placeInColumn(52.8125, 58, 3, 1, entities.sewersSide, add);
	placeInColumn(58.8125, 54, 3, 1, entities.sewersSide, add);
	placeInColumn(64, 54, 3, 1, entities.sewersSide, add);

	placeInColumn(50, 64, 3, 1, entities.sewersSide, add);
	add(entities.sewersSide(50, 63.5));
	add(entities.sewersSide(36.8125, 41.5));
	add(entities.sewersSide(60, 41.5));
	add(entities.sewersSide(62.8125, 41.5));
	add(entities.sewersSide(95, 60.5));
	add(entities.sewersSide(72.8125, 88.5));
	add(entities.sewersSide(70, 81.5));
	add(entities.sewersSide(70, 67.5));
	add(entities.sewersSide(72.8125, 60.5));
	add(entities.sewersSide(70, 57.5));
	add(entities.sewersSide(37.8125, 63.5));
	add(entities.sewersSide(35, 67.5));
	add(entities.sewersSide(46.8125, 71));
	add(entities.sewersSide(54.8125, 73));
	add(entities.sewersSide(52.8125, 81.5));
	add(entities.sewersSide(42, 81.5));
	add(entities.sewersSide(37.8125, 81.5));
	add(entities.sewersSide(52.8125, 57.5));
	add(entities.sewersSide(64, 53.5));
	add(entities.sewersSide(58.8125, 53.5));
	add(entities.sewersSide(61.8125, 98.5));
	add(entities.collider1x1nofly(66.25, 33.71));

	add(entities.sewerUnderwallSmall1B(54, 70));
	add(entities.sewerUnderwallSmall1B(53, 70));
	add(entities.sewerUnderwallSmall1B(52, 70));
	add(entities.sewerUnderwallSmall1B(51, 70));
	add(entities.sewerUnderwallSmall1B(50, 70));
	add(entities.sewerUnderwallSmall1B(49, 70));
	add(entities.sewerUnderwallSmall1B(48, 70));
	add(entities.sewerUnderwallSmall1B(47, 70));
	add(entities.sewerUnderwallLeftB(47, 70));

	add(entities.sewerUnderwallSmall1B(46, 68));
	add(entities.sewerUnderwallSmall1B(44, 68));
	add(entities.sewerUnderwallSmall1B(43, 68));
	add(entities.sewerUnderwallSmall1B(42, 68));
	add(entities.sewerUnderwallSmall1B(41, 68));
	add(entities.sewerUnderwallSmall1A(49, 77));
	add(entities.sewerUnderwallSmall1A(50, 77));
	add(entities.sewerUnderwallSmall1A(51, 77));
	add(entities.sewerUnderwallSmall1A(52, 77));
	add(entities.sewerUnderwallSmall2A(48, 77));
	add(entities.sewerUnderwallSmall2B(45, 68));

	add(entities.sewerUnderwallRightA(42, 77));
	add(entities.sewerUnderwallLeftA(47, 77));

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
	add(entities.neonRusty1(34.5, 27));
	add(entities.neonRusty1off(40, 41));
	add(entities.neonRusty1(71, 41));
	add(entities.neonRusty1(82, 41));
	add(entities.neonRusty1(93, 41));
	add(entities.neonRusty1(65, 91));
	add(entities.neonRusty1(44, 99));
	add(entities.neonRusty1(31, 60));
	add(entities.neonRusty2off(22.125, 47));
	add(entities.neonRusty2(35.28125, 74));
	add(entities.neonRusty2(70.28125, 70));
	add(entities.neonRusty2(60.28125, 11));
	add(entities.neonRusty3(62.6875, 21));
	add(entities.neonRusty3(52.6875, 58));
	add(entities.neonRusty2(70.28125, 58));
	add(entities.neonRusty3(97.6875, 63));

	add(createSignWithText(30, 60, 'Harbor', `Harbor`, entities.sewerSign));
	add(createSignWithText(43, 99, 'Waste dump', `Waste dump`, entities.sewerSign));
	add(createSignWithText(89.75, 81, 'Park', `Park`, entities.sewerSign));
	add(createSignWithText(95.5, 41, 'Lake', `Lake`, entities.sewerSign));
	add(createSignWithText(62.40625, 7, 'Hill', `Hill`, entities.sewerSign));
	add(createSignWithText(46.5, 27, 'Tradepost', `Tradepost`, entities.sewerSign));

	add(entities.graffitiA2(81, 41));

	add(entities.graffitiPayne(75, 81));

	add(entities.skeleton1(42, 27.25));
	add(entities.bloodwall3(42.1875, 27));
	add(entities.pistol10mm(41.9375, 27.625));
	add(entities.shells7(42.625, 27.75));
	add(entities.graffitiA6(40.5, 27));

	add(entities.graffitiA7(31.375, 45));

	add(entities.graffitiCybermancy(67, 91));


	add(entities.sewersWallLower3(37, 27));
	add(entities.sewersWallLower3(39, 27));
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
	addLowerTile(60, 32, 2, false);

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

	add(entities.sewersWallLower(25, 45));
	add(entities.sewersWallLower(27, 45));
	add(entities.sewersWallLower(29, 45));
	add(entities.sewersWallLower(31, 45));

	addLowerTile(37, 44, 2, true);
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
	addLowerTile(50, 44, 2, false);

	addLowerTile(74, 45, 2, false);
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
	addLowerTile(95, 45, 2, false);

	add(entities.sewersBridgeHorizontal(26, 46));
	add(entities.sewersBridgeHorizontal(28, 46));
	add(entities.sewersBridgeHorizontal(30, 46));
	add(entities.sewersBridgeHorizontal(32, 46));

	add(entities.sewersBridgeVertical(62, 34));
	add(entities.sewersBridgeVertical(62, 36.34));

	add(entities.caveCover(54.5, 39));

	add(entities.sewersBridgeVertical(35, 33));
	add(entities.sewersBridgeVertical(35, 35.34));
	add(entities.sewersBridgeHorizontal(38, 29));
	add(entities.sewersBridgeHorizontal(40, 29));

	add(entities.sewersBridgeHorizontal(54, 42));
	add(entities.sewersBridgeHorizontal(56, 42));
	add(entities.sewersBridgeHorizontal(58, 42));
	add(entities.sewersBridgeHorizontal(65, 42));
	add(entities.sewersBridgeHorizontal(67, 42));
	add(entities.sewersBridgeHorizontal(69, 42));

	add(entities.sewersBridgeVertical(52, 48.0417));

	add(entities.sewersRail3(59.1875, 31.8));
	add(entities.sewersRail2(42, 31.8));
	add(entities.sewersRail1(43.5, 31.8));
	add(entities.sewersRail1(48, 31.8));
	add(entities.sewersRail2(52, 31.8));
	add(entities.sewersRail1(57, 31.8));

	add(entities.sewersRailNo(56.21875, 31.8));
	add(entities.sewersRailNo(52.75, 31.8));

	add(entities.sewersRailNo(47.21875, 31.8));
	add(entities.sewersRailNo(49.25, 31.8));
	add(entities.sewersRailNo(44.75, 31.8));

	add(entities.sewersRail2(37, 43.8));
	add(entities.sewersRail1(38.5, 43.8));
	add(entities.sewersRail1(40.5, 43.8));
	add(entities.sewersRail3(42.6875, 43.8));

	add(entities.sewersRail2(47.59375, 43.8));
	add(entities.sewersRail3(49.28125, 43.8));

	add(entities.sewersRail2(73.96875, 44.8));
	add(entities.sewersRail1(75.46875, 44.8));
	add(entities.sewersRail1(77.46875, 44.8));
	add(entities.sewersRail1(79.46875, 44.8));

	add(entities.sewersRail1(81.46875, 44.8));
	add(entities.sewersRail3(83.65625, 44.8));

	add(entities.sewersRailNo(86.8125, 44.8));
	add(entities.sewersRail1(87.59375, 44.8));
	add(entities.sewersRailNo(88.84375, 44.8));

	add(entities.sewersRail2(92.59375, 44.8));
	add(entities.sewersRail3(94.28125, 44.8));

	add(entities.sewersBridgeHorizontal(41, 57));
	add(entities.sewersBridgeHorizontal(43, 57));
	add(entities.sewersBridgeHorizontal(45, 57));
	add(entities.graffitiA1(65, 41));

	add(entities.neonRusty1off(45, 27));
	add(entities.neonRusty1(51, 41));
	add(entities.neonRusty1off(28, 45));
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
	hvoid(53, 56.75, 4, false);
	hvoid(54, 56.75, 6, true);
	hvoid(59, 52.75, 5, false);
	hvoid(60, 52.75, 3, true);
	hvoid(63, 52.75, 5, false);
	hvoid(63, 56.75, 7, true);
	hvoid(69, 57.75, 3, false);
	hvoid(73, 59.75, 22, false);
	hvoid(74, 59.75, 21, true);
	hvoid(94, 60.75, 21, false);
	hvoid(73, 87.75, 26, true);
	hvoid(73, 88.75, 10, false);
	hvoid(98, 42, 46, false);
	hvoid(38, 62.75, 11, false);
	hvoid(38, 80.75, 19, false);
	hvoid(39, 80.75, 2, true);
	hvoid(34, 66.75, 40, false);
	hvoid(21, 46, 21, false);
	hvoid(22, 66.75, 12, true);
	hvoid(39, 62.75, 11, true);
	hvoid(49, 63.75, 4, false);
	hvoid(50, 66.75, 19, true);
	hvoid(69, 66.75, 7, false);
	hvoid(69, 80.75, 11, false);
	hvoid(62, 97.75, 8, false);
	hvoid(63, 97.75, 10, true);
	hvoid(32, 27.75, 18, false);
	hvoid(59, 7.75, 20, false);
	hvoid(63, 7.75, 20, false);
	hvoid(58, 91.75, 8, false);
	hvoid(35, 105.75, 28, true);
	hvoid(40, 69.75, 4, false);
	hvoid(47, 69.75, 2, false);
	hvoid(41, 80.75, 11, false);
	hvoid(53, 80.75, 11, false);
	hvoid(55, 71.75, 2, false);

	hvoid(37, 40.75, 23, true);
	hvoid(63, 40.75, 4, true);
	hvoid(41, 91.75, 13, true);
	hvoid(54, 80.75, 15, true);

	add(entities.sewersVoid(60, 53.5));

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
	add(entities.sewersLadder2(45.5, 44));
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


	add(entities.sewersBridgeHorizontal(44, 75));
	add(entities.sewersBridgeHorizontal(46, 75));


	add(entities.sewersLadder3(50, 77.667));
	add(entities.ladderInteractible(49.59375, 77.625)).trigger = (_, client) => teleportTo(client, 50, 80);
	add(entities.ladderInteractible(49.59375, 78.875)).trigger = (_, client) => teleportTo(client, 50, 77.25);

	add(entities.sewersBed5(50.9375, 85.375));
	add(entities.sewersBed4(50.21875, 86.625));

	add(entities.neonRusty1(50.5, 71));
	add(entities.neonRusty1(58, 73));
	add(entities.neonRusty1off(66, 73));
	add(entities.neonRusty2(42.28125, 85));
	add(entities.neonRusty3(52.6875, 85));
	add(entities.neonRusty1(43.5, 69));

	add(entities.sewersBridgeVerticalShort(52, 50.7084));


	//borders
	add(entities.collider125x4(24.25, 48));
	add(entities.collider125x4(24.25, 52));
	add(entities.collider125x2(24.25, 56));

	add(entities.collider125x4(36.5, 31.375));

	add(entities.collider125x4(62.5, 28.84));
	add(entities.collider2x1nofly(63.5, 27.96));
	add(entities.collider1x3(63.90625, 28.5));

	add(entities.collider125x4(62.5, 32));
	add(entities.collider125x1(62.5, 35.5));
	add(entities.collider125x4(52.5, 44));
	add(entities.collider125x3(52.5, 47.375));
	add(entities.collider125x4(49.1875, 43.46));
	add(entities.collider125x3(49.1875, 47.375));
	add(entities.collider4x1(45.78125, 55.5834));
	add(entities.collider125x1(49.1875, 51.75));
	add(entities.collider125x4(49.1875, 52.584));
	add(entities.collider125x2(52.25, 51.75));
	add(entities.collider1x1(53, 51.75));
	add(entities.collider125x4(72.4375, 47));
	add(entities.collider125x4(72.4375, 51));
	add(entities.collider125x4(72.4375, 55));
	add(entities.collider125x4(94.0625, 44.46));
	add(entities.collider125x4(94.0625, 47.25));
	add(entities.collider125x4(94.0625, 51.25));
	add(entities.collider125x4(94.0625, 55));
	add(entities.collider125x3(40.0625, 31.375));
	add(entities.collider125x1(45.0625, 55.584));
	add(entities.collider1x1(42.71875, 77));
	add(entities.collider1x3(59.09375, 33.542));
	add(entities.collider125x3(58.0625, 44.375));
	add(entities.collider125x2(69.0625, 44.34));
	add(entities.collider125x4(69.0625, 46.625));
	add(entities.collider125x3(69.0625, 50));
	add(entities.collider4x1(35.125, 55.584));
	add(entities.collider2x1(39, 55.584));
	add(entities.collider05wide(35.625, 37.75));
	add(entities.collider125x3(63.5, 43.209));
	add(entities.collider1x1(34.5625, 57.0417));
	add(entities.collider125x3(35.3125, 47.375));
	add(entities.collider1x1(34.75, 49.375));
	add(entities.collider125x3(32, 47.375));
	add(entities.collider1x2(24.25, 46.96));
	add(entities.collider125x4(58.0625, 43.4584));
	add(entities.collider125x3(72.4375, 44.46));
	add(entities.collider125x3(69.0625, 43.334));
	add(entities.collider125x4(69.0625, 46.667));
	add(entities.collider125x3(69.0625, 50));
	add(entities.collider1x1(24.25, 45.17));
	add(entities.collider1x3(59.59375, 31.5));
	add(entities.collider1x1(74.65625, 45));
	add(entities.collider4x1(79, 45));
	add(entities.collider2x1(83, 45));
	add(entities.collider2x1(77.5, 45));
	add(entities.collider2x1(47, 32));

	add(entities.collider1x1(42.5, 72.875));
	add(entities.collider1x1(42.5, 73.75));
	add(entities.collider1x1(42.71875, 72.875));
	add(entities.collider1x1(42.71875, 73.75));

	add(entities.collider3xThin(46.3125, 72.875));
	add(entities.collider3xThin(49.3125, 72.875));
	add(entities.collider3xThin(52.3125, 72.875));

	add(entities.collider3xThin(40, 72.875));
	add(entities.collider1x1(45.5625, 56));
	add(entities.collider125x2(35.3125, 45.625));
	add(entities.collider1x1(35.3125, 43.46));
	add(entities.collider1x1(35.3125, 44.25));
	add(entities.collider1x1(36, 44));
	add(entities.collider1x1(46.3125, 77));
	add(entities.collider1x1(46.5625, 77));

	add(entities.collider1x1(46.3125, 73.125));
	add(entities.collider1x1(46.5625, 73.125));
	add(entities.collider1x1(46.3125, 74));
	add(entities.collider1x1(46.5625, 74));

	add(entities.collider1x1nofly(66, 28));

	add(entities.barrel2blue(55, 73.625));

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
	add(entities.sewerPipeVT(53.65625, 35.292));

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
	add(entities.trashbottlebroken2(94.531, 47.25));
	add(entities.trashbottlebroken2(62.5, 39.125));
	add(entities.trashbottlebroken3(36.594, 27.125));
	add(entities.trashbottlebroken4(39.781, 46.25));
	add(entities.trashbottlebroken5(67.594, 60.125));
	add(entities.trashbottle2(81.625, 41.25));
	add(entities.trashbottlebroken1(47.594, 73.125));
	add(entities.trashbottlebroken2(47.313, 73.25));
	add(entities.trashbottlebroken3(48.438, 99.125));
	add(entities.trashbottlebroken4(97.563, 82.125));
	add(entities.whiskey1(75.344, 48.75));
	add(entities.trashbottlebroken5(60.594, 7.125));
	add(entities.trashCan11(50.5, 52.208));
	add(entities.trashbottle2(49.625, 45.958));
	add(entities.trashCan4(36.813, 46.583));
	add(entities.trashBychki3(38.313, 46.958));
	add(entities.trashBychki1(40.156, 45.917));
	add(entities.trashCan3(36.313, 49.417));
	add(entities.trashCan1(36.594, 49.125));
	add(entities.trashCan9(36.719, 49.542));
	add(entities.trashCan9(58.563, 42.083));
	add(entities.trashCan4(70.313, 41.167));
	add(entities.trashCan12(65.313, 60.25));
	add(entities.trashCan3(65.063, 60.542));
	add(entities.trashCan1(53.531, 60.25));
	add(entities.trashbottlebroken4(53.906, 60.292));
	add(entities.trashBychki4(49.969, 85.292));
	add(entities.trashBychki3(48.938, 86.542));
	add(entities.trashBychki2(52.5, 87.167));
	add(entities.trashBychki1(43.625, 85.208));
	add(entities.trashCan1(49.875, 87.875));
	add(entities.trashCan1(52.563, 85.333));
	add(entities.trashCan10(42.875, 85.25));
	add(entities.trashCan3(52.375, 86.583));
	add(entities.trashCan5(52.281, 85.167));
	add(entities.trashCan9(50.281, 87.792));
	add(entities.trashPizzaBox(42.969, 85.917));
	add(entities.trashbottlebroken5(42.656, 85.458));
	add(entities.trashbottle2(43.281, 85.458));
	add(entities.bottle1(42.656, 87.5));
	add(entities.sparklecola1(43.313, 87.667));
	add(entities.trashCan4(46.969, 86.167));
	add(entities.trashCan2(47.625, 85.833));
	add(entities.trashCan1(45.469, 85.583));
	add(entities.trashCan11(46.125, 87.458));
	add(entities.trashCan5(48.813, 86.542));
	add(entities.trashCan1(51.938, 86.458));
	add(entities.trashCan12(56, 73.375));
	add(entities.trashCan8(84.438, 79.667));
	add(entities.trashCan3(84.656, 79.292));
	add(entities.trashCan6(97.344, 41.125));
	add(entities.trashCan3(97.625, 41.375));
	add(entities.trashCan3(86.750, 48.708));
	add(entities.trashCan4(87.063, 48.583));
	add(entities.trashCan1(82.031, 41.5));
	add(entities.trashBychki1(63.594, 41.083));
	add(entities.trashBychki2(53.406, 26.042));
	add(entities.trashBychki1(42.969, 27.333));
	add(entities.trashCan6(36.094, 27.583));
	add(entities.trashCan1(22.344, 62.583));
	add(entities.trashCan10(22.531, 62.708));
	add(entities.trashCan4(42.5, 73.292));
	add(entities.trashBychki4(42.688, 98.875));
	add(entities.trashCan12(43.438, 99.458));
	add(entities.trashCan1(43.281, 99.292));

	add(entities.sewersWallLower(64, 27));
	add(entities.sewersWallLower(66, 27));

	add(entities.sewersWallLower(53, 41));
	add(entities.sewersWallLower(55, 41));
	add(entities.sewersWallLower(57, 41));
	add(entities.sewersWallLower(64, 41));
	add(entities.sewersWallLower(66, 41));
	add(entities.sewersWallLower(68, 41));

	add(entities.sewerUnderwall3(64, 29));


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

	//const addEntities = (entities: ServerEntity[]) => entities.map(add);

	add(entities.sewersLadder4(64.46875, 27));
	add(entities.ladderInteractible(63.15625, 27)).trigger = (_, client) => teleportTo(client, 65.296875, 30.5625);
	add(entities.ladderInteractible(64.21875, 29.25)).trigger = (_, client) => teleportTo(client, 62.828125, 28.1875);


	add(convertToKillable(createRadroach([
		point(36.4, 40.39),
		point(34.55, 41.01),
		point(34.47, 29.5),
		point(45.72, 29.5),
		point(49.02, 27.81),
		point(56.63, 30.17),
		point(60.55, 27.82),
		point(62.22, 25.98),
		point(61.97, 30.44),
		point(60.12, 29.88),
		point(49.91, 30.85),
		point(44.05, 27.75),
		point(42.52, 29.5),
		point(36.51, 29.42),
		point(35.98, 32.07),
		point(34.47, 31.52),
		point(34.47, 38.71),
	]), map, world, 40, entities.radroachDeath));
	add(convertToKillable(createRadroach([
		point(35.58, 46.77),
		point(24, 46.54),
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
		point(71.81, 64.49),
		point(71, 50.73),
		point(72.29, 47.97),
		point(72.44, 41.67),
		point(80.28, 41.47),
		point(87.24, 44.16),
		point(95.4, 43.67),
		point(97.29, 46.65),
		point(94.5, 42.01),
		point(90.26, 41.45),
		point(83.77, 44.06),
		point(71.24, 42.5),
		point(63.4, 42.56),
		point(62, 44.04),
		point(61.87, 39.84),
		point(61.06, 42.15),
		point(58.09, 42.5),
		point(50.99, 42.6),
		point(52.38, 46.91),
		point(50.86, 46.19),
		point(52.36, 41.81),
		point(37.49, 41.7),
		point(34.25, 42.64),
	]), map, world, 40, entities.radroachDeath));

	spawnGhoul({
		points: [
			point(64.15625, 61.875),
			point(79.8125, 83),
			point(51.78125, 99),
			point(42.9375, 57.875),
			point(41.875, 41),
			point(57, 30),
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
	bubble(65.34, 35);
	bubble(58, 36);
	bubble(56.53, 35.13);
	bubble(52.19, 34.67);
	bubble(42.50, 35.33);
	bubble(39.72, 34.88);
	bubble(37.59375, 32);
	bubble(39.81, 28.5);
	bubble(35, 37);

	//teleport arcs
	add(entities.sewersVoidTall2(50, 26));
	add(entities.sewersVoidTall2(51, 26));
	add(entities.sewersVoidTall2(52, 26));
	add(entities.sewersVoidTall2(53, 26));
	add(entities.sewersVoidTall2(54, 26));
	add(entities.sewersVoidTall(50, 27));
	add(entities.sewersVoidTall(51, 27));
	add(entities.sewersVoidTall(52, 27));
	add(entities.sewersVoidTall(53, 27));
	add(entities.sewersVoidTall(54, 27));
	add(entities.sewersVoidTall2(50, 27));
	add(entities.sewersVoidTall2(51, 27));
	add(entities.sewersVoidTall2(52, 27));
	add(entities.sewersVoidTall2(53, 27));
	add(entities.sewersVoidTall2(54, 27));

	add(entities.sewersVoidTall2(81, 80));
	add(entities.sewersVoidTall2(82, 80));
	add(entities.sewersVoidTall2(83, 80));
	add(entities.sewersVoidTall2(84, 80));
	add(entities.sewersVoidTall2(85, 80));
	add(entities.sewersVoidTall(81, 81));
	add(entities.sewersVoidTall(82, 81));
	add(entities.sewersVoidTall(83, 81));
	add(entities.sewersVoidTall(84, 81));
	add(entities.sewersVoidTall(85, 81));
	add(entities.sewersVoidTall2(81, 81));
	add(entities.sewersVoidTall2(82, 81));
	add(entities.sewersVoidTall2(83, 81));
	add(entities.sewersVoidTall2(84, 81));
	add(entities.sewersVoidTall2(85, 81));

	add(entities.sewersFade(51, 27));
	add(entities.sewersFade(52, 27));
	add(entities.sewersFade(53, 27));
	add(entities.sewersFade(82, 81));
	add(entities.sewersFade(83, 81));
	add(entities.sewersFade(84, 81));

	add(entities.sewersArc(51, 27));
	add(entities.sewersArc(52, 27));
	add(entities.sewersArc(53, 27));
	add(entities.sewersArc(82, 81));
	add(entities.sewersArc(83, 81));
	add(entities.sewersArc(84, 81));

	add(entities.neonRusty1(52, 27));
	add(entities.neonRusty1(83, 81));

	add(entities.collider3x1nofly(82, 78));
	add(entities.collider3x1nofly(51, 24));

	add(entities.sewersWallCornerRight(51, 27));
	add(entities.sewersWallCornerLeft(54, 27));
	add(entities.sewersWallCornerRight(82, 81));
	add(entities.sewersWallCornerLeft(85, 81));

	add(entities.trigger3x1(83.5, 78.5)).trigger = (_, client) => teleportTo(client, 52.5, 28.5);
	add(entities.trigger3x1(52.5, 24.5)).trigger = (_, client) => teleportTo(client, 83.5, 82.5);

	//wasd
	//hvoid(67, 27.75, 3, false);
	placeInColumn(66.8125, 29, 12, 1, entities.sewersSide, add);
	hvoid(67, 27.75, 13, false);
	/*s
	placeInColumn(66.8125, 29, 10, 1, entities.sewersSideNoCol, world, map);

	hvoid(67, 37.75, 20, true);
	hvoid(67, 37.75, 4, false);

	hvoid(73, 22.75, 5, true);
	hvoid(84, 22.75, 4, true);
	hvoid(88, 19.75, 4, false);
	hvoid(89, 19.75, 9, true);

	hvoid(78, 22.75, 8, false);
	hvoid(83, 22.75, 8, false);
	hvoid(87, 30.5, 8, false);
	hvoid(73, 12.25, 11, false);
	hvoid(98, 6.75, 14, false);
	hvoid(93, 6.75, 5, false);
	add(entities.sewersCorner2(87, 31));

	add(entities.sewersTop3(75.8125, 30.25));
	add(entities.sewersTop3(72.8125, 30.25));
	add(entities.sewersTop3(69.8125, 30.25));
	add(entities.sewersTop3(67, 30.25));
	add(entities.sewersTop3(67, 37));
	add(entities.sewersTop3(70, 37));
	add(entities.sewersTop3(73, 37));
	add(entities.sewersTop3(76, 37));
	add(entities.sewersTop3(79, 37));
	add(entities.sewersTop3(82, 37));
	add(entities.sewersTop3(83.75, 37));

	add(entities.sewersCorner3(82.8125, 30.25));
	add(entities.sewersCorner4(79.1875, 30.25));
	add(entities.sewersCorner4(87, 37));

	add(entities.sewersWallLower2(67, 29));
	add(entities.sewersWallLower2(69, 29));
	add(entities.sewersWallLower2(71, 29));
	add(entities.sewersWallLower2(73, 29));
	add(entities.sewersWallLower2(75, 29));
	add(entities.sewersWallLower2(77, 29));
	add(entities.sewersWallLowerRight(79, 29));

	add(entities.sewersWallLowerLeft(83, 29));
	add(entities.sewersWallLower2(83, 29));
	add(entities.sewersWallLower2(85, 29));

	add(entities.sewersSide(87.8125, 20.5));

	placeInColumn(87.8125, 21, 2, 1, entities.sewersSide, world, map);
	placeInColumn(79, 23.5, 8, 1, entities.sewersSide, world, map);
	placeInColumn(82.8125, 23.5, 8, 1, entities.sewersSide, world, map);
	placeInColumn(86.8125, 32, 6, 1, entities.sewersSide, world, map);

	add(entities.sewersTop3(83.15625, 30.25));
	add(entities.sewersTop1(85.625, 30.25));
	add(entities.sewersTop3(74.375, 22));
	add(entities.sewersTop3(75.8125, 22));
	add(entities.sewersTop3(83.1875, 22));
	add(entities.sewersTop3(84.625, 22));
	add(entities.sewersTop3(88.1875, 19));
	add(entities.sewersTop3(91.1875, 19));
	add(entities.sewersTop3(94.1875, 19));
	add(entities.sewersTop1(96.625, 19));

	add(entities.sewersCorner3(74, 22));
	add(entities.sewersCorner2(79.1875, 22.75));
	add(entities.sewersCorner1(82.8125, 22.75));
	add(entities.sewersCorner1(87.8125, 19.75));
	add(entities.sewersCorner4(98, 19));
	add(entities.sewersCorner4(88, 22));


	add(entities.sewerUnderwallLeftA(83, 15));
	add(entities.sewerUnderwallRightA(78, 15));
	add(entities.sewerUnderwallLeftA(86, 16));

	add(entities.collider1x1(82.3125, 12.875));
	add(entities.collider3xThin(83, 12.875));
	add(entities.collider3xThin(85.5, 12.875));
	add(entities.collider125x2(87.15625, 11.209));
	add(entities.collider1x1(82.5625, 13));

	add(entities.collider3xThin(74, 12.875));
	add(entities.collider3xThin(76, 12.875));
	add(entities.collider1x1(78.71875, 12.875));
	add(entities.collider1x1(78.5, 12.875));

	placeInColumn(74, 13, 10, 1, entities.sewersSide, world, map);
	placeInColumn(94, 8, 4, 1, entities.sewersSide, world, map);
	placeInColumn(97.8125, 8, 12, 1, entities.sewersSide, world, map);

	wall3(74, 11);
	wall3(77, 11);
	wall3(80, 11);
	wall3(83, 11);
	wall3(86, 11);
	wall3(89, 11);
	wall3(94, 6);
	wall1(92, 11);
	wall1(93, 11);
	wall1(97, 6);

	add(entities.sewersCorner1(94, 7));
	add(entities.sewersCorner1(74, 12));
	add(entities.sewersCorner2(98, 7));
	add(entities.sewersWallCornerRight(94, 11));

	add(entities.sewerUnderwallSmall1A(77, 15));
	add(entities.sewerUnderwallSmall1A(76, 15));
	add(entities.sewerUnderwallSmall1A(74, 15));
	add(entities.sewerUnderwallSmall1A(84, 15));
	add(entities.sewerUnderwallSmall1A(85, 15));
	add(entities.sewerUnderwallSmall1A(87, 16));
	add(entities.sewerUnderwallSmall1B(74, 10));
	add(entities.sewerUnderwallSmall1B(75, 10));
	add(entities.sewerUnderwallSmall1B(76, 10));
	add(entities.sewerUnderwallSmall1B(77, 10));
	add(entities.sewerUnderwallSmall1B(78, 10));
	add(entities.sewerUnderwallSmall2B(84, 10));
	add(entities.sewerUnderwallSmall2A(75, 15));
	add(entities.sewerUnderwallSmall1B(79, 10));
	add(entities.sewerUnderwallSmall1B(80, 10));
	add(entities.sewerUnderwallSmall1B(81, 10));
	add(entities.sewerUnderwallSmall1B(82, 10));
	add(entities.sewerUnderwallSmall1B(83, 10));
	add(entities.sewerUnderwallSmall1B(85, 10));
	add(entities.sewerUnderwallSmall1B(86, 10));
	add(entities.sewerUnderwallSmall1B(87, 10));


	add(entities.sewersBridgeHorizontal(80, 13.75));
	add(entities.sewersBridgeHorizontal(82, 13.75));
	add(entities.sewersLadder3(76.46875, 15.67));
	add(entities.ladderInteractible(76.0625, 15.625)).trigger = (_, client) => teleportTo(client, 76.4375, 18);
	add(entities.ladderInteractible(76.0625, 16.875)).trigger = (_, client) => teleportTo(client, 76.4375, 15.375);


	add(entities.neonRusty1(77, 11));
	add(entities.neonRusty1(84, 11));
	add(entities.neonRusty1(91, 11));
	add(entities.neonRusty1(95.75, 6));

	add(entities.sewersBed1(93.625, 14.125));
	add(entities.sewersBed3(95.34375, 6.125));
	add(entities.sewersBed5(88.34375, 11.125));
	add(entities.sewersBed6(97.03125, 6.625));


	bubble(81.719, 23.125);
	bubble(71.594, 29.583);
	bubble(75.844, 31.667);
	bubble(79.75, 32.667);
	bubble(81.156, 30.042);
	bubble(85.063, 32.083);
	bubble(68.281, 32.625);
	bubble(74.75, 17.958);
	bubble(86.313, 12);
	bubble(82.125, 12.417);
	bubble(82.438, 17.833);

	add(createRadroach([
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
	add(createRadroach([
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

	addEntities(createNpcCrazy([
		point(91, 13),
		point(93, 12),
	]));
*/
	//halloween teleporter blockers
	add(entities.crate1A(51.844, 26.75));
	add(entities.barrel1blue(53.375, 26.75));
	add(entities.barrel1red(52.938, 26));
	add(entities.collider2x1nofly(51.5, 25));
	add(entities.fridge2(84.156, 80.75));
	add(entities.mrebox(82.688, 80.458));
	add(entities.mreboxTall(82.781, 80.458));
	add(entities.bloodfloor2(83.406, 80.75));
	add(entities.skull3(83.25, 80.625));
	add(entities.collider2x2nofly(82.5, 79));


	map.spawns.set('qq', rect(95, 10, 1, 1));
	map.spawns.set('ww', rect(48, 75, 1, 1));

	const ctrls = map.controllers;


	ctrls.push(new ctrl.UpdateController(map));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.candy1], 1, pickCandy, undefined, undefined, randomPosition));

	updateSewersMapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateSewersMapSeason;
	const weaponsLow = [holdWeapons.get(entities.board1.type)!, holdWeapons.get(entities.board2.type)!, holdWeapons.get(entities.wrench.type)!, holdWeapons.get(entities.knife.type)!, holdWeapons.get(entities.baton.type)!, holdWeapons.get(entities.cleaver.type)!];
	const weaponsMed = [holdWeapons.get(entities.combatKnife.type)!, holdWeapons.get(entities.combatKnifeBlood.type)!, holdWeapons.get(entities.sickle.type)!, holdWeapons.get(entities.baseballbat2.type)!, holdWeapons.get(entities.combatKnife.type)!];
	const weaponsHigh = [holdWeapons.get(entities.hatchet1.type)!, holdWeapons.get(entities.hatchet2.type)!, holdWeapons.get(entities.machetev1.type)!, holdWeapons.get(entities.machetev2.type)!, holdWeapons.get(entities.fireaxe.type)!, holdWeapons.get(entities.sledgehammer.type)!];
	const weaponGrip = holdWeapons.get(entities.wpn_melee_npc_grippa.type);
	//low tier: wrench, board1-2, poolcue, kitchen knife
	//med tier: combat knife, combat knife2, sickle, bat with nails
	//high tier: hatchet1-2, machete1-2, fireaxe, sledgehammer
	//if (!weapon) throw new Error('Missing weapon');


	const groupNpcType1: SpawnableEntity[] = [
		{ name: 'Flies',         info: 'ICWhfVqO4QBEUyo2lQCJU1MGbwCtclStZlSdXkCGNTVyllieXERZZDhGXkRue0lKV0qYXVKBSD1CVTM8ikkcVhxEZkcNdwAtWDFxsht3EhKcoVqCoVp3oVqtcFSFXFytfFStbFQnOxy+h26udVuWY0vKC8rFQEwAAqBACDEAAFAGugAn4QCDkTRIAklQAAXbAMIAwglMATQAaQgAcjBIehFAMCMSikiihQTUVhCQWXYEAtzZagBwEEEFtx2AJi8+8RgowQghgCJDAERAAMAA5jAAjkjjAAjlkjAAAlkjAAAlkjA=' }, //skirt+mask
		{ name: 'Bottom Gear',   info: 'IB6tj1R+Xg5ufg7Jh4fJsIcxSxUrKAytp1SWrVRYlopFNzd3SkpcRER2TyteRER7S0lHNzeYXVKBSD2tcFRKdCBudCCFXFxrpDKtfFStbFRWQUG+h26udVuWY0vSCsoKoAQAAVBAIZAAKY98AE/CARCYABoABTCAQZgQC2NawnABsIJGuRQA9HCSEYoBgTRlMRACIAmAaVtAHABpeuCMFHOkEAbAEATGl6RADngAc7zgAc93gAA93gAA93g=' }, //red pilot
		{ name: 'Zavarukha',     info: 'IB+enp43bjRUnlF9j0gRWhaAYmJaWlpqS0tlGxtYWFhMOTlTQkJeTzcAxw1Tc1NeRzdeOzdFMzNYQUFTPT10AABTMDB/jEWIXV2HU1NZNzduT09hOTlrRkZbIyNmQUHLIsAFQQQAApCAQBkAAt0AE/AABpokDoSYQAoGIJFsTwoNc9DDQGwjGDYwAlCAE0ETClbNQEMA3xkCAANQA4CcJwnPADgJwnCc4ACAHAN877fzwA4CcJwnOAA=' }, //red Z
		{ name: 'Minute Method', info: 'IB+gXFyEMDA+o2BuQECbtok0IyNCHh6ga1yggFydcVGKbUdpTCJ8YWFxHBxieIVTSUlZPj6BcnKaW11iSkp3RkagfFxLKiqJckGJhEXcFDx//9SgnFxUR0eTUVF+RETOjOgNQAgAAqCAQyAAUx74AJ/8IBEJ5AUFLZ/ZiNdwQDglK7AEIAPxRNIRj5JChKdLOIAcAkDUKLfAgFoN8Z1v+AAOYAA7IAUff4AQADgAHFAMAA==' }, //scientist
		{ name: 'Cricket',       info: 'IDY2azEY5Rs/k00PPQ46djY+hDlcayx8XSxRKyIreXNYbDVLWjM+SyprjoJYaTlcX1RYUTtOOipYPztEIB9pQTldQkIuPydRXTo+RTJcYFRSUlJDUS0sRx5RRy1ZKipAgjw3azQ8fjg0bj9FWEk1VEU0RT0wrCY47CkosxwshSUocCIekP8yzTLacNbcFDx//9T//wAwYSsmUSK+h26udVuWY0vLAY4dQEwAApBACADAAAEvgAn4QCCjSAoDkEwAAUwgEHIMAWYaceSgAghhoCKSaiq0UALzQMGGWm4gUHHQIQSPPwCQEEMMUaMFCSWZCAIgBwGeimqsGAHAbLbr8MSMFHLMhgBoBAAMAOA2W3X4YxADnQADTXTQADTbXQAADbXQAADbXQA='}, //very green
		{ name: 'Snatcher',      info: 'IBxcSFaLPj59YGBxOjl3NDRYKipYbpZPSC5ZKiqLeSxYOztOKipNSkRRRy1GIDIzAABONDRVP0liUWRoWnFwZIChblqFSUlZMjJxOTm+h26udVuWY0u7AJ4VBBAACUIBAHJABPwAASaEhTQAAeOAcIBBfEwQhKS0AFIwUFsXFADUkTBzkphhI5MBsA8AQQJQDRhBOIAcBlIM6VEkLG18IYAznQAa3rQAa5vQAA5vQAA5vQA=' }, //hood+skull
		{ name: 'Nuktorne',      info: 'ICxxanR+c2aIX1+Eu1xpgVg7FhZiQR9IjWI8r1IL/TlkW3hPWnNJa3ZDh3Est1kl6R42R1ZwajtZa1lAQEBYWCozP09tbD1VVC5HRjyGcIuFVzd6Wix1VTqHhzhmZicVzS5oiTZinipem14VLRWBcjI2azAiORFsPVJqBgZxTGpMZVEtqj7OjewNQFAASKBACDEAAFGHvgAn/wADkBQIJK+sNALMNOPQ/vhYmHIfVFAGGnHofAJwSIpaMFBNRXxgoLLsdFFQEWUkkkf4QSIpcBsA02C479DDQHnn4IYv0QA4QWEcks3TkAOAUU0001A/xBAOEAldmAIABooypYA=' }, //batty bat
	];
	/*
	const lowtier: Spawnable = {
		spawnables: groupNpcType1,
		automaticArea: rect(38, 74, 2, 2),
		spawnSafe: point(43, 42),
		triggerSafe: point(43, 42),
		speed: 'walker'

	};*/
	const groupNpcType2: SpawnableEntity[] = [
		{ name: 'Granite',  info: 'ICShfVqBMzN+TSlcJydzOTmtclStZlSdXkCGNTVyllhbIiGhkVpzoVpooVqUlXJENjZpYE5TLS1tbko2NDMxMTFZTC2hbFqYXVKheFqVampaoVxgoVpioVqToVqIYVBQLC5zYWG+h26udVuWY0vKCI8FQAgAAoBACDEAAFugAn4QCDDyAoAkEwAAUwAKWgiYmGnDcRgegikTgkPQIwATiAImpECgeqtENAIIHnoQGwC7DILAhhr6BAC7agBwEFtx14GAAHyAASCEkEKCEkEIIABgAHMQAEUcUQAEUkcQAAEkcQAAEkcQ' }, //enclave
		{ name: 'Noise',    info: 'IBehfVqLPj59YGBxOjmhd1qhblqMWJZNSkRSKCzYtmJOSkRZKipVKSuGUE+YXVJ+RkVoODeIYVCFSUlZMjK+h26udVuWY0uLQI1BCAACUIBAHFABPwAASAFAJTQAAeOAcIBBnDAIQhKlMAIqhItkQFAQhrUNRQAiiEjUSwuFsZCADIDYBz4QgIQTkAARQABIkhYmnTNQAratQAre1QABe1QABe1Q' }, //heavy armor
		{ name: 'Keipina',  info: 'ICJmZ1hkpk0qcQoSXgWSpDuQoW+FuV1QzEZRUTORkV2NqE5rvUWXsz9HTTIxNSJIUEgpLSZPUDwzQC00OTAmMiYfIxmWk3OHwFiMiWuUj1udsX9HPjg6QC1FUDyBvFga7BKLn2N8gGTXgIQGQI8ggBABgAACXQAT/4IAFxAoDDkcIYmBJRZnwwENN4QAOhYCQ9DIoAR0QkST5YXSivwAAtgNgF2GWm/iIAZAADlAAAMIISOvaCEjr2BAAOAHAX4IH4Yv4A==' }, //griffon
		{ name: 'Zaschita', info: 'IAzI/2Gn/wFzqwBKfQKduhRla0OZoG5lwgCJ9gKXonBcfVFjbUTDAJAKgjgABSIEBgAJfABPwAAsAAgHwTBniSmAKRgBcYKGViEFDKqKaNqoCGKqoiBRrAAACCKNqgA=' }, //glow Z
		{ name: 'Scourge',  info: 'ICdcSFaLPj59YGBxOjl3NDRYKiqWjlhsWjWNai5SQyNGNDdUUyyCajlYUTtOOipYUjs/NydeUDKIbDJxXkNPSC5RRy1HPB5ZKiprNDRwM0dhLy93RX5+RV1VP0liUWRoWnFwZIChblqFSUlZMjK+h26udVuWY0u7AJ4VBHAACUEAIAOaACfgAASaEgo0AADzADhAINIoAgkoAspAIYajBQOPQjBQRSTjgQUTVjBIsvDCRZiA2AZabcdEMAiAHAXngX4IRJCxijkQgkIJQgkIJzKABLNLKABLPNKAABPNKAABPNKA'}, //raider
		{ name: 'Glimmy',   info: 'IBmjkJDbmZlIZ3X/sbFKLi6coIBXrzkS/wByXXl1VENILCBZMiJ/Yg1vfmCRjz1xVER1Zh5RMiVOMiaCiW6WlICuj4+aU1NVMiRxaCOCQNqEOAAFQQCGQAAALRABPwADGCgY6LgATBAOYUApbGNhBI54CwJBrFRAUBbWtg0ohJGUcJJrhAGBZi6lQATRI2uhBJiAggDIAA==' }, //glimmy
	];
	const groupNpcType3: SpawnableEntity[] = [
		{ name: 'Cobra',   info: 'IB5zQUFyT09WPz9xOjl3NDRYKio9FxdhPz9PKChYOztOKipPNylmPTdSODBLNDRJDg5SNyhNAACGUE+YXVJ+RkWhblqFSUlZMjJeLi5jIyNiKCi+h26udVuWY0u7Ap9VBCAACUIBAHVABPwAASaEhTABKAQ6EIAJjBQUtUQAMmAYNc+EEJIyQGwE6VrUAEkLG18IQAyQwBohgDeeABzvOABz3eAAD3eAAD3eAA==' },
		{ name: 'Echo',    info: 'IBWe3FzE/AK2w2VmbSjB3Fy9216lsDVVTDV8eUKfr2h5e0RTTTZNOT2sy1KUoj6011ODkSiilj6w31iy3Fy631i7QJQVCQAACkIBAGAACPQAT8AAFmhIY4BgCkhIhgBSIFgta2IImCWsYgNgHPhGQEAbGdKwBwNJ0ngAKAoAAKAoAAAAoAFAABQ=' },
		{ name: 'Hariton', info: 'IBee3Fyq/AJ1w2VQbSi93Fy9216lsDVfZj62vGt+oE9QVjFJTTk8QCtNOT2jy1KFoj6r5DegwFOw31iy3Fy631h+e0aGmVe7ApYVBTAACkIBAGAACSQAT8AAFmhIY4BlDAISlSycAGEYKDGtRwkQyEAHQGwD4RlARACQBsZ0rAHA0nSYIQSWvgAKAoAAKAoAAAAoAFAABQA=' },
	];
	const deathgripNpcType: SpawnableEntity[] = [
		//spawnables: [
		{ name: 'Death Grip', info: 'ICpnOCgA/zgH0C8GegJeYUY8/kNCeUdgeUJkRidhSx5gcTlfeUJ2dEB8bTZgdkBrWU87MCWPHByxoKNbAgA+JxY2Jyc3JSUmGBgbIxVANSowJBlAMyY5LSExJRppMDBRXDdIHR2MWEaLAAD/QgBrR2hhR2uZXUt4R0FEISCaLQfPhKIFQFAAB5BACADAAAEtgAn/wgEFG4AB7wAPxBoBBJRA5f8kMAYaceP8GkUAgikmp8nABWjBQWXY8UAM0cdAabacde/iAHAbAPwQgQfEIAyAWgxKKRRfwA4DFHJFLN/BBCSeipAIAcBmmmiiq/gA' },
	];
		/*automaticArea: rect(41, 99.3, 16, 2.33),
		spawnSafe: point(42, 100),
		triggerSafe: point(42, 100),
		speed: 'sprinter'
	};*/
	const spawnableRandomArea1: Spawnable = {
		spawnables: groupNpcType1,
		spawnSafe: point(29, 61.5),
		triggerSafe: point(29, 61.5),
		speed: 'walker',
		automaticArea: rect(23, 60, 14, 2),
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRandomArea2: Spawnable = {
		spawnables: groupNpcType1,
		spawnSafe: point(82, 42),
		triggerSafe: point(82, 42),
		speed: 'trotter',
		automaticArea: rect(70.25, 41.5, 25, 2),
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRandomArea3: Spawnable = {
		spawnables: groupNpcType1,
		spawnSafe: point(83, 43),
		triggerSafe: point(83, 43),
		speed: 'trotter',
		automaticArea: rect(70.25, 41.5, 25, 3),
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRandomArea4: Spawnable = {
		spawnables: groupNpcType1,
		spawnSafe: point(79, 83),
		triggerSafe: point(79, 83),
		speed: 'walker',
		automaticArea: rect(69, 68, 29, 15),
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRandomArea5: Spawnable = {
		spawnables: groupNpcType2,
		spawnSafe: point(53.5, 100.5),
		triggerSafe: point(53.5, 100.5),
		speed: 'trotter',
		automaticArea: rect(35, 90, 35, 11),
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRandomArea6: Spawnable = {
		spawnables: groupNpcType1,
		spawnSafe: point(55.5, 61.5),
		triggerSafe: point(55.5, 61.5),
		speed: 'walker',
		automaticArea: rect(50.5, 55, 21, 7),
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRandomArea7: Spawnable = {
		spawnables: groupNpcType1,
		spawnSafe: point(29, 61.5),
		triggerSafe: point(29, 61.5),
		speed: 'walker',
		automaticArea: rect(36, 41, 16, 3),
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRandomArea8: Spawnable = {
		spawnables: groupNpcType1,
		spawnSafe: point(52, 75),
		triggerSafe: point(52, 75),
		speed: 'walker',
		automaticArea: rect(47.5, 73.5, 13, 16),
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRandomArea9: Spawnable = {
		spawnables: groupNpcType1,
		spawnSafe: point(52, 75),
		triggerSafe: point(52, 75),
		speed: 'walker',
		automaticArea: rect(42, 28, 15, 2),
		defaultTrigger: entities.trigger1x1,
	};

	const spawnableRandomAreaLochness1: Spawnable = {
		spawnables: groupNpcType2,
		spawnSafe: point(44, 55),
		triggerSafe: point(45, 47),
		speed: 'sprinter',
		automaticArea: rect(36, 46, 13, 3),
		defaultTrigger: entities.trigger1x1,
		predefinedSpawns: [
			point(44, 55)
		]
	};
	const spawnableRandomAreaLochness2: Spawnable = {
		spawnables: groupNpcType2,
		spawnSafe: point(82, 54),
		triggerSafe: point(88, 49),
		speed: 'sprinter',
		automaticArea: rect(85.5, 48, 8, 2),
		defaultTrigger: entities.trigger1x1,
		predefinedSpawns: [
			point(82, 54)
		]
	};
	const behaviourLow: ChaserBehavior = {
		onDespawnEntity: entities.enemySewersGhoulsDespawn,
		onKillEntity: 	entities.enemyDeath,
		onSpawnEntity: 	entities.enemySewersGhoulsSpawn,
		weapons: weaponsLow!,
		dropItems: [
			{ inv: invBanana, chance: 15 },
			{ inv: invApple, chance: 15 },
			{ inv: invPear, chance: 15 },
			{ inv: invMango, chance: 15 },
			{ inv: invMuffin, chance: 15 },
			{ inv: invLime, chance: 15 },
			{ inv: invCarrot, chance: 15 },
			{ inv: invLemon, chance: 15 },
			{ inv: invMRE, chance: 3 },
		],
		respawnTime: MINUTE * 3,
		despawnRespawnTime: SECOND * 5,
		damageScaleFactor: 0.2,
		healthScaleFactor: 0.7,
	};
	const behaviourMed: ChaserBehavior = {
		onDespawnEntity: entities.enemySewersGhoulsDespawn,
		onKillEntity: 	entities.enemyDeath,
		onSpawnEntity: 	entities.enemySewersGhoulsSpawn,
		weapons: weaponsMed!,
		dropItems: [
			{ inv: invBanana, chance: 7 },
			{ inv: invApple, chance: 7 },
			{ inv: invPear, chance: 7 },
			{ inv: invMango, chance: 7 },
			{ inv: invMuffin, chance: 7 },
			{ inv: invLime, chance: 7 },
			{ inv: invCarrot, chance: 7 },
			{ inv: invLemon, chance: 7 },
			{ inv: invMRE, chance: 15 },
			{ inv: inv_medicine_carex, chance: 22 }
		],
		overrideHealth: 145,
		additionalDamage: 5,
		respawnTime: MINUTE * 5,
		despawnRespawnTime: SECOND * 5,
		damageScaleFactor: 0.2,
		healthScaleFactor: 1.5,
	};
	const behaviourHigh: ChaserBehavior = {
		onDespawnEntity: entities.enemySewersGhoulsDespawn,
		onKillEntity: 	entities.enemyDeath,
		onSpawnEntity: 	entities.enemySewersGhoulsSpawn,
		weapons: weaponsHigh!,
		dropItems: [
			{ inv: invMRE, chance: 22 },
			{ inv: inv_medicine_carex, chance: 44 }
		],
		overrideHealth: 170,
		additionalDamage: 15,
		respawnTime: MINUTE * 7,
		despawnRespawnTime: SECOND * 5,
		damageScaleFactor: 0.4,
		healthScaleFactor: 4,
	};
	const behaviourGrip: ChaserBehavior = {
		onDespawnEntity: entities.deathgripDespawn,
		onKillEntity: 	entities.deathgripDespawn,
		onSpawnEntity: 	entities.deathgripSpawn,
		weapons: [weaponGrip!],
		dropItems: [
			{ inv: inv_wpn_melee_unique_krivbekhavi, chance: 99 },
			{ inv: invRose, chance: 1 }
		],
		overrideHealth: 250,
		overrideDamage: 80,
		respawnTime: MINUTE * 20,
		despawnRespawnTime: SECOND * 20,
		damageScaleFactor: 0.3,
		healthScaleFactor: 5,
	};
	/*
	const chaserLow = new DeadlyChaseNPC(lowtier, map, world, behaviourLow);
	const chaserMed = new DeadlyChaseNPC(medtier, map, world, behaviourMed);
	const chaserHigh = new DeadlyChaseNPC(hightier, map, world, behaviourHigh);
	const chaserGrip = new DeadlyChaseNPC(deathgrip, map, world, behaviourGrip);
	chaserLow.start();
	chaserMed.start();
	chaserHigh.start();
	chaserGrip.start();*/

	const tier1Common = {
		speed: 'walker',
		spawnables: groupNpcType1,
	} as Spawnable;

	const tier1Encounter: Spawnable = { // first encounter tier1
		...tier1Common,
		predefinedTriggers: [
			createTriggerPoint(61.5, 16, entities.trigger3x2)
		],
		predefinedSpawns: [
			point(59, 29)
		]
	};

	const tier1Right: Spawnable = { //  encounter2 right tier1
		...tier1Common,
		predefinedTriggers: [
			createTriggerPoint(61.5, 34, entities.trigger3x2),
			createTriggerPoint(61.5, 37, entities.trigger3x2)
		],
		predefinedSpawns: [
			point(62, 43)
		]
	};
	const tier1Left: Spawnable = {//encounter2 left tier1
		...tier1Common,
		predefinedTriggers: [
			createTriggerPoint(32.875, 38, entities.trigger4x1)
		],
		predefinedSpawns: [
			point(39, 42)
		]
	};

	const tier2Common = {
		speed: 'trotter',
		spawnables: groupNpcType2,
	} as Spawnable;

	const tier2lochness: Spawnable = { //lochness 2 tier1
		...tier2Common,
		predefinedTriggers: [
			createTriggerPoint(90.03125, 47, entities.trigger2x1)
		],
		predefinedSpawns: [
			point(81, 54)
		]
	};

	const tier2triplecage: Spawnable = { //triplecage tier2
		...tier2Common,
		predefinedTriggers: [
			createTriggerPoint(51.5, 59, entities.trigger2x1),
			createTriggerPoint(71.5, 57, entities.trigger3x3),
			createTriggerPoint(69.5, 64, entities.trigger4x4)
		],
		predefinedSpawns: [
			point(61, 62)
		]
	};

	const tier2doubleHorizontal: Spawnable = { //double horizontal tier2
		...tier2Common,
		predefinedTriggers: [
			createTriggerPoint(37.5, 73, entities.trigger4x4),
			createTriggerPoint(65, 73, entities.trigger4x4)
		],
		predefinedSpawns: [
			point(55, 75)
		]
	};

	const tier2preguard: Spawnable = { //preguard tier2
		...tier2Common,
		predefinedTriggers: [
			createTriggerPoint(34.5, 69, entities.trigger4x4),
			createTriggerPoint(38, 73, entities.trigger1x4),
			createTriggerPoint(36.5, 87, entities.trigger3x1)
		],
		predefinedSpawns: [
			point(36.5, 79)
		]
	};

	const tier2doubleCorner: Spawnable = { //double corner tier2
		...tier2Common,
		predefinedTriggers: [
			createTriggerPoint(86, 81, entities.trigger3x3),
			createTriggerPoint(96.5, 66, entities.trigger3x3)
		],
		predefinedSpawns: [
			point(96, 83)
		]
	};

	const tier3Common = {
		speed: 'sprinter',
		spawnables: groupNpcType3,
	} as Spawnable;


	const tier3doubleCornerGuard: Spawnable = { //double corner guard tier3
		...tier3Common,
		predefinedTriggers: [
			createTriggerPoint(71.5, 84 , entities.trigger3x3),
			createTriggerPoint(65, 91, entities.trigger3x3)
		],
		predefinedSpawns: [
			point(70, 92.5)
		]
	};

	const tier3gripWithGuard: Spawnable = { //grip with guard tier3
		...tier3Common,
		predefinedTriggers: [
			createTriggerPoint(60.5, 94, entities.trigger3x3),
			createTriggerPoint(36.5, 95, entities.trigger3x3)
		],
		predefinedSpawns: [
			point(48, 101)
		]
	};

	const tier3guard: Spawnable = { //guard tier3
		...tier3Common,
		predefinedTriggers: [
			createTriggerPoint(36.5, 82, entities.trigger3x1)
		],
		predefinedSpawns: [
			point(36.5, 99.5)
		]
	};

	const LochnessCommon = {
		speed: 'sprinter',
		spawnables: groupNpcType2,
	} as Spawnable;

	const lochness1: Spawnable = { //lochness 1 tier1
		...LochnessCommon,
		predefinedTriggers: [
			createTriggerPoint(45.5625, 46, entities.trigger2x1)
		],
		predefinedSpawns: [
			point(43, 55)
		]
	};

	const lochness2: Spawnable = { //lochness 2 tier1
		...LochnessCommon,
		predefinedTriggers: [
			createTriggerPoint(90.03125, 47, entities.trigger2x1)
		],
		predefinedSpawns: [
			point(80, 54)
		]
	};

	const lochness3: Spawnable = { //lochness3 tier1
		...LochnessCommon,
		predefinedTriggers: [
			createTriggerPoint(50, 79.5, entities.trigger2x1),

			createTriggerPoint(42.5, 79, entities.trigger4x1),
			createTriggerPoint(46.5, 79, entities.trigger4x1),
			createTriggerPoint(51.5, 79, entities.trigger2x1)
		],
		predefinedSpawns: [
			point(47, 86.75)
		]
	};

	const tierGrip: Spawnable = {
		speed: 'sprinter',
		spawnables: deathgripNpcType,
		predefinedTriggersWithSpawns: [
			{//grip with guard tier3
				triggers: [
					createTriggerPoint(60.5, 94, entities.trigger3x3),
					createTriggerPoint(36.5, 95, entities.trigger3x3)
				],
				spawns: [
					point(48.25, 101)
				]
			}
		]
		/*
			61.5, 16, entities.trigger3x2 => 59, 29 //first encounter tier1
			61.5, 34, entities.trigger3x2 => 62, 43 //encounter2 right tier1
			32.875, 38, entities.trigger4x1 => 39, 42 //encounter2 left tier1
			45.5625, 46, entities.trigger2x1 => 43, 55 //lochness 1 tier1
			90.03125, 47, entities.trigger2x1 => 81, 54 //lochness 2 tier1
			51.5, 59, entities.trigger2x1 + 71.5, 57, entities.trigger3x3 + 69.5, 64, entities.trigger4x4 => 61, 62 //triplecage tier2
			37.5, 73, entities.trigger4x4 + 65, 73, entities.trigger4x4 => 55, 75 //double horizontal tier2
			50, 79.5, entities.trigger2x1 => 47, 86.75 //lochness3 tier1
			34.5, 69, entities.trigger4x4 + 38, 73, entities.trigger1x4 + 36.5, 82, entitites.trigger3x1 => 36.5, 79 //preguard tier2
			86, 81, entities.trigger3x3, + 96.5, 66, entitites.trigger3x3 => 96, 83 //double corner tier2
			71.5, 84 , entities.trigger3x3 + 65, 91, entities.trigger3x3 => 70, 92.5 //double corner guard tier3
			60.5, 94, entities.trigger3x3 + 36.5, 95, entities.trigger3x3 => 48, 101 //grip with guard tier3
			36.5, 87, entities.trigger3x1 => 36.5, 99.5 //guard tier3*/
	};

	[
		// Tier 1
		new DeadlyChaseNPC(tier1Encounter, map, world, behaviourLow),
		new DeadlyChaseNPC(tier1Right, map, world, behaviourLow),
		new DeadlyChaseNPC(tier1Left, map, world, behaviourLow),

		// Tier 2
		new DeadlyChaseNPC(tier2lochness, map, world, behaviourMed),
		new DeadlyChaseNPC(tier2triplecage, map, world, behaviourMed),
		new DeadlyChaseNPC(tier2doubleHorizontal, map, world, behaviourMed),
		new DeadlyChaseNPC(tier2preguard, map, world, behaviourMed),
		new DeadlyChaseNPC(tier2doubleCorner, map, world, behaviourMed),

		// Tier 3
		new DeadlyChaseNPC(tier3doubleCornerGuard, map, world, behaviourHigh),
		new DeadlyChaseNPC(tier3gripWithGuard, map, world, behaviourHigh),
		new DeadlyChaseNPC(tier3guard, map, world, behaviourHigh),

		// Lochness1
		new DeadlyChaseNPC(lochness1, map, world, behaviourHigh),
		new DeadlyChaseNPC(lochness2, map, world, behaviourHigh),
		new DeadlyChaseNPC(lochness3, map, world, behaviourHigh),

		new DeadlyChaseNPC(tierGrip, map, world, behaviourGrip),

		//randomized triggers
		new DeadlyChaseNPC(spawnableRandomArea1, map, world, behaviourLow),
		new DeadlyChaseNPC(spawnableRandomArea2, map, world, behaviourLow),
		new DeadlyChaseNPC(spawnableRandomArea3, map, world, behaviourLow),
		new DeadlyChaseNPC(spawnableRandomArea4, map, world, behaviourMed),
		new DeadlyChaseNPC(spawnableRandomArea5, map, world, behaviourLow),
		new DeadlyChaseNPC(spawnableRandomArea6, map, world, behaviourLow),
		new DeadlyChaseNPC(spawnableRandomArea7, map, world, behaviourLow),
		new DeadlyChaseNPC(spawnableRandomArea8, map, world, behaviourLow),
		new DeadlyChaseNPC(spawnableRandomArea9, map, world, behaviourLow),
		new DeadlyChaseNPC(spawnableRandomAreaLochness1, map, world, behaviourMed),
		new DeadlyChaseNPC(spawnableRandomAreaLochness2, map, world, behaviourMed),
	].forEach(e => world.aiController!.add(e));

	return map;
}
