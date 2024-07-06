import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { debounce } from 'lodash';
import { AdminModel } from '../../services/adminModel';
import { faSync, faComment, faFilter, faEraser, faSpinner } from '../../../client/icons';
import { customPrompt } from '../../../client/popups/prompt';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import { Account } from '../../../common/interfaces/dbInterfaces';
import { sumArray } from '../../../common/utils';
import { isModTab } from '../../../common/admin/adminUtils';
import { PropertyKey } from '../admin-duplicate-modal/admin-duplicate-modal';

let autoRefresh = false;
let showOnly = 'all';
let search = '';
let currentPage = 1;
let not = false;

@Component({
	selector: 'admin-accounts',
	templateUrl: 'admin-accounts.pug',
})
export class AdminAccounts implements OnInit {
	@ViewChild('duplicateModal', { static: true }) duplicateModal!: TemplateRef<any>;
	modalRef?: BsModalRef;
	readonly syncIcon = faSync;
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
	totalItems = 99999999;
	itemsOnPageIds: string[] = [];
	itemsPerPage = 20;
	loading = false;
	private expanded = new Set<string>();
	constructor(public model: AdminModel, private router: Router, private modalService: BsModalService) {
	}
	get showOnly() {
		return showOnly;
	}
	set showOnly(value) {
		if (showOnly !== value) {
			showOnly = value;
			this.refresh();
		}
	}
	get not() {
		return not;
	}
	set not(value) {
		if (not !== value) {
			not = value;
			this.refresh();
		}
	}
	get autoRefresh() {
		return autoRefresh;
	}
	set autoRefresh(value) {
		autoRefresh = value;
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
			this.execSearch();
		}
	}
	private execSearch = debounce(() => this.refresh(), 500);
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
	ngOnInit() {
		this.model.accountPromise
			.then(() => this.refresh());
	}
	refresh(force = false) {
		this.loading = true;
		this.model.findAccounts({
			search: this.search.trim(),
			not: this.not,
			showOnly: this.showOnly,
			page: this.currentPage - 1,
			itemsPerPage: this.itemsPerPage,
			force,
		}).then(result => {
			if (result && result.page === (this.currentPage - 1)) {
				this.totalItems = result.total;
				this.itemsOnPageIds = result.items;
				this.loading = false;
			}
		});
	}
	async createAccount() {
		const name = await customPrompt(this.modalService,'Enter new account name');

		if (name) {
			this.model.createAccount(name)
				.then(id => this.router.navigate(['admin', 'accounts', id]));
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
