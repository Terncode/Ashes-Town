import { InputController, KeyString } from './input';
import { InputManager } from './inputManager';
import { removeItem, includes } from '../../common/utils';

function isKeyEventInvalid(e: KeyboardEvent) {
	return e.target && /^(input|textarea|select)$/i.test((e.target as HTMLElement).tagName);
}

function allowKey(key: string) {
	return key === KeyString.ESCAPE || key === KeyString.F5 ||
	key === KeyString.F12 || key === KeyString.F11 || key === KeyString.TAB ||
	key === KeyString.KEY_C || key === KeyString.KEY_I;
}

const iosKeyToKeyCode: { [key: string]: KeyString; } = {
	UIKeyInputEscape:     KeyString.ESCAPE,
	UIKeyInputUpArrow:    KeyString.ARROW_UP,
	UIKeyInputLeftArrow:  KeyString.ARROW_LEFT,
	UIKeyInputRightArrow: KeyString.ARROW_RIGHT,
	UIKeyInputDownArrow:  KeyString.ARROW_DOWN,
};

const iosHandledKeyCodes = [
	KeyString.ESCAPE,
	KeyString.ARROW_UP,
	KeyString.ARROW_LEFT,
	KeyString.ARROW_RIGHT,
	KeyString.ARROW_DOWN
];

export class KeyboardController implements InputController {
	private initialized = false;
	private stack: string[] = [];
	constructor(private manager: InputManager) {
	}
	initialize() {
		if (!this.initialized) {
			this.initialized = true;
			// passing true here as keydown is not registered when keybinding modal is open
			window.addEventListener('keydown', this.keydownTrue, true);
			window.addEventListener('keydown', this.keydownFalse);
			window.addEventListener('keyup', this.keyup);
			window.addEventListener('blur', this.blur);
		}
	}
	release() {
		this.initialized = false;
		window.removeEventListener('keydown', this.keydownTrue, true);
		window.removeEventListener('keydown', this.keydownFalse);
		window.removeEventListener('keyup', this.keyup);
		window.removeEventListener('blur', this.blur);
		this.clear();
	}
	update() {
	}
	clear() {
		this.stack.length = 0;
	}
	private keydownTrue = (e: KeyboardEvent) => {
		if (this.manager.activeKeyMapper) {
			this.keydown(e);
		}
	};
	private keydownFalse = (e: KeyboardEvent) => {
		if (!this.manager.activeKeyMapper) {
			this.keydown(e);
		}
	};
	private keydown(e: KeyboardEvent) {
		if (!this.manager.disabledKeyboard && !isKeyEventInvalid(e)) {
			const code = e.code;
			this.manager.setControlKeys(e.ctrlKey, e.altKey, e.shiftKey);
			this.manager.emitRawKey(code, 1);

			if (!allowKey(code)) {
				e.preventDefault();
				e.stopPropagation();
			}

			if (!includes(this.stack, code) && !includes(iosHandledKeyCodes, code)) {
				this.stack.push(code);
			}
		}
	}
	private keyup = (e: KeyboardEvent) => {
		let code = e.code;
		this.manager.setControlKeys(e.ctrlKey, e.altKey, e.shiftKey);
		// fix keyCode on iOS bluetooth keyboard
		if (e.keyCode === 0) {
			code = iosKeyToKeyCode[e.key] || e.key;

			if (e.keyCode === 0) {
				code = this.stack.pop() || '';
			}
		}
		if (this.manager.emitRawKey(code, isKeyEventInvalid(e) ? -1 : 0)) {
			e.preventDefault();
			e.stopPropagation();
		}

		removeItem(this.stack, code);
	};
	private blur = () => {
		this.manager.clear();
	};
}
