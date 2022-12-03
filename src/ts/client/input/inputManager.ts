import { clamp } from 'lodash';
import { KeyboardController } from './keyboard';
import { MouseController } from './mouse';
import { TouchController } from './touch';
import { GamePadController } from './gamepad';
import { InputController, InputUserEvent } from './input';
import { pushUniq, removeItem } from '../../common/utils';
import { KeyMapper } from './keyMapper';

type Handler = (input: InputUserEvent, value: number) => boolean | void;

type WalkDisable = () => boolean;

type HandlerFn = () => void;
enum InputState {
	Off,
	On,
	Temp
}

export class InputManager {
	disabledGamepad = false;
	disabledKeyboard = false; // ?what
	disableArrows = false;
	usingTouch = false;
    private state = new Map<InputUserEvent, number>();
    private prevState  = new Map<InputUserEvent, number>();
    private actions =  new Map<InputUserEvent, Handler[]>();
	private controllers: InputController[] = [];
	private disabledWalkings: WalkDisable[] = [];

	private onPressedMap = new Map<HandlerFn, Handler>();
	private onReleasedMap = new Map<HandlerFn, Handler>();
	private _ctrl = false;
	private _alt = false;
	private _shift = false;
	private _gamepadConnected = false;
	private inputState = InputState.Off;
	private keybindHandler?: (key: string) => void;
	keyMapper = new KeyMapper();


	constructor(private advancedHud: () => boolean) {}
	get axisX() {
		const axisX = this.getRange(InputUserEvent.GAMEPAD_AXIS1_X);
		const left = this.getState(InputUserEvent.LEFT);
		const right = this.getState(InputUserEvent.RIGHT);
		const x =  axisX + (left ? -1 : (right ? 1 : 0));
		return clamp(x, -1, 1);
	}
	get axisY() {
		const axisY = this.getRange(InputUserEvent.GAMEPAD_AXIS1_Y);
		const up = this.getState(InputUserEvent.UP);
		const down = this.getState(InputUserEvent.DOWN);
		const y = axisY + (up ? -1 : (down ? 1 : 0));
		return clamp(y, -1, 1);
	}
	get isMovementFromButtons() {
		const up = this.getState(InputUserEvent.UP);
		const down = this.getState(InputUserEvent.DOWN);
		const left = this.getState(InputUserEvent.LEFT);
		const right = this.getState(InputUserEvent.RIGHT);
		return up || down || left || right;
	}
	get axis2X() {
		return clamp(this.getRange(InputUserEvent.GAMEPAD_AXIS2_X), -1, 1);
	}
	get axis2Y() {
		return clamp(this.getRange(InputUserEvent.GAMEPAD_AXIS2_Y), -1, 1);
	}
	get pointerX() {
		return this.getRange(InputUserEvent.MOUSE_X);
	}
	get pointerY() {
		return this.getRange(InputUserEvent.MOUSE_Y);
	}
	get wheelX() {
		return this.getRange(InputUserEvent.MOUSE_WHEEL_X);
	}
	get wheelY() {
		return this.getRange(InputUserEvent.MOUSE_WHEEL_Y);
	}
	initialize(element: HTMLElement, state = InputState.Off) {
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
	}
	release() {
		this.controllers.forEach(c => c.release());
		this.controllers = [];
		this.clear();
		this.inputState = InputState.Off;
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


		// this.setValue(StringKey.TOUCH_CLICK.key, 0);
		// this.setValue(StringKey.TOUCH_SECOND_CLICK.key, 0);
		// this.setValue(StringKey.TOUCH_LONG_TAP.key, 0);
		// this.setValue(StringKey.MOUSE_WHEEL_X.key, 0);
		// this.setValue(StringKey.MOUSE_WHEEL_Y.key, 0);
		// this.setValue(StringKey.TOUCH_END.key, 0);
	}
	clear() {
		this.state.clear();
		this.prevState.clear();

		for (const controller of this.controllers) {
			controller.clear();
		}
	}
	keyBind(handler?: (key: string) => void) {
		if (this.keybindHandler) {
			if(this.inputState === InputState.Temp) {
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
	emitRawKey(key: string) {
		if (this.keybindHandler) {
			this.keybindHandler(key);
		}
	}
	onPressed(inputs: InputUserEvent[] | InputUserEvent, handler: () => void) {
		const fn = (_InputUserEvent: InputUserEvent, value: number) => {
			if (value === 1) {
				handler();
			}
		};
		this.onPressedMap.set(handler, fn);
		this.onAction(inputs, fn);
	}
	onReleased(inputs: InputUserEvent[] | InputUserEvent, handler: () => void) {
		const fn = (_InputUserEvent: InputUserEvent, value: number) => {
			if (value === 0) {
				handler();
			}
		};
		this.onReleasedMap.set(handler, fn);
		this.onAction(inputs, fn);
	}
	offPressed(inputs: InputUserEvent[] | InputUserEvent, handler: () => void) {
		const handle = this.onPressedMap.get(handler);
		if (handle) {
			this.onPressedMap.delete(handler);
			this.offAction(inputs, handle);
		}
	}
	offReleased(inputs: InputUserEvent[] | InputUserEvent, handler: () => void) {
		const handle = this.onReleasedMap.get(handler);
		if (handle) {
			this.onReleasedMap.delete(handler);
			this.offAction(inputs, handle);
		}
	}
	isPressed(input: InputUserEvent) {
		return this.state.get(input) !== 0;
	}
	wasPressed(input: InputUserEvent): boolean {
		return this.state.get(input) === 1 && this.prevState.get(input) === 0;
	}
	private onAction(inputs: InputUserEvent[] | InputUserEvent, handler: Handler) {
		const inputsArray = Array.isArray(inputs) ? inputs : [inputs];

		for (const i of inputsArray) {
			const array = this.actions.get(i) || [];
			array.push(handler);
			this.actions.set(i, array);
		}
	}
	private offAction(inputs: InputUserEvent[] | InputUserEvent, handler: Handler) {
		const inputsArray = Array.isArray(inputs) ? inputs : [inputs];

		for (const i of inputsArray) {
			const array = this.actions.get(i) || [];
			removeItem(array, handler);
			if (array.length === 0) {
				this.actions.delete(i);
			}
		}
	}
	private getState(...inputs: InputUserEvent[]): boolean {
		for (const i of inputs) {
			if ((this.state.get(i) || 0) !== 0) {
				return true;
			}
		}
		return false;
	}
	private getRange(input: InputUserEvent): number {
		return this.state.get(input) || 0;
	}
	setControlKeys(ctrl: boolean, alt: boolean, shift: boolean) {
		this._ctrl = ctrl;
		this._alt = alt;
		this._shift = shift;
	}
	setValue(inputString: string, value: number): boolean {
		if (this.keybindHandler)
			return false;
		const input = this.keyMapper.get(inputString);
		if (!input) {
			return false;
		}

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
	addValue(input: InputUserEvent, value: number) {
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
