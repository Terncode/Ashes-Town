import { Injectable } from '@angular/core';
import { Howl, Howler } from 'howler';
import { last } from 'lodash';
import { getUrl } from '../../client/rev';
import { Season, Holiday, MapType, Weather } from '../../common/interfaces/commonInterfaces';
import { sample } from '../../common/utils';

const cache = new Map<string, string>();
interface TrackDefinition {
	name: string;
	src: string;
	ex: string;
}

interface TrackBase {
	name: string;
}
interface TrackWithSrc extends TrackBase {
	src: string[];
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
		case MapType.Interior:
			return [
				'ranger',
				'traveler',
				'highpool',
				'guardian',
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
		case MapType.Interior:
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

function fadeOut(howl: Howl, id: number, volume: number) {
	howl.fade(volume, 0, 1000, id).once('fade', () => howl.pause(id).stop(id), id);
}

function fadeIn(howl: Howl, id: number, volume: number) {
	howl.fade(0, volume, 1000, id);
}

interface Instance {
	id: number;
	track: TrackBase;
	howl: Howl;
}

@Injectable({ providedIn: 'root' })
export class Audio {
	private _musicPlayer = new TrackPlayer(true);
	private _ambientPlayer = new TrackPlayer(false);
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
		this.players.forEach(p => p.playNext());
	}
	pauseAll() {
		this.players.forEach(p => p.pause());
	}
	destroy() {
		this.players.forEach(p => p.destroy());
	}
	get musicPlayer() {
		return this._musicPlayer;
	}
	get ambientPlayer() {
		return this._ambientPlayer;
	}

}

export class TrackPlayer {
	private volume = 0;
	private instance?: Instance;
	private tracks: TrackWithSrc[] = [];
	private preparing = false;
	private interrupted = false;
	private destroyed = false;
	constructor(private fade: boolean) {
		this.fade;
	}

	get trackName() {
		return this.instance && this.volume ? this.instance.track.name : '';
	}
	initTracks(tracks: string[]) {
		this.destroyInstance();
		this.tracks = tracks.map(name => ({ name, src: [getUrl(`music/${name}.webm`), getUrl(`music/${name}.mp3`)]}));
		this.destroyed = false;
		this.playNext();
	}
	private getRandomTrack() {
		if (this.instance) {
			const filtered = this.tracks.filter(e => e.name !== this.instance!.track.name);
			return sample(filtered) || this.tracks[0];
		}
		return sample(this.tracks);
	}
	playNext = async () => {
		const next = this.getRandomTrack();
		this.destroyInstance();
		if (this.preparing) {
			this.interrupted = true;
			return;
		}
		if (this.volume === 0)
			return;
		if (!this.tracks.length) return;

		if (next) {
			this.preparing = true;
			const src = await fetchTrack(next) || next.src;
			this.preparing = false;
			const howl = new Howl({
				src,
				loop: false,
				volume: this.volume,
				html5: true,
			});
			const trackBase: TrackBase = {
				name: next.name,
			};
			if (this.destroyed) {
				return;
			}

			if (this.interrupted) {
				this.interrupted = false;
				this.playNext();
				return;
			}
			howl.on('end', this.playNext);
			this.destroyInstance(true);
			const id = howl.play();
			this.instance = {
				id, track: trackBase, howl
			};
			howl.volume(0, id);
			fadeIn(howl, id, this.volume);
		}
	};
	pause() {
		if (this.instance) {
			if (this.instance.howl.playing(this.instance.id)) {
				this.instance.howl.pause(this.instance.id);
			}
		}
	}
	resume() {
		if (this.instance) {
			if (!this.instance.howl.playing(this.instance.id)) {
				this.instance.howl.play(this.instance.id);
			}
		} else {
			this.playNext();
		}
	}
	private destroyInstance(force = false) {
		if (this.instance) {
			if (force) {
				this.instance.howl.pause(this.instance.id).stop(this.instance.id);
				this.fadeOutTrack(this.instance);
			} else {
				this.fadeOutTrack(this.instance);
			}
			this.instance = undefined;
		}
	}
	destroy() {
		this.destroyInstance();
		this.tracks = [];
		this.destroyed = true;
	}
	private fadeOutTrack(instance: Instance) {
		if (instance.howl && instance.howl.playing()) {
			fadeOut(instance.howl, instance.id, this.volume);
		}
		instance.howl.off('end', this.playNext);
		setTimeout(() => {
			instance.howl.volume(0, instance.id);
			instance.howl.stop(instance.id);
		}, 1000);
	}
	setVolume(volume: number) {
		this.volume = volume / 100;
		if (this.volume === 0) {
			this.pause();
		} else {
			this.resume();
			if (this.instance) {
				this.instance.howl.volume(this.volume, this.instance.id);
			}
		}
	}
}

async function fetchTrack(track: TrackWithSrc) {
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

function convertTrack(track: TrackWithSrc): TrackDefinition[] {
	return track.src.map(src => {
		const t: TrackDefinition = {
			name: track.name,
			ex: last(src.split('.'))!,
			src
		};
		return t;
	});
}
