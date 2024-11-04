import * as sprites from '../../../generated/sprites';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixColliderRounded, mixOrder, mixColliderRect,
	mixColliders, collider, mixFlags } from '../mixins';
import { doodad, n } from '../register';


export const jailSink = doodad(n('jailSink'), sprites.jail_sink, 6, 26, 0,
	mixColliderRounded(-12, -2, 28, 11, 1, true));

export const jailBed = doodad(n('jailBed'), sprites.jail_bed, 30, 10, 0, mixOrder(1));

export const jailBedSide1	 = doodad(n('jailBedSide1'), sprites.jail_bedside1, 34, 65 - 31, 0,
	mixOrder(1), mixColliderRect(-36, -22, 10, 38));

export const jailBedSide2 = doodad(n('jailBedSide2'), sprites.jail_bedside2, -30, 65 - 31, 0,
	mixOrder(1), mixColliderRect(27, -22, 10, 38));

export const jailDoor = doodad(n('jailDoor'), sprites.jail_door, -6, 52, 0,
	mixColliderRect(0, -9, 46, 13, true, true), mixOrder(1));

export const jailDoorway = doodad(n('jailDoorway'), sprites.jail_doorway, 0, 66, 0, mixOrder(1));

export const jailBarsWall = doodad(n('jailBarsWall'), sprites.jail_barswall, 53, 73, 0, mixOrder(1),
	mixColliders(
		collider(-52, -7, 82, 16),
		collider(60, -7, 39, 16)
	));

export const jailBarsWallLong = doodad(n('jailBarsWallLong'),
	sprites.jail_barswalllong, 53, 73, 0, mixOrder(1),
	mixColliders(
		collider(-52, -7, 112, 16),
		collider(90, -7, 41, 16)
	));

export const jailBarsDoor = doodad(n('jailBarsDoor'),
	sprites.jail_barsdoor, 22, 53, 0, mixOrder(2), mixColliderRect(-26, -7, 50, 16));

export const jailDoorwayWall = doodad(n('jailDoorwayWall'),
	sprites.jail_doorwaywall, 0, 81, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough),
	mixColliders(
		collider(0, -6, 16, 6),
		collider(52, -6, 16, 6),
	));

export const jailDoorwayWall2 = doodad(n('jailDoorwayWall2'),
	sprites.jail_doorwaywall2, 0, 81, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough),
	mixColliders(
		collider(0, -6, 16, 6),
		collider(52, -6, 16, 6),
	));

export const jailHoleBig = doodad(n('jailHoleBig'),
	sprites.jail_hole, 0, 81, 0, mixOrder(1), mixFlags(EntityFlags.SeeThrough),
	mixColliders(
		collider(0, -6, 48, 6),
		collider(76, -6, 24, 6),
	));

export const jailWindowWall = doodad(n('jailWindowWall'),
	sprites.jail_windowwall, 0, 81, 0, mixOrder(1),
	mixFlags(EntityFlags.SeeThrough), mixColliderRect(0, -6, 66, 6));

export const jailWindow = doodad(n('jailWindow'), sprites.jail_window, -2, 55, 0, mixOrder(1));

export const jailBarsWallUnder = doodad(n('jailBarsWallUnder'),
	sprites.jail_barswallunder, 0, -6, 0);

export const jailBarsWallLongUnder = doodad(n('jailBarsWallLongUnder'),
	sprites.jail_barswalllongunder, 0, -6, 0);
