import { definedLocalization } from '../gameUtils';
import * as lang from './langCommon';

// Localization for file
// .src\ts\components\shared\settings-box\settings-modal.pug

export const lSettings = definedLocalization.define({
	default: 'Settings',
	//ru: 'Настройки',
});

export const lCancel = lang.lCancel;
export const lOk = lang.lOk;
export const lReset = lang.lReset;

// Tab 1 - Game

export const lGame = definedLocalization.define({
	default: 'Game',
	//ru: 'игра',
});
export const lPreferredLanguage = definedLocalization.define({
	default: 'Preferred language',
	//ru: 'Предпочтительный язык',
});
export const lIgnorePartyInvites = definedLocalization.define({
	default: 'Ignore party invites',
	//ru: 'Игнорировать приглашения на вечеринку',
});
export const lIgnorePartyInvitesHelp = definedLocalization.define({
	default: 'Useful when other players bother you with unwanted party invites (does not apply to friends)',
	//ru: 'Полезно, когда другие игроки беспокоят вас нежелательными приглашениями на вечеринку (не относится к друзьям)',
});
export const lIgnoreItemGifts = definedLocalization.define({
	default: 'Ignore item gifts',
	//ru: 'Игнорировать подарки',
});
export const lIgnoreItemGiftsHelp = definedLocalization.define({
	default: 'Useful when other players bother you with unwanted gifts (does not apply to friends)',
	//ru: 'Полезно, когда другие игроки беспокоят вас нежелательными подарками (не относится к друзьям)',
});
export const lIgnoreFriendRequest = definedLocalization.define({
	default: 'Ignore friend request',
	//ru: 'Игнорировать запрос о дружбе',
});
export const lIgnoreFriendRequestHelp = definedLocalization.define({
	default: 'Useful when other players bother you with unwanted friend requests',
	//ru: 'Полезно, когда другие игроки беспокоят вас нежелательными просьбами о дружбе',
});
export const lSeeThroughObjects = definedLocalization.define({
	default: 'See through obstacles',
	//ru: 'Смотрите сквозь препятствия',
});
export const lSeeThroughObjectsHelp = definedLocalization.define({
	default: 'Makes all obstacles transparent',
	//ru: 'Делает все препятствия прозрачными',
});
export const lPreferWalkingToRunning = definedLocalization.define({
	default: 'Prefer walking to running',
	//ru: 'Предпочитаю ходьбу бегу',
});
export const lPreferWalkingToRunningHelp = definedLocalization.define({
	default: 'Uses walking speed by default and run when pressing shift key',
	//ru: 'По умолчанию использует скорость ходьбы и бегает при нажатии клавиши Shift',
});
export const lDisableTapToLook = definedLocalization.define({
	default: 'Disable tap to look',
	//ru: 'Отключить касание для просмотра',
});
export const lDisableTapToLookHelp = definedLocalization.define({
	default: 'Disables the tap to look feature',
	//ru: 'Отключает функцию касания для просмотра',
});
export const lFixForConstantSprinting = definedLocalization.define({
	default: 'Fix for constant sprinting',
	//ru: 'Исправление для постоянного спринта',
});
export const lFixForConstantSprintingHelp = definedLocalization.define({
	default: 'Enable this if you\'re on a desktop/laptop and are stuck sprinting',
	//ru: 'Включите это, если вы используете настольный компьютер / ноутбук и застряли в беге.',
});

//Tab 2 - Graphic

export const lGraphics = definedLocalization.define({
	default: 'Graphics',
	//ru: 'Графика',
});
export const lGraphicsQuality = definedLocalization.define({
	default: 'Graphics quality',
	//ru: 'Качество графики',
});

export const lWeatherDetails = definedLocalization.define({
	default: 'Weather details',
	//ru: 'Детали погоды',
});

export const lGraphicOnlyAvailableInGame = definedLocalization.define({
	default: 'Some graphic settings are only available in game',
	//ru: 'Некоторые настройки графики доступны только в игре',
});

export const lHight = lang.lHigh;
export const lMedium = lang.lMedium;
export const lLow = lang.lLow;
export const lMinimal = lang.lMinimal;
export const lNone = lang.lNone;
export const lUndefined = lang.lUndefined;

export const lScreenEffect = definedLocalization.define({
	default: 'Screen effect',
	//ru: 'Эффект экрана',
});
export const lScreenEffectHelp = definedLocalization.define({
	default: 'Drunk effect and other drugs effects',
	//ru: 'Пьяный эффект и эффекты других лекарств',
});
export const lScreenEffectNotSupportedHelp = definedLocalization.define({
	default: 'Drunk effect and other drugs effects. Your browser does not support all screen effects!',
	//ru: 'Пьяный эффект и эффекты других лекарств. Ваш браузер поддерживает не все экранные эффекты!',
});
export const lForceScreenEffect = definedLocalization.define({
	default: 'Force screen effects',
	//ru: 'Принудительные эффекты экрана',
});
export const lForceScreenEffectHelp = definedLocalization.define({
	default: 'Forces your browser to render screen effects that are known to be unsupported',
	//ru: 'Заставляет ваш браузер отображать эффекты экрана, которые заведомо не поддерживаются',
});
export const lBrightNight = definedLocalization.define({
	default: 'Brighter darkness',
	//ru: 'Яркая тьма',
});
export const lBrightNightHelp = definedLocalization.define({
	default: 'Increases brightness of the game at night and in dark areas',
	//ru: 'Увеличивает яркость игры ночью и в темных местах',
});
export const lPowerSaving = definedLocalization.define({
	default: 'Power saving mode',
	//ru: 'Режим энергосбережения',
});
export const lPowerSavingHelp = definedLocalization.define({
	default: 'Reduces frame rate to extend battery life and reduce CPU overheating',
	//ru: 'Снижает частоту кадров, чтобы продлить срок службы батареи и уменьшить перегрев процессора',
});
export const lStats = definedLocalization.define({
	default: 'Show statistics',
	//ru: 'Показать статистику',
});
export const lStatsHelp = definedLocalization.define({
	default: 'Show rendering and network stats',
	//ru: 'Показать статистику рендеринга и сети',
});
export const lShowFps = definedLocalization.define({
	default: 'Show FPS',
	//ru: 'Показать FPS',
});
export const lShowFpsHelp = definedLocalization.define({
	default: 'Show FPS counter',
	//ru: 'Показать счетчик FPS',
});
export const lHideHud = definedLocalization.define({
	default: 'Hide hud',
	//ru: 'Скрыть hud',
});
export const lHideHudHelp = definedLocalization.define({
	default: 'Hide Caps',
	//ru: 'Скрыть заглавные буквы',
});

//Tab 3 - Chat

export const lChat = definedLocalization.define({
	default: 'Chat',
	//ru: 'Чат',
});

export const lHideAllChat = definedLocalization.define({
	default: 'Hide all chat messages',
	//ru: 'Скрыть все сообщения чата',
});
export const lHideAllChatHelp = definedLocalization.define({
	default: 'Don\'t show any chat messages [F2]',
	//ru: 'Не показывать сообщения чата [F2]',
});
export const lHideAllPublicChatMessages = definedLocalization.define({
	default: 'Hide all public chat messages',
	//ru: 'Скрыть все сообщения публичного чата',
});
export const lHideAllPublicChatMessagesHelp = definedLocalization.define({
	default: 'Only party chat, whispers and messages from friends will be visible [F3]',
	//ru: 'Будет виден только групповой чат, шепот и сообщения от друзей [F3]',
});
export const lOnlyAllowWhispersFromFriends = definedLocalization.define({
	default: 'Only allow whispers from friends',
	//ru: 'Разрешить только шепот от друзей',
});
export const lOnlyAllowWhispersFromFriendsHelp = definedLocalization.define({
	default: 'Don\'t show any whispers from players who are not on your friends list',
	//ru: 'Не показывать шепот игроков, которых нет в вашем списке друзей',
});
export const lTalkManipulation = definedLocalization.define({
	default: 'Talk manipulation',
	//ru: 'Обсуждение манипуляции',
});
export const lTalkManipulationHelp = definedLocalization.define({
	default: 'This will change your messages if you are drunk or have other effects on you',
	//ru: 'Это изменит ваши сообщения, если вы пьяны или окажете на вас другое воздействие.',
});

export const lTimestamp = definedLocalization.define({
	default: 'Timestamp',
	//ru: 'Отметка времени',
});

//none

export const lTwelveHourFormat = definedLocalization.define({
	default: '12-hour format',
	//ru: '12-часовой формат',
});
export const lTwentyTwoHourFormat = definedLocalization.define({
	default: '24-hour format',
	//ru: '24-часовой формат',
});
export const lTimestampHelp = definedLocalization.define({
	default: 'Displays a timestamp in front of chatlog messages',
	//ru: 'Отображает временную метку перед сообщениями чата',
});
export const lChatlogBackgroundOpacity = definedLocalization.define({
	default: 'Chatlog background opacity',
	//ru: 'Прозрачность фона чата',
});
export const lChatlogBackgroundOpacityHelp = definedLocalization.define({
	default: 'Changes chatlog background to make it more readable or less obtrusive.',
	//ru: 'Изменяет фон чата, чтобы сделать его более читабельным или менее навязчивым',
});
export const lChatLogRange = definedLocalization.define({
	default: 'Chatlog range',
	//ru: 'Диапазон чата',
});
export const lEntireScreen = definedLocalization.define({
	default: 'entire screen',
	//ru: 'весь экран',
});
export const lTiles = definedLocalization.define({
	default: 'tiles',
	//ru: 'весь плитка',
});
export const lChatLogRangeHelp = definedLocalization.define({
	default: 'Only show messages in chatlog from players near you (doesn\'t affect party chat or whispers).',
	//ru: 'Показывать в чате сообщения только от игроков рядом с вами (не влияет на групповой чат или шепот).',
});

//Tab 4 - Filters

export const lFilters = definedLocalization.define({
	default: 'Filters',
	//ru: 'Фильтры',
});
export const lFilterRussianChat = definedLocalization.define({
	default: 'Filter russian chat',
	//ru: 'Фильтровать русский чат',
});
export const lFilterRussianChatHelp = definedLocalization.define({
	default: 'Hide all messages containing russian alphabet',
	//ru: 'Скрыть все сообщения, содержащие русский алфавит',
});

export const lFilterBadWords = definedLocalization.define({
	default: 'Filter bad words',
	//ru: 'Фильтровать плохие слова',
});
export const lFilterBadWordsHelp = definedLocalization.define({
	default: 'Censors swear words and other harmful phrases in the chat',
	//ru: 'Цензоры ругают слова и другие вредные фразы в чате',
});
export const lFilterCustom = definedLocalization.define({
	default: 'Custom chat filter',
	//ru: 'Пользовательский фильтр чата',
});
export const lFilterHelp = definedLocalization.define({
	default: 'Space separated list of words to filter.\nAll chat messages containing listed words will be hidden.\nDoes not affect party chat or whispers from friends.',
	//ru: 'Список слов для фильтрации, разделенных пробелами.\nВсе сообщения чата, содержащие указанные слова, будут скрыты.\nНе влияет на групповой чат или шепот друзей.',
});

//Tab 5 - Controls

export const lControls = definedLocalization.define({
	default: 'Controls',
	//ru: 'Управление',
});
export const lDisableGamepadControls = definedLocalization.define({
	default: 'Disable gamepad controls',
	//ru: 'Отключить управление геймпадом',
});
export const lDisableGamepadControlsHelp = definedLocalization.define({
	default: 'Useful if gamepad controls are causing issues with the game',
	//ru: 'Полезно, если элементы управления геймпада вызывают проблемы с игрой',
});
export const lDisableFunctionKeys = definedLocalization.define({
	default: 'Disable function keys (F1-F12)',
	//ru: 'Отключить функциональные клавиши (F1-F12)',
});
export const lDisableFunctionKeysHelp = definedLocalization.define({
	default: 'Useful if you\'re using function keys in a way that conflicts with game controls',
	//ru: 'Полезно, если вы используете функциональные клавиши таким образом, который конфликтует с элементами управления игрой.',
});
export const lDisableDoubleClickToLook = definedLocalization.define({
	default: 'Disable double click to look',
	//ru: 'Отключите двойной щелчок, чтобы посмотреть',
});
export const lDisableDoubleClickToLookHelp = definedLocalization.define({
	default: 'Disables double click/tap changing eye direction [F9]',
	//ru: 'Отключает изменение направления глаз при двойном щелчке / касании [F9]',
});
