import * as sprites from '../../../generated/sprites';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixAnimation, mixColliderRect, mixColliderRounded, mixFlags, mixInteract, mixPickable } from '../mixins';
import { n, doodad, registerMix } from '../register';


const giftInteractive = mixInteract(-9, -15, 18, 20, 1.5);
const giftPickable = mixPickable(32, 53);
const giftOffsetX = 6;
const giftOffsetY = 15;
const giftCol = mixColliderRounded(-14, 4, 30, 10, 3, false);
const giftCol2 = mixColliderRounded(-14, 0, 30, 10, 3, false);
const giftCol3 = mixColliderRounded(-14, -5, 30, 15, 3, false);
const giftCol5 = mixColliderRounded(-14, 3, 30, 15, 3, false);
const giftColMed = mixColliderRounded(-8, 0, 16, 8, 3, false);

const giftFrames = [
	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	1, 2, 3, 4, 5, 6 ];

//Toys
export const gift1 = registerMix(n('gift-1'), giftInteractive, giftPickable, mixFlags(EntityFlags.Usable),
	mixAnimation(sprites.gift_anim_1, 16, giftOffsetX, giftOffsetY, {
		animations: [giftFrames],
		lightSprite: sprites.gift_small_light
	}));

export const gift1flip = registerMix(n('gift-1-flip'), giftInteractive, giftPickable, mixFlags(EntityFlags.Usable),
	mixAnimation(sprites.gift_anim_flip, 16, giftOffsetX, giftOffsetY, {
		animations: [giftFrames],
		lightSprite: sprites.gift_smallFlip_light
	}));

export const gift1Held = doodad(n('gift-1-held'), sprites.gift_small, giftOffsetX, giftOffsetY, 0,
	giftPickable, mixFlags(EntityFlags.Usable));

//Random item
export const gift2 = registerMix(n('gift-2'), giftInteractive, giftPickable, mixFlags(EntityFlags.Usable),
	mixAnimation(sprites.gift_anim2_1, 16, giftOffsetX, giftOffsetY, {
		animations: [giftFrames],
		lightSprite: sprites.gift_small_light
	}));

export const gift2flip = registerMix(n('gift-2-flip'), giftInteractive, giftPickable, mixFlags(EntityFlags.Usable),
	mixAnimation(sprites.gift_anim2_flip, 16, giftOffsetX, giftOffsetY, {
		animations: [giftFrames],
		lightSprite: sprites.gift_smallFlip_light
	}));

export const gift2Held = doodad(n('gift-2-held'), sprites.gift_small, giftOffsetX, giftOffsetY, 1,
	giftPickable, mixFlags(EntityFlags.Usable));

//Xmas weapons
export const gift3 = registerMix(n('gift-3'), giftInteractive, giftPickable, mixFlags(EntityFlags.Usable),
	mixAnimation(sprites.gift_anim3_1, 16, giftOffsetX, giftOffsetY, {
		animations: [giftFrames],
		lightSprite: sprites.gift_small_light
	}));

export const gift3flip = registerMix(n('gift-3-flip'), giftInteractive, giftPickable, mixFlags(EntityFlags.Usable),
	mixAnimation(sprites.gift_anim3_flip, 16, giftOffsetX, giftOffsetY, {
		animations: [giftFrames],
		lightSprite: sprites.gift_smallFlip_light
	}));

export const gift3Held = doodad(n('gift-3-held'), sprites.gift_small, giftOffsetX, giftOffsetY, 3,
	giftPickable, mixFlags(EntityFlags.Usable));

//Legacy item
export const gift5 = doodad(n('gift-5'), sprites.gift_smallAlt, giftOffsetX, giftOffsetY, 0,
	giftInteractive,
	giftPickable,
	mixFlags(EntityFlags.Usable));

export const gift5Held = doodad(n('gift-5-held'), sprites.gift_smallAlt, giftOffsetX, giftOffsetY, 0,
	giftInteractive,
	giftPickable,
	mixFlags(EntityFlags.Usable));

//Unused as inventory items at this time
export const gift4 = doodad(n('gift-4'), sprites.gift_small, giftOffsetX, giftOffsetY, 2,
	giftInteractive,
	giftPickable,
	mixFlags(EntityFlags.Usable));

export const gift4NoCol = doodad(n('gift-4-NoCol'), sprites.gift_small, 7, 12, 2);

export const gift6 = doodad(n('gift-6'), sprites.gift_smallAlt, giftOffsetX, giftOffsetY, 1,
	giftInteractive,
	giftPickable,
	mixFlags(EntityFlags.Usable));

//Medium gifts
export const giftMedium = doodad(n('giftMedium'), sprites.gift$giftsize_medium, 8, 14, 0, giftColMed);
export const giftMedium2 = doodad(n('giftMedium2'), sprites.gift$giftsize_medium, 8, 14, 1, giftColMed);
export const giftMedium3 = doodad(n('giftMedium3'), sprites.gift$giftsize_medium, 8, 14, 2, giftColMed);
export const giftMedium4 = doodad(n('giftMedium4'), sprites.gift$giftsize_medium, 8, 14, 3, giftColMed);

// gift piles
export const giftPileSign = doodad(n('giftpile-sign'), sprites.gift$giftpile_sign, 47, 39, 0, mixColliderRounded(-44, -21, 89, 55, 7));
export const giftPileTree = doodad(n('giftpile-tree'), sprites.gift$giftpile_tree, 42, 21, 0, mixColliderRounded(-41, -12, 83, 28, 7));
export const giftPilePine = doodad(n('giftpile-pine'), sprites.gift$giftpile_pine, 56, 24, 0, mixColliderRounded(-51, -19, 102, 40, 7));

export const giftPile1 = doodad(n('giftpile-1'), sprites.gift$giftpile_1, 28, 26, 0, mixColliderRect(-28, -9, 57, 33));
export const giftPile2 = doodad(n('giftpile-2'), sprites.gift$giftpile_2, 30, 27, 0, mixColliderRect(-28, -10, 57, 35));
export const giftPile3 = doodad(n('giftpile-3'), sprites.gift$giftpile_3, 29, 23, 0, mixColliderRect(-28, -9, 57, 31));
export const giftPile4 = doodad(n('giftpile-4'), sprites.gift$giftpile_4, 26, 16, 0, mixColliderRect(-25, -6, 51, 24));
export const giftPile5 = doodad(n('giftpile-5'), sprites.gift$giftpile_5, 20, 20, 0, mixColliderRect(-19, -7, 40, 25));
export const giftPile6 = doodad(n('giftpile-6'), sprites.gift$giftpile_6, 19, 23, 0, mixColliderRect(-19, -9, 38, 30));

//Big gifts
export const giftBig1 = doodad(n('giftBig1'), sprites.gift$giftpile_gift1, 12, 17, 0, mixColliderRounded(-17, -3, 37, 18, 3));
export const giftBig1NoCol = doodad(n('giftBig1NoCol'), sprites.gift$giftpile_gift1, 12, 17, 0);

export const giftBig2 = doodad(n('giftBig2'), sprites.gift$giftsize_big, 12, 20, 0, mixColliderRounded(-18, -3, 37, 12, 4));
export const giftBig3NoCol = doodad(n('giftBig3NoCol'), sprites.gift$giftsize_big, 12, 20, 0);

export const giftBig3 = doodad(n('giftBig3'), sprites.gift$giftsize_big, 12, 20, 1, mixColliderRounded(-18, -3, 37, 12, 4));
export const giftBig4NoCol = doodad(n('giftBig4NoCol'), sprites.gift$giftsize_big, 12, 20, 1);

export const giftBig4 = doodad(n('giftBig4'), sprites.gift$giftsize_big, 12, 20, 2, mixColliderRounded(-18, -3, 37, 12, 4));
export const giftBig5NoCol = doodad(n('giftBig5NoCol'), sprites.gift$giftsize_big, 12, 20, 2);

export const giftBig5 = doodad(n('giftBig5'), sprites.gift$giftsize_big, 12, 20, 3, mixColliderRounded(-18, -3, 37, 12, 4));
export const giftBig6NoCol = doodad(n('giftBig6NoCol'), sprites.gift$giftsize_big, 12, 20, 3);

//Low gifts
export const giftLow = doodad(n('giftLow'), sprites.gift$giftpile_gift2, 12, 20, 0, mixColliderRounded(-18, -3, 37, 12, 4));
export const giftLowNoCol = doodad(n('giftLowNoCol'), sprites.gift$giftpile_gift2, 12, 20, 0);

export const giftLow2 = doodad(n('giftLow2'), sprites.gift$giftsize_low, 12, 16, 0, mixColliderRounded(-18, -3, 37, 12, 4));
export const giftLow2NoCol = doodad(n('giftLow2NoCol'), sprites.gift$giftsize_low, 12, 20, 0);

export const giftLow3 = doodad(n('giftLow3'), sprites.gift$giftsize_low, 12, 16, 1, mixColliderRounded(-18, -3, 37, 12, 4));
export const giftLow3NoCol = doodad(n('giftLow3NoCol'), sprites.gift$giftsize_low, 12, 20, 1);

export const giftLow4 = doodad(n('giftLow4'), sprites.gift$giftsize_low, 12, 16, 2, mixColliderRounded(-18, -3, 37, 12, 4));
export const giftLow4NoCol = doodad(n('giftLow4NoCol'), sprites.gift$giftsize_low, 12, 20, 2);

export const giftLow5 = doodad(n('giftLow5'), sprites.gift$giftsize_low, 12, 16, 3, mixColliderRounded(-18, -3, 37, 12, 4));
export const giftLow5NoCol = doodad(n('giftLow5NoCol'), sprites.gift$giftsize_low, 12, 20, 3);

//Long gifts
export const giftLong = doodad(n('giftLong'), sprites.gift$giftsize_long, 12, 15, 0, giftCol3);
export const giftLong2 = doodad(n('giftLong2'), sprites.gift$giftsize_long, 12, 15, 1, giftCol3);
export const giftLong3 = doodad(n('giftLong3'), sprites.gift$giftsize_long, 12, 15, 2, giftCol3);
export const giftLong4 = doodad(n('giftLong4'), sprites.gift$giftsize_long, 12, 15, 3, giftCol3);

//Ruined gifts
export const giftPileRuined = doodad(n('giftPileRuined'), sprites.gift$ruinedgift_pile, 21, 18, 0, mixColliderRect(-19, -7, 40, 25));
export const giftPileRuined2 = doodad(n('giftPileRuined2'), sprites.gift$ruinedgift_pile2, 31, 18, 0, mixColliderRect(-25, -6, 51, 24));
export const giftPileRuined3 = doodad(n('giftPileRuined3'), sprites.gift$ruinedgift_pile3, 37, 18, 0, mixColliderRect(-40, -6, 80, 24));
export const giftPileRuined4 = doodad(n('giftPileRuined4'), sprites.gift$ruinedgift_pile4, 39, 20, 0, mixColliderRect(-40, -9, 80, 31));
export const giftPileRuined5 = doodad(n('giftPileRuined5'), sprites.gift$ruinedgift_pile5, 58, 25, 0, mixColliderRounded(-60, -13, 120, 40, 7));

export const giftSmashed = doodad(n('giftSmashed'), sprites.gift$ruinedgift_smashed, 15, 13, 0, giftCol5);
export const giftSmashed2 = doodad(n('giftSmashed2'), sprites.gift$ruinedgift_smashed, 15, 13, 1, giftCol5);
export const giftSmashed3 = doodad(n('giftSmashed3'), sprites.gift$ruinedgift_smashed, 15, 13, 2, giftCol5);
export const giftSmashed4 = doodad(n('giftSmashed4'), sprites.gift$ruinedgift_smashed, 15, 13, 3, giftCol5);

export const giftCrushed = doodad(n('giftCrushed'), sprites.gift$ruinedgift_crushed, 19, 11, 0, giftCol5);
export const giftCrushed2 = doodad(n('giftCrushed2'), sprites.gift$ruinedgift_crushed, 19, 11, 1, giftCol5);
export const giftCrushed3 = doodad(n('giftCrushed3'), sprites.gift$ruinedgift_crushed, 19, 11, 2, giftCol5);
export const giftCrushed4 = doodad(n('giftCrushed4'), sprites.gift$ruinedgift_crushed, 19, 11, 3, giftCol5);

export const giftFilled = doodad(n('giftFilled'), sprites.gift$ruinedgift_filled, 18, 15, 0, giftCol5);
export const giftFilled2 = doodad(n('giftFilled2'), sprites.gift$ruinedgift_filled, 18, 15, 1, giftCol5);
export const giftFilled3 = doodad(n('giftFilled3'), sprites.gift$ruinedgift_filled, 18, 15, 2, giftCol5);
export const giftFilled4 = doodad(n('giftFilled4'), sprites.gift$ruinedgift_filled, 18, 15, 3, giftCol5);

//Plain gifts
export const giftBigPlain = doodad(n('giftBigPlain'), sprites.giftboxPlain_big, 12, 17, 0, giftCol);
export const giftBigPlain2 = doodad(n('giftBigPlain2'), sprites.giftboxPlain_big, 12, 17, 1, giftCol);

export const giftLongPlain = doodad(n('giftLongPlain'), sprites.giftboxPlain_long, 12, 15, 0, giftCol3);
export const giftLongPlain2 = doodad(n('giftLongPlain2'), sprites.giftboxPlain_long, 12, 15, 1, giftCol3);

export const giftLowPlain = doodad(n('giftLowPlain'), sprites.giftboxPlain_low, 12, 17, 0, giftCol3);
export const giftLowPlain2 = doodad(n('giftLowPlain2'), sprites.giftboxPlain_low, 12, 17, 1, giftCol3);

export const giftMediumPlain = doodad(n('giftMediumPlain'), sprites.giftboxPlain_medium, 8, 12, 0, giftColMed);
export const giftMediumPlain2 = doodad(n('giftMediumPlain2'), sprites.giftboxPlain_medium, 8, 12, 1, giftColMed);

export const giftBigOpenPlain = doodad(n('giftBigOpenPlain'), sprites.giftboxPlain_bigopen, 12, 19, 0, giftCol2);
export const giftBigOpenPlain2 = doodad(n('giftBigOpenPlain2'), sprites.giftboxPlain_bigopen, 12, 19, 1, giftCol2);

export const giftBigOpenPlainSide = doodad(n('giftBigOpenPlainSide'), sprites.giftboxPlain_bigopen2, 12, 19, 0, giftCol2);
export const giftBigOpenPlainSide2 = doodad(n('giftBigOpenPlainSide2'), sprites.giftboxPlain_bigopen2, 12, 19, 1, giftCol2);

export const giftLowOpenPlain = doodad(n('giftLowOpenPlain'), sprites.giftboxPlain_lowopen, 12, 15, 0, giftCol3);
export const giftLowOpenPlain2 = doodad(n('giftLowOpenPlain2'), sprites.giftboxPlain_lowopen, 12, 15, 1, giftCol3);

export const giftLid = doodad(n('giftLid'), sprites.giftboxPlain_lid, 10, 14, 0);
export const giftLid2 = doodad(n('giftLid2'), sprites.giftboxPlain_lid, 10, 14, 1);
export const giftLid3 = doodad(n('giftLid3'), sprites.giftboxPlain_lid2, 11, 12, 0);
export const giftLid4 = doodad(n('giftLid4'), sprites.giftboxPlain_lid2, 11, 12, 1);
export const giftLid5 = doodad(n('giftLid5'), sprites.giftboxPlain_lid3, 13, 6, 0);
export const giftLid6 = doodad(n('giftLid6'), sprites.giftboxPlain_lid3, 13, 6, 1);

//Plain ruined gifts
export const giftSmashedPlain = doodad(n('giftSmashedPlain'), sprites.giftboxPlain$ruinedgift_smashed, 13, 19, 0, giftCol3);
export const giftSmashedPlain2 = doodad(n('giftSmashedPlain2'), sprites.giftboxPlain$ruinedgift_smashed, 13, 19, 1, giftCol3);

export const giftCrushedOpenPlain = doodad(n('giftCrushedOpenPlain'), sprites.giftboxPlain$ruinedgift_crushedopen, 12, 18, 0, giftCol2);
export const giftCrushedOpenPlain2 = doodad(n('giftCrushedOpenPlain2'), sprites.giftboxPlain$ruinedgift_crushedopen, 12, 18, 1, giftCol2);

export const giftCrushedOpenPlainSide = doodad(n('giftCrushedOpenPlainSide'), sprites.giftboxPlain$ruinedgift_crushedopen2, 12, 18, 0, giftCol2);
export const giftCrushedOpenPlainSide2 = doodad(n('giftCrushedOpenPlainSide2'), sprites.giftboxPlain$ruinedgift_crushedopen2, 12, 18, 1, giftCol2);

export const giftCrushedPlain = doodad(n('giftCrushedPlain'), sprites.giftboxPlain$ruinedgift_crushed, 13, 18, 0, giftCol2);
export const giftCrushedPlain2 = doodad(n('giftCrushedPlain2'), sprites.giftboxPlain$ruinedgift_crushed, 13, 18, 1, giftCol2);

export const giftSmashedLidPlain = doodad(n('giftSmashedLidPlain'), sprites.giftboxPlain$ruinedgift_smashedlid, 9, 13, 0, giftCol);
export const giftSmashedLidPlain2 = doodad(n('giftSmashedLidPlain2'), sprites.giftboxPlain$ruinedgift_smashedlid, 9, 13, 1, giftCol);

//Gift Fillings
export const giftFilling1 = doodad(n('giftFilling1'), sprites.giftboxPlain$filling_1, 7, 17, 0);
export const giftFilling2 = doodad(n('giftFilling2'), sprites.giftboxPlain$filling_2, 11, 10, 0);
export const giftFilling3 = doodad(n('giftFilling3'), sprites.giftboxPlain$filling_3, 7, 1, 0);

//Plain gift piles
export const giftPilePlain = doodad(n('giftPilePlain'), sprites.giftboxPlain$giftpile_1, 17, 15, 0, mixColliderRect(-19, -7, 40, 25));
export const giftPilePlain2 = doodad(n('giftPilePlain2'), sprites.giftboxPlain$giftpile_2, 21, 18, 0, mixColliderRect(-22, -5, 44, 27));
export const giftPilePlain3 = doodad(n('giftPilePlain3'), sprites.giftboxPlain$giftpile_3, 29, 15, 0, mixColliderRect(-30, -6, 60, 24));
export const giftPilePlain4 = doodad(n('giftPilePlain4'), sprites.giftboxPlain$giftpile_4, 40, 17, 0, mixColliderRect(-40, -6, 80, 24));
export const giftPilePlain5 = doodad(n('giftPilePlain5'), sprites.giftboxPlain$giftpile_5, 47, 30, 0, mixColliderRounded(-51, -14, 102, 30, 7));


