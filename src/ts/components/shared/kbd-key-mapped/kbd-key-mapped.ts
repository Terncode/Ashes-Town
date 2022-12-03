import { Component, Input } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { definedLocalization } from '../../../client/gameUtils';
import { faArrowDown, faArrowLeft, faArrowRight, faArrowUp } from '../../../client/icons';
import { InputUserEvent, KeyString } from '../../../client/input/input';
import { localizeKeyMap } from '../../../client/localization/langInput';
import { includes } from '../../../common/utils';

@Component({
	selector: 'kbd-key-mapped',
	templateUrl: 'kbd-key-mapped.pug',
})
export class KbdKeyMapped {
	@Input() inputEvent: InputUserEvent = InputUserEvent.NONE;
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
	]

	constructor(
		private game: PonyTownGame,
	) {}
	key(index: number) {
		const key = this.keys[index];
		if (key) {
			switch (key) {
				case KeyString.GAMEPAD_BUTTON_A:
					return 'A';
				case KeyString.GAMEPAD_BUTTON_B:
					return 'B';
				case KeyString.GAMEPAD_BUTTON_X:
					return 'B';
				case KeyString.GAMEPAD_BUTTON_Y:
					return 'Y';
				default:
					const locale = localizeKeyMap.get(key as any);
					return locale ? typeof locale === 'string' ? locale : definedLocalization.get(locale) : key;
			}

		}
		return `[?]`;
	}
	title(index: number) {
		return this.keys[index];
	}
	get keys() {
		return [
			this.game.input.keyMapper.getAssigned(this.inputEvent, 0),
			this.game.input.keyMapper.getAssigned(this.inputEvent, 1),
			this.game.input.keyMapper.getAssigned(this.inputEvent, 2)
		].filter(e => e);
	}
	gamepadClass(index: number) {
		const key = this.keys[index];
		if (includes(this.gamepadsKeys, key)) {
			switch (key) {
				case KeyString.GAMEPAD_BUTTON_A:
					return 'gamepad gamepad-green';
				case KeyString.GAMEPAD_BUTTON_B:
					return 'gamepad gamepad-red';
				case KeyString.GAMEPAD_BUTTON_X:
					return 'gamepad gamepad-blue';
				case KeyString.GAMEPAD_BUTTON_Y:
					return 'gamepad gamepad-yellow';
				default:
					return 'gamepad';
			}
		}
		return '';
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
