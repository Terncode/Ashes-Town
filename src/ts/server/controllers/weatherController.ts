import { Controller, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import { timingEnd, timingStart } from '../timing';
import { random } from 'lodash';
import { Season, Weather } from '../../common/interfaces';

type Weathers = 'summer' | 'autumn' | 'winter' | 'spring';

interface WeatherDescription {
	weather: Weather;
	probability: number;
	times: {
		maxTime: number;
		minTime: number;
	};
}

type SeasonWeathers = {
	[key in Weathers]: WeatherDescription[];
};

export class WeatherController implements Controller {
	private readonly MIN_TIME_SPAWN = 3600; // 1 hour
	private readonly MAX_TIME_SPAWN = 5400; // 2 hours
	private readonly defaultWeatherDescription = {
		weather: Weather.None,
			probability: 100,
			times: {
				maxTime: 60,
				minTime: 120,
			}
	};
	private nextWeatherChange = 0;
	private currentTime = 0;
	private initialized = false;
	private weathers: SeasonWeathers = { // Do not at RadStorm in array
		spring: [],
		summer: [
			{
				weather: Weather.RadStorm,
				probability: 25,
				times: {
					minTime: 5,
					maxTime: 10,
				}
			},
			{
				weather: Weather.Rain,
				probability: 100,
				times: {
					minTime: 5,
					maxTime: 10,
				}
			},
			{
				weather: Weather.None,
				probability: 100,
				times: {
					minTime: 60,
					maxTime: 120,
				}
			},
		],
		autumn: [
			{
				weather: Weather.RadStorm,
				probability: 5,
				times: {
					minTime: 5,
					maxTime: 10,
				}
			},
			{
				weather: Weather.Rain,
				probability: 25,
				times: {
					minTime: 5,
					maxTime: 20,
				}
			},
			{
				weather: Weather.None,
				probability: 100,
				times: {
					maxTime: 18,
					minTime: 16,
				}
			},
			{
				weather: Weather.AutumnWind,
				probability: 100,
				times: {
					maxTime: 8,
					minTime: 16,
				}
			},
		],
		winter: [],
	};

	constructor(private world: World, private map: ServerMap) {	}
	initialize() {
		if (this.initialized)
			return;

		this.initialized = true;
	}
	update(delta: number, _: number) {
		timingStart('WeatherController.update()');

		this.currentTime += delta;
		if (this.currentTime > this.nextWeatherChange) {
			this.setRandomWeather();
		}
		timingEnd();
	}
	setRandomWeather() {
		const nextWeather = this.getNewWeather();
		if (this.map.state.weather !== nextWeather.weather) {
			this.world.setWeather(nextWeather.weather);
		}
		this.resetTimers();
	}

	getNewWeather() {
		const currentWeather = this.map.state.weather;
		const seasonWeather = [...this.weathers[this.stringSeason]];
		const currentSeasonWeather = this.weathers[this.stringSeason].find(e => e.weather === currentWeather);

		if (currentWeather !== Weather.None) {
			let defaultWeather = seasonWeather.find(s => s.weather === Weather.None);
			return defaultWeather || this.defaultWeatherDescription;
		}
		if (currentSeasonWeather) {
			const indexOf = seasonWeather.indexOf(currentSeasonWeather);
			if (seasonWeather.length && indexOf !== -1) {
				seasonWeather.splice(indexOf, 1);
			}
		}
		const randomNumber = random(0, 100);
		const possibleWeathers = seasonWeather.filter(w => w.probability >= randomNumber);
		const lowestProbability = Math.min.apply(null, possibleWeathers.map(w => w.probability));
		const nextWeather = possibleWeathers.find(w => w.probability === lowestProbability);
		return nextWeather || this.defaultWeatherDescription;
	}
	resetTimers() {
		this.currentTime = 0;
		const currentWeather = this.map.state.weather;
		const currentDescription = this.weathers[this.stringSeason].find(w => w.weather === currentWeather);
		let minTimeSpawn = this.MIN_TIME_SPAWN;
		let maxTimeSpawn = this.MAX_TIME_SPAWN;
		if (currentDescription && currentDescription.times) {
			minTimeSpawn = currentDescription.times.minTime * 60;
			maxTimeSpawn = currentDescription.times.maxTime * 60;
		}
		const gen = random(minTimeSpawn, maxTimeSpawn);
		this.nextWeatherChange = gen;
	}
	get season() {
		return this.world.season;
	}
	get stringSeason(): Weathers {
		switch (this.season) {
			case Season.Spring:
				return 'spring';
			case Season.Summer:
				return 'summer';
			case Season.Autumn:
				return 'autumn';
			case Season.Winter:
				return 'winter';
		}
	}
}
