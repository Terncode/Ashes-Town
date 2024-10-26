import { Howl, SoundSpriteDefinitions } from 'howler';
import { Playable } from '../../../common/interfaces/interfaces';
import { SoundChannel } from './soundChannel';

export class PlayingSound<T = undefined> {
	protected id = -1;
	protected destroyed = false;
	protected static END_EVENTS = ['stop', 'end'];
	protected _volume?: number;
	public _trackVolume = 1;

	protected _x?: number;
	protected _y?: number;
	protected _z?: number;
	protected _v?: number;
	protected _loop?: boolean;
	protected _rate?: number;

	private _fading?: {
		from: number;
		to: number;
		duration: number;
		ends: number;
	};

	constructor(protected howl: Howl, public readonly soundChannel: SoundChannel<any>,
		public readonly soundFile: Playable, protected onDestroy: () => void, public data: T) {
		PlayingSound.END_EVENTS.forEach(event => {
			this.howl.on(event, this.onEnd);
		});
		this._trackVolume = (this._volume || 1) * this.soundChannel.volume;
	}

	private destroy() {
		if (this.destroyed) return;
		if (this.playing) {
			this.stop();
		}
		this.onDestroy();
		PlayingSound.END_EVENTS.forEach(event => {
			this.howl.off(event, this.onEnd, this.id);
		});
		this.howl.off('fade', this.onFade, this.id);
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

	private onEnd = (id: number) => {
		if (id === this.id) {
			if (!this.playing) {
				this.destroy();
			}
		}
	};
	get timestamp() {
		return (this.howl.seek() * 1000);
	}
	get duration() {
		return this.howl.duration() * 1000;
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
		const v = (this._volume || 1) * this.soundChannel.volume;
		this._trackVolume = v;

		const fading = this.fadingVolume();
		if (fading && this._fading) {
			const from = this._fading.from;
			const left = this._fading.duration - Date.now();
			this.howl.volume(fading, this.id);
			this.fade(fading, this._fading.to, left);
			this._fading.from = from; // restore
		} else {
			this.howl.volume(v * (this._v ?? 1), this.id);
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
			this.id = this.howl.play();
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
		return this.howl.volume();
	}
	set masterVolume(value: number) {
		this.howl.volume(value);
	}
}

export class PlayingSoundSprite<T = undefined> extends PlayingSound<T> {
	private sprite: [number, number] | [number, number, boolean];

	constructor(howl: Howl, sprites: SoundSpriteDefinitions, soundChannel: SoundChannel<T>,
		soundFile: Playable, onDestroy: () => void, data: T) {
		super(howl, soundChannel, soundFile, onDestroy, data);
		this.sprite = sprites[soundFile];
	}
	get timestamp() {
		return (this.howl.seek(this.id) * 1000) - this.sprite[0];
	}

	get duration() {
		const sprite = this.sprite;
		return sprite[1];
	}

	setTimestamp(seek: number) {
		this.howl.seek(seek / 1000, this.id);
		return this;
	}

	play() {
		if (this.id) {
			this.id = this.howl.play(this.soundFile);
		} else {
			this.howl.play(this.id);
		}
		return this;
	}
}
