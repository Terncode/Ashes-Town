import { InputController, UserInput } from './input';
import { InputManager } from './inputManager';
import { clamp } from '../../common/utils';

const MOUSE_BUTTONS = [
	UserInput.MOUSE_BUTTON_1,
	UserInput.MOUSE_BUTTON_3,
	UserInput.MOUSE_BUTTON_2
];

export class MouseController implements InputController {
	private initialized = false;
	private element?: HTMLElement;
	constructor(private manager: InputManager) {
	}
	initialize(element: HTMLElement) {
		if (!this.initialized) {
			this.initialized = true;
			this.element = element;
			element.addEventListener('mousemove', this.mousemove);
			element.addEventListener('mousedown', this.mousedown);
			element.addEventListener('mouseup', this.mouseup);
			element.addEventListener('mousewheel', this.mousewheel);
			element.addEventListener('wheel', this.mousewheel);
			element.addEventListener('contextmenu', this.contextmenu);
			element.addEventListener('click', this.click);
			window.addEventListener('blur', this.blur);
		}
	}
	release() {
		this.initialized = false;

		if (this.element) {
			this.element.removeEventListener('mousemove', this.mousemove);
			this.element.removeEventListener('mousedown', this.mousedown);
			this.element.removeEventListener('mouseup', this.mouseup);
			this.element.removeEventListener('mousewheel', this.mousewheel);
			this.element.removeEventListener('wheel', this.mousewheel);
			this.element.removeEventListener('contextmenu', this.contextmenu);
			this.element.removeEventListener('click', this.click);
			this.element = undefined;
		}

		window.removeEventListener('blur', this.blur);
	}
	update() {
	}
	clear() {
	}
	private mousemove = (e: MouseEvent) => {
		if (this.element) {
			this.manager.usingGamepad = false;
			const rect = this.element.getBoundingClientRect();
			this.manager.setValue(UserInput.MOUSE_X, Math.floor(e.clientX - rect.left));
			this.manager.setValue(UserInput.MOUSE_Y, Math.floor(e.clientY - rect.top));

			if (!(e.buttons & 1) && this.manager.isPressed(UserInput.MOUSE_BUTTON_1)) {
				this.manager.setValue(UserInput.MOUSE_BUTTON_1, 0);
			}
		}
	};
	private mousedown = (e: MouseEvent) => {
		e.preventDefault();
		e.stopPropagation();

		this.manager.usingTouch = false;
		this.manager.usingGamepad = false;

		const button = MOUSE_BUTTONS[e.button];

		if (button) {
			this.manager.setValue(button, 1);
		}
	};
	private mouseup = (e: MouseEvent) => {
		const button = MOUSE_BUTTONS[e.button];

		if (button) {
			this.manager.setValue(button, 0);
		}
	};
	private mousewheel: any = (e: WheelEvent) => {
		this.manager.addValue(UserInput.MOUSE_WHEEL_X, clamp(e.deltaX, -1, 1));
		this.manager.addValue(UserInput.MOUSE_WHEEL_Y, clamp(e.deltaY, -1, 1));
	};
	private contextmenu = (e: Event) => {
		e.preventDefault();
		e.stopPropagation();
	};
	private click = (e: Event) => {
		e.preventDefault();
		e.stopPropagation();
	};
	private blur = () => {
		for (const button of MOUSE_BUTTONS) {
			this.manager.setValue(button, 0);
		}
	};
}
