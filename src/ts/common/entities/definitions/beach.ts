import * as sprites from '../../../generated/sprites';
import { WalkableState } from '../../interfaces/interfaces';
import { mixColliderRect, mixWalkableFlags } from '../mixins';
import { doodad, n } from '../register';

const benchHCol = mixColliderRect(-44, -3, 83, 10, false, true);
const benchSideCol = mixColliderRect(-15, -64, 30, 65);


export const benchBack1 = doodad(n('benchBack1'),
	sprites.bench$back_back1, 37, 22, 0, benchHCol);

export const benchBack2 = doodad(n('benchBack2'),
	sprites.bench$back_back2, 37, 22, 0, benchHCol);

export const benchBack3 = doodad(n('benchBack3'),
	sprites.bench$back_back3, 37, 22, 0, benchHCol);

export const benchBack4 = doodad(n('benchBack4'),
	sprites.bench$back_back4, 37, 22, 0, benchHCol);

export const benchBack5 = doodad(n('benchBack5'),
	sprites.bench$back_back5, 37, 22, 0, benchHCol);

export const benchBack6 = doodad(n('benchBack6'),
	sprites.bench$back_back6, 37, 22, 0, benchHCol);

export const benchBack7 = doodad(n('benchBack7'),
	sprites.bench$back_back7, 37, 22, 0, benchHCol);

export const benchFront1 = doodad(n('benchFront1'),
	sprites.bench$front_front1, 37, 22, 0, benchHCol);

export const benchFront2 = doodad(n('benchFront2'),
	sprites.bench$front_front2, 37, 22, 0, benchHCol);

export const benchFront3 = doodad(n('benchFront3'),
	sprites.bench$front_front3, 37, 22, 0, benchHCol);

export const benchFront4 = doodad(n('benchFront4'),
	sprites.bench$front_front4, 37, 22, 0, benchHCol);

export const benchFront5 = doodad(n('benchFront5'),
	sprites.bench$front_front5, 37, 22, 0, benchHCol);

export const benchFront6 = doodad(n('benchFront6'),
	sprites.bench$front_front6, 37, 22, 0, benchHCol);

export const benchFront7 = doodad(n('benchFront7'),
	sprites.bench$front_front7, 37, 22, 0, benchHCol);

export const benchSeatH1 = doodad(n('benchSeatH1'),
	sprites.bench$seatH_seatH1, 36, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatH2 = doodad(n('benchSeatH2'),
	sprites.bench$seatH_seatH2, 36, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatH3 = doodad(n('benchSeatH3'),
	sprites.bench$seatH_seatH3, 36, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatH4 = doodad(n('benchSeatH4'),
	sprites.bench$seatH_seatH4, 36, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatH5 = doodad(n('benchSeatH5'),
	sprites.bench$seatH_seatH5, 36, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatH6 = doodad(n('benchSeatH6'),
	sprites.bench$seatH_seatH6, 36, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatH7 = doodad(n('benchSeatH7'),
	sprites.bench$seatH_seatH7, 36, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));


export const benchSeatV1 = doodad(n('benchSeatV1'),
	sprites.bench$seatV_seatV1, 12, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatV2 = doodad(n('benchSeatV2'),
	sprites.bench$seatV_seatV2, 12, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatV3 = doodad(n('benchSeatV3'),
	sprites.bench$seatV_seatV3, 12, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatV4 = doodad(n('benchSeatV4'),
	sprites.bench$seatV_seatV4, 12, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatV5 = doodad(n('benchSeatV5'),
	sprites.bench$seatV_seatV5, 12, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatV6 = doodad(n('benchSeatV6'),
	sprites.bench$seatV_seatV6, 12, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));

export const benchSeatV7 = doodad(n('benchSeatV7'),
	sprites.bench$seatV_seatV7, 12, 0, 0,
	mixWalkableFlags(WalkableState.Walkable | WalkableState.WoodSoft));


export const benchSideLeft1 = doodad(n('benchSideLeft1'),
	sprites.bench$side_left1, 7, 84, 0, benchSideCol);

export const benchSideLeft2 = doodad(n('benchSideLeft2'),
	sprites.bench$side_left2, 7, 84, 0, benchSideCol);

export const benchSideLeft3 = doodad(n('benchSideLeft3'),
	sprites.bench$side_left3, 7, 84, 0, benchSideCol);

export const benchSideLeft4 = doodad(n('benchSideLeft4'),
	sprites.bench$side_left4, 7, 84, 0, benchSideCol);

export const benchSideRight1 = doodad(n('benchSideRight1'),
	sprites.bench$side_right1, 8, 84, 0, benchSideCol);

export const benchSideRight2 = doodad(n('benchSideRight2'),
	sprites.bench$side_right2, 8, 84, 0, benchSideCol);

export const benchSideRight3 = doodad(n('benchSideRight3'),
	sprites.bench$side_right3, 8, 84, 0, benchSideCol);

export const benchSideRight4 = doodad(n('benchSideRight4'),
	sprites.bench$side_right3, 8, 84, 0, benchSideCol);
