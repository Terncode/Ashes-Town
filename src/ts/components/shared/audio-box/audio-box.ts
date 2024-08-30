import { Component, ViewChild } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { Dropdown } from '../directives/dropdown';
import { faSearch, faVolumeOff, faVolumeUp, faVolumeDown, faStepForward } from '../../../client/icons';
import * as lang from '../../../client/localization/langSettingsBox';
import { definedLocalization } from '../../../client/gameUtils';

type VolumeControl = 'master' | 'music' | 'ambient' | 'entities' | 'ui';

@Component({
	selector: 'audio-box',
	templateUrl: 'audio-box.pug',
	styleUrls: ['audio-box.scss'],
})
export class AudioBox {
	readonly lang = lang;
	readonly searchIcon = faSearch;
	readonly forwardIcon = faStepForward;
	readonly volumeControls: ObservableVolumeControl[] = [
		new ObservableVolumeControl('master', lang.lMasterVolume,  () => this.vh.getMasterVolume(),  value => this.vh.setMasterVolume(value),
			() => !!this.audio.audioMixer.musicPlayer.isPlaying() || !!this.audio.audioMixer.ambientPlayer.isPlaying() || !!this.audio.spritePlayer.isPlayingAny(), 50),
		new ObservableVolumeControl('music', lang.lMusicVolume,	() => this.vh.getMusicVolume(),   value => this.vh.setMusicVolume(value),
			() => !!this.audio.audioMixer.musicPlayer.isPlaying(), 50),
		new ObservableVolumeControl('ambient', lang.lAmbientVolume,  () => this.vh.getAmbientVolume(), value => this.vh.setAmbientVolume(value),
			() => !!this.audio.audioMixer.ambientPlayer.isPlaying() , 50),
		new ObservableVolumeControl('ui', lang.lUIVolume,  () => this.vh.getUIVolume(), value => this.vh.setUIVolume(value),
			() => true, 50),
		new ObservableVolumeControl('entities', lang.lEntitiesVolume, () => this.vh.getSpriteVolume(),  value => this.vh.setSpriteVolume(value),
			() => !!this.audio.spritePlayer.isPlayingAny(), 50),
	];
	@ViewChild('dropdown', { static: true }) dropdown!: Dropdown;
	constructor(private game: PonyTownGame) {}
	getSpeakerIcon(volume: number) {
		if (volume === 0) {
			return faVolumeOff;
		} else if (volume <= 50) {
			return faVolumeDown;
		} else {
			return faVolumeUp;
		}
	}
	get vh() {
		return this.audio.volumeHandler;
	}
	get audio() {
		return this.game.audioEngine;
	}
	getTitle(type: VolumeControl) {
		return `Toggle ${type}`;
	}
	getSliderColor(value: boolean) {
		return value ? '#f3e5ab' : '';
	}
	get musicTrack() {
		return this.game.audioEngine.audioMixer.musicPlayer.trackName;
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
	nextMusicTrack() {
		this.game.audioEngine.audioMixer.musicPlayer.playNext();
	}
}


class ObservableVolumeControl {
	constructor(
		private _type: VolumeControl, private index: number, private _get: () => number, private _set: (value: number) => void,
		private isPlaying: () => boolean, private toggleValue: number
	) {}

	get type() {
		return this._type;
	}
	get name() {
		return definedLocalization.get(this.index);
	}
	get playing() {
		return this.isPlaying();
	}
	get value() {
		return this._get();
	}
	set value(value: number) {
		this._set(value);
	}
	toggle() {
		if (this.value) {
			this.value = 0;
		} else {
			this.value = this.toggleValue;
		}
	}
}
