import { definedLocalization } from '../gameUtils';
import * as lang from './langCommon';
import * as langSettings from './langSettingsModal';

export const lKeybinds = langSettings.lKeybinds;
export const lKey = definedLocalization.define({
	default: 'Action',
	ru: 'Действие',
});

export const lFirstKey = definedLocalization.define({
	default: 'Shortcut',
	ru: 'Клавиша',
});

export const lSecondKey = definedLocalization.define({
	default: 'Alternative',
	ru: 'Альтернатива',
});

export const lThirdKey = definedLocalization.define({
	default: 'Gamepad keybinds',
	ru: 'Клавиши геймпада',
});

export const lNotAssigned = definedLocalization.define({
	default: 'not assigned',
	ru: 'не назначено',
});

export const lCancel = lang.lCancel;
export const lOk = lang.lOk;
export const lReset = lang.lReset;

