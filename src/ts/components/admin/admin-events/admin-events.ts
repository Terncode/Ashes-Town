import { Component, TemplateRef, ViewChild } from '@angular/core';
import { AdminModel, EventTypes } from '../../services/adminModel';
import { faHdd, faMicrochip, faCertificate, faClone, faFilter, faMemory } from '../../../client/icons';
import { BaseEventTable } from '../base-event-tab';
import { NMMEvent } from '../../../common/adminInterfaces';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
@Component({
	selector: 'admin-events',
	templateUrl: 'admin-events.pug',
})
export class AdminEvents extends BaseEventTable {
	readonly filterIcon = faFilter;
	readonly hddIcon = faHdd;
	readonly ramIcon = faMemory;
	readonly cpuIcon = faMicrochip ;
	readonly certificateIcon = faCertificate;
	readonly duplicateIcon = faClone;
	@ViewChild('eventClearModal', { static: true }) eventModal!: TemplateRef<any>;
	private eventModalRef?: BsModalRef;
	constructor(model: AdminModel, private modalService: BsModalService) {
		super('events', model);

		this.filterItems = (items: NMMEvent[], search: string) => {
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
	openModal() {
		this.eventModalRef = this.modalService.show(this.eventModal, { ignoreBackdropClick: true , initialState: 'events' as EventTypes });
	}
	hideModal() {
		if (this.eventModalRef) {
			this.eventModalRef.hide();
			this.eventModalRef = undefined;
		}
	}

}
