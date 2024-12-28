import * as sprites from '../../../generated/sprites';
import { WHITE } from '../../colors';
import { AnimatedRenderable, EntityFlags, PaletteRenderable } from '../../interfaces/interfaces';
import { mixLight, mixDraw, mixLightSprite, mixOrder, AnimatedRenderable1,
	mixAnimation, mixColliderRounded, mixPickable, mixFlags,
	mixInteract} from '../mixins';
import { mixNeonLight } from '../quickMix';
import { registerMix, n, doodad, collectable } from '../register';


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
	mixLight(0x916a32ff, 0, -25, 384, 288));

export const lanternTrader = registerMix(n('lantern-trader'),
	mixAnimation(sprites.lantern, 12, 4, 32, { lightSprite: lanternLightSprite }),
	mixLight(0x916a32ff, 0, -19, 384, 288), mixOrder(1));

export const lanternOnTable = registerMix(n('lantern-on-table'),
	mixAnimation(sprites.lantern, 12, 4, 27, { lightSprite: lanternLightSprite }),
	mixLight(0x916a32ff, 0, -14, 384, 288));

export const lanternOnStatue = registerMix(n('lantern-on-statue'),
	mixAnimation(sprites.lantern, 12, 4, 35, { lightSprite: lanternLightSprite }),
	mixLight(0x916a32ff, 0, -22, 384, 288), mixOrder(2));

export const lanternOnTall = registerMix(n('lanternOnTall'),
	mixAnimation(sprites.lantern, 12, 4, 45, { lightSprite: lanternLightSprite }),
	mixLight(0x916a32ff, 0, -32, 384, 288), mixOrder(2));


//neons
//TODO - check lightsprites
//TODO - compare map tests
export const neonStableH = registerMix(n('neonStableH'),
	mixDraw(sprites.neon_stableH, -2, 68),
	mixLightSprite(sprites.light_stableH, WHITE, -2, 68),
	mixLight(WHITE, -16, -25, 500, 500), mixOrder(2));
export const neonStableHTall = registerMix(n('neonStableHTall'),
	mixDraw(sprites.neon_stableH, -2,  68+31),
	mixLightSprite(sprites.light_stableH, WHITE, -2, 68+31),
	mixLight(WHITE, -16, -25, 500, 500), mixOrder(2));
export const neonStableHOff = registerMix(n('neonStableHOff'),
	mixDraw(sprites.neon_stableH, -2, 68),
	mixLightSprite(sprites.light_stableH, WHITE, -2, 68),
	mixLight(WHITE, -16, -25, 500, 500), mixOrder(2));
export const neonStableV = registerMix(n('neonStableV'),
	mixDraw(sprites.neon_stableV, 0, 81),
	mixLightSprite(sprites.light_stableV, WHITE, 0, 81),
	mixLight(WHITE, -16, -25, 500, 500), mixOrder(2));
export const neonStableVOff = registerMix(n('neonStableVOff'),
	mixDraw(sprites.neon_stableV, 0, 81), mixOrder(1));


export const neonRustyH = registerMix(n('neonRustyH'),
	mixDraw(sprites.neon_rustyH, 0, 63),
	mixLightSprite(sprites.light_rustyH, 0xc3a85aff, 0, 63),
	mixLight(0xc3a85aff, 0, -25, 500, 500), mixOrder(2));
export const neonRustyHOff = registerMix(n('neonRustyHOff'),
	mixDraw(sprites.neon_rustyHOff, 0, 63), mixOrder(2));
export const neonRustyV = registerMix(n('neonRustyV'),
	mixDraw(sprites.neon_rustyV, 0, 81),
	mixLightSprite(sprites.light_rustyV, 0xc3a85aff, 0, 81),
	mixLight(0xc3a85aff, -42, 0, 300, 500), mixOrder(2));
export const neonRustyVOff = registerMix(n('neonRustyVOff'),
	mixDraw(sprites.neon_rustyVOff, 0, 81), mixOrder(2));


export const neonH = registerMix(n('neonH'),
	mixDraw(sprites.neon_neonH, 14, 72),
	mixNeonLight, mixOrder(1));
export const neonV = registerMix(n('neonV'),
	mixDraw(sprites.neon_neonV, -4, 108),
	mixNeonLight, mixOrder(1));

export const neonStableNone = registerMix(n('neonStableNone'),
	mixLight(WHITE, 0, -25, 500, 500));
export const neonStableNoneLibrary = registerMix(n('neonStableNoneLibrary'),
	mixLight(0xffffff80, 0, 0, 175, 175));

export const saloonLights = registerMix(n('saloonLights'), mixLight(0xdcba0080, 0, 0, 100, 200));
export const saloonLightsDoor = registerMix(n('saloonLightsDoor'),
	mixLight(0xd4cca3ff, 0, 0, 100, 150), mixFlags(EntityFlags.OnOff));

export const saloonLogoLightRed = registerMix(n('saloonLogoLightRed'), mixLight(0xc01c4320, 0, 0, 75, 75));
export const saloonLogoLightBlue = registerMix(n('saloonLogoLightBlue'), mixLight(0x4849b120, 0, 0, 75, 75));
export const saloonLogoLightGreen = registerMix(n('saloonLogoLightGreen'), mixLight(0x5cb14820, 0, 0, 75, 75));
export const saloonLogoLightYellow = registerMix(n('saloonLogoLightYellow'), mixLight(0xb1924820, 0, 0, 75, 75));

export const toysLightRed = registerMix(n('toysLightRed'), mixLight(0xc01c4320, 0, 0, 40, 40));
export const toysLightBlue = registerMix(n('toysLightBlue'), mixLight(0x4849b120, 0, 0, 40, 40));
export const toysLightGreen = registerMix(n('toysLightGreen'), mixLight(0x5cb14820, 0, 0, 40, 40));
export const toysLightYellow = registerMix(n('toysLightYellow'), mixLight(0xb1924820, 0, 0, 40, 40));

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

export const superlight = doodad(n('superlight'), sprites.dev_lamp, 4, 4, 0,
	mixLight(0xffffffff, 0, 0, 2222, 2222), mixPickable(26, 38));

export const saloonLightInsideBig = registerMix(n('saloonLightInsideBig'),
	mixLight(0x584326ff, 0, 0, 1000, 1000));
export const saloonLightInsideRound = registerMix(n('saloonLightInsideRound'),
	mixLight(0x614e23ff, -23, -16, 368, 264));
export const saloonLightInsideSquare = registerMix(n('saloonLightInsideSquare'),
	mixLight(0x614e23ff, -29, -31, 464, 496));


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
	torchCollider, mixInteract(-9, -15, 18, 16, 3));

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

const coppercapsTreeFrames = [
	0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0, 0];

const lightXmasCoppercapsTree: AnimatedRenderable1 = {
	frames: sprites.light_xmas_coppercapsTree.frames
};
export const lightsourceCopperCapsTree = registerMix(n('lightsourceCopperCapsTree'),
	mixAnimation(sprites.lightsources_coppercapsTree, 6, 0, 54, {
		lightSprite: lightXmasCoppercapsTree, animations: [coppercapsTreeFrames] }),
	mixLight(0x0cff00ff, -10, 34, 60, 90), mixOrder(1));
export const lightsourceCopperCaps = registerMix(n('lightsourceCopperCaps'),
	mixDraw(sprites.lightsources_coppercaps, 0, 65),
	mixLightSprite(sprites.light_xmas_coppercaps, WHITE, 0, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const lightsourceNitro1 = registerMix(n('lightsourceNitro1'),
	mixDraw(sprites.lightsources_nitro1, 2, 65),
	mixLightSprite(sprites.light_xmas_nitro1, WHITE, 2, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(4));
export const lightsourceNitro2 = registerMix(n('lightsourceNitro2'),
	mixDraw(sprites.lightsources_nitro2, 0, 50),
	mixLightSprite(sprites.light_xmas_nitro2, WHITE, 0, 50),
	mixFlags(EntityFlags.StaticY), mixOrder(2));
export const lightsourceNitro3 = registerMix(n('lightsourceNitro3'),
	mixDraw(sprites.lightsources_nitro3, 0, -6),
	mixLightSprite(sprites.light_xmas_nitro3, WHITE, 0, -6),
	mixFlags(EntityFlags.StaticY));

export const torchHeldUnlit = collectable(n('torchHeldUnlit'),
	sprites.testing3_torchheld, 0, mixPickable(24, 43));
export const torchHeldLit = registerMix(n('torchHeldLit'),
	mixPickable(11, 27), mixAnimation(sprites.torchheldfire, 8, 0, 0,
		{ lightSprite: sprites.torchheld_light }), mixLight(0x916a32ff, 0, 10, 384, 288));
