import { definedLocalization } from '../gameUtils';

// Localization for file
// .src\ts\components\shared\trade-modal\trade-modal.pug

export const lBuy = definedLocalization.define({
	default: 'Buy',
	 ru: 'Купить',
});

export const lSell = definedLocalization.define({
	default: 'Sell',
	 ru: 'Продать',
});

export const lClose = definedLocalization.define({  //move to common
	default: 'Close',
	 ru: 'Закрыть',
});

export const lHave = definedLocalization.define({
	default: 'Have',
	 ru: 'У Вас',
});

export const lInventoryFull = definedLocalization.define({
	default: 'Inventory full',
	 ru: 'Инвентарь полон',
});


// src/ts/components/shared/player-trade-modal/player-trade-modal.ts

export const lAwaitingConfirmation = definedLocalization.define({
	default: 'Awaiting confirmation from player',
	ru: 'Ожидание подтверждения от игрока',
});

export const lConfirmationRequired = definedLocalization.define({
	default: 'You have to confirm this trade',
	ru: 'Вы должны подтвердить готовность'
});

export const lReject = definedLocalization.define({ //move to common
	default: 'Reject',
	ru: 'Отказ'
});

export const lConfirm = definedLocalization.define({ //move to common
	default: 'Confirm',
	ru: 'Подтвердить'
});

export const lTradeWith = definedLocalization.define({
	default: 'Trade with $NAME',
	ru: 'Торговля с $NAME'
});


export const lTradeWithBadName = definedLocalization.define({
	default: 'Trading',
	ru: 'Торговля'
});

export const lNotEnoughInventorySpace = definedLocalization.define({
	default: 'You don\'t have enough space in your inventory to accept this trade',
	ru: 'У вас недостаточно места в инвентаре чтобы принять эту сделку'
});

export const lYouReceive = definedLocalization.define({
	default: 'You receive',
	ru: 'Вы получаете'
});

export const lYouOffer = definedLocalization.define({
	default: 'You offer',
	ru: 'Вы предлагаете'
});

export const lCaps = definedLocalization.define({ // NOTE: should reuse variable from other file ZNOTE: other variable is not capitalized
	default: 'Caps',
	ru: 'Крышки'
});


export const lInventory = definedLocalization.define({ // NOTE: should reuse variable from other file ZNOTE: there is no other variable
	default: 'Inventory',
	ru: 'Инвентарь'
});
