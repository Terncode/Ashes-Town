import { Playable } from '../../../common/interfaces/interfaces';
import { removeItem } from '../../../common/utils';
import { PlayingSound } from './playingSound';

export type PlayableSoundFactory<A, B = any> = (self: SoundChannel<A>, soundFile: Playable, data: A, onEnd: () => void) => PlayingSound<A> | (B extends PlayingSound<A> ? B : never);

export class SoundChannel<TBase> {
	private playableSoundFactory?: PlayableSoundFactory<TBase>;
	private _volume = 1;
	public playingSounds: PlayingSound<TBase>[] = [];

	get ready() {
		return !!this.playableSoundFactory;
	}

	setPlayableSoundFactory<T>(playableSoundFactory: PlayableSoundFactory<TBase, T> ) {
		this.playableSoundFactory = playableSoundFactory;
	}

	play<T extends TBase>(soundFile: Playable, data: T) {
		if (!this.playableSoundFactory)
			return undefined;

		const playingAudio = this.playableSoundFactory(this, soundFile, data as any, () => {
			removeItem(this.playingSounds, playingAudio);
		});
		this.playingSounds.push(playingAudio);
		return playingAudio;
	}
	get isPlayingAnything() {
		return this.playingSounds.length;
	}
	get volume() {
		return this._volume;
	}
	set volume(v: number) {
		this._volume = v / 100;
		for (const sound of this.playingSounds) {
			sound.updateVolume();
		}
	}
}
