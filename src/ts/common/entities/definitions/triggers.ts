import { tileWidth } from '../../constants';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixTrigger, mixFlags } from '../mixins';
import { registerMix, n } from '../register';

export const trigger = registerMix(n('trigger'),
	mixTrigger(-10, -10, 10, 10, true));

export const triggerDoor = registerMix(n('trigger-door'),
	mixTrigger(-32, -6, 64, 12, true));

export const triggerLadder = registerMix(n('trigger-ladder'),
	mixTrigger(-20, -6, 40, 12, true));

export const triggerHouseDoor = registerMix(n('trigger-house-door'),
	mixTrigger(-32, -6, 64, 12, false));

export const triggerHouseDoorTall = registerMix(n('triggerHouseDoorTall'),
	mixTrigger(-32, -6, 64, 12, true));

export const triggerBoat = registerMix(n('trigger-boat'),
	mixTrigger(-50, -12, 100, 24, false));

export const trigger1x1 = registerMix(n('trigger-1x1'),
	mixTrigger(0, 0, 32, 24, true));

export const trigger1x2 = registerMix(n('trigger-1x2'),
	mixTrigger(0, 0, 32, 48, true));

export const trigger1x3 = registerMix(n('trigger-1x3'),
	mixTrigger(0, 0, 32, 72, true));

export const trigger1x4 = registerMix(n('trigger-1x4'),
	mixTrigger(0, 0, 32, 96, true));

export const trigger3x1 = registerMix(n('trigger-3x1'),
	mixTrigger(-48, 0, 96, 24, true));

export const trigger3x2 = registerMix(n('trigger-3x2'),
	mixTrigger(-48, 0, 96, 48, true));

export const trigger15x1 = registerMix(n('trigger-15x1'),
	mixTrigger(-24, 0, 56, 24, true));

export const trigger2x1 = registerMix(n('trigger-2x1'),
	mixTrigger(-32, 0, 64, 24, true));

export const trigger2x2 = registerMix(n('trigger-2x2'),
	mixTrigger(-32, -24, 64, 48, true));

export const trigger3x3 = registerMix(n('trigger-3x3'),
	mixTrigger(-48, 0, 96, 24 * 3, true));

export const trigger4x3 = registerMix(n('trigger-4x3'),
	mixTrigger(0, 0, 32 * 4, 24 * 3, true));

export const trigger4x4 = registerMix(n('trigger-4x4'),
	mixTrigger(0, 0, 32 * 4, 24 * 4, true));

export const trigger4x1 = registerMix(n('trigger-4x1'),
	mixTrigger(0, 0, 32 * 4, 24, true));

export const trigger5x4 = registerMix(n('trigger-5x4'),
	mixTrigger(0, 0, 32 * 5, 24 * 4, true));

export const triggerLandmine = registerMix(n('triggerLandmine'),
	mixTrigger(0, 0, 110, 90, true));

export const triggerOops = registerMix(n('trigger-oops'),
	mixTrigger(0, 0, 30, 100, true));

export const triggerPlatform = registerMix(n('trigger-platform'),
	mixTrigger(0, 0, 32, 10, false));
export const triggerPlatformLong = registerMix(n('trigger-platform-long'),
	mixTrigger(0, 0, 96, 10, false));

//export const triggerStableDoor = registerMix(n('trigger-stable-door'),
//mixTrigger(0, -1, 3, 1, true));

export const triggerStableDoor = registerMix(n('trigger-stable-door'), mixTrigger(0, 0, 1 * tileWidth, 7, true));

export const triggerStableDoorTall = registerMix(n('trigger-stable-door-tall'),
	mixTrigger(-3, 0, 6, 12, true));
export const triggerStableDoorTall2 = registerMix(n('trigger-stable-door-tall2'),
	mixTrigger(-3, -12, 6, 12, true));

//TODO: remove triggerStableDoorDoor1
export const triggerStableDoorDoor1 = registerMix(n('triggerStableDoorDoor1'),
	mixTrigger(-31, -4, 67, 3, true), mixFlags(EntityFlags.StaticY));
export const triggerStableDoorDoor2 = registerMix(n('triggerStableDoorDoor2'),
	mixTrigger(-31, -1, 67, 4, true), mixFlags(EntityFlags.StaticY));

export const triggerManhole = registerMix(n('trigger-manhole'),
	mixTrigger(-18, -8, 36, 26, false));
