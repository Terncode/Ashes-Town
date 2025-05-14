import * as sprites from '../../../generated/sprites';
import { mixColliderRounded, mixDrawSeasonal } from '../mixins';
import { decal, n, registerMix } from '../register';


// clovers
export const clover1 = registerMix(n('clover-1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.clover_1, dx: 5, dy: 0, palette: 0 },
		spring: { palette: 1 },
	}));
export const clover2 = registerMix(n('clover-2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.clover_2, dx: 5, dy: 0, palette: 0 },
		spring: { palette: 1 },
	}));
export const clover3 = registerMix(n('clover-3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.clover_3, dx: 5, dy: 0, palette: 0 },
		spring: { palette: 1 },
	}));
export const clover4 = registerMix(n('clover-4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.clover_5, dx: 5, dy: 0, palette: 0 },
		spring: { palette: 1 },
	}));

export const cloverPatch3 = registerMix(n('clover-patch-3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.clover_patch3, dx: 48, dy: 0, palette: 0 },
		spring: { palette: 1 },
	}));
export const cloverPatch4 = registerMix(n('clover-patch-4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.clover_patch4, dx: 52, dy: 0, palette: 0 },
		spring: { palette: 1 },
	}));
export const cloverPatch5 = registerMix(n('clover-patch-5'),
	mixDrawSeasonal({
		summer: { sprite: sprites.clover_patch5, dx: 16, dy: 0, palette: 0 },
		spring: { palette: 1 },
	}));
export const cloverPatch6 = registerMix(n('clover-patch-6'),
	mixDrawSeasonal({
		summer: { sprite: sprites.clover_patch6, dx: 17, dy: 0, palette: 0 },
		spring: { palette: 1 },
	}));
export const cloverPatch7 = registerMix(n('clover-patch-7'),
	mixDrawSeasonal({
		summer: { sprite: sprites.clover_patch7, dx: 12, dy: 0, palette: 0 },
		spring: { palette: 1 },
	}));

// vegetation

const largeLeafedBushLarge = mixColliderRounded(-14, -6, 28, 12, 2, false);
const largeLeafedBushSmall = mixColliderRounded(-8, -4, 16, 8, 2, false);

export const largeLeafedBush1 = registerMix(n('large-leafed-bush-1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.large_leafed_bush_1, dx: 17, dy: 23, palette: 0 },
		winter: { palette: 1 },
		spring: { palette: 2 },
	}),
	largeLeafedBushLarge);

export const largeLeafedBush2 = registerMix(n('large-leafed-bush-2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.large_leafed_bush_2, dx: 17, dy: 23, palette: 0 },
		winter: { palette: 1 },
		spring: { palette: 2 },
	}),
	largeLeafedBushLarge);

export const largeLeafedBush3 = registerMix(n('large-leafed-bush-3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.large_leafed_bush_3, dx: 12, dy: 17, palette: 0 },
		winter: { palette: 1 },
		spring: { palette: 2 },
	}),
	largeLeafedBushSmall);

export const largeLeafedBush4 = registerMix(n('large-leafed-bush-4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.large_leafed_bush_4, dx: 12, dy: 17, palette: 0 },
		winter: { palette: 1 },
		spring: { palette: 2 },
	}),
	largeLeafedBushSmall);
