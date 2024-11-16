import { ResetObject } from '../../common/utilClasses';
import { AudioCTX, LiveBufferSource } from './audioCTX';
import { SoundChannel } from './soundChannel';

export enum SoundEvent {
	Start,
	Stop,
	Resume,
	Paused,
	End,
}

export class PlayingSound<T = undefined> implements ResetObject<[string, [number, number]]> {
	private _started = 0;
	private chunk: [number, number] = [0, 0];
	private pausedAt?: number;

	private _playing = '';
	private _duration = 0;
	private _start = 0;
	private _x = 0;
	private _y = 0;
	private _z = 0;
	private _distance = 1;
	private _volume = 1;
	private _rate = 1;

	private _loop = false;

	private trackSoundNode: GainNode;
	private distanceSoundNode: GainNode;
	private panner: StereoPannerNode;
	private source: LiveBufferSource;
	public data?: T;

	constructor(audioContext: AudioCTX, soundChannel: SoundChannel<T>,
		private emitter: (self: PlayingSound<T>, event: SoundEvent) => void) {
		this.trackSoundNode = audioContext.createGain();
		this.distanceSoundNode = audioContext.createGain();
		this.panner = audioContext.audioContext.createStereoPanner();

		this.distanceSoundNode.connect(this.trackSoundNode);
		this.trackSoundNode.connect(this.panner);
		this.panner.connect(soundChannel.channelGain);

		this.source = audioContext.getBufferSource(this.distanceSoundNode, this.onEnd);
	}
	private onEnd = () => {
		if (this.pausedAt) {
			return;
		}
		if (this._loop) {
			this._started = 0;
			this.play();
			return;
		}
		this.source.stop();
		this.emitter(this, SoundEvent.End);
	};

	reset(sound: string, chunk: [number, number]) {
		//this.cleanBuffer();
		this._started = 0;
		this.pausedAt = undefined;
		this._playing = sound;
		this.chunk = chunk;
		this._rate = 1;
		this._loop = false;
		this.data = undefined;

		this._x = 0;
		this._y = 0;
		this._z = 0;

		this._distance = 1;
		this._volume = 1;
		this.trackSoundNode.gain.value = 1;
		this.distanceSoundNode.gain.value = 1;
		this.panner.pan.value = 0;

		// TODO reduce (/ 100) to reduce calculation
		this._start = this.chunk[0] / 1000;
		this._duration = (this.chunk[0] + this.chunk[1]) / 1000;
	}
	setLoop(value: boolean) {
		this._loop = value;
		return this._loop;
	}

	setVolume(value: number) {
		this._volume = value / 100;
		this.trackSoundNode.gain.value = this._volume;
		return this;
	}
	setDistance(value: number) {
		this._distance = value;
		this.distanceSoundNode.gain.value = this._distance;
		return this;
	}

	seek(value: number) {
		const seekTime = value / 1000;
		if (seekTime < 0 || seekTime > this._duration) {
			console.error('Seek value out of range');
			return this;
		}
		const offset = this._start + seekTime;
		this.source.stop();
		this.source.start(0, offset, this._duration - seekTime);
		this._started = Date.now() - (seekTime * 1000) / this._rate;
		this.pausedAt = undefined;
		this.emitter(this, SoundEvent.Resume);
		return this;
	}

	// it's getting overwritten
	pos(x: number) {
		this._x = x;
		this.panner.pan.value = x;
		return this;
	}
	pause() {
		if (!this.pausedAt && this.source.source) {
			this.pausedAt = Date.now();
			this.source.stop();
			this.emitter(this, SoundEvent.Paused);
		}
		return this;
	}
	setData(data: T) {
		this.data = data;
		return this;
	}
	setRate(rate: number) {
		if (this.source.source) {
			this.source.source.playbackRate.value = rate;
			this._rate = rate;
		}
		return this;
	}
	stop() {
		this._loop = false;
		this.pausedAt = undefined;
		this.source.stop();
		this.emitter(this, SoundEvent.Stop);
	}
	play() {

		const duration = this._duration - this._start;
		const start = this._start;
		if (this.pausedAt) {
			const newStart = this._start + (this.timestamp / 1000);
			const duration = this._duration - start;
			this.source.start(0, newStart, duration);
			this._started = this._started + this.pausedFor;
			this.pausedAt = undefined;
		} else if (this._started === 0) {
			this._started = Date.now();
			this.source.start(0, start, duration);
			this.emitter(this, SoundEvent.Start);
		}
		this.pos(this._x);
		return this;
	}
	private get pausedFor() {
		if (this.pausedAt) {
			const now = Date.now();
			return now - this.pausedAt;
		} else {
			return 0;
		}
	}
	get playing() {
		return this._playing;
	}
	get start() {
		return this._start;
	}
	get rate() {
		return this._rate;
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
	get distance() {
		return this._distance;
	}
	get volume() {
		return this._volume;
	}
	get loop() {
		return this._loop;
	}
	get timestamp() {
		const timestampWithRate = (Date.now() - this._started) * this._rate;
		if (this.pausedAt) {
			return timestampWithRate - this.pausedFor;
		} else {
			return timestampWithRate;
		}
	}
	get duration() {
		return this.chunk[1];
	}
}
