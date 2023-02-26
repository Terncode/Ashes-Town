
import { DefinedLocalization } from '../../common/localization';
import * as lang from './langCommon';
import * as langSettings from './langSettingsModal';

export const lKeybinds = langSettings.lKeybinds;
export const lKey = DefinedLocalization.define({
	default: 'Action',
	ru: 'Действие',
});

export const lFirstKey = DefinedLocalization.define({
	default: 'Shortcut',
	ru: 'Клавиша',
});

export const lSecondKey = DefinedLocalization.define({
	default: 'Alternative',
	ru: 'Альтернатива',
});

export const lThirdKey = DefinedLocalization.define({
	default: 'Gamepad keybinds',
	ru: 'Клавиши геймпада',
});

export const lNotAssigned = DefinedLocalization.define({
	default: 'not assigned',
	ru: 'не назначено',
});

export const lCancel = lang.lCancel;
export const lOk = lang.lOk;
export const lReset = lang.lReset;

