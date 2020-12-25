import * as fs from 'fs';
import { /*sample, */ random } from 'lodash';
import * as entities from '../../common/entities';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import {
	addSpawnPointIndicators, generateTileIndicesAndCollidersAndWaterMap, removePonies, worldForTemplates, createRadroach, removeSeasonalObjects
} from '../mapUtils';
import { serverMapInstanceFromTemplate, createServerMap, copyMapTiles, deserializeMap, lockTile } from '../serverMap';
import { TileType, MapType, MapFlags, Season, Holiday, ServerFlags } from '../../common/interfaces';
import { rect } from '../../common/rect';
import { createAddLight, /*createSignWithText,*/ createWoodenFenceMaker, createBoxOfLanterns } from '../controllerUtils';
import { setEntityName, updateEntityOptions, setEntityAnimation } from '../entityUtils';
import { getNextToyOrExtra /*, holdItem*/ } from '../playerUtils';
//import { tileWidth, tileHeight } from '../../common/constants';
import { LightController, UpdateController } from '../controllers';
import { resetRegionUpdates } from '../serverRegion';
import { point } from '../../common/utils';
import { ParticleRadiationAnimation } from '../../common/entities';
import { placeInRow, pierBridge, tent2blue, woodenbridge, tent3 } from '../mapBuildings';

const islandMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'island.json'), 'utf8'));

let islandMapTemplate: ServerMap | undefined;

function addSeasonalObjects(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	const isWinter = season === Season.Winter;
	const isAutumn = season === Season.Autumn;
	//const isSpring = season === Season.Spring;
	//const isSummer = season === Season.Summer;
	//const isHalloween = holiday === Holiday.Halloween;
	const isChristmas = holiday === Holiday.Christmas;
	const isNewYears = holiday === Holiday.NewYears;
	//const isEaster = holiday === Holiday.Easter;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	//function addEntities(entities: ServerEntity[]) {
	//	return entities.map(add);
	//}


	if (isChristmas || isNewYears) {
		add(entities.pinexmas(27.09375, 26.875));
		add(entities.pinexmasstump(27.1875, 25.625));
		add(entities.xmasLight(25.031, 25.500));
		add(entities.xmasLight(26.813, 22.458));
		add(entities.xmasLight(26.344, 24.167));
		add(entities.xmasLight(26.844, 19.667));
		add(entities.xmasLight(25.719, 23.333));
		add(entities.xmasLight(27.656, 23.917));
		add(entities.xmasLight(27.500, 21.417));
		add(entities.xmasLight(26.250, 21.083));
		add(entities.xmasLight(27.219, 26.208));
		add(entities.xmasLight(26.344, 25.667));
		add(entities.xmasLight(25.844, 25.875));
		add(entities.xmasLight(28.594, 25.750));
		add(entities.xmasLight(28.031, 24.083));
		add(entities.xmasLight(27.594, 25.625));
		add(entities.xmasLight(27.469, 19.958));
		add(entities.xmasLight(28.406, 23.542));
		add(entities.xmasLight(29.125, 25.167));
		add(entities.xmasLight(27.969, 22.167));
		add(entities.giftPilePine(27.0625, 26.917));
		add(entities.giftPile1(36.3125, 26.125));
		add(entities.giftPile4(33.25, 19.875));
		add(entities.giftPile5(21.1875, 26.375));
		add(entities.gift3(36.875, 38.25));
	}

	if (isAutumn) {
		add(entities.leaves5(18.41, 21.46));
		add(entities.leaves2(21.59, 18.17));
		add(entities.leaves2(23.56, 18));
		add(entities.leaves1(22.00, 17.21));
		add(entities.leaves1(22.47, 20.00));
		add(entities.leaves2(33.69, 25.42));
		add(entities.leaves1(33.47, 26.75));
		add(entities.leaves1(35.66, 27.08));
		add(entities.leaves3(30.31, 24.04));
		add(entities.leaves1(31.56, 23.292));
		add(entities.leaves1(26.03125, 23.5));
		add(entities.leaves3(8.84, 17.04));
		add(entities.leaves2(8.91, 15.25));
		add(entities.leaves1(10.44, 16.46));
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
	}

	const map = (instanced && islandMapTemplate) ?
		serverMapInstanceFromTemplate(islandMapTemplate) :
		createServerMap('island', MapType.Island, 7, 7, TileType.Water, instanced ? MapUsage.Party : MapUsage.Public);

	map.usage = instanced ? MapUsage.Party : MapUsage.Public;
	map.spawnArea = rect(38.1875, 36.875, 1.5, 0.5);
	map.flags |= MapFlags.EdibleGrass | MapFlags.EditableEntitiesFire;
	map.spawns.set('house', rect(38, 27, 2, 1));

	if (islandMapTemplate) {
		copyMapTiles(map, islandMapTemplate);
	} else {
		deserializeMap(map, islandMapData);
	}

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const addEntities = (entities: ServerEntity[]) => entities.map(add);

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


	add(entities.crate1A(29.6875, 19.959));
	add(entities.crate1BTall(29.84375, 20));
	add(entities.crate1B(30.625, 19.125));
	add(entities.crateCover2Tall(29.84375, 20));
	add(entities.crateCover3(30.625, 19.125));

	add(entities.crate2ATall(31.65625, 18.75));
	add(entities.crate3B(31.65625, 18.75));

	add(entities.crate1A(32.906, 19.417));
	add(entities.crate1B(33.969, 19.042));
	add(entities.crate1ATall(33.406, 19.875));
	add(entities.crateCover4Tall(33.406, 19.875));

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

	const boxOfGuns = add(entities.boxGuns(30.71875, 19.875));
	setEntityName(boxOfGuns, 'Box of guns!');

	const boxOfMelee = add(entities.boxMelee(29.90625, 20.75));
	setEntityName(boxOfMelee, 'Box of melee weapons!');

	const boxOfExplosives = add(entities.boxExplosives(34.03125, 19.75));
	setEntityName(boxOfExplosives, 'Box of explosives!');

	const addHouseTeleport = (x: number, y: number) => {
		add(entities.mmWallLeft(x, y));
		add(entities.mmWallMiddle2(x + 5.03125, y));
		add(entities.mmWallRight(x + 6.4375, y));
		add(entities.mmWallMiddle1(x + 1.375, y));
		add(entities.mmWallDoorway(x + 2.78125, y));
		add(entities.mmPillar1(x + 0.59375, y + 0.125));
		add(entities.mmPillar2(x + 5.125, y + 0.125));
		add(entities.mmPillar3(x + 6.40625, y + 0.125));
		add(entities.mmRoofLeft(35.125, 26.167));
		placeInRow(35.96875, 26.167, 8, 0.75, entities.mmRoofMiddle, world, map);
		add(entities.mmRoofRight(41.96875, 26.167));
		add(entities.mmTruba(x + 0.34375, y + 1));
		add(entities.mmWindowHouse(x + 1.09375, y));
		add(entities.mmVines1(x + 5.65625, y));
		add(entities.mmWindowLight(x + 1.9375, y));

		add(entities.collider3x3nofly(36.03125, 22.75));
		add(entities.collider3x3nofly(39.03125, 22.75));

		add(entities.collider1x1nofly(35.625, 21.709));
		add(entities.collider3x1nofly(36.625, 21.709));
		add(entities.collider3x1nofly(39.625, 21.709));
		add(entities.collider1x3nofly(35.03125, 21.709));
		add(entities.collider1x3nofly(41.65625, 21.709));

		lockTile(map, x, y);
		lockTile(map, x + 1, y);
		lockTile(map, x + 2, y);
		lockTile(map, x + 3, y);
		lockTile(map, x + 4, y);
		lockTile(map, x + 5, y);
		lockTile(map, x + 6, y);
		lockTile(map, x, y - 1);
		lockTile(map, x + 1, y - 1);
		lockTile(map, x + 2, y - 1);
		lockTile(map, x + 3, y - 1);
		lockTile(map, x + 4, y - 1);
		lockTile(map, x + 5, y - 1);
		lockTile(map, x + 6, y - 1);
	};
	addHouseTeleport(35.40625, 25.625);
	add(entities.triggerHouseDoor(39.21875, 25.75)).trigger = (_, client) => goToMap(world, client, 'house');

	add(entities.mmInbox2(133.3125, 16.0417));

	add(createBoxOfLanterns(29.5, 25.75));

	const boxOfFruits = add(entities.boxFruits(40.375, 18.75));
	setEntityName(boxOfFruits, 'Box of fruits');

	/*const types = entities.stashEntities.map(e => e.type);

	const itemSign = add(entities.signQuest(24.41, 25.00));
	itemSign.interact = (_, client) => {
		const index = types.indexOf(client.pony.options!.hold || 0);
		holdItem(client.pony, types[(index + 1) % types.length]);
	};
	setEntityName(itemSign, 'Item stash');*/

	/*const addTorch = createAddLight(world, map, entities.torch);

	addTorch(25.00, 24.00);*/

	add(entities.lanternOn(27.0625, 16.625));
	add(entities.lanternOn(17.78125, 47.5));
	add(entities.lanternOn(33.03125, 46.875));

//pier
	pierBridge(37.34375, 31.209, false, true, world, map);
	add(entities.triggerBoat(38.875, 38.875)).interact = (_, client) => goToMap(world, client, '', 'harbor');
	add(entities.lanternOn(40.09375, 38.75));
//island
	addEntities(entities.tree(34.09375, 45.875, 0));
	tent2blue(30.9375, 46, world, map);

	woodenbridge(19, 35.584, world, map);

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

	tent3(12.75, 29.25, world, map);
	add(entities.bedrollopen(11.344, 26.833));
	add(entities.mrebox(14, 28.125));
	add(entities.mrebox(13.219, 27.792));
	add(entities.mreboxTall(14, 28.125));
	add(entities.lanternOn(13.594, 28.167));


	addEntities(entities.tree4(23.15625, 45.25, 0));

	const addWoodenFence = createWoodenFenceMaker(world, map);

	addWoodenFence(42, 22, 1);
	addWoodenFence(43, 21, 1, false, false, true);

	addWoodenFence(43, 18, 1, false);
	addWoodenFence(29, 18, 14);
	addWoodenFence(29, 18, 7, false, true);
	addWoodenFence(29, 25, 1, true, true, false);
	addWoodenFence(32, 25, 4, true, false, false);

	addEntities(entities.tree(40.71875, 16.75, 0));
	addEntities(entities.tree5(31.875, 51, 0));
	add(entities.tree3(16.78125, 35.75, 0));


	addEntities(entities.tree(8.46875, 29.25, 0));

	addEntities(entities.tree5(45.71875, 30.875, 0));
	add(entities.largeLeafedBush2(46.25, 31));
	add(entities.largeLeafedBush4(45.34375, 31.5));


	addEntities(entities.tree5(20.15625, 24.5, 1));

	add(entities.treeStump1(13.90625, 34.5));

	/*add(entities.waterRock1(28.56, 13.75));
	add(entities.waterRock1(16.25, 20.88));
	add(entities.waterRock1(38.9375, 32.25));
	add(entities.waterRock1(41.96875, 18.5));
	add(entities.waterRock2(40.22, 17.50));
	add(entities.waterRock2(20.34, 15.75));
	add(entities.waterRock2(15.41, 34.13));
	add(entities.waterRock3(15.16, 34.67));
	add(entities.waterRock3(20.88, 15.50));
	add(entities.waterRock4(40.72, 17.29));
	add(entities.waterRock4(28.22, 13.25));
	add(entities.waterRock5(28.66, 13.17));
	add(entities.waterRock5(16.84, 20.42));
	add(entities.waterRock5(14.44, 30.50));
	add(entities.waterRock5(25.96875, 34.125));
	add(entities.waterRock5(36.63, 14.75));
	add(entities.waterRock6(36.25, 14.54));
	add(entities.waterRock6(14.84, 34.29));
	add(entities.waterRock6(39.8125, 34.625));
	add(entities.waterRock7(20.34, 15.25));
	add(entities.waterRock7(23.96875, 36.25));
	add(entities.waterRock8(14.13, 30.79));
	add(entities.waterRock8(16.28, 20.21));
	add(entities.waterRock9(36.78, 14.29));
	add(entities.waterRock9(13.97, 30.33));
	add(entities.waterRock10(14.50, 25.83));
	add(entities.waterRock10(18.88, 40.75));
	add(entities.waterRock11(25.37, 13.75));
	add(entities.waterRock11(18.44, 40.58));
	add(entities.waterRock11(15.41, 24.33));
	add(entities.waterRock4(15.13, 23.96));
	add(entities.waterRock11(35.38, 31.08));
	add(entities.waterRock8(35.09, 30.71));
	add(entities.waterRock3(34.03, 29.79));
	add(entities.waterRock4(34.31, 29.67));
	add(entities.waterRock4(24.50, 35.92));
	add(entities.waterRock3(33.28125, 37.375));
	add(entities.waterRock4(32.90625, 37));
	add(entities.waterRock3(41.63 + 0.5, 29.38));
	add(entities.waterRock5(41.84 + 0.5, 29.83));
	add(entities.waterRock7(42.13 + 0.5, 29.42));
	add(entities.waterRock8(42.19 + 0.5, 29.79));

	add(entities.waterRock2(36.50, 38.63));
	add(entities.waterRock3(36.13, 38.96));
	add(entities.waterRock4(36.56, 39.13));

	add(entities.waterRock7(22.66, 41.08));
	add(entities.waterRock1(22.63, 40.83));
	add(entities.waterRock5(23.13, 40.88));
	add(entities.waterRock8(22.25, 40.92));

	add(entities.waterRock1(5.34, 23.71));
	add(entities.waterRock1(13.28, 14.33));
	add(entities.waterRock1(11.19, 24.83));
	add(entities.waterRock3(10.94, 25.21));
	add(entities.waterRock3(6.31, 18.92));
	add(entities.waterRock3(13.59, 14.71));
	add(entities.waterRock5(13.84, 14.17));
	add(entities.waterRock4(11.38, 25.13));
	add(entities.waterRock6(6.41, 15.92));
	add(entities.waterRock8(5.16, 23.13));
	add(entities.waterRock10(6.06, 16.33));
	add(entities.waterRock11(14.66, 20.75));*/

	//add(entities.flower3Pickable(30.25, 24.92)).interact = (_, { pony }) => holdItem(pony, entities.flowerPick.type);


	// topleft
	addEntities(entities.tree(15.3125, 15.5, 2 + 8));
	add(entities.campfire(17.375, 16.375));
	add(entities.bench1(17.40625, 14.5));

	add(entities.clothesrack1(18.1875, 27.5));
	add(entities.benchtableTaburet(47.125, 28.875));
	add(entities.benchtableTaburet(48.125, 27.5));

	add(entities.cartCover1(34.5, 24.375));
	add(entities.cartBody(34.5, 24.375));
	add(entities.cartBodyBack(34.5, 23.75));

	addEntities(entities.tree4(33.656, 16.667, 0));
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

	addEntities(entities.tree(24.59375, 34.5, 0));
	addEntities(entities.tree5(41.5, 31, 0));
	addEntities(entities.pine(45.094, 20, 0));
	addEntities(entities.pine(30.625, 35, 0));
	addEntities(entities.pine3(25.906, 36.917, 0));
	addEntities(entities.pine3(11.094, 19.042, 0));
	addEntities(entities.pine3(19.813, 19.125, 0));
	addEntities(entities.pine3(18.313, 51.042, 0));
	addEntities(entities.pine3(27.844, 43.750, 0));
	addEntities(entities.pine3(32, 34, 0));
	addEntities(entities.pine4(34.0625, 31.5, 0));
	addEntities(entities.pine4(15.875, 47.5, 0));
	addEntities(entities.pine4(17.46875, 25.417, 0));
	addEntities(entities.pine4(35.031, 15.458, 0));
	addEntities(entities.pine4(11.969, 16.333, 0));
	addEntities(entities.pine4(7.969, 33.667, 0));
	addEntities(entities.pine5(27.406, 35.875, 0));
	addEntities(entities.pine5(21.750, 15.958, 0));
	addEntities(entities.pine5(9.969, 36.917, 0));
	addEntities(entities.pine5(24.688, 44.958, 0));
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
	addEntities(entities.tree4(43.313, 31.667, 0));
	addEntities(entities.tree4(20, 51.833, 0));
	addEntities(entities.tree4(17.938, 34.833, 0));
	addEntities(entities.tree4(32.313, 25, 0));
	addEntities(entities.tree5(24.156, 51.417, 0));
	addEntities(entities.tree5(7.281, 31.042, 0));
	addEntities(entities.tree5(24.063, 17, 0));
	addEntities(entities.tree5(28.125, 22.625, 0));
	add(entities.tree2(27.28125, 23.5, 0));
	add(entities.tree3(28.4375, 23.709));
	add(entities.tree2(22.719, 51.708));
	add(entities.tree3(23.313, 52.167));
	addEntities(entities.tree7(49.063, 25.583, 0));
	add(entities.tree3(45.750, 21.792));
	add(entities.tree2(46.125, 22.625));
	add(entities.tree2(48.531, 26.583));
	add(entities.treeStump1(20.78125, 25.75));
	add(entities.treeStump1(29, 33));
	add(entities.treeStump1(47.563, 23.833));
	add(entities.treeStump1(36.688, 16));
	add(entities.treeStump1(21.063, 50.917));
	add(entities.treeStump2(26.563, 33.750));
	add(entities.treeStump2(14.219, 34.792));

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
	add(entities.waterRock5(36, 32.958));
	add(entities.waterRock4(35.750, 33.208));
	add(entities.waterRock5(49.781, 29));
	add(entities.waterRock5(32.094, 15.375));
	add(entities.waterRock5(12.125, 15));
	add(entities.waterRock5(7.844, 23));
	add(entities.waterRock5(12.813, 19.958));
	add(entities.waterRock5(18.313, 53.333));
	add(entities.waterRock6(37.063, 49));
	add(entities.waterRock6(13.219, 19.833));
	add(entities.waterRock6(50.156, 29.292));
	add(entities.waterRock6(41.0625, 32.917));
	add(entities.waterRock10(40.6875, 33.042));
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
	add(entities.waterRock4(14, 51.042));
	add(entities.waterRock11(14.406, 51.292));
	add(entities.waterRock11(27, 52.750));
	add(entities.waterRock11(36.781, 44.292));
	add(entities.waterRock11(50.344, 28.875));
	add(entities.waterRock11(20.594, 14.458));
	add(entities.waterRock11(10.969, 20.875));
	add(entities.waterRock8(10.719, 21.083));


	addEntities(createRadroach([
		point(23.19, 25.63),
		point(19.75, 26.13),
		point(18.44, 29.04),
		point(19.88, 31.46),
		point(19.94, 33.04),
		point(22.88, 33.67),
		point(23.69, 31.67),
		point(25.09, 32.33),
		point(26.16, 31.13),
		point(27.59, 30.67),
		point(31.75, 31.17),
		point(32.81, 33.79),
		point(34.03, 34.67),
		point(34.69, 35.75),
		point(36.03, 34.83),
		point(34.94, 33.67),
		point(33.63, 34.83),
		point(32.22, 33.25),
		point(32.31, 31.21),
		point(29.78, 30.54),
		point(29.25, 28),
		point(32.47, 27.08),
		point(32.91, 22.25),
		point(33.34, 20.46),
		point(34.66, 19.71),
		point(33.88, 26.63),
		point(35.28, 25.38),
		point(36.59, 26.79),
		point(37.41, 30.42),
		point(40.31, 27.29),
		point(42.38, 27.13),
		point(41.44, 24.38),
		point(37.78, 25),
		point(36.06, 26.42),
		point(35.34, 24.29),
		point(33.13, 25.83),
		point(30.06, 25.13),
		point(27.78, 28.33),
		point(26.5, 26.38),
		point(24.44, 30.38),
		point(24.5, 27.71),
	]));

	map.controllers.push(new LightController(world, map));
	map.controllers.push(new UpdateController(map));

	if (DEVELOPMENT) {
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

	for (const region of map.regions) {
		region.clients = [];
		removePonies(region.entities);
		removePonies(region.movables);
		resetRegionUpdates(region);
	}
}
