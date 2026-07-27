import { DBSearcher } from './searchBase';
import { SuspiciousMessage as dbSuspiciousMessage } from '../db';
import { SuspiciousMessage } from '../../common/interfaces/dbInterfaces';
import { SearchQueryWithAccount } from '../../common/interfaces/adminInterfaces';
import { Types } from 'mongoose';

const toObjectId = (id: string) => /^[a-f0-9]{24}$/i.test(id.trim()) ? new Types.ObjectId(id.trim()) : id;

export class SuspiciousSearcher extends DBSearcher<SuspiciousMessage> {
	constructor(fields: string, private paramsEx: SearchQueryWithAccount<Types.ObjectId>) {
		super(dbSuspiciousMessage, fields, { ...paramsEx, sort: '-createdAt' });
	}

	async find() {
		const account = this.paramsEx.account ? { account: this.paramsEx.account } : {};

		return (!this.paramsEx.account && await this.runWithPrefix('account:', account => {
			return this.performSearch({ account: toObjectId(account) });
		})) || await this.runWithPrefix('pony:', pony => {
			return this.performSearch({ pony: toObjectId(pony), ...account });
		}) || await this.runWithPrefix('server:', server => {
			return this.performSearch({ server, ...account });
		}) || await this.runWithPrefix('map:', map => {
			return this.performSearch({ map, ...account });
		}) || await this.performSearch(
			{message: this.getRegexSearch(), ...account }) || Promise.resolve({ items: [], total: 0 }
		);
	}
}
