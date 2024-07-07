
import { compact } from 'lodash';
import { Auth as dbAuth, Account as dbAccount } from '../db';
import { Account, Auth } from '../../common/interfaces/dbInterfaces';
import { FilterQuery } from 'mongoose';
import { DBQueryResults } from '../../common/interfaces/adminInterfaces';
import { ObjectId } from 'mongodb';
import { DAY } from '../../common/constants';
import { DBSearcher, SearchParams } from './searchBase';

export interface SearchParamsEx extends SearchParams {
	not: boolean;
	showOnly: string | 'banned' | 'timed out' | 'with flags' | 'notes' | 'supporters'
}


// if (showOnly === 'banned') {
// 	return hasAnyBan;
// } else if (showOnly === 'timed out') {
// 	return i => !!((i.mute && i.mute > now) || (i.shadow && i.shadow > now) || (i.ban && i.ban > now));
// } else if (showOnly === 'with flags') {
// 	return i => !!i.flags;
// } else if (showOnly === 'notes') {
// 	return i => !!i.note;
// } else if (showOnly === 'supporters') {

export class AccountsSearcher extends DBSearcher<Account> {
	constructor(fields: string, private paramsEx: SearchParamsEx, onFound: (item: Account) => Account) {
		super(dbAccount, fields, paramsEx, onFound);
	}

	async find() {
		const not = this.paramsEx.not;
		const fromNow = (days: number) => {
			const now = new Date();
			return new Date(now.getTime() - days * DAY);
		};

		return await this.runWithPrefixRegex('name:', regex => {
			return Promise.resolve(this.performSearch(not ? { name: { $not: { $regex: regex } } } : { name: { $regex: regex } }));
		}) || await this.runWithPrefixRegex('note:', regex => {
			return Promise.resolve(this.performSearch(not ? { note: { $not: { $regex: regex } } } : { note: { $regex: regex } }));
		}) || await this.runWithPrefixRegex('email:', regex => {
			return Promise.resolve(this.performSearch(not ? { emails: { $not: { $elemMatch: { $regex: regex } } } } : { emails: { $elemMatch: { $regex: regex } } }));
		}) || await this.runWithPrefix('authurl:', url => {
			return Promise.resolve(this.performAuthSearch(not ? { url: { $exists: true, $ne: url } } : { url }));
		}) || await this.runWithPrefix('role:', role => {
			return Promise.resolve(this.performSearch(not ? { roles: { $ne: role } } : { roles: role }));
		}) || await this.runWithPrefix('exact:', name => {
			return Promise.resolve(this.performSearch(not ? {
				$expr: {
					$ne: [
						{ $toLower: '$name' },
						name.toLowerCase()
					]
				}
			} : {
				$expr: {
					$eq: [
						{ $toLower: '$name' },
						name.toLowerCase()
					]
				}
			}));
		}) || await this.runWithPrefix('disabled:', () => {
			return Promise.resolve(this.performAuthSearch(not ? { disabled: { $ne: true } } : { disabled: true }));
		}) || await this.runWithPrefix('banned:', () => {
			return Promise.resolve(this.performAuthSearch(not ? { banned: { $ne: true } } : { banned: true }));
		}) || await this.runWithNumber('ignores:', count => {
			return Promise.resolve(this.performSearch(not ? { $expr: { $lt: [{ $size: '$ignores' }, count] } } : { $expr: { $gte: [{ $size: '$ignores' }, count] } }));
		}) || await this.runWithNumber('ponies:', count => {
			return Promise.resolve(this.performSearch(not ? { characterCount: { $lt: count } } : { characterCount: { $gte: count } }));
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
			const queryAccounts = { _id: { $in: result.map(a => a.account) } };
			return Promise.resolve(this.performSearch(queryAccounts));
		}) || await this.runWithNumber('old:', days => {
			const maxDate = fromNow(days * DAY).getTime();
			return Promise.resolve(this.performSearch(not ? {
				$nor: [
					{ lastVisit: { $exists: false } },
					{ lastVisit: { $lt: new Date(maxDate) } }
				]
			} : {
				$or: [
					{ lastVisit: { $exists: false } },
					{ lastVisit: { $lt: new Date(maxDate) } }
				]
			}));
		}) || await this.runWithNumber('age:', age => {
			const currentYear = new Date().getFullYear();
			return Promise.resolve(this.performSearch(not ? {
				$nor: [
					{ $expr: { $eq: [{ $subtract: [currentYear, '$birthyear'] }, age] } },
					{ $expr: { $eq: [{ $year: '$birthdate' }, currentYear - age] } }
				]
			} : {
				$or: [
					{ $expr: { $eq: [{ $subtract: [currentYear, '$birthyear'] }, age] } },
					{ $expr: { $eq: [{ $year: '$birthdate' }, currentYear - age] } }
				]
			}));
		}) || await this.runWithNumber('spam:', count => {
			return Promise.resolve(this.performSearch(not ? { $expr: { $lt: [{ $ifNull: ['$counters.spam', 0] }, count] } } : { $expr: { $gte: [{ $ifNull: ['$counters.spam', 0] }, count] } }));
		}) || await this.runWithNumber('swearing:', count => {
			return Promise.resolve(this.performSearch(not ? { $expr: { $lt: [{ $ifNull: ['$counters.swears', 0] }, count] } } : { $expr: { $gte: [{ $ifNull: ['$counters.swears', 0] }, count] } }));
		}) || await this.runWithNumber('timeouts:', count => {
			return Promise.resolve(this.performSearch(not ? { $expr: { $lt: [{ $ifNull: ['$counters.timeouts', 0] }, count] } } : { $expr: { $gte: [{ $ifNull: ['$counters.timeouts', 0] }, count] } }));
		}) || await this.runWithNumber('limits:', count => {
			return Promise.resolve(this.performSearch(not ? { $expr: { $lt: [{ $ifNull: ['$counters.inviteLimit', 0] }, count] } } : { $expr: { $gte: [{ $ifNull: ['$counters.inviteLimit', 0] }, count] } }));
		}) || this.genericSearch(not);
	}
	protected override performSearch (query: FilterQuery<Account>): Promise<DBQueryResults<Account>> {
		switch (this.paramsEx.showOnly) {
			case 'banned': {
				const now = new Date();
				return super.performSearch({
					...query,
					$or: [
						{ ban: { $exists: true, $eq: -1 } },
						{ ban: { $exists: true, $gt: now } },
						{ mute: { $exists: true, $eq: -1 } },
						{ mute: { $exists: true, $gt: now } },
						{ shadow: { $exists: true, $eq: -1 } },
						{ shadow: { $exists: true, $gt: now } },
					]
				});
			}
			case 'timed out': {
				const now = new Date();
				return super.performSearch({
					...query,
					$or: [
						{ mute: { $gt: now } },
						{ shadow: { $gt: now } },
						{ ban: { $gt: now } }
					]
				});
			}
			case 'with flags': {
				return super.performSearch({
					...query,
					flags: { $exists: true, $ne: null }
				});
			}
			case 'notes': {
				return super.performSearch({
					...query,
					note: { $exists: true, $ne: null }
				});
			}
			case 'supporters': {
				return super.performSearch({
					...query,
					$or: [
						{ supporterLevel: { $exists: true, $ne: null } },
						{ supporterFlags: { $exists: true, $ne: null } },
						{ supporterDeclinedSince: { $exists: true, $ne: null } }
					]
				});
			}
		}
		return super.performSearch(query);
	}

	private async genericSearch(not: boolean): Promise<DBQueryResults<Account>> {
		const isValidObjectId = ObjectId.isValid(this.search) && /^[a-fA-F0-9]{24}$/.test(this.search);
  		const searchById = isValidObjectId ? new ObjectId(this.search) : this.search;

		const query: FilterQuery<Account> = {
			[not ?  '$nor' : '$or']: compact([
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
