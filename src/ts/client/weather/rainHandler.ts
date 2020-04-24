import { removeEntity, forEachRegion, removeEntityDirectly, addEntity, getRegionBounds, findEntityByCords } from '../../common/worldMap';
import { bench1, tower4overlay, raindrop, cliffSbEntrance, cliffSb, cliffSW, cliffSE, cliffS3, cliffS2, cliffS1, RAIN_HEIGHT, rain } from '../../common/entities';
import { sampleSize, random, clamp } from '../../lodash';
import { PonyTownGame } from '../game';
import { Entity, Region, GraphicsQuality, WorldMap, WeatherHandler } from '../../common/interfaces';
import { LightHandler } from './lightController';
import { tileHeight, REGION_SIZE } from '../../common/constants';

type Raindrop = {
	entity: Entity;
	lifetime: number;
};

export class RainHandler implements WeatherHandler {
	private readonly MAX_RAINDROPS = 25;
	private readonly TRANSITION_TIME = 0.04;
	private readonly RAINDROP_FRAMERATE = 4;
	private readonly REGION_SAFE_OFFSET = 0.05;

	private raindropSprites = new Map<Region, Raindrop[]>();
	private rainSprites = new Set<Region>();
	private rainTransition = 0;

	constructor(private game: PonyTownGame, private lightHandler: LightHandler) {}

	update(delta: number, canDoTransition: boolean) {
		const multiplayer = delta * this.TRANSITION_TIME;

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
				const {xMin, xMax, yMin, yMax} = getRegionBounds(region);
				const x = random(xMax - this.REGION_SAFE_OFFSET, xMin + this.REGION_SAFE_OFFSET, true);
				const y = random(yMax - this.REGION_SAFE_OFFSET, yMin + this.REGION_SAFE_OFFSET, true);
				if (!findEntityByCords(this.game.map, x, y, shouldNotSpawnOnEntities)) {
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
		const {xMin, xMax, yMin, yMax} = getRegionBounds(region);
		const RAIN_HEIGHT_CALCULATED = Math.floor(RAIN_HEIGHT / tileHeight);
		const maxRegions = map.height / REGION_SIZE;
		const invertedY = (maxRegions - region.y) * REGION_SIZE - REGION_SIZE;
		const rand = Math.random() * 0.9;
		for (let rainY = 0; rainY < map.height; rainY += RAIN_HEIGHT_CALCULATED ) {
			if (invertedY <= rainY && invertedY + REGION_SIZE >= rainY ) {
				for (let i = 0; i < REGION_SIZE; i++) {
					const x = clamp(xMin + i + rand, xMin + this.REGION_SAFE_OFFSET, xMax - this.REGION_SAFE_OFFSET);
					const y = clamp(map.height - rainY + rand, yMin + this.REGION_SAFE_OFFSET, yMax - this.REGION_SAFE_OFFSET);
					const entity = rain(x, y);
					addEntity(map, entity);
				}
			}
		}
		this.rainSprites.add(region);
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


	get transition() {
		return this.rainTransition;
	}

}

