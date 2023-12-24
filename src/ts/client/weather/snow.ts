import { Entity, Region, WeatherDetails, CreateEntityMethod } from '../../common/interfaces/interfaces';
import { clamp, pushUniq, removeItem, sample } from '../../common/utils';
import { addEntity, addEntityToRegion, getRegionBoundsCords, removeEntity, removeEntityFromRegion } from '../worldMap';
import { random } from '../../lodash';
import { PonyTownGame } from '../game';
import { toWorldY } from '../../common/positionUtils';
import { getRegionGlobal } from '../../common/region';
import { Weather } from '../../common/interfaces/commonInterfaces';
import { setPaletteManager } from '../../common/paletteManager';
import { Pool } from '../../common/pool';
import { EntityPool } from '../../common/utilClasses';
interface EntityLife {
	entity: Entity;
	speed: number;
}

type Args = [Entity, number];
export class EntityLifePool extends Pool<EntityLife, Args> {
	constructor(limit: number, private getEntity: () => Entity, private r: (e: Entity) => void) {
		super(limit);
	}
	protected reset(entityLife: EntityLife, [entity, speed]: Args) {
		this.r(entityLife.entity);
		entityLife.entity = entity;
		entityLife.speed = speed;
	}
	protected new() {
		return { entity: this.getEntity(), speed: 0 };
	}
}


export class Snow {
	private readonly Y_OFFSET = toWorldY(200);
	private readonly TRANSITION_TIME = 0.008;
	private readonly REGION_SAFE_OFFSET = 0.05;
	private readonly MIN_SPEED = 0.002;
	private readonly MAX_SPEED = 0.003;
	private readonly pool: EntityPool;
	private readonly poolLife: EntityLifePool;
	private speed = random(this.MIN_SPEED, this.MAX_SPEED);
	private direction = 0;
	private snowflakeMap = new Map<Region, EntityLife[]>();
	private snowTransition = 0;
	private nextIntensity = 0;
	private nextSpeed = 0;
	private currentWeatherDetails: WeatherDetails | undefined = WeatherDetails.Medium;
	private active = false;

	constructor(private game: PonyTownGame, snowEntities: CreateEntityMethod[], private config: {min: number, mid: number, max: number}  ) {
		this.setDirection(random(0, 90));
		this.pool = new EntityPool(this.config.max * 100, snowEntities);
		this.poolLife = new EntityLifePool(this.config.max * 100, () => this.pool.get(0, 0), e => this.pool.free(e));
	}

	create() {
		this.snowTransition = 100;
		this.removeAllSnowFlakes();
		const waitForRegions = () => {
			const regions = this.game.__map.__regions.filter(r => r) as Region[];
			if (!regions.length) {
				requestAnimationFrame(waitForRegions);
				return;
			}
			for (const region of regions) {
				this.addManyRandomSnowToRegion(region);
			}
		};
		requestAnimationFrame(waitForRegions);
	}

	update(delta: number, canDoTransition: boolean) {
		this.active = canDoTransition;
		const multiplayer = delta * this.TRANSITION_TIME;
		if (canDoTransition) {
			this.snowTransition += multiplayer;
		} else if (this.snowTransition === 0) {
			/* do nothing */
		} else {
			this.snowTransition -= multiplayer;
		}
		this.snowTransition = clamp(this.snowTransition, 0, 100);

		if (this.weatherDetails !== WeatherDetails.None && this.transition !== 0) {
			delta = clamp(delta, 0, 50);
			this.nextIntensity += delta;
			this.nextSpeed += delta;

			if (this.nextIntensity > 57000) {
				this.nextIntensity = 0;
			}
			if (this.nextSpeed > 2500) {
				this.nextSpeed = 0;
				this.getNewSpeed();
			}
			this.checkForSettingsUpdate();
			this.updateSnow(delta);

		} else if (this.snowflakeMap.size) {
			this.removeAllSnowFlakes();
		}
	}

	updateSnow(delta: number) {
		const speed = delta * this.speed;
		this.updateDirection(delta);
		const { speedX, speedY } = this.calculateSpeed();
		let existingRegions = this.game.__map.__regions.filter(r => r) as Region[];
		const missingRegions: Region[] = [...existingRegions];


		this.snowflakeMap.forEach((entities, region) => {
			for (const entity of entities) {
				entity.entity.x += ((speedX * speed) * entity.speed);
				entity.entity.y += ((speedY * speed) * entity.speed);
			}
			removeItem(missingRegions, region);
			if (!existingRegions.includes(region)) {
				this.snowflakeMap.delete(region);
				for (const entity of entities) {
					this.removeEntity(entity, region);
				}
			} else {
				const { xMax, xMin, yMax, yMin } = getRegionBoundsCords(region);
				const updateEntities: EntityLife[] = [];
				for (const entity of entities) {
					if (entity.entity.x > xMax || entity.entity.y > yMax ||
						entity.entity.x < xMin || entity.entity.y < yMin ) {
						updateEntities.push(entity);
					}
				}
				for (const entity of updateEntities) {
					this.updateRegion(entity, region);
				}
			}
		});

		if (!this.active) {
			for (const region of existingRegions) {
				const entities = this.snowflakeMap.get(region) || [];
				const maxEntities = this.maxEntitiesInRegion * (this.transition / 100);
				if (entities.length > maxEntities) {
					const entity = sample(entities)!;
					if (entity) {
						this.removeEntity(entity, region);
					}
				}
			}
		} else {
			for (const region of existingRegions) {
				const entities = this.snowflakeMap.get(region) || [];
				if (entities.length < this.maxEntitiesInRegion * (this.transition / 100)) {
					this.addRandomSnowToRegion(region);
				}
			}
		}
	}
	private checkForSettingsUpdate() {
		if (this.map.state.weather === Weather.Snow && this.currentWeatherDetails !== this.game.settings.browser.weatherDetails) {
			this.currentWeatherDetails = this.game.settings.browser.weatherDetails;
			this.removeAllSnowFlakes();
		}
	}
	private addManyRandomSnowToRegion(region: Region) {
		setPaletteManager(this.game.paletteManager);
		const entities = this.snowflakeMap.get(region) || [];
		if (entities.length < this.maxEntitiesInRegion) {
			const snowflakesCount = this.maxEntitiesInRegion - entities.length;
			for (let i = 0; i < snowflakesCount; i++) {
				this.addRandomSnowToRegion(region);
			}
		}
	}
	private addRandomSnowToRegion(region: Region) {
		const {xMin, xMax, yMin, yMax} = getRegionBoundsCords(region);
		let y = random(yMax - this.REGION_SAFE_OFFSET, yMin + this.REGION_SAFE_OFFSET, true);
		let x = random(xMax - this.REGION_SAFE_OFFSET, xMin + this.REGION_SAFE_OFFSET, true);
		const entity = this.pool.get(x, y);
		const entityLife: EntityLife = this.poolLife.get(entity, random(0.90, 1.1));
		this.addEntity(entityLife, region);
	}
	private removeAllSnowFlakes() {
		this.snowflakeMap.forEach((entitiesLife, region) => {
			for (const entity of entitiesLife) {
				this.removeEntity(entity, region);
			}
		});
	}
	private get weatherDetails() {
		return this.game.settings.browser.weatherDetails;
	}
	private addEntity(entity: EntityLife, region: Region) {
		const entities = this.snowflakeMap.get(region) || [];
		setPaletteManager(this.game.paletteManager);
		if (!entities.includes(entity)) {
			pushUniq(entities, entity);
			addEntity(this.game.__map, entity.entity);
			entity.entity.y += this.Y_OFFSET;
			this.snowflakeMap.set(region, entities);
		}
	}
	private removeEntity(entity: EntityLife, region: Region) {
		setPaletteManager(this.game.paletteManager);
		const entities = this.snowflakeMap.get(region) || [];
		removeItem(entities, entity);
		this.snowflakeMap.set(region, entities);
		removeEntity(this.game.__map, entity.entity);
		this.pool.free(entity.entity);
		this.poolLife.free(entity);
		if (!entities.length) {
			this.snowflakeMap.delete(region);
		}
	}
	private updateRegion(entity: EntityLife, region: Region) {
		setPaletteManager(this.game.paletteManager);
		const newRegion = getRegionGlobal(this.game.__map, entity.entity.x, entity.entity.y - this.Y_OFFSET);
		if (newRegion === region) {
			return region;
		}
		if (newRegion) {
			const entities = this.snowflakeMap.get(region) || [];
			removeItem(entities, entity);
			removeEntityFromRegion(region, entity.entity, this.game.__map);
			this.snowflakeMap.set(region, entities);

			const newEntities = this.snowflakeMap.get(newRegion) || [];
			pushUniq(newEntities, entity);
			addEntityToRegion(newRegion, entity.entity, this.game.__map);
			this.snowflakeMap.set(newRegion, newEntities);
		} else {
			this.removeEntity(entity, region);
		}
		return region;
	}
	remove() {
		this.snowTransition = 0;
		this.removeAllSnowFlakes();
	}
	private getNewSpeed() {
		const counter = this.MIN_SPEED * 0.001;
		const ran = random(this.speed - counter, this.speed + counter, true);
		this.speed = clamp(ran, this.MIN_SPEED, this.MAX_SPEED);
	}
	private calculateSpeed() {
		let direction = this.direction - 45;
		let speedX = 0;
		let speedY = 0;
		if (direction < 90) {
			speedX = direction / 90;
			speedY = 1 - (direction / 90);
		} else {
			direction = direction - 270;
			speedX = -(1 - direction / 90);
			speedY = direction / 90;
		}
		return { speedX, speedY };
	}
	private updateDirection(delta: number) {
		const multiplayer = delta * 0.05;
		this.setDirection(random(this.direction - multiplayer, this.direction + multiplayer));
	}
	private setDirection(direction: number) {
		if (direction > 90) {
			this.direction -= 5;
		} else {
			this.direction = Math.abs(direction % 90);
		}
	}
	get transition() {
		return this.snowTransition;
	}
	private get map() {
		return this.game.__map;
	}
	private get maxEntitiesInRegion() {
		switch (this.weatherDetails) {
			case undefined:
			case WeatherDetails.High:
				return this.config.max;
			case WeatherDetails.Medium:
				return this.config.mid;
			case WeatherDetails.Minimal:
				return this.config.min;
		}
		if (DEVELOPMENT) {
			throw new Error('Unknown settings');
		}
		return 10;
	}
}
