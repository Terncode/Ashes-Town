import { Point } from '../../common/interfaces/interfaces';
import { point } from '../../common/utils';
import { UserInput } from '../input/input';
import { InputManager } from '../input/inputManager';

interface PointerEvent {
	isDown: boolean;
	position: Point;
}

export class PointerTracker {
	isDown = false;
	isPressed = false;
	isReleased = false;
	position = point(0, 0);
	private events: PointerEvent[] = [];

	constructor(private input: InputManager) {
		const buttons = [UserInput.MOUSE_BUTTON_1, UserInput.TOUCH_START];
		input.onPressed(buttons, () => this.setDown(true));
		input.onReleased(buttons, () => this.setDown(false));
	}

	update() {
		const event = this.events.shift();
		const isDown = event ? event.isDown : this.isDown;
		this.isPressed = isDown && !this.isDown;
		this.isReleased = !isDown && this.isDown;
		this.isDown = isDown;
		this.position = event ? event.position : point(this.input.pointerX, this.input.pointerY);
	}

	setDown(isDown: boolean) {
		this.events.push({ isDown, position: point(this.input.pointerX, this.input.pointerY) });
	}
}
