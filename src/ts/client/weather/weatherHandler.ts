import { PonyTownGame } from '../game';
import {  Weather, Region, MapType } from '../../common/interfaces';

import { LightHandler } from './lightController';
import { RainHandler } from './rainHandler';
import { RadStormHandler } from './radStormHandler';
import { FlashHandler } from './flashHandler';
import { LightData } from '../../common/timeUtils';

export class WeatherHandler {

	private indoor = false;
	private weather: Weather;

	private lightHandler: LightHandler;
	private rainHandler: RainHandler;
	private radStormHandler: RadStormHandler;
	private flashHandler: FlashHandler;

	constructor(private game: PonyTownGame) {
		this.lightHandler = new LightHandler(game);
		this.flashHandler = new FlashHandler(game, this.lightHandler);
		this.rainHandler = new RainHandler(game, this.lightHandler);
		this.radStormHandler = new RadStormHandler(game, this.lightHandler, this.flashHandler);

		this.weather = game.map.state.weather;
		this.indoor = this.isIndoor(game.map.type);
	}

	tick(delta: number) {
		if (!this.indoor) {
			this.rainHandler.update(delta, this.canDoTransition(Weather.Rain));
			this.radStormHandler.update(delta, this.canDoTransition(Weather.RadStorm));
			this.flashHandler.update(delta);
		}
		if (!this.isWeatherInProgress) {
			this.lightHandler.restoreDefault();
		}
	}

	updateWeather() {
		const indoor = this.isIndoor(this.mapType);
		if (this.weather === this.mapWeather && this.indoor === indoor) return;
		this.updateTracks();

		const updateProps = () => {
			this.weather = this.mapWeather;
			this.indoor = indoor;
		};
		if (indoor) {
			updateProps();
			this.removeAllWeatherEffects();
			return;
		}
		if (this.indoor !== indoor) {
			if (!indoor) {
				switch (this.weather) {
					case Weather.Rain:
						this.rainHandler.create();
						break;
						case Weather.RadStorm:
						this.radStormHandler.create();
						break;
					case Weather.RadStorm:
					break;
					default:
						this.removeAllWeatherEffects();
					break;
				}
				updateProps();
				return;
			}
			updateProps();
			this.removeAllWeatherEffects();
			return;
		}
		updateProps();
	}

	removeWeatherEffectFromRegion(region: Region) {
		this.rainHandler.removeEffectFromRegion(region);

	}

	updateLight(lightData: LightData) {
		this.lightHandler.setLightData(lightData);
	}

	private removeAllWeatherEffects() {
		this.rainHandler.remove();
		this.radStormHandler.remove();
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
		this.game.audio.initTracks(this.game.season, this.game.holiday, this.game.map.type, this.game.map.state.weather);
		this.game.audio.playRandomTrack();
	}

	private canDoTransition(weather: Weather): boolean {
		if (this.weather !== weather) return false;
		switch (weather) {
			case Weather.RadStorm:
				if (this.rainHandler.transition !== 0) return false;
				return true;
			case Weather.Rain:
				if (this.radStormHandler.transition !== 0) return false;
				return true;
			default:
				return false;
		}
	}

	private get isWeatherInProgress(): boolean {
		if (this.weather !== Weather.None) return true;
		if (this.rainHandler.transition !== 0) return true;
		if (this.radStormHandler.transition !== 0) return true;
		return false;
	}

	private get mapWeather() {
		return this.game.map.state.weather;
	}
	private get mapType() {
		return this.game.map.type;
	}

}
