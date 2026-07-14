import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { faArrowDown, faArrowLeft, faArrowRight, faArrowUp } from '../../../client/icons';
import { UserInput, KeyString } from '../../../client/input/input';

@Component({
	selector: 'kbd-key-mapped',
	templateUrl: 'kbd-key-mapped.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class KbdKeyMapped {
	@Input() inputEvent: UserInput = UserInput.NONE;
	@Input() single?: number;

	readonly leftIcon = faArrowLeft;
	readonly rightIcon = faArrowRight;
	readonly upIcon = faArrowUp;
	readonly downIcon = faArrowDown;

	readonly gamepadsKeys = [
		KeyString.GAMEPAD_AXIS1_X,
		KeyString.GAMEPAD_AXIS1_Y,
		KeyString.GAMEPAD_AXIS2_X,
		KeyString.GAMEPAD_AXIS2_Y,
		KeyString.GAMEPAD_BUTTON_A,
		KeyString.GAMEPAD_BUTTON_B,
		KeyString.GAMEPAD_BUTTON_X,
		KeyString.GAMEPAD_BUTTON_Y,
		KeyString.GAMEPAD_BUTTON_L1,
		KeyString.GAMEPAD_BUTTON_R1,
		KeyString.GAMEPAD_BUTTON_L2,
		KeyString.GAMEPAD_BUTTON_R2,
		KeyString.GAMEPAD_BUTTON_START,
		KeyString.GAMEPAD_BUTTON_SELECT,
		KeyString.GAMEPAD_BUTTON_ANALOG1,
		KeyString.GAMEPAD_BUTTON_ANALOG2,
		KeyString.GAMEPAD_BUTTON_UP,
		KeyString.GAMEPAD_BUTTON_DOWN,
		KeyString.GAMEPAD_BUTTON_LEFT,
		KeyString.GAMEPAD_BUTTON_RIGHT,
	];

	constructor(
		private game: PonyTownGame,
	) {}
	title(index: number) {
		return this.keys[index];
	}
	get keys() {
		return this.game.input.keyMapper.getAssignedAll(this.inputEvent).filter(e => !!e.length);
	}
	getIcon(key: KeyString) {
		switch (key) {
			case KeyString.ARROW_UP:
				return faArrowUp;
			case KeyString.ARROW_LEFT:
				return faArrowLeft;
			case KeyString.ARROW_DOWN:
				return faArrowDown;
			case KeyString.ARROW_RIGHT:
				return faArrowRight;
		}
		return undefined;
	}
	get showOne() {
		return this.single !== undefined;
	}
}
