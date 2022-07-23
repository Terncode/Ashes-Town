import { DefinedLocalization } from '../../common/localization';

export const hidePlayerLimit = DefinedLocalization.define({
	default: 'Cannot hide any more players.',
	ru: 'Достигнут лимит скрытия игроков.'
});
export const cannotHidePlayerInParty = DefinedLocalization.define({
	default: 'Cannot hide players from your party.',
	ru: 'Невозможно скрыть участников вашей пати.'
});
export const cannotHideFriends = DefinedLocalization.define({
	default: 'Cannot hide friends.',
	ru: 'Невозможно скрыть ваших друзей.'
});
export const unhideAllLimit = DefinedLocalization.define({
	default: 'Cannot unhide hidden players, try again later.',
	ru: 'Невозможно раскрыть скрытых игроков, попробуйте позже.'
});
export const unhideAllLimitNote = DefinedLocalization.define({
	default: 'You can only do this once per hour.',
	ru: 'Вы можете делать это только один раз в час.'
});
export const cannotHideYourself = DefinedLocalization.define({
	default: 'Cannot hide yourself',
	ru: 'Невозможно скрыть самого себя'
});
export const hideConfirmation = DefinedLocalization.define({
	default: `Are you sure you want to hide <b>#NAME#</b> ?`,
	ru: `Вы уверены что хотите скрыть <b>#NAME#</b> ?`
});
export const unhideConfirmation = DefinedLocalization.define({
	default: 'Are you sure you want to unhide all temporarily hidden players ?',
	ru: 'Вы уверены что хотите раскрыть всех временно скрытых игроков?'
});
export const unhideConfirmationNote = DefinedLocalization.define({
	default: 'You can only do this once per hour. This action will require re-joining the game.',
	ru: 'Вы можете делать это только раз в час. При раскрытии игроков нужно будет перезайти в игру.'
});
export const unhideAll = DefinedLocalization.define({
	default: 'unhide all',
	ru: 'раскрыть всех'
});
