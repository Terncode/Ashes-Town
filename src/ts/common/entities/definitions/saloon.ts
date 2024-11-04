import * as sprites from '../../../generated/sprites';
import { WHITE } from '../../colors';
import { AnimatedRenderable, EntityFlags, PaletteRenderable } from '../../interfaces/interfaces';
import { mixDraw, mixLightSprite, mixFlags, mixOrder, mixDrawShadow, mixColliderRect,
	mixInteract, mixColliderRounded, mixPickable,
	mixAnimation, mixLight, mixChildrenDraw } from '../mixins';
import { registerMix, n, doodad } from '../register';


export const buildingSaloon2Sign = registerMix(n('buildingSaloon2Sign'),
	mixDraw(sprites.building_saloon_sign, 90, 157),
	mixLightSprite(sprites.light_saloon_signNew, WHITE, 90, 157),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2Piece1 = registerMix(n('buildingSaloon2Piece'),
	mixDraw(sprites.building_saloon_wall_piece1, 0, 77),
	mixLightSprite(sprites.light_saloon_windowNew, WHITE, -25, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2Piece2 = registerMix(n('buildingSaloon2Piece2'),
	mixDraw(sprites.building_saloon_wall_piece2, 0, 77),
	mixLightSprite(sprites.light_saloon_windowNew, WHITE, -17, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2Piece3 = registerMix(n('buildingSaloon2Piece3'),
	mixDraw(sprites.building_saloon_wall_piece3, 0, 77),
	mixLightSprite(sprites.light_saloon_windowNew, WHITE, -17, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2Piece4 = registerMix(n('buildingSaloon2Piece4'),
	mixDraw(sprites.building_saloon_wall_piece4, 0, 77),
	mixLightSprite(sprites.light_saloon_windowNew, WHITE, -10, 65),
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2Piece5 = registerMix(n('buildingSaloon2Piece5'),
	mixDraw(sprites.building_saloon_wall_piece5, 0, 77),
	mixLightSprite(sprites.light_saloon_doorNew, WHITE, 6, 53), //awd
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const buildingSaloon2EntranceDay = doodad(n('buildingSaloon2EntranceDay'),
	sprites.building_saloon_entrance_doors_day, 0, 26, 0);
export const buildingSaloon2EntranceNight = doodad(n('buildingSaloon2EntranceNight'),
	sprites.building_saloon_entrance_doors_night, 0, 26, 0);
export const buildingSaloon2Roof1 = doodad(n('buildingSaloon2Roof1'),
	sprites.building_saloon_roof_piece1, 0, 184, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));
export const buildingSaloon2Roof2 = doodad(n('buildingSaloon2Roof2'),
	sprites.building_saloon_roof_piece2, 0, 184, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));
export const buildingSaloon2Roof3 = doodad(n('buildingSaloon2Roof3'),
	sprites.building_saloon_roof_piece3, 0, 184, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));
export const buildingSaloon2Roof4 = doodad(n('buildingSaloon2Roof4'),
	sprites.building_saloon_roof_piece4, 0, 184, 0,
	mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough));

export const buildingSaloon2ShadowDay1 = registerMix(n('buildingSaloon2ShadowDay1'),
	mixDraw(sprites.building_saloon_shadow_day1, 0, 88));
export const buildingSaloon2ShadowDay2 = registerMix(n('buildingSaloon2ShadowDay2'),
	mixDraw(sprites.building_saloon_shadow_day2, 0, 88));
export const buildingSaloon2ShadowDay3 = registerMix(n('buildingSaloon2ShadowDay3'),
	mixDraw(sprites.building_saloon_shadow_day3, 0, 88));
export const buildingSaloon2ShadowDay4 = registerMix(n('buildingSaloon2ShadowDay4'),
	mixDraw(sprites.building_saloon_shadow_day4, 0, 88));
export const buildingSaloon2ShadowNight1 = registerMix(n('buildingSaloon2ShadowNight1'),
	mixDraw(sprites.building_saloon_shadow_night1, 0, 85));
export const buildingSaloon2ShadowNight2 = registerMix(n('buildingSaloon2ShadowNight2'),
	mixDraw(sprites.building_saloon_shadow_night2, 0, 85));
export const buildingSaloon2ShadowNight3 = registerMix(n('buildingSaloon2ShadowNight3'),
	mixDraw(sprites.building_saloon_shadow_night3, 0, 85));
export const buildingSaloon2ShadowNight4 = registerMix(n('buildingSaloon2ShadowNight4'),
	mixDraw(sprites.building_saloon_shadow_night4, 0, 85));

export const buildingSaloon2ShadowDoor = registerMix(n('buildingSaloon2ShadowDoor'),
	mixDrawShadow(sprites.building_saloon_entrance_shadow, 0, 53),
	mixFlags(EntityFlags.Decal | EntityFlags.StaticY), mixOrder(2));

export const saloonCabinet1 = doodad(n('saloonCabinet1'),
	sprites.cabinet_saloon1, 26, 72, 0, mixColliderRect(-33, -8, 67, 15), mixOrder(1));
export const saloonCabinet2 = doodad(n('saloonCabinet2'),
	sprites.cabinet_saloon1, 26, 72, 1, mixColliderRect(-33, -8, 67, 15), mixOrder(1));
//export const saloonCabinet1A = doodad(n('saloonCabinet1A'),
	//sprites.cabinet_saloon1, 26, 72, 1, mixColliderRect(-31, -8, 63, 12), mixOrder(1));
//export const saloonCabinet1B = doodad(n('saloonCabinet1B'),
	//sprites.cabinet_saloon1, 26, 72, 2, mixColliderRect(-31, -8, 63, 12), mixOrder(1));
export const saloonCabinetDrinks1 = doodad(n('saloonCabinetDrinks1'),
	sprites.drinksNew1$bunch_cabinet1, 20, 53, 0,
	mixFlags(EntityFlags.Interactive),
	mixInteract(-24, -63, 49, 66, 3),

	mixOrder(2));

export const saloonCabinetDrinks2 = doodad(n('saloonCabinetDrinks2'),
	sprites.drinksNew1$bunch_cabinet2, -5, 53, 0,
	mixFlags(EntityFlags.Interactive),
	mixInteract(-24, -62, 49, 66, 3),
	mixOrder(2));
export const saloonCabinetDrinks1Shadow = doodad(n('saloonCabinetDrinks1Shadow'),
	sprites.drinksNew1$bunch_cabinet1shadow, 20, 53, 0, mixOrder(3));
export const saloonCabinetDrinks2Shadow = doodad(n('saloonCabinetDrinks2Shadow'),
	sprites.drinksNew1$bunch_cabinet2shadow, -5, 53, 0, mixOrder(3));

export const saloonStandCombined = doodad(n('saloonStandCombined'), sprites.stands_saloon1, 90, 60, 0, mixOrder(1),
	mixChildrenDraw([
		{ mixins: [ mixDraw(sprites.stands_saloon2, 0, 31)], offset: { x: 199, y: -62}},
	]),
);


export const saloongun = doodad(n('saloongun'), sprites.saloon_gun, 26, 60, 0);
export const saloonhorns = doodad(n('saloonhorns'), sprites.saloon_horns, 26, 60, 0);
export const cabinetGlass2 = doodad(n('cabinetGlass2'),
	sprites.glass_cabinetGlass2, 20, 53, 0, mixOrder(4));
export const cabinetGlass2ruined1 = doodad(n('cabinetGlass2ruined1'),
	sprites.glass_saloonRuined1, 20, 53, 0, mixOrder(4));
export const drinksshelf = doodad(n('drinksshelf'),
	sprites.saloon_drinksshelf, 27, 62, 0);
export const drinksshelflower = doodad(n('drinksshelflower'), sprites.saloon_drinksshelf, 27, 40, 0,
	mixFlags(EntityFlags.Interactive),
	mixInteract(-33, -68, 160, 50, 3));
export const saloonstool1 = doodad(n('saloonstool1'),
	sprites.saloon_stool1, 12, 10, 0, mixFlags(EntityFlags.StaticY));
export const saloonstool2 = doodad(n('saloonstool2'),
	sprites.saloon_stool2, 12, 10, 0, mixFlags(EntityFlags.StaticY), mixOrder(4));
export const saloontablerounded = doodad(n('saloontablerounded'),
	sprites.saloon_tableround, 23, 14, 0, mixColliderRounded(-26, 4, 52, 28, 5),
	mixFlags(EntityFlags.StaticY));
export const saloontablesquare = doodad(n('saloontablesquare'),
	sprites.saloon_tablesquare, 28, 10, 0,
	mixColliderRect(-30, -1 , 61, 68),
	mixFlags(EntityFlags.StaticY));
export const saloonpiano = doodad(n('saloonpiano'),
	sprites.saloon_piano, 25, 65, 0, mixColliderRect(-34, -20, 84, 21, true),
	mixFlags(EntityFlags.StaticY));
//yellow green black amber magenta purple red blue

const poolballHold = mixPickable(29, 46);
const poolballX = 0;
const poolballY = 4;

export const poolball1Awhite = doodad(n('poolball1Awhite'),
	sprites.pooltable_ball1a, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball2Awhite = doodad(n('poolball2Awhite'),
	sprites.pooltable_ball2a, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball3Awhite = doodad(n('poolball3Awhite'),
	sprites.pooltable_ball3a, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball4Awhite = doodad(n('poolball4Awhite'),
	sprites.pooltable_ball4a, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball1Bwhite = doodad(n('poolball1Bwhite'),
	sprites.pooltable_ball1b, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball2Bwhite = doodad(n('poolball2Bwhite'),
	sprites.pooltable_ball2b, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball3Bwhite = doodad(n('poolball3Bwhite'),
	sprites.pooltable_ball3b, poolballX, poolballY, 0, mixOrder(1), poolballHold);
export const poolball4Bwhite = doodad(n('poolball4Bwhite'),
	sprites.pooltable_ball4b, poolballX, poolballY, 0, mixOrder(1), poolballHold);

export const poolball1Ayellow = doodad(n('poolball1Ayellow'),
	sprites.pooltable_ball1a, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball2Ayellow = doodad(n('poolball2Ayellow'),
	sprites.pooltable_ball2a, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball3Ayellow = doodad(n('poolball3Ayellow'),
	sprites.pooltable_ball3a, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball4Ayellow = doodad(n('poolball4Ayellow'),
	sprites.pooltable_ball4a, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball1Byellow = doodad(n('poolball1Byellow'),
	sprites.pooltable_ball1b, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball2Byellow = doodad(n('poolball2Byellow'),
	sprites.pooltable_ball2b, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball3Byellow = doodad(n('poolball3Byellow'),
	sprites.pooltable_ball3b, poolballX, poolballY, 1, mixOrder(1), poolballHold);
export const poolball4Byellow = doodad(n('poolball4Byellow'),
	sprites.pooltable_ball4b, poolballX, poolballY, 1, mixOrder(1), poolballHold);

export const poolball1Agreen = doodad(n('poolball1Agreen'),
	sprites.pooltable_ball1a, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball2Agreen = doodad(n('poolball2Agreen'),
	sprites.pooltable_ball2a, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball3Agreen = doodad(n('poolball3Agreen'),
	sprites.pooltable_ball3a, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball4Agreen = doodad(n('poolball4Agreen'),
	sprites.pooltable_ball4a, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball1Bgreen = doodad(n('poolball1Bgreen'),
	sprites.pooltable_ball1b, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball2Bgreen = doodad(n('poolball2Bgreen'),
	sprites.pooltable_ball2b, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball3Bgreen = doodad(n('poolball3Bgreen'),
	sprites.pooltable_ball3b, poolballX, poolballY, 2, mixOrder(1), poolballHold);
export const poolball4Bgreen = doodad(n('poolball4Bgreen'),
	sprites.pooltable_ball4b, poolballX, poolballY, 2, mixOrder(1), poolballHold);

export const poolball1Ablack = doodad(n('poolball1Ablack'),
	sprites.pooltable_ball1a, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball2Ablack = doodad(n('poolball2Ablack'),
	sprites.pooltable_ball2a, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball3Ablack = doodad(n('poolball3Ablack'),
	sprites.pooltable_ball3a, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball4Ablack = doodad(n('poolball4Ablack'),
	sprites.pooltable_ball4a, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball1Bblack = doodad(n('poolball1Bblack'),
	sprites.pooltable_ball1b, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball2Bblack = doodad(n('poolball2Bblack'),
	sprites.pooltable_ball2b, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball3Bblack = doodad(n('poolball3Bblack'),
	sprites.pooltable_ball3b, poolballX, poolballY, 3, mixOrder(1), poolballHold);
export const poolball4Bblack = doodad(n('poolball4Bblack'),
	sprites.pooltable_ball4b, poolballX, poolballY, 3, mixOrder(1), poolballHold);

export const poolball1Aamber = doodad(n('poolball1Aamber'),
	sprites.pooltable_ball1a, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball2Aamber = doodad(n('poolball2Aamber'),
	sprites.pooltable_ball2a, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball3Aamber = doodad(n('poolball3Aamber'),
	sprites.pooltable_ball3a, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball4Aamber = doodad(n('poolball4Aamber'),
	sprites.pooltable_ball4a, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball1Bamber = doodad(n('poolball1Bamber'),
	sprites.pooltable_ball1b, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball2Bamber = doodad(n('poolball2Bamber'),
	sprites.pooltable_ball2b, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball3Bamber = doodad(n('poolball3Bamber'),
	sprites.pooltable_ball3b, poolballX, poolballY, 4, mixOrder(1), poolballHold);
export const poolball4Bamber = doodad(n('poolball4Bamber'),
	sprites.pooltable_ball4b, poolballX, poolballY, 4, mixOrder(1), poolballHold);

export const poolball1Abrightred = doodad(n('poolball1Abrightred'),
	sprites.pooltable_ball1a, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball2Abrightred = doodad(n('poolball2Abrightred'),
	sprites.pooltable_ball2a, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball3Abrightred = doodad(n('poolball3Abrightred'),
	sprites.pooltable_ball3a, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball4Abrightred = doodad(n('poolball4Abrightred'),
	sprites.pooltable_ball4a, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball1Bbrightred = doodad(n('poolball1Bbrightred'),
	sprites.pooltable_ball1b, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball2Bbrightred = doodad(n('poolball2Bbrightred'),
	sprites.pooltable_ball2b, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball3Bbrightred = doodad(n('poolball3Bbrightred'),
	sprites.pooltable_ball3b, poolballX, poolballY, 5, mixOrder(1), poolballHold);
export const poolball4Bbrightred = doodad(n('poolball4Bbrightred'),
	sprites.pooltable_ball4b, poolballX, poolballY, 5, mixOrder(1), poolballHold);

export const poolball1Apurple = doodad(n('poolball1Apurple'),
	sprites.pooltable_ball1a, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball2Apurple = doodad(n('poolball2Apurple'),
	sprites.pooltable_ball2a, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball3Apurple = doodad(n('poolball3Apurple'),
	sprites.pooltable_ball3a, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball4Apurple = doodad(n('poolball4Apurple'),
	sprites.pooltable_ball4a, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball1Bpurple = doodad(n('poolball1Bpurple'),
	sprites.pooltable_ball1b, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball2Bpurple = doodad(n('poolball2Bpurple'),
	sprites.pooltable_ball2b, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball3Bpurple = doodad(n('poolball3Bpurple'),
	sprites.pooltable_ball3b, poolballX, poolballY, 6, mixOrder(1), poolballHold);
export const poolball4Bpurple = doodad(n('poolball4Bpurple'),
	sprites.pooltable_ball4b, poolballX, poolballY, 6, mixOrder(1), poolballHold);

export const poolball1Ared = doodad(n('poolball1Ared'),
	sprites.pooltable_ball1a, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball2Ared = doodad(n('poolball2Ared'),
	sprites.pooltable_ball2a, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball3Ared = doodad(n('poolball3Ared'),
	sprites.pooltable_ball3a, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball4Ared = doodad(n('poolball4Ared'),
	sprites.pooltable_ball4a, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball1Bred = doodad(n('poolball1Bred'),
	sprites.pooltable_ball1b, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball2Bred = doodad(n('poolball2Bred'),
	sprites.pooltable_ball2b, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball3Bred = doodad(n('poolball3Bred'),
	sprites.pooltable_ball3b, poolballX, poolballY, 7, mixOrder(1), poolballHold);
export const poolball4Bred = doodad(n('poolball4Bred'),
	sprites.pooltable_ball4b, poolballX, poolballY, 7, mixOrder(1), poolballHold);

export const poolball1Ablue = doodad(n('poolball1Ablue'),
	sprites.pooltable_ball1a, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball2Ablue = doodad(n('poolball2Ablue'),
	sprites.pooltable_ball2a, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball3Ablue = doodad(n('poolball3Ablue'),
	sprites.pooltable_ball3a, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball4Ablue = doodad(n('poolball4Ablue'),
	sprites.pooltable_ball4a, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball1Bblue = doodad(n('poolball1Bblue'),
	sprites.pooltable_ball1b, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball2Bblue = doodad(n('poolball2Bblue'),
	sprites.pooltable_ball2b, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball3Bblue = doodad(n('poolball3Bblue'),
	sprites.pooltable_ball3b, poolballX, poolballY, 8, mixOrder(1), poolballHold);
export const poolball4Bblue = doodad(n('poolball4Bblue'),
	sprites.pooltable_ball4b, poolballX, poolballY, 8, mixOrder(1), poolballHold);

export const dartswall1 = doodad(n('dartswall1'), sprites.saloon_darts1, 32, 60, 0);
export const pooltable = doodad(n('pooltable'), sprites.pooltable_pool, 60, 13, 0,
	mixColliderRect(-65, 4, 126, 58), mixFlags(EntityFlags.StaticY));

export const saloonsofaFront1 = doodad(n('saloonsofaFront1'),
	sprites.sofa$sofaseat_sofaseat1, 18, 28, 0, mixColliderRect(-25, -5, 85, 10, true),
	mixFlags(EntityFlags.StaticY));
export const saloonsofaFront2 = doodad(n('saloonsofaFront2'),
	sprites.sofa$sofaseat_sofaseat2, 18, 39, 0, mixColliderRect(-25, -15, 85, 15, true),
	mixFlags(EntityFlags.StaticY));
export const saloonsofaBack = doodad(n('saloonsofaBack'),
	sprites.sofa$sofaseat_sofaseat3, 18, 45, 0,
	mixColliderRect(-25, -15, 85, 28, true), mixFlags(EntityFlags.StaticY));

export const saloonSofaLeft = doodad(n('saloonSofaLeft'),
	sprites.sofa$sofaseat_sofaseatBack, 6, 90, 0,
	mixChildrenDraw([
		{ mixins: [ mixDraw(sprites.sofa$sofaseat_sofaseatLeft, 21, 3)], offset: { x: -15, y: -52}},
	]),
	mixColliderRect(-26, -6, 48, 111),
	mixColliderRect(-10, -62, 20, 64, true), mixFlags(EntityFlags.StaticY)
);
export const saloonSofaRight = doodad(n('saloonSofaRight'),
	sprites.sofa$sofaseat_sofaseatBack, 6, 90, 0,
	mixChildrenDraw([
		{ mixins: [ mixDraw(sprites.sofa$sofaseat_sofaseatRight, 22, 3)], offset: { x: 15, y: -52}},
	]),
	mixColliderRect(-26, -6, 48, 111),
	mixColliderRect(-10, -62, 20, 64, true), mixFlags(EntityFlags.StaticY)
);

export const saloonBarrel = doodad(n('saloonBarrel'), sprites.saloon_barrel, 0, 40, 0,
	mixInteract(0, -31, 25, 26, 5));

export const salooninteractible = registerMix(n('salooninteractible'),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-9, -15, 18, 16, 3));

//jukebox

const jukeboxCollider = mixColliderRect(-18, -5, 38, 12);
const jukeboxDX = 17;
const jukeboxDY = 55;
const jukeboxSprites = sprites.jukeboxanimated;


const jukeboxUnlitSprite: PaletteRenderable = {
	color: jukeboxSprites.frames[0],
	shadow: jukeboxSprites.shadow,
	palettes: [jukeboxSprites.palette],
};

const jukeboxSpriteOn: AnimatedRenderable = {
	frames: jukeboxSprites.frames.slice(1),
	shadow: jukeboxSprites.shadow,
	palette: jukeboxSprites.palette,
};

export const jukeboxOff = doodad(n('jukebox-off'), jukeboxUnlitSprite, jukeboxDX, jukeboxDY, 0,
	jukeboxCollider);

export const jukeboxOn = registerMix(n('jukebox-on'),
	mixAnimation(jukeboxSpriteOn, 8, jukeboxDX, jukeboxDY),
	jukeboxCollider,
	mixLight(0x26846466, 0, 25, 200, 255));

