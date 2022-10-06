import * as fs from 'fs';
import { sample, random, includes } from 'lodash';
import { pathTo } from '../paths';
import { World, goToMap } from '../world';
import { createServerMap, deserializeMap, snapshotTiles, setTile, lockTile, lockTiles } from '../serverMap';
import { TileType, Season, MapType, WallType, Holiday, MessageType, ServerFlags, MapFlags, LeaveReason, EntityFlags, EntityState, Point, TradeType, UpdateFlags, Trade, TradeData, Playable, ItemsOptions, MapFirearmUsage } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import {
	addSpawnPointIndicators, createDirectionSign, pickEntity, checkNotCollecting, pickGift, checkLantern,
	pickCandy, pickCap, createDogBright, createNpc,
} from '../mapUtils';
import {
	electrostation, antennae, farmhouse, caveElevator, cargo, cargoH, house3, house4, house5, house6, tent2blue, tent2brown, tent2green, tent1greenlong, tent1bluelong, tent1brownlong, tent1greenshort, tent1blueshort, tent1brownshort,
} from '../mapBuildings';
import {
	createWhiteFence, createWoodenFenceMaker, createBarberedFence, createStoneWallFenceMaker, createSign, createLadder, createSignWithText, /*createAddLight,*/
	boopLight, /* createBoxOfLanterns,*/ giveBypassTrade, give
} from '../controllerUtils';
import { ServerEntity, IClient, ServerMap, NPC } from '../serverInterfaces';
import { logger } from '../logger';
import { getEntityTypeName, GhostAnimation, CatAnimation, DogDarkAnimation, SignIcon, landmineAnimation, knife } from '../../common/entities';
import { holdItem, getNextToyOrExtra, teleportTo, killPlayer, hasToyUnlocked, unlockToy, toys, getHoldItemType } from '../playerUtils';
import { distance, hasFlag, point, pushUniq, removeItem } from '../../common/utils';
import { updateAccountState } from '../accountUtils';
import { saySystem, sayToAll, sayToClientTest } from '../chat';
import { MINUTE, SECOND, tileHeight } from '../../common/constants';
import { setEntityName, updateEntityOptions, setEntityAnimation, updateEntityState, updateEntityVelocity, pushUpdateEntity, updateEntity } from '../entityUtils';
import { toWorldX } from '../../common/positionUtils';
import { deserializeTiles } from '../../common/compress';
import * as ctrl from '../controllers';
import { isNightTime } from '../../common/timeUtils';
import { getCapsCounterClient, getSoundId, playSoundFromDistance, setCapsCounterClient, spawnGhoul } from '../serverUtils';
import { createSpeechDialogue } from '../dialogues';
import { encryptInfo } from '../characterUtils';
import { WallController } from '../controllers';
import { createTrade, openClientTrade } from '../trade';
import { allTrades, foodItemTrade } from '../tradeItems';
import { setInterval } from 'timers';
import { compressPony, compressPonyString, decompressPony, decompressPonyString } from '../../common/compressPony';
import { SeededMath } from '../seededMath';
import { DEFINED_RANDOM_SEED } from '../../generated/seededRandom';
import { audioFiles } from '../../generated/audioFiles';
import { battleSaddleWeapons, holdWeapons } from '../../common/gunsDefinitions';
import { getItemFromHoldable } from '../../common/inventory';
import { getBattleSaddleInvItem } from '../../common/battleSaddleMap';
import { dropInventoryItem } from '../inventoryServerUtils';
import { createExperimentalAINpc } from '../experiments/npcAI';

const copyMainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'copy3.json'), 'utf8'));
const mainMapTiles = deserializeTiles(copyMainMapData.tiles);

const giveMethod = DEVELOPMENT || BETA ? giveBypassTrade : give;
function createCookieTable(x: number, y: number) {
	return entities.cookieTable(x, y + 0.5) as ServerEntity;
}

//function createCookieTable2(x: number, y: number) {
//	return entities.cookieTable2(x, y + 0.5) as ServerEntity;
//}

// function donateGift(_: any, client: IClient) {
// 	if (client.account.state && client.account.state.gifts) {
// 		let count = 0;
// 		updateAccountState(client.account, state => state.gifts = count = Math.max(0, toInt(state.gifts) - 1));
// 		saySystem(client, `${count} 🎁`);
// 	}

// 	if (isGift(client.pony.options && client.pony.options.hold)) {
// 		unholdItem(client.pony);
// 	}
// }

// function donateCandy(_: any, client: IClient) {
// 	if (client.account.state && client.account.state.mintals) {
// 		let count = 0;
// 		updateAccountState(client.account, state => state.mintals = count = Math.max(0, toInt(state.mintals) - 1));
// 		saySystem(client, `${count} 🍬`);
// 	}
// }

// function donateEgg(_: any, client: IClient) {
// 	if (client.account.state && client.account.state.eggs) {
// 		let count = 0;
// 		updateAccountState(client.account, state => state.eggs = count = Math.max(0, toInt(state.eggs) - 1));
// 		saySystem(client, `${count} 🥚`);
// 	}
// }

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

const a = new SeededMath(DEFINED_RANDOM_SEED);
const b = new SeededMath(DEFINED_RANDOM_SEED);

function addSeasonalObjects(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	const isWinter = season === Season.Winter;
	//const isAutumn = season === Season.Autumn;
	//const isSpring = season === Season.Spring;
	//const isSummer = season === Season.Summer;
	const isHalloween = holiday === Holiday.Halloween;
	const isChristmas = holiday === Holiday.Christmas;
	const isEaster = holiday === Holiday.Easter;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	function addEntities(entities: ServerEntity[]) {
		return entities.map(add);
	}

	function addHolly(x: number, y: number) {
		add(entities.holly(x, y + (1 / tileHeight)));
	}

	function addHollyDecoration(x: number, y: number, a = true, b = true, c = true, d = true) {
		if (isChristmas) {
			a && addHolly(x - 2.8, y);
			b && addHolly(x - 1, y);
			c && addHolly(x + 1, y);
			d && addHolly(x + 2.8, y);
		}
	}

	addHollyDecoration(65.00, 71.00, true, false, true, false);
	addHollyDecoration(64.00, 76.00);
	addHollyDecoration(55.00, 76.50, true, false);

	//stable door

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	//aaaaaaaaaaaaaaaaaaaaaaaaaaaa
	const createLandmine = (x: number, y: number) => {
		const DETONATION_TIME = 2;
		const EXPLOSION_DURATION = 1;
		const PRESENCE_OF_EXPLOSION_ENTITY = 1;
		const PRESENCE_POST_MORTEM = 20;
		const RESPAWN_TIME = 35;

		let activated = false;
		let detonating = false;
		let detonationTime = 0;
		let exploded = false;

		let exploding = false;
		let explodingTime = 0;

		let respawning = false;
		let respawningTime = 0;

		let explosionEntity: ServerEntity | undefined;
		let explosionEntityTime = 0;

		let postMortem: ServerEntity | undefined;
		let postMortemTime = 0;
		const landmine = add(entities.landmineAnimated(x, y));
		const trigger: ServerEntity = entities.triggerManhole(x + 0.15625, y + 0.125);
		let triggerOnMap = false;
		let explosionArea: ServerEntity | undefined;
		const removeLandMineTrigger = () => {
			if (triggerOnMap) {
				remove(trigger);
				trigger.id = 0;
				triggerOnMap = false;
			}
		};
		const createLandMineTriggerZone = () => {
			removeLandMineTrigger();
			exploded = false;
			if (!triggerOnMap) {
				add(trigger);
				triggerOnMap = true;
			}
		};
		const removeExplosionArea = () => {
			if (explosionArea) {
				remove(explosionArea);
				explosionArea.id = 0;
				explosionArea = undefined;
			}
		};
		const addExplosionArea = () => {
			removeExplosionArea();
			explosionArea = add(entities.trigger3x3(x + 0.09375, y - 1.25));
			return explosionArea;
		};

		trigger.trigger = () => {
			if (!activated) {
				activated = true;
				removeLandMineTrigger();
			}
		};
		const explode = () => {
			activated = false;
			detonating = false;
			detonationTime = 0;
			exploding = true;
			explodingTime = EXPLOSION_DURATION;
			exploded = false;

			addExplosionArea().trigger = (_, client) => {
				killPlayer(client, LeaveReason.LandMine, true);
				if (exploded)
					return;
				exploded = true;
				setEntityAnimation(landmine, landmineAnimation.landgone);
				respawning = true;
				respawningTime = RESPAWN_TIME;
				if (!postMortem) {
					postMortem = add(entities.landmineAsh(x - 0.75, y - 0.875));
					postMortemTime = PRESENCE_POST_MORTEM;
				}
				if (!explosionEntity) {
					explosionEntity = add(entities.landmineExplosion(x - 1.09375, y + 1.125));
					explosionEntityTime = PRESENCE_OF_EXPLOSION_ENTITY;
				}
			};
		};
		landmine.serverUpdate = delta => {
			if (activated) {
				if (detonating) {
					if (detonationTime > 0) {
						detonationTime -= delta;
					} else if (detonating && detonationTime < 0) {
						explode();
					}
				} else {
					detonating = true;
					setEntityAnimation(landmine, landmineAnimation.landbeep);
					detonationTime = DETONATION_TIME;
				}
			}
			if (exploding) {
				explodingTime -= delta;
				if (explodingTime < 0) {
					exploding = false;
					explodingTime = 0;
					removeExplosionArea();
					if (!exploded) {
						setEntityAnimation(landmine, landmineAnimation.landexists);
						createLandMineTriggerZone();
					}
				}
			}
			if (respawning) {
				respawningTime -= delta;
				if (respawningTime < 0) {
					respawning = false;
					respawningTime = 0;
					setEntityAnimation(landmine, landmineAnimation.landexists);
					createLandMineTriggerZone();
				}
			}
			if (explosionEntity) {
				explosionEntityTime -= delta;
				if (explosionEntityTime < 0) {
					remove(explosionEntity);
					explosionEntity = undefined;
					explosionEntityTime = 0;
				}
			}
			if (postMortem) {
				postMortemTime -= delta;
				if (postMortemTime < 0) {
					remove(postMortem);
					postMortem = undefined;
					postMortemTime = 0;
				}
			}
		};
		createLandMineTriggerZone();
	};
	createLandmine(40, 36);


const addInteract = (x: number, y: number) => {

	const drink = add(entities.salooninteractible(x, y));
	const bottle1 = add(entities.bottle1(x, y));
	const bottle2 = add(entities.bottle2(x, y));
	const whiskey1 = add(entities.whiskey1(x, y));
	const vodka1 = add(entities.vodka1(x, y));
	const sparklecola1 = add(entities.sparklecola1(x, y));
	remove(bottle1);
	remove(bottle2);
	remove(whiskey1);
	remove(vodka1);
	remove(sparklecola1);

	drink.interact = (_, client) => {
		const hold = getHoldItemType(client.pony);
		if (hold === entities.whiskey1.type) {
			add(bottle1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (hold === entities.bowlbottle1.type) {
			add(bottle1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (hold === entities.bowlbottle2.type) {
			add(bottle2);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (hold === entities.bowlwhiskey1.type) {
			add(whiskey1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		} else if (hold === entities.bowlvodka1.type) {
			add(vodka1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
		}  else if (hold === entities.bowlsparklecola1.type) {
			add(sparklecola1);
			remove(drink);
			holdItem(client.pony, entities.bowlempty.type);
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
	sparklecola1.interact = (_, client) => {
	remove(sparklecola1);
	holdItem(client.pony, entities.sparklecola1.type);
	add(drink);
	};
};
addInteract(95.78125, 69.375);
addInteract(95.78125, 70.625);

add(entities.salooncabinet1 (93.5, 71.5));
add(entities.cabinetglass2 (93.5, 71.5));
add(entities.saloontablesquare(96.28125, 69.125));


function CHEATER(_: any, client: IClient) {
	const newValue = getCapsCounterClient(client) + 250;
	setCapsCounterClient(client, newValue);
	saySystem(client, `${newValue} 🍀`);

}
// function CHEATER2(_: any, client: IClient) {
// 	if (client.account.state) {
// 		let count = 0;
// 		updateAccountState(client.account, state => state.gifts = count = Math.max(0, toInt(state.gifts) + 100));
// 		saySystem(client, `${count} 🎁`);
// 	}
// }
const addCHEATER = (x: number, y: number) => {
	add(createSign(x, y, '+250 caps 🍀', CHEATER, entities.signDonate));
};
// const addCHEATER2 = (x: number, y: number) => {
// 	add(createSign(x, y, '+100 gifts 🎁', CHEATER2, entities.signDonate));
// };
addCHEATER(39.5, 30);
//addCHEATER2(61.5, 24.5);


const createInventoryTrader = (x: number, y: number) => {
	const trader = createTrade(x, y);
	const msg = 'All possible inventory trades, Prices regenerate every minute';
	setInterval(() => {
		trader.updateTrades(allTrades, msg);
	}, MINUTE);
	trader.updateTrades(allTrades, msg);

	const entities = createTradeNpc(x, y,
		'Copper Caps', 'HAd2VAD/AACyfDNCMSW3rGhSOgAE/wT2ASoAQAAZkJuACfgAGAAagAcEAwQCCKAITgBAigJLAAMBhcEIAcA=',
			client => openClientTrade(client, trader.trader));

	entities.forEach(e => add(e));
};

const createToyTrader = (x: number, y: number) => {
	const traderMethods = createTrade(x, y);
	const msg = 'Ya tired of collecting gifts?';
	traderMethods.trader.message = msg;

	const trades: Trade[] = traderMethods.trader.trades = [
		{ type: TradeType.Toy, id: 'hat0', buyPrice: 0, name: 'hat'},
		{ type: TradeType.Toy, id: 'hat1', buyPrice: 0, name: 'hat'},
		{ type: TradeType.Toy, id: 'hat2', buyPrice: 0, name: 'hat'},
		{ type: TradeType.Toy, id: 'hat3', buyPrice: 0, name: 'Hat pink' },

		// snowpony
		{ type: TradeType.Toy, id: 'snow_pony0',  buyPrice: 0, name: 'Snowpony' },
		{ type: TradeType.Toy, id: 'snow_pony1', buyPrice:  0, name: 'Snowpony clothes' }, // clothes
		{ type: TradeType.Toy, id: 'snow_pony3', buyPrice:  0, name: 'Snowpony evil' }, // evil
		// gift
		{ type: TradeType.Toy, id: 'stable_gift0', buyPrice: 0, name: 'Stable gift' },
		{ type: TradeType.Toy, id: 'stable_gift1', buyPrice: 0, name: 'Stable gift' },
		{ type: TradeType.Toy, id: 'stable_gift2', buyPrice: 0, name: 'Stable gift' },
		{ type: TradeType.Toy, id: 'stable_gift3', buyPrice: 0, name: 'Stable gift' },
		{ type: TradeType.Toy, id: 'stable_gift4', buyPrice: 0, name: 'Stable gift' },

		// hanging thing
		{ type: TradeType.Toy, id: 'bell',      buyPrice: 0, name: 'bell' },
		{ type: TradeType.Toy, id: 'mistletoe', buyPrice: 0, name: 'MistelToe' },
		{ type: TradeType.Toy, id: 'cookie',    buyPrice: 0, name: 'Cookie' },
		{ type: TradeType.Toy, id: 'spider',    buyPrice: 0, name: 'Spider' },

		{ type: TradeType.Toy, id: 'teddy0', buyPrice: 0, name: 'Teddy brown' },
		{ type: TradeType.Toy, id: 'teddy1', buyPrice: 0, name: 'Teddy brown angel' },
		{ type: TradeType.Toy, id: 'teddy2', buyPrice: 0, name: 'Teddy black' },
		{ type: TradeType.Toy, id: 'teddy3', buyPrice: 0, name: 'Teddy black angel' },
		{ type: TradeType.Toy, id: 'teddy4', buyPrice: 0, name: 'Teddy brown clothes' },
		{ type: TradeType.Toy, id: 'teddy5', buyPrice: 0, name: 'Teddy black clothes' },
		{ type: TradeType.Toy, id: 'teddy6', buyPrice: 0, name: 'Teddy white santa' },

		{ type: TradeType.Toy, id: 'xmas_tree0', buyPrice: 0, name: 'XmasTree' },
		{ type: TradeType.Toy, id: 'xmas_tree1', buyPrice: 0, name: 'XmasTree' },

		{ type: TradeType.Toy, id: 'deer0', buyPrice: 0, name: 'Deer' },
		{ type: TradeType.Toy, id: 'deer1', buyPrice: 0, name: 'Deer with clothes' },

		{ type: TradeType.Toy, id: 'candy_horns0', buyPrice: 0, name: 'Candy horn' },
		{ type: TradeType.Toy, id: 'candy_horns1', buyPrice: 0, name: 'Candy horns' },
		{ type: TradeType.Toy, id: 'candy_horns2', buyPrice: 0, name: 'Candy horns' },

		{ type: TradeType.Toy, id: 'start', buyPrice: 0, name: 'Star' },

		{ type: TradeType.Toy, id: 'halo', buyPrice: 0, name: 'Halo' },

		{ type: TradeType.Toy, id: 'kepler0', buyPrice: 0, name: 'Stable Kitty' },
		{ type: TradeType.Toy, id: 'kepler1', buyPrice: 0, name: 'Stable Kitty Halloween' },
		{ type: TradeType.Toy, id: 'kepler2', buyPrice: 0, name: 'Stable Kitty xmas' },

		{ type: TradeType.Toy, id: 'cap',      buyPrice: 0, name: 'Cap' },
		{ type: TradeType.Toy, id: 'landmine', buyPrice: 0, name: 'Landmine' },
		{ type: TradeType.Toy, id: 'grenade',  buyPrice: 0, name: 'Grenade' },
		{ type: TradeType.Toy, id: 'raven',    buyPrice: 0, name: 'Raven' },

		{ type: TradeType.Toy, id: 'radroach', buyPrice: 0, name: 'Radroach' },
	];
	if (trades.length !== toys.length) {
		throw new Error('Incorrectly specified toys');
	}

	// auto generate prices
	const priceMultiplayer = 12;
	const basePrice = 2;
	const highestMultiplier = [...toys].sort((a, b) => a.multiplier < b.multiplier ? 1 : -1)[0].multiplier;
	for (let i = 0; i < trades.length; i++) {
		if (toys[i]) {
			const m = highestMultiplier - toys[i].multiplier;
			trades[i].buyPrice = Math.round((m * priceMultiplayer) + basePrice);
		}
	}

	// set types
	for (let i = 0; i < trades.length; i++) {
		if (toys[i]) {
			trades[i].entity = toys[i].type;
		}
	}
	// prefix toys with their id numbers
	for (let i = 0; i < trades.length; i++) {
		if (trades[i].name) {
			trades[i].name = `${i + 1}: ${trades[i].name}`;
		}
	}

	const interactMethod = (client: IClient) => {
		const collectedToys = client.account.state && client.account.state.toys;
		const filteredToys = trades.filter((_, i) => !hasToyUnlocked(toys[i].type, collectedToys));

		if (!filteredToys.length) {
			return saySystem(client, `You have unlocked all the toys!`);
		}

		const tradeData: TradeData = {
			id: traderMethods.trader.id,
			trades: filteredToys,
		};

		tradeData.message = msg;
		client.openTradeInterface(tradeData);
	};

	traderMethods.trader.onTrade = (event) => {
		if (event.sell)
			return;
		const client = event.client;
		const collectedToys = client.account.state && client.account.state.toys;
		const index = trades.indexOf(event.trade) + 1;
		client.openTradeInterface(undefined);
		if (hasToyUnlocked(index, collectedToys)) {
			event.preventDefault();
			saySystem(client, `You already have this toy unlocked`);
			interactMethod(client);
			return;
		} else {
			updateAccountState(client.account, state => {
				state.toys = unlockToy(index, state.toys);
			});
			saySystem(client, `Bought ${event.trade.name || ''}`);
			interactMethod(client);
		}
	};
/////////////// test arena
	const entities = createTradeNpc(x, y,
		'The toy trader', 'IAdNOAb/cwDgtXxCMSW3rGhSOgAE/wR7AJUAIAAMyE3ABPwADAANQAOCAYIBAJwAgRQElgAGAwuCEAOA',
			interactMethod
		);

	entities.forEach(e => add(e));

	if (BETA) {
		const noAi = true;
		createExperimentalAINpc(69, 16.5, 'Ouch', 'IATOjj9VNg2kcjGddDZ/hLUAYAAKSECAENABP/gAHAAOEAHggHBAO4EAAQEQUAQAEA==', map, world, 0, noAi, false);
		createExperimentalAINpc(69, 18.5, 'Auch', 'IATOjj9VNg2kcjGddDZ/hLUAYAAKSECAENABP/gAHAAOEAHggHBAO4EAAQEQUAQAEA==', map, world, 0, noAi, false);
		createExperimentalAINpc(18.5, 23.5, 'Littlepip', 'IAm/xtc9xEicXxw2W36/s04E/wRLS0sreTqUFxd7AJIIIxAm4AJ+AAYABhAA5QBkgGCAQAIQUEVYABBCADZB3d3iId4iHeIh3mZc', map, world, 22, false, true);
		createExperimentalAINpc(18.5, 27.5, 'Littlepip', 'IAm/xtc9xEicXxw2W36/s04E/wRLS0sreTqUFxd7AJIIIxAm4AJ+AAYABhAA5QBkgGCAQAIQUEVYABBCADZB3d3iId4iHeIh3mZc', map, world, 5, false, true);
	}
};

const topWall = 9;
const wallController = new WallController(world, map);
map.controllers.push(wallController);
wallController.isTall = (x, y) => {
	if (x > 3 && y > 18) {
		return false;
	}
	return true;
};
wallController.top = 9;
if (wallController.toggleWall) {
	for (let x = 4; x < 33; x++) {
		wallController.toggleWall(x, 9,  true, WallType.Stable); //top
		wallController.toggleWall(x, 40, true, WallType.Stable); //bottom
	}

	for (let y = topWall; y < 40; y++) {
		if (y !== 15 && y !== 16 && y !== 17 && y !== 18) {
			wallController.toggleWall(33, y, false, WallType.Stable); //entrance
		}
		wallController.toggleWall(4, y,  false, WallType.Stable); //left
	}
}
add(entities.crate1A(11.000, 21.000));
add(entities.crate1A(24.094, 16.750));
add(entities.crate1A(25.938, 28.833));
add(entities.crate1BTall(25.969, 29.292));
add(entities.crate1B(20.406, 32.833));
add(entities.barrel1blue(10.344, 29.375));
add(entities.barrel1red(19.094, 13.833));
add(entities.barrel1yellowTall(19.063, 14.083));
add(entities.bloodwall2(26.469, 9.125));
add(entities.bloodwall3(12.000, 9.208));
add(entities.bloodfloor3(23.188, 21.542));
add(entities.bloodfloor2(7.563, 23.208));
add(entities.bloodfloor1(11.500, 37.083));
add(entities.crateCover4(11.000, 21.000));
add(entities.deadGoo(13.625, 18.417));
add(entities.deadChar2(26.500, 9.583));
add(entities.deadChar1(16.625, 37.458));
add(entities.shells6(20.406, 20.208));
add(entities.shells5(28.250, 30.000));
add(entities.shells2(8.063, 15.458));
add(entities.shells1(27.594, 17.000));
add(entities.shells7(14.969, 28.167));
add(entities.knife(25.438, 9.958));
///////////////


// Highly experimental code
const createCustomTrader = (x: number, y: number) => {
	const withHat = 'IAnO5f8BAL+zmW3WvJHz5aux1v8nOF////8GW6t7AJUAcAAIxAlYAJ+AAYABrhgDRFWYEhrJDAGamaCEgsKYoB4iAAQxQExEzAGSYAA=';
	const withoutHat = 'IAjO5f8BAL+zmW3WvJHz5aux1v8GW6v///97AJUAcAAIxAlYAJ+AAYABrhgDRFWYEhrJDAGamaCEgsACGKAeId4AyPAA';
	const obfuscatedName = '\u0054\u0065\u0072\u006e\u0063\u006f\u0064\u0065';

	let hasHat = true;
	let traderEntity: NPC | undefined;
	const updateTrader = () => {
		pushUpdateEntity({
			entity: traderEntity as ServerEntity, options: (traderEntity as ServerEntity).options,
			flags: UpdateFlags.Info | UpdateFlags.Name | UpdateFlags.Options | UpdateFlags.State,
		});
	};

	const traderMethods = createTrade(x, y);

	const getAndOpenTrade = (client: IClient, inf = false) => {
		traderMethods.trader.message = `What can I give you today ${client.pony.name}`;
		traderMethods.trader.trades = [];
		if (hasHat) {
			traderMethods.trader.trades.push({
				type: TradeType.Custom, buyPrice: 100000, sellPrice: 0, id: 'hat', name: `${obfuscatedName}'s Hat`
			});
		}

		traderMethods.trader.trades.push({
			type: TradeType.Custom, buyPrice: inf ? Number.MAX_SAFE_INTEGER : getCapsCounterClient(client) + 1, sellPrice: 0, id: 'oc', name: `${obfuscatedName}'s OC`
		});
		traderMethods.trader.trades.push({
			type: TradeType.Custom, buyPrice: 1000, sellPrice: 0, id: 'kick', name: `Kick`, entity: knife.type,
		});
		traderMethods.trader.trades.push({
			type: TradeType.Custom, buyPrice: 10000, sellPrice: 0, id: 'floor3', name: `Goto floor 3`
		});

		openClientTrade(client, traderMethods.trader);
	};

	traderMethods.trader.onTrade = (event) => {
		if (event.sell)
			return;

		const client = event.client;
		switch (event.trade.id) {
			case 'oc':
				event.preventDefault();
				if (event.trade.buyPrice === Number.MAX_SAFE_INTEGER) {
					event.client.money.set(0);
					world.kick(event.client, 'Invalid purchase', LeaveReason.Custom, true, 'Please do not try to purchase this item again.');
					return;
				} else {
					saySystem(event.client, 'An error has occurred in your transaction!');
				}
				getAndOpenTrade(event.client, true);
				return;
			case 'floor3':
				client.openTradeInterface(undefined);
				goToMap(world, client, 'stable3', 'stableFloor3');
				return;
			case 'kick':
				client.openTradeInterface(undefined);
				setTimeout(() => {
					world.kick(client, 'trade kick', LeaveReason.Custom, false, 'You paid me to kick you!');
				}, SECOND);
				return;
			case 'hat':
				const info = event.client.pony.info;
				if (!info) {
					event.preventDefault();
					saySystem(event.client, 'Something went wrong');
					return;
				} else {
					const decoded = decompressPonyString(info);
					decoded.headAccessory = {
						type: 19,
						pattern: 2,
						lockFills: [ false, false, false, false, false, false, false, false ],
						fills: [ '27385f', 'ffffff', 'ffffff', 'ffffff', '000000' ],
						lockOutlines: [ true, true, true, true, true, true, true, true ],
						outlines: [ '101f43', 'b3b3b3', 'b3b3b3', 'b3b3b3', '000000', undefined, undefined, undefined ]
					};
					const newInfo = compressPonyString(decoded);
					const ponyInfoNumber = decompressPony(newInfo);
					client.character.info = newInfo;
					client.pony.infoSafe = compressPony(ponyInfoNumber);
					client.pony.encryptedInfoSafe = encryptInfo(client.pony.infoSafe);
					hasHat = false;
					traderEntity!.encryptedInfoSafe = encryptInfo(withoutHat);
					setTimeout(() => {
						hasHat = true;
						traderEntity!.encryptedInfoSafe = encryptInfo(withHat);
						updateTrader();
					}, MINUTE);

					updateTrader();
					pushUpdateEntity({
						entity: client.pony, options: client.pony.options,
						flags: UpdateFlags.Info | UpdateFlags.Name | UpdateFlags.Options | UpdateFlags.State,
					});
					client.myEntity(client.pony.id, client.characterName, client.character.info!, client.characterId, client.pony.crc || 0);
					client.openTradeInterface(undefined);
					client.character.save();
					const msg = 'Here is my hat. Refresh the game if you want to keep it.';
					sayToClientTest(client, traderEntity!, msg, msg, MessageType.Chat, {} as any);
				}
				return;
		}
	};

	const entities = createTradeNpc(x, y, obfuscatedName, withHat, getAndOpenTrade);
	traderEntity = entities[entities.length - 1] as NPC;
	entities.forEach(e => add(e));
};

const createFoodTrader = (x: number, y: number) => {
	const trader = createTrade(x, y);
	const msg = 'Foods';

	trader.updateTrades(foodItemTrade, msg);

	const entities = createTradeNpc(x, y,
		'The food dealer', 'IAjMxz3/AACyi1ZCMSWRkZG3rGhSOgAE/wR7AJUAIAAMxAm4AJ+AAYABqAA4IBggEE8LBEVCcAECKAiNAAMBhXCEAIAA',
			client => openClientTrade(client, trader.trader));

	entities.forEach(e => add(e));
};


const createNpcGunsZ = (x: number, y: number) => {
	createNpc(x, y,
			'Stria', 'IBTPz8//tQB3d4NkZGSXl5d5eXk5LSL0uCZYRznf399OTk6tra1PT09QUFA1cy7Mr290clZ9ZFB4doNpa3R/sJUIcAAJggEAA3oAJ/8AADwAAPrDVCFKb+wGVKX8kMKUpPg5iIdGTgAnBDQBqGEY/4omC2Nd8UAHpIUEvT4IoBJzph+AhiMY/EEA4IUIxlyAHAZhmGc/+AUAClAAoClAUoCgAUoAFA==', add
		);
};
const createNpcGunsE = (x: number, y: number) => {
	createNpc(x, y,
			'Ironshod', 'IBN3aE+Iq1JlU0GjgmJIPDFRQDA9PT2eg2TGsXInPRs3VkElQy8qOiY1Rje4n3gnPihMZ04cOR49XkB7AJUEIAAIwgE1ABPwADAAPIMAMhTEyBgTkGOSGdRBAICmAEowUFLZFADUUVAc+EZTgigHRc5IQQCA', add
		);
};
const createNpcGunsB = (x: number, y: number) => {
	createNpc(x, y,
			'Tenebra', 'IA0+PEgBwFIQRFkZnngiICz/4LA1JBFAKhBeQiFAQEAArhREREQwMDB7IJUIIAEhhAgA24AJ+AAYIBvABKwBtgFCAVQmgBVMAMjAB4oAhCChMNBFGwwQQqvCCwq80AA=', add
		);
};
const createNpcGunsG = (x: number, y: number) => {
	createNpc(x, y,
			'Lintuleijona', 'IBpHPjimTU3/AADnsln44eHkn5+NTEz24eHlvb+vZmmNTVDMqqpkKSnekpK0a2tANS5CNSNmV0MtJiZQRzxAOC0yMCYjHxnr0dHFk5MjICB+gJIAdAgEOaACf/BABMQKBTH+QbBCVL/GQjG9ETAJXP9DCQMOGAhCcIABhYCSMsigCeiElK8sLqVvgAC+A2AxnGM/EEKM9cgAAMCCElaaCElaYA==', add
		);
};
const createNpcGunsQ = (x: number, y: number) => {
	createNpc(x, y,
			'Unknown', 'IAeZ33wLxUAnKinHAIKEMpk5K3AAAAB7EJIIEyErABPwADAANUAOCAYIBAJIAgQhkuhhLrj/jgDgfgAAAcA=', add
		);
};
createNpcGunsZ(51, 8);
createNpcGunsE(53, 8);
createNpcGunsG(55, 8);
createNpcGunsB(57, 8);
createNpcGunsQ(59, 8);

createInventoryTrader(42, 29);
createCustomTrader(45, 29);
createToyTrader(48, 29);
createFoodTrader(51, 29);

// function donateCaps(_: any, client: IClient) {
// 	if (client.account.state && client.account.state.caps) {
// 		let count1 = 0;
// 		let count2 = 0;
// 		updateAccountState(client.account, state => state.caps = count1 = Math.max(0, toInt(state.caps) - 1));
// 		updateAccountState(client.account, state => state.confetti = count2 = toInt(state.confetti) + 1);
// 		saySystem(client, `Bought Confetti Gun for 1 cap\n🍀 Caps left: ${count1} | 🎉 Total: ${count2}`);
// 		holdItem(client.pony, entities.confettiGun.type);
// 	} else {
// 		saySystem(client, `I dont have enough caps for this...`);
// 	}
// }


	const addNPCRobot = (x: number, y: number) => {
		const entity = add(entities.npcRobot(x, y));
		add(entities.npcRobotVisor(x, y));
		add(entities.npcRobotGreen(x, y));
		add(entities.npcRobotRed(x, y));
		add(entities.npcShadow(x, y));
		let delay = 5;
		let boopDelay = 5;

		entity.boopX = -0.3;
		entity.boop = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(entity, 'Just what do you think you are doing, Dave?', 'dave', MessageType.Supporter1, {}), 500);
				boopDelay = random(5, 10, true);
			}
		};

		entity.serverUpdate = delta => {
			delay -= delta;
			boopDelay -= delta;

			if (delay < 0) {
				const rand = Math.random();

				if (rand < 0.1) {
					sayToAll(entity, 'Move along, please.', 'HELLO', MessageType.System, {});
					delay = random(2, 4, true);
				} else if (rand < 0.2) {
					sayToAll(entity, 'Protect and serve.', 'GREETING', MessageType.System, {});
					delay = random(2, 4, true);
				} else {
					delay = random(1, 3, true);
				}
			}
		};
	};
	addNPCRobot(52, 30);

	add(createSign(146, 143, 'Teleport back', (_, client) => teleportTo(client, 45, 19)));
	add(createSign(41, 22, 'Test area #1', (_, client) => teleportTo(client, 25, 65)));
	add(createSign(42, 22, 'Test area #2', (_, client) => teleportTo(client, 30, 124)));
	add(createSign(51, 38, 'Seeded random test', (_, client) => {
		const randomOne = a.randomInteger(10, 200) ;
		const randomTwo = b.randomInteger(10, 200) ;
		const workingMessage = randomOne === randomTwo ? ': seeded randomizer is working!' : ': seeded randomizer is NOT working!';
		saySystem(client, `Seeded random ${DEFINED_RANDOM_SEED} ? ${randomOne} === ${randomTwo} ${workingMessage}`);
	}));

	add(entities.flare1 (41, 22.25));

	add(createSign(48.5, 20, 'Jail', (_, client) => goToMap(world, client, 'jail')));

	add(createSignWithText(62.5, 24.5, 'Main map', `Main map`, entities.sewerSign));
	add(entities.testlandsTeleporter(61, 22));
	add(entities.trigger2x2(62, 23)).trigger = (_, client) => goToMap(world, client, '', 'test');


	add(entities.chemlightBlue(53.75, 21));
	add(entities.chemlightBlue(58.75, 26));
	add(entities.chemlightGreen(53.75, 26));
	add(entities.chemlightGreen(58.75, 21));

	farmhouse(53, 66, add);
	electrostation(76, 15, add);
	add(entities.electrostationLine(76.25, 9));
	add(entities.electrostationLine(83, 9));
	add(entities.electrostationLine(83, 13));
	add(entities.electrostationLine(83, 17));
	add(entities.electrostationBox(81.90625, 19.625));
	add(entities.electrostationBox(84.15625, 19.625));
	add(entities.electrostationWire(83, 13));
	add(entities.electrostationWire(76.25, 9));
	add(entities.electrostationStick(82.125, 17));
	add(entities.electrostationStick(81.25, 17));
	add(entities.electrostationStick(83.875, 17));
	add(entities.electrostationStick(84.75, 9));
	add(entities.electrostationStick(83, 9));
	add(entities.electrostationStick(82.125, 9));

	add(entities.collider3x3nofly(49.5, 60.5));
	add(entities.collider3x3nofly(52.5, 60.5));
	add(entities.collider3x3nofly(49.5, 63.375));
	add(entities.collider3x3nofly(52.5, 63.375));
	add(entities.collider1x3nofly(55.5, 60.5));
	add(entities.collider1x3nofly(55.5, 63.375));


	add(createSignWithText(51, 20, 'Torch (unlit)', '', entities.sign)).interact = giveMethod(entities.torchHeldUnlit.type);
	add(createSignWithText(52, 20, 'Torch (lit)', '', entities.sign)).interact = giveMethod(entities.torchHeldLit.type);


	const tower = (x: number, y: number) => {
	add(entities.tower (x, y));
	add(entities.tower2roof (x - 0.02, y - 3.44));
	add(entities.tower3floor (x - 0.08, y - 6.03));
	add(entities.tower4overlay (x + 0.16, y - 3.45));
	add(entities.collider3x1nofly (x - 1.9375, y - 6.5));
	add(entities.collider1x3nofly (x - 1.9375, y - 6.5));
	add(entities.collider1x3nofly (x + 1.0625, y - 6.5));
	add(entities.collider1x3nofly (x - 1.5625, y - 6.5));
	add(entities.collider1x3nofly (x + 0.6875, y - 6.5));
	add(entities.collider4x4nofly (x - 1.9375, y - 3.75));
	};
	add(entities.towerladder (93.78125, 54.625));
	//add(createLadder(65.15625, 35.5, '', (_, client) => goToMap(world, client, 'copyMainMap', 'tower1up')));
	//add(createLadder(65.15625, 31.75, '', (_, client) => goToMap(world, client, 'copyMainMap', 'tower1down')));
	add(createLadder(111, 111, 'waaaaaaaaaaa', (_, client) => goToMap(world, client, 'copyMainMap', 'tower1down')));

	map.spawns.set('tower1up', rect(65.625, 30.625, 1, 1));
	map.spawns.set('tower1down', rect(65.625, 36.5, 1, 1));
	tower(94.5, 54.5);

	const wew = 94.78125;
	const waw = 0.28125;
	add(entities.metalsheetA(94.75, 56.0625));
	add(entities.metalsheet1(wew, 54.875));
	add(entities.metalsheet1(wew + waw, 54.875));
	add(entities.metalsheet1(wew + waw * 2, 54.875));
	add(entities.metalsheet1(wew + waw * 3, 54.875));
	add(entities.metalsheet1(wew + waw * 4, 54.875));
	add(entities.metalsheet1(wew + waw * 5, 54.875));
	add(entities.metalsheetB(wew + waw * 6, 54.875));
	add(entities.collider1x1nofly(67.4375, 54));


	add(entities.ladderInteractible(93.78125, 54)).trigger = (_, client) => teleportTo(client, 93.515625, 55.5);
	add(entities.ladderInteractible(93.78125, 50.67)).trigger = (_, client) => teleportTo(client, 94.59375, 49.5);


	tent1greenlong(99, 55, add);
	tent1bluelong(104, 55, add);
	tent1brownlong(109, 55, add);
	tent1greenshort(99, 61, add);
	tent1blueshort(104, 61, add);
	tent1brownshort(109, 61, add);

	tent2green(99, 68, add);
	tent2blue(104, 68, add);
	tent2brown(109, 68, add);

	add(entities.woodenfencediagonal1 (46, 13));
	add(entities.woodenfencediagonal2 (48, 13));

	add(entities.mrebox (93, 58)).interact = giveMethod(entities.mre1.type);


	add(entities.mrebox (94.5, 58)).interact = giveMethod(entities.mre1.type);
	add(entities.mreboxTall (94.5, 58)).interact = giveMethod(entities.mre1.type);

	add(entities.mrebox (96, 58)).interact = giveMethod(entities.mre1.type);
	add(entities.mreboxTall (96, 58)).interact = giveMethod(entities.mre1.type);
	add(entities.mreboxTall2 (96, 58)).interact = giveMethod(entities.mre1.type);

	add(entities.ammobox1556white (96.125, 61));
	add(entities.ammobox1556whiteTall2 (96.125, 61));
	add(entities.ammobox1greenTall2 (96.125, 61));
	add(entities.ammobox1greenTall (96.125, 61));
	add(entities.ammobox1green (93.25, 61));
	add(entities.ammobox1brown (94.6875, 61));
	add(entities.ammobox1green (96.125, 61));

	add(entities.barrelburied2 (96.125, 67));

	if (DEVELOPMENT) {

		//add(entities.winebarrel1(57.5, 120));
		//add(entities.winebarrel2(60, 120));

		const boxOfTests = add(entities.boxTests(66, 125));
		setEntityName(boxOfTests, 'Box of misc!');

		add(entities.particlesRadiation2(64, 133));

		add(entities.bed2Left(100, 70));
		add(entities.bed2Right(100, 72));
		add(entities.bed2Up(102, 70));
		add(entities.bed2Down(103.75, 70));
		add(entities.bed3Left(83, 47));
		add(entities.bed3Right(89, 47));
		add(entities.bed3Up(85, 47));

		add(entities.tenttop(90, 27));
		add(entities.tentbottom(87.8125, 24.917));

		//add(createSignWithText(70.5, 70.5, 'text', '      Line1\nLine2', entities.sign));

		add(entities.testobject1(73, 33));
		add(entities.testobject2(75, 33));
		add(entities.testobject3(77, 33));
		add(entities.testobject4(79, 33));
		add(entities.testobject5(81, 33));
		add(entities.testobject6(83, 33));

		add(entities.posterholder(93.5, 65));
		add(entities.posterholderwork(95.5, 65));

	}

	function addSnowpony(x: number, y: number, type: number) {
		const snowpony = entities.snowponies[type - 1];
		const entity = add(snowpony(x, y + 0.5));
		lockTile(map, entity.x - 0.5, entity.y);
		lockTile(map, entity.x + 0.5, entity.y);
	}

	function addSnowPile(entity: ServerEntity) {
		add(entity);
		lockTile(map, entity.x - 0.5, entity.y);
		lockTile(map, entity.x + 0.5, entity.y);

		if (
			entity.type === entities.snowPileSmall.type ||
			entity.type === entities.snowPileMedium.type ||
			entity.type === entities.snowPileBig.type
		) {
			lockTile(map, entity.x - 0.5, entity.y - 1);
			lockTile(map, entity.x + 0.5, entity.y - 1);
		}

		if (
			entity.type === entities.snowPileMedium.type ||
			entity.type === entities.snowPileBig.type
		) {
			lockTile(map, entity.x - 1, entity.y);
			lockTile(map, entity.x - 0.5, entity.y + 1);
			lockTile(map, entity.x + 0.5, entity.y + 1);
		}

		if (entity.type === entities.snowPileBig.type) {
			lockTile(map, entity.x + 1, entity.y);
			lockTile(map, entity.x - 1.5, entity.y);
			lockTile(map, entity.x - 1, entity.y + 1);
			lockTile(map, entity.x + 1, entity.y + 1);
		}
	}


	if (isWinter) {
		addSnowpony(37.75, 123.75, 2);

		addSnowPile(entities.snowPileBig(67.06, 78.46));
	}

	function addXmasTree(x: number, y: number) {
		x -= 33;
		y -= 24;
		addEntities(entities.pine(x + 33, y + 24, 1));
		add(entities.xmasLights(x + 33, y + 24));
		add(entities.xmasLight(x + 33.22, y + 24.88));
		add(entities.xmasLight(x + 33.59, y + 24.04));
		add(entities.xmasLight(x + 32.28, y + 24.08));
		add(entities.xmasLight(x + 31.84, y + 24.42));
		add(entities.xmasLight(x + 30.97, y + 24.00));
		add(entities.xmasLight(x + 32.31, y + 22.63));
		add(entities.xmasLight(x + 31.63, y + 21.75));
		add(entities.xmasLight(x + 32.75, y + 20.92));
		add(entities.xmasLight(x + 32.19, y + 19.50));
		add(entities.xmasLight(x + 32.75, y + 18.17));
		add(entities.xmasLight(x + 33.38, y + 18.42));
		add(entities.xmasLight(x + 33.38, y + 19.79));
		add(entities.xmasLight(x + 33.94, y + 20.42));
		add(entities.xmasLight(x + 33.63, y + 22.33));
		add(entities.xmasLight(x + 34.00, y + 22.46));
		add(entities.xmasLight(x + 34.38, y + 21.83));
		add(entities.xmasLight(x + 35.00, y + 23.63));
		add(entities.xmasLight(x + 34.56, y + 24.17));
	}

	function addGraveWithGhost(x: number, y: number, tombType: number) {
		const tombs = [entities.tombstone1, entities.tombstone2];
		const tomb = add(tombs[tombType](x, y));
		const createGhost = tombType === 0 ? entities.ghost1 : entities.ghost2;
		const createGhostHooves = tombType === 0 ? entities.ghostHooves1 : entities.ghostHooves2;
		const ghost = add(createGhost(x + toWorldX(1), y));
		const hooves = add(createGhostHooves(x + toWorldX(1), y));
		return { tomb, ghost, hooves };
	}

	const addGhost = (x: number, y: number, tombType: number, anims?: number[]) => {
		const { ghost, hooves, tomb } = addGraveWithGhost(x, y, tombType);
		const randomDelay = () => random(1 * 60, 5 * 60, true);
		let delay = randomDelay();
		let resetDelay = 0;
		let reset = true;

		ghost.serverUpdate = delta => {
			delay -= delta;
			resetDelay -= delta;

			if (delay < 0) {
				const flip = Math.random() > 0.5;
				const anim = sample(anims || (tomb.type === entities.tombstone1.type ? [1, 3] : [1, 2, 3]))!;
				setEntityAnimation(ghost, anim, flip);
				setEntityAnimation(hooves, anim, flip);
				delay = randomDelay();
				reset = false;
				resetDelay = 5;
			} else if (!reset && resetDelay < 0) {
				setEntityAnimation(ghost, GhostAnimation.None);
				setEntityAnimation(hooves, GhostAnimation.None);
				reset = true;
			}
		};
	};

	const createEyes = (x: number, y: number) => {
		const entity = add(entities.eyes(x, y));
		let delay = 5;
		let open = true;

		entity.serverUpdate = delta => {
			delay -= delta;

			if (delay < 0) {
				if (open) {
					setEntityAnimation(entity, 1);
					delay = 0.2;
					open = false;
				} else {
					setEntityAnimation(entity, 0);
					delay = random(5, 10, true);
					open = true;
				}
			}
		};
	};

	const addJacko = (x: number, y: number) => {
		add(entities.jacko(x, y)).boop = boopLight;
	};

	const addJackoLanternSpot = (x: number, y: number) => {
		const giveLantern = giveMethod(entities.jackoLanternOn.type, 'Now go collect some Mint-Als!');

		add(createSign(x, y, 'Jack-o-Lanterns', giveLantern, entities.signQuest));

		addJacko(x + 0.5, y - 0.3);
		addJacko(x - 0.3, y + 0.3);

		add(entities.jackoLanternOff(x + 0.2, 17.7 + y - 18.5));
		add(entities.jackoLanternOff(x + 0.7, 17.8 + y - 18.5));
		add(entities.jackoLanternOff(x + 0.3, y + 0.2));
		add(entities.jackoLanternOff(x + 0.7, y + 0.5));
		add(entities.jackoLanternOn(x, 19.2 + y - 18.5));
		add(entities.jackoLanternOn(x + 0.5, 19.4 + y - 18.5));
		add(entities.jackoLanternOn(x - 0.9, 19.2 + y - 18.5));
	};
	add(createSign(65, 58, 'Rose sign', giveMethod(entities.rose.type, `Here's your rose!`), entities.sign));
	add(createSign(65, 60, 'Toy Stash', (_, client) => updateEntityOptions(client.pony, getNextToyOrExtra(client)), entities.sign));
	if (isHalloween) {
		//const donateX = 64, donateY = 79;
		//add(createSign(donateX, donateY, 'Donate Mint-Als', donateCandy, entities.signDonate));
		//add(entities.box(donateX + 0.1, donateY + 1.2)).interact = donateCandy;

		add(entities.jackoOn(132.69, 108.79));

		addGhost(149.84, 100.58, 1);

		createEyes(137.22, 112.27);
		addJackoLanternSpot(165.00, 95.00);

		add(entities.deadHanged1(42, 14));
		add(entities.deadHangedBlood(42, 14));
		add(entities.utilitypole(42, 14));
		add(entities.deadHangedShadow(42, 13.5));
		//add(createSignWithText(42.34375, 10.25, 'Hanged pony', `Word "RAIDER" is written on the chest of the pony, \npossibly with their own blood."`, entities.stake1));

		add(entities.deadSpritebot1(57, 9));
		add(entities.deadSpritebot2(57, 8.792));

		add(entities.satana1(46.59375, 9.5));
		add(entities.satana2(50.34375, 9.125));
		add(entities.satana3(49, 13));
		add(entities.satana4(51.6875, 12.625));
		add(entities.satana5(46.1875, 11));
		add(entities.satana6(48.5, 14.625));
		add(entities.satana7(44.75, 13.75));
		add(entities.cruxi1(49.28125, 13));

		add(entities.halloweenGhoul(58, 14.125));
		add(entities.halloweenGhoulFlipped(58, 14.125));

		add(entities.halloweenWindow(60, 7));
		add(entities.window8broken(60, 7));

		add(entities.halloweenSan(55, 7));
		add(entities.halloweenTrick(53, 7));
		add(entities.skull1left(53, 7));

		add(entities.deadChar1(47, 7));
		add(entities.deadChar2(50, 7));
	}

	if (isChristmas) {

		//const donateX = 64, donateY = 79;
		//add(createSign(donateX, donateY, 'Donate gifts', donateGift, entities.signDonate));

		const xmasTreeY = 49.5, xmasTreeX = 40.25;
		addXmasTree(33 + xmasTreeX, 24 + xmasTreeY);
		add(entities.giftPilePine(33 + xmasTreeX, 24.5 + xmasTreeY));
		add(createCookieTable(32.7 + xmasTreeX, 26.5 + xmasTreeY));
	}

	if (isEaster) {
		const giveBasket = giveMethod(entities.basket.type);

		// spot 1
		add(entities.basketBin(73.00, 74.00)).interact = giveBasket;
		add(entities.eggBasket2(73.53, 74.88));
		add(entities.eggBasket3(74.41, 73.92));
		add(entities.eggBasket4(74.16, 74.17));
		add(createSign(74.00, 73.80, 'Egg baskets', giveBasket, entities.signQuest));

		// spot 2
		add(entities.basketBin(33 + 70, 34 + 53)).interact = giveBasket;
		add(entities.eggBasket2(33.53 + 70, 34.88 + 53));
		add(entities.eggBasket3(34.41 + 70, 33.92 + 53));
		add(entities.eggBasket4(34.16 + 70, 34.17 + 53));
		add(createSign(34 + 70, 33.8 + 53, 'Egg baskets', giveBasket, entities.signQuest));

		// donation spot
		//add(createSign(62.00, 78.00, 'Donate eggs', donateEgg, entities.signDonate));
		//add(entities.barrel(62.15, 78.87)).interact = donateEgg;
	}
}

function updateCopyMainMapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	const isWinter = season === Season.Winter;

	for (let y = 0, i = 0; y < map.height; y++) {
		for (let x = 0; x < map.width; x++ , i++) {
			const tile = mainMapTiles[i];

			if (isWinter) {
				if (x > 18 && (tile === TileType.Water || tile === TileType.WalkableWater || tile === TileType.Boat)) {
					setTile(map, x, y, tile === TileType.Water ? TileType.Ice : TileType.WalkableIce);
				} else {
					setTile(map, x, y, tile);
				}
			} else {
				if (tile === TileType.Ice || tile === TileType.SnowOnIce) {
					setTile(map, x, y, TileType.Water);
				} else if (tile === TileType.WalkableIce) {
					setTile(map, x, y, TileType.WalkableWater);
				} else {
					setTile(map, x, y, tile);
				}
			}
		}
	}

	snapshotTiles(map);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createCopyMainMap(world: World): ServerMap {
	const mapSize = 25;
	const map = createServerMap('secondmap', MapType.None, mapSize, 20, TileType.Grass);

	map.flags |= MapFlags.EdibleGrass;
	map.firearmUsage = MapFirearmUsage.Allowed;

	// spawns

	map.spawnArea = rect(55, 22, 3, 3);

	map.spawns.set('harbor', rect(5.2, 72.2, 3.4, 2.6));

	map.spawns.set('lake', rect(134, 68, 2, 1));
	map.spawns.set('bridge', rect(107, 37, 2, 2));
	map.spawns.set('forest', rect(105, 91, 3, 3));
	map.spawns.set('graveyard', rect(146, 101, 3, 3));
	map.spawns.set('pumpkins', rect(71, 125, 3, 3));

	map.spawns.set('center', rect(74, 74, 2, 2));
	map.spawns.set('topleft', rect(35, 10, 3, 3));
	map.spawns.set('topright', rect(131, 17, 3, 3));
	map.spawns.set('bottomleft', rect(17, 149, 3, 3));
	map.spawns.set('bottomright', rect(154, 140, 3, 3));

	map.spawns.set('arena', rect(17, 22, 3, 3));

	// tiles

	deserializeMap(map, copyMainMapData);

	if (!DEVELOPMENT) {
		snapshotTiles(map);
	}

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	const giveLantern = giveMethod(entities.lanternOn.type);

	const isWinter = world.season === Season.Winter;
	const isHalloween = world.holiday === Holiday.Halloween;

	const addWoodenFence = createWoodenFenceMaker(world, map);
	const addStoneWall = createStoneWallFenceMaker(world, map);
	const addWire = createBarberedFence(world, map);
	const addWhiteFence = createWhiteFence(world, map);

	addWire(25.5, 77, 5);
	addWire(25.5, 77, 2, false, true);
	addWhiteFence(27, 78, 4);
	addWhiteFence(27, 78, 4, false, true);

	function add(entity: ServerEntity) {
		if (entity.x < 0 || entity.x > map.width || entity.y < 0 || entity.y > map.height) {
			if (DEVELOPMENT) {
				logger.warn(`skipped entity (${getEntityTypeName(entity.type)}) outside map (${entity.x} ${entity.y})`);
			}

			return { x: entity.x, y: entity.y } as ServerEntity;
		}

		return world.addEntity(entity, map);
	}

	function addEntities(entities: ServerEntity[]) {
		return entities.map(add);
	}

	function addTree(x: number, y: number, variant: number, web = false, spider = false) {
		addEntities(entities.tree(x, y, variant, web, spider && !isWinter));
	}

	const plank = () => sample(entities.planks)!;
	const shortPlank = () => sample(entities.planksShort)!;


	/*function fence1a(x: number, y: number) {
		add(entities.woodenfence1(x, y));
		add(entities.woodenfencegap(x + 0.21875, y));
		add(entities.woodenfence2(x + 0.25, y));
		add(entities.woodenfencegap(x + 0.46875, y));
		add(entities.woodenfence3(x + 0.5, y));
		add(entities.woodenfencegap(x + 0.71875, y));
		add(entities.woodenfencebroken1(x + 0.75, y));
		add(entities.woodenfencegap(x + 0.96875, y));
		add(entities.woodenfence4(x + 1, y));
	}

	fence1a(56.9375, 64.625);*/


		const ch1 = 20;
		const ch2 = 83;
		const ch3 = 7;
		add(entities.chemlightBlue(ch1, ch2 + ch3, ));
		add(entities.chemlightBlue(ch1, ch2 + ch3 * 2));
		add(entities.chemlightBlue(ch1, ch2 + ch3 * 3));
		add(entities.chemlightBlue(ch1, ch2 + ch3 * 4));


	//add(createBoxOfLanterns(79.84, 29.00));

	add(entities.tree5Stump(78.53, 30.04));

const wewew1 = 56;
const wewew2 = 7;
	add(entities.barrel(64 + wewew1, 41 + wewew2));
	add(entities.barrelTall(64 + wewew1, 41 + wewew2));
	add(entities.barrel1blue(65.25 + wewew1, 41 + wewew2));
	add(entities.barrel1khakiTall(65.25 + wewew1, 41 + wewew2));
	add(entities.barrelburied1(66.5 + wewew1, 41 + wewew2));
	add(entities.barrelburied2(67.75 + wewew1, 41 + wewew2));

	//add(entities.aaaaaaaaaaa(, 46));

	add(entities.trashbin2a(113, 76));
	add(entities.trashbin2b(115, 76));
	add(entities.ammobox2(99, 76));
	add(entities.ammobox3(101, 76));
	add(entities.trashcontainer1(104, 76));
	add(entities.safe1(107, 76));
	add(entities.safe2	(110, 76));

//	add(entities.mm2base2(66, 54));
//	add(entities.mm2homefront(66.59375, 54.4583333333333));
//	add(entities.mm2window(70.40625, 54));
//	add(entities.mm2broke2(69.90625, 54));
//	add(entities.mm2broke3(71.875, 54));


	// bridge
	add(plank()(110.7, 36.60));
	add(shortPlank()(112.56, 36.60));
	add(shortPlank()(110.18, 37.08));
	add(plank()(112.06, 37.08));
	add(plank()(110.71, 37.58));
	add(shortPlank()(112.59, 37.58));
	add(shortPlank()(110.21, 38.08));
	add(plank()(112.09, 38.08));
	add(plank()(110.63, 38.58));
	add(shortPlank()(112.50, 38.58));
	add(entities.plankShadow(111.46, 38.50));
	add(entities.pierLeg(111.46, 38.50));

	add(entities.collider3x1(110, 36));
	add(entities.collider3x1(110, 39));

	// pier
	add(createSignWithText(25.90625, 83.5, 'Party Island',
		`Hop on the boat to travel to an island, that is unique to your party`));


	add(createSignWithText(70.5, 70.5, 'Ashes Town', '      Ashes Town\n[under construction]', entities.sign));


	//addEntities(entities.pine3(72.78, 64.13, 0));

	const addCat = (x: number, y: number) => {
		const entity = add(entities.cat(x, y));
		let delay = 5;
		let boopDelay = 5;
		let hideDelay = 5;
		let hidden = false;

		entity.boopY = -0.1;
		entity.boop = () => {
			if (!hidden && boopDelay < 0) {
				setTimeout(() => sayToAll(entity, '😠', '😠', MessageType.Thinking, {}), 500);
				boopDelay = random(5, 10, true);
			}
		};

		entity.serverUpdate = delta => {
			delay -= delta;
			boopDelay -= delta;
			hideDelay -= delta;

			if (hideDelay < 0 && delay < 0) {
				if (hidden) {
					hidden = false;
					setEntityAnimation(entity, CatAnimation.Enter);
					hideDelay = random(30, 60, true);
					delay = random(2, 4, true);
				} else {
					hidden = true;
					setEntityAnimation(entity, CatAnimation.Exit);
					hideDelay = random(15, 30, true);
				}
			} else if (!hidden && delay < 0) {
				const rand = Math.random();

				if (rand < 0.1) {
					sayToAll(entity, 'meow', 'meow', MessageType.System, {});
					delay = random(2, 4, true);
				} else if (rand < 0.5) {
					setEntityAnimation(entity, CatAnimation.Wag);
					delay = random(2, 4, true);
				} else {
					setEntityAnimation(entity, CatAnimation.Blink);
					delay = random(2, 4, true);
				}
			}
		};
	};

	addEntities(entities.tree4(71.50, 147.00, 0));
	addEntities(entities.tree5(70.00, 146.00, 1));
	add(entities.trees2[2](68.50, 148.00));

	// trees - bottom right
	addTree(83.00, 87.00, 1);

	// trees - 80x80
	addTree(102.71, 82.41, 0);
	addTree(107.28, 114.20, 2, isHalloween);

	// top right
	addTree(147.56, 95.00, 1 + 8);

	addEntities(entities.pine(141.13, 45.67, 0));
	addEntities(entities.pine(138.31, 52.33, 0));
	addEntities(entities.pine(148.25, 49.00, 0));
	addEntities(entities.pine3(136.06, 53.88, 0));
	add(entities.treeStump1(156.56, 61.29));
	add(entities.treeStump2(155.44, 60.38));
	add(entities.treeStump1(157.41, 56.67));


	// graveyard
	addStoneWall(142, 98, 2, false, true); // left (1)
	addStoneWall(142, 104, 2, false, false, true); // left (2)
	addStoneWall(142, 98, 5); // top
	addStoneWall(152, 98, 5, false, true, true); // right
	addStoneWall(142, 108, 5); // bottom

	add(entities.lanternOnWall(148.00, 98.20));
	add(entities.lanternOnWall(144.00, 108.20));
	add(entities.lanternOnWall(152.00, 108.20));
	addCat(149, 108.19);

	// forest path
	add(entities.boxLanterns(52.50, 133.96)).interact = giveLantern;

	// bottom left

	addEntities(entities.pine3(105.75, 124.75, 0));

	// bottom center
	addStoneWall(103, 146.5, 3);

	// bottom right
	addWoodenFence(143, 144.5, 2);

	addCat(67.06, 71);

	// lights

	//const addJacko = createAddLight(world, map, entities.jacko);
	//const addTorch = createAddLight(world, map, entities.torch);

	// jack-o-lanterns
	// top left
	//addJacko(45, 48);
	//add(entities.treeStump1(70, 62.5));

//	if (world.featureFlags.test) {
//		add(createSign(14.5, 70, 'Public Island', (_, client) => goToMap(world, client, 'public-island'), entities.signDebug));
//		add(createSignWithText(60.7, 60.2, 'Pickable items', `Click on the item to carry it around`, entities.signDebug));
//		//add(entities.flower3Pickable(60, 60)).interact = (_, { pony }) => holdItem(pony, entities.flowerPick.type);
//		add(entities.apple(61, 61)).interact = (_, { pony }) => holdItem(pony, entities.apple.type);
//		add(entities.appleGreen2(61.3, 61.4)).interact = (_, { pony }) => holdItem(pony, entities.appleGreen2.type);
//		add(entities.orange(60.3, 61.2)).interact = (_, { pony }) => holdItem(pony, entities.orange.type);
//		add(entities.grapesPurple[0](60.67, 61.63)).interact = (_, { pony }) => holdItem(pony, entities.grapesPurple[0].type);
//	}

	if (BETA) {
		const objects = [
			entities.fence1, entities.box, entities.boxLanterns, entities.gift3, entities.pumpkin, entities.sign,
			entities.rope,
		].map(e => e.type);

		add(createSign(63, 58, 'Jack-o-Lanterns', giveMethod(entities.jackoLanternOn.type, 'Have a lantern'), entities.signDebug));
		add(createSign(63, 60, 'Pickable objects', (_, client) => holdItem(client.pony, sample(objects)!), entities.signDebug));
	}

	// new added on Halloween
	addEntities(entities.tree4(155.18, 100.04, 1));
	addEntities(entities.tree4(144.97, 96.25, 0));
	addEntities(entities.tree(153.60, 99.54, 2));
	addEntities(entities.pine(157.50, 96.79, 0));
	add(entities.treeStump1(158.03, 110.12));
	add(entities.treeStump1(158.75, 112.91));
	add(entities.treeStump2(157.00, 111.50));

	add(entities.benchBackH(128.85, 153.96));
	add(entities.benchBackH2(137.16, 153.96));

	addEntities(createDogBright([
		point(21, 55),
		point(23, 55),
		point(23, 57),
		point(21, 55),
	]));

	const addDogDark = (x: number, y: number) => {
		const entity = add(entities.dogDark(x, y));
			setEntityName(entity, 'bark');

		let delayBark = 4;
		let headDelay = 4;
		let boopDelay = 4;

		entity.boopY = -0.125;
		entity.boopX = -0.125;
		entity.boop = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(entity, '😵', 'oco', MessageType.Thinking, {}), 0);
				setEntityAnimation(entity, DogDarkAnimation.dog2Pat);
				boopDelay = 9;
				delayBark = 7;
			}
		};

		entity.serverUpdate = delta => {
			delayBark -= delta;
			boopDelay -= delta;
			headDelay -= delta;

			if (delayBark < 0) {
				const rand = Math.random();
				if (rand < 0.5) {
					sayToAll(entity, 'Bark!', 'bark1', MessageType.Thinking, {});
					setEntityAnimation(entity, DogDarkAnimation.dog2Idle);
					delayBark = random(12, 16, true);
				}
			}

			if (headDelay < 0) {
				setEntityAnimation(entity, DogDarkAnimation.dog2Head);
				headDelay = random(12, 20, true);
			}
		};
	};
	addDogDark(27, 55);

	const lamppostLeft = (x: number, y: number) => {
	add(entities.lamppostPole(x, y));
	add(entities.lamppostLeft(x - 1.34375, y));
	add(entities.lamppostLeftShadow(x - 1.34375, y));
	};
	const lamppostRight = (x: number, y: number) => {
	add(entities.lamppostPole(x, y));
	add(entities.lamppostRight(x - 0.25, y));
	add(entities.lamppostRightShadow(x + 0.375, y));
	};
	lamppostLeft(26, 60);
	lamppostRight(30, 60);

	//housing
	/*add(entities.mmWallMiddle1(126.09375, 152.95833333333334));
	add(entities.mmWallMiddle1(120.875, 153));
	add(entities.mmWallMiddle1(124.71875, 153.08333333333334));
	add(entities.mmWallMiddle1(123.125, 152.95833333333334));
	add(entities.mmWallMiddle1(112.09375, 162.79166666666666));
	add(entities.mmWallMiddle1(114.65625, 162.70833333333334));
	add(entities.mmWallMiddle1(125.46875, 162.79166666666666));
	add(entities.mmWallMiddle1(123.46875, 162.5));
	add(entities.mmWallMiddle1(122, 162.66666666666666));
	add(entities.mmWallMiddle1(102.1875, 170.79166666666666));
	add(entities.mmWallMiddle1(100.21875, 170.54166666666666));
	add(entities.mmWallMiddle1(104.09375, 171));
	add(entities.mmWallMiddle1(113.90625, 171.54166666666666));
	add(entities.mmWallMiddle1(119.375, 171.75));
	add(entities.mmWallMiddle1(112.5, 171.54166666666666));
	add(entities.mmWallMiddle1(125, 171.75));
	add(entities.mmWallMiddle1(123.59375, 171.75));
	add(entities.mmWallMiddle1(122.1875, 171.75));
	add(entities.mmWallMiddle1(120.78125, 171.75));
	add(entities.bloodwall2(107.375, 167.79166666666666));
	add(entities.mmWallLeft(111.125, 171.54166666666666));
	add(entities.mmRoofLeft(109.9375, 172.08333333333334));
	add(entities.mmRoofLeft(117.875, 172.29166666666666));
	add(entities.mmRoofMiddle(111.90625, 172.08333333333334));
	add(entities.mmRoofMiddle(110.78125, 172.08333333333334));
	add(entities.mmRoofMiddle(119.09375, 172.29166666666666));
	add(entities.mmRoofMiddle(121.71875, 172.29166666666666));
	add(entities.mmRoofMiddle(123.96875, 172.29166666666666));
	add(entities.bloodwall1(111.5, 171.625));
	add(entities.bloodwall3(108.75, 173.375));
	add(entities.mmWallLeft(118, 171.75));
	add(entities.mmWallRight(115.3125, 171.54166666666666));
	add(entities.mmWallRight(126.40625, 171.75));
	add(entities.mmRoofRight(114.59375, 172.08333333333334));
	add(entities.mmRoofRight(126.65625, 172.29166666666666));*/

	//military base
	add(entities.fencemetalleft(31, 50.875));
	add(entities.fencemetalcenter1(31.8125, 50.875));
	add(entities.fencemetalcenter2(34.3125, 50.875));
	add(entities.fencemetalcenter3(36.8125, 50.875));
	add(entities.fencemetalright(39.25, 50.875));

	//woodpikes testing
	add(entities.woodpikes(43.25, 33));
	add(entities.woodpikes(46.5625, 33));
	add(entities.woodpikes(52, 33));
	add(entities.woodpikes(55.28125, 33));
	add(entities.woodpikes(58.5625, 33));

const wewew3 = 56;
	add(entities.window1(56 + wewew3, 74));
	add(entities.window2a(58 + wewew3, 74));
	add(entities.window3a(60 + wewew3, 74));
	add(entities.window4a(62 + wewew3, 74));
	add(entities.window5a(64 + wewew3, 74));
	add(entities.window6a(66 + wewew3, 74));
	add(entities.window7a(68 + wewew3, 74));
	add(entities.window8broken(70 + wewew3, 74));

	add(entities.benchtableTable(108, 70));
	add(entities.benchtableTableSmaller(108, 72));
	add(entities.benchtableBench (108, 72));

	//add(entities.ladderInteractible(65.15625, 35.5,)).trigger = (_, client) => goToMap(world, client, 'copyMainMap', 'tower1up');
	const key1 = (x: number, y: number) => {
		const entity = add(entities.housedoor1test(x, y));
			entity.interact = (_, client) => {
				if (getHoldItemType(client.pony) === entities.key1test.type) {
					teleportTo(client, 15.5, 52);
				}
	};
};
key1(15, 52.959);
add(entities.key1test (19, 52)).interact = giveMethod(entities.key1test.type);
add(entities.collider4x1nofly(11, 50));
add(entities.collider3x1nofly(15, 50));
add(entities.collider4x1nofly(11, 52));
add(entities.collider2x1nofly(16, 52));
add(entities.collider1x1nofly(11, 51));
add(entities.collider1x1nofly(17, 51));

add(entities.collider05nofly(15, 52.5));
add(entities.collider05nofly(15.5, 52.5));
add(entities.triggerLadder(12.34375, 51.25)).trigger = (_, client) => teleportTo(client, 21.5, 51.5);
add(entities.triggerLadder(12.34375, 51.75)).trigger = (_, client) => teleportTo(client, 21.5, 51.5);

const area1 = (x: number, y: number) => {
	const entity = add(entities.trigger3x1(x, y));
		entity.interact = (_, client) => {
			if (getHoldItemType(client.pony) === entities.key1test.type) {
				holdItem(client.pony, entities.key1test.type);
			} else {
				teleportTo(client, 21.5, 51.5);
			}
};
};
area1(28.5, 51);
add(entities.collider3x1nofly(25, 50));
add(entities.collider2x1nofly(28, 50));
add(entities.collider2x1nofly(30, 50));
add(entities.collider3x1nofly(25, 52));
add(entities.collider3x1nofly(28, 52));
add(entities.collider1x1nofly(31, 52));
add(createSignWithText(19, 51, 'Key', `Key lets you use the door (click on it) and pass through the tunnel to the right`, entities.signDebug));

	map.spawns.set('testarea1', rect(25, 60, 1, 1));

	cargo(61, 72, true, 1, false, 0, add);
	cargo(61, 72, false, 1, true, 1, add);
	cargo(67, 72, false, 2, false, 0, add);
	cargo(67, 72, true, 2, true, 2, add);
	cargo(73, 72, true, 3, false, 0, add);
	cargo(73, 72, true, 3, true, 0, add);

	cargoH(13, 65, false, false, add);
	cargoH(13, 65, true, true, add);


	add(entities.graffitiA1(13.5, 65));
	add(entities.graffitiA2(15.75, 65));
	add(entities.graffitiA3(17, 65));
	add(entities.graffitiA4(16.75, 65));

	add(entities.retrotvsquare(18, 72));
	add(entities.retrotvsquarenoise(18, 72));
	add(entities.retrotv(22, 72));
	add(entities.retrolampaonA(26, 72));
	add(entities.retrolampaoffA(29, 72));
	add(entities.retrolampaonB(32, 72));
	add(entities.retrolampaoffB(35, 72));

	add(entities.barrel2red(18, 76));
	add(entities.barrel2blue(20, 76));
	add(entities.barrel2khaki(22, 76));
	add(entities.barrel2yellow(24, 76));

	add(entities.buildingCafe(43, 66));
	add(entities.buildingCafeNaves(43, 66.25));
	add(entities.buildingCafeMenu(47, 68));
	add(entities.graffitiCafe(43, 66));

	add(entities.collider3x1nofly(38.5, 61.25));
	add(entities.collider3x1nofly(41.5, 61.25));
	add(entities.collider3x1nofly(44.5, 61.25));
	add(entities.collider3x3nofly(38.5, 62.25));
	add(entities.collider3x3nofly(41.5, 62.25));
	add(entities.collider3x3nofly(44.5, 62.25));
	add(entities.collider3x1nofly(38.5, 65.25));
	add(entities.collider3x1nofly(41.5, 65.25));
	add(entities.collider3x1nofly(44.5, 65.25));

	add(entities.pipebomb (41, 70)).interact = giveMethod(entities.pipebomb.type);

	add(entities.stablelamp(39, 80));

	add(entities.pistol9mm(99, 48)).interact = giveMethod(entities.pistol9mm.type);
	add(entities.smg9mm(100, 48)).interact = giveMethod(entities.smg9mm.type);
	add(entities.pistol10mm(101, 48)).interact = giveMethod(entities.pistol9mm.type);
	add(entities.smg10mm(102, 48)).interact = giveMethod(entities.smg10mm.type);
	add(entities.magnum44(103, 48)).interact = giveMethod(entities.magnum44.type);
	add(entities.mmpistol127(104, 48)).interact = giveMethod(entities.mmpistol127.type);
	add(entities.diypistol(105, 48)).interact = giveMethod(entities.diypistol.type);
	add(entities.diyrevolver(106, 48)).interact = giveMethod(entities.diyrevolver.type);
	add(entities.laserpistol(107, 48)).interact = giveMethod(entities.laserpistol.type);
	add(entities.plasmapistol(108, 48)).interact = giveMethod(entities.plasmapistol.type);
	add(entities.buffout(82, 51)).interact = giveMethod(entities.buffout.type);
	add(entities.radx(83, 51)).interact = giveMethod(entities.radx.type);
	add(entities.jet(84, 51)).interact = giveMethod(entities.jet.type);
	add(entities.radaway(85, 51)).interact = giveMethod(entities.radaway.type);


	if (true) {
		const toLake = { icon: SignIcon.Lake, name: 'Lake' };
		const toHarbor = { icon: SignIcon.Boat, name: 'Harbor' };
		const toSpawn = { icon: SignIcon.Spawn, name: 'Spawn' };
		const toTownCenter = { icon: SignIcon.TownCenter, name: 'Town Center' };
		const toPineForest = { icon: SignIcon.PineForest, name: 'Pine Forest' };
		const toGiftPile = { icon: SignIcon.GiftPile, name: 'Gift Pile' };
		const toMountains = { icon: SignIcon.Mountains, name: 'Mountains' };
		const toForest = { icon: SignIcon.Forest, name: 'Forest' };
		const toPumpkinFarm = { icon: SignIcon.Pumpkins, name: 'Pumpkin Farm' };
		const toFlowerField = { icon: SignIcon.Fields, name: 'Flower Field' };
		const toMines = { icon: SignIcon.Mines, name: 'Mines' };
		const toBridge = { icon: SignIcon.Bridge, name: 'Bridge' };
		const toCarrots = { icon: SignIcon.Carrots, name: 'Carrot farm' };

		addEntities(createDirectionSign(77, 72, {
			w: [toSpawn, toGiftPile, toHarbor, toPineForest, undefined],
			e: [toLake, toCarrots, toMines],
			s: [toForest, toPumpkinFarm],
		}));

		addEntities(createDirectionSign(54.33, 70.58, {
			r: 1,
			n: [toSpawn, toMines],
			w: [toPineForest, toHarbor, toMountains],
			e: [toTownCenter, toLake],
		}));

/*		addEntities(createDirectionSign(54.38, 39.29, {
			r: 1,
			n: [toSpawn],
			e: [toMines, toBridge, toLake],
			s: [toTownCenter, toHarbor],
		}));
*/
		addEntities(createDirectionSign(99.00, 40.15, {
			n: [toMountains],
			w: [toSpawn, toMines, toHarbor],
			e: [toBridge, toCarrots],
			s: [toLake, toTownCenter, toForest],
		}));

		addEntities(createDirectionSign(122.75, 37.00, {
			r: 1,
			w: [toTownCenter, toSpawn, toMines],
			n: [toCarrots],
		}));

		addEntities(createDirectionSign(128.16, 102.13, {
			w: [toSpawn, toTownCenter, toHarbor],
			e: [toLake],
			s: [toFlowerField],
		}));

		addEntities(createDirectionSign(129.53, 140.75, {
			w: [toPumpkinFarm, toPineForest, toHarbor],
			e: [toFlowerField],
			n: [toForest, toLake, toTownCenter],
		}));

		addEntities(createDirectionSign(70.98, 135.85, {
			r: 1,
			n: [toSpawn, toTownCenter, toHarbor, toMines],
			w: [undefined, toPineForest],
			e: [toForest, undefined, toFlowerField],
		}));

		addEntities(createDirectionSign(90.17, 5.35, {
			w: [toHarbor, toPineForest],
			s: [toBridge, toMines, toLake],
		}));

		addEntities(createDirectionSign(106.80, 95.46, {
			r: 1,
			w: [toTownCenter, toPumpkinFarm, toHarbor],
			n: [toLake, toMines, toCarrots],
			e: [undefined, toFlowerField],
		}));

		addEntities(createDirectionSign(17.67, 138.90, {
			n: [toHarbor, toMountains, toTownCenter],
		}));
	}

	const apples = [entities.apple, entities.apple2, entities.apple, entities.apple2, entities.appleGreen, entities.appleGreen2];
	const otherFruits = [entities.orange, entities.orange2, entities.pear, entities.banana];
	//aaaaaaaaaaaa const guns = [entities.tenMm, entities.magnum, entities.lilMac, entities.sheptat];

	const ctrls = map.controllers;

	ctrls.push(new ctrl.UpdateController(map));
	ctrls.push(new ctrl.LightController(world, map));
	ctrls.push(new ctrl.CloudController(world, map, 5));
	ctrls.push(new ctrl.CollectableController(world, map, apples, 8, pickEntity, checkNotCollecting));
	ctrls.push(new ctrl.CollectableController(world, map, otherFruits, 3, pickEntity, checkNotCollecting));
	//ctrls.push(new ctrl.CollectableController(world, map, guns, 3, pickEntity, checkNotCollecting));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.gift1, entities.gift2], 50, pickGift, undefined, undefined, undefined,
		() => world.holiday === Holiday.Christmas));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.candy], 60, pickCandy, checkLantern, undefined, undefined,
		() => world.holiday === Holiday.Halloween));

	// ctrls.push(new ctrl.CollectableController(
	// 	world, map, entities.eggs, 200, pickEgg, checkBasket, 5, undefined,
	// 	() => world.holiday === Holiday.Easter));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.cap], 2, pickCap, undefined, undefined, undefined));

	ctrls.push(new ctrl.PlantController(world, map, {
		area: rect(116.2, 14.2, 7.8, 9.6),
		count: 100,
		stages: [
			[entities.carrot4],
			[entities.carrot3],
			[entities.carrot2, entities.carrot2b],
			[entities.carrot1, entities.carrot1b],
		],
		growOnlyOn: TileType.Dirt,
		onPick: (_, client) => holdItem(client.pony, entities.carrotHeld.type),
		isActive: () => world.season !== Season.Winter,
	}));

	updateCopyMainMapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateCopyMainMapSeason;

	if (!DEVELOPMENT || DEVELOPMENT) {
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.bat, 2, 20, () => isNightTime(world.time)));
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.firefly, 1, 40, () => world.season !== Season.Winter && isNightTime(world.time)));
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.spritebot, 1.5, 3, () => world.season !== Season.Winter ));
	}

	if (BETA) {
		ctrls.push(new ctrl.WallController(world, map));
	}

	//town wwwwww
	map.spawns.set('testarea2', rect(29, 126, 1, 1));

	cargo(15, 106, false, 1, false,	2, add);
	cargoH(14.9375, 102.875, true, false, add);
	cargo(15, 106, true, 2, true, 2, add);
	add(entities.sniperWeapon(17.1875 - 0.5625, 107.875 - 0.625));
	add(entities.sniperTaburet(15.625 - 0.5625, 106.67 - 0.625));
	add(entities.sniperAmmobox(15.4375 - 0.5625, 107.542 - 0.625));
	add(entities.mm2base(26.75, 119.792));
	add(entities.mm2homefront(27.34375, 120.25));
	add(entities.mm2window(31.15625, 119.792));
	add(entities.mm2broke3(30.65625, 119.792));
	add(entities.mm2broke1(32.625, 119.792));
	//fence1a(33.78125, 119.5);

	house3(46, 117, 1, false, true, true, add);
	house4(48, 124, add);
	house5(35, 130, add);
	cargo(41, 120, true, 1, false, 0, add);
	house6(41, 121.25, add);

	add(entities.mainmapHouse7base(13, 135));

	add(entities.sofa1(35, 146));
	add(entities.sofa2(40, 146));
	add(entities.sofa3(45, 146));

	add(entities.woodenpalette1(40, 142));
	add(entities.woodenpalette2(43, 142));
	add(entities.woodenpalette3(45, 142));
	add(entities.floorlamp(50, 142));
	add(entities.brick(51, 142));

	add(entities.window8broken(65, 55));
	add(entities.window8broken2(68, 55));

	const f1 = 140;
	const f2 = 2.5;
	add(entities.fencemetalleft(31, f1));
	add(entities.fencemetalcenter1(31.8125, f1));
	add(entities.fencemetalcenter2(34.3125, f1));
	add(entities.fencemetalcenter3(36.8125, f1));
	add(entities.fencemetalright(39.25, f1));

	add(entities.fencemetalleft(17.375, f1));
	add(entities.fencemetalcenter1(15.6875 + f2, f1));
	add(entities.fencemetalcenter2(15.6875 + f2 + f2, f1));
	add(entities.fencemetalcenter3(15.6875 + f2 * 3, f1));
	add(entities.fencemetalcenter3(15.6875 + f2 * 4, f1));
	add(entities.fencemetalright(28.1875, f1));


	const cafe = (x: number, y: number) => {
	add(entities.buildingCafe(x, y));
	add(entities.buildingCafeNaves(x, y + 0.25));
	add(entities.buildingCafeMenu(x + 3.875, y + 1.5));

	add(entities.collider4x4nofly(x - 4.4375, y - 3.875));
	add(entities.collider4x4nofly(x - 0.4375, y - 3.875));
	add(entities.collider1x4nofly(x + 3.46875, y - 3.875));

	};
	cafe(20, 128);

	add(entities.mmWallLeft(40.3125, 131.125));
	add(entities.mmWallMiddle1(41.6875, 131.125));
	add(entities.mmWallMiddle1(43.09375, 131.125));
	add(entities.mmWallMiddle1(44.5, 131.125));
	add(entities.mmWallRight(45.90625, 131.125));
	add(entities.mmRoofLeft(39.4375, 131.75));
	add(entities.mmRoofMiddle(40.625, 131.75));
	add(entities.mmRoofMiddle(42.875, 131.75));
	add(entities.mmRoofRight(45.1875, 131.75));
	add(entities.mmTruba(44.9375, 132.375));
	add(entities.mmPillar1(39.96875, 127.25));
	add(entities.mmPillar1(39.96875, 130.75));

	cargo(29.65625, 140, true, 3, false, 0, add);
	add(entities.tower2roofShadowless(29.34375, 140.5));


	add(entities.trashcontainer1(26.40625, 141));

	add(entities.well1(30, 128));
	add(entities.collider1x1nofly(27.84375, 127.042));

	const m1 = 140.5;
	const m2 = 24.78125;
	const m3 = 0.28125;
	add(entities.metalsheetA(m2 - 0.03125, m1));
	add(entities.metalsheet1(m2, m1));
	add(entities.metalsheet1(m2 + m3, m1));
	add(entities.metalsheet1(m2 + m3 * 2, m1));
	add(entities.metalsheet1(m2 + m3 * 3, m1));
	add(entities.metalsheet1(m2 + m3 * 4, m1));
	add(entities.metalsheet1(m2 + m3 * 5, m1));
	add(entities.metalsheetB(m2 + m3 * 6, m1));

	const cw1 = 39;
	const cw2 = 2.125;
	add(entities.concretewallHstart(cw1, 97));
	add(entities.concretewallH(cw1, 97));
	add(entities.concretewallH(cw1 + cw2, 97));
	add(entities.concretewallH(cw1 + cw2 * 2, 97));
	add(entities.concretewallH(cw1 + cw2 * 3, 97));
	add(entities.concretewallH(cw1 + cw2 * 4, 97));
	add(entities.concretewallH(cw1 + cw2 * 5, 97));
	add(entities.concretewallHend(cw1 + cw2 * 5, 97));

	add(entities.graffitiA4(47, 97));
	add(entities.graffitiA5(44, 97));
	add(entities.graffitiA6(46, 97));
	add(entities.graffitiA7(50, 97));

	const cwv1 = 97;
	const cwv2 = 1.416;
	add(entities.concretewallV(cw1, cwv1));
	add(entities.concretewallV(cw1, cwv1 - cwv2));
	add(entities.concretewallV(cw1, cwv1 - cwv2 * 2));
	add(entities.concretewallV(cw1, cwv1 - cwv2 * 3));

	addEntities(entities.tree4(171.18, 100.04, 1));
	addEntities(entities.tree7(175.18, 100.04, 1));
	addEntities(entities.tree5(180.18, 100.04, 0));
	addEntities(entities.tree5(185.18, 100.04, 1));


	const woodenbridge = (x: number, y: number) => {
		const a = 1.334;
		const b = 0.125;
		add(entities.bridgeplanks(x, y - b));
		add(entities.bridgeplanks(x, y - b + a));
		add(entities.bridgeplanks(x, y - b + a * 2));
		add(entities.bridgeplanks(x, y - b + a * 3));
		add(entities.bridgeplanks(x, y - b + a * 4));
		add(entities.bridgeplanks(x, y - b + a * 5));
		add(entities.bridgeplanks(x, y - b + a * 6));
		add(entities.bridgeplanksbottom(x, y + 9.209));

	add(entities.bridgeperila(x - 0.3125, y + 0.0417));
	add(entities.bridgebottomleft(x - 0.375, y - 0.25));
	add(entities.bridgebottom(x - 0.3125, y + 8.917));
	add(entities.bridgebottomright(x - 0.0625, y - 0.25));

	add(entities.bridgeperila(x + 3.3125, y + 0.0417));
	add(entities.bridgebottomleft(x + 3.25, y - 0.25));
	add(entities.bridgebottom(x + 3.3125, y + 8.917));
	add(entities.bridgebottomright(x + 3.5625, y - 0.25));

	add(entities.bridge1hole1(x + 2.40625, y + 0.459));
	add(entities.bridge1hole2(x + 0.25, y + 1.792));
	add(entities.bridge1hole3(x + 1.125, y + 5.584));
	add(entities.bridge1hole4(x + 2.5625, y + 4.542));
	add(entities.bridge1hole4(x + 0.1875, y + 8.209));

	add(entities.collider2x3nofly(x - 1.21875, y - 0.25));
	add(entities.collider2x3nofly(x - 1.21875, y + 2.75));
	add(entities.collider2x3nofly(x - 1.21875, y + 5.75));
	add(entities.collider2x3nofly(x - 1.21875, y + 7));

	add(entities.collider2x3nofly(x + 2.5, y - 0.25));
	add(entities.collider2x3nofly(x + 2.5, y + 2.75));
	add(entities.collider2x3nofly(x + 2.5, y + 5.75));
	add(entities.collider2x3nofly(x + 2.5, y + 7));

	};
	woodenbridge(48, 43.25);

	add(entities.stableWorkbench (31, 70));
	add(entities.clothesrack1 (35, 70));
	add(entities.chems (39, 70));

	//caveeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee
	caveElevator(43, 80, true, world, add);
	caveElevator(48, 80, false, world, add);

	antennae(90, 18, false, false, add);
	antennae(92, 18, true, false, add);
	antennae(94, 18, false, true, add);

	add(entities.target1(125, 48));
	add(entities.target2(126, 48));
	add(entities.target3(127, 48));
	add(entities.movecart(33, 78));
	add(entities.movecart(37, 78));
	add(entities.movecartBlood(37, 78));

	const pierBridge = (x: number, y: number, pier: boolean)  => {
	const jjj = 0.2916666669;
	add(entities.pierPlanks1(x, y));
	add(entities.pierPlanks2(x, y + jjj * 1));
	add(entities.pierPlanks2(x, y + jjj * 2));
	add(entities.pierPlanks3(x, y + jjj * 3));
	add(entities.pierPlanks1(x, y + jjj * 4));
	add(entities.pierPlanks4(x, y + jjj * 5));
	add(entities.pierPlanks2(x, y + jjj * 6));
	add(entities.pierPlanks3(x, y + jjj * 7));
	add(entities.pierPlanks4(x, y + jjj * 8));
	add(entities.pierPlanks1(x, y + jjj * 9));
	add(entities.pierPlanks4(x, y + jjj * 10));
	add(entities.pierPlanks3(x, y + jjj * 11));
	add(entities.pierPlanks3(x, y + jjj * 12));
	add(entities.pierPlanks2(x, y + jjj * 13));
	add(entities.pierPlanks3(x, y + jjj * 14));
	add(entities.pierPlanks4(x, y + jjj * 15));
	add(entities.pierPlanks1(x, y + jjj * 16));
	add(entities.pierPlanks1(x, y + jjj * 17));
	add(entities.pierPlanks3(x, y + jjj * 18));
	add(entities.pierPlanks4(x, y + jjj * 19));
	add(entities.pierPlanks1(x, y + jjj * 20));

	add(entities.pierAnchor(x + 0.1875, y + 3.75));
	add(entities.pierAnchor(x + 2.4375, y + 3.75));
	add(entities.pierAnchor(x + 0.1875, y + 6.125));
	add(entities.pierAnchor(x + 2.4375, y + 6.125));

	add(entities.collider1x3(x - 0.90625, y + 0.375));
	add(entities.collider1x3(x - 0.90625, y + 3));
	add(entities.collider1x3(x - 0.4375, y + 0.375));
	add(entities.collider1x3(x - 0.4375, y + 3));

	add(entities.collider1x3(x + 2.5625, y + 0.375));
	add(entities.collider1x3(x + 2.5625, y + 3));
	add(entities.collider1x3(x + 2.96875, y + 0.375));
	add(entities.collider1x3(x + 2.96875, y + 3));

	if (pier) {
		add(entities.pierPier(x - 0.0625, y + 6.125));
		add(entities.pierWake(x + 0.25, y + 6.125));
		add(entities.pierWake(x + 2.90625, y + 6.125));

		}
	};

	pierBridge(14.40625, 83.375, true);
	pierBridge(22.4375, 83.375, false);

	add(entities.towerlamp(95.59375, 51.084));

	const grv1 = 117;
	const grv2 = 75.75;
	const grv3 = 2;
	add(entities.tombstone1(grv1 + grv3 * 0, grv2));
	add(entities.tombstone2(grv1 + grv3 * 1, grv2));
	add(entities.tombstone3(grv1 + grv3 * 2, grv2));
	add(entities.tombstone4(grv1 + grv3 * 3, grv2));
	add(entities.tombstone5(grv1 + grv3 * 4, grv2));

	add(entities.bedBunk1Left(90, 30));
	add(entities.bedBunk2Left(94, 18));

	add(entities.cardboardbox(44, 72));
	add(entities.saloonCabinetHigh(46, 72));
	add(entities.test4table(50, 72));
	add(entities.test4table2(54, 72));
	add(entities.test4laundry(56, 72));

	function addCart(x: number, y: number) {
		lockTiles(map, x - 1, y - 1, 2, 2);
		add(entities.cartBody(x, y));
		add(entities.cartBodyBack(x, y - 0.625));
	}
	addCart(114.75, 48);
	add(entities.cartCover1(114, 48));
	add(entities.cartBodyBuried(111, 48));
	add(entities.cartWheel(112, 48.25));
	add(entities.deadGoo(110, 47.5));

	/*add(entities.barrel(54, 9));
	add(entities.barrelburied1(54, 12));
	add(entities.barrelburied1red(56, 12));
	add(entities.barrelburied1blue(58, 12));
	add(entities.barrelburied1khaki(62, 12));
	add(entities.barrelburied1yellow(60, 12));
	add(entities.barrelburied2(54, 14));
	add(entities.barrelburied2red(56, 14));
	add(entities.barrelburied2blue(58, 14));
	add(entities.barrelburied2khaki(62, 14));
	add(entities.barrelburied2yellow(60, 14));
	add(entities.barrel1red(56, 9));
	add(entities.barrel1blue(58, 9));
	add(entities.barrel1khaki(62, 9));
	add(entities.barrel1yellow(60, 9));*/

	spawnGhoul({
		points: [
			point(81.47, 23.58),
			point(81.5, 27.46),
			point(79.88, 28.79),
			point(76.75, 28.75),
			point(74.44, 27),
			point(74.91, 23.54),
			point(76.94, 21.92),
			point(79.97, 21.88),
		],
		map,
		world,
		presenceTime: () => SECOND * 3,
		reSpawnTime: () => random(SECOND * 1, SECOND * 3),
	});

	function createTestSpeechDialogNPC(waypoints: Point[]) {
		const { x, y } = waypoints[0];
		const entity = entities.pony(x, y) as NPC;
		entity.wayPoints = waypoints;
		entity.flags |= EntityFlags.NPC;
		const npcSpeed = 2;
		entity.encryptedInfoSafe = encryptInfo('IAXxxbxJJyhHOD////9NTU17AJIAEyErABPwADAAMIAOCAYIBAJoAgQjksgAEAA=');
		entity.options = { npc: true, npcInteract: true, npcInteractBounds: rect(-20, -50, 50, 100) };
		setEntityName(entity, 'Rick');

		let waypoint = 0;
		let sleepUntil = 0;
		const dialogue = createSpeechDialogue({
			speech: [

				[
					{message: '1. We\'re no strangers to love', type: MessageType.NPC},
					{message: '2. You know the rules and so do I', type: MessageType.NPC},
					{message: '3. A full commitment\'s what I\'m thinking of', type: MessageType.NPC},
					{message: '4. You wouldn\'t get this from any other guy', type: MessageType.NPC },
				],
				[
					{ message: '1. Never gonna give you up', type: MessageType.NPC},
					{ message: '2. Never gonna let you down', type: MessageType.NPC},
					{ message: '4. Never gonna run around and desert you', type: MessageType.NPC},
					{ message: '5. Never gonna make you cry', type: MessageType.NPC},
					{ message: '6. Never gonna say goodbye', type: MessageType.NPC},
					{ message: '7. Never gonna tell a lie and hurt you', type: MessageType.NPC},
				],
			],
			entity,
			maxTime: 20,
			minTime: 15,
		});

		entity.serverUpdate = (delta, now) => {
			dialogue.update(delta);

			if (sleepUntil > now)
			return;

			let { x, y } = waypoints[waypoint];
			const reachedX = Math.abs(entity.x - x) < 0.2;
			const reachedY = Math.abs(entity.y - y) < 0.2;

			if (reachedX && reachedY) {
				const rand = Math.random();
				updateEntityVelocity(entity, 0, 0, now);

				if (rand < 0.9) {
					//updateEntityState(entity, EntityState.PonyLying);
					sleepUntil = now + 2;
				} else {
					waypoint = (waypoint + 1) % waypoints.length;
					updateEntityState(entity, EntityState.PonySitting);
					sleepUntil = now + random(4, 6, true);
				}
			} else {
				const vx = reachedX ? 0 : (x < entity.x ? -npcSpeed : npcSpeed);
				const vy = reachedY ? 0 : (y < entity.y ? -npcSpeed : npcSpeed);

				if (entity.vx !== vx || entity.vy !== vy) {
					updateEntityVelocity(entity, vx, vy, now);
					setEntityAnimation(entity, EntityState.PonyWalking, vx === 0 ? undefined : vx > 0);
				}
			}
		};

		return entity;
	}

	const testNpc = createTestSpeechDialogNPC([
		point(61, 4),
		point(58.02, 4),
		point(58.02, 6.96),
		point(61, 6.96),
	]);
	add(testNpc);


	/*add(entities.mmRoofLeft(154, 160));
	add(entities.mmRoofMiddle(154, 160));
	add(entities.mmRoofMiddle(155, 160));
	add(entities.mmRoofMiddle(156, 160));
	add(entities.mmRoofMiddle(157, 160));
	add(entities.mmRoofMiddle(158, 160));
	add(entities.mmRoofRight(159, 160));
	add(entities.mmWallLeft(154, 159));
	add(entities.mmWallRight(159, 159));

	const mek = 1;
	add(entities.mmRoofVerticalUp(146, 155));
	add(entities.mmRoofVerticalMiddle(146, 156 + mek));
	add(entities.mmRoofVerticalMiddle(146, 157 + mek));
	add(entities.mmRoofVerticalMiddle(146, 158 + mek));
	add(entities.mmRoofVerticalMiddle(146, 159 + mek));
	add(entities.mmRoofVerticalDown(146, 160));
	add(entities.mmRoofVerticalDown2(148, 160));

	add(entities.mmWallLeft(146.5, 159));
	add(entities.mmWallMiddle1(146.5, 159));
	add(entities.mmWallMiddle1(147.5, 159));
	add(entities.mmWallMiddle1(148.5, 159));
	add(entities.mmWallRight(149.5, 159));

	add(entities.mmWallMiddle1(154, 159));
	add(entities.mmWallMiddle1(155, 159));
	add(entities.mmWallMiddle1(156, 159));
	add(entities.mmWallMiddle1(157, 159));
	add(entities.mmWallMiddle1(158, 159));

	add(entities.mmRoofLeft(154, 167));
	add(entities.mmRoofMiddle(154, 167));

	add(entities.mmRoofMiddle(158, 167));
	add(entities.mmRoofRight(159, 167));*/

	add(entities.table1(22, 63));
	add(entities.table1long(24, 66));
	add(entities.table1wide(28, 68));
	add(entities.table2(26, 66));
	add(entities.table2long(28, 63));
	add(entities.table2wide(25, 63));


//	placeInRow(42, 8, 10, 1, entities.tiletransp10, world, map);
//	placeInRow(42, 9, 10, 1, entities.tiletransp9, world, map);
//	placeInRow(42, 10, 10, 1, entities.tiletransp8, world, map);
//	placeInRow(42, 11, 10, 1, entities.tiletransp7, world, map);
//	placeInRow(42, 12, 10, 1, entities.tiletransp6, world, map);
//	placeInRow(42, 13, 10, 1, entities.tiletransp5, world, map);
//	placeInRow(42, 14, 10, 1, entities.tiletransp4, world, map);
//	placeInRow(42, 15, 10, 1, entities.tiletransp3, world, map);
//	placeInRow(42, 16, 10, 1, entities.tiletransp2, world, map);
//	placeInRow(42, 17, 10, 1, entities.tiletransp1, world, map);

//	placeInColumn(54, 8, 10, 1, entities.tiletransp10, world, map);
//	placeInColumn(55, 8, 10, 1, entities.tiletransp9, world, map);
//	placeInColumn(56, 8, 10, 1, entities.tiletransp8, world, map);
//	placeInColumn(57, 8, 10, 1, entities.tiletransp7, world, map);
//	placeInColumn(58, 8, 10, 1, entities.tiletransp6, world, map);
//	placeInColumn(59, 8, 10, 1, entities.tiletransp5, world, map);
//	placeInColumn(60, 8, 10, 1, entities.tiletransp4, world, map);
//	placeInColumn(61, 8, 10, 1, entities.tiletransp3, world, map);
//	placeInColumn(62, 8, 10, 1, entities.tiletransp2, world, map);
//	placeInColumn(63, 8, 10, 1, entities.tiletransp1, world, map);

add(entities.gunpone2(100, 100));
add(entities.gunpone(105, 100));

add(entities.gunsmithGunsign(43.625, 12.292));

let ammoSign = point(42, 15);
let mouthGunSign = point(45, 15);
let gunSign = point(48, 15);

const ammoSignEntity = add(createSign(ammoSign.x, ammoSign.y, `Get ammo`, (_, client) => {
	const items = ammoSignEntity.region!.entities.filter(e => e.type === entities.item.type);
	let itemCount = 0;
	for (const item of items) {
		itemCount += (item.options! as ItemsOptions).items.length;
	}
	if (itemCount > 10) {
		saySystem(client, 'There are too many items already on the ground');
		return;
	}

	const holdWeaponsKeys = Object.keys(holdWeapons);
	const holdKey = parseInt(sample(holdWeaponsKeys)!, 10);
	const holdWeapon = holdWeapons[holdKey]!;
	const invItem = getItemFromHoldable(holdKey)!;
	if (!invItem) {
		saySystem(client, 'Something went wrong');
		return;
	}
	const f = {start: point(ammoSign.x - 0.75, ammoSign.y - 0.5), end: point(ammoSign.x - 0.75, ammoSign.y + 0.25)};

	dropInventoryItem(holdWeapon.magazine(3), ammoSign.x - 0.75, ammoSign.y + 0.25, world, map, f);
}, entities.testlandsItemgiverWall));

const gunSignEntity = add(createSign(mouthGunSign.x, mouthGunSign.y, `Get mouth gun (${Object.keys(holdWeapons).length})`, (_, client) => {
	const items = gunSignEntity.region!.entities.filter(e => e.type === entities.item.type);
	let itemCount = 0;
	for (const item of items) {
		itemCount += (item.options! as ItemsOptions).items.length;
	}
	if (itemCount > 10) {
		saySystem(client, 'There are too many items already on the ground');
		return;
	}

	const holdWeaponsKeys = Object.keys(holdWeapons);
	const holdKey = parseInt(sample(holdWeaponsKeys)!, 10);
	const invItem = getItemFromHoldable(holdKey)!;
	if (!invItem) {
		saySystem(client, 'Something went wrong');
		return;
	}
	const f = {start: point(mouthGunSign.x - 0.75, mouthGunSign.y - 0.5), end: point(mouthGunSign.x - 0.75, mouthGunSign.y + 0.25)};

	dropInventoryItem(invItem(1), mouthGunSign.x - 0.75, mouthGunSign.y + 0.25, world, map, f);
}, entities.testlandsItemgiverWall));

add(createSign(gunSign.x, gunSign.y, `Get battle saddle gun (${Object.keys(battleSaddleWeapons).length})`, (_, client) => {
	const items = gunSignEntity.region!.entities.filter(e => e.type === entities.item.type);
	let itemCount = 0;
	for (const item of items) {
		itemCount += (item.options! as ItemsOptions).items.length;
	}
	if (itemCount > 10) {
		saySystem(client, 'There are too many items already on the ground');
		return;
	}


	const battleSaddleWeaponsKeys = Object.keys(battleSaddleWeapons);
	const holdKey = parseInt(sample(battleSaddleWeaponsKeys)!, 10);
	const invItem = getBattleSaddleInvItem(holdKey)!;
	if (!invItem) {
		saySystem(client, 'Something went wrong');
		return;
	}
	const f = {start: point(gunSign.x - 0.75, gunSign.y - 0.5) , end: point(gunSign.x - 0.75, gunSign.y + 0.25)};
	dropInventoryItem(invItem(1), gunSign.x - 0.75 , gunSign.y + 0.25, world, map, f);
}, entities.testlandsItemgiverWall));

//zebra
add(createSignWithText(50.5, 8.5, 'HGH DMG, SLW RLD, HGH RNG', `gun`, entities.wpn_batsad_Vdokh));
add(createSignWithText(50.5, 9.5, '-', `gun`, entities.wpn_batsad_Zdrada));
add(createSignWithText(50.5, 10.5, '-', `gun`, entities.wpn_batsad_Krylorez));
add(entities.wpn_mouth_ZigZag(51, 11.75));
add(entities.wpn_batsad_Unnamed21Gauss(50.5, 12.5));
//griffon
add(entities.wpn_batsad_Beaklaw(54.5, 8.5));
//pony
add(createSignWithText(52.5, 8.5, 'LOW ACC, LOW RNG', `gun`, entities.wpn_batsad_Wonderthunder));
add(createSignWithText(52.5, 9.5, '-', `gun`, entities.wpn_batsad_Cheeselegs));
//bat
add(createSignWithText(57, 9, '-', `gun`, entities.wpn_mouth_Klykys));
add(entities.wpn_batsad_Lullaby(56.5, 9.5));
//unknown
add(createSignWithText(58.5, 8.5, '-', `gun`, entities.wpn_batsad_Scavvy));
add(entities.wpn_mouth_Blaster(58.75, 9.5));
//unsorted
add(createSignWithText(61, 8.5, '-', `gun`, entities.wpn_batsad_Mcclean));
add(entities.wpn_batsad_Unnamed1(61, 8.5));
add(entities.wpn_batsad_Unnamed2(61, 9.5));
add(entities.wpn_batsad_Unnamed3(61, 10.5));
add(entities.wpn_batsad_Unnamed4(61, 11.5));
add(entities.wpn_batsad_Unnamed5(61, 12.5));
add(entities.wpn_batsad_Unnamed6(61, 13.5));

createAudioArea(world, map);

add(createSignWithText(46, 7, 'Ancient relic', `Some of the post-war historians theorize that coal and gemstone monopoly tensions, Second Sister becoming the sole ruler of the pony land and the Littlehorn Valley Massacre were not the main reasons of balefires being launched, and that discovery of this specific artifact was, in fact, the actual cause for annihilation of the world.`, entities.ihatecornsyrup));

	return map;
}

export function createTradeNpc(x: number, y: number, name: string, info: string, interact: (client: IClient) => void) {
	const entity = entities.pony(x, y) as NPC;
	entity.flags |= EntityFlags.NPC;
	entity.encryptedInfoSafe = encryptInfo(info);
	entity.options = { npc: true, npcInteract: true, npcInteractBounds: rect(-20, -50, 50, 100) };
	setEntityName(entity, name);
	entity.interact = (_, client) => interact(client);
	const table = entities.tumba(x - 0.5, y);
	const graffiti = entities.graffitiShop(x - 0.7, y);
	return [graffiti, table, entity];
}


export function createAudioArea(world: World, map: ServerMap) {
	const add = (e: ServerEntity) => world.addEntity(e, map);
	const x = 156;
	const y = 148;

	const callPos = (degrees: number, radius: number) => {
		const radians = degrees * (Math.PI / 180);
		const x = Math.cos(radians) * radius;
		const y = Math.sin(radians) * radius;
		return point(x, y);
	};

	const rotateEntity = (entity: ServerEntity, x: number, y: number, rad: number, deg: number) => {
		const result = callPos(rad, deg);
		entity.x = x + result.x;
		entity.y = y + result.y;
	};
	add(createSignWithText(45.5, 24.5, 'Audio playground', `Audio playground`, entities.sewerSign));
	add(entities.testlandsTeleporter(44, 22));
	add(entities.trigger2x2(45, 23)).trigger = (_, client) => teleportTo(client, x, y);
	add(createSignWithText(146.5, 148.5, 'Go back', `Go back`, entities.sewerSign));
	add(entities.testlandsTeleporter(145, 146));
	add(entities.trigger2x2(146, 147)).trigger = (_, client) => teleportTo(client, 56.5, 23.5);

	const sign1 = add(createSign(x, y + 2, 'Play test sound', (_, client) => {
		const randomAudio = sample(Object.keys(audioFiles.sprite))!;
		saySystem(client, `Playing "${randomAudio}"` );
		client.playAudio(randomAudio as any, 100);
	}));
	const sign2 = add(createSign(x, y - 2, 'Play sound from distance', (_, client) => {
		const randomAudio = sample(Object.keys(audioFiles.sprite))! as Playable;
		const right = !!random(0, 1);
		const up = !!random(0, 1);
		const ranX = random(30, 60);
		const ranY = random(30, 60);

		const x = Math.round(right ? client.pony.x + ranX : client.pony.x - ranX);
		const y = Math.round(up ? client.pony.y + ranY : client.pony.y - ranY);
		const pos  = point(x, y);
		playSoundFromDistance(getSoundId(randomAudio), client.map, x, y, distance(client.pony, pos) + 1);
		saySystem(client, `Playing "${randomAudio}" ${right ? 'right' : 'left'}-${up ? 'up' : 'down' }` );
	}));

	const clients: IClient[] = [];
	const sign3 = add(createSign(x, y, 'Hear the moving rock', (_, client) => {
		if (includes(clients, client)) {
			removeItem(clients, client);
			saySystem(client, 'Don\'t worry not everyone can handle rock sounds');
		} else {
			pushUniq(clients, client);
			saySystem(client, 'Rock hearing ability has been added');
		}
	}));
	const sign4 = add(createSign(x, y, 'Play all the sounds. [CAUTION]', (_, client) => {
		const sounds = Object.keys(audioFiles.sprite);
		for (const sound of sounds) {
			client.playAudio(getSoundId(sound as Playable), 100);
		}
	}));
	const entity = add(entities.rock1(x, y));
	add(entities.rock1(x, y));
	setEntityName(entity, 'Server controlled sound entity');

	setInterval(() => {
		for (const client of entity.region!.clients) {
			if (includes(clients, client)) {
				client.playAudio(getSoundId('explode7'), 100, entity.id);
			}
		}
		for (const client of clients) {
			if (!includes(entity.region!.clients, client)) {
				removeItem(clients, client);
			}
		}
	}, audioFiles.sprite.explode7[1]);


	let i = 0;
	let j = 0;
	entity.serverUpdate = () => {
		i = (i + 5) % 360;
		j = (j - 1) % 360;

		rotateEntity(entity, x, y, i, 9);
		rotateEntity(sign1, x, y, (j ) % 360, 2);
		rotateEntity(sign2, x, y, (j + 90) % 360, 2);
		rotateEntity(sign3, x, y, (j + 180) % 360, 2);
		rotateEntity(sign4, x, y, (j + 270) % 360, 2);

		updateEntity(entity, false);
		updateEntity(sign1, false);
		updateEntity(sign2, false);
		updateEntity(sign3, false);
		updateEntity(sign4, false);
	};
}
