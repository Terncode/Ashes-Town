import { DefinedLocalization } from '../../common/localization';
import * as lang from './langCommon';

// Localization for file
// .src\ts\components\shared\settings-box\settings-modal.pug

export const lSettings = DefinedLocalization.define({
	default: 'Settings',
	ru: 'Настройки',
});

export const lCancel = lang.lCancel;
export const lOk = lang.lOk;
export const lReset = lang.lReset;

// Tab 1 - Game

export const lGame = DefinedLocalization.define({
	default: 'Game',
	ru: 'Игра',
});
export const lPreferredLanguage = DefinedLocalization.define({
	default: 'Preferred language',
	ru: 'Предпочтительный язык',
});
export const lIgnorePartyInvites = DefinedLocalization.define({
	default: 'Ignore party invites',
	ru: 'Игнорировать приглашения в пати',
});
export const lIgnorePartyInvitesHelp = DefinedLocalization.define({
	default: 'Useful when other players bother you with unwanted party invites (does not apply to friends)',
	ru: 'Включите, если вам надоедают запросы приглашений в пати (не работает на друзей)',
});
export const lIgnoreItemGifts = DefinedLocalization.define({
	default: 'Ignore item gifts',
	ru: 'Игнорировать подарки',
});
export const lIgnoreItemGiftsHelp = DefinedLocalization.define({
	default: 'Useful when other players bother you with unwanted gifts (does not apply to friends)',
	ru: 'Включите, если вам надоедают запросы на передачу предметов от других игроков (не работает на друзей)',
});
export const lIgnoreFriendRequest = DefinedLocalization.define({
	default: 'Ignore friend request',
	ru: 'Игнорировать запросы на добавление в друзья',
});
export const lIgnoreFriendRequestHelp = DefinedLocalization.define({
	default: 'Useful when other players bother you with unwanted friend requests',
	ru: 'Включите, если другие игроки отправляют вам надоедливые запросы на дружбу',
});
export const lSeeThroughObjects = DefinedLocalization.define({
	default: 'See through obstacles',
	ru: 'Видеть сквозь препятствия',
});
export const lSeeThroughObjectsHelp = DefinedLocalization.define({
	default: 'Makes all obstacles transparent',
	ru: 'Делает все препятствия прозрачными',
});
export const lPreferWalkingToRunning = DefinedLocalization.define({
	default: 'Prefer walking to running',
	ru: 'Ходьба вместо бега',
});
export const lPreferWalkingToRunningHelp = DefinedLocalization.define({
	default: 'Uses walking speed by default and run when pressing shift key',
	ru: 'По умолчанию будет использоваться ходьба, а бег включается при нажатии клавиши Shift',
});

//Tab 2 - Graphic

export const lGraphics = DefinedLocalization.define({
	default: 'Graphics',
	ru: 'Графика',
});
export const lGraphicsQuality = DefinedLocalization.define({
	default: 'Graphics quality',
	ru: 'Качество графики',
});

export const lWeatherDetails = DefinedLocalization.define({
	default: 'Weather details',
	ru: 'Детализация погоды',
});

export const lGraphicOnlyAvailableInGame = DefinedLocalization.define({
	default: 'Some graphic settings are only available in game',
	ru: 'Некоторые настройки графики доступны только в игре',
});

export const lHight = lang.lHigh;
export const lMedium = lang.lMedium;
export const lLow = lang.lLow;
export const lMinimal = lang.lMinimal;
export const lNone = lang.lNone;
export const lUndefined = lang.lUndefined;

export const lDisableFlashes = DefinedLocalization.define({
	default: 'Disable flashes',
	ru: 'Отключить мерцание',
});

export const lDisableFlashesHelp = DefinedLocalization.define({
	default: 'It\'s recommended to have this option on if you have epilepsy',
	ru: 'Рекомендуется в случае наличия у вас эпилепсии',
});

export const lScreenEffect = DefinedLocalization.define({
	default: 'Screen effect',
	ru: 'Эффекты экрана',
});
export const lScreenEffectHelp = DefinedLocalization.define({
	default: 'Visual effects such as screen being wavy when drunk',
	ru: 'Визуальные эффекты наподобие волнистости при опьянении',
});
export const lBrightNight = DefinedLocalization.define({
	default: 'Brighter darkness',
	ru: 'Яркая тьма',
});
export const lBrightNightHelp = DefinedLocalization.define({
	default: 'Increases brightness of the game at night and in dark areas',
	ru: 'Увеличивает яркость игры в тёмных местах и во время ночи',
});
export const lPowerSaving = DefinedLocalization.define({
	default: 'Power saving mode',
	ru: 'Режим энергосбережения',
});
export const lPowerSavingHelp = DefinedLocalization.define({
	default: 'Reduces frame rate to extend battery life and reduce CPU overheating',
	ru: 'Снижает частоту кадров чтобы продлить длительность работы батареи и уменьшить перегрев процессора',
});
export const lStats = DefinedLocalization.define({
	default: 'Show statistics',
	ru: 'Отображать статистику',
});
export const lStatsHelp = DefinedLocalization.define({
	default: 'Show rendering and network stats, also shows your current coordinates',
	ru: 'Отображение статистики рендеринга и сети, а также показывает ваши координаты',
});
export const lShowFps = DefinedLocalization.define({
	default: 'Show FPS',
	ru: 'Показать FPS',
});
export const lShowFpsHelp = DefinedLocalization.define({
	default: 'Show FPS counter',
	ru: 'Показать счётчик FPS',
});
export const lHideHud = DefinedLocalization.define({
	default: 'Dynamic HUD',
	ru: 'Динамический интерфейс',
});
export const lHideHudHelp = DefinedLocalization.define({
	default: 'Automatically hides some UI elements when they are not in use',
	ru: 'Автоматическое скрытие частей интерфейса когда они не используются',
});

export const lTouchHud = DefinedLocalization.define({
	default: 'Disable advanced touch HUD',
	ru: 'Отключить продвинутый интерфейс',
});

export const lTouchHudHelp = DefinedLocalization.define({
	default: 'Enables/Disables advanced touch joystick HUD',
	ru: 'Включает/выключает продвинутое управление джойстиком',
});

export const lGpu = DefinedLocalization.define({
	default: 'GPU',
	ru: 'Графический процессор',
});

export const lGpuNotice = DefinedLocalization.define({
	default: 'Note that your browser might incorrectly report the model of your GPU',
	ru: 'Заметка: ваш браузер может отображать неверную модель вашего графического процессора',
});

//Tab 3 - Chat

export const lChat = DefinedLocalization.define({
	default: 'Chat',
	ru: 'Чат',
});

export const lHideAllChat = DefinedLocalization.define({
	default: 'Hide all chat messages',
	ru: 'Скрыть все сообщения чата',
});
export const lHideAllChatHelp = DefinedLocalization.define({
	default: 'Don\'t show any chat messages',
	ru: 'Не показывать сообщения чата',
});
export const lHideAllPublicChatMessages = DefinedLocalization.define({
	default: 'Hide all public chat messages',
	ru: 'Скрыть все сообщения общего чата',
});
export const lHideAllPublicChatMessagesHelp = DefinedLocalization.define({
	default: 'Only party chat, whispers and messages from friends will be visible',
	ru: 'Будет виден только пати чат, шёпот и сообщения от друзей',
});
export const lOnlyAllowWhispersFromFriends = DefinedLocalization.define({
	default: 'Only allow whispers from friends',
	ru: 'Разрешить шёпот только от друзей',
});
export const lOnlyAllowWhispersFromFriendsHelp = DefinedLocalization.define({
	default: 'Don\'t show any whispers from players who are not on your friends list',
	ru: 'Не показывать шёпот игроков, которых нет в вашем списке друзей',
});
export const lTalkManipulation = DefinedLocalization.define({
	default: 'Talk manipulation',
	ru: 'Обработка сообщений',
});
export const lTalkManipulationHelp = DefinedLocalization.define({
	default: 'This will change your messages if you are drunk or have other effects on you',
	ru: 'Эта функция будет изменять ваши сообщения если у вас опьянение',
});
export const lShowTypingBubble = DefinedLocalization.define({
	default: 'Show typing bubble',
	ru: 'Отображать индикатор набора текста',
});
export const lShowTypingBubbleHelp = DefinedLocalization.define({
	default: 'Displays typing bubble when you are typing a message',
	ru: 'Отображает индикатор набора сообщения над вашим персонажем когда вы печатаете',
});

export const lTimestamp = DefinedLocalization.define({
	default: 'Timestamp',
	ru: 'Отметка времени',
});

//none

export const lTwelveHourFormat = DefinedLocalization.define({
	default: '12-hour format',
	ru: '12-часовой формат',
});
export const lTwentyTwoHourFormat = DefinedLocalization.define({
	default: '24-hour format',
	ru: '24-часовой формат',
});
export const lTimestampHelp = DefinedLocalization.define({
	default: 'Displays a timestamp in front of chatlog messages',
	ru: 'Отображает отметку времени перед сообщениями чата',
});
export const lChatlogBackgroundOpacity = DefinedLocalization.define({
	default: 'Chatlog background opacity',
	ru: 'Прозрачность фона чата',
});
export const lChatlogBackgroundOpacityHelp = DefinedLocalization.define({
	default: 'Changes chatlog background to make it more readable or less obtrusive',
	ru: 'Изменяет прозрачность фон чата',
});
export const lChatLogRange = DefinedLocalization.define({
	default: 'Chatlog range',
	ru: 'Диапазон чата',
});
export const lEntireScreen = DefinedLocalization.define({
	default: 'entire screen',
	ru: 'Весь экран',
});
export const lTiles = DefinedLocalization.define({
	default: 'tiles',
	ru: 'тайлов',
});
export const lChatLogRangeHelp = DefinedLocalization.define({
	default: 'Only show messages in chatlog from players near you (doesn\'t affect party chat or whispers)',
	ru: 'Показывает в чате сообщения только от игроков которые находятся рядом с вами (не влияет на пати чат и шёпот)',
});

//Tab 4 - Filters

export const lFilters = DefinedLocalization.define({
	default: 'Filters',
	ru: 'Фильтры',
});
export const lFilterRussianChat = DefinedLocalization.define({
	default: 'Filter russian chat',
	ru: 'Фильтровать русский чат',
});
export const lFilterRussianChatHelp = DefinedLocalization.define({
	default: 'Hide all messages containing russian alphabet',
	ru: 'Скрыть все сообщения, содержащие русский алфавит',
});

export const lFilterBadWords = DefinedLocalization.define({
	default: 'Filter bad words',
	ru: 'Фильтровать плохие слова',
});
export const lFilterBadWordsHelp = DefinedLocalization.define({
	default: 'Censors swear words and other harmful phrases in the chat',
	ru: 'Скрывает ругательства и прочие плохие слова в чате',
});
export const lFilterCustom = DefinedLocalization.define({
	default: 'Custom chat filter',
	ru: 'Пользовательский фильтр чата',
});
export const lFilterHelp = DefinedLocalization.define({
	default: 'Space separated list of words to filter.\nAll chat messages containing listed words will be hidden.\nDoes not affect party chat or whispers from friends',
	ru: 'Список слов для фильтрации, разделённых пробелами.\nВсе сообщения чата, содержащие указанные слова, будут скрыты.\nНе влияет на пати чат и шёпот от друзей',
});

//Tab 5 - Controls

export const lControls = DefinedLocalization.define({
	default: 'Controls',
	ru: 'Управление',
});
export const lDisableGamepadControls = DefinedLocalization.define({
	default: 'Disable gamepad controls',
	ru: 'Отключить управление геймпадом',
});
export const lDisableGamepadControlsHelp = DefinedLocalization.define({
	default: 'Useful if gamepad controls are causing issues with the game',
	ru: 'Полезно, если элементы управления геймпада вызывают проблемы с игрой',
});
export const lDisableFunctionKeys = DefinedLocalization.define({
	default: 'Disable function keys (F1-F12)',
	ru: 'Отключить функциональные клавиши (F1-F12)',
});
export const lDisableFunctionKeysHelp = DefinedLocalization.define({
	default: 'Useful if you\'re using function keys in a way that conflicts with game controls',
	ru: 'Полезно, если вы используете функциональные клавиши таким образом, который конфликтует с элементами управления игрой',
});
export const lDisableDoubleClickToLook = DefinedLocalization.define({
	default: 'Disable double click to look',
	ru: 'Отключить двойной клик для изменить положения глаз',
});
export const lDisableDoubleClickToLookHelp = DefinedLocalization.define({
	default: 'Disables double click/tap changing eye direction',
	ru: 'Отключает изменение направления глаз при двойном нажатии',
});
export const lDisableInvItemPickups = DefinedLocalization.define({
	default: 'Disable item pickups',
	ru: 'Отключить поднятие предметов',
});
export const lDisableInvItemPickupsHelp = DefinedLocalization.define({
	default: 'Enables/Disables dropped inventory item pickups',
	ru: 'Включает/выключает возможность подбора предметов инвентаря с земли',
});
export const lDisableHouseToolsShortcuts = DefinedLocalization.define({
	default: 'Disable house tools shortcuts',
	ru: 'Отключить горячие клавиши инструментов для дома',
});
export const lDisableHouseToolsShortcutsHelp = DefinedLocalization.define({
	default: 'Disable holding house tools with keys',
	ru: 'Отключает быструю экипировку инструментов для дома при помощи клавиатуры',
});
export const lDisableInvItemRendering = DefinedLocalization.define({
	default: 'Disable item rendering',
	ru: 'Отключить отображение предметов',
});
export const lDisableInvItemRenderingHelp = DefinedLocalization.define({
	default: 'Enables/Disables dropped inventory items rendering',
	ru: 'Включает/выключает отображение выброшенных на землю предметов инвентаря',
});

export const lDisableDoubleTapToSprint = DefinedLocalization.define({
	default: 'Disable quick sprint',
	ru: 'Отключить быстрый спринт',
});

export const lDisableDoubleTapToSprintHelp = DefinedLocalization.define({
	default: 'Enables/Disables double press to sprint',
	ru: 'Включает/выключает спринт двойным нажатием',
});


export const lVibrate = DefinedLocalization.define({
	default: 'Device vibrate',
	ru: 'Вибрация устройства',
});

export const lVibrateHelp = DefinedLocalization.define({
	default: 'Enables/Disables vibration actuators if your device supports it',
	ru: 'Включает/выключает вибрацию если ваше устройство это поддерживает',
});

//Tab 5 - Keybinds

export const lKeybinds = DefinedLocalization.define({
	default: 'Keybinds',
	ru: 'Клавиатура',
});

export const lSetupKeybinds = DefinedLocalization.define({
	default: 'Setup keybinds',
	ru: 'Настройка клавиш',
});

export const lSmoothCam = DefinedLocalization.define({
	default: 'Smooth camera',
	ru: 'Плавная камера',
});

export const lSmoothCamHelp = DefinedLocalization.define({
	default: 'Enables/Disables camera movement animation',
	ru: 'Включает/выключает движение анимации камеры',
});

export const lAudio = DefinedLocalization.define({
	default: 'Audio',
	ru: 'Звук',
});

export const lMasterVolume = DefinedLocalization.define({
	default: 'Master volume',
	ru: 'Основная громкость',
});

export const lMusicVolume = DefinedLocalization.define({
	default: 'Music volume',
	ru: 'Громкость музыки',
});

export const lEntitiesVolume = DefinedLocalization.define({
	default: 'Entities volume',
	ru: 'Громкость сущностей',
});

export const lNotificationVolume = DefinedLocalization.define({
	default: 'Notification volume',
	ru: 'Громкость уведомлений',
});


export const lVolumeSettingsTitle = DefinedLocalization.define({
	default: 'Volume settings',
	ru: 'Настройки громкости'
});

export const lAmbientVolume = DefinedLocalization.define({
	default: 'Ambient volume',
	ru: 'Громкость окружения',
});

export const lUIVolume = DefinedLocalization.define({
	default: 'UI volume',
	ru: 'Громкость интерфейса',
});

export const lAudioStereoMode = DefinedLocalization.define({
	default: 'Stereo mode',
	ru: 'Стерео режим',
});

export const lAudioStereoOnPlayer = DefinedLocalization.define({
	default: 'On player',
	ru: 'Игрок',
});


export const lAudioStereoOnCamera = DefinedLocalization.define({
	default: 'On camera',
	ru: 'Камера',
});

export const lAudioFocusLoss = DefinedLocalization.define({
	default: 'On focus lost (alt-tab)',
	ru: 'При потере фокуса',
});

export const lMuteAll = DefinedLocalization.define({
	default: 'Mute everything',
	ru: 'Заглушить всё',
});

export const lMuteAllKeepMusic = DefinedLocalization.define({
	default: 'Keep music',
	ru: 'Не отключать музыку',
});

export const lMuteAllKeepNotifications = DefinedLocalization.define({
	default: 'Keep notifications',
	ru: 'Не отключать уведомления',
});

export const lMuteAllKeepNotificationsAndMusic = DefinedLocalization.define({
	default: 'Keep notification and music',
	ru: 'Не отключать уведомления и музыку',
});

export const lAudioEngine = DefinedLocalization.define({
	default: 'Audio engine',
	ru: 'Звуковой движок',
});

export const lAudioEngineHelp = DefinedLocalization.define({
	default: 'Enable or disable game\'s sound system',
	ru: 'Включить или отключить звуковую систему игры',
});


