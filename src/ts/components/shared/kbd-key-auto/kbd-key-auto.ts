import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { definedLocalization } from '../../../client/gameUtils';
import { faArrowDown, faArrowLeft, faArrowRight, faArrowUp } from '../../../client/icons';
import { KeyString } from '../../../client/input/input';
import { localizeKeyMap } from '../../../client/localization/langInput';
import { includes } from '../../../common/utils';

@Component({
	selector: 'kbd-key-auto',
	templateUrl: 'kbd-key-auto.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class KbdKeyAuto {
	@Input() keys = [KeyString.ARROW_DOWN];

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
	];

	constructor() {}

	render(key: KeyString) {
		return !!key || includes(this.gamepadThumbsticks, key);
	}

	keyName(key: KeyString) {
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
				case KeyString.GAMEPAD_BUTTON_DOWN:
				case KeyString.GAMEPAD_BUTTON_UP:
				case KeyString.GAMEPAD_BUTTON_LEFT:
				case KeyString.GAMEPAD_BUTTON_RIGHT:
					return '';
				default:
					const named = localizeKeyMap.get(key as any);
					return named ? typeof named === 'string' ? named : definedLocalization.get(named) : key;
			}

		}
		return `[?]`;
	}
	title(key: KeyString) {
		return key;
	}

	gamepadClass(key: KeyString) {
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
	icon(key: KeyString) {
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

	special(key: KeyString) {
		switch (key) {
			case KeyString.GAMEPAD_BUTTON_DOWN:
				return 'dpad-down';
			case KeyString.GAMEPAD_BUTTON_UP:
				return 'dpad-up';
			case KeyString.GAMEPAD_BUTTON_LEFT:
				return 'dpad-left';
			case KeyString.GAMEPAD_BUTTON_RIGHT:
				return 'dpad-right';
		}
		return '';
	}
}
