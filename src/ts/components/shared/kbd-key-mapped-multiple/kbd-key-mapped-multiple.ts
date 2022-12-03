import { Component, Input } from '@angular/core';
import { PonyTownGame } from '../../../client/game';

import { InputUserEvent } from '../../../client/input/input';
@Component({
	selector: 'kbd-key-mapped-multiple',
	templateUrl: 'kbd-key-mapped-multiple.pug',
})
export class KbdKeyMappedMultiple {
	@Input() inputEvents?: InputUserEvent[];
	@Input() ignore?: number[];
	@Input() disableGamepad?: boolean;

	constructor(
		private game: PonyTownGame,
	) {}
	hasAnyMapping(index: number) {
		if (this.inputEvents) {
			return this.inputEvents.some((e) => this.game.input.keyMapper.getAssigned(e, index));
		}
		return false;
	}
}
