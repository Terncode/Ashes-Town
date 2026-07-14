import { Component, Input, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from '../../../../common/interfaces/interfaces';
import { AdminModel } from '../../../services/adminModel';
import { faTrash, faArrowRight } from '../../../../client/icons';
import { PonyIdDateName, DuplicateResult } from '../../../../common/interfaces/adminInterfaces';
import { BsModalService } from 'ngx-bootstrap/modal';
import { customConfirm } from '../../../../client/popups/confirm';
import { debounce } from '../../../../lodash';
import { Character } from '../../../../common/interfaces/dbInterfaces';

@Component({
	selector: 'pony-list-remote',
	templateUrl: 'pony-list-remote.pug',
	styleUrls: ['pony-list-remote.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class PonyListRemote implements OnDestroy {
	readonly trashIcon = faTrash;
	readonly assignIcon = faArrowRight;
	@Input() limit = 10;
	@Input() expanded = false;
	@Input() deletable = false;
	@Input() highlight: (pony: Character) => boolean = () => false;
	@Input() duplicates?: DuplicateResult[];
	_filter = '';
	full = false;
	ponies: string[] = [];
	loading = false;
	private ponyInfos: PonyIdDateName[] = [];
	private _accountId?: string;
	private subscription?: Subscription;
	constructor(private model: AdminModel, private modalService: BsModalService) {
	}
	get limitTo() {
		return this.full ? 999999 : this.limit;
	}
	get accountId() {
		return this._accountId;
	}
	@Input() set accountId(value: string | undefined) {
		this._filter = '';
		if (this.accountId !== value) {
			this._accountId = value;
			this.ponies = [];
			this.ponyInfos = [];
			this.loading = true;
			this.subscription && this.subscription.unsubscribe();
			this.subscription = value ? this.model.accountPonies.subscribe(value, (x = []) => {
				this.ponyInfos = x;
				this.updatePonies();
				this.loading = false;
			}) : undefined;
		}
	}

	get filter() {
		return this._filter;
	}
	set filter(value: string) {
		this._filter = value;
		this.updateDebounce();
	}
	updateDebounce = debounce(() => {
		this.updatePonies();
	}, 250);
	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
	}
	async remove(characterId: string) {
		if (await customConfirm(this.modalService, 'Are you sure that you want to remove this pony?')) {
			this.model.removePony(characterId);
		}
	}
	toggleFull() {
		this.full = !this.full;
		this.updatePonies();
	}
	assignTo(pony: string, account: string) {
		this.model.assignPony(pony, account);
	}
	get showFilter() {
		return this.ponyInfos.length > 20;
	}
	private updatePonies() {
		const compare = this.full ? compareNames : compareDates;
		const v = this._filter.toLowerCase();
		this.ponies = this.ponyInfos.sort(compare).filter(pi => this.showFilter ? pi.name.toLowerCase().includes(v) : true).map(p => p.id);
	}
}

export function compareNames(a: { name: string }, b: { name: string }) {
	return a.name.localeCompare(b.name);
}

export function compareDates(a: { date: number }, b: { date: number }) {
	return b.date - a.date;
}
