import * as sprites from '../../../generated/sprites';
import { repeat } from '../../utils';
import { mixAnimation, mixOrder } from '../mixins';
import { registerMix, n } from '../register';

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
