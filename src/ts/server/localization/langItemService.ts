import { DefinedLocalization } from '../../common/localization';

export const lYouNeedToHoldItem = DefinedLocalization.define({
	default: `You need to be holding an item`,
	ru: 'Вам нужно держать предмет'
});

export const lCannotGiveItem = DefinedLocalization.define({
	default: 'Cannot give item',
	ru: 'Невозможно передать предмет'
});

export const lGivingItemNotification = DefinedLocalization.define({
	default: `<div class="text-item"><b>Giving item</b></div><b>#NAME#</b> is giving you an item`,
	ru: '<div class="text-item"><b>Передача предмета</b></div><b>#NAME#</b> передаёт вам предмет'
});

export const lSentItemGiveRequest = DefinedLocalization.define({
	default: `Sent item give request to $NAME`,
	ru: 'Отправлен запрос на передачу предмета для $NAME'
});

export const lSentItemGiveRequestBadName = DefinedLocalization.define({
	default: `Sent item give request`,
	ru: 'Отправлен запрос на передачу предмета'
});

export const lYouGaveAnItem = DefinedLocalization.define({
	default: `You gave an item`,
	ru: 'Вы передали предмет'
});

export const lSentItemGiveReject = DefinedLocalization.define({
	default: `$NAME rejected item request`,
	ru: '$NAME отменил(а) запрос на передачу предмета'
});

export const lSentItemGiveRejectBadName = DefinedLocalization.define({
	default: `Sent give item request rejected`,
	ru: 'Передача предмета отменена получателем'
});
