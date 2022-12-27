import * as fs from 'fs';
import { sample, random } from 'lodash';
import { pathTo } from '../paths';
import { World, goToMap } from '../world';
import { createServerMap, deserializeMap, snapshotTiles, setTile, lockTile, lockTiles } from '../serverMap';
import { TileType, Season, MapType, WallType, Holiday, MessageType, ServerFlags, MapFlags, LeaveReason, EntityFlags, EntityState, Point, TradeType, UpdateFlags, ExpressionExtra, Eye, Iris, Muzzle, PlayerTradeIntractableInterface, Weather } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import {
	addSpawnPointIndicators, createDirectionSign, pickEntity, /*checkNotCollecting,*/ pickGift, checkLantern,
	pickCandy, pickCap, createDogBright, createLandmine, createCountDownSign, effectEntity, breakTilesInRadius,
} from '../mapUtils';
import {
	electrostation, antennae, farmhouse, caveElevator, cargo, cargoH, house3, house4, house5, house6, tent2blue, tent2brown, tent2green, tent1greenlong, tent1bluelong, tent1brownlong, tent1greenshort, tent1blueshort, tent1brownshort,
} from '../mapBuildings';
import {
	createWhiteFence, createWoodenFenceMaker, createBarberedFence, createStoneWallFenceMaker, createSign, createLadder, createSignWithText, /*createAddLight,*/
	boopLight, /* createBoxOfLanterns,*/ giveBypassTrade, give
} from '../controllerUtils';
import { ServerEntity, IClient, ServerMap, NPC, EntityUpdateBase, ServerRegion, KillableServerEntity } from '../serverInterfaces';
import { logger } from '../logger';
import { getEntityTypeName, GhostAnimation, CatAnimation, DogDarkAnimation, SignIcon, knife } from '../../common/entities';
import { holdItem, killPlayer, teleportTo } from '../playerUtils';
import { delay, distanceXY, hasFlag, point } from '../../common/utils';
import { saySystem, sayToAll, sayToClientTest } from '../chat';
import { MINUTE, SECOND } from '../../common/constants';
import { setEntityName, updateEntityOptions, setEntityAnimation, updateEntityState, updateEntityVelocity, pushUpdateEntity, pushUpdateEntityToClient } from '../entityUtils';
import { toWorldX } from '../../common/positionUtils';
import { deserializeTiles } from '../../common/compress';
import * as ctrl from '../controllers';
import { getCapsCounterClient, spawnGhoul } from '../serverUtils';
import { createSpeechDialogue } from '../dialogues';
import { encryptInfo } from '../characterUtils';
import { WallController } from '../controllers';
import { createTrade, openClientTrade } from '../trade';
import { allTrades } from '../tradeItems';
import { setInterval, setTimeout } from 'timers';
import { compressPony, compressPonyString, decompressPony, decompressPonyString } from '../../common/compressPony';
import { SeededMath } from '../seededMath';
import { DEFINED_RANDOM_SEED } from '../../generated/seededRandom';

import * as inv from '../../common/inventory';
import { createTestHealthNPC } from '../npc/npcUtils/healthTestAi';
import { createDummyAI } from '../npc/npcUtils/dummyAI';
import { PathFinder } from '../npc/npcUtils/pathFinder';
import { createFollowNpc } from '../npc/npcUtils/followAI';
import { getNextToyOrExtra } from '../toys';
import { encodeIntractableInterface, INTERACTION_CLOSE } from '../../common/encoders/interactableEncoder';
import { createNpc } from '../npc/npcUtils/npcUtils';
import { decodeIntractableInterface } from '../../common/encoders/interactableDecoder';
import { wpnMeleeSledgehammer } from '../../common/weapons';
import { AutoChaserBehavior, AutoSpawnable, DeadlyChaseNPCAutoSpawnable } from '../npc/npcUtils/deadlyChaseNPCAutoSpawnable';
import * as weapons from '../../common/weapons';
import { DeadlyChaseNPCObservable, IDeadlyChaseNPCObservable } from '../npc/npcUtils/deadlyChaseNPCObservable';
import { setPonyState } from '../../common/entityUtils';
import { getRegionGlobal, getTile } from '../../common/worldMap';

const copyMainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'copy3.json'), 'utf8'));
const mainMapTiles = deserializeTiles(copyMainMapData.tiles);

const giveMethod = DEVELOPMENT || BETA ? giveBypassTrade : give;
function createCookieTable(x: number, y: number) {
	return entities.cookieTable(x, y + 0.5) as ServerEntity;
}

//function createCookieTable2(x: number, y: number) {
//	return entities.cookieTable2(x, y + 0.5) as ServerEntity;
//}

function createToyStash(x: number, y: number) {
	return [
		entities.giftPileSign(x, y - 0.1),
		createSign(x, y, 'Toy Stash', (_, client) => updateEntityOptions(client.pony, getNextToyOrExtra(client)), entities.sign),
	];
}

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

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	function addEntities(entities: ServerEntity[]) {
		return entities.map(add);
	}

	/*function addHolly(x: number, y: number) {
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
	*/

	add(entities.giftPile1(142.000, 149.000));
	add(entities.giftPile2(146.000, 149.000));
	add(entities.giftPile3(150.000, 149.000));
	add(entities.giftPile4(154.000, 149.000));
	add(entities.giftPile5(146.000, 154.000));
	add(entities.giftPile6(150.000, 154.000));
	add(entities.giftPileTree(27.531, 23.417));

	add(entities.tileTest(155, 43));
	add(entities.tileTest2(157, 43));
	//stable door

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	//aaaaaaaaaaaaaaaaaaaaaaaaaaaa

	//createLandmine(49.125, 18.625);
	//add(entities.landmineExplosion(155, 150));
	createLandmine(155, 150, map, add, remove);
	createLandmine(160, 150, map, add, remove);
	createLandmine(165, 150, map, add, remove);
	createLandmine(40,  36,  map, add, remove);
	createLandmine(120, 60,  map, add, remove);

	createDummyAI(120, 60, 'l test 1', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', map, add);
	createDummyAI(121, 61, 'l test 2', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', map, add);
	createDummyAI(122, 62, 'l test 3', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', map, add);
	createDummyAI(123, 63, 'l test 4', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', map, add);
	createDummyAI(124, 64, 'l test 5', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', map, add);
	createDummyAI(125, 65, 'l test 6', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', map, add);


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
			if (client.pony.options!.hold === entities.whiskey1.type) {
				add(bottle1);
				remove(drink);
				holdItem(client.pony, entities.bowlempty.type);
			} else if (client.pony.options!.hold === entities.bowlbottle1.type) {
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
		const newValue = client.money.get() + 100;
		client.money.set(newValue);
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
		add(createSign(x, y, '+100 caps 🍀', CHEATER, entities.signDonate));
	};
	// const addCHEATER2 = (x: number, y: number) => {
	// 	add(createSign(x, y, '+100 gifts 🎁', CHEATER2, entities.signDonate));
	// };
	addCHEATER(61.5, 22.5);
	//addCHEATER2(61.5, 24.5);


	const createInventoryTrader = (x: number, y: number) => {
		const trader = createTrade(x, y, map);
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

		const traderMethods = createTrade(x, y, map);

		const mappedEnum = {
			hat: 1,
			kick: 2,
			floor: 3,
			oc: 4,
		};

		const getAndOpenTrade = (client: IClient, inf = false) => {
			traderMethods.trader.message = `What can I give you today ${client.pony.name}`;
			traderMethods.trader.trades = [];
			if (hasHat) {
				traderMethods.trader.trades.push({
					type: TradeType.Custom, buyPrice: 100000, sellPrice: 0, id: mappedEnum.hat, name: `${obfuscatedName}'s Hat`
				});
			}
			traderMethods.trader.trades.push({

				type: TradeType.Custom, buyPrice: inf ? Number.MAX_SAFE_INTEGER : getCapsCounterClient(client) + 1, sellPrice: 0, id: mappedEnum.oc, name: `${obfuscatedName}'s OC`
			});
			traderMethods.trader.trades.push({
				type: TradeType.Custom, buyPrice: 1000, sellPrice: 0, id: mappedEnum.kick, name: `Kick`, entity: knife.type,
			});
			traderMethods.trader.trades.push({
				type: TradeType.Custom, buyPrice: 10000, sellPrice: 0, id: mappedEnum.floor, name: `Goto floor 3`
			});

			openClientTrade(client, traderMethods.trader);
		};

		traderMethods.trader.onTrade = (event) => {
			if (event.sell)
				return;

			const client = event.client;
			switch (event.trade.id) {
				case mappedEnum.oc:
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
				case mappedEnum.floor:
					client.interactableInterface(INTERACTION_CLOSE);
					goToMap(world, client, 'stable3', 'stableFloor3');
					return;
				case mappedEnum.kick:
					client.interactableInterface(INTERACTION_CLOSE);
					setTimeout(() => {
						world.kick(client, 'trade kick', LeaveReason.Custom, false, 'You paid me to kick you!');
					}, SECOND);
					return;
				case mappedEnum.hat:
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
					client.interactableInterface(INTERACTION_CLOSE);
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

	createInventoryTrader(42, 29);
	createCustomTrader(45, 29);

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

	// Creates different sized ponies
	const sizes = 10;
	let tx = 143;
	const ty = 140;
	for (let i = 0; i < sizes; i++) {
		const size = 0.5 + (i * 0.25);
		tx += 1 + size;
		const textDummy = createNpc(tx,ty, `Size ${size}`, 'IAf/AADapSD/1wD/pQA2W36/s04E/wR7AJIAEyFhABPwADAAMIAOCAYIBIAAgAQgoXaAAQQgBwAACAAIAA==');
		textDummy.options.size = size;
		add(textDummy);
	}

	//################################################## Giant code start
	const npcObserve: IDeadlyChaseNPCObservable = {};
	const npcObserveMinion: IDeadlyChaseNPCObservable = {};
	const giant = new DeadlyChaseNPCObservable({
		spawnables: [
			{
				name: 'Ghoulinch',
				info: 'ICBUq09oSgDapSAhKyFniziAlTcicR55ji90pUKNlEH+9dO3Jyf/+N57GBj/twWLAwMqjgQNRBkjdD97Ih768t4SWSLUz717Y0CDkjKCnjdynDp7gTJ3ZEKAij//9NsZfgXbAIoNIBSQQAgAwAABMYAJ+EAgoMAKAwoPMADzQDhAMEKBBIKEACoQABRwwBZhhhqUAhx8oZEESKAEpoGCZ6isxDBY88+KIq8AkAKwy02IYBEAAOCMFB14FCCR+AAgAFBCxXXXhAAGEAAQAA==',
				options: {
					size: 2,// Use power of 2. float will not look good on high settings
				}
			}
		],
		speed: 'walker',
	}, map, world, {
		onDespawnEntity: entities.dummyMirror,
		onKillEntity: 	entities.dummyMirror,
		onSpawnEntity: 	entities.dummyMirror,
		overrideHealth: 5000,
		healthScaleFactor: 5,
		damageScaleFactor: 0.5,
		weapons: [
			weapons.wpnMeleeNPCXmasTreeBig
		],
		dropItems: [
			{ inv: inv.invApple, chance: 100 },
			{ inv: inv.invApple, chance: 100 },
			{ inv: inv.invApple, chance: 100 },
			{ inv: inv.invApple, chance: 100 },
		],
	}, npcObserve);
	const deadmoroz = new DeadlyChaseNPCObservable({
		spawnables: [
			{
				name: 'Dead Moroz',
				info: 'IA+sz84gbNqx8v98np1Bc5hxnb3/pQC63vg+PIv96p5maK4xQ4xBSmtdba/37aF7AJIAdRAgPCACfgABIABoABYIBkhgWVlIAAdMAEfBsJqbJgAxGAGxQBiYhh3/8EUTmfAQxREEIAiAHFUREAABAADg',
			}
		],
		speed: 'sprinter',
	}, map, world, {
		onDespawnEntity: entities.dummyMirror,
		onKillEntity: 	entities.dummyMirror,
		onSpawnEntity: 	entities.dummyMirror,
		overrideHealth: 333,
		damageScaleFactor: 0.5,
		weapons: [
			weapons.wpnMeleeNPCXmasTree
		],
		dropItems: [
			{ inv: inv.invApple, chance: 100 },
			{ inv: inv.invApple, chance: 100 },
			{ inv: inv.invApple, chance: 100 },
			{ inv: inv.invApple, chance: 100 },
		],
	}, npcObserveMinion);
	const santaclaws = new DeadlyChaseNPCObservable({
		spawnables: [
			{
				name: 'Santa Claws',
				info: 'IA3PgoK5Kir/uLhvISH/pQD/6t2vXV396p5wHx9ZHyKGLjOUPT337aF7AJIAhRAgPCACfgAGAAaAASCAYQBIAAVIADZgQDxMyTABKMAKigC0xDDN3YIomZ0IQBAAAEAAKAA=',
			}
		],
		speed: 'sprinter',
	}, map, world, {
		onDespawnEntity: entities.dummyMirror,
		onKillEntity: 	entities.dummyMirror,
		onSpawnEntity: 	entities.dummyMirror,
		overrideHealth: 333,
		damageScaleFactor: 0.5,
		weapons: [
			weapons.wpnMeleeNPCXmasTree
		],
		dropItems: [
			{ inv: inv.invApple, chance: 100 },
			{ inv: inv.invApple, chance: 100 },
			{ inv: inv.invApple, chance: 100 },
			{ inv: inv.invApple, chance: 100 },
		],
	}, npcObserveMinion);
	world.aiController.add(giant);
	world.aiController.add(deadmoroz);
	world.aiController.add(santaclaws);
	const bossXY = point(106, 23);
	let active = false;
	// after 20 seconds of runtime the sign will start showing rubbish
	const rubbish = [ // Dunno I just thought it might be cool to have ¯\_(ツ)_/¯
		'HO HO HO',
		'Can you believe it guys? Christmas!',
		'-.-. -- -.-. ...-- -... ..-. ..-.',
		'This text is moving do damn fast',
		'The guy in the mall is a real Santa!',
		'Santa is thankful for the cookies and the milk',
		'Don\'t forget about the hard-working elves wrapping all the gifts!',
		'Yellow snow is NOT frozen lemonade',
		'Three stages of a man growing up: \n1. Enjoy Santa \n2. Don\'t believe in Santa \n3. Become Santa',
		'- . .-. -. -.-. --- -.. .',
		'I get coal under my tree each year, I wonder why.',
		'Go and ruin some kid\'s holiday, tell them the truth!',
		'.-. .- -- . -. --- --- -.. .-.. . ...',
		'Never gonna gift you coal and hurt you',
		'Who says "oh oh oh"? Santael Clauson',
		'Why is Rudolph\'s nose red? To signal the planes flying around to prevent collisions',
		'What do elves eat between their breaks? Santa-wiches',
		'What does Santa eat for breakfast? Mistle-toast',
		'DESTROY THE GHOULINCH',
		'STOP READING',
		'Screenshot is a great way to cheat the system',
		'... - .-. .. .--. . ...',
		'Bet you asked someone to provide all the text\nas it is too fast for you to read it',
		'(Ping-Pong works for the Santa)',
		'"Denying Santa should be made a federal crime" - Z',
		'(You) are on the naughty list'
	];
	const resetObserve = () => {
		delete npcObserve.onDeath;
		delete npcObserve.onDespawn;
		delete npcObserve.onHurt;
		active = false;
	};
	let nextMsg = 0;
	let nextJump = 0;
	const calculateDamage = (x1: number, y1: number, x2: number, y2: number) => {
		const range = 10;
		const distance = distanceXY(x1, y1, x2, y2);
		if (distance < range) {
			return Math.round((range - distance) * 10);
		}
		return 0;
	};

	const damageInRange = (x: number, y: number ,region: ServerRegion, deathLocale: string | number) => {
		const damagedClients: IClient[] = [];
		for (const client of region.clients) {
			if (!client.dead && !client.isSwitchingMap) {
				const dmg = calculateDamage(x, y, client.pony.x, client.pony.y);
				if (dmg) {
					const newHealth = client.health.current - dmg;
					if (newHealth < 0) {
						killPlayer(client, deathLocale);
					} else {
						client.health.set(newHealth);
						damagedClients.push(client);
					}
				}
			}
		}
		for (const killable of map.killable) {
			if (giant.npc && (killable) !== giant.npc as unknown as KillableServerEntity) {
				const dmg = calculateDamage(x, y, killable.x, killable.y);
				if (dmg) {
					killable.healthHandler.set(killable.healthHandler.current - dmg);
				}
			}
		}
		return damagedClients;
	};
	const animateShake = async (clients: IClient[]) =>  {
		const levels = [4, /*3, 2, 1,*/ 0];
		for (let i = 0; i < levels.length; i++) {
			const level = levels[i];
			for (const client of clients) {
				const option = { shaking: level };
				if (!client.dead && !client.offline && !client.isSwitchingMap){
					updateEntityOptions(client.pony, option);
				}
			}
			await delay(SECOND * 2);
		}
	};

	const jump = () => {
		if (giant.npc && giant.npc.region && giant.npc.region.clients.length) {
			// Do not jump while in water
			const tile = getTile(map, giant.npc.x, giant.npc.y);
			if (tile === TileType.Water || tile === TileType.WalkableWater ||
				tile === TileType.SewerWater || tile === TileType.StableWater ||
				tile === TileType.SwampWater) {
				nextJump = -random(2, 7);
				return;
			}
			giant.suspend(); // suspending AI
			effectEntity(entities.npcAttackJumping(giant.npc.x, giant.npc.y), map, world, SECOND); // before jump entity
			updateEntityState(giant.npc, setPonyState(giant.npc.state, EntityState.PonyJumping));
			setTimeout(() => {
				effectEntity(entities.npcAttackLanding(giant.npc.x, giant.npc.y), map, world, SECOND); // after jump entity
				const dmgc = damageInRange(giant.npc.x, giant.npc.y, getRegionGlobal(map, bossXY.x, bossXY.y), 'You got stumped');
				animateShake(dmgc);
				const restore = breakTilesInRadius(giant.npc.x, giant.npc.y, 7, {
					[TileType.Ice]: {
						replacerTile: TileType.Water,
						effect: entities.poof, // ice breakage effect
					},
					[TileType.SnowOnIce]: {
						replacerTile: TileType.Water,
						effect: entities.poof, // eh?
					},
					[TileType.Grass]: {
						replacerTile: TileType.Dirt,
						effect: entities.npcAttackLandingSnowCrash,
					},
					[TileType.Grass2]: {
						replacerTile: TileType.Dirt,
						effect: entities.npcAttackLandingSnowCrash,
					}
				}, map, world);
				setTimeout(async() => {
					// restoration code
					while(!restore(32)) { // how many tile should it restore each "tick"
						await delay(250); // delay of each "tick"
					}
				}, SECOND * 5);

				updateEntityState(giant.npc, setPonyState(giant.npc.state, EntityState.PonyStanding));
				setTimeout(() => {
					for (const client of dmgc) {
						updateEntityOptions(client.pony, { shaking: 0 });
					}
					giant.resume();  // resuming ai AI
					nextJump = -random(2, 7);
				}, SECOND * 0.25);
			}, SECOND);
		} else  {
			nextJump = -random(2, 7);
		}
	};

	createCountDownSign(bossXY.x, bossXY.y, 30, map, world, async (obj) => {
		if (obj.entity.region!.clients.length === 0) {
			obj.reset();
			return;
		}
		if (!giant.handleAutoSpawn(106, 23)) {
			obj.reset();
			return;
		}
		effectEntity(entities.landmineExplosion(106, 23), map, world, SECOND);
		damageInRange(bossXY.x, bossXY.y, getRegionGlobal(map, bossXY.x, bossXY.y), 'You died on giant spawn');
		active = true;
		world.setTime(0); // settings time
		world.setWeather(Weather.Snow); // Changing weather
		obj.setText('Oh no');

		nextMsg = -20;
		await delay(SECOND);
		npcObserve.onDeath = () => {
			active = false;
			resetObserve();
			obj.reset();
			world.setWeather(Weather.None);
		};
		npcObserve.onDespawn = () => {
			active = false;
			resetObserve();
			obj.reset();
			obj.setTime(10);
		};

	}, (obj, delta) => {
		if (active) {
			nextJump += delta;
			if (nextJump > 5) {
				jump();
				nextJump = -999;
			}
			nextMsg += delta;
			if (nextMsg > 0.5) {
				obj.setText(sample(rubbish)!); // idk why I did this
				nextMsg = 0;
			}
		}
	});
	//################################################## Giant code end

	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.top = 6 && 36;

	if (wallController.toggleWall) {
		for (let x = 5; x < 9; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior2);
		}
		for (let x = 9; x < 13; x++) {
			wallController.toggleWall(x, 6, true, WallType.Interior3);
		}
		for (let x = 13; x < 17; x++) {
			wallController.toggleWall(x, 6, true, WallType.Rusty);
		}
		for (let x = 44; x < 46; x++) {
			wallController.toggleWall(x, 36, true, WallType.Stable);
		}
	}
	add(entities.medkitGround1(44.5, 38));
	add(entities.medkitGround2(45.5, 38));
	add(entities.medkitWall1(44.5, 36.125));
	add(entities.medkitWall2(45.5, 36.125));

	add(entities.roadblock1 (113, 53.25));
	add(entities.poolcue (117.25, 52)).interact = giveMethod(entities.poolcueheld.type);
	add(entities.dartswall1 (117, 51));
	add(entities.pooltable (114, 50));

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


	add(createSign(41, 22, 'Test area #1', (_, client) => teleportTo(client, 25, 65)));
	add(createSign(42, 22, 'Test area #2', (_, client) => teleportTo(client, 30, 124)));
	add(createSign(51, 38, 'Seeded random test', (_, client) => {
		const randomOne = a.randomInteger(10, 200) ;
		const randomTwo = b.randomInteger(10, 200) ;
		const workingMessage = randomOne === randomTwo ? ': seeded randomizer is working!' : ': seeded randomizer is NOT working!';
		saySystem(client, `Seeded random ${DEFINED_RANDOM_SEED} ? ${randomOne} === ${randomTwo} ${workingMessage}`);
	}));

	add(entities.flare1 (41, 22.25));

	add(createSignWithText(48.5, 24.5, 'Jail', `Jail`, entities.sewerSign));
	add(entities.trigger3x3(48.5, 22)).trigger = (_, client) => goToMap(world, client, 'jail');

	add(createSignWithText(62.5, 24.5, 'Main map', `Main map`, entities.sewerSign));
	add(entities.trigger3x3(62.5, 22)).trigger = (_, client) => goToMap(world, client, 'main', 'test');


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
	add(createLadder(111, 111, 'waaaaaaaaaaa', (_, client) => goToMap(world, client, 'secondmap', 'tower1down')));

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

	add(entities.barrelburied2 (96.125, 67));

	if (DEVELOPMENT) {

		//add(entities.winebarrel1(57.5, 120));
		//add(entities.winebarrel2(60, 120));

		const boxOfTests = add(entities.boxTests(66, 125));
		setEntityName(boxOfTests, 'Box of misc!');

		add(entities.particlesRadiation2(64, 133));

		add(entities.tenttop(70, 27));
		add(entities.tentbottom(67.8125, 24.917));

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

	if (isHalloween) {
		//const donateX = 64, donateY = 79;
		//add(createSign(donateX, donateY, 'Donate Mint-Als', donateCandy, entities.signDonate));
		//add(entities.box(donateX + 0.1, donateY + 1.2)).interact = donateCandy;

		add(entities.jackoOn(132.69, 108.79));

		addGhost(149.84, 100.58, 1);

		createEyes(137.22, 112.27);
		addJackoLanternSpot(165.00, 95.00);
	}

	if (isChristmas) {
		addEntities(createToyStash(103.87, 86.12));

		//const donateX = 64, donateY = 79;
		//add(createSign(donateX, donateY, 'Donate gifts', donateGift, entities.signDonate));

		const xmasTreeY = 49.5, xmasTreeX = 40.25;
		addXmasTree(33 + xmasTreeX, 24 + xmasTreeY);
		add(entities.giftPilePine(33 + xmasTreeX, 24.5 + xmasTreeY));
		add(createCookieTable(32.7 + xmasTreeX, 26.5 + xmasTreeY));
	}

	// donation spot
	//add(createSign(62.00, 78.00, 'Donate eggs', donateEgg, entities.signDonate));
	//add(entities.barrel(62.15, 78.87)).interact = donateEgg;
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

	map.flags |= MapFlags.EdibleGrass | MapFlags.EnableMelee;

	// spawns

	map.spawnArea = rect(55, 22, 3, 3);

	map.spawns.set('harbor', rect(5.2, 72.2, 3.4, 2.6));

	map.spawns.set('lake', rect(134, 68, 2, 1));
	map.spawns.set('bridge', rect(107, 37, 2, 2));
	map.spawns.set('forest', rect(105, 91, 3, 3));
	map.spawns.set('graveyard', rect(146, 101, 3, 3));
	map.spawns.set('pumpkins', rect(71, 125, 3, 3));

	map.spawns.set('center', rect(74, 74, 2, 2));
	map.spawns.set('topleft', rect(17, 10, 3, 3));
	map.spawns.set('topright', rect(131, 17, 3, 3));
	map.spawns.set('bottomleft', rect(17, 149, 3, 3));
	map.spawns.set('bottomright', rect(154, 140, 3, 3));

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

	add(entities.terminal1down(57, 39));
	add(entities.terminal1up(58, 39));
	add(entities.terminal1left(59, 39));
	add(entities.terminal1right(60, 39));
	add(entities.terminalStableOnline(61, 39));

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

	add(entities.collider3x1(110, 36));
	add(entities.collider3x1(110, 39));

	// pier
	add(createSignWithText(25.90625, 83.5, 'Party Island',
		`Hop on the boat to travel to an island, that is unique to your party`));


	add(createSignWithText(70.5, 70.5, 'Ashes Town', '      Ashes Town\n[under construction]', entities.sign));

	addEntities(createToyStash(30, 36));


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

	add(createSign(26, 36, 'Rose sign', giveMethod(entities.rose.type, `Here's your rose!`), entities.sign));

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

		add(createSign(62.7, 58.2, 'Jack-o-Lanterns', giveMethod(entities.jackoLanternOn.type, 'Have a lantern'), entities.signDebug));
		add(createSign(62.7, 60.2, 'Pickable objects', (_, client) => holdItem(client.pony, sample(objects)!), entities.signDebug));
	}

	// new added on Halloween
	addEntities(entities.tree4(155.18, 100.04, 1));
	addEntities(entities.tree4(144.97, 96.25, 0));
	addEntities(entities.tree(153.60, 99.54, 2));
	addEntities(entities.pine(157.50, 96.79, 0));
	add(entities.treeStump1(158.03, 110.12));
	add(entities.treeStump1(158.75, 112.91));
	add(entities.treeStump2(157.00, 111.50));

	// river
	add(entities.waterRock1(114.06, 1.96));
	add(entities.waterRock1(112.13, 17.92));
	add(entities.waterRock1(112.84, 28.38));
	add(entities.waterRock1(111.66, 35.75));
	add(entities.waterRock11(111.34, 12.25));
	add(entities.waterRock11(110.59, 39.75));

	// river+lake

	add(entities.waterRock1(105.63, 50.92));
	add(entities.waterRock4(143.91, 50.42));
	add(entities.waterRock5(137.81, 59.13));
	add(entities.waterRock8(128.75, 75.00));
	add(entities.waterRock7(140.59, 73.54));
	add(entities.waterRock10(140.94, 73.67));
	add(entities.waterRock8(140.59, 74.08));

	// bottom lake
	add(entities.waterRock1(95.34, 148.83));
	add(entities.waterRock2(98.56, 150.54));
	add(entities.waterRock3(95.44, 151.63));
	add(entities.waterRock4(95.75, 151.58));
	add(entities.waterRock5(92.44, 150.67));
	add(entities.waterRock6(92.72, 150.92));
	add(entities.waterRock8(92.75, 150.50));
	add(entities.waterRock9(98.81, 150.96));
	add(entities.waterRock10(98.41, 150.92));
	add(entities.waterRock4(95.03, 149.00));

	// forest puddle
	add(entities.waterRock5(140.44, 122.71));
	add(entities.waterRock4(140.13, 122.67));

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

	add(entities.kuler(115, 54));

	tent1brownshort(19, 15, add);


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
			if (client.pony.options!.hold === entities.key1test.type) {
				teleportTo(client, 15.5, 52);
			}
		};
	};
	key1(15, 52.959);
	add(entities.key1test (17.5, 54)).interact = giveMethod(entities.key1test.type);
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
			if (client.pony.options!.hold === entities.key1test.type) {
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

		addEntities(createDirectionSign(24.86, 9.98, {
			r: 1,
			e: [toBridge, toMines, toLake],
			s: [toHarbor, toPineForest],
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

		addEntities(createDirectionSign(78.41, 96.46, {
			w: [toTownCenter, toHarbor],
			e: [toForest, toLake],
			s: [toPumpkinFarm, toPineForest],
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
	ctrls.push(new ctrl.CollectableController(world, map, apples, 8, pickEntity));
	ctrls.push(new ctrl.CollectableController(world, map, otherFruits, 3, pickEntity));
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

	// if (!DEVELOPMENT || DEVELOPMENT) {
	// 	ctrls.push(new ctrl.FlyingCritterController(
	// 		world, map, entities.bat, 2, 20, () => isNightTime(world.time)));
	// 	ctrls.push(new ctrl.FlyingCritterController(
	// 		world, map, entities.firefly, 1, 40, () => world.season !== Season.Winter && isNightTime(world.time)));
	// 	ctrls.push(new ctrl.FlyingCritterController(
	// 		world, map, entities.spritebot, 1.5, 3, () => world.season !== Season.Winter ));
	// }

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

	add(entities.bedBunk1Left(66, 18));
	add(entities.bedBunk2Left(70, 18));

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

	add(entities.barrel(54, 9));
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
	add(entities.barrel1yellow(60, 9));

	spawnGhoul({
		points: [
			point(71.47, 6.58),
			point(71.5, 10.46),
			point(69.88, 11.79),
			point(66.75, 11.75),
			point(64.44, 9),
			point(64.91, 6.54),
			point(66.94, 4.92),
			point(69.97, 4.88),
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

	add(entities.radiosetFull(55, 18));
	add(entities.radiosetNoClicker(56, 18));
	add(entities.radiosetMic(57, 18));
	add(entities.radiosetNoSpeaker(58, 18));
	add(entities.radiosetRadio(59, 18));
	add(entities.radiosetMicOnly(60, 18));
	add(entities.radio2(61, 18));

	add(entities.wpnMouthMeleeSwing1Blue(79.000, 25.000));
	add(entities.wpnMouthMeleeSwing1Brown(80.000, 25.000));
	add(entities.wpnMouthMeleeSwing1Gray(81.000, 25.000));
	add(entities.wpnMouthMeleeSwing1Gray2(82.000, 25.000));
	add(entities.wpnMouthMeleeSwing1Gray3(83.000, 25.000));
	add(entities.wpnMouthMeleeSwing1Purple(84.000, 25.000));
	add(entities.wpnWouthMeleeSwing1Red(85.000, 25.000));
	add(entities.wpnMouthMeleeSwing1Wood(86.000, 25.000));
	//add(entities.wpn_mouth_meleeSwing1_blue1(87, 25.000));
	//add(entities.wpn_mouth_meleeSwing1_blue2(88, 25.000));

	add(createSignWithText(46, 7, 'Ancient relic', `Some of the post-war historians theorize that coal and gemstone monopoly tensions, Second Sister becoming the sole ruler of the pony land and the Littlehorn Valley Massacre were not the main reasons of balefires being launched, and that discovery of this specific artifact was, in fact, the actual cause for annihilation of the world.`, entities.ihatecornsyrup));

	createDummyAI(50, 8, 'Tester', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', map, add, 5000);

	createDummyAI(50, 12, 'Tester2', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', map, add);


	// Sample obsticales
	add(entities.barrel1blue(85.250, 93.417));
	add(entities.barrel1blue(85.219, 94.417));
	add(entities.barrel1blue(85.344, 95.333));
	add(entities.barrel1blue(85.250, 96.333));
	add(entities.barrel1blue(85.094, 97.125));
	add(entities.barrel1blue(85.125, 98.042));
	add(entities.barrel1blue(85.250, 99.000));
	add(entities.barrel1blue(85.219, 100.292));
	add(entities.barrel1blue(85.188, 101.542));
	add(entities.barrel1blue(85.125, 102.292));
	add(entities.barrel1blue(85.219, 103.083));
	add(entities.barrel1blue(86.125, 92.708));
	add(entities.barrel1blue(87.344, 92.958));
	add(entities.barrel1blue(88.469, 93.000));
	add(entities.barrel1blue(89.719, 93.250));
	add(entities.barrel1blue(90.406, 97.042));
	add(entities.barrel1blue(90.375, 97.792));
	add(entities.barrel1blue(90.469, 98.250));
	add(entities.barrel1blue(90.406, 99.083));
	add(entities.barrel1blue(90.313, 99.750));
	add(entities.barrel1blue(90.281, 100.708));
	add(entities.barrel1blue(90.188, 102.083));
	add(entities.barrel1blue(90.188, 103.292));
	add(entities.barrel1blue(90.219, 104.042));
	add(entities.barrel1blue(90.250, 105.167));
	add(entities.barrel1blue(83.969, 102.833));
	add(entities.barrel1blue(83.000, 102.167));
	add(entities.barrel1blue(82.250, 100.583));
	add(entities.barrel1blue(81.750, 99.167));
	add(entities.barrel1blue(82.281, 101.250));
	add(entities.barrel1blue(81.406, 99.417));
	add(entities.barrel1blue(76.000, 101.250));
	add(entities.barrel1blue(76.500, 102.625));
	add(entities.barrel1blue(76.656, 103.125));
	add(entities.barrel1blue(77.000, 103.625));
	add(entities.barrel1blue(78.313, 104.833));
	add(entities.barrel1blue(78.500, 104.958));
	add(entities.barrel1blue(80.625, 105.625));
	add(entities.barrel1blue(81.188, 105.750));
	add(entities.barrel1blue(82.969, 106.417));
	add(entities.barrel1blue(83.906, 106.500));
	add(entities.barrel1blue(84.875, 106.500));
	add(entities.barrel1blue(86.188, 106.583));
	add(entities.barrel1blue(87.563, 106.500));
	add(entities.barrel1blue(88.000, 106.375));
	add(entities.barrel1blue(89.094, 106.125));
	add(entities.barrel1blue(89.781, 105.833));
	add(entities.barrel1blue(89.969, 105.750));
	add(entities.barrel1blue(86.250, 106.583));
	add(entities.barrel1blue(86.750, 106.375));
	add(entities.barrel1blue(84.969, 106.292));
	add(entities.barrel1blue(81.250, 106.083));
	add(entities.barrel1blue(81.875, 106.000));
	add(entities.barrel1blue(79.469, 105.292));
	add(entities.barrel1blue(77.156, 104.000));
	add(entities.barrel1blue(77.375, 104.000));
	add(entities.barrel1blue(90.250, 102.542));
	add(entities.barrel1blue(90.500, 101.208));
	add(entities.barrel1blue(90.781, 93.292));
	add(entities.barrel1blue(91.594, 93.292));
	add(entities.barrel1blue(92.344, 93.250));
	add(entities.barrel1blue(93.906, 93.792));
	add(entities.barrel1blue(93.188, 93.750));
	add(entities.barrel1blue(94.031, 94.625));
	add(entities.barrel1blue(94.625, 95.333));
	add(entities.barrel1blue(95.031, 96.125));
	add(entities.barrel1blue(95.188, 96.792));
	add(entities.barrel1blue(95.375, 97.375));
	add(entities.barrel1blue(95.813, 98.417));
	add(entities.barrel1blue(95.906, 98.667));
	add(entities.barrel1blue(95.656, 97.958));
	add(entities.barrel1blue(96.531, 99.208));
	add(entities.barrel1blue(97.063, 99.792));
	add(entities.barrel1blue(97.406, 100.375));
	add(entities.barrel1blue(97.906, 101.000));
	add(entities.barrel1blue(98.563, 101.542));
	add(entities.barrel1blue(98.750, 101.917));
	add(entities.barrel1blue(99.563, 102.875));
	add(entities.barrel1blue(100.219, 103.125));
	add(entities.barrel1blue(100.594, 103.542));
	add(entities.barrel1blue(101.500, 104.083));
	add(entities.barrel1blue(102.094, 104.375));
	add(entities.barrel1blue(102.875, 104.542));
	add(entities.barrel1blue(103.219, 104.833));
	add(entities.barrel1blue(99.156, 102.500));
	add(entities.barrel1blue(103.688, 104.958));
	add(entities.barrel1blue(104.563, 105.208));
	add(entities.barrel1blue(91.375, 102.833));
	add(entities.barrel1blue(75.563, 102.208));
	add(entities.barrel1blue(73.813, 102.333));
	add(entities.barrel1blue(74.313, 102.042));
	add(entities.barrel1blue(73.063, 102.583));
	add(entities.barrel1blue(72.438, 103.208));
	add(entities.barrel1blue(71.719, 103.958));
	add(entities.barrel1blue(71.094, 104.917));
	add(entities.barrel1blue(70.406, 105.750));
	add(entities.barrel1blue(69.688, 106.708));
	add(entities.barrel1blue(69.156, 107.583));
	add(entities.barrel1blue(68.531, 108.875));
	add(entities.barrel1blue(66.250, 111.167));
	add(entities.barrel1blue(65.969, 112.042));
	add(entities.barrel1blue(67.719, 109.292));
	add(entities.barrel1blue(67.125, 110.250));
	add(entities.barrel1blue(66.875, 110.792));
	add(entities.barrel1blue(69.125, 106.458));
	add(entities.barrel1blue(68.844, 108.000));
	add(entities.barrel1blue(67.781, 109.667));
	add(entities.barrel1blue(66.594, 111.167));
	add(entities.barrel1blue(65.906, 111.958));
	add(entities.barrel1blue(65.063, 112.667));
	add(entities.barrel1blue(64.375, 113.583));
	add(entities.barrel1blue(62.750, 115.000));
	add(entities.barrel1blue(62.656, 115.083));
	add(entities.barrel1blue(63.906, 113.833));
	add(entities.barrel1blue(63.344, 114.667));
	add(entities.barrel1blue(90.344, 104.667));
	add(entities.barrel1blue(71.313, 104.167));
	add(entities.barrel1blue(85.063, 100.708));
	add(entities.barrel1blue(85.219, 99.375));
	add(entities.barrel1blue(92.281, 102.708));
	add(entities.barrel1blue(93.188, 102.000));
	add(entities.barrel1blue(94.094, 101.292));
	add(entities.barrel1blue(95.094, 101.917));
	add(entities.barrel1blue(96.063, 103.208));
	add(entities.barrel1blue(95.469, 102.542));
	add(entities.barrel1blue(96.219, 103.875));
	add(entities.barrel1blue(96.219, 104.417));
	add(entities.barrel1blue(96.625, 106.083));
	add(entities.barrel1blue(96.656, 106.542));
	add(entities.barrel1blue(96.656, 107.083));
	add(entities.barrel1blue(96.656, 107.625));
	add(entities.barrel1blue(96.625, 107.958));

	add(entities.meter(86.1875, 20.125));

	add(entities.fence1(84.813, 116.417));

	if (DEVELOPMENT) {
		const from = point(86, 113);
		const to = point(77, 99);
		const pathFinder = new PathFinder(map, from, to);
		const fromEt = entities.appleGreen(from.x, from.y);
		const toEt = entities.apple(to.x, to.y);

		const sign = createSign(75, 98, 'find path', async () => {
			pathFinder.find();
			for (const {x, y} of pathFinder.trace()) {
				add(entities.apple(x, y));
			}
		});

		createFollowNpc(100, 116, 'Follower', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', map, world);

		add(fromEt);
		add(toEt);
		add(sign);

		const spawnable: AutoSpawnable = {
			spawnables: [
				// add as many varianats as you want
				{
					name: 'ATTACKER',
					info: 'IBxcSFaLPj59YGBxOjl3NDRYKipYbpZPSC5ZKiqLeSxYOztOKipNSkRRRy1GIDIzAABONDRVP0liUWRoWnFwZIChblqFSUlZMjJxOTm+h26udVuWY0u7AJ4VBBAACUIBAHJABPwAASaEhTQAAeOAcIBBfEwQhKS0AFIwUFsXFADUkTBzkphhI5MBsA8AQQJQDRhBOIAcBlIM6VEkLG18IYAznQAa3rQAa5vQAA5vQAA5vQA=',
					expression: {
						left: Eye.Angry2,
						right: Eye.Angry2,
						leftIris: Iris.Forward,
						rightIris: Iris.Forward,
						muzzle: Muzzle.Frown,
						extra: ExpressionExtra.None,
					}
				}
			],
			automaticArea: rect(140, 60, 10, 10),
			spawnSafe: point(150, 70), // Provide area where entity can saifly spawn in case if it fails to find spawn point
			triggerSafe: point(150, 70), // Provide area where an fallback trigger can saifly apear in case if it fails to find spot for trigger point
			speed: 'walker' // declare speed "sprinter" or "walker"
		};

		const behaviour: AutoChaserBehavior = {
			onDespawnEntity: entities.enemyDespawn, // in case if it gets stuck it will despawn
			onKillEntity: 	entities.enemyDeath,
			onSpawnEntity: 	entities.landmineExplosion,
			weapons: [wpnMeleeSledgehammer],
			dropItems: [
				{ inv: inv.invMeatStickEmpty, chance: 100 }
			], // optional
			//overrideHealth: 250, // Override max health
			//overrideDamage: 1,
			damageScaleFactor: 10, // damage = (TOTAL_PLAYER_ON_MAP * DAMAGE_FACTOR) + OVERRIDE_DAMAGE or WEAPON DAMAGE; MAX 90
			healthScaleFactor: 0.7, // maxHealth = (TOTAL_PLAYER_ON_MAP * HEALTH_FACTOR) + OVERRIDE_HEALH or DEFAULT_MAX_HEALTH; MAX 1000
			// overrideDamage: 99, // You can make it overpowered (still takes distance and randomnes into account);
			respawnTime: 1000,
			overrideHealth: 250,
			additionalDamage: 15,
		};
		const dc = new DeadlyChaseNPCAutoSpawnable(spawnable, map, world, behaviour);

		// Ignore this function this is for faking player count in dev
		const copy = dc.activate;
		dc.activate = () => {
			const fakePlayerCount = 1000;
			copy.apply(dc, [() => fakePlayerCount]); // Mocking player count function
		};

		world.aiController!.add(dc);


		const spawnable2: AutoSpawnable = {
			...spawnable,
			speed: 'walker',
			automaticArea: rect(130, 23, 5, 5),
		};

		const spawnable3: AutoSpawnable = {
			...spawnable,
			speed: 'walker',
			automaticArea: rect(164, 41, 15, 15),
		};

		const beahaviour2: AutoChaserBehavior = {
			...behaviour,
			dropItems: [
				// All chance should have sum 100
				{ inv: inv.invApple, chance:  20 },
				{ inv: inv.invGrape, chance:  20 },
				{ inv: inv.invOrange, chance: 30 },
				{ inv: inv.invKnife, chance: 20, amount: 10 },
				{ inv: inv.invKnife, chance: 10, amount: 20 },
			],
			overrideDamage: 1,
			overrideHealth: 1,
		};


		// SELF TRADE TESTCODE:  This is test code do not attempt copy and reuse!
		if (DEVELOPMENT) {
			// Self trading will fail becuse of the fake data being feed to a client which is resulting in hash miscalulcation!
			const selfTrade = createNpc(67, 32 , 'Self trade', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', {
				interact: {
					fn: (client) => {
						selfTrade.infoSafe = client.pony.infoSafe;
						selfTrade.info = client.pony.info;
						selfTrade.encryptedInfoSafe = client.pony.encryptedInfoSafe;
						const region = selfTrade.region;
						if (region) {
							const update: EntityUpdateBase ={
								entity: selfTrade,
								flags: UpdateFlags.State | UpdateFlags.Info
							};
							for (let i = 0; i < region.clients.length; i++) {
								pushUpdateEntityToClient(region.clients[i], update);
							}
						}
						const selfClient = new Proxy(client, {
							get(target, p) {
								switch (p) {
									case 'interactableInterface': {
										// send update to reconnected client insted of offline one
										return (buffer: any) => {
											const current = world.activeClients.getClientByTokenOrAccountId(client.accountId) || client;
											const selfBuffer = decodeIntractableInterface(buffer) as unknown as PlayerTradeIntractableInterface;
											selfBuffer.data.receiver = selfBuffer.data.sender;
											current.interactableInterface(encodeIntractableInterface(selfBuffer));
										};
									}
								}
								// @ts-ignore
								return target[p];
							}
						});
						const fakeClient = new Proxy(client, {
							get(target, p) {
								switch (p) {
									case 'accountId':
										return `s${target[p]}`;
									case 'interactableInterface': {
										return () => {};
									}
									case 'addNotification': {
										return target[p];
									}
									default:
										break;
								}
								// @ts-ignore
								if (typeof target[p] === 'function') return () => {	};
								// @ts-ignore
								return target[p];
							}
						});
						setTimeout(() => {
							world['playerTradeService'/* accesing private propery */].requestTrade(selfClient, fakeClient);
						});
					}
				}
			 });
			add(selfTrade);
		}
		world.aiController!.add(new DeadlyChaseNPCAutoSpawnable(spawnable2, map, world, beahaviour2));
		world.aiController!.add(new DeadlyChaseNPCAutoSpawnable(spawnable3, map, world, beahaviour2));


		if (DEVELOPMENT) {
			const xx = 57;
			const yy = 140;
			const max = 10;
			const step = 0.5;
			for (let x = xx; x < xx + max; x += step) {
				for (let y = yy; y < yy + max; y += step) {
					createTestHealthNPC(x, y, 'Health', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', add);
				}
			}

			add(entities.trigger4x4(146, 140)).trigger = (_, client) => {
				client.health.set(1);
			};
		}
	}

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
