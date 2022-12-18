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
	ru: `Невозможно торговать`
});

export const lTradeNotification = DefinedLocalization.define({
	default: `<div class="text-item"><b>Trade</b></div><b>#NAME#</b> wants to trade`,
	ru: '<div class="text-item"><b>Торговля</b></div><b>#NAME#</b> хочет поторговать',
});

export const lSentTradeRequest = DefinedLocalization.define({
	default: `Sent trade request to $NAME`,
	ru: 'Отправлен запрос на торговлю для $NAME'
});

export const lSentTradeRequestBadName = DefinedLocalization.define({
	default: `Sent trade request`,
	ru: 'Отправлен запрос на торговлю'
});


export const lSentTradeReject = DefinedLocalization.define({
	default: `$NAME rejected trade`,
	ru: '$NAME отменил(а) торг'
});

export const lSentTradeRejectBadName = DefinedLocalization.define({
	default: `Trade request rejected`,
	ru: 'Запрос на торговлю отменён игроком'
});


export const lYouOfferlTradePlayersBalanceTooLowBad = DefinedLocalization.define({
	default: `Player does not have enough caps for this trade`,
	ru: 'У игрока недостаточно крышек для этой сделки'
});

export const lYouOfferlTradePlayersBalanceTooLow = DefinedLocalization.define({
	default: `$NAME does not have enough caps for this trade`,
	ru: 'У $NAME недостаточно крышек для этой сделки'
});

export const lTradeYourBalanceIsLow = DefinedLocalization.define({ // bad name version
	default: `You do not have enough caps for this trade`,
	ru: 'У вас недостаточно крышек для этой сделки'
});

export const lTradeNotEnoughSpaceInInventory = DefinedLocalization.define({
	default: `$NAME does not have enough space in inventory`,
	ru: 'У $NAME недостаточно свободного места в инвентаре'
});

export const lTradeNotEnoughSpaceInInventoryBad = DefinedLocalization.define({// bad name version
	default: `Player does not have enough space in inventory`,
	ru: 'У игрока недостаточно свободного места в инвентаре'
});

export const lTradeYouDoNotEnoughSpaceInInventory = DefinedLocalization.define({
	default: `You don't have enough space in inventory`,
	ru: 'У вас недостаточно свободного места в инвентаре'
});

// auto closes trade after 10 min
export const lTradeTimeout = DefinedLocalization.define({
	default: `Trade timeout. Try again later`,
	ru: 'Время ожидания торговли истекло. Попробуйте позже'
});

export const lTradeCancelTrade = DefinedLocalization.define({
	default: `Trade has been cancelled`,
	ru: 'Торговля отменена'
});

export const lTradePlayerCanceledTrade = DefinedLocalization.define({
	default: `$NAME has cancelled the trade`,
	ru: '$NAME отменил(а) торг'
});

export const lTradeYouCanceledTrade = DefinedLocalization.define({
	default: `You have cancelled the trade`,
	ru: 'Вы отменили торг'
});

export const lTradePlayerCanceledTradeBad = DefinedLocalization.define({ // bad name version
	default: `Player has cancelled the trade`,
	ru: 'Игрок отменил торг'
});

export const lTradeSuccess = DefinedLocalization.define({ // bad name version
	default: `Trade successful`,
	ru: 'Сделка успешно завершена'
});


// When server encounters unknown error (self defending)
export const lTradeFailed = DefinedLocalization.define({
	default: `Server rejected the trade. Try again later`, // Needs rephrasing?
	// default: `Trade did not process securely.\nOffer has ben rejected.\nTry again later.`,
	// default: 'Server anti-cheat has been triggered and therefor trade has failed.\nTry again later.'
	ru: 'Торг отменён сервером. Попробуйте позже'
});


export const lTradeEmpty = DefinedLocalization.define({
	default: `Trade failed`,
	ru: 'Сделка не удалась'
});

export const lTradeEmpty2 = DefinedLocalization.define({
	default: `Trade failed successfully`,
	ru: 'Сделка успешно провалена'
});

export const lTradeEmpty3 = DefinedLocalization.define({
	default: `Trade successful. What an offer.`,
	ru: 'Сделка успешно завершена. Ну и "обмен"...'
});

export const lTradeEmpty4 = DefinedLocalization.define({
	default: `Trade successful. The best trade of all time.`,
	ru: 'Сделка успешно завершена. Самый лучший обмен в истории.'
});

export const lTradeEmpty5 = DefinedLocalization.define({
	default: `Trade successful. You received nothing and I received nothing.`,
	ru: 'Сделка успешно завершена. Тебе ничего, и мне ничего.'
});

export const emptyTradeEasterEggs = [
	lTradeEmpty2,
	lTradeEmpty3,
	lTradeEmpty4,
	lTradeEmpty5
];

