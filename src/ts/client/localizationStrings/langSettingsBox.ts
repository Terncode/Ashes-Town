import { definedLocalization } from '../gameUtils';
import { lSettings as langSettings } from './langSettingsModal';

// Localization for file
// .src\ts\components\shared\settings-box\settings-box.pug

export const lScale = definedLocalization.define({
	default: 'Scale',
	//ru: 'Масштаб',
});

export const lPlaying = definedLocalization.define({
	default: 'Playing',
	//ru: 'играющий',
});

export const lMusicVolume = definedLocalization.define({
	default: 'Music volume',
	//ru: 'громкость музыки',
});

export const lAmbientVolume = definedLocalization.define({
	default: 'Ambient volume',
	//ru: 'окружающий объем',
});

export const lUnhidePlayersTemporary = definedLocalization.define({
	default: 'Unhide players (temporary)',
	//ru: 'Показать игроков (временно)',
});

export const lDisableUI = definedLocalization.define({
	default: 'Disable UI (F6)',
	//ru: 'Отключить использование интерфейса',
});

export const lSettings = langSettings;

export const lActions = definedLocalization.define({
	default: 'Actions',
	//ru: 'Действия',
});

export const lLeave = definedLocalization.define({
	default: 'Leave',
	//ru: 'Уехать',
});
