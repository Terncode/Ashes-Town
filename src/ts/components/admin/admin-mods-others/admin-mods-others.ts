import { Component, TemplateRef, ViewChild } from '@angular/core';
import { faFilter } from '../../../client/icons';
import { AdminModel, EventTypes } from '../../services/adminModel';
import { BaseEventTable } from '../base-event-tab';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import { NMMEvent } from '../../../common/interfaces/dbInterfaces';

@Component({
	selector: 'admin-mods-others',
	templateUrl: 'admin-mods-others.pug',
})
export class AdminModsOthers extends BaseEventTable {
	readonly filterIcon = faFilter;

	@ViewChild('eventClearModal', { static: true }) eventModal!: TemplateRef<any>;
	private eventModalRef?: BsModalRef;
	constructor(model: AdminModel, private modalService: BsModalService) {
		super(model);
		this.eventType = 'Mod-Other';

		this.filterItems = (items: NMMEvent[], search: string) => {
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
	openModal() {
		this.eventModalRef = this.modalService.show(this.eventModal, { ignoreBackdropClick: true , initialState: 'Mod-Other' as EventTypes });
	}
	hideModal() {
		if (this.eventModalRef) {
			this.eventModalRef.hide();
			this.eventModalRef = undefined;
		}
	}
}
