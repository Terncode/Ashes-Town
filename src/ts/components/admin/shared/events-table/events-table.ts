import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Account, Event, SERVER_LABELS, ChatEvent } from '../../../../common/adminInterfaces';
import { AdminModel } from '../../../services/adminModel';
import { faLanguage, faTrash, faComment, faClipboard } from '../../../../client/icons';
import { getTranslationUrl } from '../../../../common/adminUtils';
import { Router } from '@angular/router';
import { StorageService } from '../../../services/storageService';

@Component({
	selector: 'events-table',
	templateUrl: 'events-table.pug',
	styleUrls: ['events-table.scss'],
})
export class EventsTable {
	readonly clipboardIcon = faClipboard;
	readonly langIcon = faLanguage;
	readonly trashIcon = faTrash;
	readonly commentIcon = faComment;
	@Input() events!: Event[];
	@Input() noBadge!: boolean;
	@Input() sourceAccountTableName = 'Source account';
	@Output() showChat = new EventEmitter<ChatEvent>();
	@Output() addChat = new EventEmitter<ChatEvent>();
	@Output() removedEvent = new EventEmitter<Event>();
	@Output() clickDate = new EventEmitter<{created: boolean, date: Date | undefined }>();
	constructor(private model: AdminModel, private router: Router, private storage: StorageService) {
	}
	serverLabel(e: Event) {
		return SERVER_LABELS[e.server] || 'badge-none';
	}
	remove(e: Event) {
		this.model.removeEvent(e._id);
		this.removedEvent.emit(e);
	}
	removeAll(e: Event) {
		this.model.events
			.filter(x => x.message === e.message)
			.forEach(x => this.model.removeEvent(x._id));
	}
	copyToNotes(e: Event, account: Account | undefined) {
		if (account) {
			const desc = e.desc ? `: ${e.desc}` : '';
			const count = e.count > 1 ? `[${e.count}] ` : '';
			const note = `${(account.note || '')}\r\n[${e.server}]${count}${e.message}${desc}`;
			this.model.setNote(account._id, note.trim());
		}
	}
	translateUrl(e: Event) {
		return getTranslationUrl(e.desc);
	}
	onShowChat(e: MouseEvent, event: Event, account: Account | undefined) {
		if (e.shiftKey) {
			this.addChat.emit({ event, account });
		} else {
			this.showChat.emit({ event, account });
		}
	}
	shouldShowChatActions(event: Event) {
		return event.type === 'Mod-Suspicious';
	}
	get shouldShowActions()	{
		return (this.events.length || this.events.find(e => e.type === 'Mod-Suspicious'));
	}
	onAddChat(event: Event, account: Account | undefined) {
		this.addChat.emit({ event, account });
	}
	goToAccount(event: MouseEvent, id: string) {
		event.preventDefault();
		if (id) {
			this.router.navigate(['/accounts', id]);
		}
	}
	get showSourceAccount() {
		return !!this.events.find(e => e.sourceAccount);
	}
	get animatedCounters() {
		return !this.storage.getBoolean('animated-counters');
	}
	dateClick(created: boolean, event: Event) {
		const date = created ? event.createdAt : event.updatedAt;
		this.clickDate.next({created, date});
	}
}
