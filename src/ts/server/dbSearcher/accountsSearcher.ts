
import { compact } from 'lodash';
import { Account as dbAccount } from '../db';
import { Account } from '../../common/interfaces/dbInterfaces';
import { FilterQuery } from 'mongoose';
import { DBQueryResults } from '../../common/interfaces/adminInterfaces';
import { ADMIN_ACCOUNT_FIELDS } from '../../common/admin/adminUtils';
import { ObjectId } from 'mongodb';
import { DAY } from '../../common/constants';
import { DBSearcher } from './searchBase';

const fields = ADMIN_ACCOUNT_FIELDS.join(' ');

export class AccountsSearcher extends DBSearcher<Account> {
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
			return Promise.resolve(this.performSearch({ $expr: {
				auths: {
					$elemMatch: { disabled: true }
				  }
			}}));
		}) || await this.runWithPrefix('banned:', () => {
			return Promise.resolve(this.performSearch({ $expr: { auths: { $elemMatch: { banned: true } } }}));
		}) || await this.runWithNumber('ignores:', count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $size: '$ignores' }, count] }}));
		}) || await this.runWithNumber('ponies:', count => {
			return Promise.resolve(this.performSearch({characterCount: { $gte: count }}));
		}) || await this.runWithNumber('auths:', count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $size: '$auths' }, count] }}));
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
				{
				  'auths': {
						$elemMatch: {
					  $or: [
								{ name: { $regex: this.regexSearch } },
								{ provider: this.regexSearch },
								{ url: this.regexSearch }
					  ]
						}
					}
				},
				{ 'merges': { $elemMatch: { id: this.regexSearch } } }
			])
		};

		return this.performSearch(query) as  Promise<DBQueryResults<Account>>  || Promise.resolve({ items: [], total: 0 });
	}
	protected async performSearch(query: FilterQuery<Account>): Promise<DBQueryResults<Account> | undefined> {
		const total = await dbAccount.countDocuments(query);
		const items = await dbAccount.find(query, fields)
			.limit(this.itemsPerPage)
			.skip(this.page)
			.lean()
			.exec() as Account[];

		const actualItems: Account[] = [];
		this.addManyToResults(items, item => actualItems.push(item));
		return total === 0 ? undefined : { items, total, page: this.page, itemsPerPage: this.itemsPerPage };
	}
}
