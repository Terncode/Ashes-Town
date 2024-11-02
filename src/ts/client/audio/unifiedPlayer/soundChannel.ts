import { removeItemFast } from '../../../common/utils';
import { PlayingSound } from './playingSound';

export type PlayableSoundFactory<A, T, B = any> =
	(soundFile: T, data: A) => PlayingSound<A> |
	(B extends PlayingSound<A> ? B : never);

export class SoundChannel<TBase, T = string> {
	private playableSoundFactory?: PlayableSoundFactory<TBase, T>;
	public playingSounds: PlayingSound<TBase>[] = [];
	public playingSoundsMap = new Map<number, PlayingSound<TBase>>();
	public readonly LIMIT = 20;

	private volumeGet = () => 1;
	private volumeSet: (value: number) => void = (_value: number) => undefined;

	get ready() {
		return !!this.playableSoundFactory;
	}

	mute = () => {};
	unmute = () => {};
	onEnd = (id: number) => {
		const ref = this.playingSoundsMap.get(id);
		if (ref) {
			ref.stop();
			this.playingSoundsMap.delete(id);
			removeItemFast(this.playingSounds, ref);
			return ref;
		}
		return undefined;
	};

	setPlayableSoundFactory<D>(playableSoundFactory: PlayableSoundFactory<TBase, T, D>) {
		this.playableSoundFactory = playableSoundFactory;
	}

	setMasterVolumeGetterSetter(get: () => number, set: (value: number) => void) {
		this.volumeGet = get;
		this.volumeSet = set;
	}
	setMuteUnmuteGetterSetter(mute: () => void, unmute: () => void) {
		this.mute = mute;
		this.unmute = unmute;
	}
	play<D extends TBase>(soundFile: T, data: D): (undefined | PlayingSound<D> |
		(D extends PlayingSound<D> ? D : never)) {
		if (!this.playableSoundFactory)
			return undefined;

		if (this.isOverTheLimit){
			return undefined;
		}

		const playingAudio = this.playableSoundFactory(soundFile as any, data as any)?.play();
		if (playingAudio) {
			this.playingSoundsMap.set(playingAudio.id, playingAudio);
			this.playingSounds.push(playingAudio);
		}
		return playingAudio;
	}
	get isOverTheLimit() {
		return this.playingSounds.length > this.LIMIT;
	}
	get isPlayingAnything() {
		return !!this.playingSounds.length;
	}
	get volume() {
		return this.volumeGet();
	}
	set volume(value: number) {
		this.volumeSet(value);
	}
}
