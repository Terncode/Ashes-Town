import * as sprites from '../../../generated/sprites';
import { EntityFlags, MixinEntity } from '../../interfaces/interfaces';
import { mixColliderRect, mixFlags, mixPickable, mixDrawSeasonal, mixColliderRounded, mixOrder } from '../mixins';
import { registerMix, n, doodad, collectable } from '../register';

/*export const enum SignIcon {
	Spawn,
	Pumpkins,
	TownCenter,
	PineForest,
	Boat,
	Mountains,
	GiftPile,
	Forest,
	Lake,
	Bridge,
	Mines,
	Barrels,
	Fields,
	Carrots,
}*/


const signCollider = mixColliderRect(-8, 0, 18, 4);
const signInteractive = mixFlags(EntityFlags.Interactive);
const signInteractRange: MixinEntity = base => base.interactRange = 5;
const signPickable = mixPickable(32, 62);
const signParts = [signCollider, signInteractive, signInteractRange, signPickable];

export const sign = registerMix(n('sign'),
	mixDrawSeasonal({
		summer: { sprite: sprites.sign_1, dx: 12, dy: 24, palette: 0 },
		winter: { sprite: sprites.sign_1winter, dx: 12, dy: 24, palette: 0 },
	}),
	...signParts);

export const signQuest = doodad(n('sign-quest'), sprites.sign_2, 12, 24, 0, ...signParts);
export const signQuestion = doodad(n('sign-question'), sprites.sign_4, 12, 24, 0, ...signParts);
export const signDonate = doodad(n('sign-donate'), sprites.sign_3, 12, 24, 0, ...signParts);
export const signDebug = doodad(n('sign-debug'), sprites.sign_4, 12, 24, 0,
	...signParts,
	mixFlags(EntityFlags.Debug));


/*export const directionSign = registerMix(n('direction-sign'),
	mixDrawDirectionSign(),
	mixColliderRect(-10, -8, 20, 16),
	mixFlags(EntityFlags.Interactive),
	base => base.interactRange = 10);

export const directionSignLefts = times(5, i => registerMix(n(`direction-sign-left-${i}`),
	mixBounds(-10, -59 + i * 11, 14, 10)));

export const directionSignRights = times(5, i => registerMix(n(`direction-sign-right-${i}`),
	mixBounds(-4, -59 + i * 11, 14, 10)));

export const directionSignUpsLeft = times(5, i => registerMix(n(`direction-sign-up-left-${i}`),
	mixBounds(-6, -70 + i * 12, 6, 11)));

export const directionSignUpsRight = times(5, i => registerMix(n(`direction-sign-up-right-${i}`),
	mixBounds(1, -70 + i * 12, 5, 11)));

export const directionSignDownsLeft = times(5, i => registerMix(n(`direction-sign-down-left-${i}`),
	mixBounds(-6, -57 + i * 13, 7, 12)));

export const directionSignDownsRight = times(5, i => registerMix(n(`direction-sign-down-right-${i}`),
	mixBounds(0, -57 + i * 13, 5, 12)));
*/

export const signStop = doodad(n('signStop'), sprites.signs_stopsign, 0, 55, 0, mixOrder(1));
export const signStopStanding1 = doodad(n('signStopStanding1'),
	sprites.wepmel$decorations_signStopStanding1, 10, 63, 0, mixColliderRounded(-12, 1, 28, 5, 4));
export const signStopStanding2 = doodad(n('signStopStanding2'),
	sprites.wepmel$decorations_signStopStanding2, 10, 63, 0, mixColliderRounded(-12, 1, 28, 5, 4));
export const signStopStanding3 = doodad(n('signStopStanding3'),
	sprites.wepmel$decorations_signStopStanding3, 10, 63, 0, mixColliderRounded(-12, 1, 28, 5, 4));
export const signArea = doodad(n('signArea'), sprites.signs_area, 14, 67, 0,
	mixColliderRect(-23, 1, 54, 3), mixOrder(1));
export const railroadSign = doodad(n('railroadSign'), sprites.railroadSign, 9, 57, 0,
	mixColliderRounded(-12, -2, 28, 10, 4));
export const railroadSignBack = doodad(n('railroadSignBack'), sprites.railroadSignBack, 9, 57, 0,
	mixColliderRounded(-12, -2, 28, 10, 4));

export const signExit = doodad(n('signExit'), sprites.misc5_exit, -27, 65, 0, mixOrder(1));
export const signExitBroken = doodad(n('signExitBroken'), sprites.misc5_exitbroken, 20, -6, 0);

export const afksign = collectable(n('afksign'), sprites.testing3_afksign, 0, mixPickable(27, 71));

export const devSign = registerMix(n('devSign'),
	mixDrawSeasonal({
		summer: { sprite: sprites.dev$sign_signMetal, dx: 13, dy: 29, palette: 0 },
		winter: { sprite: sprites.dev$sign_signMetalWinter, dx: 13, dy: 29, palette: 0 },
	}),
	...signParts);

export const devSignVosk = registerMix(n('devSignVosk'),
	mixDrawSeasonal({
		summer: { sprite: sprites.dev$sign_signVosk, dx: 13, dy: 29, palette: 0 },
		winter: { sprite: sprites.dev$sign_signVosk, dx: 13, dy: 29, palette: 0 },
	}),
	...signParts);

export const devSignVopr = registerMix(n('devSignVopr'),
	mixDrawSeasonal({
		summer: { sprite: sprites.dev$sign_signVopr, dx: 13, dy: 29, palette: 0 },
		winter: { sprite: sprites.dev$sign_signVopr, dx: 13, dy: 29, palette: 0 },
	}),
	...signParts);

export const devSignStrelki = registerMix(n('devSignStrelki'),
	mixDrawSeasonal({
		summer: { sprite: sprites.dev$sign_signStrelki, dx: 13, dy: 29, palette: 0 },
		winter: { sprite: sprites.dev$sign_signStrelki, dx: 13, dy: 29, palette: 0 },
	}),
	...signParts);
