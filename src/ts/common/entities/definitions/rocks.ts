import * as sprites from '../../../generated/sprites';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixDrawSeasonal, mixColliderRounded, mixAnimation, mixFlags } from '../mixins';
import { waterRockFPS } from '../quickMix';
import { registerMix, n, doodad } from '../register';


export const rock1 = registerMix(n('rock1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_1, dx: 11, dy: 11, palette: 0 },
		winter: { sprite: sprites.rock_1, dx: 11, dy: 11, palette: 1 },
	}),
	mixColliderRounded(-14, -4, 27, 8, 3, false));


export const rock2 = registerMix(n('rock2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_2, dx: 9, dy: 5, palette: 0 },
		winter: { sprite: sprites.rock_2, dx: 9, dy: 5, palette: 1 },
	}));


export const rock3 = registerMix(n('rock3'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_3, dx: 6, dy: 6, palette: 0 },
		winter: { sprite: sprites.rock_3, dx: 6, dy: 6, palette: 1 },
	}));

export const rock4 = registerMix(n('rock4'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_4, dx: 13, dy: 15, palette: 0 },
		winter: { sprite: sprites.rock_4, dx: 13, dy: 15, palette: 1 },
	}),
	mixColliderRounded(-18, -6, 36, 9, 3, false));


export const rock5 = registerMix(n('rock5'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_5, dx: 13, dy: 17, palette: 0 },
		winter: { sprite: sprites.rock_5, dx: 13, dy: 17, palette: 1 },
	}),
	mixColliderRounded(-18, -6, 44, 9, 3, false));


export const rock6 = registerMix(n('rock6'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_6, dx: 10, dy: 14, palette: 0 },
		winter: { sprite: sprites.rock_6, dx: 10, dy: 14, palette: 1 },
	}),
	mixColliderRounded(-18, -6, 36, 9, 3, false));


export const rock7 = registerMix(n('rock7'),
	mixDrawSeasonal({
		summer: { sprite: sprites.rock_7, dx: 21, dy: 38, palette: 0 },
		winter: { sprite: sprites.rock_7, dx: 21, dy: 38, palette: 1 },
	}),
	mixColliderRounded(-31, -18, 68, 22, 3));

export const rock1Cave = doodad(n('rock1Cave'), sprites.rock_1, 11, 11, 1,
	mixColliderRounded(-14, -4, 27, 8, 3, false));
export const rock2Cave = doodad(n('rock2Cave'), sprites.rock_2, 9, 8, 1);
export const rock3Cave = doodad(n('rock3Cave'), sprites.rock_3, 6, 8, 1);
export const rock4Cave = doodad(n('rock4Cave'), sprites.rock_4, 13, 15, 1,
	mixColliderRounded(-18, -6, 36, 9, 3, false));
export const rock5Cave = doodad(n('rock5Cave'), sprites.rock_5, 13, 17, 1,
	mixColliderRounded(-18, -6, 44, 9, 3, false));
export const rock6Cave = doodad(n('rock6Cave'), sprites.rock_6, 10, 14, 1,
	mixColliderRounded(-18, -6, 36, 9, 3, false));
export const rock7Cave = doodad(n('rock7Cave'), sprites.rock_7, 21, 38, 1,
	mixColliderRounded(-31, -18, 68, 22, 3));

// water rocks


export const waterRock1 = registerMix(n('water-rock-1'),
	mixAnimation(sprites.water_rock_1, waterRockFPS, 10, 12,
		{ staticIceVariant: sprites.water_rock_winter_1 } ),
	mixColliderRounded(-12, -6, 25, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock2 = registerMix(n('water-rock-2'),
	mixAnimation(sprites.water_rock_2, waterRockFPS, 11, 8,
		{ staticIceVariant: sprites.water_rock_winter_2 } ),
	mixColliderRounded(-12, -5, 22, 8, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock3 = registerMix(n('water-rock-3'),
	mixAnimation(sprites.water_rock_3, waterRockFPS, 12, 9,
		{ staticIceVariant: sprites.water_rock_winter_3 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock4 = registerMix(n('water-rock-4'),
	mixAnimation(sprites.water_rock_4, waterRockFPS, 11, 12,
		{ staticIceVariant: sprites.water_rock_winter_4 } ),
	mixColliderRounded(-10, -4, 18, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock5 = registerMix(n('water-rock-5'),
	mixAnimation(sprites.water_rock_5, waterRockFPS, 11, 11,
		{ staticIceVariant: sprites.water_rock_winter_5 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock6 = registerMix(n('water-rock-6'),
	mixAnimation(sprites.water_rock_6, waterRockFPS, 13, 11,
		{ staticIceVariant: sprites.water_rock_winter_6 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock7 = registerMix(n('water-rock-7'),
	mixAnimation(sprites.water_rock_7, waterRockFPS, 10, 10,
		{ staticIceVariant: sprites.water_rock_winter_7 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock8 = registerMix(n('water-rock-8'),
	mixAnimation(sprites.water_rock_8, waterRockFPS, 11, 9,
		{ staticIceVariant: sprites.water_rock_winter_8 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock9 = registerMix(n('water-rock-9'),
	mixAnimation(sprites.water_rock_9, waterRockFPS, 10, 15,
		{ staticIceVariant: sprites.water_rock_winter_9 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock10 = registerMix(n('water-rock-10'),
	mixAnimation(sprites.water_rock_10, waterRockFPS, 10, 12,
		{ staticIceVariant: sprites.water_rock_winter_10 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));

export const waterRock11 = registerMix(n('water-rock-11'),
	mixAnimation(sprites.water_rock_11, waterRockFPS, 10, 13,
		{ staticIceVariant: sprites.water_rock_winter_11 } ),
	mixColliderRounded(-12, -4, 22, 7, 2, false),
	mixFlags(EntityFlags.StaticY | EntityFlags.HasVariants));
