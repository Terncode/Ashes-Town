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

export const lClose = definedLocalization.define({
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
	default: 'Awaiting confirmation from user',
	// ru: '',
});

export const lConfirmationRequired = definedLocalization.define({
	default: 'You have to confirm this trade',
	// ru: ''
});

export const lReject = definedLocalization.define({
	default: 'Reject',
	// ru: ''
});

export const lConfirm = definedLocalization.define({
	default: 'Confirm',
	// ru: ''
});

export const lTradeWith = definedLocalization.define({
	default: 'Trade with $NAME',
	// ru: ''
});


export const lTradeWithBadName = definedLocalization.define({
	default: 'Trading',
	// ru: ''
});

export const lNotEnoughInventorySpace = definedLocalization.define({
	default: 'You don\'t have enough space in your inventory to accept this trade',
	// ru: ''
});

export const lYouReceive = definedLocalization.define({
	default: 'You receive',
	// ru: ''
});

export const lYouProvide = definedLocalization.define({
	default: 'You receive',
	// ru: ''
});

export const lCaps = definedLocalization.define({ // NOTE: should reuse variable from other file
	default: 'Caps',
	// ru: ''
});


export const lInventory = definedLocalization.define({ // NOTE: should reuse variable from other file
	default: 'Inventory',
	// ru: ''
});
