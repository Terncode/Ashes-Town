import { InputController, KeyString, UserInput } from './input';
import { Point } from '../../common/interfaces/interfaces';
import { lengthOfXY, setTransform } from '../../common/utils';
import { InputManager } from './inputManager';
import { MOVING, SECOND } from '../../common/constants';

function getTouch(e: TouchEvent, id: number) {
	if (id !== -1) {
		for (let i = 0; i < e.changedTouches.length; ++i) {
			const touch = e.changedTouches.item(i);

			if (touch && touch.identifier === id) {
				return touch;
			}
		}
	}

	return undefined;
}

export const TOUCH_DEADZONE = 15;
const TOUCH_MAX = 100;

export class TouchController implements InputController {
	private initialized = false;
	private touchId = -1;
	private touch2Id = -1;
	private touchStart: Point = { x: 0, y: 0 };
	private touchCurrent: Point = { x: 0, y: 0 };
	private touchIsDrag = false;
	private tapInvalidated = false;
	private originWalk?: HTMLElement;
	private originTrot?: HTMLElement;
	private originSprint?: HTMLElement;
	private position?: HTMLElement;
	private originShown = false;
	private originTransform?: string;
	private positionShown = false;
	private positionTransform?: string;
	private element?: HTMLElement;
	private longTouchTimeout?: NodeJS.Timeout;
	private secondTouch = 0;

	constructor(private manager: InputManager, private advancedHud: () => boolean) {
	}
	initialize(element: HTMLElement) {
		if (!this.initialized) {
			this.initialized = true;
			this.element = element;
			this.originWalk = document.getElementById('touch-origin-walk')!;
			this.originTrot = document.getElementById('touch-origin-trot')!;
			this.originSprint = document.getElementById('touch-origin-sprint')!;
			this.position = document.getElementById('touch-position')!;

			element.addEventListener('touchstart', this.touchstart);
			element.addEventListener('touchmove', this.touchmove);
			element.addEventListener('touchend', this.touchend);
			window.addEventListener('touchend', this.blur);
			window.addEventListener('blur', this.blur);
		}
	}
	release() {
		this.initialized = false;

		if (this.element) {
			this.element.removeEventListener('touchstart', this.touchstart);
			this.element.removeEventListener('touchmove', this.touchmove);
			this.element.removeEventListener('touchend', this.touchend);
			this.element = undefined;
		}

		window.removeEventListener('touchend', this.blur);
		window.removeEventListener('blur', this.blur);
	}
	update() {
		const showOrigin = this.touchIsDrag && this.touchId !== -1 && !this.manager.isDisableWalking;
		const showPosition = this.touchId !== -1;

		if (this.origin && this.position) {
			if (this.originShown !== showOrigin) {
				this.originShown = showOrigin;
				this.setDisplay(showOrigin);
			}

			if (this.positionShown !== showPosition) {
				this.positionShown = showPosition;
				this.position.style.display = showPosition ? 'block' : 'none';
			}

			if (showOrigin) {
				const transform = (offset: number) => `translate3d(${this.touchStart.x - 40 + offset}px, ${this.touchStart.y - 40 + offset}px, 0px)`;

				if (this.originTransform !== transform(0)) {
					this.originTransform = transform(0);

					setTransform(this.originWalk, transform(0));
					setTransform(this.originTrot, transform(-40));
					setTransform(this.originSprint, transform(-80));
				}
			}

			if (showPosition) {
				const transform = `translate3d(${this.touchCurrent.x - 25}px, ${this.touchCurrent.y - 25}px, 0px)`;

				if (this.positionTransform !== transform) {
					this.positionTransform = transform;
					setTransform(this.position, transform);
				}
			}
		}
	}
	private updateOriginRange(x: number, y: number) {
		if (this.originWalk && this.originTrot && this.originSprint) {
			this.originWalk.style.backgroundColor = this.originTrot.style.backgroundColor = this.originSprint.style.backgroundColor = '';
			this.originWalk.style.border = this.originTrot.style.border = this.originSprint.style.border = '1px solid white';
			//const dist = distanceXY(this.touchStart.x, this.touchStart.y, x, y);
			const dist = lengthOfXY(x, y);
			const backgroundColor = 'rgba(0, 0, 0, 0.33)';
			const border = '3px solid white';
			if (this.advancedHud()) {
				if (dist > MOVING.sprint) {
					this.originSprint.style.backgroundColor = backgroundColor;
					this.originSprint.style.border = border;
				} else if (dist > MOVING.trot) {
					this.originTrot.style.backgroundColor = backgroundColor;
					this.originTrot.style.border = border;
				} else if (dist > 0) {
					this.originWalk.style.backgroundColor = backgroundColor;
					this.originWalk.style.border = border;
				}
				this.originSprint.hidden = false;
				this.originTrot.hidden = false;
			} else {
				this.originSprint.hidden = true;
				this.originTrot.hidden = true;
				this.originWalk.style.backgroundColor = backgroundColor;
				this.originWalk.style.border = border;
			}

		}
	}

	private setDisplay(visible: boolean) {
		this.originWalk!.style.display = visible ? 'block' : 'none';
		this.originTrot!.style.display = visible ? 'block' : 'none';
		this.originSprint!.style.display = visible ? 'block' : 'none';
	}
	get origin() {
		return this.originWalk && this.originTrot && this.originSprint;
	}


	clear() {
	}
	private reset() {
		this.touch2Id = -1;
		this.resetTouch();
	}
	private resetTouch() {
		this.touchId = -1;
		this.touchStart = this.touchCurrent = { x: 0, y: 0 };
		this.touchIsDrag = false;
		this.manager.setValue(UserInput.TOUCH_START, 0);
		this.clearLongTouch();
		this.updateInput();
	}
	private updateInput() {
		const dy = this.touchStart.y - this.touchCurrent.y;
		const dx = this.touchStart.x - this.touchCurrent.x;
		const theta = Math.atan2(dy, dx);
		const dist = Math.sqrt(dy * dy + dx * dx);
		if (dist > TOUCH_DEADZONE) {
			const scaledDist = Math.min((dist - TOUCH_DEADZONE) / (TOUCH_MAX - TOUCH_DEADZONE), 1);
			this.touchIsDrag = true;
			const x = -Math.cos(theta) * scaledDist;
			const y = -Math.sin(theta) * scaledDist;
			this.manager.setValue(UserInput.GAMEPAD_AXIS1_X, x);
			this.manager.setValue(UserInput.GAMEPAD_AXIS1_Y, y);
			this.updateOriginRange(x, y);
		} else {
			this.manager.setValue(UserInput.GAMEPAD_AXIS1_X, 0);
			this.manager.setValue(UserInput.GAMEPAD_AXIS1_Y, 0);
			this.updateOriginRange(0, 0);
		}
	}
	private touchstart = (e: any) => {
		e.cancellable && e.preventDefault();
		e.stopPropagation();

		this.manager.usingTouch = true;
		this.manager.usingGamepad = false;

		if (this.touchId === -1) {
			const touch = e.changedTouches.item(0);

			if (touch) {
				this.tapInvalidated = false;
				this.touchId = touch.identifier;
				this.touchStart = this.touchCurrent = this.getTouchXY(touch);
				this.manager.setValue(UserInput.MOUSE_X, this.touchStart.x);
				this.manager.setValue(UserInput.MOUSE_Y, this.touchStart.y);
				this.manager.setValue(UserInput.TOUCH_START, 1);
				this.clearLongTouch();
				this.longTouchTimeout = setTimeout(this.setLongTouch, SECOND);
			}
		} else if (this.touch2Id === -1) {
			const touch = e.changedTouches.item(0);

			if (touch) {
				this.tapInvalidated = true;
				this.touch2Id = touch.identifier;
			}
		}
	};
	private touchmove = (e: any) => {
		e.preventDefault();
		e.stopPropagation();

		const touch = getTouch(e, this.touchId);

		if (touch) {
			this.touchCurrent = this.getTouchXY(touch);
			this.manager.setValue(UserInput.MOUSE_X, this.touchCurrent.x);
			this.manager.setValue(UserInput.MOUSE_Y, this.touchCurrent.y);
			this.manager.setValue(UserInput.TOUCH_MOVE, 1);
			this.updateInput();
			this.clearLongTouch();
		}
	};
	private touchend = (e: any) => {
		e.preventDefault();
		e.stopPropagation();
		const touch = getTouch(e, this.touchId);

		if (touch) {
			if (!this.touchIsDrag && !this.tapInvalidated) {
				this.manager.setValue(UserInput.MOUSE_X, this.touchStart.x);
				this.manager.setValue(UserInput.MOUSE_Y, this.touchStart.y);
				this.manager.setValue(UserInput.TOUCH_CLICK, 1);
			}
			this.manager.setValue(UserInput.TOUCH_END, 1);
			this.resetTouch();
		}

		const touch2 = getTouch(e, this.touch2Id);

		let secondTouch = 0;
		if (touch2) {
			secondTouch = 1;
			this.touch2Id = -1;
		}
		if (this.secondTouch !== secondTouch) {
			this.secondTouch = secondTouch;
			this.manager.emitRawKey(KeyString.TOUCH_SECOND_CLICK, secondTouch);
		}
	};
	private setLongTouch = () => {
		this.clearLongTouch();

		if (this.manager.isDisableWalking)
			return;

		this.manager.setValue(UserInput.TOUCH_LONG_TAP, 1);
		this.resetTouch();
	};
	private clearLongTouch() {
		if (this.longTouchTimeout !== undefined) {
			clearTimeout(this.longTouchTimeout);
			this.longTouchTimeout = undefined;
		}
	}

	private blur = () => {
		this.reset();
	};
	private getTouchXY(touch: Touch) {
		const { left, top } = this.element!.getBoundingClientRect();

		return {
			x: touch.clientX - left,
			y: touch.clientY - top,
		};
	}
}
