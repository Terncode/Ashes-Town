import * as sprites from '../../../generated/sprites';
import { mixColliderRounded, mixColliderRect, mixOrder, mixDraw,
	mixInteract, mixLightSprite, mixAnimation } from '../mixins';
import { doodad, n, registerMix } from '../register';


const tvSmallBackCollider =  mixColliderRounded(-15, -15, 30, 18, 0, false);
export const tvBig = doodad(n('big-tv'),
	sprites.tv_1, 26, 38, 0, mixColliderRounded(-26, 0, 52, 0, 0, false));
export const tvSmall = doodad(n('small-tv'),
	sprites.tv_2, 15, 32, 0, tvSmallBackCollider);
export const tvSmallBack = doodad(n('small-tvBack'),
	sprites.tv_3, 15, 32, 0, tvSmallBackCollider);
export const tvSmallBackNoCollider = doodad(n('small-tvBack-NoCollider'),
	sprites.tv_3, 15, 32, 0);
export const tvSmallBackTall = doodad(n('small-tvBackTall'),
	sprites.tv_3, 15, 55, 0, tvSmallBackCollider);
export const tvSmallBackTall2 = doodad(n('small-tvBackTall2'),
	sprites.tv_3, 15, 44, 0, tvSmallBackCollider);

export const terminal1left = doodad(n('terminal1left'),
	sprites.terminal_left, 11, 17, 0, mixColliderRect(-16, -5, 33, 19));
export const terminal1leftStable = doodad(n('terminal1leftStable'),
	sprites.terminal_left, 11, 17, 0);
export const terminal1right = doodad(n('terminal1right'),
	sprites.terminal_right, 11, 17, 0, mixColliderRect(-16, -5, 33, 19));
export const terminal1down = doodad(n('terminal1down'),
	sprites.terminal_front, 10, 18, 0, mixColliderRect(-16, -5, 33, 19));
export const terminalFrontCropped = doodad(n('terminalFrontCropped'),
	sprites.terminal_frontCropped, 10, 22, 0, mixOrder(1));
export const terminalFrontCropped2 = doodad(n('terminalFrontCropped2'),
	sprites.terminal_frontCropped, 10, 41, 0, mixOrder(1));
export const terminal1up = doodad(n('terminal1up'),
	sprites.terminal_back, 10, 18, 0, mixColliderRect(-16, -5, 33, 19));
export const terminalBackCropped = doodad(n('terminalBackCropped'),
	sprites.terminal_backCropped, 10, 22, 0, mixOrder(1));
export const terminalBackCropped2 = doodad(n('terminalBackCropped2'),
	sprites.terminal_backCropped, 10, 41, 0, mixOrder(1));
export const terminal1diag1 = doodad(n('terminal1diag1'),
	sprites.terminal_diag1, 13, 33, 0, mixOrder(1));
export const terminal1diag2 = doodad(n('terminal1diag2'),
	sprites.terminal_diag2, 13, 33, 0, mixOrder(1));

export const terminal1downTall = doodad(n('terminal1downTall'),
	sprites.terminal_front, 10, 43, 0, mixOrder(1));


export const terminal1rightTall = doodad(n('terminal1rightTall'),
	sprites.terminal_right, 0, 17 + 40, 0);
export const terminal1leftTall = doodad(n('terminal1leftTall'),
	sprites.terminal_left, 0, 17 + 7, 0, mixOrder(1));

export const terminalDoorOn = registerMix(n('terminal-door-on'),
	mixDraw(sprites.terminal_door_on, 9, 38, 0), mixOrder(2),
	mixLightSprite(sprites.light_terminal_door, 0x00ff00ff, 9, 38));

export const terminalDoorDenied = registerMix(n('terminal-door-denied'),
	mixDraw(sprites.terminal_door_denied, 9, 38, 0),
	mixLightSprite(sprites.light_terminal_door, 0xff1200ff, 9, 38),
	mixOrder(4));

export const terminalDoorOff = doodad(n('terminal-door-off'),
	sprites.terminal_door_off, 9, 38, 0, mixOrder(3), mixInteract(-9, -38, 17, 19, 2));

export const terminal = registerMix(n('terminal'),
	mixAnimation(sprites.terminal, 3, 17, 64), mixColliderRect(-18, 4, 35, 4));
export const terminalScan = registerMix(n('terminalScan'),
	mixAnimation(sprites.terminalscanlines, 6, 15, 55), mixOrder(1));

export const terminalButtons = registerMix(n('terminalButtons'),
	mixAnimation(sprites.terminalbuttons, 0.6, 16, 21), mixOrder(1));

