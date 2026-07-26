import { Component, ElementRef, HostListener, OnInit, OnDestroy, ViewChild } from "@angular/core";
import { audioFiles } from "../../../generated/audioFiles";
import { faHome, faSpinner } from "../../../client/icons";
import { MusicSource, Playable, Point } from "../../../common/interfaces/interfaces";
import { getLoadedFile, handleLoad } from "../../../client/gameFileLoader";
import { waitingForUserGesture } from "../../../client/audio/audioCTX";
import { ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { AudioEngine } from "../../../client/audio/audioEngine";
import { PlayingSound } from "../../../client/audio/playingSound";
import { throttle } from "lodash";
import { clamp, delay, formatDuration, point, random, stoppableIterator } from "../../../common/utils";
import { PonyTownGame } from "../../../client/game";
import { OnVolumeChange } from "../../../client/audio/volumeManager";

const STORAGE_KEY = '_TOOLS_AUDIO_SEARCH';
@Component({
	selector: 'tools-audio',
	templateUrl: 'tools-audio.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ToolsAudio implements OnInit, OnDestroy {
	private refreshInterval: any;
	private destroyed = false;
	readonly homeIcon = faHome;
	readonly spinnerIcon = faSpinner;
	@ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;
	audios = Object.entries(audioFiles.sprite);
	music = Object.values(audioFiles.music);
	filtered = this.audios;
	loading = true;
	awaitingUser = false;
	error = '';

	randomPitch = false;
	loop = false;

	_soundVolume = 100;
	_positionVolume = 100;
	private lastMouseDown?: Point;

	xy = point(0, 0);
	z = 0;
	pitch = 1;

	private cachedSounds: { name: string, sound: PlayingSound<any> }[] = [];
	private _search = localStorage.getItem(STORAGE_KEY) || '';
	audioEngine?: AudioEngine;
	constructor(private cdr: ChangeDetectorRef, 
		private ponyTownGame: PonyTownGame) {
		Object.entries(audioFiles.sprite);
	}
	ngOnInit()
	{
		this.updateSearch();
		//this.drawCanvas();
		handleLoad().then(async () => {
			const [buffer] = await getLoadedFile<string>('audio');
			if (buffer) {
				this.awaitingUser = await waitingForUserGesture()
				this.cdr.detectChanges();

				while (!this.ponyTownGame.audioEngine) {
					await delay(1);
				}
				this.audioEngine = this.ponyTownGame.audioEngine!;
				this.loading = false;
				this.cdr.detectChanges();
				
			} else {
				this.error = 'Unable to load';
				this.cdr.detectChanges();
			}
			if (this.destroyed) {
				return;
			}

			this.refreshInterval = setInterval(() => {
				this.cdr.detectChanges();
			})
		})
	}
	ngOnDestroy() {
		this.destroyed = true;
		clearInterval(this.refreshInterval);
	}
	drawCanvas() {
		const canvas = this.canvas.nativeElement;
		canvas.width = canvas.height = 200;
		canvas.style.width = canvas.style.height = `${canvas.width}px`;  
		const ctx = canvas.getContext('2d')!;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		// main: '#33d72f',
		// background: '#0f240e',
		// black: '#000000',
		// white: '#ffffff'
		ctx.fillStyle = '#0f240e';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.strokeStyle = '#33d72f';
		ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);

		ctx.beginPath();
		ctx.moveTo(canvas.width / 2, 0);
		ctx.lineTo(canvas.width / 2, canvas.height);
		ctx.moveTo(0, canvas.height / 2);
		ctx.lineTo(canvas.width, canvas.height / 2);
		ctx.stroke();

		ctx.beginPath();
		ctx.fillStyle = '#33d72f';
		const hw = canvas.width / 2;
		const hh = canvas.height / 2;
		ctx.arc(hw * (this.xy.x + 1), hh * (this.xy.y + 1), 6, 0, Math.PI * 2, true);
		ctx.fill();
	
		ctx.beginPath();
		ctx.arc(hw, hh, 50, 0, Math.PI * 2, true);
		ctx.stroke();
	}
	mouseDown(event: MouseEvent) {
		this.lastMouseDown = point(event.clientX, event.clientY)
		this.calcAndSet(event.clientX, event.clientY);
	}
	@HostListener('window:mousemove', ['$event'])
	mouseMove(event: MouseEvent) {
		if (this.lastMouseDown) {
			this.lastMouseDown.x = event.clientX;
			this.lastMouseDown.y = event.clientY;
			this.calcAndSet(event.clientX, event.clientY);
		}
	}
	calcAndSet(xx: number, yy: number) {
		const { x, y, width, height } = this.canvas.nativeElement.getBoundingClientRect();
		const xxx = xx - x;
		const yyy = yy - y;
		const a = this.convert((xxx / width * 2) - 1);
		const b = this.convert((yyy / height * 2) - 1);
		
		if (this.xy.x !== a || this.xy.y !== b) {
			this.xy.x = a;
			this.xy.y = b;
			this.drawCanvas();
			this.updatePlayingSounds();
		}
	}
	convert(a: number) {
		return clamp(Math.round(a * 100) / 100, -1, 1);
	}

	@HostListener('window:mouseup')
	mouseUp() {
		this.lastMouseDown = undefined;
	}
	set search(value: string) {
		localStorage.setItem(STORAGE_KEY, value);
		this._search = value;
		this.updateSearch();
	}
	get search() {
		return this._search;
	}
	set zInput(z: number) {
		z = this.convert(z);
		if (z !== this.z) {
			this.z = z;
			this.updatePlayingSounds();
		} else {
			this.z = z;
		}
	}
	get zInput() {
		return this.z;
	}

	c(c: number) {
		return formatDuration(c, true);
	}
	updateSearch = throttle(() => {
		this.filtered = this.audios.filter(e => e[0].includes(this._search));
	}, 200)
	percentage(sound: PlayingSound) {
		return Math.floor((sound.timestamp / sound.duration) * 100);
	}

	playAudio(playable: Playable) {
		const playing = this.audioEngine?.entities.prepare(playable, false);
		playing?.pos(this.z);
		if (this.randomPitch) {
			const pitch = random(0.75, 1.25);
			playing?.setRate(pitch);
		} else {
			playing?.setRate(this.pitch);
		}
		playing?.setVolume(this._soundVolume)
		playing?.setDistance(this._positionVolume)
		playing?.play();
	}
	get soundVolume() {
		return this._soundVolume;
	}
	set soundVolume(value: number) {
		this._soundVolume = value;
		this.getAllPlaying(sound => {
			sound.setVolume(value);
			return false;
		});
	}
	get positionVolume() {
		return this._positionVolume;
	}
	set positionVolume(value: number) {
		this.getAllPlaying(sound => {
			sound.setDistance(value);
			return false;
		});
	}
	stopAudio(sound: PlayingSound) {
		sound.stop();

	}
	getAllPlaying(cb: (channel: PlayingSound<any>) => boolean) {
		stoppableIterator([
			this.audioEngine!.ambient,
			this.audioEngine!.entities,
			this.audioEngine!.notification,
			this.audioEngine!.ui
		], channel => {
			stoppableIterator(channel.playing, cb);
			return false;
		})
	}
	updatePlayingSounds() {
		this.getAllPlaying((playing) => {
			playing.pos(this.z);
			return false;
		});
	}
	stopAll() {
		this.getAllPlaying((playing) => {
			playing.stop();
			return false;
		});
	}
	getPercentageValue(sound: PlayingSound) {
		return Math.round(sound.timestamp / sound.duration * 100);
	}
	get playingSounds() {
		if (this.audioEngine) {
			const channels = [
				{name: 'ambient', channel: this.audioEngine.ambient },
				{name: 'entities', channel: this.audioEngine.entities },
				{name: 'notification', channel: this.audioEngine.notification },
				{name: 'ui', channel: this.audioEngine.ui },
			];
			const sounds: {name: string, sound: PlayingSound<any> }[] = []
			for (const channel of channels) {
				for (const sound of channel.channel.playing) {
					sounds.push({ name: channel.name, sound });
				}
			}

			this.cachedSounds.length = sounds.length;
			for (let i = 0; i < sounds.length; i++) {
				if (!this.cachedSounds[i]) {
					this.cachedSounds[i] = sounds[i];
				} 
				if (this.cachedSounds[i].name !== sounds[i].name) {
					this.cachedSounds[i].name = sounds[i].name;
				}
				if (this.cachedSounds[i].sound !== sounds[i].sound) {
					this.cachedSounds[i].sound = sounds[i].sound;
				}
			}

			return this.cachedSounds;
		}
		return [];
	}
	getVolume(type: OnVolumeChange['type']) {
		return this.audioEngine?.volumeManager.getVolume(type)
	}
	setVolume(type: OnVolumeChange['type'], value: number) {
		this.audioEngine?.volumeManager.setVolume(type, value)
	}
	playMusic(source: MusicSource) {
		this.audioEngine?.music.play(source);
	}
}
