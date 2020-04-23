import { Controller, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import { timingEnd, timingStart } from '../timing';
import { random, sample } from 'lodash';
import { Weather } from '../../common/interfaces';

export class WeatherController implements Controller {
	private readonly MIN_TIME_SPAWN = 1000;
	private readonly MAX_TIME_SPAWN = 2000;
	private nextWeatherChange = random(this.MIN_TIME_SPAWN, this.MAX_TIME_SPAWN);
	private currentTime = 0;
	private initialized = false;
	private weathers = [Weather.None, Weather.Rain];

	constructor(private world: World, private map: ServerMap) {}
	initialize() {
		if (this.initialized)
			return;

		this.initialized = true;
	}

	update(delta: number, _: number) {
		timingStart('WeatherController.update()');

		this.currentTime += delta;
		if (this.currentTime > this.nextWeatherChange) {
			this.nextWeatherChange = random(this.MIN_TIME_SPAWN, this.MAX_TIME_SPAWN);
			this.currentTime = 0;
			const weather = this.getNewWeather()!;
			this.world.setWeather(weather);
		}

		timingEnd();
	}

	getNewWeather() {
		const currentWeather = this.map.state.weather;
		const weathers = [...this.weathers];
		const indexOf = weathers.indexOf(currentWeather);
		if (indexOf !== -1) {
			weathers.splice(indexOf, 1);
		}
		let newWeather = sample(weathers);
		if (newWeather === Weather.Rain) newWeather = random(0, 3, false) === 0 ? Weather.RadStorm : Weather.Rain;
		return newWeather;
	}
}
