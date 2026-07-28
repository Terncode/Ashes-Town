import { Component, ChangeDetectionStrategy } from '@angular/core';
import { faFilter } from '../../../client/icons';
import { AdminModel } from '../../services/adminModel';
import { BaseEventTable } from '../base-event-tab';
import moment from 'moment';
import { debounce } from 'lodash';
import { SECOND } from '../../../common/constants';
import { NMMEvent } from '../../../common/interfaces/dbInterfaces';
import { AuditLogAction } from '../../../common/interfaces/adminInterfaces';

type AuditOptions = 'All' | 'Executer' | 'Account' | AuditLogAction;
const auditLogActions: AuditOptions[] = [
	'All',
	'Account',
	'Ban',
	'UnBan' ,
	'Kick' ,
	'KickAll',
	'Inventory update',
	'Shadow',
	'Unshadow',
	'Freeze',
	'Unfreeze',
	'Mute',
	'Assign account' ,
	'Clear origins' ,
	'Clear origins for account',
	'Create pony' ,
	'Assign character' ,
	'Remove pony' ,
	'Remove ponies above limit' ,
	'Remove all ponies' ,
	'Assign auth',
	'Remove auth' ,
	'Create account' ,
	'Set name' ,
	'Set age' ,
	'Set role' ,
	'Update account' ,
	'State counter update',
	'Remove Account' ,
	'Set alert' ,
	'Clear alert' ,
	'Remove all origins' ,
	'Remove origins for account',
	'Remove all origins for accounts' ,
	'Add origin',
	'Add email',
	'Remove email',
	'Remove ignore' ,
	'Add ignore' ,
	'Set state' ,
	'Add friend' ,
	'Remove friend' ,
	'Reset supporter' ,
	'Supporter update',
	'Flags' ,
	'Unmute' ,
	'Merge accounts' ,
	'Unmerge accounts' ,
	'Counter update' ,
	'Set note' ,
	'Timeout account',
	'Toy unlocks',
	'Unhide',
	'Character state update',
	'Reset admin stats',
];

@Component({
	selector: 'admin-mods-audit-log',
	templateUrl: 'admin-mods-audit-log.pug',
	styleUrls: ['admin-mods-audit-log.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminModsAuditLog extends BaseEventTable {
	readonly filterIcon = faFilter;
	readonly auditLogActions = auditLogActions;
	public action: AuditOptions = 'All';
	public _searchAccount = '';
	public _executerAccount = '';
	private destroyed = false;
	datePicker = moment().format('YYYY-MM-DD');
	onInputChange = debounce(async () => {
		this.updateItems();
	}, 500);
	onDateChange = debounce(async () => {
		this.update();
	}, 500);

	constructor(model: AdminModel) {
		super(model);
		this.eventType = 'audit-log';

		this.filterItems = (items: NMMEvent[]) => {
			if (this.executerAccount) {
				items = items.filter(e => e.sourceAccount === this.executerAccount);
			}
			if (this.action === 'All') {
				return items;
			}

			if (this.action === 'Account') {
				return items.filter(i => i.account && i.account === this.searchAccount);
			}

			return items.filter(i => i.message && i.message.toLowerCase() === this.action.toLowerCase());
		};
	}
	ngOnInit() {
		const TIME = SECOND * 10;
		const init = () => {
			if (this.destroyed)
				return;
			if (this.model.auditLog.lastLoaded && this.model.auditLog.lastLoaded.getTime() + TIME > Date.now())
				return;
			if (this.model.initialized) {
				this.update();
			} else {
				setTimeout(() => {
					init();
				}, SECOND * 1);
			}
		};
		init();
		super.ngOnInit();
	}

	ngOnDestroy() {
		this.destroyed = true;
		this.onInputChange.cancel();
		this.onDateChange.cancel();
		super.ngOnDestroy();
	}

	inputChange() {
		this.currentPage = 1;
		this.onInputChange();
	}
	get showInput() {
		return this.action === 'Account';
	}
	async update() {
		this.model.auditLog.events = [];
		this.updateItems();
		const date = moment(this.datePicker).format('YYYY-MM-DD');
		await this.model.getAuditLog(date);
		this.updateItems();
	}
	get executerAccount() {
		return this._executerAccount;
	}
	set executerAccount(value: string) {
		this._executerAccount = value;
		this.onInputChange();
	}
	get searchAccount() {
		return this._searchAccount;
	}
	set searchAccount(value: string) {
		this._searchAccount = value;
		this.onInputChange();
	}
	get lastLoaded() {
		return this.model.auditLog.lastLoaded && `Last refresh ${moment(this.model.auditLog.lastLoaded).format('HH:mm:ss')}`;
	}
	get loadedDate() {
		return this.model.auditLog.loadedDate && moment(this.model.auditLog.loadedDate).format('MMMM Do YYYY');
	}
}
