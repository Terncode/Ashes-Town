import * as sprites from '../../../generated/sprites';
import { PaletteRenderable, MixinEntity, EntityFlags } from '../../interfaces/interfaces';
import { rect } from '../../rect';
import { mixDrawSeasonal, mixFlags, mixColliders, taperColliderSW,
	collider, taperColliderNE, mixMinimap, taperColliderSE, taperColliderNW,
	mixColliderRect, skewColliderNW, skewColliderNE, mixOrder } from '../mixins';
import { cliffTall, cliffColor, cliffExtra, cliffColliderTop,
	cliffColliderLeft, cliffColliderRight, cliffColliderTrimRight,
	cliffColliderTrimLeft, cliffSCollider } from '../quickMix';
import { registerMix, n } from '../register';


function cliffOffset(name: string, sprite: PaletteRenderable,
	dx: number, dy: number, ...other: MixinEntity[]) {
	return registerMix(name,
		mixDrawSeasonal({
			summer: { sprite, dx, dy, palette: 0 },
			autumn: { palette: 1 },
			winter: { palette: 2 },
			spring: { palette: 3 },
		}),
		mixFlags(EntityFlags.StaticY),
		...other);
}

function cliff(name: string, sprite: PaletteRenderable, ...other: MixinEntity[]) {
	return cliffOffset(name, sprite, Math.floor((sprite.color!.w + sprite.color!.ox) / 2), sprite.color!.oy,
		mixFlags(EntityFlags.StaticY),
		...other);
}

function cliffDecal(name: string, sprite: PaletteRenderable,
	dx: number, dy: number, ...other: MixinEntity[]) {
	return cliffOffset(name, sprite, dx, dy, mixFlags(EntityFlags.Decal),
		...other);
}

export const cliffWallDiag1 = cliff(n('cliffWallDiag1'), sprites.cliffs_grass_sw,
	mixColliders(
		...taperColliderSW(-16, -3, 32, 25, cliffTall),
		collider(-16, 22, 35, 24 * 2 + 7, cliffTall),
		...taperColliderNE(-16, 22 + 24 * 2 + 7, 32, 24, cliffTall),
	),
	mixMinimap(cliffColor, rect(-1, 0, 1, 4)));

export const cliffWallDiag2 = cliff(n('cliffWallDiag2'), sprites.cliffs_grass_se,
	mixColliders(
		...taperColliderSE(-16, -3, 32, 25, cliffTall),
		collider(-19, 22, 35, 24 * 2 + 7, cliffTall),
		...taperColliderNW(-16, 22 + 24 * 2 + 7, 32, 24, cliffTall),
	),
	mixMinimap(cliffColor, rect(-1, 0, 1, 4)));

export const cliffWall1 = cliff(n('cliffWall1'), sprites.cliffs_grass_s1,
	cliffSCollider,
	mixMinimap(cliffColor, rect(-1, 0, 1, 3)));

export const cliffWall2 = cliff(n('cliffWall2'), sprites.cliffs_grass_s2,
	cliffSCollider,
	mixMinimap(cliffColor, rect(-1, 0, 1, 3)));

export const cliffWall3 = cliff(n('cliffWall3'), sprites.cliffs_grass_s3,
	cliffSCollider,
	mixMinimap(cliffColor, rect(-1, 0, 1, 3)));

export const cliffSb = cliff(n('cliffSb'), sprites.cliffs_grass_sb,
	cliffSCollider,
	mixMinimap(cliffColor, rect(-1, 0, 1, 3)));

export const cliffSbEntrance = cliff(n('cliffSbEntrance'), sprites.cliffs_grass_sb,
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

export const cliffDiag1 = cliff(n('cliffDiag1'),
	sprites.cliffs_grass_top_nw, cliffNWColliders, cliffExtra);
export const cliffHor = cliff(n('cliffHor'),
	sprites.cliffs_grass_top_n, cliffColliderTop, cliffExtra);
export const cliffDiag2 = cliff(n('cliffDiag2'),
	sprites.cliffs_grass_top_ne, cliffNEColliders, cliffExtra);
export const cliffVer1 = cliffOffset(n('cliffVer1'),
	sprites.cliffs_grass_top_w, 16, 0, cliffColliderLeft, cliffExtra);
export const cliffVer2 = cliff(n('cliffVer2'),
	sprites.cliffs_grass_top_e, cliffColliderRight, cliffExtra);

export const cliffSideLeft1 = cliffDecal(
	n('cliffSideLeft1'), sprites.cliffs_grass_top_trim_left, 16, 0, cliffColliderTrimRight, mixOrder(1));
export const cliffSideLeft2 = cliffDecal(
	n('cliffSideLeft2'), sprites.cliffs_grass_mid_trim_left, 16, 0, cliffColliderTrimRight, mixOrder(1));
export const cliffSideLeft3 = cliffDecal(
	n('cliffSideLeft3'), sprites.cliffs_grass_bot_trim_left, 16, 0, cliffColliderTrimRightBot, mixOrder(1));

export const cliffSideRight1 = cliffDecal(
	n('cliffSideRight1'), sprites.cliffs_grass_top_trim_right, 16, 0, cliffColliderTrimLeft);
export const cliffSideRight2 = cliffDecal(
	n('cliffSideRight2'), sprites.cliffs_grass_mid_trim_right, 16, 0, cliffColliderTrimLeft);
export const cliffSideRight3 = cliffDecal(
	n('cliffSideRight3'), sprites.cliffs_grass_bot_trim_right, 16, 0, cliffColliderTrimLeftBot);

export const cliffDecal1 = cliffDecal(n('cliffDecal1'),
	sprites.cliffs_grass_decal_1, 14, 1 - 24, mixOrder(2));
export const cliffDecal2 = cliffDecal(n('cliffDecal2'),
	sprites.cliffs_grass_decal_2, 14, 1 - 24, mixOrder(2));
export const cliffDecal3 = cliffDecal(n('cliffDecal3'),
	sprites.cliffs_grass_decal_3, 16, -2 - 24, mixOrder(2));
export const cliffDecalL = cliffDecal(n('cliffDecalL'),
	sprites.cliffs_grass_decal_l, 15, 1 - 24, mixOrder(2));
export const cliffDecalR = cliffDecal(n('cliffDecalR'),
	sprites.cliffs_grass_decal_r, 16, 1 - 24, mixOrder(2));

export const cliffFix = registerMix(n('cliffFix'),
	mixDrawSeasonal({
		summer: { sprite: sprites.cliffFix_cliffFix, dx: 16, dy: 0, palette: 0 },
		winter: { palette: 1 },
		autumn: { palette: 2 },
		spring: { palette: 3 },
	}),
	cliffSCollider);

