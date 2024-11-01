import { Howl, SoundSpriteDefinitions } from 'howler';
import { Playable } from '../../../common/interfaces/interfaces';
import { SoundChannel } from './soundChannel';

export class PlayingSound<T = undefined> {
	protected id = -1;
	protected destroyed = false;
	protected _volume?: number;
	public _trackVolume = 1;

	protected _x?: number;
	protected _y?: number;
	protected _z?: number;
	protected _v?: number;
	protected _loop?: boolean;
	protected _rate?: number;
	private lastSoundVolume = 0;

	soundFile?: Playable;
	data?: T;

	private _fading?: {
		from: number;
		to: number;
		duration: number;
		ends: number;
	};

	constructor(public readonly howl: Howl, public readonly soundChannel: SoundChannel<any>) {}

	reset(soundFile: Playable, data: T) {
		this.soundFile = soundFile;
		this.data = data;
		this.id = -1;

		this.id = -1;
		this.destroyed = false;
		this._volume = undefined;
		this._trackVolume = 1;

		this._x = undefined;
		this._y = undefined;
		this._z = undefined;
		this._v = undefined;
		this._loop = undefined;
		this._rate = undefined;
	}

	private destroy() {
		if (this.destroyed) return;
		if (this.playing) {
			this.stop();
		}
		this.destroyed = true;
	}

	private onFade = () => {
		if (this._fading?.to === 0) {
			if (!this.fadingVolume()) {
				this.stop();
			}
		}
	};

	protected addOnFade() {
		this.howl.on('fade', this.onFade, this.id);
	}

	onEnd = (id: number) => {
		if (id === this.id) {
			if (!this.playing) {
				this.destroy();
			}
		}
	};
	get timestamp() {
		return ((this.howl.seek() || 0) * 1000);
	}
	get duration() {
		return (this.howl.duration() || 0) * 1000;
	}
	setTimestamp(seek: number) {
		this.howl.seek(seek / 1000, this.id);
		return this;
	}
	get volume() {
		return this._volume ?? this.soundChannel.volume;
	}
	setVolume(volume: number) {
		this._volume = volume / 100;
		this.updateVolume();
		return this;
	}

	fadingVolume() {
		if (this._fading && this.isFadeActive()) {
			const left = this._fading.ends - Date.now();
			const percent = left / this._fading.duration;
			return Math.abs((this._fading.from + (this._fading.to - this._fading.from) * percent) - 1);
		}
		return undefined;
	}

	private updateVolume() {
		const v = (this._volume ?? 1) * this.soundChannel.volume;
		this._trackVolume = v;

		const fading = this.fadingVolume();
		if (fading && this._fading) {
			const from = this._fading.from;
			const left = this._fading.duration - Date.now();
			this.howl.volume(fading, this.id);
			this.fade(fading, this._fading.to, left);
			this._fading.from = from; // restore
		} else {
			const calc = v * (this._v ?? 1);
			if (this.lastSoundVolume !== calc) {
				this.howl.volume(calc, this.id);
				this.lastSoundVolume = calc;
			}
		}

		return this;
	}
	get x() {
		return this._x;
	}
	get y() {
		return this._y;
	}
	get z() {
		return this._z;
	}
	get v() {
		return this._v;
	}
	get loop() {
		return this._loop;
	}
	get trackVolume() {
		return this._trackVolume;
	}
	get fading() {
		return this._fading;
	}
	setLoop(loop: boolean) {
		this.howl.loop(loop, this.id);
		this._loop = loop;
		return this;
	}
	get rate() {
		return this._rate;
	}
	setRate(rate: number) {
		this.howl.rate(rate, this.id);
		this._rate = rate;
		return this;
	}
	setPos(x: number, y: number, z: number) {
		this._x = x;
		this._y = y;
		this._z = z;
		this.howl.pos(x, y, z, this.id);
		return this;
	}
	setPosV(v: number) {
		this._v = v;
		this.updateVolume();
	}
	fade(from: number, to: number, duration: number) {
		if (!this._fading) {
			this.addOnFade();
		}

		this._fading = {
			from: from, to: to,
			duration,
			ends: Date.now() + duration
		};

		this.howl.fade(from, to, duration, this.id);
		return this;
	}
	isFadeActive(now = Date.now()) {
		return this._fading ? this._fading.ends > now : false;
	}
	pause() {
		this.howl.pause(this.id);
		return this;
	}
	play() {
		if (this.id) {
			this.id = this.howl.play() || -1;
		} else {
			this.howl.play(this.id);
		}
		return this;
	}
	stop() {
		this.howl.stop(this.id);
		return this;
	}
	get playing() {
		return this.howl.playing(this.id);
	}

	get masterVolume() {
		return this.howl.volume() || 0;
	}
	set masterVolume(value: number) {
		this.howl.volume(value);
	}
}

export class PlayingSoundSprite<T = undefined> extends PlayingSound<T> {
	private sprite?: [number, number] | [number, number, boolean];
	constructor(private readonly sprites: SoundSpriteDefinitions, howl: Howl, soundChannel: SoundChannel<T>) {
		super(howl, soundChannel);
	}

	reset(soundFile: Playable, data: T) {
		super.reset(soundFile, data);
		this.sprite = this.sprites[soundFile];
	}

	get timestamp() {
		return ((this.howl.seek(this.id) || 0) * 1000) - (this.sprite ? this.sprite[0] : 0);
	}

	get duration() {
		const sprite = this.sprite;
		return sprite ? sprite[1] : 0;
	}

	setTimestamp(seek: number) {
		this.howl.seek(seek / 1000, this.id);
		return this;
	}

	play() {
		if (this.id) {
			this.id = this.howl.play(this.soundFile) || -1;
		} else {
			this.howl.play(this.id);
		}
		return this;
	}
}
