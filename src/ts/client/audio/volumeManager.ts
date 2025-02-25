import { Subject } from 'rxjs';
import { AudioEngine } from './audioEngine';
import { clamp } from 'lodash';
import { AudioSettings, AudioStereoMode, AudioOnFocusLoss } from '../../common/interfaces/interfaces';
import { SettingsService } from '../../components/services/settingsService';
import { AudioChannelType } from '../interfaces';

export interface OnVolumeChange {
	type: AudioChannelType | 'master';
	value: number;
	master: number;
}

export function getDefaultAudioSettings(): AudioSettings {
	return {
		master: 100,
		ambient: 75,
		music: 50,
		ui: 75,
		notification: 75,
		entities: 50,
		stereoMode: AudioStereoMode.OnCamera,
		onFocusLoss: AudioOnFocusLoss.MuteAllKeepNotificationsAndMusic
	};
}

export class VolumeManager {
	readonly onVolumeChanged = new Subject<OnVolumeChange>();
	private focusLoss = false;
	constructor(private settings: SettingsService, private audioEngine: AudioEngine) {
		if (settings.browser.audio) {
			settings.browser.audio.master = clamp(settings.browser.audio.master, 0, 100);
			settings.browser.audio.ambient = clamp(settings.browser.audio.ambient, 0, 100);
			settings.browser.audio.music = clamp(settings.browser.audio.music, 0, 100);
			settings.browser.audio.ui = clamp(settings.browser.audio.ui, 0, 100);
			settings.browser.audio.notification = clamp(settings.browser.audio.notification, 0, 100);
			settings.browser.audio.entities = clamp(settings.browser.audio.entities, 0, 100);
		} else {
			settings.browser.audio = getDefaultAudioSettings();
			settings.saveBrowserSettings();
		}
		this.syncGains();
	}
	syncGains() {
		if (this.focusLoss)
			return;

		const s = this.settings.browser.audio!;
		const ae = this.audioEngine;

		ae.masterGain.gain.value = VolumeManager.volumeToDecimal(s.master);

		ae.ui.volume = VolumeManager.volumeToDecimal(s.ui);
		ae.ambient.volume = VolumeManager.volumeToDecimal(s.ambient);
		ae.entities.volume = VolumeManager.volumeToDecimal(s.entities);
		ae.notification.volume = VolumeManager.volumeToDecimal(s.notification);
		ae.music.volume = VolumeManager.volumeToDecimal(s.music) * VolumeManager.volumeToDecimal(s.master);
	}

	private emit(
		type: OnVolumeChange['type'], value: OnVolumeChange['value'],
		master: OnVolumeChange['master']
	) {
		this.onVolumeChanged.next({ type, value, master });
	}
	setStereoMode(value: AudioStereoMode) {
		this.settings.browser.audio!.stereoMode = value;
		this.save();
	}
	setFocusLoss(value: AudioOnFocusLoss) {
		this.settings.browser.audio!.onFocusLoss = value;
		this.save();
	}
	save() {
		this.settings.saveBrowserSettings();
	}
	getVolume(type: OnVolumeChange['type']) {
		return this.settings.browser.audio![type];
	}
	setVolume(type: OnVolumeChange['type'], volume: number) {
		this.settings.browser.audio![type] = volume;
		this._setVolume(type, VolumeManager.volumeToDecimal(volume));
	}

	private _setVolume(type: OnVolumeChange['type'], value: number) {
		switch (type) {
			case 'master':
				this.audioEngine.masterGain.gain.value = value;
				this.audioEngine.music.volume = value * VolumeManager.volumeToDecimal(this.audioSettings.music);
				break;
			case 'ui':
				this.audioEngine.ui.volume = value;
				break;
			case 'ambient':
				this.audioEngine.ambient.volume = value;
				break;
			case 'entities':
				this.audioEngine.entities.volume = value;
				break;
			case 'notification':
				this.audioEngine.notification.volume = value;
				break;
			case 'music':
				this.audioEngine.music.volume = value * VolumeManager.volumeToDecimal(this.audioSettings.master);
				break;
		}
		this.emit(type, this.getVolume(type), this.getVolume('master'));
		this.save();
	}

	toggleMute(type: OnVolumeChange['type']) {
		const current = this.settings.browser.audio![type];
		if (current) {
			this._setVolume(type, 0);

		} else {
			const defaultSettings = getDefaultAudioSettings();
			this._setVolume(type, VolumeManager.volumeToDecimal(defaultSettings[type]));
		}
	}
	public static volumeToDecimal(volume: number) {
		return volume / 100;
	}
	get stereoMode() {
		return this.audioSettings.stereoMode ?? AudioStereoMode.None;
	}
	get onFocusLoss() {
		return this.audioSettings.onFocusLoss ?? AudioOnFocusLoss.None;
	}
	get audioSettings() {
		return this.settings.browser.audio!;
	}
}
