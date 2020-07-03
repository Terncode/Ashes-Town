import * as fs from 'fs';
import { pathTo } from '../paths';
import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { give, createSign } from '../controllerUtils';
import { holdItem, unholdItem } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'saloon.json'), 'utf8'));

export function createSaloonMap(world: World): ServerMap {
	const map = createServerMap('saloon', MapType.Saloon, 3, 3, TileType.None, MapUsage.Public);

	map.spawnArea = rect(16, 22, 3, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('saloonMain', rect(16, 22, 3, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);


//	add(entities.terminalOn (29.5, 43.09));
	add(entities.poolcue (13.4375, 19.875)).interact = give(entities.poolcueheld.type);
	add(entities.poolcueheld (4.96875, 21.125)).interact = give(entities.poolcueheld.type);

const topWall = 3;

const wallController = new WallController(world, map, entities.saloonWalls);
	map.controllers.push(wallController);
	wallController.top = 3;

	if (wallController.toggleWall) {
		for (let x = 0; x < map.width; x++) {
			wallController.toggleWall(x, topWall, TileType.WallH);

			if (x !== 16 && x !== 17 && x !== 18) {
				wallController.toggleWall(x, map.height, TileType.WallH);
			}

			if (x !== 16 && x !== 17 && x !== 18) {
				wallController.toggleWall(x, 14, TileType.WallH);
			}
		}

		for (let y = topWall; y < map.height; y++) {
			wallController.toggleWall(0, y, TileType.WallV);
			wallController.toggleWall(map.width, y, TileType.WallV);
		}
	}

	wallController.lockOuterWalls = true;


/*	add(entities.saloonsofa2(22.09375, 5.792));
	add(entities.saloonsofa3(22.09375, 8.875));
	add(entities.saloonsofa2(22.09375, 8.92));
	add(entities.saloonsofa3(22.09375, 12));
	add(entities.saloonsofa2(22.09375, 12.042));
	add(entities.saloonsofa3(22.09375, 15.125)); */

	//aaaaaaaaaaaaaaaa

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);




const addInteract = (x: number, y: number) => {

	const drink = add(entities.salooninteractible(x, y));
	const bottle1 = add(entities.bottle1(x, y));
	const bottle2 = add(entities.bottle2(x, y));
	const whiskey1 = add(entities.whiskey1(x, y));
	const vodka1 = add(entities.vodka1(x, y));
	const cola1 = add(entities.sparklecola1(x, y));
	const lemonade2 = add(entities.lemonade2(x, y));
	const drinkpink1 = add(entities.drinkpink1(x, y));
	const drapis1 = add(entities.drapis1(x, y));
	const mug1 = add(entities.mug1(x, y));
	const lemonade1 = add(entities.lemonade1held(x, y));
	const evergrain1 = add(entities.evergrain1(x, y));
	remove(bottle1);
	remove(bottle2);
	remove(whiskey1);
	remove(vodka1);
	remove(cola1);
	remove(lemonade2);
	remove(drinkpink1);
	remove(drapis1);
	remove(mug1);
	remove(lemonade1);
	remove(evergrain1);

	drink.interact = (_, client) => {
		if (client.pony.options!.hold === entities.bowlbottle1.type) {
			add(bottle1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlbottle2.type) {
			add(bottle2);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlwhiskey1.type) {
			add(whiskey1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlvodka1.type) {
			add(vodka1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (client.pony.options!.hold === entities.bowlsparklecola1.type) {
			add(cola1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (client.pony.options!.hold === entities.bowlpink1.type) {
			add(drinkpink1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (client.pony.options!.hold === entities.bowllemonade2.type) {
			add(lemonade2);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (client.pony.options!.hold === entities.bowldrapis1.type) {
			add(drapis1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlmug1.type) {
			add(mug1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowllemonade1.type) {
			add(lemonade1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bottle1.type) {
			add(bottle1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.bottle2.type) {
			add(bottle2);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.whiskey1.type) {
			add(whiskey1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.vodka1.type) {
			add(vodka1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.sparklecola1.type) {
			add(cola1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.drapis1.type) {
			add(drapis1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.lemonade2.type) {
			add(lemonade2);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.drinkpink1.type) {
			add(drinkpink1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.mug1.type) {
			add(mug1);
			remove(drink);
			unholdItem(client.pony);
		}  else if (client.pony.options!.hold === entities.lemonade1held.type) {
			add(lemonade1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.bowlevergrain1.type) {
			add(evergrain1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.evergrain1.type) {
			add(evergrain1);
			remove(drink);
			unholdItem(client.pony);
		}
	};

	bottle1.interact = (_, client) => {
			remove(bottle1);
			holdItem(client.pony, entities.bottle1.type);
			add(drink);
	};
	bottle2.interact = (_, client) => {
		remove(bottle2);
		holdItem(client.pony, entities.bottle1.type);
		add(drink);
	};
	whiskey1.interact = (_, client) => {
	remove(whiskey1);
	holdItem(client.pony, entities.whiskey1.type);
	add(drink);
	};
	vodka1.interact = (_, client) => {
	remove(vodka1);
	holdItem(client.pony, entities.vodka1.type);
	add(drink);
	};
	cola1.interact = (_, client) => {
	remove(cola1);
	holdItem(client.pony, entities.sparklecola1.type);
	add(drink);
	};
	drinkpink1.interact = (_, client) => {
		remove(drinkpink1);
		holdItem(client.pony, entities.drinkpink1.type);
		add(drink);
	};
	drapis1.interact = (_, client) => {
		remove(drapis1);
		holdItem(client.pony, entities.drapis1.type);
		add(drink);
	};
	lemonade2.interact = (_, client) => {
		remove(lemonade2);
		holdItem(client.pony, entities.lemonade2.type);
		add(drink);
	};
	mug1.interact = (_, client) => {
		remove(mug1);
		holdItem(client.pony, entities.mug1.type);
		add(drink);
	};
	lemonade1.interact = (_, client) => {
		remove(lemonade1);
		holdItem(client.pony, entities.lemonade1held.type);
		add(drink);
	};
	evergrain1.interact = (_, client) => {
		remove(evergrain1);
		holdItem(client.pony, entities.evergrain1.type);
		add(drink);
	};
};

const addInteractTall = (x: number, y: number) => {

	const drink = add(entities.salooninteractibleTall(x, y));
	const bottle1 = add(entities.bottle1Tall(x, y));
	const bottle2 = add(entities.bottle2Tall(x, y));
	const whiskey1 = add(entities.whiskey1Tall(x, y));
	const vodka1 = add(entities.vodkaTall(x, y));
	const cola1 = add(entities.sparkleCola1Tall(x, y));
	const lemonade2 = add(entities.lemonade2Tall(x, y));
	const drinkpink1 = add(entities.drinkpink1Tall(x, y));
	const drapis1 = add(entities.drapis1Tall(x, y));
	const mug1 = add(entities.mug1Tall1(x, y));
	const lemonade1 = add(entities.lemonade1Tall1(x, y));
	const evergrain1 = add(entities.evergrain1Tall(x, y));
	remove(bottle1);
	remove(bottle2);
	remove(whiskey1);
	remove(vodka1);
	remove(cola1);
	remove(lemonade2);
	remove(drinkpink1);
	remove(drapis1);
	remove(mug1);
	remove(lemonade1);
	remove(evergrain1);

	drink.interact = (_, client) => {
		if (client.pony.options!.hold === entities.bowlbottle1.type) {
			add(bottle1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlbottle2.type) {
			add(bottle2);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlwhiskey1.type) {
			add(whiskey1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlvodka1.type) {
			add(vodka1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (client.pony.options!.hold === entities.bowlsparklecola1.type) {
			add(cola1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (client.pony.options!.hold === entities.bowlpink1.type) {
			add(drinkpink1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (client.pony.options!.hold === entities.bowllemonade2.type) {
			add(lemonade2);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (client.pony.options!.hold === entities.bowldrapis1.type) {
			add(drapis1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowlmug1.type) {
			add(mug1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bowllemonade1.type) {
			add(lemonade1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.bottle1.type) {
			add(bottle1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.bottle2.type) {
			add(bottle2);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.whiskey1.type) {
			add(whiskey1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.vodka1.type) {
			add(vodka1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.sparklecola1.type) {
			add(cola1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.drapis1.type) {
			add(drapis1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.lemonade2.type) {
			add(lemonade2);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.drinkpink1.type) {
			add(drinkpink1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.mug1.type) {
			add(mug1);
			remove(drink);
			unholdItem(client.pony);
		}  else if (client.pony.options!.hold === entities.lemonade1held.type) {
			add(lemonade1);
			remove(drink);
			unholdItem(client.pony);
		} else if (client.pony.options!.hold === entities.bowlevergrain1.type) {
			add(evergrain1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (client.pony.options!.hold === entities.evergrain1.type) {
			add(evergrain1);
			remove(drink);
			unholdItem(client.pony);
		}
	};
	bottle1.interact = (_, client) => {
		remove(bottle1);
		holdItem(client.pony, entities.bottle1.type);
		add(drink);
	};
	bottle2.interact = (_, client) => {
		remove(bottle2);
		holdItem(client.pony, entities.bottle2.type);
		add(drink);
	};
	whiskey1.interact = (_, client) => {
		remove(whiskey1);
		holdItem(client.pony, entities.whiskey1.type);
		add(drink);
	};
	vodka1.interact = (_, client) => {
		remove(vodka1);
		holdItem(client.pony, entities.vodka1.type);
		add(drink);
	};
	cola1.interact = (_, client) => {
	remove(cola1);
	holdItem(client.pony, entities.sparklecola1.type);
	add(drink);
	};
	drinkpink1.interact = (_, client) => {
		remove(drinkpink1);
		holdItem(client.pony, entities.drinkpink1.type);
		add(drink);
	};
	drapis1.interact = (_, client) => {
		remove(drapis1);
		holdItem(client.pony, entities.drapis1.type);
		add(drink);
	};
	lemonade2.interact = (_, client) => {
		remove(lemonade2);
		holdItem(client.pony, entities.lemonade2.type);
		add(drink);
	};
	mug1.interact = (_, client) => {
		remove(mug1);
		holdItem(client.pony, entities.mug1.type);
		add(drink);
	};
	lemonade1.interact = (_, client) => {
		remove(lemonade1);
		holdItem(client.pony, entities.lemonade1held.type);
		add(drink);
	};
	evergrain1.interact = (_, client) => {
		remove(evergrain1);
		holdItem(client.pony, entities.evergrain1.type);
		add(drink);
	};
};
addInteractTall(2.5, 5.875);
addInteractTall(3.5, 5.95833333333333);
addInteractTall(4.5, 5.875);
addInteractTall(5.5, 5.79166666666667);
addInteractTall(6.5, 5.875);
addInteractTall(7.5, 5.79166666666667);
addInteractTall(8.5, 5.95833333333333);
addInteractTall(9.1875, 4.25);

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
saloonSofa(11.15625, 5.5);
saloonSofa(19.28125, 5.5);
saloonSofa(0.21875, 13.25);
saloonSofa(9.21875, 13.25);
saloonSofa(19.28125, 16.5);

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
saloonRounded(21.34375, 9);
saloonRounded(21.34375, 19.5);
saloonRounded(3.9375, 15.5);
saloonRounded(11.375, 15.5);

//aaaaaaaaaaaaaaaaa

add(entities.lanternOnWall(9, 3.25));

add(entities.teapot1tall (9.34375, 3.167)).interact = give(entities.teapot1held.type);
add(entities.mug1tall (8.9375, 3.292)).interact = give(entities.mug1.type);
add(entities.mug1tall (9.1875, 3.625)).interact = give(entities.mug1.type);

	add(entities.saloonstool2(2.5, 5.75));
	add(entities.saloonstool2(3.5, 5.75));
	add(entities.saloonstool2(4.5, 5.75));
	add(entities.saloonstool2(5.5, 5.75));
	add(entities.saloonstool2(6.5, 5.75));
	add(entities.saloonstool2(7.5, 5.75));
	add(entities.saloonstool2(8.5, 5.75));

	add(entities.dartswall1(17, 3.209));
	add(entities.jukeboxOn(18.53125, 3.625));
	add(entities.saloongun(13.5, 3.209));
	add(entities.saloonhorns(21.90625, 3.209));
	add(entities.saloonpiano(7.5625, 14.875));
	add(entities.saloonstool1(8.03125, 15));

	add(entities.trashbin2a(0.5625, 14.75));
	add(entities.safe1(0.6875, 3.75));

	add(entities.pooltable(4, 19.5));
	add(entities.pooltable(11.5, 19.5));

	//pool colored testicles
	add(entities.poolballx1agreen (2.59375, 20.625));
	add(entities.poolballx1ared  (3.15625, 21.625));
	add(entities.poolballx4apurple  (3.25, 20.375));
	add(entities.poolballx4apink  (4.40625, 20.25));
	add(entities.poolballx3bblack  (4.40625, 21.375));
	add(entities.poolballx1byellow  (4.8125, 20.5));

	add(entities.poolballx3bblue  (9.875, 21));
	add(entities.poolballx3bred  (10.15625, 20.125));
	add(entities.poolballx3ayellow  (10.84375, 21.375));
	add(entities.poolballx4bblack  (11.65625, 21));
	add(entities.poolballx3apurple  (12, 20.375));
	add(entities.poolballx1bamber  (12.71875, 20.125));
	add(entities.poolballx2bpink  (12.8125, 21.75));

	//add(entities.jukeboxOn(22.75, 3.75));

	add(entities.saloonstand1(4.71875, 5.75));
	add(entities.saloonstand2(8.75, 3.17));
	add(entities.salooncabinet1 (7.25, 3.67));
	add(entities.salooncabinetdrinks1 (7.25, 3.67));
	add(entities.salooncabinetdrinks2 (7.25, 3.67));
	add(entities.cabinetglass2 (7.25, 3.67));
	add(entities.salooncabinet1 (14.875, 14.625));
	add(entities.salooncabinetdrinks1 (14.875, 14.625));
	add(entities.salooncabinetdrinks2 (14.875, 14.625));
	add(entities.cabinetglass2 (14.875, 14.625));

	add(entities.collider3x1nofly(1.3125, 4.417));
	add(entities.collider3x1nofly(4.25, 4.417));
	add(entities.collider3x1nofly(7.1875, 4.417));
	add(entities.collider3x1nofly(1.3125, 5.375));
	add(entities.collider3x1nofly(4.25, 5.375));
	add(entities.collider3x1nofly(7.1875, 5.375));
	add(entities.collider1x3nofly(8.3125, 2));
	add(entities.collider1x3nofly(9.1875, 2));

	const aa1 = 0.375;
	add(entities.drinksshelf(2.21875, 3.167));
	add(entities.drinksshelflower(2.21875, 3.167));
	add(entities.collider3x1nofly(0.5, 2.5));
	add(entities.collider3x1nofly(3.5, 2.5));
	add(entities.bottle1Tall(4.84375 + aa1, 3.25));
	add(entities.bottle1Tall(3.25 + aa1, 3.25));
	add(entities.bottle1Tall(2 + aa1, 3.25));
	add(entities.vodkaTall(2.25 + aa1, 3.209));
	add(entities.vodkaTall(4.25 + aa1, 3.209));
	add(entities.whiskey1Tall(1.53125 + aa1, 3.292));
	add(entities.whiskey1Tall(3.5 + aa1, 3.292));
	add(entities.whiskey1Tall(5.125 + aa1, 3.292));
	add(entities.bottle2Tall(2.59375 + aa1, 3.25));

	const alcohol = [
		entities.bowlbottle1, entities.bowlbottle2, entities.bowldrapis1, entities.bowlwhiskey1, entities.bowlvodka1, entities.bowlevergrain1, entities.bowlsparklecola1, entities.bowllemonade2, entities.bowlpink1, entities.bowlsparklecola1, entities.bowllemonade1, entities.bowlmug1,
	].map(e => e.type);

	add(createSign(1.1875, 0.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider3x1interactable));
	add(createSign(4.1875, 0.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider2x1interactable));
	add(createSign(1.1875, 1.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider3x1interactable));
	add(createSign(4.1875, 1.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider2x1interactable));
	//add(entities.collider3x1nofly(0.8125, 0.125)).interact = give(client.pony, sample(alcohol);
	//add(entities.collider2x1nofly(3.8125, 6.125)).interact = giveAlcohol;
	//add(entities.collider3x1nofly(0.8125, 1.125)).interact = giveAlcohol;
	//add(entities.collider2x1nofly(3.8125, 1.125)).interact = giveAlcohol;

	add(entities.bottle2Tall2(1.375 + aa1, 3.25));
	add(entities.bottle1Tall2(1.6875 + aa1, 3.25));
	add(entities.whiskey1Tall2(2.15625 + aa1, 3.292));
	add(entities.sparkleCola1Tall2(2.8125 + aa1, 3.25));
	add(entities.bottle1Tall2(3.71875 + aa1, 3.25));
	add(entities.whiskey1Tall2(4.28125 + aa1, 3.292));
	add(entities.vodkaTall2(4.53125 + aa1, 3.25));
	add(entities.sparkleCola1Tall2(5.09375 + aa1, 3.25));

	add(entities.trigger3x1(17.5, 23.5)).trigger = (_, client) => goToMap(world, client, '', 'saloon');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
