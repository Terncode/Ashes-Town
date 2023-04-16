import * as fs from 'fs';
import { sample, random } from 'lodash';
import { pathTo } from '../paths';
import { World, goToMap } from '../world';
import { createServerMap, deserializeMap, snapshotTiles, setTile, lockTile, lockTiles } from '../serverMap';
import { TileType, Season, MapType, Holiday, MessageType, ServerFlags, MapFlags } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import {
	addSpawnPointIndicators, pickEntity,
	pickCap, pickCapPurse, pickCapMedkit, createRadroach, removeSeasonalObjects,
	cycleEntity, pickUpEntity, createAnimatedSkeleton, createLandmine, convertToKillable } from './utils/mapUtils';
import {
	give, createWoodenFenceMaker, createBarberedFence, createParkFenceMaker, createStoneWallFenceMaker, createSign, createSignWithText,
	createCoolDownGive
} from '../controllerUtils';
import { ServerEntity, IClient, ServerMap, KillableServerEntity } from '../serverInterfaces';
import { logger } from '../logger';
import { getEntityTypeName, /* GhostAnimation,*/ DogDarkAnimation, CatAnimation,
	ParticleRadiationAnimation, ravenAnimation } from '../../common/entities';
import { holdItem,  teleportTo } from '../playerUtils';
import {  point } from '../../common/utils';
import { sayToAll } from '../chat';
import { /*tileHeight,*/ SECOND, MINUTE } from '../../common/constants';
import { setEntityName, updateEntityOptions, setEntityAnimation } from '../entityUtils';
//import { toWorldX } from '../../common/positionUtils';
import { deserializeTiles } from '../../common/compress';
import * as ctrl from '../controllers';
import { FlyingCritterController } from '../controllers';
import { isNight, isNightTime } from '../../common/timeUtils';
import {
	placeInRow, partyhouse, tower, grave, woodenbridge, antennae, caveElevator, pierBridge, house2, house3, house4, house5, house6, house7, barracks, tent1brownlong, tent1blueshort, tent1greenlong, tent2blue, tent2green, tent2brown, tent3, cargo,
} from '../mapBuildings';
import { spawnGhoul, spawnDeathGrip } from '../serverUtils';
import { dogDialogueFull, createRandomDialogue, } from '../dialogues';

import { invWhiskey, invVodka, invMRE, invBanana, invApple, invPear, invMango, invMuffin, invLime, invCarrot, invLemon, invPizzaSpoiled, invMedicineCarex } from '../../common/inventory';
import * as weapons from '../../common/weapons';
import { createNPCSihayhamo } from '../npc/NPCSihayhamo';
import { createNPCNitroExpress } from '../npc/NPCNitroExpress';
import { createNPCCopperCaps } from '../npc/NPCCopperCaps';
import { getNextToyOrExtra } from '../toysServer';
import { AutoChaserBehavior, AutoSpawnable, DeadlyChaseNPCAutoSpawnable } from '../npc/npcUtils/deadlyChaseNPCAutoSpawnable';
import { GiantAI, GiantProperties } from '../npc/npcUtils/giantAI';
import { ChaserBehavior } from '../npc/npcUtils/deadlyChaseNPCCore';
import * as inv from '../../common/inventory';
import { createRewardWithGifts } from '../npc/npcUtils/giftReward';

//const mainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'main1.json'), 'utf8'));
const mainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'main1.json'), 'utf8'));
const mainMapTiles = deserializeTiles(mainMapData.tiles);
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
					setEntityAnimation(entity, ravenLeft ? ravenAnimation.ravenleft : ravenAnimation.ravenRight);
					ravenLeft = !ravenLeft;
					ravenTurning = false;
					headDelay = random(MIN_TIME, MAX_TIME);
				} else {
					ravenTurning = true;
					setEntityAnimation(entity, ravenLeft ? ravenAnimation.ravenTurnLeft : ravenAnimation.ravenTurnRight );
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
					setEntityAnimation(entity, ravenLeft ? ravenAnimation.ravenleft : ravenAnimation.ravenRight);
					ravenLeft = !ravenLeft;
					ravenTurning = false;
					headDelay = random(MIN_TIME, MAX_TIME);
				} else {
					ravenTurning = true;
					setEntityAnimation(entity, ravenLeft ? ravenAnimation.ravenTurnLeft : ravenAnimation.ravenTurnRight );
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
		onSpawnEntity: 	entities.dummyMirror,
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
		add(entities.snowGraveyard1(149.875, 98.125));
		add(entities.snowGraveyard2(143.25, 98.125));
		add(entities.snowGraveyard3(143.5, 98.125));
		add(entities.snowGraveyard3(151.969, 103.375));
		add(entities.snowGraveyard2(143.188, 108.625));
		add(entities.snowGraveyard2(151.563, 108.625));
		add(entities.snowGraveyard1(143.625, 108.625));
		add(entities.snowGraveyard1(151.969, 101.625));
		add(entities.snowGraveyard3(141.5, 101.625));
		add(entities.snowTomb(144.5, 105.25));
		add(entities.snowElevator1(74.5, 31.125));
		add(entities.snowElevator2(73.90625, 31.25));
		add(entities.snowBenchtable1(15.25, 7));
		add(entities.snowBenchtable1(88, 64));
		add(entities.snowBenchtable1(154.375, 154));
		add(entities.snowBenchtable2(153.125, 154));
		add(entities.snowTower1(134.71875, 65.2917));
		add(entities.snowTower1(84.28125, 10.1));
		add(entities.snowTower4(83.4375, 10.125));
		add(entities.snowTower2(84.59375, 10.1));
		add(entities.snowGuardpost1(95.96875, 18.75));
		add(entities.snowGuardpost2(95.5, 18.75));
		add(entities.snowRoadblock(92.5, 25.875));
		add(entities.snowBench(13.875, 4.75));
		add(entities.snowBench(86.78125, 64.5));
		add(entities.snowTower3(5.375, 10.42));
		add(entities.snowTower4(4.4375, 10.42));

		add(entities.snowTower3(135.375, 65.2917));

		add(entities.snowSaloon1(39.28125, 70));
		add(entities.snowSaloon2(32.25, 70.125));
		add(entities.snowSaloon3(36.9375, 70));
		add(entities.snowTower4(5.875, 68.0417));
		add(entities.snowGuardpost1(7.59375, 68));

		add(entities.snowBarrel(2.9375, 70.417));
		add(entities.snowBarrel(14.4375, 65.917));
		add(entities.snowBarrel(9.3125, 74.17));
		add(entities.snowBarrel(117.28125, 139.125));
		add(entities.snowBarrel(150.875, 139));
		add(entities.snowBarrel(18.28125, 155));
		add(entities.snowBarrel(19.15625, 150));
		add(entities.snowBarrel(5.71875, 158.75));
		add(entities.snowBarrel(3.09375, 151.25));

		add(entities.snowRock(46, 50));
		add(entities.snowRock(91, 55));
		add(entities.snowRock(151.15625, 63.2084));
		add(entities.snowRock(108, 156.2917));
		add(entities.snowRock(46, 93));

		add(entities.snowStatue(96.46875, 119.875));

		add(entities.snowStump(129.0625, 99.875));
		add(entities.snowStump(113.15625, 91.5));
		add(entities.snowStump(102.21875, 91.75));
		add(entities.snowPileTiny(53.34375, 115));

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

		addSnowPile(entities.pinexmas(43.5625, 12.125));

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
		add(entities.bloodStatue2(96.46875, 119.875));
		add(entities.bloodStatueDrip(96.46875, 119.875));

		add(entities.cartBody(144.84375, 143.875));
		add(entities.cartBodyBack(144.84375, 143.25));
		add(entities.skeletonCart(144.84375, 143.875));
		add(entities.bloodStatuelunaFountain(96.46875, 118.584));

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
		add(entities.lanternOnStatue(96.9375, 119.875));
		add(entities.lanternTrader(copperCapsPos.x - 0.5, copperCapsPos.y + 0.875));
		add(entities.rock2(50, 87));
		add(entities.statuelunaFountain(96.46875, 118.584));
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

	if (isNewYears) {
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
				if (x > 22 && (tile === TileType.Water || tile === TileType.WalkableWater || tile === TileType.Boat)) {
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

export function createMainMap(world: World): ServerMap {
	const mapSize = 20;
	const map = createServerMap('main', MapType.None, mapSize, mapSize, TileType.Grass);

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
		createNPCSihayhamo([
			point(24.5, 16.6),
			point(25, 19),
			point(20.52, 18.6),
			point(24.67, 23.1),
			point(18.94, 22.79),
			point(21.17, 22.77),
			point(23.38, 20.04),
			point(19.89, 19.38),
			point(17.88, 16.75),
		], world),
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

	const addWoodenFence = createWoodenFenceMaker(world, map);
	const addStoneWall = createStoneWallFenceMaker(world, map);
	const addParkFence = createParkFenceMaker(world, map);
	const addWire = createBarberedFence(world, map);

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

	const addHam = (x: number, y: number) => {
		const entity = add(entities.campfiresticksham(x + 0.03125, y));
		entity.boopX = -0.25;
		entity.boopY =  0.4;

		const holdMeat = (client: IClient) => {
			const hold = client.pony.options && client.pony.options.hold;
			if (!hold)
				return;

			if (hold === entities.stick1empty.type) {
				holdItem(client.pony, entities.stick1meat1.type);
			} else if	(hold === entities.stick2empty.type) {
				holdItem(client.pony, entities.stick2meat1.type);
			}
		};

		entity.boop = holdMeat;
		entity.interact = (_, c) => holdMeat(c);
	};
	const addCampfire = (x: number, y: number) => {
		const campFire = add(entities.campfireInteractible(x - 0.03125, y - 0.75));

		campFire.interact = (_, client) => {
			const hold = client.pony.options && client.pony.options.hold;
			if (!hold)
				return;
			if (hold === entities.stick1meat1.type) {
				holdItem(client.pony, entities.stick1meat2.type);
			} else if	(hold === entities.stick2meat1.type) {
				holdItem(client.pony, entities.stick2meat2.type);
			}
		};
	};

	const addCampfireHam = (x: number, y: number) => {
		addCampfire(x, y);
		addHam(x + 0.375, y - 0.375);
		add(entities.campfiresticks(x - 0.125, y - 0.45));
		//add(entities.collider05(x + 0.28125, y - 0.125095));
	};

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
	//trees
	addEntities(entities.tree5(79.875, 4.125, 0));
	addEntities(entities.tree5(77.65625, 7.875, 0));
	addEntities(entities.tree5(106.1875, 16.958, 0));
	addEntities(entities.tree5(112.625, 3.708, 0));
	addEntities(entities.tree5(112.25, 17.958, 0));
	addEntities(entities.tree5(74.96875, 3.667, 0));
	addEntities(entities.tree(77.6875, 1.667, 0));
	addEntities(entities.tree(77.5625, 19.917, 0));
	addEntities(entities.tree(66.75, 2.667, 0));
	addEntities(entities.tree(32.15625, 19.25, 0));
	addEntities(entities.tree(2.3125, 3.583, 0));
	addEntities(entities.tree5(8.34375, 6.625, 0));
	addEntities(entities.tree5(0.6875, 15.958, 0));
	addEntities(entities.tree5(27.625, 7.792, 0));
	addEntities(entities.tree5(40.71875, 21.75, 0));
	addEntities(entities.tree5(54.21875, 6.42, 0));
	addEntities(entities.tree5(29.03125, 17.833, 0));
	addEntities(entities.tree5(68.0625, 5.25, 0));
	addEntities(entities.tree5(83.21875, 21.708, 0));
	addEntities(entities.tree5(64.8125, 30.083, 0));
	addEntities(entities.tree5(65.84375, 28.417, 0));
	addEntities(entities.tree5(70.90625, 24.542, 0));
	addEntities(entities.tree5(54.84375, 13, 0));
	addEntities(entities.tree5(52.125, 22.708, 0));
	addEntities(entities.tree4(79.4375, 5.917, 0));
	addEntities(entities.tree4(80.21875, 9.292, 0));
	addEntities(entities.tree4(104.78125, 17.208, 0));
	addEntities(entities.tree4(113.53125, 20.125, 0));
	addEntities(entities.tree4(111.15625, 2.083, 0));
	addEntities(entities.tree4(102.09375, 26.292, 0));
	addEntities(entities.tree4(84.4375, 22.042, 0));
	addEntities(entities.tree4(71.9375, 24.833, 0));
	addEntities(entities.tree4(63.625, 28.458, 0));
	addEntities(entities.tree4(69.875, 3.5, 0));
	addEntities(entities.tree4(28.21875, 18.5, 0));
	addEntities(entities.tree4(34.71875, 25.292, 0));
	addEntities(entities.tree4(57.21875, 32.917, 0));
	add(entities.tree3(54.25, 14.625));
	add(entities.tree3(75.65625, 5.542));
	add(entities.tree3(80.6875, 12.125));
	add(entities.tree3(78.03125, 3.625));
	add(entities.tree3(66.46875, 4.5));
	add(entities.tree3(51.1875, 23.5));
	add(entities.tree3(47.65625, 2.25));
	add(entities.tree3(1.5625, 15.375));
	add(entities.tree3(1.28125, 5.125));
	add(entities.tree2(2.53125, 5.542));
	add(entities.tree2(28.6875, 20.125));
	add(entities.tree2(54.09375, 7.958));
	add(entities.tree2(78.78125, 7.375));
	add(entities.tree2(82.25, 23.292));
	add(entities.tree2(113.875, 21.292));
	add(entities.tree2(103.59375, 16.583));
	add(entities.tree2(114.4375, 1.208));
	addEntities(entities.tree7(73.75, 4.875, 0));
	addEntities(entities.tree7(55.25, 15.208, 0));
	addEntities(entities.pine(56.8125, 5.417, 0));
	addEntities(entities.pine(67.40625, 24.75, 0));
	addEntities(entities.pine(75.5625, 13.625, 0));
	addEntities(entities.pine(72.71875, 9.542, 0));
	addEntities(entities.pine(64.53125, 18.25, 0));
	addEntities(entities.pine(110.75, 24.833, 0));
	addEntities(entities.pine(108.6875, 5.667, 0));
	addEntities(entities.pine(96.875, 25.583, 0));
	addEntities(entities.pine(52.8125, 8.25, 0));
	addEntities(entities.pine(30.03125, 25.417, 0));
	addEntities(entities.pine(42.6875, 36, 0));
	addEntities(entities.pine3(79.59375, 13.708, 0));
	addEntities(entities.pine3(85.4375, 21.583, 0));
	addEntities(entities.pine3(74.3125, 7.333, 0));
	addEntities(entities.pine3(71.8125, 2.750, 0));
	addEntities(entities.pine3(66.90625, 6.875, 0));
	addEntities(entities.pine3(58.09375, 3.875, 0));
	addEntities(entities.pine3(65.78125, 9.542, 0));
	addEntities(entities.pine3(69.53125, 25.042, 0));
	addEntities(entities.pine3(56.0625, 18, 0));
	addEntities(entities.pine3(53.65625, 22.292, 0));
	addEntities(entities.pine3(56.34375, 33.542, 0));
	addEntities(entities.pine3(41.03125, 35.375, 0));
	addEntities(entities.pine3(33.5625, 26.083, 0));
	addEntities(entities.pine3(28.5625, 25.708, 0));
	addEntities(entities.pine3(15.03125, 11.5, 0));
	addEntities(entities.pine3(30.09375, 2.667, 0));
	addEntities(entities.pine3(6.90625, 19.583, 0));
	addEntities(entities.pine4(4.125, 19.792, 0));
	addEntities(entities.pine4(58.53125, 8.042, 0));
	addEntities(entities.pine4(56.65625, 9.167, 0));
	addEntities(entities.pine4(54.5625, 19.708, 0));
	addEntities(entities.pine4(78.4375, 11.25, 0));
	addEntities(entities.pine4(86.71875, 22.333, 0));
	addEntities(entities.pine4(109.5, 9, 0));
	addEntities(entities.pine4(103.3125, 26, 0));
	addEntities(entities.pine4(74.1875, 11.875, 0));
	addEntities(entities.pine4(32.375, 26.875, 0));
	addEntities(entities.pine4(44.125, 34.375, 0));
	add(entities.tree2(30.6875, 27.375));
	addEntities(entities.pine5(61.1875, 29.083, 0));
	addEntities(entities.pine5(68.78125, 23, 0));
	addEntities(entities.pine5(57.65625, 11.292, 0));
	addEntities(entities.pine5(56.21875, 12.917, 0));
	addEntities(entities.pine5(70.71875, 7, 0));
	addEntities(entities.pine5(77.875, 14.833, 0));
	addEntities(entities.pine5(73.59375, 24.042, 0));
	addEntities(entities.pine5(71.65625, 22, 0));
	addEntities(entities.pine5(97.78125, 26.583, 0));
	addEntities(entities.pine5(112.25, 25.292, 0));
	addEntities(entities.pine5(109.5625, 3.792, 0));
	add(entities.tree2(110.6875, 4.667, 0));
	addEntities(entities.pine5(100.5, 16.625, 0));
	addEntities(entities.pine5(65.1875, 19.75, 0));
	addEntities(entities.pine5(63.625, 23, 0));
	addEntities(entities.pine4(63.1875, 19.375, 0));
	addEntities(entities.pine3(66.40625, 18.208, 0));
	addEntities(entities.pine3(62.59375, 24.083, 0));
	addEntities(entities.pine3(69.28125, 6.208, 0));
	addEntities(entities.pine3(62.53125, 30.333, 0));
	add(entities.tree3(68.53125, 7.708));
	add(entities.tree3(99.5, 17.375));
	add(entities.tree3(100.9375, 25.708));
	add(entities.tree3(113.25, 23.583));
	add(entities.tree3(108.65625, 10.5));
	addEntities(entities.tree4(66.09375, 22.25, 0));
	addEntities(entities.tree4(71.53125, 9.458, 0));
	addEntities(entities.tree7(74.71875, 14.958, 0));
	addEntities(entities.tree5(64.65625, 24.750, 0));
	addEntities(entities.tree5(59.625, 29.625, 0));
	addEntities(entities.tree5(17.8125, 22, 0));
	addEntities(entities.tree5(38.84375, 34.167, 0));
	addEntities(entities.tree5(24.25, 48.542, 0));
	addEntities(entities.tree(15, 48.708, 0));
	addEntities(entities.tree(2.3125, 24.792, 0));
	add(entities.tree2(22.5, 1.083));
	add(entities.tree2(13.125, 6.25));
	add(entities.tree3(18.875, 5.875));
	add(entities.tree3(17, 36));
	addEntities(entities.tree4(25.5, 42.417, 0));
	addEntities(entities.tree5(5.84375, 42.042, 0));
	addEntities(entities.tree5(6.21875, 30, 0));
	addEntities(entities.tree4(18, 34.792, 0));
	addEntities(entities.tree4(7.28125, 33.75, 0));
	addEntities(entities.tree7(13.875, 40.667, 0));
	addEntities(entities.pine4(14.1875, 34.75, 0));
	addEntities(entities.pine4(1.90625, 39.667, 0));
	addEntities(entities.pine5(6.90625, 43.833, 0));
	addEntities(entities.pine5(30.625, 47.042, 0));
	addEntities(entities.pine5(25.90625, 31.5, 0));
	addEntities(entities.tree(22.28125, 37.25, 0));
	addEntities(entities.tree5(33.03125, 32.167, 0));
	addEntities(entities.tree5(29.25, 34.417, 0));
	addEntities(entities.tree7(9.125, 21.125, 0));
	addEntities(entities.tree7(32.28125, 39.25, 0));
	addEntities(entities.pine4(11.34375, 25.5, 0));
	addEntities(entities.pine3(15.53125, 29.125, 0));
	addEntities(entities.pine3(12.78125, 42.333, 0));
	addEntities(entities.pine3(28.78125, 39.292, 0));
	addEntities(entities.pine3(27.15625, 46.708, 0));

	addEntities(entities.pine(2.96875, 57.125, 0));
	addEntities(entities.tree5(4.8125, 61.5, 0));
	addEntities(entities.pine3(8.5625, 61, 0));
	addEntities(entities.tree(3.25, 68.5, 0));

	//qwer
	add(entities.movecart(32.5625, 10.042));
	add(entities.shelterSofaFront(37.53125, 3.75));
	add(entities.shelterStellar(33.78125, 3.875));
	add(entities.cartWheel(32.5, 4));
	add(entities.cartBody(52.5625, 6.5));
	add(entities.cartBodyBack(52.5625, 5.875));
	add(entities.shelterCans2A(33.78125, 3.875));
	add(entities.shelterCans4A(33.78125, 3.875));
	add(entities.shelterCans3B(33.78125, 3.875));
	add(entities.retrochairleftA(32.34375, 4.083));
	add(entities.trashbottle1(37, 4.583));
	add(entities.trashbottlebroken1(54.53125, 14.208));
	add(entities.trashbottlebroken2(40.8125, 26.125));
	add(entities.buildingToilet(26.5, 2));
	add(entities.tumba2(38, 5.75));
	add(entities.sewersBed2(28.375, 11.792));
	add(entities.sewersBed3(28.375, 10.792));
	add(entities.clothesrack1(21.53125, 6.125));
	add(entities.target1(25.15625, 12.208));
	add(entities.target3(20.75, 22));
	add(entities.ammobox2(36.65625, 3.958));
	add(entities.ammobox3(51.96875, 11.875));
	add(entities.ammobox3(52.125, 11.417));
	add(entities.ammobox2(52.28125, 12.292));
	add(entities.ammobox2(49.84375, 12.708));
	add(entities.ammobox3(49.6875, 13.208));
	add(entities.locker1metal(30.03125, 10.625));
	add(entities.locker2metal(29.09375, 10.792));
	add(entities.fridge1(48.4375, 5.75));
	add(entities.bedrollopen(50.40625, 10.75));
	add(entities.bedroll(40.1875, 17.875));
	add(entities.bedroll(39.34375, 17.833));
	add(entities.safe2(38.25, 18.75));
	add(entities.bottle1(38.625, 18.958));
	add(entities.posterPinkieTall(29.625, 9.917));
	add(entities.cardboardbox(32.03125, 3.875));
	add(entities.sofa1(49.03125, 17.042));
	add(entities.radio1Tall(38.71875, 5.792));
	add(entities.bucketwater(26.96875, 3.125));
	add(entities.sparklecola1(49.75, 17.375));
	add(entities.lanternOn(52.5625, 14.792));
	add(entities.lanternOn(40.71875, 6.292));
	add(entities.lanternOn(47.78125, 23.542));
	add(entities.lanternOn(31.8125, 12.292));
	add(entities.lanternOn(20.9375, 14.875));
	add(entities.lanternOn(20.125, 21.625));

	add(entities.collider2x1nofly(32.25, 4));
	add(entities.collider1x1nofly(35, 5));

	add(entities.benchtableBenchRuined2 (15, 4.75));
	add(entities.benchtableTableRuined (15, 7));

	add(entities.fence1(49, 19.625));
	add(entities.fence2(39, 22.625));
	add(entities.fence2(55, 34.625));
	add(entities.fence3(20.875, 6.625));
	add(entities.fence1(0.84375, 16.625));
	add(entities.fence3(100, 27.625));
	add(entities.fence2(107.375, 26.625));

	add(entities.benchFront3(33.375, 20.25));
	add(entities.benchSeatH3(33.375, 20.25));
	tent2brown(50.90625, 14, add);
	tent2green(39.0625, 21, add);
	cargo(29.40625, 13, true, 1, false, 2, add);
	add(entities.crate1A(31.34375, 9.875));
	add(entities.crate1B(31.5, 11.125));
	add(entities.crate1ATall(31.125, 11.17));
	add(entities.barrel1red(31.0625, 11.75));
	add(entities.barrel1blueTall(31.0625, 11.75));
	add(entities.barrel1khaki(31.125, 12.5));
	add(entities.barrel1yellow(32, 12));
	house6(29.40625, 14.1, add);
	house4(49.625, 5.125, add);
	add(entities.mainmapHouse4door(50.09375, 5.25));

	tent1blueshort(37.78125, 5.75, add);
	const ety1 = 37;
	tent1greenlong(70 - ety1, 5.5, add);
	add(entities.metalsheetA(69.5625 - ety1, 5.75));
	add(entities.metalsheet1(69.59375 - ety1, 5.75));
	add(entities.metalsheet1(69.875 - ety1, 5.75));
	add(entities.metalsheet1(70.15625 - ety1, 5.75));
	add(entities.metalsheet1(70.4375 - ety1, 5.75));
	add(entities.metalsheet1(70.71875 - ety1, 5.75));
	add(entities.metalsheet1(71 - ety1, 5.75));
	add(entities.metalsheet1(71.28125 - ety1, 5.75));
	add(entities.metalsheet1(71.5625 - ety1, 5.75));
	add(entities.metalsheetB(71.84375 - ety1, 5.75));
	add(entities.collider3x1nofly(69.25 - ety1, 5));

	house7(41.59375, 6, add);
	add(entities.mainmapHouse7roof(42.25, 6.75));

	add(entities.benchtableTaburetB(33.8125, 11.25));
	add(entities.benchtableTaburetB(35.5, 10.25));
	add(entities.benchtableTaburetB(36.6875, 10.5));
	add(entities.benchtableTaburetB(38.125, 11.5));
	add(entities.benchtableTaburetB(35.71875, 13.25));
	add(entities.benchtableTableRuinedSmallerB(35.6875, 13.125));
	add(entities.drapis1Tall(35, 13.125));
	add(entities.bottle1Tall3(36.34375, 13.21));
	add(entities.mug1Tall1(37, 13.125));
	add(entities.soup1Tall(35.84375, 13.17));
	add(entities.soup1Tall2(35.46875, 13.25));
	add(entities.soup1Tall2(36.59375, 13.21));

	addWoodenFence(16, 11, 10, false);
	addWoodenFence(16, 21, 5, true, true);
	addWoodenFence(24, 21, 3, true);
	house2(17.375, 13.75, add);
	add(entities.mm2door(18.65625, 14.75));
	add(entities.mm2broke3(23.25, 13.75));
	add(entities.mm2broke1(20.84375, 13.75));
	add(entities.mm2broke2(17.78125, 13.75));
	add(entities.mm2broke2(22.8125, 13.75));
	add(entities.mm2homefront(17.875, 14.75));
	add(entities.gunsmithGunrack(20.90625, 13.75));
	add(entities.gunsmithGunsign(18.6875, 21.5));
	add(entities.powergenerator1(17.28125, 14.5));
	add(entities.barrel1khaki(16.78125, 11.875));
	add(entities.barrel1redTall(16.78125, 11.875));
	add(entities.barrel1blue(17.0625, 12.625));
	antennae(25.75, 13.75, true, false, add);
	add(entities.benchFront2(25.5, 21.125));
	add(entities.benchSeatH5(25.5, 21.125));
	add(entities.radiosetRadioTall(21.5625, 14.5));
	add(entities.table1wide(22.6875, 14.917));
	add(entities.gunsmithRifle(22.6875, 14.917));
	add(entities.gunsmithMess(21.53125, 14.5));


	add(entities.trigger4x4(16.5, 15.75));
	add(entities.trigger4x4(20.5, 15.75));
	add(entities.trigger4x4(16.5, 19.75));
	add(entities.trigger4x4(20.5, 19.75));
	add(entities.trigger3x3(26, 20.75));
	add(entities.trigger3x3(26, 17.75));
	add(entities.trigger3x3(26, 14.75));

	add(entities.ammobox1green(26.25, 14.875));
	add(entities.ammobox1greenTall(26.25, 14.875));
	add(entities.ammobox1556whiteTall(26.25, 14.875));
	add(entities.ammobox1brownTall2(26.25, 14.875));
	add(entities.ammobox1556yellowTall2(26.25, 14.875));
	add(entities.ammobox1brown(25.9375, 15.625));
	add(entities.ammobox1green(21.34375, 14.5));
	add(entities.ammobox1556white(21.34375, 14.5));

	tent3(9.65625, 33.375, add);
	antennae(3.5, 41.875, false, false, add);
	addCampfireHam(11, 38.5);
	add(entities.benchtableTableRuined(7.25, 38.5));
	add(entities.benchtableBenchRuined(7.25, 39));
	add(entities.benchtableBenchRuined2(7.25, 36.25));

	//caps
	add(entities.collider1x1nofly(38, 41));
	add(entities.dogHouse(34, 42.25));
	add(entities.tumba3 (37.59375, 42.5));
	add(entities.graffitiShop(37.59375, 42.5));
	tent1brownlong(37.5, 41.59, add);
	add(entities.mrebox(38.3125, 41.375));
	add(entities.cardboardbox(36.4375, 41.5));
	add(entities.cardboardbox(36.71875, 40.5));
	add(entities.mreboxTall(36.53125, 40.5));
	add(entities.mrebox(38.15625, 40.5));
	add(entities.mreboxTall(38.15625, 40.5));
	add(entities.mreboxTall2(38.15625, 40.5));
	add(entities.tradePost(37, 48));
	add(entities.tradePost(40, 48));
	add(entities.tradePostBanner(37, 48));
	add(entities.tradePostShadow(37.125, 47.75));
	addWoodenFence(33, 48, 4);
	addWoodenFence(40, 48, 3);
	addWoodenFence(43, 40, 8, false, false, true);
	add(entities.cartBody(41.9, 47.375));
	if (isHalloween) {
		add(entities.scytheProp(36.90625, 41.67));
		add(entities.scytheProp2(41.8125, 47.375));
	} else {
		add(entities.cartCover2(41.9, 47.375));
	}
	add(entities.cartBodyBack(41.9, 46.75));
	add(entities.crate1B(41.125, 41.25));
	add(entities.crateCover3(41.125, 41.25));
	add(entities.crate1B(42.1875, 41.5));
	add(entities.crate1ATall3(42.28125, 41.5));
	add(entities.crate3A(42, 42.25));

	addEntities(entities.tree5(33.78125, 44.25, 0));
	addEntities(entities.tree5(42.09375, 43.25, 0));
	addEntities(entities.tree4(40.25, 41.25, 0));
	add(entities.tree2(35.25, 39.875, 0));

	add(entities.barrel1blue(39.96875, 40.625));
	add(entities.barrel1red(42.3125, 46.125));
	add(entities.barrel1khaki(33.90625, 46.25));
	add(entities.barrel1blue(34.25, 47.375));
	add(entities.barrel1yellow(33.1875, 47));
	add(entities.barrel1redTall(33.1875, 47));

	// graveyard
	grave(60.5, 2.5, false, add);
	grave(61.8125, 2.25, false, add);
	add(entities.graveCrossBullet(61.8125, 2.5));
	add(entities.bottle1(62.0625, 2.875));
	grave(63.1875, 2.42, false, add);
	grave(64.5, 2.7, false, add);
	grave(60.53125, 5.5, true, add);
	grave(64.4375, 5.375, true, add);
	add(entities.rose(64.3125, 6.5));
	addStoneWall(59.5, 2, 3);
	addStoneWall(59.5, 2, 3, false, true, true);
	addStoneWall(65.5, 2, 3, false, true, true);
	addStoneWall(59.5, 8, 1);
	addStoneWall(63.5, 8, 1);
	add(entities.pizzaSpoiledLying(64.65625, 2.96));

	/*const plank = () => sample(entities.planks)!;
	const shortPlank = () => sample(entities.planksShort)!;*/

	//houses
	add(entities.houseBroken(64.6, 54));
	add(entities.houseBrokenFront(64.59375, 57));
	add(entities.houseBrokenFront(78.28125, 57.2083));
	add(entities.houseBroken(65.15625, 66.0416));
	add(entities.houseBroken(55, 80));
	add(entities.houseBrokenFront(60.59375, 83));
	add(entities.houseBroken(60.6, 80));

	add(entities.safeburied1 (91.875, 52.75));

	add(entities.hotdogStand1(102.84375, 53));
	add(entities.hotdogStand2(102.84375, 53));


	add(entities.benchtableTableRuined(88, 64));
	add(entities.benchtableBenchRuined(88, 64.5));
	add(entities.benchtableBenchRuined2(88, 61.75));

	add(entities.benchtableTableRuined(124, 93));
	add(entities.benchtableBenchRuined(124, 93.5));
	add(entities.benchtableBenchRuined2(124, 90.75));
	add(entities.skull2(125.375, 93.875));
	add(entities.sparkleCola1Tall(125, 93));
	add(entities.bowlGreyTall1(123.21875, 93));

	add(entities.benchtableTableRuined(154, 154));
	add(entities.benchtableBenchRuined2(154, 154.5));
	add(entities.benchtableBenchRuined(154, 151.75));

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
		caveElevator(46, 64, false, world, add);
		add(entities.testmap(47.34375, 68.75));
		add(entities.ladderInteractible(47.25, 67.125)).trigger = (_, client) => goToMap(world, client, 'secondmap');
		map.spawns.set('test', rect(47, 70, 2.75, 1));
	}

	const qs1 = 39.4375;
	const qs2 = 8.125;
	tower(45 - qs1, 22 - qs2, false, add);
	add(entities.towerladder(45.15625 - qs1, 22.125 - qs2));
	add(entities.metalsheetA(43.375 - qs1, 22.125 - qs2));
	add(entities.metalsheet1(43.40625 - qs1, 22.125 - qs2));
	add(entities.metalsheet1(43.6875 - qs1, 22.125 - qs2));
	add(entities.metalsheet1(43.96875 - qs1, 22.125 - qs2));
	add(entities.metalsheet1(44.25 - qs1, 22.125 - qs2));
	add(entities.metalsheet1(44.53125 - qs1, 22.125 - qs2));
	add(entities.metalsheet1(44.8125 - qs1, 22.125 - qs2));
	add(entities.metalsheetB(45.09375 - qs1, 22.125 - qs2));
	add(entities.towerbarber(43.625 - qs1, 20.542 - qs2));


	tower(135.625, 68.75, true, add);
	add(entities.towerladder(134.6875, 68.875));
	add(entities.metalsheetA(135.625, 68.875));
	add(entities.metalsheet1(135.65625, 68.875));
	add(entities.metalsheet1(135.9375, 68.875));
	add(entities.metalsheet1(136.21875, 68.875));
	add(entities.metalsheet1(136.5, 68.875));
	add(entities.metalsheet1(136.78125, 68.875));
	add(entities.metalsheetB(137.0625, 68.875));


	add(entities.ladderInteractible(5.71875, 10.1)).trigger = (_, client) => teleportTo(client, 6.078125, 14.5625);
	add(entities.ladderInteractible(5.71875, 13.4)).trigger = (_, client) => teleportTo(client, 6.078125, 9.5);

	add(entities.ladderInteractible(134.6875, 68.209)).trigger = (_, client) => teleportTo(client, 135.25, 64.5);
	add(entities.ladderInteractible(134.6875, 64.959)).trigger = (_, client) => teleportTo(client, 135.25, 69.375);

	// orchard / mine entrance

	// const mineClosed = add(entities.mineClosed(76.5, 23.08));
	// setEntityName(mineClosed, 'Mine Closed');
	//const mineEntrance = add(entities.mineEntrance(76.5, 23.08));
	//mineEntrance.interact = (_, client) => goToMap(world, client, 'cave');

	addWoodenFence(58, 38, 1);
	addWoodenFence(62, 38, 9);
	addWoodenFence(71, 38, 1, false, true, true);
	addWoodenFence(71, 39, 3);
	addWoodenFence(78, 39, 3);
	addWoodenFence(81, 27, 12, false, true, true);
	add(entities.lanternOn(77.97, 36.42));
	add(entities.lanternOn(73.81, 39.21));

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

	add(entities.crate1A(10.188, 73.292));
	add(entities.crate1B(9.4375, 74.125));
	add(entities.crate1BTall(10.313, 73.875));
	add(entities.crateCover4(10.188, 73.292));
	add(entities.crateCover2Tall(10.313, 73.875));
	add(entities.crateCover3(9.4375, 74.125));
	add(entities.crate2A(5.719, 80.625));
	add(entities.crate2B(10.844, 73.875));
	add(entities.crate3A(9.90625, 74.792));
	add(entities.crate1B(5.219, 80));

	add(entities.barrel1red(4.063, 70.292));
	add(entities.barrelburied1yellow(3.531, 71.833));
	add(entities.barrel1blueTall(4.125, 70.292));
	add(entities.barrel1khaki(2.938, 70.458));
	add(entities.barrel1khaki(13.844, 66.375));
	add(entities.barrel1red(14.531, 65.917));

	// plants
	add(entities.largeLeafedBush1(13.59, 64.79));
	add(entities.largeLeafedBush2(22.09, 68.75));
	add(entities.largeLeafedBush2(30.25, 53.67));
	add(entities.largeLeafedBush1(31.46, 52.66));
	add(entities.largeLeafedBush4(33, 49.25));
	add(entities.largeLeafedBush2(33.3125, 48.5));
	add(entities.largeLeafedBush1(43.44, 52));
	add(entities.largeLeafedBush2(70.69, 45.71));
	add(entities.largeLeafedBush1(76.91, 43.58));
	add(entities.largeLeafedBush2(77.75, 44.17));
	add(entities.largeLeafedBush1(63.59, 46.58));
	add(entities.largeLeafedBush2(76.71, 60.76));
	add(entities.largeLeafedBush1(77.59, 60));
	add(entities.largeLeafedBush2(80.88, 53.21));
	add(entities.largeLeafedBush1(89.38, 57.71));
	add(entities.largeLeafedBush2(104.41, 45.79));
	add(entities.largeLeafedBush1(104.88, 46.58));
	add(entities.largeLeafedBush2(105.81, 44.88));
	add(entities.largeLeafedBush1(104.47, 32.75));
	add(entities.largeLeafedBush2(103.72, 33.33));
	add(entities.largeLeafedBush1(6.75, 54.875));
	add(entities.largeLeafedBush2(125.03, 37));
	add(entities.largeLeafedBush1(119.56, 47.92));
	add(entities.largeLeafedBush2(124.69, 26.54));
	add(entities.largeLeafedBush1(125.56, 26));
	add(entities.largeLeafedBush1(121.69, 7.92));
	add(entities.largeLeafedBush2(157.03, 66.88));
	add(entities.largeLeafedBush1(152.81, 89.54));
	add(entities.largeLeafedBush2(151.81, 81.04));
	add(entities.largeLeafedBush1(152.06, 82));
	add(entities.largeLeafedBush2(146.66, 94.96));
	add(entities.largeLeafedBush1(156.56, 106.71));
	add(entities.largeLeafedBush2(156.63, 107.92));


	add(entities.largeLeafedBush2(131.53, 121.92));
	add(entities.largeLeafedBush1(132.44, 133.67));
	add(entities.largeLeafedBush2(132.84, 134.83));
	add(entities.largeLeafedBush1(139, 131.58));
	add(entities.largeLeafedBush2(125, 137.83));
	add(entities.largeLeafedBush1(123.41, 138.33));
	add(entities.largeLeafedBush2(119.81, 136.96));
	add(entities.largeLeafedBush1(122.38, 120.63));
	add(entities.largeLeafedBush1(113.66, 130.13));
	add(entities.largeLeafedBush2(112, 118.17));
	add(entities.largeLeafedBush1(107.94, 113.83));
	add(entities.largeLeafedBush2(108.06, 114.79));
	add(entities.largeLeafedBush1(105.28, 105.88));
	add(entities.largeLeafedBush2(121.81, 107.25));
	add(entities.largeLeafedBush1(122.84, 107.63));
	add(entities.largeLeafedBush2(81, 112.33));
	add(entities.largeLeafedBush1(81.69, 113.21));

	add(entities.largeLeafedBush2(108, 147.17));
	add(entities.largeLeafedBush1(117.75, 153.38));
	add(entities.largeLeafedBush2(118.44, 152.58));
	add(entities.largeLeafedBush1(132.625, 149.5));
	add(entities.largeLeafedBush2(125.53, 145.4));
	add(entities.largeLeafedBush1(124.72, 145.5));
	add(entities.largeLeafedBush2(145.03, 144.92));
	add(entities.largeLeafedBush1(118.06, 124.92));
	add(entities.largeLeafedBush2(116.03, 94.42));
	add(entities.largeLeafedBush2(105.25, 78.75));
	add(entities.largeLeafedBush1(87.47, 89.54));
	add(entities.largeLeafedBush2(87.97, 90));
	add(entities.largeLeafedBush1(79.59, 84));
	add(entities.largeLeafedBush2(77.88, 85.25));
	add(entities.largeLeafedBush1(80.34, 91.42));
	add(entities.largeLeafedBush2(90.81, 78.63));
	add(entities.largeLeafedBush1(98, 63.71));
	add(entities.largeLeafedBush2(42.41, 84.79));
	add(entities.largeLeafedBush1(39.19, 82.92));
	add(entities.largeLeafedBush2(30.78, 77.13));
	add(entities.largeLeafedBush1(31.16, 78.08));

	add(entities.largeLeafedBush1(14.09, 90.08));
	add(entities.largeLeafedBush2(14.97, 89.17));
	add(entities.largeLeafedBush1(31.59, 109.83));
	add(entities.largeLeafedBush2(51.13, 95.04));
	add(entities.largeLeafedBush1(50.34, 95.54));
	add(entities.largeLeafedBush2(52.25, 96.21));
	add(entities.largeLeafedBush1(67.65, 81.45));
	add(entities.largeLeafedBush4(44.16, 53.21));
	add(entities.largeLeafedBush3(31.16, 53.67));
	add(entities.largeLeafedBush3(20.72, 69.42));
	add(entities.largeLeafedBush4(12.88, 65.04));
	add(entities.largeLeafedBush3(5.8125, 54.75));
	add(entities.largeLeafedBush3(105.63, 45.58));
	add(entities.largeLeafedBush4(117.41, 49.58));
	add(entities.largeLeafedBush3(73.91, 66.96));
	add(entities.largeLeafedBush4(76.68, 59.87));
	add(entities.largeLeafedBush3(84.06, 64.33));
	add(entities.largeLeafedBush4(81, 53.67));
	add(entities.largeLeafedBush3(76.72, 44.54));
	add(entities.largeLeafedBush4(62.81, 46.92));
	add(entities.largeLeafedBush3(70.41, 46.63));
	add(entities.largeLeafedBush3(30.34, 78.54));
	add(entities.largeLeafedBush4(39.84, 83.38));
	add(entities.largeLeafedBush3(42.06, 85.42));
	add(entities.largeLeafedBush4(50.94, 96.17));
	add(entities.largeLeafedBush3(30.97, 110.46));
	add(entities.largeLeafedBush4(13.75, 95.92));
	add(entities.largeLeafedBush3(14.41, 95.67));
	add(entities.largeLeafedBush4(14.88, 90.13));
	add(entities.largeLeafedBush3(26.59375, 120));
	add(entities.largeLeafedBush4(95.78, 146.63));
	add(entities.largeLeafedBush3(108.44, 148));
	add(entities.largeLeafedBush4(93.25, 131.96));
	add(entities.largeLeafedBush3(125.56, 146.2));
	add(entities.largeLeafedBush4(123.97, 139.04));
	add(entities.largeLeafedBush3(120.59, 137.38));
	add(entities.largeLeafedBush4(118.65625, 153.459));
	add(entities.largeLeafedBush3(111.16, 152.63));
	add(entities.largeLeafedBush3(131.75, 149.25));
	add(entities.largeLeafedBush3(144.16, 144.96));
	add(entities.largeLeafedBush3(132.09, 135.33));
	add(entities.largeLeafedBush4(138.16, 131.88));
	add(entities.largeLeafedBush3(152.63, 131.21));
	add(entities.largeLeafedBush3(131.56, 122.79));
	add(entities.largeLeafedBush4(122.16, 121));
	add(entities.largeLeafedBush3(122.22, 107.92));
	add(entities.largeLeafedBush4(117.28, 125.38));
	add(entities.largeLeafedBush3(111, 129));
	add(entities.largeLeafedBush4(112.44, 119.13));
	add(entities.largeLeafedBush3(107.25, 115.04));
	add(entities.largeLeafedBush3(105.34, 106.79));

	add(entities.largeLeafedBush3(87.47, 91.08));
	add(entities.largeLeafedBush4(79.84, 85.33));
	add(entities.largeLeafedBush3(104.3125, 78.75));
	add(entities.largeLeafedBush4(98.38, 85.96));
	add(entities.largeLeafedBush3(114.09, 92.21));
	add(entities.largeLeafedBush4(115.81, 95.21));
	add(entities.largeLeafedBush3(117.38, 69.625));
	add(entities.largeLeafedBush4(147.13, 95.75));
	add(entities.largeLeafedBush3(142.53, 98.54));
	add(entities.largeLeafedBush4(157.44, 107.33));
	add(entities.largeLeafedBush3(152.19, 90.08));
	add(entities.largeLeafedBush3(151.38, 82.42));
	add(entities.largeLeafedBush4(157.28, 67.79));
	add(entities.largeLeafedBush3(157.97, 57.375));
	add(entities.largeLeafedBush4(125.06, 27.17));
	add(entities.largeLeafedBush3(125.66, 38.25));
	add(entities.largeLeafedBush4(119.09, 48.54));
	add(entities.largeLeafedBush3(116.81, 35.83));
	add(entities.largeLeafedBush4(152.53, 5.75));
	add(entities.largeLeafedBush3(121.41, 8.63));
	add(entities.largeLeafedBush4(109.75, 26.25));
	add(entities.largeLeafedBush3(109.38, 35.46));

	// bridge
	addWoodenFence(104, 36, 5);
	addWoodenFence(105, 41, 3);

	/*add(entities.plankhole4(110.875, 37.09));
	add(entities.plankhole3(111.34375, 38.084));
	add(entities.plankShadowBridge(109.40625, 36.792));*/

	// north-east fields
	addWoodenFence(134.75, 28.5, 2);
	addWoodenFence(138.75, 28.5, 3);
	addWoodenFence(134.75, 28.5, 4, false, true, true);
	addWoodenFence(141.75, 28.5, 4, false, true, true);
	addWoodenFence(134.75, 32.5, 7);


	// harbor
	addStoneWall(13.2, 67, 1);
	addStoneWall(15.2, 61, 3, false, false, true);
	addStoneWall(20, 64, 3, false, false, true);
	addStoneWall(20, 70, 4);

	tent2blue(135.25, 55, add);
	add(entities.bedrollopen(134.625, 52.125));
	add(entities.benchtableTaburet(136.5625, 55.75));
	add(entities.whiskey1(136.75, 56.84));
	tent2green(131, 92.125, add);
	add(entities.bedrollopen(130.34375, 89.5));
	add(entities.bedroll(132.28125, 90.125));
	add(entities.bottle1(129.65625, 89.5));
	add(entities.bottle2(130, 89.25));
	add(entities.bottle2(129.875, 91.25));
	add(entities.radio2(131.90625, 89.5));
	tent2brown(124.1875, 88, add);
	add(entities.bedrollopen(123.5625, 84.875));
	add(entities.bedrollopen(123.5625, 86.375));
	add(entities.ammobox2(125.65625, 85.625));
	add(entities.ammobox3(125.375, 85.25));
	tent2brown(17.625 + 60.875, 6 + 90.375, add);
	add(entities.benchSeatH2(77.9375, 94));
	add(entities.benchSeatH5(77.9375, 94.75));
	add(entities.ammobox1brown(18.71875 + 60.875, 3.5 + 90.375));
	add(entities.ammobox1556white(18.71875 + 60.875, 3.5 + 90.375));
	add(entities.ammobox2(17.3125 + 60.875, 3.375 + 90.375));
	add(entities.ammobox2(19.15625 + 60.875, 3.75 + 90.375));
	add(entities.ammobox3(17.625 + 60.875, 3.125 + 90.375));

	tent3(108.84375, 67.25, add);
	add(entities.bedrollopen(107.21875, 64.625));
	add(entities.bedroll(109.96875, 65.042));
	add(entities.bedroll(110.6875, 65.292));
	add(entities.bowlGrey(106.5, 66.584));
	add(entities.ammobox2(110.34375, 67.625));
	add(entities.ammobox2(106.8125, 68));
	add(entities.ammobox3(107.03125, 67.75));
	tent3(121.34375, 149.5, add);
	add(entities.bed2Right(122.22, 148.17));
	add(entities.table1(119.13, 147.042));
	add(entities.table1(120, 147.042));
	add(entities.syringered(120, 147.13));
	add(entities.potiongreen(118.97, 147.29));
	add(entities.potionmagenta(119.34, 147.084));
	add(entities.ivstand2(122.91, 148.04));


	// north-east fields
	addEntities(entities.tree5(153.28, 5.58, 1));
	addEntities(entities.tree(147.40625, 7.125, 0));
	addEntities(entities.tree5(155.03, 8.08, 2));
	addEntities(entities.tree5(124.56, 11.67, 1));
	addEntities(entities.tree(116.375, 16.5, 1));
	add(entities.tree3(122, 15));
	add(entities.tree2(119.8125, 11.5));
	add(entities.tree3(128.125, 27.125));
	addEntities(entities.tree5(121, 7.25, 2));
	addEntities(entities.pine5(127.46875, 4.5, 0));
	addEntities(entities.tree4(138.53, 4.04, 2));
	addEntities(entities.tree5(125.72, 36.83, 0));
	addEntities(entities.tree7(116.44, 35, 1));
	addEntities(entities.tree5(117.53, 32.25, 2));
	addEntities(entities.pine(141.28, 37.29, 0));
	addEntities(entities.pine(135.19, 34.88, 0));
	addEntities(entities.pine(144.84375, 9.5, 0));

	addEntities(entities.tree(146.53125, 35.875, 0));
	addEntities(entities.tree5(153.9375, 34, 0));

	// harbor road
	addEntities(entities.tree5(12.91, 64.13, 0));
	addEntities(entities.tree5(30.03, 77.58, 1));
	addEntities(entities.tree7(21.22, 69.17, 2));
	addEntities(entities.tree5(30.69, 53, 0));
	addEntities(entities.tree5(30.94, 62, 2));
	addEntities(entities.tree5(39.72, 82.25, 0));
	addEntities(entities.pine(37.78, 58.79, 0));

	// south-west forest
	addEntities(entities.pine(28.22, 132.04, 0));
	addEntities(entities.pine(30.91, 130.67, 0));
	addEntities(entities.pine(32.03, 145.79, 0));
	addEntities(entities.pine(27.75, 152.04, 0));
	addEntities(entities.pine(28.59, 113.42, 0));
	addEntities(entities.pine(18.75, 114.63, 0));
	addEntities(entities.pine(16.69, 117.79, 0));
	addEntities(entities.pine(20.91, 122.38, 0));
	addEntities(entities.pine(23.31, 121.71, 0));
	addEntities(entities.pine(23.69, 126.58, 0));
	addEntities(entities.pine(6.25, 141.58, 0));
	addEntities(entities.pine(4.66, 146.21, 0));
	addEntities(entities.pine(3.47, 123.46, 0));
	addEntities(entities.pine(35, 105.04, 0));
	addEntities(entities.pine(32, 101.96, 0));
	addEntities(entities.pine(16.69, 96.46, 0));
	addEntities(entities.pine(17.75, 100, 0));
	addEntities(entities.pine(21.03, 95.13, 0));
	addEntities(entities.pine(36.94, 134.46, 0));
	addEntities(entities.pine(37.75, 136.83, 0));
	add(entities.rock4(20.84, 98.25));
	add(entities.rock2(36.81, 141.83));
	add(entities.rock1(5.53, 121.88));

	add(entities.lanternOn(33.19, 135.83));
	add(entities.lanternOn(28.16, 135.38));
	add(entities.lanternOn(26.41, 137.92));
	add(entities.lanternOn(26.91, 143.96));
	add(entities.lanternOn(34.25, 140));
	add(entities.lanternOn(30.88, 143.71));
	add(entities.lanternOn(29.84, 105.04));
	add(entities.lanternOn(24.34, 108.92));
	add(entities.lanternOn(29.59, 109.92));
	//add(entities.boxLanterns(31.72, 134)).interact = giveLantern;
	add(entities.treeStump1(23.09, 145.67));
	add(entities.treeStump2(30.78, 132.92));
	add(entities.treeStump1(35.31, 143.04));
	add(entities.treeStump2(18.31, 124.13));
	add(entities.treeStump2(5.22, 128.71));
	add(entities.treeStump1(22.22, 147.25));
	add(entities.treeStump2(24.91, 149.33));
	add(entities.treeStump2(17.09, 125.88));
	addEntities(entities.pine(12.81, 133.33, 0));
	addEntities(entities.pine(9.38, 115.92, 0));
	addEntities(entities.pine(11.63, 112.17, 0));
	addEntities(entities.pine(20.56, 134.58, 0));
	addEntities(entities.pine(21.81, 156.33, 0));
	addEntities(entities.pine5(10.94, 136.04, 0));
	addEntities(entities.pine5(24.44, 158.46, 0));
	addEntities(entities.pine5(22.47, 133.29, 0));
	addEntities(entities.pine5(10.47, 110.38, 0));
	addEntities(entities.pine4(9.72, 133, 0));
	addEntities(entities.pine4(23.88, 136.75, 0));
	add(entities.treeStump1(13.66, 104.42));
	add(entities.treeStump1(29.03, 100.88));
	add(entities.treeStump1(3.19, 110.88));
	add(entities.treeStump1(35.84375, 97.125));
	add(entities.treeStump1(13.13, 88.33));
	add(entities.treeStump1(35.6875, 86.292));
	addWoodenFence(9, 95.5, 5);
	addWoodenFence(13.5, 90, 1, false, false, true);
	addWoodenFence(13.5, 91, 3);
	add(entities.lanternOn(12.69, 90.08));
	add(entities.lanternOn(8.88, 94.42));
	add(entities.lanternOn(8.97, 90.75));
	addEntities(entities.pine(72.63, 153.08, 0));
	addEntities(entities.pine(70.41, 157.92, 0));
	addEntities(entities.pine5(80.75, 158, 0));
	addEntities(entities.pine3(78.5, 153, 0));
	addEntities(entities.pine4(77.0625, 156.5, 0));
	addEntities(entities.tree5(76.75, 149.5, 0));
	addTree(58.34375, 156.5, 8, false, isHalloween);

	addEntities(entities.pine5(4.84, 125.75, 0));
	addEntities(entities.pine5(30.91, 154.46, 0));
	addEntities(entities.pine5(42.56, 155.46, 0));
	addEntities(entities.pine5(31.88, 106.21, 0));
	addEntities(entities.pine5(1.28, 128.04, 0));
	addEntities(entities.pine5(37.41, 94.33, 0));
	addEntities(entities.pine5(29.63, 84.88, 0));
	addEntities(entities.pine5(13.41, 101.63, 0));
	addEntities(entities.pine5(4.25, 108.21, 0));
	addEntities(entities.pine5(27.28, 115.88, 0));
	addEntities(entities.pine5(36, 139.08, 0));
	addEntities(entities.pine5(36.41, 61.08, 0));
	addEntities(entities.pine5(26.69, 57.04, 0));
	addEntities(entities.pine5(6.28, 54.46, 0));
	addEntities(entities.pine5(132.75, 38.08, 0));
	addEntities(entities.pine5(158.625, 25.5, 0));

	addEntities(entities.tree5(41.69, 85, 0));
	addEntities(entities.tree5(24.91, 79.29, 1));
	addEntities(entities.tree5(24.06, 68.17, 2));
	addEntities(entities.tree5(10.5625, 59, 0));
	addEntities(entities.tree5(33.06, 56.04, 2));
	addEntities(entities.tree5(110, 33.71, 1));
	addEntities(entities.tree5(103.63, 46.04, 2));
	addEntities(entities.tree5(62.81, 46.25, 0));

	addEntities(entities.tree7(136.78, 8.79, 0));
	addEntities(entities.tree4(127.63, 38.21, 2));
	addEntities(entities.tree4(117.03, 8.42, 0));
	addEntities(entities.tree4(109.47, 25.83, 1));
	addEntities(entities.tree7(1.4375, 46, 0));
	addEntities(entities.tree4(28.96875, 66, 1));
	addEntities(entities.tree4(25.59, 84.79, 2));
	addEntities(entities.pine4(10.625, 74, 0));
	add(entities.tree2(7.59375, 74.5));
	add(entities.tree3(14.75, 68));
	addEntities(entities.pine4(10.81, 99.63, 0));
	addEntities(entities.pine4(19.47, 127.13, 0));
	addEntities(entities.pine4(3.19, 130.63, 0));
	addEntities(entities.pine4(28.06, 155.58, 0));
	addEntities(entities.pine4(39.81, 147.38, 0));
	addEntities(entities.pine4(40.75, 132.83, 0));
	addEntities(entities.pine4(25.63, 113.83, 0));
	addEntities(entities.pine4(36.47, 102.96, 0));
	addEntities(entities.pine4(5.75, 109.96, 0));
	addEntities(entities.pine(37.38, 158.75, 0));
	addEntities(entities.pine(0.75, 139.38, 0));
	addEntities(entities.pine5(2, 137.63, 0));
	addEntities(entities.pine4(35.28, 157.71, 0));
	addEntities(entities.pine5(34.09, 148.13, 0));
	addEntities(entities.pine3(22.28, 143, 0));
	addEntities(entities.pine3(2.09, 141.83, 0));
	addEntities(entities.pine3(16.47, 120.25, 0));
	addEntities(entities.pine3(38, 105.08, 0));
	addEntities(entities.pine3(15.38, 103.58, 0));
	addEntities(entities.pine3(41.34, 94.21, 0));
	addEntities(entities.pine3(27.84, 87.21, 0));
	addEntities(entities.pine3(25.63, 58.58, 0));
	add(entities.rock1(108.53, 24.21));
	add(entities.rock4(98.63, 38.04));
	add(entities.rock3(117.22, 26));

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
	add(entities.retrotvsquare(96.71875, 139.792));
	add(entities.retrotvsquarenoiseTransparent(96.71875, 139.792));
	//add(entities.deathgripTv(96.71875, 139.792));
	add(entities.deadSpritebotHeadTall2(96.5625, 139.792));
	add(entities.deathgripTv2(96.71875, 139.792));

	add(entities.deadHangedEmpty(97.09375, 45));

	house3(118.59375, 35.75, 2, true, true, true, add);
	add(entities.boards1B(119.21875, 35.75));

	//cages
	add(entities.cage3(91.79, 92.95));

	add(entities.cage3(131.09375, 149.666666666667));

	add(entities.cage1(48.4, 135.9));
	add(entities.cage1top(48.4, 136.5));

	add(entities.cage1(47.4, 136.8));
	add(entities.cage1top(47.4, 137.417));

	add(entities.cage1(56, 135.7));
	add(entities.cage1top(56, 136.292));

	add(entities.cage2new(54, 134));
	add(entities.cage2newtop(54, 134.916666666667));

	add(entities.cage2new(55.5, 142));
	add(entities.cage2newtop(55.5, 142.916666666667));

	add(entities.cage2new(47.8, 142));
	add(entities.cage2newtop(47.8, 142.916666666667));

	//bomb

	//add(entities.bomb1(54.875, 25.125));
	//add(entities.bomb1(93, 135.8));
	add(entities.bomb1(152.75, 38.9));

	//skulls
	add(entities.skullBuried1(64.47, 137.5));
	add(entities.skull6(51.18, 135.5));
	add(entities.skullStick1(54.34, 145));
	add(entities.skull4(43.5, 152.125));

	//graves
	add(entities.deadPony(96.5625, 82.45));
	add(entities.bloodwall3(96.625, 82.375));
	//aaaaaaaaaaaa add(entities.lilMac(96.375, 83));
	add(entities.shells7(96.7, 83));
	//add(entities.grave(156.2, 47));

	grave(30, 155, false, add);
	grave(31.5, 155, false, add);
	grave(33, 155, false, add);
	grave(95.6, 82, false, add);
	grave(156.2, 47, false, add);

	//campfires

	addCampfire(118.75, 92.75);

	addCampfireHam(27.5, 108);

	add(entities.campfireOff(24.5, 132));

	addCampfireHam(52.5, 139.5);
	add(entities.benchSeatH5(52.5, 136.875));
	add(entities.benchSeatH4(52.5, 140.375));

	addCampfire(84.5625, 84);
	addCampfire(76.625, 52);

	addCampfireHam(155, 143);
	add(entities.pistol10mm(158.6, 120.5));
	add(entities.shells7(158.25, 120.5));

	//addCampfireHam(143.375, 14.675);

	add(entities.campfireOff(159, 121));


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

	add(entities.utilityWire4(50.844, 44.959));
	add(entities.utilitypoleBaseLong1(52, 45));
	add(entities.utilitypoleElectro(52, 45));
	add(entities.trigger2x2(52, 45));
	utilityPoleWire1(52, 45);
	add(entities.powergenerator1(50.71875, 45.17));
	add(entities.utilitypoleBaseLong2(67, 45));
	add(entities.utilitypoleElectro(67, 45));
	add(entities.trigger2x2(67, 45));
	utilityPoleWire1(67, 45);
	add(entities.utilitypoleBaseLong2(82, 45));
	add(entities.utilitypoleElectro(82, 45));
	add(entities.trigger2x2(82, 45));
	utilityPoleWire2(82, 45);
	add(entities.utilityWire3(84.90625, 44.917));
	add(entities.utilityWire4(95.875, 44.959));
	add(entities.utilitypoleBaseLong1(97, 45));
	add(entities.utilitypoleElectro(97, 45));
	add(entities.trigger2x2(97, 45));
	utilityPoleWire1(97, 45);
	add(entities.utilitypoleBaseLong2(112, 45));
	add(entities.utilitypoleElectro(112, 45));
	add(entities.trigger2x2(112, 45));
	utilityPoleWire1(112, 45);
	add(entities.utilitypoleBaseLong1(127, 45));
	add(entities.utilitypoleElectro(127, 45));
	add(entities.trigger2x2(127, 45));
	add(entities.utilityWire3(129.9375, 44.917));
	add(entities.polebroken(142, 45));
	add(entities.utilityWire4(155.875, 44.959));
	add(entities.utilitypoleBaseLong1(157, 45));
	add(entities.utilitypoleElectro(157, 45));
	add(entities.trigger2x2(157, 45));

	add(entities.utilitypoleBaseLong1(127, 15));
	add(entities.utilitypoleElectro(127, 15));
	add(entities.trigger2x2(127, 15));
	add(entities.utilityWireHouse(127.75, 15.584));
	add(entities.utilityWireHouse2(127.78125, 14.459));
	add(entities.utilitypoleBaseLong2(127, 30));
	add(entities.utilitypoleElectro(127, 30));
	add(entities.trigger2x2(127, 30));
	utilityPoleWireDown(126.219, 41.375, false);
	add(entities.utilityWireShadow3(126.1875, 44.792));
	utilityPoleWireDown(126.219, 33.875, false);
	utilityPoleWireDown(126.219, 26.375, true);
	utilityPoleWireDown(126.219, 18.875, true);
	utilityPoleWireDown(127.78125, 41.375, false);
	add(entities.utilityWireShadow3(127.75, 44.792));
	utilityPoleWireDown(127.78125, 33.875, false);
	utilityPoleWireDown(127.78125, 26.375, true);
	utilityPoleWireDown(127.78125, 18.875, true);

	add(entities.utilitypoleElectroShadow(51, 44.25));
	add(entities.utilitypoleElectroShadow(81, 44.25));
	add(entities.utilitypoleElectroShadow(96, 44.25));
	add(entities.utilitypoleElectroShadow(111, 44.25));
	add(entities.utilitypoleElectroShadow(126, 44.25));
	add(entities.utilitypoleElectroShadow(126, 29.25));
	add(entities.utilitypoleElectroShadow(126, 14.25));
	add(entities.utilitypoleElectroShadow(156, 44.25));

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
	add(entities.triggerLadder(39, 70.05)).trigger = (_, client) => goToMap(world, client, 'saloon', 'saloonMain');

	add(entities.powergenerator1(26.8125, 67.625));
	add(entities.utilitypoleBaseLong1(28, 68));
	add(entities.utilitypoleElectro(28, 68));
	add(entities.trigger2x2(28, 68));
	add(entities.utilityWire4(26.84375, 67.2917));
	add(entities.utilityWire3(30.9375, 67.917));
	add(entities.utilitypoleElectroShadow(66, 44.250));
	add(entities.utilitypoleElectroShadow(27, 67.25));

	add(entities.utilitypoleBase2(42, 71));
	add(entities.utilitypoleMega(42, 71));

	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: 42,
			y: 71,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: 42,
			y: 71,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.dummy,
			x: 41.8125,
			y: 70.792,
		},
		otherEntity: {
			entity: entities.utilitypoleLampShadow,
			x: 41.8125,
			y: 70.792,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.dummy,
			x: 41.46875,
			y: 70.5,
		},
		otherEntity: {
			entity: entities.utilitypoleMegaShadow,
			x: 41.46875,
			y: 70.5,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2EntranceNight,
			x: 38.53125,
			y: 70,
		},
		otherEntity: {
			entity: entities.buildingSaloon2EntranceDay,
			x: 38.53125,
			y: 70,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight1,
			x: 30.40625,
			y: 70.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay1,
			x: 30.40625,
			y: 70.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight2,
			x: 33.1875,
			y: 70.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay2,
			x: 33.1875,
			y: 70.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight3,
			x: 35.96875,
			y: 70.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay3,
			x: 35.96875,
			y: 70.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight4,
			x: 38.75,
			y: 70.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay4,
			x: 38.75,
			y: 70.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	//windows
	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: 31.71875,
			y: 68.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 31.71875,
			y: 68.67,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: 33.21875,
			y: 68.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 33.21875,
			y: 68.67,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: 34.75,
			y: 68.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 34.75,
			y: 68.67,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: 36.71875,
			y: 68.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 36.71875,
			y: 68.67,
		}
	}, world, map, (_delta, time) => isNight(time));
	//door
	cycleEntity({
		entity: {
			entity: entities.saloonLightsDoor,
			x: 39,
			y: 69,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 39,
			y: 69,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.dummy,
			x: 38.53125,
			y: 70,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDoor,
			x: 38.53125,
			y: 70,
		}
	}, world, map, (_delta, time) => isNight(time));

	//guardpost base
	add(entities.deadChar1(112.84375, 3));
	add(entities.stopSignStanding(94.6875, 29.75));

	barracks(98, 7.875, add);
	barracks(103.9375, 7.875, add);

	add(entities.collider3x2nofly(80.8125, 0));
	add(entities.collider3x2nofly(83.8125, 0));
	add(entities.collider3x2nofly(86.8125, 0));
	add(entities.collider2x2nofly(95, 0));
	add(entities.collider3x2nofly(96.3125, 0));
	add(entities.collider3x2nofly(99.3125, 0));
	add(entities.collider3x2nofly(102.3125, 0));
	add(entities.collider3x2nofly(105.3125, 0));

	add(entities.crateEnclave(105.125, 8.875));
	add(entities.crateEnclaveTall(105.125, 8.875));
	add(entities.crateEnclave(102.25, 13.75));
	add(entities.crateEnclave(103.40625, 13.875));
	add(entities.ammobox1green(102.71875, 14.584));
	add(entities.ammobox1brownTall(103.125, 13.875));
	add(entities.ammobox1556whiteTall(103.125, 13.875));
	add(entities.crateEnclave(94.8125, 3.25));
	add(entities.crateEnclaveTall(94.8125, 3.25));
	add(entities.ammobox1green(88.34375, 3.25));
	add(entities.ammobox1556yellow(88.34375, 3.25));
	add(entities.crateEnclaveTall2(88.34375, 3.25));

	add(entities.crate1A(83.75, 3.875));
	add(entities.crate1B(82.6875, 4.25));
	add(entities.crate1BTall3(83.1875, 4.25));
	add(entities.collider3x1nofly(81.625, 3.5));
	add(entities.crate1A(106.4375, 9.5));
	add(entities.crate1BTall2(106.5, 9.5));
	add(entities.crate1B(100.875, 3.875));
	add(entities.crate3BSide(106.8125, 10.625));
	add(entities.crate3ASideTall(106.8125, 10.625));
	add(entities.crate3BSide(100.625, 4.875));
	add(entities.crate3ASideTall(100.625, 4.875));
	add(entities.crate3BSide(95.28125, 4.375));
	add(entities.crate3BSide(82.1875, 5.375));
	add(entities.crate3ASideTall(82.1875, 5.375));
	add(entities.crate1A(87.09375, 3.5));
	add(entities.crate3ATall2(87.125, 3.5));

	add(entities.crate2B(96.71875, 8.75));
	add(entities.crate3ATall(96.71875, 8.75));

	add(entities.skeleton1(105.3125, 14.875));
	add(entities.guardpost1(96.21875, 18.75));
	add(entities.guardpostWall1(96.21875, 18.75));
	add(entities.guardpostWall2(96.21875, 18.75));
	add(entities.guardpost2(96.21875, 16.75));
	add(entities.guardpost3(96.21875, 18.75));
	add(entities.guardpostBlock(90.25, 	2.375));
	add(entities.fencemetalleft(81.5, 2.25));
	add(entities.fencemetalcenter1(82.3125, 2.25));
	add(entities.fencemetalcenter2(84.8125, 2.25));
	add(entities.fencemetalcenter3(87.3125, 2.25));
	add(entities.fencemetalright(89.75, 2.25));

	add(entities.fencemetalleft(94.1875, 2.25));
	add(entities.fencemetalcenter2(95, 2.25));
	add(entities.fencemetalcenter2(97.5, 2.25));
	add(entities.fencemetalcenter3(100, 2.25));
	add(entities.fencemetalcenter1(102.5, 2.25));
	add(entities.fencemetalcenter2(105, 2.25));
	add(entities.fencemetalright(107.4375, 2.25));

	const fmet2 = 15.59;
	add(entities.fencemetalleft(81.5, fmet2));
	add(entities.fencemetalcenter1(82.3125, fmet2));
	add(entities.fencemetalcenter2(84.8125, fmet2));
	add(entities.fencemetalcenter3(87.3125, fmet2));
	add(entities.fencemetalright(89.75, fmet2));

	add(entities.fencemetalleft(94.1875, fmet2));
	add(entities.fencemetalcenter2(95, fmet2));
	add(entities.fencemetalcenter2(97.5, fmet2));
	add(entities.fencemetalcenter3(100, fmet2));
	add(entities.fencemetalcenter1(102.5, fmet2));
	add(entities.fencemetalcenter2(105, fmet2));
	add(entities.fencemetalright(107.4375, fmet2));

	add(entities.collider3x1nofly(92, 0));
	add(entities.collider3x1nofly(92, 1));
	add(entities.collider3x1nofly(89, 0));
	add(entities.collider3x1nofly(89, 1));

	add(entities.roadblock1(90.625, 21));
	add(entities.roadblock1(93, 25.875));
	add(entities.hedgehog(93.65625, 17.25));
	add(entities.hedgehog(90.84375, 0.75));
	add(entities.hedgehog(93.28125, 1.625));
	add(entities.hedgehog(90, 28.5));
	add(entities.hedgehog(87.75, 21.5));

	tower(84.28125, 13.5, false, add);
	add(entities.towerladder2(85.75, 12.375));
	add(entities.towerlamp(84.03125, 10.1));
	add(entities.ladderInteractible(85.53125, 11.625)).trigger = (_, client) => teleportTo(client, 84.375, 8.625);
	add(entities.ladderInteractible(84.9375, 8)).trigger = (_, client) => teleportTo(client, 87, 12.75);

	add(entities.ammobox1556yellow(83.3125, 14.25));
	add(entities.ammobox1556whiteTall(83.3125, 14.25));
	add(entities.ammobox1brownTall(83.3125, 14.25));
	add(entities.ammobox1green(83.3125, 14.25));
	add(entities.ammobox1brown(84.625, 14.125));

	const metwir1 = 81.3125;
	const metwir2 = 107.28125;
	const metwir3 = 3.2;
	add(entities.fencemetalstick(metwir1, 6.67));
	add(entities.fencemetalstick(metwir1, 11.125));
	add(entities.fencemetalwire(metwir1, 6.84 + metwir3));
	add(entities.fencemetalwire(metwir1, 2.375 + metwir3));
	add(entities.fencemetalwire(metwir1, 11.25 + metwir3));

	add(entities.fencemetalstick(metwir2, 6.67));
	add(entities.fencemetalstick(metwir2, 11.125));
	add(entities.fencemetalwire(metwir2, 6.84 + metwir3));
	add(entities.fencemetalwire(metwir2, 2.375 + metwir3));
	add(entities.fencemetalwire(metwir2, 11.25 + metwir3));

	addWire(76.75, 0, 7, false);
	addWire(76.75, 21, 1, true, true);
	addWire(82.75, 21, 2, true);


	//rad junkyard

	add(entities.fencemetalleft(11.65625, 148.625));
	add(entities.fencemetalcenter2(12.46875, 148.625));
	add(entities.fencemetalcenterhole(14.96875, 148.625));
	add(entities.fencemetalcenter1(17.46875, 148.625));
	add(entities.fencemetalright(19.90625, 148.625));
	add(entities.guardpostBlock(7.15625, 148.8));

	add(entities.fencemetalcenteroffmap(1.34375, 148.625));
	add(entities.fencemetalcenter3(1.5, 148.625));
	add(entities.fencemetalcenter2(4, 148.625));
	add(entities.fencemetalright(6.4375, 148.625));

	add(entities.fencemetalwire(19.75, 151.875));
	add(entities.fencemetalstick(19.75, 153));
	add(entities.fencemetalwire(19.75, 156.125));
	add(entities.fencemetalstick(19.75, 157.25));
	add(entities.fencemetalstickoffmap(19.75, 160));
	add(entities.fencemetalwireoffmap(19.75, 160));
	add(entities.fencemetalwireoffmap2(19.75, 160));

	add(entities.katushka(3.5, 151.25));

	add(entities.barrel(2.125, 156.5));
	addRadiationParticles(2.125 - 0.5, 156.5 - 0.46);
	add(entities.barrel(2.9375, 156.625));
	addRadiationParticles(2.9375 - 0.5, 156.625 - 0.46);
	add(entities.barrel2redleak1(2.375, 157.25));
	addRadiationParticles(2.375 - 0.5, 157.25 - 0.46);
	add(entities.barrel(6.40625, 153.15));
	addRadiationParticles(6.40625 - 0.5, 153.15 - 0.46);
	add(entities.barrel(11.9375, 155.75));
	addRadiationParticles(11.9375 - 0.5, 155.75 - 0.46);
	add(entities.barrel1red(12.84375, 154.875));
	add(entities.barrel2redleak1(16.25, 156.5));
	addRadiationParticles(16.25 - 0.5, 156.5 - 0.46);
	add(entities.barrel(18.3125, 155));
	addRadiationParticles(18.3125 - 0.5, 155 - 0.46);
	add(entities.barrel(18.6875, 159));
	addRadiationParticles(18.6875 - 0.5, 159 - 0.46);
	add(entities.barrel1yellow(19.1875, 150));
	add(entities.barrelburied1(4.75, 155.5));
	addRadiationParticles(4.75 - 0.5, 155.5 - 0.46);
	add(entities.barrelburied1(7.46875, 157.5));
	addRadiationParticles(7.46875 - 0.5, 157.5 - 0.46);
	add(entities.barrelburied1(12.15625, 153.625));
	addRadiationParticles(12.15625 - 0.5, 153.625 - 0.46);
	add(entities.barrelburied1(0.53125, 153.792));
	addRadiationParticles(0.53125 - 0.5, 153.792 - 0.46);
	add(entities.barrel1red(5.75, 158.75));
	add(entities.barrel1blue(5.125, 149.25));
	add(entities.barrel1khaki(1, 150.25));
	add(entities.barrel1yellow(0.6875, 158.25));

	add(entities.barrelTall(2.40625, 156.625));
	addRadiationParticles(2.40625 - 0.5, 156.625 - 0.46);
	add(entities.barrel(9.5, 159.25));
	addRadiationParticles(9.5 - 0.5, 159.25 - 0.46);
	add(entities.barrel1redTall(9.71875, 159.25));
	add(entities.barrel1khaki(10.3125, 159));
	add(entities.barrelTall(16.4375, 156.541666666667));
	addRadiationParticles(16.4375 - 0.5, 156.541666666667 - 0.46);
	add(entities.barrelburied2(15.84375, 152.25));
	addRadiationParticles(15.84375 - 0.5, 152.25 - 0.46);
	add(entities.barrelburied2red(18, 157.375));
	add(entities.barrelburied2red(6.65625, 156.041666666667));
	add(entities.barrelburied2blue(13.75, 156));

	add(entities.barrel1yellow(12.875, 149.5));
	add(entities.barrel(13.625, 149.875));
	//addRadiationParticles(13.625 - 0.5, 49.875 - 0.46);
	add(entities.barrel(13.8125, 149));
	addRadiationParticles(13.8125 - 0.5, 149 - 0.46);
	add(entities.barrel(14.65625, 149.25));
	addRadiationParticles(14.65625 - 0.5, 149.25 - 0.46);
	add(entities.barrelTall(13.25, 149.875));
	add(entities.barrel1redTall(14.03125, 149.25));

	add(entities.barrelburied2(18.5625, 150));
	addRadiationParticles(18.5625 - 0.5, 150 - 0.46);

	add(entities.barrelLightLeak1(15.9375, 156.417));
	addRadiationParticles(15.9375 - 0.5, 156.417 - 0.46);
	add(entities.barrelLightLeak1(2.15625, 157.17));
	addRadiationParticles(2.15625 - 0.5, 157.17 - 0.46);

	add(entities.skull4(15.8125, 152.791666666667));
	add(entities.deadPony2(8.9375, 157.75));

	//cruxi
	//add(entities.cruxi2(93.625, 95.5));
	//add(entities.deadPony2(57, 26));
	add(entities.deadPony2(123.09375, 125));
	add(entities.deadPony2(159.03125, 141.75));
	add(entities.deadPony2(159.4375, 142.041666666667));
	add(entities.deadPony2(158.53125, 143.041666666667));
	add(entities.deadPony2(26.65625, 141.45));
	add(entities.deadPony2(112, 13.8));


	//add(entities.mistletoe(43, 48));
	//add(entities.mistletoe(78, 85.70));
	add(entities.fence3(46, 53));
	add(entities.fence3(65, 71));
	add(entities.fence3(64, 76));
	add(entities.fence3(55, 76));
	add(entities.fence2(92, 96));
	add(entities.fence2(85, 97));
	add(entities.fence1(48, 75));

	// pine trees
	//add(entities.pine1(48, 65));
	//add(entities.pine2(51, 65));

	addEntities(entities.pine3(52, 63, 0));
	addEntities(entities.pine4(53, 67, 0));
	addEntities(entities.pine5(43, 62, 0));
	addEntities(entities.pine(48, 63, 0));

	addEntities(entities.pine3(113, 104, 0));

	addEntities(entities.pine(93, 53, 0));
	addEntities(entities.pine(97, 57, 0));
	addEntities(entities.pine(94, 62, 0));
	addEntities(entities.pine(64, 91, 0));
	addEntities(entities.pine(59, 95, 0));
	addEntities(entities.pine(63, 98, 0));

	addEntities(entities.tree7(61.70, 70, 0));
	addEntities(entities.tree4(47, 74, 1));
	addEntities(entities.tree4(69, 53, 2));
	addEntities(entities.tree4(88, 57.70, 0));
	addEntities(entities.tree4(83, 64, 1));
	addEntities(entities.tree4(76, 82, 2));
	addEntities(entities.tree7(90, 82.70, 1));
	addEntities(entities.tree4(95, 80, 2));
	addEntities(entities.tree4(97, 88, 0));
	addEntities(entities.tree4(83, 96, 0));
	addEntities(entities.tree4(84, 91, 1));
	addEntities(entities.tree5(86, 46.25, 0));
	addEntities(entities.tree5(84, 55, 1));
	addEntities(entities.tree5(63, 71.60, 1));
	addEntities(entities.tree5(45, 76, 0));
	addEntities(entities.tree5(82, 80, 0));
	addEntities(entities.tree5(89, 81, 2));
	addEntities(entities.tree5(98, 85, 2));
	addEntities(entities.tree5(90, 95, 0));
	addEntities(entities.tree5(78, 90, 0));

	addEntities(entities.tree7(88.1875, 33, 0));
	addEntities(entities.tree5(90.5, 37.125, 0));

	addEntities(entities.tree4(71, 47, 0));
	addEntities(entities.tree5(70, 46, 1));
	add(entities.trees2[2](68, 48));

	// trees - bottom right
	addTree(85, 82, 0 + 8, isHalloween);
	addTree(81, 92, 3, isHalloween, isHalloween);
	addTree(93, 92, 0 + 8, isHalloween);
	addTree(97, 82, 1 + 4, false, isHalloween);

	// tree stumps - right
	add(entities.treeStump2(91.5, 68.5));


	// trees - 80x80
	addTree(107.28, 114.20, 2, isHalloween);
	addTree(81.81, 112.12, 0 + 8, isHalloween);
	// top right
	addTree(149.38, 78.33, 1 + 4, isHalloween);

	addEntities(entities.pine4(141.25, 48.25, 0));
	addEntities(entities.pine(138.31, 52.33, 0));
	addEntities(entities.pine(148.25, 49, 0));
	addEntities(entities.pine(155.06, 46.17, 0));
	addEntities(entities.pine(157.38, 49.17, 0));
	addEntities(entities.pine(150.56, 60.42, 0));
	addEntities(entities.tree5(147.88, 80.42, 2));
	addEntities(entities.tree5(154.31, 93.33, 0));
	addEntities(entities.pine5(155.72, 52.13, 0));
	addEntities(entities.pine5(139.66, 54, 0));
	addEntities(entities.pine4(149.72, 51.04, 0));
	addEntities(entities.pine4(142.09, 57.75, 0));
	addEntities(entities.pine4(153.34, 48.21, 0));
	addEntities(entities.pine3(147.63, 53.96, 0));
	addEntities(entities.pine3(143.47, 44.25, 0));
	addEntities(entities.pine3(139, 57, 0));
	add(entities.treeStump1(125.5, 48.25));
	add(entities.treeStump2(132, 52));
	add(entities.treeStump1(133.5, 46));
	//add(entities.lanternOn(136.09, 67.29));
	add(entities.rock4(151.16, 63.21));
	add(entities.rock3(148.66, 79.38));
	add(entities.treeStump1(154.72, 54.83));
	add(entities.treeStump2(152.22, 63.29));
	add(entities.treeStump1(149.84, 67.58));
	add(entities.treeStump2(152.81, 70.54));
	add(entities.treeStump1(154.06, 64.63));
	add(entities.treeStump2(156, 67.38));
	add(entities.treeStump1(156.56, 61.29));
	add(entities.treeStump2(155.44, 60.38));
	add(entities.treeStump1(157.41, 56.67));

	// forest
	addTree(130.94, 122.33, 2 + 4, isHalloween);
	addTree(134.94, 137.42, 2, isHalloween, isHalloween);
	addTree(111.46875, 128.292, 0 + 4, isHalloween);
	addTree(147.19, 113.58, 2, isHalloween);
	addTree(132.31, 148.75, 0, isHalloween);
	addEntities(entities.tree5(125.81, 109, 0));
	addEntities(entities.tree5(119.31, 122.75, 1));
	addEntities(entities.tree5(141.88, 114.58, 2));
	addEntities(entities.tree5(118.69, 138, 2));
	addEntities(entities.tree5(133.56, 121.67, 0));
	addEntities(entities.tree7(130, 97.17, 0));
	addEntities(entities.tree4(116, 116.08, 1));
	addEntities(entities.tree4(133.44, 108, 2));
	addEntities(entities.tree4(107.78125, 130.5, 0));
	addEntities(entities.tree7(149.40, 129.33, 2));
	addEntities(entities.tree4(141.81, 85.67, 0));
	addEntities(entities.tree4(158.19, 108.67, 1));
	add(entities.tree3(123, 122));
	add(entities.tree3(139.63, 116.25));
	add(entities.tree3(112.75, 130.83));
	add(entities.tree3(156.59375, 92.709));
	add(entities.rock2(133.81, 137.54));
	add(entities.rock4(122.97, 139.54));
	add(entities.rock3(130.22, 121.79));
	add(entities.rock1(125.1875, 109.54));
	add(entities.rock5(151, 129.83));
	add(entities.treeStump2(139.31, 132.38));
	add(entities.treeStump1(117.78, 125.63));
	add(entities.treeStump2(125.66, 111));
	add(entities.treeStump1(123.06, 113.79));
	add(entities.treeStump2(124.13, 117.71));
	add(entities.treeStump1(129.25, 99.88));
	add(entities.lanternOn(52.97, 134.75));
	add(entities.lanternOn(49.19, 138.25));
	add(entities.lanternOn(49.25, 142.08));
	add(entities.lanternOn(54.97, 142.96));
	add(entities.lanternOn(45.53, 146.04));
	//add(entities.flare1(128.8125, 140.84));

	// graveyard
	const gv1 = 2.09375;
	const gv2 = 1.75;
	add(entities.columnColumn1(141.5, 98.125));
	add(entities.columnColumn3(141.5 + gv1, 98.125));
	add(entities.columnColumn2(141.5 + gv1 * 2, 98.125));
	add(entities.columnColumn1(141.5 + gv1 * 3, 98.125));
	add(entities.columnColumn3(141.5 + gv1 * 4, 98.125));
	add(entities.columnColumn2(141.5 + gv1 * 5, 98.125));
	add(entities.columnH1(142, 98.125));
	add(entities.columnH1(142 + gv1, 98.125));
	add(entities.columnH1(142 + gv1 * 2, 98.125));
	add(entities.columnH2(142 + gv1 * 3, 98.125));
	add(entities.columnH1(142 + gv1 * 4, 98.125));

	add(entities.columnColumn1(141.5, 108.625));
	add(entities.columnColumn3(141.5 + gv1, 108.625));
	add(entities.columnColumn2(141.5 + gv1 * 2, 108.625));
	add(entities.columnColumn3(141.5 + gv1 * 3, 108.625));
	add(entities.columnColumn2(141.5 + gv1 * 4, 108.625));
	add(entities.columnColumn3(141.5 + gv1 * 5, 108.625));
	add(entities.columnH2(142, 108.625));
	add(entities.columnH1(142 + gv1, 108.625));
	add(entities.columnH2(142 + gv1 * 2, 108.625));
	add(entities.columnH2(142 + gv1 * 3, 108.625));
	add(entities.columnH1(142 + gv1 * 4, 108.625));

	add(entities.columnHbase(141.5, 99.875));
	add(entities.columnHbase(141.5, 100.75 + 0.875));
	add(entities.columnHbase(141.5, 106.875));
	add(entities.columnHbase(141.5, 107.75 + 0.875));

	add(entities.columnHbase(151.96875, 99.875));
	add(entities.columnHbase(151.96875, 100.75 + 0.875));
	add(entities.columnHbase(151.96875, 102.5 + 0.875));
	add(entities.columnHbase(151.96875, 104.25 + 0.875));
	add(entities.columnHbase(151.96875, 106.875));
	add(entities.columnHbase(151.96875, 107.75 + 0.875));

	add(entities.columnColumn1(141.5, 99.875));
	add(entities.columnColumn3(141.5, 99.875 + gv2));
	add(entities.columnColumn3(141.5, 99.875 + gv2 * 3));
	add(entities.columnColumn1(141.5, 105.125));
	add(entities.columnColumn3(141.5, 106.875));

	add(entities.columnColumn3(141.5 + gv1 * 5, 99.875));
	add(entities.columnColumn1(141.5 + gv1 * 5, 99.875 + gv2));
	add(entities.columnColumn3(141.5 + gv1 * 5, 99.875 + gv2 * 2));
	add(entities.columnColumn1(141.5 + gv1 * 5, 99.875 + gv2 * 3));
	add(entities.columnColumn3(141.5 + gv1 * 5, 99.875 + gv2 * 4));

	add(entities.cage2new(151.34375, 105.25));
	add(entities.cage2newtop(151.34375, 106.167));
	add(entities.cage2newtop(149.81250, 107.84));
	add(entities.cage2newtop(142.75, 99.75));
	add(entities.cage2new(149.8125, 106.917));
	add(entities.cage2new(142.75, 98.84));
	add(entities.cage1(151.03125, 106.75));
	add(entities.cage1(143.9375, 98.292));
	add(entities.cage1top(151.03125, 107.417));
	add(entities.cage1top(143.9375, 98.917));
	add(entities.skull1(151.34375, 105.792));
	add(entities.skull1left(144.78125, 100.75));
	add(entities.skull2(143.71875, 98.708));
	add(entities.deadPony2(145.375, 105.875));
	add(entities.deadPony2(145.75, 99.25));
	add(entities.cruxi1(147, 98.75));


	// forest path
	//add(entities.boxLanterns(124.53, 112.67)).interact = giveLantern;


	addWoodenFence(132, 108, 6, false);
	addWoodenFence(125, 121, 3, false);

	addWoodenFence(118, 100, 6);
	addWoodenFence(117, 105, 3);

	add(entities.lanternOn(123.59, 112.67));
	add(entities.lanternOn(124.03, 116.42));
	//add(entities.lanternOn(94.41, 132.92));
	//add(entities.lanternOn(95.53, 136.17));
	//add(entities.lanternOn(91.31, 133.71));
	//add(entities.lanternOn(90.56, 136.58));
	//add(entities.lanternOn(93.34, 138.17));

	// bottom left
	addEntities(entities.pine(52.69, 130.42, 0));
	addEntities(entities.pine(49.81, 133.709, 0));
	addEntities(entities.pine(46.75, 141.167, 0));
	addEntities(entities.pine(57.56, 143.92, 0));
	addEntities(entities.pine(52.38, 150.42, 0));
	addEntities(entities.pine(41, 144.83, 0));
	addEntities(entities.pine(44.06, 151.17, 0));
	addEntities(entities.pine(103.19, 131, 0));
	addEntities(entities.pine(97.88, 133.33, 0));
	addEntities(entities.pine5(45.31, 143.75, 0));
	addEntities(entities.pine5(53.94, 153, 0));
	addEntities(entities.pine5(41.56, 130.83, 0));
	addTree(58.63, 132.58, 1);
	addEntities(entities.pine5(60.06, 147.17, 0));
	addEntities(entities.pine5(43.69, 133.25, 0));
	addEntities(entities.pine4(55.63, 133.92, 0));
	addEntities(entities.pine4(50.31, 152.83, 0));
	addEntities(entities.pine4(62.31, 143.92, 0));
	addEntities(entities.pine4(98.03125, 138, 0));
	addEntities(entities.pine4(64.19, 149, 0));
	addEntities(entities.pine3(57, 127.75, 0));
	addEntities(entities.pine3(62.31, 151.17, 0));
	addEntities(entities.pine3(51, 155.58, 0));
	addEntities(entities.pine3(90.06, 130.33, 0));

	addEntities(entities.tree7(67.25, 148, 0));
	addEntities(entities.tree5(66.1875, 155.5, 0));


	// bottom right
	addWoodenFence(118, 140, 4);
	addWoodenFence(121, 145, 4);
	addWoodenFence(134, 144, 6);
	addWoodenFence(143, 144.5, 2);

	// pumpkin field
	addEntities(entities.pine5(93.31, 128.58, 0));
	addEntities(entities.pine5(100.90625, 135.292, 0));

	//addWoodenFence(76, 125, 13); // top
	//addWoodenFence(76, 125, 2, false, true); // left 1
	//addWoodenFence(76, 129, 7, false, false); // left 2
	//addWoodenFence(88, 120, 10, false, true); // right 1
	//addWoodenFence(88, 130, 1, true, true, true); // right 2
	//addWoodenFence(89, 130, 7, false, false, true); // right 3
	//addWoodenFence(76, 136, 6); // bottom 1
	//addWoodenFence(82, 136, 1, false, true, true); // bottom 2
	//addWoodenFence(82, 137, 7); // bottom 3

	//addWoodenFence(82, 147, 6); // top
	//addWoodenFence(75, 147, 4); // top
	//addWoodenFence(88, 147, 10, false, true); // right
	//addWoodenFence(75, 157, 13, true, false, true); // bottom
	//addWoodenFence(75, 147, 10, false, true, true); // left

	//if (true) {
	//	add(entities.pumpkin(80.56, 134));
	//	add(entities.pumpkin(84.56, 132));
	//	add(entities.pumpkin(84.19, 133.83));
	//		add(entities.pumpkin(84.75, 135.83));
	//		add(entities.pumpkin(87.13, 132));
	//		add(entities.pumpkin(86.56, 134));
	//		add(entities.pumpkin(87.70, 134));
	//		add(entities.pumpkin(88.31, 135.67));
	//
	//	}

	add(entities.treeStump1(92.56, 131.42));

	// rock circle 2
	add(entities.rock1(111.63, 152.33));
	add(entities.rock2(107.63, 147.92));
	add(entities.rock3(105.31, 152.33));
	add(entities.rock4(108, 156.33));
	add(entities.rock5(115.44, 155.67));
	add(entities.rock4(115.38, 149.67));
	add(entities.rock2(113.69, 147.33));
	//add(entities.rock2(105.63, 150));
	add(entities.rock4(112.88, 157.25));
	add(entities.rock1(117.38, 152.83));
	addEntities(entities.pine3(106.38, 148.58, 0));
	addEntities(entities.pine4(115.94, 148.25, 0));
	addEntities(entities.pine4(114.13, 157.92, 0));
	addEntities(entities.pine5(104.25, 151, 0));

	addEntities(entities.tree5(112.96, 107.33, 1));
	addEntities(entities.tree5(100.84, 92.20, 2));
	addEntities(entities.tree5(105.0625, 78, 0));
	addEntities(entities.tree5(97.43, 64.04, 1));
	addEntities(entities.tree5(116.28, 44.75, 2));
	addEntities(entities.tree5(119.09375, 70, 0));
	addEntities(entities.tree4(89.81, 103.54, 0));
	addEntities(entities.tree4(110.78, 92.29, 1));
	addEntities(entities.tree4(117.09, 69, 2));

	addEntities(entities.pine(92.28, 104.58, 0));
	addEntities(entities.pine(116.15, 105.75, 0));
	addEntities(entities.pine(112.12, 103.45, 0));
	addEntities(entities.pine(118.93, 88.95, 0));
	addEntities(entities.pine(111.34, 77.33, 0));
	addEntities(entities.pine(114.62, 75.66, 0));
	addEntities(entities.pine4(100.46875, 105.25, 0));
	addEntities(entities.pine3(58.78, 110.04, 0));

	add(entities.fence3(86.43, 100.58));

	add(entities.treeStump1(105.31, 89.12));
	add(entities.treeStump2(108.25, 88.16));
	add(entities.treeStump1(113.37, 91.54));
	add(entities.treeStump2(114.12, 95.45));
	add(entities.treeStump1(108.84375, 105.292));
	add(entities.treeStump2(107.46, 100.62));
	add(entities.treeStump1(99.34, 101.04));
	add(entities.treeStump2(101.12, 95.12));
	add(entities.treeStump1(102.43, 91.79));
	add(entities.treeStump2(117.03, 48.66));

	add(entities.rock4(104.81, 88.83));
	add(entities.rock5(114.53, 95.25));
	add(entities.rock3(103.96, 106.25));
	add(entities.rock3(77.75, 125));
	add(entities.rock2(78.5, 126.5));
	add(entities.rock3(118.06, 49.20));
	add(entities.rock2(104.56, 47.65));

	add(entities.box(105.90, 88.81));
	add(entities.lanternOn(125, 88.375));
	add(entities.lanternOn(105.98, 89.17));
	add(entities.lanternOn(106.81, 100.67));
	add(entities.lanternOn(102.94, 92.25));

	add(entities.fence1(104.46875, 100.584));
	add(entities.fence2(74.81, 100.79));

	// rocks
	add(entities.rock4(46, 50));
	add(entities.rock5(48, 81));
	add(entities.rock2(45, 84));
	add(entities.rock1(44, 88));
	add(entities.rock4(46, 93));
	add(entities.rock5(50, 94));
	add(entities.rock6(55, 93));
	add(entities.rock3(56, 91));
	add(entities.rock2(56, 86));
	add(entities.rock4(55, 83));
	add(entities.rock2(52, 81));
	add(entities.rock2(70, 62.30));
	add(entities.rock3(75.34375, 66.875));
	add(entities.rock3(86, 52));
	add(entities.rock4(91, 55));
	add(entities.rock5(88.1875, 58.5));
	add(entities.rock6(52, 68));
	add(entities.rock3(52.65625, 68.75));
	add(entities.rock2(61, 71));
	add(entities.rock3(83, 91));
	add(entities.rock6(90, 83.5));
	add(entities.rock7(117.59375, 139.125));
	add(entities.rock5(116.78125, 139.375));
	add(entities.rock6(117.5625, 139.75));

	addCat(66.5, 71);

	//bottomright
	add(entities.bloodfloor2(159, 142.375));
	add(entities.bloodfloor3(152.8125, 140.417));
	add(entities.skeleton1(153.53125, 140.5));

	// lights
	add(entities.lanternOn(66.75, 62));
	add(entities.lanternOn(67.7, 62.8));
	add(entities.lanternOn(69.5, 62.2));

	add(entities.treeStump1(70, 62.5));

	add(entities.ammobox1greenTall(50.5, 133.5));
	add(entities.ammobox1green(50.5, 133.5));
	add(entities.ammobox1brown(50.9375, 134.125));
	add(entities.ammobox1556yellow(50.5, 133.5));
	add(entities.ammobox1556yellowTall(50.5, 133.5));

	if (BETA) {
		const objects = [
			entities.fence1, entities.box, entities.boxLanterns, entities.gift3, entities.pumpkin, entities.sign,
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

	house2(145.5625, 138.125, add);
	add(entities.mm2homefront(146.5625, 139.125));
	add(entities.mm2window(150.15625, 138.125));
	add(entities.mm2broke3(151.4375, 138.125));
	add(entities.mm2broke1(149.46875, 138.125));
	add(entities.triggerLadder(147.3125, 139.3)).trigger = (_, client) => goToMap(world, client, 'mischouseinterior2');
	add(entities.trashcontainer1(151.4375, 139));

	//posters
	add(entities.posterPeace(63, 31.5));
	add(entities.posterPinkie(15, 50.25));

	// center lakes
	add(entities.waterRock1(77.66, 61.67));
	add(entities.waterRock7(76.56, 65.58));
	add(entities.waterRock8(76.97, 65.79));
	add(entities.waterRock10(83.47, 67.63));

	//smol lake by tents
	add(entities.waterRock1(108.875, 79.25));
	add(entities.waterRock2(110.125, 80.25));
	add(entities.waterRock8(109.71875, 80.5));
	add(entities.waterRock3(108, 83.25));

	// sea
	add(entities.waterRock1(3.34375, 76));
	add(entities.waterRock1(8.78125, 77.125));
	add(entities.waterRock1(5.34, 95.42));
	add(entities.waterRock3(4.91, 95.71));
	add(entities.waterRock4(9.5625, 88.5));
	add(entities.waterRock10(9.96875, 88.25));
	add(entities.waterRock4(11.6875, 76.75));
	add(entities.waterRock5(7.22, 90.79));
	add(entities.waterRock6(11.40625, 77.209));
	add(entities.waterRock3(15.44, 85.79));
	add(entities.waterRock2(15.97, 86));
	add(entities.waterRock7(15.25, 86.38));
	add(entities.waterRock8(8.5, 76.75));
	add(entities.waterRock8(1.31, 101.71));
	add(entities.waterRock9(21, 77.25));
	add(entities.waterRock10(18.6875, 84.5));
	add(entities.waterRock11(19.1875, 84.25));
	add(entities.waterRock11(7, 91.25));

	// river+lake
	add(entities.waterRock1(107.75, 45.83));
	add(entities.waterRock1(105.63, 50.92));
	add(entities.waterRock1(118.56, 58.83));
	add(entities.waterRock1(127.59, 59.13));
	add(entities.waterRock1(131, 67.58));
	add(entities.waterRock1(124.25, 68.54));
	add(entities.waterRock2(117.44, 53.67));
	add(entities.waterRock2(128.41, 59.17));
	add(entities.waterRock2(105.06, 50.30));
	add(entities.waterRock3(112.69, 56.08));
	add(entities.waterRock3(105.53, 50.29));
	add(entities.waterRock3(127.88, 59.46));
	add(entities.waterRock3(134.09, 57.88));
	add(entities.waterRock4(112.97, 55.83));
	add(entities.waterRock4(124.66, 68.88));
	add(entities.waterRock5(110.47, 52.58));
	add(entities.waterRock5(118.16, 58.54));
	add(entities.waterRock5(132.63, 70.75));
	add(entities.waterRock6(108.03, 46.17));
	add(entities.waterRock6(116.94, 54.04));
	add(entities.waterRock6(129.66, 55.92));
	add(entities.waterRock7(109.91, 52.46));
	add(entities.waterRock7(120.31, 53.54));
	add(entities.waterRock7(133.09, 71.08));
	add(entities.waterRock8(132.59, 71.13));
	add(entities.waterRock8(110.22, 52.04));
	add(entities.waterRock9(109.81, 48.83));
	add(entities.waterRock10(120.41, 54.08));
	add(entities.waterRock10(131.13, 67.96));
	add(entities.waterRock11(121.75, 64.25));
	add(entities.waterRock10(121.31, 63.60));
	add(entities.waterRock1(121.13, 75.83));
	add(entities.waterRock1(125.47, 78.67));
	add(entities.waterRock1(140.31, 78.96));
	add(entities.waterRock1(146.44, 71.42));
	add(entities.waterRock1(143.47, 50.71));
	add(entities.waterRock1(142, 63.75));
	add(entities.waterRock2(139.69, 67.21));
	add(entities.waterRock2(147.75, 61.83));
	add(entities.waterRock2(125.94, 78.92));
	add(entities.waterRock2(140.81, 78.46));
	add(entities.waterRock3(140.06, 67.67));
	add(entities.waterRock3(145.31, 74.92));
	add(entities.waterRock3(137.53, 58.75));
	add(entities.waterRock3(143.84, 50.88));
	add(entities.waterRock3(121.63, 75.42));
	add(entities.waterRock3(133.47, 82));
	add(entities.waterRock4(125.94, 78.46));
	add(entities.waterRock4(148.03, 62.17));
	add(entities.waterRock4(143.91, 50.42));
	add(entities.waterRock5(137.81, 59.13));
	add(entities.waterRock5(142.47, 64.04));
	add(entities.waterRock5(146.13, 71.96));
	add(entities.waterRock5(129.16, 80.54));
	add(entities.waterRock5(146.44, 52.88));
	add(entities.waterRock6(140.38, 78.25));
	add(entities.waterRock6(133.06, 82.21));
	add(entities.waterRock6(139.31, 62.96));
	add(entities.waterRock6(138.19, 69.79));
	add(entities.waterRock6(147.38, 65.83));
	add(entities.waterRock7(129.63, 80.79));
	add(entities.waterRock7(145.56, 74.54));
	add(entities.waterRock7(146.88, 52.67));
	add(entities.waterRock8(140.09, 67.21));
	add(entities.waterRock10(133.41, 82.04));
	add(entities.waterRock11(147.66, 62.33));
	add(entities.waterRock8(145.97, 71.42));
	add(entities.waterRock8(121.56, 75.92));
	add(entities.waterRock10(122.38, 73.54));
	add(entities.waterRock8(129.53, 81.46));
	add(entities.waterRock11(136.40, 80.92));
	add(entities.waterRock8(136.88, 80.54));
	add(entities.waterRock11(144.94, 58.71));
	add(entities.waterRock8(133.75, 57.75));
	add(entities.waterRock6(126.63, 80.29));
	add(entities.waterRock1(128.59, 74.63));
	add(entities.waterRock3(129.47, 74.33));
	add(entities.waterRock6(129.16, 74.83));
	add(entities.waterRock8(128.75, 75));
	add(entities.waterRock7(140.59, 73.54));
	add(entities.waterRock10(140.94, 73.67));
	add(entities.waterRock8(140.59, 74.08));

	// pine forest lakes
	//add(entities.waterRock1(34.81, 118.79));

	// bottom lake
	add(entities.waterRock1(95.34, 148.83));
	add(entities.waterRock2(101.125, 150));
	add(entities.waterRock3(91.25, 154.125));
	add(entities.waterRock4(95.75, 151.58));
	add(entities.waterRock5(92.44, 150.67));
	add(entities.waterRock6(92.72, 150.92));
	add(entities.waterRock8(92.75, 150));
	add(entities.waterRock9(106.15625, 136.75));
	add(entities.waterRock10(105.90625, 136.25));
	add(entities.waterRock4(95.03, 148.99));

	// forest puddle
	add(entities.waterRock5(149.0625, 122));
	add(entities.waterRock4(148.625, 122.375));


	add(entities.benchFront6(11.094, 89.833));
	add(entities.benchSeatH3(11.094, 89.833));
	add(entities.benchFront4(18.969, 88.750));
	add(entities.benchSeatH2(18.969, 88.750));
	add(entities.benchFront7(27.938, 104.167));
	add(entities.benchSeatH2(27.938, 104.167));
	add(entities.benchFront1(25.281, 70.250));
	add(entities.benchFront2(22.531, 70.250));
	add(entities.benchSeatH1(22.531, 70.250));
	add(entities.benchSeatH2(25.281, 70.250));
	add(entities.benchFront7(154.969, 140.583));
	add(entities.benchSeatH5(154.969, 140.583));
	add(entities.benchFront5(136.969, 149.583));
	add(entities.benchSeatH3(136.969, 149.583));
	add(entities.benchSeatH4(136.938, 154.667));
	add(entities.benchBack3(136.938, 155.667));
	add(entities.benchFront3(117.219, 62.208));
	add(entities.benchSeatH2(117.219, 62.208));
	add(entities.benchBack4(117.219, 66.000));
	add(entities.benchSeatH3(117.219, 65.000));
	add(entities.benchFront6(123.781, 53.000));
	add(entities.benchFront7(127.063, 53.000));
	add(entities.benchSeatH4(123.781, 53.000));
	add(entities.benchSeatH5(127.063, 53.000));
	add(entities.benchSideLeft2(26.906, 120.000));
	add(entities.benchSeatV6(27.53125, 117.208));
	add(entities.benchBars(27.156, 117.70833333333333));
	add(entities.benchSeatV4(140.656, 151.250));
	add(entities.benchSeatV6(133.344, 151.250));
	add(entities.benchBars(132.9375, 151.79166666666666));
	add(entities.benchBars(141.03125, 151.79166666666666));
	add(entities.benchSideRight2(141.28125, 154.042));
	add(entities.benchSideLeft1(132.688, 154.042));
	add(entities.benchSeatH3(58.000, 116.208));
	add(entities.benchFront5(141.344, 139.042));
	add(entities.benchSeatH3(141.344, 139.042));
	add(entities.benchFront7(87.000, 114.500));
	add(entities.benchFront3(92.000, 114.500));
	add(entities.benchFront2(101.000, 114.500));
	add(entities.benchSeatH5(87.000, 114.500));
	add(entities.benchSeatH2(92.000, 114.500));
	add(entities.benchSeatH3(101.000, 114.500));
	add(entities.benchBack6(101.000, 126.542));
	add(entities.benchBack3(87.000, 126.542));
	add(entities.benchBack2(92.000, 126.542));
	add(entities.benchSeatH3(87.000, 125.542));
	add(entities.benchSeatH4(92.000, 125.542));
	add(entities.benchSeatH4(101.000, 125.542));
	add(entities.benchSeatV3(105.844, 119.042));
	add(entities.benchBars(106.250, 119.583));
	add(entities.benchSideRight2(106.500, 121.833));
	add(entities.benchSideLeft2(81.344, 121.833));
	add(entities.benchSeatV4(82.000, 119.000));
	add(entities.benchBars(81.594, 119.583));
	add(entities.benchSideLeft1(89.59375, 151.792));
	add(entities.benchSeatV2(90.281, 149.000));
	add(entities.benchBars(89.84375, 149.542));


	add(entities.lanternOn(117.09, 64.08));
	add(entities.lanternOn(20.34, 89.04));

	//dock
	const jjd = 2.59375;
	const jdj = 12;
	add(entities.buildingDockPlank1(8 - jjd, 68));
	add(entities.buildingDockPlank1(8.28125 - jjd, 68));
	add(entities.buildingDockPlank2(8.5625 - jjd, 68));
	add(entities.buildingDockPlank4(8.84375 - jjd, 68));
	add(entities.buildingDockPlank1(9.125 - jjd, 68));
	add(entities.buildingDockPlank3(9.40625 - jjd, 68));
	add(entities.buildingDockPlank2(9.6875 - jjd, 68));
	add(entities.buildingDockPlank4(9.96875 - jjd, 68));
	add(entities.buildingDockPlank3(10.25 - jjd, 68));
	add(entities.buildingDockPlank1(10.53125 - jjd, 68));
	add(entities.buildingDockPlank1(10.8125 - jjd, 68));
	add(entities.buildingDockPlank3(11.09375 - jjd, 68));
	add(entities.buildingDockPlank2(11.375 - jjd, 68));
	add(entities.buildingDockPlank4(11.65625 - jjd, 68));
	add(entities.buildingDockPlank3(11.9375 - jjd, 68));
	add(entities.buildingDockPlank2(12.21875 - jjd, 68));
	add(entities.buildingDockPlank1(12.5 - jjd, 68));
	add(entities.buildingDockPlank2(12.78125 - jjd, 68));
	add(entities.buildingDockPlank4(13.0625 - jjd, 68));
	add(entities.buildingDock(10.4375 - jjd, 68));
	add(entities.buildingDockNaves(10.4375 - jjd, 69));
	const buildingDockSign1 = add(entities.buildingDockSign(13.1875 - jjd, 68));
	setEntityName(buildingDockSign1, 'Boat rentals ');
	add(entities.boards1B(9.78125 - jjd, 68));

	add(entities.collider3x1nofly(7.5 - jjd, 53 + jdj));
	add(entities.collider3x1nofly(10.5 - jjd, 53 + jdj));
	add(entities.collider3x3nofly(7.5 - jjd, 53.25 + jdj));
	add(entities.collider3x3nofly(10 - jjd, 53.25 + jdj));
	add(entities.collider3x1nofly(10.5 - jjd, 55.25 + jdj));
	add(entities.collider1x3nofly(7.5 - jjd, 53 + jdj));
	add(entities.collider1x3nofly(13 - jjd, 53 + jdj));
	add(entities.collider1x1nofly(13 - jjd, 55.25 + jdj));

	add(entities.hotdogStand1(11.53125, 54.375));
	add(entities.hotdogStand2(11.53125, 54.375));

	//park

	add(entities.hotdogStand1(99.4375, 95.25));
	add(entities.hotdogStand2(99.4375, 95.25));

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
	lamppostLeft(105.75, 117.75);
	lamppostLeft(105.75, 123);
	lamppostRight(81.75, 117.75);
	lamppostRight(81.75, 123);


	add(entities.largeLeafedBush1(84.84375, 115.459));
	add(entities.largeLeafedBush2(104.875, 117));
	add(entities.largeLeafedBush3(81.5625, 122));
	add(entities.largeLeafedBush4(93.90625, 112.709));
	add(entities.largeLeafedBush2(93.09375, 112.959));
	add(entities.largeLeafedBush1(85.5, 129));
	add(entities.largeLeafedBush4(87.21875, 112.292));




	add(entities.statueluna(96.46875, 119.875));

	add(entities.statuelunapieces1(94, 119));
	add(entities.statuelunapieces2(98.21875, 118.375));
	add(entities.statuelunapieces3(94.46875, 118.375));
	add(entities.statuelunapieces3(94.9375, 120.375));
	add(entities.statuelunapieces3(97.875, 122));
	addCampfire(87, 119);

	add(entities.collider1x1SEnofly(94.40625, 118.0417));
	add(entities.collider1x1SWnofly(97.71875, 118.0417));
	add(entities.collider1x1NEnofly(94.34375, 121.125));
	add(entities.collider1x1NWnofly(97.78125, 121.125));
	add(entities.collider2x2nofly(95.5, 117.875));
	add(entities.collider2x2nofly(94.03125, 119.0417));
	add(entities.collider2x2nofly(97.125, 119.084));
	add(entities.collider2x2nofly(95.5, 120.25));


	//	add(entities.stoneWallPole1gray(94, 119));
	//	add(entities.stoneWallBeamH1gray(95, 119));
	//	add(entities.stoneWallBeamH1gray2(96.5625, 119));
	//	add(entities.stoneWallBeamH1gray(98, 119));
	//	add(entities.stoneWallPole1gray(99, 119));
	//	add(entities.stoneWallPole1gray(94, 122));
	//	add(entities.stoneWallBeamH1gray(95, 122));
	//	add(entities.stoneWallBeamH1gray2(96.5625, 122));
	//	add(entities.stoneWallBeamH1gray(98, 122));
	//	add(entities.stoneWallPole1gray(99, 122));
	//	add(entities.stoneWallBeamV1gray(94, 119));
	//	add(entities.stoneWallBeamV1gray(99, 119));
	//	add(entities.stoneWallBeamV1gray(94, 120.5));
	//	add(entities.stoneWallBeamV1gray(99, 120.5));

	addEntities(entities.pine(89.90625, 126.084, 0));
	addEntities(entities.tree5(97.125, 126.542, 0));
	addEntities(entities.pine4(107.625, 122.125, 0));
	addEntities(entities.pine3(105.75, 124.75, 0));
	addEntities(entities.pine(108.84375, 119.125, 0));

	addEntities(entities.tree5(84.53125, 115.125, 1));
	add(entities.treeStump1(101.15625, 127.75));
	addTree(85, 128.375, 0);
	//addEntities(entities.pine5(106.03125, 117.67, 0));
	addEntities(entities.tree5(103.09375, 115.125, 0));
	addEntities(entities.pine(93.28125, 112.25, 0));
	addEntities(entities.pine5(90, 114.5, 0));
	add(entities.tree3(88.4375, 127.625));
	add(entities.tree3(82.3125, 116.75));
	add(entities.tree3(105.1875, 113.75));
	addEntities(entities.pine4(108.5, 126.5, 0));
	addEntities(entities.tree5(79.90625, 118.25, 0));
	addEntities(entities.tree5(99.21875, 112, 0));
	addEntities(entities.pine4(87.5, 111.5, 0));
	addEntities(entities.pine(80, 130.5, 0));
	addEntities(entities.tree7(76.875, 115.5, 0));

	//addWoodenFence(79, 109, 9, false);
	//addWoodenFence(79, 111, 31, true, true, false);
	//addWoodenFence(110, 111, 19, false, true, false);
	//addWoodenFence(79, 124, 12, false);

	addParkFence(79, 111, 14, false);
	addParkFence(79, 111, 16, true, true, true);
	addParkFence(110, 111, 19, false, false, true);
	addParkFence(98, 111, 12, true, true, true);
	addParkFence(79, 127, 3, false);
	addParkFence(79, 130, 26, true, true, false);
	addParkFence(107, 130, 3, true, false, false);
	add(entities.parkFenceEntrance1(95, 111));
	add(entities.parkfenceBeamHBroken1(105.125, 130));
	add(entities.parkfenceBeamHBroken2(106.40625, 130));
	add(entities.colliderFence(98.1875, 111));
	add(entities.colliderFence(107, 130));

	addTree(119, 112, 4);
	addTree(102.3125, 102, 3);

	//above middle map lake
	add(convertToKillable(createRadroach([
		point(70.453125, 49.9375),
		point(69, 49.3125),
		point(75, 48),
		point(74.5, 45.5),
		point(83.5, 47),
		point(88.5, 48.3125),
		point(91.75, 49.25),
		point(90.5, 53.3125),
		point(86, 57.1875),
		point(82, 55.5),
		point(77.5, 55.3125),
		point(72.5, 56.75),
		point(69, 55.25),
		point(75.25, 54),
	]), map, world, 40, entities.radroachDeath));

	//goes around huge lake on the right
	add(convertToKillable(createRadroach([
		point(111.84, 63.92),
		point(114.81, 64.79),
		point(115.94, 69.58),
		point(112.09, 75.42),
		point(101, 76),
		point(102.5, 90),
		point(106.5, 92),
		point(111.5, 89),
		point(114, 89.25),
		point(116.5, 92.25),
		point(120, 97),
		point(127.5, 99),
		point(124.5, 103.5),
		point(137, 104.5),
		point(132.38, 96.21),
		point(137.06, 96),
		point(142.28, 95.75),
		point(140.19, 89.46),
		point(145.56, 87.33),
		point(150.13, 89.83),
		point(151.75, 84.92),
		point(148.28, 82.29),
		point(150.13, 80.04),
		point(153.78, 79.17),
		point(150.44, 70.71),
		point(153.19, 67.96),
		point(152.38, 65.08),
		point(154.38, 62.63),
		point(152.44, 58.17),
		point(148.56, 57),
		point(149.56, 53.58),
		point(152.41, 51.21),
		point(151.03, 47.79),
		point(148.66, 45.25),
		point(143.31, 46.46),
		point(141.96875, 49.58),
		point(132.75, 49.75),
		point(128.63, 48.67),
		point(123.65625, 50),
		point(124.56, 44.46),
		point(122.47, 45.83),
		point(121, 42.83),
		point(117.72, 45.63),
		point(115.34, 46.13),
		point(114.97, 43.25),
		point(115.94, 40.38),
		point(114.19, 37.83),
		point(108.16, 37.75),
		point(110, 40.25),
		point(108.53, 41.88),
		point(105, 42.67),
		point(103, 45.25),
		point(94.5, 49.5),
		point(95.75, 54),
		point(104.75, 55.75),
		point(108.25, 55.67),
		point(106.88, 57.92),
		point(106.97, 62.38),
		point(111.09, 60.42),
		point(112.84, 62.63),
	]), map, world, 40, entities.radroachDeath));

	//goes near the park and around the tents
	add(convertToKillable(createRadroach([
		//point(85, 88.54),
		point(85.25, 90),
		point(85.81, 95.04),
		point(88.88, 93.58),
		point(92.66, 94.04),
		point(95.06, 92.21),
		point(98, 92.96),
		point(96, 94.92),
		point(98.13, 100.46),
		point(96.94, 102.71),
		point(96.09, 104.46),
		point(98, 106.46),
		point(100.41, 103.96),
		point(102.25, 107),
		point(103.97, 109.42),
		point(105.66, 108.04),
		point(107.19, 106.13),
		point(107.69, 102.42),
		point(108.78, 101.96),
		point(109.88, 104.42),
		point(111.125, 106),
		point(111.22, 109),
		point(114.34, 109.58),
		point(114.75, 112.63),
		point(114.28, 116),
		point(117.38, 118),
		point(117.88, 123.04),
		point(119.38, 124.38),
		point(127, 125.5),
		point(128, 121.5),
		point(128, 135),
		point(126.5, 141.5),
		point(111.5, 143.5),
		point(117, 145.83),
		point(117, 149.5),
		point(120.56, 151.42),
		point(119.28, 154.29),
		point(121.28, 154.71),
		point(123.44, 152.13),
		point(126.38, 150.25),
		point(131.81, 157.13),
		point(139.19, 156.83),
		point(144.88, 153.63),
		point(147, 150.38),
		point(145.63, 149.13),
		point(150.34, 148),
		point(150.78, 151.04),
		point(149.28, 154.17),
		point(145, 151.04),
		point(142, 147),
		point(130.5, 145.5),
		point(127.234375, 132.8125),
		point(128, 120),
		point(125.6875, 113),
		point(133, 117),
		point(140, 113),
		point(145.09, 113.92),
		point(142.81, 110.83),
		point(140.09, 109.42),
		point(135.94, 105.75),
		point(138.91, 98.96),
		point(141.97, 94.92),
		point(143.66, 92),
		point(141, 91.29),
		point(144.03, 89.58),
		point(141.38, 87.79),
		point(138.75, 90.54),
		point(129.5, 86.5),
		point(128.25, 83.5),
		point(122.5, 82.5),
		point(120.25, 82.5),
		point(119.22, 87.17),
		point(103, 85.25),
		point(102, 79),
		point(98.09, 78.04),
		point(99.97, 75.92),
		point(95.53, 76.25),
		point(94.31, 78),
		point(91, 75.92),
		point(86.34, 77.46),
		point(87.31, 80.75),
		point(86.19, 83.83),
		point(89.47, 84.04),
		point(86.28, 86.33),
	]), map, world, 40, entities.radroachDeath));

	//goes around island above raidcamp
	add(convertToKillable(createRadroach([
		point(44.47, 115.46),
		point(50.94, 116.83),
		point(61.63, 116.79),
		point(61.63, 109.46),
		point(56.78, 107.33),
		point(54.72, 109.75),
		point(53.94, 104.42),
		point(51.97, 105.04),
		point(53.09, 101),
		point(51.34, 96.96),
		point(49.16, 96.54),
		point(43.22, 97.79),
		point(43.47, 99.42),
		point(40, 99.17),
		point(41, 96.54),
		point(38.16, 98.25),
		point(33.91, 98.88),
		point(30.03, 101.04),
		point(29.25, 102.17),
		point(26.34, 102.71),
		point(24.63, 102.96),
		point(23.81, 106.83),
		point(21, 108.38),
		point(22.63, 110.17),
		point(20.72, 111.79),
		point(23.06, 113.33),
		point(24.44, 117.58),
		point(25.19, 120.79),
		point(28.19, 121.92),
		point(26.88, 123.79),
		point(32.19, 126.29),
		point(31.97, 128.25),
		point(34.28, 130.54),
		point(35.91, 130),
		point(38.59, 129.88),
		point(39.72, 135.96),
		point(46.91, 134.17),
		point(42.25, 128),
		point(45.91, 129.33),
		point(46.59, 132.08),
		point(48.53, 129.29),
		point(52.03, 126),
		point(59.94, 122.71),
		point(60.5, 116.71),
		point(53, 116.83),
		point(48.72, 120.54),
	]), map, world, 40, entities.radroachDeath));

	//goes around raidcamp
	add(convertToKillable(createRadroach([
		point(65.28, 127.13),
		point(62.63, 129.54),
		point(67.25, 130.13),
		point(64.53, 130.38),
		point(62.81, 133.17),
		point(67.31, 133.25),
		point(64.97, 136.25),
		point(67.03, 139.29),
		point(64.94, 141.13),
		point(64.66, 143.71),
		point(66.75, 144.08),
		point(67.56, 141.71),
		point(69, 142.04),
		point(70, 150),
		point(63, 154),
		point(58.94, 153),
		point(57.66, 151.92),
		point(55.47, 149.42),
		point(55.91, 147.79),
		point(53.06, 147.25),
		point(50.38, 144.21),
		point(47, 145.54),
		point(44.06, 145.33),
		point(42.84, 143.79),
		point(43.78, 142),
		point(42.38, 140.29),
		point(44.84, 138.46),
		point(45.84, 133.29),
		point(48.72, 132.13),
		point(50.16, 128.92),
		point(52.63, 129.42),
		point(54.78, 127.42),
		point(56.31, 129),
		point(56.22, 130.42),
		point(59.56, 130.38),
	]), map, world, 40, entities.radroachDeath));


	//goes to the right of the raidcamp
	add(convertToKillable(createRadroach([
		point(62.75, 128.29),
		point(66.16, 128.46),
		point(67.94, 129.42),
		point(67.47, 133.38),
		point(63.84, 132.25),
		point(65, 130.67),
		point(67.78, 136),
		point(66.28, 139.96),
		point(64.69, 141.96),
		point(65.88, 146.08),
		point(68.63, 143.75),
		point(84, 139),
		point(94, 136),
		point(93, 145.5),
		point(80.5, 147),
		point(67.41, 134.38),
	]), map, world, 40, entities.radroachDeath));

	//goes to the right around raidcamp too
	add(convertToKillable(createRadroach([
		point(66.56, 130.17),
		point(67.41, 128.33),
		point(66.25, 127.21),
		point(64.41, 128),
		point(62.97, 128.46),
		point(61, 130.92),
		point(62.16, 133),
		point(64.66, 133.42),
		point(67.34, 134.13),
		point(68.25, 134.83),
		point(64.47, 137),
		point(65.09, 139.58),
		point(64.59, 142.83),
		point(66.56, 144.63),
		point(67.75, 141.71),
		point(69.63, 142.79),
		point(68.34, 144.83),
		point(63.63, 146),
		point(62.03, 148.67),
		point(58.63, 149.83),
		point(58.78, 152.63),
		point(60.06, 150.38),
		point(62.19, 146.71),
		point(65.66, 146.75),
		point(69.34, 144.58),
		point(71.59, 143.54),
		point(72.19, 141.54),
		point(68.09, 141.21),
		point(66.75, 138.88),
		point(67.09, 135.96),
		point(63.63, 133.46),
	]), map, world, 40, entities.radroachDeath));

	//goes on the left side of the map, above the rad wastes
	add(convertToKillable(createRadroach([
		point(9.09, 102.54),
		point(6.84, 104),
		point(8.75, 105),
		point(6.94, 106.58),
		point(8.59, 110.33),
		point(7.56, 112.79),
		point(6, 114.46),
		point(4.63, 113.46),
		point(2.34, 113.75),
		point(1.19, 116.25),
		point(2, 117.54),
		point(5, 115.92),
		point(6.16, 119.08),
		point(7.44, 123.25),
		point(6.53, 124.42),
		point(7.13, 128.13),
		point(6, 131.71),
		point(7.56, 136.38),
		point(10.88, 139),
		point(10.91, 140.54),
		point(12.69, 141.08),
		point(14.06, 141.92),
		point(16.09, 141.42),
		point(14.59, 140.08),
		point(14.78, 137.63),
		point(12.34, 137.79),
		point(10.38, 138.25),
		point(7.97, 136.75),
		point(6.69, 131.33),
		point(8.56, 127.42),
		point(7.25, 123.58),
		point(7, 119.13),
		point(4.34, 117.67),
		point(4.19, 116.25),
		point(6.34, 115.63),
		point(7.19, 113.21),
		point(7.81, 108.46),
		point(9.22, 106.58),
		point(11.47, 104.83),
		point(11.63, 102.63),
		point(10.34, 103.17),
	]), map, world, 40, entities.radroachDeath));

	//goes around saloon
	add(convertToKillable(createRadroach([
		point(21.72, 63.5),
		point(23.09, 65.46),
		point(24.53, 63.54),
		point(25.59, 65.13),
		point(25.09, 66.75),
		point(30.63, 64),
		point(33.84, 61.63),
		point(38.31, 61.83),
		point(39.25, 59.29),
		point(40.59, 56.21),
		point(43.47, 55.17),
		point(47.81, 58.67),
		point(41.88, 59.79),
		point(39.34, 62.88),
		point(37.28, 62.2),
		point(34.44, 62.67),
		point(32.44, 61.17),
		point(32.53, 59.63),
		point(29.41, 58.88),
		point(29.22, 61.79),
		point(26.5, 61.83),
		point(24.53, 61.58),
		point(22.88, 61.5),
		point(23, 63.38),
		point(25.78, 62.88),
	]), map, world, 40, entities.radroachDeath));

	//goes all around top hills
	add(convertToKillable(createRadroach([
		point(19.13, 45.71),
		point(12.31, 44.83),
		point(15.47, 41.88),
		point(26.38, 40.58),
		point(26.81, 37.71),
		point(30.84, 37.29),
		point(36.13, 28.79),
		point(46.47, 27.63),
		point(54.03, 28.67),
		point(58.31, 23.42),
		point(64.69, 12.54),
		point(72.31, 16.33),
		point(74.56, 22),
		point(80.66, 22.54),
		point(81.34, 17.92),
		point(90.66, 17.83),
		point(93.38, 20.17),
		point(90.63, 25.58),
		point(92.53, 28.46),
		point(90.28, 33.96),
		point(87.81, 35.92),
		point(86.28, 43.96),
		point(76.38, 40.08),
		point(75.75, 36.38),
		point(61.09, 35.63),
		point(59.97, 42.17),
		point(52.41, 41.13),
		point(46.44, 46.38),
		point(53.25, 50.92),
		point(41.75, 50.92),
		point(36.5, 53.92),
		point(34.63, 58.29),
		point(31.91, 58.75),
		point(28.03, 54.71),
		point(20.75, 54.83),
	]), map, world, 40, entities.radroachDeath));

	//goes around village
	add(convertToKillable(createRadroach([
		point(133.75, 6.38),
		point(131.81, 5.29),
		point(128.88, 5.42),
		point(128.69, 7),
		point(133.38, 8.13),
		point(129.44, 8.04),
		point(125.84, 9.96),
		point(124.91, 8.96),
		point(122.41, 10.83),
		point(119.44, 10.46),
		point(117, 10.25),
		point(115.16, 10.67),
		point(114.88, 11.58),
		point(113.97, 13.88),
		point(114.66, 15.33),
		point(114.34, 16.33),
		point(115.09, 17.75),
		point(115.41, 19.83),
		point(115.47, 24.79),
		point(116.44, 26.79),
		point(117.34, 28.17),
		point(120.56, 29.5),
		point(124.81, 29.42),
		point(129.16, 28.17),
		point(133.72, 29.83),
		point(133.97, 26.46),
		point(135.84, 25.38),
		point(136.22, 23.29),
		point(136.91, 21.29),
		point(139.66, 21.21),
		point(147.72, 24.5),
		point(150.97, 21.46),
		point(145.16, 17.63),
		point(139.94, 19.17),
		point(136.41, 17),
		point(136.78, 14.25),
	]), map, world, 40, entities.radroachDeath));

	//bottom right
	woodenbridge(126.25, 126.375, add);
	house4(138.96875, 139, add);
	add(entities.boards1B(139.375, 139));
	add(entities.largeLeafedBush2(143.875, 135.79));
	add(entities.largeLeafedBush1(143.5625, 136.75));
	add(entities.largeLeafedBush4(144.09375, 137.46));
	addEntities(entities.tree7(144.40625, 136.292, 0));
	addTree(157.46875, 119.5, 4);
	add(entities.largeLeafedBush1(156.71875, 120.417));
	tent2blue(34.59375, 96.75, add);
	add(entities.bedrollopen (34.09375, 93.75));
	add(entities.bedroll(35.9375, 94.875));
	addWoodenFence(131, 140, 6, true);

	//rivertown

	house3(86.90625, 142.917, 3, false, false, true, add);
	add(entities.triggerLadder(87.53125, 143)).trigger = (_, client) => goToMap(world, client, 'mischouseinterior3');

	cargo(96.21875, 142.25, true, 1, false, 2, add);
	add(entities.bed2Up(95.65625, 139.25));
	add(entities.crate2A(96.71875, 139.75));
	add(entities.mug1Tall2(96.90625, 139.75)).interact = createCoolDownGive(entities.mug1.type);
	house6(96.21875, 143.34, add);
	house5(82.5, 154.375, add);
	add(entities.lanternOn(91.125, 143.5));

	grave(72.4375, 153.625, false, add);

	add(entities.crate1A(98.656, 140.042));
	add(entities.crate1ATall(98.469, 140.5));
	add(entities.crate2B(99.188, 140.708));
	add(entities.crateCover3Tall(98.469, 140.5));
	add(entities.crate1B(98.063, 141.042));

	//houses
	add(entities.mmRoofLeft(138, 15.5));
	add(entities.mmRoofLeft(147, 15.5));
	add(entities.mmRoofLeft(144, 33));
	add(entities.mmRoofRight(144, 15.5));
	add(entities.mmRoofRight(156, 15.5));
	add(entities.mmRoofRight(156, 33));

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

	add(entities.boards1B(142, 15));
	add(entities.boards2B(148.875, 15.125));
	add(entities.boards2B(154.375, 32));
	add(entities.boards2B(123.6875, 22));
	add(entities.mmBoards4(138.75, 15));
	add(entities.mmVines1(155.5, 32));
	add(entities.mmVines2Tall(149, 32));
	add(entities.mmPillar2(150.06, 15.125));
	add(entities.mmPillar3(147.44, 15.125));
	add(entities.mmDoor(149, 15.042));
	add(entities.mmDoor(142, 15));
	add(entities.mmBoards4(153.75, 15));
	add(entities.mmWindow3(153.75, 15));
	add(entities.mmWindow2(151.25, 15));
	add(entities.mmWindow2(156, 24));
	add(entities.mmWindow3(145, 32));
	add(entities.mmWindow3(150, 32));
	add(entities.mmWindow2(154, 32));
	add(entities.mmWindow2(123.25, 22));
	add(entities.mmBoards4(145, 32));
	add(entities.mmWindow1(143.1875, 15));
	add(entities.mmWindow3(138.75, 15));
	add(entities.mmWindowBroken1(123.4375, 22));
	add(entities.mmWindowBroken1(150.1875, 32));
	add(entities.mmWindowBroken2(150.6875, 32));
	add(entities.mmWindowBroken2(146.1875, 32));
	add(entities.mmWindowBroken3(156.1875, 24));
	add(entities.mmWindowBroken3(143.375, 15));
	add(entities.mmWindowBroken1(139.4375, 15));
	add(entities.mmWindowBroken2(139.9375, 15));
	add(entities.mmWindowBroken1(153.9375, 15));
	add(entities.mmWindowBroken3(154.4375, 15));
	add(entities.mmWindowBroken2(151.4375, 15));

	add(entities.mmInbox2(151.59375, 26.5));
	add(entities.mmInbox2(153.3125, 21));
	add(entities.mmInbox2(143.75, 15.625));
	add(entities.mmInbox1(146.90625, 15.84));
	add(entities.mmInbox1(125.8125, 19.125));

	partyhouse(128, 15, map, add);
	add(entities.triggerHouseDoor(132, 15.125)).trigger = (_, client) => goToMap(world, client, 'house2');

	add(entities.mmInbox2(133.3125, 16.0417));

	add(createSignWithText(130.46875, 15.167, 'Party House',
		`A party house that is unique to your party`));

	add(entities.trashbottlebroken1(95.563, 59.125));
	add(entities.trashbottlebroken2(70.59375, 38.25));
	add(entities.trashbottlebroken1(66.8125, 57.042));
	add(entities.trashbottlebroken2(66.53125, 57.25));
	add(entities.trashbottlebroken5(1.906, 151.75));
	add(entities.trashbottlebroken3(17.938, 157.625));
	add(entities.trashbottlebroken1(141, 15.1));
	add(entities.trashbottlebroken2(149.938, 100.625));
	add(entities.trashbottlebroken2(70.719, 70.583));
	add(entities.trashbottlebroken4(59.5, 80.125));
	add(entities.bottle1(59.344, 80.375));
	add(entities.trashbottle1(43.188, 62.25));
	add(entities.trashbottle2(60.031, 80.125));
	add(entities.trashbottlebroken1(98.969, 140.75));
	add(entities.whiskey1(98.719, 140.875));
	add(entities.trashbottlebroken2(92.906, 114.625));

	caveElevator(73.53125, 27.125, false, world, add);
	lockTiles(map, 72, 28, 6, 5);
	add(entities.caveEDoor(76.40625, 30.375));

	add(entities.spritebotDead1(133.625, 65.5));
	add(entities.spritebotDead2(133.625, 65.125));

	add(entities.spritebotDead1(67.625, 156.5));
	add(entities.spritebotDead2(67.625, 156.125));

	addEntities(entities.tree(79.28125, 29.875, 0));
	addEntities(entities.tree5(69.75, 29.75, 0));
	addEntities(entities.tree4(80.375, 35, 0));
	add(entities.tree3(64.875, 34.5));
	add(entities.tree3(78.53125, 38.25));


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
	add(entities.cartWheel(121.75, 72.917));

	add(entities.cartBody(122.71875, 36.625));
	add(entities.cartBodyBack(122.71875, 36));
	add(entities.cartCover1(122.71875, 36.625));
	add(entities.crate1A(123.21875, 35.625));

	add(entities.cartBody(83.59375, 155.25));
	add(entities.cartBodyBack(83.59375, 154.625));
	add(entities.cartCover2(83.59375, 155.25));

	antennae(113.25, 78.125, false, false, add);
	antennae(115.25, 78.125, false, true, add);
	add(entities.radiosetNoSpeaker(114.625, 78.3));
	add(entities.drapis1(115.03125, 78.25));
	add(entities.table1metal(114.71875, 78.21));

	antennae(3.125, 103.625, true, false, add);
	add(entities.crateEnclave(2.5, 104.375));
	add(entities.crateEnclaveTall(2.5, 104.375));
	add(entities.crateEnclave(2.71875, 105.25));
	add(entities.table1metal(5.125, 101.625));
	add(entities.ammobox2(5.59375, 103.09));
	add(entities.terminal1down(5.09375, 101.67));

	add(entities.cageBroken3(100.125, 43.5));
	//add(entities.skull1left(100.09375, 43.875));
	add(entities.skull4(103.875, 46.5));
	//add(entities.cruxi2(102.34375, 45.375));
	add(entities.cageBroken1(101.28125, 44.75));
	add(entities.cageBroken2(99.46875, 46));

	add(entities.shells7(99.0625, 46.375));

	add(entities.katushka(83.03125, 135.125));
	add(entities.benchtableTaburetB(81.125, 133.125));
	add(entities.benchtableTaburet(83.65625, 131.625));
	add(entities.benchtableTaburetB(84.96875, 133.875));
	add(entities.bottle2Tall(82.34375, 135.125));
	add(entities.vodkaTall2(83.3125, 135.125));
	add(entities.bottle1Tall(83.53125, 135.125));

	add(entities.flare1(156.15625, 89.75));

	add(entities.chipper(3.34375, 137.75));
	add(entities.bloodchipper(4.125, 138.5));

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


	add(entities.landmineAsh (151.59375, 57.75));
	add(entities.deadChar3(154.21875, 58.5));
	add(entities.bloodfloor2(152.8125, 58.417));
	add(entities.bloodfloor3(152.375, 58.417));

	add(entities.tombstone3(144.5, 100.5));
	add(entities.tombstone2(147, 100.5));
	add(entities.tombstone5(149.5, 100.5));
	add(entities.tombstone1(144.5, 105.25));
	add(entities.tombstone4(147, 105.25));
	add(entities.tombstone3(149.5, 105.25));

	addEntities(entities.tree4(155.18, 100.04, 1));
	addEntities(entities.tree4(144.97, 96.25, 0));
	addEntities(entities.pine(157, 96.79, 0));
	add(entities.treeStump1(157.125, 110.625));
	add(entities.treeStump1(158.75, 112));
	add(entities.treeStump2(154.125, 111.25));

	add(entities.clothesrack1(120.6875, 23.25));

	//island above raidcamp

	tent1brownlong(42.125, 112, add);
	addCampfire(40.719, 118.917);
	add(entities.shelterSofaFront(40.188, 117.125));
	add(entities.mreboxTall(38.969, 117.583));
	add(entities.mrebox(38.438, 118.542));
	add(entities.cardboardbox(38.938, 117.583));
	add(entities.clothesrack2(41.188, 121.208));
	add(entities.hedgehog(54.750, 116.083));
	add(entities.radiosetRadioTall(42.625, 117.625));
	add(entities.roadblock1(42.844, 117.5));
	add(entities.shelterStellar(40.406, 116.750));
	add(entities.hedgehog(43.813, 123.125));
	add(entities.sewersBed5(40.750, 110.792));
	add(entities.sewersBed2(40.906, 109.792));
	add(entities.trashbottlebroken1(43.344, 117.792));
	add(entities.trashbottle1(43.781, 123.375));
	addEntities(entities.pine(38.969, 112.417, 0));
	addEntities(entities.pine(46.563, 121.458, 0));
	addEntities(entities.pine3(53.719, 118.958, 0));
	addEntities(entities.pine3(36.688, 114.875, 0));
	addEntities(entities.pine3(40.25, 113.333, 0));
	add(entities.largeLeafedBush1(38.281, 112.917));
	add(entities.largeLeafedBush3(46.063, 121.958));
	add(entities.largeLeafedBush1(46.969, 122.208));
	addEntities(entities.pine(52.969, 114.750, 0));
	add(entities.tree2(40.875, 122.458));
	addEntities(entities.tree5(50, 114.083, 0));
	addEntities(entities.tree7(45.875, 112.875, 0));
	add(entities.tree3(37.844, 119.083));
	add(entities.treeStump1(48.25, 114.292));
	add(entities.tree5Stump(44.375, 112.458));
	addEntities(entities.tree(59.188, 111.583, 0));
	add(entities.tree3(49.844, 104.083));
	addEntities(entities.tree7(42, 102.875, 0));
	addEntities(entities.tree5(52.375, 106.792, 0));
	add(entities.tree2(50.375, 104.583, 0));
	addEntities(entities.tree4(62.438, 114.333, 0));
	add(entities.tree5Stump(72.031, 110.083));
	add(entities.tree2(47.438, 127.333));
	addEntities(entities.tree4(46.844, 126.5, 0));

	add(entities.rock6(52.25, 115.458));
	add(entities.rock7(47.969, 101.792));
	add(entities.rock5(48.781, 102.167));
	add(entities.rock6(29, 114.42));
	add(entities.rock4(35.375, 105.958));
	add(entities.rock3(35.969, 106.208));
	add(entities.rock2(58.438, 112.167));
	add(entities.rock2(53.219, 119.542));
	add(entities.rock2(43.813, 112.833));
	add(entities.rock2(47.125, 102.292));

	add(entities.waterRock1(41, 106.25));
	add(entities.waterRock4(41.438, 105.875));
	add(entities.waterRock5(34.875, 109.25));
	add(entities.waterRock6(35.281, 109.042));
	add(entities.waterRock8(35.438, 109.458));
	add(entities.waterRock3(30.313, 116.25));
	add(entities.waterRock2(29.969, 115.958));
	add(entities.waterRock10(32.656, 122.917));
	add(entities.waterRock1(32.844, 123.458));
	add(entities.waterRock5(35.969, 125.417));
	add(entities.waterRock2(44.875, 126.417));
	add(entities.waterRock8(44.406, 126.167));
	add(entities.waterRock11(53.781, 122.292));
	add(entities.waterRock4(53.281, 122));
	add(entities.waterRock8(53.406, 122.458));
	add(entities.waterRock3(58.375, 118.042));
	add(entities.waterRock1(56.906, 119.125));
	add(entities.waterRock7(55, 111.958));
	add(entities.waterRock6(55.313, 112.292));
	add(entities.waterRock4(54.531, 112.25));
	add(entities.waterRock3(49.188, 108.958));
	add(entities.waterRock10(48.813, 108.833));
	add(entities.waterRock8(48.656, 109.167));
	add(entities.waterRock2(46.906, 111.292));
	add(entities.waterRock11(45.125, 106));
	add(entities.waterRock7(33.938, 110.333));
	add(entities.waterRock7(35.969, 119.125));
	add(entities.waterRock3(36.281, 119.417));

	add(entities.trashCan1(129.313, 132.25));
	add(entities.trashBychki4(139.781, 153.5));
	add(entities.trashCan1(140.938, 154.458));
	add(entities.bottle1(140.438, 153.541));
	add(entities.trashBychki3(156.406, 141.042));
	add(entities.trashCan1(152.938, 138.292));
	add(entities.trashCan10(153.156, 137.958));
	add(entities.trashCan1(149.5, 101));
	add(entities.trashBychki4(143.750, 98.833));
	add(entities.trashBychki3(148.844, 104.917));
	add(entities.trashBychki2(146.469, 101.542));
	add(entities.trashBychki1(150.094, 100.708));
	add(entities.trashCan5(151.25, 99.25));
	add(entities.trashCan11(142.25, 108));
	add(entities.trashCan2(142.125, 107.833));
	add(entities.trashCan5(151.594, 107.750));
	add(entities.trashBychki1(150.344, 106.333));
	add(entities.trashCan6(76.656, 57.375));
	add(entities.trashBychki1(66.094, 57.125));
	add(entities.trashCan1(66.156, 57.208));
	add(entities.trashCan10(15.281, 67.292));
	add(entities.trashCan1(3.313, 42.25));
	add(entities.trashCan10(3.5, 42.375));
	add(entities.trashCan1(48.125, 6.167));
	add(entities.bottle2(48.281, 6.333));
	add(entities.drapis1(48.438, 6.125));
	add(entities.trashBychki4(29.438, 104.792));
	add(entities.trashCan3(26.688, 107.833));
	add(entities.trashCan6(26.781, 108.042));
	add(entities.trashCan7(12.469, 149.792));
	add(entities.trashCan7(13.406, 157.125));
	add(entities.trashCan7(18, 155.25));
	add(entities.trashCan9(6.594, 153.458));
	add(entities.trashCan9(7.781, 157.792));
	add(entities.trashPizzaBox(16.281, 158.417));
	add(entities.trashCan8(12.375, 153.917));
	add(entities.trashCan4(15.719, 156.625));
	add(entities.trashCan2(18.156, 155.5));
	add(entities.trashCan4(3.188, 157.125));
	add(entities.trashCan3(3, 156.958));
	add(entities.trashCan1(4.688, 149.458));
	add(entities.trashCan1(7.563, 158));
	add(entities.trashCan1(15.406, 159));
	add(entities.trashCan1(19.469, 150.333));
	add(entities.trashBychki1(19.25, 150.333));
	add(entities.trashBychki2(14.25, 149.667));
	add(entities.trashBychki4(2.563, 148.583));
	add(entities.trashBychki1(2.938, 157.125));
	add(entities.trashBychki1(13.844, 157.125));
	add(entities.trashBychki1(102.375, 125.208));
	add(entities.trashCan1(96, 120.458));
	add(entities.trashCan10(98.156, 111.208));
	add(entities.trashBychki4(84.094, 134.417));
	add(entities.trashBychki3(82.969, 131.875));
	add(entities.trashBychki1(81.813, 133.958));
	add(entities.trashBychki1(84.031, 132.5));
	add(entities.trashBychki2(81.531, 134.208));
	add(entities.trashCan1(83.438, 135.208));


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
	//tpfixes
	add(entities.trigger3x1(132, 16.375));
	add(entities.trigger15x1(87.375, 144));
	add(entities.trigger15x1(147.125, 140));
	add(entities.trigger4x4(72.5, 31.5));
	add(entities.trigger1x4(76.5, 31.5));
	add(entities.trigger3x2(38.875, 70.5));
	add(entities.trigger3x3(31, 135));
	add(entities.trigger3x3(40.75, 29.25));
	add(entities.trigger3x3(68.75, 13));
	add(entities.trigger2x2(19.25, 91.75));
	add(entities.trigger3x3(120.5, 124));
	add(entities.trigger3x3(127.875, 44));
	add(entities.trigger3x2(81.25, 20));
	add(entities.trigger3x2(93, 20));
	add(entities.trigger3x2(90.75, 24.5));
	add(entities.trigger2x1(137.75, 28));
	add(entities.trigger2x2(38.5, 47.5));

	add(entities.trigger4x4(9, 4));
	add(entities.trigger4x3(9, 8));

	add(entities.deadPony(62.44, 131.25));
	add(entities.skeleton2(59, 112.92));
	add(entities.skeleton2(59.71875, 159));
	add(entities.skeleton2(150.25, 98.75));
	add(entities.skeleton2(135.47, 27.33));
	add(entities.cruxi1(113.375, 40));
	add(entities.cruxi1(54.78125, 133.25));
	add(entities.cruxi2(93.625, 95.5));
	add(entities.deadPony(103.3, 150));
	add(entities.bloodfloor4(104.5, 149.8));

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
