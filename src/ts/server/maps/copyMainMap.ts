import * as fs from 'fs';
import { sample, random } from 'lodash';
import { pathTo } from '../paths';
import { World, goToMap } from '../world';
import { createServerMap, deserializeMap, snapshotTiles, setTile, lockTile } from '../serverMap';
import { TileType, Season, MapType, WallType, Holiday, MessageType, ServerFlags, MapFlags, LeaveReason, EntityFlags,
	EntityState, Point, TradeType, UpdateFlags, ExpressionExtra, Eye, Iris, Muzzle, PlayerTradeIntractableInterface } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import {
	addSpawnPointIndicators, createDirectionSign, /*checkNotCollecting,*/ pickGift, checkLantern,
	pickCandy, pickCap, createDogBright, createLandmine, convertToKillable
} from './utils/mapUtils';
import {
	electrostation, antennae, farmbarn, house3, house4, house5, house6, tent2blue, tent2brown, tent2green, tent1greenlong, tent1bluelong, tent1brownlong, tent1greenshort, tent1blueshort, tent1brownshort, placeInColumn, placeInRow, train, cargoV, cargoH,
} from '../mapBuildings';
import {
	createWhiteFence, createBarberedFence, createSign, createSignWithText, /*createAddLight,*/
	boopLight, /* createBoxOfLanterns,*/ giveBypassTrade, give
} from '../controllerUtils';
import { ServerEntity, IClient, ServerMap, NPC, EntityUpdateBase } from '../serverInterfaces';
import { logger } from '../logger';
import { getEntityTypeName, GhostAnimation, DogDarkAnimation, SignIcon, knife } from '../../common/entities';
import { holdItem, teleportTo } from '../playerUtils';
import { hasFlag, point } from '../../common/utils';
import { saySystem, sayToAll, sayToClientTest } from '../chat';
import { MINUTE, SECOND } from '../../common/constants';
import { setEntityName, updateEntityOptions, setEntityAnimation, updateEntityState, updateEntityVelocity, pushUpdateEntity, pushUpdateEntityToClient } from '../entityUtils';
import { toWorldX } from '../../common/positionUtils';
import { deserializeTilesFromString } from '../../common/compress';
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
import { getNextToyOrExtra } from '../toysServer';
import { encodeIntractableInterface, INTERACTION_CLOSE } from '../../common/encoders/interactableEncoder';
import { createNpc } from '../npc/npcUtils/npcUtils';
import { decodeIntractableInterface } from '../../common/encoders/interactableDecoder';
import { wpnMeleeSledgehammer } from '../../common/weapons';
import { AutoChaserBehavior, AutoSpawnable, DeadlyChaseNPCAutoSpawnable } from '../npc/npcUtils/deadlyChaseNPCAutoSpawnable';
import * as weapons from '../../common/weapons';
import { GiantProperties, GiantAI } from '../npc/npcUtils/giantAI';
import { ChaserBehavior } from '../npc/npcUtils/deadlyChaseNPCCore';
import { createRewardWithGifts } from '../npc/npcUtils/giftReward';

const copyMainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'copy3.json'), 'utf8'));
const mainMapTiles = deserializeTilesFromString(copyMainMapData.tiles);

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

	createInventoryTrader(31, 20);
	createCustomTrader(34, 20);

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
	const customNpcs: NPC[]  = [];
	for (let i = 0; i < sizes; i++) {
		const size = 0.5 + (i * 0.25);
		tx += 1 + size;
		const customNpc = createNpc(tx,ty, `Size ${size}`, 'IAf/AADapSD/1wD/pQA2W36/s04E/wR7AJIAEyFhABPwADAAMIAOCAYIBIAAgAQgoXaAAQQgBwAACAAIAA==');
		customNpc.options.size = size;
		add(customNpc);
		customNpcs.push(customNpc);
	}
	const dummyUpdater = add(entities.dummy(143, 140));
	let d = 0;
	dummyUpdater.serverUpdate = (delta) => {
		if (dummyUpdater.region?.clients.length) {
			d += delta;
			if (d > 5) {
				d = 0;
				for (const npc of customNpcs) {
					sayToAll(npc, 'Test', 'Test', MessageType.NPC, {});
				}
			}
		}
	};

	//################################################## Giant code start
	const grinch = false;
	if (grinch && DEVELOPMENT) {
		const restrictedAreas = rect(123, 30, 10, 10);
		[
			world.addEntity(entities.devPoleGreen(restrictedAreas.x, restrictedAreas.y), map),
			world.addEntity(entities.devPoleGreen(restrictedAreas.x + restrictedAreas.w, restrictedAreas.y), map),
			world.addEntity(entities.devPoleGreen(restrictedAreas.x, restrictedAreas.y + restrictedAreas.h), map),
			world.addEntity(entities.devPoleGreen(restrictedAreas.x + restrictedAreas.w, restrictedAreas.y + restrictedAreas.h), map),
		].forEach(e => setEntityName(e, 'Restricted area'));


		const behavior: ChaserBehavior = {
			onDespawnEntity: entities.dummyMirror,
			onKillEntity: 	entities.dummyMirror,
			onSpawnEntity: 	entities.dummyMirror,
			overrideHealth: 5000,
			healthScaleFactor: 5,
			damageScaleFactor: 0.5,
			killableConfig: {
				hitboxRadius: 3,
				landmineImmunity: true,
			} ,
			weapons: [
				weapons.wpnMeleeNPCXmasTreeBig
			],
			dropItems: [
				{ inv: inv.invGift, chance: 30 },
				{ inv: inv.invGiftWeapons, chance: 70 },
			],
		};

		const behaviorAdditionalEnemies: ChaserBehavior = {
			onDespawnEntity: entities.dummyMirror,
			onKillEntity: 	entities.dummyMirror,
			onSpawnEntity: 	entities.dummyMirror,
			overrideHealth: 100,
			healthScaleFactor: 5,
			damageScaleFactor: 0.5,
			killableConfig: {
				hitboxRadius: 3,
				landmineImmunity: true,
			} ,
			weapons: [
				weapons.wpnMeleeNPCXmasTree
			],
			dropItems: [
				{ inv: inv.invGift, chance: 50 },
				{ inv: inv.invGiftWeapons, chance: 50 },
			],
		};

		const giantProps: GiantProperties = {
			propsAI: {
				behavior,
				spawnable: {
					spawnables: [{
						name: 'Ghoulinch',
						info: 'ICBUq09oSgDapSAhKyFniziAlTcicR55ji90pUKNlEH+9dO3Jyf/+N57GBj/twWLAwMqjgQNRBkjdD97Ih768t4SWSLUz717Y0CDkjKCnjdynDp7gTJ3ZEKAij//9NsZfgXbAIoNIBSQQAgAwAABMYAJ+EAgoMAKAwoPMADzQDhAMEKBBIKEACoQABRwwBZhhhqUAhx8oZEESKAEpoGCZ6isxDBY88+KIq8AkAKwy02IYBEAAOCMFB14FCCR+AAgAFBCxXXXhAAGEAAQAA==',
						options: { size: 2 },
						dialog: {
							dialogue: {
								dialogs: [
									{
										message: 'Santa isn\'t real!',
										type: MessageType.NPC,
									},
									{
										message: 'The gifts are from your parents',
										type: MessageType.NPC,
									},
									{
										message: 'Parents all over the world participate in the same conspiracy',
										type: MessageType.NPC,
									},
									{
										message: 'Santa in the mall is just a random dressed up guy',
										type: MessageType.NPC,
									},
									{
										message: 'Parents scare their kids with "coal gifts" to make them behave',
										type: MessageType.NPC,
									},
									{
										message: 'Milk is drank and cookies are eaten by your parents',
										type: MessageType.NPC,
									},
									{
										message: 'YOU ARE ON THE NAUGHTY LIST',
										type: MessageType.NPCRed,
									}
								],
								maxTime: 60,
								minTime: 15,
							},
						},
					}],
					speed: 'walker',
					doNotDespawn: true,
					restrictedAreas: [restrictedAreas]
				},
				dropItems: 64,
			},
			additionalNpc: [
				{
					behavior: behaviorAdditionalEnemies,
					spawnable: {
						spawnables:[{
							name: 'Dead Moroz',
							info: 'IBOsz84gbNqx8v9qh4ZBc5h5q8+b1f//pQC63vg+PIv96p5maK4xQ4xmZmY5OTlKYdhBSmtdba/37aHDApAJADqEAgDwgAn4AAJAANAAFggGSGUMc5AACEwAJ+DYKWphMADYgKA58HvhGAEYoAamIYSnOcIJWwEMSEIIQBEAOKkIQgAAQRRLWzgABAA=',
						}],
						doNotDespawn: true,
						speed:'sprinter'
					},
					x: 20,
					y: 41.
				},
				{
					behavior: behaviorAdditionalEnemies,
					spawnable: {
						doNotDespawn: true,
						spawnables:[{
							name: 'Santa Claws',
							info: 'IBLPgoK5Kir/uLjfrQ1vISHIgINmZmaamppqHiP/6t2vXV396p5wHx//AACGLjOUPT337aHAlAfZAIABMAYhQgEAeMAE/BABIABoAAsEA0QEMVDCQ6IYCnhABMkAKzAgFsa1qsAh3TAA0igB6YhhCMYwRRLWxCEAQgABIABAAKGAsoQASAA=',
						}],
						speed:'sprinter'
					},
					x: 125,
					y: 154.
				},
			],
			rewardOnDamage: createRewardWithGifts(200, world, map),
			// sign
			cooldownActivated: entities.npcGrinchSpawn2,
			cooldownSign: entities.npcGrinchSpawn1,

			bigCooldown: 30,
			smallCooldown: 15,
			rubbishText: {
				change: 0.5,
				text: [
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
				]
			}
		};

		const giantAi = new GiantAI(106, 23, world, map, giantProps);

		if (false) {
			giantAi.destroy();
		}
	}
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

	add(createSignWithText(68.5, 24.5, 'Main map 2', `Main map 2`, entities.sewerSign));
	add(entities.trigger3x3(68.5, 22)).trigger = (_, client) => goToMap(world, client, 'mainOld', 'cave');


	add(entities.chemlightBlue(53.75, 21));
	add(entities.chemlightBlue(58.75, 26));
	add(entities.chemlightGreen(53.75, 26));
	add(entities.chemlightGreen(58.75, 21));

	add(entities.farmhouseHouseRoof(91.5625, 30.8));
	add(entities.farmhouseHouse(91.5625, 37.55));
	add(entities.farmhouseKryltsoRoof(95.90625, 34));
	add(entities.farmhouseKryltsoPerila(95.90625, 34));
	add(entities.farmhouseKryltso(96.1875, 31.55));

	cargoV(100, 50, 'yellow', false, add);
	cargoV(106, 50, 'yellow', false, add);
	cargoV(112, 50, 'yellow', false, add);
	cargoV(118, 50, 'yellow', false, add);
	cargoV(100, 50, 'red', true, add);
	cargoV(106, 50, 'red', true, add);
	cargoV(112, 50, 'red', true, add);
	cargoV(118, 50, 'red', true, add);

	cargoH(118, 80, 'yellow', false, add);
	cargoH(118, 98, 'yellow', false, add);
	cargoH(126, 80, 'yellow', false, add);
	cargoH(126, 98, 'yellow', false, add);
	cargoH(118, 80, 'red', true, add);
	cargoH(118, 98, 'red', true, add);
	cargoH(126, 90, 'red', true, add);
	cargoH(126, 98, 'red', true, add);

	farmbarn(53, 66, add);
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

	tent1greenlong(4, 20, add);
	tent1bluelong(9, 20, add);
	tent1brownlong(14, 20, add);
	tent1greenshort(4, 26, add);
	tent1blueshort(9, 26, add);
	tent1brownshort(14, 26, add);

	tent2green(4, 33, add);
	tent2blue(9, 33, add);
	tent2brown(14, 33, add);

	add(entities.woodenfencediagonal1 (4, 16));
	add(entities.woodenfencediagonal2 (7, 16));

	add(entities.tenttop(31, 10));
	add(entities.tentbottom(28.8125, 7.917));

	add(entities.testobject1(24, 16));
	add(entities.testobject2(26, 16));
	add(entities.testobject3(28, 16));
	add(entities.testobject4(30, 16));
	add(entities.testobject5(32, 16));
	add(entities.testobject6(34, 16));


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
	const map = createServerMap('secondmap', MapType.None, 25, 20, TileType.Grass);

	map.flags |= MapFlags.EdibleGrass | MapFlags.EnableMelee;

	// spawns

	map.spawnArea = rect(55, 22, 3, 3);

	map.spawns.set('harbor', rect(5.2, 72.2, 3.4, 2.6));

	// tiles
	deserializeMap(map, copyMainMapData);

	if (!DEVELOPMENT) {
		snapshotTiles(map);
	}

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	const isWinter = world.season === Season.Winter;
	const isHalloween = world.holiday === Holiday.Halloween;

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

	const ch1 = 20;
	const ch2 = 83;
	const ch3 = 7;
	add(entities.chemlightBlue(ch1, ch2 + ch3, ));
	add(entities.chemlightBlue(ch1, ch2 + ch3 * 2));
	add(entities.chemlightBlue(ch1, ch2 + ch3 * 3));
	add(entities.chemlightBlue(ch1, ch2 + ch3 * 4));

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

	// pier
	add(createSignWithText(25.90625, 83.5, 'Party Island',
		`Hop on the boat to travel to an island, that is unique to your party`));


	add(createSignWithText(70.5, 70.5, 'Ashes Town', '      Ashes Town\n[under construction]', entities.sign));

	addEntities(createToyStash(30, 36));

	//const addJacko = createAddLight(world, map, entities.jacko);
	//const addTorch = createAddLight(world, map, entities.torch);
	//addJacko(45, 48);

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

	//woodpikes testing
	add(entities.woodpikes(4.25, 13));
	add(entities.woodpikes(7.5625, 13));
	add(entities.woodpikes(13, 13));
	add(entities.woodpikes(16.28125, 13));
	add(entities.woodpikes(19.5625, 13));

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


	add(entities.graffitiA1(13.5, 65));
	add(entities.graffitiA2(15.75, 65));
	add(entities.graffitiA3(17, 65));
	add(entities.graffitiA4(16.75, 65));

	add(entities.retrotv(4, 44));
	add(entities.retrolampaonA(6, 44));
	add(entities.retrolampaoffA(8, 44));
	add(entities.retrolampaonB(10, 44));
	add(entities.retrolampaoffB(12, 44));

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

	add(entities.stablelamp(4, 38));

	add(entities.pipebomb (4, 40)).interact = giveMethod(entities.pipebomb.type);
	add(entities.pistol9mm(4, 41)).interact = giveMethod(entities.pistol9mm.type);
	add(entities.smg9mm(5, 41)).interact = giveMethod(entities.smg9mm.type);
	add(entities.pistol10mm(6, 41)).interact = giveMethod(entities.pistol9mm.type);
	add(entities.smg10mm(7, 41)).interact = giveMethod(entities.smg10mm.type);
	add(entities.magnum44(8, 41)).interact = giveMethod(entities.magnum44.type);
	add(entities.mmpistol127(9, 41)).interact = giveMethod(entities.mmpistol127.type);
	add(entities.diypistol(10, 41)).interact = giveMethod(entities.diypistol.type);
	add(entities.diyrevolver(11, 41)).interact = giveMethod(entities.diyrevolver.type);
	add(entities.laserpistol(12, 41)).interact = giveMethod(entities.laserpistol.type);
	add(entities.plasmapistol(13, 41)).interact = giveMethod(entities.plasmapistol.type);
	add(entities.buffout(4, 42)).interact = giveMethod(entities.buffout.type);
	add(entities.radx(5, 42)).interact = giveMethod(entities.radx.type);
	add(entities.jet(6, 42)).interact = giveMethod(entities.jet.type);
	add(entities.radaway(7, 42)).interact = giveMethod(entities.radaway.type);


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

		addEntities(createDirectionSign(5, 10, {
			w: [toSpawn, toGiftPile, toHarbor, toPineForest, undefined],
			e: [toLake, toCarrots, toMines],
			s: [toForest, toPumpkinFarm],
		}));

		addEntities(createDirectionSign(7, 10, {
			r: 1,
			n: [toSpawn, toMines],
			w: [toPineForest, toHarbor, toMountains],
			e: [toTownCenter, toLake],
		}));

		addEntities(createDirectionSign(9, 10, {
			r: 1,
			e: [toBridge, toMines, toLake],
			s: [toHarbor, toPineForest],
		}));

		addEntities(createDirectionSign(11, 10, {
			n: [toMountains],
			w: [toSpawn, toMines, toHarbor],
			e: [toBridge, toCarrots],
			s: [toLake, toTownCenter, toForest],
		}));

		addEntities(createDirectionSign(13, 10, {
			r: 1,
			w: [toTownCenter, toSpawn, toMines],
			n: [toCarrots],
		}));

		addEntities(createDirectionSign(15, 10, {
			w: [toSpawn, toTownCenter, toHarbor],
			e: [toLake],
			s: [toFlowerField],
		}));

		addEntities(createDirectionSign(17, 10, {
			w: [toPumpkinFarm, toPineForest, toHarbor],
			e: [toFlowerField],
			n: [toForest, toLake, toTownCenter],
		}));

		addEntities(createDirectionSign(19, 10, {
			r: 1,
			n: [toSpawn, toTownCenter, toHarbor, toMines],
			w: [undefined, toPineForest],
			e: [toForest, undefined, toFlowerField],
		}));

		addEntities(createDirectionSign(21, 10, {
			w: [toHarbor, toPineForest],
			s: [toBridge, toMines, toLake],
		}));

		addEntities(createDirectionSign(23, 10, {
			w: [toTownCenter, toHarbor],
			e: [toForest, toLake],
			s: [toPumpkinFarm, toPineForest],
		}));

		addEntities(createDirectionSign(25, 10, {
			r: 1,
			w: [toTownCenter, toPumpkinFarm, toHarbor],
			n: [toLake, toMines, toCarrots],
			e: [undefined, toFlowerField],
		}));

		addEntities(createDirectionSign(27, 10, {
			n: [toHarbor, toMountains, toTownCenter],
		}));
	}

	const ctrls = map.controllers;

	ctrls.push(new ctrl.UpdateController(map));
	ctrls.push(new ctrl.LightController(world, map));
	ctrls.push(new ctrl.CloudController(world, map, 5));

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
		area: rect(116.25, 33.25, 7.5, 0.5),
		count: 10,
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
	ctrls.push(new ctrl.PlantController(world, map, {
		area: rect(116.25, 35.25, 7.5, 0.5),
		count: 10,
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
	ctrls.push(new ctrl.PlantController(world, map, {
		area: rect(116.25, 37.25, 7.5, 0.5),
		count: 10,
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
	ctrls.push(new ctrl.PlantController(world, map, {
		area: rect(116.25, 39.25, 7.5, 0.5),
		count: 10,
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
	ctrls.push(new ctrl.PlantController(world, map, {
		area: rect(116.25, 41.25, 7.5, 0.5),
		count: 10,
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
	house6(41, 121.25, add);

	add(entities.mainmapHouse7base(13, 135));

	add(entities.floorlamp(50, 142));
	add(entities.brick(51, 142));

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


	addEntities(entities.tree4(71.50, 147.00, 0));
	addEntities(entities.tree5(70.00, 146.00, 1));
	add(entities.trees2[2](68.50, 148.00));
	addTree(102.71, 82.41, 0);
	addTree(83.00, 87.00, 1);
	addTree(107.28, 114.20, 2, isHalloween);
	addTree(147.56, 95.00, 1 + 8);
	add(entities.treeStump1(156.56, 61.29));
	add(entities.treeStump2(155.44, 60.38));
	addEntities(entities.pine(148.25, 49.00, 0));
	addEntities(entities.pine3(136.06, 53.88, 0));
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

	add(entities.chems(39, 70));

	antennae(90, 18, false, false, add);
	antennae(92, 18, true, false, add);
	antennae(94, 18, false, true, add);

	add(entities.target1(125, 48));
	add(entities.target2(126, 48));
	add(entities.target3(127, 48));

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

	add(entities.bedBunk1Left(18, 16));
	add(entities.bedBunk2Left(21, 17));

	add(entities.test4table(4, 72));
	add(entities.test4table2(8, 72));
	add(entities.test4laundry(10, 72));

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

	add(entities.table1(22, 63));
	add(entities.table1long(24, 66));
	add(entities.table1wide(28, 68));
	add(entities.table2(26, 66));
	add(entities.table2long(28, 63));
	add(entities.table2wide(25, 63));

	add(entities.docksUnderwall1(138, 29));
	add(entities.docksUnderwall2(139, 29));
	add(entities.docksUnderwall3(140, 29));
	
	add(entities.docksUnderwall1(141, 33));
	add(entities.docksUnderwall3(142, 33));

	add(entities.docksUnderwall1(143, 29));
	add(entities.docksUnderwall2(144, 29));
	add(entities.docksUnderwall2(145, 29));
	add(entities.docksUnderwall3(146, 29));

	add(entities.docksUnderwall1(147, 36));
	add(entities.docksUnderwall2(148, 36));
	add(entities.docksUnderwall2(149, 36));
	add(entities.docksUnderwall3(150, 36));

	add(entities.docksUnderwall1(151, 29));
	add(entities.docksUnderwall3(152, 29));

	add(entities.pierAnchor(146.25, 30.5));
	add(entities.pierAnchor(149.25, 30.5));

	add(entities.buildingDockBoat1(138.500, 37.375));
	add(entities.buildingDockBoat1Rust(138.500, 37.375));
	add(entities.buildingDockBoat1Under(134.500, 34.500));
	add(entities.buildingDockCrate(144.969, 28.542));
	add(entities.buildingDockRailing1(148.031, 35.667));
	add(entities.buildingDockSign2(151.406, 28.625));
	add(entities.buildingDockSignPost(143.000, 28.5));
	add(entities.utilitypoleBase1(137.438, 28.333));
	add(entities.utilitypoleLampLit(137.438, 28.333));
	add(entities.utilitypoleBase1(149.563, 35.167));
	add(entities.utilitypoleLampLit(149.563, 35.167));

	placeInColumn(137, 16.5, 13, 1, entities.tileWaterStatic, add);
	placeInColumn(140, 30.6, 3, 1, entities.tileWaterStatic, add);
	placeInColumn(142, 30.6, 3, 1, entities.tileWaterStatic, add);
	placeInColumn(146, 30.6, 6, 1, entities.tileWaterStatic, add);
	placeInColumn(150, 30.6, 6, 1, entities.tileWaterStatic, add);
	placeInColumn(152, 16.5, 13, 1, entities.tileWaterStatic, add);

	add(entities.tileDock1(138, 16.5));
	add(entities.tileDock1(138, 17.5));
	add(entities.tileDock1(150, 17.5));
	add(entities.tileDock1(150, 16.5));
	add(entities.tileDock2(138, 15.5));
	add(entities.tileDock2(150, 15.5));
	add(entities.tileDock3(137, 15.5));
	add(entities.tileDock4(151, 15.5));

	add(entities.buildingDock1(148.4375, 25.5));
	add(entities.buildingDock2(144.625, 22.75));

	add(entities.collider4x3nofly(145.5, 19.25));
	add(entities.collider4x4nofly(145.5, 21.75));
	add(entities.collider3x3nofly(149.5, 19.25));
	add(entities.collider3x3nofly(149.5, 22));
	add(entities.collider3x1nofly(149.5, 24.75));

	add(entities.barrel1red(145.063, 23.917));
	add(entities.barrel1red(137.719, 27.708));
	add(entities.barrel1yellowTall(145.25, 23.917));
	add(entities.barrel1blue(145.656, 24.625));
	add(entities.barrel1khaki(138.281, 28.542));
	add(entities.barrel1khaki(150.781, 26.167));


	add(entities.buldingColtscouts(140, 5));


	farmbarn(120, 29, add);
	add(entities.buildingMill1(110, 26));
	add(entities.buildingMill2(109, 25));

	add(entities.buildingTrainStationMain(176.000, 21.000));
	add(entities.buildingTrainStationFront(185.000, 22.000));
	add(entities.buildingTrainStationAd(178.844, 21.708));
	add(entities.buildingTrainStationFront(167.000, 22.000));
	placeInRow(160, 27.5, 20, 1, entities.buildingTrainRail1, add);
	train(165, 30.5, add);

	add(entities.fencemetalleft(182.531, 18.000));
	add(entities.fencemetalcenter1(183.344, 18.000));
	add(entities.fencemetalcenter1(185.844, 18.000));
	add(entities.fencemetalcenter1(166.438, 18.000));
	add(entities.fencemetalleft(163.125, 18.000));
	add(entities.fencemetalright(168.875, 18.000));
	add(entities.fencemetalright(188.281, 18.000));
	add(entities.fencemetalcenter1(163.938, 18.000));




	add(entities.triggerStableDoor(171.09375, 24.21));
	add(entities.triggerStableDoor(171.09375, 24.34));
	add(entities.triggerStableDoor(171.09375, 26.47));
	add(entities.triggerStableDoor(171.09375, 27.8));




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


	// follower NPC obstacles testing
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



	add(entities.gastankSmall(101, 97));
	add(entities.gastank2Tall(103, 97));
	add(entities.gastank3Big(105, 97));

	add(entities.gascan2Left(101, 100));
	add(entities.gascanLeftAngle(102, 100));
	add(entities.gascan2LeftLong(103, 100));
	add(entities.gascanLeftLongAngle(104, 100));
	add(entities.gascan2Right(105, 100));
	add(entities.gascanRightLong(106, 100));
	add(entities.gascan2RightAngle(107, 100));
	add(entities.gascan2RightLongAngle(108, 100));
	add(entities.gascanUp(109, 100));
	add(entities.gascanUpLong(110, 100));
	add(entities.gascan2Down(111, 100));
	add(entities.gascanDownLong(112, 100));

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
			onDespawnEntity: entities.npcDespawn, // in case if it gets stuck it will despawn
			onKillEntity: 	entities.npcDeathBlood,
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
			for (let j = 0; j < 20; j++) {
				for (let i = 0; i < 20; i++) {
					convertToKillable(add(entities.cap(45 + (i * 0.25), 83 + (j * 0.25))), map, world);
				}
			}

			convertToKillable(add(entities.cap(60, 86)), map, world);
		}
		if (DEVELOPMENT || BETA) {
			convertToKillable(add(entities.target1(50, 15)), map, world);
		}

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
