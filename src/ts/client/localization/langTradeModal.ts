import { DefinedLocalization } from '../../common/localization';

// Localization for file
// .src\ts\components\shared\trade-modal\trade-modal.pug


export const lBuy = DefinedLocalization.define({
	default: 'Buy',
	 ru: 'Купить',
});

export const lSell = DefinedLocalization.define({
	default: 'Sell',
	 ru: 'Продать',
});

export const lClose = DefinedLocalization.define({  //move to common
	default: 'Close',
	 ru: 'Закрыть',
});

export const lHave = DefinedLocalization.define({
	default: 'Have',
	 ru: 'У Вас',
});

export const lInventoryFull = DefinedLocalization.define({
	default: 'Inventory full',
	 ru: 'Инвентарь полон',
});


// src/ts/components/shared/player-trade-modal/player-trade-modal.ts

export const lAwaitingConfirmation = DefinedLocalization.define({
	default: 'Awaiting confirmation from player',
	ru: 'Ожидание подтверждения от игрока',
});

export const lConfirmationRequired = DefinedLocalization.define({
	default: 'You have to confirm this trade',
	ru: 'Вы должны подтвердить готовность'
});

export const lReject = DefinedLocalization.define({ //move to common
	default: 'Reject',
	ru: 'Отказ'
});

export const lConfirm = DefinedLocalization.define({ //move to common
	default: 'Confirm',
	ru: 'Подтвердить'
});

export const lTradeWith = DefinedLocalization.define({
	default: 'Trade with $NAME',
	ru: 'Торговля с $NAME'
});


export const lTradeWithBadName = DefinedLocalization.define({
	default: 'Trading',
	ru: 'Торговля'
});

export const lNotEnoughInventorySpace = DefinedLocalization.define({
	default: 'You don\'t have enough space in your inventory to accept this trade',
	ru: 'У вас недостаточно места в инвентаре чтобы принять эту сделку'
});

export const lYouReceive = DefinedLocalization.define({
	default: 'You receive',
	ru: 'Вы получаете'
});

export const lYouOffer = DefinedLocalization.define({
	default: 'You offer',
	ru: 'Вы предлагаете'
});

export const lCaps = DefinedLocalization.define({ // NOTE: should reuse variable from other file ZNOTE: other variable is not capitalized
	default: 'Caps',
	ru: 'Крышки'
});


export const lInventory = DefinedLocalization.define({ // NOTE: should reuse variable from other file ZNOTE: there is no other variable
	default: 'Inventory',
	ru: 'Инвентарь'
});
