import { Component, TemplateRef, ViewChild } from '@angular/core';
import { Event, ChatEvent } from '../../../common/adminInterfaces';
import { AdminModel, EventTypes } from '../../services/adminModel';
import { AdminChatLog } from '../shared/admin-chat-log/admin-chat-log';
import { faClone, faFilter } from '../../../client/icons';
import { BaseEventTable } from '../base-event-tab';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';

@Component({
	selector: 'admin-mods-suspicious',
	templateUrl: 'admin-mods-suspicious.pug',
})
export class AdminModsSuspicious extends BaseEventTable  {
	readonly filterIcon = faFilter;

	readonly duplicateIcon = faClone;
	@ViewChild('chatLog', { static: true }) chatLog!: AdminChatLog;
	private chatEvent?: Event;

	@ViewChild('eventClearModal', { static: true }) eventModal!: TemplateRef<any>;
	private eventModalRef?: BsModalRef;
	constructor(model: AdminModel, private modalService: BsModalService) {
		super('Mod-Suspicious', model);

		this.filterItems = (items: Event[], search: string) => {
			if (search.toLowerCase().startsWith('account:')) {
				search = search.slice(8);
				return items.filter(i => i.account && i.account.toString() === search);
			} else if (search.toLowerCase().startsWith('pony:')) {
				search = search.slice(5);
				return items.filter(i => i.pony && i.pony.toString() === search);
			} else if (search.toLowerCase().startsWith('pony:')) {
				search = search.slice(5);
				return items.filter(i => i.pony && i.pony.toString() === search);
			} else if (search.toLowerCase().startsWith('created:')) {
				search = search.slice(8).trim();
				return items.filter(i => i.createdAt && i.createdAt.toLocaleDateString() === search);
			} else if (search.toLowerCase().startsWith('updated:')) {
				search = search.slice(8).trim();
				return items.filter(i => i.updatedAt && i.updatedAt.toLocaleDateString() === search);
			} else if (search.toLowerCase().startsWith('server:')) {
				search = search.slice(7);
				return items.filter(i => i.server && i.server.toLowerCase() === search.toLowerCase());
			}
			return items.filter(i => i.desc && i.desc.toLowerCase().includes(search.toLowerCase()));
		};
	}
	showChat(e?: ChatEvent) {
		this.chatEvent = e && e.event;
		this.chatLog.show(e && e.account);
	}
	addChat(e: ChatEvent) {
		if (e.account) {
			this.chatLog.add(e.account);
		}
	}
	removedEvent(e: Event) {
		if (this.chatEvent === e) {
			this.chatLog.close();
		}
	}
	onDateClick(e: {created: boolean, date: Date}) {
		if (!e.date) return;
		const search = e.created ? 'created' : 'updated';
		this.search = `${search}: ${e.date.toLocaleDateString()}`;
	}
	openModal() {
		this.eventModalRef = this.modalService.show(this.eventModal, { ignoreBackdropClick: true, initialState: 'Mod-Suspicious' as EventTypes });
	}
	hideModal() {
		if (this.eventModalRef) {
			this.eventModalRef.hide();
			this.eventModalRef = undefined;
		}
	}
}
