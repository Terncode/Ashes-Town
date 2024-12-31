import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createAddToMap, removeSeasonalObjects } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController, UpdateController } from '../controllers';
import { TileType, WallType, ServerFlags, Entity } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { give, createHoverVoid, createCoolDownGive } from '../controllerUtils';
import { holdItem, unholdItem } from '../playerUtils';
import { point } from '../../common/utils';
import { placeInRow, xmasTreeStable } from '../mapBuildings';
import { holdableMap } from '../../common/inventory';
import { saySystem } from '../chat';
import { lYouHaveToDropItemBefPick } from '../langServer';
import { alcoholShelfItems, createPickableInteraction } from '../pickableIntractable';
import { lDrinksCabinet } from '../localization/langMaps';
import { createNPCWhiskeyShot } from '../npc/NPCWhiskeyShot';
import { setFacingRight, setOverrideZ } from '../../common/entities/entityUtils';
import { Season, Holiday, MapType } from '../../common/interfaces/commonInterfaces';
import { tileHeight, tileWidth } from '../../common/constants';
import { toWorldX, toWorldY } from '../../common/positionUtils';
import { mainMinimapMap } from './utils/minimap';

//import { setEntityName } from '../entityUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'saloon.json'), 'utf8'));

const shelfInteract = (x: number, y: number) => createPickableInteraction(
	x, y, alcoholShelfItems, lDrinksCabinet
);

function addSeasonalObjects(world: World, map: ServerMap, _season: Season, holiday: Holiday) {
	//const isWinter = season === Season.Winter;
	//const isAutumn = season === Season.Autumn;
	//const isSpring = season === Season.Spring;
	//const isSummer = season === Season.Summer;
	const isHalloween = holiday === Holiday.Halloween;
	const isChristmas = holiday === Holiday.Christmas;
	const isNewYears = holiday === Holiday.NewYears;
	//const isEaster = holiday === Holiday.Easter;

	const { addWorld: add } = createAddToMap(world, map, entity => {
		entity.serverFlags! |= ServerFlags.Seasonal;
	});

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);
	//function addEntities(entities: ServerEntity[]) {
	//	return entities.map(add);
	//}

	if (isHalloween) {
		add(entities.halloweenBannerJackosTall(23.46875, 4.1625));
		add(entities.halloweenBannerBloodwingsTall(32.375, 4.125));
		add(setOverrideZ(entities.jackoOnNoCollider(4.8, 6.625), 72));
		add(setOverrideZ(entities.jackoOnNoCollider(19.188, 14.917), 73));

		add(entities.candleSmallWhiteOn(5.875, 4.5));
		add(entities.candleMediumBlackOn(6.875, 4.333333333333333));
		add(entities.candleMediumBlackOn(12.15625, 5.666666666666667));
		add(entities.candleLargeWhiteOn(22.375, 4.5));
		add(entities.candleLargeWhiteOn(21.0625, 5.666666666666667));
		add(entities.candleSmallRedOn(25.375, 5));
		add(entities.candleSmallWhiteOn(33.46875, 5.083333333333333));
		add(entities.candleSmallBlackOn(6.40625, 11.916666666666666));
		add(entities.candleSmallWhiteOn(7.28125, 8.375));
		add(entities.candleSmallRedOn(8.34375, 15.458333333333334));
		add(entities.candleSmallBlackOn(15.90625, 15.5));
		add(entities.candleSmallRedOn(12.4375, 11.833333333333334));
		add(entities.candleLargeRedOn(8, 8.5));
		add(entities.candleSmallBlackOn(8.59375, 8.416666666666666));
		add(entities.candleMediumBlackOn(20.875, 14.916666666666666));
		add(entities.candleSmallRedOn(18.5625, 14.541666666666666));
		add(entities.candleSmallWhiteOn(23.34375, 15.458333333333334));
		add(entities.candleSmallWhiteOn(18.4375, 11.875));
		add(entities.candleSmallRedOn(24.40625, 11.875));
		add(entities.candleSmallBlackOn(33.34375, 9.958333333333334));
		add(entities.candleSmallWhiteOn(8.28125, 20.5));
		add(entities.candleSmallRedOn(33.3125, 19.416666666666668));
	}

	if (isChristmas || isNewYears) {
		add(entities.xmasTreeTiny1(5.063, 8.792));
		add(entities.xmasTreeTiny3(25.688, 14.375));
		xmasTreeStable(15.9375, 15.875, add);
		add(entities.giftPilePine(15.84375, 16.75));
		placeInRow(4.09375, 8.125, 6, 1, entities.meshuraVertical, add);
		add(entities.meshuraSaloon(10.03125, 8.125));
		add(entities.jukeboxOn(6.125, 8.5));

		add(entities.xmasMeshuraWall1(11.96875, 6.75));
		add(entities.xmasMeshuraWall2(14.3125, 6.75));
		add(entities.xmasMeshuraWall1(16.71875, 6.75));
		add(entities.xmasMeshuraWall2(19.0625, 6.75));

		placeInRow(21, 4.24, 14, 1, entities.meshuraVertical, add);
		add(entities.meshuraVerticalEndLeft(20, 4.208));
		add(entities.meshuraVerticalEndRight(35.031, 4.208));
	} else {
		saloonRounded(add, remove, 510, 367);
		add(entities.jukeboxOn(5, 8.5));
	}

	if (isNewYears) { //!ONLY for NewYears, NOT for Christmas
		add(setOverrideZ(entities.newYearBannerSaloon(7.84375, 8.125), 8));
		add(entities.confetti2(29.906, 8.000));
		add(entities.confettiPile1(22.750, 7.417));
		add(entities.confettiPile1(10.688, 18.375));
		add(entities.confettiPile1(10.844, 6.417));
		add(entities.confettiPile4(34.469, 17.583));
		add(entities.confettiPile3(18.250, 22.333));
		add(entities.confetti1(12.906, 9.542));
		add(entities.confetti1(27.438, 17.458));
		add(entities.confetti2(5.594, 17.250));
		add(entities.confetti2(19.219, 15.875));
		add(entities.confetti3(31.656, 12.208));
		add(entities.confetti3(17.563, 9.292));
		add(entities.confetti4(26.125, 9.625));
		add(entities.confettiPile1(28.875, 4.875));
		add(entities.confetti2(20.094, 8.083));
		add(entities.confetti5(15.438, 8.333));
		add(entities.confetti5(13.313, 16.667));
		add(entities.confetti5(32.281, 22.583));
		add(entities.confetti2(12.594, 21.125));
		add(entities.confetti1(20.719, 18.458));
		add(entities.confetti5(9.688, 14.583));
	}

}

function addInteract(
	add: (entity: ServerEntity) => ServerEntity,
	remove: (entity: ServerEntity) => boolean,
	x: number, y: number, tallLevel: '' | 'tall' | 'tallest', flipped?: boolean) {
	let interactibleHeight = 0;
	/*if (tallLevel === '') {
		interactibleHeight = 0;
	} else if (tallLevel === 'tall') {
		interactibleHeight = 10;
	} else if (tallLevel === 'tallest') {
		interactibleHeight = 20;
	}*/
	switch (tallLevel) {
		case '':
			interactibleHeight = 0;
			break;
		case 'tall':
			interactibleHeight = 10;
			break;
		case 'tallest':
			interactibleHeight = 42;
			break;
	}
	// WHATS THE DIFFERENCE BETWEEN "IF" AND "SWITCH / CASE" ??? RESULTS ARE THE SAME
	//!needs setOverrideZ for mapBowl
	//!needs fixing for tallest (interactibles on the counter, under NPC)
	const r = flipped ? setFacingRight : (e: Entity): Entity  => e;
	x = toWorldX(x);
	y = toWorldY(y);

	const intractableTallRect = add(setOverrideZ(entities.salooninteractible(x, y), interactibleHeight));

	const entityTypeMap = new Map<number, [ServerEntity, number]>();
	const bowlMap = new Map<number, ServerEntity>();

	const mapBowl = (entity: ServerEntity, holdEntity: number, bowlType: number, donNotGiveEmptyBowl = false) => {
		entityTypeMap.set(holdEntity, [entity, holdEntity]);
		if (donNotGiveEmptyBowl) return;
		bowlMap.set(bowlType, entity);
	};
	//object placed on table							object that is given upon interaction				object required for placement
	mapBowl(setOverrideZ(entities.drinkWorldBeerGreen(x, y), interactibleHeight),			entities.drinkBeerGreenFreeHeld(x, y).type,			entities.drinkPlateBeerGreen.type);
	mapBowl(setOverrideZ(entities.drinkWorldBeerBrown(x, y), interactibleHeight),			entities.drinkBeerBrownFreeHeld(x, y).type,			entities.drinkPlateBeerBrown.type);
	mapBowl(setOverrideZ(entities.drinkWorldWhiskey(x, y), interactibleHeight),			entities.drinkWhiskeyFreeHeld(x, y).type,			entities.drinkPlateWhiskey.type);
	mapBowl(setOverrideZ(entities.drinkWorldVodka(x, y), interactibleHeight),				entities.drinkVodkaFreeHeld(x, y).type,				entities.drinkPlateVodka.type);
	mapBowl(setOverrideZ(entities.drinkWorldEvergrain(x, y), interactibleHeight),			entities.drinkEvergrainFreeHeld(x, y).type,			entities.drinkPlateEvergrain.type);
	mapBowl(setOverrideZ(entities.drinkWorldDrapis(x, y), interactibleHeight),			entities.drinkDrapisFreeHeld(x, y).type,			entities.drinkPlateDrapis.type);
	mapBowl(setOverrideZ(entities.drinkWorldSparkleCola(x, y), interactibleHeight),		entities.drinkSparkleColaFreeHeld(x, y).type,		entities.drinkPlateSparkleCola.type);
	mapBowl(setOverrideZ(entities.drinkWorldLemonadeBottle(x, y), interactibleHeight),	entities.drinkLemonadeBottleFreeHeld(x, y).type,	entities.drinkPlateLemonadeBottle.type);
	mapBowl(setOverrideZ(entities.drinkWorldSugarBombs(x, y), interactibleHeight),		entities.drinkSugarBombsFreeHeld(x, y).type,		entities.drinkPlateSugarBombs.type);
	mapBowl(setOverrideZ(entities.drinkWorldWaterBottle(x, y), interactibleHeight),		entities.drinkWaterBottleFreeHeld(x, y).type,		entities.drinkPlateWaterBottle.type);
	mapBowl(setOverrideZ(r(entities.drinkWorldMug(x, y)), interactibleHeight),			entities.drinkMugFreeHeld(x, y).type,				entities.drinkPlateMug.type);
	mapBowl(setOverrideZ(entities.drinkWorldGlassLemonade(x, y), interactibleHeight),		entities.drinkGlassLemonadeFreeHeld(x, y).type,		entities.drinkPlateGlassLemonade.type);
	mapBowl(setOverrideZ(entities.drinkWorldGlassWater(x, y), interactibleHeight),		entities.drinkGlassWaterFreeHeld(x, y).type,		entities.drinkPlateGlassWater.type);
	mapBowl(setOverrideZ(entities.drinkWorldGlassEmpty(x, y), interactibleHeight),		entities.drinkGlassEmptyFreeHeld(x, y).type,		entities.drinkPlateGlassEmpty.type);
	//mapBowl(entities.drinkWorldGlassWater(x, y),		entities.drinkGlassWaterFreeHeld(x, y).type,		entities.drinkPlateGlassWater.type);
	//mapBowl(entities.drinkWorldGlassEmpty(x, y),		entities.drinkGlassEmptyFreeHeld(x, y).type,		entities.drinkPlateGlassEmpty.type);


	mapBowl(setOverrideZ(r(entities.beermug1(x, y)), interactibleHeight),					entities.beermug1(x, y).type,						entities.beermug1.type, true);
	mapBowl(setOverrideZ(r(entities.beermug2(x, y)), interactibleHeight),					entities.beermug2(x, y).type,						entities.beermug2.type, true);
	mapBowl(setOverrideZ(r(entities.beermug3(x, y)), interactibleHeight),					entities.beermug3(x, y).type,						entities.beermug3.type, true);

	intractableTallRect.interact = (_, client) => {
		const hold = client.pony.options && client.pony.options.hold || 0;
		const invItem = holdableMap.get(hold);
		if (invItem)
			return saySystem(client, client.localization.get(lYouHaveToDropItemBefPick));

		if (!hold) return;
		const drinkToPlace = bowlMap.get(hold);
		if (drinkToPlace) {
			add(drinkToPlace);
			remove(intractableTallRect);
			holdItem(client.pony, entities.drinkPlateEmpty.type);
			return;
		}
		const drink = entityTypeMap.get(hold);
		if (drink) {
			add(drink[0]);
			remove(intractableTallRect);
			unholdItem(client.pony);
		}
	};

	entityTypeMap.forEach(drink => {
		drink[0].interact = (_, client) => {
			const invItem = holdableMap.get(client.pony.options && client.pony.options.hold || 0);
			if (invItem)
				return saySystem(client, client.localization.get(lYouHaveToDropItemBefPick));

			remove(drink[0]);
			holdItem(client.pony, drink[1]);
			add(intractableTallRect);
		};
	});
}

function saloonRounded(add: (entity: ServerEntity) => ServerEntity, remove: (entity: ServerEntity) => boolean, x: number, y: number) {
	function addScreen(entity: ServerEntity) {
		entity.x /= tileWidth;
		entity.y /= tileHeight;
		return add(entity);
	}
	addScreen(entities.saloontablerounded(x, y));
	addScreen(entities.saloonstool1(x - 46, y + 8)); //left
	addScreen(entities.saloonstool1(x + 46, y + 8)); //right
	addScreen(entities.saloonstool1(x, y - 22)); //top
	addScreen(entities.saloonstool1(x, y + 40)); //bottom
	addInteract(add, remove, x - 14, y + 1, '', true); //left //! normal
	addInteract(add, remove, x + 14, y + 1, ''); //right //! normal
	addInteract(add, remove, x, y + 2, 'tall'); //top //! tall
	addInteract( add, remove, x, y + 14, ''); //bottom //! normal
}

function updateSaloonMapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createSaloonMap(world: World): ServerMap {
	const map = createServerMap(
		'saloon', MapType.Saloon, 5, 3, mainMinimapMap(103, 82, world.holiday), TileType.None,
		MapUsage.Public, world
	);

	map.spawnArea = rect(28, 22, 3, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('saloonMain', rect(28, 22, 3, 1));

	const { addScreen, addWorld: add } = createAddToMap(world, map);

	//	add(entities.terminalOn (29.5, 43.09));
	add(entities.poolcue(25.4375, 19.875)).interact = createCoolDownGive(entities.poolcueheld.type);
	add(entities.poolcueheld(16.96875, 21.125)).interact = createCoolDownGive(entities.poolcueheld.type);

	const topWall = 4;
	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.isTall = (x, y) => {
		if (x > 3 && x < map.width - 4 && ( y === 14 || y === 24)) {
			return false;
		}
		return true;
	};
	wallController.top = 4;
	if (wallController.toggleWall) {
		for (let x = 4; x < map.width - 4; x++) {
			wallController.toggleWall(x, topWall, true, WallType.Saloon); //top

			if (x === 4) {
				add(entities.saloonWalls.wallCutL(4.5, 24.125));
				add(entities.saloonWalls.wallCutL(4.5, 14.125));
				add(entities.saloonWalls.wallV(4, 14.5));
				add(entities.saloonWalls.wallCorners[10](4, 23.125));
				add(entities.saloonWalls.wallCorners[12](4, 24.125));
				add(entities.saloonWalls.wallCorners[14](4, 14.125));
			}

			if (x === 35) {
				add(entities.saloonWalls.wallCutR(35.5, 14.125));
				add(entities.saloonWalls.wallCutR(35.5, 24.125));
			}

			if (x !== 28 && x !== 29 && x !== 30) {
				wallController.toggleWall(x, map.height, true, WallType.Saloon); //bottom?
			}

			if (x !== 28 && x !== 29 && x !== 30) {
				wallController.toggleWall(x, 14,  true, WallType.Saloon); //middle?
			}
		}

		for (let y = topWall; y < map.height; y++) {
			wallController.toggleWall(4, y,  false, WallType.Saloon); //left
			wallController.toggleWall(map.width - 4, y, false, WallType.Saloon); //right
		}
		//sklad
		for (let y = topWall; y < 6; y++) {
			wallController.toggleWall(10, y,  false, WallType.Saloon);
		}
		for (let y = 7; y < 8; y++) {
			wallController.toggleWall(10, y,  false, WallType.Saloon);
		}

		for (let x = 4; x < 10; x++) {
			wallController.toggleWall(x, 8,  true, WallType.Saloon); //left
		}

	}
	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	const addBarrel = (x: number, y: number) => {
		const barrel = add(entities.saloonBarrel(x, y));

		barrel.interact = (_, client) => {
			if (client.pony.options!.hold === entities.beermug1.type) {
				holdItem(client.pony, entities.beermug3.type);
			} else if (client.pony.options!.hold === entities.beermug2.type) {
				holdItem(client.pony, entities.beermug3.type);
			}
		};
	};

	addBarrel(20.8125, 4.167);
	add(entities.beermug1BarrelInteractible (21.375, 4.5)).interact = give(entities.beermug1.type);
	addScreen(setOverrideZ(entities.beermug1(689, 163), 64));
	addScreen(setFacingRight(setOverrideZ(entities.beermug1(680, 164), 58)));

	addInteract(add, remove, 405, 163, 'tallest'); //! tallest
	addInteract(add, remove, 437, 164, 'tallest'); //! tallest
	addInteract(add, remove, 469, 164, 'tallest', true); //! tallest
	addInteract(add, remove, 501, 165, 'tallest'); //! tallest
	addInteract(add, remove, 533, 164, 'tallest'); //! tallest
	addInteract(add, remove, 565, 163, 'tallest'); //! tallest
	addInteract(add, remove, 597, 165, 'tallest'); //! tallest
	addInteract(add, remove, 629, 163, 'tallest', true); //! tallest
	addInteract(add, remove, 661, 165, 'tallest'); //! tallest


	const saloonSofa = (x: number, y: number) => {
		addScreen(entities.saloonSofaRight(x, y));
		addScreen(entities.saloontablesquare(x + 68, y - 53));
		addScreen(entities.saloonSofaLeft(x + 137, y));
		addInteract(add, remove, x + 54, y - 50, '', true); //! normal
		addInteract(add, remove, x + 54, y - 29, '', true); //! normal
		addInteract(add, remove, x + 54, y - 8, '', true); //! normal
		addInteract(add, remove, x + 84, y - 50, ''); //! normal
		addInteract(add, remove, x + 84, y - 29, ''); //! normal
		addInteract(add, remove, x + 84, y - 8, ''); //! normal
	};
	saloonSofa(744, 153);
	saloonSofa(1004, 153);
	saloonSofa(138, 315);
	saloonSofa(330, 315);
	saloonSofa(522, 315);
	saloonSofa(714, 315);
	saloonSofa(1004, 393);

	saloonRounded(add, remove, 268, 367);
	saloonRounded(add, remove, 748, 367);
	saloonRounded(add, remove, 268, 487);
	saloonRounded(add, remove, 1067, 235);
	saloonRounded(add, remove, 1067, 463);

	//NPCs
	const whiskeyShot = createNPCWhiskeyShot([
		point(13, 5.375),
		point(16.5, 5.375),
		point(20, 5.375),
	], map, world);
	add(whiskeyShot);


	add(entities.saloonstool2(12.53125, 6.75));
	add(entities.saloonstool2(13.53125, 6.75));
	add(entities.saloonstool2(14.53125, 6.75));
	add(entities.saloonstool2(15.53125, 6.75));
	add(entities.saloonstool2(16.53125, 6.75));
	add(entities.saloonstool2(17.53125, 6.75));
	add(entities.saloonstool2(18.53125, 6.75));
	add(entities.saloonstool2(19.53125, 6.75));
	add(entities.saloonstool2(20.53125, 6.75));

	add(entities.dartswall1(28.9375, 4.209));
	add(entities.jukeboxOn(30.53125, 4.625));
	add(entities.saloongun(25.5, 4.209));
	add(entities.saloonhorns(33.8125, 4.209));
	add(entities.saloonpiano(19.5625, 14.875));
	add(entities.saloonstool1(20.03125, 15));
	add(entities.posterSaloon(8, 8.125));

	add(entities.trashbin2a(4.5625, 14.75)).interact = (_, { pony }) => unholdItem(pony);
	add(entities.safe1(10.6875, 4.75));

	add(entities.pooltable(16, 19.25));
	add(entities.pooltable(23.5, 19.25));

	//pool colored testicles
	add(entities.poolball3Bblue(21.875, 20.125));
	add(entities.poolball3Bred(22.15625, 19.3));
	add(entities.poolball4Bblack(23.65625, 20.125));
	add(entities.poolball3Ayellow(22.84375, 20.5));
	add(entities.poolball1Bbrightred(24.8125, 20.875));
	add(entities.poolball3Apurple(24, 19.5));
	add(entities.poolball1Bamber(24.71875, 19.25));

	add(entities.poolball1Ared(15.15625, 20.75));
	add(entities.poolball1Agreen(14.59375, 19.75));
	add(entities.poolball4Apurple(15.25, 19.5));
	add(entities.poolball4Abrightred(16.40625, 19.375));
	add(entities.poolball1Byellow(16.8125, 19.625));
	add(entities.poolball3Bblack(16.40625, 20.5));


	//add(entities.jukeboxOn(22.75, 3.75));

	addScreen(entities.saloonStandCombined(465, 162));
	add(entities.saloonCabinet1 (19.6875, 4.67));
	add(entities.saloonCabinetDrinks1(19.6875, 4.67));
	add(entities.saloonCabinetDrinks1Shadow(19.6875, 4.67));

	add(entities.saloonCabinetDrinks2(19.6875, 4.67)).interact = shelfInteract(19.6875, 4.67).interact;
	add(entities.saloonCabinetDrinks2Shadow(19.6875, 4.67));
	add(entities.cabinetGlass2(19.6875, 4.67));
	add(entities.saloonCabinet1(26.875, 14.625));


	add(entities.saloonCabinetDrinks1(26.875, 14.625));
	add(entities.saloonCabinetDrinks1Shadow(26.875, 14.625));
	add(entities.saloonCabinetDrinks2(26.875, 14.625)).interact = shelfInteract(26.875, 14.625).interact;
	add(entities.saloonCabinetDrinks2Shadow(26.875, 14.625));

	add(entities.cabinetGlass2(26.875, 14.625));

	add(entities.saloonCabinetHigh(11.875, 4.25));
	add(entities.saloonCabinetHigh(18.09375, 4.25));

	add(entities.collider3x1nofly(11.21875, 5.417));
	add(entities.collider3x1nofly(11.21875, 6.375));
	add(entities.collider3x1nofly(13.3125, 5.417));
	add(entities.collider3x1nofly(16.25, 5.417));
	add(entities.collider3x1nofly(19.1875, 5.417));
	add(entities.collider3x1nofly(13.3125, 6.375));
	add(entities.collider3x1nofly(16.25, 6.375));
	add(entities.collider3x1nofly(19.1875, 6.375));
	add(entities.collider1x3nofly(20.3125, 3));
	add(entities.collider1x3nofly(21.1875, 3));

	add(entities.drinksshelf(13.53125, 4.167));
	add(entities.drinksshelflower(13.53125, 4.167)).interact = shelfInteract(13.53125, 4.167).interact;
	add(entities.collider3x1nofly(12.5, 3.5));
	add(entities.collider3x1nofly(15.5, 3.5));
	addScreen(setOverrideZ(entities.drinkWorldBeerBrown(459, 103), 44));
	addScreen(setOverrideZ(entities.drinkWorldBeerBrown(420, 103), 69));
	addScreen(setOverrideZ(entities.drinkWorldBeerGreen(440, 103), 43));
	addScreen(setOverrideZ(entities.drinkWorldBeerGreen(531, 103), 44));
	addScreen(setOverrideZ(entities.drinkWorldBeerGreen(495, 103), 70));
	addScreen(setOverrideZ(entities.drinkWorldBeerGreen(480, 103), 44));
	addScreen(setOverrideZ(entities.drinkWorldWhiskey(443, 103), 68));
	addScreen(setOverrideZ(entities.drinkWorldWhiskey(487, 103), 42));
	addScreen(setOverrideZ(entities.drinkWorldWhiskey(512, 103), 69));
	addScreen(setOverrideZ(entities.drinkWorldWhiskey(545, 103), 43));
	addScreen(setOverrideZ(entities.drinkWorldWhiskey(424, 103), 43));
	addScreen(setOverrideZ(entities.drinkWorldSparkleCola(465, 103), 69));
	addScreen(setOverrideZ(entities.drinkWorldSparkleCola(538, 103), 68));
	addScreen(setOverrideZ(entities.drinkWorldVodka(447, 103), 41));
	addScreen(setOverrideZ(entities.drinkWorldVodka(511, 103), 43));
	addScreen(setOverrideZ(entities.drinkWorldBeerGreen(430, 103), 70));
	addScreen(setOverrideZ(entities.drinkWorldVodka(521, 103), 68));


	add(entities.trigger3x1(29.5, 23.5)).trigger = (_, client) => goToMap(world, client, 'main', 'saloon');

	const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	hvoid(2.875, 5.75, 22, false);
	hvoid(36.125, 5.75, 22, false);

	add(entities.crate2A(6.125, 4.625));
	add(entities.crate1A(4.844, 7.75));
	add(entities.crate1B(5.063, 4.958));
	add(entities.crate1BTall(5, 7.875));
	add(entities.crate1BTall2(8.8125, 8.0417));
	add(entities.crate1ATall2(9.344, 5.125));
	add(entities.crate1B(9.219, 5.083));
	add(entities.crate1B(4.719, 6.083));
	add(entities.crate1A(9.25, 7.584));
	add(entities.crate1ATall(4.875, 6.625));
	add(setOverrideZ(entities.crate3BSide(7.281, 7.625), 9));
	add(entities.crate3ASide(7.281, 7.625));
	add(entities.crate1A(8.188, 7.709));

	add(setOverrideZ(entities.crate3B(9.25, 5.75), 11));
	add(entities.crate3B(9.25, 5.75));

	add(entities.collider2x1nofly(4.0625, 6.75));

	add(entities.collider1x1nofly(9.71875, 6.584));
	add(entities.collider1x1nofly(7.90625, 6.584));
	add(entities.collider1x1nofly(8.4375, 5.25));

	addScreen(setOverrideZ(entities.radio1(876, 352), 77));

	add(entities.saloonLightInsideBig(16.5, 3));
	add(entities.saloonLightInsideRound(13, 5));
	add(entities.saloonLightInsideRound(18, 5));
	add(entities.saloonLightInsideBig(5, 18));
	add(entities.saloonLightInsideBig(16, 20));
	add(entities.saloonLightInsideBig(29, 14));
	add(entities.saloonLightInsideBig(24, 21));
	add(entities.saloonLightInsideBig(29, 29));
	add(entities.saloonLightInsideSquare(5.5625, 10.5));
	add(entities.saloonLightInsideSquare(11.5625, 10.5));
	add(entities.saloonLightInsideSquare(17.5625, 10.5));
	add(entities.saloonLightInsideSquare(23.5625, 10.5));
	add(entities.saloonLightInsideSquare(24.5, 3.750));
	add(entities.saloonLightInsideSquare(32.625, 3.750));
	add(entities.saloonLightInsideSquare(32.625, 13.750));
	add(entities.saloonLightInsideRound(32.625, 9.209));
	add(entities.saloonLightInsideRound(32.625, 18.709));
	add(entities.saloonLightInsideRound(22.65625, 14.709));
	add(entities.saloonLightInsideRound(15.21875, 14.709));
	add(entities.saloonLightInsideRound(7.65625, 14.709));
	add(entities.saloonLightInsideRound(7.65625, 19.709));

	map.controllers.push(new UpdateController(map));

	updateSaloonMapSeason(world, map, world.season, world.holiday);
	map.updateMap = (world, map, season, holiday) => {
		updateSaloonMapSeason(world, map, season, holiday);
		whiskeyShot.onWorldStateChange(world, map, season, holiday);
	};
	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
