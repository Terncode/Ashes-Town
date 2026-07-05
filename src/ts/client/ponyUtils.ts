/// <reference path="../../typings/my.d.ts" />

import { range, dropRight, compact, max, zip } from 'lodash';
import {
	Eye, Iris, Muzzle, ExpressionExtra, Sprite, ColorExtraSets, ColorExtra,
	ColorExtraSet, Pony, BrowserSettings, EntityWorldState, PonyObject,
	PonyInfoBase,
	SpriteSetBase
} from '../common/interfaces/interfaces';
import * as sprites from '../generated/sprites';
import { HEAD_ACCESSORY_OFFSETS, EXTRA_ACCESSORY_OFFSETS, EAR_ACCESSORY_OFFSETS } from '../common/offsets';
import { createAnEntity } from '../common/entities';
import { empty } from '../common/utils';
import { Season, Holiday } from '../common/interfaces/commonInterfaces';
import { mockPaletteManager } from '../common/paletteManager';
import { PonyState } from '../common/ponyHelpers';

export const BLINK_FRAMES = [2, 6, 6, 4, 2];
export const SLEEVED_ACCESSORIES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
export const SLEEVED_BACK_ACCESSORIES = [5, 6];
export const LEG_ACCESSORY_IN_FRONT = [5];
export const BATTLE_SADDLE = [1, 2];
export const NO_MANE_HEAD_ACCESSORIES = [0, 16];
export const NO_EARS_HEAD_ACCESSORIES = [0, 5, 6, 7, 16, 17, 18, 19, 59, 60];
export const HAT_ACCESSORY = [
	20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38,
	39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57,
	58, 59, 60, 61, 62, 63, 64, 65];
export const HIDEABLE_EAR_HAT_ACCESSORY = [
	21, 22, 23, 24, 25, 30, 31, 32, 33, 34,
	36, 37, 41, 42, 43, 53, 54, 55, 56, 62, 65
]; //must not overlap with line below
export const FORCE_NO_EARS_HAT_ACCESSORY = [20, 27, 29, 35, 38, 40, 47, 57, 58, 59, 60]; //keep 27, 29, 35, 40
export const NO_EAR_MASK_ACCESSORY = [7, 17];
export const FRONT_NECK_ACCESSORIES = [21, 22, 23, 24];
export const ABOVE_LEG_NECK_ACCESSORIES = [6, 11];
export const SHOW_BACKMANE_HAT_ACCESSORY = [
	21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35,
	36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 48, 49, 50, 51,
	52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65
];
export const MASK_ABOVE_SNOUT = [1, 2, 3, 4, 5, /*6, 7,*/ 8, 9, 10, 11, 12, 13, 14, 15, 16, /*17,*/ 18];
export const HAT_ABOVE_SNOUT = [24, 33, 35, 40, 43, 53, 54, 55, 56, 57, 58, 62];

export type Sprites = (Sprite | undefined)[];
export type Sets = ColorExtraSets[]; // [frame][type][pattern]

export const headCenter = [
	undefined,
	[[0].map(i => sprites.head[2]![0]![i])],
];

export const claws: Sets = sprites.frontLegHooves
	.map(f => f && [undefined, undefined, undefined, f[6], undefined, undefined]);
export const frontHooves: Sets = sprites.frontLegHooves;
//.map(f => f && [...f.slice(0, 4), ...f.slice(5)]);

export const frontHoovesInFront = [false, false, true, true, false, false, true, true];
export const backHoovesInFront = [false, false, true, false, false, true, true];

const bodyFrames = sprites.body.length;

export const wings = createCompleteSets(sprites.wings, 3 + 12);
export const tails = createCompleteSets(sprites.tails, 3);
export const chest = createCompleteSets(sprites.chestAccessories, bodyFrames);
export const chestBehind = createCompleteSets(sprites.chestAccessoriesBehind, bodyFrames);
export const backAccessories = createCompleteSets(sprites.backAccessories, bodyFrames);
export const neckAccessories = createCompleteSets(sprites.neckAccessories, bodyFrames);
export const waistAccessories = createCompleteSets(sprites.waistAccessories, bodyFrames + 1);
export const waistAccessoriesBehind = createCompleteSets(sprites.waistAccessoriesBehind, bodyFrames + 1);
export const waistBattleAccessories = createCompleteSets(sprites.waistBattleAccessories, bodyFrames + 1);
export const waistBattleAccessoriesBehind = createCompleteSets(sprites.waistBattleAccessoriesBehind, bodyFrames + 1);
export const waistGunAccessories = createCompleteSets(sprites.waistGunAccessories, bodyFrames + 1);
export const bodyExtras = createCompleteSets(sprites.bodyExtrasFront, bodyFrames + 1);
export const bodyExtrasOptinal = createCompleteSets(sprites.bodyExtrasOptional, bodyFrames);
export const bodyExtrasBehind = createCompleteSets(sprites.bodyExtrasBehind, bodyFrames);

function frameType(sets: Sets, frame: number, type: number) {
	const set = sets[frame];
	return set && set[type];
}

function createCompleteSets(sets: Sets, frameCount: number): Sets {
	const typeCount = sets.reduce((max, s) => Math.max(max, s ? s.length : 0), 0);
	const typeRange = range(0, typeCount);
	const result: Sets = [];

	for (let frame = 0; frame < frameCount; frame++) {
		result.push(typeRange.map(type => frameType(sets, frame, type) || frameType(result, frame - 1, type)));
	}

	return result;
}

export function canFly(info: PonyInfoBase<any, SpriteSetBase>) {
	const type = info.wings && info.wings.type || 0;
	return type > 0;
}

export function canMagic(info: PonyInfoBase<any, SpriteSetBase>) {
	const type = info.horn && info.horn.type || 0;
	return type === 1 || type === 2 || type === 3 || type === 14;
}

export function flipIris(iris: Iris): Iris {
	if (iris === Iris.Left || iris === Iris.UpLeft) {
		return iris + 1;
	} else if (iris === Iris.Right || iris === Iris.UpRight) {
		return iris - 1;
	} else {
		return iris;
	}
}

export function flipFaceAccessoryType(type: number) {
	if (type === 6) return 7;
	if (type === 7) return 6;

	if (type === 9) return 10;
	if (type === 10) return 9;

	if (type === 15) return 16;
	if (type === 16) return 15;

	if (type === 21) return 22;
	if (type === 22) return 21;

	if (type === 23) return 24;
	if (type === 24) return 23;

	return type;
}

export function flipFaceAccessoryPattern(type: number, pattern: number) {
	if (type === 2) { // dark glasses
		if (pattern === 1) return 2;
		if (pattern === 2) return 1;
	} else if (type === 11) { // large dark glasses
		if (pattern === 1) return 2;
		if (pattern === 2) return 1;
	} else if (type === 26) { //aviators
		if (pattern === 1) return 2;
		if (pattern === 2) return 1;
		if (pattern === 3) return 4;
		if (pattern === 4) return 3;
	} else if (type === 28) { //small shades
		if (pattern === 1) return 2;
		if (pattern === 2) return 1;
		if (pattern === 3) return 4;
		if (pattern === 4) return 3;
	} else if (type === 30) { //stylish shades
		if (pattern === 1) return 2;
		if (pattern === 2) return 1;
		if (pattern === 3) return 4;
		if (pattern === 4) return 3;
	}

	return pattern;
}

export const defaultExpression = {
	left: Eye.Neutral,
	leftIris: Iris.Forward,
	right: Eye.Neutral,
	rightIris: Iris.Forward,
	muzzle: Muzzle.Neutral,
	extra: ExpressionExtra.None,
};

export const blinkFrames: Eye[][] = [];

function setupBlinkFrames(frames: Eye[]) {
	dropRight(frames, 1).forEach((f, i) => blinkFrames[f] = blinkFrames[f] || frames.slice(i + 1));
}

setupBlinkFrames([Eye.Neutral, Eye.Neutral2, Eye.Neutral3, Eye.Neutral4, Eye.Neutral5, Eye.Closed]);
setupBlinkFrames([Eye.Frown, Eye.Frown2, Eye.Frown3, Eye.Frown4, Eye.Closed]);
setupBlinkFrames([Eye.Sad, Eye.Sad2, Eye.Sad3, Eye.Sad4, Eye.Neutral5, Eye.Closed]);
setupBlinkFrames([Eye.Angry, Eye.Angry2, Eye.Neutral4, Eye.Neutral5, Eye.Closed]);

// sets

function mergeColorExtras(sprites: (ColorExtra | undefined)[]): ColorExtra | undefined {
	const filtered = compact(sprites);

	return {
		...filtered[0],
		colors: max(filtered.map(x => x.colors || 0)),
		colorMany: filtered.length > 1 ? filtered.map(x => x.color) : undefined,
	};
}

function mergeSprites(sets: ColorExtraSet[]): ColorExtraSet {
	return zip(...sets).map(mergeColorExtras);
}

function mergeSpriteSets(...sets: ColorExtraSets[]): ColorExtraSets {
	return zip(...sets).map(mergeSprites);
}

export const backLegSleeves: Sets = sprites.backLegSleeves
	.map(sets => sets && [undefined, undefined, undefined, undefined, undefined, ...sets]);

// TEMP: remove summer hat
//sprites.headAccessoriesBehind.pop();
//sprites.headAccessories.pop();

export const mergedManes = mergeSpriteSets(sprites.behindManes, sprites.topManes, sprites.frontManes)!;
export const mergedBackManes = mergeSpriteSets(sprites.backBehindManes, sprites.backFrontManes)!;
export const mergedFacialHair = mergeSpriteSets(sprites.facialHairBehind, sprites.facialHair)!;
export const mergedMasks = mergeSpriteSets(sprites.masksBehindBehind, sprites.masksBehind, sprites.masks)!;
export const mergedEarAccessories = mergeSpriteSets(sprites.earAccessoriesBehind, sprites.earAccessories)!;
export const mergedHeadAccessories = mergeSpriteSets(sprites.headAccessoriesBehind, sprites.headAccessoriesExtra, sprites.headAccessories)!;
export const mergedFaceAccessories = mergeSpriteSets(sprites.faceAccessories, sprites.faceAccessories2)!;
export const mergedNeckAccessories = mergeSpriteSets(sprites.neckAccessoriesBehind[1], sprites.neckAccessoriesMiddle[1], sprites.neckAccessoriesMiddleFixForCape[1], sprites.neckAccessories[1])!;
export const mergedChestAccessories = mergeSpriteSets(sprites.chestAccessoriesBehind[1], sprites.chestAccessories[1])!;
export const mergedBackAccessories = mergeSpriteSets(sprites.backAccessories[1], sprites.backAccessoriesPocket[1])!;
export const mergedFrontLegAccessories = mergeSpriteSets(sprites.frontLegAccessories[1], sprites.frontLegAccessoriesFront[1])!;
export const mergedWaistBattleAccessories = mergeSpriteSets(sprites.waistBattleAccessoriesBehind[1], sprites.waistBattleAccessories[1])!;
export const mergedWaistAccessories = mergeSpriteSets(sprites.waistAccessoriesBehind[1], sprites.waistAccessories[1])!;
export const mergedBodyExtras = mergeSpriteSets(sprites.bodyExtrasFront[1], sprites.bodyExtrasOptional[1], sprites.bodyExtrasBehind[1])!;
export const mergedExtraAccessories = mergeSpriteSets(sprites.extraAccessoriesBehind, sprites.extraAccessories)!
	.slice(0, DEVELOPMENT ? 100 : 2);

if (DEVELOPMENT) {
	assertSizes('HEAD_ACCESSORY_OFFSETS', HEAD_ACCESSORY_OFFSETS, mergedManes);
	assertSizes('EXTRA_ACCESSORY_OFFSETS', EXTRA_ACCESSORY_OFFSETS, mergedManes);
	assertSizes('EAR_ACCESSORY_OFFSETS', EAR_ACCESSORY_OFFSETS, sprites.ears);
	assertSizes('frontHoovesInFront', frontHoovesInFront, frontHooves[1]!);
	assertSizes('backHoovesInFront', backHoovesInFront, sprites.backLegHooves[1]!);
}

function assertSizes(name: string, a: any[], b: any[]) {
	if (a.length !== b.length) {
		throw new Error(`Invalid ${name} length (${a.length} !== ${b.length})`);
	}
}

export function getPonyHoldType(pony?: Pony) {
	return (pony && pony.hold) || 0;
}

export function getPonyGunType(pony?: Pony) {
	return (pony && pony.gun) || 0;
}

export const mockWorldState: EntityWorldState = { season: Season.Spring, holiday: Holiday.None };

export function updateStateHeld(state: PonyState, browser: BrowserSettings, pony?: PonyObject, serverId?: string) {
	const charRenderHeld = browser.charRenderHeld === undefined ? true : browser.charRenderHeld;

	if (serverId && pony && pony.states && pony.states[serverId]) {
		const ponyState = pony.states[serverId];
		if (charRenderHeld) {
			if (state.holding?.type !== ponyState?.hold) {
				state.holding = ponyState?.hold ? createAnEntity(ponyState.hold, 0, 0, 0, empty, mockPaletteManager, mockWorldState) : undefined;
			}
		} else {
			state.holding = undefined;
		}
	} else {
		state.holding = undefined;
	}
}
