import { WHITE } from '../colors';
import { EntityFlags, InteractAction } from '../interfaces/interfaces';
import { mixLight, mixFlags, mixInteractAction, mixColliderRect, mixChildrenDraw,
	mixColliderRounded, mixCover, mixDraw, mixInteract, mixMinimap, mixPickable } from './mixins';
import * as sprites from '../../generated/sprites';
import { rect } from '../rect';
import { WATER_FPS } from '../constants';

export const waterRockFPS = WATER_FPS;
export const saloonTableTaller = 27;
export const jackoLightColor = 0x80281eff;
export const jackoLanternPickable = mixPickable(31, 58);
export const jackLanternCollider = mixColliderRect(-5, -5, 10, 10, false);

export const cliffTall = false;
export const cliffSCollider = mixColliderRect(-16, -3, 32, 24 * 3 + 8, cliffTall);
export const cliffColliderTop = mixColliderRect(-16, 0, 32, 1, cliffTall);
export const cliffColliderLeft = mixColliderRect(-18, 0, 6, 24, cliffTall);
export const cliffColliderRight = mixColliderRect(12, 0, 6, 24, cliffTall);
export const cliffColliderTrimLeft = mixColliderRect(-16, 0, 16, 24, cliffTall);
export const cliffColliderTrimRight = mixColliderRect(0, 0, 16, 24, cliffTall);

export const cliffColor = 0x908d7cff;
export const cliffExtra = mixMinimap(cliffColor, rect(-1, 0, 1, 1));

export const wallsideWidth = 23;
export const woodenFenceTall = false;
export const woodenFenceMinimapColor = 0xac7146ff;
export const mixNeonLight = mixLight(WHITE, 0, 0, 500, 300);
export const statY = mixFlags(EntityFlags.StaticY);
export const giveBook = mixInteractAction(InteractAction.GiveBook);
export const cabinetCollider = mixColliderRect(-34, -15, 69, 19);
export const stableWallCover = mixCover(0, -72, 32, 72);
export const stableWallCollider = mixColliderRounded(-8, 0, 47, 0, 0, true);
//full wall collider const stableWallCollider = mixColliderRounded(-8, -72, 32 + 15, 73, 0, true);
export const stableWallSeeThrough = mixFlags(EntityFlags.SeeThrough);

export const stableWallLongCover = mixCover(-16, -72, 96, 72);
export const stableWallLongCollider = mixColliderRounded(-8, 0, 96 + 15, 0, 0, true);
export const stableWallTopChild = mixChildrenDraw([
	{ mixins: [mixDraw(sprites.stableWalls$tops_topShort, 0, 78)]},
]);
export const stableWallTopChildLeft = mixChildrenDraw([
	{ mixins: [mixDraw(sprites.stableWalls$tops_topWallLeft, 0, 78)]},
]);
export const stableWallTopChildLong = mixChildrenDraw([
	{ mixins: [mixDraw(sprites.stableWalls$tops_top, 0, 78)]},
]);
export const stableWallTopHalfLeft1 = mixChildrenDraw([
	{ mixins: [mixDraw(sprites.stableWalls$tops_topWallHalfLeft1, 0, 78)]},
]);
export const stableWallTopHalfRight1 = mixChildrenDraw([
	{ mixins: [mixDraw(sprites.stableWalls$tops_topWallHalfRight1, -17, 78)]},
]);
export const stableWallTopHalfLeft2 = mixChildrenDraw([
	{ mixins: [mixDraw(sprites.stableWalls$tops_topWallHalfLeft2, 0, 78)]},
]);
export const stableWallTopHalfRight2 = mixChildrenDraw([
	{ mixins: [mixDraw(sprites.stableWalls$tops_topWallHalfRight2, -11, 78)]}
]);
export const stableWallTopSideCollider = mixColliderRect(-8, 0, wallsideWidth, 24, true);
export const stableWallTopSideCollider2 = mixColliderRect(-8, -24, wallsideWidth, 24, true);
export const stableWallTopSideLongCollider = mixColliderRect(-8, -48, wallsideWidth, 72, true);
export const stableWallMiddleСollider = mixColliderRect(-8, -72, wallsideWidth, 72, true);

export const stableWallHalfCollider = mixColliderRounded(0, 0, 96, 0, 0, true);
export const stableWallHalfSingleCollider = mixColliderRounded(0, 0, 32, 0, 0, true);
export const stableDrinkFountainCollider = mixColliderRounded(-12, -2, 28, 11, 1, true);
export const stableDrinkFountainInteract = mixInteract(-7, -27, 19, 33, 1);

//wall shortcut functions
//
//X collider = 0, 47; long collider = 0, 111
//Y collider = 23, 24; long collider = 23, 72

//const stableWallCover, stableWallCollider, stableWallSeeThrough = (e: Entity, o: EntityOptions, s: EntityWorldState) => [stableWallCover, stableWallCollider, stableWallSeeThrough].forEach(m => m(e, o, s));


//horizontal short (-8, 0, 32 + 15, 0)
//horizontal long (0, 0, 96 + 15, 0)

//vertical short (-8, 0, wallsideWidth, 24)
//vertical long  (-8, 0, wallsideWidth, 72)
