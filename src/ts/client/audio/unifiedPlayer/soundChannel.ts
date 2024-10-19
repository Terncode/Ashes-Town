import { removeItem } from '../../../common/utils';
import { PlayingSound } from './playingSound';

export type PlayableSoundFactory<A, T, B = any> =
	(self: SoundChannel<A, B>, soundFile: T, data: A, onEnd: () => void) => PlayingSound<A> |
	(B extends PlayingSound<A> ? B : never);

export class SoundChannel<TBase, T = string> {
	private playableSoundFactory?: PlayableSoundFactory<TBase, T>;
	private _volume = 1;
	public playingSounds: PlayingSound<TBase>[] = [];

	get ready() {
		return !!this.playableSoundFactory;
	}

	setPlayableSoundFactory<D>(playableSoundFactory: PlayableSoundFactory<TBase, T, D>) {
		this.playableSoundFactory = playableSoundFactory;
	}

	play<D extends TBase>(soundFile: T, data: D): (undefined | PlayingSound<D> |
		(D extends PlayingSound<D> ? D : never)) {
		if (!this.playableSoundFactory)
			return undefined;

		const playingAudio = this.playableSoundFactory(this, soundFile as any, data as any, () => {
			removeItem(this.playingSounds, playingAudio);
		}).play();
		this.playingSounds.push(playingAudio);
		return playingAudio;
	}
	get isPlayingAnything() {
		return !!this.playingSounds.length;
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
