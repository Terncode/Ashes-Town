import * as entities from '../entities';
import { DefinedLocalization, LocalizedText } from '../localization';

const localizedNames = new Map<number, number>(); /* type, localized thing */

type TypeOrEntity = number | { type: number };
const entityType = (entity: TypeOrEntity) => typeof entity === 'number' ? entity : entity.type;

export function localizeEntity(entity: TypeOrEntity, locale: LocalizedText) {
	if (SERVER)
		return;

	const type = entityType(entity);
	if (localizedNames.has(type)) {
		if (DEVELOPMENT) {
			console.error(new Error(`Entity type: ${type} has already been localized`));
		}
		return;
	}
	localizedNames.set(type, DefinedLocalization.define(locale));
}

export function getLocalizedEntityName(entity: TypeOrEntity, definedLocalization: DefinedLocalization) {
	const id = localizedNames.get(entityType(entity));
	return id ? definedLocalization.get(id) : '<missing name>';
}

localizeEntity(entities.drinkPlateWhiskey, {
	default: 'Whiskey',
	ru: 'Виски',
});
localizeEntity(entities.drinkPlateBeerGreen, {
	default: 'Beer',
	ru: 'Пиво',
});
localizeEntity(entities.drinkPlateBeerBrown, {
	default: 'Beer',
	ru: 'Пиво',
});
localizeEntity(entities.drinkPlateVodka, {
	default: 'Vodka',
	ru: 'Водка',
});
localizeEntity(entities.drinkPlateEvergrain, {
	default: 'Evergrain',
	ru: 'Эвергрейн',
});
localizeEntity(entities.drinkPlateWaterBottle, {
	default: 'Water',
	ru: 'Вода',
});
localizeEntity(entities.drinkPlateSugarBombs, {
	default: 'Sugar Bomb',
	ru: 'Сахарная Бомба',
});
localizeEntity(entities.drinkPlateDrapis, {
	default: 'Drapis',
	ru: 'Драпис',
});
localizeEntity(entities.drinkPlateSparkleCola, {
	default: 'Sparkle-Cola',
	ru: 'Спаркл-Кола',
});
localizeEntity(entities.drinkPlateGlassLemonade, {
	default: 'Glass of lemonade',
	ru: 'Стакан лимонада',
});
localizeEntity(entities.drinkPlateLemonadeBottle, {
	default: 'Lemonade',
	ru: 'Лимонад',
});
localizeEntity(entities.drinkPlateMug, {
	default: 'Mug',
	ru: 'Чашка',
});
