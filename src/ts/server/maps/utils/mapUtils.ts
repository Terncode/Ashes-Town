import { ServerEntity, ServerMap, IClient, CreateEntityDescription, Controller } from '../../serverInterfaces';
import { World } from '../../world';
import { Rect, CreateEntityMethod, /*PonyOptions,*/ Point, ServerFlags, Entity, MapFlags, MinimapDetails, MapPoint } from '../../../common/interfaces/interfaces';
import { roundPosition, toWorldX, toWorldY } from '../../../common/positionUtils';
import { /*getEntityType, */ AnimatedSkeletonAnimation, boomgateAnimation, boomgateButtonAnimation, getEntityTypeName, landmineAnimation, stableDoorAlarmAnimation, stableDoorAnimation } from '../../../common/entities';
import { addEntityToRegion, getRegionTiles, removeEntityFromRegion } from '../../serverRegion';
import * as entities from '../../../common/entities';
import { updateTileIndices } from '../../../common/tileUtils';
import { generateRegionCollider, generateRegionWalkableMap, getRegionGlobal } from '../../../common/region';
import { PONY_TYPE, tileWidth, tileHeight, REGION_SIZE, MAX_HEALTH, MINUTE, SECOND } from '../../../common/constants';
import { saySystem } from '../../chat';
import { setEntityName, updateEntityVelocity, setEntityAnimation, stopMoving, findEntitiesAt } from '../../entityUtils';
import { includes, hasFlag, delay, sample, random, point, distanceXY } from '../../../common/utils';
import { decreasesDrunk, holdItem, isHoldingArr, killPlayer, teleportTo, unholdItem } from '../../playerUtils';
import { noop } from 'lodash';
import { findEntities, } from '../../serverMap';
import { randomPosition } from '../../controllers/collectableController';
import { BloatSpriteAnimation, RadroachAnimation, DogBrightAnimation, StableKittyAnimation, StableKittyXmasAnimation } from '../../../common/entities';
import { UpdateController } from '../../controllers';
import { createTrade, openClientTrade } from '../../trade';
import * as inv from '../../../common/inventory';
import { DefinedLocalization } from '../../../common/localization';
import { TradeDescription } from '../../tradeItems';
import { lDeathBoomgate, lDeathDoor, lDeathLandMine, lYourMouthNotEmpty } from '../../localization/langMisc';
import { isFacingRight, isInTheAir, setFacingRight } from '../../../common/entities/entityUtils';
import { isEntityColliding } from '../../../common/collision';
import { createNpcHealthHandler } from '../../npc/npcUtils/npcUtils';
import { isEntityInBoundsPoint } from '../../../common/bounds';
import { rect } from '../../../common/rect';
import { logger } from '../../logger';
import { AudioSprite } from '../../../generated/audioFiles';
import { getClientsInDistance } from '../../serverUtils';

export type AddFunction = (entity: ServerEntity) => ServerEntity;
export const worldForTemplates: any = {
	featureFlags: {},
	addEntity(entity: ServerEntity, map: ServerMap) {
		roundPosition(entity);
		const region = getRegionGlobal(map, entity.x, entity.y);
		entity.region = region;
		addEntityToRegion(region, entity, map);
		return entity;
	},
	removeEntity(entity: ServerEntity, map: ServerMap) {
		let removed = false;

		if (entity.region) {
			removed = removeEntityFromRegion(entity.region, entity, map);
		}

		return removed;
	},
};

export function addSpawnPointIndicators(world: World, map: ServerMap) {
	const addSpawn = ({ x, y, w, h }: Rect, name: string,  spawn: boolean) => {
		const e = spawn ? entities.devPoleRed : entities.devPoleYellow;
		world.addEntity(setEntityName(e(x, y), name), map);

		if (w && h) {
			world.addEntity(setEntityName(e(x + w, y), name), map);
			world.addEntity(setEntityName(e(x, y + h), name), map);
			world.addEntity(setEntityName(e(x + w, y + h), name), map);
		}
	};

	addSpawn(map.spawnArea, '__SPAWN__', true);

	for (const [key, spawn] of Array.from(map.spawns.entries())) {
		addSpawn(spawn, key, true);
	}

	for (const spawn of map.respawns) {
		addSpawn(spawn, 'respawn', false);
	}
}

export function generateTileIndicesAndCollidersAndWaterMap(map: ServerMap) {
	for (const region of map.__regions) {
		getRegionTiles(region); // initialize encodedTiles

		if (region.tilesDirty) {
			updateTileIndices(region, map);
		}
	}

	for (const region of map.__regions) {
		if (region.colliderDirty) {
			generateRegionCollider(region, map);
		}
		if (region.walkableMapDirty) {
			generateRegionWalkableMap(region, map);
		}
	}
}

export function removePonies(entities: ServerEntity[]) {
	for (let i = entities.length - 1; i >= 0; i--) {
		if (entities[i].type === PONY_TYPE) {
			entities.splice(i, 1);
		}
	}
}

export interface SignDirection {
	icon: number;
	name: string;
}

/*export interface SignConfig {
	r?: number;
	w?: (SignDirection | undefined)[];
	e?: (SignDirection | undefined)[];
	n?: (SignDirection | undefined)[];
	s?: (SignDirection | undefined)[];
}

export function createDirectionSign(x: number, y: number, config: SignConfig) {
	const result: ServerEntity[] = [];
	const options: SignEntityOptions = { sign: {} };
	const lines: string[] = [];
	const { w = [], e = [], s = [], n = [] } = config;
	const max = clamp(Math.max(w.length, e.length, s.length, n.length), 3, 5);
	const skip = 5 - max;

	function parse(entries: (SignDirection | undefined)[], arrow: string, plates: CreateEntityMethod[], ox: number) {
		for (let i = 0; i < entries.length; i++) {
			const e = entries[i];

			if (e) {
				lines.push(`${arrow} ${e.name}`);
				const nameplate = plates[i](x + ox / tileWidth, y);
				setEntityName(nameplate, e.name);
				result.push(nameplate);
			}
		}
	}

	if (config.r) {
		options.sign.r = config.r;
	}

	const ups = config.r ? entities.directionSignUpsRight : entities.directionSignUpsLeft;
	const downs = config.r ? entities.directionSignDownsLeft : entities.directionSignDownsRight;

	if (config.n) {
		options.sign.n = config.n.map(x => x ? x.icon : -1);
		parse(config.n, '↑', ups.slice(skip), 0);
	}

	if (config.w) {
		options.sign.w = config.w.map(x => x ? x.icon : -1);
		parse(config.w, '←', entities.directionSignLefts.slice(skip), -10);
	}

	if (config.e) {
		options.sign.e = config.e.map(x => x ? x.icon : -1);
		parse(config.e, '→', entities.directionSignRights.slice(skip), 10);
	}

	if (config.s) {
		options.sign.s = config.s.map(x => x ? x.icon : -1);
		parse(config.s, '↓', downs.slice(skip), 0);
	}

	const text = lines.join('\n');
	const entity = entities.directionSign(x, y, options) as ServerEntity;
	entity.interact = (entity, client) => sayTo(client, entity, text, MessageType.System);
	result.push(entity);
	return result;
}*/

function findEntityByType(map: ServerMap, type: number) {
	for (const region of map.__regions) {
		for (const entity of region.entities) {
			if (entity.type === type) {
				return entity;
			}
		}
	}

	return undefined;
}

const patchTypes = [
	entities.cloverPatch3, entities.cloverPatch4, entities.cloverPatch5, entities.cloverPatch6, entities.cloverPatch7
].map(x => x.type);

//const eggBasketTypes = entities.eggBaskets.map(b => b.type);

export function pickUpEntity(client: IClient, entity: number) {
	const hold = client.pony.options && client.pony.options.hold;
	const inventory = client.inventory.get();
	if (hold) {
		const invItemEntity = inv.holdableMap.get(entity);
		if (invItemEntity) {
			const added = inv.addOneItemToInventory(invItemEntity(1), inventory, client.inventory.size());
			if (!added) {
				saySystem(client, 'Full Inventory and mouth');
				return false;
			}
			// 	holdItem(client.pony, entity);
			client.inventory.save(inventory);
			client.inventory.sync();
			return true;
		} else {
			saySystem(client, client.localization.get(lYourMouthNotEmpty));
			return false;
		}
	}

	holdItem(client.pony, entity);
	return true;
}

export function pickCandy(client: IClient) {
	return pickUpEntity(client, entities.candy1.type);
}

export function pickGiftToy(client: IClient) {
	return pickUpEntity(client, entities.gift1Held.type);
}

export function pickGiftWeapon(client: IClient) {
	return pickUpEntity(client, entities.gift3Held.type);
}

export function pickGiftRandom(client: IClient) {
	return pickUpEntity(client, entities.gift2Held.type);
}

export function pickConfetti(client: IClient) {
	return pickUpEntity(client, entities.confettiGun.type);
}

export function pickCap(client: IClient) {
	const count = client.money.get();
	const newCount = count + 1;
	saySystem(client, `${newCount} 🍀`);
	client.money.set(newCount);
	client.playSound.notification(AudioSprite.EventNotificationPlayerPickupCap);
	client.reporter.systemLog(`Cap spawn 1 pickup ${count} -> ${newCount}`);
	/*if (!(client.pony.options && client.pony.options && client.pony.options.hold)) {
		holdItem(client.pony, entities.capPick.type);
	}*/
	return true;
}
export function pickCapPurse(client: IClient) {
	const count = client.money.get();
	const add = random(3, 5, false);
	const newCount = count + add;
	saySystem(client, `${newCount} 🍀`);
	client.money.set(newCount);
	client.playSound.notification(AudioSprite.EventNotificationPlayerPickupCap);
	client.reporter.systemLog(`Cap purse spawn ${add} pickup ${count} -> ${newCount}`);
	return true;
}
export function pickCapMedkit(client: IClient) {
	const count = client.money.get();
	const add = random(5, 12, false);
	const newCount = count + add;
	saySystem(client, `${newCount} 🍀`);
	client.money.set(newCount);
	client.playSound.notification(AudioSprite.EventNotificationPlayerPickupCap);
	client.reporter.systemLog(`Cap medkit spawn ${add} pickup ${count} -> ${newCount}`);
	return true;
}

// export function pickEgg(client: IClient) {
// 	let count = 0;
// 	updateAccountState(client.account, state => state.eggs = count = toInt(state.eggs) + 1);
// 	saySystem(client, `${count} 🥚`);

// 	if (Math.random() < 0.05) {
// 		const options = client.pony.options as PonyOptions;
// 		const basketIndex = eggBasketTypes.indexOf(options.hold || 0);

// 		if (basketIndex >= 0 && basketIndex < (eggBasketTypes.length - 1)) {
// 			holdItem(client.pony, eggBasketTypes[basketIndex + 1]);
// 		}
// 	}
// }

export function pickEntity(client: IClient, entity: ServerEntity) {
	return pickUpEntity(client, entity.type);
}

/*export function checkLantern(client: IClient) {
	const options = client.pony.options as PonyOptions;
	const canPick = options.hold === entities.jackoLanternOn.type || options.hold === entities.jackoLanternOff.type;

	if (!canPick) {
		saySystem(client, 'Get a lantern to collect Mint-Als');
	}

	return canPick;
}*/

/*export function checkBasket(client: IClient) {
	const options = client.pony.options as PonyOptions;
	const canPick = includes(eggBasketTypes, options.hold);

	if (!canPick) {
		saySystem(client, 'Get a basket to collect eggs');
	}

	return canPick;
}*/

/*export function checkNotCollecting(client: IClient) {
	const options = client.pony.options as PonyOptions;
	const canPick = includes(eggBasketTypes, options.hold) ||
		options.hold === entities.jackoLanternOn.type ||
		options.hold === entities.jackoLanternOff.type;
	return !canPick;
}*/

export function positionCap(map: ServerMap) {
	const patch = sample(findEntities(map, e => includes(patchTypes, e.type)));

	if (patch && patch.rtBounds.bounds) {
		const bounds = patch.rtBounds.bounds;
		const position = {
			x: patch.x + bounds.x / tileWidth + random(0, bounds.w / tileWidth, true),
			y: patch.y + bounds.y / tileHeight + random(0, bounds.h / tileHeight, true),
		};
		return position;
	} else {
		return randomPosition(map);
	}
}

export function removeCampfire(world: World, map: ServerMap) {
	const campfireOn = findEntityByType(map, entities.campfireOn.type);
	const campfireOff = findEntityByType(map, entities.campfireOff.type);

	if (campfireOn) {
		world.removeEntity(campfireOn, map);
	}
	if (campfireOff) {
		world.removeEntity(campfireOff, map);
	}
}

export function createBloatSprite(waypoints: Point[]) {
	if (!waypoints.length) {
		console.error('bloatsprite empty waypoints');
		return [entities.bloatSprite(0, 0) as ServerEntity];
	}

	const createBloatSpriteAt = function(waypoint: number) {
		const { x, y } = waypoints[waypoint];

		const entity = entities.bloatSprite(x, y) as ServerEntity;
		entity.wayPoints = waypoints;
		const spriteSpeed = 2;

		let sleepUntil = 0;

		entity.serverUpdate = (_delta, now) => {
			if (sleepUntil > now)
				return;

			const { x, y } = waypoints[waypoint];
			const reachedX = Math.abs(entity.x - x) < 0.2;
			const reachedY = Math.abs(entity.y - y) < 0.2;

			if (reachedX && reachedY) {
				const rand = Math.random();
				updateEntityVelocity(entity, 0, 0, now);

				if (rand < 1) {
					waypoint = (waypoint + 1) % waypoints.length;
					setEntityAnimation(entity, BloatSpriteAnimation.Flying);
					sleepUntil = now + random(0.2, 2, true);
				}
			} else {
				const vx = reachedX ? 0 : (x < entity.x ? -spriteSpeed : spriteSpeed);
				const vy = reachedY ? 0 : (y < entity.y ? -spriteSpeed : spriteSpeed);

				if (entity.vx !== vx || entity.vy !== vy) {
					updateEntityVelocity(entity, vx, vy, now);
					setEntityAnimation(entity, BloatSpriteAnimation.Flying, vx === 0 ? undefined : vx > 0);
				}
			}
		};

		return entity;
	};

	return [createBloatSpriteAt(0)];
}

export function createRadroach(waypoints: Point[]) {
	if (!waypoints.length) {
		console.error('radroach empty waypoints');
		return entities.radroach(0, 0) as ServerEntity;
	}

	const createRadroachAt = function(waypoint: number) {
		const { x, y } = waypoints[waypoint];
		const entity = entities.radroach(x, y) as ServerEntity;
		entity.wayPoints = waypoints;
		const roachSpeed = 2;

		let sleepUntil = 0;

		entity.reset = () => {
			waypoint = waypoints.indexOf(sample(waypoints)!);
			entity.x = waypoints[waypoint].x;
			entity.y = waypoints[waypoint].y;
			setEntityAnimation(entity, RadroachAnimation.HeadIdle);
		};

		entity.serverUpdate = (_delta, now) => {
			if (sleepUntil > now)
				return;

			const { x, y } = waypoints[waypoint];
			const reachedX = Math.abs(entity.x - x) < 0.2;
			const reachedY = Math.abs(entity.y - y) < 0.2;

			if (reachedX && reachedY) {
				const rand = Math.random();
				updateEntityVelocity(entity, 0, 0, now);

				if (rand < 0.1) {
					setEntityAnimation(entity, RadroachAnimation.WingsIdle);
					sleepUntil = now + 2;
				} else if (rand < 0.3) {
					setEntityAnimation(entity, RadroachAnimation.HeadIdle);
					sleepUntil = now + 2;
				} else if (rand < 0.6) {
					setEntityAnimation(entity, RadroachAnimation.Still);
					sleepUntil = now + 2;
				} else {
					waypoint = (waypoint + 1) % waypoints.length;
					setEntityAnimation(entity, RadroachAnimation.Still);
					sleepUntil = now + random(0.2, 2, true);
				}
			} else {
				const vx = reachedX ? 0 : (x < entity.x ? -roachSpeed : roachSpeed);
				const vy = reachedY ? 0 : (y < entity.y ? -roachSpeed : roachSpeed);

				if (entity.vx !== vx || entity.vy !== vy) {
					updateEntityVelocity(entity, vx, vy, now);
					setEntityAnimation(entity, RadroachAnimation.Walk, vx === 0 ? undefined : vx > 0);
				}
			}
		};

		return entity;
	};

	return createRadroachAt(0);
}


export function convertToKillable(entity: ServerEntity, serverMap: ServerMap,
	world: World, maxHealth = MAX_HEALTH, deadEntity?: CreateEntityMethod, respawnTime = MINUTE * 7,
	hitSound?: AudioSprite) {
	const ref = entity.serverUpdate;
	let timeout: NodeJS.Timeout | undefined;

	const c = () => {
		if (timeout) {
			clearTimeout(timeout);
			timeout = undefined;
		}
	};

	const killable = createNpcHealthHandler(entity, () => {
		c();
		if (hitSound) {
			getClientsInDistance(serverMap, entity.x, entity.y, 30, client => {
				client.playSound.pos(hitSound, entity.x, entity.y, 30);
			});
		}
		stopMoving(entity, Date.now());
		timeout = setTimeout(() => {
			entity.serverUpdate = ref;
		}, SECOND * 5);
	}, (client) => {

		world.removeEntity(entity, serverMap);
		if (deadEntity) {
			const right = isFacingRight(client?.pony || entity);
			const ohNo = deadEntity(entity.x, entity.y, { flipped: right });
			world.addEntity(ohNo, serverMap);
			setTimeout(() => {
				world.removeEntity(ohNo, serverMap);
			}, SECOND);
		}
		entity.serverUpdate = noop;
		stopMoving(entity, Date.now());
		timeout = setTimeout(() => {
			if (entity.reset) {
				entity.reset();
			}
			killable.health.set(maxHealth);
			entity.serverUpdate = ref;
			world.addEntity(entity, serverMap);
		}, respawnTime);
	}, maxHealth);
	return killable;
}

//stableKitty
export function createstableKitty(waypoints: Point[]) {
	const createstableKittyAt = function(waypoint: number) {
		const { x, y } = waypoints[waypoint];
		const entity = entities.stableKitty(x, y) as ServerEntity;
		setEntityName(entity, 'Kepler');
		entity.options = { npc: true };
		entity.wayPoints = waypoints;
		const stableKittySpeedWalk = 1;
		//const stableKittySpeedRun = 2; //add kitty running (which would be somewhat rare and only if its already walking (not sitting))

		let sleepUntil = 0;

		entity.serverUpdate = (_delta, now) => {
			if (sleepUntil > now)
				return;

			const { x, y } = waypoints[waypoint];
			const reachedX = Math.abs(entity.x - x) < 0.2;
			const reachedY = Math.abs(entity.y - y) < 0.2;

			if (reachedX && reachedY) {
				const rand = Math.random();
				updateEntityVelocity(entity, 0, 0, now);

				if (rand < 0.3) {
					setEntityAnimation(entity, StableKittyAnimation.Idle);
					sleepUntil = now + 4;
				} else if (rand < 0.6) {
					setEntityAnimation(entity, StableKittyAnimation.Still);
					sleepUntil = now + 2;
				} else {
					waypoint = (waypoint + 1) % waypoints.length;
					setEntityAnimation(entity, StableKittyAnimation.Idle);
					sleepUntil = now + random(0.2, 2, true);
				}
			} else {
				const vx = reachedX ? 0 : (x < entity.x ? -stableKittySpeedWalk : stableKittySpeedWalk);
				const vy = reachedY ? 0 : (y < entity.y ? -stableKittySpeedWalk : stableKittySpeedWalk);

				if (entity.vx !== vx || entity.vy !== vy) {
					updateEntityVelocity(entity, vx, vy, now);
					setEntityAnimation(entity, StableKittyAnimation.Walk, vx === 0 ? undefined : vx > 0);
				}
			}
		};

		return entity;
	};

	return [createstableKittyAt(0)];
}

//stableKittyxmas
export function createstableKittyXmas(waypoints: Point[]) {
	const createstableKittyAt = function(waypoint: number) {
		const { x, y } = waypoints[waypoint];
		const entity = entities.stableKittyXmas(x, y) as ServerEntity;
		setEntityName(entity, 'Festive Kepler');
		entity.options = { npc: true };
		entity.wayPoints = waypoints;
		const stableKittySpeedWalk = 1;
		//const stableKittySpeedRun = 2; //add kitty running (which would be somewhat rare and only if its already walking (not sitting))

		let sleepUntil = 0;

		entity.serverUpdate = (_delta, now) => {
			if (sleepUntil > now)
				return;

			const { x, y } = waypoints[waypoint];
			const reachedX = Math.abs(entity.x - x) < 0.2;
			const reachedY = Math.abs(entity.y - y) < 0.2;

			if (reachedX && reachedY) {
				const rand = Math.random();
				updateEntityVelocity(entity, 0, 0, now);

				if (rand < 0.3) {
					setEntityAnimation(entity, StableKittyXmasAnimation.Idle);
					sleepUntil = now + 4;
				} else if (rand < 0.6) {
					setEntityAnimation(entity, StableKittyXmasAnimation.Still);
					sleepUntil = now + 2;
				} else {
					waypoint = (waypoint + 1) % waypoints.length;
					setEntityAnimation(entity, StableKittyXmasAnimation.Idle);
					sleepUntil = now + random(0.2, 2, true);
				}
			} else {
				const vx = reachedX ? 0 : (x < entity.x ? -stableKittySpeedWalk : stableKittySpeedWalk);
				const vy = reachedY ? 0 : (y < entity.y ? -stableKittySpeedWalk : stableKittySpeedWalk);

				if (entity.vx !== vx || entity.vy !== vy) {
					updateEntityVelocity(entity, vx, vy, now);
					setEntityAnimation(entity, StableKittyXmasAnimation.Walk, vx === 0 ? undefined : vx > 0);
				}
			}
		};

		return entity;
	};

	return [createstableKittyAt(0)];
}

export function createstableKittyHalloween(waypoints: Point[]) {
	const createstableKittyAt = function(waypoint: number) {
		const { x, y } = waypoints[waypoint];
		const entity = entities.stableKittyHalloween(x, y) as ServerEntity;
		setEntityName(entity, 'Spooky Kepler');
		entity.options = { npc: true };
		entity.wayPoints = waypoints;
		const stableKittySpeedWalk = 1;
		//const stableKittySpeedRun = 2; //add kitty running (which would be somewhat rare and only if its already walking (not sitting))

		let sleepUntil = 0;

		entity.serverUpdate = (_delta, now) => {
			if (sleepUntil > now)
				return;

			const { x, y } = waypoints[waypoint];
			const reachedX = Math.abs(entity.x - x) < 0.2;
			const reachedY = Math.abs(entity.y - y) < 0.2;

			if (reachedX && reachedY) {
				const rand = Math.random();
				updateEntityVelocity(entity, 0, 0, now);

				if (rand < 0.3) {
					setEntityAnimation(entity, StableKittyXmasAnimation.Idle);
					sleepUntil = now + 4;
				} else if (rand < 0.6) {
					setEntityAnimation(entity, StableKittyXmasAnimation.Still);
					sleepUntil = now + 2;
				} else {
					waypoint = (waypoint + 1) % waypoints.length;
					setEntityAnimation(entity, StableKittyXmasAnimation.Idle);
					sleepUntil = now + random(0.2, 2, true);
				}
			} else {
				const vx = reachedX ? 0 : (x < entity.x ? -stableKittySpeedWalk : stableKittySpeedWalk);
				const vy = reachedY ? 0 : (y < entity.y ? -stableKittySpeedWalk : stableKittySpeedWalk);

				if (entity.vx !== vx || entity.vy !== vy) {
					updateEntityVelocity(entity, vx, vy, now);
					setEntityAnimation(entity, StableKittyXmasAnimation.Walk, vx === 0 ? undefined : vx > 0);
				}
			}
		};

		return entity;
	};

	return [createstableKittyAt(0)];
}

//stableKitty
export function createDogBright(waypoints: Point[]) {
	const createDogBrightAt = function(waypoint: number) {
		const { x, y } = waypoints[waypoint];
		const entity = entities.dogBright(x, y) as ServerEntity;
		entity.wayPoints = waypoints;

		const dog1SpeedWalk = 1.2;

		let sleepUntil = 0;

		entity.serverUpdate = (_delta, now) => {
			if (sleepUntil > now)
				return;

			const { x, y } = waypoints[waypoint];
			const reachedX = Math.abs(entity.x - x) < 0.2;
			const reachedY = Math.abs(entity.y - y) < 0.2;

			if (reachedX && reachedY) {
				const rand = Math.random();
				updateEntityVelocity(entity, 0, 0, now);

				if (rand < 0.3) {
					setEntityAnimation(entity, DogBrightAnimation.Idle);
					sleepUntil = now + 4;
				} else if (rand < 0.6) {
					setEntityAnimation(entity, DogBrightAnimation.Still);
					sleepUntil = now + 2;
				} else {
					waypoint = (waypoint + 1) % waypoints.length;
					setEntityAnimation(entity, DogBrightAnimation.Idle);
					sleepUntil = now + random(0.2, 2, true);
				}
			} else {
				const vx = reachedX ? 0 : (x < entity.x ? -dog1SpeedWalk : dog1SpeedWalk);
				const vy = reachedY ? 0 : (y < entity.y ? -dog1SpeedWalk : dog1SpeedWalk);

				if (entity.vx !== vx || entity.vy !== vy) {
					updateEntityVelocity(entity, vx, vy, now);
					setEntityAnimation(entity, DogBrightAnimation.Walk, vx === 0 ? undefined : vx > 0);
				}
			}
		};

		return entity;
	};

	return [createDogBrightAt(0)];
}


export function removeSeasonalObjects(world: World, map: ServerMap) {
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

export function cycleEntity(description: {
	entity: CreateEntityDescription,
	otherEntity: CreateEntityDescription,
	}, world: World, map: ServerMap, check: (delta: number, time: number) => boolean) {


	if (description.entity.entity.type === description.otherEntity.entity.type) {
		if (DEVELOPMENT) {
			console.error('Cannot cycle between entity of the same type');
		}
		const entity = world.addEntity(description.entity.entity(description.entity.x, description.entity.y), map);
		entity.doNotDeload = true;
		return;
	}
	const getCurrentEntity = (delta: number) => {
		return check(delta, world.time) ? description.entity : description.otherEntity;
	};

	const entity = getCurrentEntity(0);
	let updateController: UpdateController;
	let addedEntity = world.addEntity(entity.entity(entity.x, entity.y), map);
	const serverUpdate = (delta: number) => {
		let target = getCurrentEntity(delta);
		if (target.entity.type !== addedEntity.type) {
			if (!updateController) {
				updateController = world.controllers.find(e => e instanceof UpdateController) as UpdateController;
			}
			if (updateController) {
				updateController.removeEntity(addedEntity);
			}
			world.removeEntity(addedEntity, map);
			addedEntity = world.addEntity(target.entity(target.x, target.y), map);
			addedEntity.serverUpdate = serverUpdate;
			if (updateController) {
				updateController.addEntity(addedEntity);
			}
		}
	};
	addedEntity.serverUpdate = serverUpdate;
}

function decreaseNegativeSafe(number: number, delta: number) {
	if (number === 0)
		return 0;
	const result = number - delta;
	return result < 0 ? 0 : result;
}

export function createStableDoor(x: number, y: number, type: 'medical' | 'security' | '', world: World, map: ServerMap) {
	const DOOR_CLOSING_TIME = 1;
	const DOOR_OPEN_TIME = 5; // also includes time of door being opened
	const door = world.addEntity(entities.stableDoor(x, y), map);
	const alarm = world.addEntity(entities.stableDoorAlarm(x, y), map);
	const bottomTransp = world.addEntity(entities.stableDoorBottomTransp(x, y - 0.875), map);
	let bottom: ServerEntity | undefined;
	let collider: ServerEntity | undefined;
	let terminal: ServerEntity | undefined;
	let lightGreen: ServerEntity | undefined;
	let lightAlarm: ServerEntity | undefined;
	let closed = true;
	let doorTimer = 0;
	let wallEntity = type === 'medical' ? entities.stableWallDoorMedical :
						type === 'security' ? entities.stableWallDoorSecurity : entities.stableWallDoor;

	const wall = world.addEntity(wallEntity(x - 1.5, y), map);
	wall.boopX = 0.5;

	const kickTrigger = (_: ServerEntity, client: IClient) => {
		world.kick(client, 'unstuck');
	};

	world.addEntity(entities.triggerStableDoorTall(x - 1.0625, y - 0.18), map).trigger = kickTrigger;
	world.addEntity(entities.triggerStableDoor(x + 1.15, y - 0.15), map).trigger = kickTrigger;
	world.addEntity(entities.triggerStableDoor(x - 2.15, y - 0.15), map).trigger = kickTrigger;

	setEntityAnimation(door, stableDoorAnimation.Closed);
	world.addEntity(entities.stableWallDoorArc(x, y), map);

	const openDoor = () => {
		if (!closed || doorTimer)
			return;
		toggleAlarm(true);
		toggleTerminal(true);
		toggleCollider(false);
		toggleDoorBottom(true);
		setEntityAnimation(door, stableDoorAnimation.Opening);
		setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAon);
		doorTimer = DOOR_OPEN_TIME;
		closed = false;
	};

	const toggleDoor = () => {
		if (closed && !doorTimer) {
			openDoor();
		}
	};

	const toggleAlarm = (on: boolean) => {
		lightAlarm && world.removeEntity(lightAlarm, map);
		lightAlarm = undefined;
		if (on) {
			lightAlarm = world.addEntity(entities.stableDoorLightRed(x + 1.25, y - 2.625), map);
		}
	};
	const toggleTerminal = (on: boolean) => {
		terminal && world.removeEntity(terminal, map);
		const entity = on ? entities.terminalDoorOn : entities.terminalDoorOff;
		terminal = world.addEntity(entity(x - 1.1875, y), map);
		terminal.interact = terminal.boop = toggleDoor;
		lightGreen && world.removeEntity(lightGreen, map);
		lightGreen = undefined;
		if (on) {
			lightGreen = world.addEntity(entities.stableDoorLightGreen(x - 1.1875, y - 1.1), map);
		}
	};
	const hurtPlayer = (client: IClient): boolean => {
		const damage = 20;
		const h = client.health.current;
		const newH = h - damage;
		if (0 >= newH) {
			killPlayer(client, lDeathDoor);
			return true;
		}
		client.health.set(newH);
		return false;
	};

	const toggleCollider = (on: boolean) => {
		if (collider) {
			world.removeEntity(collider, map);
			collider = undefined;
		}
		if (on) {
			const cRef = collider = world.addEntity(entities.colliderStableDoor(x - 0.875, y - 0.125), map);
			const triggerLogic = (_:ServerEntity, client: IClient) => {
				const offset = 0.03;
				if (client.pony.y < y + offset) {
					if (!hurtPlayer(client)) {
						stopMoving(client.pony, Date.now());
						teleportTo(client, client.pony.x, y - 0.2);
					}
				} else {
					if (!hurtPlayer(client)) {
						stopMoving(client.pony, Date.now());
						teleportTo(client, client.pony.x, y + 0.2);
					}
				}
				if (isEntityColliding(client.pony.x, client.pony.y, client.map, isInTheAir(client.pony))) {
					killPlayer(client, lDeathDoor);
				}
			};

			collider.trigger = triggerLogic;

			if (cRef.region) { // fallback server side logic to get player off the trigger
				for (const client of cRef.region.subClients) {
					if (isEntityInBoundsPoint(cRef, client.pony, 0)) {
						triggerLogic(client.pony, client);
					}
				}
			}
		}
	};

	const toggleDoorBottom = (on: boolean) => {
		bottom && world.removeEntity(bottom, map);
		bottom = undefined;
		if (on) {
			bottom = world.addEntity(entities.stableDoorBottom(bottomTransp.x, bottomTransp.y), map);
		}
	};
	toggleTerminal(false);
	toggleCollider(true);

	const closeDoor = () => {
		if (closed || doorTimer)
			return;
		toggleTerminal(false);
		toggleCollider(true);
		setEntityAnimation(door, stableDoorAnimation.Closing);
		doorTimer = DOOR_CLOSING_TIME;
		closed = true;
	};
	const onFullyClosedDoor = () => {
		setEntityAnimation(door, stableDoorAnimation.Closed);
		setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAblank);
		toggleAlarm(false);
		toggleDoorBottom(false);
	};

	wall.interact = wall.boop = toggleDoor;

	door.serverUpdate = delta => {
		if (doorTimer) {
			doorTimer = decreaseNegativeSafe(doorTimer, delta);
			if (!doorTimer) {
				if (!closed) {
					closeDoor();
				} else {
					onFullyClosedDoor();
				}
			}
		}
	};
}


export function createBoomgate(xButton: number, yButton: number, xGate: number, yGate: number, world: World, map: ServerMap, xGateExtra: number, yGateExtra: number, extra?: boolean) {
	const gate = world.addEntity(entities.boomgateAnimated(xGate, yGate), map);
	const gateExtra = world.addEntity(entities.boomgateBackAnimated(xGateExtra, yGateExtra), map);
	if (!extra) {
		world.removeEntity(gateExtra, map);
	}
	let collider: ServerEntity | undefined;
	let colliderExtra: ServerEntity | undefined;
	let lightAlarm: ServerEntity | undefined;
	let closed = true;
	let buttonEntity = entities.boomgateButtonAnimated;
	let gateTimer = 0;

	const button = world.addEntity(buttonEntity(xButton, yButton), map);
	button.boopY = 0.2;

	const openGate = () => {
		if (!closed)
			return;
		toggleAlarm(true);
		toggleCollider(false);
		setEntityAnimation(button, boomgateButtonAnimation.Open);
		setEntityAnimation(gate, boomgateAnimation.Opening);
		closed = false;
		if (extra) {
			setEntityAnimation(gateExtra, boomgateAnimation.Opening);
		}
		gateTimer = 0.5;
	};

	const toggleGate = () => {
		if (closed) {
			openGate();
		} else if (!closed) {
			closeGate();
		}
	};
	const toggleAlarm = (on: boolean) => {
		lightAlarm && world.removeEntity(lightAlarm, map);
		lightAlarm = undefined;
		if (on) {
			lightAlarm = world.addEntity(entities.stableDoorLightRed(xButton + 0.12, yButton - 0.8), map);
		}
	};
	const hurtPlayer = (client: IClient): boolean => {
		const damage = 20;
		const h = client.health.current;
		const newH = h - damage;
		if (0 >= newH) {
			killPlayer(client, lDeathBoomgate);
			return true;
		}
		client.health.set(newH);
		return false;
	};

	const toggleCollider = (on: boolean) => {
		if (collider) {
			world.removeEntity(collider, map);
			collider = undefined;
		}
		if (colliderExtra) {
			world.removeEntity(colliderExtra, map);
			collider = undefined;
		}
		if (on) {
			const cRef = collider = world.addEntity(entities.boomgateCollider(xGate, yGate), map);
			const triggerLogic = (_:ServerEntity, client: IClient) => {
				const offset = 0.03;
				if (client.pony.y < yGate + offset) {
					if (!hurtPlayer(client)) {
						stopMoving(client.pony, Date.now());
						teleportTo(client, client.pony.x, yGate - 0.5);
					}
				} else {
					if (!hurtPlayer(client)) {
						stopMoving(client.pony, Date.now());
						teleportTo(client, client.pony.x, yGate + 0.5);
					}
				}
				if (isEntityColliding(client.pony.x, client.pony.y, client.map, isInTheAir(client.pony))) {
					killPlayer(client, lDeathBoomgate);
				}
			};

			collider.trigger = triggerLogic;

			if (cRef.region) { // fallback server side logic to get player off the trigger
				for (const client of cRef.region.subClients) {
					if (isEntityInBoundsPoint(cRef, client.pony, 0)) {
						triggerLogic(client.pony, client);
					}
				}
			}
			if (extra) {
				const cRefExtra =  colliderExtra = world.addEntity(entities.boomgateCollider(xGateExtra - 1, yGateExtra), map);
				colliderExtra.trigger = triggerLogic;
				if (cRefExtra.region) { // fallback server side logic to get player off the trigger
					for (const client of cRefExtra.region.subClients) {
						if (isEntityInBoundsPoint(cRefExtra, client.pony, 0)) {
							triggerLogic(client.pony, client);
						}
					}
				}
			}
		}
	};

	toggleCollider(true);

	const closeGate = () => {
		if (closed)
			return;
		toggleAlarm(false);
		toggleCollider(true);
		setEntityAnimation(gate, boomgateAnimation.Closing);
		setEntityAnimation(button, boomgateButtonAnimation.Closed);
		closed = true;
		if (extra) {
			setEntityAnimation(gateExtra, boomgateAnimation.Closing);
		}
		gateTimer = 0.5;
	};
	button.interact = button.boop = toggleGate;

	const fullyClosedGate = () => {
		setEntityAnimation(gate, boomgateAnimation.Closed);
		if (extra) {
			setEntityAnimation(gateExtra, boomgateAnimation.Closed);
		}
	};
	const fullyOpenGate = () => {
		setEntityAnimation(gate, boomgateAnimation.Open);
		if (extra) {
			setEntityAnimation(gateExtra, boomgateAnimation.Open);
		}
	};

	gate.serverUpdate = delta => {
		if (gateTimer) {
			gateTimer = decreaseNegativeSafe(gateTimer, delta);
			if (!gateTimer) {
				if (!closed) {
					fullyOpenGate();
				} else {
					fullyClosedGate();
				}
			}
		}
	};
	if (extra) {
		gateExtra.serverUpdate = delta => {
			if (gateTimer * 2) {
				gateTimer = decreaseNegativeSafe(gateTimer * 2, delta);
				if (!gateTimer) {
					if (!closed) {
						fullyOpenGate();
					} else {
						fullyClosedGate();
					}
				}
			}
		};
	}
}

const lVendingMachine = DefinedLocalization.define({
	default: 'Vending machine',
	ru: 'Торговый автомат',
});

export function createVendingMachine(x: number, y: number, type: 'left' | 'right' |  '', world: World, map: ServerMap, items?: CreateEntityMethod[], tradeDescription?: TradeDescription[]) {
	const add = (entity: Entity) => world.addEntity(entity, map);
	let vendingEntity = entities.vending1;

	switch (type) {
		case '':
			add(entities.vendingGlass(x, y));
			break;
		case 'left':
			vendingEntity = entities.vendingSideLeft;
			break;
		case 'right':
			vendingEntity = entities.vendingSideRight;
			break;
	}
	const vending = world.addEntity(vendingEntity(x, y), map);
	setEntityName(vending, 'Vending machine');

	let xOffsets = [0.21875, 0.5, 0.782];
	if (items) {
		for (let i = 0; i < items.length; i++) {
			const xx = xOffsets[i % xOffsets.length];
			add(items[i](x + xx, y));
		}
	}

	if (tradeDescription) {
		const traderMethods = createTrade(x, y, map);
		traderMethods.updateTrades(tradeDescription, lVendingMachine);

		vending.interact = (_, c) => openClientTrade(c, traderMethods.trader);
	}
}

const lPingPongGifts = DefinedLocalization.define({
	default: 'Gifts',
	ru: 'Подарки',
});
export function createPingPongGifts(x: number, y: number, world: World, map: ServerMap, tradeDescription?: TradeDescription[]) {
	let vendingEntity = entities.xmasPingPongGifts;

	const vending = world.addEntity(vendingEntity(x, y), map);
	setEntityName(vending, 'Gifts');


	if (tradeDescription) {
		const traderMethods = createTrade(x, y, map);
		traderMethods.updateTrades(tradeDescription, lPingPongGifts);

		vending.interact = (_, c) => openClientTrade(c, traderMethods.trader);
	}
}

interface SkeletonState {
	state: AnimatedSkeletonAnimation;
	percentage: number;
	time: number;
}

export function createAnimatedSkeleton(x: number, y: number, add: (entity: ServerEntity) => ServerEntity) {
	const entity = add(entities.haloAnimatedSkeleton(x, y));
	const stateArray: SkeletonState[] = [
		{ state: AnimatedSkeletonAnimation.Lying, percentage: 1, time: 200},
		{ state: AnimatedSkeletonAnimation.Wake, percentage: 1, time: 2},
		{ state: AnimatedSkeletonAnimation.Turn, percentage: 0.5, time: 2},
		{ state: AnimatedSkeletonAnimation.Lie, percentage: 1, time: 2},
	];
	let stateIndex = 0;
	const getNextState = (): SkeletonState => {
		stateIndex = ++stateIndex % stateArray.length;
		if (Math.random() >= stateArray[stateIndex].percentage) {
			return getNextState();
		}
		return stateArray[stateIndex];
	};
	let time = random(200);
	entity.serverUpdate = (delta) => {
		if (time < 0) {
			const newState = getNextState();
			time = newState.time;
			setEntityAnimation(entity, newState.state);
		} else {
			time -= delta;
		}
	};
}

export function upscaleTiles(oldWidth: number, newWith: number, tiles: number[], defaultTile = 0) {
	const reader = [...tiles];
	if (oldWidth > newWith)
		return reader;

	const newTiles: number[] = [];
	let i = 0;
	while (reader.length) {
		if (i < oldWidth * REGION_SIZE) {
			const value = reader.shift();
			newTiles.push(value!);
		} else {
			newTiles.push(defaultTile);
		}
		i++;
		if (i >= newWith * REGION_SIZE) {
			i = 0;
		}
	}
	return newTiles;
}


export function createLandmine(x: number, y: number, map: ServerMap, add: (entity: ServerEntity) => ServerEntity, remove: (entity: ServerEntity) => boolean) {
	const DETONATION_TIME = 1.5;
	const EXPLOSION_DURATION = 0.5;
	const PRESENCE_OF_EXPLOSION_ENTITY = 1;
	const LIGHT_TIME = 0.21;
	const PRESENCE_ASH = 20;
	const getRespawnTime = () => random(34, 45);

	let activated = false;
	let detonating = false;
	let detonationTime = 0;

	let exploding = false;
	let explodingTime = 0;

	let respawning = false;
	let respawningTime = 0;

	let explosionEntity: ServerEntity | undefined;
	let explosionEntityTime = 0;
	let lightTime = 0;

	let ash: ServerEntity | undefined;
	let ashTime = 0;
	const landmine = add(entities.landmineAnimated(x, y));
	const trigger: ServerEntity = entities.triggerManhole(x + 0.15625, y - 0.125);
	let triggerOnMap = false;
	let explosionArea: ServerEntity | undefined;
	let light: ServerEntity | undefined;

	const addLight = () => {
		lightTime = LIGHT_TIME;
		if (light)
			remove(light);
		light = add(entities.landmineExplosionLight(x, y));
	};
	const removeLandMineTrigger = () => {
		if (triggerOnMap) {
			remove(trigger);
			trigger.id = 0;
			triggerOnMap = false;
		}
	};
	const createLandMineTriggerZone = () => {
		removeLandMineTrigger();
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
		explosionArea = add(entities.triggerLandmine(x - 1.5625, y - 2.625));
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
		setEntityAnimation(landmine, landmineAnimation.landgone);
		respawning = true;
		addLight();
		respawningTime = getRespawnTime();

		if (!ash) {
			ash = add(entities.landmineAsh(x - 0.75, y - 0.875));
			ashTime = PRESENCE_ASH;
		}
		if (!explosionEntity) {
			explosionEntity = add(entities.landmineExplosion(x, y));
			explosionEntityTime = PRESENCE_OF_EXPLOSION_ENTITY;
		}

		const xx = x - 1.5625;
		const yy = y - 2.625;
		getClientsInDistance(map, xx, yy, 30, client => {
			client.playSound.pos(AudioSprite.EntitiesMineExplosion, xx, yy, 30);
		});

		// addExplosionArea().trigger = (_, client) => {
		// 	killPlayer(client, LeaveReason.LandMine, true);
		// };
		if (hasFlag(map.flags, MapFlags.EnableMelee)) {
			const max = 5;
			const gen = findEntitiesAt(map, x,y, rect(-10, -10, 20, 20), true);
			while (true) {
				const entity = gen.next().value;
				if (!entity || entity?.client?.dead || entity?.landmineImmunity)
					break;

				const dist = distanceXY(entity.x, entity.y, x,y);
				const h = entity.health.current;
				const a = 1 - (dist / max);
				const sub = (a * MAX_HEALTH) * 1.25;
				const actualDamage = Math.round(h - sub);
				if (actualDamage < h) {
					entity.health.set(actualDamage, lDeathLandMine);
				}
			}
		} else {
			addExplosionArea().trigger = (_, client) => {
				killPlayer(client, lDeathLandMine);
			};
		}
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
		if (lightTime) {
			lightTime -=delta;
			if (lightTime < 0) {
				if (light) {
					remove(light);
				}
				lightTime = 0;
			}
		}
		if (exploding) {
			explodingTime -= delta;
			if (explodingTime < 0) {
				exploding = false;
				explodingTime = 0;
				removeExplosionArea();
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
		if (ash) {
			ashTime -= delta;
			if (ashTime < 0) {
				remove(ash);
				ash = undefined;
				ashTime = 0;
			}
		}
	};
	createLandMineTriggerZone();
}

export function createDrinkingFountain(x: number, y: number, type: 'right' | 'left', add: (entity: ServerEntity) => ServerEntity) {
	let fountainType = type === 'left' ? setFacingRight(entities.stableFurnitureDrinkFountain(x, y)) : entities.stableFurnitureDrinkFountain(x, y);
	let water = type === 'left' ? setFacingRight(entities.stableFurnitureDrinkFountainWater(x, y)) : entities.stableFurnitureDrinkFountainWater(x, y);

	add(water);
	const fountain = add(fountainType);

	let canInteract = true;
	fountain.interact = (_, client ) => {
		if (!canInteract) return;
		setEntityAnimation(water, entities.StableFurnitureDrinkFountainAnimation.water);
		decreasesDrunk(client, 1);
		const options = client.pony.options;
		if (options && (options.hold === entities.drinkGlassEmptyFreeHeld.type)) {
			holdItem(client.pony, entities.drinkGlassWaterFreeHeld.type);
		}
		canInteract = false;
		setTimeout(() => {
			canInteract = true;
			setEntityAnimation(water, entities.StableFurnitureDrinkFountainAnimation.nowater);
		}, SECOND * 5);
	};

	//setEntityName(fountain, 'Drinking fountain');
	return fountain;
}

export function createKuler(x: number, y: number, add: (entity: ServerEntity) => ServerEntity) {
	const kuler = add(entities.kuler(x, y));
	kuler.interact = (_, client ) => {
		const options = client.pony.options;
		if (options && (!options.hold || options.hold === entities.drinkGlassEmptyFreeHeld.type)) {
			holdItem(client.pony, entities.drinkGlassWaterFreeHeld.type);
		}
	};
	setEntityName(kuler, 'Water dispenser');
	return kuler;
}

export async function effectEntity(entity: ServerEntity, map: ServerMap, world: World, lifetime: number) {
	world.addEntity(entity, map);
	await delay(lifetime);
	world.removeEntity(entity, map);
}

export async function effectEntities(entities: ServerEntity[], map: ServerMap, world: World, lifetime: number) {
	for (const entity of entities) {
		world.addEntity(entity, map);
	}
	await delay(lifetime);
	for (const entity of entities) {
		world.removeEntity(entity, map);
	}
}

export function getMapController<T = Controller>(controllers: Controller[], Controller: new (...args: any[]) => T): T | undefined {
	return controllers.find(c => c instanceof Controller) as T | undefined;
}

export function getOrCreateMapController<T = Controller>(controllers: Controller[], Controller: new (...args: any[]) => T): T {
	let ctrl = getMapController(controllers, Controller);
	if (!ctrl) {
		ctrl = new Controller();
		(ctrl as unknown as Controller).initialize(Date.now());
		controllers.push(ctrl as unknown as Controller);
	}
	return ctrl;
}

export function createAddToMap(world: World, map: ServerMap, mix?: (entity: ServerEntity) => void) {

	function addWorld(entity: Entity): ServerEntity;
	function addWorld(entities: Entity[]): ServerEntity[];
	function addWorld(entity: Entity | Entity[]): (ServerEntity | ServerEntity[]) {
		if (Array.isArray(entity)) {
			return entity.map(e => addWorld(e));
		}
		if (mix) {
			mix(entity);
		}
		if (DEVELOPMENT && !true) {
			logger.warn(`skipped entity (${getEntityTypeName(entity.type)}) outside map (${entity.x} ${entity.y})`);
		}
		return world.addEntity(entity, map);
	}

	function addScreen(entity: Entity): ServerEntity;
	function addScreen(entities: Entity[]): ServerEntity[];
	function addScreen(entity: Entity | Entity[]): (ServerEntity | ServerEntity[]) {
		if (Array.isArray(entity)) {
			return entity.map(e => addScreen(e));
		}
		entity.x /= tileWidth;
		entity.y /= tileHeight;
		return addWorld(entity);
	}
	return { addWorld, addScreen };
}

export function minimapDef(name: string, regionX: number, regionY: number) {
	return (x?: number, y?: number): MinimapDetails => {
		return {
			name,
			regionsX: regionX,
			regionsY: regionY,
			enforcePoint: x !== undefined && y !== undefined ? point(x, y) : undefined,
			points: [
				{ name: 'Sewers', type: MapPoint.Sewers, x: 141.2, y: 81.2 }, //near saloon
				{ name: 'Sewers', type: MapPoint.Sewers, x: 184.2, y: 37.5 }, //near Caps
				{ name: 'Sewers', type: MapPoint.Sewers, x: 301.4, y: 119.5 }, //highway
				{ name: 'Sewers', type: MapPoint.Sewers, x: 278, y: 220.5 }, //cross-section
				{ name: 'Sewers', type: MapPoint.Sewers, x: 136.8, y: 225.7}, //near raider
				{ name: 'Sewers', type: MapPoint.Sewers, x: 71.5, y: 153.5 }, //near docks

				{ name: 'Camp', type: MapPoint.Camp, x: 103, y: 128 }, //under saloon
				{ name: 'Camp', type: MapPoint.Camp, x: 14, y: 238 }, //bottomleft
				{ name: 'Camp', type: MapPoint.Camp, x: 136, y: 280 }, //sole raider
				{ name: 'Camp', type: MapPoint.Camp, x: 152.76, y: 11.2 }, //mountain town
				{ name: 'Camp', type: MapPoint.Camp, x: 130.5, y: 82 }, //moved to saloon
				{ name: 'Camp', type: MapPoint.Camp, x: 340.5, y: 254.8 }, //bottom right raider camp, big
				{ name: 'Camp', type: MapPoint.Camp, x: 306.6, y: 281.8 }, //near bottom right raider camp, small
				{ name: 'Camp', type: MapPoint.Camp, x: 307, y: 202 }, //near cross-section
				{ name: 'Coltscouts Camp', type: MapPoint.Camp, x: 182, y: 109 }, //center, coltscouts

				{ name: 'Saloon\nWhiskey Shot [Trader]', type: MapPoint.Saloon, x: 104, y: 81 },
				{ name: 'Party House', type: MapPoint.PartyHouse, x: 237, y: 25 },
				{ name: 'Police Patrol Station', type: MapPoint.Jail, x: 306.2, y: 35 },
				{ name: 'Nitro Express [Trader]', type: MapPoint.Nitro, x: 106, y: 24 },
				{ name: 'Copper Caps [Trader]', type: MapPoint.Caps, x: 171.9, y: 16 },
				{ name: 'Party Island', type: MapPoint.PartyIsland, x: 81, y: 97 },
				{ name: 'Bridge', type: MapPoint.Bridge, x: 35.6, y: 271 },
				{ name: 'Park', type: MapPoint.Park, x: 260, y: 108 },
				{ name: 'Spawn', type: MapPoint.Spawn, x: 159, y: 51 },
				{ name: 'Docks', type: MapPoint.Docks, x: 38.1, y: 185 },
				{ name: 'Military Base', type: MapPoint.MilitaryBase, x: 42, y: 15 },
				{ name: 'Graveyard', type: MapPoint.GraveyardSaloon, x: 138, y: 137.9 },
				{ name: 'Raiders', type: MapPoint.Raiders, x: 130, y: 202 },
				{ name: 'Ghouls', type: MapPoint.Ghouls, x: 12, y: 131.9 },
				{ name: 'Farm', type: MapPoint.Farm, x: 347, y: 76.2 },
				{ name: 'Electro Station', type: MapPoint.ElectroStation, x: 191, y: 206.8 },
				{ name: 'Graveyard', type: MapPoint.GraveyardPark, x: 260, y: 174.2 },
				{ name: 'Interior', type: MapPoint.HouseInterior, x: 90.9, y: 108 }, //under saloon camp
				{ name: 'Interior', type: MapPoint.HouseInterior, x: 345, y: 172 }, //farms house
				{ name: 'Stable 49\nPing-Pong [Trader]\nMuffin Time [Trader]\nMehanika [Trader]', type: MapPoint.Stable, x: 14.6, y: 57.7 },
				{ name: 'Train Station', type: MapPoint.TrainStation, x: 264.5, y: 254 }, //under saloon
				{ name: 'Motel Room', type: MapPoint.Motel, x: 245, y: 27 }, //bottom floor room 2
				{ name: 'Motel Room', type: MapPoint.Motel, x: 248, y: 27 }, //bottom floor room 3
				{ name: 'Motel Room', type: MapPoint.Motel, x: 254, y: 25 }, //top floor room 1
				{ name: 'Boss Event', type: MapPoint.Special, x: 245, y: 39 },
			]
		};
	};
}

export async function suggestRandomPlacement(map: ServerMap, density: [number, number], onPlace: (x: number, y: number) => void) {
	const tileWidthWorld = toWorldX(tileWidth);
	const tileHeightWorld = toWorldY(tileHeight);
	let j = 0;
	for (let i = 0; i < map.__regions.length; i++) {
		const { bounds } = map.__regions[i];
		const rx = bounds.x;
		const ry = bounds.y;
		const rxw = bounds.x + bounds.w;// * tileWidth;
		const ryh = bounds.y + bounds.h;// * tileHeight;

		for (let x = 0; x < REGION_SIZE; x++) {
			for (let y = 0; y < REGION_SIZE; y++) {
				const xx = rx + (x * tileWidthWorld);
				const yy = ry + (y * tileHeightWorld);
				const xxh = rxw + (x * tileWidthWorld);
				const yyw = ryh + (y * tileHeightWorld);
				const d = random(density[0], density[1]);
				for (let z = 0; z < d; z++) {
					if (j++ % 50 === 0) {
						// Using this to kill lag spike at start up to prevent db connection failing
						await delay(0);
					}

					onPlace(random(xx, xxh, true), random(yy, yyw, true));
				}

			}
		}
	}
}


export interface SummonIngredient {
	active: boolean;
	x: number;
	y: number;
	ref?: ServerEntity
}

export function createSummonArea(
	on: CreateEntityMethod[], off: CreateEntityMethod[],
	map: ServerMap, add: (entity: Entity) => ServerEntity,
	summonPoints: Point[], heldRequirement: number[], onSpawn: (client: IClient) => Promise<void>) {
	const ingredients: SummonIngredient[] = summonPoints.map(({ x, y }) => ({
		active: false, x, y,
	}));

	let summoned = false;

	const create = () => {
		for (const ingredient of ingredients) {
			if (ingredient.ref) {
				map.world.removeEntity(ingredient.ref, map);
			}
			ingredient.ref = add(sample(on)!(ingredient.x, ingredient.y));
			ingredient.ref.interact = createInteractTurnOn(ingredient);
		}
	};

	const createInteractTurnOn = (ingredient: SummonIngredient) => (self: ServerEntity, client: IClient) => {
		if (summoned) return;
		if (!ingredient.active && isHoldingArr(client, heldRequirement)) {
			ingredient.active = true;
			unholdItem(client.pony);
			map.world.removeEntity(self, map);
			ingredient.ref = add(sample(off)!(ingredient.x, ingredient.y));
		}
		if (ingredients.filter(e => e.active).length === summonPoints.length) {
			summoned = true;
			ingredients.forEach(e => e.active = false);
			create();
			onSpawn(client).then(() => {
				summoned = false;
			});
		}
	};
	create();
	return () => {
		for (const ingredient of ingredients) {
			if (ingredient.ref) {
				map.world.removeEntity(ingredient.ref, map);
			}
		}
	};
}


export const mainMinimapMap = minimapDef('main', 44, 36);
