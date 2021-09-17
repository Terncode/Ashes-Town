import { definedLocalization } from '../gameUtils';
import * as lang from './langCommon';

// Localization for file
// .src\ts\components\shared\settings-box\settings-modal.pug

export const lSettings = definedLocalization.define({
	default: 'Settings',
	ru: 'Настройки',
});

export const lCancel = lang.lCancel;
export const lOk = lang.lOk;
export const lReset = lang.lReset;

// Tab 1 - Game

export const lGame = definedLocalization.define({
	default: 'Game',
	ru: 'Игра',
});
export const lPreferredLanguage = definedLocalization.define({
	default: 'Preferred language',
	ru: 'Предпочтительный язык',
});
export const lIgnorePartyInvites = definedLocalization.define({
	default: 'Ignore party invites',
	ru: 'Игнорировать приглашения в пати',
});
export const lIgnorePartyInvitesHelp = definedLocalization.define({
	default: 'Useful when other players bother you with unwanted party invites (does not apply to friends)',
	ru: 'Включите, если вам надоедают запросы приглашений в пати (не работает на друзей)',
});
export const lIgnoreItemGifts = definedLocalization.define({
	default: 'Ignore item gifts',
	ru: 'Игнорировать подарки',
});
export const lIgnoreItemGiftsHelp = definedLocalization.define({
	default: 'Useful when other players bother you with unwanted gifts (does not apply to friends)',
	ru: 'Включите, если вам надоедают запросы на передачу предметов от других игроков (не работает на друзей)',
});
export const lIgnoreFriendRequest = definedLocalization.define({
	default: 'Ignore friend request',
	ru: 'Игнорировать запросы на добавление в друзья',
});
export const lIgnoreFriendRequestHelp = definedLocalization.define({
	default: 'Useful when other players bother you with unwanted friend requests',
	ru: 'Включите, если другие игроки отправляют вам надоедливые запросы на дружбу',
});
export const lSeeThroughObjects = definedLocalization.define({
	default: 'See through obstacles',
	ru: 'Видеть сквозь препятствия',
});
export const lSeeThroughObjectsHelp = definedLocalization.define({
	default: 'Makes all obstacles transparent',
	ru: 'Делает все препятствия прозрачными',
});
export const lPreferWalkingToRunning = definedLocalization.define({
	default: 'Prefer walking to running',
	ru: 'Ходьба вместо бега',
});
export const lPreferWalkingToRunningHelp = definedLocalization.define({
	default: 'Uses walking speed by default and run when pressing shift key',
	ru: 'По умолчанию будет использоваться ходьба, а бег включается при нажатии клавиши Shift',
});
export const lFixForConstantSprinting = definedLocalization.define({
	default: 'Fix for constant sprinting',
	ru: 'Исправление постоянного спринта',
});
export const lFixForConstantSprintingHelp = definedLocalization.define({
	default: 'Enable this if you\'re on a desktop/laptop and are stuck sprinting',
	ru: 'Включите это если вы используете компьютер/ноутбук и у вас не выключается спринт',
});

//Tab 2 - Graphic

export const lGraphics = definedLocalization.define({
	default: 'Graphics',
	ru: 'Графика',
});
export const lGraphicsQuality = definedLocalization.define({
	default: 'Graphics quality',
	ru: 'Качество графики',
});

export const lWeatherDetails = definedLocalization.define({
	default: 'Weather details',
	ru: 'Детализация погоды',
});

export const lGraphicOnlyAvailableInGame = definedLocalization.define({
	default: 'Some graphic settings are only available in game',
	ru: 'Некоторые настройки графики доступны только в игре',
});

export const lHight = lang.lHigh;
export const lMedium = lang.lMedium;
export const lLow = lang.lLow;
export const lMinimal = lang.lMinimal;
export const lNone = lang.lNone;
export const lUndefined = lang.lUndefined;

export const lScreenEffect = definedLocalization.define({
	default: 'Screen effect',
	ru: 'Эффекты экрана',
});
export const lScreenEffectHelp = definedLocalization.define({
	default: 'Visual effects such as screen being wavy when drunk',
	ru: 'Визуальные эффекты наподобие волнистости при опьянении',
});
export const lScreenEffectNotSupportedHelp = definedLocalization.define({
	default: 'Your browser does not support all visual effects (such as wavy screen when being drunk)!',
	ru: 'Ваш браузер не поддерживает все визуальные эффекты (наподобие волнистости при опьянении)!',
});
export const lForceScreenEffect = definedLocalization.define({
	default: 'Force screen effects',
	ru: 'Принудительное включение эффектов экрана',
});
export const lForceScreenEffectHelp = definedLocalization.define({
	default: 'Forces your browser to render screen effects that are known to be unsupported',
	ru: 'Заставляет ваш браузер отображать эффекты экрана которые могут им не поддерживаются',
});
export const lBrightNight = definedLocalization.define({
	default: 'Brighter darkness',
	ru: 'Яркая тьма',
});
export const lBrightNightHelp = definedLocalization.define({
	default: 'Increases brightness of the game at night and in dark areas',
	ru: 'Увеличивает яркость игры в тёмных местах и во время ночи',
});
export const lPowerSaving = definedLocalization.define({
	default: 'Power saving mode',
	ru: 'Режим энергосбережения',
});
export const lPowerSavingHelp = definedLocalization.define({
	default: 'Reduces frame rate to extend battery life and reduce CPU overheating',
	ru: 'Снижает частоту кадров чтобы продлить длительность работы батареи и уменьшить перегрев процессора',
});
export const lStats = definedLocalization.define({
	default: 'Show statistics',
	ru: 'Отображать статистику',
});
export const lStatsHelp = definedLocalization.define({
	default: 'Show rendering and network stats, also shows your current coordinates',
	ru: 'Отображение статистики рендеринга и сети, а также показывает ваши координаты',
});
export const lShowFps = definedLocalization.define({
	default: 'Show FPS',
	ru: 'Показать FPS',
});
export const lShowFpsHelp = definedLocalization.define({
	default: 'Show FPS counter',
	ru: 'Показать счётчик FPS',
});
export const lHideHud = definedLocalization.define({
	default: 'Hide caps counter',
	ru: 'Скрыть количество крышек',
});
export const lHideHudHelp = definedLocalization.define({
	default: 'Hide number of collected caps in top right corner',
	ru: 'Скрыть количество собранных крышек в верхнем правом углу',
});

//Tab 3 - Chat

export const lChat = definedLocalization.define({
	default: 'Chat',
	ru: 'Чат',
});

export const lHideAllChat = definedLocalization.define({
	default: 'Hide all chat messages',
	ru: 'Скрыть все сообщения чата',
});
export const lHideAllChatHelp = definedLocalization.define({
	default: 'Don\'t show any chat messages [F2]',
	ru: 'Не показывать сообщения чата [F2]',
});
export const lHideAllPublicChatMessages = definedLocalization.define({
	default: 'Hide all public chat messages',
	ru: 'Скрыть все сообщения общего чата',
});
export const lHideAllPublicChatMessagesHelp = definedLocalization.define({
	default: 'Only party chat, whispers and messages from friends will be visible [F3]',
	ru: 'Будет виден только пати чат, шёпот и сообщения от друзей [F3]',
});
export const lOnlyAllowWhispersFromFriends = definedLocalization.define({
	default: 'Only allow whispers from friends',
	ru: 'Разрешить шёпот только от друзей',
});
export const lOnlyAllowWhispersFromFriendsHelp = definedLocalization.define({
	default: 'Don\'t show any whispers from players who are not on your friends list',
	ru: 'Не показывать шёпот игроков, которых нет в вашем списке друзей',
});
export const lTalkManipulation = definedLocalization.define({
	default: 'Talk manipulation',
	ru: 'Обработка сообщений',
});
export const lTalkManipulationHelp = definedLocalization.define({
	default: 'This will change your messages if you are drunk or have other effects on you',
	ru: 'Эта функция будет изменять ваши сообщения если у вас опьянение',
});
export const lShowTypingBubble = definedLocalization.define({
	default: 'Show typing bubble',
	ru: 'Отображать индикатор набора текста',
});
export const lShowTypingBubbleHelp = definedLocalization.define({
	default: 'Displays typing bubble when you are typing a message.',
	ru: 'Отображает индикатор набора сообщения над вашим персонажем когда вы печатаете.',
});

export const lTimestamp = definedLocalization.define({
	default: 'Timestamp',
	ru: 'Отметка времени',
});

//none

export const lTwelveHourFormat = definedLocalization.define({
	default: '12-hour format',
	ru: '12-часовой формат',
});
export const lTwentyTwoHourFormat = definedLocalization.define({
	default: '24-hour format',
	ru: '24-часовой формат',
});
export const lTimestampHelp = definedLocalization.define({
	default: 'Displays a timestamp in front of chatlog messages',
	ru: 'Отображает метку времени перед сообщениями чата',
});
export const lChatlogBackgroundOpacity = definedLocalization.define({
	default: 'Chatlog background opacity',
	ru: 'Прозрачность фона чата',
});
export const lChatlogBackgroundOpacityHelp = definedLocalization.define({
	default: 'Changes chatlog background to make it more readable or less obtrusive',
	ru: 'Изменяет прозрачность фон чата',
});
export const lChatLogRange = definedLocalization.define({
	default: 'Chatlog range',
	ru: 'Диапазон чата',
});
export const lEntireScreen = definedLocalization.define({
	default: 'entire screen',
	ru: 'Весь экран',
});
export const lTiles = definedLocalization.define({
	default: 'tiles',
	ru: 'тайлов',
});
export const lChatLogRangeHelp = definedLocalization.define({
	default: 'Only show messages in chatlog from players near you (doesn\'t affect party chat or whispers)',
	ru: 'Показывать в чате сообщения только от игроков которые находятся рядом с вами (не влияет на пати чат и шёпот)',
});

//Tab 4 - Filters

export const lFilters = definedLocalization.define({
	default: 'Filters',
	ru: 'Фильтры',
});
export const lFilterRussianChat = definedLocalization.define({
	default: 'Filter russian chat',
	ru: 'Фильтровать русский чат',
});
export const lFilterRussianChatHelp = definedLocalization.define({
	default: 'Hide all messages containing russian alphabet',
	ru: 'Скрыть все сообщения, содержащие русский алфавит',
});

export const lFilterBadWords = definedLocalization.define({
	default: 'Filter bad words',
	ru: 'Фильтровать плохие слова',
});
export const lFilterBadWordsHelp = definedLocalization.define({
	default: 'Censors swear words and other harmful phrases in the chat',
	ru: 'Скрывает ругательства и прочие плохие слова в чате',
});
export const lFilterCustom = definedLocalization.define({
	default: 'Custom chat filter',
	ru: 'Пользовательский фильтр чата',
});
export const lFilterHelp = definedLocalization.define({
	default: 'Space separated list of words to filter.\nAll chat messages containing listed words will be hidden.\nDoes not affect party chat or whispers from friends',
	ru: 'Список слов для фильтрации, разделённых пробелами.\nВсе сообщения чата, содержащие указанные слова, будут скрыты.\nНе влияет на пати чат и шёпот от друзей',
});

//Tab 5 - Controls

export const lControls = definedLocalization.define({
	default: 'Controls',
	ru: 'Управление',
});
export const lDisableGamepadControls = definedLocalization.define({
	default: 'Disable gamepad controls',
	ru: 'Отключить управление геймпадом',
});
export const lDisableGamepadControlsHelp = definedLocalization.define({
	default: 'Useful if gamepad controls are causing issues with the game',
	ru: 'Полезно, если элементы управления геймпада вызывают проблемы с игрой',
});
export const lDisableFunctionKeys = definedLocalization.define({
	default: 'Disable function keys (F1-F12)',
	ru: 'Отключить функциональные клавиши (F1-F12)',
});
export const lDisableFunctionKeysHelp = definedLocalization.define({
	default: 'Useful if you\'re using function keys in a way that conflicts with game controls',
	ru: 'Полезно, если вы используете функциональные клавиши таким образом, который конфликтует с элементами управления игрой',
});
export const lDisableDoubleClickToLook = definedLocalization.define({
	default: 'Disable double click to look',
	ru: 'Отключить двойной клик для изменить положения глаз',
});
export const lDisableDoubleClickToLookHelp = definedLocalization.define({
	default: 'Disables double click/tap changing eye direction [F9]',
	ru: 'Отключает изменение направления глаз при двойном нажатии [F9]',
});
export const lDisableInvItemPickups = definedLocalization.define({
	default: 'Disable item pickups',
	ru: 'Отключить поднятие предметов',
});
export const lDisableInvItemPickupsHelp = definedLocalization.define({
	default: 'Enableds/Disables dropped inventory item pickups',
	ru: 'Включает/выключает возможность подбора предметов инвентаря с земли',
});
export const lDisableHouseToolsShortcuts = definedLocalization.define({
	default: 'Disable house tools shortcuts',
	ru: 'Отключить горячие клавиши инструментов для дома',
});
export const lDisableHouseToolsShortcutsHelp = definedLocalization.define({
	default: 'Disable holding house tools with keys',
	ru: 'Отключает быструю экипировку инструментов для дома при помощи клавиатуры',
});
export const lVibrate = definedLocalization.define({
	default: 'Vibrate',
	//ru: '',
});
export const lVibrateHelp = definedLocalization.define({
	default: 'Device needs to support vibration for this feature to work',
	//ru: '',
});
export const lDisableInvItemRendering = definedLocalization.define({
	default: 'Disable item rendering',
	ru: 'Отключить отображение предметов',
});
export const lDisableInvItemRenderingHelp = definedLocalization.define({
	default: 'Enables/Disables dropped inventory items rendering',
	ru: 'Включает/выключает отображение выброшенных на землю предметов инвентаря',
});


//Tab 6 - Volume
export const lAudio = definedLocalization.define({
	default: 'Audio',
	//ru: '',
});
export const lMasetVolume = definedLocalization.define({
	default: 'Master volume',
	//ru: '',
});
export const lMusicVolume = definedLocalization.define({
	default: 'Music volume',
	//ru: '',
});
export const lAmbeintVolume = definedLocalization.define({
	default: 'Ambient volume',
	//ru: '',
});
export const lEntitiesVolume = definedLocalization.define({
	default: 'Entities volume',
	//ru: '',
});
// Shown when player loads game with entites volune set to 0
export const lAudioNotLoaded = definedLocalization.define({
	default: 'Audio not loaded',
	//ru: '',
});
// Shown when players sets entnties volume from 0 to any value
export const lAudioLoading = definedLocalization.define({
	default: 'Loading ${percentage}%', // ${percentage} will be reaplace wtih numbers
	//ru: '',
});

