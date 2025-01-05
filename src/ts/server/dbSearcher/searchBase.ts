
import { clamp, escapeRegExp } from 'lodash';
import { Expression, FilterQuery, Model } from 'mongoose';
import { DBQueryResults, SearchQuery } from '../../common/interfaces/adminInterfaces';

export abstract class DBSearcher<A> {
	constructor(private model: Model<any>, private fields: string | undefined, protected params: SearchQuery, protected onFound: (item: A) => A = item => item) {}

	public async find(): Promise<DBQueryResults<A>> {
		throw new Error('Method not implemented');
	}
	protected async performSearch(query: FilterQuery<A>): Promise<DBQueryResults<A>> {
		const result = await this.model.aggregate([
			{ $match: query },
			{
			  $facet: {
					totalCount: [{ $count: 'count' }],
					items: [
				  { $sort: this.sort },
				  { $skip: this.page * this.itemsPerPage },
				  { $limit: this.itemsPerPage },
				  { $project: this.fields ? this.fields.split(' ').reduce((any, field) => {
							(any as any)[field] = 1;
							return any;
				  }, {}) : {} }
					]
			  }
			}
		  ]).exec();
		const total = result[0].totalCount[0] ? result[0].totalCount[0].count : 0;
		const items = result[0].items as A[];
		const actualItems: A[] = [];
		this.addManyToResults(items, item => actualItems.push(item));

		return { items, total, page: this.page, itemsPerPage: this.itemsPerPage };
	}
	protected async runWithPrefix(prefix: string, action: (phrase: string) => Promise<DBQueryResults<A>>) {
		if (this.search.startsWith(prefix)) {
			const actualSearch = this.search.substring(prefix.length);
			return await action(actualSearch);
		}
		return undefined;
	}
	protected async runWithPrefixRegex(prefix: string,  action: (regEx: RegExp) => Promise<DBQueryResults<A>>) {
		if (this.search.startsWith(prefix)) {
			const actualSearch = this.search.substring(prefix.length);
			return await action(new RegExp(escapeRegExp(actualSearch), 'i'));
		}
		return undefined;
	}
	protected async runWithNumber(prefix: string,  action: (phrase: number) => Promise<DBQueryResults<A>>) {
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
	protected get sort(): Record<string, 1 | -1 | Expression.Meta> {
		console.log(this.params.sort, this, 'aaa');
		if (this.params.sort) {
			if (this.params.sort.startsWith('-')) {
				return { [this.params.sort.substring(1)]: -1 };
			} else if (this.params.sort.startsWith('+')) {
				return { [this.params.sort.substring(1)]: 1 };
			} else {
				return { [this.params.sort]: 1 };
			}
		}
		return { createdAt: 1};
	}
	protected get sortStr() {
		return this.params.sort || 'createdAt';
	}
}
