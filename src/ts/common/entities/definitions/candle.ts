import * as sprites from '../../../generated/sprites';
import { AnimatedRenderable, EntityFlags, PaletteRenderable } from '../../interfaces/interfaces';
import { AnimatedRenderable1, mixAnimation, mixColliderRounded,
	mixFlags, mixInteract, mixLight } from '../mixins';
import { doodad, n, registerMix } from '../register';

//large
const candleLargeCollider = mixColliderRounded(-4, 2, 8, 4, 1, false);
const candleLargeDX = 8;
const candleLargeDY = 20;
const candleLargeAnimOff = [0];

const candleLargeWhiteSprites = sprites.candle_largeWhite;
const candleLargeWhiteAnimOn = candleLargeWhiteSprites.frames.map((_, i) => i).slice(1);
const candleLargeRedSprites = sprites.candle_largeRed;
const candleLargeRedAnimOn = candleLargeRedSprites.frames.map((_, i) => i).slice(1);
const candleLargeBlackSprites = sprites.candle_largeBlack;
const candleLargeBlackAnimOn = candleLargeBlackSprites.frames.map((_, i) => i).slice(1);

const candleLargeLightSpriteOn: AnimatedRenderable1 = {
	frames: sprites.candle_large_light.frames,
};

const candleLargeWhiteSpriteOff: PaletteRenderable = {
	color: candleLargeWhiteSprites.frames[0],
	shadow: candleLargeWhiteSprites.shadow,
	palettes: [candleLargeWhiteSprites.palette],
};
const candleLargeRedSpriteOff: PaletteRenderable = {
	color: candleLargeRedSprites.frames[0],
	shadow: candleLargeRedSprites.shadow,
	palettes: [candleLargeRedSprites.palette],
};
const candleLargeBlackSpriteOff: PaletteRenderable = {
	color: candleLargeBlackSprites.frames[0],
	shadow: candleLargeBlackSprites.shadow,
	palettes: [candleLargeBlackSprites.palette],
};

const candleLargeWhiteSpriteOn: AnimatedRenderable = {
	frames: candleLargeWhiteSprites.frames.slice(1),
	shadow: candleLargeWhiteSprites.shadow,
	palette: candleLargeWhiteSprites.palette,
};
const candleLargeRedSpriteOn: AnimatedRenderable = {
	frames: candleLargeRedSprites.frames.slice(1),
	shadow: candleLargeRedSprites.shadow,
	palette: candleLargeRedSprites.palette,
};
const candleLargeBlackSpriteOn: AnimatedRenderable = {
	frames: candleLargeBlackSprites.frames.slice(1),
	shadow: candleLargeBlackSprites.shadow,
	palette: candleLargeBlackSprites.palette,
};

export const candleLargeWhiteOff = doodad(n('candleLargeWhite-off'),
	candleLargeWhiteSpriteOff, candleLargeDX, candleLargeDY, 0,
	candleLargeCollider);
export const candleLargeRedOff = doodad(n('candleLargeRed-off'),
	candleLargeRedSpriteOff, candleLargeDX, candleLargeDY, 0,
	candleLargeCollider);
export const candleLargeBlackOff = doodad(n('candleLargeBlack-off'),
	candleLargeBlackSpriteOff, candleLargeDX, candleLargeDY, 0,
	candleLargeCollider);

export const candleLargeWhiteOn = registerMix(n('candleLargeWhite-on'),
	mixAnimation(candleLargeWhiteSpriteOn, 8, candleLargeDX, candleLargeDY,
		{ lightSprite: candleLargeLightSpriteOn }),
	candleLargeCollider,
	mixLight(0x926923ff, 0, 10, 200, 200));
export const candleLargeRedOn = registerMix(n('candleLargeRed-on'),
	mixAnimation(candleLargeRedSpriteOn, 8, candleLargeDX, candleLargeDY,
		{ lightSprite: candleLargeLightSpriteOn }),
	candleLargeCollider,
	mixLight(0x926923ff, 0, 10, 200, 200));
export const candleLargeBlackOn = registerMix(n('candleLargeBlack-on'),
	mixAnimation(candleLargeBlackSpriteOn, 8, candleLargeDX, candleLargeDY,
		{ lightSprite: candleLargeLightSpriteOn }),
	candleLargeCollider,
	mixLight(0x926923ff, 0, 10, 200, 200));

export const candleLargeWhite = registerMix(n('candleLargeWhite'),
	mixAnimation(candleLargeWhiteSprites, 8, candleLargeDX, candleLargeDY, {
		lightSprite: candleLargeLightSpriteOn,
		animations: [candleLargeAnimOff, candleLargeWhiteAnimOn],
	}),
	candleLargeCollider,
	mixLight(0x926923ff, 0, 10, 200, 200),
	mixInteract(-9, -18, 17, 19, 2),
	mixFlags(EntityFlags.OnOff));
export const candleLargeRed = registerMix(n('candleLargeRed'),
	mixAnimation(candleLargeRedSprites, 8, candleLargeDX, candleLargeDY, {
		lightSprite: candleLargeLightSpriteOn,
		animations: [candleLargeAnimOff, candleLargeRedAnimOn],
	}),
	candleLargeCollider,
	mixLight(0x926923ff, 0, 10, 200, 200),
	mixInteract(-9, -18, 17, 19, 2),
	mixFlags(EntityFlags.OnOff));
export const candleLargeBlack = registerMix(n('candleLargeBlack'),
	mixAnimation(candleLargeBlackSprites, 8, candleLargeDX, candleLargeDY, {
		lightSprite: candleLargeLightSpriteOn,
		animations: [candleLargeAnimOff, candleLargeBlackAnimOn],
	}),
	candleLargeCollider,
	mixLight(0x926923ff, 0, 10, 200, 200),
	mixInteract(-9, -18, 17, 19, 2),
	mixFlags(EntityFlags.OnOff));

//medium
const candleMediumCollider = mixColliderRounded(-3, 2, 7, 3, 1, false);
const candleMediumDX = 7;
const candleMediumDY = 18;
const candleMediumAnimOff = [0];

const candleMediumWhiteSprites = sprites.candle_mediumWhite;
const candleMediumWhiteAnimOn = candleMediumWhiteSprites.frames.map((_, i) => i).slice(1);
const candleMediumRedSprites = sprites.candle_mediumRed;
const candleMediumRedAnimOn = candleMediumRedSprites.frames.map((_, i) => i).slice(1);
const candleMediumBlackSprites = sprites.candle_mediumBlack;
const candleMediumBlackAnimOn = candleMediumBlackSprites.frames.map((_, i) => i).slice(1);

const candleMediumLightSpriteOn: AnimatedRenderable1 = {
	frames: sprites.candle_medium_light.frames,
};

const candleMediumWhiteSpriteOff: PaletteRenderable = {
	color: candleMediumWhiteSprites.frames[0],
	shadow: candleMediumWhiteSprites.shadow,
	palettes: [candleMediumWhiteSprites.palette],
};
const candleMediumRedSpriteOff: PaletteRenderable = {
	color: candleMediumRedSprites.frames[0],
	shadow: candleMediumRedSprites.shadow,
	palettes: [candleMediumRedSprites.palette],
};
const candleMediumBlackSpriteOff: PaletteRenderable = {
	color: candleMediumBlackSprites.frames[0],
	shadow: candleMediumBlackSprites.shadow,
	palettes: [candleMediumBlackSprites.palette],
};

const candleMediumWhiteSpriteOn: AnimatedRenderable = {
	frames: candleMediumWhiteSprites.frames.slice(1),
	shadow: candleMediumWhiteSprites.shadow,
	palette: candleMediumWhiteSprites.palette,
};
const candleMediumRedSpriteOn: AnimatedRenderable = {
	frames: candleMediumRedSprites.frames.slice(1),
	shadow: candleMediumRedSprites.shadow,
	palette: candleMediumRedSprites.palette,
};
const candleMediumBlackSpriteOn: AnimatedRenderable = {
	frames: candleMediumBlackSprites.frames.slice(1),
	shadow: candleMediumBlackSprites.shadow,
	palette: candleMediumBlackSprites.palette,
};

export const candleMediumWhiteOff = doodad(n('candleMediumWhite-off'),
	candleMediumWhiteSpriteOff, candleMediumDX, candleMediumDY, 0,
	candleMediumCollider);
export const candleMediumRedOff = doodad(n('candleMediumRed-off'),
	candleMediumRedSpriteOff, candleMediumDX, candleMediumDY, 0,
	candleMediumCollider);
export const candleMediumBlackOff = doodad(n('candleMediumBlack-off'),
	candleMediumBlackSpriteOff, candleMediumDX, candleMediumDY, 0,
	candleMediumCollider);

export const candleMediumWhiteOn = registerMix(n('candleMediumWhite-on'),
	mixAnimation(candleMediumWhiteSpriteOn, 8, candleMediumDX, candleMediumDY,
		{ lightSprite: candleMediumLightSpriteOn }),
	candleMediumCollider,
	mixLight(0x926923ff, 0, 10, 150, 150));
export const candleMediumRedOn = registerMix(n('candleMediumRed-on'),
	mixAnimation(candleMediumRedSpriteOn, 8, candleMediumDX, candleMediumDY,
		{ lightSprite: candleMediumLightSpriteOn }),
	candleMediumCollider,
	mixLight(0x926923ff, 0, 10, 150, 150));
export const candleMediumBlackOn = registerMix(n('candleMediumBlack-on'),
	mixAnimation(candleMediumBlackSpriteOn, 8, candleMediumDX, candleMediumDY,
		{ lightSprite: candleMediumLightSpriteOn }),
	candleMediumCollider,
	mixLight(0x926923ff, 0, 10, 150, 150));

export const candleMediumWhite = registerMix(n('candleMediumWhite'),
	mixAnimation(candleMediumWhiteSprites, 8, candleMediumDX, candleMediumDY, {
		lightSprite: candleMediumLightSpriteOn,
		animations: [candleMediumAnimOff, candleMediumWhiteAnimOn],
	}),
	candleMediumCollider,
	mixLight(0x926923ff, 0, 10, 150, 150),
	mixInteract(-9, -18, 17, 19, 2),
	mixFlags(EntityFlags.OnOff));
export const candleMediumRed = registerMix(n('candleMediumRed'),
	mixAnimation(candleMediumRedSprites, 8, candleMediumDX, candleMediumDY, {
		lightSprite: candleMediumLightSpriteOn,
		animations: [candleMediumAnimOff, candleMediumRedAnimOn],
	}),
	candleMediumCollider,
	mixLight(0x926923ff, 0, 10, 150, 150),
	mixInteract(-9, -18, 17, 19, 2),
	mixFlags(EntityFlags.OnOff));
export const candleMediumBlack = registerMix(n('candleMediumBlack'),
	mixAnimation(candleMediumBlackSprites, 8, candleMediumDX, candleMediumDY, {
		lightSprite: candleMediumLightSpriteOn,
		animations: [candleMediumAnimOff, candleMediumBlackAnimOn],
	}),
	candleMediumCollider,
	mixLight(0x926923ff, 0, 10, 150, 150),
	mixInteract(-9, -18, 17, 19, 2),
	mixFlags(EntityFlags.OnOff));

//small
const candleSmallDX = 5;
const candleSmallDY = 20;
const candleSmallAnimOff = [0];

const candleSmallWhiteSprites = sprites.candle_smallWhite;
const candleSmallWhiteAnimOn = candleSmallWhiteSprites.frames.map((_, i) => i).slice(1);
const candleSmallRedSprites = sprites.candle_smallRed;
const candleSmallRedAnimOn = candleSmallRedSprites.frames.map((_, i) => i).slice(1);
const candleSmallBlackSprites = sprites.candle_smallBlack;
const candleSmallBlackAnimOn = candleSmallBlackSprites.frames.map((_, i) => i).slice(1);

const candleSmallLightSpriteOn: AnimatedRenderable1 = {
	frames: sprites.candle_small_light.frames,
};

const candleSmallWhiteSpriteOff: PaletteRenderable = {
	color: candleSmallWhiteSprites.frames[0],
	shadow: candleSmallWhiteSprites.shadow,
	palettes: [candleSmallWhiteSprites.palette],
};
const candleSmallRedSpriteOff: PaletteRenderable = {
	color: candleSmallRedSprites.frames[0],
	shadow: candleSmallRedSprites.shadow,
	palettes: [candleSmallRedSprites.palette],
};
const candleSmallBlackSpriteOff: PaletteRenderable = {
	color: candleSmallBlackSprites.frames[0],
	shadow: candleSmallBlackSprites.shadow,
	palettes: [candleSmallBlackSprites.palette],
};

const candleSmallWhiteSpriteOn: AnimatedRenderable = {
	frames: candleSmallWhiteSprites.frames.slice(1),
	shadow: candleSmallWhiteSprites.shadow,
	palette: candleSmallWhiteSprites.palette,
};
const candleSmallRedSpriteOn: AnimatedRenderable = {
	frames: candleSmallRedSprites.frames.slice(1),
	shadow: candleSmallRedSprites.shadow,
	palette: candleSmallRedSprites.palette,
};
const candleSmallBlackSpriteOn: AnimatedRenderable = {
	frames: candleSmallBlackSprites.frames.slice(1),
	shadow: candleSmallBlackSprites.shadow,
	palette: candleSmallBlackSprites.palette,
};

export const candleSmallWhiteOff = doodad(n('candleSmallWhite-off'),
	candleSmallWhiteSpriteOff, candleSmallDX, candleSmallDY, 0,);
export const candleSmallRedOff = doodad(n('candleSmallRed-off'),
	candleSmallRedSpriteOff, candleSmallDX, candleSmallDY, 0,
	mixInteract(-9, -18, 17, 19, 2));
export const candleSmallBlackOff = doodad(n('candleSmallBlack-off'),
	candleSmallBlackSpriteOff, candleSmallDX, candleSmallDY, 0,);

export const candleSmallWhiteOn = registerMix(n('candleSmallWhite-on'),
	mixAnimation(candleSmallWhiteSpriteOn, 8, candleSmallDX, candleSmallDY,
		{ lightSprite: candleSmallLightSpriteOn }),
	mixLight(0x926923ff, 0, 10, 100, 100));
export const candleSmallRedOn = registerMix(n('candleSmallRed-on'),
	mixAnimation(candleSmallRedSpriteOn, 8, candleSmallDX, candleSmallDY,
		{ lightSprite: candleSmallLightSpriteOn }),
	mixLight(0x926923ff, 0, 10, 100, 100));
export const candleSmallBlackOn = registerMix(n('candleSmallBlack-on'),
	mixAnimation(candleSmallBlackSpriteOn, 8, candleSmallDX, candleSmallDY,
		{ lightSprite: candleSmallLightSpriteOn }),
	mixLight(0x926923ff, 0, 10, 100, 100));

export const candleSmallWhite = registerMix(n('candleSmallWhite'),
	mixAnimation(candleSmallWhiteSprites, 8, candleSmallDX, candleSmallDY, {
		lightSprite: candleSmallLightSpriteOn,
		animations: [candleSmallAnimOff, candleSmallWhiteAnimOn],
	}),
	mixLight(0x926923ff, 0, 11, 100, 100),
	mixInteract(-9, -18, 17, 19, 2),
	mixFlags(EntityFlags.OnOff));
export const candleSmallRed = registerMix(n('candleSmallRed'),
	mixAnimation(candleSmallRedSprites, 8, candleSmallDX, candleSmallDY, {
		lightSprite: candleSmallLightSpriteOn,
		animations: [candleSmallAnimOff, candleSmallRedAnimOn],
	}),
	mixLight(0x926923ff, 0, 11, 100, 100),
	mixInteract(-9, -18, 17, 19, 2),
	mixFlags(EntityFlags.OnOff));
export const candleSmallBlack = registerMix(n('candleSmallBlack'),
	mixAnimation(candleSmallBlackSprites, 8, candleSmallDX, candleSmallDY, {
		lightSprite: candleSmallLightSpriteOn,
		animations: [candleSmallAnimOff, candleSmallBlackAnimOn],
	}),
	mixLight(0x926923ff, 0, 11, 100, 100),
	mixInteract(-9, -18, 17, 19, 2),
	mixFlags(EntityFlags.OnOff));
