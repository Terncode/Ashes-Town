import { PONY_TYPE, tileHeight, tileWidth } from './constants';
import { isHidden } from './entities/entityUtils';
import { Entity, Point, EntityFlags, EntityState, Rect, WorldMap, CreateEntityMethod } from './interfaces/interfaces';
import { rectToScreen } from './positionUtils';
import { contains, hasFlag, boundsIntersect } from './utils';

export function pickAny(entity: Entity, point: Point): boolean {
	const bounds = entity.interactBounds || entity.bounds;
	return !!bounds && contains(entity.x, entity.y, bounds, point);
}

export function getAnyBounds(entity: Entity) {
	return [
		entity.interactBounds,
		entity.bounds,
		entity.lightBounds,
		entity.lightSpriteBounds,
		entity.collidersBounds,
		entity.triggerBounds && rectToScreen(entity.triggerBounds),
	].filter(x => x && x.w > 0 && x.h > 0)[0];
}

export function updateBoundsZ(entity: Entity, z: number) {
	const bounds = [
		entity.interactBounds,
		entity.bounds,
		entity.lightBounds,
		entity.lightSpriteBounds,
		entity.collidersBounds,
		entity.triggerBounds,
		//entity.triggerBounds && rectToScreen(entity.triggerBounds)
	].filter(e => e) as Rect[];

	for (const bound of bounds) {
		bound.y += z;
	}
}

function pickAnyEvenLights(entity: Entity, point: Point): boolean {
	const bounds = getAnyBounds(entity);
	return !!bounds && contains(entity.x, entity.y, bounds, point);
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
		const bounds = entity.interactBounds || entity.bounds;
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

export function pickEntitiesByRect(map: WorldMap, rect: Rect, ignorePonies: boolean, pickHidden: boolean) {
	return map.__entities.filter(e => pickEntityByBounds(e, rect, ignorePonies, pickHidden)).reverse();
}


export function isEntityInBounds(entity: Entity, point: Point, offset: number) {
	const bound = getAnyBounds(entity);
	if (!bound) return false;
	const cx = entity.x + (bound.x / tileWidth) - offset * 0.5;
	const cy = entity.y + (bound.y / tileHeight) - offset * 0.5;
	const wx = cx + (bound.w / tileWidth) + offset;
	const hy = cy + (bound.h / tileHeight) + offset;
	return !(cx - offset > point.x || cy - offset > point.y || wx + offset < point.x || hy + offset < point.y);
}

export function pickEntityAroundPoint(entities: Entity[], point: Point, range = 0.1, entitySearcher?: CreateEntityMethod['type'][]) {
	return entities.find(entity => {
		if (entitySearcher && !entitySearcher.includes(entity.type)) return false;
		return isEntityInBounds(entity, point, range);
	});
}

export function pickEntitiesAroundPoint(entities: Entity[], point: Point, range = 0.1, entitySearcher?: CreateEntityMethod['type'][]) {
	return entities.filter(entity => {
		if (entitySearcher && !entitySearcher.includes(entity.type)) return false;
		return isEntityInBounds(entity, point, range);
	});
}
