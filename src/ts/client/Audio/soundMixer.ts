import { Season, Holiday, Weather, MapType } from '../../common/interfaces';
import { TrackPlayer } from './trackPlayer';
import { audioFiles } from '../../generated/audioFiles';

const musicTracks = audioFiles.music;
interface MapTracks {
	[key: number]: () => string[];
}

export class SoundMixer {
	musicPlayer = new TrackPlayer(true);
	ambientPlayer = new TrackPlayer(false);
	private audioPlayers = [this.musicPlayer, this.ambientPlayer];

	constructor() {}

	initTracks(season: Season, holiday: Holiday, map: MapType, weather: Weather) {
		this.initMusicTrack(season, holiday, map, weather);
		this.initAmbientTrack(season, holiday, map, weather);
	}
	initMusicTrack(season: Season, holiday: Holiday, map: MapType, weather: Weather) {
		this.musicPlayer.initTracks(this.getMusicTracks(season, holiday, map, weather));
	}
	initAmbientTrack(season: Season, holiday: Holiday, map: MapType, weather: Weather) {
		this.ambientPlayer.initTracks(this.getAmbientTracks(season, holiday, map, weather));
	}
	playRandomTrackAll() {
		this.audioPlayers.forEach(p => p.playRandomTrack());
	}
	playNextIfNotSameAll() {
		this.audioPlayers.forEach(p => p.playNextIfNotSame());
	}
	touchAll() {
		this.audioPlayers.forEach(p => p.touch());
	}
	stopAll() {
		this.audioPlayers.forEach(p => p.stop());
	}
	playOrSwitchToRandomTrackAll() {
		this.audioPlayers.forEach(p => p.playOrSwitchToRandomTrack());
	}
	getMusicTracks(season: Season, holiday: Holiday, map: MapType, _weather: Weather) {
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
				musicTracks.ghost,
				musicTracks.yourLastNightmare,
				musicTracks.eternal,
			] : []),
		];

		return tracks[map] ? tracks[map]() : defaultTracks;
	}
	getAmbientTracks(_season: Season, _holiday: Holiday, map: MapType, weather: Weather) {
		const tracks: MapTracks = {};

		tracks[MapType.Island] = () => [
			...(weather === Weather.None ? [
				musicTracks.mainAmbience,
			] : []),
			...(weather === Weather.Snow ? [
				musicTracks.mainAmbience,
			] : []),
			...(weather === Weather.AutumnWind ? [
				musicTracks.lightbreeze,
			] : []),
			...(weather === Weather.RadStorm ? [
				musicTracks.radstorm,
			] : []),
			...(weather === Weather.Rain ? [
				musicTracks.rain,
			] : []),
		];

		tracks[MapType.House] = () => [
			musicTracks.insideAmbience
		];

		tracks[MapType.Cave] = () => [
			musicTracks.caveAmbience,
		];

		tracks[MapType.Stable] = () => [
			musicTracks.stableAmbience,
		];

		tracks[MapType.Sewers] = () => [
			musicTracks.sewersAmbience,
			musicTracks.sewersAmbience2,
		];

		tracks[MapType.Saloon] = () => [
			...(weather !== Weather.Rain ? [
				musicTracks.insideAmbience,
				musicTracks.muffledRain,
			] : []),
		];

		const defaultTracks = [
			...(weather === Weather.None ? [
				musicTracks.mainAmbience,
			] : []),
			...(weather === Weather.Snow ? [
				musicTracks.mainAmbience,
			] : []),
			...(weather === Weather.AutumnWind ? [
				musicTracks.lightbreeze,
			] : []),
			...(weather === Weather.Rain ? [
				musicTracks.rain,
			] : []),
			...(weather === Weather.RadStorm ? [
				musicTracks.radstorm,
			] : []),
		];

		return tracks[map] ? tracks[map]() : defaultTracks;
	}
}
