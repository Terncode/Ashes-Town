
import { clamp, escapeRegExp } from 'lodash';
import { FilterQuery, Model } from 'mongoose';
import { DBQueryResults } from '../../common/interfaces/adminInterfaces';

export interface SearchParams {
	search?: string;
	page: number;
	sort?: string;
	itemsPerPage: number;
}

export abstract class DBSearcher<A> {
	constructor(private model: Model<any>, private fields: string | undefined, protected params: SearchParams, protected onFound: (item: A) => A = item => item) {}

	public async find(): Promise<DBQueryResults<A>> {
		throw new Error('Method not implemented');
	}
	protected async performSearch(query: FilterQuery<A>): Promise<DBQueryResults<A> | undefined> {
		const total = await this.model.countDocuments(query);
		const items = await this.model.find(query, this.fields)
			.limit(this.itemsPerPage)
			.sort(this.sort || 'createdAt')
			.skip(this.page * this.itemsPerPage)
			.lean()
			.exec() as A[];

		const actualItems: A[] = [];
		this.addManyToResults(items, item => actualItems.push(item));
		return total === 0 ? undefined : { items, total, page: this.page, itemsPerPage: this.itemsPerPage };
	}
	protected async runWithPrefix(prefix: string, action: (phrase: string) => Promise<DBQueryResults<A> | undefined>) {
		if (this.search.startsWith(prefix)) {
			const actualSearch = this.search.substring(prefix.length);
			return await action(actualSearch);
		}
		return undefined;
	}
	protected async runWithPrefixRegex(prefix: string,  action: (regEx: RegExp) => Promise<DBQueryResults<A> | undefined>) {
		if (this.search.startsWith(prefix)) {
			const actualSearch = this.search.substring(prefix.length);
			return await action(new RegExp(escapeRegExp(actualSearch), 'i'));
		}
		return undefined;
	}
	protected async runWithNumber(prefix: string,  action: (phrase: number) => Promise<DBQueryResults<A> | undefined>) {
		if (this.search.startsWith(prefix)) {
			const numberPart = parseInt(this.search.substring(prefix.length), 10);
			if (!isNaN(numberPart)) {
				return await action(numberPart);
			}
		}
		return undefined;
	}
	protected addManyToResults(items: (A | undefined | null)[], added: (item: A) => void) {
		for (const item of items) {
			const resultItem = this.addToResults(item);
			if (resultItem)
				added(resultItem);
		}
	}
	protected addToResults(item: A | undefined | null) {
		if (!item) return undefined;
		return this.onFound(item);
	}
	protected get regexSearch() {
		return new RegExp(escapeRegExp(this.search), 'i');
	}
	protected get search() {
		return this.params.search || '';
	}
	protected get itemsPerPage() {
		return clamp(this.params.itemsPerPage, 1, 100);
	}
	protected get page() {
		return this.params.page;
	}
	protected get sort() {
		return this.params.sort || 'createdAt';
	}
}
