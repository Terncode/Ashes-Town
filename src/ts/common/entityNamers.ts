import { definedLocalization } from '../client/gameUtils';
import { getEntityNameFromType } from '../components/services/model';
import * as entities from './entities';
import { DefinedLocalization, LocalizedText } from './localization';

const localizedNames = new Map<number, number>(); /* type, localized thing */

type TypeOrEntity = number | { type: number };
const entityType = (entity: TypeOrEntity) => typeof entity === 'number' ? entity : entity.type;

export function localizeEntity(entity: TypeOrEntity, locale: LocalizedText) {
	if (SERVER)
		return;
	const type = entityType(entity);
	if (localizedNames.has(type)) {
		if (DEVELOPMENT) {
			console.error(new Error(`Entity type: ${type}:(${getEntityNameFromType(type)}) has already been localized`));
		}
		return;
	}
	localizedNames.set(type, DefinedLocalization.define(locale));
}

export function getLocalizedEntityName(entity: TypeOrEntity) {
	const id = localizedNames.get(entityType(entity));
	return id ? definedLocalization.get(id) : '<missing name>';
}

localizeEntity(entities.bowlwhiskey1, {
	default: 'Whiskey',
	ru: 'Виски',
});
localizeEntity(entities.bowlbottle1, {
	default: 'Beer',
	ru: 'Пиво',
});
localizeEntity(entities.bowlbottle2, {
	default: 'Beer',
	ru: 'Пиво',
});
localizeEntity(entities.bowlvodka1, {
	default: 'Vodka',
	ru: 'Водка',
});
localizeEntity(entities.bowlevergrain1, {
	default: 'Evergrain',
	ru: 'Эвергрейн',
});
localizeEntity(entities.bowlwater1, {
	default: 'Water',
	ru: 'Вода',
});
localizeEntity(entities.bowlpink1, {
	default: 'Sugar Bomb',
	ru: 'Сахарная Бомба',
});
localizeEntity(entities.bowldrapis1, {
	default: 'Drapis',
	ru: 'Драпис',
});
localizeEntity(entities.bowlsparklecola1, {
	default: 'Sparkle-Cola',
	ru: 'Спаркл-Кола',
});
localizeEntity(entities.bowllemonade1, {
	default: 'Glass of lemonade',
	ru: 'Стакан лимонада',
});
localizeEntity(entities.bowllemonade2, {
	default: 'Lemonade',
	ru: 'Лимонад',
});
localizeEntity(entities.bowlmug1, {
	default: 'Mug',
	ru: 'Чашка',
});
