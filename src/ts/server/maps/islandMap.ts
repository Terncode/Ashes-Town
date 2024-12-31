import * as fs from 'fs';
import * as entities from '../../common/entities';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import {
	addSpawnPointIndicators, generateTileIndicesAndCollidersAndWaterMap, removePonies,
	worldForTemplates, createRadroach, removeSeasonalObjects, createAddToMap, cycleEntity
} from './utils/mapUtils';
import { serverMapInstanceFromTemplate, createServerMap, copyMapTiles, deserializeMap } from '../serverMap';
import { TileType, MapFlags, ServerFlags } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import { createCoolDownGive, createWoodenFenceMaker } from '../controllerUtils';
import { setEntityName, updateEntityOptions, setEntityAnimation } from '../entityUtils';
import { LightController, UpdateController } from '../controllers';
import { resetRegionUpdates } from '../serverRegion';
import { point, random, sample } from '../../common/utils';
import { ParticleRadiationAnimation } from '../../common/entities';
import { partyhouse, pierBridge, tentTriangle, bridgeWood, tentLong, xmasTree } from '../mapBuildings';
import { getNextToyOrExtra } from '../toysServer';
import { Season, Holiday, MapType } from '../../common/interfaces/commonInterfaces';
import { setOverrideZ } from '../../common/entities/entityUtils';
import { isNight } from '../../common/timeUtils';
import { mainMinimapMap } from './utils/minimap';

const islandMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'island.json'), 'utf8'));

let islandMapTemplate: ServerMap | undefined;

function addSeasonalObjects(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	const isWinter = season === Season.Winter;
	const isAutumn = season === Season.Autumn;
	const isSpring = season === Season.Spring;
	//const isSummer = season === Season.Summer;
	const isHalloween = holiday === Holiday.Halloween;
	const isChristmas = holiday === Holiday.Christmas;
	const isNewYears = holiday === Holiday.NewYears;
	//const isEaster = holiday === Holiday.Easter;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	const createEyes = (x: number, y: number) => {
		const entity = add(entities.eyes(x, y));
		let delay = 5;
		let open = true;

		entity.serverUpdate = delta => {
			delay -= delta;

			if (delay < 0) {
				if (open) {
					setEntityAnimation(entity, 0);
					delay = 0.2;
					open = false;
				} else {
					setEntityAnimation(entity, 1);
					delay = random(5, 10, true);
					open = true;
				}
			}
		};
	};
	if (isHalloween) {
		createEyes(42.469, 20.792);
		createEyes(40.719, 19.5);
		createEyes(41.219, 18);
		createEyes(40.25, 21.125);
		createEyes(26.406, 37.792);
		createEyes(23.906, 37.917);
		createEyes(24.469, 36.083);
		createEyes(33.563, 48.292);
		createEyes(35.844, 49.333);
		createEyes(34.094, 50.458);
		createEyes(7.906, 32.792);
		createEyes(9.969, 33.417);
		createEyes(9.375, 31.375);
		createEyes(16.813, 18.542);
		createEyes(14.781, 19.333);
		createEyes(15.469, 17.417);
		createEyes(16.5, 20.083);
		add(setOverrideZ(entities.jackoOnNoCollider(40.531, 26.125), 89));
		add(setOverrideZ(entities.jackoOnNoCollider(29.906, 20), 75));
		add(setOverrideZ(entities.jackoOnNoCollider(17.219, 46.5), 71));
	}

	if (isChristmas || isNewYears) {
		xmasTree(27.25, 26.875, add);
		add(entities.giftPilePine(27.0625, 26.917));
		add(entities.giftPile1(36.3125, 26.125));
		add(entities.giftPile4(32.500, 19.5));
		add(entities.giftPile5(21.1875, 26.375));
		add(entities.gift3(37.25, 38.25));
		add(entities.gift6(34.5, 19.375));
		add(entities.giftBig1(33.75, 19.25));

		add(entities.mistletoe(16.406, 16.5));
	}

	if (isAutumn) {
		add(entities.leaves4(24.125, 16.833));
		add(entities.leaves1(15.938, 16.333));
		add(entities.leaves3(11.906, 16.125));
		add(entities.leaves4(18, 34.583));
		add(entities.leaves5(24.563, 33.958));
		add(entities.leaves1(23.563, 34));
		add(entities.leaves3(43.25, 31.833));
		add(entities.leaves3(49.031, 25.667));
		add(entities.leaves2(48.125, 25.917));
		add(entities.leaves3(23.094, 45.375));
		add(entities.leaves5(24.125, 50.458));
		add(entities.leaves1(16.125, 47.625));
		add(entities.leaves1(35.719, 46.708));
		add(entities.leaves1(25.375, 33.833));
		add(entities.leaves1(20.656, 24.625));
	}

	if (isWinter) {
		add(entities.snowpony1(23, 35));
		add(entities.snowpony2(9.875, 29.875));
		add(entities.snowpony3(27.938, 17));
		add(entities.snowpony4(16.5625, 50.25));
		add(entities.snowpony5(8.750, 20.458));
		add(entities.snowpony6(28.875, 36.375));
		add(entities.snowpony7(25.563, 16.792));
		add(entities.snowpony9(24.938, 17.375));
		add(entities.snowpony1(27.438, 45.625));
		add(entities.snowpony2(25.875, 46.125));
		add(entities.snowpony5(33.844, 50.125));
	}

	if (isSpring) {
		add(entities.snowpatch5(16, 47));
		add(entities.snowpatch9a(9, 31));
		add(entities.snowpatch9b(9, 33));
		add(entities.snowpatch1(42, 25));
		add(entities.snowpatch2(42, 20));
		add(entities.snowpatch3(26, 17));
		add(entities.snowpatch5(26, 24));
	}
}

export function updateIslandMapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createIslandMap(world: World, instanced: boolean, template = false): ServerMap {
	if (!template && !islandMapTemplate) {
		islandMapTemplate = createIslandMap(worldForTemplates, false, true);
		(islandMapTemplate as any).world = world;
	}

	const map = (instanced && islandMapTemplate) ?
		serverMapInstanceFromTemplate(islandMapTemplate) :
		createServerMap(
			'island', MapType.Island, 7, 7, mainMinimapMap(0, 95, world.holiday), TileType.Water,
			instanced ? MapUsage.Party : MapUsage.Public, world
		);

	map.usage = instanced ? MapUsage.Party : MapUsage.Public;
	map.spawnArea = rect(38.6875, 35.875, 1.5, 0.5);
	map.flags |= MapFlags.EdibleGrass | MapFlags.EditableEntitiesFire;
	map.spawns.set('house', rect(38.46875, 27, 2, 1));

	if (islandMapTemplate) {
		copyMapTiles(map, islandMapTemplate);
	} else {
		deserializeMap(map, islandMapData);
	}

	const { addScreen, addWorld: add } = createAddToMap(world, map);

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

		addRadiationParticle(x, y + rand * 0.5);
		addRadiationParticle(x + 0.094 + rand, y + 0.625 + rand);
		addRadiationParticle(x + 0.2813 + rand, y + 0.875 + rand);
		addRadiationParticle(x + 0.6563 + rand, y + 0.75 + rand);
		addRadiationParticle(x + 0.813 + rand, y + 0.375 + rand);
		addRadiationParticle(x + 0.938 + rand, y + rand);
	};

	//const bookTypesGreenRed = [
	//	entities.bookHeldGreen, entities.bookHeldRed
	//].map(e => e.type);
	const bookTypesBluePurple = [
		entities.bookHeldBlue, entities.bookHeldPurple
	].map(e => e.type);

	add(entities.crate1A(29.6875, 19.959));
	add(entities.crate1BTall(29.84375, 20));
	add(entities.crate1B(30.625, 19.125));
	add(entities.crateCover2Tall(29.84375, 20));
	add(entities.crateCover3(30.625, 19.125));

	add(setOverrideZ(entities.crate2A(31.65625, 18.75), 9));
	add(entities.crate3B(31.65625, 18.75));

	add(entities.crate1A(32.906, 19.417));
	add(entities.crate1B(33.969, 19.042));
	add(entities.crate1ATall2(33.375, 19.42));
	add(entities.crateCover4Tall2(33.375, 19.42));
	add(entities.collider1x1nofly(33.375, 18.6));

	add(entities.barrel1red(34.9375, 19.17));
	add(entities.barrelburied2yellow(36, 18.042));

	add(entities.barrel1yellow(41.5625, 18.75));
	add(entities.barrel1khaki(42.40625, 19));
	add(entities.barrel1blueTall(42.40625, 19));
	add(entities.barrel1red(42.3125, 21.25));

	add(entities.barrel(3.969, 22));
	addRadiationParticles(3.969 - 0.5, 22 - 0.46);
	add(entities.barrel(6.188, 23.042));
	addRadiationParticles(6.188 - 0.5, 23.042 - 0.46);
	add(entities.barrel(5.875, 20));
	addRadiationParticles(5.875 - 0.5, 20 - 0.46);
	add(entities.barrelWake(3.969, 22));
	add(entities.barrelTall(5.531, 22.458));
	add(entities.barrel1yellow(5.531, 22.458));
	add(entities.barrelWake(5.875, 20));
	addRadiationParticles(5.875 - 0.5, 20 - 0.46);
	add(entities.barrelburied2(7.9375, 19.25));
	addRadiationParticles(7.9375 - 0.5, 19.25 - 0.46);
	add(entities.barrelburied1(6.65625, 21.75));
	addRadiationParticles(6.65625 - 0.5, 21.75 - 0.46);

	partyhouse(35.40625, 25.625, map, add);
	add(entities.triggerHouseDoor(39.40625, 25.75)).trigger = (_, client) => goToMap(world, client, 'house');

	add(entities.mmInbox2(133.3125, 16.0417));

	add(entities.lanternOn(27.0625, 16.625));
	add(entities.lanternOn(17.78125, 47.5));
	add(entities.lanternOn(33.03125, 46.875));

	//pier
	pierBridge(37.34375, 31.17, false, false, true, add);
	function boatToIsland (x:number, y:number) {
		addScreen(entities.boatToIslandFloorIsland(x + 293, y + 19));
		addScreen(entities.boatToIslandBase(x + 111, y + 52));
		addScreen(entities.boatToIslandBase2(x + 198, y + 83));
		addScreen(entities.boatToIslandOverlay(x + 255, y + 83));
		addScreen(entities.boatToIslandTop(x + 306, y + 42));
		addScreen(entities.boatToIslandTire(x + 284, y + 87));
		addScreen(entities.boatToIslandTire(x + 317, y + 86));

		addScreen(entities.boatToIslandWake(x + 220, y + 46));

		addScreen(entities.collider1x1NEnofly(x + 65, y + 50));
		addScreen(entities.collider1x1NEnofly(x + 91, y + 69));
		addScreen(entities.collider1x1NEnofly(x + 105, y + 80));

		addScreen(entities.collider1x1SEnofly(x + 67, y + 27));
		addScreen(entities.collider1x1SEnofly(x + 91, y + 9));

		addScreen(entities.collider3x1nofly(x + 131, y + 83));
		addScreen(entities.collider3x1nofly(x + 227, y + 83));
		addScreen(entities.collider3x1nofly(x + 131, y + 4));
		addScreen(entities.collider3x3nofly(x + 159, y + 4));
		addScreen(entities.collider3x1nofly(x + 159, y + 68));
		addScreen(entities.collider3x3nofly(x + 108, y + 19));
		addScreen(entities.collider2x1nofly(x + 321, y + 83));
		addScreen(entities.collider1x3nofly(x + 353, y + 12));
		addScreen(entities.collider1x3nofly(x + 329, y + 12));
		addScreen(entities.collider1x1nofly(x + 329, y + 4));
		addScreen(entities.collider1x1nofly(x + 353, y + 4));
	}
	boatToIsland(974, 894);
	//boat
	cycleEntity({
		entity: {
			entity: entities.saloonLightInsideSquare,
			x: 34.5,
			y: 35,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 34.5,
			y: 35,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.saloonLightInsideSquare,
			x: 34.5,
			y: 38.25,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 34.5,
			y: 38.25,
		}
	}, world, map, (_delta, time) => isNight(time));
	addScreen(entities.trigger1x4(1198, 892)).interact = (_, client) => goToMap(world, client, 'main', 'harbor');
	//add(entities.lanternOn(40.09375, 38.75));
	//island
	add(entities.tree(34.09375, 45.875, 0));
	tentTriangle(30.9375, 46, 'blue', 'down', add);
	add(entities.table1wide(31.563, 42.750));
	add(entities.tablefan2(31.031, 43.209));
	add(entities.terminal1down(31.625, 42.792));
	add(entities.stableLibraryBookPile2(30.750, 43.167)).interact = createCoolDownGive(sample(bookTypesBluePurple));
	add(setOverrideZ(entities.drinkWorldSparkleCola(31, 43.3), 22));
	add(entities.muffin1(32.188, 43.000));
	add(entities.bedroll(29.719, 43));

	bridgeWood(19, 35.584, add);

	add(entities.benchtableBenchRuined(26.5, 18.25));
	add(entities.benchtableTableRuined(26.5, 20.5));
	add(entities.benchtableBenchRuined2(26.5, 21));

	const toysLight = (x: number, y: number) => {
		add(entities.toysLightRed(x, y));
		add(entities.toysLightRed(x - 0.375, y - 0.5));
		add(entities.toysLightGreen(x - 0.875, y - 0.125));
		add(entities.toysLightGreen(x - 0.4375, y - 1));
		add(entities.toysLightGreen(x, y - 1.125));
		add(entities.toysLightYellow(x + 0.21875, y - 0.71));
		add(entities.toysLightYellow(x - 0.3125, y - 1.25));
		add(entities.toysLightYellow(x - 0.84375, y - 0.793));
		add(entities.toysLightBlue(x, y - 0.5));
		add(entities.toysLightBlue(x - 0.03125, y - 0.75));
	};
	toysLight(34.90625, 25.5);
	const toys = add(entities.crate1A(34.6875, 26));
	toys.interact = (_, client) => updateEntityOptions(client.pony, getNextToyOrExtra(client));
	setEntityName(toys, 'Toy stash');
	add(entities.graffitiToys(34.6875, 26));
	add(entities.lightsourceCrate1(34.6875, 26));
	add(entities.lightsourceCrate2(33.90625, 25));
	add(entities.powergenerator1(33.4375, 26));

	tentLong(12.75, 29.25, add);
	add(entities.bedrollopen(11.344, 26.833));
	add(setOverrideZ(entities.mrebox(14, 28.125), 20));
	add(entities.mrebox(14, 28.125));
	add(entities.mrebox(13.219, 27.792));
	add(entities.lanternOn(13.594, 28.167));


	add(entities.tree4(23.15625, 45.25, 0));

	const addWoodenFence = createWoodenFenceMaker(world, map);

	addWoodenFence(42, 22, 1);
	addWoodenFence(43, 21, 1, false, false, true);

	addWoodenFence(43, 18, 1, false);
	addWoodenFence(29, 18, 14);
	addWoodenFence(29, 18, 7, false, true);
	addWoodenFence(29, 25, 1, true, true, false);
	addWoodenFence(32, 25, 4, true, false, false);

	add(entities.tree(40.71875, 16.75, 0));
	add(entities.tree5(31.875, 51, 0));
	add(entities.tree3(16.78125, 35.75, 0));

	add(entities.tree(8.46875, 29.25, 0));

	add(entities.tree5(45.71875, 30.875, 0));
	add(entities.largeLeafedBush2(46.25, 31));
	add(entities.largeLeafedBush4(45.34375, 31.5));

	add(entities.tree5(20.15625, 24.5, 1));

	//add(entities.flower3Pickable(30.25, 24.92)).interact = (_, { pony }) => holdItem(pony, entities.flowerPick.type);

	// topleft
	add(entities.tree(15.3125, 15.5, 2 + 8));
	add(entities.campfire(17.375, 16.375));
	add(entities.benchFront2(17.40625, 14.5));
	add(entities.benchSeatH2(17.40625, 14.5));

	add(entities.clothesrack1(18.1875, 27.5));
	add(entities.benchtableTaburet(47.125, 28.875));
	add(entities.benchtableTaburet(48.125, 27.5));

	add(entities.wagonCoverGreen(34.5, 24.375));

	add(entities.tree4(33.656, 16.667, 0));
	add(entities.tree2(39.313, 16));
	add(entities.tree3(37.375, 15.875));
	add(entities.tree3(13.719, 16.667));

	add(entities.tree3(14.781, 48.625));
	add(entities.tree2(15.188, 49.167));
	add(entities.rock2(15.406, 48.583));
	add(entities.rock3(14.438, 48.917));
	add(entities.rock4(15.531, 49.792));

	add(entities.tree2(35.156, 49));
	add(entities.rock1(25.094, 52.167));
	add(entities.rock1(9.719, 17.708));
	add(entities.rock1(40.188, 17.625));
	add(entities.rock2(37.688, 15));
	add(entities.rock3(36.313, 45.667));
	add(entities.rock3(39, 16.708));
	add(entities.rock4(41.188, 17.375));
	add(entities.rock5(33, 46.625));
	add(entities.rock6(33.656, 47.042));
	add(entities.largeLeafedBush1(14.719, 16.208));
	add(entities.largeLeafedBush2(18.594, 45.958));
	add(entities.largeLeafedBush3(34.594, 46.708));
	add(entities.largeLeafedBush4(18.063, 45.375));
	add(entities.largeLeafedBush4(15.844, 16.083));

	add(entities.campfire(12.4375, 32.34));
	add(entities.buildingToilet(17, 46.5));

	add(entities.tree(24.59375, 34.5, 0));
	add(entities.tree5(42.5, 30.75, 0));
	add(entities.pine(45.094, 20, 0));
	add(entities.pine(30.625, 35, 0));
	add(entities.pine3(25.906, 36.917, 0));
	add(entities.pine3(11.094, 19.042, 0));
	add(entities.pine3(19.813, 19.125, 0));
	add(entities.pine3(18.313, 51.042, 0));
	add(entities.pine3(27.844, 43.750, 0));
	add(entities.pine3(32, 34, 0));
	add(entities.pine4(34.0625, 31.5, 0));
	add(entities.pine4(15.875, 47.5, 0));
	add(entities.pine4(17.46875, 25.417, 0));
	add(entities.pine4(35.031, 15.458, 0));
	add(entities.pine4(11.969, 16.333, 0));
	add(entities.pine4(7.969, 33.667, 0));
	add(entities.pine5(27.406, 35.875, 0));
	add(entities.pine5(21.750, 15.958, 0));
	add(entities.pine5(9.969, 36.917, 0));
	add(entities.pine5(24.688, 44.958, 0));
	add(entities.tree2(28.281, 44.750));
	add(entities.tree2(8.938, 30.125));
	add(entities.tree2(8.78125, 18.625));
	add(entities.tree2(19.563, 25));
	add(entities.tree2(20.688, 20.333));
	add(entities.tree3(16, 26.667));
	add(entities.tree3(9.156, 36.042));
	add(entities.tree3(30.750, 51.375));
	add(entities.tree3(35.344, 46.625));
	add(entities.tree3(45, 33.042));
	add(entities.tree3(44.094, 19.750));
	add(entities.tree4(43.313, 31.667, 0));
	add(entities.tree4(20, 51.833, 0));
	add(entities.tree4(17.938, 34.833, 0));
	add(entities.tree4(32.313, 25, 0));
	add(entities.tree5(24.156, 51.417, 0));
	add(entities.tree5(7.281, 31.042, 0));
	add(entities.tree5(24.063, 17, 0));
	add(entities.tree5(28.125, 22.625, 0));
	add(entities.tree2(27.28125, 23.5, 0));
	add(entities.tree3(28.4375, 23.709));
	add(entities.tree2(22.719, 51.708));
	add(entities.tree3(23.313, 52.167));
	add(entities.tree7(49.063, 25.583, 0));
	add(entities.tree3(45.750, 21.792));
	add(entities.tree2(46.125, 22.625));
	add(entities.tree2(48.531, 26.583));
	add(entities.treeStump1(20.78125, 25.75));
	add(entities.treeStump1(29, 33));
	add(entities.treeStump1(47.563, 23.833));
	add(entities.treeStump1(36.688, 16));
	add(entities.treeStump1(21.063, 50.917));
	add(entities.treeStump2(26.563, 33.750));
	add(entities.treeStump2(14, 34.625));
	add(entities.treeStump2(43.6875, 24.5));

	add(entities.waterRock1(9.906, 39.083));
	add(entities.waterRock1(17.844, 24.417));
	add(entities.waterRock1(19.969, 14.417));
	add(entities.waterRock1(40.969, 15.333));
	add(entities.waterRock1(46.875, 33.083));
	add(entities.waterRock1(26.906, 53.042));
	add(entities.waterRock1(17.875, 44.667));
	add(entities.waterRock2(18.094, 52.917));
	add(entities.waterRock2(26.125, 43.125));
	add(entities.waterRock2(7.156, 36.083));
	add(entities.waterRock2(16.125, 19));
	add(entities.waterRock2(7.281, 18));
	add(entities.waterRock3(18.156, 19.958));
	add(entities.waterRock3(41, 15.375));
	add(entities.waterRock3(47.875, 21.375));
	add(entities.waterRock3(47.313, 32.708));
	add(entities.waterRock3(18.375, 36.750));
	add(entities.waterRock4(18.094, 36.917));
	add(entities.waterRock4(6.750, 36.417));
	add(entities.waterRock4(5.969, 34.083));
	add(entities.waterRock4(6.781, 18));
	add(entities.waterRock4(17.750, 20.125));
	add(entities.waterRock4(20.375, 14));
	add(entities.waterRock4(31.656, 15.417));
	add(entities.waterRock4(48.156, 21.167));
	add(entities.waterRock4(22.969, 44.375));
	add(entities.waterRock4(27.406, 53.167));
	add(entities.waterRock5(33.813, 52.042));
	add(entities.waterRock5(36.75, 33.09));
	add(entities.waterRock5(49.781, 29));
	add(entities.waterRock5(32.094, 15.375));
	add(entities.waterRock5(12.125, 15));
	add(entities.waterRock5(7.844, 23));
	add(entities.waterRock5(12.813, 19.958));
	add(entities.waterRock5(18.313, 53.333));
	add(entities.waterRock6(37.063, 49.25));
	add(entities.waterRock6(13.219, 19.833));
	add(entities.waterRock6(50.156, 29.292));
	add(entities.waterRock6(42.0625, 33.875));
	add(entities.waterRock10(41.75, 34.25));
	add(entities.waterRock7(36.813, 48.958));
	add(entities.waterRock7(20.156, 23.208));
	add(entities.waterRock8(19.719, 23.417));
	add(entities.waterRock8(37.156, 32.833));
	add(entities.waterRock8(28.063, 38.083));
	add(entities.waterRock7(27.813, 37.958));
	add(entities.waterRock8(35.156, 14));
	add(entities.waterRock8(24.156, 15));
	add(entities.waterRock9(11.719, 15.583));
	add(entities.waterRock9(5.094, 21.583));
	add(entities.waterRock9(23.219, 37.125));
	add(entities.waterRock9(25.719, 43.458));
	add(entities.waterRock10(28.156, 37.792));
	add(entities.waterRock10(22.938, 36.875));
	add(entities.waterRock10(10.281, 39.167));
	add(entities.waterRock10(7.156, 36.625));
	add(entities.waterRock10(23.750, 15.375));
	add(entities.waterRock10(32.344, 15.042));
	add(entities.waterRock10(42.688, 16.542));
	add(entities.waterRock10(48.313, 21.583));
	add(entities.waterRock10(34.125, 51.833));
	add(entities.waterRock10(14, 50.917));
	add(entities.waterRock4(13.875, 51.042));
	add(entities.waterRock11(14.406, 51.292));
	add(entities.waterRock11(27.25, 52.75));
	add(entities.waterRock11(36.781, 44.292));
	add(entities.waterRock11(50.344, 28.875));
	add(entities.waterRock11(20.594, 14.458));
	add(entities.waterRock11(10.969, 20.875));
	add(entities.waterRock8(10.719, 21.083));


	add(createRadroach([
		point(19.97, 38.17),
		point(21.31, 32.33),
		point(28.63, 31.38),
		point(32.44, 28.96),
		point(34.59, 29.92),
		point(39.22, 27.67),
		point(43.38, 27.83),
		point(46.75, 25.38),
		point(44.28, 23),
		point(43.72, 19.96),
		point(39.97, 19.17),
		point(31.13, 21.46),
		point(31.09, 27.33),
		point(28.69, 28.96),
		point(23.88, 28),
		point(24.06, 19.08),
		point(21.19, 17.58),
		point(21.91, 20.83),
		point(22.94, 26.63),
		point(19.97, 32.71),
		point(19.56, 48.17),
		point(19.56, 48.17),
		point(28.94, 50.33),
		point(34.09, 48.13),
		point(30.72, 47.21),
		point(25.56, 47.42),
		point(21.78, 46.63),
	]));


	map.controllers.push(new LightController(world, map));
	map.controllers.push(new UpdateController(map));

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	if (!islandMapTemplate) {
		generateTileIndicesAndCollidersAndWaterMap(map);
	}

	updateIslandMapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateIslandMapSeason;

	return map;
}

export function resetIslandMap(map: ServerMap) {
	copyMapTiles(map, islandMapTemplate!);

	for (const region of map.__regions) {
		region.subClients = [];
		removePonies(region.entities);
		removePonies(region.movables);
		resetRegionUpdates(region);
	}
}
