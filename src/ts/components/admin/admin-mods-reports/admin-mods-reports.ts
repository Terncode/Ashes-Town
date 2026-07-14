import { Component, TemplateRef, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { faFilter } from '../../../client/icons';
import { AdminModel, EventTypes } from '../../services/adminModel';
import { BaseEventTable } from '../base-event-tab';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import { NMMEvent } from '../../../common/interfaces/dbInterfaces';

@Component({
	selector: 'admin-mods-reports',
	templateUrl: 'admin-mods-reports.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminModsReports extends BaseEventTable {
	readonly filterIcon = faFilter;

	@ViewChild('eventClearModal', { static: true }) eventModal!: TemplateRef<any>;
	private eventModalRef?: BsModalRef;
	constructor(model: AdminModel, private modalService: BsModalService) {
		super(model);
		this.eventType = 'Mod-Report';

		this.filterItems = (items: NMMEvent[], search: string) => {
			if (!search)
				return items;

			if (search.toLowerCase().startsWith('reporter:')) {
				search = search.slice(9);
				return items.filter(i => i.sourceAccount && i.sourceAccount === search);
			} else if (search.toLowerCase().startsWith('reported:')) {
				search = search.slice(9);
				return items.filter(i => i.pony && i.pony.toString() === search);
			} else if (search.toLowerCase().startsWith('server:')) {
				search = search.slice(7);
				return items.filter(i => i.server && i.server.toLowerCase() === search.toLowerCase());
			}
			return items.filter(i => (i.desc && i.desc.toLowerCase().includes(search.toLowerCase()) || (i.message && i.message.toLowerCase().includes(search.toLowerCase()) )));
		};
	}
	openModal() {
		this.eventModalRef = this.modalService.show(this.eventModal, { ignoreBackdropClick: true , initialState: 'Mod-Report' as EventTypes });
	}
	hideModal() {
		if (this.eventModalRef) {
			this.eventModalRef.hide();
			this.eventModalRef = undefined;
		}
	}
}
