import { Component, Input } from '@angular/core';
import { definedLocalization } from '../../../client/gameUtils';
import { faArrowDown, faArrowLeft, faArrowRight, faArrowUp } from '../../../client/icons';
import { KeyString } from '../../../client/input/input';
import { localizeKeyMap } from '../../../client/localization/langInput';
import { includes } from '../../../common/utils';

@Component({
	selector: 'kbd-key-auto',
	templateUrl: 'kbd-key-auto.pug',
})
export class KbdKeyAuto {
	@Input() key = KeyString.ARROW_DOWN;

	readonly leftIcon = faArrowLeft;
	readonly rightIcon = faArrowRight;
	readonly upIcon = faArrowUp;
	readonly downIcon = faArrowDown;

	readonly gamepadThumbsticks = [
		KeyString.GAMEPAD_AXIS1_X,
		KeyString.GAMEPAD_AXIS1_Y,
		KeyString.GAMEPAD_AXIS2_X,
		KeyString.GAMEPAD_AXIS2_Y,
	];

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

	constructor() {}

	get render() {
		return !!this.key || includes(this.gamepadThumbsticks, this.key);
	}

	get keyName() {
		if (this.key) {
			switch (this.key) {
				case KeyString.GAMEPAD_BUTTON_A:
					return 'A';
				case KeyString.GAMEPAD_BUTTON_B:
					return 'B';
				case KeyString.GAMEPAD_BUTTON_X:
					return 'B';
				case KeyString.GAMEPAD_BUTTON_Y:
					return 'Y';
				case KeyString.GAMEPAD_BUTTON_DOWN:
					return 'V';
				case KeyString.GAMEPAD_BUTTON_UP:
					return '/\\';
				case KeyString.GAMEPAD_BUTTON_LEFT:
					return '<';
				case KeyString.GAMEPAD_BUTTON_RIGHT:
					return '>';
				default:
					const locale = localizeKeyMap.get(this.key as any);
					return locale ? typeof locale === 'string' ? locale : definedLocalization.get(locale) : this.key;
			}

		}
		return `[?]`;
	}
	get title() {
		return this.key;
	}

	get gamepadClass() {
		if (includes(this.gamepadsKeys, this.key)) {
			switch (this.key) {
				case KeyString.GAMEPAD_BUTTON_A:
					return 'gamepad gamepad-green';
				case KeyString.GAMEPAD_BUTTON_B:
					return 'gamepad gamepad-red';
				case KeyString.GAMEPAD_BUTTON_X:
					return 'gamepad gamepad-blue';
				case KeyString.GAMEPAD_BUTTON_Y:
					return 'gamepad gamepad-yellow';
				case KeyString.GAMEPAD_BUTTON_DOWN:
				case KeyString.GAMEPAD_BUTTON_LEFT:
				case KeyString.GAMEPAD_BUTTON_UP:
				case KeyString.GAMEPAD_BUTTON_RIGHT:
					return 'gamepad gamepad-dpad';

				default:
					return 'gamepad';
			}
		}
		return '';
	}
	get icon() {
		switch (this.key) {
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
}
