import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createNpc } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController, UpdateController } from '../controllers';
import { TileType, MapType, WallType, ServerFlags, Holiday  } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { give, createHoverVoid } from '../controllerUtils';
import { holdItem, unholdItem } from '../playerUtils';
import { point } from '../../common/utils';
import { hasFlag } from '../../common/utils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'saloon.json'), 'utf8'));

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
		add(entities.jackoSaloon1(4.75, 4.75));
		add(entities.jackoSaloon2(18.65625, 14.625));
	}
}

export function updateMisc3MapSeason(world: World, map: ServerMap, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createSaloonMap(world: World): ServerMap {
	const map = createServerMap('saloon', MapType.Saloon, 4, 3, TileType.None, MapUsage.Public);

	map.spawnArea = rect(20, 22, 3, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('saloonMain', rect(20, 22, 3, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	const addEntities = (entities: ServerEntity[]) => entities.map(add);

//	add(entities.terminalOn (29.5, 43.09));
	add(entities.poolcue (17.4375, 19.875)).interact = give(entities.poolcueheld.type);
	add(entities.poolcueheld (8.96875, 21.125)).interact = give(entities.poolcueheld.type);

	const topWall = 4;
	const wallController = new WallController(world, map);
	const tallWalls: {x: number, y: number}[] = [];
	map.controllers.push(wallController);
	wallController.isTall = (x, y) => {
		return !!tallWalls.find(w => w.x === x && w.y === y);
	};
	tallWalls.push({x: 28, y: 24});
		wallController.top = 4;
		if (wallController.toggleWall) {
			for (let x = 4; x < map.width - 4; x++) {
				wallController.toggleWall(x, topWall, true, WallType.Saloon); //top

				if (x !== 20 && x !== 21 && x !== 22) {
					if (x === 4 || x === 27) {
						add(entities.saloonWalls.wallCutL(4.5, 24.125));
						add(entities.saloonWalls.wallCutR(27.5, 24.125));
					}
					wallController.toggleWall(x, map.height, true, WallType.Saloon); //bottom?
				}

				if (x !== 20 && x !== 21 && x !== 22) {
					wallController.toggleWall(x, 14,  true, WallType.Saloon); //middle?
				}
			}

			for (let y = topWall; y < map.height; y++) {
				tallWalls.push({x: 4, y});
				tallWalls.push({x: map.width - 4, y});
				if (y === map.height - 1) {
					add(entities.saloonWalls.wallCorners[12](4, 24.125));
				}
				wallController.toggleWall(4, y,  false, WallType.Saloon); //left
				wallController.toggleWall(map.width - 4, y, false, WallType.Saloon); //right
			}
		}

		wallController.lockOuterWalls = true;
		wallController.lockAllWalls = true;
		tallWalls.length = 0;

	/*	add(entities.saloonsofa2(22.09375, 5.792));
		add(entities.saloonsofa3(22.09375, 8.875));
		add(entities.saloonsofa2(22.09375, 8.92));
		add(entities.saloonsofa3(22.09375, 12));
		add(entities.saloonsofa2(22.09375, 12.042));
		add(entities.saloonsofa3(22.09375, 15.125)); */

		//aaaaaaaaaaaaaaaa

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

			addBarrel(12.8125, 4.167);
			add(entities.beermug1Tall (13, 7)).interact = give(entities.beermug1.type);
			add(entities.beermug1Tall (13.3125, 6.75)).interact = give(entities.beermug1.type);

	const addInteract = (x: number, y: number) => {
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
		mapBowl(entities.mug1(x, y),           entities.bowlmug1.type);
		mapBowl(entities.lemonade1held(x, y),  entities.bowllemonade1.type);
		mapBowl(entities.evergrain1(x, y),     entities.bowlevergrain1.type);

		mapBowl(entities.water1(x, y),     entities.bowlwater1.type);

		mapBowl(entities.beermug1(x, y),       entities.beermug1.type, true);
		mapBowl(entities.beermug2(x, y),       entities.beermug2.type, true);
		mapBowl(entities.beermug3(x, y),       entities.beermug3.type, true);

		intractableRect.interact = (_, client) => {
			const hold = client.pony.options!.hold || 0;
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
				remove(drink);
				holdItem(client.pony, drink.type);
				add(intractableRect);
			};
		});
	};

	const addInteractTall = (x: number, y: number) => {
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
		mapBowl(entities.mug1Tall1(x, y),       	entities.mug1(x, y).type,           entities.bowlmug1.type);
		mapBowl(entities.lemonade1Tall1(x, y),  	entities.lemonade1held(x, y).type,  entities.bowllemonade1.type);
		mapBowl(entities.evergrain1Tall(x, y),  	entities.evergrain1(x, y).type,     entities.bowlevergrain1.type);

		mapBowl(entities.water1Tall(x, y),   	entities.water1(x, y).type,       entities.bowlwater1.type, true);

		mapBowl(entities.beermug1Tall1(x, y),   	entities.beermug1(x, y).type,       entities.beermug1.type, true);
		mapBowl(entities.beermug2Tall1(x, y),   	entities.beermug2(x, y).type,       entities.beermug2.type, true);
		mapBowl(entities.beermug3Tall1(x, y),   	entities.beermug3(x, y).type,       entities.beermug3.type, true);

		intractableTallRect.interact = (_, client) => {
			const hold = client.pony.options!.hold || 0;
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
				remove(drink[0]);
				holdItem(client.pony, drink[1]);
				add(intractableTallRect);
			};
		});
	};
	addInteractTall(6.5, 6.875);
	addInteractTall(7.5, 6.95833333333333);
	addInteractTall(8.5, 6.875);
	addInteractTall(9.5, 6.79166666666667);
	addInteractTall(10.5, 6.875);
	addInteractTall(11.5, 6.79166666666667);
	addInteractTall(12.5, 6.95833333333333);
	//addInteractTall(13.1875, 4.25);

	//aaaaaaaaaaaaaaaaa

	const saloonSofa = (x: number, y: number) => {
		add(entities.saloonsofaback(x, y));
		add(entities.saloonsofa5(x - 0.125, y - 2.20833333333333));
		add(entities.saloontablesquare(x + 2.21875, y - 2.33333333333));
		add(entities.saloonsofa4(x + 3.25, y - 2.20833333333333));
		add(entities.saloonsofaback(x + 4.28125, y));
		addInteract(x + 1.78125, y - 2.25);
		addInteract(x + 1.78125, y - 1.5);
		addInteract(x + 1.78125, y - 0.75);
		addInteract(x + 2.71875, y - 2.25);
		addInteract(x + 2.71875, y - 1.5);
		addInteract(x + 2.71875, y - 0.75);
	};
	saloonSofa(15.15625, 6.5);
	saloonSofa(23.28125, 6.5);
	saloonSofa(4.21875, 13.25);
	saloonSofa(13.21875, 13.25);
	saloonSofa(23.28125, 16.5);

	const saloonRounded = (x: number, y: number) => {
		add(entities.saloontablerounded(x, y - 0.16666666667));
		add(entities.saloonstool1(x - 1.4375, y + 0.125)); //left
		add(entities.saloonstool1(x + 1.4375, y + 0.125)); //right
		add(entities.saloonstool1(x, y - 1.125)); //top
		add(entities.saloonstool1(x, y + 1.375)); //bottom
		addInteract(x - 0.4375, y); //left
		addInteract(x + 0.4375, y); //right
		addInteract(x, y - 0.125); //top
		addInteract(x, y + 0.375); //bottom
	};
	saloonRounded(25.34375, 10);
	saloonRounded(25.34375, 19.5);
	saloonRounded(7.9375, 15.5);
	saloonRounded(15.375, 15.5);

	//NPCs

	addEntities(createNpc([
		point(7, 5.375),
		point(9.5, 5.375),
		point(12, 5.375),
	]));

	//add(entities.lanternOnWall(13, 4.25));

	//add(entities.teapot1tall (13.34375, 4.167)).interact = give(entities.teapot1held.type);
	//add(entities.mug1tall (12.9375, 4.292)).interact = give(entities.mug1.type);
	//add(entities.mug1tall (13.1875, 4.625)).interact = give(entities.mug1.type);

	add(entities.saloonstool2(6.5, 6.75));
	add(entities.saloonstool2(7.5, 6.75));
	add(entities.saloonstool2(8.5, 6.75));
	add(entities.saloonstool2(9.5, 6.75));
	add(entities.saloonstool2(10.5, 6.75));
	add(entities.saloonstool2(11.5, 6.75));
	add(entities.saloonstool2(12.5, 6.75));

	add(entities.dartswall1(21, 4.209));
	add(entities.jukeboxOn(22.53125, 4.625));
	add(entities.saloongun(17.5, 4.209));
	add(entities.saloonhorns(25.8125, 4.209));
	add(entities.saloonpiano(11.5625, 14.875));
	add(entities.saloonstool1(12.03125, 15));

	add(entities.trashbin2a(4.5625, 14.75)).interact = (_, { pony }) => unholdItem(pony);
	add(entities.safe1(4.6875, 4.75));

	add(entities.pooltable(8, 19.5));
	add(entities.pooltable(15.5, 19.5));

	//pool colored testicles
	add(entities.poolballx1agreen (6.59375, 20.625));
	add(entities.poolballx1ared  (7.15625, 21.625));
	add(entities.poolballx4apurple  (7.25, 20.375));
	add(entities.poolballx4apink  (8.40625, 20.25));
	add(entities.poolballx3bblack  (8.40625, 21.375));
	add(entities.poolballx1byellow  (8.8125, 20.5));

	add(entities.poolballx3bblue  (13.875, 21));
	add(entities.poolballx3bred  (14.15625, 20.125));
	add(entities.poolballx3ayellow  (14.84375, 21.375));
	add(entities.poolballx4bblack  (15.65625, 21));
	add(entities.poolballx3apurple  (16, 20.375));
	add(entities.poolballx1bamber  (16.71875, 20.125));
	add(entities.poolballx2bpink  (16.8125, 21.75));

	//add(entities.jukeboxOn(22.75, 3.75));

	add(entities.saloonstand1(8.71875, 6.75));
	add(entities.saloonstand2(12.75, 4.17));
	add(entities.salooncabinet1 (11.25, 4.67));
	add(entities.salooncabinetdrinks1 (11.25, 4.67));
	add(entities.salooncabinetdrinks2 (11.25, 4.67));
	add(entities.cabinetglass2 (11.25, 4.67));
	add(entities.salooncabinet1 (18.875, 14.625));
	add(entities.salooncabinetdrinks1 (18.875, 14.625));
	add(entities.salooncabinetdrinks2 (18.875, 14.625));
	add(entities.cabinetglass2 (18.875, 14.625));

	add(entities.collider3x1nofly(5.3125, 5.417));
	add(entities.collider3x1nofly(8.25, 5.417));
	add(entities.collider3x1nofly(11.1875, 5.417));
	add(entities.collider3x1nofly(5.3125, 6.375));
	add(entities.collider3x1nofly(8.25, 6.375));
	add(entities.collider3x1nofly(11.1875, 6.375));
	add(entities.collider1x3nofly(12.3125, 3));
	add(entities.collider1x3nofly(13.1875, 3));

	add(entities.saloonShelfInteract(6.09375, 4.25));
	const aa1 = 0.375;
	add(entities.drinksshelf(6.21875, 4.167));
	add(entities.drinksshelflower(6.21875, 4.167));
	add(entities.collider3x1nofly(4.5, 3.5));
	add(entities.collider3x1nofly(7.5, 3.5));
	add(entities.bottle1Tall(8.84375 + aa1, 4.25));
	add(entities.bottle1Tall(7.25 + aa1, 4.25));
	add(entities.bottle1Tall(6 + aa1, 4.25));
	add(entities.vodkaTall(6.25 + aa1, 4.209));
	add(entities.vodkaTall(8.25 + aa1, 4.209));
	add(entities.whiskey1Tall(5.53125 + aa1, 4.292));
	add(entities.whiskey1Tall(7.5 + aa1, 4.292));
	add(entities.whiskey1Tall(9.125 + aa1, 4.292));
	add(entities.bottle2Tall(6.59375 + aa1, 4.25));

	//const alcohol = [
	//	entities.bowlbottle1, entities.bowlbottle2, entities.bowldrapis1, entities.bowlwhiskey1, entities.bowlvodka1, entities.bowlevergrain1, entities.bowlsparklecola1, entities.bowllemonade2, entities.bowlpink1, entities.bowlsparklecola1, entities.bowllemonade1, entities.bowlmug1,
	//].map(e => e.type);

	//add(createSign(5.1875, 1.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider3x1interactable));
	//add(entities.collider3x1nofly(0.8125, 0.125)).interact = give(client.pony, sample(alcohol);
	//add(entities.collider2x1nofly(3.8125, 1.125)).interact = giveAlcohol;

	add(entities.bottle2Tall2(5.375 + aa1, 4.25));
	add(entities.bottle1Tall2(5.6875 + aa1, 4.25));
	add(entities.whiskey1Tall2(6.15625 + aa1, 4.292));
	add(entities.sparkleCola1Tall2(6.8125 + aa1, 4.25));
	add(entities.bottle1Tall2(7.71875 + aa1, 4.25));
	add(entities.whiskey1Tall2(8.28125 + aa1, 4.292));
	add(entities.vodkaTall2(8.53125 + aa1, 4.25));
	add(entities.sparkleCola1Tall2(9.09375 + aa1, 4.25));

	add(entities.trigger3x1(21.5, 23.5)).trigger = (_, client) => goToMap(world, client, '', 'saloon');


	const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	hvoid(2.875, 5.75, 22, false);
	hvoid(28.125, 5.75, 22, false);

	map.controllers.push(new UpdateController(map));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
