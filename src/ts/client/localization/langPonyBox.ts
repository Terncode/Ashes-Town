import { DefinedLocalization } from '../../common/localization';
import * as lCommon from './langCommon';

// Localization for file
// .src/ts/components/shared/pony-box/pony-box.pug

export const lIgnorePlayer = DefinedLocalization.define({
	default: 'Ignore player',
	ru: 'Игнорировать игрока',
});

export const lUnignorePlayer = DefinedLocalization.define({
	default: 'Unignore player',
	ru: 'Отменить игнорирование',
});


export const lHidePlayer24 = DefinedLocalization.define({ //unused?
	default: 'Hide player',
	ru: 'Скрыть игрока',
});

export const lHidePlayer = DefinedLocalization.define({
	default: 'Hide player',
	ru: 'Скрыть игрока',
});

export const l24Hours = DefinedLocalization.define({
	default: '24 hours',
	ru: '24 часа',
});

export const lPerma = DefinedLocalization.define({
	default: 'permanent',
	ru: 'навсегда',
});

export const lSendWhisper = DefinedLocalization.define({
	default: 'Send whisper',
	ru: 'Отправить шёпот',
});

export const lSendFriendRequest = DefinedLocalization.define({
	default: 'Send friend request',
	ru: 'Добавить в друзья',
});

export const lRemoveFromFriends = DefinedLocalization.define({
	default: 'Remove from friends',
	ru: 'Убрать из друзей',
});

export const lGiveItem = DefinedLocalization.define({
	default: 'Give item',
	ru: 'Передать предмет',
});

export const lTrade = DefinedLocalization.define({
	default: 'Trade',
	ru: 'Торговать',
});

export const lTooFarAway = DefinedLocalization.define({
	default: 'Too far away',
	ru: 'Слишком далеко',
});
export const lTransferCaps = DefinedLocalization.define({
	default: 'Transfer caps',
	ru: 'Передать крышки',
});

export const lAreYouSureYouWantToTransfer = DefinedLocalization.define({
	default: 'Are you sure you want to transfer',
	ru: 'Вы уверены что хотите передать',
});
export const lMoneyCurrency = DefinedLocalization.define({
	default: 'caps',
	ru: 'крышек',
});
export const lTransfer = DefinedLocalization.define({
	default: 'Transfer',
	ru: 'Передать',
});

// Supporter options

/*
	Leaving out supporter option as the feature is not properly implemented
*/
export const lFriend = DefinedLocalization.define({
	default: 'Friend',
	ru: 'Друг',
});

export const lNPC = DefinedLocalization.define({
	default: 'NPC',
	ru: 'NPC',
});

export const lInviteToParty = DefinedLocalization.define({
	default: 'Invite to party',
	ru: 'Пригласить в пати',
});

export const lRemoveFromParty = DefinedLocalization.define({
	default: 'Remove from party',
	ru: 'Убрать из пати',
});

export const lPromoteToLeader = DefinedLocalization.define({
	default: 'Promote to leader',
	ru: 'Сделать лидером',
});

export const lPlay = DefinedLocalization.define({
	default: 'Play',
	ru: 'Играть',
});

export const lOn = DefinedLocalization.define({
	default: 'On',
	ru: 'На',
});

export const lSelectServerToPlay = DefinedLocalization.define({
	default: 'Select server to play',
	ru: 'Выберите сервер для игры',
});

export const lSelectedServerOffline = DefinedLocalization.define({
	default: 'Selected server is offline, try again later',
	ru: 'Выбранный сервер не в сети, повторите позже',
});

export const lServerOffline = DefinedLocalization.define({
	default: 'Server is offline, try again later',
	ru: 'Сервер не в сети, повторите позже',
});

//errors
export const lCloudflareError = DefinedLocalization.define({
	default: 'Cloudflare error',
	ru: 'Ошибка Cloudflare',
});

export const lReload = DefinedLocalization.define({
	default: 'Reload',
	ru: 'Перезагрузить',
});

export const lReload2 = DefinedLocalization.define({
	default: 'Reload',
	ru: 'Перезагрузите',
});

export const lToContinue = DefinedLocalization.define({
	default: 'to continue',
	ru: 'чтобы продолжить',
});

export const lUpdateNotif2 = DefinedLocalization.define({
	default: 'Save your character to avoid losing any progress.',
	ru: 'Сохраните вашего персонажа чтобы не потерять прогресс.',
});

export const lErrorAssets = DefinedLocalization.define({
	default: 'Failed to load game assets',
	ru: 'Не удалось загрузить игровые ресурсы',
});

export const lToRetry = DefinedLocalization.define({
	default: 'to retry',
	ru: 'чтобы попытаться снова',
});

export const lErrorWebgl1 = DefinedLocalization.define({
	default: 'Failed to create WebGL context. Your graphics card drivers or browser are outdated or graphics',
	ru: 'Не удалось загрузить WebGL. Ваша видеокарта или браузер устарели или аппаратное ускорение браузера',
});

export const lErrorWebgl2 = DefinedLocalization.define({
	default: 'acceleration is disabled. Go to',
	ru: 'выключено. Посетите',
});

export const lTo = DefinedLocalization.define({
	default: 'To',
	ru: 'Чтобы',
});

export const lErrorWebgl3 = DefinedLocalization.define({
	default: 'check WebGL support in your browser.',
	ru: 'проверить поддержку WebGL в вашем браузере.',
});

export const lErrorClientOutdated1 = DefinedLocalization.define({
	default: 'Your client version is outdated',
	ru: 'Ваша версия игры устарела',
});

export const lErrorClientOutdated2 = DefinedLocalization.define({
	default: 'to be able to play',
	ru: 'чтобы играть',
});

export const lErrorBrowserOutdated1 = DefinedLocalization.define({
	default: 'Your browser is outdated, make sure you have the latest version installed',
	ru: 'Ваш браузер устарел. Убедитесь, что у вас установлена последняя версия',
});

export const lErrorBrowserOutdated2 = DefinedLocalization.define({
	default: 'Your browser is outdated and is known to have issues running Ashes Town',
	ru: 'Ваш браузер устарел и может вызывать проблемы с игрой Ashes Town',
});

export const lErrorBrowserOutdated3 = DefinedLocalization.define({
	default: 'Make sure you have latest version installed',
	ru: 'Убедитесь, что у вас установлена последняя версия',
});

export const lErrorSignedIn1 = DefinedLocalization.define({
	default: 'You\'re no longer signed-in',
	ru: 'Вы более не авторизированы',
});

export const lErrorSignedIn2 = DefinedLocalization.define({
	default: 'to be able to sign-in again',
	ru: 'чтобы пройти авторизацию снова',
});

export const lServerRules = DefinedLocalization.define({
	default: 'Server rules',
	ru: 'Правила сервера',
});

//date of birth dob in playbox
export const lSetYourDob1 = DefinedLocalization.define({
	default: 'Set your date of birth:',
	ru: 'Укажите дату своего рождения:',
});

export const lSetYourDob2 = DefinedLocalization.define({
	default: 'Please fill-in your',
	ru: 'Пожалуйста заполните',
});

export const lSetYourDob3 = DefinedLocalization.define({
	default: 'date of birth',
	ru: 'дату рождения',
});

export const lSave = DefinedLocalization.define({
	default: 'Save',
	ru: 'Сохранить',
});

export const lNotSupportingAnyAudioType = DefinedLocalization.define({
	default: 'Your browser does not fully support audio! Please update or use different browser to get full audio support!',
	ru: 'При загрузке звука произошла ошибка. Попробуйте перезагрузить браузер',
});

export const lCancel = lCommon.lCancel;
export const lYes = lCommon.lYes;
export const lNo = lCommon.lNo;
export const lConfirmRemove = lCommon.lConfirmRemove;
