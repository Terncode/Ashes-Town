import { LightHandler } from './lightController';
import { PonyTownGame } from '../game';
import { clamp, random } from '../../lodash';
import { WeatherHandler, WorldMap, Region, WeatherDetails } from '../../common/interfaces';
import { FlashHandler } from './flashHandler';
import { REGION_SIZE, tileHeight, tileWidth } from '../../common/constants';
import {  addEntity, forEachRegion, removeEntityDirectly, getRegionBoundsCords } from '../../common/worldMap';
import { fog, /*FOG_HEIGHT, FOG_WIDTH*/ } from '../../common/entities';
import { symGameMap } from '../../common/symbols';
import { setPaletteManager } from '../../common/mixins';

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
		const {xMin, xMax, yMin, yMax} = getRegionBoundsCords(region);

		// Fixes weird graphical glitch and aligns sprits
		const graphicalGlitchFix = 99.99;
		const FOG_WIDTH = 100;

		const fogHightCalculated = /*FOG_HEIGHT*/ graphicalGlitchFix / tileHeight;
		const fogWidthCalculated = FOG_WIDTH / tileWidth;
		const maxRegions = map.height / REGION_SIZE;
		const invertedY = (maxRegions - region.y) * REGION_SIZE - REGION_SIZE;
		for (let fogY = 0; fogY < map.height; fogY += fogHightCalculated ) {
			const y = map.height - fogY;
			if (invertedY <= fogY && invertedY + REGION_SIZE >= fogY && yMin <= y && yMax >= y ) {
				for (let fogX = map.width + fogWidthCalculated; fogX > 0; fogX -= fogWidthCalculated ) {
					const x = map.height - fogX;
					if (xMin <= x && xMax >= x) {
						const entity = fog(x, y);
						addEntity(map, entity);
						entity.y += 12; // manually fix position because of graphicalGlitchFix
						entity.x += 1.5;
					}
				}
			}
		}
		this.fogSprites.add(region);
	}
	private get weatherDetails() {
		return this.game.settings.browser.weatherDetails;
	}
}
