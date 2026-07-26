import { CreateEntityMethod, Entity, Region, WeatherDetails } from '../../common/interfaces/interfaces';
import { pushUniq, removeItem } from '../../common/utils';
import { addEntity, addEntityToRegion, getRegionBoundsCords, removeEntity, removeEntityFromRegion } from '../worldMap';
import { clamp, random, sample } from '../../lodash';
import { PonyTownGame } from '../game';
import { getRegionGlobal } from '../../common/region';
import { setPaletteManager } from '../../common/paletteManager';

interface EntityLife {
	entity: Entity;
	speed: number;
}

export class Wind {
	private readonly TRANSITION_TIME = 0.008;
	private readonly REGION_SAFE_OFFSET = 0.05;
	private readonly MIN_SPEED = 0.004;
	private readonly MAX_SPEED = 0.0025;
	private speed = random(this.MIN_SPEED, this.MAX_SPEED);
	private direction = 0;
	private leavesMap = new Map<Region, EntityLife[]>();
	private leafTransition = 0;
	private nextIntensity = 0;
	private waitFrame = 0;
	private nextSpeed = 0;
	private regionCheckRate = 1;
	private nextRegionCheck = 0;

	constructor(private game: PonyTownGame, private airborneEntities: CreateEntityMethod[]) {
		this.getNewRegionRate();
		this.setDirection(random(0, 360));
	}

	create() {
		this.getNewRegionRate();
		this.setDirection(random(0, 360));
		this.leafTransition = 100;
		this.removeAllLeaves();
		this.nextRegionCheck = 0;
		cancelAnimationFrame(this.waitFrame);
		const waitForRegions = () => {
			const regions = this.game.__map.__regions.filter(r => r) as Region[];
			if (!regions.length) {
				this.waitFrame = requestAnimationFrame(waitForRegions);
				return;
			}
			for (const region of regions) {
				if (random(0, Math.floor(this.regionCheckRate * 0.01)) === 0) {
					this.addRandomLeaveToRegion(region);
				} else {
					const entities = this.leavesMap.get(region) || [];
					this.leavesMap.set(region, entities);
				}
			}
		};
		this.waitFrame = requestAnimationFrame(waitForRegions);
	}

	update(delta: number, canDoTransition: boolean) {
		const multiplayer = delta * this.TRANSITION_TIME;
		if (canDoTransition) {
			this.leafTransition += multiplayer;
		} else if (this.leafTransition === 0) {
			/* do nothing */
		} else {
			this.leafTransition -= multiplayer;
		}
		this.leafTransition = clamp(this.leafTransition, 0, 100);

		if (this.weatherDetails !== WeatherDetails.None && this.transition !== 0) {
			delta = clamp(delta, 0, 50);
			this.nextIntensity += delta;
			this.nextSpeed += delta;

			if (this.nextIntensity > random(50000, 100000)) {
				this.nextIntensity = 0;
				this.getNewRegionRate();
			}
			if (this.nextSpeed > random(5000, 1000)) {
				this.nextSpeed = 0;
				this.getNewSpeed();
			}
			this.updateLeaves(delta);

			if (this.nextRegionCheck > this.regionCheckRate) {
				this.nextRegionCheck = 0;
			} else {
				this.nextRegionCheck += delta;
			}


		} else if (this.leavesMap.size) {
			this.removeAllLeaves();
		}
	}

	updateLeaves(delta: number) {
		const maxTransition = 100;
		const maxMultiplayer = 2;
		const speed = delta * this.speed * (1 + (1 - (this.transition / maxTransition)) * maxMultiplayer);
		this.updateDirection(delta);

		const { speedX, speedY } = this.calculateSpeed();

		let existingRegions = this.game.__map.__regions.filter(r => r) as Region[];
		const missingRegions: Region[] = [...existingRegions];
		this.leavesMap.forEach((entities, region) => {
			for (const entity of entities) {
				entity.entity.x += ((speedX * speed) * entity.speed);
				entity.entity.y += ((speedY * speed) * entity.speed);
			}
			removeItem(missingRegions, region);
			if (!existingRegions.includes(region)) {
				this.leavesMap.delete(region);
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

		for (const region of missingRegions) {
			this.leavesMap.set(region, []);
		}

		if (this.nextRegionCheck !== 0) {
			return;
		}
		if (this.transition < 50) {
			const region = sample(existingRegions);
			if (!region)
				return;
			const entities = this.leavesMap.get(region) || [];
			const entity = sample(entities);
			if (!entity)
				return;
			this.removeEntity(entity, region);
			return;
		}

		const maxEntitiesInRegion = 1;
		if (this.direction > 45 && this.direction < 135) {
			const left = Math.min.apply(null, existingRegions.map(r => r.x));
			existingRegions = existingRegions.filter(r => r.x === left);

		} else if (this.direction > 135 && this.direction < 225) {
			const bottom = Math.max.apply(null, existingRegions.map(r => r.y));
			existingRegions = existingRegions.filter(r => r.y === bottom);

		} else if (this.direction > 225 && this.direction < 315)  {
			const right = Math.max.apply(null, existingRegions.map(r => r.x));
			existingRegions = existingRegions.filter(r => r.x === right);
		} else {
			const top = Math.min.apply(null, existingRegions.map(r => r.y));
			existingRegions = existingRegions.filter(r => r.y === top);
		}

		const region = sample(existingRegions);
		if (region) {
			const entities = this.leavesMap.get(region) || [];
			if (entities.length < maxEntitiesInRegion) {
				this.addRandomLeaveToRegion(region);
			}
		}
	}

	private addRandomLeaveToRegion(region: Region) {
		setPaletteManager(this.game.paletteManager);
		const {xMin, xMax, yMin, yMax} = getRegionBoundsCords(region);
		let y = random(yMax - this.REGION_SAFE_OFFSET, yMin + this.REGION_SAFE_OFFSET, true);
		let x = random(xMax - this.REGION_SAFE_OFFSET, xMin + this.REGION_SAFE_OFFSET, true);
		const entity = sample(this.airborneEntities)!(x, y);
		const entityLife: EntityLife = { entity, speed: random(0.75, 1.25) };
		this.addEntity(entityLife, region);
	}

	private removeAllLeaves() {
		this.leavesMap.forEach((entitiesLife, region) => {
			for (const entity of entitiesLife.slice()) {
				this.removeEntity(entity, region);
			}
		});
	}

	private get weatherDetails() {
		return this.game.settings.browser.weatherDetails;
	}
	private addEntity(entity: EntityLife, region: Region) {
		const entities = this.leavesMap.get(region) || [];
		if (!entities.includes(entity)) {
			pushUniq(entities, entity);
			addEntity(this.game.__map, entity.entity);
			this.leavesMap.set(region, entities);
		}
	}
	private removeEntity(entity: EntityLife, region: Region) {
		const entities = this.leavesMap.get(region) || [];
		removeItem(entities, entity);
		this.leavesMap.set(region, entities);
		removeEntity(this.game.__map, entity.entity);
		if (!entities.length) {
			this.leavesMap.delete(region);
		}
	}
	private updateRegion(entity: EntityLife, region: Region) {
		const newRegion = getRegionGlobal(this.game.__map, entity.entity.x, entity.entity.y);
		if (newRegion === region) {
			return region;
		}
		if (newRegion) {
			const entities = this.leavesMap.get(region) || [];
			removeItem(entities, entity);
			removeEntityFromRegion(region, entity.entity, this.game.__map!);
			this.leavesMap.set(region, entities);

			const newEntities = this.leavesMap.get(newRegion) || [];
			pushUniq(newEntities, entity);
			addEntityToRegion(newRegion, entity.entity, this.game.__map!);
			this.leavesMap.set(newRegion, newEntities);
		} else {
			this.removeEntity(entity, region);
		}
		return region;
	}
	remove() {
		cancelAnimationFrame(this.waitFrame);
		this.leafTransition = 0;
		this.removeAllLeaves();
	}

	private getNewRegionRate() {
		this.regionCheckRate = random(300, 1000);
	}
	private updateDirection(delta: number) {
		const multiplayer = delta * 0.25;
		this.setDirection(random(this.direction - multiplayer, this.direction + multiplayer));
	}
	private getNewSpeed() {
		const counter = this.MIN_SPEED * 0.001;
		const ran = random(this.speed - counter, this.speed + counter, true);
		this.speed = clamp(ran, this.MIN_SPEED, this.MAX_SPEED);
	}
	private calculateSpeed() {
		let direction = this.direction;
		let speedX = 0;
		let speedY = 0;
		if (direction < 90) {
			speedX = direction / 90;
			speedY = 1 - (direction / 90);
		} else if (direction < 180) {
			direction = direction - 90;
			speedX = 1 - (direction / 90);
			speedY = -(direction / 90);
		} else if (direction < 270) {
			direction = direction - 180;
			speedX = -(direction / 90);
			speedY = -(1 - (direction / 90));
		} else {
			direction = direction - 270;
			speedX = -(1 - direction / 90);
			speedY = direction / 90;
		}
		return { speedX, speedY };
	}
	private setDirection(direction: number) {
		this.direction = Math.abs(direction % 360);
	}
	get transition() {
		return this.leafTransition;
	}
}
