import { Controller, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import { timingEnd, timingStart } from '../timing';
import { random, sample } from 'lodash';
import { Weather } from '../../common/interfaces';

export class WeatherController implements Controller {
	private readonly MIN_TIME_SPAWN = 3600; // 1 hour
	private readonly MAX_TIME_SPAWN = 5400; // 2 hours
	private nextWeatherChange = random(this.MIN_TIME_SPAWN, this.MAX_TIME_SPAWN);
	private currentTime = 0;
	private initialized = false;
	private radstormCoolDown = 0;
	private weathers = [Weather.None, Weather.Rain];

	constructor(private world: World, private map: ServerMap) { }
	initialize() {
		if (this.initialized)
			return;

		this.initialized = true;
	}
	update(delta: number, _: number) {
		timingStart('WeatherController.update()');

		this.currentTime += delta;
		if (this.currentTime > this.nextWeatherChange) {
			const weather = this.getNewWeather()!;
			this.world.setWeather(weather);
			this.resetTimers();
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
		if (newWeather === Weather.Rain) {
			newWeather = random(0, 3, false) === 0 && this.radstormCoolDown-- <= 0 ? Weather.RadStorm : Weather.Rain;
		}
		return newWeather;
	}
	resetTimers() {
		this.currentTime = 0;
		const currentWeather = this.map.state.weather;
		switch (currentWeather) {
			case Weather.RadStorm:
				const MIN_TIME_SPAWN_RADSTORM = 300; // 5 minutes
				const MAX_TIME_SPAWN_RADSTORM = 1200; // 20 minutes
				this.radstormCoolDown = 2;
				this.nextWeatherChange = random(MIN_TIME_SPAWN_RADSTORM, MAX_TIME_SPAWN_RADSTORM);
				break;
			case Weather.Rain:
				const MIN_TIME_SPAWN_RAIN = 300; // 5 minutes
				const MAX_TIME_SPAWN_RAIN = 1800; // 30 minutes
				this.nextWeatherChange = random(MIN_TIME_SPAWN_RAIN, MAX_TIME_SPAWN_RAIN);
				break;
			default:
				this.nextWeatherChange = random(this.MIN_TIME_SPAWN, this.MAX_TIME_SPAWN);
				break;
		}
	}
}
