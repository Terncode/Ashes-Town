import { DefinedLocalization } from '../../common/localization';

export const lBanMessageText = DefinedLocalization.define({
	default: 'You have been banned. Reason: %r',
});


export const lYouNeedToWait = DefinedLocalization.define({
	default: 'You need to wait after previous placement',
	ru: 'Вам нужно подождать после предыдущей установки',
});

export const lCannotMoveFireEntity = DefinedLocalization.define({
	default: 'Unable to move fire',
	ru: 'Невозможно переместить костёр',
});


export const lCannotPlaceFireEntity = DefinedLocalization.define({
	default: 'Unable to place fire',
	ru: 'Невозможно поставить костёр',
});

export const lCannotPlaceWhileMoving = DefinedLocalization.define({
	default: 'Cannot place fire in movement',
	ru: 'Невозможно поставить костёр во время движения',
});

export const lHouseLocked = DefinedLocalization.define({
	default: 'House is locked. Only the party leader can change it',
	ru: 'Дом заблокирован. Изменять его может только лидер пати',
});

export const lTooManyObjects = DefinedLocalization.define({
	default: 'Object limit reached. Use /objectlimits to see the limits',
	ru: 'Достигнут лимит предметов. Используйте /objectlimits чтобы посмотреть лимиты',
});

export const lTooManyWalls = DefinedLocalization.define({
	default: 'Wall limit reached. Use /walllimits to see the limits',
	ru: 'Достигнут лимит стен. Используйте /walllimits чтобы посмотреть лимиты',
});

export const lWaitAfterLargeEdit = DefinedLocalization.define({
	default: 'You need to wait after the previous large change',
	ru: 'Вам нужно подождать после предыдущего большого изменения',
});

export const lNothingToUndo = DefinedLocalization.define({
	default: 'Nothing to undo',
	ru: 'Нечего отменять',
});

export const lNothingToRedo = DefinedLocalization.define({
	default: 'Nothing to redo',
	ru: 'Нечего возвращать',
});

export const lCannotUndo = DefinedLocalization.define({
	default: 'This change can no longer be undone',
	ru: 'Это изменение больше нельзя отменить',
});

export const lCannotRedo = DefinedLocalization.define({
	default: 'This change can no longer be redone',
	ru: 'Это изменение больше нельзя вернуть',
});

export const lNotAllowedToChange = DefinedLocalization.define({
	default: 'You are not allowed to make this change',
	ru: 'Вам нельзя делать это изменение',
});
