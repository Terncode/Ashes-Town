import * as fs from 'fs';
import { pathTo } from '../paths';
import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity, IClient } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, MapType, MessageType, WallType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { give, createSign } from '../controllerUtils';
import { holdItem, unholdItem } from '../playerUtils';
import { setEntityName } from '../entityUtils';
import { TRADE_ITEMS, getStateCounter, convertToClientTrade } from '../trade';
import { sayToAll } from '../chat';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'saloonBig.json'), 'utf8'));

function tradeInteract(_: any, client: IClient) {
	client.openTradeInterface(
		{ tradeItems:
			[
				convertToClientTrade(TRADE_ITEMS.beer1, getStateCounter(client.account, 'beer1')),
				convertToClientTrade(TRADE_ITEMS.beer2, getStateCounter(client.account, 'beer2')),
				convertToClientTrade(TRADE_ITEMS.whiskey, getStateCounter(client.account, 'whiskey')),
				convertToClientTrade(TRADE_ITEMS.vodka, getStateCounter(client.account, 'vodka')),
				convertToClientTrade(TRADE_ITEMS.evergrain, getStateCounter(client.account, 'evergrain'))
			],
			caps: getStateCounter(client.account, 'caps'),
			message: 'What drink would ya like to buy?',
	});
}

export function createSaloonMap(world: World): ServerMap {
	const map = createServerMap('saloon', MapType.Saloon, 4, 3, TileType.None, MapUsage.Public);

	map.spawnArea = rect(20, 22, 3, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('saloonMain', rect(20, 22, 3, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);


//	add(entities.terminalOn (29.5, 43.09));
	add(entities.poolcue (17.4375, 19.875)).interact = give(entities.poolcueheld.type);
	add(entities.poolcueheld (8.96875, 21.125)).interact = give(entities.poolcueheld.type);

	const topWall = 4;

	const wallController = new WallController(world, map);
		map.controllers.push(wallController);
		wallController.top = 4;

		if (wallController.toggleWall) {
			for (let x = 4; x < map.width - 4; x++) {
				wallController.toggleWall(x, topWall, true, WallType.Saloon); //top

				if (x !== 20 && x !== 21 && x !== 22) {
					wallController.toggleWall(x, map.height, true, WallType.Saloon); //bottom?
				}

				if (x !== 20 && x !== 21 && x !== 22) {
					wallController.toggleWall(x, 14,  true, WallType.Saloon); //bottom?
				}
			}

			for (let y = topWall; y < map.height; y++) {
				wallController.toggleWall(4, y,  false, WallType.Saloon); //left
				wallController.toggleWall(map.width - 4, y, false, WallType.Saloon); //right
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
		const bmug1 = add(entities.beermug1(x, y));
		const bmug2 = add(entities.beermug2(x, y));
		const bmug3 = add(entities.beermug3(x, y));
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
		remove(bmug1);
		remove(bmug2);
		remove(bmug3);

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
			} else if (client.pony.options!.hold === entities.beermug1.type) {
				add(bmug1);
				remove(drink);
				unholdItem(client.pony);
			} else if (client.pony.options!.hold === entities.beermug2.type) {
				add(bmug2);
				remove(drink);
				unholdItem(client.pony);
			} else if (client.pony.options!.hold === entities.beermug3.type) {
				add(bmug3);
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
		bmug1.interact = (_, client) => {
			remove(bmug1);
			holdItem(client.pony, entities.beermug1.type);
			add(drink);
		};
		bmug2.interact = (_, client) => {
			remove(bmug2);
			holdItem(client.pony, entities.beermug2.type);
			add(drink);
		};
		bmug3.interact = (_, client) => {
			remove(bmug3);
			holdItem(client.pony, entities.beermug3.type);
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
		const bmug1 = add(entities.beermug1Tall1(x, y));
		const bmug2 = add(entities.beermug2Tall1(x, y));
		const bmug3 = add(entities.beermug3Tall1(x, y));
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
		remove(bmug1);
		remove(bmug2);
		remove(bmug3);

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
			} else if (client.pony.options!.hold === entities.beermug1.type) {
				add(bmug1);
				remove(drink);
				unholdItem(client.pony);
			} else if (client.pony.options!.hold === entities.beermug2.type) {
				add(bmug2);
				remove(drink);
				unholdItem(client.pony);
			} else if (client.pony.options!.hold === entities.beermug3.type) {
				add(bmug3);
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
		bmug1.interact = (_, client) => {
			remove(bmug1);
			holdItem(client.pony, entities.beermug1.type);
			add(drink);
		};
		bmug2.interact = (_, client) => {
			remove(bmug2);
			holdItem(client.pony, entities.beermug2.type);
			add(drink);
		};
		bmug3.interact = (_, client) => {
			remove(bmug3);
			holdItem(client.pony, entities.beermug3.type);
			add(drink);
		};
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
	const addNPCTrader = (x: number, y: number) => {
		const entity = add(entities.sign(x, y));
			setEntityName(entity, '[NPC] Testing');
		//const entityBlink = add(entities.npcShopkeeperBlink(x, y));

		let delay = 5;
		entity.interact = tradeInteract;

		let boopDelay = 5;

		entity.boopX = 0.25;
		entity.boopY = -0.25;
		entity.boop = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(entity, 'Excuse you?', 'boop', MessageType.Thinking, {}), 500);
				boopDelay = 5;
			}
		};

		entity.serverUpdate = delta => {
			delay -= delta;

			if (delay < 0) {
				const rand = Math.random();

				if (rand < 0.5) {
					sayToAll(entity, 'Hey you! Come over here!', 'coin', MessageType.System, {});
					delay = 12;
				} else {
					sayToAll(entity, 'What ya lookin to buy?', 'money', MessageType.System, {});
					delay = 12;
				}
			}
		};
	};

	addNPCTrader(21, 9);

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

	const alcohol = [
		entities.bowlbottle1, entities.bowlbottle2, entities.bowldrapis1, entities.bowlwhiskey1, entities.bowlvodka1, entities.bowlevergrain1, entities.bowlsparklecola1, entities.bowllemonade2, entities.bowlpink1, entities.bowlsparklecola1, entities.bowllemonade1, entities.bowlmug1,
	].map(e => e.type);

	add(createSign(5.1875, 1.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider3x1interactable));
	add(createSign(8.1875, 1.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider2x1interactable));
	add(createSign(5.1875, 2.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider3x1interactable));
	add(createSign(8.1875, 2.125, '', (_, client) => holdItem(client.pony, sample(alcohol)!), entities.collider2x1interactable));
	//add(entities.collider3x1nofly(0.8125, 0.125)).interact = give(client.pony, sample(alcohol);
	//add(entities.collider2x1nofly(3.8125, 6.125)).interact = giveAlcohol;
	//add(entities.collider3x1nofly(0.8125, 1.125)).interact = giveAlcohol;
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

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
