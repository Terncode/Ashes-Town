import * as sprites from '../../../generated/sprites';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixColliderRect, modifyCollidersToNoneFlyable, mixCover, mixColliders, collider, mixFlags, mixOrder, mixDraw, mixColliderRounded } from '../mixins';
import { doodad, n, registerMix } from '../register';

export const tenttop = doodad(n('tenttop'), sprites.tent_top, 78, 95, 0, mixColliderRect(-65, -4, 150, 10));
export const tentbottom = doodad(n('tentbottom'), sprites.tent_bottom, 8, 45, 0, mixColliderRect(-19, -2, 150, 10), modifyCollidersToNoneFlyable());

const tent1cover = mixCover(-51, -54, 104, 51);
const tent1cover2 = mixCover(-51, -55, 104, 51);
const tent1collider = mixColliders(
	collider(-68, -61, 25, 65, true),
	collider(44, -61, 25, 65, true),
	collider(-3, -3, 7, 7, true),
	collider(-46, -61, 90, 7, true));
const tent1stuff = [tent1cover, tent1collider, mixFlags(EntityFlags.SeeThrough)];

export const tent1top1 = doodad(n('tent1top1'), sprites.tentsquare_tenttop, 59, 139, 0,
	...tent1stuff);

export const tent1top2 = doodad(n('tent1top2'), sprites.tentsquare_tenttop, 59, 139, 1,
	...tent1stuff);

export const tent1top3 = doodad(n('tent1top3'), sprites.tentsquare_tenttop, 59, 139, 23,
	...tent1stuff);

export const tent1topcut1 = doodad(n('tent1topcut1'), sprites.tentsquare_topcut1, 59, 74, 0,
	tent1cover2,
	mixColliderRect(-54, -3, 42, 7), mixFlags(EntityFlags.SeeThrough));

export const tent1topcut2 = doodad(n('tent1topcut2'), sprites.tentsquare_topcut1, 59, 74, 1,
	tent1cover2,
	mixColliderRect(-54, -3, 42, 7), mixFlags(EntityFlags.SeeThrough));

export const tent1topcut3 = doodad(n('tent1topcut3'), sprites.tentsquare_topcut1, 59, 74, 2,
	tent1cover2,
	mixColliderRect(-54, -3, 42, 7), mixFlags(EntityFlags.SeeThrough));

export const tent1topcut1a = doodad(n('tent1topcut1a'), sprites.tentsquare_topcut2, 57, 74, 0,
	tent1cover2, mixFlags(EntityFlags.SeeThrough));

export const tent1topcut2a = doodad(n('tent1topcut2a'), sprites.tentsquare_topcut2, 57, 74, 1,
	tent1cover2, mixFlags(EntityFlags.SeeThrough));

export const tent1topcut3a = doodad(n('tent1topcut3a'), sprites.tentsquare_topcut2, 57, 74, 2,
	tent1cover2, mixFlags(EntityFlags.SeeThrough));

export const tent1back1 = doodad(n('tent1back1'), sprites.tentsquare_tentback, 58, 85, 0, mixFlags(EntityFlags.SeeThrough));
export const tent1back2 = doodad(n('tent1back2'), sprites.tentsquare_tentback, 58, 85, 1, mixFlags(EntityFlags.SeeThrough));
export const tent1back3 = doodad(n('tent1back3'), sprites.tentsquare_tentback, 58, 85, 2, mixFlags(EntityFlags.SeeThrough));


const tent2sideColliders = mixColliders(
	collider(-70, -90, 36, 94, true),
	collider(36, -90, 36, 94, true));
const tent2doorCollider = mixColliders(
	collider(-36, -6, 23, 10, true),
	collider(15, -6, 23, 10, true)
);
const tent2wallCollider = mixColliders(collider(-36, -6, 74, 10, true));
const tent2cover = mixCover(-56, -80, 114, 78);
const tent2stuff = [tent2sideColliders, tent2cover, mixFlags(EntityFlags.SeeThrough)];
const tent2wallstuff = [tent2wallCollider, tent2cover, mixFlags(EntityFlags.SeeThrough)];
const tent2doorstuff = [tent2doorCollider, tent2cover, mixFlags(EntityFlags.SeeThrough)];

export const tent2topBrown = doodad(n('tent2topBrown'), sprites.tenttriangle_tent, 64, 152, 0,
	...tent2stuff);
export const tent2topGreen = doodad(n('tent2topGreen'), sprites.tenttriangle_tent, 64, 152, 1,
	...tent2stuff);
export const tent2topBlue = doodad(n('tent2topBlue'), sprites.tenttriangle_tent, 64, 152, 2,
	...tent2stuff);

export const tent2wallBrown = doodad(n('tent2wallBrown'), sprites.tenttriangle_wall_back, 62, 68, 0, ...tent2wallstuff);
export const tent2wallGreen = doodad(n('tent2wallGreen'), sprites.tenttriangle_wall_back, 62, 68, 1, ...tent2wallstuff);
export const tent2wallBlue = doodad(n('tent2wallBlue'), sprites.tenttriangle_wall_back, 62, 68, 2, ...tent2wallstuff);

export const tent2doorBrown = doodad(n('tent2doorBrown'), sprites.tenttriangle_wall_door, 62, 68, 0, ...tent2doorstuff);
export const tent2doorGreen = doodad(n('tent2doorGreen'), sprites.tenttriangle_wall_door, 62, 68, 1, ...tent2doorstuff);
export const tent2doorBlue = doodad(n('tent2doorBlue'), sprites.tenttriangle_wall_door, 62, 68, 2, ...tent2doorstuff);

export const tent2hangingBrownFront = doodad(n('tent2hangingBrownFront'), sprites.tenttriangle_hanging, 16, 48, 0, mixFlags(EntityFlags.SeeThrough), mixOrder(1));
export const tent2hangingGreenFront = doodad(n('tent2hangingGreenFront'), sprites.tenttriangle_hanging, 16, 48, 1, mixFlags(EntityFlags.SeeThrough), mixOrder(1));
export const tent2hangingBlueFront = doodad(n('tent2hangingBlueFront'), sprites.tenttriangle_hanging, 16, 48, 2, mixFlags(EntityFlags.SeeThrough), mixOrder(1));

export const tent2hangingBrownBehind = doodad(n('tent2hangingBrownBehind'), sprites.tenttriangle_hanging, 16, 48, 0, mixFlags(EntityFlags.SeeThrough), mixOrder(-1));
export const tent2hangingGreenBehind = doodad(n('tent2hangingGreenBehind'), sprites.tenttriangle_hanging, 16, 48, 1, mixFlags(EntityFlags.SeeThrough), mixOrder(-1));
export const tent2hangingBlueBehind = doodad(n('tent2hangingBlueBehind'), sprites.tenttriangle_hanging, 16, 48, 2, mixFlags(EntityFlags.SeeThrough), mixOrder(-1));

export const tent2wood = doodad(n('tent2wood'), sprites.tenttriangle_wood, 3, 15, 0, mixColliderRect(-11, -7, 22, 14, true, false));

export const tent2doorShadow = registerMix(n('tent2doorShadow'), mixDraw(sprites.tenttriangle_wall_door_shadow, 0, 41), mixOrder(1));

export const tent2bottom = doodad(n('tent2bottom'), sprites.tenttriangle_tentbottom, 58, -1, 0, mixColliderRect(-58, 0, 127, 88), modifyCollidersToNoneFlyable());


export const tent3top = doodad(n('tent3top'), sprites.tentlong_tent, 98, 106, 0,
	mixCover(-84, -86, 153, 83),
	mixColliders(
		collider(-67, -62, 127, 10, true),
		collider(-104, -62, 30, 67, true),
		collider(57, -62, 30, 67, true),
		collider(-72, -4, 48, 14, true),
		collider(7, -4, 48, 14, true)
	), mixFlags(EntityFlags.SeeThrough));

export const tent3back = doodad(n('tent3back'), sprites.tentlong_tentback, 97, 46, 0,
	mixColliderRect(-82, 0, 162, 58), modifyCollidersToNoneFlyable(), mixFlags(EntityFlags.SeeThrough));

export const tent3pikes1 = doodad(n('tent3pikes1'), sprites.tentlong_tentpikes1, 0, 44, 0, mixColliderRect(-3, -4, 10, 10));
export const tent3pikes2 = doodad(n('tent3pikes2'), sprites.tentlong_tentpikes2, 0, 64, 0, mixColliderRect(-3, -4, 10, 10));
export const tent3pikes3 = doodad(n('tent3pikes3'), sprites.tentlong_tentpikes3, 0, 48, 0, mixColliderRect(14, -4, 10, 10));
export const tent3pikes4 = doodad(n('tent3pikes4'), sprites.tentlong_tentpikes4, 0, 58, 0, mixColliderRect(18, -4, 10, 10));
export const tent3pikes5 = doodad(n('tent3pikes5'), sprites.tentlong_tentpikes5, 0, 79, 0, mixColliderRect(-3, -6, 10, 12));
export const tent3pikes6 = doodad(n('tent3pikes6'), sprites.tentlong_tentpikes6, 0, 77, 0, mixColliderRect(6, -4, 10, 10));

export const cargoTent = doodad(n('cargoTent'), sprites.july2023_containerTent, 30, 118, 0, mixFlags(EntityFlags.SeeThrough), mixColliderRect(-36, -60, 69, 68), modifyCollidersToNoneFlyable());
export const cargoTentPole = doodad(n('cargoTentPole'), sprites.july2023_containerTentPole, 2, 36, 0, mixFlags(EntityFlags.SeeThrough), mixColliderRounded(-10, 2, 21, 4, 4));

