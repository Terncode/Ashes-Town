import { AudioPoint, AudioStereoMode, AudioType,
	MusicSource, Playable, Point } from '../../../common/interfaces/interfaces';
import { clamp, distance, isErrorAlike, point } from '../../../common/utils';
import { audioFiles } from '../../../generated/audioFiles';
import { PonyTownGame } from '../../game';
import { getUrl } from '../../rev';
import { Howl } from 'howler';
import { toWorldX, toWorldY } from '../../../common/positionUtils';
import { PlayableSoundFactory, SoundChannel } from './soundChannel';
import { lNotSupportingAnyAudioType } from '../../localization/langPlaybox';
import { PlayingSound, PlayingSoundSprite } from './playingSound';
import { AudioLocationStatic, AudioLocationPosition, AudioLocationEntity,
	AudioLocationUI, AudioData, AudioLocationNotification,
	AudioLocationMusic,
	AudioLocationAmbient,
	AudioChannelType} from '../../interfaces';
import { getLoadedFile } from '../../gameFileLoader';
import { AUDIO_FORMATS } from '../../../common/constants';
import { VolumeManager } from '../volumeManager';
import { throttle } from 'lodash';
import { Pool } from '../../../common/utilClasses';

function createAudioLocationStatic(): AudioLocationStatic {
	return { type: AudioType.Static };
}

function createAudioLocationPosition(audioPoint: AudioPoint): AudioLocationPosition {
	return { type: AudioType.Position, audioPoint };
}

function createAudioLocationEntity(entityId: number): AudioLocationEntity {
	return { type: AudioType.Entity, entityId };
}

function createAudioLocationUI(): AudioLocationUI {
	return { type: AudioType.UI };
}

function createAudioLocationNotification(): AudioLocationNotification {
	return { type: AudioType.Notification };
}

function createAudioLocationMusic(): AudioLocationMusic {
	return { type: AudioType.Music };
}
function createAudioLocationAmbient(): AudioLocationAmbient {
	return { type: AudioType.Ambient };
}

function isPlayingSoundType<T extends AudioData>(playingSound: PlayingSound<AudioData>, type: AudioType)
	: playingSound is PlayingSound<T> {
	return playingSound.data?.type === type;
}

function getHowlerError(errorID: number) {
	switch (errorID) {
		case 1: return 'The fetching process for the media resource was' +
				' aborted by the user agent at the user\'s request.';
		case 2: return 'A network error of some description caused the' +
				' user agent to stop fetching the media resource,' +
				' after the resource was established to be usable.';
		case 3: return 'An error of some description occurred while decoding' +
				' the media resource, after the resource was established to be usable.';
		case 4: return 'The media resource indicated by the src attribute' +
				' or assigned media provider object was not suitable.';
	}
	return 'Unknown error';
}

type HowlerStatus = 'None' | 'Loading' | 'Failed' | 'Not supported' | 'Loaded';

type ChannelValue = {
    [key in AudioChannelType]: key extends 'music'
        ? SoundChannel<AudioData, MusicSource>
        : SoundChannel<AudioData, Playable>;
};

export class UnifiedPlayer {
	private musicCache = new Map<string, Howl>();
	private musicVolume: number;
	private readonly z =  0.07; // z does not exist in 2d game;
	//private readonly MUSIC_FADE = SECOND * 5;

	public readonly channels: ChannelValue = {
		music: new SoundChannel<AudioData, MusicSource>(),
		ambient: new SoundChannel<AudioData, Playable>(),
		ui: new SoundChannel<AudioData, Playable>(),
		entities: new SoundChannel<AudioData, Playable>(),
		notification: new SoundChannel<AudioData, Playable>(),
	};
	private channelsArray: SoundChannel<AudioData, any>[] = [];

	private audioReverseMap = new Map<number, Playable>();
	private _status: HowlerStatus = 'None';

	private _init = false;
	private _errorMessage: number | undefined;
	private _fallbackMessage: string | undefined;

	private _loaded = false;

	constructor(private game: PonyTownGame, private vm: VolumeManager) {
		this.channelsArray = Object.values(this.channels);
		this.musicVolume = vm.audioSettings.music / 100;

		this.vm.onVolumeChanged.subscribe(({ type, valueWithMaster }) => {
			switch (type) {
				case 'master':
					this.channels.music.volume = vm.getVolumeWithMaster('music') / 100;
					this.channels.ambient.volume = vm.getVolumeWithMaster('ambient');
					this.channels.entities.volume = vm.getVolumeWithMaster('entities');
					this.channels.notification.volume = vm.getVolumeWithMaster('notification');
					this.channels.ui.volume = vm.getVolumeWithMaster('ui');
					break;
				case 'music':
					this.channels.music.volume = valueWithMaster / 100;
					break;
				case 'ambient':
					this.channels.ambient.volume = valueWithMaster;
					break;
				case 'entities':
					this.channels.entities.volume = valueWithMaster;
					break;
				case 'notification':
					this.channels.notification.volume = valueWithMaster;
					break;
				case 'ui':
					this.channels.ui.volume = valueWithMaster;
					break;
				default:
					break;
			}
		});
	}
	get stereoMode() {
		return this.vm.audioSettings.stereoMode;
	}
	async init() {
		// Load supported format
		try {
			const [buffer, format] = await getLoadedFile<string>('audio');
			if (buffer) {
				const url = URL.createObjectURL(new Blob([buffer]));
				await this.load(url, format);
			} else {
				this._status = 'Not supported';
				this._errorMessage = lNotSupportingAnyAudioType;
				console.error(`This browser does not support any of "${AUDIO_FORMATS.join(', ')}" audio formats`);
			}
		} catch (error) {
			this._status = 'Failed';
			this._fallbackMessage = isErrorAlike(error) ? error.message : `${error}`;
		}
	}
	private async load(src: string, format: string) {
		if (this._init || this._errorMessage)
			return;

		this._init = true;
		this._status = 'Loading';

		if (!this.channelsArray.some(e => e.ready)) {
			this.loadMusicChannel();

			const channelsToLoad = [
				{ type: 'ambient', channel: this.channels.ambient },
				{ type: 'entities', channel: this.channels.entities },
				{ type: 'notification',channel: this.channels.notification },
				{ type: 'ui', channel: this.channels.ui }
			] as { type: AudioChannelType, channel: SoundChannel<AudioData, Playable> }[];

			for (const { channel, type } of channelsToLoad) {
				await this.loadChannel(src, format, channel, type).catch(e => {
					this._fallbackMessage = isErrorAlike(e) ? e.message : 'Unknown error';
				});
			}
			this._loaded = true;
		}
	}
	private loadMusicChannel() {
		const onLoadBasedFactory: PlayableSoundFactory<AudioData, MusicSource> =
		(soundFile, data) => {
			let howl = this.musicCache.get(soundFile);
			if (howl) {
				howl.volume(this.musicVolume);
				const found = this.channels.music.playingSounds
					.find(e => (e.soundFile as string) === soundFile);
				found?.stop();
			} else {
				howl = new Howl({
					src: [getUrl(`music/${soundFile}.webm`), getUrl(`music/${soundFile}.mp3`)],
					volume: this.vm.getVolumeWithMaster('music') / 100,
					html5: 'Audio' in window,
				});
				const musicEnd = (id: number) => {
					this.channels.music.onEnd(id);
				};
				howl.on('end', musicEnd);
				howl.on('stop', musicEnd);

				this.musicCache.set(soundFile, howl);
			}
			const sound = new PlayingSound<AudioData>(howl, this.channels.music as any);
			sound.reset(soundFile as any, data);
			return sound;
		};

		this.channels.music.setPlayableSoundFactory(onLoadBasedFactory);
		const get = () => this.musicVolume / 100;
		const throttledSet = throttle((value: number) => {
			for (const cache of Array.from(this.musicCache)) {
				const existing = this.channels.music.playingSounds.find(e => e.soundFile === cache[0]);
				if (existing) {
					if (existing.fading?.to !== 0) {
						cache[1].volume(value);
					}
				} else {
					cache[1].volume(value);
				}
			}
		}, 250);
		const set = (value: number) => {
			this.musicVolume = value;
			throttledSet(value);
		};
		const mute = (value: boolean) => {
			for (const cache of Array.from(this.musicCache)) {
				cache[1].mute(value);
			}
		};

		this.channels.music.setMasterVolumeGetterSetter(get, set);
		this.channels.music.setMuteUnmuteGetterSetter(
			() => void mute(true),
			() => void mute(false));
	}
	private loadChannel(src: string, format: string, channel: SoundChannel<AudioData, Playable>, type: AudioChannelType) {
		const howl = new Howl({
			src: [src],
			format: [format],
			sprite: audioFiles.sprite,
			volume: this.vm.getVolumeWithMaster(type) / 100,
		});
		howl.load();
		howl.pos(0, 0, 0);
		return new Promise<void>((resolve, reject) => {
			howl.once('load', () => {
				const pool = new Pool(channel.LIMIT, true, () => new PlayingSoundSprite<AudioData>(
					audioFiles.sprite, howl, channel as any) as any);

				const onStop = (id: number) => {
					const objectToFree = channel.onEnd(id);
					if (objectToFree) {
						pool.free(objectToFree);
					}
				};
				howl.on('end', onStop);
				howl.on('stop', onStop);

				const spriteBasedFactory: PlayableSoundFactory<AudioData, Playable> =
				(soundFile, data) => pool.get(soundFile, data);
					//new PlayingSoundSprite(howl, audioFiles.sprite, channel, soundFile, onDestroy, data);

				const get = () => howl.volume();
				const set = (value: number) => {
					const v = value / 100;
					howl.volume(v);
				};
				channel.setPlayableSoundFactory(spriteBasedFactory);
				channel.setMasterVolumeGetterSetter(get, set);
				channel.setMuteUnmuteGetterSetter(
					() => void howl.mute(true),
					() => void howl.mute(false));
				resolve();
			});
			howl.once('loaderror', errorID => {
				reject(new Error(getHowlerError(errorID)));
			});
			howl.load();
		});
	}
	stopAllMusic(instant = false) {
		for (const music of this.channels.music.playingSounds) {
			if (instant || true) {
				music.stop();
			} else if (music.fading?.to !== 0) {
				//music.fade(music._trackVolume * 100, 0, this.MUSIC_FADE);
			}
		}
	}
	playMusic(music: MusicSource, withFade = false) {
		if (this.channels.music.volume !== 0) {
			const audio = this.channels.music.play(music, createAudioLocationMusic());
			if (audio) {
				//this.channels.music.volume = this.musicVolume;
				if (withFade) {
					//audio.fade(0, audio._trackVolume * 100, this.MUSIC_FADE);
				}
			}
			return audio;
		}
		return undefined;
	}
	playAmbient(soundFile: Playable) {
		if (this.channels.ambient.volume !== 0) {
			return this.channels.ambient.play(soundFile, createAudioLocationAmbient());
		}
		return undefined;
	}
	playUI(soundFile: Playable) {
		if (this.channels.ui.volume !== 0) {
			return this.channels.ui.play(soundFile, createAudioLocationUI());
		}
		return undefined;
	}
	playNotification(soundFile: Playable) {
		if (this.channels.notification.volume !== 0) {
			return this.channels.notification
				.play(soundFile, createAudioLocationNotification());
		}
		return undefined;
	}
	playStatic(soundFile: Playable, volume = 100, rate = 1) {
		if (this.channels.entities.volume !== 0) {
			return this.channels.entities.play(soundFile,
				createAudioLocationStatic())?.setVolume(volume).setRate(rate);
		}
		return undefined;
	}
	playOnEntity(soundFile: Playable, entityId: number, volume = 100, rate = 1) {
		if (this.channels.entities.volume !== 0) {
			const entity = this.game.__map.__entitiesById.get(entityId);
			if (!entity)
				return undefined;

			const audio = this.channels.entities.play(soundFile,
				createAudioLocationEntity(entityId))?.setVolume(volume).setRate(rate);
			if (audio) {
				this.updateEntityTrack(audio);
			}
			return audio;
		}
		return undefined;
	}
	playOnPos(soundFile: Playable, audioPoint: AudioPoint, volume = 100) {
		if (this.channels.entities.volume !== 0) {
			const audio = this.channels.entities.play(soundFile,
				createAudioLocationPosition(audioPoint))?.setVolume(volume);
			if (audio) {
				this.updatePositionalAudio(audio);
			}
			return audio;
		}
		return undefined;
	}
	update() {
		for (const sound of this.channels.entities.playingSounds) {
			if (isPlayingSoundType<AudioLocationEntity>(sound, AudioType.Entity)) {
				if (this.game.__map.__entitiesById.has(sound.data!.entityId)) {
					this.updateEntityTrack(sound);
				} else {
					sound.stop();
				}
			} else if (isPlayingSoundType<AudioLocationPosition>(sound, AudioType.Position)) {
				this.updatePositionalAudio(sound);
			}
		}
	}
	private getXZVolume(a: Point, b: Point, dist?: number) {
		if (!dist) {
			const cam = this.game.camera.current;
			const max = Math.max(toWorldX(cam.w), toWorldY(cam.h)) * 0.5;
			dist = max;
		}

		const distX = a.x - b.x;
		const distY = a.y - b.y;
		const distZ = distance(a, b);
		const x = clamp(distX / dist, -1, 1) * -1;
		const y = clamp(distY / dist, -1, 1) * -1;
		const volume = clamp(((distZ / dist) * -1) + 1, 0, 1);
		return { x, y, volume };
	}
	stopAll() {
		this.channelsArray.forEach(e => e.playingSounds.forEach(e => e.stop()));
	}
	getAudioSpriteNameById(id: number): Playable | undefined {
		return this.audioReverseMap.get(id);
	}
	get isAnythingPlaying() {
		return this.channelsArray.some(e => e.isPlayingAnything);
	}
	get status() {
		return this._status;
	}
	get fallbackMessage() {
		return this._fallbackMessage;
	}
	get errorMessage() {
		return this._errorMessage;
	}
	private updateEntityTrack(audio: PlayingSound<AudioLocationEntity>) {
		const entity = this.game.__map.__entitiesById.get(audio.data!.entityId);
		if (!entity)
			return;

		const { x, y, volume } = this.getStereoPoint(entity);
		audio.setPosV(volume);
		audio.setPos(x, y, this.z);
	}

	private updatePositionalAudio(audio: PlayingSound<AudioLocationPosition>) {
		const audioPoint = audio.data!.audioPoint;
		const { x, y, volume } = this.getStereoPoint(audioPoint, audioPoint.distance);
		audio.setPosV(volume);
		audio.setPos(x, y, this.z);
	}
	private getStereoPoint(audioSource: Point, distance?: number) {
		switch (this.stereoMode) {
			case AudioStereoMode.OnPlayer: {
				const player = this.game.__player;
				if (player) {
					return this.getXZVolume(player, audioSource, distance);
				}
				break;
			}
			case AudioStereoMode.OnCamera: {
				const x = toWorldX(this.game.camera.current.x + (this.game.camera.current.w * 0.5));
				const y = toWorldY(this.game.camera.current.y + (this.game.camera.current.h * 0.5));
				return this.getXZVolume(point(x, y), audioSource, distance);
			}
			default:
				break;
		}
		return  { x: 0, y: 0, volume: 0 };
	}
	getChannel(type: AudioChannelType) {
		return (this.channels as any)[type] as SoundChannel<AudioData, MusicSource>;
	}
	get loaded() {
		return this._loaded;
	}
	__getDebug() {
		return this.channelsArray.map(e => e.playingSounds.map(e => e)).flat();
	}
}
