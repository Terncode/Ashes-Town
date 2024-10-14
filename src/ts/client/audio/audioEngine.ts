import { Holiday, MapType, Season, Weather } from '../../common/interfaces/commonInterfaces';
import { AudioPoint, MusicSource, Playable } from '../../common/interfaces/interfaces';
import { ShuffleAvoidLastItem } from '../../common/utilClasses';
import { attachDebugMethod } from '../../common/utils';
import { audioFiles } from '../../generated/audioFiles';
import { PonyTownGame } from '../game';
import { EntityNoise } from './entityNoise';
import { UnifiedPlayer } from './unifiedPlayer/unifiedPlayer';
import { VolumeHandler } from './volumeHandler';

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

export class AudioEngine {
	entityNoise: EntityNoise;
	spritePlayer: UnifiedPlayer;
	volumeHandler: VolumeHandler;
	musicShuffler?: ShuffleAvoidLastItem<MusicSource>;

	private mapType?: MapType;
	private weather?: Weather;
	private season?: Season;
	private holiday?: Holiday;

	constructor(private game: PonyTownGame) {
		this.spritePlayer = new UnifiedPlayer(game);
		this.entityNoise = new EntityNoise(game, this.spritePlayer);
		this.volumeHandler = new VolumeHandler(this, game.settings);
		attachDebugMethod('audioEngine', this);
	}
	playStatic(soundFile: Playable, volume?: number) {
		return this.spritePlayer.playStatic(soundFile, volume);
	}
	playOnEntity(soundFile: Playable, entityId: number, volume?: number) {
		return this.spritePlayer.playOnEntity(soundFile, entityId, volume);
	}
	playOnPos(soundFile: Playable, audioPoint: AudioPoint, volume?: number) {
		return this.spritePlayer.playOnPos(soundFile, audioPoint, volume);
	}
	playUI(soundFile: Playable) {
		return this.spritePlayer.playUI(soundFile);
	}
	stopAll() {
		this.spritePlayer.stopAll();
		this.entityNoise.clear();
	}
	update() {
		this.spritePlayer.update();
		if (this.isGameStateChanged) {
			this.updateGameState();
			const music = getMusicTracks(this.mapType!, this.season!, this.holiday!, this.weather!);

			this.musicShuffler = music.length ? new ShuffleAvoidLastItem(music) : undefined;
			if (this.musicShuffler) {
				this.spritePlayer.playMusic(this.musicShuffler.next());
			}
		}
	}
	private get isGameStateChanged() {
		return !(this.weather === this.game.__map.state.weather &&
			this.holiday === this.game.holiday &&
			this.season === this.game.season &&
			this.mapType === this.game.__map.type);
	}
	private updateGameState() {
		this.weather = this.game.__map.state.weather;
		this.holiday = this.game.holiday;
		this.season = this.game.season;
		this.mapType = this.game.__map.type;
	}

	__getDebug() {
		return {
			volume: {
				master: `${this.volumeHandler.getMasterVolume()}%`,
				ambient: `${this.volumeHandler.getAmbientVolume()}%`,
				music: `${this.volumeHandler.getMusicVolume()}%`,
				sprite: `${this.volumeHandler.getSpriteVolume()}%`,
				ui: `${this.volumeHandler.getUIVolume()}%`,
				stereoMode: `${this.volumeHandler.getStereoMode()}`,
			},
			spritePlayer: this.spritePlayer.__getDebug()
		};
	}
}
