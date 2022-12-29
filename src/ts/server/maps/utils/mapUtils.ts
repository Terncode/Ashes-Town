import { ServerEntity, ServerMap, IClient, CreateEntityDescription, EntityUpdateBase } from '../../serverInterfaces';
import { World } from '../../world';
import { Rect, SignEntityOptions, MessageType, CreateEntityMethod, PonyOptions, Point, ServerFlags, Entity, MapFlags, CreateMirrorEntity, UpdateFlags, TileType } from '../../../common/interfaces';
import { roundPosition } from '../../../common/positionUtils';
import { getRegionGlobal, getTile, isEntityInBounds } from '../../../common/worldMap';
import { /*getEntityType, */ AnimatedSkeletonAnimation, landmineAnimation, stableDoorAlarmAnimation, stableDoorAnimation } from '../../../common/entities';
import { addEntityToRegion, getRegionTiles, removeEntityFromRegion } from '../../serverRegion';
import * as entities from '../../../common/entities';
import { updateTileIndices } from '../../../client/tileUtils';
import { generateRegionCollider, generateRegionWalkableMap } from '../../../common/region';
import { PONY_TYPE, tileWidth, tileHeight, REGION_SIZE, MAX_HEALTH, MINUTE, SECOND } from '../../../common/constants';
import { sayTo, saySystem } from '../../chat';
import { setEntityName, updateEntityVelocity, setEntityAnimation, stopMoving, pushUpdateEntityToClient } from '../../entityUtils';
import { includes, hasFlag, distanceXY, pushUniq, removeItem, delay, point, shuffle } from '../../../common/utils';
import { holdItem, killPlayer, teleportTo } from '../../playerUtils';
import { random, sample, clamp, noop } from 'lodash';
import { findEntities, setTile } from '../../serverMap';
import { randomPosition } from '../../controllers/collectableController';
import { bloatSpriteAnimation, RadroachAnimation, DogBrightAnimation, StableKittyAnimation, StableKittyXmasAnimation } from '../../../common/entities';
import { UpdateController } from '../../controllers';
import { createTrade, openClientTrade } from '../../trade';
import * as inv from '../../../common/inventory';
import { DefinedLocalization } from '../../../common/localization';
import { TradeDescription } from '../../tradeItems';
import { lDeathDoor, lDeathLandMine } from '../../localization/langMisc';
import { isFacingRight, isInTheAir } from '../../../common/entityUtils';
import { isEntityColliding } from '../../../common/collision';
import { createNpcHealthHandler } from '../../npc/npcUtils/npcUtils';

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
	const addSpawn = ({ x, y, w, h }: Rect) => {
		world.addEntity(entities.spawnPole(x, y), map);

		if (w && h) {
			world.addEntity(entities.spawnPole(x + w, y), map);
			world.addEntity(entities.spawnPole(x, y + h), map);
			world.addEntity(entities.spawnPole(x + w, y + h), map);
		}
	};

	addSpawn(map.spawnArea);

	for (const spawn of Array.from(map.spawns.values())) {
		addSpawn(spawn);
	}
}

export function generateTileIndicesAndCollidersAndWaterMap(map: ServerMap) {
	for (const region of map.regions) {
		getRegionTiles(region); // initialize encodedTiles

		if (region.tilesDirty) {
			updateTileIndices(region, map);
		}
	}

	for (const region of map.regions) {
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

export interface SignConfig {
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
}

function findEntityByType(map: ServerMap, type: number) {
	for (const region of map.regions) {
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
		}
	}
	holdItem(client.pony, entity);
	return true;
}

export function pickCandy(client: IClient) {
	return pickUpEntity(client, entities.candy1.type);
}

export function pickGift(client: IClient) {
	return pickUpEntity(client, entities.gift2.type);
}

export function pickConfetti(client: IClient) {
	return pickUpEntity(client, entities.confettiGun.type);
}

export function pickCap(client: IClient) {
	const count = client.money.get();
	const newCount = count + 1;
	saySystem(client, `${newCount} 🍀`);
	client.money.set(newCount);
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
	client.reporter.systemLog(`Cap purse spawn ${add} pickup ${count} -> ${newCount}`);
	return true;
}
export function pickCapMedkit(client: IClient) {
	const count = client.money.get();
	const add = random(5, 12, false);
	const newCount = count + add;
	saySystem(client, `${newCount} 🍀`);
	client.money.set(newCount);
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

export function checkLantern(client: IClient) {
	const options = client.pony.options as PonyOptions;
	const canPick = options.hold === entities.jackoLanternOn.type || options.hold === entities.jackoLanternOff.type;

	if (!canPick) {
		saySystem(client, 'Get a lantern to collect Mint-Als');
	}

	return canPick;
}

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

	if (patch && patch.bounds) {
		const bounds = patch.bounds;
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
		console.error('bunny empty waypoints');
		return [entities.bunny(0, 0) as ServerEntity];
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
					setEntityAnimation(entity, bloatSpriteAnimation.Flying);
					sleepUntil = now + random(0.2, 2, true);
				}
			} else {
				const vx = reachedX ? 0 : (x < entity.x ? -spriteSpeed : spriteSpeed);
				const vy = reachedY ? 0 : (y < entity.y ? -spriteSpeed : spriteSpeed);

				if (entity.vx !== vx || entity.vy !== vy) {
					updateEntityVelocity(entity, vx, vy, now);
					setEntityAnimation(entity, bloatSpriteAnimation.Flying, vx === 0 ? undefined : vx > 0);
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


export function convertToKillable(entity: ServerEntity, serverMap: ServerMap, world: World, maxHealth = MAX_HEALTH, deadEntity?: CreateMirrorEntity, respawnTime = MINUTE * 7) {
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
		stopMoving(entity, Date.now());
		timeout = setTimeout(() => {
			entity.serverUpdate = ref;
		}, SECOND * 5);
	}, (client) => {
		world.removeEntity(entity, serverMap);
		if (deadEntity) {
			const right = isFacingRight(client?.pony || entity);
			const ohNo = right ? deadEntity(entity.x, entity.y) : deadEntity.mirrored(entity.x, entity.y);
			world.addEntity(ohNo, serverMap);
			setTimeout(() => {
				world.removeEntity(ohNo, serverMap);
			}, SECOND);
		}
		entity.serverUpdate = noop;
		stopMoving(entity, Date.now());
		removeItem(serverMap.killable, entity);
		timeout = setTimeout(() => {
			if (entity.reset) {
				entity.reset();
			}
			killable.healthHandler.set(maxHealth);
			entity.serverUpdate = ref;
			world.addEntity(entity, serverMap);
			pushUniq(serverMap.killable, entity);
		}, respawnTime);
	}, maxHealth);
	serverMap.killable.push(killable);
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

export function cycleEntity(description: {
	entity: CreateEntityDescription,
	otherEntity: CreateEntityDescription,
	}, world: World, map: ServerMap, check: (delta: number, time: number) => boolean) {


	if (description.entity.entity.type === description.otherEntity.entity.type) {
		if (DEVELOPMENT) {
			console.error('Cannot cycle between entity of the same type');
		}
		world.addEntity(description.entity.entity(description.entity.x, description.entity.y), map);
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
	let wallEntity = entities.stableWallDoor;

	switch(type) {
		case 'medical':
			wallEntity = entities.stableWallDoorMedical;
			break;
		case 'security':
			wallEntity = entities.stableWallDoorSecurity;
			break;
	}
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
				for (const client of cRef.region.clients) {
					if (isEntityInBounds(cRef, client.pony, 0)) {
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

	wall.interact = wall.boop = () => {
		if (closed && !doorTimer) {
			openDoor();
		}
	};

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

const lVendingMachine = DefinedLocalization.define({
	default: 'Vending machine',
	ru: 'Торговый автомат',
});

export function createVendingMachine(x: number, y: number, type: 'left' | 'right' |  '', world: World, map: ServerMap, items?: CreateEntityMethod[], tradeDescription?: TradeDescription[]) {
	const add = (entity: Entity) => world.addEntity(entity, map);
	let vendingEntity = entities.vending1;

	switch(type) {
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

	let xOffsets = [0.21875, 0.46875, 0.71875];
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
		if(light)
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
		// addExplosionArea().trigger = (_, client) => {
		// 	killPlayer(client, LeaveReason.LandMine, true);
		// };
		if(hasFlag(map.flags, MapFlags.EnableMelee)) {
			const max = 5;
			if (ash.region && ash.region.clients) {
				const clients = ash.region.clients.filter(c => distanceXY(c.pony.x, c.pony.y, x,y) < max);
				for (const client of clients) {
					const dist = distanceXY(client.pony.x, client.pony.y, x,y);
					const h = client.health.current;
					const a = 1 - (dist / max);
					const sub = (a * MAX_HEALTH) * 1.25;
					const newHealth = Math.round(h - sub);
					if (newHealth <= 0) {
						killPlayer(client, lDeathLandMine);
					} else {
						client.health.set(Math.round(h - sub));
					}
				}
			}
			if (map.killable) {
				const killableInRange = map.killable.filter(e => distanceXY(e.x, e.y, x,y) < (e.hitboxRadius ?? max));
				for (const killable of killableInRange) {
					if (killable.landmineImmunity) continue;
					const dist = distanceXY(killable.x, killable.y, x,y);
					const h = killable.healthHandler.current;
					const a = 1 - (dist / max);
					const sub = (a * MAX_HEALTH) * 1.25;
					killable.healthHandler.set(Math.round(h - sub));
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
		if(lightTime) {
			lightTime -=delta;
			if(lightTime < 0) {
				if(light) {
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

export async function effectEntity(entity: ServerEntity, map: ServerMap, world: World, lifetime: number) {
	world.addEntity(entity, map);
	await delay(lifetime);
	world.removeEntity(entity, map);
}

interface CountDownSign {
	entity: ServerEntity;
    reset: () => void;
    pause: () => void;
    resume: () => void;
	changeSign: (entity: CreateEntityMethod) => void;
	setTime: (time: number) => void;
	setText: (text: string) => void;
	textVisibility: (state: boolean) => void;
}

export function formatSeconds(second: number) {
	const SECOND = 1;
	const MINUTE = SECOND * 60;
	const HOUR = MINUTE * 60;
	const DAY = HOUR * 24;

	second = Math.ceil(second);
	if (second > DAY) {
		const d = Math.ceil(second / DAY) - 1;
		return `${d} day${second > 1 ? 's' : ''}`;
	}
	if (second > HOUR) {
		const h = Math.ceil(second / HOUR) - 1;
		return `${h} hours${second > 1 ? 's' : ''}`;
	}
	if (second > MINUTE) {
		const m = Math.ceil(second / MINUTE) - 1;
		return `${m} minute${second > 1 ? 's' : ''}`;
	}
	return `${second} second${second > 1 ? 's' : ''}`;
}

export function createCountDownSign(x: number, y: number, seconds: number, map: ServerMap, world: World, onTrigger: (obj: CountDownSign) => void, update?: (obj: CountDownSign, delta: number, now: number) => void, signEntity = entities.sign) {
	let textVisible = true;
	let sign = world.addEntity(signEntity(x, y), map);
	let currentTime = seconds;
	let paused = false;
	if (!sign.options) {
		sign.options = {};
	}
	sign.options.nameVisible = textVisible;

	let signMessage = '';
	const setText = (text: string) =>{
		if (text !== signMessage) {
			setEntityName(sign, text);

			if (sign.region) {
				const update: EntityUpdateBase = {
					entity: sign,
					flags: UpdateFlags.Name | UpdateFlags.NameBad
				};
				for (let i = 0; i < sign.region.clients.length; i++) {
					pushUpdateEntityToClient(sign.region.clients[i], update);
				}
			}
			signMessage = text;
		}
	};

	const reset = () => {
		currentTime = seconds;
		paused = false;
	};

	const setTime = (newTime: number) => {
		currentTime = newTime;
		paused = false;
	};

	const textVisibility = (state: boolean) => {
		if (textVisible === state)
			return;
		textVisible = state;
		if (!sign.options) {
			sign.options = {};
		}
		sign.options.nameVisible = textVisible;
		if (sign.region) {
			const update: EntityUpdateBase = {
				entity: sign,
				options: sign.options,
				flags: UpdateFlags.Options
			};
			for (let i = 0; i < sign.region.clients.length; i++) {
				pushUpdateEntityToClient(sign.region.clients[i], update);
			}
		}
	};

	const serverUpdate = (delta: number, now: number) => {
		if (update) {
			update(returnable, delta, now);
		}
		if (paused)
			return;

		currentTime -= delta;
		if (currentTime < 0) {
			paused = true;
			onTrigger(returnable);
		} else {
			setText(formatSeconds(Math.floor(clamp(currentTime, 0, Number.MAX_SAFE_INTEGER))));
		}
	};
	sign.serverUpdate = serverUpdate;

	const changeSign = (entity: CreateEntityMethod) => {
		if(sign.type === entity.type)
			return;
		world.removeEntity(sign, map);
		const updateController = world.controllers.find(e => e instanceof UpdateController) as UpdateController;
		if (updateController) {
			updateController.removeEntity(sign);
		}
		world.removeEntity(sign, map);
		sign = entity(x, y);
		if (!sign.options) {
			sign.options = {};
		}
		sign.options.nameVisible = textVisible;
		sign.serverUpdate = serverUpdate;
		if (updateController) {
			updateController.addEntity(sign);
		}
		world.addEntity(sign, map);
	};

	const returnable: CountDownSign = {
		entity: sign,
		setTime,
		changeSign,
		textVisibility,
		reset,
		pause: () => {
			paused = true;
		},
		resume: () => {
			if (currentTime > 0) {
				paused = false;
			}
		},
		setText,
	};


	const destroy = () => {
		world.removeEntity(sign, map);
		const updateController = world.controllers.find(e => e instanceof UpdateController) as UpdateController;
		if (updateController) {
			updateController.removeEntity(sign);
		}
	};

	return {
		...returnable,
		destroy
	};
}


type TileBreakageSpecification = {
	[K in TileType]?: {
		effect?: CreateEntityMethod;
		replacerTile: TileType
	}
}

interface TileRestore {
	x: number;
	y: number;
	tile: TileType;
}
interface TileAnimator {
	at: number;
	delay: number;
}


export async function animateBreakTilesInRadius(x: number, y: number, degrees: number, def: TileBreakageSpecification, map: ServerMap, world: World, restore: TileRestore[], animator: TileAnimator) {
	const callPos = (degrees: number, radius: number) => {
		const radians = degrees * (Math.PI / 180);
		const x = Math.cos(radians) * radius;
		const y = Math.sin(radians) * radius;
		return point(x, y);
	};
	for (let i = 0; i < degrees; i += 0.5) {
		if (animator.at % i) {
			await delay(animator.delay);
		}
		for (let j = 0; j < 360; j += 5) {
			const result = callPos(j, i);
			const xx = Math.round(x + result.x);
			const yy = Math.round(y + result.y);
			const tile = getTile(map, xx, yy);
			const replacer = def[tile];
			if (replacer) {
				if (replacer.effect) {
					const r = replacer.effect(xx, yy);
					effectEntity(r, map, world, SECOND);
				}
				restore.push({x: xx, y:yy, tile});
				setTile(map, xx, yy, replacer.replacerTile);
			}
		}
	}
}

export function breakTilesInRadius(x: number, y: number, degrees: number, def: TileBreakageSpecification, map: ServerMap, world: World) {
	const restore: TileRestore[] = [];
	animateBreakTilesInRadius(x, y, degrees, def, map, world, restore, {at: 5, delay: 50});
	return (size?: number): boolean => {
		shuffle(restore);
		if (!size) {
			size = restore.length;
		}
		for (let i = 0; i < size; i++) {
			const r = restore.shift();
			if (!r) {
				return true;
			}
			setTile(map, r.x, r.y, r.tile);
		}
		return !restore.length;
	};
}
