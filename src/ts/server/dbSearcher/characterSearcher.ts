import { escapeRegExp } from 'lodash';
import { DBQueryResults } from '../../common/interfaces/adminInterfaces';
import { Character } from '../../common/interfaces/dbInterfaces';
import { DBSearcher, SearchParams } from './searchBase';
import { Character as dbCharacter } from '../db';
import { FilterQuery } from 'mongoose';

export class CharacterSearcher extends DBSearcher<Character> {
	constructor(fields: string, params: SearchParams) {
		super(dbCharacter, fields, params);
	}

	public find() {
		let query: FilterQuery<Character> = {};

		if (this.search) {
			if (this.search === 'orphan') {
				query = { account: { $exists: false } };
			} else if (/^exact:/.test(this.search)) {
				query = { name: new RegExp(`^${escapeRegExp(this.search.substring(6))}$`, 'i') };
			} else {
				query = { name: new RegExp(escapeRegExp(this.search), 'i') };
			}
		}
		return this.performSearch(query) as Promise<DBQueryResults<Character>> || Promise.resolve({ items: [], total: 0 });
	}
}
