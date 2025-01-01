import { tileWidth, tileHeight } from '../../constants';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixColliderRect, mixFlags, modifyCollidersToNoneFlyable, mixColliders,
	taperColliderNE, taperColliderNW, taperColliderSE, taperColliderSW, mixBounds,
	mixTrigger, mixInteract, collider, 
	mixColliderRounded} from '../mixins';
import { rotateColliders } from '../mixins';
import { cliffTall, woodenFenceTall } from '../quickMix';
import { registerMix, n } from '../register';

export const noflyarea1x1 = registerMix(n('noflyarea1x1'),
	mixColliderRect(0, 0, 1 * tileWidth, 1 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());

export const noflyarea1x2 = registerMix(n('noflyarea1x2'),
	mixColliderRect(0, 0, 1 * tileWidth, 2 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());

export const noflyarea1x3 = registerMix(n('noflyarea1x3'),
	mixColliderRect(0, 0, 1 * tileWidth, 3 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());

export const noflyarea1x4 = registerMix(n('noflyarea1x4'),
	mixColliderRect(0, 0, 1 * tileWidth, 4 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());

export const noflyarea2x1 = registerMix(n('noflyarea2x1'),
	mixColliderRect(0, 0, 2 * tileWidth, 1 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());

export const noflyarea3x1 = registerMix(n('noflyarea3x1'),
	mixColliderRect(0, 0, 3 * tileWidth, 1 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());

export const noflyarea4x1 = registerMix(n('noflyarea4x1'),
	mixColliderRect(0, 0, 4 * tileWidth, 1 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());

export const noflyarea2x2 = registerMix(n('noflyarea2x2'),
	mixColliderRect(0, 0, 2 * tileWidth, 2 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());

export const noflyarea3x3 = registerMix(n('noflyarea3x3'),
	mixColliderRect(0, 0, 3 * tileWidth, 3 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable());

export const noflyarea4x4 = registerMix(n('noflyarea4x4'),
	mixColliderRect(0, 0, 4 * tileWidth, 4 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY), modifyCollidersToNoneFlyable
	());

export const collider1x1NEnofly = registerMix(n('collider1x1NEnofly'),
	mixColliders( ...taperColliderNE(0, 0, 32, 24)));
export const collider1x1NWnofly = registerMix(n('collider1x1NWnofly'),
	mixColliders( ...taperColliderNW(0, 0, 32, 24)));
export const collider1x1SEnofly = registerMix(n('collider1x1SEnofly'),
	mixColliders( ...taperColliderSE(0, 0, 32, 24)));
export const collider1x1SWnofly = registerMix(n('collider1x1SWnofly'),
	mixColliders( ...taperColliderSW(0, 0, 32, 24)));

export const collider1x1NE = registerMix(n('collider1x1NE'),
	mixColliders( ...taperColliderNE(0, 0, 32, 24, false)));
export const collider1x1NW = registerMix(n('collider1x1NW'),
	mixColliders( ...taperColliderNW(0, 0, 32, 24, false)));
export const collider1x1SE = registerMix(n('collider1x1SE'),
	mixColliders( ...taperColliderSE(0, 0, 32, 24, false)));
export const collider1x1SW = registerMix(n('collider1x1SW'),
	mixColliders( ...taperColliderSW(0, 0, 32, 24, false)));

export const colliderFence = registerMix(n('colliderFence'),
	mixColliderRect(-12, -3, 24, 6, woodenFenceTall),
	mixFlags(EntityFlags.StaticY));
export const collider05 = registerMix(n('collider-05'),
	mixColliderRect(0, 0, 0.5 * tileWidth, 0.5 * tileHeight, false, true),
	mixFlags(EntityFlags.StaticY));
export const collider05nofly = registerMix(n('collider-05nofly'),
	mixColliderRect(0, 0, 0.5 * tileWidth, 0.5 * tileHeight, true, true),
	mixFlags(EntityFlags.StaticY));
export const collider05wide = registerMix(n('collider-05wide'),
	mixColliderRect(0, 0, 1 * tileWidth, 0.5 * tileHeight, false, true),
	mixFlags(EntityFlags.StaticY));
export const collider3x05 = registerMix(n('collider-3x05'),
	mixColliderRect(0, 0, 3 * tileWidth, 0.5 * tileHeight, false, true),
	mixFlags(EntityFlags.StaticY));
export const collider3x075 = registerMix(n('collider-3x075'),
	mixColliderRect(0, 0, 3 * tileWidth, 0.75 * tileHeight, false, true),
	mixFlags(EntityFlags.StaticY));
export const collider3xThin = registerMix(n('collider3xThin'),
	mixColliderRect(0, 0, 3 * tileWidth, 8, false, true), mixFlags(EntityFlags.StaticY));
export const collider1x1 = registerMix('collider-1x1',
	mixColliderRect(0, 0, 1 * tileWidth, 1 * tileHeight, false, true),
	mixBounds(0, 0, 1 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x1 = registerMix('collider-2x1',
	mixColliderRect(0, 0, 2 * tileWidth, 1 * tileHeight, false, true),
	mixBounds(0, 0, 2 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider3x1 = registerMix('collider-3x1',
	mixColliderRect(0, 0, 3 * tileWidth, 1 * tileHeight, false, true),
	mixBounds(0, 0, 3 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x2 = registerMix('collider-1x2',
	mixColliderRect(0, 0, 1 * tileWidth, 2 * tileHeight, false, true),
	mixBounds(0, 0, 1 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x3 = registerMix('collider-1x3',
	mixColliderRect(0, 0, 1 * tileWidth, 3 * tileHeight, false, true),
	mixBounds(0, 0, 1 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider3x1nofly = registerMix(n('collider-3x1nofly'),
	mixColliderRect(0, 0, 3 * tileWidth, 1 * tileHeight, true, true),
	mixBounds(0, 0, 3 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider3x2nofly = registerMix(n('collider-3x2nofly'),
	mixColliderRect(0, 0, 3 * tileWidth, 2 * tileHeight, true, true),
	mixBounds(0, 0, 3 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x2nofly = registerMix(n('collider-2x2nofly'),
	mixColliderRect(0, 0, 2 * tileWidth, 2 * tileHeight, true, true),
	mixBounds(0, 0, 2 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x2 = registerMix(n('collider-2x2'),
	mixColliderRect(0, 0, 2 * tileWidth, 2 * tileHeight, false, true),
	mixBounds(0, 0, 2 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x1nofly = registerMix(n('collider-4x1nofly'),
	mixColliderRect(0, 0, 4 * tileWidth, 1 * tileHeight, true, true),
	mixBounds(0, 0, 4 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x1 = registerMix(n('collider-4x1'),
	mixColliderRect(0, 0, 4 * tileWidth, 1 * tileHeight, false, true),
	 mixBounds(0, 0, 4 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x4nofly = registerMix(n('collider-2x4nofly'),
	mixColliderRect(0, 0, 2 * tileWidth, 4 * tileHeight, true, true),
	mixBounds(0, 0, 2 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x4 = registerMix(n('collider-2x4'),
	mixColliderRect(0, 0, 2 * tileWidth, 4 * tileHeight, false, true),
	mixBounds(0, 0, 2 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x2nofly = registerMix(n('collider-4x2nofly'),
	mixColliderRect(0, 0, 4 * tileWidth, 2 * tileHeight, true, true),
	mixBounds(0, 0, 4 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x2 = registerMix(n('collider-4x2'),
	mixColliderRect(0, 0, 4 * tileWidth, 2 * tileHeight, false, true),
	mixBounds(0, 0, 4 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x4nofly = registerMix(n('collider-1x4nofly'),
	mixColliderRect(0, 0, 1 * tileWidth, 4 * tileHeight, true, true),
	mixBounds(0, 0, 1 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x4 = registerMix(n('collider-1x4'),
	mixColliderRect(0, 0, 1 * tileWidth, 4 * tileHeight, false, true),
	mixBounds(0, 0, 1 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x3nofly = registerMix(n('collider-1x3nofly'),
	mixColliderRect(0, 0, 1 * tileWidth, 3 * tileHeight, true, true),
	mixBounds(0, 0, 1 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x3 = registerMix(n('collider-2x3'),
	mixColliderRect(0, 0, 2 * tileWidth, 3 * tileHeight, false, true),
	mixBounds(0, 0, 2 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x3nofly = registerMix(n('collider-2x3nofly'),
	mixColliderRect(0, 0, 2 * tileWidth, 3 * tileHeight, true, true),
	mixBounds(0, 0, 2 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x1nofly = registerMix(n('collider-105x1nofly'),
	mixColliderRect(0, 0, 1.5 * tileWidth, 1 * tileHeight, true, true),
	mixBounds(0, 0, 1.5 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x2nofly = registerMix(n('collider-105x2nofly'),
	mixColliderRect(0, 0, 1.5 * tileWidth, 2 * tileHeight, true, true),
	mixBounds(0, 0, 1.5 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x3nofly = registerMix(n('collider-105x3nofly'),
	mixColliderRect(0, 0, 1.5 * tileWidth, 3 * tileHeight, true, true),
	mixBounds(0, 0, 1.5 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x1 = registerMix(n('collider-105x1'),
	mixColliderRect(0, 0, 1.5 * tileWidth, 1 * tileHeight, false, true),
	mixBounds(0, 0, 1.5 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x2 = registerMix(n('collider-105x2'),
	mixColliderRect(0, 0, 1.5 * tileWidth, 2 * tileHeight, false, true),
	mixBounds(0, 0, 1.5 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider105x3 = registerMix(n('collider-105x3'),
	mixColliderRect(0, 0, 1.5 * tileWidth, 3 * tileHeight, false, true),
	mixBounds(0, 0, 1.5 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const colliderStableDoor = registerMix(n('collider-stable-door'),
	mixColliderRect(0, -1, 2 * tileWidth, 7, true, true),
	mixFlags(EntityFlags.StaticY), mixTrigger(0, -1, 2 * tileWidth, 7, true));
export const collider1x1nofly = registerMix(n('collider-1x1nofly'),
	mixColliderRect(0, 0, 1 * tileWidth, 1 * tileHeight, true, true),
	mixBounds(0, 0, 1 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x1nofly = registerMix(n('collider-2x1nofly'),
	mixColliderRect(0, 0, 2 * tileWidth, 1 * tileHeight, true, true),
	 mixBounds(0, 0, 2 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider1x2nofly = registerMix(n('collider-1x2nofly'),
	mixColliderRect(0, 0, 1 * tileWidth, 2 * tileHeight, true, true),
	mixBounds(0, 0, 1 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider3x1interactable = registerMix(n('collider-3x1interactable'),
	mixInteract(0, 0, 3 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x1interactable = registerMix(n('collider-2x1interactable'),
	mixInteract(0, 0, 2 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider3x3nofly = registerMix(n('collider-3x3nofly'),
	mixColliderRect(0, 0, 3 * tileWidth, 3 * tileHeight, true, true),
	mixBounds(0, 0, 3 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x3nofly = registerMix(n('collider-4x3nofly'),
	mixColliderRect(0, 0, 4 * tileWidth, 3 * tileHeight, true, true),
	mixBounds(0, 0, 4 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x4nofly = registerMix(n('collider-4x4nofly'),
	mixColliderRect(0, 0, 4 * tileWidth, 4 * tileHeight, true, true),
	mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x4 = registerMix(n('collider-4x4'),
	mixColliderRect(0, 0, 4 * tileWidth, 4 * tileHeight, false, true),
	mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));

export const collider4x125 = registerMix(n('collider-4x125'),
	mixColliderRect(0, 0, 4 * tileWidth, 30, false, true),
	mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x125nofly = registerMix(n('collider-4x125nofly'),
	mixColliderRect(0, 0, 4 * tileWidth, 30, true, true),
	mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider4x09 = registerMix(n('collider-4x09'),
	mixColliderRect(0, 0, 4 * tileWidth, 9, false, true),
	mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider2x105 = registerMix(n('collider-2x105'),
	mixColliderRect(0, 0, 2 * tileWidth, 36, false, true),
	mixBounds(0, 0, 4 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));

export const collider125x1nofly = registerMix(n('collider-125x1nofly'),
	mixColliderRect(0, 0, 1.25 * tileWidth, 1 * tileHeight, true, true),
	mixBounds(0, 0, 1.5 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x2nofly = registerMix(n('collider-125x2nofly'),
	mixColliderRect(0, 0, 1.25 * tileWidth, 2 * tileHeight, true, true),
	mixBounds(0, 0, 1.5 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x3nofly = registerMix(n('collider-125x3nofly'),
	mixColliderRect(0, 0, 1.25 * tileWidth, 3 * tileHeight, true, true),
	mixBounds(0, 0, 1.5 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x4nofly = registerMix(n('collider-125x4nofly'),
	mixColliderRect(0, 0, 1.25 * tileWidth, 4 * tileHeight, true, true),
	mixBounds(0, 0, 1.5 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));

export const collider125x1 = registerMix(n('collider-125x1'),
	mixColliderRect(0, 0, 1.5 * tileWidth, 1 * tileHeight, false, true),
	mixBounds(0, 0, 1.25 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x2 = registerMix(n('collider-125x2'),
	mixColliderRect(0, 0, 1.5 * tileWidth, 2 * tileHeight, false, true),
	mixBounds(0, 0, 1.25 * tileWidth, 2 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x3 = registerMix(n('collider-125x3'),
	mixColliderRect(0, 0, 1.5 * tileWidth, 3 * tileHeight, false, true),
	mixBounds(0, 0, 1.25 * tileWidth, 3 * tileHeight), mixFlags(EntityFlags.StaticY));
export const collider125x4 = registerMix(n('collider-125x4'),
	mixColliderRect(0, 0, 1.5 * tileWidth, 4 * tileHeight, false, true),
	mixBounds(0, 0, 1.25 * tileWidth, 4 * tileHeight), mixFlags(EntityFlags.StaticY));

export const colliderCargoDoorDiagLeft = registerMix(n(`colliderCargoDoorDiagLeft`),
	mixColliders(...rotateColliders([collider(0, 0, 50, 32, true, true)], 30))
);
export const colliderCargoDoorDiagRight = registerMix(n(`colliderCargoDoorDiagRight`),
	mixColliders(...rotateColliders([collider(0, 0, 50, 32, true, true)], 330))
);

export const collider45deg = registerMix(n(`collider-45deg`),
	mixColliders(
		...rotateColliders([
			collider(-15, -7, 50, 25, false, true)], 45/* degrees */     /*, x, y anchor*/))
);
export const coltest1 = registerMix(n('coltest2'),
	mixColliders(
		...taperColliderSE(-16, -12, 32, 24, cliffTall),
		//collider(-19, 22, 35, 24 * 2 + 7, cliffTall),
		...taperColliderNW(-16, 12, 32, 24, cliffTall),
	));

//special
export const colliderCargoV = registerMix(n('colliderCargoV'),
	mixColliderRect(0, 0, 27, 106, true, false), mixFlags(EntityFlags.StaticY));

export const colliderUtilityPole = registerMix(n('collider-utilityPole'),
	mixColliderRounded(0, 0, 1 * tileWidth, 0.5 * tileHeight, 6, true),
	 mixBounds(0, 0, 1.5 * tileWidth, 1 * tileHeight), mixFlags(EntityFlags.StaticY));

export const colliderMotelBaseNoFly = registerMix(n('collider-motelBaseNoFly'),
	mixColliderRect(0, 0, 32, 26, true, true), modifyCollidersToNoneFlyable());
