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

// NOTE: Never return empty array or array with only one track because the game will break!
function getTracks(season: Season, holiday: Holiday, map: MapType, weather: Weather) {
	switch (map) {
		case MapType.Island:
			return [
				...(weather === Weather.RadStorm ? [
					'radstorm',
					'radstorm',
				] : []),
				...(weather === Weather.Rain ? [
					'rain',
					'rain',
				] : []),
				...(weather === Weather.None ? [
					...(season !== Season.Winter ? [
						'brotherhood',
						'desert',
					] : []),
					...(season === Season.Winter ? [
						'trees-winter',
						'reindeer-winter',
					] : []),
				] : []),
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
				] : []),
				...(weather !== Weather.Rain ? [
					'saloon-bitters',
					'saloon-honkytonkin',
				] : []),
			];
		default:
			return [
				...(weather === Weather.None ? [
					'theme',
					'wanderer',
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
						'pumpkin',
					] : []),
				] : []),
				...(weather === Weather.Rain ? [
					'rain',
					'rain',
				] : []),
				...(weather === Weather.RadStorm ? [
					'radstorm',
					'radstorm',
				] : ['theme', 'wanderer', 'wastelands']),
			];
	}
}
const fallbackTracks = ['theme', 'wanderer', 'wastelands'];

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
	private tracks: Track[] = [];
	private volume = 0;
	private loops = 0;
	private playing = false;
	private stopped: Instance[] = [];
	private instance?: Instance;
	get trackName() {
		return this.instance && this.volume ? this.instance.track.name : '';
	}
	initTracks(season: Season, holiday: Holiday, map: MapType, weather: Weather) {
		const tracks = getTracks(season, holiday, map, weather);

		if (tracks.length <= 1) {
			DEVELOPMENT && console.error(new Error(`Not enough tracks to load!`));
			for (const track of fallbackTracks) {
				tracks.push(track);
			}
			return;
		}
		// Make new tracks more frequent
		// const duplicateTracks = tracks.filter(t => t === 'ghost' || t === 'pumpkin');
		// tracks.push(...duplicateTracks);
		// tracks.push(...duplicateTracks);

		this.tracks = tracks.map(name => ({ name, src: [getUrl(`music/${name}.webm`), getUrl(`music/${name}.mp3`)] }));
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
	playRandomTrack() {
		while (!this.switchToTrack(sample(this.tracks)!))
			;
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
