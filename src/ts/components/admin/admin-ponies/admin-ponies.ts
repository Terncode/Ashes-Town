import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { AdminModel } from '../../services/adminModel';
import { faSync, faFilter, faTrash, faComment, faSpinner, faMagnifyingGlass } from '../../../client/icons';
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
let totalItems = 0;
let loading = false;

@Component({
	selector: 'admin-ponies',
	templateUrl: 'admin-ponies.pug',
	styleUrls: ['admin-ponies.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminPonies implements OnInit {
	readonly syncIcon = faSync;
	readonly filterIcon = faFilter;
	readonly spinnerIcon = faSpinner;
	readonly trashIcon = faTrash;
	readonly commentIcon = faComment;
	readonly searchIcon = faMagnifyingGlass;
	items?: string[];
	itemsPerPage = 20;
	query: SearchQuery = cloneDeep(query);
	constructor(private model: AdminModel, private modalService: BsModalService) {
	}
	get loading() {
		return loading;
	}
	get totalItems() {
		return totalItems;
	}
	get search() {
		return query.search;
	}
	set search(value: string | undefined) {
		if (query.search !== value) {
			query.search = value || '';
		}
	}
	get orderBy() {
		return query.sort;
	}
	set orderBy(value: string | undefined) {
		if (query.sort !== value) {
			query.sort = value;
			this.fetchPonies();
		}
	}
	get currentPage() {
		return currentPage;
	}
	set currentPage(value) {
		if (currentPage !== value) {
			currentPage = value;
			this.fetchPonies();
		}
	}
	ngOnInit() {
		query.sort = '-lastUsed';
	}
	refresh() {
		if (loading) return;
		this.fetchPonies();
	}
	async remove(pony: Character) {
		if (await customConfirm(this.modalService, `Are you sure that you want to remove ${pony.name}[${pony._id}]?`)) {
			this.model.removePony(pony._id)
				.then(() => delay(500))
				.then(() => this.refresh());
		}
	}
	private fetchPonies() {
		const thisQuery = cloneDeep(query);
		loading = true;

		thisQuery.search = thisQuery.search && thisQuery.search.trim();
		thisQuery.page = this.currentPage - 1;
		this.model.findPonies(thisQuery)
			.then(result => {
				if (result) {
					totalItems = result.total;

					this.items = result.items;
				} else {
					this.items = [];
				}
			})
			.finally(() => loading = false);
	}
}
