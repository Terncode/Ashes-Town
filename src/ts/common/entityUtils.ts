import { sort } from 'timsort';
import {
	Entity, EntityState, BodyAnimation, Point, EntityFlags, IMap, Pony, Says, EntityPlayerState, WorldMap, TileType
} from './interfaces';
import { hasFlag, distance, pushUniq, setFlag, includes, clamp } from './utils';
import { stand, sit, lie, fly, flyBug, swim, drunk, drunkSit } from '../client/ponyAnimations';
import { releasePony, isPony } from './pony';
import { toScreenX, toScreenY } from './positionUtils';
import { releasePalette } from '../graphics/paletteManager';
import { rect } from './rect';
import { addOrRemoveFromEntityList, getTile, isEntityInBounds, } from './worldMap';
import { PONY_TYPE, DRUNK_ANIMATION, SAYS_TIME_MIN, SAY_MAX_LENGTH } from './constants';
import { isStaticCollision, isStaticCollisionForFlying } from './collision';
import { utilitypole, utilitywire1, utilitywire2, utilitywire3,
	utilitywire4, utilitywiredown, utilitywiredownfix, utilitywireshadow1,
	utilitywireshadow2,	utilitywireshadow3, clover1, clover2, clover3,
	clover4, cloverPatch3, cloverPatch4, cloverPatch5, cloverPatch6, cloverPatch7,
	spritebot, placeableHouseEntitiesMap, placeableFireEntitiesMap, placeableEntitiesIslandMap,
	campfire, campfireOff, campfireOn, saloonLights
} from './entities';
import { ServerEntity } from '../server/serverInterfaces';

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
	pushUniq(map.entitiesWithChat, entity);
}

export function updateEntityVelocity(map: WorldMap, entity: Entity, vx: number, vy: number) {
	const wasMoving = isMoving(entity);
	entity.vx = vx;
	entity.vy = vy;
	const isMovingNow = isMoving(entity);
	addOrRemoveFromEntityList(map.entitiesMoving, entity, wasMoving, isMovingNow);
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


const PLACE_FIRE_ENTITIES_IGNORE = [
	utilitypole.type,
	utilitywire1.type,
	utilitywire2.type,
	utilitywire3.type,
	utilitywire4.type,
	utilitywiredown.type,
	utilitywiredownfix.type,
	utilitywireshadow1.type,
	utilitywireshadow2.type,
	utilitywireshadow3.type,
	spritebot.type,
	clover1.type,
	clover2.type,
	clover3.type,
	clover4.type,
	cloverPatch3.type,
	cloverPatch4.type,
	cloverPatch5.type,
	cloverPatch6.type,
	cloverPatch7.type,
	saloonLights.type,
];

const ignoreFilePlacementTiles = [TileType.Water, TileType.Boat, TileType.WalkableWater, TileType.SewerWater, TileType.SwampWater, TileType.StableWater, TileType.None];
const campfires = [campfire.type, campfireOff.type, campfireOn.type];
export function canPlaceFireEntity<T>(campfirePoint: Point, playerPos: Point, accountId: string, map: IMap<T>, entities: (Entity | ServerEntity)[], weatherEntities?: Entity['type'][]) {
	const placementRange = 10;

	if (distance(campfirePoint, playerPos) > placementRange) return false;
	const tile = getTile(map, campfirePoint.x, campfirePoint.y);
	if (includes(ignoreFilePlacementTiles, tile)) {
		return false;
	}
	const distanceBetweenEntities = 0.5;
	const filtered = entities.filter(e => {
		if (e && e.options && (e.options.ownership === accountId)) return false;
		if (weatherEntities && includes(weatherEntities, e.type)) return false;
		if (isEntityInBounds(e, campfirePoint, distanceBetweenEntities)) {
			return !includes(PLACE_FIRE_ENTITIES_IGNORE, e.type);
		}
		return false;
	});

	let foundOwnerEntities = entities.filter(e => e && ((e.options && e.options.ownership && e.options.ownership !== accountId) || includes(campfires, e.type)));

	const distanceBetweenFires = 3;
	for (const fireEntity of foundOwnerEntities) {
		if (distance(campfirePoint, fireEntity) < distanceBetweenFires) return false;
	}
	return !filtered.length;
}

export function getSaysTime(message: string): number {
	return getSaysTimeNumber(message.length);
}
export function getSaysTimeNumber(length: number): number {
	return SAYS_TIME_MIN + clamp(length / SAY_MAX_LENGTH, 0, 1) * (SAYS_TIME_MIN - SAYS_TIME_MIN);
}
