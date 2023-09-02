import { LightHandler } from './lightController';
import { PonyTownGame } from '../game';
import { clamp, random } from '../../lodash';
import { WeatherHandler, WorldMap, Region, WeatherDetails } from '../../common/interfaces';
import { FlashHandler } from './flashHandler';
import {  addEntity, forEachRegion, removeEntityDirectly, getRegionBoundsCords } from '../worldMap';
import { fog, /*FOG_HEIGHT, FOG_WIDTH*/ } from '../../common/entities';
import { symGameMap } from '../../common/symbols';
import { setPaletteManager } from '../../common/mixins';
import { getRegionGlobal } from '../../common/region';

export class FogHandler implements WeatherHandler  {
	private readonly TRANSITION_TIME = 0.05;
	private fogTransition = 0;
	private randomFlash: number | undefined;
	private fogSprites = new Set<Region>();

	constructor(
		private game: PonyTownGame,
		private lightHandler: LightHandler,
		private flashHandler: FlashHandler,
		private isRadStorm: boolean) {}

	update(delta: number, canDoTransition: boolean) {
		if (this.isRadStorm && this.randomFlash) this.randomFlash -= delta;
		const transitionTime = this.isRadStorm ? this.TRANSITION_TIME : 1;
		const multiplayer = delta * transitionTime;
		if (canDoTransition) {
			this.fogTransition += multiplayer;
		} else if (this.fogTransition === 0) {
			return;
		} else {
			this.fogTransition -= multiplayer;
		}
		if (this.isRadStorm) {
			if (!this.randomFlash) {
				this.randomFlash = random(20000, 50000);
			} else if (this.randomFlash < 0) {
				this.flashHandler.flash(random(1, 2));
				this.randomFlash = undefined;
			}
		}

		if (this.fogTransition > 50 && this.weatherDetails !== WeatherDetails.None) {
			this.addFogEffects();

		} else if (this.fogTransition < 50 || this.weatherDetails === WeatherDetails.None ) {
			this.removeFog();
		}
		this.fogTransition = clamp(this.fogTransition, 0, 100);
		if (this.isRadStorm) {
			const darkFactor = 0.003;
			const darkenLights = this.lightHandler.darkenLightData(this.fogTransition * darkFactor);

			const greenFactor = 0.0025;
			this.game.lightData = this.lightHandler.greenifyLightData(this.fogTransition * greenFactor, darkenLights);
		}
	}
	create() {
		this.fogTransition = 100;
	}

	remove() {
		this.fogTransition = 0;
		this.removeFog();
	}
	get transition() {
		return this.fogTransition;
	}
	private addFogEffects() {
		setPaletteManager(this.game.paletteManager);
		forEachRegion(this.game[symGameMap], region => {
			this.addFogEffectToRegion(this.game[symGameMap], region);
		});
	}
	private removeFog() {
		const effects = this.game[symGameMap].entities.filter(e => e.id === 0 && e.type === fog.type);
		for (const entity of effects) {
			removeEntityDirectly(this.game[symGameMap], entity);
		}
		this.fogSprites.clear();
	}
	private addFogEffectToRegion(map: WorldMap, region: Region) {
		if (this.fogSprites.has(region)) return;
		const {xMin, yMin} = getRegionBoundsCords(region);
		// Fixes weird graphical glitch and aligns sprits

		if (getRegionGlobal(map, xMin, yMin)) {
			const entity = fog(xMin, yMin);
			addEntity(map, entity);
			entity.y += 12;
		}
		this.fogSprites.add(region);
	}
	private get weatherDetails() {
		return this.game.settings.browser.weatherDetails;
	}
}
