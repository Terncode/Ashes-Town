import * as sprites from '../../../generated/sprites';
import { WHITE } from '../../colors';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixColliderRect, mixFlags, mixOrder, mixDrawShadowless, mixLightSprite } from '../mixins';
import { doodad, n, registerMix } from '../register';


//45
const crate1Collider = mixColliderRect(-17, -20, 33, 24);
const crate2Collider = mixColliderRect(-21, -14, 42, 18);
const crate2SideCollider = mixColliderRect(-16, -22, 34, 22);
export const crate1A = doodad(n('crate-1a'), sprites.crate_1, 16, 45, 0, crate1Collider, mixFlags(EntityFlags.Interactive), base => base.interactRange = 5);
export const crate1B = doodad(n('crate-1b'), sprites.crate_1, 16, 45, 1, crate1Collider);
export const crate1ATall = doodad(n('crate-1a-tall'), sprites.crate_1, 16, 80, 0, crate1Collider);
export const crate1ATall2 = doodad(n('crate-1a-tall2'), sprites.crate_1, 16, 75, 0, mixOrder(1));
export const crate1ATall3 = doodad(n('crate-1a-tall3'), sprites.crate_1, 16, 68, 0, mixOrder(1));
export const crate1BTall = doodad(n('crate-1b-tall'), sprites.crate_1, 16, 80, 1, crate1Collider);
export const crate1BTall2 = doodad(n('crate-1b-tall2'), sprites.crate_1, 16, 75, 1, mixOrder(1));
export const crate1BTall3 = doodad(n('crate-1b-tall3'), sprites.crate_1, 16, 68, 1, mixOrder(1));
export const crate2A = doodad(n('crate-2a'), sprites.crate_2, 15, 23, 0, crate2Collider);
export const crate2B = doodad(n('crate-2b'), sprites.crate_2, 15, 23, 1, crate2Collider);
export const crate3A = doodad(n('crate-3a'), sprites.crate_3, 15, 23, 0, crate2Collider);
export const crate3B = doodad(n('crate-3b'), sprites.crate_3, 15, 23, 1, crate2Collider);
export const crate3ATall = registerMix(n('crate-3aTall'), mixDrawShadowless(sprites.crate_3, 15, 34, 0), crate2Collider, mixOrder(1));
export const crate3BTall = registerMix(n('crate-3bTall'), mixDrawShadowless(sprites.crate_3, 15, 34, 1), crate2Collider, mixOrder(1));
export const crate3ATall2 = doodad(n('crate-3aTall2'), sprites.crate_3, 15, 54, 0, crate2Collider, mixOrder(1));
export const crate3BTall2 = doodad(n('crate-3bTall2'), sprites.crate_3, 15, 54, 1, crate2Collider, mixOrder(1));
export const crate3ASide = doodad(n('crate3ASide'), sprites.crate_3side, 9, 32, 0, crate2SideCollider);
export const crate3BSide = doodad(n('crate3BSide'), sprites.crate_3side, 9, 32, 1, crate2SideCollider);
export const crate3ASideTall = registerMix(n('crate3ASideTall'), mixDrawShadowless(sprites.crate_3side, 9, 41, 0), crate2SideCollider, mixOrder(1));
export const crate3BSideTall = registerMix(n('crate3BSideTall'), mixDrawShadowless(sprites.crate_3side, 9, 41, 1), crate2SideCollider, mixOrder(1));
export const boxPassword = doodad(n('box-password'), sprites.box_password, 15, 23, 0, crate2Collider);

export const crateXmasWeapons = doodad(n('crateXmasWeapons'), sprites.crate_bigopenxmas, 18, 61, 0, mixLightSprite(sprites.bigopenxmas_lights, WHITE, 18, 61), mixColliderRect(-15, -20, 30, 20), mixFlags(EntityFlags.Interactive), base => base.interactRange = 5);

export const crate2ATall = registerMix(n('crate-2aTall'), mixDrawShadowless(sprites.crate_2, 15, 31, 0), mixColliderRect(-14, -14, 29, 14), mixOrder(1));
export const crate2BTall = registerMix(n('crate-2bTall'), mixDrawShadowless(sprites.crate_2, 15, 31, 1), mixColliderRect(-14, -14, 29, 14), mixOrder(1));

export const crateCover1 = doodad(n('crateCover1'), sprites.crate_coverBig, 16, 46, 0, mixOrder(1));
export const crateCover2 = doodad(n('crateCover2'), sprites.crate_coverBig, 16, 46, 1, mixOrder(1));
export const crateCover3 = doodad(n('crateCover3'), sprites.crate_coverBig, 16, 46, 2, mixOrder(1));
export const crateCover4 = doodad(n('crateCover4'), sprites.crate_coverBig, 16, 46, 3, mixOrder(1));
export const crateCover1Tall = doodad(n('crateCover1Tall'), sprites.crate_coverBig, 16, 81, 0, mixOrder(1));
export const crateCover2Tall = doodad(n('crateCover2Tall'), sprites.crate_coverBig, 16, 81, 1, mixOrder(1));
export const crateCover3Tall = doodad(n('crateCover3Tall'), sprites.crate_coverBig, 16, 81, 2, mixOrder(1));
export const crateCover4Tall = doodad(n('crateCover4Tall'), sprites.crate_coverBig, 16, 81, 3, mixOrder(1));
export const crateCover4Tall2 = doodad(n('crateCover4Tall2'), sprites.crate_coverBig, 16, 76, 3, mixOrder(2));

export const crateEnclave = doodad(n('crateEnclave'), sprites.crate_enclave, 18, 23, 0, crate2Collider);
export const crateEnclaveTall = doodad(n('crateEnclaveTall'), sprites.crate_enclave, 18, 31, 0, crate2Collider, mixOrder(1));
export const crateEnclaveTall2 = doodad(n('crateEnclaveTall2'), sprites.crate_enclave, 18, 36, 0, crate2Collider, mixOrder(1));
//const rockMinimap = mixMinimap(0x78716aff, rect(0, 0, 1, 1));
