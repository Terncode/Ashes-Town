import { definedLocalization } from '../gameUtils';
import * as lang from './langCommon';

// Localization for file
// .src\ts\components\shared\friends-box\friends-box.pug


export const lCancel = lang.lCancel;
export const lOffline = lang.lOffline;
export const lOnline = lang.lOnline;
export const lRemove = lang.lRemove;
export const lConfirmRemove = lang.lConfirmRemove;
export const lLoading = lang.lLoading;

export const lSendWhisper = definedLocalization.define({
	default: 'Send whisper',
	ru: 'Отправить шёпот',
});
export const lInviteToParty = definedLocalization.define({
	default: 'Invite to party',
	ru: 'Пригласить в пати',
});
export const lOpenProfile = definedLocalization.define({
	default: 'Open profile',
	ru: 'Открыть профиль',
});
export const lShowAsOffline = definedLocalization.define({
	default: 'Show as offline',
	ru: 'Отображать как "не в сети"',
});
export const lFriends = definedLocalization.define({
	default: 'Friends',
	ru: 'Друзья',
});

//     lSelectPlayer1                        lSelectPlayer2
// select a player and use {{ ICON }} menu to add them to your friends
export const lSelectPlayer1 = definedLocalization.define({
	default: 'select a player and use',
	ru: 'Выберите игрока и нажмите на',
});

export const lSelectPlayer2 = definedLocalization.define({
	default: 'menu to add them to your friends',
	ru: 'чтобы добавить их в друзья',
});
