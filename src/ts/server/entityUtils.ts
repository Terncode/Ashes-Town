import {
	Entity, Rect, EntityState, UpdateFlags, Action, EntityOrPonyOptions, UpdateType, TileType, canWalk, setAnimationToEntityState, Point,
	IMap, Region
} from '../common/interfaces/interfaces';
import { normalize, containsPoint, boundsIntersect, clamp, pointInXYWH, hasFlag, setFlag } from '../common/utils';
import { ServerEntity, ServerEntityWithClient, ServerMap, EntityUpdateBase, IClient, KillableServerEntity } from './serverInterfaces';
import {
	isCritter, isDecal, entityInRange, SIT_ON_BOUNDS_WIDTH, SIT_ON_BOUNDS_HEIGHT, SIT_ON_BOUNDS_OFFSET
} from '../common/entities/entityUtils';
import { pushUpdateEntityToRegion } from './serverRegion';
import { filterName } from '../common/swears';
import { shouldBeFacingRight } from '../common/movementUtils';
import { writeOneEntity, writeOneUpdate } from '../common/encoders/updateEncoder';
import { PONY_TYPE, REGION_SIZE } from '../common/constants';
import { grapesPurple, grapesGreen } from '../common/entities';
import { getRegionGlobal, getRegion, isEntityCollidingPathFinderNode } from '../common/region';
import { getTile, getTileSpeed } from '../common/tileUtils';
import { encodeString } from '../common/binary/binaryUTF8';
import { BinaryWriter, resizeWriterWithData, writeUint16, writeUint32, writeUint8 } from '../common/binary/binaryWriter';

export function isEntityShadowed(entity: ServerEntity): entity is ServerEntityWithClient {
	return entity.client !== undefined && entity.client.shadowed;
}

export function setEntityName(entity: ServerEntity, name: string) {
	entity.name = name;
	entity.nameBad = name !== filterName(name);
	entity.encodedName = encodeString(name)!;
	return entity;
}

export function getEntityName(entity: ServerEntity, client: IClient) {
	if (entity.name && entity.nameBad && client.accountSettings.filterSwearWords) {
		return filterName(entity.name);
	} else {
		return entity.name;
	}
}

const grapeTypes = [...grapesPurple.map(x => x.type), ...grapesGreen.map(x => x.type)];

export function isHoldingGrapes(e: ServerEntity) {
	const hold = e.options?.hold || 0;
	return hold !== 0 && grapeTypes.indexOf(hold) !== -1;
}

export function canBoopEntity(e: ServerEntity, boopRect: Rect) {
	if (e.type === PONY_TYPE) {
		return isHoldingGrapes(e);
	} else {
		return e.boop !== undefined && containsPoint(0, 0, boopRect, e.x + (e.boopX || 0), e.y + (e.boopY || 0));
	}
}

function distSq(ax: number, ay: number, bx: number, by: number) {
	const dx = ax - bx;
	const dy = ay - by;
	return dx * dx + dy * dy;
}

export function findClosest(x: number, y: number, entities: Entity[]) {
	let closest = entities[0];
	let distance = closest ? distSq(x, y, closest.x, closest.y) : 0;

	for (let i = 1; i < entities.length; i++) {
		const entity = entities[i];
		const dist = distSq(x, y, entity.x, entity.y);

		if (dist < distance) {
			closest = entity;
			distance = dist;
		}
	}

	return closest;
}

export function moveRandomly(
	map: ServerMap, e: ServerEntity, speed: number, randomness: number, timestamp: number
) {
	if (Math.random() < randomness) {
		let vx = 0;
		let vy = 0;

		if (e.x < 0) {
			vx = 1;
		} else if (e.x > map.width) {
			vx = -1;
		} else if (e.y < 0) {
			vy = 1;
		} else if (e.y > map.height) {
			vy = -1;
		} else {
			vx = Math.random() - 0.5;
			vy = Math.random() - 0.5;
		}

		updateEntityVelocity(e, vx * speed, vy * speed, timestamp);
	}
}

export function moveTowards(e: ServerEntity, x: number, y: number, speed: number, timestamp: number) {
	const v = normalize(x - e.x, y - e.y);
	updateEntityVelocity(e, v.x * speed, v.y * speed, timestamp);
}

// update entity functions

export function setEntityAnimation(entity: ServerEntity, animation: number, faceRight?: boolean) {
	let state = entity.state;

	if (faceRight !== undefined) {
		state = setFlag(state, EntityState.FacingRight, faceRight);
	}

	state = setAnimationToEntityState(state, animation);
	updateEntityState(entity, state);
}

export function updateEntityVelocity(entity: ServerEntity, vx: number, vy: number, timestamp: number) {
	if (vx !== entity.vx || vy !== entity.vy) {
		entity.vx = vx;
		entity.vy = vy;
		entity.timestamp = timestamp;
		entity.state = setFlag(entity.state, EntityState.FacingRight, shouldBeFacingRight(entity));
		updateEntity(entity, false);
	}
}


export function stopMoving(serverEntity: ServerEntity, now: number) {
	if (serverEntity.vx !== 0 && serverEntity.vy !== 0) {
		updateEntityVelocity(serverEntity, 0, 0, now);
	}
}

export function getDestFromVelocity(entity: Entity, delta: number, map: IMap<Region | undefined>, calculateSpeed = false) {
	const speed = calculateSpeed ? getTileSpeed(entity, entity.x, entity.y, map) : 1.0;
	entity.x += entity.vx * speed * delta;
	entity.y += entity.vy * speed * delta;
}

export function updateEntity(entity: ServerEntity, switchRegion: boolean) {
	let flags = UpdateFlags.Position | UpdateFlags.State | (switchRegion ? UpdateFlags.SwitchRegion : 0);
	const { x, y, vx, vy, z, type } = entity;
	if (type !== PONY_TYPE && hasFlag(entity.state, EntityState.OverrideZ)) {
		flags |= UpdateFlags.PositionZ;
	}
	pushUpdateEntity({ entity, flags, x, y, z, vx, vy });
}

export function updateEntityState(entity: ServerEntity, state: EntityState) {
	entity.state = state;
	pushUpdateEntity({ entity, flags: UpdateFlags.State });
}

export function updateEntityOptions(entity: ServerEntity, options: Partial<EntityOrPonyOptions>) {
	entity.options = Object.assign(entity.options || {}, options) as any;
	pushUpdateEntity({ entity, flags: UpdateFlags.Options, options });
}


export function updateEntityHealth(entity: ServerEntity, health: number, ) {
	pushUpdateEntity({ entity, flags: UpdateFlags.Health, health });
}

export function updateEntityNameInfo(entity: ServerEntity) {
	pushUpdateEntity({ entity, flags: UpdateFlags.Name | UpdateFlags.Info });
}

export function updateEntityExpression(entity: ServerEntity) {
	pushUpdateEntity({ entity, flags: UpdateFlags.Expression });
}

export function sendAction(entity: ServerEntity, action: Action) {
	pushUpdateEntity({ entity, flags: UpdateFlags.Action, action });
}

export function pushUpdateEntity(update: EntityUpdateBase) {
	const entity = update.entity;

	if (isEntityShadowed(entity)) {
		pushUpdateEntityToClient(entity.client, update);
	} else if (entity.region) {
		pushUpdateEntityToRegion(entity.region, update);
	}
}

export function isOverflowError(e: Error) {
	return e instanceof RangeError || /DataView/.test(e.message);
}

function resizePreserveWriter(error: Error, writer: BinaryWriter, offset: number) {
	if (isOverflowError(error)) {
		resizeWriterWithData(writer);
		writer.offset = offset;
		// DEVELOPMENT && console.log(`resize writer to ${writer.view.byteLength} (${error.message})`);
	} else {
		throw error;
	}
}

export function pushAddEntityToClient(client: IClient, entity: ServerEntity) {
	const writer = client.updateQueue;
	const offset = writer.offset;

	while (true) {
		try {
			writeUint8(writer, UpdateType.AddEntity);
			writeOneEntity(writer, entity, client);
			break;
		} catch (e) {
			resizePreserveWriter(e as Error, writer, offset);
		}
	}
}

export function pushUpdateEntityToClient(client: IClient, update: EntityUpdateBase) {
	const writer = client.updateQueue;
	const { entity, flags, x = 0, y = 0, z = 0, vx = 0, vy = 0, options, action = 0, playerState = 0, health = 0 } = update;
	const offset = writer.offset;

	while (true) {
		try {
			writeUint8(writer, UpdateType.UpdateEntity);
			writeOneUpdate(writer, entity, flags, x, y, z, vx, vy, options, action, playerState, health);
			break;
		} catch (e) {
			resizePreserveWriter(e as Error, writer, offset);
		}
	}
}

export function pushRemoveEntityToClient(client: IClient, entity: ServerEntity) {
	const writer = client.updateQueue;
	const offset = writer.offset;

	while (true) {
		try {
			writeUint8(writer, UpdateType.RemoveEntity);
			writeUint32(writer, entity.id);
			break;
		} catch (e) {
			resizePreserveWriter(e as Error, writer, offset);
		}
	}
}

export function pushUpdateTileToClient(client: IClient, x: number, y: number, type: TileType) {
	const writer = client.updateQueue;
	const offset = writer.offset;

	while (true) {
		try {
			writeUint8(writer, UpdateType.UpdateTile);
			writeUint16(writer, x);
			writeUint16(writer, y);
			writeUint8(writer, type);
			break;
		} catch (e) {
			resizePreserveWriter(e as Error, writer, offset);
		}
	}
}

// other helpers

export function findEntitiesAt(map: ServerMap, x: number, y: number, rect: Rect, killable: false): Generator<ServerEntity, undefined, undefined>
export function findEntitiesAt(map: ServerMap, x: number, y: number, rect: Rect, killable: true): Generator<KillableServerEntity, undefined, undefined>
export function *findEntitiesAt(map: ServerMap, x: number, y: number, rect: Rect, killable: boolean): Generator<ServerEntity, undefined, undefined> {
	const xx = x + rect.x;
	const yy = y + rect.y;

	const xw = x + rect.x + rect.w;
	const yh = y + rect.y + rect.h;

	const rx = (xx / REGION_SIZE | 0) * REGION_SIZE;
	const ry = (yy / REGION_SIZE | 0) * REGION_SIZE;

	// [map.world.addEntity(devPoleBlue(xx, yy), map),
	// 	map.world.addEntity(devPoleBlue(xx, yh), map),
	// 	map.world.addEntity(devPoleBlue(xw, yy), map),
	// 	map.world.addEntity(devPoleBlue(xw, yh), map)].forEach((e, i) => {
	// 	console.log(`I: ${i} X: ${e.x} Y: ${e.y}`);
	// 	setTimeout(() => {
	// 		map.world.removeEntity(e, map);
	// 	}, SECOND * 10);
	// });

	for (let xxx = rx; xxx < xw; xxx += REGION_SIZE) {
		for (let yyy = ry; yyy < yh; yyy += REGION_SIZE) {
			const region = map.__regions[map.regionsX * ((yyy / REGION_SIZE) | 0) + ((xxx / REGION_SIZE) | 0)];
			if (region) {
				const arr = killable ? region.killables : region.entities;
				for (let i = 0; i < arr.length; i++) {
					const entity = arr[i];
					if (pointInXYWH(entity.x, entity.y, xx, yy, xw, ry)) {
						yield entity;
					}
				}
			}
		}
	}
	return undefined;
}

export function findIntersectingEntityByBounds(map: ServerMap, entity: ServerEntity) {
	const { x, y } = getRegionGlobal(map, entity.x, entity.y);
	const minX = Math.max(x - 1, 0);
	const minY = Math.max(y - 1, 0);
	const maxX = Math.min(x + 1, map.regionsX - 1);
	const maxY = Math.min(y + 1, map.regionsY - 1);

	for (let iy = minY; iy <= maxY; iy++) {
		for (let ix = minX; ix <= maxX; ix++) {
			const region = getRegion(map, ix, iy);

			for (const e of region.entities) {
				if (e !== entity && !isDecal(e) && !isCritter(e) && boundsIntersect(entity.x, entity.y, entity.rtBounds.bounds, e.x, e.y, e.rtBounds.bounds)) {
					return e;
				}
			}
		}
	}

	return undefined;
}

export function findPlayerThatCanPickEntity(map: ServerMap, entity: ServerEntity) {
	const { x, y } = getRegionGlobal(map, entity.x, entity.y);
	const minX = Math.max(x - 1, 0);
	const minY = Math.max(y - 1, 0);
	const maxX = Math.min(x + 1, map.regionsX - 1);
	const maxY = Math.min(y + 1, map.regionsY - 1);

	for (let iy = minY; iy <= maxY; iy++) {
		for (let ix = minX; ix <= maxX; ix++) {
			const region = getRegion(map, ix, iy);

			for (const e of region.entities) {
				if (e.client !== undefined && entityInRange(entity, e)) {
					return e;
				}
			}
		}
	}

	return undefined;
}

export function findPlayersThatCanBeSitOn(map: ServerMap, entity: ServerEntity) {
	const { x, y } = getRegionGlobal(map, entity.x, entity.y);
	const minX = Math.max(x - 1, 0);
	const minY = Math.max(y - 1, 0);
	const maxX = Math.min(x + 1, map.regionsX - 1);
	const maxY = Math.min(y + 1, map.regionsY - 1);

	for (let iy = minY; iy <= maxY; iy++) {
		for (let ix = minX; ix <= maxX; ix++) {
			const region = getRegion(map, ix, iy);

			for (const e of region.entities) {
				if (e !== entity && e.client !== undefined && canBeSitOn(e, entity)) {
					return e;
				}
			}
		}
	}

	return undefined;
}

function canBeSitOn(entity: ServerEntity, by: ServerEntity) {
	const right = hasFlag(by.state, EntityState.FacingRight);
	const entityRight = hasFlag(entity.state, EntityState.FacingRight);

	if (right !== entityRight) {
		return false;
	}

	const x = by.x + (right ? -SIT_ON_BOUNDS_OFFSET : (SIT_ON_BOUNDS_OFFSET - SIT_ON_BOUNDS_WIDTH));
	const y = by.y - SIT_ON_BOUNDS_HEIGHT / 2;
	const w = SIT_ON_BOUNDS_WIDTH;
	const h = SIT_ON_BOUNDS_HEIGHT;
	return pointInXYWH(entity.x, entity.y, x, y, w, h);
}

export function canPlaceItem(map: ServerMap, entity: ServerEntity) {
	if (isEntityCollidingPathFinderNode(entity, map)) {
		return false;
	}
	const tile = getTile(map, entity.x, entity.y);
	return canWalk(tile) && tile !== TileType.Water && tile !== TileType.SwampWater && tile !== TileType.SewerWater && tile !== TileType.StableWater &&
		!findIntersectingEntityByBounds(map, entity);
}

export function canBePickedByPlayer(map: ServerMap, entity: ServerEntity) {
	return !!findPlayerThatCanPickEntity(map, entity);
}

export function fixPosition(entity: ServerEntity, map: ServerMap, x: number, y: number, safe: boolean, resetVelocity: boolean) {
	entity.x = clamp(x, 0, map.width);
	entity.y = clamp(y, 0, map.height);
	updateEntity(entity, false);

	if (entity.client) {
		entity.client.fixPosition(entity.x, entity.y, safe, resetVelocity);
		entity.client.fixingPosition = true;
	}
}

export function getWayPoints(map: ServerMap) {
	const wayPoints: Point[][] = [];

	for (const region of map.__regions) {
		for (const entity of region.entities) {
			if (entity.wayPoints) {
				wayPoints.push(entity.wayPoints);
			}
		}
	}
	return wayPoints;
}

export function setWayPoints(map: ServerMap, wayPoints: Point[][]) {
	for (const region of map.__regions) {
		for (const entity of region.entities) {
			if (entity.wayPoints) {
				const newWayPoints = wayPoints.shift();
				if (newWayPoints && newWayPoints.length) {
					entity.wayPoints = newWayPoints;
				}
			}
		}
	}
	return wayPoints;
}

export function isKillable(entity: ServerEntity | undefined): entity is KillableServerEntity {
	return entity ? 'health' in entity : false;
}
