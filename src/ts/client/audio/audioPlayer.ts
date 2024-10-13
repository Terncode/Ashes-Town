import { Howl } from 'howler';
import { getUrl } from '../rev';

export interface Track {
	name: string;
	src: string[];
	howlData?:  {
		howl: Howl;
		id: number;
	};
}

export class AudioPlayer {
	protected _volume = 1;
	protected playIndex = 0;
	protected tracks: Track[] = [];
	protected instance?: Track;
	protected canPlay = false;
	constructor(private fade: boolean) {}
	play() {
		if (!this.tracks.length) return;
		if (!this.canPlay) return;
		if (this._volume) {
			if (this.instance) {
				this.playTrack(this.instance);
			} else {
				this.playNext();
			}
		}
	}
	pause() {
		if (this.instance) {
			const howlData = this.instance.howlData!;
			if (howlData.howl.playing(howlData.id)) {
				this.fadeOut(this.instance, false);
			}
		}
	}
	setTracks(tracks: string[]) {
		const mappedTracks  = tracks.map(name => ({ name, src: [getUrl(`music/${name}.webm`), getUrl(`music/${name}.mp3`)]}));
		if (mappedTracks.length === 0) {
			this.tracks = [];
			return this.stopInstance();
		}
		let shouldPlay = false;
		if (this.instance) {
			const foundTrack = this.tracks.find(t => this.instance!.name === t.name);
			if (foundTrack) {
				const existing = mappedTracks.find(e => foundTrack.name === e.name);
				if (existing) {
					const index = mappedTracks.indexOf(existing);
					mappedTracks[index] = existing;
				} else {
					this.stopInstance();
					shouldPlay = true;
				}
			} else {
				this.stopInstance();
				shouldPlay = true;
			}
		} else {
			this.stopInstance();
			shouldPlay = true;
		}
		this.tracks = mappedTracks;
		this.shuffleTracks();
		if (shouldPlay && this.canPlay) {
			this.play();
		}
	}

	getVolume() {
		return this._volume;
	}
	setVolume(volume: number) {
		this._volume = volume / 100;
		if (volume) {
			if (this.instance) {
				this.instance.howlData!.howl.play(this.instance.howlData!.id);
				this.instance.howlData!.howl.volume(this._volume, this.instance.howlData!.id);
			} else {
				this.play();
			}
		} else {
			if (this.instance) {
				const howlData = this.instance.howlData!;
				if (howlData.howl.playing(howlData.id)) {
					howlData.howl.pause(howlData.id);
				}
			}
		}
	}
	stop = () => {
		this.stopInstance();
	};
	setCanPlay(value: boolean) {
		this.canPlay = value;
		if (!this.canPlay) {
			this.stopInstance();
		}
	}
	playNext(shuffleTracks = true) {
		this.playIndex = (++this.playIndex) % this.tracks.length;
		this.stopInstance();
		if (this.playIndex === 0 && shuffleTracks) {
			this.shuffleTracks();
		}
		this.playTrack(this.tracks[this.playIndex]);
	}
	playPrevious() {
		this.playIndex -= 1;
		if (this.playIndex < 0) {
			this.playIndex = this.tracks.length - 1;
		}
		this.playTrack(this.tracks[this.playIndex]);
	}
	get trackName() {
		return (this._volume && this.instance && this.instance.name) || '';
	}
	private stopInstance() {
		if (this.instance) {
			if (this.tracks.length === 1 && !this.fade) {
				const data = this.instance.howlData!;
				data.howl.pause(data.id);
				data.howl.stop(data.id);
			} else {
				this.fadeOut(this.instance);
			}
			this.instance = undefined;
		}
	}
	private playTrack(track: Track) {
		if (!track.howlData) {
			this.stopInstance();
			const howl = new Howl({
				src: track.src,
				volume: this._volume,
				html5: !this.isSupportedWebAudio(),
			});
			const id = howl.play();
			howl.on('end', () => this.playNext());
			track.howlData = { howl, id };
			this.fadeIn(track);
		} else {
			if (this.instance !== track) {
				this.stopInstance();
			}
			if (!track.howlData.howl.playing(track.howlData.id)) {
				this.fadeIn(track);
				track.howlData.howl.play(track.howlData.id);
			}
			track.howlData.howl.volume(this._volume);
		}
		this.instance = track;
	}
	private shuffleTracks() {
		const first = this.tracks[0];
		this.tracks.sort(() => 0.5 - Math.random());
		if (first === this.tracks[0]) {
			this.tracks.shift();
			this.tracks.push(first);
		}
		this.playIndex = 0;
	}
	private fadeIn(track: Track) {
		const howlData = track.howlData!;
		const howl = howlData.howl;
		const id = howlData.id;
		if (howl) {
			howl.fade(0, this._volume, 1000, id);
		}
	}
	private fadeOut(track: Track, stop = true) {
		const howlData = track.howlData!;
		const howl = howlData.howl;
		const id = howlData.id;
		howl
			.fade(this._volume, 0, 1000)
			.once('fade', () => {
				howl.pause(id);
				if (stop) {
					howl.stop(id);
				}
			}, id);
	}
	private isSupportedWebAudio() {
		return 'Audio' in window;
	}
	isPlaying() {
		return !!(this.instance && this._volume);
	}
}
