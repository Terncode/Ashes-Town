import { DefinedLocalization } from '../../common/localization';
import { ADDITIONAL_AFK_SUPPORTER1, ADDITIONAL_AFK_SUPPORTER2, ADDITIONAL_AFK_SUPPORTER3,
	ADDITIONAL_CHARACTERS,
	ADDITIONAL_CHARACTERS_PAST_SUPPORTER, ADDITIONAL_FRIENDS_SUPPORTER2,
	ADDITIONAL_FRIENDS_SUPPORTER3, ADDITIONAL_INVENTORY_SUPPORTER1, ADDITIONAL_INVENTORY_SUPPORTER2,
	ADDITIONAL_INVENTORY_SUPPORTER3, ADDITIONAL_PARTYMEMBERS_SUPPORTER1,
	ADDITIONAL_PARTYMEMBERS_SUPPORTER2, ADDITIONAL_PARTYMEMBERS_SUPPORTER3, ADDITIONAL_PARTYPRESERVE_SUPPORTER2,
	ADDITIONAL_PARTYPRESERVE_SUPPORTER3,
	SupporterTier
} from '../../common/constants';

const SUPPORTER_REWARDS_COMMON = [
	DefinedLocalization.define({
		default: `In-game supporter tag`,
		ru: `Внутреигровой тэг саппортера`
	}),
	DefinedLocalization.define({
		default: `Supporter chat color`,
		ru: `Цвет текста чата саппортера`
	}),
	DefinedLocalization.define({
		default: `Access to pony exports`,
		ru: `Доступ к экспорту персонажей`
	}),
];

const SUPPORTER_REWARDS_MORE = [
	DefinedLocalization.define({
		default: `Access to private Discord chats`,
		ru: `Доступ к саппортерским каналам на сервере в Discord`,
	}),
	DefinedLocalization.define({
		default: `Early access to new and experimental features`,
		ru: `Ранний доступ к новым и эксперементальным функциям`,
	}),
	DefinedLocalization.define({
		default: `Ability to change party island weather using /weather command`,
		ru: `Возможность изменения погоды на пати-острове командой /weather`,
	}),
];


export const lSupporterRewards = [
	[
		DefinedLocalization.define({
			default: `${ADDITIONAL_CHARACTERS[SupporterTier.SupporterTier0]} additional slots for saving ponies`,
			ru: `${ADDITIONAL_CHARACTERS[SupporterTier.SupporterTier0]} дополнительных слотов для сохранения персонажей`
		}),
		DefinedLocalization.define({
			default: `Access to pony exports`,
			ru: 'Доступ к экспорту персонажей'
		}),
	],
	[
		...SUPPORTER_REWARDS_COMMON,
		DefinedLocalization.define({
			default: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER1} additional slots for party members`,
			ru: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER1} дополнительных слотов для участников пати`
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_AFK_SUPPORTER1} additional minutes to AFK timeout`,
			ru: `${ADDITIONAL_AFK_SUPPORTER1} дополнительных минут таймаута AFK`
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_CHARACTERS[SupporterTier.SupporterTier1]} additional slots for saving ponies`,
			ru: `${ADDITIONAL_CHARACTERS[SupporterTier.SupporterTier1]} дополнительных слотов для сохранения персонажей`
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_INVENTORY_SUPPORTER1} additional slots for inventory`,
			ru: `${ADDITIONAL_INVENTORY_SUPPORTER1} дополнительных слотов для инвентаря`
		}),
	],
	[
		...SUPPORTER_REWARDS_COMMON,
		...SUPPORTER_REWARDS_MORE,
		DefinedLocalization.define({
			default: `${ADDITIONAL_FRIENDS_SUPPORTER2} additional slots for friends`,
			ru: `${ADDITIONAL_FRIENDS_SUPPORTER2} дополнительных слотов для списка друзей`,
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER2} additional slots for party members`,
			ru: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER2} дополнительных слотов для участников пати`,
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_PARTYPRESERVE_SUPPORTER2} additional days to preserving existing party`,
			ru: `${ADDITIONAL_PARTYPRESERVE_SUPPORTER2} дополнительных дней для сохранения пати`,
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_AFK_SUPPORTER2} additional minutes to AFK timeout`,
			ru: `${ADDITIONAL_AFK_SUPPORTER2} дополнительных минут таймаута AFK`,
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_CHARACTERS[SupporterTier.SupporterTier2]} additional slots for saving ponies`,
			ru: `${ADDITIONAL_CHARACTERS[SupporterTier.SupporterTier2]} дополнительных слотов для сохранения персонажей`,
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_INVENTORY_SUPPORTER2} additional slots for inventory`,
			ru: `${ADDITIONAL_INVENTORY_SUPPORTER2} дополнительных слотов для инвентаря`,
		}),
		DefinedLocalization.define({
			default: `Access to our test server available at https://test.ashes.town`,
			ru: `Доступ к нашему тест-серверу доступному по https://test.ashes.town`,
		}),
	],
	[
		...SUPPORTER_REWARDS_COMMON,
		...SUPPORTER_REWARDS_MORE,
		DefinedLocalization.define({
			default: `${ADDITIONAL_FRIENDS_SUPPORTER3} additional slots for friends`,
			ru: `${ADDITIONAL_FRIENDS_SUPPORTER3} дополнительных слотов для списка друзей`,
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER3} additional slots for party members`,
			ru: `${ADDITIONAL_PARTYMEMBERS_SUPPORTER3} дополнительных слотов для участников пати`,
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_PARTYPRESERVE_SUPPORTER3} additional days to preserving existing party`,
			ru: `${ADDITIONAL_PARTYPRESERVE_SUPPORTER3} дополнительных дней для сохранения пати`,
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_AFK_SUPPORTER3} additional minutes to AFK timeout`,
			ru: `${ADDITIONAL_AFK_SUPPORTER3} дополнительных минут таймаута AFK`,
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_CHARACTERS[SupporterTier.SupporterTier3]} additional slots for saving ponies`,
			ru: `${ADDITIONAL_CHARACTERS[SupporterTier.SupporterTier3]} дополнительных слотов для сохранения персонажей`,
		}),
		DefinedLocalization.define({
			default: `${ADDITIONAL_INVENTORY_SUPPORTER3} additional slots for inventory`,
			ru: `${ADDITIONAL_INVENTORY_SUPPORTER3} дополнительных слотов для инвентаря`,
		}),
		DefinedLocalization.define({
			default: `Access to our test server available at https://test.ashes.town`,
			ru: `Доступ к нашему тест-серверу доступному по https://test.ashes.town`,
		}),
	],
];

export const lSupporterRewardsList = [
	...SUPPORTER_REWARDS_COMMON,
	...SUPPORTER_REWARDS_MORE,
	DefinedLocalization.define({
		default: `Additional slots for saving ponies`,
		ru: `Дополнительные слоты для сохранения персонажей`,
	}),
	DefinedLocalization.define({
		default: `Additional slots for inventory`,
		ru: `Дополнительные слоты для инвентаря`,
	}),
];

export const lPastSupporterRewards = [
	DefinedLocalization.define({
		default: `${ADDITIONAL_CHARACTERS_PAST_SUPPORTER} additional slots for saving ponies`,
		ru: `${ADDITIONAL_CHARACTERS_PAST_SUPPORTER} дополнительных слотов для сохранения персонажей`,
	}),
];

export const lSupporterThanks = DefinedLocalization.define({
	default: 'Thank you for supporting us!',
	ru: 'Благодарим за Вашу поддержку!'
});

export const lSupporterSuggestingSupporting = DefinedLocalization.define({
	default: 'Want to help the game?',
	ru: 'Хотите поддержать игру?',
});

export const lSupporterSuggestingDiscord = DefinedLocalization.define({
	default: 'Support us on Discord!',
	ru: 'Поддержите нас на Discord!'
});

export const lSupport = DefinedLocalization.define({
	default: 'Support',
	ru: 'Поддержите',
});
export const lOr = DefinedLocalization.define({
	default: 'or',
	ru: 'или',
});

