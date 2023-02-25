import { DefinedLocalization } from '../../common/localization';
import * as lCommon from './langCommon';

// Localization for file
// .src/ts/components/shared/pony-box/pony-box.pug

export const lIgnorePlayer = DefinedLocalization.define({
	default: 'Ignore player',
	ru: 'Игнорировать игрока',
});

export const lUnignorePlayer = DefinedLocalization.define({
	default: 'Unignore player',
	ru: 'Отменить игнорирование',
});


export const lHidePlayer24 = DefinedLocalization.define({ //unused?
	default: 'Hide player',
	ru: 'Скрыть игрока',
});

export const lHidePlayer = DefinedLocalization.define({
	default: 'Hide player',
	ru: 'Скрыть игрока',
});

export const l24Hours = DefinedLocalization.define({
	default: '24 hours',
	ru: '24 часа',
});

export const lPerma = DefinedLocalization.define({
	default: 'permanent',
	ru: 'навсегда',
});

export const lSendWhisper = DefinedLocalization.define({
	default: 'Send whisper',
	ru: 'Отправить шёпот',
});

export const lSendFriendRequest = DefinedLocalization.define({
	default: 'Send friend request',
	ru: 'Добавить в друзья',
});

export const lRemoveFromFriends = DefinedLocalization.define({
	default: 'Remove from friends',
	ru: 'Убрать из друзей',
});

export const lGiveItem = DefinedLocalization.define({
	default: 'Give item',
	ru: 'Передать предмет',
});

export const lTrade = DefinedLocalization.define({
	default: 'Trade',
	ru: 'Торговать',
});

export const lTooFarAway = DefinedLocalization.define({
	default: 'Too far away',
	ru: 'Слишком далеко',
});
export const lTransferCaps = DefinedLocalization.define({
	default: 'Transfer caps',
	ru: 'Передать крышки',
});

export const lAreYouSureYouWantToTransfer = DefinedLocalization.define({
	default: 'Are you sure you want to transfer',
	ru: 'Вы уверены что хотите передать',
});
export const lMoneyCurrency = DefinedLocalization.define({
	default: 'caps',
	ru: 'крышек',
});
export const lTransfer = DefinedLocalization.define({
	default: 'Transfer',
	ru: 'Передать',
});

// Supporter options

/*
	Leaving out supporter option as the feature is not properly implemented
*/
export const lFriend = DefinedLocalization.define({
	default: 'Friend',
	ru: 'Друг',
});

export const lNPC = DefinedLocalization.define({
	default: 'NPC',
	ru: 'NPC',
});

export const lInviteToParty = DefinedLocalization.define({
	default: 'Invite to party',
	ru: 'Пригласить в пати',
});

export const lRemoveFromParty = DefinedLocalization.define({
	default: 'Remove from party',
	ru: 'Убрать из пати',
});

export const lPromoteToLeader = DefinedLocalization.define({
	default: 'Promote to leader',
	ru: 'Сделать лидером',
});

export const lCancel = lCommon.lCancel;
export const lYes = lCommon.lYes;
export const lNo = lCommon.lNo;
export const lConfirmRemove = lCommon.lConfirmRemove;
