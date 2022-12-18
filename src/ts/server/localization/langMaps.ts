import { definedLocalization } from '../../client/gameUtils';
import { DefinedLocalization } from '../../common/localization';

export const lStableElevator = DefinedLocalization.define({
	default: 'Stable elevator',
	ru: 'Лифт Стойла',
	'en-gb': 'Stable lift'
});

export const lStableFloorName = [1, 2, 3].map(n => DefinedLocalization.define({
	default: `Floor ${n}`,
	ru: `Этаж ${n}`,
}));

export const lOutOfOrder = DefinedLocalization.define({
	default: 'Out of order',
	ru: 'РЕМОНТ'
});

export const lFoodTraderMessage = definedLocalization.define({
	default: 'Feeling hungry?',
	ru: 'Как насчёт подкрепиться?'
});

export const lMechanicTraderMessage = definedLocalization.define({
	default: '...',
	ru: '...'
});

export const lToyTraderMessage = DefinedLocalization.define({
	default: 'I have toys that everyone enjoys!',
	ru: 'Смешные игрушки на ваши макушки!'
});

export const lToyTraderMessageHolidaySale = DefinedLocalization.define({
 	default: 'Holidays sale!',
 	ru: 'Праздничные скидки!'
});

export const lGunsTraderMessage = definedLocalization.define({
	default: 'There\'s no such thing as "too many guns".',
	ru: 'Пушек много не бывает.'
});


export const lTraderMessage = definedLocalization.define({
	default: 'Here is what I have for sale today!',
	ru: 'Во, глянь, чё у меня есть сёдня!'
});

export const lBartenderMessage = definedLocalization.define({
	default: 'Pick your poison.',
	ru: 'Выбирай, чем будешь травиться сегодня.'
});

export const lDrinksCabinet = DefinedLocalization.define({
	default: 'Drinks cabinet',
	ru: 'Шкаф с напитками'
});
