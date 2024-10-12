import { StereoMode } from '../../common/interfaces/interfaces';
import { SettingsService } from '../../components/services/settingsService';
import { AudioEngine } from './audioEngine';

export class VolumeHandler {

	constructor(private audioEngine: AudioEngine, private settings: SettingsService) {
		if (!settings.browser.audio) {
			settings.browser.audio = {
				master: 100,
				ambient: 75,
				music: 50,
				ui: 75,
				notification: 75,
				environment: 50,
				stereoMode: StereoMode.OnPlayer,
			};
			settings.saveBrowserSettings();
		}
		this.updateAllVolumes();
	}
	updateAllVolumes() {
		this.setMusicVolume(this.getMusicVolume());
		this.setAmbientVolume(this.getAmbientVolume());
		this.setUIVolume(this.getUIVolume());
		this.setSpriteVolume(this.getSpriteVolume());
		this.setStereoMode(this.getStereoMode());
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
		this.audioEngine.audioMixer.musicPlayer.setVolume(this.getCalculatedValue(value));
		this.settings.saveBrowserSettings();
	}
	getMusicVolume() {
		return this.audio.music;
	}
	setAmbientVolume(value: number) {
		this.audio.ambient = value;
		this.audioEngine.audioMixer.ambientPlayer.setVolume(this.getCalculatedValue(value));
		this.settings.saveBrowserSettings();
	}
	getAmbientVolume() {
		return this.audio.ambient;
	}
	setUIVolume(value: number) {
		this.audio.ui = value;
		this.audioEngine.spritePlayer.channels.ui.volume = value;
		this.settings.saveBrowserSettings();
	}
	getUIVolume() {
		return this.audioEngine.spritePlayer.channels.ui.volume * 100;
	}
	setNotificationVolume(value: number) {
		this.audio.notification = value;
		this.audioEngine.spritePlayer.channels.notification.volume = value;
		this.settings.saveBrowserSettings();
	}
	getNotificationVolume() {
		return this.audioEngine.spritePlayer.channels.notification.volume * 100;
	}
	setSpriteVolume(value: number) {
		this.audio.environment = value;
		this.audioEngine.spritePlayer.channels.entity.volume = value;
		this.settings.saveBrowserSettings();
	}
	getSpriteVolume() {
		return this.audioEngine.spritePlayer.channels.entity.volume * 100;
	}
	getCalculatedValue(value: number) {
		return value * (this.getMasterVolume() / 100);
	}
	getStereoMode() {
		return this.audio.stereoMode;
	}
	setStereoMode(value: StereoMode) {
		this.audio.stereoMode = value;
		this.audioEngine.spritePlayer.setStereo(value);
		this.settings.saveBrowserSettings();
	}

	get audio() {
		return this.settings.browser.audio!;
	}
}
