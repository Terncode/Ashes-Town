import { PonyTownGame } from '../client/game';
import { WorldMap, Weather, Region, CreateEntityMethod, Entity, GraphicsQuality, MapType } from './interfaces';
import { tileHeight, tileWidth, REGION_SIZE, SECOND } from './constants';
import { getAnyBounds, addEntity, forEachRegion, removeEntityDirectly, removeEntity } from './worldMap';
import { raindrop, rain, cliffS3, cliffS2, cliffS1, bench1, tower4overlay, cliffSE, cliffSW, cliffSb, cliffSbEntrance, RAIN_HEIGHT } from './entities';
import { clamp } from './utils';
import { LightData } from './timeUtils';
import { colorToHSVA, colorFromHSVA, colorToRGBA, colorFromRGBA } from './color';
import { random, sampleSize } from '../lodash';

type Raindrop = {
	entity: Entity;
	lifetime: number;
};

export class WeatherHandler {
	private readonly MAX_RAINDROPS = 25;
	private readonly TRANSITION_TIME = 0.04;
	private readonly rainDropFrameRate = 4;
	private readonly regionSafeOffset = 0.05;
	private indoor = false;
	private weather: Weather;
	private raindropSprites = new Map<Region, Raindrop[]>();
	private rainSprites = new Set<Region>();
	private lightCopy: LightData;
	private rainTransition = 0;
	private radStormsTransition = 0;
	private totalFlashed = 0;
	private flash = 0;
	private randomFlash: number|undefined;

	constructor(private game: PonyTownGame) {
		this.weather = game.map.state.weather;
		this.lightCopy = this.setLightData(game.lightData);
		this.indoor = this.isIndoor(game.map.type);
	}

	tick(delta: number) {
		this.handleRain(delta);
		this.handleRadStorms(delta);
		this.handleFlash(delta);
		if (!this.isWeatherInProgress) {
			this.game.lightData = this.lightCopy;
		}
	}

	updateWeather(instant = false) {
		const indoor = this.isIndoor(this.mapType);
		if (this.weather === this.mapWeather && this.indoor === indoor) return;
		this.updateTracks();

		const updateProps = () => {
			this.weather = this.mapWeather;
			this.indoor = indoor;
		};
		if (indoor) {
			updateProps();
			this.removeAllWeatherEffects();
			return;
		}
		if (instant || this.indoor !== indoor) {
			if (!indoor) {
				switch (this.weather) {
					case Weather.Rain:
						this.rainTransition = 100;
						break;
					case Weather.RadStorm:
						this.radStormsTransition = 100;
						break;
					case Weather.RadStorm:
					break;
					default:
						this.removeAllWeatherEffects();
					break;
				}
				updateProps();
				return;
			}
			updateProps();
			this.removeAllWeatherEffects();
			return;
		}
		updateProps();
	}
	removeWeatherEffectFromRegion(region: Region) {
		this.rainSprites.delete(region);
		this.raindropSprites.delete(region);
	}

	setLightData(lightData: LightData) {
		const lightColor = {
			lightColors: [...lightData.lightColors],
			shadowColors: [...lightData.shadowColors],
			lightStops: [...lightData.lightStops],
		};
		this.lightCopy = lightColor;
		return this.lightCopy;
	}

	private handleRain(delta: number) {
		if (this.indoor) return;
		const multiplayer = delta * this.TRANSITION_TIME;
		if (this.weather === Weather.Rain && this.canDoTransition(Weather.Rain)) {
			this.rainTransition += multiplayer;
		} else if (this.rainTransition === 0) {
			if (this.raindropSprites.size ) {
				this.removeRaindropSprites();
				this.removeRaindrops();
			}
			return;
		} else {
			this.rainTransition -= multiplayer;
		}

		this.rainTransition = clamp(this.rainTransition, 0, 100);

		if (this.rainTransition > 1) {
			this.game.lightData = this.darkenLightData(this.rainTransition * 0.003);
		}

		if (this.rainTransition > 50) {
			this.addRainEffects();
			if (this.game.settings.browser.graphicsQuality === GraphicsQuality.High) {
				this.removeExpiredRaindropsFromEachRegion(delta *  .019);
			}
		} else if (this.rainTransition < 50  ) {
			this.removeRain();
		}

		if (this.game.settings.browser.graphicsQuality !== GraphicsQuality.Low && this.rainTransition > 25) {
			this.addRaindropSprites();
		} else {
			this.removeRaindropSprites();
		}
	}

	private handleRadStorms(delta: number) {
		if (this.indoor) return;
		const multiplayer = delta * this.TRANSITION_TIME;
		if (this.weather === Weather.RadStorm && this.canDoTransition(Weather.RadStorm)) {
			this.radStormsTransition += multiplayer;
		} else if (this.radStormsTransition === 0) {
			return;
		} else {
			this.radStormsTransition -= multiplayer;
		}
		if (!this.randomFlash) {
			this.randomFlash = Date.now() + random(SECOND * 25, SECOND * 60);
			this.totalFlashed = random(1, 3);
		} else if (this.randomFlash < Date.now() && !this.flash && this.totalFlashed) {
			this.flash = this.totalFlashed % 2 === 0 ? random(7, 15) : 0 ;
			this.totalFlashed--;
			if (!this.totalFlashed) {
				this.randomFlash = undefined;
			}
		}

		this.radStormsTransition = clamp(this.radStormsTransition, 0, 100);
		this.game.lightData = this.greenifyLightData(this.radStormsTransition * 0.004);
	}

	private handleFlash(delta: number) {
		if (this.indoor) return;
		if (this.flash === 0) return;
		const multiplayer = delta * 0.05;
		this.flash -= multiplayer;
		if (this.flash < 0) this.flash = 0;
		this.game.lightData = this.lightenLightData(1, this.game.lightData);
	}

	private removeAllWeatherEffects() {
		this.radStormsTransition = 0;
		this.rainTransition = 0;
		this.flash = 0;
		this.randomFlash = undefined;
		this.clearRainSprites();
		this.removeRaindrops();
	}

	private isIndoor(mapType: MapType) {
		switch (mapType) {
			case MapType.Cave:
			case MapType.House:
			case MapType.Saloon:
			case MapType.Sewers:
			case MapType.Stable:
				return true;
			default:
				return false;
		}
	}

	private clearRainSprites() {
		this.raindropSprites.clear();
		this.rainSprites.clear();
	}

	private addRainEffects() {
		forEachRegion(this.game.map, region => {
			this.addRainEffectToRegion(this.game.map, region);
		});
	}

	private darkenLightData(darken: number, lightData?: LightData) {
		const lt = lightData ? lightData : this.lightCopy;

		const lightColors = lt.lightColors.map(c => {
			const HSVA =  colorToHSVA(c);
			HSVA.v = HSVA.v - HSVA.v * darken;
			return colorFromHSVA(HSVA.h, HSVA.s, HSVA.v, HSVA.a);
		});

		const shadowColors = lt.shadowColors.map(c => {
			const HSVA =  colorToHSVA(c);
			HSVA.a = HSVA.a + HSVA.a * darken;
			return colorFromHSVA(HSVA.h, HSVA.s, HSVA.v, HSVA.a);
		});

		const lightDataNew = {
			lightColors,
			lightStops: this.lightCopy.lightStops,
			shadowColors,
		};
		return lightDataNew;
	}

	private lightenLightData(lighten: number, lightData?: LightData) {
		const lt = lightData ? lightData : this.lightCopy;

		const lightColors = lt.lightColors.map(c => {
			const HSVA =  colorToHSVA(c);
			HSVA.v = HSVA.v + HSVA.v * lighten;
			HSVA.s = HSVA.s - HSVA.s * lighten;
			return colorFromHSVA(HSVA.h, HSVA.s, HSVA.v, HSVA.a);
		});

		const lightDataNew = {
			lightColors,
			lightStops: this.lightCopy.lightStops,
			shadowColors: this.lightCopy.shadowColors,
		};
		return lightDataNew;
	}

	private greenifyLightData(multiplayer: number, lightData?: LightData) {

		const lt = lightData ? lightData : this.lightCopy;
		const lightColors = lt.lightColors.map(c => {
			const RGB =  colorToRGBA(c);
			RGB.r = clamp(RGB.r - RGB.r * multiplayer, 0, 255);
			RGB.g = clamp(RGB.g + RGB.g * multiplayer, 0, 255);
			RGB.b = clamp(RGB.b - RGB.b * multiplayer, 0, 255);
			return colorFromRGBA(RGB.r, RGB.g, RGB.b, RGB.a);
		});

		const lightDataNew = {
			lightColors,
			lightStops: this.lightCopy.lightStops,
			shadowColors: this.lightCopy.shadowColors,
		};

		return lightDataNew;
	}


	private addRainEffectToRegion(map: WorldMap, region: Region) {
		if (this.rainSprites.has(region)) return;
		const {xMin, xMax, yMin, yMax} = this.getRegionBounds(region);
		const RAIN_HEIGHT_CALCULATED = Math.floor(RAIN_HEIGHT / tileHeight);
		const maxRegions = map.height / REGION_SIZE;
		const invertedY = (maxRegions - region.y) * REGION_SIZE - REGION_SIZE;
		const rand = Math.random() * 0.9;
		for (let rainY = 0; rainY < map.height; rainY += RAIN_HEIGHT_CALCULATED ) {
			if (invertedY <= rainY && invertedY + REGION_SIZE >= rainY ) {
				for (let i = 0; i < REGION_SIZE; i++) {
					const x = clamp(xMin + i + rand, xMin + this.regionSafeOffset, xMax - this.regionSafeOffset);
					const y = clamp(map.height - rainY + rand, yMin + this.regionSafeOffset, yMax - this.regionSafeOffset);
					const entity = rain(x, y);
					addEntity(map, entity);
				}
			}
		}
		this.rainSprites.add(region);
	}

	private removeRain() {
		const effects = this.game.map.entities.filter(e => e.id === 0 && e.type === rain.type);
		for (const entity of effects) {
			removeEntityDirectly(this.game.map, entity);
		}
		this.rainSprites.clear();
	}

	private removeRaindrops() {
		const effects = this.game.map.entities.filter(e => e.id === 0 && e.type === raindrop.type );
		for (const entity of effects) {
			removeEntityDirectly(this.game.map, entity);
		}
		this.raindropSprites.clear();
	}


	private findEntityByCords(world: WorldMap, x: number, y: number, ignoreEntities: CreateEntityMethod['type'][]) {
		return world.entities.find(entity => {
			if (!ignoreEntities.includes(entity.type)) return false;
			const bound = getAnyBounds(entity);
			if (!bound) return false;
			const offset = 0.1;
			const cx = entity.x + (bound.x / tileWidth) - offset;
			if (cx > x) return false;
			const cy = entity.y + (bound.y / tileHeight) - offset;
			if (cy > y) return false;
			const wx = cx + (bound.w / tileWidth) + offset;
			if ( wx < x) return false;
			const hy = cy + (bound.h / tileHeight) + offset;
			if ( hy < y) return false;
			return true;
		});
	}

	private updateTracks() {
		this.game.audio.initTracks(this.game.season, this.game.holiday, this.game.map.type, this.game.map.state.weather);
		this.game.audio.playRandomTrack();
	}

	private addRaindropSprites() {
		const size = this.game.settings.browser.graphicsQuality === GraphicsQuality.High ? 20 : 2;
		const regions = sampleSize(this.game.map.regions.filter(r => r), size) as Region[];
		regions.forEach(region => {
			const droplets = this.raindropSprites.get(region) || [];

			if (droplets.length < this.MAX_RAINDROPS) {
				const shouldNotSpawnOnEntities = [
					cliffS1.type,
					cliffS2.type,
					cliffS3.type,
					cliffSE.type,
					cliffSW.type,
					cliffSb.type,
					cliffSbEntrance.type,
					raindrop.type,
					tower4overlay.type,
					bench1.type,
				];
				const {xMin, xMax, yMin, yMax} = this.getRegionBounds(region);
				const x = random(xMax - this.regionSafeOffset, xMin + this.regionSafeOffset, true);
				const y = random(yMax - this.regionSafeOffset, yMin + this.regionSafeOffset, true);
				if (!this.findEntityByCords(this.game.map, x, y, shouldNotSpawnOnEntities)) {
					const entity = raindrop(x, y) ;
					droplets.push({entity, lifetime: 0});
					this.raindropSprites.set(region, droplets);
					addEntity(this.game.map, entity);
				}
			}
		});
	}

	private removeExpiredRaindropsFromEachRegion(addTime: number) {
		this.raindropSprites.forEach(drops => {
			drops.forEach(drop => {
				drop.lifetime += addTime;
				if (drop.lifetime > this.rainDropFrameRate) {
					const indexOf = drops.indexOf(drop);
					const entityToRemove = drops.splice(indexOf, 1);
					removeEntity(this.game.map, entityToRemove[0].entity);
				}
			});
		});
	}

	private removeRaindropSprites() {
		forEachRegion(this.game.map, region => {
			const droplets = this.raindropSprites.get(region) || [];
			if (droplets.length) {
				const drop = droplets.shift()!;
				removeEntity(this.game.map, drop.entity);
				if (!droplets.length) this.raindropSprites.delete(region);
			}
		});
	}

	private getRegionBounds(region: Region) {
		const xMin = region.x * REGION_SIZE;
		const xMax = xMin + REGION_SIZE;
		const yMin = region.y * REGION_SIZE;
		const yMax = yMin + REGION_SIZE;
		return {xMin, xMax, yMin, yMax};
	}

	private canDoTransition(weather: Weather): boolean {
		switch (weather) {
			case Weather.RadStorm:
				if (this.rainTransition !== 0) return false;
				return true;
			case Weather.Rain:
				if (this.radStormsTransition !== 0) return false;
				return true;
			default:
				return false;
		}
	}

	private get isWeatherInProgress(): boolean {
		if(this.weather !== Weather.None) return true;
		if (this.rainTransition !== 0) return true;
		if (this.radStormsTransition !== 0) return true;
		return false;
	}

	private get mapWeather() {
		return this.game.map.state.weather;
	}
	private get mapType() {
		return this.game.map.type;
	}
}
