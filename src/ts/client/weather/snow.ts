import { getRegionGlobal, addEntity, removeEntity } from '../../common/worldMap';
import { snow } from '../../common/entities';
import { random } from '../../lodash';
import { PonyTownGame } from '../game';
import { WeatherHandler, Entity, WeatherDetails } from '../../common/interfaces';
import { toWorldX, toWorldY } from '../../common/positionUtils';

interface GridData {
	x: number;
	y: number;
	entity?: Entity;
}

export class Snow implements WeatherHandler {
	private readonly SNOW_WIDTH = toWorldX(128);
	private readonly SNOW_HEIGHT = toWorldY(256);
	private readonly HALF_SNOW_WIDTH = this.SNOW_WIDTH * 0.5;
	private readonly HALF_SNOW_HEIGHT = this.SNOW_HEIGHT * 0.5;
	private readonly TRANSITION_TIME = 0.04;
	private offsetX = 0;
	private offsetY = 0;
	private direction = 0;
	private snowTransition = 0;
	private gridData: GridData[] = [];
	private mapWidth = 0;
	private mapHeight = 0;

	constructor(private game: PonyTownGame) {
		this.setDirection(random(0, 90));
	}
	update(delta: number, canDoTransition: boolean) {
		const multiplayer = delta * this.TRANSITION_TIME;
		if (canDoTransition) {
			this.snowTransition += multiplayer;
		} else if (this.snowTransition === 0) {
			return;
		} else {
			this.snowTransition -= multiplayer;
		}
		if (this.weatherDetails === WeatherDetails.None) {
			this.removeSnow();
			//if (this.gridData.length) {
			//	this.gridData = [];
			//}
		} else {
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
	}
	generateSpriteGrid() {
		const { width, height } = this.map;
		let y = 0;
		let x = 0;

		const gridData: GridData[] = [];
		while (y < height) {
			while (x < width) {
				gridData.push({y, x});
				x += this.SNOW_WIDTH;
			}
			y += this.SNOW_HEIGHT;
			x = 0;
		}
		this.gridData = gridData;

	}
	private updateSnow(delta: number) {
		if (!this.map.regions.length) {
			return;
		}
		const multiplayer = delta * 0.004;
		const { speedX, speedY } = this.calculateSpeed();
		this.offsetX = (this.offsetX + (multiplayer * speedX)) % this.SNOW_WIDTH;
		this.offsetY = (this.offsetY + (multiplayer * speedY)) % this.SNOW_HEIGHT;
		this.updateDirection(delta);

		for (let i = 0; i < this.gridData.length;  i++) {
			const { x, y, entity} = this.gridData[i];
			if (this.transition === 0) {
				this.removeEntityFromGrid(i)
				continue;
			}
			const region = getRegionGlobal(this.map, x, y);
			if (entity && region) {
				entity.x = x + this.offsetX - this.HALF_SNOW_WIDTH;
				entity.y = y + this.offsetY - this.HALF_SNOW_HEIGHT;
				continue;
			} else if (!entity && region) {
				const entity = snow(x, y);
				addEntity(this.map, entity);
				//addEntityToRegion(region, entity, this.map);
				entity.x = x + this.offsetX;
				entity.y = y + this.offsetY;
				this.gridData[i].entity = entity;
			} else if (entity && !region) {

				this.gridData[i].entity = undefined;
			}
		}
	}

	private removeSnow() {
		for (let i = 0; i < this.gridData.length;  i++) {
			this.removeEntityFromGrid(i);
		}
	}
	private removeEntityFromGrid(index: number) {
		const { entity} = this.gridData[index];
		if (entity) {
			removeEntity(this.map, entity);
		}
		this.gridData[index].entity = undefined;
	}
	get transition() {
		return this.snowTransition;
	}
	// private checkForSettingsUpdate() {
	// 	if (this.mapWeather === Weather.Rain && this.currentWeatherDetails !== this.game.settings.browser.weatherDetails) {
	// 		this.currentWeatherDetails = this.game.settings.browser.weatherDetails;
	// 	}
	// }

	// private updateRegion(entity: Entity, region: Region) {
	// 	const newRegion = getRegionGlobal(this.game.map, entity.x, entity.y);
	// 	if (newRegion === region) {
	// 		return region;
	// 	}
	// 	if (newRegion) {
	// 		const entities = this.snowSprites.get(region) || [];
	// 		removeItem(entities, entity);
	// 		removeEntityFromRegion(region, entity, this.game.map);
	// 		this.snowSprites.set(region, entities);

	// 		const newEntities = this.snowSprites.get(newRegion) || [];
	// 		pushUniq(newEntities, entity);
	// 		addEntityToRegion(newRegion, entity, this.game.map);
	// 		this.snowSprites.set(newRegion, newEntities);
	// 	} else {
	// 		this.removeEntity(entity, region);
	// 	}
	// 	return region;
	// }
	// private get mapWeather() {
	// 	return this.game.map.state.weather;
	// }
	private get map() {
		return this.game.map;
	}
	private updateDirection(delta: number) {
		const multiplayer = delta * 0.25;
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
	private get weatherDetails() {
		return this.game.settings.browser.weatherDetails;
	}
}

