import { random, sample } from 'lodash';
import { MapType } from '../../common/interfaces';
import { getUrl } from '../rev';
import { Howl } from 'howler';

interface Track {
	name: string;
	src: string[];
	howl?: Howl;
}

interface Instance {
	id: number;
	track: Track;
}


export class TrackPlayer {
	private _volume = 1;
	private tracks: Track[] = [];
	private loops = 0;
	private playing = false;
	private stopped: Instance[] = [];
	private instance?: Instance;

	constructor(private faceTracks: boolean) {}

	get trackName() {
		return this.instance && this._volume ? this.instance.track.name : '';
	}
	initTracks(tracks: string[]) {
		if (tracks.length === 1) {
			tracks.push(tracks[0]);
		}
		// Make new tracks more frequent
		// const duplicateTracks = tracks.filter(t => t === 'ghost' || t === 'pumpkin');
		// tracks.push(...duplicateTracks);
		// tracks.push(...duplicateTracks);
		this.tracks = tracks.map(name => ({ name, src: [getUrl(`music/${name}.webm`), getUrl(`music/${name}.mp3`)]}));
		if (this.tracks.length === 0) {
			this.stopInstance(this.instance);
			this.instance = undefined;
			this.playing = false;
		}
		this.loops = 0;
	}
	setVolume(volume: number) {
		this._volume = volume / 100;

		if (this.playing) {
			if (this.instance) {
				this.setInstanceVolume(this.instance, this._volume);
			} else if (this._volume) {
				this.playRandomTrack();
			}
		}
	}
	getVolume() {
		return this._volume;
	}

	play() {
		if (!this.tracks.length) return;
		try {
			if (!this.playing) {
				this.playing = true;

				if (this._volume) {
					if (this.instance) {
						this.resumeInstance(this.instance);
					} else {
						this.playRandomTrack();
					}
				}
			}
		} catch (e) {
			console.error(e);
		}
	}
	playOrSwitchToRandomTrack() {
		if (this.faceTracks) {
			if (this.playing && this._volume) {
				this.playRandomTrack();
			} else {
				this.play();
			}
		} else {
			this.play();
		}
	}
	stop() {
		if (this.playing) {
			this.playing = false;
			this.stopInstance(this.instance);
		}
	}
	forcePlay() {
		if (!this.instance || !this.instance.track.howl!.playing(this.instance.id)) {
			this.playRandomTrack();
		}
	}
	touch() {
		this.stopInstances();
		this.setInstanceVolume(this.instance, this._volume);
	}
	private switchToTrack(track: Track) {
		if (this.instance && this.instance.track === track) {
			return false;
		} else {
			this.stopInstance(this.instance);
			this.instance = this.playTrack(track);
			return true;
		}
	}
	playNextIfNotSame() {
		if (!this.tracks.length) return;
		if (!this._volume) {
			this.prepareNext();
			return;
		}
		const instance = this.instance;
		if (instance && this.tracks.find(t => this.areTracksEqual(t, instance.track))) {
			return;
		}
		if (this.tracks.length > 1) {
			while (!this.switchToTrack(sample(this.tracks)!))
			;
		}
		this.playing = true;
		this.setLoops();
	}
	playRandomTrack() {
		if (!this.tracks.length) return;
		if (!this._volume) {
			this.prepareNext();
			return;
		}
		if (this.tracks.length > 1) {
			while (!this.switchToTrack(sample(this.tracks)!))
			;
		}
		this.setLoops();
	}
	private prepareNext() {
		this.stopInstance(this.instance);
		const track = sample(this.tracks)!;
		this.prepareTrack(track);
	}


	private setLoops() {
		if (MapType.House || MapType.Saloon) {
			this.loops = 0;
		} else {
			this.loops = random(1, 3);
		}
	}

	private playTrack(track: Track): Instance {
		this.prepareTrack(track);
		const id = track.howl!.play();
		this.fadeIn(track, id, this._volume);
		return { id, track };
	}
	private resumeInstance({ track, id }: Instance) {
		track.howl!.play(id);
		this.fadeIn(track, id, this._volume);
	}
	private stopInstance(instance: Instance | undefined) {
		if (instance) {
			this.stopped.push(instance);
		}

		this.stopInstances();
	}
	private stopInstances() {
		this.stopped.forEach(({ track, id }) => this.fadeOut(track, id, this._volume));
		this.stopped = this.stopped.filter(({ track, id }) => track.howl!.playing(id));
	}
	private setInstanceVolume(instance: Instance | undefined, volume: number) {
		if (instance) {
			const howl = instance.track.howl!;
			howl.volume(volume, instance.id);

			if (volume && !howl.playing(instance.id)) {
				howl.play(instance.id);
			} else if (!volume && howl.playing(instance.id)) {
				howl.pause(instance.id);
			}
		}
	}
	private prepareTrack(track: Track) {
		if (!track.howl) {
			track.howl = new Howl({
				src: track.src,
				loop: true,
				volume: this._volume,
				html5: true,
			});

			track.howl.on('end', id => this.onEnd(id));
		}
	}
	private handlingOnEnd = 0;
	private handlingOnEndAt = 0;
	private onEnd(id: number) {
		if (
			this.instance && this.instance.id === id && --this.loops < 0 &&
			(this.handlingOnEnd !== id || this.handlingOnEndAt < performance.now())
		) {
			this.handlingOnEnd = id;
			this.handlingOnEndAt = performance.now() + 500;

			if (this._volume && this.playing) {
				this.playRandomTrack();
			} else {
				this.stopInstance(this.instance);
			}
		}
	}
	private areTracksEqual(track: Track, compare: Track) {
		return track.name === compare.name && track.src.includes(compare.src[0]);
	}

	private fadeIn(track: Track, id: number, volume: number) {
		if (track && track.howl) {
			track.howl.fade(0, volume, 1000, id);
		}
	}

	private fadeOut(track: Track, id: number, volume: number) {
		const howl = track && track.howl;

		if (howl) {
			if (this.faceTracks) {
				howl
					.fade(volume, 0, 1000, id)
					.once('fade', () => howl.pause(id).stop(id), id);
			} else {
				howl
					.volume(0, id)
					.pause(id)
					.stop(id);
			}
		}
	}
}
