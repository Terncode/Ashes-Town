import { DefinedLocalization } from '../../common/localization';


export const lErrorOccurredOnAudioDownload = DefinedLocalization.define({
	default: 'An error occurred durning audio download. Try refreshing your browser',
	ru: 'Ваш браузер не поддерживает полное воспроизведение звука! Пожалуйста, обновите или используйте другой браузер, чтобы получить полную поддержку звука!',
});

export const lUnableToLoadAudio = DefinedLocalization.define({
	default: 'Unable to load audio!',
	ru: 'Не удается загрузить звуковое сопровождение!',
});

export const lSafeModeActive = DefinedLocalization.define({
	default: 'Safe mode active. Some of the game features are unavailable!',
	ru: 'Активирован безопасный режим, некоторые функции игры недоступны',
});

export const lAudioEngineDisabled = DefinedLocalization.define({
	default: 'Audio engine has been disabled',
	ru: 'Звуковой движок отключен',
});

export const lSafeModeAudio = DefinedLocalization.define({
	default: 'Audio engine cannot be loaded in safe mode! Disable safe mode to load audio.',
	ru: 'Звуковой движок не может быть загружен в безопасном режиме! Отключите безопасный режим для загрузки звука.',
});

export const lDisableSafeModeWarning = DefinedLocalization.define({
	default: 'Disabling safe mode requires page refresh. Are you sure you want to refresh?',
	ru: 'Отключение безопасного режима требует обновления страницы. Вы уверены, что хотите обновить страницу?',
});

export const lEnable = DefinedLocalization.define({
	default: 'Enable',
	ru: 'Включить',
});

export const lDisable = DefinedLocalization.define({
	default: 'Disable',
	ru: 'Отключить',
});


export const lEnableDisableWarn = DefinedLocalization.define({
	default: 'Enabling and disabling requires page refresh. Are you sure you want to do it now?',
	//ru: '',
});
