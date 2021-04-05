import { Component } from '@angular/core';
import { faFilter } from '../../../client/icons';
import { AdminModel } from '../../services/adminModel';
import { BaseEventTable } from '../base-event-tab';
import { Event } from '../../../common/adminInterfaces';

@Component({
	selector: 'admin-mods-others',
	templateUrl: 'admin-mods-others.pug',
})
export class AdminModsOthers extends BaseEventTable {
	readonly filterIcon = faFilter;

	constructor(model: AdminModel) {
		super('Mod-Other', model);

		this.filterItems = (items: Event[], search: string) => {
			if (!search)
				return items;

			return items.filter(i => (i.desc && i.desc.toLowerCase().includes(search.toLowerCase()) || (i.message && i.message.toLowerCase().includes(search.toLowerCase()) )));
		};
	}
	get duplicateEntries() {
		return this.model.duplicateEntries;
	}
	refreshDuplicates() {
		this.model.checkDuplicateEntries(true);
	}
}
