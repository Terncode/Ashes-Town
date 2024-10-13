import { Season, Holiday, MapType } from '../../common/interfaces/commonInterfaces';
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
	}
	reloadMusicTrack() {
		this.musicPlayer.setTracks(this.getMusicTracks());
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
				musicTracks.yourLastNightmare,
				musicTracks.eternal,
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
		return this.game.__map.type;
	}
	get weather() {
		return this.game.__map.state.weather;
	}
}
