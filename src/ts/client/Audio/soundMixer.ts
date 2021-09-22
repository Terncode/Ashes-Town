import { Season, Holiday, Weather, MapType } from '../../common/interfaces';
import { audioFiles } from '../../generated/audioFiles';
import { PonyTownGame } from '../game';
import { AudioPlayer } from './audioPlayer';

const musicTracks = audioFiles.music;
interface MapTracks {
	[key: number]: () => string[];
}

export class AudioMixer {
	musicPlayer = new AudioPlayer(true);
	ambientPlayer = new AudioPlayer(false);
	private audioPlayers = [this.musicPlayer, this.ambientPlayer];

	constructor(private game: PonyTownGame) {}

	reloadTracks() {
		this.reloadMusicTrack();
		this.reloadAmbientTrack();
	}
	reloadMusicTrack() {
		this.musicPlayer.setTracks(this.getMusicTracks());
	}
	reloadAmbientTrack() {
		this.ambientPlayer.setTracks(this.getAmbientTracks());
	}
	setCanPlay(value: boolean) {
		this.audioPlayers.forEach(p => p.setCanPlay(value));
	}
	stopAll() {
		this.audioPlayers.forEach(p => p.stop());
	}
	getMusicTracks() {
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
				...(this.season === Season.Winter ? [
					musicTracks.jinglebelleRock,
					musicTracks.nuclearWinterWonderland
				] : []),
		];
		tracks[MapType.Stable] = () => [];

		const defaultTracks = [
			musicTracks.traveler,
			musicTracks.wastelands,
			musicTracks.shadows,
			...(this.season !== Season.Winter ? [
				musicTracks.guardian,
				musicTracks.highpool,
				musicTracks.needles,
				musicTracks.quartz,
				musicTracks.permafrost,
				musicTracks.polarium,
				musicTracks.reachingout,
			] : []),
			...(this.holiday === Holiday.Christmas ? [
				musicTracks.nuclearWinterWonderland,
				musicTracks.bittersweetCelebrations,
			] : []),
			...(this.holiday === Holiday.Halloween ? [
				musicTracks.ghost,
				musicTracks.yourLastNightmare,
				musicTracks.eternal,
			] : []),
		];

		return tracks[this.mapType] ? tracks[this.mapType]() : defaultTracks;
	}
	getAmbientTracks() {
		const tracks: MapTracks = {};

		tracks[MapType.Island] = () => [
			...(this.weather === Weather.None ? [
				musicTracks.mainAmbience,
			] : []),
			...(this.weather === Weather.Snow ? [
				musicTracks.mainAmbience,
			] : []),
			...(this.weather === Weather.AutumnWind ? [
				musicTracks.lightbreeze,
			] : []),
			...(this.weather === Weather.RadStorm ? [
				musicTracks.radstorm,
			] : []),
			...(this.weather === Weather.Rain ? [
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
			...(this.weather !== Weather.Rain ? [
				musicTracks.insideAmbience,
				musicTracks.muffledRain,
			] : []),
		];

		const defaultTracks = [
			...(this.weather === Weather.None ? [
				musicTracks.mainAmbience,
			] : []),
			...(this.weather === Weather.Snow ? [
				musicTracks.mainAmbience,
			] : []),
			...(this.weather === Weather.AutumnWind ? [
				musicTracks.lightbreeze,
			] : []),
			...(this.weather === Weather.Rain ? [
				musicTracks.rain,
			] : []),
			...(this.weather === Weather.RadStorm ? [
				musicTracks.radstorm,
			] : []),
		];

		return tracks[this.mapType] ? tracks[this.mapType]() : defaultTracks;
	}
	get season() {
		return this.game.season;
	}
	get holiday() {
		return this.game.holiday;
	}
	get mapType() {
		return this.game.map.type;
	}
	get weather() {
		return this.game.map.state.weather;
	}
}
