import { PonyTownGame } from '../game';
import {  Weather, Region, MapType } from '../../common/interfaces';

import { LightHandler } from './lightController';
import { RainHandler } from './rainHandler';
import { FogHandler } from './radStormHandler';
import { FlashHandler } from './flashHandler';
import { LightData } from '../../common/timeUtils';
import { Snow } from './snow';
import { Wind } from '../../client/weather/wind';
import * as entities from '../../common/entities';
import { symGameMap } from '../../common/symbols';

export const WEATHER_ENTITIES = [
	entities.rain.type,
	entities.raindrop.type,
	entities.fog.type,
	entities.cloud.type,
	entities.canada.type,
	entities.canada2.type,
	...Snow.SNOW.map(e => e.type)
];

export class WeatherHandler {

	private indoor = false;
	private weather: Weather;

	private lightHandler: LightHandler;
	private rainHandler: RainHandler;
	private radStorm: FogHandler;
	private fog: FogHandler;
	private flashHandler: FlashHandler;
	private leafWind: Wind;
	private snow: Snow;
	constructor(private game: PonyTownGame) {
		this.lightHandler = new LightHandler(game);
		this.flashHandler = new FlashHandler(game, this.lightHandler);
		this.rainHandler = new RainHandler(game, this.lightHandler);
		this.radStorm = new FogHandler(game, this.lightHandler, this.flashHandler, true);
		this.fog = new FogHandler(game, this.lightHandler, this.flashHandler, false);
		this.leafWind = new Wind(game, [entities.canada, entities.canada2]);
		this.snow = new Snow(game);

		this.weather = game[symGameMap].state.weather;
		this.indoor = this.isIndoor(game[symGameMap].type);
	}
	tick (delta: number) {
		if (!this.indoor) {
			this.rainHandler.update(delta, this.canDoTransition(Weather.Rain));
			this.radStorm.update(delta, this.canDoTransition(Weather.RadStorm));
			this.fog.update(delta, this.canDoTransition(Weather.Fog));
			this.leafWind.update(delta, this.canDoTransition(Weather.AutumnWind));
			this.snow.update(delta, this.canDoTransition(Weather.Snow));
			this.flashHandler.update(delta);
		}
		if (!this.isWeatherInProgress) {
			this.lightHandler.restoreDefault();
		}
	}
	updateWeather(instant = false) {
		const indoor = this.isIndoor(this.mapType);
		if (!instant && this.weather === this.mapWeather && this.indoor === indoor) return;

		const updateProps = () => {
			this.weather = this.mapWeather;
			this.indoor = indoor;
			this.updateTracks();
		};
		if (indoor) {
			updateProps();
			this.removeAllWeatherEffects();
			return;
		}
		if (instant || this.indoor !== indoor) {
			this.removeAllWeatherEffects();
			if (!indoor) {
				switch (this.mapWeather) {
					case Weather.Rain:
						this.rainHandler.create();
						break;
					case Weather.RadStorm:
						this.radStorm.create();
						break;
					case Weather.Fog:
						this.fog.create();
						break;
					case Weather.AutumnWind:
						this.leafWind.create();
						break;
					case Weather.Snow:
						this.snow.create();
						break;
					default:
						break;
				}
				updateProps();
				return;
			}
			updateProps();
			return;
		}
		updateProps();
	}
	updateLight(lightData: LightData) {
		this.lightHandler.setLightData(lightData);
	}
	addNewRegion(region: Region) {
		this.rainHandler.addNewRegion(region);
	}
	removeOldRegion(region: Region) {
		this.rainHandler.removeOldRegion(region);
	}
	private removeAllWeatherEffects() {
		this.rainHandler.remove();
		this.radStorm.remove();
		this.fog.remove();
		this.leafWind.remove();
		this.snow.remove();
	}
	private isIndoor(mapType: MapType) {
		switch (mapType) {
			case MapType.Cave:
			case MapType.House:
			case MapType.Saloon:
			case MapType.Sewers:
			case MapType.Stable:
				return true;
			default:
				return false;
		}
	}
	private updateTracks() {
		this.game.audio.initTracks(this.game.season, this.game.holiday, this.game[symGameMap].type, this.game[symGameMap].state.weather);
		this.game.audio.playNextIfNotSameAll();
	}
	private canDoTransition(weather: Weather): boolean {
		if (this.weather !== weather) return false;
		switch (weather) {
			case Weather.RadStorm:
				if (this.rainHandler.transition !== 0 || this.fog.transition !== 0) return false;
				return true;
			case Weather.Fog:
				if (this.rainHandler.transition !== 0 || this.radStorm.transition !== 0) return false;
				return true;
			case Weather.Rain:
				if (this.radStorm.transition !== 0 || this.fog.transition !== 0) return false;
				return true;
			case Weather.AutumnWind:
				if (this.rainHandler.transition !== 0 || this.radStorm.transition !== 0 || this.fog.transition !== 0) return false;
				return true;
			case Weather.Snow:
				return true;
			default:
				return false;
		}
	}
	private get isWeatherInProgress(): boolean {
		if (this.weather !== Weather.None) return true;
		if (this.rainHandler.transition !== 0) return true;
		if (this.fog.transition !== 0) return true;
		if (this.radStorm.transition !== 0) return true;
		if (this.leafWind.transition !== 0) return true;
		if (this.snow.transition !== 0) return true;
		return false;
	}
	private get mapWeather() {
		return this.game[symGameMap].state.weather;
	}
	private get mapType() {
		return this.game[symGameMap].type;
	}
}
