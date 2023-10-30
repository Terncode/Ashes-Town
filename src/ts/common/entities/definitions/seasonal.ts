import * as sprites from '../../../generated/sprites';
import { WHITE } from '../../colors';
import { AnimatedRenderable, EntityFlags } from '../../interfaces/interfaces';
import { AnimatedRenderable1, mixAnimation, mixColliderRounded, mixFlags, mixInteract, mixLight, mixLightSprite, mixOrder, mixPickable } from '../mixins';
import { jackLanternCollider, jackoLanternPickable, jackoLightColor } from '../quickMix';
import { doodad, n, decal, registerMix, collectable } from '../register';

const snowponyCollider = mixColliderRounded(-12, -4, 25, 7, 2);
export const snowpony1 = doodad(n('snowpony-1'), sprites.snowpony_1, 13, 36, 0, snowponyCollider);
export const snowpony2 = doodad(n('snowpony-2'), sprites.snowpony_2, 16, 40, 0, snowponyCollider);
export const snowpony3 = doodad(n('snowpony-3'), sprites.snowpony_3, 20, 45, 0, snowponyCollider);
export const snowpony4 = doodad(n('snowpony-4'), sprites.snowpony_4, 20, 45, 0, snowponyCollider);
export const snowpony5 = doodad(n('snowpony-5'), sprites.snowpony_5, 20, 45, 0, snowponyCollider);
export const snowpony6 = doodad(n('snowpony-6'), sprites.snowpony_6, 12, 36, 0, snowponyCollider);
export const snowpony7 = doodad(n('snowpony-7'), sprites.snowpony_7, 12, 36, 0, snowponyCollider);
export const snowpony8 = doodad(n('snowpony-8'), sprites.snowpony_8, 12, 27, 0, snowponyCollider);
export const snowpony9 = doodad(n('snowpony-9'), sprites.snowpony_9, 12, 31, 0, snowponyCollider);
export const mistletoe = doodad(n('mistletoe'), sprites.mistletoe, 5, 65);
export const holly = doodad(n('holly'), sprites.holly, 5, 25, 0, mixOrder(2));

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
];

export const snowPileTinier = decal(n('snowpile-tinier'), sprites.snowpile_tinier);
export const snowPileTiny = decal(n('snowpile-tiny'), sprites.snowpile_tiny);
export const snowPileSmall = doodad(n('snowpile-small'), sprites.snowpile_small, 22, 15, 0,
	mixColliderRounded(-15, -4, 31, 7, 2, false));
export const snowPileMedium = doodad(n('snowpile-medium'), sprites.snowpile_medium, 33, 20, 0,
	mixColliderRounded(-23, -4, 46, 12, 4, false));
export const snowPileBig = doodad(n('snowpile-big'), sprites.snowpile_big, 43, 28, 0,
	mixColliderRounded(-39, -2, 78, 16, 6, false));

export const jacko75 = doodad(n('jacko75'), sprites.pumpkin_on, 11, 75, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 75), mixOrder(2), mixLight(jackoLightColor, 0, 60, 256, 192));
export const jacko78 = doodad(n('jacko78'), sprites.pumpkin_on, 11, 78, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 78), mixOrder(2), mixLight(jackoLightColor, 0, 63, 256, 192));
export const jacko65 = doodad(n('jacko65'), sprites.pumpkin_on, 11, 65, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 65), mixOrder(2), mixLight(jackoLightColor, 0, 50, 256, 192));
export const jacko27 = doodad(n('jacko27'), sprites.pumpkin_on, 11, 27, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 27), mixOrder(2), mixLight(jackoLightColor, 0, 12, 256, 192));
export const jacko62 = doodad(n('jacko62'), sprites.pumpkin_on, 11, 62, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 62), mixOrder(2), mixLight(jackoLightColor, 0, 47, 256, 192));
export const jacko32 = doodad(n('jacko32'), sprites.pumpkin_on, 11, 32, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 32), mixOrder(2), mixLight(jackoLightColor, 0, 17, 256, 192));
export const jacko90 = doodad(n('jacko90'), sprites.pumpkin_on, 11, 90, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 90), mixOrder(2), mixLight(jackoLightColor, 0, 75, 256, 192));
export const jacko47 = doodad(n('jacko47'), sprites.pumpkin_on, 11, 47, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 47), mixOrder(2), mixLight(jackoLightColor, 0, 32, 256, 192));
export const jacko54 = doodad(n('jacko54'), sprites.pumpkin_on, 11, 54, 0, mixLightSprite(sprites.pumpkin_light, WHITE, 11, 54), mixOrder(2), mixLight(jackoLightColor, 0, 39, 256, 192));

export const snowElevator1 = doodad(n('snowElevator1'), sprites.snow_1, 0, 125, 0, mixOrder(3));
export const snowElevator2 = doodad(n('snowElevator2'), sprites.snow_3, 0, 76, 0, mixOrder(3));
export const snowTower1 = doodad(n('snowTower1'), sprites.snow_1, 0, 93, 0, mixOrder(3));
export const snowTower2 = doodad(n('snowTower2'), sprites.snow_3, 0, 63, 0, mixOrder(3));
export const snowTower3 = doodad(n('snowTower3'), sprites.snow_5, 0, 116, 0, mixOrder(3));
export const snowTower4 = doodad(n('snowTower4'), sprites.snow_4, 0, 89, 0, mixOrder(3));
export const snowBenchtable1 = doodad(n('snowBenchtable1'), sprites.snow_1, 0, 42, 0, mixOrder(3));
export const snowBenchtable2 = doodad(n('snowBenchtable2'), sprites.snow_3, 0, 14, 0, mixOrder(3));
export const snowSaloon1 = doodad(n('snowSaloon1'), sprites.snow_5, 0, 164, 0, mixOrder(3));
export const snowSaloon2 = doodad(n('snowSaloon2'), sprites.snow_3, 0, 98, 0, mixOrder(3));
export const snowSaloon3 = doodad(n('snowSaloon3'), sprites.snow_4, 0, 136, 0, mixOrder(3));
export const snowGuardpost1 = doodad(n('snowGuardpost1'), sprites.snow_5, 0, 115, 0, mixOrder(2));
export const snowGuardpost2 = doodad(n('snowGuardpost2'), sprites.snow_6, 0, 91, 0, mixOrder(2));
export const snowRoadblock = doodad(n('snowRoadblock'), sprites.snow_2, 0, 17, 0, mixOrder(1));
export const snowBarrel = doodad(n('snowBarrel'), sprites.snow_6, 9, 39, 0, mixOrder(1));
export const snowBench = doodad(n('snowBench'), sprites.snow_6, 0, 4, 0, mixOrder(1));
export const snowRock = doodad(n('snowRock'), sprites.snow_6, 8, 19, 0, mixOrder(1));
export const snowGraveyard1 = doodad(n('snowGraveyard1'), sprites.snow_7, 0, 71, 0, mixOrder(2));
export const snowGraveyard2 = doodad(n('snowGraveyard2'), sprites.snow_8, 0, 66, 0, mixOrder(2));
export const snowGraveyard3 = doodad(n('snowGraveyard3'), sprites.snow_9, -2, 68, 0, mixOrder(2));
export const snowTomb = doodad(n('snowTomb'), sprites.snow_9, 7, 21, 0, mixOrder(2));
export const snowStump = doodad(n('snowStump'), sprites.snow_9, 0, 13, 0, mixOrder(2));

export const snowpatch1 = doodad(n('snowpatch1'), sprites.snowpatch_1, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch2 = doodad(n('snowpatch2'), sprites.snowpatch_2, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch3 = doodad(n('snowpatch3'), sprites.snowpatch_3, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch4a = doodad(n('snowpatch4a'), sprites.snowpatch_4a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch4b = doodad(n('snowpatch4b'), sprites.snowpatch_4b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch5 = doodad(n('snowpatch5'), sprites.snowpatch_5, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch6a = doodad(n('snowpatch6a'), sprites.snowpatch_6a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch6b = doodad(n('snowpatch6b'), sprites.snowpatch_6b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch7a = doodad(n('snowpatch7a'), sprites.snowpatch_7a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch7b = doodad(n('snowpatch7b'), sprites.snowpatch_7b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch7c = doodad(n('snowpatch7c'), sprites.snowpatch_7c, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch8a = doodad(n('snowpatch8a'), sprites.snowpatch_8a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch8b = doodad(n('snowpatch8b'), sprites.snowpatch_8b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch9a = doodad(n('snowpatch9a'), sprites.snowpatch_9a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch9b = doodad(n('snowpatch9b'), sprites.snowpatch_9b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch10a = doodad(n('snowpatch10a'), sprites.snowpatch_10a, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch10b = doodad(n('snowpatch10b'), sprites.snowpatch_10b, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));
export const snowpatch10c = doodad(n('snowpatch10c'), sprites.snowpatch_10c, 0, -6, 0, mixOrder(-1), mixFlags(EntityFlags.StaticY));


export const halloweenSan = doodad(n('halloweenSan'), sprites.halloween_san, 8, 63, 0, mixColliderRounded(-10, -5, 22, 8, 3, false));
export const halloweenTrick = doodad(n('halloweenTrick'), sprites.halloween_trick, 4, 12, 0, mixOrder(1));

export const halloweenGhoul = registerMix(n('halloweenGhoul'), mixAnimation(sprites.halloween_ghoul, 6, 18, 57, {lightSprite: sprites.ghoul_light}), mixLight(0xff62e0ff, 7, 35, 76, 75), mixOrder(1));
export const halloweenWindow = registerMix(n('halloweenWindow'), mixAnimation(sprites.halloween_windowspook, 12, 7, 46, { repeat: false, lightSprite: sprites.windowspook_light }), mixOrder(3));
export const halloweenWindow2 = registerMix(n('halloweenWindow2'), mixAnimation(sprites.halloween_windowspook, 12, 7, 50, { repeat: false, lightSprite: sprites.windowspook_light }), mixOrder(3));
export const halloweenNoteAccident = doodad(n('halloweenNoteAccident'), sprites.halloween2_note, 5, 30, 0, mixInteract(-8, -31, 16, 18, 1), mixOrder(2));


const xmasTreeTinyCollider = mixColliderRounded(-15, -5, 27, 13, 5);
export const xmasTreeTiny1 = doodad(n('xmasTreeTiny1'), sprites.xmasTreeTiny_1, 11, 40, 0, xmasTreeTinyCollider);
export const xmasTreeTiny2 = doodad(n('xmasTreeTiny2'), sprites.xmasTreeTiny_1, 11, 40, 1, xmasTreeTinyCollider);
export const xmasTreeTiny3 = doodad(n('xmasTreeTiny3'), sprites.xmasTreeTiny_1, 11, 40, 2, xmasTreeTinyCollider);
export const xmasDeadRanger = doodad(n('xmasDeadRanger'), sprites.xmas_deadguy, 49, 32, 0, mixFlags(EntityFlags.StaticY), mixColliderRounded(-52, -8, 61, 16, 5));

export const xmasPingPongGifts = doodad(n('xmasPingPongGifts'), sprites.xmas_PingPongGifts, 20, 17, 0,
	mixInteract(-23, -9, 48, 57, 2),
	mixFlags(EntityFlags.Interactive), mixOrder(1),
	mixLightSprite(sprites.light_xmas_PingPongGifts, WHITE, 20, 17));
export const xmasPingPongGiftsSign = doodad(n('xmasPingPongGiftsSign'), sprites.xmas_PingPongGiftsSign, 8, 42, 0,
	mixLightSprite(sprites.light_xmas_PingPongGiftsSign, WHITE, 8, 42));


export const jackoLanternOff = collectable(
	n('halo-jacko-lantern-off'), sprites.halloween_skeleoff, 0, jackoLanternPickable, jackLanternCollider);

export const jackoLanternOn = collectable(
	n('halo-jacko-lantern-on'), sprites.halloween_skeleon, 0, jackoLanternPickable, jackLanternCollider,
	mixLight(jackoLightColor, 0, 0, 192, 144),
	mixLightSprite(sprites.light_skeleon, 0xff7373ff, 6, 10));

export const jackoLantern = collectable(
	n('halo-jacko-lantern'), sprites.halloween_skeleon, 0, jackoLanternPickable, jackLanternCollider,
	mixLight(jackoLightColor, 0, 0, 192, 144),
	mixLightSprite(sprites.light_skeleon, 0xff7373ff, 6, 10),
	mixFlags(EntityFlags.OnOff));


export const baseballbatxmas = doodad(n('xmasbaseballbat'), sprites.wepmelxmas_baseballbat1, 0, 0, 0, mixPickable(14, 40));
export const xmascandystick1 = doodad(n('xmascandystick1'), sprites.wepmelxmas_candystick1, 0, 0, 0, mixPickable(17, 41));
export const xmascandystick2 = doodad(n('xmascandystick2'), sprites.wepmelxmas_candystick2, 0, 0, 0, mixPickable(17, 41));
export const xmasgolfclub = doodad(n('xmasgolfclub'), sprites.wepmelxmas_golfclub, 0, 0, 0, mixPickable(10, 38));
export const xmashockeystick = doodad(n('xmashockeystick'), sprites.wepmelxmas_hockeystick, 0, 0, 0, mixPickable(9, 36), mixLightSprite(sprites.light_xmas_hockeystick, WHITE, 0, 0));

export const newYearBanner = doodad(n('newYearBanner'), sprites.banners_newyear, 66, 66, 0, mixOrder(3));
export const newYearBannerSaloon = doodad(n('newYearBannerSaloon'), sprites.banners_newyear, 66, 53, 0, mixOrder(3));

export const halloweenBannerBats = doodad(n('halloweenBannerBats'), sprites.banners_haloBats, 66, 53, 0, mixOrder(3));
export const halloweenBannerBatsTall = doodad(n('halloweenBannerBatsTall'), sprites.banners_haloBats, 66, 66, 0, mixOrder(3));
export const halloweenBannerBloodwings = doodad(n('halloweenBannerBloodwings'), sprites.banners_haloBloodwings, 66, 53, 0, mixOrder(3));
export const halloweenBannerBloodwingsTall = doodad(n('halloweenBannerBloodwingsTall'), sprites.banners_haloBloodwings, 66, 66, 0, mixOrder(3));
export const halloweenBannerBloodwingsLow = doodad(n('halloweenBannerBloodwingsLow'), sprites.banners_haloBloodwings, 66, 48, 0, mixOrder(3));
export const halloweenBannerJackos = doodad(n('halloweenBannerJackos'), sprites.banners_haloJackos, 66, 53, 0, mixOrder(3));
export const halloweenBannerJackosTall = doodad(n('halloweenBannerJackosTall'), sprites.banners_haloJackos, 66, 66, 0, mixOrder(3));
export const halloweenBannerJackosLow = doodad(n('halloweenBannerJackosLow'), sprites.banners_haloJackos, 66, 20, 0, mixOrder(3));

// pumpkins

const pumpkinOffOnSprites: AnimatedRenderable = {frames: [sprites.pumpkin_off.color, sprites.pumpkin_on.color],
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
		animations: [animatedskeletonLying, animatedskeletonLie, animatedskeletonWake, animatedskeletonTurn]
	}
	), 	mixColliderRounded(-7, 2, 46, 8, 5));
