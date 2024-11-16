import { MapType, Weather, Season, Holiday } from '../../common/interfaces/commonInterfaces';
import { AudioOnFocusLoss, AudioPoint, AudioSettings, AudioStereoMode, AudioType,
	 Entity, MusicSource, Playable } from '../../common/interfaces/interfaces';
import { toWorldX, toWorldY } from '../../common/positionUtils';
import { Pool, ResetObject, ShuffleAvoidLastItem } from '../../common/utilClasses';
import { attachDebugMethod, clamp, distanceXY, sortSafe} from '../../common/utils';
import { SettingsService } from '../../components/services/settingsService';
import { VisibilityChange } from '../../components/services/visibilityChange';
import { audioFiles } from '../../generated/audioFiles';
import { PonyTownGame } from '../game';
import { AudioSpriteDefinitions } from '../interfaces';
import { AudioCTX, waitingForUserGesture } from './audioCTX';
import { getAmbientTracksPlayable, getMusicTracks } from './audioUtils';
import { MusicPlayer } from './musicPlayer';
import { PlayingSound } from './playingSound';
import { SoundChannel } from './soundChannel';
import { VolumeManager } from './volumeManager';
import { getLoadedFile } from '../gameFileLoader';
import { StorageService } from '../../components/services/storageService';
import { STORAGE_KEY_AUDIO_DISABLE_LOADING, STORAGE_KEY_AUDIO_LOAD_ATTEMPT } from '../constantsStorage';
import { toggleFailsafe } from '../data';
import { EntityNoise } from './entityNoise';

export function getDefaultAudioSettings(): AudioSettings {
	return {
		master: 100,
		ambient: 75,
		music: 50,
		ui: 75,
		notification: 75,
		entities: 50,
		stereoMode: AudioStereoMode.OnCamera,
		onFocusLoss: AudioOnFocusLoss.MuteAllKeepNotificationsAndMusic
	};
}

class AudioLocation implements ResetObject<[]> {
	type = AudioType.None;
	audioPoint: AudioPoint = {
		distance: -1,
		x: -1,
		y: -1,
	};
	entity?: Entity;

	reset() {
		this.type = AudioType.None;
		this.audioPoint.distance = -1;
		this.audioPoint.x = -1;
		this.audioPoint.y = -1;
		this.entity = undefined;
	}
}

const maxEntitiesChannels = 100;
export class AudioEngine {
	public readonly masterGain: GainNode;

	public ambient: SoundChannel<AudioType>;
	public ui: SoundChannel<AudioType>;
	public entities: SoundChannel<AudioLocation>;
	public notification: SoundChannel<AudioType>;
	public music = new MusicPlayer();
	public volumeManager: VolumeManager;
	public entityNoise: EntityNoise;

	private mapType?: MapType;
	private weather?: Weather;
	private season?: Season;
	private holiday?: Holiday;

	musicShuffler?: ShuffleAvoidLastItem<MusicSource>;
	ambientShuffler?: ShuffleAvoidLastItem<Playable>;

	// We don't have z in 2D game although we could simulate by layering
	// not sure if it really make sense
	private pool = new Pool(maxEntitiesChannels, false, () => new AudioLocation());

	constructor(private game: PonyTownGame, visibilityChange: VisibilityChange, settings: SettingsService, context: AudioCTX,
		sprites: AudioSpriteDefinitions) {
		this.masterGain = context.createGain();
		this.masterGain.connect(context.audioContext.destination);

		this.ambient = new SoundChannel(context, 1, sprites, this);
		this.ui = new SoundChannel(context, 5, sprites, this);
		this.entities = new SoundChannel(context, maxEntitiesChannels, sprites, this);
		this.notification = new SoundChannel(context, 5, sprites, this);

		this.volumeManager = new VolumeManager(settings, this);

		this.entityNoise = new EntityNoise(game, this);

		attachDebugMethod('audioEngine2', this);

		visibilityChange.onFocusLost.subscribe(hidden => {

			if (hidden) {
				switch (this.volumeManager.onFocusLoss) {
					case AudioOnFocusLoss.MuteAll:
						this.music.mute();
						this.ambient.mute();
						this.notification.mute();
						this.entities.mute();
						this.ui.mute();
						break;
					case AudioOnFocusLoss.MuteAllKeepMusic:
						this.ambient.mute();
						this.notification.mute();
						this.entities.mute();
						this.ui.mute();
						break;
					case AudioOnFocusLoss.MuteAllKeepNotifications:
						this.music.mute();
						this.ambient.mute();
						this.entities.mute();
						this.ui.mute();
						break;
					case AudioOnFocusLoss.MuteAllKeepNotificationsAndMusic:
						this.ambient.mute();
						this.entities.mute();
						this.ui.mute();
						break;
				}
			} else {
				this.music.unmute();
				this.ambient.unmute();
				this.notification.unmute();
				this.entities.unmute();
				this.ui.unmute();
			}
		});
	}

	stopAll() {
		this.music.stop();
		this.ambient.playing.forEach(s => s.stop());
		this.notification.playing.forEach(s => s.stop());
		this.entities.playing.forEach(s => s.stop());
		this.ui.playing.forEach(s => s.stop());
	}

	public static async load(storage: StorageService, game: PonyTownGame,
		visibilityChange: VisibilityChange, settings: SettingsService) {
		const storageAttempt = storage.getStorageKey(STORAGE_KEY_AUDIO_LOAD_ATTEMPT);
		let attempt = storageAttempt.getInt();
		attempt++;
		storageAttempt.setInt(attempt);

		if (attempt >= 3) {
			storageAttempt.remove();
			toggleFailsafe(true);
			throw new Error('Unable to load audio');
		} else if (storage.getBoolean(STORAGE_KEY_AUDIO_DISABLE_LOADING)) {
			storageAttempt.remove();
		} else {
			await waitingForUserGesture();
			const buffer = await getLoadedFile('audio');
			if (buffer[0]) {
				const audioContext = await AudioCTX.load(buffer[0]);
				storageAttempt.remove();
				return new AudioEngine(game, visibilityChange,
					settings, audioContext, audioFiles.sprite);
			}
		}

		return undefined;
	}

	playUI(playable: Playable) {
		return this.ui.prepare(playable)?.play();
	}
	playNotification(playable: Playable) {
		return this.notification.prepare(playable)?.play();
	}
	playAmbient(playable: Playable) {
		return this.ambient.prepare(playable, true)?.play();
	}
	playStatic(soundFile: Playable, volume = 100, rate = 1, important = false) {
		if (this.entities.volume !== 0) {
			const data = this.pool.get()!;
			data.type = AudioType.Static;
			const a = this.entities.prepare(soundFile, important)?.setData(data)
				.setVolume(volume)
				.setRate(rate)
				.play();
			return a;
		}
		return undefined;
	}
	playOnEntity(soundFile: Playable, entityId: number, volume = 100, rate = 1) {
		if (this.entities.volume !== 0) {
			const entity = this.game.__map.__entitiesById.get(entityId);
			if (!entity)
				return undefined;

			const data = this.pool.get()!;
			data.type = AudioType.Entity;
			data.entity = entity;
			const audio = this.entities.prepare(soundFile)?.setData(data).setVolume(volume).setRate(rate);
			if (audio) {
				this.updateEntityTrack(audio);
				audio.play();
			}
			return audio;
		}
		return undefined;
	}
	playOnPos(soundFile: Playable, x: number, y: number, distance: number, volume = 100) {
		if (this.entities.volume !== 0) {
			const data = this.pool.get()!;
			data.audioPoint.x = x;
			data.audioPoint.y = y;
			data.audioPoint.distance = distance;
			const audio = this.entities.prepare(soundFile)?.setData(data).setVolume(volume).play();
			if (audio) {
				this.updatePositionalAudio(audio);
				audio.play();
			}
			return audio;
		}
		return undefined;
	}
	private calcDistance(dist: number | undefined): number {
		if (!dist) {
			const cam = this.game.camera.current;
			const max = Math.max(toWorldX(cam.w), toWorldY(cam.h)) * 0.5;
			dist = max;
		}
		return dist;
	}
	getXVolume(a: number, b: number, dist: number) {
		const distX = a - b;
		return clamp(distX / dist, -1, 1) * -1;
	}
	getZVolume(ax: number, ay: number, bx: number, by: number, dist: number) {
		const  distZ = distanceXY(ax, ay, bx, by);
		return clamp(((distZ / dist) * -1) + 1, 0, 1);
	}

	private updatePlayingAudio(audio: PlayingSound<any>, ax: number, ay: number, dist?: number) {
		let refX = 0;
		let refY = 0;

		dist = this.calcDistance(dist);
		switch (this.stereoMode) {
			case AudioStereoMode.OnPlayer: {
				const player = this.game.__player;
				if (player) {
					refX = player.x;
					refY = player.y;
				}
				break;
			}
			case AudioStereoMode.OnCamera: {
				refX = toWorldX(this.game.camera.current.x + (this.game.camera.current.w * 0.5));
				refY = toWorldY(this.game.camera.current.y + (this.game.camera.current.h * 0.5));

			}
		}
		const x = this.getXVolume(refX, ax, dist);
		const z = this.getZVolume(refX, refY, ax, ay, dist);
		audio.setDistance(z);
		audio.pos(x,);
	}

	private updateEntityTrack(audio: PlayingSound<AudioLocation>) {
		const entity = audio.data?.entity;
		this.updatePlayingAudio(audio, entity!.x, entity!.y);
	}

	private updatePositionalAudio(audio: PlayingSound<AudioLocation>) {
		const audioPoint = audio.data?.audioPoint;
		this.updatePlayingAudio(audio, audioPoint!.x, audioPoint!.y, audioPoint!.distance);
	}
	get stereoMode() {
		return this.volumeManager.stereoMode;
	}

	update() {
		for (let i = 0; i < this.entities.playing.length; i++) {
			const sound = this.entities.playing[i];
			if (sound.data?.entity) {
				this.updateEntityTrack(sound);
			} else if (sound.data?.audioPoint.x !== -1) {
				this.updatePositionalAudio(sound);
			}
		}

		if (this.game.__player) {

			if (this.isGameStateChanged) {
				this.updateGameState();
				const music = getMusicTracks(this.mapType!, this.season!, this.holiday!, this.weather!);
				const musicShuffler = this.getNextShuffler(this.musicShuffler, music);
				if (musicShuffler !== this.musicShuffler) {
					this.music.stop();
				}
				this.musicShuffler = musicShuffler;
				if (musicShuffler) {
					const set = new Set(music);
					const lastFew = this.music.getCache()
						.filter(e => set.has(e.file))
						.sort((a,b) => a.stopped > b.stopped ? -1 : 1);
					if (lastFew.length) {
						const target = lastFew[0];
						if (this.music.getNextTimestamp(target)) {
							musicShuffler.setNext(target.file);
						}
					}
				}

				const ambient = getAmbientTracksPlayable(this.mapType!, this.season!, this.holiday!, this.weather!);
				const ambientShuffler = this.getNextShuffler(this.ambientShuffler, ambient);
				if (ambientShuffler !== this.ambientShuffler) {
					this.stopAllAmbientTracks();
				}
				this.ambientShuffler = ambientShuffler;

			} else  {
				const as = this.volumeManager.audioSettings;
				if (this.musicShuffler && as.music && as.master) {
					if (this.music.paused) {
						this.music.resume();
					} else if (!this.music.playing) {
						this.nextMusicTrack();
					}
				}
				if (this.ambientShuffler) {
					const playing = this.ambient.playing;
					if (!playing.length) {
						this.nextAmbientTrack();
					}
				}
			}
		}
	}
	getNextShuffler<T extends string>(currentShuffler: ShuffleAvoidLastItem<T> | undefined, nextTracks: T[]) {
		if (currentShuffler && sortSafe(currentShuffler.ref).join('') === sortSafe(nextTracks).join('')) {
			return currentShuffler;
		}
		return nextTracks.length ? new ShuffleAvoidLastItem(nextTracks) : undefined;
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
	private stopAllAmbientTracks() {
		this.ambient.playing.forEach(e => e.stop());
	}
	private nextAmbientTrack() {
		this.stopAllAmbientTracks();
		if (this.ambientShuffler) {
			const audio = this.playAmbient(this.ambientShuffler.next());
			if (this.ambientShuffler.ref.length === 1) {
				audio?.setLoop(true);
			}
		}
	}
	nextMusicTrack() {
		this.music.stop();
		if (this.musicShuffler && this.volumeManager?.getVolume('music')) {
			const hasLast = this.musicShuffler.hasLast;
			const audioObj = this.music.play(this.musicShuffler.next());
			if (hasLast && audioObj) {
				audioObj.audio.currentTime = this.music.getNextTimestamp(audioObj);
			}
		}
	}
}
