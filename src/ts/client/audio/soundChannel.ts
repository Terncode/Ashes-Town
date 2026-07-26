import { AudioCTX } from './audioCTX';
import { PlayingSound, SoundEvent } from './playingSound';
import { Pool } from '../../common/utilClasses';
import { AudioSpriteDefinitions } from '../interfaces';
import { removeItemFast } from '../../common/utils';
import { AudioEngine } from './audioEngine';

export class SoundChannel<T = undefined> {
	private pool: Pool<PlayingSound<T>, [string, [number, number]]>;
	public readonly playing: PlayingSound<T>[] = [];
	channelGain: GainNode;
	private _volume = 1;
	private mutted = false;

	constructor(context: AudioCTX, poolLimit: number, private spriteDef: AudioSpriteDefinitions,
		audioEngine: AudioEngine) {
		this.channelGain = context.createGain();
		this.channelGain.gain.value = 1;
		this.channelGain.connect(audioEngine.masterGain);
		this.pool = new Pool(poolLimit, true, () => new PlayingSound(context, this, this.onEvent));
	}

	mute() {
		this.mutted = true;
		this.channelGain.gain.value = 0;
	}
	unmute() {
		this.mutted = false;
		this.channelGain.gain.value = this._volume;
	}
	set volume(volume: number) {
		this._volume = volume;
		if (!this.mutted) {
			this.channelGain.gain.value = this._volume;
		}
	}

	onEvent = (playingSound: PlayingSound<T>, event: SoundEvent) => {
		if (event === SoundEvent.End || event === SoundEvent.Stop) {
			removeItemFast(this.playing, playingSound);
			playingSound.data = undefined;
			this.pool.free(playingSound);
		}
	};

	prepare(sound: string, important = false): PlayingSound<T> | undefined {
		const chunk = this.spriteDef[sound];

		let soundObj = this.pool.get(sound, chunk);

		if (important && !soundObj && this.playing.length) {
			this.playing[0].stop();
			soundObj = this.pool.get(sound, chunk);
		}

		if (soundObj) {
			soundObj.play();
			this.playing.push(soundObj);
			return soundObj;
		}
		return undefined;
	}

}
