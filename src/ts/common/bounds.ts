import { PONY_TYPE, tileHeight, tileWidth } from './constants';
import { isHidden, isPony } from './entities/entityUtils';
import { Entity, Point, EntityFlags, EntityState, Rect, WorldMap, CreateEntityMethod, EntityBounds, Pony } from './interfaces/interfaces';
import { rectToScreen, toScreenY, toWorldX, toWorldY } from './positionUtils';
import { rect } from './rect';
import { contains, hasFlag, boundsIntersect, isEmptyBounds } from './utils';


export function pickAny(entity: Entity, point: Point): boolean {
	let bounds = entity.rtBounds.interactBounds || entity.rtBounds.bounds;
	return !!bounds && contains(entity.x, entity.y, bounds, point, entity.z);
}

export function getAnyBounds(entity: Entity) {
	return [
		entity.rtBounds.interactBounds,
		entity.rtBounds.bounds,
		entity.rtBounds.lightBounds,
		entity.rtBounds.lightSpriteBounds,
		entity.rtBounds.collidersBounds,
		entity.rtBounds.triggerBounds && rectToScreen(entity.rtBounds.triggerBounds),
	].filter(x => x && x.w > 0 && x.h > 0)[0];
}

export function updateEntityRuntimeBounds(entity: Entity, overrideBounds: EntityBounds | undefined) {
	if (entity.parent || entity.type === PONY_TYPE) return;
	let x = 0;
	let y = 0;
	if (hasFlag(entity.state, EntityState.FacingRight)) {
		x = (entity.bounds.bounds?.w || 0) + (entity.bounds.bounds?.x || 0) * 2;
	}

	if (hasFlag(entity.state, EntityState.OverrideZ)) {
		y += toScreenY(entity.z) * 0.85;
	}

	for (const key of Object.keys(entity.bounds)) {
		const k = key as keyof EntityBounds;
		const runtimeValue = entity.rtBounds[k];
		const originalValue = entity.bounds[k];
		if (runtimeValue && originalValue && !isEmptyBounds(originalValue)) {
			if (key === 'triggerBounds') {
				runtimeValue.x = originalValue.x - toWorldX(x);
				runtimeValue.y = originalValue.y - toWorldY(y);
			} else {
				runtimeValue.x = originalValue.x - x;
				runtimeValue.y = originalValue.y - y;
			}
		}
	}
	applyOverrideBounds(entity, overrideBounds);
}


function toBoundsOrUndefined(bounds: Rect | undefined) {
	return bounds ? rect(bounds.x, bounds.y, bounds.w, bounds.h) : undefined;
}

function applyOverrideBounds(entity: Entity, override: EntityBounds | undefined) {
	if (!override)
		return;

	entity.rtBounds.interactBounds = toBoundsOrUndefined(override.interactBounds) || toBoundsOrUndefined(entity.bounds.interactBounds);
	entity.rtBounds.bounds = toBoundsOrUndefined(override.bounds) || toBoundsOrUndefined(entity.rtBounds.bounds);
	entity.rtBounds.lightBounds = toBoundsOrUndefined(override.lightBounds) || toBoundsOrUndefined(entity.rtBounds.lightBounds);
	entity.rtBounds.lightSpriteBounds = toBoundsOrUndefined(override.lightSpriteBounds) || toBoundsOrUndefined(entity.rtBounds.lightSpriteBounds);
	entity.rtBounds.triggerBounds = toBoundsOrUndefined(override.triggerBounds) || toBoundsOrUndefined(entity.rtBounds.triggerBounds);
	entity.rtBounds.collidersBounds = toBoundsOrUndefined(override.collidersBounds) || toBoundsOrUndefined(entity.rtBounds.collidersBounds);
	entity.rtBounds.coverBounds = toBoundsOrUndefined(override.coverBounds) || toBoundsOrUndefined(entity.rtBounds.coverBounds);
	entity.rtBounds.chatBounds = toBoundsOrUndefined(override.chatBounds) || toBoundsOrUndefined(entity.rtBounds.chatBounds);
}
function pickAnyEvenLights(entity: Entity, point: Point): boolean {
	const bounds = getAnyBounds(entity);
	return !!bounds && contains(entity.x, entity.y, bounds, point, entity.z);
}

function pick(entity: Entity, point: Point, pickHidden: boolean, pickEditable: boolean, flag: EntityFlags | undefined = undefined): boolean {
	const editableOrInteractive = pickEditable ?
		(entity.type !== PONY_TYPE && ((entity.state & EntityState.Editable) !== 0)) :
		((entity.flags & EntityFlags.Interactive) !== 0);

	if (flag) {
		return hasFlag(entity.flags, flag) && editableOrInteractive && (!isHidden(entity) || pickHidden) && pickAny(entity, point);
	}

	return editableOrInteractive && (!isHidden(entity) || pickHidden) && pickAny(entity, point);
}

export function pickEntity(
	entity: Entity, point: Point, ignorePonies: boolean, pickHidden: boolean, pickEditable: boolean, flag: EntityFlags | undefined = undefined
): boolean {
	return (!ignorePonies || entity.type !== PONY_TYPE) && pick(entity, point, pickHidden, pickEditable, flag);
}

function pickByBounds(entity: Entity, rect: Rect, pickHidden: boolean): boolean {
	if ((entity.flags & EntityFlags.Interactive) === 0 || (isHidden(entity) && !pickHidden)) {
		return false;
	} else {
		const bounds = entity.rtBounds.interactBounds || entity.rtBounds.bounds;
		return !!bounds && boundsIntersect(entity.x, entity.y, bounds, 0, 0, rect);
	}
}

function pickEntityByBounds(entity: Entity, rect: Rect, ignorePonies: boolean, pickHidden: boolean): boolean {
	return (!ignorePonies || entity.type !== PONY_TYPE) && pickByBounds(entity, rect, pickHidden);
}

export function pickAnyEntities(map: WorldMap, point: Point) {
	return map.__entities.filter(e => pickAnyEvenLights(e, point)).reverse();
}

export function pickEntities(map: WorldMap, point: Point, ignorePonies: boolean, pickHidden: boolean, pickEditable = false, flag: EntityFlags | undefined = undefined) {
	return map.__entities.filter(e => pickEntity(e, point, ignorePonies, pickHidden, pickEditable, flag)).reverse();
}

export function pickPony(map: WorldMap, point: Point, pickHidden: boolean): Pony | undefined {
	const ponies = pickEntities(map, point, false, pickHidden).filter(isPony);
	return ponies.length ? ponies.reduce((a, b) => b.y > a.y ? b : a) : undefined;
}

export function pickEntitiesByRect(map: WorldMap, rect: Rect, ignorePonies: boolean, pickHidden: boolean) {
	return map.__entities.filter(e => pickEntityByBounds(e, rect, ignorePonies, pickHidden)).reverse();
}


export function isEntityInBoundsPoint(entity: Entity, point: Point, offset: number) {
	return isEntityInBounds(entity, point.x, point.y, offset);
}

export function isEntityInBounds(entity: Entity, x: number, y: number, offset: number) {
	const bound = getAnyBounds(entity);
	if (!bound) return false;
	const cx = entity.x + (bound.x / tileWidth) - offset * 0.5;
	const cy = entity.y + (bound.y / tileHeight) - offset * 0.5;
	const wx = cx + (bound.w / tileWidth) + offset;
	const hy = cy + (bound.h / tileHeight) + offset;
	return !(cx - offset > x || cy - offset > y || wx + offset < x || hy + offset < y);
}

export function pickEntityAroundPoint(entities: Entity[], point: Point, range = 0.1, entitySearcher?: CreateEntityMethod['type'][]) {
	return entities.find(entity => {
		if (entitySearcher && !entitySearcher.includes(entity.type)) return false;
		return isEntityInBoundsPoint(entity, point, range);
	});
}

export function pickEntitiesAroundPoint(entities: Entity[], point: Point, range = 0.1, entitySearcher?: CreateEntityMethod['type'][]) {
	return entities.filter(entity => {
		if (entitySearcher && !entitySearcher.includes(entity.type)) return false;
		return isEntityInBoundsPoint(entity, point, range);
	});
}
