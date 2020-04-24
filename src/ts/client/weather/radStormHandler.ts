import { LightHandler } from './lightController';
import { PonyTownGame } from '../game';
import { clamp, random } from '../../lodash';
import { WeatherHandler } from '../../common/interfaces';
import { FlashHandler } from './flashHandler';
import { SECOND } from '../../common/constants';

export class RadStormHandler implements WeatherHandler  {
	private readonly TRANSITION_TIME = 0.005;
	private radStormsTransition = 0;
	private randomFlash: number | undefined;

	constructor(private game: PonyTownGame, private lightHandler: LightHandler, private flashHandler: FlashHandler) {}

	update(delta: number, canDoTransition: boolean) {
		this.flashHandler;
		const multiplayer = delta * this.TRANSITION_TIME;
		if (canDoTransition) {
			this.radStormsTransition += multiplayer;
		} else if (this.radStormsTransition === 0) {
			return;
		} else {
			this.radStormsTransition -= multiplayer;
		}
		if (!this.randomFlash) {
			this.randomFlash = Date.now() + random(SECOND * 25, SECOND * 60 );
		} else if (this.randomFlash < Date.now()) {
			this.flashHandler.flash(random(1, 2));
			this.randomFlash = undefined;
		}

		this.radStormsTransition = clamp(this.radStormsTransition, 0, 100);
		const darkenLights = this.lightHandler.darkenLightData(this.radStormsTransition * 0.003);
		this.game.lightData = this.lightHandler.greenifyLightData(this.radStormsTransition * 0.004, darkenLights);
	}

	create() {
		this.radStormsTransition = 100;
	}

	remove() {
		this.radStormsTransition = 0;
	}

	get transition() {
		return this.radStormsTransition;
	}
}
