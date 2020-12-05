import { getRegionGlobal, addEntity, removeEntity } from '../../common/worldMap';
import { snowflake1, snowflake2, snowflake3 } from '../../common/entities';
import { random, sample, clamp } from '../../lodash';
import { PonyTownGame } from '../game';
import { WeatherHandler, Entity, WeatherDetails, Weather } from '../../common/interfaces';
import { toWorldX, toWorldY } from '../../common/positionUtils';

interface GridData {
	x: number;
	y: number;
	offsetX: number;
	offsetY: number;
	entity?: Entity;
	lifeTime: number;
}

export class Snow implements WeatherHandler {
	static readonly SNOW = [snowflake1, snowflake2, snowflake3];
	private readonly Y_OFFSET = toWorldY(350);
	private readonly TRANSITION_TIME = 0.01;
	private readonly FALL_SPEED = 0.003;
	private direction = 0;
	private snowTransition = 0;
	private gridData: GridData[] = [];
	private mapWidth = 0;
	private mapHeight = 0;
	private snowRemoved = true;
	private active = false;
	private currentWeatherDetails: WeatherDetails | undefined = WeatherDetails.Medium;

	constructor(private game: PonyTownGame) {
		this.setDirection(random(0, 90));
	}
	update(delta: number, canDoTransition: boolean) {
		this.active = canDoTransition;
		const multiplayer = delta * this.TRANSITION_TIME;
		if (canDoTransition) {
			this.snowTransition += multiplayer;
		} else if (this.snowTransition === 0) {
			this.removeSnow();
			return;
		} else {
			this.removeRandomSnow();
			this.snowTransition -= multiplayer;
		}
		this.snowTransition = clamp(this.snowTransition, 0, 100);

		if (this.weatherDetails === WeatherDetails.None) {
			this.removeSnow();
		} else {
			this.checkForSettingsUpdate();
			if (this.map.height !== this.mapHeight && this.map.width !== this.mapWidth) {
				this.mapHeight = this.map.height;
				this.mapWidth = this.map.width;
				this.generateSpriteGrid();
			}
			this.updateSnow(delta);
		}
	}
	remove() {
		this.snowTransition = 0;
		this.removeSnow();
	}
	create() {
		this.snowTransition = 100;
		this.generateSpriteGrid();
		this.updateSnow(10);
	}
	private generateSpriteGrid() {
		this.removeSnow();
		const { width, height } = this.map;
		let y = 0;
		let x = 0;
		let lifeTime = random(100, 200);

		const gridData: GridData[] = [];
		while (y < height) {
			while (x < width) {
				gridData.push({y, x, lifeTime, offsetX: 0, offsetY: 0 });
				x += toWorldX(this.getRandomDistance());
			}
			y += toWorldY(this.getRandomDistance());
			x = 0;
		}
		this.snowRemoved = true;
		this.gridData = gridData;
	}
	private updateSnow(delta: number) {
		if (!this.map.regions.length) {
			return;
		}
		const multiplayer = delta * this.FALL_SPEED;
		this.updateDirection(delta);
		const { speedX, speedY } = this.calculateSpeed();

		for (let i = 0; i < this.gridData.length;  i++) {
			let { x, y, entity, offsetX, offsetY} = this.gridData[i];
			this.gridData[i].offsetX = offsetX = (offsetX + (multiplayer * speedX));
			this.gridData[i].offsetY = offsetY = (offsetY + (multiplayer * speedY));
			const region = getRegionGlobal(this.map, x, y);
			if (entity && region) {
				this.gridData[i].lifeTime -= delta;
				if (this.gridData[i].lifeTime < 0) {
					this.gridData[i].offsetX = random(-speedX, speedX, true);
					this.gridData[i].offsetY = random(-speedY, speedY, true);
					const sum = speedY + speedX;
					this.gridData[i].lifeTime = random(sum * 500, sum * 1000);
				} else {
					entity.y = y + offsetY + this.Y_OFFSET;
					entity.x = x + offsetX;
				}
			} else if (!entity && region) {
				if (!this.active) continue;
				if (this.transition !== 100) {
					if (random(this.transition) > this.transition * 0.001)
						continue;
				}
				const entity = sample(Snow.SNOW)!(x, y);
				addEntity(this.map, entity);
				this.snowRemoved = false;
				entity.x = x + offsetX;
				entity.y = y + offsetY;
				this.gridData[i].entity = entity;
			} else if (entity && !region) {
				this.gridData[i].entity = undefined;
			}
		}
	}
	private removeRandomSnow() {
		if (this.snowRemoved)
			return;
		const snowData = this.gridData.filter(e => e.entity);
		if (!snowData.length) {
			this.snowRemoved = true;
			return;
		}
		const snowSample = sample(snowData)!;
		const entity = snowSample.entity;
		if (entity) {
			removeEntity(this.map, entity);
		}
		snowSample.entity = undefined;
	}
	private removeSnow() {
		if (this.snowRemoved) return;
		for (let i = 0; i < this.gridData.length;  i++) {
			this.removeEntityFromGrid(i);
		}
		this.snowRemoved = true;
	}
	private removeEntityFromGrid(index: number) {
		const { entity } = this.gridData[index];
		if (entity) {
			removeEntity(this.map, entity);
		}
		this.gridData[index].entity = undefined;
	}
	get transition() {
		return this.snowTransition;
	}
	private checkForSettingsUpdate() {
		if (this.map.state.weather === Weather.Snow && this.currentWeatherDetails !== this.game.settings.browser.weatherDetails) {
			this.currentWeatherDetails = this.game.settings.browser.weatherDetails;
			this.generateSpriteGrid();
		}
	}
	private get map() {
		return this.game.map;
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
	private get weatherDetails() {
		return this.game.settings.browser.weatherDetails;
	}
	private getRandomDistance() {
		switch (this.weatherDetails) {
			case undefined:
			case WeatherDetails.High:
				return random(30, 35, true);
			case WeatherDetails.Medium:
				return random(35, 40, true);
			case WeatherDetails.Minimal:
				return random(40, 45, true);
		}
		if (DEVELOPMENT) {
			throw new Error('Unknown settings');
		}
		return 100;
	}
}
