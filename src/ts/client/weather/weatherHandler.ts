import { PonyTownGame } from '../game';
import { Region } from '../../common/interfaces/interfaces';

import { LightHandler } from './lightController';
import { RainHandler } from './rainHandler';
import { FogHandler } from './radStormHandler';
import { FlashHandler } from './flashHandler';
import { LightData } from '../../common/timeUtils';
import { Snow } from './snow';
import { Wind } from '../../client/weather/wind';
import * as entities from '../../common/entities';
import { blizzardEntities, snowEntities } from '../../common/entities/entityConstants';
import { Weather, MapType } from '../../common/interfaces/commonInterfaces';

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
	private blizzard: Snow;

	constructor(private game: PonyTownGame) {
		this.lightHandler = new LightHandler(game);
		this.flashHandler = new FlashHandler(game, this.lightHandler);
		this.rainHandler = new RainHandler(game, this.lightHandler);
		this.radStorm = new FogHandler(game, this.lightHandler, this.flashHandler, true);
		this.fog = new FogHandler(game, this.lightHandler, this.flashHandler, false);
		this.leafWind = new Wind(game, [entities.canada, entities.canada2]);
		this.snow = new Snow(game, snowEntities);
		this.blizzard = new Snow(game, blizzardEntities);

		this.weather = game.__map.state.weather;
		this.indoor = this.isIndoor(game.__map.type);
	}
	tick (delta: number) {
		if (!this.indoor) {
			this.rainHandler.update(delta, this.canDoTransition(Weather.Rain));
			this.radStorm.update(delta, this.canDoTransition(Weather.RadStorm));
			this.fog.update(delta, this.canDoTransition(Weather.Fog));
			this.leafWind.update(delta, this.canDoTransition(Weather.AutumnWind));
			this.snow.update(delta, this.canDoTransition(Weather.Snow));
			this.blizzard.update(delta, this.canDoTransition(Weather.Blizzard));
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
					case Weather.Blizzard:
						this.blizzard.create();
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
		this.radStorm.removeOldRegion(region);
		this.fog.removeOldRegion(region);
	}
	release() {
		this.removeAllWeatherEffects();
	}
	private removeAllWeatherEffects() {
		this.rainHandler.remove();
		this.radStorm.remove();
		this.fog.remove();
		this.leafWind.remove();
		this.snow.remove();
		this.blizzard.remove();
	}
	private isIndoor(mapType: MapType) {
		switch (mapType) {
			case MapType.Cave:
			case MapType.House:
			case MapType.Saloon:
			case MapType.Sewers:
			case MapType.Stable:
			case MapType.Interior:
				return true;
			default:
				return false;
		}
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
			case Weather.Blizzard:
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
		return DEVELOPMENT && !this.game.__debug.enableWeatherInDev ? Weather.None : this.game.__map.state.weather;
	}
	private get mapType() {
		return this.game.__map.type;
	}
}
