import { lerpColors, withAlphaFloat } from './color';
import { WHITE, SHADOW_COLOR, BLACK } from './colors';
import { MINUTE } from './constants';
import { Season, Weather } from './interfaces';

const DAY_START = 5.75; // 05:45
const DAY_END = 18.25; // 18:15
const SUN_EASE = 1.5; // 01:30
const SUN_HALF = SUN_EASE / 2;
const SUN_GAP = SUN_EASE / 4;

export const HOUR_LENGTH = 2 * MINUTE; // 48 min -> 24 hours
export const DAY_LENGTH = HOUR_LENGTH * 24;

const getTimeOfDay = (time: number) => time % DAY_LENGTH;
const getHourOfDay = (timeOfDay: number) => timeOfDay * 24 / DAY_LENGTH;

export function getHour(time: number) {
	const timeOfDay = getTimeOfDay(time);
	const hourOfDay = getHourOfDay(timeOfDay);
	return hourOfDay;
}

export function formatHourMinutes(time: number): string {
	const timeOfDay = getTimeOfDay(time);
	const minutesInDay = 60 * 24;
	const totalMinutes = Math.floor(timeOfDay * minutesInDay / DAY_LENGTH);
	const minutes = totalMinutes % 60;
	const hours = Math.floor(totalMinutes / 60);
	return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

const isHour = (test: (hour: number) => boolean) => (time: number) => {
	return test(getHour(time));
};

export const isDay = isHour(hour => hour > DAY_START && hour <= DAY_END);
export const isNight = (time: number) => !isDay(time);

export const isFullDay = isHour(hour => hour > (DAY_START + SUN_HALF) && hour <= (DAY_END - SUN_HALF));
export const isFullNight = isHour(hour => hour < (DAY_START - SUN_HALF) || hour >= (DAY_END + SUN_HALF));

export const isSunRaising = isHour(hour => hour > (DAY_START - SUN_HALF) && hour <= (DAY_START + SUN_HALF));
export const isSunSetting = isHour(hour => hour > (DAY_END - SUN_HALF) && hour <= (DAY_END + SUN_HALF));

export const isDayTime = isHour(hour => hour > DAY_START && hour < (DAY_END - SUN_HALF));
export const isNightTime = isHour(hour => hour < (DAY_START - SUN_HALF) || hour > DAY_END);

// light color

export interface LightData {
	lightColors: number[];
	shadowColors: number[];
	lightStops: number[];
}

export function createLightData(season: Season, weather: Weather): LightData {

	const lightDay = lightDayColor(weather);

	//const lightNight = season === Season.Winter ? 0x253f76ff : 0x2b3374ff;
	const lightNight = nightLightColor(season, weather);

	const sunrise1 = sunrise1Color(weather);
	const sunrise2 = sunrise2Color(weather);
	const sunrise3 = sunrise3Color(weather);

	const sunset1 = sunrise3;
	const sunset2 = sunrise2;
	const sunset3 = sunrise1;

	const shadowDay = shadowDayColor(season, weather);
	const shadowNight = shadowNightColor(season, weather);
	const shadowSunset = shadowSunsetColor(season, weather);
	const shadowSunrise = shadowSunriseColor(season, weather);

	const lightPoints = [
		// night
		{ time: 0, light: lightNight, shadow: shadowNight },

		// transition to day
		{ time: DAY_START - SUN_HALF, light: lightNight, shadow: shadowNight },
		{ time: DAY_START - SUN_HALF + SUN_GAP, light: sunrise1, shadow: shadowSunrise },
		{ time: DAY_START - SUN_HALF + SUN_GAP * 2, light: sunrise2, shadow: shadowSunrise },
		{ time: DAY_START - SUN_HALF + SUN_GAP * 3, light: sunrise3, shadow: shadowSunrise },
		{ time: DAY_START + SUN_HALF, light: lightDay, shadow: shadowDay },

		// transition to night
		{ time: DAY_END - SUN_HALF, light: lightDay, shadow: shadowDay },
		{ time: DAY_END - SUN_HALF + SUN_GAP, light: sunset1, shadow: shadowSunset },
		{ time: DAY_END - SUN_HALF + SUN_GAP * 2, light: sunset2, shadow: shadowSunset },
		{ time: DAY_END - SUN_HALF + SUN_GAP * 3, light: sunset3, shadow: shadowSunset },
		{ time: DAY_END + SUN_HALF, light: lightNight, shadow: shadowNight },

		// night
		{ time: 24, light: lightNight, shadow: shadowNight },
	];

	const lightColors = lightPoints.map( l => l.light);
	const shadowColors = lightPoints.map(l => l.shadow);
	const lightStops = lightPoints.map(l => l.time);

	return { lightColors, shadowColors, lightStops };
}

function lightDayColor(weather: Weather) {
	switch (weather) {
		case Weather.Rain:
			return 0xccc4beff;
	}
	return 0xfff5edff;
}
function nightLightColor(season: Season, weather: Weather) {
	switch (weather) {
		case Weather.Rain:
			return season === Season.Winter ? 0x122140ff : 0x161a40ff;
	}
	return season === Season.Winter ? 0x1a2e5aff : 0x1e2458ff;
}
function sunrise1Color(weather: Weather) {
	switch (weather) {
		case Weather.Rain:
			return 0x6b3153ff;
	}
	return 0x853d67ff;
}
function sunrise2Color(weather: Weather) {
	switch (weather) {
		case Weather.Rain:
			return 0xb05454ff;
	}
	return 0xc96161ff;
}
function sunrise3Color(weather: Weather) {
	switch (weather) {
		case Weather.Rain:
			return 0xd4a38eff;
	}
	return 0xeeb7a0ff;
}
function shadowDayColor(season: Season, weather: Weather) {
	const shadowAlphaMultiplier = season === Season.Winter ? 0.7 : 1;

	switch (weather) {
		case Weather.Rain:
			return withAlphaFloat(BLACK, 0.25 * shadowAlphaMultiplier);
	}

	return withAlphaFloat(BLACK, 0.3 * shadowAlphaMultiplier);
}
function shadowNightColor(season: Season, weather: Weather) {
	const shadowAlphaMultiplier = season === Season.Winter ? 0.7 : 1;

	switch (weather) {
		case Weather.Rain:
			return withAlphaFloat(BLACK, 0.15 * shadowAlphaMultiplier);
	}
	return withAlphaFloat(BLACK, 0.2 * shadowAlphaMultiplier);
}
function shadowSunsetColor(season: Season, weather: Weather) {
	const shadowAlphaMultiplier = season === Season.Winter ? 0.7 : 1;

	switch (weather) {
		case Weather.Rain:
			return withAlphaFloat(BLACK, 0.20 * shadowAlphaMultiplier);
	}
	return withAlphaFloat(BLACK, 0.25 * shadowAlphaMultiplier);
}
function shadowSunriseColor(season: Season, weather: Weather) {
	const shadowAlphaMultiplier = season === Season.Winter ? 0.7 : 1;
	switch (weather) {
		case Weather.Rain:
			return withAlphaFloat(BLACK, 0.20 * shadowAlphaMultiplier);
	}
	return withAlphaFloat(BLACK, 0.25 * shadowAlphaMultiplier);
}

export function getLightColor(data: LightData, time: number): number {
	return getColorForTime(time, data.lightStops, data.lightColors, WHITE);
}

export function getShadowColor(data: LightData, time: number): number {
	return getColorForTime(time, data.lightStops, data.shadowColors, SHADOW_COLOR);
}

function getColorForTime(time: number, stops: number[], colors: number[], defaultColor: number) {
	const timeOfDay = getTimeOfDay(time);
	const hourOfDay = getHourOfDay(timeOfDay);

	for (let i = 1; i < stops.length; i++) {
		if (stops[i] >= hourOfDay) {
			const from = stops[i - 1];
			const to = stops[i];
			const fromLight = colors[i - 1];
			const toLight = colors[i];
			return lerpColors(fromLight, toLight, (hourOfDay - from) / (to - from));
		}
	}

	return defaultColor;
}
