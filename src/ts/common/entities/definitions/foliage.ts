import * as sprites from '../../../generated/sprites';
import { mixDrawSeasonal, mixColliderRounded, mixDraw, mixLightSprite } from '../mixins';
import { registerMix, n, doodad, decal } from '../register';

//Foliage 1
export const foliage1 = registerMix(n('foliage1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_1, dx: 6, dy: 7, palette: 0 },
		autumn: { sprite: sprites.foliage_1, dx: 6, dy: 7, palette: 1 },
		winter: { sprite: sprites.foliage_1, dx: 6, dy: 7, palette: 2 },
		spring: { sprite: sprites.foliage_1, dx: 6, dy: 7, palette: 3 },
	}));
export const foliage1flip = registerMix(n('foliage1-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_1flip, dx: 6, dy: 7, palette: 0 },
		autumn: { sprite: sprites.foliage_1flip, dx: 6, dy: 7, palette: 1 },
		winter: { sprite: sprites.foliage_1flip, dx: 6, dy: 7, palette: 2 },
		spring: { sprite: sprites.foliage_1flip, dx: 6, dy: 7, palette: 3 },
	}));

export const foliage2 = registerMix(n('foliage2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_2, dx: 6, dy: 11, palette: 0 },
		autumn: { sprite: sprites.foliage_2, dx: 6, dy: 11, palette: 1 },
		winter: { sprite: sprites.foliage_2, dx: 6, dy: 11, palette: 2 },
		spring: { sprite: sprites.foliage_2, dx: 6, dy: 11, palette: 3 },
	}));
export const foliage2flip = registerMix(n('foliage2-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_2flip, dx: 6, dy: 11, palette: 0 },
		autumn: { sprite: sprites.foliage_2flip, dx: 6, dy: 11, palette: 1 },
		winter: { sprite: sprites.foliage_2flip, dx: 6, dy: 11, palette: 2 },
		spring: { sprite: sprites.foliage_2flip, dx: 6, dy: 11, palette: 3 },
	}));

export const foliage3 = registerMix(n('foliage3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_3, dx: 11, dy: 15, palette: 0 },
		autumn: { sprite: sprites.foliage_3, dx: 11, dy: 15, palette: 1 },
		spring: { sprite: sprites.foliage_3, dx: 11, dy: 15, palette: 3 },
	}));
export const foliage3flip = registerMix(n('foliage3-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_3flip, dx: 11, dy: 15, palette: 0 },
		autumn: { sprite: sprites.foliage_3flip, dx: 11, dy: 15, palette: 1 },
		spring: { sprite: sprites.foliage_3flip, dx: 11, dy: 15, palette: 3 },
	}));

export const foliage4 = registerMix(n('foliage4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_4, dx: 9, dy: 23, palette: 0 },
		autumn: { sprite: sprites.foliage_4, dx: 9, dy: 23, palette: 1 },
		spring: { sprite: sprites.foliage_4, dx: 9, dy: 23, palette: 3 },
	}));
export const foliage4flip = registerMix(n('foliage4-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_4flip, dx: 9, dy: 23, palette: 0 },
		autumn: { sprite: sprites.foliage_4flip, dx: 9, dy: 23, palette: 1 },
		spring: { sprite: sprites.foliage_4flip, dx: 9, dy: 23, palette: 3 },
	}));

export const foliage5 = registerMix(n('foliage5'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_5, dx: 12, dy: 30, palette: 0 },
		autumn: { sprite: sprites.foliage_5, dx: 12, dy: 30, palette: 1 },
		spring: { sprite: sprites.foliage_5, dx: 12, dy: 30, palette: 3 },
	}));
export const foliage5flip = registerMix(n('foliage5-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_5flip, dx: 12, dy: 30, palette: 0 },
		autumn: { sprite: sprites.foliage_5flip, dx: 12, dy: 30, palette: 1 },
		spring: { sprite: sprites.foliage_5flip, dx: 12, dy: 30, palette: 3 },
	}));

export const foliage6 = registerMix(n('foliage6'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_6, dx: 6, dy: 23, palette: 0 },
		autumn: { sprite: sprites.foliage_6, dx: 6, dy: 23, palette: 1 },
		spring: { sprite: sprites.foliage_6, dx: 6, dy: 23, palette: 3 },
	}));
export const foliage6flip = registerMix(n('foliage6-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_6flip, dx: 6, dy: 23, palette: 0 },
		autumn: { sprite: sprites.foliage_6flip, dx: 6, dy: 23, palette: 1 },
		spring: { sprite: sprites.foliage_6flip, dx: 6, dy: 23, palette: 3 },
	}));

//Foliage 2
export const foliage2l1 = registerMix(n('foliage2_1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_1, dx: 5, dy: 7, palette: 0 },
		autumn: { sprite: sprites.foliage2_1, dx: 5, dy: 7, palette: 1 },
		winter: { sprite: sprites.foliage2_1, dx: 5, dy: 7, palette: 2 },
		spring: { sprite: sprites.foliage2_1, dx: 5, dy: 7, palette: 3 },
	}));
export const foliage2l1flip = registerMix(n('foliage2_1-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_1flip, dx: 5, dy: 7, palette: 0 },
		autumn: { sprite: sprites.foliage2_1flip, dx: 5, dy: 7, palette: 1 },
		winter: { sprite: sprites.foliage2_1flip, dx: 5, dy: 7, palette: 2 },
		spring: { sprite: sprites.foliage2_1flip, dx: 5, dy: 7, palette: 3 },
	}));

export const foliage2l2 = registerMix(n('foliage2_2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_2, dx: 6, dy: 8, palette: 0 },
		autumn: { sprite: sprites.foliage2_2, dx: 6, dy: 8, palette: 1 },
		winter: { sprite: sprites.foliage2_2, dx: 6, dy: 8, palette: 2 },
		spring: { sprite: sprites.foliage2_2, dx: 6, dy: 8, palette: 3 },
	}));
export const foliage2l2flip = registerMix(n('foliage2_2-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_2flip, dx: 6, dy: 8, palette: 0 },
		autumn: { sprite: sprites.foliage2_2flip, dx: 6, dy: 8, palette: 1 },
		winter: { sprite: sprites.foliage2_2flip, dx: 6, dy: 8, palette: 2 },
		spring: { sprite: sprites.foliage2_2flip, dx: 6, dy: 8, palette: 3 },
	}));

export const foliage2l3 = registerMix(n('foliage2_3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_3, dx: 8, dy: 12, palette: 0 },
		autumn: { sprite: sprites.foliage2_3, dx: 8, dy: 12, palette: 1 },
		spring: { sprite: sprites.foliage2_3, dx: 8, dy: 12, palette: 3 },
	}));
export const foliage2l3flip = registerMix(n('foliage2_3-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_3flip, dx: 8, dy: 12, palette: 0 },
		autumn: { sprite: sprites.foliage2_3flip, dx: 8, dy: 12, palette: 1 },
		spring: { sprite: sprites.foliage2_3flip, dx: 8, dy: 12, palette: 3 },
	}));

export const foliage2l4 = registerMix(n('foliage2_4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_4, dx: 8, dy: 20, palette: 0 },
		autumn: { sprite: sprites.foliage2_4, dx: 8, dy: 20, palette: 1 },
		spring: { sprite: sprites.foliage2_4, dx: 8, dy: 20, palette: 3 },
	}));
export const foliage2l4flip = registerMix(n('foliage2_4-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_4flip, dx: 8, dy: 20, palette: 0 },
		autumn: { sprite: sprites.foliage2_4flip, dx: 8, dy: 20, palette: 1 },
		spring: { sprite: sprites.foliage2_4flip, dx: 8, dy: 20, palette: 3 },
	}));

export const foliage2l5 = registerMix(n('foliage2_5'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_5, dx: 6, dy: 24, palette: 0 },
		autumn: { sprite: sprites.foliage2_5, dx: 6, dy: 24, palette: 1 },
		spring: { sprite: sprites.foliage2_5, dx: 6, dy: 24, palette: 3 },
	}));
export const foliage2l5flip = registerMix(n('foliage2_5-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_5flip, dx: 6, dy: 24, palette: 0 },
		autumn: { sprite: sprites.foliage2_5flip, dx: 6, dy: 24, palette: 1 },
		spring: { sprite: sprites.foliage2_5flip, dx: 6, dy: 24, palette: 3 },
	}));

//Foliage 3
export const foliage3l1 = registerMix(n('foliage3_1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_1, dx: 6, dy: 12, palette: 0 },
		autumn: { sprite: sprites.foliage3_1, dx: 6, dy: 12, palette: 1 },
		winter: { sprite: sprites.foliage3_1, dx: 6, dy: 12, palette: 2 },
		spring: { sprite: sprites.foliage3_1, dx: 6, dy: 12, palette: 3 },
	}));
export const foliage3l1flip = registerMix(n('foliage3_1-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_1flip, dx: 6, dy: 12, palette: 0 },
		autumn: { sprite: sprites.foliage3_1flip, dx: 6, dy: 12, palette: 1 },
		winter: { sprite: sprites.foliage3_1flip, dx: 6, dy: 12, palette: 2 },
		spring: { sprite: sprites.foliage3_1flip, dx: 6, dy: 12, palette: 3 },
	}));

export const foliage3l2 = registerMix(n('foliage3_2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_2, dx: 11, dy: 22, palette: 0 },
		autumn: { sprite: sprites.foliage3_2, dx: 11, dy: 22, palette: 1 },
		winter: { sprite: sprites.foliage3_2, dx: 11, dy: 22, palette: 2 },
		spring: { sprite: sprites.foliage3_2, dx: 11, dy: 22, palette: 3 },
	}));
export const foliage3l2flip = registerMix(n('foliage3_2-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_2flip, dx: 11, dy: 22, palette: 0 },
		autumn: { sprite: sprites.foliage3_2flip, dx: 11, dy: 22, palette: 1 },
		winter: { sprite: sprites.foliage3_2flip, dx: 11, dy: 22, palette: 2 },
		spring: { sprite: sprites.foliage3_2flip, dx: 11, dy: 22, palette: 3 },
	}));

export const foliage3l3 = registerMix(n('foliage3_3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_3, dx: 14, dy: 35, palette: 0 },
		autumn: { sprite: sprites.foliage3_3, dx: 14, dy: 35, palette: 1 },
		winter: { sprite: sprites.foliage3_3, dx: 14, dy: 35, palette: 2 },
		spring: { sprite: sprites.foliage3_3, dx: 14, dy: 35, palette: 3 },
	}),
	mixColliderRounded(-5, 0, 10, 0, 3, false));
export const foliage3l3flip = registerMix(n('foliage3_3-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_3flip, dx: 14, dy: 35, palette: 0 },
		autumn: { sprite: sprites.foliage3_3flip, dx: 14, dy: 35, palette: 1 },
		winter: { sprite: sprites.foliage3_3flip, dx: 14, dy: 35, palette: 2 },
		spring: { sprite: sprites.foliage3_3flip, dx: 14, dy: 35, palette: 3 },
	}),
	mixColliderRounded(-5, 0, 10, 0, 3, false));

export const foliage3l4 = registerMix(n('foliage3_4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_4, dx: 13, dy: 33, palette: 0 },
		autumn: { sprite: sprites.foliage3_4, dx: 13, dy: 33, palette: 1 },
		winter: { sprite: sprites.foliage3_4, dx: 13, dy: 33, palette: 2 },
		spring: { sprite: sprites.foliage3_4, dx: 13, dy: 33, palette: 3 },
	}),
	mixColliderRounded(-5, 0, 10, 1, 3, false));
export const foliage3l4flip = registerMix(n('foliage3_4-flip'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_4flip, dx: 13, dy: 33, palette: 0 },
		autumn: { sprite: sprites.foliage3_4flip, dx: 13, dy: 33, palette: 1 },
		winter: { sprite: sprites.foliage3_4flip, dx: 13, dy: 33, palette: 2 },
		spring: { sprite: sprites.foliage3_4flip, dx: 13, dy: 33, palette: 3 },
	}),
	mixColliderRounded(-5, 0, 10, 1, 3, false));


export const foliagesSmallArr0 = [
	foliage1, foliage2, foliage2l1, foliage2l2,
	foliage1flip, foliage2flip, foliage2l1flip, foliage2l1flip,
];
export const foliagesMedArr0 = [
	foliage3, foliage6, foliage2l3,
	foliage3flip, foliage6flip, foliage2l3flip,
];
export const foliagesLargeArr0 = [
	foliage4, foliage5, foliage2l4, foliage2l5,
	foliage4flip, foliage5flip, foliage2l4flip, foliage2l5flip,
];
export const foliagesSmallArr1 = [
	foliage3l1, foliage3l2,
	foliage3l1flip, foliage3l2flip
];
//export const foliagesLargeArr1 = [
//	foliage3l3, foliage3l4,
//];

export const foliagesAll = [
	...foliagesSmallArr0, ...foliagesMedArr0, ...foliagesLargeArr0,
	...foliagesSmallArr1, /*...foliagesLargeArr1*/];

export const daisy = doodad(n('daisy'), sprites.flowers_daisy, 4, 12, 0);

//const mushroomLight = 0x45ba87ff;
//const mixMushroomLight = mixLight(mushroomLight, 0, 4, 15, 20);

export const glowingMushroom = registerMix(n('glowingMushroom'),
	mixDraw(sprites.flowers_glowingmushroom, 3, 7, 0),
	mixLightSprite(sprites.light_glowingmushroom, 0x45ba87ff, 3, 7));
export const glowingMushroom2 = registerMix(n('glowingMushroom2'),
	mixDraw(sprites.flowers_glowingmushroom2, 3, 13, 0),
	mixLightSprite(sprites.light_glowingmushroom2, 0x45ba87ff, 3, 13));
export const glowingMushroom3 = registerMix(n('glowingMushroom3'),
	mixDraw(sprites.flowers_glowingmushroom3, 4, 16, 0),
	mixLightSprite(sprites.light_glowingmushroom3, 0x45ba87ff, 4, 16));

export const rhodoendron = doodad(n('rhodoendron'), sprites.flowers_rhodoendron, 7, 8, 0);
export const rhodoendron2 = doodad(n('rhodoendron2'), sprites.flowers_rhodoendron2, 7, 12, 0);

export const weed1 = decal(n('weed1'), sprites.weeds_1);
export const weed2 = decal(n('weed2'), sprites.weeds_2);
export const weed3 = decal(n('weed3'), sprites.weeds_3);

export const weedPatch = decal(n('weedPatch'), sprites.weeds_patch1);
export const weedPatch2 = decal(n('weedPatch2'), sprites.weeds_patch2);
export const weedPatch3 = decal(n('weedPatch3'), sprites.weeds_patch3);
export const weedPatch4 = decal(n('weedPatch4'), sprites.weeds_patch4);
export const weedPatch5 = decal(n('weedPatch5'), sprites.weeds_patch5);

export const flower1A = doodad(n('flower1A'), sprites.stableGarden_trees_flower1A, 2, 8, 1);
export const flower1B = doodad(n('flower1B'), sprites.stableGarden_trees_flower1B, 5, 8, 1);
export const flower1C = doodad(n('flower1C'), sprites.stableGarden_trees_flower1C, 5, 8, 1);
export const flower2A = doodad(n('flower2A'), sprites.stableGarden_trees_flower2A, 4, 12, 1);
export const flower2B = doodad(n('flower2B'), sprites.stableGarden_trees_flower2B, 4, 12, 1);
export const flower2C = doodad(n('flower2C'), sprites.stableGarden_trees_flower2C, 4, 11, 1);

export const flowerBud = decal(n('flowerBud'), sprites.stableGarden_trees_flowerbud, 0);
export const flowerBud2 = decal(n('flowerBud2'), sprites.stableGarden_trees_flowerbud, 1);
