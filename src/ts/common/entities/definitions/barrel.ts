import * as sprites from '../../../generated/sprites';
import { WATER_FPS } from '../../constants';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixColliderRounded, mixLight, mixDraw, mixLightSprite,
	mixDrawShadowless, mixOrder, mixDrawSeasonal, mixAnimation, mixFlags } from '../mixins';
import { registerMix, n, doodad } from '../register';

const barrelCollider = mixColliderRounded(-16, -10, 30, 15, 5);
const barrelColliderBuried2 = mixColliderRounded(-16, 6, 30, 17, 5);
const barrelLight = 0x06ff0020;
const mixBarrelLight = mixLight(barrelLight, -1, 17, 110, 140);
export const barrelLightLeak1 = registerMix(n('barrelLightLeak1'),
	mixLight(0x06ff0020, 0, 0, 50, 30));

export const barrel = registerMix(n('barrel'),
	mixDraw(sprites.barrel_rad1, 13, 38, 0),
	mixLightSprite(sprites.light_barrel, 0xffff00ff, 13, 38), mixBarrelLight, barrelCollider);

export const barrelTall = registerMix(n('barrelTall'),
	mixDrawShadowless(sprites.barrel_rad1, 13, 61, 0),
	mixLightSprite(sprites.light_barrel, 0xffff00ff, 13, 61),
	mixLight(barrelLight, -1, 39, 110, 139),
	mixOrder(1), barrelCollider);

export const barrelburied1 = registerMix(n('barrelburied1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried1_rad1buried1, dx: 16, dy: 29, palette: 0 },
		winter: { sprite: sprites.barrel$buried1_rad1buried1winter, dx: 16, dy: 29, palette: 0 },
	}),
	mixLightSprite(sprites.light_barrelburied, 0xffff00ff, 16, 29),
	mixLight(barrelLight, -1, 15, 70, 75),
	barrelCollider);

export const barrelburied1red = registerMix(n('barrelburiedred'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 0 },
		winter: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 4 },
	}), barrelCollider);
export const barrelburied1blue = registerMix(n('barrelburiedblue'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 1 },
		winter: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 5 },
	}), barrelCollider);
export const barrelburied1khaki = registerMix(n('barrelburiedkhaki'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 2 },
		winter: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 6 },
	}), barrelCollider);
export const barrelburied1yellow = registerMix(n('barrelburiedyellow'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 3 },
		winter: { sprite: sprites.barrel$buried1_buried1, dx: 16, dy: 29, palette: 7 },
	}), barrelCollider);

export const barrelburied2 = registerMix(n('barrelburied2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried2_buried2, dx: 16, dy: -2, palette: 0 },
		winter: { sprite: sprites.barrel$buried2_buried2winter, dx: 16, dy: -2, palette: 0 },
	}),
	mixLightSprite(sprites.light_barrelburied2, 0xffff00ff, 16, -2),
	mixLight(barrelLight, 0, -12, 70, 32),
	barrelColliderBuried2);

export const barrelburied2red = registerMix(n('barrelburied2red'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried2_buried2, dx: 16, dy: -2, palette: 0 },
		winter: { sprite: sprites.barrel$buried2_buried2winter, dx: 16, dy: -2, palette: 0 },
	}), barrelColliderBuried2);
export const barrelburied2blue = registerMix(n('barrelburied2blue'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried2_buried2, dx: 16, dy: -2, palette: 1 },
		winter: { sprite: sprites.barrel$buried2_buried2winter, dx: 16, dy: -2, palette: 0 },
	}), barrelColliderBuried2);
export const barrelburied2khaki = registerMix(n('barrelburied2khaki'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried2_buried2, dx: 16, dy: -2, palette: 2 },
		winter: { sprite: sprites.barrel$buried2_buried2winter, dx: 16, dy: -2, palette: 0 },
	}), barrelColliderBuried2);
export const barrelburied2yellow = registerMix(n('barrelburied2yellow'),
	mixDrawSeasonal({
		summer: { sprite: sprites.barrel$buried2_buried2, dx: 16, dy: -2, palette: 3 },
		winter: { sprite: sprites.barrel$buried2_buried2winter, dx: 16, dy: -2, palette: 0 },
	}), barrelColliderBuried2);

export const barrel2redleak1 = registerMix(n('barrel2redleak'),
	mixDraw(sprites.barrel_leak1, 18, 38, 0),
	mixLightSprite(sprites.light_barrel2redleak1, 0xffff00ff, 18, 38),
	mixColliderRounded(-14, -8, 30, 13, 5), mixBarrelLight);

export const barrelWake = registerMix(n('barrelWake'),
	mixAnimation(sprites.barrel_wake, WATER_FPS, 15, 10),
	mixFlags(EntityFlags.StaticY), mixOrder(1));

export const barrelWakeCave = registerMix(n('barrelWakeCave'),
	mixAnimation(sprites.barrel_wake_cave, WATER_FPS, 15, 10),
	mixFlags(EntityFlags.StaticY), mixOrder(1));

// export const barrel1red = registerMix(n('barrel1red'),
// 	mixDraw(sprites.barrel_barrel1red, 13, 38, 0), barrelCollider);
// export const barrel1blue = registerMix(n('barrel1blue'),
// 	mixDraw(sprites.barrel_barrel1blue, 13, 38, 0), barrelCollider);
// export const barrel1khaki = registerMix(n('barrel1khaki'),
// 	mixDraw(sprites.barrel_barrel1khaki, 13, 38, 0), barrelCollider);
// export const barrel1yellow = registerMix(n('barrel1yellow'),
// 	mixDraw(sprites.barrel_barrel1yellow, 13, 38, 0), barrelCollider);

export const barrel1red = doodad(n('barrel1red'),
	sprites.barrel_1, 13, 38, 0, barrelCollider);
export const barrel1blue = doodad(n('barrel1blue'),
	sprites.barrel_1, 13, 38, 1, barrelCollider);
export const barrel1khaki = doodad(n('barrel1khaki'),
	sprites.barrel_1, 13, 38, 2, barrelCollider);
export const barrel1yellow = doodad(n('barrel1yellow'),
	sprites.barrel_1, 13, 38, 3, barrelCollider);

export const barrel1redTall = registerMix(n('barrel1redTall'),
	mixDrawShadowless(sprites.barrel_1, 13, 61, 0), mixOrder(1));
export const barrel1blueTall = registerMix(n('barrel1blueTall'),
	mixDrawShadowless(sprites.barrel_1, 13, 61, 1), mixOrder(1));
export const barrel1khakiTall = registerMix(n('barrel1khakiTall'),
	mixDrawShadowless(sprites.barrel_1, 13, 61, 2), mixOrder(1));
export const barrel1yellowTall = registerMix(n('barrel1yellowTall'),
	mixDrawShadowless(sprites.barrel_1, 13, 61, 3), mixOrder(1));

export const barrel2red = doodad(n('barrel2red'), sprites.barrel_2, 13, 38, 0,
	barrelCollider);
export const barrel2blue = doodad(n('barrel2blue'), sprites.barrel_2, 13, 38, 1,
	barrelCollider);
export const barrel2khaki = doodad(n('barrel2khaki'), sprites.barrel_2, 13, 38, 2,
	barrelCollider);
export const barrel2yellow = doodad(n('barrel2yellow'), sprites.barrel_2, 13, 38, 3,
	barrelCollider);
