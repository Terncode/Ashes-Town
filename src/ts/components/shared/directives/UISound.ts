import { Directive, HostListener, Input } from '@angular/core';
import { Playable } from '../../../common/interfaces/interfaces';
import { PonyTownGame } from '../../../client/game';
import { AudioEngine } from '../../../client/audio/audioEngine';

@Directive({
	selector: '[sound]'
})
export class SoundEffectDirective {
	@Input('sound') sound: Playable | '' = '';
	private audioEngine: AudioEngine;
	constructor({ audioEngine }: PonyTownGame) {
		this.audioEngine = audioEngine;
	}

  @HostListener('click') onClick() {
		if (this.sound) {
			this.audioEngine.playUI(this.sound);
		}
	}
}
