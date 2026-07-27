import Bluebird from 'bluebird';
import { updateCharacterCount, getCharacterLimit } from '../accountUtils';
import { Character as dbCharacter, findAccountSafe } from '../db';
import { RemovedDocument } from '../internal';
import { MINUTE } from '../../common/constants';
import { logRemovedCharacter } from '../characterUtils';
import { kickFromAllServersByCharacter } from './admin';
import { AdminService } from '../services/adminService';
import { ICharacter } from '../../common/interfaces/dbInterfaces';
import { CharacterSearcher } from '../dbSearcher/characterSearcher';
import { SelfCleaningMap } from '../../common/utilClasses';
import { DBQueryResults, Pagination, SearchQuery } from '../../common/interfaces/adminInterfaces';
import { Character } from '../../common/interfaces/dbInterfaces';

const CACHE_TIMEOUT = MINUTE * 2;
const ponyCache = new SelfCleaningMap<string, DBQueryResults<Character>>(CACHE_TIMEOUT);

export async function findPonies(query: SearchQuery): Promise<Pagination<string>> {
	const key = `${query.search}:${query.sort || ''}:${query.page}`;
	let queryResult = ponyCache.get(key);
	if (!queryResult) {
		const searcher = new CharacterSearcher('_id', {
			itemsPerPage: 20,
			page: query.page,
			search: query.search,
			sort: query.sort
		});
		queryResult = await searcher.find();
		ponyCache.set(key, queryResult);
	}
	return {
		items: queryResult.items.map(e => e._id.toString()),
		page: queryResult.page,
		total: queryResult.total,
	};
}

export async function assignCharacter(characterId: string, accountId: string) {
	const character = await dbCharacter.findById(characterId).exec();

	if (!character)
		return;

	await kickFromAllServersByCharacter(characterId);
	await dbCharacter.updateOne({ _id: characterId }, { account: accountId }).exec();
	ponyCache.clear();
	await Promise.all([
		updateCharacterCount(character.account),
		updateCharacterCount(accountId),
	]);
}

export async function removeCharacter(service: AdminService, characterId: string) {
	const character = await dbCharacter.findById(characterId).exec();

	if (!character)
		return;

	const info = character.info;
	const name = character.name;
	const account = character.account;
	await kickFromAllServersByCharacter(characterId);
	await character.deleteOne();
	ponyCache.clear();
	await updateCharacterCount(character.account);
	logRemovedCharacter(character);
	service.ponies.removed(characterId);
	return { info, name, account };
}

async function removeCharacters(character: ICharacter[], accountId: string, removedDocument: RemovedDocument) {
	await Bluebird.map(character, async c => {
		await c.deleteOne();
		await removedDocument('ponies', c._id.toString());
		logRemovedCharacter(c);
	}, { concurrency: 4 });

	ponyCache.clear();
	await updateCharacterCount(accountId);
}

export async function removeCharactersAboveLimit(removedDocument: RemovedDocument, accountId: string) {
	const [account, items] = await Promise.all([
		findAccountSafe(accountId),
		dbCharacter.find({ account: accountId }).sort({ lastUsed: -1 }).exec(),
	]);

	const limited = items.slice(getCharacterLimit(account));
	await removeCharacters(limited, accountId, removedDocument);
}

export async function removeAllCharacters(removedDocument: RemovedDocument, accountId: string) {
	const items = await dbCharacter.find({ account: accountId }).sort({ lastUsed: -1 }).exec();
	await removeCharacters(items, accountId, removedDocument);
}

export async function createCharacter(account: string, name: string, info: string) {
	await dbCharacter.create({ account, name, info });
	ponyCache.clear();
	await updateCharacterCount(account);
}
