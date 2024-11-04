import * as sprites from '../../../generated/sprites';
import { EntityFlags, WalkableState } from '../../interfaces/interfaces';
import { mixColliderRect, mixCover, mixOrder, mixFlags,
	mixDrawShadow, mixWalkableFlags } from '../mixins';
import { doodad, n, registerMix } from '../register';

const cargoDoorClosed = mixColliderRect(-58, -21, 114, 25);
const cargoDoorHalf = 	mixColliderRect(-2, -21, 54, 25, true, false);

const cargoSeeThroughDoors = mixCover(-48, -72, 96, 60);
const cargoSeeThroughRoof = mixCover(-48, -258, 96, 228);
/*const cargoV = mixColliders(
	collider(-59, -202, 116, 68),
	collider(-59, -134, 116, 68),
	collider(-59, -66, 116, 70)
);
const cargoH = mixColliderRect(-136, -87, 272, 100);


const cargoTopwalls = mixColliders(
	collider(-58, -202, 24, 206),
	collider(32, -202, 24, 206),
);
*/


export const cargoVRedFloor = doodad(n('cargoVRedFloor'),
	sprites.cargo_floor, 42, -6, 0, mixWalkableFlags(WalkableState.Metal));

export const cargoVRedTopwalls = doodad(n('cargoVRedTopwalls'),
	sprites.cargo_topwalls, 51, 272, 0, mixOrder(1));

export const cargoVRedSidewalls = doodad(n('cargoVRedSidewalls'),
	sprites.cargo_sidewalls, 51, 75, 0, mixOrder(1));

export const cargoVRedRoof = doodad(n('cargoVRedRoof'),
	sprites.cargo_roof, 43, 265, 0, mixOrder(3),
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughRoof);

export const cargoVRedDoorsFrontClosed = doodad(n('cargoVRedDoorsFrontClosed'),
	sprites.cargo_frontClosed, 47, 81, 0, mixOrder(4),
	cargoDoorClosed, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVRedDoorsFrontHalf = doodad(n('cargoVRedDoorsFrontHalf'),
	sprites.cargo_frontHalf, 81, 81, 0, mixOrder(4),
	cargoDoorHalf, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVRedDoorsFrontOpen = doodad(n('cargoVRedDoorsFrontOpen'),
	sprites.cargo_frontOpen, 81, 81, 0, mixOrder(4));

export const cargoVRedDoorsBackHalf = doodad(n('cargoVRedDoorsBackHalf'),
	sprites.cargo_backHalf, 78, 91, 0, cargoDoorHalf,
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVRedDoorsBackOpen = doodad(n('cargoVRedDoorsBackOpen'),
	sprites.cargo_backOpen, 78, 91, 0);

export const cargoHRed = doodad(n('cargoHRed'),
	sprites.cargo_horizontal, 127, 154, 0, mixFlags(EntityFlags.SeeThrough));

export const cargoVRed = doodad(n('cargoVRed'),
	sprites.cargo_vertical, 51, 269, 0, mixFlags(EntityFlags.SeeThrough));

export const cargoHRedTall = doodad(n('cargoHRedTall'),
	sprites.cargo_horizontal, 127, 237, 0, mixOrder(9), mixFlags(EntityFlags.SeeThrough));

export const cargoVRedTall = doodad(n('cargoVRedTall'),
	sprites.cargo_vertical, 51, 352, 0, mixOrder(9), mixFlags(EntityFlags.SeeThrough));

export const cargoVBlueFloor = doodad(n('cargoVBlueFloor'),
	sprites.cargo_floor, 42, -6, 1, mixWalkableFlags(WalkableState.Metal));

export const cargoVBlueTopwalls = doodad(n('cargoVBlueTopwalls'),
	sprites.cargo_topwalls, 51, 272, 1, mixOrder(1));

export const cargoVBlueSidewalls = doodad(n('cargoVBlueSidewalls'),
	sprites.cargo_sidewalls, 51, 75, 1, mixOrder(1));

export const cargoVBlueRoof = doodad(n('cargoVBlueRoof'),
	sprites.cargo_roof, 43, 265, 1, mixOrder(3),
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughRoof);

export const cargoVBlueDoorsFrontClosed = doodad(n('cargoVBlueDoorsFrontClosed'),
	sprites.cargo_frontClosed, 47, 81, 1, mixOrder(4),
	cargoDoorClosed, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVBlueDoorsFrontHalf = doodad(n('cargoVBlueDoorsFrontHalf'),
	sprites.cargo_frontHalf, 81, 81, 1, mixOrder(4), cargoDoorHalf,
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVBlueDoorsFrontOpen = doodad(n('cargoVBlueDoorsFrontOpen'),
	sprites.cargo_frontOpen, 81, 81, 1, mixOrder(4));

export const cargoVBlueDoorsBackHalf = doodad(n('cargoVBlueDoorsBackHalf'),
	sprites.cargo_backHalf, 78, 91, 1, cargoDoorHalf,
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVBlueDoorsBackOpen = doodad(n('cargoVBlueDoorsBackOpen'),
	sprites.cargo_backOpen, 78, 91, 1);

export const cargoHBlue = doodad(n('cargoHBlue'),
	sprites.cargo_horizontal, 127, 154, 1, mixFlags(EntityFlags.SeeThrough));

export const cargoVBlue = doodad(n('cargoVBlue'),
	sprites.cargo_vertical, 51, 269, 1, mixFlags(EntityFlags.SeeThrough));

export const cargoHBlueTall = doodad(n('cargoHBlueTall'),
	sprites.cargo_horizontal, 127, 237, 1, mixOrder(9), mixFlags(EntityFlags.SeeThrough));

export const cargoVBlueTall = doodad(n('cargoVBlueTall'),
	sprites.cargo_vertical, 51, 352, 1, mixOrder(9), mixFlags(EntityFlags.SeeThrough
	));


export const cargoVYellowFloor = doodad(n('cargoVYellowFloor'),
	sprites.cargo_floor, 42, -6, 2, mixWalkableFlags(WalkableState.Metal));

export const cargoVYellowTopwalls = doodad(n('cargoVYellowTopwalls'),
	sprites.cargo_topwalls, 51, 272, 2, mixOrder(1));

export const cargoVYellowSidewalls = doodad(n('cargoVYellowSidewalls'),
	sprites.cargo_sidewalls, 51, 75, 2, mixOrder(1));

export const cargoVYellowRoof = doodad(n('cargoVYellowRoof'),
	sprites.cargo_roof, 43, 265, 2, mixOrder(3),
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughRoof);

export const cargoVYellowDoorsFrontClosed = doodad(n('cargoVYellowDoorsFrontClosed'),
	sprites.cargo_frontClosed, 47, 81, 2, mixOrder(4),
	cargoDoorClosed, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVYellowDoorsFrontHalf = doodad(n('cargoVYellowDoorsFrontHalf'),
	sprites.cargo_frontHalf, 81, 81, 2, mixOrder(4),
	cargoDoorHalf, mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVYellowDoorsFrontOpen = doodad(n('cargoVYellowDoorsFrontOpen'),
	sprites.cargo_frontOpen, 81, 81, 2, mixOrder(4));

export const cargoVYellowDoorsBackHalf = doodad(n('cargoVYellowDoorsBackHalf'),
	sprites.cargo_backHalf, 78, 91, 2, cargoDoorHalf,
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVYellowDoorsBackOpen = doodad(n('cargoVYellowDoorsBackOpen'),
	sprites.cargo_backOpen, 78, 91, 2);

export const cargoHYellow = doodad(n('cargoHYellow'),
	sprites.cargo_horizontal, 127, 154, 2, mixFlags(EntityFlags.SeeThrough));

export const cargoVYellow = doodad(n('cargoVYellow'),
	sprites.cargo_vertical, 51, 269, 2, mixFlags(EntityFlags.SeeThrough));

export const cargoHYellowTall = doodad(n('cargoHYellowTall'),
	sprites.cargo_horizontal, 127, 237, 2, mixOrder(9), mixFlags(EntityFlags.SeeThrough));

export const cargoVYellowTall = doodad(n('cargoVYellowTall'),
	sprites.cargo_vertical, 51, 352, 2, mixOrder(9), mixFlags(EntityFlags.SeeThrough));


export const cargoVGreenFloor = doodad(n('cargoVGreenFloor'),
	sprites.cargo_floor, 42, -6, 3, mixWalkableFlags(WalkableState.Metal));

export const cargoVGreenTopwalls = doodad(n('cargoVGreenTopwalls'),
	sprites.cargo_topwalls, 51, 272, 3, mixOrder(1));

export const cargoVGreenSidewalls = doodad(n('cargoVGreenSidewalls'),
	sprites.cargo_sidewalls, 51, 75, 3, mixOrder(1));

export const cargoVGreenRoof = doodad(n('cargoVGreenRoof'),
	sprites.cargo_roof, 43, 265, 3, mixOrder(3), mixFlags(EntityFlags.SeeThrough),
	cargoSeeThroughRoof);

export const cargoVGreenDoorsFrontClosed = doodad(n('cargoVGreenDoorsFrontClosed'),
	sprites.cargo_frontClosed, 47, 81, 3, mixOrder(4), cargoDoorClosed,
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVGreenDoorsFrontHalf = doodad(n('cargoVGreenDoorsFrontHalf'),
	sprites.cargo_frontHalf, 81, 81, 3, mixOrder(4), cargoDoorHalf,
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVGreenDoorsFrontOpen = doodad(n('cargoVGreenDoorsFrontOpen'),
	sprites.cargo_frontOpen, 81, 81, 3, mixOrder(4));

export const cargoVGreenDoorsBackHalf = doodad(n('cargoVGreenDoorsBackHalf'),
	sprites.cargo_backHalf, 78, 91, 3, cargoDoorHalf,
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVGreenDoorsBackOpen = doodad(n('cargoVGreenDoorsBackOpen'),
	sprites.cargo_backOpen, 78, 91, 3);

export const cargoHGreen = doodad(n('cargoHGreen'),
	sprites.cargo_horizontal, 127, 154, 3, mixFlags(EntityFlags.SeeThrough));

export const cargoVGreen = doodad(n('cargoVGreen'),
	sprites.cargo_vertical, 51, 269, 3, mixFlags(EntityFlags.SeeThrough));

export const cargoHGreenTall = doodad(n('cargoHGreenTall'),
	sprites.cargo_horizontal, 127, 237, 3, mixOrder(9), mixFlags(EntityFlags.SeeThrough));

export const cargoVGreenTall = doodad(n('cargoVGreenTall'),
	sprites.cargo_vertical, 51, 352, 3, mixOrder(9), mixFlags(EntityFlags.SeeThrough));

export const cargoVDoorsBackClosed = doodad(n('cargoVDoorsBackClosed'),
	sprites.cargo_backClosed, 42, 74, 0, cargoDoorClosed,
	mixFlags(EntityFlags.SeeThrough), cargoSeeThroughDoors);

export const cargoVInnerShadow = registerMix(n('cargoVInnerShadow'),
	mixDrawShadow(sprites.cargo_innershadow, 42, 72), mixOrder(2));


export const cargoHRust1 = doodad(n('cargoHRust1'),
	sprites.cargo$rust_rustHorizontal1, 125, 152, 0,
	mixOrder(5), mixFlags(EntityFlags.SeeThrough));

export const cargoHRust2 = doodad(n('cargoHRust2'),
	sprites.cargo$rust_rustHorizontal2, 122, 152, 0,
	mixOrder(5), mixFlags(EntityFlags.SeeThrough));

export const cargoHRust3 = doodad(n('cargoHRust3'),
	sprites.cargo$rust_rustHorizontal3, 105, 152, 0,
	mixOrder(5), mixFlags(EntityFlags.SeeThrough));

export const cargoVRust1 = doodad(n('cargoVRust1'),
	sprites.cargo$rust_rustVertical1, -3, 194-8, 0,
	mixOrder(5), mixFlags(EntityFlags.SeeThrough));

export const cargoVRust2 = doodad(n('cargoVRust2'),
	sprites.cargo$rust_rustVertical2, 49, 140, 0,
	mixOrder(5), mixFlags(EntityFlags.SeeThrough));

export const cargoVRust3 = doodad(n('cargoVRust3'),
	sprites.cargo$rust_rustVertical3, -9, 103, 0,
	mixOrder(5), mixFlags(EntityFlags.SeeThrough));

export const cargoVRustFrontLeft = doodad(n('cargoVRustFrontLeft'),
	sprites.cargo$rust_rustFrontLeft, 45, 82, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));

export const cargoVRustFrontRight = doodad(n('cargoVRustFrontRight'),
	sprites.cargo$rust_rustFrontRight, 0, 23, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));

export const cargoVRustFrontLeft2 = doodad(n('cargoVRustFrontLeft2'),
	sprites.cargo$rust_rustFrontLeft, 45, 79, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));

export const cargoVRustFrontRight2 = doodad(n('cargoVRustFrontRight2'),
	sprites.cargo$rust_rustFrontRight, 0, 20, 0, mixOrder(5), mixFlags(EntityFlags.SeeThrough));


export const cargoHRust1Tall = doodad(n('cargoHRust1Tall'),
	sprites.cargo$rust_rustHorizontal1, 125, 152+83, 0,
	mixOrder(10), mixFlags(EntityFlags.SeeThrough));

export const cargoHRust2Tall = doodad(n('cargoHRust2Tall'),
	sprites.cargo$rust_rustHorizontal2, 122, 152+83, 0,
	mixOrder(10), mixFlags(EntityFlags.SeeThrough));

export const cargoHRust3Tall = doodad(n('cargoHRust3Tall'),
	sprites.cargo$rust_rustHorizontal3, 105, 152+83, 0,
	mixOrder(10), mixFlags(EntityFlags.SeeThrough));

export const cargoVRust1Tall = doodad(n('cargoVRust1Tall'),
	sprites.cargo$rust_rustVertical1, -3, 194+83-8, 0,
	mixOrder(10), mixFlags(EntityFlags.SeeThrough));

export const cargoVRust2Tall = doodad(n('cargoVRust2Tall'),
	sprites.cargo$rust_rustVertical2, 49, 140+83, 0,
	mixOrder(10), mixFlags(EntityFlags.SeeThrough));

export const cargoVRust3Tall = doodad(n('cargoVRust3Tall'),
	sprites.cargo$rust_rustVertical3, -9, 103+83, 0,
	mixOrder(10), mixFlags(EntityFlags.SeeThrough));

export const cargoVRustFrontLeftTall = doodad(n('cargoVRustFrontLeftTall'),
	sprites.cargo$rust_rustFrontLeft, 45, 79+83, 0,
	mixOrder(10), mixFlags(EntityFlags.SeeThrough));

export const cargoVRustFrontRightTall = doodad(n('cargoVRustFrontRightTall'),
	sprites.cargo$rust_rustFrontRight, 0, 20+83, 0,
	mixOrder(10), mixFlags(EntityFlags.SeeThrough));
