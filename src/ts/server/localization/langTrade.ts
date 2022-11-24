import { DefinedLocalization } from '../../common/localization';

// Traders
export const lTraderNoLongerExist = DefinedLocalization.define({
	default: 'Trader no longer exist',
	ru : 'Торговца более не существует'
});
export const lToFarAwayFromTheTrader = DefinedLocalization.define({
	default: 'You are too far away from trader',
	ru : 'Вы находитесь слишком далеко от торговца'
});
export const lTradeDoesNotExist = DefinedLocalization.define({
	default: 'Trade does not exist anymore',
	ru : 'Список товаров был обновлён'
});
export const lItemCannotBeSold = DefinedLocalization.define({
	default: 'You cannot sell this item',
	ru : 'Вы не можете продать данный предмет'
});
export const lItemCannotBeBought = DefinedLocalization.define({
	default: 'You cannot buy this item',
	ru : 'Вы не можете купить данный предмет'
});

// export const lDoesNotHaveItem = DefinedLocalization.define({
// 	default: 'You don\'t have this item',
// 	ru : 'У вас нет этого предмета'
// });


// user trades

export const lCannotTrade = DefinedLocalization.define({
	default: `Cannot trade`,
	// ru: ``
});

export const lTradeNotification = DefinedLocalization.define({
	default: `<div class="text-item"><b>Trade</b></div><b>#NAME#</b> wants to trade`,
	// ru: '',
});

export const lSentTradeRequest = DefinedLocalization.define({
	default: `Sent trade request $NAME`,
	// ru: ''
});

export const lSentTradeRequestBadName = DefinedLocalization.define({
	default: `Sent trade request`,
	// ru: ''
});


export const lSentTradeReject = DefinedLocalization.define({
	default: `$NAME rejected item request`,
	// ru: ''
});

export const lSentTradeRejectBadName = DefinedLocalization.define({
	default: `Trade request rejected`,
	// ru: ''
});

export const lTradePlayerOffline = DefinedLocalization.define({
	default: `Player is offline`,
	// ru: ''
});

export const lTradePlayersBalanceToLowBad = DefinedLocalization.define({
	default: `Player's does not have enough caps for this trade.`,
	// ru: ''
});

export const lTradePlayersBalanceToLow = DefinedLocalization.define({
	default: `$NAME's does not have enough caps for this trade.`,
	// ru: ''
});

export const lTradeYourBalanceIsLow = DefinedLocalization.define({ // bad name version
	default: `You do not have enough caps for this trade`,
	// ru: ''
});

export const lTradeNotEnoughSpaceInInventory = DefinedLocalization.define({
	default: `$NAME's does not have enough space in inventory`,
	// ru: ''
});

export const lTradeNotEnoughSpaceInInventoryBad = DefinedLocalization.define({// bad name version
	default: `Trader does not have enough space in inventory`,
	// ru: ''
});

export const lTradeYouDoNotEnoughSpaceInInventory = DefinedLocalization.define({
	default: `Not have enough space in inventory`,
	// ru: ''
});

// auto closes trade after 10 min
export const lTradeTimeout = DefinedLocalization.define({
	default: `Trade timeout. Try again layer`,
	// ru: ''
});

export const lTradeCancelTrade = DefinedLocalization.define({
	default: `Trade has been cancel`,
	// ru: ''
});

export const lTradePlayerCanceledTrade = DefinedLocalization.define({
	default: `$NAME's has canceled the trade`,
	// ru: ''
});

export const lTradeYouCanceledTrade = DefinedLocalization.define({
	default: `You have canceled the trade`,
	// ru: ''
});

export const lTradePlayerCanceledTradeBad = DefinedLocalization.define({ // bad name version
	default: `Trader has canceled the trade`,
	// ru: ''
});

export const lTradeSuccess = DefinedLocalization.define({ // bad name version
	default: `Trade successfully completed`,
	// ru: ''
});


// When server encounters unknown error (self defending)
export const lTradeFailed = DefinedLocalization.define({
	default: `Server rejected the trade. Try again later`, // Needs rephrasing?
	// default: `Trade did not process securely.\nOffer has ben rejected.\nTry again later.`,
	// default: 'Server anti-cheat has been triggered and therefor trade has failed.\nTry again later.'
	// ru: ''
});
