import { Injectable } from '@angular/core';
import { getMusicTracks, getAmbientTracks } from '../../client/audio/audioUtils';
import { EntityNoise } from '../../client/audio/entityNoise';
import { UnifiedPlayer } from '../../client/audio/unifiedPlayer/unifiedPlayer';
import { VolumeManager } from '../../client/audio/volumeManager';
import { PonyTownGame } from '../../client/game';
import { AudioChannelType } from '../../client/interfaces';
import { MapType, Weather, Season, Holiday } from '../../common/interfaces/commonInterfaces';
import { MusicSource, Playable, AudioOnFocusLoss,
	AudioPoint, LocaleIndexOrString } from '../../common/interfaces/interfaces';
import { ShuffleAvoidLastItem } from '../../common/utilClasses';
import { attachDebugMethod, isErrorAlike } from '../../common/utils';
import { audioMap } from '../../generated/audioFiles';
import { VisibilityChange } from './visibilityChange';
import { StorageService } from './storageService';
import {  } from '../../common/constants';
import { failsafeMode, toggleFailsafe } from '../../client/data';
import { STORAGE_KEY_AUDIO_LOAD_ATTEMPT, STORAGE_KEY_AUDIO_DISABLE_LOADING } from '../../client/constantsStorage';
import { lSafeModeAudio, lUnableToLoadAudio } from '../../client/localization/langMisc';

@Injectable({
	providedIn: 'root',
})
export class AudioEngine {
	entityNoise?: EntityNoise;
	unifiedPlayer?: UnifiedPlayer;
	volumeManager?: VolumeManager;
	musicShuffler?: ShuffleAvoidLastItem<MusicSource>;
	ambientShuffler?: ShuffleAvoidLastItem<Playable>;

	private mapType?: MapType;
	private weather?: Weather;
	private season?: Season;
	private holiday?: Holiday;

	private game?: PonyTownGame;

	private _errorMessage?: LocaleIndexOrString;
	private _loaded = false;
	private _loading = false;

	constructor(visibilityChange: VisibilityChange) {
		attachDebugMethod('audioEngine', this);
		visibilityChange.onFocusLost.subscribe(hidden => {
			const chl = this.unifiedPlayer?.channels;
			if (!chl)
				return;
			if (hidden) {
				switch (this.volumeManager?.audioSettings.onFocusLoss) {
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
	init(game: PonyTownGame, storage: StorageService) {
		if (!this.game) {
			this._errorMessage = undefined;
			this.volumeManager = new VolumeManager(game.settings);
			this.unifiedPlayer = new UnifiedPlayer(game, this.volumeManager);
			this.entityNoise = new EntityNoise(game, this.unifiedPlayer);
			if (failsafeMode) {
				this._errorMessage = lSafeModeAudio;
				return;
			}
			const storageAttempt = storage.getStorageKey(STORAGE_KEY_AUDIO_LOAD_ATTEMPT);
			let attempt = storageAttempt.getInt();
			attempt++;
			storageAttempt.setInt(attempt);
			if (attempt >= 3) {
				this._errorMessage = lUnableToLoadAudio;
				storageAttempt.remove();
				toggleFailsafe(true);
				return;
			} else if (storage.getBoolean(STORAGE_KEY_AUDIO_DISABLE_LOADING)) {
				storageAttempt.remove();
			} else {
				this._loading = true;
				this.unifiedPlayer.init().then(() => {
					this.game = game;
					this._loading = false;
					this._loaded = true;
					storageAttempt.remove();
				}).catch(err => {
					this._loading = false;
					this._errorMessage = isErrorAlike(err) ? err.message : 'Unknown error';
				});
			}
		}
	}
	get ready() {
		return !!this.game;
	}
	get loading() {
		return this._loading;
	}
	disable() {
		if (this.unifiedPlayer) {
			for (const player of this.unifiedPlayer.channelsArray) {
				player.playingSounds.forEach(e => e.stop());
			}
		}

		this.entityNoise = undefined;
		this.unifiedPlayer = undefined;
		this.volumeManager = undefined;
		this.musicShuffler = undefined;
		this.ambientShuffler = undefined;

		this.mapType = undefined;
		this.weather = undefined;
		this.season = undefined;
		this.holiday = undefined;

		this.game = undefined;

		this._errorMessage = undefined;
		this._loaded = false;
	}
	playStatic(soundFile: Playable, volume?: number) {
		return this.unifiedPlayer?.playStatic(soundFile, volume);
	}
	playOnEntity(soundFile: Playable, entityId: number, volume?: number) {
		return this.unifiedPlayer?.playOnEntity(soundFile, entityId, volume);
	}
	playOnPos(soundFile: Playable, audioPoint: AudioPoint, volume?: number) {
		return this.unifiedPlayer?.playOnPos(soundFile, audioPoint, volume);
	}
	playUI(soundFile: Playable) {
		return this.unifiedPlayer?.playUI(soundFile);
	}
	playNotification(soundFile: Playable) {
		return this.unifiedPlayer?.playNotification(soundFile);
	}
	stopAll() {
		this.unifiedPlayer?.stopAll();
		this.entityNoise?.clear();
	}
	update() {
		if (!this.loaded || !this.unifiedPlayer || !this.game) return;

		this.unifiedPlayer!.update();
		if (this.game.__player) {
			if (!this.volumeManager?.getVolume('music') && this.musicShuffler &&
				 this.unifiedPlayer!.channels.music.isPlayingAnything) {
				this.stopAll();
			}

			if (this.isGameStateChanged) {
				this.updateGameState();

				this.unifiedPlayer!.stopAllMusic(true);
				const music = getMusicTracks(this.mapType!, this.season!, this.holiday!, this.weather!);

				this.musicShuffler = music.length ? new ShuffleAvoidLastItem(music) : undefined;
				this.nextMusicTrack(false);

				const ambient = getAmbientTracks(this.season!, this.holiday!, this.mapType!, this.weather!);
				this.ambientShuffler = ambient.length ?
					new ShuffleAvoidLastItem(ambient.map(e => audioMap.get(e) as Playable)) : undefined;

				this.nextAmbientTrack();
			} else  {
				if (this.musicShuffler) {
					const playing = this.unifiedPlayer.channels.music.playingSounds;
					if (!playing.length || (playing.length === 1 && playing.find(e => e.fading?.to === 0))) {
						this.nextMusicTrack(false);
					}
				}
				if (this.ambientShuffler) {
					const playing = this.unifiedPlayer.channels.ambient.playingSounds;
					if (!playing.length) {
						this.nextAmbientTrack();
					}
				}
			}
		}
	}
	private nextAmbientTrack() {
		this.unifiedPlayer?.channels.ambient.playingSounds.forEach(e => e.stop());
		if (this.ambientShuffler) {
			const player =this.unifiedPlayer?.playAmbient(this.ambientShuffler.next());
			if (player && this.ambientShuffler.length === 1) {
				player.setLoop(true);
			}
		}
	}
	nextMusicTrack(fade: boolean) {
		this.unifiedPlayer?.stopAllMusic(!fade);
		if (this.musicShuffler && this.volumeManager?.getVolume('music')) {
			this.unifiedPlayer?.playMusic(this.musicShuffler.next(), fade);
		}
	}
	private get isGameStateChanged() {
		return !(this.weather === this.game?.__map.state.weather &&
			this.holiday === this.game?.holiday &&
			this.season === this.game?.season &&
			this.mapType === this.game?.__map.type);
	}
	private updateGameState() {
		this.weather = this.game?.__map.state.weather;
		this.holiday = this.game?.holiday;
		this.season = this.game?.season;
		this.mapType = this.game?.__map.type;
	}
	get loaded() {
		return this._loaded;
	}
	get errorMessage() {
		return this._errorMessage;
	}
	__getDebug() {
		const getV = (type: AudioChannelType, p = 1) =>
			`(${this.volumeManager?.getVolume(type)} ${Math
				.round((this.unifiedPlayer?.channels[type].volume || 0) * 100 * p)})%`;
		return {
			volume: {
				master: `${this.volumeManager?.master}%`,
				music: getV('music', 100),
				ambient: getV('ambient'),
				entities: getV('entities'),
				notification: getV('notification'),
				ui: getV('ui')
				//stereoMode: `${this.volumeHandler.getStereoMode()}`,
			},
			spritePlayer: this.unifiedPlayer?.__getDebug()
		};
	}
}
