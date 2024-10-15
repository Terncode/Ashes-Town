import * as sprites from '../../../generated/sprites';
import { mixDrawSeasonal, mixColliderRounded } from '../mixins';
import { registerMix, n } from '../register';

//Foliage 1
export const foliage1 = registerMix(n('foliage1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_1, dx: 6, dy: 9, palette: 0 },
	}));

export const foliage2 = registerMix(n('foliage2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_2, dx: 6, dy: 15, palette: 0 },
	}));

export const foliage3 = registerMix(n('foliage3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_3, dx: 11, dy: 19, palette: 0 },
	}));

export const foliage4 = registerMix(n('foliage4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_4, dx: 9, dy: 25, palette: 0 },
	}));

export const foliage5 = registerMix(n('foliage5'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_5, dx: 12, dy: 33, palette: 0 },
	}));

export const foliage6 = registerMix(n('foliage6'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage_6, dx: 6, dy: 23, palette: 0 },
	}));

//Foliage 2
export const foliage2l1 = registerMix(n('foliage2_1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_1, dx: 5, dy: 9, palette: 0 },
	}));

export const foliage2l2 = registerMix(n('foliage2_2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_2, dx: 6, dy: 10, palette: 0 },
	}));

export const foliage2l3 = registerMix(n('foliage2_3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_3, dx: 8, dy: 14, palette: 0 },
	}));

export const foliage2l4 = registerMix(n('foliage2_4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_4, dx: 8, dy: 22, palette: 0 },
	}));

export const foliage2l5 = registerMix(n('foliage2_5'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage2_5, dx: 6, dy: 26, palette: 0 },
	}));

//Foliage 3
export const foliage3l1 = registerMix(n('foliage3_1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_1, dx: 6, dy: 14, palette: 0 },
	}));

export const foliage3l2 = registerMix(n('foliage3_2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_2, dx: 11, dy: 24, palette: 0 },
	}),
	mixColliderRounded(0, 0, 0, 0, 3, false));

export const foliage3l3 = registerMix(n('foliage3_3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_3, dx: 14, dy: 37, palette: 0 },
	}),
	mixColliderRounded(-5, 0, 10, 0, 3, false));

export const foliage3l4 = registerMix(n('foliage3_4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.foliage3_4, dx: 13, dy: 35, palette: 0 },
	}),
	mixColliderRounded(-5, 0, 10, 1, 3, false));


export const foliagesArr0 = [
	foliage1, foliage2, foliage3, foliage4, foliage5, foliage6,
];
export const foliagesArr1 = [
	foliage2l1, foliage2l2, foliage2l3, foliage2l4, foliage2l5,
];
export const foliagesArr2 = [
	foliage3l1,foliage3l2,foliage3l3,foliage3l4,
];

export const foliagesAll = [...foliagesArr0, ...foliagesArr1, ...foliagesArr2];
