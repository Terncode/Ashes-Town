import * as sprites from '../../../generated/sprites';
import { mixColliderRounded } from '../mixins';
import { doodad, n } from '../register';

const gascanCollider = mixColliderRounded(-8, -8, 16, 16, 1);
export const gascanLeft = doodad(n('gascanLeft'),
	sprites.misc8$canister_canisterLeft, 9, 23, 0, gascanCollider);
export const gascanLeftLong = doodad(n('gascanLeftLong'),
	sprites.misc8$canister_canisterLeftLong, 19, 23, 0, gascanCollider);
export const gascanLeftAngle = doodad(n('gascanLeftAngle'),
	sprites.misc8$canister_canisterLeftAngle, 11, 24, 0, gascanCollider);
export const gascanLeftLongAngle = doodad(n('gascanLeftLongAngle'),
	sprites.misc8$canister_canisterLeftLongAngle, 11, 24, 0, gascanCollider);
export const gascanRight = doodad(n('gascanRight'),
	sprites.misc8$canister_canisterRight, 9, 23, 0, gascanCollider);
export const gascanRightLong = doodad(n('gascanRightLong'),
	sprites.misc8$canister_canisterRightLong, 19, 23, 0, gascanCollider);
export const gascanRightAngle = doodad(n('gascanRightAngle'),
	sprites.misc8$canister_canisterRightAngle, 11, 24, 0, gascanCollider);
export const gascanRightLongAngle = doodad(n('gascanRightLongAngle'),
	sprites.misc8$canister_canisterRightLongAngle, 11, 24, 0, gascanCollider);
export const gascanUp = doodad(n('gascanUp'),
	sprites.misc8$canister_canisterUp, 4, 27, 0, gascanCollider);
export const gascanUpLong = doodad(n('gascanUpLong'),
	sprites.misc8$canister_canisterUpLong, 14, 37, 0, gascanCollider);
export const gascanDown = doodad(n('gascanDown'),
	sprites.misc8$canister_canisterDown, 4, 30, 0, gascanCollider);
export const gascanDownLong = doodad(n('gascanDownLong'),
	sprites.misc8$canister_canisterDownLong, 4, 30, 0, gascanCollider);

export const gascan2Left = doodad(n('gascan2Left'),
	sprites.misc8$canister_canisterLeft, 9, 23, 1, gascanCollider);
export const gascan2LeftLong = doodad(n('gascan2LeftLong'),
	sprites.misc8$canister_canisterLeftLong, 19, 23, 1, gascanCollider);
export const gascan2LeftAngle = doodad(n('gascan2LeftAngle'),
	sprites.misc8$canister_canisterLeftAngle, 11, 24, 1, gascanCollider);
export const gascan2LeftLongAngle = doodad(n('gascan2LeftLongAngle'),
	sprites.misc8$canister_canisterLeftLongAngle, 11, 24, 1, gascanCollider);
export const gascan2Right = doodad(n('gascan2Right'),
	sprites.misc8$canister_canisterRight, 9, 23, 1, gascanCollider);
export const gascan2RightLong = doodad(n('gascan2RightLong'),
	sprites.misc8$canister_canisterRightLong, 19, 23, 1, gascanCollider);
export const gascan2RightAngle = doodad(n('gascan2RightAngle'),
	sprites.misc8$canister_canisterRightAngle, 11, 24, 1, gascanCollider);
export const gascan2RightLongAngle = doodad(n('gascan2RightLongAngle'),
	sprites.misc8$canister_canisterRightLongAngle, 11, 24, 1, gascanCollider);
export const gascan2Up = doodad(n('gascan2Up'),
	sprites.misc8$canister_canisterUp, 4, 27, 1, gascanCollider);
export const gascan2UpLong = doodad(n('gascan2UpLong'),
	sprites.misc8$canister_canisterUpLong, 14, 37, 1, gascanCollider);
export const gascan2Down = doodad(n('gascan2Down'),
	sprites.misc8$canister_canisterDown, 4, 30, 1, gascanCollider);
export const gascan2DownLong = doodad(n('gascan2DownLong'),
	sprites.misc8$canister_canisterDownLong, 4, 30, 1, gascanCollider);
//tall, specific placements:
export const gascanLeftLongAngleTall1 = doodad(n('gascanLeftLongAngleTall1'),
	sprites.misc8$canister_canisterLeftLongAngle, 11, 39, 0, gascanCollider);

const gastankColliderSmall = mixColliderRounded(-13, -10, 27, 17, 4);
const gastankColliderTall = mixColliderRounded(-10, -10, 21, 17, 4);
const gastankColliderBig = mixColliderRounded(-19, -10, 39, 17, 4);
export const gastankSmall = doodad(n('gastankSmall'),
	sprites.misc8$tank_tankSmall, 8, 27, 0, gastankColliderSmall);
export const gastankTall = doodad(n('gastankTall'),
	sprites.misc8$tank_tankTall, 6, 44, 0, gastankColliderTall);
export const gastankBig = doodad(n('gastankBig'),
	sprites.misc8$tank_tankBig, 12, 54, 0, gastankColliderBig);
export const gastank2Small = doodad(n('gastank2Small'),
	sprites.misc8$tank_tankSmall, 8, 27, 1, gastankColliderSmall);
export const gastank2Tall = doodad(n('gastank2Tall'),
	sprites.misc8$tank_tankTall, 6, 44, 1, gastankColliderTall);
export const gastank2Big = doodad(n('gastank2Big'),
	sprites.misc8$tank_tankBig, 12, 54, 1, gastankColliderBig);
export const gastank3Small = doodad(n('gastank3Small'),
	sprites.misc8$tank_tankSmall, 8, 27, 2, gastankColliderSmall);
export const gastank3Tall = doodad(n('gastank3Tall'),
	sprites.misc8$tank_tankTall, 6, 44, 2, gastankColliderTall);
export const gastank3Big = doodad(n('gastank3Big'),
	sprites.misc8$tank_tankBig, 12, 54, 2, gastankColliderBig);

