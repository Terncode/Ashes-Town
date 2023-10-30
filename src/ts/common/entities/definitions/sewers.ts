import { EntityFlags } from '../../interfaces/interfaces';
import { mixOrder, mixFlags, mixColliderRect, mixColliderRounded, mixColliders, collider, mixWalkableRect, mixBounds, mixDraw, mixDrawSeasonal, mixLightSprite, mixLight } from '../mixins';
import { doodad, n, registerMix } from '../register';
import * as sprites from '../../../generated/sprites';

//sewers
export const sewersArc = doodad(n('sewersArc'), sprites.sewers_wallArc, 0, 72, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersFade = doodad(n('sewersFade'), sprites.sewersother_fade, 0, 56, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));

export const sewersWall1 = doodad(n('sewersWall1'), sprites.sewers_wall1, 0, 72, 0,
	mixColliderRect(0, -4, 32, 6, true),
	mixFlags(EntityFlags.StaticY));
export const sewersWall3 = doodad(n('sewersWall3'), sprites.sewers_wall3, 0, 72, 0,
	mixColliderRect(0, -4, 96, 6, true),
	mixFlags(EntityFlags.StaticY));

export const sewersWallCracks1 = doodad(n('sewersWallCracks1'), sprites.sewers_wallcracks1, -57, 4, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallCracks2 = doodad(n('sewersWallCracks2'), sprites.sewers_wallcracks2, -56, 41, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallCracks3 = doodad(n('sewersWallCracks3'), sprites.sewers_wallcracks3, -44, 67, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallCracks4 = doodad(n('sewersWallCracks4'), sprites.sewers_wallcracks4, -32, 27, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallCracks5 = doodad(n('sewersWallCracks5'), sprites.sewers_wallcracks5, -81, 36, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallCracks6 = doodad(n('sewersWallCracks6'), sprites.sewers_wallcracks6, -3, 34, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));

export const sewersWallBrick1 = doodad(n('sewersWallBrick1'), sprites.sewers_wallbrick1, -11, 12, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallBrick2 = doodad(n('sewersWallBrick2'), sprites.sewers_wallbrick2, -61, 60, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallBrick3 = doodad(n('sewersWallBrick3'), sprites.sewers_wallbrick3, -55, 25, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));
export const sewersWallBrick4 = doodad(n('sewersWallBrick4'), sprites.sewers_wallbrick4, -12, 55, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));


export const sewersSide = doodad(n('sewersSide'), sprites.sewers_topside1, 0, 108, 0, mixColliderRect(-6, -108, 18, 26));
export const sewersSideNoCol = doodad(n('sewersSideNoCol'), sprites.sewers_topside1, 0, 108, 0);

export const sewersTop1 = doodad(n('sewersTop1'), sprites.sewers_toptop1, 0, 78, 0, mixColliderRect(0, -76, 32, 6));
export const sewersTop3 = doodad(n('sewersTop3'), sprites.sewers_toptop3, 0, 78, 0, mixColliderRect(0, -76, 96, 6));

export const sewersSideTopLower = doodad(n('sewersSideTopLower'), sprites.sewers_toptop3, 9, 54, 0, mixFlags(EntityFlags.StaticY));

export const sewersWallCornerLeft = doodad(n('sewersWallCornerLeft'), sprites.sewers_wallcornerleft, 6, 84, 0,
	mixColliderRounded(-12, -80, 18, 82, 0, true),
	mixFlags(EntityFlags.StaticY));

export const sewersWallCornerRight = doodad(n('sewersWallCornerRight'), sprites.sewers_wallcornerright, 0, 84, 0,
	mixColliderRounded(-6, -80, 18, 82, 0, true),
	mixFlags(EntityFlags.StaticY));

export const sewersWallCornerRight2 = doodad(n('sewersWallCornerRight2'), sprites.sewers_wallcornerright, 0, 84, 0,
	mixColliderRounded(-6, -68, 18, 70, 0, true),
	mixFlags(EntityFlags.StaticY));

export const sewerSign = doodad(n('sewerSign'), sprites.sewersyellow_sign, 9, 33, 0, mixOrder(2));

export const sewerDrenagefloor = doodad(n('sewerDrenagefloor'), sprites.sewers_drenagefloor, 0, -1, 0);
export const sewerDrenagefloor1 = doodad(n('sewerDrenagefloor1'), sprites.sewers_drenagefloor1, 0, -1, 0);
export const sewerDrenagefloor2 = doodad(n('sewerDrenagefloor2'), sprites.sewers_drenagefloor2, 0, -1, 0);
export const sewerDrenagefloor3 = doodad(n('sewerDrenagefloor3'), sprites.sewers_drenagefloor3, 0, -1, 0);
export const sewerDrenagefloorLeft = doodad(n('sewerDrenagefloorLeft'), sprites.sewers_drenagefloorsideleft, 0, -1, 0);
export const sewerDrenagefloorRight = doodad(n('sewerDrenagefloorRight'), sprites.sewers_drenagefloorsideright, 0, -1, 0);

//sewers tops

export const sewersCorner1 = doodad(n('sewersCorner1'), sprites.sewers_corner4, 0, 96, 0, mixOrder(1), mixFlags(EntityFlags.StaticY), mixColliderRect(-6, -94, 18, 8));
export const sewersCorner2 = doodad(n('sewersCorner2'), sprites.sewers_corner3, 12, 96, 0, mixOrder(1), mixFlags(EntityFlags.StaticY), mixColliderRect(-12, -94, 18, 8));
export const sewersCorner3 = doodad(n('sewersCorner3'), sprites.sewers_corner2, 0, 84, 0, mixOrder(1), mixFlags(EntityFlags.StaticY), mixColliderRect(-6, -80, 18, 10));
export const sewersCorner4 = doodad(n('sewersCorner4'), sprites.sewers_corner1, 12, 84, 0, mixOrder(1), mixFlags(EntityFlags.StaticY), mixColliderRect(-12, -80, 18, 10));

export const sewersCornerT1 = doodad(n('sewersCornerT1'), sprites.sewers_cornerT1, 6, 66, 0, mixFlags(EntityFlags.StaticY));
export const sewersCornerT2 = doodad(n('sewersCornerT2'), sprites.sewers_cornerT2, 6, 66, 0, mixFlags(EntityFlags.StaticY));
export const sewersCornerT3 = doodad(n('sewersCornerT3'), sprites.sewers_cornerT3, 6, 66, 0, mixFlags(EntityFlags.StaticY));
export const sewersCornerT4 = doodad(n('sewersCornerT4'), sprites.sewers_cornerT4, 6, 66, 0, mixFlags(EntityFlags.StaticY));
export const sewersCornerTcenter = doodad(n('sewersCornerTcenter'), sprites.sewers_cornerTcenter, 6, 66, 0, mixFlags(EntityFlags.StaticY));

//sewers borders

export const sewersBorder1 = doodad(n('sewersBorder1'), sprites.sewersother_border1, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorder2 = doodad(n('sewersBorder2'), sprites.sewersother_border2, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorder3 = doodad(n('sewersBorder3'), sprites.sewersother_border3, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorder4 = doodad(n('sewersBorder4'), sprites.sewersother_border4, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorder5 = doodad(n('sewersBorder5'), sprites.sewersother_border5, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorder6 = doodad(n('sewersBorder6'), sprites.sewersother_border6, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorderHorizontal1 = doodad(n('sewersBorderHorizontal1'), sprites.sewersother_borderhorizontal1, 0, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersBorderHorizontal2 = doodad(n('sewersBorderHorizontal2'), sprites.sewersother_borderhorizontal2, 0, 0, 0, mixFlags(EntityFlags.StaticY));

//sewers pipes
export const sewerPipeTL = doodad(n('sewerPipeTL'), sprites.sewerspipe_topleft, 0, -6, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(43, 0, 10, 66, false),
		collider(0, 0, 10, 27, false),
		collider(0, 43, 53, 24, false),
	), mixOrder(2));
export const sewerPipeTR = doodad(n('sewerPipeTR'), sprites.sewerspipe_topright, -8, -6, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(0, 0, 10, 66, false),
		collider(43, 0, 10, 27, false),
		collider(0, 43, 53, 24, false),
	), mixOrder(2));

///for flip
export const sewerPipeCorner = doodad(n('sewerPipeCorner'), sprites.sewerspipe_corner, -8, -6, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(0, 0, 10, 66, false),
		collider(43, 0, 10, 27, false),
		collider(0, 43, 53, 24, false),
	), mixOrder(2));

export const sewerPipeH = doodad(n('sewerPipeH'), sprites.sewerspipe_horizontal, -1, -30, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(10, 24, 20, 5, false),
		collider(10, 43, 20, 24, false),
	), mixOrder(2));

export const sewerPipeTLCol = doodad(n('sewerPipeTLCol'), sprites.sewerspipe_topright, 0, -5, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));

export const sewerPipeVS = doodad(n('sewerPipeVS'), sprites.sewerspipe_verticalStart, -8, -6, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(0, 0, 10, 48, false),
		collider(43, 0, 10, 48, false),
	), mixOrder(1));
export const sewerPipeV = doodad(n('sewerPipeV'), sprites.sewerspipe_vertical, -12, -8, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(0, 20, 10, 48, false),
		collider(43, 20, 10, 48, false),
	), mixOrder(1));

export const sewerPipeVNoL = doodad(n('sewerPipeVNoL'), sprites.sewerspipe_vertical, -12, -8, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliderRect(0, 0, 10, 48, false), mixOrder(1), mixWalkableRect(10, 0, 43, 48, true));

export const sewerPipeVEnd = doodad(n('sewerPipeVEnd'), sprites.sewerspipe_vertical, -12, -8, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater),
	mixColliders(
		collider(0, 0, 10, 48, false),
		collider(43, 0, 10, 48, false),
		collider(0, 30, 54, 41, false),
	), mixOrder(1));

export const sewerPipeVT = doodad(n('sewerPipeVT'), sprites.sewerspipe_verticalThing, -17, 8, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixColliderRounded(17, 6, 19, 12, 4), mixOrder(2));

export const sewerPipeBig = doodad(n('sewerPipeBig'), sprites.sewerspipe_bigpipe, 0, 15, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixColliderRect(0, 20, 46, 49), mixOrder(2));

export const sewerPipeBigWater = doodad(n('sewerPipeBigWater'), sprites.sewersyellow_pipewater, -14, -31, 0, mixFlags(EntityFlags.StaticY), mixOrder(3));

/*export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));
export const sewerPipe = doodad(n('sewerPipe'), sprites.sewerspipe_, 0, 0, 0, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));*/


//sewers extra
export const sewerUnderwall1 = doodad(n('sewerUnderwall1'), sprites. sewers_underwallLeft, 32, 0, 0,
	mixColliderRect(-23, 0, 13, 54, false), mixFlags(EntityFlags.StaticY));

export const sewerUnderwall2 = doodad(n('sewerUnderwall2'), sprites. sewers_underwallMiddle, 32, 0, 0,
	mixColliderRect(-23, 0, 13, 54, false), mixFlags(EntityFlags.StaticY));

export const sewerUnderwall3 = doodad(n('sewerUnderwall3'), sprites. sewers_underwallRight, 32, 0, 0,
	mixColliderRect(-23, 0, 13, 54, false), mixFlags(EntityFlags.StaticY));

export const sewerUnderwallSmall1A = doodad(n('sewerUnderwallSmall1A'), sprites. sewers_underwallsmall1, 0, -24, 0, mixColliderRect(0, 22, 32, 36, false), mixFlags(EntityFlags.StaticY));
export const sewerUnderwallSmall1B = doodad(n('sewerUnderwallSmall1B'), sprites. sewers_underwallsmall1, 0, -23, 0, mixColliderRect(0, 20, 32, 36, false), mixFlags(EntityFlags.StaticY));


export const sewerUnderwallSmall2A = doodad(n('sewerUnderwallSmall2A'), sprites. sewers_underwallsmall2, 0, -24, 0, mixColliderRect(0, 22, 32, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewerUnderwallSmall2B = doodad(n('sewerUnderwallSmall2B'), sprites. sewers_underwallsmall2, 0, -23, 0, mixColliderRect(0, 20, 32, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));

export const sewerUnderwallLeftA = doodad(n('sewerUnderwallLeftA'), sprites. sewers_underwallsmallleftlong, 0, -24, 0, mixColliderRect(-10, 22, 42, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewerUnderwallLeftB = doodad(n('sewerUnderwallLeftB'), sprites. sewers_underwallsmallleft, 6, -23, 0, mixColliderRect(-12, 20, 20, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewerUnderwallRightA = doodad(n('sewerUnderwallRightA'), sprites. sewers_underwallsmallrightlong, 0, -24, 0, mixColliderRect(0, 22, 42, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewerUnderwallRightB = doodad(n('sewerUnderwallRightB'), sprites. sewers_underwallsmallright, 0, -23, 0, mixColliderRect(0, 20, 32, 36, false), mixFlags(EntityFlags.StaticY), mixOrder(1));

export const sewerUnderwall1NoCollider = doodad(n('sewerUnderwall1NoCollider'), sprites. sewers_underwallLeft, 32, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewerUnderwall2NoCollider = doodad(n('sewerUnderwall2NoCollider'), sprites. sewers_underwallMiddle, 32, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewerUnderwall3NoCollider = doodad(n('sewerUnderwall3NoCollider'), sprites. sewers_underwallRight, 32, 0, 0, mixFlags(EntityFlags.StaticY));
export const sewersWallLower = doodad(n('sewersWallLower'), sprites.sewerswalllower_walllower, 0, 0, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-4, -2, 73, 24, false));

export const sewersWallLower2 = doodad(n('sewersWallLower2'), sprites.sewerswalllower_walllower, 0, 42, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-12, 0, 88, 10));
export const sewersWallLowerLeft = doodad(n('sewersWallLowerLeft'), sprites.sewerswalllower_walllowerleft, 6, 42, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-12, -38, 12, 35));
export const sewersWallLowerRight = doodad(n('sewersWallLowerRight'), sprites.sewerswalllower_walllowerright, 0, 42, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(0, -38, 12, 35));

export const sewersWallLower3 = doodad(n('sewersWallLower3'), sprites.sewerswalllower_walllower, 0, 0, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-4, -2, 73, 52, false));

export const sewersBridgeHorizontal = doodad(n('sewersBridgeHorizontal'), sprites.sewersbridge_1, 32, 3, 0,
	mixColliders(
		collider(-36, -6, 73, 7, false),
		collider(-36, 27, 73, 29, false),
	),
	mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater));

export const sewersBridgeVertical = doodad(n('sewersBridgeVertical'), sprites.sewersbridge_2, 35, 0, 0,
	mixColliders(
		collider(-53, 0, 16, 67, false),
		collider(5, 0, 16, 67, false),
	),
	mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixOrder(1));

export const sewersBridgeVerticalShort = doodad(n('sewersBridgeVerticalShort'), sprites.sewersbridge_2shorter, 35, 0, 0,
	mixColliders(
		collider(-53, 0, 16, 30, false),
		collider(5, 0, 16, 30, false),
	),
	mixBounds(-32, -1, 38, 32),
	mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixOrder(1));

export const sewersVoid = registerMix(n('sewersVoid'), mixDraw(sprites.tile_none, 0, 90), mixFlags(EntityFlags.StaticY));
export const sewersVoidThin = registerMix(n('sewersVoidThin'), mixDraw(sprites.tile_noneThin, 0, 90), mixFlags(EntityFlags.StaticY));
export const sewersVoidDev = registerMix(n('sewersVoidDev'), mixDraw(sprites.dev_tile, 0, 90), mixFlags(EntityFlags.StaticY));
export const sewersVoidTall = registerMix(n('sewersVoidTall'), mixDraw(sprites.tile_none, 0, 96), mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewersVoidTall2 = registerMix(n('sewersVoidTall2'), mixDraw(sprites.tile_none, 0, 120), mixFlags(EntityFlags.StaticY), mixOrder(1));

export const sewersRail1 = doodad(n('sewersRail1'), sprites.sewersother_rail1, 25, 34, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-25, -3, 64, 6));
export const sewersRail2 = doodad(n('sewersRail2'), sprites.sewersother_rail2, 31, 34, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-31, -3, 54, 6));
export const sewersRail3 = doodad(n('sewersRail3'), sprites.sewersother_rail3, 31, 34, 0, mixFlags(EntityFlags.StaticY), mixColliderRect(-31, -3, 53, 6));
export const sewersRailNo = doodad(n('sewersRailNo'), sprites.sewersother_railNo, 1, 26, 0, mixOrder(1), mixFlags(EntityFlags.StaticY));

export const sewersTrash1A = doodad(n('sewersTrash1A'), sprites.trash_planks1A, 19, -6, 0);
export const sewersTrash1B = doodad(n('sewersTrash1B'), sprites.trash_planks1B, 19, -6, 0);
export const sewersTrash2 = doodad(n('sewersTrash2'), sprites.trash_planks2, 19, -6, 0);
export const sewersTrash3 = doodad(n('sewersTrash3'), sprites.trash_planks3, 20, -6, 0);

export const manhole = registerMix(n('manhole'),
	mixDrawSeasonal({
		summer: { sprite: sprites.misc6_manhole, dx: 22, dy: 3, palette: 0 },
		winter: { sprite: sprites.misc6_manhole, dx: 22, dy: 3, palette: 1 },
	}), mixFlags(EntityFlags.StaticY));

export const manholeClosed = doodad(n('manholeClosed'),
	sprites.misc6_manholeClosed, 26, 3, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));

export const manholeGlow = registerMix(n('manholeGlow'),
	mixDraw(sprites.manholeGlow, -1, 18, 0),
	mixLightSprite(sprites.light_manholeGlow, 0xffff00ff, -1, 18),
	mixLight(0x06ff0020, 0, -12, 70, 32));

export const manholeLight = registerMix(n('manholeLight'),
	mixLight(0xffffd2ff, 0, -30, 250, 250),
	mixFlags(EntityFlags.OnOff));

export const sewersLadder = doodad(n('sewersLadder'), sprites.sewersyellow_ladder, 13, 62, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const sewersLadder2 = doodad(n('sewersLadder2'), sprites.sewersyellow_ladder2, 13, -4, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewersLadder3 = doodad(n('sewersLadder3'), sprites.sewersyellow_ladder3, 13, -13, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewersLadder4 = doodad(n('sewersLadder4'), sprites.sewersyellow_ladder, 13, 22, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const sewersPlatform1 = doodad(n('sewersPlatform1'), sprites.sewers_platform, 0, -1 - 21 - 24, 1, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixWalkableRect(6, 0 + 21 + 24, 20, 100, true), mixOrder(1));
export const sewersPlatform2 = doodad(n('sewersPlatform2'), sprites.sewers_platform, 0, -1 - 21 - 24, 2, mixFlags(EntityFlags.StaticY | EntityFlags.WalkableWater), mixWalkableRect(6, 0 + 21 + 24, 20, 100, true), mixOrder(1));
export const sewersBed1 = doodad(n('sewersBed1'), sprites.misc7_cardb1, 0, -1, 0);
export const sewersBed2 = doodad(n('sewersBed2'), sprites.misc7_cardb2, 0, -1, 0);
export const sewersBed3 = doodad(n('sewersBed3'), sprites.misc7_cardb3, 0, -1, 0);
export const sewersBed4 = doodad(n('sewersBed4'), sprites.misc7_cardb4, 0, -1, 0);
export const sewersBed5 = doodad(n('sewersBed5'), sprites.misc7_cardb5, 0, -1, 0);
export const sewersBed6 = doodad(n('sewersBed6'), sprites.misc7_cardb6, 0, -1, 0);
export const sewersBed7 = doodad(n('sewersBed7'), sprites.misc7_cardb7, 0, -1, 0);

export const sewersPlatformHole1 = doodad(n('sewersPlatformHole1'), sprites.sewers_platformhole1, 0, -5, 1, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const sewersPlatformHole2 = doodad(n('sewersPlatformHole2'), sprites.sewers_platformhole2, 0, -5, 1, mixFlags(EntityFlags.StaticY), mixOrder(1));

export const sewersPipeSmall1 = doodad(n('sewersPipeSmall1'), sprites.sewerspipe_verticalSmall1, 3, 65, 0, mixOrder(2));
export const sewersPipeSmall2 = doodad(n('sewersPipeSmall2'), sprites.sewerspipe_verticalSmall2, 7, 65, 0,
	mixColliderRounded(-4, 4, 9, 5, 4),
	mixFlags(EntityFlags.StaticY), mixOrder(2));
export const sewersPipeWall1 = doodad(n('sewersPipeWall1'), sprites.sewerspipe_wall, 0, 59, 0, mixOrder(2));
export const sewersPipeWallGoo1 = doodad(n('sewersPipeWallGoo1'), sprites.sewersother_pipeWallGoo, -11, 48, 0, mixOrder(3));
