import { definedLocalization } from '../client/gameUtils';
import { Season, Holiday } from './interfaces';

export const SEASON: Season = Season.Spring;
export const HOLIDAY: Holiday = Holiday.None;

export const SECOND = 1000;
export const MINUTE = SECOND * 60;
export const HOUR = MINUTE * 60;
export const DAY = HOUR * 24;
export const WEEK = DAY * 7;
export const MONTH = DAY * 30;
export const YEAR = DAY * 365;

export const BATCH_VERTEX_CAPACITY_MAX = 16384;

export const MAX_VELOCITY = 16; // do not change

export const NEW_ACCOUNT_PONY_NAME = 'Pony';

export const PONY_TYPE = 1;
export const PONY_SPEED_SPRINT = 6; // tiles per sec
export const PONY_SPEED_TROT = 4; // tiles per sec
export const PONY_SPEED_WALK = 1.75; // tiles per sec
export const PONY_IN_WATER_HEIGHT = -0.25;

export const SAYS_TIME_MIN = 5; // sec
export const SAYS_TIME_MAX = 8; // sec

export const TILE_CHANGE_RANGE = 25;

export const EXPRESSION_TIMEOUT = 7000; // ms
export const FLY_DELAY = 0.4; // sec

export const SERVER_FPS = 10;

export const AFK_TIMEOUT = {
	default: 15 * MINUTE,
	Sup1: 30 * MINUTE,
	Sup2: 45 * MINUTE,
	Sup3: 75 * MINUTE,
};
export const REMOVE_TIMEOUT = 15 * MINUTE;
export const REMOVE_INTERVAL = 1 * MINUTE;
export const MAP_DISCARD_TIMEOUT = 15 * MINUTE;
export const MAP_SWITCH_DELAY = 1 * SECOND;
export const MAP_SWITCHES_PER_UPDATE = 1;
export const JOINS_PER_UPDATE = 1;

export const LIGHT_VOLUME_SCALE = 0.895;

export const DEFAULT_CHATLOG_OPACITY = 35;
export const MAX_CHATLOG_RANGE = 13;
export const MIN_CHATLOG_RANGE = 2;

export function isChatlogRangeUnlimited(range: number | undefined) {
	return !range || range < MIN_CHATLOG_RANGE || range >= MAX_CHATLOG_RANGE;
}

export const WATER_FPS = 6;
export const WATER_HEIGHT = [0, -1, -2, -1];

export const CM_SIZE = 5;
export const MIN_SCALE = 1;
export const MAX_SCALE = 8;

export const SAY_MAX_LENGTH = 256;
export const PLAYER_NAME_MAX_LENGTH = 30;
export const PLAYER_DESC_MAX_LENGTH = 60;
export const ACCOUNT_NAME_MIN_LENGTH = 1;
export const ACCOUNT_NAME_MAX_LENGTH = 32;
export const MAX_FILTER_WORDS_LENGTH = 1000;
export const PARTY_LIMIT = {
	default: 50,
	sup1: 55,
	sup2: 65,
	sup3: 100,
};
export const FRIENDS_LIMIT = {
	default: 250,
	sup2: 300,
	sup3: 350,
};

export const HIDE_LIMIT = 1000;
export const UNHIDE_TIMEOUT = HOUR;
export const MIN_HIDE_TIME = HOUR;
export const MAX_HIDE_TIME = 10 * DAY;

export const SWAP_TIMEOUT = 1000;
export const MAP_LOAD_SAVE_TIMEOUT = 5000;

export const HIDES_PER_PAGE = 20;

export const INVENTORY_ROW_SIZE = 12;
export const SUPPORTED_INV_ROWS = {
	default: 2,
	supporter1: 3,
	supporter2: 4,
	supporter3: 5,
};

export const INV_DEFAULT_STACK = 1;
export const INV_DESPAWN_TIME = 2 * MINUTE;

export const FREE_ITEMS_COOLDOWN = 2 * MINUTE;

export const LATEST_CHARACTER_LIMIT = 10;
export const BASE_CHARACTER_LIMIT = 1000;
export const ADDITIONAL_CHARACTERS_SUPPORTER0 = 100;
export const ADDITIONAL_CHARACTERS_SUPPORTER1 = 200;
export const ADDITIONAL_CHARACTERS_SUPPORTER2 = 300;
export const ADDITIONAL_CHARACTERS_SUPPORTER3 = 450;
export const ADDITIONAL_CHARACTERS_PAST_SUPPORTER = 50;

export const ADDITIONAL_INVENTORY_SUPPORTER1 = 12;
export const ADDITIONAL_INVENTORY_SUPPORTER2 = 24;
export const ADDITIONAL_INVENTORY_SUPPORTER3 = 36;

export const ADDITIONAL_AFK_SUPPORTER1 = 15;
export const ADDITIONAL_AFK_SUPPORTER2 = 30;
export const ADDITIONAL_AFK_SUPPORTER3 = 60;

export const ADDITIONAL_PARTYPRESERVE_SUPPORTER2 = 3;
export const ADDITIONAL_PARTYPRESERVE_SUPPORTER3 = 7;

export const ADDITIONAL_FRIENDS_SUPPORTER2 = 50;
export const ADDITIONAL_FRIENDS_SUPPORTER3 = 100;

export const ADDITIONAL_PARTYMEMBERS_SUPPORTER1 = 5;
export const ADDITIONAL_PARTYMEMBERS_SUPPORTER2 = 15;
export const ADDITIONAL_PARTYMEMBERS_SUPPORTER3 = 50;

export const ACTIONS_LIMIT = 50;
export const COMMAND_ACTION_TIME_DELAY = 1000;

export const ENTITY_TYPE_LIMIT = 0xffff;

export const MAIN_ENTITY_LIMIT = 1;

export const CAMERA_WIDTH_MIN = 64;
export const CAMERA_WIDTH_MAX = 0xbff; // 3071
export const CAMERA_HEIGHT_MIN = 64;
export const CAMERA_HEIGHT_MAX = 0x7ff; // 2047

export const blinkFps = 24;
export const tileWidth = 32;
export const tileHeight = 24;
export const tileElevation = 20; // 24;

export const REGION_SIZE = 8; // in tiles
export const REGION_WIDTH = REGION_SIZE * tileWidth;
export const REGION_HEIGHT = REGION_SIZE * tileHeight;
export const REGION_BORDER = 1; // in tiles
export const TILES_RESTORE_MIN_SEC = 8; // max: TILES_RESTORE_MAX_SEC - 1
export const TILES_RESTORE_MAX_SEC = 15; // max: 255

export const PONY_INFO_KEY = 0x76;

export const MIN_ADULT_AGE = 13;
export const REQUEST_DATE_OF_BIRTH = true;

//effects
export const MAX_DRUNK = 10;
export const DRUNK_ANIMATION = Math.round(MAX_DRUNK * 0.5);

export const MAX_GHOSTING = 10;

export const EDITOR_SELECTION_SENSITIVITY = 2;
export const MAX_EDITOR_BRUSH_SIZE = 2;
export const WATER_SURFACE_DEPTH = 2;
export const MAX_MONEY_TRANSFER = 100;

export const TIMEOUTS = [
	{ value: MINUTE * 10, label: '10 minutes' },
	{ value: MINUTE * 30, label: '30 minutes' },
	{ value: HOUR * 1, label: '1 hour' },
	{ value: HOUR * 3, label: '3 hours' },
	{ value: HOUR * 5, label: '5 hours' },
	{ value: HOUR * 12, label: '12 hours' },
	{ value: DAY * 1, label: '1 day' },
	{ value: DAY * 3, label: '3 days' },
	{ value: WEEK * 1, label: '1 week' },
	{ value: WEEK * 2, label: '2 weeks' },
	{ value: MONTH * 1, label: '1 month' },
];

export const ALERT_EXPIRES = [
	{ name: '5m', length: 5 * MINUTE },
	{ name: '10m', length: 10 * MINUTE },
	{ name: '30m', length: 30 * MINUTE },
	{ name: '1h', length: HOUR },
	{ name: '3h', length: 3 * HOUR },
	{ name: '5h', length: 5 * HOUR },
	{ name: '12h', length: 12 * HOUR },
	{ name: '1d', length: DAY },
	{ name: '2d', length: 2 * DAY },
	{ name: '3d', length: 3 * DAY },
	{ name: '4d', length: 4 * DAY },
	{ name: '5d', length: 5 * DAY },
	{ name: '7d', length: 7 * DAY },
	{ name: '2w', length: 2 * WEEK },
];

export const MONTH_NAMES_EN = [
	'January',
	'February ',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
];

export const OFFLINE_PONY = 'FAKVlZUvLy82QIxojQAn4ADAAYQBQQGCA4ACCIiiKCA=';
export const SUPPORTER_PONY = 'IAfz9PUFLUnapSD/1wD5aFT/////+e5jAKgpgAJGQlYAIFySAAYABrhnrdCeWGH2ATwBwSgkugAGqFtQtqFtQACA';
export const DISCORD_PONY = 'IA1yidplAf/U7f/u+P/09vfb8P/h8v8sLjIgIiUvMTY2OT+Xp+Fpa3RnkJBBGIE1ABP/gAHAAPQKANFQ/0xUA2V2P+CKgG6I5/wQDAogCM4ARRgBOKAKogULmfANAXM3f4AkcziCGvz/gNAN0A0N0N0NAN0A0A==';
export const WHISKEY_SHOT_PONY = 'IBjUroJcOSrm2cSij0UiIiKUNzdzJyd8KyuGNDR6LS3f2cXPx63KwqjDup+ckW07OztORj+DNxvXrSRMTExhXlJHQDpCOzXGrk93pKQAUhAIAyAAV6ACf/AAOAAcIAG3RIHQbwhMUmV8EAwEEJCr4QaAtjXPD/GAEMUARoREJLn4YSLo1CEFG1+IAc+Xj+A=';

/**
 * @deprecated won't work after October 10th
 */

const SUPPORTER_REWARDS_COMMON = SERVER ? [] : [
	definedLocalization.define({
		default: `In-game supporter tag`,
		ru: `Внутреигровой тег саппортера`
	}),
	definedLocalization.define({
		default: `Supporter chat color`,
		ru: `Цвет текста чата саппортера`
	}),
	definedLocalization.define({
		default: `Access to pony exports`,
		ru: `Доступ к экспорту персонажей`
	}),
];

const SUPPORTER_REWARDS_MORE = SERVER ? [] : [
	definedLocalization.define({
		default: `Access to private Discord chats`,
		ru: `Доступ к саппортерским каналам на сервере в Discord`,
	}),
	definedLocalization.define({
		default: `Early access to new and experimental features`,
		ru: `Ранний доступ к новым и эксперементальным функциям`,
	}),
	definedLocalization.define({
		default: `Ability to change party island weather using /weather command`,
		ru: `Возможность изменения погоды на пати-острове командой /weather`,
	}),
];


export const SUPPORTER_REWARDS = SERVER ? [] : [
	[
		definedLocalization.define({
			default: `${ADDITIONAL_CHARACTERS_SUPPORTER0} additional slots for saving ponies`,
			ru: `${ADDITIONAL_CHARACTERS_SUPPORTER0} дополнительных слотов для сохранения персонажей`
		}),
		definedLocalization.define({
			default: `Access to pony exports`,
			ru: 'Доступ к экспорту персонажей'
		}),
	],
	[
		...SUPPORTER_REWARDS_COMMON,
		definedLocalization.define({
			default: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER1} additional slots for party members`,
			ru: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER1} дополнительных слотов для участников пати`
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_AFK_SUPPORTER1} additional minutes to AFK timeout`,
			ru: `${ADDITIONAL_AFK_SUPPORTER1} дополнительных минут таймаута AFK`
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_CHARACTERS_SUPPORTER1} additional slots for saving ponies`,
			ru: `${ADDITIONAL_CHARACTERS_SUPPORTER1} дополнительных слотов для сохранения персонажей`
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_INVENTORY_SUPPORTER1} additional slots for inventory`,
			ru: `${ADDITIONAL_INVENTORY_SUPPORTER1} дополнительных слотов для инвентаря`
		}),
	],
	[
		...SUPPORTER_REWARDS_COMMON,
		...SUPPORTER_REWARDS_MORE,
		definedLocalization.define({
			default: `${ADDITIONAL_FRIENDS_SUPPORTER2} additional slots for friends`,
			ru: `${ADDITIONAL_FRIENDS_SUPPORTER2} дополнительных слотов для списка друзей`,
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER2} additional slots for party members`,
			ru: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER2} дополнительных слотов для участников пати`,
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_PARTYPRESERVE_SUPPORTER2} additional days to preserving existing party`,
			ru: `${ADDITIONAL_PARTYPRESERVE_SUPPORTER2} дополнительных дней для сохранения пати`,
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_AFK_SUPPORTER2} additional minutes to AFK timeout`,
			ru: `${ADDITIONAL_AFK_SUPPORTER2} дополнительных минут таймаута AFK`,
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_CHARACTERS_SUPPORTER2} additional slots for saving ponies`,
			ru: `${ADDITIONAL_CHARACTERS_SUPPORTER2} дополнительных слотов для сохранения персонажей`,
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_INVENTORY_SUPPORTER2} additional slots for inventory`,
			ru: `${ADDITIONAL_INVENTORY_SUPPORTER2} дополнительных слотов для инвентаря`,
		}),
	],
	[
		...SUPPORTER_REWARDS_COMMON,
		...SUPPORTER_REWARDS_MORE,
		definedLocalization.define({
			default: `${ADDITIONAL_FRIENDS_SUPPORTER3} additional slots for friends`,
			ru: `${ADDITIONAL_FRIENDS_SUPPORTER3} дополнительных слотов для списка друзей`,
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER3} additional slots for party members`,
			ru: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER3} дополнительных слотов для участников пати`,
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_PARTYPRESERVE_SUPPORTER3} additional days to preserving existing party`,
			ru: `${ADDITIONAL_PARTYPRESERVE_SUPPORTER3} дополнительных дней для сохранения пати`,
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_AFK_SUPPORTER3} additional minutes to AFK timeout`,
			ru: `${ADDITIONAL_AFK_SUPPORTER3} дополнительных минут таймаута AFK`,
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_CHARACTERS_SUPPORTER3} additional slots for saving ponies`,
			ru: `${ADDITIONAL_CHARACTERS_SUPPORTER3} дополнительных слотов для сохранения персонажей`,
		}),
		definedLocalization.define({
			default: `${ADDITIONAL_INVENTORY_SUPPORTER3} additional slots for inventory`,
			ru: `${ADDITIONAL_INVENTORY_SUPPORTER3} дополнительных слотов для инвентаря`,
		}),
	],
];

export const SUPPORTER_REWARDS_LIST = SERVER ? [] : [
	...SUPPORTER_REWARDS_COMMON,
	...SUPPORTER_REWARDS_MORE,
	definedLocalization.define({
		default: `Additional slots for saving ponies`,
		ru: `Дополнительные слоты для сохранения персонажей`,
	}),
	definedLocalization.define({
		default: `Additional slots for inventory`,
		ru: `Дополнительные слоты для инвентаря`,
	}),
];

export const PAST_SUPPORTER_REWARDS = SERVER ? [] : [
	definedLocalization.define({
		default: `${ADDITIONAL_CHARACTERS_PAST_SUPPORTER} additional slots for saving ponies`,
		ru: `${ADDITIONAL_CHARACTERS_PAST_SUPPORTER} дополнительных слотов для сохранения персонажей`,
	}),
];

export const GENERAL_RULES = [
	`Be kind to others`,
    `Don't spam the chat`,
    `Don't create multiple accounts`,
    `Don't modify the game with any kind of scripts`,
    `Don't abuse bugs or glitches`,
    `Don't disrupt other people's RP's`,
    `Any form of public ERP is forbidden`,
	`Under no circumstances are you allowed to claim territories or areas on the map`,
	`Any faction that currently exists in FoE is open to anyone`,
	`All factions are equal`,
    `Many cases of "adult roleplays" are forbidden and may lead to a permanent ban. You have been warned`,
	`Don't encourage others to violate these rules`,
    `Violation of the rules may result in temporary or permanent ban`,
];

export const RU_GENERAL_RULES = [
	`Веди себя хорошо`,
    `Не спамь чат`,
    `Не создавай несколько аккаунтов`,
    `Не используй какого либо рода скрипты`,
    `Не пользуйся багами или глюками`,
    `Не мешай другим людям ролить`,
    `Множество ролевых "для взрослых" оканчивается блокировкой. Воздержись от подобного. Тебя предупредили.`,
	`Ни при каких обстоятельствах не разрешено присваивать себе территории карты`,
	`Любая фракция, существующая в FoE, открыта для всех`,
	`Все фракции равны`,
    `Множество видов ролевых "для взрослых" запрещено и может привести к блокировке навсегда. Тебя предупредили`,
	`Не подталкивай остальных нарушать эти правила`,
    `Нарушения этих правил могут привести блокировке на время или навсегда`,
];


export const PARTY_MAP_HOUSE_LIMITS = {
	base: 200,
	supporter1: 250,
	supporter2: 325,
	supporter3: 400,
};

export const TOSDate = 'June 11, 2021';
