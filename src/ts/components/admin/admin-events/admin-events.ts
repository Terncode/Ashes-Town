import { Component } from '@angular/core';
import { AdminModel } from '../../services/adminModel';
import { faHdd, faMicrochip, faCertificate, faClone, faFilter } from '../../../client/icons';
import { BaseEventTable } from '../base-event-tab';
import { Event } from '../../../common/adminInterfaces';
@Component({
	selector: 'admin-events',
	templateUrl: 'admin-events.pug',
})
export class AdminEvents extends BaseEventTable {
	readonly filterIcon = faFilter;
	readonly hddIcon = faHdd;
	readonly ramIcon = faMicrochip;
	readonly certificateIcon = faCertificate;
	readonly duplicateIcon = faClone;
	constructor(model: AdminModel) {
		super('events', model);

		this.filterItems = (items: Event[], search: string) => {
			if (!search) {
					return items;
			}

			if (search.toLowerCase().startsWith('account:')) {
				search = search.slice(8);
				return items.filter(i => i.account && i.account.toString() === search);
			}
			if (search.toLowerCase().startsWith('pony:')) {
				search = search.slice(5);
				return items.filter(i => i.pony && i.pony.toString() === search);
			}

			return items.filter(i => (i.desc && i.desc.toLowerCase().includes(search.toLowerCase()) || (i.message && i.message.toLowerCase().includes(search.toLowerCase()) )));
		};
	}
	get isLowDiskSpace() {
		return this.model.isLowDiskSpace;
	}
	get isLowMemory() {
		return this.model.isLowMemory;
	}
	get isOldCertificate() {
		return this.model.isOldCertificate;
	}
}
