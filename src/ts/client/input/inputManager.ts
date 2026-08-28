import { clamp } from 'lodash';
import { KeyboardController } from './keyboard';
import { MouseController } from './mouse';
import { TouchController } from './touch';
import { GamePadController } from './gamepad';
import { InputController, KeyString, UserInput } from './input';
import { pushUniq, removeItem } from '../../common/utils';
import { KeyMapper } from './keyMapper';
import { StorageService } from '../../components/services/storageService';

type Handler = (input: UserInput, value: number) => boolean | void;

type WalkDisable = () => boolean;

type HandlerFn = () => void;
enum InputState {
	Off,
	On,
	Temp
}

export class InputManager {
	disabledGamepad = false;
	disabledKeyboard = false;
	usingTouch = false;
	usingGamepad = false;
	gamepadHandler?: (key: string, value: number) => boolean;
	private state = new Map<UserInput, number>();
	private prevState  = new Map<UserInput, number>();
	private actions =  new Map<UserInput, Handler[]>();
	private controllers: InputController[] = [];
	private disabledWalkings: WalkDisable[] = [];

	private onPressedMap = new Map<HandlerFn, Handler>();
	private onReleasedMap = new Map<HandlerFn, Handler>();
	private _ctrl = false;
	private _alt = false;
	private _shift = false;
	private _gamepadConnected = false;
	private inputState = InputState.Off;
	private keybindHandler?: (key: string, value: number) => boolean;
	keyMapper: KeyMapper;

	constructor(storage: StorageService, private advancedHud: () => boolean) {
		this.keyMapper = new KeyMapper(storage);
	}
	get axisX() {
		const axisX = this.getRange(UserInput.GAMEPAD_AXIS1_X);
		const left = this.getState(UserInput.LEFT);
		const right = this.getState(UserInput.RIGHT);
		const x =  axisX + (left ? -1 : (right ? 1 : 0));
		return clamp(x, -1, 1);
	}
	get axisY() {
		const axisY = this.getRange(UserInput.GAMEPAD_AXIS1_Y);
		const up = this.getState(UserInput.UP);
		const down = this.getState(UserInput.DOWN);
		const y = axisY + (up ? -1 : (down ? 1 : 0));
		return clamp(y, -1, 1);
	}
	get isMovementFromButtons() {
		const up = this.getState(UserInput.UP);
		const down = this.getState(UserInput.DOWN);
		const left = this.getState(UserInput.LEFT);
		const right = this.getState(UserInput.RIGHT);
		return up || down || left || right;
	}
	get axis2X() {
		return clamp(this.getRange(UserInput.GAMEPAD_AXIS2_X), -1, 1);
	}
	get axis2Y() {
		return clamp(this.getRange(UserInput.GAMEPAD_AXIS2_Y), -1, 1);
	}
	get pointerX() {
		return this.getRange(UserInput.MOUSE_X);
	}
	get pointerY() {
		return this.getRange(UserInput.MOUSE_Y);
	}
	get wheelX() {
		return this.getRange(UserInput.MOUSE_WHEEL_X);
	}
	get wheelY() {
		return this.getRange(UserInput.MOUSE_WHEEL_Y);
	}
	get activeKeyMapper() {
		return !!this.keybindHandler;
	}
	initialize(element: HTMLElement, state = InputState.On) {
		this.controllers = [
			new KeyboardController(this),
			new MouseController(this),
			new TouchController(this, this.advancedHud),
			new GamePadController(this, (gamepadConnected) => {
				this._gamepadConnected = gamepadConnected;
			}),
		];

		this.controllers.forEach(c => c.initialize(element));
		this.clear();
		this.inputState = state;
		window.addEventListener('blur', this.onFocusChange);
		window.addEventListener('focus', this.onFocusChange);
	}
	release() {
		this.controllers.forEach(c => c.release());
		this.controllers = [];
		this.clear();
		this.inputState = InputState.Off;
		window.removeEventListener('blur', this.onFocusChange);
		window.removeEventListener('focus', this.onFocusChange);
	}
	update() {
		for (const controller of this.controllers) {
			controller.update();
		}
	}
	end() {
		this.state.forEach((value, key) => {
			this.prevState.set(key, value);
		});


		this.setValue(UserInput.TOUCH_CLICK, 0);
		this.setValue(UserInput.TOUCH_SECOND_CLICK, 0);
		this.setValue(UserInput.TOUCH_LONG_TAP, 0);
		this.setValue(UserInput.MOUSE_WHEEL_X, 0);
		this.setValue(UserInput.MOUSE_WHEEL_Y, 0);
		this.setValue(UserInput.TOUCH_END, 0);
	}
	onFocusChange = () => {
		if (document.hasFocus && document.hasFocus()) {
			this.setControlKeys(false, false, false);
		}
	};
	clear() {
		this.state.clear();
		this.prevState.clear();

		for (const controller of this.controllers) {
			controller.clear();
		}
	}
	keyBind(handler?: (key: string, value: number) => boolean) {
		if (this.keybindHandler) {
			if (this.inputState === InputState.Temp) {
				this.release();
			}
			this.keybindHandler = undefined;
		} else {
			if (this.inputState === InputState.Off) {
				this.initialize(document.body, InputState.Temp);
			}
			this.keybindHandler = handler;

		}
	}
	useGamepad() {
		this.usingGamepad = true;
		this.usingTouch = false;
	}
	emitRawKey(key: string, value: number): boolean {
		const invalid = value === -1;
		value = value === -1 ? 0 : value;
		if (this.keybindHandler) {
			return this.keybindHandler(key, value);
		} else {
			const inputs = this.keyMapper.getUserInput(key, !!value);
			if (key === KeyString.ESCAPE || key === KeyString.GAMEPAD_BUTTON_BACK) {
				pushUniq(inputs, UserInput.ESCAPE);
			}
			let returnValue = false;
			for (const input of inputs) {
				if (invalid) {
					this.state.set(input, value);
				} else {
					if (this.setValue(input, value)) {
						returnValue = true;
					}
				}
			}
			return returnValue;
		}
	}
	onPressed(inputs: UserInput[] | UserInput, handler: () => void) {
		const fn = (_InputUserEvent: UserInput, value: number) => {
			if (value === 1) {
				handler();
			}
		};
		this.onPressedMap.set(handler, fn);
		this.onAction(inputs, fn);
	}
	onReleased(inputs: UserInput[] | UserInput, handler: () => void) {
		const fn = (_InputUserEvent: UserInput, value: number) => {
			if (value === 0) {
				handler();
			}
		};
		this.onReleasedMap.set(handler, fn);
		this.onAction(inputs, fn);
	}
	offPressed(inputs: UserInput[] | UserInput, handler: () => void) {
		const handle = this.onPressedMap.get(handler);
		if (handle) {
			this.onPressedMap.delete(handler);
			this.offAction(inputs, handle);
		}
	}
	offReleased(inputs: UserInput[] | UserInput, handler: () => void) {
		const handle = this.onReleasedMap.get(handler);
		if (handle) {
			this.onReleasedMap.delete(handler);
			this.offAction(inputs, handle);
		}
	}
	isPressed(input: UserInput) {
		return (this.state.get(input) || 0) !== 0;
	}
	wasPressed(input: UserInput): boolean {
		return this.state.get(input) === 1 && (this.prevState.get(input) || 0) === 0;
	}
	private onAction(inputs: UserInput[] | UserInput, handler: Handler) {
		const inputsArray = Array.isArray(inputs) ? inputs : [inputs];

		for (const i of inputsArray) {
			const array = this.actions.get(i) || [];
			array.push(handler);
			this.actions.set(i, array);
		}
	}
	private offAction(inputs: UserInput[] | UserInput, handler: Handler) {
		const inputsArray = Array.isArray(inputs) ? inputs : [inputs];

		for (const i of inputsArray) {
			const array = this.actions.get(i) || [];
			removeItem(array, handler);
			if (array.length === 0) {
				this.actions.delete(i);
			}
		}
	}
	private getState(...inputs: UserInput[]): boolean {
		for (const i of inputs) {
			if ((this.state.get(i) || 0) !== 0) {
				return true;
			}
		}
		return false;
	}
	private getRange(input: UserInput): number {
		return this.state.get(input) || 0;
	}
	setControlKeys(ctrl: boolean, alt: boolean, shift: boolean) {
		this._ctrl = ctrl;
		this._alt = alt;
		this._shift = shift;
	}
	setValue(input: UserInput, value: number): boolean {
		if (this.state.get(input) !== value) {
			this.state.set(input, value);

			if (this.actions.get(input) && this.actions.has(input)) {
				for (const action of this.actions.get(input)!) {
					action(input, value);
				}
				return true;
			}
		}

		return false;
	}
	addValue(input: UserInput, value: number) {
		this.state.set(input, value);
	}
	addWalkDisabler(dn: WalkDisable) {
		pushUniq(this.disabledWalkings, dn);
	}
	removeWalkDisabler(cb: WalkDisable) {
		removeItem(this.disabledWalkings, cb);
	}
	get isDisableWalking() {
		return !!this.disabledWalkings.some(fn => fn());
	}
	get ctrl() {
		return this._ctrl;
	}
	get alt() {
		return this. _alt;
	}
	get shift() {
		return this._shift;
	}
	get hasGamepadConnected() {
		return this._gamepadConnected;
	}
}
