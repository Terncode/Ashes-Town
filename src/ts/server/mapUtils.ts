import { ServerEntity, ServerMap, IClient, NPC } from './serverInterfaces';
import { World } from './world';
import { Rect, SignEntityOptions, MessageType, CreateEntityMethod, PonyOptions, Point, EntityState, EntityFlags } from '../common/interfaces';
import { roundPosition } from '../common/positionUtils';
import { getRegionGlobal } from '../common/worldMap';
import { addEntityToRegion, getRegionTiles, removeEntityFromRegion } from './serverRegion';
import * as entities from '../common/entities';
import { updateTileIndices } from '../client/tileUtils';
import { generateRegionCollider, generateRegionWalkableMap } from '../common/region';
import { PONY_TYPE, tileWidth, tileHeight } from '../common/constants';
import { sayTo, saySystem, sayToAll } from './chat';
import { setEntityName, updateEntityVelocity, setEntityAnimation, updateEntityState } from './entityUtils';
import { updateAccountState } from './accountUtils';
import { toInt, includes } from '../common/utils';
import { holdItem } from './playerUtils';
import { random, sample, clamp } from 'lodash';
import { findEntities } from './serverMap';
import { randomPosition } from './controllers/collectableController';
import { BunnyAnimation, bloatSpriteAnimation, RadroachAnimation, DogBrightAnimation, StableKittyAnimation, StableKittyXmasAnimation } from '../common/entities';
import { vec2 } from 'gl-matrix';
import { encryptInfo } from './characterUtils';
import { convertToClientTrade, getStateCounter, TRADE_ITEMS } from './trade';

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

const eggBasketTypes = entities.eggBaskets.map(b => b.type);

export function pickCandy(client: IClient) {
	let count = 0;
	updateAccountState(client.account, state => state.mintals = count = toInt(state.mintals) + 1);
	saySystem(client, `${count} 🍬`);
}

export function pickGift(client: IClient) {
	let count = 0;
	updateAccountState(client.account, state => state.gifts = count = toInt(state.gifts) + 1);
	saySystem(client, `${count} 🎁`);
	holdItem(client.pony, entities.gift2.type);
}

export function pickConfetti(client: IClient) {
	let count = 0;
	updateAccountState(client.account, state => state.confetti = count = toInt(state.confetti) + 1);
	saySystem(client, `${count} 🎉`);
	holdItem(client.pony, entities.confettiGun.type);
}

export function pickCap(client: IClient) {
	let count = 0;
	updateAccountState(client.account, state => state.caps = count = toInt(state.caps) + 1);
	saySystem(client, `${count} 🍀`);
	holdItem(client.pony, entities.capPick.type);
}

export function pickEgg(client: IClient) {
	let count = 0;
	updateAccountState(client.account, state => state.eggs = count = toInt(state.eggs) + 1);
	saySystem(client, `${count} 🥚`);

	if (Math.random() < 0.05) {
		const options = client.pony.options as PonyOptions;
		const basketIndex = eggBasketTypes.indexOf(options.hold || 0);

		if (basketIndex >= 0 && basketIndex < (eggBasketTypes.length - 1)) {
			holdItem(client.pony, eggBasketTypes[basketIndex + 1]);
		}
	}
}

export function pickEntity(client: IClient, entity: ServerEntity) {
	holdItem(client.pony, entity.type);
}

export function checkLantern(client: IClient) {
	const options = client.pony.options as PonyOptions;
	const canPick = options.hold === entities.jackoLanternOn.type || options.hold === entities.jackoLanternOff.type;

	if (!canPick) {
		saySystem(client, 'Get a lantern to collect Mint-Als');
	}

	return canPick;
}

export function checkBasket(client: IClient) {
	const options = client.pony.options as PonyOptions;
	const canPick = includes(eggBasketTypes, options.hold);

	if (!canPick) {
		saySystem(client, 'Get a basket to collect eggs');
	}

	return canPick;
}

export function checkNotCollecting(client: IClient) {
	const options = client.pony.options as PonyOptions;
	const canPick = includes(eggBasketTypes, options.hold) ||
		options.hold === entities.jackoLanternOn.type ||
		options.hold === entities.jackoLanternOff.type;
	return !canPick;
}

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

export function createBunny(waypoints: Point[]) {
	if (!waypoints.length) {
		console.error('bunny empty waypoints');
		return [entities.bunny(0, 0) as ServerEntity];
	}

	const createBunnyAt = function(waypoint: number) {
		const { x, y } = waypoints[waypoint];

		const entity = entities.bunny(x, y) as ServerEntity;
		entity.wayPoints = waypoints;
		const bunnySpeed = 2;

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

				if (rand < 0.1) {
					setEntityAnimation(entity, BunnyAnimation.Clean);
					sleepUntil = now + 2;
				} else if (rand < 0.2) {
					setEntityAnimation(entity, BunnyAnimation.Look);
					sleepUntil = now + 2;
				} else if (rand < 0.3) {
					setEntityAnimation(entity, BunnyAnimation.Blink);
					sleepUntil = now + 2;
				} else if (rand < 0.6) {
					setEntityAnimation(entity, BunnyAnimation.Sit);
					sleepUntil = now + 2;
				} else {
					waypoint = (waypoint + 1) % waypoints.length;
					setEntityAnimation(entity, BunnyAnimation.Sit);
					sleepUntil = now + random(0.2, 2, true);
				}
			} else {
				const vx = reachedX ? 0 : (x < entity.x ? -bunnySpeed : bunnySpeed);
				const vy = reachedY ? 0 : (y < entity.y ? -bunnySpeed : bunnySpeed);

				if (entity.vx !== vx || entity.vy !== vy) {
					updateEntityVelocity(entity, vx, vy, now);
					setEntityAnimation(entity, BunnyAnimation.Walk, vx === 0 ? undefined : vx > 0);
				}
			}
		};

		return entity;
	};

	if (false && DEVELOPMENT && waypoints.length) {
		const step = 0.15;
		const routePoles: ServerEntity[] = [];
		const vecTo = function(from: Point, to: Point): vec2 {
			return vec2.fromValues(to.x - from.x, to.y - from.y);
		};
		const connectPoints = function(fromIndex: number, toIndex: number) {
			const from = waypoints[fromIndex];
			const to = waypoints[toIndex];
			const name = `(${from.x} ; ${from.y}) ${fromIndex} -> ${toIndex} (${to.x} : ${to.y})`;
			routePoles.push(setEntityName(entities.routePole(from.x, from.y), name));
			const vec = vecTo(from, to);
			const normalized = vec2.create();
			vec2.normalize(normalized, vec);
			vec2.scale(normalized, normalized, step);
			while (vec2.length(vec) > step * 1.5) {
				vec2.subtract(vec, vec, normalized);
				const interim = vec2.fromValues(from.x, from.y);
				vec2.add(interim, interim, vec);
				routePoles.push(setEntityName(entities.routePole(interim[0], interim[1]), name));
			}
		};
		const bunnies: ServerEntity[] = [];
		for (let i = 0; i < waypoints.length - 1; ++i) {
			connectPoints(i, i + 1);
			bunnies.push(createBunnyAt(i));
		}
		connectPoints(waypoints.length - 1, 0);
		return [...bunnies, ...routePoles];
	} else {
		return [createBunnyAt(0)];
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

	if (false && DEVELOPMENT && waypoints.length) {
		const step = 0.15;
		const routePoles: ServerEntity[] = [];
		const vecTo = function(from: Point, to: Point): vec2 {
			return vec2.fromValues(to.x - from.x, to.y - from.y);
		};
		const connectPoints = function(fromIndex: number, toIndex: number) {
			const from = waypoints[fromIndex];
			const to = waypoints[toIndex];
			const name = `(${from.x} ; ${from.y}) ${fromIndex} -> ${toIndex} (${to.x} : ${to.y})`;
			routePoles.push(setEntityName(entities.routePole(from.x, from.y), name));
			const vec = vecTo(from, to);
			const normalized = vec2.create();
			vec2.normalize(normalized, vec);
			vec2.scale(normalized, normalized, step);
			while (vec2.length(vec) > step * 1.5) {
				vec2.subtract(vec, vec, normalized);
				const interim = vec2.fromValues(from.x, from.y);
				vec2.add(interim, interim, vec);
				routePoles.push(setEntityName(entities.routePole(interim[0], interim[1]), name));
			}
		};
		const bunnies: ServerEntity[] = [];
		for (let i = 0; i < waypoints.length - 1; ++i) {
			connectPoints(i, i + 1);
			bunnies.push(createBloatSpriteAt(i));
		}
		connectPoints(waypoints.length - 1, 0);
		return [...bunnies, ...routePoles];
	} else {
		return [createBloatSpriteAt(0)];
	}
}

export function createRadroach(waypoints: Point[]) {
	if (!waypoints.length) {
		console.error('bunny empty waypoints');
		return [entities.bunny(0, 0) as ServerEntity];
	}

	const createRadroachAt = function(waypoint: number) {
		const { x, y } = waypoints[waypoint];
		const entity = entities.radroach(x, y) as ServerEntity;
		entity.wayPoints = waypoints;
		const roachSpeed = 2;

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

	if (false && DEVELOPMENT && waypoints.length) {
		const step = 0.15;
		const routePoles: ServerEntity[] = [];
		const vecTo = function(from: Point, to: Point): vec2 {
			return vec2.fromValues(to.x - from.x, to.y - from.y);
		};
		const connectPoints = function(fromIndex: number, toIndex: number) {
			const from = waypoints[fromIndex];
			const to = waypoints[toIndex];
			const name = `(${from.x} ; ${from.y}) ${fromIndex} -> ${toIndex} (${to.x} : ${to.y})`;
			routePoles.push(setEntityName(entities.routePole(from.x, from.y), name));
			const vec = vecTo(from, to);
			const normalized = vec2.create();
			vec2.normalize(normalized, vec);
			vec2.scale(normalized, normalized, step);
			while (vec2.length(vec) > step * 1.5) {
				vec2.subtract(vec, vec, normalized);
				const interim = vec2.fromValues(from.x, from.y);
				vec2.add(interim, interim, vec);
				routePoles.push(setEntityName(entities.routePole(interim[0], interim[1]), name));
			}
		};
		const bunnies: ServerEntity[] = [];
		for (let i = 0; i < waypoints.length - 1; ++i) {
			connectPoints(i, i + 1);
			bunnies.push(createRadroachAt(i));
		}
		connectPoints(waypoints.length - 1, 0);
		return [...bunnies, ...routePoles];
	} else {
		return [createRadroachAt(0)];
	}
}


//stableKitty
export function createstableKitty(waypoints: Point[]) {
	if (!waypoints.length) {
		console.error('bunny empty waypoints');
		return [entities.bunny(0, 0) as ServerEntity];
	}

	const createstableKittyAt = function(waypoint: number) {
		const { x, y } = waypoints[waypoint];
		const entity = entities.stableKitty(x, y) as ServerEntity;
		entity.wayPoints = waypoints;
		const stableKittySpeedWalk = 1;
//		const stableKittySpeedRun = 2;

//decerase chances for kitty to start walking and increase for it to start idle animation
//add kitty running (which would be somewhat rare and only if its already walking (not sitting))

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

	if (false && DEVELOPMENT && waypoints.length) {
		const step = 0.15;
		const routePoles: ServerEntity[] = [];
		const vecTo = function(from: Point, to: Point): vec2 {
			return vec2.fromValues(to.x - from.x, to.y - from.y);
		};
		const connectPoints = function(fromIndex: number, toIndex: number) {
			const from = waypoints[fromIndex];
			const to = waypoints[toIndex];
			const name = `(${from.x} ; ${from.y}) ${fromIndex} -> ${toIndex} (${to.x} : ${to.y})`;
			routePoles.push(setEntityName(entities.routePole(from.x, from.y), name));
			const vec = vecTo(from, to);
			const normalized = vec2.create();
			vec2.normalize(normalized, vec);
			vec2.scale(normalized, normalized, step);
			while (vec2.length(vec) > step * 1.5) {
				vec2.subtract(vec, vec, normalized);
				const interim = vec2.fromValues(from.x, from.y);
				vec2.add(interim, interim, vec);
				routePoles.push(setEntityName(entities.routePole(interim[0], interim[1]), name));
			}
		};
		const bunnies: ServerEntity[] = [];
		for (let i = 0; i < waypoints.length - 1; ++i) {
			connectPoints(i, i + 1);
			bunnies.push(createstableKittyAt(i));
		}
		connectPoints(waypoints.length - 1, 0);
		return [...bunnies, ...routePoles];
	} else {
		return [createstableKittyAt(0)];
	}
}

//stableKittyxmas
export function createstableKittyXmas(waypoints: Point[]) {
	if (!waypoints.length) {
		console.error('kittyxmas empty waypoints');
		return [entities.bunny(0, 0) as ServerEntity];
	}

	const createstableKittyAt = function(waypoint: number) {
		const { x, y } = waypoints[waypoint];
		const entity = entities.stableKittyXmas(x, y) as ServerEntity;
		entity.wayPoints = waypoints;
		const stableKittySpeedWalk = 1;
//		const stableKittySpeedRun = 2;

//decerase chances for kitty to start walking and increase for it to start idle animation
//add kitty running (which would be somewhat rare and only if its already walking (not sitting))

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

	if (false && DEVELOPMENT && waypoints.length) {
		const step = 0.15;
		const routePoles: ServerEntity[] = [];
		const vecTo = function(from: Point, to: Point): vec2 {
			return vec2.fromValues(to.x - from.x, to.y - from.y);
		};
		const connectPoints = function(fromIndex: number, toIndex: number) {
			const from = waypoints[fromIndex];
			const to = waypoints[toIndex];
			const name = `(${from.x} ; ${from.y}) ${fromIndex} -> ${toIndex} (${to.x} : ${to.y})`;
			routePoles.push(setEntityName(entities.routePole(from.x, from.y), name));
			const vec = vecTo(from, to);
			const normalized = vec2.create();
			vec2.normalize(normalized, vec);
			vec2.scale(normalized, normalized, step);
			while (vec2.length(vec) > step * 1.5) {
				vec2.subtract(vec, vec, normalized);
				const interim = vec2.fromValues(from.x, from.y);
				vec2.add(interim, interim, vec);
				routePoles.push(setEntityName(entities.routePole(interim[0], interim[1]), name));
			}
		};
		const bunnies: ServerEntity[] = [];
		for (let i = 0; i < waypoints.length - 1; ++i) {
			connectPoints(i, i + 1);
			bunnies.push(createstableKittyAt(i));
		}
		connectPoints(waypoints.length - 1, 0);
		return [...bunnies, ...routePoles];
	} else {
		return [createstableKittyAt(0)];
	}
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

	if (false && DEVELOPMENT && waypoints.length) {
		const step = 0.15;
		const routePoles: ServerEntity[] = [];
		const vecTo = function(from: Point, to: Point): vec2 {
			return vec2.fromValues(to.x - from.x, to.y - from.y);
		};
		const connectPoints = function(fromIndex: number, toIndex: number) {
			const from = waypoints[fromIndex];
			const to = waypoints[toIndex];
			const name = `(${from.x} ; ${from.y}) ${fromIndex} -> ${toIndex} (${to.x} : ${to.y})`;
			routePoles.push(setEntityName(entities.routePole(from.x, from.y), name));
			const vec = vecTo(from, to);
			const normalized = vec2.create();
			vec2.normalize(normalized, vec);
			vec2.scale(normalized, normalized, step);
			while (vec2.length(vec) > step * 1.5) {
				vec2.subtract(vec, vec, normalized);
				const interim = vec2.fromValues(from.x, from.y);
				vec2.add(interim, interim, vec);
				routePoles.push(setEntityName(entities.routePole(interim[0], interim[1]), name));
			}
		};
		const bunnies: ServerEntity[] = [];
		for (let i = 0; i < waypoints.length - 1; ++i) {
			connectPoints(i, i + 1);
			bunnies.push(createDogBrightAt(i));
		}
		connectPoints(waypoints.length - 1, 0);
		return [...bunnies, ...routePoles];
	} else {
		return [createDogBrightAt(0)];
	}
}


export function createNpc(waypoints: Point[]) {
	const { x, y } = waypoints[0];
	const entity = entities.pony(x, y) as NPC;
	entity.wayPoints = waypoints;
	entity.flags |= EntityFlags.NPC;
	const npcSpeed = 2;
	entity.encryptedInfoSafe = encryptInfo('IBGmYUwxUFkAxv+ETTyHRUulcnaXW2BuYzVbPi48KyMiJCQrLS5kV0lzcF+PSUJQRTpyOjR/hLIIOwgEAAAAAAbsAE/+AAcAKZPXKQpuwQp+SUpuEEpNBABMEAyEAEZQCJVzgkWzIoAbSgkY7gFRWjwHFfiCGnwh+QBf3j/g');
	entity.options = { npc: true };
	// setEntityName(entity, 'Npc name');

	entity.interact = (_, client) => {
		client.openTradeInterface(
			{ tradeItems:
				[
					convertToClientTrade(TRADE_ITEMS.beer1, getStateCounter(client.account, 'beer1')),
					convertToClientTrade(TRADE_ITEMS.beer2, getStateCounter(client.account, 'beer2')),
					convertToClientTrade(TRADE_ITEMS.whiskey, getStateCounter(client.account, 'whiskey')),
					convertToClientTrade(TRADE_ITEMS.vodka, getStateCounter(client.account, 'vodka')),
					convertToClientTrade(TRADE_ITEMS.evergrain, getStateCounter(client.account, 'evergrain'))
				],
				caps: getStateCounter(client.account, 'caps'),
				message: 'What drink would ya like to buy?',
		});
	};

	let waypoint = 0;
	let sleepUntil = 0;
	let delay = 5;

	entity.serverUpdate = (_delta, now) => {
		delay -= _delta;

		if (sleepUntil > now)
		return;

		let { x, y } = waypoints[waypoint];


		const reachedX = Math.abs(entity.x - x) < 0.2;
		const reachedY = Math.abs(entity.y - y) < 0.2;

		if (delay < 0) {
			const rand = Math.random();


			if (rand < 0.5) {
				sayToAll(entity, 'Hey you! Come over here!', 'coin', MessageType.System, {});
				delay = 12;
			} else {
				sayToAll(entity, 'What ya lookin to buy?', 'money', MessageType.System, {});
				delay = 12;
			}

		}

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

	if (DEVELOPMENT) {
		return [entity, ...waypoints.map(({ x, y }) => entities.routePole(x, y))];
	} else {
		return [entity];
	}
}
