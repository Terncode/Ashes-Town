import * as sprites from '../../../generated/sprites';
import { WHITE } from '../../colors';
import { AnimatedRenderable, EntityFlags } from '../../interfaces/interfaces';
import { AnimatedRenderable1, mixAnimation, mixColliderRounded, mixFlags,
	mixInteract, mixLight, mixLightSprite, mixOrder, mixPickable } from '../mixins';
import { jackLanternCollider, jackoLanternPickable, jackoLightColor } from '../quickMix';
import { doodad, n, decal, registerMix, collectable } from '../register';
import { withAlphaFloat } from '../../color';
import { repeat } from '../../utils';


export const snowpony1 = doodad(n('snowpony-1'), sprites.snowpony_1, 14, 36, 0, mixColliderRounded(-12, -1, 25, 7, 2));
export const snowpony2 = doodad(n('snowpony-2'), sprites.snowpony_2, 17, 37, 0, mixColliderRounded(-12, -4, 25, 7, 2));
export const snowpony3 = doodad(n('snowpony-3'), sprites.snowpony_3, 18, 42, 0, mixColliderRounded(-12, -4, 25, 7, 2));
export const snowpony3alt = doodad(n('snowpony-3-alt'), sprites.snowpony_3, 18, -96, 0);
export const snowpony4 = doodad(n('snowpony-4'), sprites.snowpony_4, 16, 40, 0, mixColliderRounded(-13, -5, 28, 7, 2));
export const snowpony4alt = doodad(n('snowpony-4-alt'), sprites.snowpony_4, 16, -96, 0);
export const snowpony5 = doodad(n('snowpony-5'), sprites.snowpony_5, 17, 40, 0, mixColliderRounded(-15, -4, 28, 7, 2));
export const snowpony6 = doodad(n('snowpony-6'), sprites.snowpony_6, 14, 39, 0, mixColliderRounded(-12, -6, 25, 7, 2));
export const snowpony7 = doodad(n('snowpony-7'), sprites.snowpony_7, 16, 42, 0, mixColliderRounded(-12, -5, 25, 7, 2));
export const snowpony8 = doodad(n('snowpony-8'), sprites.snowpony_8, 14, 27, 0, mixColliderRounded(-11, -5, 25, 7, 2));
export const snowpony9 = doodad(n('snowpony-9'), sprites.snowpony_9, 14, 26, 0, mixColliderRounded(-9, -4, 25, 7, 2));
export const snowpony10 = doodad(n('snowpony10'), sprites.snowpony_10, 17, 45, 0, mixColliderRounded(-10, -3, 25, 7, 2));
export const snowpony11 = doodad(n('snowpony11'), sprites.snowpony_11, 14, 38, 0, mixColliderRounded(-11, -2, 25, 7, 2));
export const snowpony12 = doodad(n('snowpony12'), sprites.snowpony_12, 14, 21, 0, mixColliderRounded(-9, -2, 25, 7, 2));
export const snowpony13 = doodad(n('snowpony13'), sprites.snowponyAlt_13, 18, 67, 0, mixColliderRounded(-12, -1, 25, 7, 2));
export const snowpony14 = doodad(n('snowpony14'), sprites.snowpony_14, 14, 43, 0, mixColliderRounded(-9, -5, 25, 7, 2));
export const snowpony15 = doodad(n('snowpony15'), sprites.snowpony_15, 16, 36, 0, mixColliderRounded(-13, -5, 25, 7, 2));
export const snowpony16 = doodad(n('snowpony16'), sprites.snowpony_16, 16, 35, 0, mixColliderRounded(-12, -3, 25, 7, 2));
export const snowpony17 = doodad(n('snowpony17'), sprites.snowpony_17, 16, 35, 0, mixColliderRounded(-12, -3, 25, 7, 2));
export const snowpony18 = doodad(n('snowpony18'), sprites.snowpony_18, 16, 25, 0, mixColliderRounded(-12, -5, 25, 7, 2));
export const snowpony19 = doodad(n('snowpony19'), sprites.snowpony_19, 14, 26, 0, mixColliderRounded(-12, -5, 25, 7, 2));
export const snowpony20 = doodad(n('snowpony20'), sprites.snowpony_20, 14, 25, 0, mixColliderRounded(-12, -5, 25, 7, 2));
export const snowpony21 = doodad(n('snowpony21'), sprites.snowpony_21, 14, 19, 0, mixColliderRounded(-13, -5, 25, 7, 2));
export const snowpony22 = doodad(n('snowpony22'), sprites.snowponyAlt_22, 14, 36, 0, mixColliderRounded(-13, -5, 25, 7, 2));

export const snowponies = [
	snowpony1,
	snowpony2,
	snowpony3,
	snowpony4,
	snowpony5,
	snowpony6,
	snowpony7,
	snowpony8,
	snowpony9,
	snowpony10,
	snowpony11,
	snowpony12,
	snowpony13,
	snowpony14,
	snowpony15,
	snowpony16,
	snowpony17,
	snowpony18,
	snowpony19,
	snowpony20,
	snowpony21,
	snowpony22,
];

export const snowponyDevSockz = doodad(n('snowponyDev-sockz'), sprites.snowponyDev_1, 12, 40, 0, mixColliderRounded(-9, -2, 25, 7, 2));
export const snowponyDevGhastly = doodad(n('snowponyDev-ghastly'), sprites.snowponyDev_2, 16, 40, 0, mixColliderRounded(-12, -5, 25, 7, 2));
export const snowponyDevCrackers = doodad(n('snowponyDev-crackers'), sprites.snowponyDev_3, 16, 42, 0, mixColliderRounded(-12, -7, 25, 7, 2));
export const snowponyDevNic = doodad(n('snowponyDev-nic'), sprites.snowponyDev_4, 17, 36, 0, mixColliderRounded(-12, -1, 25, 7, 2));
export const snowponyDevNightly = doodad(n('snowponyDev-nightly'), sprites.snowponyDev_5, 16, 36, 0, mixColliderRounded(-12, 6, 25, 7, 2));
export const snowponyDevStripes = doodad(n('snowponyDev-stripes'), sprites.snowponyDev_6, 17, 36, 0, mixColliderRounded(-12, 2, 25, 7, 2));
export const snowponyDevLuka = doodad(n('snowponyDev-luka'), sprites.snowponyDev_7, 15, 36, 0, mixColliderRounded(-12, -14, 25, 7, 2));
export const snowponyDevSoa = doodad(n('snowponyDev-soa'), sprites.snowponyDev_8, 14, 36, 0, mixColliderRounded(-12, -10, 25, 7, 2));
export const snowponyDevTern = doodad(n('snowponyDev-terncode'), sprites.snowponyDev_9, 16, 36, 0, mixColliderRounded(-12, -9, 25, 7, 2));

export const mistletoe = doodad(n('mistletoe'), sprites.mistletoe, 5, 65);
export const holly = doodad(n('holly'), sprites.holly, 5, 25, 0, mixOrder(2));

export const snowPileTinier = decal(n('snowpile-tinier'), sprites.snowpile_tinier);
export const snowPileTiny = decal(n('snowpile-tiny'), sprites.snowpile_tiny);
export const snowPileSmall = doodad(n('snowpile-small'), sprites.snowpile_small, 25, 18, 0,
	mixColliderRounded(-18, -4, 36, 14, 6, false));
export const snowPileMedium = doodad(n('snowpile-medium'), sprites.snowpile_medium, 42, 20, 0,
	mixColliderRounded(-35, -2, 66, 23, 7, false));
export const snowPileBig = doodad(n('snowpile-big'), sprites.snowpile_big, 55, 28, 0,
	mixColliderRounded(-42, -4, 80, 31, 7, true));

export const snowPileSmall2 = doodad(n('snowpile-small2'), sprites.snowpile_small2, 15, 7, 0);
export const snowPileSmall3 = doodad(n('snowpile-small3'), sprites.snowpile_small3, 10, 5, 0);

export const snowPilePacked = doodad(n('snowpile-packed'), sprites.snowpile_packed, 45, 18, 0,
	mixColliderRounded(-32, -2, 60, 23, 7, false));

export const jackoOnNoCollider = doodad(n('jackoOnNoCollider'), sprites.pumpkin_on, 11, 15, 0,
	mixLightSprite(sprites.pumpkin_light, WHITE, 11, 15),
	mixOrder(2),
	mixLight(jackoLightColor, 0, 0, 256, 192));

export const snow1 = doodad(n('snow1'), sprites.snow_1, 16, 9, 0, mixOrder(5));
export const snow2 = doodad(n('snow2'), sprites.snow_2, 23, 11, 0, mixOrder(5));
export const snow3 = doodad(n('snow3'), sprites.snow_3, 21, 8, 0, mixOrder(5));
export const snow4 = doodad(n('snow4'), sprites.snow_4, 10, 7, 0, mixOrder(5));
export const snow5 = doodad(n('snow5'), sprites.snow_5, 7, 7, 0, mixOrder(5));
export const snow6 = doodad(n('snow6'), sprites.snow_6, 6, 4, 0, mixOrder(5));
export const snow7 = doodad(n('snow7'), sprites.snow_7, 6, 4, 0, mixOrder(5));
export const snow1Tall = doodad(n('snow1Tall'), sprites.snow_1, 16, 69, 0, mixOrder(5));
export const snow1TallAlt = doodad(n('snow1TallAlt'), sprites.snow_1, 16, 12, 0, mixOrder(5));
export const snow2Tall = doodad(n('snow2Tall'), sprites.snow_2, 23, 71, 0, mixOrder(5));
export const snow3Tall = doodad(n('snow3Tall'), sprites.snow_3, 21, 68, 0, mixOrder(5));
export const snow4Tall = doodad(n('snow4Tall'), sprites.snow_4, 10, 67, 0, mixOrder(5));
export const snow4TallAlt = doodad(n('snow4TallAlt'), sprites.snow_4, 10, 6, 0, mixOrder(5));
export const snow5Tall = doodad(n('snow5Tall'), sprites.snow_5, 7, 67, 0, mixOrder(5));
export const snow6Tall = doodad(n('snow6Tall'), sprites.snow_6, 6, 64, 0, mixOrder(5));
export const snow7Tall = doodad(n('snow7Tall'), sprites.snow_7, 6, 64, 0, mixOrder(5));
export const snow7TallAlt = doodad(n('snow7TallAlt'), sprites.snow_7, 6, 4, 0, mixOrder(5));

export const snowHanged = doodad(n('snowHanged'), sprites.snow_hanged, 6, 64, 0, mixOrder(5));

export const snowBorder1 = doodad(n('snowBorder1'), sprites.snow_border1, 12, 6, 0, mixOrder(5));
export const snowBorder2 = doodad(n('snowBorder2'), sprites.snow_border2, 10, 6, 0, mixOrder(5));
export const snowBorderTall1 = doodad(n('snowBorderTall1'), sprites.snow_border1, 12, 66, 0,
	mixOrder(5));
export const snowBorderTall2 = doodad(n('snowBorderTall2'), sprites.snow_border2, 10, 66, 0,
	mixOrder(5));

export const snowpatch1 = doodad(n('snowpatch1'), sprites.snowpatch_1, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch2 = doodad(n('snowpatch2'), sprites.snowpatch_2, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch3 = doodad(n('snowpatch3'), sprites.snowpatch_3, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch4a = doodad(n('snowpatch4a'), sprites.snowpatch_4a, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch4b = doodad(n('snowpatch4b'), sprites.snowpatch_4b, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch5 = doodad(n('snowpatch5'), sprites.snowpatch_5, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch6a = doodad(n('snowpatch6a'), sprites.snowpatch_6a, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch6b = doodad(n('snowpatch6b'), sprites.snowpatch_6b, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch7a = doodad(n('snowpatch7a'), sprites.snowpatch_7a, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch7b = doodad(n('snowpatch7b'), sprites.snowpatch_7b, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch7c = doodad(n('snowpatch7c'), sprites.snowpatch_7c, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch8a = doodad(n('snowpatch8a'), sprites.snowpatch_8a, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch8b = doodad(n('snowpatch8b'), sprites.snowpatch_8b, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch9a = doodad(n('snowpatch9a'), sprites.snowpatch_9a, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch9b = doodad(n('snowpatch9b'), sprites.snowpatch_9b, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch10a = doodad(n('snowpatch10a'), sprites.snowpatch_10a, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch10b = doodad(n('snowpatch10b'), sprites.snowpatch_10b, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch10c = doodad(n('snowpatch10c'), sprites.snowpatch_10c, 0, -6, 0,
	mixOrder(-1), mixFlags(EntityFlags.StaticY));

//snowballs
export const snowballSmall = doodad(n('snowballSmall'), sprites.snowball_small, 6, 0, 0);
export const snowballSmall2 = doodad(n('snowballSmall2'), sprites.snowball_small2, 6, 0, 0);
export const snowballSmall3 = doodad(n('snowballSmall3'), sprites.snowball_small3, 6, 0, 0);

export const snowballMedium = doodad(n('snowballMedium'), sprites.snowball_medium, 14, 15, 0, mixColliderRounded(-14, 5, 28, 5, 3, false));

export const snowballBig = doodad(n('snowballBig'), sprites.snowball_big, 17, 25, 0, mixColliderRounded(-19, 2, 40, 10, 5, true));
export const snowballBig2 = doodad(n('snowballBig2'), sprites.snowball_big2, 18, 27, 0, mixColliderRounded(-19, 4, 40, 10, 5, true));

export const snowballPile = doodad(n('snowballPile'), sprites.snowball_smallballPile, 10, 5, 0,
	mixColliderRounded(-10, 5, 20, 5, 2, false),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-10, -5, 20, 10, 2));
export const snowballPile2 = doodad(n('snowballPile2'), sprites.snowball_smallballPile2, 10, 5, 0,
	mixColliderRounded(-10, 3, 20, 5, 2, false),
	mixFlags(EntityFlags.Interactive),
	mixInteract(-10, -5, 20, 10, 2));

export const snowballHeld = collectable(n('snowballHeld'),
	sprites.snowball_smallballHeld, 0, mixPickable(29, 46), mixFlags(EntityFlags.Usable));
export const snowballHeld2 = collectable(n('snowballHeld2'),
	sprites.snowball_smallballHeld2, 0, mixPickable(30, 45), mixFlags(EntityFlags.Usable));

//Hoof prints
export const playerSnowHoofPrints =  doodad(n('playerSnowHoofPrints'),
	sprites.snowhoofprints_1, 4, -4);
export const playerSnowHoofPrints2 = doodad(n('playerSnowHoofPrints2'),
	sprites.snowhoofprints_2, 4, -4);
export const playerSnowHoofPrints3 = doodad(n('playerSnowHoofPrints3'),
	sprites.snowhoofprints_3, 4, -4);
export const playerSnowHoofPrints4 = doodad(n('playerSnowHoofPrints4'),
	sprites.snowhoofprints_4, 4, -4);
export const playerSnowHoofPrints5 = doodad(n('playerSnowHoofPrints5'),
	sprites.snowhoofprints_5, 4, -4);
export const playerSnowHoofPrints6 = doodad(n('playerSnowHoofPrints6'),
	sprites.snowhoofprints_6, 4, -4);
export const playerSnowHoofPrints7 = doodad(n('playerSnowHoofPrints7'),
	sprites.snowhoofprints_7, 4, -4);

export const snowballFace = registerMix(n('snowballBreakFace'),
 	mixAnimation(sprites.snowballBreakFace, 4, 16, 0, { repeat: false }));

export const snowballGround = registerMix(n('snowballBreakGround'),
 	mixAnimation(sprites.snowballBreakGround, 4, 16, 0, { repeat: false }));

export const breathStand = registerMix(n('breathStand'),
 	mixAnimation(sprites.breathStand2, 16, 0, 0, { repeat: false }),
	mixPickable(17, 35));

export const breathWalk = registerMix(n('breathWalk'),
 	mixAnimation(sprites.breathWalk3, 16, 0, 0, { repeat: false }),
	mixPickable(28, 40));

export const snowHoofPrints = decal(n('snowHoofPrints'), sprites.snowhoofprints$decor_group1);
export const snowHoofPrints2 = decal(n('snowHoofPrints2'), sprites.snowhoofprints$decor_group2);
export const snowHoofPrints3 = decal(n('snowHoofPrints3'), sprites.snowhoofprints$decor_group3);

export const snowHoofPrintsBlood = decal(n('snowHoofPrintsBlood'), sprites.snowhoofprints$decor_blood1);
export const snowHoofPrintsBlood2 = decal(n('snowHoofPrintsBlood2'), sprites.snowhoofprints$decor_blood2);
export const snowHoofPrintsBlood3 = decal(n('snowHoofPrintsBlood3'), sprites.snowhoofprints$decor_blood3);
export const snowHoofPrintsBlood4 = decal(n('snowHoofPrintsBlood4'), sprites.snowhoofprints$decor_blood4);
export const snowHoofPrintsBlood5 = decal(n('snowHoofPrintsBlood5'), sprites.snowhoofprints$decor_blood5);
export const snowHoofPrintsBlood6 = decal(n('snowHoofPrintsBlood6'), sprites.snowhoofprints$decor_blood6);

//halloween stuff
export const halloweenSan = doodad(n('halloweenSan'),
	sprites.halloween_san, 8, 63, 0, mixColliderRounded(-10, -5, 22, 8, 3, false));
export const halloweenTrick = doodad(n('halloweenTrick'),
	sprites.halloween_trick, 4, 12, 0, mixOrder(1));

export const halloweenGhoul = registerMix(n('halloweenGhoul'),
	mixAnimation(sprites.halloween_ghoul, 6, 18, 57, {
		lightSprite: sprites.ghoul_light}), mixLight(0xff62e0ff, 7, 35, 76, 75), mixOrder(1));
export const halloweenWindow = registerMix(n('halloweenWindow'),
	mixAnimation(sprites.halloween_windowspook, 12, 7, 46, {
		repeat: false, lightSprite: sprites.windowspook_light }), mixOrder(3));
export const halloweenWindow2 = registerMix(n('halloweenWindow2'),
	mixAnimation(sprites.halloween_windowspook, 12, 7, 50, {
		repeat: false, lightSprite: sprites.windowspook_light }), mixOrder(3));
export const halloweenNoteAccident = doodad(n('halloweenNoteAccident'),
	sprites.halloween2_note, 5, 30, 0, mixInteract(-8, -31, 16, 18, 1), mixOrder(2));


const xmasTreeTinyCollider = mixColliderRounded(-11, -2, 21, 8, 3);
export const xmasTreeTiny1 = doodad(n('xmasTreeTiny1'), sprites.xmasTreeTiny_1, 11, 45, 0,
	xmasTreeTinyCollider);
export const xmasTreeTiny2 = doodad(n('xmasTreeTiny2'), sprites.xmasTreeTiny_1, 11, 45, 1,
	xmasTreeTinyCollider);
export const xmasTreeTiny3 = doodad(n('xmasTreeTiny3'), sprites.xmasTreeTiny_1, 11, 45, 2,
	xmasTreeTinyCollider);
export const xmasDeadRanger = doodad(n('xmasDeadRanger'), sprites.xmas_deadguy, 49, 32, 0,
	mixFlags(EntityFlags.StaticY), mixColliderRounded(-52, -8, 61, 16, 5));

export const xmasPingPongGifts = doodad(n('xmasPingPongGifts'),
	sprites.xmas_PingPongGifts, 20, 17, 0,
	mixInteract(-23, -9, 48, 57, 2),
	mixFlags(EntityFlags.Interactive), mixOrder(1),
	mixLightSprite(sprites.light_xmas_PingPongGifts, WHITE, 20, 17));
export const xmasPingPongGiftsSign = doodad(n('xmasPingPongGiftsSign'),
	sprites.xmas_PingPongGiftsSign, 8, 42, 0,
	mixLightSprite(sprites.light_xmas_PingPongGiftsSign, WHITE, 8, 42));


export const jackoLanternOff = collectable(
	n('halo-jacko-lantern-off'), sprites.halloween_skeleoff, 0,
	jackoLanternPickable, jackLanternCollider);

export const jackoLanternOn = collectable(
	n('halo-jacko-lantern-on'), sprites.halloween_skeleon, 0,
	jackoLanternPickable, jackLanternCollider,
	mixLight(jackoLightColor, 0, 0, 192, 144),
	mixLightSprite(sprites.light_skeleon, 0xff7373ff, 6, 10));

export const jackoLantern = collectable(
	n('halo-jacko-lantern'), sprites.halloween_skeleon, 0,
	jackoLanternPickable, jackLanternCollider,
	mixLight(jackoLightColor, 0, 0, 192, 144),
	mixLightSprite(sprites.light_skeleon, 0xff7373ff, 6, 10),
	mixFlags(EntityFlags.OnOff));


export const baseballbatxmas = doodad(n('xmasbaseballbat'),
	sprites.wepmelxmas_baseballbat1, 0, 0, 0, mixPickable(8, 39));
export const xmascandystick1 = doodad(n('xmascandystick1'),
	sprites.wepmelxmas_candystick1, 0, 0, 0, mixPickable(17, 41));
export const xmascandystick2 = doodad(n('xmascandystick2'),
	sprites.wepmelxmas_candystick2, 0, 0, 0, mixPickable(17, 41));
export const xmasgolfclub = doodad(n('xmasgolfclub'),
	sprites.wepmelxmas_golfclub, 0, 0, 0, mixPickable(10, 38));
export const xmashockeystick = doodad(n('xmashockeystick'),
	sprites.wepmelxmas_hockeystick, 0, 0, 0, mixPickable(9, 36),
	mixLightSprite(sprites.light_xmas_hockeystick, WHITE, 0, 0));

export const newYearBanner = doodad(n('newYearBanner'),
	sprites.banners_newyear, 66, 66, 0, mixOrder(3));
export const newYearBannerSaloon = doodad(n('newYearBannerSaloon'),
	sprites.banners_newyear, 66, 53, 0, mixOrder(3));

export const halloweenBannerBats = doodad(n('halloweenBannerBats'),
	sprites.banners_haloBats, 66, 53, 0, mixOrder(3));
export const halloweenBannerBatsTall = doodad(n('halloweenBannerBatsTall'),
	sprites.banners_haloBats, 66, 66, 0, mixOrder(3));
export const halloweenBannerBloodwings = doodad(n('halloweenBannerBloodwings'),
	sprites.banners_haloBloodwings, 66, 53, 0, mixOrder(3));
export const halloweenBannerBloodwingsTall = doodad(n('halloweenBannerBloodwingsTall'),
	sprites.banners_haloBloodwings, 66, 66, 0, mixOrder(3));
export const halloweenBannerBloodwingsLow = doodad(n('halloweenBannerBloodwingsLow'),
	sprites.banners_haloBloodwings, 66, 48, 0, mixOrder(3));
export const halloweenBannerJackos = doodad(n('halloweenBannerJackos'),
	sprites.banners_haloJackos, 66, 53, 0, mixOrder(3));
export const halloweenBannerJackosTall = doodad(n('halloweenBannerJackosTall'),
	sprites.banners_haloJackos, 66, 66, 0, mixOrder(3));
export const halloweenBannerJackosLow = doodad(n('halloweenBannerJackosLow'),
	sprites.banners_haloJackos, 66, 20, 0, mixOrder(3));

// pumpkins

const pumpkinOffOnSprites: AnimatedRenderable = {
	frames: [sprites.pumpkin_off.color, sprites.pumpkin_on.color],
	palette: sprites.pumpkin_on.palettes![0],
	shadow: sprites.pumpkin_on.shadow};
const pumpkinLightSprite: AnimatedRenderable1 = {frames: [undefined, sprites.pumpkin_light]};
const pumpkinCollider = mixColliderRounded(-11, -6, 22, 12, 5, false);
const pumpkinPickable = mixPickable(26, 50);
const pumpkinParts = [pumpkinCollider, pumpkinPickable];
const pumpkinDX = 11;
const pumpkinDY = 15;
const pumpkinAnimOff = [0];
const pumpkinAnimOn = [1];

export const pumpkin = doodad(n('pumpkin'), sprites.pumpkin_default, pumpkinDX, pumpkinDY, 0,
	...pumpkinParts);

export const jackoOff = doodad(n('jacko-off'), sprites.pumpkin_off, pumpkinDX, pumpkinDY, 0,
	...pumpkinParts);

export const jackoOn = doodad(n('jacko-on'), sprites.pumpkin_on, pumpkinDX, pumpkinDY, 0,
	...pumpkinParts,
	mixLight(jackoLightColor, 0, 0, 256, 192),
	mixLightSprite(sprites.pumpkin_light, WHITE, pumpkinDX, pumpkinDY));

export const jacko = registerMix(n('jacko'),
	mixAnimation(pumpkinOffOnSprites, 8, pumpkinDX, pumpkinDY, {
		lightSprite: pumpkinLightSprite,
		animations: [pumpkinAnimOff, pumpkinAnimOn],
	}),
	...pumpkinParts,
	mixLight(jackoLightColor, 0, 0, 256, 192),
	mixFlags(EntityFlags.OnOff));

/*export const jacko = doodad(n('jacko'), sprites.pumpkin_on, pumpkinDX, pumpkinDY, 0,
	...pumpkinParts,
	mixLight(jackoLightColor, 0, 0, 256, 192),
	mixLightSprite(sprites.pumpkin_light, WHITE, pumpkinDX, pumpkinDY),
	mixFlags(EntityFlags.OnOff));*/

//animated skeleton
export const enum AnimatedSkeletonAnimation {
	Lying = 0,
	Lie = 1,
	Wake = 2,
	Turn = 3,
}

const animatedskeletonLying = [0];
const animatedskeletonLie = [4, 3, 2, 1, 0];
const animatedskeletonWake = [0, 1, 2, 3, 4];
const animatedskeletonTurn = [5, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 6, 5 ];

export const haloAnimatedSkeleton = registerMix(n('halo-animatedskeleton'),
	mixAnimation(sprites.halo_skeleton, 12, 8, 23, {
		repeat: false,
		animations: [
			animatedskeletonLying, animatedskeletonLie,
			animatedskeletonWake, animatedskeletonTurn]
	}
	), 	mixColliderRounded(-7, 2, 46, 8, 5));

export const leaves1 = decal(n('leaves-1'), sprites.leaves_1);
export const leaves2 = decal(n('leaves-2'), sprites.leaves_2);
export const leaves3 = decal(n('leaves-3'), sprites.leaves_3);
export const leaves4 = decal(n('leaves-4'), sprites.leaves_4);
export const leaves5 = decal(n('leaves-5'), sprites.leaves_5);

//const smallLeafPileCollider = mixColliderRect(-12, -7, 25, 12);
//export const [leafpileSmallYellow, leafpileSmallOrange, leafpileSmallRed]
//	= doodadSet(n('leafpile-small'), sprites.leafpile_small, 18, 16, smallLeafPileCollider);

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

//ashesxmas
export const meshuraVertical = doodad(n('meshuraVertical'),
	sprites.newYears$meshura_vertical, 0, 65, 0, mixOrder(2));
export const meshuraVerticalEndRight = doodad(n('meshuraVerticalEndRight'),
	sprites.newYears$meshura_verticalEndRight, 0, 65, 0, mixOrder(2));
export const meshuraVerticalEndLeft = doodad(n('meshuraVerticalEndLeft'),
	sprites.newYears$meshura_verticalEndLeft, -29, 65, 0, mixOrder(2));
export const meshuraHorizontalLeft = doodad(n('meshuraHorizontalLeft'),
	sprites.newYears$meshura_horizontalLeft, 0, 65, 0, mixOrder(2));
export const meshuraHorizontalRight = doodad(n('meshuraHorizontalRight'),
	sprites.newYears$meshura_horizontalRight, 5, 65, 0, mixOrder(2));
export const meshuraCorner1 = doodad(n('meshuraCorner1'),
	sprites.newYears$meshura_corner1, 5, 69, 0, mixOrder(2));
export const meshuraCorner2 = doodad(n('meshuraCorner2'),
	sprites.newYears$meshura_corner2, 0, 69, 0, mixOrder(2));
export const meshuraCorner3 = doodad(n('meshuraCorner3'),
	sprites.newYears$meshura_corner3, 5, 65, 0, mixOrder(2));
export const meshuraCorner4 = doodad(n('meshuraCorner4'),
	sprites.newYears$meshura_corner4, 0, 65, 0, mixOrder(2));
export const meshuraSaloon = doodad(n('meshuraSaloon'),
	sprites.newYears$meshura_saloon, 0, 102, 0);
export const xmasMeshuraUtility1 = doodad(n('xmasMeshuraUtility1'),
	sprites.newYears$meshura$utility_utility2, 12, 30, 1,
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const xmasMeshuraUtility2 = doodad(n('xmasMeshuraUtility2'),
	sprites.newYears$meshura$utility_utility1, 12, 59, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const xmasMeshuraUtility3 = doodad(n('xmasMeshuraUtility3'),
	sprites.newYears$meshura$utility_utility2, 12, 85, 2,
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const xmasMeshuraUtility4 = doodad(n('xmasMeshuraUtility4'),
	sprites.newYears$meshura$utility_utility1, 12, 111, 1,
	mixFlags(EntityFlags.StaticY), mixOrder(3));
export const xmasMeshuraUtility5 = doodad(n('xmasMeshuraUtility5'),
	sprites.newYears$meshura$utility_utility2Fixed, 12, 137, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(5));
export const xmasMeshuraDetailed = doodad(n('xmasMeshuraDetailed'),
	sprites.newYears$meshura_detailed, 33, 19, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const xmasMeshuraDetailedLong = doodad(n('xmasMeshuraDetailedLong'),
	sprites.newYears$meshura_detailedLong, 96, 19, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1));
export const xmasMeshuraTrader1 = doodad(n('xmasMeshuraTrader1'),
	sprites.newYears$meshura_coppercaps1, 11, 60, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(3));
export const xmasMeshuraTrader2 = doodad(n('xmasMeshuraTrader2'),
	sprites.newYears$meshura_coppercaps2, 11, 60, 1,
	mixFlags(EntityFlags.StaticY), mixOrder(3));

export const xmasMeshuraSaloonEntrance = doodad(n('xmasMeshuraSaloonEntrance'),
	sprites.newYears$meshura_saloonEntrance, 31, 76, 1, mixFlags(EntityFlags.StaticY), mixOrder(3));
export const xmasMeshuraWall1 = doodad(n('xmasMeshuraWall1'),
	sprites.newYears$meshura_wall1, 0, 23, 1, mixFlags(EntityFlags.StaticY), mixOrder(3));
export const xmasMeshuraWall2 = doodad(n('xmasMeshuraWall2'),
	sprites.newYears$meshura_wall2, 0, 23, 1, mixFlags(EntityFlags.StaticY), mixOrder(3));

//used in sewers
export const gripPostHall2022 = doodad(n('gripPostHall2022'),
	sprites.deadRandom_grip2022, 16, 20, 0,
	mixLightSprite(sprites.light_grip2022, 0x3cfe43ff, 16, 20), mixOrder(1));
export const deathGripXmas = doodad(n('deathGripXmas'),
	sprites.xmashat, 3, 20, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));

export const deadHangedXmas = doodad(n('deadHangedXmas'),
	sprites.deadHanged_hangedXmas, -2, 190, 0,
	mixFlags(EntityFlags.StaticY), mixOrder(1),
	mixLightSprite(sprites.hangedwinterxmas_light, WHITE, -2, 190));

export const satana1 = doodad(n('satana1'), sprites.blood$halloween_satana1, 0, -6, 0);
export const satana2 = doodad(n('satana2'), sprites.blood$halloween_satana2, 0, -6, 0);
export const satana3 = doodad(n('satana3'), sprites.blood$halloween_satana3, 0, -6, 0);
export const satana4 = doodad(n('satana4'), sprites.blood$halloween_satana4, 0, -6, 0);
export const satana5 = doodad(n('satana5'), sprites.blood$halloween_satana5, 0, -6, 0);
export const satana6 = doodad(n('satana6'), sprites.blood$halloween_satana6, 0, -6, 0);
export const satana7 = doodad(n('satana7'), sprites.blood$halloween_satana7, 0, -6, 0);

export const satana1Lit = doodad(n('satana1Lit'), sprites.blood$halloween_satana1Lit, 0, -6, 0,
	mixLightSprite(sprites.light_satana1, WHITE, 0, -6));
export const satana2Lit = doodad(n('satana2Lit'), sprites.blood$halloween_satana2lit, 0, -6, 0,
	mixLightSprite(sprites.light_satana2, WHITE, 0, -6));
export const satana3Lit = doodad(n('satana3Lit'), sprites.blood$halloween_satana3lit, 0, -6, 0,
	mixLightSprite(sprites.light_satana3, WHITE, 0, -6));
export const satana4Lit = doodad(n('satana4Lit'), sprites.blood$halloween_satana4lit, 0, -6, 0,
	mixLightSprite(sprites.light_satana4, WHITE, 0, -6));
export const satana5Lit = doodad(n('satana5Lit'), sprites.blood$halloween_satana5lit, 0, -6, 0,
	mixLightSprite(sprites.light_satana5, WHITE, 0, -6));
export const satana6Lit = doodad(n('satana6Lit'), sprites.blood$halloween_satana6lit, 0, -6, 0,
	mixLightSprite(sprites.light_satana6, WHITE, 0, -6));
export const satana7Lit = doodad(n('satana7Lit'), sprites.blood$halloween_satana7lit, 0, -6, 0,
	mixLightSprite(sprites.light_satana7, WHITE, 0, -6));

export const bloodFan = doodad(n('bloodFan'),
	sprites.blood$halloween_fanblood, 0, 59, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const bloodSink = doodad(n('bloodSink'),
	sprites.blood$halloween_sinkblood, 1, 18, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const bloodStatue = doodad(n('bloodStatue'),
	sprites.blood$halloween_lunablood, 24, 93, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const bloodStatuelunaFountain = doodad(n('bloodStatuelunaFountain'),
	sprites.statueluna_circle, 64, 18, 1);
export const skeletonCart = doodad(n('skeletonCart'),
	sprites.halloween_skeletoncart, 19, 36, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));

const halloweenStatueDripFrames = [
	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 5, 6, 0];
export const bloodStatueDrip = registerMix(n('bloodStatueDrip'),
	mixAnimation(sprites.halloween_statueDrip, 10, 22, 64, {
		animations: [halloweenStatueDripFrames],
	}), mixOrder(2));
export const bloodPoster = doodad(n('bloodPoster'), sprites.blood$halloween_posterblood, 0, 62, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
export const bloodStableDoor = doodad(n('bloodStableDoor'), sprites.blood$halloween_stabledoorblood, 0, 16, 0, mixFlags(EntityFlags.StaticY), mixOrder(2));
