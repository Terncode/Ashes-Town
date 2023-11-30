import * as fs from 'fs';
import { pathTo } from '../paths';
import { World, goToMap } from '../world';
import { createServerMap, deserializeMap, snapshotTiles, setTile, lockTile } from '../serverMap';
import { TileType, WallType, MessageType, ServerFlags, MapFlags, LeaveReason, EntityFlags,
	EntityState, Point, TradeType, UpdateFlags, ExpressionExtra, Eye, Iris, Muzzle, PlayerTradeIntractableInterface, Rect } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import {
	addSpawnPointIndicators, createDirectionSign, /*checkNotCollecting,*/ pickGift, checkLantern,
	pickCandy, createDogBright, createLandmine, convertToKillable, mainMinimapMap
} from './utils/mapUtils';
import {
	cargoVOpen,
	house5,
	placeInRow, tentLong, train, trainbridge,
} from '../mapBuildings';
import {
	createSign, createSignWithText, /*createAddLight,*/
	boopLight, /* createBoxOfLanterns,*/ giveBypassTrade, give
} from '../controllerUtils';
import { ServerEntity, IClient, ServerMap, NPC, EntityUpdateBase, MapUsage } from '../serverInterfaces';
import { logger } from '../logger';
import { getEntityTypeName, GhostAnimation, DogDarkAnimation, SignIcon, knife, pony } from '../../common/entities';
import { holdItem, teleportTo, unholdItem } from '../playerUtils';
import { hasFlag, point, random, sample } from '../../common/utils';
import { saySystem, sayToAll, sayToClientTest } from '../chat';
import { MINUTE, SECOND } from '../../common/constants';
import { setEntityName, updateEntityOptions, setEntityAnimation, updateEntityState, updateEntityVelocity, pushUpdateEntity, pushUpdateEntityToClient, updateEntity } from '../entityUtils';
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
import { createPickableInteraction, devMeleeWeapons } from '../pickableIntractable';
import { lMechanicTraderMessage } from '../localization/langMaps';
import { setFacingRight, setOverrideZ, setPonyState } from '../../common/entities/entityUtils';
import { invWhiskey, invVodka, invMRE, invBanana, invApple, invPear, invMango, invMuffin, invLime, invCarrot, invLemon, invPizzaSpoiled, invMedicineCarex } from '../../common/inventory';
import { createNPCNeutral } from '../npc/NPCNeutral';
import { PathFinder } from '../npc/npcUtils/pathFinder';
import { Season, Holiday, MapType } from '../../common/interfaces/commonInterfaces';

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

	for (const region of map.__regions) {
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

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	createLandmine(155, 150, map, add, remove);
	createLandmine(160, 150, map, add, remove);
	createLandmine(165, 150, map, add, remove);
	createLandmine(40,  36,  map, add, remove);
	createLandmine(120, 60,  map, add, remove);

	createDummyAI(120, 60, 'l test 1', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', add);
	createDummyAI(121, 61, 'l test 2', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', add);
	createDummyAI(122, 62, 'l test 3', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', add);
	createDummyAI(123, 63, 'l test 4', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', add);
	createDummyAI(124, 64, 'l test 5', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', add);
	createDummyAI(125, 65, 'l test 6', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', add);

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
					client.myEntity(client.pony.id, client.characterName, client.character.info!, client.characterId, client.pony.__crc || 0);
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

	createInventoryTrader(40, 12);
	createCustomTrader(42, 12);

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
		if (dummyUpdater.region?.subClients.length) {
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
			onDespawnEntity: entities.dummy,
			onKillEntity: 	entities.dummy,
			onSpawnEntity: 	entities.dummy,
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
			onDespawnEntity: entities.dummy,
			onKillEntity: 	entities.dummy,
			onSpawnEntity: 	entities.dummy,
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
		for (let x = 17; x < 21; x++) {
			wallController.toggleWall(x, 6, true, WallType.Stable);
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
	addNPCRobot(65.5, 23);


	add(createSign(68, 8, 'Seeded random test', (_, client) => {
		const randomOne = a.randomInteger(10, 200) ;
		const randomTwo = b.randomInteger(10, 200) ;
		const workingMessage = randomOne === randomTwo ? ': seeded randomizer is working!' : ': seeded randomizer is NOT working!';
		saySystem(client, `Seeded random ${DEFINED_RANDOM_SEED} ? ${randomOne} === ${randomTwo} ${workingMessage}`);
	}));

	add(createSignWithText(63, 19, 'Jail', `Jail`, entities.sewerSign));
	add(entities.trigger2x2(63, 19.84)).trigger = (_, client) => goToMap(world, client, 'jail');
	add(entities.devTeleporter(63, 19));

	add(createSignWithText(63, 25, 'Main map', `Main map`, entities.sewerSign));
	add(entities.trigger2x2(63, 25.84)).trigger = (_, client) => goToMap(world, client, 'main', 'test');
	add(entities.devTeleporter(63, 25));


	add(createSignWithText(54, 12, 'Map', `Map`, entities.sewerSign));
	add(entities.trigger2x2(54, 12.84)).trigger = (_, client) => teleportTo(client, 158, 35);
	add(entities.devTeleporter2(54, 12));
	add(entities.trigger2x2(162, 36.84)).trigger = (_, client) => teleportTo(client, 56.5, 23.5);
	add(entities.devTeleporter2(162, 36));

	add(createSignWithText(57, 12, 'NPC', `NPC`, entities.sewerSign));
	add(entities.trigger2x2(57, 12.84)).trigger = (_, client) => teleportTo(client, 135, 81);
	add(entities.devTeleporter2(57, 12));
	add(entities.trigger2x2(139, 77.84)).trigger = (_, client) => teleportTo(client, 56.5, 23.5);
	add(entities.devTeleporter2(139, 77));

	//add(createSignWithText(63, 19, 'Jail', `Jail`, entities.sewerSign));
	//add(entities.trigger2x2(63, 19.84)).trigger = (_, client) => goToMap(world, client, 'jail');
	add(entities.devTeleporter3(60, 12));

	//add(createSignWithText(63, 19, 'Jail', `Jail`, entities.sewerSign));
	//add(entities.trigger2x2(63, 19.84)).trigger = (_, client) => goToMap(world, client, 'jail');
	add(entities.devTeleporter3(63, 12));

	//add(createSignWithText(68.5, 24.5, 'Main map 2', `Main map 2`, entities.sewerSign));
	//add(entities.trigger3x3(68.5, 22)).trigger = (_, client) => goToMap(world, client, 'mainOld', 'cave');


	add(entities.chemlightBlue(53.75, 21));
	add(entities.chemlightBlue(58.75, 26));
	add(entities.chemlightGreen(53.75, 26));
	add(entities.chemlightGreen(58.75, 21));


	add(createSignWithText(40, 16, 'Torch (unlit)', '', entities.sign)).interact = giveMethod(entities.torchHeldUnlit.type);
	add(createSignWithText(41, 16, 'Torch (lit)', '', entities.sign)).interact = giveMethod(entities.torchHeldLit.type);
	addCHEATER(42, 16);


	add(entities.woodenfencediagonal1 (4, 16));
	add(entities.woodenfencediagonal2 (7, 16));

	add(entities.tenttop(31, 10));
	add(entities.tentbottom(28.8125, 7.917));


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
		add(setFacingRight(entities.halloweenGhoul(58, 14.125)));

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
				if (x > 18 && (tile === TileType.Water)) {
					setTile(map, x, y, TileType.Ice);
				} else {
					setTile(map, x, y, tile);
				}
			} else {
				if (tile === TileType.Ice || tile === TileType.SnowOnIce) {
					setTile(map, x, y, TileType.Water);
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
	const map = createServerMap('secondmap', MapType.None, 25, 20, mainMinimapMap(114, 98), TileType.Grass, MapUsage.Public, world);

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


	const plank = () => sample(entities.planks)!;
	const shortPlank = () => sample(entities.planksShort)!;
	const plank1 = 106;
	const plank2 = 18;


	// bridge
	add(plank()(110.7 - plank1, 36.60 - plank2));
	add(shortPlank()(112.56 - plank1, 36.60 - plank2));
	add(shortPlank()(110.18 - plank1, 37.08 - plank2));
	add(plank()(112.06 - plank1, 37.08 - plank2));
	add(plank()(110.71 - plank1, 37.58 - plank2));
	add(shortPlank()(112.59 - plank1, 37.58 - plank2));
	add(shortPlank()(110.21 - plank1, 38.08 - plank2));
	add(plank()(112.09 - plank1, 38.08 - plank2));
	add(plank()(110.63 - plank1, 38.58 - plank2));
	add(shortPlank()(112.50 - plank1, 38.58 - plank2));
	add(entities.plankShadow(111.46 - plank1, 38.50 - plank2));

	add(createSignWithText(42, 3, 'Ashes Town', '      Ashes Town\n[under construction]', entities.sign));

	addEntities(createToyStash(12, 16));

	//const addJacko = createAddLight(world, map, entities.jacko);
	//const addTorch = createAddLight(world, map, entities.torch);
	//addJacko(45, 48);

	add(createSign(43, 3, 'Rose sign', giveMethod(entities.rose.type, `Here's your rose!`), entities.sign));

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
			entities.box, entities.boxLanterns, entities.gift3, entities.pumpkin, entities.sign,
			entities.rope,
		].map(e => e.type);

		add(createSign(40, 3, 'Jack-o-Lanterns', giveMethod(entities.jackoLanternOn.type, 'Have a lantern'), entities.signDebug));
		add(createSign(41, 3, 'Pickable objects', (_, client) => holdItem(client.pony, sample(objects)!), entities.signDebug));
	}

	addEntities(createDogBright([
		point(21, 55),
		point(23, 55),
		point(23, 57),
		point(21, 55),
	]));

	cargoVOpen(64, 50, 'red', 'closed', 'open', add);
	cargoVOpen(74, 50, 'blue', 'closed', 'open', add);
	cargoVOpen(84, 50, 'green', 'closed', 'open', add);
	cargoVOpen(94, 50, 'yellow', 'closed', 'open', add);
	//add(entities.colliderCargoDoorDiagLeft(47.125, 29.75));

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


	add(entities.graffitiA1(13.5, 97));
	add(entities.graffitiA2(15, 97));
	add(entities.graffitiA3(9, 97));

	add(entities.retrotv(4, 44));
	add(entities.retrolampaonA(6, 44));
	add(entities.retrolampaoffA(8, 44));
	add(entities.retrolampaonB(10, 44));
	add(entities.retrolampaoffB(12, 44));

	const cafe1 = 120;
	const cafe2 = 52;
	add(entities.buildingCafe(43 + cafe1, 66 - cafe2));
	add(entities.buildingCafeNaves(43 + cafe1, 66.25 - cafe2));
	add(entities.buildingCafeMenu(47 + cafe1, 68 - cafe2));
	add(entities.graffitiCafe(43 + cafe1, 66 - cafe2));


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

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.gift1, entities.gift2], 50, pickGift, undefined, undefined, undefined,
		() => world.holiday === Holiday.Christmas));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.candy], 60, pickCandy, checkLantern, undefined, undefined,
		() => world.holiday === Holiday.Halloween));

	// ctrls.push(new ctrl.CollectableController(
	// 	world, map, entities.eggs, 200, pickEgg, checkBasket, 5, undefined,
	// 	() => world.holiday === Holiday.Easter));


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


	/*const cafe = (x: number, y: number) => {
		add(entities.buildingCafe(x, y));
		add(entities.buildingCafeNaves(x, y + 0.25));
		add(entities.buildingCafeMenu(x + 3.875, y + 1.5));

		add(entities.collider4x4nofly(x - 4.4375, y - 3.875));
		add(entities.collider4x4nofly(x - 0.4375, y - 3.875));
		add(entities.collider1x4nofly(x + 3.46875, y - 3.875));

	};
	cafe(20, 128);*/


	add(entities.well1(17, 91));


	const cw1 = 4;
	const cw2 = 2.125;
	add(entities.concretewallHstart(cw1, 97));
	add(entities.concretewallH(cw1, 97));
	add(entities.concretewallH(cw1 + cw2, 97));
	add(entities.concretewallH(cw1 + cw2 * 2, 97));
	add(entities.concretewallH(cw1 + cw2 * 3, 97));
	add(entities.concretewallH(cw1 + cw2 * 4, 97));
	add(entities.concretewallH(cw1 + cw2 * 5, 97));
	add(entities.concretewallHend(cw1 + cw2 * 5, 97));

	add(entities.graffitiA4(8, 97));
	add(entities.graffitiA5(5, 97));
	add(entities.graffitiA6(7, 97));
	add(entities.graffitiA7(11, 97));

	const cwv1 = 97;
	const cwv2 = 1.416;
	add(entities.concretewallV(cw1, cwv1));
	add(entities.concretewallV(cw1, cwv1 - cwv2));
	add(entities.concretewallV(cw1, cwv1 - cwv2 * 2));
	add(entities.concretewallV(cw1, cwv1 - cwv2 * 3));

	house5(80, 15, add);
	add(entities.graffitiRaidKlan(80, 15));

	add(entities.deadChar1(90, 15));
	add(entities.deadChar2(90, 18));
	add(entities.deadChar3(90, 20));
	add(entities.deadChar4(90, 22));
	add(entities.deadChar5(90, 24));
	add(entities.deadChar6(90, 26));
	add(entities.deadChar7a(90, 28));
	add(entities.deadChar7b(90.75, 28));
	add(entities.deadChar8(90, 30));
	add(entities.deadChar9(90, 32));
	add(entities.deadChar10(90, 34));
	add(entities.deadChar11(90, 36));
	add(entities.deadChar12(90, 38));
	add(entities.fenceBig1(92, 38));

	add(entities.chemStation(6, 38));

	add(entities.bedBunk1Left(18, 16));
	add(entities.bedBunk2Left(21, 17));

	add(entities.bedBunk1RightNew(45, 45));

	add(entities.bedBunk2Right(48.5, 45));
	add(entities.bedBunk2Right(45, 47.75));


	add(entities.saloonSofaLeft(100, 20));
	add(entities.saloonSofaRight(105, 20));
	add(entities.shelterSofaLeft(110, 20));
	add(entities.shelterSofaRight(115, 20));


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


	add(entities.buldingColtscouts(176, 5));


	add(entities.buildingTrainStationMain(176, 21));
	add(entities.buildingTrainStationFront(185, 22));
	add(entities.buildingTrainStationAd(178.844, 21.708));
	add(entities.buildingTrainStationFront(167, 22));
	placeInRow(160, 27.5, 20, 1, entities.buildingTrainRail1, add);
	train(165, 30.5, add);

	add(entities.trigger2x2(168, 33)).trigger = (_, client) => teleportTo(client, 166, 28.385);
	add(entities.ladderInteractible(166.90625, 28.84)).trigger = (_, client) => teleportTo(client, 165, 32.5);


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

	add(entities.wpnMouthMeleeSwing1Blue(79, 25));
	add(entities.wpnMouthMeleeSwing1Brown(80, 25));
	add(entities.wpnMouthMeleeSwing1Gray(81, 25));
	add(entities.wpnMouthMeleeSwing1Gray2(82, 25));
	add(entities.wpnMouthMeleeSwing1Gray3(83, 25));
	add(entities.wpnMouthMeleeSwing1Purple(84, 25));
	add(entities.wpnWouthMeleeSwing1Red(85, 25));
	add(entities.wpnMouthMeleeSwing1Wood(86, 25));
	//add(entities.wpn_mouth_meleeSwing1_blue1(87, 25));
	//add(entities.wpn_mouth_meleeSwing1_blue2(88, 25));

	add(createSignWithText(46, 7, 'Ancient relic', `Some of the post-war historians theorize that coal and gemstone monopoly tensions, Second Sister becoming the sole ruler of the pony land and the Littlehorn Valley Massacre were not the main reasons of balefires being launched, and that discovery of this specific artifact was, in fact, the actual cause for annihilation of the world.`, entities.ihatecornsyrup));

	const devMeleeInteract = (x: number, y: number) => createPickableInteraction(x, y, devMeleeWeapons, lMechanicTraderMessage);
	add(entities.crateXmasWeapons(41, 8)).interact = devMeleeInteract(41, 8).interact;
	add(entities.trashbin2a(42, 7)).interact = (_, { pony }) => unholdItem(pony);
	createDummyAI(50, 8, 'Tester', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', add, 5000);
	createDummyAI(50, 12, 'Tester2', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', add);

	add(entities.wagon(50, 50));
	add(setFacingRight(entities.wagon(50, 53)));
	add(entities.wagonCoverGreen(54, 50));
	add(setFacingRight(entities.wagonCoverGreen(54, 53)));

	const lamppost = (x: number, y: number, right: boolean) => {
		add(entities.lamppostPole(x, y));
		if (right) {
			add(entities.lamppostLamp(x, y));
			add(entities.lamppostShadow(x + 0.09375, y));
		} else {
			add(setFacingRight(entities.lamppostLamp(x + 0.03125, y)));
			add(setFacingRight(entities.lamppostShadow(x - 0.0625, y)));
		}
	};
	lamppost(70, 20, true);
	lamppost(80, 20, false);


	add(entities.guncabinet(70.00000, 30.000));
	add(entities.tableL1(75.00000, 30.000));
	add(entities.tableL2(75.00000, 35.000));


	function treadmill (x: number, y: number, right: boolean, slow: boolean) {
		if (right) {
			add(entities.stableGymTreadmillBehind(x, y + 0.5));
			add(entities.stableGymTreadmillTop(x, y + 1.5));
			add(entities.stableGymTreadmillFloor(x, y));

			if (slow) {
				add(entities.stableGymTreadmillAnimated1(x + 0.78125, y + 0.375));
			} else {
				add(entities.stableGymTreadmillAnimated2(x + 0.78125, y + 0.375));
			}
		} else {
			add(setFacingRight(entities.stableGymTreadmillBehind(x, y + 0.5)));
			add(setFacingRight(entities.stableGymTreadmillTop(x, y + 1.5)));
			add(setFacingRight(entities.stableGymTreadmillFloor(x, y)));

			if (slow) {
				add(setFacingRight(entities.stableGymTreadmillAnimated1(x - 0.78125, y + 0.375)));
			} else {
				add(setFacingRight(entities.stableGymTreadmillAnimated2(x - 0.78125, y + 0.375)));
			}
		}

	}
	if (DEVELOPMENT) {
		add(entities.bathRuinedSide(83.00000, 30.000));
		add(entities.bathOldSide(83.00000, 33.000));
		add(entities.bathSide(83.00000, 27.000));
		add(entities.bedDoubleUp(80.00000, 33.000));
		add(entities.wagon(76.00000, 27.000));
		add(entities.wagonCoverGreen(76.00000, 25.000));

		treadmill(100, 30, false, false);
		treadmill(100, 35, false, true);
		treadmill(100, 40, true, false);
		treadmill(100, 45, true, true);

		add(entities.sewerPipeCorner(110, 30));
		add(setFacingRight(entities.sewerPipeCorner(110, 35)));
	}
	add(setOverrideZ(entities.fridgeMediumOldFront(40, 30), 50));
	add(entities.fridgeMediumCleanFront(42, 30));
	add(entities.fridgeHugeOldFront(44, 30));
	add(entities.fridgeHugeCleanFront(46, 30));
	add(entities.fridgeMediumCleanBack(48, 30));
	add(entities.fridgeMediumOldBack(50, 30));
	add(entities.fridgeHugeCleanBack(52, 30));
	add(entities.fridgeHugeOldBack(54, 30));
	add(entities.fridgeMediumCleanSide(56, 30));
	add(entities.fridgeMediumOldSide(58, 30));
	add(entities.fridgeHugeCleanSide(60, 30));
	add(entities.fridgeHugeOldSide(62, 30));
	// follower NPC obstacles testing
	const followerbarrels = 60;
	add(entities.barrel1blue(85.250 - followerbarrels, 93.417));
	add(entities.barrel1blue(85.219 - followerbarrels, 94.417));
	add(entities.barrel1blue(85.344 - followerbarrels, 95.333));
	add(entities.barrel1blue(85.250 - followerbarrels, 96.333));
	add(entities.barrel1blue(85.094 - followerbarrels, 97.125));
	add(entities.barrel1blue(85.125 - followerbarrels, 98.042));
	add(entities.barrel1blue(85.250 - followerbarrels, 99));
	add(entities.barrel1blue(85.219 - followerbarrels, 100.292));
	add(entities.barrel1blue(85.188 - followerbarrels, 101.542));
	add(entities.barrel1blue(85.125 - followerbarrels, 102.292));
	add(entities.barrel1blue(85.219 - followerbarrels, 103.083));
	add(entities.barrel1blue(86.125 - followerbarrels, 92.708));
	add(entities.barrel1blue(87.344 - followerbarrels, 92.958));
	add(entities.barrel1blue(88.469 - followerbarrels, 93));
	add(entities.barrel1blue(89.719 - followerbarrels, 93.250));
	add(entities.barrel1blue(90.406 - followerbarrels, 97.042));
	add(entities.barrel1blue(90.375 - followerbarrels, 97.792));
	add(entities.barrel1blue(90.469 - followerbarrels, 98.250));
	add(entities.barrel1blue(90.406 - followerbarrels, 99.083));
	add(entities.barrel1blue(90.313 - followerbarrels, 99.75));
	add(entities.barrel1blue(90.281 - followerbarrels, 100.708));
	add(entities.barrel1blue(90.188 - followerbarrels, 102.083));
	add(entities.barrel1blue(90.188 - followerbarrels, 103.292));
	add(entities.barrel1blue(90.219 - followerbarrels, 104.042));
	add(entities.barrel1blue(90.250 - followerbarrels, 105.167));
	add(entities.barrel1blue(83.969 - followerbarrels, 102.833));
	add(entities.barrel1blue(83 - followerbarrels, 102.167));
	add(entities.barrel1blue(82.250 - followerbarrels, 100.583));
	add(entities.barrel1blue(81.75 - followerbarrels, 99.167));
	add(entities.barrel1blue(82.281 - followerbarrels, 101.250));
	add(entities.barrel1blue(81.406 - followerbarrels, 99.417));
	add(entities.barrel1blue(76 - followerbarrels, 101.250));
	add(entities.barrel1blue(76.5 - followerbarrels, 102.625));
	add(entities.barrel1blue(76.656 - followerbarrels, 103.125));
	add(entities.barrel1blue(77 - followerbarrels, 103.625));
	add(entities.barrel1blue(78.313 - followerbarrels, 104.833));
	add(entities.barrel1blue(78.5 - followerbarrels, 104.958));
	add(entities.barrel1blue(80.625 - followerbarrels, 105.625));
	add(entities.barrel1blue(81.188 - followerbarrels, 105.75));
	add(entities.barrel1blue(82.969 - followerbarrels, 106.417));
	add(entities.barrel1blue(83.906 - followerbarrels, 106.5));
	add(entities.barrel1blue(84.875 - followerbarrels, 106.5));
	add(entities.barrel1blue(86.188 - followerbarrels, 106.583));
	add(entities.barrel1blue(87.563 - followerbarrels, 106.5));
	add(entities.barrel1blue(88 - followerbarrels, 106.375));
	add(entities.barrel1blue(89.094 - followerbarrels, 106.125));
	add(entities.barrel1blue(89.781 - followerbarrels, 105.833));
	add(entities.barrel1blue(89.969 - followerbarrels, 105.75));
	add(entities.barrel1blue(86.250 - followerbarrels, 106.583));
	add(entities.barrel1blue(86.75 - followerbarrels, 106.375));
	add(entities.barrel1blue(84.969 - followerbarrels, 106.292));
	add(entities.barrel1blue(81.250 - followerbarrels, 106.083));
	add(entities.barrel1blue(81.875 - followerbarrels, 106));
	add(entities.barrel1blue(79.469 - followerbarrels, 105.292));
	add(entities.barrel1blue(77.156 - followerbarrels, 104));
	add(entities.barrel1blue(77.375 - followerbarrels, 104));
	add(entities.barrel1blue(90.250 - followerbarrels, 102.542));
	add(entities.barrel1blue(90.5 - followerbarrels, 101.208));
	add(entities.barrel1blue(90.781 - followerbarrels, 93.292));
	add(entities.barrel1blue(91.594 - followerbarrels, 93.292));
	add(entities.barrel1blue(92.344 - followerbarrels, 93.250));
	add(entities.barrel1blue(93.906 - followerbarrels, 93.792));
	add(entities.barrel1blue(93.188 - followerbarrels, 93.75));
	add(entities.barrel1blue(94.031 - followerbarrels, 94.625));
	add(entities.barrel1blue(94.625 - followerbarrels, 95.333));
	add(entities.barrel1blue(95.031 - followerbarrels, 96.125));
	add(entities.barrel1blue(95.188 - followerbarrels, 96.792));
	add(entities.barrel1blue(95.375 - followerbarrels, 97.375));
	add(entities.barrel1blue(95.813 - followerbarrels, 98.417));
	add(entities.barrel1blue(95.906 - followerbarrels, 98.667));
	add(entities.barrel1blue(95.656 - followerbarrels, 97.958));
	add(entities.barrel1blue(96.531 - followerbarrels, 99.208));
	add(entities.barrel1blue(97.063 - followerbarrels, 99.792));
	add(entities.barrel1blue(97.406 - followerbarrels, 100.375));
	add(entities.barrel1blue(97.906 - followerbarrels, 101));
	add(entities.barrel1blue(98.563 - followerbarrels, 101.542));
	add(entities.barrel1blue(98.75 - followerbarrels, 101.917));
	add(entities.barrel1blue(99.563 - followerbarrels, 102.875));
	add(entities.barrel1blue(100.219 - followerbarrels, 103.125));
	add(entities.barrel1blue(100.594 - followerbarrels, 103.542));
	add(entities.barrel1blue(101.5 - followerbarrels, 104.083));
	add(entities.barrel1blue(102.094 - followerbarrels, 104.375));
	add(entities.barrel1blue(102.875 - followerbarrels, 104.542));
	add(entities.barrel1blue(103.219 - followerbarrels, 104.833));
	add(entities.barrel1blue(99.156 - followerbarrels, 102.5));
	add(entities.barrel1blue(103.688 - followerbarrels, 104.958));
	add(entities.barrel1blue(104.563 - followerbarrels, 105.208));
	add(entities.barrel1blue(91.375 - followerbarrels, 102.833));
	add(entities.barrel1blue(75.563 - followerbarrels, 102.208));
	add(entities.barrel1blue(73.813 - followerbarrels, 102.333));
	add(entities.barrel1blue(74.313 - followerbarrels, 102.042));
	add(entities.barrel1blue(73.063 - followerbarrels, 102.583));
	add(entities.barrel1blue(72.438 - followerbarrels, 103.208));
	add(entities.barrel1blue(71.719 - followerbarrels, 103.958));
	add(entities.barrel1blue(71.094 - followerbarrels, 104.917));
	add(entities.barrel1blue(70.406 - followerbarrels, 105.75));
	add(entities.barrel1blue(69.688 - followerbarrels, 106.708));
	add(entities.barrel1blue(69.156 - followerbarrels, 107.583));
	add(entities.barrel1blue(68.531 - followerbarrels, 108.875));
	add(entities.barrel1blue(66.250 - followerbarrels, 111.167));
	add(entities.barrel1blue(65.969 - followerbarrels, 112.042));
	add(entities.barrel1blue(67.719 - followerbarrels, 109.292));
	add(entities.barrel1blue(67.125 - followerbarrels, 110.250));
	add(entities.barrel1blue(66.875 - followerbarrels, 110.792));
	add(entities.barrel1blue(69.125 - followerbarrels, 106.458));
	add(entities.barrel1blue(68.844 - followerbarrels, 108));
	add(entities.barrel1blue(67.781 - followerbarrels, 109.667));
	add(entities.barrel1blue(66.594 - followerbarrels, 111.167));
	add(entities.barrel1blue(65.906 - followerbarrels, 111.958));
	add(entities.barrel1blue(65.063 - followerbarrels, 112.667));
	add(entities.barrel1blue(64.375 - followerbarrels, 113.583));
	add(entities.barrel1blue(62.75 - followerbarrels, 115));
	add(entities.barrel1blue(62.656 - followerbarrels, 115.083));
	add(entities.barrel1blue(63.906 - followerbarrels, 113.833));
	add(entities.barrel1blue(63.344 - followerbarrels, 114.667));
	add(entities.barrel1blue(90.344 - followerbarrels, 104.667));
	add(entities.barrel1blue(71.313 - followerbarrels, 104.167));
	add(entities.barrel1blue(85.063 - followerbarrels, 100.708));
	add(entities.barrel1blue(85.219 - followerbarrels, 99.375));
	add(entities.barrel1blue(92.281 - followerbarrels, 102.708));
	add(entities.barrel1blue(93.188 - followerbarrels, 102));
	add(entities.barrel1blue(94.094 - followerbarrels, 101.292));
	add(entities.barrel1blue(95.094 - followerbarrels, 101.917));
	add(entities.barrel1blue(96.063 - followerbarrels, 103.208));
	add(entities.barrel1blue(95.469 - followerbarrels, 102.542));
	add(entities.barrel1blue(96.219 - followerbarrels, 103.875));
	add(entities.barrel1blue(96.219 - followerbarrels, 104.417));
	add(entities.barrel1blue(96.625 - followerbarrels, 106.083));
	add(entities.barrel1blue(96.656 - followerbarrels, 106.542));
	add(entities.barrel1blue(96.656 - followerbarrels, 107.083));
	add(entities.barrel1blue(96.656 - followerbarrels, 107.625));
	add(entities.barrel1blue(96.625 - followerbarrels, 107.958));

	add(entities.meter(86.1875, 2.125));

	trainbridge(142, 50.917, true, add);

	trainbridge(142, 56, false, add);

	function addTree(x: number, y: number, variant: number, web = false, spider = false) {
		addEntities(entities.tree(x, y, variant, web, spider));
	}

	const tree1 = 80;
	const tree2 = 24;
	add(entities.treeStump1(100 + tree1, 75 - tree2, 0));
	add(entities.tree4Stump(102 + tree1, 75 - tree2, 0));
	add(entities.tree5Stump1(104 + tree1, 75 - tree2, 0));
	add(entities.tree7Stump(106 + tree1, 75 - tree2, 0));
	add(entities.tree8Stump(108 + tree1, 75 - tree2, 0));

	addTree(100 + tree1, 70 - tree2, 0);
	addEntities(entities.tree4(102 + tree1, 70 - tree2, 0));
	addEntities(entities.tree5(104 + tree1, 70 - tree2, 0));
	addEntities(entities.tree7(106 + tree1, 70 - tree2, 0));
	addEntities(entities.tree8(108 + tree1, 70 - tree2, 0));

	add(entities.pineStump1(100 + tree1, 95 - tree2, 0));
	add(entities.pine3Stump(102 + tree1, 95 - tree2, 0));
	add(entities.pine4Stump(104 + tree1, 95 - tree2, 0));
	add(entities.pine5Stump(106 + tree1, 95 - tree2, 0));

	addEntities(entities.pine(100 + tree1, 90 - tree2, 0));
	addEntities(entities.pine3(102 + tree1, 90 - tree2, 0));
	addEntities(entities.pine4(104 + tree1, 90 - tree2, 0));
	addEntities(entities.pine5(106 + tree1, 90 - tree2, 0));

	addEntities(entities.tree5(55, 42, 0));
	addEntities(entities.tree5(57, 42, 1));
	addEntities(entities.tree5(55, 35, 0));
	addEntities(entities.tree5(57, 35, 1));

	const y123 = 3.5;
	const npcs = [
		createNPCNeutral([
			point(115, 15 + y123*0),
			point(125, 15 + y123*0),
			point(130, 15 + y123*0),
		], 'sihayhamo', world),
		createNPCNeutral([
			point(115, 15 + y123*1),
			point(125, 15 + y123*1),
			point(130, 15 + y123*1),
		], 'brown', world),
		createNPCNeutral([
			point(115, 15 + y123*2),
			point(125, 15 + y123*2),
			point(130, 15 + y123*2),
		], 'pink', world),
		createNPCNeutral([
			point(115, 15 + y123*3),
			point(125, 15 + y123*3),
			point(130, 15 + y123*3),
		], 'zeb', world),
		createNPCNeutral([
			point(115, 15 + y123*4),
			point(125, 15 + y123*4),
			point(130, 15 + y123*4),
		], 'green', world),
		createNPCNeutral([
			point(115, 15 + y123*5),
		], 'batty', world),
	];
	npcs.forEach(npc => add(npc));


	add(entities.collider45deg(190, 150));

	add(createSignWithText(85, 120, 'Attacker', `-`, entities.signQuestion));
	add(createSignWithText(100, 120, 'Attacker', `-`, entities.signQuestion));
	add(createSignWithText(115, 120, 'Attacker', `-`, entities.signQuestion));


	addEntities(entities.tree4(140.34375, 94.625, 0));
	addEntities(entities.tree4(126.43750, 102.042, 0));
	addEntities(entities.tree4(132.12500, 106.125, 0));
	addEntities(entities.tree4(141.87500, 102.083, 0));
	addEntities(entities.tree4(135.50000, 98.292, 0));
	addEntities(entities.tree4(126.59375, 91.417, 0));
	addEntities(entities.tree4(121.12500, 93.792, 0));
	addEntities(entities.tree4(122.62500, 109.333, 0));
	addEntities(entities.tree4(126.90625, 111.875, 0));
	addEntities(entities.tree5(134.84375, 91.917, 0));
	addEntities(entities.tree5(131.06250, 98.333, 0));
	addEntities(entities.tree5(124.53125, 95.917, 0));
	addEntities(entities.tree5(122.09375, 101.708, 0));
	addEntities(entities.tree5(134.37500, 111.250, 0));
	addEntities(entities.tree5(137.75000, 102.958, 0));
	addEntities(entities.tree5(127.75000, 106.417, 0));
	addEntities(entities.pine(131.71875, 91.625, 0));
	addEntities(entities.pine(142.43750, 95.458, 0));
	addEntities(entities.pine(130.25000, 110.083, 0));
	addEntities(entities.pine(138.09375, 112.583, 0));
	addEntities(entities.pine(133.09375, 99.292, 0));
	addEntities(entities.pine(124.12500, 106.333, 0));
	addEntities(entities.pine4(134.46875, 103.000, 0));
	addEntities(entities.pine4(129.68750, 100.917, 0));
	addEntities(entities.pine4(128.31250, 95.000, 0));
	addEntities(entities.pine4(137.68750, 94.375, 0));

	add(entities.crateXmasWeapons(138.5625, 82.5)).interact = devMeleeInteract(138.5625, 82.5).interact;
	add(createSignWithText(131, 79, 'Melee status', `Decreased random DMG difference\nIncreased vertical range\nIncreased horizontal range\nDecreased Feral speed\nDisabled despawn`, entities.signQuest));

	add(createSignWithText(134.5, 83.5, 'Ghoul', `-`, entities.signQuestion));
	add(createSignWithText(142.5, 83.5, 'Ghoul Feral', `-`, entities.signQuestion));

	const obstiacle = entities.DEVColiderfencePole;

	const createDebugRect = (rect: Rect) => {
		const xx = 0.7;
		const yy = 0.50;
		for (let x = rect.x; x < rect.x + rect.w + (xx / 2); x += xx) {
			add(obstiacle(x, rect.y));
			add(obstiacle(x, rect.y + rect.h));
		}

		for (let y = rect.y; y < rect.y + rect.h + (yy / 2); y += yy) {
			add(obstiacle(rect.x, y));
			add(obstiacle(rect.x + rect.w, y));
		}
	};
	const obsticalbes = [
		point(71.71875, 77.375),
		point(72.37500, 77.542),
		point(72.93750, 77.792),
		point(73.50000, 77.875),
		point(74.15625, 78.125),
		point(74.81250, 78.250),
		point(75.34375, 78.333),
		point(76.18750, 78.542),
		point(76.81250, 78.750),
		point(77.34375, 79.042),
		point(77.96875, 79.542),
		point(80.53125, 80.917),
		point(79.68750, 81.417),
		point(78.93750, 81.458),
		point(78.06250, 81.458),
		point(76.96875, 81.333),
		point(77.46875, 81.333),
		point(76.12500, 81.042),
		point(75.75000, 80.708),
		point(74.90625, 80.458),
		point(74.37500, 80.208),
		point(73.78125, 79.958),
		point(73.28125, 80.042),
		point(72.96875, 80.583),
		point(72.93750, 81.458),
		point(73.18750, 80.917),
		point(73.18750, 81.792),
		point(73.84375, 82.458),
		point(73.37500, 81.958),
		point(71.43750, 83.375),
		point(71.81250, 83.792),
		point(72.40625, 84.083),
		point(72.87500, 84.458),
		point(73.56250, 84.500),
		point(74.31250, 84.375),
		point(74.90625, 84.167),
		point(75.53125, 83.875),
		point(75.75000, 82.750),
		point(75.81250, 83.250),
		point(75.93750, 83.500),
		point(78.18750, 81.500),
		point(78.06250, 82.000),
		point(78.06250, 82.750),
		point(78.15625, 82.333),
		point(77.93750, 82.958),
		point(77.81250, 83.375),
		point(77.56250, 83.958),
		point(78.09375, 83.583),
		point(77.56250, 84.292),
		point(77.25000, 84.583),
		point(77.06250, 84.833),
		point(76.68750, 85.167),
		point(75.96875, 85.500),
		point(75.34375, 85.750),
		point(74.53125, 86.042),
		point(74.06250, 86.375),
		point(71.71875, 87.625),
		point(72.03125, 87.833),
		point(72.71875, 88.083),
		point(73.59375, 88.333),
		point(74.28125, 88.333),
		point(75.15625, 88.083),
		point(76.06250, 87.792),
		point(77.25000, 87.208),
		point(77.06250, 87.417),
		point(78.25000, 86.667),
		point(78.00000, 86.917),
		point(79.12500, 86.333),
		point(80.56250, 87.875),
		point(80.12500, 88.292),
		point(79.15625, 88.833),
		point(79.43750, 88.458),
		point(78.43750, 89.167),
		point(77.78125, 89.583),
		point(76.96875, 89.875),
		point(76.09375, 90.125),
		point(75.31250, 90.542),
		point(74.37500, 90.583),
		point(73.75000, 91.042),
		point(73.00000, 91.375),
		point(71.62500, 93.750),
		point(73.46875, 93.750),
		point(74.93750, 93.208),
		point(75.75000, 92.917),
		point(76.53125, 92.625),
		point(78.21875, 92.125),
		point(79.68750, 92.250),
		point(80.31250, 92.208),
	];


	createDebugRect(rect(93, 70, 10, 30));
	createDebugRect(rect(82, 70, 10, 30));
	createDebugRect(rect(71, 70, 10, 30));

	obsticalbes.forEach(e => add(obstiacle(e.x, e.y)));
	obsticalbes.forEach(e => add(obstiacle(e.x + 10 + 1, e.y)));
	obsticalbes.forEach(e => add(obstiacle(e.x + 20 + 2, e.y)));

	const targer0 = add(entities.apple(71 + 1, 70 + 28));
	const targer1 = add(entities.apple(82 + 1, 70 + 28));
	const targer2 = add(entities.apple(93 + 1, 70 + 28));

	[targer0, targer1, targer2].forEach(e => {
		const startPoint = e.x;
		const max = 8;
		let inremeting = true;
		e.serverUpdate = (delta) => {
			if (e.region?.subClients.length) {
				if (inremeting) {
					e.x += delta;
					if (e.x > startPoint + max) {
						inremeting = false;
					}
				} else {
					e.x -= delta;
					if (e.x < startPoint) {
						inremeting = true;
					}
				}
				updateEntity(e, true);
			}
		};

	});


	const pathFollowTest = (x: number, y: number, serverMap: ServerMap, world: World, target: ServerEntity ) => {
		const info = 'JAzO5f//AQC//93u//+zmW3/1ryR//Plq/+3w9H//6UA/yc4X///////Blur/3io3v97ApUAcAAIxAsoAEAZmZwABgADLhgEVWaMCVokMAiMiIEJXgABBJigJqqABBigLqruAGWgAAACAAEIAA5AAAADMwADAAAwADMw';
		const entity = pony(x, y) as NPC;
		entity.flags |= EntityFlags.NPC;
		entity.encryptedInfoSafe = encryptInfo(info);
		entity.options = { npc: true };
		setEntityName(entity, 'Path finder test');

		let flying = false;
		const flyingToggle = 3;
		let toggle = flyingToggle;

		let nodes: ServerEntity[] = [];
		entity.serverUpdate = (delta) => {
			if (entity.region?.subClients.length) {
				toggle -= delta;
				if (toggle < 0) {
					toggle = flyingToggle;
					flying = !flying;
					if (flying) {
						updateEntityState(entity, setPonyState(entity.state, EntityState.PonyFlying));
					} else {
						updateEntityState(entity, setPonyState(entity.state, EntityState.PonyStanding));
					}
				}
				const path = new PathFinder(serverMap, target, entity, undefined, flying);
				nodes.forEach(e => world.removeEntity(e, serverMap));
				nodes = [];
				path.find();
				if (path.unsuccessful) {
					entity.wayPoints = undefined;
				} else {
					entity.wayPoints = path.trace();
					for (const {x, y} of entity.wayPoints) {
						nodes.push(add(entities.devPoleBlue(x, y)));
					}
				}
			}
		};

		world.addEntity(entity, serverMap);
	};

	pathFollowTest(71 + 5, 70 + 5, map, world, targer0);
	pathFollowTest(82 + 5, 70 + 5, map, world, targer1);
	pathFollowTest(93 + 5, 70 + 5, map, world, targer2);

	add(entities.tent2bottom(84.18750, 90.500));
	add(entities.tent2bottom(87.43750, 90.625));
	add(entities.tent2bottom(89.62500, 90.458));

	add(entities.tent2bottom(84.18750, 90.500));
	add(entities.tent2bottom(88.43750, 90.625));
	add(entities.tent2bottom(89.62500, 90.458));
	add(entities.cliffFix(94.03125, 91.667));
	add(entities.cliffFix(94.93750, 91.708));
	add(entities.cliffFix(95.93750, 91.750));
	add(entities.cliffFix(96.90625, 91.792));
	add(entities.cliffFix(97.90625, 91.917));
	add(entities.cliffFix(99.03125, 92.000));
	add(entities.cliffFix(100.03125, 92.083));
	add(entities.cliffFix(101.03125, 92.042));
	add(entities.cliffFix(102.03125, 92.208));

	tentLong(140, 109, add);
	const entityWeapons = [
		weapons.wpnMeleeNPCGhoulbite
	];

	const spawnableGhoul: AutoSpawnable = {
		spawnables: [
			{ name: 'Ghoul', info: 'IBZnNjaslZVwQ0NTAgJxOjlxWTlbICBHGBhcMjFkKyFsMTBTIyJbLy5GHh5VKChdSyhbJCRZaVNVIyNWYTIkliBAFxfTAoxWoKYAAMhAIAwAAS6ACfhAIU0YKAToAAAgNgEqWxoEAnAXPhGMJQBwMJTpAHAyhWhNEgE6AAgDgazhKAOBpO0AAA==' }, ///red
			{ name: 'Ghoul', info: 'IC2QmWB/e3ejl2eKnGO4vGJtVSw7FhaBkVWApExRiyZxhW42R1Zwajs2QEhFQBk4SFVoT02BcEqbkFFem14VLRWBcjI2azAiORFxXyA/txGOgFF8fis41A+sxyBmagaWf1tmWkdmR0eHg01rWDKLfWOFdVeCcE5rXUN1ZESBcFB+aUNmWD14aEvWjOwOoCgAAVAgBBiAACjD3wAT/4ABxgoEEleAAC7CAYACKKgGAmmmmAHAnnnnQgkMNED4FmKKSfhCCwUVWX5hALU2Wm/4A4AFx15/8AcDA5DF8miQBjk4AQBMYnIfgDgYoIXPwglNED5yzTgAT0U1AV1UUgAWWzg=' }, //stablesuit
			{ name: 'Ghoul', info: 'IBuskpJeNjb/hYU9KCiefHyJXl6EYWF1T09XOjpwU2WrOjqRdnZxQUF8Xl6NX1+JZmamiIiKV1ehd0W5qTG1dl+XaVx8UkaeenqQekh+i0qgfUPTAIAGoAQAAMhAIAwAAS6ACfhAIU00SB0JABQARSwIDYBjXPgBANARlOk4AcAra97VxAExlnQACAJjOkoA4HUs7AA=' }, //boom collar
			{ name: 'Ghoul', info: 'ICiOb12eRUVgJydrOzt0Ly89KCh2SEiDWlp5PT13FhZxQUGOQECDUFBxPz+AYU+PeE9VjTx8TUJaTwBwjmGKPTSGUTmVUUCeWkebTTiRXTuEVUlqSjOOjV2Cjl2EYWF1T09XOjqDyU6FglxWOTGOgV2Ofl2Ocl2OYF3QCMgGoAIQA1AgBBiAABijXQAT8IBAR5AUCCSgAAIBIAEsw04CATgAJ6CKSaisAOALLsMMtNwBMXHXiMFB+CEAIAmAMUckAOAyuvTT0AA=' }, //one-eyed
			{ name: 'Ghoul', info: 'ICqmrJJZTjqmiHI9KCiPlnpyeGBvelabr3RuWVljbE+XmnmBeWxaRUWbenpka056g16gamqWnnyPooCXllm5ekqZmHgvZSd6qkBhXVGZo3iTnm+DjlyOmGuVnXuPmXt8iGVwWVldRkZHbkJwWUmSh2E28xxQbk14gkVjdC6BkRDRAIoGoCgIAMggBABgAACXQAT8IBBRpoSDkQAASwgGEEhRaKADIgBCkAhpwECuAnoIooIgQC0FJNRVaAJiuwzADgLTbjrwJICg/AUghJDEAQBwMcks0AcDPRTUAA==' } //collar+armor piece
		],
		doNotDespawn: true,
		spawnSafe: point(137, 96),
		triggerSafe:  point(120, 120),
		speed: 'walker',
		automaticArea: rect(120, 84, 16, 2),
		boundary: rect(120, 84, 25, 30),
		//predefinedDespawnTriggers: [point(55, 81)], // when target walks on depsawn trigger it will despawn entity
		//predefinedTriggers: [point(52, 84), point(55, 89), point(50, 91), point(46, 89), point(47, 84)], // manually set triggers ingores automaticArea
		//predefinedSpawns: [point(51, 88)], // will find closest point to target and spawn entity there ignores automaticArea
		 defaultTrigger: entities.trigger1x1,
	};
	const spawnableFeralGhoul: AutoSpawnable = {
		spawnables: [
			{ name: 'Feral ghoul', info: 'IByIejyVZlawhmxQSDGggTrEdjpXTDFLQSlPRCkpIhJ8XDZ8bzZWNRtsSBCubjnPYw+JTU1BOCIpIxOPcB9/ZSB/QyBOQiZfUzdhJg1THwpmKRBuKw/XhKAGoAIAAUhAIAwAAS6ACf/AAOaJAJTcAAigA9ECggKYoMIA4DYBbGsd8lAI+DGIFGU+IAcADStbWr/gBwC1rWrQP8CCEl8YEAOAWrSlK2/wA4Ba1s63z+A=' }
		],
		doNotDespawn: true,
		spawnSafe: point(137, 96),
		triggerSafe: point(135, 120),
		speed: 'trotsprinter',
		automaticArea:  rect(140, 84, 4, 2),
		boundary: rect(120, 84, 25, 30),
		defaultTrigger: entities.trigger1x1,
	};
	const behaviourGhoul: AutoChaserBehavior = {
		onDespawnEntity: entities.npcDespawn,
		onKillEntity: 	entities.npcDeathBlood,
		onSpawnEntity: 	entities.npcSpawnBlack,
		weapons: entityWeapons,
		dropItems: [
			{ inv: invBanana, chance: 22 },
			{ inv: invApple, chance: 22 },
			{ inv: invPear, chance: 22 },
			{ inv: invMango, chance: 22 },
			{ inv: invMuffin, chance: 22 },
			{ inv: invLime, chance: 22 },
			{ inv: invCarrot, chance: 22 },
			{ inv: invLemon, chance: 22 },
			{ inv: invMRE, chance: 7 },
			{ inv: invWhiskey, chance: 5 },
			{ inv: invVodka, chance: 5 },
		],
		respawnTime: SECOND * 2,
		despawnRespawnTime: SECOND * 2,
	};
	const behaviourFeralGhoul: AutoChaserBehavior = {
		onDespawnEntity: entities.npcDespawn, // in case if it gets stuck it will despawn
		onKillEntity: 	entities.npcDeathBlood,
		onSpawnEntity: 	entities.npcSpawnBlack,
		weapons: entityWeapons,
		dropItems: [
			{ inv: invMedicineCarex, chance: 33 },
			{ inv: invPizzaSpoiled, chance: 50 },
		],
		overrideHealth: 250,
		overrideDamage: 45,
		respawnTime: SECOND * 2,
		despawnRespawnTime: SECOND * 2,
	};

		world.aiController!.add(new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul));
		world.aiController!.add(new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul));
		world.aiController!.add(new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul));
		world.aiController!.add(new DeadlyChaseNPCAutoSpawnable(spawnableFeralGhoul, map, world, behaviourFeralGhoul));


		createFollowNpc(20, 116, 'Follower', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', map, world);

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
			doNotDespawn: true,
			automaticArea: rect(105, 120, 10, 10),
			spawnSafe: point(105, 120), // Provide area where entity can saifly spawn in case if it fails to find spawn point
			triggerSafe: point(105, 120), // Provide area where an fallback trigger can saifly apear in case if it fails to find spot for trigger point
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
			automaticArea: rect(75, 120, 10, 10),
		};

		const spawnable3: AutoSpawnable = {
			...spawnable,
			speed: 'walker',
			automaticArea: rect(90, 120, 10, 10),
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
			const selfTrade = createNpc(44, 12 , 'Self trade', 'IAb/AADapSD/1wA2W36/s04E/wR7AJIAEyE3ABPwADAAMIAOCAYIBAAQgoS2AAQQgBgA', {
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
							for (let i = 0; i < region.subClients.length; i++) {
								pushUpdateEntityToClient(region.subClients[i], update);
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
							world.serverServices.services.playerTrade.requestTrade(selfClient, fakeClient);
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
					add(convertToKillable(entities.cap(45 + (i * 0.25), 83 + (j * 0.25)), map, world));
				}
			}

			add(convertToKillable(entities.cap(60, 86), map, world));
		}
		if (DEVELOPMENT || BETA) {
			add(convertToKillable(entities.target1(50, 15), map, world));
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
