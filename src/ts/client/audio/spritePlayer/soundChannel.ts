import { Howl, SoundSpriteDefinitions } from 'howler';
import { Playable } from '../../../common/interfaces/interfaces';
import { removeItem } from '../../../common/utils';
import { PlayingSound } from './playingSound';

export class SoundChannel<TBase> {
	private howl?: Howl;
	private sprites?: SoundSpriteDefinitions;
	private _volume = 1;
	public playingSounds: PlayingSound<TBase>[] = [];

	get ready() {
		return !!this.howl;
	}

	setHowl(howl: Howl, sprites: SoundSpriteDefinitions) {
		this.howl = howl;
		this.sprites = sprites;
	}

	play<T extends TBase>(soundFile: Playable, volume = 100, rate = 1, data: T) {
		if (!this.howl || !this.sprites)
			return undefined;
		const playingAudio = new PlayingSound<T>(this.howl, this.sprites, this as any, soundFile, () => {
			removeItem(this.playingSounds, playingAudio);
		}, data as any).setVolume(volume).setRate(rate).play();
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
