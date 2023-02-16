import { DefinedLocalization } from '../../common/localization';

export const lRejectionLimitReached = DefinedLocalization.define({
	default: 'Reached request rejection limit',
	ru: 'Достигнут лимит отказов на дружбу'
});

export const lCannotSendRequest = DefinedLocalization.define({
	default: 'Cannot send request',
	ru: 'Невозможно отправить запрос'
});

export const lAlreadySentRequest = DefinedLocalization.define({
	default: 'Already sent request',
	ru: 'Запрос уже отправлен'
});

export const lTooManyPendingRequests = DefinedLocalization.define({
	default: 'Too many pending requests',
	ru: 'Слишком много неотвеченных запросов'
});

export const lTargetPlayerFriendListIsFull = DefinedLocalization.define({
	default: 'Target player friend list is full',
	ru: 'Список друзей игрока полон'
});

export const lYourFriendListIsFull = DefinedLocalization.define({
	default: 'Your friend list is full',
	ru: 'Ваш список друзей полон'
});

export const lAlreadyOnFriendsList = DefinedLocalization.define({
	default: 'Already on friends list',
	ru: 'Уже в друзьях'
});

export const lFriendRequestSentTo = DefinedLocalization.define({
	default: 'Friend request sent to $NAME',
	ru: 'Отправлен запрос в друзья для $NAME'
});

export const lFriendRequestAcceptedBy = DefinedLocalization.define({
	default: 'Friend request accepted by $NAME',
	ru: '$NAME принял(а) запрос на дружбу'
});

export const lFriendRequestRejectedBy = DefinedLocalization.define({
	default: 'Friend request rejected by $NAME',
	ru: '$NAME отменил(а) запрос на дружбу'
});

export const lFriendRequestNotification = DefinedLocalization.define({
	default: `<div class="text-friends"><b>Friend request</b></div><b>#NAME#</b> wants to add you to their friends`,
	ru: `<div class="text-friends"><b>Запрос на дружбу</b></div><b>#NAME#</b> хочет добавить вас в друзья`
});
