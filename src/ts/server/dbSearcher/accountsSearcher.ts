
import { compact } from 'lodash';
import { Auth as dbAuth, Account as dbAccount } from '../db';
import { Account, Auth } from '../../common/interfaces/dbInterfaces';
import { FilterQuery } from 'mongoose';
import { DBQueryResults } from '../../common/interfaces/adminInterfaces';
import { ObjectId } from 'mongodb';
import { DAY } from '../../common/constants';
import { DBSearcher, SearchParams } from './searchBase';

export class AccountsSearcher extends DBSearcher<Account> {
	constructor(fields: string, params: SearchParams, onFound: (item: Account) => Account) {
		super(dbAccount, fields, params, onFound);
	}

	async find() {
		const fromNow = (days: number) => {
			const now = new Date();
			return new Date(now.getTime() - days * DAY);
		};

		return await this.runWithPrefixRegex('name:', regex => {
			return Promise.resolve(this.performSearch({ name: { $regex: regex } }));
		}) || await this.runWithPrefixRegex('note:', regex => {
			return Promise.resolve(this.performSearch({ note: { $regex: regex } }));
		}) || await this.runWithPrefixRegex('email:', regex => {
			return Promise.resolve(this.performSearch({ emails: { $elemMatch: { $regex: regex } } }));
		}) || await this.runWithPrefix('authurl:', url => {
			return this.performAuthSearch({ url });
		}) || await this.runWithPrefix('role:', role => {
			return Promise.resolve(this.performSearch({ roles: role }));
		}) || await this.runWithPrefix('exact:', name => {
			return Promise.resolve(this.performSearch({ $expr: {
				$eq: [
				  { $toLower: '$name' },
				  name.toLowerCase()
				]
			}}));
		}) || await this.runWithPrefix('disabled:', () => {
			return Promise.resolve(this.performAuthSearch({ disabled: true }));
		}) || await this.runWithPrefix('banned:', () => {
			return Promise.resolve(this.performAuthSearch({ banned: true}));
		}) || await this.runWithNumber('ignores:', count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $size: '$ignores' }, count] }}));
		}) || await this.runWithNumber('ponies:', count => {
			return Promise.resolve(this.performSearch({characterCount: { $gte: count }}));
		}) || await this.runWithNumber('auths:', async count => {
			const result = await dbAuth.aggregate([
				{ $group: { _id: '$account', ids: { $push: '$_id' }, count: { $sum: 1 } } },
				{ $match: { count } },
				{ $project: { _id: 0, account: '$_id', ids: 1 } }
			])
				.limit(this.itemsPerPage)
				.sort(this.sort || 'createdAt')
				.skip(this.page * this.itemsPerPage)
				.exec() as Auth[];
			const queryAccounts = {_id : {$in : result.map(a => a.account)}};
			return Promise.resolve(this.performSearch(queryAccounts));
		}) || await this.runWithNumber('old:', days => {
			const maxDate = fromNow(days * DAY).getTime();
			return Promise.resolve(this.performSearch({$or: [
				{ lastVisit: { $exists: false } },
				{ lastVisit: { $lt: new Date(maxDate) } }
			  ]}));
		}) || await this.runWithNumber('age:', age => {
			const currentYear = new Date().getFullYear();
			return Promise.resolve(this.performSearch({$or: [
				{ $expr: { $eq: [{ $subtract: [currentYear, '$birthyear'] }, age] } },
				{ $expr: { $eq: [{ $year: '$birthdate' }, currentYear - age] } }
			  ]}));
		})
		|| await this.runWithNumber('spam:', count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $ifNull: ['$counters.spam', 0] }, count] }}));
		}) || await this.runWithNumber('swearing:', count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $ifNull: ['$counters.swears', 0] }, count] }}));
		}) || await this.runWithNumber('timeouts:', count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $ifNull: ['$counters.timeouts', 0] }, count] }}));
		}) || await this.runWithNumber('limits:', count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $ifNull: ['$counters.inviteLimit', 0] }, count] }}));
		}) || this.genericSearch();
	}
	private async genericSearch(): Promise<DBQueryResults<Account>> {
		const isValidObjectId = ObjectId.isValid(this.search) && /^[a-fA-F0-9]{24}$/.test(this.search);
  		const searchById = isValidObjectId ? new ObjectId(this.search) : this.search;

		const query: FilterQuery<Account> = {
			$or: compact([
				isValidObjectId ? { _id: searchById } : null,
				{ name: { $regex: this.regexSearch } },
				{ note: { $regex: this.regexSearch } },
				{ 'roles': { $elemMatch: { $regex: this.regexSearch } } },
				{ 'emails': { $elemMatch: { $regex: this.regexSearch } } },
				{ 'merges': { $elemMatch: { id: this.regexSearch } } }
			])
		};
		const result = await this.performSearch(query);
		const authCount = this.itemsPerPage - result.total;
		if (authCount) {
			const additionalResult = await this.performAuthSearch({
				$or: [
					{ name: { $regex: this.regexSearch } },
					{ provider: this.regexSearch },
					{ url: this.regexSearch }
				]}

			);
			result.total += additionalResult.total;
			result.items.push(...additionalResult.items);
		}
		return result;
	}
	private async performAuthSearch(query: FilterQuery<Auth>, itemsPerPage = this.itemsPerPage) {
		const authItems = await dbAuth.find(query, 'account')
			.limit(this.itemsPerPage)
			.sort(this.sort || 'createdAt')
			.skip(this.page * itemsPerPage)
			.lean()
			.exec() as Auth[];

		const queryAccounts = {_id : {$in : authItems.map(a => a.account)}};
		return this.performSearch(queryAccounts);
	}
}
