
import { compact, escapeRegExp } from 'lodash';
import { Account } from './db';
import { IAccount } from '../common/interfaces/dbInterfaces';
import { OptimizedCache } from '../common/utilClasses';
import { FilterQuery } from 'mongoose';
import { DBQueryResults } from '../common/interfaces/adminInterfaces';
import { ADMIN_ACCOUNT_FIELDS } from '../common/admin/adminUtils';
import { ObjectId } from 'mongodb';
import { DAY } from '../common/constants';

const fields = ADMIN_ACCOUNT_FIELDS.join(' ');
export class AccountSearcher {
	private results: IAccount[] = [];
	private searcher: {
		query: string;
		regex: RegExp;
	};

	constructor(private accountCache: OptimizedCache<IAccount, string>, search: string, private page: number, private itemsPerPage: number ) {
		this.searcher = {
			query: escapeRegExp(search),
			regex: new RegExp(escapeRegExp(search), 'i')
		};
	}

	async find() {
		this.results = [];

		const fromNow = (days: number) => {
			const now = new Date();
			return new Date(now.getTime() - days * DAY);
		};

		return await this.runWithPrefixRegex('name:', this.searcher.query, regex => {
			return Promise.resolve(this.performSearch({ name: { $regex: regex } }));
		}) || await this.runWithPrefixRegex('note:', this.searcher.query, regex => {
			return Promise.resolve(this.performSearch({ note: { $regex: regex } }));
		}) || await this.runWithPrefixRegex('email:', this.searcher.query, regex => {
			return Promise.resolve(this.performSearch({ emails: { $elemMatch: { $regex: regex } } }));
		}) || await this.runWithPrefix('role:', this.searcher.query, role => {
			return Promise.resolve(this.performSearch({ roles: role }));
		}) || await this.runWithPrefix('exact:', this.searcher.query, name => {
			return Promise.resolve(this.performSearch({ $expr: {
				$eq: [
				  { $toLower: '$name' },
				  name.toLowerCase()
				]
			}}));
		}) || await this.runWithPrefix('disabled:', this.searcher.query, () => {
			return Promise.resolve(this.performSearch({ $expr: {
				auths: {
					$elemMatch: { disabled: true }
				  }
			}}));
		}) || await this.runWithPrefix('banned:', this.searcher.query, () => {
			return Promise.resolve(this.performSearch({ $expr: {
				auths: {
					$elemMatch: { banned: true }
				  }
			}}));
		}) || await this.runWithNumber('ignores:', this.searcher.query, count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $size: '$ignores' }, count] }}));
		}) || await this.runWithNumber('ponies:', this.searcher.query, count => {
			return Promise.resolve(this.performSearch({characterCount: { $gte: count }}));
		}) || await this.runWithNumber('auths:', this.searcher.query, count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $size: '$auths' }, count] }}));
		}) || await this.runWithNumber('old:', this.searcher.query, days => {
			const maxDate = fromNow(days * DAY).getTime();
			return Promise.resolve(this.performSearch({$or: [
				{ lastVisit: { $exists: false } },
				{ lastVisit: { $lt: new Date(maxDate) } }
			  ]}));
		}) || await this.runWithNumber('age:', this.searcher.query, age => {
			const currentYear = new Date().getFullYear();
			return Promise.resolve(this.performSearch({$or: [
				{ $expr: { $eq: [{ $subtract: [currentYear, '$birthyear'] }, age] } },
				{ $expr: { $eq: [{ $year: '$birthdate' }, currentYear - age] } }
			  ]}));
		})
		|| await this.runWithNumber('spam:', this.searcher.query, count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $ifNull: ['$counters.spam', 0] }, count] }}));
		}) || await this.runWithNumber('swearing:', this.searcher.query, count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $ifNull: ['$counters.swears', 0] }, count] }}));
		}) || await this.runWithNumber('timeouts:', this.searcher.query, count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $ifNull: ['$counters.timeouts', 0] }, count] }}));
		}) || await this.runWithNumber('limits:', this.searcher.query, count => {
			return Promise.resolve(this.performSearch({$expr: { $gte: [{ $ifNull: ['$counters.inviteLimit', 0] }, count] }}));
		}) || this.genericSearch();
	}
	private async runWithPrefix(prefix: string, query: string,  action: (phrase: string) => Promise<DBQueryResults<IAccount> | undefined>): Promise<DBQueryResults<IAccount>> | undefined {
		if (query.startsWith(prefix)) {
			const actualSearch = query.substring(prefix.length);
			return await action(actualSearch);
		}
		return undefined;
	}
	private async runWithPrefixRegex(prefix: string, query: string,  action: (regEx: RegExp) => Promise<DBQueryResults<IAccount> | undefined>): Promise<DBQueryResults<IAccount>> | undefined {
		if (query.startsWith(prefix)) {
			const actualSearch = query.substring(prefix.length);
			return await action( new RegExp(escapeRegExp(actualSearch), 'i'));
		}
		return undefined;
	}
	private async runWithNumber(prefix: string, query: string,  action: (phrase: number) => Promise<DBQueryResults<IAccount> | undefined>): Promise<DBQueryResults<IAccount>> | undefined {
		if (query.startsWith(prefix)) {
			const numberPart = parseInt(query.substring(prefix.length), 10);
			if (!isNaN(numberPart)) {
				return await action(numberPart);
			}
		}
		return undefined;
	}


	private addManyToResults(accounts: (IAccount | undefined | null)[], added: (acc: IAccount) => void) {
		for (const account of accounts) {
			const acc = this.addToResults(account);
			if (acc) {
				added(acc);
			}
		}
	}

	private addToResults(account: IAccount | undefined | null) {
		if (!account) return undefined;
		const cachedAccount = this.results.find(a => a._id.toString() === account._id.toString());
		if (cachedAccount) {
			return cachedAccount;
		} else {
			this.results.push(account);
			this.accountCache.add(account);
			return account;
		}
	}

	private async genericSearch(): Promise<DBQueryResults<IAccount>> {
		const isValidObjectId = ObjectId.isValid(this.searcher.query) && /^[a-fA-F0-9]{24}$/.test(this.searcher.query);
  		const searchById = isValidObjectId ? new ObjectId(this.searcher.query) : this.searcher.query;

		const query: FilterQuery<IAccount> = {
			$or: compact([
				isValidObjectId ? { _id: searchById } : null,
				{ name: { $regex: this.searcher.regex } },
				{ note: { $regex: this.searcher.regex } },
				{ 'roles': { $elemMatch: { $regex: this.searcher.regex } } },
				{ 'emails': { $elemMatch: { $regex: this.searcher.regex } } },
				{
				  'auths': {
						$elemMatch: {
					  $or: [
								{ name: { $regex: this.searcher.regex } },
								{ provider: this.searcher.regex },
								{ url: this.searcher.regex }
					  ]
						}
				  }
				},
				{ 'merges': { $elemMatch: { id: this.searcher.regex } } }
			])
		};

		return this.performSearch(query) as  Promise<DBQueryResults<IAccount>>  || Promise.resolve({ items: [], total: 0 });
	}
	private async performSearch(query: FilterQuery<IAccount>): Promise<DBQueryResults<IAccount> | undefined> {
		const total = await Account.countDocuments(query);
		const items = await Account.find(query, fields)
			.limit(this.itemsPerPage)
			.skip(this.page)
			.exec() as IAccount[];

		const actualItems: IAccount[] = [];
		this.addManyToResults(items, item => actualItems.push(item));
		return total === 0 ? undefined : { items, total, page: this.page, itemsPerPage: this.itemsPerPage };
	}

}
