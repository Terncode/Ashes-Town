import { definedLocalization } from '../gameUtils';
import { lSettings as langSettings } from './langSettingsModal';

// Localization for file
// .src\ts\components\shared\settings-box\settings-box.pug

export const lScale = definedLocalization.define({
	default: 'Scale',
	ru: 'Масштаб',
});

export const lPlaying = definedLocalization.define({
	default: 'Playing',
	ru: 'Играет',
});

export const lMasterVolume = definedLocalization.define({
	default: 'Master volume',
	// wru: 'Громкость ',
});

export const lMusicVolume = definedLocalization.define({
	default: 'Music volume',
	// wru: '',
});

export const lAmbientVolume = definedLocalization.define({
	default: 'Ambient volume',
	ru: 'Громкость окружения',
});
export const lEntitiesVolume = definedLocalization.define({
	default: 'Entities volume',
	//ru: 'Громкость окружения',
});


export const lVolumeSettingsTitle = definedLocalization.define({
	default: 'Volume settings'
	//ru: ''
});

export const lUnhidePlayersTemporary = definedLocalization.define({
	default: 'Unhide players (temporary)',
	ru: 'Показать временно скрытых игроков',
});

export const lDisableUI = definedLocalization.define({
	default: 'Disable UI (F6)',
	ru: 'Отключить интерфейс (F6)',
});

export const lSettings = langSettings;

export const lActions = definedLocalization.define({
	default: 'Actions',
	ru: 'Действия',
});

export const lLeave = definedLocalization.define({
	default: 'Leave',
	ru: 'Выход',
});

export const lAgreeCheckBox = definedLocalization.define({
	default: 'By playing here I agree to the Terms of Service',
	ru: 'Играя здесь я подтверждаю моё согласие с правилами Условия Использования',
});
export const lAccept = definedLocalization.define({
	default: 'Accept',
	ru: 'Подтвердить',
});
