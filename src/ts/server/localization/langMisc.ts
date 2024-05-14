import { DefinedLocalization } from '../../common/localization';
import { currencyName, currencyNameRu1 } from './langMoneyTransfer';

export const lUnauthorizedApp = DefinedLocalization.define({
	default: [
		`Warning! You are using an unauthorized app!`,
		`This app cannot be trusted, may track your activity,`,
		`have malicious code, and show you unwanted advertisements`,
		`that prevent you from playing comfortably.`,
		`Access to the game using this app is restricted.`,
		`Please use your browser instead.`,
	].join('\n'),
	ru: [
		`Вы используете постороннее приложение для игры!`,
		`Данному приложению нельзя доверять,`,
		`оно может отслеживать ваши действия, а также`,
		`может показывать нежелательную рекламу.`,
		`Вход в игру через данное приложение заблокирован.`,
		`Пожалуйста, используйте браузер.`,
	].join('\n'),
});


export const lShrunkInventory = DefinedLocalization.define({
	default: 'You have lost your supporter inventory slots, removing any item from them will shrink your inventory.',
	ru: 'Вы потеряли свои саппортерские слоты инвентаря, удаление предметов из дополнительных слотов приведёт к уменьшению вашего инвентаря.'
});

// Player is about to die due to being high or drunk
export const lNotFeelingGood = DefinedLocalization.define({
	default: 'I don\'t feel so good...',
	ru: 'Что-то мне нехорошо...',
});


export const lNotAvailableAnymore = DefinedLocalization.define({
	default: 'Not available anymore',
	ru: 'Действие более недоступно'
});

export const lYouAlreadyHoldingInventoryItem = DefinedLocalization.define({
	default: 'You are holding inventory item',
	ru: 'Вы держите предмет инвентаря'
});

export const lYourMouthNotEmpty = DefinedLocalization.define({
	default: 'You are already holding something',
	ru: 'Вы уже что-то держите'
});

export const lTooFarAway = DefinedLocalization.define({
	default: 'You are too far away',
	ru: 'Вы находитесь слишком далеко'
});

export const lPlayerIsOffline = DefinedLocalization.define({
	default:  'Player is offline',
	ru: 'Игрок не в сети',
});

export const lYouDonNotHaveEnoughMoney = DefinedLocalization.define({
	default: `You don't have enough ${currencyName}`,
	ru: `У вас недостаточно ${currencyNameRu1}`,
});

export const lReachedRejectionLimit = DefinedLocalization.define({
	default: `Reached rejection limit`,
	ru: 'Достигнут лимит отказов'
});

export const lTargetPlayerIsTooFarAway = DefinedLocalization.define({
	default: 'Target player is too far away',
	ru: 'Выбранный игрок слишком далеко'
});

export const lDeathLandMine = DefinedLocalization.define({
	default: 'You died from stepping on a landmine! Watch your step next time.',
	ru: 'Вы умерли от взрыва мины! В следующий раз смотрите себе под ноги.',
});

export const lDeathAlcoholOverdose = DefinedLocalization.define({
	default: 'You died from drinking way more than necessary!',
	ru: 'Вы умерли от перебора алкоголя!',
});

export const lDeathMintAlsOverdose = DefinedLocalization.define({
	default: 'You died from a Mint-als overdose!',
	ru: 'Вы умерли от передозировки Минт-алками!',
});

export const lDeathOutOfHealth = DefinedLocalization.define({
	default: 'You ran out of health!',
	ru: 'У вас закончилось здоровье!',
});

export const lDeathOutOfBounds = DefinedLocalization.define({
	default: 'You have fallen into a third dimension and Death Grip\'s ghost has consumed your soul.',
	ru: 'Вы провалились в третье измерение и призрак Death Grip сожрал вашу душу.',
});

export const lDeathDrowned = DefinedLocalization.define({
	default: 'You drowned.',
	ru: 'Вы утонули.',
});

export const lDeathRadioActive = DefinedLocalization.define({
	default: 'You died from radiation.',
	ru: 'Вы умерли от радиации.',
});

export const lDeathDoor = DefinedLocalization.define({
	default: 'You got slammed by the door.',
	ru: 'Вас раздавила дверь.',
});
export const lDeathBoomgate = DefinedLocalization.define({
	default: 'You got slammed by the boom gate.',
	ru: 'Вас раздавил шлагбаум.',
});

export const lReceiveItemFailedInvHold = DefinedLocalization.define({
	default: 'Unable to receive item because you are holding an inventory item',
	ru: 'Невозможно принять предмет потому что вы держите инвентарный предмет'
});


export const lAllToysUnlockedOnGiftOpen = DefinedLocalization.define({
	default: 'You have all the toys, you should gift this to someone else!',
	ru: 'У вас открыты все игрушки, подарите это кому-нибудь другому!'
});

export const lKilledByNpc = DefinedLocalization.define({
	default: 'Slain by NPC.',
	ru: 'Вы были убиты NPC.'
});

export const lKilledByPlayer = DefinedLocalization.define({
	default: 'You got killed by $NAME.',
	ru: 'Вы были убиты игроком $NAME.'
});
