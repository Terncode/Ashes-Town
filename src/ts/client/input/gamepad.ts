import { GAMEPAD_MAPPINGS, GamepadAxes, GamepadButtons, GamepadMapping } from '../../generated/gamepad-mappings';
import { InputController, KeyString, UserInput } from './input';
import { InputManager } from './inputManager';
import { isFocused } from '../clientUtils';

interface GamepadInstance {
	gamepad: Gamepad;
	mapping: GamepadMapping;
}

const keyUpdated: [KeyString, GamepadButtons][] = [
	[KeyString.GAMEPAD_BUTTON_A, GamepadButtons.A],
	[KeyString.GAMEPAD_BUTTON_B, GamepadButtons.B],
	[KeyString.GAMEPAD_BUTTON_X, GamepadButtons.X],
	[KeyString.GAMEPAD_BUTTON_Y, GamepadButtons.Y],
	[KeyString.GAMEPAD_BUTTON_L1, GamepadButtons.LeftTrigger],
	[KeyString.GAMEPAD_BUTTON_R1, GamepadButtons.RightTrigger],
	[KeyString.GAMEPAD_BUTTON_L2, GamepadButtons.LeftShoulder],
	[KeyString.GAMEPAD_BUTTON_R2, GamepadButtons.RightShoulder],
	[KeyString.GAMEPAD_BUTTON_START, GamepadButtons.Start],
	[KeyString.GAMEPAD_BUTTON_BACK, GamepadButtons.Back],
	[KeyString.GAMEPAD_BUTTON_SELECT, GamepadButtons.Home],
	[KeyString.GAMEPAD_BUTTON_UP, GamepadButtons.DpadUp],
	[KeyString.GAMEPAD_BUTTON_DOWN, GamepadButtons.DpadDown],
	[KeyString.GAMEPAD_BUTTON_LEFT, GamepadButtons.DpadLeft],
	[KeyString.GAMEPAD_BUTTON_RIGHT, GamepadButtons.DpadRight],
];

const JOYSTICK_THRESHHOLD = 0.2;

function createGamepad(gamepad: Gamepad): GamepadInstance {
	const mapping = detectMapping(gamepad.id, navigator.userAgent);
	return { gamepad, mapping };
}

function isCompatible(mapping: any, id: string, browser: string) {
	for (let i = 0; i < mapping.supported.length; i++) {
		const supported = mapping.supported[i];

		if (id.indexOf(supported.id) !== -1 && browser.indexOf(supported.os) !== -1 && browser.indexOf(browser) !== -1) {
			return true;
		}
	}

	return false;
}

function detectMapping(id: string, browser: string) {
	for (let i = 0; i < GAMEPAD_MAPPINGS.length; i++) {
		if (isCompatible(GAMEPAD_MAPPINGS[i], id, browser)) {
			return GAMEPAD_MAPPINGS[i];
		}
	}

	return GAMEPAD_MAPPINGS[0];
}

function axis({ mapping, gamepad }: GamepadInstance, name: GamepadAxes) {
	const axe = mapping.axes[name] as any;
	return axe ? gamepad.axes[axe.index] : 0;
}
function button({ mapping, gamepad }: GamepadInstance, name: GamepadButtons) {
	const button = mapping.buttons[name] as any;

	if (!button) {
		return false;
	}

	if (button.index !== undefined) {
		return gamepad.buttons[button.index] && gamepad.buttons[button.index].pressed;
	}

	if (button.axis !== undefined) {
		if (button.direction < 0) {
			return gamepad.axes[button.axis] < -0.75;
		} else {
			return gamepad.axes[button.axis] > 0.75;
		}
	}

	return false;
}

export class GamePadController implements InputController {
	private initialized = false;
	private gamepadIndex = -1;
	private zeroed1 = false;
	private zeroed2 = false;
	private lastState = new Map<string, number>();
	constructor(private manager: InputManager, private onGamepadConnection: (gamepadConnected: boolean) => void) {
		for (const [key] of keyUpdated) {
			this.lastState.set(key, 0);
		}
	}
	initialize() {
		if (!this.initialized) {
			this.initialized = true;
			window.addEventListener('gamepadconnected', this.gamepadConnected);
			window.addEventListener('gamepaddisconnected', this.gamepadDisconnected);
			this.scanGamepads();
		}
	}
	release() {
		this.initialized = false;
		window.removeEventListener('gamepadconnected', this.gamepadConnected);
		window.removeEventListener('gamepaddisconnected', this.gamepadDisconnected);
	}
	update() {
		if (this.manager.disabledGamepad || !isFocused() || this.gamepadIndex === -1)
			return;

		const gamepads = navigator.getGamepads();
		const gamepad = gamepads[this.gamepadIndex];

		if (!gamepad) {
			this.scanGamepads();
			return;
		}

		const pad = createGamepad(gamepad);

		this.zeroed1 = readAxis(
			this.manager, UserInput.GAMEPAD_AXIS1_X, UserInput.GAMEPAD_AXIS1_Y,
			axis(pad, GamepadAxes.LeftStickX), axis(pad, GamepadAxes.LeftStickY), this.zeroed1);
		this.zeroed2 = readAxis(
			this.manager, UserInput.GAMEPAD_AXIS2_X, UserInput.GAMEPAD_AXIS2_Y,
			axis(pad, GamepadAxes.RightStickX), axis(pad, GamepadAxes.RightStickY), this.zeroed2);

		for (const key of keyUpdated) {
			const value = button(pad, key[1]) ? 1 : 0;
			this.emitRaw(key[0], value);
		}
	}
	emitRaw(key: string, value: number) {
		const lastValue = this.lastState.get(key);
		this.lastState.set(key, value);
		if (lastValue !== value) {
			if (value) {
				this.manager.useGamepad();
			}
			if (this.manager.activeKeyMapper || !this.manager.gamepadHandler?.(key, value)) {
				this.manager.emitRawKey(key, value);
			}
		}
	}

	clear() {
	}
	private scanGamepads() {
		const gamepads = navigator.getGamepads();

		// Using regular loop because of issues with iterating over gamepads
		for (let i = 0; i < gamepads.length; i++) {
			const gamepad = gamepads[i];

			if (gamepad) {
				this.gamepadIndex = gamepad.index;
				return;
			}
		}

		this.gamepadIndex = -1;
	}
	private gamepadConnected = (e: Event) => {
		this.gamepadIndex = (e as GamepadEvent).gamepad.index;
		this.setGamepadUsage();
	};
	private gamepadDisconnected = (e: Event) => {
		if (this.gamepadIndex === (e as GamepadEvent).gamepad.index) {
			this.scanGamepads();
		}
		this.setGamepadUsage();
	};
	setGamepadUsage() {
		this.onGamepadConnection(this.gamepadIndex !== -1);
	}
}

function readAxis(manager: InputManager, keyX: UserInput, keyY: UserInput, axisX: number, axisY: number, zeroed: boolean): boolean {
	const dist = Math.sqrt(axisX * axisX + axisY * axisY);

	if (dist > JOYSTICK_THRESHHOLD) {
		manager.useGamepad();
		const scaledDist = Math.min((dist - JOYSTICK_THRESHHOLD) / (1 - JOYSTICK_THRESHHOLD), 1);
		const theta = Math.atan2(axisY, axisX);
		manager.setValue(keyX, Math.cos(theta) * scaledDist);
		manager.setValue(keyY, Math.sin(theta) * scaledDist);
		return false;
	} else if (!zeroed) {
		manager.setValue(keyX, 0);
		manager.setValue(keyY, 0);
		return true;
	}

	return zeroed;
}
