import { Holiday, MapType, Season, Weather } from '../../common/interfaces/commonInterfaces';
import { AudioOnFocusLoss, AudioPoint, MusicSource, Playable } from '../../common/interfaces/interfaces';
import { ShuffleAvoidLastItem } from '../../common/utilClasses';
import { attachDebugMethod } from '../../common/utils';
import { VisibilityChange } from '../../components/services/visibilityChange';
import { audioFiles, audioMap, AudioSprite } from '../../generated/audioFiles';
import { PonyTownGame } from '../game';
import { AudioChannelType } from '../interfaces';
import { EntityNoise } from './entityNoise';
import { UnifiedPlayer } from './unifiedPlayer/unifiedPlayer';
import { VolumeManager } from './volumeManager';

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

export class AudioEngine {
	entityNoise: EntityNoise;
	spritePlayer: UnifiedPlayer;
	volumeManager: VolumeManager;
	musicShuffler?: ShuffleAvoidLastItem<MusicSource>;
	ambientShuffler?: ShuffleAvoidLastItem<Playable>;

	private mapType?: MapType;
	private weather?: Weather;
	private season?: Season;
	private holiday?: Holiday;

	constructor(private game: PonyTownGame, visibilityChange: VisibilityChange) {
		this.volumeManager = new VolumeManager(game.settings);
		this.spritePlayer = new UnifiedPlayer(game, this.volumeManager);
		this.entityNoise = new EntityNoise(game, this.spritePlayer);
		attachDebugMethod('audioEngine', this);
		visibilityChange.onFocusLost.subscribe(hidden => {
			const chl = this.spritePlayer.channels;
			if (hidden) {
				switch (this.volumeManager.audioSettings.onFocusLoss) {
					case AudioOnFocusLoss.MuteAll:
						chl.music.mute();
						chl.ambient.mute();
						chl.notification.mute();
						chl.entities.mute();
						chl.ui.mute();
						break;
					case AudioOnFocusLoss.MuteAllKeepMusic:
						chl.ambient.mute();
						chl.notification.mute();
						chl.entities.mute();
						chl.ui.mute();
						break;
					case AudioOnFocusLoss.MuteAllKeepNotifications:
						chl.music.mute();
						chl.ambient.mute();
						chl.entities.mute();
						chl.ui.mute();
						break;
					case AudioOnFocusLoss.MuteAllKeepNotificationsAndMusic:
						chl.ambient.mute();
						chl.entities.mute();
						chl.ui.mute();
						break;
				}
			} else {
				chl.music.unmute();
				chl.ambient.unmute();
				chl.notification.unmute();
				chl.entities.unmute();
				chl.ui.unmute();
			}
		});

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
	playNotification(soundFile: Playable) {
		return this.spritePlayer.playNotification(soundFile);
	}
	stopAll() {
		this.spritePlayer.stopAll();
		this.entityNoise.clear();
	}
	update() {
		if (!this.spritePlayer.loaded) return;

		this.spritePlayer.update();
		if (this.game.__player) {
			if (this.isGameStateChanged) {
				this.updateGameState();

				this.spritePlayer.stopAllMusic(true);
				const music = getMusicTracks(this.mapType!, this.season!, this.holiday!, this.weather!);

				this.musicShuffler = music.length ? new ShuffleAvoidLastItem(music) : undefined;
				this.nextMusicTrack(false);

				const ambient = getAmbientTracks(this.season!, this.holiday!, this.mapType!, this.weather!);
				this.ambientShuffler = ambient.length ?
					new ShuffleAvoidLastItem(ambient.map(e => audioMap.get(e) as Playable)) : undefined;

				this.nextAmbientTrack();
			} else  {
				if (this.musicShuffler) {
					const playing = this.spritePlayer.channels.music.playingSounds;
					if (!playing.length || (playing.length === 1 && playing.find(e => e.fading?.to === 0))) {
						this.nextMusicTrack(false);
					}
				}
				if (this.ambientShuffler) {
					const playing = this.spritePlayer.channels.ambient.playingSounds;
					if (!playing.length) {
						this.nextAmbientTrack();
					}
				}
			}
		}
	}
	private nextAmbientTrack() {
		if (this.ambientShuffler) {
			this.spritePlayer.channels.ambient.playingSounds.forEach(e => e.stop());
			const player =this.spritePlayer.playAmbient(this.ambientShuffler.next());
			if (player && this.ambientShuffler.length === 1) {
				player.setLoop(true);
			}
		}
	}
	nextMusicTrack(fade: boolean) {
		if (this.musicShuffler) {
			this.spritePlayer.stopAllMusic(!fade);
			this.spritePlayer.playMusic(this.musicShuffler.next(), fade);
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
		const getV = (type: AudioChannelType, p = 1) =>
			`(${this.volumeManager.getVolume(type)} ${Math
				.round(this.spritePlayer.channels[type].volume * 100 * p)})%`;
		return {
			volume: {
				master: `${this.volumeManager.master}%`,
				music: getV('music', 100),
				ambient: getV('ambient'),
				entities: getV('entities'),
				notification: getV('notification'),
				ui: getV('ui')
				//stereoMode: `${this.volumeHandler.getStereoMode()}`,
			},
			spritePlayer: this.spritePlayer.__getDebug()
		};
	}
}
