import * as fs from 'fs';
import { sample, random } from 'lodash';
import * as entities from '../../common/entities';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import {
	addSpawnPointIndicators, generateTileIndicesAndCollidersAndWaterMap, removePonies, worldForTemplates, createRadroach
} from '../mapUtils';
import { serverMapInstanceFromTemplate, createServerMap, copyMapTiles, deserializeMap, lockTile } from '../serverMap';
import { TileType, MapType, MapFlags, Season } from '../../common/interfaces';
import { rect } from '../../common/rect';
import { createAddLight, createSignWithText, createWoodenFenceMaker, createBoxOfLanterns } from '../controllerUtils';
import { setEntityName, updateEntityOptions, setEntityAnimation } from '../entityUtils';
import { getNextToyOrExtra, holdItem } from '../playerUtils';
import { tileWidth, tileHeight } from '../../common/constants';
import { LightController, UpdateController } from '../controllers';
import { resetRegionUpdates } from '../serverRegion';
import { point } from '../../common/utils';
import { ParticleRadiationAnimation } from '../../common/entities';
import { placeInRow, pierBridge, tent2blue} from '../mapBuildings';

const islandMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'island2.json'), 'utf8'));

let islandMapTemplate: ServerMap | undefined;

export function createIslandMap(world: World, instanced: boolean, template = false): ServerMap {
	if (!template && !islandMapTemplate) {
		islandMapTemplate = createIslandMap(worldForTemplates, false, true);
	}

	const map = (instanced && islandMapTemplate) ?
		serverMapInstanceFromTemplate(islandMapTemplate) :
		createServerMap('island', MapType.Island, 7, 7, TileType.Water, instanced ? MapUsage.Party : MapUsage.Public);

	map.usage = instanced ? MapUsage.Party : MapUsage.Public;
	map.spawnArea = rect(28.3125, 36, 1.5, 0.5);
	map.flags |= MapFlags.EdibleGrass | MapFlags.EditableEntitiesFire;
	map.spawns.set('house', rect(28, 24, 2, 1));

	if (islandMapTemplate) {
		copyMapTiles(map, islandMapTemplate);
	} else {
		deserializeMap(map, islandMapData);
	}

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const addEntities = (entities: ServerEntity[]) => entities.map(add);


	add(entities.crate1A(41.094, 21.542));
	add(entities.crate1BHigh(41.281, 21.625));
	add(entities.crate1B(41.781, 20.458));
	add(entities.crate1A(44.000, 24.292));
	add(entities.crate3A(42.938, 24.000));
	add(entities.crate1B(43.531, 23.208));
	add(entities.crateCover2Tall(41.281, 21.625));
	add(entities.crateCover3(41.781, 20.458));
	add(entities.crateCover4(44.000, 24.292));

	const boxOfGuns = add(entities.boxGuns(42.15625, 21.625));
	setEntityName(boxOfGuns, 'Box of guns!');

	const boxOfMelee = add(entities.boxMelee(40.8125, 22.375));
	setEntityName(boxOfMelee, 'Box of melee weapons!');

	const boxOfExplosives = add(entities.boxExplosives(43.65625, 24.917));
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
		add(entities.mmRoofRight(31.8125, 23.542));
		add(entities.mmRoofLeft(24.96875, 23.542));
		placeInRow(25.8125, 23.542, 8, 0.75, entities.mmRoofMiddle, world, map);
		add(entities.mmTruba(x + 0.34375, y + 1));
		//add(entities.mmDoor(x + 3.28125, y + 0.042));
		add(entities.mmWindow(x + 1.09375, y));
		add(entities.mmVines1(x + 5.65625, y));
		add(entities.lanternOn(130.46875, 15.25));
		//add(entities.mmBanner(x + 5.0625, y + 0.584));
		//add(entities.mmRoofhole(x + 1.65625, y + 0.8));

		add(entities.collider3x3nofly(25.90625, 20));
		add(entities.collider3x3nofly(28.75, 20));

		add(entities.collider1x1nofly(25.5, 19));
		add(entities.collider3x1nofly(26.5, 19));
		add(entities.collider3x1nofly(29.5, 19));
		add(entities.collider1x3nofly(24.90625, 19));
		add(entities.collider1x3nofly(31.5, 19));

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
	addHouseTeleport(25.25, 23);
	add(entities.triggerHouseDoor(29, 23.125)).trigger = (_, client) => goToMap(world, client, 'house');

	add(entities.mmInbox2(133.3125, 16.0417));

	add(createBoxOfLanterns(25.5, 25.5));

	const boxOfFruits = add(entities.boxFruits(20.72, 20.88));
	setEntityName(boxOfFruits, 'Box of fruits');

	const giftPile = add(entities.giftPileInteractive(20.78125, 25));
	giftPile.interact = (_, client) => updateEntityOptions(client.pony, getNextToyOrExtra(client));
	setEntityName(giftPile, 'Toy stash');

	const types = entities.stashEntities.map(e => e.type);

	const itemSign = add(entities.signQuest(24.41, 25.00));
	itemSign.interact = (_, client) => {
		const index = types.indexOf(client.pony.options!.hold || 0);
		holdItem(client.pony, types[(index + 1) % types.length]);
	};
	setEntityName(itemSign, 'Item stash');

	const addTorch = createAddLight(world, map, entities.torch);

	addTorch(25.00, 24.00);
	addTorch(39.69, 18.38);
	addTorch(23, 38.46);
	addTorch(26.3125, 32.375);
	addTorch(30.84, 29.42);
	addTorch(30.5625, 24.459);
	addTorch(19.22, 32.08);
	addTorch(25.50, 26.79);
	addTorch(15.94, 26.42);
	addTorch(15.88, 29.75);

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

	// pier
	if (false) {
	const px = 1 / tileWidth;
	const plankWidth = 78 / tileWidth;
	const plankHeight = 12 / tileHeight;
	const plankOffsets = [0, -1, 0, -2, -1, -1, 0, -2, -1, 0].map(x => x / tileWidth);

	addEntities(entities.fullBoat(45.06, 24));
	add(entities.pierLeg(41.31, 20.54));
	add(entities.pierLeg(43.00, 22.58));
	add(entities.pierLeg(44.84, 22.58));
	add(entities.pierLeg(46.65, 22.58));
	add(entities.barrel(46.83, 23.35));
	addRadiationParticles(46.83 - 0.5, 23.35 - 0.46);
	add(entities.lanternOn(46.19, 23.38));
	add(entities.lanternOn(42.63, 21.42));
	add(entities.lanternOn(47.00, 18.96));
	add(entities.triggerBoat(45.5, 24.8)).interact = (_, client) => goToMap(world, client, '', 'harbor');
	add(createSignWithText(43, 23.5, 'Return to land', `Hop on the boat to return to the mainland`));

	add(entities.plankhole1(44.90625, 19.667));
	add(entities.plankhole4(44.90625, 22.667));
	add(entities.plankhole3(41.25, 19.167));
	add(entities.plankhole3(42.46875, 20.7084));

	add(entities.collider05wide(44.65625, 19.917));
	add(entities.collider05wide(45.21875, 19.917));
	add(entities.collider05wide(45.8125, 19.917));

	for (let y = 0; y < 10; y++) {
		const minX = y < 5 ? 0 : 1;
		const maxX = (y % 2) ? 4 : 3;
		const baseX = 40 + ((y % 2) ? 0 : (plankWidth / 2)) + plankOffsets[y];
		const baseY = 19 - (9 / tileHeight);

		for (let x = minX; x < maxX; x++) {
			if ((x === minX && (y % 2)) || (x === (maxX - 1) && (y % 2))) {
				const ox = x === minX ? (18 / tileWidth) : (-18 / tileWidth);
				const plank = sample(entities.planksShort)!;
				add(plank(baseX + ox + x * plankWidth, baseY + y * plankHeight));
			} else {
				const plank = sample(entities.planks)!;
				add(plank(baseX + x * plankWidth, baseY + y * plankHeight));
			}
		}
	}

	add(entities.plankShadow(41.31, 20.58));
	add(entities.plankShadowShort(43.03, 21.08));
	add(entities.plankShadowShort(43, 21.08 + plankHeight * 2));

	const baseY = 18.58;
	const baseX = 46.71;
	add(entities.plankShadowShort(baseX, baseY));
	add(entities.plankShadowShort(baseX + 2 * px, baseY + plankHeight));
	add(entities.plankShadowShort(baseX, baseY + plankHeight * 2));
	add(entities.plankShadowShort(baseX + 1 * px, baseY + plankHeight * 3));
	add(entities.plankShadowShort(baseX - 1 * px, baseY + plankHeight * 4));
	add(entities.plankShadowShort(baseX + 2 * px, baseY + plankHeight * 5));
	add(entities.plankShadowShort(baseX, baseY + plankHeight * 6));
	add(entities.plankShadowShort(baseX + 1 * px, baseY + plankHeight * 7));
	add(entities.plankShadowShort(baseX - 1 * px, baseY + plankHeight * 8));
	add(entities.plankShadowShort(baseX + 3 * px, baseY + plankHeight * 9));

	add(entities.collider3x1(40, 18));
	add(entities.collider3x1(43, 18));
	add(entities.collider2x1(46, 18));
	add(entities.collider1x3(47, 19));
	add(entities.collider1x3(47, 22));

	add(entities.collider3x1(40, 21));
	add(entities.collider1x3(42, 22));
	add(entities.collider1x1(43, 24));
	add(entities.collider3x1(42, 25));
	add(entities.collider3x1(45, 25));
	add(entities.collider1x3(47.6, 23));
	add(entities.collider1x3(41.5, 22));


	// lone boat

	addEntities(entities.fullBoat(27.12, 42, false));
	add(entities.plankShort3(27.43, 39.67));
	add(entities.plankShort3(27.46, 40.21));
	add(entities.plankShort3(27.43, 40.75));
	add(entities.plankShort3(27.46, 41.21));
	add(entities.pierLeg(27.96, 40.88));
	add(entities.pierLeg(27.02, 40.79));
	add(entities.plankShadowShort(27.5, 39.67));
	add(entities.plankShadowShort(27.5 + 1 * px, 39.67 + plankHeight));
	add(entities.plankShadowShort(27.5, 39.67 + plankHeight * 2));
	add(entities.plankShadowShort(27.5 + 1 * px, 39.67 + plankHeight * 3));
	add(entities.lanternOn(28.77, 42.27));

	add(entities.collider3x1(24, 41));
	add(entities.collider2x1(24, 42));
	add(entities.collider1x2(26, 40));
	add(entities.collider1x2(28, 40));
	add(entities.collider2x1(28, 41));
	add(entities.collider3x1(24, 43));
	add(entities.collider3x1(27, 43));
	add(entities.collider1x1(29, 42));
	add(entities.collider1x3(29.7, 41));
	add(entities.collider1x3(23.5, 41));
}

//pier
pierBridge(27.5, 31.19, false, true, world, map);
add(entities.triggerBoat(29.03125, 38.67)).interact = (_, client) => goToMap(world, client, '', 'harbor');

tent2blue(38, 23, world, map);


add(entities.benchtableBenchRuined(21.53125, 27.25));
add(entities.benchtableBenchRuined2(21.53125, 30));
add(entities.benchtableTableRuined(21.53125, 29.5));


	const addWoodenFence = createWoodenFenceMaker(world, map);

	addWoodenFence(20, 20, 4);
	addWoodenFence(20, 20, 4, false, true);
	addWoodenFence(24, 20, 4, false, true);
	addWoodenFence(20, 24, 1, true, true);
	addWoodenFence(23, 24, 1, true, false, true);

	addEntities(entities.tree(40.125, 18.5, 0));
	addEntities(entities.tree7(35.59375, 36, 0));
	addEntities(entities.tree5(37, 35, 0));
	add(entities.tree3(16.78125, 35.75, 0));
	add(entities.tree3(36.625, 23.5, 0));

	addEntities(entities.tree4(17.96875, 34.5, 0));

	addEntities(entities.tree(22.41, 18.21, 0));
	addEntities(entities.tree5(31.5625, 29.5, 0));
	addEntities(entities.tree5(19.28, 21.75, 1));
	add(entities.pumpkin(23.22, 20.58));
	add(entities.pumpkin(20.53, 22.29));
	add(entities.pumpkin(20.91, 23.08));
	add(entities.largeLeafedBush2(32.09375, 29.375));
	add(entities.largeLeafedBush4(31.1875, 30.125));
	add(entities.largeLeafedBush2(20.34, 24.42));
	add(entities.largeLeafedBush3(19.72, 24.04));
	add(entities.largeLeafedBush3(23.03 - 0.34, 38.67));
	add(entities.largeLeafedBush4(23.72 - 0.34, 38.04));
	add(entities.barrel1red(32.625, 18));
	add(entities.barrel1khaki(33.84375, 18.5));
	add(entities.barrel1blue(33, 19));
	add(entities.barrel(20.5, 19.5));
	addRadiationParticles(20.5 - 0.5, 19.5 - 0.46);
	add(entities.treeStump1(19.5625, 37.375));
	add(entities.lanternOn(20.09375, 38));
	add(entities.lanternOn(36.06, 34.25));
	add(entities.lanternOn(37.63, 36.83));
	add(entities.lanternOn(39, 23.75));

	add(entities.waterRock1(28.56, 13.75));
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

	//add(entities.flower3Pickable(30.25, 24.92)).interact = (_, { pony }) => holdItem(pony, entities.flowerPick.type);

	add(entities.bench1(11.375, 16));

	// small island bit
	addEntities(entities.tree(9.16, 16.50, 2 + 8));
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
	add(entities.waterRock11(14.66, 20.75));
	add(entities.campfire(11.25, 18.125));

	if (world.season === Season.Autumn) {
		add(entities.leafpileStickRed(31.00, 22.75));
		add(entities.leaves5(18.41, 21.46));
		add(entities.leaves2(21.59, 18.17));
		add(entities.leaves2(23.56, 18.00));
		add(entities.leaves1(22.00, 17.21));
		add(entities.leaves1(22.47, 20.00));
		add(entities.leaves2(33.69, 25.42));
		add(entities.leaves1(33.47, 26.75));
		add(entities.leaves1(35.66, 27.08));
		add(entities.leaves3(30.31, 24.04));
		add(entities.leaves1(31.56, 23.00));
		add(entities.leaves1(29.47, 23.21));
		add(entities.leaves3(8.84, 17.04));
		add(entities.leaves2(8.91, 15.25));
		add(entities.leaves1(10.44, 16.46));
	}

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
