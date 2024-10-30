import { CharacterTag, FontPalettes } from './interfaces/interfaces';
import { hasRole, AccountRoles } from './accountUtils';
import { MOD_COLOR, SUPPORTER_COLOR, ANNOUNCEMENT_COLOR, WHITE, DEV_COLOR, OPERATOR_COLOR, ADMIN_COLOR, QA_COLOR } from './colors';

const placeholder = { id: '', tagClass: '', label: '' };
const tags: { [key: string]: CharacterTag; } = {
	'mod': { ...placeholder, name: 'moderator', className: 'mod', color: MOD_COLOR },
	'mod:RU': { ...placeholder, name: 'модератор', className: 'mod', color: MOD_COLOR },
	'dev': { ...placeholder, name: 'developer', className: 'dev', color: DEV_COLOR },
	'dev:art': { ...placeholder, name: 'dev artist', className: 'dev', color: DEV_COLOR },
	'dev:music': { ...placeholder, name: 'dev musician', className: 'dev', color: DEV_COLOR },
	'dev:map': { ...placeholder, name: 'map developer', className: 'dev', color: DEV_COLOR },
	'devRU': { ...placeholder, name: 'разработчик', className: 'devRU', color: DEV_COLOR },
	'devRU:art': { ...placeholder, name: 'художник', className: 'devRU', color: DEV_COLOR },
	'admin': { ...placeholder, name: 'administrator', className: 'admin', color: ADMIN_COLOR },
	'sup1': { ...placeholder, name: 'supporter', className: 'sup1', color: SUPPORTER_COLOR },
	'sup2': { ...placeholder, name: 'supporter', className: 'sup2', color: WHITE },
	'sup3': { ...placeholder, name: 'supporter', className: 'sup3', color: WHITE },
	'hiddenYou': { ...placeholder, name: 'hidden by you', className: 'hidden', color: ANNOUNCEMENT_COLOR },
	'hiddenThem': { ...placeholder, name: 'hidden by them', className: 'hidden', color: ANNOUNCEMENT_COLOR },
	'op': { ...placeholder, name: 'operator', className: 'op', color: OPERATOR_COLOR },
	'qa': { ...placeholder, name: 'quality assurance', className: 'qa', color: QA_COLOR },
	'npc': { ...placeholder, name: 'npc', className: 'npc', color: ANNOUNCEMENT_COLOR },
};

Object.keys(tags).forEach(id => {
	const tag = tags[id];
	tag.id = id;
	tag.label = `<${tag.name.toUpperCase()}>`;
	tag.tagClass = `tag-${tag.className}`;
});

export const emptyTag: CharacterTag = { id: '', name: 'no tag', label: '', className: '', tagClass: '', color: 0 };

export function getAllTags() {
	return Object.keys(tags).map(key => tags[key]);
}

export function getTag(id: string | undefined): CharacterTag | undefined {
	return id ? tags[id] : undefined;
}

export function getTagPalette(tag: CharacterTag, palettes: FontPalettes) {
	switch (tag.id) {
		case 'sup2': return palettes.supporter2;
		case 'sup3': return palettes.supporter3;
		default: return palettes.white;
	}
}

export function canUseTag(account: AccountRoles, tag: string) {
	if (tag === 'admin') {
		return hasRole(account, 'admin') || hasRole(account, 'superadmin');
	} else if (tag === 'mod') {
		return hasRole(account, 'mod');
	} else if (tag === 'dev' || /^dev:/.test(tag)) {
		return hasRole(account, 'dev');
	} else if (tag === 'devRU' || /^devRU:/.test(tag)) {
		return hasRole(account, 'devRU');
	} else if (tag === 'op' ) {
		return hasRole(account, 'op');
	} else if (tag === 'qa' ) {
		return hasRole(account, 'qa');
	} else {
		return false;
	}
}

export function getAvailableTags(account: AccountRoles): CharacterTag[] {
	return getAllTags().filter(tag => canUseTag(account, tag.id));
}
