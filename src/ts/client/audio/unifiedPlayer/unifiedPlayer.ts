import { AudioPoint, AudioType, MusicSource, Playable, Point, StereoMode } from '../../../common/interfaces/interfaces';
import { clamp, distance, isErrorAlike, point } from '../../../common/utils';
import { audioFiles } from '../../../generated/audioFiles';
import { PonyTownGame } from '../../game';
import { getUrl } from '../../rev';
import { Howl, Howler } from 'howler';
import { fetchProgress } from '../../fetchProgress';
import { lErrorOccurredOnAudioDownload } from '../../localization/langMisc';
import { toWorldX, toWorldY } from '../../../common/positionUtils';
import { PlayableSoundFactory, SoundChannel } from './soundChannel';
import { lNotSupportingAnyAudioType } from '../../localization/langPlaybox';
import { PlayingSound, PlayingSoundSprite } from './playingSound';
import { AudioLocationStatic, AudioLocationPosition, AudioLocationEntity,
	AudioLocationUI, AudioData, AudioLocationNotification,
	AudioLocationMusic,
	AudioLocationAmbient,
	AudioChannelType} from '../../interfaces';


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

function isPlayingSoundType<T extends AudioData>(playingSound: PlayingSound<AudioData>, type: AudioType): playingSound is PlayingSound<T> {
	return playingSound.data.type === type;
}

type HowlerStatus = 'None' | 'Loading' | 'Failed' | 'Not supported' | 'Loaded';


export class UnifiedPlayer {
	private musicCache = new Map<string, Howl>();
	private readonly z =  0.07; // z does not exist in 2d game;
	private _stereoMode: StereoMode = StereoMode.None;
	private _percentage = 100;

	public readonly channels = {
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

	constructor(private game: PonyTownGame) {
		this.channelsArray = Object.values(this.channels);
	}
	init() {
		// Load supported format
		const checkFormats = ['ogg', 'm4a', 'mp3', 'ac3'];
		for (const format of checkFormats) {
			if (Howler.codecs(format)) {
				this.load(format);
				return;
			}
		}
		this._status = 'Not supported';
		this._errorMessage = lNotSupportingAnyAudioType;
		console.error(`This browser does not support any of "${checkFormats.join(', ')}" audio formats`);
	}
	private load(format: string) {
		if (this._init || this._errorMessage)
			return;

		this._init = true;
		this._status = 'Loading';
		fetchProgress(getUrl(`audio/${audioFiles.fileName}.${format}`), (status: any, data: any, fallback: any) => {
			if (status === 'progress') {
				const percentage = (data as number) * 0.99 / 1; // last 1 percent uses howler to load files
				this._percentage = Math.round(percentage);
				if (fallback) {
					this._fallbackMessage = fallback as string;
				}
			} else if (status === 'fail') {
				console.error(data);
				this._errorMessage = lErrorOccurredOnAudioDownload;
				this._status = 'Failed';
			} else if (status === 'finish') {
				this._percentage = 99;
				this.initHowler(data as string, format);
			}
		});
	}
	private async initHowler(src: string, format: string) {
		if (!this.channelsArray.some(e => e.ready)) {
			const howl = new Howl({
				src: [src],
				format: [format],
				sprite: audioFiles.sprite,
				volume: 100,
			});

			howl.load();
			howl.pos(0, 0, 0);
			return new Promise<void>((resolve, reject) => {
				howl.once('load', () => {
					this._percentage = 100;
					howl.pos(0, 0, 0);
					const spriteBasedFactory: PlayableSoundFactory<AudioData, Playable> = (channel, soundFile, data, onDestroy) =>
						new PlayingSoundSprite(howl, audioFiles.sprite, channel, soundFile, onDestroy, data);

					this.channels.ambient.setPlayableSoundFactory(spriteBasedFactory);
					this.channels.ui.setPlayableSoundFactory(spriteBasedFactory);
					this.channels.notification.setPlayableSoundFactory(spriteBasedFactory);
					this.channels.entities.setPlayableSoundFactory(spriteBasedFactory);

					const onLoadBasedFactory: PlayableSoundFactory<AudioData, MusicSource> = (channel, soundFile, data, onDestroy) => {
						let howl = this.musicCache.get(soundFile);
						if (!howl) {
							howl = new Howl({
								src: [getUrl(`music/${soundFile}.webm`), getUrl(`music/${soundFile}.mp3`)],
								volume: 1,
								html5: 'Audio' in window,
							});
							this.musicCache.set(soundFile, howl);
						}
						return new PlayingSound(howl, channel, soundFile as any, onDestroy, data);
					};

					this.channels.music.setPlayableSoundFactory(onLoadBasedFactory);

					if (DEVELOPMENT) {

						for (const channel of this.channelsArray) {
							if (!channel['playableSoundFactory'])
								throw new Error(`Missing playableSoundFactory`);
						}

					}
					resolve();
				});
				howl.once('loaderror', errorID => {
					const getError = () => {
						switch (errorID) {
							case 1: return 'The fetching process for the media resource was aborted by the user agent at the user\'s request.';
							case 2: return 'A network error of some description caused the user agent to stop fetching the media resource, after the resource was established to be usable.';
							case 3: return 'An error of some description occurred while decoding the media resource, after the resource was established to be usable.';
							case 4: return 'The media resource indicated by the src attribute or assigned media provider object was not suitable.';
						}
						return 'Unknown error';
					};
					const error = `Audio error: ${getError()}`;
					this._fallbackMessage = isErrorAlike(error) ? error.message : 'Unknown error';
					this._status = 'Failed';
					reject(new Error(error));
				});
				howl.load();
			});
		}
	}
	stopAllMusic() {
		for (const music of this.channels.music.playingSounds) {
			//there is fade delay should throw it out of playable
			music.fade(music._trackVolume, 0, 1000);
		}
	}
	playMusic(music: MusicSource) {
		this.musicCache.get(music);
		const audio = this.channels.music.play(music, createAudioLocationMusic());
		this.stopAllMusic();
		if (audio) {
			audio.fade(0, audio._trackVolume, 1000);
		}
		return audio;
	}
	playAmbient(soundFile: Playable) {
		return this.channels.ambient.play(soundFile, createAudioLocationAmbient());
	}
	playUI(soundFile: Playable) {
		return this.channels.ui.play(soundFile, createAudioLocationUI());
	}
	playNotification(soundFile: Playable) {
		return this.channels.notification.play(soundFile, createAudioLocationNotification());
	}
	playStatic(soundFile: Playable, volume = 100, rate = 1) {
		return this.channels.entities.play(soundFile, createAudioLocationStatic())?.setVolume(volume).setRate(rate);
	}
	playOnEntity(soundFile: Playable, entityId: number, volume = 100, rate = 1) {
		const entity = this.game.__map.__entitiesById.get(entityId);
		if (!entity)
			return undefined;

		const audio = this.channels.entities.play(soundFile, createAudioLocationEntity(entityId))?.setVolume(volume).setRate(rate);
		if (audio) {
			this.updateEntityTrack(audio);
			return true;
		}
		return false;
	}
	playOnPos(soundFile: Playable, audioPoint: AudioPoint, volume = 100) {
		const audio = this.channels.entities.play(soundFile, createAudioLocationPosition(audioPoint))?.setVolume(volume);
		if (audio) {
			this.updatePositionalAudio(audio);
			return true;
		}
		return false;
	}
	update() {
		for (const sound of this.channels.entities.playingSounds) {
			if (isPlayingSoundType<AudioLocationEntity>(sound, AudioType.Entity)) {
				if (this.game.__map.__entitiesById.has(sound.data.entityId)) {
					this.updateEntityTrack(sound);
				} else {
					sound.stop();
				}
			} else if (isPlayingSoundType<AudioLocationPosition>(sound, AudioType.Position)) {
				this.updatePositionalAudio(sound);
			}
		}
	}
	private getXZY(a: Point, b: Point, volume = 1, dist?: number) {
		if (!dist) {
			const cam = this.game.camera;
			const max = Math.max.apply(null, [toWorldX(cam.current.w), toWorldY(cam.current.h)]) * 0.5;
			dist = max;
		}
		const maxDistance = dist * volume;

		const distX = a.x - b.x;
		const distY = a.y - b.y;
		const distZ = distance(a, b);

		const x = clamp(distX / maxDistance, -1, 1) * -1;
		const y = clamp(distY / maxDistance, -1, 1) * -1;
		const z = clamp(distZ / maxDistance, -1, 1) * -1;
		return {x, y, z};
	}
	stopAll() {
		this.channelsArray.forEach(e => e.playingSounds.forEach(e => e.stop()));
	}
	getAudioSpriteNameById(id: number): Playable | undefined {
		return this.audioReverseMap.get(id);
	}
	getStereo() {
		return this._stereoMode;
	}
	setStereo(mode: StereoMode) {
		this._stereoMode = mode;
	}
	get isAnythingPlaying() {
		return this.channelsArray.some(e => e.isPlayingAnything);
	}
	get status() {
		return this._status;
	}
	get loadingPercentage() {
		return this._percentage;
	}
	get fallbackMessage() {
		return this._fallbackMessage;
	}
	get errorMessage() {
		return this._errorMessage;
	}
	private updateEntityTrack(audio: PlayingSound<AudioLocationEntity>) {
		const entity = this.game.__map.__entitiesById.get(audio.data.entityId);
		if (!entity)
			return;

		const { x, y, z } = this.getStereoPoint(entity, audio.volume);
		const v = (1 - Math.abs(z)) * audio.soundChannel.volume;
		audio.setVolume(v);
		audio.setPos(x, y, this.z);
	}

	private updatePositionalAudio(audio: PlayingSound<AudioLocationPosition>) {
		const audioPoint = audio.data.audioPoint;
		const { x, y, z } = this.getStereoPoint(audioPoint, audio.volume, audioPoint.distance);
		const v = (1 - Math.abs(z)) * audio.soundChannel.volume;
		audio.setVolume(v);
		audio.setPos(x, y, this.z);
	}
	private getStereoPoint(audioSource: Point, volume?: number, distance?: number) {
		switch (this._stereoMode) {
			case StereoMode.OnPlayer: {
				const player = this.game.__player;
				if (player) {
					const obj = this.getXZY(player, audioSource, volume, distance);
					obj.z = this.z;
					return obj;
				}
				break;
			}
			case StereoMode.OnCamera: {
				const x = toWorldX(this.game.camera.current.x + (this.game.camera.current.w * 0.5));
				const y = toWorldY(this.game.camera.current.y + (this.game.camera.current.h * 0.5));
				const obj =  this.getXZY(point(x, y), audioSource, volume, distance);
				obj.z = 0.5;
				return obj;
			}
			default:
				break;
		}
		return  {x: 0, y: 0, z: 0 };
	}
	getChannel(type: AudioChannelType) {
		return (this.channels as any)[type] as SoundChannel<AudioData, MusicSource>;
	}

	__getDebug() {
		return this.channelsArray.map(e => e.playingSounds.map(e => e)).flat();
	}
}
