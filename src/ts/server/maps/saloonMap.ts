import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, mainMinimapMap, removeSeasonalObjects } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController, UpdateController } from '../controllers';
import { TileType, WallType, ServerFlags, } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { give, createHoverVoid, createCoolDownGive } from '../controllerUtils';
import { holdItem, unholdItem } from '../playerUtils';
import { point } from '../../common/utils';
import { placeInRow, xmasTree } from '../mapBuildings';
import { holdableMap } from '../../common/inventory';
import { saySystem } from '../chat';
import { lYouHaveToDropItemBefPick } from '../langServer';
import { alcoholShelfItems, createPickableInteraction } from '../pickableIntractable';
import { lDrinksCabinet } from '../localization/langMaps';
import { createNPCWhiskeyShot } from '../npc/NPCWhiskeyShot';
import { setFacingRight } from '../../common/entities/entityUtils';
import { Season, Holiday, MapType } from '../../common/interfaces/commonInterfaces';
import { tileHeight, tileWidth } from '../../common/constants';

//import { setEntityName } from '../entityUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'saloon.json'), 'utf8'));

const shelfInteract = (x: number, y: number) => createPickableInteraction(x, y, alcoholShelfItems, lDrinksCabinet);

function addSeasonalObjects(world: World, map: ServerMap, _season: Season, holiday: Holiday) {
	//const isWinter = season === Season.Winter;
	//const isAutumn = season === Season.Autumn;
	//const isSpring = season === Season.Spring;
	//const isSummer = season === Season.Summer;
	const isHalloween = holiday === Holiday.Halloween;
	const isChristmas = holiday === Holiday.Christmas;
	const isNewYears = holiday === Holiday.NewYears;
	//const isEaster = holiday === Holiday.Easter;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}
	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);
	//function addEntities(entities: ServerEntity[]) {
	//	return entities.map(add);
	//}

	if (isHalloween) {
		add(entities.halloweenBannerJackosTall(23.46875, 4.1625));
		add(entities.halloweenBannerBloodwingsTall(32.375, 4.125));
		add(entities.jacko75(4.75, 6.625));
		add(entities.jacko78(18.65625, 14.625));
	}

	if (isChristmas || isNewYears) {
		add(entities.xmasTreeTiny1(5.063, 8.792));
		add(entities.xmasTreeTiny3(25.688, 14.375));
		xmasTree(15.9375, 15.875, add);
		add(entities.giftPilePine(15.84375, 16.75));
		placeInRow(4.09375, 8.125, 6, 1, entities.meshuraVertical, add);
		add(entities.meshuraSaloon(10.03125, 8.125));
		add(entities.jukeboxOn(6.125, 8.5));

		add(entities.xmasMeshuraWall1(11.96875, 6.75));
		add(entities.xmasMeshuraWall2(14.3125, 6.75));
		add(entities.xmasMeshuraWall1(16.71875, 6.75));
		add(entities.xmasMeshuraWall2(19.0625, 6.75));
	} else {
		saloonRounded(add, remove, 15.9375, 15.5);
		add(entities.jukeboxOn(5, 8.5));
	}

	if (isNewYears) {
		add(entities.newYearBannerSaloon(7.84375, 8.125));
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

function addInteract (add: (entity: ServerEntity) => ServerEntity, remove: (entity: ServerEntity) => boolean, x: number, y: number) {
	const intractableRect = add(entities.salooninteractible(x, y));

	const entityTypeMap = new Map<number, ServerEntity>();
	const bowlMap = new Map<number, ServerEntity>();

	const mapBowl = (entity: ServerEntity, bowlType: number, donNotGiveEmptyBowl = false) => {
		entityTypeMap.set(entity.type, entity);
		if (donNotGiveEmptyBowl) return;
		bowlMap.set(bowlType, entity);
	};

	mapBowl(entities.bottle1(x, y),        entities.bowlbottle1.type);
	mapBowl(entities.bottle2(x, y),        entities.bowlbottle2.type);
	mapBowl(entities.whiskey1(x, y),       entities.bowlwhiskey1.type);
	mapBowl(entities.vodka1(x, y),         entities.bowlvodka1.type);
	mapBowl(entities.sparklecola1(x, y),   entities.bowlsparklecola1.type);
	mapBowl(entities.lemonade2(x, y),      entities.bowllemonade2.type);
	mapBowl(entities.drinkpink1(x, y),     entities.bowlpink1.type);
	mapBowl(entities.drapis1(x, y),        entities.bowldrapis1.type);
	mapBowl(entities.mug1Saloon(x, y),     entities.bowlmug1.type);
	mapBowl(entities.lemonade1held(x, y),  entities.bowllemonade1.type);
	mapBowl(entities.evergrain1(x, y),     entities.bowlevergrain1.type);

	mapBowl(entities.water1(x, y),         entities.bowlwater1.type);

	mapBowl(entities.beermug1(x, y),       entities.beermug1.type, true);
	mapBowl(entities.beermug2(x, y),       entities.beermug2.type, true);
	mapBowl(entities.beermug3(x, y),       entities.beermug3.type, true);

	intractableRect.interact = (_, client) => {
		const hold = client.pony.options && client.pony.options.hold || 0;
		const invItem = holdableMap.get(hold);

		if (invItem)
			return;

		if (!hold) return;
		const drinkToPlace = bowlMap.get(hold);
		if (drinkToPlace) {
			add(drinkToPlace);
			remove(intractableRect);
			holdItem(client.pony, entities.bowlempty.type);
			return;
		}
		const drink = entityTypeMap.get(hold);
		if (drink) {
			add(drink);
			remove(intractableRect);
			unholdItem(client.pony);
		}
	};

	entityTypeMap.forEach(drink => {
		drink.interact = (_, client) => {
			const invItem = holdableMap.get(client.pony.options && client.pony.options.hold || 0);
			if (invItem)
				return saySystem(client, client.localization.get(lYouHaveToDropItemBefPick));

			remove(drink);
			holdItem(client.pony, drink.type);
			add(intractableRect);
		};
	});
}

function addInteractFlipped (add: (entity: ServerEntity) => ServerEntity, remove: (entity: ServerEntity) => boolean, x: number, y: number) {
	function addScreen(entity: ServerEntity) {
		entity.x /= tileWidth;
		entity.y /= tileHeight;
		return add(entity);
	}
	const intractableRect = addScreen(entities.salooninteractible(x, y));

	const entityTypeMap = new Map<number, [ServerEntity, number]>();
	const bowlMap = new Map<number, ServerEntity>();

	const mapBowl = (entity: ServerEntity, holdEntity: number, bowlType: number, donNotGiveEmptyBowl = false) => {
		entityTypeMap.set(holdEntity, [entity, holdEntity]);
		if (donNotGiveEmptyBowl) return;
		bowlMap.set(bowlType, entity);
	};

	mapBowl(entities.bottle1(x, y),      		  entities.bottle1(x, y).type,		   entities.bowlbottle1.type);
	mapBowl(entities.bottle2(x, y),      		  entities.bottle2(x, y).type, 		   entities.bowlbottle2.type);
	mapBowl(entities.whiskey1(x, y),     		  entities.whiskey1(x, y).type, 	   entities.bowlwhiskey1.type);
	mapBowl(entities.vodka1(x, y),       		  entities.vodka1(x, y).type, 		   entities.bowlvodka1.type);
	mapBowl(entities.sparklecola1(x, y), 		  entities.sparklecola1(x, y).type,	   entities.bowlsparklecola1.type);
	mapBowl(entities.lemonade2(x, y),    		  entities.lemonade2(x, y).type, 	   entities.bowllemonade2.type);
	mapBowl(entities.drinkpink1(x, y),   		  entities.drinkpink1(x, y).type, 	   entities.bowlpink1.type);
	mapBowl(entities.drapis1(x, y),      		  entities.drapis1(x, y).type,		   entities.bowldrapis1.type);
	mapBowl(setFacingRight(entities.mug1Saloon(x, y)),     entities.mug1Saloon(x, y).type, 	   entities.bowlmug1.type);
	mapBowl(entities.lemonade1held(x, y), 		  entities.lemonade1held(x, y).type,   entities.bowllemonade1.type);
	mapBowl(entities.evergrain1(x, y),    		  entities.evergrain1(x, y).type, 	   entities.bowlevergrain1.type);

	mapBowl(entities.water1(x, y),        		  entities.water1(x, y).type, 		   entities.bowlwater1.type);

	mapBowl(setFacingRight(entities.beermug1(x, y)),       entities.beermug1(x, y).type, 	   entities.beermug1.type, true);
	mapBowl(setFacingRight(entities.beermug2(x, y)),       entities.beermug2(x, y).type, 	   entities.beermug2.type, true);
	mapBowl(setFacingRight(entities.beermug3(x, y)),       entities.beermug3(x, y).type, 	   entities.beermug3.type, true);

	intractableRect.interact = (_, client) => {
		const hold = client.pony.options && client.pony.options.hold || 0;
		const invItem = holdableMap.get(hold);
		if (invItem)
			return saySystem(client, client.localization.get(lYouHaveToDropItemBefPick));

		if (!hold) return;
		const drinkToPlace = bowlMap.get(hold);
		if (drinkToPlace) {
			addScreen(drinkToPlace);
			remove(intractableRect);
			holdItem(client.pony, entities.bowlempty.type);
			return;
		}
		const drink = entityTypeMap.get(hold);
		if (drink) {
			addScreen(drink[0]);
			remove(intractableRect);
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
			addScreen(intractableRect);
		};
	});
}
function addInteractTall(add: (entity: ServerEntity) => ServerEntity, remove: (entity: ServerEntity) => boolean, x: number, y: number) {
	const intractableTallRect = add(entities.salooninteractibleTallB(x, y));

	const entityTypeMap = new Map<number, [ServerEntity, number]>();
	const bowlMap = new Map<number, ServerEntity>();

	const mapBowl = (entity: ServerEntity, holdEntity: number, bowlType: number, donNotGiveEmptyBowl = false) => {
		entityTypeMap.set(holdEntity, [entity, holdEntity]);
		if (donNotGiveEmptyBowl) return;
		bowlMap.set(bowlType, entity);
	};

	mapBowl(entities.bottle1TallB(x, y),        entities.bottle1(x, y).type,        entities.bowlbottle1.type);
	mapBowl(entities.bottle2TallB(x, y),        entities.bottle2(x, y).type,        entities.bowlbottle2.type);
	mapBowl(entities.whiskey1TallB(x, y),       entities.whiskey1(x, y).type,       entities.bowlwhiskey1.type);
	mapBowl(entities.vodkaTallB(x, y),          entities.vodka1(x, y).type,         entities.bowlvodka1.type);
	mapBowl(entities.sparkleCola1TallB(x, y),   entities.sparklecola1(x, y).type,   entities.bowlsparklecola1.type);
	mapBowl(entities.lemonade2TallB(x, y),      entities.lemonade2(x, y).type,      entities.bowllemonade2.type);
	mapBowl(entities.drinkpink1TallB(x, y),     entities.drinkpink1(x, y).type,     entities.bowlpink1.type);
	mapBowl(entities.drapis1TallB(x, y),        entities.drapis1(x, y).type,        entities.bowldrapis1.type);
	mapBowl(entities.mug1TallB(x, y),           entities.mug1Saloon(x, y).type,     entities.bowlmug1.type);
	mapBowl(entities.lemonade1TallB(x, y), 		entities.lemonade1held(x, y).type,  entities.bowllemonade1.type);
	mapBowl(entities.evergrain1TallB(x, y),     entities.evergrain1(x, y).type,     entities.bowlevergrain1.type);

	mapBowl(entities.water1TallB(x, y),         entities.water1(x, y).type,      	entities.bowlwater1.type);

	mapBowl(entities.beermug1TallB(x, y),       entities.beermug1(x, y).type,       entities.beermug1.type, true);
	mapBowl(entities.beermug2TallB(x, y),       entities.beermug2(x, y).type,       entities.beermug2.type, true);
	mapBowl(entities.beermug3TallB(x, y),       entities.beermug3(x, y).type,       entities.beermug3.type, true);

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
			holdItem(client.pony, entities.bowlempty.type);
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
function addInteractTallest(add: (entity: ServerEntity) => ServerEntity, remove: (entity: ServerEntity) => boolean, x: number, y: number) {
	const intractableTallRect = add(entities.salooninteractibleTall(x, y));

	const entityTypeMap = new Map<number, [ServerEntity, number]>();
	const bowlMap = new Map<number, ServerEntity>();

	const mapBowl = (entity: ServerEntity, holdEntity: number, bowlType: number, donNotGiveEmptyBowl = false) => {
		entityTypeMap.set(holdEntity, [entity, holdEntity]);
		if (donNotGiveEmptyBowl) return;
		bowlMap.set(bowlType, entity);
	};

	mapBowl(entities.bottle1Tall(x, y),     	entities.bottle1(x, y).type,        entities.bowlbottle1.type);
	mapBowl(entities.bottle2Tall(x, y),     	entities.bottle2(x, y).type,        entities.bowlbottle2.type);
	mapBowl(entities.whiskey1Tall(x, y),    	entities.whiskey1(x, y).type,       entities.bowlwhiskey1.type);
	mapBowl(entities.vodkaTall(x, y),       	entities.vodka1(x, y).type,         entities.bowlvodka1.type);
	mapBowl(entities.sparkleCola1Tall(x, y),	entities.sparklecola1(x, y).type,   entities.bowlsparklecola1.type);
	mapBowl(entities.lemonade2Tall(x, y),   	entities.lemonade2(x, y).type,      entities.bowllemonade2.type);
	mapBowl(entities.drinkpink1Tall(x, y),  	entities.drinkpink1(x, y).type,     entities.bowlpink1.type);
	mapBowl(entities.drapis1Tall(x, y),     	entities.drapis1(x, y).type,        entities.bowldrapis1.type);
	mapBowl(entities.mug1Tall1(x, y),       	entities.mug1Saloon(x, y).type,     entities.bowlmug1.type);
	mapBowl(entities.lemonade1Tall1(x, y),  	entities.lemonade1held(x, y).type,  entities.bowllemonade1.type);
	mapBowl(entities.evergrain1Tall(x, y),  	entities.evergrain1(x, y).type,     entities.bowlevergrain1.type);

	mapBowl(entities.water1Tall(x, y),   		entities.water1(x, y).type,      	entities.bowlwater1.type);

	mapBowl(entities.beermug1Tall1(x, y),   	entities.beermug1(x, y).type,       entities.beermug1.type, true);
	mapBowl(entities.beermug2Tall1(x, y),   	entities.beermug2(x, y).type,       entities.beermug2.type, true);
	mapBowl(entities.beermug3Tall1(x, y),   	entities.beermug3(x, y).type,       entities.beermug3.type, true);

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
			holdItem(client.pony, entities.bowlempty.type);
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
	add(entities.saloontablerounded(x, y - 0.16666666667));
	add(entities.saloonstool1(x - 1.4375, y + 0.125)); //left
	add(entities.saloonstool1(x + 1.4375, y + 0.125)); //right
	add(entities.saloonstool1(x, y - 1.125)); //top
	add(entities.saloonstool1(x, y + 1.375)); //bottom
	addInteractFlipped(add, remove, x - 0.4375, y); //left
	addInteract(add, remove, x + 0.4375, y); //right
	addInteractTall(add, remove, x, y - 0.125); //top
	addInteract(add, remove, x, y + 0.375); //bottom
}

function updateSaloonMapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createSaloonMap(world: World): ServerMap {
	const map = createServerMap('saloon', MapType.Saloon, 5, 3, mainMinimapMap(103, 82), TileType.None, MapUsage.Public, world);

	map.spawnArea = rect(28, 22, 3, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('saloonMain', rect(28, 22, 3, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	function addScreen(entity: ServerEntity) {
		entity.x /= tileWidth;
		entity.y /= tileHeight;
		return add(entity);
	}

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
	add(setFacingRight(entities.beermug1TallBarrel2 (21.4375, 6.75)));
	add(entities.beermug1TallBarrel1 (21, 6.75));


	addInteractTallest(add, remove, 12.65625, 6.7917);
	addInteractTallest(add, remove, 13.65625, 6.84);
	addInteractTallest(add, remove, 14.65625, 6.84);
	addInteractTallest(add, remove, 15.65625, 6.875);
	addInteractTallest(add, remove, 16.65625, 6.84);
	addInteractTallest(add, remove, 17.65625, 6.7917);
	addInteractTallest(add, remove, 18.65625, 6.875);
	addInteractTallest(add, remove, 19.65625, 6.7917);
	addInteractTallest(add, remove, 20.65625, 6.875);


	const saloonSofa = (x: number, y: number) => {
		addScreen(entities.saloonSofaRight(x, y));
		addScreen(entities.saloontablesquare(x + 68, y - 53));
		addScreen(entities.saloonSofaLeft(x + 137, y));
		addInteractFlipped(addScreen, remove, x + 54, y - 50);
		addInteractFlipped(addScreen, remove, x + 54, y - 29);
		addInteractFlipped(addScreen, remove, x + 54, y - 8);
		addInteract(addScreen, remove, x + 84, y - 50);
		addInteract(addScreen, remove, x + 84, y - 29);
		addInteract(addScreen, remove, x + 84, y - 8);
	};
	saloonSofa(744, 153);
	saloonSofa(1004, 153);
	saloonSofa(138, 315);
	saloonSofa(330, 315);
	saloonSofa(522, 315);
	saloonSofa(714, 315);
	saloonSofa(1004, 393);

	saloonRounded(add, remove, 33.34375, 10);
	saloonRounded(add, remove, 33.34375, 19.5);
	saloonRounded(add, remove, 8.375, 15.5);
	saloonRounded(add, remove, 8.375, 20.5);
	saloonRounded(add, remove, 23.375, 15.5);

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

	add(entities.saloonstand1(14.53125, 6.75));
	add(entities.saloonstand2(20.75, 4.17));
	add(entities.salooncabinet1 (19.6875, 4.67));
	add(entities.salooncabinetdrinks1(19.6875, 4.67));

	add(entities.salooncabinetdrinks2 (19.6875, 4.67)).interact = shelfInteract(19.6875, 4.67).interact;
	add(entities.cabinetglass2(19.6875, 4.67));
	add(entities.salooncabinet1(26.875, 14.625));


	add(entities.salooncabinetdrinks1(26.875, 14.625));
	add(entities.salooncabinetdrinks2(26.875, 14.625)).interact = shelfInteract(26.875, 14.625).interact;

	add(entities.cabinetglass2(26.875, 14.625));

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

	const aa1 = - 0.28125;
	add(entities.drinksshelf(13.53125, 4.167));
	add(entities.drinksshelflower(13.53125, 4.167)).interact = shelfInteract(13.53125, 4.167).interact;
	add(entities.collider3x1nofly(12.5, 3.5));
	add(entities.collider3x1nofly(15.5, 3.5));
	add(entities.bottle1Tall(16.84375 + aa1, 4.25));
	add(entities.bottle1Tall(15.25 + aa1, 4.25));
	add(entities.bottle1Tall(14 + aa1, 4.25));
	add(entities.vodkaTall(14.25 + aa1, 4.209));
	add(entities.vodkaTall(16.25 + aa1, 4.209));
	add(entities.whiskey1Tall(13.53125 + aa1, 4.292));
	add(entities.whiskey1Tall(15.5 + aa1, 4.292));
	add(entities.whiskey1Tall(17.03125, 4.292));
	add(entities.bottle2Tall(14.59375 + aa1, 4.25));

	//const alcohol = [
	//	entities.bowlbottle1, entities.bowlbottle2, entities.bowldrapis1, entities.bowlwhiskey1, entities.bowlvodka1, entities.bowlevergrain1, entities.bowlsparklecola1, entities.bowllemonade2, entities.bowlpink1, entities.bowlsparklecola1, entities.bowllemonade1, entities.bowlmug1,
	//].map(e => e.type);

	//add(createSign(5.1875, 1.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider3x1interactable));
	//add(entities.collider3x1nofly(0.8125, 0.125)).interact = give(client.pony, sample(alcohol);
	//add(entities.collider2x1nofly(3.8125, 1.125)).interact = giveAlcohol;

	add(entities.bottle2Tall2(13.375 + aa1, 4.25));
	add(entities.bottle1Tall2(13.6875 + aa1, 4.25));
	add(entities.whiskey1Tall2(14.15625 + aa1, 4.292));
	add(entities.sparkleCola1Tall2(14.8125 + aa1, 4.25));
	add(entities.bottle1Tall2(15.71875 + aa1, 4.25));
	add(entities.whiskey1Tall2(16.28125 + aa1, 4.292));
	add(entities.vodkaTall2(16.53125 + aa1, 4.25));
	add(entities.sparkleCola1Tall2(17.09375 + aa1, 4.25));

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
	add(entities.crate3BSideTall(7.281, 7.625));
	add(entities.crate3ASide(7.281, 7.625));
	add(entities.crate1A(8.188, 7.709));

	add(entities.crate3B(9.25, 5.75));
	add(entities.crate3BTall(9.25, 5.75));

	add(entities.collider2x1nofly(4.0625, 6.75));

	add(entities.collider1x1nofly(9.71875, 6.584));
	add(entities.collider1x1nofly(7.90625, 6.584));
	add(entities.collider1x1nofly(8.4375, 5.25));

	add(entities.radio1Tall3(27.375, 14.67));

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
	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
