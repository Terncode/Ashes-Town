import * as fs from 'fs';
import { random } from 'lodash';
import { pathTo } from '../paths';
import { World, goToMap } from '../world';
import { createServerMap, deserializeMap, snapshotTiles, setTile, lockTile, lockTiles } from '../serverMap';
import { TileType, Season, MapType, Holiday, MessageType, ServerFlags, MapFlags } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import {
	addSpawnPointIndicators, pickEntity,
	pickCap, pickCapPurse, pickCapMedkit, createRadroach, removeSeasonalObjects,
	cycleEntity, pickUpEntity, /*createAnimatedSkeleton,*/ createLandmine, convertToKillable } from './utils/mapUtils';
import {
	createWoodenFenceMaker, createBarberedFence, createParkFenceMaker, createStoneWallFenceMaker, createSignWithText,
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
import { deserializeTilesFromString } from '../../common/compress';
import * as ctrl from '../controllers';
import { FlyingCritterController } from '../controllers';
import { isNight, isNightTime } from '../../common/timeUtils';
import {
	placeInRow, partyhouse, tower, grave, woodenbridge, antennae, caveElevator, pierBridge, house2, house3, house4, house5, house6, house7, barracks, tent1brownlong, tent1blueshort, tent1greenlong, tent2green, tent2brown, tent3, cargo, mill, farmbarn, farmhouse, placeInColumn, placeInRowRandom, placeInColumnRandom, electrostation, tentTriangle, tentSquare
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
const mainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'main2.json'), 'utf8'));
const mainMapTiles = deserializeTilesFromString(mainMapData.tiles);
// const mainMapTiles =  upscaleTiles(20, 50, deserializeTiles(mainMapData.tiles), TileType.Grass);


interface AIRefs {
	giantAi?: GiantAI;
}

/*function createCookieTable(x: number, y: number) {
	return entities.cookieTable(x, y + 0.5) as ServerEntity;
}*/
const newX = 68;
const newY = 15;
//const newCliffX = 68;
//const newCliffY = 10;
const treesOn = false;

const copperCapsPos = point(174.8125, 14.75);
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


	addRaven(252.90625, 29.875, 'Dodo', true);
	if (isChristmas || isNewYears) {
		addRavenSaloonXmas(newX + 42.0625, newY + 71, 'Chirp');
	} else {
		addRaven(newX + 42.0625, newY + 71, 'Chirp');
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
		entity.boopX = 0.25;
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
		entity.boopX = 0.25;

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
	const restrictedAreaCave = rect(newX + 71, newY + 29, 8, 10);
	const restrictedAreaCopper = rect(newX + 33, newY + 38, 10, 10);
	const restrictedAreaNitro = rect(newX + 16, newY + 9, 11.5, 12);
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
		add(entities.leaves2(newX + 68, newY + 45));
		add(entities.leaves3(newX + 61.20, newY + 71));
		add(entities.leaves3(newX + 33.4375, newY + 44.25));
		add(entities.leaves1(newX + 86, newY + 47.25));
		add(entities.leaves1(newX + 83.125, newY + 64.209));
		add(entities.leaves1(newX + 88, newY + 58));
		add(entities.leaves1(newX + 71, newY + 47));
		add(entities.leaves1(newX + 45, newY + 76.20));
		add(entities.leaves1(newX + 69, newY + 52.46));
		add(entities.leaves1(newX + 40.65625, newY + 41.875));
		add(entities.leaves1(newX + 70.4375, newY + 69.92));
		add(entities.leaves1(newX + 57, newY + 89));
		add(entities.leaves1(newX + 117.28, newY + 46));
		add(entities.leaves1(newX + 61, newY + 86));
		add(entities.leaves1(newX + 66, newY + 87));
		add(entities.leaves1(newX + 81.9375, newY + 91));
		add(entities.leaves1(newX + 103.28125, newY + 100.5));
		add(entities.leaves1(newX + 92, newY + 93));
		add(entities.leaves1(newX + 100.75, newY + 91.917));
		add(entities.leaves1(newX + 90, newY + 85));
		add(entities.leaves1(newX + 93, newY + 77));
		add(entities.leaves1(newX + 83.90625, newY + 81));
		add(entities.leaves1(newX + 77, newY + 82));
		add(entities.leaves1(newX + 75, newY + 84));
		add(entities.leaves1(newX + 77, newY + 91));
		add(entities.leaves1(newX + 84, newY + 92));
		add(entities.leaves1(newX + 83, newY + 97));
		add(entities.leaves1(newX + 81.71875, newY + 92.625));
		add(entities.leaves1(newX + 93.5, newY + 90.5));
		add(entities.leaves1(newX + 97, newY + 87.209));
		add(entities.leaves1(newX + 75, newY + 81));
		add(entities.leaves1(newX + 79, newY + 77));
		add(entities.leaves1(newX + 85.96875, newY + 80.875));
		add(entities.leaves1(newX + 87, newY + 71));
		add(entities.leaves1(newX + 106.4375, newY + 112.5));
		add(entities.leaves1(newX + 102.40625, newY + 101.709));
		add(entities.leaves1(newX + 129.96875, newY + 122.5));
		add(entities.leaves1(newX + 146.90625, newY + 111.834));
		add(entities.leaves1(newX + 141.63, newY + 135.04));
		add(entities.leaves1(newX + 112.40625, newY + 127.709));
		add(entities.leaves1(newX + 143.69, newY + 133.38));
		add(entities.leaves1(newX + 147.3125, newY + 113.75));
		add(entities.leaves1(newX + 150.44, newY + 93.88));
		add(entities.leaves1(newX + 85.15625, newY + 82.5));
		add(entities.leaves1(newX + 117.6875, newY + 111.2917));
		add(entities.leaves1(newX + 153.25, newY + 94.96));
		add(entities.leaves1(newX + 156.44, newY + 108.96));
		add(entities.leaves1(newX + 142.63, newY + 134.71));
		add(entities.leaves1(newX + 151.44, newY + 130));
		add(entities.leaves1(newX + 101, newY + 114.71));
		add(entities.leaves1(newX + 102, newY + 111.46));
		add(entities.leaves1(newX + 111.4375, newY + 128.875));
		add(entities.leaves1(newX + 96.875, newY + 82.875));
		add(entities.leaves1(newX + 119.125, newY + 112.875));
		add(entities.leaves1(newX + 132.94, newY + 105.29));
		add(entities.leaves1(newX + 148.88, newY + 82.13));
		add(entities.leaves1(newX + 98.84375, newY + 81.542));
		add(entities.leaves1(newX + 106.5, newY + 115));
		add(entities.leaves1(newX + 130.06, newY + 94.63));
		add(entities.leaves1(newX + 120.56, newY + 106));
		add(entities.leaves1(newX + 157.90625, newY + 120.5));
		add(entities.leaves1(newX + 134.15625, newY + 137.959));
		add(entities.leaves1(newX + 157.69, newY + 88.71));
		add(entities.leaves1(newX + 149.69, newY + 80.13));
		add(entities.leaves1(newX + 95.75, newY + 82.25));
		add(entities.leaves1(newX + 108.63, newY + 113.38));
		add(entities.leaves1(newX + 116.81, newY + 116.79));
		add(entities.leaves1(newX + 108.125, newY + 115.375));
		add(entities.leaves1(newX + 34.34375, newY + 43.125));
		add(entities.leaves1(newX + 56.81, newY + 17.17));
		add(entities.leaves1(newX + 50.16, newY + 31.04));
		add(entities.leaves1(newX + 30.59, newY + 66));
		add(entities.leaves1(newX + 32.41, newY + 54));
		add(entities.leaves1(newX + 10.40625, newY + 58.2917));
		add(entities.leaves1(newX + 25.91, newY + 77.17));
		add(entities.leaves1(newX + 22.81, newY + 66.79));
		add(entities.leaves1(newX + 29.69, newY + 54.54));
		add(entities.leaves1(newX + 28.97, newY + 64.92));
		add(entities.leaves1(newX + 24.41, newY + 79.54));
		add(entities.leaves1(newX + 4.09375, newY + 67.125));
		add(entities.leaves1(newX + 24.94, newY + 67.25));
		add(entities.leaves1(newX + 34.81, newY + 68.46));
		add(entities.leaves1(newX + 32.13, newY + 56.08));
		add(entities.leaves1(newX + 2.15625, newY + 68.125));
		add(entities.leaves1(newX + 29.03, newY + 77.38));
		add(entities.leaves1(newX + 28.75, newY + 66.67));
		add(entities.leaves1(newX + 31.38, newY + 78.63));
		add(entities.leaves1(newX + 25.40625, newY + 41.834));
		add(entities.leaves1(newX + 6.75, newY + 41.75));
		add(entities.leaves1(newX + 29.25, newY + 34.25));
		add(entities.leaves1(newX + 9.1875, newY + 21.125));
		add(entities.leaves1(newX + 33.0625, newY + 31.96));
		add(entities.leaves1(newX + 24.03125, newY + 48.625));
		add(entities.leaves1(newX + 8.81, newY + 47.42));
		add(entities.leaves1(newX + 11.28125, newY + 25.375));
		add(entities.leaves1(newX + 32.19, newY + 35.04));
		add(entities.leaves1(newX + 31.84375, newY + 26.5));
		add(entities.leaves1(newX + 15.71875, newY + 47.542));
		add(entities.leaves1(newX + 22.65625, newY + 4.625));
		add(entities.leaves1(newX + 46.9375, newY + 5.5));
		add(entities.leaves1(newX + 1.3125, newY + 14.67));
		add(entities.leaves1(newX + 38.94, newY + 5.75));
		add(entities.leaves1(newX + 30.1875, newY + 18.21));
		add(entities.leaves1(newX + 28.625, newY + 19.209));
		add(entities.leaves1(newX + 2.1875, newY + 4));
		add(entities.leaves1(newX + 7.75, newY + 6.084));
		add(entities.leaves1(newX + 20.44, newY + 5.21));
		add(entities.leaves1(newX + 77.75, newY + 5.25));
		add(entities.leaves1(newX + 75.16, newY + 3.92));
		add(entities.leaves1(newX + 87, newY + 20.79));
		add(entities.leaves1(newX + 71, newY + 7.08));
		add(entities.leaves1(newX + 87.625, newY + 3.5));
		add(entities.leaves1(newX + 91.88, newY + 2.29));
		add(entities.leaves1(newX + 73.13, newY + 8.08));
		add(entities.leaves1(newX + 72.03, newY + 23));
		add(entities.leaves1(newX + 82.34, newY + 20.67));
		add(entities.leaves1(newX + 123, newY + 9.67));
		add(entities.leaves1(newX + 146.3125, newY + 34.7917));
		add(entities.leaves1(newX + 117.25, newY + 8.417));
		add(entities.leaves1(newX + 99.06, newY + 37.79));
		add(entities.leaves1(newX + 109.03, newY + 24.79));
		add(entities.leaves1(newX + 97.16, newY + 36.79));
		add(entities.leaves1(newX + 125.94, newY + 12.38));
		add(entities.leaves1(newX + 123.09, newY + 12.08));
		add(entities.leaves1(newX + 117.41, newY + 34.42));
		add(entities.leaves1(newX + 127.53, newY + 38.17));
		add(entities.leaves1(newX + 115.56, newY + 34.75));
		add(entities.leaves1(newX + 109.53125, newY + 33.17));
		add(entities.leaves1(newX + 108.41, newY + 25.54));
		add(entities.leaves1(newX + 113.69, newY + 21.25));
		add(entities.leaves1(newX + 108.09375, newY + 5.34));
		add(entities.leaves1(newX + 103.63, newY + 35.42));
		add(entities.leaves1(newX + 123.16, newY + 36.71));
		add(entities.leaves1(newX + 121.91, newY + 6.42));
		add(entities.leaves1(newX + 121.84, newY + 9));
		add(entities.leaves1(newX + 124.28, newY + 13.38));
		add(entities.leaves1(newX + 146.75, newY + 36.75));
		add(entities.leaves1(newX + 103.75, newY + 23.79));
		add(entities.leaves1(newX + 136.75, newY + 8.54));
		add(entities.leaves1(newX + 148.34375, newY + 6));
		add(entities.leaves1(newX + 146.5, newY + 6));
		add(entities.leaves1(newX + 147.59375, newY + 7.375));
		add(entities.leaves1(newX + 115.78, newY + 44));
		add(entities.leaves1(newX + 117.47, newY + 43.38));
		add(entities.leaves1(newX + 103.44, newY + 44.88));
		add(entities.leaves1(newX + 102.97, newY + 46.21));
		add(entities.leaves1(newX + 104.03, newY + 46));
		add(entities.leaves1(newX + 97.44, newY + 64.04));
		add(entities.leaves1(newX + 96.56, newY + 62.67));
		add(entities.leaves1(newX + 118.56, newY + 69.04));
		add(entities.leaves1(newX + 116.56, newY + 69.13));
		add(entities.leaves1(newX + 117.59, newY + 68.46));
		add(entities.leaves1(newX + 119.34, newY + 70.96));
		add(entities.leaves1(newX + 87.4375, newY + 44.96));
		add(entities.leaves1(newX + 148.13, newY + 80.63));
		add(entities.leaves1(newX + 147.16, newY + 79.13));
		add(entities.leaves1(newX + 139.81, newY + 83.63));
		add(entities.leaves1(newX + 141.75, newY + 85.67));
		add(entities.leaves1(newX + 141.19, newY + 84.75));
		add(entities.leaves1(newX + 133.78, newY + 67.58));
		add(entities.leaves1(newX + 142.66, newY + 86));
		add(entities.leaves1(newX + 131.22, newY + 95.79));
		add(entities.leaves1(newX + 125.72, newY + 99.46));
		add(entities.leaves1(newX + 120.21875, newY + 111.5));
		add(entities.leaves1(newX + 156.53125, newY + 119));
		add(entities.leaves1(newX + 132.94, newY + 107));
		add(entities.leaves1(newX + 137.22, newY + 137.63));
		add(entities.leaves1(newX + 110.41, newY + 130.33));
		add(entities.leaves1(newX + 118.78, newY + 138.54));
		add(entities.leaves1(newX + 116.84, newY + 137.79));
		add(entities.leaves1(newX + 112.13, newY + 130.17));
		add(entities.leaves1(newX + 25.44, newY + 84.75));
		add(entities.leaves1(newX + 26.38, newY + 83.79));
		add(entities.leaves1(newX + 82.03125, newY + 112));
		add(entities.leaves1(newX + 84.71875, newY + 127.25));
		add(entities.leaves1(newX + 82.5, newY + 111.25));
		add(entities.leaves1(newX + 41.75, newY + 82.58));
		add(entities.leaves1(newX + 52.281, newY + 45.25));
		add(entities.leaves1(newX + 55.031, newY + 19.875));
		add(entities.leaves1(newX + 14.594, newY + 34.958));
		add(entities.leaves1(newX + 4.594, newY + 20));
		add(entities.leaves1(newX + 103.938, newY + 17.042));
		add(entities.leaves1(newX + 100.813, newY + 24.583));
		add(entities.leaves1(newX + 108.594, newY + 10.333));
		add(entities.leaves1(newX + 111.406, newY + 2.625));
		add(entities.leaves1(newX + 109.406, newY + 4));
		add(entities.leaves1(newX + 111.406, newY + 17.5));
		add(entities.leaves1(newX + 99.344, newY + 17.333));
		add(entities.leaves1(newX + 68.844, newY + 22.208));
		add(entities.leaves1(newX + 63.781, newY + 22.167));
		add(entities.leaves1(newX + 61.375, newY + 28.208));
		add(entities.leaves1(newX + 56.313, newY + 12.208));
		add(entities.leaves1(newX + 56.969, newY + 4.917));
		add(entities.leaves1(newX + 69.313, newY + 5.208));
		add(entities.leaves1(newX + 71.750, newY + 2));
		add(entities.leaves1(newX + 79.750, newY + 3));
		add(entities.leaves1(newX + 74.625, newY + 14.25));
		add(entities.leaves1(newX + 67.906, newY + 3.542));
		add(entities.leaves1(newX + 66.906, newY + 18.667));
		add(entities.leaves1(newX + 63.688, newY + 28.042));
		add(entities.leaves1(newX + 79.750, newY + 13.5));
		add(entities.leaves1(newX + 82.406, newY + 21.583));
		add(entities.leaves1(newX + 84.969, newY + 22.333));
		add(entities.leaves1(newX + 69.719, newY + 20.25));
		add(entities.leaves1(newX + 63.125, newY + 19.125));
		add(entities.leaves1(newX + 57.719, newY + 33.292));
		add(entities.leaves1(newX + 54.094, newY + 22.542));
		add(entities.leaves1(newX + 58.781, newY + 8.333));
		add(entities.leaves1(newX + 54.750, newY + 6.583));
		add(entities.leaves1(newX + 67.5, newY + 7.208));
		add(entities.leaves1(newX + 73.156, newY + 10.083));
		add(entities.leaves1(newX + 78.844, newY + 11.5));
		add(entities.leaves1(newX + 107.625, newY + 20.458));
		add(entities.leaves1(newX + 98.938, newY + 21.542));
		add(entities.leaves1(newX + 88.156, newY + 33.208));
		add(entities.leaves1(newX + 89.563, newY + 36.667));
		add(entities.leaves1(newX + 91.094, newY + 37.417));
		add(entities.leaves1(newX + 79.875, newY + 34.958));
		add(entities.leaves1(newX + 79.5, newY + 30.125));
		add(entities.leaves1(newX + 78.813, newY + 29.125));
		add(entities.leaves1(newX + 69.438, newY + 29.792));
		add(entities.leaves1(newX + 39.406, newY + 34.5));
		add(entities.leaves1(newX + 14.375, newY + 41.083));
		add(entities.leaves1(newX + 37.5, newY + 13.5));
		add(entities.leaves1(newX + 48.906, newY + 14.125));
		add(entities.leaves1(newX + 30.469, newY + 62.125));
		add(entities.leaves1(newX + 109.031, newY + 148.292));
		add(entities.leaves1(newX + 110.5, newY + 152.542));
		add(entities.leaves1(newX + 94.656, newY + 142.667));
		add(entities.leaves1(newX + 90.469, newY + 152.333));
		add(entities.leaves1(newX + 67.375, newY + 148));
		add(entities.leaves1(newX + 75.938, newY + 149.042));
		add(entities.leaves1(newX + 58.438, newY + 156.833));
		add(entities.leaves1(newX + 49.094, newY + 136.667));
		add(entities.leaves1(newX + 39.719, newY + 147.292));
		add(entities.leaves1(newX + 45.813, newY + 113.083));
		add(entities.leaves1(newX + 41.938, newY + 118));
		add(entities.leaves1(newX + 36.906, newY + 103.167));
		add(entities.leaves1(newX + 2.688, newY + 130.208));
		add(entities.leaves1(newX + 16.656, newY + 14));
		add(entities.leaves1(newX + 24.281, newY + 13.833));
		add(entities.leaves1(newX + 7.156, newY + 13.958));
		add(entities.leaves1(newX + 66.406, newY + 22.750));
		add(entities.leaves1(newX + 60.469, newY + 6.667));
		add(entities.leaves1(newX + 63.219, newY + 2.458));
		add(entities.leaves1(newX + 101.688, newY + 8.042));
		add(entities.leaves1(newX + 97.25, newY + 8.708));
		add(entities.leaves1(newX + 83.906, newY + 3.5));
		add(entities.leaves1(newX + 82.625, newY + 5.417));
		add(entities.leaves1(newX + 138.188, newY + 3.750));
	}

	if (isWinter) {
		add(entities.snowGraveyard1(newX + 149.875, newY + 98.125));
		add(entities.snowGraveyard2(newX + 143.25, newY + 98.125));
		add(entities.snowGraveyard3(newX + 143.5, newY + 98.125));
		add(entities.snowGraveyard3(newX + 151.969, newY + 103.375));
		add(entities.snowGraveyard2(newX + 143.188, newY + 108.625));
		add(entities.snowGraveyard2(newX + 151.563, newY + 108.625));
		add(entities.snowGraveyard1(newX + 143.625, newY + 108.625));
		add(entities.snowGraveyard1(newX + 151.969, newY + 101.625));
		add(entities.snowGraveyard3(newX + 141.5, newY + 101.625));
		add(entities.snowTomb(newX + 144.5, newY + 105.25));
		add(entities.snowElevator1(newX + 74.5, newY + 31.125));
		add(entities.snowElevator2(newX + 73.90625, newY + 31.25));
		add(entities.snowBenchtable1(newX + 15.25, newY + 7));
		add(entities.snowBenchtable1(newX + 88, newY + 64));
		add(entities.snowBenchtable1(newX + 154.375, newY + 154));
		add(entities.snowBenchtable2(newX + 153.125, newY + 154));
		add(entities.snowTower1(newX + 134.71875, newY + 65.2917));
		add(entities.snowTower1(newX + 84.28125, newY + 10.1));
		add(entities.snowTower4(newX + 83.4375, newY + 10.125));
		add(entities.snowTower2(newX + 84.59375, newY + 10.1));
		add(entities.snowGuardpost1(newX + 95.96875, newY + 18.75));
		add(entities.snowGuardpost2(newX + 95.5, newY + 18.75));
		add(entities.snowRoadblock(newX + 92.5, newY + 25.875));
		add(entities.snowBench(newX + 13.875, newY + 4.75));
		add(entities.snowBench(newX + 86.78125, newY + 64.5));
		add(entities.snowTower3(newX + 5.375, newY + 10.42));
		add(entities.snowTower4(newX + 4.4375, newY + 10.42));

		add(entities.snowTower3(newX + 135.375, newY + 65.2917));

		add(entities.snowSaloon1(newX + 39.28125, newY + 70));
		add(entities.snowSaloon2(newX + 32.25, newY + 70.125));
		add(entities.snowSaloon3(newX + 36.9375, newY + 70));
		add(entities.snowTower4(newX + 5.875, newY + 68.0417));
		add(entities.snowGuardpost1(newX + 7.59375, newY + 68));

		add(entities.snowBarrel(newX + 2.9375, newY + 70.417));
		add(entities.snowBarrel(newX + 14.4375, newY + 65.917));
		add(entities.snowBarrel(newX + 9.3125, newY + 74.17));
		add(entities.snowBarrel(newX + 117.28125, newY + 139.125));
		add(entities.snowBarrel(newX + 150.875, newY + 139));
		add(entities.snowBarrel(newX + 18.28125, newY + 155));
		add(entities.snowBarrel(newX + 19.15625, newY + 150));
		add(entities.snowBarrel(newX + 5.71875, newY + 158.75));
		add(entities.snowBarrel(newX + 3.09375, newY + 151.25));


		add(entities.snowStatue(newX + 96.46875, newY + 119.875));

		add(entities.snowStump(newX + 129.0625, newY + 99.875));
		add(entities.snowStump(newX + 113.15625, newY + 91.5));
		add(entities.snowStump(newX + 102.21875, newY + 91.75));
		add(entities.snowPileTiny(newX + 53.34375, newY + 115));

		addSnowpony(newX + 17.84375, newY + 152.5, newY + 6);
		addSnowpony(newX + 44, newY + 57, newY + 1);
		addSnowpony(newX + 65, newY + 64, newY + 1);
		addSnowpony(newX + 68.5, newY + 65, newY + 2);
		addSnowpony(newX + 84, newY + 56, newY + 2);
		addSnowpony(newX + 67, newY + 82, newY + 1);
		addSnowpony(newX + 59, newY + 87, newY + 2);
		addSnowpony(newX + 88.40625, newY + 150, newY + 3);
		addSnowpony(newX + 87.4375, newY + 132.875, newY + 6);
		addSnowpony(newX + 77.9375, newY + 124.125, newY + 3);
		addSnowpony(newX + 115.09, newY + 109.13, newY + 5);
		addSnowpony(newX + 104.375, newY + 115.625, newY + 3);
		addSnowpony(newX + 88.44, newY + 104.71, newY + 7);
		addSnowpony(newX + 106, newY + 86.13, newY + 9);
		addSnowpony(newX + 107.31, newY + 86.67, newY + 8);
		addSnowpony(newX + 87.88, newY + 92.33, newY + 5);
		addSnowpony(newX + 108, newY + 58.83, newY + 1);
		addSnowpony(newX + 85.09, newY + 56.92, newY + 1);
		addSnowpony(newX + 83.38, newY + 57.25, newY + 6);
		addSnowpony(newX + 66.03, newY + 83.13, newY + 7);
		addSnowpony(newX + 51.69, newY + 102.38, newY + 1);
		addSnowpony(newX + 69.41, newY + 112, newY + 1);
		addSnowpony(newX + 67.84, newY + 111.17, newY + 4);
		addSnowpony(newX + 49.1875, newY + 144.25, newY + 9);
		addSnowpony(newX + 65.03125, newY + 122.17, newY + 7);
		addSnowpony(newX + 65.03, newY + 156.46, newY + 2);
		addSnowpony(newX + 59.78125, newY + 135.875, newY + 3);
		addSnowpony(newX + 123.46875, newY + 149.96, newY + 3);
		addSnowpony(newX + 136.06, newY + 156, newY + 7);
		addSnowpony(newX + 141.22, newY + 130.92, newY + 5);
		addSnowpony(newX + 99.875, newY + 142, newY + 2);
		addSnowpony(newX + 127.03125, newY + 110, newY + 4);
		addSnowpony(newX + 139.625, newY + 100.75, newY + 3);
		addSnowpony(newX + 126.75, newY + 83.125, newY + 2);
		addSnowpony(newX + 137.13, newY + 67, newY + 7);
		addSnowpony(newX + 99.875, newY + 67.75, newY + 2);
		addSnowpony(newX + 122.96875, newY + 40.75, newY + 2);
		addSnowpony(newX + 153.34, newY + 51, newY + 5);
		addSnowpony(newX + 156.78125, newY + 77.75, newY + 3);
		addSnowpony(newX + 110.9375, newY + 47, newY + 8);
		addSnowpony(newX + 141.40625, newY + 55.375, newY + 3);
		addSnowpony(newX + 156.31, newY + 124.88, newY + 3);
		addSnowpony(newX + 149, newY + 150, newY + 6);
		addSnowpony(newX + 54.41, newY + 132.83, newY + 8);
		addSnowpony(newX + 101.4375, newY + 8.5, newY + 1);
		addSnowpony(newX + 89, newY + 39, newY + 4);
		addSnowpony(newX + 141, newY + 22.5, newY + 5);
		addSnowpony(newX + 141.875, newY + 6.625, newY + 6);
		addSnowpony(newX + 126.84375, newY + 35.125, newY + 7);
		addSnowpony(newX + 158.6875, newY + 21.375, newY + 8);
		addSnowpony(newX + 41, newY + 75, newY + 1);
		addSnowpony(newX + 25.25, newY + 90.63, newY + 2);
		addSnowpony(newX + 27.56, newY + 102.08, newY + 3);
		addSnowpony(newX + 3.4375, newY + 158.25, newY + 4);
		addSnowpony(newX + 50.84375, newY + 120, newY + 5);
		addSnowpony(newX + 12.65625, newY + 135.5, newY + 7);
		addSnowpony(newX + 3, newY + 150.63, newY + 8);
		addSnowpony(newX + 35.09, newY + 151.63, newY + 1);
		addSnowpony(newX + 25.5, newY + 125.5, newY + 2);
		addSnowpony(newX + 15.719, newY + 49.5, newY + 7);
		addSnowpony(newX + 26.469, newY + 19.625, newY + 3);
		addSnowpony(newX + 52.125, newY + 17.833, newY + 1);
		addSnowpony(newX + 60.938, newY + 8.875, newY + 7);
		addSnowpony(newX + 79.406, newY + 34.917, newY + 6);

		addSnowPile(entities.pinexmas(newX + 43.5625, newY + 12.125));

		addSnowPile(entities.snowPileBig(newX + 67.06, newY + 78.46));
		addSnowPile(entities.snowPileMedium(newX + 65.25, newY + 77.21));
		addSnowPile(entities.snowPileSmall(newX + 61.13, newY + 70.34));
		addSnowPile(entities.snowPileSmall(newX + 68.44, newY + 71.25));
		addSnowPile(entities.snowPileBig(newX + 74.84, newY + 93.792));
		addSnowPile(entities.snowPileSmall(newX + 75.6875, newY + 94.875));
		addSnowPile(entities.snowPileBig(newX + 52.97, newY + 59.5));
		addSnowPile(entities.snowPileBig(newX + 82.28125, newY + 45.67));
		addSnowPile(entities.snowPileSmall(newX + 82.94, newY + 65.04));
		addSnowPile(entities.snowPileBig(newX + 116.5625, newY + 78.459));
		addSnowPile(entities.snowPileSmall(newX + 122.19, newY + 83.38));
		addSnowPile(entities.snowPileSmall(newX + 137.90625, newY + 67.17));
		addSnowPile(entities.snowPileBig(newX + 144.3125, newY + 107));
		addSnowPile(entities.snowPileMedium(newX + 143.21875, newY + 106.67));
		addSnowPile(entities.snowPileSmall(newX + 148.5, newY + 98.88));
		addSnowPile(entities.snowPileMedium(newX + 115.75, newY + 97.75));
		addSnowPile(entities.snowPileMedium(newX + 139.81, newY + 84.792));
		addSnowPile(entities.snowPileMedium(newX + 137.53, newY + 98.79));
		addSnowPile(entities.snowPileMedium(newX + 115, newY + 46.75));
		addSnowPile(entities.snowPileBig(newX + 157.78125, newY + 133.5));
		addSnowPile(entities.snowPileSmall(newX + 140.25, newY + 144.0417));
		addSnowPile(entities.snowPileSmall(newX + 98.3125, newY + 141.25));
		addSnowPile(entities.snowPileBig(newX + 95.65625, newY + 130.084));
		addSnowPile(entities.snowPileBig(newX + 74.34, newY + 157.38));
		addSnowPile(entities.snowPileSmall(newX + 73.19, newY + 155.96));
		addSnowPile(entities.snowPileSmall(newX + 89.34375, newY + 143));
		addSnowPile(entities.snowPileBig(newX + 69.59, newY + 134.125));
		addSnowPile(entities.snowPileMedium(newX + 84.66, newY + 130.25));
		addSnowPile(entities.snowPileMedium(newX + 77.65625, newY + 117.625));
		addSnowPile(entities.snowPileSmall(newX + 78.125, newY + 118.584));
		addSnowPile(entities.snowPileSmall(newX + 78.21875, newY + 133.83));
		addSnowPile(entities.snowPileBig(newX + 72.84, newY + 106.33));
		addSnowPile(entities.snowPileMedium(newX + 63.41, newY + 121.63));
		addSnowPile(entities.snowPileSmall(newX + 64.91, newY + 122.29));
		addSnowPile(entities.snowPileTiny(newX + 71.06, newY + 70.04));
		addSnowPile(entities.snowPileTiny(newX + 64.25, newY + 77.88));
		addSnowPile(entities.snowPileTiny(newX + 44.41, newY + 76.17));
		addSnowPile(entities.snowPileTiny(newX + 51.28, newY + 69));
		addSnowPile(entities.snowPileTiny(newX + 74.56, newY + 83.79));
		addSnowPile(entities.snowPileTinier(newX + 64.72, newY + 78.29));
		addSnowPile(entities.snowPileTinier(newX + 67.31, newY + 71.04));
		addSnowPile(entities.snowPileTinier(newX + 60.56, newY + 69.21));
		addSnowPile(entities.snowPileTinier(newX + 51.44, newY + 58.875));
		addSnowPile(entities.snowPileTinier(newX + 74.19, newY + 84.25));
		addSnowPile(entities.snowPileTiny(newX + 49.75, newY + 87));
		addSnowPile(entities.snowPileTiny(newX + 77.31, newY + 100.83));
		addSnowPile(entities.snowPileTiny(newX + 76.8125, newY + 128.5));
		addSnowPile(entities.snowPileTiny(newX + 74.25, newY + 106.83));
		addSnowPile(entities.snowPileTinier(newX + 76.22, newY + 118.58));
		addSnowPile(entities.snowPileTinier(newX + 73.75, newY + 107));
		addSnowPile(entities.snowPileTinier(newX + 75.63, newY + 95.92));
		addSnowPile(entities.snowPileTiny(newX + 62.28, newY + 121.96));
		addSnowPile(entities.snowPileTinier(newX + 62.91, newY + 122.42));
		addSnowPile(entities.snowPileTinier(newX + 86.19, newY + 147.25));
		addSnowPile(entities.snowPileTinier(newX + 78, newY + 121.54));
		addSnowPile(entities.snowPileTiny(newX + 85.8125, newY + 130.375));
		addSnowPile(entities.snowPileTiny(newX + 72.44, newY + 156.25));
		addSnowPile(entities.snowPileTiny(newX + 104.875, newY + 150.292));
		addSnowPile(entities.snowPileTiny(newX + 112.34, newY + 152.42));
		addSnowPile(entities.snowPileTiny(newX + 93.28, newY + 110.67));
		addSnowPile(entities.snowPileTiny(newX + 101.78125, newY + 126.459));
		addSnowPile(entities.snowPileTinier(newX + 103.75, newY + 122.96));
		addSnowPile(entities.snowPileTinier(newX + 93.72, newY + 111));
		addSnowPile(entities.snowPileTiny(newX + 116.81, newY + 97.13));
		addSnowPile(entities.snowPileTiny(newX + 110.28, newY + 91.79));
		addSnowPile(entities.snowPileTiny(newX + 115.125, newY + 79.25));
		addSnowPile(entities.snowPileTinier(newX + 116.16, newY + 81.33));
		addSnowPile(entities.snowPileTinier(newX + 123, newY + 83.42));
		addSnowPile(entities.snowPileTinier(newX + 116.66, newY + 45.96));
		addSnowPile(entities.snowPileTinier(newX + 140.84, newY + 85.33));
		addSnowPile(entities.snowPileTiny(newX + 138.75, newY + 98.96));
		addSnowPile(entities.snowPileTinier(newX + 139.09, newY + 98.79));
		addSnowPile(entities.snowPileTiny(newX + 147.3125, newY + 100.542));
		addSnowPile(entities.snowPileTinier(newX + 147.34, newY + 98.58));
		addSnowPile(entities.snowPileTinier(newX + 144.66, newY + 106.79));
		addSnowPile(entities.snowPileTiny(newX + 157.09375, newY + 150));
		addSnowPile(entities.snowPileTiny(newX + 141.09, newY + 144.63));
		addSnowPile(entities.snowPileTinier(newX + 149.63, newY + 138.88));
		addSnowPile(entities.snowPileTinier(newX + 140.63, newY + 145));
		addSnowPile(entities.snowPileTiny(newX + 89.34375, newY + 158.25));
		addSnowPile(entities.snowPileTiny(newX + 94.34, newY + 139.96));
		addSnowPile(entities.snowPileTinier(newX + 82.88, newY + 56.88));
		addSnowPile(entities.snowPileTiny(newX + 85.84, newY + 56.54));
		addSnowPile(entities.snowPileTinier(newX + 85.31, newY + 57.13));
		addSnowPile(entities.snowPileTiny(newX + 66.91, newY + 82.79));
		addSnowPile(entities.snowPileTinier(newX + 66.47, newY + 83.21));
		addSnowPile(entities.snowPileTinier(newX + 65.38, newY + 82.92));
		addSnowPile(entities.snowPileTinier(newX + 68.75, newY + 112.17));
		addSnowPile(entities.snowPileTinier(newX + 54.13, newY + 133.38));
		addSnowPile(entities.snowPileTinier(newX + 84.44, newY + 152.42));
		addSnowPile(entities.snowPileTiny(newX + 90.28125, newY + 143.125));
		addSnowPile(entities.snowPileTiny(newX + 55.71875, newY + 142.959));
		addSnowPile(entities.snowPileTinier(newX + 86.97, newY + 152.38));
		addSnowPile(entities.snowPileTinier(newX + 105.84, newY + 85.96));
		addSnowPile(entities.snowPileTiny(newX + 106.53, newY + 86.29));
		addSnowPile(entities.snowPileTinier(newX + 107.91, newY + 86.42));
		addSnowPile(entities.snowPileTinier(newX + 155.66, newY + 61.17));
		addSnowPile(entities.snowPileTiny(newX + 157.47, newY + 60.42));
		addSnowPile(entities.snowPileTinier(newX + 157.72, newY + 60.21));
		addSnowPile(entities.snowPileTinier(newX + 116.22, newY + 46.42));
		addSnowPile(entities.snowPileBig(newX + 94.25, newY + 68.75));
		addSnowPile(entities.snowPileMedium(newX + 73.56, newY + 43.42));
		addSnowPile(entities.snowPileMedium(newX + 52.75, newY + 38.46));
		addSnowPile(entities.snowPileTiny(newX + 48.69, newY + 30.38));
		addSnowPile(entities.snowPileTiny(newX + 53.22, newY + 39.46));
		addSnowPile(entities.snowPileTiny(newX + 60.19, newY + 34.79));
		addSnowPile(entities.snowPileSmall(newX + 79.28, newY + 36.792));
		addSnowPile(entities.snowPileTiny(newX + 97.88, newY + 22.29));
		addSnowPile(entities.snowPileSmall(newX + 106.94, newY + 43));
		addSnowPile(entities.snowPileMedium(newX + 117.6875, newY + 24.375));
		addSnowPile(entities.snowPileSmall(newX + 118.625, newY + 25));
		addSnowPile(entities.snowPileMedium(newX + 142.375, newY + 25.75));
		addSnowPile(entities.snowPileBig(newX + 144.03125, newY + 24.75));
		addSnowPile(entities.snowPileBig(newX + 134.91, newY + 4.46));
		addSnowPile(entities.snowPileSmall(newX + 120.56, newY + 7.88));
		addSnowPile(entities.snowPileSmall(newX + 155.88, newY + 55.21));
		addSnowPile(entities.snowPileSmall(newX + 154.4375, newY + 120.84));
		addSnowPile(entities.snowPileSmall(newX + 148.59375, newY + 155.875));
		addSnowPile(entities.snowPileMedium(newX + 141.0625, newY + 148.375));
		addSnowPile(entities.snowPileMedium(newX + 59.40625, newY + 147.5));
		addSnowPile(entities.snowPileBig(newX + 36.41, newY + 149.33));
		addSnowPile(entities.snowPileMedium(newX + 37.31, newY + 150.63));
		addSnowPile(entities.snowPileMedium(newX + 15.65625, newY + 141.625));
		addSnowPile(entities.snowPileSmall(newX + 7.59375, newY + 142));
		addSnowPile(entities.snowPileSmall(newX + 1.53125, newY + 154.5));
		addSnowPile(entities.snowPileMedium(newX + 4.19, newY + 113.96));
		addSnowPile(entities.snowPileSmall(newX + 4.97, newY + 115.08));
		addSnowPile(entities.snowPileSmall(newX + 29.34, newY + 103.25));
		addSnowPile(entities.snowPileMedium(newX + 25.66, newY + 89));
		addSnowPile(entities.snowPileSmall(newX + 26.91, newY + 89.88));
		addSnowPile(entities.snowPileSmall(newX + 10.96875, newY + 59.375));
		addSnowPile(entities.snowPileMedium(newX + 15.81, newY + 53.46));
		// ! misc season WINTER
		add(entities.drownedChar1Winter(38.40625, 158.375));
	} else if (isSpring) {
		//snowpatches
		add(entities.snowpatch1(newX + 51, newY + 27));
		add(entities.snowpatch1(newX + 3, newY + 22));
		add(entities.snowpatch2(newX + 11, newY + 13));
		add(entities.snowpatch2(newX + 29, newY + 33));
		add(entities.snowpatch2(newX + 58, newY + 42));
		add(entities.snowpatch3(newX + 63, newY + 47));
		add(entities.snowpatch5(newX + 56, newY + 12));
		add(entities.snowpatch5(newX + 78, newY + 14));
		add(entities.snowpatch5(newX + 69, newY + 31));
		add(entities.snowpatch3(newX + 91, newY + 63));
		add(entities.snowpatch4a(newX + 106, newY + 60));
		add(entities.snowpatch4b(newX + 106, newY + 62));
		add(entities.snowpatch6a(newX + 89, newY + 84));
		add(entities.snowpatch6b(newX + 88, newY + 86));
		add(entities.snowpatch7a(newX + 82, newY + 103));
		add(entities.snowpatch7b(newX + 82, newY + 105));
		add(entities.snowpatch7c(newX + 83, newY + 107));
		add(entities.snowpatch5(newX + 21, newY + 84));
		add(entities.snowpatch5(newX + 8, newY + 100));
		add(entities.snowpatch5(newX + 17, newY + 141));
		add(entities.snowpatch5(newX + 67, newY + 58));
		add(entities.snowpatch1(newX + 47, newY + 64));
		add(entities.snowpatch1(newX + 63, newY + 115));
		add(entities.snowpatch1(newX + 70, newY + 143));
		add(entities.snowpatch1(newX + 135, newY + 107));
		add(entities.snowpatch1(newX + 152, newY + 147));
		add(entities.snowpatch2(newX + 110, newY + 146));
		add(entities.snowpatch2(newX + 134, newY + 114));
		add(entities.snowpatch2(newX + 150, newY + 72));
		add(entities.snowpatch2(newX + 136, newY + 33));
		add(entities.snowpatch2(newX + 120, newY + 42));
		add(entities.snowpatch2(newX + 99, newY + 33));
		add(entities.snowpatch3(newX + 22, newY + 59));
		add(entities.snowpatch3(newX + 20, newY + 109));
		add(entities.snowpatch3(newX + 45, newY + 153));
		add(entities.snowpatch3(newX + 92, newY + 133));
		add(entities.snowpatch3(newX + 125, newY + 95));
		add(entities.snowpatch4a(newX + 151, newY + 81));
		add(entities.snowpatch4b(newX + 151, newY + 83));
		add(entities.snowpatch4b(newX + 39, newY + 98));
		add(entities.snowpatch4a(newX + 39, newY + 96));
		add(entities.snowpatch4a(newX + 45, newY + 45));
		add(entities.snowpatch4b(newX + 45, newY + 47));
		add(entities.snowpatch5(newX + 42, newY + 66));
		add(entities.snowpatch5(newX + 30, newY + 79));
		add(entities.snowpatch5(newX + 5, newY + 117));
		add(entities.snowpatch5(newX + 88, newY + 132));
		add(entities.snowpatch5(newX + 152, newY + 133));
		add(entities.snowpatch5(newX + 153, newY + 101));
		add(entities.snowpatch5(newX + 150, newY + 64));
		add(entities.snowpatch5(newX + 116, newY + 40));
		add(entities.snowpatch5(newX + 130, newY + 2));
		add(entities.snowpatch5(newX + 88, newY + 45));
		add(entities.snowpatch6a(newX + 73, newY + 49));
		add(entities.snowpatch6b(newX + 72, newY + 51));
		add(entities.snowpatch6a(newX + 121, newY + 153));
		add(entities.snowpatch6b(newX + 120, newY + 155));
		add(entities.snowpatch7a(newX + 62, newY + 98));
		add(entities.snowpatch7b(newX + 62, newY + 100));
		add(entities.snowpatch7c(newX + 63, newY + 102));
		add(entities.snowpatch7c(newX + 25, newY + 125));
		add(entities.snowpatch7b(newX + 24, newY + 123));
		add(entities.snowpatch7a(newX + 24, newY + 121));
		add(entities.snowpatch8a(newX + 82, newY + 82));
		add(entities.snowpatch8b(newX + 82, newY + 84));
		add(entities.snowpatch8b(newX + 144, newY + 153));
		add(entities.snowpatch8a(newX + 144, newY + 151));
		add(entities.snowpatch8a(newX + 24, newY + 142));
		add(entities.snowpatch8b(newX + 24, newY + 144));
		add(entities.snowpatch8b(newX + 41, newY + 79));
		add(entities.snowpatch8a(newX + 41, newY + 77));
		add(entities.snowpatch9a(newX + 53, newY + 104));
		add(entities.snowpatch9b(newX + 53, newY + 106));
		add(entities.snowpatch9b(newX + 99, newY + 78));
		add(entities.snowpatch9a(newX + 99, newY + 76));
		add(entities.snowpatch9a(newX + 130, newY + 46));
		add(entities.snowpatch9b(newX + 130, newY + 48));
		add(entities.snowpatch9b(newX + 115, newY + 121));
		add(entities.snowpatch9a(newX + 115, newY + 119));
		add(entities.snowpatch10a(newX + 48, newY + 85));
		add(entities.snowpatch10b(newX + 48, newY + 88));
		add(entities.snowpatch10c(newX + 48, newY + 90));
		add(entities.snowpatch10c(newX + 42, newY + 118));
		add(entities.snowpatch10b(newX + 42, newY + 116));
		add(entities.snowpatch10a(newX + 42, newY + 113));
		add(entities.snowpatch10a(newX + 115, newY + 89));
		add(entities.snowpatch10b(newX + 115, newY + 92));
		add(entities.snowpatch10c(newX + 115, newY + 94));
		add(entities.snowpatch10c(newX + 140, newY + 93));
		add(entities.snowpatch10b(newX + 140, newY + 91));
		add(entities.snowpatch10a(newX + 140, newY + 88));

		// ! misc season NOT winter
		add(entities.drownedChar1(38.40625, 158.375));

		// small trees
		if (treesOn) {
			add(entities.trees1[0](newX + 51, newY + 69));
			add(entities.trees1[1](newX + 77, newY + 72));
			add(entities.trees1[2](newX + 93, newY + 67));
			add(entities.trees1[0](newX + 87.60, newY + 47));
			add(entities.trees2[0](newX + 71.78125, newY + 76));
			add(entities.trees2[1](newX + 94.80, newY + 94.60));
			add(entities.trees2[2](newX + 87, newY + 52.70));
			add(entities.trees3[2](newX + 87, newY + 45));
			add(entities.trees3[0](newX + 88.30, newY + 82));
			add(entities.trees3[2](newX + 95, newY + 94));
			add(entities.trees3[0](newX + 84, newY + 97));
			add(entities.trees3[1](newX + 74, newY + 83.80));
			add(entities.trees3[2](newX + 46, newY + 77));
		}
	} else {
		add(entities.drownedChar1(newX + 102.46875, newY + 155.75));

		// small trees
		if (treesOn) {
			add(entities.trees1[0](newX + 51, newY + 69));
			add(entities.trees1[1](newX + 77, newY + 72));
			add(entities.trees1[2](newX + 93, newY + 67));
			add(entities.trees1[0](newX + 87.60, newY + 47));
			add(entities.trees2[0](newX + 71.78125, newY + 76));
			add(entities.trees2[1](newX + 94.80, newY + 94.60));
			add(entities.trees2[2](newX + 87, newY + 52.70));
			add(entities.trees3[2](newX + 87, newY + 45));
			add(entities.trees3[0](newX + 88.30, newY + 82));
			add(entities.trees3[2](newX + 95, newY + 94));
			add(entities.trees3[0](newX + 84, newY + 97));
			add(entities.trees3[1](newX + 74, newY + 83.80));
			add(entities.trees3[2](newX + 46, newY + 77));
		}
	}

	/*const createEyes = (x: number, y: number) => {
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
	};*/

	if (isHalloween) {
		/*createAnimatedSkeleton(newX + 122.09, newY + 28.42, add);
		createEyes(newX + 82.563, newY + 113.5);
		add(entities.halloweenBannerBatsTall(newX + 39.96875, newY + 69.875));
		add(entities.halloweenBannerBloodwings(newX + 39.34375, newY + 41.625));
		add(entities.halloweenBannerJackos(newX + 34.65625, newY + 5.75));
		add(entities.halloweenBannerBloodwingsLow(newX + 20.375, newY + 14.75));

		add(entities.skeleton1Right(newX + 87.90625, newY + 104.84));
		add(entities.halloweenTrick(newX + 88.8125, newY + 104.875));
		add(entities.halloweenSan(newX + 90.59375, newY + 105.5));
		add(entities.bloodfloor2(newX + 90.28125, newY + 105.34));
		add(entities.satana1(newX + 47.78125, newY + 84));
		add(entities.satana2(newX + 51.53125, newY + 83.625));
		add(entities.satana3(newX + 50.1875, newY + 87.542));
		add(entities.satana4(newX + 52.875, newY + 87.167));
		add(entities.satana5(newX + 47.375, newY + 85.542));
		add(entities.satana6(newX + 49.6875, newY + 89.167));
		add(entities.satana7(newX + 45.9375, newY + 88.292));
		add(entities.cruxi1(newX + 50.46875, newY + 87.542));

		add(entities.bloodStatue(newX + 96.46875, newY + 119.875));
		add(entities.bloodStatue2(newX + 96.46875, newY + 119.875));
		add(entities.bloodStatueDrip(newX + 96.46875, newY + 119.875));

		add(entities.cartBody(newX + 144.84375, newY + 143.875));
		add(entities.cartBodyBack(newX + 144.84375, newY + 143.25));
		add(entities.skeletonCart(newX + 144.84375, newY + 143.875));
		add(entities.bloodStatuelunaFountain(newX + 96.46875, newY + 118.375));

		add(entities.jackoOn(newX + 155.219, newY + 91.958));*/

	} else {
		add(entities.deadPony(newX + 66, newY + 61));
		add(entities.lanternTrader(newX + copperCapsPos.x - 0.5, newY + copperCapsPos.y + 0.875));
		add(entities.rock2(newX + 50, newY + 87));
		spawnDeathGrip({
			points: [
				point(newX + 100, newY + 47),
				point(newX + 96, newY + 47.5),
				point(newX + 99, newY + 42),
				point(newX + 102, newY + 44),
			],
			map,
			world,
			presenceTime: () => SECOND * 1.75,
			reSpawnTime: () => random(MINUTE * 40, MINUTE * 70),
		});
		add(entities.bloodfloortriangle(newX + 98.5125, newY + 45.625));

	}

	if (isChristmas || isNewYears) {
		addDogDarkXmas(168.625, 15.5);
	} else {
		addDogDark(168.625, 15.5);
	}

	if (isChristmas || isNewYears) {
		add(entities.giftBig1NoCol(newX + 12.625, newY + 82.125));
		add(entities.xmasTreeTiny3(newX + 15.34375, newY + 82.875));
		add(entities.gift4(newX + 12.46875, newY + 82.8));
		add(entities.gift3(newX + 15.84375, newY + 82.209));

		add(entities.lightsourceCopperCaps(newX + 37.25, newY + 41.625));
		add(entities.lightsourceCopperCapsTree(newX + 36.28125, newY + 41.625));
		add(entities.powergenerator1(newX + 39.84375, newY + 41.042));
		add(entities.lightsourceNitro1(newX + 20.719, newY + 13.750));
		add(entities.lightsourceNitro2(newX + 17.90625, newY + 14.750));
		add(entities.lightsourceNitro3(newX + 17.78125, newY + 13.55));

		add(entities.xmasMeshuraUtility1(newX + 42.0625, newY + 71));
		add(entities.xmasMeshuraUtility2(newX + 42.0625, newY + 71));
		add(entities.xmasMeshuraUtility3(newX + 42.0625, newY + 71));
		add(entities.xmasMeshuraUtility4(newX + 42.0625, newY + 71));
		add(entities.xmasMeshuraUtility5(newX + 42.0625, newY + 71));

		add(entities.xmasMeshuraTrader1(newX + 37, newY + 48));
		add(entities.xmasMeshuraTrader2(newX + 40, newY + 48));

		addSnowPile(entities.xmasDeadRanger(newX + 134.91, newY + 4.46));

		addSnowPile(entities.xmasMeshuraSaloonEntrance(newX + 38.875, newY + 70));

		addSnowPile(entities.xmasMeshuraWall1(newX + 31.21875, newY + 70));
		addSnowPile(entities.xmasMeshuraWall2(newX + 32.71875, newY + 70));
		addSnowPile(entities.xmasMeshuraWall1(newX + 34.25, newY + 70));
		addSnowPile(entities.xmasMeshuraWall2(newX + 36.21875, newY + 70));

		add(entities.xmasMeshuraDetailed(newX + 49, newY + 19.625));
		add(entities.xmasMeshuraDetailedLong(newX + 20.875, newY + 6.625));
		add(entities.xmasMeshuraDetailedLong(newX + 100, newY + 27.625));
		add(entities.xmasMeshuraDetailed(newX + 48, newY + 75));
		add(entities.xmasMeshuraDetailed(newX + 104.46875, newY + 100.584));
		add(entities.xmasMeshuraDetailedLong(newX + 46, newY + 53));
		add(entities.xmasMeshuraDetailedLong(newX + 65, newY + 71));
		add(entities.xmasMeshuraDetailedLong(newX + 86.43, newY + 100.58));
		add(entities.xmasMeshuraDetailedLong(newX + 64, newY + 76));
		add(entities.xmasMeshuraDetailedLong(newX + 55, newY + 76));
	}

	if (isNewYears) {
		add(entities.chemlightRed(newX + 62.094, newY + 71.708));
		add(entities.chemlightYellow(newX + 75.375, newY + 81.750));
		add(entities.chemlightGreen(newX + 88.594, newY + 89.5));
		add(entities.chemlightBlue(newX + 101.531, newY + 94.750));
		const giantX = 107;
		const giantY = 95;
		if (aiRefs.giantAi) {
			aiRefs.giantAi.destroy();
			aiRefs.giantAi = undefined;
		}
		const giantAi = new GiantAI(newX + giantX, newY + giantY, world, map, giantProps);
		aiRefs.giantAi = giantAi;
		add(entities.npcGrinchBag(newX + giantX - 0.625, newY + giantY - 0.25));
		add(entities.gift1(newX + giantX - 0.5625, newY + giantY + 0.25));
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

export function createMain2Map(world: World): ServerMap {
	const map = createServerMap('main2', MapType.None, 44, 36, TileType.Grass);

	map.flags |= MapFlags.EdibleGrass | MapFlags.EditableEntitiesFire | MapFlags.EnableMelee;
	map.tileChangeRange = 20;
	// spawns

	map.spawnArea = rect(newX + 73, newY + 33, 4, 2);

	map.spawns.set('harbor', rect(newX + 13.25, newY + 80, 1.5, 1));
	map.spawns.set('cave', rect(newX + 74, newY + 32.5, 2, 2));
	map.spawns.set('house', rect(newX + 131, newY + 16.5, 2, 0.75));
	map.spawns.set('mischouseinterior2exit', rect(newX + 146.75, newY + 140, 1, 1));
	map.spawns.set('mischouseinterior3exit', rect(newX + 87, newY + 144, 1, 1));
	map.spawns.set('shelter', rect(newX + 155.25, newY + 89, 2, 1));

	map.spawns.set('lake', rect(newX + 134, newY + 72, 2, 1));
	map.spawns.set('bridge', rect(newX + 107, newY + 37, 2, 2));
	map.spawns.set('forest', rect(newX + 105, newY + 91, 3, 3));
	map.spawns.set('graveyard', rect(newX + 146, newY + 101, 3, 3));
	map.spawns.set('pumpkins', rect(newX + 71, newY + 125, 3, 3));

	map.spawns.set('center', rect(newX + 74, newY + 74, 2, 2));
	map.spawns.set('topleft', rect(newX + 16, newY + 19, 2, 2));
	map.spawns.set('topright', rect(newX + 140, newY + 21, 2, 2));
	map.spawns.set('bottomleft', rect(newX + 7, newY + 150, 4, 2));
	map.spawns.set('bottomright', rect(newX + 154, newY + 140, 3, 3));

	map.spawns.set('barrels', rect(newX + 96, newY + 26, 2, 3));

	map.spawns.set('trader', rect(newX + 37, newY + 44, 2, 2));
	map.spawns.set('village', rect(newX + 140, newY + 21, 2, 2));
	map.spawns.set('raidcamp', rect(newX + 60, newY + 135, 3, 3));
	map.spawns.set('park', rect(newX + 90, newY + 119, 2, 4));
	map.spawns.set('saloon', rect(newX + 37.5, newY + 71.25, 2.75, 1));
	map.spawns.set('base', rect(newX + 91, newY + 5, 2, 1));
	map.spawns.set('tents', rect(newX + 119, newY + 95, 2, 1));
	map.spawns.set('river', rect(newX + 90, newY + 146, 1, 1));
	map.spawns.set('grip', rect(newX + 94, newY + 42, 1, 1));
	map.spawns.set('guns', rect(104, 26, 2, 1));
	map.spawns.set('town', rect(newX + 41, newY + 10, 5, 3));
	map.spawns.set('junk', rect(newX + 8, newY + 152, 2, 2));

	map.spawns.set('manhole1', rect(newX + 39.75, newY + 30.5, 2, 1.25));
	map.spawns.set('manhole-top', rect(newX + 67.84375, newY + 14.5, 2, 1.25));
	map.spawns.set('manhole-boat', rect(newX + 18.6875, newY + 91.75, 1, 0.75));
	map.spawns.set('manhole-bottomleft', rect(newX + 30, newY + 136.5, 2, 1.25));
	map.spawns.set('manhole-bottomright', rect(newX + 119.5, newY + 125.25, 2, 1.25));
	map.spawns.set('manhole-topright', rect(newX + 126.875, newY + 45.5, 2, 1.25));

	// npcs
	const npcs = [
		createNPCSihayhamo([
			point(newX + 24.5, newY + 16.6),
			point(newX + 25, newY + 19),
			point(newX + 20.52, newY + 18.6),
			point(newX + 24.67, newY + 23.1),
			point(newX + 18.94, newY + 22.79),
			point(newX + 21.17, newY + 22.77),
			point(newX + 23.38, newY + 20.04),
			point(newX + 19.89, newY + 19.38),
			point(newX + 17.88, newY + 16.75),
		], world),
		createNPCNitroExpress(102.625, 23, map, world),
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

	//trees
	if (treesOn) {
		add(entities.largeLeafedBush1(newX + 156.71875, newY + 120.417));
	}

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
		add(entities.collider3x1nofly(newX + 45.28125, newY + 64.75));
		add(entities.collider2x1nofly(newX + 47.46875, newY + 64.75));
		caveElevator(newX + 46, newY + 64, false, world, add);
		add(entities.testmap(newX + 47.34375, newY + 68.75));
		add(entities.ladderInteractible(newX + 47.25, newY + 67.125)).trigger = (_, client) => goToMap(world, client, 'secondmap');
		map.spawns.set('test', rect(newX + 47, newY + 70, 2.75, 1));
	}

	const qs1 = 39.4375;
	const qs2 = 8.125;
	tower(newX + 45 - qs1, newY + 22 - qs2, false, add);
	add(entities.towerladder(newX + 45.15625 - qs1, newY + 22.125 - qs2));
	add(entities.metalsheetA(newX + 43.375 - qs1, newY + 22.125 - qs2));
	add(entities.metalsheet1(newX + 43.40625 - qs1, newY + 22.125 - qs2));
	add(entities.metalsheet1(newX + 43.6875 - qs1, newY + 22.125 - qs2));
	add(entities.metalsheet1(newX + 43.96875 - qs1, newY + 22.125 - qs2));
	add(entities.metalsheet1(newX + 44.25 - qs1, newY + 22.125 - qs2));
	add(entities.metalsheet1(newX + 44.53125 - qs1, newY + 22.125 - qs2));
	add(entities.metalsheet1(newX + 44.8125 - qs1, newY + 22.125 - qs2));
	add(entities.metalsheetB(newX + 45.09375 - qs1, newY + 22.125 - qs2));
	add(entities.towerbarber(newX + 43.625 - qs1, newY + 20.542 - qs2));

	add(entities.ladderInteractible(newX + 5.71875, newY + 10.1)).trigger = (_, client) => teleportTo(client, newX + 6.078125, newY + 14.5625);
	add(entities.ladderInteractible(newX + 5.71875, newY + 13.4)).trigger = (_, client) => teleportTo(client, newX + 6.078125, newY + 9.5);

	// orchard / mine entrance

	// const mineClosed = add(entities.mineClosed(76.5, 23.08));
	// setEntityName(mineClosed, 'Mine Closed');
	//const mineEntrance = add(entities.mineEntrance(76.5, 23.08));
	//mineEntrance.interact = (_, client) => goToMap(world, client, 'cave');

	addWoodenFence(newX + 58, newY + 38, 1);
	addWoodenFence(newX + 62, newY + 38, 9);
	addWoodenFence(newX + 71, newY + 38, 1, false, true, true);
	addWoodenFence(newX + 71, newY + 39, 3);
	addWoodenFence(newX + 78, newY + 39, 3);
	addWoodenFence(newX + 81, newY + 27, 12, false, true, true);
	add(entities.lanternOn(newX + 77.97, newY + 36.42));
	add(entities.lanternOn(newX + 73.81, newY + 39.21));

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

	add(entities.pierMetal(newX + 6.0625, newY + 77.209 - 0.5));

	pierBridge(newX + 4.375 - 0.5, newY + 75.084 - 0.5, true, false, add);
	pierBridge(newX + 12.40625 - 0.5, newY + 75.209, false, true, add);
	add(entities.triggerBoat(newX + 13.9375, newY + 82.875)).trigger = (_, client) => goToMap(world, client, 'island');
	add(createSignWithText(newX + 16.3125, newY + 75.5, 'Party Island',
		`Hop on the boat to travel to an island, that is unique to your party`));

	add(createSignWithText(newX + 70.5, newY + 70.5, 'Ashes Town', '      Ashes Town\n[under construction]', entities.sign));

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
	toysLight(newX + 46.90625 + 26, newY + 54.25 - 24);
	//46.90625, 54.25

	const ket1 = 26;
	const ket2 = 24;
	const toys = add(entities.crate1A(newX + 46.65625 + ket1, newY + 54.75 - ket2));
	toys.interact = (_, client) => updateEntityOptions(client.pony, getNextToyOrExtra(client));
	setEntityName(toys, 'Toy stash');
	add(entities.graffitiToys(newX + 46.65625 + ket1, newY + 54.75 - ket2));
	add(entities.lightsourceCrate1(newX + 46.65625 + ket1, newY + 54.75 - ket2));
	add(entities.lightsourceCrate2(newX + 45.875 + ket1, newY + 53.75 - ket2));
	add(entities.powergenerator1(newX + 45.375 + ket1, newY + 54.334 - ket2));
	add(entities.skeleton1(newX + 44.375, newY + 54.75));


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

	add(entities.triggerManhole(newX + 68.78125 + tmX, newY + 16 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-top');
	if (isHalloween) {
		const manholeClosed1 = add(entities.manholeClosed(newX + 40.75, newY + 32));
		const manholeClosed2 = add(entities.manholeClosed(newX + 19.15625, newY + 93));
		const manholeClosed3 = add(entities.manholeClosed(newX + 31, newY + 138));
		const manholeClosed4 = add(entities.manholeClosed(newX + 120.5, newY + 127));
		const manholeClosed5 = add(entities.manholeClosed(newX + 127.8125, newY + 46.75));
		setEntityName(manholeClosed1, "Maybe there's another way in");
		setEntityName(manholeClosed2, "Maybe there's another way in");
		setEntityName(manholeClosed3, "Maybe there's another way in");
		setEntityName(manholeClosed4, "Maybe there's another way in");
		setEntityName(manholeClosed5, "Maybe there's another way in");
		add(entities.manholeGlow(newX + 68.78125, newY + 16));
		add(entities.manhole(newX + 68.78125, newY + 16));
		addRadiationParticles(newX + 68.96875, newY + 16.625);
		addRadiationParticle(newX + 69.375, newY + 16);
		addRadiationParticle(newX + 68.25, newY + 16.5);
		addRadiationParticle(newX + 68.625, newY + 17.5);
		addRadiationParticle(newX + 69.6875, newY + 17);
		addRadiationParticle(newX + 69.21875, newY + 17.375);
		addRadiationParticle(newX + 82.5625, newY + 21.25);
		addRadiationParticle(newX + 90.34375, newY + 28.75);
		addRadiationParticle(newX + 96.75, newY + 45.34);
		add(entities.bloodfloorGrip4(newX + 69.844, newY + 15.917));
		add(entities.bloodfloorGrip3(newX + 79.531, newY + 20.708));
		add(entities.bloodfloorGrip2(newX + 91.875, newY + 19.417));
		add(entities.bloodfloorGrip1(newX + 94.3125, newY + 38));

	} else {
		add(entities.manhole(newX + 40.75, newY + 32));
		add(entities.triggerManhole(newX + 40.75 + tmX, newY + 32 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance1');

		add(entities.manhole(newX + 68.78125, newY + 16));//top

		add(entities.manhole(newX + 19.15625, newY + 93));
		add(entities.triggerManhole(newX + 19.15625 + tmX, newY + 93 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-left');

		add(entities.manhole(newX + 31, newY + 138));
		add(entities.triggerManhole(newX + 31 + tmX, newY + 138 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-bottomleft');

		add(entities.manhole(newX + 120.5, newY + 127));
		add(entities.triggerManhole(newX + 120.5 + tmX, newY + 127 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-bottomright');

		add(entities.manhole(newX + 127.8125, newY + 46.75));
		add(entities.triggerManhole(newX + 127.8125 + tmX, newY + 46.75 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-topright');
	}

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

	add(entities.utilityWire4(newX + 50.844, newY + 44.959));
	add(entities.utilitypoleBaseLong1(newX + 52, newY + 45));
	add(entities.utilitypoleElectro(newX + 52, newY + 45));
	add(entities.trigger2x2(newX + 52, newY + 45));
	utilityPoleWire1(newX + 52, newY + 45);
	add(entities.powergenerator1(newX + 50.71875, newY + 45.17));
	add(entities.utilitypoleBaseLong2(newX + 67, newY + 45));
	add(entities.utilitypoleElectro(newX + 67, newY + 45));
	add(entities.trigger2x2(newX + 67, newY + 45));
	utilityPoleWire1(newX + 67, newY + 45);
	add(entities.utilitypoleBaseLong2(newX + 82, newY + 45));
	add(entities.utilitypoleElectro(newX + 82, newY + 45));
	add(entities.trigger2x2(newX + 82, newY + 45));
	utilityPoleWire2(newX + 82, newY + 45);
	add(entities.utilityWire3(newX + 84.90625, newY + 44.917));
	add(entities.utilityWire4(newX + 95.875, newY + 44.959));
	add(entities.utilitypoleBaseLong1(newX + 97, newY + 45));
	add(entities.utilitypoleElectro(newX + 97, newY + 45));
	add(entities.trigger2x2(newX + 97, newY + 45));
	utilityPoleWire1(newX + 97, newY + 45);
	add(entities.utilitypoleBaseLong2(newX + 112, newY + 45));
	add(entities.utilitypoleElectro(newX + 112, newY + 45));
	add(entities.trigger2x2(newX + 112, newY + 45));
	utilityPoleWire1(newX + 112, newY + 45);
	add(entities.utilitypoleBaseLong1(newX + 127, newY + 45));
	add(entities.utilitypoleElectro(newX + 127, newY + 45));
	add(entities.trigger2x2(newX + 127, newY + 45));
	add(entities.utilityWire3(newX + 129.9375, newY + 44.917));
	add(entities.polebroken(newX + 142, newY + 45));
	add(entities.utilityWire4(newX + 155.875, newY + 44.959));
	add(entities.utilitypoleBaseLong1(newX + 157, newY + 45));
	add(entities.utilitypoleElectro(newX + 157, newY + 45));
	add(entities.trigger2x2(newX + 157, newY + 45));

	add(entities.utilitypoleBaseLong1(newX + 127, newY + 15));
	add(entities.utilitypoleElectro(newX + 127, newY + 15));
	add(entities.trigger2x2(newX + 127, newY + 15));
	add(entities.utilityWireHouse(newX + 127.75, newY + 15.584));
	add(entities.utilityWireHouse2(newX + 127.78125, newY + 14.459));
	add(entities.utilitypoleBaseLong2(newX + 127, newY + 30));
	add(entities.utilitypoleElectro(newX + 127, newY + 30));
	add(entities.trigger2x2(newX + 127, newY + 30));
	utilityPoleWireDown(newX + 126.219, newY + 41.375, false);
	add(entities.utilityWireShadow3(newX + 126.1875, newY + 44.792));
	utilityPoleWireDown(newX + 126.219, newY + 33.875, false);
	utilityPoleWireDown(newX + 126.219, newY + 26.375, true);
	utilityPoleWireDown(newX + 126.219, newY + 18.875, true);
	utilityPoleWireDown(newX + 127.78125, newY + 41.375, false);
	add(entities.utilityWireShadow3(newX + 127.75, newY + 44.792));
	utilityPoleWireDown(newX + 127.78125, newY + 33.875, false);
	utilityPoleWireDown(newX + 127.78125, newY + 26.375, true);
	utilityPoleWireDown(newX + 127.78125, newY + 18.875, true);

	add(entities.utilitypoleElectroShadow(newX + 51, newY + 44.25));
	add(entities.utilitypoleElectroShadow(newX + 81, newY + 44.25));
	add(entities.utilitypoleElectroShadow(newX + 96, newY + 44.25));
	add(entities.utilitypoleElectroShadow(newX + 111, newY + 44.25));
	add(entities.utilitypoleElectroShadow(newX + 126, newY + 44.25));
	add(entities.utilitypoleElectroShadow(newX + 126, newY + 29.25));
	add(entities.utilitypoleElectroShadow(newX + 126, newY + 14.25));
	add(entities.utilitypoleElectroShadow(newX + 156, newY + 44.25));

	//saloon
	const saloon2 = (x: number, y: number) => {
		const top = 30;
		const kek = 60;
		add(entities.saloonLogoLightBlue(newX + top + 5.250, newY + kek + 4.583));
		add(entities.saloonLogoLightBlue(newX + top + 5.469, newY + kek + 5.833));
		add(entities.saloonLogoLightBlue(newX + top + 1.844, newY + kek + 4.458));
		add(entities.saloonLogoLightGreen(newX + top + 6.531, newY + kek + 6.042));
		add(entities.saloonLogoLightGreen(newX + top + 3.531, newY + kek + 4.667));
		add(entities.saloonLogoLightGreen(newX + top + 1.094, newY + kek + 4.333));
		add(entities.saloonLogoLightRed(newX + top + 6.7, newY + kek + 3.55));
		add(entities.saloonLogoLightRed(newX + top + 2.594, newY + kek + 4.583));
		add(entities.saloonLogoLightYellow(newX + top + 4.406, newY + kek + 4.708));
		add(entities.saloonLogoLightYellow(newX + top + 6, newY + kek + 4.333));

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

		add(entities.collider1x4nofly(newX + top + 11.250, newY + kek + 6.250));
		add(entities.collider4x2nofly(newX + top - 0.25, newY + kek + 4.250));
		add(entities.collider4x2nofly(newX + top + 3.750, newY + kek + 4.250));
		add(entities.collider4x2nofly(newX + top + 7.750, newY + kek + 4.250));
		add(entities.collider1x2nofly(newX + top + 11.250, newY + kek + 4.250));
		lockTiles(map, newX + top, newY + kek + 4, 12, 7);
	};
	saloon2(newX + 30.5, newY + 70);
	add(entities.triggerLadder(newX + 39, newY + 70.05)).trigger = (_, client) => goToMap(world, client, 'saloon', 'saloonMain');

	add(entities.powergenerator1(newX + 26.8125, newY + 67.625));
	add(entities.utilitypoleBaseLong1(newX + 28, newY + 68));
	add(entities.utilitypoleElectro(newX + 28, newY + 68));
	add(entities.trigger2x2(newX + 28, newY + 68));
	add(entities.utilityWire4(newX + 26.84375, newY + 67.2917));
	add(entities.utilityWire3(newX + 30.9375, newY + 67.917));
	add(entities.utilitypoleElectroShadow(newX + 66, newY + 44.250));
	add(entities.utilitypoleElectroShadow(newX + 27, newY + 67.25));

	add(entities.utilitypoleBase2(newX + 42, newY + 71));
	add(entities.utilitypoleMega(newX + 42, newY + 71));

	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: newX + 42,
			y: newY + 71,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: newX + 42,
			y: newY + 71,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.dummy,
			x: newX + 41.8125,
			y: newY + 70.792,
		},
		otherEntity: {
			entity: entities.utilitypoleLampShadow,
			x: newX + 41.8125,
			y: newY + 70.792,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.dummy,
			x: newX + 41.46875,
			y: newY + 70.5,
		},
		otherEntity: {
			entity: entities.utilitypoleMegaShadow,
			x: newX + 41.46875,
			y: newY + 70.5,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2EntranceNight,
			x: newX + 38.53125,
			y: newY + 70,
		},
		otherEntity: {
			entity: entities.buildingSaloon2EntranceDay,
			x: newX + 38.53125,
			y: newY + 70,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight1,
			x: newX + 30.40625,
			y: newY + 70.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay1,
			x: newX + 30.40625,
			y: newY + 70.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight2,
			x: newX + 33.1875,
			y: newY + 70.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay2,
			x: newX + 33.1875,
			y: newY + 70.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight3,
			x: newX + 35.96875,
			y: newY + 70.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay3,
			x: newX + 35.96875,
			y: newY + 70.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight4,
			x: newX + 38.75,
			y: newY + 70.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay4,
			x: newX + 38.75,
			y: newY + 70.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	//windows
	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: newX + 31.71875,
			y: newY + 68.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: newX + 31.71875,
			y: newY + 68.67,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: newX + 33.21875,
			y: newY + 68.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: newX + 33.21875,
			y: newY + 68.67,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: newX + 34.75,
			y: newY + 68.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: newX + 34.75,
			y: newY + 68.67,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: newX + 36.71875,
			y: newY + 68.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: newX + 36.71875,
			y: newY + 68.67,
		}
	}, world, map, (_delta, time) => isNight(time));
	//door
	cycleEntity({
		entity: {
			entity: entities.saloonLightsDoor,
			x: newX + 39,
			y: newY + 69,
		},
		otherEntity: {
			entity: entities.dummy,
			x: newX + 39,
			y: newY + 69,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.dummy,
			x: newX + 38.53125,
			y: newY + 70,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDoor,
			x: newX + 38.53125,
			y: newY + 70,
		}
	}, world, map, (_delta, time) => isNight(time));

	//guardpost base
	add(entities.stopSignStanding(newX + 94.6875, newY + 29.75));
	addWire(newX + 76.75, newY + 0, 7, false);
	addCat(newX + 66.5, newY + 71);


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
	fence1a(newX + 152.125, newY + 137.875);

	house2(newX + 145.5625, newY + 138.125, add);
	add(entities.mm2homefront(newX + 146.5625, newY + 139.125));
	add(entities.mm2window(newX + 150.15625, newY + 138.125));
	add(entities.mm2broke3(newX + 151.4375, newY + 138.125));
	add(entities.mm2broke1(newX + 149.46875, newY + 138.125));
	add(entities.triggerLadder(newX + 147.3125, newY + 139.3)).trigger = (_, client) => goToMap(world, client, 'mischouseinterior2');
	add(entities.trashcontainer1(newX + 151.4375, newY + 139));


	//dock
	const jjd = 2.59375;
	add(entities.buildingDockPlank1(newX + 8 - jjd, newY + 68));
	add(entities.buildingDockPlank1(newX + 8.28125 - jjd, newY + 68));
	add(entities.buildingDockPlank2(newX + 8.5625 - jjd, newY + 68));
	add(entities.buildingDockPlank4(newX + 8.84375 - jjd, newY + 68));
	add(entities.buildingDockPlank1(newX + 9.125 - jjd, newY + 68));
	add(entities.buildingDockPlank3(newX + 9.40625 - jjd, newY + 68));
	add(entities.buildingDockPlank2(newX + 9.6875 - jjd, newY + 68));
	add(entities.buildingDockPlank4(newX + 9.96875 - jjd, newY + 68));
	add(entities.buildingDockPlank3(newX + 10.25 - jjd, newY + 68));
	add(entities.buildingDockPlank1(newX + 10.53125 - jjd, newY + 68));
	add(entities.buildingDockPlank1(newX + 10.8125 - jjd, newY + 68));
	add(entities.buildingDockPlank3(newX + 11.09375 - jjd, newY + 68));
	add(entities.buildingDockPlank2(newX + 11.375 - jjd, newY + 68));
	add(entities.buildingDockPlank4(newX + 11.65625 - jjd, newY + 68));
	add(entities.buildingDockPlank3(newX + 11.9375 - jjd, newY + 68));
	add(entities.buildingDockPlank2(newX + 12.21875 - jjd, newY + 68));
	add(entities.buildingDockPlank1(newX + 12.5 - jjd, newY + 68));
	add(entities.buildingDockPlank2(newX + 12.78125 - jjd, newY + 68));
	add(entities.buildingDockPlank4(newX + 13.0625 - jjd, newY + 68));
	add(entities.buildingDock(newX + 10.4375 - jjd, newY + 68));
	add(entities.buildingDockNaves(newX + 10.4375 - jjd, newY + 69));
	const buildingDockSign1 = add(entities.buildingDockSign(newX + 13.1875 - jjd, newY + 68));
	setEntityName(buildingDockSign1, 'Boat rentals ');
	add(entities.boards1B(newX + 9.78125 - jjd, newY + 68));


	//goes around village
	add(convertToKillable(createRadroach([
		point(newX + 133.75, newY + 6.38),
		point(newX + 131.81, newY + 5.29),
	]), map, world, 40, entities.radroachDeath));

	//houses


	caveElevator(newX + 73.53125, newY + 27.125, false, world, add);
	lockTiles(map, newX + 72, newY + 28, 6, 5);
	add(entities.caveEDoor(newX + 76.40625, newY + 30.375));


	add(entities.spritebotDead1(newX + 67.625, newY + 156.5));
	add(entities.spritebotDead2(newX + 67.625, newY + 156.125));

	add(entities.collider3x1nofly(newX + 72.8125, newY + 28));
	add(entities.collider105x1nofly(newX + 75.5, newY + 28));
	//add(entities.collider3x1nofly(75, 25.375));
	//add(entities.collider2x1nofly(77.15625, 25.375));
	add(entities.caveEOutside(newX + 72.84375, newY + 28.375));
	add(entities.caveEOutside2(newX + 73.4375, newY + 31.05));

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	function shelter(x: number, y: number) {
		add(entities.shelterEntrance(x, y));
		lockTiles(map, x - 1, y - 1, 5, 4);
	}
	shelter(newX + 155.15625, newY + 90.0417);
	add(entities.triggerManhole(newX + 156.09375, newY + 90.625)).trigger = (_, client) => goToMap(world, client, 'shelter1', 'shelter');

	spawnGhoul({
		points: [
			point(newX + 141.96875, newY + 102.75),
			point(newX + 135.15625, newY + 141.75),
			point(newX + 149, newY + 110),
			point(newX + 89.1875, newY + 98),
			point(newX + 90.53125, newY + 123),
			point(newX + 61, newY + 104),
			point(newX + 15, newY + 107),
			point(newX + 20, newY + 139),
			point(newX + 50.46875, newY + 87.55),
			point(newX + 92, newY + 135),
			point(newX + 147.4375, newY + 86),
			point(newX + 137.03125, newY + 41),
			point(newX + 132, newY + 7),
			point(newX + 64.5, newY + 13),
		],
		map,
		world,
		presenceTime: () => SECOND * 1.75,
		reSpawnTime: () => random(MINUTE * 40, MINUTE * 70),
	});
	//tpfixes
	add(entities.trigger3x1(newX + 132, newY + 16.375));
	add(entities.trigger15x1(newX + 87.375, newY + 144));
	add(entities.trigger15x1(newX + 147.125, newY + 140));
	add(entities.trigger4x4(newX + 72.5, newY + 31.5));
	add(entities.trigger1x4(newX + 76.5, newY + 31.5));
	add(entities.trigger3x2(newX + 38.875, newY + 70.5));
	add(entities.trigger3x3(newX + 31, newY + 135));
	add(entities.trigger3x3(newX + 40.75, newY + 29.25));
	add(entities.trigger3x3(newX + 68.75, newY + 13));
	add(entities.trigger2x2(newX + 19.25, newY + 91.75));
	add(entities.trigger3x3(newX + 120.5, newY + 124));
	add(entities.trigger3x3(newX + 127.875, newY + 44));
	add(entities.trigger3x2(newX + 81.25, newY + 20));
	add(entities.trigger3x2(newX + 93, newY + 20));
	add(entities.trigger3x2(newX + 90.75, newY + 24.5));
	add(entities.trigger2x1(newX + 137.75, newY + 28));
	add(entities.trigger2x2(newX + 38.5, newY + 47.5));

	add(entities.trigger4x4(newX + 9, newY + 4));
	add(entities.trigger4x3(newX + 9, newY + 8));


	//aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
	//!test
	addStoneWall(1, 1, 1);
	grave(1, 1, false, add);
	woodenbridge(1, 1, add);
	house5(1, 1, add);
	house6(1, 1, add);
	cargo(1, 1, false, 1, false, 2, add);
	add(entities.mug1Tall2(1, 1)).interact = createCoolDownGive(entities.mug1.type);
	addTree(1, 1, 8, false, isHalloween);

	tentTriangle(100, 200, 'brown', 'down', add);
	tentTriangle(105, 200, 'brown', 'up', add);
	tentTriangle(100, 210, 'green', 'down', add);
	tentTriangle(105, 210, 'green', 'up', add);
	tentTriangle(100, 220, 'blue', 'down', add);
	tentTriangle(105, 220, 'blue', 'up', add);

	tentSquare(120, 200, 'brown', true, add);
	tentSquare(125, 200, 'brown', false, add);
	tentSquare(120, 210, 'green', true, add);
	tentSquare(125, 210, 'green', false, add);
	tentSquare(120, 220, 'blue', true, add);
	tentSquare(125, 220, 'blue', false, add);

	add(entities.tent2topBlue(144.000, 210.000));
	add(entities.tent2doorBlue(139.000, 210.000));
	add(entities.tent2wallBlue(139.000, 206.500));

	add(entities.fencemetalleft(40, 142.5));
	add(entities.fencemetalright(43, 142.5));
	add(entities.fencemetalcenter1(45, 142.5));
	add(entities.fencemetalstick(49, 142.5));
	add(entities.fencemetalstick(51, 142.5));
	add(entities.fencemetalcenter1(45, 154.5));
	add(entities.fencemetalcenter1(47, 154.5));
	add(entities.fencemetalleft(44, 154.5));
	add(entities.fencemetalright(49, 154.5));
	add(entities.fencemetalstick(49, 152.5));
	add(entities.fencemetalstick(44, 152.5));
	add(entities.fencemetalwire(49, 155.5));
	add(entities.fencemetalstick(53, 142.5));
	add(entities.fencemetalwire(53, 145.5));
	add(entities.fencemetalwire(53, 146.5));

	add(entities.fencemetalwire(55, 145.5));
	add(entities.fencemetalwire(55, 146.5));
	add(entities.fencemetalwire(55, 147.5));
	add(entities.fencemetalwire(55, 148.5));

	add(entities.fencemetalstick(53, 144.5));
	add(entities.fencemetalstick(55, 142.5));
	add(entities.fencemetalstick(55, 146.5));
	add(entities.fencemetalwire(55, 147.5));
	add(entities.fencemetalwire(43, 151.5));
	add(entities.fencemetalwire(44, 155.5));

	add(entities.fencemetalleft(41, 131.5));
	add(entities.fencemetalright(41, 133.5));

	// ! river camp
	woodenbridge(114, 109, add);
	house3(90, 111.5, 2, false, true, true, add);
	house5(110, 123, add);
	house4(121, 105, add);
	add(entities.sofa2(124.34375, 105.5));
	tentTriangle(142.5, 98, 'brown', 'down', add);
	tentTriangle(121, 123, 'blue', 'down', add);

	//! military base
	add(entities.fencemetalleft(6, 40.5));
	add(entities.fencemetalleft(37, 48.5));
	add(entities.fencemetalleft(46, 21.5));
	add(entities.fencemetalright(67, 21.5));
	add(entities.fencemetalright(37, 40.5));
	add(entities.fencemetalright(40, 48.5));
	add(entities.fencemetalcenter1(49, 21.5));
	add(entities.fencemetalcenter1(51, 21.5));
	add(entities.fencemetalcenter1(53, 21.5));
	add(entities.fencemetalcenter1(55, 21.5));
	add(entities.fencemetalcenter1(57, 21.5));
	add(entities.fencemetalcenterhole(59, 21.5));
	add(entities.fencemetalcenter1(61, 21.5));
	add(entities.fencemetalcenter1(63, 21.5));
	add(entities.fencemetalcenter1(65, 21.5));
	add(entities.fencemetalcenter1(7, 40.5));
	add(entities.fencemetalcenter1(9, 40.5));
	add(entities.fencemetalcenter1(11, 40.5));
	add(entities.fencemetalcenter1(13, 40.5));
	add(entities.fencemetalcenter1(15, 40.5));
	add(entities.fencemetalcenter1(17, 40.5));
	add(entities.fencemetalcenter1(19, 40.5));
	add(entities.fencemetalcenter1(21, 40.5));
	add(entities.fencemetalcenter1(23, 40.5));
	add(entities.fencemetalcenter1(25, 40.5));
	add(entities.fencemetalcenter1(27, 40.5));
	add(entities.fencemetalcenter1(29, 40.5));
	add(entities.fencemetalcenter1(31, 40.5));
	add(entities.fencemetalcenter1(38, 48.5));
	add(entities.fencemetalcenter1(33, 40.5));
	add(entities.fencemetalcenter1(35, 40.5));
	add(entities.fencemetalstick(37, 27.5));
	add(entities.fencemetalstick(37, 11.5));
	add(entities.fencemetalright(46, 48.5));
	add(entities.fencemetalleft(45, 48.5));
	add(entities.fencemetalcenter1(47, 21.5));
	placeInColumn(37, 30.5, 21, 1, entities.fencemetalwire, add);
	placeInColumn(46, 24.5, 27, 1, entities.fencemetalwire, add);
	placeInColumn(6, 2.5, 41, 1, entities.fencemetalwire, add);
	placeInColumn(67, 6.5, 18, 1, entities.fencemetalwire, add);
	placeInColumn(37, 6, 9, 1, entities.fencemetalwire, add);

	barracks(11, 6.5, add);
	barracks(18, 6.5, add);
	barracks(11, 16.5, add);
	barracks(18, 16.5, add);
	barracks(11, 26.5, add);
	barracks(18, 26.5, add);

	add(entities.guardpost1(39.344, 43));
	add(entities.guardpostBlock(40.313, 45));
	add(entities.guardpost2(39.344, 41));
	add(entities.guardpost3(39.344, 43));

	add(entities.crateEnclave(32.875, 21.125));
	add(entities.crateEnclave(12.344, 7.5));
	add(entities.crateEnclave(34.875, 9.750));
	add(entities.crateEnclaveTall(35, 9.750));
	add(entities.crate1A(36.9375, 10.417));
	add(entities.crate1A(30, 21.5));
	add(entities.crate1A(16.625, 18.208));
	add(entities.crate1A(13.969, 5.333));
	add(entities.crate1BTall(14.094, 6.125));
	add(entities.crate2A(14.156, 6.042));
	add(entities.crate2B(19.250, 17.458));
	add(entities.crate3BSide(15.156, 13.708));
	add(entities.crate3ASide(13.781, 14.667));
	add(entities.crate3ASideTall(15.250, 13.875));
	add(entities.crateCover4(16.625, 18.208));
	add(entities.crate1A(7.219, 21.875));
	add(entities.crate1BTall(7.406, 22.208));
	add(entities.crate1B(7.125, 23.375));
	add(entities.crate3ASide(6.875, 20.250));
	add(entities.crate1A(8.1875, 23.042));
	add(entities.crate2B(7.938, 23.917));
	add(entities.crateCover1(8.1875, 23.042));
	add(entities.crateCover3(7.125, 23.375));
	add(entities.crate1B(36.78125, 8.75));
	add(entities.crate1ATall2(36.875, 10.5));
	add(entities.crate3BSide(36.96875, 11.417));
	add(entities.crateCover4Tall2(36.875, 10.5));
	add(entities.crateCover2(36.78125, 8.75));

	add(entities.buildingDock1(26, 9));
	add(entities.buildingDock1(33, 9));

	tower(29, 53, false, add);
	tower(9, 39, false, add);
	add(entities.towerlamp(8.656, 35.667));
	antennae(31.21875, 22.5, true, true, add);
	antennae(66, 12, false, false, add);

	add(entities.newCargoGreenHTall(33.15625, 39.67));
	add(entities.newCargoBrownH(30.469, 39.375));
	add(entities.newCargoBlueV(35.8125, 39));
	add(entities.newCargoBrownH(33.96875, 20));
	add(entities.newCargoRedV(65.6875, 20.5));
	add(entities.newCargoGreenHTall(33.656, 20));
	add(entities.newCargoRedV(28, 23));
	add(entities.newCargoYellowVTall(28.250, 23));

	add(entities.hedgehog(44.875, 46.333));
	add(entities.hedgehog(41.938, 54.292));
	add(entities.hedgehog(46.156, 62));
	add(entities.hedgehog(41.156, 65));
	add(entities.roadblock1(45.125, 45.083));
	add(entities.roadblock1(42.313, 55.417));
	add(entities.roadblock1(45.125, 67.583));

	//! dock
	add(entities.fencemetalleft(30, 176.5));
	add(entities.fencemetalleft(30, 200.5));
	add(entities.fencemetalleft(45, 214.5));
	add(entities.fencemetalleft(73, 214.5));
	add(entities.fencemetalright(66, 214.5));
	add(entities.fencemetalright(45, 200.5));
	add(entities.fencemetalright(74, 163.5));
	add(entities.fencemetalleft(39, 163.5));
	add(entities.fencemetalright(39, 176.5));
	add(entities.fencemetalcenter1(33, 176.5));
	add(entities.fencemetalcenter1(35, 176.5));
	add(entities.fencemetalcenter1(37, 176.5));
	add(entities.fencemetalcenter1(31, 176.5));
	add(entities.fencemetalcenter1(33, 200.5));
	add(entities.fencemetalcenter1(35, 200.5));
	add(entities.fencemetalcenter1(37, 200.5));
	add(entities.fencemetalcenter1(39, 200.5));
	add(entities.fencemetalcenter1(41, 200.5));
	add(entities.fencemetalcenter1(43, 200.5));
	add(entities.fencemetalcenter1(31, 200.5));
	add(entities.fencemetalcenter1(40, 163.5));
	add(entities.fencemetalcenter1(42, 163.5));
	add(entities.fencemetalcenter1(44, 163.5));
	add(entities.fencemetalcenter1(46, 163.5));
	add(entities.fencemetalcenter1(48, 163.5));
	add(entities.fencemetalcenter1(50, 163.5));
	add(entities.fencemetalcenter1(52, 163.5));
	add(entities.fencemetalcenter1(54, 163.5));
	add(entities.fencemetalcenter1(56, 163.5));
	add(entities.fencemetalcenter1(58, 163.5));
	add(entities.fencemetalcenter1(60, 163.5));
	add(entities.fencemetalcenter1(62, 163.5));
	add(entities.fencemetalcenter1(64, 163.5));
	add(entities.fencemetalcenter1(66, 163.5));
	add(entities.fencemetalcenter1(68, 163.5));
	add(entities.fencemetalcenter1(70, 163.5));
	add(entities.fencemetalcenter1(72, 163.5));
	add(entities.fencemetalcenter1(46, 214.5));
	add(entities.fencemetalcenter1(48, 214.5));
	add(entities.fencemetalcenter1(50, 214.5));
	add(entities.fencemetalcenter1(52, 214.5));
	add(entities.fencemetalcenter1(54, 214.5));
	add(entities.fencemetalcenter1(56, 214.5));
	add(entities.fencemetalcenter1(58, 214.5));
	add(entities.fencemetalcenter1(60, 214.5));
	add(entities.fencemetalcenter1(62, 214.5));
	add(entities.fencemetalcenter1(64, 214.5));
	add(entities.fencemetalright(74, 214.5));
	placeInColumn(74, 166.5, 51, 1, entities.fencemetalwire, add);
	placeInColumn(45, 203.5, 14, 1, entities.fencemetalwire, add);
	placeInColumn(39, 166.5, 13, 1, entities.fencemetalwire, add);

	add(entities.guardpost1(64.375, 218));
	add(entities.guardpost2(64.375, 216));
	add(entities.guardpost3(64.375, 218));
	add(entities.guardpostBlock(65.406, 219));
	add(entities.buildingDock1(44.938, 170.5));
	add(entities.buildingDock1(51.938, 170.5));
	add(entities.buildingDock1(58.906, 170.5));
	add(entities.buildingDock2(41.188, 167.750));
	add(entities.buildingDockBoat1(22.438, 185));
	add(entities.buildingDockBoat1Under(17.969, 182));

	add(entities.newCargoBrownH(67.031, 166.417));
	add(entities.newCargoRedV(72.78125, 171.250));
	add(entities.newCargoYellowH(60.531, 189.875));
	add(entities.newCargoGreenH(52.281, 189.208));
	add(entities.newCargoBrownH(51.719, 193.875));
	add(entities.newCargoYellowH(52.188, 198.333));
	add(entities.newCargoBlueH(59.906, 194.625));
	add(entities.newCargoBrownH(61.063, 199.083));
	add(entities.newCargoBlueH(50.438, 202.792));
	add(entities.newCargoGreenH(51.688, 206.750));
	add(entities.newCargoBrownH(50.750, 210.542));
	add(entities.newCargoGreenH(52.094, 214.167));
	add(entities.newCargoRedV(57.250, 206.750));
	add(entities.newCargoYellowV(60.813, 206.542));
	add(entities.newCargoGreenH(67.5, 169.750));
	add(entities.trashcontainer1(65.5, 171));
	add(entities.trashcontainer1(69, 171));
	add(entities.newContainerTent(47.625, 188.625));
	add(entities.buildingDockCrate(42.063, 168.542));
	add(entities.buildingDockCrate(57.094, 171.083));
	add(entities.crate1A(49.219, 169.583));
	add(entities.crate1A(49.813, 171.958));
	add(entities.crate1B(48.750, 171.125));
	add(entities.crate1B(63.125, 168.042));
	add(entities.crate2A(62.813, 168.833));
	add(entities.crate1B(73.656, 172.542));
	add(entities.crate1ATall2(73.813, 172.583));
	add(entities.crate3ASide(72.750, 172.292));
	add(entities.crate3ATall(48.469, 172.375));
	add(entities.crate2B(49.563, 172.792));
	add(entities.crate1A(55.250, 199.833));
	add(entities.crate1BTall(55.125, 200.208));
	add(entities.crate3B(54.875, 200.375));
	add(entities.crate3B(56.531, 195.375));
	add(entities.crate3B(56.688, 196.042));
	add(entities.crate3ASideTall(56.781, 196.042));
	add(entities.crate2A(56.469, 196.792));
	add(entities.newCan(41.250, 168.417));
	add(entities.newTires(70.78125, 170.75));
	add(entities.newTank(73.5, 173.084));
	add(entities.newCan(73.9375, 173.375));
	add(entities.newTires(40.28125, 169.208));
	add(entities.newTires(47.750, 195.250));
	add(entities.newTire(47.938, 196.208));
	add(entities.newCan(47.313, 194.375));
	add(entities.newTank(14.5, 194.958));

	placeInRow(19.5, 176.5, 4, 3, entities.pierAnchor, add);
	placeInRow(19.5, 179.5, 4, 3, entities.pierAnchor, add);
	placeInRow(13.5, 194.5, 6, 3, entities.pierAnchor, add);
	placeInRow(13.5, 197.5, 6, 3, entities.pierAnchor, add);
	add(entities.docksUnderwall3(30, 180));
	add(entities.docksUnderwall3(30, 198));
	add(entities.docksUnderwall1(20, 180));
	add(entities.docksUnderwall1(14, 198));
	add(entities.docksUnderwall3(35, 201));
	add(entities.docksUnderwall1(31, 201));
	placeInRow(21, 180, 9, 1, entities.docksUnderwall2, add);
	placeInRow(15, 198, 15, 1, entities.docksUnderwall2, add);
	placeInRow(32, 201, 3, 1, entities.docksUnderwall2, add);
	add(entities.buildingDockSign2(30.531, 177));
	add(entities.buildingDockCrate(20.719, 176.625));
	add(entities.buildingDockCrate(26.688, 197.5));
	placeInColumn(39, 160.5, 15, 1, entities.tileWaterStatic, add);
	placeInColumn(19, 175, 6, 1, entities.tileWaterStatic, add);
	placeInColumn(30, 181.59, 12, 1, entities.tileWaterStatic, add);
	placeInColumn(13, 193, 6, 1, entities.tileWaterStatic, add);
	placeInColumn(30, 199.5, 3, 1, entities.tileWaterStatic, add);

	add(entities.tileDock1(19, 175.5));
	placeInRow(20, 175.5, 10, 1, entities.tileDock2, add);
	add(entities.tileDock3(30, 175.5));
	placeInRow(31, 175.5, 8, 1, entities.tileDock4, add);
	add(entities.tileDock5(39, 175.5));

	add(entities.tileDock1(13, 193.5));
	placeInRow(14, 193.5, 16, 1, entities.tileDock2, add);
	add(entities.tileDock6(30, 193.5));

	//! train station
	const trainstation = true;
	placeInRow(0, 270.5, 352, 1, entities.buildingTrainRail1, add);
	if (trainstation) {
		add(entities.buildingCafe(255, 221));
		add(entities.buildingCafe(265.5, 221));
		add(entities.buildingCafe(276, 221));
		add(entities.buildingTrainMain(249.844, 273.5));
		add(entities.buildingTrainFloor(250.719, 269.750));
		add(entities.buildingTrainRoof(251.250, 273.542));
		add(entities.buildingTrainWall1(250.688, 272.042));
		add(entities.buildingTrainWall2(250.688, 269.917));
		add(entities.buildingTrainStationFront(265, 264));
		add(entities.buildingTrainStationMain(265, 257));
		add(entities.buildingTrainStationAd(251, 260));
	}

	//! patrol station / jail
	add(entities.newPatrol(307, 39));

	//! farms
	function addCartBuried(x: number, y: number) {
		lockTiles(map, x, y - 1, 2, 2);
		add(entities.cartBodyBuried(x, y));
	}
	function addGoo(x: number, y: number) {
		lockTiles(map, x, y + 1, 1, 1);
		add(entities.deadGoo(x, y));
	}

	addCartBuried(331.875, 28.875);
	addGoo(332.563, 28.792);
	addGoo(336.719, 26.958);
	farmhouse(336, 12, true, add);
	farmhouse(337, 83, true, add);
	tower(333, 109, true, add);
	farmhouse(351.25, 210, false, add);
	farmbarn(350, 37.5, add);
	farmbarn(336, 208.5, add);
	mill(342, 206, add);
	mill(352, 175.25, add);
	mill(349, 9, add);
	mill(346.5, 74, add);
	mill(351, 74, add);
	house4(344, 175.5, add);
	house7(334, 122.75, add);
	house3(341, 121.75, 1, false, true, true, add);

	addWoodenFence(331, 0, 27, false, false, true);
	addWoodenFence(331, 27, 5, true, false, false);
	addWoodenFence(340, 27, 12, true, false, false);
	addWoodenFence(331, 33, 5, true, false, false);
	addWoodenFence(340, 33, 12, true, false, false);
	addWoodenFence(331, 33, 21, false, true, false);
	addWoodenFence(334, 57, 18, true, false, false);
	addWoodenFence(334, 71, 18, true, false, false);
	addWoodenFence(331, 74, 36, false, false, true);
	addWoodenFence(331, 110, 15, true, false, false);
	addWoodenFence(351, 110, 1, true, false, false);
	addWoodenFence(331, 119, 15, true, false, false);
	addWoodenFence(351, 119, 1, true, false, false);
	addWoodenFence(331, 119, 46, false, true, true);
	addWoodenFence(331, 165, 16, true, false, false);
	addWoodenFence(351, 165, 1, true, false, false);
	addWoodenFence(331, 172, 4, true, false, false);
	addWoodenFence(340, 172, 12, true, false, false);
	addWoodenFence(331, 172, 53, false, true, false);
	addWoodenFence(331, 200, 24, true, true, false);
	addWoodenFence(335, 229, 6, true, false, false);
	addWoodenFence(345, 229, 7, true, false, false);
	add(entities.woodenFencePole1(332, 73));
	add(entities.woodenFencePole1(333, 72));
	add(entities.woodenFencePole1(332, 55));
	add(entities.woodenFencePole1(333, 56));
	add(entities.woodenfencediagonal1(331, 55));
	add(entities.woodenfencediagonal1(332, 56));
	add(entities.woodenfencediagonal1(333, 57));
	add(entities.woodenfencediagonal2(333, 71));
	add(entities.woodenfencediagonal2(332, 72));
	add(entities.woodenfencediagonal2(331, 73));
	add(entities.woodenFencePole1(332, 226));
	add(entities.woodenFencePole1(333, 227));
	add(entities.woodenFencePole1(334, 228));
	add(entities.woodenfencediagonal1(331, 226));
	add(entities.woodenfencediagonal1(332, 227));
	add(entities.woodenfencediagonal1(333, 228));
	add(entities.woodenfencediagonal1(334, 229));


	//! bloc
		const mmWallLeft = (x: number, y: number) => {
		add(entities.mmWallLeft(x, y));
		add(entities.mmShadowLeft(x, y + 0.5));
	};

	const mmWallRight = (x: number, y: number) => {
		add(entities.mmWallRight(x, y));
		add(entities.mmShadowRight(x, y + 0.5));
	};
	function verticalhouse(x: number, y: number) {
		add(entities.mmRoofVerticalUp(x, y));
		add(entities.mmRoofVerticalUp2(x + 2, y));
		placeInColumn(x, y + 0.5, 6, 1, entities.mmRoofVerticalMiddle, add);
		add(entities.mmRoofVerticalDown2(x + 2, y + 6.5));
		add(entities.mmRoofVerticalDown(x, y + 6.5));
		add(entities.mmWallRight(x + 3.5, y + 6));
		add(entities.mmWallLeft(x + 0.5, y + 6));
		add(entities.mmWallMiddle1(x + 0.5, y + 6));
		add(entities.mmWallMiddle1(x + 1.5, y + 6));
		add(entities.mmWallMiddle1(x + 2.5, y + 6));

		add(entities.mmShadowLeft(x + 0.5, y + 6.5));
		add(entities.mmShadow(x + 0.5, y + 6.5));
		add(entities.mmShadow(x + 1.5, y + 6.5));
		add(entities.mmShadow(x + 2.5, y + 6.5));
		add(entities.mmShadowRight(x + 3.5, y + 6.5));
	}
	verticalhouse(263, 30.5);
	verticalhouse(263, 41.5);

	verticalhouse(227, 41.5);

	const mmWallMids = [entities.mmWallMiddle1, entities.mmWallMiddle2, entities.mmWallMiddle3];
	add(entities.mmWallLeft(227.500, 36));
	add(entities.mmWallRight(262, 53));
	add(entities.mmShadowRight(262, 53.500));
	add(entities.mmShadowLeft(227.500, 36.500));

	add(entities.mmRoofLeft(234, 53.500));
	add(entities.mmRoofRight(241, 53.500));
	placeInRow(234, 53.5, 7, 1, entities.mmRoofMiddle, add);
	mmWallLeft(234, 53);
	mmWallRight(241, 53);
	placeInRowRandom(234, 53, 7, 1, mmWallMids, add);
	placeInRow(234, 53.5, 7, 1, entities.mmShadow, add);


	add(entities.mmTruba(230, 49));
	add(entities.mmTruba(250, 55.250));
	add(entities.mmTruba(266, 33));
	add(entities.mmTruba(261, 55));
	add(entities.mmWindow3(237.500, 53));
	add(entities.mmWindow2(235, 53));
	add(entities.mmWindow1(228, 47.500));
	add(entities.mmWindow1(229.750, 47.500));
	add(entities.mmWindow2(265, 47.500));
	add(entities.mmWindow1(263.656, 47.500));
	add(entities.mmWindow3(263.875, 36.500));
	add(entities.mmWindowBroken1(264.063, 36.500));
	add(entities.mmWindowBroken2(264.563, 36.500));
	add(entities.mmWindowBroken3(265.063, 36.500));
	add(entities.mmWindowBroken3(263.8125, 47.500));
	add(entities.mmWindowBroken1(238.188, 53));
	add(entities.mmWindowBroken3(238.688, 53));
	add(entities.mmWindowBroken2(229.938, 47.500));
	add(entities.boards2B(235.469, 53));
	add(entities.mmBoards3(227.469, 47.500));
	add(entities.mmBoards3(263.844, 36.500));
	add(entities.mmVines1(240.031, 53));
	add(entities.mmVines1(227.750, 36));
	add(entities.mmVines2Tall(265.844, 36.500));
	add(entities.mmVines1(264.750, 36.542));

	add(entities.mmInbox1(261.719, 35.625));
	add(entities.mmInbox1(261.438, 45.542));
	add(entities.mmInbox2(241.469, 48.542));
	add(entities.mmInbox1(231.438, 40.042));

	const newXHouses = 106;
	const newYHouses = 14;
	const newYHouses2 = 21;
	add(entities.mmRoofLeft(newXHouses + 138, newYHouses + 15.5));
	add(entities.mmRoofLeft(newXHouses + 147, newYHouses + 15.5));
	add(entities.mmRoofLeft(newXHouses + 144, newYHouses2 + 33));
	add(entities.mmRoofRight(newXHouses + 144, newYHouses + 15.5));
	add(entities.mmRoofRight(newXHouses + 156, newYHouses + 15.5));
	add(entities.mmRoofRight(newXHouses + 156, newYHouses2 + 33));

	placeInRow(newXHouses + 138, newYHouses + 15.5, 6, 1, entities.mmRoofMiddle, add);
	placeInRow(newXHouses + 147, newYHouses + 15.5, 9, 1, entities.mmRoofMiddle, add);
	placeInRow(newXHouses + 144, newYHouses2 + 33, 12, 1, entities.mmRoofMiddle, add);


	mmWallLeft(newXHouses + 138, newYHouses + 15);
	mmWallLeft(newXHouses + 147, newYHouses + 15);

	mmWallRight(newXHouses + 156, newYHouses + 15);
	mmWallRight(newXHouses + 144, newYHouses + 15);

	placeInRowRandom(244, newYHouses + 15, 6, 1, mmWallMids, add);
	placeInRow(244, newYHouses + 15.5, 6, 1, entities.mmShadow, add);

	add(entities.mmWallDoorway(newXHouses + 141, newYHouses + 15));


	add(entities.mmWallDoorway(newXHouses + 148, newYHouses + 15));

	placeInRowRandom(253, newYHouses + 15, 9, 1, mmWallMids, add);
	placeInRow(253, newYHouses + 15.5, 9, 1, entities.mmShadow, add);

	mmWallLeft(newXHouses + 144, newYHouses2 + 32);

	placeInRowRandom(newXHouses + 144, newYHouses2 + 32, 12, 1, mmWallMids, add);
	placeInRow(newXHouses + 144, newYHouses2 + 32.5, 12, 1, entities.mmShadow, add);

	add(entities.boards2B(newXHouses + 154.375, newYHouses2 + 32));
	add(entities.mmVines1(newXHouses + 155.5, newYHouses2 + 32));
	add(entities.mmVines2Tall(newXHouses + 149, newYHouses2 + 32));
	add(entities.mmWindow3(newXHouses + 145, newYHouses2 + 32));
	add(entities.mmWindow3(newXHouses + 150, newYHouses2 + 32));
	add(entities.mmWindow2(newXHouses + 154, newYHouses2 + 32));
	add(entities.mmWindowBroken1(newXHouses + 150.1875, newYHouses2 + 32));
	add(entities.mmWindowBroken2(newXHouses + 150.6875, newYHouses2 + 32));
	add(entities.mmWindowBroken2(newXHouses + 146.1875, newYHouses2 + 32));
	add(entities.mmBoards4(newXHouses + 145, newYHouses2 + 32));

	add(entities.mmRoofVerticalDown(newXHouses + 121, newYHouses + 22.5));
	add(entities.mmRoofVerticalDown2(newXHouses + 123, newYHouses + 22.5));

	placeInRowRandom(newXHouses + 121.5, newYHouses + 22, 3, 1, mmWallMids, add);
	placeInRow(newXHouses + 121.5, newYHouses + 22.5, 3, 1, entities.mmShadow, add);

	mmWallRight(newXHouses + 124.5, newYHouses + 22);
	add(entities.mmRoofVerticalMiddle(newXHouses + 121, newYHouses + 18.5));
	add(entities.mmRoofVerticalMiddle(newXHouses + 121, newYHouses + 19.5));
	add(entities.mmRoofVerticalMiddle(newXHouses + 121, newYHouses + 20.5));
	add(entities.mmRoofVerticalMiddle(newXHouses + 121, newYHouses + 21.5));
	add(entities.mmRoofVerticalMiddle(newXHouses + 121, newYHouses + 22.5));
	add(entities.mmRoofVerticalUp(newXHouses + 121, newYHouses + 18));
	add(entities.mmRoofVerticalUp2(newXHouses + 123, newYHouses + 18));


	add(entities.boards1B(newXHouses + 142, newYHouses + 15));
	add(entities.boards2B(newXHouses + 148.875, newYHouses + 15.125));
	add(entities.boards2B(newXHouses + 123.6875, newYHouses + 22));
	add(entities.mmPillar2(newXHouses + 150.06, newYHouses + 15.125));
	add(entities.mmPillar3(newXHouses + 147.44, newYHouses + 15.125));
	add(entities.mmDoor(newXHouses + 149, newYHouses + 15.042));
	add(entities.mmDoor(newXHouses + 142, newYHouses + 15));
	add(entities.mmBoards4(newXHouses + 153.75, newYHouses + 15));
	add(entities.mmWindow3(newXHouses + 153.75, newYHouses + 15));
	add(entities.mmWindow2(newXHouses + 151.25, newYHouses + 15));
	add(entities.mmBoards4(newXHouses + 138.75, newYHouses + 15));
	add(entities.mmWindow2(newXHouses + 123.25, newYHouses + 22));
	add(entities.mmWindow1(newXHouses + 143.1875, newYHouses + 15));
	add(entities.mmWindow3(newXHouses + 138.75, newYHouses + 15));
	add(entities.mmWindowBroken1(newXHouses + 123.4375, newYHouses + 22));
	add(entities.mmWindowBroken3(newXHouses + 143.375, newYHouses + 15));
	add(entities.mmWindowBroken1(newXHouses + 139.4375, newYHouses + 15));
	add(entities.mmWindowBroken2(newXHouses + 139.9375, newYHouses + 15));
	add(entities.mmWindowBroken1(newXHouses + 153.9375, newYHouses + 15));
	add(entities.mmWindowBroken3(newXHouses + 154.4375, newYHouses + 15));
	add(entities.mmWindowBroken2(newXHouses + 151.4375, newYHouses + 15));

	add(entities.mmInbox2(newXHouses + 143.75, newYHouses + 15.625));
	add(entities.mmInbox1(newXHouses + 146.90625, newYHouses + 15.84)); //raven
	add(entities.mmInbox1(231.8125, 35.5));

	partyhouse(newXHouses + 128, newYHouses + 15, map, add);
	add(entities.triggerHouseDoor(newXHouses + 132, newYHouses + 15.125)).trigger = (_, client) => goToMap(world, client, 'house2');

	add(entities.mmInbox2(newXHouses + 133.3125, newYHouses + 16.0417));

	add(createSignWithText(newXHouses + 130.46875, newYHouses + 15.167, 'Party House',
		`A party house that is unique to your party`));


	//! park
	add(entities.hotdogStand1(238.1875, 138.125));
	add(entities.hotdogStand2(238.1875, 138.125));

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

	lamppostLeft(248.5, 86.5);
	lamppostRight(256.75, 102.5);
	lamppostLeft(268.5, 111.75);
	lamppostLeft(268.5, 130.5);
	lamppostLeft(263.5, 142.5);
	lamppostRight(229.5, 139.5);
	lamppostRight(214.5, 120.5);
	lamppostRight(214.5, 113.5);
	lamppostRight(222.5, 95.5);
	lamppostRight(242.5, 91.5);

	const newXTowerPark = 106.5;
	const newYTowerPark = 53.5;

	tower(newXTowerPark + 135.625, newYTowerPark + 68.75, true, add);
	add(entities.towerladder(newXTowerPark + 134.6875, newYTowerPark + 68.875));
	add(entities.metalsheetA(newXTowerPark + 135.625, newYTowerPark + 68.875));
	add(entities.metalsheet1(newXTowerPark + 135.65625, newYTowerPark + 68.875));
	add(entities.metalsheet1(newXTowerPark + 135.9375, newYTowerPark + 68.875));
	add(entities.metalsheet1(newXTowerPark + 136.21875, newYTowerPark + 68.875));
	add(entities.metalsheet1(newXTowerPark + 136.5, newYTowerPark + 68.875));
	add(entities.metalsheet1(newXTowerPark + 136.78125, newYTowerPark + 68.875));
	add(entities.metalsheetB(newXTowerPark + 137.0625, newYTowerPark + 68.875));
	add(entities.ladderInteractible(newXTowerPark + 134.6875, newYTowerPark + 68.209)).trigger = (_, client) => teleportTo(client, newXTowerPark + 135.25, newYTowerPark + 64.5);
	add(entities.ladderInteractible(newXTowerPark + 134.6875, newYTowerPark + 64.959)).trigger = (_, client) => teleportTo(client, newXTowerPark + 135.25, newYTowerPark + 69.375);

	//horizontal
	add(entities.parkFenceEntrance1(244, 83));
	addParkFence(239, 83, 5, true, false, true);
	addParkFence(217, 89, 22, true, false, false);
	addParkFence(210, 94, 7, true, false, false);
	addParkFence(210, 136, 6, true, false, false);
	addParkFence(216, 147, 2, true, false, false);
	add(entities.parkfenceBeamHBroken1(218.125, 147));
	add(entities.parkfenceBeamHBroken2(220.40625, 147));
	add(entities.colliderFence(218.25, 147));
	add(entities.colliderFence(220.75, 147));
	addParkFence(221, 147, 3, true, false, false);
	addParkFence(224, 153, 27, true, false, true);
	add(entities.parkFenceEntrance1(251, 153));
	addParkFence(254, 153, 8, true, true, false);
	addParkFence(262, 148, 12, true, false, false);
	addParkFence(258, 93, 16, true, false, false);
	addParkFence(247, 83, 11, true, true, false);
	//vertical
	addParkFence(239, 83, 6, false, true, true);
	addParkFence(217, 89, 1, false, true, false);
	addParkFence(217, 92, 2, false, false, true);
	addParkFence(210, 94, 42, false, true, true);
	addParkFence(216, 136, 11, false, true, true);
	addParkFence(224, 147, 6, false, true, true);
	addParkFence(262, 148, 5, false, true, true);
	addParkFence(274, 93, 55, false, true, true);
	addParkFence(258, 83, 10, false, true, true);

	add(entities.benchSeatH6(251.9375, 123.75)); //bridge in park
	const newXStatue = 165;
	const newYStatue = 6;
	add(entities.statueluna(newXStatue + 96.4375, newYStatue + 119.83333333333333));
	add(entities.statuelunapieces1(newXStatue + 94.09375, newYStatue + 119));
	add(entities.statuelunapieces2(newXStatue + 95.65625, newYStatue + 122));
	add(entities.statuelunapieces3(newXStatue + 97.78125, newYStatue + 121.75));
	add(entities.collider1x1SE(newXStatue + 94.40625, newYStatue + 118.0417));
	add(entities.collider1x1SW(newXStatue + 97.71875, newYStatue + 118.0417));
	add(entities.collider1x1NE(newXStatue + 94.34375, newYStatue + 121.125));
	add(entities.collider1x1NW(newXStatue + 97.78125, newYStatue + 121.125));
	add(entities.collider2x2(newXStatue + 95.5, newYStatue + 117.875));
	add(entities.collider2x2(newXStatue + 94.03125, newYStatue + 119.0417));
	add(entities.collider2x2(newXStatue + 97.125, newYStatue + 119.084));
	add(entities.collider2x2(newXStatue + 95.5, newYStatue + 120.25));
	add(entities.lanternOnStatue(newXStatue + 96.625, newYStatue + 119.83333333333333));
	add(entities.statuelunaFountain(newXStatue + 96.46875, newYStatue + 118.375));
	//! graveyard
	placeInRowRandom(244, 172, 5, 2, [entities.columnColumn1, entities.columnColumn2, entities.columnColumn3], add); //-x
	placeInRowRandom(244, 172, 4, 2, [entities.columnH1, entities.columnH2, entities.columnH3], add); //-x

	placeInRowRandom(256, 172, 10, 2, [entities.columnColumn1, entities.columnColumn2, entities.columnColumn3], add); //x-
	placeInRowRandom(256, 172, 9, 2, [entities.columnH1, entities.columnH2, entities.columnH3], add); //x-

	placeInColumnRandom(244, 174, 4, 2, [entities.columnColumn1, entities.columnColumn2, entities.columnColumn3], add); //|o
	placeInColumn(244, 174, 5, 2, entities.columnV, add); //|o

	placeInColumnRandom(274, 174, 4, 2, [entities.columnColumn1, entities.columnColumn2, entities.columnColumn3], add); //o|
	placeInColumn(274, 174, 5, 2, entities.columnV, add); //o|

	placeInRowRandom(244, 182, 16, 2, [entities.columnColumn1, entities.columnColumn2, entities.columnColumn3], add); //-
	placeInRowRandom(244, 182, 15, 2, [entities.columnH1, entities.columnH2, entities.columnH3], add); //-
	add(entities.tombstone1(250.563, 173.167));
	add(entities.tombstone1(256.500, 178.708));
	add(entities.tombstone1(262.500, 173.750));
	add(entities.tombstone5(247.500, 173.458));
	add(entities.tombstone5(265.094, 179.083));
	add(entities.tombstone5(268.469, 174.375));
	add(entities.tombstone4(265.531, 174.125));
	add(entities.tombstone4(250.500, 178.750));
	add(entities.tombstone2(247.469, 178.750));
	add(entities.tombstone3(260.250, 179.042));
	add(entities.tombstone3(271.375, 174.250));
	add(entities.tombstone2(270.438, 178.625));
	add(entities.tombstone2(259.156, 174));

	add(entities.cage1top(245.469, 174.667));
	add(entities.cage1top(270.438, 173.042));
	add(entities.cage2newtop(272.781, 180.125));
	add(entities.cage2newtop(260.625, 174.625));
	add(entities.cage2newtop(246.344, 173.584));
	add(entities.cage2newtop(248.781, 180.584));
	add(entities.cage2new(272.781, 179.208));
	add(entities.cage2new(260.625, 173.708));
	add(entities.cage2new(246.344, 172.667));
	add(entities.cage2new(248.781, 179.667));
	add(entities.cage1(245.469, 174.042));
	add(entities.cage1(270.438, 172.417));
	add(entities.cageBroken1(257.719, 172.417));
	add(entities.cageBroken1(267.719, 179.708));
	add(entities.cageBroken2(261.156, 174.542));
	add(entities.cageBroken2(247.906, 178.708));

	add(entities.deadPony2(263.250, 174.375));
	add(entities.deadPony2(245.719, 177.875));
	add(entities.deadPony2(272.031, 178.875));
	addCartBuried(246.219, 175.833);
	add(entities.cartWheel(251.656, 172.500));
	add(entities.movecart(267.688, 175.542));
	add(entities.movecartBlood(267.688, 175.542));
	add(entities.deadPony(256.688, 172.875));
	add(entities.skeleton1Right(247.188, 178.167));
	add(entities.skeleton2(270.281, 172.667));
	add(entities.skull1(270.094, 179.042));
	add(entities.skull1left(265.750, 174.708));
	add(entities.skullBuried2(270.781, 175.083));
	add(entities.skullStick1(255.875, 170.375));
	add(entities.skullBuried1(248.906, 174.625));
	add(entities.skull4(272.656, 174.042));
	add(entities.skull1left(246.344, 173.167));
	add(entities.table1metalDouble(263.688, 178.875));
	add(entities.benchtableTaburetB(262.031, 178.375));
	add(entities.bloodfloortriangle(260.094, 174.750));
	add(entities.bloodwall3(260.063, 179.167));
	add(entities.bloodwall4(268.063, 174.542));
	add(entities.bloodfloor3(267.844, 177.667));
	add(entities.bloodfloor2(263, 178.917));
	add(entities.bloodfloor1(246.500, 174.584));
	add(entities.skull4(264.125, 179));
	add(entities.skull1left(263.219, 179.250));
	add(entities.bloodwall3(247.250, 173.584));

	map.spawns.set('1', rect(30, 30, 2, 2));
	map.spawns.set('2', rect(310, 50, 2, 2));
	map.spawns.set('3', rect(50, 180, 2, 2));
	map.spawns.set('4', rect(265, 235, 2, 2));
	map.spawns.set('5', rect(250, 35, 2, 2));
	map.spawns.set('6', rect(230, 98, 2, 2));


	function cliffSideLeft(x: number, y: number, h: number) {
		add(entities.cliffSideLeft1(x, y - h - 2));
		for (let i = 0; i < h; i++) {
			add(entities.cliffVer1(x + 1, y - i - 3));
			lockTiles(map, x, y - i - 3, 3, 1);
		}
		for (let i = 0; i < (h - 1); i++) {
			add(entities.cliffSideLeft2(x, y - i - 3));
		}
		lockTiles(map, x - 1, y - 2, 3, 3);
		add(entities.cliffSideLeft2(x, y - 2 ));
		add(entities.cliffSideLeft2(x, y - 1));
		add(entities.cliffSideLeft3(x, y));
	}

	function cliffSideRight(x: number, y: number, h: number) {
		add(entities.cliffSideRight1(x, y - h - 2));
		for (let i = 0; i < h; i++) {
			add(entities.cliffVer2(x - 1, y - i - 3));
			lockTiles(map, x, y - i - 3, 3, 1);
		}
		for (let i = 0; i < (h - 1); i++) {
			add(entities.cliffSideRight2(x, y - i - 3));
		}
		lockTiles(map, x - 1, y - 2, 3, 3);
		add(entities.cliffSideRight2(x, y - 2 ));
		add(entities.cliffSideRight2(x, y - 1));
		add(entities.cliffSideRight3(x, y));
	}

	//cliffs new
	cliffWallDiagL(68, 27);
	cliffWallDiagL(69, 28);
	cliffWallDiagL(70, 29);
	cliffWallDiagL(106, 12);
	cliffWallDiagL(107, 14);
	cliffWallDiagL(108, 15);
	cliffWallDiagL(109, 18);
	cliffWallDiagL(110, 19);
	cliffWallDiagL(111, 20);
	cliffWallDiagL(126, 19);
	cliffWallDiagL(127, 21);
	cliffWallDiagL(148, 13);
	cliffWallDiagL(149, 15);
	cliffWallDiagL(156, 15);
	cliffWallDiagL(178, 9);
	cliffWallDiagL(179, 10);
	cliffWallDiagL(75, 56);
	cliffWallDiagL(74, 53);
	cliffWallDiagL(73, 52);
	cliffWallDiagL(69, 50);
	cliffWallDiagL(68, 49);
	cliffWallDiagL(67, 46);
	cliffWallDiagL(66, 40);
	cliffWallDiagL(36, 56);
	cliffWallDiagL(35, 54);
	cliffWallDiagL(30, 59);
	cliffWallDiagL(25, 58);
	cliffWallDiagL(23, 57);
	cliffWallDiagL(22, 56);
	cliffWallDiagL(19, 55);
	cliffWallDiagL(22, 47);
	cliffWallDiagL(24, 48);
	cliffWallDiagL(25, 50);
	cliffWallDiagL(26, 53);
	cliffWallDiagL(19, 46);
	cliffWallDiagL(18, 45);
	cliffWallDiagR(14, 45);
	cliffWallDiagR(13, 47);
	cliffWallDiagR(12, 48);
	cliffWallDiagR(9, 49);
	cliffWallDiagR(8, 50);
	cliffWallDiagR(7, 53);
	cliffWallDiagR(6, 58);
	cliffWallDiagR(13, 55);
	cliffWallDiagR(12, 56);
	cliffWallDiagR(9, 57);
	cliffWallDiagR(8, 60);
	cliffWallDiagR(5, 59);
	cliffWallDiagR(4, 60);
	cliffWallDiagR(7, 63);
	cliffWallDiagR(6, 64);
	cliffWallDiagR(5, 66);
	cliffWallDiagR(51, 55);
	cliffWallDiagR(52, 53);
	cliffWallDiagR(54, 51);
	cliffWallDiagR(55, 48);
	cliffWallDiagR(57, 45);
	cliffWallDiagR(58, 44);
	cliffWallDiagR(61, 30);
	cliffWallDiagR(60, 31);
	cliffWallDiagR(59, 34);
	cliffWallDiagR(64, 27);
	cliffWallDiagR(62, 28);
	cliffWallDiagR(75, 29);
	cliffWallDiagR(77, 28);
	cliffWallDiagR(80, 27);
	cliffWallDiagR(84, 8);
	cliffWallDiagR(86, 7);
	cliffWallDiagR(87, 6);
	cliffWallDiagR(88, 4);
	cliffWallDiagR(96, 3);
	cliffWallDiagR(97, 1);
	cliffWallDiagR(83, 12);
	cliffWallDiagR(82, 13);
	cliffWallDiagR(81, 26);
	cliffWallDiagR(102, 12);
	cliffWallDiagR(100, 13);
	cliffWallDiagR(99, 14);
	cliffWallDiagR(97, 15);
	cliffWallDiagR(96, 30);
	cliffWallDiagR(95, 34);
	cliffWallDiagR(94, 38);
	cliffWallDiagR(92, 39);
	cliffWallDiagR(89, 47);
	cliffWallDiagR(88, 53);
	cliffWallDiagR(87, 54);
	cliffWallDiagR(86, 55);
	cliffWallDiagR(82, 56);
	cliffWallDiagR(91, 46);
	cliffWallDiagR(117, 19);
	cliffWallDiagR(116, 20);
	cliffWallDiagR(150, 1);
	cliffWallDiagR(149, 2);
	cliffWallDiagR(148, 3);
	cliffWallDiagR(144, 4);
	cliffWallDiagR(143, 5);
	cliffWallDiagR(142, 9);
	cliffWallDiagR(141, 12);
	cliffWallDiagR(140, 17);
	cliffWallDiagR(139, 20);
	cliffWallDiagR(137, 21);
	cliffWallDiagR(164, 13);
	cliffWallDiagR(166, 12);
	cliffWallDiagR(167, 9);
	cliffWallDiagR(185, 10);
	cliffWallDiagR(188, 9);
	cliffWallDiagR(189, 8);
	cliffWallDiagR(191, 7);
	cliffWallDiagR(194, 6);
	cliffWallDiagR(195, 5);
	cliffWallDiagR(159, 15);
	cliffWallDiagR(160, 14);
	cliffWallDiagR(196, 4);
	cliffWallDiagR(198, 3);
	cliffWallDiagR(201, 2);
	cliffWallDiagR(202, 1);
	cliffWallDiagR(204, 0);
	cliffWallDiagR(53, 52);
	cliffWallDiagR(50, 56);
	cliffWallDiagR(56, 46);
	cliffWallDiagL(72, 51);
	cliffWallDiagL(47, 56);
	cliffWallDiagR(40, 56);
	cliffWallDiagR(39, 62);
	cliffWallDiagL(48, 62);
	cliffWallDiagR(62, 40);
	cliffWallDiagR(61, 49);
	cliffWallDiagR(59, 50);
	cliffWallDiagR(58, 56);
	cliffWallDiagR(56, 62);
	cliffWallDiagR(57, 57);
	cliffWallDiagL(31, 62);

	cliffWallDiagR(141, 15);
	cliffWallDiagR(142, 14);
	cliffWallDiagR(143, 13);

	cliffWallDiagR(151, 15);

	add(entities.cliffFix(60, 50));
	add(entities.cliffFix(63, 28));
	add(entities.cliffFix(190, 8));
	add(entities.cliffFix(197, 4));
	add(entities.cliffFix(203, 1));
	add(entities.cliffFix(165, 13));
	add(entities.cliffFix(138, 21));
	add(entities.cliffFix(101, 13));
	add(entities.cliffFix(98, 15));
	add(entities.cliffFix(93, 39));
	add(entities.cliffFix(90, 47));
	add(entities.cliffFix(85, 8));
	add(entities.cliffFix(76, 29));
	add(entities.cliffFix(24, 58));
	add(entities.cliffFix(23, 48));
	add(entities.cliffFix(150, 16));

	cliffWall(144, 13, 4);
	cliffWall(89, 4, 7);
	cliffWall(78, 28, 2);
	cliffWall(71, 30, 4);
	cliffWall(65, 27, 3);
	cliffWall(48, 57, 2);
	cliffWall(37, 57, 3);
	cliffWall(27, 54, 8);
	cliffWall(20, 47, 2);
	cliffWall(15, 45, 3);
	cliffWall(10, 49, 2);
	cliffWall(0, 61, 4);
	cliffWall(0, 67, 5);
	cliffWall(10, 57, 2);
	cliffWall(14, 55, 5);
	cliffWall(20, 56, 2);
	cliffWall(26, 59, 4);
	cliffWall(32, 63, 7);
	cliffWall(49, 63, 7);
	cliffWall(63, 40, 3);
	cliffWall(70, 51, 2);
	cliffWall(76, 57, 6);
	cliffWall(83, 56, 3);
	cliffWall(103, 12, 3);
	cliffWall(112, 21, 4);
	cliffWall(118, 19, 8);
	cliffWall(128, 22, 9);
	cliffWall(145, 4, 3);
	cliffWall(157, 16, 2);
	cliffWall(161, 14, 3);
	cliffWall(168, 9, 10);
	cliffWall(180, 11, 5);
	cliffWall(186, 10, 2);
	cliffWall(192, 7, 2);
	cliffWall(199, 3, 2);

	cliffSideRight(7, 60, 4);
	cliffSideRight(8, 55, 2);
	cliffSideRight(14, 49, 1);
	cliffSideRight(41, 58, 1);
	cliffSideRight(52, 57, 1);
	cliffSideRight(55, 53, 2);
	cliffSideRight(56, 50, 1);
	cliffSideRight(59, 46, 9);
	cliffSideRight(60, 36, 2);
	cliffSideRight(62, 32, 1);
	cliffSideRight(82, 28, 12);
	cliffSideRight(84, 14, 3);
	cliffSideRight(88, 8, 1);
	cliffSideRight(97, 5, 1);
	cliffSideRight(98, 3, 3);
	cliffSideLeft(24, 52, 1);
	cliffSideLeft(25, 55, 2);
	cliffSideLeft(35, 58, 1);
	cliffSideLeft(46, 58, 1);

	cliffSideRight(6, 68, 1);
	cliffSideRight(8, 65, 2);
	cliffSideRight(9, 62, 2);
	cliffSideRight(40, 64, 1);
	cliffSideRight(57, 64, 4);
	cliffSideRight(59, 58, 5);
	cliffSideRight(62, 51, 8);
	cliffSideRight(89, 55, 5);
	cliffSideRight(92, 48, 6);
	cliffSideRight(95, 40, 3);
	cliffSideRight(96, 36, 3);
	cliffSideRight(97, 32, 14);
	cliffSideRight(140, 22, 2);
	cliffSideRight(141, 19, 4);
	cliffSideRight(142, 14, 2);
	cliffSideRight(143, 11, 3);
	cliffSideRight(151, 3, 2);
	cliffSideLeft(30, 64, 2);
	cliffSideLeft(47, 64, 1);
	cliffSideLeft(66, 48, 5);
	cliffSideLeft(67, 51, 2);
	cliffSideLeft(74, 58, 2);
	cliffSideLeft(106, 16, 1);
	cliffSideLeft(108, 20, 2);
	cliffSideLeft(126, 23, 1);

	cliffSideRight(167, 14, 2);
	cliffSideRight(205, 2, 2);
	cliffSideLeft(148, 17, 1);

	cliffSideRight(152, 17, 1);
	cliffSideLeft(155, 17, 1);


	function benchBack(x: number, y: number, type: 'clean' | 'broken' | 'bloody' | 'any') {
		const ran2 = random(0, 1, false);
		const ran3 = random(0, 2, false);
		const ran7 = random(0, 6, false);
		const buttClean = [entities.benchSeatH1, entities.benchSeatH2];
		const buttBroken = [entities.benchSeatH2, entities.benchSeatH3, entities.benchSeatH4];
		const buttBloody = [entities.benchSeatH5, entities.benchSeatH6, entities.benchSeatH7];
		const buttAny = [entities.benchSeatH1, entities.benchSeatH2, entities.benchSeatH3, entities.benchSeatH4, entities.benchSeatH5, entities.benchSeatH6, entities.benchSeatH7];

		const backClean = [entities.benchBack1, entities.benchBack2];
		const backBroken = [entities.benchBack3, entities.benchBack4];
		const backBloody = [entities.benchBack5, entities.benchBack6, entities.benchBack7];
		const backAny = [entities.benchBack1, entities.benchBack2, entities.benchBack3, entities.benchBack4, entities.benchBack5, entities.benchBack6, entities.benchBack7];

		if (type === 'clean') {
			add(buttClean[ran2](x, y - 1));
			add(backClean[ran2](x, y));
		} else if (type === 'broken') {
			add(buttBroken[ran3](x, y - 1));
			add(backBroken[ran2](x, y));
		} else if (type === 'bloody') {
			add(buttBloody[ran3](x, y - 1));
			add(backBloody[ran3](x, y));
		} else if (type === 'any') {
			add(buttAny[ran7](x, y - 1));
			add(backAny[ran7](x, y));
		}
	}

	function benchFront(x: number, y: number, type: 'clean' | 'broken' | 'bloody' | 'any') {
		const ran2 = random(0, 1, false);
		const ran3 = random(0, 2, false);
		const ran7 = random(0, 6, false);
		const buttClean = [entities.benchSeatH1, entities.benchSeatH2];
		const buttBroken = [entities.benchSeatH2, entities.benchSeatH3, entities.benchSeatH4];
		const buttBloody = [entities.benchSeatH5, entities.benchSeatH6, entities.benchSeatH7];
		const buttAny = [entities.benchSeatH1, entities.benchSeatH2, entities.benchSeatH3, entities.benchSeatH4, entities.benchSeatH5, entities.benchSeatH6, entities.benchSeatH7];

		const frontClean = [entities.benchFront1, entities.benchFront2];
		const frontBroken = [entities.benchFront3, entities.benchFront4];
		const frontBloody = [entities.benchFront5, entities.benchFront6, entities.benchFront7];
		const frontAny = [entities.benchFront1, entities.benchFront2, entities.benchFront3, entities.benchFront4, entities.benchFront5, entities.benchFront6, entities.benchFront7];

		if (type === 'clean') {
			add(buttClean[ran2](x, y - 1));
			add(frontClean[ran2](x, y - 1));
		} else if (type === 'broken') {
			add(buttBroken[ran3](x, y - 1));
			add(frontBroken[ran2](x, y - 1));
		} else if (type === 'bloody') {
			add(buttBloody[ran3](x, y - 1));
			add(frontBloody[ran3](x, y - 1));
		} else if (type === 'any') {
			add(buttAny[ran7](x, y - 1));
			add(frontAny[ran7](x, y - 1));
		}
	}

	function benchSide(x: number, y: number, type: 'clean' | 'broken' | 'bloody' | 'any', side: 'left' | 'right') {
		const ran2 = random(0, 1, false);
		const ran3 = random(0, 2, false);
		const ran4 = random(0, 3, false);
		const ran7 = random(0, 6, false);
		const buttClean = [entities.benchSeatV1, entities.benchSeatV2];
		const buttBroken = [entities.benchSeatV3, entities.benchSeatV4];
		const buttBloody = [entities.benchSeatV5, entities.benchSeatV6, entities.benchSeatV7];
		const buttAny = [entities.benchSeatV1, entities.benchSeatV2, entities.benchSeatV3, entities.benchSeatV4, entities.benchSeatV5, entities.benchSeatV6, entities.benchSeatV7];

		const sideLeftAny = [entities.benchSideLeft1, entities.benchSideLeft2, entities.benchSideLeft3, entities.benchSideLeft4];
		const sideRightAny = [entities.benchSideRight1, entities.benchSideRight2, entities.benchSideRight3, entities.benchSideRight4];

		if (side === 'left') {
			if (type === 'clean') {
				add(buttClean[ran2](x, y));
				add(entities.benchSideLeft1(x - 0.65625, y + 2.75));
			} else if (type === 'broken') {
				add(buttBroken[ran2](x, y));
				add(entities.benchSideLeft2(x - 0.65625, y + 2.75));
			} else if (type === 'bloody') {
				add(buttBloody[ran3](x, y));
				add(entities.benchSideLeft3(x - 0.65625, y + 2.75));
			} else if (type === 'any') {
				add(buttAny[ran7](x, y));
				add(sideLeftAny[ran4](x - 0.65625, y + 2.75));
			}
		} else if (side === 'right') {
			if (type === 'clean') {
				add(buttClean[ran2](x, y));
				add(entities.benchSideRight1(x + 0.65625, y + 2.75));
			} else if (type === 'broken') {
				add(buttBroken[ran2](x, y));
				add(entities.benchSideRight2(x + 0.65625, y + 2.75));
			} else if (type === 'bloody') {
				add(buttBloody[ran3](x, y));
				add(entities.benchSideRight3(x + 0.65625, y + 2.75));
			} else if (type === 'any') {
				add(buttAny[ran7](x, y));
				add(sideRightAny[ran4](x + 0.65625, y + 2.75));
			}
		}
	}

	benchFront(259.5, 103, 'any');
	benchSide(268.5, 113.5, 'broken', 'right');
	benchSide(268.5, 126.5, 'bloody', 'right');
	benchBack(261.75, 143, 'any');
	benchBack(244.5, 149, 'any');
	benchSide(230.5, 141, 'clean', 'left');
	benchSide(215.5, 116, 'any', 'left');
	benchFront(227.5, 94.75, 'broken');
	benchSide(243.75, 88.5, 'any', 'left');

	//! bottom left island camp
	tent2brown(9.5, 248, add);
	tent2green(17, 251, add);
	tent3(18.5, 234.5, add);
	tent1blueshort(10.75, 232, add);
	tent1greenlong(4.5, 235, add);
	add(entities.ammobox1brown(16.000, 235.542));
	add(entities.ammobox1greenTall(16.000, 235.542));
	add(entities.ammobox2(11.875, 230.083));
	add(entities.barrel1blue(24.906, 234.458));
	add(entities.barrel1redTall(24.906, 234.458));
	add(entities.barrel1red(25.250, 239.292));
	add(entities.bedrollopen(16.531, 247.667));
	add(entities.bedrollopen(16.563, 249.167));
	add(entities.bedrollopen(9.531, 244.750));
	add(entities.bedroll(10.813, 245.875));
	add(entities.benchtableTable(17.469, 240.708));
	add(entities.benchtableTaburet(19.813, 239.875));
	add(entities.benchtableTaburet(18.438, 238.250));
	add(entities.benchtableTaburetB(15.500, 239.833));
	add(entities.benchtableTaburetB(17.250, 241.042));
	add(entities.bottle2(19.156, 234.833));
	add(entities.brick(25.719, 235.917));
	add(entities.barrel2yellow(25.500, 235.542));
	add(entities.barrel2khaki(24.625, 240.000));
	add(entities.bowlBlueTall1(17.063, 240.792));
	add(entities.bowlBlueTall2(17.813, 240.750));
	add(entities.bowlGreyTall2(18.500, 241.000));
	addCampfireHam(11, 236);
	add(entities.cardboardbox(8.656, 247.667));
	add(entities.clothesrack1(9.344, 249.000));
	add(entities.crate1B(3.688, 233.625));
	add(entities.crate1ATall2(3.906, 233.667));
	add(entities.crate3ASide(4.531, 233.875));
	add(entities.crate1A(23.656, 241.792));
	add(entities.crate1B(23.188, 243.208));
	add(entities.crate1ATall2(23.406, 243.250));
	add(entities.crateCover4Tall2(23.406, 243.250));
	add(entities.crateCover2(23.656, 241.792));
	add(entities.crateCover1(23.188, 243.208));
	add(entities.drinkpink1Tall(17.625, 240.750));
	add(entities.drapis1Tall(16.938, 241.042));
	add(entities.ducttapeTall1(16.500, 233.083));
	add(entities.flowerpot1tall2(25.781, 236.042));
	add(entities.fridge1(5.469, 233.375));
	add(entities.hedgehog(24.063, 244.583));
	add(entities.hedgehog(24.125, 231.750));
	add(entities.hedgehog(24.969, 252.042));
	add(entities.lanternOnTable(4.656, 233.917));
	add(entities.lemonade2Tall(18.906, 240.708));
	add(entities.medkitGround2(3.531, 233.667));
	add(entities.medkitGround2(3.406, 234.167));
	add(entities.movecart(11.438, 230.958));
	add(entities.mrebox(9.813, 230.583));
	add(entities.mreboxTall(9.969, 230.625));
	add(entities.pooltable(5.531, 238.375));
	add(entities.poolball4Byellow(6.250, 239.083));
	add(entities.poolball3Bblue(4.063, 238.708));
	add(entities.poolball2Bblack(4.906, 239.583));
	add(entities.poolball2Aamber(6.531, 238.667));
	add(entities.poolball1Abrightred(5.281, 238.417));
	add(entities.poolcueheld(6.281, 240.208));
	add(entities.poolcue(7.438, 238.958));
	add(entities.potionred(3.625, 233.917));
	add(entities.potionpurple(3.469, 233.792));
	add(entities.radio1Tall(4.406, 238.792));
	add(entities.roadblock1(26.094, 238.458));
	add(entities.safe2(16.438, 233.000));
	add(entities.sewersBed1(15.813, 233.042));
	add(entities.shelterFlag(18.625, 232.125));
	add(entities.stableLibraryBookPile1(18.188, 248.875));
	add(entities.stableLibraryBookOpen3Tall(15.594, 247.875));
	add(entities.stablePoolTowel1(24.063, 243.000));
	add(entities.stablePoolTowel2(24.188, 241.958));
	add(entities.toolboxFull(23.469, 235.542));
	add(entities.trashbottle1(3.656, 225.500));
	add(entities.trashbottle2(4.094, 225.000));
	add(entities.trashbottlebroken2(3.063, 225.208));
	add(entities.wrench(16.875, 233.625));
	add(entities.screwdriver(17.313, 234.083));
	add(entities.table1metalstableonlyDouble(19.375, 232.833));
	add(entities.gunsmithRifleFlippedTall(19.313, 232.917));
	add(entities.ammobox1556white(16.000, 235.542));
	add(entities.ammobox2(18.188, 232.958));
	add(entities.ammobox3(18.094, 232.583));
	add(entities.shells7(16.063, 233.625));
	add(entities.shells7(16.031, 233.833));
	add(entities.shells7(15.875, 233.667));
	add(entities.crate2A(20.094, 235.083));
	add(entities.sewersTrash2(3.313, 224.458));
	add(entities.trashBychki2(4.281, 225.042));
	add(entities.trashCan1(4.375, 225.542));
	add(entities.trashCan10(2.875, 226.333));
	add(entities.sewersTrash3(4.719, 224.958));
	add(entities.trashPizzaBox(2.688, 225.917));
	add(entities.trashbottlebroken5(4.000, 226.792));
	add(entities.trashCan6(3.813, 226.000));
	add(entities.trashCan2(4.063, 226.333));
	add(entities.trashCan7(5.188, 226.833));
	add(entities.trashbottlebroken4(3.531, 226.333));
	add(entities.trashbottlebroken1(3.125, 227.125));
	add(entities.trashBychki1(3.656, 226.583));
	add(entities.pizzaSpoiledLying(4.656, 226.625));
	add(entities.bowlBlueStack(24.313, 242.875));
	add(entities.bowlGrey(23.750, 242.125));

	//! bottom slaver camp
	const bscX = 60;
	add(entities.barrel1red(bscX + 69.531, 277.375));
	add(entities.barrel1red(bscX + 80.531, 277.625));
	add(entities.barrel2blue(bscX + 79.688, 276.958));
	add(entities.barrel1yellowTall(bscX + 69.625, 277.500));
	add(entities.barrel1khakiTall(bscX + 80.469, 277.708));
	add(entities.barrelburied2yellow(bscX + 78.219, 275.500));
	add(entities.benchSeatH4(bscX + 68.531, 282.792));
	add(entities.benchSeatH6(bscX + 68.594, 283.542));
	add(entities.bottle1(bscX + 67.688, 282.667));
	add(entities.bottle2(bscX + 80.094, 278.167));
	add(entities.bottle1(bscX + 78.313, 277.583));
	add(entities.bottle1(bscX + 80.625, 278.083));
	add(entities.brick(bscX + 70.188, 276.667));
	add(entities.cage1top(bscX + 79.781, 285.208));
	add(entities.cage1top(bscX + 81.594, 282.875));
	add(entities.cage2new(bscX + 78.000, 285.083));
	add(entities.cage2top(bscX + 78.000, 285.958));
	add(entities.cageBroken3(bscX + 82.188, 283.375));
	add(entities.cage1(bscX + 79.781, 284.583));
	add(entities.cage1(bscX + 81.594, 282.250));
	add(entities.cageBroken1(bscX + 82.625, 284.417));
	add(entities.combatKnife(bscX + 68.813, 284.458));
	add(entities.cruxi1(bscX + 76.875, 269.167));
	addGoo(bscX + 80.969, 282.458);
	add(entities.deadPony2(bscX + 71.406, 269.958));
	add(entities.diyrevolver(bscX + 68.281, 284.667));
	add(entities.electroProd(bscX + 79.406, 279.042));
	add(entities.evergrain1(bscX + 80.750, 278.417));
	add(entities.evergrain1(bscX + 80.063, 277.875));
	add(entities.flowerpot1(bscX + 78.281, 275.958));
	add(entities.fridge1(bscX + 68.688, 278.333));
	add(entities.hedgehog(bscX + 70.844, 276.333));
	add(entities.lanternOn(bscX + 81.594, 284.458));
	add(entities.movecart(bscX + 92.125, 285.584));
	add(entities.movecartBlood(bscX + 92.125, 285.584));
	add(entities.radiosetFull(bscX + 79.344, 277.333));
	add(entities.safe1(bscX + 67.625, 278.875));
	add(entities.satana1(bscX + 79.500, 283.750));
	add(entities.shells7(bscX + 77.719, 282.542));
	add(entities.skeleton1(bscX + 79.406, 284.792));
	add(entities.skull1(bscX + 81.844, 282.500));
	add(entities.skull4(bscX + 80.344, 278.458));
	add(entities.stableLibraryBookOpen3(bscX + 78.125, 277.375));
	add(entities.stableLabPencil(bscX + 78.844, 277.625));
	add(entities.table1wide(bscX + 79.094, 277.333));
	add(entities.benchtableTaburet(bscX + 79.344, 278.625));
	add(entities.lanternOnTable(bscX + 78.469, 277.667));
	add(entities.whiskey1(bscX + 80.375, 277.958));
	add(entities.whiskey1Tall2(bscX + 69.469, 277.667));
	add(entities.grave(bscX + 87.750, 282.583));
	add(entities.grave(bscX + 88.938, 282.375));
	add(entities.grave(bscX + 90.125, 282.708));
	add(entities.grave(bscX + 91.313, 282.708));
	add(entities.skullStick1(bscX + 75.031, 259.083));
	add(entities.skeleton1Right(bscX + 70.813, 275.500));
	add(entities.trashbottlebroken2(bscX + 76.000, 259.208));
	add(entities.trashbottlebroken1(bscX + 73.063, 259.375));
	add(entities.trashbottlebroken3(bscX + 74.063, 259.083));
	add(entities.trashbottlebroken4(bscX + 71.906, 259.292));
	add(entities.skull1left(bscX + 70.844, 259.208));
	createLandmine(bscX + 72.844, 276.208, map, add, remove);
	createLandmine(bscX + 75.563, 275.833, map, add, remove);
	createLandmine(bscX + 79.531, 268.500, map, add, remove);
	createLandmine(bscX + 88.188, 276.583, map, add, remove);
	createLandmine(bscX + 92.188, 279.125, map, add, remove);
	createLandmine(bscX + 95.375, 286.000, map, add, remove);
	createLandmine(bscX + 62.250, 277.125, map, add, remove);
	createLandmine(bscX + 55.563, 283.167, map, add, remove);
	createLandmine(bscX + 60.500, 286.417, map, add, remove);
	createLandmine(bscX + 97.844, 282.667, map, add, remove);
	createLandmine(bscX + 83.219, 275.708, map, add, remove);
	createLandmine(bscX + 57.938, 278.708, map, add, remove);

	// !guns
	addWoodenFence(97, 31, 9, true, false, false);
	addWoodenFence(110, 31, 4, true, false, true);
	addWoodenFence(114, 24, 7, false, false, false);
	benchFront(99.5, 32.25, 'clean');
	benchFront(103.5, 32.25, 'broken');
	house2(97.625, 22, add);
	mill(112.84375, 26.125, add);
	add(entities.mm2homefront(98.031, 23.000));
	add(entities.mm2broke3(103.469, 22.000));
	add(entities.mm2broke2(103.063, 22.000));
	add(entities.mm2door(98.78125, 23.000));
	add(entities.gunsmithGunsign(110.5, 31.5));
	add(entities.gunsmithGunrack(101.156, 22.000));
	add(entities.table1wide(102.906, 23.125));
	add(entities.gunsmithRifle(102.875, 23.125));
	add(entities.powergenerator1(97.375, 23.067));
	add(entities.ammobox1green(101.531, 22.792));
	add(entities.ammobox1green(107.563, 19.458));
	add(entities.ammobox1greenTall(107.563, 19.458));
	add(entities.ammobox1brownTall2(107.563, 19.458));
	add(entities.ammobox1brown(107.281, 20.375));
	add(entities.table1wide(104.781, 15.250));
	add(entities.gunsmithMess(104.969, 16.000));
	add(entities.radiosetFull(104.938, 15.292));
	add(entities.ammobox1556yellowTall2(107.563, 19.417));
	add(entities.ammobox1556whiteTall(107.563, 19.417));
	add(entities.ammobox1556white(101.500, 22.792));
	add(entities.stableLibraryBook1(104.063, 15.250));
	add(entities.benchtableTaburetB(105.344, 16.333));
	add(entities.barrel1blue(97.094, 19.958));
	add(entities.barrel1khaki(97.313, 21.125));
	add(entities.barrel1redTall(97.125, 19.958));
	add(entities.ammobox2(104.438, 23.000));
	add(entities.ammobox3(104.250, 22.583));
	add(entities.shelterTable(100.969, 16.125));
	add(entities.sewersBed5(100.156, 17.250));
	add(entities.bowl2(100.875, 16.625));
	add(entities.teapot1tall(101.188, 16.500));
	add(entities.mug1(101.344, 16.625));
	add(entities.crate3BSide(99.719, 18.000));
	add(entities.crate3ASideTall(99.656, 18.042));
	add(entities.drapis1Tall2(99.750, 20.583));
	add(entities.radio1Tall(101.719, 22.834));
	add(entities.target2(118.813, 23.583));
	add(entities.target3(121.344, 23.417));
	add(entities.target1(124.063, 23.667));
	add(entities.shells6(122.938, 31.750));
	add(entities.shells7(120.188, 31.792));
	add(entities.shells3(121.063, 33.208));
	add(entities.shells4(119.000, 32.708));
	antennae(103.25, 16.75, true, true, add);
	add(entities.cartBody(112.938, 27.792));
	add(entities.cartBodyBack(112.938, 27.000));
	add(entities.cartCover1(112.938, 27.792));
	add(entities.crate1A(97.750, 30.458));
	add(entities.crate1BTall(97.531, 30.500));
	add(entities.crate1A(97.375, 29.375));
	add(entities.crateCover1(97.375, 29.375));
	add(entities.crateCover2Tall(97.531, 30.500));
	add(entities.crateCover4(97.750, 30.458));
	add(entities.crateEnclave(103.406, 17.542));
	add(entities.crate3B(98.781, 30.583));

	// !execution
	add(entities.bloodwall3(64.344, 43.042));
	add(entities.bloodwall2(62.750, 42.708));
	add(entities.bloodwall4(63.031, 43.042));
	add(entities.bloodwall5(64.188, 42.417));
	add(entities.grave(59.531, 55.292));
	add(entities.grave(59.625, 53.292));
	add(entities.shells1(64.750, 55.833));
	add(entities.shells6(62.313, 54.542));
	add(entities.shells7(63.813, 55.625));
	add(entities.shells7(62.688, 54.000));

	// ! copper caps
	add(entities.crate1B(177.125, 13.417));
	add(entities.crate1B(177.719, 14.417));
	add(entities.crate1ATall2(177.469, 14.417));
	tent1brownlong(174, 14.75, add);
	add(entities.barrel1blue(176.719, 14.375));
	add(entities.crate3ASide(178.531, 14.833));
	add(entities.crate2A(177.531, 15.250));
	add(entities.crate3BSideTall(178.531, 14.833));
	add(entities.table1wide(171.313, 12.167));
	add(entities.powergenerator1(174.969, 13.083));
	add(entities.capMedkitDecoration(170.875, 12.209));
	add(entities.bowlBlue(171.375, 12.209));
	add(entities.apple(171.594, 12.458));
	add(entities.pear(171.719, 12.625));
	add(entities.bottle1(171.969, 12.209));
	add(entities.tablefan2(171.375, 12.209));
	add(entities.mrebox(173.125, 13.667));
	add(entities.mreboxTall(173.125, 13.667));
	add(entities.dogHouse(167.188, 14.083));
	add(entities.bowlGrey(166.906, 14.458));
	add(entities.cartBody(177.844, 20.625));
	add(entities.cartBodyBack(177.844, 19.833));
	add(entities.cartCover2(177.844, 20.625));
	add(entities.barrel1red(178.031, 19.083));
	add(entities.barrel1redTall(166.813, 19.958));
	add(entities.barrel1khaki(167.531, 19.375));
	add(entities.barrel1blue(167.906, 20.292));
	add(entities.barrel1yellow(166.813, 19.958));
	add(entities.crateCover2(177.125, 13.417));
	add(entities.crateCover4Tall2(177.469, 14.417));
	add(entities.crateCover3(177.719, 14.417));
	add(entities.crate1A(169.188, 13.250));
	add(entities.ammobox3(170.094, 12.583));
	add(entities.ammobox2(169.938, 13.000));
	add(entities.toolboxFull(173.469, 14.292));
	add(entities.tradePost(171.000, 21.000));
	add(entities.tradePost(174.000, 21.000));
	add(entities.tradePostBanner(171.000, 21.000));
	addWoodenFence(166, 16, 5, false, false, false);
	addWoodenFence(166, 21, 5, true, true, false);
	addWoodenFence(174, 21, 5, true, false, false);
	addWoodenFence(179, 14, 7, false, false, true);
	add(entities.tumba3(174.0625, 15.625));
	add(entities.graffitiShop(174.0625, 15.625));
	add(entities.lanternTrader(174.313, 15.625));
	add(entities.radroachDead(166.625, 14.708));

	// ! center left island
	add(entities.table1metal(5.406, 121.000));
	add(entities.terminal1diag2(5.438, 121.917));
	add(entities.crateEnclave(4.188, 122.417));
	add(entities.crateEnclaveTall(4.188, 122.417));
	add(entities.crateEnclave(11.500, 118.708));
	add(entities.crateEnclaveTall(11.500, 118.708));
	add(entities.crateEnclave(7.938, 117.583));
	add(entities.bedrollopen(8.500, 115.542));
	add(entities.table1metal(11.344, 115.583));
	add(entities.radiosetMic(11.344, 115.625));
	add(entities.whiskey1(11.063, 116.000));
	add(entities.ammobox3(8.031, 118.542));
	add(entities.ammobox2(7.813, 118.833));
	antennae(5, 119.5, true, true, add);
	antennae(4, 121.5, false, false, add);
	tent3(10, 118, add);

	// ! raidcamp bottom right
	add(entities.benchSeatH3(341.000, 253.000));
	add(entities.benchSeatH4(341.000, 257.000));
	add(entities.cage1(345.438, 257.417));
	add(entities.cage1(337.469, 250.958));
	add(entities.cage1(336.438, 251.792));
	add(entities.cage2new(346.000, 255.917));
	add(entities.cage2new(337.500, 260.083));
	add(entities.cage2new(342.656, 250.167));
	add(entities.cage2newtop(337.500, 261.000));
	add(entities.cage2newtop(346.000, 256.833));
	add(entities.cage2newtop(342.656, 251.083));
	add(entities.cage1top(337.469, 251.583));
	add(entities.cage1top(336.438, 252.417));
	add(entities.cage1top(345.438, 258.042));
	add(entities.ammobox1green(343.438, 263.000));
	add(entities.ammobox1greenTall(343.438, 263.000));
	add(entities.ammobox1brown(342.969, 262.375));
	add(entities.skeleton1(329.000, 252.750));
	add(entities.skull1left(337.156, 258.042));
	add(entities.skullStick1(343.719, 259.125));
	add(entities.cruxi1(343.875, 252.125));
	addCampfireHam(341, 256);

	// ! tiny camp bottom right
	add(entities.clothesrack2(306.781, 285.000));
	add(entities.shelterSofaFront(306.375, 280.000));
	add(entities.mrebox(304.969, 280.458));
	add(entities.mreboxTall(305.125, 280.458));
	add(entities.mrebox(304.563, 281.500));
	add(entities.shelterStellar(306.313, 279.458));
	add(entities.campfire(306.969, 281.375));
	add(entities.radiosetRadioTall(308.844, 280.083));
	add(entities.roadblock1(309.094, 279.958));

	// ! camp on highway
	add(entities.benchtableBenchRuined(305.125, 201.250));
	add(entities.benchtableBenchRuined2(305.125, 204.500));
	add(entities.benchtableTableRuined(305.125, 204.000));
	antennae(301.5, 208.5, false, false, add);
	addCampfireHam(309, 204.125);
	tent3(307.75, 198.5, add);

	// ! electrostation
	add(entities.fencemetalleft(179.000, 200.5));
	add(entities.fencemetalleft(179.000, 216.5));
	add(entities.fencemetalleft(187.000, 216.5));
	add(entities.fencemetalright(182.000, 216.5));
	add(entities.fencemetalright(202.000, 200.5));
	add(entities.fencemetalright(202.000, 216.5));
	add(entities.fencemetalcenter1(188.000, 200.5));
	add(entities.fencemetalcenter1(190.000, 200.5));
	add(entities.fencemetalcenter1(192.000, 200.5));
	add(entities.fencemetalcenter1(194.000, 200.5));
	add(entities.fencemetalcenter1(196.000, 200.5));
	add(entities.fencemetalcenter1(198.000, 200.5));
	add(entities.fencemetalcenter1(200.000, 200.5));
	add(entities.fencemetalcenter1(186.000, 200.5));
	add(entities.fencemetalcenter1(184.000, 200.5));
	add(entities.fencemetalcenter1(182.000, 200.5));
	add(entities.fencemetalcenter1(180.000, 200.5));
	add(entities.fencemetalcenter1(200.000, 216.5));
	add(entities.fencemetalcenter1(180.000, 216.5));
	add(entities.fencemetalcenter1(188, 216.5));
	add(entities.fencemetalcenter1(190, 216.5));
	add(entities.fencemetalcenter1(192, 216.5));
	add(entities.fencemetalcenter1(194, 216.5));
	add(entities.fencemetalcenter1(196, 216.5));
	add(entities.fencemetalcenter1(198, 216.5));
	placeInColumn(179, 203.5, 16, 1, entities.fencemetalwire, add);
	placeInColumn(202, 203.5, 16, 1, entities.fencemetalwire, add);
	electrostation(184.25, 204, add);
	add(entities.electrostationLine(192.125, 203.000));
	add(entities.electrostationLine(198.125, 203.000));
	add(entities.electrostationLine(192.125, 206.000));
	add(entities.electrostationLine(192.125, 210.000));
	add(entities.electrostationLine(198.125, 206.000));
	add(entities.electrostationLine(198.125, 210.000));
	add(entities.electrostationLine(198.125, 214.000));
	add(entities.electrostationWire(192.125, 203.000));
	add(entities.electrostationWire(198.125, 203.000));
	add(entities.electrostationWire(192.125, 210.000));
	add(entities.electrostationWire(198.125, 206.000));
	add(entities.electrostationBox(193.1875, 214.042));
	add(entities.electrostationStick(190.375, 206.000));
	add(entities.electrostationStick(192.125, 206.000));
	add(entities.electrostationStick(193.000, 206.000));
	add(entities.electrostationStick(196.375, 210.000));
	add(entities.electrostationStick(199.000, 210.000));
	add(entities.electrostationStick(197.250, 214.000));
	add(entities.electrostationStick(199.875, 214.000));
	add(entities.electrostationStick(199.000, 214.000));

	// ! mountain town
	tentSquare(145.5, 10.5, 'green', true, add);
	tentSquare(160, 5, 'blue', false, add);
	house7(153, 6, add);
	house4(178, 4, add);
	add(entities.buildingToilet(164, 2.125));
	tentTriangle(185, 3.625, 'green', 'down', add);
	tentTriangle(181.5, 10, 'blue', 'up', add);
	tentTriangle(191, 5.25, 'brown', 'down', add);
	add(entities.benchtableTable(161.000, 11.000));
	add(entities.benchtableBench(161.000, 8.500));
	add(entities.benchtableBenchRuined2(161.000, 11.500));
	add(entities.bowl2Tall(162.063, 11.000));
	add(entities.bowlGreyTall2(159.688, 11.292));
	add(entities.mug1Tall2(162.375, 11.042));
	add(entities.bottle1Tall3(160.281, 11.333));
	add(entities.soup1Tall2(161.781, 11.042));
	add(entities.drinkpink1Tall(161.406, 11.208));
	add(entities.benchtableTaburet(158.906, 10.292));
	add(entities.shelterStellar(146.219, 9.000));
	add(entities.shelterCans2B(146.219, 9.000));
	add(entities.shelterCans4A(146.219, 9.000));
	add(entities.cartWheel(146.406, 9.167));
	add(entities.shelterCans3A(146.219, 9.000));
	add(entities.shelterSofaFront(159.719, 3.083));
	add(entities.tvSmallBackTall(160.719, 6.167));
	add(entities.powergenerator1(144.844, 9.042));
	add(entities.lanternOnTable(145.063, 9.125));
	add(entities.sewersBed3(144.063, 9.375));
	add(entities.trashBychki2(144.406, 9.792));
	add(entities.trashBychki4(158.438, 11.125));
	add(entities.trashCan11(144.188, 8.542));
	add(entities.trashCan2(144.094, 8.375));
	add(entities.ammobox2(146.688, 9.500));
	add(entities.movecart(157.406, 6.792));
	add(entities.tumba2(160.094, 5.708));
	add(entities.lemonade2(159.344, 3.375));
	add(entities.bucketwater(164.563, 3.292));
	add(entities.fridge1(173.875, 1.583));
	add(entities.fridge2(172.688, 1.833));
	add(entities.powergenerator1(189.250, 1.250));
	add(entities.cartBody(181.156, 4.875));
	add(entities.cartBodyBack(181.156, 4.083));
	add(entities.sewersBed4(180.031, 8.458));
	add(entities.sewersBed5(180.281, 7.333));
	add(entities.sewersBed7(182.313, 6.792));
	add(entities.bedrollopen(190.469, 1.792));
	add(entities.bedrollopen(190.344, 3.292));
	add(entities.bedroll(192.219, 3.125));
	add(entities.bowl2(189.844, 2.417));
	add(entities.ammobox1brown(191.875, 2.625));
	add(entities.ammobox1greenTall(191.531, 2.625));
	add(entities.ammobox1556yellowTall(191.531, 2.625));
	add(entities.shells1(191.219, 2.667));
	add(entities.ammobox3(182.781, 9.708));
	add(entities.ammobox2(182.969, 9.333));
	add(entities.stableLibraryBookOpen2(180.188, 8.792));
	add(entities.stableLibraryBookPile1(179.750, 8.625));
	add(entities.medkitGround2(180.094, 6.542));
	add(entities.syringered(180.094, 6.583));
	add(entities.syringegreen(180.156, 6.750));
	add(entities.potionmagenta(179.875, 7.250));
	add(entities.crate1A(175.063, 1.667));
	add(entities.crate1BTall(175.656, 2.542));
	add(entities.crate1B(176.156, 2.417));
	add(entities.crate2A(176.156, 3.167));
	add(entities.crate3BSide(175.219, 2.833));
	add(entities.crate3ASideTall(175.281, 2.875));
	add(entities.crate3ASide(174.531, 2.958));
	add(entities.crateCover1(176.156, 2.417));
	add(entities.crateCover4Tall(175.656, 2.542));
	add(entities.crateCover2(175.063, 1.667));
	add(entities.crate1B(162.875, 2.125));
	add(entities.ammobox1brown(162.594, 3.125));
	add(entities.crateEnclaveTall2(162.250, 3.125));
	add(entities.trashcontainer1(150.250, 6.625));
	add(entities.trashbin2a(148.781, 7.167));
	add(entities.trashPizzaBox(150.969, 4.167));
	add(entities.sewersTrash3(149.750, 6.500));
	add(entities.trashBychki3(150.250, 6.750));
	add(entities.trashBychki1(151.750, 5.958));
	add(entities.trashCan1(151.375, 7.000));
	add(entities.trashCan10(149.688, 7.000));
	add(entities.trashbottlebroken2(150.969, 7.208));
	add(entities.trashbottlebroken5(148.406, 7.542));
	add(entities.trashbottlebroken3(150.656, 6.833));
	add(entities.sewersTrash1(156.938, 5.708));
	add(entities.trashbottle1(151.094, 4.750));
	add(entities.trashbottlebroken4(150.719, 4.292));
	add(entities.barrel1blue(151.031, 3.542));
	add(entities.barrel1yellow(151.000, 2.000));
	add(entities.barrel1khaki(151.125, 2.792));
	add(entities.barrel1red(151.063, 1.042));
	add(entities.alarmclock(175.656, 3.292));
	add(entities.bathOldSide(185.594, 9.208));
	add(entities.blowtorchTall2(144.875, 9.042));
	add(entities.board1Tall(150.875, 6.625));
	add(entities.cardboardbox(193.750, 4.667));
	add(entities.clipboardLying(184.250, 2.250));
	add(entities.clock2(177.313, 4.208));
	add(entities.clothesrack1(153.375, 7.000));
	add(entities.clothesrack2(195.281, 2.750));
	add(entities.gardenTomatPlant(184.031, 1.125));
	add(entities.gardenPochva5(184.031, 3.250));
	add(entities.gardenPochva6(184.094, 3.250));
	add(entities.mmInbox2(189.688, 5.708));
	add(entities.newCan(156.656, 14.792));
	add(entities.ovenBack(157.688, 14.250));
	add(entities.fence1(191.938, 6.750));
	add(entities.sofa1(199.469, 1.083));
	add(entities.sewersBed6(185.438, 0.417));
	add(entities.gardenLeika2(186.156, 3.250));
	add(entities.fence1(161.813, 13.667));
	add(entities.fence1(157.281, 15.375));
	add(entities.fence2(145.594, 12.750));
	add(entities.fence3(170.688, 8.625));
	add(entities.fence1(175.969, 8.625));
	add(entities.newTank(156.906, 15.042));
	add(entities.newTires(183.938, 10.042));
	add(entities.bathRuinedSide(185.000, 7.958));
	add(entities.bucketwater(185.781, 7.500));
	add(entities.flowerpot1tall3(194.000, 4.667));
	add(entities.lanternOnWall(163.094, 3.250));
	add(entities.lanternOn(184.250, 10.292));

	//cloverpatches, waterrock, rock, trees, pines, bushes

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
		spawnSafe: point(newX + 16.359375, newY + 147.8125),
		triggerSafe: point(newX + 15.65625, newY + 135.625),
		speed: 'walker',
		automaticArea: rect(newX + 0.015625, newY + 134, 32, 26),
		boundary: rect(newX + 0.015625, newY + 134, 34, 26), // Area where entity is alowed to moved. If target corses this area it will atempt to find next sutable target in the bounds
		//predefinedDespawnTriggers: [point(55, 81)], // when target walks on depsawn trigger it will despawn entity
		//predefinedTriggers: [point(52, 84), point(55, 89), point(50, 91), point(46, 89), point(47, 84)], // manually set triggers ingores automaticArea
		//predefinedSpawns: [point(51, 88)], // will find closest point to target and spawn entity there ignores automaticArea
		 defaultTrigger: entities.trigger1x1,
	};

	const spawnableFeralGhoul: AutoSpawnable = {
		spawnables: [
			{ name: 'Feral ghoul', info: 'IByIejyVZlawhmxQSDGggTrEdjpXTDFLQSlPRCkpIhJ8XDZ8bzZWNRtsSBCubjnPYw+JTU1BOCIpIxOPcB9/ZSB/QyBOQiZfUzdhJg1THwpmKRBuKw/XhKAGoAIAAUhAIAwAAS6ACf/AAOaJAJTcAAigA9ECggKYoMIA4DYBbGsd8lAI+DGIFGU+IAcADStbWr/gBwC1rWrQP8CCEl8YEAOAWrSlK2/wA4Ba1s63z+A=' }
		],
		spawnSafe: point(newX + 9, newY + 153),
		triggerSafe: point(newX + 15.84375, newY + 148.375),
		speed: 'sprinter',
		automaticArea: rect(newX + 0.015625, newY + 151, 16, 9),
		boundary: rect(newX + 0, newY + 148.375, 19.75, 11.625),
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
		area: rect(newX + 136, newY + 29.25, 4.5, 0.75),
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
		area: rect(newX + 136, newY + 31.25, 4.5, 0.5),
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
