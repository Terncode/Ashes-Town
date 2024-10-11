import { AudioPoint, AudioType, Playable, Point, StereoMode } from '../../common/interfaces/interfaces';
import { clamp, distance, isErrorAlike, point, removeItem } from '../../common/utils';
import { audioFiles } from '../../generated/audioFiles';
import { PonyTownGame } from '../game';
import { getUrl } from '../rev';
import { Howl, Howler, SoundSpriteDefinitions } from 'howler';
import { debounce } from 'lodash';
import { fetchProgress } from '../fetchProgress';
import { lErrorOccurredOnAudioDownload } from '../localization/langMisc';
import { toWorldX, toWorldY } from '../../common/positionUtils';

interface Audio {
	audioId: number;
	volume: number;

	debug?: {
		name: string;
		additionalInfo?: string;
	};
}

interface StaticAudioLocation extends Audio {
	type: AudioType.Static;
}
interface PositionAudioLocation extends Audio {
	type: AudioType.Position;
	audioPoint: AudioPoint;
}
interface EntityAudioLocation extends Audio {
	type: AudioType.Entity;
	entityId: number;
}

interface UIAudioLocation extends Audio {
	type: AudioType.UI;
}


type AudioLocation = StaticAudioLocation | PositionAudioLocation | EntityAudioLocation | UIAudioLocation;

type HowlerStatus = 'None' | 'Loading' | 'Failed' | 'Not supported' | 'Loaded';

type DestroyHook = ((cb: (id: number) => void) => void);
class SoundPlayer {
	public howl: Howl;
	public volume = 1;

	private constructor(howl: Howl) {
		this.howl = howl;
	}
	static init(src: string, format: string, sprite: SoundSpriteDefinitions): [SoundPlayer, Promise<DestroyHook>] {
		const howl = new Howl({
			src: [src],
			format: [format],
			sprite,
			volume: 100,
		});
		const player = new SoundPlayer(howl);
		howl.load();
		// Enabling stereo takes up to a minute to load it has to be enabled here
		howl.pos(0, 0, 0);
		let cb: ((id: number) => void) | undefined = undefined;
		const awaiter = new Promise<DestroyHook>((resolve,reject) => {
			howl.on('load', () => {
				resolve(_cb => {
					cb = _cb;
				});
			});
			howl.on('loaderror', (id, error) => {
				DEVELOPMENT && console.error(error, id);
				reject(error);
			});
		});

		const destroy = (id: number) => {
			cb?.(id);
		};

		howl.on('stop', destroy);
		howl.on('end', destroy);
		return [ player, awaiter ];
	}
}


export class SpritePlayer {
	private readonly z =  0.07; // z does not exist in 2d game;
	private _stereoMode: StereoMode = StereoMode.None;
	private _percentage = 100;

	private playingUI: AudioLocation[] = [];
	private playing: AudioLocation[] = [];
	private playingStatic: AudioLocation[] = [];
	private playingEntity: EntityAudioLocation[] = [];
	private playingPos: PositionAudioLocation[] = [];

	private _uiSoundVolume = 0;
	private _entitySoundVolume = 0;

	private entitySound?: SoundPlayer;
	private uiSound?: SoundPlayer;
	private audioReverseMap = new Map<number, Playable>();
	private _status: HowlerStatus = 'None';

	private _init = false;
	private _errorMessage: number | undefined;
	private _fallbackMessage: string | undefined;

	constructor(private game: PonyTownGame) {}
	init() {
		// Load supported format
		const checkFormats = ['ogg', 'm4a', 'mp3', 'ac3'];
		for (const format of checkFormats) {
			if (Howler.codecs(format)) {
				this.load(format);
				return;
			}
		}
		//this._status = 'Not supported';
		//this._errorMessage = lNotSupportingAnyAudioType;
		console.error(`This browser does not support any of "${checkFormats.join(', ')}" audio formats`);
	}

	private load(format: string) {
		if (this._init || this._errorMessage)
			return;

		this._init = true;
		this._status = 'Loading';
		fetchProgress(getUrl(`sounds/${audioFiles.fileName}.${format}`), (status: any, data: any, fallback: any) => {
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
		if (this.entitySound || this.uiSound) return;
		const [entityPlayer, awaiter0] = SoundPlayer.init(src, format, audioFiles.sprite);
		const [uiPlayer, awaiter1] = SoundPlayer.init(src, format, audioFiles.sprite);
		this.entitySound = entityPlayer;
		this.uiSound = uiPlayer;
		entityPlayer.volume = this._entitySoundVolume;
		uiPlayer.volume = this._uiSoundVolume;

		try {
			const [ entitySoundDestroyHook ] = await Promise.all([awaiter0, awaiter1]);

			entitySoundDestroyHook((id) => {
				// TODO: Optimize?
				for (const arr of [this.playing, this.playingUI, this.playingEntity, this.playingPos, this.playingStatic]) {
					removeItem(arr, arr.find(e => e.audioId === id));
				}
			});

			this._percentage = 100;
			this._status = 'Loaded';
		} catch (error) {
			this._fallbackMessage = isErrorAlike(error) ? error.message : 'Unknown error';
			this._status = 'Failed';
		}
	}
	playUI(soundFile: Playable) {
		const id = this.playFile(soundFile);
		if (!id)
			return false;
		const audio: UIAudioLocation = {
			audioId: id,
			type: AudioType.UI,
			volume: this.uiSound!.volume / 100,
		};
		DEVELOPMENT && this.debugWrite(audio, soundFile);
		//this.howl!.volume(audio.volume * this._volume, id);
		this.playingUI.push(audio);
		return true;
	}

	playStatic(soundFile: Playable, volume = 100) {
		const id = this.playFile(soundFile);
		if (!id)
			return false;
		const audio: StaticAudioLocation = {
			audioId: id,
			type: AudioType.Static,
			volume: volume / 100,
		};
		DEVELOPMENT && this.debugWrite(audio, soundFile);
		this.entitySound!.howl!.volume(audio.volume * this.entitySound!.volume, id);
		this.playingStatic.push(audio);
		this.playing.push(audio);
		return true;
	}
	playOnEntity(soundFile: Playable, entityId: number, volume = 100) {
		const entity = this.game.__map.__entitiesById.get(entityId);
		if (!entity)
			return undefined;

		const id = this.playFile(soundFile);
		if (!id)
			return undefined;

		const audio: EntityAudioLocation = {
			type: AudioType.Entity,
			audioId: id,
			entityId: entityId,
			volume: volume / 100,
		};
		DEVELOPMENT && this.debugWrite(audio, soundFile);
		this.updateEntityTrack(audio);
		this.playing.push(audio);
		this.playingEntity.push(audio);
		return id;
	}
	playOnPos(soundFile: Playable, audioPoint: AudioPoint, volume = 100) {
		const id = this.playFile(soundFile);
		if (!id)
			return undefined;

		const audio: PositionAudioLocation = {
			type: AudioType.Position,
			audioId: id,
			audioPoint,
			volume: volume / 100,
		};
		DEVELOPMENT && this.debugWrite(audio, soundFile);
		this.updatePositionalAudio(audio);
		this.playing.push(audio);
		this.playingPos.push(audio);
		return id;
	}
	isPlaying(trackId: number) {
		if (!this.entitySound)
			return false;
		return this.entitySound.howl.playing(trackId);
	}
	isPlayingAny() {
		return !!(this.entitySound?.volume /* && this.playing.length*/);
	}
	update() {
		if (!this.entitySound)
			return;

		const toRemove: EntityAudioLocation[] = [];
		for (const entity of this.playingEntity) {
			if (this.game.__map.__entitiesById.has(entity.entityId)) {
				this.updateEntityTrack(entity);
			} else {
				toRemove.push(entity);
			}
		}
		for (const entity of this.playingPos) {
			this.updatePositionalAudio(entity);
		}
		for (const item of toRemove) {
			this.entitySound.howl.stop(item.audioId);
			removeItem(this.playingEntity, item);
		}
	}
	private playFile(soundFile: Playable) {
		if (!this.entitySound || !soundFile)
			return undefined;

		const id = this.entitySound.howl.play(soundFile);
		if (!id)
			return undefined;

		return id;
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
		for (const track of this.playing) {
			this.entitySound!.howl.stop(track.audioId);
		}
	}
	setUIVolume(volume: number) {
		if (!this.uiSound) {
			this._uiSoundVolume = volume / 100;
			return;
		}
		const newVolume = volume / 100;
		this.uiSound.volume = newVolume;
		if (this.uiSound!) {
			this.init();
		}

		if (!this.entitySound)
			return;
	}
	getUIVolume() {
		return this.uiSound ? Math.round(this.uiSound.volume * 100) : 100;
	}
	setVolume(volume: number) {
		if (!this.entitySound) {
			this._entitySoundVolume = volume / 100;
			return;
		}
		const newVolume = volume / 100;
		this.entitySound.volume = newVolume;
		if (this.entitySound!.volume) {
			this.init();
		}

		if (!this.entitySound)
			return;
		this.entitySound.howl.volume(this.entitySound!.volume);
		this.updateAllSounds();
	}
	getVolume() {
		if (!this.entitySound)
			return Math.round(this.entitySound!.volume * 100);
		return this.entitySound.howl.volume();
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
	private updateEntityTrack(audio: EntityAudioLocation) {
		const entity = this.game.__map.__entitiesById.get(audio.entityId);
		if (!entity)
			return;

		const { x, y, z } = this.getStereoPoint(entity, audio.volume);
		const v = (1 - Math.abs(z)) * this.entitySound!.volume;
		this.entitySound!.howl.volume(v, audio.audioId);
		this.entitySound!.howl.pos(x, y, this.z, audio.audioId);
		DEVELOPMENT && this.debugWrite(audio, `X:${x.toFixed(2)} Y:${y.toFixed(2)} Z:${z.toFixed(2)} V:${v.toFixed(2)}`);
	}
	private updatePositionalAudio(audio: PositionAudioLocation) {
		const { x, y, z } = this.getStereoPoint(audio.audioPoint, audio.volume, audio.audioPoint.distance);
		const v = (1 - Math.abs(z)) * this.entitySound!.volume;
		this.entitySound!.howl.volume(v, audio.audioId);
		this.entitySound!.howl.pos(x, y, this.z, audio.audioId);
		DEVELOPMENT && this.debugWrite(audio, `X:${x.toFixed(2)} Y:${y.toFixed(2)} Z:${z.toFixed(2)} V:${v.toFixed(2)}`);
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
	// lag killer
	private updateAllSounds = debounce(() => {
		this.updateVolumesOnAllPlayables();
	}, 50);

	private updateVolumesOnAllPlayables() {
		if (!this.entitySound)
			return;
		const currentVolume = this.entitySound.howl.volume();
		for (const track of this.playing) {
			if (track.type !== AudioType.UI) {
				this.entitySound.howl.volume(track.audioId, track.volume * currentVolume);
			}
		}
	}
	private debugWrite(audio: Audio, fileNameOrInfo: string) {
		if (audio.debug) {
			audio.debug.additionalInfo = fileNameOrInfo;
		} else {
			audio.debug = {
				name: fileNameOrInfo,
			};
		}
	}
	__getDebug() {
		return {
			ui: this.playingUI,
			pos: this.playingPos,
			static: this.playingStatic,
			entity: this.playingEntity
		};
	}
}
