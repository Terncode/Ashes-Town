import { Howl, SoundSpriteDefinitions } from 'howler';
import { Playable } from '../../../common/interfaces/interfaces';
import { SoundChannel } from './soundChannel';

export class PlayingSound<T = undefined> {
	protected id: number;
	protected destroyed = false;
	protected static END_EVENTS = ['stop', 'end'];
	protected _volume?: number;

	protected _x?: number;
	protected _y?: number;
	protected _z?: number;
	protected _loop?: boolean;
	protected _rate?: number;

	constructor(protected howl: Howl, public readonly soundChannel: SoundChannel<any>, public readonly soundFile: Playable, protected onDestroy: () => void, public data: T) {
		this.id = this.howl.play(soundFile);

		PlayingSound.END_EVENTS.forEach(event => {
			this.howl.on(event, this.onEnd);
		});
	}

	private destroy() {
		if (this.destroyed) return;
		this.onDestroy();
		PlayingSound.END_EVENTS.forEach(event => {
			this.howl.off(event, this.onEnd);
		});
		this.destroyed = true;
	}
	private onEnd = (id: number) => {
		if (id === this.id) {
			this.destroy();
		}
	};

	get timestamp() {
		return (this.howl.seek(this.id) * 1000);
	}

	get duration() {
		return this.howl.duration(this.id);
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

	updateVolume() {
		const v = (this._volume || 1) * this.soundChannel.volume;
		this.howl.volume(v, this.id);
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
	get loop() {
		return this._loop;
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
	pause() {
		this.howl.pause(this.id);
		return this;
	}
	play() {
		this.howl.play(this.id);
		return this;
	}
	stop() {
		this.howl.stop(this.id);
		return this;
	}
	get playing() {
		return this.howl.playing(this.id);
	}
}

export class PlayingSoundSprite<T = undefined> extends PlayingSound<T> {
	private sprite: [number, number] | [number, number, boolean];

	constructor(howl: Howl, sprites: SoundSpriteDefinitions, soundChannel: SoundChannel<T>, soundFile: Playable, onDestroy: () => void, data: T) {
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
}
