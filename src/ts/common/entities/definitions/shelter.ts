import * as sprites from '../../../generated/sprites';
import { EntityFlags, InteractAction } from '../../interfaces/interfaces';
import { mixOrder, mixInteract, mixInteractAction, mixColliderRect, mixDrawSeasonal, mixFlags, mixColliders, collider, mixChildrenDraw, mixDraw } from '../mixins';
import { doodad, n, registerMix } from '../register';

export const shelterBooks1 = doodad(n('shelterBooks1'),
	sprites.shelter$books_books1, 18, 61, 0,
	mixOrder(1),
	mixInteract(-17, -60, 35, 13, 2),
	mixInteractAction(InteractAction.GiveBook));
export const shelterBooks2 = doodad(n('shelterBooks2'),
	sprites.shelter$books_books2, 17, 41, 0,
	mixOrder(1),
	mixInteract(-16, -40, 35, 13, 2),
	mixInteractAction(InteractAction.GiveBook));
export const shelterBooks3 = doodad(n('shelterBooks3'),
	sprites.shelter$books_books3, 18, 22, 0,
	mixOrder(1),
	mixInteract(-17, -21, 35, 13, 2),
	mixInteractAction(InteractAction.GiveBook));

export const shelterBunkBed1 = doodad(n('shelterBunkBed1'),
	sprites.bed_bunk2left, 38, 62, 1,
	mixColliderRect(-51, -28, 100, 33));
export const shelterBunkBed2 = doodad(n('shelterBunkBed2'),
	sprites.bed_bunk2right, 38, 62, 1,
	mixColliderRect(-51, -28, 100, 33));

//wip
export const shelterBunkBed1New = doodad(n('shelterBunkBed1New'),
	sprites.bed_bunk2leftBottom, 38, 36, 1,
	mixColliders(
		collider(-49, -28, 26, 33),
		collider(20, -28, 26, 33),
	),
	mixChildrenDraw([
		{ mixins: [mixDraw(sprites.bed_bunk2leftTop, 38, 92, 1)], offset: { y: 56 }},
	]));
export const shelterBunkBed2New = doodad(n('shelterBunkBed2New'),
	sprites.bed_bunk2rightBottom, 38, 36, 1,
	mixColliders(
		collider(-49, -28, 26, 33),
		collider(20, -28, 26, 33),
	),
	mixChildrenDraw([
		{ mixins: [mixDraw(sprites.bed_bunk2rightTop, 38, 92, 1)], offset: { y: 56 }},
	]));

export const shelterSofaFront = doodad(n('shelterSofaFront'),
	sprites.sofa$sofaseat_sofaseat2, 18, 39, 1, mixColliderRect(-25, -15, 85, 15, true));
export const shelterSofaBehind = doodad(n('shelterSofaBehind'),
	sprites.sofa$sofaseat_sofaseat3, 18, 20, 1, mixColliderRect(-25, -15, 85, 28, true));
export const shelterSofaLeft = doodad(n('shelterSofaLeft'),
	sprites.sofa$sofaseat_sofaseatBack, 6, 90, 1,
	mixChildrenDraw([
		{ mixins: [ mixDraw(sprites.sofa$sofaseat_sofaseatLeft, 21, 3, 1)], offset: { x: -15, y: -52}},
	]),
	mixColliderRect(-26, -6, 48, 111),
	mixColliderRect(-10, -62, 20, 64, true), mixFlags(EntityFlags.StaticY)
);
export const shelterSofaRight = doodad(n('shelterSofaRight'),
	sprites.sofa$sofaseat_sofaseatBack, 6, 90, 1,
	mixChildrenDraw([
		{ mixins: [ mixDraw(sprites.sofa$sofaseat_sofaseatRight, 22, 3, 1)], offset: { x: 15, y: -52}},
	]),
	mixColliderRect(-26, -6, 48, 111),
	mixColliderRect(-10, -62, 20, 64, true), mixFlags(EntityFlags.StaticY)
);

export const shelterPainting = doodad(n('shelterPainting'),
	sprites.shelter_painting, 0, 44, 0, mixOrder(3));
export const shelterFlag = doodad(n('shelterFlag'),
	sprites.eqflag, 0, 40, 0, mixOrder(3));
export const shelterFlagTall = doodad(n('shelterFlagTall'),
	sprites.eqflag, 0, 46, 0, mixOrder(1));
export const shelterBookonbed = doodad(n('shelterBookonbed'),
	sprites.shelter_bookonbed, 6, 57, 0, mixInteract(-6, -56, 11, 11, 3), mixOrder(3));

export const shelterStellar = doodad(n('shelterStellar'),
	sprites.locker_stellar, 22, 64, 1, mixColliderRect(-30, -11, 62, 14));
export const shelterTable = doodad(n('shelterTable'),
	sprites.table_1metal, 14, 9, 1, mixColliderRect(-18, 4, 37, 23));
export const shelterTableBig = doodad(n('shelterTableBig'),
	sprites.table_2metal, 24, 10, 1, mixColliderRect(-27, 0, 56, 49));
export const shelterLadder = doodad(n('shelterLadder'),
	sprites.shelter_ladder, 13, 60, 0);

export const shelterCan1A = doodad(n('shelterCan1A'), sprites.shelter$cans_can1, 0, 63, 0);
export const shelterCan1B = doodad(n('shelterCan1B'), sprites.shelter$cans_can1, 0, 63, 1);
export const shelterCan1C = doodad(n('shelterCan1C'), sprites.shelter$cans_can1, 0, 63, 2);
export const shelterCan2A = doodad(n('shelterCan2A'), sprites.shelter$cans_can2, 0, 63, 0);
export const shelterCan2B = doodad(n('shelterCan2B'), sprites.shelter$cans_can2, 0, 63, 1);
export const shelterCan2C = doodad(n('shelterCan2C'), sprites.shelter$cans_can2, 0, 63, 2);
export const shelterCan3A = doodad(n('shelterCan3A'), sprites.shelter$cans_can3, 0, 67, 0);
export const shelterCan3B = doodad(n('shelterCan3B'), sprites.shelter$cans_can3, 0, 67, 1);
export const shelterCan3C = doodad(n('shelterCan3C'), sprites.shelter$cans_can3, 0, 67, 2);

export const shelterCans1A = doodad(n('shelterCans1A'), sprites.shelter$cans_cans1, 17, 61, 0,
	mixOrder(1));
export const shelterCans1B = doodad(n('shelterCans1B'), sprites.shelter$cans_cans1, 17, 61, 1,
	mixOrder(1));
export const shelterCans2A = doodad(n('shelterCans2A'), sprites.shelter$cans_cans2, 17, 41, 0,
	mixOrder(1));
export const shelterCans2B = doodad(n('shelterCans2B'), sprites.shelter$cans_cans2, 17, 41, 1,
	mixOrder(1));
export const shelterCans3A = doodad(n('shelterCans3A'), sprites.shelter$cans_cans3, 17, 22, 0,
	mixOrder(1));
export const shelterCans3B = doodad(n('shelterCans3B'), sprites.shelter$cans_cans3, 17, 22, 1,
	mixOrder(1));
export const shelterCans4A = doodad(n('shelterCans4A'), sprites.shelter$cans_cans4, 22, 63, 0,
	mixOrder(1));

export const shelterEntrance = registerMix(n('shelterEntrance'),
	mixDrawSeasonal({
		summer: { sprite: sprites.shelter_shelterentrance, dx: 0, dy: -1, palette: 0 },
		winter: { sprite: sprites.shelter_shelterentrance, dx: 0, dy: -1, palette: 1 },
		autumn: { sprite: sprites.shelter_shelterentrance, dx: 0, dy: -1, palette: 2 },
		spring: { sprite: sprites.shelter_shelterentrance, dx: 0, dy: -1, palette: 3 },
	}),
	mixFlags(EntityFlags.StaticY));
