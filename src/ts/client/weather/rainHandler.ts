import { removeEntity, forEachRegion, removeEntityDirectly, addEntity, getRegionBoundsCords, pickEntityAroundPoint } from '../../common/worldMap';
import { caveEPlanks1, caveEPlanks2, tent1top1, tent1top2, tent1top3, tent1topcut1a, tent1topcut2a, tent1topcut3a, tent1topcut1, tent1topcut2, tent1topcut3, pierPier, tent3top, tent2bottom, campfireOn, bench1, tower4overlay, raindrop, cliffSbEntrance, cliffSb, cliffSW, cliffSE, cliffS3, cliffS2, cliffS1, RAIN_HEIGHT, rain, bridgeperila, manhole } from '../../common/entities';
import { sampleSize, random, clamp, sample } from '../../lodash';
import { PonyTownGame } from '../game';
import { Entity, Region, GraphicsQuality, WorldMap, WeatherHandler, WeatherDetails, Weather, Point } from '../../common/interfaces';
import { LightHandler } from './lightController';
import { tileHeight, REGION_SIZE, tileWidth } from '../../common/constants';
import { point } from '../../common/utils';

type Raindrop = {
	entity: Entity;
	lifetime: number;
};

const doNotSpawnRainDropletsOn = [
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
	tent3top.type,
	tent2bottom.type,
	campfireOn.type,
	pierPier.type,
	tent1top1.type,
	tent1top2.type,
	tent1top3.type,
	tent1topcut1a.type,
	tent1topcut2a.type,
	tent1topcut3a.type,
	tent1topcut1.type,
	tent1topcut2.type,
	tent1topcut3.type,
	bridgeperila.type,
	manhole.type,
	caveEPlanks1.type,
	caveEPlanks2.type,
];

export class RainHandler implements WeatherHandler {
	private readonly MAX_RAINDROPS = 25;
	private readonly TRANSITION_TIME = 0.04;
	private readonly RAINDROP_FRAMERATE = 4;
	private readonly REGION_SAFE_OFFSET = 0.05;

	private raindropCache = new Map<Region, Point[]>();
	private raindropSprites = new Map<Region, Raindrop[]>();
	private rainSprites = new Set<Region>();
	private rainTransition = 0;
	private currentWeatherDetails?: WeatherDetails;

	constructor(private game: PonyTownGame, private lightHandler: LightHandler) {
		this.currentWeatherDetails = this.weatherDetails;
	}
	update(delta: number, canDoTransition: boolean) {
		const multiplayer = delta * this.TRANSITION_TIME;
		this.checkForSettingsUpdate();

		if (canDoTransition) {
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
			this.game.lightData = this.lightHandler.darkenLightData(this.rainTransition * 0.003);
		}

		if (this.rainTransition > 50 && this.weatherDetails !== WeatherDetails.None) {
			this.addRainEffects();
			if (this.game.settings.browser.graphicsQuality === GraphicsQuality.High) {
				this.removeExpiredRaindropsFromEachRegion(delta *  .019);
			}
		} else if (this.rainTransition < 50 || this.weatherDetails === WeatherDetails.None ) {
			this.removeRain();
		}

		if (this.game.settings.browser.graphicsQuality !== GraphicsQuality.Low && this.rainTransition > 25 && this.weatherDetails !== WeatherDetails.None) {
			this.addRaindropSprites();
		} else {
			this.removeRaindropSprites();
		}
	}
	remove() {
		this.rainTransition = 0;
		this.clearRainSprites();
		this.removeRaindrops();
	}
	create() {
		this.rainTransition = 100;
	}
	removeEffectFromRegion(region: Region) {
		this.rainSprites.delete(region);
		this.raindropSprites.delete(region);
	}
	get transition() {
		return this.rainTransition;
	}
	private checkForSettingsUpdate() {
		if (this.mapWeather === Weather.Rain && this.currentWeatherDetails !== this.game.settings.browser.weatherDetails) {
			this.currentWeatherDetails = this.game.settings.browser.weatherDetails;
			this.removeRaindrops();
		}
	}
	private addRaindropSprites() {
		if (this.weatherDetails === WeatherDetails.None) return;
		let size = 2;
		if (this.game.settings.browser.graphicsQuality === GraphicsQuality.High ) {
			size = this.dropsPerRegions;
		}

		const regions = sampleSize(this.game.map.regions.filter(r => r), size) as Region[];
		regions.forEach(region => {
			const droplets = this.raindropSprites.get(region) || [];
			const raindropCache = this.raindropCache.get(region) || [];
			const loadFromCache = 500;
			if (raindropCache.length > loadFromCache) {
				const filtered = raindropCache.filter(d => !droplets.find(dr => dr.entity.x === d.x && dr.entity.y === d.y));
				const point = sample(filtered)!;
				const entity = raindrop(point.x, point.y) ;
				droplets.push({entity, lifetime: 0});
				this.raindropSprites.set(region, droplets);
				addEntity(this.game.map, entity);
			} else if (droplets.length < this.MAX_RAINDROPS) {
				const {xMin, xMax, yMin, yMax} = getRegionBoundsCords(region);
				const x = random(xMax - this.REGION_SAFE_OFFSET, xMin + this.REGION_SAFE_OFFSET, true);
				const y = random(yMax - this.REGION_SAFE_OFFSET, yMin + this.REGION_SAFE_OFFSET, true);
				if (!pickEntityAroundPoint(this.game.map.entities, point(x, y), 0.1, doNotSpawnRainDropletsOn)) {
					raindropCache.push({x, y});
					this.raindropCache.set(region, raindropCache);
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
				if (drop.lifetime > this.RAINDROP_FRAMERATE) {
					const indexOf = drops.indexOf(drop);
					const entityToRemove = drops.splice(indexOf, 1);
					removeEntity(this.game.map, entityToRemove[0].entity);
				}
			});
		});
	}
	private removeRaindropSprites() {
		this.raindropCache.clear();
		forEachRegion(this.game.map, region => {
			const droplets = this.raindropSprites.get(region) || [];
			if (droplets.length) {
				const drop = droplets.shift()!;
				removeEntity(this.game.map, drop.entity);
				if (!droplets.length) this.raindropSprites.delete(region);
			}
		});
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
	private addRainEffectToRegion(map: WorldMap, region: Region) {
		if (this.rainSprites.has(region)) return;
		const {xMin, xMax, yMin, yMax} = getRegionBoundsCords(region);
		const RAIN_WIDTH = 25;
		const rainHightCalculated = RAIN_HEIGHT / tileHeight;
		const rainWidthCalculated = RAIN_WIDTH / tileWidth;
		const maxRegions = map.height / REGION_SIZE;
		const invertedY = (maxRegions - region.y) * REGION_SIZE - REGION_SIZE;
		const rand = Math.random();
		for (let rainY = 0; rainY < map.height; rainY += rainHightCalculated ) {
			let y = map.height - rainY;
			if (invertedY <= rainY && invertedY + REGION_SIZE >= rainY && yMin <= y && yMax >= y ) {
				y = clamp(y + rand, yMin + this.REGION_SAFE_OFFSET, yMax - this.REGION_SAFE_OFFSET);
				for (let rainX = map.width + rainWidthCalculated; rainX > 0; rainX -= rainWidthCalculated ) {
					let x = map.height - rainX;
					if (xMin <= x && xMax >= x) {
						x = clamp(x + rand, xMin + this.REGION_SAFE_OFFSET, xMax - this.REGION_SAFE_OFFSET);
						const entity = rain(x, y);
						addEntity(map, entity);
					}
				}
			}
		}
		this.rainSprites.add(region);
	}
	private clearRainSprites() {
		this.raindropSprites.clear();
		this.rainSprites.clear();
		this.raindropCache.clear();
	}
	private addRainEffects() {
		forEachRegion(this.game.map, region => {
			this.addRainEffectToRegion(this.game.map, region);
		});
	}
	private get mapWeather() {
		return this.game.map.state.weather;
	}
	private get dropsPerRegions() {
		switch (this.weatherDetails) {
			case WeatherDetails.High:
				return 25;
			case WeatherDetails.Medium:
				return 15;
			case WeatherDetails.Minimal:
				return 2;
			default:
				return 0;
		}
	}
	private get weatherDetails() {
		return this.game.settings.browser.weatherDetails;
	}
}

