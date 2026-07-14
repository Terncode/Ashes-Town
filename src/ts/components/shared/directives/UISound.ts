import { Directive, HostListener, Input } from '@angular/core';
import { Playable } from '../../../common/interfaces/interfaces';
import { PonyTownGame } from '../../../client/game';

@Directive({
	selector: '[sound]',
	standalone: false,
})
export class SoundEffectDirective {
	@Input('sound') sound: Playable | '' = '';
	constructor(private game: PonyTownGame) {}

  @HostListener('click') onClick() {
		if (this.sound) {
			this.game.audioEngine?.playUI(this.sound);
		}
	}
}
