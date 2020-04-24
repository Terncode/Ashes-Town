import { PonyTownGame } from '../game';
import { LightData } from '../../common/timeUtils';
import { colorToHSVA, colorFromHSVA, colorFromRGBA, colorToRGBA } from '../../common/color';
import { clamp } from '../../lodash';

export class LightHandler {
	private lightCopy: LightData;

	constructor(private game: PonyTownGame) {
		this.lightCopy = this.setLightData(game.lightData);
	}

	restoreDefault() {
		this.game.lightData = this.lightCopy;
	}

	setLightData(lightData: LightData) {
		const lightColor = {
			lightColors: [...lightData.lightColors],
			shadowColors: [...lightData.shadowColors],
			lightStops: [...lightData.lightStops],
		};
		this.lightCopy = lightColor;
		return this.lightCopy;
	}

	darkenLightData(darken: number, lightData?: LightData) {
		const lt = lightData ? lightData : this.lightCopy;

		const lightColors = lt.lightColors.map(c => {
			const HSVA =  colorToHSVA(c);
			HSVA.v = HSVA.v - HSVA.v * darken;
			return colorFromHSVA(HSVA.h, HSVA.s, HSVA.v, HSVA.a);
		});

		const shadowColors = lt.shadowColors.map(c => {
			const HSVA =  colorToHSVA(c);
			HSVA.a = HSVA.a + HSVA.a * darken;
			return colorFromHSVA(HSVA.h, HSVA.s, HSVA.v, HSVA.a);
		});

		const lightDataNew = {
			lightColors,
			lightStops: this.lightCopy.lightStops,
			shadowColors,
		};
		return lightDataNew;
	}

	lightenLightData(lighten: number, lightData?: LightData) {
		const lt = lightData ? lightData : this.lightCopy;

		const lightColors = lt.lightColors.map(c => {
			const HSVA =  colorToHSVA(c);
			HSVA.v = HSVA.v + HSVA.v * lighten;
			HSVA.s = HSVA.s - HSVA.s * lighten;
			return colorFromHSVA(HSVA.h, HSVA.s, HSVA.v, HSVA.a);
		});

		const lightDataNew = {
			lightColors,
			lightStops: this.lightCopy.lightStops,
			shadowColors: this.lightCopy.shadowColors,
		};
		return lightDataNew;
	}

	greenifyLightData(multiplayer: number, lightData?: LightData) {

		const lt = lightData ? lightData : this.lightCopy;
		const lightColors = lt.lightColors.map(c => {
			const RGB =  colorToRGBA(c);
			RGB.r = clamp(RGB.r - RGB.r * multiplayer, 0, 255);
			RGB.g = clamp(RGB.g + RGB.g * multiplayer, 0, 255);
			RGB.b = clamp(RGB.b - RGB.b * multiplayer, 0, 255);
			return colorFromRGBA(RGB.r, RGB.g, RGB.b, RGB.a);
		});

		const lightDataNew = {
			lightColors,
			lightStops: this.lightCopy.lightStops,
			shadowColors: this.lightCopy.shadowColors,
		};

		return lightDataNew;
	}
}
