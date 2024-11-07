import { DBSearcher } from './searchBase';
import { SuspiciousMessage as dbSuspiciousMessage } from '../db';
import { SuspiciousMessage } from '../../common/interfaces/dbInterfaces';
import { SearchQueryWithAccount } from '../../common/interfaces/adminInterfaces';
import { ObjectId } from 'mongodb';

export class SuspiciousSearcher extends DBSearcher<SuspiciousMessage> {
	constructor(fields: string, private paramsEx: SearchQueryWithAccount<ObjectId>) {
		super(dbSuspiciousMessage, fields, paramsEx);
	}

	async find() {
		const account = this.paramsEx.account ? { account: this.paramsEx.account } : {};

		return (!this.paramsEx.account && await this.runWithPrefix('account:', account => {
			return this.performSearch({ account });
		})) || await this.runWithPrefix('pony:', pony => {
			return this.performSearch({ pony, ...account });
		}) || await this.runWithPrefix('server:', server => {
			return this.performSearch({ server, ...account });
		}) || await this.runWithPrefix('map:', map => {
			return this.performSearch({ map, ...account });
		}) || await this.performSearch({message: this.regexSearch, ...account }) || Promise.resolve({ items: [], total: 0 });
	}
	protected get sort() {
		return '-createdAt';
	}

}
