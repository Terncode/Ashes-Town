import { MusicSource } from '../../common/interfaces/interfaces';
import { getUrl } from '../rev';
import { isSupportedAudioFormat } from './supportedFormat';

interface AudioObj {
    audio: HTMLAudioElement;
    file: string;
}
export class MusicPlayer {
	private map = new Map<MusicSource, AudioObj>();
	private preferredFormat = ['webm', 'mp3'].find(format => isSupportedAudioFormat(format));
	private currentlyPlaying?: AudioObj;
	private _volume = 1;
	private muted = false;

	play(music: MusicSource) {
		let audio = this.map.get(music);
		this.stop();
		if (!audio && this.preferredFormat) {
			const url = getUrl(`music/${music}.${this.preferredFormat}`);
			const aa = new Audio(url);
			audio = { audio: aa, file: music };
			this.map.set(music, audio);
		}
		if (audio) {
			this.currentlyPlaying = audio;
			this.resume();
		}
	}
	stop() {
		if (this.currentlyPlaying) {
			this.currentlyPlaying.audio.pause();
			if (document.body.contains(this.currentlyPlaying.audio)) {
				document.body.removeChild(this.currentlyPlaying.audio);
			}
			this.currentlyPlaying = undefined;
		}
	}
	get trackName() {
		return this.currentlyPlaying?.file;
	}
	pause() {
		if (this.currentlyPlaying) {
			this.currentlyPlaying.audio.pause();
		}
	}
	resume() {
		if (this.currentlyPlaying) {
			this.updateVolume();
			if (!document.body.contains(this.currentlyPlaying.audio)) {
				document.body.appendChild(this.currentlyPlaying.audio);
			}
			this.currentlyPlaying.audio.play();
		}
	}
	mute() {
		this.muted = true;
		this.updateVolume();
	}
	unmute() {
		this.muted = false;
		this.updateVolume();
	}
	private updateVolume() {
		if (this.currentlyPlaying) {
			if (this.muted) {
				this.currentlyPlaying.audio.volume = 0;
			} else {
				this.currentlyPlaying.audio.volume = this._volume;
			}
		}
	}
	playing() {
		return this.currentlyPlaying ? !this.currentlyPlaying.audio.paused : false;
	}

	set volume(value: number) {
		this._volume = value;
		if (this.currentlyPlaying) {
			this.updateVolume();
		}
	}

	get volume() {
		return this._volume;
	}
}
