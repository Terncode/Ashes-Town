
import { escapeRegExp } from 'lodash';
import { Account } from '../../common/interfaces/dbInterfaces';
import { FilterQuery } from 'mongoose';
import { DBQueryResults } from '../../common/interfaces/adminInterfaces';

export interface AccountSearcherStore {
	add: (account: Account) => Account;
}

export abstract class DBSearcher<A> {
	constructor(private accountStore: AccountSearcherStore, protected search: string, protected page: number, protected itemsPerPage: number ) {}

	public async find(): Promise<DBQueryResults<A>> {
		throw new Error('Method not implemented');
	}
	protected async performSearch(_query: FilterQuery<A>): Promise<DBQueryResults<A> | undefined> {
		throw new Error('Method not implemented');
	}
	protected async runWithPrefix(prefix: string, action: (phrase: string) => Promise<DBQueryResults<Account> | undefined>) {
		if (this.search.startsWith(prefix)) {
			const actualSearch = this.search.substring(prefix.length);
			return await action(actualSearch);
		}
		return undefined;
	}
	protected async runWithPrefixRegex(prefix: string,  action: (regEx: RegExp) => Promise<DBQueryResults<Account> | undefined>) {
		if (this.search.startsWith(prefix)) {
			const actualSearch = this.search.substring(prefix.length);
			return await action(new RegExp(escapeRegExp(actualSearch), 'i'));
		}
		return undefined;
	}
	protected async runWithNumber(prefix: string,  action: (phrase: number) => Promise<DBQueryResults<Account> | undefined>) {
		if (this.search.startsWith(prefix)) {
			const numberPart = parseInt(this.search.substring(prefix.length), 10);
			if (!isNaN(numberPart)) {
				return await action(numberPart);
			}
		}
		return undefined;
	}
	protected addManyToResults(accounts: (Account | undefined | null)[], added: (acc: Account) => void) {
		for (const account of accounts) {
			const acc = this.addToResults(account);
			if (acc)
				added(acc);
		}
	}
	protected addToResults(account: Account | undefined | null) {
		if (!account) return undefined;
		return this.accountStore.add(account);
	}
	protected get regexSearch() {
		return new RegExp(escapeRegExp(this.search), 'i');
	}
}
