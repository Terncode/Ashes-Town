import { DefinedLocalization } from '../../common/localization';

import { lAlreadyInAParty } from '../../common/localization/langParty';

export const currencyName = 'caps';
export const currencyNameRu1 = 'крышек';
export const currencyNameRu2 = 'крышки';

export const lYouNeedToBePartyLeader = lAlreadyInAParty;

export const lCannotTransfer = DefinedLocalization.define({
	default: `Cannot transfer ${currencyName}`,
	ru: `Невозможно передать ${currencyNameRu2}`
});

export const lTransferMoneyNotification = DefinedLocalization.define({
	default: `<div class="text-item"><b>Transferring ${currencyName}</b></div><b>#NAME#</b> wants to transfer $AMOUNT ${currencyName}`,
	ru: `<div class="text-item"><b>Передача ${currencyNameRu1}</b></div><b>#NAME#</b> хочет передать $AMOUNT ${currencyNameRu1}`
});


export const lSendTransferRequest = DefinedLocalization.define({
	default: `Sent transfer request to $NAME`,
	ru: 'Отправлен запрос на передачу для $NAME'
});

export const lSendTransferRequestBadName = DefinedLocalization.define({
	default: `Sent transfer request`,
	ru: 'Отправлен запрос на передачу'
});

export const lTransferFailedPlayerOffline = DefinedLocalization.define({
	default: `Transfer failed. Player is offline`,
	ru: 'Передача неудалась. Игрок не в сети'
});

export const lTransferred = DefinedLocalization.define({
	default: `Transferred $AMOUNT ${currencyName}`,
	ru: `Передано $AMOUNT ${currencyNameRu1}`
});

export const lReceived = DefinedLocalization.define({
	default: `Received $AMOUNT ${currencyName}`,
	ru: `Получено $AMOUNT ${currencyNameRu1}`
});

export const lTransferredFailedYouDoNotHaveEnoughCaps = DefinedLocalization.define({
	default: `Transferred failed. You do not have enough ${currencyName}!`,
	ru: `Передача неудалась. У вас нехватает ${currencyNameRu1}!`
});

export const lTransferredFailedSenderNotEnoughCaps = DefinedLocalization.define({
	default: `Transferred failed. Sender dose not have enough ${currencyName}!`,
	ru: `Передача неудалась. У переводящего нехватает ${currencyNameRu1}!`
});

export const lTransferRejected = DefinedLocalization.define({
	default: `$NAME rejected ${currencyName} transfer`,
	ru: `$NAME отменил(а) запрос на передачу ${currencyNameRu1}`
});

export const lTransferRejectedBadName = DefinedLocalization.define({
	default: `Transfer ${currencyName} request rejected`,
	ru: `Передача ${currencyNameRu1} отменена получателем`,
});
