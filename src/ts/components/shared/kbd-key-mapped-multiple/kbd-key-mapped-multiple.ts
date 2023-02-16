import { Component, Input } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { UserInput } from '../../../client/input/input';

@Component({
	selector: 'kbd-key-mapped-multiple',
	templateUrl: 'kbd-key-mapped-multiple.pug',
})
export class KbdKeyMappedMultiple {
	@Input() inputEvents?: UserInput[];
	@Input() ignore?: number[];
	@Input() disableGamepad?: boolean;

	constructor(
		private game: PonyTownGame,
	) {}
	hasAnyMapping(index: number) {
		if (this.inputEvents) {
			return this.inputEvents.some((e) => !!this.game.input.keyMapper.getAssigned(e, index).length);
		}
		return false;
	}
}
