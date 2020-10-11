import { Injectable } from '@angular/core';
import { Howl } from 'howler';
import { random, sample } from 'lodash';
import { Season, Holiday, MapType, Weather } from '../../common/interfaces';
import { getUrl } from '../../client/rev';

interface Track {
	name: string;
	src: string[];
	howl?: Howl;
}

function getMusicTracks(season: Season, holiday: Holiday, map: MapType, _weather: Weather) {
	switch (map) {
		case MapType.Island:
			return [
				/*...(weather === Weather.RadStorm ? [
					'radstorm',
				] : []),
				...(weather === Weather.Rain ? [
					'rain',
				] : []),
				...(weather === Weather.None ? [*/
					...(season !== Season.Winter ? [
						'brotherhood',
						'desert',
					] : []),
					...(season === Season.Winter ? [
						'trees-winter',
						'reindeer-winter',
					] : []),
				/*] : []),*/
			];
		case MapType.House:
			return [
				'atombombbaby',
				'camels',
				'civilization',
				'crazygal',
				'crazyhecallsme',
				'easyliving',
				'freedomorpower',
				'bigiron',
				'government',
				'grandmaplaysthenumbers',
				'happytimes',
				'itsalloverbutthecrying',
				'maybe',
				'onemoretomorrow',
				'orangecoloredsky',
				'rightbehindyoubaby',
				'rocket69',
				'theendoftheworld',
				'vims',
				'worldonfire',
			];
		case MapType.Cave:
			return [
				'cave-cochise',
				'cave-maze',
				'cave-ranger',
				'cave-tunnel',
			];
		case MapType.Stable:
			return [];
			/*return [
				'stable-ambient',
			];
		case MapType.Sewers:
			return [
				'sewers-ambiance',
			];*/
		case MapType.Saloon:
			return [
				.../*(weather === Weather.Rain ? [
					'muffled-rain',
				] : []),
				...(weather !== Weather.Rain ? */[
					'saloon-bitters',
					'saloon-honkytonkin',
				]/* : [])*/,
			];
		default:
			return [
				//...(weather === Weather.None ? [
					'yettobenamed',
					'wastelands',
					...(holiday === Holiday.None ? [
						'guardian',
						'highpool',
						'needles',
						'quartz',
						'shadows',
					] : []),
					...(holiday === Holiday.Christmas ? [
						'xmas-countdown',
						'xmas-reachingout',
						'xmas-winterland',
						'xmas-opportunity',
						'xmas-treat',
					] : []),
					...(holiday === Holiday.Halloween ? [
						'ghost',
						'yourlastnightmare',
					] : []),
				//] : []),
				/*...(weather === Weather.Rain ? [
					'wastelands',
				] : []),
				...(weather === Weather.RadStorm ? [
					'radstorm',
				] : []),*/
			];
	}
}
function getAmbientTracks(_season: Season, __holiday: Holiday, map: MapType, weather: Weather) {
	switch (map) {
		case MapType.Island:
			return [
				...(weather === Weather.AutumnWind ? [
					'lightbreeze',
					'lightbreeze',
				] : []),
				...(weather === Weather.RadStorm ? [
					'radstorm',
					'radstorm',
				] : []),
				...(weather === Weather.Rain ? [
					'rain',
					'rain',
				] : []),
			];
		case MapType.House:

		case MapType.Cave:
			return [
				'cave-tunnel',
				'cave-tunnel',
			];
		case MapType.Stable:
			return [
				'stable-ambient',
				'stable-ambient',
			];
		case MapType.Sewers:
			return [
				'sewers-ambiance',
				'sewers-ambiance',
			];
		case MapType.Saloon:
			return [
				...(weather === Weather.Rain ? [
					'muffled-rain',
					'muffled-rain',
				] : [])
			];
		default:
			return [
				...(weather === Weather.AutumnWind ? [
					'lightbreeze',
					'lightbreeze',
				] : []),
				...(weather === Weather.Rain ? [
					'rain',
					'rain',
				] : []),
				...(weather === Weather.RadStorm ? [
					'radstorm',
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

		// Make new tracks more frequent
		// const duplicateTracks = tracks.filter(t => t === 'ghost' || t === 'pumpkin');
		// tracks.push(...duplicateTracks);
		// tracks.push(...duplicateTracks);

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
	private loops = 0;
	private playing = false;
	private stopped: Instance[] = [];
	private instance?: Instance;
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
		if (this.tracks.length === 0) {
			this.stopInstance(this.instance);
			this.instance = undefined;
		}
		this.loops = 0;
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
		if (!this.instance || !this.instance.track.howl!.playing(this.instance.id)) {
			this.playRandomTrack();
		}
	}
	touch() {
		this.stopInstances();
		this.setInstanceVolume(this.instance, this.volume);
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
		if (!this.volume) {
			this.prepareAndPause();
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
		this.setLoops();
	}
	playRandomTrack() {
		if (!this.tracks.length) return;
		if (!this.volume) {
			this.prepareAndPause();
			return;
		}
		if (this.tracks.length > 1) {
			while (!this.switchToTrack(sample(this.tracks)!))
			;
		}
		this.setLoops();
	}
	private prepareAndPause() {
		this.stopInstance(this.instance);
		const track = sample(this.tracks)!;
		this.prepareTrack(track);
		const id = track.howl!.play();
		track.howl!.pause();
		this.instance = {id, track};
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
	private prepareTrack(track: Track) {
		if (!track.howl) {
			track.howl = new Howl({
				src: track.src,
				loop: true,
				volume: this.volume,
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

			if (this.volume && this.playing) {
				this.playRandomTrack();
			} else {
				this.stopInstance(this.instance);
			}
		}
	}
}

function areTracksEqual(track: Track, compare: Track) {
	return track.name === compare.name && track.src.includes(compare.src[0]);
}
