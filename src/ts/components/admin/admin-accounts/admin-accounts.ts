import { Component, TemplateRef, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AdminModel } from '../../services/adminModel';
import { faSync, faComment, faFilter, faEraser, faSpinner,
	faMagnifyingGlass } from '../../../client/icons';
import { customPrompt } from '../../../client/popups/prompt';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import { Account } from '../../../common/interfaces/dbInterfaces';
import { sumArray } from '../../../common/utils';
import { isModTab } from '../../../common/admin/adminUtils';
import { PropertyKey } from '../admin-duplicate-modal/admin-duplicate-modal';

let showOnly = 'all';
let search = '';
let currentPage = 1;
let not = false;
let loading = false;
let totalItems = 0;
let itemsOnPageIds: string[] = [];
let lastSearch = '';
let requestId = 0;


@Component({
	selector: 'admin-accounts',
	templateUrl: 'admin-accounts.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminAccounts {
	@ViewChild('duplicateModal', { static: true }) duplicateModal!: TemplateRef<any>;
	modalRef?: BsModalRef;
	readonly syncIcon = faSync;
	readonly searchIcon = faMagnifyingGlass;
	readonly filterIcon = faFilter;
	readonly commentIcon = faComment;
	readonly eraserIcon = faEraser;
	readonly spinnerIcon = faSpinner;
	readonly filters = [
		'all',
		'banned',
		'timed out',
		'with flags',
		'notes',
		'supporters',
	];

	itemsPerPage = 20;
	private expanded = new Set<string>();
	constructor(public model: AdminModel, private router: Router, private modalService: BsModalService) {
	}
	get showOnly() {
		return showOnly;
	}
	set showOnly(value) {
		if (showOnly !== value) {
			showOnly = value;
			currentPage = 1;
			this.refresh();
		}
	}
	get not() {
		return not;
	}
	set not(value) {
		if (not !== value) {
			not = value;
			currentPage = 1;
			this.refresh();
		}
	}
	get totalItems() {
		return totalItems;
	}
	get itemsOnPageIds() {
		return itemsOnPageIds;
	}
	get currentPage() {
		return currentPage;
	}
	set currentPage(value) {
		if (currentPage !== value) {
			currentPage = value;
			this.refresh();
		}
	}
	get search() {
		return search;
	}
	set search(value) {
		if (search !== value) {
			search = value;
		}
	}
	get duplicateEntries() {
		return this.model.duplicateEntries;
	}
	refreshDuplicates() {
		this.model.checkDuplicateEntries(true);
	}
	duplicateOpen() {
		if (this.modalRef) {
			this.modalRef.hide();
		}
		this.modalRef = this.modalService.show(this.duplicateModal, { ignoreBackdropClick: false });
	}
	get duplicateEntriesCount() {
		return this.duplicateEntries ? sumArray(this.duplicateEntries.data.map(e => e.duplicates.length), e => e) : 0;
	}
	limit(account: Account) {
		return this.expanded.has(account._id) ? 99999 : 2;
	}
	expand(account: Account) {
		this.expanded.add(account._id);
	}
	get loading() {
		return loading;
	}
	refresh(force = false) {
		const id = ++requestId;
		const search = this.search.trim();

		if (lastSearch !== search) {
			lastSearch = search;
			currentPage = 1;
		}

		loading = true;
		this.model.findAccounts({
			search,
			not: this.not,
			showOnly: this.showOnly,
			page: this.currentPage - 1,
			itemsPerPage: this.itemsPerPage,
			force,
		}).then(result => {
			if (result && id === requestId) {
				totalItems = result.total;
				itemsOnPageIds = result.items;
			}
		}).finally(() => {
			if (id === requestId) {
				loading = false;
			}
		});
	}
	async createAccount() {
		const name = await customPrompt(this.modalService,'Enter new account name');

		if (name) {
			this.model.createAccount(name)
				.then(id => id && this.onAccount(id));
		}
	}
	onAccount(account: string) {
		this.modalRef?.hide();
		const path = isModTab(this.router) ? 'mods' : 'admin';
		this.router.navigate([path, 'accounts', account]);
	}
	onProperty(value: PropertyKey) {
		this.modalRef?.hide();
		switch (value[0]) {
			case 'email': this.search = `email:${value[1]}`; break;
			case 'auth': this.search = `authurl:${value[1]}`; break;
		}
		this.refresh(true);
	}
}
