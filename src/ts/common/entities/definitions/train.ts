import * as sprites from '../../../generated/sprites';
import { EntityFlags, WalkableState } from '../../interfaces/interfaces';
import { collider, mixColliderRect, mixColliders, mixCover, mixFlags, mixOrder,
	 mixWalkableFlags, mixWalkableRect, modifyCollidersToNoneFlyable } from '../mixins';
import { doodad, n } from '../register';


export const trainBridgeDiagonalLeft = doodad(n('trainBridgeDiagonalLeft'),
	sprites.trainbridge_balkaLeft, 49, 187, 0, mixColliderRect(-63, -8, 52, 14),
	mixFlags(EntityFlags.StaticY));
export const trainBridgeDiagonalLeftUnder = doodad(n('trainBridgeDiagonalLeftUnder'),
	sprites.trainbridge_balkaLeftUnder, 46, 185, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeDiagonalRight = doodad(n('trainBridgeDiagonalRight'),
	sprites.trainbridge_balkaRight, 50, 187, 0, mixColliderRect(12, -8, 52, 14),
	mixFlags(EntityFlags.StaticY));
export const trainBridgeDiagonalRightUnder = doodad(n('trainBridgeDiagonalRightUnder'),
	sprites.trainbridge_balkaRightUnder, 46, 185, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeColumn = doodad(n('trainBridgeColumn'),
	sprites.trainbridge_balkaColumn, 6, 170, 0, mixColliderRect(-20, -8, 40, 14),
	mixFlags(EntityFlags.StaticY));
export const trainBridgeColumnShort = doodad(n('trainBridgeColumnShort'),
	sprites.trainbridge_balkaColumnShort, 6, 192, 0, mixFlags(EntityFlags.StaticY));

export const trainBridgeHorizontal = doodad(n('trainBridgeHorizontal'),
	sprites.trainbridge_balkaHorizontal, 93, 206, 0, mixFlags(EntityFlags.StaticY));

export const trainBridgeHorizontalGroundLeft = doodad(n('trainBridgeHorizontalGroundLeft'),
	sprites.trainbridge_balkaGroundLeft, 0, -7, 0,
	mixFlags(EntityFlags.StaticY), mixWalkableFlags(WalkableState.Walkable | WalkableState.Metal),
	mixOrder(1));
export const trainBridgeHorizontalGroundRight = doodad(n('trainBridgeHorizontalGroundRight'),
	sprites.trainbridge_balkaGroundRight, 0, -7, 0,
	mixFlags(EntityFlags.StaticY), mixWalkableFlags(WalkableState.Walkable | WalkableState.Metal),
	mixOrder(1));
export const trainBridgeHorizontalGroundUnder = doodad(n('trainBridgeHorizontalGroundUnder'),
	sprites.trainbridge_balkaGroundUnder, 0, -7, 0,
	mixFlags(EntityFlags.StaticY), mixWalkableFlags(WalkableState.Walkable | WalkableState.Metal));

export const trainBridgeConnectorTopLeft = doodad(n('trainBridgeConnectorTopLeft'),
	sprites.trainbridge_connectorTopLeft, 22, 207, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeConnectorTopMiddle = doodad(n('trainBridgeConnectorTopMiddle'),
	sprites.trainbridge_connectorTopMiddle, 22, 207, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeConnectorTopRight = doodad(n('trainBridgeConnectorTopRight'),
	sprites.trainbridge_connectorTopRight, 22, 207, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeConnectorBottom = doodad(n('trainBridgeConnectorBottom'),
	sprites.trainbridge_connectorBottom, 22, 20, 0, mixColliderRect(-33, 1, 66, 14),
	mixFlags(EntityFlags.StaticY));

export const trainBridgeSingleX = doodad(n('trainBridgeSingleX'),
	sprites.trainbridge_singleX, 51, 217, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeDoubleX = doodad(n('trainBridgeDoubleX'),
	sprites.trainbridge_doubleX, 108, 218, 0, mixFlags(EntityFlags.StaticY));
export const trainBridgeTop = doodad(n('trainBridgeTop'),
	sprites.trainbridge_balkaTop, 6, 221, 0, mixFlags(EntityFlags.StaticY));

export const trainBridgeRailLeft = doodad(n('trainBridgeRailLeft'),
	sprites.trainbridge_railLeft, 0, 204, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const trainBridgeRailMiddleLeftA = doodad(n('trainBridgeRailMiddleLeftA'),
	sprites.trainbridge_railMiddleA, 0, 204, 0, mixFlags(EntityFlags.StaticY),  mixOrder(1));
export const trainBridgeRailMiddleLeftB = doodad(n('trainBridgeRailMiddleLeftB'),
	sprites.trainbridge_railMiddleB, 0, 204, 0, mixFlags(EntityFlags.StaticY),  mixOrder(1));
export const trainBridgeRailMiddleRightA = doodad(n('trainBridgeRailMiddleRightA'),
	sprites.trainbridge_railMiddle2A, 0, 204, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const trainBridgeRailMiddleRightB = doodad(n('trainBridgeRailMiddleRightB'),
	sprites.trainbridge_railMiddle2B, 0, 204, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));
export const trainBridgeRailRight = doodad(n('trainBridgeRailRight'),
	sprites.trainbridge_railRight, 0, 204, 0, mixFlags(EntityFlags.StaticY), mixOrder(1));

export const trainBridgeFloor1 = doodad(n('trainBridgeFloor1'),
	sprites.trainbridge_road1, 0, -7, 0, mixWalkableRect(-2, -3, 32, 146),
	mixFlags(EntityFlags.StaticY), mixWalkableFlags(WalkableState.Walkable | WalkableState.Metal));
export const trainBridgeFloor2 = doodad(n('trainBridgeFloor2'),
	sprites.trainbridge_road2, 0, -7, 0, mixWalkableRect(-2, -3, 32, 146),
	mixFlags(EntityFlags.StaticY), mixWalkableFlags(WalkableState.Walkable | WalkableState.Metal));
export const trainBridgeFloorLeft = doodad(n('trainBridgeFloorLeft'),
	sprites.trainbridge_roadLeft, 0, 2, 0, mixFlags(EntityFlags.StaticY),
	mixWalkableFlags(WalkableState.Walkable | WalkableState.Metal), mixOrder(1));
export const trainBridgeFloorRight = doodad(n('trainBridgeFloorRight'),
	sprites.trainbridge_roadRight, 0, 2, 0, mixFlags(EntityFlags.StaticY),
	mixWalkableFlags(WalkableState.Walkable | WalkableState.Metal), mixOrder(1));

export const trainBridgePathLeft = doodad(n('trainBridgePathLeft'),
	sprites.trainbridge_pathLeft, -1, -6, 0,
	mixFlags(EntityFlags.StaticY));
export const trainBridgePathRight = doodad(n('trainBridgePathRight'),
	sprites.trainbridge_pathRight, -1, -6, 0,
	mixFlags(EntityFlags.StaticY));
export const trainBridgePathMiddleA = doodad(n('trainBridgePathMiddleA'),
	sprites.trainbridge_pathMiddleA, -1, -6, 0,
	mixWalkableRect(-1, 6, 40, 20), mixFlags(EntityFlags.StaticY),
	mixWalkableFlags(WalkableState.Walkable | WalkableState.Metal));
export const trainBridgePathMiddleB = doodad(n('trainBridgePathMiddleB'),
	sprites.trainbridge_pathMiddleB, -1, -6, 0,
	mixWalkableRect(-1, 6, 40, 20), mixFlags(EntityFlags.StaticY),
	mixWalkableFlags(WalkableState.Walkable | WalkableState.Metal));

export const trainBridgePathRailLeft = doodad(n('trainBridgePathRailLeft'),
	sprites.trainbridge_pathRailLeft, 0, 25, 0, mixFlags(EntityFlags.StaticY),
	mixOrder(1), mixColliderRect(-8, -4+4, 60, 6));
export const trainBridgePathRailMiddleA = doodad(n('trainBridgePathRailMiddleA'),
	sprites.trainbridge_pathRailMiddleA, 0, 25, 0, mixFlags(EntityFlags.StaticY),
	mixOrder(1), mixColliderRect(-8, -4+4, 70, 6));
export const trainBridgePathRailMiddleB = doodad(n('trainBridgePathRailMiddleB'),
	sprites.trainbridge_pathRailMiddleB, 0, 25, 0, mixFlags(EntityFlags.StaticY),
	mixOrder(1), mixColliderRect(-8, -4+4, 70, 6));
export const trainBridgePathRailRight = doodad(n('trainBridgePathRailRight'),
	sprites.trainbridge_pathRailRight, 0, 25, 0, mixFlags(EntityFlags.StaticY),
	mixOrder(1));

export const trainBridgePathRailLeftCropped = doodad(n('trainBridgePathRailLeftCropped'),
	sprites.trainbridge_pathRailLeftCropped, 0, 20, 0, mixFlags(EntityFlags.StaticY),
	mixColliderRect(-8, -4-5+4+4+2, 60, 6));
export const trainBridgePathRailMiddleCroppedA = doodad(n('trainBridgePathRailMiddleCroppedA'),
	sprites.trainbridge_pathRailMiddleCroppedA, 0, 20, 0, mixFlags(EntityFlags.StaticY),
	mixColliderRect(-8, -4-5+4+4+2, 70, 6));
export const trainBridgePathRailMiddleCroppedB = doodad(n('trainBridgePathRailMiddleCroppedB'),
	sprites.trainbridge_pathRailMiddleCroppedB, 0, 20, 0, mixFlags(EntityFlags.StaticY),
	mixColliderRect(-8, -4-5+4+4+2, 70, 6));
export const trainBridgePathRailRightCropped = doodad(n('trainBridgePathRailRightCropped'),
	sprites.trainbridge_pathRailRightCropped, 0, 20, 0, mixFlags(EntityFlags.StaticY));

export const trainBridgeRoadColumn = doodad(n('trainBridgeRoadColumn'),
	sprites.trainbridge_roadColumn, 8, 28, 0, mixColliderRect(-14, -12, 28, 14),
	mixFlags(EntityFlags.StaticY));


export const buildingTrainStationMain1 = doodad(n('buildingTrainStationMain1'),
	sprites.building_trainstation_main1, 0, 279, 0, mixFlags(EntityFlags.SeeThrough));
export const buildingTrainStationMain2 = doodad(n('buildingTrainStationMain2'),
	sprites.building_trainstation_main2, 0, 278, 0, mixFlags(EntityFlags.SeeThrough));
export const buildingTrainStationMain3 = doodad(n('buildingTrainStationMain3'),
	sprites.building_trainstation_main3, 2, 134, 0, mixFlags(EntityFlags.SeeThrough));
export const buildingTrainStationMain4 = doodad(n('buildingTrainStationMain4'),
	sprites.building_trainstation_main4, 2, 134, 0, mixFlags(EntityFlags.SeeThrough));
export const buildingTrainStationFront = doodad(n('buildingTrainStationFront'),
	sprites.building_trainstation_front, 45, 114, 0, mixFlags(EntityFlags.SeeThrough),
	mixColliderRect(-16, -46, 33, 49));
export const buildingTrainStationAd = doodad(n('buildingTrainStationAd'),
	sprites.building_trainstation_metalad, 18, 45, 0, mixFlags(EntityFlags.SeeThrough),
	mixColliderRect(-25, -2, 50, 4));

export const buildingTrainMain = doodad(n('buildingTrainMain'),
	sprites.building_train_trainMain, 122, 111, 0,
	mixColliders(
		collider(-132, -76, 156, 80, true),
		collider(-4, -86, 28, 8, true),
		collider(76, -86, 28, 84, true),
	));
export const buildingTrainWall1 = doodad(n('buildingTrainWall1'),
	sprites.building_train_trainWallFront, 23, 49, 0, mixFlags(EntityFlags.SeeThrough),
	mixColliderRect(-36, -1, 110, 37, true, true));
export const buildingTrainWall2 = doodad(n('buildingTrainWall2'),
	sprites.building_train_trainWallBack, 23, 49, 0,
	mixColliders(
		collider(0, -2, 38, 17, true, true),
		collider(10, 0, 7, 0, true, false)));

export const buildingTrainFloor = doodad(n('buildingTrainFloor'),
	sprites.building_train_trainFloor, 20, 12, 0, mixColliderRect(-23, 6, 82, 52, true, true),
	modifyCollidersToNoneFlyable(), mixOrder(1));
export const buildingTrainRoof = doodad(n('buildingTrainRoof'),
	sprites.building_train_trainRoof, 44, 142, 0, mixOrder(1), mixCover(-44, -142, 92, 110));

export const buildingTrainCart1 = doodad(n('buildingTrainCart1'),
	sprites.building_train_trainCart1, 0, 141, 0, mixFlags(EntityFlags.SeeThrough),
	mixColliderRect(10, -100, 146, 104), mixOrder(1));
export const buildingTrainCart2 = doodad(n('buildingTrainCart2'),
	sprites.building_train_trainCart2, 0, 141, 0, mixFlags(EntityFlags.SeeThrough),
	mixColliderRect(-20, -100, 166, 104));

export const buildingTrainLine1 = doodad(n('buildingTrainLine1'),
	sprites.building_train_line1, 0, -12, 0);
export const buildingTrainLine2 = doodad(n('buildingTrainLine2'),
	sprites.building_train_line2, 0, -12, 0);
export const buildingTrainLine3 = doodad(n('buildingTrainLine3'),
	sprites.building_train_line3, 0, -12, 0);
export const buildingTrainLine4 = doodad(n('buildingTrainLine4'),
	sprites.building_train_line4, 0, -12, 0);

export const buildingTrainRail1 = doodad(n('buildingTrainRail1'),
	sprites.building_train_rail_rail1, 0, 1, 0, mixFlags(EntityFlags.StaticY),
	mixWalkableFlags(WalkableState.WoodSoft));
export const buildingTrainRail2 = doodad(n('buildingTrainRail2'),
	sprites.building_train_rail_rail2, 0, 1, 0, mixFlags(EntityFlags.StaticY),
	mixWalkableFlags(WalkableState.WoodSoft));
export const buildingTrainRail3 = doodad(n('buildingTrainRail3'),
	sprites.building_train_rail_rail3, 0, 1, 0, mixFlags(EntityFlags.StaticY),
	mixWalkableFlags(WalkableState.WoodSoft));
export const buildingTrainRail4 = doodad(n('buildingTrainRail4'),
	sprites.building_train_rail_rail4, 0, 1, 0, mixFlags(EntityFlags.StaticY),
	mixWalkableFlags(WalkableState.WoodSoft));
export const buildingTrainRail5 = doodad(n('buildingTrainRail5'),
	sprites.building_train_rail_rail5, 0, 1, 0, mixFlags(EntityFlags.StaticY),
	mixWalkableFlags(WalkableState.WoodSoft));
export const buildingTrainRail6 = doodad(n('buildingTrainRail6'),
	sprites.building_train_rail_rail6, 0, 1, 0, mixFlags(EntityFlags.StaticY),
	mixWalkableFlags(WalkableState.WoodSoft));

export const buildingTrainUnderwall1 = doodad(n('buildingTrainUnderwall1'),
	sprites.docks$train_underwallLeft, 32, -12, 0,
	mixColliderRect(-40, 12, 30, 56, false), mixFlags(EntityFlags.StaticY));
export const buildingTrainUnderwall2 = doodad(n('buildingTrainUnderwall2'),
	sprites.docks$train_underwallMiddle, 32, -12, 0,
	mixColliderRect(-23, 12, 13, 36, false), mixFlags(EntityFlags.StaticY));
export const buildingTrainUnderwall3 = doodad(n('buildingTrainUnderwall3'),
	sprites.docks$train_underwallRight, 32, -12, 0,
	mixColliderRect(-23, 12, 22, 56, false), mixFlags(EntityFlags.StaticY));
