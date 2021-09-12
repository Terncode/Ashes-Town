
import { SettingsService } from '../../components/services/settingsService';
import { AudioEngine } from './audioEngine';

export class VolumeHandler {

	constructor(private audioEngine: AudioEngine, private settings: SettingsService) {
		if (!settings.browser.audio) {
			settings.browser.audio = {
				master: 100,
				ambient: 75,
				music: 50,
				environment: 50,
			};
			settings.saveBrowserSettings();
		}

		this.updateAllVolumes();
	}

	updateAllVolumes() {
		this.setMusicVolume(this.getMusicVolume());
		this.setAmbientVolume(this.getAmbientVolume());
		this.setSpriteVolume(this.getSpriteVolume());
	}

	setMasterVolume(value: number) {
		this.audio!.master = value;
		this.updateAllVolumes();

		this.settings.saveBrowserSettings();
	}
	getMasterVolume() {
		return this.audio!.master;
	}

	setMusicVolume(value: number) {
		this.audio.music = value;
		this.audioEngine.soundMixer.musicPlayer.setVolume(this.getCalculatedValue(value));
		this.settings.saveBrowserSettings();
	}
	getMusicVolume() {
		return this.audio.music;
	}

	setAmbientVolume(value: number) {
		this.audio.ambient = value;
		this.audioEngine.soundMixer.ambientPlayer.setVolume(this.getCalculatedValue(value));
		this.settings.saveBrowserSettings();
	}
	getAmbientVolume() {
		return this.audio.ambient;
	}

	setSpriteVolume(value: number) {
		this.audio.environment = value;
		this.audioEngine.spritePlayer.setVolume(this.getCalculatedValue(value));
	}
	getSpriteVolume() {
		return this.audio.environment;
	}
	getCalculatedValue(value: number) {
		return value * (this.getMasterVolume() / 100);
	}

	get audio() {
		return this.settings.browser.audio!;
	}
}
