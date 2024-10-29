import * as sprites from '../../generated/sprites';
import {
	EntityPart, Sprite, Rect, SpriteBatch, Palette, PaletteRenderable, PaletteSpriteBatch,
	DrawOptions, getAnimationFromEntityState, EntityState, EntityFlags, Collider, Walkable, MixinEntity,
	Variant, EntityWorldState, EntityOptions, Entity, AnimatedRenderable, InteractAction, ServerFlags, EntityBounds,
	WalkableState
} from '../interfaces/interfaces';
import { at, att, clamp, cloneDeep, hasFlag, invalidEnum, isEmptyBounds } from '../utils';
import { WHITE, BLACK, RED } from '../colors';
import { toScreenX, toWorldX, toWorldY, toScreenYWithZ } from '../positionUtils';
import { rect, addRects, addRect } from '../rect';
import { SECOND, LIGHT_VOLUME_SCALE } from '../constants';
import { releasePalette } from '../../graphics/paletteManager';
import { Holiday, Season } from '../interfaces/commonInterfaces';
import { createPaletteForPaletteManager } from '../paletteManager';

interface Renderable {
	color?: Sprite;
	shadow?: Sprite;
}


export interface AnimatedRenderable1 {
	frames: (Sprite | undefined)[];
}

const predefinedSteps = [
	[],
	[1],
	[3, 1],
	[3, 2, 1],
	[4, 2, 1, 1],
	[5, 3, 2, 1, 1],
	[9, 5, 3, 2, 1, 1],
	[14, 9, 5, 3, 2, 1, 1],
];


export function getBounds(sprite: Sprite | undefined, ox: number, oy: number): Rect {
	return sprite ? rect(sprite.ox + ox, sprite.oy + oy, sprite.w, sprite.h) : rect(0, 0, 0, 0);
}

export function getRenderableBounds({ color, shadow }: Renderable, dx: number, dy: number): Rect {
	if (color && shadow) {
		return addRects(getBounds(color, -dx, -dy), getBounds(shadow, -dx, -dy));
	} else if (color) {
		return getBounds(color, -dx, -dy);
	} else if (shadow) {
		return getBounds(shadow, -dx, -dy);
	} else {
		return rect(0, 0, 0, 0);
	}
}

function getBoundsForFrames(frames: (Sprite | undefined)[], dx: number, dy: number) {
	return frames.reduce((bounds, f) => f ? addRects(bounds, getBounds(f, dx, dy)) : bounds, rect(0, 0, 0, 0));
}

export function pickable(pickableX: number, pickableY: number): Omit<EntityPart, 'bounds' | 'rtBounds'> {
	return { pickableX, pickableY };
}

export function mixPickable(pickableX: number, pickableY: number): MixinEntity {
	return base => {
		base.pickableX = pickableX;
		base.pickableY = pickableY;
	};
}

export function mixTrigger(tileX: number, tileY: number, tileW: number, tileH: number, tall: boolean): MixinEntity {
	const x = toWorldX(tileX);
	const y = toWorldY(tileY);
	const w = toWorldX(tileW);
	const h = toWorldY(tileH);
	const bounds = rect(x, y, w, h);

	return base => {
		base.bounds.triggerBounds = bounds;
		base.triggerTall = tall;
		base.triggerOn = false;
	};
}

export function collider(x: number, y: number, w: number, h: number, tall = true, exact = false): Collider {
	return { x, y, w, h, tall, exact };
}

export function walkable(x: number, y: number, w: number, h: number, exact = false): Walkable {
	return { x, y, w, h,  exact };
}

export const ponyColliders = roundedColliderList(-12, -4, 25, 7, 2);
export const ponyCollidersBounds = getColliderBounds(ponyColliders);

function getColliderBounds(colliders: Collider[]) {
	const bounds = rect(0, 0, 0, 0);

	for (const collider of colliders) {
		addRect(bounds, collider);
	}

	return bounds;
}

export function roundedColliderList(x: number, y: number, w: number, h: number, stepsCount: number, tall = true) {
	const list: Collider[] = [];
	const steps = predefinedSteps[stepsCount];

	if (DEVELOPMENT && !steps) {
		console.error('Invalid step count', steps);
	}

	for (let i = 0; i < steps.length; i++) {
		list.push(collider(x + steps[i], y + i, w - steps[i] * 2, 1, tall));
	}

	list.push(collider(x, y + steps.length, w, h - steps.length * 2, tall));

	for (let i = 0; i < steps.length; i++) {
		const ii = steps.length - (i + 1);
		list.push(collider(x + steps[ii], y + h - steps.length + i, w - steps[ii] * 2, 1, tall));
	}

	return list;
}

function transformRotate(x: number, y: number, /* anchor */ ax: number, ay: number, degrees: number) {
	const rad = degrees * (Math.PI / 180);
	const yy = ((y - ay) * Math.cos(rad) - (x - ax) * Math.sin(rad));
	const xx = ((y - ay) * Math.sin(rad) + (x - ax) * Math.cos(rad));
	return { x: xx + ax, y: yy + ay };
}

export function rotateColliders(colliders: Collider[], degrees: number, ax?: number, ay?: number) {
	const minX = Math.min(...colliders.map(c => c.x));
	const minY = Math.min(...colliders.map(c => c.y));
	const maxW = Math.max(...colliders.map(c => c.w));
	const maxH = Math.max(...colliders.map(c => c.h));
	if (ax === undefined || ay === undefined) {
		if (ax === undefined) {
			ax = minX + maxW / 2;
		}
		if (ay === undefined) {
			ay = minY + maxH / 2;
		}
	}
	const newColliders: Collider[] = [];

	for (const collider of colliders) {
		for (let x = 0; x < collider.w; x++) {
			for (let y = 0; y < collider.h; y++) {
				const newCords = transformRotate(collider.x + x, collider.y + y, ax!, ay!, degrees);

				const xd = Math.floor((newCords.x * 10) % 10);
				const yd = Math.floor((newCords.y * 10) % 10);
				newColliders.push({
					...collider,
					x: Math.round(newCords.x),
					y: Math.round(newCords.y),
					w: yd > 7 && yd < 3 ? 1 : 2,
					h: xd > 7 && xd < 3 ? 1 : 2,
				});
			}
		}
	}
	newColliders.sort((a,b) => a.y > b.y ? 1 : -1);
	const merge: Collider[] = [];
	if (newColliders.length) {
		let y = newColliders[0].y;
		let x = newColliders[0].x;
		let template = {...newColliders[0]};
		for (let i = 0; i < newColliders.length; i++) {
			if (newColliders[i].y !== y || newColliders[i].x + 1 !== x || newColliders[i].tall !== template.tall || newColliders[i].exact !== template.exact || newColliders[i].blockFlying !== template.blockFlying) {
				merge.push(template);
				template = {...newColliders[i]};
				x = newColliders[i].x;
				y = newColliders[i].y;
			} else {
				template.h++;
				x = newColliders[i].x;
			}
		}
	}
	return newColliders;
}

export function mixColliderRect(x: number, y: number, w: number, h: number, tall = true, exact = false): MixinEntity {
	return mixColliders(collider(x, y, w, h, tall, exact));
}

export function mixColliderRounded(x: number, y: number, w: number, h: number, stepsCount: number, tall = true): MixinEntity {
	return mixColliders(...roundedColliderList(x, y, w, h, stepsCount, tall));
}

export function mixColliders(...list: Collider[]): MixinEntity {
	const bounds = getColliderBounds(list);

	return base => {
		base.flags |= EntityFlags.CanCollideWith;
		base.colliders = list;
		base.bounds.collidersBounds = bounds;
	};
}

function roundedWalkableList(x: number, y: number, w: number, h: number, stepsCount: number) {
	const list: Walkable[] = [];
	const steps = predefinedSteps[stepsCount];

	if (DEVELOPMENT && !steps) {
		console.error('Invalid step count', steps);
	}

	for (let i = 0; i < steps.length; i++) {
		list.push(walkable(x + steps[i], y + i, w - steps[i] * 2, 1));
	}

	list.push(walkable(x, y + steps.length, w, h - steps.length * 2));

	for (let i = 0; i < steps.length; i++) {
		const ii = steps.length - (i + 1);
		list.push(walkable(x + steps[ii], y + h - steps.length + i, w - steps[ii] * 2, 1));
	}

	return list;
}


export function mixWalkableRect(x: number, y: number, w: number, h: number, exact = false): MixinEntity {
	return mixWalkable(collider(x, y, w, h, exact));
}

export function mixWalkableRounded(x: number, y: number, w: number, h: number, stepsCount: number): MixinEntity {
	return mixWalkable(...roundedWalkableList(x, y, w, h, stepsCount));
}

export function mixWalkable(...list: Walkable[]): MixinEntity {
	return base => {
		base.walkable = list;
	};
}

export function taperColliderSE(x: number, y: number, w: number, h: number, tall?: boolean) {
	const colliders: Collider[] = [];

	for (let iy = 0, ix = w - 2; iy < h; iy++ , ix -= ((iy % 3) ? 1 : 2)) {
		colliders.push(collider(x + ix, y + iy, w - ix, 1, tall));
	}

	return colliders;
}

export function taperColliderSW(x: number, y: number, w: number, h: number, tall?: boolean) {
	const colliders: Collider[] = [];

	for (let iy = 0, ix = w - 2; iy < h; iy++ , ix -= ((iy % 3) ? 1 : 2)) {
		colliders.push(collider(x, y + iy, w - ix, 1, tall));
	}

	return colliders;
}

export function taperColliderNW(x: number, y: number, w: number, h: number, tall?: boolean) {
	const colliders: Collider[] = [];

	for (let iy = 0, ix = 2; iy < h; iy++ , ix += ((iy % 3) ? 1 : 2)) {
		colliders.push(collider(x, y + iy, w - ix, 1, tall));
	}

	return colliders;
}

export function taperColliderNE(x: number, y: number, w: number, h: number, tall?: boolean) {
	const colliders: Collider[] = [];

	for (let iy = 0, ix = 2; iy < h; iy++ , ix += ((iy % 3) ? 1 : 2)) {
		colliders.push(collider(x + ix, y + iy, w - ix, 1, tall));
	}

	return colliders;
}

export function skewColliderNW(x: number, y: number, w: number, h: number, tall?: boolean) {
	const colliders: Collider[] = [];

	for (let iy = 0, ix = 2; iy < h; iy++ , ix += ((iy % 3) ? 1 : 2)) {
		colliders.push(collider(x - ix, y + iy, w, 1, tall));
	}

	return colliders;
}

export function skewColliderNE(x: number, y: number, w: number, h: number, tall?: boolean) {
	const colliders: Collider[] = [];

	for (let iy = 0, ix = 2; iy < h; iy++ , ix += ((iy % 3) ? 1 : 2)) {
		colliders.push(collider(x + ix, y + iy, w, 1, tall));
	}

	return colliders;
}

export function triangleColliderNW(x: number, y: number, w: number, h: number, tall?: boolean) {
	const colliders: Collider[] = [];

	for (let iy = 0, ix = 2; iy < h; iy++ , ix += ((iy % 3) ? 1 : 2)) {
		colliders.push(collider(x - ix, y + iy, w + ix, 1, tall));
	}

	return colliders;
}

export function triangleColliderNE(x: number, y: number, w: number, h: number, tall?: boolean) {
	const colliders: Collider[] = [];

	for (let iy = 0, ix = 2; iy < h; iy++ , ix += ((iy % 3) ? 1 : 2)) {
		colliders.push(collider(x, y + iy, w + ix, 1, tall));
	}

	return colliders;
}


function isInsideTriangle(x: number, y: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): boolean {
	const area = 0.5 * (-y2 * x3 + y1 * (-x2 + x3) + x1 * (y2 - y3) + x2 * y3);
	const s = 1 / (2 * area) * (y1 * x3 - x1 * y3 + (y3 - y1) * x + (x1 - x3) * y);
	const t = 1 / (2 * area) * (x1 * y2 - y1 * x2 + (y1 - y2) * x + (x2 - x1) * y);
	return s > 0 && t > 0 && 1 - s - t > 0;
}

export function triangleCollider(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, tall: boolean, exact:boolean) {
	const xMax = Math.max(x1, x2, x3);
	const yMax = Math.max(y1, y2, y3);
	const xMin = Math.min(x1, x2, x3);
	const yMin = Math.min(y1, y2, y3);
	const colliders: Collider[] = [];
	let colliderBuilder: Collider | undefined;
	for (let y = yMin; y < yMax; y++) {
		if (colliderBuilder) {
			colliders.push(colliderBuilder);
			colliderBuilder = undefined;
		}
		for (let x = xMin; x < xMax; x++) {
			if (isInsideTriangle(x, y, x1, y1, x2, y2, x3, y3)) {
				if (!colliderBuilder) {
					colliderBuilder = {x, y, w: 1, h:1, tall, exact };
				} else {
					colliderBuilder.w++;
				}
			} else {
				if (colliderBuilder) {
					colliders.push(colliderBuilder);
					colliderBuilder = undefined;
					break;
				}
			}
		}
	}
	return colliders;
}

export function mixInteract(x: number, y: number, w: number, h: number, interactRange?: number): MixinEntity {
	const interactBounds = rect(x, y, w, h);

	return base => {
		base.flags |= EntityFlags.Interactive;
		base.bounds.interactBounds = interactBounds;
		base.interactRange = interactRange;
	};
}

export function mixHardcodeChatBounds(x: number, y: number, w: number, h: number): MixinEntity {
	return base => {
		if (!SERVER) {
			base.bounds.chatBounds = rect(x, y, w, h);
		}
	};
}

export function mixInteractAt(interactRange?: number): MixinEntity {
	return base => {
		base.flags |= EntityFlags.Interactive;
		base.interactRange = interactRange;
	};
}

export function mixMinimap(color: number, rect: Rect, order = 1): MixinEntity {
	const minimap = { color, rect, order };
	return base => base.minimap = minimap;
}

export interface AnimatedMixinOptions {
	color?: number;
	repeat?: boolean;
	animations?: number[][];
	lightSprite?: AnimatedRenderable1;
	useGameTime?: boolean;
	flipped?: boolean;
	staticVariant?: PaletteRenderable;
	staticIceVariant?: PaletteRenderable;
}

export function mixAnimation(
	anim: AnimatedRenderable, fps: number, dx: number, dy: number,
	{ color = WHITE, repeat = true, animations, lightSprite, useGameTime, flipped = false, staticVariant, staticIceVariant }: AnimatedMixinOptions = {}
): MixinEntity {
	const bounds = getBoundsForFrames(anim.frames, -dx, -dy);
	const lightSpriteBounds = lightSprite ? getBoundsForFrames(lightSprite.frames, -dx, -dy) : rect(0, 0, 0, 0);

	if (SERVER && !TESTS) {
		return base => base.bounds.bounds = bounds;
	}

	return base => {
		const defaultPalette = anim.shadow && createPaletteForPaletteManager(sprites.defaultPalette);
		const palette = createPaletteForPaletteManager(anim.palette);
		base.fps = fps;
		base.totalFrames = anim.frames.length;
		base.animationTime = anim.frames.length / fps * SECOND;

		let time = repeat ? Math.random() * 5 : 0;
		let animation = 0;
		let lastFrame = base.lastFrame = 0;
		let staticVariantPalette: Palette | undefined = undefined;
		let staticIceVariantPalette: Palette | undefined = undefined;

		const getFrame = (options: DrawOptions) => {
			let frameNumber = Math.floor(time * fps);

			if (useGameTime) {
				frameNumber = Math.floor((options.gameTime / 1000) * fps);
			}

			if (animations) {
				if (repeat) {
					frameNumber = frameNumber % animations[animation].length;
				}

				return at(animations[animation], frameNumber) || 0;
			} else {
				return repeat ? (frameNumber % anim.frames.length) : Math.min(frameNumber, anim.frames.length - 1);
			}
		};

		base.bounds.bounds = bounds;
		base.palettes = [];
		defaultPalette && base.palettes.push(defaultPalette);
		palette && base.palettes.push(palette);

		if (staticVariant) {
			staticVariantPalette = createPaletteForPaletteManager(att(staticVariant.palettes, 0));
			staticVariantPalette && base.palettes.push(staticVariantPalette);
		}

		if (staticIceVariant) {
			staticIceVariantPalette = createPaletteForPaletteManager(att(staticIceVariant.palettes, 0));
			staticIceVariantPalette && base.palettes.push(staticIceVariantPalette);
		}

		base.update = function (delta: number) {
			time += delta;
			const anim = getAnimationFromEntityState(this.state);

			if (animations && anim !== animation) {
				animation = anim;
				time = 0;
			}

			const frameNumber = Math.floor(time * fps);

			if (lastFrame !== frameNumber) {
				lastFrame = frameNumber;
				return true;
			} else {
				return false;
			}
		};

		base.draw = function (batch: PaletteSpriteBatch, options: DrawOptions) {
			let fl = hasFlag(base.state, EntityState.FacingRight) ? !flipped : flipped;

			const x = toScreenX(this.x);
			const y = toScreenYWithZ(this.y, this.z);

			batch.save();
			batch.translate(x, y);

			if (hasFlag(this.state, EntityState.FacingRight) || fl) {
				batch.scale(-1, 1);
			}

			batch.translate(-dx, -dy);
			if (hasFlag(options.variant, Variant.Static) && staticVariant && staticVariant.color) {
				staticVariant.shadow && batch.drawSprite(staticVariant.shadow, options.shadowColor, defaultPalette, 0, 0);
				batch.drawSprite(staticVariant.color, WHITE, staticVariantPalette, 0, 0);
			} else if (hasFlag(options.variant, Variant.StaticIce) && staticIceVariant && staticIceVariant.color &&
					staticIceVariant.palettes
			) {
				staticIceVariant.shadow && batch.drawSprite(staticIceVariant.shadow, options.shadowColor, defaultPalette, 0, 0);
				batch.drawSprite(staticIceVariant.color, WHITE, staticIceVariantPalette, 0, 0);
			} else {
				const frame = getFrame(options);
				base.lastFrame = frame;
				const frameSprite = anim.frames[frame];
				anim.shadow && batch.drawSprite(anim.shadow, options.shadowColor, defaultPalette, 0, 0);
				frameSprite && batch.drawSprite(frameSprite, color, palette, 0, 0);
			}
			batch.restore();
		};

		if (lightSprite) {
			base.lightSpriteColor = WHITE;
			base.bounds.lightSpriteBounds = lightSpriteBounds;
			base.drawLightSprite = function (batch, options) {
				const frame = getFrame(options);
				const frameSprite = lightSprite.frames[frame];
				const x = toScreenX(this.x);
				const y = toScreenYWithZ(this.y, this.z);

				batch.save();
				batch.translate(x, y);

				if (hasFlag(this.state, EntityState.FacingRight) || flipped) {
					batch.scale(-1, 1);
				}

				batch.translate(-dx, -dy);
				batch.drawSprite(frameSprite, this.lightSpriteColor!, 0, 0);
				batch.restore();
			};
		}
	};
}

export function mixDrawWindow(
	sprite: PaletteRenderable, dx: number, dy: number, paletteIndex: number,
	padLeft: number, padTop: number, padRight: number, padBottom: number,
): MixinEntity {
	const bounds = getRenderableBounds(sprite, dx, dy);

	return base => {
		base.bounds.bounds = bounds;

		if (!SERVER || TESTS) {
			const defaultPalette = sprite.shadow && createPaletteForPaletteManager(sprites.defaultPalette);
			const palette = createPaletteForPaletteManager(att(sprite.palettes, paletteIndex));
			base.palettes = [];
			defaultPalette && base.palettes.push(defaultPalette);
			palette && base.palettes.push(palette);

			base.draw = function (batch, options) {
				const baseX = toScreenX(this.x + (this.ox || 0));
				const baseY = toScreenYWithZ(this.y + (this.oy || 0), this.z + (this.oz || 0));
				const x = baseX - dx;
				const y = baseY - dy;

				if (sprite.shadow !== undefined) {
					batch.drawSprite(sprite.shadow, options.shadowColor, defaultPalette, x, y);
				}

				if (sprite.color !== undefined) {
					batch.drawRect(options.lightColor,
						x + padLeft, y + padTop, sprite.color.w - (padLeft + padRight), sprite.color.h - (padTop + padBottom));
					batch.drawSprite(sprite.color, WHITE, palette, x, y);
				}
			};
		}
	};
}

export function mixDraw(sprite: PaletteRenderable, dx: number, dy: number, paletteIndex = 0): MixinEntity {
	const bounds = getRenderableBounds(sprite, dx, dy);

	return base => {
		base.bounds.bounds = bounds;
		base.drawableX = dx;
		base.drawableY = dy;
		if (!SERVER || TESTS) {
			const defaultPalette = sprite.shadow && createPaletteForPaletteManager(sprites.defaultPalette);
			const palette = createPaletteForPaletteManager(att(sprite.palettes, paletteIndex));
			base.palettes = [];
			defaultPalette && base.palettes.push(defaultPalette);
			palette && base.palettes.push(palette);

			base.draw = function (batch: PaletteSpriteBatch, options: DrawOptions) {
				const flipped = hasFlag(base.state, EntityState.FacingRight);
				const cx = toScreenX(this.x + (this.ox || 0));
				let x = (flipped ? (cx * -1) : cx) - this.drawableX!;
				let y = toScreenYWithZ((this.y + (this.oy || 0)), (this.z + (this.oz || 0))) - this.drawableY!;
				const opacity = 1 - 0.6 * (this.coverLifting || 0);
				if (flipped) {
					batch.save();
					batch.scale(-1, 1);
				}
				if (sprite.shadow !== undefined) {
					batch.drawSprite(sprite.shadow, options.shadowColor, defaultPalette, x, y);
				}

				batch.globalAlpha = opacity;

				if (sprite.color !== undefined) {
					batch.drawSprite(sprite.color, WHITE, palette, x, y);
				}

				batch.globalAlpha = 1;
				if (flipped) {
					batch.restore();
				}
			};
		}
	};
}

export interface MixDraw {
	sprite: PaletteRenderable;
	dx: number;
	dy: number;
	palette: number;
}

interface MixDrawHoliday extends Partial<MixDraw> {
	season: Season;
}

interface MixDrawVar {
	sprite: PaletteRenderable;
	dx: number;
	dy: number;
	palette: number;
}

export interface MixDrawSeasonal {
	summer: MixDraw;
	autumn?: Partial<MixDraw>;
	winter?: Partial<MixDraw>;
	spring?: Partial<MixDraw>;

	//Holidays
	christmas?: MixDrawHoliday;
	halloween?: MixDrawHoliday;
	newYears?:  MixDrawHoliday;
}

function addBounds(bounds: Rect, setup: MixDraw) {
	addRect(bounds, getRenderableBounds(setup.sprite, setup.dx, setup.dy));
}

export function mixDrawSeasonal(setup: MixDrawSeasonal): MixinEntity {
	const bounds = rect(0, 0, 0, 0);
	const summer = setup.summer;
	const autumn: MixDrawVar = { ...summer, ...setup.autumn };
	const winter: MixDrawVar = { ...summer, ...setup.winter };
	//const spring: MixDrawVar = { ...summer, ...setup.spring };
	const spring: MixDrawVar = { ...summer, ...setup.winter };

	addBounds(bounds, summer);
	addBounds(bounds, autumn);
	addBounds(bounds, winter);
	addBounds(bounds, spring);

	const parseSeason = (season: Season): MixDrawVar => {
		switch (season) {
			case Season.Summer:
				return summer;
			case Season.Autumn:
				return autumn;
			case Season.Winter:
				return winter;
			case Season.Spring:
				//return spring;
				return winter;
			default:
				invalidEnum(season);
		}
		return summer;
	};

	const setupHoliday = (setup?: MixDrawHoliday) => {
		if (!setup)
			return undefined;
		const season = parseSeason(setup.season);
		if (!season)
			return undefined;

		const result = { ...season, ...setup };
		addBounds(bounds, result);
		return result;
	};


	const christmas = setupHoliday(setup.christmas);
	const halloween = setupHoliday(setup.halloween);
	const newYears = setupHoliday(setup.newYears);

	return (base, _, worldState) => {
		base.bounds.bounds = bounds;

		if (!SERVER || TESTS) {
			let season = Season.Summer;
			let holiday = Holiday.None;
			let { sprite, dx, dy, palette: paletteIndex } = setup.summer;
			let defaultPalette: Palette | undefined = undefined;
			let palette: Palette | undefined = undefined;

			const setupSeason = (newSeason: Season, newHoliday: Holiday) => {
				season = newSeason;
				holiday = newHoliday;
				let set: MixDraw;

				switch (holiday) {
					case Holiday.Christmas:
						set = christmas || parseSeason(season);
						break;
					case Holiday.Halloween:
						set = halloween || parseSeason(season);
						break;
					case Holiday.NewYears:
						set = newYears || parseSeason(season);
						break;
					default:
						set = parseSeason(season);
						break;
				}

				sprite = set.sprite;
				dx = set.dx;
				dy = set.dy;
				paletteIndex = set.palette;

				if (base.palettes) {
					for (const palette of base.palettes) {
						releasePalette(palette);
					}
				}

				defaultPalette = sprite.shadow && createPaletteForPaletteManager(sprites.defaultPalette);
				palette = createPaletteForPaletteManager(att(sprite.palettes, paletteIndex));
				base.palettes = [];
				defaultPalette && base.palettes.push(defaultPalette);
				palette && base.palettes.push(palette);
			};

			setupSeason(worldState.season, worldState.holiday);

			base.draw = function (batch: PaletteSpriteBatch, options: DrawOptions) {
				const x = toScreenX(this.x + (this.ox || 0)) - dx;
				const y = toScreenYWithZ(this.y + (this.oy || 0), this.z + (this.oz || 0)) - dy;
				const opacity = 1 - 0.6 * (this.coverLifting || 0);

				if (sprite.shadow !== undefined) {
					batch.drawSprite(sprite.shadow, options.shadowColor, defaultPalette, x, y);
				}

				batch.globalAlpha = opacity;

				if (sprite.color !== undefined) {
					batch.drawSprite(sprite.color, WHITE, palette, x, y);
				}

				batch.globalAlpha = 1;

				if (season !== options.season || holiday !== options.holiday) {
					setupSeason(options.season, options.holiday);
				}
			};
		}
	};
}

/*function splitSprite(sprite: Sprite, x: number, w: number, h: number) {
	const result: Sprite[] = [];

	for (let y = 0; y < sprite.h; y += h) {
		result.push({ x: sprite.x + x, y: sprite.y + y, w, h, ox: sprite.ox, oy: sprite.oy, type: sprite.type });
	}

	return result;
}

const poles = [
	{ sprite: sprites.direction_pole_3, dy: -39 },
	{ sprite: sprites.direction_pole_4, dy: -50 },
	{ sprite: sprites.direction_pole_5, dy: -61 },
];

const shadowLeft = sprites.direction_shadow_left.shadow;
const shadowRight = sprites.direction_shadow_right.shadow;
const leftSprites = splitSprite(sprites.direction_left_right.color, 0, 17, 10);
const rightSprites = splitSprite(sprites.direction_left_right.color, 17, 17, 10);

const dirUpDown = [
	{
		shadowUp: sprites.direction_shadow_up_left.shadow,
		shadowDown: sprites.direction_shadow_down_right.shadow,
		spriteUp: sprites.direction_up_left.color,
		spriteDown: sprites.direction_down_right.color,
		shadowUpDX: -6, shadowUpDY: -9,
		shadowDownDX: -1, shadowDownDY: 3,
		upDX: -6, upDY: -7,
		downDX: -1, downDY: 5,
	},
	{
		shadowUp: sprites.direction_shadow_up_right.shadow,
		shadowDown: sprites.direction_shadow_down_left.shadow,
		spriteUp: sprites.direction_up_right.color,
		spriteDown: sprites.direction_down_left.color,
		shadowUpDX: 1, shadowUpDY: -9,
		shadowDownDX: -4, shadowDownDY: 3,
		upDX: 1, upDY: -7,
		downDX: -5, downDY: 4,
	},
];

export function mixDrawDirectionSign(): MixinEntity {
	const poleDX = -4;
	const leftDX = -20;
	const rightDX = 3;
	const plateDY = 2;
	const leftRightStep = 11;
	const upDownStep = 11;

	return (base, options = {}) => {
		const { sign: { r = 0, w = [], e = [], s = [], n = [] } = {} } = options as SignEntityOptions;
		const max = clamp(Math.max(w.length, e.length, s.length, n.length), 3, 5);
		const boundsH = 7 + max * 11;

		base.bounds.bounds = rect(-20, -boundsH, 40, boundsH);
		base.options = options;

		if (SERVER && !TESTS)
			return;

		const {
			shadowUp, shadowDown, spriteUp, spriteDown, upDX, upDY, downDX, downDY,
			shadowUpDX, shadowUpDY, shadowDownDX, shadowDownDY,
		} = dirUpDown[r];
		const leftShadow = !!w.length;
		const rightShadow = !!e.length;
		const upShadow = !!n.length;
		const downShadow = !!s.length;
		const pole = poles[max - 3];

		const defaultPalette = pole.sprite.shadow && createPaletteForPaletteManager(sprites.defaultPalette);
		const palette = createPaletteForPaletteManager(att(pole.sprite.palettes, 0));
		base.palettes = [];
		defaultPalette && base.palettes.push(defaultPalette);
		palette && base.palettes.push(palette);

		base.draw = function (batch, options) {
			const x = toScreenX(this.x);
			const y = toScreenYWithZ(this.y, this.z);

			batch.drawSprite(pole.sprite.shadow, options.shadowColor, defaultPalette, x + poleDX, y + pole.dy);
			leftShadow && batch.drawSprite(shadowLeft, options.shadowColor, defaultPalette, x - 18, y - 1);
			rightShadow && batch.drawSprite(shadowRight, options.shadowColor, defaultPalette, x + 4, y - 1);
			upShadow && batch.drawSprite(shadowUp, options.shadowColor, defaultPalette, x + shadowUpDX, y + shadowUpDY);
			downShadow && batch.drawSprite(shadowDown, options.shadowColor, defaultPalette, x + shadowDownDX, y + shadowDownDY);

			for (let i = n.length - 1; i >= 0; i--) {
				if (n[i] !== -1) {
					batch.drawSprite(spriteUp, WHITE, palette, x + upDX, y + pole.dy + upDY + i * upDownStep);
				}
			}

			batch.drawSprite(pole.sprite.color, WHITE, palette, x + poleDX, y + pole.dy);

			for (let i = 0; i < w.length; i++) {
				if (w[i] !== -1) {
					const sprite = leftSprites[w[i]];
					sprite && batch.drawSprite(sprite, WHITE, palette, x + leftDX, y + pole.dy + plateDY + i * leftRightStep);
				}
			}

			for (let i = 0; i < e.length; i++) {
				if (e[i] !== -1) {
					const sprite = rightSprites[e[i]];
					sprite && batch.drawSprite(rightSprites[e[i]], WHITE, palette, x + rightDX, y + pole.dy + plateDY + i * leftRightStep);
				}
			}

			for (let i = s.length - 1; i >= 0; i--) {
				if (s[i] !== -1) {
					batch.drawSprite(spriteDown, WHITE, palette, x + downDX, y + pole.dy + downDY + i * upDownStep);
				}
			}
		};
	};
}*/

export function mixLight(color: number, dx: number, dy: number, w: number, h: number): MixinEntity {
	return base => {
		if (!SERVER || TESTS) {
			base.lightOn = true;
			base.lightColor = color;
			base.lightScale = 1;
			base.lightTarget = 1;
			base.lightScaleAdjust = 1;
			const adjustedScale = base.lightScale * base.lightScaleAdjust * LIGHT_VOLUME_SCALE;
			base.bounds.lightBounds = rect(-(dx + w / 2), -(dy + h / 2), w * adjustedScale, h * adjustedScale);
			base.drawLight = function (batch: SpriteBatch) {
				if (!this.lightOn)
					return;

				const flipped = hasFlag(base.state, EntityState.FacingRight);
				const xx = toScreenX(this.x);
				const x = flipped ? xx * -1 : xx;
				const y = toScreenYWithZ(this.y, this.z);
				const width = w * adjustedScale;
				const height = h * adjustedScale;
				const color = this.lightColor!;
				if (flipped) {
					batch.save();
					batch.scale(-1, 1);
				}
				batch.drawImage(color, -1, -1, 2, 2, x - (dx + width / 2), y - (dy + height / 2), width, height);
				if (flipped) {
					batch.restore();
				}
			};
		}
	};
}

export interface Light {
	color: number;
	dx: number;
	dy: number;
	w: number;
	h: number;
}

export function mixLightSprite(sprite: Sprite, color: number, dx: number, dy: number): MixinEntity {
	return base => {
		if (!SERVER || TESTS) {
			base.lightSpriteOn = true;
			base.lightSpriteX = dx;
			base.lightSpriteY = dy;
			base.lightSpriteColor = color;
			base.bounds.lightSpriteBounds = getBounds(sprite, -dx, -dy);
			base.drawLightSprite = function (batch: SpriteBatch) {
				if (!this.lightSpriteOn)
					return;

				const flipped = hasFlag(base.state, EntityState.FacingRight);

				const cx = toScreenX(this.x);
				const x = flipped ? (cx * -1) - this.lightSpriteX! : cx - this.lightSpriteX!;
				const y = toScreenYWithZ(this.y, this.z) - this.lightSpriteY!;
				if (flipped) {
					batch.save();
					batch.scale(-1, 1);
				}
				batch.drawSprite(sprite, this.lightSpriteColor || BLACK, x, y);
				if (flipped) {
					batch.restore();
				}
			};
		}
	};
}

//function getLightsBounds(lights: Light[], scale: number) {
//	const bounds = rect(0, 0, 0, 0);
//
//	for (const light of lights) {
//		addRect(bounds,
//			rect(-(light.dx + light.w * scale * 0.5),
//				-(light.dy + light.h * scale * 0.5),
//				light.w * scale,
//				light.h * scale));
//	}
//
//	return bounds;
//}
//
//export function mixLights(...list: Light[]): MixinEntity {
//	return base => {
//		if (TOOLS) {
//			base.__lights = list;
//		}
//		if (!SERVER || TESTS) {
//			base.lightOn = true;
//			//base.lightColor = color;
//			base.lightScale = 1;
//			base.lightTarget = 1;
//			base.lightScaleAdjust = 1;
//			base.lightBounds = getLightsBounds(list, LIGHT_VOLUME_SCALE * 2);
//			base.drawLight = function (batch: SpriteBatch) {
//				if (!this.lightOn)
//					return;
//
//				const scale = LIGHT_VOLUME_SCALE * base.lightScale! * base.lightScaleAdjust!;
//				const screenX = (this.x * tileWidth) | 0;
//				const screenY = (this.y * tileHeight - this.z * tileElevation) | 0;
//				base.lightBounds = getLightsBounds(list, scale);
//
//				for (const light of list) {
//					const width = light.w * scale;
//					const height = light.h * scale;
//					const color = light.color;
//
//					batch.drawImage(color, -1, -1, 2, 2, screenX - (light.dx + width * 0.5), screenY - (light.dy + height * 0.5), width, height);
//			   }
//			};
//		}
//	};
//}

export function mixDrawRain(): MixinEntity {
	const sprite = sprites.rainfall.color; // 110x477
	const bounds = rect(toScreenX(-4), -sprite.h, toScreenX(8), sprite.h);

	return base => {
		base.bounds.bounds = bounds;

		if (SERVER && !TESTS)
			return;

		let time = 0;
		const palette = createPaletteForPaletteManager(sprites.defaultPalette);
		base.palettes = [palette];

		// update(delta: number) {
		// 	time += delta * 1000;

		// 	if (time > 200) {
		// 		time -= 200;
		// 	}
		// },

		base.draw = function (batch: PaletteSpriteBatch) {
			const x = toScreenX(this.x) + bounds.x;
			const y = toScreenYWithZ(this.y, this.z) - sprite.h + Math.floor(time);
			batch.drawImage(sprite.type, RED, palette, sprite.x, sprite.y, sprite.w, sprite.h, x, y, sprite.w, sprite.h);
		};
	};
}

export function mixDrawShadow(sprite: PaletteRenderable, dx: number, dy: number, shadowColor?: number): MixinEntity {
	const bounds = getRenderableBounds(sprite, dx, dy);

	return base => {
		base.bounds.bounds = bounds;

		if (!SERVER || TESTS) {
			const defaultPalette = createPaletteForPaletteManager(sprites.defaultPalette);
			base.palettes = [defaultPalette];
			base.draw = function (batch: PaletteSpriteBatch, options: DrawOptions) {
				const flipped = hasFlag(base.state, EntityState.FacingRight);
				const cx = toScreenX(this.x + (this.ox || 0));
				const x = flipped ? (cx * -1) - dx : cx - dx;
				const y = toScreenYWithZ(this.y + (this.oy || 0), this.z) - dy;
				const color = shadowColor === undefined ? options.shadowColor : shadowColor;
				if (flipped) {
					batch.save();
					batch.scale(-1, 1);
				}
				sprite.shadow && batch.drawSprite(sprite.shadow, color, defaultPalette, x, y, undefined, options.ghosting);
				if (flipped) {
					batch.restore();
				}
			};
		}
	};
}

export function mixDrawShadowless(sprite: PaletteRenderable, dx: number, dy: number, paletteIndex = 0): MixinEntity {
	const bounds = getRenderableBounds(sprite, dx, dy);

	return base => {
		base.bounds.bounds = bounds;

		if (!SERVER || TESTS) {
			const defaultPalette = createPaletteForPaletteManager(sprites.defaultPalette);
			const palette = createPaletteForPaletteManager(att(sprite.palettes, paletteIndex));
			base.palettes = [];
			defaultPalette && base.palettes.push(defaultPalette);
			palette && base.palettes.push(palette);

			base.draw = function (batch: PaletteSpriteBatch) {
				const x = toScreenX(this.x + (this.ox || 0)) - dx;
				const y = toScreenYWithZ(this.y + (this.oy || 0), this.z + (this.oz || 0)) - dy;
				const opacity = 1 - 0.6 * (this.coverLifting || 0);

				batch.globalAlpha = opacity;

				if (sprite.color !== undefined) {
					batch.drawSprite(sprite.color, WHITE, palette, x, y);
				}

				batch.globalAlpha = 1;
			};
		}
	};
}

export function mixBobbing(bobsFps: number, bobs: number[]): MixinEntity {
	return base => {
		base.flags |= EntityFlags.Bobbing;
		base.bobsFps = bobsFps;
		base.bobs = bobs;
	};
}

let fullWalls = true;

export function toggleWalls() {
	fullWalls = !fullWalls;
	return fullWalls;
}

export function mixDrawWall(
	full: PaletteRenderable, half: PaletteRenderable, dx: number, dy: number, dy2: number
): MixinEntity {
	const fullBounds = getRenderableBounds(full, dx, dy);
	// const halfBounds = getRenderableBounds(half, dx, dy2);

	return base => {
		base.bounds.bounds = fullBounds; // fullWalls ? fullBounds : halfBounds

		if (SERVER && !TESTS)
			return;

		const fullPalette = createPaletteForPaletteManager(att(full.palettes, 0));
		const halfPalette = createPaletteForPaletteManager(att(half.palettes, 0));

		base.palettes = [];
		fullPalette && base.palettes.push(fullPalette);
		halfPalette && base.palettes.push(halfPalette);

		base.draw = function (batch: PaletteSpriteBatch) {
			const sprite = fullWalls ? full : half;
			const palette = fullWalls ? fullPalette : halfPalette;
			const x = toScreenX(this.x) - dx;
			const y = toScreenYWithZ(this.y, this.z) - (fullWalls ? dy : dy2);
			sprite.color && batch.drawSprite(sprite.color, WHITE, palette, x, y);
		};
	};
}

export function mixDrawSpider(
	sprite: PaletteRenderable, dx: number, dy: number
): MixinEntity {
	const heightOffset = 30;
	const spriteColor = sprite.color;
	const baseBounds = getRenderableBounds(sprite, dx, dy);

	if (!spriteColor)
		throw new Error('Missing sprite');

	return base => {
		const { height, time } = base.options as { height: number; time: number; };
		const bounds = { ...baseBounds };
		bounds.y -= (height + heightOffset);
		bounds.h += height;
		base.bounds.bounds = bounds;

		if (SERVER && !TESTS)
			return;

		const palette = createPaletteForPaletteManager(sprite.palettes && sprite.palettes[0]);
		base.palettes = [palette];

		base.draw = function (batch: PaletteSpriteBatch, options: DrawOptions) {
			const t = options.gameTime / SECOND - time;
			const h = clamp(Math.sin(t / 4) * 4, 0, 1) * height;

			if (h < height) {
				const lineLength = height - h - 4;
				const x = toScreenX(this.x) - dx;
				const y = toScreenYWithZ(this.y, this.z) - dy - heightOffset - h;

				batch.drawRect(0x181818ff, x + 2, y - lineLength, 1, lineLength + 1);
				batch.drawSprite(spriteColor, WHITE, palette, x, y);
			}
		};
	};
}
export function mixMerge(...mixes: MixinEntity[]): MixinEntity {
	return (entity: Entity, options: EntityOptions, state: EntityWorldState) => {
		for (const mix of mixes) {
			mix(entity, options, state);
		}
	};
}

export function modifyCollidersToNoneFlyable(): MixinEntity {
	return base => {
		if (!base.colliders) return;
		for (const collider of base.colliders) {
			collider.blockFlying = true;
			collider.tall = false;
		}
	};
}

export function mixCover(x: number, y: number, w: number, h: number): MixinEntity {
	const bounds = rect(x, y, w, h);
	return base => base.bounds.coverBounds = bounds;
}

export function mixFlags(flags: EntityFlags): MixinEntity {
	return base => base.flags |= flags;
}

export function mixWalkableFlags(flags: WalkableState): MixinEntity {
	return base => base.walkableFlags = flags;
}

export function mixInteractAction(action: InteractAction): MixinEntity {
	return base => base.interactAction = action;
}

export function mixBounds(x: number, y: number, w: number, h: number): MixinEntity {
	const bounds = rect(x, y, w, h);
	return base => base.bounds.bounds = bounds;
}

export function mixServerFlags(flags: ServerFlags): MixinEntity {
	if (SERVER) {
		return base => base.serverFlags! |= flags;
	} else {
		return () => { };
	}
}

export function mixOrder(order: number): MixinEntity {
	return base => base.order = order;
}

interface MixingChildOptions {
	mixins: MixinEntity[];
	offset?: {
		x?: number;
		y?: number;
		z?: number;
	}
}

// experimental function
export function mixChildrenDraw(children: MixingChildOptions[]): MixinEntity {
	if (!SERVER) {
		return (base, options, worldState) => {
			/*
				TODO: test performance
			*/
			base.bindChildren = (parentEntity) => {
				parentEntity.children = [];
				const parentLinker = (entity: Entity, value: keyof Entity, getter: () => any) => {
					Object.defineProperty(entity, value, {
						get: () => getter(),
						set: (newValue: Entity) => parentEntity[value] = newValue,
					});
				};
				for (let i = 0; i < children.length; i++) {
					const x = toWorldX(children[i].offset?.x || 0);
					const y = toWorldY(children[i].offset?.y || 0);
					const z = toWorldY(children[i].offset?.z || 0);
					const child = parentEntity.children[i] ? parentEntity.children[i] : { x, y, z, id: 0, order: 0, state: 0, bounds: {}, rtBounds: {} } as Entity;
					for (let j = 0; j < children[i].mixins.length; j++) {
						children[i].mixins[j](child as any, options, worldState);
					}
					for (const key of Object.keys(child.bounds)) {
						const k = key as keyof EntityBounds;
						if (parentEntity.bounds[k] && child.bounds[k]) {
							parentEntity.bounds[k] = addRects(parentEntity.bounds[k]!, child.bounds[k]!);
						} else {
							parentEntity.bounds[k] = cloneDeep(child.bounds[k]!);
						}
					}
					createRuntimeBounds(child);

					parentLinker(child, 'x', () => parentEntity.x + x);
					parentLinker(child, 'y', () => parentEntity.y + y);
					parentLinker(child, 'z', () => parentEntity.z + z);
					parentLinker(child, 'order', () => parentEntity.order);
					parentLinker(child, 'id', () => parentEntity.id);
					parentLinker(child, 'state', () => parentEntity.state);

					parentLinker(child, 'depth', () => parentEntity.depth);
					parentLinker(child, 'lightSpriteOn', () => parentEntity.lightSpriteOn);
					parentLinker(child, 'lightOn', () => parentEntity.lightOn);
					parentLinker(child, 'bounds', () => parentEntity.bounds);
					parentLinker(child, 'rtBounds', () => parentEntity.rtBounds);
					//parentLinker(child, 'bounds', () => parentEntity.coverBounds);

					child.parent = base;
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

export function createRuntimeBounds(entity: Entity) {
	for (const key of Object.keys(entity.bounds)) {
		const k = key as keyof EntityBounds;
		const value = entity.bounds[k];
		if (value) {
			entity.rtBounds[k] = entity.bounds[k] && isEmptyBounds(value) ? value /* We don't create new object for empty bounds */ : cloneDeep(value);
		}
	}
}
