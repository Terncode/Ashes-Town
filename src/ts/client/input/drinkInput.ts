import { clamp, random } from 'lodash';
import { point } from '../../common/utils';
import { InputManager } from './inputManager';

export class DrunkInput {
	private point = point(0, 0);
	private drunkValue = false;
	private last = 0;
	enabled = false;

	constructor(private inputManager: InputManager) {}
	run() {
		if (!this.enabled)
			return;
		this.point.x = this.inputManager.axisX;
		this.point.y = this.inputManager.axisY;

		const now = Date.now();
		const duration = 500;
		if (this.last + duration < now) {
			this.last = now;
			this.drunkValue = !random(0, 1);
		}
		return this;
	}

	get axisX() {
		const y = this.point.y;
		let x = this.point.x;
		if (y && !x) {
			x = this.getRandom(this.drunkValue);
		} else if (x) {
			x = -x + (this.getRandom(this.drunkValue) * 2);
		}
		return clamp(x, -1, 1);
	}
	get axisY() {
		let y = this.inputManager.axisY;
		const x = this.inputManager.axisX;
		if (x && !y) {
			y = this.getRandom(this.drunkValue);
		} else if (y) {
			y = -y + (this.getRandom(this.drunkValue) * 2);
		}

		return clamp(y, -1, 1);
	}
	private getRandom(negative:	boolean) {
		const ran = random(0.15, 0.3);
		return negative ? -ran : ran;
	}
}
