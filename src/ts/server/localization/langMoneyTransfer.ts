import { DefinedLocalization } from '../../common/localization';

const currencyName = 'caps';
//const currencyNameRu = 'RUSSIAN_TEXT';

export const lYouNeedToBePartyLeader = DefinedLocalization.define({
	default: 'You need to be party leader',
	//ru: '',
});


export const lCannotTransfer = DefinedLocalization.define({
	default: `Cannot transfer ${currencyName}`,
	//ru: `Cannot transfer ${currencyNameRu}`
});

export const lYouDonNotHaveEnough = DefinedLocalization.define({
	default: `You don't have enough ${currencyName}`,
	//ru: ''
});

export const lReachedRejectionLimit = DefinedLocalization.define({
	default: `Reached rejection limit`,
	//ru: ''
});

export const lTargetPlayerIsTooFarAway = DefinedLocalization.define({
	default: `Target player is too far away`,
	//ru: ''
});

export const lPlayerOffline = DefinedLocalization.define({
	default: 'Player is offline',
	//ru: ''
});

export const lTransferMoneyNotification = DefinedLocalization.define({
	default: `<div class="text-item"><b>Transferring ${currencyName}</b></div><b>#NAME#</b> wants to transfer $AMOUNT ${currencyName}`,
	//ru: ''
});


export const lSendTransferRequest = DefinedLocalization.define({
	default: `Sent transfer request to #NAME`,
	//ru: ''
});

export const lSendTransferRequestBadName = DefinedLocalization.define({
	default: `Sent transfer request`,
	//ru: ''
});

export const lTransferFailedPlayerOffline = DefinedLocalization.define({
	default: `Transfer failed. Player is offline`,
	//ru: ''
});

export const lTransferred = DefinedLocalization.define({
	default: `Transferred $AMOUNT ${currencyName}`,
	//ru: ''
});

export const lTransferredFailedYouDoNotHaveEnoughCaps = DefinedLocalization.define({
	default: `Transferred failed. You do not have enough ${currencyName}!`,
});

export const lTransferredFailedSenderNotEnoughCaps = DefinedLocalization.define({
	default: `Transferred failed. Sender dose not have enough ${currencyName}!`,
});

export const lTransferRejected = DefinedLocalization.define({
	default: `#NAME rejected ${currencyName} transfer`,
	//ru: ''
});

export const lTransferRejectedBadName = DefinedLocalization.define({
	default: `Transfer ${currencyName} request rejected`,
	//ru: ''
});
