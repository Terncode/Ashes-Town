import { sort } from 'timsort';
import {
	Entity, EntityState, BodyAnimation, Point, EntityFlags, IMap, Pony, Says, EntityPlayerState,
	WorldMap, TileType, PonyInfoBase, SpriteSetBase, BodyAnimationFrame, HeadAnimationFrame,
	PonyObject, Rect, Region, WeaponHitbox
} from '../interfaces/interfaces';
import { hasFlag, distance, pushUniq, setFlag, includes, clamp,
	removeItemFast, point, distanceXY } from '../utils';
import { stand, sit, lie, fly, flyBug, swim, drunk, drunkSit,
	 defaultBodyFrame, defaultHeadAnimation, defaultHeadFrame } from '../ponyAnimations';
import { multiplyRect, pointToWorld, rectToWorld, toScreenX, toScreenY } from '../positionUtils';
import { releasePalette } from '../../graphics/paletteManager';
import { rect } from '../rect';
import { PONY_TYPE, DRUNK_ANIMATION, SAYS_TIME_MIN, SAY_MAX_LENGTH, PATH_FINDER_NODES_STEP,
	PONY_IN_WATER_HEIGHT, MAX_HEALTH } from '../constants';
import { isStaticCollision, isStaticCollisionForFlying } from '../collision';
import { placeableHouseEntitiesMap, placeableFireEntitiesMap, placeableEntitiesIslandMap,
} from '../entities';
import { releasePalettes } from '../ponyInfo';
import { getTile, isInWaterAt } from '../tileUtils';
import { trotting, walking, flying, hovering } from '../ponyStates';
import * as offsets from '../offsets';
import { decipherString, cipherString } from '../stringUtils';
import { holdWeapons, isMeleeWeapon } from '../weapons';
import {  isCollidingPathFinder } from '../region';
import { getAnyBounds, isEntityInBoundsPoint } from '../bounds';
import { fireEntitiesIgnore } from './entityConstants';

export function releasePalettePonyInfo(pony: Pony) {
	if (pony.__palettePonyInfo !== undefined) {
		releasePalettes(pony.__palettePonyInfo!);
		pony.__palettePonyInfo = undefined;
	}
}

export function releasePony(pony: Pony) {
	if (pony.ponyState.holding) {
		releaseEntity(pony.ponyState.holding);
	}
	if (pony.ponyState.holdingGun) {
		releaseEntity(pony.ponyState.holdingGun);
	}
	releasePalettePonyInfo(pony);
}


export function releaseEntity(entity: Entity) {
	if (isPony(entity)) {
		releasePony(entity);
	}

	if (entity.palettes !== undefined) {
		for (const palette of entity.palettes) {
			releasePalette(palette);
		}
	}
}

export function addChatBubble(map: WorldMap, entity: Entity, says: Says) {
	entity.says = says;
	pushUniq(map.__entitiesWithChat, entity);
}

export function updateEntityVelocity(map: WorldMap, entity: Entity, vx: number, vy: number) {
	const wasMoving = isMoving(entity);
	entity.vx = vx;
	entity.vy = vy;
	const isMovingNow = isMoving(entity);
	addOrRemoveFromEntityList(map.__entitiesMoving, entity, wasMoving, isMovingNow);
}

export function compareEntities(a: Entity, b: Entity) {
	return (toScreenY(a.y) - toScreenY(b.y))
		|| (a.order - b.order)
		|| (b.id - a.id)
		|| (toScreenX(a.x) - toScreenX(b.x))
		|| (toScreenY(a.z) - toScreenY(b.z)
		);
}

export function sortEntities(entities: Entity[]) {
	sort(entities, compareEntities);
}

export function closestEntity(point: Point, entities: Entity[]): Entity | undefined {
	return entities.reduce((best, entity) => distance(point, entity) < distance(point, best) ? entity : best, entities[0]);
}

export function closestEntities(point: Point, entities: Entity[]): Entity[] {
	return entities.sort((a,b) => distance(a, point) > distance(b, point) ? 1 : -1);
}

export function getBoopRect(entity: Entity) {
	const right = hasFlag(entity.state, EntityState.FacingRight);
	const sitting = isPonySitting(entity);
	return rect(entity.x + (right ? 0.6 : -0.9) * (sitting ? 0.6 : 1), entity.y - 0.2, 0.3, 0.4);
}


export function getKissRect(entity: Entity) {
	const right = hasFlag(entity.state, EntityState.FacingRight);
	const sitting = isPonySitting(entity);
	return rect(entity.x + (right ? 0.4 : -0.8) * (sitting ? 0.6 : 1), entity.y - 0.225, 0.4, 0.45);
}

export function getSneezeRect(entity: Entity) {
	const right = hasFlag(entity.state, EntityState.FacingRight);
	const sitting = isPonySitting(entity);
	return rect(entity.x + (right ? 0.45 : -0.95) * (sitting ? 0.6 : 1), entity.y - 0.25, 0.6, 0.5);
}

export function isMoving(entity: Entity) {
	return entity.vx !== 0 || entity.vy !== 0;
}

export function isDrawable(entity: Entity) {
	return entity.type === PONY_TYPE || entity.draw !== undefined;
}

export function canFly<T>(entity: Entity, map: IMap<T>) {
	return !isStaticCollisionForFlying(entity, map);
}

export function canLand<T>(entity: Entity, map: IMap<T>) {
	return !isStaticCollision(entity, map, true);
}

export function canStand<T>(entity: Entity, map: IMap<T>) {
	return !isPonyStanding(entity) && isPonyLandedOrCanLand(entity, map);
}

export function canSit<T>(entity: Entity, map: IMap<T>) {
	return !isPonySitting(entity) && isPonyLandedOrCanLand(entity, map) && !isMoving(entity);
}

export function canLie<T>(entity: Entity, map: IMap<T>) {
	return !isPonyLying(entity) && isPonyLandedOrCanLand(entity, map) && !isMoving(entity);
}

export function entityInRange(entity: Entity, player: Entity) {
	return (!entity.interactRange || distance(player, entity) < entity.interactRange);
}

export function getInteractBounds(pony: Pony) {
	const boundsWidth = 1;
	const boundsHeight = 1;
	const boundsOffset = 0.5 + (isPonySitting(pony) ? -0.3 : (isPonyLying(pony) ? -0.2 : 0));

	return rect(
		toScreenX(isFacingRight(pony) ? (pony.x + boundsOffset) : (pony.x - boundsOffset - boundsWidth)),
		toScreenY(pony.y - boundsHeight / 2),
		toScreenX(boundsWidth),
		toScreenY(boundsHeight));
}

export function getHitboxBounds(x: number, y: number, state: EntityState, hold: number | undefined): WeaponHitbox | undefined {
	if (!hold) return undefined;
	const weapon = holdWeapons.get(hold);
	if (weapon && isMeleeWeapon(weapon)) {
		const right = (state & EntityState.FacingRight) !== 0;
		const wpnHitbox = weapon.hitBox;
		const boundsWidth = wpnHitbox.rect.w;
		const boundsHeight = wpnHitbox.rect.h;
		const boundsOffset = 0.5 + (getPonyState(state) === EntityState.PonySitting ? -0.3 : (getPonyState(state) === EntityState.PonyLying ? -0.2 : 0));

		const hitbox = rect(
			toScreenX(right? (x + boundsOffset + wpnHitbox.rect.x) : (x - boundsOffset - boundsWidth - wpnHitbox.rect.x)),
			toScreenY(y - boundsHeight / 2 + wpnHitbox.rect.y),
			toScreenX(boundsWidth),
			toScreenY(boundsHeight));
		const anchor = point(toScreenX(right? (x + wpnHitbox.anchor.x) : (x - wpnHitbox.anchor.x)), toScreenY(y + wpnHitbox.anchor.y));
		return { hitbox, anchor };
	}
	return undefined;
}

export function getHitboxBoundsWorldCords(x: number, y: number, state: EntityState, hold: number | undefined): WeaponHitbox | undefined  {
	const hitbox = getHitboxBounds(x, y, state, hold);
	if (hitbox) {
		hitbox.hitbox = rectToWorld(hitbox.hitbox);
		hitbox.anchor = pointToWorld(hitbox.anchor);
		return hitbox;
	}
	return undefined;
}


export const SIT_ON_BOUNDS_WIDTH = 1.2;
export const SIT_ON_BOUNDS_HEIGHT = 0.5;
export const SIT_ON_BOUNDS_OFFSET = 0.4;

export function getSitOnBounds(pony: Pony) {
	const width = SIT_ON_BOUNDS_WIDTH;
	const height = SIT_ON_BOUNDS_HEIGHT;
	const offset = isFacingRight(pony) ? -SIT_ON_BOUNDS_OFFSET : (SIT_ON_BOUNDS_OFFSET - SIT_ON_BOUNDS_WIDTH);
	return rect(toScreenX(pony.x + offset), toScreenY(pony.y - SIT_ON_BOUNDS_HEIGHT / 2), toScreenX(width), toScreenY(height));
}

// pony state

export function isIdleAnimation(animation: BodyAnimation) {
	return animation === stand || animation === sit || animation === lie || animation === fly ||
		animation === flyBug || animation === swim || animation === drunk || animation === drunkSit;
}

export function isIdle(pony: Pony) {
	return !isMoving(pony) && isIdleAnimation(pony.ponyState.animation);
}

export function canBoop(pony: Pony) {
	return isIdle(pony);
}

export function canBoopOrKiss(entity: Entity) {
	return !isMoving(entity) && (isPonyStanding(entity) || isPonyDrunkStanding(entity) || isPonySitting(entity) || isPonyDrunkSitting(entity) || isPonyLying(entity) || isPonyFlying(entity));
}

// entity player state

export function isHidden(entity: Entity) {
	return (entity.playerState & EntityPlayerState.HiddenThem) !== 0 || (entity.playerState & EntityPlayerState.HiddenYou) !== 0;
}
export function isHiddenByYou(entity: Entity) {
	return (entity.playerState & EntityPlayerState.HiddenYou) !== 0;
}
export function isHiddenByThem(entity: Entity) {
	return (entity.playerState & EntityPlayerState.HiddenThem) !== 0;
}

export function isIgnored(entity: Entity) {
	return (entity.playerState & EntityPlayerState.Ignored) !== 0;
}

export function isFriend(entity: Entity) {
	return (entity.playerState & EntityPlayerState.Friend) !== 0;
}

export function isNpc(entity: Pony) {
	return entity.npc;
}

export function isInTheAir(entity: Entity) {
	return isFlying(entity) && (entity.inTheAirDelay === undefined || entity.inTheAirDelay <= 0);
}

// entity state

export function isFlying(entity: Entity) {
	return (entity.state & EntityState.Flying) !== 0;
}

export function isFacingRight(entity: Entity) {
	return (entity.state & EntityState.FacingRight) !== 0;
}

export function hasHeadTurned(entity: Entity) {
	return (entity.state & EntityState.HeadTurned) !== 0;
}

export function setFacingRight(entity: Entity) {
	entity.state = setFlag(entity.state, EntityState.FacingRight, true);
	return entity;
}


export function setOverrideZ(entity: Entity, z: number) {
	entity.state = setFlag(entity.state, EntityState.OverrideZ, true);
	entity.z = z;
	return entity;
}


export function isHeadFacingRight(entity: Entity) {
	const headTurned = hasHeadTurned(entity);
	const facingRight = isFacingRight(entity);
	return facingRight ? !headTurned : headTurned;
}

export function getPonyState(state: EntityState): EntityState {
	return state & EntityState.PonyStateMask;
}

export function setPonyState(state: EntityState, set: EntityState) {
	state = (state & ~EntityState.PonyStateMask) | set;
	state = setFlag(state, EntityState.Flying, set === EntityState.PonyFlying);
	return state;
}

export function isSittingState(state: EntityState) {
	return getPonyState(state) === EntityState.PonySitting;
}

export function isDrunkSittingState(state: EntityState) {
	return getPonyState(state) === EntityState.PonyDrunkSitting;
}

export function isDrunkStandingState(state: EntityState) {
	return getPonyState(state) === EntityState.PonyDrunkStanding;
}

export function isLyingState(state: EntityState) {
	return getPonyState(state) === EntityState.PonyLying;
}

export function isPonyWalking(entity: Entity) {
	return getPonyState(entity.state) === EntityState.PonyWalking;
}

export function isPonyTrotting(entity: Entity) {
	return getPonyState(entity.state) === EntityState.PonyTrotting;
}

export function isPonySprinting(entity: Entity) {
	return getPonyState(entity.state) === EntityState.PonySprinting;
}

export function isPonySitting(entity: Entity) {
	return getPonyState(entity.state) === EntityState.PonySitting;
}

export function isPonyStanding(entity: Entity) {
	return getPonyState(entity.state) === EntityState.PonyStanding;
}

export function isPonyDrunkStanding(entity: Entity) {
	return getPonyState(entity.state) === EntityState.PonyDrunkStanding;
}

export function isPonyDrunkSitting(entity: Entity) {
	return getPonyState(entity.state) === EntityState.PonyDrunkSitting;
}

export function isPonyLying(entity: Entity) {
	return getPonyState(entity.state) === EntityState.PonyLying;
}

export function isPonyFlying(entity: Entity) {
	return getPonyState(entity.state) === EntityState.PonyFlying;
}

export function isPonyDrunk(pony: Pony) {
	return isDrunk(pony.drunk);
}

export function isDrunk(drunkLevel = 0) {
	return drunkLevel >= DRUNK_ANIMATION;
}

export function isPonyLandedOrCanLand<T>(entity: Entity, map: IMap<T>) {
	return !isPonyFlying(entity) || canLand(entity, map);
}

// entity flags

export function isDecal(entity: Entity) {
	return (entity.flags & EntityFlags.Decal) !== 0;
}

export function isCritter(entity: Entity) {
	return (entity.flags & EntityFlags.Critter) !== 0;
}

export function isEditable({ type }: Entity) {
	return placeableHouseEntitiesMap.get(type) || placeableFireEntitiesMap.get(type) || placeableEntitiesIslandMap.get(type);
}

const ignoreFilePlacementTiles = [TileType.Water, TileType.SewerWater, TileType.SwampWater, TileType.StableWater, TileType.None];
export function canPlaceFireEntity(campfirePoint: Point, playerPos: Point, boundary: Rect, map: IMap<Region | undefined>, getEntity: () => Entity | undefined) {
	const distanceBetweenEntities = 0.5;
	const distanceBetweenFires = 3;
	if (!isInRageOfCampfirePlacement(campfirePoint, playerPos)) {
		return false;
	}

	if (!isValidTileForCampFirePlacement(campfirePoint, boundary, map)) {
		return false;
	}

	while (true) {
		const entity = getEntity();
		if (!entity) {
			return true;
		}

		if (entity.id === 0) {
			continue;
		}

		if (!fireEntitiesIgnore.has(entity.type) && isEntityInBoundsPoint(entity, campfirePoint, distanceBetweenEntities)) {
			return false;
		}
		if (entity.options?.ownershipCRC) {
			if (distance(campfirePoint, entity) < distanceBetweenFires) {
				return false;
			}
		}
	}
}

export function getCampfireBoundary(entity: Entity) {
	const bounds = getAnyBounds(entity);
	const actualBounds = bounds ? rectToWorld(bounds) : rect(-1,-1, 2, 2);
	return multiplyRect(actualBounds, 3);
}

export function isInRageOfCampfirePlacement(campfirePoint: Point, playerPos: Point) {
	const placementRange = 10;
	return distance(campfirePoint, playerPos) <= placementRange;
}

export function isValidTileForCampFirePlacement(campfirePoint: Point, bounds: Rect, map: IMap<Region | undefined>) {
	const tile = getTile(map, campfirePoint.x, campfirePoint.y);
	if (includes(ignoreFilePlacementTiles, tile)) {
		return false;
	}

	const xx = campfirePoint.x + bounds.x;
	const yy = campfirePoint.y + bounds.y;

	const xw = campfirePoint.x + bounds.x + bounds.w;
	const yh = campfirePoint.y + bounds.y + bounds.h;

	for (let x = xx; x < xw; x += PATH_FINDER_NODES_STEP) {
		for (let y = yy; y < yh; y+= PATH_FINDER_NODES_STEP) {
			if (isCollidingPathFinder(x, y, map)) {
				return false;
			}
		}
	}
	if (
		isInWaterAt(map, xx, yy, PONY_IN_WATER_HEIGHT) ||
		isInWaterAt(map, xx, yh, PONY_IN_WATER_HEIGHT) ||
		isInWaterAt(map, xw, yy, PONY_IN_WATER_HEIGHT) ||
		isInWaterAt(map, xw, yh, PONY_IN_WATER_HEIGHT) ||
		isInWaterAt(map, campfirePoint.x, campfirePoint.y, PONY_IN_WATER_HEIGHT)
	) {
		return false;
	}

	return true;
}

export function getSaysTime(message: string): number {
	return getSaysTimeNumber(message.length);
}

export function getSaysTimeNumber(length: number): number {
	return SAYS_TIME_MIN + clamp(length / SAY_MAX_LENGTH, 0, 1) * (SAYS_TIME_MIN - SAYS_TIME_MIN);
}

export function isPony(entity: Entity): entity is Pony {
	return entity.type === PONY_TYPE;
}

export function canPonyFly(info: PonyInfoBase<any, SpriteSetBase>) {
	const type = info.wings && info.wings.type || 0;
	if (!info.separateWings) {
		return type > 0;
	} else {
		const typeRight = info.rightAlarAppendage && info.rightAlarAppendage.type || 0;
		return type > 0 && typeRight > 0 && (type === 4) === (typeRight === 4);
	}
}

export function canExtendWingsOnGround(info?: PonyInfoBase<any, any>) {
	return (info && (info.wings || info.rightAlarAppendage));
}

export function canPonyMagic(info: PonyInfoBase<any, SpriteSetBase>) {
	const type = info.horn && info.horn.type || 0;
	return type === 1 || type === 2 || type === 3 || type === 14;
}

export function addOrRemoveFromEntityList(list: Entity[], entity: Entity, had: boolean, has: boolean) {
	if (had !== has) {
		if (has) {
			pushUniq(list, entity);
		} else {
			removeItemFast(list, entity);
		}
	}
}


export function getPonyChatHeight(pony: Pony) {
	const baseHeight = 2;
	const state = pony.ponyState;

	if (pony.animator.state === trotting || pony.animator.state === walking) {
		return baseHeight;
	} else if (pony.animator.state === flying || pony.animator.state === hovering) {
		return baseHeight - 16;
	} else {
		const frame = getPonyAnimationFrame(state.animation, state.animationFrame, defaultBodyFrame);
		const animation = state.headAnimation || defaultHeadAnimation;
		const headFrame = getPonyAnimationFrame(animation, state.headAnimationFrame, defaultHeadFrame);
		return baseHeight + getHeadY(frame, headFrame);
	}
}

export function getHeadY(frame: BodyAnimationFrame, headFrame: HeadAnimationFrame): number {
	const headOffset = offsets.headOffsets[frame.body];
	return frame.bodyY + frame.headY + headFrame.headY + headOffset.y;
}

export function getPonyAnimationFrame<T>({ frames }: { frames: T[] }, frame: number, defaultFrame: T): T {
	return frames.length > 0 ? frames[Math.max(0, frame) % frames.length] : defaultFrame;
}

// Mutates object
export function cipherPonyObject(ponyObject: PonyObject) {
	ponyObject.info = cipherString(ponyObject.info);
	return ponyObject;
}

// Mutates object
export function cipherPonyObjects(ponyObject: PonyObject[]) {
	return ponyObject.map(o => cipherPonyObject(o));
}

// Mutates object
export function decipherPonyObject(ponyObject: PonyObject) {
	ponyObject.info = decipherString(ponyObject.info);
	return ponyObject;
}

// Mutates object
export function decipherPonyObjects(ponyObject: PonyObject[]) {
	return ponyObject.map(o => decipherPonyObject(o));
}

export function calcDamagePerDistance(x0: number,y0: number, x1: number, y1: number, currentHealth: number, maxDistance: number, multiply = 1,  maxHealth = MAX_HEALTH ) {
	const dist = distanceXY(x0, y0, x1, y1);
	const h = currentHealth;
	const a = 1 - (dist / maxDistance);
	const sub = (a * maxHealth) * multiply;
	const damage = Math.round(h - sub);
	return damage < currentHealth ? damage : 0;
}
