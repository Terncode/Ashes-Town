import { Holiday, MapType, Season, Weather } from '../../common/interfaces/commonInterfaces';
import { MusicSource, Playable } from '../../common/interfaces/interfaces';
import { audioFiles, audioMap, AudioSprite } from '../../generated/audioFiles';

const musicTracks = audioFiles.music;

interface MapTracks {
	[key: number]: () => string[];
}

export function getMusicTracks(mapType: MapType, season: Season, holiday: Holiday, _weather: Weather) {
	const tracks: MapTracks = {};

	tracks[MapType.Island] = () => [
		musicTracks.aethyion,
		musicTracks.entropy
	];

	tracks[MapType.House] = () => [
		musicTracks.atomBombBaby,
		musicTracks.civilization,
		musicTracks.crazyHeCallsme,
		musicTracks.easyliving,
		musicTracks.bigiron,
		musicTracks.happytimes,
		musicTracks.itsAllOver,
		musicTracks.maybe,
		musicTracks.orangeColoredSky,
		musicTracks.rightBehindYouBaby,
		musicTracks.rocket69,
		musicTracks.endOfTheWorld,
		musicTracks.worldOnFire,
	];

	tracks[MapType.Cave] = () => [
		musicTracks.caveCochise,
		musicTracks.caveMaze,
		musicTracks.caveRanger,
		musicTracks.caveTunnel,
	];

	tracks[MapType.Sewers] = () => [
		musicTracks.sewersWatchout,
		musicTracks.sewersWaterhazard,
	];

	tracks[MapType.Saloon] = () => [
		musicTracks.saloonBitters,
		musicTracks.saloonHonkytonkin,
		musicTracks.saloonDixie,
		musicTracks.saloonFivecardshuffle,
		...(season === Season.Winter ? [
			musicTracks.jinglebelleRock,
			musicTracks.nuclearWinterWonderland
		] : []),
	];
	tracks[MapType.Stable] = () => [];

	const defaultTracks = [
		musicTracks.traveler,
		musicTracks.wastelands,
		musicTracks.shadows,
		...(season !== Season.Winter ? [
			musicTracks.guardian,
			musicTracks.highpool,
			musicTracks.needles,
			musicTracks.quartz,
			musicTracks.permafrost,
			musicTracks.polarium,
			musicTracks.reachingout,
		] : []),
		...(holiday === Holiday.Christmas ? [
			musicTracks.nuclearWinterWonderland,
			musicTracks.bittersweetCelebrations,
		] : []),
		...(holiday === Holiday.Halloween ? [
			musicTracks.yourLastNightmare,
			musicTracks.eternal,
		] : []),
	];

	return (tracks[mapType] ? tracks[mapType]() : defaultTracks) as MusicSource[];
}

export function getAmbientTracks(_season: Season, __holiday: Holiday, map: MapType, weather: Weather): AudioSprite[] {
	switch (map) {
		case MapType.Island:
			return [
				...(weather === Weather.None ? [
					AudioSprite.AmbientMainAmbience,
				] : []),
				...(weather === Weather.Snow ? [
					AudioSprite.AmbientMainAmbience,
				] : []),
				...(weather === Weather.AutumnWind ? [
					AudioSprite.AmbientLightbreeze,
				] : []),
				...(weather === Weather.RadStorm ? [
					AudioSprite.AmbientRadstorm,
				] : []),
				...(weather === Weather.Rain ? [
					AudioSprite.AmbientRain,
				] : []),
			];
		case MapType.House:
			return [
				AudioSprite.AmbientInsideAmbience,
			];

		case MapType.Cave:
			return [
				AudioSprite.AmbientCaveAmbience,
			];
		case MapType.Stable:
			return [
				AudioSprite.AmbientStableAmbience,
			];
		case MapType.Sewers:
			return [
				AudioSprite.AmbientSewersAmbience,
				AudioSprite.AmbientSewersAmbience2,
			];
		case MapType.Interior:
		case MapType.Saloon:
			return [
				...(weather !== Weather.Rain ? [
					AudioSprite.AmbientInsideAmbience,
				] : []),
				...(weather === Weather.Rain ? [
					AudioSprite.AmbientMuffledRain,
				] : [])
			];
		default:
			return [
				...((weather === Weather.None || weather === Weather.Snow) ? [
					AudioSprite.AmbientMainAmbience,
				] : []),
				...(weather === Weather.AutumnWind ? [
					AudioSprite.AmbientLightbreeze,
				] : []),
				...(weather === Weather.Rain ? [
					AudioSprite.AmbientRain,
				] : []),
				...(weather === Weather.RadStorm ? [
					AudioSprite.AmbientRadstorm,
				] : []),
			];
	}
}

export function enumToPlayable(sprite: AudioSprite) {
	const file = audioMap.get(sprite);
	if (!file) {
		throw new Error(`Playable enum ${sprite} does not exit`);
	}
	return file as Playable;
}
