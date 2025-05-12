import { Controller, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import { timingEnd, timingStart } from '../timing';
import { random } from '../../common/utils';
import { Weather, Season, Holiday } from '../../common/interfaces/commonInterfaces';
import { findPublicMapForController, IMapConfig } from './controllerUtils';

type SeasonsStrings = 'summer' | 'autumn' | 'winter' | 'spring';
type HolidaysStrings = 'christmas' | 'easter' | 'halloween' | 'newyears' | 'stpatricks' | 'none';


interface WeatherDescription {
	weather: Weather;
	probability: number;
	default?: boolean;
	times: {
		maxTime: number;
		minTime: number;
	};
}

type SeasonWeathers = {
	[key in (SeasonsStrings | 'halloween')]: WeatherDescription[];
};


const autumn: WeatherDescription[] = [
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
		weather: Weather.AutumnWind,
		probability: 100,
		times: {
			maxTime: 8,
			minTime: 16,
		}
	},
];


export class WeatherController extends Controller {
	private readonly MIN_TIME_SPAWN = 3600; // 1 hour
	private readonly MAX_TIME_SPAWN = 5400; // 2 hours
	private suspended = false;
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
	private weathers: SeasonWeathers = {
		spring: [
			{
				weather: Weather.Rain,
				probability: 80,
				times: {
					minTime: 10,
					maxTime: 15,
				}
			},
		],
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
		autumn,
		winter: [
			{
				weather: Weather.Snow,
				probability: 100,
				times: {
					minTime: 20,
					maxTime: 30,
				}
			},

		],
		halloween : [
			...autumn,
			{
				weather: Weather.Fog,
				probability: 100,
				default: true,
				times: {
					minTime: 60,
					maxTime: 120,
				}
			},
		],
	};

	constructor(private world: World, private map: ServerMap) {
		super();
	}
	static deserialize(value: string, world: World): WeatherController {
		const data = JSON.parse(value) as IMapConfig;
		const map = findPublicMapForController(world, data);
		throw new WeatherController(world, map);
	}
	serialize(): string {
		return JSON.stringify({ map: this.map.id } as IMapConfig);
	}
	initialize() {
		if (this.initialized)
			return;

		this.initialized = true;
		this.setRandomWeather();
	}
	update(delta: number, _: number) {
		if (this.suspended) {
			return;
		}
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

		const key = this.stringHoliday === 'halloween' ? 'halloween' : this.stringSeason;
		const weathers = [...this.weathers[key]];
		const currentSeasonWeather = this.weathers[key].find(e => e.weather === currentWeather);
		const defaultWeatherDescription = weathers.find(s => s.default === true || s.weather === Weather.None);
		const defaultWeather = defaultWeatherDescription ? defaultWeatherDescription.weather : Weather.None;

		if (currentWeather !== defaultWeather) {
			return defaultWeatherDescription || this.defaultWeatherDescription;
		}
		if (currentSeasonWeather) {
			const indexOf = weathers.indexOf(currentSeasonWeather);
			if (weathers.length && indexOf !== -1) {
				weathers.splice(indexOf, 1);
			}
		}
		const randomNumber = random(0, 100);
		const possibleWeathers = weathers.filter(w => w.probability >= randomNumber);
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
	get holiday() {
		return this.world.holiday;
	}
	get stringSeason(): SeasonsStrings {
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
	get stringHoliday(): HolidaysStrings {
		switch (this.holiday) {
			case Holiday.Christmas:
				return 'christmas';
			case Holiday.Easter:
				return 'easter';
			case Holiday.Halloween:
				return 'halloween';
			case Holiday.NewYears:
				return 'newyears';
			case Holiday.StPatricks:
				return 'stpatricks';
			case Holiday.None:
				return 'none';
		}
	}

	suspend() {
		this.suspended = true;
	}
	resume() {
		this.suspended = false;
	}
}
