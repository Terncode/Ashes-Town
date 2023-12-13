import { compact } from 'lodash';
import { ENTITY_TYPE_LIMIT } from '../constants';
import { EntityDescriptor, CreateEntityMethod, Rect, Entity, EntityOptions, EntityWorldState, CreateEntity, defaultWorldState, MixinEntity, PaletteManager, EntityFlags, PaletteRenderable } from '../interfaces/interfaces';
import { setPaletteManager } from '../paletteManager';
import { mixInteract, mixDraw, mixFlags } from './mixins';
import { cloneDeep } from '../utils';

export const emptyOptions = {};
export const entities: EntityDescriptor[] = [];
export const entityNameMap = new Map<string, number>();
export const entitySpawnMap = new Map<CreateEntityMethod['type'], Rect>();

export const placeableHouseEntitiesMap = new Map<CreateEntityMethod['type'], CreateEntity>();
export const placeableFireEntitiesMap = new Map<CreateEntityMethod['type'], CreateEntity>();
export const placeableEntitiesIslandMap = new Map<CreateEntityMethod['type'], CreateEntity>();

export const longHoldItems = new Set<number>();

export const collectableInteractive = mixInteract(-8, -12, 16, 16, 1.5);

export function createBaseEntity(type: number, id: number, x: number, y: number): Entity {
	return { id, type, x, y, z: 0, vx: 0, vy: 0, depth: 0, order: 0, state: 0, playerState: 0, flags: 0, timestamp: 0, rtBounds: {}, bounds: {} };
}

function createEntity(
	type: number, id: number, x: number, y: number, options: EntityOptions, worldState: EntityWorldState
): Entity {
	const descriptor = entities[type];

	if (!descriptor) {
		throw new Error(`Invalid entity type ${type}`);
	}

	const entity = descriptor.create(createBaseEntity(type, id, x, y), options, worldState);
	if (entity.bounds.bounds) {
		entity.rtBounds.bounds = cloneDeep(entity.bounds.bounds);
	}
	if (entity.bounds.interactBounds) {
		entity.rtBounds.interactBounds = cloneDeep(entity.bounds.interactBounds);
	}
	if (entity.bounds.lightBounds) {
		entity.rtBounds.lightBounds = cloneDeep(entity.bounds.lightBounds);
	}
	if (entity.bounds.lightSpriteBounds) {
		entity.rtBounds.lightSpriteBounds = cloneDeep(entity.bounds.lightSpriteBounds);
	}
	if (entity.bounds.collidersBounds) {
		entity.rtBounds.collidersBounds = cloneDeep(entity.bounds.collidersBounds);
	}
	if (entity.bounds.triggerBounds) {
		entity.rtBounds.triggerBounds = cloneDeep(entity.bounds.triggerBounds);
	}
	return entity;
}

function register(typeName: string, create: CreateEntity): CreateEntityMethod {
	if (DEVELOPMENT && entities.length >= ENTITY_TYPE_LIMIT) {
		throw new Error(`Exceeded entity limit of ${ENTITY_TYPE_LIMIT} with (${typeName})`);
	}

	if (DEVELOPMENT && entityNameMap.has(typeName)) {
		throw new Error(`Entity name already registered (${typeName})`);
	}

	const type = entities.length;
	entities.push({ type, typeName, create });

	const method: any = (x: number, y: number, options: EntityOptions = {}, worldState: EntityWorldState = defaultWorldState) =>
		createEntity(type, 0, x, y, options, worldState);
	method.type = type;
	method.typeName = typeName;
	if (SERVER) {
		entityNameMap.set(typeName, type);
	}
	return method;
}

export function registerMix(typeName: string, ...mixins: (MixinEntity | undefined)[]) {
	const mixinsCompacted = compact(mixins);

	return register(typeName, (base, options, worldState) => {
		for (const mixin of mixinsCompacted) {
			mixin(base, options, worldState);
		}
		return base;
	});
}

export function getEntityTypeName(type: number): string {
	return entities[type].typeName;
}

export function getEntityType(typeName: string): number {
	for (let i = 1; i < entities.length; i++) {
		if (entities[i].typeName === typeName) {
			return i;
		}
	}

	return 0;
}

export function getEntityTypesAndNames() {
	return entities.map(({ type, typeName }) => ({ type, name: typeName }));
}

function checkEntity(entity: Entity) {
	if (entity.draw && !entity.bounds) {
		console.error('missing bounds for', getEntityTypeName(entity.type), entity);
	}

	if (entity.drawLight && !entity.bounds.lightBounds) {
		console.error('missing lightBounds for', getEntityTypeName(entity.type), entity);
	}

	if (entity.drawLightSprite && !entity.bounds.lightSpriteBounds) {
		console.error('missing lightSpriteBounds for', getEntityTypeName(entity.type), entity);
	}
}

export function createAnEntity(
	type: number, id: number, x: number, y: number, options: any, paletteManager: PaletteManager,
	worldState: EntityWorldState
): Entity {
	setPaletteManager(paletteManager);

	const entity = createEntity(type, id, x, y, options, worldState);

	if (DEVELOPMENT) {
		checkEntity(entity);
	}

	return entity;
}

// entity with centered sprite and larger clickable area
export function collectable(name: string, sprite: PaletteRenderable, paletteIndex = 0, ...other: MixinEntity[]) {
	return doodad(name, sprite, Math.floor(sprite.color!.w / 2), sprite.color!.h - 1, paletteIndex,
		collectableInteractive,
		...other);
}

// for ground details. puts origin point on the top of sprite, so you always go on top of it. collectables are able to spawn overlapping decals
export function decal(name: string, sprite: PaletteRenderable, palette = 0, ...other: MixinEntity[]) {
	return registerMix(name,
		mixDraw(sprite, Math.floor((sprite.color!.w + sprite.color!.ox) / 2), sprite.color!.oy, palette),
		mixFlags(EntityFlags.Decal),
		...other);
}

export function decalOffset(name: string, sprite: PaletteRenderable, dx: number, dy: number, palette = 0, ...other: MixinEntity[]) {
	return registerMix(name,
		mixDraw(sprite, dx, dy, palette),
		mixFlags(EntityFlags.Decal),
		...other);
}

// for decorative objects
export function doodad(
	name: string, sprite: PaletteRenderable, ox: number, oy: number, palatte = 0, ...other: (MixinEntity | undefined)[]
) {
	return registerMix(name, mixDraw(sprite, ox, oy, palatte), ...compact(other));
}

//function doodadSet(name: string, sprite: PaletteRenderable, ox: number, oy: number, ...other: MixinEntity[]) {
//	return times(sprite.palettes!.length, i => registerMix(`${name}-${i}`, mixDraw(sprite, ox, oy, i), ...other));
//}


// helpers

// strips names in release build
export function n(value: string) {
	return (DEVELOPMENT || SERVER) ? value : '';
}

export function addLongHoldItem(type: number) {
	if (!SERVER) {
		longHoldItems.add(type);
	}
}
