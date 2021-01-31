import { removeEntity, forEachRegion, removeEntityDirectly, addEntity, getRegionBoundsCords, getAnyBounds, getRegionsAroundRegion } from '../../common/worldMap';
import { caveEPlanks1, caveEPlanks2, tent1top1, tent1top2, tent1top3, tent1topcut1a, tent1topcut2a, tent1topcut3a, tent1topcut1, tent1topcut2, tent1topcut3, pierPier, tent3top, tent2bottom, campfireOn, bench1, tower4overlay, raindrop, cliffSbEntrance, cliffSb, cliffSW, cliffSE, cliffS3, cliffS2, cliffS1, RAIN_HEIGHT, rain, bridgeperila, manhole } from '../../common/entities';
import { random, clamp, sampleSize } from '../../lodash';
import { PonyTownGame } from '../game';
import { Entity, Region, GraphicsQuality, WorldMap, WeatherHandler, WeatherDetails, Weather, PaletteSpriteBatch, Camera } from '../../common/interfaces';
import { LightHandler } from './lightController';
import { tileHeight, REGION_SIZE, tileWidth, REGION_HEIGHT, REGION_WIDTH } from '../../common/constants';
import { toScreenX, toScreenY } from '../../common/positionUtils';
import { includes } from '../../common/utils';
import { BLACK } from '../../common/colors';
import { withAlphaFloat } from '../../common/color';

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
	private readonly MAX_RAINDROPS = 10;
	private readonly TRANSITION_TIME = 0.04;
	private readonly RAINDROP_FRAMERATE = 5;
	private readonly REGION_SAFE_OFFSET = 0.05;

	private raindropSpawnable = new Map<Region, Uint8Array>();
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
			this.removeExpiredRaindropsFromEachRegion(delta *  .019);
			
		} else if (this.rainTransition < 50 || this.weatherDetails === WeatherDetails.None ) {
			this.removeRain();
		}

		if (this.rainTransition > 25 && this.weatherDetails !== WeatherDetails.None) {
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
	addNewRegion(region: Region) {
		const regions = getRegionsAroundRegion(region, this.game.map);
		for (let i = 0; i < regions.length; i++) {
			this.raindropSpawnable.delete(regions[i]);
		}
	}
	removeOldRegion(region: Region) {
		this.raindropSpawnable.delete(region);
		this.raindropSprites.delete(region);
		this.rainSprites.delete(region);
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
		const regions = sampleSize(this.game.map.regions.filter(r => r) as Region[], size);
		for (let i = 0; i < regions.length; i++) {
			const region = regions[i];
			if (!region)
				continue;
			const droplets = this.raindropSprites.get(region) || [];
			if (droplets.length < this.MAX_RAINDROPS) {
				const {xMin, xMax, yMin, yMax} = getRegionBoundsCords(region);

				const x = random(xMax - this.REGION_SAFE_OFFSET, xMin + this.REGION_SAFE_OFFSET + 1);
				const y = random(yMax - this.REGION_SAFE_OFFSET, yMin + this.REGION_SAFE_OFFSET + 1);
				if (this.canSpawnRaindrop(region, x, y)) {
					const entity = raindrop(x, y) ;
					droplets.push({entity, lifetime: 0});
					this.raindropSprites.set(region, droplets);
					addEntity(this.game.map, entity);
				}
			}

		}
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
		this.raindropSpawnable.clear();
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
		this.raindropSpawnable.clear();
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
				return 50;
			case WeatherDetails.Medium:
				return 25;
			case WeatherDetails.Minimal:
				return 3;
			default:
				return 0;
		}
	}
	private get weatherDetails() {
		return this.game.settings.browser.weatherDetails;
	}
	private canSpawnRaindrop(region: Region, x: number, y: number) {

		const rx = clamp(Math.floor((x - region.x * REGION_SIZE) * tileWidth), 0, REGION_WIDTH);
		const ry = clamp(Math.floor((y - region.y * REGION_SIZE) * tileHeight), 0, REGION_HEIGHT);

		const spawnable = this.findOfCreateSpawnable(region!);
		return spawnable[rx + ry * REGION_WIDTH];
	}
	findOfCreateSpawnable(region: Region, regenerate = false) {
		let array = this.raindropSpawnable.get(region);
		if (regenerate || !array) {
			array = new Uint8Array(REGION_SIZE * REGION_SIZE * tileWidth * tileHeight);
			//array.fill(1);
			const entities = this.game.map.entities.filter(e => includes(doNotSpawnRainDropletsOn, e.type));
			array.fill(1);
			if (entities.length) {
				const baseX = region.x * REGION_SIZE;
				const baseY = region.y * REGION_SIZE;

				for (let i = 0; i < entities.length; i++) {
					const entity = entities[i];
					const b = getAnyBounds(entity);
					if (!b) continue;

					const entityX = toScreenX(entity.x - baseX) | 0;
					const entityY = toScreenY(entity.y - baseY) | 0;
					const baseX0 = (entityX + b.x) | 0;
					const baseY0 = (entityY + b.y) | 0;
					const baseX1 = (baseX0 + b.w) | 0;
					const baseY1 = (baseY0 + b.h) | 0;

					const tx0 = (baseX0) | 0;
					const ty0 = (baseY0) | 0;
					const tx1 = (baseX1 | 0) | 0;
					const ty1 = (baseY1 | 0) | 0;

					const x0 = (tx0 < 0 ? 0 : tx0) | 0;
					const y0 = (ty0 < 0 ? 0 : ty0) | 0;
					const x1 = (tx1 > REGION_WIDTH ? REGION_WIDTH : tx1) | 0;
					const y1 = (ty1 > REGION_HEIGHT ? REGION_HEIGHT : ty1) | 0;

					if (x1 > x0 && y1 > y0) {
						for (let y = y0 | 0; y < y1; y = (y + 1) | 0) {
							const oy = (y * REGION_WIDTH) | 0;

							for (let x = x0 | 0; x < x1; x = (x + 1) | 0) {
								array[(x + oy) | 0] = 0;
							}
						}
					}
				}
			}
			this.raindropSpawnable.set(region, array);
		}

		return array;
	}

	drawDebug(batch: PaletteSpriteBatch, map: WorldMap, camera: Camera) {
		const color = withAlphaFloat(BLACK, 0.4);

		forEachRegion(map, region => {
			const sx = toScreenX(region.x * REGION_SIZE);
			const sy = toScreenY(region.y * REGION_SIZE);
			const w = REGION_WIDTH;
			const h = REGION_HEIGHT;

			const cameraLeft = camera.x;
			const cameraRight = camera.x + camera.w;
			const cameraTop = camera.actualY;
			const cameraBottom = camera.actualY + camera.h;

			if (sx > cameraRight || sy > cameraBottom || (sx + w) < cameraLeft || (sy + h) < cameraTop)
				return;

			for (let y = 0; y < h; y++) {
				if ((sy + y + 1) < cameraTop || (sy + y) > cameraBottom)
					continue;

				for (let x = 0; x < w; x++) {
					if ((sx + x + 1) < cameraLeft || (sx + x) > cameraRight)
						continue;

					const tx = x;
					const spawnable = this.findOfCreateSpawnable(region);
					while (spawnable[x + y * w] !== 1 && x < w) {
						x++;
					}

					if (x > tx) {
						batch.drawRect(color, sx + tx, sy + y, x - tx, 1);
					}
				}
			}
		});
	}
}

