import { Injectable } from '@angular/core';
import { Howl, Howler } from 'howler';
import { last, sample } from 'lodash';
import { Season, Holiday, MapType, Weather } from '../../common/interfaces';
import { getUrl } from '../../client/rev';

const cache = new Map<string, string>();
interface TrackDefinition {
	name: string;
	src: string;
	ex: string;
}

interface Track {
	name: string;
	src: string[];
	howl?: Howl;
}

function getMusicTracks(season: Season, holiday: Holiday, map: MapType, _weather: Weather) {
	switch (map) {
		case MapType.Island:
			return [
				'aethyion',
				'entropy',
			];
		case MapType.House:
			return [
				'atom-bomb-baby',
				'civilization',
				'crazy-he-callsme',
				'easyliving',
				'bigiron',
				'happytimes',
				'its-all-over',
				'maybe',
				'orange-colored-sky',
				'right-behind-you-baby',
				'rocket69',
				'end-of-the-world',
				'world-on-fire',
			];
		case MapType.Cave:
			return [
				'cave-cochise',
				'cave-maze',
				'cave-ranger',
				'cave-tunnel',
			];
		case MapType.Stable:
			return [
				...(holiday === Holiday.Christmas ? [
					'reachingout',
				] : []),
			];

		case MapType.Sewers:
			return [
				'sewers-watchout',
				'sewers-waterhazard',
			];
		case MapType.Saloon:
			return [
				'saloon-bitters',
				'saloon-honkytonkin',
				'saloon-dixie',
				'saloon-fivecardshuffle',
				...(season === Season.Winter ? [
					'nuclear-winter-wonderland',
				] : []),
				...(holiday === Holiday.Christmas ? [
					'jinglebelle-rock',
				] : []),
			];
		default:
			return [
				'ranger',
				'traveler',
				'wastelands',
				'highpool',
				'guardian',
				...(season !== Season.Winter ? [
					'shadows',
					'needles',
					'quartz',
				] : []),
				...(season === Season.Winter ? [
					'permafrost',
					'polarium',
				] : []),
				...(holiday === Holiday.Christmas ? [
					'nuclear-winter',
					'bittersweet-celebrations',
				] : []),
				...(holiday === Holiday.Halloween ? [
					'total-eclipse',
					'your-last-nightmare',
					'eternal',
				] : []),
			];
	}
}
function getAmbientTracks(_season: Season, __holiday: Holiday, map: MapType, weather: Weather) {
	switch (map) {
		case MapType.Island:
			return [
				...(weather === Weather.None ? [
					`main-ambience`,
				] : []),
				...(weather === Weather.Snow ? [
					`main-ambience`,
				] : []),
				...(weather === Weather.AutumnWind ? [
					'lightbreeze',
				] : []),
				...(weather === Weather.RadStorm ? [
					'radstorm',
				] : []),
				...(weather === Weather.Rain ? [
					'rain',
				] : []),
			];
		case MapType.House:
			return [
				`inside-ambience`,
			];

		case MapType.Cave:
			return [
				'cave-ambience',
			];
		case MapType.Stable:
			return [
				'stable-ambience',
			];
		case MapType.Sewers:
			return [
				'sewers-ambience',
				'sewers-ambience2',
			];
		case MapType.Saloon:
			return [
				...(weather !== Weather.Rain ? [
					'inside-ambience',
				] : []),
				...(weather === Weather.Rain ? [
					'muffled-rain',
				] : [])
			];
		default:
			return [
				...((weather === Weather.None || weather === Weather.Snow) ? [
					`main-ambience`,
				] : []),
				...(weather === Weather.AutumnWind ? [
					'lightbreeze',
				] : []),
				...(weather === Weather.Rain ? [
					'rain',
				] : []),
				...(weather === Weather.RadStorm ? [
					'radstorm',
				] : []),
			];
	}
}

const FADE_TRACKS = true;

function fadeOut(track: Track, id: number, volume: number) {
	const howl = track && track.howl;

	if (howl) {
		if (FADE_TRACKS) {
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

function fadeIn(track: Track, id: number, volume: number) {
	if (track && track.howl) {
		track.howl.fade(0, volume, 1000, id);
	}
}

interface Instance {
	id: number;
	track: Track;
}

@Injectable({ providedIn: 'root' })
export class Audio {
	private _musicPlayer = new TrackPlayer();
	private _ambientPlayer = new TrackPlayer();
	private players: TrackPlayer[] = [
		this._musicPlayer,
		this._ambientPlayer
	];

	initTracks(season: Season, holiday: Holiday, map: MapType, weather: Weather) {
		this.initMusicTrack(season, holiday, map, weather);
		this.initAmbientTrack(season, holiday, map, weather);
	}
	initMusicTrack(season: Season, holiday: Holiday, map: MapType, weather: Weather) {
		this._musicPlayer.initTracks(getMusicTracks(season, holiday, map, weather));
	}
	initAmbientTrack(season: Season, holiday: Holiday, map: MapType, weather: Weather) {
		this._ambientPlayer.initTracks(getAmbientTracks(season, holiday, map, weather));
	}
	playRandomTrackAll() {
		this.players.forEach(p => p.playRandomTrack());
	}
	playNextIfNotSameAll() {
		this.players.forEach(p => p.playNextIfNotSame());
	}
	touchAll() {
		this.players.forEach(p => p.touch());
	}
	stopAll() {
		this.players.forEach(p => p.stop());
	}
	playOrSwitchToRandomTrackAll() {
		this.players.forEach(p => p.playOrSwitchToRandomTrack());
	}
	get musicPlayer() {
		return this._musicPlayer;
	}
	get ambientPlayer() {
		return this._ambientPlayer;
	}

}

export class TrackPlayer {
	private tracks: Track[] = [];
	private volume = 0;
	private playing = false;
	private stopped: Instance[] = [];
	private instance?: Instance;
	private preparing = false;
	private initialized = false;
	get trackName() {
		return this.instance && this.volume ? this.instance.track.name : '';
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
		this.stopInstance(this.instance);
		this.instance = undefined;
		this.initialized = true;
		if (this.tracks.length === 0) {
			this.playing = false;
		}
	}
	setVolume(volume: number) {
		this.volume = volume / 100;
		if (this.playing) {
			if (this.instance) {
				this.setInstanceVolume(this.instance, this.volume);
			} else if (this.volume) {
				this.playRandomTrack();
			}
		}
	}
	play() {
		if (!this.initialized) return;
		if (!this.tracks.length) return;
		try {
			if (!this.playing) {
				this.playing = true;

				if (this.volume) {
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
		if (!this.initialized) return;
		if (FADE_TRACKS) {
			if (this.playing && this.volume) {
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
		if (!this.initialized) return;
		if (!this.instance || !this.instance.track.howl!.playing(this.instance.id)) {
			this.playRandomTrack();
		}
	}
	touch() {
		this.stopInstances();
		this.setInstanceVolume(this.instance, this.volume);
	}
	private async switchToTrack(track: Track) {
		if (this.instance && this.instance.track === track) {
			return false;
		} else {
			if (this.instance) {
				fadeOut(this.instance.track, this.instance.id, 0);
				this.instance = undefined;
			}
			this.instance = await this.playTrack(track);
			return true;
		}
	}
	playNextIfNotSame() {
		if (!this.initialized) return;
		if (!this.tracks.length) return;
		if (!this.volume) {
			this.prepareNext();
			return;
		}
		const instance = this.instance;
		if (instance && this.tracks.find(t => areTracksEqual(t, instance.track))) {
			return;
		}
		if (this.tracks.length > 1) {
			while (!this.switchToTrack(sample(this.tracks)!))
				;
		}
		this.playing = true;
	}
	playRandomTrack() {
		if (!this.initialized) return;
		if (!this.tracks.length) return;
		if (this.preparing) return;
		if (!this.volume) {
			this.prepareNext();
			return;
		}
		if (this.tracks.length > 1) {
			while (!this.switchToTrack(sample(this.tracks.filter(e => e.name !== this.instance?.track.name))!))
				;
		}
	}
	private prepareNext() {
		if (this.preparing) {
			this.stopInstance(this.instance);
			const track = sample(this.tracks)!;
			this.prepareTrack(track);
		}
	}
	private async playTrack(track: Track): Promise<Instance | undefined> {
		if (this.preparing)
			return;
		await this.prepareTrack(track);
		const id = track.howl!.play();
		fadeIn(track, id, this.volume);
		return { id, track };
	}
	private resumeInstance({ track, id }: Instance) {
		track.howl!.play(id);
		fadeIn(track, id, this.volume);
	}
	private stopInstance(instance: Instance | undefined) {
		if (instance) {
			this.stopped.push(instance);
		}

		this.stopInstances();
	}
	private stopInstances() {
		this.stopped.forEach(({ track, id }) => fadeOut(track, id, this.volume));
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
	private async prepareTrack(track: Track) {
		if (!track.howl) {
			this.preparing = true;
			const src = await fetchTrack(track) || track.src;
			this.preparing = false;

			track.howl = new Howl({
				src,
				loop: false,
				volume: this.volume,
				html5: true,
			});

			track.howl.on('end', () => {
				if (this.instance?.track.howl === track.howl) {
					this.onEnd();
				}
			});
		}
	}

	private onEnd() {
		if (this.volume && this.playing) {
			this.playRandomTrack();
		} else {
			this.stopInstance(this.instance);
		}
	}
}

function areTracksEqual(track: Track, compare: Track) {
	return track.name === compare.name && track.src.includes(compare.src[0]);
}

async function fetchTrack(track: Track) {
	const tracks = convertTrack(track);
	for (const track of tracks) {
		if (Howler.codecs(track.ex)) {
			return loadWithForcedCached(track);
		}
	}
	return undefined;
}


async function loadWithForcedCached(track: TrackDefinition) {
	const existing = cache.get(track.src);
	if (existing) {
		return existing;
	}
	const res = await fetch(track.src, {
		cache: 'force-cache'
	});
	const blob = await res.blob();
	const url = URL.createObjectURL(blob);
	cache.set(track.src, url);
	return url;
}

function convertTrack(track: Track): TrackDefinition[] {
	return track.src.map(src => {
		const t: TrackDefinition = {
			name: track.name,
			ex: last(src.split('.'))!,
			src
		};
		return t;
	});
}
