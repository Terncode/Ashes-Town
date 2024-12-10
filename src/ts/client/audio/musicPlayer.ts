import { SECOND } from '../../common/constants';
import { MusicSource } from '../../common/interfaces/interfaces';
import { getUrl } from '../rev';
import { isSupportedAudioFormat } from './supportedFormat';

interface AudioObj {
    audio: HTMLAudioElement;
    file: MusicSource;
	stopped: number;
}
export class MusicPlayer {
	private map = new Map<MusicSource, AudioObj>();
	private preferredFormat = ['webm', 'mp3'].find(format => isSupportedAudioFormat(format));
	private currentlyPlaying?: AudioObj;
	private _volume = 1;
	private muted = false;

	play(music: MusicSource) {
		let audioObj = this.map.get(music);
		this.stop();
		if (!audioObj && this.preferredFormat) {
			const url = getUrl(`music/${music}.${this.preferredFormat}`);
			audioObj = {
				audio: new Audio(url),
				file: music,
				stopped: Date.now(),
			};
			this.map.set(music, audioObj);
		}
		if (audioObj) {
			this.currentlyPlaying = audioObj;
			this.resume();
		}
		return audioObj;
	}
	getNextTimestamp(audioObj: AudioObj) {
		const elapsed = (Date.now() - audioObj.stopped);
		const currentTimeMs = audioObj.audio.currentTime * SECOND;
		const durationInMs = audioObj.audio.duration * SECOND;
		const newTimeStamp = currentTimeMs + elapsed;
		return newTimeStamp > durationInMs ? 0 : newTimeStamp / SECOND;
	}

	stop() {
		if (this.currentlyPlaying) {
			this.currentlyPlaying.stopped = Date.now();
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
		if (this.currentlyPlaying && !this.currentlyPlaying.audio.paused) {
			this.currentlyPlaying.audio.pause();
		}
	}
	get paused() {
		return this.currentlyPlaying && this.currentlyPlaying.audio.paused;
	}
	resume() {
		if (this.currentlyPlaying) {
			this.updateVolume();
			if (!document.body.contains(this.currentlyPlaying.audio)) {
				document.body.appendChild(this.currentlyPlaying.audio);
			}
			this.currentlyPlaying.audio.play();
			return true;
		}
		return false;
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
	getCache() {
		return Array.from(this.map).map(e => e[1]);
	}
	get playing() {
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
