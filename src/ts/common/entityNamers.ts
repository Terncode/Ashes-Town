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
	default: 'bowlwhiskey1',
	//ru: '',
});
localizeEntity(entities.bowlbottle1, {
	default: 'bowlbottle1',
	//ru: '',
});
localizeEntity(entities.bowlbottle2, {
	default: 'Bottle',
	//ru: '',
});
localizeEntity(entities.bowlvodka1, {
	default: 'Vodka',
	//ru: '',
});
localizeEntity(entities.bowlevergrain1, {
	default: 'Evergrain',
	//ru: '',
});
localizeEntity(entities.bowlwater1, {
	default: 'water',
	//ru: '',
});
localizeEntity(entities.bowlpink1, {
	default: 'Pink',
	//ru: '',
});
localizeEntity(entities.bowldrapis1, {
	default: 'Drapis',
	//ru: '',
});
localizeEntity(entities.bowlsparklecola1, {
	default: 'Sparkle Cola',
	//ru: '',
});
localizeEntity(entities.bowllemonade1, {
	default: 'Lemonade',
	//ru: '',
});
localizeEntity(entities.bowllemonade2, {
	default: 'bowllemonade2',
	//ru: '',
});
localizeEntity(entities.bowlmug1, {
	default: 'bowlmug1',
	//ru: '',
});
