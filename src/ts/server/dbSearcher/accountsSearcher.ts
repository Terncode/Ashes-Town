
import { Auth as dbAuth, Account as dbAccount } from '../db';
import { Account } from '../../common/interfaces/dbInterfaces';
import { DBQueryResults, FindAccountQuery } from '../../common/interfaces/adminInterfaces';
import { QueryFilter, Types } from 'mongoose';
import { DAY } from '../../common/constants';
import { DBSearcher } from './searchBase';
import { empty } from '../../common/utils';


export class AccountsSearcher extends DBSearcher<Account> {
	constructor(fields: string, private paramsEx: FindAccountQuery, onFound: (item: Account) => Account) {
		super(dbAccount, fields, paramsEx, onFound);
	}

	async find() {
		const not = this.paramsEx.not;
		return await this.runWithPrefixRegex('name:', regex => {
			return Promise.resolve(
				this.performSearch(
					not ? { name: { $not: { $regex: regex } } } : { name: { $regex: regex } })
			);
		}) || await this.runWithPrefixRegex('note:', regex => {
			return Promise.resolve(
				this.performSearch(
					not ? { note: { $not: { $regex: regex } } } : { note: { $regex: regex } })
			);
		}) || await this.runWithPrefixRegex('email:', regex => {
			return Promise.resolve(
				this.performSearch(
					not ?
					{ emails: { $not: { $elemMatch: { $regex: regex } } } } :
					{ emails: { $elemMatch: { $regex: regex } } })
			);
		}) || await this.runWithPrefix('authurl:', url => {
			return this.performAuthSearch({ url }, not);
		}) || await this.runWithPrefix('role:', role => {
			return Promise.resolve(
				this.performSearch(not ? { roles: { $ne: role } } : { roles: role }));
		}) || await this.runWithPrefix('exact:', name => {
			return Promise.resolve(
				this.performSearch(not ? {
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
			return this.performAuthSearch({ disabled: true }, not);
		}) || await this.runWithPrefix('banned:', () => {
			return this.performAuthSearch({ banned: true }, not);
		}) || await this.runWithNumber('ignores:', count => {
			return Promise.resolve(
				this.performSearch(
					not ?
					{ $expr: { $lt: [{ $size: { $ifNull: ['$ignores', []] } }, count] } } :
					{ $expr: { $gte: [{ $size: { $ifNull: ['$ignores', []] } }, count] } }));
		}) || await this.runWithNumber('ponies:', count => {
			return Promise.resolve(
				this.performSearch(not ? { characterCount: { $lt: count } } : { characterCount: { $gte: count } }));
		}) || await this.runWithPrefixRegex('auth:', regex => {
			return this.performAuthSearch({ $or: [{ name: regex }, { url: regex }] }, not);
		}) || await this.runWithNumber('auths:', async count => {
			const result = await dbAuth.aggregate<{ _id: Types.ObjectId; }>([
				{ $match: { account: { $ne: null } } },
				{ $group: { _id: '$account', count: { $sum: 1 } } },
				{ $match: { count: { $gte: count } } },
				{ $project: { _id: 1 } },
			]).exec();
			return this.searchByIds(result.map(a => a._id), not);
		}) || await this.runWithNumber('old:', days => {
			const query = {
				$or: [
					{ lastVisit: { $exists: false } },
					{ lastVisit: { $lt: new Date(Date.now() - days * DAY) } }
				]
			};
			return this.performSearch(not ? { $nor: [query] } : query);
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
			return Promise.resolve(
				this.performSearch(
					not ?
					{ $expr: { $lt: [{ $ifNull: ['$counters.spam', 0] }, count] } } :
					{ $expr: { $gte: [{ $ifNull: ['$counters.spam', 0] }, count] } }));
		}) || await this.runWithNumber('swearing:', count => {
			return Promise.resolve(
				this.performSearch(not ?
					{ $expr: { $lt: [{ $ifNull: ['$counters.swears', 0] }, count] } } :
					{ $expr: { $gte: [{ $ifNull: ['$counters.swears', 0] }, count] } }));
		}) || await this.runWithNumber('timeouts:', count => {
			return Promise.resolve(
				this.performSearch(
					not ?
					{ $expr: { $lt: [{ $ifNull: ['$counters.timeouts', 0] }, count] } } :
					{ $expr: { $gte: [{ $ifNull: ['$counters.timeouts', 0] }, count] } })
			);
		}) || await this.runWithNumber('limits:', count => {
			return Promise.resolve(
				this.performSearch(
					not ?
					{ $expr: { $lt: [{ $ifNull: ['$counters.inviteLimit', 0] }, count] } } :
					{ $expr: { $gte: [{ $ifNull: ['$counters.inviteLimit', 0] }, count] } })
			);
		}) || this.genericSearch(not);
	}
	protected override performSearch(query: QueryFilter<any>): Promise<DBQueryResults<Account>> {
		const filter = this.getShowOnlyFilter();
		return super.performSearch(filter ? { $and: [query, filter] } : query);
	}

	private getShowOnlyFilter(): QueryFilter<any> | undefined {
		const now = Date.now();

		switch (this.paramsEx.showOnly) {
			case 'banned':
				return {
					$or: [
						{ ban: -1 }, { ban: { $gt: now } },
						{ mute: -1 }, { mute: { $gt: now } },
						{ shadow: -1 }, { shadow: { $gt: now } },
					]
				};
			case 'timed out':
				return { $or: [{ ban: { $gt: now } }, { mute: { $gt: now } }, { shadow: { $gt: now } }] };
			case 'with flags':
				return { flags: { $nin: [null, 0] } };
			case 'notes':
				return { note: { $nin: [null, ''] } };
			case 'supporters':
				return {
					$or: [
						{ supporterLevel: { $ne: null } },
						{ supporterFlags: { $nin: [null, 0] } },
						{ supporterDeclinedSince: { $ne: null } },
					]
				};
			default:
				return undefined;
		}
	}

	private async genericSearch(not: boolean): Promise<DBQueryResults<Account>> {
		if (!this.search) {
			return this.performSearch(empty);
		}

		const regex = this.getRegexSearch();
		const accountIds = await dbAuth.distinct('account', { $or: [{ name: regex }, { url: regex }] }).exec();
		const ids = accountIds.filter(id => id);

		if (/^[a-fA-F0-9]{24}$/.test(this.search)) {
			ids.push(new Types.ObjectId(this.search));
		}

		return this.performSearch({
			[not ? '$nor' : '$or']: [
				{ _id: { $in: ids } },
				{ name: { $regex: regex } },
				{ note: { $regex: regex } },
				{ roles: { $elemMatch: { $regex: regex } } },
				{ emails: { $elemMatch: { $regex: regex } } },
				{ merges: { $elemMatch: { id: regex } } },
			]
		});
	}

	private async performAuthSearch(query: QueryFilter<any>, not: boolean) {
		return this.searchByIds(await dbAuth.distinct('account', query).exec(), not);
	}

	private searchByIds(ids: any[], not: boolean) {
		return this.performSearch({ _id: { [not ? '$nin' : '$in']: ids.filter(id => id) } });
	}
}
