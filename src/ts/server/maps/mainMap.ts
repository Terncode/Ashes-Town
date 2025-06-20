import * as fs from 'fs';
import { pathTo } from '../paths';
import { World, goToMap } from '../world';
import {
	createServerMap, deserializeMap, snapshotTiles, setTile, lockTile, lockTiles
} from '../serverMap';
import {
	TileType, MessageType, ServerFlags, MapFlags, PathColliderNode, Point, EntityState
} from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import {
	addSpawnPointIndicators, pickEntity, pickCap, pickCapPurse, pickCapMedkit, createRadroach,
	removeSeasonalObjects, cycleEntity, createAnimatedSkeleton, createLandmine,
	convertToKillable, createAddToMap, createKuler, createBoomgate, suggestRandomPlacement,
	createSummonArea, effectEntity, pickGiftToy, pickGiftWeapon, pickGiftRandom,
} from './utils/mapUtils';
import {
	createWoodenFenceMaker, createBarberedFence, createParkFenceMaker, createStoneWallFenceMaker,
	createSignWithText, createCoolDownGive, boopLight,
	give
} from '../controllerUtils';
import { ServerEntity, IClient, ServerMap, MapUsage } from '../serverInterfaces';
import { /* GhostAnimation,*/ DogDarkAnimation, CatAnimation,
	ParticleRadiationAnimation, RavenAnimation } from '../../common/entities';
import { holdItem,  teleportTo, unholdItem } from '../playerUtils';
import {  array, hasFlag, point, random, sample } from '../../common/utils';
import { sayToAll } from '../chat';
import { /*tileHeight,*/ SECOND, MINUTE, PATH_FINDER_NODES_STEP } from '../../common/constants';
import { setEntityName, setEntityAnimation } from '../entityUtils';
//import { toWorldX } from '../../common/positionUtils';
import { deserializeTilesFromString } from '../../common/compress';
import * as ctrl from '../controllers';
import { FlyingCritterController } from '../controllers';
import { isNight } from '../../common/timeUtils';
import {
	placeInRow, partyhouse, patrolStation, dock, tower, grave, bridgeWood, antennae, caveElevator,
	pierBridge, house2, house3, house4, house5, house7, barracks, tentLong, mill, farmbarn,
	farmhouse, placeInColumn, placeInRowRandom, placeInColumnRandom, electrostation, tentTriangle,
	tentSquare,	cargoVOpen, cargoV, cargoH, trainbridge, xmasTree, xmasTreeStable,
	bridgeWoodSmaller, buildingColtscouts
} from '../mapBuildings';
import { spawnGhoul, spawnDeathGrip, getClientsInDistance } from '../serverUtils';
import { dogDialogueFull, createRandomDialogue, } from '../dialogues';

import {
	invWhiskey, invVodka, invMRE, invBanana, invApple, invPear, invMango, invMuffin, invLime,
	invCarrot, invLemon, invPizzaSpoiled, invMedicineCarex, invChicken2, invPumpkinSlice,
	invPan2, invEvergrain, invWpnMeleeUniqueKrivbekhavi, invRose
} from '../../common/inventory';
import * as weapons from '../../common/weapons';
import { createNPCNeutral } from '../npc/NPCNeutral';
import { createNPCNitroExpress } from '../npc/NPCNitroExpress';
import { createNPCCopperCaps } from '../npc/NPCCopperCaps';
import {
	AutoChaserBehavior, AutoSpawnable, DeadlyChaseNPCAutoSpawnable
} from '../npc/npcUtils/deadlyChaseNPCAutoSpawnable';
import { GiantAI, GiantProperties } from '../npc/npcUtils/giantAI';
import { ChaserBehavior, DeadlyChaseNPCCore, Spawnable } from '../npc/npcUtils/deadlyChaseNPCCore';
import * as inv from '../../common/inventory';
import { createRewardWithGifts } from '../npc/npcUtils/giftReward';
import { setFacingRight, setOverrideZ } from '../../common/entities/entityUtils';
import { generateRegionCollider, getRegionGlobal, overrideFinderNode } from '../../common/region';
import { Season, Holiday, MapType } from '../../common/interfaces/commonInterfaces';
import { getTile } from '../../common/tileUtils';
import { isEntityColliding } from '../../common/collision';
import { getWalkableState } from '../../common/walkable';
import { PONY_HEIGHT } from '../../client/ponyUtils';
import { foliageIgnore } from '../../common/entities/entityConstants';
import { isEntityInBoundsPoint } from '../../common/bounds';
import { AudioSprite } from '../../generated/audioFiles';
import { mainMinimapMap } from './utils/minimap';

const mainMapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'main1.json'), 'utf8'));
const mainMapTiles = deserializeTilesFromString(mainMapData.tiles);


const foliages = [
	array(40, entities.foliagesSmallArr0),
	array(10, entities.foliagesMedArr0),
	array(5, entities.foliagesLargeArr0),
	array(1, entities.foliagesSmallArr1)
].flat().flat();

interface AIRefs {
	giantAi?: GiantAI;
}

/*function createCookieTable(x: number, y: number) {
	return entities.cookieTable(x, y + 0.5) as ServerEntity;
}*/
const newX = 68;
const newY = 15;
const treesOn = true;

const roadLanesV = [entities.roadLaneV1, entities.roadLaneV2, entities.roadLaneV3, entities.roadLaneV4];
const roadLanesH = [entities.roadLaneH1, entities.roadLaneH2, entities.roadLaneH3, entities.roadLaneH4];

const copperCapsPos = point(174.8125, 14.75);

function addSeasonalObjects(world: World, map: ServerMap, season: Season, holiday: Holiday, aiRefs: AIRefs) {
	const isWinter = season === Season.Winter;
	const isAutumn = season === Season.Autumn;
	const isSpring = season === Season.Spring;
	//const isSummer = season === Season.Summer;
	const isHalloween = holiday === Holiday.Halloween;
	const isChristmas = holiday === Holiday.Christmas;
	const isNewYears = holiday === Holiday.NewYears;

	const { addScreen, addWorld: add } = createAddToMap(world, map, e => {
		e.serverFlags! |= ServerFlags.Seasonal;
	});

	/*function add(entities: ServerEntity[]) {
		return entities.map(add);
	}*/

	if (!MAPDEV) {
		if (!isWinter) {
			suggestRandomPlacement(map, [0 /* min */, 1 /* max */], (x, y) => {
				const tile = getTile(map, x, y);
				if (tile === TileType.Grass || tile === TileType.Grass2) {
					const sampleEntity = sample(foliages)(x,y);
					const region = getRegionGlobal(map, x, y);
					if (region.colliderDirty) {
						generateRegionCollider(region, map);
					}
					const p = point(x, y);
					if (!isEntityColliding(x, y, map, true) && !isEntityColliding(x, y, map, false) && !getWalkableState(x, y, map, PONY_HEIGHT)) {
						if (!region.entities.some(e => foliageIgnore.has(e.type) && isEntityInBoundsPoint(e, p, 2))) {
							add(sampleEntity);
						}
					}
				}
			});
		}
	}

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


	addRaven(244, 29.917, 'Dodo', true);
	if (isChristmas || isNewYears) {
		addRavenSaloonXmas(110.0625, 86, 'Chirp');
	} else {
		addRaven(110.0625, 86, 'Chirp');
	}

	function addSnowpony(x: number, y: number, type: number) {
		const snowpony = entities.snowponies[type - 1];
		const entity = add(snowpony(x, y));
		lockTile(map, entity.x - 0.5, entity.y);
		lockTile(map, entity.x + 0.5, entity.y);
	}

	function addSnowPile(entity: ServerEntity) {
		addScreen(entity);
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
		const entity = add(isChristmas || isNewYears ? entities.dogDarkXmas(x, y) : entities.dogDark(x, y));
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
		const sounds = [
			AudioSprite.EntitiesDogBark01,
			AudioSprite.EntitiesDogBark02
		];

		entity.serverUpdate = delta => {
			headDelay -= delta;

			const said = dialogue.update(delta);
			if (said) {
				setEntityAnimation(entity, DogDarkAnimation.dog2Idle);
				const dist = 10;
				const sound = sample(sounds)!;
				getClientsInDistance(map, x, y, dist, client => {
					client.playSound.pos(sound, x, y, dist);
				});
			}

			if (headDelay < 0) {
				setEntityAnimation(entity, DogDarkAnimation.dog2Head);
				headDelay = random(12, 20, true);
			}
		};
	};

	//################################################## Giant code start
	const restrictedAreaCave = rect(5, 52, 25, 28);
	const restrictedAreaCopper = rect(158, 5, 30, 20);
	const restrictedAreaNitro = rect(88, 8, 40, 40);
	const restrictedAreaSpawn = rect(145, 41, 28, 26);
	/*if (DEVELOPMENT) {
		 [
		 	restrictedAreaCave,
		 	restrictedAreaCopper,
		 	restrictedAreaNitro,
			restrictedAreaSpawn,
		 ].forEach(area => {
		 	[
		 		world.addEntity(entities.devPoleGreen(area.x, area.y), map),
		 		world.addEntity(entities.devPoleGreen(area.x + area.w, area.y), map),
		 		world.addEntity(entities.devPoleGreen(area.x, area.y + area.h), map),
		 		world.addEntity(entities.devPoleGreen(area.x + area.w, area.y + area.h), map),
		 	].forEach(e => setEntityName(e, 'Restricted area'));
		 });
	}
	*/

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
			{ inv: inv.invGift, chance: 15 },
			{ inv: inv.invGiftWeapons, chance: 25 },
			{ inv: inv.invGiftRandomItem, chance: 50 },
			{ inv: inv.invMedicineCarex, chance: 9 },
			{ inv: inv.invWpnMeleeUniqueXmasTree, chance: 1 },
		],
	};

	const behaviorAdditionalEnemies: ChaserBehavior = {
		onDespawnEntity: entities.npcDespawn,
		onKillEntity: 	entities.npcDeathSnow,
		onSpawnEntity: 	entities.npcSpawn,
		overrideHealth: 500,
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
			{ inv: inv.invGift, chance: 60 },
			{ inv: inv.invGiftWeapons, chance: 25 },
			{ inv: inv.invGiftRandomItem, chance: 10 },
			{ inv: inv.invWpnMeleeUniqueXmasTree, chance: 5 }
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
	const restrictedAreas = [restrictedAreaCave, restrictedAreaNitro, restrictedAreaCopper, restrictedAreaSpawn];

	const giantProps: GiantProperties = {
		propsAI: {
			behavior,
			spawnable: {
				spawnables: [{
					name: 'Ghoulinch',
					info: 'JClUq0//aBgA/2hKAP+WXlX/2qUg/yErIf8zFhb/Z4s4/4CVN/8icR7/eY4v/3SlQv+NlEH//vXT/7cnJ///+N7/iwMD/yqOBP9+WjP/WTc3/1lJM/8NRBn/I3Q///+3Bf97Ih7/+vLe/xJZIv/Uz73/e2NA/4OSMv+Cnjf/cpw6/3uBMv93ZEL/gIo////02/8ZfgX/////AFgAAHlXAAB8ZgAAdOgKyg1MBROgQAgxAABRh8oAE/BAIQDABQJIBswAVGgGhAMCFAswFBAA2CAAKHDAHHnnoEUMiKUGGgJqKpmmoUALRoGC7DLUYhg2wwxBiK5AEgCHXn4BBgEQAAhEMFCKMFBBJJKAQABQIWLjjkEAAYIAAwEYCaeiakA=',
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
								},
								{
									message: 'So what\'s it\'s gonna be? Huh? Huh???',
									type: MessageType.NPC,
								},
								{
									message: '...and that\'s the tale of the Christmas Cretin',
									type: MessageType.NPC,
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
				x: 185.5 + 20,
				y: 140.5 + 20,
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
				x: 185.5 - 20,
				y: 140.5 - 20,
			},
		],

		rewardOnDamage: createRewardWithGifts(333, world, map),
		// sign
		cooldownActivated: entities.npcGrinchSpawn2,
		cooldownSign: entities.npcGrinchSpawn1,

		bigCooldown: 6000, // in seconds
		smallCooldown: 3600,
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

	if (isSpring) {
		add(entities.daisy(1.75,257));
		add(entities.daisy(102.34375,89.5));
		add(entities.daisy(103.5,94.79166666666667));
		add(entities.daisy(103.53125,90));
		add(entities.daisy(112.09375,84.125));
		add(entities.daisy(124.5625,88.20833333333333));
		add(entities.daisy(128.46875,11.625));
		add(entities.daisy(131.1875,136.91666666666666));
		add(entities.daisy(15.0625,11.666666666666666));
		add(entities.daisy(15.5,14.083333333333334));
		add(entities.daisy(16.65625,61.333333333333336));
		add(entities.daisy(178.34375,19.125));
		add(entities.daisy(182.0625,204.95833333333334));
		add(entities.daisy(182.875,121.66666666666667));
		add(entities.daisy(19.0625,27.583333333333332));
		add(entities.daisy(197.9375,231.625));
		add(entities.daisy(21.1875,60.416666666666664));
		add(entities.daisy(21.3125,3.4166666666666665));
		add(entities.daisy(254.9375,153.25));
		add(entities.daisy(263.625,111.75));
		add(entities.daisy(265.09375,126.66666666666667));
		add(entities.daisy(32.96875,20.125));
		add(entities.daisy(38.71875,25.375));
		add(entities.daisy(48.0625,55.791666666666664));
		add(entities.daisy(50.75,143.45833333333334));
		add(entities.daisy(62.96875,87.5));
		add(entities.daisy(70,35.916666666666664));
		add(entities.daisy(93.59375,22.708333333333332));
		add(entities.daisy(94.03125,94.58333333333333));
		add(entities.daisy(97.96875,55.666666666666664));
		add(entities.daisy(99.3125,90.25));
		add(entities.flaregun(67.09375,277.4583333333333));
		add(entities.flower1A(101.28125,92.75));
		add(entities.flower1A(101.90625,92.625));
		add(entities.flower1A(102.40625,96));
		add(entities.flower1A(104.53125,94.95833333333333));
		add(entities.flower1A(109.5,84.5));
		add(entities.flower1A(114.53125,78.41666666666667));
		add(entities.flower1A(115.78125,91.79166666666667));
		add(entities.flower1A(115.96875,91.41666666666667));
		add(entities.flower1A(119.125,108.58333333333333));
		add(entities.flower1A(120.84375,84.5));
		add(entities.flower1A(124.25,88));
		add(entities.flower1A(13.75,61.25));
		add(entities.flower1A(14.15625,14.583333333333334));
		add(entities.flower1A(143,142.875));
		add(entities.flower1A(149.9375,48.041666666666664));
		add(entities.flower1A(15.03125,69.33333333333333));
		add(entities.flower1A(152.65625,45.75));
		add(entities.flower1A(159.40625,47.5));
		add(entities.flower1A(164.03125,49.791666666666664));
		add(entities.flower1A(164.25,232.25));
		add(entities.flower1A(173.125,126.5));
		add(entities.flower1A(175.0625,121.79166666666667));
		add(entities.flower1A(177.96875,125.5));
		add(entities.flower1A(178.0625,19.166666666666668));
		add(entities.flower1A(179.125,105.29166666666667));
		add(entities.flower1A(187.1875,205.375));
		add(entities.flower1A(197.625,232.08333333333334));
		add(entities.flower1A(20.4375,60.458333333333336));
		add(entities.flower1A(21.875,15.5));
		add(entities.flower1A(211.84375,226.54166666666666));
		add(entities.flower1A(226.3125,126.5));
		add(entities.flower1A(239.28125,232.16666666666666));
		add(entities.flower1A(24.1875,20.25));
		add(entities.flower1A(24.4375,248.29166666666666));
		add(entities.flower1A(244.71875,128.16666666666666));
		add(entities.flower1A(25.625,9.208333333333334));
		add(entities.flower1A(250.3125,178.95833333333334));
		add(entities.flower1A(257.46875,131.66666666666666));
		add(entities.flower1A(258.5625,119.33333333333333));
		add(entities.flower1A(259.4375,117.33333333333333));
		add(entities.flower1A(259.6875,229.75));
		add(entities.flower1A(260.21875,108.875));
		add(entities.flower1A(261.65625,129.58333333333334));
		add(entities.flower1A(261.71875,31.166666666666668));
		add(entities.flower1A(264.28125,127.54166666666667));
		add(entities.flower1A(27.5,52.875));
		add(entities.flower1A(35.96875,53.958333333333336));
		add(entities.flower1A(38.21875,27.083333333333332));
		add(entities.flower1A(39.09375,36));
		add(entities.flower1A(39.96875,59.625));
		add(entities.flower1A(40.46875,59.291666666666664));
		add(entities.flower1A(44.90625,26.458333333333332));
		add(entities.flower1A(47.375,49.5));
		add(entities.flower1A(47.4375,66));
		add(entities.flower1A(51,143.20833333333334));
		add(entities.flower1A(63.71875,87.875));
		add(entities.flower1A(70.71875,35.5));
		add(entities.flower1A(72.28125,84));
		add(entities.flower1A(74.84375,88.875));
		add(entities.flower1A(79.53125,89.54166666666667));
		add(entities.flower1A(8.3125,24.166666666666668));
		add(entities.flower1A(8.5625,16.916666666666668));
		add(entities.flower1A(82.5625,83.04166666666667));
		add(entities.flower1A(82.78125,3.375));
		add(entities.flower1A(90.03125,85));
		add(entities.flower1A(95.28125,92.25));
		add(entities.flower1A(97.84375,85.08333333333333));
		add(entities.flower1A(98.8125,98.70833333333333));
		add(entities.flower1A(99.03125,8.875));
		add(entities.flower1A(99.625,148.875));
		add(entities.flower1A(99.71875,89.5));
		add(entities.flower1B(102.0625,90.75));
		add(entities.flower1B(102.78125,97.20833333333333));
		add(entities.flower1B(104,91.16666666666667));
		add(entities.flower1B(105.375,99));
		add(entities.flower1B(107.0625,104.58333333333333));
		add(entities.flower1B(109.4375,95.58333333333333));
		add(entities.flower1B(109.6875,95.75));
		add(entities.flower1B(109.9375,95.66666666666667));
		add(entities.flower1B(114.1875,91.83333333333333));
		add(entities.flower1B(118.25,109.58333333333333));
		add(entities.flower1B(120.53125,83.91666666666667));
		add(entities.flower1B(122.71875,106.625));
		add(entities.flower1B(133.65625,78.625));
		add(entities.flower1B(137.40625,85.45833333333333));
		add(entities.flower1B(14.46875,69.54166666666667));
		add(entities.flower1B(14.71875,11.333333333333334));
		add(entities.flower1B(159.65625,47.333333333333336));
		add(entities.flower1B(163.84375,49.958333333333336));
		add(entities.flower1B(17.875,58.958333333333336));
		add(entities.flower1B(172.28125,104.625));
		add(entities.flower1B(172.71875,126.54166666666667));
		add(entities.flower1B(174.53125,121.5));
		add(entities.flower1B(183.59375,122.95833333333333));
		add(entities.flower1B(184.3125,103.91666666666667));
		add(entities.flower1B(184.34375,206.41666666666666));
		add(entities.flower1B(187.46875,204.79166666666666));
		add(entities.flower1B(190.59375,222.875));
		add(entities.flower1B(226.5625,126.83333333333333));
		add(entities.flower1B(24.65625,248.75));
		add(entities.flower1B(25.1875,20.583333333333332));
		add(entities.flower1B(25.78125,21.25));
		add(entities.flower1B(250.09375,231.54166666666666));
		add(entities.flower1B(257.03125,118.58333333333333));
		add(entities.flower1B(257.46875,119.33333333333333));
		add(entities.flower1B(26.15625,9.541666666666666));
		add(entities.flower1B(261.5,31.541666666666668));
		add(entities.flower1B(262.3125,32.541666666666664));
		add(entities.flower1B(265.5,126.125));
		add(entities.flower1B(276.03125,16));
		add(entities.flower1B(30.59375,53));
		add(entities.flower1B(37.28125,52.75));
		add(entities.flower1B(38.125,42.875));
		add(entities.flower1B(38.4375,31.583333333333332));
		add(entities.flower1B(39.21875,65.54166666666667));
		add(entities.flower1B(45.6875,86.33333333333333));
		add(entities.flower1B(45.96875,62.125));
		add(entities.flower1B(48.21875,62.25));
		add(entities.flower1B(64.5625,81.29166666666667));
		add(entities.flower1B(68.71875,86.54166666666667));
		add(entities.flower1B(7.3125,23.625));
		add(entities.flower1B(70.5625,35.791666666666664));
		add(entities.flower1B(72,71.20833333333333));
		add(entities.flower1B(76.3125,87.375));
		add(entities.flower1B(78.71875,83.20833333333333));
		add(entities.flower1B(96.03125,94.625));
		add(entities.flower1B(97.3125,55.833333333333336));
		add(entities.flower1C(1.46875,256.9583333333333));
		add(entities.flower1C(101.3125,93.625));
		add(entities.flower1C(101.4375,91.25));
		add(entities.flower1C(102.4375,96.95833333333333));
		add(entities.flower1C(102.5625,96.45833333333333));
		add(entities.flower1C(103.90625,94.45833333333333));
		add(entities.flower1C(104.625,90.91666666666667));
		add(entities.flower1C(105.65625,97.79166666666667));
		add(entities.flower1C(106.4375,103.91666666666667));
		add(entities.flower1C(109.09375,85.08333333333333));
		add(entities.flower1C(114,92.375));
		add(entities.flower1C(118.40625,107.33333333333333));
		add(entities.flower1C(121.28125,83.95833333333333));
		add(entities.flower1C(129,11.708333333333334));
		add(entities.flower1C(134.53125,79.33333333333333));
		add(entities.flower1C(141.46875,85));
		add(entities.flower1C(142.84375,142.79166666666666));
		add(entities.flower1C(151.78125,49.708333333333336));
		add(entities.flower1C(152.21875,46.208333333333336));
		add(entities.flower1C(158.125,220.75));
		add(entities.flower1C(16.28125,18.375));
		add(entities.flower1C(168.53125,33.25));
		add(entities.flower1C(170.15625,106.04166666666667));
		add(entities.flower1C(176.90625,106.95833333333333));
		add(entities.flower1C(177.21875,125));
		add(entities.flower1C(177.625,19.083333333333332));
		add(entities.flower1C(18.3125,68.83333333333333));
		add(entities.flower1C(18.46875,59.208333333333336));
		add(entities.flower1C(183.53125,206.29166666666666));
		add(entities.flower1C(208.6875,232.04166666666666));
		add(entities.flower1C(22.5625,13.958333333333334));
		add(entities.flower1C(226.9375,230.25));
		add(entities.flower1C(24.65625,249.33333333333334));
		add(entities.flower1C(245.3125,127.70833333333333));
		add(entities.flower1C(250.1875,153.25));
		add(entities.flower1C(250.71875,179));
		add(entities.flower1C(254.40625,153.125));
		add(entities.flower1C(258.09375,131.25));
		add(entities.flower1C(259.28125,115.45833333333333));
		add(entities.flower1C(259.46875,229.375));
		add(entities.flower1C(259.625,128.45833333333334));
		add(entities.flower1C(261.3125,129.70833333333334));
		add(entities.flower1C(261.34375,109.41666666666667));
		add(entities.flower1C(263.625,128.20833333333334));
		add(entities.flower1C(38.53125,43.208333333333336));
		add(entities.flower1C(38.65625,26.458333333333332));
		add(entities.flower1C(39.4375,55.625));
		add(entities.flower1C(39.65625,36.208333333333336));
		add(entities.flower1C(45.15625,26.083333333333332));
		add(entities.flower1C(48.90625,56.166666666666664));
		add(entities.flower1C(50.4375,143.25));
		add(entities.flower1C(69.1875,77.66666666666667));
		add(entities.flower1C(76.78125,87.625));
		add(entities.flower1C(8.59375,6.583333333333333));
		add(entities.flower1C(80.875,81.66666666666667));
		add(entities.flower1C(83.1875,3.4166666666666665));
		add(entities.flower1C(85.78125,90.58333333333333));
		add(entities.flower1C(88.53125,74.54166666666667));
		add(entities.flower1C(89.40625,80.70833333333333));
		add(entities.flower1C(92.84375,164.45833333333334));
		add(entities.flower1C(97.78125,55.958333333333336));
		add(entities.flower1C(99.1875,149.04166666666666));
		add(entities.flower1C(99.46875,8.916666666666666));
		add(entities.flower1C(99.625,92.29166666666667));
		add(entities.flower2A(101.625,93.125));
		add(entities.flower2A(103.46875,98.25));
		add(entities.flower2A(104.25,90.875));
		add(entities.flower2A(104.28125,94.5));
		add(entities.flower2A(105.59375,104.95833333333333));
		add(entities.flower2A(105.6875,99.04166666666667));
		add(entities.flower2A(109.5625,85.125));
		add(entities.flower2A(112.21875,93.125));
		add(entities.flower2A(113.03125,84.41666666666667));
		add(entities.flower2A(118.375,108.375));
		add(entities.flower2A(122.53125,87.125));
		add(entities.flower2A(138.40625,86));
		add(entities.flower2A(149.6875,15.666666666666666));
		add(entities.flower2A(151.75,47.625));
		add(entities.flower2A(155.9375,47.541666666666664));
		add(entities.flower2A(17.25,17.083333333333332));
		add(entities.flower2A(172.25,34.25));
		add(entities.flower2A(172.46875,125.95833333333333));
		add(entities.flower2A(176.90625,125.625));
		add(entities.flower2A(177.46875,107.20833333333333));
		add(entities.flower2A(182.375,204.95833333333334));
		add(entities.flower2A(182.8125,229.75));
		add(entities.flower2A(183.75,102.5));
		add(entities.flower2A(184.03125,206.375));
		add(entities.flower2A(187.28125,205));
		add(entities.flower2A(24.34375,249));
		add(entities.flower2A(25.625,18.583333333333332));
		add(entities.flower2A(250.625,153.125));
		add(entities.flower2A(254.25,232.5));
		add(entities.flower2A(256.1875,115.625));
		add(entities.flower2A(258.25,130.66666666666666));
		add(entities.flower2A(258.25,130.66666666666666));
		add(entities.flower2A(258.34375,125.875));
		add(entities.flower2A(262.34375,112.33333333333333));
		add(entities.flower2A(264.75,115.58333333333333));
		add(entities.flower2A(27.875,53.416666666666664));
		add(entities.flower2A(280.4375,17.958333333333332));
		add(entities.flower2A(30.4375,21.75));
		add(entities.flower2A(38.375,28.375));
		add(entities.flower2A(39.09375,56.208333333333336));
		add(entities.flower2A(47.71875,65.875));
		add(entities.flower2A(49.6875,227.54166666666666));
		add(entities.flower2A(76,20.291666666666668));
		add(entities.flower2A(77.8125,56.666666666666664));
		add(entities.flower2A(79.46875,83.70833333333333));
		add(entities.flower2A(82.15625,70.16666666666667));
		add(entities.flower2A(85.59375,89.20833333333333));
		add(entities.flower2A(90.0625,81.20833333333333));
		add(entities.flower2A(95.03125,93.58333333333333));
		add(entities.flower2A(99.15625,99.08333333333333));
		add(entities.flower2B(101.6875,91.04166666666667));
		add(entities.flower2B(103,103.375));
		add(entities.flower2B(105.21875,99.58333333333333));
		add(entities.flower2B(115.03125,78.75));
		add(entities.flower2B(115.375,91.5));
		add(entities.flower2B(128.3125,88.66666666666667));
		add(entities.flower2B(130.9375,136.83333333333334));
		add(entities.flower2B(133.53125,80.45833333333333));
		add(entities.flower2B(14.75,69.75));
		add(entities.flower2B(148.25,217.58333333333334));
		add(entities.flower2B(150.46875,46.791666666666664));
		add(entities.flower2B(151.46875,283.2083333333333));
		add(entities.flower2B(161.625,18.291666666666668));
		add(entities.flower2B(172.65625,104.625));
		add(entities.flower2B(178.03125,105));
		add(entities.flower2B(178.3125,126.33333333333333));
		add(entities.flower2B(185.125,104.375));
		add(entities.flower2B(21.8125,66.79166666666667));
		add(entities.flower2B(227.78125,230.79166666666666));
		add(entities.flower2B(256.46875,114.125));
		add(entities.flower2B(258.5,127.375));
		add(entities.flower2B(258.625,131.29166666666666));
		add(entities.flower2B(258.71875,125.45833333333333));
		add(entities.flower2B(262.625,110.79166666666667));
		add(entities.flower2B(280.0625,18.041666666666668));
		add(entities.flower2B(29.90625,53.208333333333336));
		add(entities.flower2B(34.15625,20.916666666666668));
		add(entities.flower2B(45.59375,27.625));
		add(entities.flower2B(69.03125,87.375));
		add(entities.flower2B(70.4375,82.5));
		add(entities.flower2B(75.125,89.29166666666667));
		add(entities.flower2B(77.9375,22.666666666666668));
		add(entities.flower2B(79.4375,56.625));
		add(entities.flower2B(85.1875,89.70833333333333));
		add(entities.flower2B(9.03125,17.166666666666668));
		add(entities.flower2B(99.5,92.04166666666667));
		add(entities.flower2C(103.28125,92.20833333333333));
		add(entities.flower2C(105.3125,95.58333333333333));
		add(entities.flower2C(110.03125,92.75));
		add(entities.flower2C(113.40625,109.29166666666667));
		add(entities.flower2C(114.03125,86.375));
		add(entities.flower2C(123.65625,81.20833333333333));
		add(entities.flower2C(13,7.083333333333333));
		add(entities.flower2C(13.75,14.916666666666666));
		add(entities.flower2C(150,15.583333333333334));
		add(entities.flower2C(150.78125,49.041666666666664));
		add(entities.flower2C(151.1875,283.3333333333333));
		add(entities.flower2C(165.34375,48.75));
		add(entities.flower2C(168.84375,33.25));
		add(entities.flower2C(175.46875,104.45833333333333));
		add(entities.flower2C(177.625,126.20833333333333));
		add(entities.flower2C(18.78125,69.08333333333333));
		add(entities.flower2C(181.59375,204.91666666666666));
		add(entities.flower2C(183.15625,230.45833333333334));
		add(entities.flower2C(22.78125,15.291666666666666));
		add(entities.flower2C(225.84375,126.45833333333333));
		add(entities.flower2C(228.15625,230.375));
		add(entities.flower2C(243.59375,128.70833333333334));
		add(entities.flower2C(25.46875,20.875));
		add(entities.flower2C(254.5625,232.04166666666666));
		add(entities.flower2C(255.75,114.5));
		add(entities.flower2C(257.25,131.375));
		add(entities.flower2C(258.65625,130.41666666666666));
		add(entities.flower2C(261.5,111.25));
		add(entities.flower2C(262.71875,113.45833333333333));
		add(entities.flower2C(264.34375,114.95833333333333));
		add(entities.flower2C(37.6875,53.083333333333336));
		add(entities.flower2C(47,49.833333333333336));
		add(entities.flower2C(54.46875,230.875));
		add(entities.flower2C(75.46875,22.625));
		add(entities.flower2C(80.59375,56.5));
		add(entities.flower2C(97.40625,85.04166666666667));
		add(entities.flower2C(99.46875,89.66666666666667));
		add(entities.flowerBud2(103.59375,96.29166666666667));
		add(entities.flowerBud2(103.71875,98.41666666666667));
		add(entities.flowerBud2(104.03125,94.625));
		add(entities.flowerBud2(104.46875,97.875));
		add(entities.flowerBud2(104.75,96.66666666666667));
		add(entities.flowerBud2(105.34375,105.20833333333333));
		add(entities.flowerBud2(105.65625,97.75));
		add(entities.flowerBud2(108.59375,94.29166666666667));
		add(entities.flowerBud2(109.1875,93.58333333333333));
		add(entities.flowerBud2(11.78125,7.541666666666667));
		add(entities.flowerBud2(114.21875,108.45833333333333));
		add(entities.flowerBud2(117.8125,108.45833333333333));
		add(entities.flowerBud2(123.15625,107.04166666666667));
		add(entities.flowerBud2(128.75,11.583333333333334));
		add(entities.flowerBud2(13,130.5));
		add(entities.flowerBud2(13.40625,130.54166666666666));
		add(entities.flowerBud2(13.875,58.166666666666664));
		add(entities.flowerBud2(142.09375,79.25));
		add(entities.flowerBud2(144.1875,84.45833333333333));
		add(entities.flowerBud2(148.3125,216.41666666666666));
		add(entities.flowerBud2(149.96875,15.625));
		add(entities.flowerBud2(159,232.41666666666666));
		add(entities.flowerBud2(161.34375,18.083333333333332));
		add(entities.flowerBud2(166.3125,2.75));
		add(entities.flowerBud2(170.40625,2.9166666666666665));
		add(entities.flowerBud2(171.84375,34));
		add(entities.flowerBud2(175.0625,121.75));
		add(entities.flowerBud2(176.15625,104.45833333333333));
		add(entities.flowerBud2(177.46875,125));
		add(entities.flowerBud2(177.84375,19.083333333333332));
		add(entities.flowerBud2(178.40625,105.375));
		add(entities.flowerBud2(182.0625,204.83333333333334));
		add(entities.flowerBud2(182.78125,204.75));
		add(entities.flowerBud2(183.84375,229.83333333333334));
		add(entities.flowerBud2(184.3125,104.29166666666667));
		add(entities.flowerBud2(184.375,102.625));
		add(entities.flowerBud2(19.90625,16.958333333333332));
		add(entities.flowerBud2(193.09375,230.58333333333334));
		add(entities.flowerBud2(22.15625,61.25));
		add(entities.flowerBud2(226.28125,126.45833333333333));
		add(entities.flowerBud2(226.5625,127));
		add(entities.flowerBud2(228.3125,230.58333333333334));
		add(entities.flowerBud2(23.5,14.125));
		add(entities.flowerBud2(23.84375,248.04166666666666));
		add(entities.flowerBud2(233.84375,231.08333333333334));
		add(entities.flowerBud2(235.09375,231.75));
		add(entities.flowerBud2(24.3125,8.833333333333334));
		add(entities.flowerBud2(246.21875,127.45833333333333));
		add(entities.flowerBud2(249.6875,29.375));
		add(entities.flowerBud2(25.03125,9.375));
		add(entities.flowerBud2(250.28125,178.83333333333334));
		add(entities.flowerBud2(254.75,232.20833333333334));
		add(entities.flowerBud2(255.90625,155.33333333333334));
		add(entities.flowerBud2(258.5,119.29166666666667));
		add(entities.flowerBud2(26,22.458333333333332));
		add(entities.flowerBud2(26.5625,23.166666666666668));
		add(entities.flowerBud2(260.46875,128.70833333333334));
		add(entities.flowerBud2(260.53125,129.08333333333334));
		add(entities.flowerBud2(260.96875,129.29166666666666));
		add(entities.flowerBud2(262.21875,110.29166666666667));
		add(entities.flowerBud2(263.84375,114.41666666666667));
		add(entities.flowerBud2(280.34375,18.208333333333332));
		add(entities.flowerBud2(31.9375,22.833333333333332));
		add(entities.flowerBud2(39.46875,59.916666666666664));
		add(entities.flowerBud2(44.96875,49.25));
		add(entities.flowerBud2(45.78125,87));
		add(entities.flowerBud2(46.4375,61.791666666666664));
		add(entities.flowerBud2(51.65625,62.625));
		add(entities.flowerBud2(63.875,86.83333333333333));
		add(entities.flowerBud2(66.375,80.625));
		add(entities.flowerBud2(69.40625,89.33333333333333));
		add(entities.flowerBud2(70.25,35.708333333333336));
		add(entities.flowerBud2(74.5,86.33333333333333));
		add(entities.flowerBud2(77.5625,89.58333333333333));
		add(entities.flowerBud2(81.1875,56.583333333333336));
		add(entities.flowerBud2(81.6875,81.5));
		add(entities.flowerBud2(86.1875,90.45833333333333));
		add(entities.flowerBud2(87.78125,74.375));
		add(entities.flowerBud2(92.84375,164.33333333333334));
		add(entities.flowerBud2(93.59375,85.04166666666667));
		add(entities.flowerBud2(93.96875,22.75));
		add(entities.flowerBud2(93.96875,85.41666666666667));
		add(entities.flowerBud2(97.625,85.125));
		add(entities.rhodoendron(104.6875,97.41666666666667));
		add(entities.rhodoendron(138.84375,80.20833333333333));
		add(entities.rhodoendron(139.65625,80.66666666666667));
		add(entities.rhodoendron(14.46875,12.416666666666666));
		add(entities.rhodoendron(166.75,2.7916666666666665));
		add(entities.rhodoendron(190.71875,112.83333333333333));
		add(entities.rhodoendron(198.75,225.54166666666666));
		add(entities.rhodoendron(257.40625,112.625));
		add(entities.rhodoendron(38.28125,25.791666666666668));
		add(entities.rhodoendron(43.34375,86.70833333333333));
		add(entities.rhodoendron(59.5625,53.875));
		add(entities.rhodoendron(6.5,130.04166666666666));
		add(entities.rhodoendron2(103.53125,95.75));
		add(entities.rhodoendron2(104.25,96.58333333333333));
		add(entities.rhodoendron2(13.59375,60.625));
		add(entities.rhodoendron2(132.96875,89.125));
		add(entities.rhodoendron2(149,282.8333333333333));
		add(entities.rhodoendron2(16.375,27));
		add(entities.rhodoendron2(171.03125,3.4583333333333335));
		add(entities.rhodoendron2(19.6875,6.916666666666667));
		add(entities.rhodoendron2(192.34375,112.91666666666667));
		add(entities.rhodoendron2(193.53125,232.04166666666666));
		add(entities.rhodoendron2(21.28125,65.95833333333333));
		add(entities.rhodoendron2(264.28125,123.75));
		add(entities.rhodoendron2(36.90625,20.125));
		add(entities.rhodoendron2(49,62.5));
		add(entities.rhodoendron2(73.53125,83.125));
		add(entities.rhodoendron2(93.875,85.125));
		add(entities.rhodoendron2(94.46875,91.79166666666667));
		add(entities.rhodoendron2(98.78125,90.83333333333333));
	}

	if (isAutumn) {
		add(entities.leaves4(10.313, 61.167));
		add(entities.leaves3(1.75, 71.042));
		add(entities.leaves2(4.000, 70.25));
		add(entities.leaves5(25.125, 77.875));
		add(entities.leaves3(25.688, 77.25));
		add(entities.leaves2(39.031, 80.5));
		add(entities.leaves1(40.625, 81.208));
		add(entities.leaves1(49.281, 55.958));
		add(entities.leaves2(47.688, 55.458));
		add(entities.leaves5(34.938, 42.042));
		add(entities.leaves4(20.719, 50.875));
		add(entities.leaves1(20.125, 50.125));
		add(entities.leaves3(0.75, 19.667));
		add(entities.leaves1(0.375, 18.125));
		add(entities.leaves4(4.125, 2.25));
		add(entities.leaves1(3.531, 1.333));
		add(entities.leaves5(2.719, 51));
		add(entities.leaves4(2.719, 50.708));
		add(entities.leaves4(59.625, 29.625));
		add(entities.leaves2(59.938, 28.208));
		add(entities.leaves3(48.719, 23.125));
		add(entities.leaves5(81.531, 10.792));
		add(entities.leaves3(82.000, 10.5));
		add(entities.leaves3(94.281, 2.958));
		add(entities.leaves3(97.906, 4.25));
		add(entities.leaves1(98.438, 3.917));
		add(entities.leaves5(129.25, 26.333));
		add(entities.leaves4(139.031, 11));
		add(entities.leaves1(138.438, 10.25));
		add(entities.leaves1(155.844, 35.792));
		add(entities.leaves3(155.25, 34.125));
		add(entities.leaves2(154.438, 35.042));
		add(entities.leaves5(196.188, 30.042));
		add(entities.leaves3(213.656, 45.708));
		add(entities.leaves1(214.531, 44.5));
		add(entities.leaves1(230.719, 25.958));
		add(entities.leaves3(229.781, 24.292));
		add(entities.leaves4(248.188, 3.958));
		add(entities.leaves2(248.438, 2.583));
		add(entities.leaves1(264.813, 22.25));
		add(entities.leaves4(285.156, 11.542));
		add(entities.leaves3(329.531, 16.417));
		add(entities.leaves5(311.313, 58.292));
		add(entities.leaves3(298.813, 44.792));
		add(entities.leaves3(75.813, 55.708));
		add(entities.leaves1(75.594, 54.875));
		add(entities.leaves4(63.594, 87.292));
		add(entities.leaves3(81.063, 81.25));
		add(entities.leaves1(80.5, 80.458));
		add(entities.leaves1(88.781, 74.667));
		add(entities.leaves4(121.063, 74.75));
		add(entities.leaves2(121.469, 73.375));
		add(entities.leaves2(177.281, 68.417));
		add(entities.leaves1(179.000, 69.167));
		add(entities.leaves2(186.344, 80.208));
		add(entities.leaves3(188.5, 80.083));
		add(entities.leaves1(187.938, 81.458));
		add(entities.leaves5(194.375, 70.708));
		add(entities.leaves5(218.406, 83.458));
		add(entities.leaves4(221.938, 68.292));
		add(entities.leaves3(238.875, 74.292));
		add(entities.leaves2(239.781, 72.75));
		add(entities.leaves1(238.156, 73.208));
		add(entities.leaves5(261.563, 79.292));
		add(entities.leaves4(277.563, 84.583));
		add(entities.leaves3(278.000, 83.542));
		add(entities.leaves2(279.906, 75.125));
		add(entities.leaves1(282.000, 75.417));
		add(entities.leaves1(308.25, 76.833));
		add(entities.leaves3(308.469, 78.042));
		add(entities.leaves1(309.906, 77.75));
		add(entities.leaves1(335.688, 66.792));
		add(entities.leaves2(334.844, 67.333));
		add(entities.leaves5(328.438, 84.333));
		add(entities.leaves4(313.969, 102.667));
		add(entities.leaves1(313.000, 101.75));
		add(entities.leaves1(306.563, 113.667));
		add(entities.leaves1(199.406, 94.583));
		add(entities.leaves3(200.063, 95.667));
		add(entities.leaves2(177.094, 100.25));
		add(entities.leaves1(179.063, 100.625));
		add(entities.leaves5(159.813, 110.833));
		add(entities.leaves4(146.906, 100.792));
		add(entities.leaves3(133.875, 102.917));
		add(entities.leaves1(133.625, 101.792));
		add(entities.leaves3(64.906, 109.583));
		add(entities.leaves1(63.188, 119.292));
		add(entities.leaves5(57.313, 111.208));
		add(entities.leaves3(51.719, 100));
		add(entities.leaves1(52.281, 98.625));
		add(entities.leaves5(39.563, 117.292));
		add(entities.leaves5(70.406, 144.333));
		add(entities.leaves3(49.969, 135.958));
		add(entities.leaves1(49.313, 135.167));
		add(entities.leaves3(51.719, 135.083));
		add(entities.leaves5(97.781, 140.167));
		add(entities.leaves3(93.656, 134.125));
		add(entities.leaves1(94.875, 133.167));
		add(entities.leaves4(100.344, 118.875));
		add(entities.leaves2(124.906, 119.25));
		add(entities.leaves3(127.25, 118.875));
		add(entities.leaves1(143.406, 133.25));
		add(entities.leaves1(157.938, 111));
		add(entities.leaves3(163.844, 144.083));
		add(entities.leaves3(214.094, 137.667));
		add(entities.leaves2(215.406, 136.125));
		add(entities.leaves4(311.125, 127.375));
		add(entities.leaves4(302.656, 150.667));
		add(entities.leaves4(309.844, 145.875));
		add(entities.leaves4(329.094, 159.875));
		add(entities.leaves3(310.75, 144.667));
		add(entities.leaves3(329.219, 134.667));
		add(entities.leaves1(310.594, 126.375));
		add(entities.leaves1(328.813, 133.083));
		add(entities.leaves1(252.656, 169.5));
		add(entities.leaves5(181.281, 157.708));
		add(entities.leaves4(166.438, 167.958));
		add(entities.leaves3(137.906, 158.083));
		add(entities.leaves1(136.188, 156.833));
		add(entities.leaves2(124.906, 168.833));
		add(entities.leaves3(126.281, 167.833));
		add(entities.leaves1(126.344, 169.375));
		add(entities.leaves5(88.094, 158.042));
		add(entities.leaves1(49.125, 161.083));
		add(entities.leaves4(108.969, 178.625));
		add(entities.leaves3(118.781, 186));
		add(entities.leaves1(151.344, 184.25));
		add(entities.leaves3(166.531, 189.458));
		add(entities.leaves2(167.375, 187.5));
		add(entities.leaves1(191.406, 177.583));
		add(entities.leaves5(178.656, 198.208));
		add(entities.leaves4(275.219, 186.958));
		add(entities.leaves2(275.531, 185.375));
		add(entities.leaves1(302.938, 198.833));
		add(entities.leaves3(313.719, 186.125));
		add(entities.leaves1(311.125, 180.75));
		add(entities.leaves2(315.594, 184.833));
		add(entities.leaves5(329.656, 212.292));
		add(entities.leaves3(285.406, 209.25));
		add(entities.leaves4(228.281, 206.833));
		add(entities.leaves2(229.000, 205.208));
		add(entities.leaves1(227.125, 205.583));
		add(entities.leaves4(162.625, 209.375));
		add(entities.leaves1(162.094, 208.125));
		add(entities.leaves5(129.656, 219.125));
		add(entities.leaves3(125.438, 222));
		add(entities.leaves2(127.125, 220.208));
		add(entities.leaves1(144.219, 224.708));
		add(entities.leaves1(106.375, 201.375));
		add(entities.leaves2(93.938, 220.125));
		add(entities.leaves3(80.563, 205.042));
		add(entities.leaves1(82.188, 205.208));
		add(entities.leaves5(79.75, 225.792));
		add(entities.leaves1(52.25, 220.792));
		add(entities.leaves3(18.313, 229.083));
		add(entities.leaves2(2.219, 223.833));
		add(entities.leaves1(2.781, 236.75));
		add(entities.leaves5(3.813, 253.625));
		add(entities.leaves1(26.156, 260.125));
		add(entities.leaves2(26.063, 266.75));
		add(entities.leaves5(44.281, 240.042));
		add(entities.leaves2(70.875, 246.208));
		add(entities.leaves5(160.844, 227.208));
		add(entities.leaves1(182.281, 228.042));
		add(entities.leaves5(188.313, 248.125));
		add(entities.leaves3(213.563, 223.792));
		add(entities.leaves1(235.531, 231.833));
		add(entities.leaves5(222.625, 246.875));
		add(entities.leaves3(225.563, 245.417));
		add(entities.leaves2(257.438, 225.333));
		add(entities.leaves4(271.938, 228.125));
		add(entities.leaves1(272.5, 229.375));
		add(entities.leaves5(266.969, 249.625));
		add(entities.leaves3(283.281, 244.833));
		add(entities.leaves1(284.188, 245.875));
		add(entities.leaves5(312.563, 228.083));
		add(entities.leaves2(303.469, 245.083));
		add(entities.leaves1(304.781, 246.083));
		add(entities.leaves4(330.344, 243.792));
		add(entities.leaves1(338.281, 231.25));
		add(entities.leaves3(349.938, 246));
		add(entities.leaves3(348.688, 247.792));
		add(entities.leaves1(335.5, 267.208));
		add(entities.leaves4(313.438, 276.5));
		add(entities.leaves2(333.125, 283.25));
		add(entities.leaves1(300.594, 259.917));
		add(entities.leaves3(286.344, 285.25));
		add(entities.leaves5(277.344, 265.417));
		add(entities.leaves5(254.125, 278.625));
		add(entities.leaves2(256.469, 276.833));
		add(entities.leaves1(234.375, 282.083));
		add(entities.leaves4(208.469, 276.25));
		add(entities.leaves5(185.344, 285.667));
		add(entities.leaves5(162.594, 276.375));
		add(entities.leaves1(166.531, 280.25));
		add(entities.leaves3(168.969, 266.125));
		add(entities.leaves3(153.938, 282.542));
		add(entities.leaves1(142.375, 276.542));
		add(entities.leaves5(129.656, 256.083));
		add(entities.leaves3(130.969, 255.583));
		add(entities.leaves2(132.875, 256.042));
		add(entities.leaves1(106.906, 277.375));
		add(entities.leaves4(80.281, 263.958));
		add(entities.leaves1(79.25, 265.292));
		add(entities.leaves3(58.156, 267.833));
		add(entities.leaves2(25.125, 282.75));
		add(entities.leaves1(7.188, 276.292));
		add(entities.leaves4(3.219, 284.25));
		add(entities.leaves1(2.438, 285.583));
		add(entities.leaves5(213.000, 1.958));
		add(entities.leaves2(215.125, 2.542));
		add(entities.leaves1(211.875, 4.292));
		add(entities.leaves5(222.563, 130.875));
		add(entities.leaves3(226.875, 150.083));
		add(entities.leaves2(240.688, 148.75));
		add(entities.leaves4(258.781, 145.75));
		add(entities.leaves5(269.656, 137.542));
		add(entities.leaves1(269.125, 139.75));
		add(entities.leaves3(272.313, 144.792));
		add(entities.leaves1(269.844, 122.292));
		add(entities.leaves4(264.219, 101.083));
		add(entities.leaves2(269.656, 93.167));
		add(entities.leaves1(264.156, 102.625));
		add(entities.leaves1(261.594, 101.792));
		add(entities.leaves3(249.406, 83.292));
		add(entities.leaves1(251.781, 84.458));
		add(entities.leaves2(234.156, 89.375));
		add(entities.leaves1(233.844, 91));
		add(entities.leaves3(218.281, 101.292));
		add(entities.leaves2(210.844, 108.167));
		add(entities.leaves1(210.938, 107.042));
		add(entities.leaves1(219.719, 131.25));
	}

	if (isWinter) {
		addSnowpony(199.938, 36.792, 3);
		addSnowpony(148.844, 22.958, 2);
		addSnowpony(50.813, 12.208, 5);
		addSnowpony(29.813, 69.417, 6);
		addSnowpony(11.094, 144.458, 7);
		addSnowpony(15.25, 243.833, 3);
		addSnowpony(128.719, 280.958, 9);
		addSnowpony(153.313, 284.542, 8);
		addSnowpony(115.594, 207, 4);
		addSnowpony(145.375, 190.042, 8);
		addSnowpony(138.875, 133.375, 7);
		addSnowpony(91.125, 83.167, 2);
		addSnowpony(158.156, 59.417, 6);
		addSnowpony(266.063, 99.792, 3);
		addSnowpony(251.906, 162.792, 7);
		addSnowpony(303.156, 155.583, 1);
		addSnowpony(311.938, 206.167, 6);
		addSnowpony(309.906, 280.375, 4);
		addSnowpony(343.094, 260.417, 8);
		addSnowpony(344.281, 210.333, 1);
		addSnowpony(344.656, 81.958, 4);
		addSnowpony(199.469, 87.25, 1);
		addSnowpony(188.125, 221.458, 1);
		addSnowpony(113.719, 224.25, 9);
		addSnowpony(92.469, 169.5, 1);
		addSnowpony(20.156, 51.583, 1);
		addSnowpony(143.844, 140.792, 10);
		addSnowpony(24.438, 277.250, 10);
		addSnowpony(227.125, 166.917, 10);
		addScreen(setOverrideZ(entities.snowBorderTall1(3469, 2043), 34));
		addScreen(setOverrideZ(entities.snowBorderTall1(2410, 1992), 4));
		addScreen(setOverrideZ(entities.snowBorderTall2(3206, 2042), 33));
		addScreen(setOverrideZ(entities.snow1Tall(3382, 2040), 75));
		addScreen(setOverrideZ(entities.snow2Tall(3456, 2040), 109));
		addScreen(setOverrideZ(entities.snow6Tall(3292, 2040), 109));
		addScreen(setOverrideZ(entities.snow5Tall(2477, 1994), 39));
		addScreen(setOverrideZ(entities.snow4Tall(2375, 1994), 59));
		addScreen(setOverrideZ(entities.snow4(2491, 2148), 47));
		addScreen(setOverrideZ(entities.snow4Tall(829, 951), 98));
		addScreen(setOverrideZ(entities.snow7(7659, 723), 41));
		addScreen(setOverrideZ(entities.snow5(5370, 487), 38));
		addScreen(setOverrideZ(entities.snowBorder2(3551, 759), 52));
		addScreen(setOverrideZ(entities.snow7(3441, 489), 26));
		addScreen(setOverrideZ(entities.snow5Tall(8515, 889), 23));
		addScreen(entities.snow6Tall(8441, 849));
		addScreen(setOverrideZ(entities.snow4Tall(10920, 204), 15));
		addScreen(setOverrideZ(entities.snow6Tall(10966, 1908), 12));
		addScreen(setOverrideZ(entities.snow7Tall(10909, 1908), 65));
		addScreen(setOverrideZ(entities.snowBorderTall1(10834, 1992), 62));
		addScreen(setOverrideZ(entities.snow6(9755, 6756), 31));
		addScreen(setOverrideZ(entities.snow5Tall(1130, 4888), 9));
		addScreen(setOverrideZ(entities.snow5Tall(3763, 4864), 7));
		addScreen(setOverrideZ(entities.snow6Tall(4148, 5148), 19));
		addScreen(setOverrideZ(entities.snow4(3966, 4675), 40));
		addScreen(setOverrideZ(entities.snow7(4495, 3988), 37));
		addScreen(setOverrideZ(entities.snow6Tall(8053, 4368), 1));
		addScreen(setOverrideZ(entities.snow6Tall(7362, 893), 50));
		addScreen(setOverrideZ(entities.snow4Tall(9440, 1177), 11));
		addScreen(setOverrideZ(entities.snowBorderTall1(9727, 942), 2));
		addScreen(setOverrideZ(entities.snowBorderTall2(9911, 936), 26));
		addScreen(setOverrideZ(entities.snow2Tall(9826, 936), 98));
		addScreen(setOverrideZ(entities.snow3Tall(9722, 937), 75));
		addScreen(setOverrideZ(entities.snow5Tall(10637, 2533), 34));
		addScreen(setOverrideZ(entities.snow4Tall(10674, 2533), 3));
		addScreen(setOverrideZ(entities.snow2Tall(10788, 2946), 52));
		addScreen(setOverrideZ(entities.snow6Tall(10695, 2964), 21));
		addScreen(setOverrideZ(entities.snow3Tall(11039, 4248), 4));
		addScreen(setOverrideZ(entities.snow1Tall(10979, 4248), 120));
		addScreen(setOverrideZ(entities.snow4Tall(11113, 4224), 44));
		addScreen(setOverrideZ(entities.snowBorderTall1(10904, 4944), 2));
		addScreen(entities.snow7Tall(11073, 6169));
		addScreen(entities.snow4Tall(9794, 6713));
		addScreen(entities.snow5Tall(4494, 6669));
		addScreen(entities.snow4(4131, 6792));
		addScreen(setOverrideZ(entities.snow5Tall(751, 5838), 5));
		addScreen(setOverrideZ(entities.snow6(521, 5653), 34));
		addScreen(setOverrideZ(entities.snow4Tall(314, 5569), 37));
		addScreen(setOverrideZ(entities.snow7Tall(617, 5628), 12));
		addScreen(setOverrideZ(entities.snow1Tall(2344, 4120), 53));
		addScreen(setOverrideZ(entities.snow4(2066, 4046), 45));
		addScreen(setOverrideZ(entities.snow6Tall(1321, 4185), -14));
		addScreen(setOverrideZ(entities.snow2Tall(2079, 4692), 76));
		addScreen(setOverrideZ(entities.snow5Tall(1767, 4764), 86));
		addScreen(setOverrideZ(entities.snowBorderTall2(1569, 4764), 21));
		addScreen(setOverrideZ(entities.snow7Tall(1741, 5137), 47));
		addScreen(setOverrideZ(entities.snow2Tall(2070, 5233), 30));
		addScreen(setOverrideZ(entities.snow4Tall(2044, 5233), 51));
		addScreen(setOverrideZ(entities.snow3Tall(7760, 2851), 10));
		addScreen(setOverrideZ(entities.snow4Tall(7726, 2852), 38));
		addScreen(entities.snow6Tall(7614, 3316));
		addScreen(setOverrideZ(entities.snow4Tall(8466, 4161), 6));
		addScreen(entities.snow6Tall(8267, 4128));
		addScreen(entities.snowBorderTall2(8607, 4128));
		addScreen(setOverrideZ(entities.snow3Tall(7688, 1284), 36));
		addScreen(setOverrideZ(entities.snow4Tall(8046, 1303), 100));
		addScreen(setOverrideZ(entities.snow2Tall(8311, 1299), 110));
		addScreen(setOverrideZ(entities.snowBorderTall1(7523, 708), 4));
		addScreen(setOverrideZ(entities.snowBorderTall2(8521, 1152), -2));
		addScreen(setOverrideZ(entities.snow4Tall(5678, 346), 4));
		addScreen(setOverrideZ(entities.snow6(5968, 224), 17));
		addScreen(setOverrideZ(entities.snow4(4796, 159), 39));
		addScreen(setOverrideZ(entities.snow5Tall(3123, 732), 11));
		addScreen(setOverrideZ(entities.snow3Tall(299, 863), 28));
		addScreen(setOverrideZ(entities.snow4Tall(272, 853), 40));
		addScreen(setOverrideZ(entities.snow2Tall(1271, 1033), 32));
		addScreen(setOverrideZ(entities.snow5Tall(1242, 1032), 50));
		addScreen(setOverrideZ(entities.snow4(1125, 505), 45));
		addScreen(setOverrideZ(entities.snowBorder1(342, 637), 44));
		addScreen(setOverrideZ(entities.snow6Tall(589, 410), -3));
		addScreen(setOverrideZ(entities.snow7Tall(2376, 612), 22));
		addScreen(setOverrideZ(entities.snow5Tall(2337, 611), 37));
		addScreen(setOverrideZ(entities.snowBorderTall1(912, 1190), -2));
		addScreen(setOverrideZ(entities.snowBorderTall1(466, 1536), 117));
		addScreen(setOverrideZ(entities.snow7Tall(508, 1451), 69));
		addScreen(setOverrideZ(entities.snowBorderTall1(3567, 627), 2));
		addScreen(setOverrideZ(entities.snowBorderTall2(3156, 553), -12));
		addSnowPile(entities.snowPileBig(6826, 6013));
		addSnowPile(entities.snowPileMedium(7137, 6146));
		addSnowPile(entities.snowPileSmall(5366, 6041));
		addSnowPile(entities.snowPileMedium(2717, 1736));
		addSnowPile(entities.snowPileBig(11158, 475));
		addSnowPile(entities.snowPileSmall(10690, 901));
		addSnowPile(entities.snowPileSmall(10733, 1998));
		addSnowPile(entities.snowPileBig(11158, 3129));
		addSnowPile(entities.snowPileSmall(10723, 3643));
		addSnowPile(entities.snowPileSmall(11141, 4256));
		addSnowPile(entities.snowPileBig(10745, 5234));
		addSnowPile(entities.snowPileSmall(11004, 5953));
		addSnowPile(entities.snowPileMedium(11118, 6816));
		addSnowPile(entities.snowPileSmall(9884, 6846));
		addSnowPile(entities.snowPileSmall(9801, 5476));
		addSnowPile(entities.snowPileBig(9759, 4429));
		addSnowPile(entities.snowPileSmall(9947, 3079));
		addSnowPile(entities.snowPileBig(9768, 1949));
		addSnowPile(entities.snowPileSmall(9937, 488));
		addSnowPile(entities.snowPileBig(8563, 404));
		addSnowPile(entities.snowPileSmall(8520, 1436));
		addSnowPile(entities.snowPileBig(8420, 2003));
		addSnowPile(entities.snowPileSmall(8457, 2025));
		addSnowPile(entities.snowPileMedium(9096, 2717));
		addSnowPile(entities.snowPileBig(8955, 3749));
		addSnowPile(entities.snowPileSmall(9097, 4631));
		addSnowPile(entities.snowPileMedium(8984, 6155));
		addSnowPile(entities.snowPileBig(8060, 6133));
		addSnowPile(entities.snowPileMedium(7857, 4518));
		addSnowPile(entities.snowPileSmall(8420, 4374));
		addSnowPile(entities.snowPileBig(7411, 3598));
		addSnowPile(entities.snowPileSmall(8346, 3078));
		addSnowPile(entities.snowPileBig(7302, 1704));
		addSnowPile(entities.snowPileSmall(7285, 142));
		addSnowPile(entities.snowPileBig(6567, 503));
		addSnowPile(entities.snowPileSmall(7092, 1227));
		addSnowPile(entities.snowPileSmall(7108, 2143));
		addSnowPile(entities.snowPileBig(6842, 3065));
		addSnowPile(entities.snowPileMedium(6759, 3393));
		addSnowPile(entities.snowPileSmall(6730, 3424));
		addSnowPile(entities.snowPileBig(6577, 4119));
		addSnowPile(entities.snowPileSmall(6802, 4955));
		addSnowPile(entities.snowPileMedium(6536, 5501));
		addSnowPile(entities.snowPileSmall(6739, 6389));
		addSnowPile(entities.snowPileBig(6199, 6606));
		addSnowPile(entities.snowPileSmall(5617, 6724));
		addSnowPile(entities.snowPileMedium(5681, 5903));
		addSnowPile(entities.snowPileSmall(6042, 5198));
		addSnowPile(entities.snowPileBig(6057, 4819));
		addSnowPile(entities.snowPileMedium(5522, 4144));
		addSnowPile(entities.snowPileBig(5717, 3252));
		addSnowPile(entities.snowPileSmall(6019, 1959));
		addSnowPile(entities.snowPileSmall(5610, 1384));
		addSnowPile(entities.snowPileMedium(5897, 343));
		addSnowPile(entities.snowPileSmall(5502, 53));
		addSnowPile(entities.snowPileBig(5149, 472));
		addSnowPile(entities.snowPileSmall(5181, 495));
		addSnowPile(entities.snowPileMedium(4657, 835));
		addSnowPile(entities.snowPileSmall(4819, 1420));
		addSnowPile(entities.snowPileSmall(4679, 2136));
		addSnowPile(entities.snowPileMedium(4914, 2875));
		addSnowPile(entities.snowPileSmall(4667, 3467));
		addSnowPile(entities.snowPileSmall(4990, 4083));
		addSnowPile(entities.snowPileBig(5129, 4783));
		addSnowPile(entities.snowPileSmall(4651, 6000));
		addSnowPile(entities.snowPileMedium(4637, 6424));
		addSnowPile(entities.snowPileMedium(3721, 6314));
		addSnowPile(entities.snowPileSmall(3493, 5899));
		addSnowPile(entities.snowPileBig(3378, 5128));
		addSnowPile(entities.snowPileBig(3451, 3923));
		addSnowPile(entities.snowPileSmall(3419, 3950));
		addSnowPile(entities.snowPileMedium(3176, 3115));
		addSnowPile(entities.snowPileSmall(3589, 2025));
		addSnowPile(entities.snowPileBig(3301, 1073));
		addSnowPile(entities.snowPileSmall(3461, 236));
		addSnowPile(entities.snowPileSmall(2992, 1603));
		addSnowPile(entities.snowPileSmall(3123, 2388));
		addSnowPile(entities.snowPileSmall(2879, 2994));
		addSnowPile(entities.snowPileBig(2951, 3571));
		addSnowPile(entities.snowPileSmall(2521, 4025));
		addSnowPile(entities.snowPileMedium(2490, 4010));
		addSnowPile(entities.snowPileSmall(2953, 4894));
		addSnowPile(entities.snowPileMedium(3000, 6011));
		addSnowPile(entities.snowPileSmall(3021, 6031));
		addSnowPile(entities.snowPileBig(2188, 6001));
		addSnowPile(entities.snowPileSmall(2024, 5236));
		addSnowPile(entities.snowPileBig(1781, 3245));
		addSnowPile(entities.snowPileSmall(1619, 2473));
		addSnowPile(entities.snowPileMedium(1921, 1673));
		addSnowPile(entities.snowPileSmall(1937, 1693));
		addSnowPile(entities.snowPileSmall(1766, 576));
		addSnowPile(entities.snowPileSmall(1124, 1664));
		addSnowPile(entities.snowPileSmall(286, 5572));
		addSnowPile(entities.snowPileBig(418, 6102));
		addSnowPile(entities.snowPileMedium(439, 6127));
		addSnowPile(entities.snowPileSmall(530, 6799));
		addSnowPile(entities.snowPileSmall(1621, 6083));
		addSnowPile(entities.snowPileMedium(5544, 5273));
		addSnowPile(entities.snowPileSmall(7388, 3908));
		addSnowPile(entities.snowPileSmall(8244, 2778));
		addSnowPile(entities.snowPileMedium(8181, 2187));
		addSnowPile(entities.snowPileSmall(8162, 2207));
		addSnowPile(entities.snowPileSmall(8003, 719));
		addSnowPile(entities.snowPileSmall(9793, 942));
		addScreen(entities.snowPileTinier(3168, 1630));
		addScreen(entities.snowPileTiny(3035, 1717));
		addScreen(entities.snowPileTiny(2986, 1970));
		addScreen(entities.snowPileTiny(2461, 4189));
		addScreen(entities.snowPileTiny(2995, 4213));
		addScreen(entities.snowPileTinier(3259, 4052));
		addScreen(entities.snowPileTinier(3206, 4574));
		addScreen(entities.snowPileTiny(3139, 5142));
		addScreen(entities.snowPileTiny(2939, 5543));
		addScreen(entities.snowPileTiny(11045, 1010));
		addScreen(entities.snowPileTinier(1618, 6345));
		addScreen(entities.snowPileTiny(455, 5664));
		addScreen(entities.snowPileTiny(1508, 5290));
		addScreen(entities.snowPileTiny(2038, 5244));
		addScreen(entities.snowPileTiny(4044, 4855));
		addScreen(entities.snowPileTiny(4353, 4497));
		addScreen(entities.snowPileTiny(5562, 5288));
		addScreen(entities.snowPileTiny(5333, 5512));
		addScreen(entities.snowPileTiny(6665, 5110));
		addScreen(entities.snowPileTiny(8404, 3468));
		addScreen(entities.snowPileTiny(8254, 2783));
		addScreen(entities.snowPileTinier(3936, 4453));
		addScreen(entities.snowPileTiny(9592, 1077));
		addScreen(entities.snowPileTinier(9927, 1404));
		addScreen(entities.snowPileTiny(6440, 5057));
		addScreen(entities.snowPileTiny(6005, 82));
		addScreen(entities.snowPileTiny(5248, 180));
		addScreen(entities.snowPileTiny(4792, 482));
		addScreen(entities.snowPileTiny(8130, 185));
		addScreen(entities.snowPileTiny(9022, 629));
		addScreen(entities.snowPileTiny(9910, 540));
		addScreen(entities.snowPileTiny(9001, 1193));
		addScreen(entities.snowPileTiny(9670, 2107));
		addScreen(entities.snowPileTiny(9070, 2484));
		addScreen(entities.snowPileTiny(9688, 3218));
		addScreen(entities.snowPileTiny(9986, 4051));
		addScreen(entities.snowPileTiny(8834, 5111));
		addScreen(entities.snowPileTiny(9720, 6084));
		addScreen(entities.snowPileTiny(8986, 6844));
		addScreen(entities.snowPileTiny(9942, 6740));
		addScreen(entities.snowPileTiny(10883, 5339));
		addScreen(entities.snowPileTiny(11063, 4912));
		addScreen(entities.snowPileTiny(10670, 4342));
		addScreen(entities.snowPileTiny(11199, 3396));
		addScreen(entities.snowPileTiny(10985, 1722));
		addScreen(entities.snowPileTiny(10642, 967));
		addScreen(entities.snowPileTiny(11062, 141));
		addScreen(entities.snowPileTiny(8197, 2220));
		addScreen(entities.snowPileTiny(8078, 1392));
		addScreen(setOverrideZ(entities.snow1Tall(4885, 1416), 39));
		addScreen(setOverrideZ(entities.snow3Tall(5196, 1416), 62));
		addScreen(setOverrideZ(entities.snow7Tall(5138, 1153), -4));
		addScreen(setOverrideZ(entities.snow7Tall(4842, 1418), 89));
		addScreen(setOverrideZ(entities.snow6Tall(5082, 1416), 9));
		addScreen(setOverrideZ(entities.snow4Tall(5115, 1418), 75));
		addScreen(setOverrideZ(entities.snow5Tall(5055, 1322), -9));
		addScreen(setOverrideZ(entities.snow4Tall(5507, 1392), 32));
		addScreen(setOverrideZ(entities.snow2Tall(5426, 1393), 90));
		addScreen(setOverrideZ(entities.snow6Tall(5601, 1378), 33));
		addScreen(setOverrideZ(entities.snowBorderTall1(5390, 1392), 7));
		addScreen(setOverrideZ(entities.snowBorderTall2(5965, 1431), 8));
		addScreen(setOverrideZ(entities.snow5Tall(6016, 1399), 14));
		addScreen(setOverrideZ(entities.snow4Tall(5848, 1431), 73));
		//addSnowPile(entities.pinexmas(101.625, 91.625));
		// !misc season WINTER
		add(entities.drownedChar1Winter(231.813, 106.917));

		//Winter 2024
		add(entities.carrotHeld(255.71875, 132.625));
		addScreen(setOverrideZ(entities.clipboardWorldLying(9907, 4730), 32));
		add(setOverrideZ(entities.combatKnifeBlood(143.4375, 140.83333333333334), 31));
		addScreen(setOverrideZ(setFacingRight(entities.cookiePony(10747, 418)), 29));
		add(setFacingRight(entities.gift2Held(79.65625, 83.79166666666667)));
		add(entities.gift4(96.28125, 83.79166666666667));
		add(entities.giftBigOpenPlain2(125.1875, 18.333333333333332));
		addScreen(setOverrideZ(entities.giftBigOpenPlainSide2(11117, 4249), 39));
		add(entities.giftCrushedOpenPlain2(83.8125, 126.70833333333333));
		add(entities.giftCrushedOpenPlainSide2(120.375, 105.04166666666667));
		add(entities.giftCrushedOpenPlainSide2(80.8125, 130.75));
		add(entities.giftCrushedOpenPlainSide2(84.8125, 124.95833333333333));
		add(entities.giftCrushedPlain2(122.34375, 105.45833333333333));
		add(entities.giftCrushedPlain2(137.71875, 196.16666666666666));
		add(entities.giftCrushedPlain2(86.71875, 125.79166666666667));
		add(entities.giftFilled(253.563, 29.708));
		add(entities.giftFilled(77.3125, 90.20833333333333));
		addScreen(setOverrideZ(entities.giftFilling2(11108, 4251), 38));
		add(entities.giftFilling3(148.90625, 7.375));
		add(entities.giftFilling3(347.0625, 177.08333333333334));
		add(entities.giftFilling3(85.0625, 125));
		add(entities.giftLid2(84.40625, 125));
		addScreen(setOverrideZ(entities.giftLid4(11129, 4250), 40));
		addScreen(setOverrideZ(entities.giftLid6(4006, 444), 21));
		add(entities.giftLongPlain2(139.125, 194.25));
		add(entities.giftLowOpenPlain2(309.75, 198.20833333333334));
		add(entities.giftPile5(178.1875, 15.416666666666666));
		add(entities.giftPile6(113.15625, 28));
		add(entities.giftPile6(95.40625, 83.29166666666667));
		add(entities.giftPilePlain3(118.53125, 104.79166666666667));
		add(entities.giftPilePlain3(274.5, 248.375));
		add(entities.giftPilePlain4(68.125, 169.33333333333334));
		add(entities.giftPileRuined(107.75, 21.291666666666668));
		add(entities.giftPileRuined(121.125, 212.04166666666666));
		add(entities.giftPileRuined(176.78125, 15.416666666666666));
		add(entities.giftPileRuined2(61.6875, 170.83333333333334));
		add(entities.giftPileRuined3(51.46875, 170.875));
		add(entities.giftSmashedLidPlain2(147.5625, 7.083333333333333));
		add(entities.giftSmashedLidPlain2(274.75, 248.66666666666666));
		add(entities.giftSmashedPlain(147.96875, 7.041666666666667));
		addScreen(setOverrideZ(setFacingRight(entities.pinkAdmin(10669, 332)), 24));
		add(entities.playerSnowHoofPrints(130.4375, 21.166666666666668));
		add(entities.playerSnowHoofPrints(132.5625, 20.958333333333332));
		add(entities.playerSnowHoofPrints2(129.34375, 20.708333333333332));
		add(entities.playerSnowHoofPrints2(134.71875, 21.125));
		add(entities.playerSnowHoofPrints3(108.5625, 124.83333333333333));
		add(entities.playerSnowHoofPrints3(130.09375, 20.75));
		add(entities.playerSnowHoofPrints3(131.25, 21.333333333333332));
		add(entities.playerSnowHoofPrints3(132.25, 21.375));
		add(entities.playerSnowHoofPrints3(133.71875, 20.916666666666668));
		add(entities.playerSnowHoofPrints4(115.25, 92.95833333333333));
		add(entities.playerSnowHoofPrints4(131.75, 20.958333333333332));
		add(entities.playerSnowHoofPrints4(135, 21.5));
		add(entities.playerSnowHoofPrints4(256.46875, 133.08333333333334));
		add(entities.playerSnowHoofPrints5(109.1875, 124.54166666666667));
		add(entities.playerSnowHoofPrints5(129.53125, 21.041666666666668));
		add(entities.playerSnowHoofPrints5(130.875, 20.833333333333332));
		add(entities.playerSnowHoofPrints5(133.0625, 21.333333333333332));
		add(entities.playerSnowHoofPrints5(134.1875, 21.375));
		add(entities.playerSnowHoofPrints5(135.59375, 21.375));
		add(entities.playerSnowHoofPrints5(253.59375, 25.875));
		add(entities.playerSnowHoofPrints7(115.53125, 93.375));
		add(entities.pony(123.4375, 42.125));
		addScreen(setOverrideZ(entities.snow1(8327, 630), 127));
		add(entities.snow1(40.90625, 174.45833333333334));
		add(entities.snow1Tall(110.625, 123));
		add(setOverrideZ(entities.snow1Tall(182.875, 204), 36));
		add(entities.snow1Tall(191.34375, 112.625));
		add(setOverrideZ(entities.snow1Tall(257.78125, 273.5833333333333), 69));
		add(setOverrideZ(entities.snow1Tall(279.4375, 273.5833333333333), 70));
		add(entities.snow1TallAlt(56.5, 192.583));
		add(entities.snow2(39.09375, 176.83333333333334));
		add(entities.snow2Tall(109.6875, 123));
		add(setOverrideZ(entities.snow2Tall(193.78125, 112.625), 89));
		add(setOverrideZ(entities.snow2Tall(274.5, 273.5833333333333), 47));
		add(setOverrideZ(entities.snow3Tall(190.813, 108.333), 7));
		add(setOverrideZ(entities.snow3Tall(263.09375, 273.5833333333333), 70));
		add(setOverrideZ(entities.snow3Tall(274.03125, 248.20833333333334), -34));
		add(entities.snow4(246.6875, 25.875));
		add(entities.snow4(59.1875, 170.70833333333334));
		add(setOverrideZ(entities.snow4Tall(184.09375, 204), 21));
		add(setOverrideZ(entities.snow4Tall(192.094, 112.625), 3));
		add(setOverrideZ(entities.snow4TallAlt(20.9375, 176.625), 25));
		add(setOverrideZ(entities.snow4Tall(256.84375, 273.5833333333333), 51));
		add(setOverrideZ(entities.snow4Tall(257.6875, 260.4166666666667), 38));
		add(setOverrideZ(entities.snow4Tall(281.0625, 273.5833333333333), 58));
		addScreen(setOverrideZ(entities.snow5Tall(5971, 2510), -34));
		add(setOverrideZ(entities.snow5Tall(191.875, 108.25), 15));
		add(setOverrideZ(entities.snow5Tall(255.53125, 260.2916666666667), 33));
		add(setOverrideZ(entities.snow5Tall(270.28125, 273.5833333333333), 72));
		add(entities.snow6(247.28125, 26));
		add(entities.snow6(249.03125, 58.625));
		add(entities.snow6(39.875, 177.29166666666666));
		add(entities.snow6Tall(186.65625, 103.95833333333333));
		add(entities.snow6Tall(261.28125, 29.875));
		add(setOverrideZ(entities.snow6Tall(270.875, 273.5833333333333), 62));
		addScreen(setOverrideZ(entities.snow7(10976, 227), 26));
		add(entities.snow7Tall(272.25, 259.5833333333333));
		add(setOverrideZ(entities.snow7TallAlt(28.75, 176.667), 21));
		add(setOverrideZ(entities.snow7Tall(281.8125, 273.5833333333333), 74));
		add(entities.snowballBig2(171.78125, 106.66666666666667));
		setFacingRight(entities.snowballBig2(255.0625, 131.875));
		add(entities.snowballBig2(348.28125, 15.833333333333334));
		add(entities.snowballMedium(122.96875, 30.583333333333332));
		add(entities.snowballMedium(231.9375, 37.791666666666664));
		add(entities.snowballMedium(269.71875, 103.5));
		add(entities.snowballMedium(75.25, 110.33333333333333));
		add(entities.snowballPile(114.5625, 30.958333333333332)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(123.96875, 81.41666666666667)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(144.4375, 250.54166666666666)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(149.90625, 19.083333333333332)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(174.375, 112.29166666666667)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(174.6875, 58.083333333333336)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(175.40625, 104.375)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(190.6875, 113.04166666666667)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(211.375, 266.5833333333333)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(212.8125, 37.208333333333336)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(221.375, 257.9166666666667)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(221.40625, 89.79166666666667)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(228.71875, 103.5)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(233.59375, 131.41666666666666)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(256.75, 53.375)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(257.28125, 116.54166666666667)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(257.28125, 147.625)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(258.59375, 125.70833333333333)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(261.75, 35.75)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(262.96875, 122.58333333333333)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(267, 196.20833333333334)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(30.3125, 70)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(306, 82.875)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(308.78125, 280.3333333333333)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(39.625, 48.875)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(52.1875, 262.8333333333333)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(73.375, 110.29166666666667)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(80.375, 157)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile(88.53125, 74.45833333333333)).interact = give(entities.snowballHeld.type);
		add(entities.snowballPile2(100.84375, 41.625)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(105.125, 67.625)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(107.5, 75.83333333333333)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(123.4375, 31.208333333333332)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(124.9375, 121.41666666666667)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(135.09375, 131.25)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(138.375, 79.875)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(145.5625, 226.29166666666666)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(16.21875, 235.875)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(162.78125, 121.83333333333333)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(166, 21.541666666666668)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(179.15625, 80.875)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(188.84375, 105.25)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(204.90625, 22.416666666666668)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(221.53125, 110.66666666666667)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(224.375, 256.75)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(224.59375, 125.79166666666667)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(228.78125, 72.66666666666667)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(232.28125, 39)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(258.75, 174.54166666666666)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(260.84375, 200.66666666666666)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(261.65625, 128.45833333333334)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(263.1875, 85.08333333333333)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(286.25, 278.4166666666667)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(337.46875, 252.375)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(342.90625, 210.41666666666666)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(37.03125, 20.166666666666668)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(37.15625, 0)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(52.21875, 238.16666666666666)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(54.9375, 136.83333333333334)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(59.28125, 71.20833333333333)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(78.25, 168.83333333333334)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballPile2(80.09375, 83.08333333333333)).interact = give(entities.snowballHeld2.type);
		add(entities.snowballSmall(122.5, 31));
		add(entities.snowballSmall3(123.625, 30.375));
		addScreen(setOverrideZ(entities.snowBorder1(7805, 643), 20));
		add(setOverrideZ(entities.snowBorder1(271.90625, 259.7083333333333), 25));
		add(entities.snowBorder2(168, 59.333333333333336));
		addScreen(setOverrideZ(entities.snowBorder2(10924, 205), 21));
		add(entities.snowBorderTall1(186.1875, 103.95833333333333));
		addScreen(setOverrideZ(entities.snowBorderTall1(7970, 1406), 13));
		add(entities.snowBorderTall1(27, 181));
		add(setOverrideZ(entities.snowBorderTall1(272.25, 248.20833333333334), -47));
		add(entities.snowBorderTall2(187.03125, 103.95833333333333));
		addScreen(setOverrideZ(entities.snowBorderTall2(7835, 681), 112));
		addScreen(setOverrideZ(entities.snowBorderTall2(8029, 1406), 13));
		add(setOverrideZ(entities.snowBorderTall2(271, 248.20833333333334), -47));
		add(setOverrideZ(entities.snowBorderTall2(42.25, 174.208), -29));
		add(entities.snowHanged(168.6875, 59.333333333333336));
		add(entities.snowHanged(190.344, 108.458));
		addScreen(setOverrideZ(entities.snowHanged(8049, 1406), 13));
		add(entities.snowHoofPrints(100.625, 46.25));
		add(entities.snowHoofPrints(101.34375, 23.333333333333332));
		add(entities.snowHoofPrints(126.5625, 18.208333333333332));
		add(entities.snowHoofPrints(127.625, 19.208333333333332));
		add(entities.snowHoofPrints(128.4375, 20.083333333333332));
		add(entities.snowHoofPrints(138.15625, 217.125));
		add(entities.snowHoofPrints(139.15625, 160.41666666666666));
		add(entities.snowHoofPrints(173.21875, 15.416666666666666));
		add(entities.snowHoofPrints(178.28125, 80.5));
		add(entities.snowHoofPrints(181.15625, 40.833333333333336));
		add(entities.snowHoofPrints(185.5625, 254.5));
		add(entities.snowHoofPrints(208.6875, 106.125));
		add(entities.snowHoofPrints(216.15625, 151.54166666666666));
		add(entities.snowHoofPrints(230, 195.95833333333334));
		add(entities.snowHoofPrints(255.3125, 130.625));
		add(entities.snowHoofPrints(284.84375, 171.83333333333334));
		add(entities.snowHoofPrints(347.65625, 17.208333333333332));
		add(entities.snowHoofPrints(78.0625, 217.04166666666666));
		add(entities.snowHoofPrints2(109.03125, 31.083333333333332));
		add(entities.snowHoofPrints2(123.25, 155.08333333333334));
		add(entities.snowHoofPrints2(133.5625, 221.29166666666666));
		add(entities.snowHoofPrints2(154.78125, 67.95833333333333));
		add(entities.snowHoofPrints2(204.875, 25.041666666666668));
		add(entities.snowHoofPrints2(219, 156.33333333333334));
		add(entities.snowHoofPrints2(254.96875, 133.375));
		add(entities.snowHoofPrints2(272.28125, 201.29166666666666));
		add(entities.snowHoofPrints2(306.28125, 210.41666666666666));
		add(entities.snowHoofPrints2(332.78125, 14.5));
		add(entities.snowHoofPrints3(106.90625, 69.33333333333333));
		add(entities.snowHoofPrints3(119, 202.29166666666666));
		add(entities.snowHoofPrints3(132, 136.83333333333334));
		add(entities.snowHoofPrints3(139.59375, 47.375));
		add(entities.snowHoofPrints3(144.53125, 79.83333333333333));
		add(entities.snowHoofPrints3(159.1875, 160.79166666666666));
		add(entities.snowHoofPrints3(173.78125, 21.833333333333332));
		add(entities.snowHoofPrints3(174.21875, 122.79166666666667));
		add(entities.snowHoofPrints3(197.84375, 124.04166666666667));
		add(entities.snowHoofPrints3(235.875, 30.333333333333332));
		add(entities.snowHoofPrints3(236.59375, 58.333333333333336));
		add(entities.snowHoofPrints3(254.96875, 132.91666666666666));
		add(entities.snowHoofPrints3(272.75, 187.29166666666666));
		add(entities.snowHoofPrints3(278.40625, 209.5));
		add(entities.snowHoofPrints3(346.21875, 10.833333333333334));
		add(entities.snowHoofPrints3(82.90625, 70.33333333333333));
		add(entities.snowPileBig(103.6875, 68.45833333333333));
		add(entities.snowPileBig(181.21875, 80.66666666666667));
		add(entities.snowPileBig(261.125, 198.95833333333334));
		add(entities.snowPileBig(77.90625, 210.91666666666666));
		add(entities.snowPileMedium(101.03125, 40.416666666666664));
		add(entities.snowPileMedium(173.59375, 113.16666666666667));
		add(entities.snowPileMedium(181.4375, 92.79166666666667));
		add(entities.snowPileMedium(213.28125, 35.791666666666664));
		add(entities.snowPileMedium(262.59375, 200.625));
		add(entities.snowPileMedium(35.90625, 44.333333333333336));
		add(entities.snowPileMedium(50.9375, 219.54166666666666));
		add(entities.snowPilePacked(212.09375, 59.375));
		add(entities.snowPilePacked(57.375, 217.625));
		add(entities.snowPileSmall(105.6875, 69));
		add(entities.snowPileSmall(126.5625, 120.375));
		add(entities.snowPileSmall(177.40625, 21.833333333333332));
		add(entities.snowPileSmall(179.0625, 99.08333333333333));
		add(entities.snowPileSmall(179.6875, 80.125));
		add(entities.snowPileSmall(183.25, 127.91666666666667));
		add(entities.snowPileSmall(214.0625, 37.166666666666664));
		add(entities.snowPileSmall(223.5, 257.6666666666667));
		add(entities.snowPileSmall(233.90625, 30.791666666666668));
		add(entities.snowPileSmall(53.125, 237.58333333333334));
		add(entities.snowPileSmall(65.15625, 43.458333333333336));
		add(entities.snowPileSmall(65.71875, 80.625));
		add(entities.snowPileSmall(73.0625, 109.66666666666667));
		add(entities.snowPileSmall(73.969, 215.292));
		add(entities.snowPileSmall(81.59375, 192.375));
		add(entities.snowPileSmall(97.78125, 40.708333333333336));
		add(entities.snowPileSmall2(102.15625, 67.83333333333333));
		add(entities.snowPileSmall2(127.21875, 120.70833333333333));
		add(entities.snowPileSmall2(140.40625, 48.75));
		add(entities.snowPileSmall2(143.65625, 57.708333333333336));
		add(entities.snowPileSmall2(147.65625, 68.20833333333333));
		add(entities.snowPileSmall2(181.03125, 123.625));
		add(entities.snowPileSmall2(182.21875, 139.125));
		add(entities.snowPileSmall2(221.25, 257.0416666666667));
		add(entities.snowPileSmall2(259.40625, 201.66666666666666));
		add(entities.snowPileSmall2(281.53125, 76.16666666666667));
		add(entities.snowPileSmall2(299.5625, 45.166666666666664));
		add(entities.snowPileSmall2(30.96875, 69.33333333333333));
		add(entities.snowPileSmall2(314.0625, 80.125));
		add(entities.snowPileSmall2(329.90625, 58.125));
		add(entities.snowPileSmall2(338.65625, 12.083333333333334));
		add(entities.snowPileSmall2(34.46875, 43.416666666666664));
		add(entities.snowPileSmall2(65.71875, 215.20833333333334));
		add(entities.snowPileSmall2(65.96875, 43.958333333333336));
		add(entities.snowPileSmall2(76.09375, 109.45833333333333));
		add(entities.snowPileSmall2(77.03125, 74.75));
		add(entities.snowPileSmall2(77.0625, 181.29166666666666));
		add(entities.snowPileSmall3(107.34375, 68.66666666666667));
		add(entities.snowPileSmall3(115.28125, 92.125));
		add(entities.snowPileSmall3(137.9375, 44.666666666666664));
		add(entities.snowPileSmall3(170.09375, 13.416666666666666));
		add(entities.snowPileSmall3(171.59375, 266.6666666666667));
		add(entities.snowPileSmall3(176.53125, 98));
		add(entities.snowPileSmall3(177.5625, 73.75));
		add(entities.snowPileSmall3(215, 36.666666666666664));
		add(entities.snowPileSmall3(242.21875, 60.125));
		add(entities.snowPileSmall3(262, 36.333333333333336));
		add(entities.snowPileSmall3(267.90625, 195.54166666666666));
		add(entities.snowPileSmall3(274.625, 80.45833333333333));
		add(entities.snowPileSmall3(28.8125, 65.79166666666667));
		add(entities.snowPileSmall3(315.28125, 80.33333333333333));
		add(entities.snowPileSmall3(32.0625, 23.166666666666668));
		add(entities.snowPileSmall3(51.34375, 262.9166666666667));
		add(entities.snowPileSmall3(61.78125, 70.58333333333333));
		add(entities.snowPileSmall3(73.469, 215.66666666666666));
		add(entities.snowPileSmall3(73.6875, 220.08333333333334));
		add(entities.snowPileSmall3(76.5625, 108.08333333333333));
		add(entities.snowPileSmall3(83.1875, 188.875));
		add(entities.snowPileSmall3(96.53125, 41.416666666666664));
		add(entities.snowPileSmall3(96.84375, 166.29166666666666));
		add(entities.snowPileTinier(118.34375, 110.25));
		add(entities.snowPileTinier(168.125, 17.333333333333332));
		add(entities.snowPileTinier(182.5625, 93.375));
		add(entities.snowPileTinier(27.21875, 68.08333333333333));
		add(entities.snowPileTinier(33.125, 20.708333333333332));
		add(entities.snowPileTinier(39.875, 49.291666666666664));
		add(entities.snowPileTinier(66.25, 215.16666666666666));
		add(entities.snowPileTiny(117.90625, 111.95833333333333));
		add(entities.snowPileTiny(167, 21.041666666666668));
		add(entities.snowPileTiny(178.40625, 16.25));
		add(entities.snowPileTiny(183.03125, 16.375));
		add(entities.snowPileTiny(187.9375, 104));
		add(entities.snowPileTiny(190.28125, 55.541666666666664));
		add(entities.snowPileTiny(232.90625, 30.291666666666668));
		add(entities.snowPileTiny(33.90625, 20.666666666666668));
		add(entities.snowPileTiny(65.78125, 215.25));
		add(entities.snowPileTiny(83.1875, 176));
		add(entities.snowPileTiny(92.09375, 112.54166666666667));
		add(entities.snowpony1(235.5625, 57.833333333333336));
		add(entities.snowpony3(131.0625, 182.125));
		add(entities.snowpony3alt(258.59375, 25));
		setFacingRight(entities.snowpony3(55.375, 235.54166666666666));
		add(entities.snowpony4alt(260.625, 25));
		setFacingRight(entities.snowpony4(58.15625, 234.20833333333334));
		add(entities.snowpony7(227.25, 192.45833333333334));
		add(entities.snowpony8(249.5625, 188.29166666666666));
		add(entities.snowpony9(136.1875, 49.25));
		add(entities.snowpony9(56.96875, 236.125));
		add(entities.snowpony10(58.09375, 239.125));
		add(entities.snowpony11(22.25, 234.54166666666666));
		add(entities.snowpony11(43.96875, 100.25));
		add(entities.snowpony12(192.25, 157.04166666666666));
		add(entities.snowpony12(74.4375, 219.66666666666666));
		add(entities.snowpony13(164.0625, 21.25));
		add(entities.snowpony13(301.84375, 231));
		setFacingRight(entities.snowpony14(112.65625, 94.375));
		setFacingRight(entities.snowpony15(111.03125, 95));
		add(entities.snowpony16(335.875, 125.33333333333333));
		add(entities.snowpony17(176.40625, 73.08333333333333));
		add(entities.snowpony17(186.8125, 104.5));
		add(entities.snowpony17(261.65625, 32.625));
		add(entities.snowpony17(78.03125, 129.33333333333334));
		add(entities.snowpony19(100.90625, 67.375));
		setFacingRight(entities.snowpony19(342.9375, 209.875));
		add(entities.snowpony19(343.125, 11.625));
		add(entities.snowpony20(141.1875, 206.875));
		add(entities.snowpony20(150.78125, 21.666666666666668));
		setFacingRight(entities.snowpony20(170.5, 106.75));
		add(entities.snowpony21(109.53125, 23.958333333333332));
		add(entities.snowpony21(16.4375, 267));
		add(entities.snowpony21(173.0625, 106.5));
		add(entities.snowpony22(304.28125, 116.70833333333333));
		setFacingRight(entities.snowponyDevCrackers(335.5, 17.333333333333332));
		add(entities.snowponyDevGhastly(334.84375, 14.5));
		add(entities.snowponyDevLuka(339.40625, 11.125));
		setFacingRight(entities.snowponyDevNic(337.9375, 17.291666666666668));
		add(entities.snowponyDevNightly(344.75, 11.5));
		add(entities.snowponyDevSoa(335.3125, 12.75));
		add(entities.snowponyDevSockz(332.875, 13.75));
		setFacingRight(entities.snowponyDevStripes(336.4375, 13.416666666666666));
		add(entities.snowponyDevTern(342.40625, 8.75));
		add(entities.toysBlocks(336.65625, 17.541666666666668));
		add(entities.toysBox(335.625, 17.75));
		add(entities.toysDrum(340.1875, 10.666666666666666));
		add(entities.toysDrumsticks(339.90625, 10.708333333333334));
		add(entities.toysEasel(333.5625, 12.083333333333334));
		add(entities.toysEaselCollider(333.5625, 11.875));
		add(entities.toysLightBlue(343.34375, 9.791666666666666));
		add(entities.toysLightBlue(343.4375, 10.5));
		add(entities.toysLightGreen(342.90625, 10.291666666666666));
		add(entities.toysLightGreen(343.4375, 10.166666666666666));
		add(entities.toysLightRed(343.03125, 10.666666666666666));
		add(entities.toysLightRed(343.46875, 11.208333333333334));
		add(entities.toysLightYellow(342.59375, 10.416666666666666));
		add(entities.toysLightYellow(343.1875, 10.041666666666666));
		add(entities.toysLightYellow(343.625, 10.541666666666666));
		add(entities.toysPalette(333.59375, 12.625));
		add(entities.toysPosters(336.53125, 12));
		addScreen(setOverrideZ(entities.banhammer(11003, 278), 25));
		addScreen(setOverrideZ(entities.lightsourceCrate1(10982, 301), 21));
		addScreen(setOverrideZ(entities.wand(10798, 422), 22));
		addScreen(setOverrideZ((entities.wrench(10744, 329)), 26));

		add(entities.collider1x1(342.781, 8.667));
		add(entities.collider2x1(342.313, 11.125));

		add(entities.afksign(343.125, 12.208333333333334));
		add(setOverrideZ(entities.bandagesWorldClean(307.4375, 196.66666666666666), 23));
		add(setOverrideZ(entities.baton(261.21875, 32.666666666666664), 22));
		add(entities.bed2Up(305.84375, 196.04166666666666));
		add(entities.bomb1(341.4375, 17.291666666666668));
		add(entities.cage2new(343.125, 11.083333333333334));
		add(entities.cage2newtop(343.125, 12.083333333333334));
		add(entities.capMedkitDecoration(344.09375, 12.208333333333334));
		add(entities.capPurseDecoration(345.4375, 11.291666666666666));
		add(entities.ravenZ(334.75, 14.458333333333334));
	} else {
		add(entities.drownedChar1(231.813, 106.917));

		add(entities.cloverPatch3(76.875, 22.208));
		add(entities.cloverPatch7(76.094, 19.833));
		add(entities.cloverPatch4(51.75, 43.083));
		add(entities.cloverPatch5(53.469, 40.208));
		add(entities.cloverPatch5(16.969, 52.667));
		add(entities.cloverPatch4(12.969, 70.625));
		add(entities.cloverPatch5(5.469, 70.25));
		add(entities.cloverPatch7(10.969, 66.167));
		add(entities.clover4(9.031, 68.792));
		add(entities.clover2(10.25, 70.333));
		add(entities.clover1(8.531, 71.958));
		add(entities.cloverPatch3(171.656, 78.833));
		add(entities.cloverPatch6(197.281, 33.625));
		add(entities.cloverPatch4(264.125, 20.708));
		add(entities.cloverPatch6(314.906, 47.458));
		add(entities.clover2(314.469, 51.375));
		add(entities.clover1(313.781, 51.667));
		add(entities.cloverPatch3(307.438, 114.292));
		add(entities.cloverPatch7(307.938, 113.292));
		add(entities.clover2(311.844, 205.792));
		add(entities.clover1(310.844, 206.833));
		add(entities.clover3(312.469, 208.25));
		add(entities.cloverPatch7(308.281, 209.458));
		add(entities.cloverPatch4(334.656, 265.125));
		add(entities.clover3(246.875, 247.75));
		add(entities.clover2(247.563, 249.583));
		add(entities.clover4(245.531, 249.375));
		add(entities.cloverPatch5(154.688, 265.958));
		add(entities.cloverPatch3(90.094, 249.917));
		add(entities.cloverPatch6(64.313, 254.958));
		add(entities.cloverPatch7(63.313, 255.375));
		add(entities.cloverPatch3(7.813, 276.542));
		add(entities.cloverPatch7(40.813, 205.125));
		add(entities.cloverPatch4(62.281, 117.667));
		add(entities.cloverPatch6(129.656, 144.167));
		add(entities.clover4(144.25, 133.458));
		add(entities.cloverPatch5(170.938, 161.792));
		add(entities.cloverPatch4(190.594, 176.042));
		add(entities.cloverPatch6(215.906, 146.625));
		add(entities.cloverPatch7(140.219, 77.75));
		add(entities.clover4(149.344, 75.25));
		add(entities.clover4(141.031, 76.542));
		add(entities.clover2(131.469, 72.917));
		add(entities.cloverPatch4(118.594, 42.542));
		add(entities.clover4(169.031, 4.625));
		add(entities.clover2(170.156, 5.042));
		add(entities.clover1(169.438, 3.458));
		add(entities.cloverPatch7(57.469, 156.083));
		add(entities.clover4(58.219, 155.375));
		add(entities.clover2(44.969, 142.417));
		add(entities.clover4(45.906, 142.625));
		add(entities.cloverPatch6(76.75, 134.875));
		add(entities.cloverPatch4(96.719, 112.417));
		add(entities.clover1(126.4375,124.08333333333333));
		add(entities.clover1(147.3125,134.20833333333334));
		add(entities.clover1(148.71875,206.91666666666666));
		add(entities.clover1(172.875,174.75));
		add(entities.clover1(207.96875,166.875));
		add(entities.clover1(228.53125,178.66666666666666));
		add(entities.clover1(236.9375,193.25));
		add(entities.clover1(240.75,219.375));
		add(entities.clover1(252.46875,198.625));
		add(entities.clover1(252.875,217.04166666666666));
		add(entities.clover1(276.75,110.625));
		add(entities.clover1(277.375,155.16666666666666));
		add(entities.clover1(299.03125,142.75));
		add(entities.clover1(299.25,88.79166666666667));
		add(entities.clover1(312.71875,221.54166666666666));
		add(entities.clover1(312.78125,101.625));
		add(entities.clover1(334.9375,216.25));
		add(entities.clover1(335.75,221.54166666666666));
		add(entities.clover2(103.6875,155.83333333333334));
		add(entities.clover2(111.90625,129.29166666666666));
		add(entities.clover2(126.59375,126.54166666666667));
		add(entities.clover2(129.71875,149.70833333333334));
		add(entities.clover2(133.21875,278.7083333333333));
		add(entities.clover2(136.09375,278.75));
		add(entities.clover2(142.53125,119.33333333333333));
		add(entities.clover2(142.625,249.70833333333334));
		add(entities.clover2(148.125,133.29166666666666));
		add(entities.clover2(149.34375,217.70833333333334));
		add(entities.clover2(15.1875,267.25));
		add(entities.clover2(151.4375,206.41666666666666));
		add(entities.clover2(171.25,174.08333333333334));
		add(entities.clover2(195.25,219.45833333333334));
		add(entities.clover2(203.6875,165.16666666666666));
		add(entities.clover2(205.1875,167.125));
		add(entities.clover2(205.53125,164.70833333333334));
		add(entities.clover2(210,229.29166666666666));
		add(entities.clover2(211.5625,229.79166666666666));
		add(entities.clover2(212.84375,195.83333333333334));
		add(entities.clover2(217.5625,164.5));
		add(entities.clover2(227.8125,167.16666666666666));
		add(entities.clover2(228.90625,177.16666666666666));
		add(entities.clover2(230.90625,166.16666666666666));
		add(entities.clover2(231.6875,76.20833333333333));
		add(entities.clover2(240.46875,216.75));
		add(entities.clover2(250.9375,217.29166666666666));
		add(entities.clover2(254.9375,198.41666666666666));
		add(entities.clover2(259.65625,195.91666666666666));
		add(entities.clover2(274.9375,24.208333333333332));
		add(entities.clover2(282.28125,113.95833333333333));
		add(entities.clover2(282.8125,176.33333333333334));
		add(entities.clover2(300.09375,185.41666666666666));
		add(entities.clover2(300.125,265.9166666666667));
		add(entities.clover2(303.65625,215.375));
		add(entities.clover2(311.59375,172.45833333333334));
		add(entities.clover2(315.03125,195.08333333333334));
		add(entities.clover2(335.40625,230.875));
		add(entities.clover2(337.125,221.91666666666666));
		add(entities.clover2(43.21875,111.45833333333333));
		add(entities.clover2(56.15625,146.04166666666666));
		add(entities.clover2(82.21875,163.54166666666666));
		add(entities.clover2(94.6875,259.875));
		add(entities.clover2(99.875,223.04166666666666));
		add(entities.clover3(109.75,97.79166666666667));
		add(entities.clover3(115.375,98.16666666666667));
		add(entities.clover3(116.65625,245.875));
		add(entities.clover3(122.1875,266.9166666666667));
		add(entities.clover3(122.6875,125.20833333333333));
		add(entities.clover3(130.59375,95.58333333333333));
		add(entities.clover3(133.46875,103.375));
		add(entities.clover3(134.84375,93.79166666666667));
		add(entities.clover3(135.21875,279.5833333333333));
		add(entities.clover3(141.625,249.33333333333334));
		add(entities.clover3(149.03125,214.91666666666666));
		add(entities.clover3(149.1875,249.5));
		add(entities.clover3(160.78125,230.33333333333334));
		add(entities.clover3(170.9375,172.58333333333334));
		add(entities.clover3(194.46875,219.58333333333334));
		add(entities.clover3(195.28125,178.75));
		add(entities.clover3(195.875,218.70833333333334));
		add(entities.clover3(2.875,256.8333333333333));
		add(entities.clover3(202.75,170.33333333333334));
		add(entities.clover3(206.15625,165.79166666666666));
		add(entities.clover3(209.3125,79.29166666666667));
		add(entities.clover3(218.0625,163.375));
		add(entities.clover3(226.65625,177.75));
		add(entities.clover3(230.625,76.08333333333333));
		add(entities.clover3(233.21875,73.33333333333333));
		add(entities.clover3(270.9375,29.791666666666668));
		add(entities.clover3(273.4375,23.583333333333332));
		add(entities.clover3(274.40625,25.458333333333332));
		add(entities.clover3(274.9375,37.875));
		add(entities.clover3(275.84375,212.70833333333334));
		add(entities.clover3(276.34375,154.25));
		add(entities.clover3(276.84375,28.583333333333332));
		add(entities.clover3(277.0625,100.54166666666667));
		add(entities.clover3(277.71875,109.29166666666667));
		add(entities.clover3(277.875,95.91666666666667));
		add(entities.clover3(279.46875,155.83333333333334));
		add(entities.clover3(282.46875,112.66666666666667));
		add(entities.clover3(284.53125,113.625));
		add(entities.clover3(300.5625,268.4166666666667));
		add(entities.clover3(302.78125,164.20833333333334));
		add(entities.clover3(305.5,125.33333333333333));
		add(entities.clover3(313.34375,103.58333333333333));
		add(entities.clover3(328.09375,179.08333333333334));
		add(entities.clover3(335.75,230));
		add(entities.clover3(336.46875,221));
		add(entities.clover3(338.15625,275.6666666666667));
		add(entities.clover3(349.0625,230.125));
		add(entities.clover3(43.28125,112.45833333333333));
		add(entities.clover3(54.21875,148.08333333333334));
		add(entities.clover3(59.6875,244.08333333333334));
		add(entities.clover3(78.34375,279.625));
		add(entities.clover3(91.59375,171.625));
		add(entities.clover3(94.15625,173.45833333333334));
		add(entities.clover3(99.4375,218.16666666666666));
		add(entities.clover4(112.625,130.79166666666666));
		add(entities.clover4(116.75,243.95833333333334));
		add(entities.clover4(125.40625,126.75));
		add(entities.clover4(126.1875,125.125));
		add(entities.clover4(129.5625,94.41666666666667));
		add(entities.clover4(130.1875,152.41666666666666));
		add(entities.clover4(133.09375,102.83333333333333));
		add(entities.clover4(137.875,119.54166666666667));
		add(entities.clover4(139.9375,96.70833333333333));
		add(entities.clover4(141.125,117.83333333333333));
		add(entities.clover4(147.1875,151.91666666666666));
		add(entities.clover4(147.40625,247.75));
		add(entities.clover4(148.71875,138.04166666666666));
		add(entities.clover4(149.0625,133.75));
		add(entities.clover4(150.46875,207.70833333333334));
		add(entities.clover4(150.75,215.58333333333334));
		add(entities.clover4(16.03125,266.75));
		add(entities.clover4(16.625,267.6666666666667));
		add(entities.clover4(162.03125,261.5833333333333));
		add(entities.clover4(166.28125,223.375));
		add(entities.clover4(166.90625,249.04166666666666));
		add(entities.clover4(173.59375,173.41666666666666));
		add(entities.clover4(174.59375,226.08333333333334));
		add(entities.clover4(188.9375,231.33333333333334));
		add(entities.clover4(190.125,231.70833333333334));
		add(entities.clover4(194.84375,217.875));
		add(entities.clover4(196.28125,222));
		add(entities.clover4(196.53125,167));
		add(entities.clover4(2.09375,258.25));
		add(entities.clover4(201.21875,191.875));
		add(entities.clover4(209.25,23.208333333333332));
		add(entities.clover4(212.09375,191.875));
		add(entities.clover4(225.5625,80.08333333333333));
		add(entities.clover4(227.84375,184.16666666666666));
		add(entities.clover4(234.96875,249.625));
		add(entities.clover4(235.9375,13.166666666666666));
		add(entities.clover4(236.1875,194.04166666666666));
		add(entities.clover4(236.21875,219.20833333333334));
		add(entities.clover4(236.5625,158.29166666666666));
		add(entities.clover4(248.09375,219.83333333333334));
		add(entities.clover4(249.1875,215.25));
		add(entities.clover4(266.1875,51.166666666666664));
		add(entities.clover4(272.09375,72.375));
		add(entities.clover4(273,70.83333333333333));
		add(entities.clover4(275.0625,25.125));
		add(entities.clover4(277.03125,39.208333333333336));
		add(entities.clover4(279.15625,154.08333333333334));
		add(entities.clover4(281.875,177));
		add(entities.clover4(282.84375,114.79166666666667));
		add(entities.clover4(282.90625,177.625));
		add(entities.clover4(301.0625,143.91666666666666));
		add(entities.clover4(311.6875,282.1666666666667));
		add(entities.clover4(334.375,176));
		add(entities.clover4(337.875,231.625));
		add(entities.clover4(346.625,35.958333333333336));
		add(entities.clover4(45.875,220.75));
		add(entities.clover4(59.96875,245.79166666666666));
		add(entities.clover4(82.375,164.70833333333334));
		add(entities.clover4(90.875,176.08333333333334));
		add(entities.clover4(96.375,256.4583333333333));
		add(entities.clover4(98.71875,219.41666666666666));
		add(entities.cloverPatch3(100.5,220.375));
		add(entities.cloverPatch3(111.84375,106.58333333333333));
		add(entities.cloverPatch3(141.71875,251.66666666666666));
		add(entities.cloverPatch3(147.375,151.66666666666666));
		add(entities.cloverPatch3(150.59375,207.41666666666666));
		add(entities.cloverPatch3(151.0625,215.625));
		add(entities.cloverPatch3(174.84375,226.41666666666666));
		add(entities.cloverPatch3(187.65625,180.79166666666666));
		add(entities.cloverPatch3(206.40625,165.5));
		add(entities.cloverPatch3(206.78125,265.9583333333333));
		add(entities.cloverPatch3(209.3125,142.5));
		add(entities.cloverPatch3(232.4375,167.875));
		add(entities.cloverPatch3(233.59375,73.08333333333333));
		add(entities.cloverPatch3(236.84375,196.20833333333334));
		add(entities.cloverPatch3(238.6875,217.625));
		add(entities.cloverPatch3(276.5,25.75));
		add(entities.cloverPatch3(277.5,210.33333333333334));
		add(entities.cloverPatch3(278.03125,150.375));
		add(entities.cloverPatch3(280.75,207.16666666666666));
		add(entities.cloverPatch3(281,178.375));
		add(entities.cloverPatch3(300.875,87));
		add(entities.cloverPatch3(303.53125,142.25));
		add(entities.cloverPatch3(333.625,124.875));
		add(entities.cloverPatch3(344.46875,210.45833333333334));
		add(entities.cloverPatch3(345.4375,34.041666666666664));
		add(entities.cloverPatch3(36.09375,77.95833333333333));
		add(entities.cloverPatch3(60.5,78));
		add(entities.cloverPatch3(91.90625,172.125));
		add(entities.cloverPatch3(96.96875,259.5));
		add(entities.cloverPatch4(106.65625,205.04166666666666));
		add(entities.cloverPatch4(129.6875,47.916666666666664));
		add(entities.cloverPatch4(129.84375,150.75));
		add(entities.cloverPatch4(133.25,94.125));
		add(entities.cloverPatch4(139.6875,120.54166666666667));
		add(entities.cloverPatch4(150.21875,134.875));
		add(entities.cloverPatch4(153.9375,76.58333333333333));
		add(entities.cloverPatch4(163.65625,247.66666666666666));
		add(entities.cloverPatch4(176.90625,160.875));
		add(entities.cloverPatch4(191.03125,255.08333333333334));
		add(entities.cloverPatch4(194.40625,220.25));
		add(entities.cloverPatch4(207.15625,263.875));
		add(entities.cloverPatch4(207.5,140.625));
		add(entities.cloverPatch4(212.78125,79.625));
		add(entities.cloverPatch4(213.09375,193.125));
		add(entities.cloverPatch4(218.15625,177.875));
		add(entities.cloverPatch4(222.15625,264.7916666666667));
		add(entities.cloverPatch4(233.65625,165.625));
		add(entities.cloverPatch4(234.28125,248.04166666666666));
		add(entities.cloverPatch4(234.96875,194.875));
		add(entities.cloverPatch4(238.78125,156.125));
		add(entities.cloverPatch4(240.40625,11.375));
		add(entities.cloverPatch4(250.625,218.79166666666666));
		add(entities.cloverPatch4(257.25,196.25));
		add(entities.cloverPatch4(258.46875,72.33333333333333));
		add(entities.cloverPatch4(262.8125,162.125));
		add(entities.cloverPatch4(276.5,98.29166666666667));
		add(entities.cloverPatch4(278.9375,147.66666666666666));
		add(entities.cloverPatch4(282.125,181.41666666666666));
		add(entities.cloverPatch4(309.5625,170));
		add(entities.cloverPatch4(309.875,100.58333333333333));
		add(entities.cloverPatch4(333.5,149.29166666666666));
		add(entities.cloverPatch4(347.28125,283.5416666666667));
		add(entities.cloverPatch4(349.0625,216.16666666666666));
		add(entities.cloverPatch4(43.625,124.375));
		add(entities.cloverPatch4(63.1875,285.375));
		add(entities.cloverPatch4(66.5,266.4166666666667));
		add(entities.cloverPatch4(80.53125,245.58333333333334));
		add(entities.cloverPatch4(81.625,186.79166666666666));
		add(entities.cloverPatch4(97.4375,257.4166666666667));
		add(entities.cloverPatch5(103.09375,155.95833333333334));
		add(entities.cloverPatch5(105.0625,138.83333333333334));
		add(entities.cloverPatch5(107.0625,191.70833333333334));
		add(entities.cloverPatch5(113.28125,129.375));
		add(entities.cloverPatch5(113.71875,98.20833333333333));
		add(entities.cloverPatch5(116.28125,92.66666666666667));
		add(entities.cloverPatch5(117.53125,244.75));
		add(entities.cloverPatch5(122.8125,267.8333333333333));
		add(entities.cloverPatch5(130.84375,50.291666666666664));
		add(entities.cloverPatch5(132,278.0416666666667));
		add(entities.cloverPatch5(134.09375,95.41666666666667));
		add(entities.cloverPatch5(134.96875,101.58333333333333));
		add(entities.cloverPatch5(138.65625,95.70833333333333));
		add(entities.cloverPatch5(141.3125,251.08333333333334));
		add(entities.cloverPatch5(141.46875,119.41666666666667));
		add(entities.cloverPatch5(142.65625,120.66666666666667));
		add(entities.cloverPatch5(147.75,249.41666666666666));
		add(entities.cloverPatch5(150.8125,136.5));
		add(entities.cloverPatch5(151.25,214));
		add(entities.cloverPatch5(152.1875,262.5));
		add(entities.cloverPatch5(154,79.29166666666667));
		add(entities.cloverPatch5(157.125,171.375));
		add(entities.cloverPatch5(16.4375,265.4166666666667));
		add(entities.cloverPatch5(162.40625,262.875));
		add(entities.cloverPatch5(165.90625,249.04166666666666));
		add(entities.cloverPatch5(169.90625,144.58333333333334));
		add(entities.cloverPatch5(175.5625,179.58333333333334));
		add(entities.cloverPatch5(186.53125,182.625));
		add(entities.cloverPatch5(198.96875,165.54166666666666));
		add(entities.cloverPatch5(2.84375,244.25));
		add(entities.cloverPatch5(200.6875,192.75));
		add(entities.cloverPatch5(204.15625,169.70833333333334));
		add(entities.cloverPatch5(209.4375,265.3333333333333));
		add(entities.cloverPatch5(210.5,22.916666666666668));
		add(entities.cloverPatch5(211.59375,227.79166666666666));
		add(entities.cloverPatch5(214.5625,81.70833333333333));
		add(entities.cloverPatch5(224.1875,263.875));
		add(entities.cloverPatch5(226.6875,80.5));
		add(entities.cloverPatch5(229.46875,185));
		add(entities.cloverPatch5(232.03125,74.79166666666667));
		add(entities.cloverPatch5(234.90625,197.54166666666666));
		add(entities.cloverPatch5(236.96875,247.91666666666666));
		add(entities.cloverPatch5(237.78125,158.66666666666666));
		add(entities.cloverPatch5(241.0625,13.083333333333334));
		add(entities.cloverPatch5(251.09375,215.08333333333334));
		add(entities.cloverPatch5(258,198.04166666666666));
		add(entities.cloverPatch5(263.46875,164.75));
		add(entities.cloverPatch5(266.03125,49.416666666666664));
		add(entities.cloverPatch5(275.96875,38.333333333333336));
		add(entities.cloverPatch5(276.34375,108.25));
		add(entities.cloverPatch5(278.71875,243.91666666666666));
		add(entities.cloverPatch5(280.75,176.95833333333334));
		add(entities.cloverPatch5(281.65625,221.45833333333334));
		add(entities.cloverPatch5(281.90625,150.45833333333334));
		add(entities.cloverPatch5(302.71875,184.54166666666666));
		add(entities.cloverPatch5(303.1875,126.66666666666667));
		add(entities.cloverPatch5(304.71875,216.29166666666666));
		add(entities.cloverPatch5(305.15625,144.70833333333334));
		add(entities.cloverPatch5(310.59375,163.625));
		add(entities.cloverPatch5(312.15625,252.58333333333334));
		add(entities.cloverPatch5(312.28125,102.125));
		add(entities.cloverPatch5(333.0625,176.41666666666666));
		add(entities.cloverPatch5(333.34375,230.5));
		add(entities.cloverPatch5(336.3125,222.25));
		add(entities.cloverPatch5(337.5625,247.54166666666666));
		add(entities.cloverPatch5(339.46875,275.9166666666667));
		add(entities.cloverPatch5(343.03125,208.04166666666666));
		add(entities.cloverPatch5(347.4375,281.7916666666667));
		add(entities.cloverPatch5(44.21875,126.04166666666667));
		add(entities.cloverPatch5(44.3125,111.33333333333333));
		add(entities.cloverPatch5(45.25,220.91666666666666));
		add(entities.cloverPatch5(55.15625,145.58333333333334));
		add(entities.cloverPatch5(61.84375,244.25));
		add(entities.cloverPatch5(66.65625,284.125));
		add(entities.cloverPatch5(68,264.25));
		add(entities.cloverPatch5(74.46875,220.41666666666666));
		add(entities.cloverPatch5(76.0625,277.6666666666667));
		add(entities.cloverPatch5(81.09375,185.04166666666666));
		add(entities.cloverPatch5(81.34375,163.375));
		add(entities.cloverPatch5(87.625,90.16666666666667));
		add(entities.cloverPatch5(93.21875,174));
		add(entities.cloverPatch5(95.28125,261.1666666666667));
		add(entities.cloverPatch5(95.53125,256.625));
		add(entities.cloverPatch6(1.125,257.2083333333333));
		add(entities.cloverPatch6(100.125,219.41666666666666));
		add(entities.cloverPatch6(116.59375,149.91666666666666));
		add(entities.cloverPatch6(119.8125,28.916666666666668));
		add(entities.cloverPatch6(125.96875,159.54166666666666));
		add(entities.cloverPatch6(127.96875,179.29166666666666));
		add(entities.cloverPatch6(129.5,153.16666666666666));
		add(entities.cloverPatch6(135.46875,72.83333333333333));
		add(entities.cloverPatch6(141.875,122.04166666666667));
		add(entities.cloverPatch6(148.625,149.625));
		add(entities.cloverPatch6(149.96875,206.29166666666666));
		add(entities.cloverPatch6(156.09375,171.95833333333334));
		add(entities.cloverPatch6(163.84375,263.375));
		add(entities.cloverPatch6(167.15625,222.16666666666666));
		add(entities.cloverPatch6(172.15625,173));
		add(entities.cloverPatch6(176.53125,221.625));
		add(entities.cloverPatch6(189.125,257.4583333333333));
		add(entities.cloverPatch6(189.6875,230.29166666666666));
		add(entities.cloverPatch6(191.15625,148.08333333333334));
		add(entities.cloverPatch6(196.3125,179.45833333333334));
		add(entities.cloverPatch6(207.8125,213.58333333333334));
		add(entities.cloverPatch6(210.03125,140.20833333333334));
		add(entities.cloverPatch6(214.125,194.79166666666666));
		add(entities.cloverPatch6(229.78125,168.29166666666666));
		add(entities.cloverPatch6(238.21875,13.125));
		add(entities.cloverPatch6(238.3125,216.70833333333334));
		add(entities.cloverPatch6(242.28125,199.33333333333334));
		add(entities.cloverPatch6(257.15625,192.83333333333334));
		add(entities.cloverPatch6(273.15625,71.625));
		add(entities.cloverPatch6(274.65625,26.916666666666668));
		add(entities.cloverPatch6(276.90625,153.08333333333334));
		add(entities.cloverPatch6(279.09375,213));
		add(entities.cloverPatch6(3,241.54166666666666));
		add(entities.cloverPatch6(310.375,281.3333333333333));
		add(entities.cloverPatch6(311.625,267));
		add(entities.cloverPatch6(312,194.20833333333334));
		add(entities.cloverPatch6(333.875,143.41666666666666));
		add(entities.cloverPatch6(335.46875,155.29166666666666));
		add(entities.cloverPatch6(335.75,215.66666666666666));
		add(entities.cloverPatch6(347.9375,284.8333333333333));
		add(entities.cloverPatch6(348.1875,219.91666666666666));
		add(entities.cloverPatch6(37,80.58333333333333));
		add(entities.cloverPatch6(51.75,84.33333333333333));
		add(entities.cloverPatch6(55.28125,147.16666666666666));
		add(entities.cloverPatch6(64,74.25));
		add(entities.cloverPatch6(65.4375,284.8333333333333));
		add(entities.cloverPatch6(81.28125,247.08333333333334));
		add(entities.cloverPatch6(87.53125,210.79166666666666));
		add(entities.cloverPatch7(104.15625,139.45833333333334));
		add(entities.cloverPatch7(116.59375,148.70833333333334));
		add(entities.cloverPatch7(118.09375,243.70833333333334));
		add(entities.cloverPatch7(125.34375,124.125));
		add(entities.cloverPatch7(127.4375,125.25));
		add(entities.cloverPatch7(132.5625,277.2916666666667));
		add(entities.cloverPatch7(137.28125,36.625));
		add(entities.cloverPatch7(140.46875,122.125));
		add(entities.cloverPatch7(142.125,250.375));
		add(entities.cloverPatch7(148.53125,134.58333333333334));
		add(entities.cloverPatch7(150.28125,185.16666666666666));
		add(entities.cloverPatch7(152.6875,264.4166666666667));
		add(entities.cloverPatch7(155.84375,170.79166666666666));
		add(entities.cloverPatch7(160.3125,230.875));
		add(entities.cloverPatch7(164.46875,249.25));
		add(entities.cloverPatch7(166.875,220.83333333333334));
		add(entities.cloverPatch7(17.5,266.9166666666667));
		add(entities.cloverPatch7(171.71875,171.58333333333334));
		add(entities.cloverPatch7(176.625,220.625));
		add(entities.cloverPatch7(177.0625,180.29166666666666));
		add(entities.cloverPatch7(187.15625,179.875));
		add(entities.cloverPatch7(189.40625,228.875));
		add(entities.cloverPatch7(192.71875,219.33333333333334));
		add(entities.cloverPatch7(195.125,221.75));
		add(entities.cloverPatch7(195.375,179.83333333333334));
		add(entities.cloverPatch7(2.4375,257.3333333333333));
		add(entities.cloverPatch7(2.84375,243.04166666666666));
		add(entities.cloverPatch7(208.53125,141.91666666666666));
		add(entities.cloverPatch7(209.71875,80.83333333333333));
		add(entities.cloverPatch7(210.40625,264.5));
		add(entities.cloverPatch7(210.65625,228.33333333333334));
		add(entities.cloverPatch7(216.8125,163.20833333333334));
		add(entities.cloverPatch7(223,266.4166666666667));
		add(entities.cloverPatch7(228.21875,208.75));
		add(entities.cloverPatch7(228.59375,185.625));
		add(entities.cloverPatch7(229.84375,166.83333333333334));
		add(entities.cloverPatch7(232.0625,72));
		add(entities.cloverPatch7(234.25,193.58333333333334));
		add(entities.cloverPatch7(236.625,249.5));
		add(entities.cloverPatch7(237,13.625));
		add(entities.cloverPatch7(248.625,218.45833333333334));
		add(entities.cloverPatch7(254.4375,199.45833333333334));
		add(entities.cloverPatch7(259.40625,197.70833333333334));
		add(entities.cloverPatch7(261.46875,194.375));
		add(entities.cloverPatch7(267.0625,49.583333333333336));
		add(entities.cloverPatch7(271.96875,70.58333333333333));
		add(entities.cloverPatch7(272.84375,27.25));
		add(entities.cloverPatch7(275.3125,154.33333333333334));
		add(entities.cloverPatch7(275.875,37.25));
		add(entities.cloverPatch7(275.9375,25.708333333333332));
		add(entities.cloverPatch7(277.15625,27));
		add(entities.cloverPatch7(278.40625,245.25));
		add(entities.cloverPatch7(282.0625,211.04166666666666));
		add(entities.cloverPatch7(282.3125,180));
		add(entities.cloverPatch7(283.375,113.70833333333333));
		add(entities.cloverPatch7(300.90625,165.70833333333334));
		add(entities.cloverPatch7(301.71875,191.95833333333334));
		add(entities.cloverPatch7(311.4375,280.7916666666667));
		add(entities.cloverPatch7(313.9375,220.58333333333334));
		add(entities.cloverPatch7(333.90625,132.66666666666666));
		add(entities.cloverPatch7(344.1875,209.70833333333334));
		add(entities.cloverPatch7(44.34375,112.79166666666667));
		add(entities.cloverPatch7(45.25,219.83333333333334));
		add(entities.cloverPatch7(56.34375,147.04166666666666));
		add(entities.cloverPatch7(56.5625,84.79166666666667));
		add(entities.cloverPatch7(60.71875,244.83333333333334));
		add(entities.cloverPatch7(64.8125,265.4583333333333));
		add(entities.cloverPatch7(65.25,283.625));
		add(entities.cloverPatch7(67.28125,265.25));
		add(entities.cloverPatch7(75,221.95833333333334));
		add(entities.cloverPatch7(91.8125,175.04166666666666));
		add(entities.cloverPatch7(97.59375,256.375));

		//weeds
		add(setFacingRight(entities.weedPatch(192.75,39.5)));
		add(entities.weedPatch(101.25,46.583333333333336));
		add(entities.weedPatch(120.84375,46.583333333333336));
		add(entities.weedPatch(133.875,40.666666666666664));
		add(setFacingRight(entities.weedPatch(172.375,43.375)));
		add(entities.weedPatch(218.5,44.375));
		add(entities.weedPatch2(279.5,42.875));
		add(entities.weedPatch(281.8125,46.583333333333336));
		add(entities.weedPatch(333.75,44.666666666666664));
		add(setFacingRight(entities.weedPatch2(337.09375,42)));
		add(entities.weedPatch2(194.8125,49.375));
		add(setFacingRight(entities.weedPatch2(222.78125,53.041666666666664)));
		add(entities.weedPatch(345.15625,51.666666666666664));
		add(entities.weedPatch2(344.875,48.333333333333336));
		add(entities.weedPatch2(261.59375,57.791666666666664));
		add(entities.weedPatch(59.75,69.08333333333333));
		add(setFacingRight(entities.weedPatch(59.84375,67.33333333333333)));
		add(entities.weedPatch2(61.28125,70.5));
		add(entities.weedPatch3(62.03125,68.875));
		add(entities.weedPatch2(69.28125,65.45833333333333));
		add(entities.weedPatch(215.25,71.79166666666667));
		add(setFacingRight(entities.weedPatch2(218.71875,71.5)));
		add(entities.weedPatch(73.09375,77.5));
		add(setFacingRight(entities.weed1(122.4375,79.58333333333333)));
		add(entities.weedPatch(166.59375,76.04166666666667));
		add(entities.weedPatch2(168.03125,78.125));
		add(setFacingRight(entities.weedPatch2(163.8125,77.625)));
		add(entities.weedPatch(177.0625,72.5));
		add(setFacingRight(entities.weedPatch(175.25,74.375)));
		add(entities.weedPatch(175.90625,79.79166666666667));
		add(entities.weedPatch2(178,76.04166666666667));
		add(entities.weedPatch3(178.65625,78.75));
		add(setFacingRight(entities.weedPatch4(122.3125,80.29166666666667)));
		add(entities.weedPatch2(150.09375,85.125));
		add(entities.weedPatch2(175.8125,82.29166666666667));
		add(setFacingRight(entities.weedPatch(178.65625,80.54166666666667)));
		add(entities.weedPatch(197.78125,85.20833333333333));
		add(entities.weedPatch2(195.75,83.29166666666667));
		add(entities.weedPatch(263.15625,84.29166666666667));
		add(entities.weedPatch2(264.90625,82.20833333333333));
		add(setFacingRight(entities.weedPatch2(261.625,81.75)));
		add(entities.weedPatch2(281.125,87.33333333333333));
		add(entities.weedPatch(303.90625,83.29166666666667));
		add(entities.weedPatch(344.59375,82.41666666666667));
		add(entities.weedPatch2(341.5,85.66666666666667));
		add(entities.weedPatch2(338.0625,86.5));
		add(entities.weedPatch2(49.59375,93.95833333333333));
		add(entities.weedPatch2(90.5,90.45833333333333));
		add(entities.weedPatch4(102.03125,89.54166666666667));
		add(setFacingRight(entities.weedPatch(112.375,93.20833333333333)));
		add(setFacingRight(entities.weedPatch3(113.1875,94.54166666666667)));
		add(entities.weedPatch4(114.40625,94.66666666666667));
		add(entities.weedPatch5(114.53125,93.41666666666667));
		add(setFacingRight(entities.weedPatch(337.09375,88.375)));
		add(entities.weedPatch4(335.3125,94.70833333333333));
		add(entities.weedPatch5(336.0625,93.58333333333333));
		add(entities.weedPatch2(338.0625,90.79166666666667));
		add(setFacingRight(entities.weedPatch5(339.34375,93.5)));
		add(entities.weedPatch2(345.28125,93.33333333333333));
		add(entities.weedPatch(347.125,95.95833333333333));
		add(entities.weedPatch(42.0625,102.54166666666667));
		add(entities.weedPatch2(63.21875,100.375));
		add(entities.weedPatch(207.8125,102.79166666666667));
		add(entities.weedPatch(284.65625,96.83333333333333));
		add(entities.weedPatch(307.03125,97.83333333333333));
		add(entities.weedPatch(338.21875,99.625));
		add(entities.weedPatch2(339.46875,97.29166666666667));
		add(setFacingRight(entities.weedPatch4(337.125,97.125)));
		add(entities.weedPatch2(347.53125,103.54166666666667));
		add(entities.weedPatch2(44.5,104.66666666666667));
		add(entities.weedPatch(73.375,111.95833333333333));
		add(setFacingRight(entities.weedPatch2(175.75,107)));
		add(entities.weedPatch(302.03125,105.375));
		add(entities.weedPatch(133.375,118.58333333333333));
		add(entities.weedPatch2(146.71875,114.66666666666667));
		add(entities.weedPatch(344.40625,127.5));
		add(entities.weedPatch2(346.96875,126.54166666666667));
		add(entities.weedPatch(65.28125,133.95833333333334));
		add(entities.weedPatch2(67.46875,135.66666666666666));
		add(entities.weedPatch4(67.84375,134.08333333333334));
		add(entities.weedPatch(284.6875,138.25));
		add(entities.weedPatch2(313.1875,138.54166666666666));
		add(entities.weedPatch(315.1875,142.58333333333334));
		add(entities.weedPatch(338.125,139.54166666666666));
		add(setFacingRight(entities.weedPatch2(339.4375,142.5)));
		add(entities.weedPatch(94.09375,148.08333333333334));
		add(entities.weedPatch2(102.375,147.16666666666666));
		add(entities.weedPatch2(126.96875,144.08333333333334));
		add(setFacingRight(entities.weedPatch(268.0625,153.5)));
		add(entities.weedPatch2(306.90625,159.08333333333334));
		add(entities.weedPatch(76.59375,162.41666666666666));
		add(entities.weedPatch(104.71875,164.08333333333334));
		add(entities.weedPatch(130.28125,164.625));
		add(entities.weedPatch(241.96875,164.75));
		add(entities.weedPatch(273.90625,163.16666666666666));
		add(entities.weedPatch(307.9375,160.5));
		add(setFacingRight(entities.weedPatch(144.3125,171.16666666666666)));
		add(entities.weedPatch(166.4375,172));
		add(entities.weedPatch(207.375,174.625));
		add(entities.weedPatch2(302.59375,175.16666666666666));
		add(entities.weedPatch(303.25,177.54166666666666));
		add(entities.weedPatch(182,187.625));
		add(entities.weedPatch(225.0625,191.83333333333334));
		add(entities.weedPatch(241.65625,188.45833333333334));
		add(entities.weedPatch2(307.9375,190.5));
		add(entities.weedPatch2(340,188.25));
		add(entities.weedPatch2(342.625,185.375));
		add(entities.weedPatch(78.6875,195.29166666666666));
		add(entities.weedPatch(164.1875,196.875));
		add(entities.weedPatch(271.3125,192.08333333333334));
		add(setFacingRight(entities.weedPatch2(274.65625,195)));
		add(entities.weedPatch(96.59375,205.5));
		add(setFacingRight(entities.weedPatch2(267.1875,207.54166666666666)));
		add(entities.weedPatch2(339.34375,216.625));
		add(entities.weedPatch2(341.5,219.66666666666666));
		add(setFacingRight(entities.weedPatch(338.53125,218.91666666666666)));
		add(entities.weedPatch(115.28125,228.875));
		add(entities.weedPatch2(307.375,227.91666666666666));
		add(entities.weedPatch(107.21875,247.20833333333334));
		add(setFacingRight(entities.weedPatch(69.53125,251.04166666666666)));
		add(entities.weedPatch(126.40625,251));
		add(setFacingRight(entities.weedPatch(170.1875,252.66666666666666)));
		add(entities.weedPatch(206.0625,250.25));
		add(entities.weedPatch2(281.0625,249.58333333333334));
		add(entities.weedPatch(283.6875,255.54166666666666));
		add(entities.weedPatch(350.21875,254.70833333333334));
		add(entities.weedPatch2(349.09375,253.75));
		add(entities.weedPatch(182.375,261.75));
		add(entities.weedPatch(221.84375,256.75));
		add(entities.weedPatch(308.5,258.4166666666667));
		add(setFacingRight(entities.weedPatch(51.1875,265.3333333333333)));
		add(entities.weedPatch(100.4375,266.75));
		add(entities.weedPatch(144.84375,265.1666666666667));
		add(entities.weedPatch(247,267.375));
		add(entities.weedPatch2(307.75,266.4583333333333));
		add(setFacingRight(entities.weedPatch(278.03125,278.7916666666667)));
		add(entities.weedPatch(94.09375,285.2916666666667));
		add(entities.weedPatch(205.75,285.875));
		add(entities.weedPatch(239.90625,284.25));
		add(entities.weedPatch(267.75,284.875));
		add(entities.weed1(160.125,47.625));
		add(entities.weed1(194.40625,231.875));
		add(entities.weed2(161.09375,47.375));
		add(entities.weed3(179.28125,221.66666666666666));
		add(entities.weedPatch(151.03125,47.333333333333336));
		add(entities.weedPatch4(165.0625,48.5));
		add(entities.weed1(104.4375,95.66666666666667));
		add(entities.weed1(109.78125,211.54166666666666));
		add(entities.weed1(119.90625,45.208333333333336));
		add(entities.weed1(12.5,256.375));
		add(entities.weed1(121.21875,214.66666666666666));
		add(entities.weed1(122.9375,28.958333333333332));
		add(entities.weed1(123.0625,55.416666666666664));
		add(entities.weed1(126.34375,105.625));
		add(entities.weed1(132.8125,211.70833333333334));
		add(entities.weed1(133.3125,214.45833333333334));
		add(entities.weed1(136.6875,177.125));
		add(entities.weed1(140.84375,78.95833333333333));
		add(entities.weed1(142.375,193.41666666666666));
		add(entities.weed1(146.21875,117.375));
		add(entities.weed1(151.5625,283.0833333333333));
		add(entities.weed1(154.21875,89.875));
		add(entities.weed1(164.09375,55.875));
		add(entities.weed1(168.6875,279.25));
		add(entities.weed1(171.53125,113.45833333333333));
		add(entities.weed1(179.625,188.54166666666666));
		add(entities.weed1(18.71875,118.41666666666667));
		add(entities.weed1(181.84375,93.79166666666667));
		add(entities.weed1(193.9375,286.125));
		add(entities.weed1(196.65625,282.7916666666667));
		add(entities.weed1(201.0625,148.25));
		add(entities.weed1(201.9375,220.29166666666666));
		add(entities.weed1(203.4375,228.83333333333334));
		add(entities.weed1(205.90625,197.58333333333334));
		add(entities.weed1(205.90625,99.45833333333333));
		add(entities.weed1(206.15625,182.66666666666666));
		add(entities.weed1(206.96875,200.29166666666666));
		add(entities.weed1(207.125,97.375));
		add(entities.weed1(208.125,208.41666666666666));
		add(entities.weed1(208.25,177.20833333333334));
		add(entities.weed1(214.90625,123.875));
		add(entities.weed1(218.5,100.70833333333333));
		add(entities.weed1(219.15625,207.04166666666666));
		add(entities.weed1(221.25,173.33333333333334));
		add(entities.weed1(221.78125,202.75));
		add(entities.weed1(222.15625,92.33333333333333));
		add(entities.weed1(222.34375,191.41666666666666));
		add(entities.weed1(224.0625,174.75));
		add(entities.weed1(226.53125,215.79166666666666));
		add(entities.weed1(226.625,48.041666666666664));
		add(entities.weed1(227.125,36.291666666666664));
		add(entities.weed1(227.53125,144.91666666666666));
		add(entities.weed1(232.125,44.708333333333336));
		add(entities.weed1(234.40625,29.791666666666668));
		add(entities.weed1(239.21875,177.75));
		add(entities.weed1(240.9375,59.083333333333336));
		add(entities.weed1(243.625,122));
		add(entities.weed1(244.15625,189));
		add(entities.weed1(244.75,172.16666666666666));
		add(entities.weed1(245.34375,176.79166666666666));
		add(entities.weed1(246.375,279.2916666666667));
		add(entities.weed1(252.5,138.25));
		add(entities.weed1(261.15625,178.25));
		add(entities.weed1(262.78125,206));
		add(entities.weed1(263.625,212.70833333333334));
		add(entities.weed1(264.09375,13.083333333333334));
		add(entities.weed1(270.34375,173.58333333333334));
		add(entities.weed1(276.375,169.16666666666666));
		add(entities.weed1(279.71875,77.04166666666667));
		add(entities.weed1(281.375,123.375));
		add(entities.weed1(282.71875,90.375));
		add(entities.weed1(284.625,222.5));
		add(entities.weed1(305.5,166.54166666666666));
		add(entities.weed1(306.34375,265.5416666666667));
		add(entities.weed1(307.21875,220.45833333333334));
		add(entities.weed1(310.03125,133.25));
		add(entities.weed1(310.15625,248.83333333333334));
		add(entities.weed1(311.09375,99.16666666666667));
		add(entities.weed1(312.4375,192.16666666666666));
		add(entities.weed1(314.3125,140.875));
		add(entities.weed1(315.21875,80.41666666666667));
		add(entities.weed1(315.4375,185.04166666666666));
		add(entities.weed1(328,180.08333333333334));
		add(entities.weed1(328.40625,151.70833333333334));
		add(entities.weed1(329.8125,164.33333333333334));
		add(entities.weed1(329.96875,220.70833333333334));
		add(entities.weed1(332.5625,251.79166666666666));
		add(entities.weed1(332.625,141.625));
		add(entities.weed1(333.90625,36));
		add(entities.weed1(334.96875,184.5));
		add(entities.weed1(336.625,110.5));
		add(entities.weed1(338.625,209.29166666666666));
		add(entities.weed1(338.9375,195.54166666666666));
		add(entities.weed1(341.40625,169.91666666666666));
		add(entities.weed1(341.53125,161.41666666666666));
		add(entities.weed1(347.5625,149.75));
		add(entities.weed1(347.96875,137.95833333333334));
		add(entities.weed1(349.90625,129.70833333333334));
		add(entities.weed1(51.53125,231.91666666666666));
		add(entities.weed1(51.625,101.66666666666667));
		add(entities.weed1(7.90625,267.875));
		add(entities.weed1(74,41.541666666666664));
		add(entities.weed1(78.75,265.7083333333333));
		add(entities.weed1(8.90625,267.5416666666667));
		add(entities.weed1(80.53125,218));
		add(entities.weed1(86.0625,280.6666666666667));
		add(entities.weed1(89.75,197.125));
		add(entities.weed1(95.5,95.95833333333333));
		add(entities.weed2(11.15625,255.08333333333334));
		add(entities.weed2(114.4375,96.75));
		add(entities.weed2(118.5,196.41666666666666));
		add(entities.weed2(121.0625,209.5));
		add(entities.weed2(123.53125,56.75));
		add(entities.weed2(124.34375,27.416666666666668));
		add(entities.weed2(13.40625,151.91666666666666));
		add(entities.weed2(158.5,106.83333333333333));
		add(entities.weed2(159.1875,181.29166666666666));
		add(entities.weed2(163.40625,218.25));
		add(entities.weed2(164.0625,54));
		add(entities.weed2(170.625,106.20833333333333));
		add(entities.weed2(172.5625,113.04166666666667));
		add(entities.weed2(176.65625,286.25));
		add(entities.weed2(179,281.625));
		add(entities.weed2(18.1875,118.58333333333333));
		add(entities.weed2(180.6875,191.16666666666666));
		add(entities.weed2(188.0625,115.375));
		add(entities.weed2(203.15625,226.08333333333334));
		add(entities.weed2(203.71875,149.16666666666666));
		add(entities.weed2(204.4375,176.58333333333334));
		add(entities.weed2(210.28125,206.66666666666666));
		add(entities.weed2(212.9375,207.66666666666666));
		add(entities.weed2(217.8125,227.16666666666666));
		add(entities.weed2(217.875,172.125));
		add(entities.weed2(218.40625,59.666666666666664));
		add(entities.weed2(218.90625,100.20833333333333));
		add(entities.weed2(220.28125,174.04166666666666));
		add(entities.weed2(220.8125,200.45833333333334));
		add(entities.weed2(223.75,190.54166666666666));
		add(entities.weed2(225.4375,219.20833333333334));
		add(entities.weed2(226.96875,143.95833333333334));
		add(entities.weed2(230.09375,229));
		add(entities.weed2(238,177.54166666666666));
		add(entities.weed2(238.65625,176.70833333333334));
		add(entities.weed2(244.9375,177.75));
		add(entities.weed2(258.34375,172.91666666666666));
		add(entities.weed2(261.46875,53.833333333333336));
		add(entities.weed2(261.71875,212.95833333333334));
		add(entities.weed2(262.15625,11));
		add(entities.weed2(270.09375,207.58333333333334));
		add(entities.weed2(270.125,136.66666666666666));
		add(entities.weed2(278.5,265.7916666666667));
		add(entities.weed2(303.8125,251.83333333333334));
		add(entities.weed2(304.21875,263.5833333333333));
		add(entities.weed2(304.25,101.29166666666667));
		add(entities.weed2(305.34375,76));
		add(entities.weed2(305.34375,82.20833333333333));
		add(entities.weed2(307.9375,80.41666666666667));
		add(entities.weed2(308.3125,230.29166666666666));
		add(entities.weed2(330.65625,208.54166666666666));
		add(entities.weed2(332.90625,207.70833333333334));
		add(entities.weed2(350.40625,19.583333333333332));
		add(entities.weed2(42.1875,209.70833333333334));
		add(entities.weed2(44.625,135.66666666666666));
		add(entities.weed2(51.5,100.33333333333333));
		add(entities.weed2(60.65625,54.541666666666664));
		add(entities.weed2(76.375,41.375));
		add(entities.weed2(8.5,268.8333333333333));
		add(entities.weed2(80.78125,216.83333333333334));
		add(entities.weed2(82.3125,53.458333333333336));
		add(entities.weed2(85.8125,282.5833333333333));
		add(entities.weed2(87.6875,125.58333333333333));
		add(entities.weed2(88.78125,112.70833333333333));
		add(entities.weed3(104.8125,231.25));
		add(entities.weed3(11.9375,257.3333333333333));
		add(entities.weed3(11.96875,255.54166666666666));
		add(entities.weed3(111.9375,175.54166666666666));
		add(entities.weed3(113.09375,93.25));
		add(entities.weed3(116.28125,94.95833333333333));
		add(entities.weed3(116.4375,18.791666666666668));
		add(entities.weed3(118.40625,203.20833333333334));
		add(entities.weed3(12.875,150.625));
		add(entities.weed3(120.71875,28.291666666666668));
		add(entities.weed3(123.84375,206.20833333333334));
		add(entities.weed3(125.75,192.875));
		add(entities.weed3(126.75,57));
		add(entities.weed3(13.15625,285.5416666666667));
		add(entities.weed3(131.625,194.375));
		add(entities.weed3(135.875,49.541666666666664));
		add(entities.weed3(140.28125,166.33333333333334));
		add(entities.weed3(142.875,43.208333333333336));
		add(entities.weed3(147.78125,117.5));
		add(entities.weed3(153.6875,194.75));
		add(entities.weed3(154.59375,195.66666666666666));
		add(entities.weed3(155.53125,192.875));
		add(entities.weed3(167.75,179));
		add(entities.weed3(167.75,277.7083333333333));
		add(entities.weed3(170.03125,206));
		add(entities.weed3(170.9375,205.54166666666666));
		add(entities.weed3(170.9375,206.29166666666666));
		add(entities.weed3(18.46875,119.16666666666667));
		add(entities.weed3(194.125,158.20833333333334));
		add(entities.weed3(20.96875,136.875));
		add(entities.weed3(201.4375,221.41666666666666));
		add(entities.weed3(203.9375,147.125));
		add(entities.weed3(205.125,182.875));
		add(entities.weed3(205.40625,179.75));
		add(entities.weed3(206.59375,199));
		add(entities.weed3(207.6875,38.208333333333336));
		add(entities.weed3(208,97.875));
		add(entities.weed3(217.625,174.75));
		add(entities.weed3(219.25,173.25));
		add(entities.weed3(219.375,99.33333333333333));
		add(entities.weed3(221.40625,208.29166666666666));
		add(entities.weed3(221.4375,90.54166666666667));
		add(entities.weed3(224.84375,190.875));
		add(entities.weed3(226.46875,143.08333333333334));
		add(entities.weed3(226.53125,158.70833333333334));
		add(entities.weed3(227.875,219.375));
		add(entities.weed3(229.65625,214.875));
		add(entities.weed3(230.15625,219.95833333333334));
		add(entities.weed3(230.28125,36.625));
		add(entities.weed3(233.46875,93.58333333333333));
		add(entities.weed3(237.65625,176.08333333333334));
		add(entities.weed3(238.625,137.79166666666666));
		add(entities.weed3(242.21875,122.125));
		add(entities.weed3(245,187.5));
		add(entities.weed3(246.8125,178.95833333333334));
		add(entities.weed3(248.625,105.41666666666667));
		add(entities.weed3(248.96875,58.333333333333336));
		add(entities.weed3(249.65625,172.33333333333334));
		add(entities.weed3(253.25,138.16666666666666));
		add(entities.weed3(256.71875,91.66666666666667));
		add(entities.weed3(260.46875,97.79166666666667));
		add(entities.weed3(262.65625,213.58333333333334));
		add(entities.weed3(266.03125,202.29166666666666));
		add(entities.weed3(268.125,140.79166666666666));
		add(entities.weed3(272.4375,87.33333333333333));
		add(entities.weed3(273.53125,168.04166666666666));
		add(entities.weed3(277.96875,264.6666666666667));
		add(entities.weed3(279.8125,96.83333333333333));
		add(entities.weed3(280.6875,85.20833333333333));
		add(entities.weed3(280.875,252.83333333333334));
		add(entities.weed3(300.625,104));
		add(entities.weed3(301.46875,252.54166666666666));
		add(entities.weed3(303.65625,151.83333333333334));
		add(entities.weed3(303.8125,166.79166666666666));
		add(entities.weed3(304.46875,262.625));
		add(entities.weed3(306.0625,76.125));
		add(entities.weed3(31.125,120.41666666666667));
		add(entities.weed3(310.34375,159.45833333333334));
		add(entities.weed3(312.65625,142.66666666666666));
		add(entities.weed3(328,260.8333333333333));
		add(entities.weed3(328.125,159.04166666666666));
		add(entities.weed3(329.46875,224.5));
		add(entities.weed3(329.96875,145.79166666666666));
		add(entities.weed3(330.03125,185.20833333333334));
		add(entities.weed3(332,252.41666666666666));
		add(entities.weed3(334.1875,186.125));
		add(entities.weed3(334.6875,110.95833333333333));
		add(entities.weed3(338.84375,285.2083333333333));
		add(entities.weed3(339.84375,169.04166666666666));
		add(entities.weed3(344.46875,21.375));
		add(entities.weed3(348.40625,150.70833333333334));
		add(entities.weed3(349.03125,130.20833333333334));
		add(entities.weed3(42.8125,210));
		add(entities.weed3(43.15625,209.625));
		add(entities.weed3(45.125,240.95833333333334));
		add(entities.weed3(50.9375,230.83333333333334));
		add(entities.weed3(6.40625,268.1666666666667));
		add(entities.weed3(62.21875,219.70833333333334));
		add(entities.weed3(78.53125,227.16666666666666));
		add(entities.weed3(79.6875,218.875));
		add(entities.weed3(89.0625,113.79166666666667));
		add(entities.weed3(96.09375,119.875));
		add(entities.weed3(96.46875,97.5));
		add(entities.weedPatch(103.3125,132.29166666666666));
		add(entities.weedPatch(108.15625,37.041666666666664));
		add(entities.weedPatch(109.59375,191.25));
		add(entities.weedPatch(109.71875,278.4583333333333));
		add(entities.weedPatch(111.375,176.58333333333334));
		add(entities.weedPatch(123.65625,131.625));
		add(entities.weedPatch(136.875,48));
		add(entities.weedPatch(14.625,284.1666666666667));
		add(entities.weedPatch(143.9375,40.958333333333336));
		add(entities.weedPatch(144.34375,208.66666666666666));
		add(entities.weedPatch(152.3125,226.91666666666666));
		add(entities.weedPatch(157.71875,182.29166666666666));
		add(entities.weedPatch(163.46875,52.833333333333336));
		add(entities.weedPatch(163.71875,215.5));
		add(entities.weedPatch(166.40625,137.20833333333334));
		add(entities.weedPatch(174.0625,158.75));
		add(entities.weedPatch(176.90625,98.41666666666667));
		add(entities.weedPatch(179.375,120.58333333333333));
		add(entities.weedPatch(205,226.79166666666666));
		add(entities.weedPatch(21.15625,137.25));
		add(entities.weedPatch(214.46875,128.79166666666666));
		add(entities.weedPatch(221.5,170.625));
		add(entities.weedPatch(233.96875,207.79166666666666));
		add(entities.weedPatch(244.40625,190.08333333333334));
		add(entities.weedPatch(265.6875,11.75));
		add(entities.weedPatch(272.5625,172.375));
		add(entities.weedPatch(277.46875,192.16666666666666));
		add(entities.weedPatch(279.15625,123.29166666666667));
		add(entities.weedPatch(303.90625,74.70833333333333));
		add(entities.weedPatch(305.125,29.166666666666668));
		add(entities.weedPatch(305.21875,19.458333333333332));
		add(entities.weedPatch(334.53125,280.4166666666667));
		add(entities.weedPatch(336.40625,17.875));
		add(entities.weedPatch(337.96875,158));
		add(entities.weedPatch(344.59375,152.91666666666666));
		add(entities.weedPatch(51,233.16666666666666));
		add(entities.weedPatch(84.90625,109.45833333333333));
		add(entities.weedPatch(91.0625,195.04166666666666));
		add(entities.weedPatch2(122.21875,36.666666666666664));
		add(entities.weedPatch2(122.59375,25.916666666666668));
		add(entities.weedPatch2(126.21875,55.125));
		add(entities.weedPatch2(134.09375,206.45833333333334));
		add(entities.weedPatch2(168.875,188.95833333333334));
		add(entities.weedPatch2(183.65625,160.20833333333334));
		add(entities.weedPatch2(194.0625,155.79166666666666));
		add(entities.weedPatch2(198,75.375));
		add(entities.weedPatch2(210.65625,40.125));
		add(entities.weedPatch2(210.8125,207.91666666666666));
		add(entities.weedPatch2(216.28125,247.70833333333334));
		add(entities.weedPatch2(218.8125,93.66666666666667));
		add(entities.weedPatch2(225,23.125));
		add(entities.weedPatch2(228.21875,216.91666666666666));
		add(entities.weedPatch2(232.15625,149.25));
		add(entities.weedPatch2(241.9375,99.20833333333333));
		add(entities.weedPatch2(25.71875,63.708333333333336));
		add(entities.weedPatch2(253.25,85.625));
		add(entities.weedPatch2(253.34375,285.125));
		add(entities.weedPatch2(254.5,90.875));
		add(entities.weedPatch2(258.28125,165.83333333333334));
		add(entities.weedPatch2(258.4375,147.75));
		add(entities.weedPatch2(265.65625,98.79166666666667));
		add(entities.weedPatch2(269.6875,140.58333333333334));
		add(entities.weedPatch2(307.34375,76.66666666666667));
		add(entities.weedPatch2(309.59375,218.58333333333334));
		add(entities.weedPatch2(312.53125,52.916666666666664));
		add(entities.weedPatch2(32.375,118.125));
		add(entities.weedPatch2(339.3125,216.41666666666666));
		add(entities.weedPatch2(342.6875,146.29166666666666));
		add(entities.weedPatch2(39.71875,143.875));
		add(entities.weedPatch2(39.71875,69.625));
		add(entities.weedPatch2(40.46875,118.91666666666667));
		add(entities.weedPatch2(63.03125,33.5));
		add(entities.weedPatch2(78,217.33333333333334));
		add(entities.weedPatch2(82.375,32.916666666666664));
		add(entities.weedPatch2(83.1875,18.416666666666668));
		add(entities.weedPatch2(99.46875,45.083333333333336));
		add(entities.weedPatch3(10.8125,256.9166666666667));
		add(entities.weedPatch3(108.46875,211.45833333333334));
		add(entities.weedPatch3(108.5625,14.041666666666666));
		add(entities.weedPatch3(108.625,189.625));
		add(entities.weedPatch3(109.34375,277.375));
		add(entities.weedPatch3(109.65625,38.666666666666664));
		add(entities.weedPatch3(111,175.33333333333334));
		add(entities.weedPatch3(118.4375,158.83333333333334));
		add(entities.weedPatch3(12.65625,282.875));
		add(entities.weedPatch3(120.53125,215.29166666666666));
		add(entities.weedPatch3(120.84375,207.75));
		add(entities.weedPatch3(122.5625,39.041666666666664));
		add(entities.weedPatch3(123.34375,27.291666666666668));
		add(entities.weedPatch3(125.5625,130.70833333333334));
		add(entities.weedPatch3(14.28125,118.54166666666667));
		add(entities.weedPatch3(142.21875,42));
		add(entities.weedPatch3(151.875,225.5));
		add(entities.weedPatch3(157.65625,180.70833333333334));
		add(entities.weedPatch3(162.09375,217.29166666666666));
		add(entities.weedPatch3(163.65625,214.125));
		add(entities.weedPatch3(164.28125,54.625));
		add(entities.weedPatch3(166.28125,135.79166666666666));
		add(entities.weedPatch3(168.0625,177.625));
		add(entities.weedPatch3(173.46875,157.16666666666666));
		add(entities.weedPatch3(180.5625,189.25));
		add(entities.weedPatch3(182.4375,136.875));
		add(entities.weedPatch3(186.09375,159.75));
		add(entities.weedPatch3(193.03125,157.33333333333334));
		add(entities.weedPatch3(196.78125,107.83333333333333));
		add(entities.weedPatch3(199,74.25));
		add(entities.weedPatch3(205.0625,180.91666666666666));
		add(entities.weedPatch3(205.34375,199.66666666666666));
		add(entities.weedPatch3(207.09375,50.291666666666664));
		add(entities.weedPatch3(217.0625,136.41666666666666));
		add(entities.weedPatch3(218.375,228.20833333333334));
		add(entities.weedPatch3(22.09375,122.33333333333333));
		add(entities.weedPatch3(220.03125,217.875));
		add(entities.weedPatch3(220.5625,201.70833333333334));
		add(entities.weedPatch3(220.75,206.83333333333334));
		add(entities.weedPatch3(222.46875,89.45833333333333));
		add(entities.weedPatch3(223.09375,187.91666666666666));
		add(entities.weedPatch3(224.5,217.58333333333334));
		add(entities.weedPatch3(225.25,142.58333333333334));
		add(entities.weedPatch3(225.53125,157.33333333333334));
		add(entities.weedPatch3(226.09375,35.083333333333336));
		add(entities.weedPatch3(228.34375,48.375));
		add(entities.weedPatch3(231.46875,227.66666666666666));
		add(entities.weedPatch3(231.71875,214.70833333333334));
		add(entities.weedPatch3(232.4375,209.25));
		add(entities.weedPatch3(233.75,92.125));
		add(entities.weedPatch3(238.40625,53.833333333333336));
		add(entities.weedPatch3(239.5625,92.875));
		add(entities.weedPatch3(24.3125,65.875));
		add(entities.weedPatch3(240.09375,176));
		add(entities.weedPatch3(242.4375,82.375));
		add(entities.weedPatch3(248.125,105.95833333333333));
		add(entities.weedPatch3(250.8125,29.458333333333332));
		add(entities.weedPatch3(251.90625,139.04166666666666));
		add(entities.weedPatch3(257.78125,276.0416666666667));
		add(entities.weedPatch3(257.90625,116.16666666666667));
		add(entities.weedPatch3(260.53125,95.75));
		add(entities.weedPatch3(262.65625,144.45833333333334));
		add(entities.weedPatch3(263,172.20833333333334));
		add(entities.weedPatch3(263.1875,11.333333333333334));
		add(entities.weedPatch3(263.25,214.5));
		add(entities.weedPatch3(263.96875,10.125));
		add(entities.weedPatch3(264.75,14.125));
		add(entities.weedPatch3(264.96875,100.125));
		add(entities.weedPatch3(265.0625,205.29166666666666));
		add(entities.weedPatch3(265.71875,210.125));
		add(entities.weedPatch3(269.8125,101.125));
		add(entities.weedPatch3(270.125,108.16666666666667));
		add(entities.weedPatch3(270.4375,135.16666666666666));
		add(entities.weedPatch3(274.71875,166.95833333333334));
		add(entities.weedPatch3(276.75,190.45833333333334));
		add(entities.weedPatch3(277.625,265.75));
		add(entities.weedPatch3(278.125,75.20833333333333));
		add(entities.weedPatch3(278.53125,86.29166666666667));
		add(entities.weedPatch3(280.59375,121.79166666666667));
		add(entities.weedPatch3(282.9375,95.08333333333333));
		add(entities.weedPatch3(302.6875,81.04166666666667));
		add(entities.weedPatch3(302.75,154.5));
		add(entities.weedPatch3(304.34375,107.16666666666667));
		add(entities.weedPatch3(307.125,30.625));
		add(entities.weedPatch3(307.8125,251.91666666666666));
		add(entities.weedPatch3(311.75,129.875));
		add(entities.weedPatch3(313.21875,54.375));
		add(entities.weedPatch3(313.96875,286.4583333333333));
		add(entities.weedPatch3(314.875,209.70833333333334));
		add(entities.weedPatch3(328.71875,261.75));
		add(entities.weedPatch3(332.78125,218.125));
		add(entities.weedPatch3(332.96875,161.5));
		add(entities.weedPatch3(333.4375,184.08333333333334));
		add(entities.weedPatch3(333.8125,278.75));
		add(entities.weedPatch3(335.09375,176.91666666666666));
		add(entities.weedPatch3(336.90625,195.79166666666666));
		add(entities.weedPatch3(336.96875,154));
		add(entities.weedPatch3(339.1875,283.6666666666667));
		add(entities.weedPatch3(345,150));
		add(entities.weedPatch3(349.3125,137.875));
		add(entities.weedPatch3(45.625,135.20833333333334));
		add(entities.weedPatch3(49.34375,277.9583333333333));
		add(entities.weedPatch3(50.4375,231.875));
		add(entities.weedPatch3(51.40625,276.6666666666667));
		add(entities.weedPatch3(51.6875,253.66666666666666));
		add(entities.weedPatch3(52.75,100));
		add(entities.weedPatch3(59.90625,65.16666666666667));
		add(entities.weedPatch3(6.75,266.625));
		add(entities.weedPatch3(61.03125,53.041666666666664));

		add(entities.weedPatch3(64.125,38.541666666666664));
		add(entities.weedPatch3(75.75,41.583333333333336));
		add(entities.weedPatch3(77.53125,226.75));
		add(entities.weedPatch3(78.53125,219.04166666666666));
		add(entities.weedPatch3(78.75,32.875));
		add(entities.weedPatch3(8.5625,63.625));
		add(entities.weedPatch3(83.4375,17.041666666666668));
		add(entities.weedPatch3(83.8125,283.2083333333333));
		add(entities.weedPatch3(84.875,281.0833333333333));
		add(entities.weedPatch3(85.15625,139.66666666666666));
		add(entities.weedPatch3(85.90625,53.5));
		add(entities.weedPatch3(88,112.91666666666667));
		add(entities.weedPatch3(9.0625,142.41666666666666));
		add(entities.weedPatch3(96.6875,118.625));
		add(entities.weedPatch3(97.375,129.91666666666666));
		add(entities.weedPatch3(97.46875,96.95833333333333));
		add(entities.weedPatch4(110.8125,44.5));
		add(entities.weedPatch4(116.53125,203));
		add(entities.weedPatch4(117.375,206.5));
		add(entities.weedPatch4(120.96875,210.625));
		add(entities.weedPatch4(123.9375,53.958333333333336));
		add(entities.weedPatch4(128.59375,57.208333333333336));
		add(entities.weedPatch4(131.78125,42.75));
		add(entities.weedPatch4(136.90625,214.375));
		add(entities.weedPatch4(136.9375,177.91666666666666));
		add(entities.weedPatch4(142.8125,209.625));
		add(entities.weedPatch4(142.90625,198.20833333333334));
		add(entities.weedPatch4(154.4375,193.04166666666666));
		add(entities.weedPatch4(167.28125,278.4166666666667));
		add(entities.weedPatch4(176.28125,284.5833333333333));
		add(entities.weedPatch4(188.5625,104.79166666666667));
		add(entities.weedPatch4(192.71875,100.04166666666667));
		add(entities.weedPatch4(200.03125,220.25));
		add(entities.weedPatch4(202.40625,147.54166666666666));
		add(entities.weedPatch4(204.5625,225.79166666666666));
		add(entities.weedPatch4(207.125,100.83333333333333));
		add(entities.weedPatch4(210.9375,37.875));
		add(entities.weedPatch4(211.90625,209.625));
		add(entities.weedPatch4(214,55.541666666666664));
		add(entities.weedPatch4(220.4375,58.333333333333336));
		add(entities.weedPatch4(225.90625,144.16666666666666));
		add(entities.weedPatch4(227.625,25.958333333333332));
		add(entities.weedPatch4(229.21875,218.45833333333334));
		add(entities.weedPatch4(233.1875,57.583333333333336));
		add(entities.weedPatch4(244.5,244.08333333333334));
		add(entities.weedPatch4(245.25,278.5416666666667));
		add(entities.weedPatch4(245.28125,178.66666666666666));
		add(entities.weedPatch4(248.375,83.70833333333333));
		add(entities.weedPatch4(252.6875,55.791666666666664));
		add(entities.weedPatch4(253.46875,283.7916666666667));
		add(entities.weedPatch4(254.25,87));
		add(entities.weedPatch4(255.15625,92.29166666666667));
		add(entities.weedPatch4(257.625,163.54166666666666));
		add(entities.weedPatch4(257.75,167.41666666666666));
		add(entities.weedPatch4(257.90625,173.375));
		add(entities.weedPatch4(264.0625,78.58333333333333));
		add(entities.weedPatch4(271.125,127.375));
		add(entities.weedPatch4(302.65625,223.58333333333334));
		add(entities.weedPatch4(304.90625,76.625));
		add(entities.weedPatch4(305.625,100.5));
		add(entities.weedPatch4(305.6875,168.66666666666666));
		add(entities.weedPatch4(308.90625,261.5416666666667));
		add(entities.weedPatch4(328.4375,250));
		add(entities.weedPatch4(332.15625,206.33333333333334));
		add(entities.weedPatch4(333.0625,96.25));
		add(entities.weedPatch4(339.8125,160.33333333333334));
		add(entities.weedPatch4(343.875,206.54166666666666));
		add(entities.weedPatch4(348.125,130.75));
		add(entities.weedPatch4(349.375,156.08333333333334));
		add(entities.weedPatch4(77.625,265.625));
		add(entities.weedPatch4(86.71875,53.166666666666664));
		add(entities.weedPatch4(99.21875,35.875));
		add(entities.weedPatch4(99.53125,34.458333333333336));
		add(entities.weedPatch5(100.375,35.541666666666664));
		add(entities.weedPatch5(105.28125,230.375));
		add(entities.weedPatch5(108.875,209.875));
		add(entities.weedPatch5(11.5,255.91666666666666));
		add(entities.weedPatch5(110.5,279.8333333333333));
		add(entities.weedPatch5(118.78125,201.79166666666666));
		add(entities.weedPatch5(121.375,39.875));
		add(entities.weedPatch5(121.96875,212));
		add(entities.weedPatch5(122,28.25));
		add(entities.weedPatch5(122.125,214.66666666666666));
		add(entities.weedPatch5(122.96875,130.70833333333334));
		add(entities.weedPatch5(127.8125,53.833333333333336));
		add(entities.weedPatch5(131.46875,38.791666666666664));
		add(entities.weedPatch5(14,151.04166666666666));
		add(entities.weedPatch5(142.125,199.375));
		add(entities.weedPatch5(142.78125,213.75));
		add(entities.weedPatch5(143.53125,40.208333333333336));
		add(entities.weedPatch5(147.4375,116.375));
		add(entities.weedPatch5(155.5,194.125));
		add(entities.weedPatch5(162.40625,214.29166666666666));
		add(entities.weedPatch5(164.21875,56.666666666666664));
		add(entities.weedPatch5(174.9375,157.25));
		add(entities.weedPatch5(176,113.41666666666667));
		add(entities.weedPatch5(181.59375,142.75));
		add(entities.weedPatch5(193.21875,122.66666666666667));
		add(entities.weedPatch5(200.5625,221.875));
		add(entities.weedPatch5(202.09375,109.125));
		add(entities.weedPatch5(204,200.04166666666666));
		add(entities.weedPatch5(208.53125,207.16666666666666));
		add(entities.weedPatch5(209.84375,210.375));
		add(entities.weedPatch5(218.53125,136.375));
		add(entities.weedPatch5(218.96875,219.25));
		add(entities.weedPatch5(219.90625,208.45833333333334));
		add(entities.weedPatch5(220.34375,172.20833333333334));
		add(entities.weedPatch5(222.46875,49.791666666666664));
		add(entities.weedPatch5(222.5625,91.29166666666667));
		add(entities.weedPatch5(226.59375,219.79166666666666));
		add(entities.weedPatch5(227.71875,143.375));
		add(entities.weedPatch5(229.1875,227.75));
		add(entities.weedPatch5(231.375,230.54166666666666));
		add(entities.weedPatch5(232.84375,150.66666666666666));
		add(entities.weedPatch5(235.71875,53.875));
		add(entities.weedPatch5(237.1875,137.45833333333334));
		add(entities.weedPatch5(239.96875,91.79166666666667));
		add(entities.weedPatch5(240.5625,29.916666666666668));
		add(entities.weedPatch5(242.125,52.291666666666664));
		add(entities.weedPatch5(243.125,186.79166666666666));
		add(entities.weedPatch5(244.28125,245.66666666666666));
		add(entities.weedPatch5(245.25,172.41666666666666));
		add(entities.weedPatch5(246.46875,178.29166666666666));
		add(entities.weedPatch5(256.3125,92.20833333333333));
		add(entities.weedPatch5(257.6875,277.625));
		add(entities.weedPatch5(257.71875,115.29166666666667));
		add(entities.weedPatch5(259.96875,97));
		add(entities.weedPatch5(262.09375,36.583333333333336));
		add(entities.weedPatch5(262.625,9.666666666666666));
		add(entities.weedPatch5(264.46875,208.45833333333334));
		add(entities.weedPatch5(265.40625,97.70833333333333));
		add(entities.weedPatch5(266.8125,166.70833333333334));
		add(entities.weedPatch5(271.28125,108.58333333333333));
		add(entities.weedPatch5(282.5625,100));
		add(entities.weedPatch5(301.78125,214.25));
		add(entities.weedPatch5(332,230.79166666666666));
		add(entities.weedPatch5(332.78125,157.45833333333334));
		add(entities.weedPatch5(332.78125,186));
		add(entities.weedPatch5(342.59375,34.416666666666664));
		add(entities.weedPatch5(348.125,141));
		add(entities.weedPatch5(348.53125,129));
		add(entities.weedPatch5(349.03125,152.45833333333334));
		add(entities.weedPatch5(349.3125,23.833333333333332));
		add(entities.weedPatch5(349.5625,176.33333333333334));
		add(entities.weedPatch5(351.34375,162.08333333333334));
		add(entities.weedPatch5(43.65625,210.20833333333334));
		add(entities.weedPatch5(43.6875,240.91666666666666));
		add(entities.weedPatch5(49.84375,230.66666666666666));
		add(entities.weedPatch5(50.21875,277.25));
		add(entities.weedPatch5(51.6875,252.58333333333334));
		add(entities.weedPatch5(57.4375,69.79166666666667));
		add(entities.weedPatch5(63.1875,217.83333333333334));
		add(entities.weedPatch5(7.3125,268.5833333333333));
		add(entities.weedPatch5(78.0625,216.20833333333334));
		add(entities.weedPatch5(81.90625,53.791666666666664));
		add(entities.weedPatch5(84.8125,282.7083333333333));
		add(entities.weedPatch5(86.46875,139.95833333333334));
		add(entities.weedPatch5(88.40625,114.20833333333333));
		add(entities.weedPatch5(96.65625,96.29166666666667));
		add(entities.weedPatch5(99.1875,47.5));

		//glowing mushrooms
		add(setFacingRight(entities.glowingMushroom2(123.65625, 33.5)));
		add(entities.glowingMushroom3(123.46875, 33.375));
		add(entities.glowingMushroom(123.46875, 33.625));
		add(setFacingRight(entities.glowingMushroom(9.25, 63.666666666666664)));
		add(entities.glowingMushroom(182.5, 59.875));
		add(entities.glowingMushroom2(275.625, 60.583333333333336));
		add(setFacingRight(entities.glowingMushroom(276.125, 60.625)));
		add(entities.glowingMushroom(36.1875, 66.75));
		add(entities.glowingMushroom(25.5625, 78.875));
		add(entities.glowingMushroom2(61.28125, 75.95833333333333));
		add(entities.glowingMushroom2(73.34375, 82.70833333333333));
		add(setFacingRight(entities.glowingMushroom2(103.34375, 96.41666666666667)));
		add(entities.glowingMushroom3(103.125, 96.20833333333333));
		add(entities.glowingMushroom(103.1875, 96.45833333333333));
		add(setFacingRight(entities.glowingMushroom2(40.5, 110.08333333333333)));
		add(entities.glowingMushroom3(39.96875, 109.20833333333333));
		add(setFacingRight(entities.glowingMushroom(40.3125, 109.20833333333333)));
		add(entities.glowingMushroom(40.28125, 109.70833333333333));
		add(entities.glowingMushroom3(57.875, 111.95833333333333));
		add(entities.glowingMushroom(330.625, 111.75));
		add(entities.glowingMushroom(91.09375, 135.375));
		add(setFacingRight(entities.glowingMushroom(140.78125, 133.29166666666666)));
		add(entities.glowingMushroom3(136.75, 134.08333333333334));
		add(entities.glowingMushroom3(145.15625, 133.95833333333334));
		add(setFacingRight(entities.glowingMushroom2(333.8125, 130.16666666666666)));
		add(entities.glowingMushroom3(334.3125, 130.75));
		add(entities.glowingMushroom(333.90625, 130.54166666666666));
		add(entities.glowingMushroom2(49.03125, 137.04166666666666));
		add(entities.glowingMushroom2(109.1875, 139));
		add(entities.glowingMushroom(131.3125, 137));
		add(setFacingRight(entities.glowingMushroom2(130.8125, 137)));
		add(entities.glowingMushroom2(131.5, 142.95833333333334));
		add(entities.glowingMushroom2(135.53125, 141.79166666666666));
		add(setFacingRight(entities.glowingMushroom3(131.28125, 138.04166666666666)));
		add(entities.glowingMushroom3(130.8125, 142.08333333333334));
		add(entities.glowingMushroom3(133.34375, 142.54166666666666));
		add(entities.glowingMushroom(132.78125, 142.45833333333334));
		add(entities.glowingMushroom(142.875, 137.875));
		add(setFacingRight(entities.glowingMushroom2(142.78125, 143.04166666666666)));
		add(entities.glowingMushroom3(137.84375, 140.75));
		add(setFacingRight(entities.glowingMushroom3(143.40625, 137)));
		add(entities.glowingMushroom2(145.375, 141.91666666666666));
		add(entities.glowingMushroom3(137.625, 157.875));
		add(setFacingRight(entities.glowingMushroom3(154.90625, 163.41666666666666)));
		add(entities.glowingMushroom(153.96875, 164.125));
		add(entities.glowingMushroom2(187.28125, 167.875));
		add(entities.glowingMushroom3(186.53125, 167.75));
		add(setFacingRight(entities.glowingMushroom(187, 167.91666666666666)));
		add(entities.glowingMushroom(249.25, 174.91666666666666));
		add(setFacingRight(entities.glowingMushroom2(248.40625, 172.75)));
		add(entities.glowingMushroom3(261.40625, 173.75));
		add(entities.glowingMushroom2(259.90625, 174.5));
		add(entities.glowingMushroom2(270.84375, 173.91666666666666));
		add(entities.glowingMushroom3(269.0625, 172.91666666666666));
		add(entities.glowingMushroom2(107.5625, 178.79166666666666));
		add(entities.glowingMushroom2(136.71875, 181.54166666666666));
		add(entities.glowingMushroom(136.5, 181.75));
		add(setFacingRight(entities.glowingMushroom(247.4375, 179.04166666666666)));
		add(entities.glowingMushroom2(245.84375, 178.5));
		add(setFacingRight(entities.glowingMushroom2(257.34375, 178.79166666666666)));
		add(entities.glowingMushroom(257.21875, 179.08333333333334));
		add(entities.glowingMushroom(265.53125, 179.33333333333334));
		add(entities.glowingMushroom2(249.03125, 188.25));
		add(entities.glowingMushroom(180.125, 203.41666666666666));
		add(entities.glowingMushroom(189.03125, 205.45833333333334));
		add(entities.glowingMushroom2(220.0625, 205.70833333333334));
		add(entities.glowingMushroom3(220.4375, 206.125));
		add(setFacingRight(entities.glowingMushroom(219.625, 205.95833333333334)));
		add(entities.glowingMushroom2(166.65625, 232.375));
		add(entities.glowingMushroom(166.3125, 232.45833333333334));
		add(entities.glowingMushroom(126.46875,208.95833333333334));
		add(entities.glowingMushroom(131.8125,203.95833333333334));
		add(entities.glowingMushroom(148.46875,7.375));
		add(entities.glowingMushroom(164.53125,3.5833333333333335));
		add(entities.glowingMushroom(166.75,14.916666666666666));
		add(entities.glowingMushroom(168.90625,59.375));
		add(entities.glowingMushroom(182.4375,255.20833333333334));
		add(entities.glowingMushroom(188.84375,249.45833333333334));
		add(entities.glowingMushroom(213.09375,32.875));
		add(entities.glowingMushroom(214.625,33.791666666666664));
		add(entities.glowingMushroom(227.28125,36.25));
		add(entities.glowingMushroom(230.46875,48));
		add(entities.glowingMushroom(233.40625,29.25));
		add(entities.glowingMushroom(233.75,29.25));
		add(entities.glowingMushroom(241.0625,29.5));
		add(entities.glowingMushroom(243.5625,29.25));
		add(entities.glowingMushroom(256.53125,53.25));
		add(entities.glowingMushroom(256.65625,53.583333333333336));
		add(entities.glowingMushroom(257.625,173.16666666666666));
		add(entities.glowingMushroom(267.21875,175.66666666666666));
		add(entities.glowingMushroom(278.875,253.375));
		add(entities.glowingMushroom(280.3125,253.16666666666666));
		add(entities.glowingMushroom(285.0625,287.125));
		add(entities.glowingMushroom(332.40625,122.375));
		add(entities.glowingMushroom(334.78125,267.0416666666667));
		add(entities.glowingMushroom(336.03125,252.75));
		add(entities.glowingMushroom(336.5625,103));
		add(entities.glowingMushroom(344.625,122.54166666666667));
		add(entities.glowingMushroom(345.0625,122.125));
		add(entities.glowingMushroom(348.53125,177.375));
		add(entities.glowingMushroom(92.875,112.29166666666667));
		add(entities.glowingMushroom2(127.03125,207));
		add(entities.glowingMushroom2(131.4375,202.625));
		add(entities.glowingMushroom2(164.34375,3.4583333333333335));
		add(entities.glowingMushroom2(167,14.458333333333334));
		add(entities.glowingMushroom2(167.25,59.166666666666664));
		add(entities.glowingMushroom2(182.1875,255.08333333333334));
		add(entities.glowingMushroom2(188.9375,249.08333333333334));
		add(entities.glowingMushroom2(230.28125,47.708333333333336));
		add(entities.glowingMushroom2(233.59375,29.083333333333332));
		add(entities.glowingMushroom2(240.90625,29.291666666666668));
		add(entities.glowingMushroom2(249.46875,174.625));
		add(entities.glowingMushroom2(256.8125,53.333333333333336));
		add(entities.glowingMushroom2(257.4375,172.83333333333334));
		add(entities.glowingMushroom2(272.875,177.16666666666666));
		add(entities.glowingMushroom2(280.53125,253.125));
		add(entities.glowingMushroom2(284.84375,287.0833333333333));
		add(entities.glowingMushroom2(335.03125,267));
		add(entities.glowingMushroom2(336.84375,102.83333333333333));
		add(entities.glowingMushroom2(344.375,122.25));
		add(entities.glowingMushroom2(348.71875,177.08333333333334));
		add(entities.glowingMushroom2(351.3125,176.29166666666666));
		add(entities.glowingMushroom2(92.71875,112.75));
		add(entities.glowingMushroom3(127.125,209.16666666666666));
		add(entities.glowingMushroom3(130,204.16666666666666));
		add(entities.glowingMushroom3(148.34375,7.166666666666667));
		add(entities.glowingMushroom3(164.96875,2.6666666666666665));
		add(entities.glowingMushroom3(167.5625,59.333333333333336));
		add(entities.glowingMushroom3(214.8125,33.708333333333336));
		add(entities.glowingMushroom3(227.5625,36.291666666666664));
		add(entities.glowingMushroom3(230.59375,47.75));
		add(entities.glowingMushroom3(241.21875,29.291666666666668));
		add(entities.glowingMushroom3(257,172.83333333333334));
		add(entities.glowingMushroom3(259.90625,179.375));
		add(entities.glowingMushroom3(267,175.70833333333334));
		add(entities.glowingMushroom3(272.6875,177.04166666666666));
		add(entities.glowingMushroom3(283.75,286.5833333333333));
		add(entities.glowingMushroom3(344.75,122.16666666666667));
		add(entities.glowingMushroom3(351.625,176.125));
		add(entities.glowingMushroom3(91.375,112.125));

		//foliage
		add(entities.foliage3l1(114.09375,100.625));
		add(entities.foliage3l1(120.34375,14.875));
		add(entities.foliage3l1(139.71875,49.333333333333336));
		add(entities.foliage3l1(15.65625,116.83333333333333));
		add(entities.foliage3l1(154.40625,92.95833333333333));
		add(entities.foliage3l1(160.34375,68.125));
		add(entities.foliage3l1(190.53125,125.91666666666667));
		add(entities.foliage3l1(190.96875,79.5));
		add(entities.foliage3l1(195.8125,78.79166666666667));
		add(entities.foliage3l1(198.71875,278.0416666666667));
		add(entities.foliage3l1(210.625,194.20833333333334));
		add(entities.foliage3l1(232.21875,191.91666666666666));
		add(entities.foliage3l1(235.46875,53.541666666666664));
		add(entities.foliage3l1(250.84375,160.125));
		add(entities.foliage3l1(251.5625,117.875));
		add(entities.foliage3l1(252.15625,188.875));
		add(entities.foliage3l1(266.625,37.208333333333336));
		add(entities.foliage3l1(274.53125,20.5));
		add(entities.foliage3l1(301.5,51.5));
		add(entities.foliage3l1(302.03125,130.375));
		add(entities.foliage3l1(331.65625,202.83333333333334));
		add(entities.foliage3l1(334.75,174.20833333333334));
		add(entities.foliage3l1(37.40625,205.125));
		add(entities.foliage3l1(41.5,220.91666666666666));
		add(entities.foliage3l1(71.84375,125.58333333333333));
		add(entities.foliage3l1(93.375,12.25));
		add(entities.foliage3l1flip(104.46875,60.291666666666664));
		add(entities.foliage3l1flip(107.25,105.75));
		add(entities.foliage3l1flip(117.875,259.1666666666667));
		add(entities.foliage3l1flip(135.25,284.2916666666667));
		add(entities.foliage3l1flip(170.75,118.91666666666667));
		add(entities.foliage3l1flip(177.1875,100.75));
		add(entities.foliage3l1flip(187.84375,81.875));
		add(entities.foliage3l1flip(192.28125,72.125));
		add(entities.foliage3l1flip(199.96875,54.458333333333336));
		add(entities.foliage3l1flip(208.125,100.45833333333333));
		add(entities.foliage3l1flip(212.625,217.83333333333334));
		add(entities.foliage3l1flip(222.1875,136.58333333333334));
		add(entities.foliage3l1flip(228.6875,36.75));
		add(entities.foliage3l1flip(236.15625,29.375));
		add(entities.foliage3l1flip(236.4375,92.875));128.2
		add(entities.foliage3l1flip(240.65625,151.29166666666666));
		add(entities.foliage3l1flip(262.09375,25.166666666666668));
		add(entities.foliage3l1flip(262.5,230.20833333333334));
		add(entities.foliage3l1flip(267.3125,162.95833333333334));
		add(entities.foliage3l1flip(267.3125,84.29166666666667));
		add(entities.foliage3l1flip(269.875,204.25));
		add(entities.foliage3l1flip(302.125,59.041666666666664));
		add(entities.foliage3l1flip(307.375,148.375));128.2
		add(entities.foliage3l1flip(312.4375,40.5));
		add(entities.foliage3l1flip(33.90625,111.625));
		add(entities.foliage3l1flip(332.21875,268.7916666666667));
		add(entities.foliage3l1flip(333.5,196.375));
		add(entities.foliage3l1flip(333.9375,84.75));
		add(entities.foliage3l1flip(336.5625,246.20833333333334));
		add(entities.foliage3l1flip(342.34375,110.5));
		add(entities.foliage3l1flip(343.09375,206.08333333333334));
		add(entities.foliage3l1flip(36.28125,60.416666666666664));
		add(entities.foliage3l1flip(5.90625,130.375));
		add(entities.foliage3l1flip(55.03125,244.625));
		add(entities.foliage3l1flip(55.25,69));
		add(entities.foliage3l1flip(65.375,102.20833333333333));
		add(entities.foliage3l1flip(84.21875,25.458333333333332));
		add(entities.foliage3l1flip(97.375,32.708333333333336));
		add(entities.foliage3l2(102.375,206.125));
		add(entities.foliage3l2(106.5625,106.16666666666667));
		add(entities.foliage3l2(14.65625,116.25));
		add(entities.foliage3l2(15.84375,277.4166666666667));
		add(entities.foliage3l2(183.84375,60.25));
		add(entities.foliage3l2(195.0625,78.66666666666667));
		add(entities.foliage3l2(200.8125,34.25));
		add(entities.foliage3l2(210,194.08333333333334));
		add(entities.foliage3l2(211.65625,217.875));
		add(entities.foliage3l2(212.625,203.95833333333334));
		add(entities.foliage3l2(229.15625,36.416666666666664));
		add(entities.foliage3l2(245.96875,214.83333333333334));
		add(entities.foliage3l2(250.25,159.54166666666666));
		add(entities.foliage3l2(262.75,229.375));
		add(entities.foliage3l2(263.53125,47.666666666666664));
		add(entities.foliage3l2(266.125,37.083333333333336));
		add(entities.foliage3l2(299.125,100.45833333333333));
		add(entities.foliage3l2(299.40625,86.04166666666667));
		add(entities.foliage3l2(300.9375,131.25));
		add(entities.foliage3l2(331.34375,69.54166666666667));
		add(entities.foliage3l2(334.375,84));
		add(entities.foliage3l2(337.09375,195.25));
		add(entities.foliage3l2(37.34375,204.41666666666666));
		add(entities.foliage3l2(45.34375,98.91666666666667));
		add(entities.foliage3l2(46.375,283.875));
		add(entities.foliage3l2(55.625,244.58333333333334));
		add(entities.foliage3l2(60.53125,49.333333333333336));
		add(entities.foliage3l2(63.9375,148.29166666666666));
		add(entities.foliage3l2(64.78125,102.16666666666667));
		add(entities.foliage3l2(71.5625,29.291666666666668));
		add(entities.foliage3l2(71.78125,124.91666666666667));
		add(entities.foliage3l2(83.46875,25.166666666666668));
		add(entities.foliage3l2(84.53125,255.54166666666666));
		add(entities.foliage3l2flip(118.59375,258.625));
		add(entities.foliage3l2flip(121.71875,282));
		add(entities.foliage3l2flip(128.53125,95.45833333333333));
		add(entities.foliage3l2flip(135.8125,284.0416666666667));
		add(entities.foliage3l2flip(143.625,278.4166666666667));
		add(entities.foliage3l2flip(173.6875,247.54166666666666));
		add(entities.foliage3l2flip(175.9375,124.70833333333333));
		add(entities.foliage3l2flip(188.34375,81.41666666666667));
		add(entities.foliage3l2flip(19.875,228.54166666666666));
		add(entities.foliage3l2flip(190.90625,178.75));
		add(entities.foliage3l2flip(199.5,45.875));
		add(entities.foliage3l2flip(212.34375,280.625));
		add(entities.foliage3l2flip(226.78125,276.9583333333333));
		add(entities.foliage3l2flip(23,133.79166666666666));
		add(entities.foliage3l2flip(23.09375,254.54166666666666));
		add(entities.foliage3l2flip(241.4375,259.2916666666667));
		add(entities.foliage3l2flip(246.5,151.58333333333334));
		add(entities.foliage3l2flip(252.15625,118.75));
		add(entities.foliage3l2flip(252.875,188.66666666666666));
		add(entities.foliage3l2flip(258.1875,53.541666666666664));
		add(entities.foliage3l2flip(283.09375,80.66666666666667));
		add(entities.foliage3l2flip(301.03125,287.2083333333333));
		add(entities.foliage3l2flip(311.5625,147.20833333333334));
		add(entities.foliage3l2flip(343,110.75));
		add(entities.foliage3l2flip(40.625,136.375));
		add(entities.foliage3l2flip(42.125,221.125));
		add(entities.foliage3l2flip(51.5625,128.29166666666666));
		add(entities.foliage3l2flip(97.0625,32.291666666666664));
		add(entities.foliage3l3(1.34375,27.541666666666668));
		add(entities.foliage3l3(103.15625,205.95833333333334));
		add(entities.foliage3l3(103.9375,59.583333333333336));
		add(entities.foliage3l3(133.03125,68.5));
		add(entities.foliage3l3(15.65625,115.70833333333333));
		add(entities.foliage3l3(153.53125,59.25));
		add(entities.foliage3l3(153.6875,92.66666666666667));
		add(entities.foliage3l3(157.6875,286.9166666666667));
		add(entities.foliage3l3(16.625,277.0833333333333));
		add(entities.foliage3l3(162.09375,67.5));
		add(entities.foliage3l3(184.59375,60.041666666666664));
		add(entities.foliage3l3(207.5,262.9166666666667));
		add(entities.foliage3l3(208.78125,100.04166666666667));
		add(entities.foliage3l3(213.5625,203.08333333333334));
		add(entities.foliage3l3(223.15625,287.0833333333333));
		add(entities.foliage3l3(225.125,141.33333333333334));
		add(entities.foliage3l3(231.625,191.45833333333334));
		add(entities.foliage3l3(235.9375,53.25));
		add(entities.foliage3l3(239.09375,100.79166666666667));
		add(entities.foliage3l3(249.625,53.416666666666664));
		add(entities.foliage3l3(253.03125,144));
		add(entities.foliage3l3(266.65625,204.91666666666666));
		add(entities.foliage3l3(266.90625,36.875));
		add(entities.foliage3l3(267.9375,145.29166666666666));
		add(entities.foliage3l3(275.625,20.625));
		add(entities.foliage3l3(298.78125,99.66666666666667));
		add(entities.foliage3l3(332.59375,202.29166666666666));
		add(entities.foliage3l3(334.25,173.625));
		add(entities.foliage3l3(37.125,60.166666666666664));
		add(entities.foliage3l3(38.1875,205.08333333333334));
		add(entities.foliage3l3(46.0625,283.4583333333333));
		add(entities.foliage3l3(46.28125,98.70833333333333));
		add(entities.foliage3l3(49.4375,221.875));
		add(entities.foliage3l3(52.3125,52.541666666666664));
		add(entities.foliage3l3(55.09375,244.04166666666666));
		add(entities.foliage3l3(61.0625,49.166666666666664));
		add(entities.foliage3l3(64.96875,148));
		add(entities.foliage3l3(65.6875,101.95833333333333));
		add(entities.foliage3l3(72.09375,29.166666666666668));
		add(entities.foliage3l3(73.125,125.625));
		add(entities.foliage3l3(86.03125,256));
		add(entities.foliage3l3(86.5625,45.916666666666664));
		add(entities.foliage3l3(88.5625,285.625));
		add(entities.foliage3l3flip(0.53125,277.5833333333333));
		add(entities.foliage3l3flip(100.46875,103.04166666666667));
		add(entities.foliage3l3flip(117.375,258.5));
		add(entities.foliage3l3flip(141.5,276.75));
		add(entities.foliage3l3flip(142,49.083333333333336));
		add(entities.foliage3l3flip(169.78125,119.33333333333333));
		add(entities.foliage3l3flip(172.9375,247.25));
		add(entities.foliage3l3flip(173.65625,286.1666666666667));
		add(entities.foliage3l3flip(177.71875,100.54166666666667));
		add(entities.foliage3l3flip(189.71875,125.25));
		add(entities.foliage3l3flip(19.40625,228.5));
		add(entities.foliage3l3flip(191.9375,178.625));
		add(entities.foliage3l3flip(192.03125,80.33333333333333));
		add(entities.foliage3l3flip(198,278.2916666666667));
		add(entities.foliage3l3flip(212.46875,216.95833333333334));
		add(entities.foliage3l3flip(22.5,254.125));
		add(entities.foliage3l3flip(226.3125,276.5833333333333));
		add(entities.foliage3l3flip(228.53125,36.25));
		add(entities.foliage3l3flip(23.34375,133.5));
		add(entities.foliage3l3flip(237,282));
		add(entities.foliage3l3flip(244.96875,151.29166666666666));
		add(entities.foliage3l3flip(257.65625,53.25));
		add(entities.foliage3l3flip(262.375,24.458333333333332));
		add(entities.foliage3l3flip(268.09375,84));
		add(entities.foliage3l3flip(268.125,162.41666666666666));
		add(entities.foliage3l3flip(310.78125,146.33333333333334));
		add(entities.foliage3l3flip(312.84375,279.75));
		add(entities.foliage3l3flip(33.5,111.29166666666667));
		add(entities.foliage3l3flip(333.03125,268.7083333333333));
		add(entities.foliage3l3flip(39.78125,136.125));
		add(entities.foliage3l3flip(4.96875,255.83333333333334));
		add(entities.foliage3l3flip(43.21875,154.125));
		add(entities.foliage3l3flip(5.6875,129.91666666666666));
		add(entities.foliage3l3flip(51.1875,127.875));
		add(entities.foliage3l3flip(55.59375,276.625));
		add(entities.foliage3l3flip(94.28125,12.208333333333334));
		add(entities.foliage3l4(113.71875,14.333333333333334));
		add(entities.foliage3l4(140.1875,100.83333333333333));
		add(entities.foliage3l4(147.375,59.916666666666664));
		add(entities.foliage3l4(175.125,124));
		add(entities.foliage3l4(177.03125,97.375));
		add(entities.foliage3l4(190.0625,194.5));
		add(entities.foliage3l4(200.75,179));
		add(entities.foliage3l4(204.6875,116.95833333333333));
		add(entities.foliage3l4(214.25,19.625));
		add(entities.foliage3l4(217.28125,85.04166666666667));
		add(entities.foliage3l4(228.4375,268.875));
		add(entities.foliage3l4(237.5625,195.25));
		add(entities.foliage3l4(282.59375,220.875));
		add(entities.foliage3l4(284.3125,199.5));
		add(entities.foliage3l4(332.78125,196.08333333333334));
		add(entities.foliage3l4(333.34375,83.875));
		add(entities.foliage3l4flip(115.90625,11.666666666666666));
		add(entities.foliage3l4flip(116.78125,27.083333333333332));
		add(entities.foliage3l4flip(128,29.5));
		add(entities.foliage3l4flip(144.75,85.25));
		add(entities.foliage3l4flip(193.1875,72.45833333333333));
		add(entities.foliage3l4flip(198.90625,83.375));
		add(entities.foliage3l4flip(204.25,246.79166666666666));
		add(entities.foliage3l4flip(206.65625,93.95833333333333));
		add(entities.foliage3l4flip(221.09375,135.91666666666666));
		add(entities.foliage3l4flip(228.1875,72.125));
		add(entities.foliage3l4flip(239.9375,231.45833333333334));
		add(entities.foliage3l4flip(249,104.5));
		add(entities.foliage3l4flip(269.0625,25.458333333333332));
		add(entities.foliage3l4flip(277,179.54166666666666));
		add(entities.foliage3l4flip(307.09375,87.29166666666667));
		add(entities.foliage3l4flip(313.90625,19.625));
		add(entities.foliage3l4flip(314.375,259.0416666666667));
		add(entities.foliage3l4flip(332.375,50.083333333333336));
		add(entities.foliage3l4flip(343.5,205.16666666666666));
		add(entities.foliage3l4flip(73.84375,46.916666666666664));

		//flowers
		add(entities.daisy(125.78125,214.08333333333334));
		add(entities.daisy(143.28125,204.58333333333334));
		add(entities.daisy(147.5,10.041666666666666));
		add(entities.daisy(150.75,249.25));
		add(entities.daisy(158.625,59.208333333333336));
		add(entities.daisy(169.125,129.25));
		add(entities.daisy(172.4375,94.45833333333333));
		add(entities.daisy(173.625,134.20833333333334));
		add(entities.daisy(176.90625,4.375));
		add(entities.daisy(177.46875,134.875));
		add(entities.daisy(179.0625,142.16666666666666));
		add(entities.daisy(187.59375,116.25));
		add(entities.daisy(189.1875,106));
		add(entities.daisy(189.5625,6));
		add(entities.daisy(189.9375,109.41666666666667));
		add(entities.daisy(19.21875,269));
		add(entities.daisy(190.03125,94));
		add(entities.daisy(190.625,138.70833333333334));
		add(entities.daisy(191.15625,99.75));
		add(entities.daisy(194.375,115.95833333333333));
		add(entities.daisy(198.03125,100.79166666666667));
		add(entities.daisy(207.15625,114.91666666666667));
		add(entities.daisy(214.03125,46.125));
		add(entities.daisy(215.34375,96.20833333333333));
		add(entities.daisy(217.09375,135.04166666666666));
		add(entities.daisy(217.28125,102.91666666666667));
		add(entities.daisy(218.25,147.125));
		add(entities.daisy(220.03125,89.875));
		add(entities.daisy(222.59375,121.95833333333333));
		add(entities.daisy(222.875,107.70833333333333));
		add(entities.daisy(225.9375,139.29166666666666));
		add(entities.daisy(231.6875,103.125));
		add(entities.daisy(232.59375,131.875));
		add(entities.daisy(234.625,252.66666666666666));
		add(entities.daisy(237.53125,99.95833333333333));
		add(entities.daisy(238.28125,165.04166666666666));
		add(entities.daisy(238.4375,245));
		add(entities.daisy(242.90625,85.625));
		add(entities.daisy(242.96875,142.54166666666666));
		add(entities.daisy(244.375,254.16666666666666));
		add(entities.daisy(244.71875,276.6666666666667));
		add(entities.daisy(246.5,149.95833333333334));
		add(entities.daisy(249.375,256.7083333333333));
		add(entities.daisy(250.625,114.70833333333333));
		add(entities.daisy(251.5625,262.5833333333333));
		add(entities.daisy(251.65625,90.20833333333333));
		add(entities.daisy(252.65625,93.375));
		add(entities.daisy(253.34375,54.666666666666664));
		add(entities.daisy(254.4375,173.875));
		add(entities.daisy(255.125,100.20833333333333));
		add(entities.daisy(255.21875,133.5));
		add(entities.daisy(255.625,177.95833333333334));
		add(entities.daisy(256.53125,284.1666666666667));
		add(entities.daisy(257.5,31.583333333333332));
		add(entities.daisy(262.625,103.375));
		add(entities.daisy(264.03125,94.70833333333333));
		add(entities.daisy(267.21875,281.4583333333333));
		add(entities.daisy(268.65625,131.79166666666666));
		add(entities.daisy(269.09375,174.70833333333334));
		add(entities.daisy(271.3125,286.8333333333333));
		add(entities.daisy(272.03125,121));
		add(entities.daisy(278.28125,277.4583333333333));
		add(entities.daisy(279.375,247.95833333333334));
		add(entities.daisy(280.875,259.875));
		add(entities.daisy(281.75,254.79166666666666));
		add(entities.daisy(285.34375,268.3333333333333));
		add(entities.daisy(285.625,255.5));
		add(entities.daisy(285.6875,286.5833333333333));
		add(entities.daisy(300.15625,29.791666666666668));
		add(entities.daisy(302.21875,39.166666666666664));
		add(entities.daisy(303.03125,73.20833333333333));
		add(entities.daisy(303.65625,17.958333333333332));
		add(entities.daisy(308.4375,78.04166666666667));
		add(entities.daisy(310.46875,268.25));
		add(entities.daisy(310.78125,59.125));
		add(entities.daisy(313.875,77.29166666666667));
		add(entities.daisy(334.15625,223.375));
		add(entities.daisy(338.96875,108.54166666666667));
		add(entities.daisy(339.90625,245.41666666666666));
		add(entities.daisy(341.5,173.16666666666666));
		add(entities.daisy(349.34375,139.75));
		add(entities.daisy(6.4375,234.33333333333334));
		add(entities.daisy(62.59375,262.2916666666667));
		add(entities.daisy(68,285.75));
		add(entities.daisy(73.75,130.58333333333334));
		add(entities.daisy(75.75,216.625));
		add(entities.daisy(77.5625,151.375));
		add(entities.daisy(92.5,125.29166666666667));
		add(entities.daisy(99.0625,130.16666666666666));
		add(entities.flaregun(232.5625,51.25));
		add(entities.flower1A(100.53125,264.7083333333333));
		add(entities.flower1A(101.75,32.333333333333336));
		add(entities.flower1A(103.25,127.04166666666667));
		add(entities.flower1A(104.65625,21.791666666666668));
		add(entities.flower1A(112.4375,31.541666666666668));
		add(entities.flower1A(114.96875,210.625));
		add(entities.flower1A(116.6875,200.08333333333334));
		add(entities.flower1A(118.3125,199.25));
		add(entities.flower1A(119.5625,215.58333333333334));
		add(entities.flower1A(12.65625,117.91666666666667));
		add(entities.flower1A(120.96875,210.33333333333334));
		add(entities.flower1A(122.375,212.125));
		add(entities.flower1A(123.1875,214.875));
		add(entities.flower1A(13.53125,229.95833333333334));
		add(entities.flower1A(138.53125,215.83333333333334));
		add(entities.flower1A(14.3125,242.66666666666666));
		add(entities.flower1A(141.03125,201.5));
		add(entities.flower1A(143.78125,212.29166666666666));
		add(entities.flower1A(144.21875,198.04166666666666));
		add(entities.flower1A(145.625,10.833333333333334));
		add(entities.flower1A(150.28125,60.083333333333336));
		add(entities.flower1A(151.46875,283.375));
		add(entities.flower1A(152.4375,172.58333333333334));
		add(entities.flower1A(158.34375,263.875));
		add(entities.flower1A(163.34375,59.916666666666664));
		add(entities.flower1A(165.3125,95.5));
		add(entities.flower1A(166.5625,56.416666666666664));
		add(entities.flower1A(168.5625,13.583333333333334));
		add(entities.flower1A(170.875,106.375));
		add(entities.flower1A(173.71875,3.4583333333333335));
		add(entities.flower1A(174.9375,136.54166666666666));
		add(entities.flower1A(177.03125,94.20833333333333));
		add(entities.flower1A(18.6875,229.20833333333334));
		add(entities.flower1A(182.6875,3.625));
		add(entities.flower1A(184.4375,252.625));
		add(entities.flower1A(187.53125,123.375));
		add(entities.flower1A(187.8125,3.7916666666666665));
		add(entities.flower1A(190.21875,138.08333333333334));
		add(entities.flower1A(193.90625,123.54166666666667));
		add(entities.flower1A(196.65625,283.0833333333333));
		add(entities.flower1A(198.6875,100.25));
		add(entities.flower1A(20.25,247.79166666666666));
		add(entities.flower1A(203.25,110.91666666666667));
		add(entities.flower1A(204.96875,35.166666666666664));
		add(entities.flower1A(209.09375,49.708333333333336));
		add(entities.flower1A(212.28125,124.375));
		add(entities.flower1A(214.03125,277.9583333333333));
		add(entities.flower1A(215.84375,25.833333333333332));
		add(entities.flower1A(217.5,101.95833333333333));
		add(entities.flower1A(218.375,138.41666666666666));
		add(entities.flower1A(218.625,38.041666666666664));
		add(entities.flower1A(220.4375,251.58333333333334));
		add(entities.flower1A(220.625,90.5));
		add(entities.flower1A(222.65625,108.79166666666667));
		add(entities.flower1A(223.0625,123.08333333333333));
		add(entities.flower1A(224.71875,134.16666666666666));
		add(entities.flower1A(226.28125,104.375));
		add(entities.flower1A(227.96875,92.16666666666667));
		add(entities.flower1A(229.125,47.666666666666664));
		add(entities.flower1A(23.3125,234));
		add(entities.flower1A(231.28125,36.833333333333336));
		add(entities.flower1A(232.21875,145.95833333333334));
		add(entities.flower1A(234.09375,133.45833333333334));
		add(entities.flower1A(235.875,264.75));
		add(entities.flower1A(237.03125,60.458333333333336));
		add(entities.flower1A(240.1875,84.125));
		add(entities.flower1A(241.5,28.791666666666668));
		add(entities.flower1A(243.65625,94.08333333333333));
		add(entities.flower1A(246.3125,286.9166666666667));
		add(entities.flower1A(247.125,103.20833333333333));
		add(entities.flower1A(247.46875,265.9166666666667));
		add(entities.flower1A(248.375,177.875));
		add(entities.flower1A(248.53125,143.04166666666666));
		add(entities.flower1A(249.125,245.875));
		add(entities.flower1A(249.4375,87.29166666666667));
		add(entities.flower1A(249.5625,262.4583333333333));
		add(entities.flower1A(25.15625,239.70833333333334));
		add(entities.flower1A(251.15625,158.95833333333334));
		add(entities.flower1A(251.21875,114.91666666666667));
		add(entities.flower1A(252.875,253.58333333333334));
		add(entities.flower1A(254.03125,98.08333333333333));
		add(entities.flower1A(255.21875,132.20833333333334));
		add(entities.flower1A(255.4375,279.5416666666667));
		add(entities.flower1A(258.28125,281.5833333333333));
		add(entities.flower1A(258.375,95.33333333333333));
		add(entities.flower1A(258.75,286.4166666666667));
		add(entities.flower1A(259.5,173.08333333333334));
		add(entities.flower1A(261.3125,174.16666666666666));
		add(entities.flower1A(263.90625,93.91666666666667));
		add(entities.flower1A(264.0625,103.08333333333333));
		add(entities.flower1A(265.78125,277.7083333333333));
		add(entities.flower1A(265.84375,144.04166666666666));
		add(entities.flower1A(266.09375,105.08333333333333));
		add(entities.flower1A(267,102.375));
		add(entities.flower1A(267.5625,173.33333333333334));
		add(entities.flower1A(268,178.75));
		add(entities.flower1A(269.1875,282.0833333333333));
		add(entities.flower1A(270.1875,114.83333333333333));
		add(entities.flower1A(270.3125,285.9583333333333));
		add(entities.flower1A(270.40625,96.20833333333333));
		add(entities.flower1A(272.84375,115.79166666666667));
		add(entities.flower1A(274.65625,218.75));
		add(entities.flower1A(275.625,279.5833333333333));
		add(entities.flower1A(277.28125,286.9583333333333));
		add(entities.flower1A(279.3125,48.708333333333336));
		add(entities.flower1A(280.28125,248.75));
		add(entities.flower1A(280.96875,258.5416666666667));
		add(entities.flower1A(281.90625,266.75));
		add(entities.flower1A(285.53125,48.5));
		add(entities.flower1A(299.21875,34.791666666666664));
		add(entities.flower1A(299.3125,199.58333333333334));
		add(entities.flower1A(299.75,44.875));
		add(entities.flower1A(300.625,208.66666666666666));
		add(entities.flower1A(301.375,79.04166666666667));
		add(entities.flower1A(301.40625,39.5));
		add(entities.flower1A(302.09375,268.75));
		add(entities.flower1A(302.46875,285.9583333333333));
		add(entities.flower1A(302.5,141.70833333333334));
		add(entities.flower1A(303.125,191.16666666666666));
		add(entities.flower1A(303.25,68.29166666666667));
		add(entities.flower1A(303.59375,68.08333333333333));
		add(entities.flower1A(304.75,277.375));
		add(entities.flower1A(305.0625,17.958333333333332));
		add(entities.flower1A(305.53125,254.58333333333334));
		add(entities.flower1A(308.71875,209.70833333333334));
		add(entities.flower1A(308.9375,69.54166666666667));
		add(entities.flower1A(309.28125,77.29166666666667));
		add(entities.flower1A(309.875,199.08333333333334));
		add(entities.flower1A(310.40625,175.08333333333334));
		add(entities.flower1A(311.59375,52.625));
		add(entities.flower1A(314,57.916666666666664));
		add(entities.flower1A(315.1875,79.66666666666667));
		add(entities.flower1A(328.875,98.91666666666667));
		add(entities.flower1A(330.46875,112.08333333333333));
		add(entities.flower1A(332.5625,173.54166666666666));
		add(entities.flower1A(333.03125,210.83333333333334));
		add(entities.flower1A(333.59375,131.08333333333334));
		add(entities.flower1A(334.34375,95.58333333333333));
		add(entities.flower1A(334.71875,232));
		add(entities.flower1A(334.9375,91.45833333333333));
		add(entities.flower1A(335.15625,172.33333333333334));
		add(entities.flower1A(337.5,185.41666666666666));
		add(entities.flower1A(338.125,251.83333333333334));
		add(entities.flower1A(338.625,195.125));
		add(entities.flower1A(340.78125,170.20833333333334));
		add(entities.flower1A(342,176.16666666666666));
		add(entities.flower1A(344.96875,37.5));
		add(entities.flower1A(346.75,23.833333333333332));
		add(entities.flower1A(347,230.625));
		add(entities.flower1A(347.8125,151.66666666666666));
		add(entities.flower1A(349.96875,17.375));
		add(entities.flower1A(350.125,132.29166666666666));
		add(entities.flower1A(50.125,268.5833333333333));
		add(entities.flower1A(6.1875,229.66666666666666));
		add(entities.flower1A(62.3125,262.4166666666667));
		add(entities.flower1A(65.0625,218.75));
		add(entities.flower1A(74.625,218));
		add(entities.flower1A(77.9375,151.45833333333334));
		add(entities.flower1A(80.375,130.08333333333334));
		add(entities.flower1A(80.53125,178.08333333333334));
		add(entities.flower1A(84.5625,277.1666666666667));
		add(entities.flower1A(86.75,117.95833333333333));
		add(entities.flower1A(89.3125,140.08333333333334));
		add(entities.flower1A(90.9375,124.08333333333333));
		add(entities.flower1A(92.59375,193.70833333333334));
		add(entities.flower1A(95.15625,112.75));
		add(entities.flower1A(97.03125,114.83333333333333));
		add(entities.flower1A(98.5,118.66666666666667));
		add(entities.flower1B(1.21875,241.375));
		add(entities.flower1B(101.125,32));
		add(entities.flower1B(108.4375,129.375));
		add(entities.flower1B(109.46875,128.58333333333334));
		add(entities.flower1B(110.28125,24.416666666666668));
		add(entities.flower1B(110.34375,31.791666666666668));
		add(entities.flower1B(111.34375,123.20833333333333));
		add(entities.flower1B(118.46875,200.75));
		add(entities.flower1B(118.65625,213.70833333333334));
		add(entities.flower1B(119.40625,204.29166666666666));
		add(entities.flower1B(12.46875,232.25));
		add(entities.flower1B(129.40625,198.83333333333334));
		add(entities.flower1B(13.03125,119.125));
		add(entities.flower1B(13.46875,242.04166666666666));
		add(entities.flower1B(132.78125,204.45833333333334));
		add(entities.flower1B(148.75,199.16666666666666));
		add(entities.flower1B(158.375,59.208333333333336));
		add(entities.flower1B(163.6875,8.041666666666666));
		add(entities.flower1B(169.15625,59.125));
		add(entities.flower1B(17.84375,241.95833333333334));
		add(entities.flower1B(18.4375,228.83333333333334));
		add(entities.flower1B(187.5,115.16666666666667));
		add(entities.flower1B(188.5,3.25));
		add(entities.flower1B(189.1875,109.41666666666667));
		add(entities.flower1B(198.21875,111.79166666666667));
		add(entities.flower1B(2.21875,236.79166666666666));
		add(entities.flower1B(21.90625,233.45833333333334));
		add(entities.flower1B(212.125,110.5));
		add(entities.flower1B(213.0625,45.375));
		add(entities.flower1B(216.5,102));
		add(entities.flower1B(218.125,103.375));
		add(entities.flower1B(218.15625,138.79166666666666));
		add(entities.flower1B(218.8125,141.95833333333334));
		add(entities.flower1B(22.8125,243.45833333333334));
		add(entities.flower1B(220.0625,99));
		add(entities.flower1B(220.5625,31.416666666666668));
		add(entities.flower1B(223.78125,109.16666666666667));
		add(entities.flower1B(227.375,91.66666666666667));
		add(entities.flower1B(230.34375,162.75));
		add(entities.flower1B(230.375,36.333333333333336));
		add(entities.flower1B(230.8125,60.458333333333336));
		add(entities.flower1B(233.5625,132.58333333333334));
		add(entities.flower1B(239.625,98.625));
		add(entities.flower1B(239.6875,60.125));
		add(entities.flower1B(244,142.58333333333334));
		add(entities.flower1B(246.6875,102.45833333333333));
		add(entities.flower1B(248.34375,258.3333333333333));
		add(entities.flower1B(248.5625,174.45833333333334));
		add(entities.flower1B(250.1875,261.3333333333333));
		add(entities.flower1B(250.875,88.83333333333333));
		add(entities.flower1B(252.125,94.16666666666667));
		add(entities.flower1B(252.53125,135.375));
		add(entities.flower1B(254.375,132.875));
		add(entities.flower1B(254.5,99.16666666666667));
		add(entities.flower1B(254.78125,175.125));
		add(entities.flower1B(254.96875,97.16666666666667));
		add(entities.flower1B(256.5625,31.416666666666668));
		add(entities.flower1B(260.28125,175));
		add(entities.flower1B(261.875,144.16666666666666));
		add(entities.flower1B(263.1875,94.75));
		add(entities.flower1B(264.8125,283.3333333333333));
		add(entities.flower1B(269.03125,179.20833333333334));
		add(entities.flower1B(269.625,106.83333333333333));
		add(entities.flower1B(272.40625,138.08333333333334));
		add(entities.flower1B(272.5,114.79166666666667));
		add(entities.flower1B(272.75,98.29166666666667));
		add(entities.flower1B(273.5,133.58333333333334));
		add(entities.flower1B(283.3125,263.0833333333333));
		add(entities.flower1B(286.03125,268.1666666666667));
		add(entities.flower1B(286.625,252));
		add(entities.flower1B(299,73.625));
		add(entities.flower1B(299.25,79.5));
		add(entities.flower1B(300.75,29.958333333333332));
		add(entities.flower1B(301.375,252.08333333333334));
		add(entities.flower1B(301.40625,246.625));
		add(entities.flower1B(301.53125,268.4166666666667));
		add(entities.flower1B(301.875,79.375));
		add(entities.flower1B(302.5,200.45833333333334));
		add(entities.flower1B(303.4375,142.41666666666666));
		add(entities.flower1B(304.15625,57.541666666666664));
		add(entities.flower1B(304.4375,286.3333333333333));
		add(entities.flower1B(304.5625,277.7083333333333));
		add(entities.flower1B(304.59375,198.45833333333334));
		add(entities.flower1B(308,208.5));
		add(entities.flower1B(308.65625,70.16666666666667));
		add(entities.flower1B(308.78125,19));
		add(entities.flower1B(308.90625,78.16666666666667));
		add(entities.flower1B(309.5,198.875));
		add(entities.flower1B(309.625,280.25));
		add(entities.flower1B(310.75,53.583333333333336));
		add(entities.flower1B(313.75,156.04166666666666));
		add(entities.flower1B(314.65625,80.08333333333333));
		add(entities.flower1B(314.9375,74.04166666666667));
		add(entities.flower1B(315.125,208.58333333333334));
		add(entities.flower1B(332.03125,136.83333333333334));
		add(entities.flower1B(332.34375,122.95833333333333));
		add(entities.flower1B(332.71875,175.08333333333334));
		add(entities.flower1B(333.9375,210.58333333333334));
		add(entities.flower1B(334.84375,162.66666666666666));
		add(entities.flower1B(335,130.66666666666666));
		add(entities.flower1B(339.71875,122.625));
		add(entities.flower1B(341.5625,249.75));
		add(entities.flower1B(342.40625,176.58333333333334));
		add(entities.flower1B(343.625,252.125));
		add(entities.flower1B(346.09375,176.33333333333334));
		add(entities.flower1B(347.1875,210.16666666666666));
		add(entities.flower1B(347.9375,209.83333333333334));
		add(entities.flower1B(349.40625,17.166666666666668));
		add(entities.flower1B(49.78125,268.75));
		add(entities.flower1B(50.9375,275.6666666666667));
		add(entities.flower1B(75.3125,214.83333333333334));
		add(entities.flower1B(78.84375,130.58333333333334));
		add(entities.flower1B(81.03125,231.5));
		add(entities.flower1B(82.40625,128.75));
		add(entities.flower1C(0.6875,240.91666666666666));
		add(entities.flower1C(106.5,20.5));
		add(entities.flower1C(110.40625,277.7916666666667));
		add(entities.flower1C(110.75,26.166666666666668));
		add(entities.flower1C(117.84375,208.58333333333334));
		add(entities.flower1C(118.15625,202.25));
		add(entities.flower1C(119.03125,214.41666666666666));
		add(entities.flower1C(120.1875,195.95833333333334));
		add(entities.flower1C(120.9375,23.5));
		add(entities.flower1C(121.875,23.375));
		add(entities.flower1C(13.65625,243.375));
		add(entities.flower1C(131.625,194));
		add(entities.flower1C(14.59375,241.91666666666666));
		add(entities.flower1C(14.8125,251.16666666666666));
		add(entities.flower1C(142.59375,12.458333333333334));
		add(entities.flower1C(142.84375,206.29166666666666));
		add(entities.flower1C(144.9375,250.04166666666666));
		add(entities.flower1C(149.8125,60.208333333333336));
		add(entities.flower1C(151.09375,170));
		add(entities.flower1C(152.59375,7.916666666666667));
		add(entities.flower1C(157.84375,55.333333333333336));
		add(entities.flower1C(16.8125,124.45833333333333));
		add(entities.flower1C(163.84375,58.291666666666664));
		add(entities.flower1C(164.65625,59.833333333333336));
		add(entities.flower1C(165.46875,53.291666666666664));
		add(entities.flower1C(165.9375,111.58333333333333));
		add(entities.flower1C(165.9375,54.5));
		add(entities.flower1C(170.46875,13.208333333333334));
		add(entities.flower1C(171.875,94.70833333333333));
		add(entities.flower1C(172.59375,3.9166666666666665));
		add(entities.flower1C(178.4375,142.75));
		add(entities.flower1C(184.875,252.54166666666666));
		add(entities.flower1C(186.875,4.5));
		add(entities.flower1C(188.3125,141.79166666666666));
		add(entities.flower1C(189.9375,134.625));
		add(entities.flower1C(19.65625,247.79166666666666));
		add(entities.flower1C(20.71875,234.79166666666666));
		add(entities.flower1C(203.96875,111.66666666666667));
		add(entities.flower1C(204.90625,114.66666666666667));
		add(entities.flower1C(208.3125,49.041666666666664));
		add(entities.flower1C(213.125,102.25));
		add(entities.flower1C(213.15625,46.125));
		add(entities.flower1C(213.9375,102.83333333333333));
		add(entities.flower1C(215.46875,48.583333333333336));
		add(entities.flower1C(217.34375,91.58333333333333));
		add(entities.flower1C(218.375,38.333333333333336));
		add(entities.flower1C(219.40625,98.41666666666667));
		add(entities.flower1C(22.34375,248.95833333333334));
		add(entities.flower1C(222.59375,95.5));
		add(entities.flower1C(226.90625,105.125));
		add(entities.flower1C(229.65625,143.58333333333334));
		add(entities.flower1C(230.71875,37.666666666666664));
		add(entities.flower1C(233.40625,51.541666666666664));
		add(entities.flower1C(235.25,264.75));
		add(entities.flower1C(235.6875,264.9166666666667));
		add(entities.flower1C(236.09375,101.75));
		add(entities.flower1C(238.96875,260.5833333333333));
		add(entities.flower1C(241.53125,256.9166666666667));
		add(entities.flower1C(242.625,247.5));
		add(entities.flower1C(246.84375,265.25));
		add(entities.flower1C(246.90625,256.75));
		add(entities.flower1C(247.03125,280.625));
		add(entities.flower1C(247.625,150.41666666666666));
		add(entities.flower1C(248.03125,103.70833333333333));
		add(entities.flower1C(248.375,245.41666666666666));
		add(entities.flower1C(249.28125,29.208333333333332));
		add(entities.flower1C(250.75,247.79166666666666));
		add(entities.flower1C(251.59375,278.0416666666667));
		add(entities.flower1C(251.65625,178.70833333333334));
		add(entities.flower1C(252.875,266.25));
		add(entities.flower1C(252.9375,54.458333333333336));
		add(entities.flower1C(253,135.54166666666666));
		add(entities.flower1C(253.3125,245.41666666666666));
		add(entities.flower1C(253.59375,122.41666666666667));
		add(entities.flower1C(253.59375,174.375));
		add(entities.flower1C(254.375,281));
		add(entities.flower1C(255.84375,284.75));
		add(entities.flower1C(256.40625,102.45833333333333));
		add(entities.flower1C(258.9375,282.25));
		add(entities.flower1C(259.09375,150.75));
		add(entities.flower1C(259.8125,145.66666666666666));
		add(entities.flower1C(260.84375,53.291666666666664));
		add(entities.flower1C(265.53125,105.16666666666667));
		add(entities.flower1C(265.84375,95.83333333333333));
		add(entities.flower1C(265.875,278.5));
		add(entities.flower1C(266.1875,146.29166666666666));
		add(entities.flower1C(266.46875,177.625));
		add(entities.flower1C(266.9375,172.83333333333334));
		add(entities.flower1C(267.59375,138.83333333333334));
		add(entities.flower1C(267.65625,102.91666666666667));
		add(entities.flower1C(269.21875,281.1666666666667));
		add(entities.flower1C(270.03125,105.91666666666667));
		add(entities.flower1C(271.03125,114.08333333333333));
		add(entities.flower1C(271.5625,107.45833333333333));
		add(entities.flower1C(271.59375,97.25));
		add(entities.flower1C(271.78125,137.95833333333334));
		add(entities.flower1C(272.84375,132.66666666666666));
		add(entities.flower1C(273.40625,219.5));
		add(entities.flower1C(273.46875,283.0833333333333));
		add(entities.flower1C(277.125,276.5833333333333));
		add(entities.flower1C(278.25,48.041666666666664));
		add(entities.flower1C(280.125,278.625));
		add(entities.flower1C(281.28125,266.1666666666667));
		add(entities.flower1C(282.59375,284.2916666666667));
		add(entities.flower1C(282.90625,251.16666666666666));
		add(entities.flower1C(283.28125,221.75));
		add(entities.flower1C(284.96875,47.583333333333336));
		add(entities.flower1C(299.9375,50.125));
		add(entities.flower1C(300.21875,198.95833333333334));
		add(entities.flower1C(300.6875,198.58333333333334));
		add(entities.flower1C(300.75,46.416666666666664));
		add(entities.flower1C(302.9375,191.79166666666666));
		add(entities.flower1C(303.75,165.95833333333334));
		add(entities.flower1C(306,220.04166666666666));
		add(entities.flower1C(308.25,279.75));
		add(entities.flower1C(309.21875,280.1666666666667));
		add(entities.flower1C(311.0625,29.625));
		add(entities.flower1C(311.5,29.625));
		add(entities.flower1C(311.625,263.8333333333333));
		add(entities.flower1C(311.625,279.75));
		add(entities.flower1C(312.03125,200.875));
		add(entities.flower1C(313.46875,57.708333333333336));
		add(entities.flower1C(313.90625,186.41666666666666));
		add(entities.flower1C(314.25,202.66666666666666));
		add(entities.flower1C(314.25,36.875));
		add(entities.flower1C(327.71875,100.83333333333333));
		add(entities.flower1C(330.0625,162.125));
		add(entities.flower1C(330.59375,249.5));
		add(entities.flower1C(330.65625,112.58333333333333));
		add(entities.flower1C(331.875,96.125));
		add(entities.flower1C(333.46875,210.20833333333334));
		add(entities.flower1C(337.28125,230.79166666666666));
		add(entities.flower1C(338.25,166.33333333333334));
		add(entities.flower1C(340.40625,170.08333333333334));
		add(entities.flower1C(340.65625,250.70833333333334));
		add(entities.flower1C(346.875,151.875));
		add(entities.flower1C(347.3125,140.33333333333334));
		add(entities.flower1C(349.28125,24.25));
		add(entities.flower1C(349.3125,132.04166666666666));
		add(entities.flower1C(4.40625,122.54166666666667));
		add(entities.flower1C(4.4375,122.54166666666667));
		add(entities.flower1C(49.78125,276.2083333333333));
		add(entities.flower1C(50.125,276.2083333333333));
		add(entities.flower1C(51.28125,275.625));
		add(entities.flower1C(6.90625,118.08333333333333));
		add(entities.flower1C(65.46875,219.125));
		add(entities.flower1C(7.1875,118.16666666666667));
		add(entities.flower1C(7.78125,228.83333333333334));
		add(entities.flower1C(7.84375,234.125));
		add(entities.flower1C(74.90625,215.45833333333334));
		add(entities.flower1C(81.59375,131.33333333333334));
		add(entities.flower1C(82.84375,129.125));
		add(entities.flower1C(83.375,115.16666666666667));
		add(entities.flower1C(85.53125,136.45833333333334));
		add(entities.flower1C(87.0625,116));
		add(entities.flower1C(88.71875,112.08333333333333));
		add(entities.flower1C(90.3125,125.08333333333333));
		add(entities.flower1C(90.8125,131.25));
		add(entities.flower1C(91.90625,194.08333333333334));
		add(entities.flower1C(92,130.29166666666666));
		add(entities.flower1C(94.375,112.41666666666667));
		add(entities.flower2A(0.5,239.58333333333334));
		add(entities.flower2A(108,20.458333333333332));
		add(entities.flower2A(108.9375,129.04166666666666));
		add(entities.flower2A(110.78125,277.75));
		add(entities.flower2A(12.28125,247.58333333333334));
		add(entities.flower2A(120.59375,209.25));
		add(entities.flower2A(124.375,205.91666666666666));
		add(entities.flower2A(127.34375,193.20833333333334));
		add(entities.flower2A(140.46875,201.875));
		add(entities.flower2A(141.78125,214.875));
		add(entities.flower2A(145.15625,250));
		add(entities.flower2A(147.8125,10.416666666666666));
		add(entities.flower2A(15.15625,234.83333333333334));
		add(entities.flower2A(150.375,59.5));
		add(entities.flower2A(151.875,7.458333333333333));
		add(entities.flower2A(152.09375,172.75));
		add(entities.flower2A(157.5,55.166666666666664));
		add(entities.flower2A(158.03125,263.9166666666667));
		add(entities.flower2A(166.15625,96.08333333333333));
		add(entities.flower2A(166.21875,55.916666666666664));
		add(entities.flower2A(166.375,111.375));
		add(entities.flower2A(166.8125,13.458333333333334));
		add(entities.flower2A(168.46875,129.625));
		add(entities.flower2A(174.0625,134.83333333333334));
		add(entities.flower2A(177.03125,278.375));
		add(entities.flower2A(186.5,4.083333333333333));
		add(entities.flower2A(186.53125,117.54166666666667));
		add(entities.flower2A(187.3125,3.0833333333333335));
		add(entities.flower2A(19.59375,235.33333333333334));
		add(entities.flower2A(19.6875,268.625));
		add(entities.flower2A(193,122.375));
		add(entities.flower2A(196.25,283.0833333333333));
		add(entities.flower2A(198.125,99.95833333333333));
		add(entities.flower2A(198.25,110.75));
		add(entities.flower2A(2.46875,235.66666666666666));
		add(entities.flower2A(200.5,116.83333333333333));
		add(entities.flower2A(206.65625,115.70833333333333));
		add(entities.flower2A(212.65625,57.083333333333336));
		add(entities.flower2A(213.78125,102.20833333333333));
		add(entities.flower2A(216.96875,138.54166666666666));
		add(entities.flower2A(218.25,102.625));
		add(entities.flower2A(218.90625,93.25));
		add(entities.flower2A(223.375,122));
		add(entities.flower2A(224.625,104.79166666666667));
		add(entities.flower2A(228.78125,47.791666666666664));
		add(entities.flower2A(230.59375,94.375));
		add(entities.flower2A(231.90625,254.54166666666666));
		add(entities.flower2A(232.375,103.29166666666667));
		add(entities.flower2A(236.1875,102.58333333333333));
		add(entities.flower2A(236.75,60.583333333333336));
		add(entities.flower2A(239.90625,254.91666666666666));
		add(entities.flower2A(243.28125,283));
		add(entities.flower2A(243.53125,93.875));
		add(entities.flower2A(244.5625,259.8333333333333));
		add(entities.flower2A(247.34375,102.25));
		add(entities.flower2A(247.40625,256.5));
		add(entities.flower2A(248.15625,155.875));
		add(entities.flower2A(248.34375,281));
		add(entities.flower2A(248.53125,86.70833333333333));
		add(entities.flower2A(248.71875,244.91666666666666));
		add(entities.flower2A(248.75,262.375));
		add(entities.flower2A(249.8125,109.54166666666667));
		add(entities.flower2A(249.96875,248.83333333333334));
		add(entities.flower2A(250.8125,140.91666666666666));
		add(entities.flower2A(251.3125,173.66666666666666));
		add(entities.flower2A(252.21875,265.7083333333333));
		add(entities.flower2A(252.53125,172.33333333333334));
		add(entities.flower2A(253.71875,175.625));
		add(entities.flower2A(254.0625,280));
		add(entities.flower2A(254.9375,98.875));
		add(entities.flower2A(258,95.91666666666667));
		add(entities.flower2A(259.03125,174.5));
		add(entities.flower2A(259.9375,146.79166666666666));
		add(entities.flower2A(260.4375,283.5));
		add(entities.flower2A(260.96875,148.625));
		add(entities.flower2A(261.6875,53.583333333333336));
		add(entities.flower2A(261.9375,101.91666666666667));
		add(entities.flower2A(262.1875,128.08333333333334));
		add(entities.flower2A(263.71875,175.29166666666666));
		add(entities.flower2A(265,277.9166666666667));
		add(entities.flower2A(265.0625,96.125));
		add(entities.flower2A(266.21875,178.58333333333334));
		add(entities.flower2A(267.40625,280.75));
		add(entities.flower2A(269.21875,139.41666666666666));
		add(entities.flower2A(269.71875,115.08333333333333));
		add(entities.flower2A(270.53125,106.375));
		add(entities.flower2A(270.84375,98.91666666666667));
		add(entities.flower2A(271.9375,112.79166666666667));
		add(entities.flower2A(272,123.5));
		add(entities.flower2A(272.4375,278.5));
		add(entities.flower2A(277.59375,252.08333333333334));
		add(entities.flower2A(278.65625,285.7916666666667));
		add(entities.flower2A(281.78125,246.91666666666666));
		add(entities.flower2A(282.0625,276.2083333333333));
		add(entities.flower2A(283.75,222.08333333333334));
		add(entities.flower2A(299.28125,72.875));
		add(entities.flower2A(300,205.33333333333334));
		add(entities.flower2A(300.28125,50.458333333333336));
		add(entities.flower2A(300.59375,199.875));
		add(entities.flower2A(302.90625,141.54166666666666));
		add(entities.flower2A(302.96875,285.7083333333333));
		add(entities.flower2A(304.21875,80.33333333333333));
		add(entities.flower2A(304.40625,166.70833333333334));
		add(entities.flower2A(304.59375,57.708333333333336));
		add(entities.flower2A(304.75,17.833333333333332));
		add(entities.flower2A(311.125,52.958333333333336));
		add(entities.flower2A(312.59375,200.5));
		add(entities.flower2A(312.875,229.91666666666666));
		add(entities.flower2A(313.625,185.83333333333334));
		add(entities.flower2A(313.9375,195.20833333333334));
		add(entities.flower2A(314.3125,72.875));
		add(entities.flower2A(331.96875,173.25));
		add(entities.flower2A(333.0625,210.20833333333334));
		add(entities.flower2A(333.6875,223.16666666666666));
		add(entities.flower2A(333.78125,95.375));
		add(entities.flower2A(334.71875,131.375));
		add(entities.flower2A(338,108.83333333333333));
		add(entities.flower2A(339.71875,231.5));
		add(entities.flower2A(344.09375,259.2916666666667));
		add(entities.flower2A(344.90625,37.333333333333336));
		add(entities.flower2A(347.25,151.125));
		add(entities.flower2A(347.4375,249.66666666666666));
		add(entities.flower2A(348.75,139.95833333333334));
		add(entities.flower2A(349.375,131.375));
		add(entities.flower2A(4.65625,122.54166666666667));
		add(entities.flower2A(6.4375,246.5));
		add(entities.flower2A(75.53125,215.5));
		add(entities.flower2A(77.40625,130.45833333333334));
		add(entities.flower2A(79.8125,178));
		add(entities.flower2A(84.21875,115.125));
		add(entities.flower2A(86.03125,135.875));
		add(entities.flower2A(86.1875,117.45833333333333));
		add(entities.flower2A(88.6875,111.125));
		add(entities.flower2A(91.21875,130.5));
		add(entities.flower2A(92.25,194.04166666666666));
		add(entities.flower2A(97.09375,31.5));
		add(entities.flower2A(99.03125,119.625));
		add(entities.flower2B(102.78125,127.5));
		add(entities.flower2B(109.28125,124.29166666666667));
		add(entities.flower2B(110.5,25.541666666666668));
		add(entities.flower2B(114.34375,205.58333333333334));
		add(entities.flower2B(122.65625,214.54166666666666));
		add(entities.flower2B(137.5625,214.45833333333334));
		add(entities.flower2B(142.5625,207.41666666666666));
		add(entities.flower2B(143.03125,12));
		add(entities.flower2B(144.625,209.54166666666666));
		add(entities.flower2B(153.65625,53.083333333333336));
		add(entities.flower2B(161.21875,48.25));
		add(entities.flower2B(165.625,53.958333333333336));
		add(entities.flower2B(17,229.08333333333334));
		add(entities.flower2B(171.90625,13.541666666666666));
		add(entities.flower2B(172.75,3.0416666666666665));
		add(entities.flower2B(182.3125,3.0833333333333335));
		add(entities.flower2B(187.09375,123.58333333333333));
		add(entities.flower2B(187.6875,141.5));
		add(entities.flower2B(198.0625,115.5));
		add(entities.flower2B(218.34375,135));
		add(entities.flower2B(223.3125,96.29166666666667));
		add(entities.flower2B(226.84375,141.41666666666666));
		add(entities.flower2B(227.21875,92.45833333333333));
		add(entities.flower2B(228.3125,47.791666666666664));
		add(entities.flower2B(231.75,146.75));
		add(entities.flower2B(234.40625,132.25));
		add(entities.flower2B(235.25,246.70833333333334));
		add(entities.flower2B(236.6875,100.625));
		add(entities.flower2B(239.5625,267.5));
		add(entities.flower2B(24.5625,236.66666666666666));
		add(entities.flower2B(240.09375,248.08333333333334));
		add(entities.flower2B(240.34375,99.20833333333333));
		add(entities.flower2B(244.34375,93.875));
		add(entities.flower2B(245.34375,149.33333333333334));
		add(entities.flower2B(247.3125,279.75));
		add(entities.flower2B(248.78125,257.75));
		add(entities.flower2B(250.0625,89.08333333333333));
		add(entities.flower2B(251.625,114.45833333333333));
		add(entities.flower2B(251.78125,137.75));
		add(entities.flower2B(252.34375,244.875));
		add(entities.flower2B(252.40625,277.25));
		add(entities.flower2B(253,93.91666666666667));
		add(entities.flower2B(253.5,121.125));
		add(entities.flower2B(257.46875,102.125));
		add(entities.flower2B(258.59375,287.2083333333333));
		add(entities.flower2B(261.3125,53.375));
		add(entities.flower2B(262.0625,279.0416666666667));
		add(entities.flower2B(263.53125,146.66666666666666));
		add(entities.flower2B(270.5625,276.8333333333333));
		add(entities.flower2B(272.4375,107.70833333333333));
		add(entities.flower2B(273.25,283.9583333333333));
		add(entities.flower2B(273.5625,177.70833333333334));
		add(entities.flower2B(277.1875,258.8333333333333));
		add(entities.flower2B(277.9375,252.33333333333334));
		add(entities.flower2B(278.9375,60.541666666666664));
		add(entities.flower2B(279.875,258.6666666666667));
		add(entities.flower2B(280.59375,267.0416666666667));
		add(entities.flower2B(283.9375,222.79166666666666));
		add(entities.flower2B(285.34375,278));
		add(entities.flower2B(286.25,269.1666666666667));
		add(entities.flower2B(299.75,252.75));
		add(entities.flower2B(300.4375,260.2083333333333));
		add(entities.flower2B(301.34375,209));
		add(entities.flower2B(301.90625,69.20833333333333));
		add(entities.flower2B(303.46875,199.75));
		add(entities.flower2B(304.96875,166.625));
		add(entities.flower2B(306.8125,28.458333333333332));
		add(entities.flower2B(307.5625,23.833333333333332));
		add(entities.flower2B(309.25,208.375));
		add(entities.flower2B(309.53125,57.958333333333336));
		add(entities.flower2B(309.8125,280.25));
		add(entities.flower2B(310.625,71.70833333333333));
		add(entities.flower2B(310.75,60.166666666666664));
		add(entities.flower2B(312.40625,280.3333333333333));
		add(entities.flower2B(313.09375,192.16666666666666));
		add(entities.flower2B(329.46875,253.08333333333334));
		add(entities.flower2B(330.46875,161.45833333333334));
		add(entities.flower2B(333.8125,96));
		add(entities.flower2B(337.75,195.625));
		add(entities.flower2B(340.1875,231.875));
		add(entities.flower2B(342.71875,176.54166666666666));
		add(entities.flower2B(346.59375,23.666666666666668));
		add(entities.flower2B(348,140.20833333333334));
		add(entities.flower2B(348.53125,210.91666666666666));
		add(entities.flower2B(51,269.125));
		add(entities.flower2B(6.5,118.625));
		add(entities.flower2B(6.875,229.125));
		add(entities.flower2B(73.96875,217));
		add(entities.flower2B(79.28125,130.375));
		add(entities.flower2B(80.1875,178.125));
		add(entities.flower2B(82.53125,129.70833333333334));
		add(entities.flower2B(89.21875,111.70833333333333));
		add(entities.flower2B(92,124.83333333333333));
		add(entities.flower2B(92.09375,134.29166666666666));
		add(entities.flower2B(97.59375,114.41666666666667));
		add(entities.flower2C(104.96875,32.125));
		add(entities.flower2C(118.53125,211.66666666666666));
		add(entities.flower2C(119.34375,196.29166666666666));
		add(entities.flower2C(122.90625,193.83333333333334));
		add(entities.flower2C(13.9375,242.375));
		add(entities.flower2C(132.71875,194.70833333333334));
		add(entities.flower2C(134.5,205.75));
		add(entities.flower2C(140.46875,166.45833333333334));
		add(entities.flower2C(142.40625,199.125));
		add(entities.flower2C(142.46875,213.29166666666666));
		add(entities.flower2C(150.78125,8.083333333333334));
		add(entities.flower2C(151.15625,249.08333333333334));
		add(entities.flower2C(164.4375,59));
		add(entities.flower2C(165.78125,110.875));
		add(entities.flower2C(172.28125,95.08333333333333));
		add(entities.flower2C(173.5625,2.5833333333333335));
		add(entities.flower2C(174.5625,136.41666666666666));
		add(entities.flower2C(176.21875,3.75));
		add(entities.flower2C(177.40625,278.25));
		add(entities.flower2C(188.3125,2.1666666666666665));
		add(entities.flower2C(189.53125,93.45833333333333));
		add(entities.flower2C(189.5625,109.08333333333333));
		add(entities.flower2C(19.875,276.3333333333333));
		add(entities.flower2C(20.65625,249.20833333333334));
		add(entities.flower2C(201.15625,117.58333333333333));
		add(entities.flower2C(204.3125,114.79166666666667));
		add(entities.flower2C(212.5625,110.16666666666667));
		add(entities.flower2C(212.90625,124.95833333333333));
		add(entities.flower2C(213.71875,278.0833333333333));
		add(entities.flower2C(215.90625,48.375));
		add(entities.flower2C(218.71875,137.83333333333334));
		add(entities.flower2C(219.25,142.04166666666666));
		add(entities.flower2C(220.09375,98.29166666666667));
		add(entities.flower2C(220.78125,251.5));
		add(entities.flower2C(221.9375,121.375));
		add(entities.flower2C(223.46875,108.41666666666667));
		add(entities.flower2C(229.6875,93.41666666666667));
		add(entities.flower2C(232,102.45833333333333));
		add(entities.flower2C(239.875,84.20833333333333));
		add(entities.flower2C(240.96875,149.54166666666666));
		add(entities.flower2C(243.28125,85.58333333333333));
		add(entities.flower2C(243.28125,91.29166666666667));
		add(entities.flower2C(244.5,143.25));
		add(entities.flower2C(246.625,266.0833333333333));
		add(entities.flower2C(247.34375,142.75));
		add(entities.flower2C(248.3125,102.91666666666667));
		add(entities.flower2C(249.25,285.875));
		add(entities.flower2C(249.34375,261.8333333333333));
		add(entities.flower2C(251.90625,252.54166666666666));
		add(entities.flower2C(252.25,178.08333333333334));
		add(entities.flower2C(254.9375,132.79166666666666));
		add(entities.flower2C(257.5625,95.45833333333333));
		add(entities.flower2C(258.8125,174.33333333333334));
		add(entities.flower2C(261.625,146.875));
		add(entities.flower2C(262.9375,280.0833333333333));
		add(entities.flower2C(265,95));
		add(entities.flower2C(265.53125,104.5));
		add(entities.flower2C(267.25,177.95833333333334));
		add(entities.flower2C(269.34375,178.79166666666666));
		add(entities.flower2C(269.40625,131.45833333333334));
		add(entities.flower2C(270.46875,113.5));
		add(entities.flower2C(271.28125,108));
		add(entities.flower2C(271.375,120.875));
		add(entities.flower2C(273.1875,97.75));
		add(entities.flower2C(273.25,115.58333333333333));
		add(entities.flower2C(276.53125,263));
		add(entities.flower2C(280.5625,265.9166666666667));
		add(entities.flower2C(281.375,246.45833333333334));
		add(entities.flower2C(283.8125,247.08333333333334));
		add(entities.flower2C(284.25,222.16666666666666));
		add(entities.flower2C(285.6875,278.3333333333333));
		add(entities.flower2C(299.03125,34.625));
		add(entities.flower2C(300.375,77.83333333333333));
		add(entities.flower2C(303.78125,278.8333333333333));
		add(entities.flower2C(305.9375,198.875));
		add(entities.flower2C(309.40625,79.5));
		add(entities.flower2C(310.625,197.125));
		add(entities.flower2C(311.6875,56.5));
		add(entities.flower2C(312.59375,70.25));
		add(entities.flower2C(313.375,229.25));
		add(entities.flower2C(313.84375,277));
		add(entities.flower2C(329.21875,57.916666666666664));
		add(entities.flower2C(333.09375,95.16666666666667));
		add(entities.flower2C(333.25,174.91666666666666));
		add(entities.flower2C(334.34375,36.25));
		add(entities.flower2C(334.40625,210.45833333333334));
		add(entities.flower2C(335.40625,163.125));
		add(entities.flower2C(336.96875,257.75));
		add(entities.flower2C(338.25,195.08333333333334));
		add(entities.flower2C(340.1875,250.70833333333334));
		add(entities.flower2C(346.65625,36.125));
		add(entities.flower2C(347.71875,151.08333333333334));
		add(entities.flower2C(348.3125,139.41666666666666));
		add(entities.flower2C(349.71875,132.04166666666666));
		add(entities.flower2C(4.53125,244.20833333333334));
		add(entities.flower2C(62.125,262.3333333333333));
		add(entities.flower2C(63.0625,217.625));
		add(entities.flower2C(68.5625,285.75));
		add(entities.flower2C(78.1875,151.375));
		add(entities.flower2C(80.6875,231.25));
		add(entities.flower2C(84.21875,277));
		add(entities.flower2C(94.375,113.375));
		add(entities.flower2C(97.75,32.125));
		add(entities.flower2C(98.21875,28.25));
		add(entities.flowerBud2(100.1875,264.6666666666667));
		add(entities.flowerBud2(101.09375,32.041666666666664));
		add(entities.flowerBud2(101.125,22.708333333333332));
		add(entities.flowerBud2(101.53125,23.25));
		add(entities.flowerBud2(107.09375,20.291666666666668));
		add(entities.flowerBud2(111.90625,196.41666666666666));
		add(entities.flowerBud2(112.03125,209.33333333333334));
		add(entities.flowerBud2(117.4375,203.29166666666666));
		add(entities.flowerBud2(120.5,207.41666666666666));
		add(entities.flowerBud2(121.875,23.208333333333332));
		add(entities.flowerBud2(124.90625,32.833333333333336));
		add(entities.flowerBud2(13.5,119.125));
		add(entities.flowerBud2(142.96875,12.5));
		add(entities.flowerBud2(147.625,203.33333333333334));
		add(entities.flowerBud2(148.03125,195.70833333333334));
		add(entities.flowerBud2(150.375,82.29166666666667));
		add(entities.flowerBud2(151.65625,8.041666666666666));
		add(entities.flowerBud2(153,59.416666666666664));
		add(entities.flowerBud2(154.125,53.958333333333336));
		add(entities.flowerBud2(157.75,58.625));
		add(entities.flowerBud2(159.0625,58.958333333333336));
		add(entities.flowerBud2(163.71875,6.916666666666667));
		add(entities.flowerBud2(165.40625,55.833333333333336));
		add(entities.flowerBud2(165.40625,95.91666666666667));
		add(entities.flowerBud2(165.6875,95.25));
		add(entities.flowerBud2(165.8125,10.958333333333334));
		add(entities.flowerBud2(165.96875,58.375));
		add(entities.flowerBud2(166.34375,53.083333333333336));
		add(entities.flowerBud2(168.53125,128.54166666666666));
		add(entities.flowerBud2(169.21875,51.083333333333336));
		add(entities.flowerBud2(169.875,12.916666666666666));
		add(entities.flowerBud2(171.9375,2.5416666666666665));
		add(entities.flowerBud2(173.4375,4.083333333333333));
		add(entities.flowerBud2(173.6875,82.29166666666667));
		add(entities.flowerBud2(174.28125,15.625));
		add(entities.flowerBud2(174.375,134.20833333333334));
		add(entities.flowerBud2(174.875,59.833333333333336));
		add(entities.flowerBud2(175.84375,4.166666666666667));
		add(entities.flowerBud2(176.34375,93.33333333333333));
		add(entities.flowerBud2(176.84375,115.375));
		add(entities.flowerBud2(184.71875,252.54166666666666));
		add(entities.flowerBud2(187.90625,2.4583333333333335));
		add(entities.flowerBud2(188.84375,116));
		add(entities.flowerBud2(189.125,108.58333333333333));
		add(entities.flowerBud2(189.375,106.04166666666667));
		add(entities.flowerBud2(189.5,93.83333333333333));
		add(entities.flowerBud2(189.9375,139.41666666666666));
		add(entities.flowerBud2(192.875,123.58333333333333));
		add(entities.flowerBud2(193.25,101.08333333333333));
		add(entities.flowerBud2(193.90625,115.45833333333333));
		add(entities.flowerBud2(197.53125,115.625));
		add(entities.flowerBud2(199.03125,111.54166666666667));
		add(entities.flowerBud2(203.59375,111.66666666666667));
		add(entities.flowerBud2(211.5625,48.333333333333336));
		add(entities.flowerBud2(211.75,56.458333333333336));
		add(entities.flowerBud2(212.0625,109.16666666666667));
		add(entities.flowerBud2(213.59375,33.166666666666664));
		add(entities.flowerBud2(214.34375,102.16666666666667));
		add(entities.flowerBud2(215.9375,48.75));
		add(entities.flowerBud2(217.125,102.95833333333333));
		add(entities.flowerBud2(217.375,93.875));
		add(entities.flowerBud2(217.5625,37.916666666666664));
		add(entities.flowerBud2(217.90625,101.20833333333333));
		add(entities.flowerBud2(218.5,89.29166666666667));
		add(entities.flowerBud2(219.375,92.79166666666667));
		add(entities.flowerBud2(219.96875,90.33333333333333));
		add(entities.flowerBud2(222.0625,96.33333333333333));
		add(entities.flowerBud2(222.46875,122.54166666666667));
		add(entities.flowerBud2(224.4375,105.375));
		add(entities.flowerBud2(224.46875,107.70833333333333));
		add(entities.flowerBud2(226.09375,104.83333333333333));
		add(entities.flowerBud2(226.6875,91.79166666666667));
		add(entities.flowerBud2(227.90625,47.791666666666664));
		add(entities.flowerBud2(228.125,91.16666666666667));
		add(entities.flowerBud2(228.71875,103.41666666666667));
		add(entities.flowerBud2(229.34375,142.83333333333334));
		add(entities.flowerBud2(229.53125,47.625));
		add(entities.flowerBud2(229.53125,47.625));
		add(entities.flowerBud2(229.84375,36.083333333333336));
		add(entities.flowerBud2(229.96875,94.16666666666667));
		add(entities.flowerBud2(230.71875,102.04166666666667));
		add(entities.flowerBud2(233.28125,131.5));
		add(entities.flowerBud2(233.375,101.41666666666667));
		add(entities.flowerBud2(233.65625,60));
		add(entities.flowerBud2(234.875,133.16666666666666));
		add(entities.flowerBud2(235.15625,101.54166666666667));
		add(entities.flowerBud2(237.15625,100.66666666666667));
		add(entities.flowerBud2(239.84375,99.25));
		add(entities.flowerBud2(239.96875,60.083333333333336));
		add(entities.flowerBud2(240.34375,159.29166666666666));
		add(entities.flowerBud2(241.1875,148.29166666666666));
		add(entities.flowerBud2(241.9375,149.58333333333334));
		add(entities.flowerBud2(242.15625,277.625));
		add(entities.flowerBud2(242.5625,165.875));
		add(entities.flowerBud2(242.96875,151.29166666666666));
		add(entities.flowerBud2(243.59375,141.58333333333334));
		add(entities.flowerBud2(243.71875,283.1666666666667));
		add(entities.flowerBud2(246,264.5));
		add(entities.flowerBud2(247.78125,102.70833333333333));
		add(entities.flowerBud2(248.1875,101.79166666666667));
		add(entities.flowerBud2(248.40625,245.95833333333334));
		add(entities.flowerBud2(248.625,87.25));
		add(entities.flowerBud2(248.65625,261.25));
		add(entities.flowerBud2(249,258.0416666666667));
		add(entities.flowerBud2(250.0625,87.66666666666667));
		add(entities.flowerBud2(250.09375,109.79166666666667));
		add(entities.flowerBud2(250.75,115.125));
		add(entities.flowerBud2(250.8125,248.41666666666666));
		add(entities.flowerBud2(251.28125,90.16666666666667));
		add(entities.flowerBud2(251.59375,172.79166666666666));
		add(entities.flowerBud2(251.65625,174.375));
		add(entities.flowerBud2(252.625,94.16666666666667));
		add(entities.flowerBud2(252.71875,120.41666666666667));
		add(entities.flowerBud2(253.375,170.33333333333334));
		add(entities.flowerBud2(253.9375,96.875));
		add(entities.flowerBud2(254.25,174.58333333333334));
		add(entities.flowerBud2(254.53125,131.95833333333334));
		add(entities.flowerBud2(254.65625,133.375));
		add(entities.flowerBud2(255.25,178.25));
		add(entities.flowerBud2(255.53125,175.70833333333334));
		add(entities.flowerBud2(256.53125,101.41666666666667));
		add(entities.flowerBud2(256.59375,284.625));
		add(entities.flowerBud2(257.46875,95.83333333333333));
		add(entities.flowerBud2(257.6875,286.5));
		add(entities.flowerBud2(258.5625,150.95833333333334));
		add(entities.flowerBud2(260.53125,284.4166666666667));
		add(entities.flowerBud2(261.25,143.25));
		add(entities.flowerBud2(261.4375,278.875));
		add(entities.flowerBud2(261.625,174.41666666666666));
		add(entities.flowerBud2(261.875,54.541666666666664));
		add(entities.flowerBud2(262.03125,53.125));
		add(entities.flowerBud2(263.09375,103.95833333333333));
		add(entities.flowerBud2(264.15625,102));
		add(entities.flowerBud2(264.21875,95.41666666666667));
		add(entities.flowerBud2(264.28125,174.54166666666666));
		add(entities.flowerBud2(264.375,106.33333333333333));
		add(entities.flowerBud2(264.4375,277));
		add(entities.flowerBud2(265.25,283.5416666666667));
		add(entities.flowerBud2(266.125,94.58333333333333));
		add(entities.flowerBud2(266.96875,102.875));
		add(entities.flowerBud2(267,178.66666666666666));
		add(entities.flowerBud2(267.4375,128.54166666666666));
		add(entities.flowerBud2(268.40625,130.75));
		add(entities.flowerBud2(269.375,105.79166666666667));
		add(entities.flowerBud2(269.40625,112.29166666666667));
		add(entities.flowerBud2(269.65625,281.875));
		add(entities.flowerBud2(270,115.29166666666667));
		add(entities.flowerBud2(270.03125,96.375));
		add(entities.flowerBud2(270.375,99.125));
		add(entities.flowerBud2(270.84375,112.66666666666667));
		add(entities.flowerBud2(271.5,124.25));
		add(entities.flowerBud2(271.6875,114.20833333333333));
		add(entities.flowerBud2(271.71875,121.125));
		add(entities.flowerBud2(271.875,107.66666666666667));
		add(entities.flowerBud2(272.625,133.29166666666666));
		add(entities.flowerBud2(272.75,277.3333333333333));
		add(entities.flowerBud2(272.78125,97.125));
		add(entities.flowerBud2(273.21875,114.375));
		add(entities.flowerBud2(276.71875,247.625));
		add(entities.flowerBud2(276.75,264.4583333333333));
		add(entities.flowerBud2(278.03125,263.4166666666667));
		add(entities.flowerBud2(278.15625,258.5416666666667));
		add(entities.flowerBud2(278.34375,250.83333333333334));
		add(entities.flowerBud2(279.34375,60));
		add(entities.flowerBud2(280.40625,247.54166666666666));
		add(entities.flowerBud2(281.03125,277.7083333333333));
		add(entities.flowerBud2(281.21875,267));
		add(entities.flowerBud2(281.96875,264.5416666666667));
		add(entities.flowerBud2(282.90625,261.9166666666667));
		add(entities.flowerBud2(282.96875,254.33333333333334));
		add(entities.flowerBud2(282.96875,283.7916666666667));
		add(entities.flowerBud2(283.375,222.375));
		add(entities.flowerBud2(284.28125,221.25));
		add(entities.flowerBud2(284.28125,246.45833333333334));
		add(entities.flowerBud2(285.53125,268.9166666666667));
		add(entities.flowerBud2(285.65625,254.16666666666666));
		add(entities.flowerBud2(285.96875,265.5));
		add(entities.flowerBud2(286,50.375));
		add(entities.flowerBud2(298.84375,263));
		add(entities.flowerBud2(299.4375,55.875));
		add(entities.flowerBud2(300.03125,260.0416666666667));
		add(entities.flowerBud2(301.0625,253.16666666666666));
		add(entities.flowerBud2(303.71875,141.25));
		add(entities.flowerBud2(304.1875,245.5));
		add(entities.flowerBud2(304.6875,167));
		add(entities.flowerBud2(305.53125,17.708333333333332));
		add(entities.flowerBud2(308.21875,279.75));
		add(entities.flowerBud2(308.6875,280));
		add(entities.flowerBud2(309.9375,280.0833333333333));
		add(entities.flowerBud2(310.96875,258.2916666666667));
		add(entities.flowerBud2(311.03125,215.41666666666666));
		add(entities.flowerBud2(311.125,265.875));
		add(entities.flowerBud2(314,156.58333333333334));
		add(entities.flowerBud2(314.40625,38.541666666666664));
		add(entities.flowerBud2(314.6875,155.45833333333334));
		add(entities.flowerBud2(327.53125,220));
		add(entities.flowerBud2(328.4375,160.625));
		add(entities.flowerBud2(328.84375,214.54166666666666));
		add(entities.flowerBud2(329.875,163.66666666666666));
		add(entities.flowerBud2(330,153));
		add(entities.flowerBud2(330.25,161.83333333333334));
		add(entities.flowerBud2(330.40625,112.08333333333333));
		add(entities.flowerBud2(332.21875,173.5));
		add(entities.flowerBud2(332.4375,136.91666666666666));
		add(entities.flowerBud2(332.71875,122.875));
		add(entities.flowerBud2(333.03125,174.875));
		add(entities.flowerBud2(333.28125,222.33333333333334));
		add(entities.flowerBud2(333.375,95.54166666666667));
		add(entities.flowerBud2(333.4375,210.45833333333334));
		add(entities.flowerBud2(334.1875,210.16666666666666));
		add(entities.flowerBud2(334.96875,163));
		add(entities.flowerBud2(338.125,165.5));
		add(entities.flowerBud2(338.25,195.41666666666666));
		add(entities.flowerBud2(339.53125,206.125));
		add(entities.flowerBud2(340.1875,122.79166666666667));
		add(entities.flowerBud2(340.28125,230.875));
		add(entities.flowerBud2(340.53125,170.33333333333334));
		add(entities.flowerBud2(341.40625,227.58333333333334));
		add(entities.flowerBud2(342.4375,176));
		add(entities.flowerBud2(344.875,215.91666666666666));
		add(entities.flowerBud2(346.03125,176.70833333333334));
		add(entities.flowerBud2(346.5625,230.875));
		add(entities.flowerBud2(346.6875,150.58333333333334));
		add(entities.flowerBud2(347.375,151.41666666666666));
		add(entities.flowerBud2(347.6875,139.20833333333334));
		add(entities.flowerBud2(347.875,210.375));
		add(entities.flowerBud2(348.59375,140.41666666666666));
		add(entities.flowerBud2(350,131.125));
		add(entities.flowerBud2(4.71875,121.91666666666667));
		add(entities.flowerBud2(78.03125,131.16666666666666));
		add(entities.flowerBud2(83.125,115.58333333333333));
		add(entities.flowerBud2(85.9375,118.04166666666667));
		add(entities.flowerBud2(89.09375,123.16666666666667));
		add(entities.flowerBud2(89.71875,112.08333333333333));
		add(entities.flowerBud2(91.5625,125.16666666666667));
		add(entities.flowerBud2(93.75,134.25));
		add(entities.flowerBud2(95.09375,111.875));
		add(entities.flowerBud2(96.75,23.833333333333332));
		add(entities.flowerBud2(98.0625,115.45833333333333));
		add(entities.flowerBud2(98.1875,23.125));
		add(entities.rhodoendron(116.25,177.625));
		add(entities.rhodoendron(119.5,197.875));
		add(entities.rhodoendron(127.28125,214.625));
		add(entities.rhodoendron(132.5625,204.95833333333334));
		add(entities.rhodoendron(132.6875,214.54166666666666));
		add(entities.rhodoendron(143.6875,210.04166666666666));
		add(entities.rhodoendron(147.84375,283.0416666666667));
		add(entities.rhodoendron(15.5,251.16666666666666));
		add(entities.rhodoendron(157.84375,106.625));
		add(entities.rhodoendron(170.40625,51.291666666666664));
		add(entities.rhodoendron(174.4375,3.25));
		add(entities.rhodoendron(182.21875,136.875));
		add(entities.rhodoendron(19.0625,275.5833333333333));
		add(entities.rhodoendron(190.875,278.5416666666667));
		add(entities.rhodoendron(216.75,94.29166666666667));
		add(entities.rhodoendron(218.9375,59.583333333333336));
		add(entities.rhodoendron(225.3125,134.20833333333334));
		add(entities.rhodoendron(233.03125,28.416666666666668));
		add(entities.rhodoendron(235.90625,150.70833333333334));
		add(entities.rhodoendron(237.6875,259.75));
		add(entities.rhodoendron(239.0625,138.375));
		add(entities.rhodoendron(250.0625,151.75));
		add(entities.rhodoendron(250.15625,277.2083333333333));
		add(entities.rhodoendron(255.59375,90.54166666666667));
		add(entities.rhodoendron(255.8125,172.20833333333334));
		add(entities.rhodoendron(267.65625,98.91666666666667));
		add(entities.rhodoendron(274.84375,280.5833333333333));
		add(entities.rhodoendron(280.40625,253.625));
		add(entities.rhodoendron(299.4375,48.791666666666664));
		add(entities.rhodoendron(306.625,39.125));
		add(entities.rhodoendron(309.6875,248.66666666666666));
		add(entities.rhodoendron(309.9375,68.75));
		add(entities.rhodoendron(334.5625,110.41666666666667));
		add(entities.rhodoendron(337.875,208.91666666666666));
		add(entities.rhodoendron(42.625,242.29166666666666));
		add(entities.rhodoendron(65.6875,215.83333333333334));
		add(entities.rhodoendron(81.59375,231.375));
		add(entities.rhodoendron2(108.1875,122.5));
		add(entities.rhodoendron2(118.34375,202.625));
		add(entities.rhodoendron2(118.46875,196));
		add(entities.rhodoendron2(124.71875,52.708333333333336));
		add(entities.rhodoendron2(134.34375,207.91666666666666));
		add(entities.rhodoendron2(142.84375,195.79166666666666));
		add(entities.rhodoendron2(147.125,203.08333333333334));
		add(entities.rhodoendron2(15.1875,232.75));
		add(entities.rhodoendron2(155.03125,52.208333333333336));
		add(entities.rhodoendron2(158.5625,106.16666666666667));
		add(entities.rhodoendron2(161.28125,116.75));
		add(entities.rhodoendron2(167.03125,58.333333333333336));
		add(entities.rhodoendron2(170.78125,105.75));
		add(entities.rhodoendron2(171.96875,112.875));
		add(entities.rhodoendron2(173.8125,15.041666666666666));
		add(entities.rhodoendron2(175.03125,3));
		add(entities.rhodoendron2(177.125,115.16666666666667));
		add(entities.rhodoendron2(182.40625,93.66666666666667));
		add(entities.rhodoendron2(183.90625,101.79166666666667));
		add(entities.rhodoendron2(191.1875,278.5833333333333));
		add(entities.rhodoendron2(192.0625,101));
		add(entities.rhodoendron2(193.5625,122.58333333333333));
		add(entities.rhodoendron2(198.75,111.125));
		add(entities.rhodoendron2(215.3125,123.45833333333333));
		add(entities.rhodoendron2(216.59375,89.29166666666667));
		add(entities.rhodoendron2(218.21875,59.25));
		add(entities.rhodoendron2(219.40625,101));
		add(entities.rhodoendron2(222.65625,96.375));
		add(entities.rhodoendron2(225.3125,105.5));
		add(entities.rhodoendron2(226.84375,49.291666666666664));
		add(entities.rhodoendron2(227.125,136.29166666666666));
		add(entities.rhodoendron2(231.4375,44.5));
		add(entities.rhodoendron2(232.15625,149));
		add(entities.rhodoendron2(232.46875,94.20833333333333));
		add(entities.rhodoendron2(236.5625,136.66666666666666));
		add(entities.rhodoendron2(242.3125,266.0416666666667));
		add(entities.rhodoendron2(245.15625,284.75));
		add(entities.rhodoendron2(247.6875,84.75));
		add(entities.rhodoendron2(248.90625,106.375));
		add(entities.rhodoendron2(249.40625,173.375));
		add(entities.rhodoendron2(253.0625,244.125));
		add(entities.rhodoendron2(256.34375,172.75));
		add(entities.rhodoendron2(258.21875,100.875));
		add(entities.rhodoendron2(259.46875,278.875));
		add(entities.rhodoendron2(260.5,143.70833333333334));
		add(entities.rhodoendron2(260.6875,179.20833333333334));
		add(entities.rhodoendron2(263.5,101.70833333333333));
		add(entities.rhodoendron2(263.84375,284.3333333333333));
		add(entities.rhodoendron2(268.59375,111.45833333333333));
		add(entities.rhodoendron2(268.78125,139.79166666666666));
		add(entities.rhodoendron2(268.9375,101.29166666666667));
		add(entities.rhodoendron2(269.84375,173.41666666666666));
		add(entities.rhodoendron2(278.21875,276.375));
		add(entities.rhodoendron2(279.8125,253.20833333333334));
		add(entities.rhodoendron2(281.125,284.625));
		add(entities.rhodoendron2(300.6875,69.125));
		add(entities.rhodoendron2(300.8125,59.083333333333336));
		add(entities.rhodoendron2(310.1875,248.29166666666666));
		add(entities.rhodoendron2(313.375,209.41666666666666));
		add(entities.rhodoendron2(313.9375,34.208333333333336));
		add(entities.rhodoendron2(335.09375,110.58333333333333));
		add(entities.rhodoendron2(335.15625,34.958333333333336));
		add(entities.rhodoendron2(338.34375,208.95833333333334));
		add(entities.rhodoendron2(43.21875,242.625));
		add(entities.rhodoendron2(43.65625,243.16666666666666));
		add(entities.rhodoendron2(87.59375,126.625));
		add(entities.rhodoendron2(99.5,118.54166666666667));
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
		add(entities.halloweenBannerBatsTall(107.96875, 85));
		add(entities.halloweenBannerJackos(100.34375, 23.209));
		add(entities.halloweenBannerBloodwings(112.40625, 31.959));
		add(entities.halloweenBannerBloodwings(175.84375, 14.917));
		add(entities.halloweenBannerJackos(152.875, 59.084));

		add(entities.bloodStatue(261.4375, 125.84));
		add(entities.bloodStatueDrip(261.4375, 125.84));

		addScreen(setOverrideZ(entities.jackoOnNoCollider(5055, 1321), 61));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(454, 147), 72));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(1156, 505), 46));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(1281, 1032), 89));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(2518, 2140), 89));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(3031, 1983), 20));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(3586, 2845), 63));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(2689, 3145), 14));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(2090, 4045), 39));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(1316, 4186), 59));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(753, 4444), 65));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(1839, 4644), 38));
		addScreen(entities.jackoOnNoCollider(154, 5733));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(1634, 6487), 20));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(4494, 6664), 59));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(9765, 6732), 56));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(10964, 6025), 60));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(11137, 4251), 46));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(10963, 1908), 71));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(9528, 1464), 15));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(7418, 853), 38));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(6192, 112), 38));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(5138, 138), 46));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(3448, 469), 57));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(8338, 3061), 14));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(8458, 4161), 71));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(4437, 4919), 36));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(3913, 4759), 46));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(5837, 4896), 89));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(390, 2998), 20));
		addScreen(setOverrideZ(entities.jackoOnNoCollider(4886, 1417), 89));
		add(entities.jackoOn(339.5625, 9.458));
		add(entities.jackoOn(111.96875, 31.833));
		add(entities.jackoOn(110, 92.833));
		add(entities.jackoOn(143.15625, 132.917));

		createEyes(164.71875, 51.917);
		createEyes(162.6875, 53.167);
		createEyes(163.90625, 54.167);
		createEyes(2.375, 22.833);
		createEyes(50.59375, 27.375);
		createEyes(49.75, 24.542);
		createEyes(59.4375, 32.125);
		createEyes(48.59375, 26.5);
		createEyes(60.8125, 33.667);
		createEyes(82.59375, 14.167);
		createEyes(80.90625, 15.583);
		createEyes(140.15625, 13.333);
		createEyes(138.59375, 15.125);
		createEyes(130.53125, 29.125);
		createEyes(128.90625, 30.083);
		createEyes(130.71875, 31.208);
		createEyes(156.9375, 37.667);
		createEyes(195.65625, 34.375);
		createEyes(155.25, 38.917);
		createEyes(197.21875, 32.833);
		createEyes(212.5, 8.583);
		createEyes(232, 29.542);
		createEyes(230.375, 28.083);
		createEyes(286.1875, 15.375);
		createEyes(329.71875, 19.833);
		createEyes(311.8125, 60.750);
		createEyes(312.59375, 63.333);
		createEyes(310.53125, 62.917);
		createEyes(300.1875, 48.125);
		createEyes(111.9375, 56.667);
		createEyes(113.6875, 58.292);
		createEyes(76.1875, 59.083);
		createEyes(35.875, 46.458);
		createEyes(11.53125, 64.875);
		createEyes(11.375, 63.083);
		createEyes(10, 63.917);
		createEyes(24.78125, 81.958);
		createEyes(26.4375, 80.417);
		createEyes(40.71875, 83.667);
		createEyes(89.625, 78.958);
		createEyes(89, 75.958);
		createEyes(87.59375, 77.875);
		createEyes(122.1875, 77.208);
		createEyes(120.59375, 78.708);
		createEyes(194, 75.292);
		createEyes(195.6875, 73.958);
		createEyes(218.25, 87.542);
		createEyes(251.53125, 86.458);
		createEyes(249.875, 88.375);
		createEyes(261.40625, 83.625);
		createEyes(280.5625, 78.250);
		createEyes(282.34375, 79.292);
		createEyes(328.15625, 89.417);
		createEyes(329.53125, 88.083);
		createEyes(308.8125, 119.208);
		createEyes(307.90625, 115.958);
		createEyes(306.46875, 118.5);
		createEyes(314.875, 106.583);
		createEyes(264.15625, 104.750);
		createEyes(262.21875, 106.625);
		createEyes(218.40625, 106.333);
		createEyes(159.5, 115.208);
		createEyes(146.75, 104.708);
		createEyes(148.1875, 103.667);
		createEyes(134.28125, 107.167);
		createEyes(133.34375, 104.958);
		createEyes(135.5625, 105.5);
		createEyes(39.25, 121.625);
		createEyes(66.28125, 113);
		createEyes(40.6875, 120.042);
		createEyes(58.03125, 113.833);
		createEyes(58.5, 116.250);
		createEyes(56.59375, 115.750);
		createEyes(50.625, 137.083);
		createEyes(99.09375, 143.208);
		createEyes(97.46875, 144);
		createEyes(163.875, 148.167);
		createEyes(144.875, 134.5);
		createEyes(143.09375, 136.292);
		createEyes(145.53125, 137.292);
		createEyes(243.1875, 152.333);
		createEyes(242.125, 150.208);
		createEyes(240.8125, 152.583);
		createEyes(269.6875, 141.667);
		createEyes(267.9375, 142.917);
		createEyes(272.21875, 148.667);
		createEyes(329.0625, 138);
		createEyes(303.8125, 153.333);
		createEyes(302.34375, 154.542);
		createEyes(226.875, 155.458);
		createEyes(225.53125, 153.667);
		createEyes(166.09375, 171.875);
		createEyes(127.125, 171.458);
		createEyes(125.40625, 172.708);
		createEyes(87.75, 162.708);
		createEyes(49.78125, 164.417);
		createEyes(49.03125, 162.458);
		createEyes(47.96875, 164.958);
		createEyes(119.15625, 189.125);
		createEyes(121.25, 191.125);
		createEyes(167.46875, 192.5);
		createEyes(190.25, 180.292);
		createEyes(192.0625, 181.125);
		createEyes(252.8125, 174.542);
		createEyes(251.9375, 171.833);
		createEyes(250.53125, 173.917);
		createEyes(276.3125, 190.625);
		createEyes(315.5625, 187.833);
		createEyes(314.03125, 189.750);
		createEyes(329.28125, 216.250);
		createEyes(285.34375, 210.875);
		createEyes(287.28125, 211.792);
		createEyes(228, 209.958);
		createEyes(162.15625, 213.458);
		createEyes(106.875, 205.5);
		createEyes(106.15625, 202.5);
		createEyes(104.8125, 204.708);
		createEyes(82.40625, 207.375);
		createEyes(53.875, 224.333);
		createEyes(1.84375, 227.750);
		createEyes(2.0625, 238.5);
		createEyes(2.875, 240.5);
		createEyes(19.65625, 232.833);
		createEyes(18.84375, 230.750);
		createEyes(20.5, 231.583);
		createEyes(3.625, 257.042);
		createEyes(5.46875, 258.125);
		createEyes(26.78125, 263.458);
		createEyes(25.0625, 271.958);
		createEyes(26.53125, 270.083);
		createEyes(25.5, 285.208);
		createEyes(9.09375, 281.750);
		createEyes(7.34375, 280.833);
		createEyes(2.71875, 287.375);
		createEyes(8.84375, 279.708);
		createEyes(77.5625, 269.375);
		createEyes(105.28125, 281.083);
		createEyes(107.21875, 282.875);
		createEyes(152.625, 286.042);
		createEyes(130.90625, 260.708);
		createEyes(163.9375, 279.625);
		createEyes(166.59375, 283.083);
		createEyes(162.1875, 281.417);
		createEyes(171.0625, 269.333);
		createEyes(170.75, 267.417);
		createEyes(169.03125, 269.167);
		createEyes(208.625, 278.958);
		createEyes(226.875, 247.125);
		createEyes(225.40625, 248.708);
		createEyes(300.875, 263.917);
		createEyes(301.28125, 261.750);
		createEyes(299.75, 262.917);
		createEyes(335.8125, 268.5);
		createEyes(334.3125, 269.833);
		createEyes(314.4375, 279.375);

		add(entities.skeleton1Right(341.625, 197.042));
		add(entities.halloweenTrick(342.53125, 197.125));
		add(entities.halloweenSan(344.3125, 197.84));
		add(entities.bloodfloor2(341.5625, 197));

		add(entities.satana1(91.875, 258.459));
		add(entities.satana2(95.625, 258.084));
		add(entities.satana3(94.28125, 262));
		add(entities.satana4(96.96875, 261.625));
		add(entities.satana5(91.46875, 260));
		add(entities.satana6(93.78125, 263.625));
		add(entities.satana7(90.03125, 262.75));
		add(entities.cruxi1(94.5, 262));

		add(entities.jackoOn(246.34375, 173.2)); //raider graveyard

		addScreen(setOverrideZ(entities.jackoOnNoCollider(4998, 1183), 1)); //spawn table lantern

		add(entities.scytheProp(173.59375, 14.84)); //copper caps

		add(entities.scytheProp2(177.4375, 17.5)); //copper caps
		add(entities.wagon(177.500, 17.500)); //copper caps

		addScreen(setOverrideZ(entities.jackoOnNoCollider(664, 1441), 14)); //cave entrance lantern

		createAnimatedSkeleton(256.688, 172.87, add);
		createAnimatedSkeleton(30.375, 33.25, add);
		createAnimatedSkeleton(63.563, 255.417, add);
		createAnimatedSkeleton(229.938, 23.583, add);

		add(entities.bloodStatuelunaFountain(261.46875, 124.375));

		//Halloween 2024
		const addCandleLargeWhite = (x: number, y: number) => {
			const entity = add(entities.candleLargeWhite(x, y));
			entity.boopX = 0;
			entity.boopY = 0.4;
			entity.boop = boopLight;
		};
		const addCandleLargeBlack = (x: number, y: number) => {
			const entity = add(entities.candleLargeBlack(x, y));
			entity.boopX = 0;
			entity.boopY = 0.4;
			entity.boop = boopLight;
		};
		const addCandleLargeRed = (x: number, y: number) => {
			const entity = add(entities.candleLargeRed(x, y));
			entity.boopX = 0;
			entity.boopY = 0.4;
			entity.boop = boopLight;
		};
		const addCandleMediumWhite = (x: number, y: number) => {
			const entity = add(entities.candleMediumWhite(x, y));
			entity.boopX = 0;
			entity.boopY = 0.4;
			entity.boop = boopLight;
		};
		const addCandleMediumBlack = (x: number, y: number) => {
			const entity = add(entities.candleMediumBlack(x, y));
			entity.boopX = 0;
			entity.boopY = 0.4;
			entity.boop = boopLight;
		};
		const addCandleMediumRed = (x: number, y: number) => {
			const entity = add(entities.candleMediumRed(x, y));
			entity.boopX = 0;
			entity.boopY = 0.4;
			entity.boop = boopLight;
		};
		const addCandleSmallWhite = (x: number, y: number) => {
			const entity = add(entities.candleSmallWhite(x, y));
			entity.boopX = 0;
			entity.boopY = 0.4;
			entity.boop = boopLight;
		};
		const addCandleSmallBlack = (x: number, y: number) => {
			const entity = add(entities.candleSmallBlack(x, y));
			entity.boopX = 0;
			entity.boopY = 0.4;
			entity.boop = boopLight;
		};
		const addCandleSmallRed = (x: number, y: number) => {
			const entity = add(entities.candleSmallRed(x, y));
			entity.boopX = 0;
			entity.boopY = 0.4;
			entity.boop = boopLight;
		};

		add(entities.candleMediumBlackOff(14.375, 5.791666666666667));
		add(entities.candleMediumRedOn(160, 5.791666666666667));
		add(entities.candleLargeBlackOn(143.59375, 11.625));
		add(entities.candleMediumWhiteOn(160.9375, 10.375));
		add(entities.candleMediumRedOn(175.71875, 15.833333333333334));
		add(entities.candleSmallBlackOn(168.65625, 13.791666666666666));
		addCandleSmallRed(9.3125, 18.833333333333332);
		addCandleLargeRed(9.875, 18.125);
		addCandleMediumRed(10.375, 18.625);
		addCandleLargeWhite(20, 17.25);
		addCandleSmallRed(36.875, 20.208333333333332);
		addCandleSmallBlack(59.125, 22.75);
		addCandleSmallBlack(60.84375, 22.708333333333332);
		add(entities.candleSmallBlackOn(151.28125, 18.625));
		add(entities.candleMediumRedOn(155.71875, 18.666666666666668));
		add(entities.candleLargeWhiteOn(174.25, 21.291666666666668));
		add(entities.candleMediumBlackOn(234.90625, 29.416666666666668));
		add(entities.candleSmallWhiteOn(247.09375, 29.291666666666668));
		add(entities.candleMediumWhiteOn(255.8125, 29.083333333333332));
		addCandleMediumRed(10.5625, 39.166666666666664);
		addCandleSmallWhite(294.4375, 35.666666666666664);
		addCandleLargeRed(325.21875, 39.625);
		addCandleMediumBlack(38.34375, 43.291666666666664);
		addCandleSmallBlack(38.0625, 43);
		addCandleSmallRed(285.65625, 46.25);
		addCandleLargeBlack(300.75, 46.541666666666664);
		addCandleLargeRed(306.6875, 40.666666666666664);
		add(entities.candleMediumWhiteOff(310.6875, 47.208333333333336));
		add(entities.candleMediumWhiteOn(157.75, 55.375));
		add(entities.candleLargeRedOn(161.3125, 48.208333333333336));
		add(entities.candleSmallRedOn(22.09375, 61.375));
		add(entities.candleSmallBlackOn(153.09375, 59.291666666666664));
		add(entities.candleMediumRedOn(160.125, 60.083333333333336));
		add(entities.candleLargeBlackOn(169.9375, 59.125));
		addCandleMediumRed(248.875, 58.666666666666664);
		addCandleMediumWhite(251.375, 58.666666666666664);
		addCandleSmallWhite(276.40625, 60.416666666666664);
		addCandleMediumBlack(296.53125, 60.833333333333336);
		addCandleMediumWhite(325.9375, 56.791666666666664);
		add(entities.candleLargeBlackOn(15.28125, 69.29166666666667));
		add(entities.candleMediumWhiteOn(18.6875, 69.20833333333333));
		add(entities.candleSmallRedOn(24.65625, 69.70833333333333));
		add(entities.candleSmallRedOn(85.4375, 72.58333333333333));
		add(entities.candleLargeWhiteOn(87.1875, 79.125));
		addCandleMediumWhite(127.3125, 79.83333333333333);
		addCandleSmallRed(315.21875, 79.66666666666667);
		add(entities.candleMediumBlackOn(81.5625, 81.70833333333333));
		add(entities.candleSmallWhiteOn(93.6875, 85.20833333333333));
		add(entities.candleMediumRedOn(98.1875, 84.70833333333333));
		add(entities.candleLargeBlackOn(110.25, 86.20833333333333));
		addCandleSmallRed(139.75, 84);
		addCandleLargeBlack(244.3125, 83.25);
		addCandleLargeRed(314.59375, 80.08333333333333);
		addCandleMediumRed(315.1875, 80.29166666666667);
		addCandleMediumWhite(340.59375, 80.41666666666667);
		addCandleMediumBlack(342.09375, 80.375);
		add(entities.candleLargeRedOn(78.65625, 88.875));
		add(entities.candleLargeWhiteOn(110.625, 92.66666666666667));
		addCandleSmallBlack(127.90625, 88.20833333333333);
		addCandleSmallWhite(236.625, 91.91666666666667);
		addCandleLargeBlack(222.59375, 96.25);
		addCandleMediumBlack(262.65625, 102.95833333333333);
		addCandleMediumWhite(125.875, 107);
		addCandleMediumWhite(221.875, 110.70833333333333);
		addCandleSmallRed(45.28125, 118.41666666666667);
		addCandleMediumRed(111.78125, 118.875);
		add(entities.candleLargeBlackOn(112.375, 118.91666666666667));
		addCandleSmallWhite(218.03125, 115.91666666666667);
		addCandleSmallBlack(218.09375, 113.58333333333333);
		addCandleSmallRed(218.03125, 118.20833333333333);
		addCandleLargeRed(31.625, 124.29166666666667);
		addCandleLargeBlack(25.65625, 123);
		addCandleSmallBlack(35.8125, 127.58333333333333);
		addCandleMediumWhite(37.3125, 123.20833333333333);
		addCandleMediumRed(42.59375, 123.66666666666667);
		addCandleMediumWhite(46.65625, 122.45833333333333);
		addCandleSmallWhite(110.84375, 123.66666666666667);
		addCandleMediumWhite(243.71875, 122.58333333333333);
		add(entities.candleMediumBlackOff(263.25, 127.41666666666667));
		add(entities.candleMediumWhiteOff(259.75, 127.375));
		addCandleSmallBlack(259.25, 126);
		addCandleSmallRed(263.65625, 125.95833333333333);
		addCandleMediumRed(259.75, 124.33333333333333);
		addCandleMediumWhite(263.0625, 124.33333333333333);
		addCandleLargeBlack(261.46875, 123.79166666666667);
		addCandleLargeBlack(340.25, 123.04166666666667);
		addCandleLargeRed(81, 130.375);
		addCandleMediumBlack(84.3125, 131.33333333333334);
		addCandleSmallWhite(81.5, 131.29166666666666);
		addCandleMediumWhite(143.8125, 133.20833333333334);
		addCandleLargeRed(261.46875, 128.25);
		addCandleLargeBlack(162.75, 145.875);
		addCandleSmallBlack(250.0625, 151.79166666666666);
		addCandleMediumRed(257, 147.33333333333334);
		add(entities.candleSmallBlackOn(71.40625, 154.75));
		add(entities.candleLargeRedOn(72.125, 153.16666666666666));
		add(entities.candleMediumWhiteOn(72.6875, 154.66666666666666));
		addCandleSmallRed(157.8125, 154.625);
		addCandleMediumWhite(88.03125, 161.29166666666666);
		addCandleMediumWhite(162.78125, 161.54166666666666);
		add(entities.candleLargeBlackOn(41.6875, 174.45833333333334));
		add(entities.candleMediumRedOn(40.875, 174.25));
		add(entities.candleMediumWhiteOn(42.5, 174.25));
		addCandleMediumBlack(48, 170.66666666666666);
		add(entities.candleLargeRedOn(63.5625, 168.08333333333334));
		add(entities.candleSmallWhiteOn(68.90625, 168.58333333333334));
		add(entities.candleSmallWhiteOn(72.84375, 171.875));
		addCandleMediumRed(246.8125, 173.66666666666666);
		addCandleLargeWhite(250.59375, 172.41666666666666);
		addCandleMediumBlack(257.21875, 172.41666666666666);
		addCandleSmallRed(265.1875, 172.5);
		addCandleSmallBlack(248.25, 178.5);
		addCandleMediumRed(264.21875, 179.25);
		addCandleSmallWhite(272.75, 177.08333333333334);
		addCandleSmallBlack(348.90625, 176.29166666666666);
		addCandleMediumWhite(346.21875, 177.25);
		add(entities.candleMediumBlackOn(22.65625, 184));
		add(entities.candleSmallWhiteOn(58.15625, 193.25));
		add(entities.candleMediumWhiteOn(65.5625, 195.875));
		addCandleLargeRed(121.625, 198.08333333333334);
		addCandleSmallBlack(137.03125, 196);
		addCandleMediumRed(308.96875, 198.79166666666666);
		addCandleLargeRed(342.0625, 196.66666666666666);
		addCandleMediumWhite(345, 198.45833333333334);
		add(entities.candleSmallBlackOn(65.1875, 207.66666666666666));
		addCandleMediumWhite(137.6875, 204.375);
		addCandleMediumBlack(183.03125, 201.04166666666666);
		addCandleSmallBlack(185.1875, 204.54166666666666);
		add(entities.candleLargeRedOn(73.96875, 215.75));
		addCandleSmallRed(122.34375, 212.125);
		addCandleLargeWhite(132.96875, 214.45833333333334);
		addCandleMediumBlack(136.40625, 212.625);
		add(entities.candleMediumWhiteOn(63.25, 218.20833333333334));
		addCandleMediumRed(138.03125, 220.91666666666666);
		addCandleMediumWhite(182.6875, 216.70833333333334);
		addCandleLargeRed(187.25, 216.66666666666666);
		addCandleSmallBlack(134.59375, 228);
		addCandleMediumBlack(183.78125, 229.16666666666666);
		addCandleLargeRed(5.34375, 239.25);
		addCandleMediumRed(4.3125, 239.20833333333334);
		addCandleSmallBlack(24.875, 235.08333333333334);
		addCandleLargeBlack(6.59375, 245.91666666666666);
		addCandleMediumWhite(24.28125, 244.625);
		addCandleSmallWhite(257.75, 255.29166666666666);
		addCandleMediumBlack(330.1875, 254.25);
		addCandleSmallRed(342.59375, 250.79166666666666);
		add(entities.candleLargeRedOn(94.5, 262.4166666666667));
		add(entities.candleLargeWhiteOn(94.875, 261.875));
		add(entities.candleLargeBlackOn(94.125, 261.875));
		addCandleMediumBlack(263.59375, 258.6666666666667);
		addCandleLargeRed(266.5, 258.625);
		addCandleSmallRed(273.78125, 256.1666666666667);
		add(entities.candleSmallRedOn(20.5, 269.625));
		add(entities.candleSmallBlackOn(26.75, 269.5833333333333));
		add(entities.candleSmallBlackOn(34, 269.5833333333333));
		add(entities.candleSmallWhiteOn(35.53125, 269.625));
		add(entities.candleSmallWhiteOn(43.1875, 269.5833333333333));
		add(entities.candleSmallBlackOn(49.46875, 269.625));
		addCandleLargeWhite(265, 264.9583333333333);
		add(entities.candleSmallBlackOn(20.53125, 274.7083333333333));
		add(entities.candleSmallWhiteOn(26.78125, 274.7916666666667));
		add(entities.candleSmallRedOn(35.9375, 274.875));
		add(entities.candleSmallWhiteOn(34, 274.8333333333333));
		add(entities.candleSmallRedOn(43.15625, 274.8333333333333));
		add(entities.candleSmallWhiteOn(49.40625, 274.75));
		addCandleSmallWhite(131.6875, 275.4166666666667);
		addCandleMediumRed(141.03125, 277.75);
		addCandleSmallWhite(258.8125, 274.0416666666667);
		addCandleMediumBlack(138.5, 286.125);
		addCandleSmallWhite(147.71875, 282.6666666666667);
		addCandleSmallBlack(148.90625, 282.5);
		addCandleSmallRed(150.125, 282.7916666666667);
		addCandleSmallWhite(151.3125, 282.8333333333333);

		add(entities.deadChar5(121.125, 24.5));
		add(entities.deadChar7a(42.34375, 56.208333333333336));
		add(entities.skullBuried2(157, 52.333333333333336));
		add(entities.deadChar8(42.125, 57.291666666666664));
		add(entities.deadChar7b(43.8125, 57));
		add(entities.deadPony2(157.71875, 58.708333333333336));
		add(entities.graffitiRaidKlan(183.34375, 59.625));
		add(entities.deadChar9(24.46875, 69.625));
		add(entities.stick2empty(349.28125, 68.83333333333333));
		add(entities.skullBuried2(61.5, 80.58333333333333));
		add(entities.skullBuried1(74.5, 86.5));
		add(entities.skullStick1(110.46875, 85.91666666666667));
		add(entities.deadChar4(139.59375, 83.79166666666667));
		add(entities.bloodfloor3(140.34375, 82.66666666666667));
		add(entities.graffitiGrippa(186.6875, 104.33333333333333));
		add(entities.deadChar7a(187.9375, 105.5));
		add(entities.skeleton1Right(107.65625, 125.125));
		addScreen(setOverrideZ(entities.skeletonCart(2638, 3148), -9));
		add(entities.halloweenSan(73.25, 216.4166666666666));

		const deathgripNpc: Spawnable = {
			speed: 'sprinter',
			doNotDespawn: true,
			spawnables: [
				{
					name: 'Death Grip',
					info: 'KCtnOCj//wAA/9AHB/96AgL/lkpK/9gAAP9CeUf/YHlC/2RGJ/9hSx7/X3lC/3Z0QP98bTb/YHZA//+lAP9rWU//OzAl/48cHP+xoKP/PicW/zYnJ/83JSX/JhgY/xsjFf9ANSr/MCQZ/0AzJv85LSH/MSUa/1cJCf9yICD/SgAA/2sAAP+MWEb/WwIA/4sAAP//QgD/a0do/2FHa/+ZXUv/eEdB/0QhIP+aLQf/z4SiBUBQAAeQQAgAwAABMoACf/BAEFG4AAdeAA+iBgCCSiB/xIMAWYacP8gAAPlSEwQRST8jgAUocFBVZfwoAMUOHQGWmW3Hf4QAcAbAPPwAQ/EEAMgBaDFHHFF/AA4DFJLFNP/BAgkopqgCABwGeeeKKv+QAAH0AAMA',
				}
			]
		};
		const behaviourGrip: AutoChaserBehavior = {
			onDespawnEntity: entities.deathgripDespawn,
			onKillEntity: 	entities.deathgripDespawn,
			onSpawnEntity: 	entities.deathgripSpawn,
			weapons: [weapons.wpnMeleeNPCGrippa!],
			dropItems: [
				{ inv: invWpnMeleeUniqueKrivbekhavi, chance: 99 },
				{ inv: invRose, chance: 1 }
			],
			killableConfig: {
				landmineImmunity: true,
			},
			overrideHealth: 250,
			overrideDamage: 80,
			respawnTime: SECOND * 10,
			despawnRespawnTime: SECOND * 20,
			damageScaleFactor: 0.3,
			healthScaleFactor: 5,
		};

		const ingredients: Point[]  = [
			point(7840, 1045),
			point(7703, 963),
			point(7754, 863),
			point(7912, 850),
			point(7973, 959),
		];

		const readyToSpawnEntities: ServerEntity[] = [
			entities.gripPostHall2022(244.906, 38.625),
			entities.satana3(244.78125, 38.583333333333336),
			entities.satana4(247.1875, 38.166666666666664),
			entities.satana2(246.375, 34.083333333333336),
			entities.satana5(241.65625, 36.541666666666664),
			entities.satana1(242.1875, 35.25),
			entities.satana7(240.65625, 39.458333333333336),
			setFacingRight(entities.satana1(246.875, 35.333333333333336)),
			entities.satana1(243.40625, 36.041666666666664),
			entities.satana3(245.15625, 38.583333333333336),
			entities.satana6(244.09375, 40.5),
			setFacingRight(entities.satana6(245.875, 40.375))
		];
		const cooldownEntities: ServerEntity[] = [
			entities.bloodfloor3(243.71875, 38.375),
			entities.bloodfloor2(244.40625, 38.75)
		];
		const aliveEntities: ServerEntity[] = [
			entities.satana3Lit(244.78125, 38.583333333333336),
			entities.satana4Lit(247.1875, 38.166666666666664),
			entities.satana2Lit(246.375, 34.083333333333336),
			entities.satana5Lit(241.65625, 36.541666666666664),
			entities.satana1Lit(242.1875, 35.25),
			entities.satana7Lit(240.65625, 39.458333333333336),
			setFacingRight(entities.satana1Lit(246.875, 35.333333333333336)),
			entities.satana1Lit(243.40625, 36.041666666666664),
			entities.satana3Lit(245.15625, 38.583333333333336),
			entities.satana6Lit(244.09375, 40.5),
			setFacingRight(entities.satana6Lit(245.875, 40.375)),
			entities.bloodfloor3(243.71875, 38.375),
			entities.bloodfloor2(244.40625, 38.75)
		];


		const remove = (entities: ServerEntity[]) => {
			for (const entity of entities) {
				world.removeEntity(entity, map);
				entity.id = 0;
			}
		};

		const grip = new DeadlyChaseNPCCore(deathgripNpc, map, world, behaviourGrip);
		const deathOriginal = grip['onDeath'];

		add(readyToSpawnEntities);

		world.aiController.add(grip);
		createSummonArea(
			[entities.candleSmallRedOff], [entities.candleSmallRedOn],
			map, addScreen, ingredients, [entities.torchHeldLit.type], (client) => {
				return new Promise(finish => {
					const spawn = point(244, 38.667);
					effectEntity(entities.landmineExplosion(spawn.x, spawn.y), map, world, SECOND);
					getClientsInDistance(map, spawn.x, spawn.y, 96, client => {
						client.playSound.pos(AudioSprite.EventNotificationEventBossStart, spawn.x, spawn.y, 96);
					});
					grip['onDeath'] = client => { // TODO: add onDeath event to ai;
						deathOriginal.apply(grip, [client]);

						// on death
						remove(aliveEntities);
						add(cooldownEntities);

						setTimeout(() => {
							// cooldown active
							remove(cooldownEntities);
							add(readyToSpawnEntities);
							finish();
						}, random(MINUTE * 5, MINUTE * 15)); // cool down;
					};
					grip.spawn(client, spawn.x, spawn.y);

					// when spawn
					remove(readyToSpawnEntities);
					add(aliveEntities);

				});
			});

		spawnDeathGrip({
			points: [
				point(243.25, 41),
				point(246.75, 41),
				point(247.781, 37.375),
				point(242, 37.375),
				point(245, 35.25),
			],
			map,
			world,
			presenceTime: () => SECOND * 1.75,
			reSpawnTime: () => random(SECOND * 30, MINUTE * 5),
		});
	} else {
		add(entities.skull1left(246.344, 173.167));

		add(entities.lanternOnTable(20.75, 60.209));

		addScreen(entities.radio1(5000, 1186));

		add(entities.wagonCoverBlue(177.844, 20.625));

		add(entities.deadPony(256.688, 172.875));
		add(entities.deadPony(30.375, 33.25));
		add(entities.deadPony(63.563, 255.417));
		add(entities.deadPony(229.938, 23.583));

		add(entities.statuelunaFountain(261.46875, 124.375));
	}
	addDogDark(168.625, 15.5);
	if (isChristmas || isNewYears) {
		//dead hanged xmas
		add(entities.deadHangedXmas(163.15625, 232.167));
		addScreen(entities.toysLightRed(5233, 5403));
		addScreen(entities.toysLightRed(5244, 5384));
		addScreen(entities.toysLightRed(5242, 5460));
		addScreen(entities.toysLightGreen(5240, 5414));
		addScreen(entities.toysLightGreen(5233, 5384));
		addScreen(entities.toysLightGreen(5231, 5460));
		addScreen(entities.toysLightYellow(5231, 5391));
		addScreen(entities.toysLightYellow(5234, 5421));
		addScreen(entities.toysLightBlue(5238, 5397));
		addScreen(entities.toysLightBlue(5240, 5432));
		addScreen(entities.toysLightBlue(5236, 5466));

		addScreen(entities.powergenerator1(5645, 348)); //copper caps

		//saloon
		addScreen(entities.xmasMeshuraUtility1(3522, 2064));
		addScreen(entities.xmasMeshuraUtility2(3522, 2064));
		addScreen(entities.xmasMeshuraUtility3(3522, 2064));
		addScreen(entities.xmasMeshuraUtility4(3522, 2064));
		addScreen(entities.xmasMeshuraUtility5(3522, 2064));

		addScreen(entities.xmasMeshuraSaloonEntrance(3420, 2040));
		addScreen(entities.xmasMeshuraWall1(3175, 2040));
		addScreen(entities.xmasMeshuraWall1(3272, 2040));
		addScreen(entities.xmasMeshuraWall2(3223, 2040));
		addScreen(entities.xmasMeshuraWall2(3335, 2040));
		//copper caps
		addScreen(entities.toysLightBlue(5561, 312));
		addScreen(entities.toysLightBlue(5608, 304));
		addScreen(entities.toysLightBlue(5615, 333));
		addScreen(entities.toysLightYellow(5616, 314));
		addScreen(entities.toysLightYellow(5597, 297));
		addScreen(entities.toysLightYellow(5574, 300));
		addScreen(entities.toysLightYellow(5616, 345));
		addScreen(entities.toysLightYellow(5572, 340));
		addScreen(entities.toysLightRed(5569, 314));
		addScreen(entities.toysLightRed(5591, 300));
		addScreen(entities.toysLightRed(5565, 292));
		addScreen(entities.toysLightRed(5623, 303));
		addScreen(entities.toysLightGreen(5569, 306));
		addScreen(entities.toysLightGreen(5619, 325));
		addScreen(entities.toysLightGreen(5565, 327));
		addScreen(entities.toysLightRed(5627, 350));
		addScreen(entities.lightsourceCopperCapsTree(5530, 355));
		addScreen(entities.lightsourceCopperCaps(5560, 355));
		addScreen(entities.xmasMeshuraTrader1(5472, 504));
		addScreen(entities.xmasMeshuraTrader2(5568, 504));
		//nitro
		addScreen(entities.lightsourceNitro1(3230, 528));
		addScreen(entities.lightsourceNitro2(3137, 552));
		addScreen(entities.lightsourceNitro3(3133, 533));
		//fences
		addScreen(entities.xmasMeshuraDetailedLong(3880, 447));
		addScreen(entities.xmasMeshuraWall1(4643, 306));
		addScreen(entities.xmasMeshuraDetailed(5029, 369));
		addScreen(entities.xmasMeshuraDetailed(5175, 328));
		addScreen(entities.xmasMeshuraDetailed(5627, 207));
		addScreen(entities.xmasMeshuraDetailedLong(5463, 207));
		addScreen(entities.xmasMeshuraDetailed(6139, 162));
		addScreen(entities.xmasMeshuraWall1(8842, 1446));
		addScreen(entities.xmasMeshuraDetailed(8134, 1633));
		addScreen(entities.xmasMeshuraDetailedLong(7482, 1444));
		addScreen(entities.xmasMeshuraWall1(6060, 1441));
		addScreen(entities.xmasMeshuraDetailedLong(4817, 1632));
		addScreen(entities.xmasMeshuraDetailed(3984, 1450));
		addScreen(entities.xmasMeshuraWall1(4132, 1444));
		addScreen(entities.xmasMeshuraDetailed(3555, 2220));
		addScreen(entities.xmasMeshuraDetailedLong(3999, 2268));
		addScreen(entities.xmasMeshuraDetailed(3858, 2604));
		addScreen(entities.xmasMeshuraDetailed(1613, 1500));
		addScreen(entities.xmasMeshuraDetailed(2501, 1356));
		addScreen(entities.xmasMeshuraDetailed(1420, 2076));
		addScreen(entities.xmasMeshuraDetailed(1389, 2385));
		addScreen(entities.xmasMeshuraDetailedLong(2440, 3120));
		addScreen(entities.xmasMeshuraWall1(2571, 3240));
		addScreen(entities.xmasMeshuraWall1(2996, 2988));
		//utility poles
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(3825, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(4305, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(4785, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(5265, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(5745, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(6225, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(6705, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(7185, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(7665, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(8145, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(8625, 1440), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(8593, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(8113, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(7633, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(7153, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(6673, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(6193, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(5713, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(5233, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(4753, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(4273, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(3793, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall2(3313, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(2833, 5568), 112));
		addScreen(setOverrideZ(entities.xmasMeshuraWall1(3057, 1992), 112));//saloon

		addScreen(setOverrideZ(entities.xmasMeshuraSaloonEntrance(1256, 1032), -9)); //guard post mil base
		addScreen(setOverrideZ(entities.xmasMeshuraSaloonEntrance(2058, 5232), -9)); //guard post dock

		addScreen(entities.xmasDeadRanger(7154, 6141));

		xmasTree(115.375, 96.875, add); //near saloon

		xmasTreeStable(306.875, 46.250, add); //jail

		addScreen(entities.mistletoe(3831, 1806));
		addScreen(entities.mistletoe(6803, 1104));
		addScreen(entities.mistletoe(9702, 4822));
		addScreen(entities.mistletoe(6627, 6646));
		addScreen(entities.mistletoe(571, 5505));
		addScreen(entities.mistletoe(2857, 1801));

		// boat
		add(entities.giftBig1(81.031, 99.958));
		add(setOverrideZ(entities.xmasTreeTiny3(83.625, 95.167), 22));
		add(entities.gift4(80.46875, 97.8));
		add(entities.gift3Held(83.5, 95.125));

		addScreen(setFacingRight(entities.giftBig1(2523, 2006)));
		addScreen(setFacingRight(entities.giftBig2(1190, 489)));
		addScreen(setFacingRight(setOverrideZ(entities.gift4NoCol(1164, 507), 40)));
		addScreen(entities.giftPile5(675, 1456));
		addScreen(setFacingRight(entities.gift2Held(649, 1456)));
		addScreen(entities.giftPile1(3726, 2333));
		addScreen(setFacingRight(entities.giftBig2(3678, 2343)));
		addScreen(setFacingRight(entities.giftBig1(3646, 2326)));
		addScreen(entities.gift6(3662, 2349));
		addScreen(setFacingRight(entities.gift4(3627, 2320)));
		addScreen(setFacingRight(entities.gift1Held(3753, 2322)));
		addScreen(entities.gift6(3274, 556));
		addScreen(entities.giftBig1(3136, 561));
		addScreen(entities.giftBig2(3113, 573));
		addScreen(entities.gift3Held(3586, 762));
		addScreen(setOverrideZ(setFacingRight(entities.gift3Held(5041, 164)),19));
		addScreen(setFacingRight(entities.giftBig2(5180, 129)));
		addScreen(entities.gift4(6080, 132));
		addScreen(entities.giftBig1(7701, 709));
		addScreen(entities.giftBig2(7654, 733));
		addScreen(entities.gift5(7571, 711));
		addScreen(entities.giftPilePine(9817, 1133));
		addScreen(setFacingRight(entities.giftPile5(10405, 955)));
		addScreen(setOverrideZ(entities.gift6(10405, 1361), 46));
		addScreen(entities.gift4(9448, 1186));
		addScreen(entities.giftBig2(8599, 2703));
		addScreen(setFacingRight(entities.gift3Held(7769, 2218)));
		addScreen(entities.giftPile1(6961, 2474));
		addScreen(entities.giftBig1(7439, 3147));
		addScreen(setFacingRight(entities.gift4(7418, 3144)));
		addScreen(setFacingRight(entities.gift4(8316, 2998)));
		addScreen(entities.giftBig1(8386, 3028));
		addScreen(entities.giftBig2(8317, 3067));
		addScreen(setFacingRight(entities.gift1Held(8413, 2987)));
		addScreen(setOverrideZ(entities.gift6(10963, 6028), 59));
		addScreen(setOverrideZ(entities.gift5(9813, 6708), 62));
		addScreen(entities.giftBig2(9781, 6746));
		addScreen(setOverrideZ(setFacingRight(entities.gift3Held(4115, 6680)), 63));
		addScreen(entities.giftBig1(4665, 6814));
		addScreen(entities.gift6(4643, 6816));
		addScreen(setOverrideZ(entities.gift4(1635, 6488), 24));
		addScreen(entities.giftBig1(678, 5632));
		addScreen(entities.giftBig2(658, 5651));
		addScreen(setOverrideZ(entities.gift5(847, 5724), 15));
		addScreen(entities.giftPile5(505, 5855));
		addScreen(setFacingRight(entities.gift2Held(475, 5862)));
		addScreen(entities.gift4(378, 5660));
		addScreen(entities.giftPile1(2037, 4074));
		addScreen(entities.giftBig1(2127, 4699));
		addScreen(entities.gift6(2113, 4712));
		addScreen(setFacingRight(entities.giftBig1(1558, 4133)));
		addScreen(entities.gift4(1537, 4133));
		addScreen(setFacingRight(setOverrideZ(entities.giftBig2(738, 4441), 52)));
		addScreen(entities.gift5(1466, 4644));
		addScreen(entities.giftPile2(5968, 4959));
		addScreen(entities.gift6(5938, 4959));
		addScreen(entities.gift5(5157, 1159));
		addScreen(setFacingRight(entities.gift3Held(4920, 1278)));
		addScreen(entities.giftBig1(4850, 1423));
		addScreen(entities.giftPile1(5124, 1442));
		addScreen(setFacingRight(entities.gift2Held(4836, 1437)));
		addScreen(setFacingRight(setOverrideZ(entities.giftBig2(4938, 1271), 23)));
		addScreen(setOverrideZ(setFacingRight(entities.gift3Held(3153, 2045)), 109));
		addScreen(setOverrideZ(entities.gift4(137, 2941), 32));
		addScreen(setOverrideZ(entities.giftBig2(389, 3000), 28));
		addScreen(entities.giftBig1(515, 3481));
		addScreen(setFacingRight(entities.gift3Held(499, 3481)));
		addScreen(entities.giftPile1(3995, 4758));
		addScreen(setFacingRight(setOverrideZ(entities.giftBig1NoCol(4397, 4922), 40)));
		addScreen(setFacingRight(setOverrideZ(entities.giftBig2(3952, 5092), 101)));
		addScreen(setOverrideZ(entities.gift6(4300, 4690), 39));
		addScreen(setOverrideZ(setFacingRight(entities.gift2Held(4087, 5149)), 90));

		addScreen(entities.xmasTreeTiny1(3081, 1997));
		addScreen(entities.xmasTreeTiny3(3456, 499));
		addScreen(entities.xmasTreeTiny1(537, 5655));
		addScreen(entities.xmasTreeTiny2(10800, 6046));
		addScreen(entities.xmasTreeTiny1(555, 651));
	} else {
		add(entities.deadHanged(163.15625, 232.167));

		add(entities.barrel1blue(176.719, 14.375));  //copper caps
	}

	if (isNewYears && !MAPDEV) { //!ONLY for NewYears, NOT for Christmas
		if (aiRefs.giantAi) {
			aiRefs.giantAi.destroy();
			aiRefs.giantAi = undefined;
		}
		//!TODO - move to new location before newyears. Also move Pipbuck's icon
		const giantAi = new GiantAI(185.5, 140.5, world, map, giantProps);
		aiRefs.giantAi = giantAi;
		add(entities.npcGrinchBag(184.875, 140.25));

		add(entities.chemlightRed(177.5, 132.5));
		add(entities.chemlightYellow(193.5, 132.5));
		add(entities.chemlightBlue(177.5, 148.5));
		add(entities.chemlightGreen(193.5, 148.5));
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
				if (x > 220 && y > 100 && (tile === TileType.Water)) {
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

export function createMainMap(world: World): ServerMap {
	const map = createServerMap(
		'main', MapType.None, 44, 36, mainMinimapMap(undefined, undefined, world.holiday),
		TileType.Grass, MapUsage.Public, world
	);

	map.flags |= MapFlags.EditableEntitiesFire | MapFlags.EnableMelee;
	map.tileChangeRange = 20;
	// spawns
	map.spawnArea = rect(158.5, 49.875, 3, 0.75);

	//technical
	map.spawns.set('saloon', rect(106, 86, 2, 1.5));
	map.spawns.set('house', rect(237, 31, 2, 1));
	map.spawns.set('center', rect(174.5, 130.25, 2, 1));
	map.spawns.set('harbor', rect(81.5, 94.5, 1, 1));
	map.spawns.set('boats', rect(74, 84, 1, 1));
	map.spawns.set('mischouseinterior2exit', rect(343.1875, 178, 1.2, 1));
	map.spawns.set('mischouseinterior3exit', rect(89.5, 113, 2, 1));
	map.spawns.set('cave', rect(14, 61.5, 3, 1));
	map.spawns.set('shelter', rect(268, 0.625, 1, 0.5));
	map.spawns.set('manhole1', rect(141.25, 80, 1, 0.5));
	map.spawns.set('manhole-top', rect(184.25, 36, 1, 0.5));
	map.spawns.set('manhole-boat', rect(71.75, 152, 1, 0.5));
	map.spawns.set('manhole-bottomleft', rect(136.5, 224.5, 1, 0.5));
	map.spawns.set('manhole-bottomright', rect(278, 219, 1, 0.5));
	map.spawns.set('manhole-topright', rect(301.5, 118, 1, 0.5));
	map.spawns.set('test', rect(100, 90, 3, 1));

	//map.spawns.set('mischouseinterior1exit', rect(105.5, 85.5, 3, 3));

	map.spawns.set('raid', rect(130, 184, 1, 1));
	map.spawns.set('trade', rect(170, 16, 2, 2));
	map.spawns.set('trader', rect(170, 16, 2, 2));
	map.spawns.set('shop', rect(170, 16, 2, 2));
	map.spawns.set('base', rect(41, 18, 2, 2));
	map.spawns.set('exe', rect(64, 58, 2, 2));
	map.spawns.set('boat', rect(81, 89, 1, 1));
	map.spawns.set('river', rect(114, 123, 1, 1));
	map.spawns.set('dock', rect(50, 180, 2, 2));
	map.spawns.set('island1', rect(9, 120, 1, 1));
	map.spawns.set('island2', rect(11, 240, 1, 1));
	map.spawns.set('camp1', rect(135, 282, 1, 1));
	map.spawns.set('camp2', rect(323, 263, 1, 1));
	map.spawns.set('camp3', rect(308, 201, 2, 2));
	map.spawns.set('camp4', rect(185, 110.5, 1, 1));
	map.spawns.set('electro', rect(183, 209, 2, 2));
	map.spawns.set('farm1', rect(322, 52, 2, 2));
	map.spawns.set('farm2', rect(322, 116, 2, 2));
	map.spawns.set('farm3', rect(322, 199, 2, 2));
	map.spawns.set('jail', rect(303.5, 39.75, 1.5, 1));
	map.spawns.set('bloc', rect(244, 38, 2, 2));
	map.spawns.set('motel', rect(244, 38, 2, 2));
	map.spawns.set('park', rect(229, 133, 1, 1));
	map.spawns.set('guns', rect(103, 26, 2, 2));
	map.spawns.set('bridge', rect(32, 272, 2, 2));
	map.spawns.set('ghouls', rect(22, 127, 0.25, 0.25));
	map.spawns.set('scout', rect(185, 110.5, 1, 1));

	map.spawns.set('bottomleft', rect(32, 272, 1, 1));
	map.spawns.set('bottom', rect(160, 272, 1, 1));
	map.spawns.set('bottomright', rect(324, 272, 1, 1));
	map.spawns.set('left', rect(34, 130, 1, 1));
	map.spawns.set('right', rect(324, 130, 1, 1));
	map.spawns.set('topleft', rect(28, 28, 1, 1));
	map.spawns.set('top', rect(160, 28, 1, 1));
	map.spawns.set('topright', rect(324, 28, 1, 1));

	//wip
	map.spawns.set('train', rect(263, 244, 4, 2));

	//floor down
	map.spawns.set('motelOut2', rect(245.5, 29.5, 1, 0.2));
	map.spawns.set('motelOut3', rect(247.875, 29.5, 1, 0.2));
	//map.spawns.set('motelOut8', rect(251.875, 29.5, 1, 0.2));
	//map.spawns.set('motelOut9', rect(254.25, 29.5, 1, 0.2));
	//floor top
	//map.spawns.set('motelOut1', rect(245.5, 26.25, 1, 0.2));
	//map.spawns.set('motelOut2', rect(247.875, 26.25, 1, 0.2));
	//map.spawns.set('motelOut1', rect(251.875, 26.25, 1, 0.2));
	map.spawns.set('motelOut1', rect(254.375, 26.25, 1, 0.2));
	//map.spawns.set('motelOut5', rect(259.5, 26.25, 1, 0.2));


	map.respawns.push(rect(101, 26, 5, 3)); // guns
	map.respawns.push(rect(99, 88, 7, 5)); // saloon
	map.respawns.push(rect(167, 62, 6, 4)); // near regular spawn
	map.respawns.push(rect(180.125, 104.750, 3, 2)); // center

	const { addScreen, addWorld: add } = createAddToMap(world, map);


	// npcs
	spawnDeathGrip({
		points: [
			point(133.25, 141.5),
			point(14.125, 285.5),
			point(222, 170)
		],
		map,
		world,
		presenceTime: () => SECOND * 1.75,
		reSpawnTime: () => random(MINUTE * 40, MINUTE * 70),
	});

	spawnGhoul({
		points: [
			point(7, 43.375),
			point(74.75, 9),
			point(264, 13),
			point(303, 106),
			point(192, 202),
			point(199, 283),
			point(239, 272),
			point(54, 254),
		],
		map,
		world,
		presenceTime: () => SECOND * 1.75,
		reSpawnTime: () => random(MINUTE * 40, MINUTE * 70),
	});

	const npcs = [
		createNPCNeutral([
			point(99.906, 26.167),
			point(106.656, 25.083),
			point(110.875, 29.083),
			point(108.75, 29.208),
			point(109.313, 32.792),
			point(112, 32.958),
			point(105.25, 34.708),
			point(107.5, 32.542),
			point(107.125, 29.167),
			point(101.156, 28.708),
		], 'sihayhamo', world),

		createNPCNeutral([
			point(290.22, 39.56),
			point(295.94, 39.21),
			point(296.84, 46.33),
			point(297.36, 51.77),
			point(301.16, 51.54),
			point(305.75, 50.33),
			point(306.53, 51.83),
			point(300.59, 52.08),
			point(300.75, 57.08),
			point(299.78, 56.88),
			point(298.03, 57.92),
			point(296.75, 55.92),
			point(295.63, 57.04),
			point(293.47, 53.44),
			point(287.73, 51.31),
			point(290.63, 50.56),
			point(288.91, 46.42),
			point(292.2, 43.29),
		], 'pink', world),
		createNPCNeutral([
			point(323.78, 50.08),
			point(320.28, 55.38),
			point(316.19, 55.9),
			point(318.92, 49.46),
			point(310.75, 49.13),
			point(309.31, 45.75),
			point(311.66, 43.17),
			point(317.78, 39),
			point(323.09, 42.33),
		], 'zeb', world),
		createNPCNeutral([
			point(292.984, 37.021),
		], 'brown', world),
		createNPCNitroExpress(102.625, 23, map, world),
	];
	npcs.forEach(npc => add(npc));

	const aiRef: AIRefs  = {
		giantAi: undefined
	};

	const copperCaps = createNPCCopperCaps(copperCapsPos.x, copperCapsPos.y, map, world);
	add(entities.collider105x3nofly(173.8, 12.2));
	add(entities.collider105x3nofly(172.8, 12));
	npcs.push(copperCaps.npc);
	add(copperCaps.npc);
	copperCaps.entities.forEach(e => add(e));

	// tiles

	deserializeMap(map, mainMapData);

	if (!DEVELOPMENT) {
		snapshotTiles(map);
	}

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	//const giveLantern = createCoolDownGive(entities.lanternOn.type, MINUTE * 2);

	const isWinter = world.season === Season.Winter;
	//const isHalloween = world.holiday === Holiday.Halloween;

	const addWoodenFence = createWoodenFenceMaker(world, map);
	const addStoneWall = createStoneWallFenceMaker(world, map);
	const addParkFence = createParkFenceMaker(world, map);
	const addWire = createBarberedFence(world, map);


	function addTree(x: number, y: number, variant: number, web = false, spider = false) {
		add(entities.tree(x, y, variant, web, spider && !isWinter));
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
			if (hold === entities.stick1meat1.type && hasFlag(campFire.state, EntityState.On)) {
				holdItem(client.pony, entities.stick1meat2.type);
			} else if	(hold === entities.stick2meat1.type && hasFlag(campFire.state, EntityState.On)) {
				holdItem(client.pony, entities.stick2meat2.type);
			}

			if (hold === entities.torchHeldUnlit.type && hasFlag(campFire.state, EntityState.On)) {
				holdItem(client.pony, entities.torchHeldLit.type);
			}
		};
	};

	const addCampfireHam = (x: number, y: number) => {
		addCampfire(x, y);
		addHam(x + 0.375, y - 0.375);
		add(entities.campfiresticks(x - 0.125, y - 0.45));
	};

	function bonfire(x: number, y: number) {
		add(entities.bonfirePit(x, y + 0.083));
		add(entities.bonfirePitStones(x, y));
		add(entities.bonfireFire(x, y + 1.208));
		add(entities.bonfireWoodLit(x, y + 0.542));
	}
	bonfire(107, 64); //edit the position of this

	const cliffDecalsList = [entities.cliffDecal1, entities.cliffDecal2, entities.cliffDecal3];

	function cliffDecals(x: number, y: number) {
		const code = (Math.random() * 1000) % 4;
		const index1 = code & 0b11;
		const index2 = (code >> 2) & 0b11;
		const index3 = (code >> 4) & 0b11;
		index1 && index1 !== 3 && add(cliffDecalsList[index1 - 1](x, y)); // no decal 2 here
		index2 && add(cliffDecalsList[index2 - 1](x, y + 1));
		index3 && add(cliffDecalsList[index3 - 1](x, y + 2));
	}

	function cliffDecalsL(x: number, y: number) {
		const code = (Math.random() * 1000) % 2;
		(code & 0b01) && add(entities.cliffDecalL(x, y));
		(code & 0b10) && add(entities.cliffDecalL(x, y + 1));
	}
	function cliffDecalsR(x: number, y: number) {
		const code = (Math.random() * 1000) % 2;
		(code & 0b01) && add(entities.cliffDecalR(x, y));
		(code & 0b10) && add(entities.cliffDecalR(x, y + 1));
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

	const bookTypesGreenRed = [
		entities.bookHeldGreen, entities.bookHeldRed
	].map(e => e.type);
	//const bookTypesBluePurple = [
	//	entities.bookHeldBlue, entities.bookHeldPurple
	//].map(e => e.type);

	//let TESTMAPELEVATOR = false;
	//if (BETA && TESTMAPELEVATOR) {
	if (BETA) {
		add(entities.collider3x1nofly(143.28125, 45.75));
		add(entities.collider2x1nofly(145.46875, 45.75));
		caveElevator(144, 45, false, world, map, add);
		add(entities.testmap(145.34375, 49.75));
		add(entities.ladderInteractible(145.25, 48.125)).trigger = (_, client) => goToMap(world, client, 'secondmap');
		map.spawns.set('test', rect(145, 51, 2.75, 1));
	}

	tower(73.5625, 28.875, false, add);
	add(entities.towerladder(73.71875, 29));
	add(entities.metalsheetA(71.9375, 29));
	add(entities.metalsheet1(71.96875, 29));
	add(entities.metalsheet1(72.25, 29));
	add(entities.metalsheet1(72.53125, 29));
	add(entities.metalsheet1(72.8125, 29));
	add(entities.metalsheet1(73.09375, 29));
	add(entities.metalsheet1(73.375, 29));
	add(entities.metalsheetB(73.65625, 29));
	add(entities.towerbarber(72.15625, 27.417));

	add(entities.ladderInteractible(73.71875, 25.1)).trigger = (_, client) => teleportTo(client, 74.078125, 29.5625);
	add(entities.ladderInteractible(73.71875, 28.4)).trigger = (_, client) => teleportTo(client, 74.078125, 24.5);


	if (DEVELOPMENT) {
		addScreen(entities.apple(4920, 1493));
		addScreen(entities.apple(4920, 1483));
		addScreen(entities.apple(4920, 1473));
		addScreen(entities.apple(4910, 1473));
		addScreen(entities.apple(4930, 1473));
		addScreen(entities.apple(4958, 1473));
		addScreen(entities.apple(4948, 1473));
		addScreen(entities.apple(4948, 1482));
		addScreen(entities.apple(4948, 1493));
		addScreen(entities.apple(4958, 1493));
	}

	// orchard / mine entrance

	// const mineClosed = add(entities.mineClosed(76.5, 23.08));
	// setEntityName(mineClosed, 'Mine Closed');
	//const mineEntrance = add(entities.mineEntrance(76.5, 23.08));
	//mineEntrance.interact = (_, client) => goToMap(world, client, 'cave');

	addScreen(entities.pierMetal(2314, 2170));
	pierBridge(70.375 - 0.5, 89.084 - 0.5, true, false, false, add);
	pierBridge(80.40625 - 0.5, 91.209, false, true, false, add);
	addScreen(entities.trigger1x2(2560, 2359)).trigger = (_, client) => goToMap(world, client, 'island');
	add(createSignWithText(84.3125, 90.5, 'Party Island',
		`Hop on the boat to travel to an island, that is unique to your party`, entities.sign));

	function boatToIsland (x:number, y:number) {
		addScreen(entities.boatToIslandFloorMain(x + 293, y + 17));
		addScreen(entities.boatToIslandBase(x + 111, y + 52));
		addScreen(entities.boatToIslandBase2(x + 198, y + 83));
		addScreen(entities.boatToIslandOverlay(x + 255, y + 83));
		addScreen(entities.boatToIslandTop(x + 306, y + 42));
		addScreen(entities.boatToIslandTire(x + 284, y + 87));
		addScreen(entities.boatToIslandTire(x + 317, y + 86));

		addScreen(entities.boatToIslandWake(x + 220, y + 46));

		addScreen(entities.collider1x1NEnofly(x + 65, y + 50));
		addScreen(entities.collider1x1NEnofly(x + 91, y + 69));
		addScreen(entities.collider1x1NEnofly(x + 105, y + 80));

		addScreen(entities.collider1x1SEnofly(x + 67, y + 27));
		addScreen(entities.collider1x1SEnofly(x + 91, y + 9));

		addScreen(entities.collider3x1nofly(x + 131, y + 83));
		addScreen(entities.collider3x1nofly(x + 227, y + 83));
		addScreen(entities.collider3x1nofly(x + 131, y + 4));
		addScreen(entities.collider3x3nofly(x + 159, y + 4));
		addScreen(entities.collider3x1nofly(x + 159, y + 68));
		addScreen(entities.collider3x3nofly(x + 108, y + 19));
		addScreen(entities.collider2x1nofly(x + 321, y + 83));
		addScreen(entities.collider1x3nofly(x + 353, y + 12));
		addScreen(entities.collider1x3nofly(x + 329, y + 12));
		addScreen(entities.collider1x1nofly(x + 329, y + 4));
		addScreen(entities.collider1x1nofly(x + 353, y + 4));
	}
	boatToIsland(2336, 2334);

	add(createSignWithText(157.875, 60.5, 'Ashes Town', '      Ashes Town\n[under construction]', entities.sign));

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
	addCat(124.90625, 94.5);

	//manholes for sewers

	const tmX = 0.094;
	const tmY = 0.292;
	add(entities.manhole(141.625, 81.5));
	add(entities.manhole(184.75, 37.75));
	add(entities.manhole(301.84375, 120));
	add(entities.manhole(278.5, 221));
	add(entities.manhole(137.25, 226));
	add(entities.manhole(72, 153.5));
	add(entities.triggerManhole(141.625 + tmX, 81.5 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance1');
	add(entities.triggerManhole(184.75 + tmX, 37.75 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-top');
	add(entities.triggerManhole(301.84375 + tmX, 120 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-topright');
	add(entities.triggerManhole(278.5 + tmX, 221 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-bottomright');
	add(entities.triggerManhole(137.25 + tmX, 226 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-bottomleft');
	add(entities.triggerManhole(72 + tmX, 153.5 + tmY)).trigger = (_, client) => goToMap(world, client, 'sewers', 'entrance-left');

	//extra foliage
	/*add(entities.foliage2l3flip(270.125, 3.4166666666666665));
	add(entities.foliage2l2flip(269.71875, 3.5));
	add(entities.foliage2l1flip(270.21875, 3.0833333333333335));
	add(entities.foliage2l3flip(295.84375, 14.583333333333334));
	add(entities.foliage5flip(296.28125, 14));
	add(entities.foliage6(296.28125, 14.416666666666666));
	add(entities.foliage2l4flip(296.78125, 14.375));
	add(entities.foliage5(224.84375, 34.083333333333336));
	add(entities.foliage4flip(225.15625, 33.875));
	add(entities.foliage2l1(225.34375, 34.208333333333336));
	add(entities.foliage3(225.09375, 46.708333333333336));
	add(entities.foliage2l1(225.28125, 47.083333333333336));
	add(entities.foliage2flip(243.59375, 55.25));
	add(entities.foliage1flip(243.875, 55.541666666666664));
	add(entities.foliage2l1flip(243.46875, 55.833333333333336));
	add(entities.foliage6flip(119.8125, 60.166666666666664));
	add(entities.foliage2l1flip(120.21875, 59.875));
	add(entities.foliage2l3flip(120.03125, 60.208333333333336));
	add(entities.foliage3(135.15625, 60.208333333333336));
	add(entities.foliage2flip(134.78125, 60.041666666666664));
	add(entities.foliage6(135.25, 60));
	add(entities.foliage2l1(131.5, 60.25));
	add(entities.foliage1flip(138.03125, 62.791666666666664));
	add(entities.foliage3(137.59375, 62.041666666666664));
	add(entities.foliage3(137.40625, 62.583333333333336));
	add(entities.foliage4(137, 62.416666666666664));
	add(entities.foliage5(149.875, 59.833333333333336));
	add(entities.foliage4flip(150.15625, 60.125));
	add(entities.foliage2flip(149.71875, 60.125));
	add(entities.foliage2l4(164.9375, 60.25));
	add(entities.foliage2l5(165.1875, 60.166666666666664));
	add(entities.foliage2l3flip(165, 60.541666666666664));
	add(entities.foliage4(169.53125, 63.083333333333336));
	add(entities.foliage2flip(169.21875, 63.291666666666664));
	add(entities.foliage2l1(169.4375 63.708333333333336));
	add(entities.foliage2l2(169.78125 63.541666666666664));
	add(entities.foliage2l1flip(169.5 63.291666666666664));
	add(entities.foliage2l2(181.09375 59.75));
	add(entities.foliage6(179.84375 60.166666666666664));
	add(entities.foliage6flip(180.40625 60.291666666666664));
	add(entities.foliage2l1(180.71875 59.958333333333336));
	add(entities.foliage2l1flip(180.03125 60.333333333333336));
	add(entities.foliage2l1flip(180.96875 60.166666666666664));
	add(entities.foliage2l3flip(195.28125 60.125));
	add(entities.foliage2l2flip(194.875 60.125));
	add(entities.foliage2l4(212.125 63.958333333333336));
	add(entities.foliage4flip(210.09375 60.208333333333336));
	add(entities.foliage6flip(209.8125 60.166666666666664));
	add(entities.foliage2l1(209.96875 60.333333333333336));
	add(entities.foliage5(225.1875 59.833333333333336));
	add(entities.foliage4(225.125 60.125));
	add(entities.foliage3flip(225.46875 60.041666666666664));
	add(entities.foliage2l4flip(239.75 60));
	add(entities.foliage2l3flip(240 60.125));
	add(entities.foliage6(240.21875 60.083333333333336));
	add(entities.foliage3(254.84375 60.125));
	add(entities.foliage3flip(255.1875 59.916666666666664));
	add(entities.foliage2flip(255.34375 60.291666666666664));
	add(entities.foliage1flip(249.09375 58.708333333333336));
	add(entities.foliage2flip(251.125 58.458333333333336));
	add(entities.foliage4(269.78125 60.166666666666664));
	add(entities.foliage4flip(270.15625 59.791666666666664));
	add(entities.foliage3flip(270.34375 60.208333333333336));
	add(entities.foliage2l4(294.65625 62.041666666666664));
	add(entities.foliage2l3flip(294.8125 62.458333333333336));
	add(entities.foliage2l2flip(293.90625 62.541666666666664));
	add(entities.foliage2l2(294.5625 62.791666666666664));
	add(entities.foliage6flip(294.40625 62.5));
	add(entities.foliage6(155.75 65.20833333333333));
	add(entities.foliage2l4(155.4375 65.45833333333333));
	add(entities.foliage2l3flip(155.8125 65.58333333333333));
	add(entities.foliage2l5(212.53125 64.04166666666667));
	add(entities.foliage2l3(212.375 64.66666666666667));
	add(entities.foliage2l2flip(213.03125 64.75));
	add(entities.foliage2l1flip(212.5625 64.95833333333333));
	add(entities.foliage2l1(212.625 64.29166666666667));
	add(entities.foliage6flip(212.875 64.41666666666667));
	add(entities.foliage3(273.65625 65.375));
	add(entities.foliage4(274.28125 65.29166666666667));
	add(entities.foliage5(273.9375 65.04166666666667));
	add(entities.foliage2flip(273.09375 65.5));
	add(entities.foliage3l2flip(347.71875 73.375));
	add(entities.foliage2l3(347.4375 73.79166666666667));
	add(entities.foliage2l2(348.15625 73.45833333333333));
	add(entities.foliage3l3flip(344.1875 74.25));
	add(entities.foliage2l4flip(345.0625 74.29166666666667));
	add(entities.foliage2l5(344.625 74.54166666666667));
	add(entities.foliage2l2flip(344.21875 74.5));
	add(entities.foliage6(351.5 74.29166666666667));
	add(entities.foliage6flip(351.0625 74.16666666666667));
	add(entities.foliage2l1(351.15625 74.41666666666667));
	add(entities.foliage5(340.25 80.41666666666667));
	add(entities.foliage3flip(340.125 80.875));
	add(entities.foliage2l4flip(342.84375 80.20833333333333));
	add(entities.foliage2l3flip(342.4375 80.33333333333333));
	add(entities.foliage2l1(342.125 80.20833333333333));
	add(entities.foliage2l3(185.78125 103.95833333333333));
	add(entities.foliage2l3flip(185.25 104.08333333333333));
	add(entities.foliage2l4flip(263.375 129.95833333333334));
	add(entities.foliage2l3(263.9375 129.91666666666666));
	add(entities.foliage2l1flip(263.6875 130.08333333333334));
	add(entities.foliage2l2flip(263.90625 130.375));
	add(entities.foliage2l3(263.28125 130.125));
	add(entities.foliage2l4(264.46875 130.41666666666666));
	add(entities.foliage5(322 138.58333333333334));
	add(entities.foliage6flip(321.46875 138.20833333333334));
	add(entities.foliage2l4(322.5 138.20833333333334));
	add(entities.foliage2l3(322.875 138.45833333333334));
	add(entities.foliage2l2flip(321.4375 138.5));
	add(entities.foliage2l3(321.71875 139));
	add(entities.foliage2l2flip(321.84375 137.54166666666666));
	add(entities.foliage2l3(323.15625 139));
	add(entities.foliage2l2(323.625 139.04166666666666));
	add(entities.foliage2l4flip(296.15625 167.33333333333334));
	add(entities.foliage2l5(296.5 167.83333333333334));
	add(entities.foliage4(295.8125 168));
	add(entities.foliage2flip(295.34375 168.04166666666666));
	add(entities.foliage2l3flip(142.78125 195.625));
	add(entities.foliage2l4(142.46875 195.5));
	add(entities.foliage6flip(187.28125 206.16666666666666));
	add(entities.foliage5flip(186.40625 206.33333333333334));
	add(entities.foliage4flip(185.71875 206.375));
	add(entities.foliage3(186.1875 206.375));
	add(entities.foliage2flip(185.25 206.375));
	add(entities.foliage2l4(187 206.375));
	add(entities.foliage2l3(187.34375 205.125));
	add(entities.foliage2l2(187.25 205.41666666666666));
	add(entities.foliage2l4(124.59375 214.29166666666666));
	add(entities.foliage2l5(125.25 214.29166666666666));
	add(entities.foliage2l3flip(124.9375 214.375));
	add(entities.foliage2l2flip(124.15625 214.29166666666666));
	add(entities.foliage2l1(133.46875 214.58333333333334));
	add(entities.foliage2l2flip(132.4375 214.29166666666666));
	add(entities.foliage2l3flip(133.28125 214.375));
	add(entities.foliage2l4flip(132.84375 214.375));
	add(entities.foliage2l3(139.78125 214.29166666666666));
	add(entities.foliage2l2flip(139.34375 214.29166666666666));
	add(entities.foliage4flip(89.21875 231.91666666666666));
	add(entities.foliage2flip(88.875 231.83333333333334));
	add(entities.foliage6(149.34375 231.95833333333334));
	add(entities.foliage6flip(163.875 231.91666666666666));
	add(entities.foliage4flip(179.3125 231.95833333333334));
	add(entities.foliage3flip(89.125 232.16666666666666));
	add(entities.foliage1(103.84375 232.16666666666666));
	add(entities.foliage3flip(102.34375 235.54166666666666v
	add(entities.foliage4(101.5 235.125));
	add(entities.foliage6(101.96875 235.16666666666666));
	add(entities.foliage2l1(101.375 235.5));
	add(entities.foliage2l1flip(101.8125 235.5));
	add(entities.foliage3flip(105.15625 232.95833333333334));
	add(entities.foliage2flip(104.71875 232.625));
	add(entities.foliage3(104.34375 232.29166666666666));
	add(entities.foliage1flip(104.375 232.79166666666666));
	add(entities.foliage4flip(105.59375 233.08333333333334));
	add(entities.foliage1flip(105.6875 233.41666666666666));
	add(entities.foliage3(118.8125 232.08333333333334));
	add(entities.foliage5(135.46875 238.20833333333334));
	add(entities.foliage2flip(135.875 238.54166666666666));
	add(entities.foliage1flip(135.0625 238.58333333333334));
	add(entities.foliage6flip(133.8125 232.125));
	add(entities.foliage4flip(134.3125 232.04166666666666));
	add(entities.foliage3(134.09375 232.20833333333334));
	add(entities.foliage6flip(135.46875 238.79166666666666));
	add(entities.foliage6(134.90625 236.5));
	add(entities.foliage6(134.65625 236.04166666666666));
	add(entities.foliage6flip(134.75 236.75));
	add(entities.foliage2l1(134.53125 236.5));
	add(entities.foliage3flip(149.0625 232.20833333333334));
	add(entities.foliage4(148.96875 232.04166666666666));
	add(entities.foliage2l1(148.65625 232.08333333333334));
	add(entities.foliage6(151.34375 233.66666666666666));
	add(entities.foliage5flip(151 233));
	add(entities.foliage2l3flip(150.78125 233.33333333333334));
	add(entities.foliage2l4(151.78125 233.45833333333334));
	add(entities.foliage2l5(150.15625 232.83333333333334));
	add(entities.foliage2l5-flip(149.875 233.33333333333334));
	add(entities.foliage2l2flip(150.34375 233.54166666666666));
	add(entities.foliage3(153.21875 239.625));
	add(entities.foliage2flip(153.65625 239.79166666666666));
	add(entities.foliage2l2(154.09375 239.45833333333334));
	add(entities.foliage2l4flip(153.59375 239.33333333333334));
	add(entities.foliage2l5(154.53125 239.41666666666666));
	add(entities.foliage2l1flip(164.1875 232.125));
	add(entities.foliage2l2flip(163.8125 232.16666666666666));
	add(entities.foliage5(161.4375 237));
	add(entities.foliage4flip(162.125 236.45833333333334));
	add(entities.foliage3(162.21875 237.08333333333334));
	add(entities.foliage2flip(161 237.41666666666666));
	add(entities.foliage1(161.4375 237.41666666666666));
	add(entities.foliage3(178.875 232.125));
	add(entities.foliage2flip(179.28125 232.25));
	add(entities.foliage5flip(194.03125 232.20833333333334));
	add(entities.foliage2l4flip(194.34375 232.54166666666666));
	add(entities.foliage2l3flip(195.84375 232.91666666666666));
	add(entities.foliage2l3(194.90625 232.45833333333334));
	add(entities.foliage2l1flip(195.40625 232.83333333333334));
	add(entities.foliage6flip(196.46875 233.04166666666666));
	add(entities.foliage2l1(194.90625 232.83333333333334));
	add(entities.foliage2l2flip(195.34375 233.04166666666666));
	add(entities.foliage6(197.78125 237.16666666666666));
	add(entities.foliage2l3(197.40625 236.95833333333334));*/

	//utility poles and wires
	const utilityPoleWireDown = (x: number, y: number, addFix = false) => {
		add(entities.utilityWiredown(x, y));
		if (addFix) {
			add(entities.utilityWiredownfix(x, y));
		}
	};

	const utilityPoleWire1 = (x: number, y: number) => {
		add(entities.utilityWire1(x + 7.5, y + 0.25));
		add(entities.utilityWireShadow1(x + 7.5, y + 0.75));
	};
	const utilityPoleWire2 = (x: number, y: number) => {
		add(entities.utilityWire2(x + 7.5, y + 0.25));
		add(entities.utilityWireShadow2(x + 7.5, y - 0.375));
	};
	const utilityPole = (x: number, y: number) => {
		const ran2 = random(0, 1, false);
		const poleRandom = [entities.utilitypoleBaseLong1, entities.utilitypoleBaseLong2];

		add(poleRandom[ran2](x, y));
		add(entities.utilitypoleElectro(x, y));
		add(entities.utilitypoleElectroShadow(x - 1, y - 0.75));
		add(entities.dummy2x2(x - 1, y - 1));
		add(entities.colliderUtilityPole(x - 0.5, y - 0.25));
	};

	// !truck road
	utilityPole(89, 232);
	utilityPole(104, 232);
	utilityPole(119, 232);
	utilityPole(134, 232);
	utilityPole(149, 232);
	utilityPole(164, 232);
	utilityPole(179, 232);
	utilityPole(194, 232);
	utilityPole(209, 232);
	utilityPole(224, 232);
	utilityPole(239, 232);
	utilityPole(254, 232);
	utilityPole(269, 232);
	utilityPoleWire1(89, 232);
	utilityPoleWire2(104, 232);
	utilityPoleWire1(119, 232);
	utilityPoleWire1(134, 232);
	utilityPoleWire1(149, 232);
	utilityPoleWire2(164, 232);
	utilityPoleWire1(179, 232);
	utilityPoleWire2(194, 232);
	utilityPoleWire1(209, 232);
	add(entities.utilityWire3(226.96875, 232));
	add(entities.utilityWire4(237.875, 232));
	utilityPoleWire1(239, 232);
	utilityPoleWire1(254, 232);
	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: 89,
			y: 232,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: 89,
			y: 232,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: 119,
			y: 232,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: 119,
			y: 232,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: 149,
			y: 232,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: 149,
			y: 232,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: 179,
			y: 232,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: 179,
			y: 232,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: 209,
			y: 232,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: 209,
			y: 232,
		}
	}, world, map, (_delta, time) => isNight(time));
	//boat
	cycleEntity({
		entity: {
			entity: entities.saloonLightInsideSquare,
			x: 77,
			y: 95,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 77,
			y: 95,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.saloonLightInsideSquare,
			x: 77,
			y: 98.25,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 77,
			y: 98.25,
		}
	}, world, map, (_delta, time) => isNight(time));
	add(entities.utilitypoleLamp(239, 232));
	add(entities.utilitypoleLamp(269, 232));
	// !horizontal road
	placeInRowRandom(127, 63.5, 2, 6, roadLanesH, add);
	add(entities.roadLaneH1(145, 63.5));
	placeInRowRandom(157, 63.5, 2, 6, roadLanesH, add);
	placeInRowRandom(175, 63.5, 3, 6, roadLanesH, add);
	placeInRowRandom(199, 63.5, 2, 6, roadLanesH, add);
	placeInRowRandom(223, 63.5, 5, 6, roadLanesH, add);
	placeInRowRandom(265, 63.5, 1, 6, roadLanesH, add);
	utilityPole(120, 60);
	utilityPole(135, 60);
	utilityPole(150, 60);
	utilityPole(165, 60);
	utilityPole(180, 60);
	utilityPole(195, 60);
	utilityPole(210, 60);
	utilityPole(225, 60);
	utilityPole(240, 60);
	utilityPole(255, 60);
	utilityPole(270, 60);
	utilityPoleWire1(120, 60);
	utilityPoleWire2(135, 60);
	utilityPoleWire1(150, 60);
	utilityPoleWire1(165, 60);
	utilityPoleWire2(180, 60);
	utilityPoleWire1(195, 60);
	utilityPoleWire1(210, 60);
	utilityPoleWire1(225, 60);
	utilityPoleWire2(240, 60);
	utilityPoleWire1(255, 60);

	utilityPole(225, 47);
	utilityPole(225, 34);
	utilityPoleWireDown(224.25, 37.917);
	utilityPoleWireDown(225.84375, 37.917);
	utilityPoleWireDown(224.25, 44.375);
	utilityPoleWireDown(225.84375, 44.375);

	utilityPoleWireDown(224.25, 50.917);
	utilityPoleWireDown(225.84375, 50.917);
	utilityPoleWireDown(224.25, 57.375);
	utilityPoleWireDown(225.84375, 57.375);
	add(entities.utilityWireShadow3(224.21875, 51.209));
	add(entities.utilityWireShadow3(225.8125, 51.209));
	add(entities.utilityWire3(227.96875, 33.25));

	house4(159.75, 59, add);
	house2(166.75, 58, add);
	add(entities.mm2window(167.9375, 58));
	house7(182.5, 59.625, add);
	house5(152, 59, add);
	add(entities.posterPeaceTall(151.40625, 59.042));
	add(entities.posterVictoryTall(152.125, 59.084));
	add(entities.mm2homefrontSide(173.531, 57.417));
	add(entities.mm2broke3(171.094, 58));
	add(entities.mm2broke2(169.125, 58));
	add(entities.mm2broke1(170.875, 58));
	add(entities.mm2broke1(172.844, 58));
	add(entities.mm2broke1(167.375, 58));
	add(entities.mm2broke2(172.625, 58));

	addScreen(setOverrideZ(entities.ammoCrateGreen(5444, 1411), 14));
	addScreen(entities.ammoCrateBrown(5444, 1411));
	antennae(154.5, 51.75, true, true, add);
	add(entities.barrel1khaki(157.906, 55));
	add(entities.barrelburied1blue(159.688, 59.917));
	add(entities.lanternOnTall(170.34375, 58.8));
	add(entities.bathOldSide(167.75, 59.125));
	add(entities.benchMetal2(162.438, 59.208));
	add(entities.boxPassword(154.25, 52.958));
	add(entities.barrel1redTall(158, 55.083));
	add(entities.barrel1yellow(158.406, 55.958));
	add(entities.crate1A(187.813, 58.25));
	add(entities.crate1BTall(187.938, 58.292));
	add(entities.crate1A(188.156, 57.125));
	add(entities.crate2A(181.875, 60.292));
	add(entities.sofa1(172.25, 58.125));
	add(entities.ammobox3(170.625, 59.375));
	addCampfireHam(159.65625, 52);
	add(entities.stableSchoolSit(159.344, 52.417));
	add(entities.table1long(156.125, 49.333));
	add(entities.table1(162, 48.125));
	add(entities.table3metalNoCol(157.156, 50.208));
	add(entities.tablefan2(156.406, 49.875));
	add(entities.terminal1right(156.094, 50.167));
	add(entities.stableLibraryBookPile1Tall(155.656, 50.25)).interact = createCoolDownGive(sample(bookTypesGreenRed));
	addScreen(entities.drinkWorldMug(5001, 1220)).interact = createCoolDownGive(entities.mug1Inv.type);
	add(entities.radiosetMic(162, 48.208));
	add(entities.fridgeMediumOldFront(160.656, 48));
	add(entities.fridgeHugeOldFront(189.90625, 55.5));
	add(entities.alarmclock(181.906, 60.375));
	add(entities.boards(174.844, 57.417));
	add(entities.boards2B(160.156, 59.208));
	add(entities.pie1(172.906, 58.167));
	add(entities.sniperWeapon(170.844, 59.458));
	add(entities.stablePoolTowel3(157.21875, 50.34));

	//saloon
	add(entities.saloonLogoLightBlue(103.25, 79.583));
	add(entities.saloonLogoLightBlue(103.469, 80.833));
	add(entities.saloonLogoLightBlue(99.844, 79.458));
	add(entities.saloonLogoLightGreen(104.531, 81.042));
	add(entities.saloonLogoLightGreen(101.531, 79.667));
	add(entities.saloonLogoLightGreen(99.094, 79.333));
	add(entities.saloonLogoLightRed(104.7, 78.55));
	add(entities.saloonLogoLightRed(100.594, 79.5833));
	add(entities.saloonLogoLightYellow(102.406, 79.708));
	add(entities.saloonLogoLightYellow(104, 79.333));
	addScreen(entities.buildingSaloon2Piece1(3151, 2040));
	addScreen(entities.buildingSaloon2Piece2(3208, 2040));
	addScreen(entities.buildingSaloon2Piece3(3257, 2040));
	addScreen(entities.buildingSaloon2Piece4(3327, 2040));
	addScreen(entities.buildingSaloon2Piece5(3409, 2040));
	addScreen(entities.buildingSaloon2Sign(3260, 2040));
	addScreen(entities.buildingSaloon2Roof1(3147, 2040));
	addScreen(entities.buildingSaloon2Roof2(3237, 2040));
	addScreen(entities.buildingSaloon2Roof3(3327, 2040));
	addScreen(entities.buildingSaloon2Roof4(3417, 2040));
	add(entities.collider4x4nofly(97.75, 81.25));
	add(entities.collider4x4nofly(101.75, 81.25));
	add(entities.collider4x4nofly(105.75, 81.25));
	add(entities.collider1x4nofly(109.25, 81.25));
	add(entities.collider4x2nofly(97.75, 79.25));
	add(entities.collider4x2nofly(101.75, 79.25));
	add(entities.collider4x2nofly(105.75, 79.25));
	add(entities.collider1x2nofly(109.25, 79.25));
	lockTiles(map, 98, 79, 12, 7);

	add(entities.triggerLadder(107, 85.05)).trigger = (_, client) => goToMap(world, client, 'saloon', 'saloonMain');

	add(entities.powergenerator1(94.8125, 82.625));
	add(entities.utilitypoleBaseLong1(96, 83));
	add(entities.utilitypoleElectro(96, 83));
	add(entities.dummy2x2(95, 82));
	add(entities.utilityWire4(94.84375, 82.2917));
	add(entities.utilityWire3(98.9375, 82.917));
	add(entities.utilitypoleElectroShadow(95, 82.25));

	add(entities.utilitypoleBase2(110, 86));
	add(entities.utilitypoleMega(110, 86));

	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: 110,
			y: 86,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: 110,
			y: 86,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.dummy,
			x: 109.8125,
			y: 85.792,
		},
		otherEntity: {
			entity: entities.utilitypoleLampShadow,
			x: 109.8125,
			y: 85.792,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.dummy,
			x: 109.46875,
			y: 85.5,
		},
		otherEntity: {
			entity: entities.utilitypoleMegaShadow,
			x: 109.46875,
			y: 85.5,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2EntranceNight,
			x: 106.53125,
			y: 85,
		},
		otherEntity: {
			entity: entities.buildingSaloon2EntranceDay,
			x: 106.53125,
			y: 85,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight1,
			x: 98.375,
			y: 85.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay1,
			x: 98.375,
			y: 85.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight2,
			x: 101.16,
			y: 85.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay2,
			x: 101.16,
			y: 85.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight3,
			x: 103.938,
			y: 85.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay3,
			x: 103.938,
			y: 85.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.buildingSaloon2ShadowNight4,
			x: 106.719,
			y: 85.25,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDay4,
			x: 106.719,
			y: 85.375,
		}
	}, world, map, (_delta, time) => isNight(time));
	//windows
	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: 99.71875,
			y: 83.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 99.71875,
			y: 83.67,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: 101.21875,
			y: 83.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 101.21875,
			y: 83.67,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: 102.75,
			y: 83.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 102.75,
			y: 83.67,
		}
	}, world, map, (_delta, time) => isNight(time));

	cycleEntity({
		entity: {
			entity: entities.saloonLights,
			x: 104.71875,
			y: 83.67,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 104.71875,
			y: 83.67,
		}
	}, world, map, (_delta, time) => isNight(time));
	//door
	cycleEntity({
		entity: {
			entity: entities.saloonLightsDoor,
			x: 107,
			y: 84,
		},
		otherEntity: {
			entity: entities.dummy,
			x: 107,
			y: 84,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.dummy,
			x: 106.53125,
			y: 85,
		},
		otherEntity: {
			entity: entities.buildingSaloon2ShadowDoor,
			x: 106.53125,
			y: 85,
		}
	}, world, map, (_delta, time) => isNight(time));

	// !cave
	add(entities.collider105x3nofly(11.625, 57.875));
	add(entities.collider105x3nofly(12, 57.875));
	add(entities.collider105x3nofly(22.625, 58.875));
	add(entities.collider105x3nofly(23, 58.875));
	caveElevator(14, 56.75, false, world, map, add);
	add(entities.caveEDoor(16.3125, 61.125));
	add(entities.fencemetalstick(12, 60.375));
	add(entities.fencemetalstick(23, 61.375));
	add(entities.fencemetalright(23, 69));
	add(entities.fencemetalleft(12, 69));
	add(entities.fencemetalcenter1(13, 69));
	add(entities.fencemetalcenter3(19, 69));
	add(entities.fencemetalleft(18, 69));
	add(entities.fencemetalright(15, 69));
	add(entities.fencemetalcenter2(21, 69));
	placeInColumn(12, 64, 8, 1, entities.fencemetalwire, add);
	placeInColumn(23, 65, 7, 1, entities.fencemetalwire, add);
	add(entities.tree8(21.75, 66.375, 0));
	add(entities.tree3(19.6875, 67.75));
	add(entities.tree5Stump1(22.094, 61.125));
	add(entities.treeStump1(20.781, 59.958));
	add(entities.signArea(14.75, 69.5));

	/*const toysLight = (x: number, y: number) => {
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
	toysLight(114.90625 + 26, newY + 54.25 - 24);

	const ket1 = 26;
	const ket2 = 24;
	const toys = add(entities.crate1A(114.65625 + ket1, newY + 54.75 - ket2));
	toys.interact = (_, client) => updateEntityOptions(client.pony, getNextToyOrExtra(client));
	setEntityName(toys, 'Toy stash');
	add(entities.graffitiToys(114.65625 + ket1, newY + 54.75 - ket2));
	add(entities.lightsourceCrate1(114.65625 + ket1, newY + 54.75 - ket2));
	add(entities.lightsourceCrate2(113.875 + ket1, 68.75 - ket2));
	add(entities.powergenerator1(113.375 + ket1, newY + 54.334 - ket2));*/

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	function shelter(x: number, y: number) {
		add(entities.shelterEntrance(x, y));
		lockTiles(map, x - 1, y - 1, 5, 4);
	}
	shelter(267.625, 1.5);
	add(entities.triggerManhole(268.59375, 2.125)).trigger = (_, client) => goToMap(world, client, 'shelter1', 'shelter');

	//tpfixes / campfirefixes
	add(entities.dummy3x3(171, 19));
	add(entities.dummy3x3(152, 12.5));
	add(entities.dummy3x3(152, 15.5));
	add(entities.dummy3x2(152, 18.5));
	add(entities.dummy3x3(41.5, 42));
	add(entities.dummy3x3(41.5, 45));
	add(entities.dummy3x3(41.5, 48));
	add(entities.dummy3x3(42, 54));
	add(entities.dummy3x3(42, 60.875));
	add(entities.dummy3x3(43, 66.125));
	add(entities.dummy4x4(13, 62));
	add(entities.dummy4x4(17, 62));
	add(entities.dummy3x4(15.5, 66));
	add(entities.dummy3x3(83.5, 77));
	add(entities.dummy3x3(83.5, 80));
	add(entities.dummy3x3(67, 213));
	add(entities.dummy3x3(70, 213));
	add(entities.dummy3x3(183.5, 213));
	add(entities.dummy3x3(183.5, 216));
	add(entities.dummy3x3(341.5, 227.375));
	add(entities.dummy3x3(336, 170));
	add(entities.dummy3x3(347.5, 163));
	add(entities.dummy3x3(347, 108));
	add(entities.dummy3x3(347.5, 117));
	add(entities.dummy3x3(336.5, 25));
	add(entities.dummy3x3(336.5, 31));
	add(entities.dummy3x3(215, 89));
	add(entities.dummy3x3(218, 90));
	add(entities.dummy3x2(244, 83));
	add(entities.dummy3x2(251, 153));
	add(entities.dummy3x3(253, 169));
	add(entities.dummy3x3(253, 172));
	add(entities.dummy3x3(218, 143));
	add(entities.dummy3x3(218, 146));

	add(entities.dummy3x3(140, 78.5)); //sewers111
	add(entities.dummy3x3(183.25, 34.5)); //sewers111
	add(entities.dummy3x3(300.5, 116.5)); //sewers111
	add(entities.dummy3x3(277, 217.5)); //sewers111
	add(entities.dummy3x3(135.75, 223)); //sewers111
	add(entities.dummy3x3(70.75, 150.5)); //sewers
	add(entities.dummy3x3(342.25, 177)); //mischouseinterior2
	add(entities.dummy3x3(88.9375, 111)); //mischouseinterior3
	add(entities.dummy3x3(105.5, 85)); //saloon111
	add(entities.dummy3x3(267.125, 0)); //shelter
	add(entities.dummy3x3(236.40625, 29.5)); //house

	//sihayhamo campfire blocks
	add(entities.dummy4x4(104.5, 17));
	add(entities.dummy4x4(97, 21));
	add(entities.dummy4x4(101, 21));
	add(entities.dummy4x4(105, 21));
	add(entities.dummy4x4(97, 25));
	add(entities.dummy4x4(101, 25));
	add(entities.dummy4x4(105, 25));
	add(entities.dummy4x4(109, 25));
	add(entities.dummy4x4(102, 29));
	add(entities.dummy4x4(106, 29));
	add(entities.dummy4x4(110, 29));
	add(entities.dummy4x4(102, 33));
	add(entities.dummy4x4(106, 33));
	add(entities.dummy4x4(110, 33));

	//anti-fruit-cap-spawns - mil base
	add(entities.dummy1x2(36, 0));
	add(entities.dummy2x2(29, 0));
	add(entities.dummy3x4(20.75, 0));
	add(entities.dummy1x2(20, 0));
	add(entities.dummy4x4(0, 0));
	add(entities.dummy4x4(0, 4));
	add(entities.dummy4x4(0, 8));
	add(entities.dummy2x4(4, 7));
	add(entities.dummy1x4(3, 12));
	add(entities.dummy2x1(0, 12));
	add(entities.dummy1x3(4.75, 12));
	add(entities.dummy3x3(3, 16));
	add(entities.dummy1x4(1, 21));
	add(entities.dummy2x1(0, 20));

	//anti-fruit-cap-spawns - cliffs town
	add(entities.dummy4x4(157, 0));
	add(entities.dummy4x4(161, 0));
	add(entities.dummy4x4(165, 0));
	add(entities.dummy4x4(169, 0));
	add(entities.dummy4x4(197, 0));
	add(entities.dummy4x4(193, 0));
	add(entities.dummy4x4(188, 5));
	add(entities.dummy3x1(180, 10));
	add(entities.dummy2x1(183, 10));
	add(entities.dummy4x4(184, 6));
	add(entities.dummy1x4(187.75, 0));
	add(entities.dummy3x3(193, 4));
	add(entities.dummy1x2(182, 0));
	add(entities.dummy1x1(178, 9));
	add(entities.dummy1x1(176, 0));
	add(entities.dummy1x1(143, 11.5));
	add(entities.dummy1x1(147, 7));

	//carrots
	add(entities.dummy4x4(343, 73.5));
	add(entities.dummy4x4(347, 73.5));
	add(entities.dummy4x4(343, 77.5));
	add(entities.dummy4x4(347, 77.5));
	add(entities.dummy1x4(351, 73.5));
	add(entities.dummy1x4(351, 77.5));

	// !river town river camp
	bridgeWood(114, 109, add);
	house3(90, 111.5, 'paleblue', false, true, true, add);
	add(entities.triggerHouseDoor(90.65625, 111.625)).trigger = (_, client) => goToMap(world, client, 'mischouseinterior3');
	house5(110, 123, add);
	house4(121, 105, add);
	add(setFacingRight(entities.boards(121.4375, 105)));
	add(entities.sofa2(124.34375, 105.5));
	add(entities.lanternOn(123, 105.55));
	tentTriangle(143, 100, 'brown', 'up', add);
	tentTriangle(121.125, 123, 'blue', 'down', add);
	add(entities.katushka(93.188, 120.875));
	add(entities.benchtableTaburet(94.563, 117.833));
	add(entities.benchtableTaburet(91.469, 118.792));
	add(entities.benchtableTaburetB(94.469, 120.667));
	addScreen(setOverrideZ(entities.drinkWorldBeerGreen(2999, 2902), 35));
	addScreen(setOverrideZ(entities.drinkWorldWhiskey(2960, 2902), 44));
	addScreen(setOverrideZ(entities.drinkWorldVodka(2987, 2902), 64));
	add(entities.trashBychki3(94.469, 118.792));
	add(entities.trashBychki4(93.563, 120.875));
	add(entities.trashBychki2(91.844, 119.833));
	add(entities.trashBychki1(91.5, 119.583));
	add(entities.trashCan1(92.656, 120.917));
	add(entities.trashCan11(92.438, 121.042));
	add(entities.trashbottlebroken2(95.063, 118.958));
	add(entities.trashbottle2(91.688, 119.833));
	add(entities.wagonCoverBlue(143.594, 101.208));
	addScreen(entities.radio1(4012, 2573));
	add(entities.benchtableTaburetB(142.063, 96.667));
	add(entities.radiosetMic(142.031, 96.833));
	add(entities.crate3ASide(144.406, 99.583));
	add(entities.ammobox3(144.094, 96.958));
	add(entities.ammobox2(144.313, 97.292));
	add(entities.sniperWeapon(142.313, 96.542));
	add(entities.bedrollopen(142.375, 97.667));
	add(setFacingRight(entities.fridgeHugeOldFront(92.09375, 112.5)));
	add(entities.workbench(110.281, 124));
	add(entities.crate1B(108.625, 124.25));
	add(entities.crate1ATall2(108.75, 124.25));
	add(entities.lanternOnTall(108.78125, 124.5));
	add(entities.terminal1diag2(119.906, 122.583));
	add(entities.table1metal(120, 121.625));
	addScreen(setOverrideZ(entities.teapot1(3848, 2942), 15)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	addScreen(entities.drinkWorldMug(3834, 2879)).interact = createCoolDownGive(entities.mug1Inv.type);
	add(entities.stableGymCarpet1(119.375, 119.417));
	add(entities.stablePoolTowel2(120.906, 120.208));
	add(entities.plateBlue(119.65625, 120.417));
	add(entities.muffin1(119.563, 120.833));
	add(entities.orange(119.688, 120.625));
	add(entities.barrel1blue(111.875, 118.542));
	add(entities.barrel2red(112.406, 119.375));
	add(entities.barrel1khakiTall(112, 118.542));

	// !military base
	add(entities.signStopStanding1(47.59375, 65.875));
	cargoH(29.3125, 39.625, 'red', false, add);
	cargoH(32.6875, 39.625, 'green', true, add);
	cargoV(35.3125, 39.5, 'blue', false, add);
	cargoV(27.84375, 23, 'yellow', false, add);
	cargoV(27.84375, 23, 'red', true, add);
	cargoH(33.5625, 19.75, 'green', false, add);
	cargoH(33.5625, 19.75, 'blue', true, add);
	cargoVOpen(65.375, 20.75, 'red', 'closed', 'half', add);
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
	add(entities.fencemetalstick(37, 27));
	add(entities.fencemetalstick(37, 11.5));
	add(entities.fencemetalright(46, 48.5));
	add(entities.fencemetalleft(45, 48.5));
	add(entities.fencemetalcenter1(47, 21.5));
	placeInColumn(37, 30.5, 21, 1, entities.fencemetalwire, add);
	placeInColumn(46, 24.5, 27, 1, entities.fencemetalwire, add);
	placeInColumn(6, 2.5, 41, 1, entities.fencemetalwire, add);
	placeInColumn(67, 2.5, 22, 1, entities.fencemetalwire, add);
	placeInColumn(37, 2, 13, 1, entities.fencemetalwire, add);

	barracks(11, 6.5, add);
	barracks(18, 6.5, add);
	barracks(11, 16.5, add);
	barracks(18, 16.5, add);
	barracks(11, 26.5, add);
	barracks(18, 26.5, add);

	add(entities.guardpost1(39.344, 43));
	//add(entities.guardpostBlockFront(40.313, 45));
	add(entities.guardpost2(39.344, 41));
	add(entities.guardpost3(39.344, 43));
	createBoomgate(38.875, 41, 40.313, 45, world, map, 0, 0, false);

	add(entities.trashcontainer1(35.46875, 21));
	add(entities.crateEnclave(33.625, 20.625));
	add(entities.crateEnclave(12.344, 7.5));
	add(setOverrideZ(entities.crateEnclave(35.5, 9.625), 9));
	add(entities.crateEnclave(35.5, 9.625));
	add(entities.crate1A(36.9375, 10.417));
	add(entities.crate1A(30, 21.5));
	add(entities.crate1A(16.625, 18.208));
	add(entities.crate1A(13.969, 5.333));
	add(entities.crate1BTall(14.094, 6.125));
	add(entities.crate2A(14.156, 6.042));
	add(entities.crate2B(19.25, 17.458));
	add(setOverrideZ(entities.crate3ASide(15.25, 13.708), 9));
	add(entities.crate3BSide(15.156, 13.708));
	add(entities.crate3ASide(13.781, 14.667));
	add(entities.crateCover4(16.625, 18.208));
	add(entities.crate1A(7.219, 21.875));
	add(entities.crate1BTall(7.406, 22.208));
	add(entities.crate1B(7.125, 23.375));
	add(entities.crate3ASide(6.875, 20.25));
	add(entities.crate1A(8.1875, 23.042));
	add(entities.crate2B(7.938, 23.917));
	add(entities.crateCover1(8.1875, 23.042));
	add(entities.crateCover3(7.125, 23.375));
	add(entities.crate1B(36.78125, 8.75));
	add(entities.crate1ATall2(36.875, 10.5));
	add(entities.crate3BSide(36.96875, 11.417));
	add(entities.crateCover4Tall2(36.875, 10.5));
	add(entities.crateCover2(36.78125, 8.75));

	add(entities.gastank2Big(66.125 - 0.09375, 16.125));
	add(entities.gastank3Big(65.531 - 0.09375, 19.958));
	add(entities.gastankBig(66.25 - 0.09375, 19.25));
	add(entities.gastank3Small(66.219 - 0.09375, 13.417));
	add(entities.gastank3Tall(64.563 - 0.09375, 17.958));
	add(entities.gastankTall(66.438 - 0.09375, 14.25));

	dock(26, 9, add);
	dock(33, 9, add);

	tower(29, 53, false, add);
	add(entities.towerlamp(30.46875, 52.5));
	add(entities.ladderInteractible(29.65625, 47.25)).trigger = (_, client) => teleportTo(client, 32, 51.875);
	add(entities.ladderInteractible(30.25, 51.75)).trigger = (_, client) => teleportTo(client, 28.96875, 48.25);

	tower(9, 39, false, add);
	add(entities.towerlamp(8.656, 35.667));
	add(entities.ladderInteractible(8.78125, 32.459)).trigger = (_, client) => teleportTo(client, 8.90625, 33.875);
	add(entities.ladderInteractible(8.78125, 32.709)).trigger = (_, client) => teleportTo(client, 8.90625, 32);

	antennae(31.21875, 22.5, true, true, add);
	antennae(66, 12, false, false, add);


	add(setFacingRight(entities.hedgehog(44.875, 46.333)));
	add(entities.hedgehog(41.938, 54.292));
	add(setFacingRight(entities.hedgehog(46.156, 62)));
	add(entities.hedgehog(41.156, 65));
	add(entities.roadblock1(45.125, 45.083));
	add(entities.roadblock1(42.313, 55.417));
	add(entities.roadblock1(45.125, 67.583));

	// !dock
	add(entities.collider1x1(39.96875, 161.84));

	cargoH(51.781, 214, 'green', false, add);
	cargoH(52.406, 206, 'red', false, add);
	cargoH(62.406, 188.458, 'red', false, add);
	cargoV(56.094, 192.292, 'blue', false, add);
	cargoVOpen(72.625, 171.625, 'blue', 'half', 'closed', add);
	cargoVOpen(60.094, 207, 'red', 'closed', 'half', add);
	cargoV(48.813, 194.25, 'red', false, add);
	cargoVOpen(63.813, 207.375, 'yellow', 'open', 'closed', add);
	cargoV(63.813, 207.375, 'green', true, add);
	cargoV(56.094, 192.292, 'red', true, add);
	cargoV(52.813, 198.375, 'green', true, add);
	cargoVOpen(52.469, 194.125, 'yellow', 'closed', 'half', add);
	cargoH(51.844, 198.5, 'blue', false, add);
	cargoH(50.5, 209.3, 'yellow', false, add);
	cargoH(66.84375, 167.25, 'red', false, add);
	add(entities.graffitiA4(68.5, 167.25));
	cargoH(67, 167.25, 'green', true, add);
	cargoH(61.906, 191.625, 'yellow', false, add);
	cargoH(62.375, 195.5, 'blue', false, add);
	add(entities.graffitiA2(61.5, 195.5));

	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: 22,
			y: 176.5,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: 22,
			y: 176.5,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: 19,
			y: 194.5,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: 19,
			y: 194.5,
		}
	}, world, map, (_delta, time) => isNight(time));
	cycleEntity({
		entity: {
			entity: entities.utilitypoleLampLit,
			x: 28,
			y: 194.5,
		},
		otherEntity: {
			entity: entities.utilitypoleLamp,
			x: 28,
			y: 194.5,
		}
	}, world, map, (_delta, time) => isNight(time));

	add(entities.utilitypoleBase1(22.000, 176.5));
	add(entities.utilitypoleBase1(28.000, 194.5));
	add(entities.utilitypoleBase1(19.000, 194.5));
	add(entities.utilitypoleMega(19.000, 194.5));
	add(entities.buildingDockSignPost(41.5, 174));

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
	//add(entities.guardpostBlockFront(65.375, 219));
	//add(entities.guardpostBlockBack(70.1875, 219));
	createBoomgate(63.875, 216, 65.375, 219, world, map, 70.1875, 219, true);
	//add(setFacingRight(entities.guardpostBlock(70, 219)));
	dock(45, 170.5, add);
	dock(52, 170.5, add);
	dock(59, 170.5, add);
	add(entities.buildingDock2(41.1875, 167.75));
	add(entities.buildingDockBoat1(22.4375, 185));
	add(entities.buildingDockBoat1Rust(22.53125, 185));
	add(entities.buildingDockBoat1Under(17.969, 182));
	add(entities.buildingDockBoatWave1(22.53125, 182.709));

	add(entities.cargoTent(46.375, 193));
	add(entities.cargoTentPole(45.6875, 190.459));
	add(entities.cargoTentPole(45.6875, 193.084));

	add(entities.buildingDockCrate(42.09375, 168.542));
	add(entities.buildingDockCrate(57.094, 171.083));
	add(entities.crate1A(49.219, 169.583));
	add(entities.crate1A(49.813, 171.958));
	add(entities.crate1B(48.75, 171.125));
	add(entities.crate3A(48.469, 171.875));
	add(entities.crate2B(49.563, 172.792));
	add(entities.tirePile(40.28125, 169.208));

	add(entities.pizzaSpoiledLying(73.5, 167.417));
	add(entities.trashcontainer1(68.313, 168.75));
	add(entities.trashcontainer1(65.031, 168.583));
	add(entities.trashbottle2(65.03125, 168.875));
	add(entities.trashPizzaBox(72.156, 166.542));
	add(entities.trashbottlebroken2(69.469, 169.875));
	add(entities.sewersTrash3(66.125, 168.542));
	add(entities.trashBychki2(66.594, 168.458));
	add(entities.sewersTrash1A(73.094, 164.667));
	add(entities.sewersTrash3(73.063, 169.125));
	add(entities.sewersTrash2(72.188, 163.792));
	add(entities.trashCan10(71.813, 164.167));
	add(entities.trashCan5(72.531, 171));
	add(entities.trashBychki4(72.156, 166.583));
	add(entities.bloodwall5(72.688, 163.875));
	add(entities.skeleton1(72.5, 163.917));
	add(entities.diyrevolver(72.625, 164.542));
	add(entities.shells7(72.313, 164.958));
	add(entities.tirePile(70.219, 169));
	add(entities.crate1B(73.563, 172.792));
	add(entities.crate1ATall3(73.6875, 172.792));
	add(entities.crate1B(62.75, 168.583));
	add(entities.crate2A(63.031, 169.417));
	add(entities.benchtableTaburetB(73.406, 166.417));
	addScreen(entities.drinkWorldWhiskey(2337, 3944));
	add(entities.tirePile(57.469, 193.375));
	add(entities.tire(57.813, 194.417));
	add(entities.crate1A(51.938, 199.542));
	add(entities.crate1B(56.094, 202.125));
	add(entities.crate1ATall2(55.9375, 202.3));
	add(entities.crate1B(53.094, 199.792));
	add(entities.crate1B(54.188, 199.625));
	add(setOverrideZ(entities.crate3BSide(50.938, 199.583), 9));
	add(entities.crate3BSide(50.938, 199.583));
	add(entities.crate2A(49.938, 199.375));
	add(entities.crate1B(64.344, 200.833));
	add(entities.crate1B(63.344, 203.167));
	add(entities.crate1A(63.25, 201.083));
	add(entities.crate1A(64.531, 203.417));
	add(entities.crate1BTall(64.375, 201.333));
	add(entities.crate1BTall(63.188, 201.458));
	add(entities.crate1ATall2(63.125, 203.208));
	add(entities.crate3BSide(64.719, 204.667));
	add(entities.crate2A(63.781, 204.083));
	add(entities.sewersBed2(59, 203.042));
	add(entities.sewersBed4(59.031, 205.333));
	add(entities.sewersBed5(59.75, 204.25));
	add(entities.sewersBed7(60.406, 199.583));
	add(entities.sewersBed6(59.25, 199.75));
	add(entities.bloodchipper(58.813, 199.792));
	add(entities.bloodfloor3(59.031, 203.25));
	add(entities.bloodfloor2(59.406, 205.542));
	add(entities.medkitGround1(60.938, 202.333));
	add(entities.medkitGround2(60.375, 202));
	add(entities.potionred(60.156, 203));
	add(entities.potiongreen(60.625, 206.25));
	add(entities.potionpurple(60.375, 206.375));
	add(entities.syringegreen(60.688, 203.125));
	add(entities.syringeorange(60.156, 206));
	add(entities.saw(60.813, 205.583));
	add(entities.ducttape(59.438, 205.5));
	add(entities.ivstand2(59.188, 205));
	add(entities.tvSmall(53.125, 186.958));
	add(entities.powergenerator1(53.75, 185.5));
	add(entities.benchMetal2(52.594, 190.042));
	add(entities.ammobox2(53.344, 188));
	addScreen(setOverrideZ(entities.shelterCan1C(1700, 4487), -34));
	add(entities.trashCan1(51.75, 190.125));
	add(entities.trashCan4(51.5, 187.333));
	add(entities.drinkWorldSparkleCola(51.969, 190.2));
	add(entities.bedrollopen(52.281, 190.792));
	add(entities.table3metal(52.938, 186.792));
	addScreen(setOverrideZ(entities.tablefan1(1692, 4487), 22));
	add(entities.crateCover2(51.938, 199.542));
	add(entities.crateCover3(54.188, 199.625));
	add(entities.crateCover4Tall(53.625, 199.875));
	add(entities.crate1ATall2(53.625, 199.875));
	addScreen(setOverrideZ(entities.radio1(1656, 4790), 45));
	add(entities.sewersTrash1B(63.313, 203.542));
	add(entities.sewersTrash3(64.188, 204.75));

	add(entities.gastankSmall(66.906, 168.75));
	add(entities.gastankBig(55.65625, 168.833));
	add(entities.gascanLeftLongAngle(73.375, 173.292));
	add(entities.gascan2Right(73.906, 173.708));
	add(entities.gascanRightAngle(41.0625, 168.375));
	add(entities.gascanDownLong(42.6875, 169.708));
	add(entities.gascan2Down(42.34375, 169.583));
	add(entities.gastank3Big(14.531, 195.042));
	add(entities.gastankSmall(15, 195.625));
	add(entities.gascan2Down(62.688, 204.75));
	add(entities.gascanRightLongAngle(63.188, 204.292));
	add(entities.gastank3Big(50.375, 201.833));
	add(entities.gastank2Small(55.063, 202));
	add(entities.gascanLeftAngle(50.875, 202));
	add(entities.gastank2Small(46.938, 192.5));
	add(entities.gascanLeftLong(46.844, 191.958));
	add(entities.gastank3Small(55.969, 169.542));
	add(entities.gastank2Tall(66.719, 168.125));

	add(entities.crate1A(35.063, 203.5));
	addScreen(setOverrideZ(entities.crateCover1Tall(1128, 4885), -7));
	add(entities.crate1BTall2(35.25, 203.583));
	add(entities.crate2A(36.75, 201.208));
	add(setOverrideZ(entities.crate3ASide(38.719, 202.292), 9));
	add(entities.crate3BSide(38.656, 202.292));
	add(entities.crateCover4(35.063, 203.5));

	add(entities.pierAnchor(19.5, 176.5));
	add(entities.pierAnchor(22.5, 176.5));
	add(entities.pierAnchor(28.5, 176.5));
	add(entities.pierAnchor(19.5, 179.5));
	add(entities.pierAnchor(22.5, 179.5));
	add(entities.pierAnchor(28.5, 179.5));
	add(entities.pierAnchor(13.5, 194.5));
	add(entities.pierAnchor(19.5, 194.5));
	add(entities.pierAnchor(22.5, 194.5));
	add(entities.pierAnchor(28.5, 194.5));
	add(entities.pierAnchor(13.5, 197.5));
	add(entities.pierAnchor(19.5, 197.5));
	add(entities.pierAnchor(22.5, 197.5));
	add(entities.pierAnchor(28.5, 197.5));

	add(entities.buildingDockRailing1(26, 176.5));
	add(entities.buildingDockRailing1(26, 179.5));
	add(entities.buildingDockRailing1(26, 194.5));
	add(entities.buildingDockRailing1(17, 194.5));
	add(entities.buildingDockRailing1(26, 197.5));

	add(entities.docksUnderwall3(30, 179.5));
	add(entities.docksUnderwall3(30, 197.5));
	add(entities.docksUnderwall1(20, 179.5));
	add(entities.docksUnderwall1(14, 197.5));
	add(entities.docksUnderwall3(35, 200.5));
	add(entities.docksUnderwall1(31, 200.5));
	placeInRow(21, 179.5, 9, 1, entities.docksUnderwall2, add);
	placeInRow(15, 197.5, 15, 1, entities.docksUnderwall2, add);
	placeInRow(32, 200.5, 3, 1, entities.docksUnderwall2, add);
	add(entities.buildingDockSign2(30.531, 177));
	add(entities.buildingDockCrate(20.719, 176.625));
	add(entities.buildingDockCrate(21.75, 194.75));
	placeInColumn(39, 161.5, 14, 1, entities.tileWaterStatic, add);
	add(entities.tileWaterStatic(39.5, 161.5));
	add(entities.collider1x1(40, 162.25));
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

	// !train station
	const trainstation = true;
	placeInRowRandom(0, 270.5, 352, 1, [entities.buildingTrainRail1, entities.buildingTrainRail2, entities.buildingTrainRail3, entities.buildingTrainRail4, entities.buildingTrainRail5, entities.buildingTrainRail6], add);
	if (trainstation) {
		//add(entities.buildingCafe(255, 221));
		//add(entities.buildingCafe(265.5, 221));
		//add(entities.buildingCafe(276, 221));
		addScreen(entities.buildingTrainMain(8187, 6565));
		addScreen(entities.buildingTrainFloor(8212, 6493));
		addScreen(entities.buildingTrainRoof(8232, 6566));
		addScreen(entities.buildingTrainWall1(8214, 6531));
		addScreen(entities.buildingTrainWall2(8214, 6479));

		addScreen(entities.buildingTrainCart1(8280, 6566));
		addScreen(entities.buildingTrainCart2(8424, 6566));
		addScreen(entities.buildingTrainCart1(8559, 6566));
		addScreen(entities.buildingTrainCart2(8703, 6566));
		addScreen(entities.buildingTrainCart1(8838, 6566));
		addScreen(entities.buildingTrainCart2(8982, 6566));

		add(entities.triggerLadder(257.66, 269.042)).trigger = (_, client) => teleportTo(client, 257.25, 271.625); //into train top
		add(entities.triggerLadder(258.344, 273.417)).trigger = (_, client) => teleportTo(client, 257.25, 271.625); //into train bottom
		add(entities.triggerLadder(258.344, 270.417)).trigger = (_, client) => teleportTo(client, 258.75, 268); //out train top
		add(entities.triggerLadder(258.344, 272.292)).trigger = (_, client) => teleportTo(client, 258.75, 275); //out train bottom

		add(entities.buildingTrainStationFront(265, 264.75));
		addScreen(entities.buildingTrainStationMain1(8280, 6198));
		addScreen(entities.buildingTrainStationMain2(8482, 6197));
		addScreen(entities.buildingTrainStationMain3(8282, 6198));
		addScreen(entities.buildingTrainStationMain4(8484, 6198));

		add(entities.collider2x4nofly(258.125, 251.75));
		add(entities.collider4x4nofly(260.125, 251.75));
		add(entities.collider2x3nofly(258.125, 255.75));
		add(entities.collider4x3nofly(260.125, 255.75));

		add(entities.collider2x4nofly(266.125, 251.75));
		add(entities.collider4x4nofly(268.125, 251.75));
		add(entities.collider2x3nofly(266.125, 255.75));
		add(entities.collider4x3nofly(268.125, 255.75));


		add(entities.buildingTrainStationAd(271.875, 267.5));
		const trBench1 = -0.75;
		const trBench2 = 0.75;
		const trBenchX1 = -8;
		const trBenchX2 = -4;
		const trBenchX3 = 4;
		const trBenchX4 = 8;

		benchBack(265 + trBenchX1, 262.875 + trBench1, 'any');
		benchFront(265 + trBenchX1, 263.875 + trBench2, 'any');
		benchBack(265 + trBenchX2, 262.875 + trBench1, 'any');
		benchFront(265 + trBenchX2, 263.875 + trBench2, 'any');

		benchBack(265 + trBenchX3, 262.875 + trBench1, 'any');
		benchFront(265 + trBenchX3, 263.875 + trBench2, 'any');
		benchBack(265 + trBenchX4, 262.875 + trBench1, 'any');
		benchFront(265 + trBenchX4, 263.875 + trBench2, 'any');

		const trainstLines = [entities.buildingTrainLine1, entities.buildingTrainLine2, entities.buildingTrainLine3, entities.buildingTrainLine4];
		placeInRowRandom(254, 267.5, 22, 1, trainstLines, add);

		//entrance
		addScreen(entities.fencemetalleft(8120, 5913+24));
		addScreen(entities.fencemetalcenter3(8152, 5913+24));
		addScreen(entities.fencemetalcenter3(8216, 5913+24));
		addScreen(entities.fencemetalcenter2(8280, 5913+24));
		addScreen(entities.fencemetalright(8344, 5913+24));

		addScreen(entities.fencemetalleft(8584, 5913+24));
		addScreen(entities.fencemetalcenter1(8616, 5913+24));
		addScreen(entities.fencemetalcenter2(8680, 5913+24));
		addScreen(entities.fencemetalcenter3(8744, 5913+24));
		addScreen(entities.fencemetalright(8808, 5913+24));

		//bottom
		addScreen(entities.fencemetalleft(8120, 6450));
		addScreen(entities.fencemetalcenter3(8152, 6450));
		addScreen(entities.fencemetalright(8216, 6450));

		addScreen(entities.fencemetalleft(8712, 6450));
		addScreen(entities.fencemetalcenter1(8744, 6450));
		addScreen(entities.fencemetalright(8808, 6450));

		//sides
		placeInColumn(253.75, 250.375, 21, 1, entities.fencemetalwire, add);
		placeInColumn(275.25, 250.375, 21, 1, entities.fencemetalwire, add);
		addScreen(entities.fencemetalwire(8808, 6498));
		addScreen(entities.fencemetalwire(8120, 6498));

		addScreen(entities.hotdogStand1(8722, 6231));
		addScreen(entities.hotdogStand2(8722, 6230));

		cargoVOpen(256.875, 260.25, 'yellow', 'half', 'closed', add);

		addScreen(entities.crate1A(8796, 6166));
		addScreen(entities.crate1B(8775, 6136));
		addScreen(entities.crate1B(8762, 6163));
		addScreen(setOverrideZ(entities.crate1A(8787, 6168), 43));
		addScreen(setOverrideZ(entities.crateCover1(8787, 6168), 43));
		addScreen(entities.crateCover4(8775, 6136));
		addScreen(entities.crate3BSide(8701, 6100));
		addScreen(entities.crate3ASide(8681, 6100));
		addScreen(setOverrideZ(entities.crate3A(8697, 6101), 18));
		addScreen(setOverrideZ(entities.crate2B(8693, 6102), 32));
		addScreen(entities.trashCan10(8709, 6106));
		addScreen(entities.trashBychki1(8773, 6160));
		addScreen(entities.trashbottlebroken2(8409, 6199));
		addScreen(entities.trashbottlebroken3(8800, 6168));
		addScreen(entities.trashbottlebroken1(8327, 6329));
		addScreen(entities.sewersTrash1B(8161, 6386));
		addScreen(entities.trashCan1(8169, 6423));
		addScreen(entities.trashBychki2(8489, 6313));
		addScreen(entities.trashcontainer1(8774, 5957));
		addScreen(entities.trashcontainer1(8690, 5957));
		addScreen(entities.trashPizzaBox(8238, 6203));
		addScreen(setFacingRight(entities.trashbottle2(8155, 5943)));
		addScreen(setFacingRight(entities.sewersTrash3(8169, 5931)));
		addScreen(entities.trashBychki1(8331, 5937));
		addScreen(setFacingRight(entities.trashCan4(8714, 6423)));
		addScreen(entities.ammoCrateBrownText(8222, 6090));
		addScreen(entities.ammoCrateBrownText(8236, 6108));
		addScreen(entities.ammoCrateBrownText(8237, 6075));
		addScreen(setOverrideZ(entities.ammoCrateGreenText(8222, 6091), 16));
		addScreen(setOverrideZ(entities.ammoCrateGreenText(8237, 6077), 34));
		addScreen(setOverrideZ(entities.ammoCrateGreen(8237, 6077), 16));
		addScreen(entities.ammobox3(8195, 6068));
		addScreen(setFacingRight(entities.ammobox2(8250, 6117)));
		addScreen(setOverrideZ(entities.crate2A(8234, 6109), 16));
		addScreen(entities.gascan2LeftAngle(8192, 6086));
		addScreen(setOverrideZ(entities.shelterCan3A(8213, 6093), -29));
		addScreen(entities.gastank2Tall(8253, 6189));
		addScreen(entities.gascanLeftLongAngleTall1(8229, 6215));
		addScreen(entities.gastank3Big(8246, 6222));
		addScreen(entities.gastankSmall(8202, 6101));
		addScreen(setOverrideZ(entities.shelterFlagTall(8187, 6060), 17));
		addScreen(entities.sewersBed7(8186, 6112));
		addScreen(entities.sewersBed6(8217, 6117));
		addScreen(entities.trashCan8(8227, 6227));
		addScreen(entities.trashCan2(8252, 6231));
		addScreen(entities.trashCan1(8235, 6232));

		add(entities.buildingTrainUnderwall1(255, 268.5));
		placeInRow(256, 268.5, 20, 1, entities.buildingTrainUnderwall2, add);
		add(entities.buildingTrainUnderwall3(276, 268.5));
	}

	// !farms
	function addCartBuried(x: number, y: number) {
		lockTiles(map, x, y - 1, 2, 2);
		add(entities.cartBodyBuried(x, y));
	}
	function addGoo(x: number, y: number) {
		lockTiles(map, x, y + 1, 1, 1);
		add(entities.deadGoo(x, y));
	}
	farmhouse(336, 12, true, add);
	farmhouse(337, 83, true, add);
	tower(333, 109, true, add);
	farmhouse(351.25, 210, false, add, true);
	farmbarn(350, 37.5, add, true);
	farmbarn(336, 208.5, add);
	mill(342, 206, false, add);
	mill(352, 174.5, true, add);
	mill(349, 9, false, add);
	mill(346.5, 74, true, add);
	mill(351, 74, true, add);
	house7(334, 122.75, add);
	house3(341, 121.75, 'blue', false, true, true, add);
	add(entities.boards1B(341.59375, 121.75));
	house2(342, 176, add);
	add(entities.mm2window(346.59375, 176));
	add(entities.mm2broke3(347.875, 176));
	add(entities.mm2broke1(345.90625, 176));
	add(entities.triggerLadder(343.78125, 177.2)).trigger = (_, client) => goToMap(world, client, 'mischouseinterior2');
	add(entities.trashcontainer1(347.4375, 177));
	add(entities.mm2homefront(343, 177));
	add(entities.trashcontainer1(347.438, 177));
	add(entities.woodenfence1(348.813, 175.75));
	add(entities.woodenfence1(349.563, 175.75));
	add(entities.woodenfence1(350.313, 175.75));
	add(entities.woodenfence1(351.313, 175.75));
	add(entities.woodenfence2(350.063, 175.75));
	add(entities.woodenfence2(351.563, 175.75));
	add(entities.woodenfence2(349.313, 175.75));
	add(entities.woodenfence1(351.813, 175.75));
	add(entities.woodenfence4(350.563, 175.75));
	add(entities.woodenfence4(349.813, 175.75));
	add(entities.woodenfencebroken1(349.063, 175.75));
	add(entities.woodenfencebroken1(351.063, 175.75));
	add(entities.woodenfencebroken2(350.813, 175.75));
	add(entities.woodenfencegap(348.78125, 175.75));
	add(entities.woodenfencegap(349.03125, 175.75));
	add(entities.woodenfencegap(349.28125, 175.75));
	add(entities.woodenfencegap(349.53125, 175.75));
	add(entities.woodenfencegap(349.78125, 175.75));
	add(entities.woodenfencegap(350.03125, 175.75));
	add(entities.woodenfencegap(350.28125, 175.75));
	add(entities.woodenfencegap(350.53125, 175.75));
	add(entities.woodenfencegap(350.78125, 175.75));
	add(entities.woodenfencegap(351.03125, 175.75));
	add(entities.woodenfencegap(351.28125, 175.75));
	add(entities.woodenfencegap(351.53125, 175.75));
	add(entities.woodenfencegap(351.78125, 175.75));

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
	addWoodenFence(331, 119, 16, true, false, false);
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
	addWoodenFence(331, 74, 1, true, false, false);
	addWoodenFence(332, 73, 1, true, false, false);
	addWoodenFence(333, 72, 1, true, false, false);
	addWoodenFence(331, 225, 1, true, false, false);
	addWoodenFence(332, 226, 1, true, false, false);
	addWoodenFence(333, 227, 1, true, false, false);
	addWoodenFence(334, 228, 1, true, false, false);
	addWoodenFence(334, 71, 1, false, true, true);
	addWoodenFence(333, 72, 1, false, true, true);
	addWoodenFence(332, 73, 1, false, true, true);
	addWoodenFence(332, 225, 1, false, true, true);
	addWoodenFence(333, 226, 1, false, true, true);
	addWoodenFence(334, 227, 1, false, true, true);
	addWoodenFence(335, 228, 1, false, true, true);
	addWoodenFence(331, 54, 1, true, true, false);
	addWoodenFence(332, 55, 1, true, true, false);
	addWoodenFence(333, 56, 1, true, true, false);
	addWoodenFence(332, 54, 1, false, true, false);
	addWoodenFence(333, 55, 1, false, true, false);
	addWoodenFence(334, 56, 1, false, true, true);

	// !bloc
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

	verticalhouse(159.938, 14.375);
	

	const mmWallMids = [entities.mmWallMiddle1, entities.mmWallMiddle2, entities.mmWallMiddle3];
	const mmWallMidsB = [entities.mmWallMiddle1B, entities.mmWallMiddle2B, entities.mmWallMiddle3B];
	add(entities.mmWallLeft(227.5, 36));
	add(entities.mmWallRight(262, 53));
	add(entities.mmShadowRight(262, 53.5));
	add(entities.mmShadowLeft(227.5, 36.5));

	add(entities.mmRoofLeft(234, 53.5));
	add(entities.mmRoofRight(241, 53.5));
	placeInRow(234, 53.5, 7, 1, entities.mmRoofMiddle, add);
	mmWallLeft(234, 53);
	mmWallRight(241, 53);
	placeInRowRandom(234, 53, 7, 1, mmWallMids, add);
	placeInRow(234, 53.5, 7, 1, entities.mmShadow, add);


	add(entities.mmTruba(230, 49));
	add(entities.mmTruba(250, 55.25));
	add(entities.mmTruba(266, 33));
	add(entities.mmTruba(261, 55));
	add(entities.mmWindow3(237.5, 53));
	add(entities.mmWindow2(235, 53));
	add(entities.mmWindow1(228, 47.5));
	add(entities.mmWindow1(229.75, 47.5));
	add(entities.mmWindow2(265, 47.5));
	add(entities.mmWindow1(263.656, 47.5));
	add(entities.mmWindow3(263.875, 36.5));
	add(entities.mmWindowBroken1(264.063, 36.5));
	add(entities.mmWindowBroken2(264.563, 36.5));
	add(entities.mmWindowBroken3(265.063, 36.5));
	add(entities.mmWindowBroken3(263.8125, 47.5));
	add(entities.mmWindowBroken1(238.188, 53));
	add(entities.mmWindowBroken3(238.688, 53));
	add(entities.mmWindowBroken2(229.938, 47.5));
	add(entities.boards2B(235.469, 53));
	add(entities.mmBoards3(227.469, 47.5));
	add(entities.mmBoards3(263.844, 36.5));
	add(entities.mmVines1(240.031, 53));
	add(entities.mmVines1(227.75, 36));
	addScreen(setOverrideZ(entities.mmVines2(8507, 876), 3));
	add(entities.mmVines1(264.75, 36.542));

	add(entities.mmInbox1(261.719, 35.625));
	add(entities.mmInbox1(261.438, 45.542));
	add(entities.mmInbox2(241.469, 48.542));
	add(entities.mmInbox1(231.438, 40.042));

	addScreen(entities.mmWallLeft(7808, 696));
	addScreen(entities.mmShadowLeftMotel(7805, 708));
	mmWallLeft(244, 25.75);
	mmWallRight(261, 25.75);
	addScreen(entities.mmShadowMotel(8175, 702));

	placeInRowRandom(244, 25.75, 17, 1, mmWallMids, add);
	placeInRow(244, 26.25, 17, 1, entities.mmShadow, add);
	placeInRowRandom(244, 29, 11, 1, mmWallMidsB, add);
	placeInRow(244, 29.5, 11, 1, entities.mmShadow, add);

	addScreen(entities.buildingMotelFloorLeft(7789, 524));
	placeInRow(244.375, 25.5, 11, 1, entities.buildingMotelFloorMiddle, add);

	addScreen(entities.buildingMotelBase(8265, 600));
	addScreen(entities.buildingMotelRailStairs1(8328, 707));
	addScreen(entities.buildingMotelRailStairs2(8365, 621));
	addScreen(entities.mmRoofLeft(7808, 630));
	placeInRow(244, 26.25, 17, 1, entities.mmRoofMiddle, add);
	addScreen(entities.mmRoofRight(8352, 630));
	add(entities.colliderMotelBaseNoFly(255.375, 28.5));

	addScreen(entities.buildingMotelRailLeft(7792, 643));
	addScreen(entities.buildingMotelRail4(7792, 624));
	placeInRow(244.125, 26.793, 28, 0.5, entities.buildingMotelRailMiddle, add);
	addScreen(entities.buildingMotelRailRight(8262, 643));

	addScreen(entities.buildingMotelSignName1(7824, 681));
	addScreen(entities.buildingMotelSignName2(8170, 681));
	add(entities.buildingMotelSignBillboard(250.125, 58.5));
	addScreen(entities.lanternOn(8029, 1410));
	add(entities.buildingMotelSignHighway(314.844, 79.708));


	//!don't remove comments as they are already positioned for future potential motel room interiors
	//!top floor
	//add(entities.triggerPlatform(245.5, 25.584)).trigger = (_, client) => goToMap(world, client, 'motel', 'motelRoom1'); boarded door
	//add(entities.triggerPlatform(247.875, 25.584)).trigger = (_, client) => goToMap(world, client, 'motel', 'motelRoom2'); door
	//add(entities.triggerPlatform(252, 25.584)).trigger = (_, client) => goToMap(world, client, 'motelRoom1'); boarded
	add(entities.triggerPlatform(254.375, 25.584)).trigger = (_, client) => goToMap(world, client, 'motelRoom1');
	//add(entities.triggerPlatform(259.5, 25.584)).trigger = (_, client) => goToMap(world, client, 'motel', 'motelRoom5');	boarded
	//!bottom floor
	add(entities.triggerPlatform(245.5, 28.834)).trigger = (_, client) => goToMap(world, client, 'motelRoom2');
	add(entities.triggerPlatform(247.875, 28.834)).trigger = (_, client) => goToMap(world, client, 'motelRoom3');
	//add(entities.triggerPlatform(252, 28.834)).trigger = (_, client) => goToMap(world, client, 'motel', 'motelRoom8'); door
	//add(entities.triggerPlatform(254.375, 28.834)).trigger = (_, client) => goToMap(world, client, 'motel', 'motelRoom9'); boarded

	//addScreen(entities.playgroundSandbox(8113, 977));
	//addScreen(entities.playgroundSeesaw(8109, 901));
	//addScreen(entities.playgroundSlide(7985, 915));
	//addScreen(entities.playgroundWheel(7988, 928));

	addScreen(entities.mmWallDoorwayB(7839, 696));
	addScreen(entities.mmWallDoorwayB(7916, 696));
	addScreen(entities.mmWallDoorwayB(8047, 696));
	addScreen(entities.mmWallDoorway2B(8124, 696));
	addScreen(entities.mmWallDoorwayB(7839, 618));
	addScreen(entities.mmWallDoorwayB(7916, 618));
	addScreen(entities.mmWallDoorwayB(8047, 618));
	addScreen(entities.mmWallDoorwayB(8124, 618));
	addScreen(entities.mmWallDoorwayB(8288, 618));
	addScreen(entities.mmWindow1(7820, 618));
	addScreen(entities.mmWindow1(7820, 696));
	addScreen(entities.mmWindow1(7980, 618));
	addScreen(entities.mmWindow1(8028, 618));
	addScreen(entities.mmWindow1(8188, 618));
	addScreen(entities.mmWindow1(7980, 696));
	addScreen(entities.mmWindow1(8028, 696));
	addScreen(entities.mmWindow3(8237, 618));
	addScreen(entities.mmWindowBroken3(8034, 696));
	addScreen(entities.mmWindowBroken1(7826, 696));
	addScreen(entities.mmWindowBroken3(8275, 618));
	addScreen(entities.mmWindowBroken2(8259, 618));
	addScreen(entities.mmWindowBroken1(8243, 618));
	addScreen(entities.mmWindowBroken1(8194, 618));
	addScreen(entities.mmWindowBroken2(7986, 618));
	addScreen(entities.mmWindow1B(8188, 641));

	addScreen(entities.mmWindow1B(8188, 641));
	//addScreen(setFacingRight(setOverrideZ(entities.boards(7871, 700), 3)));
	//addScreen(setOverrideZ(entities.boards2B(7945, 700), -17));
	addScreen(setFacingRight(setOverrideZ(entities.boards2A(8158, 700), -8)));
	addScreen(setFacingRight(entities.boards1B(8321, 621)));
	addScreen(entities.boards(8079, 621));
	addScreen(setFacingRight(entities.boards2B(7873, 621)));

	addScreen(entities.mmDoor(8079, 697));
	//addScreen(entities.mmDoor(8156, 619));
	addScreen(entities.mmDoor(7948, 619));
	addScreen(entities.mmDoor(7871, 619));

	add(entities.mmRoofLeft(250, 54));
	placeInRow(250, 54, 12, 1, entities.mmRoofMiddle, add);
	add(entities.mmRoofRight(262, 54));

	mmWallLeft(250, 53);

	placeInRowRandom(250, 53, 12, 1, mmWallMids, add);
	placeInRow(250, 53.5, 12, 1, entities.mmShadow, add);

	add(entities.boards2B(260.375, 53));
	add(entities.mmVines1(261.5, 53));
	addScreen(setOverrideZ(entities.mmVines2(8160, 1272), 3));
	add(entities.mmWindow3(251, 53));
	add(entities.mmWindow3(256, 53));
	add(entities.mmWindow2(260, 53));
	add(entities.mmWindowBroken1(256.1875, 53));
	add(entities.mmWindowBroken2(256.6875, 53));
	add(entities.mmWindowBroken2(252.1875, 53));
	add(entities.mmBoards4(251, 53));

	add(entities.mmRoofVerticalDown(227, 36.5));
	add(entities.mmRoofVerticalDown2(229, 36.5));

	placeInRowRandom(227.5, 36, 3, 1, mmWallMids, add);
	placeInRow(227.5, 36.5, 3, 1, entities.mmShadow, add);

	mmWallRight(230.5, 36);
	add(entities.mmRoofVerticalMiddle(227, 32.5));
	add(entities.mmRoofVerticalMiddle(227, 33.5));
	add(entities.mmRoofVerticalMiddle(227, 34.5));
	add(entities.mmRoofVerticalMiddle(227, 35.5));
	add(entities.mmRoofVerticalMiddle(227, 36.5));
	add(entities.mmRoofVerticalUp(227, 32));
	add(entities.mmRoofVerticalUp2(229, 32));


	//add(entities.boards1B(248, 29));
	//add(entities.boards2B(254.875, 29.125));
	//add(entities.boards2B(229.6875, 36));
	//add(entities.mmPillar2(256.06, 29.125));
	//add(entities.mmPillar3(253.44, 29.125));
	//add(entities.mmDoor(255, 29.042));
	//add(entities.mmDoor(248, 29));
	//add(entities.mmBoards4(259.75, 29));
	//add(entities.mmWindow3(259.75, 29));
	//add(entities.mmWindow2(257.25, 29));
	//add(entities.mmBoards4(244.75, 29));
	add(entities.mmWindow2(229.25, 36));
	//add(entities.mmWindow1(249.1875, 29));
	//add(entities.mmWindow3(244.75, 29));
	add(entities.mmWindowBroken1(229.4375, 36));
	//add(entities.mmWindowBroken3(249.375, 29));
	//add(entities.mmWindowBroken1(245.4375, 29));
	//add(entities.mmWindowBroken2(245.9375, 29));
	//add(entities.mmWindowBroken1(259.9375, 29));
	//add(entities.mmWindowBroken3(260.4375, 29));
	//add(entities.mmWindowBroken2(257.4375, 29));

	add(entities.mmInbox1(244, 29.875)); //raven
	add(entities.mmInbox1(231.8125, 35.5));

	partyhouse(234, 29, map, add);
	add(entities.triggerHouseDoor(238, 29.125)).trigger = (_, client) => goToMap(world, client, 'house2');

	add(entities.mmInbox2(239.3125, 30.0417));

	add(createSignWithText(236.46875, 29.167, 'Party House',
		`A party house that is unique to your party`, entities.sign));


	// !park
	add(entities.hotdogStand1(238.1875, 138.125));
	add(entities.hotdogStand2(238.1875, 138.125));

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

	lamppost(249, 86.75, false);
	lamppost(257, 102.75, true);
	lamppost(269, 111.75, false);
	lamppost(269, 130.75, false);
	lamppost(264, 142.75, false);
	lamppost(230, 139.75, true);
	lamppost(215, 119.75, true);
	lamppost(215, 110.75, true);
	lamppost(223, 95.75, true);
	lamppost(243, 91.75, true);

	tower(242.125, 122.25, true, add);
	add(entities.towerladder(241.1875, 122.375));
	add(entities.metalsheetA(242.125, 122.375));
	add(entities.metalsheet1(242.15625, 122.375));
	add(entities.metalsheet1(242.4375, 122.375));
	add(entities.metalsheet1(242.71875, 122.375));
	add(entities.metalsheet1(243, 122.375));
	add(entities.metalsheet1(243.28125, 122.375));
	add(entities.metalsheetB(243.5625, 122.375));
	add(entities.ladderInteractible(241.1875, 121.709)).trigger = (_, client) => teleportTo(client, 241.75, 118);
	add(entities.ladderInteractible(241.1875, 118.459)).trigger = (_, client) => teleportTo(client, 241.75, 122.875);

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
	addParkFence(210, 94, 15, false, true, false);
	addParkFence(210, 122, 14, false, false, true);
	addParkFence(216, 136, 11, false, true, true);
	addParkFence(224, 147, 6, false, true, true);
	addParkFence(262, 148, 5, false, true, true);
	addParkFence(274, 93, 55, false, true, true);
	addParkFence(258, 83, 10, false, true, true);

	add(entities.benchSeatH6(251.9375, 123.75)); //bridge in park

	add(entities.statueluna(261.4375, 125.83333333333333));
	add(entities.statuelunapieces1(259.09375, 125));
	add(entities.statuelunapieces2(260.65625, 128));
	add(entities.statuelunapieces3(262.78125, 127.75));
	add(entities.collider1x1SE(259.40625, 124.0417));
	add(entities.collider1x1SW(262.71875, 124.0417));
	add(entities.collider1x1NE(259.34375, 127.125));
	add(entities.collider1x1NW(262.78125, 127.125));
	add(entities.collider2x2(260.5, 123.875));
	add(entities.collider2x2(259.03125, 125.0417));
	add(entities.collider2x2(262.125, 125.084));
	add(entities.collider2x2(260.5, 126.25));
	add(entities.lanternOnStatue(261.625, 125.83333333333333));

	// !graveyard raiders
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
	add(entities.tombstone1(256.5, 178.708));
	add(entities.tombstone1(262.5, 173.75));
	add(entities.tombstone5(247.5, 173.458));
	add(entities.tombstone5(265.094, 179.083));
	add(entities.tombstone5(268.469, 174.375));
	add(entities.tombstone4(265.531, 174.125));
	add(entities.tombstone4(250.5, 178.75));
	add(entities.tombstone2(247.469, 178.75));
	add(entities.tombstone3(260.25, 179.042));
	add(entities.tombstone3(271.375, 174.25));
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

	add(entities.fridgeHugeOldFront(264.469, 173.375));
	add(entities.powergenerator1(266, 173.542));
	add(entities.gascanRightLongAngle(263.938, 173.75));
	add(entities.ovenRotated1(273.094, 175.875));
	add(entities.kitchenCornerLeft(273.094, 175));
	addScreen(setOverrideZ(entities.pan1(8728, 4201), -18));
	add(entities.gastank2Small(273.281, 177.417));
	add(entities.deadPony2(263.25, 174.375));
	add(entities.deadPony2(245.719, 177.875));
	add(entities.deadPony2(272.031, 178.875));
	addCartBuried(246.219, 175.833);
	add(entities.cartWheel(251.656, 172.5));
	add(entities.movecart(267.688, 175.542));
	add(entities.movecartBlood(267.688, 175.542));
	add(entities.skeleton1Right(247.188, 178.167));
	add(entities.skeleton2(270.281, 172.667));
	add(entities.skull1(270.094, 179.042));
	add(entities.skull1left(265.75, 174.708));
	add(entities.skullBuried2(270.781, 175.083));
	add(entities.skullStick1(255.875, 170.375));
	add(entities.skullBuried1(248.906, 174.625));
	add(entities.skull4(272.53125, 177.8));
	add(entities.table1metalDouble(263.688, 178.875));
	add(entities.benchtableTaburetB(262.031, 178.375));
	add(entities.bloodfloortriangle(260.094, 174.75));
	add(entities.bloodwall3(260.063, 179.167));
	add(entities.bloodwall4(268.063, 174.542));
	add(entities.bloodfloor3(267.844, 177.667));
	add(entities.bloodfloor2(263, 178.917));
	add(entities.bloodfloor1(246.5, 174.584));
	add(entities.skull4(264.125, 179));
	add(entities.skull1left(263.219, 179.25));
	add(entities.bloodwall3(247.25, 173.584));
	add(entities.chipper(247.84375, 187));
	add(entities.bloodchipper(248.25, 187.25));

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

	add(entities.crate3BSide(309.59375, 197.04166666666666));
	addScreen(setOverrideZ(entities.drinkWorldGlassEmpty(9906, 4758), 10));
	addScreen(setOverrideZ(entities.drinkWorldSparkleCola(9915, 4758), 12));
	setFacingRight(entities.graffitiA5(341.65625, 17.291666666666668));
	add(entities.landmineAsh(340.46875, 16.125));
	add(setOverrideZ(entities.medkitGround2(306.78125, 196.625), 32));
	add(setOverrideZ(entities.potionred(307.15625, 196.66666666666666), 19));
	add(entities.radiosetMicOnly(339.4375, 11.25));
	addScreen(setOverrideZ(entities.radiosetNoClicker(9877, 4718), 19));
	addScreen(setOverrideZ(entities.giftLid6(9912, 4758), 15));
	add(entities.giftLowOpenPlain2(309.75, 198.20833333333334));
	addScreen(setOverrideZ(entities.stableLibraryBookOpen2(10973, 188), -8));
	add(entities.stableSchoolSit(308.46875, 196.79166666666666));
	add(entities.stick1empty(254.5, 131.75));
	add(entities.table1metalstableonlyDouble(308.46875, 196.4583333333));3334;
	addScreen(setOverrideZ(entities.terminal1diag1(10972, 221), -15));
	add(entities.terminal1downTall(308.125, 196.875));
	add(entities.trashbin2a(267.3125, 258.7916666666667));
	add(entities.trashbottle2(262.6875, 258.75));
	add(entities.trashbottlebroken4(262.9375, 258.75));
	add(entities.trashBychki1(111.6875, 94.79166666666667));
	add(entities.trashBychki1(262.625, 258.4583333333333));
	add(entities.trashBychki1(267.03125, 258.4166666666667));
	add(entities.trashBychki3(112.09375, 94.79166666666667));
	add(entities.trashBychki3(263.28125, 258.25));
	add(entities.trashBychki3(267.96875, 258.1666666666667));
	add(entities.trashCan1(125.40625, 18.791666666666668));
	add(setOverrideZ(entities.trashCan1(86.28125, 125), 58));
	add(setOverrideZ(entities.trashCan12(86.65625, 124.95833333333333), 56));
	addScreen(setOverrideZ(entities.trashCan2(3920, 449), 28));
	addScreen(setOverrideZ(setFacingRight(entities.trashCan2(4012, 445)), 22));
	addScreen(setOverrideZ(entities.trashCan3(3941, 449), 25));
	add(entities.trashCan3(124.53125, 200.54166666666666));
	add(entities.trashCan3(267.71875, 258.4166666666667));
	add(setOverrideZ(entities.trashCan4(134.84375, 86.08333333333333), 42));
	add(entities.trashCan4(86.21875, 125.20833333333333));
	add(entities.trashCan6(124.8125, 18.708333333333332));
	add(entities.trashCan7(266.78125, 258.7083333333333));
	add(entities.trashCan7(85.75, 125.41666666666667));
	add(entities.trashCan8(119.78125, 18.333333333333332));
	add(entities.trashCan8(155.90625, 51.416666666666664));
	add(setOverrideZ(entities.trashCan8(85.875, 124.95833333333333), 63));
	add(entities.trashCan9(119.78125, 22.083333333333332));
	addScreen(setOverrideZ(setFacingRight(entities.trashCan9(4001, 453)), 29));
	add(entities.trashCan9(126.21875, 194.83333333333334));
	add(entities.trashCan9(267.75, 258.75));
	add(entities.trashCan9(298.8125, 44.791666666666664));
	add(entities.trashCan9(85.21875, 125.41666666666667));
	addScreen(setOverrideZ(entities.trashCan2(8554, 6212), 44));
	add(entities.trashbin2b(262.75, 258.7083333333333));
	add(entities.tumba(306.46875, 196.625));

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
	cliffWallDiagL(127, 24);
	cliffWallDiagL(128, 25);
	cliffWallDiagL(129, 26);
	cliffWallDiagL(130, 30);
	cliffWallDiagL(133, 31);
	cliffWallDiagL(134, 32);
	cliffWallDiagL(143, 32);
	cliffWallDiagL(144, 33);
	cliffWallDiagL(147, 34);
	cliffWallDiagL(149, 35);
	cliffWallDiagL(168, 31);
	cliffWallDiagL(169, 32);
	cliffWallDiagL(178, 28);
	cliffWallDiagL(183, 29);
	cliffWallDiagL(195, 22);
	cliffWallDiagL(196, 26);
	cliffWallDiagL(215, 12);
	cliffWallDiagL(219, 13);
	cliffWallDiagL(94, 36);
	cliffWallDiagL(75, 56);
	cliffWallDiagL(74, 53);
	cliffWallDiagL(66, 46);
	cliffWallDiagL(65, 45);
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
	cliffWallDiagR(96, 36);
	cliffWallDiagR(83, 12);
	cliffWallDiagR(82, 13);
	cliffWallDiagR(81, 26);
	cliffWallDiagR(102, 12);
	cliffWallDiagR(100, 13);
	cliffWallDiagR(99, 14);
	cliffWallDiagR(97, 15);
	cliffWallDiagR(90, 36);
	cliffWallDiagR(89, 47);
	cliffWallDiagR(88, 53);
	cliffWallDiagR(87, 54);
	cliffWallDiagR(86, 55);
	cliffWallDiagR(82, 56);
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
	cliffWallDiagR(161, 32);
	cliffWallDiagR(157, 34);
	cliffWallDiagR(162, 31);
	cliffWallDiagR(174, 32);
	cliffWallDiagR(176, 28);
	cliffWallDiagR(175, 29);
	cliffWallDiagR(186, 29);
	cliffWallDiagR(187, 27);
	cliffWallDiagR(155, 35);
	cliffWallDiagR(158, 33);
	cliffWallDiagR(189, 26);
	cliffWallDiagR(190, 22);
	cliffWallDiagR(201, 26);
	cliffWallDiagR(202, 25);
	cliffWallDiagR(203, 24);
	cliffWallDiagR(204, 23);
	cliffWallDiagR(205, 21);
	cliffWallDiagR(206, 20);
	cliffWallDiagR(207, 13);
	cliffWallDiagR(210, 12);
	cliffWallDiagR(222, 13);
	cliffWallDiagR(223, 12);
	cliffWallDiagR(224, 7);
	cliffWallDiagR(225, 6);
	cliffWallDiagR(231, 5);
	cliffWallDiagR(232, 0);
	cliffWallDiagR(53, 52);
	cliffWallDiagR(50, 56);
	cliffWallDiagR(56, 46);
	cliffWallDiagL(47, 56);
	cliffWallDiagR(40, 56);
	cliffWallDiagR(39, 62);
	cliffWallDiagL(48, 62);
	cliffWallDiagR(62, 45);
	cliffWallDiagR(61, 49);
	cliffWallDiagR(59, 50);
	cliffWallDiagR(58, 56);
	cliffWallDiagR(56, 62);
	cliffWallDiagR(57, 57);
	cliffWallDiagL(31, 62);
	cliffWallDiagR(68, 46);
	cliffWallDiagL(73, 46);
	cliffWallDiagR(138, 32);

	add(entities.cliffFix(60, 50));
	add(entities.cliffFix(63, 28));
	add(entities.cliffFix(177, 28));
	add(entities.cliffFix(188, 27));
	add(entities.cliffFix(138, 21));
	add(entities.cliffFix(101, 13));
	add(entities.cliffFix(98, 15));
	add(entities.cliffFix(95, 37));
	add(entities.cliffFix(85, 8));
	add(entities.cliffFix(76, 29));
	add(entities.cliffFix(24, 58));
	add(entities.cliffFix(23, 48));
	add(entities.cliffFix(148, 35));
	add(entities.cliffFix(156, 35));
	add(entities.cliffFix(67, 47));

	cliffWall(131, 31, 2);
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
	cliffWall(63, 45, 2);
	cliffWall(76, 57, 6);
	cliffWall(83, 56, 3);
	cliffWall(103, 12, 3);
	cliffWall(112, 21, 4);
	cliffWall(118, 19, 8);
	cliffWall(128, 22, 9);
	cliffWall(135, 33, 3);
	cliffWall(145, 4, 3);
	cliffWall(145, 34, 2);
	cliffWall(150, 36, 5);
	cliffWall(159, 33, 2);
	cliffWall(170, 33, 4);
	cliffWall(179, 29, 4);
	cliffWall(184, 30, 2);
	cliffWall(191, 22, 4);
	cliffWall(197, 27, 4);
	cliffWall(208, 13, 2);
	cliffWall(216, 13, 3);
	cliffWall(220, 14, 2);
	cliffWall(226, 6, 5);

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
	cliffSideRight(91, 38, 1);
	cliffSideRight(97, 5, 1);
	//outsidemap
	add(entities.cliffSideRight2(98, 0));
	add(entities.cliffSideRight2(98, 1));
	add(entities.cliffSideRight2(98, 2));
	add(entities.cliffSideRight3(98, 3));
	add(entities.cliffVer2(97, 0));
	cliffSideLeft(24, 52, 1);
	cliffSideLeft(25, 55, 2);
	cliffSideLeft(35, 58, 1);
	cliffSideLeft(46, 58, 1);
	cliffSideLeft(93, 38, 1);

	cliffSideRight(6, 68, 1);
	cliffSideRight(8, 65, 2);
	cliffSideRight(9, 62, 2);
	cliffSideRight(40, 64, 1);
	cliffSideRight(57, 64, 4);
	cliffSideRight(59, 58, 5);
	cliffSideRight(62, 51, 3);
	cliffSideRight(69, 48, 1);
	cliffSideRight(89, 55, 5);
	cliffSideRight(90, 49, 10);
	cliffSideRight(97, 38, 20);
	cliffSideRight(140, 22, 2);
	cliffSideRight(141, 19, 4);
	cliffSideRight(142, 14, 2);
	cliffSideRight(143, 11, 3);
	//outside map
	add(entities.cliffSideRight2(151, 0));
	add(entities.cliffSideRight2(151, 1));
	add(entities.cliffSideRight2(151, 2));
	add(entities.cliffSideRight3(151, 3));
	add(entities.cliffVer2(150, 0));
	cliffSideLeft(30, 64, 2);
	cliffSideLeft(47, 64, 1);
	cliffSideLeft(72, 48, 1);
	cliffSideLeft(73, 55, 6);
	cliffSideLeft(74, 58, 2);
	cliffSideLeft(106, 16, 1);
	cliffSideLeft(108, 20, 2);
	cliffSideLeft(126, 26, 4);
	cliffSideLeft(129, 32, 3);

	cliffSideRight(163, 33, 1);
	cliffSideRight(175, 34, 2);
	cliffSideRight(187, 31, 1);
	cliffSideRight(190, 28, 3);
	cliffSideRight(205, 25, 1);
	cliffSideRight(211, 14, 1);
	cliffSideRight(207, 22, 6);
	cliffSideRight(224, 14, 4);
	cliffSideRight(232, 7, 4);
	//Outside Map
	cliffSideRight(233, 2, 3);
	cliffSideRight(139, 34, 1);
	cliffSideLeft(142, 34, 1);
	cliffSideLeft(167, 33, 1);
	cliffSideLeft(195, 28, 3);
	cliffSideLeft(214, 14, 1);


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
	//benchSide(215.5, 116, 'any', 'left');
	benchFront(227.5, 94.75, 'broken');
	benchSide(243.75, 88.5, 'any', 'left');

	addScreen(entities.bridgeParkBottomLeft(6908, 2687));
	addScreen(entities.bridgeParkBottom(6910, 2848));
	addScreen(entities.bridgeParkBottomRight(6918, 2687));
	addScreen(entities.bridgeParkPerila1(6910, 2696));

	addScreen(entities.bridgeParkBottomLeft(7038, 2687));
	addScreen(entities.bridgeParkBottom(7040, 2848));
	addScreen(entities.bridgeParkBottomRight(7048, 2687));
	addScreen(entities.bridgeParkPerila2(7040, 2696));

	addScreen(entities.bridgeParkPlanks(6920, 2684));

	addScreen(entities.collider2x3(6880, 2688));
	addScreen(entities.collider2x3(6880, 2744));
	addScreen(entities.collider2x3(6880, 2803));

	addScreen(entities.collider2x3(6880 + 135, 2688));
	addScreen(entities.collider2x3(6880 + 135, 2744));
	addScreen(entities.collider2x3(6880 + 135, 2803));

	// !bottom left island camp
	tentTriangle(9.5, 248, 'brown', 'up', add);
	tentTriangle(17, 251, 'green', 'up', add);
	tentLong(18.5, 234.5, add);
	tentSquare(10.75, 232, 'blue', false, add);
	tentSquare(4.5, 235, 'green', true, add);
	addScreen(setOverrideZ(entities.ammoCrateGreen(512, 5653), 14));
	addScreen(entities.ammoCrateBrownText(512, 5653));
	add(entities.ammobox2(11.875, 230.083));
	add(entities.barrel1blue(24.906, 234.458));
	add(entities.barrel1redTall(24.906, 234.458));
	add(entities.barrel1red(25.25, 239.292));
	add(entities.bedrollopen(16.531, 247.667));
	add(entities.bedrollopen(16.563, 249.167));
	add(entities.bedrollopen(9.531, 244.75));
	add(entities.bedroll(10.813, 246.625));
	add(entities.benchtableTable(17.75, 240.708));
	add(entities.benchtableTaburet(19.813, 239.875));
	add(entities.benchtableTaburet(18.438, 238.25));
	add(entities.benchtableTaburetB(15.5, 239.833));
	add(entities.benchtableTaburetB(17.25, 241.042));
	addScreen(entities.drinkWorldBeerBrown(612, 5636));
	add(entities.brick(25.719, 235.917));
	add(entities.barrel2yellow(25.5, 235.542));
	add(entities.barrel2khaki(24.625, 240));
	addScreen(setOverrideZ(entities.plateBlue(580, 5777), 49));
	addScreen(setOverrideZ(entities.plateBlue(556, 5777), 35));
	addScreen(setOverrideZ(entities.plateGray(602, 5777), 41));
	addCampfireHam(11, 236);
	add(entities.cardboardbox(8.656, 247.667));
	add(entities.clothesrack1(9.344, 249));
	add(entities.crate1B(3.688, 233.625));
	add(entities.crate1ATall2(3.906, 233.667));
	add(entities.crate3ASide(4.531, 233.875));
	add(entities.crate1A(23.656, 241.792));
	add(entities.crate1B(23.188, 243.208));
	add(entities.crate1ATall2(23.406, 243.25));
	add(entities.crateCover4Tall2(23.406, 243.25));
	add(entities.crateCover2(23.656, 241.792));
	add(entities.crateCover1(23.188, 243.208));
	addScreen(setOverrideZ(entities.board1(1164, 251), 32));
	addScreen(setOverrideZ(entities.ducttape(532, 5593), 32));
	addScreen(setOverrideZ(entities.flowerpot1(824, 5663), 11));
	add(setFacingRight(entities.fridgeMediumOldFront(5.469, 233.5)));
	add(entities.hedgehog(24.063, 244.583));
	add(setFacingRight(entities.hedgehog(24.125, 231.75)));
	add(entities.hedgehog(24.969, 252.042));
	add(entities.lanternOnTable(4.656, 233.917));
	addScreen(setOverrideZ(entities.drinkWorldLemonadeBottle(606, 5778), 44));
	addScreen(setOverrideZ(entities.drinkWorldDrapis(545, 5777), 33));
	addScreen(setOverrideZ(entities.drinkWorldSugarBombs(564, 5779), 48));
	add(entities.medkitGround2(3.531, 233.667));
	add(entities.medkitGround2(3.406, 234.167));
	add(entities.movecart(11.438, 230.958));
	addScreen(setFacingRight(setOverrideZ(entities.mrebox(327, 5533), 22)));
	add(entities.mrebox(9.813, 230.583));
	add(entities.pooltable(5.531, 238.375));
	add(entities.poolball4Byellow(6.25, 239.083));
	add(entities.poolball3Bblue(4.063, 238.708));
	add(entities.poolball2Bblack(4.906, 239.583));
	add(entities.poolball2Aamber(6.531, 238.667));
	add(entities.poolball1Abrightred(5.281, 238.417));
	add(entities.poolcueheld(6.281, 240.208));
	add(entities.poolcue(7.438, 238.958));
	add(entities.potionred(3.625, 233.917));
	add(entities.potionpurple(3.469, 233.792));
	addScreen(setOverrideZ(entities.radio1(140, 5722), 11));
	add(entities.roadblock1(26.094, 238.458));
	add(entities.safe2(16.438, 233));
	add(entities.sewersBed1(15.813, 233.042));
	add(entities.shelterFlag(18.625, 232.125));
	add(entities.stableLibraryBookPile1(18.188, 248.875)).interact = createCoolDownGive(sample(bookTypesGreenRed));
	add(entities.stableLibraryBookOpen3Tall(15.594, 247.875)).interact = createCoolDownGive(entities.bookHeldBlue.type);
	add(entities.stablePoolTowel1(24.063, 243));
	add(entities.stablePoolTowel2(24.188, 241.958));
	add(entities.toolboxFull(23.469, 235.542));
	add(entities.trashbottle1(3.656, 225.5));
	add(entities.trashbottle2(4.094, 225));
	add(entities.trashbottlebroken2(3.063, 225.208));
	add(entities.wrench(16.875, 233.625));
	addScreen(entities.screwdriverProp(554, 5615));
	add(entities.table1metalstableonlyDouble(19.375, 232.833));
	add(entities.gunsmithRifleFlippedTall(19.313, 232.917));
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
	add(entities.trashbottlebroken5(3.906, 226.792));
	add(entities.trashCan6(3.813, 226));
	add(entities.trashCan2(4.063, 226.333));
	add(entities.trashCan7(5.188, 226.833));
	add(entities.trashbottlebroken4(3.531, 226.333));
	add(entities.trashbottlebroken1(3.125, 227.083));
	add(entities.trashBychki1(3.656, 226.583));
	add(entities.pizzaSpoiledLying(4.656, 226.625));
	add(entities.plateBlueStack(24.65625, 242.875));
	add(entities.plateGray(24.28125, 242.125));

	// !bottom slaver camp
	add(entities.barrel1red(129.531, 277.375));
	add(entities.barrel1red(140.531, 277.625));
	add(entities.barrel2blue(139.688, 276.958));
	add(entities.barrel1yellowTall(129.625, 277.5));
	add(entities.barrel1khakiTall(140.469, 277.708));
	add(entities.barrelburied2yellow(138.219, 275.5));
	add(entities.benchSeatH4(128.531, 282.792));
	add(entities.benchSeatH6(128.594, 283.542));
	add(entities.brick(130.188, 276.667));
	add(entities.cage1top(139.781, 285.208));
	add(entities.cage1top(141.594, 282.875));
	add(entities.cage2new(138, 285.083));
	add(entities.cage2top(138, 285.958));
	add(entities.cageBroken3(142.188, 283.375));
	add(entities.cage1(139.781, 284.583));
	add(entities.cage1(141.594, 282.25));
	add(entities.cageBroken1(142.625, 284.417));
	add(entities.combatKnife(128.813, 284.458));
	add(entities.cruxi1(136.875, 269.167));
	addGoo(140.969, 282.458);
	add(entities.deadPony2(131.406, 269.958));
	add(entities.diyrevolver(128.281, 284.667));
	add(setFacingRight(entities.electroProd(139.531, 278.917)));
	add(entities.flowerpot1(138.281, 275.958));
	add(entities.fridgeMediumOldFront(128.688, 278.333));
	add(entities.hedgehog(130.844, 276.333));
	add(entities.lanternOn(141.594, 284.458));
	add(entities.movecart(152.125, 285.584));
	add(entities.movecartBlood(152.125, 285.584));
	add(entities.radiosetFull(139.344, 277.333));
	add(entities.safe1(127.625, 278.875));
	add(entities.satana1(139.5, 283.75));
	add(entities.shells7(137.719, 282.542));
	add(entities.skeleton1(139.406, 284.792));
	add(entities.skull1(141.844, 282.5));
	add(entities.skull4(140.344, 278.458));
	add(entities.stableLibraryBookOpen3(138.125, 277.375)).interact = createCoolDownGive(entities.bookHeldBlue.type);
	add(entities.stableLabPencil(138.844, 277.625));
	add(entities.table1wide(139.094, 277.333));
	add(entities.benchtableTaburet(139.344, 278.625));
	add(entities.lanternOnTable(138.469, 277.667));

	addScreen(entities.drinkWorldBeerGreen(4425, 6662));
	addScreen(entities.drinkWorldBeerGreen(4500, 6675));
	addScreen(entities.drinkWorldBeerGreen(4086, 6792));
	addScreen(entities.drinkWorldWhiskey(4491, 6672));
	addScreen(setOverrideZ(entities.drinkWorldWhiskey(4142, 6662), 66));
	addScreen(entities.drinkWorldBeerBrown(4484, 6676));
	addScreen(entities.drinkWorldEvergrain(4503, 6686));
	addScreen(entities.drinkWorldEvergrain(4481, 6669));

	add(entities.grave(147.75, 282.583));
	add(entities.grave(148.938, 282.375));
	add(entities.grave(150.125, 282.708));
	add(entities.grave(151.313, 282.708));
	add(entities.skullStick1(135.031, 259.083));
	add(entities.skeleton1Right(130.813, 275.5));
	add(entities.trashbottlebroken2(136, 259.208));
	add(entities.trashbottlebroken1(133.063, 259.375));
	add(entities.trashbottlebroken3(133.906, 259.125));
	add(entities.trashbottlebroken4(131.906, 259.292));
	add(entities.skull1left(130.844, 259.208));
	createLandmine(132.844, 276.208, map, add, remove);
	createLandmine(135.563, 275.833, map, add, remove);
	createLandmine(139.531, 268.5, map, add, remove);
	createLandmine(148.188, 276.583, map, add, remove);
	createLandmine(152.188, 279.125, map, add, remove);
	createLandmine(155.375, 286, map, add, remove);
	createLandmine(122.25, 277.125, map, add, remove);
	createLandmine(115.563, 283.167, map, add, remove);
	createLandmine(120.5, 286.417, map, add, remove);
	createLandmine(157.844, 282.667, map, add, remove);
	createLandmine(143.219, 275.708, map, add, remove);
	createLandmine(117.938, 278.708, map, add, remove);

	// !guns
	add(entities.lanternOnTall(97.96875, 30.59));
	add(entities.lanternOn(103.96875, 22.75));
	add(entities.lanternOn(105.75, 15.75));
	addWoodenFence(97, 31, 9, true, false, false);
	addWoodenFence(110, 31, 4, true, false, true);
	addWoodenFence(114, 24, 7, false, false, false);
	addWire(97, 31.3, 3, true, false, false);
	addWire(110.28125, 31.3, 1, true, false, true);
	add(entities.barberPole(113.34375, 31.375));
	addWire(114.3, 24.5, 2, false, false, false);
	add(entities.gunsmithGunsign(110.5, 31.625));
	benchFront(99.5, 32.4, 'clean');
	benchFront(103.5, 32.4, 'broken');
	house2(97.625, 22, add);
	mill(112.84375, 26.125, false, add);
	add(entities.mm2homefront(98.031, 23));
	add(entities.mm2broke3(103.469, 22));
	add(entities.mm2broke2(103.063, 22));
	add(entities.mm2door(98.78125, 23));
	add(entities.gunsmithGunrack(101.157, 22));
	add(entities.table1wide(102.906, 23.125));
	add(entities.gunsmithRifle(102.875, 23.125));
	add(entities.powergenerator1(97.375, 23.067));
	addScreen(entities.ammoCrateGreenText(3248, 547));
	addScreen(setOverrideZ(entities.ammoCrateBrownText(3442, 466), 28));
	addScreen(setOverrideZ(entities.ammoCrateGreenText(3442, 466), 14));
	addScreen(entities.ammoCrateGreen(3442, 466));
	addScreen(entities.ammoCrateBrown(3432, 489));
	add(entities.table1wide(104.781, 15.25));
	add(entities.gunsmithMess(104.969, 16));
	add(entities.radiosetFull(104.938, 15.292));
	add(entities.stableLibraryBook1(104.063, 15.25)).interact = createCoolDownGive(entities.bookHeldPurple.type);
	add(entities.benchtableTaburetB(105.344, 16.333));
	add(entities.barrel1khaki(97.094, 19.958));
	add(entities.barrel1redTall(97.125, 19.958));
	add(entities.ammobox2(104.438, 23));
	add(entities.ammobox3(104.25, 22.583));
	add(entities.shelterTable(100.969, 16.125));
	add(entities.sewersBed5(100.156, 17.25));
	add(entities.bowl2(100.875, 16.625));
	addScreen(setOverrideZ(entities.teapot1(3238, 388), 8)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	addScreen(entities.drinkWorldMug(3241, 400)).interact = createCoolDownGive(entities.mug1Inv.type);
	add(setOverrideZ(entities.crate3ASide(99.656, 18), 9));
	add(entities.crate3BSide(99.719, 18));
	addScreen(setOverrideZ(entities.radio1(3255, 548), 22));
	add(entities.target2(118.813, 23.583));
	add(entities.target3(121.344, 23.417));
	add(entities.target1(124.063, 23.667));
	add(entities.shells6(122.938, 31.75));
	add(entities.shells7(120.188, 31.792));
	add(entities.shells3(121.063, 33.208));
	add(entities.shells4(119, 32.708));
	antennae(103.25, 16.75, true, true, add);
	add(entities.wagonCoverGreen(112.938, 27.792));
	add(entities.crate1A(97.75, 30.458));
	add(entities.crate1BTall(97.531, 30.5));
	add(entities.crate1A(97.375, 29.375));
	add(entities.crateCover1(97.375, 29.375));
	add(entities.crateCover2Tall(97.531, 30.5));
	add(entities.crateCover4(97.75, 30.458));
	add(entities.crateEnclave(103.5, 17.625));
	add(entities.crate3B(98.781, 30.583));
	add(entities.gastank3Big(97.281, 21.208));
	add(entities.gastankSmall(97, 21.792));
	add(entities.gascanDownLong(97.5, 22.125));

	// !execution
	add(entities.grave(59.531, 55.292));
	add(entities.grave(59.625, 53.292));
	add(entities.shells1(64.75, 55.833));
	add(entities.shells6(62.313, 54.542));
	add(entities.shells7(63.813, 55.625));
	add(entities.shells7(62.688, 54));

	// !copper caps
	add(entities.crate1B(177.125, 13.417));
	add(entities.crate1B(177.719, 14.417));
	add(entities.crate1ATall2(177.469, 14.417));
	tentSquare(174, 14.75, 'brown', true, add);
	add(setOverrideZ(entities.crate3BSide(176.219, 13.458), 9));
	add(entities.crate3ASide(176.219, 13.458));
	add(entities.crate2A(177.531, 15.25));
	add(entities.table1wide(171.313, 12.167));
	add(entities.powergenerator1(174.969, 13.083));
	add(entities.capMedkitDecoration(170.875, 12.209));
	add(entities.plateBlue(171.6875, 12.209));
	add(entities.apple(171.594, 12.458));
	add(entities.pear(171.719, 12.625));
	addScreen(entities.drinkWorldBeerGreen(5500, 293));
	add(entities.tablefan2(171.375, 12.209));
	addScreen(setOverrideZ(entities.mrebox(5540, 328), 22));
	addScreen(entities.mrebox(5540, 328));
	add(entities.dogHouse(167.188, 14.083));
	add(entities.plateGray(167.15625, 14.458));
	add(entities.crateCover2(177.125, 13.417));
	add(entities.crateCover4Tall2(177.469, 14.417));
	add(entities.crateCover3(177.719, 14.417));
	add(entities.crate1A(169.188, 13.25));
	add(entities.ammobox3(170.094, 12.583));
	add(entities.ammobox2(169.938, 13));
	add(entities.toolboxFull(173.469, 14.292));
	add(entities.tumba3(174.0625, 15.625));
	add(entities.graffitiShop(174.0625, 15.625));
	add(entities.lanternTrader(174.313, 15.625));
	add(entities.radroachDead(166.625, 14.708));

	// !center left island (ghouls)
	add(entities.benchSeatH6(23.96875, 123));
	add(entities.benchSeatH2(27.125, 122.875));
	createLandmine(16.28125, 149.25, map, add, remove);
	createLandmine(2.1875, 143.25, map, add, remove);
	add(entities.table1metal(5, 120.71));
	add(entities.terminal1diag2(5.03125, 121.5));
	add(setOverrideZ(entities.crateEnclave(4.0625, 122.417), 9));
	add(entities.crateEnclave(4.0625, 122.417));
	add(setOverrideZ(entities.crateEnclave(11.5, 118.708), 9));
	add(entities.crateEnclave(11.5, 118.708));
	add(entities.crateEnclave(7.938, 117.583));
	add(entities.bedrollopen(8.5, 115.542));
	add(entities.table1metal(11.344, 115.583));
	add(entities.radiosetMic(11.344, 115.625));
	addScreen(entities.drinkWorldWhiskey(352, 2785));
	add(entities.ammobox3(8.031, 118.542));
	add(entities.ammobox2(7.813, 118.833));
	antennae(4.5, 119.5, true, true, add);
	antennae(3.5, 121.5, false, false, add);
	tentLong(10, 118, add);
	add(entities.barrel(6.75, 112.625));
	add(entities.barrel2redleak1(3.438, 119.708));
	add(entities.barrelburied1(12.188, 124.958));
	add(entities.barrelburied1(3.531, 142.375));
	add(entities.barrelburied2(4.75, 142.667));
	add(entities.barrelburied2(9.031, 125.708));
	add(entities.barrelTall(3.469, 119.708));
	add(entities.barrelburied2(7.531, 112.875));

	addRadiationParticles(6.75 - 0.5, 112.625 - 0.46);
	addRadiationParticles(3.438 - 0.5, 119.708 - 0.46);
	addRadiationParticles(12.188 - 0.5, 124.958 - 0.46);
	addRadiationParticles(3.531 - 0.5, 142.375 - 0.46);
	addRadiationParticles(4.75 - 0.5, 142.667 - 0.46);
	addRadiationParticles(9.031 - 0.5, 125.708 - 0.46);
	addRadiationParticles(7.531 - 0.5, 112.875 - 0.46);

	// !raidcamp bottom right
	add(entities.benchSeatH3(341, 253));
	add(entities.benchSeatH4(341, 257));
	add(entities.cage1(345.438, 257.417));
	add(entities.cage1(337.469, 250.958));
	add(entities.cage1(336.438, 251.792));
	add(entities.cage2new(346, 255.917));
	add(entities.cage2new(337.5, 260.083));
	add(entities.cage2new(342.656, 250.167));
	add(entities.cage2newtop(337.5, 261));
	add(entities.cage2newtop(346, 256.833));
	add(entities.cage2newtop(342.656, 251.083));
	add(entities.cage1top(337.469, 251.583));
	add(entities.cage1top(336.438, 252.417));
	add(entities.cage1top(345.438, 258.042));
	addScreen(setOverrideZ(entities.ammoCrateGreen(10990, 6312), 14));
	addScreen(entities.ammoCrateGreen(10990, 6312));
	addScreen(entities.ammoCrateBrown(10975, 6297));
	add(entities.skeleton1(329, 252.75));
	add(entities.skull1left(337.156, 258.042));
	add(entities.skullStick1(343.719, 259.125));
	add(entities.cruxi1(343.875, 252.125));
	addCampfireHam(341, 256);

	// !tiny camp bottom right
	add(entities.clothesrack2(306.781, 285));
	add(entities.shelterSofaFront(306.375, 280));
	addScreen(setOverrideZ(entities.mrebox(9764, 6731), 21));
	add(entities.mrebox(304.969, 280.458));
	add(entities.mrebox(304.563, 281.5));
	add(entities.shelterStellar(306.313, 279.458));
	add(entities.campfire(306.969, 281.375));
	addScreen(setOverrideZ(entities.radiosetRadio(9883, 6719), 19));
	add(entities.roadblock1(309.094, 279.958));

	// !camp on highway
	add(entities.benchtableBenchRuined(305.125, 201.25));
	add(entities.benchtableBenchRuined2(305.125, 204.5));
	add(entities.benchtableTableRuined(305.125, 204));
	antennae(301.5, 208.5, false, false, add);
	addCampfireHam(309, 204.125);
	tentLong(307.75, 198.5, add);

	// !electrostation
	add(entities.fencemetalleft(179, 200.5));
	add(entities.fencemetalleft(179, 216.5));
	add(entities.fencemetalleft(187, 216.5));
	add(entities.fencemetalright(182, 216.5));
	add(entities.fencemetalright(202, 200.5));
	add(entities.fencemetalright(202, 216.5));
	add(entities.fencemetalcenter1(188, 200.5));
	add(entities.fencemetalcenter1(190, 200.5));
	add(entities.fencemetalcenter1(192, 200.5));
	add(entities.fencemetalcenter1(194, 200.5));
	add(entities.fencemetalcenter1(196, 200.5));
	add(entities.fencemetalcenter1(198, 200.5));
	add(entities.fencemetalcenter1(200, 200.5));
	add(entities.fencemetalcenter1(186, 200.5));
	add(entities.fencemetalcenter1(184, 200.5));
	add(entities.fencemetalcenter1(182, 200.5));
	add(entities.fencemetalcenter1(180, 200.5));
	add(entities.fencemetalcenter1(200, 216.5));
	add(entities.fencemetalcenter1(180, 216.5));
	add(entities.fencemetalcenter1(188, 216.5));
	add(entities.fencemetalcenter1(190, 216.5));
	add(entities.fencemetalcenter1(192, 216.5));
	add(entities.fencemetalcenter1(194, 216.5));
	add(entities.fencemetalcenter1(196, 216.5));
	add(entities.fencemetalcenter1(198, 216.5));
	placeInColumn(179, 203.5, 16, 1, entities.fencemetalwire, add);
	placeInColumn(202, 203.5, 16, 1, entities.fencemetalwire, add);
	electrostation(184.25, 204, add);
	add(entities.electrostationLine(192.125, 203));
	add(entities.electrostationLine(198.125, 203));
	add(entities.electrostationLine(192.125, 206));
	add(entities.electrostationLine(192.125, 210));
	add(entities.electrostationLine(198.125, 206));
	add(entities.electrostationLine(198.125, 210));
	add(entities.electrostationLine(198.125, 214));
	add(entities.electrostationWire(192.125, 203));
	add(entities.electrostationWire(198.125, 203));
	add(entities.electrostationWire(192.125, 210));
	add(entities.electrostationWire(198.125, 206));
	add(entities.electrostationBox(193.1875, 214.042));
	add(entities.electrostationStick(190.375, 206));
	add(entities.electrostationStick(192.125, 206));
	add(entities.electrostationStick(193, 206));
	add(entities.electrostationStick(196.375, 210));
	add(entities.electrostationStick(199, 210));
	add(entities.electrostationStick(197.25, 214));
	add(entities.electrostationStick(199.875, 214));
	add(entities.electrostationStick(199, 214));

	// !mountain town
	tentSquare(145.5, 10.5, 'green', true, add);
	tentSquare(160, 5, 'blue', false, add);
	house7(153, 6, add);
	house4(178, 4, add);
	add(entities.boards1B(178.46875, 4));
	add(entities.buildingToilet(164, 2.125));
	tentTriangle(185, 3.625, 'green', 'down', add);
	tentTriangle(191, 5.25, 'brown', 'down', add);
	add(entities.shelterStellar(146.219, 9));
	add(entities.shelterCans2B(146.219, 9));
	add(entities.shelterCans4A(146.219, 9));
	add(entities.cartWheel(146.406, 9.167));
	add(entities.shelterCans3A(146.219, 9));
	add(entities.shelterSofaFront(159.719, 3.083));
	add(entities.tvSmallBackTall2(160.719, 5.708));
	add(entities.powergenerator1(144.844, 9.042));
	add(entities.lanternOnTable(145.063, 9.125));
	add(entities.sewersBed3(144.063, 9.375));
	add(entities.trashBychki2(144.406, 9.792));
	add(entities.trashCan11(144.188, 8.542));
	add(entities.trashCan2(144.094, 8.375));
	add(entities.ammobox2(146.688, 9.5));
	add(entities.movecart(157.406, 6.792));
	add(entities.tumba2(160.094, 5.708));
	add(entities.bucketwater(164.563, 3.292));
	add(entities.fridgeMediumOldFront(173.875, 1.75));
	add(entities.fridgeHugeOldFront(172.688, 2));
	add(entities.powergenerator1(189.25, 1.25));
	add(entities.wagon(181.125, 4.875));
	add(entities.bedrollopen(190.469, 1.792));
	add(entities.bedrollopen(190.344, 3.292));
	add(entities.bedroll(192.219, 3));
	add(entities.bowl2(189.844, 2.417));
	addScreen(setOverrideZ(entities.ammoCrateGreenText(6128, 63), 14));
	addScreen(entities.ammoCrateBrown(6140, 63));
	add(entities.shells1(191.219, 2.667));
	add(entities.crate1A(175.063, 1.667));
	add(entities.crate1BTall(175.656, 2.542));
	add(entities.crate1B(176.156, 2.417));
	add(entities.crate2A(176.156, 3.167));
	add(entities.crate3ASide(164.188, 17.083));
	add(entities.crate3A(164.375, 15.833));
	add(setOverrideZ(entities.crate3ASide(175.281, 2.833), 9));
	add(entities.crate3BSide(175.219, 2.833));
	add(entities.crate3ASide(174.531, 2.958));
	add(entities.crateCover1(176.156, 2.417));
	add(entities.crateCover4Tall(175.656, 2.542));
	add(entities.crateCover2(175.063, 1.667));
	add(entities.crate1B(162.875, 2.125));
	add(setOverrideZ(entities.crateEnclave(162.406, 3.125), 17));
	addScreen(entities.ammoCrateBrown(5203, 75));
	add(entities.trashcontainer1(150.25, 6.625));
	add(entities.trashbin2a(148.781, 7.167)).interact = (_, { pony }) => unholdItem(pony);
	add(entities.trashPizzaBox(150.969, 4.167));
	add(entities.sewersTrash3(149.75, 6.5));
	add(entities.trashBychki3(150.25, 6.75));
	add(entities.trashBychki1(151.75, 5.958));
	add(entities.trashCan1(151.375, 7));
	add(entities.trashCan10(149.688, 7));
	add(entities.trashbottlebroken2(150.969, 7.208));
	add(entities.trashbottlebroken5(148.406, 7.542));
	add(entities.trashbottlebroken3(150.656, 6.833));
	add(entities.sewersTrash1A(156.938, 5.708));
	add(entities.trashbottle1(151.031, 4.75));
	add(entities.trashbottlebroken4(150.719, 4.292));
	add(entities.barrel1blue(151.031, 3.542));
	add(entities.barrel1yellow(151, 2));
	add(entities.barrel1khaki(151.125, 2.792));
	add(entities.barrel1red(151.063, 1.042));
	add(entities.alarmclock(175.656, 3.292));
	addScreen(setOverrideZ(entities.blowtorch(4636, 218), 21));
	addScreen(setOverrideZ(entities.board1(4818, 160), 34));
	add(entities.cardboardbox(193.75, 4.667));
	addScreen(entities.clipboardWorldLying(5895, 27));
	add(entities.clock2(177.313, 4.208));
	add(entities.clothesrack1(153.375, 7));
	add(entities.clothesrack2(195.281, 2.75));
	add(entities.gardenTomatPlant(184.031, 1.125));
	add(entities.gardenPochva5(184.031, 3.25));
	add(entities.gardenPochva6(184.094, 3.25));
	add(entities.mmInbox2(189.688, 5.708));
	add(entities.sewersBed6(185.438, 0.417));
	add(entities.wateringcanBigRight(186.156, 3.25));
	addScreen(setOverrideZ(entities.flowerpot1(6208, 113), 27));
	add(entities.lanternOnWall(163.094, 3.25));

	//add(createSignWithText(101.406, 91.042, 'An event has started!', 'Little Pips Little Party\n(lplp.pony.style)\nGo to event.ashes.town to join!', entities.eventTitleSign));

	// !saloon boats
	benchFront(91, 86.125, 'broken');
	benchFront(94.5, 86.125, 'clean');

	//addCampfireHam(84, 76.5);
	addStoneWall(80.25, 82.75, 1, true);
	addStoneWall(82.25, 78.75, 2, false, false, true);
	addStoneWall(89.75, 80.75, 2, false, false, true);
	addStoneWall(89.75, 84.75, 3, true);
	add(entities.barrel1khaki(79.25, 83.417));
	addScreen(entities.barrelburied1yellow(2160, 2106));
	add(setFacingRight(entities.barrel1red(76.813, 87.458)));
	add(entities.barrel1blueTall(79.344, 83.417));
	add(entities.crate1A(78.438, 88.5));
	add(entities.crate1B(77.938, 89.5));
	add(entities.crate3A(78.188, 90.209));
	addScreen(entities.lanternOn(2712, 2184));
	add(entities.crateCover3(78.438, 88.5));
	add(entities.crateCover4(77.938, 89.5));
	add(entities.crateCover2Tall(78.563, 89.083));
	add(entities.crate1BTall(78.563, 89.083));
	const jjd = 2.59375;
	add(entities.buildingDockPlank1(newX + 8 - jjd, newY + 68));
	add(entities.buildingDockPlank2(76.28125 - jjd, newY + 68));
	add(entities.buildingDockPlank3(76.5625 - jjd, newY + 68));
	add(entities.buildingDockPlank4(76.84375 - jjd, newY + 68));
	add(entities.buildingDockPlank1(77.125 - jjd, newY + 68));
	add(entities.buildingDockPlank3(77.40625 - jjd, newY + 68));
	add(entities.buildingDockPlank2(77.6875 - jjd, newY + 68));
	add(entities.buildingDockPlank4(77.96875 - jjd, newY + 68));
	add(entities.buildingDockPlank3(78.25 - jjd, newY + 68));
	add(entities.buildingDockPlank2(78.53125 - jjd, newY + 68));
	add(entities.buildingDockPlank1(78.8125 - jjd, newY + 68));
	add(entities.buildingDockPlank3(79.09375 - jjd, newY + 68));
	add(entities.buildingDockPlank2(79.375 - jjd, newY + 68));
	add(entities.buildingDockPlank4(79.65625 - jjd, newY + 68));
	add(entities.buildingDockPlank3(79.9375 - jjd, newY + 68));
	add(entities.buildingDockPlank2(80.21875 - jjd, newY + 68));
	add(entities.buildingDockPlank1(80.5 - jjd, newY + 68));
	add(entities.buildingDockPlank2(80.78125 - jjd, newY + 68));
	add(entities.buildingDockPlank4(81.0625 - jjd, newY + 68));
	add(entities.buildingDock(78.4375 - jjd, newY + 68));
	add(entities.buildingDockNaves(78.4375 - jjd, 83.75));
	const buildingDockSign1 = add(entities.buildingDockSign(81.1875 - jjd, newY + 68));
	setEntityName(buildingDockSign1, 'Boat rentals ');
	add(entities.boards1B(77.78125 - jjd, newY + 68));

	// !graveyard settlers
	addStoneWall(136, 132, 5, true, true, true);
	addStoneWall(130, 136, 1, true, true, false);
	addStoneWall(134, 136, 2, true, false, false);
	addStoneWall(140, 136, 3, true, false, true);
	addStoneWall(130, 140, 4, true, true, false);
	addStoneWall(140, 140, 3, true, false, true);
	addStoneWall(130, 144, 8, true, true, true);
	addStoneWall(136, 132, 2, false, false, true);
	addStoneWall(146, 132, 6, false, false, false);
	addStoneWall(130, 136, 4, false, false, false);
	grave(137, 132.25, false, add);
	grave(141, 132.25, false, add);
	grave(143, 132.25, false, add);
	grave(145, 132.25, false, add);
	add(entities.grave(143, 136.25));
	grave(131, 136.25, false, add);
	grave(141, 136.25, false, add);
	grave(145, 136.25, false, add);
	grave(131, 141.375, true, add);
	add(entities.grave(133, 141.375));
	add(entities.grave(135, 141.375));
	grave(137, 141.375, true, add);
	grave(139, 141.375, true, add);
	grave(141, 141.375, true, add);
	add(entities.grave(143, 141.375));
	grave(145, 141.375, true, add);
	benchSide(135.0625, 132.25, 'any', 'right');
	add(entities.graveCrossBullet(141, 132.54166666666666));
	add(entities.rose(145.21875, 136.75));
	addScreen(entities.drinkWorldWhiskey(4632, 3298));
	add(entities.pizzaSpoiledLying(141.1875, 141.75));
	add(entities.shovel(133.03125, 142.625));
	add(entities.lanternOn(140.8125, 137));


	add(convertToKillable(createRadroach([
		point(91.5, 212.083),
		point(90.031, 214.333),
		point(76.844, 210.833),
		point(78.625, 207.542),
		point(78.781, 200.75),
		point(80.844, 193.875),
		point(90.188, 192.875),
		point(92.219, 190.5),
		point(96.25, 188.542),
		point(101.375, 183.875),
		point(108.313, 184.292),
		point(109.219, 190.792),
		point(116.313, 189.083),
		point(117.188, 183.208),
		point(122.375, 183.25),
		point(127.063, 177.167),
		point(131.281, 177.167),
		point(131.781, 182.625),
		point(130.25, 200.958),
		point(126.56, 203.17),
		point(116.25, 203.88),
		point(116.375, 212.458),
		point(115.188, 218.792),
		point(116.156, 225.542),
		point(123.188, 226.958),
		point(130.125, 225.667),
		point(135.594, 222.333),
		point(134.31, 228.42),
		point(130.91, 231.75),
		point(126.781, 231.75),
		point(123.031, 230.417),
		point(105.906, 229.917),
		point(102.594, 226.583),
		point(93.219, 226.375),
		point(92.281, 214.792)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(71.469, 251.625),
		point(77.313, 252.167),
		point(79.594, 254.333),
		point(80.156, 259.5),
		point(82.188, 262.042),
		point(86.063, 264.75),
		point(92.344, 262.625),
		point(103.156, 261.667),
		point(104.063, 258.208),
		point(116.281, 258.625),
		point(118.34, 264.375),
		point(114.781, 268.083),
		point(111.219, 265.625),
		point(108.906, 265.792),
		point(107.625, 266.792),
		point(102.438, 266.542),
		point(101.688, 259.833),
		point(97.219, 259.583),
		point(95.063, 253.042),
		point(85.188, 253.167),
		point(84.5, 250.167),
		point(80.781, 250.125),
		point(79.656, 247.458),
		point(72.625, 247.042)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(201.25, 245.125),
		point(201.156, 231.375),
		point(199, 227.542),
		point(195.844, 224.208),
		point(187.344, 223.5),
		point(186.188, 218.458),
		point(186.156, 213.25),
		point(190.125, 211.292),
		point(201, 211),
		point(200.906, 207.708),
		point(200.781, 204.625),
		point(194.969, 204.708),
		point(194.969, 207),
		point(188.469, 206.583),
		point(184.438, 211.542),
		point(183.719, 220.833),
		point(180.438, 224.042),
		point(168.656, 224),
		point(163.656, 227.917),
		point(144.813, 228.333),
		point(145.969, 244.542),
		point(153.75, 246.208),
		point(156.125, 249.583),
		point(165.125, 250.417),
		point(167, 261.542),
		point(175.844, 261.417),
		point(179.344, 263.333),
		point(189.5, 263.125),
		point(192.063, 261.333),
		point(200.5, 260.417),
		point(201.938, 252.792),
		point(204.719, 249.292)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(312.813, 247.167),
		point(314.281, 246.042),
		point(313.688, 230.958),
		point(314.875, 228.5),
		point(314.969, 223.917),
		point(310.375, 222.25),
		point(308.031, 218.708),
		point(299.469, 217.958),
		point(284.438, 217.667),
		point(277.656, 221.083),
		point(267, 221.917),
		point(264.219, 228.792),
		point(264.31, 233.67),
		point(276.16, 233.83),
		point(277.47, 242.13),
		point(278.16, 243.67),
		point(278.38, 249.67),
		point(287.844, 249.75),
		point(288.406, 251.875),
		point(286.156, 256.042),
		point(304.375, 256.125),
		point(306.906, 254.583),
		point(309.719, 251.708),
		point(312.844, 252),
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(345.375, 35.083),
		point(342.969, 35.542),
		point(339.344, 36.167),
		point(338.094, 30.583),
		point(344.969, 30.375),
		point(345.875, 28.5),
		point(334.813, 28.417),
		point(332.344, 30),
		point(325.688, 30.125),
		point(324.969, 26.583),
		point(313.844, 26.542),
		point(313.5, 29.458),
		point(323.34, 33.5),
		point(324.75, 28.792),
		point(328.219, 31.333),
		point(336.688, 31.25),
		point(338.813, 38.375),
		point(333.531, 40.083),
		point(333.344, 43.5),
		point(335.125, 47.375),
		point(345.188, 47.875),
		point(349.063, 43.542),
		point(343.844, 40.208),
		point(339.063, 44.833),
		point(340.344, 52.375),
		point(350.25, 48.75),
		point(345.031, 44.125)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(328.438, 63.500),
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(258.531, 33.958),
		point(248, 34.042),
		point(241.5, 37.208),
		point(237.688, 37.417),
		point(222.656, 37.625),
		point(217.531, 42.25),
		point(209.41, 43.13),
		point(207.063, 48.5),
		point(208.34, 51.417),
		point(206, 55.167),
		point(205.219, 66.375),
		point(205.375, 79.75),
		point(211.281, 85.167),
		point(218.156, 86.792),
		point(220.719, 86.208),
		point(222.688, 80.5),
		point(224.781, 80.542),
		point(225.656, 74.292),
		point(229.563, 77.125),
		point(235.625, 76.958),
		point(237.094, 71.25),
		point(241.531, 68.083),
		point(247.031, 64.292),
		point(244.344, 53.667),
		point(244.281, 46.167),
		point(239.719, 44.125),
		point(251.219, 42.833),
		point(258.781, 45.958),
		point(255.91, 38.875)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(13.594, 121.833),
		point(18.469, 122.75),
		point(19.031, 128.542),
		point(20.438, 132.125),
		point(19.938, 136.417),
		point(15.594, 134.542),
		point(13.281, 135.792),
		point(12, 145.542),
		point(8.688, 144.625),
		point(8.219, 139.792),
		point(9.063, 135.25),
		point(6.563, 131.292),
		point(4.719, 130.875),
		point(4.594, 126.625),
		point(8.719, 124.583)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(11.063, 120.625),
		point(6.781, 123.583),
		point(7.688, 126.25),
		point(11.5, 126.333),
		point(11.531, 133.708),
		point(13.094, 136.75),
		point(12.719, 148.25),
		point(17.594, 147.083),
		point(18.656, 143.042),
		point(20.313, 141.792),
		point(20.563, 130.292),
		point(15.5, 129.417),
		point(17.625, 128.458),
		point(14.156, 127.833),
		point(13.5, 123.208)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(44.406, 106.292),
		point(42.313, 112.958),
		point(49.219, 120.042),
		point(68.844, 119.917),
		point(71.563, 120.167),
		point(79.375, 118.667),
		point(85.406, 119.708),
		point(84.375, 120.458),
		point(86.75, 119.583),
		point(81.906, 120.167),
		point(80.813, 124.625),
		point(77.094, 123.792),
		point(76.13, 116.708),
		point(72.219, 111.167),
		point(66.625, 110.833),
		point(67.531, 107.292),
		point(60.094, 107.292),
		point(49.969, 106.792),
		point(51.188, 103.292),
		point(46.344, 103.125)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(131, 125.29),
		point(142.41, 125.42),
		point(141.22, 128.5),
		point(133.75, 128.5),
		point(133, 136.63),
		point(136.81, 137.92),
		point(139.88, 137.42),
		point(138.94, 136.83),
		point(139.13, 133.96),
		point(141.09, 134.38),
		point(139.09, 134.58),
		point(138.66, 138.21),
		point(133.09, 137.46),
		point(133.41, 132.75),
		point(126.97, 133.29),
		point(127.63, 145.17),
		point(135.03, 146.29),
		point(139.06, 147.63),
		point(149.41, 147.58),
		point(151.59, 149.29),
		point(164.34, 148.21),
		point(166.16, 141.04),
		point(168.63, 141.17),
		point(169.06, 151.04),
		point(174.59, 152),
		point(172.72, 150.17),
		point(168.88, 146.38),
		point(167.91, 138.17),
		point(165, 137.5),
		point(154.84, 137.08),
		point(148.81, 140.21),
		point(150.59, 136.29),
		point(159.72, 134.04),
		point(156.59, 134.38),
		point(152.25, 132.21),
		point(156.09, 130.92),
		point(155.13, 125.63),
		point(153.84, 117.71),
		point(152.09, 115.54),
		point(145.78, 115.42),
		point(143.09, 123.58),
		point(136.66, 123.04),
		point(126.75, 126.42),
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(215.281, 163.833),
		point(208.563, 163.583),
		point(205.781, 171.083),
		point(209.531, 180.833),
		point(217.625, 179.708),
		point(218.281, 184.708),
		point(214.5, 190.667),
		point(223.469, 190.833),
		point(223.125, 184.75),
		point(227.844, 184.458),
		point(230.625, 181.042),
		point(230.875, 175.083),
		point(233.125, 173.583),
		point(232.844, 160.708),
		point(226.031, 159.958),
		point(224.719, 155.792),
		point(228.813, 155.708),
		point(228, 160.833),
		point(220.344, 160.75),
		point(218.844, 158.25),
		point(220.031, 158.875),
		point(215.469, 159.083)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(144.094, 69.875),
		point(137.75, 69.667),
		point(139.313, 63.875),
		point(169.094, 64.25),
		point(168.719, 71.583),
		point(166.781, 72.083),
		point(167.688, 78.458),
		point(169.25, 84.583),
		point(173.344, 84.583),
		point(171.66, 85.63),
		point(166.75, 83.79),
		point(164.16, 85.46),
		point(163.844, 87.458),
		point(158.75, 87.667),
		point(160.875, 85.958),
		point(153.156, 85.708),
		point(152.031, 79.208),
		point(148.719, 76.333),
		point(151.031, 75.5),
		point(151.063, 72.792),
		point(147.094, 73.208),
		point(144.5, 75.625),
		point(145.25, 81.5),
		point(143.91, 80.42),
		point(143.97, 77.83),
		point(145.563, 76.333),
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(50.969, 44.292),
		point(54.094, 37.875),
		point(54.469, 35.833),
		point(54.906, 30.25),
		point(57.25, 25.25),
		point(65.875, 24.292),
		point(66.875, 22.25),
		point(75.406, 20.833),
		point(76.75, 22.375),
		point(75.563, 22.833),
		point(65.25, 22.5),
		point(62.469, 24.417),
		point(60.406, 23.75),
		point(59.469, 22),
		point(60.219, 16.417),
		point(62.25, 13.333),
		point(58.969, 11.458),
		point(53.094, 12.542),
		point(50.531, 13.625),
		point(53.781, 17.958),
		point(59.906, 19.292),
		point(59.844, 23.083),
		point(56.844, 24.208),
		point(56.656, 29.417),
		point(54.375, 31.5),
		point(53.281, 41.167),
		point(50.063, 45.875),
		point(48.844, 49.833),
		point(47.156, 51.75),
		point(45.313, 51.625),
		point(46.125, 52.708),
		point(49.469, 52.542),
		point(45.469, 51.542),
		point(36.719, 50.667),
		point(35.688, 48.167),
		point(36.406, 46.167),
		point(34.125, 45.875),
		point(35.125, 51.25),
		point(47.75, 51.75)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(97.5, 79.792),
		point(94.25, 79.208),
		point(92.313, 68.417),
		point(87.188, 67.542),
		point(88.875, 62.208),
		point(90.688, 56.083),
		point(94.313, 52.958),
		point(97.531, 50),
		point(97.688, 45.458),
		point(98.375, 53.542),
		point(99.781, 55.292),
		point(103.625, 59.625),
		point(106.281, 62.625),
		point(105.469, 67.292),
		point(111.281, 67.5),
		point(110.406, 63.958),
		point(110.938, 58.792),
		point(115.25, 58.542),
		point(119.469, 56.167),
		point(123.28, 56.79),
		point(126.81, 59.29),
		point(126.53, 63.54),
		point(124.31, 63.67),
		point(124.25, 71.708),
		point(125.16, 73.75),
		point(126.56, 76.21),
		point(123.88, 77.25),
		point(113.5, 77),
		point(103.469, 77.542),
		point(98.531, 76.583),
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(138.094, 5.625),
		point(132.844, 5.917),
		point(132.406, 3.708),
		point(130.094, 3.708),
		point(129, 5.542),
		point(128.656, 7.083),
		point(127, 7.583),
		point(126.594, 10.042),
		point(123.781, 10.417),
		point(123.188, 12.75),
		point(121.469, 13.083),
		point(119.719, 11.333),
		point(113.125, 11.667),
		point(115.063, 17.708),
		point(119.313, 17.667),
		point(121.219, 13.583),
		point(128.5, 14.292),
		point(130.031, 12.542),
		point(131.25, 10.083),
		point(132.5, 10.167),
		point(135.031, 10.458),
		point(135.531, 12.125),
		point(136.844, 10.833),
		point(137.531, 8.708),
		point(138.344, 6.542),
		point(139.719, 3.667),
		point(138.188, 6),
		point(137.125, 5.958)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	add(convertToKillable(createRadroach([
		point(230.594, 12.875),
		point(228.313, 11.792),
		point(227.031, 9.708),
		point(224.219, 9.667),
		point(223.281, 12.75),
		point(220.031, 14.333),
		point(219.719, 17.375),
		point(217.188, 22.125),
		point(216.5, 29.667),
		point(220.688, 34.167),
		point(222.531, 34.167),
		point(223.813, 29.708),
		point(227.281, 23.708),
		point(230.438, 21.75),
		point(237.875, 21.75),
		point(246, 22.333),
		point(251.156, 22.167),
		point(252.938, 19.958),
		point(257.375, 19.833),
		point(259, 22.417),
		point(262.094, 22.25),
		point(263.844, 14.625),
		point(265.813, 19.625),
		point(268.25, 19.875),
		point(269.531, 22.167),
		point(273.75, 22.542),
		point(273.688, 16.875),
		point(273.844, 10.833),
		point(267.938, 10.542),
		point(267, 12.375),
		point(256.25, 12.25),
		point(255, 10.792),
		point(253.719, 11.25),
		point(252.469, 13),
		point(240.063, 13.042),
		point(237.75, 14.667),
		point(236.531, 17.375),
		point(237.063, 18.542),
		point(231.406, 18.375)
	]), map, world, 40, entities.radroachDeath, undefined, AudioSprite.EntitiesRadroachHit));

	// !trees
	if (treesOn) {
		add(entities.tree7(21.844, 15, 0));
		add(entities.tree7(8.031, 1.958, 0));
		add(entities.tree7(21.219, 2.958, 0));
		add(entities.tree7(15.031, 11.042, 0));
		add(entities.tree7(8.281, 27.625, 0));
		add(entities.tree7(25.813, 33.5, 0));
		add(entities.tree7(44.906, 26, 0));
		add(entities.tree5(13.5, 21.125, 1));
		add(entities.tree5(15.094, 2.5, 0));
		add(entities.tree7(53.844, 4.625, 0));
		add(entities.tree7(52.719, 19.333, 0));
		add(entities.tree7(38.688, 31.208, 0));
		add(entities.tree3(45.563, 27.375));
		add(entities.tree3(28.406, 23.75));
		add(entities.tree3(13.625, 1.375));
		add(entities.tree3(7.313, 4.167));
		add(entities.tree2(38.344, 5.333));
		add(entities.tree2(8, 5.042));
		add(entities.tree2(14.469, 12.25));
		add(entities.tree2(18.906, 27.458));
		add(entities.tree2(27.656, 24.042));
		add(entities.tree2(45.031, 49.25));
		add(entities.tree2(63.469, 22.833));
		add(entities.tree2(74.5, 7.083));
		add(entities.tree2(133.75, 3.875));
		add(entities.tree2(233.344, 17));
		add(entities.tree2(254.906, 12.792));
		add(entities.tree2(281.063, 32.625));
		add(entities.tree2(345.188, 5.125));
		add(entities.tree2(335.375, 99.542));
		add(entities.tree2(340.031, 122.667));
		add(entities.tree2(340.844, 161.292));
		add(entities.tree2(333.906, 179.625));
		add(entities.tree2(343.813, 200.958));
		add(entities.tree2(339.125, 249));
		add(entities.tree2(302.938, 280.333));
		add(entities.tree2(252.219, 258.083));
		add(entities.tree2(225.563, 265.667));
		add(entities.tree2(178.156, 261.583));
		add(entities.tree2(154.719, 266.625));
		add(entities.tree2(120.281, 253.333));
		add(entities.tree2(87.688, 262));
		add(entities.tree2(48.375, 259.583));
		add(entities.tree2(11.688, 260.208));
		add(entities.tree2(44.188, 216.375));
		addTree(144, 132.625, 1, true);
		addTree(141.438, 276.125, 3, true);
		addTree(152.813, 283.583, 0);
		addTree(129.656, 256.417, 3);
		addTree(105.75, 278.5, 0);
		addTree(78.25, 264.875, 0);
		addTree(58.813, 267.208, 3);
		addTree(69.969, 247.542, 0);
		addTree(81.281, 204.542, 3);
		addTree(88.063, 158.667, 0);
		addTree(100.406, 119.083, 3);
		addTree(125.688, 119.458, 0);
		addTree(146.875, 101.333, 3);
		addTree(134.063, 102.625, 0);
		addTree(138.875, 11.042, 0, true);
		addTree(230.594, 25.292, 3);
		addTree(264.25, 21.583, 0);
		addTree(285.125, 11.417, 3);
		addTree(299.125, 44.292, 0);
		addTree(329.625, 16, 3);
		addTree(311.25, 58.917, 0);
		addTree(328.313, 85.25, 3);
		addTree(313.844, 102.375, 0);
		addTree(329.531, 134.042, 3);
		addTree(309.781, 145.792, 0);
		addTree(302.594, 150.667, 3);
		addTree(312.25, 181.667, 0);
		addTree(302.156, 199.958, 3);
		addTree(312.5, 228.708, 0);
		addTree(302.25, 246.458, 3);
		addTree(313.344, 276.583, 0);
		addTree(332.094, 284.458, 3);
		addTree(349.188, 247.167, 0);
		addTree(330.344, 243.667, 3);
		addTree(338.156, 230.417, 0);
		addTree(329.125, 159.958, 3);
		addTree(314.5, 185.625, 0);
		addTree(329.656, 212.792, 3);
		addTree(334.813, 266.125, 0);
		addTree(299.969, 259.375, 3);
		addTree(281.969, 245.667, 0);
		addTree(248.219, 256.875, 3, true);
		addTree(285.219, 286, 0);
		addTree(255, 280, 3);
		addTree(233.563, 281.625, 0);
		addTree(208.406, 276.292, 3);
		addTree(185.344, 286.5, 0);
		addTree(162.656, 277.167, 3);
		addTree(165.594, 279.583, 0);
		addTree(169.594, 265.125, 3);
		addTree(188.281, 248.792, 0);
		addTree(225.625, 244.583, 3);
		addTree(222.625, 247.667, 0);
		addTree(272, 228.75, 3);
		addTree(255.625, 225.583, 0);
		addTree(234.719, 231.125, 3);
		addTree(212.625, 224.917, 0);
		addTree(183.063, 228.875, 0);
		addTree(160.906, 227.792, 3);
		addTree(126.188, 221.542, 3);
		addTree(129.5, 219.708, 0);
		addTree(150.625, 183.708, 3);
		addTree(181.25, 158.458, 0);
		addTree(221.031, 131.917, 3);
		addTree(241.719, 148.792, 0);
		addTree(225.75, 151.208, 3, true);
		addTree(257.281, 146.75, 0);
		addTree(268.313, 139.083, 3);
		addTree(272.531, 144.5, 0);
		addTree(269.375, 121.792, 3);
		addTree(262.75, 102.167, 0);
		addTree(268.531, 93.958, 3);
		addTree(250.219, 84.167, 0);
		addTree(233.094, 90.458, 3);
		addTree(211.656, 108.292, 0);
		addTree(217, 102.333, 3);
		addTree(221.719, 68.375, 0);
		addTree(238.969, 73.958, 3);
		addTree(194.344, 71.458, 0);
		addTree(178.094, 68.667, 3);
		addTree(187.406, 80.75, 0);
		addTree(120.906, 74.583, 3, true);
		addTree(80.750, 79.625, 0);
		addTree(88.188, 74.083, 3);
		addTree(76.063, 55.583, 0);
		addTree(59.5, 29.75, 3);
		addTree(81.406, 11.417, 0);
		addTree(94.75, 2.667, 3);
		addTree(49.188, 22.667, 0);
		addTree(48.594, 55.625, 3);
		addTree(20.688, 50.792, 0);
		addTree(10.281, 60.875, 3);
		addTree(0.313, 70.958, 0);
		addTree(25.156, 78.292, 3);
		addTree(4, 2.208, 0);
		addTree(0.875, 19, 3);
		addTree(2.656, 51.417, 0);
		addTree(34.75, 42.375, 3, true);
		addTree(39.813, 80.708, 0);
		addTree(63.469, 87.375, 3);
		addTree(51.844, 99.5, 0);
		addTree(39.375, 117.792, 3);
		addTree(50.344, 135.542, 0);
		addTree(48.344, 160.667, 3);
		addTree(70.344, 145.083, 0);
		addTree(94.156, 133.875, 3);
		addTree(125.813, 168.875, 3);
		addTree(79.75, 226.5, 0);
		addTree(52.938, 221.417, 3);
		addTree(44.344, 240.667, 0);
		addTree(19.031, 228.667, 3);
		addTree(1.125, 225.083, 0);
		addTree(1.906, 236.167, 3);
		addTree(3.906, 254.167, 0);
		addTree(25.125, 267.625, 3);
		addTree(27.031, 261.125, 0);
		addTree(7.688, 277.333, 3);
		addTree(25.844, 282.708, 0);
		addTree(1.75, 284.917, 3);
		addTree(119.844, 186.708, 0);
		addTree(214.719, 137.417, 3);
		addTree(251.406, 170.208, 0);
		addTree(275.094, 187, 3);
		addTree(285.719, 208.625, 0);
		addTree(228.25, 206.625, 3);
		addTree(190.75, 177, 0);
		addTree(178.781, 198.875, 3);
		addTree(163.375, 49.5, 0);
		addTree(118.688, 43.292, 3);
		addTree(112.375, 54.125, 0);
		addTree(213.75, 45.292, 3);
		addTree(247.938, 3.792, 3, true);
		//add(entities.tree5(244.313, 30.625, 1));
		add(entities.tree5(268.40625, 35.5, 0));
		add(entities.tree5(284.313, 29.333, 1));
		add(entities.tree5(286.25, 2.875, 1));
		add(entities.tree5(299.094, 1.167, 0));
		add(entities.tree5(328.188, 4.542, 1));
		add(entities.tree5(332.25, 13.125, 0));
		add(entities.tree5(330.25, 37.708, 1));
		add(entities.tree5(328.469, 49.542, 0));
		add(entities.tree5(350.75, 58.208, 0));
		add(entities.tree5(336.625, 59.417, 1));
		add(entities.tree5(349.188, 68.042, 0));
		add(entities.tree5(330.281, 82.167, 0));
		add(entities.tree5(328.594, 70, 0));
		add(entities.tree5(330.031, 103.042, 0));
		add(entities.tree5(328.156, 123.708, 0));
		add(entities.tree5(327.906, 156.875, 0));
		add(entities.tree5(330.406, 174.25, 1));
		add(entities.tree5(328.094, 196.667, 0));
		add(entities.tree5(336.625, 231.833, 0));
		add(entities.tree5(345.156, 251.625, 0));
		add(entities.tree5(351.375, 243.25, 0));
		add(entities.tree5(333.156, 242.958, 1));
		add(entities.tree5(346.531, 245.792, 0));
		add(entities.tree5(328.781, 267.917, 0));
		add(entities.tree5(330.156, 253.792, 0));
		add(entities.tree5(328.313, 247.542, 1));
		add(entities.tree5(313.031, 244.958, 1));
		add(entities.tree5(299.625, 248.208, 0));
		add(entities.tree5(300.875, 267.375, 1));
		add(entities.tree5(308.031, 278.833, 0));
		add(entities.tree5(299.25, 280.542, 0));
		add(entities.tree5(300.781, 286.958, 1));
		add(entities.tree5(282.813, 276.417, 0));
		add(entities.tree5(242.813, 277.333, 0));
		add(entities.tree5(204.656, 278.125, 1));
		add(entities.tree5(189.688, 266.667, 0));
		add(entities.tree5(167.656, 267.167, 1));
		add(entities.tree5(150.563, 282, 0));
		add(entities.tree5(143.156, 278, 0));
		add(entities.tree5(145.563, 283.542, 1));
		add(entities.tree5(159.5, 276.625, 1));
		add(entities.tree5(138.219, 267.833, 0));
		add(entities.tree5(128.281, 276.042, 1));
		add(entities.tree5(120.813, 277.5, 0));
		add(entities.tree5(109.406, 276.333, 1));
		add(entities.tree5(112.531, 285.542, 0));
		add(entities.tree5(96.156, 277.375, 0));
		add(entities.tree5(85.844, 279.542, 1));
		add(entities.tree5(76.188, 285.458, 1));
		add(entities.tree5(63.656, 276.25, 0));
		add(entities.tree5(61.688, 278.292, 1));
		add(entities.tree5(44.125, 286.875, 0));
		add(entities.tree5(45.406, 265.292, 0));
		add(entities.tree5(53.344, 260.958, 1));
		add(entities.tree5(57.781, 244.958, 0));
		add(entities.tree5(54.438, 224.125, 1));
		add(entities.tree5(41.844, 214.333, 0));
		add(entities.tree5(43.438, 201.875, 0));
		add(entities.tree5(22.031, 230.292, 0));
		add(entities.tree5(25.906, 255.292, 1));
		add(entities.tree5(21.375, 266.125, 0));
		add(entities.tree5(1.25, 264.292, 0));
		add(entities.tree5(5.094, 262.042, 1));
		add(entities.tree5(17.875, 257.292, 0));
		add(entities.tree5(24.813, 276.875, 0));
		add(entities.tree5(1.125, 276.792, 1));
		add(entities.tree5(18.813, 278.375, 0));
		add(entities.tree5(4.313, 283.75, 0));
		add(entities.tree5(26.969, 286.583, 0));
		add(entities.tree5(9.688, 287.292, 1));
		add(entities.tree5(23.313, 246.917, 1));
		add(entities.tree5(6.625, 245.542, 0));
		add(entities.tree5(0.469, 228.292, 0));
		add(entities.tree5(15.594, 231.208, 0));
		add(entities.tree5(0.938, 250.625, 0));
		add(entities.tree5(21.063, 120, 1));
		add(entities.tree5(13.25, 114, 1));
		add(entities.tree5(0.5, 121.625, 0));
		add(entities.tree5(6.844, 111.917, 0));
		add(entities.tree5(15.656, 126.333, 0));
		add(entities.tree5(23.094, 133.083, 1));
		add(entities.tree5(20.969, 145.542, 0));
		add(entities.tree5(12.125, 153, 0));
		add(entities.tree5(7.094, 145.542, 0));
		add(entities.tree5(16.281, 137.667, 1));
		add(entities.tree5(2.875, 133.458, 0));
		add(entities.tree5(0.281, 142.375, 0));
		add(entities.tree5(37.313, 119.292, 0));
		add(entities.tree5(33.906, 104, 1));
		add(entities.tree5(61.625, 100.667, 0));
		add(entities.tree5(76.969, 105.083, 0));
		add(entities.tree5(95.406, 110.083, 1));
		add(entities.tree5(102.063, 122.042, 1));
		add(entities.tree5(124.219, 120.75, 0));
		add(entities.tree5(148.688, 131.833, 0));
		add(entities.tree5(166.438, 150.375, 1));
		add(entities.tree5(179.656, 160.583, 1));
		add(entities.tree5(184.406, 178.5, 0));
		add(entities.tree5(154.281, 187.708, 1));
		add(entities.tree5(175, 201.667, 0));
		add(entities.tree5(181.531, 217.75, 0));
		add(entities.tree5(211.406, 226.625, 1));
		add(entities.tree5(197.438, 231.583, 0));
		add(entities.tree5(188.688, 225.917, 0));
		add(entities.tree5(159.594, 232.125, 1));
		add(entities.tree5(132.375, 226.5, 0));
		add(entities.tree5(112.75, 209.125, 0));
		add(entities.tree5(87.438, 187.417, 1));
		add(entities.tree5(104.25, 173.583, 1));
		add(entities.tree5(87.313, 147.458, 0));
		add(entities.tree5(72.813, 134.625, 0));
		add(entities.tree5(57.625, 118.458, 1));
		add(entities.tree5(69.688, 113, 0));
		add(entities.tree5(89.031, 122.917, 1));
		add(entities.tree5(120.656, 131.667, 0));
		add(entities.tree5(137.188, 114, 0));
		add(entities.tree5(149.5, 104.125, 1));
		add(entities.tree5(132.594, 93.375, 0));
		add(entities.tree5(122.625, 86.792, 0));
		add(entities.tree5(72.125, 83.792, 1));
		add(entities.tree8(69.125, 86.82, 0));
		add(entities.tree5(45.875, 73.875, 0));
		add(entities.tree5(55, 61.625, 1));
		add(entities.tree5(38.281, 49.5, 0));
		add(entities.tree5(32.469, 41.958, 1));
		add(entities.tree5(6.5, 52.542, 0));
		add(entities.tree5(6.688, 67.875, 0));
		add(entities.tree5(1.219, 73.083, 0));
		add(entities.tree5(3.625, 76.083, 1));
		add(entities.tree5(20.438, 77.958, 0));
		add(entities.tree5(29.031, 63.167, 0));
		add(entities.tree5(18.4, 58.958, 1));
		add(entities.tree5(36.469, 66.958, 0));
		add(entities.tree5(25.781, 49.792, 1));
		add(entities.tree5(13.594, 44.667, 0));
		add(entities.tree5(4.281, 23.125, 0));
		add(entities.tree5(5.156, 6.417, 0));
		add(entities.tree5(1.688, 34.5, 0));
		add(entities.tree5(57.563, 43.625, 1));
		add(entities.tree5(68.188, 23.75, 1));
		add(entities.tree5(85.25, 7.25, 1));
		add(entities.tree5(92.688, 8.125, 0));
		add(entities.tree5(82.438, 17.75, 0));
		add(entities.tree5(78.969, 26.958, 1));
		add(entities.tree5(67.5, 45.792, 0));
		add(entities.tree5(84.875, 54.792, 1));
		add(entities.tree5(103.656, 44.375, 1));
		add(entities.tree5(98.156, 14.25, 0));
		add(entities.tree5(110.188, 6.583, 1));
		add(entities.tree5(115.469, 19.708, 0));
		add(entities.tree5(141.438, 8.667, 1));
		add(entities.tree5(170.844, 3.333, 1));
		add(entities.tree5(166.594, 2.5, 0));
		add(entities.tree5(179.469, 39.833, 0));
		add(entities.tree5(188.5, 54.417, 0));
		add(entities.tree5(208.625, 58.042, 1));
		add(entities.tree5(224.313, 67.917, 0));
		add(entities.tree5(241.656, 94.5, 0));
		add(entities.tree5(240.125, 83.875, 0));
		add(entities.tree5(250.656, 88.458, 0));
		add(entities.tree5(270.219, 95.708, 1));
		add(entities.tree5(263.938, 123.417, 1));
		add(entities.tree5(245.969, 126.75, 0));
		add(entities.tree5(236.469, 135.542, 0));
		add(entities.tree5(249.969, 151.5, 0));
		add(entities.tree5(259.719, 145.375, 1));
		add(entities.tree5(269.719, 146.167, 0));
		add(entities.tree5(273.375, 133, 0));
		add(entities.tree5(271.563, 113.417, 1));
		add(entities.tree5(273.031, 103.833, 0));
		add(entities.tree5(254.594, 97.625, 0));
		add(entities.tree5(246.969, 101.083, 0));
		add(entities.tree5(225.094, 105.167, 0));
		add(entities.tree5(230.313, 93.792, 1));
		add(entities.tree5(219.875, 98.708, 1));
		add(entities.tree5(211.313, 95.25, 0));
		add(entities.tree5(215.844, 107.708, 1));
		add(entities.tree5(216.75, 128.5, 0));
		add(entities.tree5(217, 145.375, 0));
		add(entities.tree5(225.219, 134.083, 1));
		add(entities.tree5(228.813, 150.583, 0));
		add(entities.tree5(238.031, 148.333, 0));
		add(entities.tree5(253, 135.292, 0));
		add(entities.tree5(261.094, 148.125, 1));
		add(entities.tree5(244.094, 117.75, 0));
		add(entities.tree5(237.125, 100.167, 0));
		add(entities.tree5(242.719, 71.208, 1));
		add(entities.tree5(226.563, 79.458, 0));
		add(entities.tree5(156.844, 81.833, 0));
		add(entities.tree5(150.313, 69.833, 0));
		add(entities.tree5(138.188, 56.833, 1));
		add(entities.tree5(124.344, 50.958, 1));
		add(entities.tree5(168.75, 45.5, 0));
		add(entities.tree5(202.594, 45.458, 1));
		add(entities.tree5(215.219, 19.167, 0));
		add(entities.tree5(252.781, 9.875, 0));
		add(entities.tree5(249.313, 14.625, 0));
		add(entities.tree5(269.188, 3.958, 1));
		add(entities.tree5(278.656, 13.875, 0));
		add(entities.tree5(284.469, 57.208, 0));
		add(entities.tree5(268.25, 57.958, 1));
		add(entities.tree5(253.531, 54, 0));
		add(entities.tree5(234.406, 55.625, 1));
		add(entities.tree5(209.281, 68.708, 0));
		add(entities.tree5(312.625, 7.083, 0));
		add(entities.tree5(300.969, 10.417, 0));
		add(entities.tree5(308.156, 14.375, 1));
		add(entities.tree5(310.281, 16.917, 1));
		add(entities.tree5(314.125, 25.458, 0));
		add(entities.tree5(300.719, 29.708, 0));
		add(entities.tree5(314.219, 42.625, 0));
		add(entities.tree5(314, 57.625, 0));
		//add(entities.tree5(303.156, 53.083, 1));
		add(entities.pine3(303.25, 60.208, 0));
		add(entities.tree3(301.781, 54.083));
		add(entities.tree2(299.563, 50.5));
		add(entities.tree5(299.344, 55.708, 0));
		add(entities.tree5(309.938, 68.5, 0));
		add(entities.tree5(314.875, 73.583, 0));
		add(entities.tree5(299.156, 79.083, 0));
		add(entities.tree5(302.875, 72.875, 0));
		add(entities.tree5(311.094, 83.208, 1));
		add(entities.tree5(303.344, 93.167, 0));
		add(entities.tree5(314.906, 106.417, 0));
		add(entities.tree5(303.188, 112.625, 1));
		add(entities.tree5(314.656, 128.125, 0));
		add(entities.tree5(299.188, 134.458, 0));
		add(entities.tree5(308.281, 147.583, 0));
		add(entities.tree5(299.25, 162.167, 1));
		add(entities.tree5(315, 164.333, 1));
		add(entities.tree5(305.469, 175.25, 0));
		add(entities.tree5(299.313, 182.708, 0));
		add(entities.tree5(314.031, 202.375, 1));
		add(entities.tree5(299.406, 206.125, 0));
		add(entities.tree5(310.781, 231.708, 0));
		add(entities.tree5(299.25, 227.75, 1));
		add(entities.tree5(314.969, 218.5, 0));
		add(entities.tree5(328.344, 228.083, 1));
		add(entities.tree5(351.063, 230.208, 0));
		add(entities.tree5(310, 255.792, 0));
		add(entities.tree5(314.938, 264.458, 0));
		add(entities.tree5(314.906, 283.042, 1));
		add(entities.tree5(329.813, 280.292, 0));
		add(entities.tree5(346.406, 278.125, 0));
		add(entities.tree5(350.688, 267.917, 1));
		add(entities.tree5(348.688, 259.958, 1));
		add(entities.tree5(280.594, 259.333, 0));
		add(entities.tree5(286.219, 252.625, 0));
		add(entities.tree5(277, 231, 0));
		add(entities.tree5(240.594, 255.333, 0));
		add(entities.tree5(230.813, 264.375, 1));
		add(entities.tree5(220.719, 251.292, 0));
		add(entities.tree5(206.75, 244.625, 0));
		add(entities.tree5(211.875, 257.458, 0));
		add(entities.tree5(178.031, 245.583, 1));
		add(entities.tree5(159.031, 252.417, 0));
		add(entities.tree5(141.969, 246.583, 0));
		add(entities.tree5(133.188, 254.125, 1));
		add(entities.tree5(125.688, 266.167, 0));
		add(entities.tree5(109.875, 262.708, 0));
		add(entities.tree5(93.188, 244.417, 0));
		add(entities.tree5(73.625, 244.375, 1));
		add(entities.tree5(80.375, 267.167, 1));
		add(entities.tree5(74.375, 227.708, 0));
		add(entities.tree5(87.344, 217.583, 0));
		add(entities.tree5(100.969, 229.333, 1));
		add(entities.tree5(128.781, 178.583, 0));
		add(entities.tree5(144.469, 164.375, 0));
		add(entities.tree5(203.5, 197.458, 0));
		add(entities.tree5(195.156, 190.292, 0));
		add(entities.tree5(188.844, 199.042, 0));
		add(entities.tree5(201.906, 218.292, 0));
		add(entities.tree5(229.531, 208.208, 1));
		add(entities.tree5(247.25, 213.042, 1));
		add(entities.tree5(256.875, 227.417, 1));
		add(entities.tree5(282.719, 205.25, 0));
		add(entities.tree5(255.75, 155.208, 1));
		add(entities.tree5(246.656, 169.458, 0));
		add(entities.tree5(249.75, 184.417, 0));
		add(entities.tree5(269.813, 183.042, 0));
		add(entities.tree5(256.75, 189.958, 0));
		add(entities.tree5(285.656, 163.667, 1));
		add(entities.tree5(280.938, 143.458, 0));
		add(entities.tree5(286, 126.542, 0));
		add(entities.tree5(285.844, 91.458, 1));
		add(entities.tree5(259.188, 91.083, 0));
		add(entities.tree5(281.156, 68.208, 0));
		add(entities.tree5(265.469, 69.917, 1));
		add(entities.tree5(176.875, 54.125, 0));
		add(entities.tree5(166.906, 59.75, 0));
		add(entities.tree5(131.875, 68.25, 0));
		add(entities.tree5(122.656, 69.208, 0));
		add(entities.tree5(114.031, 92.167, 0));
		add(entities.tree5(112.063, 101, 0));
		add(entities.tree5(106.906, 104.333, 0));
		add(entities.tree5(128.094, 104.875, 1));
		add(entities.tree5(94.969, 92.333, 1));
		add(entities.tree5(64.25, 71.25, 0));
		add(entities.tree5(70.313, 61.917, 1));
		add(entities.tree5(76.094, 41, 0));
		add(entities.tree5(90.25, 21, 0));
		add(entities.tree5(78.5, 2.667, 1));
		add(entities.tree5(71.969, 10.542, 0));
		add(entities.tree5(51.844, 36.125, 1));
		add(entities.tree5(35.969, 53.667, 0));
		add(entities.tree5(4.5, 43.625, 0));
		add(entities.tree5(3.344, 59.583, 0));
		add(entities.tree5(34.344, 85.417, 1));
		add(entities.tree5(47.281, 75.292, 1));
		add(entities.tree5(48.188, 111.542, 0));
		add(entities.tree5(114.656, 129.167, 1));
		add(entities.tree5(106.969, 149.792, 0));
		add(entities.tree5(193.5, 60, 0));
		add(entities.tree5(207.563, 27.042, 1));
		add(entities.tree5(134.5, 2.833, 0));
		add(entities.tree5(119.219, 2.542, 1));
		add(entities.tree5(58.469, 76.208, 0));
		add(entities.tree5(85.25, 89.375, 0));
		add(entities.tree5(80.531, 129.667, 0));
		add(entities.tree5(80.813, 154.625, 0));
		add(entities.tree5(80.406, 177.792, 1));
		add(entities.tree5(88.844, 186.125, 0));
		add(entities.tree5(99.625, 197.75, 0));
		add(entities.tree5(114.406, 210.958, 0));
		add(entities.tree5(79.719, 209.708, 1));
		add(entities.tree5(62.531, 219.542, 0));
		add(entities.tree5(44.438, 252.5, 0));
		add(entities.tree5(60.281, 268.708, 1));
		add(entities.tree5(50.813, 278.708, 1));
		add(entities.tree4(173.938, 58.292, 0));
		add(entities.tree4(159, 66.708, 0));
		add(entities.tree4(130.688, 67.333, 0));
		add(entities.tree4(108.844, 93.833, 0));
		add(entities.tree4(110.906, 99.75, 0));
		add(entities.tree4(117.938, 103.833, 0));
		add(entities.tree4(117.906, 119.625, 0));
		add(entities.tree4(103.219, 123.625, 0));
		add(entities.tree4(94.781, 112.5, 0));
		add(entities.tree4(73.719, 103.958, 0));
		add(entities.tree4(77.969, 107.125, 0));
		add(entities.tree4(84.094, 105.792, 0));
		add(entities.tree4(50.906, 101.333, 0));
		add(entities.tree4(35.313, 105.333, 0));
		add(entities.tree4(29.969, 112.042, 0));
		add(entities.tree4(43.906, 122.75, 0));
		add(entities.tree4(15.125, 115.708, 0));
		add(entities.tree4(4.75, 113.083, 0));
		add(entities.tree4(0.406, 110.667, 0));
		add(entities.tree4(17.063, 124.25, 0));
		add(entities.tree4(13.25, 118.708, 0));
		add(entities.tree4(2.96875, 125.333, 0));
		add(entities.tree4(1.188, 134.833, 0));
		add(entities.tree4(24.906, 143.75, 0));
		add(entities.tree4(16.281, 153.917, 0));
		add(entities.tree4(2.5, 148.5, 0));
		add(entities.tree4(9.938, 137.458, 0));
		add(entities.tree4(13.125, 130.292, 0));
		add(entities.tree4(39, 152.417, 0));
		add(entities.tree4(57.781, 155.833, 0));
		add(entities.tree4(63.875, 139.917, 0));
		add(entities.tree4(54.938, 127.917, 0));
		add(entities.tree4(48.125, 137.542, 0));
		add(entities.tree4(32.906, 129.583, 0));
		add(entities.tree4(67.688, 124.167, 0));
		add(entities.tree4(81.469, 130.833, 0));
		add(entities.tree4(80.781, 142.75, 0));
		add(entities.tree4(92.969, 139.958, 0));
		add(entities.tree4(110.969, 135.583, 0));
		add(entities.tree4(129.406, 141.75, 0));
		add(entities.tree4(144.063, 152.958, 0));
		add(entities.tree4(155.781, 146.25, 0));
		add(entities.tree4(169.531, 155.042, 0));
		add(entities.tree4(175.875, 170.625, 0));
		add(entities.tree4(180.969, 182.792, 0));
		add(entities.tree4(191.938, 194.917, 0));
		add(entities.tree4(202.875, 177.583, 0));
		add(entities.tree4(206.625, 181.458, 0));
		add(entities.tree4(227.813, 177.5, 0));
		add(entities.tree4(244.875, 182.75, 0));
		add(entities.tree4(265, 185.792, 0));
		add(entities.tree4(258.688, 182.667, 0));
		add(entities.tree4(286.156, 183.208, 0));
		add(entities.tree4(284.344, 166.417, 0));
		add(entities.tree4(273.594, 148.625, 0));
		add(entities.tree4(267.219, 142.167, 0));
		add(entities.tree4(256, 148.958, 0));
		add(entities.tree4(249.094, 148.958, 0));
		add(entities.tree4(243.25, 141.792, 0));
		add(entities.tree4(250.781, 139.833, 0));
		add(entities.tree4(234.563, 146.667, 0));
		add(entities.tree4(239.438, 151.75, 0));
		add(entities.tree4(227.188, 135.833, 0));
		add(entities.tree4(217.844, 130, 0));
		add(entities.tree4(212.563, 124.333, 0));
		add(entities.tree4(210.844, 129.542, 0));
		add(entities.tree4(212.5, 134.542, 0));
		add(entities.tree4(212.938, 110.208, 0));
		add(entities.tree4(216.031, 94.333, 0));
		add(entities.tree4(210.844, 99.167, 0));
		add(entities.tree4(220.375, 89.792, 0));
		add(entities.tree4(238.313, 89.625, 0));
		add(entities.tree4(232.938, 93.708, 0));
		add(entities.tree4(228.531, 89.458, 0));
		add(entities.tree4(230.938, 101.5, 0));
		add(entities.tree4(224.031, 108.625, 0));
		add(entities.tree4(245.094, 101.708, 0));
		add(entities.tree4(243.156, 85.042, 0));
		add(entities.tree4(252.344, 93.458, 0));
		add(entities.tree4(256.813, 83.708, 0));
		add(entities.tree4(265.438, 95, 0));
		add(entities.tree4(273.094, 93.667, 0));
		add(entities.tree4(265.938, 104.458, 0));
		add(entities.tree4(272.813, 114.75, 0));
		add(entities.tree4(269, 123.625, 0));
		add(entities.tree4(269.719, 131.917, 0));
		add(entities.tree4(254.156, 128.792, 0));
		add(entities.tree4(245.469, 120.167, 0));
		add(entities.tree4(239.813, 123.833, 0));
		add(entities.tree4(242.813, 128.125, 0));
		add(entities.tree4(264.375, 147, 0));
		add(entities.tree4(260.438, 152.042, 0));
		add(entities.tree4(250.125, 108.792, 0));
		add(entities.tree4(250.156, 67.708, 0));
		add(entities.tree4(254.25, 58.25, 0));
		addScreen(entities.tree2(7958, 1424));
		addScreen(entities.tree3(8095, 1437));
		add(entities.tree4(263.063, 37.667, 0));
		add(entities.tree3(257, 31.5));
		add(entities.tree4(231.938, 26.958, 0));
		add(entities.tree4(239.281, 1.458, 0));
		add(entities.tree4(236.75, 12.125, 0));
		add(entities.tree4(196.75, 0.417, 0));
		add(entities.tree4(169.563, 4.25, 0));
		add(entities.tree4(142.25, 12.958, 0));
		add(entities.tree4(148.281, 1.833, 0));
		add(entities.tree4(143.25, 1.333, 0));
		add(entities.tree4(127.563, 20.792, 0));
		add(entities.tree4(107.594, 13.708, 0));
		add(entities.tree4(106.5, 2.5, 0));
		add(entities.tree4(100.125, 4.292, 0));
		add(entities.tree4(92.063, 1.792, 0));
		add(entities.tree4(86.156, 5.875, 0));
		add(entities.tree4(69.5, 1.75, 0));
		add(entities.tree4(80.219, 1.5, 0));
		add(entities.tree4(73.469, 11.708, 0));
		add(entities.tree4(80.688, 13.167, 0));
		add(entities.tree4(80.219, 25.417, 0));
		add(entities.tree4(62.781, 21.833, 0));
		add(entities.tree4(48.125, 27.458, 0));
		add(entities.tree4(55.688, 44.75, 0));
		add(entities.tree4(49.813, 40.958, 0));
		add(entities.tree4(51.813, 51.917, 0));
		add(entities.tree4(39.125, 55.5, 0));
		add(entities.tree4(26.375, 52.458, 0));
		add(entities.tree4(18.813, 44.875, 0));
		add(entities.tree4(11.125, 48, 0));
		add(entities.tree4(9.719, 52.625, 0));
		add(entities.tree4(7.375, 59.708, 0));
		add(entities.tree4(4.313, 65.542, 0));
		add(entities.tree4(20.063, 55.208, 0));
		add(entities.tree4(7.094, 68.917, 0));
		add(entities.tree4(6.938, 75.292, 0));
		add(entities.tree4(8.313, 77.708, 0));
		add(entities.tree4(15.875, 75.458, 0));
		add(entities.tree4(31.031, 80.708, 0));
		add(entities.tree4(40.906, 87.417, 0));
		add(entities.tree4(45.938, 98.792, 0));
		add(entities.tree4(110.313, 160.958, 0));
		add(entities.tree4(102.969, 175.167, 0));
		add(entities.tree4(90.781, 188.583, 0));
		add(entities.tree4(97.438, 199, 0));
		add(entities.tree4(80.813, 213.417, 0));
		add(entities.tree4(78.031, 231.5, 0));
		add(entities.tree4(74.656, 217.417, 0));
		add(entities.tree4(58.188, 227.333, 0));
		add(entities.tree4(42.344, 231.458, 0));
		add(entities.tree4(53.5, 236.625, 0));
		add(entities.tree4(45.781, 249.375, 0));
		add(entities.tree4(60.813, 243.625, 0));
		add(entities.tree4(44.344, 267.583, 0));
		add(entities.tree4(46.938, 276.5, 0));
		add(entities.tree4(27.406, 263.208, 0));
		add(entities.tree4(20, 267.167, 0));
		add(entities.tree4(6.219, 263.5, 0));
		add(entities.tree4(6.25, 279.208, 0));
		add(entities.tree4(20.25, 276.458, 0));
		add(entities.tree4(21.875, 286.292, 0));
		add(entities.tree4(13.406, 275.875, 0));
		add(entities.tree4(5.031, 285.042, 0));
		add(entities.tree4(2.344, 275.708, 0));
		add(entities.tree4(5.531, 255.333, 0));
		add(entities.tree4(19, 245.875, 0));
		add(entities.tree4(5.75, 224.833, 0));
		add(entities.tree4(8.063, 228.417, 0));
		add(entities.tree4(11.969, 225.75, 0));
		add(entities.tree4(2.281, 231.208, 0));
		add(entities.tree4(1.969, 248.583, 0));
		add(entities.tree4(0.813, 237.792, 0));
		add(entities.tree4(15.125, 251.708, 0));
		add(entities.tree4(1.656, 268.708, 0));
		add(entities.tree4(11.406, 265.833, 0));
		add(entities.tree4(18.813, 258.208, 0));
		add(entities.tree4(22.813, 231.667, 0));
		add(entities.tree4(22.125, 241.292, 0));
		add(entities.tree4(40.969, 215.208, 0));
		add(entities.tree4(36.25, 201.833, 0));
		add(entities.tree4(41.188, 204.792, 0));
		add(entities.tree4(46.688, 216.125, 0));
		add(entities.tree4(56.625, 257.458, 0));
		add(entities.tree4(57.844, 281.5, 0));
		add(entities.tree4(52.781, 285.042, 0));
		add(entities.tree4(67.656, 276.167, 0));
		add(entities.tree4(78.313, 278.417, 0));
		add(entities.tree4(90.438, 286.125, 0));
		add(entities.tree4(97.125, 278.167, 0));
		add(entities.tree4(108, 280.25, 0));
		add(entities.tree4(121.75, 280.125, 0));
		add(entities.tree4(130, 286.458, 0));
		add(entities.tree4(119.375, 286.542, 0));
		add(entities.tree4(146.563, 282.125, 0));
		add(entities.tree4(157.688, 275.833, 0));
		add(entities.tree4(167.75, 283.167, 0));
		add(entities.tree4(158.063, 286.417, 0));
		add(entities.tree4(145.75, 276.042, 0));
		add(entities.tree4(140.531, 286.333, 0));
		add(entities.tree4(164.5, 268.5, 0));
		add(entities.tree4(178.406, 275.875, 0));
		add(entities.tree4(201.156, 275.833, 0));
		add(entities.tree4(215.906, 280.167, 0));
		add(entities.tree4(211.906, 286.5, 0));
		add(entities.tree4(226.844, 276, 0));
		add(entities.tree4(235.219, 283.208, 0));
		add(entities.tree4(244.281, 276.125, 0));
		add(entities.tree4(251.281, 283.917, 0));
		add(entities.tree4(265.5, 277.667, 0));
		add(entities.tree4(272.906, 283.167, 0));
		add(entities.tree4(285.969, 276.75, 0));
		add(entities.tree4(283.21875, 267.583, 0));
		add(entities.tree4(285.031, 254.625, 0));
		add(entities.tree4(298.844, 281.708, 0));
		add(entities.tree4(309.75, 278.875, 0));
		add(entities.tree4(313.969, 285.25, 0));
		add(entities.tree4(304.719, 285.875, 0));
		add(entities.tree4(301.344, 276.208, 0));
		add(entities.tree4(303.969, 268.25, 0));
		add(entities.tree4(313.125, 267.125, 0));
		add(entities.tree4(301.906, 261.625, 0));
		add(entities.tree4(299.063, 267.917, 0));
		add(entities.tree4(328.156, 275.958, 0));
		add(entities.tree4(350.531, 276.292, 0));
		add(entities.tree4(341.156, 277.833, 0));
		add(entities.tree4(329.563, 285.958, 0));
		add(entities.tree4(344.156, 284.625, 0));
		add(entities.tree4(337.625, 285.875, 0));
		add(entities.tree4(335.281, 278.542, 0));
		add(entities.tree4(341.875, 264.417, 0));
		add(entities.tree4(329.656, 268.833, 0));
		add(entities.tree4(329.094, 249.292, 0));
		add(entities.tree4(347.5, 248.625, 0));
		add(entities.tree4(351.625, 253.875, 0));
		add(entities.tree4(339.313, 244.958, 0));
		add(entities.tree4(334.438, 253.417, 0));
		add(entities.tree4(334.063, 244.5, 0));
		add(entities.tree4(343.25, 242.667, 0));
		add(entities.tree4(349.906, 230.833, 0));
		add(entities.tree4(339.219, 232, 0));
		add(entities.tree4(329.5, 229.458, 0));
		add(entities.tree4(330.125, 219.542, 0));
		add(entities.tree4(328.094, 214.25, 0));
		add(entities.tree4(329.125, 198.208, 0));
		add(entities.tree4(330.094, 183, 0));
		add(entities.tree4(329.25, 175.417, 0));
		add(entities.tree4(330.031, 161.417, 0));
		add(entities.tree4(330.219, 144.917, 0));
		add(entities.tree4(329, 141.625, 0));
		add(entities.tree4(327.875, 128.208, 0));
		add(entities.tree4(329.531, 122.542, 0));
		add(entities.tree4(335.844, 110.708, 0));
		add(entities.tree4(328.563, 104.167, 0));
		add(entities.tree4(329.656, 86.792, 0));
		add(entities.tree4(327.875, 72.125, 0));
		add(entities.tree4(331.969, 67.875, 0));
		add(entities.tree4(347, 69.75, 0));
		add(entities.tree4(349.781, 59.417, 0));
		add(entities.tree4(337.813, 58, 0));
		add(entities.tree4(329.031, 57.583, 0));
		add(entities.tree4(329.406, 51.167, 0));
		add(entities.tree4(328.281, 39.292, 0));
		add(entities.tree4(330.219, 25.5, 0));
		add(entities.tree4(328.063, 21.208, 0));
		add(entities.tree4(329.188, 6.5, 0));
		add(entities.tree4(315.094, 2.292, 0));
		add(entities.tree4(300.313, 3.25, 0));
		add(entities.tree4(299.219, 11.958, 0));
		add(entities.tree4(308.781, 18.583, 0));
		add(entities.tree4(315.313, 13.25, 0));
		add(entities.tree4(298.969, 27.708, 0));
		add(entities.tree4(303.219, 22.125, 0));
		add(entities.tree4(300.906, 58.542, 0));
		add(entities.tree4(300.25, 49.833, 0));
		add(entities.tree4(310.688, 53.042, 0));
		add(entities.tree4(315.188, 47.042, 0));
		add(entities.tree4(300.688, 68.625, 0));
		add(entities.tree4(301.125, 82.458, 0));
		add(entities.tree4(308.625, 69.583, 0));
		add(entities.tree4(313.063, 68.708, 0));
		add(entities.tree4(311.844, 84.042, 0));
		add(entities.tree4(299.031, 98, 0));
		add(entities.tree4(313.406, 107.833, 0));
		add(entities.tree4(301.875, 113.458, 0));
		add(entities.tree4(313.313, 129.417, 0));
		add(entities.tree4(299.875, 136.292, 0));
		add(entities.tree4(304.469, 124.5, 0));
		add(entities.tree4(314.969, 145.417, 0));
		add(entities.tree4(309.531, 151.667, 0));
		add(entities.tree4(313.188, 165.417, 0));
		add(entities.tree4(300.688, 164.208, 0));
		add(entities.tree4(306.438, 176.833, 0));
		add(entities.tree4(298.844, 174.083, 0));
		add(entities.tree4(311.375, 184.25, 0));
		add(entities.tree4(315.219, 189.625, 0));
		add(entities.tree4(312, 200.25, 0));
		add(entities.tree4(304.969, 199.417, 0));
		add(entities.tree4(300.688, 204.458, 0));
		add(entities.tree4(308.031, 207.917, 0));
		add(entities.tree4(315.031, 208.125, 0));
		add(entities.tree4(298.875, 193.542, 0));
		add(entities.tree4(300.438, 184.792, 0));
		add(entities.tree4(300.125, 214.875, 0));
		add(entities.tree4(299.875, 229.208, 0));
		add(entities.tree4(304.688, 231.875, 0));
		add(entities.tree4(307.75, 226.375, 0));
		add(entities.tree4(298.875, 250.792, 0));
		add(entities.tree4(310.969, 243.833, 0));
		add(entities.tree4(304.781, 243.958, 0));
		add(entities.tree4(238.188, 244.292, 0));
		add(entities.tree4(226.906, 246.458, 0));
		add(entities.tree4(212.781, 258.333, 0));
		add(entities.tree4(205.5, 245.708, 0));
		add(entities.tree4(215.375, 243.833, 0));
		add(entities.tree4(196.563, 244.167, 0));
		add(entities.tree4(201.563, 250.208, 0));
		add(entities.tree4(187.969, 268.208, 0));
		add(entities.tree4(179.531, 243.792, 0));
		add(entities.tree4(157.844, 253.333, 0));
		add(entities.tree4(150.156, 243.958, 0));
		add(entities.tree4(135.719, 256.292, 0));
		add(entities.tree4(128.344, 268.583, 0));
		add(entities.tree4(127.594, 258.25, 0));
		add(entities.tree4(108.563, 263.875, 0));
		add(entities.tree4(98.406, 266.375, 0));
		add(entities.tree4(91.5, 268.875, 0));
		add(entities.tree4(68.969, 249.417, 0));
		add(entities.tree4(111.438, 212.833, 0));
		add(entities.tree4(122.219, 188.708, 0));
		add(entities.tree4(138.438, 174.292, 0));
		add(entities.tree4(160.031, 192.542, 0));
		add(entities.tree4(147.656, 202.625, 0));
		add(entities.tree4(189.813, 219.417, 0));
		add(entities.tree4(200.938, 219.792, 0));
		add(entities.tree4(206.656, 209.25, 0));
		add(entities.tree4(152.219, 172.25, 0));
		add(entities.tree4(131.344, 156.292, 0));
		add(entities.tree4(70.844, 114.167, 0));
		add(entities.tree4(60.469, 102.333, 0));
		add(entities.tree4(31.5, 61.625, 0));
		add(entities.tree4(57.5, 55.458, 0));
		add(entities.tree4(68.781, 63.208, 0));
		add(entities.tree4(95.906, 94.042, 0));
		add(entities.tree4(79.781, 156.167, 0));
		add(entities.tree4(93.438, 164.5, 0));
		add(entities.tree4(76.625, 185.833, 0));
		add(entities.tree4(87.469, 225, 0));
		add(entities.tree4(101.719, 231.083, 0));
		add(entities.tree4(131.25, 227.5, 0));
		add(entities.tree4(145.906, 231.542, 0));
		add(entities.tree4(159.719, 216.667, 0));
		add(entities.tree4(181.875, 231.792, 0));
		add(entities.tree4(173.656, 219, 0));
		add(entities.tree4(149.188, 118.042, 0));
		add(entities.tree4(133, 126.417, 0));
		add(entities.tree4(131.813, 115.958, 0));
		add(entities.tree4(146.094, 109.167, 0));
		add(entities.tree4(138.75, 101.667, 0));
		add(entities.tree4(124.469, 87.708, 0));
		add(entities.tree4(119.844, 92.667, 0));
		add(entities.tree4(83.156, 50.75, 0));
		add(entities.tree4(66.844, 30.708, 0));
		add(entities.tree4(95.469, 29.375, 0));
		add(entities.tree4(101.156, 11.292, 0));
		add(entities.tree4(131.406, 1.042, 0));
		add(entities.tree4(137.844, 3.5, 0));
		add(entities.tree4(208.875, 28.667, 0));
		add(entities.tree4(215.344, 47.458, 0));
		add(entities.tree4(223.406, 59.75, 0));
		add(entities.tree4(207.531, 59.125, 0));
		add(entities.tree4(197.25, 58.292, 0));
		add(entities.tree4(190.375, 53.083, 0));
		add(entities.tree4(148.469, 59.458, 0));
		add(entities.tree4(133.5, 59.333, 0));
		add(entities.tree4(118.156, 59.417, 0));
		add(entities.tree4(140.625, 71.958, 0));
		add(entities.tree4(155.625, 83.25, 0));
		add(entities.tree4(175.406, 79, 0));
		add(entities.tree4(199.719, 67.958, 0));
		add(entities.tree4(207.969, 69.833, 0));
		add(entities.tree4(218.969, 67.917, 0));
		add(entities.tree4(228.156, 80.625, 0));
		add(entities.tree4(235.719, 68.542, 0));
		add(entities.tree4(273.813, 76.625, 0));
		add(entities.tree4(286.25, 72.708, 0));
		add(entities.tree4(284.094, 93.917, 0));
		add(entities.tree4(282.594, 109.542, 0));
		add(entities.tree4(275.656, 124.667, 0));
		add(entities.tree4(284.781, 128.583, 0));
		add(entities.tree4(282.031, 144.792, 0));
		add(entities.tree4(255.75, 162.333, 0));
		add(entities.tree4(250.688, 158.083, 0));
		add(entities.tree4(237.938, 164.375, 0));
		add(entities.tree4(222.125, 161.917, 0));
		add(entities.tree4(219.438, 136.958, 0));
		add(entities.tree4(213.469, 102.167, 0));
		add(entities.tree4(255.094, 89.25, 0));
		add(entities.tree4(269.219, 100.417, 0));
		add(entities.tree4(232.875, 154.625, 0));
		add(entities.tree4(219.656, 194, 0));
		add(entities.tree4(223.594, 212.167, 0));
		add(entities.tree4(230.031, 226.625, 0));
		add(entities.tree4(213.344, 227.917, 0));
		add(entities.tree4(248.188, 214.167, 0));
		add(entities.tree4(250.688, 231.25, 0));
		add(entities.tree4(237.938, 229.875, 0));
		add(entities.tree4(270, 231.25, 0));
		add(entities.tree4(283.688, 220.083, 0));
		add(entities.tree4(281.938, 231.542, 0));
		add(entities.tree4(268.875, 198.917, 0));
		add(entities.tree4(262.719, 211.667, 0));
		add(entities.tree4(237.719, 212.875, 0));
		add(entities.tree4(241.125, 197.042, 0));
		add(entities.tree4(211.844, 170.083, 0));
		add(entities.tree4(195.563, 229.958, 0));
		add(entities.tree4(169.188, 249.375, 0));
		add(entities.tree4(149.438, 260.458, 0));
		add(entities.tree4(190, 282.542, 0));
		add(entities.tree4(198.625, 286.083, 0));
		add(entities.tree4(222.656, 286.292, 0));
		add(entities.tree4(238.438, 276.625, 0));
		add(entities.tree4(258.281, 286.5, 0));
		add(entities.tree4(311.031, 257.667, 0));
		add(entities.tree4(336.156, 250.708, 0));
		add(entities.tree7(171.469, 68.5, 0));
		add(entities.tree7(156.219, 68.542, 0));
		add(entities.tree7(147.875, 79.292, 0));
		add(entities.tree7(80.719, 56.042, 0));
		add(entities.tree7(70.594, 68.5, 0));
		add(entities.tree7(64.75, 81.167, 0));
		add(entities.tree7(55.125, 83.917, 0));
		add(entities.tree7(42.406, 86.333, 0));
		add(entities.tree7(29.156, 78.167, 0));
		add(entities.tree7(5.5, 76.708, 0));
		add(entities.tree7(14.875, 49.375, 0));
		add(entities.tree7(5.25, 24.875, 0));
		add(entities.tree7(1.625, 4.667, 0));
		add(entities.tree7(5.25, 11.458, 0));
		add(entities.tree7(1.938, 21.208, 0));
		add(entities.tree7(2.406, 36.042, 0));
		add(entities.tree7(7.406, 41.458, 0));
		add(entities.tree7(21.688, 41, 0));
		add(entities.tree7(31.281, 50.667, 0));
		add(entities.tree7(36.719, 55.667, 0));
		add(entities.tree7(54.313, 47.5, 0));
		add(entities.tree7(69.594, 24.5, 0));
		add(entities.tree7(75.25, 6.292, 0));
		add(entities.tree7(86.906, 0.708, 0));
		add(entities.tree7(88, 3.125, 0));
		add(entities.tree7(73.375, 1.125, 0));
		add(entities.tree7(76.688, 17.125, 0));
		add(entities.tree7(88.719, 9.417, 0));
		add(entities.tree7(101.813, 2.042, 0));
		add(entities.tree7(115.25, 1.375, 0));
		add(entities.tree7(112.781, 9.125, 0));
		add(entities.tree7(120.781, 8.625, 0));
		add(entities.tree7(124.656, 17.75, 0));
		add(entities.tree7(109.938, 17.583, 0));
		add(entities.tree7(142.344, 4.083, 0));
		add(entities.tree7(146.125, 3.042, 0));
		add(entities.tree7(168.094, 3.417, 0));
		add(entities.tree7(169.188, 0.75, 0));
		add(entities.tree7(193.719, 1.667, 0));
		add(entities.tree7(234.906, 2.083, 0));
		add(entities.tree7(240.281, 2.708, 0));
		add(entities.tree7(245.094, 8.292, 0));
		add(entities.tree7(257.469, 2.167, 0));
		add(entities.tree7(267.656, 4.917, 0));
		add(entities.tree7(250.344, 15.583, 0));
		//add(entities.tree7(252.531, 22.708, 0));
		add(entities.tree7(262.063, 31.792, 0));
		//add(entities.tree7(245.563, 31, 0));
		add(entities.tree7(230.906, 36.833, 0));
		add(entities.tree7(227.125, 48.583, 0));
		add(entities.tree7(233.219, 56.417, 0));
		add(entities.tree7(238.625, 59.792, 0));
		add(entities.tree7(221.813, 58.708, 0));
		add(entities.tree7(218.031, 68.917, 0));
		add(entities.tree7(220.563, 77.458, 0));
		add(entities.tree7(215.031, 95.625, 0));
		add(entities.tree7(215.219, 122.042, 0));
		add(entities.tree7(218.156, 138.333, 0));
		add(entities.tree7(222.875, 145.167, 0));
		add(entities.tree7(231.969, 145.958, 0));
		add(entities.tree7(236.75, 149.292, 0));
		add(entities.tree7(242.969, 150.875, 0));
		add(entities.tree7(249.75, 141.583, 0));
		add(entities.tree7(271.656, 93.375, 0));
		add(entities.tree7(268.031, 102.083, 0));
		add(entities.tree7(260.625, 93.875, 0));
		add(entities.tree7(251.344, 85.5, 0));
		add(entities.tree7(240.031, 98.542, 0));
		add(entities.tree7(229, 102.75, 0));
		add(entities.tree7(248.031, 122.667, 0));
		add(entities.tree7(229, 128.833, 0));
		add(entities.tree7(235.188, 132.042, 0));
		add(entities.tree7(221.938, 120.208, 0));
		add(entities.tree7(150.25, 133.5, 0));
		add(entities.tree7(170.438, 143, 0));
		add(entities.tree7(146.531, 156.333, 0));
		add(entities.tree7(164.406, 174.792, 0));
		add(entities.tree7(171.938, 185.375, 0));
		add(entities.tree7(155.063, 201.958, 0));
		add(entities.tree7(170.188, 211.917, 0));
		add(entities.tree7(146.656, 212.458, 0));
		add(entities.tree7(123.531, 223.042, 0));
		add(entities.tree7(112.938, 217.667, 0));
		add(entities.tree7(90.219, 221.792, 0));
		add(entities.tree7(88.344, 195.542, 0));
		add(entities.tree7(80.875, 183.417, 0));
		add(entities.tree7(89.281, 167.5, 0));
		add(entities.tree7(88.5, 148.792, 0));
		add(entities.tree7(70.281, 127.708, 0));
		add(entities.tree7(52, 125.917, 0));
		add(entities.tree7(40.031, 127.208, 0));
		add(entities.tree7(37.281, 141.333, 0));
		add(entities.tree7(53.813, 146.875, 0));
		add(entities.tree7(39.969, 154.083, 0));
		add(entities.tree7(23.813, 145.833, 0));
		add(entities.tree7(17.969, 151.792, 0));
		add(entities.tree7(4.219, 149.917, 0));
		add(entities.tree7(18.094, 117.917, 0));
		add(entities.tree7(10, 112.75, 0));
		add(entities.tree7(1.781, 112.792, 0));
		add(entities.tree7(21.094, 126.875, 0));
		add(entities.tree7(17.344, 131.375, 0));
		add(entities.tree7(17.75, 140.792, 0));
		add(entities.tree7(9.313, 150.375, 0));
		add(entities.tree7(5.313, 139.125, 0));
		add(entities.tree7(8.25, 130.083, 0));
		add(entities.tree7(13.563, 229.375, 0));
		add(entities.tree7(22.125, 248.5, 0));
		add(entities.tree7(12.563, 246.375, 0));
		add(entities.tree7(5.469, 246.708, 0));
		add(entities.tree7(1.938, 243.958, 0));
		add(entities.tree7(3.344, 260.458, 0));
		add(entities.tree7(12.75, 267.417, 0));
		add(entities.tree7(14.531, 277.708, 0));
		add(entities.tree7(4.156, 277.708, 0));
		add(entities.tree7(20.563, 284.667, 0));
		add(entities.tree7(5.938, 230.083, 0));
		add(entities.tree7(64.781, 246.25, 0));
		add(entities.tree7(69.344, 278.792, 0));
		add(entities.tree7(45.438, 278.583, 0));
		add(entities.tree7(56.094, 275.958, 0));
		add(entities.tree7(83.75, 282.292, 0));
		add(entities.tree7(114.781, 281.917, 0));
		add(entities.tree7(135.25, 283.458, 0));
		add(entities.tree7(161.5, 278.625, 0));
		add(entities.tree7(194.938, 276.208, 0));
		add(entities.tree7(205.688, 280.125, 0));
		add(entities.tree7(231.375, 265.208, 0));
		add(entities.tree7(250.281, 247.875, 0));
		add(entities.tree7(243.094, 247.708, 0));
		add(entities.tree7(235.031, 252.708, 0));
		add(entities.tree7(217.125, 263.333, 0));
		add(entities.tree7(198.063, 253.75, 0));
		add(entities.tree7(202.906, 266.042, 0));
		add(entities.tree7(186.031, 250.708, 0));
		add(entities.tree7(155.625, 260.208, 0));
		add(entities.tree7(134.531, 243.75, 0));
		add(entities.tree7(138.063, 259.083, 0));
		add(entities.tree7(114.375, 245, 0));
		add(entities.tree7(115.531, 251.792, 0));
		add(entities.tree7(102.281, 246.417, 0));
		add(entities.tree7(101.125, 256.458, 0));
		add(entities.tree7(86.281, 244.083, 0));
		add(entities.tree7(83.25, 259.083, 0));
		add(entities.tree7(63.031, 250.75, 0));
		add(entities.tree7(65.656, 264.75, 0));
		add(entities.tree7(51.813, 262.042, 0));
		add(entities.tree7(46.5, 242.708, 0));
		add(entities.tree7(60.219, 216.417, 0));
		add(entities.tree7(43.906, 208.75, 0));
		add(entities.tree7(56.219, 160.75, 0));
		add(entities.tree7(63.781, 159.542, 0));
		add(entities.tree7(73.531, 161.708, 0));
		add(entities.tree7(66.406, 150.667, 0));
		add(entities.tree7(50.25, 112.667, 0));
		add(entities.tree7(39.688, 106.125, 0));
		add(entities.tree7(52.469, 66.833, 0));
		add(entities.tree7(87.813, 22.958, 0));
		add(entities.tree7(227, 15.083, 0));
		add(entities.tree7(237.906, 11.083, 0));
		add(entities.tree7(259.875, 8.542, 0));
		add(entities.tree7(272.375, 17.125, 0));
		add(entities.tree7(286.156, 13.708, 0));
		add(entities.tree7(280.406, 5.167, 0));
		add(entities.tree7(282.969, 30.792, 0));
		add(entities.tree7(268.688, 36.458, 0));
		add(entities.tree7(285.781, 54.292, 0));
		add(entities.tree7(266.563, 59.208, 0));
		add(entities.tree7(275.125, 78.542, 0));
		add(entities.tree7(278.406, 69.583, 0));
		add(entities.tree7(241.781, 79.083, 0));
		add(entities.tree7(201.219, 75.25, 0));
		add(entities.pine(228.313, 17.5, 0));
		add(entities.pine(245.156, 18.458, 0));
		add(entities.pine(241.594, 24.583, 1));
		add(entities.pine(255.063, 5.917, 0));
		add(entities.pine(263.875, 2.75, 0));
		add(entities.pine(269.625, 12.375, 0));
		add(entities.pine(260.813, 16.875, 1));
		add(entities.pine(256.031, 22, 1));
		add(entities.pine(283.188, 6.208, 0));
		add(entities.pine(280.031, 17.125, 1));
		add(entities.pine(286.031, 33.917, 0));
		add(entities.pine(271.313, 28.833, 0));
		add(entities.pine(283.063, 43.25, 0));
		add(entities.pine(271.813, 54.25, 0));
		add(entities.pine(262.719, 54.375, 0));
		add(entities.pine(263.25, 71.125, 0));
		add(entities.pine(283.813, 69.292, 0));
		add(entities.pine(285.719, 82.208, 1));
		add(entities.pine(272.219, 97.792, 0));
		add(entities.pine(262.406, 95.958, 1));
		add(entities.pine(241.094, 90.125, 0));
		add(entities.pine(235.063, 92.583, 0));
		add(entities.pine(212.875, 97.25, 0));
		add(entities.pine(211.313, 132.917, 1));
		add(entities.pine(228.094, 139.208, 0));
		add(entities.pine(232.094, 130.792, 0));
		add(entities.pine(219.875, 143.083, 1));
		add(entities.pine(246.906, 149.125, 0));
		add(entities.pine(265.531, 143.833, 0));
		add(entities.pine(270.594, 126.208, 0));
		add(entities.pine(251.125, 113.875, 0));
		add(entities.pine(235.656, 102.042, 0));
		add(entities.pine(221.938, 110.25, 0));
		add(entities.pine(224.969, 125.375, 1));
		add(entities.pine(207.25, 91.792, 0));
		add(entities.pine(210.594, 74.417, 1));
		add(entities.pine(227.375, 70.667, 0));
		add(entities.pine(249.344, 74.208, 0));
		add(entities.pine(268.781, 82.042, 0));
		add(entities.pine(303.344, 2.25, 0));
		add(entities.pine(313.188, 12.625, 0));
		add(entities.pine(301.438, 24.667, 0));
		add(entities.pine(312.313, 28.375, 1));
		add(entities.pine(301, 37.292, 0));
		add(entities.pine(313.906, 50.875, 1));
		add(entities.pine(329.375, 44.167, 0));
		add(entities.pine(330.188, 54.583, 0));
		add(entities.pine(330.094, 2.375, 0));
		add(entities.pine(328.375, 13.208, 0));
		add(entities.pine(342.063, 25.292, 0));
		add(entities.pine(347.656, 58.375, 0));
		add(entities.pine(343.125, 69.708, 0));
		add(entities.pine(329.25, 78.292, 0));
		add(entities.pine(328.844, 94.875, 1));
		add(entities.pine(330.156, 136.375, 0));
		add(entities.pine(329.25, 153.208, 0));
		add(entities.pine(328.094, 178.042, 1));
		add(entities.pine(329.063, 186.625, 0));
		add(entities.pine(330.188, 206.083, 1));
		add(entities.pine(331.906, 227.667, 0));
		add(entities.pine(346.438, 230.208, 0));
		add(entities.pine(341.281, 243.375, 0));
		add(entities.pine(332.281, 246.25, 0));
		add(entities.pine(331.156, 259, 0));
		add(entities.pine(339.688, 261.958, 1));
		add(entities.pine(346.281, 253.5, 1));
		add(entities.pine(346.969, 267.167, 0));
		add(entities.pine(343.75, 279.958, 0));
		add(entities.pine(349.938, 285.125, 0));
		add(entities.pine(334.344, 277.083, 0));
		add(entities.pine(328.625, 282.708, 0));
		add(entities.pine(336.5, 286.75, 0));
		add(entities.pine(310.781, 277.792, 0));
		add(entities.pine(303.313, 264.792, 1));
		add(entities.pine(300.063, 277.583, 1));
		add(entities.pine(285.3125, 266.25, 0));
		add(entities.pine(279.531, 268.208, 0));
		add(entities.pine(284.313, 281.083, 0));
		add(entities.pine(268.094, 279.708, 1));
		add(entities.pine(247.875, 280.167, 1));
		add(entities.pine(237.344, 281.458, 0));
		add(entities.pine(225.375, 279.75, 0));
		add(entities.pine(218.906, 268.125, 0));
		add(entities.pine(213.813, 277.708, 0));
		add(entities.pine(217.469, 286.5, 0));
		add(entities.pine(203, 276.792, 0));
		add(entities.pine(196.688, 282.625, 0));
		add(entities.pine(191.156, 277.25, 1));
		add(entities.pine(183.531, 284.5, 1));
		add(entities.pine(177.063, 277.958, 0));
		add(entities.pine(164.188, 285.708, 0));
		add(entities.pine(154.25, 277.792, 0));
		add(entities.pine(126.156, 285.583, 1));
		add(entities.pine(116.656, 276.5, 0));
		add(entities.pine(103.75, 281.083, 0));
		add(entities.pine(111.125, 286.875, 0));
		add(entities.pine(84.594, 276.708, 1));
		add(entities.pine(76, 268.75, 0));
		add(entities.pine(71.875, 276.708, 1));
		add(entities.pine(74.938, 286.958, 1));
		add(entities.pine(60.406, 280.5, 0));
		add(entities.pine(52.594, 276.958, 0));
		add(entities.pine(46.438, 282.792, 0));
		add(entities.pine(21.563, 280.292, 0));
		add(entities.pine(4.063, 268.75, 0));
		add(entities.pine(16.438, 264.167, 0));
		add(entities.pine(11.813, 281.125, 0));
		add(entities.pine(7, 286.625, 0));
		add(entities.pine(3.125, 279.5, 0));
		add(entities.pine(24.156, 260.667, 0));
		add(entities.pine(1.656, 256.5, 1));
		add(entities.pine(6.969, 226.083, 1));
		add(entities.pine(14.813, 227.417, 1));
		add(entities.pine(1.313, 240.792, 0));
		add(entities.pine(7.281, 250.542, 0));
		add(entities.pine(22.281, 148.083, 1));
		add(entities.pine(19.531, 119.625, 0));
		add(entities.pine(8.031, 113.958, 0));
		add(entities.pine(2.969, 116.208, 0));
		add(entities.pine(1.031, 128.25, 0));
		add(entities.pine(4.313, 135.125, 0));
		add(entities.pine(9.375, 131.875, 1));
		add(entities.pine(4, 145.792, 0));
		add(entities.pine(14.531, 150.875, 0));
		add(entities.pine(14.844, 140.625, 0));
		add(entities.pine(29, 116.5, 0));
		add(entities.pine(32.313, 108.083, 0));
		add(entities.pine(47.344, 100.708, 1));
		add(entities.pine(52.5, 112.667, 1));
		add(entities.pine(67.625, 116.083, 0));
		add(entities.pine(65, 101.542, 0));
		add(entities.pine(74.563, 108.667, 0));
		add(entities.pine(86.563, 116.667, 0));
		add(entities.pine(82.813, 128.708, 1));
		add(entities.pine(72.469, 125.083, 1));
		add(entities.pine(75.594, 136.625, 1));
		add(entities.pine(85.469, 145.208, 0));
		add(entities.pine(77.875, 151.042, 0));
		add(entities.pine(66.969, 160.625, 1));
		add(entities.pine(51.094, 159.417, 0));
		add(entities.pine(41.09375, 162.125, 0));
		add(entities.pine3(41.71875, 162.875, 0));
		add(entities.pine(38.156, 144.208, 0));
		add(entities.pine(41.438, 133.125, 0));
		add(entities.pine(78.656, 54.625, 1));
		add(entities.pine(47, 81.708, 0));
		add(entities.pine(38.375, 68.75, 0));
		add(entities.pine(16.688, 48.667, 0));
		add(entities.pine(3.094, 12.042, 1));
		add(entities.pine(2.969, 28.25, 1));
		add(entities.pine(0.313, 41.583, 0));
		add(entities.pine(4.906, 56, 0));
		add(entities.pine(12.531, 52.917, 0));
		add(entities.pine(23.875, 56.5, 0));
		add(entities.pine(52.063, 27.125, 1));
		add(entities.pine(56.5, 39.5, 0));
		add(entities.pine(47, 49.375, 0));
		add(entities.pine(76.531, 4.167, 1));
		add(entities.pine(79.563, 21.875, 0));
		add(entities.pine(69.313, 15.917, 0));
		add(entities.pine(84.531, 12.625, 1));
		add(entities.pine(76.313, 33.625, 0));
		add(entities.pine(62.906, 32.667, 1));
		add(entities.pine(60.438, 48.833, 1));

		add(entities.pine(130.75, 94.417, 0));
		add(entities.pine(138.375, 116.125, 0));
		add(entities.pine(131.406, 131.042, 0));
		add(entities.pine(119.938, 140.167, 1));
		add(entities.pine(97.438, 159.958, 0));
		add(entities.pine(89.344, 174.292, 1));
		add(entities.pine(96.625, 185.042, 0));
		add(entities.pine(106.719, 190.333, 0));
		add(entities.pine(119.031, 197.333, 1));
		add(entities.pine(88.375, 210.458, 0));
		add(entities.pine(93.1875, 230, 0));
		add(entities.pine(103.5, 220.417, 0));
		add(entities.pine(120.969, 228.833, 0));
		add(entities.pine(140.719, 221.75, 0));
		add(entities.pine(158.25, 219.958, 0));
		add(entities.pine(156.063, 203.833, 0));
		add(entities.pine(177.031, 213.458, 1));
		add(entities.pine(172.094, 228.75, 1));
		add(entities.pine(180.469, 248.417, 0));
		add(entities.pine(191.094, 222.25, 0));
		add(entities.pine(198.281, 218.375, 0));
		add(entities.pine(227.563, 229.917, 1));
		add(entities.pine(270.563, 224.917, 0));
		add(entities.pine(260.156, 229, 0));
		add(entities.pine(285.781, 226.917, 0));
		add(entities.pine(278.438, 207.042, 0));
		add(entities.pine(284.75, 192.542, 0));
		add(entities.pine(271.906, 185.833, 1));
		add(entities.pine(254.438, 183.25, 0));
		add(entities.pine(239.031, 175.333, 0));
		add(entities.pine(244.469, 198.333, 0));
		add(entities.pine(233.125, 191.125, 0));
		add(entities.pine(226.344, 176.5, 0));
		add(entities.pine(205.188, 194.917, 0));
		add(entities.pine(192.906, 174.917, 1));
		add(entities.pine(200.75, 161.167, 0));
		add(entities.pine(171.375, 144.542, 0));
		add(entities.pine(151.75, 129.667, 0));
		add(entities.pine(168.531, 86.917, 0));
		add(entities.pine(163.469, 76.083, 0));
		add(entities.pine(176.063, 68, 1));
		add(entities.pine(146.938, 57.958, 0));
		add(entities.pine(125.531, 52.458, 0));
		add(entities.pine(121.969, 10.417, 0));
		add(entities.pine(128.594, 2.417, 0));
		add(entities.pine(112.438, 3.333, 0));
		add(entities.pine(104.219, 6.5, 0));
		add(entities.pine(90.75, 14.333, 0));
		add(entities.pine(105.063, 42.5, 0));
		add(entities.pine(144.844, 2.417, 1));
		add(entities.pine(236.438, 9.333, 0));
		add(entities.pine(279.406, 40.625, 0));
		add(entities.pine(283.063, 124.375, 0));
		add(entities.pine(275.25, 153.333, 0));
		add(entities.pine(282.5, 172.292, 0));
		add(entities.pine(300.25, 198.417, 0));
		add(entities.pine(303.219, 212.958, 0));
		add(entities.pine(300.469, 225.333, 1));
		add(entities.pine(309.75, 229.375, 0));
		add(entities.pine(309.438, 247.792, 1));
		add(entities.pine(314.281, 268.375, 1));
		add(entities.pine(298.875, 262.042, 0));
		add(entities.pine(315.063, 252.792, 0));
		add(entities.pine(312.25, 191.458, 0));
		add(entities.pine(314.25, 172.333, 0));
		add(entities.pine(301.094, 159.958, 0));
		add(entities.pine(313.469, 153.542, 0));
		add(entities.pine(301.094, 129.917, 1));
		add(entities.pine(314.313, 116.708, 0));
		add(entities.pine(310.844, 93, 0));
		add(entities.pine(301.844, 78.958, 1));
		add(entities.pine(303.281, 67.833, 1));
		add(entities.pine(162.188, 134.75, 0));
		add(entities.pine(141.156, 157.875, 0));
		add(entities.pine(123.563, 166.042, 1));
		add(entities.pine(107.969, 148.458, 0));
		add(entities.pine5(138.938, 74.125, 0));
		add(entities.pine5(139.219, 58.75, 0));
		add(entities.pine5(148.031, 43.917, 0));
		add(entities.pine5(167.531, 1.417, 0));
		add(entities.pine5(143.188, 11.333, 0));
		add(entities.pine5(139.656, 2.458, 0));
		add(entities.pine5(125.75, 4.625, 0));
		add(entities.pine5(119.188, 14, 0));
		add(entities.pine5(123.219, 16.583, 0));
		add(entities.pine5(110.781, 10.958, 0));
		add(entities.pine5(98.781, 2.917, 0));
		add(entities.pine5(87.344, 11.958, 0));
		add(entities.pine5(91.531, 26.542, 0));
		add(entities.pine5(95.375, 17.875, 0));
		add(entities.pine5(84.031, 24, 0));
		add(entities.pine5(81.25, 31.625, 0));
		add(entities.pine5(87.875, 46.75, 0));
		add(entities.pine5(77.063, 44.125, 0));
		add(entities.pine5(81.688, 53.208, 0));
		add(entities.pine5(66.375, 39.667, 0));
		add(entities.pine5(64.625, 31.875, 0));
		add(entities.pine5(53.188, 49.5, 0));
		add(entities.pine5(48.469, 62.167, 0));
		add(entities.pine5(26.031, 58.292, 0));
		add(entities.pine5(8.719, 55.167, 0));
		add(entities.pine5(9.625, 63.542, 0));
		add(entities.pine5(16.781, 78, 0));
		add(entities.pine5(9.594, 76.25, 0));
		add(entities.pine5(2.719, 65, 0));
		add(entities.pine5(5.375, 57.292, 0));
		add(entities.pine5(9.375, 43.667, 0));
		add(entities.pine5(23.219, 43.083, 0));
		add(entities.pine5(31.563, 46.125, 0));
		add(entities.pine5(32.188, 52.75, 0));
		add(entities.pine5(4.094, 16.667, 0));
		add(entities.pine5(0.75, 26.333, 0));
		add(entities.pine5(4.344, 32.25, 0));
		add(entities.pine5(1.281, 58.667, 0));
		add(entities.pine5(6.156, 63, 0));
		add(entities.pine5(31.188, 114.792, 0));
		add(entities.pine5(20.25, 124.042, 0));
		add(entities.pine5(16.281, 118.583, 0));
		add(entities.pine5(0.75, 116.208, 0));
		add(entities.pine5(2.031, 130.667, 0));
		add(entities.pine5(1.969, 139.875, 0));
		add(entities.pine5(24.063, 138.667, 0));
		add(entities.pine5(19.594, 150.5, 0));
		add(entities.pine5(7.75, 149.792, 0));
		add(entities.pine5(1.094, 148.167, 0));
		add(entities.pine5(5.594, 147.833, 0));
		add(entities.pine5(10.563, 141.625, 0));
		add(entities.pine5(18.375, 133.208, 0));
		add(entities.pine5(6.156, 129.875, 0));
		add(entities.pine5(7.281, 136.042, 0));
		add(entities.pine5(15.719, 144.708, 0));
		add(entities.pine5(42.438, 209.375, 0));
		add(entities.pine5(39.531, 203, 0));
		add(entities.pine5(39, 208.708, 0));
		add(entities.pine5(47.781, 217.708, 0));
		add(entities.pine5(51.656, 227.167, 0));
		add(entities.pine5(60.688, 221.083, 0));
		add(entities.pine5(54.563, 238.875, 0));
		add(entities.pine5(42.969, 235.042, 0));
		add(entities.pine5(44.344, 246.167, 0));
		add(entities.pine5(9.719, 268.833, 0));
		add(entities.pine5(6.656, 258.833, 0));
		add(entities.pine5(20.063, 261.167, 0));
		add(entities.pine5(14.781, 266.375, 0));
		add(entities.pine5(22.969, 253.917, 0));
		add(entities.pine5(19.844, 254.208, 0));
		add(entities.pine5(9.281, 226.292, 0));
		add(entities.pine5(16.531, 227.875, 0));
		add(entities.pine5(7.125, 233.875, 0));
		add(entities.pine5(23.188, 233.708, 0));
		add(entities.pine5(13.313, 253.958, 0));
		add(entities.pine5(8.906, 254.458, 0));
		add(entities.pine5(15.906, 276.958, 0));
		add(entities.pine5(19.531, 281.583, 0));
		add(entities.pine5(16.75, 283.167, 0));
		add(entities.pine5(22.844, 278.458, 0));
		add(entities.pine5(24.625, 286.875, 0));
		add(entities.pine5(10.219, 282.5, 0));
		add(entities.pine5(3.094, 287.5, 0));
		add(entities.pine5(10.813, 276.208, 0));
		add(entities.pine5(48.844, 276.625, 0));
		add(entities.pine5(47.625, 285.458, 0));
		add(entities.pine5(54.219, 265.208, 0));
		add(entities.pine5(55.813, 268, 0));
		add(entities.pine5(64.469, 280.958, 0));
		add(entities.pine5(73.438, 279.833, 0));
		add(entities.pine5(82.344, 284.25, 0));
		add(entities.pine5(89.625, 267.958, 0));
		add(entities.pine5(82.25, 268.625, 0));
		add(entities.pine5(93.813, 279.375, 0));
		add(entities.pine5(102.281, 282.625, 0));
		add(entities.pine5(118.906, 276.292, 0));
		add(entities.pine5(113.188, 279.583, 0));
		add(entities.pine5(123.25, 283.083, 0));
		add(entities.pine5(126.844, 280.5, 0));
		add(entities.pine5(123.656, 267.75, 0));
		add(entities.pine5(126.281, 260.125, 0));
		add(entities.pine5(131.25, 255.042, 0));
		add(entities.pine5(136.969, 257.833, 0));
		add(entities.pine5(139.344, 262.208, 0));
		add(entities.pine5(133.813, 285.792, 0));
		add(entities.pine5(149.719, 278, 0));
		add(entities.pine5(156.188, 280.792, 0));
		add(entities.pine5(160.594, 282.958, 0));
		add(entities.pine5(166.156, 286.958, 0));
		add(entities.pine5(168.969, 278.375, 0));
		add(entities.pine5(175.156, 279.875, 0));
		add(entities.pine5(188.031, 280.792, 0));
		add(entities.pine5(184.531, 267.833, 0));
		add(entities.pine5(198.25, 277.833, 0));
		add(entities.pine5(193.125, 284.75, 0));
		add(entities.pine5(207.188, 283.25, 0));
		add(entities.pine5(214.281, 284.708, 0));
		add(entities.pine5(223.438, 277.667, 0));
		add(entities.pine5(236.375, 286.333, 0));
		add(entities.pine5(229.406, 268.458, 0));
		add(entities.pine5(243.625, 282.583, 0));
		add(entities.pine5(249.531, 285.583, 0));
		add(entities.pine5(259.906, 279.875, 0));
		add(entities.pine5(264.281, 283.917, 0));
		add(entities.pine5(282.281, 283.458, 0));
		add(entities.pine5(284.53125, 268.625, 0));
		add(entities.pine5(303.938, 278.75, 0));
		add(entities.pine5(300.656, 282.875, 0));
		add(entities.pine5(315.125, 287.042, 0));
		add(entities.pine5(311.875, 280.125, 0));
		add(entities.pine5(310.219, 265.458, 0));
		add(entities.pine5(336.25, 277.042, 0));
		add(entities.pine5(342.031, 283.167, 0));
		add(entities.pine5(348.281, 279.875, 0));
		add(entities.pine5(334.75, 284.458, 0));
		add(entities.pine5(331.719, 278, 0));
		add(entities.pine5(339.594, 282.542, 0));
		add(entities.pine5(348.531, 268.375, 0));
		add(entities.pine5(344.813, 266.375, 0));
		add(entities.pine5(331.656, 267.875, 0));
		add(entities.pine5(328.844, 260.875, 0));
		add(entities.pine5(331.125, 250, 0));
		add(entities.pine5(350.375, 251, 0));
		add(entities.pine5(335.75, 243.625, 0));
		add(entities.pine5(341.375, 249.458, 0));
		add(entities.pine5(335.313, 258.917, 0));
		add(entities.pine5(338.563, 264.333, 0));
		add(entities.pine5(300.375, 253.125, 0));
		add(entities.pine5(307.781, 245.125, 0));
		add(entities.pine5(313.688, 254.667, 0));
		add(entities.pine5(305.188, 267.208, 0));
		add(entities.pine5(306.219, 252.833, 0));
		add(entities.pine5(305, 254.333, 0));
		add(entities.pine5(284.75, 247.458, 0));
		add(entities.pine5(275, 244.75, 0));
		add(entities.pine5(277.563, 258.250, 0));
		add(entities.pine5(241.969, 256.667, 0));
		add(entities.pine5(252.250, 253.167, 0));
		add(entities.pine5(247.219, 264.917, 0));
		add(entities.pine5(228, 257.542, 0));
		add(entities.pine5(215.5, 260.167, 0));
		add(entities.pine5(204.5, 268.292, 0));
		add(entities.pine5(203.094, 256, 0));
		add(entities.pine5(189.75, 251.417, 0));
		add(entities.pine5(178.656, 252.958, 0));
		add(entities.pine5(160.875, 248.625, 0));
		add(entities.pine5(155.313, 244.333, 0));
		add(entities.pine5(150.688, 249.042, 0));
		add(entities.pine5(148.156, 263.25, 0));
		add(entities.pine5(160.031, 258.208, 0));
		add(entities.pine5(136.375, 245.542, 0));
		add(entities.pine5(125, 246.083, 0));
		add(entities.pine5(112.781, 246.375, 0));
		add(entities.pine5(103.375, 245.292, 0));
		add(entities.pine5(91.313, 248.542, 0));
		add(entities.pine5(99.594, 254.917, 0));
		add(entities.pine5(94.219, 258.5, 0));
		add(entities.pine5(85.031, 248.667, 0));
		add(entities.pine5(74.719, 248.542, 0));
		add(entities.pine5(83.406, 245.917, 0));
		add(entities.pine5(81.688, 257.292, 0));
		add(entities.pine5(66.938, 263.583, 0));
		add(entities.pine5(76, 216.542, 0));
		add(entities.pine5(88.844, 219.083, 0));
		add(entities.pine5(98.375, 203.958, 0));
		add(entities.pine5(110.594, 220.625, 0));
		add(entities.pine5(117.688, 200.292, 0));
		add(entities.pine5(149.125, 198.917, 0));
		add(entities.pine5(154.5, 208.917, 0));
		add(entities.pine5(168.625, 215.417, 0));
		add(entities.pine5(179.688, 221.5, 0));
		add(entities.pine5(196.813, 220.292, 0));
		add(entities.pine5(187.875, 230.5, 0));
		add(entities.pine5(199.281, 225.292, 0));
		add(entities.pine5(205.188, 215.083, 0));
		add(entities.pine5(224.906, 216.917, 0));
		add(entities.pine5(216.625, 231.125, 0));
		add(entities.pine5(239.938, 228.083, 0));
		add(entities.pine5(268.344, 227.833, 0));
		add(entities.pine5(261.844, 229.5, 0));
		add(entities.pine5(283.594, 230.083, 0));
		add(entities.pine5(248.875, 228.833, 0));
		add(entities.pine5(283.563, 213.958, 0));
		add(entities.pine5(285.969, 197.5, 0));
		add(entities.pine5(267.281, 185.583, 0));
		add(entities.pine5(260.938, 184.333, 0));
		add(entities.pine5(251.938, 187.792, 0));
		add(entities.pine5(242.719, 180.083, 0));
		add(entities.pine5(248.063, 168.5, 0));
		add(entities.pine5(248.531, 155.833, 0));
		add(entities.pine5(247.938, 150.375, 0));
		add(entities.pine5(235.219, 150.417, 0));
		add(entities.pine5(225.781, 139.083, 0));
		add(entities.pine5(221.156, 148.792, 0));
		add(entities.pine5(216.938, 134.833, 0));
		add(entities.pine5(213.969, 126.542, 0));
		add(entities.pine5(211.75, 101.958, 0));
		add(entities.pine5(224.25, 91.375, 0));
		add(entities.pine5(236.5, 91.5, 0));
		add(entities.pine5(243.813, 93.792, 0));
		add(entities.pine5(253.875, 85.292, 0));
		add(entities.pine5(257.906, 94.917, 0));
		add(entities.pine5(255.5, 99.958, 0));
		add(entities.pine5(253.25, 89.625, 0));
		add(entities.pine5(267, 98.5, 0));
		add(entities.pine5(271.906, 107.25, 0));
		add(entities.pine5(267.875, 107.875, 0));
		add(entities.pine5(258.656, 100.708, 0));
		add(entities.pine5(264.75, 125.333, 0));
		add(entities.pine5(240.875, 126, 0));
		add(entities.pine5(266.406, 146.333, 0));
		add(entities.pine5(258.438, 150.25, 0));
		add(entities.pine5(272, 137.875, 0));
		add(entities.pine5(272.563, 128.875, 0));
		add(entities.pine5(271.719, 120.5, 0));
		add(entities.pine5(283.625, 112.958, 0));
		add(entities.pine5(285.938, 133, 0));
		add(entities.pine5(277.313, 129.667, 0));
		add(entities.pine5(283.375, 162, 0));
		add(entities.pine5(273.594, 156.417, 0));
		add(entities.pine5(263.406, 156.125, 0));
		add(entities.pine5(256.313, 167.625, 0));
		add(entities.pine5(272.313, 170.5, 0));
		add(entities.pine5(266.938, 161.792, 0));
		add(entities.pine5(277.969, 178.542, 0));
		add(entities.pine5(284.656, 179.5, 0));
		add(entities.pine5(281.469, 116.542, 0));
		add(entities.pine5(283.031, 88.125, 0));
		add(entities.pine5(275.469, 74.583, 0));
		add(entities.pine5(260.844, 68.958, 0));
		add(entities.pine5(251.594, 70.042, 0));
		add(entities.pine5(233.656, 72.417, 0));
		add(entities.pine5(215.938, 71.458, 0));
		add(entities.pine5(201.531, 69.625, 0));
		add(entities.pine5(212.188, 77.958, 0));
		add(entities.pine5(191.625, 69.333, 0));
		add(entities.pine5(180.063, 73.125, 0));
		add(entities.pine5(174.125, 81.875, 0));
		add(entities.pine5(158.719, 80.208, 0));
		add(entities.pine5(146.313, 80.875, 0));
		add(entities.pine3(128.188, 88.25, 0));
		add(entities.pine5(139.656, 95.792, 0));
		add(entities.pine5(133.844, 115.417, 0));
		add(entities.pine5(156.781, 144.75, 0));
		add(entities.pine5(167.5, 159.208, 0));
		add(entities.pine5(174.563, 168.375, 0));
		add(entities.pine5(190.875, 193.708, 0));
		add(entities.pine5(172.906, 184.292, 0));
		add(entities.pine5(162.938, 178, 0));
		add(entities.pine5(148.813, 186.208, 0));
		add(entities.pine5(137.25, 176.958, 0));
		add(entities.pine5(129.75, 181.792, 0));
		add(entities.pine5(123.688, 190.792, 0));
		add(entities.pine5(114.906, 206.167, 0));
		add(entities.pine5(105.375, 193.042, 0));
		add(entities.pine5(104.469, 179.792, 0));
		add(entities.pine5(95.063, 161.75, 0));
		add(entities.pine5(100.281, 150.833, 0));
		add(entities.pine5(97.969, 115, 0));
		add(entities.pine5(82.531, 109.625, 0));
		add(entities.pine5(66.781, 102.625, 0));
		add(entities.pine5(62.5, 106.208, 0));
		add(entities.pine5(49, 99.958, 0));
		add(entities.pine5(36.75, 103.25, 0));
		add(entities.pine5(38.281, 121.75, 0));
		add(entities.pine5(52.938, 129.833, 0));
		add(entities.pine5(62.219, 138.875, 0));
		add(entities.pine5(52.469, 150, 0));
		add(entities.pine5(60.25, 159.833, 0));
		add(entities.pine5(70.344, 160.667, 0));
		add(entities.pine5(76.406, 154.75, 0));
		add(entities.pine5(82.219, 140, 0));
		add(entities.pine5(87.75, 120.25, 0));
		add(entities.pine5(85.625, 107.292, 0));
		add(entities.pine5(74.344, 123.833, 0));
		add(entities.pine5(99.094, 148.792, 0));
		add(entities.pine5(96.438, 165.917, 0));
		add(entities.pine5(91.031, 183.833, 0));
		add(entities.pine5(79.594, 187, 0));
		add(entities.pine5(80.625, 165.208, 0));
		add(entities.pine5(81.813, 170.125, 0));
		add(entities.pine5(64.844, 156.083, 0));
		add(entities.pine5(81.031, 231.167, 0));
		add(entities.pine5(110.781, 267.667, 0));
		add(entities.pine5(165.188, 265.125, 0));
		add(entities.pine5(330.688, 230.917, 0));
		add(entities.pine5(348.125, 231.958, 0));
		add(entities.pine5(333.25, 229.292, 0));
		add(entities.pine5(328.719, 224.042, 0));
		add(entities.pine5(328.031, 203.417, 0));
		add(entities.pine5(329.844, 193.75, 0));
		add(entities.pine5(329.875, 179, 0));
		add(entities.pine5(327.938, 151, 0));
		add(entities.pine5(328.188, 138.5, 0));
		add(entities.pine5(329.906, 128.083, 0));
		add(entities.pine5(329.25, 109.417, 0));
		add(entities.pine5(327.969, 99.875, 0));
		add(entities.pine5(330.156, 92.625, 0));
		add(entities.pine5(330.063, 69.833, 0));
		add(entities.pine5(341, 68.458, 0));
		add(entities.pine5(345.656, 59.833, 0));
		add(entities.pine5(339.313, 60.375, 0));
		add(entities.pine5(331.344, 58.792, 0));
		add(entities.pine5(327.969, 54.375, 0));
		add(entities.pine5(328.781, 25.208, 0));
		add(entities.pine5(314.406, 9.875, 0));
		add(entities.pine5(300.031, 16.875, 0));
		add(entities.pine5(300, 24, 0));
		add(entities.pine5(315.031, 21.083, 0));
		add(entities.pine5(315.031, 31.958, 0));
		add(entities.pine5(299.219, 34.458, 0));
		add(entities.pine5(315.156, 53.417, 0));
		//add(entities.pine5(303.031, 59.833, 0));
		//add(entities.pine5(304.063, 55.208, 0));
		add(entities.pine5(313.625, 76.875, 0));
		add(entities.pine5(298.906, 73.375, 0));
		add(entities.pine5(299.719, 84.875, 0));
		add(entities.pine5(314.688, 87.833, 0));
		add(entities.pine5(299.813, 101.792, 0));
		add(entities.pine5(315.281, 111.875, 0));
		add(entities.pine5(305.594, 123.25, 0));
		add(entities.pine5(315.063, 133.792, 0));
		add(entities.pine5(298.844, 140.417, 0));
		add(entities.pine5(314.125, 156.167, 0));
		add(entities.pine5(299.5, 167.375, 0));
		add(entities.pine5(315.156, 177.5, 0));
		add(entities.pine5(298.875, 188.417, 0));
		add(entities.pine5(314.219, 194.625, 0));
		add(entities.pine5(303.781, 192.542, 0));
		add(entities.pine5(305.406, 184.083, 0));
		add(entities.pine5(308.5, 168.833, 0));
		add(entities.pine5(304.313, 154, 0));
		add(entities.pine5(306.125, 133.167, 0));
		add(entities.pine5(309.188, 117.042, 0));
		add(entities.pine5(307.5, 104.542, 0));
		add(entities.pine5(306.875, 85.292, 0));
		add(entities.pine5(308.281, 30.792, 0));
		add(entities.pine5(305.031, 17.75, 0));
		add(entities.pine5(309, 11.167, 0));
		add(entities.pine5(311.719, 1.5, 0));
		add(entities.pine5(307.375, 4.042, 0));
		add(entities.pine5(301.844, 6.375, 0));
		add(entities.pine5(281.219, 1.5, 0));
		add(entities.pine5(277.438, 3.875, 0));
		add(entities.pine5(275.375, 2, 0));
		add(entities.pine5(266.25, 10.292, 0));
		add(entities.pine5(270.281, 19.708, 0));
		add(entities.pine5(259.313, 19.917, 0));
		add(entities.pine5(250.406, 10.375, 0));
		add(entities.pine5(243.875, 1.333, 0));
		add(entities.pine5(207.063, 17.708, 0));
		add(entities.pine5(197.438, 33.292, 0));
		add(entities.pine5(207.031, 33.792, 0));
		add(entities.pine5(200.75, 48.083, 0));
		add(entities.pine5(138.969, 46.042, 0));
		add(entities.pine5(141.844, 56.333, 0));
		add(entities.pine5(131.469, 58.292, 0));
		add(entities.pine5(121.844, 61.042, 0));
		add(entities.pine5(125.781, 67.542, 0));
		add(entities.pine5(157.5, 71.667, 0));
		add(entities.pine5(116.563, 24.917, 0));
		add(entities.pine5(101.344, 31.958, 0));
		add(entities.pine5(53.781, 67.833, 0));
		add(entities.pine5(49.969, 78.167, 0));
		add(entities.pine5(57.156, 78.208, 0));
		add(entities.pine5(66.25, 80.458, 0));
		add(entities.pine5(58.719, 100.708, 0));
		add(entities.pine5(38.094, 86.917, 0));
		add(entities.pine5(17.75, 53, 0));
		add(entities.pine5(33.531, 58.917, 0));
		add(entities.pine5(50.219, 30.917, 0));
		add(entities.pine5(48.25, 45.5, 0));
		add(entities.pine5(48.594, 34.958, 0));
		add(entities.pine5(71.313, 4.833, 0));
		add(entities.pine5(76.438, 11.292, 0));
		add(entities.pine5(70.938, 17.917, 0));
		add(entities.pine5(83, 3.292, 0));
		add(entities.pine5(79.406, 7.125, 0));
		add(entities.pine5(199.281, 162.875, 0));
		add(entities.pine5(210.219, 168.417, 0));
		add(entities.pine5(201.656, 178.625, 0));
		add(entities.pine5(182.75, 185.583, 0));
		add(entities.pine5(192.656, 188.5, 0));
		add(entities.pine5(158.688, 191.25, 0));
		add(entities.pine5(150.656, 170, 0));
		add(entities.pine5(142.813, 159.958, 0));
		add(entities.pine5(128.531, 136.958, 0));
		add(entities.pine5(123.375, 126.833, 0));
		add(entities.pine5(96.406, 131.625, 0));
		add(entities.pine5(69.219, 125.042, 0));
		add(entities.pine5(91.563, 143.583, 0));
		add(entities.pine5(84.156, 137.708, 0));
		add(entities.pine5(45.438, 129.333, 0));
		add(entities.pine5(38.219, 111.958, 0));
		add(entities.pine5(30.063, 121.042, 0));
		add(entities.pine4(172.813, 72.167, 0));
		add(entities.pine4(176.125, 59.708, 0));
		add(entities.pine4(177.719, 56.75, 0));
		add(entities.pine4(125.688, 25.375, 0));
		add(entities.pine4(121.906, 17.458, 0));
		add(entities.pine4(136.313, 1.208, 0));
		add(entities.pine4(123.625, 2.458, 0));
		add(entities.pine4(118.063, 10.375, 0));
		add(entities.pine4(113.969, 5.875, 0));
		add(entities.pine4(108.531, 9.458, 0));
		add(entities.pine4(102, 6.958, 0));
		add(entities.pine4(93.719, 19.708, 0));
		add(entities.pine4(93.969, 10.333, 0));
		add(entities.pine4(97.719, 6.875, 0));
		add(entities.pine4(88.781, 15.958, 0));
		add(entities.pine4(85.719, 20.208, 0));
		add(entities.pine4(78.719, 39.25, 0));
		add(entities.pine4(84.906, 48.75, 0));
		add(entities.pine4(79.844, 33.417, 0));
		add(entities.pine4(61.5, 35.667, 0));
		add(entities.pine4(56.5, 50.375, 0));
		add(entities.pine4(56.219, 56.958, 0));
		add(entities.pine4(53.438, 60.917, 0));
		add(entities.pine4(34.75, 60.417, 0));
		add(entities.pine4(27.344, 64.042, 0));
		add(entities.pine4(11.594, 77.167, 0));
		add(entities.pine4(13.375, 75.917, 0));
		add(entities.pine4(27.594, 77.75, 0));
		add(entities.pine4(30.469, 75.958, 0));
		add(entities.pine4(32.625, 81.875, 0));
		add(entities.pine4(39.25, 85.583, 0));
		add(entities.pine4(35.594, 84.542, 0));
		add(entities.pine4(35, 69.167, 0));
		add(entities.pine4(5.344, 18.375, 0));
		add(entities.pine4(0.75, 10.125, 0));
		add(entities.pine4(5.281, 37, 0));
		add(entities.pine4(3.031, 40.917, 0));
		add(entities.pine4(1.719, 45.5, 0));
		add(entities.pine4(6.125, 45.625, 0));
		add(entities.pine4(11.531, 44.625, 0));
		add(entities.pine4(8.094, 49.167, 0));
		add(entities.pine4(22.625, 45.833, 0));
		add(entities.pine4(15.188, 42.125, 0));
		add(entities.pine4(20.344, 43, 0));
		add(entities.pine4(25.594, 43.667, 0));
		add(entities.pine4(33.563, 45.125, 0));
		add(entities.pine4(37.625, 52.833, 0));
		add(entities.pine4(25.969, 68.333, 0));
		add(entities.pine4(48.219, 70.875, 0));
		add(entities.pine4(53.844, 86, 0));
		add(entities.pine4(47.875, 84.917, 0));
		add(entities.pine4(70.406, 82.167, 0));
		add(entities.pine4(65.906, 34.625, 0));
		add(entities.pine4(78.469, 13.833, 0));
		add(entities.pine4(81.656, 5.125, 0));
		add(entities.pine4(70.031, 8, 0));
		add(entities.pine4(74.875, 15.417, 0));
		add(entities.pine4(70.219, 28.458, 0));
		add(entities.pine4(53.969, 23.167, 0));
		add(entities.pine4(52.75, 31.292, 0));
		add(entities.pine4(57.156, 33.042, 0));
		add(entities.pine4(129.125, 70.25, 0));
		add(entities.pine4(140.594, 77.792, 0));
		add(entities.pine4(147.688, 84.5, 0));
		add(entities.pine4(133.031, 88.875, 0));
		add(entities.pine4(128.969, 93.875, 0));
		add(entities.pine4(116.219, 102.5, 0));
		add(entities.pine4(115.75, 91.5, 0));
		add(entities.pine4(101.719, 102.083, 0));
		add(entities.pine4(105.25, 105.083, 0));
		add(entities.pine4(96.719, 113.375, 0));
		add(entities.pine4(80.531, 106.917, 0));
		add(entities.pine4(72.125, 105.25, 0));
		add(entities.pine4(68.188, 105.75, 0));
		add(entities.pine4(57.469, 101.875, 0));
		add(entities.pine4(54.188, 115.167, 0));
		add(entities.pine4(66.031, 122.625, 0));
		add(entities.pine4(57.406, 131.333, 0));
		add(entities.pine4(50.313, 127.583, 0));
		add(entities.pine4(41.969, 121.125, 0));
		add(entities.pine4(34.125, 132.708, 0));
		add(entities.pine4(40.219, 135.75, 0));
		add(entities.pine4(49.281, 141.167, 0));
		add(entities.pine4(53.938, 153.375, 0));
		add(entities.pine4(54.844, 159.75, 0));
		add(entities.pine4(46.469, 154.625, 0));
		add(entities.pine4(44.125, 159.375, 0));
		add(entities.pine4(41.688, 150.083, 0));
		add(entities.pine4(46.188, 141.292, 0));
		add(entities.pine4(35.75, 122.625, 0));
		add(entities.pine4(36.688, 109.583, 0));
		add(entities.pine4(50.719, 108.625, 0));
		add(entities.pine4(76.938, 135, 0));
		add(entities.pine4(89.563, 145, 0));
		add(entities.pine4(93.563, 145.875, 0));
		add(entities.pine4(90.469, 154.542, 0));
		add(entities.pine4(94.906, 169.5, 0));
		add(entities.pine4(89.563, 180.5, 0));
		add(entities.pine4(80.281, 172.625, 0));
		add(entities.pine4(78.25, 182, 0));
		add(entities.pine4(77.813, 158.625, 0));
		add(entities.pine4(69.094, 153.292, 0));
		add(entities.pine4(73.875, 148.917, 0));
		add(entities.pine4(65.719, 143.5, 0));
		add(entities.pine4(58.781, 152.542, 0));
		add(entities.pine4(80.75, 191.792, 0));
		add(entities.pine4(79.25, 215.708, 0));
		add(entities.pine4(75.969, 229.792, 0));
		add(entities.pine4(58.594, 221.5, 0));
		add(entities.pine4(49.031, 221.333, 0));
		add(entities.pine4(42.656, 219.958, 0));
		add(entities.pine4(40.469, 209.667, 0));
		add(entities.pine4(44.125, 204.75, 0));
		add(entities.pine4(37.906, 204.667, 0));
		add(entities.pine4(3.656, 246.667, 0));
		add(entities.pine4(20.656, 244.75, 0));
		add(entities.pine4(21.656, 257.333, 0));
		add(entities.pine4(14.875, 258.583, 0));
		add(entities.pine4(10.313, 256.417, 0));
		add(entities.pine4(13.156, 262.875, 0));
		add(entities.pine4(8.25, 267.083, 0));
		add(entities.pine4(5.344, 268.083, 0));
		add(entities.pine4(8.719, 280.75, 0));
		add(entities.pine4(13.563, 282.458, 0));
		add(entities.pine4(18.219, 285.542, 0));
		add(entities.pine4(23.156, 284.042, 0));
		add(entities.pine4(11.938, 286.625, 0));
		add(entities.pine4(17.688, 266.208, 0));
		add(entities.pine4(47.719, 265.583, 0));
		add(entities.pine4(54.313, 279.958, 0));
		add(entities.pine4(49.344, 282.667, 0));
		add(entities.pine4(51.25, 286.417, 0));
		add(entities.pine4(65.688, 277.125, 0));
		add(entities.pine4(70.688, 281.417, 0));
		add(entities.pine4(76.938, 277.125, 0));
		add(entities.pine4(74.375, 267.25, 0));
		add(entities.pine4(84.063, 266.917, 0));
		add(entities.pine4(93.094, 266.875, 0));
		add(entities.pine4(97.188, 268.292, 0));
		add(entities.pine4(92.594, 276.875, 0));
		add(entities.pine4(110.563, 277.5, 0));
		add(entities.pine4(123.281, 276.625, 0));
		add(entities.pine4(109.625, 285.583, 0));
		add(entities.pine4(101.094, 280.375, 0));
		add(entities.pine4(98.75, 276.75, 0));
		add(entities.pine4(146.719, 286.583, 0));
		add(entities.pine4(146.75, 277.083, 0));
		add(entities.pine4(158.5, 280.167, 0));
		add(entities.pine4(154.063, 287.042, 0));
		add(entities.pine4(162.438, 285.167, 0));
		add(entities.pine4(170.875, 277, 0));
		add(entities.pine4(179.688, 279.083, 0));
		add(entities.pine4(168.688, 287.333, 0));
		add(entities.pine4(189.594, 277.583, 0));
		add(entities.pine4(182.906, 268.708, 0));
		add(entities.pine4(199.75, 280.5, 0));
		add(entities.pine4(210.688, 283.125, 0));
		add(entities.pine4(217.031, 278.042, 0));
		add(entities.pine4(191.813, 286.75, 0));
		add(entities.pine4(221.938, 279.833, 0));
		add(entities.pine4(220.813, 268.833, 0));
		add(entities.pine4(231, 283.375, 0));
		add(entities.pine4(239.688, 279, 0));
		add(entities.pine4(244.813, 284.417, 0));
		add(entities.pine4(252.063, 277.5, 0));
		add(entities.pine4(258.813, 281.75, 0));
		add(entities.pine4(266.969, 281, 0));
		add(entities.pine4(271, 276.875, 0));
		add(entities.pine4(280.656, 278.208, 0));
		add(entities.pine4(281.281, 265.042, 0));
		add(entities.pine4(283.563, 251.083, 0));
		add(entities.pine4(283.719, 262.583, 0));
		add(entities.pine4(277.156, 247.167, 0));
		add(entities.pine4(249.125, 245.333, 0));
		add(entities.pine4(239.938, 247.375, 0));
		add(entities.pine4(225.531, 250.458, 0));
		add(entities.pine4(207.656, 248.958, 0));
		add(entities.pine4(185.469, 246.208, 0));
		add(entities.pine4(176.281, 249.792, 0));
		add(entities.pine4(170.563, 245.667, 0));
		add(entities.pine4(159.094, 244.667, 0));
		add(entities.pine4(152.469, 251.458, 0));
		add(entities.pine4(137.188, 263.458, 0));
		add(entities.pine4(132.469, 246.375, 0));
		add(entities.pine4(126.75, 244.333, 0));
		add(entities.pine4(110.75, 244.375, 0));
		add(entities.pine4(113.875, 254.792, 0));
		add(entities.pine4(123.938, 257.542, 0));
		add(entities.pine4(112.625, 263.542, 0));
		add(entities.pine4(101.094, 251.792, 0));
		add(entities.pine4(94.875, 247.625, 0));
		add(entities.pine4(92.938, 256.583, 0));
		add(entities.pine4(83.281, 251.625, 0));
		add(entities.pine4(76.75, 245.792, 0));
		add(entities.pine4(65.094, 252.542, 0));
		add(entities.pine4(64.313, 260.875, 0));
		add(entities.pine4(59.344, 247.583, 0));
		add(entities.pine4(55.906, 234.333, 0));
		add(entities.pine4(50.656, 228.583, 0));
		add(entities.pine4(98.281, 223.542, 0));
		add(entities.pine4(94.281, 211.333, 0));
		add(entities.pine4(102.75, 205.375, 0));
		add(entities.pine4(112.531, 196.208, 0));
		add(entities.pine4(102.906, 184.958, 0));
		add(entities.pine4(116.25, 177.417, 0));
		add(entities.pine4(112.156, 168.917, 0));
		add(entities.pine4(119.688, 159.25, 0));
		add(entities.pine4(117.75, 155.083, 0));
		add(entities.pine4(131.406, 149.875, 0));
		add(entities.pine4(124.75, 138.792, 0));
		add(entities.pine4(140.031, 129.458, 0));
		add(entities.pine4(136.188, 119.917, 0));
		add(entities.pine4(152.656, 126.625, 0));
		add(entities.pine4(191.5, 147.25, 0));
		add(entities.pine4(196.781, 155.75, 0));
		add(entities.pine4(207.219, 151.25, 0));
		add(entities.pine4(214.844, 155.417, 0));
		add(entities.pine4(223.625, 163.625, 0));
		add(entities.pine4(222.188, 178.917, 0));
		add(entities.pine4(221.875, 189.375, 0));
		add(entities.pine4(239.125, 199.75, 0));
		add(entities.pine4(257.219, 184.625, 0));
		add(entities.pine4(268.719, 188.292, 0));
		add(entities.pine4(266.938, 195.625, 0));
		add(entities.pine4(274.531, 218.417, 0));
		add(entities.pine4(260.531, 209.667, 0));
		add(entities.pine4(249.063, 206.667, 0));
		add(entities.pine4(246, 187.958, 0));
		add(entities.pine4(229.438, 173.625, 0));
		add(entities.pine4(213.625, 165.917, 0));
		add(entities.pine4(199.969, 174.583, 0));
		add(entities.pine4(202.438, 192.417, 0));
		add(entities.pine4(189.531, 188.75, 0));
		add(entities.pine4(185.063, 183.375, 0));
		add(entities.pine4(173.969, 189.292, 0));
		add(entities.pine4(172.875, 172.458, 0));
		add(entities.pine4(161.25, 171.458, 0));
		add(entities.pine4(161.781, 154.708, 0));
		add(entities.pine4(147.156, 150.542, 0));
		add(entities.pine4(153.156, 140.333, 0));
		add(entities.pine4(151, 98.167, 0));
		add(entities.pine4(153.656, 89.417, 0));
		add(entities.pine4(153.438, 74.458, 0));
		add(entities.pine4(152.469, 45.875, 0));
		add(entities.pine4(203.844, 30.333, 0));
		add(entities.pine4(231.688, 10, 0));
		add(entities.pine4(242.375, 8.083, 0));
		add(entities.pine4(253.25, 4.417, 0));
		add(entities.pine4(256.594, 9.125, 0));
		add(entities.pine4(261.719, 4.792, 0));
		add(entities.pine4(272.844, 6.125, 0));
		add(entities.pine4(282.625, 13.542, 0));
		add(entities.pine4(284.469, 36.125, 0));
		add(entities.pine4(268, 42.708, 0));
		add(entities.pine4(274.188, 58.292, 0));
		add(entities.pine4(282.125, 58.708, 0));
		add(entities.pine4(276.75, 68.583, 0));
		add(entities.pine4(267.281, 72.125, 0));
		add(entities.pine4(254.344, 72.083, 0));
		add(entities.pine4(258.094, 59.708, 0));
		add(entities.pine4(232.25, 68.667, 0));
		add(entities.pine4(232, 59.125, 0));
		add(entities.pine4(218.844, 59.083, 0));
		add(entities.pine4(203.969, 57.625, 0));
		add(entities.pine4(189.125, 68.583, 0));
		add(entities.pine4(197.781, 71.458, 0));
		add(entities.pine4(182.813, 70.125, 0));
		add(entities.pine4(182.219, 80.083, 0));
		add(entities.pine4(158.438, 84.708, 0));
		add(entities.pine4(167.156, 68.083, 0));
		add(entities.pine4(172.5, 49.167, 0));
		add(entities.pine4(276.156, 8.875, 0));
		add(entities.pine4(285.594, 23.5, 0));
		add(entities.pine4(305.531, 6.208, 0));
		add(entities.pine4(311.688, 18.875, 0));
		add(entities.pine4(304.844, 25.708, 0));
		add(entities.pine4(310.125, 28.167, 0));
		add(entities.pine4(302.406, 15.333, 0));
		add(entities.pine4(298.875, 18.875, 0));
		add(entities.pine4(313.813, 34, 0));
		//add(entities.pine4(301.938, 54.458, 0));
		add(entities.pine4(330.125, 21, 0));
		add(entities.pine4(330.188, 9.5, 0));
		add(entities.pine4(346.406, 23.417, 0));
		add(entities.pine4(335.063, 34.833, 0));
		add(entities.pine4(344.188, 58.417, 0));
		add(entities.pine4(333.375, 58.208, 0));
		add(entities.pine4(333.781, 69.25, 0));
		//add(entities.pine4(328.125, 76.25, 0));
		add(entities.pine4(330.125, 97.917, 0));
		add(entities.pine4(338.313, 108.292, 0));
		add(entities.pine4(344.688, 117.333, 0));
		add(entities.pine4(328.406, 144.792, 0));
		add(entities.pine4(329.219, 163.792, 0));
		add(entities.pine4(338.719, 166.083, 0));
		add(entities.pine4(332.375, 173.292, 0));
		add(entities.pine4(328.031, 191.083, 0));
		add(entities.pine4(328.75, 206.5, 0));
		add(entities.pine4(328.594, 218.708, 0));
		add(entities.pine4(334.5, 231.375, 0));
		add(entities.pine4(337.188, 245.792, 0));
		add(entities.pine4(344.375, 246.167, 0));
		add(entities.pine4(348.188, 252.333, 0));
		add(entities.pine4(350.438, 261.292, 0));
		add(entities.pine4(337.469, 267.958, 0));
		add(entities.pine4(343.5, 269.042, 0));
		add(entities.pine4(332.906, 259.833, 0));
		add(entities.pine4(333.375, 249.958, 0));
		add(entities.pine4(330.281, 264.75, 0));
		add(entities.pine4(338.031, 279.875, 0));
		add(entities.pine4(345.219, 281.625, 0));
		add(entities.pine4(347.656, 276.917, 0));
		add(entities.pine4(340.875, 286.625, 0));
		add(entities.pine4(330.969, 286.625, 0));
		add(entities.pine4(330.219, 276.083, 0));
		add(entities.pine4(315.375, 278.417, 0));
		add(entities.pine4(312.344, 286.917, 0));
		add(entities.pine4(302.625, 285.625, 0));
		add(entities.pine4(302, 268.375, 0));
		add(entities.pine4(312.156, 263.75, 0));
		add(entities.pine4(315.25, 258.625, 0));
		add(entities.pine4(305.531, 247.75, 0));
		add(entities.pine4(301.688, 251.542, 0));
		add(entities.pine4(311.875, 249.667, 0));
		add(entities.pine4(307.75, 256.833, 0));
		add(entities.pine4(308.094, 251.042, 0));
		add(entities.pine4(245.719, 263.292, 0));
		add(entities.pine4(233.906, 256.542, 0));
		add(entities.pine4(210.75, 262.583, 0));
		add(entities.pine4(199.688, 267.792, 0));
		add(entities.pine4(188.656, 255.333, 0));
		add(entities.pine4(162.75, 253.958, 0));
		add(entities.pine4(140.063, 249.458, 0));
		add(entities.pine4(105, 283.375, 0));
		add(entities.pine4(88.719, 283.875, 0));
		add(entities.pine4(63.125, 283.083, 0));
		add(entities.pine4(43.594, 260.792, 0));
		add(entities.pine4(46.875, 255.417, 0));
		add(entities.pine4(47.281, 237.417, 0));
		add(entities.pine3(165.219, 69.875, 0));
		add(entities.pine3(178.781, 58.375, 0));
		add(entities.pine3(152.625, 70.542, 0));
		add(entities.pine3(155.75, 74.292, 0));
		add(entities.pine3(148.75, 74.667, 0));
		add(entities.pine3(145.031, 68.333, 0));
		add(entities.pine3(136.375, 70.792, 0));
		add(entities.pine3(137.188, 77.417, 0));
		add(entities.pine3(123.5, 80.833, 0));
		add(entities.pine3(121.188, 79, 0));
		add(entities.pine3(113.313, 46.875, 0));
		add(entities.pine3(111.281, 42.75, 0));
		add(entities.pine3(113.531, 33.958, 0));
		add(entities.pine3(115.5, 26.083, 0));
		add(entities.pine3(205, 34.542, 0));
		add(entities.pine3(229.25, 27.792, 0));
		add(entities.pine3(238.219, 5.125, 0));
		add(entities.pine3(240.531, 10.083, 0));
		add(entities.pine3(251.344, 5.333, 0));
		add(entities.pine3(258.094, 5.958, 0));
		add(entities.pine3(259.75, 2.417, 0));
		add(entities.pine3(271.531, 1.667, 0));
		add(entities.pine3(278.938, 8.042, 0));
		add(entities.pine3(283.938, 16.458, 0));
		add(entities.pine3(285.719, 39.25, 0));
		add(entities.pine3(283.438, 51.083, 0));
		add(entities.pine3(280.406, 59.542, 0));
		add(entities.pine3(272.375, 59.167, 0));
		add(entities.pine3(261.031, 56.083, 0));
		add(entities.pine3(267.094, 39.25, 0));
		add(entities.pine3(266.531, 48.667, 0));
		add(entities.pine3(248.781, 49.542, 0));
		add(entities.pine3(240.781, 58.375, 0));
		add(entities.pine3(229.938, 57.292, 0));
		add(entities.pine3(225.688, 49.833, 0));
		add(entities.pine3(216.25, 56.833, 0));
		add(entities.pine3(201.938, 59.5, 0));
		add(entities.pine3(203.813, 49.958, 0));
		add(entities.pine3(191.656, 46.583, 0));
		add(entities.pine3(177.875, 42.5, 0));
		add(entities.pine3(150.375, 46.458, 0));
		add(entities.pine3(152.594, 51.125, 0));
		add(entities.pine3(140.75, 59.417, 0));
		add(entities.pine3(141.969, 74.167, 0));
		add(entities.pine3(127.344, 70.5, 0));
		add(entities.pine3(131.219, 5.375, 0));
		add(entities.pine3(124.281, 8.625, 0));
		add(entities.pine3(120.938, 3.708, 0));
		add(entities.pine3(116.719, 13.375, 0));
		add(entities.pine3(126.688, 1.542, 0));
		add(entities.pine3(132.656, 0.417, 0));
		add(entities.pine3(116.75, 4.333, 0));
		add(entities.pine3(111.813, 15.083, 0));
		add(entities.pine3(105.094, 10.375, 0));
		add(entities.pine3(99.25, 8.583, 0));
		add(entities.pine3(107.625, 3.667, 0));
		add(entities.pine3(92.875, 11.375, 0));
		add(entities.pine3(92.438, 27.875, 0));
		add(entities.pine3(86.375, 40.625, 0));
		add(entities.pine3(85.719, 49.625, 0));
		add(entities.pine3(74.781, 41.708, 0));
		add(entities.pine3(77.469, 32.5, 0));
		add(entities.pine3(68, 32.375, 0));
		add(entities.pine3(65.094, 38.417, 0));
		add(entities.pine3(52.781, 37.292, 0));
		add(entities.pine3(84.844, 0.708, 0));
		add(entities.pine3(85.844, 2.417, 0));
		add(entities.pine3(78.094, 8.25, 0));
		add(entities.pine3(75.156, 3, 0));
		add(entities.pine3(72.906, 7.75, 0));
		add(entities.pine3(73.875, 16.917, 0));
		add(entities.pine3(77.719, 19.208, 0));
		add(entities.pine3(76.719, 26, 0));
		add(entities.pine3(69.719, 19.542, 0));
		add(entities.pine3(53.25, 25.583, 0));
		add(entities.pine3(49.375, 26.25, 0));
		add(entities.pine3(51.469, 32.125, 0));
		add(entities.pine3(47.906, 36.208, 0));
		add(entities.pine3(50.813, 39.667, 0));
		add(entities.pine3(52.5, 61.833, 0));
		add(entities.pine3(33.219, 60.667, 0));
		add(entities.pine3(27.469, 57.5, 0));
		add(entities.pine3(16, 50.917, 0));
		add(entities.pine3(14.156, 76.917, 0));
		add(entities.pine3(3.375, 54.208, 0));
		add(entities.pine3(3.375, 44.75, 0));
		add(entities.pine3(1.688, 9.208, 0));
		add(entities.pine3(5.063, 21.792, 0));
		add(entities.pine3(4.438, 37.708, 0));
		add(entities.pine3(8.438, 44.792, 0));
		add(entities.pine3(16.031, 41.417, 0));
		add(entities.pine3(26.281, 44.333, 0));
		add(entities.pine3(26.813, 67.333, 0));
		add(entities.pine3(33.531, 80.75, 0));
		add(entities.pine3(46.938, 85.917, 0));
		add(entities.pine3(67.25, 81.542, 0));
		add(entities.pine5(79.09375, 89.5, 0));
		add(entities.pine3(75, 88.875, 0));
		add(entities.pine3(86.063, 90.292, 0));
		add(entities.pine3(93.875, 94.042, 0));
		add(entities.pine3(102.906, 102.958, 0));
		add(entities.pine3(109.688, 95.375, 0));
		add(entities.pine3(120.813, 93.875, 0));
		add(entities.pine3(126.969, 97.75, 0));
		add(entities.pine3(152.75, 90.333, 0));
		add(entities.pine3(150.219, 120.333, 0));
		add(entities.pine3(147.688, 137.708, 0));
		add(entities.pine3(138.938, 130.5, 0));
		add(entities.pine3(118.906, 141.5, 0));
		add(entities.pine3(105.938, 145.208, 0));
		add(entities.pine3(90.469, 146.792, 0));
		add(entities.pine3(74.688, 149.833, 0));
		add(entities.pine3(63.969, 154.75, 0));
		add(entities.pine3(54.688, 152.458, 0));
		add(entities.pine3(45.375, 142.125, 0));
		add(entities.pine3(38.969, 133.25, 0));
		add(entities.pine3(36.031, 113.167, 0));
		add(entities.pine3(37.813, 106.375, 0));
		add(entities.pine3(22.25, 125.333, 0));
		add(entities.pine3(17.219, 120.042, 0));
		add(entities.pine3(21.813, 134.333, 0));
		add(entities.pine3(20.906, 149.125, 0));
		add(entities.pine3(15.125, 152.792, 0));
		add(entities.pine3(9.844, 142.625, 0));
		add(entities.pine3(5.219, 133.958, 0));
		add(entities.pine3(5.906, 112.833, 0));
		add(entities.pine3(16.375, 127.042, 0));
		add(entities.pine3(12.5, 129.667, 0));
		add(entities.pine3(1.25, 140.958, 0));
		add(entities.pine3(45.219, 155.625, 0));
		add(entities.pine3(88.813, 159.875, 0));
		add(entities.pine3(97.406, 183.833, 0));
		add(entities.pine3(110.906, 169.75, 0));
		add(entities.pine3(116.625, 155.75, 0));
		add(entities.pine3(125.688, 148.958, 0));
		add(entities.pine3(143.5, 146.292, 0));
		add(entities.pine3(157.781, 143.958, 0));
		add(entities.pine3(208.281, 91.125, 0));
		add(entities.pine3(188.25, 69.917, 0));
		add(entities.pine3(209.281, 75.75, 0));
		add(entities.pine3(222.594, 69.792, 0));
		add(entities.pine3(236.656, 67.875, 0));
		add(entities.pine3(229.031, 79.792, 0));
		add(entities.pine3(242.25, 80.792, 0));
		add(entities.pine3(251.406, 89.667, 0));
		add(entities.pine3(255.594, 84.833, 0));
		add(entities.pine3(256.938, 87.708, 0));
		add(entities.pine3(260, 94.875, 0));
		add(entities.pine3(269.188, 96.833, 0));
		add(entities.pine3(271, 105.667, 0));
		add(entities.pine3(273.281, 95.042, 0));
		add(entities.pine3(272.594, 121.875, 0));
		add(entities.pine3(270.469, 130.792, 0));
		add(entities.pine3(270.438, 144.917, 0));
		add(entities.pine3(273.094, 136.875, 0));
		add(entities.pine3(257.313, 151.167, 0));
		add(entities.pine3(248.406, 142.75, 0));
		add(entities.pine3(243.906, 127.458, 0));
		add(entities.pine3(234.063, 131.208, 0));
		add(entities.pine3(227.844, 127.792, 0));
		add(entities.pine3(224, 124.042, 0));
		add(entities.pine3(222.5, 111.542, 0));
		add(entities.pine3(229.938, 102.792, 0));
		add(entities.pine3(231.656, 93.083, 0));
		add(entities.pine3(238.875, 90.917, 0));
		add(entities.pine3(241.906, 86.708, 0));
		add(entities.pine3(225.25, 92.083, 0));
		add(entities.pine3(214.031, 101.083, 0));
		add(entities.pine3(214.594, 108.917, 0));
		add(entities.pine3(216.063, 103.75, 0));
		add(entities.pine3(212.656, 120.125, 0));
		add(entities.pine3(214.75, 127.375, 0));
		add(entities.pine3(226.594, 139.958, 0));
		add(entities.pine3(230.906, 147.208, 0));
		add(entities.pine3(222.344, 148.125, 0));
		add(entities.pine3(219.844, 133.583, 0));
		add(entities.pine3(210.688, 133.875, 0));
		add(entities.pine3(233.813, 148.792, 0));
		add(entities.pine3(227.875, 151.375, 0));
		add(entities.pine3(228.906, 140.5, 0));
		add(entities.pine3(255.563, 168.708, 0));
		add(entities.pine3(262.594, 157, 0));
		add(entities.pine3(272.688, 150.25, 0));
		add(entities.pine3(274.688, 157.333, 0));
		add(entities.pine3(278.875, 160.875, 0));
		add(entities.pine3(281.313, 173.542, 0));
		add(entities.pine3(285.656, 191.25, 0));
		add(entities.pine3(274.344, 188.542, 0));
		add(entities.pine3(267.656, 194.792, 0));
		add(entities.pine3(262.313, 190.125, 0));
		add(entities.pine3(255.719, 191, 0));
		add(entities.pine3(244.625, 186.75, 0));
		add(entities.pine3(241.813, 178.542, 0));
		add(entities.pine3(245.438, 168.042, 0));
		add(entities.pine3(243.031, 161.458, 0));
		add(entities.pine3(236.875, 163.125, 0));
		add(entities.pine3(222.625, 164.875, 0));
		add(entities.pine3(222.813, 179.833, 0));
		add(entities.pine3(230.156, 172.625, 0));
		add(entities.pine3(210.719, 171.375, 0));
		add(entities.pine3(200.156, 164.75, 0));
		add(entities.pine3(206.188, 150, 0));
		add(entities.pine3(213, 139.083, 0));
		add(entities.pine3(170.375, 156.792, 0));
		add(entities.pine3(180.406, 162, 0));
		add(entities.pine3(176.75, 172.042, 0));
		add(entities.pine3(180.125, 184.125, 0));
		add(entities.pine3(193.781, 199, 0));
		add(entities.pine3(204.531, 198.792, 0));
		add(entities.pine3(207.313, 210.25, 0));
		add(entities.pine3(207.438, 230.208, 0));
		add(entities.pine3(192.938, 230.417, 0));
		add(entities.pine3(171.063, 227.125, 0));
		add(entities.pine3(173.844, 202.917, 0));
		add(entities.pine3(174.781, 190.292, 0));
		add(entities.pine3(160.469, 172.208, 0));
		add(entities.pine3(160.688, 155.917, 0));
		add(entities.pine3(146, 149.5, 0));
		add(entities.pine3(125.5, 137.833, 0));
		add(entities.pine3(95.219, 135.417, 0));
		add(entities.pine3(81.719, 110.75, 0));
		add(entities.pine3(71.219, 104.167, 0));
		add(entities.pine3(56.406, 100.625, 0));
		add(entities.pine3(54.844, 116.125, 0));
		add(entities.pine3(64.875, 123, 0));
		add(entities.pine3(61.375, 137.208, 0));
		add(entities.pine3(59.563, 151.25, 0));
		add(entities.pine3(23.469, 141.25, 0));
		add(entities.pine3(42.188, 202.458, 0));
		add(entities.pine3(38.469, 203.417, 0));
		add(entities.pine3(39.813, 210.625, 0));
		add(entities.pine3(41.906, 220.583, 0));
		add(entities.pine3(10.219, 225.708, 0));
		add(entities.pine3(13.219, 247.375, 0));
		add(entities.pine3(24.125, 247.875, 0));
		add(entities.pine3(19.438, 262.333, 0));
		add(entities.pine3(13.594, 268.875, 0));
		add(entities.pine3(7.219, 262.333, 0));
		add(entities.pine3(22.344, 258.208, 0));
		add(entities.pine3(14.469, 233.458, 0));
		add(entities.pine3(20, 247.375, 0));
		add(entities.pine3(9.406, 257.5, 0));
		add(entities.pine3(16.219, 286.917, 0));
		add(entities.pine3(9.531, 276.208, 0));
		add(entities.pine3(14.313, 283.417, 0));
		add(entities.pine3(2, 279.333, 0));
		add(entities.pine3(48.25, 264.542, 0));
		add(entities.pine3(50.469, 284.458, 0));
		add(entities.pine3(44.813, 281.292, 0));
		add(entities.pine3(63.906, 284.625, 0));
		add(entities.pine3(73.031, 275.917, 0));
		add(entities.pine3(81.125, 282.875, 0));
		add(entities.pine3(91.469, 277.958, 0));
		add(entities.pine3(98.875, 268.667, 0));
		add(entities.pine3(107.625, 265.083, 0));
		add(entities.pine3(115.344, 277.708, 0));
		add(entities.pine3(116.125, 284.25, 0));
		add(entities.pine3(122.594, 284, 0));
		add(entities.pine3(106.875, 282.167, 0));
		add(entities.pine3(91.438, 284.958, 0));
		add(entities.pine3(80.188, 285.25, 0));
		add(entities.pine3(79.281, 276.25, 0));
		add(entities.pine3(69.75, 282.292, 0));
		add(entities.pine3(56.781, 283.167, 0));
		add(entities.pine3(61.344, 267.583, 0));
		add(entities.pine3(66, 253.667, 0));
		add(entities.pine3(57.219, 228.792, 0));
		add(entities.pine3(57.438, 222.667, 0));
		add(entities.pine3(46.969, 218.583, 0));
		add(entities.pine3(49.563, 227.208, 0));
		add(entities.pine3(48.031, 236.5, 0));
		add(entities.pine3(75, 230.333, 0));
		add(entities.pine3(91.156, 222.583, 0));
		add(entities.pine3(97.656, 224.375, 0));
		add(entities.pine3(109.375, 219.625, 0));
		add(entities.pine3(111.563, 195.125, 0));
		add(entities.pine3(149.594, 170.667, 0));
		add(entities.pine3(145.188, 163.458, 0));
		add(entities.pine3(185.031, 177.333, 0));
		add(entities.pine3(188.531, 189.417, 0));
		add(entities.pine3(176.125, 214.292, 0));
		add(entities.pine3(180.719, 220.458, 0));
		add(entities.pine3(137.25, 247.292, 0));
		add(entities.pine3(123.219, 258.625, 0));
		add(entities.pine3(129.125, 267.583, 0));
		add(entities.pine3(120.469, 285.292, 0));
		add(entities.pine3(130.813, 285.667, 0));
		add(entities.pine3(131.219, 277.5, 0));
		add(entities.pine3(142.031, 279.25, 0));
		add(entities.pine3(147.031, 264.292, 0));
		add(entities.pine3(160.688, 259.208, 0));
		add(entities.pine3(159.313, 281.5, 0));
		add(entities.pine3(161.625, 286.042, 0));
		add(entities.pine3(156.969, 285.25, 0));
		add(entities.pine3(171.906, 277.958, 0));
		add(entities.pine3(181.438, 267.208, 0));
		add(entities.pine3(178.781, 280.25, 0));
		add(entities.pine3(188.563, 276.625, 0));
		add(entities.pine3(189.125, 284.208, 0));
		add(entities.pine3(200.563, 281.292, 0));
		add(entities.pine3(206.313, 283.958, 0));
		add(entities.pine3(212.563, 276.542, 0));
		add(entities.pine3(220.781, 281.167, 0));
		add(entities.pine3(230.031, 282, 0));
		add(entities.pine3(240.375, 279.583, 0));
		add(entities.pine3(248.531, 284.083, 0));
		add(entities.pine3(264.594, 276.583, 0));
		add(entities.pine3(272.031, 277.958, 0));
		add(entities.pine3(281.5, 284.125, 0));
		add(entities.pine3(279.906, 281.708, 0));
		add(entities.pine3(302, 277.833, 0));
		add(entities.pine3(299.688, 285.75, 0));
		add(entities.pine3(312.906, 279.167, 0));
		add(entities.pine3(311.219, 285.5, 0));
		add(entities.pine3(338.625, 278.792, 0));
		add(entities.pine3(346.125, 268.667, 0));
		add(entities.pine3(338.063, 269, 0));
		add(entities.pine3(332.094, 260.583, 0));
		add(entities.pine3(332.438, 267, 0));
		add(entities.pine3(345.844, 282.708, 0));
		add(entities.pine3(349.031, 286.583, 0));
		add(entities.pine3(341.813, 287.333, 0));
		add(entities.pine3(334.094, 285.833, 0));
		add(entities.pine3(327.875, 284.083, 0));
		add(entities.pine3(347.625, 261.375, 0));
		add(entities.pine3(349.781, 269.042, 0));
		add(entities.pine3(351.063, 260.083, 0));
		add(entities.pine3(348.969, 253.167, 0));
		add(entities.pine3(340.531, 250.375, 0));
		add(entities.pine3(337.969, 246.708, 0));
		add(entities.pine3(335, 245.375, 0));
		add(entities.pine3(332.688, 250.875, 0));
		add(entities.pine3(350.594, 231.667, 0));
		add(entities.pine3(332.5, 230.167, 0));
		add(entities.pine3(330.156, 214.5, 0));
		add(entities.pine3(333.719, 209.958, 0));
		add(entities.pine3(335.094, 227, 0));
		add(entities.pine3(329.156, 192.208, 0));
		add(entities.pine3(333.594, 194.792, 0));
		add(entities.pine3(336.719, 185.083, 0));
		add(entities.pine3(332.938, 174.667, 0));
		add(entities.pine3(330.031, 152.375, 0));
		add(entities.pine3(333.75, 141.75, 0));
		add(entities.pine3(336.594, 132.5, 0));
		add(entities.pine3(343.781, 116.5, 0));
		add(entities.pine3(339.219, 107.542, 0));
		add(entities.pine3(328.563, 108, 0));
		add(entities.pine3(332.688, 70.25, 0));
		add(entities.pine3(340.344, 59.333, 0));
		add(entities.pine3(335.344, 60, 0));
		add(entities.pine3(330.563, 57.375, 0));
		add(entities.pine3(334.094, 50, 0));
		add(entities.pine3(334.219, 35.958, 0));
		add(entities.pine3(343.125, 24.375, 0));
		add(entities.pine3(328.594, 17.583, 0));
		add(entities.pine3(343.125, 4.667, 0));
		add(entities.pine3(350.594, 15.958, 0));
		add(entities.pine3(311.75, 8.375, 0));
		add(entities.pine3(304.406, 7.958, 0));
		add(entities.pine3(306.563, 12.625, 0));
		add(entities.pine3(303.5, 17.708, 0));
		add(entities.pine3(303.875, 26.542, 0));
		add(entities.pine3(311.375, 29.375, 0));
		add(entities.pine3(310.844, 19.917, 0));
		add(entities.pine3(314.094, 13.75, 0));
		add(entities.pine3(312.781, 35.208, 0));
		add(entities.pine3(299.406, 48.5, 0));
		add(entities.pine3(310.531, 71.125, 0));
		add(entities.pine3(312.469, 77.542, 0));
		add(entities.pine3(306, 86.083, 0));
		add(entities.pine3(300.594, 86.292, 0));
		add(entities.pine3(303.969, 94.167, 0));
		add(entities.pine3(313.25, 92.833, 0));
		add(entities.pine3(306.688, 105.167, 0));
		add(entities.pine3(303.813, 114.458, 0));
		add(entities.pine3(308.125, 118.25, 0));
		add(entities.pine3(314.313, 134.417, 0));
		add(entities.pine3(305.188, 131.958, 0));
		add(entities.pine3(305.344, 153.042, 0));
		add(entities.pine3(307.531, 166.75, 0));
		add(entities.pine3(302.063, 161.042, 0));
		add(entities.pine3(299.563, 175.667, 0));
		add(entities.pine3(306.188, 182.917, 0));
		add(entities.pine3(311.188, 192.667, 0));
		add(entities.pine3(308.594, 209.25, 0));
		add(entities.pine3(306.688, 224.625, 0));
		add(entities.pine3(301.438, 226.25, 0));
		add(entities.pine3(306.875, 246.042, 0));
		add(entities.pine3(306.719, 257.583, 0));
		add(entities.pine3(302.438, 252.542, 0));
		add(entities.pine3(309.344, 266.208, 0));
		add(entities.pine3(299.688, 263.292, 0));
		add(entities.pine3(282.938, 261.333, 0));
		add(entities.pine3(277.125, 263.75, 0));
		add(entities.pine3(277.125, 263.75, 0));
		add(entities.pine3(245, 265.458, 0));
		add(entities.pine3(238.813, 248.5, 0));
		add(entities.pine3(226.594, 251.75, 0));
		add(entities.pine3(214.625, 245.167, 0));
		add(entities.pine3(209.656, 263.458, 0));
		add(entities.pine3(198.969, 254.917, 0));
		add(entities.pine3(187.781, 256.417, 0));
		add(entities.pine3(181.844, 250, 0));
		add(entities.pine3(169.781, 244.375, 0));
		add(entities.pine3(158.344, 245.25, 0));
		add(entities.pine3(146.906, 231.042, 0));
		add(entities.pine3(141.625, 220.5, 0));
		add(entities.pine3(124.625, 224.25, 0));
		add(entities.pine3(138.344, 178.25, 0));
		add(entities.pine3(198.75, 175.5, 0));
		add(entities.pine3(219.063, 141.667, 0));
		add(entities.pine3(266.25, 26.958, 0));
		add(entities.pine3(265.688, 11.083, 0));
		add(entities.pine3(273.406, 0.417, 0));
		add(entities.pine3(275.063, 9.958, 0));
		add(entities.pine3(272.063, 29.917, 0));
		add(entities.pine3(273.781, 39.583, 0));
		add(entities.pine3(272.719, 53, 0));
		add(entities.pine3(310.594, 158.167, 0));
		add(entities.pine3(310.094, 174.083, 0));
		add(entities.pine3(313.344, 213.375, 0));
		add(entities.pine3(311.75, 258.917, 0));
		add(entities.pine3(191.25, 54.292, 0));
		add(entities.pine3(197.969, 59.417, 0));
		add(entities.tree3(147.281, 2.083));
		add(entities.tree3(125.125, 7.5));
		add(entities.tree3(115.906, 5.333));
		add(entities.tree3(96.875, 7.833));
		add(entities.tree3(93, 20.708));
		add(entities.tree3(84.688, 24.792));
		add(entities.tree3(91.219, 2.708));
		add(entities.tree3(72.75, 13.333));
		add(entities.tree3(75.656, 18.417));
		add(entities.tree3(69.031, 27.208));
		add(entities.tree3(54.875, 23.875));
		add(entities.tree3(55.406, 40.417));
		add(entities.tree3(52.406, 48.583));
		add(entities.tree3(60.969, 47.708));
		add(entities.tree3(28.625, 58.208));
		add(entities.tree3(13.906, 52.458));
		add(entities.tree3(12.781, 77.667));
		add(entities.tree3(9.344, 47.125));
		add(entities.tree3(5.656, 29));
		add(entities.tree3(1.938, 12.792));
		add(entities.tree3(1.781, 41.125));
		add(entities.tree3(32.094, 77.542));
		add(entities.tree3(19.281, 76.375));
		add(entities.tree3(28.219, 65.833));
		add(entities.tree3(25.906, 62.875));
		add(entities.tree3(33.813, 67.083));
		add(entities.tree3(49.031, 71.833));
		add(entities.tree3(62.969, 72.167));
		add(entities.tree3(76.906, 90.083));
		add(entities.tree3(98.969, 98.875));
		add(entities.tree3(118.594, 94.083));
		add(entities.tree3(125.625, 96.292));
		add(entities.tree3(144.969, 110.542));
		add(entities.tree3(146.813, 86.125));
		add(entities.tree3(145.469, 60));
		add(entities.tree3(191, 47.667));
		add(entities.tree3(211.531, 48.042));
		add(entities.tree3(216.281, 17.917));
		add(entities.tree3(268.719, 14.458));
		add(entities.tree3(245.969, 19.583));
		add(entities.tree3(261.594, 41));
		add(entities.tree3(285.031, 18.583));
		add(entities.tree3(281.375, 9.542));
		add(entities.tree3(298.969, 5.875));
		add(entities.tree3(309.531, 1.5));
		add(entities.tree3(306.219, 20.875));
		add(entities.tree3(314.531, 36.833));
		add(entities.tree3(302.438, 94.792));
		add(entities.tree3(299.031, 103.417));
		add(entities.tree3(315.063, 118.292));
		add(entities.tree3(306.469, 125.042));
		add(entities.tree3(299.719, 142.375));
		add(entities.tree3(309.594, 159.042));
		add(entities.tree3(304.406, 176.167));
		add(entities.tree3(314.063, 209.333));
		add(entities.tree3(303.781, 231.125));
		add(entities.tree3(310.938, 250.333));
		add(entities.tree3(310.125, 268));
		add(entities.tree3(310, 286.542));
		add(entities.tree3(304.875, 277.333));
		add(entities.tree3(344.969, 285.75));
		add(entities.tree3(347.438, 254.208));
		add(entities.tree3(342.281, 245.375));
		add(entities.tree3(334.313, 248.458));
		add(entities.tree3(334.094, 222.417));
		add(entities.tree3(331.875, 201.042));
		add(entities.tree3(345.063, 203.167));
		add(entities.tree3(337.656, 194.792));
		add(entities.tree3(341.063, 172.792));
		add(entities.tree3(337.313, 163.833));
		add(entities.tree3(332.531, 147.458));
		add(entities.tree3(351.094, 119.875));
		add(entities.tree3(343.438, 109.458));
		add(entities.tree3(331.375, 84.792));
		add(entities.tree3(348.188, 72.208));
		add(entities.tree3(333.281, 51.917));
		add(entities.tree3(343.438, 60));
		add(entities.tree3(333.031, 34.042));
		add(entities.tree3(349.813, 17.125));
		add(entities.tree3(331.75, 8.792));
		add(entities.tree3(346.344, 9.667));
		add(entities.tree3(275.219, 59.375));
		add(entities.tree3(274.188, 80));
		add(entities.tree3(271.219, 99.208));
		add(entities.tree3(282.219, 125.833));
		add(entities.tree3(281.031, 146.25));
		add(entities.tree3(283.688, 180.292));
		add(entities.tree3(299.344, 199.375));
		add(entities.tree3(278.969, 280.25));
		add(entities.tree3(273.594, 219.25));
		add(entities.tree3(273.688, 194.542));
		add(entities.tree3(248.75, 185.208));
		add(entities.tree3(236.813, 214.083));
		add(entities.tree3(234.531, 257.208));
		add(entities.tree3(227.938, 277.542));
		add(entities.tree3(202, 278.417));
		add(entities.tree3(180.5, 280.708));
		add(entities.tree3(173.656, 268.875));
		add(entities.tree3(152.75, 275.917));
		add(entities.tree3(129.25, 261.292));
		add(entities.tree3(118.688, 280.708));
		add(entities.tree3(109.688, 268.625));
		add(entities.tree3(90.5, 276.125));
		add(entities.tree3(73, 268.458));
		add(entities.tree3(49.25, 268.34));
		add(entities.tree3(48.063, 279.042));
		add(entities.tree3(22.063, 233.375));
		add(entities.tree3(4.156, 224.292));
		add(entities.tree3(15.188, 280.458));
		add(entities.tree3(6.969, 265.75));
		add(entities.tree3(52.563, 230.458));
		add(entities.tree3(79.875, 217.5));
		add(entities.tree3(89.594, 190.792));
		add(entities.tree3(95.563, 171.208));
		add(entities.tree3(66.313, 145.042));
		add(entities.tree3(42.438, 133.958));
		add(entities.tree3(21.594, 128.375));
		add(entities.tree3(14.281, 119.708));
		add(entities.tree3(6.281, 140.333));
		add(entities.tree3(38.906, 4.75));
		add(entities.tree3(18.813, 18));
		add(entities.tree3(152.125, 141.75));
		add(entities.tree3(200.25, 76.667));
		add(entities.tree3(227.719, 104.042));
		add(entities.tree3(244.188, 142.875));
		add(entities.tree3(243.781, 151.792));
		add(entities.tree3(228, 142.125));
		add(entities.tree3(221.75, 134));
		add(entities.tree3(270.594, 133.792));
		add(entities.tree3(253.625, 130.625));
		add(entities.tree3(248.375, 125.833));
		add(entities.tree3(255.938, 90.833));
		add(entities.tree3(237.563, 92.75));
		add(entities.tree3(227.719, 91));
		add(entities.tree3(151.063, 174));
		add(entities.tree3(113.813, 215.167));
		add(entities.tree3(103.938, 247.542));
		add(entities.tree3(99.563, 257.875));
		add(entities.tree3(76, 250.375));
		add(entities.tree3(58.25, 249.75));
		add(entities.tree3(114.594, 255.958));
		add(entities.tree3(156.219, 261.667));
		add(entities.tree3(195.375, 245.083));
		add(entities.tree5(69.406, 74.875, 1));
		add(entities.tree5(51.875, 75.458, 1));
		add(entities.tree5(37.563, 72.333, 0));
		add(entities.tree5(27.5, 42.25, 0));
		add(entities.tree5(39.563, 35.958, 1));
		add(entities.tree5(51.188, 11.208, 0));
		add(entities.tree5(22.969, 14.25, 0));
		add(entities.tree5(86.563, 15.25, 0));
		add(entities.tree5(79.938, 43.542, 1));
		add(entities.tree5(89.156, 29.458, 1));
		add(entities.tree5(70.438, 35.625, 0));
		add(entities.tree5(116.938, 9.292, 0));
		add(entities.tree5(129, 40.125, 0));
		add(entities.tree5(133.781, 48.5, 0));
		add(entities.tree5(150.156, 81.917, 0));
		add(entities.tree5(137.71875, 145, 0));
		add(entities.tree5(117.25, 137.875, 1));
		add(entities.tree5(79.469, 112.75, 1));
		add(entities.tree5(54.281, 105.25, 0));
		add(entities.tree5(34.281, 110.917, 0));
		add(entities.tree5(36.781, 135.333, 0));
		add(entities.tree5(55.094, 135.042, 1));
		add(entities.tree5(49.125, 152, 0));
		add(entities.tree5(43.813, 153.833, 0));
		add(entities.tree5(32.531, 124.417, 1));
		add(entities.tree5(44.563, 222.625, 0));
		add(entities.tree5(54.719, 230.417, 1));
		add(entities.tree5(48.656, 246.917, 0));
		add(entities.tree5(59.063, 284.292, 0));
		add(entities.tree5(72.438, 284.833, 0));
		add(entities.tree5(95.563, 284.167, 0));
		add(entities.tree5(105.906, 260.833, 0));
		add(entities.tree5(148.063, 280.417, 1));
		add(entities.tree5(170.125, 283.083, 1));
		add(entities.tree5(173.906, 277.042, 0));
		add(entities.tree5(181.469, 285.333, 1));
		add(entities.tree5(186.188, 277.25, 0));
		add(entities.tree5(179.719, 268.5, 0));
		add(entities.tree5(198.094, 268.583, 1));
		add(entities.tree5(201.969, 285.333, 0));
		add(entities.tree5(212.031, 280.083, 0));
		add(entities.tree5(219.156, 279.125, 0));
		add(entities.tree5(226.563, 282.125, 0));
		add(entities.tree5(241.875, 285.583, 1));
		add(entities.tree5(261.125, 284, 0));
		add(entities.tree5(271.063, 286.292, 0));
		add(entities.tree5(277.719, 276.875, 0));
		add(entities.tree5(307.469, 264.708, 1));
		add(entities.tree5(340.344, 267.417, 0));
		add(entities.tree5(303.844, 250.458, 0));
		add(entities.tree5(282.438, 255.167, 1));
		add(entities.tree5(280.031, 248.25, 0));
		add(entities.tree5(242.688, 265.583, 1));
		add(entities.tree5(244.094, 253.708, 1));
		add(entities.tree5(235.906, 247.167, 0));
		add(entities.tree5(229.063, 248.25, 0));
		add(entities.tree5(216.719, 247, 0));
		add(entities.tree5(203.375, 244.75, 0));
		add(entities.tree5(195.719, 255.667, 0));
		add(entities.tree5(184.719, 252.375, 0));
		add(entities.tree5(176.844, 256.292, 0));
		add(entities.tree5(184.125, 261.458, 0));
		add(entities.tree5(164.625, 256.25, 0));
		add(entities.tree5(154.219, 253.292, 1));
		add(entities.tree5(148.781, 248.375, 0));
		add(entities.tree5(123.125, 244.625, 1));
		add(entities.tree5(118.188, 258, 0));
		add(entities.tree5(97.469, 250.208, 0));
		add(entities.tree5(85.438, 255.417, 0));
		add(entities.tree5(78.844, 250.25, 0));
		add(entities.tree5(60.969, 253.417, 1));
		add(entities.tree5(48.531, 232.208, 0));
		add(entities.tree5(101.156, 218.583, 1));
		add(entities.tree5(126.313, 214, 0));
		add(entities.tree5(147.906, 216.917, 0));
		add(entities.tree5(156.906, 221.792, 0));
		add(entities.tree5(167.344, 210.167, 0));
		add(entities.tree5(193.594, 218.667, 0));
		add(entities.tree5(201.563, 229.083, 1));
		add(entities.tree5(222.313, 217.958, 0));
		add(entities.tree5(241.656, 225.625, 0));
		add(entities.tree5(239.531, 216.25, 0));
		add(entities.tree5(259.906, 215.25, 0));
		add(entities.tree5(266.5, 230.125, 1));
		add(entities.tree5(302.75, 221.875, 0));
		add(entities.tree5(304.969, 214.75, 0));
		add(entities.tree5(332.375, 216.583, 0));
		add(entities.tree5(347.938, 198.208, 0));
		add(entities.tree5(333.438, 156.292, 1));
		add(entities.tree5(344.625, 107.417, 0));
		add(entities.tree5(333.125, 94.5, 0));
		add(entities.tree5(331.969, 75, 0));
		add(entities.tree5(337.5, 52.583, 0));
		add(entities.tree5(344.656, 2.625, 1));
		add(entities.tree5(349.875, 0.833, 0));
		add(entities.tree5(307.563, 23.625, 0));
		add(entities.tree5(282.594, 21.75, 0));
		add(entities.tree5(275.031, 35.667, 0));
		add(entities.tree5(274.438, 49.208, 0));
		add(entities.tree5(251.063, 57, 0));
		add(entities.tree5(218.25, 52.542, 0));
		add(entities.tree5(169.625, 75.458, 1));
		add(entities.tree5(234.219, 16.125, 1));
		add(entities.tree5(276.531, 24.917, 0));
		add(entities.tree5(225.156, 19.958, 0));
		add(entities.tree5(124.938, 32.542, 1));
		add(entities.tree4(39.563, 17.75, 0));
		add(entities.tree4(24.125, 19.792, 0));
		add(entities.tree4(22.5, 1.625, 0));
		add(entities.tree4(58.281, 5.75, 0));
		add(entities.tree4(123.625, 75.708, 0));
		add(entities.tree4(190.188, 37.833, 0));
		add(entities.tree4(199.063, 43.167, 0));
		add(entities.tree4(214.063, 32.542, 0));
		add(entities.tree4(219.688, 26.833, 0));
		add(entities.tree4(239.281, 17.917, 0));
		add(entities.tree4(254.156, 17.125, 0));
		add(entities.tree4(274.938, 19.167, 0));
		add(entities.tree4(278.219, 28.083, 0));
		add(entities.tree4(276.719, 44.083, 0));
		add(entities.tree4(277.625, 56.292, 0));
		add(entities.tree4(265.438, 75.5, 0));
		add(entities.tree4(255.469, 73.958, 0));
		add(entities.tree4(251.969, 79.542, 0));
		add(entities.tree4(269.625, 84.125, 0));
		add(entities.tree4(284.469, 83.333, 0));
		add(entities.tree4(276.75, 97.25, 0));
		add(entities.tree4(285.719, 104.458, 0));
		add(entities.tree4(299.406, 128.042, 0));
		add(entities.tree4(302.375, 141.167, 0));
		add(entities.tree4(311.5, 137.5, 0));
		add(entities.tree4(304.75, 160.042, 0));
		add(entities.tree4(302.219, 170.542, 0));
		add(entities.tree4(307.5, 189.833, 0));
		add(entities.tree4(285.094, 198.625, 0));
		add(entities.tree4(276.531, 208.542, 0));
		add(entities.tree4(245.531, 199.583, 0));
		add(entities.tree4(253.719, 198.417, 0));
		add(entities.tree4(236.125, 182.667, 0));
		add(entities.tree4(215.563, 183.25, 0));
		add(entities.tree4(230.781, 162.125, 0));
		add(entities.tree4(212.219, 202.083, 0));
		add(entities.tree4(223.719, 222.167, 0));
		add(entities.tree4(225.594, 231.625, 0));
		add(entities.tree4(203.813, 223.583, 0));
		add(entities.tree4(200.406, 186.75, 0));
		add(entities.tree4(196.781, 193.792, 0));
		add(entities.tree4(196.813, 178.417, 0));
		add(entities.tree4(197.594, 167.083, 0));
		add(entities.tree4(195.156, 153.458, 0));
		add(entities.tree4(139.844, 119.417, 0));
		add(entities.tree4(122.813, 144.417, 0));
		add(entities.tree4(115.188, 151.083, 0));
		add(entities.tree4(100.094, 136.708, 0));
		add(entities.tree4(76.156, 113.75, 0));
		add(entities.tree7(34.469, 115.708, 0));
		add(entities.tree7(34.594, 125.208, 0));
		add(entities.tree7(69.625, 102.958, 0));
		add(entities.tree7(78.156, 117.167, 0));
		add(entities.tree7(84.4375, 120.5, 0));
		add(entities.tree7(95.5, 143.292, 0));
		add(entities.tree7(112.906, 153.5, 0));
		add(entities.tree7(108.188, 157.75, 0));
		add(entities.tree7(114.406, 179.542, 0));
		add(entities.tree7(114.031, 191.958, 0));
		add(entities.tree7(118.406, 207.375, 0));
		add(entities.tree7(113.75, 223.333, 0));
		add(entities.tree7(120.75, 247.958, 0));
		add(entities.tree7(105.656, 253.167, 0));
		add(entities.tree7(89.844, 250.208, 0));
		add(entities.tree7(73.094, 254.417, 0));
		add(entities.tree7(53.375, 250.375, 0));
		add(entities.tree7(263.875, 224.833, 0));
		add(entities.tree7(277.875, 251.333, 0));
		add(entities.tree7(244.063, 260, 0));
		add(entities.tree7(252.813, 264.708, 0));
		add(entities.tree7(234.25, 267.708, 0));
		add(entities.tree7(226, 259.458, 0));
		add(entities.tree7(212.125, 264.708, 0));
		add(entities.tree7(196.625, 259.375, 0));
		add(entities.tree7(174.281, 259, 0));
		add(entities.tree7(181.531, 277.667, 0));
		add(entities.tree7(173.313, 282.292, 0));
		add(entities.tree7(177.344, 285.25, 0));
		add(entities.tree7(146.813, 254.708, 0));
		add(entities.tree7(145.063, 249.583, 0));
		add(entities.tree7(128.656, 248, 0));
		add(entities.tree7(115.906, 262.375, 0));
		add(entities.tree7(120.344, 267.333, 0));
		add(entities.tree7(108.719, 250.5, 0));
		add(entities.tree7(77.625, 256.167, 0));
		add(entities.tree7(70, 257.792, 0));
		add(entities.tree7(59.719, 258.375, 0));
		add(entities.tree7(51.875, 243.667, 0));
		add(entities.tree7(49.188, 258.458, 0));
		add(entities.pine(51, 253.417, 0));
		add(entities.pine(62.25, 261.958, 1));
		add(entities.pine(87.344, 286.208, 0));
		add(entities.pine(98.031, 286.083, 0));
		add(entities.pine(114.594, 266.083, 0));
		add(entities.pine(151.25, 264.583, 0));
		add(entities.pine(171.031, 259.333, 1));
		add(entities.pine(174.219, 285.833, 1));
		add(entities.pine(214.531, 266.625, 1));
		add(entities.pine(207.031, 262.25, 0));
		add(entities.pine(193.875, 263.792, 0));
		add(entities.pine(235.625, 264.458, 1));
		add(entities.pine(250.750, 261.958, 0));
		add(entities.pine(275.188, 279.917, 1));
		add(entities.pine(277.875, 286.292, 1));
		add(entities.pine(232.094, 253.75, 0));
		add(entities.pine(199.531, 247.833, 1));
		add(entities.pine(209.781, 244.292, 0));
		add(entities.pine(173.656, 246.833, 0));
		add(entities.pine(163.625, 246.208, 0));
		add(entities.pine(118.906, 245.083, 1));
		add(entities.pine(110.688, 256.375, 0));
		add(entities.pine(88.375, 256.875, 0));
		add(entities.pine(80.75, 244.75, 0));
		add(entities.pine(71.656, 261.917, 0));
		add(entities.pine(46, 230.083, 0));
		add(entities.pine(57.188, 216.5, 1));
		add(entities.pine(107.406, 210.708, 1));
		add(entities.pine(142.875, 195.208, 0));
		add(entities.pine(144.125, 209.042, 0));
		add(entities.pine(163.406, 196.625, 1));
		add(entities.pine(170.281, 205.208, 0));
		add(entities.pine(186.563, 191.875, 0));
		add(entities.pine(209.219, 206.417, 1));
		add(entities.pine(222.031, 201.583, 1));
		add(entities.pine(230.781, 214.042, 0));
		add(entities.pine(241.938, 218.417, 0));
		add(entities.pine(257.156, 212.667, 1));
		add(entities.pine(279.344, 181.583, 0));
		add(entities.pine(213.125, 189.083, 0));
		add(entities.pine(216.688, 174, 0));
		add(entities.pine(217.688, 162.167, 1));
		add(entities.pine(209.594, 159.5, 0));
		add(entities.pine(187.063, 152.25, 1));
		add(entities.pine(171.781, 161.667, 0));
		add(entities.pine(158.5, 154, 0));
		add(entities.pine(133.563, 151.208, 0));
		add(entities.pine(59.781, 139.542, 0));
		add(entities.pine(64.438, 147.583, 0));
		add(entities.pine(43.219, 148.083, 1));
		add(entities.pine(50.75, 142.917, 0));
		add(entities.pine(61.031, 108.458, 0));
		add(entities.pine(55.031, 102.208, 1));
		add(entities.pine(98.656, 129.75, 0));
		add(entities.pine(90.531, 124.458, 0));
		add(entities.pine(155.938, 92.083, 1));
		add(entities.pine(142.813, 88.417, 0));
		add(entities.pine(68, 67.25, 0));
		add(entities.pine(54.5, 78.458, 0));
		add(entities.pine(86.25, 30.167, 1));
		add(entities.pine(109.25, 1.125, 0));
		add(entities.pine(114.844, 13.708, 0));
		add(entities.pine(140.719, 48.5, 0));
		add(entities.pine(130.125, 42, 0));
		add(entities.pine(209.75, 22.042, 0));
		add(entities.pine(221.156, 31.083, 1));
		add(entities.pine5(275.844, 50.708, 0));
		add(entities.pine5(281.844, 44.958, 0));
		add(entities.pine5(272.313, 38.417, 0));
		add(entities.pine5(281.094, 23.375, 0));
		add(entities.pine5(276.313, 15.583, 0));
		add(entities.pine5(257.563, 13.708, 0));
		add(entities.pine5(247.563, 21.292, 0));
		add(entities.pine5(246.594, 11.333, 0));
		add(entities.pine5(242.844, 14.667, 0));
		add(entities.pine5(235.313, 20.458, 0));
		add(entities.pine5(225.531, 12.042, 0));
		add(entities.pine5(201.281, 34.333, 0));
		add(entities.pine5(195.281, 39.458, 0));
		add(entities.pine5(205.781, 53.083, 0));
		add(entities.pine5(212.156, 56.583, 0));
		add(entities.pine5(221.25, 50.917, 0));
		add(entities.pine5(227.438, 57.167, 0));
		add(entities.pine5(231.281, 50.542, 0));
		add(entities.pine5(236.719, 55.875, 0));
		add(entities.pine5(259, 55.875, 0));
		add(entities.pine5(279.781, 54.958, 0));
		add(entities.pine5(286.094, 50, 0));
		add(entities.pine5(276.844, 38.417, 0));
		add(entities.pine5(302.344, 29.75, 0));
		add(entities.pine5(303.063, 11.708, 0));
		add(entities.pine5(333.313, 20.542, 0));
		add(entities.pine5(331.938, 6.333, 0));
		add(entities.pine5(350.469, 5.458, 0));
		add(entities.pine5(342.781, 34.542, 0));
		add(entities.pine5(342.688, 55.333, 0));
		add(entities.pine5(341.188, 108.792, 0));
		add(entities.pine5(331.813, 118.208, 0));
		add(entities.pine5(332.469, 136.458, 0));
		add(entities.pine5(335.406, 162.5, 0));
		add(entities.pine5(335.125, 198.042, 0));
		add(entities.pine5(346.281, 202, 0));
		add(entities.pine5(349.25, 227.083, 0));
		add(entities.pine5(306.5, 219.958, 0));
		add(entities.pine5(310.75, 214.875, 0));
		add(entities.pine5(312.031, 221.125, 0));
		add(entities.pine5(308.875, 182.042, 0));
		add(entities.pine5(277, 168.542, 0));
		add(entities.pine5(280.25, 155.667, 0));
		add(entities.pine5(284.281, 149.833, 0));
		add(entities.pine5(281.969, 136.042, 0));
		add(entities.pine5(278.75, 94.458, 0));
		add(entities.pine5(277.313, 108.417, 0));
		add(entities.pine5(280.813, 100.917, 0));
		add(entities.pine5(273.438, 86.75, 0));
		add(entities.pine5(258.469, 71.542, 0));
		add(entities.pine5(272.375, 70.042, 0));
		add(entities.pine5(257.813, 80.625, 0));
		add(entities.pine5(252.781, 76.083, 0));
		add(entities.pine5(247.875, 80.792, 0));
		add(entities.pine5(237.281, 77.5, 0));
		add(entities.pine5(230.125, 75.083, 0));
		add(entities.pine5(231.594, 83.333, 0));
		add(entities.pine5(234.844, 80.25, 0));
		add(entities.pine5(223.031, 74.5, 0));
		add(entities.pine5(214.938, 81.25, 0));
		add(entities.pine5(222.625, 85.875, 0));
		add(entities.pine5(197.781, 82.417, 0));
		add(entities.pine5(195.781, 77.667, 0));
		add(entities.pine5(184.813, 76.625, 0));
		add(entities.pine5(189.781, 163.083, 0));
		add(entities.pine5(181.969, 170.625, 0));
		add(entities.pine5(176.719, 179.458, 0));
		add(entities.pine5(135.5, 164.917, 0));
		add(entities.pine5(121.469, 152.333, 0));
		add(entities.pine5(112.719, 142.875, 0));
		add(entities.pine5(104.156, 138.25, 0));
		add(entities.pine5(77.875, 139.208, 0));
		add(entities.pine5(79.813, 121.417, 0));
		add(entities.tree5(56.094, 142.208, 1));
		add(entities.tree5(61.813, 148.708, 0));
		add(entities.tree5(45, 135.292, 1));
		add(entities.tree(65.344, 109.292, 0));
		add(entities.tree(57.219, 111.667, 0));
		add(entities.tree(62.375, 118.667, 0));
		add(entities.tree4(59.781, 112.208, 0));
		add(entities.tree4(58.875, 104.375, 0));
		add(entities.tree5(48.656, 104.667, 1));
		add(entities.tree5(63.313, 111.667, 0));
		add(entities.tree5(66.125, 117.917, 0));
		add(entities.tree5(76.281, 126.083, 1));
		add(entities.tree5(106.906, 135.042, 0));
		add(entities.tree5(115.906, 145.208, 1));
		add(entities.tree5(103.156, 143.917, 1));
		add(entities.tree5(88.5625, 140.5, 0));
		add(entities.tree7(58.125, 146.417, 0));
		add(entities.tree7(60.906, 141.333, 0));
		add(entities.tree7(47.656, 125.875, 0));
		add(entities.tree4(36.969, 128.458, 0));
		add(entities.tree4(53.25, 138.042, 0));
		add(entities.tree4(83.844, 115.125, 0));
		add(entities.tree(97.688, 140.833, 0));
		add(entities.tree(136.625, 157.708, 0));
		add(entities.tree(108.938, 178.75, 0));
		add(entities.tree(105.5, 200.917, 0));
		add(entities.tree(94.875, 220.125, 0));
		add(entities.tree(145, 225.5, 0));
		add(entities.tree(162.594, 209.375, 0));
		add(entities.tree(166.938, 188.875, 0));
		add(entities.tree(166.531, 167.833, 0));
		add(entities.tree(162.75, 144.917, 0));
		add(entities.tree(218.406, 84.167, 0));
		add(entities.tree(261.5, 80.083, 0));
		add(entities.tree(280.906, 75.292, 0));
		add(entities.tree(277.406, 84.458, 0));
		add(entities.tree(307.25, 114.417, 0));
		add(entities.tree(311.25, 127.542, 0));
		add(entities.tree(308.75, 77.5, 0));
		add(entities.tree(336.125, 67.583, 0));
		add(entities.tree7(338.813, 68.833, 0));
		add(entities.tree7(334.656, 90.875, 0));
		add(entities.tree7(313.438, 119.458, 0));
		add(entities.tree7(304.938, 134.708, 0));
		add(entities.tree5(307.625, 155.583, 1));
		add(entities.tree5(306.438, 139.042, 1));
		add(entities.tree5(300.063, 117.708, 0));
		add(entities.tree5(310.094, 99.042, 0));
		add(entities.tree5(304.781, 80.958, 1));
		add(entities.tree5(281.844, 81.542, 0));
		add(entities.tree5(280.125, 104.708, 0));
		add(entities.tree5(278.781, 122.417, 1));
		add(entities.tree5(277.313, 138.833, 0));
		add(entities.tree5(273.781, 162.292, 0));
		add(entities.tree5(265.906, 151.625, 1));
		add(entities.tree5(260.531, 169.083, 1));
		add(entities.tree5(239.875, 159, 0));
		add(entities.tree5(227.125, 157.833, 0));
		add(entities.tree5(213.625, 157.125, 0));
		add(entities.tree5(206.125, 133.5, 0));
		add(entities.tree5(202.594, 85.542, 0));
		add(entities.tree5(163.313, 83.333, 0));
		add(entities.tree8(77.906, 190.167, 0));
		add(entities.tree8(75.969, 221.667, 0));
		add(entities.tree8(50.188, 216.333, 0));
		add(entities.tree8(44.125, 228.208, 0));
		add(entities.tree8(49.875, 239.417, 0));
		add(entities.tree8(48.438, 250.958, 0));
		add(entities.tree8(56.656, 253, 0));
		add(entities.tree8(69.375, 266.792, 0));
		add(entities.tree8(63.719, 268.25, 0));
		add(entities.tree8(66.344, 282.792, 0));
		add(entities.tree8(68.438, 285.5, 0));
		add(entities.tree8(55.563, 286.125, 0));
		add(entities.tree8(51.969, 281.625, 0));
		add(entities.tree8(58.531, 277.958, 0));
		add(entities.tree3(56.094, 279.083));
		add(entities.tree8(60.656, 287.5, 0));
		add(entities.tree8(79.75, 281.5, 0));
		add(entities.tree8(89.594, 278.583, 0));
		add(entities.tree8(100, 283.208, 0));
		add(entities.tree8(107.719, 286.833, 0));
		add(entities.tree8(103.5, 285.5, 0));
		add(entities.tree8(125.5, 276.5, 0));
		add(entities.tree8(124.344, 287.417, 0));
		add(entities.tree8(171.781, 284.75, 0));
		add(entities.tree8(184.844, 279.708, 0));
		add(entities.tree8(194.625, 279.792, 0));
		add(entities.tree8(208.656, 287.083, 0));
		add(entities.tree8(204.063, 283.083, 0));
		add(entities.tree8(224.938, 284.333, 0));
		add(entities.tree8(232.844, 287.208, 0));
		add(entities.tree5(229, 285.833, 0));
		add(entities.tree5(232.188, 276.958, 1));
		add(entities.tree8(246.594, 286.5, 0));
		add(entities.tree8(249.875, 276.625, 0));
		add(entities.tree8(256.219, 283.583, 0));
		add(entities.tree8(262.656, 279.417, 0));
		add(entities.tree8(269.875, 281.458, 0));
		add(entities.tree8(246.75, 249.125, 0));
		add(entities.tree8(238.469, 260.208, 0));
		add(entities.tree8(232.625, 245.042, 0));
		add(entities.tree8(239.25, 267.083, 0));
		add(entities.tree8(222.469, 263.5, 0));
		add(entities.tree8(219.25, 244.875, 0));
		add(entities.tree8(204.719, 261.375, 0));
		add(entities.tree8(196.531, 250.5, 0));
		add(entities.tree8(195.594, 266.667, 0));
		add(entities.tree8(192.469, 248.792, 0));
		add(entities.tree8(186.938, 261.708, 0));
		add(entities.tree8(191.281, 253.75, 0));
		add(entities.tree8(182.938, 246.417, 0));
		add(entities.tree8(166.531, 247.875, 0));
		add(entities.tree8(163.75, 262.458, 0));
		add(entities.tree8(174.563, 264.875, 0));
		add(entities.tree8(158.219, 263.708, 0));
		add(entities.tree8(149.688, 255.375, 0));
		add(entities.tree8(138.969, 253.875, 0));
		add(entities.tree8(123.094, 250.75, 0));
		add(entities.tree8(121.75, 263.583, 0));
		add(entities.tree8(108.125, 256.458, 0));
		add(entities.tree8(100.375, 264.583, 0));
		add(entities.tree8(105.063, 267.792, 0));
		add(entities.tree8(99.313, 247.833, 0));
		add(entities.tree8(88.688, 246.208, 0));
		add(entities.tree8(90.188, 259.5, 0));
		add(entities.tree8(74.5, 259.75, 0));
		add(entities.tree8(77.313, 205.708, 0));
		add(entities.tree8(92.219, 193.833, 0));
		add(entities.tree8(98.906, 211.708, 0));
		add(entities.tree8(117.719, 215.917, 0));
		add(entities.tree8(111.125, 229, 0));
		add(entities.tree8(128.25, 230.583, 0));
		add(entities.tree8(132.594, 211.667, 0));
		add(entities.tree8(152.938, 214.5, 0));
		add(entities.tree8(127.1875, 207.75, 0));
		add(entities.tree8(165, 222.667, 0));
		add(entities.tree8(207.938, 220.667, 0));
		add(entities.tree8(233.875, 220.708, 0));
		add(entities.tree8(253.25, 211.417, 0));
		add(entities.tree8(246.438, 221.625, 0));
		add(entities.tree8(262.563, 219.625, 0));
		add(entities.tree8(268.5, 215.333, 0));
		add(entities.tree8(280.594, 212.75, 0));
		add(entities.tree8(278.906, 189.417, 0));
		add(entities.tree8(259.5, 194.417, 0));
		add(entities.tree8(240.438, 183.375, 0));
		add(entities.tree8(235.594, 193.292, 0));
		add(entities.tree8(224.781, 186.917, 0));
		add(entities.tree8(210.719, 193.042, 0));
		add(entities.tree8(178.75, 191.375, 0));
		add(entities.tree8(152.156, 191, 0));
		add(entities.tree8(134.531, 183.625, 0));
		add(entities.tree8(145.438, 177.792, 0));
		add(entities.tree8(111.094, 185.917, 0));
		add(entities.tree8(97.344, 191.5, 0));
		add(entities.tree8(93.625, 156.5, 0));
		add(entities.tree8(115.656, 163.625, 0));
		add(entities.tree8(127.5, 154.333, 0));
		add(entities.tree8(150.625, 159.583, 0));
		add(entities.tree8(158.344, 167.375, 0));
		add(entities.tree8(184.938, 158.833, 0));
		add(entities.tree8(202.5, 169.125, 0));
		add(entities.tree8(227.5, 166.375, 0));
		add(entities.tree8(246.938, 162.208, 0));
		add(entities.tree8(259.281, 159.75, 0));
		add(entities.tree8(265.406, 167.708, 0));
		add(entities.tree8(285.344, 156.708, 0));
		add(entities.tree8(279.656, 133.375, 0));
		add(entities.tree8(279.438, 113.917, 0));
		add(entities.tree8(266.531, 88.708, 0));
		add(entities.tree8(270.563, 75.875, 0));
		add(entities.tree8(255.344, 81.958, 0));
		add(entities.tree8(236.313, 85.75, 0));
		add(entities.tree8(210.5, 80.25, 0));
		add(entities.tree8(190.75, 75.917, 0));
		add(entities.tree8(171.75, 79.833, 0));
		add(entities.tree8(161.125, 89, 0));
		add(entities.tree8(132.406, 73.875, 0));
		add(entities.tree8(141.344, 89.625, 0));
		add(entities.tree8(31.656, 68.583, 0));
		add(entities.tree8(28.969, 45.5, 0));
		add(entities.tree8(25.28125, 19.083, 0));
		add(entities.tree8(53.844, 14.958, 0));
		add(entities.tree8(54.219, 28.25, 0));
		add(entities.tree8(72.719, 19.5, 0));
		add(entities.tree8(95.781, 9.25, 0));
		add(entities.tree8(106.688, 7.667, 0));
		add(entities.tree8(118.156, 16.5, 0));
		add(entities.tree8(127.563, 6.083, 0));
		add(entities.tree8(263.688, 9, 0));
		add(entities.tree8(278.031, 20.792, 0));
		add(entities.tree8(268.156, 24.875, 0));
		add(entities.tree8(266.719, 16.75, 0));
		add(entities.tree8(222.313, 17.708, 0));
		add(entities.tree8(127.188, 44.833, 0));
		add(entities.tree8(109.094, 46.042, 0));
		add(entities.tree8(171.406, 41.417, 0));
		add(entities.tree8(183.5, 46.167, 0));
		add(entities.tree8(209, 49.25, 0));
		add(entities.tree8(218.25, 37.667, 0));
		add(entities.tree8(222.625, 45.25, 0));
		add(entities.tree8(264.969, 50.833, 0));
		add(entities.tree8(279.125, 48.167, 0));
		add(entities.tree8(306.719, 27.917, 0));
		add(entities.tree8(313.156, 16.583, 0));
		add(entities.tree8(310, 6.458, 0));
		add(entities.tree8(332.5, 23.958, 0));
		add(entities.tree8(335.5, 54.833, 0));
		add(entities.tree8(308.094, 91.375, 0));
		add(entities.tree8(303.938, 100.542, 0));
		add(entities.tree8(310.344, 108.542, 0));
		add(entities.tree8(309.094, 133.875, 0));
		add(entities.tree8(304.813, 165.958, 0));
		add(entities.tree8(309.844, 188.125, 0));
		add(entities.tree8(338.406, 202.042, 0));
		add(entities.tree8(308.75, 216.792, 0));
		add(entities.tree8(304.594, 226.875, 0));
		add(entities.tree8(305.281, 260.417, 0));
		add(entities.tree8(249.781, 267.917, 0));
		add(entities.tree8(218.25, 254.417, 0));
		add(entities.tree8(211.25, 247.75, 0));
		add(entities.tree8(144.875, 259.583, 0));
	}
	//water rocks
	add(entities.waterRock10(27.063, 239.875));
	add(entities.waterRock2(26.781, 240.417));
	add(entities.waterRock4(25.938, 242.25));
	add(entities.waterRock5(26.188, 250.125));
	add(entities.waterRock7(25.844, 248.25));
	add(entities.waterRock8(25.781, 250.375));
	add(entities.waterRock9(28.031, 258.875));
	add(entities.waterRock4(27.781, 258.25));
	add(entities.waterRock7(28.125, 281.333));
	add(entities.waterRock3(28.156, 280.417));
	add(entities.waterRock4(28.875, 280.917));
	add(entities.waterRock2(43.125, 284.792));
	add(entities.waterRock5(42.594, 285.208));
	add(entities.waterRock9(42.188, 287.125));
	add(entities.waterRock8(41.781, 286.667));
	add(entities.waterRock11(42.75, 284.25));
	add(entities.waterRock7(41.75, 263.125));
	add(entities.waterRock8(42.094, 263.458));
	add(entities.waterRock9(41.75, 253.958));
	add(entities.waterRock3(41.094, 256.208));
	add(entities.waterRock10(42.156, 253.375));
	add(entities.waterRock1(40.875, 234.167));
	add(entities.waterRock8(41.25, 234.292));
	add(entities.waterRock7(38.813, 214.417));
	add(entities.waterRock1(38.813, 157.5));
	add(entities.waterRock1(33.875, 139.208));
	add(entities.waterRock1(27.938, 120.042));
	add(entities.waterRock1(34, 102.167));
	add(entities.waterRock1(43.969, 98.333));
	add(entities.waterRock1(70.125, 102.333));
	add(entities.waterRock1(79.25, 93.208));
	add(entities.waterRock1(102.906, 120.542));
	add(entities.waterRock1(111.656, 110.417));
	add(entities.waterRock1(129.031, 107.292));
	add(entities.waterRock1(141.969, 108.208));
	add(entities.waterRock1(57.031, 88.083));
	add(entities.waterRock1(27.75, 81.25));
	add(entities.waterRock1(2.875, 78.375));
	add(entities.waterRock1(11.969, 112.333));
	add(entities.waterRock1(19.813, 154.292));
	add(entities.waterRock1(2.094, 151.333));
	add(entities.waterRock1(7.938, 224.292));
	add(entities.waterRock2(42.156, 243.958));
	add(entities.waterRock2(39.219, 214.042));
	add(entities.waterRock2(38, 155.042));
	add(entities.waterRock2(31.25, 129.083));
	add(entities.waterRock2(30.219, 108.083));
	add(entities.waterRock2(64.313, 99.042));
	add(entities.waterRock2(86.094, 104.958));
	add(entities.waterRock2(104.906, 123.042));
	add(entities.waterRock2(129.156, 115.833));
	//add(entities.waterRock2(150.063, 107.958));
	add(entities.waterRock2(143.938, 102.958));
	add(entities.waterRock2(132.219, 105));
	add(entities.waterRock2(112.156, 109.958));
	add(entities.waterRock2(98.219, 104.958));
	add(entities.waterRock2(90.188, 93.833));
	addScreen(entities.waterRock2(2219, 2178));
	add(entities.waterRock2(38.156, 88.875));
	add(entities.waterRock2(3.313, 78));
	add(entities.waterRock2(9.219, 110.875));
	add(entities.waterRock2(22.125, 118));
	add(entities.waterRock2(26.219, 145.833));
	add(entities.waterRock2(20.25, 153.833));
	add(entities.waterRock2(9.094, 152.792));
	add(entities.waterRock3(1.781, 150.792));
	add(entities.waterRock3(14.063, 154.833));
	add(entities.waterRock3(23.813, 149.75));
	add(entities.waterRock3(24.813, 136.042));
	add(entities.waterRock3(21.75, 118.25));
	add(entities.waterRock3(8.813, 111.208));
	add(entities.waterRock3(2.625, 77.667));
	add(entities.waterRock3(23.125, 79.792));
	add(entities.waterRock3(32.281, 85.875));
	add(entities.waterRock3(56.656, 88.208));
	add(entities.waterRock3(78.844, 92.667));
	add(entities.waterRock3(119.906, 109.667));
	add(entities.waterRock3(128.75, 106.875));
	//add(entities.waterRock3(149.688, 108.333));
	add(entities.waterRock3(141.531, 108.333));
	add(entities.waterRock3(105.844, 124.333));
	add(entities.waterRock3(86.438, 105.375));
	add(entities.waterRock3(63.969, 99.25));
	add(entities.waterRock3(31.156, 106.125));
	add(entities.waterRock3(30.188, 126.833));
	add(entities.waterRock3(25.719, 146.167));
	add(entities.waterRock3(37.25, 146.958));
	add(entities.waterRock3(39.25, 156.958));
	add(entities.waterRock3(27.938, 266.917));
	add(entities.waterRock3(20.875, 227.167));
	add(entities.waterRock3(8.688, 224.292));
	add(entities.waterRock6(14.125, 225.458));
	add(entities.waterRock6(26.375, 241.958));
	add(entities.waterRock6(26.156, 248.708));
	add(entities.waterRock6(42.219, 254.292));
	add(entities.waterRock6(38.25, 155.5));
	add(entities.waterRock6(34.25, 139.583));
	add(entities.waterRock6(28.25, 120.417));
	add(entities.waterRock6(43.625, 98.5));
	add(entities.waterRock6(103.438, 120.125));
	add(entities.waterRock6(120, 118.25));
	add(entities.waterRock6(144.219, 103.417));
	add(entities.waterRock6(130.906, 102.125));
	add(entities.waterRock6(97.344, 103.292));
	add(entities.waterRock6(39.188, 89.917));
	add(entities.waterRock6(28.094, 80.917));
	add(entities.waterRock6(7.469, 79.875));
	add(entities.waterRock7(6.156, 78.958));
	add(entities.waterRock7(61.125, 89.083));
	add(entities.waterRock7(96.969, 102.875));
	add(entities.waterRock7(131.781, 105.458));
	add(entities.waterRock7(128.5, 116.333));
	add(entities.waterRock7(107.094, 121.292));
	add(entities.waterRock7(30.75, 106.375));
	add(entities.waterRock7(23.813, 131.25));
	add(entities.waterRock9(8.438, 223.792));
	add(entities.waterRock9(25.75, 249.292));
	add(entities.waterRock9(27.625, 267.542));
	add(entities.waterRock9(41.625, 287.583));
	add(entities.waterRock9(41.688, 244.375));
	add(entities.waterRock9(36.781, 147.292));
	add(entities.waterRock9(29.75, 127.208));
	add(entities.waterRock9(60.688, 88.792));
	add(entities.waterRock9(89.688, 94.167));
	add(entities.waterRock9(103.688, 120.75));
	add(entities.waterRock9(139.813, 110.542));
	add(entities.waterRock9(143.344, 103.333));
	add(entities.waterRock11(129.688, 106.625));
	add(entities.waterRock11(140.219, 110.125));
	add(entities.waterRock11(119.625, 117.292));
	add(entities.waterRock7(118.75, 117));
	add(entities.waterRock8(120.219, 117.417));
	add(entities.waterRock11(105.281, 123.458));
	add(entities.waterRock11(67.125, 101.25));
	add(entities.waterRock11(22.438, 118.417));
	add(entities.waterRock11(9.531, 111.333));
	add(entities.waterRock11(25.188, 136.333));
	add(entities.waterRock11(9.344, 153.083));
	add(entities.waterRock10(42.219, 262.917));
	add(entities.waterRock10(41.406, 243.625));
	add(entities.waterRock8(39.219, 214.75));
	add(entities.waterRock8(39.313, 157.792));
	add(entities.waterRock8(30.219, 127.583));
	add(entities.waterRock8(107.406, 120.792));
	add(entities.waterRock8(129.281, 116.167));
	//add(entities.waterRock8(150.188, 108.417));
	add(entities.waterRock10(130.625, 102.458));
	add(entities.waterRock8(128.5, 107.625));
	add(entities.waterRock8(120.219, 110.042));
	add(entities.waterRock10(119.656, 110.25));
	add(entities.waterRock8(111.344, 109.875));
	add(entities.waterRock8(96.75, 103.292));
	add(entities.waterRock10(98.375, 105.458));
	add(entities.waterRock8(90.281, 94.333));
	addScreen(entities.waterRock8(2227, 2188));
	add(entities.waterRock10(57.25, 88.708));
	add(entities.waterRock8(31.969, 86.292));
	add(entities.waterRock8(22.75, 80.083));
	add(entities.waterRock8(6.344, 79.375));
	add(entities.waterRock10(5.688, 79.125));
	add(entities.waterRock10(9.188, 111.542));
	add(entities.waterRock8(12.406, 112.417));
	add(entities.waterRock8(1.438, 109.542));
	add(entities.waterRock10(1, 109.417));
	add(entities.waterRock10(24.188, 131.625));
	add(entities.waterRock8(25.125, 135.792));
	add(entities.waterRock8(24.125, 150.125));
	add(entities.waterRock8(14.344, 155));
	add(entities.waterRock8(1.438, 151.208));
	add(entities.waterRock8(7.688, 223.417));
	add(entities.waterRock10(13.75, 225.042));
	add(entities.waterRock8(26.344, 247.958));
	add(entities.waterRock10(28.938, 281.833));
	add(entities.waterRock2(245.063, 103.958));
	add(entities.waterRock2(250.25, 118.042));
	add(entities.waterRock2(249.844, 126.917));
	add(entities.waterRock2(248.156, 141.083));
	add(entities.waterRock2(227.219, 125.458));
	add(entities.waterRock2(226.094, 108.875));
	add(entities.waterRock11(229.125, 105.833));
	add(entities.waterRock11(247.313, 118.958));
	add(entities.waterRock11(246.094, 128.917));
	add(entities.waterRock11(250.031, 122.167));
	add(entities.waterRock11(246.313, 104.875));
	add(entities.waterRock3(245.813, 105.042));
	add(entities.waterRock3(228.781, 106.042));
	add(entities.waterRock3(224.031, 113.958));
	add(entities.waterRock3(226.844, 124.958));
	add(entities.waterRock3(240.25, 127.958));
	add(entities.waterRock3(241.094, 135.333));
	add(entities.waterRock3(247.719, 141.375));
	add(entities.waterRock4(250.094, 127.167));
	add(entities.waterRock4(239.906, 128.333));
	add(entities.waterRock4(240.719, 134.958));
	add(entities.waterRock4(223.75, 114.292));
	add(entities.waterRock4(233.844, 104.083));
	add(entities.waterRock4(249.938, 118.375));
	add(entities.waterRock4(239.313, 120.167));
	add(entities.waterRock5(238.969, 120.458));
	add(entities.waterRock5(241.219, 128.833));
	add(entities.waterRock5(243.094, 139.292));
	add(entities.waterRock5(251.281, 135.917));
	add(entities.waterRock5(247.188, 108.958));
	add(entities.waterRock5(225.75, 109.208));
	add(entities.waterRock7(234.219, 103.875));
	add(entities.waterRock7(244.688, 104.375));
	add(entities.waterRock7(246.906, 119.333));
	add(entities.waterRock7(250.875, 136.417));
	add(entities.waterRock7(237.906, 133.333));
	add(entities.waterRock8(229.344, 106.333));
	add(entities.waterRock8(246.344, 105.417));
	add(entities.waterRock8(247.406, 109.333));
	add(entities.waterRock8(250.375, 118.625));
	add(entities.waterRock8(250.313, 122.5));
	add(entities.waterRock8(250.438, 135.75));
	add(entities.waterRock8(249.625, 127.375));
	add(entities.waterRock8(245.688, 129.208));
	add(entities.waterRock8(241.313, 129.208));
	add(entities.waterRock8(238.406, 133.5));
	add(entities.waterRock8(227.188, 124.708));
	add(entities.waterRock9(239.219, 125.958));
	add(entities.waterRock9(247.5, 140.625));
	add(entities.waterRock9(242.719, 138.917));
	add(entities.waterRock9(237.625, 132.708));
	add(entities.waterRock1(230, 127.292));
	add(entities.waterRock1(237.875, 103.083));
	add(entities.waterRock1(247.875, 127.917));
	add(entities.waterRock10(247.594, 128.167));
	add(entities.waterRock10(248.844, 140.417));
	add(entities.waterRock10(238.813, 134.167));
	add(entities.waterRock10(230.469, 127.458));
	add(entities.waterRock10(238.313, 102.792));
	add(entities.waterRock8(237.656, 103.333));
	add(entities.waterRock10(239.719, 127.833));
	add(entities.waterRock8(238.906, 126.083));
	addScreen(setFacingRight(entities.waterRock1(5024, 2518)));
	addScreen(setFacingRight(entities.waterRock8(5017, 2523)));
	addScreen(entities.waterRock7(4989, 2816));
	addScreen(entities.waterRock4(4999, 2806));
	addScreen(entities.waterRock3(5256, 3093));
	addScreen(entities.waterRock2(5317, 3116));
	addScreen(entities.waterRock8(5247, 3097));
	addScreen(entities.waterRock6(5440, 3299));
	addScreen(entities.waterRock10(5432, 3291));
	addScreen(entities.waterRock9(5733, 3478));
	addScreen(setFacingRight(entities.waterRock4(5724, 3481)));
	addScreen(setFacingRight(entities.waterRock2(6048, 3540)));
	addScreen(entities.waterRock10(6059, 3532));
	addScreen(entities.waterRock8(6036, 3531));
	addScreen(entities.waterRock7(5639, 3457));
	addScreen(entities.waterRock3(6201, 3239));
	addScreen(entities.waterRock1(6140, 3313));
	addScreen(entities.waterRock8(6209, 3234));
	addScreen(entities.waterRock11(6495, 3044));
	addScreen(entities.waterRock4(6488, 3048));
	addScreen(entities.waterRock10(6659, 2803));
	addScreen(setFacingRight(entities.waterRock1(6818, 2689)));
	addScreen(entities.waterRock8(6900, 2706));
	addScreen(entities.waterRock4(6827, 2693));
	addScreen(entities.waterRock3(6648, 2806));
	addScreen(setFacingRight(entities.waterRock6(6534, 2375)));
	addScreen(entities.waterRock8(6524, 2377));
	addScreen(entities.waterRock9(6360, 2339));
	addScreen(setFacingRight(entities.waterRock4(6371, 2332)));
	addScreen(entities.waterRock2(6149, 2106));
	addScreen(setFacingRight(entities.waterRock11(6138, 2112)));
	addScreen(entities.waterRock9(5597, 2108));
	addScreen(entities.waterRock8(5604, 2111));
	addScreen(entities.waterRock2(4993, 2277));
	addScreen(setFacingRight(entities.waterRock11(5080, 2202)));
	addScreen(entities.waterRock4(4981, 2283));
	addScreen(entities.waterRock8(5089, 2206));
	addScreen(entities.waterRock10(5148, 2179));
	addScreen(entities.waterRock7(5379, 2240));
	addScreen(setFacingRight(entities.waterRock8(5368, 2244)));
	addScreen(entities.waterRock3(5817, 2170));
	addScreen(setFacingRight(entities.waterRock9(5034, 2522)));
	addScreen(entities.waterRock4(5591, 2114));
	addScreen(setFacingRight(entities.waterRock8(6153, 2117)));
	addScreen(entities.waterRock4(5258, 3102));
	addScreen(entities.waterRock10(4981, 2802));
	addScreen(entities.waterRock8(4871, 2561));
	addScreen(entities.waterRock6(5106, 2879));
	addScreen(entities.waterRock5(5434, 3204));
	addScreen(entities.waterRock10(5729, 3553));
	addScreen(entities.waterRock8(6150, 3316));
	addScreen(entities.waterRock9(6134, 3322));
	addScreen(entities.waterRock11(6205, 3376));
	addScreen(entities.waterRock7(6456, 3187));
	addScreen(entities.waterRock8(6619, 2960));
	addScreen(entities.waterRock7(6772, 2834));
	addScreen(setFacingRight(entities.waterRock9(6500, 2526)));
	add(entities.rock1(56.5, 219.5));
	add(entities.rock4(55.625, 243.75));
	add(entities.rock3(46.688, 260.708));
	add(entities.rock6(46.156, 260.25));
	add(entities.rock1(19.65625, 267.875));
	add(entities.rock5(8.563, 258.625));
	add(entities.rock3(8.125, 258.833));
	add(entities.rock1(10.375, 262.958));
	add(entities.rock3(14.813, 229.917));
	add(entities.rock2(10.563, 282.958));
	add(entities.rock6(111.031, 257.25));
	add(entities.rock3(111.375, 257.792));
	add(entities.rock7(182.188, 254.875));
	add(entities.rock4(181.688, 255.375));
	add(entities.rock3(182.844, 255.625));
	add(entities.rock4(211.188, 279.333));
	add(entities.rock5(252.875, 258.458));
	add(entities.rock3(252.438, 258.708));
	add(entities.rock3(295.469, 277.333));
	add(entities.rock7(288.563, 281.083));
	add(entities.rock4(289.438, 281.5));
	add(entities.rock6(325.938, 268.958));
	add(entities.rock3(343.969, 246.833));
	add(entities.rock6(309.906, 198.958));
	add(entities.rock3(309.594, 199.208));
	add(entities.rock5(345.719, 189.583));
	add(entities.rock3(345.094, 188.875));
	add(entities.rock2(337.281, 185.708));
	add(entities.rock2(320.375, 152.917));
	add(entities.rock3(316.719, 142.5));
	add(entities.rock4(325.5, 139.5));
	add(entities.rock7(327.969, 61.333));
	add(entities.rock3(329.188, 61.5));
	add(entities.rock2(328.719, 59.75));
	add(entities.rock3(342.25, 9.792));
	add(entities.rock4(341.938, 9.5));
	add(entities.rock2(330, 15.375));
	add(entities.rock4(258, 14.292));
	add(entities.rock7(120.313, 5.042));
	add(entities.rock1(119.844, 5.333));
	add(entities.rock3(120.219, 5.625));
	add(entities.rock5(56.813, 44.208));
	add(entities.rock7(11.094, 53.375));
	add(entities.rock5(10.281, 53.75));
	add(entities.rock4(12.906, 53.583));
	add(entities.rock3(12.531, 53.875));
	add(entities.rock2(11, 54.083));
	add(entities.rock3(36.969, 110.042));
	add(entities.rock2(45.781, 86.875));
	add(entities.rock4(15.375, 116.542));
	add(entities.rock3(73.531, 149.375));
	add(entities.rock2(77.531, 158.917));
	add(entities.rock4(62.094, 149.125));
	add(entities.rock1(98.813, 149.208));
	add(entities.rock7(154.781, 151.458));
	add(entities.rock1(155.656, 151.792));
	add(entities.rock3(153.813, 152.083));
	add(entities.rock3(155.156, 149.792));
	add(entities.rock3(167.063, 168.5));
	add(entities.rock4(158.688, 220.708));
	add(entities.rock3(157.938, 221.333));
	add(entities.rock1(114.688, 211.417));
	add(entities.rock1(85.5, 249.125));
	add(entities.rock1(62.656, 283.542));
	add(entities.rock2(99.188, 277.25));
	add(entities.rock3(140.156, 286.833));
	add(entities.rock3(210.188, 257.792));
	add(entities.rock2(221.281, 216.417));
	add(entities.rock3(266.5625, 187));
	add(entities.rock5(215.813, 161));
	add(entities.rock3(206.719, 69.167));
	add(entities.rock6(203.25, 84.792));
	add(entities.rock2(243.094, 71.833));
	add(entities.rock4(214.469, 33.542));
	add(entities.rock3(213.313, 32.667));
	add(entities.rock2(125.188, 31.792));
	add(entities.rock1(111.594, 43.458));
	add(entities.rock7(279.875, 252.875));
	add(entities.rock6(279.281, 253.25));
	add(entities.pineStump1(13.688, 65.833));
	add(entities.pine4Stump(14.375, 67.333));
	add(entities.pine3Stump(6.125, 70.25));
	add(entities.pine5Stump(56.594, 22.25));
	add(entities.pineStump2(93.969, 22.583));
	add(entities.tree8Stump(107.031, 49.417));
	add(entities.tree5Stump1(69.156, 77.458));
	add(entities.treeStump2(62, 75.958));
	add(entities.pine3Stump(49.938, 84.875));
	add(entities.treeStump1(169.813, 51));
	add(entities.tree5Stump2(179.781, 47.583));
	add(entities.pine4Stump(207.5, 42.833));
	add(entities.tree5Stump1(215.594, 25.5));
	add(entities.tree8Stump(219.469, 19.625));
	add(entities.treeStump1(270.906, 43.833));
	add(entities.pine3Stump(273.219, 42.25));
	add(entities.tree5Stump2(263.25, 58.208));
	add(entities.tree5Stump2(109.313, 138.708));
	add(entities.tree7Stump(91, 134.958));
	add(entities.tree8Stump(74.563, 116.333));
	add(entities.tree4Stump(72.031, 108.333));
	add(entities.pineStump2(47.813, 145.292));
	add(entities.pineStump1(151.094, 146.458));
	add(entities.pine4Stump(217.938, 74.167));
	add(entities.tree5Stump1(348.75, 93.958));
	add(entities.pineStump2(349.406, 85.375));
	add(entities.pine3Stump(349.656, 95.583));
	add(entities.tree4Stump(333.469, 86.125));
	add(entities.tree8Stump(336.625, 102.5));
	add(entities.largeLeafedBush1(140.531, 250.25));
	add(entities.largeLeafedBush4(120.313, 248.792));
	add(entities.largeLeafedBush3(120.875, 266.875));
	add(entities.largeLeafedBush1(101.813, 257.292));
	add(entities.largeLeafedBush1(70.781, 248.333));
	add(entities.largeLeafedBush4(74.031, 260.25));
	add(entities.largeLeafedBush1(55.125, 231.167));
	add(entities.largeLeafedBush4(54, 231.125));
	add(entities.largeLeafedBush3(62.906, 220.25));
	add(entities.largeLeafedBush3(44.406, 209.625));
	add(entities.largeLeafedBush4(47.281, 254.958));
	add(entities.largeLeafedBush4(68.969, 284.875));
	add(entities.largeLeafedBush2(93.281, 280.042));
	add(entities.largeLeafedBush1(134.531, 286.5));
	add(entities.largeLeafedBush4(133.375, 286.417));
	add(entities.largeLeafedBush1(191.813, 278));
	add(entities.largeLeafedBush4(190.594, 278.042));
	add(entities.largeLeafedBush3(237.938, 282.083));
	add(entities.largeLeafedBush1(286.406, 277.75));
	add(entities.largeLeafedBush1(340.906, 268.042));
	add(entities.largeLeafedBush4(339.594, 268.083));
	add(entities.largeLeafedBush4(340.719, 244.208));
	add(entities.largeLeafedBush1(327.813, 219.292));
	add(entities.largeLeafedBush3(333.875, 156.875));
	add(entities.largeLeafedBush2(332.438, 95.25));
	add(entities.largeLeafedBush4(328.96875, 44.834));
	add(entities.largeLeafedBush2(307.344, 15));
	add(entities.largeLeafedBush3(303.75, 23));
	add(entities.largeLeafedBush3(301.406, 59.292));
	add(entities.largeLeafedBush2(307.188, 91.875));
	add(entities.largeLeafedBush3(308.625, 92.583));
	add(entities.largeLeafedBush2(301.688, 171.542));
	add(entities.largeLeafedBush3(257.625, 185.208));
	add(entities.largeLeafedBush2(208.969, 160.292));
	add(entities.largeLeafedBush2(161.969, 145.833));
	add(entities.largeLeafedBush3(163.344, 146.125));
	add(entities.largeLeafedBush3(120.063, 159.917));
	add(entities.largeLeafedBush4(89.156, 181));
	add(entities.largeLeafedBush1(48.031, 126.708));
	add(entities.largeLeafedBush3(46.969, 126.458));
	add(entities.largeLeafedBush4(71.656, 105.875));
	add(entities.largeLeafedBush3(103.625, 124.5));
	add(entities.largeLeafedBush4(182.906, 46.708));
	add(entities.largeLeafedBush4(280.031, 5.958));
	add(entities.largeLeafedBush1(276.531, 51.542));
	add(entities.largeLeafedBush4(275.188, 51.25));
	add(entities.largeLeafedBush3(228, 57.792));
	add(entities.largeLeafedBush4(167.75, 4.083));
	add(entities.largeLeafedBush1(127.656, 45.458));
	add(entities.largeLeafedBush4(129.375, 42.667));
	add(entities.largeLeafedBush3(86.969, 15.708));
	add(entities.largeLeafedBush1(49.344, 35.875));
	add(entities.largeLeafedBush3(33.844, 45.625));
	add(entities.largeLeafedBush4(7, 42.208));
	add(entities.largeLeafedBush1(10.219, 76.875));
	add(entities.largeLeafedBush3(31.094, 75.417));
	add(entities.largeLeafedBush4(54.875, 84.792));
	add(entities.largeLeafedBush3(93.53125, 133.458));
	add(entities.largeLeafedBush2(144.719, 178.5));
	add(entities.largeLeafedBush3(146.313, 177.125));
	add(entities.largeLeafedBush4(177.938, 199.833));
	add(entities.largeLeafedBush3(141.438, 222.667));
	add(entities.largeLeafedBush2(111.719, 186.417));
	add(entities.largeLeafedBush4(136.844, 145.667));
	add(entities.largeLeafedBush1(138.219, 145.917));
	add(entities.largeLeafedBush4(134.719, 165.458));
	add(entities.largeLeafedBush4(92.938, 164.125));
	add(entities.largeLeafedBush3(70.969, 146.042));
	add(entities.largeLeafedBush2(135.563, 120.875));
	add(entities.largeLeafedBush1(263.344, 103.208));
	add(entities.largeLeafedBush3(262.094, 102.917));
	add(entities.largeLeafedBush3(241.969, 95.042));
	add(entities.largeLeafedBush3(216.219, 108.25));
	add(entities.largeLeafedBush2(232.531, 130.042));
	add(entities.largeLeafedBush3(222.125, 134.542));
	add(entities.largeLeafedBush2(263.594, 124.083));
	add(entities.largeLeafedBush3(265.25, 125.833));
	add(entities.largeLeafedBush3(267.625, 143.042));

	//!ladders
	add(entities.ladderInteractible(135.25, 24.55)).trigger = (_, client) => teleportTo(client, 135.625, 21.3125); //down
	add(entities.woodenladderCliff(135.25, 22));
	add(entities.ladderInteractible(135.25, 21.67)).trigger = (_, client) => teleportTo(client, 135.625, 26); //up

	add(entities.ladderInteractible(89.5, 6.55)).trigger = (_, client) => teleportTo(client, 89.84375, 3.375); //down
	add(entities.woodenladderCliff(89.5, 4));
	add(entities.ladderInteractible(89.5, 3.67)).trigger = (_, client) => teleportTo(client, 89.84375, 7.875); //up

	// !random
	add(setFacingRight(entities.railroadSignBack(286, 259.5)));
	add(entities.railroadSign(328, 285.5));


	add(entities.tree1(87.40625, 106.667));
	add(entities.tree1(38.65625, 101.625));
	add(entities.tree1(27.59375, 284.917));

	addCartBuried(281.21875, 239.125);
	addGoo(284.4375, 236);
	addGoo(287, 239.25);
	add(entities.spritebotDead1(302.34375, 233.5));
	add(entities.spritebotDead2(302.34375, 233.125));
	add(entities.skeleton1Right(278.71875, 240.375));

	add(entities.safeburied1(176.4375, 150));
	add(entities.trashCan4(136.344, 223.25));
	add(entities.trashBychki3(138.469, 224.292));
	add(entities.trashCan2(136.688, 222.875));
	add(entities.trashCan5(221.688, 254.417));
	add(entities.trashbottlebroken2(276.125, 219.333));
	add(entities.trashbottle1(222.938, 202.417));
	add(entities.trashCan4(202.375, 181.208));
	add(entities.trashbottlebroken3(160.125, 172.458));
	add(entities.trashbottlebroken4(144.781, 191.958));
	add(entities.trashbottle2(122.438, 171.625));
	add(entities.trashCan3(122.688, 171.542));
	add(entities.trashBychki4(104.563, 200.875));
	addScreen(entities.drinkWorldWhiskey(3368, 4845));
	add(entities.trashbottlebroken5(82.188, 170.708));
	add(entities.trashCan1(93.938, 259.125));
	add(entities.sewersTrash2(203.313, 261.125));
	add(entities.bloodfloor3(241.719, 271.917));
	add(entities.bloodfloor3(240.906, 272.042));
	add(entities.bloodfloor3(239.688, 271.917));
	add(entities.bloodfloor2(239.125, 272));
	add(entities.bloodfloor3(237.938, 271.917));
	add(entities.bloodfloor1(234.875, 271.875));
	add(entities.trashBychki2(321.281, 268.875));
	add(entities.trashCan10(318.5, 223.667));
	add(entities.trashbottlebroken3(296.469, 174.208));
	add(entities.trashbottlebroken5(317.469, 126.792));
	add(entities.trashCan9(318.469, 68.542));
	add(entities.trashCan2(319.25, 67.667));
	add(entities.trashbottlebroken2(294.938, 30.833));
	add(entities.trashbottle1(187.906, 153.375));
	add(entities.barrel1yellow(269.156, 204.542));
	add(entities.barrel1redTall(269.188, 204.542));
	add(entities.barrel1blue(267.844, 205.125));
	add(entities.barrelburied1khaki(268.531, 206.208));
	add(entities.barrelburied2(187.031, 166.917));
	add(entities.barrelburied1blue(139.719, 166.75));
	add(entities.barrel1red(140.375, 166.167));
	add(entities.fenceSmall1(50.5, 62.5));
	add(entities.fenceSmall2(78.25, 56.5));
	add(entities.fenceBig1(121.28125, 18.625));
	add(entities.fenceSmall2(111.188, 92.5));
	add(entities.fenceBig2(124.938, 94.5));
	add(entities.fenceMedium2(135, 88.375));
	add(entities.fenceSmall1(120.656, 108.5));
	add(entities.fenceMedium1(94.125, 124.5));
	add(entities.fenceMedium1(80.844, 135));
	add(entities.fenceBig1(76.25, 130));
	add(entities.fenceSmall2(43.531, 99.375));
	add(entities.fenceSmall1(44.469, 86.5));
	add(entities.fenceBig2(150.469, 68));
	add(entities.fenceMedium2(129.625, 60.167));
	add(entities.fenceSmall2(124.594, 60.417));
	add(entities.fenceMedium1(189.906, 60.042));
	add(entities.fenceBig1(233.813, 60.167));
	add(entities.fenceSmall2(254.25, 68.083));
	add(entities.fenceMedium2(276.813, 60.25));
	createLandmine(327.5, 115, map, add, remove);
	createLandmine(329, 118, map, add, remove);
	add(entities.landmineAsh(328.313, 111.25));
	add(entities.deadChar3(331, 112.25));
	add(entities.bloodfloor3(328.969, 112));
	add(entities.spritebotDead1(45.9375, 3.375));
	add(entities.spritebotDead2(45.9375, 3));
	add(entities.spritebotDead1(216.5625, 66.125));
	add(entities.spritebotDead2(216.5625, 65.75));
	add(entities.spritebotDead1(238.59375, 204.875));
	add(entities.spritebotDead2(238.59375, 204.5));
	add(entities.spritebotDead1(14, 121.375));
	add(entities.spritebotDead2(14, 121));
	add(entities.deadPony2(9.844, 18.542));
	add(entities.deadPony2(83.063, 148.125));
	add(entities.deadPony2(195.531, 203.458));
	add(entities.deadPony2(317.344, 164.542));
	add(entities.deadPony2(272.625, 8.583));
	add(entities.skeleton1(347.688, 5.5));
	add(entities.skeleton1Right(319.75, 144.75));
	add(entities.skeleton2(284, 286.708));
	add(entities.skeleton1Right(183.156, 229.625));
	add(entities.medkitGround2(184.219, 228.833));
	add(entities.syringered(184.188, 229.042));
	add(entities.potionpurple(183.563, 229.958));
	add(entities.skeleton1Right(8, 116.167));
	add(entities.deadChar1(119.9375, 187.5));

	// !road
	placeInColumnRandom(290.375, 0.5, 2, 8, roadLanesV, add); //o|
	placeInColumnRandom(290.375, 16.5, 1, 8, roadLanesV, add); //o|
	placeInColumnRandom(290.375, 32.5, 3, 8, roadLanesV, add); //o|
	placeInColumnRandom(290.375, 72.5, 5, 8, roadLanesV, add); //o|
	placeInColumnRandom(290.375, 120.5, 6, 8, roadLanesV, add); //o|
	placeInColumnRandom(290.375, 176.5, 7, 8, roadLanesV, add); //o|
	placeInColumnRandom(290.375, 248.5, 3, 8, roadLanesV, add); //o|
	placeInColumnRandom(290.375, 284.5, 1, 8, roadLanesV, add); //o|

	placeInColumnRandom(294.188, 0.5, 2, 8, roadLanesV, add); //o|
	placeInColumnRandom(294.188, 24.5, 4, 8, roadLanesV, add); //o|
	placeInColumnRandom(294.188, 72.5, 2, 8, roadLanesV, add); //o|
	placeInColumnRandom(294.188, 104.5, 8, 8, roadLanesV, add); //o|
	placeInColumnRandom(294.188, 176.5, 7, 8, roadLanesV, add); //o|
	placeInColumnRandom(294.188, 248.5, 3, 8, roadLanesV, add); //o|
	placeInColumnRandom(294.188, 284.5, 1, 8, roadLanesV, add); //o|

	placeInColumnRandom(319.375, 0.5, 7, 8, roadLanesV, add); //o|
	placeInColumnRandom(319.375, 72.5, 9, 8, roadLanesV, add); //o|
	placeInColumnRandom(319.375, 160.5, 1, 8, roadLanesV, add); //o|
	placeInColumnRandom(319.375, 176.5, 7, 8, roadLanesV, add); //o|
	placeInColumnRandom(319.375, 256.5, 2, 8, roadLanesV, add); //o|
	placeInColumnRandom(319.375, 276.5, 2, 8, roadLanesV, add); //o|

	placeInColumnRandom(323.188, 0.5, 7, 8, roadLanesV, add); //o|
	placeInColumnRandom(323.188, 72.5, 8, 8, roadLanesV, add); //o|
	placeInColumnRandom(323.188, 152.5, 5, 8, roadLanesV, add); //o|
	placeInColumnRandom(323.188, 200.5, 4, 8, roadLanesV, add); //o|
	placeInColumnRandom(323.188, 248.5, 3, 8, roadLanesV, add); //o|
	placeInColumnRandom(323.188, 276.5, 2, 8, roadLanesV, add); //o|

	// !road bottom
	placeInRowRandom(79, 237.5, 4, 6, roadLanesH, add);
	placeInRowRandom(109, 237.5, 4, 6, roadLanesH, add);
	add(entities.roadLaneH1(139, 237.5));
	placeInRowRandom(169, 237.5, 8, 6, roadLanesH, add);
	placeInRowRandom(235, 237.5, 3, 6, roadLanesH, add);
	placeInRowRandom(265, 237.5, 2, 6, roadLanesH, add);

	// ! train bridge
	trainbridge(22, 269.792, true, add);
	trainbridge(22, 274.875, false, add);

	// ! around patrol station / pps
	//anti-campfires for NPCs
	placeInRow(289, 37, 2, 4, entities.dummy4x4, add);
	placeInRow(313, 37, 3, 4, entities.dummy4x4, add);
	placeInRow(287, 41, 3, 4, entities.dummy4x4, add);
	placeInRow(307, 41, 6, 4, entities.dummy4x4, add);
	placeInRow(287, 45, 10, 4, entities.dummy4x4, add);
	placeInRow(287, 49, 10, 4, entities.dummy4x4, add);
	placeInRow(291, 53, 5, 4, entities.dummy4x4, add);
	placeInRow(315, 53, 2, 4, entities.dummy4x4, add);//
	placeInRow(295, 57, 4, 4, entities.dummy4x4, add);
	placeInRow(315, 57, 2, 4, entities.dummy4x4, add);//
	add(entities.collider105x1nofly(292.281, 36.542));//Gunslinger collider

	addScreen(entities.guardpost1(9709, 1353));
	addScreen(entities.guardpost2(9709, 1304));
	addScreen(entities.guardpost3(9709, 1353));
	createBoomgate(302.906, 54.375, 304.344, 57.542, world, map, 0, 0, false);

	add(entities.wagonCoverGreen(303.1875, 49.5));
	add(setFacingRight(entities.wagon(311.875, 46.917)));
	add(setFacingRight(entities.wagonCoverBlue(295.5625, 36.083)));

	patrolStation(307, 39, add);
	add(entities.triggerLadder(304.1875, 39.25)).trigger = (_, client) => goToMap(world, client, 'jail');

	add(entities.retrochairrightB(293.313, 36.667));
	add(entities.shells7(292.375, 38.125));
	add(entities.shells7(293.281, 37.958));
	add(setFacingRight(entities.shells7(291.781, 37.333)));
	createKuler(310.625, 47, add);
	addScreen(entities.drinkWorldGlassWater(9952, 1139)).interact = createCoolDownGive(entities.drinkGlassWaterFreeHeld.type);
	addScreen(entities.drinkWorldGlassEmpty(9969, 1140)).interact = createCoolDownGive(entities.drinkGlassEmptyFreeHeld.type);
	addScreen(entities.drinkWorldGlassEmpty(9960, 1130)).interact = createCoolDownGive(entities.drinkGlassEmptyFreeHeld.type);
	add(setFacingRight(entities.trashbin1(311.938, 48.292)));
	addScreen(setOverrideZ(entities.drinkWorldSparkleCola(9355, 871), 16));

	add(entities.tirePile(289.094, 37.917));
	add(entities.tirePile(325.813, 45.667));
	add(entities.tire(325.938, 47.333));
	add(entities.tire(288.594, 38.708));
	add(entities.woodenpallet1(300.75, 46.25));
	add(entities.woodenpallet1(320.5, 37));
	add(entities.woodenpallet1(296.313, 60.625));
	add(entities.woodenpallet1(293.031, 36.125));
	add(entities.woodenpallet2(306.875, 39.042));
	add(entities.woodenpallet3(305.188, 42.417));
	add(entities.woodenpallet3(325.094, 44.875));
	add(entities.woodenpallet3(301, 46.458));

	add(entities.crate3BSide(307.281, 40.000));
	add(entities.gascanDownLong(307.844, 39.875));

	add(entities.shells7(320.656, 55.75));
	add(entities.shells7(320.625, 58.292));
	add(entities.shells7(320.906, 58.958));
	add(entities.shells7(289.969, 43.875));
	add(entities.shells7(308.563, 50.792));
	add(entities.shells7(305.313, 56.292));
	add(entities.shells7(305.656, 57.5));

	// ! injected
	addCartBuried(165.156, 155.875);
	addCartBuried(124.031, 198.125);
	add(entities.cartWheel(170.406, 157.167));
	add(entities.cartWheel(122.219, 198.125));
	add(entities.bloodfloor3(163.625, 154.833));
	add(entities.bloodfloor3(129.5, 204.042));
	add(entities.bloodfloor3(274.875, 60.208));
	add(entities.bloodfloor3(257.875, 41.708));
	add(entities.bloodfloor3(284.125, 10.208));
	add(entities.bloodfloor3(321.375, 27));
	// Added: 10 / 615
	add(entities.bloodfloor3(129.281, 204.125));
	add(entities.bloodfloor2(154.438, 150.958));
	add(entities.bloodfloor2(153.813, 163.625));
	add(entities.bloodfloor2(328.156, 61.875));
	add(entities.bloodfloor2(258.188, 41.958));
	add(entities.bloodfloor2(272.344, 41.5));
	add(entities.bloodfloor2(284.688, 10.25));
	add(entities.bloodfloor2(346.281, 59.25));
	add(entities.bloodfloor2(130.469, 204.167));
	add(entities.bloodfloorGrip3(157.438, 161.625));
	// Added: 20 / 615
	add(entities.bloodfloorGrip3(128.063, 201.583));
	add(entities.bloodfloorGrip3(260.281, 39.042));
	add(entities.diypistol(164, 155.5));
	add(setFacingRight(entities.diypistol(124.03125, 201.3)));
	add(entities.smg9mm(123.5625, 201.5));
	add(entities.crate1B(156.656, 153.958));
	add(entities.crate1B(294.625, 48.5));
	add(entities.crate1B(117.438, 202.625));
	add(entities.crate1BTall(157.188, 154.708));
	add(entities.crate1BTall(117.563, 202.667));
	add(entities.crateCover2Tall(157.188, 154.708));
	// Added: 30 / 615
	add(entities.wagonCoverGreen(162.000, 161.500));
	add(entities.crateEnclave(158.5, 155.042));
	add(entities.sniperAmmobox(157.813, 160.167));
	add(entities.sniperAmmobox(138.375, 201.958));
	add(entities.wagon(130.719, 204));
	// Added: 40 / 615
	add(entities.bloodfloorGrip4(155.594, 162.75));
	add(entities.bloodfloorGrip4(126.531, 202.625));
	add(entities.bloodfloorGrip4(267.188, 38.042));
	add(entities.bloodfloorGrip4(349.188, 58.458));
	add(entities.bloodfloorGrip4(351.75, 58.042));
	add(entities.bloodwall5(161.563, 161.5));
	add(entities.bloodwall3(122.53125, 212));
	add(entities.baseballbat2(153.938, 164.167));
	add(entities.sewersTrash2(165.719, 154.583));
	add(entities.sewersTrash2(139.219, 198.833));
	// Added: 50 / 615
	add(entities.sewersTrash2(314.969, 51.708));
	add(entities.sewersTrash2(117.156, 200.292));
	add(entities.sewersTrash3(162.875, 159.375));
	add(entities.sewersTrash3(88.813, 138));
	add(entities.sewersTrash3(136.5, 202.375));
	add(entities.sewersTrash3(129.875, 201.75));
	add(entities.sewersTrash3(302.281, 55.792));
	add(entities.sewersTrash3(117.031, 201.458));
	add(entities.sewersTrash3(133.781, 203.208));
	// Added: 60 / 615
	add(entities.trashBychki3(153.625, 163.583));
	add(entities.trashBychki3(156.656, 155.5));
	add(entities.trashBychki3(186.094, 78.542));
	add(entities.trashBychki3(130.813, 203.958));
	add(entities.trashBychki3(129.313, 199.5));
	add(entities.trashBychki3(139.406, 199.625));
	add(entities.trashCan9(165.844, 155.083));
	add(entities.trashCan9(139.281, 200.917));
	add(entities.trashPizzaBox(156.625, 155.875));
	add(entities.trashPizzaBox(122.281, 194.167));
	// Added: 70 / 615
	add(setFacingRight(entities.trashbottle1(157.094, 157.208)));
	add(entities.trashbottle1(88.313, 137.25));
	add(entities.trashbottle1(121.969, 202.25));
	add(entities.trashbottle1(314.156, 50.375));
	add(entities.trashbottle1(127.563, 209));
	add(entities.trashBychki4(156.188, 155.375));
	add(entities.trashBychki4(126.6875, 196.42));
	add(entities.trashBychki4(131.156, 201.917));
	add(entities.trashBychki4(311.031, 49.208));
	// Added: 80 / 615
	add(entities.trashBychki4(123.375, 197.375));
	add(entities.trashBychki4(126.375, 197.375));
	add(entities.trashBychki4(117.813, 201.958));
	add(entities.trashBychki2(154.375, 163));
	add(entities.trashBychki2(300.875, 51.875));
	add(entities.trashBychki2(127.375, 196.958));
	add(entities.trashBychki2(119.781, 196));
	add(entities.trashBychki2(133.844, 203.333));
	add(entities.radroachDead(156.219, 156.292));
	add(entities.radroachDead(130.344, 203.708));
	// Added: 90 / 615
	add(entities.landmineAsh(155.781, 155.417));
	add(entities.landmineAsh(328.156, 61.292));
	add(entities.trashbottlebroken5(164.438, 156.25));
	add(entities.trashbottlebroken5(139.219, 206.042));
	add(entities.trashbottlebroken5(132.188, 212));
	add(entities.toolboxFull(169.5, 156.167));
	add(entities.toolboxFull(135.719, 195.875));
	add(setFacingRight(entities.chicken1eaten(157.406, 155.708)));
	add(entities.chicken1eaten(157.406, 155.5));
	add(entities.chicken1eaten(131.469, 202.25));
	// Added: 100 / 615
	add(entities.chicken1eaten(129.531, 204));
	add(entities.chicken1eaten(129.813, 202.75));
	add(entities.combatKnifeBlood(326.031, 67.083));
	add(setFacingRight(entities.wrench(170.313, 157.292)));
	add(setFacingRight(entities.wrench(136.313, 195.792)));
	add(entities.flareOff1(161.5, 161.208));
	add(entities.gastank3Small(169.063, 155.417));
	add(entities.screwdriverProp(168.344, 155.792));
	add(entities.screwdriverProp(123.844, 198.5));
	add(setFacingRight(entities.mre1(165.563, 155.917)));
	// Added: 110 / 615
	add(entities.mre1(137.406, 196.25));
	addScreen(setOverrideZ(entities.radiosetRadio(5076, 3722), 20));
	tentTriangle(87.656, 139.75, 'blue', 'up', add);
	tentSquare(85.625, 126.5, 'brown', false, add);
	add(entities.cargoTent(83, 126.417));
	add(entities.cargoTentPole(82.313, 126.5));
	add(entities.cargoTentPole(82.313, 123.875));
	// Added: 120 / 615
	add(entities.tent1back3(85.656, 124.25));
	add(entities.roadblock1(82.5, 131.167));
	add(entities.roadblock1(292.313, 36.25));
	add(entities.roadblock1(292.563, 58.458));
	add(entities.roadblock1(297.469, 61));
	add(entities.roadblock1(317.781, 35.417));
	add(entities.roadblock1(321.719, 36.417));
	add(entities.roadblock1(120.094, 194.542));
	add(entities.table1(83.75, 130.292));
	// Added: 130 / 615
	add(entities.crate1A(81, 130.667));
	add(entities.crate1A(137.75, 195.208));
	add(entities.crate1A(119.719, 214.833));
	add(entities.crate1A(295.656, 48.5));
	add(entities.crate1A(285.75, 45.958));
	add(entities.crate1A(142.625, 205.083));
	add(entities.crate1A(117.781, 201.5));
	add(entities.crate1A(157.656, 154.25));
	addScreen(setOverrideZ(entities.clipboardWorldLying(2671, 3127), 7));
	// Added: 140 / 615
	add(entities.shells6(83.156, 130.708));
	add(entities.shells6(296.031, 58.958));
	add(entities.shells6(316.406, 35.875));
	add(entities.shells6(291.781, 51.458));
	add(entities.shells6(316.125, 19.667));
	add(entities.shells6(118.125, 209.125));
	add(entities.shells6(124.188, 202.042));
	add(entities.shells6(131.313, 212.833));
	add(entities.shells6(131.75, 194.542));
	add(entities.shells7(83.031, 130.167));
	// Added: 150 / 615
	// Added: 160 / 615
	add(entities.shells7(316.344, 19.042));
	add(entities.shells7(315.781, 13.042));
	add(entities.shells7(316.313, 12.833));
	add(entities.shells1(80.563, 129.667));
	add(entities.shells1(286.719, 46.875));
	add(entities.shells1(346, 59.792));
	add(entities.shells1(124.344, 199.917));
	add(entities.shells1(140.719, 212.792));
	add(entities.shells1(140.531, 203.708));
	add(entities.shells1(143.156, 196.667));
	// Added: 170 / 615
	addScreen(setOverrideZ(entities.ammoCrateBrownText(2708, 2998), 14));
	addScreen(entities.ammoCrateBrownText(2708, 2998));

	addScreen(setOverrideZ(entities.ammoCrateBrown(9360, 1398), 28));
	addScreen(setOverrideZ(entities.ammoCrateBrown(9360, 1398), 14));
	addScreen(entities.ammoCrateBrown(9360, 1398));

	addScreen(setOverrideZ(entities.ammoCrateGreenText(3918, 4752), 14));
	addScreen(entities.ammoCrateBrownText(3918, 4752));
	addScreen(entities.ammoCrateBrownText(3921, 4840));

	addScreen(setOverrideZ(entities.ammoCrateGreenText(3971, 4675), 14));
	addScreen(entities.ammoCrateGreenText(3951, 4675));
	addScreen(entities.ammoCrateBrownText(3992, 4675));

	addScreen(entities.ammoCrateBrown(4512, 5142));


	// Added: 180 / 615
	add(entities.ammobox2(85.469, 125.167));
	add(entities.ammobox2(88.594, 139.125));
	add(entities.ammobox2(295.406, 49));
	add(entities.ammobox2(292.09375, 36.875));
	add(entities.ammobox2(119.781, 196.417));
	add(entities.stellar1metal(86.313, 124.917));
	addScreen(setOverrideZ(entities.bandagesWorldClean(2757, 2998), 33));
	addScreen(setOverrideZ(entities.bandagesWorldClean(2748, 2998), 37));
	add(entities.barrel2blue(84.438, 125.792));
	add(entities.barrelburied2khaki(87.5, 127.875));
	// Added: 200 / 615
	add(entities.table1long(83.406, 124.25));
	add(entities.radiosetRadio(83.531, 125.333));
	add(entities.radiosetMicOnly(83.156, 125.625));
	addScreen(setFacingRight(entities.drinkWorldMug(2665, 2984))).interact = createCoolDownGive(entities.mug1Inv.type);
	addScreen(entities.drinkWorldMug(2786, 3042)).interact = createCoolDownGive(entities.mug1Inv.type);
	add(entities.campfire(90.5, 132.667));
	add(entities.campfire(306, 71.333));
	addScreen(entities.drinkWorldBeerBrown(2881, 3179));
	// Added: 210 / 615
	addScreen(entities.drinkWorldBeerBrown(3779, 4841));
	add(entities.trashbottle2(89.656, 132.833));
	add(entities.trashbottle2(140.75, 195.792));
	add(entities.trashbottle2(125.969, 195.208));
	add(entities.trashbottle2(119.531, 196.958));
	add(setFacingRight(entities.trashbottle2(118.188, 201.792)));
	add(entities.tent2bottom(87.531, 136.125));
	add(entities.bedroll(86.25, 138.583));
	// Added: 220 / 615
	add(entities.bedroll(136.8125, 209.333));
	add(entities.crate3ASide(89.125, 139.667));
	add(entities.crate3ASide(120.5, 214.917));
	add(entities.crate3ASide(144, 196.542));
	add(entities.ammobox3(88.438, 139.583));
	add(entities.ammobox3(294.813, 49.208));
	add(entities.ammobox3(122.875, 198.375));
	add(entities.ammobox3(123.938, 195.25));
	add(entities.confettiPile1(86.406, 136.75));
	add(entities.confettiGun(86.781, 136.417));
	// Added: 230 / 615
	add(entities.trashCan2(89.281, 136.875));
	add(entities.trashCan7(88.531, 136.333));
	add(entities.trashCan7(124.75, 202.417));
	add(entities.trashCan7(129.063, 199.583));
	add(entities.trashbin1(89.156, 138.167));
	add(entities.trashbin1(141.313, 196.125));
	addCampfireHam(127, 197.75);

	//!coltscouts
	bridgeWoodSmaller(182.825, 84.625, add);
	addScreen(entities.benchSeatH4(6143, 3338));
	addScreen(entities.benchSeatH5(6241, 3334));
	tentTriangle(174, 104, 'brown', 'down', add);
	tentTriangle(167, 107, 'blue', 'down', add);
	tentTriangle(169, 118, 'green', 'up', add);
	buildingColtscouts(187.5, 103.875, add, true);
	buildingColtscouts(192.275, 108.25, add, false);
	buildingColtscouts(192.375, 112.625, add, false);
	tentSquare(196, 115.5, 'green', false, add);
	addCampfireHam(182.25, 111.25);
	add(entities.cargoTent(193.375, 115.375));
	add(entities.cargoTentPole(192.688, 112.875));
	add(entities.cargoTentPole(192.688, 115.292));
	add(entities.coltscoutsFlag(177.25, 107));
	addScreen(entities.sewersBed4(5795, 2701));
	addScreen(entities.benchSeatV4(5754, 2625));
	addScreen(entities.benchSeatV6(5912, 2625));
	addScreen(entities.sewersBed3(5801, 2581));
	addScreen(entities.rock6(5590, 2926));

	addScreen(entities.mostPerila1(4886 - 32, 2395));
	addScreen(entities.mostPerila2(4886 - 32, 2498));
	addScreen(entities.mostPerilaNiz1(4887 - 32, 2394));
	addScreen(entities.mostPerilaNiz2(4887 - 32, 2497));
	addScreen(entities.mostDoska1(4889 - 32, 2398));
	addScreen(entities.mostDoska2(4906 - 32, 2398));
	addScreen(entities.mostDoska3(4923 - 32, 2398));
	addScreen(entities.mostDoska4(4940 - 32, 2398));
	addScreen(entities.mostDoska1(4957 - 32, 2398));
	addScreen(entities.mostDoska2(4974 - 32, 2398));
	addScreen(entities.mostDoska3(4991 - 32, 2398));
	addScreen(entities.mostDoska4(5008 - 32, 2398));
	addScreen(entities.mostDoska2(5025 - 32, 2398));
	addScreen(entities.mostDoska4(5042 - 32, 2398));
	addScreen(entities.mostDoska3(5059 - 32, 2398));
	addScreen(entities.mostDoska1(5076 - 32, 2398));
	addScreen(entities.collider3x075(4872 - 32, 2391));
	addScreen(entities.collider3x075(4947 - 32, 2391));
	addScreen(entities.collider3x075(5015 - 32, 2391));
	addScreen(entities.collider3x075(4872 - 32, 2495));
	addScreen(entities.collider3x075(4947 - 32, 2495));
	addScreen(entities.collider3x075(5015 - 32, 2495));

	addScreen(setOverrideZ(entities.mmBoards3(6001, 2493), -7));
	addScreen(entities.bedrollopen(5550, 2429));
	addScreen(entities.bedroll(5448, 2758));
	addScreen(entities.ammobox3(5313, 2494));
	addScreen(setFacingRight(entities.ammobox2(5304, 2503)));
	addScreen(entities.ammoCrateGreen(5358, 2500));
	addScreen(setOverrideZ(entities.ammoCrateBrownText(5358, 2501), 15));
	addScreen(setFacingRight(setOverrideZ(entities.bowl2(5347, 2502), 33)));
	addScreen(entities.benchtableTaburet(5452, 2801));
	addScreen(setOverrideZ(entities.stableLibraryBook1(5442, 2801), 9));
	addScreen(setOverrideZ(entities.stableLibraryBookPile1(5445, 2802), -5));
	addScreen(entities.medkitGround2(5368, 2749));
	addScreen(entities.medkitGround2(5362, 2762));
	addScreen(entities.potionpurple(5371, 2752));
	addScreen(entities.gardenPochva5(5368, 2825));
	addScreen(entities.gardenPochva6(5378, 2825));
	addScreen(entities.tumba2(5528, 2427));
	addScreen(setOverrideZ(entities.plateGrayStack(5553, 2427), 26));
	addScreen(setOverrideZ(entities.drinkWorldGlassWater(5536, 2427), 16));
	addScreen(entities.mrebox(5377, 2526));
	addScreen(entities.toolboxFull(5367, 2810));
	addScreen(entities.gastank3Small(5305, 2554));
	addScreen(entities.gascanLeftAngle(5318, 2561));
	addScreen(setFacingRight(setOverrideZ(entities.stableLibraryBookOpen3Tall(5389, 2526), 33)));
	addScreen(setOverrideZ(entities.drinkWorldMug(5391, 2527), 27));
	addScreen(entities.trashCan1(5461, 2812));
	addScreen(entities.radio2(5582, 2421));
	addScreen(setOverrideZ(entities.combatKnife(5580, 2422), 15));
	addScreen(entities.powergenerator1(5606, 2484));
	addScreen(entities.gascanLeft(5618, 2469));
	addScreen(entities.gascan2LeftLongAngle(5605, 2463));
	addScreen(entities.crate1A(6303, 2741));
	addScreen(entities.crate1B(6269, 2738));
	addScreen(setOverrideZ(entities.crate3ASide(6269, 2739), 28));
	addScreen(setOverrideZ(entities.crate1B(6296, 2743), 31));
	addScreen(entities.ammoCrateGreenText(6292, 2755));
	addScreen(setOverrideZ(entities.ammobox2(6299, 2756), 19));
	addScreen(setFacingRight(entities.movecart(6179, 2751)));
	addScreen(entities.cardboardbox(6196, 2732));
	addScreen(setOverrideZ(entities.mrebox(6189, 2733), 23));
	addScreen(entities.wateringcanSmallLeft(6183, 2754));
	addScreen(entities.gastank3Big(6238, 2735));
	addScreen(entities.gastankSmall(6231, 2750));
	addScreen(entities.gascan2LeftLongAngle(6239, 2756));
	addScreen(entities.trashbottle1(6119, 2706));
	addScreen(entities.trashbottlebroken1(5600, 3367));
	addScreen(entities.trashCan8(4825, 2365));
	addScreen(entities.trashbottlebroken5(5839, 2204));
	addScreen(entities.trashCan10(6143, 2602));
	addScreen(entities.trashBychki1(5892, 2668));
	addScreen(entities.trashBychki2(5902, 2682));
	addScreen(entities.trashBychki1(5459, 2721));
	addScreen(entities.trashBychki1(6333, 2772));
	addScreen(entities.buildingToilet(5705, 3213));
	addScreen(entities.barrel1yellow(6046, 2517));
	addScreen(setOverrideZ(entities.barrel2red(6067, 2549), 47));
	addScreen(entities.barrel1khaki(6069, 2535));
	addScreen(entities.sewersTrash3(5848, 2947));
	addScreen(setFacingRight(entities.sewersTrash1A(6162, 3164)));
	addScreen(entities.trashbottlebroken2(5784, 3453));
	addScreen(entities.trashCan2(5855, 2605));

	add(entities.rock7(162.594, 105.208));
	add(entities.rock6(163.25, 105.542));
	add(entities.rock5(188.219, 93.333));
	add(entities.rock4(179.719, 138.458));
	add(entities.rock7(181.969, 136.583));
	add(entities.rock2(182.750, 136.667));
	add(entities.rock1(195.719, 130.917));
	add(entities.rock1(197.5, 100));
	add(entities.rock1(185.594, 104.25));
	add(entities.rock2(166, 107.208));
	add(entities.rock2(194.375, 115.625));

	add(entities.pine(179.219, 132.75, 0));
	add(entities.pine(175.063, 121.292, 1));
	add(entities.pine(187.813, 92.625, 1));
	add(entities.pine(165.844, 94.833, 0));
	add(entities.pine(180.781, 97.208, 0));
	add(entities.pine(196.063, 105.083, 1));
	add(entities.pine(206.75, 115.042, 1));
	add(entities.pine(195.906, 125.625, 0));
	add(entities.pine(199.031, 129.667, 1));

	add(entities.tree5(184.781, 134.25, 0));
	add(entities.tree5(179.094, 137.542, 0));
	add(entities.tree5(191.938, 131.875, 1));
	add(entities.tree5(200.938, 117.125, 0));
	add(entities.tree5(196.938, 106.417, 1));
	add(entities.tree5(182.125, 92.5, 0));
	add(entities.tree5(171.75, 105.042, 0));
	add(entities.tree5(161.75, 98.167, 1));
	add(entities.tree5(173.031, 92.792, 1));
	add(entities.tree5(163.156, 121.042, 1));
	add(entities.tree5(176.156, 123.708, 0));

	add(entities.tree8(160.625, 100.083, 0));
	add(entities.tree8(162.125, 113.333, 0));
	add(entities.tree8(168.094, 118.833, 1));
	add(entities.tree8(170.969, 130.292, 1));
	add(entities.tree8(182.719, 132.917, 0));
	add(entities.tree8(188.844, 129.875, 1));
	add(entities.tree8(198.469, 121.583, 1));
	add(entities.tree8(203.719, 111.333, 0));
	add(entities.tree8(191.188, 94.458, 1));
	add(entities.tree8(190.75, 100.083, 1));
	add(entities.tree8(176.844, 93.875, 0));
	add(entities.tree8(178.844, 105.083, 0));
	add(entities.tree8(176.875, 114.792, 0));
	add(entities.tree8(182.75, 121.375, 1));
	add(entities.tree8(172.875, 99.75, 1));

	add(entities.tree4(166.969, 96.833, 1));
	add(entities.tree4(176.094, 97.042, 0));
	add(entities.tree4(172.906, 117.875, 1));
	add(entities.tree4(181.688, 122.75, 0));
	add(entities.tree4(185.563, 137.417, 0));
	add(entities.tree4(178.781, 142.083, 1));
	add(entities.tree4(173.969, 134.208, 1));
	add(entities.tree4(201.844, 124.833, 0));
	add(entities.tree4(195.063, 129.875, 1));
	add(entities.tree4(197.969, 109.167, 0));
	add(entities.tree4(194.188, 97, 1));
	add(entities.tree4(185.156, 97.958, 1));
	add(entities.tree4(161.969, 103.958, 1));
	add(entities.pine4(160.969, 114.958, 0));
	add(entities.pine4(168.906, 119.542, 0));
	add(entities.pine4(176.094, 128.958, 0));
	add(entities.pine4(171.813, 131.167, 0));
	add(entities.pine4(190.156, 134.125, 0));
	add(entities.pine4(195.563, 110.167, 0));
	add(entities.pine4(199.938, 104.833, 0));
	add(entities.pine4(180.031, 101.792, 0));
	add(entities.pine4(171.188, 94.375, 0));
	add(entities.pine4(170.531, 106.042, 0));
	add(entities.pine4(188.031, 115.167, 0));
	add(entities.pine3(171.969, 123.208, 0));
	add(entities.pine3(165.813, 127.167, 0));
	add(entities.pine3(180.031, 118.125, 0));
	add(entities.pine3(187.375, 123, 0));
	add(entities.pine3(183.813, 139.458, 0));
	add(entities.pine3(187.969, 141, 0));
	add(entities.pine3(200.719, 127.542, 0));
	add(entities.pine3(204.5, 114.167, 0));
	add(entities.pine3(197.875, 99.167, 0));
	add(entities.pine3(184.125, 102.208, 0));
	add(entities.pine3(174.438, 98.083, 0));
	add(entities.pine3(164.781, 98.625, 0));
	add(entities.pine3(174.906, 135.917, 0));

	add(entities.tree7(164.125, 125.208, 0));
	add(entities.tree7(178.156, 119.458, 0));
	add(entities.tree7(190.25, 120.167, 1));
	add(entities.tree7(190.938, 135.708, 1));
	add(entities.tree7(196.844, 96.917, 1));
	add(entities.tree7(169.844, 95.625, 0));
	add(entities.tree7(178.656, 98.125, 1));
	add(entities.tree7(164.063, 103.25, 0));
	add(entities.tree7(166.063, 110.833, 1));
	add(entities.tree7(183.781, 127, 0));

	add(entities.tree3(179.688, 91.833));
	add(entities.tree3(169.688, 100.792));
	add(entities.tree3(169.688, 124.583));
	add(entities.tree3(188.406, 116.125));
	add(entities.tree3(200.938, 106.917));
	add(entities.tree3(186.344, 96.917));
	add(entities.tree3(174.844, 140.208));
	add(entities.tree2(184.25, 129.083));
	add(entities.tree2(186.719, 119.917));
	add(entities.tree2(184.75, 104.208));
	add(entities.tree2(173.844, 94.167));
	add(entities.tree2(163.563, 97.375));
	add(entities.tree2(164, 106.875));
	add(entities.tree2(172.938, 126.083));
	add(entities.tree2(185.938, 143.083));
	add(entities.tree2(181.531, 137));

	addScreen(entities.tree3(4887, 2311));
	addScreen(entities.tree2(4792, 2264));
	add(entities.pine3(148.125, 91.125, 0));
	addScreen(entities.tree3(5666, 2068));

	//! camp near saloon
	const moveX1 = 62;
	const moveX2 = 63.5;
	const moveX2x = moveX2*32;
	const moveX3 = 60.5;
	const moveX3x = moveX3*32;
	const moveX4 = 57.75;
	const moveX5 = 50;

	const moveY1 = -1;
	const moveY2 = -3.5;
	const moveY2x = moveY2*24;
	const moveY3 = 0;
	const moveY3x = moveY3*24;
	const moveY4 = 5;
	const moveY5 = -6;
	tentLong(192.5 - moveX1, 80.75 + moveY1, add);
	add(entities.bed2Left(190.75 - moveX1, 78.375 + moveY1));
	add(entities.alarmclock(189.875 - moveX1, 80.625 + moveY1));
	add(entities.pistol10mm(190.375 - moveX1, 79.542 + moveY1));
	add(entities.table1(190.25 - moveX1, 79.5 + moveY1));
	add(entities.plateGrayStack(193.531 - moveX1, 80.208 + moveY1));
	add(entities.gardenPochva5(194.344 - moveX1, 79.125 + moveY1));
	add(entities.gardenPochva6(194.25 - moveX1, 79.125 + moveY1));
	add(entities.gascan2RightAngle(193.563 - moveX1, 78.792 + moveY1));
	add(entities.movecart(194.281 - moveX1, 79.958 + moveY1));
	add(entities.mrebox(194.281 - moveX1, 80.75 + moveY1));

	add(entities.benchtableTableSmallerB(190 - moveX2, 86 + moveY2));
	add(entities.benchtableBenchRuinedB(190 - moveX2, 84 + moveY2));
	add(entities.benchtableBenchB2(190 - moveX2, 86.042 + moveY2));
	addScreen(setOverrideZ(entities.drinkWorldWhiskey(6048 - moveX2x, 2065 + moveY2x), 42));
	addScreen(setOverrideZ(entities.plateGray(6058 - moveX2x, 2065 + moveY2x), 39));

	add(entities.benchtableBenchRuined2(195 - moveX3, 86 + moveY3));
	add(entities.benchtableTableRuinedSmaller(195 - moveX3, 86 + moveY3));
	add(entities.benchtableBench2(195 - moveX3, 84 + moveY3));
	addScreen(setOverrideZ(entities.plateGray(6254 - moveX3x, 2065 + moveY3x), 51));
	add(entities.lanternOnWall(194.594 - moveX3, 86.042 + moveY3));
	add(entities.boxPassword(195.688 - moveX3, 85.708 + moveY3));

	addCampfireHam(184.75 - moveX4, 80.75 + moveY4);
	//add(entities.benchSeatH6(184.813 - moveX4, 78.208 + moveY4));
	add(entities.benchSeatH4(184.781 - moveX4, 81.167 + moveY4));


	add(entities.benchtableBenchRuined3B(189.031 - moveX5, 90.458 + moveY5));
	add(entities.crate3A(188 - moveX5, 91.75 + moveY5));
	add(entities.crateCover4(190.125 - moveX5, 92.042 + moveY5));
	add(entities.mrebox(188.969 - moveX5, 92.292 + moveY5));
	add(entities.crate1A(190.125 - moveX5, 92.042 + moveY5));
	addScreen(setFacingRight(entities.sewersTrash1B(4398, 2053)));
	addScreen(entities.rock2(3933, 2088));


	addScreen(entities.tumba3(4209, 1958));
	addScreen(entities.stableSchoolSit(4239, 1923));
	addScreen(entities.hotdogStand1(4354, 1949));
	addScreen(entities.hotdogStand2(4354, 1950));
	addScreen(entities.graffitiA5(4331, 1950));

	addScreen(entities.sewersTrash2(4579, 1903));
	addScreen(entities.trashCan1(4429, 2053));
	addScreen(entities.trashCan5(4426, 2057));
	addScreen(entities.trashBychki2(4260, 1957));
	addScreen(entities.rock3(4213, 1963));
	addScreen(entities.trashbottle1(4564, 1995));
	addScreen(entities.trashbottlebroken3(4452, 1944));
	addScreen(entities.clothesrack1(4587, 2217));
	addScreen(entities.ammoCrateBrownText(4473, 1932));
	addScreen(setOverrideZ(entities.ammoCrateGreenText(4473, 1933), 16));
	add(entities.ammobox2(139.188, 80.833));
	add(entities.rock7(139.031, 79.375));
	add(entities.rock5(138.375, 79.708));
	add(entities.sewersBed7(124.969, 83.917));
	addScreen(entities.rock4(4715, 2452));

	add(entities.pine(120.875, 84.083, 0));
	add(entities.pine4(144.156, 84.375, 0));
	add(entities.pine5(134.406, 79.042, 0));
	add(entities.tree7(133.563, 78.125, 0));
	add(entities.tree5(126.406, 78.583, 0));
	add(entities.tree5(137.156, 87.292, 0));
	add(entities.tree4(124.75, 79.042, 0));
	add(entities.pine3(142.375, 79.125, 0));
	add(entities.tree3(124.938, 88.333));
	add(entities.tree2(141.469, 84.875));
	add(entities.tree2(123.25, 82.5));
	/*add(entities.tree3(157.406, 121.708));
	add(entities.tree5(169.25, 90.5, 0));
	add(entities.tree5(157.781, 97.208, 1));
	add(entities.pine4(156.594, 120.583, 0));
	add(entities.pine5(183.031, 133.375, 0));
	add(entities.pine5(183.656, 148.875, 0));
	add(entities.tree4(183, 115.458, 0));
	add(entities.tree7(173.281, 120.417, 0));
	add(entities.pine3(170.906, 117.333, 0));
	add(entities.tree4(163.25, 119.5, 0));
	add(entities.tree5(161.25, 117.5, 0));
	add(entities.pine(172.938, 114.625, 1));
	add(entities.pine(185.469, 108.667, 0));
	add(entities.pine3(172.281, 105.417, 0));
	add(entities.pine(167.031, 107, 0));
	addTree(159.781, 111.333, 0);
	add(entities.tree5(170.969, 110.875, 0));
	add(entities.pine4(178.063, 144.292, 0));
	add(entities.tree4(188.844, 137.167, 0));
	add(entities.tree4(185.063, 124.875, 0));
	add(entities.tree4(169, 130.75, 0));
	add(entities.tree(178.156, 100.292, 0));
	add(entities.pine5(176.063, 91.667, 0));
	add(entities.tree5(172.281, 95.708, 0));
	add(entities.pine5(169.75, 101.208, 0));
	add(entities.pine4(164.875, 100.667, 0));
	add(entities.pine5(173.969, 110.75, 0));
	add(entities.pine5(184.281, 119.125, 0));
	add(entities.pine3(170.688, 129.042, 0));
	add(entities.tree5(179.469, 135.292, 0));
	add(entities.pine4(181.281, 137.792, 0));
	add(entities.pine(193.313, 90.083, 1));
	add(entities.tree8(191.75, 91.917, 0));
	add(entities.tree5(175.594, 106.542, 1));
	add(entities.tree4(173.375, 104.333, 0));
	add(entities.pine(202.563, 107.75, 0));
	add(entities.tree8(182.125, 93.25, 0));
	add(entities.tree5(189.781, 100.75, 0));
	add(entities.tree5(195.813, 98.25, 1));
	add(entities.pine5(176.313, 123.667, 0));
	addTree(200.063, 95.25, 3);
	add(entities.pine3(199.125, 96.792, 0));
	add(entities.tree3(188.375, 102.25));
	add(entities.pine3(201.375, 109, 0));
	add(entities.pine(192.875, 143.042, 0));
	add(entities.tree5(196.563, 137.208, 0));
	add(entities.pine4(172.281, 122.292, 0));
	add(entities.pine5(193.688, 130.208, 0));
	add(entities.pine(205.188, 123.625, 1));
	add(entities.tree5(200.875, 117.417, 0));
	add(entities.pine(196.094, 116.667, 0));
	add(entities.tree7(198.188, 110.875, 0));
	add(entities.pine3(183.063, 120.333, 0));
	add(entities.tree5(192.594, 126.208, 0));
	add(entities.tree4(194.594, 124.583, 0));
	add(entities.pine5(203.625, 128.208, 0));
	add(entities.pine3(206.125, 122.542, 0));
	add(entities.pine3(202.75, 124.208, 0));
	add(entities.tree5Stump1(166.125, 112.458));
	add(entities.pine5(190.656, 140.958, 0));
	add(entities.pine3(180.188, 138.625, 0));
	add(entities.pine5Stump(174.75, 134.458));
	add(entities.tree4Stump(156.281, 103.292));
	add(entities.treeStump1(155.125, 113.917));
	add(entities.tree5Stump1(184.906, 95.917));
	add(entities.pine4(166.063, 79.875, 0));
	add(entities.pine3(192.656, 131.375, 0));
	add(entities.tree5(179.156, 85.667, 1));
	add(entities.pine(213.594, 118.833, 1));
	add(entities.tree5(211.125, 119.917, 0));
	add(entities.pine5(211.531, 116.333, 0));
	add(entities.tree7(212.063, 111.958, 0));
	add(entities.rock4(183.406, 134.042));
	add(entities.largeLeafedBush4(179.406, 85.417));
	add(entities.largeLeafedBush1(179.563, 86));
	add(entities.largeLeafedBush3(178.938, 86.167));
	add(entities.largeLeafedBush2(175.469, 92.458));
	add(entities.largeLeafedBush3(177, 92.375));
	add(entities.largeLeafedBush1(158.188, 97.792));
	add(entities.pine4Stump(166, 124.583));
	add(entities.largeLeafedBush3(192.281, 90.708));
	add(entities.pine4(171.75, 87.833, 0));
	add(entities.rock7(184.719, 88.708));
	add(entities.rock2(185.5, 88.958));*/

	add(entities.benchtableBenchRuinedB(137.938, 200.75));
	// Added: 250 / 615
	add(setOverrideZ(entities.crate3A(123.875, 201.042), 11));
	add(entities.crate3A(124.375, 201.042));
	add(entities.crate3B(123.375, 201.042));
	// Added: 260 / 615
	add(entities.mrebox(141.719, 204.542));
	add(entities.mrebox(142.75, 204.208));
	add(entities.mrebox(139.1875, 211.25));
	add(entities.sewersTrash1A(136.375, 195.75));
	add(entities.trashCan3(126.563, 208.833));
	add(entities.trashCan3(128.813, 200.542));
	// Added: 270 / 615
	add(entities.trashbottlebroken4(118.969, 198.417));
	add(entities.trashbottlebroken4(129.906, 199.708));
	add(entities.trashbottlebroken4(129.313, 199.833));
	add(entities.trashbin2a(311.531, 39.833)).interact = (_, { pony }) => unholdItem(pony);
	// Added: 280 / 615
	add(entities.crateCover4(294.625, 48.5));
	add(entities.gascan2RightAngle(127.5, 207.292));
	// Added: 290 / 615
	add(entities.movecart(301.375, 48.625));
	add(entities.movecart(128.594, 205.208));
	// Added: 300 / 615
	add(setFacingRight(entities.hedgehog(283.031, 63.208)));
	add(entities.hedgehog(289.563, 71.042));
	add(entities.hedgehog(288.625, 26.125));
	add(setFacingRight(entities.hedgehog(323.813, 71.583)));
	add(entities.hedgehog(318.906, 27.292));
	add(entities.hedgehog(323.281, 27.958));
	add(setFacingRight(entities.hedgehog(294.938, 24.583)));
	add(entities.hedgehog(277, 66.167));
	add(setFacingRight(entities.hedgehog(318.063, 70.375)));
	add(entities.hedgehog(334.75, 62.375));
	// Added: 310 / 615
	add(entities.hedgehog(333.531, 65.875));
	add(entities.hedgehog(295.5, 71.083));
	add(entities.hedgehog(118.188, 199.208));
	addScreen(setOverrideZ(entities.signStop(9349, 1408), -14));
	add(entities.skull1left(131.094, 204.833));
	add(entities.skull1left(127.9375, 194.625));
	add(entities.shells4(295.438, 58.667));
	add(entities.shells4(317.313, 35.708));
	// Added: 320 / 615
	add(entities.shells4(319.25, 56.583));
	add(entities.shells4(142.313, 195.667));
	add(entities.shells4(119.156, 194.5));
	add(entities.shells4(122.813, 211.875));
	add(entities.shells4(120.28125, 202));
	add(entities.deadPony2(323.5, 57.667));
	// Added: 330 / 615
	add(entities.deadPony2(129.625, 203.625));
	add(entities.radiosetFull(139, 194.875));
	add(entities.table1metal(311.344, 47.083));
	add(entities.barrel1blue(301.688, 39.25));
	add(entities.barrel1blue(286.313, 54));
	add(setFacingRight(entities.barrel1blue(142.188, 206.667)));
	add(setFacingRight(entities.barrel1khaki(300.938, 39.667)));
	// Added: 340 / 615
	add(entities.barrel1khaki(287.625, 56.208));
	add(entities.barrel1khaki(142.719, 205.875));
	add(entities.barrel1redTall(301.688, 39.25));
	add(entities.barrel1redTall(142.719, 205.875));
	add(entities.skull4(129.781, 203.25));
	add(entities.skullBuried2(324.625, 58.542));
	add(entities.skullBuried2(132.219, 203.542));
	// Added: 350 / 615
	add(entities.shells5(325.875, 60.125));
	add(entities.shells5(275.125, 60.542));
	add(entities.shells2(309.906, 59.292));
	add(entities.shells2(320.594, 37.75));
	add(entities.shells2(140.219, 203.375));
	add(entities.sewersTrash1B(312.469, 50.583));
	add(entities.sewersTrash1B(314.5, 36.958));
	add(entities.sewersTrash1B(129.063, 199.042));
	add(entities.sniperWeapon(292.65625, 36.583333333333336));
	add(setFacingRight(entities.sniperWeapon(120.656, 194.917)));
	// Added: 360 / 615
	add(entities.cardboardbox(137.688, 196.125));
	add(entities.cardboardbox(139.188, 211.917));
	add(entities.barberPole(293.281, 58));
	add(entities.barberPole(291.813, 58));
	add(entities.barberPole(293.15625, 36.25));
	add(entities.barberPole(291.46875, 36.25));
	add(entities.barberPole(321, 36.708));
	// Added: 370 / 615
	add(entities.barberPole(119.375, 194));
	add(entities.barberPole(122.5, 194));
	add(entities.barberPole(125.5, 194));
	add(entities.barberPole(142, 210));
	add(entities.barberPole(142, 213));
	add(entities.teapot1(305.344, 72.042)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	addScreen(entities.drinkWorldMug(9779, 1739)).interact = createCoolDownGive(entities.mug1Inv.type);
	add(entities.trashCan3(305.21875, 73.625));
	add(entities.trashCan11(305.40625, 73.75));
	add(entities.powergenerator1(127.281, 208.625));
	add(entities.gastankSmall(302.719, 47.625));
	// Added: 380 / 615
	add(entities.gastankSmall(326.125, 40.542));
	add(setOverrideZ(entities.crate3ASide(118.469, 208.917), 9));
	add(entities.crate3BSide(118.406, 208.917));
	add(entities.trashCan10(131.5, 203.5));
	add(entities.trashCan10(127.781, 197.542));
	add(entities.trashCan10(117.75, 203.125));
	add(entities.trashCan1(130.344, 202.667));
	add(entities.trashCan1(125.031, 202.25));
	add(entities.trashCan1(129.781, 199.542));
	// Added: 390 / 615
	add(entities.trashCan6(301.531, 59.708));
	add(entities.stoneWallPole1(128, 194));
	add(entities.stoneWallPole1(132, 194));
	add(entities.stoneWallPole1(126, 194));
	add(entities.stoneWallPole1(119, 194));
	add(entities.stoneWallPole1(119, 196));
	add(entities.stoneWallPole1(119, 198));
	add(entities.stoneWallPole1(125, 214));
	// Added: 400 / 615
	add(entities.stoneWallPole1(123, 214));
	add(entities.stoneWallPole1(121, 214));
	add(entities.stoneWallPole1(119, 214));
	add(entities.stoneWallPole1(119, 212));
	add(entities.stoneWallPole1(133, 214));
	add(entities.stoneWallPole1(131, 214));
	add(entities.stoneWallPole1(138, 214));
	add(entities.stoneWallPole1(140, 214));
	add(entities.stoneWallPole1(142, 214));
	add(entities.stoneWallPole1(142, 209));
	// Added: 410 / 615
	add(entities.stoneWallPole1(142, 207));
	add(entities.stoneWallPole1(136, 214));
	add(entities.stoneWallBeamH1(124, 214));
	add(entities.stoneWallBeamH1(122, 214));
	add(entities.stoneWallBeamH1(127, 194));
	add(entities.stoneWallBeamH1(132, 214));
	add(entities.stoneWallBeamH1(139, 214));
	add(entities.stoneWallBeamH1(137, 214));
	add(entities.stoneWallBeamV1(119, 212));
	add(entities.stoneWallBeamV1(119, 194));
	// Added: 420 / 615
	add(entities.stoneWallBeamV1(119, 196));
	add(entities.stoneWallBeamV1(142, 207));
	house5(122.5, 212, add);
	add(entities.graffitiRaidKlan(122.5, 212));
	add(entities.benchtableTableRuinedB(137.938, 200.5));
	benchFront(127, 195.25, 'broken');
	add(entities.benchtableTaburet(119.688, 194.917));
	tentSquare(140, 197, 'blue', false, add);
	tentTriangle(138, 212.25, 'brown', 'up', add);
	const addTentPathException = () => {
		for (let x = 0; x < PATH_FINDER_NODES_STEP * 2; x += PATH_FINDER_NODES_STEP) {
			for (let y = 0; y < PATH_FINDER_NODES_STEP * 10; y += PATH_FINDER_NODES_STEP) {
				overrideFinderNode(138 + x, 208 + y, map, PathColliderNode.CollisionNoFlying);
			}
		}
	};
	add(entities.ducttape(122.844, 198.792));
	add(entities.benchtableBenchB(137.938, 198.5));
	add(entities.bloodfloortriangle(128.969, 201.958));
	add(entities.cruxi1(135.969, 214.417));
	add(entities.cruxi1(140.688, 225.083));
	// Added: 440 / 615
	add(entities.cruxi2(133.625, 219.917));
	add(entities.workbench(134, 195.375));
	add(entities.table1wide(122.625, 201.083));
	add(entities.table1wide(124.156, 201.083));
	add(entities.table1wide(139.219, 194.792));
	add(entities.table1wide(140.781, 194.792));
	add(entities.gunsmithMess(122.5625, 201.71));
	addScreen(setOverrideZ(entities.drinkWorldWhiskey(3972, 4826), 30));
	addScreen(setOverrideZ(entities.drinkWorldVodka(3915, 4842), 22));
	addScreen(setOverrideZ(entities.drinkWorldBeerGreen(3944, 4828), 20));
	addScreen(setOverrideZ(entities.drinkWorldBeerBrown(3940, 4827), 23));
	// Added: 450 / 615
	add(entities.grenade(124.40625, 201.25));
	add(setOverrideZ(entities.crate3B(143.781, 195.583), 11));
	add(entities.crate3A(143.781, 195.583));
	add(setFacingRight(entities.barrel1red(122.063, 200.875)));
	add(entities.barrel1red(288.531, 56.417));
	add(entities.barrel1red(326.094, 44.792));
	add(entities.barrel1yellow(121.469, 201.583));
	add(entities.barrel1yellow(118.563, 210.917));
	// Added: 460 / 615
	add(entities.gastank3Tall(126.719, 207.458));
	add(entities.gascanUp(126.5, 208.542));
	add(entities.skeletonCart(130.719, 204));
	add(entities.skull6(129.656, 204.042));
	add(entities.bloodfloorGrip1(131.906, 199.542));
	add(entities.bloodfloorGrip1(316.375, 13.667));
	add(entities.bloodfloorGrip2(130.625, 205.333));
	add(entities.bloodwall2(121.34375, 212));
	// Added: 470 / 615
	add(entities.candy1(140.125, 194.875));
	add(setFacingRight(entities.capMedkitDecoration(141, 194.833)));
	addScreen(setOverrideZ(entities.drinkWorldBeerBrown(4513, 4682), 14));
	addScreen(entities.drinkWorldBeerGreen(4492, 4679));
	addScreen(setOverrideZ(entities.drinkWorldBeerGreen(4477, 4677), 8));
	add(entities.trashbottlebroken2(139.844, 194.917));
	add(entities.trashbottlebroken2(138.125, 212.333));
	// Added: 480 / 615
	add(entities.trashCan5(129.313, 203.417));
	add(entities.trashbottlebroken1(141.344, 196.583));
	add(entities.trashbottlebroken3(140.813, 196.167));
	add(entities.trashbottlebroken3(130.094, 203.792));
	add(entities.trashbottlebroken3(132.594, 211.083));
	add(entities.trashCan8(137.531, 200.375));
	add(entities.blood2a(139.094, 212.333));
	add(entities.skeleton2(138.469, 212.375));
	add(setFacingRight(entities.skull3(122.78125, 212.208)));
	add(entities.skullStick1(132, 194.333));
	// Added: 490 / 615
	add(entities.skullBuried1(129.688, 188.167));
	add(entities.cage3(118.688, 187.542));
	add(entities.cageBroken1(119.406, 188.375));
	add(entities.cageBroken2(120.719, 187.208));
	add(entities.cage2new(141.188, 206.375));
	add(entities.cage2new(136.656, 194.708));
	add(entities.cage2newtop(141.188, 207.333));
	add(entities.cage2newtop(136.656, 195.667));
	add(entities.cage1(141.563, 205.25));
	add(entities.cage1(119.969, 213));
	// Added: 500 / 615
	add(entities.cage1top(141.594, 205.875));
	add(entities.cage1top(119.969, 213.625));
	add(entities.crate1ATall(295.156, 49.083));
	add(entities.crateCover2(295.656, 48.5));
	add(entities.crateCover3Tall(295.156, 49.083));
	add(entities.roadblockV(287.563, 41.375));
	add(entities.roadblockV(325.75, 50.792));
	add(entities.roadblockV(144, 196.833));
	add(entities.roadblockV(118.344, 209.208));
	add(entities.barrel2yellow(290.25, 56.167));
	// Added: 510 / 615
	add(entities.barrel1yellowTall(288.125, 56.458));
	add(setFacingRight(entities.barricadeH1(295.969, 35.25)));
	add(entities.barricadeH1(318.344, 59.292));
	add(entities.barricadeH1(134.063, 194.667));
	add(entities.barricadeH1(137.906, 194.667));
	add(entities.barricadeH1(128.656, 214.5));
	add(entities.fridgeMediumOldFront(324.688, 39.292));
	add(entities.katushka(325.156, 56.708));
	add(entities.sofa2(309.719, 39.125));
	add(entities.tirePile(301.781, 47.167));
	// Added: 520 / 615
	add(entities.barrel1khakiTall(326.031, 44.792));
	add(entities.gastank2Big(325.75, 39.708));
	add(entities.gastankBig(285.125, 47.083));
	add(entities.gastank2Tall(285.375, 48.042));
	add(entities.gastank2Tall(302.563, 46.875));
	add(setOverrideZ(entities.crate3ASide(312.156, 48.125), 9));
	add(entities.crate3BSide(312.156, 48.125));
	add(entities.shells3(323.344, 54.083));
	// Added: 540 / 615
	add(entities.shells3(288.594, 38.208));
	add(entities.shells3(138.344, 212.833));
	add(entities.shells3(120.5, 200.833));
	add(entities.shells3(123.125, 199.625));
	add(entities.machetev1(322.219, 27.375));
	// Added: 550 / 615
	add(entities.lanternOn(311, 39.292));
	add(entities.lanternOn(121.031, 194.458));
	// Added: 560 / 615
	add(entities.deadChar7a(328.031, 63.583));
	add(entities.deadChar7a(122.281, 194.625));
	add(entities.deadChar7b(331.188, 62.583));
	add(entities.deadChar7b(131.719, 202.708));
	add(entities.movecartBlood(128.531, 205.208));
	add(entities.deadHangedBlood(163.15625, 232.167));
	add(setFacingRight(entities.deadHangedShadow(164.125, 231.625)));
	add(entities.deadChar4(154.406, 163.833));
	add(entities.deadChar6(164.469, 155));
	add(entities.plateGray(157.406, 155.292));
	addScreen(setOverrideZ(entities.plateGray(3945, 4678), 2));
	addScreen(entities.plateGray(3943, 4677));
	// Added: 570 / 615
	add(entities.deadChar5(130.781, 204.292));
	addScreen(setOverrideZ(entities.mrebox(4556, 4910), 28));
	add(entities.trashCan4(128.125, 195.5));
	addScreen(setOverrideZ(entities.plateGray(4388, 4813), 39));
	add(entities.barberWireH(121, 194));
	add(entities.barberWireH(124, 194));
	add(entities.bedrollopen(137.3125, 210.5));
	add(entities.plateGrayStack(139.21875, 209.42));
	// Added: 580 / 615
	add(entities.benchtableTableRuined(138, 204.958));
	add(entities.benchtableBenchRuined3(138, 203));
	add(entities.benchtableBenchRuined2(138, 205));
	add(entities.trashBychki1(124.281, 194.875));
	add(entities.trashBychki1(129, 199));
	add(entities.barberWireV(142, 210));
	add(entities.barrelburied1red(117.531, 205.792));
	// Added: 590 / 615
	add(entities.trashCan11(130.094, 199.542));
	addScreen(entities.drinkWorldVodka(4055, 5019));
	add(entities.cookiePony(140.719, 195.208));
	add(entities.deadChar12(275.969, 60.25));
	add(entities.deadChar10(322.656, 27));
	add(entities.deadChar8(285.75, 10.375));
	// Added: 600 / 615
	add(entities.bloodfloorGrip2(285.031, 6.042));
	add(entities.bloodfloorGrip1(284.75, 3.083));
	add(setFacingRight(entities.bloodfloorGrip1(285.438, 0)));
	add(entities.deadChar11(313.438, 12.042));
	add(entities.bloodfloorGrip4(313.938, 11.792));
	add(entities.bloodfloor3(312.344, 12.042));
	add(entities.bloodfloor3(312.063, 12));
	add(setFacingRight(entities.bloodfloor3(314.375, 11.667)));
	add(entities.deadChar9(258.75, 41.958));
	add(entities.shells6(271.5, 42.542));
	// Added: 610 / 615
	add(entities.shells7(273.063, 43.5));
	add(entities.shells7(271.688, 44.708));
	add(entities.shells7(270.031, 40.958));
	add(entities.shells7(275.156, 44.375));

	addScreen(setOverrideZ(entities.drinkWorldDrapis(3190, 435), 44));
	addScreen(entities.drinkWorldLemonadeBottle(5098, 79));
	// !raid
	add(entities.lanternOnWall(142, 207.375));
	add(entities.lanternOn(123.4375, 212.25));

	// New Map Stuff (Saloon and Cliff Town)
	add(setOverrideZ(entities.alarmclock(105.25,60.833333333333336), 13));
	add(setOverrideZ(entities.alarmclock(112.1875,71.20833333333333), 48));
	add(entities.ammobox2(103.34375,61.875));
	add(entities.ammobox2(105.09375,57.125));
	add(entities.ammobox2(172.40625,30.5));
	add(entities.ammobox2(184.53125,15.375));
	add(entities.ammobox2(214.4375,4));
	add(entities.ammobox2(218,4));
	add(setOverrideZ(entities.ammobox2(83.1875,59.75), 62));
	add(entities.ammobox2(87.125,59.291666666666664));
	add(entities.ammobox3(104.9375,56.833333333333336));
	add(entities.ammobox3(172.53125,30));
	add(entities.ammobox3(184.375,15.166666666666666));
	add(entities.ammobox3(218.25,3.625));
	add(entities.ammobox3(86.5,59.291666666666664));
	add(entities.ammoCrateBrown(124.40625,74.33333333333333));
	add(entities.ammoCrateBrown(142.125,23.958333333333332));
	add(entities.ammoCrateBrown(214.96875,4.791666666666667));
	add(setOverrideZ(entities.ammoCrateBrownText(142.3125,24), 16));
	add(entities.ammoCrateBrownText(95.84375,54.583333333333336));
	add(setOverrideZ(entities.ammoCrateGreen(125.09375,74.54166666666667), 21));
	add(entities.ammoCrateGreen(143.46875,23.958333333333332));
	add(entities.ammoCrateGreen(177.4375,21.166666666666668));
	add(entities.ammoCrateGreenText(125.75,74.33333333333333));
	add(entities.ammoCrateGreenText(81.9375,60.916666666666664));
	add(entities.apple(20.09375,168.54166666666666));
	add(entities.apple(251.4375,215.25));
	add(setOverrideZ(entities.appleGreen(203.125,18.375), 29));
	add(entities.appleGreen(323.75,232.91666666666666));
	add(entities.balloonLargeTied3(172.03125,29.25));
	add(entities.balloonSmallFloor2(172.375,29.041666666666668));
	add(setOverrideZ(entities.bandagesHeldDirty(95.59375,63), 9));
	add(setOverrideZ(entities.bandagesWorldClean(182.469, 32.833), 35));
	add(entities.bandagesWorldClean(96.1875,60.083333333333336));
	add(entities.barberPole(206.46875,0.041666666666666664));
	add(entities.barberPole(206.46875,12.875));
	add(entities.barberPole(206.46875,3.7916666666666665));
	add(entities.barberPole(206.46875,9.833333333333334));
	add(entities.barberWireV(206.46875,0.5));
	add(entities.barberWireV(206.46875,9.875));
	add(entities.barrel1blue(99.34375,56.958333333333336));
	add(entities.barrel1blueTall(147.28125,16.166666666666668));
	add(entities.barrel1khaki(111.53125,59.916666666666664));
	add(entities.barrel1khaki(146.90625,15.916666666666666));
	add(entities.barrel1khaki(178.125,19.166666666666668));
	add(entities.barrel1khaki(182.4375,32.833333333333336));
	add(entities.barrel1khakiTall(152.46875,13.583333333333334));
	add(entities.barrel1red(97.40625,76.625));
	add(entities.barrel1redTall(177.78125,19.166666666666668));
	add(entities.barrel1yellow(109.125,70.29166666666667));
	add(entities.barrel1yellow(147.75,16.166666666666668));
	add(entities.barrel1yellow(153.46875,12.833333333333334));
	add(entities.barrel1yellow(82.3125,60.166666666666664));
	add(entities.barrel1yellow(97.75,77.29166666666667));
	add(entities.barrelburied2red(153.09375,13.791666666666666));
	add(entities.barrelburied2yellow(133.4375,30.166666666666668));
	add(entities.barrelburied1blue(154.40625,13.791666666666666));
	add(entities.barrelburied1blue(79.46875,52.833333333333336));
	add(entities.barrelburied1red(111.03125,58.875));
	add(entities.barrelburied1yellow(203.59375,20.5));
	add(entities.barrelburied1blue(128.438, 12.667));
	add(entities.barricadeH1(108.65625,58.416666666666664));
	add(entities.barricadeH1(113.4375,69.54166666666667));
	add(entities.barricadeH1(134.9375,11.625));
	add(entities.barricadeH1(170.40625,12.166666666666666));
	add(entities.barricadeH1(77.59375,67.625));
	add(entities.barricadeH1(95.03125,54));
	add(entities.bathOldSide(198.96875,2.2916666666666665));
	add(entities.bathRuined(202.125,3.0416666666666665));
	add(entities.bathRuinedSide(167.65625,22));
	add(entities.bathRuinedSide(198.15625,4.5));
	add(entities.baton(103.71875,62.75));
	add(entities.bedrollopen(104.188, 60.042));
	add(entities.benchSeatH3(142.875,13.541666666666666));
	add(entities.benchSeatH4(146.4375,24.666666666666668));
	add(entities.benchSeatH5(142.90625,24.708333333333332));
	add(entities.benchSeatH6(132.5625,25.375));
	add(entities.benchSeatH6(92.65625,82.95833333333333));
	add(entities.benchSeatH7(228.15625,3.7083333333333335));
	add(entities.benchSeatV6(90.65625,80.29166666666667));
	benchFront(182.125, 12.375, 'broken');
	benchSide(88.719, 81.542, 'any', 'right');
	benchSide(83.313, 79.708, 'clean', 'left');
	add(entities.benchtableBenchRuined(89.4375,65.58333333333333));
	add(entities.benchtableBenchRuined2(78.46875,61.5));
	add(entities.benchtableBenchRuined2(89.4375,63.291666666666664));
	add(entities.benchtableBenchRuined2B(198.90625,22.333333333333332));
	add(entities.benchtableBenchRuined2B(81.96875,38));
	add(entities.benchtableBenchRuined3B(81.96875,40.125));
	add(entities.benchtableBenchRuinedB(198.875,24.666666666666668));
	add(entities.benchtableTableRuined(78.5,61.25));
	add(entities.benchtableTableRuined(89.5,65.375));
	add(entities.benchtableTableRuinedB(198.96875,24.416666666666668));
	add(entities.benchtableTableRuinedSmaller(220.46875,10.916666666666666));
	add(entities.benchtableTableRuinedSmallerB(82.0625,40.083333333333336));
	add(entities.benchtableTaburet(148.6875,15.541666666666666));
	add(entities.benchtableTaburet(95.53125,67.04166666666667));
	add(entities.benchtableTaburet(95.8125,70));
	add(entities.benchtableTaburetB(145.0625,14.333333333333334));
	add(entities.benchtableTaburetBSide(150.53125,16.916666666666668));
	add(entities.benchtableTaburetBSide(201.375,23.625));
	add(entities.benchtableTaburetBSide(85.15625,60.875));
	add(entities.benchtableTaburetBSide(87.25,49.416666666666664));
	add(entities.benchtableTaburetBSide(87.53125,51.541666666666664));
	add(entities.benchtableTaburetSide(128.625,13.75));
	add(entities.benchtableTaburetSide(218.15625,9.958333333333334));
	add(entities.benchtableTaburetSide(93.90625,68.66666666666667));
	add(entities.benchtableTaburetSide(97.59375,68.25));
	add(entities.bloodfloor2(130,27.625));
	add(entities.bloodfloor2(143.84375,14.666666666666666));
	add(entities.bloodfloor2(97.3125,58.333333333333336));
	add(entities.bloodfloor3(130.21875,26.416666666666668));
	add(entities.bloodfloor3(146.094, 15.708));
	add(setOverrideZ(entities.bloodfloor3(151.094, 25.958), -25));
	add(entities.bloodwall3Cliff(144.40625,14.833333333333334));
	add(entities.bloodwall3Cliff(145.09375,14.583333333333334));
	add(entities.bloodwall5(98.84375,59.708333333333336));
	add(entities.bloodfloorGrip1(141.28125,18.75));
	add(entities.bloodfloorGrip3(133.875,28.666666666666668));
	add(entities.bloodfloorGrip3(142.53125,20.833333333333332));
	add(entities.bloodfloorGrip3(155.9375,27.375));
	add(entities.bloodfloorGrip4(150.4375,28.041666666666668));
	add(entities.blowtorchTall(111.21875,73.83333333333333));
	add(setOverrideZ(entities.bowl1(199.90625,24.458333333333332), 20));
	add(setOverrideZ(entities.bowl1(96,70), 28));
	add(entities.bowl2(75.125,75.5));
	add(entities.bowl2(80.5,72.95833333333333));
	add(entities.bowl3(135.34375,13.25));
	add(setOverrideZ(entities.bowl3(89.34375,65.5), 41));
	add(entities.broomstanding(201.8125,4.375));
	add(entities.bucket(182.3125,32.833333333333336));
	add(entities.bucket(196.875,3.5));
	add(entities.bucket(199.53125,18.541666666666668));
	add(entities.bucketwater(169.3125,22.083333333333332));
	add(entities.bucketwater(198.84375,2.6666666666666665));
	add(entities.bucketwater(77.53125,68.75));
	add(entities.buildingCafeMenu(150.09375,19.541666666666668));
	add(entities.buildingDockSign(181.40625,19.25));
	add(entities.buildingDockSignPost(161.6875,21.208333333333332));
	add(entities.buildingToilet(181.09375,32.333333333333336));
	add(entities.campfire(157.75,17.166666666666668));
	add(entities.campfire(228.125,2.1666666666666665));
	add(entities.campfire(79.875,48.333333333333336));
	add(entities.campfire(92.65625,81.20833333333333));
	add(entities.campfiresticks(228.03125,2.5));
	add(entities.campfiresticks(92.5,81.58333333333333));
	add(entities.campfiresticksham(228.53125,2.5833333333333335));
	add(entities.campfiresticksham(93.09375,81.66666666666667));
	add(setOverrideZ(entities.candleLargeWhite(203.59375,20.541666666666668), 25));
	add(setOverrideZ(entities.candleLargeWhite(89.625,52.916666666666664), 18));
	add(setOverrideZ(entities.candleMediumWhiteOff(97.71875,77.33333333333333), 38));
	add(entities.candleSmallWhite(97.46875,76.66666666666667));
	add(entities.capMedkitDecoration(95.78125,59.666666666666664));
	add(entities.capPurseDecoration(135.375,13.583333333333334));
	add(entities.capPurseDecoration(146.656, 22.917));
	add(entities.cardboardbox(131.8125,13.875));
	add(entities.cardboardbox(74.906, 73.542));
	add(entities.cardboardbox(75.40625,77.33333333333333));
	add(entities.cardboardbox(86.65625,60.625));
	add(entities.cargoTent(108.65625,72.41666666666667));
	add(entities.cargoTent(183.9375,15.75));
	add(setFacingRight(entities.cargoTent(197.4375,18.375)));
	add(entities.cargoTentPole(107.96875,69.91666666666667));
	add(entities.cargoTentPole(107.96875,72.5));
	add(entities.cargoTentPole(183.25,13.208333333333334));
	add(entities.cargoTentPole(183.25,15.833333333333334));
	add(setFacingRight(entities.cargoTentPole(198.125,15.916666666666666)));
	add(setFacingRight(entities.cargoTentPole(198.125,18.25)));
	add(entities.carrotHeld(109.53125,73.375));
	add(entities.carrotHeld(109.71875,73.625));
	add(entities.cartBodyBuried(80.78125,45.791666666666664));
	add(entities.cartWheel(80.1875,45.875));
	add(entities.carpetWelcome(164.125, 33.542));
	add(entities.caveEPlanks1(175.84375,12.125));
	add(setOverrideZ(entities.chicken1eaten(88.5,65.70833333333333), 33));
	add(entities.chicken1held(80.46875,71.91666666666667));
	add(entities.clipboardWorldLying(110.53125,73.625));
	add(entities.clock1(78.46875,68.08333333333333));
	add(entities.clover1(230.71875,3.625));
	add(entities.clover2(229,5.333333333333333));
	add(entities.clover3(221.5625,11.875));
	add(entities.clover3(229.6875,4.5));
	add(entities.clover4(221.125,0.6666666666666666));
	add(entities.clover4(230.59375,4.875));
	add(entities.cloverPatch3(193.1875,13.958333333333334));
	add(entities.cloverPatch3(95.3125,49.583333333333336));
	add(entities.cloverPatch4(104.8125,52.916666666666664));
	add(entities.cloverPatch4(151.71875,32.875));
	add(entities.cloverPatch4(166.625,10.541666666666666));
	add(entities.cloverPatch4(187.6875,22.25));
	add(entities.cloverPatch5(106.25,48.75));
	add(entities.cloverPatch5(113,48.333333333333336));
	add(entities.cloverPatch5(130.625,29.25));
	add(entities.cloverPatch5(135.21875,31.125));
	add(entities.cloverPatch5(139.84375,25.583333333333332));
	add(entities.cloverPatch5(157.9375,9.25));
	add(entities.cloverPatch5(188.15625,13.166666666666666));
	add(entities.cloverPatch5(194.15625,10.291666666666666));
	add(entities.cloverPatch5(208.71875,8.458333333333334));
	add(entities.cloverPatch5(222.375,10.625));
	add(entities.cloverPatch6(134.4375,17.458333333333332));
	add(entities.cloverPatch6(157.03125,13.583333333333334));
	add(entities.cloverPatch6(160.0625,7.416666666666667));
	add(entities.cloverPatch6(174.09375,19.5));
	add(entities.cloverPatch6(176.96875,8.541666666666666));
	add(entities.cloverPatch6(189,11.458333333333334));
	add(entities.cloverPatch6(205.375,11.166666666666666));
	add(entities.cloverPatch7(132.3125,30.125));
	add(entities.cloverPatch7(133.40625,17.666666666666668));
	add(entities.cloverPatch7(158.84375,8.5));
	add(entities.cloverPatch7(177.84375,22.625));
	add(entities.cloverPatch7(196.8125,9.583333333333334));
	add(entities.cloverPatch7(205.28125,16.916666666666668));
	add(entities.cloverPatch7(212.15625,2.25));
	add(entities.cloverPatch7(230.625,0.75));
	add(entities.cloverPatch7(99.03125,53.125));
	add(entities.collider05(133.25,12.041666666666666));
	add(entities.collider05(133.40625,12));
	add(entities.collider2x1nofly(167.09375,21));
	add(entities.collider2x2nofly(162.8125,11.583333333333334));
	add(entities.collider2x2nofly(164.25,11.583333333333334));
	add(entities.collider2x2nofly(166.125,11.583333333333334));
	add(entities.collider2x4nofly(162.3125,13.958333333333334));
	add(entities.collider3x3nofly(178.09375,8.583333333333334));
	add(entities.collider3x3nofly(180.9375,8.583333333333334));
	add(entities.collider4x1nofly(184.3125,11.625));
	add(entities.collider4x4nofly(184.3125,12.666666666666666));
	add(entities.collider4x4nofly(197.15625,10.958333333333334));
	add(entities.collider4x4nofly(201.15625,11));
	add(entities.combatKnifeBlood(131.65625,25.875));
	add(entities.confetti2(178.5625,20.208333333333332));
	add(setFacingRight(entities.coolerAngledOpenLarge2(85.21875,49.458333333333336)));
	add(entities.coolerAngledOpenSmall2(75,68.54166666666667));
	add(entities.coolerFrontOpenLarge2(131.6875,14.5));
	add(entities.coolerFrontOpenLarge2(144.78125,8.708333333333334));
	add(entities.crate1A(113.71875,71.54166666666667));
	add(entities.crate1A(131.8125,12.708333333333334));
	add(entities.crate1A(140.188, 23.750));
	add(entities.crate1A(151,30.666666666666668));
	add(entities.crate1A(152.5,13.541666666666666));
	add(entities.crate1A(177.875,20.333333333333332));
	add(entities.crate1A(184.375,15.041666666666666));
	add(entities.crate1A(195.75,17.041666666666668));
	add(entities.crate1A(215.3125,4));
	add(entities.crate1A(75.09375,68.08333333333333));
	add(entities.crate1A(97.75,79.33333333333333));
	add(entities.crate1A(99.9375,56.166666666666664));
	add(entities.crate1ATall(100.03125,57.416666666666664));
	add(entities.crate1ATall(131.34375,13.125));
	add(entities.crate1A(100.28125,57.25));
	add(entities.crate1A(109.03125,71.5));
	add(entities.crate1A(130.8125,12.541666666666666));
	add(entities.crate1A(150,30.125));
	add(entities.crate1A(177.15625,19.166666666666668));
	add(entities.crate1A(194.78125,17));
	add(entities.crate1A(86.6875,59.041666666666664));
	add(entities.crate1ATall2(195.71875,17.125));
	add(entities.crate1A(102.28125,56.958333333333336));
	add(entities.crate1A(109.59375,59));
	add(entities.crate1A(140.1875,24.791666666666668));
	add(entities.crate1A(109.0625,72.33333333333333));
	add(entities.crate1A(177.84375,13.375));
	add(setOverrideZ(entities.crate1A(97.8125,80.20833333333333), 53));
	add(entities.crate3ASide(106.375,61.25));
	add(entities.crate3ASide(130.96875,13.75));
	add(entities.crate3ASide(139.3125,24.5));
	add(entities.crate3ASide(144.09375,10.291666666666666));
	add(entities.crate3ASide(150.15625,31.5));
	add(entities.crate3ASide(194.90625,17.166666666666668));
	add(entities.crate3BSide(114.5,71.45833333333333));
	add(entities.crate3BSide(130.34375,13.75));
	add(entities.crate3BSide(130.375,27.041666666666668));
	add(entities.crate3BSide(74.25,67.79166666666667));
	add(entities.crateCover1(109.03125,71.5));
	add(entities.crateCover2(177.875,20.333333333333332));
	add(entities.crateCover2(215.3125,4.041666666666667));
	add(entities.crateCover2Tall(195.719, 17.125));
	add(entities.crateCover4(152.5,13.541666666666666));
	add(setOverrideZ(entities.crateEnclave(130.656, 13.792), 16));
	add(setOverrideZ(entities.crateEnclave(130.656, 13.792), 28));
	add(entities.crateEnclave(95.6875,62.75));
	add(entities.daisy(129.40625,12.75));
	add(entities.daisy(208.125,3.2083333333333335));
	add(entities.daisy(208.15625,12.625));
	add(entities.daisy(215.28125,1.8333333333333333));
	add(entities.deadSpritebotHead(86.65625,61.041666666666664));
	add(setFacingRight(entities.drinkAngleLarge(85.09375,49.708333333333336)));
	add(entities.drinkAngleSmall2(75.09375,68.66666666666667));
	add(entities.drinkFrontLarge(131.6875,14.666666666666666));
	add(entities.drinkFrontLarge(144.78125,8.833333333333334));
	add(entities.drinkGlassEmptyFreeHeld(146.34375,9.041666666666666));
	add(entities.drinkGlassEmptyFreeHeld(146.53125,9.083333333333334));
	add(entities.drinkGlassEmptyFreeHeld(146.6875,9.041666666666666));
	add(entities.drinkWhiskeyFreeHeld(145.9375,9.041666666666666));
	add(entities.drinkWorldBeerBrown(143.844, 24.125));
	add(entities.drinkWorldBeerBrown(146.0625,9));
	add(entities.drinkWorldBeerBrown(147.09375,11.833333333333334));
	add(setOverrideZ(entities.drinkWorldBeerBrown(221.4375,10.916666666666666), 23));
	add(entities.drinkWorldBeerBrown(94.03125,83.20833333333333));
	add(entities.drinkWorldBeerGreen(146.3125,9.041666666666666));
	add(entities.drinkWorldBeerGreen(147.40625,11.541666666666666));
	add(setOverrideZ(entities.drinkWorldBeerGreen(95.25,69.95833333333333), 50));
	add(entities.drinkWorldDrapis(138.71875,19.041666666666668));
	add(entities.drinkWorldDrapis(146.6875,9.041666666666666));
	add(entities.drinkWorldEvergrain(146.4375,9));
	add(entities.drinkWorldEvergrain(147.125,10.875));
	add(setOverrideZ(entities.drinkWorldEvergrain(222.25,5.25), 61));
	add(entities.drinkWorldGlassEmpty(140.03125,15.458333333333334));
	add(entities.drinkWorldGlassEmpty(145.84375,11.666666666666666));
	add(entities.drinkWorldGlassEmpty(146.125, 11.917));
	add(entities.drinkWorldGlassEmpty(146.5,11.541666666666666));
	add(setOverrideZ(entities.drinkWorldGlassEmpty(148.40625,17.25), 21));
	add(setOverrideZ(entities.drinkWorldGlassEmpty(75.15625,77.33333333333333), 26));
	add(entities.drinkWorldLemonadeBottle(139.65625,12.083333333333334));
	add(entities.drinkWorldLemonadeBottle(80.15625,71));
	add(entities.drinkWorldMug(146.625,9));
	add(setOverrideZ(entities.drinkWorldMug(79.625,61.291666666666664), 19));
	add(entities.drinkWorldMug(80.1875,70.33333333333333));
	add(entities.drinkWorldMug(80.46875,70.66666666666667));
	add(entities.drinkWorldMug(80.625,70.25));
	add(setOverrideZ(entities.drinkWorldSparkleCola(111.65625,70.875), 57));
	add(entities.drinkWorldSparkleCola(130.9375,14.791666666666666));
	add(entities.drinkWorldSparkleCola(80.65625,71.20833333333333));
	add(entities.drinkWorldSugarBombs(172,29.75));
	add(entities.drinkWorldVodka(134.65625,13.166666666666666));
	add(entities.drinkWorldVodka(147.4375,10.541666666666666));
	add(entities.drinkWorldVodka(149.09375,17.25));
	add(entities.drinkWorldWhiskey(145.469, 11.542));
	add(entities.drinkWorldWhiskey(145.75,9));
	add(entities.drinkWorldWhiskey(215.0625,4.083333333333333));
	add(setOverrideZ(entities.drinkWorldWhiskey(221.0625,10.916666666666666), 38));
	add(setOverrideZ(entities.drinkWorldWhiskey(77.40625,61.25), 31));
	add(entities.ducttape(112.5625,71));
	add(setOverrideZ(entities.eventFigurine2(95.34375,62.958333333333336), 25));
	add(entities.eventFigurine3(132,12.875));
	add(entities.eventLittlepipPlush(131.9375,25.666666666666668));
	add(entities.eventLittlepipStandee(130.90625,11.791666666666666));
	add(entities.farmhouseKryltso(165.281, 14.792));
	add(entities.farmhouseKryltsoPerila(164.969, 17.292));
	add(entities.farmhouseKryltsoRoof(165, 17.333));
	add(entities.fenceBig1(131.1875,21.791666666666668));
	add(entities.fenceMedium1(102.9375,56.375));
	add(entities.fenceMedium2(152,35.75));
	add(entities.fenceMedium2(198.53125,26.625));
	add(entities.fenceSmall1(220.46875,13.416666666666666));
	add(entities.flaregun(151.8125,41.125));
	add(entities.flaregun(267.875,143.79166666666666));
	add(entities.flaregun(336.0625,233.625));
	add(setOverrideZ(entities.flareOff1(112.15625,70.91666666666667), 35));
	add(setOverrideZ(entities.flareOff2(112.09375,70.91666666666667), 33));
	add(entities.flower1A(206.875,9.333333333333334));
	add(entities.flower1A(220.15625,13.666666666666666));
	add(entities.flower1B(209.15625,11.041666666666666));
	add(entities.flower1C(129.03125,12.291666666666666));
	add(entities.flower1C(213.5,2.5416666666666665));
	add(entities.flower1C(217.875,11.291666666666666));
	add(entities.flower2A(140,16.625));
	add(entities.flower2A(214.1875,1.7083333333333333));
	add(entities.flower2C(128.46875,13));
	add(entities.flowerBud2(139.71875,16.958333333333332));
	add(entities.flowerBud2(207.5625,10.75));
	add(entities.flowerBud2(208.5,2.75));
	add(entities.flowerBud2(209.75,11.541666666666666));
	add(entities.flowerBud2(213.28125,0.75));
	add(entities.flowerBud2(213.9375,4.208333333333333));
	add(setFacingRight(entities.fridgeMediumOldSide(74.375,69.83333333333333)));
	add(entities.gardenPochva2(114.125,72.83333333333333));
	add(entities.gardenPochva5(112.375,71.625));
	add(entities.gardenPochva6(112.40625,71.625));
	add(entities.gardenTomatPlant(110.4375,70.20833333333333));
	add(entities.gascan2Right(74.21875,71));
	add(entities.gascanLeftLongAngle(95.34375,83.25));
	add(entities.gascanRightLongAngle(204.0625,20));
	add(entities.gastank2Small(193.9375,16.666666666666668));
	add(entities.gastank2Small(79.6875,67.5));
	add(entities.gastank3Small(193.5,17));
	add(entities.gastank3Small(73.625,71.08333333333333));
	add(entities.gastank3Tall(95.59375,82.70833333333333));
	add(entities.gastankSmall(203.53125,18.916666666666668));
	add(entities.gastankTall(193.3125,16.5));
	add(entities.giftBigOpenPlainSide2(79.90625,44.625));
	add(setFacingRight(entities.giftLid(179.53125,20.5)));
	add(entities.giftLowOpenPlain(178.59375,20.791666666666668));
	add(entities.giftPilePlain(75.34375,74.16666666666667));
	add(entities.giftSmashedLidPlain2(75.53125,74.70833333333333));
	add(entities.giftSmashedPlain2(79.53125,45.416666666666664));
	add(entities.glowingMushroom(222.5,5.458333333333333));
	add(entities.glowingMushroom3(222.71875,5.291666666666667));
	add(setOverrideZ(entities.graffitiA1(79.21875,58.166666666666664), -23));
	add(entities.graffitiA2(135.125,11.666666666666666));
	add(setOverrideZ(entities.graffitiA3(161.15625,21.25), 49));
	add(entities.graffitiA3(76.75,67.625));
	add(setOverrideZ(entities.graffitiA3(96.0625,62.208333333333336), 32));
	add(entities.graffitiA4(95.3125,54.666666666666664));
	add(setOverrideZ(entities.graffitiA5(97.90625,62.208333333333336), 21));
	add(setOverrideZ(entities.graffitiA8(81.0625,59.291666666666664), -29));
	add(entities.graffitiPayne(99.03125,62.375));
	add(entities.graffitiShop(109.71875,72.45833333333333));
	add(entities.graveCrossBullet(79.15625,56.583333333333336));
	add(entities.guncabinetBroken(85.3125,59.708333333333336));
	add(entities.guncabinetOpenBroken(83.53125,59.708333333333336));
	add(entities.gunsmithMess(85.21875,62.166666666666664));
	add(setOverrideZ(entities.gunsmithRifleFlippedTall(219.90625,10.916666666666666), 17));
	add(entities.halloweenNoteAccident(77.1875,44.166666666666664));
	add(entities.hedgehog(122.90625,70.25));
	add(entities.hospitalbed(99.125,59.75));
	add(entities.ivstand1(96.875,60.416666666666664));
	add(entities.ivstand2(155.9375,30.625));
	add(entities.ivstand2(99.9375,61.208333333333336));
	add(entities.jailBed(77.1875,76.625));
	add(entities.katushka(221.9375,5.25));
	add(entities.katushka(95.78125,69.95833333333333));
	add(entities.kitchencabinet1(202.4375,16.791666666666668));
	add(entities.kitchencabinet1(78.03125,67.70833333333333));
	add(entities.kitchencabinet2(201.5,16.791666666666668));
	add(entities.kitchencabinet3(200.5625,16.791666666666668));
	add(entities.kitchenCornerLeft(203.40625,16.791666666666668));
	add(entities.kitchenCornerRight(199.59375,16.791666666666668));
	add(entities.kitchenCornerRight(76.125,67.70833333333333));
	add(entities.kitchensink1(77.09375,67.70833333333333));
	add(entities.kitchenSinkRight(199.59375,17.666666666666668));
	add(entities.knife(109.71875,73.08333333333333));
	add(entities.lanternOn(126.875,15.208333333333334));
	add(entities.lanternOn(160.8125,21.5));
	add(entities.lanternOn(167,21.541666666666668));
	add(entities.lanternOn(172.34375,30.791666666666668));
	add(entities.lanternOn(184.6875,19.416666666666668));
	add(entities.lanternOn(95.5,61.041666666666664));
	add(setOverrideZ(entities.lanternOnTable(111.3125,60), 20));
	add(entities.lanternOnTable(134.96875,14.083333333333334));
	add(entities.lanternOnTable(140.03125,15.041666666666666));
	add(entities.lanternOnTable(143.15625,15.291666666666666));
	add(entities.lanternOnTable(146.96875,11.875));
	add(entities.lanternOnTable(147.40625,23.416666666666668));
	add(entities.lanternOnTable(153.875,25.166666666666668));
	add(setOverrideZ(entities.lanternOnTable(198.90625,24.458333333333332), 15));
	add(entities.lanternOnTable(203.59375,16.875));
	add(entities.lanternOnTable(216.375,4.125));
	add(setOverrideZ(entities.lanternOnTable(219.875,10.958333333333334), 32));
	add(setOverrideZ(entities.lanternOnTable(222.40625,5.291666666666667), 33));
	add(setOverrideZ(entities.lanternOnTable(82.219, 82.792), 4));
	add(entities.lanternOnTable(84.59375,62.083333333333336));
	add(entities.lanternOnTable(84.65625,67.41666666666667));
	add(entities.lanternOnTable(87.09375,73.25));
	add(entities.lanternOnTable(89.75,80.83333333333333));
	add(setOverrideZ(entities.lanternOnTable(95.750, 84.792), 3));
	add(setOverrideZ(entities.lanternOnTable(96.21875,70), 32));
	add(setOverrideZ(entities.lanternOnTable(97.25,55.208333333333336), 16));
	add(entities.lanternOnTall(130.5625,12.666666666666666));
	add(entities.lanternOnTall(139.90625,24.166666666666668));
	add(entities.lanternOnTall(153.375,12.958333333333334));
	add(entities.lanternOnTall(168.90625,13.291666666666666));
	add(entities.lanternOnTall(177.625,20.333333333333332));
	add(entities.lanternOnTall(194.4375,17.041666666666668));
	add(setOverrideZ(entities.lanternOnTall(74.40625,69.875), 26));
	add(entities.largeLeafedBush1(136.5625,31.166666666666668));
	add(entities.largeLeafedBush1(180,28.416666666666668));
	add(entities.largeLeafedBush1(187.34375,25.041666666666668));
	add(entities.largeLeafedBush1(191.625,17.25));
	add(entities.largeLeafedBush1(194.90625,13.291666666666666));
	add(entities.largeLeafedBush1(205.84375,4));
	add(entities.largeLeafedBush1(95.25,72.5));
	add(entities.largeLeafedBush2(149.375,30.541666666666668));
	add(entities.largeLeafedBush2(154.09375,35.208333333333336));
	add(entities.largeLeafedBush2(185.09375,26.958333333333332));
	add(entities.largeLeafedBush2(192.375,16.375));
	add(entities.largeLeafedBush2(192.46875,18.125));
	add(entities.largeLeafedBush2(195.875,13.041666666666666));
	add(entities.largeLeafedBush2(208.21875,10.208333333333334));
	add(entities.largeLeafedBush2(214.3125,3.2916666666666665));
	add(entities.largeLeafedBush3(135.8125,30.958333333333332));
	add(entities.largeLeafedBush3(137.375,24.5));
	add(entities.largeLeafedBush3(148.625,33.25));
	add(entities.largeLeafedBush3(148.65625,34));
	add(entities.largeLeafedBush3(148.71875,30.25));
	add(entities.largeLeafedBush3(153.40625,35.458333333333336));
	add(entities.largeLeafedBush3(185.875,26.875));
	add(entities.largeLeafedBush3(190.09375,8.833333333333334));
	add(entities.largeLeafedBush3(191.59375,18.208333333333332));
	add(entities.largeLeafedBush3(195.28125,12.541666666666666));
	add(entities.largeLeafedBush3(206.125,19.041666666666668));
	add(entities.largeLeafedBush3(214.75,2.7916666666666665));
	add(entities.largeLeafedBush3(219.65625,13.541666666666666));
	add(entities.largeLeafedBush3(92.46875,69.16666666666667));
	add(entities.largeLeafedBush3(92.90625,69.375));
	add(entities.largeLeafedBush3(94.46875,72.29166666666667));
	add(entities.largeLeafedBush4(137.8125,24.291666666666668));
	add(entities.largeLeafedBush4(149.15625,29.791666666666668));
	add(entities.largeLeafedBush4(179.1875,28.5));
	add(entities.largeLeafedBush4(189.53125,21.125));
	add(entities.largeLeafedBush4(190.65625,8.541666666666666));
	add(entities.largeLeafedBush4(192.46875,17.166666666666668));
	add(entities.largeLeafedBush4(206.0625,18.375));
	add(entities.largeLeafedBush4(214.28125,9.208333333333334));
	add(entities.locker1metal(141.03125,24.291666666666668));
	house3(179.469, 11.125, 'brown', false, true, true, add);
	add(entities.mainmapHouse5base(186.15625,16.416666666666668));
	add(entities.mainmapHouse5roof(186.25,16.541666666666668));
	add(entities.medicineCarex(153.53125,24.791666666666668));
	add(entities.medkitGround1(152.96875,24.75));
	add(entities.medkitGround2(99.84375,61.458333333333336));
	add(entities.medTumba(158.6875,28.125));
	add(entities.mm2base(197.71875,14.625));
	add(entities.mm2broke1(200.96875,14.625));
	add(entities.mm2broke1(203.15625,14.625));
	add(entities.mm2broke2(198.125,14.625));
	add(entities.mm2broke2(200.53125,14.625));
	add(entities.mm2broke2(201.375,14.625));
	add(entities.mm2broke3(198.34375,14.625));
	add(entities.mm2broke3(198.53125,14.625));
	add(entities.mm2broke3(198.71875,14.666666666666666));
	add(entities.mm2broke3(203.15625,14.625));
	add(entities.mm2window(199.15625,14.625));
	add(entities.mm2window(202.15625,14.625));
	add(entities.mmWindow2(160.406, 20.375));
	add(entities.mmWindow3(161.969, 20.417));
	add(entities.mmpistol127(133.15625,11.875));
	add(entities.movecart(113.78125,72.375));
	add(setFacingRight(entities.movecartBlood(154.1875,30.833333333333332)));
	add(entities.mre1(197.6875,17.125));
	add(entities.mrebox(101.15625,57.333333333333336));
	add(entities.mrebox(178.75,20.458333333333332));
	add(entities.mrebox(196.90625,17.916666666666668));
	add(entities.mrebox(197.0625,17.958333333333332));
	add(entities.mrebox(197.21875,17));
	add(entities.mrebox(73.750, 74.542));
	add(entities.neonStableNone(97.59375,60.833333333333336));
	add(entities.npcTrader(174.8125,14.75));
	add(entities.npcTrader2(174.03125,15.625));
	add(entities.oven(78.96875,67.70833333333333));
	add(entities.ovenRotated1(203.40625,17.625));
	add(entities.ovenside(79.625,67.875));
	add(entities.pan1(203,18.208333333333332));
	add(entities.pan2(79.313, 68.292));
	add(entities.pear(172.34375,228.20833333333334));
	add(setOverrideZ(entities.pear(202.34375,16.833333333333332), 14));
	add(entities.pine(101.0625,63.666666666666664,0));
	add(entities.pine(103.3125,59.25,0));
	add(entities.pine(109.1875,53.208333333333336,0));
	add(entities.pine(129.90625,9.208333333333334,0));
	add(entities.pine(136.25,30.416666666666668,0));
	add(entities.pine(159.59375,31.083333333333332,0));
	add(entities.pine(173.84375,27.916666666666668,0));
	add(entities.pine(179.46875,27.958333333333332,0));
	add(entities.pine(185.4375,26.333333333333332,0));
	add(entities.pine(190.125,8.125,0));
	add(entities.pine(205.6875,16,0));
	add(entities.pine(208.0625,2.625,0));
	add(entities.pine(86.5625,64.54166666666667,0));
	add(entities.pine(94.9375,71.91666666666667,0));
	add(entities.pine1(115.5625,73.5,0));
	add(entities.pine1(89.28125,57.041666666666664,0));
	add(entities.pine3(106.46875,55.75,0));
	add(entities.pine3(113.0625,51.208333333333336,0));
	add(entities.pine3(126.96875,8.666666666666666,0));
	add(entities.pine3(220.15625,1.3333333333333333,0));
	add(entities.pine3(72.4375,65.54166666666667,0));
	add(entities.pine3(89.375,67.33333333333333,0));
	add(entities.pine3(91.40625,72.70833333333333,0));
	add(entities.pine4(104.625,50.958333333333336,0));
	add(entities.pine4(106.9375,70.16666666666667,0));
	add(entities.pine4(125.8125,11.333333333333334,0));
	add(entities.pine4(133.09375,7.5,0));
	add(entities.pine4(134.125,31.375,0));
	add(entities.pine4(145.96875,33.25,0));
	add(entities.pine4(168.65625,31.375,0));
	add(entities.pine4(177.4375,8.541666666666666,0));
	add(entities.pine4(185.125,28.708333333333332,0));
	add(entities.pine4(193.78125,12.25,0));
	add(entities.pine4(195.6875,22,0));
	add(entities.pine4(205.34375,13.541666666666666,0));
	add(entities.pine4(80.625,60.458333333333336,0));
	add(entities.pine4(91.3125,70.75,0));
	add(entities.pine4(92.78125,68.91666666666667,0));
	add(entities.pine5(102.8125,77,0));
	add(entities.pine5(113.875,85.91666666666667,0));
	add(entities.pine5(114.84375,76.16666666666667,0));
	add(entities.pine5(151.59375,33.958333333333336,0));
	add(entities.pine5(152.78125,23.958333333333332,0));
	add(entities.pine5(161.71875,28.333333333333332,0));
	add(entities.pine5(171.90625,26.833333333333332,0));
	add(entities.pine5(182.6875,26.791666666666668,0));
	add(entities.pine5(188.4375,23.208333333333332,0));
	add(entities.pine5(198.625,15.791666666666666,0));
	add(entities.pine5(205.4375,20.125,0));
	add(entities.pine5(94.0625,61,0));
	add(entities.pine5(96.4375,48.833333333333336,0));
	add(entities.pistol10mm(216.90625,4.041666666666667));
	add(setOverrideZ(entities.pistol9mm(222,5.333333333333333), 32));
	add(entities.plateGray(134.625,13.541666666666666));
	add(entities.plateGray(201.5625,16.875));
	add(setOverrideZ(entities.plateGray(77.9375,67.75), 24));
	add(setOverrideZ(entities.plateGray(79.0625,61.291666666666664), 34));
	add(setOverrideZ(entities.plateGray(80.375, 71.625), 2));
	add(setOverrideZ(entities.plateGray(88.5,65.66666666666667), 40));
	add(setOverrideZ(entities.plateGrayStack(199.59375,16.791666666666668), 18));
	add(setOverrideZ(entities.plateGrayStack(76.125,67.70833333333333), 16));
	add(entities.posterPinkieTall(186.46875,16.416666666666668));
	add(entities.posterPinkieTall(78.5,67.625));
	add(entities.posterHangTall(76.90625,67.625));
	add(entities.posterSaloon(170.65625,12.166666666666666));
	add(entities.posterSaloon(216.75,3.5833333333333335));
	add(entities.potionred(153.96875,25.041666666666668));
	add(entities.potionred(96.5,60.25));
	add(entities.powergenerator1(74.03125,70.375));
	add(entities.pumpkin(109.6875,72.54166666666667));
	add(entities.radiosetFull(94.3125,54.125));
	add(entities.radiosetMicOnly(139.59375,15.458333333333334));
	add(entities.radiosetRadio(139.65625,15.125));
	add(entities.radroachDead(130.5625,28.166666666666668));
	add(entities.radroachDead(130.71875,26.291666666666668));
	add(entities.radroachDead(131.25,26.125));
	add(entities.radroachDead(132.4375,25.958333333333332));
	add(entities.radroachDead(133.78125,28.291666666666668));
	add(setOverrideZ(entities.radroachDead(220.9375,5.458333333333333), 60));
	add(entities.roadblock1(121.3125,69.83333333333333));
	add(entities.roadblock1(142.78125,15.25));
	add(entities.roadblock1(145.15625,23.166666666666668));
	add(entities.roadblock1(172.15625,32.583333333333336));
	add(entities.roadblock1(89.65625,52.875));
	add(entities.roadblockV(111.71875,62.5));
	add(entities.roadblockV(210.28125,9.791666666666666));
	add(entities.roadblockV(214.8125,9.625));
	add(entities.rock1(91.78125,72.29166666666667));
	add(entities.rock2(97.34375,71.58333333333333));
	add(entities.rock3(90.84375,73.41666666666667));
	add(entities.safe2(105.59375,60.833333333333336));
	add(entities.saloonstool1(138.15625,19.833333333333332));
	add(entities.saloonstool1(138.53125,18.041666666666668));
	add(entities.saloonstool1(139.03125,16.25));
	add(entities.saloonstool1(139.71875,13.208333333333334));
	add(entities.saloonstool1(140.03125,11.625));
	add(entities.saloonstool1(148.34375,11.75));
	add(entities.saloonstool1(148.4375,10.25));
	add(entities.saloonstool1(220.625,2.4583333333333335));
	add(entities.saloonstool1(220.90625,5.416666666666667));
	add(entities.saloonstool1(223.59375,3.4583333333333335));
	add(entities.saloonstool1(83.03125,66.625));
	add(entities.saloonstool1(84.03125,68.33333333333333));
	add(entities.saloonstool1(85.71875,66.04166666666667));
	add(entities.saloonstool1(85.90625,73.5));
	add(entities.saloonstool1(87.28125,74.29166666666667));
	add(entities.saloonstool1(88.25,72.54166666666667));
	add(entities.saloonstool1(90.1875,53.541666666666664));
	add(entities.saloonstool1(94.78125,54.916666666666664));
	add(entities.saloontablerounded(84.40625,66.54166666666667));
	add(entities.saloontablerounded(87.125,72.54166666666667));
	add(entities.sewersBed1(151.46875,26));
	add(entities.sewersBed4(153.65625,29.416666666666668));
	add(entities.sewersBed5(159.0625,28.333333333333332));
	add(entities.sewersBed7(133,26.291666666666668));
	add(entities.sewersBed7(154.78125,23.958333333333332));
	add(entities.sewersTrash1A(96.78125,76.41666666666667));
	add(entities.sewersTrash1B(193.03125,26.333333333333332));
	add(entities.sewersTrash2(81.6875,44.375));
	add(entities.sewersTrash3(132.875,26.458333333333332));
	add(entities.sewersTrash3(192,29.875));
	add(entities.sewersTrash3(223.28125,0.7083333333333334));
	add(entities.sewersTrash3(94.3125,71.20833333333333));
	add(entities.sewersTrash3(97.25,79.5));
	add(entities.shells1(127.78125,13.666666666666666));
	add(entities.shells1(128.4375,13.666666666666666));
	add(entities.shells1(80.875,60.291666666666664));
	add(entities.shells1(88.71875,52.875));
	add(entities.shells3(92.5,53.5));
	add(entities.shells4(169.59375,29.291666666666668));
	add(entities.shells4(86.25,57.833333333333336));
	add(entities.shells4(89.34375,52.583333333333336));
	add(entities.shells5(101.90625,56.333333333333336));
	add(entities.shells6(215.0625,10.916666666666666));
	add(entities.shells6(81.34375,60.75));
	add(entities.shells6(86.65625,59.416666666666664));
	add(entities.shells6(88.15625,58.125));
	add(entities.shells6(99.375,57.25));
	add(entities.shells7(215.4375,11.583333333333334));
	add(entities.shells7(216.125,11.666666666666666));
	add(entities.shells7(216.71875,10.666666666666666));
	add(entities.shelterCans3B(112.03125,70.875));
	add(entities.shelterSofaFront(134.375,11.708333333333334));
	add(entities.shelterSofaRight(132.53125,14.666666666666666));
	add(entities.shelterStellar(112.0625,70.875));
	add(entities.shelterTable(139.78125,15));
	add(entities.shelterTable(199.53125,18.166666666666668));
	add(entities.shelterTable(75.125,75.125));
	add(entities.signStopStanding3(214.3125,8.958333333333334));
	add(entities.skullBuried2(82.21875,44.083333333333336));
	add(entities.smg10mm(103.8125,62.375));
	add(entities.smg10mm(83.78125,59.75));
	add(setOverrideZ(entities.sniperWeapon(170.6875,30.75), -7));
	add(entities.sniperWeapon(214.8125,10.875));
	add(entities.snowHoofPrintsBlood(148.90625,17.875));
	add(entities.snowHoofPrintsBlood3(142.375,15.583333333333334));
	add(entities.snowHoofPrintsBlood3(147.59375,21.166666666666668));
	add(entities.snowHoofPrintsBlood6(141.25,16.875));
	add(entities.sofa1(171.3125,29.416666666666668));
	add(setFacingRight(entities.speakerAngled(141.3125,15.75)));
	add(setOverrideZ(entities.stableGymTreadmillTowel(196.90625,4.791666666666667), -2));
	add(setOverrideZ(entities.stableGymTreadmillTowel(75.875,68.125), -14));
	add(setOverrideZ(entities.stableLabPotion1Red(95.78125,62.75), 33));
	add(entities.stableLabPotionMixing(95.46875,59.791666666666664));
	add(setOverrideZ(setFacingRight(entities.stableLibraryBookOpen3(90.65625,65.58333333333333)), 39));
	add(entities.stableLibraryBookOpen3Tall(216.75,3.6666666666666665));
	add(setOverrideZ(entities.stableLibraryBookPile1Tall(90.25,65.45833333333333), 31));
	add(entities.stablePoolPuddle1(168.125,21.833333333333332));
	add(entities.stablePoolPuddle1(201.4375,3.5));
	add(entities.stablePoolPuddle2(167.15625,21.5));
	add(entities.stablePoolPuddle2(169.5625,21.5));
	add(entities.stablePoolPuddle2(202.03125,3.8333333333333335));
	add(entities.stablePoolPuddle2(77.375,67.45833333333333));
	add(entities.stablePoolSignWetFloor(202.875,4.458333333333333));
	add(entities.stablePoolTowel1Tall(196.719, 3.708));
	add(entities.stablePoolTowel3(196.71875,3.9166666666666665));
	add(entities.syringeorange(95.65625,60));
	add(entities.syringered(95.90625,60.291666666666664));
	add(entities.table1(138.5,18.583333333333332));
	add(entities.table1(139.875,12));
	add(entities.table1(196.8125,3.5));
	add(entities.table1metal(103.6875,62.333333333333336));
	add(entities.table2metal(134.96875,12.833333333333334));
	add(entities.table1long(109.65625,72.45833333333333));
	add(entities.table1long(147.25,10.541666666666666));
	add(entities.table1long(80.40625,69.625));
	add(entities.table1long(80.40625,71.625));
	add(entities.table1metalDouble(153.40625,24.708333333333332));
	add(entities.table1metalDouble(95.96875,59.791666666666664));
	add(entities.table1wide(110.84375,73.45833333333333));
	add(entities.table1wide(146.031, 11.542));
	add(entities.table1wide(146.9375,22.916666666666668));
	add(entities.table1wide(216.90625,3.625));
	add(entities.table1wide(94.34375,54.083333333333336));
	add(entities.table3metal(99.84375,61.416666666666664));
	add(entities.table3metalNoCol(133.15625,11.666666666666666));
	add(setOverrideZ(entities.tableMetalCover(145.09375,14.75), -28));
	add(setOverrideZ(entities.teapot1(200.375,16.833333333333332), 13));
	add(entities.teapot1(80.40625,69.66666666666667));
	tentTriangle(76.375, 77.458, 'green', 'up', add);
	tentTriangle(105, 63.542, 'brown', 'down', add);
	tentTriangle(131.75, 28.625, 'blue', 'down', add);
	tentSquare(84.375, 61.5, 'brown', false, add);
	tentSquare(111.344, 72.417, 'blue', true, add);
	tentSquare(145.5, 10.5, 'green', true, add);
	tentSquare(194.75, 18.5, 'green', false, add);
	tentSquare(217.594, 5.750, 'brown', false, add);
	tentLong(97.938, 62.208, add);
	tentLong(201.781, 19.25, add);
	add(entities.tire(127.344, 15.042));
	add(setOverrideZ(entities.tire(127.40625,15.083333333333334), 22));
	add(entities.tire(127.5625,13.916666666666666));
	add(entities.tire(148.6875,17.125));
	add(entities.tire(148.75,17.25));
	add(entities.tire(97.15625,53.875));
	add(entities.tirePile(129.625,12.458333333333334));
	add(entities.tirePile(149.25,18));
	add(entities.tirePile(97.5625,55.166666666666664));
	add(setFacingRight(entities.towerladder2(123.563, 73.750)));

	tower(125, 74, true, add);
	add(entities.ladderInteractible(123.047, 73.729)).trigger = (_, client) => teleportTo(client, 124.766, 69.396);
	add(entities.ladderInteractible(124.453, 70.229)).trigger = (_, client) => teleportTo(client, 122.375, 73.250);

	add(entities.toysBear(77.78125,76.66666666666667));
	add(entities.toysPosters(104.75,60.125));
	add(entities.tradePost(180.96875,19.208333333333332));
	add(setOverrideZ(entities.tradePost(78.969, 82.750), -3));
	add(setOverrideZ(entities.tradePost(81.844, 82.750), -3));
	add(entities.tradePost(163.438, 34.083));
	add(entities.tradePost(166.500, 34.083));
	add(entities.tradePostBanner(78.906, 82.75));
	add(entities.tradePostBanner(163.438, 34.083));
	add(entities.npcTraderBlink(174.8125,14.75));
	add(entities.trashbin1(106.375,61.625));
	add(entities.trashbin1(218.84375,4.083333333333333));
	add(entities.trashbin2a(137.0625,11.583333333333334));
	add(entities.trashbin2a(80.65625,61.5));
	add(entities.trashbin2a(92.5,72.75));
	add(entities.trashbin2a(92.96875,85.58333333333333));
	add(entities.trashbottle2(103.09375,56.541666666666664));
	add(entities.trashbottle2(131.34375,14.958333333333334));
	add(entities.trashbottle2(99.1875,85.04166666666667));
	add(entities.trashbottlebroken1(146.21875,22.916666666666668));
	add(entities.trashbottlebroken1(149.09375,6.791666666666667));
	add(entities.trashbottlebroken1(94.5,83.04166666666667));
	add(entities.trashbottlebroken2(148.8125,7.25));
	add(entities.trashbottlebroken2(85.5,49.75));
	add(entities.trashbottlebroken3(130.3125,28.125));
	add(entities.trashbottlebroken3(144.125,14.75));
	add(entities.trashbottlebroken3(96.78125,54.25));
	add(entities.trashbottlebroken4(130.21875,27.125));
	add(entities.trashBychki1(218.3125,3.8333333333333335));
	add(entities.trashBychki1(218.90625,4.25));
	add(entities.trashBychki1(220.40625,4.125));
	add(entities.trashBychki2(218.46875,4.25));
	add(entities.trashBychki2(221.71875,5.583333333333333));
	add(entities.trashBychki2(77.75,61.375));
	add(entities.trashBychki2(90.8125,79.70833333333333));
	add(entities.trashBychki3(91.3125,79.95833333333333));
	add(entities.trashBychki3(93.34375,70.16666666666667));
	add(entities.trashBychki3(96.8125,69.33333333333333));
	add(entities.trashBychki3(98.90625,84.83333333333333));
	add(entities.trashBychki4(219,10.791666666666666));
	add(entities.trashBychki4(87.84375,50.708333333333336));
	add(entities.trashCan1(110.21875,73.625));
	add(entities.trashCan1(229.21875,3.6666666666666665));
	add(entities.trashCan1(80.28125,49.25));
	add(entities.trashCan1(93.8125,70.83333333333333));
	add(entities.trashCan10(130.71875,27.25));
	add(entities.trashCan10(229.09375,4.458333333333333));
	add(entities.trashCan10(95.6875,71.875));
	add(setOverrideZ(entities.trashCan2(143.1875,24), 27));
	add(entities.trashCan2(229.5625,3.8333333333333335));
	add(entities.trashCan2(80.5,48.75));
	add(entities.trashCan2(93.3125,81.66666666666667));
	add(entities.trashCan3(93.0625,82.04166666666667));
	add(entities.trashCan4(132.625,25.791666666666668));
	add(entities.trashCan4(147.71875,7.541666666666667));
	add(entities.trashCan4(93.46875,71.08333333333333));
	add(entities.trashCan7(218.5625,4.541666666666667));
	add(entities.trashCan8(151.5625,6.583333333333333));
	add(entities.trashCan8(84.96875,49.916666666666664));
	add(entities.trashcontainer1(192.5625,25.958333333333332));
	add(entities.tree1(91.9375,64.83333333333333,0));
	add(entities.tree1(93.3125,77.16666666666667,0));
	add(entities.tree1(97.4375,70.875,0));
	add(entities.tree2(107.65625,73.95833333333333,0));
	add(entities.tree2(74.8125,60.208333333333336,0));
	add(entities.tree2(83.40625,76.54166666666667,0));
	add(entities.tree2(89.78125,73.20833333333333,0));
	add(entities.tree2(92.65625,76.75,0));
	add(entities.tree2(98.40625,70.08333333333333,0));
	add(entities.tree3(112.96875,77.91666666666667,0));
	add(entities.tree3(210.8125,4.208333333333333,0));
	add(entities.tree3(79.46875,76.5,0));
	add(entities.tree3(83.75,65.83333333333333,0));
	add(entities.tree3(89.15625,51.041666666666664,0));
	add(entities.tree3(93.78125,71.08333333333333,0));
	add(entities.tree4(116,83.58333333333333,0));
	add(entities.tree4(137,31.791666666666668,0));
	add(entities.tree4(152.65625,31.416666666666668,0));
	add(entities.tree4(159.15625,21.916666666666668,0));
	add(entities.tree4(160.8125,25.833333333333332,0));
	add(entities.tree4(170,8.458333333333334,0));
	add(entities.tree4(185.90625,8.083333333333334,0));
	add(entities.tree4(204.375,15.291666666666666,0));
	add(entities.tree4(212.6875,1.7083333333333333,0));
	add(entities.tree5(100.28125,50.416666666666664,0));
	add(entities.tree5(110.53125,67.54166666666667,0));
	add(entities.tree5(133.125,20.791666666666668,0));
	add(entities.tree5(166.65625,9.958333333333334,0));
	add(entities.tree5(176.25,21.958333333333332,0));
	add(entities.tree5(177.1875,26.875,0));
	add(entities.tree5(195.96875,10.958333333333334,0));
	add(entities.tree5(203.3125,22.625,0));
	add(entities.tree5(62.5,65.79166666666667,0));
	add(entities.tree5(98.28125,55.75,0));
	add(entities.tree5(100.84375,43.041666666666664,0));
	add(entities.tree5(114.15625,81.91666666666667,0));
	add(entities.tree5(223.875,1.0833333333333333,0));
	add(entities.tree7(101.25,54.041666666666664,0));
	add(entities.tree7(104.90625,76.33333333333333,0));
	add(entities.tree7(105.65625,47,0));
	add(entities.tree7(107.90625,40.5,0));
	add(entities.tree7(110.15625,64.95833333333333,0));
	add(entities.tree7(151.34375,15.791666666666666,0));
	add(entities.tree7(154.46875,22.5,0));
	add(entities.tree7(161.03125,31.083333333333332,0));
	add(entities.tree7(167.46875,19.541666666666668,0));
	add(entities.tree7(180.375,20.833333333333332,0));
	add(entities.tree7(181.96875,27.958333333333332,0));
	add(entities.tree7(189.5,20.416666666666668,0));
	add(entities.tree7(197.09375,13.083333333333334,0));
	add(entities.tree7(205.75,9.5,0));
	add(entities.tree7(209.03125,11.958333333333334,0));
	add(entities.tree7(90.46875,61.375,0));
	add(entities.tree7(96.53125,57.583333333333336,0));
	add(entities.tree8(101.0625,74.95833333333333,0));
	add(entities.tree8(112.875,60.833333333333336,0));
	add(entities.tree8(138.25,25.583333333333332,0));
	add(entities.tree8(145.6875,31,0));
	add(entities.tree8(155.25,33.25,0));
	add(entities.tree8(156.21875,14.875,0));
	add(entities.tree8(169.375,27.541666666666668,0));
	add(entities.tree8(172.09375,10.166666666666666,0));
	add(entities.tree8(186.96875,24.541666666666668,0));
	add(entities.tree8(192.03125,15.666666666666666,0));
	add(entities.tree8(71.75,71.66666666666667,0));
	add(entities.tree8(76.21875,60.666666666666664,0));
	add(entities.tree8(86,71.20833333333333,0));
	add(entities.tree8(93.9375,76.04166666666667,0));
	add(entities.tree8(95,41.083333333333336,0));
	add(entities.tree8(97.09375,71.16666666666667,0));
	add(entities.tree8(98.34375,75.83333333333333,0));
	add(entities.tumba3(84.40625,62.041666666666664));
	add(entities.wagonCoverBlue(108.03125,69.83333333333333));
	add(entities.waterRock8(168.65625,21.625));
	add(entities.wateringcanSmallLeft(112.313, 71.667));
	add(entities.weed3(136.4375,12.208333333333334));
	add(entities.weed3(188.0625,26.125));
	add(entities.weed3(207.15625,2.875));
	add(entities.weed3(217.9375,5.916666666666667));
	add(entities.weedPatch(197.25,17.333333333333332));
	add(entities.weedPatch(204.625,1.8333333333333333));
	add(entities.weedPatch3(137.96875,11.458333333333334));
	add(entities.weedPatch3(158.46875,30.041666666666668));
	add(entities.weedPatch3(186.90625,25.791666666666668));
	add(entities.weedPatch4(203.8125,20.916666666666668));
	add(entities.weedPatch5(128.59375,19.791666666666668));
	add(entities.weedPatch5(188.75,25.083333333333332));
	add(entities.weedPatch5(207.59375,0.9583333333333334));
	add(entities.weedPatch5(218.84375,5.791666666666667));
	add(entities.weedPatch5(219.5625,2.4166666666666665));
	//add(entities.wooden-fence-beam-h-1,167.96875,21.333333333333332));
	//add(entities.wooden-fence-beam-h-1,184.125,9.875));
	//add(entities.wooden-fence-beam-h-2,165.6875,12.333333333333334));
	//add(entities.wooden-fence-beam-h-2,166.6875,12.291666666666666));
	//add(entities.wooden-fence-beam-h-2,179.5,19.208333333333332));
	//add(entities.wooden-fence-beam-h-3,129.46875,11.375));
	//add(entities.wooden-fence-beam-h-3,130.5,11.416666666666666));
	//add(entities.wooden-fence-beam-h-3,131.53125,11.416666666666666));
	//add(entities.wooden-fence-beam-h-3,132.53125,11.416666666666666));
	//add(entities.wooden-fence-beam-h-3,164.6875,12.333333333333334));
	//add(entities.wooden-fence-beam-h-3,166.96875,21.291666666666668));
	//add(entities.wooden-fence-beam-h-3,177.90625,9.916666666666666));
	//add(entities.wooden-fence-beam-h-4,167.6875,12.291666666666666));
	//add(entities.wooden-fence-beam-h-4,168.9375,21.291666666666668));
	//add(entities.wooden-fence-beam-h-4,184.90625,19.166666666666668));
	//add(entities.wooden-fence-beam-h-5,176.90625,9.916666666666666));
	//add(entities.wooden-fence-beam-h-6,180.5,19.166666666666668));
	//add(entities.wooden-fence-beam-h-6,185.125,9.875));
	//add(entities.wooden-fence-beam-v-1,185.40625,16.791666666666668));
	//add(entities.wooden-fence-beam-v-2,185.40625,18.166666666666668));
	//add(entities.wooden-fence-pole-1,126.625,14.875));
	//add(entities.wooden-fence-pole-1,126.65625,13.291666666666666));
	//add(entities.wooden-fence-pole-1,126.65625,17.708333333333332));
	//add(entities.wooden-fence-pole-1,126.65625,19.208333333333332));
	//add(entities.wooden-fence-pole-1,127.8125,12.375));
	//add(entities.wooden-fence-pole-1,128.96875,11.416666666666666));
	//add(entities.wooden-fence-pole-1,130,11.375));
	//add(entities.wooden-fence-pole-1,131.03125,11.375));
	//add(entities.wooden-fence-pole-1,132.03125,11.375));
	//add(entities.wooden-fence-pole-1,166.1875,12.333333333333334));
	//add(entities.wooden-fence-pole-1,167.1875,12.333333333333334));
	//add(entities.wooden-fence-pole-1,168.46875,21.333333333333332));
	//add(entities.wooden-fence-pole-1,176.40625,9.958333333333334));
	//add(entities.wooden-fence-pole-1,179,19.208333333333332));
	//add(entities.wooden-fence-pole-1,183.625,9.916666666666666));
	//add(entities.wooden-fence-pole-1,185.40625,17.833333333333332));
	//add(entities.wooden-fence-pole-1,185.40625,19.208333333333332));
	//add(entities.wooden-fence-pole-2,166.46875,21.333333333333332));
	//add(entities.wooden-fence-pole-2,167.46875,21.333333333333332));
	//add(entities.wooden-fence-pole-2,169.4375,21.291666666666668));
	//add(entities.wooden-fence-pole-2,185.40625,16.625));
	//add(entities.wooden-fence-pole-3,164.1875,12.375));
	//add(entities.wooden-fence-pole-3,165.1875,12.375));
	//add(entities.wooden-fence-pole-3,177.40625,9.958333333333334));
	//add(entities.wooden-fence-pole-3,180.96875,19.208333333333332));
	//add(entities.wooden-fence-pole-3,184.40625,19.208333333333332));
	//add(entities.wooden-fence-pole-4,133.03125,11.458333333333334));
	//add(entities.wooden-fence-pole-4,178.375,9.916666666666666));
	//add(entities.wooden-fence-pole-5,168.1875,12.291666666666666));
	//add(entities.wooden-fence-pole-5,180,19.208333333333332));
	//add(entities.wooden-fence-pole-5,184.625,9.916666666666666));
	add(entities.woodenFencePole5(127.813, 12.125));
	add(entities.woodenFencePole5(128.875, 11.292));
	add(entities.woodenFencePole1(162.688, 33.708));
	add(entities.woodenFencePole3(163.438, 33.708));
	add(entities.woodenFencePole4(166.531, 33.708));
	add(entities.woodenFencePole5(167.313, 33.708));
	add(setOverrideZ(entities.woodenFenceBeamH5(163.063, 33.542), -4));
	add(setOverrideZ(entities.woodenFenceBeamH4(166.938, 33.583), -4));
	add(entities.woodenfencediagonal2(127.781, 12));
	add(entities.woodenfencediagonal2(126.719, 12.917));
	addWoodenFence(128.906, 11.292, 4, true, false, false);
	addWoodenFence(126.750, 13.125, 3, false, false, false);
	addWoodenFence(126.781, 17.667, 3, false, false, false);
	addWoodenFence(166.438, 21, 3, true, false, false);
	addWoodenFence(178.969, 19.125, 2, true, false, false);
	addWoodenFence(184.344, 19.208, 1, true, false, false);
	addWoodenFence(185.344, 16.625, 3, false, false, true);
	add(entities.woodenpallet2(108.90625,57.958333333333336));
	add(entities.woodenpallet2(86.1875,58.333333333333336));
	add(entities.woodenpallet2(97.03125,78.29166666666667));

	const ghoulWeapons = [
		weapons.wpnMeleeNPCGhoulbite
	];
	const weaponsLow = [
		weapons.wpnMeleeBoard1,
		weapons.wpnMeleeBoard2,
		weapons.wpnMeleeWrench,
		weapons.wpnMeleeKnife,
		weapons.wpnMeleeBaton,
		weapons.wpnMeleeCleaver];
	const weaponsMed = [
		weapons.wpnMeleeCombatKnife,
		weapons.wpnMeleeCombatKnifeBlood,
		weapons.wpnMeleeSickle,
		weapons.wpnMeleeBaseballbat2,
		weapons.wpnMeleeSledgehammer,
		weapons.wpnMeleeFireaxe
	];
	const weaponsSmallSharp = [
		weapons.wpnMeleeCombatKnife,
		weapons.wpnMeleeCombatKnifeBlood,
		weapons.wpnMeleeSickle,
		weapons.wpnMeleeKnife,
		weapons.wpnMeleeMachetev1,
		weapons.wpnMeleeMachetev2
	];

	const raiderDropsLow = [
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
		{ inv: invMedicineCarex, chance: 3 },
	];
	const raiderDropsMed = [
		{ inv: invBanana, chance: 10 },
		{ inv: invApple, chance: 10 },
		{ inv: invPear, chance: 10 },
		{ inv: invMango, chance: 10 },
		{ inv: invMuffin, chance: 10 },
		{ inv: invLime, chance: 10 },
		{ inv: invCarrot, chance: 10 },
		{ inv: invLemon, chance: 10 },
		{ inv: invEvergrain, chance: 10 },
		{ inv: invWhiskey, chance: 25 },
		{ inv: invVodka, chance: 25 },
		{ inv: invMedicineCarex, chance: 5 },
	];
	const raiderDropsNommy = [
		{ inv: invChicken2, chance: 40 },
		{ inv: invPumpkinSlice, chance: 40 },
		{ inv: invPan2, chance: 10 },
		{ inv: invMedicineCarex, chance: 5 },
	];

	const ghoulBounds = [
		rect(0, 110, 1, 40), rect(1, 111, 1, 39), rect(2, 111, 1, 39), rect(3, 111, 1, 40), rect(4, 111, 1, 40),
		rect(5, 111, 1, 40), rect(6, 111, 1, 41), rect(7, 111, 1, 41), rect(8, 112, 1, 40), rect(9, 112, 1, 40),
		rect(10, 112, 1, 41), rect(11, 113, 1, 41), rect(12, 113, 1, 41), rect(13, 113, 1, 41),
		rect(14, 114, 1, 40), rect(15, 115, 1, 40), rect(16, 116, 1, 39), rect(17, 117, 1, 37),
		rect(18, 117, 1, 37), rect(19, 118, 1, 35), rect(20, 118, 1, 34), rect(21, 119, 1, 32),
		rect(22, 122, 1, 28), rect(23, 132, 1, 17), rect(24, 137, 1, 10), rect(25, 141, 1, 4),
	];
	const raidBounds = [
		rect(110, 185, 41, 38),
	];
	const raidSpawns = [
		rect(116, 191, 28, 26),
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
		spawnSafe: point(7, 125),
		triggerSafe: point(112, 124),
		speed: 'walker',
		automaticArea: [
			rect(0, 114, 1, 33), rect(1, 114, 1, 33), rect(2, 114, 1, 33), rect(3, 114, 1, 33), rect(4, 114, 1, 33),
			rect(5, 115, 1, 32), rect(6, 115, 1, 33), rect(7, 115, 1, 33), rect(8, 116, 1, 32), rect(9, 116, 1, 33),
			rect(10, 116, 1, 33), rect(11, 117, 1, 32), rect(12, 118, 1, 32), rect(13, 119, 1, 32),
			rect(14, 120, 1, 31), rect(15, 120, 1, 31), rect(16, 121, 1, 29), rect(17, 122, 1, 27),
			rect(18, 122, 1, 26), rect(19, 125, 1, 22), rect(20, 135, 1, 11), rect(21, 140, 1, 5),
		],
		boundary: ghoulBounds,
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
		spawnSafe: point(10.5, 117),
		triggerSafe: point(9, 117.5),
		speed: 'trotsprinter',
		predefinedTriggers: [point(9.1875, 117.25)],
		predefinedSpawns: [point(1.328125, 133.5)],
		boundary: ghoulBounds,
		defaultTrigger: entities.trigger1x1,
	};

	const spawnableRaider1: AutoSpawnable = {
		spawnables: [
			//green
			{ name: 'Steel Tip', info: 'JBp8gEz/WTMA/7yDg///1NT/dkZG/8qmc/+lglP/e1kt//+lAP8KYRf/nokY/2VcRf9nT0T/YU0y/1ZUOf9UVS3/JS8g/ztGNf8uNSL/Jyse/yovIf8/RjL/c0pK/yElGf9zgEwAcWU3susKmAhUAIABWAgEAYAEygAT8AAYATsuCJAx0TAkEHNFigTnQggAAkJEAKmgAuDDQGNc+AYYKEZRhgoTpVBBQtSkEEtIB5biADWbWwAgACABBhLSAACUAkmdAA==' }
		],
		doNotDespawn: true,
		spawnSafe: point(10.5, 117),
		triggerSafe: point(9, 117.5),
		speed: 'trotter',
		automaticArea: raidSpawns,
		boundary: raidBounds,
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRaider2: AutoSpawnable = {
		spawnables: [
			//fire
			{ name: 'Fire Quartz', info: 'KBheMzP/xGIX/+C0tP//a7P/51WG/8g2UP/ALi7/RwAA//+lAP//qBb/lUBp/yseIf8oFRX/JwgI/0w6Ov9FFhb/awAA/zQUFP9MJSX/////AG8tLf9IKir/Tx4e/29vbwDvhLMIVBTAAUUIBAHlAAT/4AAcAAOHCYEKY/1IiBil9AEwOgxfIAAEwSgBFL0MADMKADcIARz+KBJAKGEGmYx/AKIynxAA2WEIfgBAgA2gQAbAQA0zGP4AAE0AhWKVtebGMAA=' }
		],
		doNotDespawn: true,
		spawnSafe: point(10.5, 117),
		triggerSafe: point(9, 117.5),
		speed: 'trotsprinter',
		automaticArea: raidSpawns,
		boundary: raidBounds,
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRaider3: AutoSpawnable = {
		spawnables: [
			//batty
			{ name: 'Razorwing', info: 'JBN5aYP/+w8A//D/lP93TGv/hkVO/3FATf9sAgL/raiu/x6Q//9dUGX/Niw9//+lAP97BAT/NiwW/1NGKv87MTv/ZlJz/3lpgwBQOl7/6wKbAFQiAASFCAQB5QAJ+CAQhYcLAxzBwwAiqAVNKAUEAilwAAYI0ANS4SOfCicOC2GChBzYQAQkQke6ICSD4IAwDYEIQxABAgFBgB5BgB4BAABiAYSUwA==' }
		],
		doNotDespawn: true,
		spawnSafe: point(10.5, 117),
		triggerSafe: point(9, 117.5),
		speed: 'walktrotter',
		automaticArea: raidSpawns,
		boundary: raidBounds,
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRaider4: AutoSpawnable = {
		spawnables: [
			//tracy
			{ name: 'Slashy Tracy', info: 'JB+GrLb/JF5A//+Skv8uXmv/g25u/2EVFf+PgoL/tKnA/7XJyf//pQD/UTw8/yMpMP+GkJv/R09Y/31nfv9dSEj/llhY/2swO/8+TVz/Sy8v/143N/9wZWX/qGJi/2FCQv9QJCT/XEFB/1AyMv8Ayv8AhUJCvIVCQn6FQkIk6yOIDFQkwADmCAQBkygAT8AAYgKJTWAkDoTGBKiUFQEoQc5yAACgkQAuRARjYIJGBgw0Bz4RkGCADIcCDGshwkmyDAMBGBpW1wEAJ3iAExxnRHAEAIATfaFAMAAFICuAc773v/AA' }
		],
		doNotDespawn: true,
		spawnSafe: point(10.5, 117),
		triggerSafe: point(9, 117.5),
		speed: 'trotsprinter',
		automaticArea: raidSpawns,
		boundary: raidBounds,
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRaider5: AutoSpawnable = {
		spawnables: [
			//birb
			{ name: 'Hautkaiva', info: 'KAyslpb/RRMT//f0lP9OSEj/VUpK/5R7e/97VFT/cWNj/zElJf9INjb/qIiI/4Jubv/LAIPFQBwAB1ECA8oACfgQCIkaCVakLABVVVVhxCrHgoKzoMEjLBgFSCACBIgBMyCQXIYAKEAbCqqiAAEIAHARG2xQgwAmCACYMAJQQASgwAkgABIMAqQQARAACAA=' }
		],
		doNotDespawn: true,
		spawnSafe: point(10.5, 117),
		triggerSafe: point(9, 117.5),
		speed: 'trotter',
		automaticArea: raidSpawns,
		boundary: raidBounds,
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRaider6: AutoSpawnable = {
		spawnables: [
			//goth
			{ name: 'Skullface', info: 'KBSBfIP/e0O3/62XxP/5q6v/wrnG/7Gtsv+Wlpb/SCgo/25XV//g1N//KSAu//+lAP8gGyT/ODBA/ysiNP/Ov9b/3dTg/52Zn/////9b////AOoKmwBUEcAAaAgEMAAEygAJ+CAIU0cEwOhKo4AFyYAxgAkAADASIBGuhQSObDgoNa6CBQa5yFBQc18GAMAbCwhCHBQa1wAQAKEZBQQJGvEGADkIADgQAAMQAzCc50AA' }
		],
		doNotDespawn: true,
		spawnSafe: point(10.5, 117),
		triggerSafe: point(9, 117.5),
		speed: 'walktrotter',
		automaticArea: raidSpawns,
		boundary: raidBounds,
		defaultTrigger: entities.trigger1x1,
	};
	const spawnableRaider7: AutoSpawnable = {
		spawnables: [
			//nommy
			{ name: 'Chompy Wompy', info: 'JBtDakj/nAAA//7/AP92Jyf/TTAw/3MiIv//pQD/PDhA/05AKP87IyP/XwwM/01OQP9hTCn/dlI1/1c3Hf9WHBz/NTxC/yYsMf85RE7/SVNc/yIiKv9LHx//KAEB/2AsLP9pQiT/J1ktoq06OnrrAJAASBIUIBAHlAAn4IBCBgADAAAsOQppQMCYpSkAADlSKAQlKliDDQGNc+AYMAMgwoRlNAiYUrOSAJDBtcCAO5xkAACAAB0ApDWtgA==' }
		],
		doNotDespawn: true,
		spawnSafe: point(10.5, 117),
		triggerSafe: point(9, 117.5),
		speed: 'sprinter',
		automaticArea: raidSpawns,
		boundary: raidBounds,
		defaultTrigger: entities.trigger1x1,
	};
	const behaviourRaiderLow: AutoChaserBehavior = {
		onDespawnEntity: entities.npcDespawn,
		onKillEntity: 	entities.npcDeathBlood,
		onSpawnEntity: 	entities.npcSpawnBlack,
		weapons: weaponsLow,
		dropItems: raiderDropsLow,
		respawnTime: MINUTE * 5,
		despawnRespawnTime: SECOND * 30,
	};
	const behaviourRaiderMed: AutoChaserBehavior = {
		onDespawnEntity: entities.npcDespawn,
		onKillEntity: 	entities.npcDeathBlood,
		onSpawnEntity: 	entities.npcSpawnBlack,
		weapons: weaponsMed,
		dropItems: raiderDropsMed,
		respawnTime: MINUTE * 7,
		despawnRespawnTime: SECOND * 30,
		overrideHealth: 130,
	};
	const behaviourRaiderNommy: AutoChaserBehavior = {
		onDespawnEntity: entities.npcDespawn,
		onKillEntity: 	entities.npcDeathBlood,
		onSpawnEntity: 	entities.npcSpawnBlack,
		weapons: [weapons.wpnMeleeNPCBite],
		dropItems: raiderDropsNommy,
		respawnTime: MINUTE * 7,
		despawnRespawnTime: SECOND * 30,
		overrideHealth: 115,
	};
	const behaviourRaiderTracy: AutoChaserBehavior = {
		onDespawnEntity: entities.npcDespawn,
		onKillEntity: 	entities.npcDeathBlood,
		onSpawnEntity: 	entities.npcSpawnBlack,
		weapons: weaponsSmallSharp,
		dropItems: raiderDropsMed,
		respawnTime: MINUTE * 7,
		despawnRespawnTime: SECOND * 30,
		overrideHealth: 130,
	};
	const behaviourRaiderFire: AutoChaserBehavior = {
		onDespawnEntity: entities.npcDespawn,
		onKillEntity: 	entities.npcDeathBlood,
		onSpawnEntity: 	entities.npcSpawnBlack,
		weapons: [weapons.wpnMeleeFireaxe],
		dropItems: raiderDropsMed,
		respawnTime: MINUTE * 7,
		despawnRespawnTime: SECOND * 30,
		overrideHealth: 130,
	};

	const behaviourGhoul: AutoChaserBehavior = {
		onDespawnEntity: entities.npcDespawn,
		onKillEntity: 	entities.npcDeathBlood,
		onSpawnEntity: 	entities.npcSpawnBlack,
		weapons: ghoulWeapons,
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
		respawnTime: MINUTE * 2,
		despawnRespawnTime: SECOND,
	};
	const behaviourFeralGhoul: AutoChaserBehavior = {
		onDespawnEntity: entities.npcDespawn, // in case if it gets stuck it will despawn
		onKillEntity: 	entities.npcDeathBlood,
		onSpawnEntity: 	entities.npcSpawnBlack,
		weapons: ghoulWeapons,
		dropItems: [
			{ inv: invMedicineCarex, chance: 33 },
			{ inv: invPizzaSpoiled, chance: 50 },
		],
		overrideHealth: 250,
		overrideDamage: 40,
		respawnTime: MINUTE * 10,
		despawnRespawnTime: SECOND * 30,
	};
	if (!MAPDEV) {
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

			new DeadlyChaseNPCAutoSpawnable(spawnableRaider1, map, world, behaviourRaiderLow),
			new DeadlyChaseNPCAutoSpawnable(spawnableRaider2, map, world, behaviourRaiderFire),
			new DeadlyChaseNPCAutoSpawnable(spawnableRaider3, map, world, behaviourRaiderMed),
			new DeadlyChaseNPCAutoSpawnable(spawnableRaider4, map, world, behaviourRaiderTracy),
			new DeadlyChaseNPCAutoSpawnable(spawnableRaider5, map, world, behaviourRaiderLow),
			new DeadlyChaseNPCAutoSpawnable(spawnableRaider6, map, world, behaviourRaiderLow),
			new DeadlyChaseNPCAutoSpawnable(spawnableRaider7, map, world, behaviourRaiderNommy),
		].forEach(e => world.aiController?.add(e));
	}

	const apples = [entities.apple, entities.apple2, entities.apple, entities.apple2, entities.appleGreen, entities.appleGreen2];
	const otherFruits = [entities.orange, entities.orange2, entities.pear, entities.banana];
	const guns = [entities.flaregun, entities.blowtorch];
	const sticks = [entities.stick1empty, entities.stick2empty];
	const giftToys = [entities.gift1, entities.gift1flip];
	const giftWeapons = [entities.gift3, entities.gift3flip];
	const giftRandom = [entities.gift2, entities.gift2flip];
	const candyCorn = [entities.candyCorn/*, entities.candyCornFlipped*/];
	const snowballs = [entities.snowballHeld, entities.snowballHeld2];

	const ctrls = map.controllers;

	if (!MAPDEV) {
		ctrls.push(new ctrl.UpdateController(map));
		ctrls.push(new ctrl.LightController(world, map));
		ctrls.push(new ctrl.CloudController(world, map, 5));
		ctrls.push(new ctrl.CollectableController(world, map, apples, 3, pickEntity));
		ctrls.push(new ctrl.CollectableController(world, map, otherFruits, 1, pickEntity));
		ctrls.push(new ctrl.CollectableController(world, map, guns, 3, pickEntity));
		ctrls.push(new ctrl.CollectableController(world, map, sticks, 8, pickEntity));
		ctrls.push(new ctrl.CollectableController(world, map, snowballs, 10, pickEntity,
			undefined, undefined, undefined, () => world.season === Season.Winter));

		ctrls.push(new ctrl.CollectableController(
			world, map, giftToys, 20, pickGiftToy, undefined, undefined, undefined,
			() => world.holiday === Holiday.Christmas || world.holiday === Holiday.NewYears, 0.01));
		ctrls.push(new ctrl.CollectableController(
			world, map, giftWeapons, 5, pickGiftWeapon, undefined, undefined, undefined,
			() => world.holiday === Holiday.Christmas || world.holiday === Holiday.NewYears, 0.05));
		ctrls.push(new ctrl.CollectableController(
			world, map, giftRandom, 1, pickGiftRandom, undefined, undefined, undefined,
			() => world.holiday === Holiday.Christmas || world.holiday === Holiday.NewYears, 0.005));
		ctrls.push(new ctrl.CollectableController(
			world, map, [entities.cap], 5, pickCap, undefined, 1, undefined, undefined, 0.08));
		ctrls.push(new ctrl.CollectableController(
			world, map, [entities.capPurse], 0.8, pickCapPurse, undefined, 1, undefined, undefined, 0.02));
		ctrls.push(new ctrl.CollectableController(
			world, map, [entities.capMedkit], 0.05, pickCapMedkit, undefined, 1, undefined, undefined, 0.009));
		ctrls.push(new ctrl.CollectableController(
			world, map, candyCorn, 10, pickEntity, undefined, undefined, undefined,
			() => world.holiday === Holiday.Halloween, 0.15));
		ctrls.push(new ctrl.CollectableController(
			world, map, [entities.torchHeldUnlit], 5, pickEntity, undefined, undefined, undefined,
			() => world.holiday === Holiday.Halloween, 0.1));

		ctrls.push(new ctrl.PlantController(world, map, {
			area: rect(344.25, 75.25, 6.5, 0.5),
			count: 4,
			stages: [
				[entities.carrot4],
				[entities.carrot3],
				[entities.carrot2, entities.carrot2b],
				[entities.carrot1, entities.carrot1b],
			],
			growOnlyOn: TileType.Dirt,
			onPickEntityType: entities.carrotHeld.typeName,
			isActive: {
				season: Season.Winter | Season.Spring | Season.Autumn
			},
		}));
		ctrls.push(new ctrl.PlantController(world, map, {
			area: rect(344.25, 77.25, 6.5, 0.5),
			count: 4,
			stages: [
				[entities.carrot4],
				[entities.carrot3],
				[entities.carrot2, entities.carrot2b],
				[entities.carrot1, entities.carrot1b],
			],
			growOnlyOn: TileType.Dirt,
			onPickEntityType: entities.carrotHeld.typeName,
			isActive: {
				season: Season.Winter | Season.Spring | Season.Autumn
			},
		}));

		ctrls.push(new ctrl.PlantController(world, map, {
			area: rect(344.25, 79.25, 6.5, 0.5),
			count: 4,
			stages: [
				[entities.carrot4],
				[entities.carrot3],
				[entities.carrot2, entities.carrot2b],
				[entities.carrot1, entities.carrot1b],
			],
			growOnlyOn: TileType.Dirt,
			onPickEntityType: entities.carrotHeld.typeName,
			isActive: {
				season: Season.Winter | Season.Spring | Season.Autumn
			},
		}));

		map.controllers.push(new FlyingCritterController(world, map, entities.spritebot.typeName, 2, 12, {}, true));
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.bat.typeName, 2, 5, {
				time: 'night',
			}));
		ctrls.push(new ctrl.FlyingCritterController(
			world, map, entities.firefly.typeName, 1, 30, {
				season: Season.Autumn | Season.Spring | Season.Summer,
				time: 'night'
			}));
	}

	updateMainMapSeason(world, map, world.season, world.holiday, aiRef);
	map.updateMap = (world, map, season, holiday) => {
		updateMainMapSeason(world, map, season, holiday, aiRef);
		npcs.forEach(npc => npc.onWorldStateChange && npc.onWorldStateChange(world, map, season, holiday));
		setTimeout(addTentPathException, SECOND);
	};
	setTimeout(addTentPathException, SECOND);

	if (BETA || MAPDEV) {
		ctrls.push(new ctrl.WallController(world, map));
	}


	return map;
}

