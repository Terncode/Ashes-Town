import { Component } from '@angular/core';
import { faFilter } from '../../../client/icons';
import { AdminModel } from '../../services/adminModel';
import { BaseEventTable } from '../base-event-tab';
import { Event } from '../../../common/adminInterfaces';
import { AuditLogAction } from '../../../server/serverInterfaces';

type AuditOptions = 'All' | 'Executer' | 'Account' | AuditLogAction;
const auditLogActions: AuditOptions[] = [
	'All',
	'Executer',
	'Account',
	'Ban',
	'UnBan' ,
	'Kick' ,
	'KickAll' ,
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
	'Remove all origins for account',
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
	'Mute' ,
	'Unmute' ,
	'Merge accounts' ,
	'Unmerge accounts' ,
	'Counter update' ,
	'Set note' ,
	'Set alert',
	'Timeout account',
];

@Component({
	selector: 'admin-mods-audit-log',
	templateUrl: 'admin-mods-audit-log.pug',
})
export class AdminModsAuditLog extends BaseEventTable {
	readonly filterIcon = faFilter;
	readonly auditLogActions = auditLogActions;
	public action: AuditOptions = 'All';
	public searchAccount = '';
	constructor(model: AdminModel) {
		super('Mod-Audit', model);

		this.filterItems = (items: Event[], search: string) => {
			if (this.action === 'All') {
				return items;
			}
			if (this.action === 'Executer') {
				return items.filter(i => i.sourceAccount && i.sourceAccount === this.searchAccount);
			}
			if (this.action === 'Account') {
				return items.filter(i => i.account && i.account === this.searchAccount);
			}

			return items.filter(i => i.message && i.message.toLowerCase() === search.toLowerCase());
		};
	}
	inputChange() {
		this.search = this.action;
	}
	get showInput() {
		return this.action === 'Executer' || this.action === 'Account';
	}
}
