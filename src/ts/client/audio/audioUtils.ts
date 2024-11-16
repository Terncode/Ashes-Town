import { Holiday, MapType, Season, Weather } from '../../common/interfaces/commonInterfaces';
import { MusicSource, Playable } from '../../common/interfaces/interfaces';
import { audioFiles, audioMap, AudioSprite } from '../../generated/audioFiles';
import { AudioEngine } from './audioEngine';

const musicTracks = audioFiles.music;

interface MapTracks {
	[key: number]: () => string[];
}

export function getMusicTracks(mapType: MapType, season: Season, holiday: Holiday, _weather: Weather) {
	const tracks: MapTracks = {};

	tracks[MapType.Island] = () => [
		musicTracks.aethyion,
		musicTracks.entropy,
		...(holiday === Holiday.Halloween ? [
			musicTracks.spookyDays,
		] : []),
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
		...(holiday === Holiday.Halloween ? [
			musicTracks.yourThoughtsMyFeelings,
		] : []),
	];

	tracks[MapType.Sewers] = () => [
		musicTracks.sewersWatchout,
		musicTracks.sewersWaterhazard,
		...(holiday === Holiday.Halloween ? [
			musicTracks.yourLastNightmare,
		] : []),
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
		...(holiday === Holiday.Halloween ? [
			musicTracks.spookyTimeWaltz,
		] : []),
	];
	tracks[MapType.Stable] = () => [];

	const defaultTracks = [
		...(season !== Season.Winter && holiday !== Holiday.Halloween && holiday !== Holiday.Christmas ? [
			musicTracks.traveler,
			musicTracks.wastelands,
			musicTracks.shadows,
			musicTracks.guardian,
		] : []),
		...(season === Season.Spring ? [
			musicTracks.highpool,
			musicTracks.polarium,
		] : []),
		...(season === Season.Summer ? [
			musicTracks.quartz,
			musicTracks.needles,
		] : []),
		...(season === Season.Winter ? [
			musicTracks.reachingout,
			musicTracks.permafrost,
		] : []),
		...(holiday === Holiday.Christmas ? [
			musicTracks.nuclearWinterWonderland,
			musicTracks.bittersweetCelebrations,
		] : []),
		...(holiday === Holiday.Halloween ? [
			musicTracks.eternal,
			musicTracks.dangerousPlace,
			musicTracks.hauntedBones,
			musicTracks.pumpkinPatch,
			musicTracks.somethingInTheForest,
		] : []),
	];

	return (tracks[mapType] ? tracks[mapType]() : defaultTracks) as MusicSource[];
}

export function getAmbientTracks(mapType: MapType, _season: Season, _holiday: Holiday, weather: Weather): AudioSprite[] {
	switch (mapType) {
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
export const getAmbientTracksPlayable = (
	mapType: MapType, _season: Season, _holiday: Holiday, weather: Weather) =>
	getAmbientTracks(mapType, _season, _holiday, weather).map(enumToPlayable);

export function setMusicVolume(audioEngine: AudioEngine, value: number) {
	const c = audioEngine.volumeManager.getVolume('music');
	audioEngine.volumeManager.setVolume('music', value);
	if (c === 0 && value) {
		audioEngine.music.resume() || audioEngine.nextMusicTrack();
	} else if (c && value === 0) {
		audioEngine?.music.pause();
	}
}


export function enumToPlayable(sprite: AudioSprite) {
	const file = audioMap.get(sprite);
	if (!file) {
		throw new Error(`Playable enum ${sprite} does not exit`);
	}
	return file as Playable;
}
