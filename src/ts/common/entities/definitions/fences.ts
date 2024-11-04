import * as sprites from '../../../generated/sprites';
import { PaletteRenderable } from '../../interfaces/interfaces';
import { rect } from '../../rect';
import { mixColliderRect, mixColliders, collider, mixDrawSeasonal, mixMinimap,
	mixOrder, mixPickable, mixColliderRounded, taperColliderNW, taperColliderSE } from '../mixins';
import { cliffTall, woodenFenceMinimapColor, woodenFenceTall } from '../quickMix';
import { doodad, n, registerMix } from '../register';

//fence
export const fencemetalleft = doodad(n('fencemetalleft'),
	sprites.metalfence_left, -9, 110, 0, mixColliderRect(-12, -10, 60, 20, true, true));
export const fencemetalright = doodad(n('fencemetalright'),
	sprites.metalfence_right, 0, 110, 0, mixColliderRect(-12, -10, 60, 20, true, true));
const fenmecol = mixColliderRect(-2, -10, 68, 20, true, true);
export const fencemetalcenter1 = doodad(n('fencemetalcenter1'),
	sprites.metalfence_center1, 0, 110, 0, fenmecol);
export const fencemetalcenter2 = doodad(n('fencemetalcenter2'),
	sprites.metalfence_center2, 0, 110, 0, fenmecol);
export const fencemetalcenter3 = doodad(n('fencemetalcenter3'),
	sprites.metalfence_center3, 0, 110, 0, fenmecol);
export const fencemetalcenterhole = doodad(n('fencemetalcenterhole'),
	sprites.metalfence_centerhole, 0, 110, 0,
	mixColliders (
		collider(-4, -6, 14, 13),
		collider(60, -6, 6, 13)
	));
export const fencemetalstick = doodad(n('fencemetalstick'),
	sprites.metalfence_stick, -9, 110-12, 0, mixColliderRect(-8, 4, 48, 14, true, true));
export const fencemetalstickShort = doodad(n('fencemetalstickShort'),
	sprites.metalfence_stickShort, -2, 66, 0);
export const fencemetalstickCave = doodad(n('fencemetalstickCave'),
	sprites.metalfence_stickCave, -2, 66, 0);
export const fencemetalstickCaveDoor = doodad(n('fencemetalstickCaveDoor'),
	sprites.metalfence_cavedoor, -1, 56, 0);
export const fencemetalwire = doodad(n('fencemetalwire'),
	sprites.metalfence_wire, -9, 182, 0, mixColliderRect(-12, -82, 60, 44, true, true));
export const fencemetalwireCave = doodad(n('fencemetalwireCave'),
	sprites.metalfence_wire, -9, 182, 0);


const woodenFenceMinimap = mixMinimap(woodenFenceMinimapColor, rect(0, 0, 1, 1));

function woodenFencePole(name: string, sprite: PaletteRenderable, spriteWinter: PaletteRenderable) {
	return registerMix(name,
		mixDrawSeasonal({
			summer: { sprite: sprite, dx: 4, dy: 25, palette: 0 },
			winter: { sprite: spriteWinter, dx: 4, dy: 26, palette: 0 },
		}),
		mixColliderRect(-4, -3, 8, 6, woodenFenceTall),
		woodenFenceMinimap);
}

function woodenFenceBeamH(name: string, sprite: PaletteRenderable, spriteWinter: PaletteRenderable) {
	return registerMix(name,
		mixDrawSeasonal({
			summer: { sprite: sprite, dx: 12, dy: 21, palette: 0 },
			winter: { sprite: spriteWinter, dx: 12, dy: 23, palette: 0 },
		}),
		mixColliderRect(-12, -3, 24, 6, woodenFenceTall),
		woodenFenceMinimap, mixOrder(1));
}

function woodenFenceBeamV(name: string, sprite: PaletteRenderable, spriteWinter: PaletteRenderable) {
	return registerMix(name,
		mixDrawSeasonal({
			summer: { sprite: sprite, dx: 2, dy: 18, palette: 0 },
			winter: { sprite: spriteWinter, dx: 2, dy: 18, palette: 0 },
		}),
		mixColliderRect(-4, 0, 8, 24, woodenFenceTall),
		woodenFenceMinimap,
		mixOrder(2));
}


export const woodenFencePole1 = woodenFencePole(n('wooden-fence-pole-1'),
	sprites.wooden_fence_pole1, sprites.wooden_fence$winter_pole1);
export const woodenFencePole2 = woodenFencePole(n('wooden-fence-pole-2'),
	sprites.wooden_fence_pole2, sprites.wooden_fence$winter_pole2);
export const woodenFencePole3 = woodenFencePole(n('wooden-fence-pole-3'),
	sprites.wooden_fence_pole3, sprites.wooden_fence$winter_pole3);
export const woodenFencePole4 = woodenFencePole(n('wooden-fence-pole-4'),
	sprites.wooden_fence_pole4, sprites.wooden_fence$winter_pole4);
export const woodenFencePole5 = woodenFencePole(n('wooden-fence-pole-5'),
	sprites.wooden_fence_pole5, sprites.wooden_fence$winter_pole5);

export const woodenFenceBeamH1 = woodenFenceBeamH(n('wooden-fence-beam-h-1'),
	sprites.wooden_fence_horizontal1, sprites.wooden_fence$winter_horizontal1);
export const woodenFenceBeamH2 = woodenFenceBeamH(n('wooden-fence-beam-h-2'),
	sprites.wooden_fence_horizontal2, sprites.wooden_fence$winter_horizontal2);
export const woodenFenceBeamH3 = woodenFenceBeamH(n('wooden-fence-beam-h-3'),
	sprites.wooden_fence_horizontal3, sprites.wooden_fence$winter_horizontal3);
export const woodenFenceBeamH4 = woodenFenceBeamH(n('wooden-fence-beam-h-4'),
	sprites.wooden_fence_horizontal4, sprites.wooden_fence$winter_horizontal4);
export const woodenFenceBeamH5 = woodenFenceBeamH(n('wooden-fence-beam-h-5'),
	sprites.wooden_fence_horizontal5, sprites.wooden_fence$winter_horizontal5);
export const woodenFenceBeamH6 = woodenFenceBeamH(n('wooden-fence-beam-h-6'),
	sprites.wooden_fence_horizontal6, sprites.wooden_fence$winter_horizontal6);

export const woodenFenceBeamV1 = woodenFenceBeamV(n('wooden-fence-beam-v-1'),
	sprites.wooden_fence_vertical1, sprites.wooden_fence$winter_vertical1);
export const woodenFenceBeamV2 = woodenFenceBeamV(n('wooden-fence-beam-v-2'),
	sprites.wooden_fence_vertical2, sprites.wooden_fence$winter_vertical2);
export const woodenFenceBeamV3 = woodenFenceBeamV(n('wooden-fence-beam-v-3'),
	sprites.wooden_fence_vertical3, sprites.wooden_fence$winter_vertical3);


export const fenceSmall1 = registerMix(n('fenceSmall1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_small1, dx: 43, dy: 26, palette: 0 },
		winter: { sprite: sprites.fence_small1winter, dx: 43, dy: 26, palette: 0 },
	}),
	mixColliderRect(-38, -2, 83, 4, false),
	mixMinimap(woodenFenceMinimapColor, rect(0, 0, 1, 1)),
	mixPickable(30, 62));
export const fenceSmall2 = registerMix(n('fenceSmall2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_small2, dx: 43, dy: 25, palette: 0 },
		winter: { sprite: sprites.fence_small2winter, dx: 43, dy: 26, palette: 0 },
	}),
	mixColliderRect(-38, -2, 83, 4, false),
	mixMinimap(woodenFenceMinimapColor, rect(0, 0, 1, 1)),
	mixPickable(30, 62));

export const fenceMedium1 = registerMix(n('fenceMedium1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_medium1, dx: 73, dy: 26, palette: 0 },
		winter: { sprite: sprites.fence_medium1winter, dx: 73, dy: 27, palette: 0 },
	}),
	mixColliderRect(-70, -2, 148, 4, false));
export const fenceMedium2 = registerMix(n('fenceMedium2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_medium2, dx: 73, dy: 26, palette: 0 },
		winter: { sprite: sprites.fence_medium2winter, dx: 73, dy: 27, palette: 0 },
	}),
	mixColliderRect(-70, -2, 148, 4, false));

export const fenceBig1 = registerMix(n('fenceBig1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_big1, dx: 104, dy: 26, palette: 0 },
		winter: { sprite: sprites.fence_big1winter, dx: 104, dy: 28, palette: 0 },
	}),
	mixColliderRect(-102, -2, 204, 4, false));
export const fenceBig2 = registerMix(n('fenceBig2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.fence_big2, dx: 103, dy: 26, palette: 0 },
		winter: { sprite: sprites.fence_big2winter, dx: 103, dy: 27, palette: 0 },
	}),
	mixColliderRect(-102, -2, 204, 4, false));

export const parkFenceEntrance1 = registerMix(n('parkFenceEntrance1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.parkfence_entrance1, dx: 4, dy: 100, palette: 0 },
		winter: { sprite: sprites.parkfence_entrance1_winter, dx: 6, dy: 102, palette: 0 },
	}), mixColliders(collider(-4, -3, 8, 6, true), collider(90, -3, 8, 6, true)));
export const parkFencePole1 = woodenFencePole(n('parkFencePole1'),
	sprites.parkfence_pole1, sprites.parkfence_pole1_winter);
export const parkFencePole2 = woodenFencePole(n('parkFencePole2'),
	sprites.parkfence_pole2, sprites.parkfence_pole2_winter);
export const parkFencePole3 = woodenFencePole(n('parkFencePole3'),
	sprites.parkfence_pole3, sprites.parkfence_pole3_winter);

export const parkFenceBeamH1 = woodenFenceBeamH(n('parkFenceBeamH1'),
	sprites.parkfence_beamh1, sprites.parkfence_beamh1_winter);

export const parkFenceBeamH2 = woodenFenceBeamH(n('parkFenceBeamH2'),
	sprites.parkfence_beamh2, sprites.parkfence_beamh2_winter);

export const parkFenceBeamH3 = woodenFenceBeamH(n('parkFenceBeamH3'),
	sprites.parkfence_beamh3, sprites.parkfence_beamh3_winter);

export const parkFenceBeamV1 = woodenFenceBeamV(n('parkFenceBeamV1'),
	sprites.parkfence_beamv1, sprites.parkfence_beamv1_winter);

export const parkfenceBeamHBroken1 = registerMix(n('parkfenceBeamHBroken1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.parkfence_beambroken1, dx: 0, dy: 21, palette: 0 },
		winter: { sprite: sprites.parkfence_beambroken1_winter, dx: 0, dy: 24, palette: 0 },
	}));
export const parkfenceBeamHBroken2 = registerMix(n('parkfenceBeamHBroken2'),
	mixDrawSeasonal({
		summer: { sprite: sprites.parkfence_beambroken2, dx: 0, dy: 21, palette: 0 },
		winter: { sprite: sprites.parkfence_beambroken2_winter, dx: 0, dy: 24, palette: 0 },
	}));

const woodenfenceCollider = mixColliderRounded(-16, -10, 30, 15, 5);

export const woodenfence1 = doodad(n('woodenfence1'), sprites.woodenfence_1, 0, 26, 0,
	woodenfenceCollider);

export const woodenfence2 = doodad(n('woodenfence2'), sprites.woodenfence_2, 0, 26, 0,
	woodenfenceCollider);

export const woodenfence3 = doodad(n('woodenfence3'), sprites.woodenfence_3, 0, 26, 0,
	woodenfenceCollider);

export const woodenfence4 = doodad(n('woodenfence4'), sprites.woodenfence_4, 0, 26, 0,
	woodenfenceCollider);

export const woodenfencebroken1 = doodad(n('woodenfencebroken1'),
	sprites.woodenfence_broken1, 0, 26, 0,
	woodenfenceCollider);

export const woodenfencebroken2 = doodad(n('woodenfencebroken2'),
	sprites.woodenfence_broken2, 0, 26, 0,
	woodenfenceCollider);

export const woodenfencegap = doodad(n('woodenfencegap'), sprites.woodenfence_gap, 0, 21, 0);

export const woodenfenceside = doodad(n('woodenfenceside'), sprites.woodenfence_side, 0, 26, 0,
	mixColliderRect(0, 0, 10, 10));


export const woodenfencediagonal1 = doodad(n('woodenfencediagonal1'),
	sprites.wooden_fence_diagonal1, 2, 37, 0, mixOrder(1));
export const woodenfencediagonal2 = doodad(n('woodenfencediagonal2'),
	sprites.wooden_fence_diagonal2, -3, 37, 0, mixOrder(1),
	mixColliders(
		...taperColliderSE(-16+12, -12-24, 32, 24, cliffTall),
		...taperColliderNW(-16+12, 12-24, 32, 24, cliffTall),
	));
