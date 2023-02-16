import { definedLocalization } from '../gameUtils';

import * as lCommon from './langCommon';

// Localization for file
// .src/ts/components/shared/pony-box/pony-box.pug

export const lIgnorePlayer = definedLocalization.define({
	default: 'Ignore player',
	ru: 'Игнорировать игрока',
});

export const lUnignorePlayer = definedLocalization.define({
	default: 'Unignore player',
	ru: 'Отменить игнорирование',
});


export const lHidePlayer24 = definedLocalization.define({ //unused?
	default: 'Hide player',
	ru: 'Скрыть игрока',
});

export const lHidePlayer = definedLocalization.define({
	default: 'Hide player',
	ru: 'Скрыть игрока',
});

export const l24Hours = definedLocalization.define({
	default: '24 hours',
	ru: '24 часа',
});

export const lPerma = definedLocalization.define({
	default: 'permanent',
	ru: 'навсегда',
});

export const lSendWhisper = definedLocalization.define({
	default: 'Send whisper',
	ru: 'Отправить шёпот',
});

export const lSendFriendRequest = definedLocalization.define({
	default: 'Send friend request',
	ru: 'Добавить в друзья',
});

export const lRemoveFromFriends = definedLocalization.define({
	default: 'Remove from friends',
	ru: 'Убрать из друзей',
});

export const lGiveItem = definedLocalization.define({
	default: 'Give item',
	ru: 'Передать предмет',
});

export const lTrade = definedLocalization.define({
	default: 'Trade',
	ru: 'Торговать',
});

export const lTooFarAway = definedLocalization.define({
	default: 'Too far away',
	ru: 'Слишком далеко',
});
export const lTransferCaps = definedLocalization.define({
	default: 'Transfer caps',
	ru: 'Передать крышки',
});

export const lAreYouSureYouWantToTransfer = definedLocalization.define({
	default: 'Are you sure you want to transfer',
	ru: 'Вы уверены что хотите передать',
});
export const lMoneyCurrency = definedLocalization.define({
	default: 'caps',
	ru: 'крышек',
});
export const lTransfer = definedLocalization.define({
	default: 'Transfer',
	ru: 'Передать',
});

// Supporter options

/*
	Leaving out supporter option as the feature is not properly implemented
*/
export const lFriend = definedLocalization.define({
	default: 'Friend',
	ru: 'Друг',
});

export const lNPC = definedLocalization.define({
	default: 'NPC',
	ru: 'NPC',
});

export const lInviteToParty = definedLocalization.define({
	default: 'Invite to party',
	ru: 'Пригласить в пати',
});

export const lRemoveFromParty = definedLocalization.define({
	default: 'Remove from party',
	ru: 'Убрать из пати',
});

export const lPromoteToLeader = definedLocalization.define({
	default: 'Promote to leader',
	ru: 'Сделать лидером',
});

export const lCancel = lCommon.lCancel;
export const lYes = lCommon.lYes;
export const lNo = lCommon.lNo;
export const lConfirmRemove = lCommon.lConfirmRemove;
