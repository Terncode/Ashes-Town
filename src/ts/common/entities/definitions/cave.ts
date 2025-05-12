import * as sprites from '../../../generated/sprites';
import { EntityFlags, MixinEntity, PaletteRenderable } from '../../interfaces/interfaces';
import { rect } from '../../rect';
import { mixColliderRect, mixFlags, mixOrder, mixColliders, collider,
	mixDraw, mixDrawSeasonal, mixMinimap, taperColliderNE, taperColliderNW,
	triangleColliderNE, triangleColliderNW, mixDrawShadow, mixColliderRounded } from '../mixins';
import { doodad, n, decal, decalOffset, registerMix } from '../register';

export const mineCart = doodad(n('mine-cart'), sprites.minecart_base, 26, 32, 0,
	mixColliderRect(-27, 0, 54, 21),
	mixFlags(EntityFlags.StaticY),
	mixOrder(1));

export const mineCartFront = doodad(n('mine-cart-front'), sprites.minecart_front, 27, 52, 0,
	mixColliders(
		collider(-31, -25, 55, 4),
		collider(-31, -19, 15, 20),
		collider(-31, 2, 55, 4),
	),
	mixFlags(EntityFlags.StaticY));

export const mineCartBack = doodad(n('mine-cart-back'), sprites.minecart_back, 30, 30, 0,
	mixFlags(EntityFlags.StaticY));

const railsExtra = mixFlags(EntityFlags.StaticY);


export const mineRailsH = decal(n('mine-rails-h'),
	sprites.mine_rails_h, 0, railsExtra);

export const mineRailsV = decal(n('mine-rails-v'),
	sprites.mine_rails_v, 0, railsExtra);

export const mineRailsSE = decalOffset(n('mine-rails-se'),
	sprites.mine_rails_se, 16, 0, 0, railsExtra);

export const mineRailsSW = decalOffset(n('mine-rails-sw'),
	sprites.mine_rails_sw, 16, 0, 0, railsExtra);

export const mineRailsNE = decalOffset(n('mine-rails-ne'),
	sprites.mine_rails_ne, 16, 0, 0, railsExtra);

export const mineRailsNW = decalOffset(n('mine-rails-nw'),
	sprites.mine_rails_nw, 16, 0, 0, railsExtra);
//export const mineRailsHLeft = decal(n('mine-rails-h-left'),
//sprites.mine_rails_h_end_left, 0, railsExtra);
//export const mineRailsHRight = decal(n('mine-rails-h-Right'),
//sprites.mine_rails_h_end_right, 0, railsExtra);
export const mineRailsVEnd = decal(n('mine-rails-v-end'), sprites.mine_rails_v_end, 0, railsExtra);

export const mineRailsNSW = decalOffset(n('mine-rails-nsw'),
	sprites.mine_rails_nsw, 16, 1, 0, railsExtra);

export const mineRailsNSE = decalOffset(n('mine-rails-nse'),
	sprites.mine_rails_nse, 16, 1, 0, railsExtra);

export const mineRailsNWE = decalOffset(n('mine-rails-nwe'),
	sprites.mine_rails_nwe, 16, 0, 0, railsExtra);

export const mineRailsSWE = decalOffset(n('mine-rails-swe'),
	sprites.mine_rails_swe, 16, 0, 0, railsExtra);


export const mineRailsEndLeft = doodad(n('mine-rails-end-left'),
	sprites.mine_rails_end_left, 17, 30, 0,
	mixColliderRect(-20, -10, 38, 23),
	railsExtra);

export const mineRailsEndRight = doodad(n('mine-rails-end-right'),
	sprites.mine_rails_end_right, 16, 30, 0,
	mixColliderRect(-16, -10, 38, 23),
	railsExtra);

export const mineRailsEndTop = doodad(n('mine-rails-end-top'),
	sprites.mine_rails_end_top, 16, 32, 0,
	mixColliderRect(-16, -32, 32, 32),
	railsExtra);


// cave

const caveTall = true;
const caveCollider = mixColliderRect(-16, 0, 32, 24, caveTall);
const caveColliderTop = mixColliderRect(-16, 0, 32, 24, caveTall);
const caveColliderLeft = mixColliderRect(-18, 0, 24, 24, caveTall);
const caveColliderRight = mixColliderRect(-16, 0, 34, 24, caveTall);

const caveColor = 0x6a6f73ff;
const caveExtra = mixMinimap(caveColor, rect(-1, 0, 1, 1));

function caveOffset(name: string, sprite: PaletteRenderable,
	dx: number, dy: number, ...other: MixinEntity[]) {
	return registerMix(name,
		mixDrawSeasonal({
			summer: { sprite, dx, dy, palette: 0 },
			autumn: { palette: 1 },
			winter: { palette: 2 },
		}),
		mixFlags(EntityFlags.StaticY),
		...other);
}

function cave(name: string,
	sprite: PaletteRenderable, ...other: MixinEntity[]) {
	return caveOffset(name, sprite,
		Math.floor((sprite.color!.w + sprite.color!.ox) / 2), sprite.color!.oy,
		...other);
}

function caveDecal(name: string, sprite: PaletteRenderable,
	dx: number, dy: number, ...other: MixinEntity[]) {
	return caveOffset(name, sprite, dx, dy, mixFlags(EntityFlags.Decal),
		...other);
}

export const caveSW = cave(n('caveSW'), sprites.cave_walls_sw,
	mixColliders(
		collider(-16, -3, 35, 24 * 2 + 7 + 25, caveTall),
		...taperColliderNE(-16, 22 + 24 * 2 + 7, 32, 24, caveTall),
	),
	mixMinimap(caveColor, rect(-1, 0, 1, 4)));

export const caveSE = cave(n('caveSE'), sprites.cave_walls_se,
	mixColliders(
		collider(-19, -3, 35, 24 * 2 + 7 + 25, caveTall),
		...taperColliderNW(-16, 22 + 24 * 2 + 7, 32, 24, caveTall),
	),
	mixMinimap(caveColor, rect(-1, 0, 1, 4)));

const caveSCollider = mixColliderRect(-16, -3, 32, 24 * 3 + 8, caveTall);

export const caveS1 = cave(n('caveS1'), sprites.cave_walls_s1,
	caveSCollider,
	mixMinimap(caveColor, rect(-1, 0, 1, 3)));

export const caveS2 = cave(n('caveS2'), sprites.cave_walls_s2,
	caveSCollider,
	mixMinimap(caveColor, rect(-1, 0, 1, 3)));

export const caveS3 = cave(n('caveS3'), sprites.cave_walls_s3,
	caveSCollider,
	mixMinimap(caveColor, rect(-1, 0, 1, 3)));

export const caveSb = cave(n('caveSb'), sprites.cave_walls_sb,
	caveSCollider,
	mixMinimap(caveColor, rect(-1, 0, 1, 3)));

const caveNWColliders = mixColliders(...triangleColliderNW(0, 0, 21, 24, caveTall));
const caveNEColliders = mixColliders(...triangleColliderNE(-22, 0, 21, 24, caveTall));

export const caveTopNW = cave(n('caveTopNW'), sprites.cave_walls_top_nw, caveNWColliders, caveExtra);
export const caveTopN =  cave(n('caveTopN'), sprites.cave_walls_top_n, caveColliderTop, caveExtra);
export const caveTopNE = cave(n('caveTopNE'), sprites.cave_walls_top_ne, caveNEColliders, caveExtra);
export const caveTopSW = cave(n('caveTopSW'), sprites.cave_walls_top_sw, caveCollider, caveExtra);
export const caveTopSE = cave(n('caveTopSE'), sprites.cave_walls_top_se, caveCollider, caveExtra);

export const caveTopS1 = cave(n('caveTopS1'), sprites.cave_walls_top_s1, caveCollider, caveExtra);
export const caveTopS2 = cave(n('caveTopS2'), sprites.cave_walls_top_s2, caveCollider, caveExtra);
export const caveTopS3 = cave(n('caveTopS3'), sprites.cave_walls_top_s3, caveCollider, caveExtra);
export const caveTopSb = cave(n('caveTopSb'), sprites.cave_walls_top_sb, caveCollider, caveExtra);

export const caveMidS1 = cave(n('caveMidS1'), sprites.cave_walls_mid_s1, caveCollider, caveExtra);
export const caveMidS2 = cave(n('caveMidS2'), sprites.cave_walls_mid_s2, caveCollider, caveExtra);
export const caveMidS3 = cave(n('caveMidS3'), sprites.cave_walls_mid_s3, caveCollider, caveExtra);
export const caveMidSb = cave(n('caveMidSb'), sprites.cave_walls_mid_sb, caveCollider, caveExtra);

export const caveMidSW1 = cave(n('caveMidSW1'),
	sprites.cave_walls_mid_sw1, caveCollider, caveExtra);
export const caveMidSE1 = cave(n('caveMidSE1'),
	sprites.cave_walls_mid_se1, caveCollider, caveExtra);
export const caveMidSW2 = cave(n('caveMidSW2'),
	sprites.cave_walls_mid_sw2, caveCollider, caveExtra);
export const caveMidSE2 = cave(n('caveMidSE2'),
	sprites.cave_walls_mid_se2, caveCollider, caveExtra);

export const caveBotS1 = cave(n('caveBotS1'), sprites.cave_walls_bot_s1, caveCollider, caveExtra);
export const caveBotS2 = cave(n('caveBotS2'), sprites.cave_walls_bot_s2, caveCollider, caveExtra);
export const caveBotS3 = cave(n('caveBotS3'), sprites.cave_walls_bot_s3, caveCollider, caveExtra);
export const caveBotSb = cave(n('caveBotSb'), sprites.cave_walls_bot_sb, caveCollider, caveExtra);

export const caveBotSW = cave(n('caveBotSW'), sprites.cave_walls_bot_sw, caveCollider, caveExtra);
export const caveBotSE = cave(n('caveBotSE'), sprites.cave_walls_bot_se, caveCollider, caveExtra);


export const caveTopTrimMidLeft = caveOffset(n('caveTopTrimMidLeft'),
	sprites.cave_walls_top_w, 16, 0, caveColliderLeft, caveExtra);

export const caveTopTrimMidRight = cave(n('caveTopTrimMidRight'),
	sprites.cave_walls_top_e, caveColliderRight, caveExtra);

export const caveTopTrimTopLeft = doodad(n('caveTopTrimTopLeft'),
	sprites.cavetrim_cavetrimTopLeft, 2, 25, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));

export const caveTopCorner3 = doodad(n('caveTopCorner3'),
	sprites.cavetrim_corner3, 0, 0, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));

export const caveTopCorner3B = doodad(n('caveTopCorner3B'),
	sprites.cavetrim_corner3B, 0, 0, 0, mixOrder(2), mixFlags(EntityFlags.StaticY), mixOrder(2));

export const caveTopCorner4 = doodad(n('caveTopCorner4'),
	sprites.cavetrim_corner4, 0, 0, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));


const caveColliderTrimLeft = mixColliderRect(-16, 0, 16, 24, caveTall);
const caveColliderTrimRight = mixColliderRect(0, 0, 16, 24, caveTall);
const caveColliderTrimLeftBot = mixColliders(
	collider(-16, 0, 16, 17, caveTall),
	...taperColliderNW(-16, 17, 16, 11, caveTall),
);
const caveColliderTrimRightBot = mixColliders(
	collider(0, 0, 16, 17, caveTall),
	...taperColliderNE(0, 17, 16, 11, caveTall),
);
export const caveSideLeft1 = caveDecal(
	n('caveSideLeft1'), sprites.cave_walls_top_trim_left, 16, 0,
	caveColliderTrimRight, mixOrder(1));
export const caveSideLeft2 = caveDecal(
	n('caveSideLeft2'), sprites.cave_walls_mid_trim_left, 16, 0,
	caveColliderTrimRight, mixOrder(1));
export const caveSideLeft3 = caveDecal(
	n('caveSideLeft3'), sprites.cave_walls_bot_trim_left, 16, 0,
	caveColliderTrimRightBot, mixOrder(1));

export const caveSideRight1 = caveDecal(
	n('caveSideRight1'), sprites.cave_walls_top_trim_right, 16, 0,
	caveColliderTrimLeft, mixOrder(1));
export const caveSideRight2 = caveDecal(
	n('caveSideRight2'), sprites.cave_walls_mid_trim_right, 16, 0,
	caveColliderTrimLeft, mixOrder(1));
export const caveSideRight3 = caveDecal(
	n('caveSideRight3'), sprites.cave_walls_bot_trim_right, 16, 0,
	caveColliderTrimLeftBot, mixOrder(1));

export const caveDecal1 = caveDecal(n('caveDecal1'),
	sprites.cave_walls_decal_1, 14, 1, mixOrder(2));

export const caveDecal2 = caveDecal(n('caveDecal2'),
	sprites.cave_walls_decal_2, 14, 1, mixOrder(2));

export const caveDecal3 = caveDecal(n('caveDecal3'),
	sprites.cave_walls_decal_3, 16, -2, mixOrder(2));

export const caveDecalL = caveDecal(n('caveDecalL'),
	sprites.cave_walls_decal_l, 15, 1, mixOrder(2));

export const caveDecalR = caveDecal(n('caveDecalR'),
	sprites.cave_walls_decal_r, 16, 1, mixOrder(2));


export const caveCover = registerMix(n('caveCover'),
	mixDraw(sprites.dev_tileBlack, 0, 24),
	mixFlags(EntityFlags.StaticY));


//cave elevator
export const caveEDoor = doodad(n('caveEDoor'),
	sprites.elevatorcave_door, 0, -5, 0);

export const caveEDoors = doodad(n('caveEDoors'),
	sprites.elevatorcave_doors, 0, 54, 0);

export const caveEDoors2 = doodad(n('caveEDoors2'),
	sprites.elevatorcave_doors2, 0, 54, 0);

export const caveEDoorRight = doodad(n('caveEDoorRight'),
	sprites.elevatorcave_doorsright, 0, 61, 0);

export const caveEPlanks1 = doodad(n('caveEPlanks1'),
	sprites.elevatorcave_planks, 0, -2, 0,
	mixOrder(5));

export const caveEPlanks2 = doodad(n('caveEPlanks2'),
	sprites.elevatorcave_planks, 0, 133, 0,
	mixOrder(1), mixFlags(EntityFlags.SeeThrough));

export const caveEBar1 = doodad(n('caveEBar1'),
	sprites.elevatorcave_bar, 0, 80, 0,
	mixOrder(1));

export const caveEBar2 = doodad(n('caveEBar2'),
	sprites.elevatorcave_bar, 0, 168, 0);

export const caveEbarBot = doodad(n('caveEbarBot'),
	sprites.elevatorcave_barbottom, 0, 0, 0);

export const caveEFade1 = doodad(n('caveEFade1'),
	sprites.elevatorcave_fade, 0, 271 - 88, 0);
export const caveEFade2 = doodad(n('caveEFade2'),
	sprites.elevatorcave_shadow_fade, 0, 271 - 88, 0);
export const caveEX = doodad(n('caveEX'),
	sprites.elevatorcave_x, 0, 164, 0,
	 mixOrder(3));

export const caveEXBottom = doodad(n('caveEXBottom'),
	sprites.elevatorcave_x, 0, 73, 0, mixOrder(3));

export const caveEShadXBottom = registerMix(n('caveEShadXBottom'),
	mixDrawShadow(sprites.elevatorcave_shadow_x, 0, 73), mixOrder(4));

export const caveTopHor = doodad(n('caveTopHor'),
	sprites.elevatorcave_tophor, 0, 164, 0, mixOrder(4));
export const caveTopVert = doodad(n('caveTopVert'),
	sprites.elevatorcave_topvert, 0, 164, 0, mixOrder(3));

export const caveEShadInside = registerMix(n('caveEShadInside'),
	mixDrawShadow(sprites.elevatorcave_inside, 0, 63));

export const caveEShadBar1 = registerMix(n('caveEShadSBar1'),
	mixDrawShadow(sprites.elevatorcave_shadow_bar, 0, 80), mixOrder(2));

export const caveEShadBar2 = registerMix(n('caveEShadSBar2'),
	mixDrawShadow(sprites.elevatorcave_shadow_bar, 0, 168), mixOrder(2));

export const caveEShadX = registerMix(n('caveEShadX1'),
	mixDrawShadow(sprites.elevatorcave_shadow_x, 0, 164), mixOrder(4));

export const caveEOutside = registerMix(n('caveEOutside'),
	mixDrawSeasonal({
		summer: { sprite: sprites.elevatorcaveOutside_outside, dx: 64, dy: -6, palette: 0 },
		autumn: { sprite: sprites.elevatorcaveOutside_outside, dx: 64, dy: -6, palette: 1 },
		winter: { sprite: sprites.elevatorcaveOutside_outsidewinter, dx: 64, dy: -6, palette: 0 },
		spring: { sprite: sprites.elevatorcaveOutside_outside, dx: 64, dy: -6, palette: 2 },
	}));

export const caveEOutside2 = doodad(n('caveEOutside2'),
	sprites.elevatorcaveOutside_outside2, 45, 4, 0, mixOrder(2));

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
