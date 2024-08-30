import { AudioPoint, AudioType, Playable, Point, StereoMode } from '../../common/interfaces/interfaces';
import { clamp, distance, point, removeItem } from '../../common/utils';
import { audioFiles } from '../../generated/audioFiles';
import { PonyTownGame } from '../game';
import { getUrl } from '../rev';
import { Howl, Howler } from 'howler';
import { debounce } from 'lodash';
import { fetchProgress } from '../fetchProgress';
import { lErrorOccurredOnAudioDownload } from '../localization/langMisc';
import { lNotSupportingAnyAudioType } from '../localization/langPlaybox';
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

export class SpritePlayer {
	private readonly z =  0.07; // z does not exist in 2d game;
	private _init = false;
	private _status: HowlerStatus = 'None';
	private _percentage = 0;
	private _fallbackMessage = '...';
	private _errorMessage?: string | number;
	private _volume = 0.25;
	private _uiVolume = 0.25;
	private _stereoMode: StereoMode = StereoMode.None;

	private playing: AudioLocation[] = [];
	private entityAudio: EntityAudioLocation[] = [];
	private posAudio: PositionAudioLocation[] = [];

	private howl?: Howl;
	private audioReverseMap = new Map<number, Playable>();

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
		this._status = 'Not supported';
		this._errorMessage = lNotSupportingAnyAudioType;
		console.error(`This browser does not support any of "${checkFormats.join(', ')}" audio formats`);
	}

	private load(format: string) {
		if (this._volume === 0 || this._init || this._errorMessage)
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
	private initHowler(src: string, format: string) {
		this.howl = new Howl({
			src: [src],
			format: [format],
			sprite: audioFiles.sprite,
			volume: this._volume,
		});
		const destroy = (id: number) => {
			const audio = this.playing.find(e => e.audioId === id);
			removeItem(this.playing, audio);
			if (audio && audio.type === AudioType.Entity) {
				removeItem(this.entityAudio, audio);
			}
			if (audio && audio.type === AudioType.Position) {
				removeItem(this.posAudio, audio);
			}
		};

		this.loadHowler();
		this.howl.on('stop', destroy);
		this.howl.on('end', destroy);
	}
	loadHowler() {
		return new Promise<void>((resolve, reject) => {
			if (!this.howl) {
				return reject('Howler does not exist!');
			}
			this.howl.load();
			// Enabling stereo takes up to a minute to load it has to be enabled here
			this.howl.pos(0, 0, 0);
			this.howl.on('load', () => {
				this._percentage = 100;
				this._status = 'Loaded';
				resolve();
			});
			this.howl.on('loaderror', (id, error) => {
				DEVELOPMENT && console.error(error, id);
				this._status = 'Failed';
				reject(error);
			});
		});
	}
	playUI(soundFile: Playable) {
		const id = this.playFile(soundFile);
		if (!id)
			return false;
		const audio: UIAudioLocation = {
			audioId: id,
			type: AudioType.UI,
			volume: this._uiVolume / 100,
		};
		DEVELOPMENT && this.debugWrite(audio, soundFile);
		//this.howl!.volume(audio.volume * this._volume, id);
		this.playing.push(audio);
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
		this.howl!.volume(audio.volume * this._volume, id);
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
		this.entityAudio.push(audio);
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
		this.posAudio.push(audio);
		return id;
	}
	isPlaying(trackId: number) {
		if (!this.howl)
			return false;
		return this.howl.playing(trackId);
	}
	isPlayingAny() {
		return !!(this._volume && this.playing.length);
	}
	update() {
		if (!this.howl)
			return;

		const toRemove: EntityAudioLocation[] = [];
		for (const entity of this.entityAudio) {
			if (this.game.__map.__entitiesById.has(entity.entityId)) {
				this.updateEntityTrack(entity);
			} else {
				toRemove.push(entity);
			}
		}
		for (const entity of this.posAudio) {
			this.updatePositionalAudio(entity);
		}
		for (const item of toRemove) {
			this.howl.stop(item.audioId);
			removeItem(this.entityAudio, item);
		}
	}
	private playFile(soundFile: Playable) {
		if (!this.howl || !soundFile)
			return undefined;

		const id = this.howl.play(soundFile);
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
			this.howl!.stop(track.audioId);
		}
	}
	setUIVolume(volume: number) {
		const newVolume = volume / 100;
		this._uiVolume = newVolume;
		if (this._uiVolume) {
			this.init();
		}

		if (!this.howl)
			return;
	}
	getUIVolume() {
		return Math.round(this._uiVolume * 100);
	}
	setVolume(volume: number) {
		const newVolume = volume / 100;
		this._volume = newVolume;
		if (this._volume) {
			this.init();
		}

		if (!this.howl)
			return;
		this.howl.volume(this._volume);
		this.updateAllSounds();
	}
	getVolume() {
		if (!this.howl)
			return Math.round(this._volume * 100);
		return this.howl.volume();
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
		this.howl!.volume((1 - Math.abs(z)) * this._volume, audio.audioId);
		this.howl!.pos(x, y, this.z, audio.audioId);
		DEVELOPMENT && this.debugWrite(audio, `X:${x.toFixed(2)} Y:${y.toFixed(2)} Z:${z.toFixed(2)}`);
	}
	private updatePositionalAudio(audio: PositionAudioLocation) {
		const { x, y, z } = this.getStereoPoint(audio.audioPoint, audio.volume, audio.audioPoint.distance);
		this.howl!.volume((1 - Math.abs(z)) * this._volume, audio.audioId);
		this.howl!.pos(x, y, this.z, audio.audioId);
		DEVELOPMENT && this.debugWrite(audio, `X:${x.toFixed(2)} Y:${y.toFixed(2)} Z:${z.toFixed(2)}`);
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
		if (!this.howl)
			return;
		const currentVolume = this.howl.volume();
		for (const track of this.playing) {
			if (track.type !== AudioType.UI) {
				this.howl.volume(track.audioId, track.volume * currentVolume);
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
}
