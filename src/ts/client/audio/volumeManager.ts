import { Subject } from 'rxjs';
import { AudioStereoMode, AudioOnFocusLoss, AudioSettings } from '../../common/interfaces/interfaces';
import { SettingsService } from '../../components/services/settingsService';
import { AudioChannelType } from '../interfaces';
import { clamp } from '../../common/utils';

interface OnVolumeChange {
	type: AudioChannelType | 'master';
	value: number;
	valueWithMaster: number;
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
	constructor(private settings: SettingsService) {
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
	}
	private emit(type: OnVolumeChange['type'], value: OnVolumeChange['value'],
		valueWithMaster: OnVolumeChange['valueWithMaster']) {
		this.onVolumeChanged.next({ type, value, valueWithMaster });
	}

	get master() {
		return Math.floor(this.audioSettings.master);
	}
	set master(value: number) {
		this.audioSettings.master = clamp(value, 0, 100);
		this.save();
		this.emit('master', this.audioSettings.master, this.audioSettings.master);
	}

	getVolume(type: AudioChannelType) {
		return Math.floor(this.audioSettings[type]);
	}
	setVolume(type: AudioChannelType, value: number) {
		this.audioSettings[type] = clamp(value, 0, 100);
		this.save();
		this.emit(type, this.getVolume(type), this.getVolumeWithMaster(type));
	}
	getVolumeWithMaster(type: AudioChannelType) {
		return Math.floor(this.getVolume(type) * (this.audioSettings.master / 100));
	}
	setStereoMode(value: AudioStereoMode) {
		this.audioSettings.stereoMode = value;
		this.save();
	}
	setFocusLoss(value: AudioOnFocusLoss) {
		this.audioSettings.onFocusLoss = value;
		this.save();
	}
	save() {
		this.settings.saveBrowserSettings();
	}
	get audioSettings() {
		return this.settings.browser.audio!;
	}
	toggleMute(type: OnVolumeChange['type']) {
		const current = this.audioSettings[type];
		if (current) {
			if (type === 'master') {
				this.master = 0;
			} else {
				this.setVolume(type, 0);
			}
		} else {
			const defaultSettings = getDefaultAudioSettings();
			if (type === 'master') {
				this.master = defaultSettings.music;
			} else {
				this.setVolume(type, defaultSettings[type]);
			}
		}
	}
}
