import * as fs from 'fs';
import { pathTo } from '../paths';
import { World, goToMap } from '../world';
import { createServerMap, deserializeMap, snapshotTiles, setTile, lockTile, lockTiles } from '../serverMap';
import { TileType, MessageType, ServerFlags, MapFlags } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import {
	addSpawnPointIndicators, pickEntity,
	pickCap, pickCapPurse, pickCapMedkit, createRadroach, removeSeasonalObjects,
	pickUpEntity, createAnimatedSkeleton, createLandmine, convertToKillable, mainMinimapMap } from './utils/mapUtils';
import {
	give, createSign, createSignWithText
} from '../controllerUtils';
import { ServerEntity, ServerMap, KillableServerEntity, MapUsage } from '../serverInterfaces';
import { logger } from '../logger';
import { getEntityTypeName, /* GhostAnimation,*/ DogDarkAnimation,
	ParticleRadiationAnimation, RavenAnimation } from '../../common/entities';
import { holdItem } from '../playerUtils';
import {  point, random, sample } from '../../common/utils';
import { /*tileHeight,*/ SECOND, MINUTE } from '../../common/constants';
import { setEntityName, updateEntityOptions, setEntityAnimation } from '../entityUtils';
//import { toWorldX } from '../../common/positionUtils';
import { deserializeTilesFromString } from '../../common/compress';
import * as ctrl from '../controllers';
import { FlyingCritterController } from '../controllers';
import { isNightTime } from '../../common/timeUtils';
import { placeInRow, partyhouse, woodenbridge, caveElevator, pierBridge } from '../mapBuildings';
import { spawnGhoul, spawnDeathGrip } from '../serverUtils';
import { dogDialogueFull, createRandomDialogue, } from '../dialogues';

import { invWhiskey, invVodka, invMRE, invBanana, invApple, invPear, invMango, invMuffin, invLime, invCarrot, invLemon, invPizzaSpoiled, invMedicineCarex } from '../../common/inventory';
import * as weapons from '../../common/weapons';
import { createNPCNeutral } from '../npc/NPCNeutral';
import { createNPCNitroExpress } from '../npc/NPCNitroExpress';
import { createNPCCopperCaps } from '../npc/NPCCopperCaps';
import { getNextToyOrExtra } from '../toysServer';
import { AutoChaserBehavior, AutoSpawnable, DeadlyChaseNPCAutoSpawnable } from '../npc/npcUtils/deadlyChaseNPCAutoSpawnable';
import { GiantAI, GiantProperties } from '../npc/npcUtils/giantAI';
import { ChaserBehavior } from '../npc/npcUtils/deadlyChaseNPCCore';
import * as inv from '../../common/inventory';
import { createRewardWithGifts } from '../npc/npcUtils/giftReward';
import { Season, Holiday, MapType } from '../../common/interfaces/commonInterfaces';

//const mainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'main1.json'), 'utf8'));
const mainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'mainOld.json'), 'utf8'));
const mainMapTiles = deserializeTilesFromString(mainMapData.tiles);
// const mainMapTiles =  upscaleTiles(20, 50, deserializeTiles(mainMapData.tiles), TileType.Grass);


interface AIRefs {
	giantAi?: GiantAI;
}

/*function createCookieTable(x: number, y: number) {
	return entities.cookieTable(x, y + 0.5) as ServerEntity;
}*/

const copperCapsPos = point(38.375, 41.625);
function addSeasonalObjects(world: World, map: ServerMap, season: Season, holiday: Holiday, aiRefs: AIRefs) {
	const isWinter = season === Season.Winter;
	const isAutumn = season === Season.Autumn;
	const isSpring = season === Season.Spring;
	//const isSummer = season === Season.Summer;
	const isHalloween = holiday === Holiday.Halloween;
	const isChristmas = holiday === Holiday.Christmas;
	const isNewYears = holiday === Holiday.NewYears;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	/*function addEntities(entities: ServerEntity[]) {
		return entities.map(add);
	}*/

	const addRaven = (x: number, y: number, name: string, raisedZ = false) => {
		const entity = raisedZ ? add(entities.ravenZ(x, y)) :  add(entities.ravenSaloon(x, y));
		setEntityName(entity, name);
		entity.options = { npc: true };
		const MAX_TIME = 30;
		const MIN_TIME = 10;

		let headDelay = 0;
		let ravenLeft = false;
		let ravenTurning = false;

		entity.serverUpdate = delta => {
			headDelay -= delta;

			if (headDelay < 0) {
				if (ravenTurning) {
					setEntityAnimation(entity, ravenLeft ? RavenAnimation.ravenleft : RavenAnimation.ravenRight);
					ravenLeft = !ravenLeft;
					ravenTurning = false;
					headDelay = random(MIN_TIME, MAX_TIME);
				} else {
					ravenTurning = true;
					setEntityAnimation(entity, ravenLeft ? RavenAnimation.ravenTurnLeft : RavenAnimation.ravenTurnRight );
					headDelay = 0.5;
				}
			}
		};
	};

	const addRavenSaloonXmas = (x: number, y: number, name: string) => {
		const entity = add(entities.ravenSaloonXmas(x, y));
		setEntityName(entity, name);
		entity.options = { npc: true };
		const MAX_TIME = 30;
		const MIN_TIME = 10;

		let headDelay = 0;
		let ravenLeft = false;
		let ravenTurning = false;

		entity.serverUpdate = delta => {
			headDelay -= delta;

			if (headDelay < 0) {
				if (ravenTurning) {
					setEntityAnimation(entity, ravenLeft ? RavenAnimation.ravenleft : RavenAnimation.ravenRight);
					ravenLeft = !ravenLeft;
					ravenTurning = false;
					headDelay = random(MIN_TIME, MAX_TIME);
				} else {
					ravenTurning = true;
					setEntityAnimation(entity, ravenLeft ? RavenAnimation.ravenTurnLeft : RavenAnimation.ravenTurnRight );
					headDelay = 0.5;
				}
			}
		};
	};


	addRaven(146.90625, 15.84, 'Dodo', true);
	if (isChristmas || isNewYears) {
		addRavenSaloonXmas(42.0625, 71, 'Chirp');
	} else {
		addRaven(42.0625, 71, 'Chirp');
	}

	function addSnowpony(x: number, y: number, type: number) {
		const snowpony = entities.snowponies[type - 1];
		const entity = add(snowpony(x, y));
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

	/*addHollyDecoration(65, 71, true, false, true, false);
	addHollyDecoration(64, 76);
	addHollyDecoration(55, 76, true, false);*/

	//trader dog
	const addDogDark = (x: number, y: number) => {
		const entity = add(entities.dogDark(x, y));
		if (entity.serverFlags === undefined) {
			entity.serverFlags = ServerFlags.Seasonal;
		} else {
			entity.serverFlags! |= ServerFlags.Seasonal;
		}
		setEntityName(entity, 'Barker');
		entity.options = { npc: true };

		let headDelay = 4;

		entity.boopY = -0.125;
		entity.boopX = -0.125;
		const dialogue = createRandomDialogue({
			...dogDialogueFull,
			entity,
			boopDelay: 10,
			onBoop: () => {
				setEntityAnimation(entity, DogDarkAnimation.dog2Pat);
				headDelay = 5;
			}
		});

		entity.serverUpdate = delta => {
			headDelay -= delta;

			const said = dialogue.update(delta);
			if (said) {
				setEntityAnimation(entity, DogDarkAnimation.dog2Idle);
			}

			if (headDelay < 0) {
				setEntityAnimation(entity, DogDarkAnimation.dog2Head);
				headDelay = random(12, 20, true);
			}
		};
	};

	const addDogDarkXmas = (x: number, y: number) => {
		const entity = add(entities.dogDarkXmas(x, y));
		if (entity.serverFlags === undefined) {
			entity.serverFlags = ServerFlags.Seasonal;
		} else {
			entity.serverFlags! |= ServerFlags.Seasonal;
		}
		setEntityName(entity, 'Barker');
		entity.options = { npc: true };

		let headDelay = 4;

		entity.boopY = -0.125;
		entity.boopX = -0.125;

		const dialogue = createRandomDialogue({
			...dogDialogueFull,
			entity,
			boopDelay: 10,
			onBoop: () => {
				setEntityAnimation(entity, DogDarkAnimation.dog2Pat);
				headDelay = 5;
			}
		});

		entity.serverUpdate = delta => {
			headDelay -= delta;

			const said = dialogue.update(delta);
			if (said) {
				setEntityAnimation(entity, DogDarkAnimation.dog2Idle);
			}

			if (headDelay < 0) {
				setEntityAnimation(entity, DogDarkAnimation.dog2Head);
				headDelay = random(12, 20, true);
			}
		};
	};

	//################################################## Giant code start
	const restrictedAreaCave = rect(71, 29, 8, 10);
	const restrictedAreaCopper = rect(33, 38, 10, 10);
	const restrictedAreaNitro = rect(16, 9, 11.5, 12);
	if (DEVELOPMENT) {
		// [
		// 	restrictedAreaCave,
		// 	restrictedAreaCopper,
		// 	restrictedAreaNitro,
		// ].forEach(area => {
		// 	[
		// 		world.addEntity(entities.devPoleGreen(area.x, area.y), map),
		// 		world.addEntity(entities.devPoleGreen(area.x + area.w, area.y), map),
		// 		world.addEntity(entities.devPoleGreen(area.x, area.y + area.h), map),
		// 		world.addEntity(entities.devPoleGreen(area.x + area.w, area.y + area.h), map),
		// 	].forEach(e => setEntityName(e, 'Restricted area'));
		// });
	}

	const behavior: ChaserBehavior = {
		onDespawnEntity: entities.npcGrinchDeath,
		onKillEntity: 	entities.npcGrinchDeath,
		onSpawnEntity: 	entities.dummy,
		overrideHealth: 5000,
		healthScaleFactor: 75,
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
		onDespawnEntity: entities.npcDespawn,
		onKillEntity: 	entities.npcDeathSnow,
		onSpawnEntity: 	entities.npcSpawn,
		overrideHealth: 300,
		healthScaleFactor: 50,
		damageScaleFactor: 0.5,
		killableConfig: {
			hitboxRadius: 2,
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
	// //						area 					trigger safe
	// const topLeft = 	[rect(14, 23, 10, 10), point(14, 23,)];
	// const topRight = 	[rect(128, 16, 10, 10), point(128, 16,)];
	// const bottomLeft = 	[rect(0, 134, 10, 10), point(0, 134,)];
	// const bottomRight = [rect(116, 139, 10, 10), point(116, 139,)];
	// const additionalNpcAutoSpawn: AIPropsAutoSpawn[] = [
		// 	topLeft,
	// 	topRight,
	// 	bottomLeft,
	// 	bottomRight,
	// ].map(def => {
	// 	const automaticArea = def[0] as Rect;
	// 	const triggerSafe = def[1] as Point;
	// 	const obj: AIPropsAutoSpawn= {
	// 		behavior: {
	// 			...behaviorAdditionalEnemies,
	// 			respawnTime: SECOND * 15,
	// 		},
	// 		spawnable: {
	// 			spawnables:[{
	// 				name: 'Santa Claws',
	// 				info: 'IBLPgoK5Kir/uLjfrQ1vISHIgINmZmaamppqHiP/6t2vXV396p5wHx//AACGLjOUPT337aHAlAfZAIABMAYhQgEAeMAE/BABIABoAAsEA0QEMVDCQ6IYCnhABMkAKzAgFsa1qsAh3TAA0igB6YhhCMYwRRLWxCEAQgABIABAAKGAsoQASAA=',
	// 			},
	// 			{
	// 				name: 'Dead Moroz',
	// 				info: 'IBOsz84gbNqx8v9qh4ZBc5h5q8+b1f//pQC63vg+PIv96p5maK4xQ4xmZmY5OTlKYdhBSmtdba/37aHDApAJADqEAgDwgAn4AAJAANAAFggGSGUMc5AACEwAJ+DYKWphMADYgKA58HvhGAEYoAamIYSnOcIJWwEMSEIIQBEAOKkIQgAAQRRLWzgABAA=',
	// 			}],
	// 			speed: 'walker',
	// 			restrictedAreas,
	// 			automaticArea,
	// 			triggerSafe
	// 		}
	// 	};
	// 	return obj;
	// });
	const restrictedAreas = [restrictedAreaCave, restrictedAreaNitro, restrictedAreaCopper];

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
				restrictedAreas,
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
					speed:'sprinter',
					restrictedAreas,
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
					speed:'sprinter',
					restrictedAreas,
				},
				x: 125,
				y: 154.
			},
		],

		rewardOnDamage: createRewardWithGifts(333, world, map),
		// sign
		cooldownActivated: entities.npcGrinchSpawn2,
		cooldownSign: entities.npcGrinchSpawn1,

		bigCooldown: 28800, //spawns each 8 hours after death 28800
		smallCooldown: 999,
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
				'.-. .- -- . -. --- --- -.. .-.. . ...',
				'Never gonna gift you coal and hurt you',
				'Who says "oh oh oh"? Santael Clauson',
				'Why is Rudolph\'s nose red? To signal the planes flying around to prevent collisions',
				'What do elves eat between their breaks? Santa-wiches',
				'What does Santa eat for breakfast? Mistle-toast',
				'DESTROY GHOULINCH',
				'STOP READING',
				'Screenshot is a great way to cheat the system',
				'... - .-. .. .--. . ...',
				'Bet you asked someone to provide all the text\nas it is too fast for you to read it',
				'(Ping-Pong secretly works for Santa)',
				'"Denying Santa should be made a federal crime" - Z',
				'(You) are on the naughty list'
			]
		}
	};
	//################################################## Giant code end

	if (isAutumn) {
		add(entities.leaves2(68, 45));
		add(entities.leaves3(61.20, 71));
		add(entities.leaves3(33.4375, 44.25));
		add(entities.leaves3(86, 47.25));
		add(entities.leaves4(83.125, 64.209));
		add(entities.leaves4(88, 58));
		add(entities.leaves4(71, 47));
		add(entities.leaves4(45, 76.20));
		add(entities.leaves5(69, 52.46));
		add(entities.leaves5(40.65625, 41.875));
		add(entities.leaves3(70.4375, 69.92));
		add(entities.leaves4(57, 89));
		add(entities.leaves4(117.28, 46));
		add(entities.leaves2(61, 86));
		add(entities.leaves3(66, 87));
		add(entities.leaves1(81.9375, 91));
		add(entities.leaves2(103.28125, 100.5));
		add(entities.leaves3(92, 93));
		add(entities.leaves4(100.75, 91.917));
		add(entities.leaves5(90, 85));
		add(entities.leaves1(93, 77));
		add(entities.leaves2(83.90625, 81));
		add(entities.leaves3(77, 82));
		add(entities.leaves4(75, 84));
		add(entities.leaves5(77, 91));
		add(entities.leaves1(84, 92));
		add(entities.leaves2(83, 97));
		add(entities.leaves3(81.71875, 92.625));
		add(entities.leaves4(93.5, 90.5));
		add(entities.leaves5(97, 87.209));
		add(entities.leaves1(75, 81));
		add(entities.leaves1(79, 77));
		add(entities.leaves2(85.96875, 80.875));
		add(entities.leaves3(87, 71));
		add(entities.leaves5(106.4375, 112.5));
		add(entities.leaves5(102.40625, 101.709));
		add(entities.leaves5(129.96875, 122.5));
		add(entities.leaves5(146.90625, 111.834));
		add(entities.leaves5(141.63, 135.04));
		add(entities.leaves4(112.40625, 127.709));
		add(entities.leaves4(143.69, 133.38));
		add(entities.leaves4(147.3125, 113.75));
		add(entities.leaves4(150.44, 93.88));
		add(entities.leaves4(85.15625, 82.5));
		add(entities.leaves4(117.6875, 111.2917));
		add(entities.leaves3(153.25, 94.96));
		add(entities.leaves3(156.44, 108.96));
		add(entities.leaves3(142.63, 134.71));
		add(entities.leaves3(151.44, 130));
		add(entities.leaves1(101, 114.71));
		add(entities.leaves3(102, 111.46));
		add(entities.leaves3(111.4375, 128.875));
		add(entities.leaves3(96.875, 82.875));
		add(entities.leaves3(119.125, 112.875));
		add(entities.leaves3(132.94, 105.29));
		add(entities.leaves2(148.88, 82.13));
		add(entities.leaves2(98.84375, 81.542));
		add(entities.leaves2(106.5, 115));
		add(entities.leaves2(130.06, 94.63));
		add(entities.leaves2(120.56, 106));
		add(entities.leaves2(157.90625, 120.5));
		add(entities.leaves2(134.15625, 137.959));
		add(entities.leaves1(157.69, 88.71));
		add(entities.leaves1(149.69, 80.13));
		add(entities.leaves1(95.75, 82.25));
		add(entities.leaves1(108.63, 113.38));
		add(entities.leaves1(116.81, 116.79));
		add(entities.leaves1(108.125, 115.375));
		add(entities.leaves2(34.34375, 43.125));
		add(entities.leaves3(56.81, 17.17));
		add(entities.leaves1(50.16, 31.04));
		add(entities.leaves5(30.59, 66));
		add(entities.leaves5(32.41, 54));
		add(entities.leaves5(10.40625, 58.2917));
		add(entities.leaves4(25.91, 77.17));
		add(entities.leaves4(22.81, 66.79));
		add(entities.leaves3(29.69, 54.54));
		add(entities.leaves3(28.97, 64.92));
		add(entities.leaves3(24.41, 79.54));
		add(entities.leaves3(4.09375, 67.125));
		add(entities.leaves2(24.94, 67.25));
		add(entities.leaves2(34.81, 68.46));
		add(entities.leaves2(32.13, 56.08));
		add(entities.leaves2(2.15625, 68.125));
		add(entities.leaves2(29.03, 77.38));
		add(entities.leaves1(28.75, 66.67));
		add(entities.leaves1(31.38, 78.63));
		add(entities.leaves5(25.40625, 41.834));
		add(entities.leaves5(6.75, 41.75));
		add(entities.leaves4(29.25, 34.25));
		add(entities.leaves4(9.1875, 21.125));
		add(entities.leaves4(33.0625, 31.96));
		add(entities.leaves3(24.03125, 48.625));
		add(entities.leaves3(8.81, 47.42));
		add(entities.leaves3(11.28125, 25.375));
		add(entities.leaves2(32.19, 35.04));
		add(entities.leaves2(31.84375, 26.5));
		add(entities.leaves2(15.71875, 47.542));
		add(entities.leaves5(22.65625, 4.625));
		add(entities.leaves5(46.9375, 5.5));
		add(entities.leaves4(1.3125, 14.67));
		add(entities.leaves4(38.94, 5.75));
		add(entities.leaves4(30.1875, 18.21));
		add(entities.leaves3(28.625, 19.209));
		add(entities.leaves3(2.1875, 4));
		add(entities.leaves2(7.75, 6.084));
		add(entities.leaves1(20.44, 5.21));
		add(entities.leaves5(77.75, 5.25));
		add(entities.leaves4(75.16, 3.92));
		add(entities.leaves3(87, 20.79));
		add(entities.leaves2(71, 7.08));
		add(entities.leaves1(87.625, 3.5));
		add(entities.leaves1(91.88, 2.29));
		add(entities.leaves1(73.13, 8.08));
		add(entities.leaves1(72.03, 23));
		add(entities.leaves1(82.34, 20.67));
		add(entities.leaves5(123, 9.67));
		add(entities.leaves5(146.3125, 34.7917));
		add(entities.leaves4(117.25, 8.417));
		add(entities.leaves4(99.06, 37.79));
		add(entities.leaves3(109.03, 24.79));
		add(entities.leaves3(97.16, 36.79));
		add(entities.leaves3(125.94, 12.38));
		add(entities.leaves3(123.09, 12.08));
		add(entities.leaves3(117.41, 34.42));
		add(entities.leaves3(127.53, 38.17));
		add(entities.leaves2(115.56, 34.75));
		add(entities.leaves2(109.53125, 33.17));
		add(entities.leaves2(108.41, 25.54));
		add(entities.leaves2(113.69, 21.25));
		add(entities.leaves2(108.09375, 5.34));
		add(entities.leaves2(103.63, 35.42));
		add(entities.leaves2(123.16, 36.71));
		add(entities.leaves1(121.91, 6.42));
		add(entities.leaves1(121.84, 9));
		add(entities.leaves1(124.28, 13.38));
		add(entities.leaves1(146.75, 36.75));
		add(entities.leaves1(103.75, 23.79));
		add(entities.leaves4(136.75, 8.54));
		add(entities.leaves2(148.34375, 6));
		add(entities.leaves3(146.5, 6));
		add(entities.leaves4(147.59375, 7.375));
		add(entities.leaves1(115.78, 44));
		add(entities.leaves2(117.47, 43.38));
		add(entities.leaves3(103.44, 44.88));
		add(entities.leaves2(102.97, 46.21));
		add(entities.leaves1(104.03, 46));
		add(entities.leaves4(97.44, 64.04));
		add(entities.leaves2(96.56, 62.67));
		add(entities.leaves3(118.56, 69.04));
		add(entities.leaves2(116.56, 69.13));
		add(entities.leaves1(117.59, 68.46));
		add(entities.leaves1(119.34, 70.96));
		add(entities.leaves2(87.4375, 44.96));
		add(entities.leaves4(148.13, 80.63));
		add(entities.leaves2(147.16, 79.13));
		add(entities.leaves2(139.81, 83.63));
		add(entities.leaves3(141.75, 85.67));
		add(entities.leaves1(141.19, 84.75));
		add(entities.leaves1(133.78, 67.58));
		add(entities.leaves1(142.66, 86));
		add(entities.leaves2(131.22, 95.79));
		add(entities.leaves1(125.72, 99.46));
		add(entities.leaves1(120.21875, 111.5));
		add(entities.leaves1(156.53125, 119));
		add(entities.leaves2(132.94, 107));
		add(entities.leaves4(137.22, 137.63));
		add(entities.leaves4(110.41, 130.33));
		add(entities.leaves4(118.78, 138.54));
		add(entities.leaves2(116.84, 137.79));
		add(entities.leaves2(112.13, 130.17));
		add(entities.leaves3(25.44, 84.75));
		add(entities.leaves1(26.38, 83.79));
		add(entities.leaves4(82.03125, 112));
		add(entities.leaves5(84.71875, 127.25));
		add(entities.leaves1(82.5, 111.25));
		add(entities.leaves5(41.75, 82.58));
		add(entities.leaves1(52.281, 45.25));
		add(entities.leaves1(55.031, 19.875));
		add(entities.leaves1(14.594, 34.958));
		add(entities.leaves1(4.594, 20));
		add(entities.leaves5(103.938, 17.042));
		add(entities.leaves5(100.813, 24.583));
		add(entities.leaves3(108.594, 10.333));
		add(entities.leaves1(111.406, 2.625));
		add(entities.leaves3(109.406, 4));
		add(entities.leaves2(111.406, 17.5));
		add(entities.leaves3(99.344, 17.333));
		add(entities.leaves5(68.844, 22.208));
		add(entities.leaves5(63.781, 22.167));
		add(entities.leaves5(61.375, 28.208));
		add(entities.leaves5(56.313, 12.208));
		add(entities.leaves5(56.969, 4.917));
		add(entities.leaves5(69.313, 5.208));
		add(entities.leaves5(71.750, 2));
		add(entities.leaves5(79.750, 3));
		add(entities.leaves5(74.625, 14.25));
		add(entities.leaves4(67.906, 3.542));
		add(entities.leaves4(66.906, 18.667));
		add(entities.leaves4(63.688, 28.042));
		add(entities.leaves4(79.750, 13.5));
		add(entities.leaves2(82.406, 21.583));
		add(entities.leaves1(84.969, 22.333));
		add(entities.leaves3(69.719, 20.25));
		add(entities.leaves3(63.125, 19.125));
		add(entities.leaves1(57.719, 33.292));
		add(entities.leaves1(54.094, 22.542));
		add(entities.leaves1(58.781, 8.333));
		add(entities.leaves1(54.750, 6.583));
		add(entities.leaves1(67.5, 7.208));
		add(entities.leaves1(73.156, 10.083));
		add(entities.leaves1(78.844, 11.5));
		add(entities.leaves1(107.625, 20.458));
		add(entities.leaves2(98.938, 21.542));
		add(entities.leaves3(88.156, 33.208));
		add(entities.leaves2(89.563, 36.667));
		add(entities.leaves1(91.094, 37.417));
		add(entities.leaves2(79.875, 34.958));
		add(entities.leaves4(79.5, 30.125));
		add(entities.leaves1(78.813, 29.125));
		add(entities.leaves3(69.438, 29.792));
		add(entities.leaves1(39.406, 34.5));
		add(entities.leaves1(14.375, 41.083));
		add(entities.leaves1(37.5, 13.5));
		add(entities.leaves3(48.906, 14.125));
		add(entities.leaves3(30.469, 62.125));
		add(entities.leaves1(109.031, 148.292));
		add(entities.leaves2(110.5, 152.542));
		add(entities.leaves2(94.656, 142.667));
		add(entities.leaves1(90.469, 152.333));
		add(entities.leaves4(67.375, 148));
		add(entities.leaves2(75.938, 149.042));
		add(entities.leaves4(58.438, 156.833));
		add(entities.leaves1(49.094, 136.667));
		add(entities.leaves3(39.719, 147.292));
		add(entities.leaves3(45.813, 113.083));
		add(entities.leaves1(41.938, 118));
		add(entities.leaves1(36.906, 103.167));
		add(entities.leaves2(2.688, 130.208));
		add(entities.leaves2(16.656, 14));
		add(entities.leaves1(24.281, 13.833));
		add(entities.leaves1(7.156, 13.958));
		add(entities.leaves1(66.406, 22.750));
		add(entities.leaves1(60.469, 6.667));
		add(entities.leaves3(63.219, 2.458));
		add(entities.leaves3(101.688, 8.042));
		add(entities.leaves1(97.25, 8.708));
		add(entities.leaves4(83.906, 3.5));
		add(entities.leaves1(82.625, 5.417));
		add(entities.leaves2(138.188, 3.750));
	}

	if (isWinter) {
		add(entities.drownedChar1Winter(102.46875, 155.75));
		addSnowpony(17.84375, 152.5, 6);
		addSnowpony(44, 57, 1);
		addSnowpony(65, 64, 1);
		addSnowpony(68.5, 65, 2);
		addSnowpony(84, 56, 2);
		addSnowpony(67, 82, 1);
		addSnowpony(59, 87, 2);
		addSnowpony(88.40625, 150, 3);
		addSnowpony(87.4375, 132.875, 6);
		addSnowpony(77.9375, 124.125, 3);
		addSnowpony(115.09, 109.13, 5);
		addSnowpony(104.375, 115.625, 3);
		addSnowpony(88.44, 104.71, 7);
		addSnowpony(106, 86.13, 9);
		addSnowpony(107.31, 86.67, 8);
		addSnowpony(87.88, 92.33, 5);
		addSnowpony(108, 58.83, 1);
		addSnowpony(85.09, 56.92, 1);
		addSnowpony(83.38, 57.25, 6);
		addSnowpony(66.03, 83.13, 7);
		addSnowpony(51.69, 102.38, 1);
		addSnowpony(69.41, 112, 1);
		addSnowpony(67.84, 111.17, 4);
		addSnowpony(49.1875, 144.25, 9);
		addSnowpony(65.03125, 122.17, 7);
		addSnowpony(65.03, 156.46, 2);
		addSnowpony(59.78125, 135.875, 3);
		addSnowpony(123.46875, 149.96, 3);
		addSnowpony(136.06, 156, 7);
		addSnowpony(141.22, 130.92, 5);
		addSnowpony(99.875, 142, 2);
		addSnowpony(127.03125, 110, 4);
		addSnowpony(139.625, 100.75, 3);
		addSnowpony(126.75, 83.125, 2);
		addSnowpony(137.13, 67, 7);
		addSnowpony(99.875, 67.75, 2);
		addSnowpony(122.96875, 40.75, 2);
		addSnowpony(153.34, 51, 5);
		addSnowpony(156.78125, 77.75, 3);
		addSnowpony(110.9375, 47, 8);
		addSnowpony(141.40625, 55.375, 3);
		addSnowpony(156.31, 124.88, 3);
		addSnowpony(149, 150, 6);
		addSnowpony(54.41, 132.83, 8);
		addSnowpony(101.4375, 8.5, 1);
		addSnowpony(89, 39, 4);
		addSnowpony(141, 22.5, 5);
		addSnowpony(141.875, 6.625, 6);
		addSnowpony(126.84375, 35.125, 7);
		addSnowpony(158.6875, 21.375, 8);
		addSnowpony(41, 75, 1);
		addSnowpony(25.25, 90.63, 2);
		addSnowpony(27.56, 102.08, 3);
		addSnowpony(3.4375, 158.25, 4);
		addSnowpony(50.84375, 120, 5);
		addSnowpony(12.65625, 135.5, 7);
		addSnowpony(3, 150.63, 8);
		addSnowpony(35.09, 151.63, 1);
		addSnowpony(25.5, 125.5, 2);
		addSnowpony(15.719, 49.5, 7);
		addSnowpony(26.469, 19.625, 3);
		addSnowpony(52.125, 17.833, 1);
		addSnowpony(60.938, 8.875, 7);
		addSnowpony(79.406, 34.917, 6);


		addSnowPile(entities.snowPileBig(67.06, 78.46));
		addSnowPile(entities.snowPileMedium(65.25, 77.21));
		addSnowPile(entities.snowPileSmall(61.13, 70.34));
		addSnowPile(entities.snowPileSmall(68.44, 71.25));
		addSnowPile(entities.snowPileBig(74.84, 93.792));
		addSnowPile(entities.snowPileSmall(75.6875, 94.875));
		addSnowPile(entities.snowPileBig(52.97, 59.5));
		addSnowPile(entities.snowPileBig(82.28125, 45.67));
		addSnowPile(entities.snowPileSmall(82.94, 65.04));
		addSnowPile(entities.snowPileBig(116.5625, 78.459));
		addSnowPile(entities.snowPileSmall(122.19, 83.38));
		addSnowPile(entities.snowPileSmall(137.90625, 67.17));
		addSnowPile(entities.snowPileBig(144.3125, 107));
		addSnowPile(entities.snowPileMedium(143.21875, 106.67));
		addSnowPile(entities.snowPileSmall(148.5, 98.88));
		addSnowPile(entities.snowPileMedium(115.75, 97.75));
		addSnowPile(entities.snowPileMedium(139.81, 84.792));
		addSnowPile(entities.snowPileMedium(137.53, 98.79));
		addSnowPile(entities.snowPileMedium(115, 46.75));
		addSnowPile(entities.snowPileBig(157.78125, 133.5));
		addSnowPile(entities.snowPileSmall(140.25, 144.0417));
		addSnowPile(entities.snowPileSmall(98.3125, 141.25));
		addSnowPile(entities.snowPileBig(95.65625, 130.084));
		addSnowPile(entities.snowPileBig(74.34, 157.38));
		addSnowPile(entities.snowPileSmall(73.19, 155.96));
		addSnowPile(entities.snowPileSmall(89.34375, 143));
		addSnowPile(entities.snowPileBig(69.59, 134.125));
		addSnowPile(entities.snowPileMedium(84.66, 130.25));
		addSnowPile(entities.snowPileMedium(77.65625, 117.625));
		addSnowPile(entities.snowPileSmall(78.125, 118.584));
		addSnowPile(entities.snowPileSmall(78.21875, 133.83));
		addSnowPile(entities.snowPileBig(72.84, 106.33));
		addSnowPile(entities.snowPileMedium(63.41, 121.63));
		addSnowPile(entities.snowPileSmall(64.91, 122.29));
		addSnowPile(entities.snowPileTiny(71.06, 70.04));
		addSnowPile(entities.snowPileTiny(64.25, 77.88));
		addSnowPile(entities.snowPileTiny(44.41, 76.17));
		addSnowPile(entities.snowPileTiny(51.28, 69));
		addSnowPile(entities.snowPileTiny(74.56, 83.79));
		addSnowPile(entities.snowPileTinier(64.72, 78.29));
		addSnowPile(entities.snowPileTinier(67.31, 71.04));
		addSnowPile(entities.snowPileTinier(60.56, 69.21));
		addSnowPile(entities.snowPileTinier(51.44, 58.875));
		addSnowPile(entities.snowPileTinier(74.19, 84.25));
		addSnowPile(entities.snowPileTiny(49.75, 87));
		addSnowPile(entities.snowPileTiny(77.31, 100.83));
		addSnowPile(entities.snowPileTiny(76.8125, 128.5));
		addSnowPile(entities.snowPileTiny(74.25, 106.83));
		addSnowPile(entities.snowPileTinier(76.22, 118.58));
		addSnowPile(entities.snowPileTinier(73.75, 107));
		addSnowPile(entities.snowPileTinier(75.63, 95.92));
		addSnowPile(entities.snowPileTiny(62.28, 121.96));
		addSnowPile(entities.snowPileTinier(62.91, 122.42));
		addSnowPile(entities.snowPileTinier(86.19, 147.25));
		addSnowPile(entities.snowPileTinier(78, 121.54));
		addSnowPile(entities.snowPileTiny(85.8125, 130.375));
		addSnowPile(entities.snowPileTiny(72.44, 156.25));
		addSnowPile(entities.snowPileTiny(104.875, 150.292));
		addSnowPile(entities.snowPileTiny(112.34, 152.42));
		addSnowPile(entities.snowPileTiny(93.28, 110.67));
		addSnowPile(entities.snowPileTiny(101.78125, 126.459));
		addSnowPile(entities.snowPileTinier(103.75, 122.96));
		addSnowPile(entities.snowPileTinier(93.72, 111));
		addSnowPile(entities.snowPileTiny(116.81, 97.13));
		addSnowPile(entities.snowPileTiny(110.28, 91.79));
		addSnowPile(entities.snowPileTiny(115.125, 79.25));
		addSnowPile(entities.snowPileTinier(116.16, 81.33));
		addSnowPile(entities.snowPileTinier(123, 83.42));
		addSnowPile(entities.snowPileTinier(116.66, 45.96));
		addSnowPile(entities.snowPileTinier(140.84, 85.33));
		addSnowPile(entities.snowPileTiny(138.75, 98.96));
		addSnowPile(entities.snowPileTinier(139.09, 98.79));
		addSnowPile(entities.snowPileTiny(147.3125, 100.542));
		addSnowPile(entities.snowPileTinier(147.34, 98.58));
		addSnowPile(entities.snowPileTinier(144.66, 106.79));
		addSnowPile(entities.snowPileTiny(157.09375, 150));
		addSnowPile(entities.snowPileTiny(141.09, 144.63));
		addSnowPile(entities.snowPileTinier(149.63, 138.88));
		addSnowPile(entities.snowPileTinier(140.63, 145));
		addSnowPile(entities.snowPileTiny(89.34375, 158.25));
		addSnowPile(entities.snowPileTiny(94.34, 139.96));
		addSnowPile(entities.snowPileTinier(82.88, 56.88));
		addSnowPile(entities.snowPileTiny(85.84, 56.54));
		addSnowPile(entities.snowPileTinier(85.31, 57.13));
		addSnowPile(entities.snowPileTiny(66.91, 82.79));
		addSnowPile(entities.snowPileTinier(66.47, 83.21));
		addSnowPile(entities.snowPileTinier(65.38, 82.92));
		addSnowPile(entities.snowPileTinier(68.75, 112.17));
		addSnowPile(entities.snowPileTinier(54.13, 133.38));
		addSnowPile(entities.snowPileTinier(84.44, 152.42));
		addSnowPile(entities.snowPileTiny(90.28125, 143.125));
		addSnowPile(entities.snowPileTiny(55.71875, 142.959));
		addSnowPile(entities.snowPileTinier(86.97, 152.38));
		addSnowPile(entities.snowPileTinier(105.84, 85.96));
		addSnowPile(entities.snowPileTiny(106.53, 86.29));
		addSnowPile(entities.snowPileTinier(107.91, 86.42));
		addSnowPile(entities.snowPileTinier(155.66, 61.17));
		addSnowPile(entities.snowPileTiny(157.47, 60.42));
		addSnowPile(entities.snowPileTinier(157.72, 60.21));
		addSnowPile(entities.snowPileTinier(116.22, 46.42));
		addSnowPile(entities.snowPileBig(94.25, 68.75));
		addSnowPile(entities.snowPileMedium(73.56, 43.42));
		addSnowPile(entities.snowPileMedium(52.75, 38.46));
		addSnowPile(entities.snowPileTiny(48.69, 30.38));
		addSnowPile(entities.snowPileTiny(53.22, 39.46));
		addSnowPile(entities.snowPileTiny(60.19, 34.79));
		addSnowPile(entities.snowPileSmall(79.28, 36.792));
		addSnowPile(entities.snowPileTiny(97.88, 22.29));
		addSnowPile(entities.snowPileSmall(106.94, 43));
		addSnowPile(entities.snowPileMedium(117.6875, 24.375));
		addSnowPile(entities.snowPileSmall(118.625, 25));
		addSnowPile(entities.snowPileMedium(142.375, 25.75));
		addSnowPile(entities.snowPileBig(144.03125, 24.75));
		addSnowPile(entities.snowPileBig(134.91, 4.46));
		addSnowPile(entities.snowPileSmall(120.56, 7.88));
		addSnowPile(entities.snowPileSmall(155.88, 55.21));
		addSnowPile(entities.snowPileSmall(154.4375, 120.84));
		addSnowPile(entities.snowPileSmall(148.59375, 155.875));
		addSnowPile(entities.snowPileMedium(141.0625, 148.375));
		addSnowPile(entities.snowPileMedium(59.40625, 147.5));
		addSnowPile(entities.snowPileBig(36.41, 149.33));
		addSnowPile(entities.snowPileMedium(37.31, 150.63));
		addSnowPile(entities.snowPileMedium(15.65625, 141.625));
		addSnowPile(entities.snowPileSmall(7.59375, 142));
		addSnowPile(entities.snowPileSmall(1.53125, 154.5));
		addSnowPile(entities.snowPileMedium(4.19, 113.96));
		addSnowPile(entities.snowPileSmall(4.97, 115.08));
		addSnowPile(entities.snowPileSmall(29.34, 103.25));
		addSnowPile(entities.snowPileMedium(25.66, 89));
		addSnowPile(entities.snowPileSmall(26.91, 89.88));
		addSnowPile(entities.snowPileSmall(10.96875, 59.375));
		addSnowPile(entities.snowPileMedium(15.81, 53.46));
	} else if (isSpring) {
		//snowpatches
		add(entities.snowpatch1(51, 27));
		add(entities.snowpatch1(3, 22));
		add(entities.snowpatch2(11, 13));
		add(entities.snowpatch2(29, 33));
		add(entities.snowpatch2(58, 42));
		add(entities.snowpatch3(63, 47));
		add(entities.snowpatch5(56, 12));
		add(entities.snowpatch5(78, 14));
		add(entities.snowpatch5(69, 31));
		add(entities.snowpatch3(91, 63));
		add(entities.snowpatch4a(106, 60));
		add(entities.snowpatch4b(106, 62));
		add(entities.snowpatch6a(89, 84));
		add(entities.snowpatch6b(88, 86));
		add(entities.snowpatch7a(82, 103));
		add(entities.snowpatch7b(82, 105));
		add(entities.snowpatch7c(83, 107));
		add(entities.snowpatch5(21, 84));
		add(entities.snowpatch5(8, 100));
		add(entities.snowpatch5(17, 141));
		add(entities.snowpatch5(67, 58));
		add(entities.snowpatch1(47, 64));
		add(entities.snowpatch1(63, 115));
		add(entities.snowpatch1(70, 143));
		add(entities.snowpatch1(135, 107));
		add(entities.snowpatch1(152, 147));
		add(entities.snowpatch2(110, 146));
		add(entities.snowpatch2(134, 114));
		add(entities.snowpatch2(150, 72));
		add(entities.snowpatch2(136, 33));
		add(entities.snowpatch2(120, 42));
		add(entities.snowpatch2(99, 33));
		add(entities.snowpatch3(22, 59));
		add(entities.snowpatch3(20, 109));
		add(entities.snowpatch3(45, 153));
		add(entities.snowpatch3(92, 133));
		add(entities.snowpatch3(125, 95));
		add(entities.snowpatch4a(151, 81));
		add(entities.snowpatch4b(151, 83));
		add(entities.snowpatch4b(39, 98));
		add(entities.snowpatch4a(39, 96));
		add(entities.snowpatch4a(45, 45));
		add(entities.snowpatch4b(45, 47));
		add(entities.snowpatch5(42, 66));
		add(entities.snowpatch5(30, 79));
		add(entities.snowpatch5(5, 117));
		add(entities.snowpatch5(88, 132));
		add(entities.snowpatch5(152, 133));
		add(entities.snowpatch5(153, 101));
		add(entities.snowpatch5(150, 64));
		add(entities.snowpatch5(116, 40));
		add(entities.snowpatch5(130, 2));
		add(entities.snowpatch5(88, 45));
		add(entities.snowpatch6a(73, 49));
		add(entities.snowpatch6b(72, 51));
		add(entities.snowpatch6a(121, 153));
		add(entities.snowpatch6b(120, 155));
		add(entities.snowpatch7a(62, 98));
		add(entities.snowpatch7b(62, 100));
		add(entities.snowpatch7c(63, 102));
		add(entities.snowpatch7c(25, 125));
		add(entities.snowpatch7b(24, 123));
		add(entities.snowpatch7a(24, 121));
		add(entities.snowpatch8a(82, 82));
		add(entities.snowpatch8b(82, 84));
		add(entities.snowpatch8b(144, 153));
		add(entities.snowpatch8a(144, 151));
		add(entities.snowpatch8a(24, 142));
		add(entities.snowpatch8b(24, 144));
		add(entities.snowpatch8b(41, 79));
		add(entities.snowpatch8a(41, 77));
		add(entities.snowpatch9a(53, 104));
		add(entities.snowpatch9b(53, 106));
		add(entities.snowpatch9b(99, 78));
		add(entities.snowpatch9a(99, 76));
		add(entities.snowpatch9a(130, 46));
		add(entities.snowpatch9b(130, 48));
		add(entities.snowpatch9b(115, 121));
		add(entities.snowpatch9a(115, 119));
		add(entities.snowpatch10a(48, 85));
		add(entities.snowpatch10b(48, 88));
		add(entities.snowpatch10c(48, 90));
		add(entities.snowpatch10c(42, 118));
		add(entities.snowpatch10b(42, 116));
		add(entities.snowpatch10a(42, 113));
		add(entities.snowpatch10a(115, 89));
		add(entities.snowpatch10b(115, 92));
		add(entities.snowpatch10c(115, 94));
		add(entities.snowpatch10c(140, 93));
		add(entities.snowpatch10b(140, 91));
		add(entities.snowpatch10a(140, 88));

		add(entities.drownedChar1(102.46875, 155.75));

		// small trees
		add(entities.trees1[0](51, 69));
		add(entities.trees1[1](77, 72));
		add(entities.trees1[2](93, 67));
		add(entities.trees1[0](87.60, 47));
		add(entities.trees2[0](71.78125, 76));
		add(entities.trees2[1](94.80, 94.60));
		add(entities.trees2[2](87, 52.70));
		add(entities.trees3[2](87, 45));
		add(entities.trees3[0](88.30, 82));
		add(entities.trees3[2](95, 94));
		add(entities.trees3[0](84, 97));
		add(entities.trees3[1](74, 83.80));
		add(entities.trees3[2](46, 77));
	} else {
		add(entities.drownedChar1(102.46875, 155.75));

		// small trees
		add(entities.trees1[0](51, 69));
		add(entities.trees1[1](77, 72));
		add(entities.trees1[2](93, 67));
		add(entities.trees1[0](87.60, 47));
		add(entities.trees2[0](71.78125, 76));
		add(entities.trees2[1](94.80, 94.60));
		add(entities.trees2[2](87, 52.70));
		add(entities.trees3[2](87, 45));
		add(entities.trees3[0](88.30, 82));
		add(entities.trees3[2](95, 94));
		add(entities.trees3[0](84, 97));
		add(entities.trees3[1](74, 83.80));
		add(entities.trees3[2](46, 77));
		add(entities.cloverPatch3(153.9375, 122));
		add(entities.cloverPatch3(82.25, 126.625));
		add(entities.cloverPatch4(85.5, 105.5));
		add(entities.cloverPatch5(82, 113.54));
		add(entities.cloverPatch3(103.38, 108.17));
		add(entities.cloverPatch3(106.09375, 124.875));
		add(entities.cloverPatch5(107.6875, 118.875));
		add(entities.cloverPatch5(105.91, 107));
		add(entities.cloverPatch5(104.47, 109.75));
		add(entities.cloverPatch4(117.47, 97.17));
		add(entities.cloverPatch6(89.69, 83.46));
		add(entities.cloverPatch6(108, 73.88));
		add(entities.cloverPatch3(99, 64.80));
		add(entities.cloverPatch5(97.78, 66.63));
		add(entities.cloverPatch5(90.38, 69.29));
		add(entities.cloverPatch6(80.59, 53.42));
		add(entities.cloverPatch6(115.03, 45.58));
		add(entities.cloverPatch7(84.66, 55.29));
		add(entities.cloverPatch7(116.16, 45.79));
		add(entities.cloverPatch5(81.72, 54.29));
		add(entities.cloverPatch5(43.15625, 76.375));
		add(entities.cloverPatch7(46.38, 76.63));
		add(entities.cloverPatch3(69.98, 48.58));
		add(entities.cloverPatch3(73.11, 43));
		add(entities.cloverPatch5(67.27, 48.31));
		add(entities.cloverPatch5(74.25, 45.19));
		add(entities.cloverPatch6(69.94, 47.40));

		add(entities.clover1(71.25, 70));
		add(entities.cloverPatch4(55.38, 148.38));
		add(entities.cloverPatch4(42.91, 141.83));
		add(entities.cloverPatch5(64.66, 145.75));
		add(entities.cloverPatch5(48.78, 131));
		add(entities.cloverPatch6(46.34, 131.96));
		add(entities.cloverPatch6(91.16, 146.83));
		add(entities.cloverPatch6(134.22, 149.08));
		add(entities.cloverPatch6(133.78, 135.79));
		add(entities.cloverPatch4(156.84, 109.63));
		add(entities.cloverPatch4(123.19, 108.54));
		add(entities.cloverPatch3(152.09, 91.63));
		add(entities.cloverPatch3(126.94, 97.04));
		add(entities.cloverPatch7(149.22, 81.13));
		add(entities.cloverPatch6(157.34, 74));
		add(entities.cloverPatch3(50.125, 118.458, 0));
		add(entities.cloverPatch4(39.813, 113.708, 0));
		add(entities.cloverPatch5(44.563, 120.792, 0));
	}

	const createEyes = (x: number, y: number) => {
		const entity = add(entities.eyes(x, y));
		let delay = 5;
		let open = true;

		entity.serverUpdate = delta => {
			delay -= delta;

			if (delay < 0) {
				if (open) {
					setEntityAnimation(entity, 0);
					delay = 0.2;
					open = false;
				} else {
					setEntityAnimation(entity, 1);
					delay = random(5, 10, true);
					open = true;
				}
			}
		};
	};

	if (isHalloween) {
		// caveeyes

		createAnimatedSkeleton(63.4375, 5.25, add);
		createAnimatedSkeleton(59.25, 146.5, add);
		createAnimatedSkeleton(148.34375, 104.875, add);
		createAnimatedSkeleton(122.09, 28.42, add);

		createEyes(82.563, 113.5);
		createEyes(82.563, 113.5);
		createEyes(81.063, 115.375);
		createEyes(83.031, 116.417);
		createEyes(84.719, 130.417);
		createEyes(86.688, 131.542);
		createEyes(85.063, 132.708);
		createEyes(106.969, 117.958);
		createEyes(102.063, 106);
		createEyes(103.531, 105.542);
		createEyes(102.563, 104.167);
		createEyes(108.563, 116.958);
		createEyes(113.094, 132.208);
		createEyes(111.063, 130.458);
		createEyes(112.469, 129.667);
		createEyes(110.781, 133);
		createEyes(117.906, 116.167);
		createEyes(119.094, 113.917);
		createEyes(120.719, 115.875);
		createEyes(130.594, 126.25);
		createEyes(131.344, 124.375);
		createEyes(132.688, 125.5);
		createEyes(146.781, 117.458);
		createEyes(147.594, 115.208);
		createEyes(147.781, 116.667);
		createEyes(148.813, 117.542);
		createEyes(134.469, 141.375);
		createEyes(135.344, 139.542);
		createEyes(136.438, 141.292);
		createEyes(132.313, 152.167);
		createEyes(134, 151.750);
		createEyes(58.094, 136);
		createEyes(59.219, 134.042);
		createEyes(60.063, 136.917);
		createEyes(58.844, 115.792);
		createEyes(59.5, 113.375);
		createEyes(60.906, 114.5);
		createEyes(60.563, 116.542);
		createEyes(4.750, 70.875);
		createEyes(2.969, 70.458);
		createEyes(4.969, 72.458);
		createEyes(2.531, 73.083);
		createEyes(16.438, 52);
		createEyes(14.781, 51.333);
		createEyes(21.188, 41.458);
		createEyes(22.469, 38.875);
		createEyes(23.625, 40.917);
		createEyes(3.813, 28.375);
		createEyes(31.594, 22.333);
		createEyes(32.688, 21);
		createEyes(33.469, 24);
		createEyes(81.188, 34.125);
		createEyes(79.875, 31.917);
		createEyes(78.719, 34.167);
		createEyes(77.094, 22.708);
		createEyes(79.063, 24.125);
		createEyes(116.188, 18.833);
		createEyes(146.813, 11.208);
		createEyes(148.531, 9.458);
		createEyes(145.719, 39.417);
		createEyes(147.813, 40.042);
		createEyes(146.906, 37.750);
		createEyes(150.219, 83.25);
		createEyes(150.656, 80.375);
		createEyes(151.094, 82.375);
		createEyes(149.344, 80.208);
		createEyes(148.594, 82.417);
		createEyes(149.813, 81.875);
		createEyes(149.969, 79.542);
		createEyes(148.375, 81.333);
		createEyes(157.469, 122.958);

		add(entities.halloweenBannerBatsTall(39.96875, 69.875));
		add(entities.halloweenBannerBloodwings(39.34375, 41.625));
		add(entities.halloweenBannerJackos(34.65625, 5.75));
		add(entities.halloweenBannerBloodwingsLow(20.375, 14.75));

		add(entities.skeleton1Right(87.90625, 104.84));
		add(entities.halloweenTrick(88.8125, 104.875));
		add(entities.halloweenSan(90.59375, 105.5));
		add(entities.bloodfloor2(90.28125, 105.34));
		add(entities.satana1(47.78125, 84));
		add(entities.satana2(51.53125, 83.625));
		add(entities.satana3(50.1875, 87.542));
		add(entities.satana4(52.875, 87.167));
		add(entities.satana5(47.375, 85.542));
		add(entities.satana6(49.6875, 89.167));
		add(entities.satana7(45.9375, 88.292));
		add(entities.cruxi1(50.46875, 87.542));

		add(entities.bloodStatue(96.46875, 119.875));
		add(entities.bloodStatueDrip(96.46875, 119.875));

		add(entities.bloodStatuelunaFountain(96.46875, 118.375));

		add(entities.jackoOn(155.219, 91.958));
		add(entities.jacko54(72.625, 30.8));
		add(entities.jacko62(6.625, 38.958));
		add(entities.jacko75(40.594, 117.167));
		add(entities.jacko54(97.90625, 141.09));
		add(entities.jackoOn(129.938, 15.55));
		add(entities.jacko65(104.125, 8.17));
		add(entities.jacko90(95.5, 18.750));
		add(entities.jackoOn(60.656, 3.167));

		add(entities.jacko32(38.84375, 42.5));
		add(entities.jacko32(25.65625, 15.625));
		add(entities.jacko47(124.4375, 93));
		add(entities.jacko90(146.8125, 15.542));
		add(entities.jacko90(135.0625, 65.292));
		add(entities.jacko90(48.84375, 5.25));

		add(entities.jackoOn(15.1875, 83.792));
		add(entities.jacko32(9.6875, 74.792));
		add(entities.jacko90(9.75, 68.042));
		add(entities.jacko65(54.03125, 134.917));
		add(entities.jacko65(47.8125, 142.92));
		add(entities.jacko75(96.9375, 120.625));
		add(entities.jacko47(152, 139));
		add(entities.jackoOn(109.21875, 65.125));
		add(entities.jacko32(18.25, 124.542));
		add(entities.jacko47(88.46875, 64));
		createAnimatedSkeleton(66, 61, add);
		createAnimatedSkeleton(127.97, 4.67, add);
		createAnimatedSkeleton(53.31, 99.88, add);
		createAnimatedSkeleton(146.72, 153.25, add);
		createAnimatedSkeleton(25.1875, 131.25, add);
		createAnimatedSkeleton(2.66, 117.96, add);
		createAnimatedSkeleton(27.78125, 25, add);
		createAnimatedSkeleton(159.1, 120.2, add);

	} else {
		add(entities.deadPony(159.1, 120.2));
		add(entities.deadPony(146.72, 153.25));
		add(entities.deadPony(25.1875, 131.25));
		add(entities.deadPony(2.66, 117.96));
		add(entities.deadPony(53.31, 99.88));
		add(entities.deadPony(127.8125, 4.8));
		add(entities.deadPony(66, 61));
		add(entities.lanternOnStatue(96.625, 119.83333333333333));
		add(entities.lanternTrader(copperCapsPos.x - 0.5, copperCapsPos.y + 0.875));
		add(entities.rock2(50, 87));
		add(entities.statuelunaFountain(96.46875, 118.375));
		spawnDeathGrip({
			points: [
				point(100, 47),
				point(96, 47.5),
				point(99, 42),
				point(102, 44),
			],
			map,
			world,
			presenceTime: () => SECOND * 1.75,
			reSpawnTime: () => random(MINUTE * 40, MINUTE * 70),
		});
		add(entities.bloodfloortriangle(98.5125, 45.625));

	}

	if (isChristmas || isNewYears) {
		addDogDarkXmas(40.8125, 44.625);
	} else {
		addDogDark(40.8125, 44.625);
	}
	//add(entities.deadPony(126.75, 85.92));
	//add(entities.deadPony(100.94, 44.96));

	if (isChristmas || isNewYears) {
		add(entities.giftBig1NoCol(12.625, 82.125));
		add(entities.xmasTreeTiny3(15.34375, 82.875));
		add(entities.gift4(12.46875, 82.8));
		add(entities.gift3(15.84375, 82.209));

		add(entities.lightsourceCopperCaps(37.25, 41.625));
		add(entities.lightsourceCopperCapsTree(36.28125, 41.625));
		add(entities.powergenerator1(39.84375, 41.042));
		add(entities.lightsourceNitro1(20.719, 13.750));
		add(entities.lightsourceNitro2(17.90625, 14.750));
		add(entities.lightsourceNitro3(17.78125, 13.55));

		add(entities.xmasMeshuraUtility1(42.0625, 71));
		add(entities.xmasMeshuraUtility2(42.0625, 71));
		add(entities.xmasMeshuraUtility3(42.0625, 71));
		add(entities.xmasMeshuraUtility4(42.0625, 71));
		add(entities.xmasMeshuraUtility5(42.0625, 71));

		add(entities.xmasMeshuraTrader1(37, 48));
		add(entities.xmasMeshuraTrader2(40, 48));

		addSnowPile(entities.xmasDeadRanger(134.91, 4.46));

		addSnowPile(entities.xmasMeshuraSaloonEntrance(38.875, 70));

		addSnowPile(entities.xmasMeshuraWall1(31.21875, 70));
		addSnowPile(entities.xmasMeshuraWall2(32.71875, 70));
		addSnowPile(entities.xmasMeshuraWall1(34.25, 70));
		addSnowPile(entities.xmasMeshuraWall2(36.21875, 70));

		add(entities.xmasMeshuraDetailed(49, 19.625));
		add(entities.xmasMeshuraDetailedLong(20.875, 6.625));
		add(entities.xmasMeshuraDetailedLong(100, 27.625));
		add(entities.xmasMeshuraDetailed(48, 75));
		add(entities.xmasMeshuraDetailed(104.46875, 100.584));
		add(entities.xmasMeshuraDetailedLong(46, 53));
		add(entities.xmasMeshuraDetailedLong(65, 71));
		add(entities.xmasMeshuraDetailedLong(86.43, 100.58));
		add(entities.xmasMeshuraDetailedLong(64, 76));
		add(entities.xmasMeshuraDetailedLong(55, 76));
	}

	if (isNewYears) { //!deprecated
		add(entities.chemlightRed(62.094, 71.708));
		add(entities.chemlightYellow(75.375, 81.750));
		add(entities.chemlightGreen(88.594, 89.500));
		add(entities.chemlightBlue(101.531, 94.750));
		const giantX = 107;
		const giantY = 95;
		if (aiRefs.giantAi) {
			aiRefs.giantAi.destroy();
			aiRefs.giantAi = undefined;
		}
		const giantAi = new GiantAI(giantX, giantY, world, map, giantProps);
		aiRefs.giantAi = giantAi;
		add(entities.npcGrinchBag(giantX - 0.625, giantY - 0.25));
		add(entities.gift1(giantX - 0.5625, giantY + 0.25));
	} else {
		if (aiRefs.giantAi) {
			aiRefs.giantAi.destroy();
			aiRefs.giantAi = undefined;
		}
	}
}

function updateMainMapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday, aiRef: AIRefs) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday, aiRef);

	const isWinter = season === Season.Winter;

	for (let y = 0, i = 0; y < map.height; y++) {
		for (let x = 0; x < map.width; x++ , i++) {
			const tile = mainMapTiles[i];

			if (isWinter) {
				if (x > 22 && (tile === TileType.Water)) {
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

export function createMainMapOld(world: World): ServerMap {
	const mapSize = 20;
	const map = createServerMap('mainOld', MapType.None, mapSize, mapSize, mainMinimapMap(88, 144), TileType.Grass, MapUsage.Public, world);

	map.flags |= MapFlags.EdibleGrass | MapFlags.EditableEntitiesFire | MapFlags.EnableMelee;
	map.tileChangeRange = 20;
	// spawns

	map.spawnArea = rect(73, 33, 4, 2);

	map.spawns.set('harbor', rect(13.25, 80, 1.5, 1));
	map.spawns.set('cave', rect(74, 32.5, 2, 2));
	map.spawns.set('house', rect(131, 16.5, 2, 0.75));
	map.spawns.set('mischouseinterior2exit', rect(146.75, 140, 1, 1));
	map.spawns.set('mischouseinterior3exit', rect(87, 144, 1, 1));
	map.spawns.set('shelter', rect(155.25, 89, 2, 1));

	map.spawns.set('lake', rect(134, 72, 2, 1));
	map.spawns.set('bridge', rect(107, 37, 2, 2));
	map.spawns.set('forest', rect(105, 91, 3, 3));
	map.spawns.set('graveyard', rect(146, 101, 3, 3));
	map.spawns.set('pumpkins', rect(71, 125, 3, 3));

	map.spawns.set('center', rect(74, 74, 2, 2));
	map.spawns.set('topleft', rect(16, 19, 2, 2));
	map.spawns.set('topright', rect(140, 21, 2, 2));
	map.spawns.set('bottomleft', rect(7, 150, 4, 2));
	map.spawns.set('bottomright', rect(154, 140, 3, 3));

	map.spawns.set('barrels', rect(96, 26, 2, 3));

	map.spawns.set('trader', rect(37, 44, 2, 2));
	map.spawns.set('village', rect(140, 21, 2, 2));
	map.spawns.set('raidcamp', rect(60, 135, 3, 3));
	map.spawns.set('park', rect(90, 119, 2, 4));
	map.spawns.set('saloon', rect(37.5, 71.25, 2.75, 1));
	map.spawns.set('base', rect(91, 5, 2, 1));
	map.spawns.set('tents', rect(119, 95, 2, 1));
	map.spawns.set('river', rect(90, 146, 1, 1));
	map.spawns.set('grip', rect(94, 42, 1, 1));
	map.spawns.set('guns', rect(21, 18, 2, 1));
	map.spawns.set('town', rect(41, 10, 5, 3));
	map.spawns.set('junk', rect(8, 152, 2, 2));

	map.spawns.set('manhole1', rect(39.75, 30.5, 2, 1.25));
	map.spawns.set('manhole-top', rect(67.84375, 14.5, 2, 1.25));
	map.spawns.set('manhole-boat', rect(18.6875, 91.75, 1, 0.75));
	map.spawns.set('manhole-bottomleft', rect(30, 136.5, 2, 1.25));
	map.spawns.set('manhole-bottomright', rect(119.5, 125.25, 2, 1.25));
	map.spawns.set('manhole-topright', rect(126.875, 45.5, 2, 1.25));

	// npcs
	const npcs = [
		createNPCNeutral([
			point(24.5, 16.6),
			point(25, 19),
			point(20.52, 18.6),
			point(24.67, 23.1),
			point(18.94, 22.79),
			point(21.17, 22.77),
			point(23.38, 20.04),
			point(19.89, 19.38),
			point(17.88, 16.75),
		], 'sihayhamo', world),
		createNPCNitroExpress(22.5, 14.875, map, world),
	];
	npcs.forEach(npc => add(npc));

	const aiRef: AIRefs  = {
		giantAi: undefined
	};

	const copperCaps = createNPCCopperCaps(copperCapsPos.x, copperCapsPos.y, map, world);
	npcs.push(copperCaps.npc);
	add(copperCaps.npc);
	copperCaps.entities.forEach(e => add(e));

	// tiles

	deserializeMap(map, mainMapData);

	if (!DEVELOPMENT) {
		snapshotTiles(map);
	}

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	//const giveLantern = createCoolDownGive(entities.lanternOn.type, MINUTE * 2);

	const isWinter = world.season === Season.Winter;
	const isHalloween = world.holiday === Holiday.Halloween;

	function add(entity: ServerEntity) {
		if (entity.x < 0 || entity.x > map.width || entity.y < 0 || entity.y > map.height) {
			if (DEVELOPMENT) {
				logger.warn(`skipped entity (${getEntityTypeName(entity.type)}) outside map (${entity.x} ${entity.y})`);
			}

			return { x: entity.x, y: entity.y } as ServerEntity;
		}

		return world.addEntity(entity, map);
	}

	function addEntities(entities: (ServerEntity | KillableServerEntity)[]) {
		return entities.map(add);
	}

	function addTree(x: number, y: number, variant: number, web = false, spider = false) {
		addEntities(entities.tree(x, y, variant, web, spider && !isWinter));
	}

	const cliffDecalsList = [entities.cliffDecal1, entities.cliffDecal2, entities.cliffDecal3];

	function cliffDecals(x: number, y: number) {
		const code = (Math.random() * 1000) % 4;
		const index1 = code & 0b11;
		const index2 = (code >> 2) & 0b11;
		const index3 = (code >> 4) & 0b11;
		index1 && index1 !== 3 && add(cliffDecalsList[index1 - 1](x, y + 1)); // no decal 2 here
		index2 && add(cliffDecalsList[index2 - 1](x, y + 2));
		index3 && add(cliffDecalsList[index3 - 1](x, y + 3));
	}

	function cliffDecalsL(x: number, y: number) {
		const code = (Math.random() * 1000) % 2;
		(code & 0b01) && add(entities.cliffDecalL(x, y + 1));
		(code & 0b10) && add(entities.cliffDecalL(x, y + 2));
	}
	function cliffDecalsR(x: number, y: number) {
		const code = (Math.random() * 1000) % 2;
		(code & 0b01) && add(entities.cliffDecalR(x, y + 1));
		(code & 0b10) && add(entities.cliffDecalR(x, y + 2));
	}

	function cliffWall1(x: number, y: number) {
		add(entities.cliffWall1(x, y));
		cliffDecals(x, y);
		lockTiles(map, x - 1, y - 1, 2, 5);
	}
	function cliffWall2(x: number, y: number) {
		add(entities.cliffWall2(x, y));
		cliffDecals(x, y);
		lockTiles(map, x - 1, y - 1, 2, 5);
	}
	function cliffWall3(x: number, y: number) {
		add(entities.cliffWall3(x, y));
		cliffDecals(x, y);
		lockTiles(map, x - 1, y - 1, 2, 5);
	}
	function cliffWall(x: number, y: number, h: number) {
		cliffWall1(x, y);
		for (let i = 0; i < (h - 2); i++) {
			cliffWall2(x + 1 + i, y);
		}
		cliffWall3(x + h - 1, y);
	}
	function cliffVerLeft(x: number, y: number, h: number) {
		for (let i = 0; i < h; i++) {
			add(entities.cliffVer1(x, y + i));
			lockTiles(map, x - 1, y - 1, 1, 3 + i);
		}
	}
	function cliffVerRight(x: number, y: number, h: number) {
		for (let i = 0; i < h; i++) {
			add(entities.cliffVer2(x, y + i));
			lockTiles(map, x, y - 1, 1, 3 + i);
		}
	}
	function cliffSideLeft(x: number, y: number, h: number, flat?: boolean) {
		add(entities.cliffSideLeft1(x, y));
		for (let i = 0; i < (h - 2); i++) {
			add(entities.cliffSideLeft2(x, y + 1 + i));
		}
		if (flat) {
			add(entities.cliffSideLeft2(x, y + h - 1));
		} else {
			add(entities.cliffSideLeft3(x, y + h - 1));
		}
	}
	function cliffSideRight(x: number, y: number, h: number) {
		add(entities.cliffSideRight1(x, y));
		for (let i = 0; i < (h - 2); i++) {
			add(entities.cliffSideRight2(x, y + 1 + i));
		}
		add(entities.cliffSideRight3(x, y + h - 1));
	}
	function cliffWallDiagL(x: number, y: number) {
		add(entities.cliffWallDiag1(x, y));
		cliffDecalsL(x, y);
		lockTiles(map, x - 1, y - 1, 2, 6);	lockTiles(map, x, y - 1, 1, 6);
	}
	function cliffWallDiagR(x: number, y: number) {
		add(entities.cliffWallDiag2(x, y));
		cliffDecalsR(x, y);
		lockTiles(map, x - 1, y - 1, 2, 6);
	}

	//aa
	cliffWallDiagR(111, 26);
	cliffWallDiagR(114, 4);
	cliffWallDiagR(111, 5);
	cliffWallDiagR(114, 25);
	cliffWallDiagR(104, 27);
	cliffWallDiagR(89, 22);
	cliffWallDiagL(95, 24);
	cliffWallDiagL(96, 27);
	cliffWallDiagR(55, 8);
	cliffWallDiagR(9, 7);
	cliffWallDiagL(13, 7);
	cliffWallDiagL(25, 7);
	cliffWallDiagL(27, 8);
	cliffWallDiagR(17, 7);
	cliffWallDiagR(6, 15);
	cliffWallDiagR(8, 14);
	cliffWallDiagR(3, 16);
	cliffWallDiagL(23, 49);
	cliffWallDiagL(13, 49);
	cliffWallDiagL(9, 48);
	cliffWallDiagR(0, 50);
	cliffWallDiagR(3, 49);
	cliffWallDiagR(17, 49);
	cliffWallDiagR(5, 48);
	cliffWallDiagR(30, 49);
	cliffWallDiagR(32, 48);
	cliffWallDiagR(42, 22);
	cliffWallDiagL(31, 21);
	cliffWallDiagL(36, 22);
	cliffWallDiagL(28, 20);
	cliffWallDiagR(51, 19);
	cliffWallDiagL(47, 19);
	cliffWallDiagR(45, 35);
	cliffWallDiagR(44, 36);
	cliffWallDiagL(52, 34);
	cliffWallDiagR(58, 34);
	cliffWallDiagR(66, 30);
	cliffWallDiagR(67, 29);
	cliffWallDiagR(73, 25);
	cliffWallDiagR(77, 24);
	cliffWallDiagR(83, 23);
	cliffWallDiagR(115, 1);
	cliffWallDiagR(68, 26);
	cliffWallDiagR(53, 18);
	cliffWallDiagR(33, 40);
	cliffWallDiagR(35, 36);
	cliffWallDiagR(59, 31);
	cliffWallDiagR(54, 9);
	cliffWallDiagR(34, 37);
	cliffWallDiagL(40, 36);
	cliffWall(53, 35, 5);
	cliffWall(97, 28, 7);
	cliffWall(105, 27, 6);
	cliffWall(18, 7, 7);
	add(entities.cliffFix(7, 15));
	cliffWall(4, 16, 2);
	cliffWall(0, 17, 3);
	cliffWall(14, 50, 3);
	cliffWall(6, 48, 3);
	cliffWall(1, 50, 2);
	cliffWall3(4, 49);
	cliffWall(10, 49, 3);
	cliffWall(24, 50, 6);
	cliffWall(37, 23, 5);
	cliffWall(48, 20, 3);
	cliffWall3(52, 19);
	cliffWall(32, 22, 4);
	cliffWall(29, 21, 2);
	cliffWall(60, 31, 6);
	cliffWall3(31, 49);
	cliffWall(69, 26, 4);
	cliffWall(112, 5, 2);
	cliffWall(112, 26, 2);
	cliffWall(74, 25, 3);
	cliffWall(78, 24, 5);
	cliffWall(84, 23, 5);
	cliffWall(14, 8, 3);
	cliffWall1(26, 8);
	cliffWall(41, 37, 3);
	cliffWall(36, 36, 4);

	add(entities.cliffDiag2(55, 2));
	lockTile(map, 54, 3);
	add(entities.cliffDiag2(113, 16));
	lockTile(map, 112, 17);
	add(entities.cliffDiag2(114, 19));
	lockTile(map, 113, 20);
	add(entities.cliffDiag2(111, 15));
	lockTiles(map, 110, 15, 3, 2);
	add(entities.cliffHor(112, 16));

	cliffSideLeft(46, 33, 5);
	cliffSideLeft(59, 32, 5);
	cliffSideLeft(115, 20, 8);
	cliffSideLeft(114, 17, 2, true);
	cliffSideLeft(111, 6, 9, true);
	cliffSideLeft(115, 2, 5);
	cliffSideLeft(116, 0, 4);
	cliffSideLeft(90, 21, 4);
	cliffSideLeft(33, 41, 10);
	cliffSideLeft(18, 47, 5);
	cliffSideLeft(10, 5, 5);
	cliffSideLeft(9, 8, 9);
	cliffSideLeft(43, 19, 6);
	cliffSideLeft(54, 10, 11);
	cliffSideLeft(56, 3, 8);
	cliffSideLeft(55, 0, 2, true);
	cliffSideLeft(68, 27, 5);
	cliffSideLeft(34, 38, 5);

	cliffSideRight(51, 33, 4);
	cliffSideRight(46, 18, 4);
	cliffSideRight(27, 9, 14);
	cliffSideRight(12, 5, 5);
	cliffSideRight(94, 21, 6);
	cliffSideRight(95, 25, 5);
	cliffSideRight(22, 47, 5);

	cliffVerLeft(47, 18, 1);
	cliffVerLeft(28, 9, 11);
	cliffVerLeft(13, 5, 2);
	cliffVerLeft(95, 21, 3);
	cliffVerLeft(96, 25, 2);
	cliffVerLeft(23, 47, 2);
	cliffVerLeft(52, 33, 1);

	cliffVerRight(54, 0, 2);
	cliffVerRight(55, 3, 5);
	cliffVerRight(53, 10, 8);
	cliffVerRight(89, 21, 1);
	cliffVerRight(115, 0, 1);
	cliffVerRight(114, 2, 2);
	cliffVerRight(110, 6, 9);
	cliffVerRight(113, 17, 2);
	cliffVerRight(114, 20, 5);
	cliffVerRight(67, 27, 2);
	cliffVerRight(33, 38, 2);
	cliffVerRight(32, 41, 7);
	cliffVerRight(17, 47, 2);
	cliffVerRight(9, 5, 2);
	cliffVerRight(8, 8, 6);
	cliffVerRight(42, 19, 3);
	cliffVerRight(45, 33, 2);
	cliffVerRight(58, 32, 2);


	/*const plank = () => sample(entities.planks)!;
	const shortPlank = () => sample(entities.planksShort)!;*/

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

	if (BETA) {
		add(entities.collider3x1nofly(45.28125, 64.75));
		add(entities.collider2x1nofly(47.46875, 64.75));
		caveElevator(46, 64, false, world, map, add);
		add(entities.testmap(47.34375, 68.75));
		add(entities.ladderInteractible(47.25, 67.125)).trigger = (_, client) => goToMap(world, client, 'secondmap');
		map.spawns.set('test', rect(47, 70, 2.75, 1));
	}

	// orchard / mine entrance

	// const mineClosed = add(entities.mineClosed(76.5, 23.08));
	// setEntityName(mineClosed, 'Mine Closed');
	//const mineEntrance = add(entities.mineEntrance(76.5, 23.08));
	//mineEntrance.interact = (_, client) => goToMap(world, client, 'cave');

	// bridge
	/*add(plank()(110.7, 36.60));
	add(shortPlank()(112.56, 36.60));
	add(shortPlank()(110.18, 37.08));
	add(plank()(112.06, 37.08));
	add(plank()(110.71, 37.58));
	add(shortPlank()(112.59, 37.58));
	add(shortPlank()(110.21, 38.08));
	add(plank()(112.09, 38.08));
	add(plank()(110.63, 38.58));
	add(shortPlank()(112.5625, 38.58));
	add(entities.plankShadow(111.46, 38));
	add(entities.pierLeg(111.46, 38));

	add(entities.collider3x05(110.15625, 36.5));
	add(entities.collider3x05(110.03125, 39.042));*/

	add(entities.pierMetal(6.0625, 77.209 - 0.5));

	pierBridge(4.375 - 0.5, 75.084 - 0.5, true, false, add);
	pierBridge(12.40625 - 0.5, 75.209, false, true, add);
	add(entities.triggerBoat(13.9375, 82.875)).trigger = (_, client) => goToMap(world, client, 'island');
	add(createSignWithText(16.3125, 75.5, 'Party Island',
		`Hop on the boat to travel to an island, that is unique to your party`));

	/*add(entities.plankhole4(110.875, 37.09));
	add(entities.plankhole3(111.34375, 38.084));
	add(entities.plankShadowBridge(109.40625, 36.792));*/

	add(createSignWithText(70.5, 70.5, 'Ashes Town', '      Ashes Town\n[under construction]', entities.sign));

	const toysLight = (x: number, y: number) => {
		add(entities.toysLightRed(x, y));
		add(entities.toysLightRed(x - 0.375, y - 0.5));
		add(entities.toysLightGreen(x - 0.875, y - 0.125));
		add(entities.toysLightGreen(x - 0.4375, y - 1));
		add(entities.toysLightGreen(x, y - 1.125));
		add(entities.toysLightYellow(x + 0.21875, y - 0.71));
		add(entities.toysLightYellow(x - 0.3125, y - 1.25));
		add(entities.toysLightYellow(x - 0.84375, y - 0.793));
		add(entities.toysLightBlue(x, y - 0.5));
		add(entities.toysLightBlue(x - 0.03125, y - 0.75));
	};
	toysLight(46.90625 + 26, 54.25 - 24);
	//46.90625, 54.25

	const ket1 = 26;
	const ket2 = 24;
	const toys = add(entities.crate1A(46.65625 + ket1, 54.75 - ket2));
	toys.interact = (_, client) => updateEntityOptions(client.pony, getNextToyOrExtra(client));
	setEntityName(toys, 'Toy stash');
	add(entities.graffitiToys(46.65625 + ket1, 54.75 - ket2));
	add(entities.lightsourceCrate1(46.65625 + ket1, 54.75 - ket2));
	add(entities.lightsourceCrate2(45.875 + ket1, 53.75 - ket2));
	add(entities.powergenerator1(45.375 + ket1, 54.334 - ket2));
	add(entities.skeleton1(44.375, 54.75));

	addEntities(entities.pine3(72.78, 64.13, 0));

	//add(createSign(70, 61.5, 'Letter Sign', give(entities.letter.type, `Here's your letter!`), entities.sign));
	//manholes for sewers
	const tmX = 0.094;
	const tmY = 0.292;

	add(entities.triggerManhole(68.78125 + tmX, 16 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-top');
	if (isHalloween) {
		const manholeClosed1 = add(entities.manholeClosed(40.75, 32));
		const manholeClosed2 = add(entities.manholeClosed(19.15625, 93));
		const manholeClosed3 = add(entities.manholeClosed(31, 138));
		const manholeClosed4 = add(entities.manholeClosed(120.5, 127));
		const manholeClosed5 = add(entities.manholeClosed(127.8125, 46.75));
		setEntityName(manholeClosed1, "Maybe there's another way in");
		setEntityName(manholeClosed2, "Maybe there's another way in");
		setEntityName(manholeClosed3, "Maybe there's another way in");
		setEntityName(manholeClosed4, "Maybe there's another way in");
		setEntityName(manholeClosed5, "Maybe there's another way in");
		add(entities.manholeGlow(68.78125, 16));
		add(entities.manhole(68.78125, 16));
		addRadiationParticles(68.96875, 16.625);
		addRadiationParticle(69.375, 16);
		addRadiationParticle(68.25, 16.5);
		addRadiationParticle(68.625, 17.5);
		addRadiationParticle(69.6875, 17);
		addRadiationParticle(69.21875, 17.375);
		addRadiationParticle(82.5625, 21.25);
		addRadiationParticle(90.34375, 28.75);
		addRadiationParticle(96.75, 45.34);
		add(entities.bloodfloorGrip4(69.844, 15.917));
		add(entities.bloodfloorGrip3(79.531, 20.708));
		add(entities.bloodfloorGrip2(91.875, 19.417));
		add(entities.bloodfloorGrip1(94.3125, 38));

	} else {
		add(entities.manhole(40.75, 32));
		add(entities.triggerManhole(40.75 + tmX, 32 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance1');

		add(entities.manhole(68.78125, 16));//top

		add(entities.manhole(19.15625, 93));
		add(entities.triggerManhole(19.15625 + tmX, 93 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-left');

		add(entities.manhole(31, 138));
		add(entities.triggerManhole(31 + tmX, 138 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-bottomleft');

		add(entities.manhole(120.5, 127));
		add(entities.triggerManhole(120.5 + tmX, 127 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-bottomright');

		add(entities.manhole(127.8125, 46.75));
		add(entities.triggerManhole(127.8125 + tmX, 46.75 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-topright');
	}

	add(entities.bomb1(152.75, 38.9));

	//utility poles and wires
	const utilityPoleWireDown = (x: number, y: number, addFix = false) => {
		add(entities.utilityWiredown(x, y));
		if (addFix) {
			add(entities.utilityWiredownfix(x, y));
		}
	};

	const utilityPoleWire1 = (x: number, y: number) => {
		const wX = 7.5;
		const wY = 0.25;

		add(entities.utilityWire1(x + wX, y + wY));
		add(entities.utilityWireShadow1(x + wX, y + wY + 0.5));
	};

	const utilityPoleWire2 = (x: number, y: number) => {
		const wX = 7.5;
		const wY = 0.25;

		add(entities.utilityWire2(x + wX, y + wY));
		add(entities.utilityWireShadow2(x + wX, y + wY - 0.625));
	};

	utilityPoleWire1(52, 45);
	utilityPoleWire2(82, 45);
	utilityPoleWireDown(126.219, 41.375, false);

	//saloon
	const saloon2 = (x: number, y: number) => {
		const top = 30;
		const kek = 60;
		add(entities.saloonLogoLightBlue(top + 5.250, kek + 4.583));
		add(entities.saloonLogoLightBlue(top + 5.469, kek + 5.833));
		add(entities.saloonLogoLightBlue(top + 1.844, kek + 4.458));
		add(entities.saloonLogoLightGreen(top + 6.531, kek + 6.042));
		add(entities.saloonLogoLightGreen(top + 3.531, kek + 4.667));
		add(entities.saloonLogoLightGreen(top + 1.094, kek + 4.333));
		add(entities.saloonLogoLightRed(top + 6.7, kek + 3.55));
		add(entities.saloonLogoLightRed(top + 2.594, kek + 4.583));
		add(entities.saloonLogoLightYellow(top + 4.406, kek + 4.708));
		add(entities.saloonLogoLightYellow(top + 6, kek + 4.333));

		add(entities.buildingSaloon2Piece1(x, y));
		add(entities.buildingSaloon2Piece2(x + 1.75, y));
		add(entities.buildingSaloon2Piece3(x + 3.28125, y));
		add(entities.buildingSaloon2Piece4(x + 5.46875, y));
		add(entities.buildingSaloon2Piece5(x + 8.03125, y));

		add(entities.buildingSaloon2Sign(x + 3.375, y));
		add(entities.buildingSaloon2Roof1(x - 0.125, y));
		add(entities.buildingSaloon2Roof2(x + 2.6875, y));
		add(entities.buildingSaloon2Roof3(x + 5.5, y));
		add(entities.buildingSaloon2Roof4(x + 8.3125, y));

		add(entities.collider4x4nofly(top - 0.25, kek + 6.250));
		add(entities.collider4x4nofly(top + 3.750, kek + 6.250));
		add(entities.collider4x4nofly(top + 7.750, kek + 6.250));
		add(entities.collider1x4nofly(top + 11.250, kek + 6.250));
		add(entities.collider4x2nofly(top - 0.25, kek + 4.250));
		add(entities.collider4x2nofly(top + 3.750, kek + 4.250));
		add(entities.collider4x2nofly(top + 7.750, kek + 4.250));
		add(entities.collider1x2nofly(top + 11.250, kek + 4.250));
		lockTiles(map, top, kek + 4, 12, 7);
	};
	saloon2(30.5, 70);

	add(entities.barrel(2.125, 156.5));
	addRadiationParticles(2.125 - 0.5, 156.5 - 0.46);

	add(entities.trees2[2](68, 48));

	// trees - bottom right
	addTree(85, 82, 0 + 8, isHalloween);
	addTree(81, 92, 3, isHalloween, isHalloween);
	addTree(93, 92, 0 + 8, isHalloween);
	addTree(97, 82, 1 + 4, false, isHalloween);

	// trees - 80x80
	addTree(107.28, 114.20, 2, isHalloween);

	if (BETA) {
		const objects = [
			entities.box, entities.boxLanterns, entities.gift3, entities.pumpkin, entities.sign,
			entities.rope,
		].map(e => e.type);

		add(createSign(62.7, 58.2, 'Jack-o-Lanterns', give(entities.jackoLanternOn.type, 'Have a lantern'), entities.signDebug));
		add(createSign(62.7, 60.2, 'Pickable objects', (_, client) => holdItem(client.pony, sample(objects)!), entities.signDebug));
		//add(createSign(77.0, 69.0, 'Palette', (_, client) => goToMap(world, client, 'palette'), entities.signDebug));
	}


	function fence1a(x: number, y: number) {
		const af1 = 0.25; //between fences
		const af2 = 0.21875; //fence then gap
		add(entities.woodenfence1(x, y));
		add(entities.woodenfencegap(x + af2, y));
		add(entities.woodenfence2(x + af1, y));
		add(entities.woodenfencegap(x + af1 + af2, y));
		add(entities.woodenfence3(x + af1 * 2, y));
		add(entities.woodenfencegap(x + af1 * 2 + af2, y));
		add(entities.woodenfencebroken1(x + af1 * 3, y));
		add(entities.woodenfencegap(x + af1 * 3 + af2, y));
		add(entities.woodenfence4(x + af1 * 4, y));
	}
	fence1a(152.125, 137.875);

	add(convertToKillable(createRadroach([
		point(65.28, 127.13),
		point(62.63, 129.54),
		point(67.25, 130.13),
	]), map, world, 40, entities.radroachDeath));

	//bottom right
	woodenbridge(126.25, 126.375, add);

	const mmWall = (x: number, y: number, type: number) => {
		add(entities.mmShadow(x, y + 0.5));
		if (type === 1) {
			add(entities.mmWallMiddle1(x, y));
		} else if (type === 2) {
			add(entities.mmWallMiddle2(x, y));
		} else {
			add(entities.mmWallMiddle3(x, y));
		}
	};

	const mmWallLeft = (x: number, y: number) => {
		add(entities.mmWallLeft(x, y));
		add(entities.mmShadowLeft(x, y + 0.5));
	};

	const mmWallRight = (x: number, y: number) => {
		add(entities.mmWallRight(x, y));
		add(entities.mmShadowRight(x, y + 0.5));
	};

	const mmDoorway = (x: number, y: number) => {
		add(entities.mmWallDoorway(x, y));
		add(entities.mmShadow(x, y + 0.5));
		add(entities.mmShadow(x + 1, y + 0.5));
	};

	placeInRow(138, 15.5, 6, 1, entities.mmRoofMiddle, add);
	placeInRow(147, 15.5, 9, 1, entities.mmRoofMiddle, add);
	placeInRow(144, 33, 12, 1, entities.mmRoofMiddle, add);

	mmWallLeft(144, 32);
	mmWallLeft(138, 15);
	mmWallLeft(147, 15);
	mmWallRight(156, 32);
	mmWallRight(156, 15);
	mmWallRight(144, 15);
	mmWall(138, 15, 2);
	mmWall(139, 15, 3);
	mmWall(140, 15, 1);
	mmDoorway(141, 15);
	mmWall(143, 15, 1);
	mmWall(147, 15, 2);
	mmDoorway(148, 15);
	mmWall(150, 15, 3);
	mmWall(151, 15, 2);
	mmWall(152, 15, 1);
	mmWall(153, 15, 1);
	mmWall(154, 15, 3);
	mmWall(155, 15, 2);
	mmWall(144, 32, 3);
	mmWall(145, 32, 1);
	mmWall(146, 32, 2);
	mmWall(147, 32, 3);
	mmWall(148, 32, 2);
	mmWall(149, 32, 1);
	mmWall(150, 32, 2);
	mmWall(151, 32, 3);
	mmWall(152, 32, 1);
	mmWall(153, 32, 2);
	mmWall(154, 32, 3);
	mmWall(155, 32, 1);
	add(entities.mmRoofVerticalDown(121, 22.5));
	add(entities.mmRoofVerticalDown2(123, 22.5));
	mmWall(121.5, 22, 1);
	mmWall(122.5, 22, 2);
	mmWall(123.5, 22, 3);
	mmWallRight(124.5, 22);
	add(entities.mmRoofVerticalMiddle(121, 18.5));
	add(entities.mmRoofVerticalMiddle(121, 19.5));
	add(entities.mmRoofVerticalMiddle(121, 20.5));
	add(entities.mmRoofVerticalMiddle(121, 21.5));
	add(entities.mmRoofVerticalMiddle(121, 22.5));
	add(entities.mmRoofVerticalUp(121, 18));
	add(entities.mmRoofVerticalUp2(123, 18));
	add(entities.mmRoofVerticalUp(155, 19));
	add(entities.mmRoofVerticalUp2(157, 19));
	add(entities.mmRoofVerticalMiddle(155, 19.5));
	add(entities.mmRoofVerticalMiddle(155, 20.5));
	add(entities.mmRoofVerticalMiddle(155, 21.5));
	add(entities.mmRoofVerticalMiddle(155, 22.5));
	add(entities.mmRoofVerticalMiddle(155, 23.5));
	add(entities.mmRoofVerticalMiddle(155, 24.5));
	add(entities.mmRoofVerticalDown(155, 24.5));
	add(entities.mmRoofVerticalDown2(157, 24.5));
	mmWallLeft(155.5, 24);
	mmWallRight(158.5, 24);
	mmWallLeft(121.5, 22);
	mmWall(155.5, 24, 2);
	mmWall(156.5, 24, 1);
	mmWall(157.5, 24, 3);

	partyhouse(128, 15, map, add);
	add(entities.triggerHouseDoor(132, 15.125)).trigger = (_, client) => goToMap(world, client, 'house2');

	add(entities.mmInbox2(133.3125, 16.0417));

	add(createSignWithText(130.46875, 15.167, 'Party House',
		`A party house that is unique to your party`));

	caveElevator(73.53125, 27.125, false, world, map, add);
	lockTiles(map, 72, 28, 6, 5);
	add(entities.caveEDoor(76.40625, 30.375));

	add(entities.collider3x1nofly(72.8125, 28));
	add(entities.collider105x1nofly(75.5, 28));
	//add(entities.collider3x1nofly(75, 25.375));
	//add(entities.collider2x1nofly(77.15625, 25.375));
	add(entities.caveEOutside(72.84375, 28.375));
	add(entities.caveEOutside2(73.4375, 31.05));

	function addCartBuried(x: number, y: number) {
		lockTiles(map, x, y - 1, 2, 2);
		add(entities.cartBodyBuried(x, y));
	}
	function addGoo(x: number, y: number) {
		lockTiles(map, x, y + 1, 1, 1);
		add(entities.deadGoo(x, y));
	}
	addCartBuried(74.9375, 104.75);
	addGoo(76.6875, 103.625);
	addCartBuried(121, 72.75);

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	//createLandmine(49.125, 18.625, map, add, remove);
	createLandmine(151.688, 122.75,  map, add, remove);
	createLandmine(156.906, 125.458, map, add, remove);
	createLandmine(148.469, 128.875, map, add, remove);
	createLandmine(139.813, 129.75,  map, add, remove);
	createLandmine(120.719, 116.625, map, add, remove);
	createLandmine(145.25,  36.375,  map, add, remove);
	createLandmine(139.25,  4.875,   map, add, remove);
	createLandmine(7.75,    144.583, map, add, remove);
	createLandmine(16.844,  131.958, map, add, remove);
	createLandmine(121.5,   26.625,  map, add, remove);
	createLandmine(5.71875, 149.625, map, add, remove);

	function shelter(x: number, y: number) {
		add(entities.shelterEntrance(x, y));
		lockTiles(map, x - 1, y - 1, 5, 4);
	}
	shelter(155.15625, 90.0417);
	add(entities.triggerManhole(156.09375, 90.625)).trigger = (_, client) => goToMap(world, client, 'shelter1', 'shelter');

	spawnGhoul({
		points: [
			point(141.96875, 102.75),
			point(135.15625, 141.75),
			point(149, 110),
			point(89.1875, 98),
			point(90.53125, 123),
			point(61, 104),
			point(15, 107),
			point(20, 139),
			point(50.46875, 87.55),
			point(92, 135),
			point(147.4375, 86),
			point(137.03125, 41),
			point(132, 7),
			point(64.5, 13),
		],
		map,
		world,
		presenceTime: () => SECOND * 1.75,
		reSpawnTime: () => random(MINUTE * 40, MINUTE * 70),
	});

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
		spawnSafe: point(16.359375, 147.8125),
		triggerSafe: point(15.65625, 135.625),
		speed: 'walker',
		automaticArea: rect(0.015625, 134, 32, 26),
		boundary: rect(0.015625, 134, 34, 26), // Area where entity is alowed to moved. If target corses this area it will atempt to find next sutable target in the bounds
		//predefinedDespawnTriggers: [point(55, 81)], // when target walks on depsawn trigger it will despawn entity
		//predefinedTriggers: [point(52, 84), point(55, 89), point(50, 91), point(46, 89), point(47, 84)], // manually set triggers ingores automaticArea
		//predefinedSpawns: [point(51, 88)], // will find closest point to target and spawn entity there ignores automaticArea
		 defaultTrigger: entities.trigger1x1,
	};

	const spawnableFeralGhoul: AutoSpawnable = {
		spawnables: [
			{ name: 'Feral ghoul', info: 'IByIejyVZlawhmxQSDGggTrEdjpXTDFLQSlPRCkpIhJ8XDZ8bzZWNRtsSBCubjnPYw+JTU1BOCIpIxOPcB9/ZSB/QyBOQiZfUzdhJg1THwpmKRBuKw/XhKAGoAIAAUhAIAwAAS6ACf/AAOaJAJTcAAigA9ECggKYoMIA4DYBbGsd8lAI+DGIFGU+IAcADStbWr/gBwC1rWrQP8CCEl8YEAOAWrSlK2/wA4Ba1s63z+A=' }
		],
		spawnSafe: point(9, 153),
		triggerSafe: point(15.84375, 148.375),
		speed: 'sprinter',
		automaticArea: rect(0.015625, 151, 16, 9),
		boundary: rect(0, 148.375, 19.75, 11.625),
		defaultTrigger: entities.trigger2x2,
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
		respawnTime: MINUTE * 1.5,
		despawnRespawnTime: SECOND,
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
		respawnTime: MINUTE * 7,
		despawnRespawnTime: SECOND * 10,
	};
	[
		new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul),
		new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul),
		new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul),
		new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul),
		new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul),
		new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul),
		new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul),
		new DeadlyChaseNPCAutoSpawnable(spawnableGhoul, map, world, behaviourGhoul),
		new DeadlyChaseNPCAutoSpawnable(spawnableFeralGhoul, map, world, behaviourFeralGhoul),
	].forEach(e => world.aiController?.add(e));

	const apples = [entities.apple, entities.apple2, entities.apple, entities.apple2, entities.appleGreen, entities.appleGreen2];
	const otherFruits = [entities.orange, entities.orange2, entities.pear, entities.banana];
	const guns = [entities.flaregun, entities.blowtorch];
	const sticks = [entities.stick1empty, entities.stick2empty];

	const ctrls = map.controllers;

	ctrls.push(new ctrl.UpdateController(map));
	ctrls.push(new ctrl.LightController(world, map));
	ctrls.push(new ctrl.CloudController(world, map, 5));
	ctrls.push(new ctrl.CollectableController(world, map, apples, 3, pickEntity));
	ctrls.push(new ctrl.CollectableController(world, map, otherFruits, 1, pickEntity));
	ctrls.push(new ctrl.CollectableController(world, map, guns, 3, pickEntity));
	ctrls.push(new ctrl.CollectableController(world, map, sticks, 8, pickEntity));

	//ctrls.push(new ctrl.CollectableController(
	//	world, map, [entities.gift1, entities.gift2], 50, pickGift, undefined, undefined, undefined,
	//	() => world.holiday === Holiday.Christmas || world.holiday === Holiday.NewYears));

	//ctrls.push(new ctrl.CollectableController(
	//	world, map, [entities.candy2], 10, pickCandy, undefined, 1, undefined,
	//	() => world.holiday === Holiday.Halloween, 0.1));

	// ctrls.push(new ctrl.CollectableController(
	// 	world, map, entities.eggs, 200, pickEgg, checkBasket, 5, undefined,
	// 	() => world.holiday === Holiday.Easter));

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.cap], 5, pickCap, undefined, 1, undefined, undefined, 0.08));
	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.capPurse], 0.8, pickCapPurse, undefined, 1, undefined, undefined, 0.02));
	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.capMedkit], 0.05, pickCapMedkit, undefined, 1, undefined, undefined, 0.009));

	ctrls.push(new ctrl.PlantController(world, map, {
		area: rect(136, 29.25, 4.5, 0.75),
		count: 7,
		stages: [
			[entities.carrot4],
			[entities.carrot3],
			[entities.carrot2, entities.carrot2b],
			[entities.carrot1, entities.carrot1b],
		],
		growOnlyOn: TileType.Dirt,
		onPick: (_, client) => pickUpEntity(client, entities.carrotHeld.type),
		isActive: () => world.season !== Season.Winter,
	}));

	ctrls.push(new ctrl.PlantController(world, map, {
		area: rect(136, 31.25, 4.5, 0.5),
		count: 7,
		stages: [
			[entities.carrot4],
			[entities.carrot3],
			[entities.carrot2, entities.carrot2b],
			[entities.carrot1, entities.carrot1b],
		],
		growOnlyOn: TileType.Dirt,
		onPick: (_, client) => pickUpEntity(client, entities.carrotHeld.type),
		isActive: () => world.season !== Season.Winter,
	}));

	updateMainMapSeason(world, map, world.season, world.holiday, aiRef);
	map.updateMap = (world, map, season, holiday) => {
		updateMainMapSeason(world, map, season, holiday, aiRef);
		npcs.forEach(npc => npc.onWorldStateChange && npc.onWorldStateChange(world, map, season, holiday));
	};

	map.controllers.push(new FlyingCritterController(world, map, entities.spritebot, 2, 6, () => true, true));
	ctrls.push(new ctrl.FlyingCritterController(
		world, map, entities.bat, 2, 15, () => isNightTime(world.time)));
	ctrls.push(new ctrl.FlyingCritterController(
		world, map, entities.firefly, 1, 30, () => world.season !== Season.Winter && isNightTime(world.time)));
	ctrls.push(new ctrl.FlyingCritterController(
		world, map, entities.spritebot, 1.5, 3, () => world.season !== Season.Winter ));


	if (BETA) {
		ctrls.push(new ctrl.WallController(world, map));
	}

	return map;
}
