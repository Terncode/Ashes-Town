import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { Account, IAccount } from '../../../common/interfaces/dbInterfaces';
import { Subscription } from '../../../common/interfaces/interfaces';
import { debounce } from '../../../lodash';
import { AdminModel } from '../../services/adminModel';

interface AccountMap {
	account?: Account;
	sub: Subscription;
}


@Component({
	selector: 'admin-account-list',
	templateUrl: 'admin-account-list.pug',
	styleUrls: ['admin-account-list.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminAccountsList implements OnInit, OnDestroy {
	@Input() icon?: {
		prefix: string;
		iconName: string;
		icon: (string | number | never[])[];
	};
	@Input() account?: IAccount;
	@Input() btnTitle?: string;
	@Output() btnClick = new EventEmitter<string>();
	private _list: string[] = [];
	private accountMap = new Map<string, AccountMap>();
	filteredList: string[] = [];
	_filter = '';

	constructor(private model: AdminModel) {}

	@Input() set list(value: string[]) {
		this._list = value;
		this.filteredList = [];
		this._filter = '';
		this.update();
	}

	get list() {
		return this._list;
	}

	private update() {
		if (!this.list) {
			this.deleteSubs();
			return;
		}
		for (const id of this.list) {
			const account = this.accountMap.get(id);
			if (!account) {
				const sub = this.model.accounts.subscribe(id, account => {
					const ref = this.accountMap.get(id);
					if (ref) {
						ref.account = account;
					}
				});
				this.accountMap.set(id, { sub });
			}
		}
		this.accountMap.forEach((value, id) => {
			if (!this.list.includes(id)) {
				value.sub.unsubscribe();
				this.accountMap.delete(id);
			}
		});
		this.updateFilter();
	}

	debounceFilter = debounce(() => {
		this.updateFilter();
	}, 250);

	updateFilter() {
		const v = this._filter.toLowerCase();
		this.filteredList = this.list.filter(e => v.length === 0 ? true : this.accountMap.get(e)?.account?.name.toLowerCase().includes(v));
	}

	ngOnInit(): void {
		this.update();
	}

	ngOnDestroy(): void {
		this.deleteSubs();
	}

	deleteSubs() {
		this.accountMap.forEach((value) => {
			value.sub.unsubscribe();
		});
		this.accountMap.clear();
	}

	get filter() {
		return this._filter;
	}

	set filter(value: string) {
		this._filter = value;
		this.debounceFilter();
	}

	get showFilter() {
		return this._list ? this.list.length > 10 : false;
	}

	async click(accountId: string) {
		this.btnClick.emit(accountId);
	}
}

