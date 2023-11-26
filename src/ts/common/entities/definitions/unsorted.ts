import * as sprites from '../../../generated/sprites';
import { withAlphaFloat } from '../../color';
import { CLOUD_SHADOW_COLOR, WHITE } from '../../colors';
import { tileWidth, tileHeight, WATER_FPS, WATER_HEIGHT } from '../../constants';
import { Season } from '../../interfaces/commonInterfaces';
import { AnimatedRenderable, EntityFlags, InteractAction, PaletteRenderable } from '../../interfaces/interfaces';
import { rect } from '../../rect';
import { repeat } from '../../utils';
import { mixLight, mixLightSprite, mixFlags, mixOrder, mixColliders, collider, mixColliderRect, mixDraw, mixDrawShadow, mixInteract,
	mixColliderRounded, mixPickable, mixDrawSeasonal, modifyCollidersToNoneFlyable, mixDrawShadowless, mixCover, mixTrigger,
	mixAnimation, mixChildrenDraw, mixInteractAction, AnimatedRenderable1, taperColliderSE, taperColliderNW,
	mixBobbing, mixDrawWindow, mixMinimap, mixWalkableRounded } from '../mixins';
import { mixNeonLight, cabinetCollider, giveBook, waterRockFPS } from '../quickMix';
import { doodad, n, registerMix, collectable, decal, decalOffset } from '../register';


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
	mixFlags(EntityFlags.BobbingWater),
	mixFlags(EntityFlags.StaticY));

export const boatFrontBob = doodad(n('boat-front-bob'), sprites.boat_front, 71, 16, 0,
	boatMinimap,
	waterBobbing,
	mixFlags(EntityFlags.StaticY));

export const rope = doodad(n('rope'), sprites.boat_rope, 5, 19, 0,
	mixPickable(31, 58));

export const ropeRack = doodad(n('rope-rack'), sprites.rope_rack, 11, 34, 0,
	mixInteract(-11, -35, 25, 35, 5),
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


//flies

//export const flies1 = registerMix(n('flies1'),
//mixAnimation(sprites.flies1, 0, 10, 13));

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

export const basket = doodad(n('egg-basket-1'), sprites.egg_basket_1, 6, 13, 0, mixColliderRect(-5, -5, 11, 6));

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

export const boxXmasWeapons = doodad(n('box-xmasweapons'), sprites.gift$giftpile_2, 30, 27, 0, mixColliderRect(-28, -12, 57, 31));

//xmas
export const table1 = doodad(n('table-1'), sprites.table_1, 14, 9, 0, mixColliderRect(-18, 4, 37, 24));
export const table2 = doodad(n('table-2'), sprites.table_2, 24, 9, 0, mixColliderRect(-28, 4, 58, 48));
export const table3 = doodad(n('table-3'), sprites.table_3, 24, 21, 0, mixColliderRect(-23, -14, 45, 14));

export const table1wide = doodad(n('table1wide'), sprites.table_1wide, 24, 9, 0, mixColliderRect(-28, 4, 58, 24));
export const table2wide = doodad(n('table2wide'), sprites.table_2wide, 46, 9, 0, mixColliderRect(-50, 4, 100, 48));
export const table1long = doodad(n('table1long'), sprites.table_1long, 14, 9, 0, mixColliderRect(-18, 4, 37, 48));
export const table2long = doodad(n('table2long'), sprites.table_2long, 24, 9, 0, mixColliderRect(-28, 4, 58, 94));

export const bedroll = doodad(n('bedroll'), sprites.bedroll_1, 11, 21, 0, mixColliderRect(-11, -7, 23, 35));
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

export const cabinet1 = doodad(n('cabinet1'), sprites.cabinet_1, 26, 77, 0, cabinetCollider);
export const cabinet2 = doodad(n('cabinet2'), sprites.cabinet_2, 26, 77, 0, cabinetCollider);
export const cabinet3 = doodad(n('cabinet3'), sprites.cabinet_3, 26, 77, 0, cabinetCollider);


export const medicalCabinet = doodad(n('medical-cabinet'), sprites.cabinet_medical1, 26, 58, 0, mixColliderRect(-30, -8, 66, 13));

export const cabinetoffice1tall = doodad(n('cabinetoffice1tall'), sprites.locker_cabinet1, 10, 44, 0, mixColliderRect(-9, 2, 19, 10));

export const table1metal = doodad(n('table-1-metal'), sprites.table_1metal, 14, 9, 0, mixColliderRect(-18, 4, 37, 23));
export const table1metalDouble = doodad(n('table1metalDouble'), sprites.table_1metalDouble, 25, 9, 0, mixColliderRect(-29, 4, 58, 23));
export const table2metal = doodad(n('table-2-metal'), sprites.table_2metal, 24, 10, 0, mixColliderRect(-27, 0, 56, 49));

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
	{ mixins: [mixDraw(sprites.misc3_bath_side_behind, 14, 18)], offset: { y: -12 }},
]), bathColLayered);
export const bathRuinedSide = doodad(n('bathRuinedSide'), sprites.misc3_bath_side_ruined_front, 14, 30, 0, mixChildrenDraw([
	{ mixins: [mixDraw(sprites.misc3_bath_side_ruined_behind, 14, 18)], offset: { y : -12}},
]), bathColLayered);
export const bathOldSide = doodad(n('bathOldSide'), sprites.misc3_bath_side_old_front, 14, 30, 0, mixChildrenDraw([
	{ mixins: [mixDraw(sprites.misc3_bath_side_old_behind, 14, 18)], offset: { y: -12}},
]), bathColLayered);

const fridgeMediumCollider = mixColliderRect(-22, -12, 44, 16);
const fridgeHugeCollider = mixColliderRect(-25, -18, 50, 22);
export const fridgeMediumOldFront = doodad(n('fridgeMediumOldFront'), sprites.fridge_mediumOldFront, 15, 63, 0, fridgeMediumCollider);
export const fridgeMediumCleanFront = doodad(n('fridgeMediumCleanFront'), sprites.fridge_mediumCleanFront, 15, 63, 0, fridgeMediumCollider);
export const fridgeHugeOldFront = doodad(n('fridgeHugeOldFront'), sprites.fridge_hugeOldFront, 18, 72, 0, fridgeHugeCollider);
export const fridgeHugeCleanFront = doodad(n('fridgeHugeCleanFront'), sprites.fridge_hugeCleanFront, 18, 72, 0, fridgeHugeCollider);

export const fridgeMediumCleanBack = doodad(n('fridgeMediumCleanBack'), sprites.fridge_mediumCleanBack, 15, 63, 0, fridgeMediumCollider);
export const fridgeMediumOldBack = doodad(n('fridgeMediumOldBack'), sprites.fridge_mediumOldBack, 15, 63, 0, fridgeMediumCollider);
export const fridgeHugeCleanBack = doodad(n('fridgeHugeCleanBack'), sprites.fridge_hugeCleanBack, 18, 72, 0, fridgeHugeCollider);
export const fridgeHugeOldBack = doodad(n('fridgeHugeOldBack'), sprites.fridge_hugeOldBack, 18, 72, 0, fridgeHugeCollider);

export const fridgeMediumCleanSide = doodad(n('fridgeMediumCleanSide'), sprites.fridge_mediumCleanSide, 16, 65, 0, mixColliderRect(-22, -28, 42, 32));
export const fridgeMediumOldSide = doodad(n('fridgeMediumOldSide'), sprites.fridge_mediumOldSide, 16, 65, 0, mixColliderRect(-22, -28, 42, 32));
export const fridgeHugeCleanSide = doodad(n('fridgeHugeCleanSide'), sprites.fridge_hugeCleanSide, 18, 74, 0, mixColliderRect(-24, -30, 42, 34));
export const fridgeHugeOldSide = doodad(n('fridgeHugeOldSide'), sprites.fridge_hugeOldSide, 18, 74, 0, mixColliderRect(-24, -30, 42, 34));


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


// other

export const bomb1 = registerMix(n('bomb1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.misc2_bomb, dx: 29, dy: 76, palette: 0 },
		winter: { sprite: sprites.misc2_bomb, dx: 28, dy: 76, palette: 1 },
	}),
	mixColliderRounded(-30, -18, 60, 25, 2, true),
	mixFlags(EntityFlags.StaticY));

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
	mixColliderRounded(-10, -2, 22, 8, 5, false));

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


export const capDecoration = registerMix(n('capDecoration'),
	mixAnimation(sprites.cap_cap, 16, 4, 0, {
		repeat: false
	}));
export const capPurseDecoration = registerMix(n('capPurseDecoration'),
	mixAnimation(sprites.cap_purse, 16, 10, 0, {
		repeat: false
	}));
export const capMedkitDecoration = registerMix(n('capMedkitDecoration'),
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


export const plateBlue = doodad(n('plateBlue'), sprites.food_plateEmpty, 10, 0, 0);
export const plateGray = doodad(n('plateGray'), sprites.food_plateEmpty, 10, 0, 1);
export const plateBlueStack = doodad(n('plateBlueStack'), sprites.food_plateEmptyStack, 10, 11, 0, mixColliderRounded(-14, -4, 28, 18, 7, false), mixOrder(1));
export const plateGrayStack = doodad(n('plateGrayStack'), sprites.food_plateEmptyStack, 10, 11, 1, mixColliderRounded(-14, -4, 28, 18, 7, false), mixOrder(1));
export const plateBlueStackCropped = doodad(n('plateBlueStackCropped'), sprites.food_plateEmptyStackCropped, 0, 22, 0, mixOrder(1));
export const plateBlueStackCropped2 = doodad(n('plateBlueStackCropped2'), sprites.food_plateEmptyStackCropped, 0, 41, 0, mixOrder(1));
export const plateGrayTall = doodad(n('plateGrayTall'), sprites.food_plateEmpty, 0, 5, 1);
export const plateGrayTall1 = doodad(n('plateGrayTall1'), sprites.food_plateEmpty, 0, 32, 1, mixOrder(1));
export const plateGrayTall2 = doodad(n('plateGrayTall2'), sprites.food_plateEmpty, 0, 42, 1, mixOrder(1));
export const plateBlueTall = doodad(n('plateBlueTall'), sprites.food_plateEmpty, 0, 5, 0);
export const plateBlueTall1 = doodad(n('plateBlueTall1'), sprites.food_plateEmpty, 0, 32, 0, mixOrder(1));
export const plateBlueTall2 = doodad(n('plateBlueTall2'), sprites.food_plateEmpty, 0, 42, 0, mixOrder(1));

export const sandPileTinier = decal(n('sandpile-tinier'), sprites.snowpile_tinier, 1);
export const sandPileTiny = decal(n('sandpile-tiny'), sprites.snowpile_tiny, 1);
export const sandPileSmall = doodad(n('sandpile-small'), sprites.snowpile_small, 22, 15, 1,
	mixColliderRounded(-15, -4, 31, 7, 2, false));
export const sandPileMedium = doodad(n('sandpile-medium'), sprites.snowpile_medium, 33, 20, 1,
	mixColliderRounded(-23, -4, 46, 12, 4, false));
export const sandPileBig = doodad(n('sandpile-big'), sprites.snowpile_big, 43, 28, 1,
	mixColliderRounded(-39, -2, 78, 16, 6, false));

// tombstones

export const tombstone1 = doodad(n('tombstone-1'), sprites.tombstone_1, 14, 18, 0,
	mixColliderRect(-14, -4, 29, 9));

export const tombstone2 = doodad(n('tombstone-2'), sprites.tombstone_2, 11, 27, 0,
	mixColliderRect(-12, -3, 26, 6));


export const overmareWorkplaceStatuette = registerMix(n('overmareWorkplaceStatuette'), mixInteract(-5, 0, 10, 15, 2));

export const dogHouse = doodad(n('dogHouse'), sprites.wood_doghouse, 4, 62, 0,
	mixColliderRect(-11, -41, 63, 42));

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


//pipe
export const pipe = doodad(n('pipe'), sprites.pipe, 7, 65, 0,
	mixColliderRounded(-5, 4, 10, 5, 4),
	mixFlags(EntityFlags.StaticY), mixOrder(4));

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

export const radiosetFullTall1 = registerMix(n('radiosetFullTall1'), mixColliderRect(-15, -2, 29, 8),
	mixAnimation(sprites.radioset_radiosetFull, 4, 14, 36, {
		animations: [radioFrames],
		lightSprite: sprites.radiosetFull_light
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

export const floorlampOn = registerMix(n('floorlampOn'),
	mixDraw(sprites.misc1_lamp, 10, 54, 0),
	mixColliderRounded(-11, -3, 24, 14, 5),
	mixLightSprite(sprites.light_floorlamp, 0xffffd2ff, 10, 54),
	mixLight(0xafb148ff, 0, -5, 197, 195));

export const floorhanger = doodad(n('floorhanger'), sprites.misc2_floorhanger, 10, 55, 0, mixColliderRounded(-10, -8, 22, 9, 4));
export const teapot1 = doodad(n('teapot1'), sprites.food_teapot1, 6, 10, 0, mixInteract(-6, -10, 13, 15, 2));
export const teapot1tall = doodad(n('teapot1tall'), sprites.food_teapot1, 6, 25, 0, mixInteract(-6, -25, 13, 15, 2), mixOrder(1));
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

export const mmTruba = doodad(n('mmTruba'), sprites.mainmapHouses_truba, 0, 141, 0, mixOrder(1));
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

export const mmInbox1 = doodad(n('mmInbox1'), sprites.mainmapHouses_inbox1, 9, 32, 0, mixColliderRounded(-4, 0, 12, 6, 2, true));
export const mmInbox2 = doodad(n('mmInbox2'), sprites.mainmapHouses_inbox2, 6, 37, 0, mixColliderRounded(-5, -2	, 14, 9, 2, true));

const mmPillarCollider = mixColliderRect(-10, 0, 21, 7);

export const mmPillar1 = doodad(n('mmPillar1'), sprites.mainmapHouses_pillar1, 4, 52, 0, mmPillarCollider);
export const mmPillar2 = doodad(n('mmPillar2'), sprites.mainmapHouses_pillar2, 4, 52, 0, mmPillarCollider);
export const mmPillar3 = doodad(n('mmPillar3'), sprites.mainmapHouses_pillar3, 4, 52, 0, mmPillarCollider);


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
	{ mixins: [mixDraw(sprites.bed_doubleUpOverlay, 30, 15)], offset: {y: 54 }},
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

export const ivstand1 = doodad(n('ivstand1'), sprites.misc1_ivstand1, 8, 56, 0, mixColliderRounded(-5, 0, 11, 5, 3, false));
export const ivstand2 = doodad(n('ivstand2'), sprites.misc1_ivstand2, 8, 56, 0, mixColliderRounded(-5, 0, 11, 5, 3, false));

export const wallsweapons1 = doodad(n('wallweapons1'), sprites.wallweapons_weapons1, 33, 60, 0, mixFlags(EntityFlags.StaticY), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const wallsweapons2 = doodad(n('wallweapons2'), sprites.wallweapons_weapons2, 33, 60, 0, mixFlags(EntityFlags.StaticY && EntityFlags.Interactive && EntityFlags.SeeThrough), mixInteract(-32, -59, 65, 47, 1), mixOrder(1));

export const workbench = doodad(n('workbench'), sprites.workbench_workbench, 29, 66, 0, mixColliderRect(-37, -30, 75, 30));
export const workbenchStable = doodad(n('workbenchStable'), sprites.workbench_workbench, 29, 66, 1, mixColliderRect(-37, -30, 75, 30));

export const waterLight = registerMix(n('water-light'), mixLight(0x00ee00ff, 0, 0, 200, 200));
export const waterLightSmall = registerMix(n('water-light-small'), mixLight(0x00ee00ff, 0, 0, 50, 50));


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
export const guardpost2 = doodad(n('guardpost2'), sprites.guardpost_guardpost2, 29, 66, 0, mixFlags(EntityFlags.SeeThrough));
export const guardpost3 = doodad(n('guardpost3'), sprites.guardpost_guardpost3, 26, 57, 0);
export const guardpostBlockFront = doodad(n('guardpostBlockFront'), sprites.guardpost_guardpostblockFront, 8, 36, 0, mixColliderRect(-12, -5, 140, 9, true, true));
export const guardpostBlockBack = doodad(n('guardpostBlockBack'), sprites.guardpost_guardpostblockBack, 8, 36, 0, mixColliderRect(-19, -5, 140, 9, true, true));
export const guardpostWall1 = doodad(n('guardpostWall1'), sprites.guardpost_wall1, 34, 114, 0);
export const guardpostWall2 = doodad(n('guardpostWall2'), sprites.guardpost_wall2, -34, 114, 0);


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

export const lamppostPole = doodad(n('lamppostPole'), sprites.lamppost_post, 9, 124, 0,
	mixColliderRounded(-17, -1, 34, 14, 4));

export const lamppostLamp = doodad(n('lamppostLamp'), sprites.lamppost_lamp, 17, 111, 0);
export const lamppostShadow = registerMix(n('lamppostShadow'), mixDrawShadow(sprites.lamppost_shadow, 0, -4));


//boats rental
export const buildingDock = doodad(n('buildingDock'), sprites.building_dock_dock, 73, 64, 0, mixColliderRect(-85, -69, 188, 74));
export const buildingDockPlank1 = doodad(n('buildingDockPlank1'), sprites.building_dock_plank1, 0, 130, 0);
export const buildingDockPlank2 = doodad(n('buildingDockPlank2'), sprites.building_dock_plank2, 0, 130, 0);
export const buildingDockPlank3 = doodad(n('buildingDockPlank3'), sprites.building_dock_plank3, 0, 130, 0);
export const buildingDockPlank4 = doodad(n('buildingDockPlank4'), sprites.building_dock_plank4, 0, 130, 0);
export const buildingDockNaves = doodad(n('buildingDockNaves'), sprites.building_dock_naves, -8, 69, 0, mixOrder(1),
	mixColliderRect(2, -28, 70, 26), modifyCollidersToNoneFlyable());
export const buildingDockSign = doodad(n('buildingDockSign'), sprites.building_dock_sign, 18, 55, 0, mixOrder(1));


const mreboxCollider = mixColliderRect(-18, -18, 43, 18);
export const mrebox = doodad(n('mrebox'), sprites.misc1_mrebox, 12, 36, 0, mixFlags(EntityFlags.StaticY), mreboxCollider);
export const mreboxTall = registerMix(n('mreboxTall'), mixDrawShadowless(sprites.misc1_mrebox, 12, 53, 0), mixFlags(EntityFlags.StaticY), mreboxCollider, mixOrder(1));
export const mreboxTall2 = registerMix(n('mreboxTall2'), mixDrawShadowless(sprites.misc1_mrebox, 12, 70, 0), mixFlags(EntityFlags.StaticY), mreboxCollider);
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

export const roadblock1 = doodad(n('roadblock1'), sprites.misc2_roadblockH, 24, 18, 0,
	mixColliderRect(-29, -8, 60, 16));
export const roadblockV = doodad(n('roadblockV'), sprites.misc2_roadblockV, 10, 16, 0,
	mixColliderRect(-15, -4, 31, 32));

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
export const woodenladderCliff = doodad(n('woodenladderCliff'), sprites.watchtower_ladderShort, 0, 4, 0, mixOrder(3));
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

export const woodenpallet1 = doodad(n('woodenpallet1'), sprites.wood_pallet1, 0, 37, 0,
	mixColliderRect(-5, -7, 50, 9));

export const woodenpallet2 = doodad(n('woodenpallet2'), sprites.wood_pallet2, 0, 3, 0,
	mixColliderRect(-5, 2, 50, 34, false));

export const woodenpallet3 = doodad(n('woodenpallet3'), sprites.wood_pallet3, 0, 3, 0,
	mixColliderRect(-5, 2, 53, 35, false));


export const bridgeperila = doodad(n('bridgeperila'), sprites.wood_bridgeperila, 0, 25, 0, mixFlags(EntityFlags.StaticY));
export const bridgebottom = doodad(n('bridgebottom'), sprites.wood_bridgebottom, 0, -1, 0, mixFlags(EntityFlags.StaticY), mixFlags(EntityFlags.WalkableWater));
export const bridgebottomleft = doodad(n('bridgebottomleft'), sprites.wood_bridgebottomleft, 0, 2, 0, mixFlags(EntityFlags.StaticY), mixFlags(EntityFlags.WalkableWater));
export const bridgebottomright = doodad(n('bridgebottomright'), sprites.wood_bridgebottomright, 0, 2, 0, mixFlags(EntityFlags.StaticY), mixFlags(EntityFlags.WalkableWater));
export const bridgeplanks = doodad(n('bridgeplanks'), sprites.wood_bridgeplanks, 0, -4, 0, mixFlags(EntityFlags.StaticY), mixFlags(EntityFlags.WalkableWater));
export const bridgeplanksbottom = doodad(n('bridgeplanksbottom'), sprites.wood_bridgeplanksbottom, 0, -4, 0, mixFlags(EntityFlags.StaticY), mixFlags(EntityFlags.WalkableWater));

export const bridge1hole1 = doodad(n('bridge1hole1'), sprites.wood_bridgeplankhole1, 0, -4, 0, mixFlags(EntityFlags.StaticY));
export const bridge1hole2 = doodad(n('bridge1hole2'), sprites.wood_bridgeplankhole2, 0, -4, 0, mixFlags(EntityFlags.StaticY));
export const bridge1hole3 = doodad(n('bridge1hole3'), sprites.wood_bridgeplankhole3, 0, -4, 0, mixFlags(EntityFlags.StaticY));
export const bridge1hole4 = doodad(n('bridge1hole4'), sprites.wood_bridgeplankhole4, 0, -4, 0, mixFlags(EntityFlags.StaticY));


export const ducttape = collectable(n('ducttape'), sprites.mischeld1_ducttape, 0, mixPickable(30, 48));
export const ducttapeTall1 = doodad(n('ducttapeTall1'), sprites.mischeld1_ducttape, 0, 34, 0, mixInteract(-1, -35, 11, 11, 2), mixOrder(1));

export const knifeTall = doodad(n('knifeTall'), sprites.wepmel$sharp_knife, 6, 34, 0,
	mixFlags(EntityFlags.Interactive),
	mixInteract(-7, -35, 22, 8, 2));

export const trashbin2a = doodad(n('trashbin2a'), sprites.misc1_trashbin2, 9, 38, 0,
	mixColliderRounded(-16, -12, 31, 15, 4), mixInteract(-9, -30, 17, 20, 1));

export const trashbin2b = doodad(n('trashsbin2b'), sprites.misc1_trashbin2, 9, 38, 1,
	mixColliderRounded(-16, -12, 31, 15, 4), mixInteract(-9, -30, 17, 20, 1));

export const ammobox2 = doodad(n('ammobox2'), sprites.misc2_ammobox1, 7, 16, 0,
	mixColliderRect(-13, -6, 27, 7, true));

export const ammobox3 = doodad(n('ammobox3'), sprites.misc2_ammobox2, 10, 20, 0,
	mixColliderRect(-15, -7, 31, 9, true));

export const ammobox2Tall1 = doodad(n('ammobox2Tall1'), sprites.misc2_ammobox1, 7, 25, 0,
	mixColliderRect(-13, -6, 27, 7, true));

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
export const bucket = doodad(n('bucket'), sprites.misc3_bucket, 6, 19, 0, mixColliderRounded(-10, -9, 25, 12, 4));
export const bucketwater = doodad(n('bucketwater'), sprites.misc3_bucketwater, 6, 19, 0, mixColliderRounded(-10, -9, 25, 12, 4));

export const target1 = doodad(n('target1'), sprites.misc4_target1, 9, 47, 0, mixColliderRect(-19, -7, 40, 10));
export const target2 = doodad(n('target2'), sprites.misc4_target2, 9, 47, 0, mixColliderRect(-19, -7, 40, 10));
export const target3 = doodad(n('target3'), sprites.misc4_target3, 9, 47, 0, mixColliderRect(-19, -7, 40, 10));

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

export const beermug1TallBarrel1 = doodad(n('beermug1TallBarrel1'), sprites.drinks2_beermugEmpty, -11, 65, 0, mixOrder(1));
export const beermug1TallBarrel2 = doodad(n('beermug1TallBarrel2'), sprites.drinks2_beermugEmpty, 0, 59, 0, mixOrder(2));
export const beermug1BarrelInteractible = registerMix(n('beermug1BarrelInteractible'), mixInteract(-15, -13, 30, 24, 2));
export const beermug1 = collectable(n('beermug1'), sprites.drinks2_beermugEmpty, 0, mixPickable(27, 49));
export const beermug2 = collectable(n('beermug2'), sprites.drinks2_beermugHalf, 0, mixPickable(27, 49), mixFlags(EntityFlags.Usable));
export const beermug3 = collectable(n('beermug3'), sprites.drinks2_beermugFull, 0, mixPickable(27, 49), mixFlags(EntityFlags.Usable));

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
export const pierPlanks1 = doodad(n('pierPlanks1'), sprites.pier_plank1, 0, -17, 0, mixFlags(EntityFlags.StaticY), mixFlags(EntityFlags.WalkableWater));
export const pierPlanks2 = doodad(n('pierPlanks2'), sprites.pier_plank2, 0, -17, 0, mixFlags(EntityFlags.StaticY), mixFlags(EntityFlags.WalkableWater));
export const pierPlanks3 = doodad(n('pierPlanks3'), sprites.pier_plank3, 0, -17, 0, mixFlags(EntityFlags.StaticY), mixFlags(EntityFlags.WalkableWater));
export const pierPlanks4 = doodad(n('pierPlanks4'), sprites.pier_plank4, 0, -17, 0, mixFlags(EntityFlags.StaticY), mixFlags(EntityFlags.WalkableWater));
export const pierLeft = doodad(n('pierLeft'), sprites.pier_pierleft, 0, -17, 0, mixFlags(EntityFlags.StaticY));
export const pierRight = doodad(n('pierRight'), sprites.pier_pierright, 0, -17, 0, mixFlags(EntityFlags.StaticY));

export const wallhole1 = doodad(n('wallhole1'), sprites.mainmapHouses3_wallhole1, 0, 31, 0, mixOrder(1));
export const wallhole2 = doodad(n('wallhole2'), sprites.mainmapHouses3_wallhole2, 0, 33, 0, mixOrder(1));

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

export const brick = doodad(n('brick'), sprites.brick, 8, 11, 0,
	mixColliderRect(-11, -3, 21, 6, false));

export const painting2 = doodad(n('painting2'), sprites.painting_fence, 0, 61, 0, mixOrder(1));

export const enum SewerBubbleAnim {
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

export const tombstone3 = doodad(n('tombstone3'), sprites.tombstone_3, 10, 26, 0,
	mixColliderRect(-17, -5, 36, 10));
export const tombstone4 = doodad(n('tombstone4'), sprites.tombstone_4, 6, 36, 0,
	mixColliderRect(-11, -10, 24, 18));
export const tombstone5 = doodad(n('tombstone5'), sprites.tombstone_5, 17, 38, 0,
	mixColliderRect(-24, -5, 50, 10));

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

export const deadHanged2 = doodad(n('deadHanged2'), sprites.deadChar_hanged, -2, 190, 1, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const deadHangedBlood = doodad(n('deadHangedBlood'), sprites.deadChar_hangedblood, -10, 131, 0, mixOrder(2), mixFlags(EntityFlags.StaticY));
export const deadHangedShadow = doodad(n('deadHangedShadow'), sprites.deadChar_hangedshadow, -3, -8, 0, mixFlags(EntityFlags.StaticY));
export const deadHangedInteract = registerMix(n('deadHangedInteract'), mixInteract(-14, 0, 28, 64, 4));

export const deadChar1 = doodad(n('deadChar1'), sprites.dead_1, 27, 25, 0, mixColliderRounded(-29, -5, 62, 14, 5));
export const deadChar2 = doodad(n('deadChar2'), sprites.dead_2, 26, 23, 0, mixColliderRounded(-16, -11, 42, 14, 5));
export const deadChar3 = doodad(n('deadChar3'), sprites.dead_3, 12, 13, 0, mixColliderRounded(-18, -5, 42, 14, 5));
export const deadChar4 = doodad(n('deadChar4'), sprites.dead_4, 27, 21, 0, mixColliderRounded(-16, -7, 42, 14, 5));
export const deadChar5 = doodad(n('deadChar5'), sprites.dead_5, 30, 22, 0, mixColliderRounded(-16, -5, 42, 14, 5));
export const deadChar6 = doodad(n('deadChar6'), sprites.dead_6, 23, 24, 0, mixColliderRounded(-16, -7, 42, 14, 5));
export const deadChar7a = doodad(n('deadChar7a'), sprites.dead_7a, 18, 7, 0, mixColliderRounded(-16, -2, 42, 6, 5));
export const deadChar7b = doodad(n('deadChar7b'), sprites.dead_7b, 12, 3, 0);
export const deadChar8 = doodad(n('deadChar8'), sprites.dead_8, 5, -6, 0);

export const deadChar9 = doodad(n('deadChar9'), sprites.dead_9, 23, 24, 0, mixColliderRounded(-16, -7, 42, 14, 5));
export const deadChar10 = doodad(n('deadChar10'), sprites.dead_10, 23, 24, 0, mixColliderRounded(-16, -7, 42, 14, 5));
export const deadChar11 = doodad(n('deadChar11'), sprites.dead_11, 30, 22, 0, mixColliderRounded(-16, -5, 42, 14, 5));
export const deadChar12 = doodad(n('deadChar12'), sprites.dead_12, 28, 43, 0, mixColliderRounded(-30, -2, 54, 11, 5), mixOrder(1));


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

export const bloodfloorGrip1 = registerMix(n('bloodfloorGrip1'), mixDraw(sprites.blood$floor_grip1, 0, -6, 0));
export const bloodfloorGrip2 = registerMix(n('bloodfloorGrip2'), mixDraw(sprites.blood$floor_grip2, 0, -6, 0));
export const bloodfloorGrip3 = registerMix(n('bloodfloorGrip3'), mixDraw(sprites.blood$floor_grip3, 0, -6, 0));
export const bloodfloorGrip4 = registerMix(n('bloodfloorGrip4'), mixDraw(sprites.blood$floor_grip4, 0, -6, 0));

export const deathgripGhost = registerMix(n('deathgripGhost'), mixAnimation(sprites.deathgripGhost, 10, 18, 48, { repeat: false, lightSprite: sprites.light_deathgripGhost }), mixOrder(1));
const deathgripFramesSpawn = [ 0, 1, 2, 3, 4, 5, 6, 7, 8 ];
const deathgripFramesDespawn = [ 8, 7, 6, 5, 4, 3, 2, 1, 0 ]; //despawn and death look the same, intended
const enemyFramesSpawn = [ 0, 1, 2, 3, 4, 5, 6, 7 ];
const enemyFramesDespawn = [ 7, 6, 5, 4, 3, 2, 1, 0 ];
export const deathgripSpawn = registerMix(n('deathgripSpawn'),
	mixAnimation(sprites.deathgrip_spawn, 30, 22, 49, { animations: [deathgripFramesSpawn], repeat: false, lightSprite: sprites.light_deathgrip_spawn }));
export const deathgripDespawn = registerMix(n('deathgripDespawn'), mixAnimation(sprites.deathgrip_spawn, 30, 22, 49, { animations: [deathgripFramesDespawn], repeat: false, lightSprite: sprites.light_deathgrip_spawn }));

export const npcSpawn = registerMix(n('npcSpawn'),
	mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesSpawn], repeat: false }));
export const npcSpawnBlack = registerMix(n('npcSpawnBlack'),
	mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesSpawn], repeat: false, color:0x000000ff }));
export const npcSpawnGreen = registerMix(n('npcSpawnGreen'),
	mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesSpawn], repeat: false, color:0x377031ff, lightSprite: sprites.light_enemy_spawn }));
export const npcDeathBlood = registerMix(n('npcDeathBlood'), mixAnimation(sprites.npc_deathBlood, 18, 23, 51, { repeat: false }));
export const npcDeathSnow = registerMix(n('npcDeathSnow'), mixAnimation(sprites.npc_deathSnow, 13, 14, 46, { repeat: false }));
export const npcDespawn = registerMix(n('npcDespawn'), mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesDespawn], repeat: false, color:0x000000ff }));
export const npcDespawnGreen = registerMix(n('npcDespawnGreen'), mixAnimation(sprites.npc_spawn, 18, 20, 46, { animations: [enemyFramesDespawn], repeat: false, color:0x377031ff, lightSprite: sprites.light_enemy_spawn }));


export const bedBunk1Left = doodad(n('bedBunk1Left'), sprites.bed_bunk1left, 38, 34, 0, mixColliderRect(-49, -2, 96, 33));
export const bedBunk2Left = doodad(n('bedBunk2Left'), sprites.bed_bunk2left, 38, 62, 0, mixColliderRect(-49, -28, 96, 33));
export const bedBunk2Right = doodad(n('bedBunk2Right'), sprites.bed_bunk2right, 38, 62, 0, mixColliderRect(-49, -28, 96, 33));

///wip
export const bedBunk1LeftNew = doodad(n('bedBunk1LeftNew'), sprites.bed_bunk2leftBottom, 38, 36, 0,
	mixColliders(
		collider(-49, -28, 26, 33),
		collider(20, -28, 26, 33),
	),
	mixChildrenDraw([
		{ mixins: [mixDraw(sprites.bed_bunk2leftTop, 38, 92, 0)], offset: { y: 56 }},
	]));
export const bedBunk1RightNew = doodad(n('bedBunk1RightNew'), sprites.bed_bunk2rightBottom, 38, 36, 0,
	mixColliders(
		collider(-49, -28, 26, 33),
		collider(20, -28, 26, 33),
	),
	mixChildrenDraw([
		{ mixins: [mixDraw(sprites.bed_bunk2rightTop, 38, 92, 0)], offset: { y: 56 }},
	]));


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

export const wagon = doodad(n('wagon'), sprites.cart_body, 57, 38, 0, mixColliderRect(-29, -19, 58, 21),
	mixChildrenDraw([
		{ mixins: [mixDraw(sprites.cart_bodyback, 57, 17, 0)], offset: { y: -19 }},
	]));
export const wagonCoverGreen = doodad(n('wagonCoverGreen'), sprites.cart_body, 57, 38, 0, mixColliderRect(-29, -19, 58, 21),
	mixChildrenDraw([
		{ mixins: [mixDraw(sprites.cart_bodyback, 57, 17, 0)], offset: { y: -19 }},
		{ mixins: [mixDraw(sprites.cart_cover, 15, 55, 0)], offset: { y: 0 }},
	]));
export const wagonCoverBlue = doodad(n('wagonCoverBlue'), sprites.cart_body, 57, 38, 0, mixColliderRect(-29, -19, 58, 21),
	mixChildrenDraw([
		{ mixins: [mixDraw(sprites.cart_bodyback, 57, 17, 0)], offset: { y: -19 }},
		{ mixins: [mixDraw(sprites.cart_cover, 15, 55, 1)], offset: { y: 0 }},
	]));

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

export const chipper = doodad(n('chipper'), sprites.misc6_chipper, 13, 47, 0, mixColliderRect(-27, -12, 100, 25));
export const bloodchipper = doodad(n('bloodchipper'), sprites.blood$floor_huge, 0, -6, 0);

export const pinexmas = doodad(n('pinexmas'), sprites.xmastree, 68, 179, 0, mixCover(-55, -166, 106, 150), mixColliderRounded(-77, -45, 155, 46, 7), mixLightSprite(sprites.xmastree_lights, 0xecd370ff, 68, 179));
export const pinexmasstump = doodad(n('pinexmasstump'), sprites.xmastreestump, 17, 5, 0);

//export const sewersManholeLight = registerMix(n('sewersManholeLight'),
//mixLightSprite(sprites.light_sewerhole, 0xffffd2ff, 0, -6));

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
export const movecartBlood = doodad(n('movecartBlood'), sprites.blood_cartblood, 10, 25, 0, mixOrder(1));

export const barberPole = doodad(n('barberPole'), sprites.wood_barberPole, 2, 23, 0, mixOrder(1), mixColliderRect(-6, -4, 13, 9, false));
export const barberWireH = doodad(n('barberWireH'), sprites.misc4_barberH, 48, 21, 0, mixColliderRect(-48, -4, 96, 9, false));
export const barberWireV = doodad(n('barberWireV'), sprites.misc4_barberV, 1, 16, 0, mixColliderRect(-6, -4, 13, 69, false), mixOrder(2));

export const buildingCafe = doodad(n('buildingCafe'), sprites.building_cafe_cafe, 124, 208, 0);
export const buildingCafeNaves = doodad(n('buildingCafeNaves'), sprites.building_cafe_naves, 102, 98, 0, mixOrder(1));
export const buildingCafeMenu = doodad(n('buildingCafeMenu'), sprites.misc2_cafemenu, 16, 33, 0, mixColliderRounded(-25, -16, 54, 18, 2));

export const protonaxe = doodad(n('protonaxe'), sprites.testing_protonaxe, 0, 0, 0, mixPickable(-27, 36));

export const test4table = doodad(n('test4table'), sprites.testing4_table, 33, 45, 0, mixColliderRect(-42, -28, 82, 32));
export const test4table2 = doodad(n('test4table2'), sprites.testing4_table2, 17, 34, 0, mixColliderRect(-26, -19, 55, 22));
export const test4laundry = doodad(n('test4laundry'), sprites.testing4_laundry, 13, 41, 0, mixColliderRect(-26, -19, 55, 22));

export const pipebomb = collectable(n('pipebomb'), sprites.testing3_pipebomb, 0, mixPickable(28, 44));

export const black = doodad(n('black'), sprites.black, 0, 0, 0, mixColliderRect(0, 0, 1 * tileWidth, 1 * tileHeight, false, true));

export const sickle = collectable(n('sickle'), sprites.wepmel$sharp_serp, 0, mixPickable(26, 45));

export const sandbags1 = doodad(n('sandbags1'), sprites.sandbags_1, 42, 25, 0, mixColliderRect(-41, -6, 88, 7));

export const tableL1 = registerMix(n('tableL1'),
	mixChildrenDraw([
		{ mixins: [mixDraw(sprites.jail_tableL1A, 36, 38, 0)], offset: { x: 30 }},
		{ mixins: [mixDraw(sprites.jail_tableL1B, 36, 38, 0)]},
	]),
	mixColliders(
		collider(-50, -18, 100, 24),
		collider(-50, -2, 60, 46),
	));
export const tableL2 = registerMix(n('tableL2'),
	mixChildrenDraw([
		{ mixins: [mixDraw(sprites.jail_tableL2A, 36, 38, 0)], offset: { x: 30, y: 38 }},
		{ mixins: [mixDraw(sprites.jail_tableL2B, 36, 38, 0)]},
	]),
	mixColliders(
		collider(-50, 20, 100, 24),
		collider(-50, -20, 60, 38),
	));

export const guncabinet = doodad(n('guncabinet'), sprites.jail_locker, 20, 60, 0, mixColliderRect(-24, -9, 49, 10));
export const guncabinetBroken = doodad(n('guncabinetBroken'), sprites.jail_lockerBroken, 20, 60, 0, mixColliderRect(-24, -9, 49, 10));
export const guncabinetOpenBroken = doodad(n('guncabinetOpenBroken'), sprites.jail_lockerOpenBroken, 20, 60, 0, mixColliderRect(-24, -9, 49, 10));
export const guncabinetOpen = doodad(n('guncabinetOpen'), sprites.jail_lockerOpen, 20, 60, 0, mixColliderRect(-24, -9, 49, 10));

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

export const gunsmithGunrack = doodad(n('gunsmithGunrack'), sprites.gunsmith_gunrack, 0, 63, 0, mixOrder(2));
export const gunsmithGunsign = doodad(n('gunsmithGunsign'), sprites.gunsmith_gunssign, 7, 50, 0, mixColliderRect(-18, -6, 92, 12));
export const gunsmithRifle = doodad(n('gunsmithRifle'), sprites.gunsmith_rifle, 20, 5, 0, mixOrder(1));
export const gunsmithMess = doodad(n('gunsmithMess'), sprites.gunsmith_mess, 15, 28, 0, mixOrder(2));

export const spritebotDead1 = registerMix(n('spritebotDead1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.deadChar3_spritebotdead1, dx: 15, dy: 11, palette: 0 },
		winter: { palette: 1 },
	}), mixColliderRounded(-15, 0, 26, 8, 2));
export const spritebotDead2 = doodad(n('spritebotDead2'), sprites.deadChar3_spritebotdead2, 22, -6, 0);

export const barracks1 = doodad(n('barracks1'), sprites.guardposthouse_house1, 74, 150, 0);
export const barracks2 = doodad(n('barracks2'), sprites.guardposthouse_house2, 74, 100, 0);

export const erTech1 = doodad(n('erTech1'), sprites.stable2_stableTech1, 0, 68, 0, mixColliderRect(-6, -42, 40, 48));
export const erTech2 = doodad(n('erTech2'), sprites.stable2_stableTech2, 0, 68, 0, mixColliderRect(-6, -42, 36, 48));
export const erTech3 = doodad(n('erTech3'), sprites.stable2_stableTech3, 11, 68, 0, mixColliderRect(-18, -42, 36, 48));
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

export const electrostationBuilding = doodad(n('electrostationBuilding'), sprites.building_electro_building, 89, 146, 0, mixFlags(EntityFlags.SeeThrough));
export const electrostationStairsPerila = doodad(n('electrostationStairsPerila'), sprites.building_electro_stairsthing, 49, 18, 0);
export const electrostationStairs = doodad(n('electrostationStairs'), sprites.building_electro_stairs, 70, -11, 0,
	mixColliders(
		collider(-35, 51, 70, 27, true, true),
		collider(44, 29, 29, 46),
		...taperColliderSE(-55, 55, 13, 20)
	)
);
export const electrostationFans = registerMix(n('electrostationFans'), mixAnimation(sprites.electrostationFan, 7, 75, 133), mixOrder(1), mixFlags(EntityFlags.SeeThrough));
export const electrostationMedkit = doodad(n('electrostationMedkit'), sprites.misc6_medkitGround1, 50, 153, 0, mixFlags(EntityFlags.SeeThrough), mixOrder(2));

export const clipboardHanging = doodad(n('clipboardHanging'), sprites.clipboardHanging, 5, -16, 0, mixOrder(1), mixInteract(-6, 16, 11, 13));
export const clipboardLying = doodad(n('clipboardLying'), sprites.clipboardLying, 5, 30, 0, mixOrder(1), mixInteract(-6, -30, 11, 13));
export const clipboardLying2 = doodad(n('clipboardLying2'), sprites.clipboardLying, 5, 0, 0, mixOrder(1), mixInteract(-6, 0, 11, 13));
export const clipboardLying3 = doodad(n('clipboardLying3'), sprites.clipboardLying, 5, 13, 0, mixOrder(1), mixInteract(-6, -13, 11, 13));
export const clipboardLying4 = doodad(n('clipboardLying4'), sprites.clipboardLying, 5, 27, 0, mixOrder(1), mixInteract(-6, -27, 11, 13));

export const bandagesHeldClean = collectable(n('bandagesHeldClean'), sprites.misc7_bandages_clean, 0, mixPickable(32, 53));
export const bandagesHeldDirty = collectable(n('bandagesHeldDirty'), sprites.misc7_bandages_dirty, 0, mixPickable(32, 53));
export const bandagesShelfClean1 = doodad(n('bandagesShelfClean1'), sprites.misc7_bandages_clean_standing, 7, 40, 0, mixOrder(1));
export const bandagesShelfClean2 = doodad(n('bandagesShelfClean2'), sprites.misc7_bandages_clean_standing, 7, 35, 0, mixOrder(2));

export const stableCards = doodad(n('stableCards'), sprites.cards, 22, 8, 0, mixOrder(1));

export const electrostationBox = doodad(n('electrostationBox'), sprites.building_electro2_box, 29, 101, 0, mixColliderRect(-47, -16, 94, 22));
export const electrostationLine = doodad(n('electrostationLine'), sprites.building_electro2_line, 68, 105, 0, mixColliderRect(-74, -15, 147, 22));
export const electrostationWire = doodad(n('electrostationWire'), sprites.building_electro2_wire, 56, 108, 0, mixOrder(1));
export const electrostationStick = doodad(n('electrostationStick'), sprites.building_electro2_stick, 0, 108, 0, mixOrder(1));

// Items that will render out of bounds on character editor. For these items canvas will resize its bounds to fit these items
export const minLongSize = 310;

export const docksUnderwall1 = doodad(n('docksUnderwall1'), sprites. docks_underwallLeft, 32, 0, 0,
	mixColliderRect(-44, 0, 34, 56, false), mixFlags(EntityFlags.StaticY));
export const docksUnderwall2 = doodad(n('docksUnderwall2'), sprites. docks_underwallMiddle, 32, 0, 0,
	mixColliderRect(-23, 0, 13, 56, false), mixFlags(EntityFlags.StaticY));
export const docksUnderwall3 = doodad(n('docksUnderwall3'), sprites. docks_underwallRight, 32, 0, 0,
	mixColliderRect(-23, 0, 34, 56, false), mixFlags(EntityFlags.StaticY));

export const buildingDock1 = doodad(n('buildingDock1'), sprites.building_dock2_main, 76, 279, 0, mixFlags(EntityFlags.StaticY));
export const buildingDock2 = doodad(n('buildingDock2'), sprites.building_dock2_side, 57, 161, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-68, -90, 122, 98, true));
export const tileWaterStatic = registerMix(n('tileWaterStatic'),
	mixDrawSeasonal({
		summer: { sprite: sprites.building_dock2_water, dx: 32, dy: -12, palette: 0 },
		autumn: { sprite: sprites.building_dock2_water, dx: 32, dy: -12, palette: 1 },
		winter: { sprite: sprites.building_dock2_water, dx: 32, dy: -12, palette: 2 },
		spring: { sprite: sprites.building_dock2_water, dx: 32, dy: -12, palette: 2 },
	}), mixFlags(EntityFlags.StaticY), mixColliderRect(-24, 8, 48, 36, false, true));

export const buildingDockSignPost = doodad(n('buildingDockSignPost'), sprites.building_dock2_extras_signPost, 27, 53, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-30, 0, 71, 9));
export const buildingDockSign2 = doodad(n('buildingDockSign2'), sprites.building_dock2_extras_sign2, 11, 14, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-15, 3, 30, 2));
export const buildingDockCrate = doodad(n('buildingDockCrate'), sprites.building_dock2_extras_crate, 15, 26, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-19, -13, 41, 19));
export const buildingDockRailing1 = doodad(n('buildingDockRailing1'), sprites.building_dock2_extras_railing1, 55, 20, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-62, -1, 122, 8));

export const buildingDockBoat1 = doodad(n('buildingDockBoat1'), sprites.building_dock_boats_head, 45, 92, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-50, -64, 105, 71));
export const buildingDockBoat1Under = doodad(n('buildingDockBoat1Under'), sprites.building_dock_boats_under, 0, -6, 0, mixFlags(EntityFlags.StaticY));
export const buildingDockBoat1Rust = doodad(n('buildingDockBoat1Rust'), sprites.building_dock_boats_rust, 44, 69, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingDockBoatWave1 = registerMix(n('buildingDockBoatWave1'), mixAnimation(sprites.building_dock_boats_wave, WATER_FPS, 51, 0, { useGameTime: true }), mixFlags(EntityFlags.StaticY));

export const tileDock1 = doodad(n('tileDock1'), sprites.building_dock2_tile1, 0, -12, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixColliderRect(-8, -4, 48, 24, false, true));
export const tileDock2 = doodad(n('tileDock2'), sprites.building_dock2_tile2, 0, -12, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixColliderRect(-8, -4, 48, 24, false, true));
export const tileDock3 = doodad(n('tileDock3'), sprites.building_dock2_tile3, 0, -12, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixColliderRect(-8, -4, 48, 24, false, true));
export const tileDock4 = doodad(n('tileDock4'), sprites.building_dock2_tile4, 0, -12, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixColliderRect(-8, -4, 48, 24, false, true));
export const tileDock5 = doodad(n('tileDock5'), sprites.building_dock2_tile5, 0, -12, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const tileDock6 = doodad(n('tileDock6'), sprites.building_dock2_tile6, 0, -12, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));

export const buldingColtscouts = doodad(n('buldingColtscouts'), sprites.building_coltscouts_house, 76, 169, 0);
//export const saloonDrinksShelf = doodad(n('saloonDrinksShelf'), sprites.saloonshelf, 83, 83, 0, mixColliderRect(-96, -14, 190, 17, true));

export const buildingMill1 = doodad(n('buildingMill1'), sprites.mill1, 76, 112, 0, mixColliderRect(-84, -46, 118, 48, true), mixFlags(EntityFlags.SeeThrough));
export const buildingMill2 = doodad(n('buildingMill2'), sprites.mill2, 44, 225, 0, mixFlags(EntityFlags.SeeThrough));

export const satellite = doodad(n('satellite'), sprites.july2023_sattelite, 11, 28, 0);

export const tire = doodad(n('tire'), sprites.misc8_tire, 15, 28, 0, mixColliderRounded(-20, -23, 40, 26, 4));
export const tirePile = doodad(n('tirePile'), sprites.misc8_tirePile, 15, 41, 0, mixColliderRounded(-20, -23, 42, 26, 4));

export const buildingPatrolStation = doodad(n('buildingPatrolStation'), sprites.building_patrol_patrol, 152, 208, 0);

export const roadLaneV1 = doodad(n('roadLaneV1'), sprites.road_laneV1, 0, -6, 0);
export const roadLaneV2 = doodad(n('roadLaneV2'), sprites.road_laneV2, 0, -6, 0);
export const roadLaneV3 = doodad(n('roadLaneV3'), sprites.road_laneV3, 0, -6, 0);
export const roadLaneV4 = doodad(n('roadLaneV4'), sprites.road_laneV4, 0, -6, 0);
export const roadLaneH1 = doodad(n('roadLaneH1'), sprites.road_laneH1, 0, -6, 0);
export const roadLaneH2 = doodad(n('roadLaneH2'), sprites.road_laneH2, 0, -6, 0);
export const roadLaneH3 = doodad(n('roadLaneH3'), sprites.road_laneH3, 0, -6, 0);
export const roadLaneH4 = doodad(n('roadLaneH4'), sprites.road_laneH4, 0, -6, 0);

export const barricadeH1 = doodad(n('barricadeH1'), sprites.barricadeH1, 59, 82, 0,
	mixColliders(
		collider(-68, -16, 136, 15),
		collider(-68, -24, 26, 31),
		collider(42, -24, 26, 31),
	), mixFlags(EntityFlags.SeeThrough));
export const graffitiRaidKlan = doodad(n('graffitiRaidKlan'), sprites.graffiti_raidklan, 37, 60, 0, mixOrder(1));
