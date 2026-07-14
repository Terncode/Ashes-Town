import { Component, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';
import { AdminModel } from '../../services/adminModel';
import { DuplicateObject, DuplicateTypeAuth, DuplicateTypeEmail } from '../../../common/interfaces/adminInterfaces';
import { debounce } from 'lodash';
import { SECOND } from '../../../common/constants';
import { cloneDeep, sumArray } from '../../../common/utils';
import { faTimes } from '../../../generated/fa-icons';
import { KeyString } from '../../../client/input/input';

export type PropertyKey = ['email' | 'auth' | 'unknown', string];

@Component({
	selector: 'admin-duplicate-modal',
	templateUrl: 'admin-duplicate-modal.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminDuplicateModal {
	closeIcon = faTimes;
	private _search = '';
	filtered?: DuplicateObject = undefined;
	@Output() close = new EventEmitter<void>();
	@Output() account = new EventEmitter<string>();
	@Output() property = new EventEmitter<PropertyKey>();

	constructor(private model: AdminModel) {}
	get entries() {
		if (this.filtered) {
			return this.filtered;
		}
		return this.model.duplicateEntries;
	}

	getProperty(lookup: DuplicateObject['data'][0]['duplicates'][0]): PropertyKey {
		if ('email' in lookup) {
			return ['email', lookup.email];
		} else if ('auth' in lookup) {
			return ['auth', lookup.auth];
		} else {
			return ['unknown','Unknown'];
		}
	}
	onEntryClick(lookup: DuplicateObject['data'][0]['duplicates'][0]) {
		const filtered = this.getProperty(lookup);
		this.property.emit(filtered);
	}
	onAccountClick(account: string) {
		this.account.emit(account);
	}
	get search() {
		return this._search;
	}
	set search(value: string) {
		this._search = value;
		this.debounce();
	}
	debounce = debounce(() => {
		this.execSearch();
	}, SECOND * 1);
	execSearch() {
		if (!this._search) {
			this.filtered = undefined;
		} else if (this.model.duplicateEntries) {
			const clonedDuplicateEntries = cloneDeep(this.model.duplicateEntries);
			for (const entries of clonedDuplicateEntries.data) {
				entries.duplicates = (entries.duplicates as any).filter((e: DuplicateTypeEmail | DuplicateTypeAuth) => {
					const value = this.getProperty(e);
					return value[1].includes(this._search);
				}) as DuplicateTypeEmail[] | DuplicateTypeAuth[];
			}
			this.filtered = clonedDuplicateEntries;
		}
	}
	keyDown(event:KeyboardEvent) {
		if (event.key === KeyString.ENTER) {
			this.debounce.cancel();
			this.execSearch();
		}
	}
	getCount() {
		const entries = this.entries;
		if (entries) {
			const dupesCount = entries.data.map(e => e.duplicates.length);
			return sumArray(dupesCount, e => e);
		}
		return 0;
	}
}
