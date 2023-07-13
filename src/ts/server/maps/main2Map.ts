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
	cycleEntity, pickUpEntity, createAnimatedSkeleton, createLandmine, convertToKillable } from './utils/mapUtils';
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
	placeInRow, partyhouse, tower, grave, woodenbridge, antennae, caveElevator, pierBridge, house2, house3, house4, house5, house6, house7, barracks, tent1brownlong, tent1blueshort, tent1greenlong, tent2blue, tent2green, tent2brown, tent3, cargo, mill, farmbarn, farmhouse, placeInColumn,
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
const newY = 10;
const newCliffX = 68;
const newCliffY = 10;
const treesOn = false;

const copperCapsPos = point(newX + 38.375, newY + 41.625);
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


	addRaven(newX + 146.90625, newY + 15.84, 'Dodo', true);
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

		add(entities.snowRock(newX + 46, newY + 50));
		add(entities.snowRock(newX + 91, newY + 55));
		add(entities.snowRock(newX + 151.15625, newY + 63.2084));
		add(entities.snowRock(newX + 108, newY + 156.2917));
		add(entities.snowRock(newX + 46, newY + 93));

		add(entities.snowStatue(newX + 96.46875, newY + 119.875));

		add(entities.snowStump(newX + 129.0625, newY + 99.875));
		add(entities.snowStump(newX + 113.15625, newY + 91.5));
		add(entities.snowStump(newX + 102.21875, newY + 91.75));
		add(entities.snowPileTiny(newX + 53.34375, newY + 115));

		add(entities.drownedChar1Winter(newX + 102.46875, newY + 155.75));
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
		add(entities.cloverPatch3(newX + 153.9375, newY + 122));
		add(entities.cloverPatch3(newX + 82.25, newY + 126.625));
		add(entities.cloverPatch4(newX + 85.5, newY + 105.5));
		add(entities.cloverPatch5(newX + 82, newY + 113.54));
		add(entities.cloverPatch3(newX + 103.38, newY + 108.17));
		add(entities.cloverPatch3(newX + 106.09375, newY + 124.875));
		add(entities.cloverPatch5(newX + 107.6875, newY + 118.875));
		add(entities.cloverPatch5(newX + 105.91, newY + 107));
		add(entities.cloverPatch5(newX + 104.47, newY + 109.75));
		add(entities.cloverPatch4(newX + 117.47, newY + 97.17));
		add(entities.cloverPatch6(newX + 89.69, newY + 83.46));
		add(entities.cloverPatch6(newX + 108, newY + 73.88));
		add(entities.cloverPatch3(newX + 99, newY + 64.80));
		add(entities.cloverPatch5(newX + 97.78, newY + 66.63));
		add(entities.cloverPatch5(newX + 90.38, newY + 69.29));
		add(entities.cloverPatch6(newX + 80.59, newY + 53.42));
		add(entities.cloverPatch6(newX + 115.03, newY + 45.58));
		add(entities.cloverPatch7(newX + 84.66, newY + 55.29));
		add(entities.cloverPatch7(newX + 116.16, newY + 45.79));
		add(entities.cloverPatch5(newX + 81.72, newY + 54.29));
		add(entities.cloverPatch5(newX + 43.15625, newY + 76.375));
		add(entities.cloverPatch7(newX + 46.38, newY + 76.63));
		add(entities.cloverPatch3(newX + 69.98, newY + 48.58));
		add(entities.cloverPatch3(newX + 73.11, newY + 43));
		add(entities.cloverPatch5(newX + 67.27, newY + 48.31));
		add(entities.cloverPatch5(newX + 74.25, newY + 45.19));
		add(entities.cloverPatch6(newX + 69.94, newY + 47.40));

		add(entities.clover1(newX + 71.25, newY + 70));
		add(entities.cloverPatch4(newX + 55.38, newY + 148.38));
		add(entities.cloverPatch4(newX + 42.91, newY + 141.83));
		add(entities.cloverPatch5(newX + 64.66, newY + 145.75));
		add(entities.cloverPatch5(newX + 48.78, newY + 131));
		add(entities.cloverPatch6(newX + 46.34, newY + 131.96));
		add(entities.cloverPatch6(newX + 91.16, newY + 146.83));
		add(entities.cloverPatch6(newX + 134.22, newY + 149.08));
		add(entities.cloverPatch6(newX + 133.78, newY + 135.79));
		add(entities.cloverPatch4(newX + 156.84, newY + 109.63));
		add(entities.cloverPatch4(newX + 123.19, newY + 108.54));
		add(entities.cloverPatch3(newX + 152.09, newY + 91.63));
		add(entities.cloverPatch3(newX + 126.94, newY + 97.04));
		add(entities.cloverPatch7(newX + 149.22, newY + 81.13));
		add(entities.cloverPatch6(newX + 157.34, newY + 74));
		add(entities.cloverPatch3(newX + 50.125, newY + 118.458, newY + 0));
		add(entities.cloverPatch4(newX + 39.813, newY + 113.708, newY + 0));
		add(entities.cloverPatch5(newX + 44.563, newY + 120.792, newY + 0));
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

		createAnimatedSkeleton(newX + 63.4375, newY + 5.25, add);
		createAnimatedSkeleton(newX + 59.25, newY + 146.5, add);
		createAnimatedSkeleton(newX + 148.34375, newY + 104.875, add);
		createAnimatedSkeleton(newX + 122.09, newY + 28.42, add);

		createEyes(newX + 82.563, newY + 113.5);
		createEyes(newX + 82.563, newY + 113.5);
		createEyes(newX + 81.063, newY + 115.375);
		createEyes(newX + 83.031, newY + 116.417);
		createEyes(newX + 84.719, newY + 130.417);
		createEyes(newX + 86.688, newY + 131.542);
		createEyes(newX + 85.063, newY + 132.708);
		createEyes(newX + 106.969, newY + 117.958);
		createEyes(newX + 102.063, newY + 106);
		createEyes(newX + 103.531, newY + 105.542);
		createEyes(newX + 102.563, newY + 104.167);
		createEyes(newX + 108.563, newY + 116.958);
		createEyes(newX + 113.094, newY + 132.208);
		createEyes(newX + 111.063, newY + 130.458);
		createEyes(newX + 112.469, newY + 129.667);
		createEyes(newX + 110.781, newY + 133);
		createEyes(newX + 117.906, newY + 116.167);
		createEyes(newX + 119.094, newY + 113.917);
		createEyes(newX + 120.719, newY + 115.875);
		createEyes(newX + 130.594, newY + 126.25);
		createEyes(newX + 131.344, newY + 124.375);
		createEyes(newX + 132.688, newY + 125.5);
		createEyes(newX + 146.781, newY + 117.458);
		createEyes(newX + 147.594, newY + 115.208);
		createEyes(newX + 147.781, newY + 116.667);
		createEyes(newX + 148.813, newY + 117.542);
		createEyes(newX + 134.469, newY + 141.375);
		createEyes(newX + 135.344, newY + 139.542);
		createEyes(newX + 136.438, newY + 141.292);
		createEyes(newX + 132.313, newY + 152.167);
		createEyes(newX + 134, newY + 151.750);
		createEyes(newX + 58.094, newY + 136);
		createEyes(newX + 59.219, newY + 134.042);
		createEyes(newX + 60.063, newY + 136.917);
		createEyes(newX + 58.844, newY + 115.792);
		createEyes(newX + 59.5, newY + 113.375);
		createEyes(newX + 60.906, newY + 114.5);
		createEyes(newX + 60.563, newY + 116.542);
		createEyes(newX + 4.750, newY + 70.875);
		createEyes(newX + 2.969, newY + 70.458);
		createEyes(newX + 4.969, newY + 72.458);
		createEyes(newX + 2.531, newY + 73.083);
		createEyes(newX + 16.438, newY + 52);
		createEyes(newX + 14.781, newY + 51.333);
		createEyes(newX + 21.188, newY + 41.458);
		createEyes(newX + 22.469, newY + 38.875);
		createEyes(newX + 23.625, newY + 40.917);
		createEyes(newX + 3.813, newY + 28.375);
		createEyes(newX + 31.594, newY + 22.333);
		createEyes(newX + 32.688, newY + 21);
		createEyes(newX + 33.469, newY + 24);
		createEyes(newX + 81.188, newY + 34.125);
		createEyes(newX + 79.875, newY + 31.917);
		createEyes(newX + 78.719, newY + 34.167);
		createEyes(newX + 77.094, newY + 22.708);
		createEyes(newX + 79.063, newY + 24.125);
		createEyes(newX + 116.188, newY + 18.833);
		createEyes(newX + 146.813, newY + 11.208);
		createEyes(newX + 148.531, newY + 9.458);
		createEyes(newX + 145.719, newY + 39.417);
		createEyes(newX + 147.813, newY + 40.042);
		createEyes(newX + 146.906, newY + 37.750);
		createEyes(newX + 150.219, newY + 83.25);
		createEyes(newX + 150.656, newY + 80.375);
		createEyes(newX + 151.094, newY + 82.375);
		createEyes(newX + 149.344, newY + 80.208);
		createEyes(newX + 148.594, newY + 82.417);
		createEyes(newX + 149.813, newY + 81.875);
		createEyes(newX + 149.969, newY + 79.542);
		createEyes(newX + 148.375, newY + 81.333);
		createEyes(newX + 157.469, newY + 122.958);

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

		add(entities.jackoOn(newX + 155.219, newY + 91.958));
		add(entities.jacko54(newX + 72.625, newY + 30.8));
		add(entities.jacko62(newX + 6.625, newY + 38.958));
		add(entities.jacko75(newX + 40.594, newY + 117.167));
		add(entities.jacko54(newX + 97.90625, newY + 141.09));
		add(entities.jackoOn(newX + 129.938, newY + 15.55));
		add(entities.jacko65(newX + 104.125, newY + 8.17));
		add(entities.jacko90(newX + 95.5, newY + 18.750));
		add(entities.jackoOn(newX + 60.656, newY + 3.167));

		add(entities.jacko32(newX + 38.84375, newY + 42.5));
		add(entities.jacko32(newX + 25.65625, newY + 15.625));
		add(entities.jacko47(newX + 124.4375, newY + 93));
		add(entities.jacko90(newX + 146.8125, newY + 15.542));
		add(entities.jacko90(newX + 135.0625, newY + 65.292));
		add(entities.jacko90(newX + 48.84375, newY + 5.25));

		add(entities.jackoOn(newX + 15.1875, newY + 83.792));
		add(entities.jacko32(newX + 9.6875, newY + 74.792));
		add(entities.jacko90(newX + 9.75, newY + 68.042));
		add(entities.jacko65(newX + 54.03125, newY + 134.917));
		add(entities.jacko65(newX + 47.8125, newY + 142.92));
		add(entities.jacko75(newX + 96.9375, newY + 120.625));
		add(entities.jacko47(newX + 152, newY + 139));
		add(entities.jackoOn(newX + 109.21875, newY + 65.125));
		add(entities.jacko32(newX + 18.25, newY + 124.542));
		add(entities.jacko47(newX + 88.46875, newY + 64));
		createAnimatedSkeleton(newX + 66, newY + 61, add);
		createAnimatedSkeleton(newX + 127.97, newY + 4.67, add);
		createAnimatedSkeleton(newX + 53.31, newY + 99.88, add);
		createAnimatedSkeleton(newX + 146.72, newY + 153.25, add);
		createAnimatedSkeleton(newX + 25.1875, newY + 131.25, add);
		createAnimatedSkeleton(newX + 2.66, newY + 117.96, add);
		createAnimatedSkeleton(newX + 27.78125, newY + 25, add);
		createAnimatedSkeleton(newX + 159.1, newY + 120.2, add);

	} else {
		add(entities.deadPony(newX + 159.1, newY + 120.2));
		add(entities.deadPony(newX + 146.72, newY + 153.25));
		add(entities.deadPony(newX + 25.1875, newY + 131.25));
		add(entities.deadPony(newX + 2.66, newY + 117.96));
		add(entities.deadPony(newX + 53.31, newY + 99.88));
		add(entities.deadPony(newX + 127.8125, newY + 4.8));
		add(entities.deadPony(newX + 66, newY + 61));
		add(entities.lanternOnStatue(newX + 96.625, newY + 119.83333333333333));
		add(entities.lanternTrader(newX + copperCapsPos.x - 0.5, newY + copperCapsPos.y + 0.875));
		add(entities.rock2(newX + 50, newY + 87));
		add(entities.statuelunaFountain(newX + 96.46875, newY + 118.375));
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
		addDogDarkXmas(newX + 40.8125, newY + 44.625);
	} else {
		addDogDark(newX + 40.8125, newY + 44.625);
	}
	//add(entities.deadPony(126.75, 85.92));
	//add(entities.deadPony(100.94, 44.96));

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
		add(entities.chemlightGreen(newX + 88.594, newY + 89.500));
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
	map.spawns.set('guns', rect(newX + 21, newY + 18, 2, 1));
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
		createNPCNitroExpress(newX + 22.5, newY + 14.875, map, world),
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
	cliffWallDiagR(newCliffX + 111, newCliffY + 26);
	cliffWallDiagR(newCliffX + 114, newCliffY + 4);
	cliffWallDiagR(newCliffX + 111, newCliffY + 5);
	cliffWallDiagR(newCliffX + 114, newCliffY + 25);
	cliffWallDiagR(newCliffX + 104, newCliffY + 27);
	cliffWallDiagR(newCliffX + 89, newCliffY + 22);
	cliffWallDiagL(newCliffX + 95, newCliffY + 24);
	cliffWallDiagL(newCliffX + 96, newCliffY + 27);
	cliffWallDiagR(newCliffX + 55, newCliffY + 8);
	cliffWallDiagR(newCliffX + 9, newCliffY + 7);
	cliffWallDiagL(newCliffX + 13, newCliffY + 7);
	cliffWallDiagL(newCliffX + 25, newCliffY + 7);
	cliffWallDiagL(newCliffX + 27, newCliffY + 8);
	cliffWallDiagR(newCliffX + 17, newCliffY + 7);
	cliffWallDiagR(newCliffX + 6, newCliffY + 15);
	cliffWallDiagR(newCliffX + 8, newCliffY + 14);
	cliffWallDiagR(newCliffX + 3, newCliffY + 16);
	cliffWallDiagL(newCliffX + 23, newCliffY + 49);
	cliffWallDiagL(newCliffX + 13, newCliffY + 49);
	cliffWallDiagL(newCliffX + 9, newCliffY + 48);
	cliffWallDiagR(newCliffX + 17, newCliffY + 49);
	cliffWallDiagR(newCliffX + 5, newCliffY + 48);
	cliffWallDiagR(newCliffX + 30, newCliffY + 49);
	cliffWallDiagR(newCliffX + 32, newCliffY + 48);
	cliffWallDiagR(newCliffX + 42, newCliffY + 22);
	cliffWallDiagL(newCliffX + 31, newCliffY + 21);
	cliffWallDiagL(newCliffX + 36, newCliffY + 22);
	cliffWallDiagL(newCliffX + 28, newCliffY + 20);
	cliffWallDiagR(newCliffX + 51, newCliffY + 19);
	cliffWallDiagL(newCliffX + 47, newCliffY + 19);
	cliffWallDiagR(newCliffX + 45, newCliffY + 35);
	cliffWallDiagR(newCliffX + 44, newCliffY + 36);
	cliffWallDiagL(newCliffX + 52, newCliffY + 34);
	cliffWallDiagR(newCliffX + 58, newCliffY + 34);
	cliffWallDiagR(newCliffX + 66, newCliffY + 30);
	cliffWallDiagR(newCliffX + 67, newCliffY + 29);
	cliffWallDiagR(newCliffX + 73, newCliffY + 25);
	cliffWallDiagR(newCliffX + 77, newCliffY + 24);
	cliffWallDiagR(newCliffX + 83, newCliffY + 23);
	cliffWallDiagR(newCliffX + 115, newCliffY + 1);
	cliffWallDiagR(newCliffX + 68, newCliffY + 26);
	cliffWallDiagR(newCliffX + 53, newCliffY + 18);
	cliffWallDiagR(newCliffX + 33, newCliffY + 40);
	cliffWallDiagR(newCliffX + 35, newCliffY + 36);
	cliffWallDiagR(newCliffX + 59, newCliffY + 31);
	cliffWallDiagR(newCliffX + 54, newCliffY + 9);
	cliffWallDiagR(newCliffX + 34, newCliffY + 37);
	cliffWallDiagL(newCliffX + 40, newCliffY + 36);
	cliffWall(newCliffX + 53, newCliffY + 35, 5);
	cliffWall(newCliffX + 97, newCliffY + 28, 7);
	cliffWall(newCliffX + 105, newCliffY + 27, 6);
	cliffWall(newCliffX + 18, newCliffY + 7, 7);
	add(entities.cliffFix(newCliffX + 7, newCliffY + 15));
	cliffWall(newCliffX + 4, newCliffY + 16, 2);
	cliffWall(newCliffX + 0, newCliffY + 17, 3);
	cliffWall(newCliffX + 14, newCliffY + 50, 3);
	cliffWall(newCliffX + 6, newCliffY + 48, 3);
	cliffWall(newCliffX + 3, newCliffY + 49, 2);
	cliffWall(newCliffX + 10, newCliffY + 49, 3);
	cliffWall(newCliffX + 24, newCliffY + 50, 6);
	cliffWall(newCliffX + 37, newCliffY + 23, 5);
	cliffWall(newCliffX + 48, newCliffY + 20, 3);
	cliffWall3(newCliffX + 52, newCliffY + 19);
	cliffWall(newCliffX + 32, newCliffY + 22, 4);
	cliffWall(newCliffX + 29, newCliffY + 21, 2);
	cliffWall(newCliffX + 60, newCliffY + 31, 6);
	cliffWall3(newCliffX + 31, newCliffY + 49);
	cliffWall(newCliffX + 69, newCliffY + 26, 4);
	cliffWall(newCliffX + 112, newCliffY + 5, 2);
	cliffWall(newCliffX + 112, newCliffY + 26, 2);
	cliffWall(newCliffX + 74, newCliffY + 25, 3);
	cliffWall(newCliffX + 78, newCliffY + 24, 5);
	cliffWall(newCliffX + 84, newCliffY + 23, 5);
	cliffWall(newCliffX + 14, newCliffY + 8, 3);
	cliffWall1(newCliffX + 26, newCliffY + 8);
	cliffWall(newCliffX + 41, newCliffY + 37, 3);
	cliffWall(newCliffX + 36, newCliffY + 36, 4);

	add(entities.cliffDiag2(newCliffX + 55, newCliffY + 2));
	lockTile(map, newCliffX + 54, newCliffY + 3);
	add(entities.cliffDiag2(newCliffX + 113, newCliffY + 16));
	lockTile(map, newCliffX + 112, newCliffY + 17);
	add(entities.cliffDiag2(newCliffX + 114, newCliffY + 19));
	lockTile(map, newCliffX + 113, newCliffY + 20);
	add(entities.cliffDiag2(newCliffX + 111, newCliffY + 15));
	lockTiles(map, newCliffX + 110, newCliffY + 15, 3, 2);
	add(entities.cliffHor(newCliffX + 112, newCliffY + 16));

	cliffSideLeft(newCliffX + 46, newCliffY + 33, 5);
	cliffSideLeft(newCliffX + 59, newCliffY + 32, 5);
	cliffSideLeft(newCliffX + 115, newCliffY + 20, 8);
	cliffSideLeft(newCliffX + 114, newCliffY + 17, 2, true);
	cliffSideLeft(newCliffX + 111, newCliffY + 6, 9, true);
	cliffSideLeft(newCliffX + 115, newCliffY + 2, 5);
	cliffSideLeft(newCliffX + 116, newCliffY + 0, 4);
	cliffSideLeft(newCliffX + 90, newCliffY + 21, 4);
	cliffSideLeft(newCliffX + 33, newCliffY + 41, 10);
	cliffSideLeft(newCliffX + 18, newCliffY + 47, 5);
	cliffSideLeft(newCliffX + 10, newCliffY + 5, 5);
	cliffSideLeft(newCliffX + 9, newCliffY + 8, 9);
	cliffSideLeft(newCliffX + 43, newCliffY + 19, 6);
	cliffSideLeft(newCliffX + 54, newCliffY + 10, 11);
	cliffSideLeft(newCliffX + 56, newCliffY + 3, 8);
	cliffSideLeft(newCliffX + 55, newCliffY + 0, 2, true);
	cliffSideLeft(newCliffX + 68, newCliffY + 27, 5);
	cliffSideLeft(newCliffX + 34, newCliffY + 38, 5);

	cliffSideRight(newCliffX + 51, newCliffY + 33, 4);
	cliffSideRight(newCliffX + 46, newCliffY + 18, 4);
	cliffSideRight(newCliffX + 27, newCliffY + 9, 14);
	cliffSideRight(newCliffX + 12, newCliffY + 5, 5);
	cliffSideRight(newCliffX + 94, newCliffY + 21, 6);
	cliffSideRight(newCliffX + 95, newCliffY + 25, 5);
	cliffSideRight(newCliffX + 22, newCliffY + 47, 5);

	cliffVerLeft(newCliffX + 47, newCliffY + 18, 1);
	cliffVerLeft(newCliffX + 28, newCliffY + 9, 11);
	cliffVerLeft(newCliffX + 13, newCliffY + 5, 2);
	cliffVerLeft(newCliffX + 95, newCliffY + 21, 3);
	cliffVerLeft(newCliffX + 96, newCliffY + 25, 2);
	cliffVerLeft(newCliffX + 23, newCliffY + 47, 2);
	cliffVerLeft(newCliffX + 52, newCliffY + 33, 1);

	cliffVerRight(newCliffX + 54, newCliffY + 0, 2);
	cliffVerRight(newCliffX + 55, newCliffY + 3, 5);
	cliffVerRight(newCliffX + 53, newCliffY + 10, 8);
	cliffVerRight(newCliffX + 89, newCliffY + 21, 1);
	cliffVerRight(newCliffX + 115, newCliffY + 0, 1);
	cliffVerRight(newCliffX + 114, newCliffY + 2, 2);
	cliffVerRight(newCliffX + 110, newCliffY + 6, 9);
	cliffVerRight(newCliffX + 113, newCliffY + 17, 2);
	cliffVerRight(newCliffX + 114, newCliffY + 20, 5);
	cliffVerRight(newCliffX + 67, newCliffY + 27, 2);
	cliffVerRight(newCliffX + 33, newCliffY + 38, 2);
	cliffVerRight(newCliffX + 32, newCliffY + 41, 7);
	cliffVerRight(newCliffX + 17, newCliffY + 47, 2);
	cliffVerRight(newCliffX + 9, newCliffY + 5, 2);
	cliffVerRight(newCliffX + 8, newCliffY + 8, 6);
	cliffVerRight(newCliffX + 42, newCliffY + 19, 3);
	cliffVerRight(newCliffX + 45, newCliffY + 33, 2);
	cliffVerRight(newCliffX + 58, newCliffY + 32, 2);
	//trees
	if (treesOn) {
		addEntities(entities.tree5(newX + 79.875, newY + 4.125, 0));
		addEntities(entities.tree5(newX + 77.65625, newY + 7.875, 0));
		addEntities(entities.tree5(newX + 106.1875, newY + 16.958, 0));
		addEntities(entities.tree5(newX + 112.625, newY + 3.708, 0));
		addEntities(entities.tree5(newX + 112.25, newY + 17.958, 0));
		addEntities(entities.tree5(newX + 74.96875, newY + 3.667, 0));
		addEntities(entities.tree(newX + 77.6875, newY + 1.667, 0));
		addEntities(entities.tree(newX + 77.5625, newY + 19.917, 0));
		addEntities(entities.tree(newX + 66.75, newY + 2.667, 0));
		addEntities(entities.tree(newX + 32.15625, newY + 19.25, 0));
		addEntities(entities.tree(newX + 2.3125, newY + 3.583, 0));
		addEntities(entities.tree5(newX + 8.34375, newY + 6.625, 0));
		addEntities(entities.tree5(newX + 0.6875, newY + 15.958, 0));
		addEntities(entities.tree5(newX + 27.625, newY + 7.792, 0));
		addEntities(entities.tree5(newX + 40.71875, newY + 21.75, 0));
		addEntities(entities.tree5(newX + 54.21875, newY + 6.42, 0));
		addEntities(entities.tree5(newX + 29.03125, newY + 17.833, 0));
		addEntities(entities.tree5(newX + 68.0625, newY + 5.25, 0));
		addEntities(entities.tree5(newX + 83.21875, newY + 21.708, 0));
		addEntities(entities.tree5(newX + 64.8125, newY + 30.083, 0));
		addEntities(entities.tree5(newX + 65.84375, newY + 28.417, 0));
		addEntities(entities.tree5(newX + 70.90625, newY + 24.542, 0));
		addEntities(entities.tree5(newX + 54.84375, newY + 13, 0));
		addEntities(entities.tree5(newX + 52.125, newY + 22.708, 0));
		addEntities(entities.tree4(newX + 79.4375, newY + 5.917, 0));
		addEntities(entities.tree4(newX + 80.21875, newY + 9.292, 0));
		addEntities(entities.tree4(newX + 104.78125, newY + 17.208, 0));
		addEntities(entities.tree4(newX + 113.53125, newY + 20.125, 0));
		addEntities(entities.tree4(newX + 111.15625, newY + 2.083, 0));
		addEntities(entities.tree4(newX + 102.09375, newY + 26.292, 0));
		addEntities(entities.tree4(newX + 84.4375, newY + 22.042, 0));
		addEntities(entities.tree4(newX + 71.9375, newY + 24.833, 0));
		addEntities(entities.tree4(newX + 63.625, newY + 28.458, 0));
		addEntities(entities.tree4(newX + 69.875, newY + 3.5, 0));
		addEntities(entities.tree4(newX + 28.21875, newY + 18.5, 0));
		addEntities(entities.tree4(newX + 34.71875, newY + 25.292, 0));
		addEntities(entities.tree4(newX + 57.21875, newY + 32.917, 0));
		add(entities.tree3(newX + 54.25, newY + 14.625));
		add(entities.tree3(newX + 75.65625, newY + 5.542));
		add(entities.tree3(newX + 80.6875, newY + 12.125));
		add(entities.tree3(newX + 78.03125, newY + 3.625));
		add(entities.tree3(newX + 66.46875, newY + 4.5));
		add(entities.tree3(newX + 51.1875, newY + 23.5));
		add(entities.tree3(newX + 47.65625, newY + 2.25));
		add(entities.tree3(newX + 1.5625, newY + 15.375));
		add(entities.tree3(newX + 1.28125, newY + 5.125));
		add(entities.tree2(newX + 2.53125, newY + 5.542));
		add(entities.tree2(newX + 28.6875, newY + 20.125));
		add(entities.tree2(newX + 54.09375, newY + 7.958));
		add(entities.tree2(newX + 78.78125, newY + 7.375));
		add(entities.tree2(newX + 82.25, newY + 23.292));
		add(entities.tree2(newX + 113.875, newY + 21.292));
		add(entities.tree2(newX + 103.59375, newY + 16.583));
		add(entities.tree2(newX + 114.4375, newY + 1.208));
		addEntities(entities.tree7(newX + 73.75, newY + 4.875, 0));
		addEntities(entities.tree7(newX + 55.25, newY + 15.208, 0));
		addEntities(entities.pine(newX + 56.8125, newY + 5.417, 0));
		addEntities(entities.pine(newX + 67.40625, newY + 24.75, 0));
		addEntities(entities.pine(newX + 75.5625, newY + 13.625, 0));
		addEntities(entities.pine(newX + 72.71875, newY + 9.542, 0));
		addEntities(entities.pine(newX + 64.53125, newY + 18.25, 0));
		addEntities(entities.pine(newX + 110.75, newY + 24.833, 0));
		addEntities(entities.pine(newX + 108.6875, newY + 5.667, 0));
		addEntities(entities.pine(newX + 96.875, newY + 25.583, 0));
		addEntities(entities.pine(newX + 52.8125, newY + 8.25, 0));
		addEntities(entities.pine(newX + 30.03125, newY + 25.417, 0));
		addEntities(entities.pine(newX + 42.6875, newY + 36, 0));
		addEntities(entities.pine3(newX + 79.59375, newY + 13.708, 0));
		addEntities(entities.pine3(newX + 85.4375, newY + 21.583, 0));
		addEntities(entities.pine3(newX + 74.3125, newY + 7.333, 0));
		addEntities(entities.pine3(newX + 71.8125, newY + 2.750, 0));
		addEntities(entities.pine3(newX + 66.90625, newY + 6.875, 0));
		addEntities(entities.pine3(newX + 58.09375, newY + 3.875, 0));
		addEntities(entities.pine3(newX + 65.78125, newY + 9.542, 0));
		addEntities(entities.pine3(newX + 69.53125, newY + 25.042, 0));
		addEntities(entities.pine3(newX + 56.0625, newY + 18, 0));
		addEntities(entities.pine3(newX + 53.65625, newY + 22.292, 0));
		addEntities(entities.pine3(newX + 56.34375, newY + 33.542, 0));
		addEntities(entities.pine3(newX + 41.03125, newY + 35.375, 0));
		addEntities(entities.pine3(newX + 33.5625, newY + 26.083, 0));
		addEntities(entities.pine3(newX + 28.5625, newY + 25.708, 0));
		addEntities(entities.pine3(newX + 15.03125, newY + 11.5, 0));
		addEntities(entities.pine3(newX + 30.09375, newY + 2.667, 0));
		addEntities(entities.pine3(newX + 6.90625, newY + 19.583, 0));
		addEntities(entities.pine4(newX + 4.125, newY + 19.792, 0));
		addEntities(entities.pine4(newX + 58.53125, newY + 8.042, 0));
		addEntities(entities.pine4(newX + 56.65625, newY + 9.167, 0));
		addEntities(entities.pine4(newX + 54.5625, newY + 19.708, 0));
		addEntities(entities.pine4(newX + 78.4375, newY + 11.25, 0));
		addEntities(entities.pine4(newX + 86.71875, newY + 22.333, 0));
		addEntities(entities.pine4(newX + 109.5, newY + 9, 0));
		addEntities(entities.pine4(newX + 103.3125, newY + 26, 0));
		addEntities(entities.pine4(newX + 74.1875, newY + 11.875, 0));
		addEntities(entities.pine4(newX + 32.375, newY + 26.875, 0));
		addEntities(entities.pine4(newX + 44.125, newY + 34.375, 0));
		add(entities.tree2(newX + 30.6875, newY + 27.375));
		addEntities(entities.pine5(newX + 61.1875, newY + 29.083, 0));
		addEntities(entities.pine5(newX + 68.78125, newY + 23, 0));
		addEntities(entities.pine5(newX + 57.65625, newY + 11.292, 0));
		addEntities(entities.pine5(newX + 56.21875, newY + 12.917, 0));
		addEntities(entities.pine5(newX + 70.71875, newY + 7, 0));
		addEntities(entities.pine5(newX + 77.875, newY + 14.833, 0));
		addEntities(entities.pine5(newX + 73.59375, newY + 24.042, 0));
		addEntities(entities.pine5(newX + 71.65625, newY + 22, 0));
		addEntities(entities.pine5(newX + 97.78125, newY + 26.583, 0));
		addEntities(entities.pine5(newX + 112.25, newY + 25.292, 0));
		addEntities(entities.pine5(newX + 109.5625, newY + 3.792, 0));
		add(entities.tree2(newX + 110.6875, newY + 4.667, 0));
		addEntities(entities.pine5(newX + 100.5, newY + 16.625, 0));
		addEntities(entities.pine5(newX + 65.1875, newY + 19.75, 0));
		addEntities(entities.pine5(newX + 63.625, newY + 23, 0));
		addEntities(entities.pine4(newX + 63.1875, newY + 19.375, 0));
		addEntities(entities.pine3(newX + 66.40625, newY + 18.208, 0));
		addEntities(entities.pine3(newX + 62.59375, newY + 24.083, 0));
		addEntities(entities.pine3(newX + 69.28125, newY + 6.208, 0));
		addEntities(entities.pine3(newX + 62.53125, newY + 30.333, 0));
		add(entities.tree3(newX + 68.53125, newY + 7.708));
		add(entities.tree3(newX + 99.5, newY + 17.375));
		add(entities.tree3(newX + 100.9375, newY + 25.708));
		add(entities.tree3(newX + 113.25, newY + 23.583));
		add(entities.tree3(newX + 108.65625, newY + 10.5));
		addEntities(entities.tree4(newX + 66.09375, newY + 22.25, 0));
		addEntities(entities.tree4(newX + 71.53125, newY + 9.458, 0));
		addEntities(entities.tree7(newX + 74.71875, newY + 14.958, 0));
		addEntities(entities.tree5(newX + 64.65625, newY + 24.750, 0));
		addEntities(entities.tree5(newX + 59.625, newY + 29.625, 0));
		addEntities(entities.tree5(newX + 17.8125, newY + 22, 0));
		addEntities(entities.tree5(newX + 38.84375, newY + 34.167, 0));
		addEntities(entities.tree5(newX + 24.25, newY + 48.542, 0));
		addEntities(entities.tree(newX + 15, newY + 48.708, 0));
		addEntities(entities.tree(newX + 2.3125, newY + 24.792, 0));
		add(entities.tree2(newX + 22.5, newY + 1.083));
		add(entities.tree2(newX + 13.125, newY + 6.25));
		add(entities.tree3(newX + 18.875, newY + 5.875));
		add(entities.tree3(newX + 17, newY + 36));
		addEntities(entities.tree4(newX + 25.5, newY + 42.417, 0));
		addEntities(entities.tree5(newX + 5.84375, newY + 42.042, 0));
		addEntities(entities.tree5(newX + 6.21875, newY + 30, 0));
		addEntities(entities.tree4(newX + 18, newY + 34.792, 0));
		addEntities(entities.tree4(newX + 7.28125, newY + 33.75, 0));
		addEntities(entities.tree7(newX + 13.875, newY + 40.667, 0));
		addEntities(entities.pine4(newX + 14.1875, newY + 34.75, 0));
		addEntities(entities.pine4(newX + 1.90625, newY + 39.667, 0));
		addEntities(entities.pine5(newX + 6.90625, newY + 43.833, 0));
		addEntities(entities.pine5(newX + 30.625, newY + 47.042, 0));
		addEntities(entities.pine5(newX + 25.90625, newY + 31.5, 0));
		addEntities(entities.tree(newX + 22.28125, newY + 37.25, 0));
		addEntities(entities.tree5(newX + 33.03125, newY + 32.167, 0));
		addEntities(entities.tree5(newX + 29.25, newY + 34.417, 0));
		addEntities(entities.tree7(newX + 9.125, newY + 21.125, 0));
		addEntities(entities.tree7(newX + 32.28125, newY + 39.25, 0));
		addEntities(entities.pine4(newX + 11.34375, newY + 25.5, 0));
		addEntities(entities.pine3(newX + 15.53125, newY + 29.125, 0));
		addEntities(entities.pine3(newX + 12.78125, newY + 42.333, 0));
		addEntities(entities.pine3(newX + 28.78125, newY + 39.292, 0));
		addEntities(entities.pine3(newX + 27.15625, newY + 46.708, 0));

		addEntities(entities.pine(newX + 2.96875, newY + 57.125, 0));
		addEntities(entities.tree5(newX + 4.8125, newY + 61.5, 0));
		addEntities(entities.pine3(newX + 8.5625, newY + 61, 0));
		addEntities(entities.tree(newX + 3.25, newY + 68.5, 0));
		addEntities(entities.tree5(newX + 33.78125, newY + 44.25, 0));
		addEntities(entities.tree5(newX + 42.09375, newY + 43.25, 0));
		addEntities(entities.tree4(newX + 40.25, newY + 41.25, 0));
		add(entities.tree2(newX + 35.25, newY + 39.875, 0));
		addEntities(entities.tree5(newX + 153.28, newY + 5.58, 1));
		addEntities(entities.tree(newX + 147.40625, newY + 7.125, 0));
		addEntities(entities.tree5(newX + 155.03, newY + 8.08, 2));
		addEntities(entities.tree5(newX + 124.56, newY + 11.67, 1));
		addEntities(entities.tree(newX + 116.375, newY + 16.5, 1));
		add(entities.tree3(newX + 122, newY + 15));
		add(entities.tree2(newX + 119.8125, newY + 11.5));
		add(entities.tree3(newX + 128.125, newY + 27.125));
		addEntities(entities.tree5(newX + 121, newY + 7.25, 2));
		addEntities(entities.pine5(newX + 127.46875, newY + 4.5, 0));
		addEntities(entities.tree4(newX + 138.53, newY + 4.04, 2));
		addEntities(entities.tree5(newX + 125.72, newY + 36.83, 0));
		addEntities(entities.tree7(newX + 116.44, newY + 35, 1));
		addEntities(entities.tree5(newX + 117.53, newY + 32.25, 2));
		addEntities(entities.pine(newX + 141.28, newY + 37.29, 0));
		addEntities(entities.pine(newX + 135.19, newY + 34.88, 0));
		addEntities(entities.pine(newX + 144.84375, newY + 9.5, 0));

		addEntities(entities.tree(newX + 146.53125, newY + 35.875, 0));
		addEntities(entities.tree5(newX + 153.9375, newY + 34, 0));

		// harbor road
		addEntities(entities.tree5(newX + 12.91, newY + 64.13, 0));
		addEntities(entities.tree5(newX + 30.03, newY + 77.58, 1));
		addEntities(entities.tree7(newX + 21.22, newY + 69.17, 2));
		addEntities(entities.tree5(newX + 30.69, newY + 53, 0));
		addEntities(entities.tree5(newX + 30.94, newY + 62, 2));
		addEntities(entities.tree5(newX + 39.72, newY + 82.25, 0));
		addEntities(entities.pine(newX + 37.78, newY + 58.79, 0));

		// south-west forest
		addEntities(entities.pine(newX + 28.22, newY + 132.04, 0));
		addEntities(entities.pine(newX + 30.91, newY + 130.67, 0));
		addEntities(entities.pine(newX + 32.03, newY + 145.79, 0));
		addEntities(entities.pine(newX + 27.75, newY + 152.04, 0));
		addEntities(entities.pine(newX + 28.59, newY + 113.42, 0));
		addEntities(entities.pine(newX + 18.75, newY + 114.63, 0));
		addEntities(entities.pine(newX + 16.69, newY + 117.79, 0));
		addEntities(entities.pine(newX + 20.91, newY + 122.38, 0));
		addEntities(entities.pine(newX + 23.31, newY + 121.71, 0));
		addEntities(entities.pine(newX + 23.69, newY + 126.58, 0));
		addEntities(entities.pine(newX + 6.25, newY + 141.58, 0));
		addEntities(entities.pine(newX + 4.66, newY + 146.21, 0));
		addEntities(entities.pine(newX + 3.47, newY + 123.46, 0));
		addEntities(entities.pine(newX + 35, newY + 105.04, 0));
		addEntities(entities.pine(newX + 32, newY + 101.96, 0));
		addEntities(entities.pine(newX + 16.69, newY + 96.46, 0));
		addEntities(entities.pine(newX + 17.75, newY + 100, 0));
		addEntities(entities.pine(newX + 21.03, newY + 95.13, 0));
		addEntities(entities.pine(newX + 36.94, newY + 134.46, 0));
		addEntities(entities.pine(newX + 37.75, newY + 136.83, 0));
		add(entities.treeStump1(newX + 23.09, newY + 145.67));
		add(entities.treeStump2(newX + 30.78, newY + 132.92));
		add(entities.treeStump1(newX + 35.31, newY + 143.04));
		add(entities.treeStump2(newX + 18.31, newY + 124.13));
		add(entities.treeStump2(newX + 5.22, newY + 128.71));
		add(entities.treeStump1(newX + 22.22, newY + 147.25));
		add(entities.treeStump2(newX + 24.91, newY + 149.33));
		add(entities.treeStump2(newX + 17.09, newY + 125.88));
		addEntities(entities.pine(newX + 12.81, newY + 133.33, 0));
		addEntities(entities.pine(newX + 9.38, newY + 115.92, 0));
		addEntities(entities.pine(newX + 11.63, newY + 112.17, 0));
		addEntities(entities.pine(newX + 20.56, newY + 134.58, 0));
		addEntities(entities.pine(newX + 21.81, newY + 156.33, 0));
		addEntities(entities.pine5(newX + 10.94, newY + 136.04, 0));
		addEntities(entities.pine5(newX + 24.44, newY + 158.46, 0));
		addEntities(entities.pine5(newX + 22.47, newY + 133.29, 0));
		addEntities(entities.pine5(newX + 10.47, newY + 110.38, 0));
		addEntities(entities.pine4(newX + 9.72, newY + 133, 0));
		addEntities(entities.pine4(newX + 23.88, newY + 136.75, 0));
		add(entities.treeStump1(newX + 13.66, newY + 104.42));
		add(entities.treeStump1(newX + 29.03, newY + 100.88));
		add(entities.treeStump1(newX + 3.19, newY + 110.88));
		add(entities.treeStump1(newX + 35.84375, newY + 97.125));
		add(entities.treeStump1(newX + 13.13, newY + 88.33));
		add(entities.treeStump1(newX + 35.6875, newY + 86.292));
		addEntities(entities.pine(newX + 72.63, newY + 153.08, 0));
		addEntities(entities.pine(newX + 70.41, newY + 157.92, 0));
		addEntities(entities.pine5(newX + 80.75, newY + 158, 0));
		addEntities(entities.pine3(newX + 78.5, newY + 153, 0));
		addEntities(entities.pine4(newX + 77.0625, newY + 156.5, 0));
		addEntities(entities.tree5(newX + 76.75, newY + 149.5, 0));
		addTree(newX + 58.34375, newY + 156.5, 8, false, isHalloween);

		addEntities(entities.pine5(newX + 4.84, newY + 125.75, 0));
		addEntities(entities.pine5(newX + 30.91, newY + 154.46, 0));
		addEntities(entities.pine5(newX + 42.56, newY + 155.46, 0));
		addEntities(entities.pine5(newX + 31.88, newY + 106.21, 0));
		addEntities(entities.pine5(newX + 1.28, newY + 128.04, 0));
		addEntities(entities.pine5(newX + 37.41, newY + 94.33, 0));
		addEntities(entities.pine5(newX + 29.63, newY + 84.88, 0));
		addEntities(entities.pine5(newX + 13.41, newY + 101.63, 0));
		addEntities(entities.pine5(newX + 4.25, newY + 108.21, 0));
		addEntities(entities.pine5(newX + 27.28, newY + 115.88, 0));
		addEntities(entities.pine5(newX + 36, newY + 139.08, 0));
		addEntities(entities.pine5(newX + 36.41, newY + 61.08, 0));
		addEntities(entities.pine5(newX + 26.69, newY + 57.04, 0));
		addEntities(entities.pine5(newX + 6.28, newY + 54.46, 0));
		addEntities(entities.pine5(newX + 132.75, newY + 38.08, 0));
		addEntities(entities.pine5(newX + 158.625, newY + 25.5, 0));

		addEntities(entities.tree5(newX + 41.69, newY + 85, 0));
		addEntities(entities.tree5(newX + 24.91, newY + 79.29, 1));
		addEntities(entities.tree5(newX + 24.06, newY + 68.17, 2));
		addEntities(entities.tree5(newX + 10.5625, newY + 59, 0));
		addEntities(entities.tree5(newX + 33.06, newY + 56.04, 2));
		addEntities(entities.tree5(newX + 110, newY + 33.71, 1));
		addEntities(entities.tree5(newX + 103.63, newY + 46.04, 2));
		addEntities(entities.tree5(newX + 62.81, newY + 46.25, 0));

		addEntities(entities.tree7(newX + 136.78, newY + 8.79, 0));
		addEntities(entities.tree4(newX + 127.63, newY + 38.21, 2));
		addEntities(entities.tree4(newX + 117.03, newY + 8.42, 0));
		addEntities(entities.tree4(newX + 109.47, newY + 25.83, 1));
		addEntities(entities.tree7(newX + 1.4375, newY + 46, 0));
		addEntities(entities.tree4(newX + 28.96875, newY + 66, 1));
		addEntities(entities.tree4(newX + 25.59, newY + 84.79, 2));
		addEntities(entities.pine4(newX + 10.625, newY + 74, 0));
		add(entities.tree2(newX + 7.59375, newY + 74.5));
		add(entities.tree3(newX + 14.75, newY + 68));
		addEntities(entities.pine4(newX + 10.81, newY + 99.63, 0));
		addEntities(entities.pine4(newX + 19.47, newY + 127.13, 0));
		addEntities(entities.pine4(newX + 3.19, newY + 130.63, 0));
		addEntities(entities.pine4(newX + 28.06, newY + 155.58, 0));
		addEntities(entities.pine4(newX + 39.81, newY + 147.38, 0));
		addEntities(entities.pine4(newX + 40.75, newY + 132.83, 0));
		addEntities(entities.pine4(newX + 25.63, newY + 113.83, 0));
		addEntities(entities.pine4(newX + 36.47, newY + 102.96, 0));
		addEntities(entities.pine4(newX + 5.75, newY + 109.96, 0));
		addEntities(entities.pine(newX + 37.38, newY + 158.75, 0));
		addEntities(entities.pine(newX + 0.75, newY + 139.38, 0));
		addEntities(entities.pine5(newX + 2, newY + 137.63, 0));
		addEntities(entities.pine4(newX + 35.28, newY + 157.71, 0));
		addEntities(entities.pine5(newX + 34.09, newY + 148.13, 0));
		addEntities(entities.pine3(newX + 22.28, newY + 143, 0));
		addEntities(entities.pine3(newX + 2.09, newY + 141.83, 0));
		addEntities(entities.pine3(newX + 16.47, newY + 120.25, 0));
		addEntities(entities.pine3(newX + 38, newY + 105.08, 0));
		addEntities(entities.pine3(newX + 15.38, newY + 103.58, 0));
		addEntities(entities.pine3(newX + 41.34, newY + 94.21, 0));
		addEntities(entities.pine3(newX + 27.84, newY + 87.21, 0));
		addEntities(entities.pine3(newX + 25.63, newY + 58.58, 0));
		addEntities(entities.tree(newX + 79.28125, newY + 29.875, 0));
		addEntities(entities.tree5(newX + 69.75, newY + 29.75, 0));
		addEntities(entities.tree4(newX + 80.375, newY + 35, 0));
		add(entities.tree3(newX + 64.875, newY + 34.5));
		add(entities.tree3(newX + 78.53125, newY + 38.25));
		addEntities(entities.pine(newX + 38.969, newY + 112.417, 0));
		addEntities(entities.pine(newX + 46.563, newY + 121.458, 0));
		addEntities(entities.pine3(newX + 53.719, newY + 118.958, 0));
		addEntities(entities.pine3(newX + 36.688, newY + 114.875, 0));
		addEntities(entities.pine3(newX + 40.25, newY + 113.333, 0));
		add(entities.largeLeafedBush1(newX + 38.281, newY + 112.917));
		add(entities.largeLeafedBush3(newX + 46.063, newY + 121.958));
		add(entities.largeLeafedBush1(newX + 46.969, newY + 122.208));
		addEntities(entities.pine(newX + 52.969, newY + 114.750, 0));
		add(entities.tree2(newX + 40.875, newY + 122.458));
		addEntities(entities.tree5(newX + 50, newY + 114.083, 0));
		addEntities(entities.tree7(newX + 45.875, newY + 112.875, 0));
		add(entities.tree3(newX + 37.844, newY + 119.083));
		add(entities.treeStump1(newX + 48.25, newY + 114.292));
		add(entities.tree5Stump(newX + 44.375, newY + 112.458));
		addEntities(entities.tree(newX + 59.188, newY + 111.583, 0));
		add(entities.tree3(newX + 49.844, newY + 104.083));
		addEntities(entities.tree7(newX + 42, newY + 102.875, 0));
		addEntities(entities.tree5(newX + 52.375, newY + 106.792, 0));
		add(entities.tree2(newX + 50.375, newY + 104.583, 0));
		addEntities(entities.tree4(newX + 62.438, newY + 114.333, 0));
		add(entities.tree5Stump(newX + 72.031, newY + 110.083));
		add(entities.tree2(newX + 47.438, newY + 127.333));
		addEntities(entities.tree4(newX + 46.844, newY + 126.5, 0));
		addEntities(entities.tree4(newX + 155.18, newY + 100.04, 1));
		addEntities(entities.tree4(newX + 144.97, newY + 96.25, 0));
		addEntities(entities.pine(newX + 157, newY + 96.79, 0));
		add(entities.treeStump1(newX + 157.125, newY + 110.625));
		add(entities.treeStump1(newX + 158.75, newY + 112));
		add(entities.treeStump2(newX + 154.125, newY + 111.25));
		addEntities(entities.tree7(newX + 144.40625, newY + 136.292, 0));
		addTree(newX + 157.46875, newY + 119.5, 4);
		addTree(newX + 119, newY + 112, 4);
		addTree(newX + 102.3125, newY + 102, 3);
		addEntities(entities.tree5(newX + 84.53125, newY + 115.125, 1));
		add(entities.treeStump1(newX + 101.15625, newY + 127.75));
		addTree(newX + 85, 128.375, 0);

		addEntities(entities.tree5(newX + 103.09375, newY + 115.125, 0));
		addEntities(entities.pine(newX + 93.28125, newY + 112.25, 0));
		addEntities(entities.pine5(newX + 90, newY + 114.5, 0));
		add(entities.tree3(newX + 88.4375, newY + 127.625));
		add(entities.tree3(newX + 82.3125, newY + 116.75));
		add(entities.tree3(newX + 105.1875, newY + 113.75));
		addEntities(entities.pine4(newX + 108.5, newY + 126.5, 0));
		addEntities(entities.tree5(newX + 79.90625, newY + 118.25, 0));
		addEntities(entities.tree5(newX + 99.21875, newY + 112, 0));
		addEntities(entities.pine4(newX + 87.5, newY + 111.5, 0));
		addEntities(entities.pine(newX + 80, newY + 130.5, 0));
		addEntities(entities.tree7(newX + 76.875, newY + 115.5, 0));
		addEntities(entities.pine(newX + 89.90625, newY + 126.084, 0));
		addEntities(entities.tree5(newX + 97.125, newY + 126.542, 0));
		addEntities(entities.pine4(newX + 107.625, newY + 122.125, 0));
		addEntities(entities.pine3(newX + 105.75, newY + 124.75, 0));
		addEntities(entities.pine(newX + 108.84375, newY + 119.125, 0));
		add(entities.treeStump1(newX + 70, newY + 62.5));
		addEntities(entities.pine3(newX + 106.38, newY + 148.58, 0));
		addEntities(entities.pine4(newX + 115.94, newY + 148.25, 0));
		addEntities(entities.pine4(newX + 114.13, newY + 157.92, 0));
		addEntities(entities.pine5(newX + 104.25, newY + 151, 0));

		addEntities(entities.tree5(newX + 112.96, newY + 107.33, 1));
		addEntities(entities.tree5(newX + 100.84, newY + 92.20, 2));
		addEntities(entities.tree5(newX + 105.0625, newY + 78, 0));
		addEntities(entities.tree5(newX + 97.43, newY + 64.04, 1));
		addEntities(entities.tree5(newX + 116.28, newY + 44.75, 2));
		addEntities(entities.tree5(newX + 119.09375, newY + 70, 0));
		addEntities(entities.tree4(newX + 89.81, newY + 103.54, 0));
		addEntities(entities.tree4(newX + 110.78, newY + 92.29, 1));
		addEntities(entities.tree4(newX + 117.09, newY + 69, 2));

		addEntities(entities.pine(newX + 92.28, newY + 104.58, 0));
		addEntities(entities.pine(newX + 116.15, newY + 105.75, 0));
		addEntities(entities.pine(newX + 112.12, newY + 103.45, 0));
		addEntities(entities.pine(newX + 118.93, newY + 88.95, 0));
		addEntities(entities.pine(newX + 111.34, newY + 77.33, 0));
		addEntities(entities.pine(newX + 114.62, newY + 75.66, 0));
		addEntities(entities.pine4(newX + 100.46875, newY + 105.25, 0));
		addEntities(entities.pine3(newX + 58.78, newY + 110.04, 0));

		add(entities.treeStump1(newX + 105.31, newY + 89.12));
		add(entities.treeStump2(newX + 108.25, newY + 88.16));
		add(entities.treeStump1(newX + 113.37, newY + 91.54));
		add(entities.treeStump2(newX + 114.12, newY + 95.45));
		add(entities.treeStump1(newX + 108.84375, newY + 105.292));
		add(entities.treeStump2(newX + 107.46, newY + 100.62));
		add(entities.treeStump1(newX + 99.34, newY + 101.04));
		add(entities.treeStump2(newX + 101.12, newY + 95.12));
		add(entities.treeStump1(newX + 102.43, newY + 91.79));
		add(entities.treeStump2(newX + 117.03, newY + 48.66));
		add(entities.treeStump1(newX + 92.56, newY + 131.42));
		addEntities(entities.pine(newX + 52.69, newY + 130.42, 0));
		addEntities(entities.pine(newX + 49.81, newY + 133.709, 0));
		addEntities(entities.pine(newX + 46.75, newY + 141.167, 0));
		addEntities(entities.pine(newX + 57.56, newY + 143.92, 0));
		addEntities(entities.pine(newX + 52.38, newY + 150.42, 0));
		addEntities(entities.pine(newX + 41, newY + 144.83, 0));
		addEntities(entities.pine(newX + 44.06, newY + 151.17, 0));
		addEntities(entities.pine(newX + 103.19, newY + 131, 0));
		addEntities(entities.pine(newX + 97.88, newY + 133.33, 0));
		addEntities(entities.pine5(newX + 45.31, newY + 143.75, 0));
		addEntities(entities.pine5(newX + 53.94, newY + 153, 0));
		addEntities(entities.pine5(newX + 41.56, newY + 130.83, 0));
		addTree(newX + 58.63, newY + 132.58, 1);
		addEntities(entities.pine5(newX + 60.06, newY + 147.17, 0));
		addEntities(entities.pine5(newX + 43.69, newY + 133.25, 0));
		addEntities(entities.pine4(newX + 55.63, newY + 133.92, 0));
		addEntities(entities.pine4(newX + 50.31, newY + 152.83, 0));
		addEntities(entities.pine4(newX + 62.31, newY + 143.92, 0));
		addEntities(entities.pine4(newX + 98.03125, newY + 138, 0));
		addEntities(entities.pine4(newX + 64.19, newY + 149, 0));
		addEntities(entities.pine3(newX + 57, newY + 127.75, 0));
		addEntities(entities.pine3(newX + 62.31, newY + 151.17, 0));
		addEntities(entities.pine3(newX + 51, newY + 155.58, 0));
		addEntities(entities.pine3(newX + 90.06, newY + 130.33, 0));

		addEntities(entities.tree7(newX + 67.25, newY + 148, 0));
		addEntities(entities.tree5(newX + 66.1875, newY + 155.5, 0));
		addEntities(entities.pine5(newX + 93.31, newY + 128.58, 0));
		addEntities(entities.pine5(newX + 100.90625, newY + 135.292, 0));
		add(entities.treeStump2(newX + 139.31, newY + 132.38));
		add(entities.treeStump1(newX + 117.78, newY + 125.63));
		add(entities.treeStump2(newX + 125.66, newY + 111));
		add(entities.treeStump1(newX + 123.06, newY + 113.79));
		add(entities.treeStump2(newX + 124.13, newY + 117.71));
		add(entities.treeStump1(newX + 129.25, newY + 99.88));
		add(entities.treeStump1(newX + 154.72, newY + 54.83));
		add(entities.treeStump2(newX + 152.22, newY + 63.29));
		add(entities.treeStump1(newX + 149.84, newY + 67.58));
		add(entities.treeStump2(newX + 152.81, newY + 70.54));
		add(entities.treeStump1(newX + 154.06, newY + 64.63));
		add(entities.treeStump2(newX + 156, newY + 67.38));
		add(entities.treeStump1(newX + 156.56, newY + 61.29));
		add(entities.treeStump2(newX + 155.44, newY + 60.38));
		add(entities.treeStump1(newX + 157.41, newY + 56.67));

		// forest
		addTree(newX + 130.94, newY + 122.33, 2 + 4, isHalloween);
		addTree(newX + 134.94, newY + 137.42, 2, isHalloween, isHalloween);
		addTree(newX + 111.46875, newY + 128.292, 0 + 4, isHalloween);
		addTree(newX + 147.19, newY + 113.58, 2, isHalloween);
		addTree(newX + 132.31, newY + 148.75, 0, isHalloween);
		addEntities(entities.tree5(newX + 125.81, newY + 109, 0));
		addEntities(entities.tree5(newX + 119.31, newY + 122.75, 1));
		addEntities(entities.tree5(newX + 141.88, newY + 114.58, 2));
		addEntities(entities.tree5(newX + 118.69, newY + 138, 2));
		addEntities(entities.tree5(newX + 133.56, newY + 121.67, 0));
		addEntities(entities.tree7(newX + 130, newY + 97.17, 0));
		addEntities(entities.tree4(newX + 116, newY + 116.08, 1));
		addEntities(entities.tree4(newX + 133.44, newY + 108, 2));
		addEntities(entities.tree4(newX + 107.78125, newY + 130.5, 0));
		addEntities(entities.tree7(newX + 149.40, newY + 129.33, 2));
		addEntities(entities.tree4(newX + 141.81, newY + 85.67, 0));
		addEntities(entities.tree4(newX + 158.19, newY + 108.67, 1));
		add(entities.tree3(newX + 123, newY + 122));
		add(entities.tree3(newX + 139.63, newY + 116.25));
		add(entities.tree3(newX + 112.75, newY + 130.83));
		add(entities.tree3(newX + 156.59375, newY + 92.709));

		addEntities(entities.pine3(newX + 52, newY + 63, 0));
		addEntities(entities.pine4(newX + 53, newY + 67, 0));
		addEntities(entities.pine5(newX + 43, newY + 62, 0));
		addEntities(entities.pine(newX + 48, newY + 63, 0));

		addEntities(entities.pine3(newX + 113, newY + 104, 0));

		addEntities(entities.pine(newX + 93, newY + 53, 0));
		addEntities(entities.pine(newX + 97, newY + 57, 0));
		addEntities(entities.pine(newX + 94, newY + 62, 0));
		addEntities(entities.pine(newX + 64, newY + 91, 0));
		addEntities(entities.pine(newX + 59, newY + 95, 0));
		addEntities(entities.pine(newX + 63, newY + 98, 0));

		addEntities(entities.tree7(newX + 61.70, newY + 70, 0));
		addEntities(entities.tree4(newX + 47, newY + 74, 1));
		addEntities(entities.tree4(newX + 69, newY + 53, 2));
		addEntities(entities.tree4(newX + 88, newY + 57.70, 0));
		addEntities(entities.tree4(newX + 83, newY + 64, 1));
		addEntities(entities.tree4(newX + 76, newY + 82, 2));
		addEntities(entities.tree7(newX + 90, newY + 82.70, 1));
		addEntities(entities.tree4(newX + 95, newY + 80, 2));
		addEntities(entities.tree4(newX + 97, newY + 88, 0));
		addEntities(entities.tree4(newX + 83, newY + 96, 0));
		addEntities(entities.tree4(newX + 84, newY + 91, 1));
		addEntities(entities.tree5(newX + 86, newY + 46.25, 0));
		addEntities(entities.tree5(newX + 84, newY + 55, 1));
		addEntities(entities.tree5(newX + 63, newY + 71.60, 1));
		addEntities(entities.tree5(newX + 45, newY + 76, 0));
		addEntities(entities.tree5(newX + 82, newY + 80, 0));
		addEntities(entities.tree5(newX + 89, newY + 81, 2));
		addEntities(entities.tree5(newX + 98, newY + 85, 2));
		addEntities(entities.tree5(newX + 90, newY + 95, 0));
		addEntities(entities.tree5(newX + 78, newY + 90, 0));

		addEntities(entities.tree7(newX + 88.1875, newY + 33, 0));
		addEntities(entities.tree5(newX + 90.5, newY + 37.125, 0));

		addEntities(entities.tree4(newX + 71, newY + 47, 0));
		addEntities(entities.tree5(newX + 70, newY + 46, 1));
		add(entities.trees2[2](newX + 68, newY + 48));

		// trees - bottom right
		addTree(newX + 85, newY + 82, 0 + 8, isHalloween);
		addTree(newX + 81, newY + 92, 3, isHalloween, isHalloween);
		addTree(newX + 93, newY + 92, 0 + 8, isHalloween);
		addTree(newX + 97, newY + 82, 1 + 4, false, isHalloween);

		// tree stumps - right
		add(entities.treeStump2(newX + 91.5, newY + 68.5));


		// trees - 80x80
		addTree(newX + 107.28, newY + 114.20, 2, isHalloween);
		addTree(newX + 81.81, newY + 112.12, 0 + 8, isHalloween);
		// top right
		addTree(newX + 149.38, newY + 78.33, 1 + 4, isHalloween);

		addEntities(entities.pine4(newX + 141.25, newY + 48.25, 0));
		addEntities(entities.pine(newX + 138.31, newY + 52.33, 0));
		addEntities(entities.pine(newX + 148.25, newY + 49, 0));
		addEntities(entities.pine(newX + 155.06, newY + 46.17, 0));
		addEntities(entities.pine(newX + 157.38, newY + 49.17, 0));
		addEntities(entities.pine(newX + 150.56, newY + 60.42, 0));
		addEntities(entities.tree5(newX + 147.88, newY + 80.42, 2));
		addEntities(entities.tree5(newX + 154.31, newY + 93.33, 0));
		addEntities(entities.pine5(newX + 155.72, newY + 52.13, 0));
		addEntities(entities.pine5(newX + 139.66, newY + 54, 0));
		addEntities(entities.pine4(newX + 149.72, newY + 51.04, 0));
		addEntities(entities.pine4(newX + 142.09, newY + 57.75, 0));
		addEntities(entities.pine4(newX + 153.34, newY + 48.21, 0));
		addEntities(entities.pine3(newX + 147.63, newY + 53.96, 0));
		addEntities(entities.pine3(newX + 143.47, newY + 44.25, 0));
		addEntities(entities.pine3(newX + 139, newY + 57, 0));
		add(entities.treeStump1(newX + 125.5, newY + 48.25));
		add(entities.treeStump2(newX + 132, newY + 52));
		add(entities.treeStump1(newX + 133.5, newY + 46));
		addEntities(entities.pine3(newX + 72.78, newY + 64.13, 0));
		add(entities.largeLeafedBush1(newX + 13.59, newY + 64.79));
		add(entities.largeLeafedBush2(newX + 22.09, newY + 68.75));
		add(entities.largeLeafedBush2(newX + 30.25, newY + 53.67));
		add(entities.largeLeafedBush1(newX + 31.46, newY + 52.66));
		add(entities.largeLeafedBush4(newX + 33, newY + 49.25));
		add(entities.largeLeafedBush2(newX + 33.3125, newY + 48.5));
		add(entities.largeLeafedBush1(newX + 43.44, newY + 52));
		add(entities.largeLeafedBush2(newX + 70.69, newY + 45.71));
		add(entities.largeLeafedBush1(newX + 76.91, newY + 43.58));
		add(entities.largeLeafedBush2(newX + 77.75, newY + 44.17));
		add(entities.largeLeafedBush1(newX + 63.59, newY + 46.58));
		add(entities.largeLeafedBush2(newX + 76.71, newY + 60.76));
		add(entities.largeLeafedBush1(newX + 77.59, newY + 60));
		add(entities.largeLeafedBush2(newX + 80.88, newY + 53.21));
		add(entities.largeLeafedBush1(newX + 89.38, newY + 57.71));
		add(entities.largeLeafedBush2(newX + 104.41, newY + 45.79));
		add(entities.largeLeafedBush1(newX + 104.88, newY + 46.58));
		add(entities.largeLeafedBush2(newX + 105.81, newY + 44.88));
		add(entities.largeLeafedBush1(newX + 104.47, newY + 32.75));
		add(entities.largeLeafedBush2(newX + 103.72, newY + 33.33));
		add(entities.largeLeafedBush1(newX + 6.75, newY + 54.875));
		add(entities.largeLeafedBush2(newX + 125.03, newY + 37));
		add(entities.largeLeafedBush1(newX + 119.56, newY + 47.92));
		add(entities.largeLeafedBush2(newX + 124.69, newY + 26.54));
		add(entities.largeLeafedBush1(newX + 125.56, newY + 26));
		add(entities.largeLeafedBush1(newX + 121.69, newY + 7.92));
		add(entities.largeLeafedBush2(newX + 157.03, newY + 66.88));
		add(entities.largeLeafedBush1(newX + 152.81, newY + 89.54));
		add(entities.largeLeafedBush2(newX + 151.81, newY + 81.04));
		add(entities.largeLeafedBush1(newX + 152.06, newY + 82));
		add(entities.largeLeafedBush2(newX + 146.66, newY + 94.96));
		add(entities.largeLeafedBush1(newX + 156.56, newY + 106.71));
		add(entities.largeLeafedBush2(newX + 156.63, newY + 107.92));


		add(entities.largeLeafedBush2(newX + 131.53, newY + 121.92));
		add(entities.largeLeafedBush1(newX + 132.44, newY + 133.67));
		add(entities.largeLeafedBush2(newX + 132.84, newY + 134.83));
		add(entities.largeLeafedBush1(newX + 139, newY + 131.58));
		add(entities.largeLeafedBush2(newX + 125, newY + 137.83));
		add(entities.largeLeafedBush1(newX + 123.41, newY + 138.33));
		add(entities.largeLeafedBush2(newX + 119.81, newY + 136.96));
		add(entities.largeLeafedBush1(newX + 122.38, newY + 120.63));
		add(entities.largeLeafedBush1(newX + 113.66, newY + 130.13));
		add(entities.largeLeafedBush2(newX + 112, newY + 118.17));
		add(entities.largeLeafedBush1(newX + 107.94, newY + 113.83));
		add(entities.largeLeafedBush2(newX + 108.06, newY + 114.79));
		add(entities.largeLeafedBush1(newX + 105.28, newY + 105.88));
		add(entities.largeLeafedBush2(newX + 121.81, newY + 107.25));
		add(entities.largeLeafedBush1(newX + 122.84, newY + 107.63));
		add(entities.largeLeafedBush2(newX + 81, newY + 112.33));
		add(entities.largeLeafedBush1(newX + 81.69, newY + 113.21));

		add(entities.largeLeafedBush2(newX + 108, newY + 147.17));
		add(entities.largeLeafedBush1(newX + 117.75, newY + 153.38));
		add(entities.largeLeafedBush2(newX + 118.44, newY + 152.58));
		add(entities.largeLeafedBush1(newX + 132.625, newY + 149.5));
		add(entities.largeLeafedBush2(newX + 125.53, newY + 145.4));
		add(entities.largeLeafedBush1(newX + 124.72, newY + 145.5));
		add(entities.largeLeafedBush2(newX + 145.03, newY + 144.92));
		add(entities.largeLeafedBush1(newX + 118.06, newY + 124.92));
		add(entities.largeLeafedBush2(newX + 116.03, newY + 94.42));
		add(entities.largeLeafedBush2(newX + 105.25, newY + 78.75));
		add(entities.largeLeafedBush1(newX + 87.47, newY + 89.54));
		add(entities.largeLeafedBush2(newX + 87.97, newY + 90));
		add(entities.largeLeafedBush1(newX + 79.59, newY + 84));
		add(entities.largeLeafedBush2(newX + 77.88, newY + 85.25));
		add(entities.largeLeafedBush1(newX + 80.34, newY + 91.42));
		add(entities.largeLeafedBush2(newX + 90.81, newY + 78.63));
		add(entities.largeLeafedBush1(newX + 98, newY + 63.71));
		add(entities.largeLeafedBush2(newX + 42.41, newY + 84.79));
		add(entities.largeLeafedBush1(newX + 39.19, newY + 82.92));
		add(entities.largeLeafedBush2(newX + 30.78, newY + 77.13));
		add(entities.largeLeafedBush1(newX + 31.16, newY + 78.08));

		add(entities.largeLeafedBush1(newX + 14.09, newY + 90.08));
		add(entities.largeLeafedBush2(newX + 14.97, newY + 89.17));
		add(entities.largeLeafedBush1(newX + 31.59, newY + 109.83));
		add(entities.largeLeafedBush2(newX + 51.13, newY + 95.04));
		add(entities.largeLeafedBush1(newX + 50.34, newY + 95.54));
		add(entities.largeLeafedBush2(newX + 52.25, newY + 96.21));
		add(entities.largeLeafedBush1(newX + 67.65, newY + 81.45));
		add(entities.largeLeafedBush4(newX + 44.16, newY + 53.21));
		add(entities.largeLeafedBush3(newX + 31.16, newY + 53.67));
		add(entities.largeLeafedBush3(newX + 20.72, newY + 69.42));
		add(entities.largeLeafedBush4(newX + 12.88, newY + 65.04));
		add(entities.largeLeafedBush3(newX + 5.8125, newY + 54.75));
		add(entities.largeLeafedBush3(newX + 105.63, newY + 45.58));
		add(entities.largeLeafedBush4(newX + 117.41, newY + 49.58));
		add(entities.largeLeafedBush3(newX + 73.91, newY + 66.96));
		add(entities.largeLeafedBush4(newX + 76.68, newY + 59.87));
		add(entities.largeLeafedBush3(newX + 84.06, newY + 64.33));
		add(entities.largeLeafedBush4(newX + 81, newY + 53.67));
		add(entities.largeLeafedBush3(newX + 76.72, newY + 44.54));
		add(entities.largeLeafedBush4(newX + 62.81, newY + 46.92));
		add(entities.largeLeafedBush3(newX + 70.41, newY + 46.63));
		add(entities.largeLeafedBush3(newX + 30.34, newY + 78.54));
		add(entities.largeLeafedBush4(newX + 39.84, newY + 83.38));
		add(entities.largeLeafedBush3(newX + 42.06, newY + 85.42));
		add(entities.largeLeafedBush4(newX + 50.94, newY + 96.17));
		add(entities.largeLeafedBush3(newX + 30.97, newY + 110.46));
		add(entities.largeLeafedBush4(newX + 13.75, newY + 95.92));
		add(entities.largeLeafedBush3(newX + 14.41, newY + 95.67));
		add(entities.largeLeafedBush4(newX + 14.88, newY + 90.13));
		add(entities.largeLeafedBush3(newX + 26.59375, newY + 120));
		add(entities.largeLeafedBush4(newX + 95.78, newY + 146.63));
		add(entities.largeLeafedBush3(newX + 108.44, newY + 148));
		add(entities.largeLeafedBush4(newX + 93.25, newY + 131.96));
		add(entities.largeLeafedBush3(newX + 125.56, newY + 146.2));
		add(entities.largeLeafedBush4(newX + 123.97, newY + 139.04));
		add(entities.largeLeafedBush3(newX + 120.59, newY + 137.38));
		add(entities.largeLeafedBush4(newX + 118.65625, newY + 153.459));
		add(entities.largeLeafedBush3(newX + 111.16, newY + 152.63));
		add(entities.largeLeafedBush3(newX + 131.75, newY + 149.25));
		add(entities.largeLeafedBush3(newX + 144.16, newY + 144.96));
		add(entities.largeLeafedBush3(newX + 132.09, newY + 135.33));
		add(entities.largeLeafedBush4(newX + 138.16, newY + 131.88));
		add(entities.largeLeafedBush3(newX + 152.63, newY + 131.21));
		add(entities.largeLeafedBush3(newX + 131.56, newY + 122.79));
		add(entities.largeLeafedBush4(newX + 122.16, newY + 121));
		add(entities.largeLeafedBush3(newX + 122.22, newY + 107.92));
		add(entities.largeLeafedBush4(newX + 117.28, newY + 125.38));
		add(entities.largeLeafedBush3(newX + 111, newY + 129));
		add(entities.largeLeafedBush4(newX + 112.44, newY + 119.13));
		add(entities.largeLeafedBush3(newX + 107.25, newY + 115.04));
		add(entities.largeLeafedBush3(newX + 105.34, newY + 106.79));

		add(entities.largeLeafedBush3(newX + 87.47, newY + 91.08));
		add(entities.largeLeafedBush4(newX + 79.84, newY + 85.33));
		add(entities.largeLeafedBush3(newX + 104.3125, newY + 78.75));
		add(entities.largeLeafedBush4(newX + 98.38, newY + 85.96));
		add(entities.largeLeafedBush3(newX + 114.09, newY + 92.21));
		add(entities.largeLeafedBush4(newX + 115.81, newY + 95.21));
		add(entities.largeLeafedBush3(newX + 117.38, newY + 69.625));
		add(entities.largeLeafedBush4(newX + 147.13, newY + 95.75));
		add(entities.largeLeafedBush3(newX + 142.53, newY + 98.54));
		add(entities.largeLeafedBush4(newX + 157.44, newY + 107.33));
		add(entities.largeLeafedBush3(newX + 152.19, newY + 90.08));
		add(entities.largeLeafedBush3(newX + 151.38, newY + 82.42));
		add(entities.largeLeafedBush4(newX + 157.28, newY + 67.79));
		add(entities.largeLeafedBush3(newX + 157.97, newY + 57.375));
		add(entities.largeLeafedBush4(newX + 125.06, newY + 27.17));
		add(entities.largeLeafedBush3(newX + 125.66, newY + 38.25));
		add(entities.largeLeafedBush4(newX + 119.09, newY + 48.54));
		add(entities.largeLeafedBush3(newX + 116.81, newY + 35.83));
		add(entities.largeLeafedBush4(newX + 152.53, newY + 5.75));
		add(entities.largeLeafedBush3(newX + 121.41, newY + 8.63));
		add(entities.largeLeafedBush4(newX + 109.75, newY + 26.25));
		add(entities.largeLeafedBush3(newX + 109.38, newY + 35.46));
		add(entities.largeLeafedBush1(newX + 84.84375, newY + 115.459));
		add(entities.largeLeafedBush2(newX + 104.875, newY + 117));
		add(entities.largeLeafedBush3(newX + 81.5625, newY + 122));
		add(entities.largeLeafedBush4(newX + 93.90625, newY + 112.709));
		add(entities.largeLeafedBush2(newX + 93.09375, newY + 112.959));
		add(entities.largeLeafedBush1(newX + 85.5, newY + 129));
		add(entities.largeLeafedBush4(newX + 87.21875, newY + 112.292));
		add(entities.largeLeafedBush2(newX + 143.875, newY + 135.79));
		add(entities.largeLeafedBush1(newX + 143.5625, newY + 136.75));
		add(entities.largeLeafedBush4(newX + 144.09375, newY + 137.46));

		add(entities.largeLeafedBush1(newX + 156.71875, newY + 120.417));
	}

	//qwer
	add(entities.movecart(newX + 32.5625, newY + 10.042));
	add(entities.shelterSofaFront(newX + 37.53125, newY + 3.75));
	add(entities.shelterStellar(newX + 33.78125, newY + 3.875));
	add(entities.cartWheel(newX + 32.5, newY + 4));
	add(entities.cartBody(newX + 52.5625, newY + 6.5));
	add(entities.cartBodyBack(newX + 52.5625, newY + 5.875));
	add(entities.shelterCans2A(newX + 33.78125, newY + 3.875));
	add(entities.shelterCans4A(newX + 33.78125, newY + 3.875));
	add(entities.shelterCans3B(newX + 33.78125, newY + 3.875));
	add(entities.retrochairleftA(newX + 32.34375, newY + 4.083));
	add(entities.trashbottle1(newX + 37, newY + 4.583));
	add(entities.trashbottlebroken1(newX + 54.53125, newY + 14.208));
	add(entities.trashbottlebroken2(newX + 40.8125, newY + 26.125));
	add(entities.buildingToilet(newX + 26.5, newY + 2));
	add(entities.tumba2(newX + 38, newY + 5.75));
	add(entities.sewersBed2(newX + 28.375, newY + 11.792));
	add(entities.sewersBed3(newX + 28.375, newY + 10.792));
	add(entities.clothesrack1(newX + 21.53125, newY + 6.125));
	add(entities.target1(newX + 25.15625, newY + 12.208));
	add(entities.target3(newX + 20.75, newY + 22));
	add(entities.ammobox2(newX + 36.65625, newY + 3.958));
	add(entities.ammobox3(newX + 51.96875, newY + 11.875));
	add(entities.ammobox3(newX + 52.125, newY + 11.417));
	add(entities.ammobox2(newX + 52.28125, newY + 12.292));
	add(entities.ammobox2(newX + 49.84375, newY + 12.708));
	add(entities.ammobox3(newX + 49.6875, newY + 13.208));
	add(entities.locker1metal(newX + 30.03125, newY + 10.625));
	add(entities.locker2metal(newX + 29.09375, newY + 10.792));
	add(entities.fridge1(newX + 48.4375, newY + 5.75));
	add(entities.bedrollopen(newX + 50.40625, newY + 10.75));
	add(entities.bedroll(newX + 40.1875, newY + 17.875));
	add(entities.bedroll(newX + 39.34375, newY + 17.833));
	add(entities.safe2(newX + 38.25, newY + 18.75));
	add(entities.bottle1(newX + 38.625, newY + 18.958));
	add(entities.posterPinkieTall(newX + 29.625, newY + 9.917));
	add(entities.cardboardbox(newX + 32.03125, newY + 3.875));
	add(entities.sofa1(newX + 49.03125, newY + 17.042));
	add(entities.radio1Tall(newX + 38.71875, newY + 5.792));
	add(entities.bucketwater(newX + 26.96875, newY + 3.125));
	add(entities.sparklecola1(newX + 49.75, newY + 17.375));
	add(entities.lanternOn(newX + 52.5625, newY + 14.792));
	add(entities.lanternOn(newX + 40.71875, newY + 6.292));
	add(entities.lanternOn(newX + 47.78125, newY + 23.542));
	add(entities.lanternOn(newX + 31.8125, newY + 12.292));
	add(entities.lanternOn(newX + 20.9375, newY + 14.875));
	add(entities.lanternOn(newX + 20.125, newY + 21.625));

	add(entities.collider2x1nofly(newX + 32.25, newY + 4));
	add(entities.collider1x1nofly(newX + 35, newY + 5));

	add(entities.benchtableBenchRuined2 (newX + 15, newY + 4.75));
	add(entities.benchtableTableRuined (newX + 15, newY + 7));

	add(entities.fence1(newX + 49, newY + 19.625));
	add(entities.fence2(newX + 39, newY + 22.625));
	add(entities.fence2(newX + 55, newY + 34.625));
	add(entities.fence3(newX + 20.875, newY + 6.625));
	add(entities.fence1(newX + 0.84375, newY + 16.625));
	add(entities.fence3(newX + 100, newY + 27.625));
	add(entities.fence2(newX + 107.375, newY + 26.625));

	add(entities.benchFront3(newX + 33.375, newY + 20.25));
	add(entities.benchSeatH3(newX + 33.375, newY + 20.25));
	tent2brown(newX + 50.90625, newY + 14, add);
	tent2green(newX + 39.0625, newY + 21, add);
	cargo(newX + 29.40625, newY + 13, true, 1, false, 2, add);
	add(entities.crate1A(newX + 31.34375, newY + 9.875));
	add(entities.crate1B(newX + 31.5, newY + 11.125));
	add(entities.crate1ATall(newX + 31.125, newY + 11.17));
	add(entities.barrel1red(newX + 31.0625, newY + 11.75));
	add(entities.barrel1blueTall(newX + 31.0625, newY + 11.75));
	add(entities.barrel1khaki(newX + 31.125, newY + 12.5));
	add(entities.barrel1yellow(newX + 32, newY + 12));
	house6(newX + 29.40625, newY + 14.1, add);
	house4(newX + 49.625, newY + 5.125, add);
	add(entities.mainmapHouse4door(newX + 50.09375, newY + 5.25));

	tent1blueshort(newX + 37.78125, newY + 5.75, add);
	const ety1 = 37;
	tent1greenlong(newX + 70 - ety1, newY + 5.5, add);
	add(entities.metalsheetA(newX + 69.5625 - ety1, newY + 5.75));
	add(entities.metalsheet1(newX + 69.59375 - ety1, newY + 5.75));
	add(entities.metalsheet1(newX + 69.875 - ety1, newY + 5.75));
	add(entities.metalsheet1(newX + 70.15625 - ety1, newY + 5.75));
	add(entities.metalsheet1(newX + 70.4375 - ety1, newY + 5.75));
	add(entities.metalsheet1(newX + 70.71875 - ety1, newY + 5.75));
	add(entities.metalsheet1(newX + 71 - ety1, newY + 5.75));
	add(entities.metalsheet1(newX + 71.28125 - ety1, newY + 5.75));
	add(entities.metalsheet1(newX + 71.5625 - ety1, newY + 5.75));
	add(entities.metalsheetB(newX + 71.84375 - ety1, newY + 5.75));
	add(entities.collider3x1nofly(newX + 69.25 - ety1, newY + 5));

	house7(newX + 41.59375, newY + 6, add);
	add(entities.mainmapHouse7roof(newX + 42.25, newY + 6.75));

	add(entities.benchtableTaburetB(newX + 33.8125, newY + 11.25));
	add(entities.benchtableTaburetB(newX + 35.5, newY + 10.25));
	add(entities.benchtableTaburetB(newX + 36.6875, newY + 10.5));
	add(entities.benchtableTaburetB(newX + 38.125, newY + 11.5));
	add(entities.benchtableTaburetB(newX + 35.71875, newY + 13.25));
	add(entities.benchtableTableRuinedSmallerB(newX + 35.6875, newY + 13.125));
	add(entities.drapis1Tall(newX + 35, newY + 13.125));
	add(entities.bottle1Tall3(newX + 36.34375, newY + 13.21));
	add(entities.mug1Tall1(newX + 37, newY + 13.125));
	add(entities.soup1Tall(newX + 35.84375, newY + 13.17));
	add(entities.soup1Tall2(newX + 35.46875, newY + 13.25));
	add(entities.soup1Tall2(newX + 36.59375, newY + 13.21));

	addWoodenFence(newX + 16, newY + 11, 10, false);
	addWoodenFence(newX + 16, newY + 21, 5, true, true);
	addWoodenFence(newX + 24, newY + 21, 3, true);
	house2(newX + 17.375, newY + 13.75, add);
	add(entities.mm2door(newX + 18.65625, newY + 14.75));
	add(entities.mm2broke3(newX + 23.25, newY + 13.75));
	add(entities.mm2broke1(newX + 20.84375, newY + 13.75));
	add(entities.mm2broke2(newX + 17.78125, newY + 13.75));
	add(entities.mm2broke2(newX + 22.8125, newY + 13.75));
	add(entities.mm2homefront(newX + 17.875, newY + 14.75));
	add(entities.gunsmithGunrack(newX + 20.90625, newY + 13.75));
	add(entities.gunsmithGunsign(newX + 18.6875, newY + 21.5));
	add(entities.powergenerator1(newX + 17.28125, newY + 14.5));
	add(entities.barrel1khaki(newX + 16.78125, newY + 11.875));
	add(entities.barrel1redTall(newX + 16.78125, newY + 11.875));
	add(entities.barrel1blue(newX + 17.0625, newY + 12.625));
	antennae(newX + 25.75, newY + 13.75, true, false, add);
	add(entities.benchFront2(newX + 25.5, newY + 21.125));
	add(entities.benchSeatH5(newX + 25.5, newY + 21.125));
	add(entities.radiosetRadioTall(newX + 21.5625, newY + 14.5));
	add(entities.table1wide(newX + 22.6875, newY + 14.917));
	add(entities.gunsmithRifle(newX + 22.6875, newY + 14.917));
	add(entities.gunsmithMess(newX + 21.53125, newY + 14.5));


	add(entities.trigger4x4(newX + 16.5, newY + 15.75));
	add(entities.trigger4x4(newX + 20.5, newY + 15.75));
	add(entities.trigger4x4(newX + 16.5, newY + 19.75));
	add(entities.trigger4x4(newX + 20.5, newY + 19.75));
	add(entities.trigger3x3(newX + 26, newY + 20.75));
	add(entities.trigger3x3(newX + 26, newY + 17.75));
	add(entities.trigger3x3(newX + 26, newY + 14.75));

	add(entities.ammobox1green(newX + 26.25, newY + 14.875));
	add(entities.ammobox1greenTall(newX + 26.25, newY + 14.875));
	add(entities.ammobox1556whiteTall(newX + 26.25, newY + 14.875));
	add(entities.ammobox1brownTall2(newX + 26.25, newY + 14.875));
	add(entities.ammobox1556yellowTall2(newX + 26.25, newY + 14.875));
	add(entities.ammobox1brown(newX + 25.9375, newY + 15.625));
	add(entities.ammobox1green(newX + 21.34375, newY + 14.5));
	add(entities.ammobox1556white(newX + 21.34375, newY + 14.5));

	tent3(newX + 9.65625, newY + 33.375, add);
	antennae(newX + 3.5, newY + 41.875, false, false, add);
	addCampfireHam(newX + 11, newY + 38.5);
	add(entities.benchtableTableRuined(newX + 7.25, newY + 38.5));
	add(entities.benchtableBenchRuined(newX + 7.25, newY + 39));
	add(entities.benchtableBenchRuined2(newX + 7.25, newY + 36.25));

	//caps
	add(entities.collider1x1nofly(newX + 38, newY + 41));
	add(entities.dogHouse(newX + 34, newY + 42.25));
	add(entities.tumba3 (newX + 37.59375, newY + 42.5));
	add(entities.graffitiShop(newX + 37.59375, newY + 42.5));
	tent1brownlong(newX + 37.5, newY + 41.59, add);
	add(entities.mrebox(newX + 38.3125, newY + 41.375));
	add(entities.cardboardbox(newX + 36.4375, newY + 41.5));
	add(entities.cardboardbox(newX + 36.71875, newY + 40.5));
	add(entities.mreboxTall(newX + 36.53125, newY + 40.5));
	add(entities.mrebox(newX + 38.15625, newY + 40.5));
	add(entities.mreboxTall(newX + 38.15625, newY + 40.5));
	add(entities.mreboxTall2(newX + 38.15625, newY + 40.5));
	add(entities.tradePost(newX + 37, newY + 48));
	add(entities.tradePost(newX + 40, newY + 48));
	add(entities.tradePostBanner(newX + 37, newY + 48));
	add(entities.tradePostShadow(newX + 37.125, newY + 47.75));
	addWoodenFence(newX + 33, newY + 48, 4);
	addWoodenFence(newX + 40, newY + 48, 3);
	addWoodenFence(newX + 43, newY + 40, 8, false, false, true);
	add(entities.cartBody(newX + 41.9, newY + 47.375));
	if (isHalloween) {
		add(entities.scytheProp(newX + 36.90625, newY + 41.67));
		add(entities.scytheProp2(newX + 41.8125, newY + 47.375));
	} else {
		add(entities.cartCover2(newX + 41.9, newY + 47.375));
	}
	add(entities.cartBodyBack(newX + 41.9, newY + 46.75));
	add(entities.crate1B(newX + 41.125, newY + 41.25));
	add(entities.crateCover3(newX + 41.125, newY + 41.25));
	add(entities.crate1B(newX + 42.1875, newY + 41.5));
	add(entities.crate1ATall3(newX + 42.28125, newY + 41.5));
	add(entities.crate3A(newX + 42, newY + 42.25));

	add(entities.barrel1blue(newX + 39.96875, newY + 40.625));
	add(entities.barrel1red(newX + 42.3125, newY + 46.125));
	add(entities.barrel1khaki(newX + 33.90625, newY + 46.25));
	add(entities.barrel1blue(newX + 34.25, newY + 47.375));
	add(entities.barrel1yellow(newX + 33.1875, newY + 47));
	add(entities.barrel1redTall(newX + 33.1875, newY + 47));

	// graveyard
	grave(newX + 60.5, newY + 2.5, false, add);
	grave(newX + 61.8125, newY + 2.25, false, add);
	add(entities.graveCrossBullet(newX + 61.8125, newY + 2.5));
	add(entities.bottle1(newX + 62.0625, newY + 2.875));
	grave(newX + 63.1875, newY + 2.42, false, add);
	grave(newX + 64.5, newY + 2.7, false, add);
	grave(newX + 60.53125, newY + 5.5, true, add);
	grave(newX + 64.4375, newY + 5.375, true, add);
	add(entities.rose(newX + 64.3125, newY + 6.5));
	addStoneWall(newX + 59.5, newY + 2, 3);
	addStoneWall(newX + 59.5, newY + 2, 3, false, true, true);
	addStoneWall(newX + 65.5, newY + 2, 3, false, true, true);
	addStoneWall(newX + 59.5, newY + 8, 1);
	addStoneWall(newX + 63.5, newY + 8, 1);
	add(entities.pizzaSpoiledLying(newX + 64.65625, newY + 2.96));

	/*const plank = (newX + ) => sample(newX + entities.planks)!;
	const shortPlank = (newX + ) => sample(newX + entities.planksShort)!;*/

	//houses
	add(entities.houseBroken(newX + 64.6, newY + 54));
	add(entities.houseBrokenFront(newX + 64.59375, newY + 57));
	add(entities.houseBrokenFront(newX + 78.28125, newY + 57.2083));
	add(entities.houseBroken(newX + 65.15625, newY + 66.0416));
	add(entities.houseBroken(newX + 55, newY + 80));
	add(entities.houseBrokenFront(newX + 60.59375, newY + 83));
	add(entities.houseBroken(newX + 60.6, newY + 80));

	add(entities.safeburied1 (newX + 91.875, newY + 52.75));

	add(entities.hotdogStand1(newX + 102.84375, newY + 53));
	add(entities.hotdogStand2(newX + 102.84375, newY + 53));


	add(entities.benchtableTableRuined(newX + 88, newY + 64));
	add(entities.benchtableBenchRuined(newX + 88, newY + 64.5));
	add(entities.benchtableBenchRuined2(newX + 88, newY + 61.75));

	add(entities.benchtableTableRuined(newX + 124, newY + 93));
	add(entities.benchtableBenchRuined(newX + 124, newY + 93.5));
	add(entities.benchtableBenchRuined2(newX + 124, newY + 90.75));
	add(entities.skull2(newX + 125.375, newY + 93.875));
	add(entities.sparkleCola1Tall(newX + 125, newY + 93));
	add(entities.bowlGreyTall1(newX + 123.21875, newY + 93));

	add(entities.benchtableTableRuined(newX + 154, newY + 154));
	add(entities.benchtableBenchRuined2(newX + 154, newY + 154.5));
	add(entities.benchtableBenchRuined(newX + 154, newY + 151.75));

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


	tower(newX + 135.625, newY + 68.75, true, add);
	add(entities.towerladder(newX + 134.6875, newY + 68.875));
	add(entities.metalsheetA(newX + 135.625, newY + 68.875));
	add(entities.metalsheet1(newX + 135.65625, newY + 68.875));
	add(entities.metalsheet1(newX + 135.9375, newY + 68.875));
	add(entities.metalsheet1(newX + 136.21875, newY + 68.875));
	add(entities.metalsheet1(newX + 136.5, newY + 68.875));
	add(entities.metalsheet1(newX + 136.78125, newY + 68.875));
	add(entities.metalsheetB(newX + 137.0625, newY + 68.875));


	add(entities.ladderInteractible(newX + 5.71875, newY + 10.1)).trigger = (_, client) => teleportTo(client, newX + 6.078125, newY + 14.5625);
	add(entities.ladderInteractible(newX + 5.71875, newY + 13.4)).trigger = (_, client) => teleportTo(client, newX + 6.078125, newY + 9.5);

	add(entities.ladderInteractible(newX + 134.6875, newY + 68.209)).trigger = (_, client) => teleportTo(client, newX + 135.25, newY + 64.5);
	add(entities.ladderInteractible(newX + 134.6875, newY + 64.959)).trigger = (_, client) => teleportTo(client, newX + 135.25, newY + 69.375);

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

	add(entities.crate1A(newX + 10.188, newY + 73.292));
	add(entities.crate1B(newX + 9.4375, newY + 74.125));
	add(entities.crate1BTall(newX + 10.313, newY + 73.875));
	add(entities.crateCover4(newX + 10.188, newY + 73.292));
	add(entities.crateCover2Tall(newX + 10.313, newY + 73.875));
	add(entities.crateCover3(newX + 9.4375, newY + 74.125));
	add(entities.crate2A(newX + 5.719, newY + 80.625));
	add(entities.crate2B(newX + 10.844, newY + 73.875));
	add(entities.crate3A(newX + 9.90625, newY + 74.792));
	add(entities.crate1B(newX + 5.219, newY + 80));

	add(entities.barrel1red(newX + 4.063, newY + 70.292));
	add(entities.barrelburied1yellow(newX + 3.531, newY + 71.833));
	add(entities.barrel1blueTall(newX + 4.125, newY + 70.292));
	add(entities.barrel1khaki(newX + 2.938, newY + 70.458));
	add(entities.barrel1khaki(newX + 13.844, newY + 66.375));
	add(entities.barrel1red(newX + 14.531, newY + 65.917));

	// bridge
	addWoodenFence(newX + 104, newY + 36, 5);
	addWoodenFence(newX + 105, newY + 41, 3);

	/*add(entities.plankhole4(newX + 110.875, 37.09));
	add(entities.plankhole3(newX + 111.34375, 38.084));
	add(entities.plankShadowBridge(newX + 109.40625, 36.792));*/

	// north-east fields
	addWoodenFence(newX + 134.75, newY + 28.5, 2);
	addWoodenFence(newX + 138.75, newY + 28.5, 3);
	addWoodenFence(newX + 134.75, newY + 28.5, 4, false, true, true);
	addWoodenFence(newX + 141.75, newY + 28.5, 4, false, true, true);
	addWoodenFence(newX + 134.75, newY + 32.5, 7);


	// harbor
	addStoneWall(newX + 13.2, newY + 67, 1);
	addStoneWall(newX + 15.2, newY + 61, 3, false, false, true);
	addStoneWall(newX + 20, newY + 64, 3, false, false, true);
	addStoneWall(newX + 20, newY + 70, 4);

	tent2blue(newX + 135.25, newY + 55, add);
	add(entities.bedrollopen(newX + 134.625, newY + 52.125));
	add(entities.benchtableTaburet(newX + 136.5625, newY + 55.75));
	add(entities.whiskey1(newX + 136.75, 56.84));
	tent2green(newX + 131, newY + 92.125, add);
	add(entities.bedrollopen(newX + 130.34375, newY + 89.5));
	add(entities.bedroll(newX + 132.28125, newY + 90.125));
	add(entities.bottle1(newX + 129.65625, newY + 89.5));
	add(entities.bottle2(newX + 130, newY + 89.25));
	add(entities.bottle2(newX + 129.875, newY + 91.25));
	add(entities.radio2(newX + 131.90625, newY + 89.5));
	tent2brown(newX + 124.1875, newY + 88, add);
	add(entities.bedrollopen(newX + 123.5625, newY + 84.875));
	add(entities.bedrollopen(newX + 123.5625, newY + 86.375));
	add(entities.ammobox2(newX + 125.65625, newY + 85.625));
	add(entities.ammobox3(newX + 125.375, newY + 85.25));
	tent2brown(newX + 17.625 + 60.875, newY + 6 + 90.375, add);
	add(entities.benchSeatH2(newX + 77.9375, newY + 94));
	add(entities.benchSeatH5(newX + 77.9375, newY + 94.75));
	add(entities.ammobox1brown(newX + 18.71875 + 60.875, newY + 3.5 + 90.375));
	add(entities.ammobox1556white(newX + 18.71875 + 60.875, newY + 3.5 + 90.375));
	add(entities.ammobox2(newX + 17.3125 + 60.875, newY + 3.375 + 90.375));
	add(entities.ammobox2(newX + 19.15625 + 60.875, newY + 3.75 + 90.375));
	add(entities.ammobox3(newX + 17.625 + 60.875, newY + 3.125 + 90.375));

	tent3(newX + 108.84375, newY + 67.25, add);
	add(entities.bedrollopen(newX + 107.21875, newY + 64.625));
	add(entities.bedroll(newX + 109.96875, newY + 65.042));
	add(entities.bedroll(newX + 110.6875, newY + 65.292));
	add(entities.bowlGrey(newX + 106.5, newY + 66.584));
	add(entities.ammobox2(newX + 110.34375, newY + 67.625));
	add(entities.ammobox2(newX + 106.8125, newY + 68));
	add(entities.ammobox3(newX + 107.03125, newY + 67.75));
	tent3(newX + 121.34375, newY + 149.5, add);
	add(entities.bed2Right(newX + 122.22, newY + 148.17));
	add(entities.table1(newX + 119.13, newY + 147.042));
	add(entities.table1(newX + 120, newY + 147.042));
	add(entities.syringered(newX + 120, newY + 147.13));
	add(entities.potiongreen(newX + 118.97, newY + 147.29));
	add(entities.potionmagenta(newX + 119.34, newY + 147.084));
	add(entities.ivstand2(newX + 122.91, newY + 148.04));

	add(entities.rock4(newX + 20.84, newY + 98.25));
	add(entities.rock2(newX + 36.81, newY + 141.83));
	add(entities.rock1(newX + 5.53, newY + 121.88));

	add(entities.lanternOn(newX + 33.19, newY + 135.83));
	add(entities.lanternOn(newX + 28.16, newY + 135.38));
	add(entities.lanternOn(newX + 26.41, newY + 137.92));
	add(entities.lanternOn(newX + 26.91, newY + 143.96));
	add(entities.lanternOn(newX + 34.25, newY + 140));
	add(entities.lanternOn(newX + 30.88, newY + 143.71));
	add(entities.lanternOn(newX + 29.84, newY + 105.04));
	add(entities.lanternOn(newX + 24.34, newY + 108.92));
	add(entities.lanternOn(newX + 29.59, newY + 109.92));
	//add(entities.boxLanterns(newX + 31.72, 134)).interact = giveLantern;
	addWoodenFence(newX + 9, newY + 95.5, 5);
	addWoodenFence(newX + 13.5, newY + 90, 1, false, false, true);
	addWoodenFence(newX + 13.5, newY + 91, 3);
	add(entities.lanternOn(newX + 12.69, newY + 90.08));
	add(entities.lanternOn(newX + 8.88, newY + 94.42));
	add(entities.lanternOn(newX + 8.97, newY + 90.75));
	
	add(entities.rock1(newX + 108.53, newY + 24.21));
	add(entities.rock4(newX + 98.63, newY + 38.04));
	add(entities.rock3(newX + 117.22, newY + 26));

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
	add(entities.retrotvsquare(newX + 96.71875, newY + 139.792));
	add(entities.retrotvsquarenoiseTransparent(newX + 96.71875, newY + 139.792));
	//add(entities.deathgripTv(96.71875, 139.792));
	add(entities.deadSpritebotHeadTall2(newX + 96.5625, newY + 139.792));
	add(entities.deathgripTv2(newX + 96.71875, newY + 139.792));

	add(entities.deadHangedEmpty(newX + 97.09375, newY + 45));

	house3(newX + 118.59375, newY + 35.75, 2, true, true, true, add);
	add(entities.boards1B(newX + 119.21875, newY + 35.75));

	//cages
	add(entities.cage3(newX + 91.79, newY + 92.95));

	add(entities.cage3(newX + 131.09375, newY + 149.666666666667));

	add(entities.cage1(newX + 48.4, newY + 135.9));
	add(entities.cage1top(newX + 48.4, newY + 136.5));

	add(entities.cage1(newX + 47.4, newY + 136.8));
	add(entities.cage1top(newX + 47.4, newY + 137.417));

	add(entities.cage1(newX + 56, newY + 135.7));
	add(entities.cage1top(newX + 56, newY + 136.292));

	add(entities.cage2new(newX + 54, newY + 134));
	add(entities.cage2newtop(newX + 54, newY + 134.916666666667));

	add(entities.cage2new(newX + 55.5, newY + 142));
	add(entities.cage2newtop(newX + 55.5, newY + 142.916666666667));

	add(entities.cage2new(newX + 47.8, newY + 142));
	add(entities.cage2newtop(newX + 47.8, newY + 142.916666666667));

	//bomb

	//add(entities.bomb1(54.875, 25.125));
	//add(entities.bomb1(93, 135.8));
	add(entities.bomb1(newX + 152.75, newY + 38.9));

	//skulls
	add(entities.skullBuried1(newX + 64.47, newY + 137.5));
	add(entities.skull6(newX + 51.18, newY + 135.5));
	add(entities.skullStick1(newX + 54.34, newY + 145));
	add(entities.skull4(newX + 43.5, newY + 152.125));

	//graves
	add(entities.deadPony(newX + 96.5625, newY + 82.45));
	add(entities.bloodwall3(newX + 96.625, newY + 82.375));
	//aaaaaaaaaaaa add(entities.lilMac(96.375, 83));
	add(entities.shells7(newX + 96.7, newY + 83));
	//add(entities.grave(156.2, 47));

	grave(newX + 30, newY + 155, false, add);
	grave(newX + 31.5, newY + 155, false, add);
	grave(newX + 33, newY + 155, false, add);
	grave(newX + 95.6, newY + 82, false, add);
	grave(newX + 156.2, newY + 47, false, add);

	//campfires

	addCampfire(newX + 118.75, newY + 92.75);

	addCampfireHam(newX + 27.5, newY + 108);

	add(entities.campfireOff(newX + 24.5, newY + 132));

	addCampfireHam(newX + 52.5, newY + 139.5);
	add(entities.benchSeatH5(newX + 52.5, newY + 136.875));
	add(entities.benchSeatH4(newX + 52.5, newY + 140.375));

	addCampfire(newX + 84.5625, newY + 84);
	addCampfire(newX + 76.625, newY + 52);

	addCampfireHam(newX + 155, newY + 143);
	add(entities.pistol10mm(newX + 158.6, newY + 120.5));
	add(entities.shells7(newX + 158.25, newY + 120.5));

	//addCampfireHam(143.375, 14.675);

	add(entities.campfireOff(newX + 159, newY + 121));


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
	add(entities.deadChar1(newX + 112.84375, newY + 3));
	add(entities.stopSignStanding(newX + 94.6875, newY + 29.75));


	addWire(newX + 76.75, newY + 0, 7, false);
	addWire(newX + 76.75, newY + 21, 1, true, true);
	addWire(newX + 82.75, newY + 21, 2, true);


	//rad junkyard


	//cruxi
	//add(entities.cruxi2(newX + 93.625, 95.5));
	//add(entities.deadPony2(newX + 57, 26));
	add(entities.deadPony2(newX + 123.09375, 125));
	add(entities.deadPony2(newX + 159.03125, 141.75));
	add(entities.deadPony2(newX + 159.4375, 142.041666666667));
	add(entities.deadPony2(newX + 158.53125, 143.041666666667));
	add(entities.deadPony2(newX + 26.65625, 141.45));
	add(entities.deadPony2(newX + 112, 13.8));


	//add(entities.mistletoe(newX + 43, 48));
	//add(entities.mistletoe(newX + 78, 85.70));
	add(entities.fence3(newX + 46, newY + 53));
	add(entities.fence3(newX + 65, newY + 71));
	add(entities.fence3(newX + 64, newY + 76));
	add(entities.fence3(newX + 55, newY + 76));
	add(entities.fence2(newX + 92, newY + 96));
	add(entities.fence2(newX + 85, newY + 97));
	add(entities.fence1(newX + 48, newY + 75));

	// pine trees
	add(entities.rock4(newX + 151.16, newY + 63.21));
	add(entities.rock3(newX + 148.66, newY + 79.38));

	add(entities.rock2(newX + 133.81, newY + 137.54));
	add(entities.rock4(newX + 122.97, newY + 139.54));
	add(entities.rock3(newX + 130.22, newY + 121.79));
	add(entities.rock1(newX + 125.1875, newY + 109.54));
	add(entities.rock5(newX + 151, newY + 129.83));

	add(entities.lanternOn(newX + 52.97, newY + 134.75));
	add(entities.lanternOn(newX + 49.19, newY + 138.25));
	add(entities.lanternOn(newX + 49.25, newY + 142.08));
	add(entities.lanternOn(newX + 54.97, newY + 142.96));
	add(entities.lanternOn(newX + 45.53, newY + 146.04));
	//add(entities.flare1(128.8125, 140.84));

	// graveyard
	const gv1 = 2.09375;
	const gv2 = 1.75;
	add(entities.columnColumn1(newX + 141.5, newY + 98.125));
	add(entities.columnColumn3(newX + 141.5 + gv1, newY + 98.125));
	add(entities.columnColumn2(newX + 141.5 + gv1 * 2, newY + 98.125));
	add(entities.columnColumn1(newX + 141.5 + gv1 * 3, newY + 98.125));
	add(entities.columnColumn3(newX + 141.5 + gv1 * 4, newY + 98.125));
	add(entities.columnColumn2(newX + 141.5 + gv1 * 5, newY + 98.125));
	add(entities.columnH1(newX + 142, newY + 98.125));
	add(entities.columnH1(newX + 142 + gv1, newY + 98.125));
	add(entities.columnH1(newX + 142 + gv1 * 2, newY + 98.125));
	add(entities.columnH2(newX + 142 + gv1 * 3, newY + 98.125));
	add(entities.columnH1(newX + 142 + gv1 * 4, newY + 98.125));

	add(entities.columnColumn1(newX + 141.5, newY + 108.625));
	add(entities.columnColumn3(newX + 141.5 + gv1, newY + 108.625));
	add(entities.columnColumn2(newX + 141.5 + gv1 * 2, newY + 108.625));
	add(entities.columnColumn3(newX + 141.5 + gv1 * 3, newY + 108.625));
	add(entities.columnColumn2(newX + 141.5 + gv1 * 4, newY + 108.625));
	add(entities.columnColumn3(newX + 141.5 + gv1 * 5, newY + 108.625));
	add(entities.columnH2(newX + 142, newY + 108.625));
	add(entities.columnH1(newX + 142 + gv1, newY + 108.625));
	add(entities.columnH2(newX + 142 + gv1 * 2, newY + 108.625));
	add(entities.columnH2(newX + 142 + gv1 * 3, newY + 108.625));
	add(entities.columnH1(newX + 142 + gv1 * 4, newY + 108.625));

	add(entities.columnHbase(newX + 141.5, newY + 99.875));
	add(entities.columnHbase(newX + 141.5, newY + 100.75 + 0.875));
	add(entities.columnHbase(newX + 141.5, newY + 106.875));
	add(entities.columnHbase(newX + 141.5, newY + 107.75 + 0.875));

	add(entities.columnHbase(newX + 151.96875, newY + 99.875));
	add(entities.columnHbase(newX + 151.96875, newY + 100.75 + 0.875));
	add(entities.columnHbase(newX + 151.96875, newY + 102.5 + 0.875));
	add(entities.columnHbase(newX + 151.96875, newY + 104.25 + 0.875));
	add(entities.columnHbase(newX + 151.96875, newY + 106.875));
	add(entities.columnHbase(newX + 151.96875, newY + 107.75 + 0.875));

	add(entities.columnColumn1(newX + 141.5, newY + 99.875));
	add(entities.columnColumn3(newX + 141.5, newY + 99.875 + gv2));
	add(entities.columnColumn3(newX + 141.5, newY + 99.875 + gv2 * 3));
	add(entities.columnColumn1(newX + 141.5, newY + 105.125));
	add(entities.columnColumn3(newX + 141.5, newY + 106.875));

	add(entities.columnColumn3(newX + 141.5 + gv1 * 5, newY + 99.875));
	add(entities.columnColumn1(newX + 141.5 + gv1 * 5, newY + 99.875 + gv2));
	add(entities.columnColumn3(newX + 141.5 + gv1 * 5, newY + 99.875 + gv2 * 2));
	add(entities.columnColumn1(newX + 141.5 + gv1 * 5, newY + 99.875 + gv2 * 3));
	add(entities.columnColumn3(newX + 141.5 + gv1 * 5, newY + 99.875 + gv2 * 4));

	add(entities.cage2new(newX + 151.34375, newY + 105.25));
	add(entities.cage2newtop(newX + 151.34375, newY + 106.167));
	add(entities.cage2newtop(newX + 149.81250, newY + 107.84));
	add(entities.cage2newtop(newX + 142.75, newY + 99.75));
	add(entities.cage2new(newX + 149.8125, newY + 106.917));
	add(entities.cage2new(newX + 142.75, newY + 98.84));
	add(entities.cage1(newX + 151.03125, newY + 106.75));
	add(entities.cage1(newX + 143.9375, newY + 98.292));
	add(entities.cage1top(newX + 151.03125, newY + 107.417));
	add(entities.cage1top(newX + 143.9375, newY + 98.917));
	add(entities.skull1(newX + 151.34375, newY + 105.792));
	add(entities.skull1left(newX + 144.78125, newY + 100.75));
	add(entities.skull2(newX + 143.71875, newY + 98.708));
	add(entities.deadPony2(newX + 145.375, newY + 105.875));
	add(entities.deadPony2(newX + 145.75, newY + 99.25));
	add(entities.cruxi1(newX + 147, newY + 98.75));


	// forest path
	//add(entities.boxLanterns(124.53, 112.67)).interact = giveLantern;


	addWoodenFence(newX + 132, newY + 108, 6, false);
	addWoodenFence(newX + 125, newY + 121, 3, false);

	addWoodenFence(newX + 118, newY + 100, 6);
	addWoodenFence(newX + 117, newY + 105, 3);

	add(entities.lanternOn(newX + 123.59, newY + 112.67));
	add(entities.lanternOn(newX + 124.03, newY + 116.42));

	// bottom right
	addWoodenFence(newX + 118, newY + 140, 4);
	addWoodenFence(newX + 121, newY + 145, 4);
	addWoodenFence(newX + 134, newY + 144, 6);
	addWoodenFence(newX + 143, newY + 144.5, 2);

	// rock circle 2
	add(entities.rock1(newX + 111.63, newY + 152.33));
	add(entities.rock2(newX + 107.63, newY + 147.92));
	add(entities.rock3(newX + 105.31, newY + 152.33));
	add(entities.rock4(newX + 108, newY + 156.33));
	add(entities.rock5(newX + 115.44, newY + 155.67));
	add(entities.rock4(newX + 115.38, newY + 149.67));
	add(entities.rock2(newX + 113.69, newY + 147.33));
	//add(entities.rock2(105.63, newY + 150));
	add(entities.rock4(newX + 112.88, newY + 157.25));
	add(entities.rock1(newX + 117.38, newY + 152.83));

	add(entities.fence3(newX + 86.43, newY + 100.58));
	add(entities.rock4(newX + 104.81, newY + 88.83));
	add(entities.rock5(newX + 114.53, newY + 95.25));
	add(entities.rock3(newX + 103.96, newY + 106.25));
	add(entities.rock3(newX + 77.75, newY + 125));
	add(entities.rock2(newX + 78.5, newY + 126.5));
	add(entities.rock3(newX + 118.06, newY + 49.20));
	add(entities.rock2(newX + 104.56, newY + 47.65));

	add(entities.box(newX + 105.90, newY + 88.81));
	add(entities.lanternOn(newX + 125, newY + 88.375));
	add(entities.lanternOn(newX + 105.98, newY + 89.17));
	add(entities.lanternOn(newX + 106.81, newY + 100.67));
	add(entities.lanternOn(newX + 102.94, newY + 92.25));

	add(entities.fence1(newX + 104.46875, newY + 100.584));
	add(entities.fence2(newX + 74.81, newY + 100.79));

	// rocks
	add(entities.rock4(newX + 46, newY + 50));
	add(entities.rock5(newX + 48, newY + 81));
	add(entities.rock2(newX + 45, newY + 84));
	add(entities.rock1(newX + 44, newY + 88));
	add(entities.rock4(newX + 46, newY + 93));
	add(entities.rock5(newX + 50, newY + 94));
	add(entities.rock6(newX + 55, newY + 93));
	add(entities.rock3(newX + 56, newY + 91));
	add(entities.rock2(newX + 56, newY + 86));
	add(entities.rock4(newX + 55, newY + 83));
	add(entities.rock2(newX + 52, newY + 81));
	add(entities.rock2(newX + 70, newY + 62.30));
	add(entities.rock3(newX + 75.34375, newY + 66.875));
	add(entities.rock3(newX + 86, newY + 52));
	add(entities.rock4(newX + 91, newY + 55));
	add(entities.rock5(newX + 88.1875, newY + 58.5));
	add(entities.rock6(newX + 52, newY + 68));
	add(entities.rock3(newX + 52.65625, newY + 68.75));
	add(entities.rock2(newX + 61, newY + 71));
	add(entities.rock3(newX + 83, newY + 91));
	add(entities.rock6(newX + 90, newY + 83.5));
	add(entities.rock7(newX + 117.59375, newY + 139.125));
	add(entities.rock5(newX + 116.78125, newY + 139.375));
	add(entities.rock6(newX + 117.5625, newY + 139.75));

	addCat(newX + 66.5, newY + 71);

	//bottomright
	add(entities.bloodfloor2(newX + 159, newY + 142.375));
	add(entities.bloodfloor3(newX + 152.8125, newY + 140.417));
	add(entities.skeleton1(newX + 153.53125, newY + 140.5));

	// lights
	add(entities.lanternOn(newX + 66.75, newY + 62));
	add(entities.lanternOn(newX + 67.7, newY + 62.8));
	add(entities.lanternOn(newX + 69.5, newY + 62.2));



	add(entities.ammobox1greenTall(newX + 50.5, newY + 133.5));
	add(entities.ammobox1green(newX + 50.5, newY + 133.5));
	add(entities.ammobox1brown(newX + 50.9375, newY + 134.125));
	add(entities.ammobox1556yellow(newX + 50.5, newY + 133.5));
	add(entities.ammobox1556yellowTall(newX + 50.5, newY + 133.5));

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

	//posters
	add(entities.posterPeace(newX + 63, newY + 31.5));
	add(entities.posterPinkie(newX + 15, newY + 50.25));

	// center lakes
	add(entities.waterRock1(newX + 77.66, newY + 61.67));
	add(entities.waterRock7(newX + 76.56, newY + 65.58));
	add(entities.waterRock8(newX + 76.97, newY + 65.79));
	add(entities.waterRock10(newX + 83.47, newY + 67.63));

	//smol lake by tents
	add(entities.waterRock1(newX + 108.875, newY + 79.25));
	add(entities.waterRock2(newX + 110.125, newY + 80.25));
	add(entities.waterRock8(newX + 109.71875, newY + 80.5));
	add(entities.waterRock3(newX + 108, newY + 83.25));

	// sea
	add(entities.waterRock1(newX + 3.34375, newY + 76));
	add(entities.waterRock1(newX + 8.78125, newY + 77.125));
	add(entities.waterRock1(newX + 5.34, newY + 95.42));
	add(entities.waterRock3(newX + 4.91, newY + 95.71));
	add(entities.waterRock4(newX + 9.5625, newY + 88.5));
	add(entities.waterRock10(newX + 9.96875, newY + 88.25));
	add(entities.waterRock4(newX + 11.6875, newY + 76.75));
	add(entities.waterRock5(newX + 7.22, newY + 90.79));
	add(entities.waterRock6(newX + 11.40625, newY + 77.209));
	add(entities.waterRock3(newX + 15.44, newY + 85.79));
	add(entities.waterRock2(newX + 15.97, newY + 86));
	add(entities.waterRock7(newX + 15.25, newY + 86.38));
	add(entities.waterRock8(newX + 8.5, newY + 76.75));
	add(entities.waterRock8(newX + 1.31, newY + 101.71));
	add(entities.waterRock9(newX + 21, newY + 77.25));
	add(entities.waterRock10(newX + 18.6875, newY + 84.5));
	add(entities.waterRock11(newX + 19.1875, newY + 84.25));
	add(entities.waterRock11(newX + 7, newY + 91.25));

	// river+lake
	add(entities.waterRock1(newX + 107.75, newY + 45.83));
	add(entities.waterRock1(newX + 105.63, newY + 50.92));
	add(entities.waterRock1(newX + 118.56, newY + 58.83));
	add(entities.waterRock1(newX + 127.59, newY + 59.13));
	add(entities.waterRock1(newX + 131, newY + 67.58));
	add(entities.waterRock1(newX + 124.25, newY + 68.54));
	add(entities.waterRock2(newX + 117.44, newY + 53.67));
	add(entities.waterRock2(newX + 128.41, newY + 59.17));
	add(entities.waterRock2(newX + 105.06, newY + 50.30));
	add(entities.waterRock3(newX + 112.69, newY + 56.08));
	add(entities.waterRock3(newX + 105.53, newY + 50.29));
	add(entities.waterRock3(newX + 127.88, newY + 59.46));
	add(entities.waterRock3(newX + 134.09, newY + 57.88));
	add(entities.waterRock4(newX + 112.97, newY + 55.83));
	add(entities.waterRock4(newX + 124.66, newY + 68.88));
	add(entities.waterRock5(newX + 110.47, newY + 52.58));
	add(entities.waterRock5(newX + 118.16, newY + 58.54));
	add(entities.waterRock5(newX + 132.63, newY + 70.75));
	add(entities.waterRock6(newX + 108.03, newY + 46.17));
	add(entities.waterRock6(newX + 116.94, newY + 54.04));
	add(entities.waterRock6(newX + 129.66, newY + 55.92));
	add(entities.waterRock7(newX + 109.91, newY + 52.46));
	add(entities.waterRock7(newX + 120.31, newY + 53.54));
	add(entities.waterRock7(newX + 133.09, newY + 71.08));
	add(entities.waterRock8(newX + 132.59, newY + 71.13));
	add(entities.waterRock8(newX + 110.22, newY + 52.04));
	add(entities.waterRock9(newX + 109.81, newY + 48.83));
	add(entities.waterRock10(newX + 120.41, newY + 54.08));
	add(entities.waterRock10(newX + 131.13, newY + 67.96));
	add(entities.waterRock11(newX + 121.75, newY + 64.25));
	add(entities.waterRock10(newX + 121.31, newY + 63.60));
	add(entities.waterRock1(newX + 121.13, newY + 75.83));
	add(entities.waterRock1(newX + 125.47, newY + 78.67));
	add(entities.waterRock1(newX + 140.31, newY + 78.96));
	add(entities.waterRock1(newX + 146.44, newY + 71.42));
	add(entities.waterRock1(newX + 143.47, newY + 50.71));
	add(entities.waterRock1(newX + 142, newY + 63.75));
	add(entities.waterRock2(newX + 139.69, newY + 67.21));
	add(entities.waterRock2(newX + 147.75, newY + 61.83));
	add(entities.waterRock2(newX + 125.94, newY + 78.92));
	add(entities.waterRock2(newX + 140.81, newY + 78.46));
	add(entities.waterRock3(newX + 140.06, newY + 67.67));
	add(entities.waterRock3(newX + 145.31, newY + 74.92));
	add(entities.waterRock3(newX + 137.53, newY + 58.75));
	add(entities.waterRock3(newX + 143.84, newY + 50.88));
	add(entities.waterRock3(newX + 121.63, newY + 75.42));
	add(entities.waterRock3(newX + 133.47, newY + 82));
	add(entities.waterRock4(newX + 125.94, newY + 78.46));
	add(entities.waterRock4(newX + 148.03, newY + 62.17));
	add(entities.waterRock4(newX + 143.91, newY + 50.42));
	add(entities.waterRock5(newX + 137.81, newY + 59.13));
	add(entities.waterRock5(newX + 142.47, newY + 64.04));
	add(entities.waterRock5(newX + 146.13, newY + 71.96));
	add(entities.waterRock5(newX + 129.16, newY + 80.54));
	add(entities.waterRock5(newX + 146.44, newY + 52.88));
	add(entities.waterRock6(newX + 140.38, newY + 78.25));
	add(entities.waterRock6(newX + 133.06, newY + 82.21));
	add(entities.waterRock6(newX + 139.31, newY + 62.96));
	add(entities.waterRock6(newX + 138.19, newY + 69.79));
	add(entities.waterRock6(newX + 147.38, newY + 65.83));
	add(entities.waterRock7(newX + 129.63, newY + 80.79));
	add(entities.waterRock7(newX + 145.56, newY + 74.54));
	add(entities.waterRock7(newX + 146.88, newY + 52.67));
	add(entities.waterRock8(newX + 140.09, newY + 67.21));
	add(entities.waterRock10(newX + 133.41, newY + 82.04));
	add(entities.waterRock11(newX + 147.66, newY + 62.33));
	add(entities.waterRock8(newX + 145.97, newY + 71.42));
	add(entities.waterRock8(newX + 121.56, newY + 75.92));
	add(entities.waterRock10(newX + 122.38, newY + 73.54));
	add(entities.waterRock8(newX + 129.53, newY + 81.46));
	add(entities.waterRock11(newX + 136.40, newY + 80.92));
	add(entities.waterRock8(newX + 136.88, newY + 80.54));
	add(entities.waterRock11(newX + 144.94, newY + 58.71));
	add(entities.waterRock8(newX + 133.75, newY + 57.75));
	add(entities.waterRock6(newX + 126.63, newY + 80.29));
	add(entities.waterRock1(newX + 128.59, newY + 74.63));
	add(entities.waterRock3(newX + 129.47, newY + 74.33));
	add(entities.waterRock6(newX + 129.16, newY + 74.83));
	add(entities.waterRock8(newX + 128.75, newY + 75));
	add(entities.waterRock7(newX + 140.59, newY + 73.54));
	add(entities.waterRock10(newX + 140.94, newY + 73.67));
	add(entities.waterRock8(newX + 140.59, newY + 74.08));

	// pine forest lakes
	//add(entities.waterRock1(newX + 34.81, newY + 118.79));

	// bottom lake
	add(entities.waterRock1(newX + 95.34, newY + 148.83));
	add(entities.waterRock2(newX + 101.125, newY + 150));
	add(entities.waterRock3(newX + 91.25, newY + 154.125));
	add(entities.waterRock4(newX + 95.75, newY + 151.58));
	add(entities.waterRock5(newX + 92.44, newY + 150.67));
	add(entities.waterRock6(newX + 92.72, newY + 150.92));
	add(entities.waterRock8(newX + 92.75, newY + 150));
	add(entities.waterRock9(newX + 106.15625, newY + 136.75));
	add(entities.waterRock10(newX + 105.90625, newY + 136.25));
	add(entities.waterRock4(newX + 95.03, newY + 148.99));

	// forest puddle
	add(entities.waterRock5(newX + 149.0625, newY + 122));
	add(entities.waterRock4(newX + 148.625, newY + 122.375));


	add(entities.benchFront6(newX + 11.094, newY + 89.833));
	add(entities.benchSeatH3(newX + 11.094, newY + 89.833));
	add(entities.benchFront4(newX + 18.969, newY + 88.750));
	add(entities.benchSeatH2(newX + 18.969, newY + 88.750));
	add(entities.benchFront7(newX + 27.938, newY + 104.167));
	add(entities.benchSeatH2(newX + 27.938, newY + 104.167));
	add(entities.benchFront1(newX + 25.281, newY + 70.250));
	add(entities.benchFront2(newX + 22.531, newY + 70.250));
	add(entities.benchSeatH1(newX + 22.531, newY + 70.250));
	add(entities.benchSeatH2(newX + 25.281, newY + 70.250));
	add(entities.benchFront7(newX + 154.969, newY + 140.583));
	add(entities.benchSeatH5(newX + 154.969, newY + 140.583));
	add(entities.benchFront5(newX + 136.969, newY + 149.583));
	add(entities.benchSeatH3(newX + 136.969, newY + 149.583));
	add(entities.benchSeatH4(newX + 136.938, newY + 154.667));
	add(entities.benchBack3(newX + 136.938, newY + 155.667));
	add(entities.benchFront3(newX + 117.219, newY + 62.208));
	add(entities.benchSeatH2(newX + 117.219, newY + 62.208));
	add(entities.benchBack4(newX + 117.219, newY + 66.000));
	add(entities.benchSeatH3(newX + 117.219, newY + 65.000));
	add(entities.benchFront6(newX + 123.781, newY + 53.000));
	add(entities.benchFront7(newX + 127.063, newY + 53.000));
	add(entities.benchSeatH4(newX + 123.781, newY + 53.000));
	add(entities.benchSeatH5(newX + 127.063, newY + 53.000));
	add(entities.benchSideLeft2(newX + 26.906, newY + 120.000));
	add(entities.benchSeatV6(newX + 27.53125, newY + 117.208));
	add(entities.benchBars(newX + 27.156, newY + 117.70833333333333));
	add(entities.benchSeatV4(newX + 140.656, newY + 151.250));
	add(entities.benchSeatV6(newX + 133.344, newY + 151.250));
	add(entities.benchBars(newX + 132.9375, newY + 151.79166666666666));
	add(entities.benchBars(newX + 141.03125, newY + 151.79166666666666));
	add(entities.benchSideRight2(newX + 141.28125, newY + 154.042));
	add(entities.benchSideLeft1(newX + 132.688, newY + 154.042));
	add(entities.benchSeatH3(newX + 58.000, newY + 116.208));
	add(entities.benchFront5(newX + 141.344, newY + 139.042));
	add(entities.benchSeatH3(newX + 141.344, newY + 139.042));
	add(entities.benchFront7(newX + 87.000, newY + 114.500));
	add(entities.benchFront3(newX + 92.000, newY + 114.500));
	add(entities.benchFront2(newX + 101.000, newY + 114.500));
	add(entities.benchSeatH5(newX + 87.000, newY + 114.500));
	add(entities.benchSeatH2(newX + 92.000, newY + 114.500));
	add(entities.benchSeatH3(newX + 101.000, newY + 114.500));
	add(entities.benchBack6(newX + 101.000, newY + 126.542));
	add(entities.benchBack3(newX + 87.000, newY + 126.542));
	add(entities.benchBack2(newX + 92.000, newY + 126.542));
	add(entities.benchSeatH3(newX + 87.000, newY + 125.542));
	add(entities.benchSeatH4(newX + 92.000, newY + 125.542));
	add(entities.benchSeatH4(newX + 101.000, newY + 125.542));
	add(entities.benchSeatV3(newX + 105.844, newY + 119.042));
	add(entities.benchBars(newX + 106.250, newY + 119.583));
	add(entities.benchSideRight2(newX + 106.500, newY + 121.833));
	add(entities.benchSideLeft2(newX + 81.344, newY + 121.833));
	add(entities.benchSeatV4(newX + 82.000, newY + 119.000));
	add(entities.benchBars(newX + 81.594, newY + 119.583));
	add(entities.benchSideLeft1(newX + 89.59375, newY + 151.792));
	add(entities.benchSeatV2(newX + 90.281, newY + 149.000));
	add(entities.benchBars(newX + 89.84375, newY + 149.542));


	add(entities.lanternOn(newX + 117.09, newY + 64.08));
	add(entities.lanternOn(newX + 20.34, newY + 89.04));

	//dock
	const jjd = 2.59375;
	const jdj = newY + 12;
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

	add(entities.collider3x1nofly(newX + 7.5 - jjd, newY + 53 + jdj));
	add(entities.collider3x1nofly(newX + 10.5 - jjd, newY + 53 + jdj));
	add(entities.collider3x3nofly(newX + 7.5 - jjd, newY + 53.25 + jdj));
	add(entities.collider3x3nofly(newX + 10 - jjd, newY + 53.25 + jdj));
	add(entities.collider3x1nofly(newX + 10.5 - jjd, newY + 55.25 + jdj));
	add(entities.collider1x3nofly(newX + 7.5 - jjd, newY + 53 + jdj));
	add(entities.collider1x3nofly(newX + 13 - jjd, newY + 53 + jdj));
	add(entities.collider1x1nofly(newX + 13 - jjd, newY + 55.25 + jdj));

	add(entities.hotdogStand1(newX + 11.53125, newY + 54.375));
	add(entities.hotdogStand2(newX + 11.53125, newY + 54.375));

	//park

	add(entities.hotdogStand1(newX + 99.4375, newY + 95.25));
	add(entities.hotdogStand2(newX + 99.4375, newY + 95.25));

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
	lamppostLeft(newX + 105.75, newY + 117.75);
	lamppostLeft(newX + 105.75, newY + 123);
	lamppostRight(newX + 81.75, newY + 117.75);
	lamppostRight(newX + 81.75, newY + 123);

	add(entities.statueluna(newX + 96.4375, newY + 119.83333333333333));
	add(entities.statuelunapieces1(newX + 94.09375, newY + 119));
	add(entities.statuelunapieces2(newX + 95.65625, newY + 122));
	add(entities.statuelunapieces3(newX + 97.78125, newY + 121.75));
	addCampfire(newX + 87, 119);

	add(entities.collider1x1SE(newX + 94.40625, newY + 118.0417));
	add(entities.collider1x1SW(newX + 97.71875, newY + 118.0417));
	add(entities.collider1x1NE(newX + 94.34375, newY + 121.125));
	add(entities.collider1x1NW(newX + 97.78125, newY + 121.125));
	add(entities.collider2x2(newX + 95.5, newY + 117.875));
	add(entities.collider2x2(newX + 94.03125, newY + 119.0417));
	add(entities.collider2x2(newX + 97.125, newY + 119.084));
	add(entities.collider2x2(newX + 95.5, newY + 120.25));

	addParkFence(newX + 79, newY + 111, 14, false);
	addParkFence(newX + 79, newY + 111, 16, true, true, true);
	addParkFence(newX + 110, newY + 111, 19, false, false, true);
	addParkFence(newX + 98, newY + 111, 12, true, true, true);
	addParkFence(newX + 79, newY + 127, 3, false);
	addParkFence(newX + 79, newY + 130, 26, true, true, false);
	addParkFence(newX + 107, newY + 130, 3, true, false, false);
	add(entities.parkFenceEntrance1(newX + 95, newY + 111));
	add(entities.parkfenceBeamHBroken1(newX + 105.125, newY + 130));
	add(entities.parkfenceBeamHBroken2(newX + 106.40625, newY + 130));
	add(entities.colliderFence(newX + 98.1875, newY + 111));
	add(entities.colliderFence(newX + 107, newY + 130));



	//above middle map lake
	add(convertToKillable(createRadroach([
		point(newX + 70.453125, newY + 49.9375),
		point(newX + 69, newY + 49.3125),
		point(newX + 75, newY + 48),
		point(newX + 74.5, newY +45.5),
		point(newX + 83.5, newY +47),
		point(newX + 88.5, newY +48.3125),
		point(newX + 91.75, newY +49.25),
		point(newX + 90.5, newY +53.3125),
		point(newX + 86, newY +57.1875),
		point(newX + 82, newY +55.5),
		point(newX + 77.5, newY +55.3125),
		point(newX + 72.5, newY +56.75),
		point(newX + 69, newY +55.25),
		point(newX + 75.25, newY +54),
	]), map, world, 40, entities.radroachDeath));

	//goes around huge lake on the right
	add(convertToKillable(createRadroach([
		point(newX + 111.84, newY + 63.92),
		point(newX + 114.81, newY + 64.79),
		point(newX + 115.94, newY + 69.58),
		point(newX + 112.09, newY + 75.42),
		point(newX + 101, newY + 76),
		point(newX + 102.5, newY + 90),
		point(newX + 106.5, newY + 92),
		point(newX + 111.5, newY + 89),
		point(newX + 114, newY + 89.25),
		point(newX + 116.5, newY + 92.25),
		point(newX + 120, newY + 97),
		point(newX + 127.5, newY + 99),
		point(newX + 124.5, newY + 103.5),
		point(newX + 137, newY + 104.5),
		point(newX + 132.38, newY + 96.21),
		point(newX + 137.06, newY + 96),
		point(newX + 142.28, newY + 95.75),
		point(newX + 140.19, newY + 89.46),
		point(newX + 145.56, newY + 87.33),
		point(newX + 150.13, newY + 89.83),
		point(newX + 151.75, newY + 84.92),
		point(newX + 148.28, newY + 82.29),
		point(newX + 150.13, newY + 80.04),
		point(newX + 153.78, newY + 79.17),
		point(newX + 150.44, newY + 70.71),
		point(newX + 153.19, newY + 67.96),
		point(newX + 152.38, newY + 65.08),
		point(newX + 154.38, newY + 62.63),
		point(newX + 152.44, newY + 58.17),
		point(newX + 148.56, newY + 57),
		point(newX + 149.56, newY + 53.58),
		point(newX + 152.41, newY + 51.21),
		point(newX + 151.03, newY + 47.79),
		point(newX + 148.66, newY + 45.25),
		point(newX + 143.31, newY + 46.46),
		point(newX + 141.96875, newY + 49.58),
		point(newX + 132.75, newY + 49.75),
		point(newX + 128.63, newY + 48.67),
		point(newX + 123.65625, newY + 50),
		point(newX + 124.56, newY + 44.46),
		point(newX + 122.47, newY + 45.83),
		point(newX + 121, newY + 42.83),
		point(newX + 117.72, newY + 45.63),
		point(newX + 115.34, newY + 46.13),
		point(newX + 114.97, newY + 43.25),
		point(newX + 115.94, newY + 40.38),
		point(newX + 114.19, newY + 37.83),
		point(newX + 108.16, newY + 37.75),
		point(newX + 110, newY + 40.25),
		point(newX + 108.53, newY + 41.88),
		point(newX + 105, newY + 42.67),
		point(newX + 103, newY + 45.25),
		point(newX + 94.5, newY + 49.5),
		point(newX + 95.75, newY + 54),
		point(newX + 104.75, newY + 55.75),
		point(newX + 108.25, newY + 55.67),
		point(newX + 106.88, newY + 57.92),
		point(newX + 106.97, newY + 62.38),
		point(newX + 111.09, newY + 60.42),
		point(newX + 112.84, newY + 62.63),
	]), map, world, 40, entities.radroachDeath));

	//goes near the park and around the tents
	add(convertToKillable(createRadroach([
		//point(85, 88.54),
		point(newX + 85.25, newY + 90),
		point(newX + 85.81, newY + 95.04),
		point(newX + 88.88, newY + 93.58),
		point(newX + 92.66, newY + 94.04),
		point(newX + 95.06, newY + 92.21),
		point(newX + 98, newY + 92.96),
		point(newX + 96, newY + 94.92),
		point(newX + 98.13, newY + 100.46),
		point(newX + 96.94, newY + 102.71),
		point(newX + 96.09, newY + 104.46),
		point(newX + 98, newY + 106.46),
		point(newX + 100.41, newY + 103.96),
		point(newX + 102.25, newY + 107),
		point(newX + 103.97, newY + 109.42),
		point(newX + 105.66, newY + 108.04),
		point(newX + 107.19, newY + 106.13),
		point(newX + 107.69, newY + 102.42),
		point(newX + 108.78, newY + 101.96),
		point(newX + 109.88, newY + 104.42),
		point(newX + 111.125, newY + 106),
		point(newX + 111.22, newY + 109),
		point(newX + 114.34, newY + 109.58),
		point(newX + 114.75, newY + 112.63),
		point(newX + 114.28, newY + 116),
		point(newX + 117.38, newY + 118),
		point(newX + 117.88, newY + 123.04),
		point(newX + 119.38, newY + 124.38),
		point(newX + 127, newY + 125.5),
		point(newX + 128, newY + 121.5),
		point(newX + 128, newY + 135),
		point(newX + 126.5, newY + 141.5),
		point(newX + 111.5, newY + 143.5),
		point(newX + 117, newY + 145.83),
		point(newX + 117, newY + 149.5),
		point(newX + 120.56, newY + 151.42),
		point(newX + 119.28, newY + 154.29),
		point(newX + 121.28, newY + 154.71),
		point(newX + 123.44, newY + 152.13),
		point(newX + 126.38, newY + 150.25),
		point(newX + 131.81, newY + 157.13),
		point(newX + 139.19, newY + 156.83),
		point(newX + 144.88, newY + 153.63),
		point(newX + 147, newY + 150.38),
		point(newX + 145.63, newY + 149.13),
		point(newX + 150.34, newY + 148),
		point(newX + 150.78, newY + 151.04),
		point(newX + 149.28, newY + 154.17),
		point(newX + 145, newY + 151.04),
		point(newX + 142, newY + 147),
		point(newX + 130.5, newY + 145.5),
		point(newX + 127.234375, newY + 132.8125),
		point(newX + 128, newY + 120),
		point(newX + 125.6875, newY + 113),
		point(newX + 133, newY + 117),
		point(newX + 140, newY + 113),
		point(newX + 145.09, newY + 113.92),
		point(newX + 142.81, newY + 110.83),
		point(newX + 140.09, newY + 109.42),
		point(newX + 135.94, newY + 105.75),
		point(newX + 138.91, newY + 98.96),
		point(newX + 141.97, newY + 94.92),
		point(newX + 143.66, newY + 92),
		point(newX + 141, newY + 91.29),
		point(newX + 144.03, newY + 89.58),
		point(newX + 141.38, newY + 87.79),
		point(newX + 138.75, newY + 90.54),
		point(newX + 129.5, newY + 86.5),
		point(newX + 128.25, newY + 83.5),
		point(newX + 122.5, newY + 82.5),
		point(newX + 120.25, newY + 82.5),
		point(newX + 119.22, newY + 87.17),
		point(newX + 103, newY + 85.25),
		point(newX + 102, newY + 79),
		point(newX + 98.09, newY + 78.04),
		point(newX + 99.97, newY + 75.92),
		point(newX + 95.53, newY + 76.25),
		point(newX + 94.31, newY + 78),
		point(newX + 91, newY + 75.92),
		point(newX + 86.34, newY + 77.46),
		point(newX + 87.31, newY + 80.75),
		point(newX + 86.19, newY + 83.83),
		point(newX + 89.47, newY + 84.04),
		point(newX + 86.28, newY + 86.33),
	]), map, world, 40, entities.radroachDeath));

	//goes around island above raidcamp
	add(convertToKillable(createRadroach([
		point(newX + 44.47, newY + 115.46),
		point(newX + 50.94, newY + 116.83),
		point(newX + 61.63, newY + 116.79),
		point(newX + 61.63, newY + 109.46),
		point(newX + 56.78, newY + 107.33),
		point(newX + 54.72, newY + 109.75),
		point(newX + 53.94, newY + 104.42),
		point(newX + 51.97, newY + 105.04),
		point(newX + 53.09, newY + 101),
		point(newX + 51.34, newY + 96.96),
		point(newX + 49.16, newY + 96.54),
		point(newX + 43.22, newY + 97.79),
		point(newX + 43.47, newY + 99.42),
		point(newX + 40, newY + 99.17),
		point(newX + 41, newY + 96.54),
		point(newX + 38.16, newY + 98.25),
		point(newX + 33.91, newY + 98.88),
		point(newX + 30.03, newY + 101.04),
		point(newX + 29.25, newY + 102.17),
		point(newX + 26.34, newY + 102.71),
		point(newX + 24.63, newY + 102.96),
		point(newX + 23.81, newY + 106.83),
		point(newX + 21, newY + 108.38),
		point(newX + 22.63, newY + 110.17),
		point(newX + 20.72, newY + 111.79),
		point(newX + 23.06, newY + 113.33),
		point(newX + 24.44, newY + 117.58),
		point(newX + 25.19, newY + 120.79),
		point(newX + 28.19, newY + 121.92),
		point(newX + 26.88, newY + 123.79),
		point(newX + 32.19, newY + 126.29),
		point(newX + 31.97, newY + 128.25),
		point(newX + 34.28, newY + 130.54),
		point(newX + 35.91, newY + 130),
		point(newX + 38.59, newY + 129.88),
		point(newX + 39.72, newY + 135.96),
		point(newX + 46.91, newY + 134.17),
		point(newX + 42.25, newY + 128),
		point(newX + 45.91, newY + 129.33),
		point(newX + 46.59, newY + 132.08),
		point(newX + 48.53, newY + 129.29),
		point(newX + 52.03, newY + 126),
		point(newX + 59.94, newY + 122.71),
		point(newX + 60.5, newY + 116.71),
		point(newX + 53, newY + 116.83),
		point(newX + 48.72, newY + 120.54),
	]), map, world, 40, entities.radroachDeath));

	//goes around raidcamp
	add(convertToKillable(createRadroach([
		point(newX + 65.28, newY + 127.13),
		point(newX + 62.63, newY + 129.54),
		point(newX + 67.25, newY + 130.13),
		point(newX + 64.53, newY + 130.38),
		point(newX + 62.81, newY + 133.17),
		point(newX + 67.31, newY + 133.25),
		point(newX + 64.97, newY + 136.25),
		point(newX + 67.03, newY + 139.29),
		point(newX + 64.94, newY + 141.13),
		point(newX + 64.66, newY + 143.71),
		point(newX + 66.75, newY + 144.08),
		point(newX + 67.56, newY + 141.71),
		point(newX + 69, newY + 142.04),
		point(newX + 70, newY + 150),
		point(newX + 63, newY + 154),
		point(newX + 58.94, newY + 153),
		point(newX + 57.66, newY + 151.92),
		point(newX + 55.47, newY + 149.42),
		point(newX + 55.91, newY + 147.79),
		point(newX + 53.06, newY + 147.25),
		point(newX + 50.38, newY + 144.21),
		point(newX + 47, newY + 145.54),
		point(newX + 44.06, newY + 145.33),
		point(newX + 42.84, newY + 143.79),
		point(newX + 43.78, newY + 142),
		point(newX + 42.38, newY + 140.29),
		point(newX + 44.84, newY + 138.46),
		point(newX + 45.84, newY + 133.29),
		point(newX + 48.72, newY + 132.13),
		point(newX + 50.16, newY + 128.92),
		point(newX + 52.63, newY + 129.42),
		point(newX + 54.78, newY + 127.42),
		point(newX + 56.31, newY + 129),
		point(newX + 56.22, newY + 130.42),
		point(newX + 59.56, newY + 130.38),
	]), map, world, 40, entities.radroachDeath));


	//goes to the right of the raidcamp
	add(convertToKillable(createRadroach([
		point(newX + 62.75, newY + 128.29),
		point(newX + 66.16, newY + 128.46),
		point(newX + 67.94, newY + 129.42),
		point(newX + 67.47, newY + 133.38),
		point(newX + 63.84, newY + 132.25),
		point(newX + 65, newY + 130.67),
		point(newX + 67.78, newY + 136),
		point(newX + 66.28, newY + 139.96),
		point(newX + 64.69, newY + 141.96),
		point(newX + 65.88, newY + 146.08),
		point(newX + 68.63, newY + 143.75),
		point(newX + 84, newY + 139),
		point(newX + 94, newY + 136),
		point(newX + 93, newY + 145.5),
		point(newX + 80.5, newY + 147),
		point(newX + 67.41, newY + 134.38),
	]), map, world, 40, entities.radroachDeath));

	//goes to the right around raidcamp too
	add(convertToKillable(createRadroach([
		point(newX + 66.56, newY + 130.17),
		point(newX + 67.41, newY + 128.33),
		point(newX + 66.25, newY + 127.21),
		point(newX + 64.41, newY + 128),
		point(newX + 62.97, newY + 128.46),
		point(newX + 61, newY + 130.92),
		point(newX + 62.16, newY + 133),
		point(newX + 64.66, newY + 133.42),
		point(newX + 67.34, newY + 134.13),
		point(newX + 68.25, newY + 134.83),
		point(newX + 64.47, newY + 137),
		point(newX + 65.09, newY + 139.58),
		point(newX + 64.59, newY + 142.83),
		point(newX + 66.56, newY + 144.63),
		point(newX + 67.75, newY + 141.71),
		point(newX + 69.63, newY + 142.79),
		point(newX + 68.34, newY + 144.83),
		point(newX + 63.63, newY + 146),
		point(newX + 62.03, newY + 148.67),
		point(newX + 58.63, newY + 149.83),
		point(newX + 58.78, newY + 152.63),
		point(newX + 60.06, newY + 150.38),
		point(newX + 62.19, newY + 146.71),
		point(newX + 65.66, newY + 146.75),
		point(newX + 69.34, newY + 144.58),
		point(newX + 71.59, newY + 143.54),
		point(newX + 72.19, newY + 141.54),
		point(newX + 68.09, newY + 141.21),
		point(newX + 66.75, newY + 138.88),
		point(newX + 67.09, newY + 135.96),
		point(newX + 63.63, newY + 133.46),
	]), map, world, 40, entities.radroachDeath));

	//goes on the left side of the map, above the rad wastes
	add(convertToKillable(createRadroach([
		point(newX + 9.09, newY + 102.54),
		point(newX + 6.84, newY + 104),
		point(newX + 8.75, newY + 105),
		point(newX + 6.94, newY + 106.58),
		point(newX + 8.59, newY + 110.33),
		point(newX + 7.56, newY + 112.79),
		point(newX + 6, newY + 114.46),
		point(newX + 4.63, newY + 113.46),
		point(newX + 2.34, newY + 113.75),
		point(newX + 1.19, newY + 116.25),
		point(newX + 2, newY + 117.54),
		point(newX + 5, newY + 115.92),
		point(newX + 6.16, newY + 119.08),
		point(newX + 7.44, newY + 123.25),
		point(newX + 6.53, newY + 124.42),
		point(newX + 7.13, newY + 128.13),
		point(newX + 6, newY + 131.71),
		point(newX + 7.56, newY + 136.38),
		point(newX + 10.88, newY + 139),
		point(newX + 10.91, newY + 140.54),
		point(newX + 12.69, newY + 141.08),
		point(newX + 14.06, newY + 141.92),
		point(newX + 16.09, newY + 141.42),
		point(newX + 14.59, newY + 140.08),
		point(newX + 14.78, newY + 137.63),
		point(newX + 12.34, newY + 137.79),
		point(newX + 10.38, newY + 138.25),
		point(newX + 7.97, newY + 136.75),
		point(newX + 6.69, newY + 131.33),
		point(newX + 8.56, newY + 127.42),
		point(newX + 7.25, newY + 123.58),
		point(newX + 7, newY + 119.13),
		point(newX + 4.34, newY + 117.67),
		point(newX + 4.19, newY + 116.25),
		point(newX + 6.34, newY + 115.63),
		point(newX + 7.19, newY + 113.21),
		point(newX + 7.81, newY + 108.46),
		point(newX + 9.22, newY + 106.58),
		point(newX + 11.47, newY + 104.83),
		point(newX + 11.63, newY + 102.63),
		point(newX + 10.34, newY + 103.17),
	]), map, world, 40, entities.radroachDeath));

	//goes around saloon
	add(convertToKillable(createRadroach([
		point(newX + 21.72, newY + 63.5),
		point(newX + 23.09, newY + 65.46),
		point(newX + 24.53, newY + 63.54),
		point(newX + 25.59, newY + 65.13),
		point(newX + 25.09, newY + 66.75),
		point(newX + 30.63, newY + 64),
		point(newX + 33.84, newY + 61.63),
		point(newX + 38.31, newY + 61.83),
		point(newX + 39.25, newY + 59.29),
		point(newX + 40.59, newY + 56.21),
		point(newX + 43.47, newY + 55.17),
		point(newX + 47.81, newY + 58.67),
		point(newX + 41.88, newY + 59.79),
		point(newX + 39.34, newY + 62.88),
		point(newX + 37.28, newY + 62.2),
		point(newX + 34.44, newY + 62.67),
		point(newX + 32.44, newY + 61.17),
		point(newX + 32.53, newY + 59.63),
		point(newX + 29.41, newY + 58.88),
		point(newX + 29.22, newY + 61.79),
		point(newX + 26.5, newY + 61.83),
		point(newX + 24.53, newY + 61.58),
		point(newX + 22.88, newY + 61.5),
		point(newX + 23, newY + 63.38),
		point(newX + 25.78, newY + 62.88),
	]), map, world, 40, entities.radroachDeath));

	//goes all around top hills
	add(convertToKillable(createRadroach([
		point(newX + 19.13, newY + 45.71),
		point(newX + 12.31, newY + 44.83),
		point(newX + 15.47, newY + 41.88),
		point(newX + 26.38, newY + 40.58),
		point(newX + 26.81, newY + 37.71),
		point(newX + 30.84, newY + 37.29),
		point(newX + 36.13, newY + 28.79),
		point(newX + 46.47, newY + 27.63),
		point(newX + 54.03, newY + 28.67),
		point(newX + 58.31, newY + 23.42),
		point(newX + 64.69, newY + 12.54),
		point(newX + 72.31, newY + 16.33),
		point(newX + 74.56, newY + 22),
		point(newX + 80.66, newY + 22.54),
		point(newX + 81.34, newY + 17.92),
		point(newX + 90.66, newY + 17.83),
		point(newX + 93.38, newY + 20.17),
		point(newX + 90.63, newY + 25.58),
		point(newX + 92.53, newY + 28.46),
		point(newX + 90.28, newY + 33.96),
		point(newX + 87.81, newY + 35.92),
		point(newX + 86.28, newY + 43.96),
		point(newX + 76.38, newY + 40.08),
		point(newX + 75.75, newY + 36.38),
		point(newX + 61.09, newY + 35.63),
		point(newX + 59.97, newY + 42.17),
		point(newX + 52.41, newY + 41.13),
		point(newX + 46.44, newY + 46.38),
		point(newX + 53.25, newY + 50.92),
		point(newX + 41.75, newY + 50.92),
		point(newX + 36.5, newY + 53.92),
		point(newX + 34.63, newY + 58.29),
		point(newX + 31.91, newY + 58.75),
		point(newX + 28.03, newY + 54.71),
		point(newX + 20.75, newY + 54.83),
	]), map, world, 40, entities.radroachDeath));

	//goes around village
	add(convertToKillable(createRadroach([
		point(newX + 133.75, newY + 6.38),
		point(newX + 131.81, newY + 5.29),
		point(newX + 128.88, newY + 5.42),
		point(newX + 128.69, newY + 7),
		point(newX + 133.38, newY + 8.13),
		point(newX + 129.44, newY + 8.04),
		point(newX + 125.84, newY + 9.96),
		point(newX + 124.91, newY + 8.96),
		point(newX + 122.41, newY + 10.83),
		point(newX + 119.44, newY + 10.46),
		point(newX + 117, newY + 10.25),
		point(newX + 115.16, newY + 10.67),
		point(newX + 114.88, newY + 11.58),
		point(newX + 113.97, newY + 13.88),
		point(newX + 114.66, newY + 15.33),
		point(newX + 114.34, newY + 16.33),
		point(newX + 115.09, newY + 17.75),
		point(newX + 115.41, newY + 19.83),
		point(newX + 115.47, newY + 24.79),
		point(newX + 116.44, newY + 26.79),
		point(newX + 117.34, newY + 28.17),
		point(newX + 120.56, newY + 29.5),
		point(newX + 124.81, newY + 29.42),
		point(newX + 129.16, newY + 28.17),
		point(newX + 133.72, newY + 29.83),
		point(newX + 133.97, newY + 26.46),
		point(newX + 135.84, newY + 25.38),
		point(newX + 136.22, newY + 23.29),
		point(newX + 136.91, newY + 21.29),
		point(newX + 139.66, newY + 21.21),
		point(newX + 147.72, newY + 24.5),
		point(newX + 150.97, newY + 21.46),
		point(newX + 145.16, newY + 17.63),
		point(newX + 139.94, newY + 19.17),
		point(newX + 136.41, newY + 17),
		point(newX + 136.78, newY + 14.25),
	]), map, world, 40, entities.radroachDeath));

	//bottom right
	woodenbridge(newX + 126.25, newY + 126.375, add);
	house4(newX + 138.96875, newY + 139, add);
	add(entities.boards1B(newX + 139.375, newY + 139));

	tent2blue(newX + 34.59375, newY + 96.75, add);
	add(entities.bedrollopen (newX + 34.09375, newY + 93.75));
	add(entities.bedroll(newX + 35.9375, newY + 94.875));
	addWoodenFence(newX + 131, newY + 140, 6, true);

	//rivertown

	house3(newX + 86.90625, newY + 142.917, 3, false, false, true, add);
	add(entities.triggerLadder(newX + 87.53125, newY + 143)).trigger = (_, client) => goToMap(world, client, 'mischouseinterior3');

	cargo(newX + 96.21875, newY + 142.25, true, 1, false, 2, add);
	add(entities.bed2Up(newX + 95.65625, newY + 139.25));
	add(entities.crate2A(newX + 96.71875, newY + 139.75));
	add(entities.mug1Tall2(newX + 96.90625, newY + 139.75)).interact = createCoolDownGive(entities.mug1.type);
	house6(newX + 96.21875, newY + 143.34, add);
	house5(newX + 82.5, newY + 154.375, add);
	add(entities.lanternOn(newX + 91.125, newY + 143.5));

	grave(newX + 72.4375, newY + 153.625, false, add);

	add(entities.crate1A(newX + 98.656, newY + 140.042));
	add(entities.crate1ATall(newX + 98.469, newY + 140.5));
	add(entities.crate2B(newX + 99.188, newY + 140.708));
	add(entities.crateCover3Tall(newX + 98.469, newY + 140.5));
	add(entities.crate1B(newX + 98.063, newY + 141.042));

	//houses
	add(entities.mmRoofLeft(newX + 138, newY + 15.5));
	add(entities.mmRoofLeft(newX + 147, newY + 15.5));
	add(entities.mmRoofLeft(newX + 144, newY + 33));
	add(entities.mmRoofRight(newX + 144, newY + 15.5));
	add(entities.mmRoofRight(newX + 156, newY + 15.5));
	add(entities.mmRoofRight(newX + 156, newY + 33));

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

	placeInRow(newX + 138, newY + 15.5, 6, 1, entities.mmRoofMiddle, add);
	placeInRow(newX + 147, newY + 15.5, 9, 1, entities.mmRoofMiddle, add);
	placeInRow(newX + 144, newY + 33, 12, 1, entities.mmRoofMiddle, add);

	mmWallLeft(newX + 144, newY + 32);
	mmWallLeft(newX + 138, newY + 15);
	mmWallLeft(newX + 147, newY + 15);
	mmWallRight(newX + 156, newY + 32);
	mmWallRight(newX + 156, newY + 15);
	mmWallRight(newX + 144, newY + 15);
	mmWall(newX + 138, newY + 15, 2);
	mmWall(newX + 139, newY + 15, 3);
	mmWall(newX + 140, newY + 15, 1);
	mmDoorway(newX + 141, newY + 15);
	mmWall(newX + 143, newY + 15, 1);
	mmWall(newX + 147, newY + 15, 2);
	mmDoorway(newX + 148, newY + 15);
	mmWall(newX + 150, newY + 15, 3);
	mmWall(newX + 151, newY + 15, 2);
	mmWall(newX + 152, newY + 15, 1);
	mmWall(newX + 153, newY + 15, 1);
	mmWall(newX + 154, newY + 15, 3);
	mmWall(newX + 155, newY + 15, 2);
	mmWall(newX + 144, newY + 32, 3);
	mmWall(newX + 145, newY + 32, 1);
	mmWall(newX + 146, newY + 32, 2);
	mmWall(newX + 147, newY + 32, 3);
	mmWall(newX + 148, newY + 32, 2);
	mmWall(newX + 149, newY + 32, 1);
	mmWall(newX + 150, newY + 32, 2);
	mmWall(newX + 151, newY + 32, 3);
	mmWall(newX + 152, newY + 32, 1);
	mmWall(newX + 153, newY + 32, 2);
	mmWall(newX + 154, newY + 32, 3);
	mmWall(newX + 155, newY + 32, 1);
	add(entities.mmRoofVerticalDown(newX + 121, newY + 22.5));
	add(entities.mmRoofVerticalDown2(newX + 123, newY + 22.5));
	mmWall(newX + 121.5, newY + 22, 1);
	mmWall(newX + 122.5, newY + 22, 2);
	mmWall(newX + 123.5, newY + 22, 3);
	mmWallRight(newX + 124.5, newY + 22);
	add(entities.mmRoofVerticalMiddle(newX + 121, newY + 18.5));
	add(entities.mmRoofVerticalMiddle(newX + 121, newY + 19.5));
	add(entities.mmRoofVerticalMiddle(newX + 121, newY + 20.5));
	add(entities.mmRoofVerticalMiddle(newX + 121, newY + 21.5));
	add(entities.mmRoofVerticalMiddle(newX + 121, newY + 22.5));
	add(entities.mmRoofVerticalUp(newX + 121, newY + 18));
	add(entities.mmRoofVerticalUp2(newX + 123, newY + 18));
	add(entities.mmRoofVerticalUp(newX + 155, newY + 19));
	add(entities.mmRoofVerticalUp2(newX + 157, newY + 19));
	add(entities.mmRoofVerticalMiddle(newX + 155, newY + 19.5));
	add(entities.mmRoofVerticalMiddle(newX + 155, newY + 20.5));
	add(entities.mmRoofVerticalMiddle(newX + 155, newY + 21.5));
	add(entities.mmRoofVerticalMiddle(newX + 155, newY + 22.5));
	add(entities.mmRoofVerticalMiddle(newX + 155, newY + 23.5));
	add(entities.mmRoofVerticalMiddle(newX + 155, newY + 24.5));
	add(entities.mmRoofVerticalDown(newX + 155, newY + 24.5));
	add(entities.mmRoofVerticalDown2(newX + 157, newY + 24.5));
	mmWallLeft(newX + 155.5, newY + 24);
	mmWallRight(newX + 158.5, newY + 24);
	mmWallLeft(newX + 121.5, newY + 22);
	mmWall(newX + 155.5, newY + 24, 2);
	mmWall(newX + 156.5, newY + 24, 1);
	mmWall(newX + 157.5, newY + 24, 3);

	add(entities.boards1B(newX + 142, newY + 15));
	add(entities.boards2B(newX + 148.875, newY + 15.125));
	add(entities.boards2B(newX + 154.375, newY + 32));
	add(entities.boards2B(newX + 123.6875, newY + 22));
	add(entities.mmBoards4(newX + 138.75, newY + 15));
	add(entities.mmVines1(newX + 155.5, newY + 32));
	add(entities.mmVines2Tall(newX + 149, newY + 32));
	add(entities.mmPillar2(newX + 150.06, newY + 15.125));
	add(entities.mmPillar3(newX + 147.44, newY + 15.125));
	add(entities.mmDoor(newX + 149, newY + 15.042));
	add(entities.mmDoor(newX + 142, newY + 15));
	add(entities.mmBoards4(newX + 153.75, newY + 15));
	add(entities.mmWindow3(newX + 153.75, newY + 15));
	add(entities.mmWindow2(newX + 151.25, newY + 15));
	add(entities.mmWindow2(newX + 156, newY + 24));
	add(entities.mmWindow3(newX + 145, newY + 32));
	add(entities.mmWindow3(newX + 150, newY + 32));
	add(entities.mmWindow2(newX + 154, newY + 32));
	add(entities.mmWindow2(newX + 123.25, newY + 22));
	add(entities.mmBoards4(newX + 145, newY + 32));
	add(entities.mmWindow1(newX + 143.1875, newY + 15));
	add(entities.mmWindow3(newX + 138.75, newY + 15));
	add(entities.mmWindowBroken1(newX + 123.4375, newY + 22));
	add(entities.mmWindowBroken1(newX + 150.1875, newY + 32));
	add(entities.mmWindowBroken2(newX + 150.6875, newY + 32));
	add(entities.mmWindowBroken2(newX + 146.1875, newY + 32));
	add(entities.mmWindowBroken3(newX + 156.1875, newY + 24));
	add(entities.mmWindowBroken3(newX + 143.375, newY + 15));
	add(entities.mmWindowBroken1(newX + 139.4375, newY + 15));
	add(entities.mmWindowBroken2(newX + 139.9375, newY + 15));
	add(entities.mmWindowBroken1(newX + 153.9375, newY + 15));
	add(entities.mmWindowBroken3(newX + 154.4375, newY + 15));
	add(entities.mmWindowBroken2(newX + 151.4375, newY + 15));

	add(entities.mmInbox2(newX + 151.59375, newY + 26.5));
	add(entities.mmInbox2(newX + 153.3125, newY + 21));
	add(entities.mmInbox2(newX + 143.75, newY + 15.625));
	add(entities.mmInbox1(newX + 146.90625, newY + 15.84));
	add(entities.mmInbox1(newX + 125.8125, newY + 19.125));

	partyhouse(newX + 128, newY + 15, map, add);
	add(entities.triggerHouseDoor(newX + 132, newY + 15.125)).trigger = (_, client) => goToMap(world, client, 'house2');

	add(entities.mmInbox2(newX + 133.3125, newY + 16.0417));

	add(createSignWithText(newX + 130.46875, newY + 15.167, 'Party House',
		`A party house that is unique to your party`));

	add(entities.trashbottlebroken1(newX + 95.563, newY + 59.125));
	add(entities.trashbottlebroken2(newX + 70.59375, newY + 38.25));
	add(entities.trashbottlebroken1(newX + 66.8125, newY + 57.042));
	add(entities.trashbottlebroken2(newX + 66.53125, newY + 57.25));
	add(entities.trashbottlebroken5(newX + 1.906, newY + 151.75));
	add(entities.trashbottlebroken3(newX + 17.938, newY + 157.625));
	add(entities.trashbottlebroken1(newX + 141, newY + 15.1));
	add(entities.trashbottlebroken2(newX + 149.938, newY + 100.625));
	add(entities.trashbottlebroken2(newX + 70.719, newY + 70.583));
	add(entities.trashbottlebroken4(newX + 59.5, newY + 80.125));
	add(entities.bottle1(newX + 59.344, newY + 80.375));
	add(entities.trashbottle1(newX + 43.188, newY + 62.25));
	add(entities.trashbottle2(newX + 60.031, newY + 80.125));
	add(entities.trashbottlebroken1(newX + 98.969, newY + 140.75));
	add(entities.whiskey1(newX + 98.719, newY + 140.875));
	add(entities.trashbottlebroken2(newX + 92.906, newY + 114.625));

	caveElevator(newX + 73.53125, newY + 27.125, false, world, add);
	lockTiles(map, newX + 72, newY + 28, 6, 5);
	add(entities.caveEDoor(newX + 76.40625, newY + 30.375));

	add(entities.spritebotDead1(newX + 133.625, newY + 65.5));
	add(entities.spritebotDead2(newX + 133.625, newY + 65.125));

	add(entities.spritebotDead1(newX + 67.625, newY + 156.5));
	add(entities.spritebotDead2(newX + 67.625, newY + 156.125));

	add(entities.collider3x1nofly(newX + 72.8125, newY + 28));
	add(entities.collider105x1nofly(newX + 75.5, newY + 28));
	//add(entities.collider3x1nofly(75, 25.375));
	//add(entities.collider2x1nofly(77.15625, 25.375));
	add(entities.caveEOutside(newX + 72.84375, newY + 28.375));
	add(entities.caveEOutside2(newX + 73.4375, newY + 31.05));

	function addCartBuried(x: number, y: number) {
		lockTiles(map, x, y - 1, 2, 2);
		add(entities.cartBodyBuried(x, y));
	}
	function addGoo(x: number, y: number) {
		lockTiles(map, x, y + 1, 1, 1);
		add(entities.deadGoo(x, y));
	}
	addCartBuried(newX + 74.9375, newY + 104.75);
	addGoo(newX + 76.6875, newY + 103.625);
	addCartBuried(newX + 121, newY + 72.75);
	add(entities.cartWheel(newX + 121.75, newY + 72.917));

	add(entities.cartBody(newX + 122.71875, newY + 36.625));
	add(entities.cartBodyBack(newX + 122.71875, newY + 36));
	add(entities.cartCover1(newX + 122.71875, newY + 36.625));
	add(entities.crate1A(newX + 123.21875, newY + 35.625));

	add(entities.cartBody(newX + 83.59375, newY + 155.25));
	add(entities.cartBodyBack(newX + 83.59375, newY + 154.625));
	add(entities.cartCover2(newX + 83.59375, newY + 155.25));

	antennae(newX + 113.25, newY + 78.125, false, false, add);
	antennae(newX + 115.25, newY + 78.125, false, true, add);
	add(entities.radiosetNoSpeaker(newX + 114.625, newY + 78.3));
	add(entities.drapis1(newX + 115.03125, newY + 78.25));
	add(entities.table1metal(newX + 114.71875, newY + 78.21));

	antennae(newX + 3.125, newY + 103.625, true, false, add);
	add(entities.crateEnclave(newX + 2.5, newY + 104.375));
	add(entities.crateEnclaveTall(newX + 2.5, newY + 104.375));
	add(entities.crateEnclave(newX + 2.71875, newY + 105.25));
	add(entities.table1metal(newX + 5.125, newY + 101.625));
	add(entities.ammobox2(newX + 5.59375, newY + 103.09));
	add(entities.terminal1down(newX + 5.09375, newY + 101.67));

	add(entities.cageBroken3(newX + 100.125, newY + 43.5));
	//add(entities.skull1left(newX + 100.09375, 43.875));
	add(entities.skull4(newX + 103.875, newY + 46.5));
	//add(entities.cruxi2(newX + 102.34375, 45.375));
	add(entities.cageBroken1(newX + 101.28125, newY + 44.75));
	add(entities.cageBroken2(newX + 99.46875, newY + 46));

	add(entities.shells7(newX + 99.0625, 46.375));

	add(entities.katushka(newX + 83.03125, newY + 135.125));
	add(entities.benchtableTaburetB(newX + 81.125, newY + 133.125));
	add(entities.benchtableTaburet(newX + 83.65625, newY + 131.625));
	add(entities.benchtableTaburetB(newX + 84.96875, newY + 133.875));
	add(entities.bottle2Tall(newX + 82.34375, newY + 135.125));
	add(entities.vodkaTall2(newX + 83.3125, newY + 135.125));
	add(entities.bottle1Tall(newX + 83.53125, newY + 135.125));

	add(entities.flare1(newX + 156.15625, newY + 89.75));

	add(entities.chipper(newX + 3.34375, newY + 137.75));
	add(entities.bloodchipper(newX + 4.125, newY + 138.5));

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	//createLandmine(49.125, 18.625, map, add, remove);
	createLandmine(newX + 151.688, newY + 122.75,  map, add, remove);
	createLandmine(newX + 156.906, newY + 125.458, map, add, remove);
	createLandmine(newX + 148.469, newY + 128.875, map, add, remove);
	createLandmine(newX + 139.813, newY + 129.75,  map, add, remove);
	createLandmine(newX + 120.719, newY + 116.625, map, add, remove);
	createLandmine(newX + 145.25,  newY + 36.375,  map, add, remove);
	createLandmine(newX + 139.25,  newY + 4.875,   map, add, remove);
	createLandmine(newX + 7.75,    newY + 144.583, map, add, remove);
	createLandmine(newX + 16.844,  newY + 131.958, map, add, remove);
	createLandmine(newX + 121.5,   newY + 26.625,  map, add, remove);
	createLandmine(newX + 5.71875, newY + 149.625, map, add, remove);


	add(entities.landmineAsh (newX + 151.59375, newY + 57.75));
	add(entities.deadChar3(newX + 154.21875, newY + 58.5));
	add(entities.bloodfloor2(newX + 152.8125, newY + 58.417));
	add(entities.bloodfloor3(newX + 152.375, newY + 58.417));

	add(entities.tombstone3(newX + 144.5, newY + 100.5));
	add(entities.tombstone2(newX + 147, newY + 100.5));
	add(entities.tombstone5(newX + 149.5, newY + 100.5));
	add(entities.tombstone1(newX + 144.5, newY + 105.25));
	add(entities.tombstone4(newX + 147, newY + 105.25));
	add(entities.tombstone3(newX + 149.5, newY + 105.25));

	add(entities.clothesrack1(newX + 120.6875, newY + 23.25));

	//island above raidcamp

	tent1brownlong(newX + 42.125, newY + 112, add);
	addCampfire(newX + 40.719, newY + 118.917);
	add(entities.shelterSofaFront(newX + 40.188, newY + 117.125));
	add(entities.mreboxTall(newX + 38.969, newY + 117.583));
	add(entities.mrebox(newX + 38.438, newY + 118.542));
	add(entities.cardboardbox(newX + 38.938, newY + 117.583));
	add(entities.clothesrack2(newX + 41.188, newY + 121.208));
	add(entities.hedgehog(newX + 54.750, newY + 116.083));
	add(entities.radiosetRadioTall(newX + 42.625, newY + 117.625));
	add(entities.roadblock1(newX + 42.844, newY + 117.5));
	add(entities.shelterStellar(newX + 40.406, newY + 116.750));
	add(entities.hedgehog(newX + 43.813, newY + 123.125));
	add(entities.sewersBed5(newX + 40.750, newY + 110.792));
	add(entities.sewersBed2(newX + 40.906, newY + 109.792));
	add(entities.trashbottlebroken1(newX + 43.344, newY + 117.792));
	add(entities.trashbottle1(newX + 43.781, newY + 123.375));

	add(entities.rock6(newX + 52.25, newY + 115.458));
	add(entities.rock7(newX + 47.969, newY + 101.792));
	add(entities.rock5(newX + 48.781, newY + 102.167));
	add(entities.rock6(newX + 29, newY + 114.42));
	add(entities.rock4(newX + 35.375, newY + 105.958));
	add(entities.rock3(newX + 35.969, newY + 106.208));
	add(entities.rock2(newX + 58.438, newY + 112.167));
	add(entities.rock2(newX + 53.219, newY + 119.542));
	add(entities.rock2(newX + 43.813, newY + 112.833));
	add(entities.rock2(newX + 47.125, newY + 102.292));

	add(entities.waterRock1(newX + 41, newY + 106.25));
	add(entities.waterRock4(newX + 41.438, newY + 105.875));
	add(entities.waterRock5(newX + 34.875, newY + 109.25));
	add(entities.waterRock6(newX + 35.281, newY + 109.042));
	add(entities.waterRock8(newX + 35.438, newY + 109.458));
	add(entities.waterRock3(newX + 30.313, newY + 116.25));
	add(entities.waterRock2(newX + 29.969, newY + 115.958));
	add(entities.waterRock10(newX + 32.656, newY + 122.917));
	add(entities.waterRock1(newX + 32.844, newY + 123.458));
	add(entities.waterRock5(newX + 35.969, newY + 125.417));
	add(entities.waterRock2(newX + 44.875, newY + 126.417));
	add(entities.waterRock8(newX + 44.406, newY + 126.167));
	add(entities.waterRock11(newX + 53.781, newY + 122.292));
	add(entities.waterRock4(newX + 53.281, newY + 122));
	add(entities.waterRock8(newX + 53.406, newY + 122.458));
	add(entities.waterRock3(newX + 58.375, newY + 118.042));
	add(entities.waterRock1(newX + 56.906, newY + 119.125));
	add(entities.waterRock7(newX + 55, newY + 111.958));
	add(entities.waterRock6(newX + 55.313, newY + 112.292));
	add(entities.waterRock4(newX + 54.531, newY + 112.25));
	add(entities.waterRock3(newX + 49.188, newY + 108.958));
	add(entities.waterRock10(newX + 48.813, newY + 108.833));
	add(entities.waterRock8(newX + 48.656, newY + 109.167));
	add(entities.waterRock2(newX + 46.906, newY + 111.292));
	add(entities.waterRock11(newX + 45.125, newY + 106));
	add(entities.waterRock7(newX + 33.938, newY + 110.333));
	add(entities.waterRock7(newX + 35.969, newY + 119.125));
	add(entities.waterRock3(newX + 36.281, newY + 119.417));

	add(entities.trashCan1(newX + 129.313, newY + 132.25));
	add(entities.trashBychki4(newX + 139.781, newY + 153.5));
	add(entities.trashCan1(newX + 140.938, newY + 154.458));
	add(entities.bottle1(newX + 140.438, newY + 153.541));
	add(entities.trashBychki3(newX + 156.406, newY + 141.042));
	add(entities.trashCan1(newX + 152.938, newY + 138.292));
	add(entities.trashCan10(newX + 153.156, newY + 137.958));
	add(entities.trashCan1(newX + 149.5, newY + 101));
	add(entities.trashBychki4(newX + 143.750, newY + 98.833));
	add(entities.trashBychki3(newX + 148.844, newY + 104.917));
	add(entities.trashBychki2(newX + 146.469, newY + 101.542));
	add(entities.trashBychki1(newX + 150.094, newY + 100.708));
	add(entities.trashCan5(newX + 151.25, newY + 99.25));
	add(entities.trashCan11(newX + 142.25, newY + 108));
	add(entities.trashCan2(newX + 142.125, newY + 107.833));
	add(entities.trashCan5(newX + 151.594, newY + 107.750));
	add(entities.trashBychki1(newX + 150.344, newY + 106.333));
	add(entities.trashCan6(newX + 76.656, newY + 57.375));
	add(entities.trashBychki1(newX + 66.094, newY + 57.125));
	add(entities.trashCan1(newX + 66.156, newY + 57.208));
	add(entities.trashCan10(newX + 15.281, newY + 67.292));
	add(entities.trashCan1(newX + 3.313, newY + 42.25));
	add(entities.trashCan10(newX + 3.5, newY + 42.375));
	add(entities.trashCan1(newX + 48.125, newY + 6.167));
	add(entities.bottle2(newX + 48.281, newY + 6.333));
	add(entities.drapis1(newX + 48.438, newY + 6.125));
	add(entities.trashBychki4(newX + 29.438, newY + 104.792));
	add(entities.trashCan3(newX + 26.688, newY + 107.833));
	add(entities.trashCan6(newX + 26.781, newY + 108.042));
	add(entities.trashCan7(newX + 12.469, newY + 149.792));
	add(entities.trashCan7(newX + 13.406, newY + 157.125));
	add(entities.trashCan7(newX + 18, newY + 155.25));
	add(entities.trashCan9(newX + 7.781, newY + 157.792));
	add(entities.trashPizzaBox(newX + 16.281, newY + 158.417));
	add(entities.trashCan8(newX + 12.375, newY + 153.917));
	add(entities.trashCan4(newX + 15.719, newY + 156.625));
	add(entities.trashCan2(newX + 18.156, newY + 155.5));
	add(entities.trashCan1(newX + 4.688, newY + 149.458));
	add(entities.trashCan1(newX + 7.563, newY + 158));
	add(entities.trashCan1(newX + 15.406, newY + 159));
	add(entities.trashCan1(newX + 19.469, newY + 150.333));
	add(entities.trashBychki1(newX + 19.25, newY + 150.333));
	add(entities.trashBychki2(newX + 14.25, newY + 149.667));
	add(entities.trashBychki4(newX + 2.563, newY + 148.583));
	add(entities.trashBychki1(newX + 2.938, newY + 157.125));
	add(entities.trashBychki1(newX + 13.844, newY + 157.125));
	add(entities.trashBychki1(newX + 102.375, newY + 125.208));
	add(entities.trashCan1(newX + 97.28125, newY + 121.25));
	add(entities.trashCan10(newX + 98.156, newY + 111.208));
	add(entities.trashBychki4(newX + 84.094, newY + 134.417));
	add(entities.trashBychki3(newX + 82.969, newY + 131.875));
	add(entities.trashBychki1(newX + 81.813, newY + 133.958));
	add(entities.trashBychki1(newX + 84.031, newY + 132.5));
	add(entities.trashBychki2(newX + 81.531, newY + 134.208));
	add(entities.trashCan1(newX + 83.438, newY + 135.208));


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

	add(entities.deadPony(newX + 62.44, newY + 131.25));
	add(entities.skeleton2(newX + 59, newY + 112.92));
	add(entities.skeleton2(newX + 59.71875, newY + 159));
	add(entities.skeleton2(newX + 150.25, newY + 98.75));
	add(entities.skeleton2(newX + 135.47, newY + 27.33));
	add(entities.cruxi1(newX + 113.375, newY + 40));
	add(entities.cruxi1(newX + 54.78125, newY + 133.25));
	add(entities.cruxi2(newX + 93.625, newY + 95.5));
	add(entities.deadPony(newX + 103.3, newY + 150));
	add(entities.bloodfloor4(newX + 104.5, newY + 149.8));

	//aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
	//test
	add(entities.fencemetalleft(41.000, 138.000));
	add(entities.fencemetalright(52.000, 138.000));
	add(entities.fencemetalcenter1(42.000, 138.000));
	add(entities.fencemetalcenter2(44.000, 138.000));
	add(entities.fencemetalcenter3(46.000, 138.000));
	add(entities.fencemetalcenterhole(48.000, 138.000));
	add(entities.fencemetalstick(41.000, 134.000));
	add(entities.fencemetalwire(41.000, 137.000));
	add(entities.fencemetalstick(52.906, 134.000));
	add(entities.fencemetalwire(52.906, 137.000));
	add(entities.fencemetalstick(52.906, 128.000));

	//military base
	add(entities.fencemetalleft(6, 40));
	add(entities.fencemetalcenter1(7, 40));
	add(entities.fencemetalcenter2(9, 40));
	add(entities.fencemetalcenter3(11, 40));
	add(entities.fencemetalcenter1(13, 40));
	add(entities.fencemetalcenter2(15, 40));
	add(entities.fencemetalcenter2(17, 40));
	add(entities.fencemetalcenter1(19, 40));
	add(entities.fencemetalcenter3(21, 40));
	add(entities.fencemetalcenter2(23, 40));
	add(entities.fencemetalcenter3(25, 40));
	add(entities.fencemetalcenter1(27, 40));
	add(entities.fencemetalcenter1(29, 40));
	add(entities.fencemetalcenter3(31, 40));
	add(entities.fencemetalcenter2(33, 40));
	add(entities.fencemetalcenter1(35, 40));
	add(entities.fencemetalright(37, 40));
	add(entities.fencemetalwire(6, 3));
	add(entities.fencemetalstick(6, 4));
	add(entities.fencemetalwire(6, 7));
	add(entities.fencemetalstick(6, 8));
	add(entities.fencemetalwire(6, 11));
	add(entities.fencemetalstick(6, 12));
	add(entities.fencemetalwire(6, 15));
	add(entities.fencemetalstick(6, 16));
	add(entities.fencemetalwire(6, 19));
	add(entities.fencemetalstick(6, 20));
	add(entities.fencemetalwire(6, 23));
	add(entities.fencemetalstick(6, 24));
	add(entities.fencemetalwire(6, 27));
	add(entities.fencemetalstick(6, 28));
	add(entities.fencemetalwire(6, 31));
	add(entities.fencemetalstick(6, 32));
	add(entities.fencemetalwire(6, 35));
	add(entities.fencemetalstick(6, 36));
	add(entities.fencemetalwire(6, 39));
	add(entities.fencemetalstick(37.906, 36.000));
	add(entities.fencemetalstick(37.906, 32.000));
	add(entities.fencemetalstick(37.906, 4.000));
	add(entities.fencemetalstick(37.906, 8.000));
	add(entities.fencemetalstick(37.906, 12));
	add(entities.fencemetalstick(67.875, 4.000));
	add(entities.fencemetalstick(67.875, 87.542));
	add(entities.fencemetalstick(67.875, 12.000));
	add(entities.fencemetalstick(67.875, 16.000));
	add(entities.fencemetalstick(67.875, 8.000));
	add(entities.fencemetalstick(47.000, 4039.000));
	add(entities.fencemetalstick(46.000, 40.000));
	add(entities.fencemetalright(67.000, 20.000));
	add(entities.fencemetalcenter3(65.000, 20.000));
	add(entities.fencemetalcenter1(59.000, 20.000));
	add(entities.fencemetalcenter2(57.000, 20.000));
	add(entities.fencemetalcenter3(55.000, 20.000));
	add(entities.fencemetalcenter1(53.000, 20.000));
	add(entities.fencemetalcenter3(51.000, 20.000));
	add(entities.fencemetalcenter2(49.000, 20.000));
	add(entities.fencemetalleft(46.000, 20.000));
	add(entities.fencemetalcenter1(47.000, 20.000));
	add(entities.fencemetalstick(46.000, 24.000));
	add(entities.fencemetalstick(46.000, 28.000));
	add(entities.fencemetalstick(46.000, 32.000));
	add(entities.fencemetalstick(46.000, 36.000));
	add(entities.fencemetalcenterhole(61.000, 20.000));
	add(entities.fencemetalwire(37.906, 35.000));
	add(entities.fencemetalwire(37.906, 39.000));
	add(entities.fencemetalwire(37.906, 3.000));
	add(entities.fencemetalwire(37.906, 7.000));
	add(entities.fencemetalwire(37.906, 11));
	add(entities.fencemetalwire(67.875, 19.000));
	add(entities.fencemetalwire(46.000, 23.000));
	add(entities.fencemetalwire(46.000, 27.000));
	add(entities.fencemetalwire(46.000, 31.000));
	add(entities.fencemetalwire(46.000, 35.000));
	add(entities.fencemetalwire(46.000, 39.000));
	add(entities.fencemetalwire(67.875, 1165.406));
	add(entities.fencemetalwire(67.875, 78.000));
	add(entities.fencemetalwire(67.875, 3.000));
	add(entities.fencemetalwire(67.875, 15.000));
	add(entities.fencemetalwire(67.875, 7.000));
	add(entities.fencemetalwire(67.875, 11.000));
	add(entities.fencemetalstick(37.906, 44.000));
	add(entities.fencemetalstick(46.000, 44.000));
	add(entities.fencemetalstick(46.000, 48.000));
	add(entities.fencemetalwire(37.906, 43.000));
	add(entities.fencemetalwire(37.906, 47.000));
	add(entities.fencemetalwire(46.000, 47.000));
	add(entities.fencemetalwire(46.000, 43.000));
	add(entities.fencemetalleft(37.875, 48.000));
	add(entities.fencemetalright(38.906, 48.000));

	barracks(11, 6.5, add);
	barracks(18, 6.5, add);
	barracks(11, 16.5, add);
	barracks(18, 16.5, add);
	barracks(11, 26.5, add);
	barracks(18, 26.5, add);

	add(entities.guardpost1(39.344, 43.000));
	add(entities.guardpostBlock(40.313, 45.000));
	add(entities.guardpost2(39.344, 41.000));
	add(entities.guardpost3(39.344, 43.000));

	add(entities.crateEnclave(32.875, 21.125));
	add(entities.crateEnclave(12.344, 7.500));
	add(entities.crateEnclave(35.438, 9.750));
	add(entities.crateEnclaveTall(35.563, 9.750));
	add(entities.crate1A(37.250, 10.417));
	add(entities.crate1A(30.406, 21.958));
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
	add(entities.crate1B(6.938, 23.375));
	add(entities.crate3ASide(6.719, 20.250));
	add(entities.crate1A(8.094, 23.042));
	add(entities.crate2B(7.938, 23.917));
	add(entities.crateCover1(8.094, 23.042));
	add(entities.crateCover3(6.938, 23.375));
	add(entities.crate1B(36.906, 9.167));
	add(entities.crate1ATall2(37.125, 10.500));
	add(entities.crate3BSide(37.469, 11.417));
	add(entities.crateCover4Tall2(37.125, 10.500));
	add(entities.crateCover2(36.906, 9.167));

	add(entities.buildingDock1(26, 9));
	add(entities.buildingDock1(33, 9));

	tower(29, 55, false, add);
	tower(9, 38, false, add);
	add(entities.towerlamp(8.656, 34.667));
	antennae(31.21875, 20.375, true, true, add);
	antennae(66.3125, 10, false, false, add);

	add(entities.newCargoGreenHTall(33.000, 39.000));
	add(entities.newCargoBrownH(30.469, 38.375));
	add(entities.newCargoBlueV(36.000, 39.000));
	add(entities.newCargoBrownH(34.281, 20.000));
	add(entities.newCargoRedV(66.156, 19.417));
	add(entities.newCargoGreenHTall(33.656, 20.000));
	add(entities.newCargoRedV(28.000, 23.000));
	add(entities.newCargoYellowVTall(28.250, 23.000));

	add(entities.hedgehog(44.875, 46.333));
	add(entities.hedgehog(41.938, 54.292));
	add(entities.hedgehog(46.156, 60.708));
	add(entities.hedgehog(41.156, 64.458));
	add(entities.roadblock1(45.125, 45.083));
	add(entities.roadblock1(42.313, 55.417));
	add(entities.roadblock1(45.125, 67.583));

	//dock
	add(entities.fencemetalleft(39.000, 163.000));
	add(entities.fencemetalleft(30.031, 201.000));
	add(entities.fencemetalleft(45.906, 215.000));
	add(entities.fencemetalleft(73.000, 215.000));
	add(entities.fencemetalright(74.000, 215.000));
	add(entities.fencemetalright(64.938, 215.000));
	add(entities.fencemetalright(45.000, 201.000));
	add(entities.fencemetalright(38.000, 176.000));
	add(entities.fencemetalright(74.000, 163.000));
	add(entities.fencemetalleft(30.000, 176.000));
	add(entities.fencemetalcenter1(40.000, 163.000));
	add(entities.fencemetalcenter1(42.000, 163.000));
	add(entities.fencemetalcenter1(44.000, 163.000));
	add(entities.fencemetalcenter1(46.000, 163.000));
	add(entities.fencemetalcenter1(48.000, 163.000));
	add(entities.fencemetalcenter1(50.000, 163.000));
	add(entities.fencemetalcenter1(52.000, 163.000));
	add(entities.fencemetalcenter1(54.000, 163.000));
	add(entities.fencemetalcenter1(56.000, 163.000));
	add(entities.fencemetalcenter1(58.000, 163.000));
	add(entities.fencemetalcenter1(60.000, 163.000));
	add(entities.fencemetalcenter1(62.000, 163.000));
	add(entities.fencemetalcenter1(64.000, 163.000));
	add(entities.fencemetalcenter1(66.000, 163.000));
	add(entities.fencemetalcenter1(68.000, 163.000));
	add(entities.fencemetalcenter1(70.000, 163.000));
	add(entities.fencemetalcenter1(72.000, 163.000));
	add(entities.fencemetalcenter1(31.000, 176.000));
	add(entities.fencemetalcenter1(33.000, 176.000));
	add(entities.fencemetalcenter1(35.000, 176.000));
	add(entities.fencemetalcenter1(41.000, 201.000));
	add(entities.fencemetalcenter1(39.000, 201.000));
	add(entities.fencemetalcenter1(43.000, 201.000));
	add(entities.fencemetalcenter1(37.000, 201.000));
	add(entities.fencemetalcenter1(35.000, 201.000));
	add(entities.fencemetalcenter1(33.000, 201.000));
	add(entities.fencemetalcenter1(31.000, 201.000));
	add(entities.fencemetalcenter1(36.000, 176.000));
	add(entities.fencemetalcenter1(46.938, 215.000));
	add(entities.fencemetalcenter1(48.938, 215.000));
	add(entities.fencemetalcenter1(50.938, 215.000));
	add(entities.fencemetalcenter1(52.938, 215.000));
	add(entities.fencemetalcenter1(54.938, 215.000));
	add(entities.fencemetalcenter1(56.938, 215.000));
	add(entities.fencemetalcenter1(58.938, 215.000));
	add(entities.fencemetalcenter1(60.938, 215.000));
	add(entities.fencemetalcenter1(62.938, 215.000));
	add(entities.fencemetalstick(45.906, 205.000));
	add(entities.fencemetalstick(45.906, 209.000));
	add(entities.fencemetalstick(45.906, 213.000));
	add(entities.fencemetalstick(74.906, 167.000));
	add(entities.fencemetalstick(74.906, 171.000));
	add(entities.fencemetalstick(74.906, 175.000));
	add(entities.fencemetalstick(74.906, 179.000));
	add(entities.fencemetalstick(74.906, 183.000));
	add(entities.fencemetalstick(74.906, 187.000));
	add(entities.fencemetalstick(74.906, 191.000));
	add(entities.fencemetalstick(74.906, 195.000));
	add(entities.fencemetalstick(74.906, 199.000));
	add(entities.fencemetalstick(74.906, 203.000));
	add(entities.fencemetalstick(74.906, 207.000));
	add(entities.fencemetalstick(74.906, 211.000));
	add(entities.fencemetalstick(39.000, 167.000));
	add(entities.fencemetalstick(39.000, 171.000));

	add(entities.guardpost1(64.375, 218.000));
	add(entities.guardpost2(64.375, 216.000));
	add(entities.guardpost3(64.375, 218.000));
	add(entities.guardpostBlock(65.406, 219.000));
	add(entities.buildingDock1(44.938, 170.500));
	add(entities.buildingDock1(51.938, 170.500));
	add(entities.buildingDock1(58.906, 170.500));
	add(entities.buildingDock2(41.188, 167.750));
	add(entities.buildingDockBoat1(22.438, 185));
	add(entities.buildingDockBoat1Under(17.969, 182));

	add(entities.newCargoBrownH(67.031, 166.417));
	add(entities.newCargoRedV(73.031, 171.250));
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
	add(entities.newCargoGreenH(67.500, 169.750));
	add(entities.trashcontainer1(65.500, 171.000));
	add(entities.trashcontainer1(69.000, 171.000));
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
	add(entities.newTires(71.031, 171.125));
	add(entities.newTank(74.344, 171.958));
	add(entities.newCan(74.531, 172.750));
	add(entities.newTire(40.063, 170.125));
	add(entities.newTires(39.875, 169.208));
	add(entities.newTires(47.750, 195.250));
	add(entities.newTire(47.938, 196.208));
	add(entities.newCan(47.313, 194.375));
	add(entities.newTank(14.500, 194.958));

	placeInRow(19.5, 176.5, 4, 3, entities.pierAnchor, add);
	placeInRow(19.5, 179.5, 4, 3, entities.pierAnchor, add);
	placeInRow(13.5, 194.5, 6, 3, entities.pierAnchor, add);
	placeInRow(13.5, 197.5, 6, 3, entities.pierAnchor, add);
	add(entities.docksUnderwall3(30.000, 180.000));
	add(entities.docksUnderwall3(30.000, 198.000));
	add(entities.docksUnderwall1(20.000, 180.000));
	add(entities.docksUnderwall1(14.000, 198.000));
	add(entities.docksUnderwall3(35, 201));
	add(entities.docksUnderwall1(31, 201));
	placeInRow(21, 180, 9, 1, entities.docksUnderwall2, add);
	placeInRow(15, 198, 15, 1, entities.docksUnderwall2, add);
	placeInRow(32, 201, 3, 1, entities.docksUnderwall2, add);
	add(entities.buildingDockSign2(30.531, 176.500));
	add(entities.buildingDockCrate(20.719, 176.625));
	add(entities.buildingDockCrate(26.688, 197.500));
	placeInColumn(39, 159.5, 16, 1, entities.tileWaterStatic2, add);
	placeInColumn(19, 174.5, 6, 1, entities.tileWaterStatic2, add);
	placeInColumn(30, 181.5, 12, 1, entities.tileWaterStatic2, add);
	placeInColumn(13, 192.5, 6, 1, entities.tileWaterStatic2, add);
	placeInColumn(30, 199.5, 5, 1, entities.tileWaterStatic2, add);

	//train
	placeInRow(0, 270.5, 352, 1, entities.buildingTrainRail1, add);
	add(entities.buildingCafe(255.000, 221.000));
	add(entities.buildingCafe(265.500, 221.000));
	add(entities.buildingCafe(276.000, 221.000));
	add(entities.buildingTrainMain(249.844, 273.500));
	add(entities.buildingTrainFloor(250.719, 269.750));
	add(entities.buildingTrainRoof(251.250, 273.542));
	add(entities.buildingTrainWall1(250.688, 272.042));
	add(entities.buildingTrainWall2(250.688, 269.917));
	add(entities.buildingTrainStationFront(265.000, 264.000));
	add(entities.buildingTrainStationMain(265.000, 257.000));
	add(entities.buildingTrainStationAd(251.000, 260.000));
	add(entities.benchFront1(252.000, 262.000));
	add(entities.benchFront2(256.000, 262.000));
	add(entities.benchFront3(260.000, 262.000));
	add(entities.benchFront3(278.000, 262.000));
	add(entities.benchFront4(274.000, 262.000));
	add(entities.benchFront5(270.000, 262.000));
	add(entities.benchSeatH1(252.000, 262.000));
	add(entities.benchSeatH1(274.000, 262.000));
	add(entities.benchSeatH2(256.000, 262.000));
	add(entities.benchSeatH3(270.000, 262.000));
	add(entities.benchSeatH4(260.000, 262.000));
	add(entities.benchSeatH5(278.000, 262.000));

	//patrol
	add(entities.newPatrol(310.96875, 39));

	//farms
	farmhouse(336, 12, true, add);
	farmhouse(337, 81, true, add);
	farmhouse(351.25, 210, false, add);
	farmbarn(350, 37.5, add);
	farmbarn(336, 208.5, add);
	mill(342, 206, add);
	mill(352, 175.25, add);
	mill(349, 9, add);
	mill(346.5, 72, add);
	mill(351, 72, add);
	house4(344, 175.5, add);
	house7(334, 122.75, add);
	house3(341, 121.75, 1, false, true, true, add);

	addWoodenFence(331, 0, 27, false, false, true);
	addWoodenFence(331, 27, 5, true, false, false);
	addWoodenFence(340, 27, 12, true, false, false);
	addWoodenFence(331, 33, 5, true, false, false);
	addWoodenFence(340, 33, 12, true, false, false);
	addWoodenFence(331, 33, 23, false, true, false);
	addWoodenFence(334, 59, 18, true, false, false);
	addWoodenFence(334, 69, 18, true, false, false);
	addWoodenFence(331, 72, 38, false, false, true);
	addWoodenFence(331, 110, 15, true, false, false);
	addWoodenFence(351, 110, 1, true, false, false);
	addWoodenFence(331, 119, 15, true, false, false);
	addWoodenFence(351, 119, 1, true, false, false);
	addWoodenFence(331, 119, 46, false, true, true);
	addWoodenFence(331, 165, 16, true, false, false);
	addWoodenFence(351, 165, 1, true, false, false);
	addWoodenFence(331, 172, 4, true, false, false);
	addWoodenFence(340, 172, 12, true, false, false);
	addWoodenFence(331, 172, 61, false, true, false);
	addWoodenFence(331, 200, 24, true, true, false);
	addWoodenFence(335, 237, 6, true, false, false);
	addWoodenFence(345, 237, 7, true, false, false);
	add(entities.woodenFencePole1(332.000, 234.000));
	add(entities.woodenFencePole1(333.000, 235.000));
	add(entities.woodenFencePole1(334.000, 236.000));
	add(entities.woodenFencePole1(332.000, 71.000));
	add(entities.woodenFencePole1(333.000, 70.000));
	add(entities.woodenFencePole1(332.000, 57.000));
	add(entities.woodenFencePole1(333.000, 58.000));
	add(entities.woodenfencediagonal1(331.000, 57.000));
	add(entities.woodenfencediagonal1(332.000, 58.000));
	add(entities.woodenfencediagonal1(333.000, 59.000));
	add(entities.woodenfencediagonal2(333.000, 69.000));
	add(entities.woodenfencediagonal2(332.000, 70.000));
	add(entities.woodenfencediagonal2(331.000, 71.000));
	add(entities.woodenfencediagonal1(331.000, 234.000));
	add(entities.woodenfencediagonal1(332.000, 235.000));
	add(entities.woodenfencediagonal1(333.000, 236.000));
	add(entities.woodenfencediagonal1(334.000, 237.000));

	farmhouse(300, 100, true, add);
	farmhouse(300, 120, false, add);


	add(entities.cliffWallDiag2(51.000, 47.000));
	add(entities.cliffWallDiag2(52.000, 40.000));
	add(entities.cliffWallDiag2(53.000, 38.000));
	add(entities.cliffWallDiag2(55.000, 33.000));
	add(entities.cliffWallDiag2(56.000, 31.000));
	add(entities.cliffWallDiag2(57.000, 28.000));
	add(entities.cliffWall1(59.000, 27.000));
	add(entities.cliffWall1(60.000, 27.000));
	add(entities.cliffWall1(61.000, 27.000));
	add(entities.cliffWall1(62.000, 27.000));
	add(entities.cliffWall1(63.000, 27.000));
	add(entities.cliffWallDiag1(64.000, 27.000));
	add(entities.cliffWallDiag2(67.000, 27.000));
	add(entities.cliffWall2(65.000, 2832.417));
	add(entities.cliffWall2(6532.417, 28.000));
	add(entities.cliffWall2(65.000, 28.000));
	add(entities.cliffWall2(66.000, 28.000));
	add(entities.cliffWallDiag2(50.000, 48.000));
	add(entities.cliffWallDiag2(58.000, 27.000));
	add(entities.cliffWallDiag2(49.000, 50.000));
	add(entities.cliffWallDiag1(39.000, 50.000));
	add(entities.cliffWall2(38.000, 50.000));
	add(entities.cliffWall2(37.000, 50.000));
	add(entities.cliffWall2(36.000, 50.000));
	add(entities.cliffWall2(35.000, 50.000));
	add(entities.cliffWallDiag2(34.000, 50.000));
	add(entities.cliffWallDiag2(33.000, 53.000));
	add(entities.cliffWallDiag2(32.000, 56.000));
	add(entities.cliffWallDiag2(15.000, 52.000));
	add(entities.cliffWallDiag2(5.000, 51.000));
	add(entities.cliffWallDiag1(10.000, 51.000));
	add(entities.cliffWallDiag1(11.000, 52.000));
	add(entities.cliffWallDiag1(21.000, 52.000));
	add(entities.cliffWallDiag1(23.000, 56.000));
	add(entities.cliffWall2(6.000, 51.000));
	add(entities.cliffWall2(7.000, 51.000));
	add(entities.cliffWall2(9.000, 51.000));
	add(entities.cliffWall2(8.000, 51.000));
	add(entities.cliffWall2(3.000, 52.000));
	add(entities.cliffWall2(4.000, 52.000));
	add(entities.cliffWall2(12, 53.000));
	add(entities.cliffWall2(13, 53.000));
	add(entities.cliffWall2(14, 53.000));
	add(entities.cliffWall2(16.000, 52.000));
	add(entities.cliffWall2(17.000, 52.000));
	add(entities.cliffWall2(18.000, 52.000));
	add(entities.cliffWall2(19.000, 52.000));
	add(entities.cliffWall2(20.000, 52.000));
	add(entities.cliffWall2(26.000, 57.000));
	add(entities.cliffWall2(27.000, 57.000));
	add(entities.cliffWall2(28.000, 57.000));
	add(entities.cliffWall2(29.000, 57.000));
	add(entities.cliffWall2(30.000, 57.000));
	add(entities.cliffWall2(31.000, 57.000));
	add(entities.cliffWall2(24.000, 57.000));
	add(entities.cliffWall2(25.000, 57.000));


	map.spawns.set('1', rect(30, 30, 2, 2));
	map.spawns.set('2', rect(310, 50, 2, 2));
	map.spawns.set('3', rect(50, 180, 2, 2));
	map.spawns.set('4', rect(265, 235, 2, 2));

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
