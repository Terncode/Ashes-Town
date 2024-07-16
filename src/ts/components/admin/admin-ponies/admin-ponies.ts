import { Component, OnInit } from '@angular/core';
import { isEqual, debounce } from 'lodash';
import { AdminModel } from '../../services/adminModel';
import { faSync, faFilter, faTrash, faComment, faSpinner } from '../../../client/icons';
import { cloneDeep, delay } from '../../../common/utils';
import { BsModalService } from 'ngx-bootstrap/modal';
import { customConfirm } from '../../../client/popups/confirm';
import { Character } from '../../../common/interfaces/dbInterfaces';
import { SearchQuery } from '../../../common/interfaces/adminInterfaces';

let currentPage = 1;
let query: SearchQuery = {
	itemsPerPage: 20,
	page: 1,
	search: '',
};

@Component({
	selector: 'admin-ponies',
	templateUrl: 'admin-ponies.pug',
	styleUrls: ['admin-ponies.scss'],
})
export class AdminPonies implements OnInit {
	readonly syncIcon = faSync;
	readonly filterIcon = faFilter;
	readonly spinnerIcon = faSpinner;
	readonly trashIcon = faTrash;
	readonly commentIcon = faComment;
	items?: string[];
	itemsPerPage = 20;
	query: SearchQuery = cloneDeep(query);
	loading = false;
	private lastQuery: SearchQuery = cloneDeep(query);
	private totalCount?: number;
	private execSearch = debounce(() => this.fetchPonies(false), 1000);
	constructor(private model: AdminModel, private modalService: BsModalService) {
	}
	get totalItems() {
		return this.totalCount === undefined ? this.model.counts.characters : this.totalCount;
	}
	get search() {
		return query.search;
	}
	set search(value: string | undefined) {
		if (query.search !== value) {
			query.search = value || '';
			this.execSearch();
		}
	}
	get orderBy() {
		return query.sort;
	}
	set orderBy(value: string | undefined) {
		if (query.sort !== value) {
			query.sort = value;
			this.execSearch();
		}
	}
	get currentPage() {
		return currentPage;
	}
	set currentPage(value) {
		if (currentPage !== value) {
			currentPage = value;
			this.fetchPonies(isEqual(this.lastQuery, query));
		}
	}
	ngOnInit() {
		if (this.model.connected) {
			this.fetchPonies(false);
		}
		query.sort = '-lastUsed';
	}
	refresh() {
		this.fetchPonies(false);
	}
	async remove(pony: Character) {
		if (await customConfirm(this.modalService, `Are you sure that you want to remove ${pony.name}[${pony._id}]?`)) {
			this.model.removePony(pony._id)
				.then(() => delay(500))
				.then(() => this.refresh());
		}
	}
	private fetchPonies(skipTotalCount: boolean) {
		const thisQuery = cloneDeep(query);
		this.lastQuery = cloneDeep(query);
		this.loading = true;

		thisQuery.search = thisQuery.search && thisQuery.search.trim();
		thisQuery.page = this.currentPage - 1, skipTotalCount;
		this.model.findPonies(thisQuery)
			.then(result => {
				if (result) {
					if (!skipTotalCount) {
						this.totalCount = result.total;
					}

					this.items = result.items;
				} else {
					this.items = [];
				}
			})
			.finally(() => this.loading = false);
	}
}
