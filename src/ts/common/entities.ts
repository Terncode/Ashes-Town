import { compact } from 'lodash';
import * as sprites from '../generated/sprites';
import {
	Entity, Rect, ServerFlags, PaletteManager, PaletteRenderable, ColorShadow, EntityDescriptor, EntityOptions,
	CreateEntityMethod, CreateEntity, EntityFlags, MixinEntity, EntityWorldState, defaultWorldState, ColorExtra, InteractAction, WallType, Season, CreateMirrorEntity, AnimatedRenderable,
} from './interfaces';
import { tileWidth, tileHeight, ENTITY_TYPE_LIMIT, WATER_FPS, PONY_TYPE, WATER_HEIGHT } from './constants';
import { CLOUD_SHADOW_COLOR, WHITE, YELLOW, GREEN, RED, PURPLE, BLUE } from './colors';
import {
	mixDrawSpider, setPaletteManager,
	AnimatedRenderable1, collider, taperColliderSW, taperColliderNE, taperColliderSE,
	taperColliderNW, skewColliderNE, ponyColliders, ponyCollidersBounds, mixTrigger, mixDraw, mixDrawShadowless, mixInteract,
	mixPickable, mixMinimap, mixColliderRect, mixColliderRounded, mixWalkableRounded, mixWalkableRect, mixLight, mixLightSprite, mixColliders,
	mixDrawShadow, mixAnimation, mixBobbing, mixDrawWall, mixDrawRain, mixDrawSeasonal, mixDrawWindow,
	mixDrawDirectionSign, skewColliderNW, triangleColliderNE, triangleColliderNW, mixInteractAt, modifyCollidersToNoneFlyable, mixHardcodeChatBounds, transformColliders as rotateColliders } from './mixins';
import { times, repeat, flatten, hasFlag, array } from './utils';
import { withAlphaFloat } from './color';
import { rect } from './rect';
import { mockPaletteManager } from './ponyInfo';
import { DefinedLocalization } from './localization';

export const emptyOptions = {};
const entities: EntityDescriptor[] = [];
export const entityNameMap = new Map<string, number>();
export const entitySpawnMap = new Map<CreateEntityMethod['type'], Rect>();

export function createBaseEntity(type: number, id: number, x: number, y: number): Entity {
	return { id, type, x, y, z: 0, vx: 0, vy: 0, depth: 0, order: 0, state: 0, playerState: 0, flags: 0, timestamp: 0 };
}

function createEntity(
	type: number, id: number, x: number, y: number, options: EntityOptions, worldState: EntityWorldState
): Entity {
	const descriptor = entities[type];

	if (!descriptor) {
		throw new Error(`Invalid entity type ${type}`);
	}

	return descriptor.create(createBaseEntity(type, id, x, y), options, worldState);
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

function registerMix(typeName: string, ...mixins: (MixinEntity | undefined)[]) {
	const mixinsCompacted = compact(mixins);

	return register(typeName, (base, options, worldState) => {
		for (const mixin of mixinsCompacted) {
			mixin(base, options, worldState);
		}

		return base;
	});
}

function createMirror(entity: CreateEntityMethod, mirrored: CreateEntityMethod) {
	const mirroredEntity: Partial<CreateMirrorEntity> = entity;
	mirroredEntity.mirrored = mirrored;
	return mirroredEntity as CreateMirrorEntity;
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

	if (entity.drawLight && !entity.lightBounds) {
		console.error('missing lightBounds for', getEntityTypeName(entity.type), entity);
	}

	if (entity.drawLightSprite && !entity.lightSpriteBounds) {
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

// helpers

// strips names in release build
function n(value: string) {
	return (DEVELOPMENT || SERVER) ? value : '';
}

function mixCover(x: number, y: number, w: number, h: number): MixinEntity {
	const bounds = rect(x, y, w, h);
	return base => base.coverBounds = bounds;
}

function mixFlags(flags: EntityFlags): MixinEntity {
	return base => base.flags |= flags;
}

function mixInteractAction(action: InteractAction): MixinEntity {
	return base => base.interactAction = action;
}

function mixBounds(x: number, y: number, w: number, h: number): MixinEntity {
	const bounds = rect(x, y, w, h);
	return base => base.bounds = bounds;
}

function mixServerFlags(flags: ServerFlags): MixinEntity {
	if (SERVER) {
		return base => base.serverFlags! |= flags;
	} else {
		return () => { };
	}
}

function mixOrder(order: number): MixinEntity {
	return base => base.order = order;
}

// experimental function
function mixChildrenDraw(mixDraws: { drawMix: MixinEntity, xOffset?: number, yOffset?: number, zOffset?: number}[]): MixinEntity {
	if (!SERVER) {
		return (base, options, worldState) => {
			/*
				TODO: test performance, Satisfy typescript....
			*/
			base.bindChildren = (parentEntity) => {
				parentEntity.children = [];
				const parentLinker = (entity: any, value: string, getter: () => any) => {
					Object.defineProperty(entity, value, {
						get: () => getter(),
						set: (newValue: any) => (parentEntity as any)/* shut up typescript */[value] = newValue,
					});
				};
				for (let i = 0; i < mixDraws.length; i++) {
					const x = mixDraws[i].xOffset || 0;
					const y = mixDraws[i].yOffset || 0;
					const z = mixDraws[i].zOffset || 0;
					const child = parentEntity.children[i] ? parentEntity.children[i] : { x, y, z, id: '', order: 0 };
					mixDraws[i].drawMix(child as any, options, worldState);
					parentLinker(child, 'x', () => parentEntity.x + x);
					parentLinker(child, 'y', () => parentEntity.y + y);
					parentLinker(child, 'z', () => parentEntity.z + z);
					parentLinker(child, 'order', () => parentEntity.order);
					parentLinker(child, 'id', () => parentEntity.id);
					if (!parentEntity.children[i]) {
						parentEntity.children.push(child as any);
					}
				}
			};
			base.bindChildren(base);
		};
	}
	return () => {};
}

const collectableInteractive = mixInteract(-8, -12, 16, 16, 1.5);

// entity with centered sprite and larger clickable area
function collectable(name: string, sprite: PaletteRenderable, paletteIndex = 0, ...other: MixinEntity[]) {
	return doodad(name, sprite, Math.floor(sprite.color!.w / 2), sprite.color!.h - 1, paletteIndex,
		collectableInteractive,
		...other);
}

// for ground details. puts origin point on the top of sprite, so you always go on top of it. collectables are able to spawn overlapping decals
function decal(name: string, sprite: PaletteRenderable, palette = 0, ...other: MixinEntity[]) {
	return registerMix(name,
		mixDraw(sprite, Math.floor((sprite.color!.w + sprite.color!.ox) / 2), sprite.color!.oy, palette),
		mixFlags(EntityFlags.Decal),
		...other);
}

function decalOffset(name: string, sprite: PaletteRenderable, dx: number, dy: number, palette = 0, ...other: MixinEntity[]) {
	return registerMix(name,
		mixDraw(sprite, dx, dy, palette),
		mixFlags(EntityFlags.Decal),
		...other);
}

// for decorative objects
function doodad(
	name: string, sprite: PaletteRenderable, ox: number, oy: number, palatte = 0, ...other: (MixinEntity | undefined)[]
) {
	return registerMix(name, mixDraw(sprite, ox, oy, palatte), ...compact(other));
}

function doodadMirror(
	name: string, sprite: PaletteRenderable, ox: number, oy: number, palatte = 0, ...other: (MixinEntity | undefined)[]
): CreateMirrorEntity {
	const entity = registerMix(name, mixDraw(sprite, ox, oy, palatte), ...compact(other));
	const mirrored = registerMix(`${name}-m`, mixDraw(sprite, ox, oy, palatte, true), ...compact(other));
	return createMirror(entity, mirrored);
}

//function doodadSet(name: string, sprite: PaletteRenderable, ox: number, oy: number, ...other: MixinEntity[]) {
//	return times(sprite.palettes!.length, i => registerMix(`${name}-${i}`, mixDraw(sprite, ox, oy, i), ...other));
//}

// placeholder entity

registerMix(n('null'), () => { throw new Error('Invalid type (0)'); });

// entities
export const pony = registerMix(n('pony'),
	base => {
		base.flags = EntityFlags.Movable | EntityFlags.CanCollide;
		base.colliders = ponyColliders;
		base.collidersBounds = ponyCollidersBounds;
	},
	mixFlags(EntityFlags.Interactive),
	mixServerFlags(ServerFlags.DoNotSave));

export const npc = registerMix(n('npc'),
	mixFlags(EntityFlags.Interactive));

export const dummy = registerMix(n('dummy'));
export const dummyMirror = createMirror(dummy, dummy);


// triggers

export const triggerDoor = registerMix(n('trigger-door'),
	mixTrigger(-32, -6, 64, 12, true));

export const triggerLadder = registerMix(n('trigger-ladder'),
	mixTrigger(-20, -6, 40, 12, true));

export const triggerHouseDoor = registerMix(n('trigger-house-door'),
	mixTrigger(-32, -6, 64, 12, false));

export const triggerBoat = registerMix(n('trigger-boat'),
	mixTrigger(-50, -12, 100, 24, false));

export const trigger1x1 = registerMix(n('trigger-1x1'),
	mixTrigger(0, 0, 32, 24, true));

export const trigger1x4 = registerMix(n('trigger-1x4'),
	mixTrigger(0, 0, 32, 96, true));

export const trigger3x1 = registerMix(n('trigger-3x1'),
	mixTrigger(-48, 0, 96, 24, true));

export const trigger3x2 = registerMix(n('trigger-3x2'),
	mixTrigger(-48, 0, 96, 48, true));

export const trigger15x1 = registerMix(n('trigger-15x1'),
	mixTrigger(-24, 0, 56, 24, true));

export const trigger2x1 = registerMix(n('trigger-2x1'),
	mixTrigger(-32, 0, 64, 24, true));

export const trigger2x2 = registerMix(n('trigger-2x2'),
	mixTrigger(-32, -24, 64, 48, true));

export const trigger3x3 = registerMix(n('trigger-3x3'),
	mixTrigger(-48, 0, 96, 24 * 3, true));

export const trigger4x3 = registerMix(n('trigger-4x3'),
	mixTrigger(0, 0, 32 * 4, 24 * 3, true));

export const trigger4x4 = registerMix(n('trigger-4x4'),
	mixTrigger(0, 0, 32 * 4, 24 * 4, true));

export const trigger4x1 = registerMix(n('trigger-4x1'),
	mixTrigger(0, 0, 32 * 4, 24, true));

export const trigger5x4 = registerMix(n('trigger-5x4'),
	mixTrigger(0, 0, 32 * 5, 24 * 4, true));

export const triggerLandmine = registerMix(n('triggerLandmine'),
	mixTrigger(0, 0, 110, 90, true));

export const triggerOops = registerMix(n('trigger-oops'),
	mixTrigger(0, 0, 30, 100, true));

export const triggerPlatform = registerMix(n('trigger-platform'),
	mixTrigger(0, 0, 32, 10, false));
export const triggerPlatformLong = registerMix(n('trigger-platform-long'),
	mixTrigger(0, 0, 96, 10, false));

//export const triggerStableDoor = registerMix(n('trigger-stable-door'),
//mixTrigger(0, -1, 3, 1, true));

export const triggerStableDoor = registerMix(n('trigger-stable-door'), mixTrigger(0, 0, 1 * tileWidth, 7, true));

export const triggerStableDoorTall = registerMix(n('trigger-stable-door-tall'),
	mixTrigger(-3, 0, 6, 12, true));
export const triggerStableDoorTall2 = registerMix(n('trigger-stable-door-tall2'),
	mixTrigger(-3, -12, 6, 12, true));

//TODO: remove triggerStableDoorDoor1
export const triggerStableDoorDoor1 = registerMix(n('triggerStableDoorDoor1'),
	mixTrigger(-31, -4, 67, 3, true), mixFlags(EntityFlags.StaticY));
export const triggerStableDoorDoor2 = registerMix(n('triggerStableDoorDoor2'),
	mixTrigger(-31, -1, 67, 4, true), mixFlags(EntityFlags.StaticY));

export const triggerManhole = registerMix(n('trigger-manhole'),
	mixTrigger(-18, -8, 36, 26, false));

//grave
export const grave = registerMix(n('grave'),
	mixDrawSeasonal({
		summer: { sprite: sprites.grave_grave, dx: 15, dy: -6, palette: 0 },
		winter: { sprite: sprites.grave_grave, dx: 15, dy: -6, palette: 1 },
	}));

export const graveCross = registerMix(n('graveCross'),
	mixDrawSeasonal({
		summer: { sprite: sprites.grave_cross, dx: 12, dy: 34, palette: 0 },
		winter: { sprite: sprites.grave_cross_winter, dx: 12, dy: 35, palette: 0 },
	}),
	mixColliderRounded(-12, -4, 26, 8, 5));
export const graveCross2 = registerMix(n('graveCross2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.grave_cross2, dx: 12, dy: 34, palette: 0 },
		winter: { sprite: sprites.grave_cross2_winter, dx: 12, dy: 35, palette: 0 },
	}),
	mixColliderRounded(-12, -4, 26, 8, 5));
export const graveCrossBullet = registerMix(n('graveCrossBullet'), mixOrder(1),
	mixDrawSeasonal({
		summer: { sprite: sprites.grave_decor_bullet, dx: 2, dy: 24, palette: 0 },
		winter: { sprite: sprites.grave_decor_bullet_winter, dx: 2, dy: 25, palette: 0 },
	}));

//cages
export const cage1 = registerMix(n('cage1'),
	mixColliders(
		collider(-18, 6, 36, 0),
		collider(-18, 15, 36, 1),
	),
	mixDraw(sprites.cage_1, 19, 0, 0));

export const cage1top = registerMix(n('cage1top'),
	mixDraw(sprites.cage_1top, 19, 48, 0), mixOrder(1));

export const cage2 = registerMix(n('cage2'),
	mixColliders(
		collider(-6, 0, 12, 0),
		collider(-6, 10, 12, 0),
	),

	mixDraw(sprites.cage_2, 15, 2, 0));

export const cage2top = registerMix(n('cage2top'),
	mixDraw(sprites.cage_2top, 15, 49, 0), mixOrder(1));

export const cage2new = doodad(n('cage2-new'), sprites.cage_2new, 15, 1, 0,
	mixColliders(
		collider(-14, 0, 29, 8),
		collider(-14, 18, 29, 8),
	), mixFlags(EntityFlags.WalkableWater));

export const cage2newtop = doodad(n('cage2-newtop'), sprites.cage_2newtop, 15, 55, 0);


export const cage3 = registerMix(n('cage3'),
	mixDraw(sprites.cage_3, 15, 71, 0),
	mixColliderRounded(-23, -14, 46, 14, 5));

export const cageBroken1 = doodad(n('cageBroken1'), sprites.cage_broken1, 16, 14, 0, mixColliderRect(-23, -8, 50, 8));
export const cageBroken2 = doodad(n('cageBroken2'), sprites.cage_broken2, 7, -6, 0);
export const cageBroken3 = doodad(n('cageBroken3'), sprites.cage_1, 19, -1, 0);
//fence
export const fencemetalleft = doodad(n('fencemetalleft'), sprites.metalfence_left, -9, 110, 0, mixColliderRect(-12, -10, 60, 20, true, true));
export const fencemetalright = doodad(n('fencemetalright'), sprites.metalfence_right, 0, 110, 0, mixColliderRect(-12, -10, 60, 20, true, true));
const fenmecol = mixColliderRect(-2, -10, 68, 20, true, true);
export const fencemetalcenter1 = doodad(n('fencemetalcenter1'), sprites.metalfence_center1, 0, 110, 0, fenmecol);
export const fencemetalcenter2 = doodad(n('fencemetalcenter2'), sprites.metalfence_center2, 0, 110, 0, fenmecol);
export const fencemetalcenter3 = doodad(n('fencemetalcenter3'), sprites.metalfence_center3, 0, 110, 0, fenmecol);
export const fencemetalcenterhole = doodad(n('fencemetalcenterhole'), sprites.metalfence_centerhole, 0, 110, 0,
	mixColliders (
		collider(-4, -6, 14, 13),
		collider(60, -6, 6, 13)
	));
export const fencemetalstick = doodad(n('fencemetalstick'), sprites.metalfence_stick, -9, 110-12, 0, mixColliderRect(-8, 4, 48, 14, true, true));
export const fencemetalstickShort = doodad(n('fencemetalstickShort'), sprites.metalfence_stickShort, -2, 66, 0);
export const fencemetalstickCave = doodad(n('fencemetalstickCave'), sprites.metalfence_stickCave, -2, 66, 0);
export const fencemetalstickCaveDoor = doodad(n('fencemetalstickCaveDoor'), sprites.metalfence_cavedoor, -1, 56, 0);
export const fencemetalwire = doodad(n('fencemetalwire'), sprites.metalfence_wire, -9, 185-3, 0, mixColliderRect(-12, -94+12, 60, 68-24, true, true));
export const fencemetalwireCave = doodad(n('fencemetalwireCave'), sprites.metalfence_wire, -1, 186, 0);
//dubious creatures
export const fencemetalcenteroffmap = doodad(n('fencemetalcenteroffmap'), sprites.metalfence_center3, 79, 110, 0, mixColliderRect(-43, -10, 44, 20, true, true));
export const fencemetalwireoffmap = doodad(n('fencemetalwireoffmap'), sprites.metalfence_wire, -1, 172, 0, mixColliderRect(-16, -84, 49, 108, true, true));
export const fencemetalwireoffmap2 = doodad(n('fencemetalwireoffmap2'), sprites.metalfence_wire, -1, 66, 0, mixColliderRect(-16, -84, 49, 84, true, true));
export const fencemetalstickoffmap = doodad(n('fencemetalstickoffmap'), sprites.metalfence_stick, -2, 70, 0);

export const woodpikes = doodad(n('woodpikes'), sprites.testing_woodpikes, 0, 44, 0,
	mixCover(0, -35, 0, 0),
	mixColliderRounded(0, -2, 105, 10, 0, true),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const houseBroken = registerMix(n('house_broken'),
	mixDrawSeasonal({
		summer: { sprite: sprites.house_broken, dx: 55, dy: 40, palette: 0 },
		winter: { sprite: sprites.house_broken_winter, dx: 55, dy: 40, palette: 0 },
	}),
	mixColliders(
		collider(-55, 0, 15, 70, true),
		collider(-20, 0, 40, 2, true),
		collider(65, 0, 15, 70, true),
	));

export const houseBrokenFront = doodad(n('house_broken_front'), sprites.house_broken_front, 55, 40, 0,
	mixDrawSeasonal({
		summer: { sprite: sprites.house_broken_front, dx: 55, dy: 40, palette: 0 },
		winter: { sprite: sprites.house_broken_front_winter, dx: 55, dy: 40, palette: 0 },
	}),
	mixColliders(
		collider(-50, -2, 20, 3, true),
		collider(15, -2, 64, 3, true),
	));

export const window1 = registerMix(n('window-1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.window_1, dx: 21, dy: 53, palette: 0 },
		autumn: { sprite: sprites.window_1, dx: 21, dy: 53, palette: 1 },
		winter: { sprite: sprites.window_1, dx: 21, dy: 53, palette: 2 },
	}),
	mixLightSprite(sprites.light_window1, 0xffffd2ff, 13, 52),
	mixOrder(1));

export const window2a = registerMix(n('window-2a'),
	mixDrawWindow(sprites.window_2, 21, 53, 0, 3, 0, 3, 1),
	mixOrder(1));

export const window3a = registerMix(n('window-3a'),
	mixDrawSeasonal({
		summer: { sprite: sprites.window_3, dx: 21, dy: 53, palette: 0 },
		autumn: { sprite: sprites.window_3, dx: 21, dy: 53, palette: 1 },
		winter: { sprite: sprites.window_3, dx: 21, dy: 53, palette: 2 },
	}),
	mixLightSprite(sprites.light_window3, 0xffffd2ff, 13, 52),
	mixOrder(1));

export const window4a = registerMix(n('window-4a'),
	mixDrawSeasonal({
		summer: { sprite: sprites.window_4, dx: 21, dy: 53, palette: 0 },
		autumn: { sprite: sprites.window_4, dx: 21, dy: 53, palette: 1 },
		winter: { sprite: sprites.window_4, dx: 21, dy: 53, palette: 2 },
	}),
	mixLightSprite(sprites.light_window4, 0xffffd2ff, 13, 52),
	mixOrder(1));

export const window5a = registerMix(n('window-5a'),
	mixDrawSeasonal({
		summer: { sprite: sprites.window_5, dx: 21, dy: 53, palette: 0 },
		autumn: { sprite: sprites.window_5, dx: 21, dy: 53, palette: 1 },
		winter: { sprite: sprites.window_5, dx: 21, dy: 53, palette: 2 },
	}),
	mixLightSprite(sprites.light_window5, 0xffffd2ff, 13, 52),
	mixOrder(1));

export const window6a = registerMix(n('window-6a'),
	mixDrawSeasonal({
		summer: { sprite: sprites.window_6, dx: 21, dy: 53, palette: 0 },
		autumn: { sprite: sprites.window_6, dx: 21, dy: 53, palette: 1 },
		winter: { sprite: sprites.window_6, dx: 21, dy: 53, palette: 2 },
	}),
	mixLightSprite(sprites.light_window6, 0xffffd2ff, 13, 52),
	mixOrder(1));

export const window7a = registerMix(n('window-7a'),
	mixDrawSeasonal({
		summer: { sprite: sprites.window_6, dx: 21, dy: 53, palette: 0 },
		autumn: { sprite: sprites.window_6, dx: 21, dy: 53, palette: 1 },
		winter: { sprite: sprites.window_6, dx: 21, dy: 53, palette: 2 },
	}),
	mixLightSprite(sprites.light_window6, 0xffffd2ff, 13, 52),
	mixOrder(1));

export const picture1 = doodad(n('picture-1'), sprites.picture_1, 15, 54, 0);
export const picture2 = doodad(n('picture-2'), sprites.picture_1, 15, 54, 1);

export const painting1 = doodad(n('painting1'), sprites.painting_stable, 15, 54, 0);

export const clock1 = doodad(n('clock1'), sprites.clock1, 12, 61, 0, mixOrder(1));
export const clock2 = doodad(n('clock2'), sprites.clock2, 12, 61, 0, mixOrder(1));

const cushionPickable = mixPickable(32, 39);
export const cushion1 = decal(n('cushion-1'), sprites.cushion_1, 0, cushionPickable, mixFlags(EntityFlags.BobbingWater), mixWalkableRounded(-16, 4, 32, 14, 2));
export const cushion2 = decal(n('cushion-2'), sprites.cushion_1, 1, cushionPickable, mixFlags(EntityFlags.BobbingWater), mixWalkableRounded(-16, 4, 32, 14, 2));
export const cushion3 = decal(n('cushion-3'), sprites.cushion_1, 2, cushionPickable, mixFlags(EntityFlags.BobbingWater), mixWalkableRounded(-16, 4, 32, 14, 2));

const giveBook = mixInteractAction(InteractAction.GiveBook);
export const bookshelf = doodad(n('bookshelf'), sprites.bookshelf, 25, 81, 0, mixColliderRect(-25, -13, 52, 12), mixInteract(-22, -65, 47, 41, 2), giveBook, mixFlags(EntityFlags.Interactive));

// boat

const boatMinimap = mixMinimap(0x725d3fff, rect(-3, -1, 6, 2));
const waterBobbing = mixBobbing(WATER_FPS, WATER_HEIGHT);

export const boat = doodad(n('boat'), sprites.boat, 95, 4, 0,
	boatMinimap,
	mixOrder(-1));

export const boatBob = doodad(n('boat-bob'), sprites.boat, 95, 18, 0,
	boatMinimap,
	waterBobbing,
	mixOrder(-1),
	mixFlags(EntityFlags.StaticY));

export const boatFrontBob = doodad(n('boat-front-bob'), sprites.boat_front, 71, 16, 0,
	boatMinimap,
	waterBobbing,
	mixFlags(EntityFlags.StaticY));

export const rope = doodad(n('rope'), sprites.boat_rope, 5, 19, 0,
	mixPickable(31, 58));

export const ropeRack = doodad(n('rope-rack'), sprites.rope_rack, 11, 34, 0,
	mixInteract(-10, -31, 23, 31, 5),
	mixFlags(EntityFlags.StaticY));

export const boatRopeBob = doodad(n('boat-rope-bob'), sprites.boat_rope, 5, 19, 0,
	waterBobbing,
	mixFlags(EntityFlags.StaticY));

export const boatWake = registerMix(n('boat-wake'),
	mixAnimation(sprites.boat_wake, WATER_FPS, 93, 0, { useGameTime: true }),
	mixFlags(EntityFlags.StaticY));

export function fullBoat(x: number, y: number, sail = true) {
	const sailEntities = sail ? [
		boatRopeBob(x - (91 / tileWidth), y + (8 / tileHeight)),
	] : [];

	return [
		boatBob(x, y),
		boatFrontBob(x, y + (29 / tileHeight)),
		...sailEntities,
		boatWake(x, y + (5 / tileHeight)),
	];
}

// pier

/*export const pierLeg = registerMix(n('pier-leg'),
	mixAnimation(sprites.pier_leg, WATER_FPS, 10, -14,
		{ staticIceVariant: sprites.pier_leg_winter }),
	mixOrder(-2),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));
*/
// planks

const plankMinimap = mixMinimap(0x9c6141ff, rect(-1, 0, 2, 1));
const plankFlags = mixFlags(EntityFlags.StaticY);
const plankShortMinimap = mixMinimap(0x9c6141ff, rect(0, 0, 1, 1));

export const plank1 = decalOffset(n('plank-1'), sprites.plank_1, 39, -2, 0, plankMinimap, plankFlags);
export const plank2 = decalOffset(n('plank-2'), sprites.plank_2, 39, -2, 0, plankMinimap, plankFlags);
export const plank3 = decalOffset(n('plank-3'), sprites.plank_3, 39, -2, 0, plankMinimap, plankFlags);
export const plank4 = decalOffset(n('plank-4'), sprites.plank_4, 39, -2, 0, plankMinimap, plankFlags);

export const plankhole1 = registerMix(n('plankhole1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.plank_hole1, dx: 0, dy: -3, palette: 0 },
		winter: { sprite: sprites.plank_hole1Winter, dx: 0, dy: -3, palette: 0 },
	}));
export const plankhole2 = registerMix(n('plankhole2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.plank_hole2, dx: 0, dy: -2, palette: 0 },
		winter: { sprite: sprites.plank_hole2Winter, dx: 0, dy: -2, palette: 0 },
	}));
export const plankhole3 = registerMix(n('plankhole3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.plank_hole3, dx: 0, dy: -4, palette: 0 },
		winter: { sprite: sprites.plank_hole3Winter, dx: 0, dy: -4, palette: 0 },
	}));
export const plankhole4 = registerMix(n('plankhole4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.plank_hole4, dx: 1, dy: -2, palette: 0 },
		winter: { sprite: sprites.plank_hole4Winter, dx: 1, dy: -2, palette: 0 },
	}));

export const plankShadowBridge = registerMix(n('plankShadowBridge'), mixDrawShadow(sprites.plank_plankshadow, 0, -12), mixFlags(EntityFlags.Decal | EntityFlags.StaticY));

export const planks = [plank1, plank2, plank3, plank4];

export const plankShort1 = decalOffset(
	n('plank-short-1'), sprites.plank_short_1, 21, -2, 0, plankShortMinimap, plankFlags);
export const plankShort2 = decalOffset(
	n('plank-short-2'), sprites.plank_short_2, 21, -2, 0, plankShortMinimap, plankFlags);
export const plankShort3 = decalOffset(
	n('plank-short-3'), sprites.plank_short_3, 21, -2, 0, plankShortMinimap, plankFlags);

export const planksShort = [plankShort1, plankShort2, plankShort3];

export const plankShadow = registerMix(n('plank-shadow'),
	mixDrawShadow(sprites.plank_shadow, 39, -12),
	mixFlags(EntityFlags.Decal | EntityFlags.StaticY),
	mixOrder(-1));

export const pixelShadow = registerMix(n('pixelShadow'),
	mixDrawShadow(sprites.pixelshadow, 0, -12),
	mixFlags(EntityFlags.Decal | EntityFlags.StaticY),
	mixOrder(-1));

export const plankShadow2 = registerMix(n('plank-shadow-2'),
	mixDrawShadow(sprites.plank_shadow2, 39, -12),
	mixFlags(EntityFlags.Decal | EntityFlags.StaticY),
	mixOrder(-1));

export const plankShadowShort = registerMix(n('plank-shadow-short'),
	mixDrawShadow(sprites.plank_shadow_short, 21, -12),
	mixFlags(EntityFlags.Decal | EntityFlags.StaticY),
	mixOrder(-1));

// pickables
export const item = registerMix(n('item'), mixTrigger(-5, -5, 20, 20, false));

const applePickable = mixPickable(29, 47);
export const apple = collectable(n('apple'), sprites.foodFruit_appleleaf, 0, applePickable, mixFlags(EntityFlags.Usable));
export const apple2 = collectable(n('apple-2'), sprites.foodFruit_apple, 0, applePickable, mixFlags(EntityFlags.Usable));
export const appleGreen = collectable(n('apple-green'), sprites.foodFruit_appleleaf, 1, applePickable, mixFlags(EntityFlags.Usable));
export const appleGreen2 = collectable(n('apple-green-2'), sprites.foodFruit_apple, 1, applePickable, mixFlags(EntityFlags.Usable));

const orangePickable = mixPickable(30, 47);
export const orange = collectable(n('orange'), sprites.foodFruit_orangeleaf, 0, orangePickable, mixFlags(EntityFlags.Usable));
export const orange2 = collectable(n('orange-2'), sprites.foodFruit_orange, 0, orangePickable, mixFlags(EntityFlags.Usable));

export const pear = collectable(n('pear'), sprites.foodFruit_pear, 0, mixPickable(30, 48), mixFlags(EntityFlags.Usable));

export const banana = collectable(n('banana'), sprites.foodFruit_banana, 0, mixPickable(31, 45), mixFlags(EntityFlags.Usable));

const lemonPickable = mixPickable(31, 45);
export const lemon = collectable(n('lemon'), sprites.foodFruit_lemon, 0, lemonPickable, mixFlags(EntityFlags.Usable));
export const lime = collectable(n('lime'), sprites.foodFruit_lemon, 1, lemonPickable, mixFlags(EntityFlags.Usable));

const carrotPalette = 1;
export const carrot1 = doodad(n('carrot-1'), sprites.carrot_1, 4, 9, carrotPalette, collectableInteractive);
export const carrot1b = doodad(n('carrot-1b'), sprites.carrot_1b, 4, 9, carrotPalette, collectableInteractive);
export const carrot2 = doodad(n('carrot-2'), sprites.carrot_2, 4, 9, carrotPalette);
export const carrot2b = doodad(n('carrot-2b'), sprites.carrot_2b, 4, 9, carrotPalette);
export const carrot3 = doodad(n('carrot-3'), sprites.carrot_3, 4, 9, carrotPalette);
export const carrot4 = doodad(n('carrot-4'), sprites.carrot_4, 4, 9, carrotPalette);
export const carrotHeld = doodad(n('carrot-held'), sprites.carrot_hold, 8, 4, carrotPalette, mixPickable(32, 45), mixFlags(EntityFlags.Usable));

const grapesPickable = mixPickable(31, 56);

export const grapePurple = collectable(n('grape-purple'), sprites.grapes_one, 0, mixPickable(29, 43), mixFlags(EntityFlags.Usable));
export const grapeGreen = collectable(n('grape-green'), sprites.grapes_one, 1, mixPickable(29, 43), mixFlags(EntityFlags.Usable));

function grapes(name: string, sprite: ColorShadow, palette: number) {
	return doodad(name, sprite, 5, 15, palette, collectableInteractive, grapesPickable, mixFlags(EntityFlags.Usable));
}

export const grapesPurple = [
	grapes(n('grapes-purple-1'), sprites.grapes_1, 0),
	grapes(n('grapes-purple-2'), sprites.grapes_2, 0),
	grapes(n('grapes-purple-3'), sprites.grapes_3, 0),
	grapes(n('grapes-purple-4'), sprites.grapes_4, 0),
	grapes(n('grapes-purple-5'), sprites.grapes_5, 0),
	grapes(n('grapes-purple-6'), sprites.grapes_6, 0),
	grapes(n('grapes-purple-7'), sprites.grapes_7, 0),
];

export const grapesGreen = [
	grapes(n('grapes-green-1'), sprites.grapes_1, 1),
	grapes(n('grapes-green-2'), sprites.grapes_2, 1),
	grapes(n('grapes-green-3'), sprites.grapes_3, 1),
	grapes(n('grapes-green-4'), sprites.grapes_4, 1),
	grapes(n('grapes-green-5'), sprites.grapes_5, 1),
	grapes(n('grapes-green-6'), sprites.grapes_6, 1),
	grapes(n('grapes-green-7'), sprites.grapes_7, 1),
];

export const mango = collectable(n('mango'), sprites.foodFruit_mango, 0, mixPickable(31, 46), mixFlags(EntityFlags.Usable));

export const candyCane1 = collectable(n('candy-cane-1'), sprites.candy_candyCane1, 0, mixPickable(30, 46), mixFlags(EntityFlags.Usable)); // horizontal
export const candyCane2 = collectable(n('candy-cane-2'), sprites.candy_candyCane2, 0, mixPickable(31, 49), mixFlags(EntityFlags.Usable)); // vertical
export const cookie = collectable(n('cookie'), sprites.candy_cookie, 0, mixPickable(31, 46), mixFlags(EntityFlags.Usable));
export const candy = collectable(n('candy'), sprites.mintal, 0, mixPickable(30, 51));
export const candy1 = collectable(n('candy1'), sprites.mintal1, 0, mixPickable(31, 46), mixFlags(EntityFlags.Usable));
export const candy2 = collectable(n('candy2'), sprites.mintal2, 0, mixPickable(31, 46), mixFlags(EntityFlags.Usable));
export const cookiePony = collectable(n('cookie-pony'), sprites.candy_cookiePony, 0, mixPickable(30, 45), mixFlags(EntityFlags.Usable));

export const cookieTable = doodad(n('cookie-table'), sprites.candy_cookieTable1, 13, 28, 0,
	mixFlags(EntityFlags.Interactive),
	base => base.interactRange = 5,
	mixInteractAction(InteractAction.GiveCookie1),
	mixColliderRect(-13, -12, 26, 14));

export const cookieTable2 = doodad(n('cookie-table-2'), sprites.candy_cookieTable2, 13, 28, 0,
	mixFlags(EntityFlags.Interactive),
	base => base.interactRange = 5,
	mixInteractAction(InteractAction.GiveCookie2),
	mixColliderRect(-13, -12, 26, 14));

export const letter = doodad(n('letter'), sprites.letter, 4, 10, 0,
	mixPickable(30, 50));

export const rose = doodad(n('rose'), sprites.rose, 8, 1, 0,
	mixPickable(30, 41));

const bookPickable = mixPickable(31, 50);
export const bookHeldRed = collectable(n('bookHeldRed'), sprites.books_held, 4, bookPickable, mixInteractAction(InteractAction.GiveBook));
export const bookHeldBrown = collectable(n('bookHeldBrown'), sprites.books_held, 3, bookPickable, mixInteractAction(InteractAction.GiveBook));
export const bookHeldGreen = collectable(n('bookHeldGreen'), sprites.books_held, 1, bookPickable, mixInteractAction(InteractAction.GiveBook));
export const bookHeldBlue = collectable(n('bookHeldBlue'), sprites.books_held, 0, bookPickable, mixInteractAction(InteractAction.GiveBook));
export const bookHeldPurple = collectable(n('bookHeldPurple'), sprites.books_held, 2, bookPickable, mixInteractAction(InteractAction.GiveBook));

// tools

export const hammer = doodad(n('hammer'), sprites.hammer, 8, 10, 0,
	mixPickable(25, 47),
	mixFlags(EntityFlags.Usable));


export const hammerCampfire = doodad(n('hammer-campfire'), sprites.hammer, 8, 10, 0,
	mixPickable(25, 47),
	mixFlags(EntityFlags.Usable));
export const shovel = doodad(n('shovel'), sprites.shovel, 16, 6, 0,
	mixPickable(28, 42),
	mixFlags(EntityFlags.Usable));

export const rake = doodad(n('rake'), sprites.rake, 16, 6, 0,
	mixPickable(30, 42));


export const pickaxe = doodad(n('pickaxe'), sprites.pickaxe, 10, 8, 0,
	mixPickable(28, 42));

export const broom = doodad(n('broom'), sprites.broom, 16, 6, 0,
	mixPickable(27, 43));

export const saw = doodad(n('saw'), sprites.saw, 10, 7, 0,
	mixPickable(26, 48));

export const wand = doodad(n('wand'), sprites.wand, 8, 9, 0, mixPickable(26, 48));
export const screwdriver = doodad(n('screwdriver'), sprites.wepmel$sharp_screwdriver, 8, 2, 0, mixPickable(26, 43));
export const crowbar = doodad(n('crowbar'), sprites.wepmel$blunt_crowbar, 9, 2, 0, mixPickable(26, 41));

export const placeEntitiesTool = hammer;
export const placeCampfireTool = hammerCampfire;
export const changeTileTool = shovel;
export const removeEntitiesTool = broom;
export const cloneEntitiesTool = wand;
export const moveEntitiesTool = crowbar;
export const changeWallsTool = saw;
export const colorEntitiesTool = screwdriver;
// jacko lanterns

const jackoLightColor = 0x80281eff;
const jackoLanternPickable = mixPickable(31, 58);
const jackLanternCollider = mixColliderRect(-5, -5, 10, 10, false);

export const jackoLanternOff = collectable(
	n('halo-jacko-lantern-off'), sprites.halloween_skeleoff, 0, jackoLanternPickable, jackLanternCollider);

export const jackoLanternOn = collectable(
	n('halo-jacko-lantern-on'), sprites.halloween_skeleon, 0, jackoLanternPickable, jackLanternCollider,
	mixLight(jackoLightColor, 0, 0, 192, 144),
	mixLightSprite(sprites.light_skeleon, 0xff7373ff, 6, 10));

export const jackoLantern = collectable(
	n('halo-jacko-lantern'), sprites.halloween_skeleon, 0, jackoLanternPickable, jackLanternCollider,
	mixLight(jackoLightColor, 0, 0, 192, 144),
	mixLightSprite(sprites.light_skeleon, 0xff7373ff, 6, 10),
	mixFlags(EntityFlags.OnOff));


//jukebox

const jukeboxCollider = mixColliderRect(-18, -5, 38, 12);
const jukeboxDX = 17;
const jukeboxDY = 55;
const jukeboxSprites = sprites.jukeboxanimated;


const jukeboxUnlitSprite: PaletteRenderable = {
	color: jukeboxSprites.frames[0],
	shadow: jukeboxSprites.shadow,
	palettes: [jukeboxSprites.palette],
};

const jukeboxSpriteOn: AnimatedRenderable = {
	frames: jukeboxSprites.frames.slice(1),
	shadow: jukeboxSprites.shadow,
	palette: jukeboxSprites.palette,
};

export const jukeboxOff = doodad(n('jukebox-off'), jukeboxUnlitSprite, jukeboxDX, jukeboxDY, 0,
	jukeboxCollider);

export const jukeboxOn = registerMix(n('jukebox-on'),
	mixAnimation(jukeboxSpriteOn, 8, jukeboxDX, jukeboxDY),
	jukeboxCollider,
	mixLight(0x26846466, 0, 25, 200, 255));


//campfire
const campfireCollider = mixColliderRounded(-16, -1, 33, 22, 2, false);
const campfireDX = 16;
const campfireDY = 18;
const campfireSprites = sprites.campfirefire;
const campfireAnimOff = [0];
const campfireAnimOn = campfireSprites.frames.map((_, i) => i).slice(1);
const campfireinteract = mixInteract(-14, -2, 28, 18, 1.5);

const campfireUnlitSprite: PaletteRenderable = {
	color: campfireSprites.frames[0],
	shadow: campfireSprites.shadow,
	palettes: [campfireSprites.palette],
};

const campfireSpriteOn: AnimatedRenderable = {
	frames: campfireSprites.frames.slice(1),
	shadow: campfireSprites.shadow,
	palette: campfireSprites.palette,
};

const campfireLightSpriteOn: AnimatedRenderable1 = {
	frames: sprites.campfirefire_light.frames.slice(1),
};
export const campfireOff = doodad(n('campfire-off'), campfireUnlitSprite, campfireDX, campfireDY, 0,
	campfireCollider);

export const campfireOn = registerMix(n('campfire-on'),
	mixAnimation(campfireSpriteOn, 8, campfireDX, campfireDY, { lightSprite: campfireLightSpriteOn }),
	campfireCollider,
	mixLight(0xd8b049ff, -3, -10, 450, 450));

export const campfire = registerMix(n('campfire'),
	mixAnimation(campfireSprites, 10, campfireDX, campfireDY, {
		lightSprite: sprites.campfirefire_light,
		animations: [campfireAnimOff, campfireAnimOn],
	}),
	campfireCollider,
	mixLight(0xd8b049ff, 0, 0, 450, 450),
	mixFlags(EntityFlags.OnOff));

export const campfireInteractible = registerMix(n('campfireInteractible'),
	mixAnimation(campfireSprites, 10, campfireDX, campfireDY, {
		lightSprite: sprites.campfirefire_light,
		animations: [campfireAnimOff, campfireAnimOn],
	}),
	campfireCollider, campfireinteract,
	mixLight(0xd8b049ff, 0, 0, 450, 450),
	mixFlags(EntityFlags.OnOff));

export const campfiresticks = registerMix(n('campfiresticks'),
	mixDrawSeasonal({
		summer: { sprite: sprites.campfire_sticks, dx: 25, dy: 29, palette: 0 },
		winter: { palette:1 },
	}),
	mixColliderRounded(-25, -1, 58, 10, 5));

export const campfiresticksham = doodad(n('campfiresticksham'), sprites.campfire_sticksham, 25, 33, 0,
	mixInteract(-23, -32, 22, 16, 3));


//cctv
export const cctv1 = registerMix(n('cctv1'),
	mixAnimation(sprites.cctv1, 1, 0, 60, { lightSprite: sprites.cctv1_light }), mixOrder(3));

export const cctv2 = registerMix(n('cctv2'),
	mixAnimation(sprites.cctv2, 1, 0, 60, { lightSprite: sprites.cctv2_light }), mixOrder(3));

export const cctvscreen = registerMix(n('cctvscreen'),
	mixAnimation(sprites.cctvscreen, 1, 22, 63),
	mixFlags(EntityFlags.StaticY));
export const cctvscreenscan = registerMix(n('cctvscreenscan'),
	mixAnimation(sprites.cctvscreenscanlines, 4, 22, 58),
	mixFlags(EntityFlags.StaticY));

const cctvMovingFrames = [
	1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0,
	0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0,
	0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1,
	1, 2, 3, 4, 5, 6, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8,
	8, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8,
	8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 8,
	8, 8, 8, 8, 8, 8, 8, 6, 5, 4, 3, 2];

export const cctvMoving = registerMix(n('cctvMoving'),
	mixAnimation(sprites.cctvmoving, 10, 0, 60, {
		animations: [cctvMovingFrames],
		lightSprite: sprites.cctv_light,
	}),
	mixFlags(EntityFlags.Movable), mixOrder(3));


//flies

//export const flies1 = registerMix(n('flies1'),
//mixAnimation(sprites.flies1, 0, 10, 13));


// lanterns

const lanternLightSprite: AnimatedRenderable1 = {
	frames: sprites.lantern_light.frames,
};

const lanternPickable = mixPickable(31, 53);
const lanternCollider = mixColliderRounded(-5, -5, 10, 10, 2, false);

export const lanternOn = registerMix(n('lantern-on'),
	mixAnimation(sprites.lantern, 12, 4, 13, { lightSprite: lanternLightSprite }),
	mixLight(0x916a32ff, 0, 0, 384, 288),
	lanternPickable,
	lanternCollider);


export const lanternOnWall = registerMix(n('lantern-on-wall'),
	mixAnimation(sprites.lantern, 12, 4, 37, { lightSprite: lanternLightSprite }),
	mixLight(0x916a32ff, 0, 0, 384, 288));

export const lanternTrader = registerMix(n('lantern-trader'),
	mixAnimation(sprites.lantern, 12, 4, 32, { lightSprite: lanternLightSprite }),
	mixLight(0x916a32ff, 0, 0, 384, 288), mixOrder(1));

export const lanternOnTable = registerMix(n('lantern-on-table'),
	mixAnimation(sprites.lantern, 12, 4, 27, { lightSprite: lanternLightSprite }),
	mixLight(0x916a32ff, 0, 0, 384, 288));

export const lanternOnStatue = registerMix(n('lantern-on-statue'),
	mixAnimation(sprites.lantern, 12, 4, 35, { lightSprite: lanternLightSprite }),
	mixLight(0x916a32ff, 0, 0, 384, 288), mixOrder(2));

//House decor
export const blood2 = decalOffset(n('blood2'), sprites.blood_helpme, 21, 0);
export const blood2a = decalOffset(n('blood2a'), sprites.blood_helpme, 23, 17);
export const kill = decalOffset(n('kill'), sprites.blood_kill, 14, 0);
export const sos = decalOffset(n('sos'), sprites.graffiti_sos, 27, 0);
export const tinyface = decalOffset(n('tinyface'), sprites.blood_tinyface, 12, 0);

export const boards = doodad(n('boards'), sprites.wood_boards, 21, 47, 0, mixOrder(2));
export const boards1B = doodad(n('boards1B'), sprites.wood_boards, 21, 47, 1, mixOrder(2));
export const boards2A = doodad(n('boards2A'), sprites.wood_boards2, 21, 52, 0, mixOrder(2));
export const boards2B = doodad(n('boards2B'), sprites.wood_boards2, 21, 52, 1, mixOrder(2));

export const shutters1 = doodad(n('shutters1'), sprites.misc5_shutters1, 13, 57, 0, mixOrder(2));
export const shutters2 = doodad(n('shutters2'), sprites.misc5_shutters2, 13, 57, 0, mixOrder(2));

//neon lights

const neonLight = WHITE;
const mixNeonLight = mixLight(neonLight, 0, 0, 500, 300);

//used in shelter
export const neon1 = registerMix(n('neon-1'),
	mixDraw(sprites.neon_1, 14, 72),
	mixLightSprite(sprites.light_neon_1, WHITE, 13, 71),
	mixNeonLight);
export const neon2 = registerMix(n('neon-2'),
	mixDraw(sprites.neon_2, 30, 108),
	mixLightSprite(sprites.light_neon_2_3, WHITE, 29, 107),
	mixNeonLight);
export const neon3 = registerMix(n('neon-3'),
	mixDraw(sprites.neon_3, -30, 108),
	mixLightSprite(sprites.light_neon_2_3, WHITE, -31, 107),
	mixNeonLight);


export const neonRusty1 = registerMix(n('neonRusty1'),
	mixDraw(sprites.neon_rusty1, 0, 63),
	mixLightSprite(sprites.rusty1_light, 0xc3a85aff, 0, 63),
	mixLight(0xc3a85aff, 0, -25, 500, 500), mixOrder(2));
export const neonRusty2 = registerMix(n('neonRusty2'),
	mixDraw(sprites.neon_rusty2, 3, 81),
	mixLightSprite(sprites.rusty2_light, 0xc3a85aff, 3, 81),
	mixLight(0xc3a85aff, -42, 0, 300, 500), mixOrder(2));
export const neonRusty3 = registerMix(n('neonRusty3'),
	mixDraw(sprites.neon_rusty3, 2, 81),
	mixLightSprite(sprites.rusty3_light, 0xc3a85aff, 2, 81),
	mixLight(0xc3a85aff, 37, 0, 300, 500), mixOrder(2));

export const neonRusty1off = registerMix(n('neonRusty1off'),
	mixDraw(sprites.neon_rusty1, 0, 63), mixOrder(2));
export const neonRusty2off = registerMix(n('neonRusty2off'),
	mixDraw(sprites.neon_rusty2, -2, 81), mixOrder(2));
export const neonRusty3off = registerMix(n('neonRusty3off'),
	mixDraw(sprites.neon_rusty3, 12, 81), mixOrder(2));

export const neonStable1 = registerMix(n('neonStable1'),
	mixDraw(sprites.neon_stable1, -2, 68),
	mixLightSprite(sprites.stable1_light, WHITE, -2, 68),
	mixLight(WHITE, -16, -25, 500, 500), mixOrder(2));
export const neonStable1Tall = registerMix(n('neonStable1Tall'),
	mixDraw(sprites.neon_stable1, -2, 68+31),
	mixLightSprite(sprites.stable1_light, WHITE, -2, 68+31),
	mixLight(WHITE, -16, -25, 500, 500), mixOrder(2));
//	mixLight(WHITE, -16, -25, 500, 500), mixOrder(4)); // master

export const neonStable2 = registerMix(n('neonStable2'),
	mixDraw(sprites.neon_stable2, 3, 81),
	mixLightSprite(sprites.stable2_light, WHITE, 3, 81),
	mixLight(WHITE, -40, 0, 300, 500), mixOrder(1));
export const neonStable3 = registerMix(n('neonStable3'),
	mixDraw(sprites.neon_stable3, 2, 81),
	mixLightSprite(sprites.stable3_light, WHITE, 2, 81),
	mixLight(WHITE, 40, 0, 300, 500), mixOrder(1));

export const neonStable1Off = registerMix(n('neonStable1Off'),
	mixDraw(sprites.neon_stable1, -2, 68), mixOrder(2));
export const neonStable2Off = registerMix(n('neonStable2Off'),
	mixDraw(sprites.neon_stable2, 3, 81), mixOrder(1));
export const neonStable3Off = registerMix(n('neonStable3Off'),
	mixDraw(sprites.neon_stable3, 2, 81), mixOrder(1));

export const neonStableNone = registerMix(n('neonStableNone'),
	mixLight(WHITE, 0, -25, 500, 500));
export const neonStableNoneLibrary = registerMix(n('neonStableNoneLibrary'),
	mixLight(0xffffff80, 0, 0, 175, 175));

export const neonStable2Tempo = registerMix(n('neonStable2Tempo'),
	mixDraw(sprites.neon_stable2, 3, 93),
	mixLightSprite(sprites.stable2_light, WHITE, 3, 92),
	mixLight(WHITE, -40, 0, 300, 500), mixOrder(1));
export const neonStable3Tempo = registerMix(n('neonStable3Tempo'),
	mixDraw(sprites.neon_stable3, 2, 93),
	mixLightSprite(sprites.stable3_light, WHITE, 2, 92),
	mixLight(WHITE, 40, 0, 300, 500), mixOrder(1));

export const basket = doodad(n('egg-basket-1'), sprites.egg_basket_1, 6, 13, 0, mixColliderRect(-5, -5, 11, 6));

const signCollider = mixColliderRect(-6, -1, 16, 2);
const signInteractive = mixFlags(EntityFlags.Interactive);
const signInteractRange: MixinEntity = base => base.interactRange = 5;
const signPickable = mixPickable(32, 62);
const signParts = [signCollider, signInteractive, signInteractRange, signPickable];

export const sign = registerMix(n('sign'),
	mixDrawSeasonal({
		summer: { sprite: sprites.sign_1, dx: 12, dy: 24, palette: 0 },
		winter: { sprite: sprites.sign_winter, dx: 12, dy: 24, palette: 0 },
	}),
	...signParts);

export const signQuest = doodad(n('sign-quest'), sprites.sign_2, 12, 24, 0, ...signParts);
export const signQuestion = doodad(n('sign-question'), sprites.sign_4, 12, 24, 0, ...signParts);
export const signDonate = doodad(n('sign-donate'), sprites.sign_3, 12, 24, 0, ...signParts);
export const signDebug = doodad(n('sign-debug'), sprites.sign_4, 12, 24, 0,
	...signParts,
	mixFlags(EntityFlags.Debug));

export const tile = decal(n('tile'), sprites.dev_tile);

// direction signs

export const enum SignIcon {
	Spawn,
	Pumpkins,
	TownCenter,
	PineForest,
	Boat,
	Mountains,
	GiftPile,
	Forest,
	Lake,
	Bridge,
	Mines,
	Barrels,
	Fields,
	Carrots,
}

export const directionSign = registerMix(n('direction-sign'),
	mixDrawDirectionSign(),
	mixColliderRect(-10, -8, 20, 16),
	mixFlags(EntityFlags.Interactive),
	base => base.interactRange = 10);

export const directionSignLefts = times(5, i => registerMix(n(`direction-sign-left-${i}`),
	mixBounds(-10, -59 + i * 11, 14, 10)));

export const directionSignRights = times(5, i => registerMix(n(`direction-sign-right-${i}`),
	mixBounds(-4, -59 + i * 11, 14, 10)));

export const directionSignUpsLeft = times(5, i => registerMix(n(`direction-sign-up-left-${i}`),
	mixBounds(-6, -70 + i * 12, 6, 11)));

export const directionSignUpsRight = times(5, i => registerMix(n(`direction-sign-up-right-${i}`),
	mixBounds(1, -70 + i * 12, 5, 11)));

export const directionSignDownsLeft = times(5, i => registerMix(n(`direction-sign-down-left-${i}`),
	mixBounds(-6, -57 + i * 13, 7, 12)));

export const directionSignDownsRight = times(5, i => registerMix(n(`direction-sign-down-right-${i}`),
	mixBounds(0, -57 + i * 13, 5, 12)));

// box

const boxCollider1 = mixColliderRect(-17, -12, 35, 13); //blue box and password box
const boxCollider2 = mixColliderRect(-17, -12, 33, 13); //brown box
//const boxInteractive = mixInteract(-16, -26, 32, 30, 4);
//const boxInteractiveClose = mixInteract(-16, -32, 32, 36, 3);
//const boxPickable = mixPickable(32, 72);
//const boxParts = [boxCollider, boxInteractive, boxPickable];

export const box = doodad(n('box'), sprites.box_empty, 17, 26, 0, boxCollider1);
export const boxFruits = doodad(n('box-fruits'), sprites.box_fruits, 17, 26, 0, boxCollider1);

export const boxLanterns = doodad(n('box-lanterns'), sprites.box_lanterns, 16, 24, 0, boxCollider2);

export const boxGuns = doodad(n('box-guns'), sprites.box_ranged, 16, 24, 0, boxCollider2);
export const boxExplosives = doodad(n('box-explosives'), sprites.box_explosive, 16, 24, 0, boxCollider2);
export const boxMelee = doodad(n('box-melee'), sprites.box_melee, 16, 24, 0, boxCollider2);
export const boxMisc = doodad(n('box-misc'), sprites.box_items, 16, 24, 0, boxCollider2);
export const boxPassword = doodad(n('box-password'), sprites.box_password, 16, 24, 0, mixColliderRect(-17, -12, 31, 13));

export const boxXmasWeapons = doodad(n('box-xmasweapons'), sprites.gift$giftpile_2, 30, 27, 0, mixColliderRect(-28, -12, 57, 31));

const toolboxParts = [
	mixColliderRect(-15, -10, 30, 10),
	mixInteractAt(5),
	mixPickable(31, 60),
];

export const toolboxEmpty = doodad(n('toolbox-empty'), sprites.toolbox_empty, 16, 22, 0,
	...toolboxParts);
export const toolboxFull = doodad(n('toolbox-full'), sprites.toolbox_full, 16, 22, 0,
	...toolboxParts,
	base => base.interactRange = 20,
	mixInteractAction(InteractAction.Toolbox),
	mixFlags(EntityFlags.IgnoreTool));

//guns
export const pistol9mm = collectable(n('pistol9mm'), sprites.weprang_9mm, 0, mixPickable(26, 42));
export const smg9mm = collectable(n('smg9mm'), sprites.weprang_9mmsmg, 0, mixPickable(25, 44));
export const smg10mm = collectable(n('smg10mm'), sprites.weprang_10mmsmg, 0, mixPickable(25, 45));
export const magnum44 = collectable(n('magnum44'), sprites.weprang_44magnum, 0, mixPickable(24, 42));
export const mmpistol127 = collectable(n('mmpistol127'), sprites.weprang_127mm, 0, mixPickable(25, 44));
export const diypistol = collectable(n('diypistol'), sprites.weprang_diygun, 0, mixPickable(25, 44));
export const diyrevolver = collectable(n('diyrevolver'), sprites.weprang_diyrevolver, 0, mixPickable(25, 42));
export const laserpistol = collectable(n('laserpistol'), sprites.weprang_laser, 0, mixPickable(25, 44));
export const plasmapistol = collectable(n('plasmapistol'), sprites.weprang_plasma, 0, mixPickable(24, 42), mixLightSprite(sprites.light_plasmagun, 0x5cb14820, 9, 6));
export const pistol10mm = collectable(n('pistol10mm'), sprites.weprang_10mm, 0, mixPickable(26, 44));
export const flaregun = collectable(n('flaregun'), sprites.weprang_flaregun, 0, mixPickable(26, 42));
export const diyscrap = collectable(n('diyscrap'), sprites.weprang_scrap, 0, mixPickable(24, 45));
//rare unused weapons
export const alienBlaster = collectable(n('alien-blaster'), sprites.weprang_alienblaster, 0, mixPickable(17, 44));
export const enegryRifle = collectable(n('energy-rifle'), sprites.weprang_energyrifle, 0, mixPickable(18, 44));
//Explosive weapons
export const molotov = doodad(n('molotov'), sprites.wepexp_molotov, 5, 2, 0, mixPickable(21, 43));
export const grenade = doodad(n('grenade2'), sprites.wepexp_grenade2, 3, 3, 0, mixPickable(24, 41));
export const dynamite = doodad(n('dynamite'), sprites.wepexp_dynamite, 9, 2, 0, mixPickable(30, 41));
//Melee Weapons
export const baseballbat = doodad(n('baseballbat'), sprites.wepmel$blunt_baseballbat, 9, 2, 0, mixPickable(23, 42));
export const baton = collectable(n('baton'), sprites.wepmel$blunt_baton, 0, mixPickable(25, 46));
export const combatKnife = doodad(n('combat-knife'), sprites.wepmel$sharp_combat_knife, 9, 2, 0, mixPickable(27, 42));
export const combatKnifeBlood = doodad(n('combat-knife-blood'), sprites.wepmel$sharp_combatknifeblood, 9, 2, 0, mixPickable(27, 42));
export const katana = doodad(n('katana'), sprites.wepmel$sharp_katana, 17, 3, 0, mixPickable(20, 40));
export const knife = doodad(n('knife'), sprites.wepmel$sharp_knife, 9, 2, 0, mixPickable(24, 43));
export const knifeSpear = doodad(n('knife-spear'), sprites.wepmel$sharp_knifespear, 35, 2, 0, mixPickable(26, 42));
export const spear = collectable(n('spear'), sprites.wepmel$sharp_spear, 0, mixPickable(25, 44));
export const nukaSign = doodad(n('nukaSign'), sprites.wepmel$blunt_nukasign, 35, 16, 0,
	mixPickable(25, 41),
	mixLightSprite(sprites.light_nukasign, 0xff401dff, 35, 16),
	mixLight(0x981c1cfa, 27, -1, 130, 150));
export const sparkleSign = doodad(n('sparkleSign'), sprites.wepmel$blunt_sparklesign, 35, 16, 0,
	mixPickable(25, 41),
	mixLightSprite(sprites.light_sparklesign, 0x8d2fadff, 35, 16),
	mixLight(0xa65b98ff, 27, -1, 100, 120));
export const stopsign = doodad(n('stopsign'), sprites.wepmel$blunt_stopsign, 36, 11, 0, mixPickable(26, 42));
export const razor = doodad(n('razor'), sprites.wepmel$sharp_razor, 10, 0, 0, mixPickable(27, 41));
export const machetev1 = doodad(n('machetev1'), sprites.wepmel$sharp_machetev1, 13, 1, 0, mixPickable(23, 42));
export const machetev2 = doodad(n('machetev2'), sprites.wepmel$sharp_machetev2, 13, 1, 0, mixPickable(24, 42));
export const fireaxe = doodad(n('fireaxe'), sprites.wepmel$sharp_fireaxe, 16, 7, 0, mixPickable(30, 41));
export const baseballbat1 = doodad(n('baseballbat1'), sprites.wepmel$blunt_baseballbat1, 0, 0, 0, mixPickable(14, 40));
export const baseballbat2 = doodad(n('baseballbat2'), sprites.wepmel$blunt_baseballbat2, 0, 0, 0, mixPickable(14, 38));
export const board1 = doodad(n('board1'), sprites.wepmel$blunt_board1, 0, 0, 0, mixPickable(12, 40));
export const board2 = doodad(n('board2'), sprites.wepmel$blunt_board2, 0, 0, 0, mixPickable(12, 38));
export const cleaver = doodad(n('cleaver'), sprites.wepmel$sharp_cleaver, 0, 0, 0, mixPickable(17, 40));
export const golfclub = doodad(n('golfclub'), sprites.wepmel$blunt_golfclub, 0, 0, 0, mixPickable(10, 38));
export const hatchet1 = doodad(n('hatchet1'), sprites.wepmel$sharp_hatchet1, 0, 0, 0, mixPickable(19, 41));
export const hatchet2 = doodad(n('hatchet2'), sprites.wepmel$sharp_hatchet2, 0, 0, 0, mixPickable(19, 41));
export const hockeystick = doodad(n('hockeystick'), sprites.wepmel$blunt_hockeystick, 0, 0, 0, mixPickable(9, 36));
export const pan = doodad(n('pan'), sprites.wepmel$blunt_pan, 0, 0, 0, mixPickable(15, 40));
export const pan1 = doodad(n('pan1'), sprites.furnitureKitchen_pan1, 9, 27, 0, mixPickable(18, 64), mixFlags(EntityFlags.StaticY));
export const pan2 = doodad(n('pan2'), sprites.furnitureKitchen_pan2, 9, 27, 0, mixPickable(25, 64), mixFlags(EntityFlags.StaticY));
export const sledgehammer = doodad(n('sledgehammer'), sprites.wepmel$blunt_sledgehammer, 0, 0, 0, mixPickable(14, 36));
export const wrench = doodad(n('wrench'), sprites.wepmel$blunt_wrench, 0, 0, 0, mixPickable(18, 40));
export const ripper = registerMix(n('ripper'), mixAnimation(sprites.wepmel_ripper, 24, 0, 0), mixPickable(9, 38));
const electroProdFrames = [ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40];
export const electroProd = registerMix(n('electroProd'),
	mixAnimation(sprites.wepmel_electroprod, 24, 13, 2, { animations: [electroProdFrames], lightSprite: sprites.light_electroprod }),
	mixLight(0x0d334aff, 6, -1, 100, 50),
	mixPickable(25, 40));
export const scythe = doodad(n('scythe'), sprites.wepmel$sharp_scythe, 19, 18, 0, mixPickable(23, 58));
export const scytheProp = doodad(n('scytheProp'), sprites.wepmel$decorations_scytheProp, 10, 38, 0);
export const scytheProp2 = doodad(n('scytheProp2'), sprites.wepmel$decorations_scytheProp2, 22, 30, 0, mixOrder(2));
//stable workshop
export const deadSpritebotHeadTall = doodad(n('deadSpritebotHeadTall'), sprites.halloween2_spritebothead, 11, 67, 0, mixOrder(1));
export const deadSpritebotHeadTall2 = doodad(n('deadSpritebotHeadTall2'), sprites.halloween2_spritebothead, 11, 40, 0, mixOrder(1));
export const blowtorchTall2 = doodad(n('blowtorchTall2'), sprites.mischeld1_blowtorch, 14, 21, 0, mixOrder(1));
export const crowbarTall = doodad(n('crowbarTall'), sprites.wepmel$blunt_crowbar, 9, 16, 0, mixOrder(1));
export const board1Tall = doodad(n('board1Tall'), sprites.wepmel$blunt_board1, 10, 28, 0, mixOrder(3));
export const board1Tall2 = doodad(n('board1Tall2'), sprites.wepmel$blunt_board1, 8, 31, 0, mixOrder(2));
export const board1Tall3 = doodad(n('board1Tall3'), sprites.wepmel$blunt_board1, 6, 34, 0, mixOrder(1));
export const gunsmithRifleFlippedTall = doodad(n('gunsmithRifleFlippedTall'), sprites.gunsmith_rifleFlipped, 20, 26, 0, mixOrder(1));
export const wrenchTall = doodad(n('wrenchTall'), sprites.wepmel$blunt_wrench, 0, 8, 0, mixOrder(1));
export const screwdriverProp = doodad(n('screwdriverProp'), sprites.wepmel$decorations_screwdriverProp, 9, 0, 0, mixOrder(1));
export const screwdriverPropFlippedTall = doodad(n('screwdriverPropFlippedTall'), sprites.wepmel$decorations_screwdriverPropFlipped, 8, 15, 0, mixOrder(1));
export const baseballbat1Tall = doodad(n('baseballbat1Tall'), sprites.wepmel$blunt_baseballbat1, 12, 55, 0, mixOrder(1));
//stable kitchen
export const mreTall = doodad(n('mreTall'), sprites.food3_mreheld, 5, 37, 0, mixOrder(1));
export const drinksStellar = doodad(n('drinksStellar'), sprites.drinksTall_stellar1, 17, 67, 0, mixOrder(1));
export const drinksStellar2 = doodad(n('drinksStellar2'), sprites.drinksTall_stellar2, 17, 70, 0, mixOrder(1));
export const fruitStellar = doodad(n('fruitStellar'), sprites.foodFruit_stellar1, 19, 60, 0, mixOrder(1));
export const wpnMeleeUniqueKrivbekhavi = doodad(n('wpn_melee_unique_krivbekhavi'), sprites.wepmel$sharp_grippa_looted, 9, 2, 0, mixPickable(27, 42),  mixLightSprite(sprites.light_grippa_looted, 0x3cfe43ff, 9, 2));

export const wpnNPCGrippa = doodad(n('wpn_melee_npc_grippa'), sprites.grippa, 17, 3, 0, mixPickable(35, 38), mixLightSprite(sprites.light_grippa, 0x3cfe43ff, 17, 4));
export const wpnNPCGhoulbite = registerMix(n('wpn_melee_npc_ghoulbite'));
export const wpnNPCXmasTree = doodad(n('wpn_melee_npc_xmas_tree'), sprites.xmasTreeTiny_weapon, 0, 0, 0, mixPickable(-12, 32), mixLightSprite(sprites.light_xmasTreeTiny_weapon, 0x3cfe43ff, 0, 0), mixLight(0xe6d33afa, -19, -13, 130, 90));
export const wpnNPCXmasTreeBig = doodad(n('wpn_melee_npc_xmas_tree_big'), sprites.xmasTreeTiny_weapon, 0, 0, 0, mixPickable(-12, 32), mixLight(0xe6d33afa, 24, 15, 320, 190));
export const wpn999 = doodad(n('wpn999'), sprites.admin_banhammer, 0, 0, 0,	mixPickable(8, 31), mixLight(0xef0000fa, -17, -13, 100, 130));

export const meleeBotGr = doodad(n('meleeBotGr'), sprites.wepmel_bottle_green, 6, 5, 0, mixPickable(27, 44));
export const meleeBotGrSh = doodad(n('meleeBotGrSh'), sprites.wepmel_bottle_greenshattered, 6, 5, 0, mixPickable(27, 44));
export const meleeBotBr = doodad(n('meleeBotBr'), sprites.wepmel_bottle_brown, 6, 5, 0, mixPickable(27, 44));
export const meleeBotBrSh = doodad(n('meleeBotBrSh'), sprites.wepmel_bottle_brownshattered, 6, 5, 0, mixPickable(27, 44));
export const meleeBotWh = doodad(n('meleeBotWh'), sprites.wepmel_bottle_whiskey, 5, 5, 0, mixPickable(28, 44));
export const meleeBotWhSh = doodad(n('meleeBotWhSh'), sprites.wepmel_bottle_whiskeyshattered, 5, 6, 0, mixPickable(28, 44));
export const meleeBotEv = doodad(n('meleeBotEv'), sprites.wepmel_bottle_everclear, 7, 5, 0, mixPickable(27, 44));
export const meleeBotEvSh = doodad(n('meleeBotEvSh'), sprites.wepmel_bottle_everclearshattered, 7, 5, 0, mixPickable(27, 44));
export const meleeBotVod = doodad(n('meleeBotVod'), sprites.wepmel_bottle_vodka, 8, 4, 0, mixPickable(27, 44));
export const meleeBotVodSh = doodad(n('meleeBotVodSh'), sprites.wepmel_bottle_vodkashattered, 8, 4, 0, mixPickable(27, 44));

//secret
export const banhammer = doodad(n('banhammer'), sprites.admin_banhammer, 0, 0, 0,
	mixPickable(8, 31),
	mixLight(0xef0000fa, -17, -13, 100, 130));
export const nightvisionAdmin = doodad(n('nightvisionAdmin'), sprites.admin_nightvision, 0, 0, 0,
	mixPickable(25, 30),
	mixLight(0x00ff36fa, -11, -9, 250, 130));
export const pinkAdmin = doodad(n('pinkAdmin'), sprites.admin_pink, 0, 0, 0,
	mixPickable(24, 46),
	mixLight(0xff50abfa, -18, -6, 150, 60));
export const spritebotAdmin = doodad(n('spritebotAdmin'), sprites.admin_spritebot, 0, 0, 0,
	mixPickable(19, 20),
	mixLight(0x00ff36fa, -14, -20, 150, 90));

//xmas
export const baseballbatxmas = doodad(n('xmasbaseballbat'), sprites.wepmelxmas_baseballbat1, 0, 0, 0, mixPickable(14, 40));
export const xmascandystick1 = doodad(n('xmascandystick1'), sprites.wepmelxmas_candystick1, 0, 0, 0, mixPickable(17, 41));
export const xmascandystick2 = doodad(n('xmascandystick2'), sprites.wepmelxmas_candystick2, 0, 0, 0, mixPickable(17, 41));
export const xmasgolfclub = doodad(n('xmasgolfclub'), sprites.wepmelxmas_golfclub, 0, 0, 0, mixPickable(10, 38));
export const xmasknifeSpear = doodad(n('xmasknifespear'), sprites.wepmelxmas_knifespear, 0, 0, 0, mixPickable(-9, 39), mixLightSprite(sprites.light_xmas_knifespear, WHITE, 0, 0));
export const xmashockeystick = doodad(n('xmashockeystick'), sprites.wepmelxmas_hockeystick, 0, 0, 0, mixPickable(9, 36), mixLightSprite(sprites.light_xmas_hockeystick, WHITE, 0, 0));
export const xmasstopsign = doodad(n('xmasstopsign'), sprites.wepmelxmas_stopsign, 0, 0, 0, mixPickable(-10, 31), mixLightSprite(sprites.light_xmas_stopsign, WHITE, 0, 0));

export const newYearBanner = doodad(n('newYearBanner'), sprites.banners_newyear, 66, 66, 0, mixOrder(3));
export const newYearBannerSaloon = doodad(n('newYearBannerSaloon'), sprites.banners_newyear, 66, 53, 0, mixOrder(3));

export const halloweenBannerBats = doodad(n('halloweenBannerBats'), sprites.banners_haloBats, 66, 53, 0, mixOrder(3));
export const halloweenBannerBatsTall = doodad(n('halloweenBannerBatsTall'), sprites.banners_haloBats, 66, 66, 0, mixOrder(3));
export const halloweenBannerBloodwings = doodad(n('halloweenBannerBloodwings'), sprites.banners_haloBloodwings, 66, 53, 0, mixOrder(3));
export const halloweenBannerBloodwingsTall = doodad(n('halloweenBannerBloodwingsTall'), sprites.banners_haloBloodwings, 66, 66, 0, mixOrder(3));
export const halloweenBannerBloodwingsLow = doodad(n('halloweenBannerBloodwingsLow'), sprites.banners_haloBloodwings, 66, 48, 0, mixOrder(3));
export const halloweenBannerJackos = doodad(n('halloweenBannerJackos'), sprites.banners_haloJackos, 66, 53, 0, mixOrder(3));
export const halloweenBannerJackosTall = doodad(n('halloweenBannerJackosTall'), sprites.banners_haloJackos, 66, 66, 0, mixOrder(3));
export const halloweenBannerJackosLow = doodad(n('halloweenBannerJackosLow'), sprites.banners_haloJackos, 66, 20, 0, mixOrder(3));


//misc items
export const cigar1 = doodad(n('cigar1'), sprites.cigar1, 0, 0, 0, mixPickable(24, 41), mixFlags(EntityFlags.Usable));

export const cigar2 = registerMix(n('cigar2'),
	mixAnimation(sprites.cigar2, 10, 0, 0),
	mixPickable(22, 21),
	mixLightSprite(sprites.light_cigar2, 0x656565ff, -2, -20), mixFlags(EntityFlags.Usable));

export const cigar3 = doodad(n('cigar3'), sprites.cigar3, 0, 0, 0, mixPickable(25, 41));

//export const heldMedkit = doodad(n('heldMedkit'), sprites.misc6_medkitHeld, 0, 0, 0, mixPickable(26, 41));
export const heldMedkit1 = doodad(n('heldMedkit1'), sprites.misc6_medkitHeld1, 0, 0, 0, mixPickable(26, 41));
export const medkitGround1 = doodad(n('medkitGround1'), sprites.misc6_medkitGround1, 7, 2, 0, mixInteractAction(InteractAction.GiveMedkit1), mixInteract(-7, -2, 15, 16, 1));
export const medkitWall1 = doodad(n('medkitWall1'), sprites.misc6_medkitWall1, 7, 38, 0, mixInteractAction(InteractAction.GiveMedkit1), mixInteract(-7, -37, 15, 16, 1), mixOrder(1));

export const heldMedkit2 = doodad(n('heldMedkit2'), sprites.misc6_medkitHeld2, 0, 0, 0, mixPickable(26, 41));
export const medkitGround2 = doodad(n('medkitGround2'), sprites.misc6_medkitGround2, 7, 2, 0, mixInteractAction(InteractAction.GiveMedkit2), mixInteract(-7, -2, 15, 16, 1));
export const medkitWall2 = doodad(n('medkitWall2'), sprites.misc6_medkitWall2, 7, 38, 0, mixInteractAction(InteractAction.GiveMedkit2), mixInteract(-7, -37, 15, 16, 1), mixOrder(1));

export const medkitShelf1 = doodad(n('medkitShelf1'), sprites.misc6_medkitGround1, 7, 21, 0, mixInteractAction(InteractAction.GiveMedkit1), mixInteract(-7, -21, 15, 16, 1), mixOrder(1));

//chemlight
export const chemlightBlue = doodad(n('chemlightBlue'), sprites.chemlight_blue, 0, 0, 0,
	mixPickable(24, 41),
	mixLight(0x0062fffa, -7, 0, 150, 150));

export const chemlightGreen = doodad(n('chemlightGreen'), sprites.chemlight_green, 0, 0, 0,
	mixPickable(24, 41),
	mixLight(0x01f118fa, -7, 0, 150, 150));

export const chemlightRed = doodad(n('chemlightRed'), sprites.chemlight_red, 0, 0, 0,
	mixPickable(24, 41),
	mixLight(0xff2e00fa, -7, 0, 150, 150));

export const chemlightYellow = doodad(n('chemlightYellow'), sprites.chemlight_yellow, 0, 0, 0,
	mixPickable(24, 41),
	mixLight(0xffd700fa, -7, 0, 150, 150));

//flare
const flareLightSprite: AnimatedRenderable1 = {
	frames: sprites.flare_light.frames,
};

const flarePickable = mixPickable(12, 41);
const flareOffPickable = mixPickable(31, 43);

export const flare1 = registerMix(n('flare1'),
	mixAnimation(sprites.flare1, 12, 0, 0, { lightSprite: flareLightSprite }),
	mixLight(0xff0000ff, -5, 0, 130, 150),
	flarePickable);

export const flare2 = registerMix(n('flare2'),
	mixAnimation(sprites.flare2, 12, 0, 0, { lightSprite: flareLightSprite }),
	mixLight(0xff0000ff, -5, 0, 130, 150),
	flarePickable);

export const flareOff1 = collectable(n('flareOff1'), sprites.flareoff1, 0, flareOffPickable, mixFlags(EntityFlags.Usable));

export const flareOff2 = collectable(n('flareOff2'), sprites.flareoff2, 0, flareOffPickable, mixFlags(EntityFlags.Usable));

export const melee = [
	{ type: baseballbat.type, text: 'Melee: Baseballbat V1', textMobile: 'Baseballbat V1' },
	{ type: baseballbat1.type, text: 'Melee: Baseball Bat v2', textMobile: 'Baseball Bat v2' },
	{ type: baseballbat2.type, text: 'Melee: Baseball Bat v3', textMobile: 'Baseball Bat v3' },
	{ type: baton.type, text: 'Melee: Baton', textMobile: ' Baton' },
	//{ type: wepBottle.type, text: 'Melee: Bottle', textMobile: 'Bottle' },
	{ type: combatKnife.type, text: 'Melee: Combat Knife', textMobile: 'Combat Knife' },
	{ type: combatKnifeBlood.type, text: 'Melee: Combat Knife Blood', textMobile: 'Combat Knife Blood' },
	{ type: katana.type, text: 'Melee: Katana', textMobile: 'Katana' },
	{ type: knife.type, text: 'Melee: Knife', textMobile: 'Knife' },
	{ type: spear.type, text: 'Melee: Spear', textMobile: 'Spear' },
	{ type: knifeSpear.type, text: 'Melee: Knife-Spear', textMobile: 'Knife-Spear' },
	{ type: nukaSign.type, text: 'Melee: Nuka-Cola Sign', textMobile: 'Nuka Sign' },
	{ type: sparkleSign.type, text: 'Melee: Sparkle-Cola Sign', textMobile: 'Sparkle Sign' },
	{ type: stopsign.type, text: 'Melee: Stop Sign', textMobile: 'Stop Sign' },
	{ type: razor.type, text: 'Melee: Razor', textMobile: 'Razor' },
	{ type: board1.type, text: 'Melee: Board v1', textMobile: 'Board v1' },
	{ type: board2.type, text: 'Melee: Board v2', textMobile: 'Board v2' },
	{ type: machetev1.type, text: 'Melee: Machete v1', textMobile: 'Machete v1' },
	{ type: machetev2.type, text: 'Melee: Machete v2', textMobile: 'Machete v2' },
	{ type: cleaver.type, text: 'Melee: Cleaver', textMobile: 'Cleaver' },
	{ type: hatchet1.type, text: 'Melee: Hatchet v1', textMobile: 'Hatchet v1' },
	{ type: hatchet2.type, text: 'Melee: Hatchet v2', textMobile: 'Hatchet v2' },
	{ type: golfclub.type, text: 'Melee: Golf Club', textMobile: 'Golf Club' },
	{ type: hockeystick.type, text: 'Melee: Hockey Stick', textMobile: 'Hockey Stick' },
	{ type: pan.type, text: 'Melee: Pan v1', textMobile: 'Pan v1' },
	{ type: pan2.type, text: 'Melee: Pan v2', textMobile: 'Pan v2' },
	{ type: fireaxe.type, text: 'Melee: Fireaxe', textMobile: 'Fireaxe' },
	{ type: sledgehammer.type, text: 'Melee: Sledgehammer', textMobile: 'Sledgehammer' },
	{ type: wrench.type, text: 'Melee: Wrench', textMobile: 'Wrench' },
	{ type: ripper.type, text: 'Melee: Ripper', textMobile: 'Ripper' },
];

//barrel
const barrelCollider = mixColliderRounded(-16, -10, 30, 15, 5);
const barrelColliderBuried2 = mixColliderRounded(-16, 6, 30, 17, 5);
const barrelLight = 0x06ff0020;
const mixBarrelLight = mixLight(barrelLight, -1, 17, 110, 140);
export const barrelLightLeak1 = registerMix(n('barrelLightLeak1'), mixLight(0x06ff0020, 0, 0, 50, 30));

export const barrel = registerMix(n('barrel'),
	mixDraw(sprites.barrel_rad1, 13, 38, 0),
	mixLightSprite(sprites.light_barrel, 0xffff00ff, 13, 38), mixBarrelLight, barrelCollider);

export const barrelTall = registerMix(n('barrelTall'),
	mixDrawShadowless(sprites.barrel_rad1, 13, 61, 0),
	mixLightSprite(sprites.light_barrel, 0xffff00ff, 13, 61),
	mixLight(barrelLight, -1, 39, 110, 139),
	mixOrder(1), barrelCollider);

export const barrelburied1 = registerMix(n('barrelburied1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried1_rad1buried1, dx: 16, dy: 29, palette: 0 },
		winter: { sprite: sprites.barrel$buried1_rad1buried1, dx: 16, dy: 29, palette: 1 },
	}),
	mixLightSprite(sprites.light_barrelburied, 0xffff00ff, 16, 29),
	mixLight(barrelLight, -1, 15, 70, 75),
	barrelCollider);

export const barrelburied1red = registerMix(n('barrelburiedred'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 0 },
		winter: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 4 },
	}), barrelCollider);
export const barrelburied1blue = registerMix(n('barrelburiedblue'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 1 },
		winter: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 5 },
	}), barrelCollider);
export const barrelburied1khaki = registerMix(n('barrelburiedkhaki'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 2 },
		winter: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 6 },
	}), barrelCollider);
export const barrelburied1yellow = registerMix(n('barrelburiedyellow'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 3 },
		winter: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 7 },
	}), barrelCollider);

export const barrelburied2 = registerMix(n('barrelburied2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried2_buried2, dx: 16, dy: -2, palette: 0 },
		winter: { sprite: sprites.barrel$buried2_buried2winter, dx: 16, dy: -2, palette: 1 },
	}),
	mixLightSprite(sprites.light_barrelburied2, 0xffff00ff, 16, -2),
	mixLight(barrelLight, 0, -12, 70, 32),
	barrelColliderBuried2);

export const barrelburied2red = registerMix(n('barrelburied2red'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried2_buried2, dx: 16, dy: -2, palette: 0 },
		winter: { sprite: sprites.barrel$buried2_buried2winter, dx: 16, dy: -2, palette: 0 },
	}), barrelColliderBuried2);
export const barrelburied2blue = registerMix(n('barrelburied2blue'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried2_buried2, dx: 16, dy: -2, palette: 1 },
		winter: { sprite: sprites.barrel$buried2_buried2winter, dx: 16, dy: -2, palette: 0 },
	}), barrelColliderBuried2);
export const barrelburied2khaki = registerMix(n('barrelburied2khaki'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried2_buried2, dx: 16, dy: -2, palette: 2 },
		winter: { sprite: sprites.barrel$buried2_buried2winter, dx: 16, dy: -2, palette: 0 },
	}), barrelColliderBuried2);
export const barrelburied2yellow = registerMix(n('barrelburied2yellow'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried2_buried2, dx: 16, dy: -2, palette: 3 },
		winter: { sprite: sprites.barrel$buried2_buried2winter, dx: 16, dy: -2, palette: 0 },
	}), barrelColliderBuried2);

export const barrel2redleak1 = registerMix(n('barrel2redleak'),
	mixDraw(sprites.barrel_leak1, 18, 38, 0),
	mixLightSprite(sprites.light_barrel2redleak1, 0xffff00ff, 18, 38), mixColliderRounded(-14, -8, 30, 13, 5), mixBarrelLight);

export const barrelWake = registerMix(n('barrelWake'),
	mixAnimation(sprites.barrel_wake, WATER_FPS, 15, 10),
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const barrelWakeCave = registerMix(n('barrelWakeCave'),
	mixAnimation(sprites.barrel_wake_cave, WATER_FPS, 15, 10),
	mixFlags(EntityFlags.StaticY), mixOrder(1));

//export const barrel1red = registerMix(n('barrel1red'), 	mixDraw(sprites.barrel_barrel1red, 13, 38, 0), barrelCollider);
//export const barrel1blue = registerMix(n('barrel1blue'), 	mixDraw(sprites.barrel_barrel1blue, 13, 38, 0), barrelCollider);
//export const barrel1khaki = registerMix(n('barrel1khaki'), 	mixDraw(sprites.barrel_barrel1khaki, 13, 38, 0), barrelCollider);
//export const barrel1yellow = registerMix(n('barrel1yellow'), 	mixDraw(sprites.barrel_barrel1yellow, 13, 38, 0), barrelCollider);

export const barrel1red = doodad(n('barrel1red'), sprites.barrel_1, 13, 38, 0, barrelCollider);
export const barrel1blue = doodad(n('barrel1blue'), sprites.barrel_1, 13, 38, 1, barrelCollider);
export const barrel1khaki = doodad(n('barrel1khaki'), sprites.barrel_1, 13, 38, 2, barrelCollider);
export const barrel1yellow = doodad(n('barrel1yellow'), sprites.barrel_1, 13, 38, 3, barrelCollider);

export const barrel1redTall = registerMix(n('barrel1redTall'), mixDrawShadowless(sprites.barrel_1, 13, 61, 0), mixOrder(1));
export const barrel1blueTall = registerMix(n('barrel1blueTall'), mixDrawShadowless(sprites.barrel_1, 13, 61, 1), mixOrder(1));
export const barrel1khakiTall = registerMix(n('barrel1khakiTall'), mixDrawShadowless(sprites.barrel_1, 13, 61, 2), mixOrder(1));
export const barrel1yellowTall = registerMix(n('barrel1yellowTall'), mixDrawShadowless(sprites.barrel_1, 13, 61, 3), mixOrder(1));

export const barrel2red = doodad(n('barrel2red'), sprites.barrel_2, 13, 38, 0, barrelCollider);
export const barrel2blue = doodad(n('barrel2blue'), sprites.barrel_2, 13, 38, 1, barrelCollider);
export const barrel2khaki = doodad(n('barrel2khaki'), sprites.barrel_2, 13, 38, 2, barrelCollider);
export const barrel2yellow = doodad(n('barrel2yellow'), sprites.barrel_2, 13, 38, 3, barrelCollider);

const benchHCol = mixColliderRect(-44, -3, 83, 10, false, true);
const benchSideCol = mixColliderRect(-15, -64, 30, 65);
export const benchBack1 = doodad(n('benchBack1'), sprites.bench$back_back1, 37, 22, 0, benchHCol);
export const benchBack2 = doodad(n('benchBack2'), sprites.bench$back_back2, 37, 22, 0, benchHCol);
export const benchBack3 = doodad(n('benchBack3'), sprites.bench$back_back3, 37, 22, 0, benchHCol);
export const benchBack4 = doodad(n('benchBack4'), sprites.bench$back_back4, 37, 22, 0, benchHCol);
export const benchBack5 = doodad(n('benchBack5'), sprites.bench$back_back5, 37, 22, 0, benchHCol);
export const benchBack6 = doodad(n('benchBack6'), sprites.bench$back_back6, 37, 22, 0, benchHCol);
export const benchBack7 = doodad(n('benchBack7'), sprites.bench$back_back7, 37, 22, 0, benchHCol);

export const benchFront1 = doodad(n('benchFront1'), sprites.bench$front_front1, 37, 22, 0, benchHCol);
export const benchFront2 = doodad(n('benchFront2'), sprites.bench$front_front2, 37, 22, 0, benchHCol);
export const benchFront3 = doodad(n('benchFront3'), sprites.bench$front_front3, 37, 22, 0, benchHCol);
export const benchFront4 = doodad(n('benchFront4'), sprites.bench$front_front4, 37, 22, 0, benchHCol);
export const benchFront5 = doodad(n('benchFront5'), sprites.bench$front_front5, 37, 22, 0, benchHCol);
export const benchFront6 = doodad(n('benchFront6'), sprites.bench$front_front6, 37, 22, 0, benchHCol);
export const benchFront7 = doodad(n('benchFront7'), sprites.bench$front_front7, 37, 22, 0, benchHCol);

export const benchSeatH1 = doodad(n('benchSeatH1'), sprites.bench$seatH_seatH1, 36, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatH2 = doodad(n('benchSeatH2'), sprites.bench$seatH_seatH2, 36, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatH3 = doodad(n('benchSeatH3'), sprites.bench$seatH_seatH3, 36, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatH4 = doodad(n('benchSeatH4'), sprites.bench$seatH_seatH4, 36, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatH5 = doodad(n('benchSeatH5'), sprites.bench$seatH_seatH5, 36, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatH6 = doodad(n('benchSeatH6'), sprites.bench$seatH_seatH6, 36, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatH7 = doodad(n('benchSeatH7'), sprites.bench$seatH_seatH7, 36, 0, 0, mixFlags(EntityFlags.WalkableWater));

export const benchSeatV1 = doodad(n('benchSeatV1'), sprites.bench$seatV_seatV1, 12, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatV2 = doodad(n('benchSeatV2'), sprites.bench$seatV_seatV2, 12, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatV3 = doodad(n('benchSeatV3'), sprites.bench$seatV_seatV3, 12, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatV4 = doodad(n('benchSeatV4'), sprites.bench$seatV_seatV4, 12, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatV5 = doodad(n('benchSeatV5'), sprites.bench$seatV_seatV5, 12, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatV6 = doodad(n('benchSeatV6'), sprites.bench$seatV_seatV6, 12, 0, 0, mixFlags(EntityFlags.WalkableWater));
export const benchSeatV7 = doodad(n('benchSeatV7'), sprites.bench$seatV_seatV7, 12, 0, 0, mixFlags(EntityFlags.WalkableWater));

export const benchSideLeft1 = doodad(n('benchSideLeft1'), sprites.bench$side_left1, 7, 84, 0, benchSideCol);
export const benchSideLeft2 = doodad(n('benchSideLeft2'), sprites.bench$side_left2, 7, 84, 0, benchSideCol);
export const benchSideLeft3 = doodad(n('benchSideLeft3'), sprites.bench$side_left3, 7, 84, 0, benchSideCol);
export const benchSideLeft4 = doodad(n('benchSideLeft4'), sprites.bench$side_left4, 7, 84, 0, benchSideCol);
export const benchSideRight1 = doodad(n('benchSideRight1'), sprites.bench$side_right1, 8, 84, 0, benchSideCol);
export const benchSideRight2 = doodad(n('benchSideRight2'), sprites.bench$side_right2, 8, 84, 0, benchSideCol);
export const benchSideRight3 = doodad(n('benchSideRight3'), sprites.bench$side_right3, 8, 84, 0, benchSideCol);
export const benchSideRight4 = doodad(n('benchSideRight4'), sprites.bench$side_right3, 8, 84, 0, benchSideCol);


export const table1 = doodad(n('table-1'), sprites.table_1, 14, 9, 0, mixColliderRect(-18, 4, 37, 24));
export const table2 = doodad(n('table-2'), sprites.table_2, 24, 9, 0, mixColliderRect(-28, 4, 58, 48));
export const table3 = doodad(n('table-3'), sprites.table_3, 24, 21, 0, mixColliderRect(-23, -14, 45, 14));

export const table1wide = doodad(n('table1wide'), sprites.table_1wide, 24, 9, 0, mixColliderRect(-28, 4, 58, 24));
export const table2wide = doodad(n('table2wide'), sprites.table_2wide, 46, 9, 0, mixColliderRect(-50, 4, 100, 48));
export const table1long = doodad(n('table1long'), sprites.table_1long, 14, 9, 0, mixColliderRect(-18, 4, 37, 48));
export const table2long = doodad(n('table2long'), sprites.table_2long, 24, 9, 0, mixColliderRect(-28, 4, 58, 94));

export const bedroll = doodad(n('bedroll'), sprites.bedroll_1, 11, 7, 0, mixColliderRect(-11, 1, 25, 35));
export const bedrollopen = doodad(n('bedrollopen'), sprites.bedroll_2, 34, -2, 0);

export const stool1 = doodad(n('stool1'), sprites.misc1_stool, 14, -3, 0);
export const stool2 = doodad(n('stool2'), sprites.misc1_stool2, 11, 3, 0);

export const sofa1 = doodad(n('sofa1'), sprites.sofa_sofa, 27, 32, 0,
	mixColliders(
		collider(-30, -10, 16, 40, true),
		collider(16, -10, 16, 40, true),
		collider(-13, -10, 28, 10, true),
	));

export const sofa2 = doodad(n('sofa2'), sprites.sofa_sofa2, 47, 32, 0,
	mixColliders(
		collider(-52, -10, 19, 40, true),
		collider(34, -10, 19, 40, true),
		collider(-32, -10, 65, 10, true),
	));

export const sofa3 = doodad(n('sofa3'), sprites.sofa_sofa3, 67, 32, 0,
	mixColliders(
		collider(-71, -10, 17, 40, true),
		collider(56, -10, 17, 40, true),
		collider(-53, -10, 108, 10, true),
	));

//export const winebarrel1 = doodad(n('winebarrel1'), sprites.winebarrel_1, 15, 28, 0, mixColliderRect(-15, -4, 30, 16));
//export const winebarrel2 = doodad(n('winebarrel2'), sprites.winebarrel_2, 25, 25, 0, mixColliderRect(-23, -6, 42, 12));

export const toaster = doodad(n('toaster'), sprites.misc1_toaster, 10, 13, 0, mixColliderRect(-10, 0, 20, 8));

const cabinetCollider = mixColliderRect(-34, -15, 69, 19);
export const cabinet1 = doodad(n('cabinet1'), sprites.cabinet_1, 26, 77, 0, cabinetCollider);
export const cabinet2 = doodad(n('cabinet2'), sprites.cabinet_2, 26, 77, 0, cabinetCollider);
export const cabinet3 = doodad(n('cabinet3'), sprites.cabinet_3, 26, 77, 0, cabinetCollider);


export const medicalCabinet = doodad(n('medical-cabinet'), sprites.cabinet_medical1, 26, 58, 0, mixColliderRect(-30, -8, 66, 13));

export const cabinetoffice1tall = doodad(n('cabinetoffice1tall'), sprites.locker_cabinet1, 10, 44, 0, mixColliderRect(-9, 2, 19, 10));

export const table1metal = doodad(n('table-1-metal'), sprites.table_1metal, 14, 9, 0, mixColliderRect(-18, 4, 37, 23));
export const table1metalDouble = doodad(n('table1metalDouble'), sprites.table_1metalDouble, 25, 9, 0, mixColliderRect(-29, 4, 58, 23));
export const table2metal = doodad(n('table-2-metal'), sprites.table_2metal, 24, 10, 0, mixColliderRect(-27, 0, 56, 49));

export const table1metalstableonly = doodad(n('table-1-metalstableonly'), sprites.table_1metal, 0, 25, 0, mixColliderRect(-4, -9, 37, 23));
export const table1metalstableonlyDouble = doodad(n('table1metalstableonlyDouble'), sprites.table_1metalDouble, 25, 25, 0, mixColliderRect(-29, -9, 58, 23));

export const locker1metal = doodad(n('locker1metal'), sprites.locker_1, 10, 60, 0, mixColliderRect(-9, -9, 19, 10));
export const locker2metal = doodad(n('locker2metal'), sprites.locker_2, 10, 60, 0, mixColliderRect(-9, -9, 19, 10));
export const locker1metalside = doodad(n('locker1metalside'), sprites.locker_1side, 10, 64, 0, mixColliderRect(-9, -13, 19, 23));
export const locker1metalBack = doodad(n('locker1metalBack'), sprites.locker_back, 10, 60, 0, mixColliderRect(-9, -9, 19, 10));

const sinkCol = mixColliderRounded(-12, -4, 24, 8, 6);
const sinkSideCol = mixColliderRect(-15, 0, 30, 25);
const toiletCol = mixColliderRounded(-9, -8, 18, 8, 6);
const toiletSideCol = mixColliderRect(-21, 0, 20, 22);
const toiletSide2Col = mixColliderRect(0, 0, 20, 22);
const bathCol = mixColliderRect(-19, -4, 36, 46);
const bathColLayered = mixColliders(collider(-10, -19, 7, 18), collider(-10, 0, 49, 5), collider(34, -19, 5, 18));

export const toilet1 = doodad(n('toilet1'), sprites.misc3_toilet, 9, 22, 0, toiletCol);
export const sink1 = doodad(n('sink1'), sprites.misc3_sink, 14, 30, 0, sinkCol);
export const toilet1ruined = doodad(n('toilet1ruined'), sprites.misc3_toilet_ruined, 9, 22, 0, toiletCol);
export const sink1ruined = doodad(n('sink1ruined'), sprites.misc3_sink_ruined, 14, 30, 0, sinkCol);
export const sinkOld = doodad(n('sinkOld'), sprites.misc3_sink_old, 14, 30, 0, sinkCol);
export const toiletOld = doodad(n('toiletOld'), sprites.misc3_toilet_old, 9, 22, 0, toiletCol);

export const toiletRuinedSide = doodad(n('toiletRuinedSide'), sprites.misc3_toilet_ruined_side, 15, 19, 0, toiletSideCol);
export const toiletSide = doodad(n('toiletSide'), sprites.misc3_toilet_side, 15, 19, 0, toiletSideCol);
export const sinkRuinedSide = doodad(n('sinkRuinedSide'), sprites.misc3_sink_ruined_side, 9, 14, 0, sinkSideCol);
export const sinkSide = doodad(n('sinkSide'), sprites.misc3_sink_side, 9, 14, 0, sinkSideCol);
export const sinkOldSide = doodad(n('sinkOldSide'), sprites.misc3_sink_old_side, 9, 14, 0, sinkSideCol);
export const toiletOldSide = doodad(n('toiletOldSide'), sprites.misc3_toilet_old_side, 15, 19, 0, toiletSideCol);

export const toiletRuinedSide2 = doodad(n('toiletRuinedSide2'), sprites.misc3_toilet_ruined_side2, 15, 19, 0, toiletSide2Col);
export const toiletSide2 = doodad(n('toiletSide2'), sprites.misc3_toilet_side2, 15, 19, 0, toiletSide2Col);
export const sinkRuinedSide2 = doodad(n('sinkRuinedSide2'), sprites.misc3_sink_ruined_side2, 9, 14, 0, sinkSideCol);
export const sinkSide2 = doodad(n('sinkSide2'), sprites.misc3_sink_side2, 9, 14, 0, sinkSideCol);
export const sinkOldSide2 = doodad(n('sinkOldSide2'), sprites.misc3_sink_old_side2, 9, 14, 0, sinkSideCol);
export const toiletOldSide2 = doodad(n('toiletOldSide2'), sprites.misc3_toilet_old_side2, 15, 19, 0, toiletSide2Col);

export const bath = doodad(n('bath'), sprites.misc3_bath, 14, 30, 0, bathCol);
export const bathRuined = doodad(n('bathRuined'), sprites.misc3_bath_ruined, 14, 30, 0, bathCol);
export const bathOld = doodad(n('bathOld'), sprites.misc3_bath_old, 14, 30, 0, bathCol);

export const bathSide = doodad(n('bathSide'), sprites.misc3_bath_side_front, 14, 30, 0, mixChildrenDraw([
	{ drawMix: mixDraw(sprites.misc3_bath_side_behind, 14, 18), /* xOffset: 0, */ yOffset: -0.5, /* zOffset: 0*/ }, // Experimental
]), bathColLayered);
export const bathRuinedSide = doodad(n('bathRuinedSide'), sprites.misc3_bath_side_ruined_front, 14, 30, 0, mixChildrenDraw([
	{ drawMix: mixDraw(sprites.misc3_bath_side_ruined_behind, 14, 18), yOffset: -0.5},
]), bathColLayered);
export const bathOldSide = doodad(n('bathOldSide'), sprites.misc3_bath_side_old_front, 14, 30, 0, mixChildrenDraw([
	{ drawMix: mixDraw(sprites.misc3_bath_side_old_behind, 14, 18), yOffset: -0.5},
]), bathColLayered);

export const fridge1 = doodad(n('fridge1'), sprites.fridge_mediumold, 15, 52, 0, mixColliderRect(-18, -8, 36, 14));
export const fridge1clean = doodad(n('fridge1clean'), sprites.fridge_mediumclean, 15, 52, 0, mixColliderRect(-18, -8, 36, 14));
export const fridge2 = doodad(n('fridge2'), sprites.fridge_hugeold, 18, 61, 0, mixColliderRect(-21, -8, 42, 14));
export const fridge2clean = doodad(n('fridge2clean'), sprites.fridge_hugeclean, 18, 61, 0, mixColliderRect(-21, -8, 42, 14));

export const kuler = doodad(n('kuler'), sprites.kuler, 11, 53, 0, mixColliderRect(-17, -12, 34, 16), mixInteract(-10, -53, 20, 54, 1));

export const housedoor1 = doodad(n('housedoor1'), sprites.housedoor_1, 16, 65, 0);
export const housedoor2 = doodad(n('housedoor2'), sprites.housedoor_2, 16, 65, 0);
export const housedoor3 = doodad(n('housedoor3'), sprites.housedoor_3, 16, 65, 0);
export const housedoor4 = doodad(n('housedoor4'), sprites.housedoor_4, 16, 65, 0);
export const housedoor5 = doodad(n('housedoor5'), sprites.housedoor_5, 16, 65, 0);
export const housedoor6 = doodad(n('housedoor6'), sprites.housedoor_6, 16, 65, 0);
export const housedoor7 = doodad(n('housedoor7'), sprites.housedoor_7, 16, 65, 0);

export const housedoor1metal = doodad(n('housedoor1metal'), sprites.housedoor_1, 16, 65, 1);
export const housedoor2metal = doodad(n('housedoor2metal'), sprites.housedoor_2, 16, 65, 1);
export const housedoor3metal = doodad(n('housedoor3metal'), sprites.housedoor_3, 16, 65, 1);
export const housedoor4metal = doodad(n('housedoor4metal'), sprites.housedoor_4, 16, 65, 1);
export const housedoor5metal = doodad(n('housedoor5metal'), sprites.housedoor_5, 16, 65, 1);
export const housedoor6metal = doodad(n('housedoor6metal'), sprites.housedoor_6, 16, 65, 1);
export const housedoor7metal = doodad(n('housedoor7metal'), sprites.housedoor_7, 16, 65, 1);

export const housedoor1Saloon = doodad(n('housedoor1Saloon'), sprites.housedoor_1, 16, 65, 2);
export const housedoor2Saloon = doodad(n('housedoor2Saloon'), sprites.housedoor_2, 16, 65, 2);
export const housedoor3Saloon = doodad(n('housedoor3Saloon'), sprites.housedoor_3, 16, 65, 2);
export const housedoor4Saloon = doodad(n('housedoor4Saloon'), sprites.housedoor_4, 16, 65, 2);
export const housedoor5Saloon = doodad(n('housedoor5Saloon'), sprites.housedoor_5, 16, 65, 2);
export const housedoor6Saloon = doodad(n('housedoor6Saloon'), sprites.housedoor_6, 16, 65, 2);
export const housedoor7Saloon = doodad(n('housedoor7Saloon'), sprites.housedoor_7, 16, 65, 2);

export const housedoor1Woodboards1 = doodad(n('housedoor1Woodboards1'), sprites.housedoor_1, 16, 65, 3);
export const housedoor2Woodboards1 = doodad(n('housedoor2Woodboards1'), sprites.housedoor_2, 16, 65, 3);
export const housedoor3Woodboards1 = doodad(n('housedoor3Woodboards1'), sprites.housedoor_3, 16, 65, 3);
export const housedoor4Woodboards1 = doodad(n('housedoor4Woodboards1'), sprites.housedoor_4, 16, 65, 3);
export const housedoor5Woodboards1 = doodad(n('housedoor5Woodboards1'), sprites.housedoor_5, 16, 65, 3);
export const housedoor6Woodboards1 = doodad(n('housedoor6Woodboards1'), sprites.housedoor_6, 16, 65, 3);
export const housedoor7Woodboards1 = doodad(n('housedoor7Woodboards1'), sprites.housedoor_7, 16, 65, 3);

export const housedoor1Woodboards2 = doodad(n('housedoor1Woodboards2'), sprites.housedoor_1, 16, 65, 4);
export const housedoor2Woodboards2 = doodad(n('housedoor2Woodboards2'), sprites.housedoor_2, 16, 65, 4);
export const housedoor3Woodboards2 = doodad(n('housedoor3Woodboards2'), sprites.housedoor_3, 16, 65, 4);
export const housedoor4Woodboards2 = doodad(n('housedoor4Woodboards2'), sprites.housedoor_4, 16, 65, 4);
export const housedoor5Woodboards2 = doodad(n('housedoor5Woodboards2'), sprites.housedoor_5, 16, 65, 4);
export const housedoor6Woodboards2 = doodad(n('housedoor6Woodboards2'), sprites.housedoor_6, 16, 65, 4);
export const housedoor7Woodboards2 = doodad(n('housedoor7Woodboards2'), sprites.housedoor_7, 16, 65, 4);

export const housedoorV = doodad(n('housedoorV'), sprites.housedoor_vertical, 3, 87, 0);
export const housedoorVmetal = doodad(n('housedoorVmetal'), sprites.housedoor_vertical, 3, 87, 1);
export const housedoorVSaloon = doodad(n('housedoorVSaloon'), sprites.housedoor_vertical, 3, 87, 2);
export const housedoorVWoodboards1 = doodad(n('housedoorVWoodboards1'), sprites.housedoor_vertical, 3, 87, 3);
export const housedoorVWoodboards2 = doodad(n('housedoorVWoodboards2'), sprites.housedoor_vertical, 3, 87, 4);

export const testobject1 = doodad(n('testobject1'), sprites.dev_roundedtesting, 0, 0, 0, mixColliderRounded(0, 0, 9, 9, 1));
export const testobject2 = doodad(n('testobject2'), sprites.dev_roundedtesting, 0, 0, 0, mixColliderRounded(0, 0, 9, 9, 2));
export const testobject3 = doodad(n('testobject3'), sprites.dev_roundedtesting, 0, 0, 0, mixColliderRounded(0, 0, 9, 9, 3));
export const testobject4 = doodad(n('testobject4'), sprites.dev_roundedtesting, 0, 0, 0, mixColliderRounded(0, 0, 9, 9, 5));
export const testobject5 = doodad(n('testobject5'), sprites.dev_roundedtesting, 0, 0, 0, mixColliderRounded(0, 0, 9, 9, 6));
export const testobject6 = doodad(n('testobject6'), sprites.dev_roundedtesting, 0, 0, 0, mixColliderRounded(0, 0, 9, 9, 7));


//utility poles
export const utilitypoleBase1 = doodad(n('utilitypoleBase1'), sprites.utility_base1, 4, 145, 0, mixColliderRounded(-7, 0, 15, 10, 4));
export const utilitypoleBase2 = doodad(n('utilitypoleBase2'), sprites.utility_base2, 4, 145, 0, mixColliderRounded(-7, 0, 15, 10, 4));
export const utilitypoleBaseLong1 = doodad(n('utilitypoleBaseLong1'), sprites.utility_baseLong1, 4, 220, 0, mixColliderRounded(-7, -5, 15, 10, 4));
export const utilitypoleBaseLong2 = doodad(n('utilitypoleBaseLong2'), sprites.utility_baseLong2, 4, 220, 0, mixColliderRounded(-7, -5, 15, 10, 4));
export const utilitypoleElectro = doodad(n('utilitypoleElectro'), sprites.utility_electro, 30, 206, 0, mixOrder(1));
export const utilitypoleMega = doodad(n('utilitypoleMega'), sprites.utility_megaphone, 19, 117, 0, mixFlags(EntityFlags.Critter), mixOrder(4));

export const utilitypoleElectroShadow = registerMix(n('utilitypoleElectroShadow'), mixDrawShadow(sprites.utility_electroshadow, -2, -10, CLOUD_SHADOW_COLOR), mixFlags(EntityFlags.StaticY | EntityFlags.Decal));
export const utilitypoleMegaShadow = registerMix(n('utilitypoleMegaShadow'), mixDrawShadow(sprites.utility_megaphoneshadow, 0, -8, CLOUD_SHADOW_COLOR), mixFlags(EntityFlags.StaticY | EntityFlags.Decal));
export const utilitypoleLampShadow = registerMix(n('utilitypoleLampShadow'), mixDrawShadow(sprites.utility_lampshadow, 0, -8, CLOUD_SHADOW_COLOR), mixFlags(EntityFlags.StaticY | EntityFlags.Decal | EntityFlags.OnOff));
//aaaa
export const utilitypoleLamp = registerMix(n('utilitypoleLamp'),
	mixDraw(sprites.utility_lamp, 7, 98, 0), mixOrder(2));

export const utilitypoleLampLit = registerMix(n('utilitypoleLampLit'),
	mixDraw(sprites.utility_lamp, 7, 98, 0),
	mixLightSprite(sprites.light_lamp, 0xffffd2ff, 7, 98),
	mixLight(0xffffd2ff, 0, -30, 250, 250),
	mixOrder(2));

export const polebroken = doodad(n('polebroken'), sprites.utility_broken,31, 111, 0, mixColliderRounded(-29, -2, 53, 7, 4));

export const utilityWire1 = doodad(n('utilityWire1'), sprites.wires_utility1, 215, 212, 0);
export const utilityWire2 = doodad(n('utilityWire2'), sprites.wires_utility2, 215, 212, 0);
export const utilityWire3 = doodad(n('utilityWire3'), sprites.wires_utility3, 69, 188, 0, mixOrder(1));
export const utilityWire4 = doodad(n('utilityWire4'), sprites.wires_utility4, 11, 189, 0, mixOrder(1));
export const utilityWiredown = doodad(n('utilityWiredown'), sprites.wires_utility_down, 1, 299, 0);
export const utilityWiredownfix = doodad(n('utilityWiredownfix'), sprites.wires_utility_down, 1, 0, 0);

export const utilityWireHouse = doodad(n('utilityWireHouse'), sprites.wires_partyhouse, 0, 220, 0, mixOrder(5));
export const utilityWireHouse2 = registerMix(n('utilityWireHouse2'), mixDrawShadow(sprites.wires_partyhouse2, 0, -6, CLOUD_SHADOW_COLOR), mixFlags(EntityFlags.StaticY | EntityFlags.Decal));

const wireSprite1 = sprites.wires_utility1_shadow.shadow;
const wireSprite2 = sprites.wires_utility2_shadow.shadow;

export const utilityWireShadow1 = registerMix(n('utilityWireShadow1'),
	mixDrawShadow(sprites.wires_utility1_shadow, Math.floor(wireSprite1.w / 2), wireSprite1.h - 1, CLOUD_SHADOW_COLOR),
	mixFlags(EntityFlags.StaticY | EntityFlags.Decal));

export const utilityWireShadow2 = registerMix(n('utilityWireShadow2'),
	mixDrawShadow(sprites.wires_utility2_shadow, Math.floor(wireSprite2.w / 2), -18, CLOUD_SHADOW_COLOR),
	mixFlags(EntityFlags.StaticY | EntityFlags.Decal));

export const utilityWireShadow3 = registerMix(n('utilityWireShadow3'),
	mixDrawShadow(sprites.wires_utility_down_shadow, 0, -6, CLOUD_SHADOW_COLOR),
	mixFlags(EntityFlags.StaticY | EntityFlags.Decal));

export const powergenerator1 = doodad(n('powergenerator1'), sprites.misc5_powergenerator, 17, 28, 0, mixColliderRect(-20, -10, 40, 19));

export const wallMap = doodad(n('wall-map'), sprites.wall_map, 20, 51, 0, mixLightSprite(sprites.light_map, WHITE, 15, 44), mixFlags(EntityFlags.StaticY));

export const crate1A = doodad(n('crate-1a'), sprites.crate_1, 16, 45, 0, mixColliderRect(-15, -20, 30, 20), mixFlags(EntityFlags.Interactive), base => base.interactRange = 5);
export const crate1B = doodad(n('crate-1b'), sprites.crate_1, 16, 45, 1, mixColliderRect(-15, -20, 30, 20));
export const crate1ATall = doodad(n('crate-1a-tall'), sprites.crate_1, 16, 45 + 35, 0, mixColliderRect(-15, -20 - 25, 30, 20));
export const crate1ATall2 = doodad(n('crate-1a-tall2'), sprites.crate_1, 16, 75, 0, mixOrder(1));
export const crate1ATall3 = doodad(n('crate-1a-tall3'), sprites.crate_1, 16, 68, 0, mixOrder(1));
export const crate1BTall = doodad(n('crate-1b-tall'), sprites.crate_1, 16, 45 + 35, 1, mixColliderRect(-15, -20 - 25, 30, 20));
export const crate1BTall2 = doodad(n('crate-1b-tall2'), sprites.crate_1, 16, 75, 1, mixOrder(1));
export const crate1BTall3 = doodad(n('crate-1b-tall3'), sprites.crate_1, 16, 68, 1, mixOrder(1));
export const crate2A = doodad(n('crate-2a'), sprites.crate_2, 15, 23, 0, mixColliderRect(-14, -14, 29, 14));
export const crate2B = doodad(n('crate-2b'), sprites.crate_2, 15, 23, 1, mixColliderRect(-14, -14, 29, 14));
export const crate3A = doodad(n('crate-3a'), sprites.crate_3, 15, 23, 0, mixColliderRect(-14, -14, 29, 14));
export const crate3B = doodad(n('crate-3b'), sprites.crate_3, 15, 23, 1, mixColliderRect(-14, -14, 29, 14));
export const crate3ATall = registerMix(n('crate-3aTall'), mixDrawShadowless(sprites.crate_3, 15, 34, 0), mixOrder(1));
export const crate3BTall = registerMix(n('crate-3bTall'), mixDrawShadowless(sprites.crate_3, 15, 34, 1), mixOrder(1));
export const crate3ATall2 = doodad(n('crate-3aTall2'), sprites.crate_3, 15, 54, 0, mixOrder(1));
export const crate3BTall2 = doodad(n('crate-3bTall2'), sprites.crate_3, 15, 54, 1, mixOrder(1));
export const crate3ASide = doodad(n('crate3ASide'), sprites.crate_3side, 9, 32, 0, mixColliderRect(-16, -22, 34, 22));
export const crate3BSide = doodad(n('crate3BSide'), sprites.crate_3side, 9, 32, 1, mixColliderRect(-16, -22, 34, 22));
export const crate3ASideTall = registerMix(n('crate3ASideTall'), mixDrawShadowless(sprites.crate_3side, 9, 41, 0), mixOrder(1));
export const crate3BSideTall = registerMix(n('crate3BSideTall'), mixDrawShadowless(sprites.crate_3side, 9, 41, 1), mixOrder(1));

export const crateXmasWeapons = doodad(n('crateXmasWeapons'), sprites.crate_bigopenxmas, 18, 61, 0, mixLightSprite(sprites.bigopenxmas_lights, WHITE, 18, 61), mixColliderRect(-15, -20, 30, 20), mixFlags(EntityFlags.Interactive), base => base.interactRange = 5);

export const crate2ATall = registerMix(n('crate-2aTall'), mixDrawShadowless(sprites.crate_2, 15, 31, 0), mixColliderRect(-14, -14, 29, 14), mixOrder(1));
export const crate2BTall = registerMix(n('crate-2bTall'), mixDrawShadowless(sprites.crate_2, 15, 31, 1), mixColliderRect(-14, -14, 29, 14), mixOrder(1));

export const crateCover1 = doodad(n('crateCover1'), sprites.crate_coverBig, 16, 46, 0, mixOrder(1));
export const crateCover2 = doodad(n('crateCover2'), sprites.crate_coverBig, 16, 46, 1, mixOrder(1));
export const crateCover3 = doodad(n('crateCover3'), sprites.crate_coverBig, 16, 46, 2, mixOrder(1));
export const crateCover4 = doodad(n('crateCover4'), sprites.crate_coverBig, 16, 46, 3, mixOrder(1));
export const crateCover1Tall = doodad(n('crateCover1Tall'), sprites.crate_coverBig, 16, 81, 0, mixOrder(1));
export const crateCover2Tall = doodad(n('crateCover2Tall'), sprites.crate_coverBig, 16, 81, 1, mixOrder(1));
export const crateCover3Tall = doodad(n('crateCover3Tall'), sprites.crate_coverBig, 16, 81, 2, mixOrder(1));
export const crateCover4Tall = doodad(n('crateCover4Tall'), sprites.crate_coverBig, 16, 81, 3, mixOrder(1));
export const crateCover4Tall2 = doodad(n('crateCover4Tall2'), sprites.crate_coverBig, 16, 76, 3, mixOrder(2));

export const crateEnclave = doodad(n('crateEnclave'), sprites.crate_enclave, 13, 23, 0, mixColliderRect(-14, -14, 34, 14));
export const crateEnclaveTall = doodad(n('crateEnclaveTall'), sprites.crate_enclave, 13, 31, 0, mixOrder(1));
export const crateEnclaveTall2 = doodad(n('crateEnclaveTall2'), sprites.crate_enclave, 13, 36, 0, mixOrder(1));

// walls

export type Walls = ReturnType<typeof createWalls>;

export const walls: (Walls | undefined)[] = [];
export const wallThickness = 5;
export const wallTypesEntities: Entity['type'][] = [];


function createWalls(baseName: string, spriteFull: ColorExtra[], spritesHalf: ColorExtra[], type: WallType) {
	function wall(name: string, index: number, ox: number, oy: number, oy2: number, ...other: MixinEntity[]) {
		return registerMix(name,
			mixDrawWall(spriteFull[index], spritesHalf[index], ox, oy, oy2),
			mixMinimap(0x503d45ff, rect(0, 0, 1, 1)),
			mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough),
			mixServerFlags(ServerFlags.DoNotSave),
			...other);
	}

	function wallShort(name: string, index: number, ox: number, _oy: number, oy2: number, ...other: MixinEntity[]) {
		return doodad(name, spritesHalf[index], ox, oy2, 0,
			mixMinimap(0x503d45ff, rect(0, 0, 1, 1)),
			mixFlags(EntityFlags.StaticY),
			mixServerFlags(ServerFlags.DoNotSave),
			...other);
	}

	const wallThickness = 8;
	const wallOffsetX = wallThickness / 2;
	const wallOffsetY = 18;
	const wallOffsetFullY = 81;
	const wallHCollider = mixColliderRect(-16, -6, 32, 6);
	const wallVCollider = mixColliderRect(-10, -15, 20, 30);

	const wallH = wall(
		n(`${baseName}-h`), 16, (32 - wallThickness) / 2, wallOffsetFullY, wallOffsetY, wallHCollider);

	const wallHShort = wallShort(
		n(`${baseName}-h-short`), 16, (32 - wallThickness) / 2, wallOffsetFullY, wallOffsetY, wallHCollider);

	const wallV = wall(
		n(`${baseName}-v`), 17, wallOffsetX, wallOffsetFullY + 3, wallOffsetY + 3, wallVCollider);

	const wallVShort = wallShort(
		n(`${baseName}-v-short`), 17, wallOffsetX, wallOffsetFullY + 3, wallOffsetY + 3, wallVCollider);

	const wallCutL = doodad(
		n(`${baseName}-cut-l`), spriteFull[18], (32 - wallThickness) / 2, wallOffsetFullY, 0,
		wallHCollider,
		mixFlags(EntityFlags.StaticY),
		mixServerFlags(ServerFlags.DoNotSave));

	const wallCutR = doodad(
		n(`${baseName}-cut-r`), spriteFull[19], (32 - wallThickness) / 2, wallOffsetFullY, 0,
		wallHCollider,
		mixFlags(EntityFlags.StaticY),
		mixServerFlags(ServerFlags.DoNotSave));

	const wallCorners = [
		// top right bottom left
		wall(n(`${baseName}-00`), 0, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 0 0
		wall(n(`${baseName}-01`), 1, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 0 1
		wall(n(`${baseName}-02`), 2, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 1 0
		wall(n(`${baseName}-03`), 3, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 1 1
		wall(n(`${baseName}-04`), 4, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 0 0
		wall(n(`${baseName}-05`), 5, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 0 1
		wall(n(`${baseName}-06`), 6, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 1 0
		wall(n(`${baseName}-07`), 7, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 1 1
		wall(n(`${baseName}-08`), 8, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 0 0
		wall(n(`${baseName}-09`), 9, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 0 1
		wall(n(`${baseName}-10`), 10, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 1 0
		wall(n(`${baseName}-11`), 11, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 1 1
		wall(n(`${baseName}-12`), 12, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 0 0
		wall(n(`${baseName}-13`), 13, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 0 1
		wall(n(`${baseName}-14`), 14, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 1 0
		wall(n(`${baseName}-15`), 15, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 1 1
	];

	const wallCornersShort = [
		// top right bottom left
		wallShort(n(`${baseName}-00-short`), 0, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 0 0
		wallShort(n(`${baseName}-01-short`), 1, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 0 1
		wallShort(n(`${baseName}-02-short`), 2, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 1 0
		wallShort(n(`${baseName}-03-short`), 3, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 1 1
		wallShort(n(`${baseName}-04-short`), 4, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 0 0
		wallShort(n(`${baseName}-05-short`), 5, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 0 1
		wallShort(n(`${baseName}-06-short`), 6, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 1 0
		wallShort(n(`${baseName}-07-short`), 7, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 1 1
		wallShort(n(`${baseName}-08-short`), 8, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 0 0
		wallShort(n(`${baseName}-09-short`), 9, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 0 1
		wallShort(n(`${baseName}-10-short`), 10, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 1 0
		wallShort(n(`${baseName}-11-short`), 11, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 1 1
		wallShort(n(`${baseName}-12-short`), 12, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 0 0
		wallShort(n(`${baseName}-13-short`), 13, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 0 1
		wallShort(n(`${baseName}-14-short`), 14, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 1 0
		wallShort(n(`${baseName}-15-short`), 15, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 1 1
	];
	const wallTypes: Entity['type'][] = [];

	const containsWallType = (wallType: Entity['type']): boolean => {
		return wallTypes.includes(wallType);
	};
	const isXAxis = (wallType: Entity['type']): boolean => {
		const hWalls = [wallH.type, wallHShort.type, wallCutL.type, wallCutR.type];
		return hWalls.includes(wallType);
	};
	const isYAxis = (wallType: Entity['type']): boolean => {
		const vWalls = [wallV.type, wallVShort.type];
		return vWalls.includes(wallType);
	};


	const addWallType = (type: Entity['type']) => {
		wallTypes.push(type);

		if (!wallTypesEntities.includes(type)) {
			wallTypesEntities.push(type);
		} else {
			DEVELOPMENT && console.error(`Wall type ${type} has already been added to other Wall object this can cause issues!`);
		}
	};
	addWallType(wallVShort.type);
	addWallType(wallHShort.type);
	addWallType(wallCutL.type);
	addWallType(wallCutR.type);
	addWallType(wallH.type);
	addWallType(wallV.type);
	for (const corner of wallCorners) {
		addWallType(corner.type);
	}
	for (const cornerShort of wallCornersShort) {
		addWallType(cornerShort.type);

	}

	const that = {
		wallH, wallHShort, wallV, wallVShort,
		wallCutL, wallCutR, wallCorners, wallCornersShort,
		spriteFull, spritesHalf, containsWallType, type, isXAxis, isYAxis, name: baseName };

	if (walls[type]) {
		DEVELOPMENT && console.error('Trying to add already existing wall!');
	} else {
		walls[type] = that;
	}

	return that;
}

export const woodenWalls = createWalls('wall', sprites.wall_wood_full, sprites.wall_wood_half, WallType.Wood);
export const stoneWalls = createWalls('wall-stone', sprites.wall_stone_full, sprites.wall_stone_half, WallType.Stone);
export const saloonWalls = createWalls('wall-saloon', sprites.wall_saloon_full, sprites.wall_saloon_half, WallType.Saloon);
//export const metalWalls = createWalls('wall-metal', sprites.wall_metal_full, sprites.wall_metal_half, WallType.Metal);
export const interiorWalls = createWalls('wall-interior', sprites.wall_interior_full, sprites.wall_interior_half, WallType.Interior);
export const interiorWalls2 = createWalls('wall-interior2', sprites.wall_interior2_full, sprites.wall_interior2_half, WallType.Interior2);
export const woodboardWalls = createWalls('wall-woodboards1', sprites.wall_woodboards1_full, sprites.wall_woodboards1_half, WallType.Woodboard);
export const woodboard2Walls = createWalls('wall-woodboards2', sprites.wall_woodboards2_full, sprites.wall_woodboards2_half, WallType.Woodboard2);
export const stableWalls = createWalls('wall-stable', sprites.wall_stable_full, sprites.wall_stable_half, WallType.Stable);
export const interiorWalls3 = createWalls('wall-interior3', sprites.wall_interior3_full, sprites.wall_interior3_half, WallType.Interior3);
export const rustyWalls = createWalls('wall-rusty', sprites.wall_rusty_full, sprites.wall_rusty_half, WallType.Rusty);
export const shelterWalls = createWalls('wall-shelter', sprites.wall_shelter_full, sprites.wall_shelter_half, WallType.Shelter);


//const rockMinimap = mixMinimap(0x78716aff, rect(0, 0, 1, 1));

export const rock1 = registerMix(n('rock1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_1, dx: 11, dy: 11, palette: 0 },
		winter: { sprite: sprites.rock_1, dx: 11, dy: 11, palette: 1 },
	}),
	mixColliderRounded(-14, -4, 27, 8, 3, false));


export const rock2 = registerMix(n('rock2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_2, dx: 9, dy: 5, palette: 0 },
		winter: { sprite: sprites.rock_2, dx: 9, dy: 5, palette: 1 },
	}));


export const rock3 = registerMix(n('rock3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_3, dx: 6, dy: 6, palette: 0 },
		winter: { sprite: sprites.rock_3, dx: 6, dy: 6, palette: 1 },
	}));

export const rock4 = registerMix(n('rock4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_4, dx: 13, dy: 15, palette: 0 },
		winter: { sprite: sprites.rock_4, dx: 13, dy: 15, palette: 1 },
	}),
	mixColliderRounded(-18, -6, 36, 9, 3, false));


export const rock5 = registerMix(n('rock5'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_5, dx: 13, dy: 17, palette: 0 },
		winter: { sprite: sprites.rock_5, dx: 13, dy: 17, palette: 1 },
	}),
	mixColliderRounded(-18, -6, 44, 9, 3, false));


export const rock6 = registerMix(n('rock6'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_6, dx: 10, dy: 14, palette: 0 },
		winter: { sprite: sprites.rock_6, dx: 10, dy: 14, palette: 1 },
	}),
	mixColliderRounded(-18, -6, 36, 9, 3, false));


export const rock7 = registerMix(n('rock7'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_7, dx: 21, dy: 38, palette: 0 },
		winter: { sprite: sprites.rock_7, dx: 21, dy: 38, palette: 1 },
	}),
	mixColliderRounded(-31, -18, 68, 22, 3));

export const rock1Cave = doodad(n('rock1Cave'), sprites.rock_1, 11, 11, 1, mixColliderRounded(-14, -4, 27, 8, 3, false));
export const rock2Cave = doodad(n('rock2Cave'), sprites.rock_2, 9, 8, 1);
export const rock3Cave = doodad(n('rock3Cave'), sprites.rock_3, 6, 8, 1);
export const rock4Cave = doodad(n('rock4Cave'), sprites.rock_4, 13, 15, 1, mixColliderRounded(-18, -6, 36, 9, 3, false));
export const rock5Cave = doodad(n('rock5Cave'), sprites.rock_5, 13, 17, 1, mixColliderRounded(-18, -6, 44, 9, 3, false));
export const rock6Cave = doodad(n('rock6Cave'), sprites.rock_6, 10, 14, 1, mixColliderRounded(-18, -6, 36, 9, 3, false));
export const rock7Cave = doodad(n('rock7Cave'), sprites.rock_7, 21, 38, 1, mixColliderRounded(-31, -18, 68, 22, 3));

// other

export const bomb1 = registerMix(n('bomb1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.misc2_bomb, dx: 29, dy: 76, palette: 0 },
		winter: { sprite: sprites.misc2_bomb, dx: 28, dy: 76, palette: 1 },
	}),
	mixColliderRounded(-30, -18, 60, 25, 2, true),
	mixFlags(EntityFlags.StaticY));

// water rocks

const waterRockFPS = WATER_FPS;

export const waterRock1 = registerMix(n('water-rock-1'),
	mixAnimation(sprites.water_rock_1, waterRockFPS, 10, 12,
		{ staticIceVariant: sprites.water_rock_winter_1 } ),
	mixColliderRounded(-12, -6, 25, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock2 = registerMix(n('water-rock-2'),
	mixAnimation(sprites.water_rock_2, waterRockFPS, 11, 8,
		{ staticIceVariant: sprites.water_rock_winter_2 } ),
	mixColliderRounded(-12, -5, 22, 8, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock3 = registerMix(n('water-rock-3'),
	mixAnimation(sprites.water_rock_3, waterRockFPS, 12, 9,
		{ staticIceVariant: sprites.water_rock_winter_3 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock4 = registerMix(n('water-rock-4'),
	mixAnimation(sprites.water_rock_4, waterRockFPS, 11, 12,
		{ staticIceVariant: sprites.water_rock_winter_4 } ),
	mixColliderRounded(-10, -4, 18, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock5 = registerMix(n('water-rock-5'),
	mixAnimation(sprites.water_rock_5, waterRockFPS, 11, 11,
		{ staticIceVariant: sprites.water_rock_winter_5 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock6 = registerMix(n('water-rock-6'),
	mixAnimation(sprites.water_rock_6, waterRockFPS, 13, 11,
		{ staticIceVariant: sprites.water_rock_winter_6 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock7 = registerMix(n('water-rock-7'),
	mixAnimation(sprites.water_rock_7, waterRockFPS, 10, 10,
		{ staticIceVariant: sprites.water_rock_winter_7 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock8 = registerMix(n('water-rock-8'),
	mixAnimation(sprites.water_rock_8, waterRockFPS, 11, 9,
		{ staticIceVariant: sprites.water_rock_winter_8 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock9 = registerMix(n('water-rock-9'),
	mixAnimation(sprites.water_rock_9, waterRockFPS, 10, 15,
		{ staticIceVariant: sprites.water_rock_winter_9 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock10 = registerMix(n('water-rock-10'),
	mixAnimation(sprites.water_rock_10, waterRockFPS, 10, 12,
		{ staticIceVariant: sprites.water_rock_winter_10 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock11 = registerMix(n('water-rock-11'),
	mixAnimation(sprites.water_rock_11, waterRockFPS, 10, 13,
		{ staticIceVariant: sprites.water_rock_winter_11 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

// stone wall (old)

export const stoneWallFull = doodad(n('stone-wall-full'), sprites.stone_wall_full, 38, 22, 0,
	mixColliderRect(-38, -4, 76, 6));

// stone wall

const stoneWallMinimapColor = 0x9b9977ff;
const stoneWallMinimapColorGray = 0x7f8886ff;

export const stoneWallPole1 = registerMix(n('stone-wall-pole-1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_pole1, dx: 7, dy: 20, palette: 0 },
		winter: { sprite: sprites.stone_wall_winter_pole1, dx: 8, dy: 21, palette: 0 },
	}),
	mixColliderRect(-7, -6, 14, 12, false),
	mixMinimap(stoneWallMinimapColor, rect(0, 0, 1, 1)),
	mixOrder(1));

export const stoneWallBeamH1 = registerMix(n('stone-wall-beam-h-1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_horizontal1, dx: 25, dy: 17, palette: 0 },
		winter: { sprite: sprites.stone_wall_winter_horizontal1, dx: 25, dy: 20, palette: 0 },
	}),
	mixColliderRect(-25, -6, 50, 12, false),
	mixMinimap(stoneWallMinimapColor, rect(0, 0, 2, 1)));

export const stoneWallBeamV1 = registerMix(n('stone-wall-beam-v-1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_vertical1, dx: 5, dy: 8, palette: 0 },
		winter: { sprite: sprites.stone_wall_winter_vertical1, dx: 5, dy: 8, palette: 0 },
	}),
	mixColliderRect(-7, 0, 14, 48, false),
	mixMinimap(stoneWallMinimapColor, rect(0, 0, 1, 2)),
	mixOrder(2));

export const stoneWallPole1gray = registerMix(n('stone-wall-pole-1gray'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_pole1, dx: 7, dy: 20, palette: 1 },
		winter: { sprite: sprites.stone_wall_winter_pole1, dx: 8, dy: 21, palette: 0 },
	}),
	mixColliderRect(-7, -6, 14, 12, false),
	mixMinimap(stoneWallMinimapColorGray, rect(0, 0, 1, 1)),
	mixOrder(1));

export const stoneWallBeamH1gray = registerMix(n('stone-wall-beam-h-1gray'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_horizontal1, dx: 25, dy: 17, palette: 1 },
		winter: { sprite: sprites.stone_wall_winter_horizontal1, dx: 25, dy: 20, palette: 0 },
	}),
	mixColliderRect(-25, -6, 50, 12, false),
	mixMinimap(stoneWallMinimapColorGray, rect(0, 0, 2, 1)));

export const stoneWallBeamH1gray2 = doodad(n('stone-wall-beam-h-1gray2'), sprites.stone_wall_horizontal2, 25, 17, 1,
	mixColliderRect(-25, -6, 50, 12, false));

export const stoneWallBeamV1gray = registerMix(n('stone-wall-beam-v-1gray'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_vertical1, dx: 5, dy: 8, palette: 1 },
		winter: { sprite: sprites.stone_wall_winter_vertical1, dx: 5, dy: 8, palette: 0 },
	}),
	mixColliderRect(-7, 0, 14, 48, false),
	mixMinimap(stoneWallMinimapColorGray, rect(0, 0, 1, 2)),
	mixOrder(2));

// wooden fence (modular)

const woodenFenceTall = false;
const woodenFenceMinimapColor = 0xac7146ff;
const woodenFenceMinimap = mixMinimap(woodenFenceMinimapColor, rect(0, 0, 1, 1));

function woodenFencePole(name: string, sprite: PaletteRenderable, spriteWinter: PaletteRenderable) {
	return registerMix(name,
		mixDrawSeasonal({
			summer: { sprite: sprite, dx: 4, dy: 25, palette: 0 },
			winter: { sprite: spriteWinter, dx: 4, dy: 26, palette: 0 },
		}),
		mixColliderRect(-4, -3, 8, 6, woodenFenceTall),
		woodenFenceMinimap);
}

function woodenFenceBeamH(name: string, sprite: PaletteRenderable, spriteWinter: PaletteRenderable) {
	return registerMix(name,
		mixDrawSeasonal({
			summer: { sprite: sprite, dx: 12, dy: 21, palette: 0 },
			winter: { sprite: spriteWinter, dx: 12, dy: 23, palette: 0 },
		}),
		mixColliderRect(-12, -3, 24, 6, woodenFenceTall),
		woodenFenceMinimap, mixOrder(1));
}

function woodenFenceBeamV(name: string, sprite: PaletteRenderable, spriteWinter: PaletteRenderable) {
	return registerMix(name,
		mixDrawSeasonal({
			summer: { sprite: sprite, dx: 2, dy: 18, palette: 0 },
			winter: { sprite: spriteWinter, dx: 2, dy: 18, palette: 0 },
		}),
		mixColliderRect(-4, 0, 8, 24, woodenFenceTall),
		woodenFenceMinimap,
		mixOrder(2));
}

export const devPoleYellow = doodad(n('devPoleYellow'), sprites.dev_pole, 3, 14, 0, mixLightSprite(sprites.light_dev_pole, YELLOW, 3, 14), mixFlags(EntityFlags.Debug));
export const devPoleRed = doodad(n('devPoleRed'), sprites.dev_pole, 3, 14, 1, mixLightSprite(sprites.light_dev_pole, RED, 3, 14), mixFlags(EntityFlags.Debug));
export const devPolePurple = doodad(n('devPolePurple'), sprites.dev_pole, 3, 14, 2, mixLightSprite(sprites.light_dev_pole, PURPLE, 3, 14), mixFlags(EntityFlags.Debug));
export const devPoleBlue = doodad(n('devPoleBlue'), sprites.dev_pole, 3, 14, 3, mixLightSprite(sprites.light_dev_pole, BLUE, 3, 14), mixFlags(EntityFlags.Debug));
export const devPoleGreen = doodad(n('devPoleGreen'), sprites.dev_pole, 3, 14, 4, mixLightSprite(sprites.light_dev_pole, GREEN, 3, 14), mixFlags(EntityFlags.Debug));

export const woodenFencePole1 = woodenFencePole(n('wooden-fence-pole-1'),
	sprites.wooden_fence_pole1, sprites.wooden_fence$winter_pole1);
export const woodenFencePole2 = woodenFencePole(n('wooden-fence-pole-2'),
	sprites.wooden_fence_pole2, sprites.wooden_fence$winter_pole2);
export const woodenFencePole3 = woodenFencePole(n('wooden-fence-pole-3'),
	sprites.wooden_fence_pole3, sprites.wooden_fence$winter_pole3);
export const woodenFencePole4 = woodenFencePole(n('wooden-fence-pole-4'),
	sprites.wooden_fence_pole4, sprites.wooden_fence$winter_pole4);
export const woodenFencePole5 = woodenFencePole(n('wooden-fence-pole-5'),
	sprites.wooden_fence_pole5, sprites.wooden_fence$winter_pole5);

export const woodenFenceBeamH1 = woodenFenceBeamH(n('wooden-fence-beam-h-1'),
	sprites.wooden_fence_horizontal1, sprites.wooden_fence$winter_horizontal1);
export const woodenFenceBeamH2 = woodenFenceBeamH(n('wooden-fence-beam-h-2'),
	sprites.wooden_fence_horizontal2, sprites.wooden_fence$winter_horizontal2);
export const woodenFenceBeamH3 = woodenFenceBeamH(n('wooden-fence-beam-h-3'),
	sprites.wooden_fence_horizontal3, sprites.wooden_fence$winter_horizontal3);
export const woodenFenceBeamH4 = woodenFenceBeamH(n('wooden-fence-beam-h-4'),
	sprites.wooden_fence_horizontal4, sprites.wooden_fence$winter_horizontal4);
export const woodenFenceBeamH5 = woodenFenceBeamH(n('wooden-fence-beam-h-5'),
	sprites.wooden_fence_horizontal5, sprites.wooden_fence$winter_horizontal5);
export const woodenFenceBeamH6 = woodenFenceBeamH(n('wooden-fence-beam-h-6'),
	sprites.wooden_fence_horizontal6, sprites.wooden_fence$winter_horizontal6);

export const woodenFenceBeamV1 = woodenFenceBeamV(n('wooden-fence-beam-v-1'),
	sprites.wooden_fence_vertical1, sprites.wooden_fence$winter_vertical1);
export const woodenFenceBeamV2 = woodenFenceBeamV(n('wooden-fence-beam-v-2'),
	sprites.wooden_fence_vertical2, sprites.wooden_fence$winter_vertical2);
export const woodenFenceBeamV3 = woodenFenceBeamV(n('wooden-fence-beam-v-3'),
	sprites.wooden_fence_vertical3, sprites.wooden_fence$winter_vertical3);


export const fenceSmall1 = registerMix(n('fenceSmall1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_small1, dx: 43, dy: 26, palette: 0 },
		winter: { sprite: sprites.fence_small1winter, dx: 43, dy: 26, palette: 0 },
	}),
	mixColliderRect(-38, -2, 83, 4, false),
	mixMinimap(woodenFenceMinimapColor, rect(0, 0, 1, 1)),
	mixPickable(30, 62));
export const fenceSmall2 = registerMix(n('fenceSmall2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_small2, dx: 43, dy: 25, palette: 0 },
		winter: { sprite: sprites.fence_small2winter, dx: 43, dy: 26, palette: 0 },
	}),
	mixColliderRect(-38, -2, 83, 4, false),
	mixMinimap(woodenFenceMinimapColor, rect(0, 0, 1, 1)),
	mixPickable(30, 62));

export const fenceMedium1 = registerMix(n('fenceMedium1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_medium1, dx: 73, dy: 26, palette: 0 },
		winter: { sprite: sprites.fence_medium1winter, dx: 73, dy: 27, palette: 0 },
	}),
	mixColliderRect(-70, -2, 148, 4, false));
export const fenceMedium2 = registerMix(n('fenceMedium2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_medium2, dx: 73, dy: 26, palette: 0 },
		winter: { sprite: sprites.fence_medium2winter, dx: 73, dy: 27, palette: 0 },
	}),
	mixColliderRect(-70, -2, 148, 4, false));

export const fenceBig1 = registerMix(n('fenceBig1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_big1, dx: 104, dy: 26, palette: 0 },
		winter: { sprite: sprites.fence_big1winter, dx: 104, dy: 28, palette: 0 },
	}),
	mixColliderRect(-102, -2, 204, 4, false));
export const fenceBig2 = registerMix(n('fenceBig2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_big2, dx: 103, dy: 26, palette: 0 },
		winter: { sprite: sprites.fence_big2winter, dx: 103, dy: 27, palette: 0 },
	}),
	mixColliderRect(-102, -2, 204, 4, false));

// rain

const rainColor = 0xffffff77; // 48
export const RAIN_HEIGHT = 350;
export const rain = registerMix(n('rain'),
	mixAnimation(sprites.rain, 12, 16, 350, { color: rainColor }));

export const raindrop = registerMix(n('raindrop'),
	mixAnimation(sprites.raindrop, 12, 4, 0, { color: rainColor }));

export const weatherRain = registerMix(n('weather-rain'), mixDrawRain());

//original green fog color:
const fogColor = 0x9bc798b5;
//gray for for NIGHTMARE NIGHT HALLOWEEN:
//const fogColor = 0x3c3c3cb5;
//export const FOG_HEIGHT = 150;
export const FOG_WIDTH = 50;
export const fog = registerMix(n('fog'),
	mixAnimation(sprites.fog, 4, FOG_WIDTH, 350, {
		color: fogColor,
		repeat: false,
	}), mixFlags(EntityFlags.StaticY));

// dead

export const deadPony = registerMix(n('dead-pony'),
	mixDrawSeasonal({
		summer: { sprite: sprites.skull_skeletonStable, dx: 10, dy: 8, palette: 0 },
		christmas: { season: Season.Winter, sprite: sprites.skull_skeletonStable_xmas, dx: 10, dy: 15, palette: 0 },
		newYears: { season: Season.Winter, sprite: sprites.skull_skeletonStable_xmas, dx: 10, dy: 15, palette: 0 },
	}),
	mixColliderRounded(-10, -2, 52, 8, 5));

export const cruxi1 = registerMix(n('cruxi1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.skull_cruxi1, dx: 25, dy: 58, palette: 0 },
		winter: { sprite: sprites.skull_cruxi1_winter, dx: 25, dy: 58, palette: 0 },
		christmas: { season: Season.Winter, sprite: sprites.skull_cruxi1_xmas, dx: 25, dy: 58, palette: 0 },
		newYears: { season: Season.Winter, sprite: sprites.skull_cruxi1_xmas, dx: 25, dy: 58, palette: 0 },
	}),
	mixColliderRounded(-25, -6, 52, 8, 5));

export const deadPony2 = registerMix(n('dead-pony-2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.skull_ribcage, dx: 11, dy: 8, palette: 0 },
		winter: { sprite: sprites.skull_ribcage, dx: 11, dy: 8, palette: 1 },
	}),
	mixColliderRounded(-10, -2, 22, 8, 5));

export const cruxi2 = registerMix(n('cruxi2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.skull_cruxi2, dx: 25, dy: 58, palette: 0 },
		winter: { sprite: sprites.skull_cruxi2_winter, dx: 25, dy: 58, palette: 0 },
	}),
	mixColliderRounded(-25, -6, 52, 8, 5));

//new skulls
const skullCollider = mixColliderRounded(-11, -5, 22, 8, 3, false);

export const skull1 = doodad(n('skull1'), sprites.skull_skull1, 7, 10, 0, skullCollider);
export const skull1left = doodad(n('skull1left'), sprites.skull_skull1left, 7, 10, 0, skullCollider);
export const skull2 = doodad(n('skull2'), sprites.skull_skull2, 7, 10, 0, skullCollider);
export const skull3 = doodad(n('skull3'), sprites.skull_skull3, 7, 10, 0, skullCollider);
export const skull4 = doodad(n('skull4'), sprites.skull_skull4, 7, 10, 0, skullCollider);
export const skull5 = doodad(n('skull5'), sprites.skull_skull5, 7, 14, 0, skullCollider);
export const skull6 = doodad(n('skull6'), sprites.skull_skull6, 7, 10, 0, skullCollider);
export const skullBuried1 = registerMix(n('skullburied1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.skull_skullBuried1, dx: 9, dy: 6, palette: 0 },
		winter: { sprite: sprites.skull_skullBuried1, dx: 9, dy: 6, palette: 1 },
	}),
	skullCollider);
export const skullBuried2 = registerMix(n('skullburied2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.skull_skullBuried2, dx: 9, dy: 6, palette: 0 },
		winter: { sprite: sprites.skull_skullBuried2, dx: 9, dy: 6, palette: 1 },
	}),
	skullCollider);
export const skullStick1 = doodad(n('skullstick1'), sprites.skull_skullStick1, 8, 31, 0, skullCollider);


export const skeleton1 = doodad(n('skeleton1'), sprites.skull_skeleton1, 6, 12, 0,
	mixColliderRounded(-10, -2, 52, 8, 5));
export const skeleton2 = doodad(n('skeleton2'), sprites.skull_skeleton2, 6, 12, 0,
	mixColliderRounded(-10, -2, 52, 8, 5));
export const skeleton1Right = doodad(n('skeleton1Right'), sprites.skull_skeleton1right, 6, 12, 0,
	mixColliderRounded(0, -2, 52, 8, 5));

//blood
export const bloodwall1 = doodad(n('blood-wall-1'), sprites.blood$wall_1, 0, 5, 0, mixOrder(2));
export const bloodwall2 = doodad(n('blood-wall-2'), sprites.blood$wall_2, 0, 43, 0, mixOrder(2));
export const bloodwall3 = doodad(n('blood-wall-3'), sprites.blood$wall_3, 0, 18, 0, mixOrder(2));
export const bloodwall4 = doodad(n('blood-wall-4'), sprites.blood$wall_4, 0, 12, 0, mixOrder(2));
export const bloodwall5 = doodad(n('blood-wall-5'), sprites.blood$wall_5, 0, 30, 0, mixOrder(2));

export const bloodfloor1 = doodad(n('blood-floor-1'), sprites.blood$floor_1, 0, -1, 0);
export const bloodfloor2 = doodad(n('blood-floor-2'), sprites.blood$floor_2, 0, -1, 0);
export const bloodfloor3 = doodad(n('blood-floor-3'), sprites.blood$floor_3, 0, -1, 0);
export const bloodfloor4 = doodad(n('blood-floor-4'), sprites.blood$floor_4, 0, -1, 0);

//shells
export const shells1 = doodad(n('shells-1'), sprites.shells_1, 0, -1, 0);
export const shells2 = doodad(n('shells-2'), sprites.shells_2, 0, -1, 0);
export const shells3 = doodad(n('shells-3'), sprites.shells_3, 0, -1, 0);
export const shells4 = doodad(n('shells-4'), sprites.shells_4, 0, -1, 0);
export const shells5 = doodad(n('shells-5'), sprites.shells_5, 0, -1, 0);
export const shells6 = doodad(n('shells-6'), sprites.shells_6, 0, -1, 0);
export const shells7 = doodad(n('shells-7'), sprites.shells_7, 0, -1, 0);

// clovers

export const clover1 = decal(n('clover-1'), sprites.clover_1);
export const clover2 = decal(n('clover-2'), sprites.clover_2);
export const clover3 = decal(n('clover-3'), sprites.clover_3);
export const clover4 = decal(n('clover-4'), sprites.clover_5);

export const cloverPatch3 = decal(n('clovers-3'), sprites.clover_patch3);
export const cloverPatch4 = decal(n('clovers-4'), sprites.clover_patch4);
export const cloverPatch5 = decal(n('clovers-5'), sprites.clover_patch5);
export const cloverPatch6 = decal(n('clovers-6'), sprites.clover_patch6);
export const cloverPatch7 = decal(n('clovers-7'), sprites.clover_patch7);


//
const capFrames = [ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5 ];
const capMedkitFrames = [ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7 ];

export const cap = registerMix(n('cap'), mixFlags(EntityFlags.StaticY), mixInteract(-7, -3, 15, 15, 1.5),
	mixAnimation(sprites.cap_cap, 16, 4, 0, {
		animations: [capFrames],
		lightSprite: sprites.cap_light
	}));

export const capPurse = registerMix(n('capPurse'), mixFlags(EntityFlags.StaticY), mixInteract(-10, -2, 21, 17, 1.5),
	mixAnimation(sprites.cap_purse, 16, 10, 0, {
		animations: [capFrames],
		lightSprite: sprites.cappurse_light
	}));

export const capMedkit = registerMix(n('capMedkit'), mixFlags(EntityFlags.StaticY), mixInteract(-12, -5, 25, 18, 1.5),
	mixAnimation(sprites.cap_medkit, 16, 11, 4, {
		animations: [capMedkitFrames],
		lightSprite: sprites.capmedkit_light
	}));
export const capMedkitDecoration = registerMix(n('capMedkitDecoration'), mixFlags(EntityFlags.StaticY),
	mixAnimation(sprites.cap_medkit, 0, 11, 4, {
	}));

export const capPick = doodad(n('cap-pick'), sprites.cap_mouth, 5, 0, 0,
	mixPickable(29, 39));

export const capPick2 = doodad(n('cap-pick-2'), sprites.cap_pick, 5, 0, 0,
	mixPickable(31, 39));

// autumn

export const leaves1 = decal(n('leaves-1'), sprites.leaves_1);
export const leaves2 = decal(n('leaves-2'), sprites.leaves_2);
export const leaves3 = decal(n('leaves-3'), sprites.leaves_3);
export const leaves4 = decal(n('leaves-4'), sprites.leaves_4);
export const leaves5 = decal(n('leaves-5'), sprites.leaves_5);

//const smallLeafPileCollider = mixColliderRect(-12, -7, 25, 12);
//export const [leafpileSmallYellow, leafpileSmallOrange, leafpileSmallRed]
//	= doodadSet(n('leafpile-small'), sprites.leafpile_small, 18, 16, smallLeafPileCollider);

// gifts

const giftInteractive = mixInteract(-9, -15, 18, 20, 1.5);
const giftPickable = mixPickable(32, 53);
const giftOffsetX = 7;
const giftOffsetY = 15;
const giftCol = mixColliderRounded(-10, -3, 17, 8, 5);
export const gift1 = doodad(n('gift-1'), sprites.gift_1, giftOffsetX, giftOffsetY, 4, //has toys
	giftInteractive,
	giftPickable,
	mixFlags(EntityFlags.Usable), giftCol);

export const gift2 = doodad(n('gift-2'), sprites.gift_2, giftOffsetX, giftOffsetY, 4,  //has toys
	giftInteractive,
	giftPickable,
	mixFlags(EntityFlags.Usable), giftCol);

export const gift3 = doodad(n('gift-3'), sprites.gift_2, giftOffsetX, giftOffsetY, 1,
	giftInteractive,
	giftPickable, giftCol);

export const gift4 = doodad(n('gift4'), sprites.gift_1, 7, 12, 2, giftCol);
export const gift4NoCol = doodad(n('gift4NoCol'), sprites.gift_1, 7, 12, 2);

export const gift5 = doodad(n('gift-5'), sprites.gift_1, giftOffsetX, giftOffsetY, 0,
	giftInteractive,
	giftPickable,
	mixFlags(EntityFlags.Usable), giftCol);

export const gift6 = doodad(n('gift-6'), sprites.gift_2, giftOffsetX, giftOffsetY, 0,
	giftInteractive,
	giftPickable,
	mixFlags(EntityFlags.Usable), giftCol);
// confetti gun

const confettiInteractive = mixInteract(-9, -15, 18, 20, 1.5);
const confettiPickable = mixPickable(26, 41);

export const confettiGun = doodad(n('confetti-gun-1'), sprites.gun_confetti, 3, 0, 0,
	confettiInteractive,
	confettiPickable,
	mixFlags(EntityFlags.Usable));

// gift piles

export const giftPileSign = doodad(n('giftpile-sign'), sprites.gift$giftpile_sign, 47, 39, 0,
	mixColliderRounded(-44, -21, 89, 55, 7));
export const giftPileTree = doodad(n('giftpile-tree'), sprites.gift$giftpile_tree, 42, 21, 0,
	mixColliderRounded(-41, -12, 83, 28, 7));
export const giftPilePine = doodad(n('giftpile-pine'), sprites.gift$giftpile_pine, 56, 24, 0,
	mixColliderRounded(-51, -19, 102, 40, 7));

export const giftPile1 = doodad(n('giftpile-1'), sprites.gift$giftpile_1, 28, 26, 0, mixColliderRect(-28, -9, 57, 33));
export const giftPile2 = doodad(n('giftpile-2'), sprites.gift$giftpile_2, 30, 27, 0, mixColliderRect(-28, -10, 57, 35));
export const giftPile3 = doodad(n('giftpile-3'), sprites.gift$giftpile_3, 29, 23, 0, mixColliderRect(-28, -9, 57, 31));
export const giftPile4 = doodad(n('giftpile-4'), sprites.gift$giftpile_4, 26, 16, 0, mixColliderRect(-25, -6, 51, 24));
export const giftPile5 = doodad(n('giftpile-5'), sprites.gift$giftpile_5, 20, 20, 0, mixColliderRect(-19, -7, 40, 25));
export const giftPile6 = doodad(n('giftpile-6'), sprites.gift$giftpile_6, 19, 23, 0, mixColliderRect(-19, -9, 38, 30));

export const giftBig1 = doodad(n('giftBig1'), sprites.gift$giftpile_gift1, 12, 17, 0, mixColliderRounded(-17, -3, 37, 18, 3));
export const giftBig1NoCol = doodad(n('giftBig1NoCol'), sprites.gift$giftpile_gift1, 12, 17, 0);
export const giftBig2 = doodad(n('giftBig2'), sprites.gift$giftpile_gift2, 12, 20, 0, mixColliderRounded(-18, -3, 37, 12, 4));
export const giftBig2NoCol = doodad(n('giftBig2NoCol'), sprites.gift$giftpile_gift2, 12, 20, 0);

// confetti

export const confetti1 = doodad(n('confetti1'), sprites.newYears$confetti_1, 31, 0, 0);
export const confetti2 = doodad(n('confetti2'), sprites.newYears$confetti_2, 31, 0, 0);
export const confetti3 = doodad(n('confetti3'), sprites.newYears$confetti_3, 14, 0, 0);
export const confetti4 = doodad(n('confetti4'), sprites.newYears$confetti_4, 33, 0, 0);
export const confetti5 = doodad(n('confetti5'), sprites.newYears$confetti_5, 17, 0, 0);
export const confettiPile1 = doodad(n('confettipile1'), sprites.newYears$confetti_pile_1, 16, 0, 0);
export const confettiPile2 = doodad(n('confettipile2'), sprites.newYears$confetti_pile_2, 13, 0, 0);
export const confettiPile3 = doodad(n('confettipile3'), sprites.newYears$confetti_pile_3, 15, 0, 0);
export const confettiPile4 = doodad(n('confettipile4'), sprites.newYears$confetti_pile_4, 10, 0, 0);

//vending machine
export const vending1 = doodad(n('vending1'), sprites.vending_vendor, 25, 61+23, 0,
	mixColliderRect(-34, -2-23, 69, 27), mixInteract(-24, -36-23, 47, 59, 2));

export const vending2 = doodad(n('vending2'), sprites.vending_vendorold, 0, 61+23, 0,
	mixColliderRect(-9, -2-23, 69, 27));

export const vendingSideLeft = doodad(n('vendingSideLeft'), sprites.vending_sideLeft, 19, 97, 0,
	mixColliderRect(-28, -46, 56, 50), mixInteract(-16, -96, 34, 96, 2));
export const vendingSideRight = doodad(n('vendingSideRight'), sprites.vending_sideRight, 19, 97, 0,
	mixColliderRect(-28, -46, 56, 50), mixInteract(-16, -96, 34, 96, 2));

export const vendingCola = doodad(n('vendingCola'), sprites.vending_cola, 25, 31+23, 0, mixOrder(1));
export const vendingCola2 = doodad(n('vendingCola2'), sprites.vending_cola, 25, 20+23, 0, mixOrder(1));
export const vendingCola3 = doodad(n('vendingCola3'), sprites.vending_cola, 25, 9+23, 0, mixOrder(1));
export const vendingPink = doodad(n('vendingPink'), sprites.vending_pink, 25, 20+23, 0, mixOrder(1));
export const vendingLemon = doodad(n('vendingLemon'), sprites.vending_lemon, 25, 9+23, 0, mixOrder(1));

export const vendingEmpty1 = doodad(n('vendingEmpty1'), sprites.vending_empty, 25, 31+23, 0, mixOrder(1));
export const vendingEmpty2 = doodad(n('vendingEmpty2'), sprites.vending_empty, 25, 20+23, 0, mixOrder(1));
export const vendingEmpty3 = doodad(n('vendingEmpty3'), sprites.vending_empty, 25, 9+23, 0, mixOrder(1));

export const vendingGlass = doodad(n('vendingGlass'), sprites.glass_vending, 19, 31+23, 0, mixOrder(2));

export const vendingToyTrader = doodad(n('vendingToyTrader'), sprites.vending_vendortrader, 0, 84, 0,
	mixColliderRect(-9, -3, 69, 7));


//drinks
export const sparklecola1 = collectable(n('sparklecola1'), sprites.drinks_sparklecola1, 0, mixPickable(30, 51), mixFlags(EntityFlags.Usable));
export const drinkpink1 = collectable(n('drinkpink1'), sprites.drinks_pink1, 0, mixPickable(30, 52), mixFlags(EntityFlags.Usable));
export const drapis1 = collectable(n('drapis1'), sprites.drinks_beer1, 0, mixPickable(30, 50), mixFlags(EntityFlags.Usable));
export const lemonade2 = collectable(n('lemonade2'), sprites.drinks_lemonade, 0, mixPickable(30, 52), mixFlags(EntityFlags.Usable));
export const mug1 = collectable(n('mug1'), sprites.drinks2_mug1, 0, mixPickable(28, 46), mixFlags(EntityFlags.Usable));
export const mug1Saloon = collectable(n('mug1Saloon'), sprites.drinks2_mug1, 0, mixPickable(28, 46), mixFlags(EntityFlags.Usable));
export const mug1SaloonFlipped = collectable(n('mug1SaloonFlipped'), sprites.drinks2_mug1Flipped, 3, mixPickable(28, 46), mixFlags(EntityFlags.Usable));
export const lemonade1held = collectable(n('lemonade1held'), sprites.drinks2_glassLemonade, 0, mixPickable(31, 49), mixFlags(EntityFlags.Usable));
export const lemonade1 = doodad(n('lemonade1'), sprites.drinks2_glassLemonade, 2, 7, 0);
export const water2 = doodad(n('water2'), sprites.drinks2_glassWater, 2, 7, 0, mixFlags(EntityFlags.Interactive), mixInteract(-3, -9, 8, 12, 2));
export const water2held = collectable(n('water2held'), sprites.drinks2_glassWater, 0, mixPickable(31, 49), mixFlags(EntityFlags.Usable));

export const emptyglass = doodad(n('emptyglass'), sprites.drinks2_glassEmpty, 2, 7, 0);
export const emptyglassHeld = collectable(n('emptyglassHeld'), sprites.drinks2_glassEmpty, 0, mixPickable(31, 49), mixFlags(EntityFlags.Usable));

export const water1 = collectable(n('water1'), sprites.drinks_water, 0, mixPickable(30, 51), mixFlags(EntityFlags.Usable));

export const whiskey1 = collectable(n('whiskey1'), sprites.drinks_whiskey1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const bottle1 = collectable(n('bottle1'), sprites.drinks_green1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const bottle2 = collectable(n('bottle2'), sprites.drinks_brown1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const vodka1 = collectable(n('vodka1'), sprites.drinks_vodka1, 0, mixPickable(30, 53), mixFlags(EntityFlags.Usable));
export const evergrain1 = collectable(n('evergrain1'), sprites.drinks_everclear, 0, mixPickable(30, 50), mixFlags(EntityFlags.Usable));

//Invetory drinks
export const waterInv = collectable(n('water-inv'), sprites.drinks_water, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const sparklecola1Inv = collectable(n('sparklecola1-inv'), sprites.drinks_sparklecola1, 0, mixPickable(30, 51), mixFlags(EntityFlags.Usable));
export const drinkpink1Inv = collectable(n('drinkpink1-inv'), sprites.drinks_pink1, 0, mixPickable(30, 52), mixFlags(EntityFlags.Usable));
export const drapis1Inv = collectable(n('drapis1-inv'), sprites.drinks_beer1, 0, mixPickable(30, 50), mixFlags(EntityFlags.Usable));
export const lemonade2Inv = collectable(n('lemonade2-inv'), sprites.drinks_lemonade, 0, mixPickable(30, 52), mixFlags(EntityFlags.Usable));
export const mug1Inv = collectable(n('mug1-inv'), sprites.drinks2_mug1, 0, mixPickable(28, 44), mixFlags(EntityFlags.Usable));
export const lemonade1heldInv = collectable(n('lemonade1held-inv'), sprites.drinks2_glassLemonade, 0, mixPickable(31, 49), mixFlags(EntityFlags.Usable));
export const whiskey1Inv = collectable(n('whiskey1-inv'), sprites.drinks_whiskey1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const bottle1Inv = collectable(n('bottle1-inv'), sprites.drinks_green1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const bottle2Inv = collectable(n('bottle2-inv'), sprites.drinks_brown1, 0, mixPickable(30, 49), mixFlags(EntityFlags.Usable));
export const vodka1Inv = collectable(n('vodka1-inv'), sprites.drinks_vodka1, 0, mixPickable(30, 53), mixFlags(EntityFlags.Usable));
export const evergrain1Inv = collectable(n('evergrain1-inv'), sprites.drinks_everclear, 0, mixPickable(30, 50), mixFlags(EntityFlags.Usable));

export const bowlsparklecola1 = collectable(n('bowlsparklecola1'), sprites.drinksBowls_bowl_sparklecola1, 0, mixPickable(23, 45));
export const bowlwhiskey1 = collectable(n('bowlwhiskey1'), sprites.drinksBowls_bowl_whiskey1, 0, mixPickable(23, 45));
export const bowlbottle1 = collectable(n('bowlbottle1'), sprites.drinksBowls_bowl_green1, 0, mixPickable(23, 45));
export const bowlbottle2 = collectable(n('bowlbottle2'), sprites.drinksBowls_bowl_brown1, 0, mixPickable(23, 45));
export const bowlvodka1 = collectable(n('bowlvodka1'), sprites.drinksBowls_bowl_vodka1, 0, mixPickable(23, 45));
export const bowlempty = collectable(n('bowlempty'), sprites.drinksBowls_bowl, 0, mixPickable(23, 45));
export const bowlpink1 = collectable(n('bowlpink1'), sprites.drinksBowls_bowl_pink1, 0, mixPickable(23, 45));
export const bowldrapis1 = collectable(n('bowldrapis1'), sprites.drinksBowls_bowl_beer1, 0, mixPickable(23, 45));
export const bowlevergrain1 = collectable(n('bowlevergrain1'), sprites.drinksBowls_bowl_everclear, 0, mixPickable(23, 45));
export const bowllemonade2 = collectable(n('bowllemonade2'), sprites.drinksBowls_bowl_lemonade, 0, mixPickable(23, 45));

export const bowlwater1 = collectable(n('bowlwater1'), sprites.drinksBowls_bowl_water, 0, mixPickable(23, 45));

export const bowlmug1 = collectable(n('bowlmug1'), sprites.drinksBowls_bowl_mug, 0, mixPickable(23, 45));
export const bowllemonade1 = collectable(n('bowllemonade1'), sprites.drinksBowls_bowl_glassLemonade, 0, mixPickable(23, 45));

export const bowlBlue = doodad(n('bowlBlue'), sprites.food_empty, 0, 0, 0);
export const bowlGrey = doodad(n('bowlGrey'), sprites.food_empty, 0, 0, 1);
export const bowlBlueStack = doodad(n('bowlBlueStack'), sprites.food_emptyStack, 0, 11, 0, mixOrder(1));
export const bowlBlueStackCropped = doodad(n('bowlBlueStackCropped'), sprites.food_emptyStackCropped, 0, 22, 0, mixOrder(1));
export const bowlBlueStackCropped2 = doodad(n('bowlBlueStackCropped2'), sprites.food_emptyStackCropped, 0, 41, 0, mixOrder(1));
export const bowlGreyTall = doodad(n('bowlGreyTall'), sprites.food_empty, 0, 5, 1);
export const bowlGreyTall1 = doodad(n('bowlGreyTall1'), sprites.food_empty, 0, 32, 1, mixOrder(1));
export const bowlGreyTall2 = doodad(n('bowlGreyTall2'), sprites.food_empty, 0, 42, 1, mixOrder(1));
export const bowlBlueTall = doodad(n('bowlBlueTall'), sprites.food_empty, 0, 5, 0);
export const bowlBlueTall1 = doodad(n('bowlBlueTall1'), sprites.food_empty, 0, 32, 0, mixOrder(1));
export const bowlBlueTall2 = doodad(n('bowlBlueTall2'), sprites.food_empty, 0, 42, 0, mixOrder(1));


export const salooninteractible = registerMix(n('salooninteractible'),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-9, -15, 18, 16, 3));

export const salooninteractibleTall = registerMix(n('salooninteractibleTall'),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-9, -50, 18, 16, 3));

export const sparkleCola1Tall = doodad(n('sparkleCola1Tall'), sprites.drinks_sparklecola1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));
export const sparkleCola1Tall3 = doodad(n('sparkleCola1Tall3'), sprites.drinks_sparklecola1, 2, 40, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const whiskey1Tall = doodad(n('whiskey1Tall'), sprites.drinks_whiskey1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 13, 2), mixOrder(1));
export const bottle1Tall = doodad(n('bottle1Tall'), sprites.drinks_green1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));
export const bottle1Tall3 = doodad(n('bottle1Tall3'), sprites.drinks_green1, 2, 42, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -42, 6, 15, 2), mixOrder(2));
export const bottle2Tall = doodad(n('bottle2Tall'), sprites.drinks_brown1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));
export const vodkaTall = doodad(n('vodkaTall'), sprites.drinks_vodka1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -50, 7, 17, 2), mixOrder(1));
export const drinkpink1Tall = doodad(n('drinkpink1Tall'), sprites.drinks_pink1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));
export const drapis1Tall = doodad(n('drapis1Tall'), sprites.drinks_beer1, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));
export const drapis1Tall2 = doodad(n('drapis1Tall2'), sprites.drinks_beer1, 2, 110, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -110, 6, 15, 2), mixOrder(1));
export const lemonade2Tall = doodad(n('lemonade2Tall'), sprites.drinks_lemonade, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 16, 2), mixOrder(1));
export const lemonade2Tall2 = doodad(n('lemonade2Tall2'), sprites.drinks_lemonade, 2, 100, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -100, 6, 15, 2), mixOrder(1));
export const mug1Tall1 = doodad(n('mug1Tall1'), sprites.drinks2_mug1, 2, 45, 0, mixInteract(-2, -47, 8, 12, 2), mixOrder(1));
export const mug1Tall2 = doodad(n('mug1Tall2'), sprites.drinks2_mug1, 2, 22, 0, mixInteract(-2, -24, 8, 12, 2), mixOrder(1));
export const lemonade1Tall1 = doodad(n('lemonade1Tall1'), sprites.drinks2_glassLemonade, 2, 47, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -49, 8, 13, 2), mixOrder(1));
export const evergrain1Tall = doodad(n('evergrain1Tall'), sprites.drinks_everclear, 2, 51, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -51, 8, 16, 2), mixOrder(1));
export const evergrain1Tall2 = doodad(n('evergrain1Tall2'), sprites.drinks_everclear, 2, 85, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -85, 8, 16, 2), mixOrder(1));
export const water1Tall = doodad(n('water1Tall'), sprites.drinks_water, 2, 50, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50, 6, 15, 2), mixOrder(1));

export const sparkleCola1Tall2 = doodad(n('sparkleCola1Tall2'), sprites.drinks_sparklecola1, 2, 72, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -72, 6, 15, 2), mixOrder(1));
export const whiskey1Tall2 = doodad(n('whiskey1Tall2'), sprites.drinks_whiskey1, 2, 72, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -72, 6, 13, 2), mixOrder(1));
export const bottle1Tall2 = doodad(n('bottle1Tall2'), sprites.drinks_green1, 2, 72, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -72, 6, 15, 2), mixOrder(1));
export const bottle2Tall2 = doodad(n('bottle2Tall2'), sprites.drinks_brown1, 2, 72, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -72, 6, 15, 2), mixOrder(1));
export const vodkaTall2 = doodad(n('vodkaTall2'), sprites.drinks_vodka1, 2, 72, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -72, 6, 15, 2), mixOrder(1));

const saloonTableTaller = 27;
export const salooninteractibleTallB = registerMix(n('salooninteractibleTallB'),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-9, -50 + saloonTableTaller, 18, 16, 3));
export const bottle1TallB = doodad(n('bottle1TallB'), sprites.drinks_green1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50 + saloonTableTaller, 6, 15, 2), mixOrder(1));
export const bottle2TallB = doodad(n('bottle2TallB'), sprites.drinks_brown1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50 + saloonTableTaller, 6, 15, 2), mixOrder(1));
export const whiskey1TallB = doodad(n('whiskey1TallB'), sprites.drinks_whiskey1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50 - saloonTableTaller, 6, 13, 2), mixOrder(1));
export const vodkaTallB = doodad(n('vodkaTallB'), sprites.drinks_vodka1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -50 + saloonTableTaller, 7, 17, 2), mixOrder(1));
export const sparkleCola1TallB = doodad(n('sparkleCola1TallB'), sprites.drinks_sparklecola1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50 + saloonTableTaller, 6, 15, 2), mixOrder(1));
export const lemonade2TallB = doodad(n('lemonade2TallB'), sprites.drinks_lemonade, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50 + saloonTableTaller, 6, 16, 2), mixOrder(1));
export const drinkpink1TallB = doodad(n('drinkpink1TallB'), sprites.drinks_pink1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50 + saloonTableTaller, 6, 15, 2), mixOrder(1));
export const drapis1TallB = doodad(n('drapis1TallB'), sprites.drinks_beer1, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50 + saloonTableTaller, 6, 15, 2), mixOrder(1));
export const mug1TallB = doodad(n('mug1TallB'), sprites.drinks2_mug1, 2, 45 - saloonTableTaller, 0, mixInteract(-2, -47 + saloonTableTaller, 8, 12, 2), mixOrder(1));
export const lemonade1TallB = doodad(n('lemonade1TallB'), sprites.drinks2_glassLemonade, 2, 47 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -49 + saloonTableTaller, 8, 13, 2), mixOrder(1));
export const evergrain1TallB = doodad(n('evergrain1TallB'), sprites.drinks_everclear, 2, 51 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-3, -51 + saloonTableTaller, 8, 16, 2), mixOrder(1));
export const water1TallB = doodad(n('water1TallB'), sprites.drinks_water, 2, 50 - saloonTableTaller, 0, mixFlags(EntityFlags.StaticY), mixInteract(-2, -50 + saloonTableTaller, 6, 15, 2), mixOrder(1));
export const beermug1TallB = doodad(n('beermug1TallB'), sprites.drinks2_beermugEmpty, 0, 47 - saloonTableTaller, 0, mixInteract(0, -47 + saloonTableTaller, 13, 13));
export const beermug2TallB = doodad(n('beermug2TallB'), sprites.drinks2_beermugHalf, 0, 47 - saloonTableTaller, 0, mixInteract(0, -47 + saloonTableTaller, 13, 13));
export const beermug3TallB = doodad(n('beermug3TallB'), sprites.drinks2_beermugFull, 0, 47 - saloonTableTaller, 0, mixInteract(0, -47 + saloonTableTaller, 13, 13));

// winter

const snowponyCollider = mixColliderRounded(-12, -4, 25, 7, 2);
export const snowpony1 = doodad(n('snowpony-1'), sprites.snowpony_1, 13, 36, 0, snowponyCollider);
export const snowpony2 = doodad(n('snowpony-2'), sprites.snowpony_2, 16, 40, 0, snowponyCollider);
export const snowpony3 = doodad(n('snowpony-3'), sprites.snowpony_3, 20, 45, 0, snowponyCollider);
export const snowpony4 = doodad(n('snowpony-4'), sprites.snowpony_4, 20, 45, 0, snowponyCollider);
export const snowpony5 = doodad(n('snowpony-5'), sprites.snowpony_5, 20, 45, 0, snowponyCollider);
export const snowpony6 = doodad(n('snowpony-6'), sprites.snowpony_6, 12, 36, 0, snowponyCollider);
export const snowpony7 = doodad(n('snowpony-7'), sprites.snowpony_7, 12, 36, 0, snowponyCollider);
export const snowpony8 = doodad(n('snowpony-8'), sprites.snowpony_8, 12, 27, 0, snowponyCollider);
export const snowpony9 = doodad(n('snowpony-9'), sprites.snowpony_9, 12, 31, 0, snowponyCollider);
export const mistletoe = doodad(n('mistletoe'), sprites.mistletoe, 5, 65);
export const holly = doodad(n('holly'), sprites.holly, 5, 25, 0, mixOrder(2));

export const snowponies = [
	snowpony1,
	snowpony2,
	snowpony3,
	snowpony4,
	snowpony5,
	snowpony6,
	snowpony7,
	snowpony8,
	snowpony9,
];

export const snowPileTinier = decal(n('snowpile-tinier'), sprites.snowpile_tinier);
export const snowPileTiny = decal(n('snowpile-tiny'), sprites.snowpile_tiny);
export const snowPileSmall = doodad(n('snowpile-small'), sprites.snowpile_small, 22, 15, 0,
	mixColliderRounded(-15, -4, 31, 7, 2, false));
export const snowPileMedium = doodad(n('snowpile-medium'), sprites.snowpile_medium, 33, 20, 0,
	mixColliderRounded(-23, -4, 46, 12, 4, false));
export const snowPileBig = doodad(n('snowpile-big'), sprites.snowpile_big, 43, 28, 0,
	mixColliderRounded(-39, -2, 78, 16, 6, false));

export const sandPileTinier = decal(n('sandpile-tinier'), sprites.snowpile_tinier, 1);
export const sandPileTiny = decal(n('sandpile-tiny'), sprites.snowpile_tiny, 1);
export const sandPileSmall = doodad(n('sandpile-small'), sprites.snowpile_small, 22, 15, 1,
	mixColliderRounded(-15, -4, 31, 7, 2, false));
export const sandPileMedium = doodad(n('sandpile-medium'), sprites.snowpile_medium, 33, 20, 1,
	mixColliderRounded(-23, -4, 46, 12, 4, false));
export const sandPileBig = doodad(n('sandpile-big'), sprites.snowpile_big, 43, 28, 1,
	mixColliderRounded(-39, -2, 78, 16, 6, false));

// pumpkins

const pumpkinOffOnSprites: AnimatedRenderable = {frames: [sprites.pumpkin_off.color, sprites.pumpkin_on.color],
	palette: sprites.pumpkin_on.palettes![0],
	shadow: sprites.pumpkin_on.shadow};
const pumpkinLightSprite: AnimatedRenderable1 = {frames: [undefined, sprites.pumpkin_light]};
const pumpkinCollider = mixColliderRounded(-11, -6, 22, 12, 5, false);
const pumpkinPickable = mixPickable(26, 50);
const pumpkinParts = [pumpkinCollider, pumpkinPickable];
const pumpkinDX = 11;
const pumpkinDY = 15;
const pumpkinAnimOff = [0];
const pumpkinAnimOn = [1];

export const pumpkin = doodad(n('pumpkin'), sprites.pumpkin_default, pumpkinDX, pumpkinDY, 0,
	...pumpkinParts);

export const jackoOff = doodad(n('jacko-off'), sprites.pumpkin_off, pumpkinDX, pumpkinDY, 0,
	...pumpkinParts);

export const jackoOn = doodad(n('jacko-on'), sprites.pumpkin_on, pumpkinDX, pumpkinDY, 0,
	...pumpkinParts,
	mixLight(jackoLightColor, 0, 0, 256, 192),
	mixLightSprite(sprites.pumpkin_light, WHITE, pumpkinDX, pumpkinDY));

export const jacko = registerMix(n('jacko'),
	mixAnimation(pumpkinOffOnSprites, 8, pumpkinDX, pumpkinDY, {
		lightSprite: pumpkinLightSprite,
		animations: [pumpkinAnimOff, pumpkinAnimOn],
	}),
	...pumpkinParts,
	mixLight(jackoLightColor, 0, 0, 256, 192),
	mixFlags(EntityFlags.OnOff));

/*export const jacko = doodad(n('jacko'), sprites.pumpkin_on, pumpkinDX, pumpkinDY, 0,
	...pumpkinParts,
	mixLight(jackoLightColor, 0, 0, 256, 192),
	mixLightSprite(sprites.pumpkin_light, WHITE, pumpkinDX, pumpkinDY),
	mixFlags(EntityFlags.OnOff));*/

// tombstones

export const tombstone1 = doodad(n('tombstone-1'), sprites.tombstone_1, 14, 18, 0,
	mixColliderRect(-14, -4, 29, 9));

export const tombstone2 = doodad(n('tombstone-2'), sprites.tombstone_2, 11, 27, 0,
	mixColliderRect(-12, -3, 26, 6));

// torch

const torchCollider = mixColliderRounded(-2, -2, 4, 4, 1, false);
const torchDX = 4;
const torchDY = 34;
const torchSprites = sprites.torch2;
const torchAnimOff = [0];
const torchAnimOn = torchSprites.frames.map((_, i) => i).slice(1);

const torchUnlitSprite: PaletteRenderable = {
	color: torchSprites.frames[0],
	shadow: torchSprites.shadow,
	palettes: [torchSprites.palette],
};

const torchSpriteOn: AnimatedRenderable = {
	frames: torchSprites.frames.slice(1),
	shadow: torchSprites.shadow,
	palette: torchSprites.palette,
};

const torchLightSpriteOn: AnimatedRenderable1 = {
	frames: sprites.torch2_light.frames.slice(1),
};

export const torchOff = doodad(n('torch-off'), torchUnlitSprite, torchDX, torchDY, 0,
	torchCollider);

export const torchOn = registerMix(n('torch-on'),
	mixAnimation(torchSpriteOn, 8, torchDX, torchDY, { lightSprite: torchLightSpriteOn }),
	torchCollider,
	mixLight(0x926923ff, 0, 0, 440, 332)); // 0x924d23ff 0x917b32ff

export const torch = registerMix(n('torch'),
	mixAnimation(torchSprites, 8, torchDX, torchDY, {
		lightSprite: sprites.torch2_light,
		animations: [torchAnimOff, torchAnimOn],
	}),
	torchCollider,
	mixLight(0x926923ff, 0, 0, 440, 332),
	mixFlags(EntityFlags.OnOff));

export const poof = registerMix(n('poof'),
	mixAnimation({
		frames: [...sprites.poof.frames, sprites.emptySprite2],
		palette: sprites.poof.palette
	}, 12, 13, 30, { repeat: false }),
	mixOrder(100));

export const poof2 = registerMix(n('poof-2'),
	mixAnimation({
		frames: [...sprites.poof2.frames, sprites.emptySprite2],
		palette: sprites.poof2.palette
	}, 12, 50, 120, { repeat: false }),
	mixOrder(100));

export const splash = registerMix(n('splash'),
	mixAnimation({
		frames: [...sprites.splash_1.frames, sprites.emptySprite2],
		palette: sprites.splash_1.palette
	}, 20, 25, 22, { repeat: false }),
	mixOrder(50));

export const splashSewer = registerMix(n('splash-sewer'),
	mixAnimation({
		frames: [...sprites.splash_palette_1_1.frames, sprites.emptySprite2],
		palette: sprites.splash_palette_1_1.palette
	}, 20, 25, 22, { repeat: false }),
	mixOrder(50));

export const splashSwamp = registerMix(n('splash-swamp'),
	mixAnimation({
		frames: [...sprites.splash_palette_1_2.frames, sprites.emptySprite2],
		palette: sprites.splash_palette_1_2.palette
	}, 20, 25, 22, { repeat: false }),
	mixOrder(50));
export const splashRadioactive = registerMix(n('splash-radioactive'),
	mixAnimation({
		frames: [...sprites.splash_palette_1_3.frames, sprites.emptySprite2],
		palette: sprites.splash_palette_1_3.palette
	}, 20, 25, 22, { repeat: false }),
	mixOrder(50));

const boopSplashFrames = [
	...repeat(3, sprites.emptySprite2),
	...sprites.splash_boop_1.frames,
	sprites.emptySprite2,
];
const boopSplashSewerFrames = [
	...repeat(3, sprites.emptySprite2),
	...sprites.splash_boop_palette_1_1.frames,
	sprites.emptySprite2,
];

const boopSplashSwampFrames = [
	...repeat(3, sprites.emptySprite2),
	...sprites.splash_boop_palette_1_2.frames,
	sprites.emptySprite2,
];
const boopSplashRadioactiveFrames = [
	...repeat(3, sprites.emptySprite2),
	...sprites.splash_boop_palette_1_3.frames,
	sprites.emptySprite2,
];

const boopSlashFps = 20;
const boopSlashDX = 11;
const boopSlashDY = 55;

export const boopSplashRight = registerMix(n('boop-splash-right'),
	mixAnimation({
		frames: boopSplashFrames,
		palette: sprites.splash_boop_1.palette
	}, boopSlashFps, boopSlashDX, boopSlashDY, { repeat: false }),
	mixOrder(51));

export const boopSplashLeft = registerMix(n('boop-splash-left'),
	mixAnimation({
		frames: boopSplashFrames,
		palette: sprites.splash_boop_1.palette
	}, boopSlashFps, boopSlashDX, boopSlashDY, { repeat: false, flipped: true }),
	mixOrder(51));

export const boopSplashSewerRight = registerMix(n('boop-splash-sewer-right'),
	mixAnimation({
		frames: boopSplashSewerFrames,
		palette: sprites.splash_boop_palette_1_1.palette
	}, boopSlashFps, boopSlashDX, boopSlashDY, { repeat: false }),
	mixOrder(51));

export const boopSplashSewerLeft = registerMix(n('boop-splash-sewer-left'),
	mixAnimation({
		frames: boopSplashSewerFrames,
		palette: sprites.splash_boop_palette_1_1.palette
	}, boopSlashFps, boopSlashDX, boopSlashDY, { repeat: false, flipped: true }),
	mixOrder(51));

export const boopSplashSwampRight = registerMix(n('boop-splash-swamp-right'),
	mixAnimation({
		frames: boopSplashSwampFrames,
		palette: sprites.splash_boop_palette_1_2.palette
	}, boopSlashFps, boopSlashDX, boopSlashDY, { repeat: false }),
	mixOrder(51));

export const boopSplashSwampLeft = registerMix(n('boop-splash-swamp-left'),
	mixAnimation({
		frames: boopSplashSwampFrames,
		palette: sprites.splash_boop_palette_1_2.palette
	}, boopSlashFps, boopSlashDX, boopSlashDY, { repeat: false, flipped: true }),
	mixOrder(51));
export const boopSplashRadioactiveRight = registerMix(n('boop-splash-radioactive-right'),
	mixAnimation({
		frames: boopSplashRadioactiveFrames,
		palette: sprites.splash_boop_palette_1_3.palette
	}, boopSlashFps, boopSlashDX, boopSlashDY, { repeat: false }),
	mixOrder(51));

export const boopSplashRadioactiveLeft = registerMix(n('boop-splash-radioactive-left'),
	mixAnimation({
		frames: boopSplashRadioactiveFrames,
		palette: sprites.splash_boop_palette_1_3.palette
	}, boopSlashFps, boopSlashDX, boopSlashDY, { repeat: false, flipped: true }),
	mixOrder(51));

// critters

export const firefly = registerMix(n('firefly'),
	mixAnimation(sprites.firefly, 24, 4, 44),
	mixLight(0x446a27ff, 0, 37, 128, 128), // 386a27, 83842a
	mixLightSprite(sprites.firefly_light, WHITE, 2, 40),
	mixFlags(EntityFlags.Critter | EntityFlags.Movable | EntityFlags.StaticY));

export const spritebot = registerMix(n('spritebot'),
	mixAnimation(sprites.spritebot, 20, 16, 100, { lightSprite: sprites.spritebot_light }),
	mixFlags(EntityFlags.Critter | EntityFlags.Movable | EntityFlags.StaticY));

export const bat = registerMix(n('bat'),
	mixAnimation(sprites.bat, 8, 17, 65, { lightSprite: sprites.bat_light }),
	mixFlags(EntityFlags.Critter | EntityFlags.Movable | EntityFlags.StaticY));

export const spider = registerMix(n('spider'),
	(base, options) => base.options = { height: 20, time: 0, ...options },
	mixDrawSpider(sprites.spider, 2, 2),
	mixFlags(EntityFlags.Critter));

// bloatsprite and nest

const bloatNestLight = 0x133600ff;
const mixBloatNestLight = mixLight(bloatNestLight, -5, 20, 100, 100);

export const bloatnest = registerMix(n('bloatnest'),
	mixBloatNestLight,
	mixDraw(sprites.bloatnest, 19, 57),
	mixLightSprite(sprites.light_bloatnest, 0x061100ff, 15, 41));

export const enum bloatSpriteAnimation {
	Flying = 0,
}

const bloatSpriteFlying = [0, 1, 2, 3, 4, 5];

export const bloatSprite = registerMix(n('bloat-sprite'),
	mixAnimation(sprites.bloatsprite, 14, 19, 65, {
		animations: [bloatSpriteFlying],
		lightSprite: sprites.bloatsprite_light,
	}),
	mixLight(0xffc11440, 0, 50, 50, 50),
	mixFlags(EntityFlags.Critter | EntityFlags.Movable | EntityFlags.StaticY));

//terminal

export const terminal = registerMix(n('terminal'), mixAnimation(sprites.terminal, 3, 15, 68));
export const terminalScan = registerMix(n('terminalScan'),
	mixAnimation(sprites.terminalscanlines, 6, 15, 55), mixOrder(1));

export const terminalButtons = registerMix(n('terminalButtons'),
	mixAnimation(sprites.terminalbuttons, 0.6, 16, 21), mixOrder(1));

// NPC

export const npcOvermareTable = doodad(n('overmareTable'), sprites.npc_overmareTable, 43, 33, 0, mixColliderRounded(-50, -20, 106, 49, 6), mixOrder(1));
export const npcOvermareChair = doodad(n('npcOvermareChair'), sprites.npc_overmareChair, 14, 27, 0, mixOrder(-1));
export const overmareWorkplaceStatuette = registerMix(n('overmareWorkplaceStatuette'), mixInteract(-5, 0, 10, 15, 2));

export const enum TraderAnimation {
	Stand = 0,
	Blink = 1,
}

const traderStand = [0];
const traderBlinking = [0, 1, 2, 3, 4, 3, 2, 1, 0];

export const npcTraderBlink = registerMix(n('traderBlink'),
	mixAnimation(sprites.npc_trader_blink, 39, 5, 20, {
		repeat: false,
		animations: [ traderStand, traderBlinking]
	}),
	mixOrder(2));

export const npcTrader = registerMix(n('npcTrader'),
	mixDrawSeasonal({
		summer: { sprite: sprites.npc_trader, dx: 14, dy: 38, palette: 0 },
		winter: { sprite: sprites.npc_traderWinter, dx: 14, dy: 38, palette: 0 },
		halloween:  { season: Season.Autumn, sprite: sprites.npc_traderHalloween, dx: 14, dy: 38, palette: 0 },
	}),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-16, -36, 32, 60, 3),
	mixHardcodeChatBounds(-20, -40, 40, 50),
);

export const npcTrader2 = registerMix(n('npcTrader2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.npc_trader2, dx: -19, dy: 24, palette: 0 },
		winter: { sprite: sprites.npc_trader2Winter, dx: -19, dy: 24, palette: 0 },
	}), mixOrder(1));

export const tradePost = doodad(n('tradePost'), sprites.wood_tradePost, 4, 101, 0, mixOrder(2), mixColliderRounded(-10, -3, 20, 6, 5));
export const tradePostBanner = doodad(n('tradePostBanner'), sprites.wood_tradeBanner, 3, 95, 0, mixOrder(3), mixFlags(EntityFlags.SeeThrough));
export const tradePostShadow = registerMix(n('tradePostShadow'), mixDrawShadow(sprites.wood_tradeshadow, 0, -5));

//animated skeleton
export const enum AnimatedSkeletonAnimation {
	Lying = 0,
	Lie = 1,
	Wake = 2,
	Turn = 3,
}

const animatedskeletonLying = [0];
const animatedskeletonLie = [4, 3, 2, 1, 0];
const animatedskeletonWake = [0, 1, 2, 3, 4];
const animatedskeletonTurn = [5, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 6, 5 ];

export const haloAnimatedSkeleton = registerMix(n('halo-animatedskeleton'),
	mixAnimation(sprites.halo_skeleton, 12, 8, 23, {
		repeat: false,
		animations: [animatedskeletonLying, animatedskeletonLie, animatedskeletonWake, animatedskeletonTurn]
	}
	), 	mixColliderRounded(-7, 2, 46, 8, 5));

// cat

sprites.cat.frames.push(sprites.emptySprite2);
sprites.cat_light.frames.push(sprites.emptySprite);

export const enum CatAnimation {
	Sit = 0,
	Enter = 1,
	Exit = 2,
	Blink = 3,
	Wag = 4,
}

const catSit = [9];
const catEnter = [0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 9];
const catExit = [9, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 8, 17];
const catBlink = [9, 10, 10, 9];
const catWag = [9, 11, 11, 12, 12, 13, 13, 14, 14, 14, 15, 15, 16, 16, 9];

export const cat = registerMix(n('cat'), mixOrder(1),
	mixAnimation(sprites.cat, 24, 17, 37, {
		repeat: false,
		animations: [catSit, catEnter, catExit, catBlink, catWag],
		lightSprite: sprites.cat_light,
	}),
	base => base.chatY = -5);

// radroach
export const enum RadroachAnimation {
	Still = 0,
	Walk = 1,
	HeadIdle = 2,
	WingsIdle = 3,
}

const radroachStill = [8];
const radroachWalk = [8, 9, 10];
const radroachHeadIdle = [0, 1, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 0, 0, 0, 0, 0, 0];
const radroachWingsIdle = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, ...repeat(30, 0)];
const radroachDeadIdle = [7];

export const radroach = registerMix(n('radroach'),
	mixAnimation(sprites.radroach, 14, 13, 11, {
		animations: [radroachStill, radroachWalk, radroachHeadIdle, radroachWingsIdle],
	}),
	mixFlags(EntityFlags.Movable | EntityFlags.StaticY));
export const radroachDeath = createMirror(
	registerMix(n('radroachDeath'), mixAnimation(sprites.radroach_death, 12, 12, 17, {repeat: false}), mixFlags(EntityFlags.StaticY)),
	registerMix(n('radroachDeath-m'), mixAnimation(sprites.radroach_death, 12, 12, 17, {repeat: false, flipped: true}), mixFlags(EntityFlags.StaticY)),
);
export const radroachDead = registerMix(n('radroachDead'), mixAnimation(sprites.radroach_death, 12, 12, 17, {animations: [radroachDeadIdle], repeat: false}), mixFlags(EntityFlags.StaticY));

export const radroachXmas = registerMix(n('radroachXmas'),
	mixAnimation(sprites.radroachXmas, 14, 13, 13, {
		animations: [radroachStill, radroachWalk, radroachHeadIdle, radroachWingsIdle],
	}));
//stablekitty
export const enum StableKittyAnimation {
	Still = 0,
	Idle = 1,
	Walk = 2,
	Run = 3,
}

const stableKittyStill = [0];
const stableKittyIdle = [0, 0, 0, 0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 0, ...repeat(40, 0)];
const stableKittyWalk = [3, 3, 4, 4, 5, 5, 6, 6, 7, 7];
const stableKittyRun = [8, 9, 10, 11];

export const stableKitty = registerMix(n('stableKitty'),
	mixAnimation(sprites.stableKitty, 14, 8, 15, {
		animations: [stableKittyStill, stableKittyIdle, stableKittyWalk, stableKittyRun],
	}),
	mixFlags(EntityFlags.Movable));

//stablekittyxmas
export const enum StableKittyXmasAnimation {
	Still = 0,
	Idle = 1,
	Walk = 2,
	Run = 3,
}

const stableKittyXmasStill = [0];
const stableKittyXmasIdle = [0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 0, ...repeat(40, 0)];
const stableKittyXmasWalk = [3, 3, 4, 4, 5, 5, 6, 6, 7, 7];

export const stableKittyXmas = registerMix(n('stableKitty-xmas'),
	mixAnimation(sprites.stableKittyXmas, 14, 11, 18, {
		animations: [stableKittyXmasStill, stableKittyXmasIdle, stableKittyXmasWalk],
	}),
	mixFlags(EntityFlags.Movable));

export const stableKittyHalloween = registerMix(n('stableKittyHalloween'),
	mixAnimation(sprites.stableKittyHalloween, 14, 9, 17, {
		animations: [stableKittyXmasStill, stableKittyXmasIdle, stableKittyXmasWalk],
	}),
	mixFlags(EntityFlags.Movable));

export const stableKittyDoor1 = doodad(n('stable-wall-cat-door1'), sprites.stableExtras_kittyDoor1, 16, 25, 0,
	mixFlags(EntityFlags.StaticY));
export const stableKittyDoor2 = doodad(n('stable-wall-cat-door2'), sprites.stableExtras_kittyDoor2, 16, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(-1));

export const dogHouse = doodad(n('dogHouse'), sprites.wood_doghouse, 4, 62, 0,
	mixColliderRect(-11, -41, 63, 42));

//dog bright
export const enum DogBrightAnimation {
		Still = 0,
		Idle = 1,
		Walk = 2,
	}

const dogBrightStill = [0];
const dogBrightIdle = [0, 0, 0, 0, 8, 9, 10, 11, 12, 13, 13, 13, 13, 13, 13, 14, 15, 16, 8, 0, ...repeat(40, 0)];
const dogBrightWalk = [1, 2, 3, 4, 5, 6, 7];

export const dogBright = registerMix(n('dogBright'), mixOrder(-1),
	mixAnimation(sprites.dogBright, 14, 16, 39, {
		animations: [dogBrightStill, dogBrightIdle, dogBrightWalk],
	}),
	mixFlags(EntityFlags.Movable | EntityFlags.Interactive));

//dog dark
export const enum DogDarkAnimation {
		dog2Idle = 0,
		dog2Head = 1,
		dog2Pat = 2,
	}

const dog2idle = [0];
const dog2head = [0, 1, 2, 3, 4, 5, 6, 6, 6, 6, 6, 6, 5, 7, 8, 9, 10, 0];
const dog2pat = [11, 12, 14, 15];

const dogDarkCollider = mixColliderRounded(-12, -2, 26, 4, 5);

export const dogDark = registerMix(n('dogDark'), mixOrder(-1),
	mixAnimation(sprites.dogDark, 14, 16, 35, {
		repeat: false,
		animations: [dog2idle, dog2head, dog2pat],
	}), dogDarkCollider);

export const dogDarkXmas = registerMix(n('dogDarkXmas'), mixOrder(-1),
	mixAnimation(sprites.dogDarkXmas, 14, 16, 35, {
		repeat: false,
		animations: [dog2idle, dog2head, dog2pat],
	}));

// eyes

export const eyes = registerMix(n('eyes'),
	mixAnimation(sprites.halo_eyes2, 24, 16, 175, {
		repeat: false,
		animations: [[0], [1]],
		lightSprite: sprites.halo_eyes_light,
	}),
	mixOrder(1));
export const eyesTest = registerMix(n('eyesTest'),
	mixAnimation(sprites.halo_eyes2, 1, 16, 175, {
		repeat: true,
		lightSprite: sprites.halo_eyes_light,
	}),
	mixOrder(1));
// ghosts

const ghostSprite: AnimatedRenderable = {
	frames: [
		sprites.emptySprite2,
		...sprites.ghost1.frames,
	],
	palette: sprites.ghost1.palette,
};

const ghostHoovesSprite: AnimatedRenderable = {
	frames: [
		sprites.emptySprite2,
		...sprites.ghost1_hooves.frames,
		...repeat(17, sprites.emptySprite2),
	],
	palette: sprites.ghost1_hooves.palette,
};

const ghostLightSprite: AnimatedRenderable1 = {
	frames: [
		sprites.emptySprite,
		...sprites.ghost1_light.frames,
	],
};

const ghostHoovesLightSprite: AnimatedRenderable1 = {
	frames: [
		sprites.emptySprite,
		...sprites.ghost1_hooves_light.frames,
	],
};

const ghostFPS = 20;
const ghostDX = 28;
const ghostDYBase = 40;
const ghostDY = [ghostDYBase, ghostDYBase + 7]; // by tombstone
const ghostColor = withAlphaFloat(WHITE, 0.7);
const ghostLightColor = 0x777777ff;
const ghostNone = [0];
const ghostAnim1 = [
	0,
	1, 1,
	2, 2,
	3, 3,
	4, 4,
	5, 5,
	6, 6,
	7, 7,
	8, 8,
	...repeat(10, 9),
	10,
	...repeat(3, 11),
	12,
	...repeat(14, 13),
	14, 14,
	...repeat(10, 15),
	16,
	17,
	18,
	19,
	20,
	0,
];

const ghostAnim2 = [
	0,
	21, 21,
	22, 22,
	23, 23,
	24, 24,
	25, 25,
	...repeat(10, 26),
	27,
	28,
	...repeat(4, 29),
	30,
	31,
	32,
	...repeat(10, 33),
	34,
	35,
	36,
	37,
	0,
];

const ghostAnim3 = [
	0,
	38, 38,
	39, 39,
	40, 40,
	41, 41,
	42, 42,
	43, 43,
	44, 44,
	45, 45,
	46, 46,
	47, 47,
	48, 48,
	...repeat(10, 49),
	50,
	51, 51,
	52, 52,
	53, 53,
	54, 54,
	55, 55,
	56, 56,
	57, 57,
	58,
	59,
	60,
	61,
	62,
	63,
	64,
	65,
	66,
	67,
	0,
];

export const enum GhostAnimation {
	None = 0,
	Anim1 = 1,
	Anim2 = 2,
	Anim3 = 3,
}

const createGhost = (tomb: number) => {
	const anim = mixAnimation(ghostSprite, ghostFPS, ghostDX, ghostDY[tomb], {
		color: ghostColor,
		repeat: false,
		animations: [ghostNone, ghostAnim1, ghostAnim2, ghostAnim3],
		lightSprite: ghostLightSprite,
	});

	return registerMix(n(`ghost-${tomb + 1}`),
		anim,
		base => {
			base.order = -1;
			base.lightSpriteColor = ghostLightColor;
		});
};

const createGhostHooves = (tomb: number) => {
	const anim = mixAnimation(ghostHoovesSprite, ghostFPS, ghostDX, ghostDY[tomb], {
		color: ghostColor,
		repeat: false,
		animations: [ghostNone, ghostAnim1, ghostAnim2, ghostAnim3],
		lightSprite: ghostHoovesLightSprite,
	});

	return registerMix(n(`ghost-hooves-${tomb + 1}`),
		anim,
		base => {
			base.order = -1;
			base.lightSpriteColor = ghostLightColor;
		});
};

export const ghost1 = createGhost(0);
export const ghost2 = createGhost(1);
export const ghostHooves1 = createGhostHooves(0);
export const ghostHooves2 = createGhostHooves(1);

// clouds

const cloudSprite = sprites.cloud.shadow;

export const cloud = registerMix(n('cloud'),
	mixDrawShadow(sprites.cloud, Math.floor(cloudSprite.w / 2), cloudSprite.h, CLOUD_SHADOW_COLOR),
	mixFlags(EntityFlags.StaticY | EntityFlags.Decal | EntityFlags.Movable));

// vegetation

const largeLeafedBushLarge = mixColliderRounded(-14, -6, 28, 12, 2, false);
const largeLeafedBushSmall = mixColliderRounded(-8, -4, 16, 8, 2, false);

export const largeLeafedBush1 = registerMix(n('large-leafed-bush-1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.large_leafed_bush_1, dx: 17, dy: 23, palette: 0 },
		winter: { palette: 1 },
	}),
	largeLeafedBushLarge);

export const largeLeafedBush2 = registerMix(n('large-leafed-bush-2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.large_leafed_bush_2, dx: 17, dy: 23, palette: 0 },
		winter: { palette: 1 },
	}),
	largeLeafedBushLarge);

export const largeLeafedBush3 = registerMix(n('large-leafed-bush-3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.large_leafed_bush_3, dx: 12, dy: 17, palette: 0 },
		winter: { palette: 1 },
	}),
	largeLeafedBushSmall);

export const largeLeafedBush4 = registerMix(n('large-leafed-bush-4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.large_leafed_bush_4, dx: 12, dy: 17, palette: 0 },
		winter: { palette: 1 },
	}),
	largeLeafedBushSmall);

// cliffs

const cliffTall = false;
const cliffColliderTop = mixColliderRect(-16, 0, 32, 1, cliffTall);
const cliffColliderLeft = mixColliderRect(-18, 0, 6, 24, cliffTall);
const cliffColliderRight = mixColliderRect(12, 0, 6, 24, cliffTall);
const cliffColliderTrimLeft = mixColliderRect(-16, 0, 16, 24, cliffTall);
const cliffColliderTrimRight = mixColliderRect(0, 0, 16, 24, cliffTall);

const cliffColor = 0x908d7cff;
const cliffExtra = mixMinimap(cliffColor, rect(-1, 0, 1, 1));

function cliffOffset(name: string, sprite: PaletteRenderable, dx: number, dy: number, ...other: MixinEntity[]) {
	return registerMix(name,
		mixDrawSeasonal({
			summer: { sprite, dx, dy, palette: 0 },
			autumn: { palette: 1 },
			winter: { palette: 2 },
		}),
		mixFlags(EntityFlags.StaticY),
		...other);
}

function cliff(name: string, sprite: PaletteRenderable, ...other: MixinEntity[]) {
	return cliffOffset(name, sprite, Math.floor((sprite.color!.w + sprite.color!.ox) / 2), sprite.color!.oy,
		mixFlags(EntityFlags.StaticY),
		...other);
}

function cliffDecal(name: string, sprite: PaletteRenderable, dx: number, dy: number, ...other: MixinEntity[]) {
	return cliffOffset(name, sprite, dx, dy, mixFlags(EntityFlags.Decal),
		...other);
}

export const cliffWallDiag1 = cliff(n('cliff-sw'), sprites.cliffs_grass_sw,
	mixColliders(
		...taperColliderSW(-16, -3, 32, 25, cliffTall),
		collider(-16, 22, 35, 24 * 2 + 7, cliffTall),
		...taperColliderNE(-16, 22 + 24 * 2 + 7, 32, 24, cliffTall),
	),
	mixMinimap(cliffColor, rect(-1, 0, 1, 4)));

export const cliffWallDiag2 = cliff(n('cliff-se'), sprites.cliffs_grass_se,
	mixColliders(
		...taperColliderSE(-16, -3, 32, 25, cliffTall),
		collider(-19, 22, 35, 24 * 2 + 7, cliffTall),
		...taperColliderNW(-16, 22 + 24 * 2 + 7, 32, 24, cliffTall),
	),
	mixMinimap(cliffColor, rect(-1, 0, 1, 4)));

const cliffSCollider = mixColliderRect(-16, -3, 32, 24 * 3 + 8, cliffTall);

export const cliffWall1 = cliff(n('cliff-s1'), sprites.cliffs_grass_s1,
	cliffSCollider,
	mixMinimap(cliffColor, rect(-1, 0, 1, 3)));

export const cliffWall2 = cliff(n('cliff-s2'), sprites.cliffs_grass_s2,
	cliffSCollider,
	mixMinimap(cliffColor, rect(-1, 0, 1, 3)));

export const cliffWall3 = cliff(n('cliff-s3'), sprites.cliffs_grass_s3,
	cliffSCollider,
	mixMinimap(cliffColor, rect(-1, 0, 1, 3)));

export const cliffSb = cliff(n('cliff-sb'), sprites.cliffs_grass_sb,
	cliffSCollider,
	mixMinimap(cliffColor, rect(-1, 0, 1, 3)));

export const cliffSbEntrance = cliff(n('cliff-sb-entrance'), sprites.cliffs_grass_sb,
	mixColliderRect(-16, -3, 32, 24 * 3, cliffTall),
	mixMinimap(cliffColor, rect(-1, 0, 1, 3)));

const cliffNWColliders = mixColliders(...skewColliderNW(0, -8, 16, 42, cliffTall));
const cliffNEColliders = mixColliders(...skewColliderNE(-22, 0, 22, 24, cliffTall));

const cliffColliderTrimLeftBot = mixColliders(
	collider(-16, 0, 16, 17, cliffTall),
	...taperColliderNW(-16, 17, 16, 11, cliffTall),
);

const cliffColliderTrimRightBot = mixColliders(
	collider(0, 0, 16, 17, cliffTall),
	...taperColliderNE(0, 17, 16, 11, cliffTall),
);

export const cliffDiag1 = cliff(n('cliff-top-nw'), sprites.cliffs_grass_top_nw, cliffNWColliders, cliffExtra);
export const cliffHor = cliff(n('cliff-top-n'), sprites.cliffs_grass_top_n, cliffColliderTop, cliffExtra);
export const cliffDiag2 = cliff(n('cliff-top-ne'), sprites.cliffs_grass_top_ne, cliffNEColliders, cliffExtra);
export const cliffVer1 = cliffOffset(n('cliff-top-w'), sprites.cliffs_grass_top_w, 16, 0, cliffColliderLeft, cliffExtra);
export const cliffVer2 = cliff(n('cliff-top-e'), sprites.cliffs_grass_top_e, cliffColliderRight, cliffExtra);

export const cliffSideLeft1 = cliffDecal(
	n('cliff-top-trim-left'), sprites.cliffs_grass_top_trim_left, 16, 0, cliffColliderTrimRight, mixOrder(1));
export const cliffSideLeft2 = cliffDecal(
	n('cliff-mid-trim-left'), sprites.cliffs_grass_mid_trim_left, 16, 0, cliffColliderTrimRight, mixOrder(1));
export const cliffSideLeft3 = cliffDecal(
	n('cliff-bot-trim-left'), sprites.cliffs_grass_bot_trim_left, 16, 0, cliffColliderTrimRightBot, mixOrder(1));

export const cliffSideRight1 = cliffDecal(
	n('cliff-top-trim-right'), sprites.cliffs_grass_top_trim_right, 16, 0, cliffColliderTrimLeft);
export const cliffSideRight2 = cliffDecal(
	n('cliff-mid-trim-right'), sprites.cliffs_grass_mid_trim_right, 16, 0, cliffColliderTrimLeft);
export const cliffSideRight3 = cliffDecal(
	n('cliff-bot-trim-right'), sprites.cliffs_grass_bot_trim_right, 16, 0, cliffColliderTrimLeftBot);

export const cliffDecal1 = cliffDecal(n('cliff-decal-1'), sprites.cliffs_grass_decal_1, 14, 1, mixOrder(2));
export const cliffDecal2 = cliffDecal(n('cliff-decal-2'), sprites.cliffs_grass_decal_2, 14, 1, mixOrder(2));
export const cliffDecal3 = cliffDecal(n('cliff-decal-3'), sprites.cliffs_grass_decal_3, 16, -2, mixOrder(2));
export const cliffDecalL = cliffDecal(n('cliff-decal-l'), sprites.cliffs_grass_decal_l, 15, 1, mixOrder(2));
export const cliffDecalR = cliffDecal(n('cliff-decal-r'), sprites.cliffs_grass_decal_r, 16, 1, mixOrder(2));

// cave

const caveTall = true;
const caveCollider = mixColliderRect(-16, 0, 32, 24, caveTall);
const caveColliderTop = mixColliderRect(-16, 0, 32, 24, caveTall);
const caveColliderLeft = mixColliderRect(-18, 0, 24, 24, caveTall);
const caveColliderRight = mixColliderRect(-16, 0, 34, 24, caveTall);
const caveColliderTrimLeft = mixColliderRect(-16, 0, 16, 24, caveTall);
const caveColliderTrimRight = mixColliderRect(0, 0, 16, 24, caveTall);

const caveColor = 0x6a6f73ff;
const caveExtra = mixMinimap(caveColor, rect(-1, 0, 1, 1));

function caveOffset(name: string, sprite: PaletteRenderable, dx: number, dy: number, ...other: MixinEntity[]) {
	return registerMix(name,
		mixDrawSeasonal({
			summer: { sprite, dx, dy, palette: 0 },
			autumn: { palette: 1 },
			winter: { palette: 2 },
		}),
		mixFlags(EntityFlags.StaticY),
		...other);
}

function cave(name: string, sprite: PaletteRenderable, ...other: MixinEntity[]) {
	return caveOffset(name, sprite, Math.floor((sprite.color!.w + sprite.color!.ox) / 2), sprite.color!.oy,
		...other);
}

function caveDecal(name: string, sprite: PaletteRenderable, dx: number, dy: number, ...other: MixinEntity[]) {
	return caveOffset(name, sprite, dx, dy, mixFlags(EntityFlags.Decal),
		...other);
}

export const caveSW = cave(n('cave-sw'), sprites.cave_walls_sw,
	mixColliders(
		collider(-16, -3, 35, 24 * 2 + 7 + 25, caveTall),
		...taperColliderNE(-16, 22 + 24 * 2 + 7, 32, 24, caveTall),
	),
	mixMinimap(caveColor, rect(-1, 0, 1, 4)));

export const caveSE = cave(n('cave-se'), sprites.cave_walls_se,
	mixColliders(
		collider(-19, -3, 35, 24 * 2 + 7 + 25, caveTall),
		...taperColliderNW(-16, 22 + 24 * 2 + 7, 32, 24, caveTall),
	),
	mixMinimap(caveColor, rect(-1, 0, 1, 4)));

const caveSCollider = mixColliderRect(-16, -3, 32, 24 * 3 + 8, caveTall);

export const caveS1 = cave(n('cave-s1'), sprites.cave_walls_s1,
	caveSCollider,
	mixMinimap(caveColor, rect(-1, 0, 1, 3)));

export const caveS2 = cave(n('cave-s2'), sprites.cave_walls_s2,
	caveSCollider,
	mixMinimap(caveColor, rect(-1, 0, 1, 3)));

export const caveS3 = cave(n('cave-s3'), sprites.cave_walls_s3,
	caveSCollider,
	mixMinimap(caveColor, rect(-1, 0, 1, 3)));

export const caveSb = cave(n('cave-sb'), sprites.cave_walls_sb,
	caveSCollider,
	mixMinimap(caveColor, rect(-1, 0, 1, 3)));

const caveNWColliders = mixColliders(...triangleColliderNW(0, 0, 21, 24, caveTall));
const caveNEColliders = mixColliders(...triangleColliderNE(-22, 0, 21, 24, caveTall));

const caveColliderTrimLeftBot = mixColliders(
	collider(-16, 0, 16, 17, caveTall),
	...taperColliderNW(-16, 17, 16, 11, caveTall),
);

const caveColliderTrimRightBot = mixColliders(
	collider(0, 0, 16, 17, caveTall),
	...taperColliderNE(0, 17, 16, 11, caveTall),
);

export const caveTopNW = cave(n('cave-top-nw'), sprites.cave_walls_top_nw, caveNWColliders, caveExtra);
export const caveTopN = cave(n('cave-top-n'), sprites.cave_walls_top_n, caveColliderTop, caveExtra);
export const caveTopNE = cave(n('cave-top-ne'), sprites.cave_walls_top_ne, caveNEColliders, caveExtra);
export const caveTopW = caveOffset(n('cave-top-w'), sprites.cave_walls_top_w, 16, 0, caveColliderLeft, caveExtra);
export const caveTopE = cave(n('cave-top-e'), sprites.cave_walls_top_e, caveColliderRight, caveExtra);
export const caveTopSW = cave(n('cave-top-sw'), sprites.cave_walls_top_sw, caveCollider, caveExtra);
export const caveTopSE = cave(n('cave-top-se'), sprites.cave_walls_top_se, caveCollider, caveExtra);

export const caveTopS1 = cave(n('cave-top-s1'), sprites.cave_walls_top_s1, caveCollider, caveExtra);
export const caveTopS2 = cave(n('cave-top-s2'), sprites.cave_walls_top_s2, caveCollider, caveExtra);
export const caveTopS3 = cave(n('cave-top-s3'), sprites.cave_walls_top_s3, caveCollider, caveExtra);
export const caveTopSb = cave(n('cave-top-sb'), sprites.cave_walls_top_sb, caveCollider, caveExtra);

export const caveMidS1 = cave(n('cave-mid-s1'), sprites.cave_walls_mid_s1, caveCollider, caveExtra);
export const caveMidS2 = cave(n('cave-mid-s2'), sprites.cave_walls_mid_s2, caveCollider, caveExtra);
export const caveMidS3 = cave(n('cave-mid-s3'), sprites.cave_walls_mid_s3, caveCollider, caveExtra);
export const caveMidSb = cave(n('cave-mid-sb'), sprites.cave_walls_mid_sb, caveCollider, caveExtra);

export const caveMidSW1 = cave(n('cave-mid-sw1'), sprites.cave_walls_mid_sw1, caveCollider, caveExtra);
export const caveMidSE1 = cave(n('cave-mid-se1'), sprites.cave_walls_mid_se1, caveCollider, caveExtra);
export const caveMidSW2 = cave(n('cave-mid-sw2'), sprites.cave_walls_mid_sw2, caveCollider, caveExtra);
export const caveMidSE2 = cave(n('cave-mid-se2'), sprites.cave_walls_mid_se2, caveCollider, caveExtra);

export const caveBotS1 = cave(n('cave-bot-s1'), sprites.cave_walls_bot_s1, caveCollider, caveExtra);
export const caveBotS2 = cave(n('cave-bot-s2'), sprites.cave_walls_bot_s2, caveCollider, caveExtra);
export const caveBotS3 = cave(n('cave-bot-s3'), sprites.cave_walls_bot_s3, caveCollider, caveExtra);
export const caveBotSb = cave(n('cave-bot-sb'), sprites.cave_walls_bot_sb, caveCollider, caveExtra);

export const caveBotSW = cave(n('cave-bot-sw'), sprites.cave_walls_bot_sw, caveCollider, caveExtra);
export const caveBotSE = cave(n('cave-bot-se'), sprites.cave_walls_bot_se, caveCollider, caveExtra);

export const caveTopTrim2 = doodad(n('caveTopTrim2'), sprites.cavetrim_cavetrim1, 0, 22, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const caveTopCorner1 = doodad(n('caveTopCorner1'), sprites.cavetrim_corner1, 0, 24, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const caveTopCorner1B = doodad(n('caveTopCorner1B'), sprites.cavetrim_corner1, 0, 24, 1, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const caveTopCorner2 = doodad(n('caveTopCorner2'), sprites.cavetrim_corner2, 0, 24, 0, mixOrder(1), mixFlags(EntityFlags.StaticY)	);

export const caveTopTrimLeft = caveDecal(
	n('cave-top-trim-left'), sprites.cave_walls_top_trim_left, 16, 0, caveColliderTrimRight, mixOrder(1));
export const caveMidTrimLeft = caveDecal(
	n('cave-mid-trim-left'), sprites.cave_walls_mid_trim_left, 16, 0, caveColliderTrimRight, mixOrder(1));
export const caveBotTrimLeft = caveDecal(
	n('cave-bot-trim-left'), sprites.cave_walls_bot_trim_left, 16, 0, caveColliderTrimRightBot, mixOrder(1));

export const caveTopTrimRight = caveDecal(
	n('cave-top-trim-right'), sprites.cave_walls_top_trim_right, 16, 0, caveColliderTrimLeft);
export const caveMidTrimRight = caveDecal(
	n('cave-mid-trim-right'), sprites.cave_walls_mid_trim_right, 16, 0, caveColliderTrimLeft);
export const caveBotTrimRight = caveDecal(
	n('cave-bot-trim-right'), sprites.cave_walls_bot_trim_right, 16, 0, caveColliderTrimLeftBot);

export const caveDecal1 = caveDecal(n('cave-decal-1'), sprites.cave_walls_decal_1, 14, 1, mixOrder(2));
export const caveDecal2 = caveDecal(n('cave-decal-2'), sprites.cave_walls_decal_2, 14, 1, mixOrder(2));
export const caveDecal3 = caveDecal(n('cave-decal-3'), sprites.cave_walls_decal_3, 16, -2, mixOrder(2));
export const caveDecalL = caveDecal(n('cave-decal-l'), sprites.cave_walls_decal_l, 15, 1, mixOrder(2));
export const caveDecalR = caveDecal(n('cave-decal-r'), sprites.cave_walls_decal_r, 16, 1, mixOrder(2));

export const caveFill = registerMix(n('cave-fill'),
	mixDraw(sprites.tile_none, 0, 0),
	mixColliderRect(0, 0, 32, 24, true, true),
	mixFlags(EntityFlags.StaticY));

export const caveCover = registerMix(n('cave-cover'),
	mixDraw(sprites.tile_none, 0, 24),
	mixFlags(EntityFlags.StaticY));

//pipe
export const pipe = doodad(n('pipe'), sprites.pipe, 7, 65, 0,
	mixColliderRounded(-5, 4, 10, 5, 4),
	mixFlags(EntityFlags.StaticY), mixOrder(4));

//stable decals

export const stabletec = doodad(n('stabletec'), sprites.stabletec, 39, 53, 0, mixOrder(1));

//ashesxmas
export const meshuraVertical = doodad(n('meshuraVertical'), sprites.newYears$meshura_vertical, 0, 65, 0, mixOrder(2));
export const meshuraVerticalEndRight = doodad(n('meshuraVerticalEndRight'), sprites.newYears$meshura_verticalEndRight, 0, 65, 0, mixOrder(2));
export const meshuraVerticalEndLeft = doodad(n('meshuraVerticalEndLeft'), sprites.newYears$meshura_verticalEndLeft, -29, 65, 0, mixOrder(2));
export const meshuraHorizontalLeft = doodad(n('meshuraHorizontalLeft'), sprites.newYears$meshura_horizontalLeft, 0, 65, 0, mixOrder(2));
export const meshuraHorizontalRight = doodad(n('meshuraHorizontalRight'), sprites.newYears$meshura_horizontalRight, 5, 65, 0, mixOrder(2));
export const meshuraCorner1 = doodad(n('meshuraCorner1'), sprites.newYears$meshura_corner1, 5, 69, 0, mixOrder(2));
export const meshuraCorner2 = doodad(n('meshuraCorner2'), sprites.newYears$meshura_corner2, 0, 69, 0, mixOrder(2));
export const meshuraCorner3 = doodad(n('meshuraCorner3'), sprites.newYears$meshura_corner3, 5, 65, 0, mixOrder(2));
export const meshuraCorner4 = doodad(n('meshuraCorner4'), sprites.newYears$meshura_corner4, 0, 65, 0, mixOrder(2));
export const meshuraSaloon = doodad(n('meshuraSaloon'), sprites.newYears$meshura_saloon, 0, 102, 0);
export const xmasMeshuraUtility1 = doodad(n('xmasMeshuraUtility1'), sprites.newYears$meshura$utility_utility2, 12, 30, 1, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const xmasMeshuraUtility2 = doodad(n('xmasMeshuraUtility2'), sprites.newYears$meshura$utility_utility1, 12, 59, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const xmasMeshuraUtility3 = doodad(n('xmasMeshuraUtility3'), sprites.newYears$meshura$utility_utility2, 12, 85, 2, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const xmasMeshuraUtility4 = doodad(n('xmasMeshuraUtility4'), sprites.newYears$meshura$utility_utility1, 12, 111, 1, mixFlags(EntityFlags.StaticY), mixOrder(3));
export const xmasMeshuraUtility5 = doodad(n('xmasMeshuraUtility5'), sprites.newYears$meshura$utility_utility2, 12, 137, 0, mixFlags(EntityFlags.StaticY), mixOrder(5));
export const xmasMeshuraDetailed = doodad(n('xmasMeshuraDetailed'), sprites.newYears$meshura_detailed, 33, 23, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const xmasMeshuraDetailedLong = doodad(n('xmasMeshuraDetailedLong'), sprites.newYears$meshura_detailedLong, 96, 23, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const xmasMeshuraTrader1 = doodad(n('xmasMeshuraTrader1'), sprites.newYears$meshura_coppercaps1, 11, 60, 0, mixFlags(EntityFlags.StaticY), mixOrder(3));
export const xmasMeshuraTrader2 = doodad(n('xmasMeshuraTrader2'), sprites.newYears$meshura_coppercaps2, 11, 60, 1, mixFlags(EntityFlags.StaticY), mixOrder(3));

export const xmasMeshuraSaloonEntrance = doodad(n('xmasMeshuraSaloonEntrance'), sprites.newYears$meshura_saloonEntrance, 31, 76, 1, mixFlags(EntityFlags.StaticY), mixOrder(3));
export const xmasMeshuraWall1 = doodad(n('xmasMeshuraWall1'), sprites.newYears$meshura_wall1, 0, 23, 1, mixFlags(EntityFlags.StaticY), mixOrder(3));
export const xmasMeshuraWall2 = doodad(n('xmasMeshuraWall2'), sprites.newYears$meshura_wall2, 0, 23, 1, mixFlags(EntityFlags.StaticY), mixOrder(3));

export const stablexmastree2 = doodad(n('stablexmastree2'), sprites.stable_xmastree2, 41, 95, 0,
	mixColliderRounded(-43, -4, 85, 25, 6),
	mixCover(-23, -68, 0, 0),
	mixFlags(EntityFlags.SeeThrough),
	mixLightSprite(sprites.stablexmastree, WHITE, 41, 95));
//	mixLights(
//	lights(0x446a27ff, 0, 0, 128, 128),
//	lights(0xff5e63ff, -24, -57, 150, 150),
//	lights(0x446a27ff, 0, 0, 128, 128),
//	lights(0x5e5effff, 27, -5, 10, 10)));
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)
//	mixLight(0xef0, 0, 0, 150, 150)

export const stablexmastreestump = doodad(n('stablexmastreestump'), sprites.stable_xmastreestump, 10, 5, 0);

//stable

export const stablemedicalsofa1 = doodad(n('stable-medicalsofa1'), sprites.stableSofa_sofa1Right, -6, 19, 0, mixColliderRect(10, -4, 30, 10));

export const stablemedicalsofa2 = doodad(n('stable-medicalsofa2'), sprites.stableSofa_sofa2Right, 0, 118, 0,
	mixColliders(
		collider(10, -4, 30, 10),
		collider(0, -100, 22, 100, true, true)
	));

export const erPanel = doodad(n('erPanel'), sprites.stableEntrancePanel, 18, 44, 0,
	mixColliderRounded(-24, 9, 50, 18, 5, true));

//stable door entrance vaultdoor
export const vaultdoorInside = doodad(n('vaultdoorinside'), sprites.vaultdoor_inside, 46, 102, 0,
	mixColliderRounded(-48, 0, 96, 0, 0, true),
	mixFlags(EntityFlags.StaticY));

export const vaultdoorOutside = doodad(n('vaultdooroutside'), sprites.vaultdoor_outside, 16, 113, 0);


export const stableWallShadowSmall = doodad(n('stableWallShadowSmall'), sprites.stableExtras_wallShadowSmall, 0, -12);

export const ventFanOn = registerMix(n('vent-fan-on'),
	mixAnimation(sprites.stable_vent_fan_on, 5, 12, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const ventFanOnGarden = registerMix(n('ventFanOnGarden'),
	mixAnimation(sprites.stable_vent_fan_on, 5, 12, 96),
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const ventFanOff = doodad(n('vent-fan-off'), sprites.stableExtras_ventFanOff, 12, 65, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const benchMetal = doodad(n('metal-bench'), sprites.metal_bench1, 10, 5, 0,
	mixFlags(EntityFlags.StaticY));
export const benchMetal2 = doodad(n('benchMetal2'), sprites.metal_bench2, 34, 8, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const benchMetalLong = doodad(n('benchMetalLong'), sprites.metal_benchLong, 55, 8, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const radio1 = doodad(n('radio1'), sprites.misc2_radio1, 8, 14, 0,
	mixColliderRect(-10, 2, 19, 4),
	mixFlags(EntityFlags.StaticY));

export const radio1Tall = doodad(n('radio1Tall'), sprites.misc2_radio1, 8, 34, 0, mixFlags(EntityFlags.Critter));
export const radio1Tall2 = doodad(n('radio1Tall2'), sprites.misc2_radio1, 8, 53, 0, mixFlags(EntityFlags.Critter), mixOrder(1));
export const radio1Tall3 = doodad(n('radio1Tall3'), sprites.misc2_radio1, 8, 80, 0, mixFlags(EntityFlags.Critter), mixOrder(1));

const radioFrames = [0, 1, 2, 1];
export const radiosetMicOnly = doodad(n('radiosetMicOnly'), sprites.misc7_radiosetMicOnly, 2, 11, 0);

export const radiosetFull = registerMix(n('radiosetFull'), mixColliderRect(-15, -2, 29, 8),
	mixAnimation(sprites.radioset_radiosetFull, 4, 14, 8, {
		animations: [radioFrames],
		lightSprite: sprites.radiosetFull_light
	}));
export const radiosetMic = registerMix(n('radiosetMic'), mixColliderRect(-10, -2, 19, 8),
	mixAnimation(sprites.radioset_radiosetMic, 4, 9, 8, {
		animations: [radioFrames],
		lightSprite: sprites.radiosetMic_light
	}));
export const radiosetNoClicker = registerMix(n('radiosetNoClicker'), mixColliderRect(-15, -2, 29, 8),
	mixAnimation(sprites.radioset_radiosetNoClicker, 4, 14, 8, {
		animations: [radioFrames],
		lightSprite: sprites.radiosetNoClicker_light
	}));
export const radiosetNoSpeaker = registerMix(n('radiosetNoSpeaker'), mixColliderRect(-10, -2, 19, 8),
	mixAnimation(sprites.radioset_radiosetNoSpeaker, 4, 9, 8, {
		animations: [radioFrames],
		lightSprite: sprites.radiosetNoSpeaker_light
	}));
export const radiosetRadio = registerMix(n('radiosetRadio'), mixColliderRect(-9, -2, 19, 8),
	mixAnimation(sprites.radioset_radiosetRadio, 4, 8, 8, {
		animations: [radioFrames],
		lightSprite: sprites.radiosetRadio_light
	}));
export const radiosetRadioTall = registerMix(n('radiosetRadioTall'), mixOrder(1),
	mixAnimation(sprites.radioset_radiosetRadio, 4, 8, 26, {
		animations: [radioFrames],
		lightSprite: sprites.radiosetRadio_light
	}));

export const radio2 = registerMix(n('radio2'), mixColliderRect(-11, -5, 23, 10),
	mixAnimation(sprites.radioset_radio, 4, 9, 23, {
		animations: [radioFrames],
		lightSprite: sprites.radio2_light
	}));

export const nightstand1 = doodad(n('nightstand1'), sprites.nightstand1, 11, 22, 0, mixColliderRect(-14, -4, 29, 11), mixFlags(EntityFlags.StaticY));
export const nightstand1side = doodad(n('nightstand1side'), sprites.nightstand1side, 11, 22, 0, mixColliderRect(-14, -4, 29, 11), mixFlags(EntityFlags.StaticY));
export const nightstand2 = doodad(n('nightstand2'), sprites.nightstand2, 19, 18, 0,
	mixColliderRect(-22, -2, 43, 8),
	mixFlags(EntityFlags.StaticY));

export const microwave = doodad(n('microwave'), sprites.microwave, 13, 21, 0,
	mixColliderRounded(-13, -5, 26, 10, 0, false),
	mixFlags(EntityFlags.StaticY));

export const microwaveTall = doodad(n('microwave-tall'), sprites.microwave, 13, 40, 0);

export const extinguisher1wallmount = doodad(n('extinguisher1wallmount'), sprites.misc2_extinguisher, 11, 45, 0,
	mixColliderRect(-19, 2, 34, 6),
	mixInteract(-11, -39, 20, 27, 2),
	mixOrder(1));

export const extinguisher1wallmountGlass = doodad(n('extinguisher1wallmountGlass'), sprites.glass_extinguisher, 7, 36, 0,
	mixOrder(2));

export const extinguisher1held = collectable(n('extinguisher1held'), sprites.mischeld1_extinguisherheld, 0, mixPickable(29, 46));

export const intercom = doodad(n('intercom'), sprites.intercom, 6, 35, 0,
	mixFlags(EntityFlags.Critter | EntityFlags.StaticY), mixOrder(1));

//posters
export const posterPeace = doodad(n('poster-peace'), sprites.poster_peace, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterPeaceTall = doodad(n('poster-peace-tall'), sprites.poster_peace, 18, 63, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterHardwork = doodad(n('poster-hardwork'), sprites.poster_hardwork, 14, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterHardworkTall = doodad(n('poster-hardwork-tall'), sprites.poster_hardwork, 14, 61, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterPinkie = doodad(n('poster-pinkie'), sprites.poster_pinkie, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterPinkieTall = doodad(n('poster-pinkie-Tall'), sprites.poster_pinkie, 18, 63, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterSafe = doodad(n('poster-safe'), sprites.poster_safe, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterSafeTall = doodad(n('poster-safe-Tall'), sprites.poster_safe, 18, 63, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterTwilight = doodad(n('poster-twilight'), sprites.poster_twilight, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterTwilightTall = doodad(n('poster-twilight-Tall'), sprites.poster_twilight, 18, 63, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterVictory = doodad(n('poster-victory'), sprites.poster_victory, 0, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterVictoryTall = doodad(n('poster-victory-tall'), sprites.poster_victory, 18, 55, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterVictory2 = doodad(n('poster-victory2'), sprites.poster_victory2, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterVictory2Tall = doodad(n('poster-victory2-Tall'), sprites.poster_victory2, 18, 65, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterVictoryTall2 = doodad(n('posterVictoryTall2'), sprites.poster_victory, 18, 51, 0, mixOrder(1));
export const posterVictory2Tall2 = doodad(n('posterVictory2Tall2'), sprites.poster_victory2, 18, 55, 0, mixOrder(1));

export const posterHangTall = doodad(n('posterHangTall'), sprites.poster_hang, 18, 63, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterPoolTall = doodad(n('posterPoolTall'), sprites.poster_pool, 18, 63, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterWoodenboard = doodad(n('poster-woodenboard'), sprites.poster_woodenboard, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterWoodenboardTall = doodad(n('poster-woodenboard-Tall'), sprites.poster_woodenboard, 18, 55, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough),
	mixCover(-18, -44, 0, 0), mixOrder(1));

export const posterWoodenboardTallSecurity = doodad(n('poster-woodenboard-Tall-Security'), sprites.poster_woodenboard, 18, 52, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough),
	mixCover(-22, -57, 0, 0), mixOrder(1));
export const posterWoodenboardTallSecurityNoCover = doodad(n('posterWoodenboardTallSecurityNoCoverNoCover'), sprites.poster_woodenboard, 18, 52, 0, mixOrder(1));

export const posterholder = doodad(n('posterholder'), sprites.misc3_posterholder, 22, 68, 0,
	mixLightSprite(sprites.posterholder, WHITE, 5, 63), mixOrder(2), mixLight(0xffffff20, 0, 40, 109, 107));

export const posterholderSafe = doodad(n('posterholderSafe'), sprites.misc3_posterholder, 22, 68, 0,
	mixLightSprite(sprites.posterholder, WHITE, 5, 65), mixOrder(2), mixLight(0xffffff20, 0, 40, 109, 107));

export const posterholderwork = doodad(n('posterholderwork'), sprites.misc3_posterholderwork, 18, 66, 0,
	mixLightSprite(sprites.posterholderwork, WHITE, 4, 61), mixOrder(2), mixLight(0xffffff20, 0, 40, 101, 105));

export const posterSaloon = doodad(n('posterSaloon'), sprites.posterSaloon, 18, 60, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterSport = doodad(n('posterSport'), sprites.poster_sport, 18, 0, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const posterSportTall = doodad(n('posterSportTall'), sprites.poster_sport, 18, 63, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));
//medical items
export const syringered = collectable(n('syringe-red'), sprites.syringe_red, 0, mixPickable(29, 43));
export const syringeblue = collectable(n('syringe-blue'), sprites.syringe_blue, 0, mixPickable(29, 43));
export const syringegreen = collectable(n('syringe-green'), sprites.syringe_green, 0, mixPickable(29, 43));
export const syringeorange = collectable(n('syringe-orange'), sprites.syringe_orange, 0, mixPickable(29, 43));

export const potiongreen = collectable(n('potion-green'), sprites.potions_potion, 0, mixPickable(29, 46));
export const potionred = collectable(n('potion-red'), sprites.potions_potion, 1, mixPickable(29, 46));
export const potionorange = collectable(n('potion-orange'), sprites.potions_potion, 2, mixPickable(29, 46));
export const potionmagenta = collectable(n('potion-magenta'), sprites.potions_potion, 3, mixPickable(29, 46));
export const potionpurple = collectable(n('potion-purple'), sprites.potions_potion, 4, mixPickable(29, 46));
export const medicineCarex = doodad(n('medicine_carex'), sprites.carex, 5, 2, 0, mixPickable(31, 43), mixLightSprite(sprites.light_carex, 0xc5003aff, 5, 2), mixFlags(EntityFlags.Usable));

export const clipboardheld = collectable(n('clipboard-held'), sprites.clipboardheld, 0, mixPickable(29, 50));

export const medicalCabinetItems = [
	syringered, syringeorange, syringeblue, syringegreen, potionred, potionorange, potionmagenta, potionpurple, potiongreen, clipboardheld,
];

//food
export const bowl1 = doodad(n('bowl1'), sprites.food_bowl1, 10, 18, 0);
export const bowl2 = doodad(n('bowl2'), sprites.food_bowl2, 10, 18, 0);
export const bowl2Tall = doodad(n('bowl2Tall'), sprites.food_bowl2, 10, 31, 0, mixOrder(1));
export const bowl3 = doodad(n('bowl3'), sprites.food_bowl3, 10, 18, 0);
export const bowl4 = doodad(n('bowl4'), sprites.food_bowl4, 12, 18, 0);

export const chickenplate1 = doodad(n('chickenplate1'), sprites.food2_chicken1, 10, 7, 0);

export const chicken1held = collectable(n('chicken1held'), sprites.food2_chicken1held, 0, mixPickable(26, 45), mixFlags(EntityFlags.Usable));
export const chicken1held2 = collectable(n('chicken1held2'), sprites.food2_chicken1held2, 0, mixPickable(26, 45), mixFlags(EntityFlags.Usable));
export const chicken1held3 = collectable(n('chicken1held3'), sprites.food2_chicken1held3, 0, mixPickable(26, 45), mixFlags(EntityFlags.Usable));
export const chicken1eaten = collectable(n('chicken1eaten'), sprites.food2_chicken1eaten, 0, mixPickable(29, 44));

export const potato = collectable(n('potato'), sprites.food3_potato, 0, mixPickable(31, 46), mixFlags(EntityFlags.Usable));
export const radish = collectable(n('radish'), sprites.food3_radish, 0, mixPickable(32, 48), mixFlags(EntityFlags.Usable));
export const pumpkinSlice = collectable(n('pumpkinSlice'), sprites.food3_pumpkin, 0, mixPickable(30, 48), mixFlags(EntityFlags.Usable));

export const soup1 = doodad(n('soup1'), sprites.food_soup1, 9, 0, 0);
export const soup1Tall = doodad(n('soup1Tall'), sprites.food_soup1, 9, 32, 0);
export const soup1Tall2 = doodad(n('soup1Tall2'), sprites.food_soup1, 9, 47, 0);
export const pie1 = doodad(n('pie1'), sprites.food_pie1, 8, 2, 0);
export const cookies1 = doodad(n('cookies1'), sprites.food_cookies, 9, 1, 0,
	mixFlags(EntityFlags.Interactive),
	base => base.interactRange = 5,
	mixInteractAction(InteractAction.GiveCookie1),
	mixInteract(-8, 0, 18, 14));
export const cookies1Tall = doodad(n('cookies1Tall'), sprites.food_cookies, 9, 12, 0,
	mixFlags(EntityFlags.Interactive),
	base => base.interactRange = 5,
	mixInteractAction(InteractAction.GiveCookie1),
	mixInteract(-8, -11, 18, 14));
export const cookies1Tall2 = doodad(n('cookies1Tall2'), sprites.food_cookies, 9, 35, 0,
	mixFlags(EntityFlags.Interactive),
	base => base.interactRange = 5,
	mixInteractAction(InteractAction.GiveCookie1),
	mixInteract(-8, -34, 18, 14));

export const muffin1 = collectable(n('muffin1'), sprites.food_muffin1, 0, mixPickable(29, 47), mixFlags(EntityFlags.Usable));
export const muffin1tall = doodad(n('muffin1-tall'), sprites.food_muffin1, 3, 64, 0);
export const salad1 = doodad(n('salad1'), sprites.food_salad1, 9, 0, 0);

export const sgushenka = collectable(n('sgushenka'), sprites.food3_sgushenkaHeld, 0, mixPickable(31, 50));
export const sgushenkaPlaced = doodad(n('sgushenkaPlaced'), sprites.food3_sgushenka, 3, 9, 0);
export const mre1 = collectable(n('mre1'), sprites.food3_mreheld, 0, mixPickable(32, 51), mixFlags(EntityFlags.Usable));

export const stick1empty = collectable(n('stick1empty'), sprites.meat_stick1empty, 0, mixPickable(24, 45));
export const stick2empty = collectable(n('stick2empty'), sprites.meat_stick2empty, 0, mixPickable(26, 45));
export const stick1meat1 = collectable(n('stick1meat1'), sprites.meat_stick1meat1, 0, mixPickable(24, 45), mixFlags(EntityFlags.Usable));
export const stick2meat1 = collectable(n('stick2meat1'), sprites.meat_stick2meat1, 0, mixPickable(25, 45), mixFlags(EntityFlags.Usable));
export const stick1meat2 = collectable(n('stick1meat2'), sprites.meat_stick1meat1, 1, mixPickable(24, 45), mixFlags(EntityFlags.Usable));
export const stick2meat2 = collectable(n('stick2meat2'), sprites.meat_stick2meat1, 1, mixPickable(25, 45), mixFlags(EntityFlags.Usable));

export const pizzaHeld0 = collectable(n('pizzaHeld0'), sprites.pizza_pizza, 0, mixPickable(31, 48), mixFlags(EntityFlags.Usable));
export const pizzaHeld1 = collectable(n('pizzaHeld1'), sprites.pizza_pizzaMeat, 0, mixPickable(31, 52), mixFlags(EntityFlags.Usable));
export const pizzaHeld2 = collectable(n('pizzaHeld2'), sprites.pizza_pizzaPineapple, 0, mixPickable(31, 52), mixFlags(EntityFlags.Usable));
export const pizzaHeld3 = collectable(n('pizzaHeld3'), sprites.pizza_pizzaSpoiled, 0, mixPickable(31, 52), mixFlags(EntityFlags.Usable));

export const pizzaBoxMeat = doodad(n('pizzaBoxMeat'), sprites.pizza_pizzaBoxMeat, 17, 15, 0,
	mixColliderRect(-15, -11, 31, 23, false),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-15, -11, 31, 16, 2));

export const pizzaBoxPineapple = doodad(n('pizzaBoxPineapple'), sprites.pizza_pizzaBoxPineapple, 17, 15, 0,
	mixColliderRect(-15, -11, 31, 23, false),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-15, -11, 31, 16, 2));

export const pizzaBoxSpoiled = doodad(n('pizzaBoxSpoiled'), sprites.pizza_pizzaBoxSpoiled, 17, 15, 0,
	mixColliderRect(-15, -11, 31, 23, false),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-15, -11, 31, 16, 2),
	mixInteractAction(InteractAction.GiveSpoiledPizza));

export const pizzaSpoiledLying = registerMix(n('pizzaSpoiledLying'), mixAnimation(sprites.pizza_pizzaSpoiledLying, 12, 13	, 10),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-14, 4, 24, 12, 1),
	mixInteractAction(InteractAction.GiveSpoiledPizza));

export const gingerbreadhouse = doodad(n('gingerbreadhouse'), sprites.food2_gingerbreadhouse, 14, 19, 0, mixColliderRect(-14, -4, 28, 18, false));
export const croissant1 = doodad(n('croissant1'), sprites.food2_croissant1, 10, 5, 0);
export const croissant1Tall = doodad(n('croissant1Tall'), sprites.food2_croissant1, 10, 20, 0);
export const croissant2 = doodad(n('croissant2'), sprites.food2_croissant2, 10, 5, 0);
export const croissant1held = collectable(n('croissant1held'), sprites.food2_croissant1held, 0, mixPickable(29, 46));
export const croissant2held = collectable(n('croissant2held'), sprites.food2_croissant2held, 0, mixPickable(29, 46));

export const mug1tall = doodad(n('mug1tall'), sprites.drinks2_mug1, 3, 20, 0, mixInteract(-2, -19, 6, 7, 4));
export const tablefan1 = doodad(n('tablefan1'), sprites.tablefan1, 5, 14, 0);
export const tablefan1tall = doodad(n('tablefan1tall'), sprites.tablefan1, 5, 34, 0);
export const tablefan2 = registerMix(n('tablefan2'), mixAnimation(sprites.tablefan2, 18, 10, 20));
export const tablefan2tall = registerMix(n('tablefan2tall'), mixAnimation(sprites.tablefan2, 18, 10, 40));
export const mediumfan = registerMix(n('mediumfan'), mixAnimation(sprites.mediumfan, 8, 11, 20),
	mixColliderRounded(-14, -4, 28, 18, 4));

export const floorlamp = registerMix(n('floorlamp'),
	mixDraw(sprites.misc1_lamp, 10, 54, 0),
	mixColliderRounded(-11, -3, 24, 14, 5),
	mixLightSprite(sprites.light_floorlamp, 0xffffd2ff, 10, 54),
	mixLight(0xafb148ff, 0, -5, 197, 195),
	mixFlags(EntityFlags.OnOff));

export const floorhanger = doodad(n('floorhanger'), sprites.misc2_floorhanger, 10, 55, 0, mixColliderRounded(-10, -8, 22, 9, 4));
export const teapot1 = doodad(n('teapot1'), sprites.food_teapot1, 6, 10, 0);
export const teapot1tall = doodad(n('teapot1tall'), sprites.food_teapot1, 6, 25, 0, mixInteract(-6, -25, 13, 15, 4), mixOrder(1));
export const teapot1held = collectable(n('teapot1held'), sprites.food_teapot1held, 0, mixPickable(28, 51));
export const teapot1heldFree = collectable(n('teapot1heldFree'), sprites.food_teapot1held, 0, mixPickable(28, 51));
export const flowerpot1 = doodad(n('flowerpot1'), sprites.flowerpot1, 5, 19, 0);
export const flowerpot1tall = doodad(n('flowerpot1-tall'), sprites.flowerpot1, 5, 75, 0, mixOrder(1));
export const flowerpot1tall2 = doodad(n('flowerpot1tall2'), sprites.flowerpot1, 5, 31, 0, mixOrder(1));
export const flowerpot1tall3 = doodad(n('flowerpot1tall3'), sprites.flowerpot1, 5, 41, 0, mixOrder(1));

// misc dec
export const trashbin1 = doodad(n('trashbin1'), sprites.misc7_trashbin1, 8, 16, 0, mixColliderRounded(-9, -2, 19, 9, 3, false));

export const mane6shelf = doodad(n('mane6shelf'), sprites.mane6shelf, 26, 71, 0,
	mixCover(-25, -57, 0, 0),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const edibles = [
	{ type: apple.type, text: 'Apple (red)', textMobile: 'Apple (red)' },
	{ type: appleGreen.type, text: 'Apple (green)', textMobile: 'Apple (green)' },
	{ type: orange.type, text: 'Orange', textMobile: 'Orange' },
	{ type: pear.type, text: 'Pear', textMobile: 'Pear' },
	{ type: mango.type, text: 'Mango', textMobile: 'Mango' },
	{ type: banana.type, text: 'Banana', textMobile: 'Banana' },
	{ type: lemon.type, text: 'Lemon', textMobile: 'Lemon' },
	{ type: lime.type, text: 'Lime', textMobile: 'Lime' },
	{ type: carrotHeld.type, text: 'Carrot', textMobile: 'Carrot' },
	{ type: grapesGreen[0].type, text: 'Grape (green)', textMobile: 'Grape (green)' },
	{ type: grapesPurple[0].type, text: 'Grape (purple)', textMobile: 'Grape (purple)' },
	{ type: cookie.type, text: 'Cookie (1)', textMobile: 'Cookie (1)' },
	{ type: cookiePony.type, text: 'Cookie (2)', textMobile: 'Cookie (2)' },
	{ type: candyCane1.type, text: 'Candy cane (1)', textMobile: 'Candy cane (1)' },
	{ type: candyCane2.type, text: 'Candy cane (2)', textMobile: 'Candy cane (2)' },
	{ type: muffin1.type, text: 'Muffin', textMobile: 'Muffin' },
	{ type: pizzaHeld1.type, text: 'Pizza (1)', textMobile: 'Pizza (1)' },
	{ type: pizzaHeld2.type, text: 'Pizza (2)', textMobile: 'Pizza (2)' },
	{ type: sparklecola1.type, text: 'Sparkle-Cola', textMobile: 'Sparkle-Cola' },
	{ type: drinkpink1.type, text: '"Sugar Bomb"', textMobile: '"Sugar Bomb"' },
	{ type: drapis1.type, text: '"Drapis"', textMobile: '"Drapis"' },
	{ type: lemonade2.type, text: 'Bottled lemonade', textMobile: 'Bottled lemonade' },
	{ type: sgushenka.type, text: 'Condensed milk', textMobile: 'Condensed milk' },
	{ type: mre1.type, text: 'MRE', textMobile: 'MRE' },
	{ type: chicken1held.type, text: 'Chicken', textMobile: 'Chicken' },
	{ type: potato.type, text: 'Potato', textMobile: 'Potato' },
	{ type: radish.type, text: 'Radish', textMobile: 'Radish' },
	{ type: pumpkinSlice.type, text: 'Pumpkin', textMobile: 'Pumpkin' },
];

//mainmap
//houses
export const mmWallLeft = doodad(n('mmWallLeft'), sprites.mainmapHouses_wallleft, 11, 49, 0, mixColliderRounded(-21, -115, 24, 117, 0, true));
export const mmWallRight = doodad(n('mmWallRight'), sprites.mainmapHouses_wallright, 0, 49, 0, mixColliderRounded(-4, -115, 24, 117, 0, true));
export const mmWallDoorway = doodad(n('mmWallDoorway'), sprites.mainmapHouses_walldoor, 0, 49, 0, mixColliderRounded(2, -115, 48, 117, 0, true), mixOrder(1));
export const mmWallMiddle1 = doodad(n('mmWallMiddle1'), sprites.mainmapHouses_wallmiddle1, 0, 49, 0, mixColliderRounded(2, -115, 27, 117, 0, true));
export const mmWallMiddle2 = doodad(n('mmWallMiddle2'), sprites.mainmapHouses_wallmiddle2, 0, 49, 0, mixColliderRounded(2, -115, 27, 117, 0, true));
export const mmWallMiddle3 = doodad(n('mmWallMiddle3'), sprites.mainmapHouses_wallmiddle3, 0, 49, 0, mixColliderRounded(2, -115, 27, 117, 0, true));

export const mmRoofLeft = doodad(n('mmRoofLeft'), sprites.mainmapHouses_roofleft, 18, 170, 0, mixColliderRect(-33, -24, 33, 26, true, true), modifyCollidersToNoneFlyable());
export const mmRoofRight = doodad(n('mmRoofRight'), sprites.mainmapHouses_roofright, 0, 170, 0, mixColliderRect(0, -24, 33, 26, true, true), modifyCollidersToNoneFlyable());
export const mmRoofMiddle = doodad(n('mmRoofMiddle'), sprites.mainmapHouses_roofmiddle, 0, 170, 0, mixColliderRect(0, -24, 32, 26, true, true), modifyCollidersToNoneFlyable());

export const mmShadow = registerMix(n('mmShadow'), mixDrawShadow(sprites.mainmapHouses_shadowMiddle, 0, 65));
export const mmShadowLeft = registerMix(n('mmShadowLeft'), mixDrawShadow(sprites.mainmapHouses_shadowLeft, 15, 65));
export const mmShadowRight = registerMix(n('mmShadowRight'), mixDrawShadow(sprites.mainmapHouses_shadowRight, 0, 65));


export const mmRoofVerticalMiddle = doodad(n('mmRoofVerticalMiddle'), sprites.mainmapHouses_roofVerticalMiddle, 0, 89, 0);
export const mmRoofVerticalUp = doodad(n('mmRoofVerticalUp'), sprites.mainmapHouses_roofVerticalUp, 0, 88, 0, mixColliderRect(-5, -22, 66, 48, true, false));
export const mmRoofVerticalUp2 = doodad(n('mmRoofVerticalUp2'), sprites.mainmapHouses_roofVerticalUp2, -3, 84, 0, mixColliderRect(-2, -22, 70, 48, true, false));
export const mmRoofVerticalDown = doodad(n('mmRoofVerticalDown'), sprites.mainmapHouses_roofVerticalDown, 0, 89, 0, mixColliderRect(-17, -24, 96, 26, true, true), modifyCollidersToNoneFlyable(), mixOrder(1));
export const mmRoofVerticalDown2 = doodad(n('mmRoofVerticalDown2'), sprites.mainmapHouses_roofVerticalDown2, -3, 89, 0, mixColliderRect(15, -24, 66, 26, true, true), modifyCollidersToNoneFlyable(), mixOrder(1));

export const mmTruba = doodad(n('mmTruba'), sprites.mainmapHouses_truba, 0, 139, 0, mixOrder(1));
export const mmWindow1 = doodad(n('mmWindow1'), sprites.mainmapHouses_window1, 0, 49, 0, mixOrder(1));
export const mmWindow2 = doodad(n('mmWindow2'), sprites.mainmapHouses_window2, 0, 49, 0, mixOrder(1));
export const mmWindow3 = doodad(n('mmWindow3'), sprites.mainmapHouses_window3, 0, 49, 0, mixOrder(1));
export const mmWindow3On = doodad(n('mmWindow3On'), sprites.mainmapHouses_window3, 0, 49, 0, mixLightSprite(sprites.light_house, 0x434e47ff, -1, 49), mixOrder(1));
export const mmWindowLight = registerMix(n('mmWindowLight'), mixLight(0x414d4620, 0, 40, 160, 92), mixFlags(EntityFlags.StaticY), mixOrder(2));
export const mmWindowBroken1 = doodad(n('mmWindowBroken1'), sprites.mainmapHouses_windowbroken1, 3, 49, 0, mixOrder(2));
export const mmWindowBroken2 = doodad(n('mmWindowBroken2'), sprites.mainmapHouses_windowbroken2, 3, 49, 0, mixOrder(2));
export const mmWindowBroken3 = doodad(n('mmWindowBroken3'), sprites.mainmapHouses_windowbroken3, 3, 49, 0, mixOrder(2));


export const mmDoor = doodad(n('mmDoor'), sprites.mainmapHouses_door, 16, 47, 0, mixOrder(1));
export const mmBoards3 = doodad(n('mmBoards3'), sprites.wood_boardsMm, 1, 46, 0, mixOrder(3));
export const mmBoards4 = doodad(n('mmBoards4'), sprites.wood_boardsMm, 2, 46, 1, mixOrder(3));

export const mmRoofhole = doodad(n('mmRoofhole'), sprites.mainmapHouses_roofhole, 0, 105, 0, mixOrder(1));
export const mmVines1 = doodad(n('mmVines1'), sprites.mainmapHouses_vines1, 0, 58, 0, mixOrder(3));
export const mmVines2 = doodad(n('mmVines2'), sprites.mainmapHouses_vines2, 0, 62, 0, mixOrder(3));
export const mmVines1Tall = doodad(n('mmVines1Tall'), sprites.mainmapHouses_vines1, 0, 69, 0, mixOrder(3));
export const mmVines2Tall = doodad(n('mmVines2Tall'), sprites.mainmapHouses_vines2, 0, 65, 0, mixOrder(3));

export const mmWallCracks1 = registerMix(n('mmWallCracks1'), mixDraw(sprites.mainmapHouses_crack1, 0, 11, 0), mixOrder(1));
export const mmWallCracks2 = registerMix(n('mmWallCracks2'), mixDraw(sprites.mainmapHouses_crack2, 0, 10, 0), mixOrder(1));
export const mmWallCracks3 = registerMix(n('mmWallCracks3'), mixDraw(sprites.mainmapHouses_crack3, 0, 21, 0), mixOrder(1));

export const mmInbox1 = doodad(n('mmInbox1'), sprites.mainmapHouses_inbox1, 9, 32, 0, mixColliderRounded(-4, 1, 12, 0, 2, true));
export const mmInbox2 = doodad(n('mmInbox2'), sprites.mainmapHouses_inbox2, 6, 37, 0, mixColliderRounded(-5, -6	, 14, 9, 2, true));

const mmPillarCollider = mixColliderRect(-10, 0, 21, 7);

export const mmPillar1 = doodad(n('mmPillar1'), sprites.mainmapHouses_pillar1, 4, 52, 0, mmPillarCollider);
export const mmPillar2 = doodad(n('mmPillar2'), sprites.mainmapHouses_pillar2, 4, 52, 0, mmPillarCollider);
export const mmPillar3 = doodad(n('mmPillar3'), sprites.mainmapHouses_pillar3, 4, 52, 0, mmPillarCollider);


//sewers
export const sewersArc = doodad(n('sewersArc'), sprites.sewers_wallArc, 0, 72, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersFade = doodad(n('sewersFade'), sprites.sewersother_fade, 0, 56, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));

export const sewersWall1 = doodad(n('sewersWall1'), sprites.sewers_wall1, 0, 72, 0,
	mixColliderRect(0, -4, 32, 6, true),
	mixFlags(EntityFlags.StaticY));
export const sewersWall3 = doodad(n('sewersWall3'), sprites.sewers_wall3, 0, 72, 0,
	mixColliderRect(0, -4, 96, 6, true),
	mixFlags(EntityFlags.StaticY));

export const sewersWallCracks1 = doodad(n('sewersWallCracks1'), sprites.sewers_wallcracks1, -57, 4, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallCracks2 = doodad(n('sewersWallCracks2'), sprites.sewers_wallcracks2, -56, 41, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallCracks3 = doodad(n('sewersWallCracks3'), sprites.sewers_wallcracks3, -44, 67, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallCracks4 = doodad(n('sewersWallCracks4'), sprites.sewers_wallcracks4, -32, 27, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallCracks5 = doodad(n('sewersWallCracks5'), sprites.sewers_wallcracks5, -81, 36, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallCracks6 = doodad(n('sewersWallCracks6'), sprites.sewers_wallcracks6, -3, 34, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));

export const sewersWallBrick1 = doodad(n('sewersWallBrick1'), sprites.sewers_wallbrick1, -11, 12, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallBrick2 = doodad(n('sewersWallBrick2'), sprites.sewers_wallbrick2, -61, 60, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallBrick3 = doodad(n('sewersWallBrick3'), sprites.sewers_wallbrick3, -55, 25, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallBrick4 = doodad(n('sewersWallBrick4'), sprites.sewers_wallbrick4, -12, 55, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));


export const sewersSide = doodad(n('sewersSide'), sprites.sewers_topside1, 0, 108, 0, mixColliderRect(-6, -108, 18, 26));
export const sewersSideNoCol = doodad(n('sewersSideNoCol'), sprites.sewers_topside1, 0, 108, 0);

export const sewersTop1 = doodad(n('sewersTop1'), sprites.sewers_toptop1, 0, 78, 0, mixColliderRect(0, -76, 32, 6));
export const sewersTop3 = doodad(n('sewersTop3'), sprites.sewers_toptop3, 0, 78, 0, mixColliderRect(0, -76, 96, 6));

export const sewersSideTopLower = doodad(n('sewersSideTopLower'), sprites.sewers_toptop3, 9, 54, 0, mixFlags(EntityFlags.StaticY));

export const sewersWallCornerLeft = doodad(n('sewersWallCornerLeft'), sprites.sewers_wallcornerleft, 6, 84, 0,
	mixColliderRounded(-12, -80, 18, 82, 0, true),
	mixFlags(EntityFlags.StaticY));

export const sewersWallCornerRight = doodad(n('sewersWallCornerRight'), sprites.sewers_wallcornerright, 0, 84, 0,
	mixColliderRounded(-6, -80, 18, 82, 0, true),
	mixFlags(EntityFlags.StaticY));

export const sewersWallCornerRight2 = doodad(n('sewersWallCornerRight2'), sprites.sewers_wallcornerright, 0, 84, 0,
	mixColliderRounded(-6, -68, 18, 70, 0, true),
	mixFlags(EntityFlags.StaticY));

export const sewerSign = doodad(n('sewerSign'), sprites.sewersyellow_sign, 9, 33, 0, mixOrder(2));

export const sewerDrenagefloor = doodad(n('sewerDrenagefloor'), sprites.sewers_drenagefloor, 0, -1, 0);
export const sewerDrenagefloor1 = doodad(n('sewerDrenagefloor1'), sprites.sewers_drenagefloor1, 0, -1, 0);
export const sewerDrenagefloor2 = doodad(n('sewerDrenagefloor2'), sprites.sewers_drenagefloor2, 0, -1, 0);
export const sewerDrenagefloor3 = doodad(n('sewerDrenagefloor3'), sprites.sewers_drenagefloor3, 0, -1, 0);
export const sewerDrenagefloorLeft = doodad(n('sewerDrenagefloorLeft'), sprites.sewers_drenagefloorsideleft, 0, -1, 0);
export const sewerDrenagefloorRight = doodad(n('sewerDrenagefloorRight'), sprites.sewers_drenagefloorsideright, 0, -1, 0);

//sewers tops

export const sewersCorner1 = doodad(n('sewersCorner1'), sprites.sewers_corner4, 0, 96, 0, mixOrder(1), mixFlags(EntityFlags.StaticY), mixColliderRect(-6, -94, 18, 8));
export const sewersCorner2 = doodad(n('sewersCorner2'), sprites.sewers_corner3, 12, 96, 0, mixOrder(1), mixFlags(EntityFlags.StaticY), mixColliderRect(-12, -94, 18, 8));
export const sewersCorner3 = doodad(n('sewersCorner3'), sprites.sewers_corner2, 0, 84, 0, mixOrder(1), mixFlags(EntityFlags.StaticY), mixColliderRect(-6, -80, 18, 10));
export const sewersCorner4 = doodad(n('sewersCorner4'), sprites.sewers_corner1, 12, 84, 0, mixOrder(1), mixFlags(EntityFlags.StaticY), mixColliderRect(-12, -80, 18, 10));

export const sewersCornerT1 = doodad(n('sewersCornerT1'), sprites.sewers_cornerT1, 6, 66, 0, mixFlags(EntityFlags.StaticY));
export const sewersCornerT2 = doodad(n('sewersCornerT2'), sprites.sewers_cornerT2, 6, 66, 0, mixFlags(EntityFlags.StaticY));
export const sewersCornerT3 = doodad(n('sewersCornerT3'), sprites.sewers_cornerT3, 6, 66, 0, mixFlags(EntityFlags.StaticY));
export const sewersCornerT4 = doodad(n('sewersCornerT4'), sprites.sewers_cornerT4, 6, 66, 0, mixFlags(EntityFlags.StaticY));
export const sewersCornerTcenter = doodad(n('sewersCornerTcenter'), sprites.sewers_cornerTcenter, 6, 66, 0, mixFlags(EntityFlags.StaticY));

//sewers borders

export const sewersBorder1 = doodad(n('sewersBorder1'), sprites.sewersother_border1, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorder2 = doodad(n('sewersBorder2'), sprites.sewersother_border2, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorder3 = doodad(n('sewersBorder3'), sprites.sewersother_border3, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorder4 = doodad(n('sewersBorder4'), sprites.sewersother_border4, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorder5 = doodad(n('sewersBorder5'), sprites.sewersother_border5, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorder6 = doodad(n('sewersBorder6'), sprites.sewersother_border6, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorderHorizontal1 = doodad(n('sewersBorderHorizontal1'), sprites.sewersother_borderhorizontal1, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorderHorizontal2 = doodad(n('sewersBorderHorizontal2'), sprites.sewersother_borderhorizontal2, 0, 0, 0, mixFlags(EntityFlags.StaticY));

//sewers pipes
export const sewerPipeTL = doodad(n('sewerPipeTL'), sprites.sewerspipe_topleft, 0, -6, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(43, 0, 10, 66, false),
		collider(0, 0, 10, 27, false),
		collider(0, 43, 53, 24, false),
	), mixOrder(2));
export const sewerPipeTR = doodad(n('sewerPipeTR'), sprites.sewerspipe_topright, -8, -6, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(0, 0, 10, 66, false),
		collider(43, 0, 10, 27, false),
		collider(0, 43, 53, 24, false),
	), mixOrder(2));

export const sewerPipeH = doodad(n('sewerPipeH'), sprites.sewerspipe_horizontal, -1, -30, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(10, 24, 20, 5, false),
		collider(10, 43, 20, 24, false),
	), mixOrder(2));

export const sewerPipeTLCol = doodad(n('sewerPipeTLCol'), sprites.sewerspipe_topright, 0, -5, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));

export const sewerPipeVS = doodad(n('sewerPipeVS'), sprites.sewerspipe_verticalStart, -8, -6, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(0, 0, 10, 48, false),
		collider(43, 0, 10, 48, false),
	), mixOrder(1));
export const sewerPipeV = doodad(n('sewerPipeV'), sprites.sewerspipe_vertical, -12, -8, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(0, 20, 10, 48, false),
		collider(43, 20, 10, 48, false),
	), mixOrder(1));

export const sewerPipeVNoL = doodad(n('sewerPipeVNoL'), sprites.sewerspipe_vertical, -12, -8, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliderRect(0, 0, 10, 48, false), mixOrder(1), mixWalkableRect(10, 0, 43, 48, true));

export const sewerPipeVEnd = doodad(n('sewerPipeVEnd'), sprites.sewerspipe_vertical, -12, -8, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(0, 0, 10, 48, false),
		collider(43, 0, 10, 48, false),
		collider(0, 30, 54, 41, false),
	), mixOrder(1));

export const sewerPipeVT = doodad(n('sewerPipeVT'), sprites.sewerspipe_verticalThing, -17, 8, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixColliderRounded(17, 6, 19, 12, 4), mixOrder(2));

export const sewerPipeBig = doodad(n('sewerPipeBig'), sprites.sewerspipe_bigpipe, 0, 15, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixColliderRect(0, 20, 46, 49), mixOrder(2));

export const sewerPipeBigWater = doodad(n('sewerPipeBigWater'), sprites.sewersyellow_pipewater, -14, -31, 0, mixFlags(EntityFlags.StaticY), mixOrder(3));

/*export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));*/


//sewers extra
export const sewerUnderwall1 = doodad(n('sewerUnderwall1'), sprites. sewers_underwallLeft, 32, 0, 0,
	mixColliderRect(-23, 0, 13, 54, false), mixFlags(EntityFlags.StaticY));

export const sewerUnderwall2 = doodad(n('sewerUnderwall2'), sprites. sewers_underwallMiddle, 32, 0, 0,
	mixColliderRect(-23, 0, 13, 54, false), mixFlags(EntityFlags.StaticY));

export const sewerUnderwall3 = doodad(n('sewerUnderwall3'), sprites. sewers_underwallRight, 32, 0, 0,
	mixColliderRect(-23, 0, 13, 54, false), mixFlags(EntityFlags.StaticY));

export const sewerUnderwallSmall1A = doodad(n('sewerUnderwallSmall1A'), sprites. sewers_underwallsmall1, 0, -24, 0, mixColliderRect(0, 22, 32, 36, false), mixFlags(EntityFlags.StaticY));
export const sewerUnderwallSmall1B = doodad(n('sewerUnderwallSmall1B'), sprites. sewers_underwallsmall1, 0, -23, 0, mixColliderRect(0, 20, 32, 36, false), mixFlags(EntityFlags.StaticY));


export const sewerUnderwallSmall2A = doodad(n('sewerUnderwallSmall2A'), sprites. sewers_underwallsmall2, 0, -24, 0, mixColliderRect(0, 22, 32, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewerUnderwallSmall2B = doodad(n('sewerUnderwallSmall2B'), sprites. sewers_underwallsmall2, 0, -23, 0, mixColliderRect(0, 20, 32, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));

export const sewerUnderwallLeftA = doodad(n('sewerUnderwallLeftA'), sprites. sewers_underwallsmallleftlong, 0, -24, 0, mixColliderRect(-10, 22, 42, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewerUnderwallLeftB = doodad(n('sewerUnderwallLeftB'), sprites. sewers_underwallsmallleft, 6, -23, 0, mixColliderRect(-12, 20, 20, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewerUnderwallRightA = doodad(n('sewerUnderwallRightA'), sprites. sewers_underwallsmallrightlong, 0, -24, 0, mixColliderRect(0, 22, 42, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewerUnderwallRightB = doodad(n('sewerUnderwallRightB'), sprites. sewers_underwallsmallright, 0, -23, 0, mixColliderRect(0, 20, 32, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));

export const sewerUnderwall1NoCollider = doodad(n('sewerUnderwall1NoCollider'), sprites. sewers_underwallLeft, 32, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewerUnderwall2NoCollider = doodad(n('sewerUnderwall2NoCollider'), sprites. sewers_underwallMiddle, 32, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewerUnderwall3NoCollider = doodad(n('sewerUnderwall3NoCollider'), sprites. sewers_underwallRight, 32, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersWallLower = doodad(n('sewersWallLower'), sprites.sewerswalllower_walllower, 0, 0, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-4, -2, 73, 24, false));

export const sewersWallLower2 = doodad(n('sewersWallLower2'), sprites.sewerswalllower_walllower, 0, 42, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-12, 0, 88, 10));
export const sewersWallLowerLeft = doodad(n('sewersWallLowerLeft'), sprites.sewerswalllower_walllowerleft, 6, 42, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-12, -38, 12, 35));
export const sewersWallLowerRight = doodad(n('sewersWallLowerRight'), sprites.sewerswalllower_walllowerright, 0, 42, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(0, -38, 12, 35));

export const sewersWallLower3 = doodad(n('sewersWallLower3'), sprites.sewerswalllower_walllower, 0, 0, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-4, -2, 73, 52, false));

export const sewersBridgeHorizontal = doodad(n('sewersBridgeHorizontal'), sprites.sewersbridge_1, 32, 3, 0,
	mixColliders(
		collider(-36, -6, 73, 7, false),
		collider(-36, 27, 73, 29, false),
	),
	mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));

export const sewersBridgeVertical = doodad(n('sewersBridgeVertical'), sprites.sewersbridge_2, 35, 0, 0,
	mixColliders(
		collider(-53, 0, 16, 67, false),
		collider(5, 0, 16, 67, false),
	),
	mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixOrder(1));

export const sewersBridgeVerticalShort = doodad(n('sewersBridgeVerticalShort'), sprites.sewersbridge_2shorter, 35, 0, 0,
	mixColliders(
		collider(-53, 0, 16, 30, false),
		collider(5, 0, 16, 30, false),
	),
	mixBounds(-32, -1, 38, 32),
	mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixOrder(1));

export const sewersVoid = registerMix(n('sewersVoid'), mixDraw(sprites.tile_none, 0, 90), mixFlags(EntityFlags.StaticY));
export const sewersVoidThin = registerMix(n('sewersVoidThin'), mixDraw(sprites.tile_noneThin, 0, 90), mixFlags(EntityFlags.StaticY));
export const sewersVoidDev = registerMix(n('sewersVoidDev'), mixDraw(sprites.dev_tile, 0, 90), mixFlags(EntityFlags.StaticY));
export const sewersVoidTall = registerMix(n('sewersVoidTall'), mixDraw(sprites.tile_none, 0, 96), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewersVoidTall2 = registerMix(n('sewersVoidTall2'), mixDraw(sprites.tile_none, 0, 120), mixFlags(EntityFlags.StaticY), mixOrder(1));

export const sewersRail1 = doodad(n('sewersRail1'), sprites.sewersother_rail1, 25, 34, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-25, -3, 64, 6));
export const sewersRail2 = doodad(n('sewersRail2'), sprites.sewersother_rail2, 31, 34, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-31, -3, 54, 6));
export const sewersRail3 = doodad(n('sewersRail3'), sprites.sewersother_rail3, 31, 34, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-31, -3, 53, 6));
export const sewersRailNo = doodad(n('sewersRailNo'), sprites.sewersother_railNo, 1, 26, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));

export const sewersTrash1 = doodad(n('sewersTrash1'), sprites.trash_planks1, 19, -6, 0);
export const sewersTrash2 = doodad(n('sewersTrash2'), sprites.trash_planks2, 19, -6, 0);
export const sewersTrash3 = doodad(n('sewersTrash3'), sprites.trash_planks3, 20, -6, 0);

export const manhole = registerMix(n('manhole'),
	mixDrawSeasonal({
		summer: { sprite: sprites.misc6_manhole, dx: 20, dy: 3, palette: 0 },
		winter: { sprite: sprites.misc6_manhole, dx: 20, dy: 3, palette: 1 },
	}), mixFlags(EntityFlags.StaticY));

export const manholeClosed = doodad(n('manholeClosed'),
	sprites.misc6_manholeClosed, 20, 3, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const manholeGlow = registerMix(n('manholeGlow'),
	mixDraw(sprites.manholeGlow, -1, 18, 0),
	mixLightSprite(sprites.light_manholeGlow, 0xffff00ff, -1, 18),
	mixLight(barrelLight, 0, -12, 70, 32));

export const manholeLight = registerMix(n('manholeLight'),
	mixLight(0xffffd2ff, 0, -30, 250, 250),
	mixFlags(EntityFlags.OnOff));

//beds
export const bedLeft = doodad(n('bed-left'), sprites.bed_1left, 38, 10, 0, mixFlags(EntityFlags.BobbingWater));
export const bedRight = doodad(n('bed-right'), sprites.bed_1right, 38, 10, 0, mixFlags(EntityFlags.BobbingWater));
export const bedUp = doodad(n('bed-up'), sprites.bed_1up, 18, 10, 0, mixFlags(EntityFlags.BobbingWater));
export const bedDown = doodad(n('bed-down'), sprites.bed_1down, 18, 10, 0, mixFlags(EntityFlags.BobbingWater));
export const bed2Left = doodad(n('bed2Left'), sprites.bed_2left, 32, 10, 0, mixFlags(EntityFlags.BobbingWater));
export const bed2Right = doodad(n('bed2Right'), sprites.bed_2right, 32, 10, 0, mixFlags(EntityFlags.BobbingWater));
export const bed2Up = doodad(n('bed2Up'), sprites.bed_2up, 17, 18, 0, mixColliderRect(-22, -4, 45, 8), mixFlags(EntityFlags.BobbingWater));
export const bed2Down = doodad(n('bed2Down'), sprites.bed_2down, 17, 8, 0, mixColliderRect(-22, 40, 45, 19), mixFlags(EntityFlags.BobbingWater));

export const bedDoubleUp = doodad(n('bedDoubleUp'), sprites.bed_doubleUp, 30, 8, 0, mixColliderRect(-37, 54, 74, 5), mixChildrenDraw([
	{ drawMix: mixDraw(sprites.bed_doubleUpOverlay, 30, 15), yOffset: 2.25},
]));
export const bedDoubleDown = doodad(n('bedDoubleDown'), sprites.bed_doubleDown, 30, 18, 0, mixColliderRect(-37, -2, 74, 5));
export const bedDoubleLeft = doodad(n('bedDoubleLeft'), sprites.bed_doubleLeft, 32, 10, 0);
export const bedDoubleRight = doodad(n('bedDoubleRight'), sprites.bed_doubleRight, 32, 10, 0);

//hospital stuff
export const hospitalbedRight = doodad(n('hospitalbed-right'), sprites.bed_hospital1, 38, 12, 0,
	mixColliders(
		collider(-38, 0, 73, 2, true),
		collider(-38, 18, 73, 18, true),
		collider(-38, 0, 5, 20, true),
	),
	mixFlags(EntityFlags.StaticY));

export const hospitalbedLeft = doodad(n('hospitalbed-left'), sprites.bed_hospital2, 38, 12, 0,
	mixColliders(
		collider(-38, 0, 73, 2, true),
		collider(-38, 18, 73, 18, true),
		collider(30, 0, 5, 20, true),
	),
	mixFlags(EntityFlags.StaticY));

export const posterHospitalxray1 = doodad(n('posterHospitalxray1'), sprites.misc1_xray1, 28, 54, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const posterHospitalxray2 = doodad(n('posterHospitalxray2'), sprites.misc1_xray2, 28, 54, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));

export const ivstand1 = doodad(n('ivstand1'), sprites.misc1_ivstand1, 8, 56, 0, mixColliderRounded(-5, 0, 11, 5, 3, false));
export const ivstand2 = doodad(n('ivstand2'), sprites.misc1_ivstand2, 8, 56, 0, mixColliderRounded(-5, 0, 11, 5, 3, false));

export const wallsweapons1 = doodad(n('wallweapons1'), sprites.wallweapons_weapons1, 33, 60, 0, mixFlags(EntityFlags.StaticY), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const wallsweapons2 = doodad(n('wallweapons2'), sprites.wallweapons_weapons2, 33, 60, 0, mixFlags(EntityFlags.StaticY), mixOrder(1), mixFlags(EntityFlags.SeeThrough));

export const workbench = doodad(n('workbench'), sprites.workbench_workbench, 29, 66, 0, mixColliderRect(-37, -30, 75, 30));
export const workbenchStable = doodad(n('workbenchStable'), sprites.workbench_workbench, 29, 66, 1, mixColliderRect(-37, -30, 75, 30));

//electronics

export const tvBig = doodad(n('big-tv'), sprites.tv_1, 26, 38, 0, mixColliderRounded(-26, 0, 52, 0, 0, false));
export const tvSmall = doodad(n('small-tv'), sprites.tv_2, 15, 32, 0, mixColliderRounded(-15, -15, 30, 18, 0, false));
export const tvSmallBack = doodad(n('small-tvBack'), sprites.tv_3, 15, 32, 0, mixColliderRounded(-15, -15, 30, 18, 0, false));
export const tvSmallBackNoCollider = doodad(n('small-tvBack-NoCollider'), sprites.tv_3, 15, 32, 0);
export const tvSmallBackTall = doodad(n('small-tvBackTall'), sprites.tv_3, 15, 55, 0);
const monitorCollider = mixColliderRect(-10, -13, 20, 16);
export const monitorForward = doodad(n('monitor-forward'), sprites.monitor_1, 10, 25, 0, monitorCollider);
export const monitorLeft = doodad(n('monitor-left'), sprites.monitor_2, 10, 26, 0, monitorCollider);
export const monitorBack = doodad(n('monitor-back'), sprites.monitor_3, 10, 25, 0, monitorCollider);
export const monitorRight = doodad(n('monitor-right'), sprites.monitor_4, 10, 26, 0, monitorCollider);
export const keyboardMouse = doodad(n('keyboard-mouse'), sprites.keyboard_mouse, 13, 0, 0);
export const keyboard1 = doodad(n('keyboard1'), sprites.keyboard1, 3, 11, 0);
export const keyboard2 = doodad(n('keyboard2'), sprites.keyboard2, 3, 11, 0);
export const router = doodad(n('router'), sprites.router, 6, 14, 0, mixColliderRounded(-6, 0, 13, 0, 0, false));

export const terminal1left = doodad(n('terminal1left'), sprites.terminal_left, 11, 17, 0, mixColliderRect(-16, -5, 33, 19));
export const terminal1leftStable = doodad(n('terminal1leftStable'), sprites.terminal_left, 11, 17, 0);
export const terminal1right = doodad(n('terminal1right'), sprites.terminal_right, 11, 17, 0, mixColliderRect(-16, -5, 33, 19));
export const terminal1down = doodad(n('terminal1down'), sprites.terminal_front, 10, 18, 0, mixColliderRect(-16, -5, 33, 19));
export const terminalFrontCropped = doodad(n('terminalFrontCropped'), sprites.terminal_frontCropped, 10, 22, 0, mixOrder(1));
export const terminalFrontCropped2 = doodad(n('terminalFrontCropped2'), sprites.terminal_frontCropped, 10, 41, 0, mixOrder(1));
export const terminal1up = doodad(n('terminal1up'), sprites.terminal_back, 10, 18, 0, mixColliderRect(-16, -5, 33, 19));
export const terminalBackCropped = doodad(n('terminalBackCropped'), sprites.terminal_backCropped, 10, 22, 0, mixOrder(1));
export const terminalBackCropped2 = doodad(n('terminalBackCropped2'), sprites.terminal_backCropped, 10, 41, 0, mixOrder(1));
export const terminal1diag1 = doodad(n('terminal1diag1'), sprites.terminal_diag1, 13, 33, 0, mixOrder(1));
export const terminal1diag2 = doodad(n('terminal1diag2'), sprites.terminal_diag2, 13, 33, 0, mixOrder(1));

export const terminal1downTall = doodad(n('terminal1downTall'), sprites.terminal_front, 10, 43, 0, mixOrder(1));


export const terminal1rightTall = doodad(n('terminal1rightTall'), sprites.terminal_right, 0, 17 + 40, 0);
export const terminal1leftTall = doodad(n('terminal1leftTall'), sprites.terminal_left, 0, 17 + 7, 0, mixOrder(1));

// stalactites

export const stalactite1 = doodad(n('stalactite-1'), sprites.stalactite_1, 4, 15, 0,
	mixColliderRounded(-4, -3, 8, 5, 2),
	mixFlags(EntityFlags.StaticY));

export const stalactite2 = doodad(n('stalactite-2'), sprites.stalactite_2, 5, 31, 0,
	mixColliderRounded(-5, -4, 10, 5, 2),
	mixFlags(EntityFlags.StaticY));

export const stalactite3 = doodad(n('stalactite-3'), sprites.stalactite_3, 6, 51, 0,
	mixColliderRounded(-6, -6, 12, 7, 3),
	mixFlags(EntityFlags.StaticY));

// crystals

const crystalLight = 0xff5a5aff;
const mixCrystalLight = mixLight(crystalLight, 0, 5, 50, 50);
const waterCrystalFPS = WATER_FPS;

export const crystals1 = registerMix(n('crystals-1'),
	mixDraw(sprites.crystals_1, 8, 16),
	mixLightSprite(sprites.light_crystals_1, 0xff2323ff, 8, 16),
	mixCrystalLight,
	mixColliderRounded(-7, -4, 16, 4, 1));

export const crystals2 = registerMix(n('crystals-2'),
	mixDraw(sprites.crystals_2, 11, 19),
	mixLightSprite(sprites.light_crystals_2, 0xff2323ff, 11, 19),
	mixCrystalLight,
	mixColliderRounded(-9, -4, 18, 4, 1));

export const crystals3 = registerMix(n('crystals-3'),
	mixDraw(sprites.crystals_3, 13, 18),
	mixLightSprite(sprites.light_crystals_3, 0xff2323ff, 13, 18),
	mixCrystalLight,
	mixColliderRounded(-9, -4, 18, 4, 1));

export const crystals4 = registerMix(n('crystals-4'),
	mixDraw(sprites.crystals_4, 11, 15),
	mixLightSprite(sprites.light_crystals_4, 0xff2323ff, 11, 15),
	mixCrystalLight,
	mixColliderRounded(-9, -4, 18, 4, 1));

export const crystals5 = registerMix(n('crystals-5'),
	mixDraw(sprites.crystals_5, 12, 18),
	mixLightSprite(sprites.light_crystals_5, 0xff2323ff, 12, 18),
	mixCrystalLight,
	mixColliderRounded(-9, -4, 18, 4, 1));

export const crystals6 = registerMix(n('crystals-6'),
	mixDraw(sprites.crystals_6, 11, 13),
	mixLightSprite(sprites.light_crystals_6, 0xff2323ff, 11, 13),
	mixCrystalLight,
	mixColliderRounded(-9, -4, 18, 4, 1));

export const crystals7 = registerMix(n('crystals-7'),
	mixDraw(sprites.crystals_7, 13, 16),
	mixLightSprite(sprites.light_crystals_7, 0xff2323ff, 13, 16),
	mixCrystalLight,
	mixColliderRounded(-9, -4, 12, 4, 1));

export const crystals8 = registerMix(n('crystals-8'),
	mixDraw(sprites.crystals_8, 8, 17),
	mixLightSprite(sprites.light_crystals_8, 0xff2323ff, 8, 17),
	mixCrystalLight,
	mixColliderRounded(-9, -4, 18, 4, 1));

export const crystals9 = registerMix(n('crystals-9'),
	mixDraw(sprites.crystals_9, 8, 11),
	mixLightSprite(sprites.light_crystals_9, 0xff2323ff, 8, 11),
	mixCrystalLight,
	mixColliderRounded(-9, -4, 18, 4, 1));

export const crystals10 = registerMix(n('crystals-10'),
	mixDraw(sprites.crystals_10, 5, 12),
	mixLightSprite(sprites.light_crystals_10, 0xff2323ff, 5, 12),
	mixCrystalLight,
	mixColliderRounded(-9, -4, 18, 4, 1));

export const crystalsCartPile = registerMix(n('crystals-cart-pile'),
	mixDraw(sprites.crystals_cart_pile, 21, 28),
	mixLightSprite(sprites.light_crystals_cart_pile, 0xff2323ff, 21, 28),
	mixCrystalLight,
	mixInteract(-20, -28, 40, 40, 3),
	mixFlags(EntityFlags.StaticY),
	mixOrder(2));

export const crystalHeld = registerMix(n('crystal-held'),
	mixDraw(sprites.crystals_held, 7, 4),
	mixLightSprite(sprites.light_crystals_held, 0xff2323ff, 7, 4),
	mixLight(crystalLight, 0, 0, 160, 160),
	mixPickable(31, 44));

export const crystalLantern = registerMix(n('crystal-lantern'),
	mixDraw(sprites.crystal_lantern, 4, 15),
	mixLightSprite(sprites.light_crystal_lantern, 0xff2323ff, 4, 15),
	mixLight(crystalLight, 0, 0, 192, 144),
	mixPickable(31, 55));


export const waterCrystal1 = registerMix(n('water-crystal-1'),
	mixAnimation(sprites.water_crystal_1, waterCrystalFPS, 4, 12, {
		lightSprite: sprites.water_crystal_1_light,
	}),
	mixCrystalLight,
	mixColliderRounded(-4, -4, 9, 8, 2, false),
	mixFlags(EntityFlags.StaticY));

export const waterCrystal2 = registerMix(n('water-crystal-2'),
	mixAnimation(sprites.water_crystal_2, waterCrystalFPS, 9, 11, {
		lightSprite: sprites.water_crystal_2_light,
	}),
	mixCrystalLight,
	mixColliderRounded(-9, -6, 16, 7, 2, false),
	mixFlags(EntityFlags.StaticY));


export const waterCrystal3 = registerMix(n('water-crystal-3'),
	mixAnimation(sprites.water_crystal_3, waterCrystalFPS, 5, 10, {
		lightSprite: sprites.water_crystal_3_light,
	}),
	mixCrystalLight,
	mixColliderRounded(-4, -4, 7, 5, 2, false),
	mixFlags(EntityFlags.StaticY));

export const waterLight = registerMix(n('water-light'), mixLight(0x00ee00ff, 0, 0, 200, 200));
export const waterLightSmall = registerMix(n('water-light-small'), mixLight(0x00ee00ff, 0, 0, 50, 50));

// mine
export const mineCart = doodad(n('mine-cart'), sprites.mine_cart, 26, 32, 0,
	mixColliderRect(-27, 0, 54, 21),
	mixFlags(EntityFlags.StaticY),
	mixOrder(1));

export const mineCartFront = doodad(n('mine-cart-front'), sprites.mine_cart_front, 26, 52, 0,
	mixColliders(
		collider(-30, -25, 55, 4),
		collider(-30, -19, 15, 20),
		collider(-30, 2, 55, 4),
	),
	mixFlags(EntityFlags.StaticY));

export const mineCartBack = doodad(n('mine-cart-back'), sprites.mine_cart_back, 26, 30, 0,
	mixFlags(EntityFlags.StaticY));

const railsExtra = mixFlags(EntityFlags.StaticY);

export const mineRailsH = decal(n('mine-rails-h'), sprites.mine_rails_h, 0, railsExtra);
export const mineRailsV = decal(n('mine-rails-v'), sprites.mine_rails_v, 0, railsExtra);
export const mineRailsSE = decalOffset(n('mine-rails-se'), sprites.mine_rails_se, 16, 0, 0, railsExtra);
export const mineRailsSW = decalOffset(n('mine-rails-sw'), sprites.mine_rails_sw, 16, 0, 0, railsExtra);
export const mineRailsNE = decalOffset(n('mine-rails-ne'), sprites.mine_rails_ne, 16, 0, 0, railsExtra);
export const mineRailsNW = decalOffset(n('mine-rails-nw'), sprites.mine_rails_nw, 16, 0, 0, railsExtra);
//export const mineRailsHLeft = decal(n('mine-rails-h-left'), sprites.mine_rails_h_end_left, 0, railsExtra);
//export const mineRailsHRight = decal(n('mine-rails-h-Right'), sprites.mine_rails_h_end_right, 0, railsExtra);
export const mineRailsVEnd = decal(n('mine-rails-v-end'), sprites.mine_rails_v_end, 0, railsExtra);

export const mineRailsNSW = decalOffset(n('mine-rails-nsw'), sprites.mine_rails_nsw, 16, 1, 0, railsExtra);
export const mineRailsNSE = decalOffset(n('mine-rails-nse'), sprites.mine_rails_nse, 16, 1, 0, railsExtra);
export const mineRailsNWE = decalOffset(n('mine-rails-nwe'), sprites.mine_rails_nwe, 16, 0, 0, railsExtra);
export const mineRailsSWE = decalOffset(n('mine-rails-swe'), sprites.mine_rails_swe, 16, 0, 0, railsExtra);

export const mineRailsEndLeft = doodad(n('mine-rails-end-left'), sprites.mine_rails_end_left, 17, 30, 0,
	mixColliderRect(-20, -10, 38, 23),
	railsExtra);

export const mineRailsEndRight = doodad(n('mine-rails-end-right'), sprites.mine_rails_end_right, 16, 30, 0,
	mixColliderRect(-16, -10, 38, 23),
	railsExtra);

export const mineRailsEndTop = doodad(n('mine-rails-end-top'), sprites.mine_rails_end_top, 16, 32, 0,
	mixColliderRect(-16, -32, 32, 32),
	railsExtra);

// collider utils
export const noflyarea1x1 = registerMix(n('noflyarea1x1'), mixColliderRect(0, 0, 1 * tileWidth, 1 * tileHeight, true, true), mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());
export const noflyarea1x2 = registerMix(n('noflyarea1x2'), mixColliderRect(0, 0, 1 * tileWidth, 2 * tileHeight, true, true), mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());
export const noflyarea1x3 = registerMix(n('noflyarea1x3'), mixColliderRect(0, 0, 1 * tileWidth, 3 * tileHeight, true, true), mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());
export const noflyarea1x4 = registerMix(n('noflyarea1x4'), mixColliderRect(0, 0, 1 * tileWidth, 4 * tileHeight, true, true), mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());
export const noflyarea2x1 = registerMix(n('noflyarea2x1'), mixColliderRect(0, 0, 2 * tileWidth, 1 * tileHeight, true, true), mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());
export const noflyarea3x1 = registerMix(n('noflyarea3x1'), mixColliderRect(0, 0, 3 * tileWidth, 1 * tileHeight, true, true), mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());
export const noflyarea4x1 = registerMix(n('noflyarea4x1'), mixColliderRect(0, 0, 4 * tileWidth, 1 * tileHeight, true, true), mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());
export const noflyarea2x2 = registerMix(n('noflyarea2x2'), mixColliderRect(0, 0, 2 * tileWidth, 2 * tileHeight, true, true), mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());
export const noflyarea3x3 = registerMix(n('noflyarea3x3'), mixColliderRect(0, 0, 3 * tileWidth, 3 * tileHeight, true, true), mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());
export const noflyarea4x4 = registerMix(n('noflyarea4x4'), mixColliderRect(0, 0, 4 * tileWidth, 4 * tileHeight, true, true), mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());

export const collider1x1NEnofly = registerMix(n('collider1x1NEnofly'),
	mixColliders( ...taperColliderNE(0, 0, 32, 24)));
export const collider1x1NWnofly = registerMix(n('collider1x1NWnofly'),
	mixColliders( ...taperColliderNW(0, 0, 32, 24)));
export const collider1x1SEnofly = registerMix(n('collider1x1SEnofly'),
	mixColliders( ...taperColliderSE(0, 0, 32, 24)));
export const collider1x1SWnofly = registerMix(n('collider1x1SWnofly'),
	mixColliders( ...taperColliderSW(0, 0, 32, 24)));

export const collider1x1SEnofly2 = registerMix(n('collider1x1SEnofly2'),
	mixColliders( ...taperColliderSE(0, 0, 32, 17)));

export const collider1x1NE = registerMix(n('collider1x1NE'),
	mixColliders( ...taperColliderNE(0, 0, 32, 24, false)));
export const collider1x1NW = registerMix(n('collider1x1NW'),
	mixColliders( ...taperColliderNW(0, 0, 32, 24, false)));
export const collider1x1SE = registerMix(n('collider1x1SE'),
	mixColliders( ...taperColliderSE(0, 0, 32, 24, false)));
export const collider1x1SW = registerMix(n('collider1x1SW'),
	mixColliders( ...taperColliderSW(0, 0, 32, 24, false)));

export const colliderFence = registerMix(n('colliderFence'), mixColliderRect(-12, -3, 24, 6, woodenFenceTall), mixFlags(EntityFlags.StaticY));
export const collider05 = registerMix(n('collider-05'), mixColliderRect(0, 0, 0.5 * tileWidth, 0.5 * tileHeight, false, true), mixFlags(EntityFlags.StaticY));
export const collider05nofly = registerMix(n('collider-05nofly'), mixColliderRect(0, 0, 0.5 * tileWidth, 0.5 * tileHeight, true, true), mixFlags(EntityFlags.StaticY));
export const collider05wide = registerMix(n('collider-05wide'), mixColliderRect(0, 0, 1 * tileWidth, 0.5 * tileHeight, false, true), mixFlags(EntityFlags.StaticY));
export const collider3x05 = registerMix(n('collider-3x05'), mixColliderRect(0, 0, 3 * tileWidth, 0.5 * tileHeight, false, true), mixFlags(EntityFlags.StaticY));
export const collider3x075 = registerMix(n('collider-3x075'), mixColliderRect(0, 0, 3 * tileWidth, 0.75 * tileHeight, false, true), mixFlags(EntityFlags.StaticY));
export const collider3xThin = registerMix(n('collider3xThin'), mixColliderRect(0, 0, 3 * tileWidth, 8, false, true), mixFlags(EntityFlags.StaticY));
export const collider1x1 = registerMix('collider-1x1', mixColliderRect(0, 0, 1 * tileWidth, 1 * tileHeight, false, true), mixBounds(0, 0, 1 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x1 = registerMix('collider-2x1', mixColliderRect(0, 0, 2 * tileWidth, 1 * tileHeight, false, true), mixBounds(0, 0, 2 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider3x1 = registerMix('collider-3x1', mixColliderRect(0, 0, 3 * tileWidth, 1 * tileHeight, false, true), mixBounds(0, 0, 3 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x2 = registerMix('collider-1x2', mixColliderRect(0, 0, 1 * tileWidth, 2 * tileHeight, false, true), mixBounds(0, 0, 1 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x3 = registerMix('collider-1x3', mixColliderRect(0, 0, 1 * tileWidth, 3 * tileHeight, false, true), mixBounds(0, 0, 1 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider3x1nofly = registerMix(n('collider-3x1nofly'), mixColliderRect(0, 0, 3 * tileWidth, 1 * tileHeight, true, true), mixBounds(0, 0, 3 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider3x2nofly = registerMix(n('collider-3x2nofly'), mixColliderRect(0, 0, 3 * tileWidth, 2 * tileHeight, true, true), mixBounds(0, 0, 3 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x2nofly = registerMix(n('collider-2x2nofly'), mixColliderRect(0, 0, 2 * tileWidth, 2 * tileHeight, true, true), mixBounds(0, 0, 2 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x2 = registerMix(n('collider-2x2'), mixColliderRect(0, 0, 2 * tileWidth, 2 * tileHeight, false, true), mixBounds(0, 0, 2 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x1nofly = registerMix(n('collider-4x1nofly'), mixColliderRect(0, 0, 4 * tileWidth, 1 * tileHeight, true, true), mixBounds(0, 0, 4 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x1 = registerMix(n('collider-4x1'), mixColliderRect(0, 0, 4 * tileWidth, 1 * tileHeight, false, true), mixBounds(0, 0, 4 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x4nofly = registerMix(n('collider-2x4nofly'), mixColliderRect(0, 0, 2 * tileWidth, 4 * tileHeight, true, true), mixBounds(0, 0, 2 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x4 = registerMix(n('collider-2x4'), mixColliderRect(0, 0, 2 * tileWidth, 4 * tileHeight, false, true), mixBounds(0, 0, 2 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x2nofly = registerMix(n('collider-4x2nofly'), mixColliderRect(0, 0, 4 * tileWidth, 2 * tileHeight, true, true), mixBounds(0, 0, 4 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x2 = registerMix(n('collider-4x2'), mixColliderRect(0, 0, 4 * tileWidth, 2 * tileHeight, false, true), mixBounds(0, 0, 4 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x4nofly = registerMix(n('collider-1x4nofly'), mixColliderRect(0, 0, 1 * tileWidth, 4 * tileHeight, true, true), mixBounds(0, 0, 1 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x4 = registerMix(n('collider-1x4'), mixColliderRect(0, 0, 1 * tileWidth, 4 * tileHeight, false, true), mixBounds(0, 0, 1 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x3nofly = registerMix(n('collider-1x3nofly'), mixColliderRect(0, 0, 1 * tileWidth, 3 * tileHeight, true, true), mixBounds(0, 0, 1 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x3nofly = registerMix(n('collider-2x3nofly'), mixColliderRect(0, 0, 2 * tileWidth, 3 * tileHeight, true, true), mixBounds(0, 0, 2 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x1nofly = registerMix(n('collider-105x1nofly'), mixColliderRect(0, 0, 1.5 * tileWidth, 1 * tileHeight, true, true), mixBounds(0, 0, 1.5 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x2nofly = registerMix(n('collider-105x2nofly'), mixColliderRect(0, 0, 1.5 * tileWidth, 2 * tileHeight, true, true), mixBounds(0, 0, 1.5 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x3nofly = registerMix(n('collider-105x3nofly'), mixColliderRect(0, 0, 1.5 * tileWidth, 3 * tileHeight, true, true), mixBounds(0, 0, 1.5 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x1 = registerMix(n('collider-105x1'), mixColliderRect(0, 0, 1.5 * tileWidth, 1 * tileHeight, false, true), mixBounds(0, 0, 1.5 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x2 = registerMix(n('collider-105x2'), mixColliderRect(0, 0, 1.5 * tileWidth, 2 * tileHeight, false, true), mixBounds(0, 0, 1.5 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x3 = registerMix(n('collider-105x3'), mixColliderRect(0, 0, 1.5 * tileWidth, 3 * tileHeight, false, true), mixBounds(0, 0, 1.5 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const colliderStableDoor = registerMix(n('collider-stable-door'), mixColliderRect(0, -1, 2 * tileWidth, 7, true, true), mixFlags(EntityFlags.StaticY), mixTrigger(0, -1, 2 * tileWidth, 7, true));
export const collider1x1nofly = registerMix(n('collider-1x1nofly'), mixColliderRect(0, 0, 1 * tileWidth, 1 * tileHeight, true, true), mixBounds(0, 0, 1 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x1nofly = registerMix(n('collider-2x1nofly'), mixColliderRect(0, 0, 2 * tileWidth, 1 * tileHeight, true, true), mixBounds(0, 0, 2 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x2nofly = registerMix(n('collider-1x2nofly'), mixColliderRect(0, 0, 1 * tileWidth, 2 * tileHeight, true, true), mixBounds(0, 0, 1 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider3x1interactable = registerMix(n('collider-3x1interactable'), mixInteract(0, 0, 3 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x1interactable = registerMix(n('collider-2x1interactable'), mixInteract(0, 0, 2 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider3x3nofly = registerMix(n('collider-3x3nofly'), mixColliderRect(0, 0, 3 * tileWidth, 3 * tileHeight, true, true), mixBounds(0, 0, 3 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x3nofly = registerMix(n('collider-4x3nofly'), mixColliderRect(0, 0, 4 * tileWidth, 3 * tileHeight, true, true), mixBounds(0, 0, 4 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x4nofly = registerMix(n('collider-4x4nofly'), mixColliderRect(0, 0, 4 * tileWidth, 4 * tileHeight, true, true), mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x4 = registerMix(n('collider-4x4'), mixColliderRect(0, 0, 4 * tileWidth, 4 * tileHeight, false, true), mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));

export const collider4x125 = registerMix(n('collider-4x125'), mixColliderRect(0, 0, 4 * tileWidth, 30, false, true), mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x125nofly = registerMix(n('collider-4x125nofly'), mixColliderRect(0, 0, 4 * tileWidth, 30, true, true), mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x09 = registerMix(n('collider-4x09'), mixColliderRect(0, 0, 4 * tileWidth, 9, false, true), mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x105 = registerMix(n('collider-2x105'), mixColliderRect(0, 0, 2 * tileWidth, 36, false, true), mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));

export const collider125x1nofly = registerMix(n('collider-125x1nofly'), mixColliderRect(0, 0, 1.25 * tileWidth, 1 * tileHeight, true, true), mixBounds(0, 0, 1.5 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x2nofly = registerMix(n('collider-125x2nofly'), mixColliderRect(0, 0, 1.25 * tileWidth, 2 * tileHeight, true, true), mixBounds(0, 0, 1.5 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x3nofly = registerMix(n('collider-125x3nofly'), mixColliderRect(0, 0, 1.25 * tileWidth, 3 * tileHeight, true, true), mixBounds(0, 0, 1.5 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x4nofly = registerMix(n('collider-125x4nofly'), mixColliderRect(0, 0, 1.25 * tileWidth, 4 * tileHeight, true, true), mixBounds(0, 0, 1.5 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x1 = registerMix(n('collider-125x1'), mixColliderRect(0, 0, 1.5 * tileWidth, 1 * tileHeight, false, true), mixBounds(0, 0, 1.25 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x2 = registerMix(n('collider-125x2'), mixColliderRect(0, 0, 1.5 * tileWidth, 2 * tileHeight, false, true), mixBounds(0, 0, 1.25 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x3 = registerMix(n('collider-125x3'), mixColliderRect(0, 0, 1.5 * tileWidth, 3 * tileHeight, false, true), mixBounds(0, 0, 1.25 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x4 = registerMix(n('collider-125x4'), mixColliderRect(0, 0, 1.5 * tileWidth, 4 * tileHeight, false, true), mixBounds(0, 0, 1.25 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));

// trees

const stumpsTall = false;
const multicolPals = [0, 1];
const treeAutumnPals = [2, 3, 4];

export const web = doodad(n('web'), sprites.web, -6, 39, 0,
	mixFlags(EntityFlags.SeeThrough),
	mixCover(-50, -135, 0, 0));

export const xmasLights = registerMix(n('xmas-lights'), mixLightSprite(sprites.light6, WHITE, 75, 180));
export const xmasLight = registerMix(n('xmas-light'), mixLight(0x926923ff, 0, 0, 50, 50));


const tree1Options = { sprite: sprites.tree_1, dx: 5, dy: 9 };
const tree2Options = { sprite: sprites.tree_2, dx: 10, dy: 32 };
const tree3Options = { sprite: sprites.tree_3, dx: 21, dy: 59 };

export const trees1 = times(3, i => registerMix(n(`tree1-${i}`),
	mixDrawSeasonal({
		summer: { ...tree1Options, palette: 0 },
		autumn: { ...tree1Options, palette: treeAutumnPals[i] },
		winter: { ...tree1Options, palette: 1 },
	})));

export const trees2 = times(3, i => registerMix(n(`tree2-${i}`),
	mixDrawSeasonal({
		summer: { ...tree2Options, palette: 0 },
		autumn: { ...tree2Options, palette: treeAutumnPals[i] },
		winter: { sprite: sprites.tree_winter_2, dx: 10, dy: 32 },
	})));

export const trees3 = times(3, i => registerMix(n(`tree3-${i}`),
	mixDrawSeasonal({
		summer: { ...tree3Options, palette: 0 },
		autumn: { ...tree3Options, palette: treeAutumnPals[i] },
		winter: { sprite: sprites.tree_winter_3, dx: 21, dy: 59 },
	}),
	mixColliderRounded(-3, -2, 6, 4, 1)));

export const tree1 = trees1[0];
export const tree2 = trees2[0];
export const tree3 = trees3[0];

export const [tree4, [tree4Stump]] = createTree(n('tree4'), 31, 86, 0, {
	stumpCollider: mixColliderRounded(-5, 3, 12, 8, 1, stumpsTall),
	trunkCollider: mixColliderRounded(-5, 3, 12, 8, 1),
	cover: rect(-20, -77, 0, 0),
	variants: times(3, i =>
		({
			stump: sprites.tree_4Stump0,
			stumpWinter: sprites.tree_winter_4Stump0,
			crown: sprites.tree_4Crown0_0,
			crownWinter: sprites.tree_winter_4Crown0_0,
			palette: 0,
			paletteAutumn: treeAutumnPals[i],
			paletteWinter: 1,
		})),
});

export const [tree5, [tree5Stump]] = createTree(n('tree5'), 43, 120, 0, {
	stumpCollider: mixColliderRounded(-12, -2, 16, 8, 2, stumpsTall),
	trunkCollider: mixColliderRounded(-21, -3, 38, 10, 6),
	cover: rect(-30, -106, 0, 0),
	variants: flatten(times(3, i => [
		{
			stump: sprites.tree_5Stump0,
			stumpWinter: sprites.tree_winter_5Stump0,
			crown: sprites.tree_5Crown0_0,
			crownWinter: sprites.tree_winter_5Crown0_0,
			palette: multicolPals[i],
			paletteAutumn: treeAutumnPals[i],
			paletteWinter: 0,
		},
	]))
});


export const [tree7, [tree7Stump]] = createTree(n('tree7'), 31, 86, 0, {
	stumpCollider: mixColliderRounded(-5, 3, 12, 8, 1, stumpsTall),
	trunkCollider: mixColliderRounded(-5, 3, 12, 8, 1),
	cover: rect(-20, -77, 0, 0),
	variants: times(3, i =>
		({
			stump: sprites.tree_7Stump0,
			stumpWinter: sprites.tree_winter_4Stump0,
			crown: sprites.tree_7Crown0_0,
			crownWinter: sprites.tree_winter_4Crown0_0,
			palette: 0,
			paletteAutumn: treeAutumnPals[i],
			paletteWinter: 1,
		})),
});

export const [tree8, [tree8Stump]] = createTree(n('tree8'), 43, 120, 0, {
	stumpCollider: mixColliderRounded(-12, -2, 16, 8, 2, stumpsTall),
	trunkCollider: mixColliderRounded(-21, -3, 38, 10, 6),
	cover: rect(-30, -106, 0, 0),
	variants: times(3, i =>
		({
			stump: sprites.tree_8Stump0,
			stumpWinter: sprites.tree_winter_8Stump0,
			crown: sprites.tree_8Crown0_0,
			crownWinter: sprites.tree_winter_8Crown0_0,
			palette: 0,
			paletteAutumn: treeAutumnPals[i],
			paletteWinter: 1,
		})),
});

export const [tree, [treeStump1, treeStump2]] = createTree(n('tree'), 80, 162, 30, {
	stumpCollider: mixColliderRounded(-16, -1, 32, 12, 4, stumpsTall),
	trunkCollider: mixColliderRounded(-16, -1, 32, 12, 4),
	cover: rect(-50, -135, 0, 0),
	variants: flatten(times(3, i => [
		{
			stump: sprites.tree_6Stump0,
			stumpWinter: sprites.tree_6StumpWinter0,
			trunk: sprites.tree_6Trunk0,
			trunkWinter: sprites.tree_6Trunk0,
			crown: sprites.tree_6Crown0_0,
			crownWinter: sprites.tree_6Crown0_0,
			webX: 0, webY: 0, spiderHeight: 19,
			palette: 0, paletteWinter: 1, paletteAutumn: treeAutumnPals[i],
		},
		{
			stump: sprites.tree_6Stump1,
			stumpWinter: sprites.tree_6StumpWinter1,
			trunk: sprites.tree_6Trunk1,
			trunkWinter: sprites.tree_6Trunk1,
			crown: sprites.tree_6Crown0_1,
			crownWinter: sprites.tree_6Crown0_1,
			webX: -2, webY: 0, spiderHeight: 19,
			palette: 0, paletteWinter: 1, paletteAutumn: treeAutumnPals[i],
		},
		{
			stump: sprites.tree_6Stump0,
			stumpWinter: sprites.tree_6StumpWinter0,
			trunk: sprites.tree_6Trunk0,
			trunkWinter: sprites.tree_6Trunk0,
			crown: sprites.tree_6Crown1_0,
			crownWinter: sprites.tree_6Crown1_0,
			webX: 0, webY: -4, spiderHeight: 27,
			palette: 0, paletteWinter: 1, paletteAutumn: treeAutumnPals[i],
		},
		{
			stump: sprites.tree_6Stump1,
			stumpWinter: sprites.tree_6StumpWinter1,
			trunk: sprites.tree_6Trunk1,
			trunkWinter: sprites.tree_6Trunk1,
			crown: sprites.tree_6Crown1_1,
			crownWinter: sprites.tree_6Crown1_1,
			webX: -2, webY: -4, spiderHeight: 27,
			palette: 0, paletteWinter: 1, paletteAutumn: treeAutumnPals[i],
		},
	]))
});

const pine1Options = { sprite: sprites.pine_1, dx: 7, dy: 18 };
const pine2Options = { sprite: sprites.pine_2, dx: 10, dy: 35 };

export const pine1 = registerMix(n('pine1'),
	mixDrawSeasonal({
		summer: { ...pine1Options, palette: 0 },
		winter: { ...pine1Options, palette: 0 },
	}));

export const pine2 = registerMix(n('pine2'),
	mixDrawSeasonal({
		summer: { ...pine2Options, palette: 0 },
		winter: { ...pine2Options, palette: 0 },
	}),
	mixColliderRounded(-3, -2, 6, 4, 1));

export const [pine3, [pine3Stump]] = createTree(n('pine3'), 25, 68, 0, {
	stumpCollider: mixColliderRounded(-5, -1, 12, 6, 1, stumpsTall),
	trunkCollider: mixColliderRounded(-5, -1, 12, 6, 1),
	crownCollider: mixColliderRounded(-14, -6, 29, 12, 4),
	cover: rect(-17, -41, 0, 0),
	variants: [
		{
			stump: sprites.pine_3Stump0,
			stumpWinter: sprites.pine_winter_3Stump0,
			crown: sprites.pine_3Crown0_0,
			crownWinter: sprites.pine_winter_3Crown0_0,
			palette: 0, paletteWinter: 1
		},
	]
});

export const [pine4, [pine4Stump]] = createTree(n('pine4'), 41, 104, 0, {
	stumpCollider: mixColliderRounded(0, 0, 0, 0, 0, stumpsTall),
	trunkCollider: mixColliderRounded(0, 10, 0, 0, 0),
	crownCollider: mixColliderRounded(-9, -4, 18, 18, 6),
	cover: rect(-23, -68, 0, 0),
	variants: [
		{
			stump: sprites.pine_4Stump0,
			stumpWinter: sprites.pine_winter_4Stump0,
			crown: sprites.pine_4Crown0_0,
			crownWinter: sprites.pine_winter_4Crown0_0,
			palette: 0, paletteWinter: 1
		},
	]
});

export const [pine5, [pine5Stump]] = createTree(n('pine5'), 53, 136, 0, {
	stumpCollider: mixColliderRounded(-6, -5, 18, 10, 4, stumpsTall),
	trunkCollider: mixColliderRounded(-6, -5, 20, 10, 4),
	cover: rect(-38, -95, 0, 0),
	variants: [
		{
			stump: sprites.pine_5Stump0,
			stumpWinter: sprites.pine_winter_5Stump0,
			crown: sprites.pine_5Crown0_0,
			crownWinter: sprites.pine_winter_5Crown0_0,
			palette: 0, paletteWinter: 1
		},
	]
});

const xmasCrown: ColorShadow = {
	color: sprites.christmastree.color,
	shadow: sprites.pine_6Crown0_0.shadow,
	palettes: sprites.christmastree.palettes,
};

export const [pine, [pineStump]] = createTree(n('pine'), 75, 218, 0, {
	stumpCollider: mixColliderRounded(0, 0, 0, 0, 0, stumpsTall),
	trunkCollider: mixColliderRounded(0, 0, 0, 0, 0),
	crownCollider: mixColliderRounded(-19, -8, 38, 18, 7),
	cover: rect(-20, -120, 0, 0),
	variants: [
		{
			stump: sprites.pine_6Stump0,
			stumpWinter: sprites.pine_winter_6Stump0,
			crown: sprites.pine_6Crown0_0,
			crownWinter: sprites.pine_winter_6Crown0_0,
			palette: 0, paletteWinter: 2
		},
		{
			stump: sprites.pine_6Stump0,
			stumpWinter: sprites.pine_winter_6Stump0,
			crown: xmasCrown, palette: 0,
			crownWinter: xmasCrown
		},
	]
});

// tree helpers

interface TreeVariant {
	stump: PaletteRenderable;
	stumpWinter?: PaletteRenderable;
	trunk?: PaletteRenderable;
	trunkWinter?: PaletteRenderable;
	crown: PaletteRenderable;
	crownWinter: PaletteRenderable;
	webX?: number;
	webY?: number;
	spiderHeight?: number;
	palette?: number;
	paletteWinter?: number;
	paletteAutumn?: number;
}

interface TreeParams {
	variants: TreeVariant[];
	cover: Rect;
	stumpCollider?: MixinEntity;
	trunkCollider?: MixinEntity;
	crownCollider?: MixinEntity;
}

type CreateTreeMethod = (x: number, y: number, v: number, hasWeb?: boolean, hasSpider?: boolean) => Entity[];

function createTree(
	name: string, offsetX: number, offsetY: number, crownOffset: number,
	{ cover, stumpCollider, trunkCollider, crownCollider, variants }: TreeParams,
): [CreateTreeMethod, CreateEntityMethod[], (CreateEntityMethod | undefined)[], CreateEntityMethod[]] {
	const trunkCover: MixinEntity = base => base.coverBounds = cover;
	const crownCover = mixCover(cover.x, cover.y - crownOffset, cover.w, cover.h);
	const crownFlags = mixServerFlags(ServerFlags.TreeCrown);
	const crownMinimap = mixMinimap(0x386c4fff, rect(-1, -1, 3, 3), 2);

	const stumps = variants.map((v, i) => v.stump && registerMix(n(`${name}-stump-${i}`),
		mixDrawSeasonal({
			summer: { sprite: v.stump, dx: offsetX, dy: offsetY, palette: v.palette || 0 },
			autumn: { sprite: v.stump, dx: offsetX, dy: offsetY, palette: v.paletteAutumn || v.palette || 0 },
			winter: { sprite: v.stumpWinter || v.stump, dx: offsetX, dy: offsetY, palette: v.paletteWinter || v.palette || 0 },
		}),
		stumpCollider,
		mixOrder(1)));

	const stumpsTall = variants.map((v, i) => v.stump && registerMix(n(`${name}-stump-tall-${i}`),
		mixDrawSeasonal({
			summer: { sprite: v.stump, dx: offsetX, dy: offsetY, palette: v.palette || 0 },
			autumn: { sprite: v.stump, dx: offsetX, dy: offsetY, palette: v.paletteAutumn || v.palette || 0 },
			winter: { sprite: v.stumpWinter || v.stump, dx: offsetX, dy: offsetY, palette: v.paletteWinter || v.palette || 0 },
		}),
		trunkCollider,
		mixOrder(1)));

	const trunks = variants.map((v, i) => v.trunk && registerMix(n(`${name}-trunk-${i}`),
		mixDrawSeasonal({
			summer: { sprite: v.trunk, dx: offsetX, dy: offsetY, palette: v.palette || 0 },
			autumn: { sprite: v.trunk, dx: offsetX, dy: offsetY, palette: v.paletteAutumn || v.palette || 0 },
			winter: { sprite: v.trunkWinter || v.trunk, dx: offsetX, dy: offsetY, palette: v.paletteWinter || v.palette || 0 },
		}),
		trunkCover,
		mixFlags(EntityFlags.SeeThrough),
		mixOrder(2)));

	const crowns = variants.map((v, i) => v.crown && registerMix(n(`${name}-crown-${i}`),
		mixDrawSeasonal({
			summer: { sprite: v.crown, dx: offsetX, dy: offsetY + crownOffset, palette: v.palette || 0 },
			autumn: { sprite: v.crown, dx: offsetX, dy: offsetY + crownOffset, palette: v.paletteAutumn || v.palette || 0 },
			winter: { sprite: v.crownWinter || v.crown || v.crown, dx: offsetX, dy: offsetY + crownOffset,
				palette: v.paletteWinter || v.palette || 0 },
		}),
		mixFlags(EntityFlags.SeeThrough), mixOrder(3),
		crownCollider, crownCover, crownFlags, crownMinimap));

	const trees = variants.map((v, i) => ({
		stump: stumps[i],
		stumpTall: stumpsTall[i],
		trunk: trunks[i],
		crown: crowns[i],
		webX: v.webX,
		webY: v.webY,
		spiderHeight: v.spiderHeight,
	}));

	function tree(x: number, y: number, v?: number, hasWeb?: boolean, hasSpider?: boolean): Entity[] {
		const { stumpTall, trunk, crown, webX, webY, spiderHeight } = trees[v || 0];

		return compact([
			stumpTall && stumpTall(x, y),
			trunk && trunk(x, y),
			crown && crown(x, y + (crownOffset / tileHeight)),
			hasWeb ? web(x + (webX! / tileWidth), y + (webY! / tileHeight)) : undefined,
			hasSpider ? spider(x - 1, y + 0.3, { height: spiderHeight!, time: Math.random() * 100 }) : undefined,
		]);
	}

	return [tree, stumps, trunks, crowns];
}

export const stashEntities = [
	rose, cookie, cookiePony, letter, rope,
];

export const placeableMapEntities: { type: number; name: string; }[] = [
	{ type: campfireOn.type, name: 'Campfire (lit)' },
	{ type: campfireOff.type, name: 'Campfire (unlit)' },
];

export const fruits = [
	//apple,
	//apple2,
	//appleGreen,
	//appleGreen2,
	orange,
	//pear,
	banana,
	//lemon,
	//lime,
	//carrotHeld,
	//mango,
	grapesGreen[0],
	grapesPurple[0],
];

interface Tools {
	type: number;
	text: number;
	textMobile: number;
}

export const tools: Tools[] = [];

if (SERVER) {
	tools.push({
		type: placeEntitiesTool.type,
		text: DefinedLocalization.define({
			default: 'Hammer: place object\nUse [mouse wheel] to switch objects\nUse [spacebar] to switch type\nHold [shift] to clone objects\nHold [ctrl] to move objects',
			ru: 'Молоток: установка предметов\nИспользуйте [колесо мыши] чтобы сменить предмет\nИспользуйте [пробел] чтобы изменить вид предмета\nУдерживайте [ctrl] чтобы двигать предметы',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Hammer: place object',
			ru: 'Молоток: установка предметов',
		}),
	},
	{
		type: colorEntitiesTool.type,
		text: DefinedLocalization.define({
			default: 'Screwdriver: change object type\nHold [shift] to switch to previous type',
			ru: 'Отвёртка: сменить вид предмета\nУдерживайте [shift] чтобы выбрать предыдущий вид',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Screwdriver: change object',
			ru: 'Отвёртка: сменить вид предмета',
		}),
	},
	{
		type: moveEntitiesTool.type,
		text: DefinedLocalization.define({
			default: 'Crowbar: move object',
			ru: 'Лом: переместить предмет',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Crowbar: move object',
			ru: 'Лом: переместить предмет',
		}),
	},
	{
		type: cloneEntitiesTool.type,
		text: DefinedLocalization.define({
			default: 'Wand: clone object\nPress [spacebar] when cloning to switch type',
			ru: 'Волшебная палочка: клонирование объектов\nНажмите [пробел] во время клонирования чтобы изменить вид предмета',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Wand: clone object',
			ru: 'Волшебная палочка: клонирование объектов',
		}),
	},
	{
		type: removeEntitiesTool.type,
		text: DefinedLocalization.define({
			default: 'Broom: remove object\nHold [shift] to clone objects\nHold [ctrl] to move objects',
			ru: 'Метла: удалить предмет\nУдерживайте [shift] чтобы клонировать объект\nУдерживайте [ctrl] чтобы двигать предмет',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Broom: remove object',
			ru: 'Метла: удалить предмет',
		}),
	},
	{
		type: changeTileTool.type,
		text: DefinedLocalization.define({
			default: 'Shovel: change floor\nUse [mouse wheel] to switch floor type\nUse [shift] to pick floor type',
			ru: 'Лопата: изменение пола\nИспользуйте [колесо мыши] чтобы изменить тип пола\nИспользуйте [shift+клик] чтобы скопировать тип пола',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Shovel: change floor',
			ru: 'Лопата: изменение пола',
		}),
	},
	{
		type: changeWallsTool.type,
		text: DefinedLocalization.define({
			default: 'Saw: place & remove walls\nuse [mouse wheel] to switch wall type\nDrag selection to place or remove wall section',
			ru: 'Пила: установка и удаление стен\nИспользуйте [колесо мыши] чтобы сменить тип стены\nПеремещайте выделение чтобы установить или удалить часть стены',
		}),
		textMobile: DefinedLocalization.define({
			default: 'Saw: place & remove walls',
			ru: 'Пила: установка и удаление стен',
		}),
	});
}

export const candies1Types = [candyCane1, candyCane2, cookie, cookiePony].map(e => e.type);
export const candies2Types = [cookie, cookiePony].map(e => e.type);
export const bookHeldTypes = [bookHeldPurple, bookHeldBlue, bookHeldGreen, bookHeldBrown, bookHeldRed].map(e => e.type);

export const misc = [
	{ type: flare1.type, text: 'Melee: Flare (1)', textMobile: 'Flare (1)' },
	{ type: flare2.type, text: 'Melee: Flare (2)', textMobile: 'Flare (2)' },
	{ type: cigar1.type, text: 'Misc: Cigar (fresh)', textMobile: 'Cigar (fresh)' },
	{ type: cigar2.type, text: 'Misc: Cigar (burning)', textMobile: 'Cigar (burning)' },
	{ type: cigar3.type, text: 'Misc: Cigar (smoked)', textMobile: 'Cigar (smoked)' },
	{ type: chemlightBlue.type, text: 'Misc: Chem Light Blue', textMobile: 'Chem Light Blue' },
	{ type: chemlightGreen.type, text: 'Misc: Chem Light Green', textMobile: 'Chem Light Green' },
	{ type: chemlightRed.type, text: 'Misc: Chem Light Red', textMobile: 'Chem Light Red' },
	{ type: chemlightYellow.type, text: 'Misc: Chem Light Yellow', textMobile: 'Chem Light Yellow' },
	//{ type: heldMedkit.type, text: 'Misc: Medkit', textMobile: 'Medkit' },
];

if (DEVELOPMENT) {
	if (pony.type !== PONY_TYPE) {
		throw new Error(`Invalid pony type ${pony.type} !== ${PONY_TYPE}`);
	}

	for (const { type } of entities) {
		if (type === 0)
			continue;

		const entity = createAnEntity(type, 0, 0, 0, {}, mockPaletteManager, defaultWorldState);
		const name = getEntityTypeName(type);

		if (entity.colliders) {
			const maxWidth = (hasFlag(entity.flags, EntityFlags.Movable) ? 1 : 4) * tileWidth;
			const maxHeight = (hasFlag(entity.flags, EntityFlags.Movable) ? 1 : 5) * tileHeight;

			for (const { x, y, w, h } of entity.colliders) {
				if ((x < -maxWidth || (x + w) > maxWidth || y < -maxHeight || (y + h) > maxHeight)) {
					throw new Error(`Invalid entity "${name}": Collider too large ${JSON.stringify({ x, y, w, h })}`);
				}
			}
		}
	}
}

//shrooms
const cavemushroomLight = 0x85cd85ff;
const mixCavemushroomLight = mixLight(cavemushroomLight, 0, 5, 100, 125);

export const cavemushrooms1 = doodad(n('cavemushrooms1'),
	sprites.cavemushrooms_1, 8, 16, 0,
	mixLightSprite(sprites.light_cavemushrooms1, 0x85cd85ff, 8, 16),
	mixCavemushroomLight);

export const cavemushrooms2 = doodad(n('cavemushrooms2'),
	sprites.cavemushrooms_2, 8, 14, 0,
	mixLightSprite(sprites.light_cavemushrooms2, 0x85cd85ff, 8, 14),
	mixCavemushroomLight);

export const cavemushrooms3 = doodad(n('cavemushrooms3'),
	sprites.cavemushrooms_3, 8, 10, 0,
	mixLightSprite(sprites.light_cavemushrooms3, 0x85cd85ff, 8, 10),
	mixCavemushroomLight);

//guardpost
//export const guardpost1 = doodad(n('guardpost1'), sprites.guardpost_guardpost1, 36, 118, 0,
export const guardpost1 = doodad(n('guardpost1'), sprites.guardpost_guardpost1, 36, 118, 0, mixFlags(EntityFlags.SeeThrough), mixOrder(1),
	mixColliders(
		collider(-42, -1, 90, 7, true),
		collider(-42, -54, 90, 7, true),
		collider(-42, -44, 22, 40, true),
	));
//export const guardpost2= doodad(n('guardpost2'), sprites.guardpost_guardpost2, 24, -10, 0);
export const guardpost2 = doodad(n('guardpost2'), sprites.guardpost_guardpost2, 29, 66, 0);
export const guardpost3 = doodad(n('guardpost3'), sprites.guardpost_guardpost3, 26, 57, 0);
export const guardpostBlock = doodad(n('guardpostBlock'), sprites.guardpost_guardpostblock, 8, 33, 0, mixColliderRect(-12, -13, 140, 20, true, true));
export const guardpostWall1 = doodad(n('guardpostWall1'), sprites.guardpost_wall1, 34, 114, 0);
export const guardpostWall2 = doodad(n('guardpostWall2'), sprites.guardpost_wall2, -34, 114, 0);

//saloon
export const saloonLights = registerMix(n('saloonLights'), mixLight(0xdcba0080, 0, 0, 100, 200));
export const saloonLightsDoor = registerMix(n('saloonLightsDoor'), mixLight(0xd4cca3ff, 0, 0, 100, 150), mixFlags(EntityFlags.OnOff));

export const saloonLogoLightRed = registerMix(n('saloonLogoLightRed'), mixLight(0xc01c4320, 0, 0, 75, 75));
export const saloonLogoLightBlue = registerMix(n('saloonLogoLightBlue'), mixLight(0x4849b120, 0, 0, 75, 75));
export const saloonLogoLightGreen = registerMix(n('saloonLogoLightGreen'), mixLight(0x5cb14820, 0, 0, 75, 75));
export const saloonLogoLightYellow = registerMix(n('saloonLogoLightYellow'), mixLight(0xb1924820, 0, 0, 75, 75));

export const toysLightRed = registerMix(n('toysLightRed'), mixLight(0xc01c4320, 0, 0, 40, 40));
export const toysLightBlue = registerMix(n('toysLightBlue'), mixLight(0x4849b120, 0, 0, 40, 40));
export const toysLightGreen = registerMix(n('toysLightGreen'), mixLight(0x5cb14820, 0, 0, 40, 40));
export const toysLightYellow = registerMix(n('toysLightYellow'), mixLight(0xb1924820, 0, 0, 40, 40));

export const buildingSaloon2Sign = registerMix(n('buildingSaloon2Sign'),
	mixDraw(sprites.building_saloon_sign, 90, 157),
	mixLightSprite(sprites.light_saloon_signNew, WHITE, 90, 157),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2Piece1 = registerMix(n('buildingSaloon2Piece'),
	mixDraw(sprites.building_saloon_wall_piece1, 0, 77),
	mixLightSprite(sprites.light_saloon_windowNew, WHITE, -25, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2Piece2 = registerMix(n('buildingSaloon2Piece2'),
	mixDraw(sprites.building_saloon_wall_piece2, 0, 77),
	mixLightSprite(sprites.light_saloon_windowNew, WHITE, -17, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2Piece3 = registerMix(n('buildingSaloon2Piece3'),
	mixDraw(sprites.building_saloon_wall_piece3, 0, 77),
	mixLightSprite(sprites.light_saloon_windowNew, WHITE, -17, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2Piece4 = registerMix(n('buildingSaloon2Piece4'),
	mixDraw(sprites.building_saloon_wall_piece4, 0, 77),
	mixLightSprite(sprites.light_saloon_windowNew, WHITE, -10, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2Piece5 = registerMix(n('buildingSaloon2Piece5'),
	mixDraw(sprites.building_saloon_wall_piece5, 0, 77),
	mixLightSprite(sprites.light_saloon_doorNew, WHITE, 2, 53),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2EntranceDay = doodad(n('buildingSaloon2EntranceDay'), sprites.building_saloon_entrance_doors_day, 0, 26, 0);
export const buildingSaloon2EntranceNight = doodad(n('buildingSaloon2EntranceNight'), sprites.building_saloon_entrance_doors_night, 0, 26, 0);
export const buildingSaloon2Roof1 = doodad(n('buildingSaloon2Roof1'), sprites.building_saloon_roof_piece1, 0, 184, 0, mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));
export const buildingSaloon2Roof2 = doodad(n('buildingSaloon2Roof2'), sprites.building_saloon_roof_piece2, 0, 184, 0, mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));
export const buildingSaloon2Roof3 = doodad(n('buildingSaloon2Roof3'), sprites.building_saloon_roof_piece3, 0, 184, 0, mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));
export const buildingSaloon2Roof4 = doodad(n('buildingSaloon2Roof4'), sprites.building_saloon_roof_piece4, 0, 184, 0, mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const buildingSaloon2ShadowDay1 = registerMix(n('buildingSaloon2ShadowDay1'), mixDraw(sprites.building_saloon_shadow_day1, 0, 88));
export const buildingSaloon2ShadowDay2 = registerMix(n('buildingSaloon2ShadowDay2'), mixDraw(sprites.building_saloon_shadow_day2, 0, 88));
export const buildingSaloon2ShadowDay3 = registerMix(n('buildingSaloon2ShadowDay3'), mixDraw(sprites.building_saloon_shadow_day3, 0, 88));
export const buildingSaloon2ShadowDay4 = registerMix(n('buildingSaloon2ShadowDay4'), mixDraw(sprites.building_saloon_shadow_day4, 0, 88));
export const buildingSaloon2ShadowNight1 = registerMix(n('buildingSaloon2ShadowNight1'), mixDraw(sprites.building_saloon_shadow_night1, 0, 85));
export const buildingSaloon2ShadowNight2 = registerMix(n('buildingSaloon2ShadowNight2'), mixDraw(sprites.building_saloon_shadow_night2, 0, 85));
export const buildingSaloon2ShadowNight3 = registerMix(n('buildingSaloon2ShadowNight3'), mixDraw(sprites.building_saloon_shadow_night3, 0, 85));
export const buildingSaloon2ShadowNight4 = registerMix(n('buildingSaloon2ShadowNight4'), mixDraw(sprites.building_saloon_shadow_night4, 0, 85));

export const buildingSaloon2ShadowDoor = registerMix(n('buildingSaloon2ShadowDoor'),
	mixDrawShadow(sprites.building_saloon_entrance_shadow, 0, 53),
	mixFlags(EntityFlags.Decal | EntityFlags.StaticY), mixOrder(2));

export const salooncabinet1 = doodad(n('salooncabinet1'), sprites.cabinet_saloon1, 26, 72, 0, mixColliderRect(-33, -8, 67, 15), mixOrder(1));
export const salooncabinet2 = doodad(n('salooncabinet2'), sprites.cabinet_saloon1, 26, 72, 1, mixColliderRect(-33, -8, 67, 15), mixOrder(1));
//export const salooncabinet1A = doodad(n('salooncabinet1A'), sprites.cabinet_saloon1, 26, 72, 1, mixColliderRect(-31, -8, 63, 12), mixOrder(1));
//export const salooncabinet1B = doodad(n('salooncabinet1B'), sprites.cabinet_saloon1, 26, 72, 2, mixColliderRect(-31, -8, 63, 12), mixOrder(1));
export const salooncabinetdrinks1 = doodad(n('salooncabinetdrinks1'), sprites.drinksTall_cabinet1, 20, 53, 0,
	mixFlags(EntityFlags.Interactive),
	mixInteract(-24, -63, 49, 66, 3),

	mixOrder(2));

export const salooncabinetdrinks2 = doodad(n('salooncabinetdrinks2'), sprites.drinksTall_cabinet2, -5, 53, 0,
	mixFlags(EntityFlags.Interactive),
	mixInteract(-24, -62, 49, 66, 3),
	mixOrder(2));

export const saloonstand1 = doodad(n('saloonstand1'), sprites.standsSaloon_stand1, 90, 60, 0);
export const saloonstand2 = doodad(n('saloonstand2'), sprites.standsSaloon_stand2, 0, 32, 0);
export const saloongun = doodad(n('saloongun'), sprites.saloon_gun, 26, 60, 0);
export const saloonhorns = doodad(n('saloonhorns'), sprites.saloon_horns, 26, 60, 0);
export const cabinetglass1 = doodad(n('cabinetglass1'), sprites.glass_cabinetglass1, 18, 38, 0, mixOrder(1));
export const cabinetglass2 = doodad(n('cabinetglass2'), sprites.glass_cabinetglass2, 20, 53, 0, mixOrder(3));
export const cabinetglass2ruined1 = doodad(n('cabinetglass2ruined1'), sprites.glass_saloonruined1, 20, 53, 0, mixOrder(3));
export const drinksshelf = doodad(n('drinksshelf'), sprites.saloon_drinksshelf, 27, 62, 0);
export const drinksshelflower = doodad(n('drinksshelflower'), sprites.saloon_drinksshelf, 27, 40, 0,
	mixFlags(EntityFlags.Interactive),
	mixInteract(-33, -68, 160, 50, 3));
export const saloonsofa4 = doodad(n('saloonsofa4'), sprites.sofa$sofaseat_sofaseatLeft, 0, 3, 0, mixFlags(EntityFlags.StaticY));
export const saloonsofa5 = doodad(n('saloonsofa5'), sprites.sofa$sofaseat_sofaseatRight, 0, 3, 0, mixFlags(EntityFlags.StaticY));
export const saloonsofaback = doodad(n('saloonsofaback'), sprites.sofa$sofaseat_sofaseatBack, 3, 90, 0, mixColliderRect(-7, -62, 20, 64, true), mixFlags(EntityFlags.StaticY));
export const saloonstool1 = doodad(n('saloonstool1'), sprites.saloon_stool1, 12, 10, 0, mixFlags(EntityFlags.StaticY));
export const saloonstool2 = doodad(n('saloonstool2'), sprites.saloon_stool2, 12, 10, 0, mixFlags(EntityFlags.StaticY), mixOrder(4));
export const saloontablerounded = doodad(n('saloontablerounded'), sprites.saloon_tableround, 23, 14, 0, mixColliderRounded(-26, 4, 52, 28, 5), mixFlags(EntityFlags.StaticY));
export const saloontablesquare = doodad(n('saloontablesquare'), sprites.saloon_tablesquare, 28, 10, 0, mixColliderRect(-30, -1 , 61, 68), mixFlags(EntityFlags.StaticY));
export const saloonpiano = doodad(n('saloonpiano'), sprites.saloon_piano, 25, 65, 0, mixColliderRect(-34, -20, 84, 21, true), mixFlags(EntityFlags.StaticY));
//yellow green black amber magenta purple red blue

const poolballHold = mixPickable(29, 46);
const poolballX = 0;
const poolballY = 4;

export const poolball1Awhite = doodad(n('poolball1Awhite'), sprites.pooltable_ball1a, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball2Awhite = doodad(n('poolball2Awhite'), sprites.pooltable_ball2a, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball3Awhite = doodad(n('poolball3Awhite'), sprites.pooltable_ball3a, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball4Awhite = doodad(n('poolball4Awhite'), sprites.pooltable_ball4a, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball1Bwhite = doodad(n('poolball1Bwhite'), sprites.pooltable_ball1b, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball2Bwhite = doodad(n('poolball2Bwhite'), sprites.pooltable_ball2b, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball3Bwhite = doodad(n('poolball3Bwhite'), sprites.pooltable_ball3b, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball4Bwhite = doodad(n('poolball4Bwhite'), sprites.pooltable_ball4b, poolballX, poolballY, 0, mixOrder(1), poolballHold);

export const poolball1Ayellow = doodad(n('poolball1Ayellow'), sprites.pooltable_ball1a, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball2Ayellow = doodad(n('poolball2Ayellow'), sprites.pooltable_ball2a, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball3Ayellow = doodad(n('poolball3Ayellow'), sprites.pooltable_ball3a, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball4Ayellow = doodad(n('poolball4Ayellow'), sprites.pooltable_ball4a, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball1Byellow = doodad(n('poolball1Byellow'), sprites.pooltable_ball1b, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball2Byellow = doodad(n('poolball2Byellow'), sprites.pooltable_ball2b, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball3Byellow = doodad(n('poolball3Byellow'), sprites.pooltable_ball3b, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball4Byellow = doodad(n('poolball4Byellow'), sprites.pooltable_ball4b, poolballX, poolballY, 1, mixOrder(1), poolballHold);

export const poolball1Agreen = doodad(n('poolball1Agreen'), sprites.pooltable_ball1a, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball2Agreen = doodad(n('poolball2Agreen'), sprites.pooltable_ball2a, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball3Agreen = doodad(n('poolball3Agreen'), sprites.pooltable_ball3a, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball4Agreen = doodad(n('poolball4Agreen'), sprites.pooltable_ball4a, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball1Bgreen = doodad(n('poolball1Bgreen'), sprites.pooltable_ball1b, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball2Bgreen = doodad(n('poolball2Bgreen'), sprites.pooltable_ball2b, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball3Bgreen = doodad(n('poolball3Bgreen'), sprites.pooltable_ball3b, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball4Bgreen = doodad(n('poolball4Bgreen'), sprites.pooltable_ball4b, poolballX, poolballY, 2, mixOrder(1), poolballHold);

export const poolball1Ablack = doodad(n('poolball1Ablack'), sprites.pooltable_ball1a, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball2Ablack = doodad(n('poolball2Ablack'), sprites.pooltable_ball2a, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball3Ablack = doodad(n('poolball3Ablack'), sprites.pooltable_ball3a, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball4Ablack = doodad(n('poolball4Ablack'), sprites.pooltable_ball4a, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball1Bblack = doodad(n('poolball1Bblack'), sprites.pooltable_ball1b, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball2Bblack = doodad(n('poolball2Bblack'), sprites.pooltable_ball2b, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball3Bblack = doodad(n('poolball3Bblack'), sprites.pooltable_ball3b, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball4Bblack = doodad(n('poolball4Bblack'), sprites.pooltable_ball4b, poolballX, poolballY, 3, mixOrder(1), poolballHold);

export const poolball1Aamber = doodad(n('poolball1Aamber'), sprites.pooltable_ball1a, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball2Aamber = doodad(n('poolball2Aamber'), sprites.pooltable_ball2a, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball3Aamber = doodad(n('poolball3Aamber'), sprites.pooltable_ball3a, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball4Aamber = doodad(n('poolball4Aamber'), sprites.pooltable_ball4a, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball1Bamber = doodad(n('poolball1Bamber'), sprites.pooltable_ball1b, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball2Bamber = doodad(n('poolball2Bamber'), sprites.pooltable_ball2b, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball3Bamber = doodad(n('poolball3Bamber'), sprites.pooltable_ball3b, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball4Bamber = doodad(n('poolball4Bamber'), sprites.pooltable_ball4b, poolballX, poolballY, 4, mixOrder(1), poolballHold);

export const poolball1Abrightred = doodad(n('poolball1Abrightred'), sprites.pooltable_ball1a, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball2Abrightred = doodad(n('poolball2Abrightred'), sprites.pooltable_ball2a, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball3Abrightred = doodad(n('poolball3Abrightred'), sprites.pooltable_ball3a, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball4Abrightred = doodad(n('poolball4Abrightred'), sprites.pooltable_ball4a, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball1Bbrightred = doodad(n('poolball1Bbrightred'), sprites.pooltable_ball1b, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball2Bbrightred = doodad(n('poolball2Bbrightred'), sprites.pooltable_ball2b, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball3Bbrightred = doodad(n('poolball3Bbrightred'), sprites.pooltable_ball3b, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball4Bbrightred = doodad(n('poolball4Bbrightred'), sprites.pooltable_ball4b, poolballX, poolballY, 5, mixOrder(1), poolballHold);

export const poolball1Apurple = doodad(n('poolball1Apurple'), sprites.pooltable_ball1a, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball2Apurple = doodad(n('poolball2Apurple'), sprites.pooltable_ball2a, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball3Apurple = doodad(n('poolball3Apurple'), sprites.pooltable_ball3a, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball4Apurple = doodad(n('poolball4Apurple'), sprites.pooltable_ball4a, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball1Bpurple = doodad(n('poolball1Bpurple'), sprites.pooltable_ball1b, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball2Bpurple = doodad(n('poolball2Bpurple'), sprites.pooltable_ball2b, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball3Bpurple = doodad(n('poolball3Bpurple'), sprites.pooltable_ball3b, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball4Bpurple = doodad(n('poolball4Bpurple'), sprites.pooltable_ball4b, poolballX, poolballY, 6, mixOrder(1), poolballHold);

export const poolball1Ared = doodad(n('poolball1Ared'), sprites.pooltable_ball1a, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball2Ared = doodad(n('poolball2Ared'), sprites.pooltable_ball2a, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball3Ared = doodad(n('poolball3Ared'), sprites.pooltable_ball3a, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball4Ared = doodad(n('poolball4Ared'), sprites.pooltable_ball4a, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball1Bred = doodad(n('poolball1Bred'), sprites.pooltable_ball1b, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball2Bred = doodad(n('poolball2Bred'), sprites.pooltable_ball2b, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball3Bred = doodad(n('poolball3Bred'), sprites.pooltable_ball3b, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball4Bred = doodad(n('poolball4Bred'), sprites.pooltable_ball4b, poolballX, poolballY, 7, mixOrder(1), poolballHold);

export const poolball1Ablue = doodad(n('poolball1Ablue'), sprites.pooltable_ball1a, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball2Ablue = doodad(n('poolball2Ablue'), sprites.pooltable_ball2a, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball3Ablue = doodad(n('poolball3Ablue'), sprites.pooltable_ball3a, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball4Ablue = doodad(n('poolball4Ablue'), sprites.pooltable_ball4a, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball1Bblue = doodad(n('poolball1Bblue'), sprites.pooltable_ball1b, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball2Bblue = doodad(n('poolball2Bblue'), sprites.pooltable_ball2b, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball3Bblue = doodad(n('poolball3Bblue'), sprites.pooltable_ball3b, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball4Bblue = doodad(n('poolball4Bblue'), sprites.pooltable_ball4b, poolballX, poolballY, 8, mixOrder(1), poolballHold);

export const dartswall1 = doodad(n('dartswall1'), sprites.saloon_darts1, 32, 60, 0);
export const pooltable = doodad(n('pooltable'), sprites.pooltable_pool, 60, 13, 0, mixColliderRect(-65, 4, 126, 58), mixFlags(EntityFlags.StaticY));

//statues
export const statueluna = registerMix(n('statueluna'),
	mixDrawSeasonal({
		summer: { sprite: sprites.statueluna_statueluna, dx: 65, dy: 118, palette: 0 },
		winter: { sprite: sprites.statueluna_statuelunaWinter, dx: 65, dy: 119, palette: 0 },
	}),
	mixColliderRounded(-27, -19, 58, 32, 1, true), mixFlags(EntityFlags.StaticY));


export const statuelunapieces1 = registerMix(n('statuelunapieces1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.statueluna_pieces1, dx: 5, dy: 2, palette: 0 },
		winter: { sprite: sprites.statueluna_pieces1Winter, dx: 5, dy: 3, palette: 0 },
	}));


export const statuelunapieces2 = registerMix(n('statuelunapieces2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.statueluna_pieces2, dx: 2, dy: 3, palette: 0 },
		winter: { sprite: sprites.statueluna_pieces2Winter, dx: 2, dy: 3, palette: 0 },
	}));


export const statuelunapieces3 = registerMix(n('statuelunapieces3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.statueluna_pieces3, dx: 7, dy: 3, palette: 0 },
		winter: { sprite: sprites.statueluna_pieces3Winter, dx: 7, dy: 4, palette: 0 },
	}));


export const statuelunaFountain = registerMix(n('statuelunaFountain'),
	mixDrawSeasonal({
		summer: { sprite: sprites.statueluna_circle, dx: 64, dy: 18, palette: 0 },
		winter: { sprite: sprites.statueluna_circleWinter, dx: 64, dy: 24, palette: 0 },
	}));

export const lamppostPole = doodad(n('lamppostPole'), sprites.lamppost_post, 0, 124, 0,
	mixColliderRounded(-8, -1, 34, 14, 4));

export const lamppostLeft = doodad(n('lamppostLeft'), sprites.lamppost_left, 0, 111, 0);
export const lamppostRight = doodad(n('lamppostRight'), sprites.lamppost_right, 0, 111, 0);
export const lamppostLeftShadow = registerMix(n('lamppostLeftShadow'), mixDrawShadow(sprites.lamppost_leftshadow, 0, -4));
export const lamppostRightShadow = registerMix(n('lamppostRightShadow'), mixDrawShadow(sprites.lamppost_rightshadow, 0, -4));

export const parkFenceEntrance1 = registerMix(n('parkFenceEntrance1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.parkfence_entrance1, dx: 4, dy: 100, palette: 0 },
		winter: { sprite: sprites.parkfence_entrance1_winter, dx: 6, dy: 102, palette: 0 },
	}), mixColliders(collider(-4, -3, 8, 6, true), collider(90, -3, 8, 6, true)));
export const parkFencePole1 = woodenFencePole(n('parkFencePole1'),
	sprites.parkfence_pole1, sprites.parkfence_pole1_winter);
export const parkFencePole2 = woodenFencePole(n('parkFencePole2'),
	sprites.parkfence_pole2, sprites.parkfence_pole2_winter);
export const parkFencePole3 = woodenFencePole(n('parkFencePole3'),
	sprites.parkfence_pole3, sprites.parkfence_pole3_winter);

export const parkFenceBeamH1 = woodenFenceBeamH(n('parkFenceBeamH1'),
	sprites.parkfence_beamh1, sprites.parkfence_beamh1_winter);

export const parkFenceBeamH2 = woodenFenceBeamH(n('parkFenceBeamH2'),
	sprites.parkfence_beamh2, sprites.parkfence_beamh2_winter);

export const parkFenceBeamH3 = woodenFenceBeamH(n('parkFenceBeamH3'),
	sprites.parkfence_beamh3, sprites.parkfence_beamh3_winter);

export const parkFenceBeamV1 = woodenFenceBeamV(n('parkFenceBeamV1'),
	sprites.parkfence_beamv1, sprites.parkfence_beamv1_winter);

export const parkfenceBeamHBroken1 = registerMix(n('parkfenceBeamHBroken1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.parkfence_beambroken1, dx: 0, dy: 21, palette: 0 },
		winter: { sprite: sprites.parkfence_beambroken1_winter, dx: 0, dy: 24, palette: 0 },
	}));
export const parkfenceBeamHBroken2 = registerMix(n('parkfenceBeamHBroken2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.parkfence_beambroken2, dx: 0, dy: 21, palette: 0 },
		winter: { sprite: sprites.parkfence_beambroken2_winter, dx: 0, dy: 24, palette: 0 },
	}));

//boats rental
export const buildingDock = doodad(n('buildingDock'), sprites.building_dock_dock, 73, 64, 0, mixColliderRect(-85, -69, 188, 74));
export const buildingDockPlank1 = doodad(n('buildingDockPlank1'), sprites.building_dock_plank1, 0, 130, 0);
export const buildingDockPlank2 = doodad(n('buildingDockPlank2'), sprites.building_dock_plank2, 0, 130, 0);
export const buildingDockPlank3 = doodad(n('buildingDockPlank3'), sprites.building_dock_plank3, 0, 130, 0);
export const buildingDockPlank4 = doodad(n('buildingDockPlank4'), sprites.building_dock_plank4, 0, 130, 0);
export const buildingDockNaves = doodad(n('buildingDockNaves'), sprites.building_dock_naves, -8, 72, 0, mixOrder(1),
	mixColliderRect(2, -28, 70, 26), modifyCollidersToNoneFlyable());
export const buildingDockSign = doodad(n('buildingDockSign'), sprites.building_dock_sign, 18, 55, 0, mixOrder(1));

//tents


export const tenttop = doodad(n('tenttop'), sprites.tent_top, 78, 95, 0, mixColliderRect(-65, -4, 150, 10));
export const tentbottom = doodad(n('tentbottom'), sprites.tent_bottom, 8, 45, 0, mixColliderRect(-19, -2, 150, 10), modifyCollidersToNoneFlyable());

const tent1cover = mixCover(-51, -54, 104, 51);
const tent1cover2 = mixCover(-51, -55, 104, 51);
const tent1collider = mixColliders(
	collider(-68, -61, 25, 65, true),
	collider(44, -61, 25, 65, true),
	collider(-3, -3, 7, 7, true),
	collider(-46, -61, 90, 7, true));
const tent1stuff = [tent1cover, tent1collider, mixFlags(EntityFlags.SeeThrough)];

export const tent1top1 = doodad(n('tent1top1'), sprites.tentsquare_tenttop, 59, 139, 0,
	...tent1stuff);

export const tent1top2 = doodad(n('tent1top2'), sprites.tentsquare_tenttop, 59, 139, 1,
	...tent1stuff);

export const tent1top3 = doodad(n('tent1top3'), sprites.tentsquare_tenttop, 59, 139, 23,
	...tent1stuff);

export const tent1topcut1 = doodad(n('tent1topcut1'), sprites.tentsquare_topcut1, 59, 74, 0,
	tent1cover2,
	mixColliderRect(-54, -3, 42, 7), mixFlags(EntityFlags.SeeThrough));

export const tent1topcut2 = doodad(n('tent1topcut2'), sprites.tentsquare_topcut1, 59, 74, 1,
	tent1cover2,
	mixColliderRect(-54, -3, 42, 7), mixFlags(EntityFlags.SeeThrough));

export const tent1topcut3 = doodad(n('tent1topcut3'), sprites.tentsquare_topcut1, 59, 74, 2,
	tent1cover2,
	mixColliderRect(-54, -3, 42, 7), mixFlags(EntityFlags.SeeThrough));

export const tent1topcut1a = doodad(n('tent1topcut1a'), sprites.tentsquare_topcut2, 57, 74, 0,
	tent1cover2, mixFlags(EntityFlags.SeeThrough));

export const tent1topcut2a = doodad(n('tent1topcut2a'), sprites.tentsquare_topcut2, 57, 74, 1,
	tent1cover2, mixFlags(EntityFlags.SeeThrough));

export const tent1topcut3a = doodad(n('tent1topcut3a'), sprites.tentsquare_topcut2, 57, 74, 2,
	tent1cover2, mixFlags(EntityFlags.SeeThrough));

export const tent1back1 = doodad(n('tent1back1'), sprites.tentsquare_tentback, 58, 85, 0, mixFlags(EntityFlags.SeeThrough));
export const tent1back2 = doodad(n('tent1back2'), sprites.tentsquare_tentback, 58, 85, 1, mixFlags(EntityFlags.SeeThrough));
export const tent1back3 = doodad(n('tent1back3'), sprites.tentsquare_tentback, 58, 85, 2, mixFlags(EntityFlags.SeeThrough));



const tent2sideColliders = mixColliders(
	collider(-70, -90, 36, 94, true),
	collider(36, -90, 36, 94, true));
const tent2doorCollider = mixColliders(
	collider(-36, -6, 23, 10, true),
	collider(15, -6, 23, 10, true));
const tent2wallCollider = mixColliders(collider(-36, -6, 74, 10, true));
const tent2cover = mixCover(-56, -80, 114, 78);
const tent2stuff = [tent2sideColliders, tent2cover, mixFlags(EntityFlags.SeeThrough)];

export const tent2topBrown = doodad(n('tent2topBrown'), sprites.tenttriangle_tent, 64, 152, 0,
	...tent2stuff);
export const tent2topGreen = doodad(n('tent2topGreen'), sprites.tenttriangle_tent, 64, 152, 1,
	...tent2stuff);
export const tent2topBlue = doodad(n('tent2topBlue'), sprites.tenttriangle_tent, 64, 152, 2,
	...tent2stuff);

export const tent2wallBrown = doodad(n('tent2wallBrown'), sprites.tenttriangle_wall_back, 62, 68, 0, mixFlags(EntityFlags.SeeThrough), tent2wallCollider);
export const tent2wallGreen = doodad(n('tent2wallGreen'), sprites.tenttriangle_wall_back, 62, 68, 1, mixFlags(EntityFlags.SeeThrough), tent2wallCollider);
export const tent2wallBlue = doodad(n('tent2wallBlue'), sprites.tenttriangle_wall_back, 62, 68, 2, mixFlags(EntityFlags.SeeThrough), tent2wallCollider);

export const tent2doorBrown = doodad(n('tent2doorBrown'), sprites.tenttriangle_wall_door, 62, 68, 0, mixFlags(EntityFlags.SeeThrough), tent2doorCollider);
export const tent2doorGreen = doodad(n('tent2doorGreen'), sprites.tenttriangle_wall_door, 62, 68, 1, mixFlags(EntityFlags.SeeThrough), tent2doorCollider);
export const tent2doorBlue = doodad(n('tent2doorBlue'), sprites.tenttriangle_wall_door, 62, 68, 2, mixFlags(EntityFlags.SeeThrough), tent2doorCollider);

export const tent2hangingBrownFront = doodad(n('tent2hangingBrownFront'), sprites.tenttriangle_hanging, 16, 48, 0, mixFlags(EntityFlags.SeeThrough), mixOrder(1));
export const tent2hangingGreenFront = doodad(n('tent2hangingGreenFront'), sprites.tenttriangle_hanging, 16, 48, 1, mixFlags(EntityFlags.SeeThrough), mixOrder(1));
export const tent2hangingBlueFront = doodad(n('tent2hangingBlueFront'), sprites.tenttriangle_hanging, 16, 48, 2, mixFlags(EntityFlags.SeeThrough), mixOrder(1));

export const tent2hangingBrownBehind = doodad(n('tent2hangingBrownBehind'), sprites.tenttriangle_hanging, 16, 48, 0, mixFlags(EntityFlags.SeeThrough), mixOrder(-1));
export const tent2hangingGreenBehind = doodad(n('tent2hangingGreenBehind'), sprites.tenttriangle_hanging, 16, 48, 1, mixFlags(EntityFlags.SeeThrough), mixOrder(-1));
export const tent2hangingBlueBehind = doodad(n('tent2hangingBlueBehind'), sprites.tenttriangle_hanging, 16, 48, 2, mixFlags(EntityFlags.SeeThrough), mixOrder(-1));

export const tent2wood = doodad(n('tent2wood'), sprites.tenttriangle_wood, 3, 15, 0, mixColliderRect(-11, -7, 22, 14, true, false));

export const tent2doorShadow = registerMix(n('tent2doorShadow'), mixDraw(sprites.tenttriangle_wall_door_shadow, 0, 41), mixOrder(1));

export const tent2bottom = doodad(n('tent2bottom'), sprites.tenttriangle_tentbottom, 58, -1, 0, mixColliderRect(-58, 0, 127, 88), modifyCollidersToNoneFlyable());



export const tent3top = doodad(n('tent3top'), sprites.tentlong_tent, 98, 106, 0,
	mixCover(-84, -86, 153, 83),
	mixColliders(
		collider(-67, -62, 127, 10, true),
		collider(-104, -62, 30, 67, true),
		collider(57, -62, 30, 67, true),
		collider(-72, -4, 48, 14, true),
		collider(7, -4, 48, 14, true)
	), mixFlags(EntityFlags.SeeThrough));

export const tent3back = doodad(n('tent3back'), sprites.tentlong_tentback, 97, 46, 0,
	mixColliderRect(-82, 0, 162, 58), modifyCollidersToNoneFlyable(), mixFlags(EntityFlags.SeeThrough));

export const tent3pikes1 = doodad(n('tent3pikes1'), sprites.tentlong_tentpikes1, 0, 44, 0, mixColliderRect(-3, -4, 10, 10));
export const tent3pikes2 = doodad(n('tent3pikes2'), sprites.tentlong_tentpikes2, 0, 64, 0, mixColliderRect(-3, -4, 10, 10));
export const tent3pikes3 = doodad(n('tent3pikes3'), sprites.tentlong_tentpikes3, 0, 48, 0, mixColliderRect(14, -4, 10, 10));
export const tent3pikes4 = doodad(n('tent3pikes4'), sprites.tentlong_tentpikes4, 0, 58, 0, mixColliderRect(18, -4, 10, 10));
export const tent3pikes5 = doodad(n('tent3pikes5'), sprites.tentlong_tentpikes5, 0, 79, 0, mixColliderRect(-3, -6, 10, 12));
export const tent3pikes6 = doodad(n('tent3pikes6'), sprites.tentlong_tentpikes6, 0, 77, 0, mixColliderRect(6, -4, 10, 10));

export const mrebox = doodad(n('mrebox'), sprites.misc1_mrebox, 12, 36, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-18, -18, 43, 17));
export const mreboxTall = registerMix(n('mreboxTall'), mixDrawShadowless(sprites.misc1_mrebox, 12, 53, 0), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const mreboxTall2 = registerMix(n('mreboxTall2'), mixDrawShadowless(sprites.misc1_mrebox, 12, 70, 0), mixFlags(EntityFlags.StaticY));
export const cardboardbox = doodad(n('cardboardbox'), sprites.misc1_box, 15, 38, 0, mixColliderRect(-15, -18, 31, 21));

export const ammobox1green = doodad(n('ammobox1green'), sprites.woodenbox_ammobox1, 20, 26, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-26, -14, 53, 15));
export const ammobox1brown = doodad(n('ammobox1brown'), sprites.woodenbox_ammobox1, 20, 26, 1, mixFlags(EntityFlags.StaticY), mixColliderRect(-26, -14, 53, 15));
export const ammobox1greenTall = registerMix(n('ammobox1greenTall'), mixDrawShadowless(sprites.woodenbox_ammobox1, 20, 39, 0), mixOrder(1));
export const ammobox1brownTall = registerMix(n('ammobox1brownTall'), mixDrawShadowless(sprites.woodenbox_ammobox1, 20, 39, 1), mixOrder(1));
export const ammobox1greenTall2 = registerMix(n('ammobox1greenTall2'), mixDrawShadowless(sprites.woodenbox_ammobox1, 20, 52, 0), mixOrder(2));
export const ammobox1brownTall2 = registerMix(n('ammobox1brownTall2'), mixDrawShadowless(sprites.woodenbox_ammobox1, 20, 52, 1), mixOrder(2));

export const ammobox1556white = doodad(n('ammobox1556white'), sprites.woodenbox_556, 12, 10, 0, mixOrder(1));
export const ammobox1556yellow = doodad(n('ammobox1556yellow'), sprites.woodenbox_556, 12, 10, 1, mixOrder(1));
export const ammobox1556whiteTall = doodad(n('ammobox1556whiteTall'), sprites.woodenbox_556, 12, 22, 0, mixOrder(2));
export const ammobox1556yellowTall = doodad(n('ammobox1556yellowTall'), sprites.woodenbox_556, 12, 22, 1, mixOrder(2));
export const ammobox1556whiteTall2 = doodad(n('ammobox1556whiteTall2'), sprites.woodenbox_556, 12, 35, 0, mixOrder(3));
export const ammobox1556yellowTall2 = doodad(n('ammobox1556yellowTall2'), sprites.woodenbox_556, 12, 35, 1, mixOrder(3));

const kitcol1 = mixColliderRect(-18, -7, 36, 27, true);
const kitcol2 = mixColliderRect(-19, -7, 38, 27, true);

export const oven = doodad(n('oven'), sprites.furnitureKitchen_oven, 16, 25, 0, kitcol1, mixFlags(EntityFlags.StaticY));
export const ovenRotated1 = doodad(n('ovenRotated1'), sprites.furnitureKitchen_ovenSideLeft, 17, 25, 0, kitcol2, mixFlags(EntityFlags.StaticY));
export const ovenRotated2 = doodad(n('ovenRotated2'), sprites.furnitureKitchen_ovenSideRight, 17, 25, 0, kitcol2, mixFlags(EntityFlags.StaticY));
export const ovenBack = doodad(n('ovenBack'), sprites.furnitureKitchen_ovenBack, 16, 25, 0, kitcol1, mixFlags(EntityFlags.StaticY));

export const kitchensink1 = doodad(n('kitchensink1'), sprites.furnitureKitchen_sink, 16, 25, 0, kitcol1);
export const kitchenSinkLeft = doodad(n('kitchenSinkLeft'), sprites.furnitureKitchen_sinkSideLeft, 17, 25, 0, kitcol2, mixFlags(EntityFlags.StaticY));
export const kitchenSinkRight = doodad(n('kitchenSinkRight'), sprites.furnitureKitchen_sinkSideRight, 17, 25, 0, kitcol2, mixFlags(EntityFlags.StaticY));
export const kitchenSinkBack = doodad(n('kitchenSinkBack'), sprites.furnitureKitchen_sinkBack, 16, 25, 0, kitcol1);

export const kitchencabinet1 = doodad(n('kitchencabinet1'), sprites.furnitureKitchen_cabinet1, 16, 25, 0, kitcol1);
export const kitchencabinet2 = doodad(n('kitchencabinet2'), sprites.furnitureKitchen_cabinet2, 16, 25, 0, kitcol1);
export const kitchencabinet3 = doodad(n('kitchencabinet3'), sprites.furnitureKitchen_cabinet3, 16, 25, 0, kitcol1);
export const kitchenCabinetLeft = doodad(n('kitchenCabinetLeft'), sprites.furnitureKitchen_cabinetSideLeft, 17, 25, 0, kitcol2, mixFlags(EntityFlags.StaticY));
export const kitchenCabinetRight = doodad(n('kitchenCabinetRight'), sprites.furnitureKitchen_cabinetSideRight, 17, 25, 0, kitcol2, mixFlags(EntityFlags.StaticY));
export const kitchenCabinetBack = doodad(n('kitchenCabinetBack'), sprites.furnitureKitchen_cabinetBack, 16, 25, 0, kitcol1);

export const kitchenCornerLeft = doodad(n('kitchenCornerLeft'), sprites.furnitureKitchen_cabinetCornerLeft, 17, 25, 0, kitcol2, mixFlags(EntityFlags.StaticY));
export const kitchenCornerRight = doodad(n('kitchenCornerRight'), sprites.furnitureKitchen_cabinetCornerRight, 17, 25, 0, kitcol2, mixFlags(EntityFlags.StaticY));
export const kitchenCornerBackLeft = doodad(n('kitchenCornerBackLeft'), sprites.furnitureKitchen_cabinetCornerBackLeft, 17, 25, 0, kitcol2, mixFlags(EntityFlags.StaticY));
export const kitchenCornerBackRight = doodad(n('kitchenCornerBackRight'), sprites.furnitureKitchen_cabinetCornerBackRight, 17, 25, 0, kitcol2, mixFlags(EntityFlags.StaticY));

export const ovenside = doodad(n('ovenside'), sprites.furnitureKitchen_ovenpartside, 6, 23, 0,
	mixColliderRect(-30, -7, 18, 21, true),
	mixFlags(EntityFlags.StaticY));


export const saloonsofa1 = doodad(n('saloonsofa1'), sprites.sofa$sofaseat_sofaseat1, 18, 28, 0, mixColliderRect(-25, -5, 85, 10, true), mixFlags(EntityFlags.StaticY));
export const saloonsofa2 = doodad(n('saloonsofa2'), sprites.sofa$sofaseat_sofaseat2, 18, 39, 0, mixColliderRect(-25, -15, 85, 15, true), mixFlags(EntityFlags.StaticY));
export const saloonsofa3 = doodad(n('saloonsofa3'), sprites.sofa$sofaseat_sofaseat3, 18, 45, 0, mixColliderRect(-25, -15, 85, 28, true), mixFlags(EntityFlags.StaticY));

export const roadblock1 = doodad(n('roadblock1'), sprites.misc2_roadblock1, 24, 18, 0,
	mixColliderRect(-29, -8, 60, 14));

export const hedgehog = registerMix(n('hedgehog'), mixDraw(sprites.misc2_hedgehog, 18, 31, 0), mixColliderRounded(-18, -12, 40, 18, 4, true));

export const poolcueheld = collectable(n('poolcueheld'), sprites.saloon_poolcueheld, 0, mixPickable(15, 43),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-27, -4, 54, 7, 2));

export const poolcue = doodad(n('poolcue'), sprites.saloon_poolcue, 16, 51, 0,
	mixFlags(EntityFlags.Interactive),
	mixInteract(-15, -50, 15, 49, 2));

const benchtableCollider1 = mixColliderRect(-56, -34, 112, 42);
const benchtableCollider2 = mixColliderRect(-51, -34, 101, 36);

export const benchtableTable = doodad(n('benchtableTable'), sprites.benchtable_table, 48, 47, 0, benchtableCollider1, mixFlags(EntityFlags.StaticY));
export const benchtableBench = doodad(n('benchtableBench'), sprites.benchtable_bench, 54, 3, 0, mixFlags(EntityFlags.StaticY));
export const benchtableBench2 = doodad(n('benchtableBench2'), sprites.benchtable_bench2, 54, 3, 0, mixFlags(EntityFlags.StaticY));
export const benchtableBenchRuined = doodad(n('benchtableBenchRuined'), sprites.benchtable_benchruined, 54, 3, 0, mixFlags(EntityFlags.StaticY));
export const benchtableBenchRuined2 = doodad(n('benchtableBenchRuined2'), sprites.benchtable_benchruined2, 54, 3, 0, mixFlags(EntityFlags.StaticY));
export const benchtableBenchRuined3 = doodad(n('benchtableBenchRuined3'), sprites.benchtable_benchruined3, 54, 3, 0, mixFlags(EntityFlags.StaticY));

export const benchtableTableRuined = doodad(n('benchtableTableRuined'), sprites.benchtable_tableruined, 48, 47, 0, benchtableCollider1, mixFlags(EntityFlags.StaticY));
export const benchtableTableRuinedSmaller = doodad(n('benchtableTableRuinedSmaller'), sprites.benchtable_tableruinedsmaller, 43, 47, 0, benchtableCollider2, mixFlags(EntityFlags.StaticY));
export const benchtableTableSmaller = doodad(n('benchtableTableSmaller'), sprites.benchtable_tablesmaller, 43, 47, 0, benchtableCollider2, mixFlags(EntityFlags.StaticY));

export const benchtableTableB = doodad(n('benchtableTableB'), sprites.benchtable_table, 48, 47, 1, benchtableCollider1, mixFlags(EntityFlags.StaticY));
export const benchtableBenchB = doodad(n('benchtableBenchB'), sprites.benchtable_bench, 54, 3, 1, mixFlags(EntityFlags.StaticY));
export const benchtableBenchB2 = doodad(n('benchtableBenchB2'), sprites.benchtable_bench2, 54, 3, 1, mixFlags(EntityFlags.StaticY));
export const benchtableBenchRuinedB = doodad(n('benchtableBenchRuinedB'), sprites.benchtable_benchruined, 54, 3, 1, mixFlags(EntityFlags.StaticY));
export const benchtableBenchRuined2B = doodad(n('benchtableBenchRuined2B'), sprites.benchtable_benchruined2, 54, 3, 1, mixFlags(EntityFlags.StaticY));
export const benchtableBenchRuined3B = doodad(n('benchtableBenchRuined3B'), sprites.benchtable_benchruined3, 54, 3, 1, mixFlags(EntityFlags.StaticY));

export const benchtableTableRuinedB = doodad(n('benchtableTableRuinedB'), sprites.benchtable_tableruined, 48, 47, 1, benchtableCollider1, mixFlags(EntityFlags.StaticY));
export const benchtableTableRuinedSmallerB = doodad(n('benchtableTableRuinedSmallerB'), sprites.benchtable_tableruinedsmaller, 43, 47, 1, benchtableCollider2, mixFlags(EntityFlags.StaticY));
export const benchtableTableSmallerB = doodad(n('benchtableTableSmallerB'), sprites.benchtable_tablesmaller, 43, 47, 1, benchtableCollider2, mixFlags(EntityFlags.StaticY));

export const benchtableTaburet = doodad(n('benchtableTaburet'), sprites.benchtable_taburet, 14, 5, 0, mixFlags(EntityFlags.StaticY));
export const benchtableTaburetSide = doodad(n('benchtableTaburetSide'), sprites.benchtable_taburetSide, 12, 5, 0, mixFlags(EntityFlags.StaticY));
export const benchtableTaburetB = doodad(n('benchtableTaburetB'), sprites.benchtable_taburet, 14, 5, 1, mixFlags(EntityFlags.StaticY));
export const benchtableTaburetBSide = doodad(n('benchtableTaburetBSide'), sprites.benchtable_taburetSide, 12, 5, 1, mixFlags(EntityFlags.StaticY));

export const tower = doodad(n('tower'), sprites.watchtower_tower, 44, 82, 0);
export const tower2roof = doodad(n('tower2roof'), sprites.watchtower_tower2roof, 44, 109, 0, mixCover(-48, -72, 90, 56), mixColliderRect(-40, -55, 83, 55), modifyCollidersToNoneFlyable(), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const tower2roofMetal = doodad(n('towtower2roofMetaler2roof'), sprites.watchtower_tower2roofMetal, 44, 112, 0, mixCover(-48, -72, 90, 56), mixColliderRect(-40, -55, 83, 55), modifyCollidersToNoneFlyable(), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const tower2roofShadowless = registerMix(n('tower2roofShadowless'), mixDrawShadowless(sprites.watchtower_tower2roof, 44, 120, 0));
export const tower3floor = doodad(n('tower3floor'), sprites.watchtower_tower3floor, 39, 42, 0);
export const tower4overlay = doodad(n('tower4overlay'), sprites.watchtower_tower4overlay, 45, 59, 0);
export const towerladder = doodad(n('towerladder'), sprites.watchtower_ladder, 0, 119, 0);
export const towerladder2 = doodad(n('towerladder2'), sprites.watchtower_ladder2, 5, 107, 0);

export const towerbarber = doodad(n('towerbarber'), sprites.watchtower_barber, 0, 119, 0);

export const ladderInteractible = registerMix(n('ladderInteractible'),
	mixFlags(EntityFlags.Interactive),
	mixInteract(0, 0, 27, 20, 1),
	mixTrigger(0, 0, 27, 20, false));

export const metalsheet1 = doodad(n('metalsheet1'), sprites.metalsheet_normal, 0, 60, 0);
export const metalsheet2 = doodad(n('metalsheet2'), sprites.metalsheet_wave, 0, 60, 0);
export const metalsheetA = doodad(n('metalsheetA'), sprites.metalsheet_start, 0, 59, 0);
export const metalsheetB = doodad(n('metalsheetB'), sprites.metalsheet_end, 0, 60, 0);

export const metalsheet1x = doodad(n('metalsheet1x'), sprites.metalsheet_normal, 0, 80, 0);
export const metalsheet2x = doodad(n('metalsheet2x'), sprites.metalsheet_wave, 0, 80, 0);
export const metalsheetAx = doodad(n('metalsheetAx'), sprites.metalsheet_start, 0, 79, 0);
export const metalsheetBx = doodad(n('metalsheetBx'), sprites.metalsheet_end, 0, 80, 0);

export const woodenpalette1 = doodad(n('woodenpalette1'), sprites.wood_palette1, 0, 37, 0,
	mixColliderRect(-5, -7, 50, 9));

export const woodenpalette2 = doodad(n('woodenpalette2'), sprites.wood_palette2, 0, 3, 0,
	mixColliderRect(-5, 2, 50, 34));

export const woodenpalette3 = doodad(n('woodenpalette3'), sprites.wood_palette3, 0, 3, 0,
	mixColliderRect(-5, 2, 53, 35));


export const bridgeperila = doodad(n('bridgeperila'), sprites.wood_bridgeperila, 0, 25, 0, mixFlags(EntityFlags.StaticY));
export const bridgebottom = doodad(n('bridgebottom'), sprites.wood_bridgebottom, 0, -1, 0, mixFlags(EntityFlags.StaticY));
export const bridgebottomleft = doodad(n('bridgebottomleft'), sprites.wood_bridgebottomleft, 0, 2, 0, mixFlags(EntityFlags.StaticY));
export const bridgebottomright = doodad(n('bridgebottomright'), sprites.wood_bridgebottomright, 0, 2, 0, mixFlags(EntityFlags.StaticY));
export const bridgeplanks = doodad(n('bridgeplanks'), sprites.wood_bridgeplanks, 0, -4, 0, mixFlags(EntityFlags.StaticY));
export const bridgeplanksbottom = doodad(n('bridgeplanksbottom'), sprites.wood_bridgeplanksbottom, 0, -4, 0, mixFlags(EntityFlags.StaticY));

export const bridge1hole1 = doodad(n('bridge1hole1'), sprites.wood_bridgeplankhole1, 0, -4, 0, mixFlags(EntityFlags.StaticY));
export const bridge1hole2 = doodad(n('bridge1hole2'), sprites.wood_bridgeplankhole2, 0, -4, 0, mixFlags(EntityFlags.StaticY));
export const bridge1hole3 = doodad(n('bridge1hole3'), sprites.wood_bridgeplankhole3, 0, -4, 0, mixFlags(EntityFlags.StaticY));
export const bridge1hole4 = doodad(n('bridge1hole4'), sprites.wood_bridgeplankhole4, 0, -4, 0, mixFlags(EntityFlags.StaticY));

export const enum ParticleRadiationAnimation {
	particlesRadiationFrames2 = 0,
	particlesRadiationFrames2back = 1,
}

const particlesRadiationFrames1 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0];
const particlesRadiationFrames1back = [0, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
const particlesRadiationFrames2 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const particlesRadiationFrames2back = [0, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

export const particlesRadiation = registerMix(n('particlesRadiation'),
	mixAnimation(sprites.particles_radiation2, 6, 0, 25, {
		repeat: false,
		animations: [particlesRadiationFrames2, particlesRadiationFrames2back],
		lightSprite: sprites.radiation2_light,
	}));

export const particlesRadiation1 = registerMix(n('particlesRadiation1'),
	mixAnimation(sprites.particles_radiation1, 6, 0, 25, {
		animations: [particlesRadiationFrames1, particlesRadiationFrames1back],
	}));

export const particlesRadiation2 = registerMix(n('particlesRadiation2'),
	mixAnimation(sprites.particles_radiation2, 6, 0, 25, {
		animations: [particlesRadiationFrames2, particlesRadiationFrames2back],
		lightSprite: sprites.radiation2_light,
	}));

export const ducttape = collectable(n('ducttape'), sprites.mischeld1_ducttape, 0, mixPickable(30, 48));
export const ducttapeTall1 = doodad(n('ducttapeTall1'), sprites.mischeld1_ducttape, 0, 34, 0, mixInteract(-1, -35, 11, 11, 2), mixOrder(1));

export const knifeTall = doodad(n('knifeTall'), sprites.wepmel$sharp_knife, 6, 34, 0,
	mixFlags(EntityFlags.Interactive),
	mixInteract(-7, -35, 22, 8, 2));

export const trashbin2a = doodad(n('trashbin2a'), sprites.misc1_trashbin2, 9, 38, 0,
	mixColliderRounded(-16, -12, 31, 15, 4), mixInteract(-9, -30, 17, 20, 1));

export const trashbin2b = doodad(n('trashsbin2b'), sprites.misc1_trashbin2, 9, 38, 1,
	mixColliderRounded(-16, -12, 31, 15, 4), mixInteract(-9, -30, 17, 20, 1));

//graffiti
export const graffitiA1 = doodad(n('graffitiA1'), sprites.graffiti_warneverchanges, 0, 34, 0, mixOrder(5));
export const graffitiA2 = doodad(n('graffitiA2'), sprites.graffiti_counting, 0, 34, 0, mixOrder(5));
export const graffitiA3 = doodad(n('graffitiA3'), sprites.graffiti_skull, 0, -12, 0, mixOrder(5));
export const graffitiA4 = doodad(n('graffitiA4'), sprites.graffiti_bringiton, 0, 58, 0, mixOrder(5));
export const graffitiA5 = doodad(n('graffitiA5'), sprites.graffiti_peacesign, 14, 36, 0, mixOrder(5));
export const graffitiA6 = doodad(n('graffitiA6'), sprites.graffiti_slavery, 0, 40, 0, mixOrder(5));
export const graffitiA7 = doodad(n('graffitiA7'), sprites.graffiti_hero, 0, 23, 0, mixOrder(5));
export const graffitiA8 = doodad(n('graffitiA8'), sprites.graffiti_33, 14, 44, 0, mixOrder(5));
export const graffitiCafe = doodad(n('graffitiCafe'), sprites.graffiti_cafe, -51, 101, 0, mixOrder(5));
export const graffitiShop = doodad(n('graffitiShop'), sprites.graffiti_shop, -8, 11, 0, mixOrder(5));
export const graffitiCybermancy = doodad(n('graffitiCybermancy'), sprites.graffiti_cybermancy, -8, 56, 0, mixOrder(5));
export const graffitiToys = doodad(n('graffitiToys'), sprites.graffiti_toys, 5, 19, 0, mixOrder(5));
export const graffitiPayne = doodad(n('graffitiPayne'), sprites.graffiti_payne, 5, 47, 0, mixOrder(5));
export const graffitiGrippa = doodad(n('graffitiGrippa'), sprites.graffiti_deathgrip, 5, 34, 0, mixOrder(5));

//signs
export const signStop = doodad(n('signStop'), sprites.signs_stopsign, 0, 55, 0, mixOrder(1));
export const signArea = doodad(n('signArea'), sprites.signs_area, 0, 69, 0, mixOrder(1));

export const ammobox2 = doodad(n('ammobox2'), sprites.misc2_ammobox1, 7, 16, 0,
	mixColliderRect(-13, -6, 27, 7, true));

export const ammobox3 = doodad(n('ammobox3'), sprites.misc2_ammobox2, 10, 20, 0,
	mixColliderRect(-15, -7, 31, 9, true));

export const trashcontainer1 = doodad(n('trashcontainer1'), sprites.misc7_trashcontainer, 35, 44, 0,
	mixColliderRect(-41, -20, 88, 21));

export const safe1 = doodad(n('safe1'), sprites.misc2_safe1, 13, 67, 0, mixColliderRect(-21, -10, 43, 13));
export const safe2 = doodad(n('safe2'), sprites.misc2_safe2, 13, 35, 0, mixColliderRect(-21, -10, 43, 14));
export const safe3 = doodad(n('safe3'), sprites.misc2_safe3, 13, 37, 0, mixOrder(1));

export const safeburied1 = registerMix(n('safeburied1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.misc2_safeburied1, dx: 16, dy: 33, palette: 0 },
		winter: { sprite: sprites.misc2_safeburied1, dx: 16, dy: 33, palette: 1 },
	}), mixColliderRect(-21, -9, 42, 13));

export const stellar1metal = doodad(n('stellar1metal'), sprites.locker_stellar, 22, 64, 0, mixColliderRect(-30, -11, 62, 14));
export const metalshelf1 = doodad(n('metalshelf1'), sprites.locker_shelf, 0, 100, 0);
export const broomstanding = doodad(n('broomstanding'), sprites.misc3_broomstanding, 6, 39, 0, mixColliderRounded(-10, -9, 22, 12, 4));
export const bucketwater = doodad(n('bucketwater'), sprites.misc3_bucketwater, 6, 19, 0, mixColliderRounded(-10, -9, 25, 12, 4));

export const target1 = doodad(n('target1'), sprites.misc4_target1, 9, 47, 0, mixColliderRect(-19, -7, 40, 10));
export const target2 = doodad(n('target2'), sprites.misc4_target2, 9, 47, 0, mixColliderRect(-19, -7, 40, 10));
export const target3 = doodad(n('target3'), sprites.misc4_target3, 9, 47, 0, mixColliderRect(-19, -7, 40, 10));

export interface ColorVariants {
	variants: RandomVariants[];
}
export interface RandomVariants {
	randoms: Entity['type'][];
}

export interface Placable {
	name: string;
	types: number[];
}

export const placeableHouseEntities: Placable[] = [
	{ name: 'Cushion (🪛)', types: [cushion1.type] },
	// { name: 'Cushion (red)', types: [cushion1.type] },
	// { name: 'Cushion (blue)', types: [cushion2.type] },
	// { name: 'Cushion (green)', types: [cushion3.type] },
	{ name: 'Barrel (🪛)', types: [barrel.type] },
	//{ name: 'Barrel (radioactive)', types: [barrel.type] },
	//{ name: 'Barrel (red)', types: [barrel1red.type] },
	//{ name: 'Barrel (blue)', types: [barrel1blue.type] },
	//{ name: 'Barrel (yellow)', types: [barrel1yellow.type] },
	//{ name: 'Barrel (khaki)', types: [barrel1khaki.type] },
	{ name: 'Box (🪛)', types: [box.type] },
	//	{ name: 'Interactible box (🪛)', types: [boxLanterns.type] },
	{ name: 'Bed (1) (🪛)', types: [bedLeft.type] },
	{ name: 'Bed (2) (🪛)', types: [bed2Left.type] },
	{ name: 'Bed (2, double) (🪛)', types: [bedDoubleLeft.type] },
	{ name: 'Kitchen oven (🪛)', types: [oven.type] },
	{ name: 'Kitchen oven power table', types: [ovenside.type] },
	{ name: 'Kitchen cabinets (🪛)', types: [kitchensink1.type] },
	//	{ name: 'Kitchen cabinet (1)', types: [kitchencabinet1.type] },
	//	{ name: 'Kitchen cabinet (2)', types: [kitchencabinet2.type] },
	//	{ name: 'Kitchen cabinet (3)', types: [kitchencabinet3.type] },
	{ name: 'Pan (🪛)', types: [pan1.type] },
	{ name: 'Terminal (wall)', types: [terminal.type] },
	{ name: 'Microwave', types: [microwave.type] },
	{ name: 'Cookie table', types: [cookieTable2.type] },
	{ name: 'Table (small) (🪛)', types: [table1.type] },
	{ name: 'Table (big) (🪛)', types: [table2.type] },
	{ name: 'Metallic locker (🪛)', types: [locker1metal.type] },
	{ name: 'Metallic cabinets', types: [cabinetoffice1tall.type] },
	{ name: 'Metallic bench (🪛)', types: [benchMetal.type] },
	{ name: 'Wooden cabinet (🪛)', types: [cabinet1.type] },
	{ name: 'Bar stool (🪛)', types: [stool1.type] },
	{ name: 'Big TV', types: [tvBig.type] },
	{ name: 'Small TV (🪛)', types: [tvSmall.type] },
	{ name: 'Monitor (🪛)', types: [monitorForward.type] },
	{ name: 'Keyboard and mouse (🪛)', types: [keyboardMouse.type] },
	{ name: 'Router', types: [router.type] },
	{ name: 'Terminal (🪛)', types: [terminal1left.type] },
	{ name: 'Power generator', types: [powergenerator1.type] },
	{ name: 'Weapons holder (🪛)', types: [wallsweapons1.type] },
	{ name: 'Long table', types: [table3.type] },
	{ name: 'Lantern', types: [lanternOn.type] },
	{ name: 'Pumpkin', types: [pumpkin.type] },
	{ name: `Jack-o'-lantern (🪛)`, types: [jackoOn.type] },
	{ name: `Skull Lantern (🪛)`, types: [jackoLanternOn.type] },
	{ name: 'Campfire (🪛)', types: [campfireOn.type] },
	//	{ name: 'Campfire (unlit)', types: [campfireOff.type] },
	{ name: 'Large crate (🪛)', types: [crate1A.type] },
	{ name: 'Small crate (🪛)', types: [crate2A.type] },
	{ name: 'Sign (🪛)', types: [sign.type] },
	{ name: 'Basket', types: [basket.type] },
	{ name: 'Clover (🪛)', types: [clover1.type] },
	{ name: 'Clover patch (🪛)', types: [cloverPatch7.type] },
	{ name: 'Large bush (🪛)', types: [largeLeafedBush1.type] },
	{ name: 'Small bush (🪛)', types: [largeLeafedBush3.type] },
	{ name: 'Tree (🪛)', types: [tree1.type] },
	{ name: 'Stump (🪛)', types: [tree5Stump.type] },
	{ name: 'Square cage (🪛)', types: [cage1.type] },
	{ name: 'Round cage (🪛)', types: [cage2new.type] },
	{ name: 'Picture (🪛)', types: [picture1.type] },
	{ name: 'Painting (stable)', types: [painting1.type] },
	{ name: 'Window (🪛)', types: [window1.type] },
	{ name: 'Bookshelf', types: [bookshelf.type] },
	{ name: 'Boards (🪛)', types: [boards.type] },
	{ name: 'Decal (🪛)', types: [kill.type] },
	//	{ name: 'SOS decal', types: [sos.type] },
	//	{ name: 'Tiny face decal', types: [tinyface.type] },
	{ name: 'Skull (🪛)', types: [skull1.type] },
	{ name: 'Skeleton (🪛)', types: [skeleton1.type] },
	{ name: 'Small fan (green, static)', types: [tablefan1.type] },
	{ name: 'Small fan (gray, animated)', types: [tablefan2.type] },
	{ name: 'Fan', types: [mediumfan.type] },
	{ name: 'Teapot', types: [teapot1.type] },
	{ name: 'Mug', types: [mug1.type] },
	{ name: 'MRE', types: [mre1.type] },
	{ name: 'Condensed Milk', types: [sgushenkaPlaced.type] },
	{ name: 'Pizza box (🪛)', types: [pizzaBoxMeat.type] },
	//	{ name: 'Pizza box (spoiled)', types: [pizzabox2.type] },
	{ name: 'Flowerpot', types: [flowerpot1.type] },
	{ name: 'CCTV (🪛)', types: [cctv1.type] },
	//	{ name: 'CCTV (2)', types: [cctv2.type] },
	//	{ name: 'CCTV Animated', types: [cctvMoving.type] },
	{ name: 'Sleeping bag (🪛)', types: [bedrollopen.type] },
	{ name: 'Jukebox (🪛)', types: [jukeboxOff.type] },
	{ name: 'Toaster', types: [toaster.type] },
	{ name: 'Bowl (🪛)', types: [bowl1.type] },
	//	{ name: 'Bowl (2)', types: [bowl2.type] },
	//	{ name: 'Bowl (3)', types: [bowl3.type] },
	//	{ name: 'Bowl (4)', types: [bowl4.type] },
	{ name: 'Plate with food (🪛)', types: [salad1.type] },
	//	{ name: 'Chicken', types: [chickenplate1.type] },
	//	{ name: 'Soup', types: [soup1.type] },
	//	{ name: 'Cookies', types: [cookies1.type] },
	//	{ name: 'Pie', types: [pie1.type] },
	{ name: 'Muffin', types: [muffin1.type] },
	{ name: 'Drinks (🪛)', types: [sparklecola1.type] },
	//	{ name: '"Drapis"', types: [drapis1.type] },
	//	{ name: '"Sugar Bomb"', types: [drinkpink1.type] },
	//	{ name: 'Lemonade', types: [lemonade2.type] },
	//	{ name: 'Lemonade', types: [lemonade1.type] },
	//	{ name: 'Whiskey', types: [whiskey1.type] },
	{ name: 'Bottle (🪛)', types: [bottle1.type] },
	{ name: 'Toilet (🪛)', types: [toilet1.type] },
	{ name: 'Bath (🪛)', types: [bath.type] },
	//	{ name: 'Toilet (ruined)', types: [toilet1ruined.type] },
	{ name: 'Sink (🪛)', types: [sink1.type] },
	//	{ name: 'Sink (ruined)', types: [sink1ruined.type] },
	{ name: 'Poster (🪛)', types: [posterSafeTall.type] },
	{ name: 'Fridge (🪛)', types: [fridge1.type] },
	//	{ name: 'Fridge (big, dirty)', types: [fridge2.type] },
	//	{ name: 'Fridge (medium, clean)', types: [fridge1clean.type] },
	//	{ name: 'Fridge (big, clean)', types: [fridge2clean.type] },
	{ name: 'Water dispenser', types: [kuler.type] },
	{ name: 'Door (🪛)', types: [housedoor1.type] },
	{ name: 'Nightstand (🪛)', types: [nightstand1.type] },
	//	{ name: 'Nightstand (2)', types: [nightstand2.type] },
	{ name: 'Radio (portable)', types: [radio1.type] },
	{ name: 'Radio (set, 🪛)', types: [radiosetFull.type] },
	{ name: 'Radio (big)', types: [radio2.type]},
	{ name: 'Ammo crate (🪛)', types: [ammobox1green.type] },
	{ name: 'Ammo box (🪛)', types: [ammobox2.type] },
	{ name: 'Safe (🪛)', types: [safe1.type] },
	{ name: 'Trash bin', types: [trashbin2a.type] },
	{ name: 'Concrete roadblock', types: [roadblock1.type] },
	{ name: 'Hedgehog', types: [hedgehog.type] },
	{ name: 'Clock', types: [clock1.type] },
	{ name: 'Floor lamp', types: [floorlamp.type] },
	{ name: 'Floor hanger', types: [floorhanger.type] },
	{ name: 'Sofa (1)', types: [sofa1.type] },
	{ name: 'Sofa (2)', types: [sofa2.type] },
	{ name: 'Sofa (3)', types: [sofa3.type] },
	{ name: 'MRE box', types: [mrebox.type] },
	{ name: 'Cardboard box', types: [cardboardbox.type] },
	{ name: 'Shutters (🪛)', types: [shutters1.type] },
	{ name: 'Target (🪛)', types: [target1.type] },
	{ name: 'Medkit (🪛)', types: [medkitWall1.type] },
	{ name: 'Workbench (🪛)', types: [workbench.type] },
].sort((a, b) => a.name > b.name ? -1 : 1);

export const placeableFireEntities: Placable[] = [
	{ name: 'Campfire (lit)', types: [campfireOn.type] },
	{ name: 'Campfire (unlit)', types: [campfireOff.type] },
];

export const colorableEntities: ColorVariants[] = [
	{
		variants: [
			{ randoms: [jackoOn.type]},
			{ randoms: [jackoOff.type]},
		]
	},
	{
		variants: [
			{ randoms: [jackoLanternOn.type]},
			{ randoms: [jackoLanternOff.type]},
		]
	},
	{
		variants: [
			{ randoms: [tvSmall.type]},
			{ randoms: [tvSmallBack.type]},
		]
	},
	{
		variants: [
			{ randoms: [window1.type]},
			{ randoms: [window3a.type]},
			{ randoms: [window4a.type]},
			{ randoms: [window5a.type]},
			{ randoms: [window6a.type]},
			{ randoms: [window7a.type]},
		]
	},
	{
		variants: [
			{ randoms: [ammobox1green.type]},
			{ randoms: [ammobox1brown.type]},
		]
	},
	{
		variants: [
			{ randoms: [box.type]},
			{ randoms: [boxLanterns.type]},
			{ randoms: [boxFruits.type]},
			{ randoms: [boxGuns.type]},
			{ randoms: [boxMelee.type]},
			{ randoms: [boxExplosives.type]},
			{ randoms: [boxMisc.type]},
		]
	},
	{
		variants: [
			{ randoms: [posterSafeTall.type]},
			{ randoms: [posterPeaceTall.type]},
			{ randoms: [posterPinkieTall.type]},
			{ randoms: [posterTwilightTall.type]},
			{ randoms: [posterVictoryTall.type]},
			{ randoms: [posterVictory2Tall.type]},
			{ randoms: [posterHardworkTall.type]},
		]
	},
	{
		variants: [
			{ randoms: [crate2A.type]},
			{ randoms: [crate2B.type]},
			{ randoms: [crate3A.type]},
			{ randoms: [crate3B.type]},
			{ randoms: [boxPassword.type]},
			{ randoms: [crateEnclave.type]},
		]
	},
	{
		variants: [
			{ randoms: [crate1A.type]},
			{ randoms: [crate1B.type]},
		]
	},
	{
		variants: [
			{ randoms: [picture1.type]},
			{ randoms: [picture2.type]},
		]
	},
	{
		variants: [
			{ randoms: [tree5Stump.type]},
			{ randoms: [treeStump1.type]},
		]
	},
	{
		variants: [
			{ randoms: [pan1.type]},
			{ randoms: [pan2.type]},
		]
	},
	{
		variants: [
			{ randoms: [stool1.type]},
			{ randoms: [stool2.type]},
		]
	},
	{
		variants: [
			{ randoms: [bottle1.type]},
			{ randoms: [bottle2.type]},
		]
	},
	{
		variants: [
			{ randoms: [tree1.type]},
			{ randoms: [tree2.type]},
			{ randoms: [tree3.type]},
			{ randoms: [pine1.type]},
			{ randoms: [pine2.type]},
		]
	},
	{
		variants: [
			{ randoms: [keyboardMouse.type]},
			{ randoms: [keyboard1.type]},
			{ randoms: [keyboard2.type]},
		]
	},
	{
		variants: [
			{ randoms: [safe1.type]},
			{ randoms: [safe2.type]},
			{ randoms: [safe3.type]},
		]
	},
	{
		variants: [
			{ randoms: [benchMetal.type]},
			{ randoms: [benchMetal2.type]},
		]
	},
	{
		variants: [
			{ randoms: [wallsweapons1.type]},
			{ randoms: [wallsweapons2.type]},
		]
	},
	{
		variants: [
			{ randoms: [bedrollopen.type]},
			{ randoms: [bedroll.type]},
		]
	},
	{
		variants: [
			{ randoms: [jukeboxOff.type]},
			{ randoms: [jukeboxOn.type]},
		]
	},
	{
		variants: [
			{ randoms: [cushion1.type]},
			{ randoms: [cushion2.type]},
			{ randoms: [cushion3.type]},
		]
	},
	{
		variants: [
			{ randoms: [barrel.type]},
			{ randoms: [barrel1red.type]},
			{ randoms: [barrel1blue.type]},
			{ randoms: [barrel1yellow.type]},
			{ randoms: [barrel1khaki.type]}
		]
	},
	{
		variants: [
			{ randoms: [fridge1.type]},
			{ randoms: [fridge1clean.type]},
			{ randoms: [fridge2.type]},
			{ randoms: [fridge2clean.type]},
		]
	},
	{
		variants: [
			{ randoms: [kitchensink1.type]},
			{ randoms: [kitchencabinet1.type]},
			{ randoms: [kitchencabinet2.type]},
			{ randoms: [kitchencabinet3.type]},
			{ randoms: [kitchenSinkLeft.type]},
			{ randoms: [kitchenSinkRight.type]},
			{ randoms: [kitchenSinkBack.type]},
			{ randoms: [kitchenCabinetLeft.type]},
			{ randoms: [kitchenCabinetRight.type]},
			{ randoms: [kitchenCabinetBack.type]},
			{ randoms: [kitchenCornerRight.type]},
			{ randoms: [kitchenCornerLeft.type]},
			{ randoms: [kitchenCornerBackRight.type]},
			{ randoms: [kitchenCornerBackLeft.type]},
		]
	},
	{
		variants: [
			{ randoms: [sink1.type]},
			{ randoms: [sinkOld.type]},
			{ randoms: [sink1ruined.type]},
			{ randoms: [sinkSide.type]},
			{ randoms: [sinkOldSide.type]},
			{ randoms: [sinkRuinedSide.type]},
			{ randoms: [sinkSide2.type]},
			{ randoms: [sinkOldSide2.type]},
			{ randoms: [sinkRuinedSide2.type]},
		]
	},
	{
		variants: [
			{ randoms: [toilet1.type]},
			{ randoms: [toiletOld.type]},
			{ randoms: [toilet1ruined.type]},
			{ randoms: [toiletSide.type]},
			{ randoms: [toiletOldSide.type]},
			{ randoms: [toiletRuinedSide.type]},
			{ randoms: [toiletSide2.type]},
			{ randoms: [toiletOldSide2.type]},
			{ randoms: [toiletRuinedSide2.type]},
		]
	},
	{
		variants: [
			{ randoms: [bath.type]},
			{ randoms: [bathOld.type]},
			{ randoms: [bathRuined.type]},
			{ randoms: [bathSide.type]},
			{ randoms: [bathOldSide.type]},
			{ randoms: [bathRuinedSide.type]},
		]
	},
	{
		variants: [
			{ randoms: [cctv1.type]},
			{ randoms: [cctv2.type]},
			{ randoms: [cctvMoving.type]},
		]
	},
	{
		variants: [
			{ randoms: [skull1.type]},
			{ randoms: [skull2.type]},
			{ randoms: [skull3.type]},
			{ randoms: [skull4.type]},
			{ randoms: [skull5.type]},
			{ randoms: [skull6.type]},
			{ randoms: [skullStick1.type]},
		]
	},
	{
		variants: [
			{ randoms: [skeleton1.type]},
			{ randoms: [skeleton2.type]},
			{ randoms: [deadPony.type]},
			{ randoms: [cruxi1.type]},
			{ randoms: [cruxi2.type]},
		]
	},
	{
		variants: [
			{ randoms: [housedoor1.type]},
			{ randoms: [housedoor2.type]},
			{ randoms: [housedoor3.type]},
			{ randoms: [housedoor4.type]},
			{ randoms: [housedoor5.type]},
			{ randoms: [housedoor6.type]},
			{ randoms: [housedoor7.type]},
			{ randoms: [housedoorV.type]},
			{ randoms: [housedoor1Saloon.type]},
			{ randoms: [housedoor2Saloon.type]},
			{ randoms: [housedoor3Saloon.type]},
			{ randoms: [housedoor4Saloon.type]},
			{ randoms: [housedoor5Saloon.type]},
			//{ randoms: [housedoor6Saloon.type]},
			//{ randoms: [housedoor7Saloon.type]},
			{ randoms: [housedoorVSaloon.type]},
			{ randoms: [housedoor1Woodboards1.type]},
			{ randoms: [housedoor2Woodboards1.type]},
			{ randoms: [housedoor3Woodboards1.type]},
			{ randoms: [housedoor4Woodboards1.type]},
			{ randoms: [housedoor5Woodboards1.type]},
			//{ randoms: [housedoor6Woodboards1.type]},
			//{ randoms: [housedoor7Woodboards1.type]},
			{ randoms: [housedoorVWoodboards1.type]},
			{ randoms: [housedoor1Woodboards2.type]},
			{ randoms: [housedoor2Woodboards2.type]},
			{ randoms: [housedoor3Woodboards2.type]},
			{ randoms: [housedoor4Woodboards2.type]},
			{ randoms: [housedoor5Woodboards2.type]},
			//{ randoms: [housedoor6Woodboards2.type]},
			//{ randoms: [housedoor7Woodboards2.type]},
			{ randoms: [housedoorVWoodboards2.type]},
			{ randoms: [housedoor1metal.type]},
			{ randoms: [housedoor2metal.type]},
			{ randoms: [housedoor3metal.type]},
			{ randoms: [housedoor4metal.type]},
			{ randoms: [housedoor5metal.type]},
			//{ randoms: [housedoor6metal.type]},
			//{ randoms: [housedoor7metal.type]},
			{ randoms: [housedoorVmetal.type]},
		]
	},
	{
		variants: [
			{ randoms: [ammobox2.type]},
			{ randoms: [ammobox3.type]},
		]
	},
	{
		variants: [
			{ randoms: [locker1metal.type]},
			{ randoms: [locker2metal.type]},
			{ randoms: [locker1metalside.type]},
		]
	},
	{
		variants: [
			{ randoms: [terminal1down.type]},
			{ randoms: [terminal1left.type]},
			{ randoms: [terminal1up.type]},
			{ randoms: [terminal1right.type]},
		]
	},
	{
		variants: [
			{ randoms: [monitorForward.type]},
			{ randoms: [monitorRight.type]},
			{ randoms: [monitorBack.type]},
			{ randoms: [monitorLeft.type]},
		]
	},
	{
		variants: [
			{ randoms: [table1.type]},
			{ randoms: [table1metal.type]},
			{ randoms: [table1long.type]},
			{ randoms: [table1wide.type]},
		]
	},
	{
		variants: [
			{ randoms: [table2.type]},
			{ randoms: [table2metal.type]},
			{ randoms: [table2long.type]},
			{ randoms: [table2wide.type]},
		]
	},
	{
		variants: [
			{ randoms: [boards.type]},
			{ randoms: [boards1B.type]},
			{ randoms: [boards2A.type]},
			{ randoms: [boards2B.type]},
		]
	},
	{
		variants: [
			{ randoms: [cabinet1.type]},
			{ randoms: [cabinet2.type]},
			{ randoms: [cabinet3.type]},
		]
	},
	{
		variants: [
			{ randoms: [bedLeft.type]},
			{ randoms: [bedRight.type]},
			{ randoms: [bedUp.type]},
			{ randoms: [bedDown.type]},
		]
	},
	{
		variants: [
			{ randoms: [bed2Left.type]},
			{ randoms: [bed2Right.type]},
			{ randoms: [bed2Up.type]},
			{ randoms: [bed2Down.type]},
		]
	},
	{
		variants: [
			{ randoms: [bedDoubleLeft.type]},
			{ randoms: [bedDoubleRight.type]},
			{ randoms: [bedDoubleDown.type]},
			{ randoms: [bedDoubleUp.type]}, //do not reorder with double down
		]
	},
	{
		variants: [
			{ randoms: [cage1.type]},
			{ randoms: [cage1top.type]},
		]
	},
	{
		variants: [
			{ randoms: [cage2new.type]},
			{ randoms: [cage2newtop.type]},
		]
	},
	{
		variants: [
			{ randoms: [bowl1.type]},
			{ randoms: [bowl2.type]},
			{ randoms: [bowl3.type]},
			{ randoms: [bowl4.type]},
		]
	},
	{
		variants: [
			{ randoms: [sign.type]},
			{ randoms: [signQuest.type]},
			{ randoms: [signDonate.type]},
			{ randoms: [signQuestion.type]},
		]
	},
	{
		variants: [
			{ randoms: [clover1.type]},
			{ randoms: [clover2.type]},
			{ randoms: [clover3.type]},
			{ randoms: [clover4.type]},
		]
	},
	{
		variants: [
			{ randoms: [cloverPatch7.type]},
			{ randoms: [cloverPatch6.type]},
			{ randoms: [cloverPatch5.type]},
			{ randoms: [cloverPatch4.type]},
			{ randoms: [cloverPatch3.type]},
		]
	},
	{
		variants: [
			{ randoms: [largeLeafedBush1.type]},
			{ randoms: [largeLeafedBush2.type]},
		]
	},
	{
		variants: [
			{ randoms: [largeLeafedBush3.type]},
			{ randoms: [largeLeafedBush4.type]},
		]
	},
	{
		variants: [
			{ randoms: [kill.type]},
			{ randoms: [sos.type]},
			{ randoms: [tinyface.type]},
		]
	},
	{
		variants: [
			{ randoms: [pizzaBoxMeat.type]},
			{ randoms: [pizzaBoxPineapple.type]},
			{ randoms: [pizzaBoxSpoiled.type]},
		]
	},
	{
		variants: [
			{ randoms: [sparklecola1.type]},
			{ randoms: [drapis1.type]},
			{ randoms: [drinkpink1.type]},
			{ randoms: [lemonade2.type]},
			{ randoms: [lemonade1.type]},
			{ randoms: [water2.type]},
			{ randoms: [emptyglass.type]},
			{ randoms: [water1.type]},
			{ randoms: [whiskey1.type]},
			{ randoms: [evergrain1.type]},
		]
	},
	{
		variants: [
			{ randoms: [nightstand1.type]},
			{ randoms: [nightstand2.type]},
		]
	},
	{
		variants: [
			{ randoms: [salad1.type]},
			{ randoms: [chickenplate1.type]},
			{ randoms: [soup1.type]},
			{ randoms: [cookies1.type]},
			{ randoms: [pie1.type]},
		]
	},
	{
		variants: [
			{ randoms: [campfireOn.type]},
			{ randoms: [campfireOff.type]},
		]
	},
	{
		variants: [
			{ randoms: [shutters1.type]},
			{ randoms: [shutters2.type]},
		]
	},
	{
		variants: [
			{ randoms: [target1.type]},
			{ randoms: [target2.type]},
			{ randoms: [target3.type]},
		]
	},
	{
		variants: [
			{ randoms: [medkitWall1.type]},
			{ randoms: [medkitWall2.type]},
			{ randoms: [medkitGround1.type]},
			{ randoms: [medkitGround2.type]},
		]
	},
	{
		variants: [
			{ randoms: [radiosetFull.type]},
			{ randoms: [radiosetMic.type]},
			{ randoms: [radiosetNoClicker.type]},
			{ randoms: [radiosetNoSpeaker.type]},
			{ randoms: [radiosetRadio.type]},
			{ randoms: [radiosetMicOnly.type]},
		]
	},
	{
		variants: [
			{ randoms: [oven.type]},
			{ randoms: [ovenRotated1.type]},
			{ randoms: [ovenRotated2.type]},
		]
	},
	{
		variants: [
			{ randoms: [workbench.type]},
			{ randoms: [workbenchStable.type]},
		]
	},
];

export const moveOnlyEntities: Entity['type'][] = [
	boat.type
];

export const mm2base = doodad(n('mm2base'), sprites.mainmapHouses2_base, 0, 159, 0, mixFlags(EntityFlags.SeeThrough));
export const mm2base2 = doodad(n('mm2base2'), sprites.mainmapHouses2_base, 0, 159, 1, mixFlags(EntityFlags.SeeThrough));
export const mm2door = doodad(n('mm2door'), sprites.mainmapHouses2_door, 14, 41, 0, mixOrder(1));
export const mm2broke1 = doodad(n('mm2broke1'), sprites.mainmapHouses2_broke1, 0, 65, 0, mixOrder(1));
export const mm2broke2 = doodad(n('mm2broke2'), sprites.mainmapHouses2_broke2, 0, 65, 0, mixOrder(1));
export const mm2broke3 = doodad(n('mm2broke3'), sprites.mainmapHouses2_broke3, 0, 65, 0, mixOrder(1));
export const mm2window = doodad(n('mm2window'), sprites.mainmapHouses2_window, 0, 63, 0, mixOrder(1));
export const mm2homefront = doodad(n('mm2homefront'), sprites.mainmapHouses2_homefront, 0, 87, 0, mixColliderRect(-18, -28, 116, 34));
export const mm2homefrontSide = doodad(n('mm2homefrontSide'), sprites.mainmapHouses2_homefrontside, 0, 120, 0, mixColliderRect(-2, -60, 86, 62), mixFlags(EntityFlags.SeeThrough));

export const mainmapHouse3base = doodad(n('mainmapHouse3base'), sprites.mainmapHouses3_1base, 48, 83, 0, mixFlags(EntityFlags.SeeThrough));
export const mainmapHouse3base2 = doodad(n('mainmapHouse3base2'), sprites.mainmapHouses3_1base, 48, 83, 1, mixFlags(EntityFlags.SeeThrough));
export const mainmapHouse3roof = doodad(n('mainmapHouse3roof'), sprites.mainmapHouses3_1roof, 48, 148, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const mainmapHouse3roof2 = doodad(n('mainmapHouse3roof2'), sprites.mainmapHouses3_1roof, 48, 148, 1, mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const mainmapHouse3roof3 = doodad(n('mainmapHouse3roof3'), sprites.mainmapHouses3_1roof, 48, 148, 2, mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const mainmapHouse3sheet1 = doodad(n('mainmapHouse3sheet1'), sprites.mainmapHouses3_1sheet1, 32, 62, 0, mixOrder(1));
export const mainmapHouse3sheet2 = doodad(n('mainmapHouse3sheet2'), sprites.mainmapHouses3_1sheet2, -72, 41, 0, mixOrder(1));
export const mainmapHouse4base = doodad(n('mainmapHouse4base'), sprites.mainmapHouses3_2base, 48, 137, 0, mixFlags(EntityFlags.SeeThrough));
export const mainmapHouse4door = doodad(n('mainmapHouse4door'), sprites.mainmapHouses3_2door, 18, 52, 0, mixOrder(1));
export const mainmapHouse5base = doodad(n('mainmapHouse5base'), sprites.mainmapHouses3_3base, 48, 122, 0);
export const mainmapHouse5roof = doodad(n('mainmapHouse5roof'), sprites.mainmapHouses3_3roof, 48, 189, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const mainmapHouse6front = doodad(n('mainmapHouse6front'), sprites.mainmapHouses3_4front, 48, 121, 0, mixCover(-48, -114, 89, 76), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const mainmapHouse7base = doodad(n('mainmapHouse7base'), sprites.mainmapHouses3_5base, 48, 158, 0, mixFlags(EntityFlags.SeeThrough));
export const mainmapHouse7roof = doodad(n('mainmapHouse7roof'), sprites.mainmapHouses3_5roof, 44, 97, 0, mixOrder(-1), mixColliderRect(-52, -23, 103, 21), modifyCollidersToNoneFlyable());

export const blowtorch = doodad(n('blowtorch'), sprites.mischeld1_blowtorch, 14, 4, 0, mixPickable(29, 44), mixInteract(-13, -4, 22, 7, 2));
export const blowtorchTall = doodad(n('blowtorchTall'), sprites.mischeld1_blowtorch, 14, 16, 0, mixPickable(26, 44), mixInteract(-13, -16, 22, 7, 2));

export const saloonBarrel = doodad(n('saloonBarrel'), sprites.saloon_barrel, 0, 40, 0, mixInteract(0, -31, 25, 26, 5));
export const beermug1TallBarrel1 = doodad(n('beermug1TallBarrel1'), sprites.drinks2_beermugEmpty, -11, 65, 0, mixOrder(1));
export const beermug1TallBarrel2 = doodad(n('beermug1TallBarrel2'), sprites.drinks2_beermugEmptyFlipped, 0, 59, 0, mixOrder(2));
export const beermug1BarrelInteractible = registerMix(n('beermug1BarrelInteractible'), mixInteract(-15, -13, 30, 24, 2));
export const beermug1 = collectable(n('beermug1'), sprites.drinks2_beermugEmpty, 0, mixPickable(27, 49));
export const beermug2 = collectable(n('beermug2'), sprites.drinks2_beermugHalf, 0, mixPickable(27, 49), mixFlags(EntityFlags.Usable));
export const beermug3 = collectable(n('beermug3'), sprites.drinks2_beermugFull, 0, mixPickable(27, 49), mixFlags(EntityFlags.Usable));
export const beermug1Flipped = collectable(n('beermug1Flipped'), sprites.drinks2_beermugEmptyFlipped, 4);
export const beermug2Flipped = collectable(n('beermug2Flipped'), sprites.drinks2_beermugHalfFlipped, 4);
export const beermug3Flipped = collectable(n('beermug3Flipped'), sprites.drinks2_beermugFullFlipped, 4);

export const beermug1Tall1 = doodad(n('beermug1Tall1'), sprites.drinks2_beermugEmpty, 0, 47, 0, mixInteract(0, -47, 13, 13));
export const beermug2Tall1 = doodad(n('beermug2Tall1'), sprites.drinks2_beermugHalf, 0, 47, 0, mixInteract(0, -47, 13, 13));
export const beermug3Tall1 = doodad(n('beermug3Tall1'), sprites.drinks2_beermugFull, 0, 47, 0, mixInteract(0, -47, 13, 13));

export const clothesrack1 = doodad(n('clothesrack1'), sprites.misc4_clothesrack, 48, 50, 0,
	mixCover(-54, -35, 124, 36),
	mixColliders(
		collider(-55, -4, 18, 7, true),
		collider(50, -4, 18, 7, true),
	));

export const clothesrack2 = doodad(n('clothesrack2'), sprites.misc4_clothesrack, 48, 50, 1,
	mixCover(-54, -35, 124, 36),
	mixColliders(
		collider(-55, -4, 18, 7, true),
		collider(50, -4, 18, 7, true),
	));

export const pierAnchor = doodad(n('pierAnchor'), sprites.pier_anchor, 0, 17, 0,
	mixColliderRect(0, -7, 17, 10, false), mixFlags(EntityFlags.StaticY));

export const pierPier = doodad(n('pierPier'), sprites.pier_pier, 0, -5, 0,
	mixColliderRect(-15, -1, 163, 40, false), mixFlags(EntityFlags.StaticY));

export const pierWake = registerMix(n('pierWake'),
	mixAnimation(sprites.water_rock_4, waterRockFPS, 11, -21),
	mixFlags(EntityFlags.StaticY), mixOrder(-1));

export const pierMetal = doodad(n('pierMetal'), sprites.pier_metalpiece, 0, -5, 0, mixFlags(EntityFlags.StaticY));
export const pierPlanks1 = doodad(n('pierPlanks1'), sprites.pier_plank1, 0, -17, 0, mixFlags(EntityFlags.StaticY));
export const pierPlanks2 = doodad(n('pierPlanks2'), sprites.pier_plank2, 0, -17, 0, mixFlags(EntityFlags.StaticY));
export const pierPlanks3 = doodad(n('pierPlanks3'), sprites.pier_plank3, 0, -17, 0, mixFlags(EntityFlags.StaticY));
export const pierPlanks4 = doodad(n('pierPlanks4'), sprites.pier_plank4, 0, -17, 0, mixFlags(EntityFlags.StaticY));
export const pierLeft = doodad(n('pierLeft'), sprites.pier_pierleft, 0, -17, 0, mixFlags(EntityFlags.StaticY));
export const pierRight = doodad(n('pierRight'), sprites.pier_pierright, 0, -17, 0, mixFlags(EntityFlags.StaticY));

export const wallhole1 = doodad(n('wallhole1'), sprites.mainmapHouses3_wallhole1, 0, 31, 0, mixOrder(1));
export const wallhole2 = doodad(n('wallhole2'), sprites.mainmapHouses3_wallhole2, 0, 33, 0, mixOrder(1));

export const sewersLadder = doodad(n('sewersLadder'), sprites.sewersyellow_ladder, 13, 62, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const sewersLadder2 = doodad(n('sewersLadder2'), sprites.sewersyellow_ladder2, 13, -4, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewersLadder3 = doodad(n('sewersLadder3'), sprites.sewersyellow_ladder3, 13, -13, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewersLadder4 = doodad(n('sewersLadder4'), sprites.sewersyellow_ladder, 13, 22, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const sewersPlatform1 = doodad(n('sewersPlatform1'), sprites.sewers_platform, 0, -1 - 21 - 24, 1, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixWalkableRect(6, 0 + 21 + 24, 20, 100, true), mixOrder(1));
export const sewersPlatform2 = doodad(n('sewersPlatform2'), sprites.sewers_platform, 0, -1 - 21 - 24, 2, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixWalkableRect(6, 0 + 21 + 24, 20, 100, true), mixOrder(1));
export const sewersBed1 = doodad(n('sewersBed1'), sprites.misc7_cardb1, 0, -1, 0);
export const sewersBed2 = doodad(n('sewersBed2'), sprites.misc7_cardb2, 0, -1, 0);
export const sewersBed3 = doodad(n('sewersBed3'), sprites.misc7_cardb3, 0, -1, 0);
export const sewersBed4 = doodad(n('sewersBed4'), sprites.misc7_cardb4, 0, -1, 0);
export const sewersBed5 = doodad(n('sewersBed5'), sprites.misc7_cardb5, 0, -1, 0);
export const sewersBed6 = doodad(n('sewersBed6'), sprites.misc7_cardb6, 0, -1, 0);
export const sewersBed7 = doodad(n('sewersBed7'), sprites.misc7_cardb7, 0, -1, 0);

export const sewersPlatformHole1 = doodad(n('sewersPlatformHole1'), sprites.sewers_platformhole1, 0, -5, 1, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewersPlatformHole2 = doodad(n('sewersPlatformHole2'), sprites.sewers_platformhole2, 0, -5, 1, mixFlags(EntityFlags.StaticY), mixOrder(1));

export const hotdogStand1 = doodad(n('hotdogStand1'), sprites.building_hotdog_hotdog1, 48, 41, 0, mixColliderRect(-42, -20, 68, 22));
export const hotdogStand2 = doodad(n('hotdogStand2'), sprites.building_hotdog_hotdog2, 48, 88, 0, mixCover(-54, -51, 72, 70));

export const katushka = doodad(n('katushka'), sprites.katushka, 28, 62, 0, mixColliderRounded(-37, -45, 74, 48, 4));

export const shelf1 = doodad(n('shelf1'), sprites.shelf, 26, 48, 0);

export const tumba = doodad(n('tumba'), sprites.wood_tumba, 0, 24, 0, mixColliderRect(-8, -11, 54, 11));
export const tumbaB = doodad(n('tumbaB'), sprites.wood_tumba, 0, 24, 1, mixColliderRect(-8, -11, 54, 11));
export const tumba2 = doodad(n('tumba2'), sprites.wood_tumba2, 0, 24, 0, mixColliderRect(-8, -11, 54, 11));
export const tumba3 = doodad(n('tumba3'), sprites.wood_tumba3, 0, 24, 0, mixColliderRect(-8, -11, 66, 18));
export const alarmclock = doodad(n('alarmclock'), sprites.misc6_alarmclock, 0, 31, 0);
//antenna
export const antennaeBase = doodad(n('antennaeBase'), sprites.antennae_bottom, 22, 12, 0);
export const antennaeSide = doodad(n('antennaeSide'), sprites.antennae_side, 18, 192, 0);
export const antennaeSideTall = doodad(n('antennaeSideTall'), sprites.antennae_side, 18, 242, 0);
export const antennaeTop = doodad(n('antennaeTop'), sprites.antennae_top, 19, 168, 0);
export const antennaeTopTall = doodad(n('antennaeTopTall'), sprites.antennae_top, 19, 218, 0);
export const antennaeBaseShad = registerMix(n('antennaeBaseShad'), mixDrawShadow(sprites.antennae_bottomshadow, 22, 12, 0), mixOrder(1));
export const antennaeTopShad = registerMix(n('antennaeTopShad'), mixDrawShadow(sprites.antennae_topshadow, 19, 168), mixOrder(1));
export const antennaeTopTallShad = registerMix(n('antennaeTopTallShad'), mixDrawShadow(sprites.antennae_topshadow, 19, 218), mixOrder(1));
export const antennaeUnderShad = registerMix(n('antennaeUnderShad'), mixDrawShadow(sprites.antennae_undershadow, 20, -7));
export const antennaeSputnik = doodad(n('antennaeSputnik'), sprites.antennae_sputniki, 36, 193, 0, mixOrder(1));
const ante = 25;
const ante1 = 37;
export const antennaePart1 = doodad(n('antennaePart1'), sprites.antennae_part, 19, ante1, 0);
export const antennaePart2 = doodad(n('antennaePart2'), sprites.antennae_part, 19, ante1 + ante * 1, 0);
export const antennaePart3 = doodad(n('antennaePart3'), sprites.antennae_part, 19, ante1 + ante * 2, 0);
export const antennaePart4 = doodad(n('antennaePart4'), sprites.antennae_part, 19, ante1 + ante * 3, 0);
export const antennaePart5 = doodad(n('antennaePart5'), sprites.antennae_part, 19, ante1 + ante * 4, 0);
export const antennaePart6 = doodad(n('antennaePart6'), sprites.antennae_part, 19, ante1 + ante * 5, 0);
export const antennaePart7 = doodad(n('antennaePart7'), sprites.antennae_part, 19, ante1 + ante * 6, 0);
export const antennaePart8 = doodad(n('antennaePart8'), sprites.antennae_part, 19, ante1 + ante * 7, 0);
export const antennaePart1Shad = registerMix(n('antennaePart1Shad'), mixDrawShadow(sprites.antennae_partshadow, 19, ante1), mixOrder(1));
export const antennaePart2Shad = registerMix(n('antennaePart2Shad'), mixDrawShadow(sprites.antennae_partshadow, 19, ante1 + ante * 1), mixOrder(1));
export const antennaePart3Shad = registerMix(n('antennaePart3Shad'), mixDrawShadow(sprites.antennae_partshadow, 19, ante1 + ante * 2), mixOrder(1));
export const antennaePart4Shad = registerMix(n('antennaePart4Shad'), mixDrawShadow(sprites.antennae_partshadow, 19, ante1 + ante * 3), mixOrder(1));
export const antennaePart5Shad = registerMix(n('antennaePart5Shad'), mixDrawShadow(sprites.antennae_partshadow, 19, ante1 + ante * 4), mixOrder(1));
export const antennaePart6Shad = registerMix(n('antennaePart6Shad'), mixDrawShadow(sprites.antennae_partshadow, 19, ante1 + ante * 5), mixOrder(1));
export const antennaePart7Shad = registerMix(n('antennaePart7Shad'), mixDrawShadow(sprites.antennae_partshadow, 19, ante1 + ante * 6), mixOrder(1));
export const antennaePart8Shad = registerMix(n('antennaePart8Shad'), mixDrawShadow(sprites.antennae_partshadow, 19, ante1 + ante * 7), mixOrder(1));

export const trashbottle1 = doodad(n('trashbottle1'), sprites.trash_bottle1, 7, 3, 0);
export const trashbottle2 = doodad(n('trashbottle2'), sprites.trash_bottle2, 7, 3, 0);
export const trashbottlebroken1 = doodad(n('trashbottlebroken1'), sprites.trash_bottlebroken1, 7, 4, 0);
export const trashbottlebroken2 = doodad(n('trashbottlebroken2'), sprites.trash_bottlebroken2, 7, 6, 0);
export const trashbottlebroken3 = doodad(n('trashbottlebroken3'), sprites.trash_bottlebroken3, 5, 6, 0);
export const trashbottlebroken4 = doodad(n('trashbottlebroken4'), sprites.trash_bottlebroken4, 6, 6, 0);
export const trashbottlebroken5 = doodad(n('trashbottlebroken5'), sprites.trash_bottlebroken5, 9, 4, 0);

export const buildingToilet = doodad(n('buildingToilet'), sprites.mainmapHouses4_toilet, 23, 74, 0, mixColliderRect(-30, -2, 65, 23), mixFlags(EntityFlags.SeeThrough));

//testing landsssssssssssssssssssssssssssssssssssssssssssssssssss
export const egg = collectable(n('egg'), sprites.egg, 0, mixPickable(30, 49));

export const npcShadow = registerMix(n('npcShadow'),
	mixDrawShadow(sprites.npc_shadow, 20, 3));

export const npcCollider = registerMix(n('npcCollider'), mixColliderRounded(-4, -2, 22, 4, 5), mixFlags(EntityFlags.StaticY));

const woodenfenceCollider = mixColliderRounded(-16, -10, 30, 15, 5);

export const woodenfence1 = doodad(n('woodenfence1'), sprites.woodenfence_1, 0, 26, 0,
	woodenfenceCollider);

export const woodenfence2 = doodad(n('woodenfence2'), sprites.woodenfence_2, 0, 26, 0,
	woodenfenceCollider);

export const woodenfence3 = doodad(n('woodenfence3'), sprites.woodenfence_3, 0, 26, 0,
	woodenfenceCollider);

export const woodenfence4 = doodad(n('woodenfence4'), sprites.woodenfence_4, 0, 26, 0,
	woodenfenceCollider);

export const woodenfencebroken1 = doodad(n('woodenfencebroken1'), sprites.woodenfence_broken1, 0, 26, 0,
	woodenfenceCollider);

export const woodenfencebroken2 = doodad(n('woodenfencebroken2'), sprites.woodenfence_broken2, 0, 26, 0,
	woodenfenceCollider);

export const woodenfencegap = doodad(n('woodenfencegap'), sprites.woodenfence_gap, 0, 21, 0);

export const woodenfenceside = doodad(n('woodenfenceside'), sprites.woodenfence_side, 0, 26, 0,
	mixColliderRect(0, 0, 10, 10));

export const retrochairleftA = doodad(n('retrochairleftA'), sprites.retro_chairleft, 23, 32, 0, mixColliderRect(-30, 5, 22, 25));
export const retrochairrightA = doodad(n('retrochairrightA'), sprites.retro_chairright, 23, 32, 0, mixColliderRect(4, 5, 22, 25));
export const retrochairleftB = doodad(n('retrochairleftB'), sprites.retro_chairleft, 23, 32, 1, mixColliderRect(-30, 5, 22, 25));
export const retrochairrightB = doodad(n('retrochairrightB'), sprites.retro_chairright, 23, 32, 1, mixColliderRect(4, 5, 22, 25));
export const retrotvsquare = doodad(n('retrotvsquare'), sprites.retro_tv, 18, 38, 0, mixColliderRect(-26, -8, 52, 10));
export const retrotvsquarenoise = registerMix(n('retrotvsquarenoise'), mixAnimation(sprites.microtvnoise, 7, 12, 15), mixLight(0x5d534620, 4, 9, 60, 44), mixOrder(1));
export const retrotvsquarenoiseTransparent = registerMix(n('retrotvsquarenoiseTransparent'), mixAnimation(sprites.microtvnoiseTransparent, 7, 12, 15), mixOrder(2));

const tvShowFrames = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 54, 54, 55, 55, 55, 56, 56, 56, 56, 56, 56, 56, 56, 56, 57, 57, 57, 57, 57, 57, 57, 57, 57, 58, 58, 58, 58, 58, 58, 58,  58, 58, 59, 59, 59, 59, 59, 59, 59, 59, 59, 60, 60, 60, 60, 60, 60, 60, 60, 60, 61, 61, 61, 61, 61, 61, 61, 61, 61];
export const tvShow = registerMix(n('tvShow'), mixAnimation(sprites.tvShow, 9, 12, 15, { animations: [tvShowFrames] }), mixOrder(1));
export const tvScan = registerMix(n('tvScan'), mixAnimation(sprites.tvScan, 5, 12, 15), mixLight(0x5d534620, 4, 9, 60, 44), mixOrder(2));

export const window8broken = registerMix(n('window8broken'),
	mixDrawSeasonal({
		summer: { sprite: sprites.window_broken, dx: 21, dy: 53, palette: 0 },
		autumn: { sprite: sprites.window_broken, dx: 21, dy: 53, palette: 1 },
		winter: { sprite: sprites.window_broken, dx: 21, dy: 53, palette: 2 },
	}),
	mixLightSprite(sprites.light_window_broken, 0xffffd2ff, 7, 46),
	mixOrder(1));

export const window8broken2 = registerMix(n('window8broken2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.window_broken2, dx: 25, dy: 57, palette: 0 },
		autumn: { sprite: sprites.window_broken2, dx: 25, dy: 57, palette: 1 },
		winter: { sprite: sprites.window_broken2, dx: 25, dy: 57, palette: 2 },
	}),
	mixLightSprite(sprites.light_window_broken, 0xffffd2ff, 16, 50),
	mixOrder(1));

export const stablelamp = registerMix(n('stablelamp'),
	mixDraw(sprites.testing5_stablelamp, 14, 68),
	mixLightSprite(sprites.stablelamp, WHITE, 14, 61),
	mixNeonLight, mixOrder(1));

export const concretewallH = doodad(n('concretewallH'), sprites.stone_wall_concreteH, 0, 108, 0,
	mixColliderRect(-4, -14, 78, 15));

export const concretewallHstart = doodad(n('concretewallHstart'), sprites.stone_wall_concreteHend, 0, 108, 0);
export const concretewallHend = doodad(n('concretewallHend'), sprites.stone_wall_concreteHend, -68, 108, 0);

export const concretewallV = doodad(n('concretewallV'), sprites.stone_wall_concreteV, 14, 131, 0,
	mixColliderRect(-18, -37, 23, 38));

export const well1 = doodad(n('well1'), sprites.testing5_well, 53, 82, 0,
	mixColliderRounded(-40, -48, 84, 50, 5));

export const sniperWeapon = doodad(n('sniperWeapon'), sprites.sniperstanding, 6, 32, 0);
export const sniperWeaponTall = doodad(n('sniperWeaponTall'), sprites.sniperstanding, 48, 218 + 30, 0);
export const sniperTaburet = doodad(n('sniperTaburet'), sprites.benchtable_taburet, 0, 177 + 40, 0);
export const sniperAmmobox = doodad(n('sniperAmmobox'), sprites.misc2_ammobox1, 22, 175 + 40, 0);

export const brick = doodad(n('brick'), sprites.testing6_brick, 8, 11, 0,
	mixColliderRect(-11, -3, 21, 6));

export const painting2 = doodad(n('painting2'), sprites.painting_fence, 0, 61, 0, mixOrder(1));


export const enum sewerBubbleAnim {
	sewerBubbleFr = 0,
}

const sewerBubbleFr = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 5, 5, 4, 4, 4, 4, 7, 8, 9, 10, 11, 12, 13, 13, 13, 13, 13, 13, 13, 13, 13];

export const sewerBubble = registerMix(n('sewerBubble'),
	mixAnimation(sprites.sewerbubble, 10, 0, 0, {
		repeat: true,
		animations: [sewerBubbleFr],
	}));

export const terminalStableOffline = doodad(n('terminalStableOffline'), sprites.terminal_terminalOffline, 0, 51, 0, mixColliderRect(-4, 0, 32, 9), mixOrder(1));
export const terminalStableOnline = registerMix(n('terminalStableOnline'),
	mixAnimation(sprites.terminalOnline, 6, 0, 51, {
		repeat: true,
		lightSprite: sprites.terminalOnline_light
	}), mixColliderRect(-4, 0, 32, 9), mixOrder(1));

export const enum landmineExplosionAnim {
	landmineExplosion1 = 0,
}

const landmineExplosion1 = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export const enum landmineAnimation {
	landexists = 0,
	landbeep = 1,
	landgone = 2,
}

const landbeep = [0, 1];
const landgone = [2];
const landexists = [0];

export const landmineAnimated = registerMix(n('landmineAnimated'),
	mixAnimation(sprites.landmine, 4, 0, -1, {
		repeat: true,
		animations: [ landexists, landbeep, landgone ],
		lightSprite: sprites.light_landmine
	}));

export const landmineExplosion = registerMix(n('landmineExplosion'),
	mixAnimation(sprites.landmineExplosion, 15, 52, 66, {
		repeat: false,
		lightSprite: sprites.light_landmineExplosion,
		animations: [landmineExplosion1],
	}));
export const landmineExplosionLight = registerMix(n('landmineExplosionLight'),
	mixLight(0xf28a28ff, 0, 0, 80, 110));

export const landmineAsh = doodad(n('landmineAsh'),
	sprites.misc3_landmineash, 0, -5, 0);

export const towerlamp = doodad(n('towerlamp'), sprites.misc4_towerlamp, 16, 66, 0, mixOrder(1));

//cave elevator
export const caveEDoor = doodad(n('caveEDoor'), sprites.elevatorcave_door, 0, -5, 0);
export const caveEDoors = doodad(n('caveEDoors'), sprites.elevatorcave_doors, 0, 54, 0);
export const caveEDoors2 = doodad(n('caveEDoors2'), sprites.elevatorcave_doors2, 0, 54, 0);
export const caveEDoorRight = doodad(n('caveEDoorRight'), sprites.elevatorcave_doorsright, 0, 61, 0);
export const caveEPlanks1 = doodad(n('caveEPlanks1'), sprites.elevatorcave_planks, 0, -2, 0, mixOrder(5));
export const caveEPlanks2 = doodad(n('caveEPlanks2'), sprites.elevatorcave_planks, 0, 133, 0, mixOrder(1));
export const caveEBar1 = doodad(n('caveEBar1'), sprites.elevatorcave_bar, 0, 80, 0, mixOrder(1));
export const caveEBar2 = doodad(n('caveEBar2'), sprites.elevatorcave_bar, 0, 168, 0);
export const caveEbarBot = doodad(n('caveEbarBot'), sprites.elevatorcave_barbottom, 0, 0, 0);
export const caveEFade1 = doodad(n('caveEFade1'), sprites.elevatorcave_fade, 0, 271 - 88, 0);
export const caveEFade2 = doodad(n('caveEFade2'), sprites.elevatorcave_shadow_fade, 0, 271 - 88, 0);
export const caveEX = doodad(n('caveEX'), sprites.elevatorcave_x, 0, 164, 0, mixOrder(3));

export const caveEXBottom = doodad(n('caveEXBottom'), sprites.elevatorcave_x, 0, 73, 0, mixOrder(3));
export const caveEShadXBottom = registerMix(n('caveEShadXBottom'), mixDrawShadow(sprites.elevatorcave_shadow_x, 0, 73), mixOrder(4));

export const caveTopHor = doodad(n('caveTopHor'), sprites.elevatorcave_tophor, 0, 164, 0, mixOrder(4));
export const caveTopVert = doodad(n('caveTopVert'), sprites.elevatorcave_topvert, 0, 164, 0, mixOrder(3));

export const caveEShadInside = registerMix(n('caveEShadInside'), mixDrawShadow(sprites.elevatorcave_inside, 0, 63));
export const caveEShadBar1 = registerMix(n('caveEShadSBar1'), mixDrawShadow(sprites.elevatorcave_shadow_bar, 0, 80), mixOrder(2));
export const caveEShadBar2 = registerMix(n('caveEShadSBar2'), mixDrawShadow(sprites.elevatorcave_shadow_bar, 0, 168), mixOrder(2));
export const caveEShadX = registerMix(n('caveEShadX1'), mixDrawShadow(sprites.elevatorcave_shadow_x, 0, 164), mixOrder(4));

export const caveEOutside = registerMix(n('caveEOutside'),
	mixDrawSeasonal({
		summer: { sprite: sprites.elevatorcaveOutside_outside, dx: 64, dy: -6, palette: 0 },
		autumn: { sprite: sprites.elevatorcaveOutside_outside, dx: 64, dy: -6, palette: 1 },
		winter: { sprite: sprites.elevatorcaveOutside_outsidewinter, dx: 64, dy: -6, palette: 0 },
	}));

export const caveEOutside2 = doodad(n('caveEOutside2'), sprites.elevatorcaveOutside_outside2, 45, 4, 0, mixOrder(2));

export const tombstone3 = doodad(n('tombstone3'), sprites.tombstone_3, 10, 26, 0,
	mixColliderRect(-17, -5, 36, 10));
export const tombstone4 = doodad(n('tombstone4'), sprites.tombstone_4, 6, 36, 0,
	mixColliderRect(-11, -10, 24, 18));
export const tombstone5 = doodad(n('tombstone5'), sprites.tombstone_5, 17, 38, 0,
	mixColliderRect(-24, -5, 50, 10));

export const canada = registerMix(n('canada'), mixAnimation(sprites.afookenleaf, 12, 4, 72));
export const canada2 = registerMix(n('canada2'), mixAnimation(sprites.afookenleaf2, 12, 4, 72));

export const snowflake1 = doodad(n('snowflake1'), sprites.snow_snowflake1, 0, 200, 0, mixFlags(EntityFlags.StaticY));
export const snowflake2 = doodad(n('snowflake2'), sprites.snow_snowflake2, 0, 200, 0, mixFlags(EntityFlags.StaticY));
export const snowflake3 = doodad(n('snowflake3'), sprites.snow_snowflake3, 0, 200, 0, mixFlags(EntityFlags.StaticY));

export const snowflakeGroup1 = doodad(n('snowflake-group1'), sprites.snow_snowflakeGroup1, 0, 200, 0, mixFlags(EntityFlags.StaticY));
// export const snowflakeGroup2 = doodad(n('snowflake-group2'), sprites.snow_snowflakeGroup2, 0, 200, 0, mixFlags(EntityFlags.StaticY));
// export const snowflakeGroup3 = doodad(n('snowflake-group3'), sprites.snow_snowflakeGroup3, 0, 200, 0, mixFlags(EntityFlags.StaticY));

export const deadSpritebotHead = doodad(n('deadSpritebotHead'), sprites.halloween2_spritebothead, 11, 21, 0, mixColliderRect(-18, -10, 40, 11));
export const deadSpritebot1 = doodad(n('deadSpritebot1'), sprites.halloween2_spritebot1, 0, 34, 0, mixColliderRect(-5, -10, 38, 15), mixOrder(1));
export const deadSpritebot2 = doodad(n('deadSpritebot2'), sprites.halloween2_spritebot2, 0, -6, 0);

export const deadHanged1 = doodad(n('deadHanged1'), sprites.deadChar_hangedwinter, -2, 184, 0,
//	mixDrawSeasonal({
//		summer: { sprite: sprites.deadChar_hanged, dx: -2, dy: 184, palette: 0 },
//		autumn: { sprite: sprites.deadChar_hangeddecomppsd, dx: -2, dy: 184, palette: 0 },
//		winter: { sprite: sprites.deadChar_hangedwinter, dx: -2, dy: 184, palette: 0 },
//	}),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const deadHanged1Xmas = doodad(n('deadHanged1Xmas'), sprites.deadChar_hangedwinterxmas, -2, 184, 0, mixFlags(EntityFlags.StaticY), mixOrder(1), mixLightSprite(sprites.hangedwinterxmas_light, WHITE, -2, 184));
export const deadHangedEmpty = doodad(n('deadHangedEmpty'), sprites.deadChar_hangedEmpty, -2, 184, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const deathGripXmas = doodad(n('deathGripXmas'), sprites.xmashat, 3, 20, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));

export const deadHanged2 = doodad(n('deadHanged2'), sprites.deadChar_hanged, -2, 184, 1, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const deadHangedBlood = doodad(n('deadHangedBlood'), sprites.deadChar_hangedblood, -10, 125, 0, mixOrder(2), mixFlags(EntityFlags.StaticY));
export const deadHangedShadow = doodad(n('deadHangedShadow'), sprites.deadChar_hangedshadow, -3, -8, 0, mixFlags(EntityFlags.StaticY));
export const deadHangedInteract = registerMix(n('deadHangedInteract'), mixInteract(-14, 0, 28, 64, 4));

export const deadChar1 = doodad(n('deadChar1'), sprites.deadChar2_dead1, 27, 25, 0, mixColliderRounded(-29, -10, 62, 14, 5));
export const deadChar2 = doodad(n('deadChar2'), sprites.deadChar2_dead2, 26, 23, 0, mixColliderRounded(-16, -11, 42, 14, 5));
export const deadChar3 = doodad(n('deadChar3'), sprites.deadChar2_dead3, 12, 13, 0, mixColliderRounded(-18, -10, 42, 14, 5));
export const drownedChar1 = registerMix(n('drownedChar1'),
	mixAnimation(sprites.drowned, 2, 0, -5), mixFlags(EntityFlags.StaticY), mixColliderRounded(-12, 1, 74, 36, 4, false));
export const drownedChar1Winter = doodad(n('drownedChar1Winter'), sprites.deadChar3_drownedwinter, 0, -5, 0, mixColliderRounded(-12, 1, 74, 36, 4, false));
export const gripPostHall2022 = doodad(n('gripPostHall2022'), sprites.deadChar3_grip2022, 16, 20, 0, mixLightSprite(sprites.light_grip2022, 0x3cfe43ff, 16, 20), mixOrder(1));

export const satana1 = doodad(n('satana1'), sprites.blood$halloween_satana1, 0, -6, 0);
export const satana2 = doodad(n('satana2'), sprites.blood$halloween_satana2, 0, -6, 0);
export const satana3 = doodad(n('satana3'), sprites.blood$halloween_satana3, 0, -6, 0);
export const satana4 = doodad(n('satana4'), sprites.blood$halloween_satana4, 0, -6, 0);
export const satana5 = doodad(n('satana5'), sprites.blood$halloween_satana5, 0, -6, 0);
export const satana6 = doodad(n('satana6'), sprites.blood$halloween_satana6, 0, -6, 0);
export const satana7 = doodad(n('satana7'), sprites.blood$halloween_satana7, 0, -6, 0);

export const bloodFan = doodad(n('bloodFan'), sprites.blood$halloween_fanblood, 0, 59, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const bloodSink = doodad(n('bloodSink'), sprites.blood$halloween_sinkblood, 1, 18, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const bloodStatue = doodad(n('bloodStatue'), sprites.blood$halloween_lunablood, 24, 93, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const bloodStatuelunaFountain = doodad(n('bloodStatuelunaFountain'), sprites.statueluna_circle, 64, 18, 1);
export const skeletonCart = doodad(n('skeletonCart'), sprites.halloween_skeletoncart, 19, 40, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
const halloweenStatueDripFrames = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 5, 6, 0];
export const bloodStatueDrip = registerMix(n('bloodStatueDrip'),
	mixAnimation(sprites.halloween_statueDrip, 10, 22, 64, {
		animations: [halloweenStatueDripFrames],
	}), mixOrder(2));
export const bloodPoster = doodad(n('bloodPoster'), sprites.blood$halloween_posterblood, 0, 62, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const bloodStableDoor = doodad(n('bloodStableDoor'), sprites.blood$halloween_stabledoorblood, 0, 16, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const bloodfloortriangle = doodad(n('bloodfloortriangle'), sprites.blood$floor_triangle, 0, -6, 0);

export const bloodfloorGrip1 = registerMix(n('bloodfloorGrip1'), mixDraw(sprites.blood$floor_grip1, 0, -6, 0), mixLightSprite(sprites.light_grip1, 0x730c10ff, 0, -6));
export const bloodfloorGrip2 = registerMix(n('bloodfloorGrip2'), mixDraw(sprites.blood$floor_grip2, 0, -6, 0), mixLightSprite(sprites.light_grip2, 0x730c10ff, 0, -6));
export const bloodfloorGrip3 = registerMix(n('bloodfloorGrip3'), mixDraw(sprites.blood$floor_grip3, 0, -6, 0), mixLightSprite(sprites.light_grip3, 0x730c10ff, 0, -6));
export const bloodfloorGrip4 = registerMix(n('bloodfloorGrip4'), mixDraw(sprites.blood$floor_grip4, 0, -6, 0), mixLightSprite(sprites.light_grip4, 0x730c10ff, 0, -6));


export const halloweenSan = doodad(n('halloweenSan'), sprites.halloween_san, 8, 63, 0, mixColliderRounded(-10, -5, 22, 8, 3, false));
export const halloweenTrick = doodad(n('halloweenTrick'), sprites.halloween_trick, 4, 12, 0, mixOrder(1));

export const halloweenGhoul = registerMix(n('halloweenGhoul'), mixAnimation(sprites.halloween_ghoul, 6, 18, 57, {lightSprite: sprites.ghoul_light}), mixLight(0xff62e0ff, 7, 35, 76, 75), mixOrder(1));
export const halloweenGhoulFlipped = registerMix(n('halloweenGhoulFlipped'), mixAnimation(sprites.halloween_ghoulFlipped, 6, 18, 57, {lightSprite: sprites.ghoulFlipped_light}), mixLight(0xff62e0ff, -9, 35, 76, 75), mixOrder(1));
export const halloweenWindow = registerMix(n('halloweenWindow'), mixAnimation(sprites.halloween_windowspook, 12, 7, 46, { repeat: false, lightSprite: sprites.windowspook_light }), mixOrder(3));
export const halloweenWindow2 = registerMix(n('halloweenWindow2'), mixAnimation(sprites.halloween_windowspook, 12, 7, 50, { repeat: false, lightSprite: sprites.windowspook_light }), mixOrder(3));
export const halloweenNoteAccident = doodad(n('halloweenNoteAccident'), sprites.halloween2_note, 5, 30, 0, mixInteract(-8, -31, 16, 18, 1), mixOrder(2));
export const deathgripGhost = registerMix(n('deathgripGhost'), mixAnimation(sprites.deathgripGhost, 10, 18, 48, { repeat: false, lightSprite: sprites.light_deathgripGhost }), mixOrder(1));
const deathgripFramesSpawn = [ 0, 1, 2, 3, 4, 5, 6, 7, 8 ];
const deathgripFramesDespawn = [ 8, 7, 6, 5, 4, 3, 2, 1, 0 ]; //despawn and death look the same, intended
const enemyFramesSpawn = [ 0, 1, 2, 3, 4, 5, 6, 7 ];
const enemyFramesDespawn = [ 7, 6, 5, 4, 3, 2, 1, 0 ];
export const deathgripSpawn = registerMix(n('deathgripSpawn'),
	mixAnimation(sprites.deathgrip_spawn, 30, 22, 49, { animations: [deathgripFramesSpawn], repeat: false, lightSprite: sprites.light_deathgrip_spawn }));
export const deathgripDespawn = createMirror(
	registerMix(n('deathgripDespawn'), mixAnimation(sprites.deathgrip_spawn, 30, 22, 49, { animations: [deathgripFramesDespawn], repeat: false, lightSprite: sprites.light_deathgrip_spawn })),
	registerMix(n('deathgripDespawn-m'), mixAnimation(sprites.deathgrip_spawn, 30, 22, 49, { animations: [deathgripFramesDespawn], repeat: false, lightSprite: sprites.light_deathgrip_spawn, flipped: true })),
);

export const npcSpawn = registerMix(n('npcSpawn'),
	mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesSpawn], repeat: false }));
export const npcSpawnBlack = registerMix(n('npcSpawnBlack'),
	mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesSpawn], repeat: false, color:0x000000ff }));
export const npcSpawnGreen = registerMix(n('npcSpawnGreen'),
	mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesSpawn], repeat: false, color:0x377031ff, lightSprite: sprites.light_enemy_spawn }));
export const npcDeathBlood = createMirror(
	registerMix(n('npcDeathBlood'), mixAnimation(sprites.npc_deathBlood, 18, 23, 51, { repeat: false })),
	registerMix(n('npcDeathBlood-m'), mixAnimation(sprites.npc_deathBlood, 18, 23, 51, { repeat: false, flipped: true }))
);
export const npcDeathSnow = createMirror(
	registerMix(n('npcDeathSnow'), mixAnimation(sprites.npc_deathSnow, 13, 14, 46, { repeat: false })),
	registerMix(n('npcDeathSnow-m'), mixAnimation(sprites.npc_deathSnow, 13, 14, 46, { repeat: false, flipped: true }))
);
export const npcDespawn = createMirror(
	registerMix(n('npcDespawn'), mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesDespawn], repeat: false, color:0x000000ff })),
	registerMix(n('npcDespawn-m'), mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesDespawn], repeat: false, color:0x000000ff, flipped: true }))
);
export const npcDespawnGreen = createMirror(
	registerMix(n('npcDespawnGreen'), mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesDespawn], repeat: false, color:0x377031ff, lightSprite: sprites.light_enemy_spawn })),
	registerMix(n('npcDespawnGreen-m'), mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesDespawn], repeat: false, color:0x377031ff, lightSprite: sprites.light_enemy_spawn, flipped: true }))
);

export const bedBunk1Left = doodad(n('bedBunk1Left'), sprites.bed_bunk1left, 38, 34, 0, mixColliderRect(-49, -2, 96, 33));
export const bedBunk2Left = doodad(n('bedBunk2Left'), sprites.bed_bunk2left, 38, 62, 0, mixColliderRect(-49, -28, 96, 33));
export const bedBunk2Right = doodad(n('bedBunk2Right'), sprites.bed_bunk2right, 38, 62, 0, mixColliderRect(-49, -28, 96, 33));

export const cartBody = doodad(n('cartBody'), sprites.cart_body, 57, 38, 0, mixColliderRect(-29, -19, 58, 21));
export const cartBodyBack = doodad(n('cartBodyBack'), sprites.cart_bodyback, 57, 17, 0);
export const cartBodyBuried = registerMix(n('cartBodyBuried'),
	mixDrawSeasonal({
		summer: { sprite: sprites.cart_bodyburied, dx: 25, dy: 29, palette: 0 },
		autumn: { sprite: sprites.cart_bodyburied, dx: 25, dy: 29, palette: 1 },
		winter: { sprite: sprites.cart_bodyburied, dx: 25, dy: 29, palette: 2 },
	}), mixColliderRect(-40, -19, 80, 21));
export const cartWheel = doodad(n('cartWheel'), sprites.cart_wheel, 8, 18, 0, mixColliderRect(-14, -6, 29, 10));
export const cartCover1 = doodad(n('cartCover1'), sprites.cart_cover, 15, 56, 0, mixOrder(1));
export const cartCover2 = doodad(n('cartCover2'), sprites.cart_cover, 15, 56, 1, mixOrder(1));
export const deadGoo = doodad(n('deadGoo'), sprites.goo, 20, -6, 0);

export const jacko75 = doodad(n('jacko75'), sprites.pumpkin_on, 11, 75, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 75), mixOrder(2), mixLight(jackoLightColor, 0, 60, 256, 192));
export const jacko78 = doodad(n('jacko78'), sprites.pumpkin_on, 11, 78, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 78), mixOrder(2), mixLight(jackoLightColor, 0, 63, 256, 192));
export const jacko65 = doodad(n('jacko65'), sprites.pumpkin_on, 11, 65, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 65), mixOrder(2), mixLight(jackoLightColor, 0, 50, 256, 192));
export const jacko27 = doodad(n('jacko27'), sprites.pumpkin_on, 11, 27, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 27), mixOrder(2), mixLight(jackoLightColor, 0, 12, 256, 192));
export const jacko62 = doodad(n('jacko62'), sprites.pumpkin_on, 11, 62, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 62), mixOrder(2), mixLight(jackoLightColor, 0, 47, 256, 192));
export const jacko32 = doodad(n('jacko32'), sprites.pumpkin_on, 11, 32, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 32), mixOrder(2), mixLight(jackoLightColor, 0, 17, 256, 192));
export const jacko90 = doodad(n('jacko90'), sprites.pumpkin_on, 11, 90, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 90), mixOrder(2), mixLight(jackoLightColor, 0, 75, 256, 192));
export const jacko47 = doodad(n('jacko47'), sprites.pumpkin_on, 11, 47, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 47), mixOrder(2), mixLight(jackoLightColor, 0, 32, 256, 192));
export const jacko54 = doodad(n('jacko54'), sprites.pumpkin_on, 11, 54, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 54), mixOrder(2), mixLight(jackoLightColor, 0, 39, 256, 192));

export const signExit = doodad(n('signExit'), sprites.misc5_exit, -27, 65, 0, mixOrder(1));
export const signExitBroken = doodad(n('signExitBroken'), sprites.misc5_exitbroken, 20, -6, 0);

export const shelterStellar = doodad(n('shelterStellar'), sprites.locker_stellar, 22, 64, 1, mixColliderRect(-30, -11, 62, 14));
export const shelterTable = doodad(n('shelterTable'), sprites.table_1metal, 14, 9, 1, mixColliderRect(-18, 4, 37, 23));
export const shelterTableBig = doodad(n('shelterTableBig'), sprites.table_2metal, 24, 10, 1, mixColliderRect(-27, 0, 56, 49));
export const shelterLadder = doodad(n('shelterLadder'), sprites.shelter_ladder, 13, 60, 0);

export const shelterCan1A = doodad(n('shelterCan1A'), sprites.shelter$cans_can1, 0, 63, 0);
export const shelterCan1B = doodad(n('shelterCan1B'), sprites.shelter$cans_can1, 0, 63, 1);
export const shelterCan1C = doodad(n('shelterCan1C'), sprites.shelter$cans_can1, 0, 63, 2);
export const shelterCan2A = doodad(n('shelterCan2A'), sprites.shelter$cans_can2, 0, 63, 0);
export const shelterCan2B = doodad(n('shelterCan2B'), sprites.shelter$cans_can2, 0, 63, 1);
export const shelterCan2C = doodad(n('shelterCan2C'), sprites.shelter$cans_can2, 0, 63, 2);
export const shelterCan3A = doodad(n('shelterCan3A'), sprites.shelter$cans_can3, 0, 67, 0);
export const shelterCan3B = doodad(n('shelterCan3B'), sprites.shelter$cans_can3, 0, 67, 1);
export const shelterCan3C = doodad(n('shelterCan3C'), sprites.shelter$cans_can3, 0, 67, 2);

export const shelterCans1A = doodad(n('shelterCans1A'), sprites.shelter$cans_cans1, 17, 61, 0, mixOrder(1));
export const shelterCans1B = doodad(n('shelterCans1B'), sprites.shelter$cans_cans1, 17, 61, 1, mixOrder(1));
export const shelterCans2A = doodad(n('shelterCans2A'), sprites.shelter$cans_cans2, 17, 41, 0, mixOrder(1));
export const shelterCans2B = doodad(n('shelterCans2B'), sprites.shelter$cans_cans2, 17, 41, 1, mixOrder(1));
export const shelterCans3A = doodad(n('shelterCans3A'), sprites.shelter$cans_cans3, 17, 22, 0, mixOrder(1));
export const shelterCans3B = doodad(n('shelterCans3B'), sprites.shelter$cans_cans3, 17, 22, 1, mixOrder(1));
export const shelterCans4A = doodad(n('shelterCans4A'), sprites.shelter$cans_cans4, 22, 63, 0, mixOrder(1));

export const stableCans1A = doodad(n('stableCans1A'), sprites.shelter$cans_cans1, 17, 61, 2, mixOrder(1));
export const stableCans1B = doodad(n('stableCans1B'), sprites.shelter$cans_cans1Stable1, 17, 61, 0, mixOrder(1));
export const stableCans2A = doodad(n('stableCans2A'), sprites.shelter$cans_cans2, 17, 41, 2, mixOrder(1));
export const stableCans2B = doodad(n('stableCans2B'), sprites.shelter$cans_cans2Stable1, 17, 41, 0, mixOrder(1));
export const stableCans3A = doodad(n('stableCans3A'), sprites.shelter$cans_cans3, 17, 22, 2, mixOrder(1));
export const stableCans3B = doodad(n('stableCans3B'), sprites.shelter$cans_cans3Stable1, 17, 22, 0, mixOrder(1));
export const stableCans4A = doodad(n('stableCans4A'), sprites.shelter$cans_cans4Stable1, 22, 63, 0, mixOrder(1));


export const shelterBooks1 = doodad(n('shelterBooks1'), sprites.shelter$books_books1, 18, 61, 0, mixOrder(1), mixInteract(-17, -60, 35, 13, 2), mixInteractAction(InteractAction.GiveBook));
export const shelterBooks2 = doodad(n('shelterBooks2'), sprites.shelter$books_books2, 17, 41, 0, mixOrder(1), mixInteract(-16, -40, 35, 13, 2), mixInteractAction(InteractAction.GiveBook));
export const shelterBooks3 = doodad(n('shelterBooks3'), sprites.shelter$books_books3, 18, 22, 0, mixOrder(1), mixInteract(-17, -21, 35, 13, 2), mixInteractAction(InteractAction.GiveBook));

export const shelterBunkBed1 = doodad(n('shelterBunkBed1'), sprites.bed_bunk2left, 38, 62, 1, mixColliderRect(-51, -28, 100, 33));
export const shelterBunkBed2 = doodad(n('shelterBunkBed2'), sprites.bed_bunk2right, 38, 62, 1, mixColliderRect(-51, -28, 100, 33));

export const shelterNeon = registerMix(n('shelterNeon'),
	mixDraw(sprites.neon_1, 14, 67),
	mixLightSprite(sprites.light_neon_1, WHITE, 13, 66),
	mixLight(neonLight, 0, -30, 500, 300), mixOrder(2));

export const shelterSofaLeft = doodad(n('shelterSofaLeft'), sprites.sofa$sofaseat_sofaseatLeft, 0, 3, 1);
export const shelterSofaRight = doodad(n('shelterSofaRight'), sprites.sofa$sofaseat_sofaseatRight, 0, 3, 1);
export const shelterSofaBack = doodad(n('shelterSofaBack'), sprites.sofa$sofaseat_sofaseatBack, 3, 90, 1, mixColliderRect(-7, -62, 20, 64, true));
export const shelterSofaFront = doodad(n('shelterSofaFront'), sprites.sofa$sofaseat_sofaseat2, 18, 39, 1, mixColliderRect(-25, -15, 85, 15, true));
export const shelterSofaBehind = doodad(n('shelterSofaBehind'), sprites.sofa$sofaseat_sofaseat3, 18, 20, 1, mixColliderRect(-25, -15, 85, 28, true));

export const shelterPainting = doodad(n('shelterPainting'), sprites.shelter_painting, 0, 44, 0, mixOrder(3));
export const shelterFlag = doodad(n('shelterFlag'), sprites.eqflag, 0, 40, 0, mixOrder(3));
export const shelterFlagTall = doodad(n('shelterFlagTall'), sprites.eqflag, 0, 46, 0, mixOrder(1));
export const shelterBookonbed = doodad(n('shelterBookonbed'), sprites.shelter_bookonbed, 6, 57, 0, mixInteract(-6, -56, 11, 11, 3), mixOrder(3));

export const snowElevator1 = doodad(n('snowElevator1'), sprites.snow_1, 0, 125, 0, mixOrder(3));
export const snowElevator2 = doodad(n('snowElevator2'), sprites.snow_3, 0, 76, 0, mixOrder(3));
export const snowTower1 = doodad(n('snowTower1'), sprites.snow_1, 0, 93, 0, mixOrder(3));
export const snowTower2 = doodad(n('snowTower2'), sprites.snow_3, 0, 63, 0, mixOrder(3));
export const snowTower3 = doodad(n('snowTower3'), sprites.snow_5, 0, 116, 0, mixOrder(3));
export const snowTower4 = doodad(n('snowTower4'), sprites.snow_4, 0, 89, 0, mixOrder(3));
export const snowBenchtable1 = doodad(n('snowBenchtable1'), sprites.snow_1, 0, 42, 0, mixOrder(3));
export const snowBenchtable2 = doodad(n('snowBenchtable2'), sprites.snow_3, 0, 14, 0, mixOrder(3));
export const snowSaloon1 = doodad(n('snowSaloon1'), sprites.snow_5, 0, 164, 0, mixOrder(3));
export const snowSaloon2 = doodad(n('snowSaloon2'), sprites.snow_3, 0, 98, 0, mixOrder(3));
export const snowSaloon3 = doodad(n('snowSaloon3'), sprites.snow_4, 0, 136, 0, mixOrder(3));
export const snowGuardpost1 = doodad(n('snowGuardpost1'), sprites.snow_5, 0, 115, 0, mixOrder(2));
export const snowGuardpost2 = doodad(n('snowGuardpost2'), sprites.snow_6, 0, 91, 0, mixOrder(2));
export const snowRoadblock = doodad(n('snowRoadblock'), sprites.snow_2, 0, 17, 0, mixOrder(1));
export const snowBarrel = doodad(n('snowBarrel'), sprites.snow_6, 9, 39, 0, mixOrder(1));
export const snowBench = doodad(n('snowBench'), sprites.snow_6, 0, 4, 0, mixOrder(1));
export const snowRock = doodad(n('snowRock'), sprites.snow_6, 8, 19, 0, mixOrder(1));
export const snowGraveyard1 = doodad(n('snowGraveyard1'), sprites.snow_7, 0, 71, 0, mixOrder(2));
export const snowGraveyard2 = doodad(n('snowGraveyard2'), sprites.snow_8, 0, 66, 0, mixOrder(2));
export const snowGraveyard3 = doodad(n('snowGraveyard3'), sprites.snow_9, -2, 68, 0, mixOrder(2));
export const snowTomb = doodad(n('snowTomb'), sprites.snow_9, 7, 21, 0, mixOrder(2));
export const snowStump = doodad(n('snowStump'), sprites.snow_9, 0, 13, 0, mixOrder(2));

export const saloonCabinetHigh = doodad(n('saloonCabinetHigh'), sprites.saloon_cabinet, 16, 63, 0, mixColliderRect(-22, -8, 45, 21));

const colcol = mixColliderRect(-5, -10, 27, 14);
const colhor = mixColliderRect(-5+16, -10, 62, 14);
export const columnColumn1 = doodad(n('columnColumn1'), sprites.stone_wall_column1, 0, 66, 0, colcol, mixOrder(1));
export const columnColumn2 = doodad(n('columnColumn2'), sprites.stone_wall_column2, 0, 66, 0, colcol, mixOrder(1));
export const columnColumn3 = doodad(n('columnColumn3'), sprites.stone_wall_column3, 0, 66, 0, colcol, mixOrder(1));
export const columnH1 = doodad(n('columnH1'), sprites.stone_wall_columnH1, -16, 61, 0, colhor);
export const columnH2 = doodad(n('columnH2'), sprites.stone_wall_columnH2, -16, 61, 0, colhor);
export const columnH3 = doodad(n('columnH3'), sprites.stone_wall_columnH3, -16, 61, 0, colhor);
export const columnV = doodad(n('columnV'), sprites.stone_wall_columnV, -1, 95, 0, mixColliderRect(-5, -44, 27, 44 ));

export const shelterEntrance = registerMix(n('shelterEntrance'),
	mixDrawSeasonal({
		summer: { sprite: sprites.shelter_shelterentrance, dx: 0, dy: -1, palette: 0 },
		winter: { sprite: sprites.shelter_shelterentrance, dx: 0, dy: -1, palette: 1 },
	}),
	mixFlags(EntityFlags.StaticY));

export const enum ravenAnimation {
	ravenleft = 0,
	ravenTurnRight,
	ravenRight,
	ravenTurnLeft,
}
const ravenleft = [0];
const ravenTurnRight = [0, 1, 2, 3, ...array(10, 3)];
const ravenRight = [3];
const ravenTurnLeft = [3, 2, 1, 0, ...array(10, 0)];

export const ravenZ = registerMix(n('ravenZ'),
	mixAnimation(sprites.raven, 8, 9, 51, {
		lightSprite: sprites.raven_light,
		animations: [ravenleft, ravenTurnRight, ravenRight, ravenTurnLeft]}),
	mixFlags(EntityFlags.Critter), mixOrder(1));

export const ravenSaloon = registerMix(n('ravenSaloon'),
	mixAnimation(sprites.raven, 8, 9, 164, {
		lightSprite: sprites.raven_light,
		animations: [ravenleft, ravenTurnRight, ravenRight, ravenTurnLeft]}),
	mixFlags(EntityFlags.Critter), mixOrder(1));

export const ravenSaloonXmas = registerMix(n('ravenSaloonXmas'),
	mixAnimation(sprites.ravenXmas, 9, 10, 169, {
		lightSprite: sprites.ravenXmas_light,
		animations: [ravenleft, ravenTurnRight, ravenRight, ravenTurnLeft]}),
	mixFlags(EntityFlags.Critter), mixOrder(1));

export const lightsourceCrate1 = registerMix(n('lightsourceCrate1'),
	mixDraw(sprites.lightsources_crate1, 20, 49),
	mixLightSprite(sprites.light_crate1, WHITE, 20, 49),
	mixFlags(EntityFlags.StaticY), mixOrder(2));

export const lightsourceCrate2 = registerMix(n('lightsourceCrate2'),
	mixDraw(sprites.lightsources_crate2, 0, -6),
	mixLightSprite(sprites.light_crate2, WHITE, -3, -7),
	mixFlags(EntityFlags.StaticY));

export const lightsourceToyTrader1 = registerMix(n('lightsourceToyTrader1'),
	mixDraw(sprites.lightsources_crate1, 0, 72),
	mixLightSprite(sprites.light_crate1, WHITE, 0, 72),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const lightsourceToyTrader2 = registerMix(n('lightsourceToyTrader2'),
	mixDraw(sprites.lightsources_toytrader1, 0, 66),
	mixLightSprite(sprites.light_toytrader1, WHITE, 0, 66),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const lightsourceToyTrader3 = registerMix(n('lightsourceToyTrader3'),
	mixDraw(sprites.lightsources_toytrader2, 0, 35),
	mixLightSprite(sprites.light_toytrader2, WHITE, 0, 35),
	mixFlags(EntityFlags.StaticY), mixOrder(1));

const coppercapsTreeFrames = [0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const lightXmasCoppercapsTree: AnimatedRenderable1 = { frames: sprites.light_xmas_coppercapsTree.frames };
export const lightsourceCopperCapsTree = registerMix(n('lightsourceCopperCapsTree'),
	mixAnimation(sprites.lightsources_coppercapsTree, 6, 0, 40, { lightSprite: lightXmasCoppercapsTree, animations: [coppercapsTreeFrames] }), mixOrder(1));
export const lightsourceCopperCaps = registerMix(n('lightsourceCopperCaps'),
	mixDraw(sprites.lightsources_coppercaps, 0, 65),
	mixLightSprite(sprites.light_xmas_coppercaps, WHITE, 0, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const lightsourceNitro1 = registerMix(n('lightsourceNitro1'),
	mixDraw(sprites.lightsources_nitro1, 0, 65),
	mixLightSprite(sprites.light_xmas_nitro1, WHITE, 0, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(4));
export const lightsourceNitro2 = registerMix(n('lightsourceNitro2'),
	mixDraw(sprites.lightsources_nitro2, 0, 50),
	mixLightSprite(sprites.light_xmas_nitro2, WHITE, 0, 50),
	mixFlags(EntityFlags.StaticY), mixOrder(2));
export const lightsourceNitro3 = registerMix(n('lightsourceNitro3'),
	mixDraw(sprites.lightsources_nitro3, 0, -6),
	mixLightSprite(sprites.light_xmas_nitro3, WHITE, 0, -6),
	mixFlags(EntityFlags.StaticY));

export const chipper = doodad(n('chipper'), sprites.misc6_chipper, 13, 47, 0, mixColliderRect(-27, -12, 100, 25));
export const bloodchipper = doodad(n('bloodchipper'), sprites.blood$floor_huge, 0, -6, 0);

export const toytraderToy1 = doodad(n('toytraderToy1'), sprites.toy1, 4, 48, 0, mixOrder(2));
export const toytraderToy2 = doodad(n('toytraderToy2'), sprites.toy2, 4, 31, 0, mixOrder(1));
export const toytraderToy3 = doodad(n('toytraderToy3'), sprites.toy3, 3, 10, 0, mixOrder(1));

export const pinexmas = doodad(n('pinexmas'), sprites.xmastree, 68, 179, 0, mixCover(-55, -166, 106, 150), mixColliderRounded(-77, -45, 155, 46, 7), mixLightSprite(sprites.xmastree_lights, 0xecd370ff, 68, 179));
export const pinexmasstump = doodad(n('pinexmasstump'), sprites.xmastreestump, 17, 5, 0);

const xmasTreeTinyCollider = mixColliderRounded(-15, -5, 27, 13, 5);
export const xmasTreeTiny1 = doodad(n('xmasTreeTiny1'), sprites.xmasTreeTiny_1, 11, 40, 0, xmasTreeTinyCollider);
export const xmasTreeTiny2 = doodad(n('xmasTreeTiny2'), sprites.xmasTreeTiny_1, 11, 40, 1, xmasTreeTinyCollider);
export const xmasTreeTiny3 = doodad(n('xmasTreeTiny3'), sprites.xmasTreeTiny_1, 11, 40, 2, xmasTreeTinyCollider);
export const xmasDeadRanger = doodad(n('xmasDeadRanger'), sprites.xmas_deadguy, 49, 32, 0, mixFlags(EntityFlags.StaticY), mixColliderRounded(-52, -8, 61, 16, 5));

export const xmasPingPongGifts = doodad(n('xmasPingPongGifts'), sprites.xmas_PingPongGifts, 20, 17, 0,
	mixInteract(-23, -9, 48, 57, 2),
	mixFlags(EntityFlags.Interactive), mixOrder(1),
	mixLightSprite(sprites.light_xmas_PingPongGifts, WHITE, 20, 17));
export const xmasPingPongGiftsSign = doodad(n('xmasPingPongGiftsSign'), sprites.xmas_PingPongGiftsSign, 8, 42, 0,
	mixLightSprite(sprites.light_xmas_PingPongGiftsSign, WHITE, 8, 42));

export const testmap = doodad(n('testmap'),   sprites.dev_testmap, 44, 124, 0, mixLightSprite(sprites.testmap_lights, WHITE, 44, 124), mixLight(0x916a32ff, 0, 0, 384, 288), mixOrder(5));

//export const sewersManholeLight = registerMix(n('sewersManholeLight'),
//mixLightSprite(sprites.light_sewerhole, 0xffffd2ff, 0, -6));
//export const tiletransp1 = doodad(n('tiletransp1'), sprites.dev_tiletransp1, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp2 = doodad(n('tiletransp2'), sprites.dev_tiletransp2, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp3 = doodad(n('tiletransp3'), sprites.dev_tiletransp3, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp4 = doodad(n('tiletransp4'), sprites.dev_tiletransp4, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp5 = doodad(n('tiletransp5'), sprites.dev_tiletransp5, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp6 = doodad(n('tiletransp6'), sprites.dev_tiletransp6, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp7 = doodad(n('tiletransp7'), sprites.dev_tiletransp7, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp8 = doodad(n('tiletransp8'), sprites.dev_tiletransp8, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp9 = doodad(n('tiletransp9'), sprites.dev_tiletransp9, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));
//export const tiletransp10 = doodad(n('tiletransp10'), sprites.dev_tiletransp10, 0, 24 * 5, 0, mixFlags(EntityFlags.StaticY));


export const torchHeldUnlit = collectable(n('torchHeldUnlit'), sprites.testing3_torchheld, 0, mixPickable(24, 43));
export const torchHeldLit = registerMix(n('torchHeldLit'), mixPickable(11, 27), mixAnimation(sprites.torchheldfire, 8, 0, 0, {lightSprite: sprites.torchheld_light}), mixLight(0x916a32ff, 0, 10, 384, 288));

export const utilityshadownight = registerMix(n('utilityshadownight'), mixDrawShadow(sprites.utility_nightshadow, 0, -6), mixFlags(EntityFlags.Decal | EntityFlags.StaticY), mixOrder(1));

export const retrotv = doodad(n('retrotv'), sprites.retro_tv2, 17, 32, 0, mixColliderRect(-20, -3, 40, 5));

const lampaCollider = mixColliderRect(-8, -4, 16, 8);
export const retrolampaonA = doodad(n('retrolampaonA'), sprites.retro_lamp, 7, 30, 1, mixLight(0x4ea1c320, 0, 15, 125, 160), lampaCollider);
export const retrolampaoffA = doodad(n('retrolampaoffA'), sprites.retro_lamp, 7, 30, 0, lampaCollider);
export const retrolampaonB = doodad(n('retrolampaonB'), sprites.retro_lamp, 7, 30, 3, mixLight(0xcda12720, 0, 15, 125, 160), lampaCollider);
export const retrolampaoffB = doodad(n('retrolampaoffB'), sprites.retro_lamp, 7, 30, 2, lampaCollider);

export const housedoor1test = doodad(n('housedoor1test'), sprites.housedoor_1, 0, 64, 0, mixInteract(1, -63, 30, 62, 2));
export const key1test = collectable(n('key1test'), sprites.testing3_keytest, 0, mixPickable(28, 43));

export const flash = doodad(n('flash'),
	sprites.testing6_flashlight, 5, 0, 0,
	mixPickable(29, 40),
	mixLight(0x916a32ff, 0, 0, 384, 288),
	mixLightSprite(sprites.flash, 0x656565ff, 0, 0));

export const radx = collectable(n('radx'), sprites.testing5_radx, 0, mixPickable(30, 47));
export const radaway = collectable(n('radaway'), sprites.testing5_radaway, 0, mixPickable(31, 52));
export const jet = collectable(n('jet'), sprites.testing5_jet, 0, mixPickable(30, 42));
export const buffout = collectable(n('buffout'), sprites.testing5_buffout, 0, mixPickable(30, 47));

export const terminal2Green = doodad(n('terminal2Green'), sprites.terminal_green, 0, 51, 0, mixColliderRect(-7, -6, 37, 14), mixOrder(1));

export const testvisor1 = collectable(n('testvisor1'), sprites.testing6_visor1, 0, mixPickable(32, 43));
export const testvisor2 = collectable(n('testvisor2'), sprites.testing6_visor2, 0, mixPickable(32, 45));

export const chems = doodad(n('chems'), sprites.chems, 16, 66, 0);

export const movecart = doodad(n('movecart'), sprites.misc4_cart, 28, 25, 0, mixColliderRect(-37, -13, 71, 17));
export const movecartBlood = doodad(n('movecartBlood'), sprites.misc4_cartblood, 10, 25, 0, mixOrder(1));

export const barberPole = doodad(n('barberPole'), sprites.wood_barberPole, 2, 23, 0, mixOrder(1), mixColliderRect(-6, -4, 13, 9, false));
export const barberWireH = doodad(n('barberWireH'), sprites.misc4_barberH, 48, 21, 0, mixColliderRect(-48, -4, 96, 9, false));
export const barberWireV = doodad(n('barberWireV'), sprites.misc4_barberV, 1, 16, 0, mixColliderRect(-6, -4, 13, 69, false), mixOrder(2));

export const buildingCafe = doodad(n('buildingCafe'), sprites.building_cafe_cafe, 124, 208, 0);
export const buildingCafeNaves = doodad(n('buildingCafeNaves'), sprites.building_cafe_naves, 102, 98, 0, mixOrder(1));
export const buildingCafeMenu = doodad(n('buildingCafeMenu'), sprites.misc2_cafemenu, 16, 33, 0, mixColliderRounded(-25, -16, 54, 18, 2));

export const peach = collectable(n('peach'), sprites.testing3_peach, 1, applePickable);

export const protonaxe = doodad(n('protonaxe'), sprites.testing_protonaxe, 0, 0, 0, mixPickable(-27, 36));

export const test4table = doodad(n('test4table'), sprites.testing4_table, 33, 45, 0, mixColliderRect(-42, -28, 82, 32));
export const test4table2 = doodad(n('test4table2'), sprites.testing4_table2, 17, 34, 0, mixColliderRect(-26, -19, 55, 22));
export const test4laundry = doodad(n('test4laundry'), sprites.testing4_laundry, 13, 41, 0, mixColliderRect(-26, -19, 55, 22));

export const woodenfencediagonal1 = doodad(n('woodenfencediagonal1'), sprites.wooden_fence_diagonal1, 2, 37, 0, mixOrder(1));
export const woodenfencediagonal2 = doodad(n('woodenfencediagonal2'), sprites.wooden_fence_diagonal2, -3, 37, 0, mixOrder(1),
	mixColliders(
		...taperColliderSE(-16+12, -12-24, 32, 24, cliffTall),
		...taperColliderNW(-16+12, 12-24, 32, 24, cliffTall),
	));

export const pipebomb = collectable(n('pipebomb'), sprites.testing3_pipebomb, 0, mixPickable(28, 44));
export const afksign = collectable(n('afksign'), sprites.testing3_afksign, 0, mixPickable(27, 71));

export const black = doodad(n('black'), sprites.black, 0, 0, 0, mixColliderRect(0, 0, 1 * tileWidth, 1 * tileHeight, false, true));
export const center = doodad(n('center'), sprites.dev_center, 0, -32, 0);

export const superlight = doodad(n('superlight'), sprites.dev_lamp, 4, 4, 0, mixLight(0xffffffff, 0, 0, 2222, 2222), mixPickable(26, 38));

export const saloonLightInsideBig = registerMix(n('saloonLightInsideBig'), mixLight(0x584326ff, 0, 0, 1000, 1000));
export const saloonLightInsideRound = registerMix(n('saloonLightInsideRound'), mixLight(0x614e23ff, -23, -16, 368, 264));
export const saloonLightInsideSquare = registerMix(n('saloonLightInsideSquare'), mixLight(0x614e23ff, -29, -31, 464, 496));

export const sickle = collectable(n('sickle'), sprites.wepmel$sharp_serp, 0, mixPickable(26, 45));
// Robot NPC
export const npcRobot = doodad(n('npcRobot'), sprites.npc_robot, 15, 36, 0, mixOrder(2));
const npcRobotVisorFrames = [0, 1, 2, 1];
const npcRobotVisorLight: AnimatedRenderable1 = { frames: sprites.npc_robot_visor_light.frames, };
const npcRobotPixel: AnimatedRenderable1 = { frames: sprites.pixel_light.frames, };
export const npcRobotVisor = registerMix(n('npcRobotVisor'), mixAnimation(sprites.npc_robot_visor, 4, 14, 41, { lightSprite: npcRobotVisorLight, animations: [npcRobotVisorFrames] }), mixOrder(3));
export const npcRobotGreen = registerMix(n('npcRobotGreen'), mixAnimation(sprites.npc_robot_pixelgreen, 1.2, 1, 30, {lightSprite: npcRobotPixel}), mixOrder(3));
export const npcRobotRed = registerMix(n('npcRobotRed'), mixAnimation(sprites.npc_robot_pixelred, 1, 1, 32, {lightSprite: npcRobotPixel}), mixOrder(3));
// robot end

export const sandbags1 = doodad(n('sandbags1'), sprites.sandbags_1, 42, 25, 0, mixColliderRect(-41, -6, 88, 7));

export const jailSink = doodad(n('jailSink'), sprites.jail_sink, 0, 26, 0);
export const jailBed = doodad(n('jailBed'), sprites.jail_bed, 30, 10, 0, mixOrder(1));
export const jailBedSide1	 = doodad(n('jailBedSide1'), sprites.jail_bedside1, 34, 65 - 31, 0, mixOrder(1), mixColliderRect(-36, -22, 10, 38));
export const jailBedSide2 = doodad(n('jailBedSide2'), sprites.jail_bedside2, -30, 65 - 31, 0, mixOrder(1), mixColliderRect(27, -22, 10, 38));
export const jailDoor = doodad(n('jailDoor'), sprites.jail_door, -6, 52, 0, mixOrder(1));
export const jailDoorway = doodad(n('jailDoorway'), sprites.jail_doorway, 0, 66, 0, mixOrder(1));
export const jailBarsWall = doodad(n('jailBarsWall'), sprites.jail_barswall, 53, 73, 0, mixOrder(1),
	mixColliders(
		collider(-52, -7, 82, 16),
		collider(60, -7, 39, 16)
	));
export const jailBarsWallLong = doodad(n('jailBarsWallLong'), sprites.jail_barswalllong, 53, 73, 0, mixOrder(1),
	mixColliders(
		collider(-52, -7, 112, 16),
		collider(90, -7, 41, 16)
	));
export const jailBarsDoor = doodad(n('jailBarsDoor'), sprites.jail_barsdoor, 22, 53, 0, mixOrder(2), mixColliderRect(-26, -7, 50, 16));

export const jailDoorwayWall = doodad(n('jailDoorwayWall'), sprites.jail_doorwaywall, 0, 81, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough),
	mixColliders(
		collider(0, -6, 16, 6),
		collider(52, -6, 16, 6),
	));
export const jailDoorwayWall2 = doodad(n('jailDoorwayWall2'), sprites.jail_doorwaywall2, 0, 81, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough),
	mixColliders(
		collider(0, -6, 16, 6),
		collider(52, -6, 16, 6),
	));
export const jailHoleBig = doodad(n('jailHoleBig'), sprites.jail_hole, 0, 81, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough),
	mixColliders(
		collider(0, -6, 48, 6),
		collider(76, -6, 24, 6),
	));


export const jailWindowWall = doodad(n('jailWindowWall'), sprites.jail_windowwall, 0, 81, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough), mixColliderRect(0, -6, 66, 6));
export const jailWindow = doodad(n('jailWindow'), sprites.jail_window, -2, 55, 0, mixOrder(1));

export const jailBarsWallUnder = doodad(n('jailBarsWallUnder'), sprites.jail_barswallunder, 0, -6, 0);
export const jailBarsWallLongUnder = doodad(n('jailBarsWallLongUnder'), sprites.jail_barswalllongunder, 0, -6, 0);

export const farmbarnFront = doodad(n('farmbarnFront'), sprites.building_farmbarn_front, 84, 146, 0, mixFlags(EntityFlags.SeeThrough));
export const farmbarnRoof1 = doodad(n('farmbarnRoof1'), sprites.building_farmbarn_roof1, 40, 133, 0, mixFlags(EntityFlags.SeeThrough));
export const farmbarnRoof2 = doodad(n('farmbarnRoof2'), sprites.building_farmbarn_roof2, 91, 164, 0, mixFlags(EntityFlags.SeeThrough));
export const farmbarnRoof3 = doodad(n('farmbarnRoof3'), sprites.building_farmbarn_roof3, 91, 137, 0, mixFlags(EntityFlags.SeeThrough));
export const farmbarnRoof4 = doodad(n('farmbarnRoof4'), sprites.building_farmbarn_roof4, 91, 144, 0, mixFlags(EntityFlags.SeeThrough));
export const farmbarnRoof5 = doodad(n('farmbarnRoof5'), sprites.building_farmbarn_roof5, -7, 144, 0, mixFlags(EntityFlags.SeeThrough));

export const farmhouseHouse = doodad(n('farmhouseHouse'), sprites.building_farmhouse_house, 109, 226, 0);
export const farmhouseHouseRoof = doodad(n('farmhouseHouseRoof'), sprites.building_farmhouse_houseRoof, 109, 228, 0);
export const farmhouseHousePipe = doodad(n('farmhouseHousePipe'), sprites.building_farmhouse_housePipe, 7, 116, 0, mixColliderRect(-8, -24, 22, 30, true, false));
export const farmhouseKryltso = doodad(n('farmhouseKryltso'), sprites.building_farmhouse_kryltso, 51, -6, 0);
export const farmhouseKryltsoRoof = doodad(n('farmhouseKryltsoRoof'), sprites.building_farmhouse_kryltsoRoof, 42, 142, 0,
	mixColliderRect(-46, -82, 68, 87), modifyCollidersToNoneFlyable());
export const farmhouseKryltsoPerila = doodad(n('farmhouseKryltsoPerila'), sprites.building_farmhouse_kryltsoPerila, 42, 46, 0,
	mixColliders(
		collider(-46, -10, 40, 18, true, true),
		collider(8, -10, 56, 18, true, true),
		collider(22, -90, 42, 82, true, true),
		collider(-46, -90, 68, 8, true, true),
		collider(8, 8, 56, 18, false, true)
	)
);

export const snowpatch1 = doodad(n('snowpatch1'), sprites.snowpatch_1, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch2 = doodad(n('snowpatch2'), sprites.snowpatch_2, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch3 = doodad(n('snowpatch3'), sprites.snowpatch_3, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch4a = doodad(n('snowpatch4a'), sprites.snowpatch_4a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch4b = doodad(n('snowpatch4b'), sprites.snowpatch_4b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch5 = doodad(n('snowpatch5'), sprites.snowpatch_5, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch6a = doodad(n('snowpatch6a'), sprites.snowpatch_6a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch6b = doodad(n('snowpatch6b'), sprites.snowpatch_6b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch7a = doodad(n('snowpatch7a'), sprites.snowpatch_7a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch7b = doodad(n('snowpatch7b'), sprites.snowpatch_7b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch7c = doodad(n('snowpatch7c'), sprites.snowpatch_7c, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch8a = doodad(n('snowpatch8a'), sprites.snowpatch_8a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch8b = doodad(n('snowpatch8b'), sprites.snowpatch_8b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch9a = doodad(n('snowpatch9a'), sprites.snowpatch_9a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch9b = doodad(n('snowpatch9b'), sprites.snowpatch_9b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch10a = doodad(n('snowpatch10a'), sprites.snowpatch_10a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch10b = doodad(n('snowpatch10b'), sprites.snowpatch_10b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch10c = doodad(n('snowpatch10c'), sprites.snowpatch_10c, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));

export const gunsmithGunrack = doodad(n('gunsmithGunrack'), sprites.gunsmith_gunrack, 0, 63, 0, mixOrder(2));
export const gunsmithGunsign = doodad(n('gunsmithGunsign'), sprites.gunsmith_gunssign, 7, 50, 0, mixColliderRect(-18, -6, 92, 12));
export const gunsmithRifle = doodad(n('gunsmithRifle'), sprites.gunsmith_rifle, 20, 5, 0, mixOrder(1));
export const gunsmithMess = doodad(n('gunsmithMess'), sprites.gunsmith_mess, 15, 28, 0, mixColliderRect(0, 7, 15, 5), mixOrder(2));

export const spritebotDead1 = registerMix(n('spritebotDead1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.deadChar3_spritebotdead1, dx: 15, dy: 11, palette: 0 },
		winter: { palette: 1 },
	}), mixColliderRounded(-15, 0, 26, 8, 2));
export const spritebotDead2 = doodad(n('spritebotDead2'), sprites.deadChar3_spritebotdead2, 22, -6, 0);

export const barracks1 = doodad(n('barracks1'), sprites.guardposthouse_house1, 74, 150, 0);
export const barracks2 = doodad(n('barracks2'), sprites.guardposthouse_house2, 74, 100, 0);
export const stopSignStanding = doodad(n('stopSignStanding'), sprites.wepmel$decorations_stopsignStanding, 9, 57, 0, mixColliderRounded(-12, -4, 28, 10, 4));

export const erTech1 = doodad(n('erTech1'), sprites.stable2_stableTech1, 0, 68, 0, mixColliderRect(-6, -42, 40, 48));
export const erTech2 = doodad(n('erTech2'), sprites.stable2_stableTech2, 0, 68, 0, mixColliderRect(-6, -42, 36, 48));
export const erTech3 = doodad(n('erTech3'), sprites.stable2_stableTech3, 0, 68, 0, mixColliderRect(-6, -42, 36, 48));
export const erTech4 = doodad(n('erTech4'), sprites.stable2_stableTech4, 0, 63, 0, mixColliderRect(-6, -42, 40, 48));
export const erTech5 = doodad(n('erTech5'), sprites.stable2_stableTech5, 40, 38, 0, mixColliderRect(-46, -28, 92, 32));
export const erTech6 = doodad(n('erTech6'), sprites.stable2_stableTech6, 0, 63, 0, mixColliderRect(-6, -42, 40, 48));

export const ihatecornsyrup = doodad(n('ihatecornsyrup'), sprites.epic, 24, 36, 0, mixColliderRect(-32, -4, 68, 15), mixInteract(-21, -29, 45, 35, 10), mixLight(0xffffffff, 0, 0, 200, 150));

export const stableSchoolBoard = doodad(n('stableSchoolBoard'), sprites.stableSchool_board, 0, 65, 0, mixOrder(1), mixColliderRect(-1, 0, 99, 7));
export const stableSchoolCarpet = doodad(n('stableSchoolCarpet'), sprites.stableSchool_carpet, 72, -6, 0);
export const stableSchoolSit = doodad(n('stableSchoolSit'), sprites.stableSchool_sit, 11, 2, 0);

//toys
export const toysCubes = doodad(n('toysCubes'), sprites.toys_cubes, 18, 22, 0, mixColliderRect(-22, -3, 52, 12));
export const toysBall = doodad(n('toysBall'), sprites.toys_ball, 7, 13, 0, mixColliderRounded(-15, -3, 30, 8, 5));
export const toysBlocks = doodad(n('toysBlocks'), sprites.toys_blocks, 18, 19, 0, mixColliderRect(-18, -2, 37, 10));
export const toysBear = doodad(n('toysBear'), sprites.toys_bear, 8, 13, 0);
export const toysXylophone = doodad(n('toysXylophone'), sprites.toys_xylophone, 9, -6, 0);
export const toysDrum = doodad(n('toysDrum'), sprites.toys_drum, 10, 4, 0);
export const toysDrumsticks = doodad(n('toysDrumsticks'), sprites.toys_drumsticks, 8, -6, 0);
export const toysDuck = doodad(n('toysDuck'), sprites.toys_duck, 7, 17, 0, mixColliderRounded(-8, -3, 18, 8, 5), mixOrder(1));
export const toysDuckLine = doodad(n('toysDuckLine'), sprites.toys_duckLine, 0, -6, 0);

export const toysAlphabet = doodad(n('toysAlphabet'), sprites.toys_alphabet, 2, 60, 0, mixOrder(1));
export const toysEasel = doodad(n('toysEasel'), sprites.toys_easel, 13, 47, 0);
export const toysEaselCollider = registerMix(n('toysEaselCollider'), mixColliders( ...taperColliderNW(-20, 3, 50, 15)));
export const toysPalette = doodad(n('toysPalette'), sprites.toys_palette, 0, -6, 0);
export const toysPosters = doodad(n('toysPosters'), sprites.toys_posters, -1, 49, 0, mixOrder(1));
export const toysBox = doodad(n('toysBox'), sprites.toys_toysBox, 10, 8, 0, mixColliderRect(-15, 0, 30, 13));
export const toysCabinet1 = doodad(n('toysCabinet1'), sprites.toys_toysCabinet, 44, 67, 0, mixColliderRect(-55, -7, 110, 11));
export const toysCabinet2 = registerMix(n('toysCabinet2'), mixDrawShadow(sprites.toys_shadow_toysCabinet, 40, 49), mixOrder(1));


export const stableLabCabinet = doodad(n('stableLabCabinet'), sprites.stableLab_cabinet, 0, 41, 0, mixColliderRect(-6, 0, 88, 12));
export const stableLabCabinetHanging = doodad(n('stableLabCabinetHanging'), sprites.stableLab_cabinethanging,  0, 56, 0, mixColliderRect(-6, 0, 67, 13), mixOrder(1));
export const stableLabGoggles = doodad(n('stableLabGoggles'), sprites.stableLab_goggles, 0, 7, 0, mixOrder(1));
export const stableLabMachine1 = doodad(n('stableLabMachine1'), sprites.stableLab_machine1, 0, 62, 0, mixColliderRect(-8, -1, 62, 14), mixOrder(1));
export const stableLabMachine2 = doodad(n('stableLabMachine2'), sprites.stableLab_machine2, 0, 36, 0, mixColliderRect(-8, -1, 81, 21), mixOrder(1));
export const stableLabPencil = doodad(n('stableLabPencil'), sprites.stableLab_pencil, 0, 0, 0, mixOrder(1));
export const stableLabPencil2 = doodad(n('stableLabPencil2'), sprites.stableLab_pencil, 0, 8, 0, mixOrder(1));
export const stableLabShelf = doodad(n('stableLabShelf'), sprites.stableLab_shelf, 0, 41, 0, mixColliderRect(-6, 0, 67, 8));
export const stableLabTable = doodad(n('stableLabTable'), sprites.stableLab_table, 0, 12, 0, mixColliderRect(-8, 2, 95, 38));
export const stableLabTable2 = doodad(n('stableLabTable2'), sprites.stableLab_table2, 0, 12, 0, mixColliderRect(-8, 2, 57, 62));
export const stableLabWhiteboard = doodad(n('stableLabWhiteboard'), sprites.stableLab_whiteboard, 52, 72, 0, mixColliderRect(-64, -3, 129, 17));
export const stableLabGorelka = doodad(n('stableLabGorelka'), sprites.stableLab_gorelka, 0, 0, 0, mixOrder(1));
export const stableLabPotionMixing = doodad(n('stableLabPotionMixing'), sprites.potions$decor_potionsMixing, 0, 25, 0, mixOrder(1));
export const stableLabPotion1Green = doodad(n('stableLabPotion1Green'), sprites.potions$decor_potion1, 0, 0, 0, mixOrder(1));
export const stableLabPotion1Red = doodad(n('stableLabPotion1Red'), sprites.potions$decor_potion1, 0, 0, 1, mixOrder(1));
export const stableLabPotion1Yellow = doodad(n('stableLabPotion1Yellow'), sprites.potions$decor_potion1, 0, 46, 2, mixOrder(1));
export const stableLabPotion2Green = doodad(n('stableLabPotion2Green'), sprites.potions$decor_potion2, 0, 0, 0, mixOrder(1));
export const stableLabPotion2Red = doodad(n('stableLabPotion2Red'), sprites.potions$decor_potion2, 0, 46, 1, mixOrder(1));
export const stableLabPotion2Yellow = doodad(n('stableLabPotion2Yellow'), sprites.potions$decor_potion2, 0, 0, 2, mixOrder(1));
export const stableLabPotion3Green = doodad(n('stableLabPotion3Green'), sprites.potions$decor_potion3, 0, 4, 0, mixOrder(1));
export const stableLabPotion3Red = doodad(n('stableLabPotion3Red'), sprites.potions$decor_potion3, 0, 0, 1, mixOrder(1));
export const stableLabPotion3Yellow = doodad(n('stableLabPotion3Yellow'), sprites.potions$decor_potion3, 0, 0, 2, mixOrder(1));
export const stableLabPotion4Green = doodad(n('stableLabPotion4Green'), sprites.potions$decor_potion4, 0, 0, 0, mixOrder(1));
export const stableLabShelfStuff = doodad(n('stableLabShelfStuff'), sprites.stableLab_shelfStuff, 0, 26, 0, mixOrder(2));
export const stableLabMicroscope = doodad(n('stableLabMicroscope'), sprites.stableLab_microscope, 0, 15, 0, mixOrder(1));

const stableLabFramesMachine1 = [0, 0, 0, 0, 1, 1, 0, 1];
const stableLabFramesMachine2A = [0, 1, 1, 2, 3, 3, 3, 2, 1, 2, 2, 1, 0, 0, 0];
const stableLabFramesMachine2B = [3, 3, 3, 3, 3, 3, 3, 2, 1, 1, 1, 0, 1, 2, 2, 2];
const stableLabFramesMachine3A = [1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 1, 0];
const stableLabFramesMachine3B = [1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0];
const stableLabFramesMachine3C = [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0];
const stableLabFramesMachine3D = [1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0];

export const stableLabMachine2Anim1 = registerMix(n('stableLabMachine2Anim1'),
	mixAnimation(sprites.stableLab_machineAnim1, 8, 0, 20, {
		animations: [stableLabFramesMachine1]}), mixOrder(2));
export const stableLabMachine2Anim2A = registerMix(n('stableLabMachine2Anim2A'),
	mixAnimation(sprites.stableLab_machineAnim2A, 8, 0, 28, {
		animations: [stableLabFramesMachine2A]}), mixOrder(2));
export const stableLabMachine2Anim2B = registerMix(n('stableLabMachine2Anim2B'),
	mixAnimation(sprites.stableLab_machineAnim2B, 8, 0, 21, {
		animations: [stableLabFramesMachine2B]}), mixOrder(2));
export const stableLabMachine2Anim3A = registerMix(n('stableLabMachine2Anim3A'),
	mixAnimation(sprites.stableLab_machineAnim3, 4, 0, 7,
		{ animations: [stableLabFramesMachine3A]}), mixOrder(2));
export const stableLabMachine2Anim3B = registerMix(n('stableLabMachine2Anim3B'),
	mixAnimation(sprites.stableLab_machineAnim3, 1, 0, 25,
		{ animations: [stableLabFramesMachine3B]}), mixOrder(2));
export const stableLabMachine2Anim3D = registerMix(n('stableLabMachine2Anim3D'),
	mixAnimation(sprites.stableLab_machineAnim3, 1, 0, 24,
		{ animations: [stableLabFramesMachine3D]}), mixOrder(2));
export const stableLabMachine2Anim3C = registerMix(n('stableLabMachine2Anim3C'),
	mixAnimation(sprites.stableLab_machineAnim3, 2, 0, 22,
		{ animations: [stableLabFramesMachine3C]}), mixOrder(2));
export const stableLabMachine2Anim4 = registerMix(n('stableLabMachine2Anim4'),
	mixAnimation(sprites.stableLab_machineAnim4, 4, 0, 5), mixOrder(2));
export const stableLabMachine2Anim5 = registerMix(n('stableLabMachine2Anim5'),
	mixAnimation(sprites.stableLab_machineAnim5, 12, 0, 28), mixOrder(2));

export const stableGymTreadmillTopLeft = doodad(n('stableGymTreadmillTopLeft'), sprites.stableGym_treadmillTopLeft, 0, 24, 0, mixColliderRect(-10, 0, 96, 7));
export const stableGymTreadmillBehindLeft = doodad(n('stableGymTreadmillBehindLeft'), sprites.stableGym_treadmillBehindLeft, 0, 34, 0,
	mixColliders(
		collider(-10, 3, 96, 2),
		collider(-10, 8, 39, 12),
	));
export const stableGymTreadmillFloorLeft = doodad(n('stableGymTreadmillFloorLeft'), sprites.stableGym_treadmillFloorLeft, 0, -7, 0);
export const stableGymTreadmillAnimated1Left = registerMix(n('stableGymTreadmillAnimated1Left'), mixAnimation(sprites.stableGym_treadmillAnimatedLeft, 12, 0, -7));
export const stableGymTreadmillAnimated2Left = registerMix(n('stableGymTreadmillAnimated2Left'), mixAnimation(sprites.stableGym_treadmillAnimatedLeft, 6, 0, -7));

export const stableGymTreadmillTopRight = doodad(n('stableGymTreadmillTopRight'), sprites.stableGym_treadmillTopRight, 1, 24, 0, mixColliderRect(-12, 0, 96, 7));
export const stableGymTreadmillBehindRight = doodad(n('stableGymTreadmillBehindRight'), sprites.stableGym_treadmillBehindRight, 0, 34, 0,
	mixColliders(
		collider(-11, 3, 96, 2),
		collider(46, 8, 39, 12),
	));
export const stableGymTreadmillFloorRight = doodad(n('stableGymTreadmillFloorRight'), sprites.stableGym_treadmillFloorRight, 1, -7, 0);
export const stableGymTreadmillAnimated1Right = registerMix(n('stableGymTreadmillAnimated1Right'), mixAnimation(sprites.stableGym_treadmillAnimatedRight, 12, 23, -7));
export const stableGymTreadmillAnimated2Right = registerMix(n('stableGymTreadmillAnimated2Right'), mixAnimation(sprites.stableGym_treadmillAnimatedRight, 6, 23, -7));

export const stableGymCarpet1 = doodad(n('stableGymCarpet1'), sprites.stableGym_carpet1, 0, -8, 0);
export const stableGymCarpet2 = doodad(n('stableGymCarpet2'), sprites.stableGym_carpet2, 0, -8, 0);
export const stableGymCarpet3 = doodad(n('stableGymCarpet3'), sprites.stableGym_carpet3, 0, -8, 0);
export const stableGymTreadmillTowel = doodad(n('stableGymTreadmillTowel'), sprites.stableGym_treadmillTowel, -33, 24, 0, mixOrder(1));
export const stableGymWeight1 = doodad(n('stableGymWeight1'), sprites.stableGym_weight1, 18, 30, 0, mixColliderRect(-26, -2, 54, 20));
export const stableGymWeight2Table = doodad(n('stableGymWeight2Table'), sprites.stableGym_weight2table, 11, 8, 0, mixColliderRect(-19, -1, 38, 46));
export const stableGymWeight2Weight = doodad(n('stableGymWeight2Weight'), sprites.stableGym_weight2weight, 30, 30, 0, mixColliderRect(-38, -8, 82, 16));

export const stablePoolLadder = doodad(n('stablePoolLadder'), sprites.stablePool_ladder, 0, 5, 0, mixOrder(1));

export const stablePoolWatertileLeft = doodad(n('stablePoolWatertileLeft'), sprites.stablePool_watertileLeft, 0, -12, 0, mixOrder(-1));
export const stablePoolWatertileRight = doodad(n('stablePoolWatertileRight'), sprites.stablePool_watertileRight, 0, -12, 0, mixOrder(-1));

export const stablePoolKrug1 = doodad(n('stablePoolKrug1'), sprites.stablePool_krug1, 12, 8, 0, mixOrder(1));
export const stablePoolKrug2 = doodad(n('stablePoolKrug2'), sprites.stablePool_krug2, 12, 8, 0, mixOrder(1));
export const stablePoolPuddle1 = doodad(n('stablePoolPuddle1'), sprites.stablePool_puddle1, 0, -6, 0, mixOrder(1));
export const stablePoolPuddle2 = doodad(n('stablePoolPuddle2'), sprites.stablePool_puddle2, 0, -6, 0, mixOrder(1));
export const stablePoolHooks = doodad(n('stablePoolHooks'), sprites.stablePool_hooks, -2, 35, 0, mixOrder(1));
export const stablePoolNotes1 = doodad(n('stablePoolNotes1'), sprites.stablePool_notes1, -6, 48, 0, mixOrder(1));
export const stablePoolNotes2 = doodad(n('stablePoolNotes2'), sprites.stablePool_notes2, -1, 43, 0, mixOrder(1));
export const stablePoolSignWetFloor = doodad(n('stablePoolSignWetFloor'), sprites.stablePool_signWetFloor, 10, 14, 0, mixColliderRect(-16, 1, 32, 11));
export const stablePoolTowel1 = doodad(n('stablePoolTowel1'), sprites.stablePool_towel1, 9, 4, 0, mixOrder(2));
export const stablePoolTowel1Tall = doodad(n('stablePoolTowel1Tall'), sprites.stablePool_towel1, 9, 12, 0, mixOrder(2));
export const stablePoolTowel2 = doodad(n('stablePoolTowel2'), sprites.stablePool_towel2, 14, -6, 0, mixOrder(2));
export const stablePoolTowel2Tall = doodad(n('stablePoolTowel2Tall'), sprites.stablePool_towel2, 14, 8, 0, mixOrder(2));
export const stablePoolTowel3 = doodad(n('stablePoolTowel3'), sprites.stablePool_towel3, 8, 2, 0, mixOrder(2));

const stablePipesCollider = mixColliderRect(5, 0, 21, 8);
export const stablePipes1 = doodad(n('stablePipes1'), sprites.stablePipes_pipes1, -7, 54, 0, stablePipesCollider, mixOrder(5));
export const stablePipes2 = doodad(n('stablePipes2'), sprites.stablePipes_pipes2, 2, 72, 0, mixColliderRect(-4, 0, 39, 8), mixOrder(5));
export const stablePipes3 = doodad(n('stablePipes3'), sprites.stablePipes_pipes3, -5, 71, 0, stablePipesCollider, mixOrder(5));
export const stablePipes4 = doodad(n('stablePipes4'), sprites.stablePipes_pipes4, -10, 71, 0, stablePipesCollider, mixOrder(5));
export const stablePipes5 = doodad(n('stablePipes5'), sprites.stablePipes_pipes5, -3, 62, 0, mixColliderRect(5, 0, 21, 4), mixOrder(5));
export const stablePipesHorizontal1 = doodad(n('stablePipesHorizontal1'), sprites.stablePipes_pipesHorizontal1, -2, 66, 0, mixOrder(5));
export const stablePipesHorizontal2 = doodad(n('stablePipesHorizontal2'), sprites.stablePipes_pipesHorizontal2, 0, 66, 0, mixOrder(5));
export const stablePipesHorizontal3 = doodad(n('stablePipesHorizontal3'), sprites.stablePipes_pipesHorizontal3, 91, 66, 0, mixOrder(5));

export const stablePipesVentilation1 = doodad(n('stablePipesVentilation1'), sprites.stablePipes_pipeVentilation1, 0, 60, 0, mixOrder(5));
export const stablePipesVentilation2 = doodad(n('stablePipesVentilation2'), sprites.stablePipes_pipeVentilation2, 0, 60, 0, mixOrder(5));
export const stablePipesVentilationZig1 = doodad(n('stablePipesVentilationZig1'), sprites.stablePipes_pipeVentilationZig1, 0, 66, 0, mixOrder(5));
export const stablePipesVentilationZig2 = doodad(n('stablePipesVentilationZig2'), sprites.stablePipes_pipeVentilationZig2, 0, 66, 0, mixOrder(5));
export const stablePipesVentilationCorner1 = doodad(n('stablePipesVentilationCorner1'), sprites.stablePipes_pipeVentilationCorner1, 0, 68, 0, mixOrder(5));
export const stablePipesVentilationCorner2 = doodad(n('stablePipesVentilationCorner2'), sprites.stablePipes_pipeVentilationCorner2, 0, 68, 0, mixOrder(5));
export const stablePipesVentilationCorner3 = doodad(n('stablePipesVentilationCorner3'), sprites.stablePipes_pipeVentilationCorner3, 0, 62, 0, mixOrder(5));
export const stablePipesVentilationCorner4 = doodad(n('stablePipesVentilationCorner4'), sprites.stablePipes_pipeVentilationCorner4, 0, 62, 0, mixOrder(5));

export const stableDrain1 = doodad(n('stableDrain1'), sprites.stablePipes_drain1, 12, -7, 0);
export const stableDrain2 = doodad(n('stableDrain2'), sprites.stablePipes_drain2, 6, -6, 0);

export const stablePoolWatertile = doodad(n('stablePoolWatertile'), sprites.stablePool_watertile, 0, -19, 0, mixOrder(-1));

// export const stablePoolWatertile = doodad(n('stablePoolWatertile'), sprites.stablePool_watertile, 0, -6, 0); master 160213

export const stablePoolWatertileBorder = doodad(n('stablePoolWatertileBorder'), sprites.stablePool_watertileBorder, 1, -6, 0);
export const stablePoolDivingBoard = doodad(n('stablePoolDivingBoard'), sprites.stablePool_divingboard, 0, 2, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixWalkableRect(0, 5, 66, 12));


export const stablePowerArtTable = doodad(n('stablePowerArtTable'), sprites.stablePower_arttable, 0, 24, 0, mixColliderRect(-10, 0, 84, 34));
export const stablePowerArtTable2 = doodad(n('stablePowerArtTable2'), sprites.stablePower_arttable2, 14, 27, 0, mixColliderRect(-19, 0, 43, 36));
export const stablePowerArtTable2b = doodad(n('stablePowerArtTable2b'), sprites.stablePower_arttable2b, 14, 27, 0, mixColliderRect(-19, 0, 43, 36));
export const stablePowerGenerator2 = doodad(n('stablePowerGenerator2'), sprites.stablePower2_generator2, 0, 76, 0, mixColliderRect(-12, -34, 108, 48));
export const stablePowerGenerator2b = doodad(n('stablePowerGenerator2b'), sprites.stablePower2_generator2b, 0, 76, 0, mixColliderRect(-12, -34, 108, 48));
export const stablePowerGeneratorGlass = doodad(n('stablePowerGeneratorGlass'), sprites.stablePower2_generatorGlass, -4, 11, 0, mixOrder(2));
export const stablePowerGeneratorGem = registerMix(n('stablePowerGeneratorGem'), mixAnimation(sprites.stablePower_gem, 2, -7, 11), mixOrder(1), mixLight(0xff000080, -7, 0, 100, 100));

export const stablePowerPasteIns = doodad(n('stablePowerPasteIns'), sprites.stablePower2_pasteins, 39, 60, 0, mixColliderRect(-47, -25, 95, 33));
export const stablePowerPasteIn = doodad(n('stablePowerPasteIn'), sprites.stablePower2_pastein, 3, 31, 0, mixColliderRect(-6, -18, 15, 23));
export const stablePowerPasteInSide = doodad(n('stablePowerPasteInSide'), sprites.stablePower2_pasteinSide, 14, 18, 0, mixColliderRect(-17, -6, 34, 9));

export const stablePowerGeneratorMonitor = doodad(n('stablePowerGeneratorMonitor'), sprites.stablePower2_monitor, 74, 111, 0, mixColliders(
	collider(-84, -63, 147, 64),
	collider(59, -31, 10, 20),
	collider(-58, 0, 109, 6),
	collider(-18, 6, 54, 10),
));
export const stablePowerGeneratorMonitorB = doodad(n('stablePowerGeneratorMonitorB'), sprites.stablePower2_monitorb, 74, 111, 0, mixColliders(
	collider(-84, -63, 147, 64),
	collider(59, -31, 10, 20),
	collider(-58, 0, 109, 6),
	collider(-18, 6, 54, 10),
));
export const stablePowerGeneratorMonitorScan = registerMix(n('stablePowerGeneratorMonitorScan'),
	mixAnimation(sprites.stablePower2_monitorScan, 6, 4, 40), mixOrder(2));

export const stablePowerGenerator1 = doodad(n('stablePowerGenerator1'), sprites.stablePower_generator1, 48, 80, 0,
	mixColliders(
		collider(-58, -31, 111, 39),
		collider(-47, 8, 67, 12)
	));

export const stablePowerPipe = doodad(n('stablePowerPipe'), sprites.stablePower_pipe, -9, 56, 0, mixColliderRect(6, -3, 18, 14), mixOrder(1));
export const stablePowerTerminal = doodad(n('stablePowerTerminal'), sprites.stablePower_terminal, 19, 56, 0, mixColliderRect(-24, -19, 54, 24),
	//mixChildrenDraw([
	//	{ drawMix: mixAnimation(sprites.stablePower_terminalScan, 24, 6, 20)},
	//]));
);
export const stablePowerTerminalPipes = doodad(n('stablePowerTerminalPipes'), sprites.stablePower_terminalPipes, 12, 64, 0, mixColliderRect(-17, -19, 39, 30));
export const stablePowerTerminalScan = registerMix(n('stablePowerTerminalScan'),
	mixAnimation(sprites.stablePower_terminalScan, 6, 14, 40), mixOrder(2));
export const stablePowerTerminalPixels = registerMix(n('stablePowerTerminalPixels'),
	mixAnimation(sprites.stablePower_terminalPixels, 6, -6, 40), mixOrder(2));

export const stablePowerMainframe = doodad(n('stablePowerMainframe'), sprites.stablePower_mainframe, 76, 82, 0, mixColliderRect(-88, -16, 174, 21));
export const stablePowerMainframe2 = doodad(n('stablePowerMainframe2'), sprites.stablePower_mainframe2, 11, 75, 0, mixColliderRect(-20, -11, 41, 16));
export const stablePowerMainframeRed = registerMix(n('stablePowerMainframeRed'), mixAnimation(sprites.stablePower_mainframeRed, 6, 0, 41), mixOrder(1));
export const stablePowerMainframeTerminal = registerMix(n('stablePowerMainframeTerminal'), mixAnimation(sprites.stablePower_mainframeTerminal, 6, 24, 20), mixOrder(1));
export const stablePowerMainframe2Red = registerMix(n('stablePowerMainframe2Red'), mixAnimation(sprites.stablePower_mainframe2Red, 2, 8, 53), mixOrder(1));
export const stablePowerMainframe2Red2 = registerMix(n('stablePowerMainframe2Red2'), mixAnimation(sprites.stablePower_mainframe2Red, 1, 8, 53), mixOrder(1));
export const stablePowerMainframe2RedOffline = doodad(n('stablePowerMainframe2RedOffline'), sprites.stablePower_mainframe2RedOffline, 8, 53, 0, mixOrder(1));
//wall shortcut functions
const wallsideWidth = 23;
//
//X collider = 0, 47; long collider = 0, 111
//Y collider = 23, 24; long collider = 23, 72
const stableWallCover = mixCover(0, -72, 32, 72);
const stableWallCollider = mixColliderRounded(-8, 0, 47, 0, 0, true);
//full wall collider const stableWallCollider = mixColliderRounded(-8, -72, 32 + 15, 73, 0, true);
const stableWallSeeThrough = mixFlags(EntityFlags.SeeThrough);

const stableWallLongCover = mixCover(-16, -72, 96, 72);
const stableWallLongCollider = mixColliderRounded(-8, 0, 96 + 15, 0, 0, true);
const stableWallTopChild = mixChildrenDraw([
	{ drawMix: mixDraw(sprites.stableWalls$tops_topShort, 0, 78)},
]);
const stableWallTopChildLeft = mixChildrenDraw([
	{ drawMix: mixDraw(sprites.stableWalls$tops_topWallLeft, 0, 78)},
]);
const stableWallTopChildLong = mixChildrenDraw([
	{ drawMix: mixDraw(sprites.stableWalls$tops_top, 0, 78)},
]);
const stableWallTopHalfLeft1 = mixChildrenDraw([
	{ drawMix: mixDraw(sprites.stableWalls$tops_topWallHalfLeft1, 0, 78)},
]);
const stableWallTopHalfRight1 = mixChildrenDraw([
	{ drawMix: mixDraw(sprites.stableWalls$tops_topWallHalfRight1, -17, 78)},
]);
const stableWallTopHalfLeft2 = mixChildrenDraw([
	{ drawMix: mixDraw(sprites.stableWalls$tops_topWallHalfLeft2, 0, 78)},
]);
const stableWallTopHalfRight2 = mixChildrenDraw([
	{ drawMix: mixDraw(sprites.stableWalls$tops_topWallHalfRight2, -11, 78)},
]);
const stableWallTopSideCollider = mixColliderRect(-8, 0, wallsideWidth, 24, true);
const stableWallTopSideCollider2 = mixColliderRect(-8, -24, wallsideWidth, 24, true);
const stableWallTopSideLongCollider = mixColliderRect(-8, -48, wallsideWidth, 72, true);
const stableWallMiddleСollider = mixColliderRect(-8, -72, wallsideWidth, 72, true);

const stableWallHalfCollider = mixColliderRounded(0, 0, 96, 0, 0, true);
const stableWallHalfSingleCollider = mixColliderRounded(0, 0, 32, 0, 0, true);
const stableDrinkFountainCollider = mixColliderRounded(-12, -2, 28, 11, 1, true);
const stableDrinkFountainInteract = mixInteract(-7, -27, 19, 33, 1);
//const stableWallCover, stableWallCollider, stableWallSeeThrough = (e: Entity, o: EntityOptions, s: EntityWorldState) => [stableWallCover, stableWallCollider, stableWallSeeThrough].forEach(m => m(e, o, s));


//horizontal short (-8, 0, 32 + 15, 0)
//horizontal long (0, 0, 96 + 15, 0)

//vertical short (-8, 0, wallsideWidth, 24)
//vertical long  (-8, 0, wallsideWidth, 72)

//new halfwalls
export const stableWallHalf = doodad(n('stableWallHalf'), sprites.stableWalls$half_wallHalf, 0, 18, 0, stableWallHalfCollider);
export const stableWallHalfSingle = doodad(n('stableWallHalfSingle'), sprites.stableWalls$half_wallHalfSingle, 0, 18, 0, stableWallHalfSingleCollider);
export const stableWallHalfMed = doodad(n('stableWallHalfMed'), sprites.stableWalls$half_wallHalf, 0, 18, 2, stableWallHalfCollider);
export const stableWallHalfMedSingle = doodad(n('stableWallHalfMedSingle'), sprites.stableWalls$half_wallHalfSingle, 0, 18, 2, stableWallHalfSingleCollider);
export const stableWallHalfSecurity = doodad(n('stableWallHalfSecurity'), sprites.stableWalls$half_wallHalf, 0, 18, 1, stableWallHalfCollider);
export const stableWallHalfSecuritySingle = doodad(n('stableWallHalfSecuritySingle'), sprites.stableWalls$half_wallHalfSingle, 0, 18, 1, stableWallHalfSingleCollider);


export const stableWallHalfLeft1 = doodad(n('stableWallHalfLeft1'), sprites.stableWalls$half_wallHalfLeft1, 0, 72, 0, stableWallCollider, stableWallTopHalfLeft1);
export const stableWallHalfRight1 = doodad(n('stableWallHalfRight1'), sprites.stableWalls$half_wallHalfRight1, 0, 72, 0, stableWallCollider, stableWallTopHalfRight1);
export const stableWallHalfMedLeft1 = doodad(n('stableWallHalfMedLeft1'), sprites.stableWalls$half_wallHalfLeft1, 0, 72, 2, stableWallCollider, stableWallTopHalfLeft1);
export const stableWallHalfMedRight1 = doodad(n('stableWallHalfMedRight1'), sprites.stableWalls$half_wallHalfRight1, 0, 72, 2, stableWallCollider, stableWallTopHalfRight1);
export const stableWallHalfSecurityLeft1 = doodad(n('stableWallHalfSecurityLeft1'), sprites.stableWalls$half_wallHalfLeft1, 0, 72, 1, stableWallCollider, stableWallTopHalfLeft1);
export const stableWallHalfSecurityRight1 = doodad(n('stableWallHalfSecurityRight1'), sprites.stableWalls$half_wallHalfRight1, 0, 72, 1, stableWallCollider, stableWallTopHalfRight1);
export const stableWallHalfLeftCorner1 = doodad(n('stableWallHalfLeftCorner1'), sprites.stableWalls$half_wallHalfLeftCorner1, 0, 72, 0, stableWallCollider, stableWallTopHalfLeft1);
export const stableWallHalfRightCorner1 = doodad(n('stableWallHalfRightCorner1'), sprites.stableWalls$half_wallHalfRightCorner1, 0, 72, 0, stableWallCollider, stableWallTopHalfRight1);

export const stableWallHalfLeft2 = doodad(n('stableWallHalfLeft2'), sprites.stableWalls$half_wallHalfLeft2, 0, 72, 0, stableWallCollider, stableWallTopHalfLeft2);
export const stableWallHalfRight2 = doodad(n('stableWallHalfRight2'), sprites.stableWalls$half_wallHalfRight2, 0, 72, 0, stableWallCollider, stableWallTopHalfRight2);
export const stableWallHalfMedLeft2 = doodad(n('stableWallHalfMedLeft2'), sprites.stableWalls$half_wallHalfLeft2, 0, 72, 2, stableWallCollider, stableWallTopHalfLeft2);
export const stableWallHalfMedRight2 = doodad(n('stableWallHalfMedRight2'), sprites.stableWalls$half_wallHalfRight2, 0, 72, 2, stableWallCollider, stableWallTopHalfRight2);
export const stableWallHalfSecurityLeft2 = doodad(n('stableWallHalfSecurityLeft2'), sprites.stableWalls$half_wallHalfLeft2, 0, 72, 1, stableWallCollider, stableWallTopHalfLeft2);
export const stableWallHalfSecurityRight2 = doodad(n('stableWallHalfSecurityRight2'), sprites.stableWalls$half_wallHalfRight2, 0, 72, 1, stableWallCollider, stableWallTopHalfRight2);

export const stableWallHalfSide = doodad(n('stableWallHalfSide'), sprites.stableWalls$half_wallHalfSide, 0, 72 + 48, 0, mixOrder(1), mixColliderRect(-8, -120, wallsideWidth, 72, true));
export const stableWallHalfSideShort = doodad(n('stableWallHalfSideShort'), sprites.stableWalls$half_wallHalfSideShort, 0, 72, 0, mixColliderRect(-8, -72, wallsideWidth, 24, true), mixOrder(1));
export const stableWallHalfSideToTop = doodad(n('stableWallHalfSideToTop'), sprites.stableWalls$half_wallHalfSideToTop, 0, 120, 0, mixOrder(1), mixColliderRect(-8, -120, wallsideWidth, 72, true));
export const stableWallHalfSideMiddle = doodad(n('stableWallHalfSideMiddle'), sprites.stableWalls$half_wallHalfMiddle, 0, 24, 0, mixColliderRounded(-8, -24, wallsideWidth, 24, 0, true), mixOrder(1));
export const stableWallHalfSideMiddleLeft = doodad(n('stableWallHalfSideMiddleLeft'), sprites.stableWalls$half_wallHalfMiddleLeft, 0, 24, 0, mixColliderRounded(-8, -24, wallsideWidth, 24, 0, true), mixOrder(1));

export const stableWallHalfSideCornerLeft = doodad(n('stableWallHalfSideCornerLeft'), sprites.stableWalls$half_wallHalfCornerLeft, 0, 18, 0, mixOrder(1));
export const stableWallHalfSideCornerRight = doodad(n('stableWallHalfSideCornerRight'), sprites.stableWalls$half_wallHalfCornerRight, 0, 18, 0, mixOrder(1));

export const stableWallTopMiddleCenterTop = doodad(n('stable-wall-middle-center-top'), sprites.stableWalls$tops_middleCenterTop, 16, 78, 0, mixOrder(2));
export const stableWallMiddle = doodad(n('stable-wall-middle-center-bottom'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 0, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(2), stableWallMiddleСollider);
export const stableWallMiddle2 = doodad(n('stable-wall-middle-center-bottom2'), sprites.stableWalls$palettes_wallMiddleCenterBottom2, 0, 72, 0, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(2), stableWallMiddleСollider);
export const stableWallMiddleBehind = doodad(n('stableWallMiddleBehind'), sprites.stableWalls$palettes_wallMiddleBehind, 0, 72, 0, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(-1), stableWallMiddleСollider);
export const stableWallMiddleNoCollider = doodad(n('stable-wall-middle-center-bottom-nocollider'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 0, mixOrder(2));

export const stableWallMiddleSecurity = doodad(n('stableWallMiddleSecurity'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 1, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(2), stableWallMiddleСollider);
export const stableWallMiddleSecurityBehind = doodad(n('stableWallMiddleSecurityBehind'), sprites.stableWalls$palettes_wallMiddleBehind, 0, 72, 1, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(-1), stableWallMiddleСollider);
export const stableWallMiddleSecurityNoCollider= doodad(n('stable-wall-middle-center-bottom-nocollider-security'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 1, mixOrder(1));

export const stableWallMiddleMedical = doodad(n('stableWallMiddleMedical'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 2, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(2), stableWallMiddleСollider);
export const stableWallMiddleMedicalBehind = doodad(n('stableWallMiddleMedicalBehind'), sprites.stableWalls$palettes_wallMiddleBehind, 0, 72, 2, mixColliderRounded(-4, -72, 16, 72, 0, true), mixOrder(-1), stableWallMiddleСollider);
export const stableWallMiddleMedicalNoCollider = doodad(n('stableWallMiddleMedicalNoCollider'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 2, mixOrder(2));
export const stableWallMiddleMedicalShortCollider = doodad(n('stableWallMiddleMedicalShortCollider'), sprites.stableWalls$palettes_wallMiddleCenterBottom, 0, 72, 2, mixColliderRounded(-4, -48, 16, 48, 0, true), mixOrder(2));

export const stableWallTopMiddleBottomNoCollision = doodad(n('stable-wall-middle-bottom-nocollision'), sprites.stableWalls$tops_middleBottom, 0, 96, 0, mixOrder(2));
export const stableWallTopMiddleBottom = doodad(n('stable-wall-middle-bottom'), sprites.stableWalls$tops_middleBottom, 0, 96, 0, mixOrder(2),
	mixColliders(
		collider(-20, 0, 23*3-22, 0),
		collider(-8, -24, wallsideWidth, 24)
	));
export const stableWallTopMiddleTop = doodad(n('stable-wall-middle-top'), sprites.stableWalls$tops_middleTop, 0, 78, 0, mixOrder(3),
	mixColliders(
		collider(-20, 0, 23*3-22, 0),
		collider(-8, 0, wallsideWidth, 24)
	));
export const stableWallTopMiddleSideLeft = doodad(n('stable-wall-middle-side-left'), sprites.stableWalls$tops_middleSideRight, 0, 96, 0, mixOrder(3),
	mixColliderRect(-8, -48, wallsideWidth, 72));
export const stableWallTopMiddleSideRight = doodad(n('stable-wall-middle-side-right'), sprites.stableWalls$tops_middleSideLeft, 0, 96, 0, mixOrder(3),

	mixColliders(
		//collider(-32, 8, 32 + 15, 0),
		collider(-8, -48, wallsideWidth, 72)
	));
export const stableWallTopMiddleSideLeftNoCol = doodad(n('stable-wall-middle-side-leftNoCol'), sprites.stableWalls$tops_middleSideRight, 0, 96, 0, mixOrder(3));

export const stableWallTopMiddleSideRightNoCol = doodad(n('stable-wall-middle-side-rightNoCol'), sprites.stableWalls$tops_middleSideLeft, 0, 96, 0, mixOrder(3));
export const stableWallTopFixMedbay = doodad(n('stableWallTopFixMedbay'), sprites.stableWalls$tops_fixMedbay, 0, 96, 0, mixOrder(5));

export const stableWallLong = doodad(n('stableWallLong'), sprites.stableWalls$palettes_wall, 0, 72, 0, stableWallLongCover, stableWallLongCollider, stableWallSeeThrough, stableWallTopChildLong);
export const stableWallLongNoCover = doodad(n('stableWallLongNoCover'), sprites.stableWalls$palettes_wall, 0, 72, 0, stableWallLongCollider, stableWallTopChildLong);
export const stableWallLongMedical = doodad(n('stableWallLongMedical'), sprites.stableWalls$palettes_wall, 0, 72, 2, stableWallLongCover, stableWallLongCollider, stableWallSeeThrough, stableWallTopChildLong);
export const stableWallLongMedicalNoCover = doodad(n('stableWallLongMedicalNoCover'), sprites.stableWalls$palettes_wall, 0, 72, 2, stableWallLongCollider, stableWallTopChildLong);
export const stableWallLongSecurity = doodad(n('stableWallLongSecurity'), sprites.stableWalls$palettes_wall, 0, 72, 1, stableWallLongCover, stableWallLongCollider, stableWallSeeThrough, stableWallTopChildLong);
export const stableWallLongSecurityNoCover = doodad(n('stableWallLongSecurityNoCover'), sprites.stableWalls$palettes_wall, 0, 72, 1, stableWallLongCollider, stableWallTopChildLong);

export const stableWallNoBorders = doodad(n('stableWallNoBorders'), sprites.stableWalls$palettes_wallSingleNoBorders, 0, 72, 0, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChild);
export const stableWallNoBordersNoCover = doodad(n('stableWallNoBordersNoCover'), sprites.stableWalls$palettes_wallSingleNoBorders, 0, 72, 0, stableWallCollider, stableWallTopChild);

export const stableWall = doodad(n('stableWall'), sprites.stableWalls$palettes_wallSingle, 0, 72, 0, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChild);
export const stableWallMedical = doodad(n('stableWallMedical'), sprites.stableWalls$palettes_wallSingle, 0, 72, 2, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChild);
export const stableWallSecurity = doodad(n('stableWallSecurity'), sprites.stableWalls$palettes_wallSingle, 0, 72, 1, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChild);

export const stableWallLeft = doodad(n('stableWallLeft'), sprites.stableWalls$palettes_wallLeft, 0, 72, 0, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChildLeft);
export const stableWallLeft2 = doodad(n('stableWallLeft2'), sprites.stableWalls$palettes_wallLeft2, 0, 72, 0, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChildLeft);
export const stableWallMedicalLeft = doodad(n('stableWallMedicalLeft'), sprites.stableWalls$palettes_wallLeft, 0, 72, 2, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChildLeft);
export const stableWallSecurityLeft = doodad(n('stableWallSecurityLeft'), sprites.stableWalls$palettes_wallLeft, 0, 72, 1, stableWallCover, stableWallCollider, stableWallSeeThrough, stableWallTopChildLeft);

export const stableWallLeftNoCover = doodad(n('stableWallLeftNoCover'), sprites.stableWalls$palettes_wallLeft, 0, 72, 0, stableWallCollider, stableWallTopChildLeft);
export const stableWallLeftNoCover2 = doodad(n('stableWallLeftNoCover2'), sprites.stableWalls$palettes_wallLeft2, 0, 72, 0, stableWallCollider, stableWallTopChildLeft);
export const stableWallMedicalLeftNoCover = doodad(n('stableWallMedicalLeftNoCover'), sprites.stableWalls$palettes_wallLeft, 0, 72, 2, stableWallCollider, stableWallTopChildLeft);
export const stableWallSecurityLeftNoCover = doodad(n('stableWallSecurityLeftNoCover'), sprites.stableWalls$palettes_wallLeft, 0, 72, 1, stableWallCollider, stableWallTopChildLeft);

export const stableWallNoCover = doodad(n('stableWallNoCover'), sprites.stableWalls$palettes_wallSingle, 0, 72, 0, stableWallCollider, stableWallTopChild);
export const stableWallMedicalNoCover = doodad(n('stableWallMedicalNoCover'), sprites.stableWalls$palettes_wallSingle, 0, 72, 2, stableWallCollider, stableWallTopChild);
export const stableWallSecurityNoCover = doodad(n('stableWallSecurityNoCover'), sprites.stableWalls$palettes_wallSingle, 0, 72, 1, stableWallCollider, stableWallTopChild);

export const stableWallGardenGraffitiLeft1 = doodad(n('stableWallGardenGraffitiLeft1'), sprites.stableGarden_graffitiLeft1, -8, 109, 0, mixColliderRounded(0, 0, 47*3, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiLeft2 = doodad(n('stableWallGardenGraffitiLeft2'), sprites.stableGarden_graffitiLeft2, 0, 109, 0, mixColliderRounded(-8, 0, 47, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiRight1 = doodad(n('stableWallGardenGraffitiRight1'), sprites.stableGarden_graffitiRight1, 0, 109, 0, mixColliderRounded(-8, 0, 47*2, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiRight2 = doodad(n('stableWallGardenGraffitiRight2'), sprites.stableGarden_graffitiRight2, 1, 109, 0, mixColliderRounded(-7, 0, 47*3, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiMiddle1 = doodad(n('stableWallGardenGraffitiMiddle1'), sprites.stableGarden_graffitiMiddle1, 0, 109, 0, mixColliderRounded(-8, 0, 47*3, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiMiddle2 = doodad(n('stableWallGardenGraffitiMiddle2'), sprites.stableGarden_graffitiMiddle2, 0, 109, 0, mixColliderRounded(-8, 0, 47*3, 0, 0, true), mixOrder(-1));
export const stableWallGardenGraffitiMiddle3 = doodad(n('stableWallGardenGraffitiMiddle3'), sprites.stableGarden_graffitiMiddle3, 0, 109, 0, mixColliderRounded(-8, 0, 47*4, 0, 0, true), mixOrder(-1));

export const stableWallArc = doodad(n('stable-wall-arc'), sprites.stableWalls$arcs_wallArc, 0, 72, 0,
	mixCover(0, -72, 0, 0),
	mixColliders(
		collider(0, 0, 8, 0, true),
		collider(86, 0, 8, 0, true)),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), stableWallTopChildLong);

export const stableWallArcKitchen = doodad(n('stable-wall-arc-kitchen'), sprites.stableWalls$arcs_wallArcKitchen, 0, 72, 0,
	mixCover(0, -72, 0, 0),
	mixColliders(
		collider(0, 0, 8, 0, true),
		collider(52, 0, 8, 0, true)),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const stableWallArcKitchenDoors = doodad(n('stable-wall-arc-kitchen-doors'), sprites.stableExtras_wallArcKitchenDoors, -9, 20, 0);

export const stableWallKitty = doodad(n('stable-wall-cat'), sprites.stableWalls_wallKitty, 0, 72, 0,
	mixCover(0, -72, 0, 0),
	stableWallCollider,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), stableWallTopChild);

export const stableWindowKitchen = doodad(n('stable-window-kitchen'), sprites.stableWalls$windows_wallWindowKitchen, 0, 72, 0,
	mixCover(0, -72, 0, 0),
	mixColliderRect(12, 0, 72, 0, true),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const stableInWall = doodad(n('stableInWall'), sprites.stable2_inwall, 1, 72, 0,
	mixCover(-1, -72, 0, 0),
	mixColliderRounded(-1, 0, 32, 0, 0, true),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), stableWallTopChild);

export const stableInWallNoCover = doodad(n('stableInWallNoCover'), sprites.stable2_inwall, 1, 72, 0,
	mixColliderRounded(-1, 0, 32, 0, 0, true), mixFlags(EntityFlags.StaticY), stableWallTopChild);

export const stableInWallConcrete = doodad(n('stableInWallConcrete'), sprites.stable2_inwallConcrete, 1, 72, 0,
	mixCover(-1, -72, 0, 0),
	mixColliderRounded(-1, 0, 32, 0, 0, true),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), stableWallTopChild);

export const stableInWallConcreteNoCover = doodad(n('stableInWallConcreteNoCover'), sprites.stable2_inwallConcrete, 1, 72, 0,
	mixColliderRounded(-1, 0, 32, 0, 0, true),
	mixFlags(EntityFlags.StaticY), stableWallTopChild);

const stableWindowCover =  mixCover(0, -72, 0, 0);
const stableWindowCol =  mixColliderRect(0, 0, 32, 0, true);
const stableWindowFlag =  mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough);
export const stableWindowLeft = doodad(n('stableWindowLeft'), sprites.stableWalls$windows_wallWindowLeft, 0, 72, 0, stableWindowCover, stableWindowCol, stableWindowFlag, stableWallTopChild);
export const stableWindowLeftLeft = doodad(n('stableWindowLeftLeft'), sprites.stableWalls$windows_wallWindowLeftLeft, 0, 72, 0, stableWindowCover, stableWindowCol, stableWindowFlag, stableWallTopChild);
export const stableWindowRight = doodad(n('stableWindowRight'), sprites.stableWalls$windows_wallWindowRight, 0, 72, 0, stableWindowCover, stableWindowCol, stableWindowFlag, stableWallTopChild);
export const stableWindow1 = doodad(n('stableWindow1'), sprites.stableWalls$windows_wallWindow1, 0, 72, 0, stableWindowCover, stableWindowCol, stableWindowFlag, stableWallTopChild);
export const stableWindow2 = doodad(n('stableWindow2'), sprites.stableWalls$windows_wallWindow2, 0, 72, 0, stableWindowCover, stableWindowCol, stableWindowFlag, stableWallTopChild);

export const stableWallTopSide = doodad(n('stable-wall-side'), sprites.stableWalls$tops_side, 0, 72 + 48, 0, mixOrder(1), stableWallTopSideLongCollider);
export const stableWallTopSideBehind = doodad(n('stable-wall-behind'), sprites.stableWalls$tops_side, 0, 72, 0, mixColliderRect(-8, -72, wallsideWidth, 72, true), mixOrder(-1), stableWallTopSideLongCollider);
export const stableWallTopSideBehindNoCollider = doodad(n('stable-wall-behind-no-collider'), sprites.stableWalls$tops_side, 0, 72, 0, mixOrder(-1));
export const stableWallTopSideNoCollider = doodad(n('stable-wall-side-no-collider'), sprites.stableWalls$tops_side, 0, 72 + 48, 0, mixOrder(1));
export const stableWallTopSideShort = doodad(n('stable-wall-side-short'), sprites.stableWalls$tops_sideShort, 0, 24 + 48, 0, stableWallTopSideCollider, mixOrder(1));
export const stableWallTopSideShortNoCollider = doodad(n('stableWallTopSideShortNoCollider'), sprites.stableWalls$tops_sideShort, 0, 24 + 48, 0, mixOrder(1));
export const stableWallTopSideShortDouble = doodad(n('stableWallTopSideShortDouble'), sprites.stableWalls$tops_sideDouble, 0, 48 + 48, 0, mixOrder(1), mixColliderRect(-8, -24, wallsideWidth, 48, true));

export const stableWallTopSideShortEndTop = doodad(n('stableWallTopSideShortEndTop'), sprites.stableWalls$tops_sideShortEndTop, 0, 24 + 48, 0, stableWallTopSideCollider, mixOrder(4));
export const stableWallTopSideShortEndBottom = doodad(n('stableWallTopSideShortEndBottom'), sprites.stableWalls$tops_sideShortEndBottom, 0, 24 + 48, 0, stableWallTopSideCollider, mixOrder(4));

export const stableWallTop = doodad(n('stable-wall-top'), sprites.stableWalls$tops_top, 0, 78, 0, mixOrder(1));
export const stableWallTopShort = doodad(n('stable-wall-top-short'), sprites.stableWalls$tops_topShort, 0, 78, 0, mixOrder(1));
export const stableWallTopShortEndLeft = doodad(n('stableWallTopShortEndLeft'), sprites.stableWalls$tops_topShortEndLeft, 0, 78, 0, mixOrder(1));
export const stableWallTopShortEndRight = doodad(n('stableWallTopShortEndRight'), sprites.stableWalls$tops_topShortEndRight, 0, 78, 0, mixOrder(1));
export const stableWallTopTiny = doodad(n('stableWallTopTiny'), sprites.stableWalls$tops_topTiny, 8, 78, 0, mixOrder(1));
export const stableWallTopCorner1 = doodad(n('stableWallTopCorner1'), sprites.stableWalls$tops_topCorner1, 0, 78, 0, mixOrder(2), stableWallTopSideCollider);
export const stableWallTopCorner2 = doodad(n('stableWallTopCorner2'), sprites.stableWalls$tops_topCorner2, 0, 78, 0, mixOrder(2), stableWallTopSideCollider);
export const stableWallTopCorner3 = doodad(n('stableWallTopCorner3'), sprites.stableWalls$tops_topCorner3, 0, 96, 0, mixOrder(2), stableWallTopSideCollider2); //stable-wall-top-left
export const stableWallTopCorner4 = doodad(n('stableWallTopCorner4'), sprites.stableWalls$tops_topCorner4, 0, 96, 0, mixOrder(2), stableWallTopSideCollider2); //stable-wall-top-rightt
export const stableWallTopCenter = doodad(n('stable-wall-top-center'), sprites.stableWalls$tops_topCenter, 12, 87, 0, mixOrder(2));
//export const stableWallTopShortLeft = doodad(n('stable-wall-top-short-left'), sprites.stableWalls$tops_topShortLeft, 1, 78, 0, mixOrder(4));
//export const stableWallTopShortRight = doodad(n('stable-wall-top-short-right'), sprites.stableWalls$tops_topShortRight, 0, 78, 0, mixOrder(4));
export const stableWallTopHalfWallSingleLeft = doodad(n('stableWallTopHalfWallSingleLeft'), sprites.stableWalls$tops_topWallHalfSingleLeft, 1, 78, 0, mixOrder(1));
export const stableWallTopHalfWallSingleRight = doodad(n('stableWallTopHalfWallSingleRight'), sprites.stableWalls$tops_topWallHalfSingleRight, 1, 78, 0, mixOrder(1));
//const terminalDoorLight = 0x00ff00ff;
//const terminalDoorLightDenied = 0xff1200ff;
//const mixTerminalDoorLight = mixLight(terminalDoorLight, 0, 36, 50, 30);
//const mixTerminalDoorLightDenied = mixLight(terminalDoorLightDenied, 0, 36, 50, 30);

export const terminalDoorOn = registerMix(n('terminal-door-on'),
	mixDraw(sprites.terminal_door_on, 9, 38, 0), mixOrder(2),
	mixLightSprite(sprites.light_terminal_door, 0x00ff00ff, 9, 38));
//	mixTerminalDoorLight);

export const terminalDoorDenied = registerMix(n('terminal-door-denied'),
	mixDraw(sprites.terminal_door_denied, 9, 38, 0),
	mixLightSprite(sprites.light_terminal_door, 0xff1200ff, 9, 38),
	mixOrder(4));

export const terminalDoorOff = doodad(n('terminal-door-off'),
	sprites.terminal_door_off, 9, 38, 0, mixOrder(3), mixInteract(-9, -38, 17, 19, 2));

//animated stable door
export const stableDoorLightGreen = registerMix(n('stable-door-lightGreen'), mixLight(0x0cff00ff, 0, 0, 50, 50));
export const stableDoorLightRed = registerMix(n('stable-door-lightRed'), mixLight(0xff0000ff, 0, 0, 50, 50));

export const stableWallDoorArc = doodad(n('stableWallDoorArc'), sprites.stableWalls$arcs_wallDoorArc, 31, 65, 0, mixFlags(EntityFlags.StaticY));
export const stableWallDoor = doodad(n('stable-wallDoor'), sprites.stableWalls$palettes_wallDoor, 0, 72, 0,
	mixColliders(
		collider(12, 0, 10, 0, true),
		collider(81, 0, 10, 0, true),
		collider(22, 0, 0, 5, true),
		collider(4, -5, 0, 5, true),
	),
	mixCover(0, -72, 0, 0),
	mixInteract(1, -38, 17, 19, 2),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough | EntityFlags.Interactive), mixOrder(1), stableWallTopChildLong);

export const stableWallDoorNoCol = doodad(n('stable-wallDoorNoCol'), sprites.stableWalls$palettes_wallDoor, 0, 72, 0,
	mixColliders(
		collider(12, 0, 10, 0, true),
		collider(81, 0, 10, 0, true),
	),
	mixCover(0, -72, 0, 0),
	mixInteract(1, -38, 17, 19, 2),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough), mixOrder(1), stableWallTopChildLong);

export const stableWallDoorNoCover = doodad(n('stableWallDoorNoCover'), sprites.stableWalls$palettes_wallDoor, 0, 72, 0,
	mixColliders(
		collider(12, 0, 10, 0, true),
		collider(81, 0, 10, 0, true),
		collider(22, 0, 0, 5, true),
		collider(4, -5, 0, 5, true),
	),
	mixInteract(1, -38, 17, 19, 2),
	mixFlags(EntityFlags.StaticY | EntityFlags.Interactive), mixOrder(1), stableWallTopChildLong);

export const stableWallDoorMedical = doodad(n('stableWallDoorMedical'), sprites.stableWalls$palettes_wallDoor, 0, 72, 2,
	mixColliders(
		collider(12, 0, 10, 0, true),
		collider(81, 0, 10, 0, true),
		collider(22, 0, 0, 5, true),
		collider(4, -5, 0, 5, true),
	),
	mixCover(0, -72, 0, 0),
	mixInteract(1, -38, 17, 19, 2),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough | EntityFlags.Interactive), mixOrder(1), stableWallTopChildLong);

export const stableWallDoorSecurity = doodad(n('stableWallDoorSecurity'), sprites.stableWalls$palettes_wallDoor, 0, 72, 1,
	mixColliders(
		collider(12, 0, 10, 0, true),
		collider(81, 0, 10, 0, true),
		collider(22, 0, 0, 5, true),
		collider(4, -5, 0, 5, true),
	),
	mixCover(0, -72, 0, 0),
	mixInteract(1, -38, 17, 19, 2),
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough | EntityFlags.Interactive), mixOrder(1), stableWallTopChildLong);


export const enum stableDoorAnimation {
	Closing = 0,
	Opening = 1,
	Closed = 2,
}

const stableDoorClosing = [22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
const stableDoorOpening = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
const stableDoorClosed = [0];

export const stableDoor = registerMix(n('stableDoor'),
	//mixCover(-48, -72, 96, 72),
	mixAnimation(sprites.stableDoor, 26, 21, 55, {
		repeat: false,
		animations: [ stableDoorClosing, stableDoorOpening, stableDoorClosed ]
	}),
	mixFlags(EntityFlags.SeeThrough | EntityFlags.StaticY));

export const stableDoorBottom = doodad(n('stable-door-bottom'), sprites.stableExtras_doorBottom, 19, -10, 0, mixOrder(-1));
export const stableDoorBottomTransp = doodad(n('stable-door-bottomTransp'), sprites.stableExtras_doorBottom2, 20, -8, 0);

export const enum stableDoorAlarmAnimation {
	sDoorAblank = 0,
	sDoorAon = 1,
}
const stableDoorAlarmBlank = [0];
const stableDoorAlarmOn = [2, 3, 4, 3, 2, 1];
const stableDoorAlarmOnDecontamination = [1];

export const stableDoorAlarm = registerMix(n('stableDoorAlarm'),
	mixOrder(2),
	mixAnimation(sprites.stableDoorAlarm, 8, -35, 69, {
		repeat: true,
		animations: [ stableDoorAlarmBlank, stableDoorAlarmOn ]
	}),
	mixFlags(EntityFlags.SeeThrough));

export const stableWallArcDecontamination = doodad(n('stableWallArcDecontamination'), sprites.stableWalls$arcs_wallDoorArcDecontamination, 39, 68, 0,
	mixColliders(
		collider(-54, -16, 30, 23, true),
		collider(24, -16, 30, 23, true)));
export const stableDoorAlarmDecontamination = registerMix(n('stableDoorAlarmDecontamination'),
	mixOrder(2),
	mixAnimation(sprites.stableDoorAlarmDecontamination, 8, 16, 71, {
		repeat: false,
		animations: [ stableDoorAlarmBlank, stableDoorAlarmOnDecontamination ]
	}));
export const stableDoorDecontaminationSpray = registerMix(n('stableDoorDecontaminationSpray'),
	mixAnimation(sprites.stableWallArcDecontamination_spray, 16, 26, 56, {
		repeat: false,
	}));

export const stableElevatorOpen = doodad(n('stable-elevator-open'), sprites.stableWalls_wallElevator, 0, 72, 0,
	mixColliders(
		collider(0, -26, 24, 26, true),
		collider(70, -26, 24, 26, true),
	), mixFlags(EntityFlags.StaticY), stableWallTopChildLong);

export const stableElevatorShadow = doodad(n('stableElevatorShadow'), sprites.stableExtras_elevatorShadow, 0, 49, 0);

export const elevatorFloor = decalOffset(n('elevatorFloor'), sprites.elevator_floor, 25, 4);
export const elevatorTop = decalOffset(n('elevatorTop'), sprites.elevator_top, 70, 171);

export const elevatorlamp = registerMix(n('elevatorlamp'),
	mixDraw(sprites.stableExtras_elevatorlamp, 11, 60),
	mixLightSprite(sprites.elevatorlamp, WHITE, 11, 60),
	mixNeonLight, mixOrder(1));

export const stableElevatorClosed = doodad(n('stableElevatorClosed'), sprites.stableWalls_wallElevatorClosed, 4, 52, 0,
	mixColliderRect(0, -24, 32, 24, true), mixOrder(1));
export const stableElevatorClosed2 = doodad(n('stableElevatorClosed2'), sprites.stableWalls_wallElevatorClosed2, -6, 38, 0, mixOrder(1));


export const stableJailBarsWall = doodad(n('stableJailBarsWall'), sprites.stableSecurity_jailWall, 0, 73, 0, mixOrder(1),
	mixColliders(
		collider(3, -7, 51, 13),
		collider(100, -7, 16, 13)
	));
export const stableJailBarsDoor = doodad(n('stableJailBarsDoor'), sprites.stableSecurity_jailDoor, 23, 53, 0, mixOrder(2));

export const stableSecurityMonitor = doodad(n('stableSecurityMonitor'), sprites.stableSecurity_monitor, 0, 58, 0, mixColliderRect(-10, 0, 84, 13), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const stableSecurityMonitorShadow = doodad(n('stableSecurityMonitorShadow'), sprites.stableSecurity_monitorShadow, -3, 48, 0, mixOrder(3), mixFlags(EntityFlags.SeeThrough));
export const stableSecurityMonitorScan = registerMix(n('stableSecurityMonitorScan'),
	mixAnimation(sprites.stableSecurity_monitorScanlines, 6, -3, 48), mixOrder(2), mixFlags(EntityFlags.SeeThrough));

export const stableGardenUVlight = doodad(n('gardenUVlight'), sprites.stablePower_uvlight, 74, 62, 0, mixLightSprite(sprites.light_uvlight, 0x9000ffff, 68, 56), mixColliderRect(-79, -24, 159, 29));
export const stableGardenUVlightVertical1 = doodad(n('stableGardenUVlightVertical1'), sprites.stablePower_uvlightVertical1, 22, 138, 0, mixLightSprite(sprites.light_uvlightVertical, 0x9000ffff, 22, 125), mixColliderRect(-24, -2, 49, 10));
export const stableGardenUVlightVertical2 = doodad(n('stableGardenUVlightVertical2'), sprites.stablePower_uvlightVertical2, 10, 39-7, 0, mixColliderRect(-24, -2+7, 49, 10));

export const stableGardenUVlightLight = registerMix(n('stableGardenUVlightLight'),
	mixLight(0x9000ffff, 0, 0, 450, 175));
export const stableGardenUVlightLightVertical = registerMix(n('stableGardenUVlightLightVertical'),
	mixLight(0x9000ffff, 0, 0, 175, 450));

export const gardenLeika1 = doodad(n('gardenLeika1'), sprites.stableGarden_leika1, 19, 20, 0, mixColliderRounded(-16, -14, 36, 18, 5));
export const gardenLeika2 = doodad(n('gardenLeika2'), sprites.stableGarden_leika2, 14, 20, 0, mixColliderRounded(-21, -14, 36, 18, 5));
export const gardenLeika3 = doodad(n('gardenLeika3'), sprites.stableGarden_leika3, 10, 27, 0);
export const gardenLeika4 = doodad(n('gardenLeika4'), sprites.stableGarden_leika4, 7, 20, 0, mixOrder(1));
export const gardenPochva1 = doodad(n('gardenPochva1'), sprites.stableGarden_pochva1, 12, 29, 0, mixColliderRounded(-16, -14, 35, 18, 5));
export const gardenPochva2 = doodad(n('gardenPochva2'), sprites.stableGarden_pochva2, 12, 29, 0, mixColliderRounded(-16, -14, 35, 18, 5));
export const gardenPochva3 = doodad(n('gardenPochva3'), sprites.stableGarden_pochva3, 12, 23, 0, mixColliderRounded(-16, -14, 35, 18, 5));
export const gardenPochva4 = doodad(n('gardenPochva4'), sprites.stableGarden_pochva4, 12, 23, 0, mixColliderRounded(-16, -14, 35, 18, 5));
export const gardenPochva5 = doodad(n('gardenPochva5'), sprites.stableGarden_pochva5, 16, 20, 0, mixColliderRect(-20, -16, 40, 20));
export const gardenPochva6 = doodad(n('gardenPochva6'), sprites.stableGarden_pochva6, 14, 25, 0, mixOrder(1));
export const gardenTomat = doodad(n('gardenTomat'), sprites.stableGarden_tomat, 4, 7, 0);
export const gardenTomatPlant = doodad(n('gardenTomatPlant'), sprites.stableGarden_tomatPlant, 17, 42, 0, mixColliderRect(-25, -1, 49, 26));
//planted in pot trees = tree1 Y 73+18, tree2 Y 71+18, tree3 Y 72+18
const stableTreeCollider = mixColliderRounded(-13, -2, 26, 5, 4);
export const gardenTree1A = doodad(n('gardenTree1A'), sprites.stableGarden_trees_tree1, 25, 75, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree1B = doodad(n('gardenTree1B'), sprites.stableGarden_trees_tree1, 25, 75, 1, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree1C = doodad(n('gardenTree1C'), sprites.stableGarden_trees_tree1, 25, 75, 2, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree2A = doodad(n('gardenTree2A'), sprites.stableGarden_trees_tree2, 23, 74, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree2B = doodad(n('gardenTree2B'), sprites.stableGarden_trees_tree2, 23, 74, 1, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree2C = doodad(n('gardenTree2C'), sprites.stableGarden_trees_tree2, 23, 74, 2, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree3A = doodad(n('gardenTree3A'), sprites.stableGarden_trees_tree3, 23, 75, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree3B = doodad(n('gardenTree3B'), sprites.stableGarden_trees_tree3, 23, 75, 1, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);
export const gardenTree3C = doodad(n('gardenTree3C'), sprites.stableGarden_trees_tree3, 23, 75, 2, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider);

export const gardenBush1 = doodad(n('gardenBush1'), sprites.stableGarden_trees_bush1, 13, 20, 0, mixColliderRounded(-14, -8, 30, 12, 5));
export const gardenBush2 = doodad(n('gardenBush2'), sprites.stableGarden_trees_bush2, 13, 20, 0, mixColliderRounded(-14, -8, 30, 12, 5));
export const gardenBush3 = doodad(n('gardenBush3'), sprites.stableGarden_trees_bush3, 12, 19, 0, mixColliderRounded(-14, -8, 30, 12, 5));

export const gardenFlower1A = doodad(n('gardenFlower1A'), sprites.stableGarden_trees_flower1A, 2, 8, 0);
export const gardenFlower1B = doodad(n('gardenFlower1B'), sprites.stableGarden_trees_flower1B, 5, 8, 0);
export const gardenFlower1C = doodad(n('gardenFlower1C'), sprites.stableGarden_trees_flower1C, 5, 8, 0);
export const gardenFlower2A = doodad(n('gardenFlower2A'), sprites.stableGarden_trees_flower2A, 4, 12, 0);
export const gardenFlower2B = doodad(n('gardenFlower2B'), sprites.stableGarden_trees_flower2B, 4, 12, 0);
export const gardenFlower2C = doodad(n('gardenFlower2C'), sprites.stableGarden_trees_flower2C, 4, 11, 0);

export const gardenTreeMainBase = doodad(n('gardenTreeMainBase'), sprites.stableGarden_trees_treeMainBase, 98, 18, 0);
export const gardenTreeMainTrunk = doodad(n('gardenTreeMainTrunk'), sprites.stableGarden_trees_treeMainTrunk, 49, 140, 0, mixCover(-40, -150, 90, 120), mixColliderRounded(-45, -32, 91, 63, 5), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const gardenTreeMainListva = doodad(n('gardenTreeMainListva'), sprites.stableGarden_trees_treeMainListva, 113, 277, 0, mixCover(-100, -256, 218, 194), mixOrder(3), mixFlags(EntityFlags.SeeThrough));
//export const gardenTreeMainShadow = doodad(n('gardenTreeMainShadow'), sprites.stableGarden_trees_treeMainShadow, 112, 140, 0, mixOrder(3));
export const gardenTreeMainShadow = registerMix(n('gardenTreeMainShadow'), mixDrawShadow(sprites.stableGarden_trees_treeMainShadow, 112, 140), mixOrder(2));

export const gardenZemlya1 = doodad(n('gardenZemlya1'), sprites.stableGarden_zemlya1, 65, 11, 0, mixColliderRect(-73, -1, 145, 26));
export const gardenZemlya2 = doodad(n('gardenZemlya2'), sprites.stableGarden_zemlya2, 17, 11, 0, mixColliderRect(-25, -1, 47+2, 128));

export const gardenZemlya3 = doodad(n('gardenZemlya3'), sprites.stableGarden_zemlya3, 65, 11, 0, mixColliderRect(-73, -1, 145, 50));
export const gardenZemlya4 = doodad(n('gardenZemlya4'), sprites.stableGarden_zemlya4, 32, 11, 0, mixColliderRect(-40, -1, 78, 128));
export const gardenZemlya5 = doodad(n('gardenZemlya5'), sprites.stableGarden_zemlya5, 30, 11, 0, mixColliderRect(-38, -1, 78, 50));

// TODO: remove?
//const CCCCCCCCCCC = mixChildrenDraw([
//	{ drawMix: mixDraw(sprites.stableGarden$treefruit_apples1A, 22, 55), mixOrder(1)}, mixOrder(1)
//], mixOrder(1));
//export const gardenTree3CCCCCC = doodad(n('gardenTree3CCCCCC'), sprites.stableGarden_trees_tree3, 23, 75, 2, mixOrder(1), mixFlags(EntityFlags.SeeThrough), stableTreeCollider, CCCCCCCCCCC);

export const gardenApples1A = doodad(n('gardenApples1A'), sprites.stableGarden$treefruit_apples1A, 22, 52, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenApples2B = doodad(n('gardenApples2B'), sprites.stableGarden$treefruit_apples2B, 23, 55, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenApples3C = doodad(n('gardenApples3C'), sprites.stableGarden$treefruit_apples3C, 21, 59, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenOranges2C = doodad(n('gardenOranges2C'), sprites.stableGarden$treefruit_oranges2C, 23, 55, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenOranges3A = doodad(n('gardenOranges3A'), sprites.stableGarden$treefruit_oranges3A, 21, 59, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenOranges3B = doodad(n('gardenOranges3B'), sprites.stableGarden$treefruit_oranges3B, 21, 59, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenLemons1B = doodad(n('gardenLemons1B'), sprites.stableGarden$treefruit_lemons1B, 24, 44, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenLemons1C = doodad(n('gardenLemons1C'), sprites.stableGarden$treefruit_lemons1C, 24, 44, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));
export const gardenLemons2A = doodad(n('gardenLemons2A'), sprites.stableGarden$treefruit_lemons2A, 23, 41, 0, mixOrder(2), mixFlags(EntityFlags.SeeThrough));


export const stableGardenPlantGrape1 = doodad(n('stableGardenPlantGrape1'), sprites.stableGarden_plants_grape, 56, 41, 0, mixColliderRect(-65, -7, 130, 13), mixOrder(1));
export const stableGardenPlantGrape2 = doodad(n('stableGardenPlantGrape2'), sprites.stableGarden_plants_grape, 56, 41, 1, mixColliderRect(-65, -7, 130, 13), mixOrder(1));
export const stableGardenPlantPotato1 = doodad(n('stableGardenPlantPotato1'), sprites.stableGarden_plants_potato1, 10, 21, 0);
export const stableGardenPlantPotato1Flip = doodad(n('stableGardenPlantPotato1Flip'), sprites.stableGarden_plants_potato1flip, 10, 21, 0);
export const stableGardenPlantPotatoGrown = doodad(n('stableGardenPlantPotatoGrown'), sprites.stableGarden_plants_potatoGrown, 13, 29, 0);
export const stableGardenPlantPotatoGrownFlip = doodad(n('stableGardenPlantPotatoGrownFlip'), sprites.stableGarden_plants_potatoGrownFlip, 13, 29, 0);
export const stableGardenPlantPumpkinsFlower1 = doodad(n('stableGardenPlantPumpkinsFlower1'), sprites.stableGarden_plants_pumpkinsFlower1, 4, 2, 0);
export const stableGardenPlantPumpkinsFlower2 = doodad(n('stableGardenPlantPumpkinsFlower2'), sprites.stableGarden_plants_pumpkinsFlower2, 4, 2, 0);
export const stableGardenPlantPumpkinsFlower3 = doodad(n('stableGardenPlantPumpkinsFlower3'), sprites.stableGarden_plants_pumpkinsFlower3, 4, 2, 0);
export const stableGardenPlantPumpkinsFlower4 = doodad(n('stableGardenPlantPumpkinsFlower4'), sprites.stableGarden_plants_pumpkinsFlower4, 4, 2, 0);
export const stableGardenPlantPumpkins1 = doodad(n('stableGardenPlantPumpkins1'), sprites.stableGarden_plants_pumpkins1, 4, 4, 0);
export const stableGardenPlantPumpkins2 = doodad(n('stableGardenPlantPumpkins2'), sprites.stableGarden_plants_pumpkins2, 4, 4, 0);
export const stableGardenPlantPumpkins3 = doodad(n('stableGardenPlantPumpkins3'), sprites.stableGarden_plants_pumpkins3, 7, 9, 0, mixColliderRounded(-7, -3, 13, 10, 3, false));
export const stableGardenPlantPumpkins3Flip = doodad(n('stableGardenPlantPumpkins3Flip'), sprites.stableGarden_plants_pumpkins3flip, 7, 9, 0, mixColliderRounded(-7, -3, 27, 10, 3, false));
export const stableGardenPlantPumpkins4 = doodad(n('stableGardenPlantPumpkins4'), sprites.stableGarden_plants_pumpkins4, 7, 12, 0, mixColliderRounded(-7, -3, 13, 10, 3, false));
export const stableGardenPlantPumpkinsGrown = doodad(n('stableGardenPlantPumpkinsGrown'), sprites.stableGarden_plants_pumpkinsGrown, 18, 18, 0, mixColliderRounded(-25, -13, 54, 25, 3, false));
export const stableGardenPlantRadish1 = doodad(n('stableGardenPlantRadish1'), sprites.stableGarden_plants_radish1, 4, 10, 0);
export const stableGardenPlantRadish1Flip = doodad(n('stableGardenPlantRadish1Flip'), sprites.stableGarden_plants_radish1flip, 4, 10, 0);
export const stableGardenPlantRadish2 = doodad(n('stableGardenPlantRadish2'), sprites.stableGarden_plants_radish2, 4, 8, 0);
export const stableGardenPlantRadish2Flip = doodad(n('stableGardenPlantRadish2Flip'), sprites.stableGarden_plants_radish2flip, 4, 8, 0);
export const stableGardenPlantRadish3 = doodad(n('stableGardenPlantRadish3'), sprites.stableGarden_plants_radish3, 3, 6, 0);
export const stableGardenPlantSapling = doodad(n('stableGardenPlantSapling'), sprites.stableGarden_plants_sapling, 7, 7, 0);

export const stableDecontaminationSuits = doodad(n('stableDecontaminationSuits'), sprites.stableDecon_suits, 30, 52, 0, mixColliderRect(-35, -11, 80, 14));
export const stableDecontaminationSuitsOpen = doodad(n('stableDecontaminationSuitsOpen'), sprites.stableDecon_suitsOpen, 30, 59, 0, mixColliderRect(-35, -11, 80, 14));
export const stableDecontaminationSuitsHelmets = doodad(n('stableDecontaminationSuitsHelmets'), sprites.stableDecon_helmets, 15, 64, 0, mixColliderRect(-20, -23, 40, 27));

export const trashPizzaBox = doodad(n('trashPizzaBox'), sprites.trash_pizzabox, 19, 3, 0);
export const trashCan1 = doodad(n('trashCan1'), sprites.trash_can1, 3, 11, 0);
export const trashCan2 = doodad(n('trashCan2'), sprites.trash_can2, 3, 10, 0);
export const trashCan3 = doodad(n('trashCan3'), sprites.trash_can3, 7, 10, 0);
export const trashCan4 = doodad(n('trashCan4'), sprites.trash_can4, 7, 12, 0);
export const trashCan5 = doodad(n('trashCan5'), sprites.trash_can5, 7, 12, 0);
export const trashCan6 = doodad(n('trashCan6'), sprites.trash_can6, 5, 6, 0);
export const trashCan7 = doodad(n('trashCan7'), sprites.trash_can7, 7, 11, 0);
export const trashCan8 = doodad(n('trashCan8'), sprites.trash_can8, 5, 6, 0);
export const trashCan9 = doodad(n('trashCan9'), sprites.trash_can9, 5, 6, 0);
export const trashCan10 = doodad(n('trashCan10'), sprites.trash_can10, 5, 11, 0);
export const trashCan11 = doodad(n('trashCan11'), sprites.trash_can11, 4, 6, 0);
export const trashCan12 = doodad(n('trashCan12'), sprites.trash_can12, 5, 11, 0);

export const trashBychki1 = doodad(n('trashBychki1'), sprites.trash_cigs1, 5, -6, 0);
export const trashBychki2 = doodad(n('trashBychki2'), sprites.trash_cigs2, 5, -6, 0);
export const trashBychki3 = doodad(n('trashBychki3'), sprites.trash_cigs3, 7, -6, 0);
export const trashBychki4 = doodad(n('trashBychki4'), sprites.trash_cigs4, 13, -6, 0);

export const stableSofa1Left = doodad(n('stableSofa1Left'), sprites.stableSofa_sofa1Left, -6, 19, 0, mixColliderRect(10, -4, 30, 10));

export const stableSofa2Left = doodad(n('stableSofa1Lef2'), sprites.stableSofa_sofa2Left, 0, 118, 0,
	mixColliders(
		collider(10, -4, 30, 10),
		collider(0, -100, 22, 100, true, true)
	));

export const stableSofaL1 = doodad(n('stableSofaL1'), sprites.stableSofa_sofaL1, 0, 20, 0, mixColliderRect(-8, -4, 26, 25));
export const stableSofaL2 = doodad(n('stableSofaL2'), sprites.stableSofa_sofaL2, 0, 134, 0, mixColliderRect(11, -10, 159, 19));
export const stableSofaL3 = doodad(n('stableSofaL3'), sprites.stableSofa_sofaL3, 0, 18, 0, mixColliderRect(-8, -4, 46, 10));
export const stableSofaL4 = doodad(n('stableSofaL4'), sprites.stableSofa_sofaL4, -3, -8, 0, mixColliderRect(152, 2, 18, 100));

export const stableSecurityBed = doodad(n('stableSecurityBed'), sprites.stableSecurity_bed, 30, 10, 0, mixOrder(1));
export const stableSecurityBedSide1	 = doodad(n('stableSecurityBedSide1'), sprites.stableSecurity_bedside1, 34, 65 - 31, 0, mixOrder(1), mixColliderRect(-36, -22, 10, 38));
export const stableSecurityBedSide2 = doodad(n('stableSecurityBedSide2'), sprites.stableSecurity_bedside2, -30, 65 - 31, 0, mixOrder(1), mixColliderRect(27, -22, 10, 38));

const bookshelfLight = mixLight(0xffffff80, -25, -25, 250, 175);
const bookshelfLongLight = mixLight(0xffffff80, -50, -25, 525, 175);
const bookshelfInteract = mixInteract(3, -59, 47, 58, 2);
const bookshelfInteractLong = mixInteract(3, -59, 96, 58, 2);
const bookshelfInteractSide = mixInteract(2, -73, 15, 98, 2);
const bookshelfInteractSideLong = mixInteract(2, -73, 15, 134, 2);

export const stableLibraryBookshelf1 = registerMix(n('stableLibraryBookshelf1'), mixDraw(sprites.stableLibrary_bookshelf1, 0, 74), mixColliderRect(-8, -12, 69, 19), mixLightSprite(sprites.bookshelf_light, 0xffffffff, 0, 74), bookshelfLight, mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteract, giveBook);
export const stableLibraryBookshelf2 = registerMix(n('stableLibraryBookshelf2'), mixDraw(sprites.stableLibrary_bookshelf2, 0, 74), mixColliderRect(-8, -12, 69, 19), mixLightSprite(sprites.bookshelf_light, 0xffffffff, 0, 74), bookshelfLight, mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteract, giveBook);
export const stableLibraryBookshelf3 = registerMix(n('stableLibraryBookshelf3'), mixDraw(sprites.stableLibrary_bookshelf3, 0, 74), mixColliderRect(-8, -12, 69, 19), mixLightSprite(sprites.bookshelf_light, 0xffffffff, 0, 74), bookshelfLight, mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteract, giveBook);
export const stableLibraryBookshelfLong1 = registerMix(n('stableLibraryBookshelfLong1'), mixDraw(sprites.stableLibrary_bookshelfLong1, 0, 74), mixColliderRect(-8, -12, 118, 19), mixLightSprite(sprites.bookshelfLong_light, 0xffffffff, 0, 74), bookshelfLongLight, mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteractLong, giveBook);
export const stableLibraryBookshelfLong2 = registerMix(n('stableLibraryBookshelfLong2'), mixDraw(sprites.stableLibrary_bookshelfLong2, 0, 74), mixColliderRect(-8, -12, 118, 19), mixLightSprite(sprites.bookshelfLong_light, 0xffffffff, 0, 74), bookshelfLongLight, mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteractLong, giveBook);
export const stableLibraryBookshelfLong3 = registerMix(n('stableLibraryBookshelfLong3'), mixDraw(sprites.stableLibrary_bookshelfLong3, 0, 74), mixColliderRect(-8, -12, 118, 19), mixLightSprite(sprites.bookshelfLong_light, 0xffffffff, 0, 74), bookshelfLongLight, mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteractLong, giveBook);
export const stableLibraryBookshelfSide = doodad(n('stableLibraryBookshelfSide'), sprites.stableLibrary_bookshelfSide, 0, 75, 0, mixColliderRect(-12, -4, 44, 36), mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteractSide, giveBook);
export const stableLibraryBookshelfSide2 = doodad(n('stableLibraryBookshelfSide2'), sprites.stableLibrary_bookshelfSide2, 0, 75, 0, mixColliderRect(-12, -4, 44, 36), mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteractSide, giveBook);
export const stableLibraryBookshelfSideLong = doodad(n('stableLibraryBookshelfSideLong'), sprites.stableLibrary_bookshelfSideLong, 0, 75, 0, mixColliderRect(-12, -4, 44, 76), mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteractSideLong, giveBook);
export const stableLibraryBookshelfSideLong2 = doodad(n('stableLibraryBookshelfSideLong2'), sprites.stableLibrary_bookshelfSideLong2, 0, 75, 0, mixColliderRect(-12, -4, 44, 76), mixFlags(EntityFlags.SeeThrough | EntityFlags.Interactive), bookshelfInteractSideLong, giveBook);

export const stableLibraryBook1 = doodad(n('stableLibraryBook1'), sprites.stableLibrary_book1, 0, 0, 0, mixOrder(1), mixInteract(1, 1, 13, 15, 2));
export const stableLibraryBook1Tall = doodad(n('stableLibraryBook1Tall'), sprites.stableLibrary_book1, 0, 6, 0, mixOrder(1), mixInteract(1, -5, 13, 15, 2));
export const stableLibraryBook2 = doodad(n('stableLibraryBook2'), sprites.stableLibrary_book2, 0, 0, 0, mixOrder(1), mixInteract(1, 1, 13, 15, 2));
export const stableLibraryBook2Tall = doodad(n('stableLibraryBook2Tall'), sprites.stableLibrary_book2, 0, 7, 0, mixOrder(1), mixInteract(1, -6, 13, 15, 2));
export const stableLibraryBookOpen1 = doodad(n('stableLibraryBookOpen1'), sprites.stableLibrary_bookOpen1, 0, 10, 0, mixOrder(1), mixInteract(1, -9, 11, 16, 2));
export const stableLibraryBookOpen2 = doodad(n('stableLibraryBookOpen2'), sprites.stableLibrary_bookOpen2, 0, 5, 0, mixOrder(1), mixInteract(1, -4, 11, 16, 2));
export const stableLibraryBookOpen3 = doodad(n('stableLibraryBookOpen3'), sprites.stableLibrary_bookOpen3, 0, 5, 0, mixOrder(1), mixInteract(1, -4, 24, 18, 2));
export const stableLibraryBookOpen3Tall = doodad(n('stableLibraryBookOpen3Tall'), sprites.stableLibrary_bookOpen3, 0, 9, 0, mixOrder(1), mixInteract(1, -8, 24, 18, 2));
export const stableLibraryBookPile1 = doodad(n('stableLibraryBookPile1'), sprites.stableLibrary_bookPile1, 0, 17, 0, mixOrder(1), mixInteract(1, -16, 15, 17, 2));
export const stableLibraryBookPile1Tall = doodad(n('stableLibraryBookPile1Tall'), sprites.stableLibrary_bookPile1, 0, 25, 0, mixOrder(1), mixInteract(1, -24, 15, 17, 2));
export const stableLibraryBookPile2 = doodad(n('stableLibraryBookPile2'), sprites.stableLibrary_bookPile2, 0, 24, 0, mixOrder(1), mixInteract(1, -23, 15, 17, 2));
export const stableLibraryBookPile2Tall = doodad(n('stableLibraryBookPile2Tall'), sprites.stableLibrary_bookPile2, 0, 33, 0, mixOrder(1), mixInteract(1, -32, 15, 17, 2));

export const stablePillar = doodad(n('stablePillar'), sprites.stableExtras_pillar, 27, 112, 0);
export const stablePillarBase = doodad(n('stablePillarBase'), sprites.stableExtras_pillarBase, 32, 3, 0, mixColliderRect(-38, 2, 75, 48, true));

export const stableStairsL1 = doodad(n('stableStairsL1'), sprites.stairs_concreteL1, 0, -1, 0);
export const stableStairsL2 = doodad(n('stableStairsL2'), sprites.stairs_concreteL2, 0, -1, 0);
export const stableStairsVertical1 = doodad(n('stableStairsVertical1'), sprites.stairs_concreteV1, 0, -6, 0);
export const stableStairsVertical2 = doodad(n('stableStairsVertical2'), sprites.stairs_concreteV2, -2, -6, 0);
export const stableStairsVertical3 = doodad(n('stableStairsVertical3'), sprites.stairs_concreteV3, 0, -6, 0);
export const stableStairsLeft = doodad(n('stableStairsLeft'), sprites.stairs_darktileLeft, 5, -1, 0);
export const stableStairsRight = doodad(n('stableStairsRight'), sprites.stairs_darktileRight, 0, -1, 0);


export const stableRailingMiddleLeftFix = doodad(n('stableRailingMiddleLeftFix'), sprites.railings_stableMiddleLeftFix, 5, 23, 0, mixOrder(1));
export const stableRailingLeft = doodad(n('stableRailingLeft'), sprites.railings_stableLeft, -8, 24, 0, mixColliderRect(14, -2, 0, 6));
export const stableRailingRight = doodad(n('stableRailingRight'), sprites.railings_stableRight, -10, 24, 0, mixColliderRect(0, -2, 16, 6));
export const stableRailingVertical = doodad(n('stableRailingVertical'), sprites.railings_stableVertical, 0, 24, 0, mixColliderRect(-10, 1, 28, 57), mixOrder(1));
export const stableRailingVerticalLeft = doodad(n('stableRailingVerticalLeft'), sprites.railings_stableVerticalLeft, 5, 21, 0, mixColliderRect(-16, 2, 28, 47));
export const stableRailingVerticalRight = doodad(n('stableRailingVerticalRight'), sprites.railings_stableVerticalRight, -3, 21, 0, mixColliderRect(-8, 2, 28, 47));
export const stableRailingOvermareLeft = doodad(n('stableRailingOvermareLeft'), sprites.railings_stableOvermareLeft, 0, 28, 0, mixColliderRect(-20, -2, 105, 12, true, true), mixOrder(1));
export const stableRailingOvermareRight = doodad(n('stableRailingOvermareRight'), sprites.railings_stableOvermareRight, 0, 28, 0, mixColliderRect(-11, -2, 105, 12, true, true), mixOrder(1));

export const stableRailingBackLeft = doodad(n('stableRailingBackLeft'), sprites.railings_stableBackLeft, 2, 23, 0,
	mixColliders(
		collider(-9, -2, 47, 6),
		collider(-9, 7, 17, 12),
	));
export const stableRailingBackLeftRight1 = doodad(n('stableRailingBackLeftRight1'), sprites.railings_stableBackLeftRight1, 0, 23, 0, mixColliderRect(-7, -2, 41, 6));
export const stableRailingBackLeft2 = doodad(n('stableRailingBackLeft2'), sprites.railings_stableBackLeft2, 4, 23, 0, mixColliderRect(-11, -2, 17, 21));
export const stableRailingBackLeft3 = doodad(n('stableRailingBackLeft3'), sprites.railings_stableBackLeft3, 4, 23, 0, mixColliderRect(-11, -2, 47, 6));
export const stableRailingBackLeft4 = doodad(n('stableRailingBackLeft4'), sprites.railings_stableBackLeft4, 2, 23, 0, mixColliderRect(-9, -2, 17, 30));
export const stableRailingBackMiddle = doodad(n('stableRailingBackMiddle'), sprites.railings_stableBackMiddle, 0, 23, 0, mixColliderRect(-7, -2, 42, 6));
export const stableRailingBackRight = doodad(n('stableRailingBackRight'), sprites.railings_stableBackRight, 0, 23, 0,
	mixColliders(
		collider(-7, -2, 47, 6),
		collider(23, 7, 17, 12),
	));
export const stableRailingBackRight2 = doodad(n('stableRailingBackRight2'), sprites.railings_stableBackRight2, 0, 23, 0, mixColliderRect(-7, -2, 17, 21));
export const stableRailingBackRight3 = doodad(n('stableRailingBackRight3'), sprites.railings_stableBackRight3, -2, 23, 0, mixColliderRect(-5, -2, 47, 6));
export const stableRailingBackRight4 = doodad(n('stableRailingBackRight4'), sprites.railings_stableBackRight4, 4, 23, 0, mixColliderRect(-9, -2, 17, 30));
export const stableRailingFrontLeft = doodad(n('stableRailingFrontLeft'), sprites.railings_stableFrontLeft, 3, 48, 0,
	mixColliderRect(-9, -26, 17, 51));
export const stableRailingFrontLeft1 = doodad(n('stableRailingFrontLeft1'), sprites.railings_stableFrontLeft1, 0, 50, 0, mixColliderRect(-7, -29, 48, 30));
export const stableRailingFrontLeft2 = doodad(n('stableRailingFrontLeft2'), sprites.railings_stableFrontLeft2, 2, 50, 0);
export const stableRailingFrontLeft3 = doodad(n('stableRailingFrontLeft3'), sprites.railings_stableFrontLeft3, -2, 50, 0, mixColliderRect(-5, -29, 46, 30));
export const stableRailingFrontLeft4 = doodad(n('stableRailingFrontLeft4'), sprites.railings_stableFrontLeft4, 2, 19, 0, mixColliderRect(-9, -2, 18, 24));
export const stableRailingFrontRight4 = doodad(n('stableRailingFrontRight4'), sprites.railings_stableFrontRight4, 4, 19, 0, mixColliderRect(-10, -2, 18, 24));
export const stableRailingFrontMiddle = doodad(n('stableRailingFrontMiddle'), sprites.railings_stableFrontMiddle, 0, 26, 0, mixColliderRect(-7, -5, 45, 30));
export const stableRailingFrontRight = doodad(n('stableRailingFrontRight'), sprites.railings_stableFrontRight, 0, 48, 0,
	mixColliderRect(23, -26, 17, 51));
export const stableRailingFrontRight1 = doodad(n('stableRailingFrontRight1'), sprites.railings_stableFrontRight1, 3, 50, 0, mixColliderRect(-10, -29, 48, 30));
export const stableRailingFrontRight2 = doodad(n('stableRailingFrontRight2'), sprites.railings_stableFrontRight2, 3, 50, 0);
export const stableRailingFrontRight3 = doodad(n('stableRailingFrontRight3'), sprites.railings_stableFrontRight3, 3, 50, 0, mixColliderRect(-10, -29, 46, 30));
export const stableRailingSideLeft = doodad(n('stableRailingSideLeft'), sprites.railings_stableSideLeft, 3, 24, 0, mixColliderRect(-9, -2, 17, 21));
export const stableRailingSideRight = doodad(n('stableRailingSideRight'), sprites.railings_stableSideRight, 2, 24, 0, mixColliderRect(-9, -2, 17, 21));
export const stableRailingFrontEntranceLeft = doodad(n('stableRailingFrontEntranceLeft'), sprites.railings_stableFrontEntranceLeft, -8, 27, 0);
export const stableRailingFrontEntranceRight = doodad(n('stableRailingFrontEntranceRight'), sprites.railings_stableFrontEntranceRight, 0, 27, 0);
export const stableRailingFrontEntranceLeft2 = doodad(n('stableRailingFrontEntranceLeft2'), sprites.railings_stableFrontLeft4, 2, 23, 0, mixColliderRect(-9, 5, 17, 14));
export const stableRailingFrontEntranceRight2 = doodad(n('stableRailingFrontEntranceRight2'), sprites.railings_stableFrontRight4, 4, 23, 0, mixColliderRect(-9, 5, 17, 14));

export const stableRailingFrontMechanicusLeft = doodad(n('stableRailingFrontMechanicusLeft'), sprites.railings_stableFrontMechanicusLeft, 0, 26, 0, mixColliderRect(-7, -5, 45 + 5, 30));
export const stableRailingFrontMechanicusLeft2 = doodad(n('stableRailingFrontMechanicusLeft2'), sprites.railings_stableFrontMechanicusLeft2, 0, 26, 0, mixColliderRect(-7 + 3, -5, 45, 30));
export const stableRailingFrontMechanicusRight = doodad(n('stableRailingFrontMechanicusRight'), sprites.railings_stableFrontMechanicusRight, 0, 26, 0, mixColliderRect(-7, -5, 45 + 5, 30));
export const stableRailingFrontMechanicusRight2 = doodad(n('stableRailingFrontMechanicusRight2'), sprites.railings_stableFrontMechanicusRight2, 0, 26, 0, mixColliderRect(-7, -5, 45, 30));

export const stableBorderVertical = doodad(n('stableBorderVertical'), sprites.stableExtras_borderVertical, 0, -9, 0);
export const stableBorderHorizontal = doodad(n('stableBorderHorizontal'), sprites.stableExtras_borderHorizontal, 0, -8, 0);
export const stableBorderZig1 = doodad(n('stableBorderZig1'), sprites.stableExtras_borderZig1, 0, -8, 0, mixOrder(1));
export const stableBorderZig2 = doodad(n('stableBorderZig2'), sprites.stableExtras_borderZig2, 0, -8, 0, mixOrder(1));
export const stableBorderCorner1 = doodad(n('stableBorderCorner1'), sprites.stableExtras_borderCorner1, 0, -8, 0);
export const stableBorderCorner2 = doodad(n('stableBorderCorner2'), sprites.stableExtras_borderCorner2, 0, -8, 0);
export const stableBorderCorner3 = doodad(n('stableBorderCorner3'), sprites.stableExtras_borderCorner3, 0, -9, 0);
export const stableBorderCorner4 = doodad(n('stableBorderCorner4'), sprites.stableExtras_borderCorner4, 0, -9, 0);
export const stableBorderCorner1B = doodad(n('stableBorderCorner1B'), sprites.stableExtras_borderCorner1B, 0, -8, 0);
export const stableBorderCorner2B = doodad(n('stableBorderCorner2B'), sprites.stableExtras_borderCorner2B, 0, -8, 0);

const stableFurDresCol1 = mixColliderRect(-24, -4, 47, 16);
const stableFurDresCol2 = mixColliderRect(-16, -4, 34, 36);
export const stableFurnitureDresserFront1 = doodad(n('stableFurnitureDresserFront1'), sprites.stableFurniture_dresserFront1, 19, 35, 0, stableFurDresCol1);
export const stableFurnitureDresserFront2 = doodad(n('stableFurnitureDresserFront2'), sprites.stableFurniture_dresserFront2, 19, 35, 0, stableFurDresCol1);
export const stableFurnitureDresserBack = doodad(n('stableFurnitureDresserBack'), sprites.stableFurniture_dresserBack, 19, 35, 0, stableFurDresCol1);
export const stableFurnitureDresserLeft1 = doodad(n('stableFurnitureDresserLeft1'), sprites.stableFurniture_dresserLeft1, 8, 31, 0, stableFurDresCol2);
export const stableFurnitureDresserLeft2 = doodad(n('stableFurnitureDresserLeft2'), sprites.stableFurniture_dresserLeft2, 8, 31, 0, stableFurDresCol2);
export const stableFurnitureDresserRight1 = doodad(n('stableFurnitureDresserRight1'), sprites.stableFurniture_dresserRight1, 8, 31, 0, stableFurDresCol2);
export const stableFurnitureDresserRight2 = doodad(n('stableFurnitureDresserRight2'), sprites.stableFurniture_dresserRight2, 8, 31, 0, stableFurDresCol2);
export const stableFurnitureCabinetMetal1 = doodad(n('stableFurnitureCabinetMetal1'), sprites.stableFurniture_cabinetMetal1, 26, 77, 0, cabinetCollider, mixFlags(EntityFlags.SeeThrough));
export const stableFurnitureCabinetMetal2 = doodad(n('stableFurnitureCabinetMetal2'), sprites.stableFurniture_cabinetMetal2, 26, 77, 0, cabinetCollider, mixFlags(EntityFlags.SeeThrough));
export const stableFurnitureCabinetWood1 = doodad(n('stableFurnitureCabinetWood1'), sprites.stableFurniture_cabinetWood1, 26, 77, 0, cabinetCollider, mixFlags(EntityFlags.SeeThrough));
export const stableFurnitureCabinetWood2 = doodad(n('stableFurnitureCabinetWood2'), sprites.stableFurniture_cabinetWood2, 26, 77, 0, cabinetCollider, mixFlags(EntityFlags.SeeThrough));
export const stableFurnitureCabinetMetalLeft = doodad(n('stableFurnitureCabinetMetalLeft'), sprites.stableFurniture_cabinetLeft1, 12, 99, 0, mixColliderRect(-21, -40, 44, 46));
export const stableFurnitureCabinetMetalRight = doodad(n('stableFurnitureCabinetMetalRight'), sprites.stableFurniture_cabinetRight1, 12, 99, 0, mixColliderRect(-23, -40, 44, 46));

export const stableFurnitureDrinkFountainLeft = doodad(n('stableFurnitureDrinkFountainLeft'), sprites.stableFurniture_drinkingfountainLeft, 6, 26, 0, stableDrinkFountainCollider, stableDrinkFountainInteract);
export const stableFurnitureDrinkFountainRight = doodad(n('stableFurnitureDrinkFountainRight'), sprites.stableFurniture_drinkingfountainRight, 7, 26, 0, stableDrinkFountainCollider, stableDrinkFountainInteract);

export const enum StableFurnitureDrinkFountainAnimation {
	nowater = 0,
	water = 1,
}
const water = [0, 1, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 4, 5, 6];
const nowater = [6];
export const stableFurnitureDrinkFountainWaterRight = registerMix(n('stableFurnitureDrinkFountainWaterRight'),
	mixAnimation(sprites.stableFurniture_drinkingfountainWaterRight, 12, 0, 22, {
		repeat: false,
		animations: [ nowater, water ]
	}), mixOrder(1));
export const stableFurnitureDrinkFountainWaterLeft = registerMix(n('stableFurnitureDrinkFountainWaterLeft'),
	mixAnimation(sprites.stableFurniture_drinkingfountainWaterLeft, 12, -2, 22, {
		repeat: false,
		animations: [ nowater, water ]
	}), mixOrder(1));


export const electrostationBuilding = doodad(n('electrostationBuilding'), sprites.building_electro_building, 89, 138, 0, mixCover(-96, -140, 202, 80), mixFlags(EntityFlags.SeeThrough));
export const electrostationStairsPerila = doodad(n('electrostationStairsPerila'), sprites.building_electro_stairsthing, 49, 17, 0);
export const electrostationStairs = doodad(n('electrostationStairs'), sprites.building_electro_stairs, 70, -4, 0);
export const electrostationFans = registerMix(n('electrostationFans'),
	mixAnimation(sprites.red_fan_on, 3, 3, 125),
	mixCover(-96, -140, 202, 80), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const electrostationMedkit = doodad(n('electrostationMedkit'), sprites.misc6_medkitGround1, 7, 145, 0,  mixCover(-96, -140, 202, 80), mixFlags(EntityFlags.SeeThrough), mixOrder(2));

export const clipboardHanging = doodad(n('clipboardHanging'), sprites.clipboardHanging, 5, -16, 0, mixOrder(1), mixInteract(-6, 16, 11, 13));
export const clipboardLying = doodad(n('clipboardLying'), sprites.clipboardLying, 5, 30, 0, mixOrder(1), mixInteract(-6, -30, 11, 13));
export const clipboardLying2 = doodad(n('clipboardLying2'), sprites.clipboardLying, 5, 0, 0, mixOrder(1), mixInteract(-6, 0, 11, 13));
export const clipboardLying3 = doodad(n('clipboardLying3'), sprites.clipboardLying, 5, 13, 0, mixOrder(1), mixInteract(-6, -13, 11, 13));
export const clipboardLying4 = doodad(n('clipboardLying4'), sprites.clipboardLying, 5, 27, 0, mixOrder(1), mixInteract(-6, -27, 11, 13));


export const table3metal = doodad(n('table3metal'), sprites.table_3metal, 11, 8, 0, mixColliderRect(-17, 1, 34, 20));
export const medTable = doodad(n('medTable'), sprites.metal$stableLab_labTable, 29, 52, 0, mixColliderRect(-41, -25, 84, 30));
export const medTumba = doodad(n('medTumba'), sprites.metal$stableLab_labTumba, 13, 31, 0, mixColliderRect(-22, -22, 44, 27));
export const medTumba2 = doodad(n('medTumba2'), sprites.metal$stableLab_labTumba2, 11, 31, 0, mixColliderRect(-21, -22, 43, 27));
export const medShirma = doodad(n('medShirma'), sprites.metal$stableLab_labShirma, 37, 59, 0, mixColliderRect(-35, -6, 81, 10), mixFlags(EntityFlags.SeeThrough));

export const stableProj = doodad(n('tesstableProjectortProj'), sprites.metal$stableConference_projector, 10, 14, 0, mixOrder(1));
export const stableProjStand = doodad(n('stableProjStand'), sprites.metal$stableConference_mictumba, 21, 33, 0, mixColliderRect(-32, -19, 62, 22));
export const stableProjMic = doodad(n('stableProjMic'), sprites.misc7_radiosetMicOnly, -6, 34, 0, mixOrder(1));
export const stableProjScreen = doodad(n('stableProjScreen'), sprites.metal$stableConference_projectorscreen, 52, 72, 0, mixColliderRect(-64, -10, 129, 20));

export const stableStandCafe = doodad(n('stableStandCafe'), sprites.standsStable_cafe, 20, 27, 0, mixColliderRect(-26, -6, 48, 111));
export const stableStandCafeGlass = doodad(n('stableStandCafeGlass'), sprites.glass_cafe, 10, 8, 0, mixOrder(1));
export const stableStandWorkshop = doodad(n('stableStandWorkshop'), sprites.standsStable_workshop, 20, 27, 0, mixColliderRect(-26, -6, 51, 111));
export const stableStandLibrary1 = doodad(n('stableStandLibrary1'), sprites.standsStable_library1, 0, 41, 0, mixColliderRect(0, -6, 27, 21));
export const stableStandLibrary2 = doodad(n('stableStandLibrary2'), sprites.standsStable_library2, 0, 27, 0, mixColliderRect(-6, -6, 122, 21));
export const stableStandMedbay1 = doodad(n('stableStandMedbay1'), sprites.standsStable_medbay1, 0, 41, 0, mixColliderRect(2, -6, 17, 21));
export const stableStandMedbay2 = doodad(n('stableStandMedbay2'), sprites.standsStable_medbay2, 0, 27, 0, mixColliderRect(-6, -6, 88, 21));
export const stableStandMedbay3 = doodad(n('stableStandMedbay3'), sprites.standsStable_medbay3, 15, 27, 0, mixColliderRect(-21, -6, 43, 90));
export const stableStandSecurity1 = doodad(n('stableStandSecurity1'), sprites.standsStable_security1, -14, 27, 0, mixColliderRect(18, -6, 90, 21));
export const stableStandSecurity2 = doodad(n('stableStandSecurity2'), sprites.standsStable_security2, 15, 27, 0, mixColliderRect(-21, -6, 43, 68));
export const stableStandSecurity3 = doodad(n('stableStandSecurity3'), sprites.standsStable_security3, 15, 35, 0, mixColliderRect(-21, 4, 43, 11));
export const stableStandSchool = doodad(n('stableStandSchool'), sprites.standsStable_school, 0, 27, 0, mixColliderRect(2, -6, 116, 21));
export const stableStandOffice1 = doodad(n('stableStandOffice1'), sprites.standsStable_office1, 15, 14, 0, mixColliderRect(-21, -6, 43, 81));
export const stableStandOffice2 = doodad(n('stableStandOffice2'), sprites.standsStable_office2, 15, 27, 0);

export const bandagesHeldClean = collectable(n('bandagesHeldClean'), sprites.misc7_bandages_clean, 0, mixPickable(32, 53));
export const bandagesHeldDirty = collectable(n('bandagesHeldDirty'), sprites.misc7_bandages_dirty, 0, mixPickable(32, 53));
export const bandagesShelfClean1 = doodad(n('bandagesShelfClean1'), sprites.misc7_bandages_clean_standing, 7, 40, 0, mixOrder(1));
export const bandagesShelfClean2 = doodad(n('bandagesShelfClean2'), sprites.misc7_bandages_clean_standing, 7, 35, 0, mixOrder(2));

export const stableCards = doodad(n('stableCards'), sprites.cards, 22, 8, 0, mixOrder(1));

export const electrostationBox = doodad(n('electrostationBox'), sprites.building_electro2_box, 29, 101, 0, mixColliderRect(-47, -16, 94, 22));
export const electrostationLine = doodad(n('electrostationLine'), sprites.building_electro2_line, 68, 105, 0, mixColliderRect(-74, -15, 147, 22));
export const electrostationWire = doodad(n('electrostationWire'), sprites.building_electro2_wire, 56, 108, 0, mixOrder(1));
export const electrostationStick = doodad(n('electrostationStick'), sprites.building_electro2_stick, 0, 108, 0, mixOrder(1));

const stat = mixFlags(EntityFlags.StaticY);
export const gunBullet = doodadMirror(n('gunBullet'), sprites.weprangprojectiles_bullet, 8, 31, 0, mixLightSprite(sprites.light_gunBullet, 0xf3bb2bff, 0, 31), stat);
export const gunBulletLaser = doodadMirror(n('gunBulletLaser'), sprites.weprangprojectiles_laser, 97, 31, 0, mixLight(0xa1051f20, 50, 30, 250, 22), mixLightSprite(sprites.light_gunBulletLaser, 0xff0000ff, 97, 31), stat);
export const gunBulletPlasma1 = doodadMirror(n('gunBulletPlasma1'), sprites.weprangprojectiles_plasma1, 0, 33, 0, mixLight(0x5cb14820, -6, 29, 75, 55), mixLightSprite(sprites.light_gunBulletPlasma1, 0x54bb2dff, 0, 33), stat);
export const gunBulletPlasma2 = doodadMirror(n('gunBulletPlasma2'), sprites.weprangprojectiles_plasma2, 0, 33, 0, mixLight(0x79b14820, -6, 29, 75, 55), mixLightSprite(sprites.light_gunBulletPlasma2, 0x54bb2dff, 0, 33), stat);
export const gunBulletPlasma3 = doodadMirror(n('gunBulletPlasma3'), sprites.weprangprojectiles_plasma3, 0, 33, 0, mixLight(0x48b16b20, -6, 29, 75, 55), mixLightSprite(sprites.light_gunBulletPlasma3, 0x54bb2dff, 0, 33), stat);
export const gunCase: CreateMirrorEntity = createMirror(
	registerMix(n('gunCase'), mixAnimation(sprites.guns_case, 6, 2, 38, {lightSprite: sprites.light_gunCase}), mixOrder(1)),
	registerMix(n('gunCase-m'), mixAnimation(sprites.guns_case, 6, 2, 38, {lightSprite: sprites.light_gunCase, flipped: true}), mixOrder(1))
);

export const pistol10mmFiring = registerMix(n('pistol10mmFiring'), mixAnimation(sprites.guns_pistol10mmFiring, 26, 0, 0, {repeat: false}), mixPickable(19, 37)); //
export const pistol9mmFiring = registerMix(n('pistol9mmFiring'), mixAnimation(sprites.guns_pistol9mmFiring, 28, 0, 0, {repeat: false}), mixPickable(19, 37));
export const smg9mmFiring = registerMix(n('smg9mmFiring'), mixAnimation(sprites.guns_smg9mmFiring, 20, 0, 0, {repeat: false}), mixPickable(17, 37)); //
export const smg10mmFiring = registerMix(n('smg10mmFiring'), mixAnimation(sprites.guns_smg10mmFiring, 32, 0, 0, {repeat: false}), mixPickable(17, 37));
export const magnum44Firing = registerMix(n('magnum44Firing'), mixAnimation(sprites.guns_magnum44Firing, 28, 0, 0, {repeat: false}), mixPickable(15, 38));//
export const pistol127mmFiring = registerMix(n('pistol127mmFiring'), mixAnimation(sprites.guns_pistol127mmFiring, 32, 0, 0, {repeat: false}), mixPickable(17, 37));
export const diypistolFiring = registerMix(n('diypistolFiring'), mixAnimation(sprites.guns_diygunFiring, 32, 0, 0, {repeat: false}), mixPickable(18, 38));
export const diyrevolverFiring = registerMix(n('diyrevolverFiring'), mixAnimation(sprites.guns_diyrevolverFiring, 32, 0, 0, {repeat: false}), mixPickable(18, 38));
export const laserpistolFiring = registerMix(n('laserpistolFiring'), mixAnimation(sprites.guns_laserpistolFiring, 32, 0, 0, {lightSprite: sprites.light_laserpistolFiring, repeat: false}), mixPickable(18, 37));
export const plasmapistolFiring = registerMix(n('plasmapistolFiring'), mixAnimation(sprites.guns_plasmapistolFiring, 30, 0, 0, {repeat: false}), mixPickable(15, 36));
export const diyscrapFiring = registerMix(n('diyscrapFiring'), mixAnimation(sprites.guns_scrapFiring, 32, 0, 0, {repeat: false}), mixPickable(15, 37));

export const unnamedgun1 = collectable(n('unnamedgun1'), sprites.weprang_unnamedgun, 0, mixPickable(25, 45));
export const unnamedgun2 = collectable(n('unnamedgun2'), sprites.weprang_unnamedgun2, 0, mixPickable(26, 46));
export const unnamedgun3 = collectable(n('unnamedgun3'), sprites.weprang_unnamedgun3, 0, mixPickable(26, 42));
export const unnamedgun1Firing = registerMix(n('unnamedgun1Firing'), mixAnimation(sprites.guns_unnamedgunFiring, 24, 0, 0, {repeat: false}), mixPickable(18, 36));
export const unnamedgun3Firing = registerMix(n('unnamedgun3Firing'), mixAnimation(sprites.guns_unnamedgun3Firing, 24, 0, 0, {repeat: false}), mixPickable(19, 35));

//export const gunflashSmall1 = registerMix(n('gunflashSmall1'), mixAnimation(sprites.guns_smallguns_flash1, 32, 8, 36));


export const wpnMouthMeleeSwing1Purple: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_purple'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x80417cff, repeat: false}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_purple-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x80417cff, repeat: false, flipped: true}), mixOrder(1))
);
export const wpnWouthMeleeSwing1Red: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_red'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xa31f2cff, repeat: false}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_red-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xa31f2cff, repeat: false, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeSwing1Wood: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_wood'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xcfac7fff, repeat: false}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_wood-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xcfac7fff, repeat: false, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeSwing1Gray: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_gray'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x767676ff, repeat: false}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_gray-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x767676ff, repeat: false, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeSwing1Gray2: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_gray2'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x818277ff, repeat: false}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_gray2-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x818277ff, repeat: false, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeSwing1Gray3: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_gray3'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x3b3b3bff, repeat: false}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_gray3-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x3b3b3bff, repeat: false, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeSwing1White: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_white'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xd9d9d9ff, repeat: false}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_white-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xd9d9d9ff, repeat: false, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeSwing1Brown: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_brown'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x624c46ff, repeat: false}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_brown-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x624c46ff, repeat: false, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeSwing1Blue: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_blue'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x2e7b77ff, repeat: false}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_blue-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x2e7b77ff, repeat: false, flipped: true}), mixOrder(1))
);

export const wpnMouthMeleeSwing1BlueLight: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_blueLight'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x2e7b77ff, repeat: false, lightSprite: sprites.light_melee_swing1}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_blueLight-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x2e7b77ff, repeat: false, lightSprite: sprites.light_melee_swing1, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeSwing1GreenLight: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_greenLight'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x86c586ff, repeat: false, lightSprite: sprites.light_melee_swing1}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_greenLight-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x86c586ff, repeat: false, lightSprite: sprites.light_melee_swing1, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeSwing1RedLight: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_redLight'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xa31f2cff, repeat: false, lightSprite: sprites.light_melee_swing1}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_redLight-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0xa31f2cff, repeat: false, lightSprite: sprites.light_melee_swing1, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeSwing1PurpleLight: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeSwing1_purpleLight'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x80417cff, repeat: false, lightSprite: sprites.light_melee_swing1}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeSwing1_purpleLight-m'), mixAnimation(sprites.weapons_melee_swing1, 24, 11, 40, {color: 0x80417cff, repeat: false, lightSprite: sprites.light_melee_swing1, flipped: true}), mixOrder(1))
);
export const wpnMouthMeleeGhoulBite: CreateMirrorEntity = createMirror(
	registerMix(n('wpn_mouth_meleeGhoulBite'), mixAnimation(sprites.weapons_melee_bite, 24, 11, 40, {repeat: false}), mixOrder(1)),
	registerMix(n('wpn_mouth_meleeGhoulBite-m'), mixAnimation(sprites.weapons_melee_bite, 24, 11, 40, {repeat: false, flipped: true}), mixOrder(1))
);
export const meter = doodad(n('meter'), sprites.dev_meter, 0, 0, 0);

export const cliffFix = registerMix(n('cliffFix'),
	mixDrawSeasonal({
		summer: { sprite: sprites.cliffFix_cliffFix, dx: 16, dy: 0, palette: 0 },
		winter: { palette: 1 },
	}),
	cliffSCollider);


const gunshotBigLight = mixLight(0xf28a29ff, 7, 30, 130, 70);
const gunshotMediumLight = mixLight(0xf28a29ff, 6, 30, 85, 50);
const gunshotSmallLight = mixLight(0xf28a29ff, 5, 30, 65, 40);
export const gunShotBig1: CreateMirrorEntity = createMirror(
	registerMix(n('gunShotBig1'), mixAnimation(sprites.gunshots_big1, 14, 17, 36, {lightSprite: sprites.light_gunShot_big1, repeat: false}), gunshotBigLight),
	registerMix(n('gunShotBig1-m'), mixAnimation(sprites.gunshots_big1, 14, 17, 36, {lightSprite: sprites.light_gunShot_big1, repeat: false, flipped: true}), gunshotBigLight),
);
export const gunShotBig2: CreateMirrorEntity = createMirror(
	registerMix(n('gunShotBig2'), mixAnimation(sprites.gunshots_big2, 14, 19, 34, {lightSprite: sprites.light_gunShot_big2, repeat: false}), gunshotBigLight),
	registerMix(n('gunShotBig2-m'), mixAnimation(sprites.gunshots_big2, 14, 19, 34, {lightSprite: sprites.light_gunShot_big2, repeat: false, flipped: true}), gunshotBigLight),
);
export const gunShotMedium1: CreateMirrorEntity = createMirror(
	registerMix(n('gunShotMedium1'), mixAnimation(sprites.gunshots_medium1, 18, 12, 33, {lightSprite: sprites.light_gunShot_medium1, repeat: false}), gunshotBigLight),
	registerMix(n('gunShotMedium1-m'), mixAnimation(sprites.gunshots_medium1, 18, 12, 33, {lightSprite: sprites.light_gunShot_medium1, repeat: false, flipped: true}), gunshotBigLight),
);
export const gunShotMedium2: CreateMirrorEntity = createMirror(
	registerMix(n('gunShotMedium2'), mixAnimation(sprites.gunshots_medium2, 18, 17, 33, {lightSprite: sprites.light_gunShot_medium2, repeat: false}), gunshotMediumLight),
	registerMix(n('gunShotMedium2-m'), mixAnimation(sprites.gunshots_medium2, 18, 17, 33, {lightSprite: sprites.light_gunShot_medium2, repeat: false, flipped: true}), gunshotMediumLight),
);
export const gunShotSmall1: CreateMirrorEntity = createMirror(
	registerMix(n('gunShotSmall1'), mixAnimation(sprites.gunshots_small1, 16, 10, 32, {lightSprite: sprites.light_gunShot_small1, repeat: false}), gunshotSmallLight),
	registerMix(n('gunShotSmall1-m'), mixAnimation(sprites.gunshots_small1, 16, 10, 32, {lightSprite: sprites.light_gunShot_small1, repeat: false, flipped: true}), gunshotSmallLight),
);
export const gunShotSmall2: CreateMirrorEntity = createMirror(
	registerMix(n('gunShotSmall2'), mixAnimation(sprites.gunshots_small2, 16, 11, 32, {lightSprite: sprites.light_gunShot_small2, repeat: false}), gunshotSmallLight),
	registerMix(n('gunShotSmall2-m'), mixAnimation(sprites.gunshots_small2, 16, 11, 32, {lightSprite: sprites.light_gunShot_small2, repeat: false, flipped: true}), gunshotSmallLight),
);

export const enum npcAttackJumpingAnim {
	npcAttackJumpingFrames = 0,
}
const npcAttackJumpingFrames = [ 22, 22, 22, 22, 22, 22, 22, 22, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22 ];
const npcAttackLandingAttackFrames = [1, 2, 3, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 11, 11, 12, 12, 12, 12, 13, 13, 13, 13, 13, 14, 14, 14, 14, 14, 15];
export const npcAttackLanding = registerMix(n('npcAttackLanding'),
	mixAnimation(sprites.npc_attackLanding, 70, 225, 168, {
		repeat: false,
		//lightSprite: sprites.light_landmineExplosion,
		animations: [npcAttackLandingAttackFrames],
	}));
export const npcAttackJumping = registerMix(n('npcAttackJumping'),
	mixAnimation(sprites.npc_attackJumping, 15, 26, 26, {
		repeat: false,
		animations: [npcAttackJumpingFrames],
	}));
export const npcAttackLandingSnowCrash = registerMix(n('npcAttackLandingSnowCrash'),
	mixAnimation(sprites.npc_attackLanding_snowCrash, 12, 16, 24, {
		repeat: false
	}));
export const npcAttackJumpingTile = doodad(n('npcAttackJumpingTile'), sprites.npc_enemyGroundAttack, 0, -12, 0);


export const enum npcGrinchDeathAnim {
	npcGrinchDeathFrames = 0,
}
const npcGrinchDeathFrames = [ 1, 1, 1, 2, 3, 4, 5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8 ];
export const npcGrinchSpawn1 = doodad(n('npcGrinchSpawn1'), sprites.xmasTreeTiny_grinchspawn, 10, 42, 0, mixColliderRounded(-18, -4, 36, 10, 5), mixLightSprite(sprites.light_grinchspawn, WHITE, 10, 42), mixFlags(EntityFlags.Interactive));
export const npcGrinchSpawn2 = doodad(n('npcGrinchSpawn2'), sprites.xmasTreeTiny_grinchspawn2, 10, 42, 0, mixColliderRounded(-18, -4, 36, 10, 5));
export const npcGrinchBag = doodad(n('npcGrinchBag'), sprites.grinchbag, 23, 14, 0, mixColliderRounded(-27, -7, 52, 16, 5));
export const npcGrinchDeath = createMirror(
	registerMix(n('npcGrinchDeath'), mixAnimation(sprites.npc_deathGrinch, 8, 20, 104, { repeat: false, animations: [npcGrinchDeathFrames] })),
	registerMix(n('npcGrinchDeath-m'), mixAnimation(sprites.npc_deathGrinch, 8, 20, 104, { repeat: false, animations: [npcGrinchDeathFrames], flipped: true }))
);
export const tileTest = decal(n('tileTest'), sprites.dev_tile, 0); //decals are broken?
export const tileTest2 = doodad(n('tileTest2'), sprites.dev_tile, 0, 0, 0);
// Items that will render out of bounds on character editor. For these items canvas will resize its bounds to fit these items
export const longHoldItems = new Set<number>();
export const minLongSize = 310;
if (!SERVER) {
	longHoldItems.add(nukaSign.type);
	longHoldItems.add(knifeSpear.type);
	longHoldItems.add(scythe.type);
	longHoldItems.add(spear.type);
	longHoldItems.add(sparkleSign.type);
	longHoldItems.add(stopsign.type);
	longHoldItems.add(xmasstopsign.type);
	longHoldItems.add(xmasknifeSpear.type);
}

export const docksUnderwall1 = doodad(n('docksUnderwall1'), sprites. docks_underwallLeft, 32, 0, 0,
	mixColliderRect(-44, 0, 34, 56, false), mixFlags(EntityFlags.StaticY));
export const docksUnderwall2 = doodad(n('docksUnderwall2'), sprites. docks_underwallMiddle, 32, 0, 0,
	mixColliderRect(-23, 0, 13, 56, false), mixFlags(EntityFlags.StaticY));
export const docksUnderwall3 = doodad(n('docksUnderwall3'), sprites. docks_underwallRight, 32, 0, 0,
	mixColliderRect(-23, 0, 34, 56, false), mixFlags(EntityFlags.StaticY));

export const buildingDock1 = doodad(n('buildingDock1'), sprites.building_dock2_main, 76, 279, 0, mixFlags(EntityFlags.StaticY));
export const buildingDock2 = doodad(n('buildingDock2'), sprites.building_dock2_side, 57, 161, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-68, -90, 122, 98, true));
export const tileWaterStatic = doodad(n('tileWaterStatic'), sprites.building_dock2_water, 32, -12, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-24, 8, 48, 36, false, true));

export const buildingDockSignPost = doodad(n('buildingDockSignPost'), sprites.building_dock2_extras_signPost, 27, 53, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-30, 0, 71, 9));
export const buildingDockSign2 = doodad(n('buildingDockSign2'), sprites.building_dock2_extras_sign2, 11, 14, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-15, 3, 30, 2));
export const buildingDockCrate = doodad(n('buildingDockCrate'), sprites.building_dock2_extras_crate, 15, 26, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-19, -13, 41, 19));
export const buildingDockRailing1 = doodad(n('buildingDockRailing1'), sprites.building_dock2_extras_railing1, 55, 20, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-62, -1, 122, 8));

export const buildingDockBoat1 = doodad(n('buildingDockBoat1'), sprites.building_dock_boats_head, 45, 92, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-50, -64, 105, 71));
export const buildingDockBoat1Under = doodad(n('buildingDockBoat1Under'), sprites.building_dock_boats_under, 0, -6, 0, mixFlags(EntityFlags.StaticY));
export const buildingDockBoat1Rust = doodad(n('buildingDockBoat1Rust'), sprites.building_dock_boats_rust, 44, 69, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingDockBoatWave1 = registerMix(n('buildingDockBoatWave1'), mixAnimation(sprites.building_dock_boats_wave, WATER_FPS, 51, 0, { useGameTime: true }), mixFlags(EntityFlags.StaticY));

export const tileDock1 = doodad(n('tileDock1'), sprites.building_dock2_tile1, 0, -12, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-8, -4, 48, 24, false, true));
export const tileDock2 = doodad(n('tileDock2'), sprites.building_dock2_tile2, 0, -12, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-8, -4, 48, 24, false, true));
export const tileDock3 = doodad(n('tileDock3'), sprites.building_dock2_tile3, 0, -12, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-8, -4, 48, 24, false, true));
export const tileDock4 = doodad(n('tileDock4'), sprites.building_dock2_tile4, 0, -12, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-8, -4, 48, 24, false, true));
export const tileDock5 = doodad(n('tileDock5'), sprites.building_dock2_tile5, 0, -12, 0, mixFlags(EntityFlags.StaticY));
export const tileDock6 = doodad(n('tileDock6'), sprites.building_dock2_tile6, 0, -12, 0, mixFlags(EntityFlags.StaticY));

export const buldingColtscouts = doodad(n('buldingColtscouts'), sprites.building_coltscouts_house, 76, 169, 0);
export const saloonDrinksShelf = doodad(n('buldisaloonDrinksShelfngColtscouts'), sprites.saloonshelf, 83, 83, 0, mixColliderRect(-96, -14, 190, 17, true));

export const sewersPipeSmall1 = doodad(n('sewersPipeSmall1'), sprites.sewerspipe_verticalSmall1, 3, 65, 0, mixOrder(2));
export const sewersPipeSmall2 = doodad(n('sewersPipeSmall2'), sprites.sewerspipe_verticalSmall2, 7, 65, 0,
	mixColliderRounded(-4, 4, 9, 5, 4),
	mixFlags(EntityFlags.StaticY), mixOrder(2));
export const sewersPipeWall1 = doodad(n('sewersPipeWall1'), sprites.sewerspipe_wall, 0, 59, 0, mixOrder(2));
export const sewersPipeWallGoo1 = doodad(n('sewersPipeWallGoo1'), sprites.sewersother_pipeWallGoo, -11, 48, 0, mixOrder(3));

export const buildingMill1 = doodad(n('buildingMill1'), sprites.mill1, 76, 112, 0, mixColliderRect(-84, -46, 118, 48, true), mixFlags(EntityFlags.SeeThrough));
export const buildingMill2 = doodad(n('buildingMill2'), sprites.mill2, 44, 225, 0, mixFlags(EntityFlags.SeeThrough));

export const buildingTrainStationMain = doodad(n('buildingTrainStationMain'), sprites.building_trainstation_main, 204, 278, 0, mixFlags(EntityFlags.SeeThrough));
export const buildingTrainStationFront = doodad(n('buildingTrainStationFront'), sprites.building_trainstation_front, 45, 114, 0, mixFlags(EntityFlags.SeeThrough));
export const buildingTrainStationAd = doodad(n('buildingTrainStationAd'), sprites.building_trainstation_metalad, 18, 45, 0, mixFlags(EntityFlags.SeeThrough));

export const buildingTrainMain = doodad(n('buildingTrainMain'), sprites.building_train_trainMain, 122, 111, 0,
	mixColliders(
		collider(-132, -76, 156, 50+24, true),
		collider(-4, -86, 28, 8, true),
		collider(76, -86, 28, 70+14, true),
	));
export const buildingTrainWall1 = doodad(n('buildingTrainWall1'), sprites.building_train_trainWallFront, 23, 49, 0, mixFlags(EntityFlags.SeeThrough),
	mixColliderRect(-36, -1, 110, 37, true, true));
export const buildingTrainWall2 = doodad(n('buildingTrainWall2'), sprites.building_train_trainWallBack, 23, 49, 0, mixFlags(EntityFlags.SeeThrough),
	mixColliders(
		collider(0, -2, 38, 17, true, true),
		collider(10, 0, 7, 0, true, false)));
	//mixColliders(
	//collider(-4, -86, 28, 8, true, true),
	//collider(76+32, -86, 28, 8, true, true),
	//));
export const buildingTrainFloor = doodad(n('buildingTrainFloor'), sprites.building_train_trainFloor, 23, 12, 0, mixColliderRect(-23, 6, 82, 52, true, true), modifyCollidersToNoneFlyable(), mixOrder(1));
export const buildingTrainRoof = doodad(n('buildingTrainRoof'), sprites.building_train_trainRoof, 44, 142, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough));

export const buildingTrainRail1 = doodad(n('buildingTrainRail1'), sprites.building_train_rail_rail1, 0, 1, 0);
export const buildingTrainRail2 = doodad(n('buildingTrainRail2'), sprites.building_train_rail_rail2, 0, 1, 0);
export const buildingTrainRail3 = doodad(n('buildingTrainRail3'), sprites.building_train_rail_rail3, 0, 1, 0);
export const buildingTrainRail4 = doodad(n('buildingTrainRail4'), sprites.building_train_rail_rail4, 0, 1, 0);
export const buildingTrainRail5 = doodad(n('buildingTrainRail5'), sprites.building_train_rail_rail5, 0, 1, 0);
export const buildingTrainRail6 = doodad(n('buildingTrainRail6'), sprites.building_train_rail_rail6, 0, 1, 0);

const cargoDoorClosed = mixColliderRect(-58, -16, 114, 20);
const cargoDoorHalf = 	mixColliderRect(-2, -16, 54, 20, true, false);
const cargoTopwalls = mixColliders(
	collider(-58, -202, 24, 206),
	collider(32, -202, 24, 206),
);
const cargoSeeThroughDoors = mixCover(-48, -72, 96, 60);
const cargoSeeThroughRoof = mixCover(-48, -258, 96, 228);
const cargoV = mixColliderRect(-59, -202, 116, 206);
const cargoH = mixColliderRect(-136, -87, 272, 100);

export const cargoVRedFloor = doodad(n('cargoVRedFloor'), sprites.cargo_floor, 42, -6, 0);
export const cargoVRedTopwalls = doodad(n('cargoVRedTopwalls'), sprites.cargo_topwalls, 51, 272, 0, cargoTopwalls, mixOrder(1));
export const cargoVRedSidewalls = doodad(n('cargoVRedSidewalls'), sprites.cargo_sidewalls, 51, 75, 0, mixOrder(1));
export const cargoVRedRoof = doodad(n('cargoVRedRoof'), sprites.cargo_roof, 43, 265, 0, mixOrder(3), mixFlags(EntityFlags.SeeThrough), cargoSeeThroughRoof);
export const cargoVRedDoorsFrontClosed = doodad(n('cargoVRedDoorsFrontClosed'), sprites.cargo_frontClosed, 47, 81, 0, mixOrder(4), cargoDoorClosed, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVRedDoorsFrontHalf = doodad(n('cargoVRedDoorsFrontHalf'), sprites.cargo_frontHalf, 81, 81, 0, mixOrder(4), cargoDoorHalf, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVRedDoorsFrontOpen = doodad(n('cargoVRedDoorsFrontOpen'), sprites.cargo_frontOpen, 81, 81, 0, mixOrder(4));
export const cargoVRedDoorsBackHalf = doodad(n('cargoVRedDoorsBackHalf'), sprites.cargo_backHalf, 78, 91, 0, cargoDoorHalf, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVRedDoorsBackOpen = doodad(n('cargoVRedDoorsBackOpen'), sprites.cargo_backOpen, 78, 91, 0);
export const cargoHRed = doodad(n('cargoHRed'), sprites.cargo_horizontal, 127, 154, 0, cargoH, mixFlags(EntityFlags.SeeThrough));
export const cargoVRed = doodad(n('cargoVRed'), sprites.cargo_vertical, 51, 269, 0, cargoV, mixFlags(EntityFlags.SeeThrough));
export const cargoHRedTall = doodad(n('cargoHRedTall'), sprites.cargo_horizontal, 127, 237, 0, mixOrder(9), mixFlags(EntityFlags.SeeThrough));
export const cargoVRedTall = doodad(n('cargoVRedTall'), sprites.cargo_vertical, 51, 352, 0, mixOrder(9), mixFlags(EntityFlags.SeeThrough));

export const cargoVBlueFloor = doodad(n('cargoVBlueFloor'), sprites.cargo_floor, 42, -6, 1);
export const cargoVBlueTopwalls = doodad(n('cargoVBlueTopwalls'), sprites.cargo_topwalls, 51, 272, 1, cargoTopwalls, mixOrder(1));
export const cargoVBlueSidewalls = doodad(n('cargoVBlueSidewalls'), sprites.cargo_sidewalls, 51, 75, 1, mixOrder(1));
export const cargoVBlueRoof = doodad(n('cargoVBlueRoof'), sprites.cargo_roof, 43, 265, 1, mixOrder(3), mixFlags(EntityFlags.SeeThrough), cargoSeeThroughRoof);
export const cargoVBlueDoorsFrontClosed = doodad(n('cargoVBlueDoorsFrontClosed'), sprites.cargo_frontClosed, 47, 81, 1, mixOrder(4), cargoDoorClosed, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVBlueDoorsFrontHalf = doodad(n('cargoVBlueDoorsFrontHalf'), sprites.cargo_frontHalf, 81, 81, 1, mixOrder(4), cargoDoorHalf, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVBlueDoorsFrontOpen = doodad(n('cargoVBlueDoorsFrontOpen'), sprites.cargo_frontOpen, 81, 81, 1, mixOrder(4));
export const cargoVBlueDoorsBackHalf = doodad(n('cargoVBlueDoorsBackHalf'), sprites.cargo_backHalf, 78, 91, 1, cargoDoorHalf, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVBlueDoorsBackOpen = doodad(n('cargoVBlueDoorsBackOpen'), sprites.cargo_backOpen, 78, 91, 1);
export const cargoHBlue = doodad(n('cargoHBlue'), sprites.cargo_horizontal, 127, 154, 1, cargoH, mixFlags(EntityFlags.SeeThrough));
export const cargoVBlue = doodad(n('cargoVBlue'), sprites.cargo_vertical, 51, 269, 1, cargoV, mixFlags(EntityFlags.SeeThrough));
export const cargoHBlueTall = doodad(n('cargoHBlueTall'), sprites.cargo_horizontal, 127, 237, 1, mixOrder(9), mixFlags(EntityFlags.SeeThrough));
export const cargoVBlueTall = doodad(n('cargoVBlueTall'), sprites.cargo_vertical, 51, 352, 1, mixOrder(9), mixFlags(EntityFlags.SeeThrough));

export const cargoVYellowFloor = doodad(n('cargoVYellowFloor'), sprites.cargo_floor, 42, -6, 2);
export const cargoVYellowTopwalls = doodad(n('cargoVYellowTopwalls'), sprites.cargo_topwalls, 51, 272, 2, cargoTopwalls, mixOrder(1));
export const cargoVYellowSidewalls = doodad(n('cargoVYellowSidewalls'), sprites.cargo_sidewalls, 51, 75, 2, mixOrder(1));
export const cargoVYellowRoof = doodad(n('cargoVYellowRoof'), sprites.cargo_roof, 43, 265, 2, mixOrder(3), mixFlags(EntityFlags.SeeThrough), cargoSeeThroughRoof);
export const cargoVYellowDoorsFrontClosed = doodad(n('cargoVYellowDoorsFrontClosed'), sprites.cargo_frontClosed, 47, 81, 2, mixOrder(4), cargoDoorClosed, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVYellowDoorsFrontHalf = doodad(n('cargoVYellowDoorsFrontHalf'), sprites.cargo_frontHalf, 81, 81, 2, mixOrder(4), cargoDoorHalf, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVYellowDoorsFrontOpen = doodad(n('cargoVYellowDoorsFrontOpen'), sprites.cargo_frontOpen, 81, 81, 2, mixOrder(4));
export const cargoVYellowDoorsBackHalf = doodad(n('cargoVYellowDoorsBackHalf'), sprites.cargo_backHalf, 78, 91, 2, cargoDoorHalf, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVYellowDoorsBackOpen = doodad(n('cargoVYellowDoorsBackOpen'), sprites.cargo_backOpen, 78, 91, 2);
export const cargoHYellow = doodad(n('cargoHYellow'), sprites.cargo_horizontal, 127, 154, 2, cargoH, mixFlags(EntityFlags.SeeThrough));
export const cargoVYellow = doodad(n('cargoVYellow'), sprites.cargo_vertical, 51, 269, 2, cargoV, mixFlags(EntityFlags.SeeThrough));
export const cargoHYellowTall = doodad(n('cargoHYellowTall'), sprites.cargo_horizontal, 127, 237, 2, mixOrder(9), mixFlags(EntityFlags.SeeThrough));
export const cargoVYellowTall = doodad(n('cargoVYellowTall'), sprites.cargo_vertical, 51, 352, 2, mixOrder(9), mixFlags(EntityFlags.SeeThrough));

export const cargoVGreenFloor = doodad(n('cargoVGreenFloor'), sprites.cargo_floor, 42, -6, 3);
export const cargoVGreenTopwalls = doodad(n('cargoVGreenTopwalls'), sprites.cargo_topwalls, 51, 272, 3, cargoTopwalls, mixOrder(1));
export const cargoVGreenSidewalls = doodad(n('cargoVGreenSidewalls'), sprites.cargo_sidewalls, 51, 75, 3, mixOrder(1));
export const cargoVGreenRoof = doodad(n('cargoVGreenRoof'), sprites.cargo_roof, 43, 265, 3, mixOrder(3), mixFlags(EntityFlags.SeeThrough), cargoSeeThroughRoof);
export const cargoVGreenDoorsFrontClosed = doodad(n('cargoVGreenDoorsFrontClosed'), sprites.cargo_frontClosed, 47, 81, 3, mixOrder(4), cargoDoorClosed, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVGreenDoorsFrontHalf = doodad(n('cargoVGreenDoorsFrontHalf'), sprites.cargo_frontHalf, 81, 81, 3, mixOrder(4), cargoDoorHalf, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVGreenDoorsFrontOpen = doodad(n('cargoVGreenDoorsFrontOpen'), sprites.cargo_frontOpen, 81, 81, 3, mixOrder(4));
export const cargoVGreenDoorsBackHalf = doodad(n('cargoVGreenDoorsBackHalf'), sprites.cargo_backHalf, 78, 91, 3, cargoDoorHalf, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVGreenDoorsBackOpen = doodad(n('cargoVGreenDoorsBackOpen'), sprites.cargo_backOpen, 78, 91, 3);
export const cargoHGreen = doodad(n('cargoHGreen'), sprites.cargo_horizontal, 127, 154, 3, cargoH, mixFlags(EntityFlags.SeeThrough));
export const cargoVGreen = doodad(n('cargoVGreen'), sprites.cargo_vertical, 51, 269, 3, cargoV, mixFlags(EntityFlags.SeeThrough));
export const cargoHGreenTall = doodad(n('cargoHGreenTall'), sprites.cargo_horizontal, 127, 237, 3, mixOrder(9), mixFlags(EntityFlags.SeeThrough));
export const cargoVGreenTall = doodad(n('cargoVGreenTall'), sprites.cargo_vertical, 51, 352, 3, mixOrder(9), mixFlags(EntityFlags.SeeThrough));

export const cargoVDoorsBackClosed = doodad(n('cargoVDoorsBackClosed'), sprites.cargo_backClosed, 42, 74, 0, cargoDoorClosed, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);
export const cargoVInnerShadow = registerMix(n('cargoVInnerShadow'), mixDrawShadow(sprites.cargo_innershadow, 42, 72), mixOrder(2));

export const cargoHRust1 = doodad(n('cargoHRust1'), sprites.cargo$rust_rustHorizontal1, 125, 152, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));
export const cargoHRust2 = doodad(n('cargoHRust2'), sprites.cargo$rust_rustHorizontal2, 122, 152, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));
export const cargoHRust3 = doodad(n('cargoHRust3'), sprites.cargo$rust_rustHorizontal3, 105, 152, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));
export const cargoVRust1 = doodad(n('cargoVRust1'), sprites.cargo$rust_rustVertical1, -3, 194-8, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));
export const cargoVRust2 = doodad(n('cargoVRust2'), sprites.cargo$rust_rustVertical2, 49, 140, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));
export const cargoVRust3 = doodad(n('cargoVRust3'), sprites.cargo$rust_rustVertical3, -9, 103, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));
export const cargoVRustFrontLeft = doodad(n('cargoVRustFrontLeft'), sprites.cargo$rust_rustFrontLeft, 45, 82, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));
export const cargoVRustFrontRight = doodad(n('cargoVRustFrontRight'), sprites.cargo$rust_rustFrontRight, 0, 23, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));
export const cargoVRustFrontLeft2 = doodad(n('cargoVRustFrontLeft2'), sprites.cargo$rust_rustFrontLeft, 45, 79, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));
export const cargoVRustFrontRight2 = doodad(n('cargoVRustFrontRight2'), sprites.cargo$rust_rustFrontRight, 0, 20, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));

export const cargoHRust1Tall = doodad(n('cargoHRust1Tall'), sprites.cargo$rust_rustHorizontal1, 125, 152+83, 0, mixOrder(10), mixFlags(EntityFlags.SeeThrough));
export const cargoHRust2Tall = doodad(n('cargoHRust2Tall'), sprites.cargo$rust_rustHorizontal2, 122, 152+83, 0, mixOrder(10), mixFlags(EntityFlags.SeeThrough));
export const cargoHRust3Tall = doodad(n('cargoHRust3Tall'), sprites.cargo$rust_rustHorizontal3, 105, 152+83, 0, mixOrder(10), mixFlags(EntityFlags.SeeThrough));
export const cargoVRust1Tall = doodad(n('cargoVRust1Tall'), sprites.cargo$rust_rustVertical1, -3, 194+83-8, 0, mixOrder(10), mixFlags(EntityFlags.SeeThrough));
export const cargoVRust2Tall = doodad(n('cargoVRust2Tall'), sprites.cargo$rust_rustVertical2, 49, 140+83, 0, mixOrder(10), mixFlags(EntityFlags.SeeThrough));
export const cargoVRust3Tall = doodad(n('cargoVRust3Tall'), sprites.cargo$rust_rustVertical3, -9, 103+83, 0, mixOrder(10), mixFlags(EntityFlags.SeeThrough));
export const cargoVRustFrontLeftTall = doodad(n('cargoVRustFrontLeftTall'), sprites.cargo$rust_rustFrontLeft, 45, 79+83, 0, mixOrder(10), mixFlags(EntityFlags.SeeThrough));
export const cargoVRustFrontRightTall = doodad(n('cargoVRustFrontRightTall'), sprites.cargo$rust_rustFrontRight, 0, 20+83, 0, mixOrder(10), mixFlags(EntityFlags.SeeThrough));

export const cargoTent = doodad(n('cargoTent'), sprites.july2023_containerTent, 30, 118, 0, mixFlags(EntityFlags.SeeThrough), mixColliderRect(-36, -60, 69, 68), modifyCollidersToNoneFlyable());
export const cargoTentPole = doodad(n('cargoTentPole'), sprites.july2023_containerTentPole, 2, 36, 0, mixFlags(EntityFlags.SeeThrough), mixColliderRounded(-10, 2, 21, 4, 4));


export const trainBridgeDiagonalLeft = doodad(n('trainBridgeDiagonalLeft'), sprites.trainbridge_balkaLeft, 49, 187, 0, mixColliderRect(-63, -8, 52, 14), mixFlags(EntityFlags.StaticY));
export const trainBridgeDiagonalLeftUnder = doodad(n('trainBridgeDiagonalLeftUnder'), sprites.trainbridge_balkaLeftUnder, 46, 185, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeDiagonalRight = doodad(n('trainBridgeDiagonalRight'), sprites.trainbridge_balkaRight, 50, 187, 0, mixColliderRect(12, -8, 52, 14), mixFlags(EntityFlags.StaticY));
export const trainBridgeDiagonalRightUnder = doodad(n('trainBridgeDiagonalRightUnder'), sprites.trainbridge_balkaRightUnder, 46, 185, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeColumn = doodad(n('trainBridgeColumn'), sprites.trainbridge_balkaColumn, 6, 170, 0, mixColliderRect(-20, -8, 40, 14), mixFlags(EntityFlags.StaticY));
export const trainBridgeColumnShort = doodad(n('trainBridgeColumnShort'), sprites.trainbridge_balkaColumnShort, 6, 192, 0, mixFlags(EntityFlags.StaticY));

export const trainBridgeHorizontal = doodad(n('trainBridgeHorizontal'), sprites.trainbridge_balkaHorizontal, 93, 206, 0, mixFlags(EntityFlags.StaticY));

export const trainBridgeHorizontalGroundLeft = doodad(n('trainBridgeHorizontalGroundLeft'), sprites.trainbridge_balkaGroundLeft, 0, -7, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const trainBridgeHorizontalGroundRight = doodad(n('trainBridgeHorizontalGroundRight'), sprites.trainbridge_balkaGroundRight, 0, -7, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const trainBridgeHorizontalGroundUnder = doodad(n('trainBridgeHorizontalGroundUnder'), sprites.trainbridge_balkaGroundUnder, 0, -7, 0, mixFlags(EntityFlags.StaticY));

export const trainBridgeConnectorTopLeft = doodad(n('trainBridgeConnectorTopLeft'), sprites.trainbridge_connectorTopLeft, 22, 207, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeConnectorTopMiddle = doodad(n('trainBridgeConnectorTopMiddle'), sprites.trainbridge_connectorTopMiddle, 22, 207, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeConnectorTopRight = doodad(n('trainBridgeConnectorTopRight'), sprites.trainbridge_connectorTopRight, 22, 207, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeConnectorBottom = doodad(n('trainBridgeConnectorBottom'), sprites.trainbridge_connectorBottom, 22, 20, 0, mixColliderRect(-33, 1, 66, 14), mixFlags(EntityFlags.StaticY));

export const trainBridgeSingleX = doodad(n('trainBridgeSingleX'), sprites.trainbridge_singleX, 51, 217, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeDoubleX = doodad(n('trainBridgeDoubleX'), sprites.trainbridge_doubleX, 108, 217, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeTop = doodad(n('trainBridgeTop'), sprites.trainbridge_balkaTop, 6, 221, 0, mixFlags(EntityFlags.StaticY));

export const trainBridgeRailLeft = doodad(n('trainBridgeRailLeft'), sprites.trainbridge_railLeft, 0, 204, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const trainBridgeRailMiddleLeftA = doodad(n('trainBridgeRailMiddleLeftA'), sprites.trainbridge_railMiddleA, 0, 204, 0, mixFlags(EntityFlags.StaticY),  mixOrder(1));
export const trainBridgeRailMiddleLeftB = doodad(n('trainBridgeRailMiddleLeftB'), sprites.trainbridge_railMiddleB, 0, 204, 0, mixFlags(EntityFlags.StaticY),  mixOrder(1));
export const trainBridgeRailMiddleRightA = doodad(n('trainBridgeRailMiddleRightA'), sprites.trainbridge_railMiddle2A, 0, 204, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const trainBridgeRailMiddleRightB = doodad(n('trainBridgeRailMiddleRightB'), sprites.trainbridge_railMiddle2B, 0, 204, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const trainBridgeRailRight = doodad(n('trainBridgeRailRight'), sprites.trainbridge_railRight, 0, 204, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));

export const trainBridgeFloor1 = doodad(n('trainBridgeFloor1'), sprites.trainbridge_road1, 0, -7, 0, mixWalkableRect(-2, -3, 32, 146), mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const trainBridgeFloor2 = doodad(n('trainBridgeFloor2'), sprites.trainbridge_road2, 0, -7, 0, mixWalkableRect(-2, -3, 32, 146), mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const trainBridgeFloorLeft = doodad(n('trainBridgeFloorLeft'), sprites.trainbridge_roadLeft, 0, 2, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const trainBridgeFloorRight = doodad(n('trainBridgeFloorRight'), sprites.trainbridge_roadRight, 0, 2, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));

export const trainBridgePathLeft = doodad(n('trainBridgePathLeft'), sprites.trainbridge_pathLeft, -1, -6, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgePathRight = doodad(n('trainBridgePathRight'), sprites.trainbridge_pathRight, -1, -6, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgePathMiddleA = doodad(n('trainBridgePathMiddleA'), sprites.trainbridge_pathMiddleA, -1, -6, 0, mixWalkableRect(-1, 6, 40, 20), mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const trainBridgePathMiddleB = doodad(n('trainBridgePathMiddleB'), sprites.trainbridge_pathMiddleB, -1, -6, 0, mixWalkableRect(-1, 6, 40, 20), mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));

export const trainBridgePathRailLeft = doodad(n('trainBridgePathRailLeft'), sprites.trainbridge_pathRailLeft, 0, 25, 0, mixFlags(EntityFlags.StaticY), mixOrder(1), mixColliderRect(-8, -4+4, 60, 6));
export const trainBridgePathRailMiddleA = doodad(n('trainBridgePathRailMiddleA'), sprites.trainbridge_pathRailMiddleA, 0, 25, 0, mixFlags(EntityFlags.StaticY),  mixOrder(1), mixColliderRect(-8, -4+4, 70, 6));
export const trainBridgePathRailMiddleB = doodad(n('trainBridgePathRailMiddleB'), sprites.trainbridge_pathRailMiddleB, 0, 25, 0, mixFlags(EntityFlags.StaticY),  mixOrder(1), mixColliderRect(-8, -4+4, 70, 6));
export const trainBridgePathRailRight = doodad(n('trainBridgePathRailRight'), sprites.trainbridge_pathRailRight, 0, 25, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));

export const trainBridgePathRailLeftCropped = doodad(n('trainBridgePathRailLeftCropped'), sprites.trainbridge_pathRailLeftCropped, 0, 20, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-8, -4-5+4+4+2, 60, 6));
export const trainBridgePathRailMiddleCroppedA = doodad(n('trainBridgePathRailMiddleCroppedA'), sprites.trainbridge_pathRailMiddleCroppedA, 0, 20, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-8, -4-5+4+4+2, 70, 6));
export const trainBridgePathRailMiddleCroppedB = doodad(n('trainBridgePathRailMiddleCroppedB'), sprites.trainbridge_pathRailMiddleCroppedB, 0, 20, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-8, -4-5+4+4+2, 70, 6));
export const trainBridgePathRailRightCropped = doodad(n('trainBridgePathRailRightCropped'), sprites.trainbridge_pathRailRightCropped, 0, 20, 0, mixFlags(EntityFlags.StaticY));

export const trainBridgeRoadColumn = doodad(n('trainBridgeRoadColumn'), sprites.trainbridge_roadColumn, 8, 28, 0, mixColliderRect(-14, -12, 28, 14), mixFlags(EntityFlags.StaticY));


export const satellite = doodad(n('satellite'), sprites.july2023_sattelite, 11, 28, 0);

export const tire = doodad(n('tire'), sprites.misc8_tire, 15, 28, 0, mixColliderRounded(-20, -23, 40, 26, 4));
export const tirePile = doodad(n('tirePile'), sprites.misc8_tirePile, 15, 41, 0, mixColliderRounded(-20, -23, 42, 26, 4));

const gascanCollider = mixColliderRounded(-8, -8, 16, 16, 1);
export const gascanLeft = doodad(n('gascanLeft'), sprites.misc8$canister_canisterLeft, 9, 23, 0, gascanCollider);
export const gascanLeftLong = doodad(n('gascanLeftLong'), sprites.misc8$canister_canisterLeftLong, 19, 23, 0, gascanCollider);
export const gascanLeftAngle = doodad(n('gascanLeftAngle'), sprites.misc8$canister_canisterLeftAngle, 11, 24, 0, gascanCollider);
export const gascanLeftLongAngle = doodad(n('gascanLeftLongAngle'), sprites.misc8$canister_canisterLeftLongAngle, 11, 24, 0, gascanCollider);
export const gascanRight = doodad(n('gascanRight'), sprites.misc8$canister_canisterRight, 9, 23, 0, gascanCollider);
export const gascanRightLong = doodad(n('gascanRightLong'), sprites.misc8$canister_canisterRightLong, 19, 23, 0, gascanCollider);
export const gascanRightAngle = doodad(n('gascanRightAngle'), sprites.misc8$canister_canisterRightAngle, 11, 24, 0, gascanCollider);
export const gascanRightLongAngle = doodad(n('gascanRightLongAngle'), sprites.misc8$canister_canisterRightLongAngle, 11, 24, 0, gascanCollider);
export const gascanUp = doodad(n('gascanUp'), sprites.misc8$canister_canisterUp, 4, 27, 0, gascanCollider);
export const gascanUpLong = doodad(n('gascanUpLong'), sprites.misc8$canister_canisterUpLong, 14, 37, 0, gascanCollider);
export const gascanDown = doodad(n('gascanDown'), sprites.misc8$canister_canisterDown, 4, 30, 0, gascanCollider);
export const gascanDownLong = doodad(n('gascanDownLong'), sprites.misc8$canister_canisterDownLong, 4, 30, 0, gascanCollider);

export const gascan2Left = doodad(n('gascan2Left'), sprites.misc8$canister_canisterLeft, 9, 23, 1, gascanCollider);
export const gascan2LeftLong = doodad(n('gascan2LeftLong'), sprites.misc8$canister_canisterLeftLong, 19, 23, 1, gascanCollider);
export const gascan2LeftAngle = doodad(n('gascan2LeftAngle'), sprites.misc8$canister_canisterLeftAngle, 11, 24, 1, gascanCollider);
export const gascan2LeftLongAngle = doodad(n('gascan2LeftLongAngle'), sprites.misc8$canister_canisterLeftLongAngle, 11, 24, 1, gascanCollider);
export const gascan2Right = doodad(n('gascan2Right'), sprites.misc8$canister_canisterRight, 9, 23, 1, gascanCollider);
export const gascan2RightLong = doodad(n('gascan2RightLong'), sprites.misc8$canister_canisterRightLong, 19, 23, 1, gascanCollider);
export const gascan2RightAngle = doodad(n('gascan2RightAngle'), sprites.misc8$canister_canisterRightAngle, 11, 24, 1, gascanCollider);
export const gascan2RightLongAngle = doodad(n('gascan2RightLongAngle'), sprites.misc8$canister_canisterRightLongAngle, 11, 24, 1, gascanCollider);
export const gascan2Up = doodad(n('gascan2Up'), sprites.misc8$canister_canisterUp, 4, 27, 1, gascanCollider);
export const gascan2UpLong = doodad(n('gascan2UpLong'), sprites.misc8$canister_canisterUpLong, 14, 37, 1, gascanCollider);
export const gascan2Down = doodad(n('gascan2Down'), sprites.misc8$canister_canisterDown, 4, 30, 1, gascanCollider);
export const gascan2DownLong = doodad(n('gascan2DownLong'), sprites.misc8$canister_canisterDownLong, 4, 30, 1, gascanCollider);


const gastankColliderSmall = mixColliderRounded(-13, -10, 27, 17, 4);
const gastankColliderTall = mixColliderRounded(-10, -10, 21, 17, 4);
const gastankColliderBig = mixColliderRounded(-19, -10, 39, 17, 4);
export const gastankSmall = doodad(n('gastankSmall'), sprites.misc8$tank_tankSmall, 8, 27, 0, gastankColliderSmall);
export const gastankTall = doodad(n('gastankTall'), sprites.misc8$tank_tankTall, 6, 44, 0, gastankColliderTall);
export const gastankBig = doodad(n('gastankBig'), sprites.misc8$tank_tankBig, 12, 54, 0, gastankColliderBig);
export const gastank2Small = doodad(n('gastank2Small'), sprites.misc8$tank_tankSmall, 8, 27, 1, gastankColliderSmall);
export const gastank2Tall = doodad(n('gastank2Tall'), sprites.misc8$tank_tankTall, 6, 44, 1, gastankColliderTall);
export const gastank2Big = doodad(n('gastank2Big'), sprites.misc8$tank_tankBig, 12, 54, 1, gastankColliderBig);
export const gastank3Small = doodad(n('gastank3Small'), sprites.misc8$tank_tankSmall, 8, 27, 2, gastankColliderSmall);
export const gastank3Tall = doodad(n('gastank3Tall'), sprites.misc8$tank_tankTall, 6, 44, 2, gastankColliderTall);
export const gastank3Big = doodad(n('gastank3Big'), sprites.misc8$tank_tankBig, 12, 54, 2, gastankColliderBig);



export const buildingPatrolStation = doodad(n('buildingPatrolStation'), sprites.building_patrol_patrol, 152, 208, 0);


export const roadLaneV1 = doodad(n('roadLaneV1'), sprites.road_laneV1, 0, -6, 0);
export const roadLaneV2 = doodad(n('roadLaneV2'), sprites.road_laneV2, 0, -6, 0);
export const roadLaneV3 = doodad(n('roadLaneV3'), sprites.road_laneV3, 0, -6, 0);
export const roadLaneV4 = doodad(n('roadLaneV4'), sprites.road_laneV4, 0, -6, 0);




export const collider45deg = registerMix(n(`collider-45deg`),
	mixColliders(...rotateColliders([collider(-15, -7, 50, 25, false, true)], 45/* degrees */     /*, x, y anchor*/))
);
export const coltest1 = registerMix(n('coltest2'),
	mixColliders(
		...taperColliderSE(-16, -12, 32, 24, cliffTall),
		//collider(-19, 22, 35, 24 * 2 + 7, cliffTall),
		...taperColliderNW(-16, 12, 32, 24, cliffTall),
	));

// =================================================================================
// Leave this code always at the bottom of this file

export const placeableHouseEntitiesMap = new Map<CreateEntityMethod['type'], CreateEntity>();
export const placeableFireEntitiesMap = new Map<CreateEntityMethod['type'], CreateEntity>();
export const placeableEntitiesIslandMap = new Map<CreateEntityMethod['type'], CreateEntity>();

if (SERVER) {
	for (const placeableEntity of placeableHouseEntities) {
		for (const type of placeableEntity.types) {
			const entity = entities.find(e => e.type === type);
			if (entity) {
				placeableHouseEntitiesMap.set(entity.type, entity.create);
			} else {
				DEVELOPMENT && console.error(`Missing enetity ${type}!`);
			}
		}
	}

	for (const {variants} of colorableEntities) {
		for (const {randoms} of variants)
			for (const type of randoms) {
				const entity = entities.find(e => e.type === type);
				if (entity) {
					placeableHouseEntitiesMap.set(entity.type, entity.create);
				} else {
					DEVELOPMENT && console.error(`Missing enetity ${type}!`);
				}
			}
	}

	for (const placeableEntity of placeableFireEntities) {
		for (const type of placeableEntity.types) {
			const entity = entities.find(e => e.type === type);
			if (entity) {
				placeableFireEntitiesMap.set(entity.type, entity.create);
			} else {
				DEVELOPMENT && console.error(`Missing enetity ${type}!`);
			}
		}
	}
}
// =================================================================================
