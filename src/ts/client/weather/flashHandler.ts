import { PonyTownGame } from '../game';
import { LightHandler } from './lightController';
import { random } from '../../lodash';

export class FlashHandler {
	private transition = 0;
	private waitTime = 5;
	private counter = 0;

	constructor(private game: PonyTownGame, private lightHandler: LightHandler) {}
	update(delta: number) {
		if (!this.transition && !this.counter) return;
		const multiplayer = delta * 0.05;
		if (!this.counter) return;
		if (this.transition > 0) {
			this.transition -= multiplayer;
		}
		if (this.transition < 0) this.transition = 0;
		if (this.transition === 0 && this.counter && this.waitTime) {
			this.waitTime -= multiplayer;
			if (this.waitTime < 0) {
				this.counter--;
				this.randomTransition();
			}
			return;
		}
		if (this.game.settings.browser.disableFlashes) return;

		this.game.lightData = this.lightHandler.lightenLightData(0.5, this.game.lightData);
	}
	flash(times = 1) {
		this.counter = times;
		this.randomTransition();
	}
	private randomTransition() {
		this.transition = random(4, 8);
		this.waitTime = random(4, 8);
	}
}
