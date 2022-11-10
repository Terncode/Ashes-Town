import { DefinedLocalization } from '../../common/localization';

export const lCannotSwapInMidFlight = DefinedLocalization.define({
	default: `Can't swap to that character in-flight`,
	ru: 'Невозможно выбрать того персонажа во время полёта'
});

export const lCannotSwapNow = DefinedLocalization.define({ // if client is frozen / encaged or other reasons
	default: `You cannot swap character right now`,
	ru: 'Вы не можете сменить персонажа в данное время'
});
