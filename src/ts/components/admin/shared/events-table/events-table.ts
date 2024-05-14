import { Component, Input, Output, EventEmitter } from '@angular/core';
import { SERVER_LABELS } from '../../../../common/interfaces/adminInterfaces';
import { AdminModel } from '../../../services/adminModel';
import { faLanguage, faTrash, faComment, faClipboard } from '../../../../client/icons';
import { getTranslationUrl } from '../../../../common/admin/adminUtils';
import { Router } from '@angular/router';
import { StorageService } from '../../../services/storageService';
import { NMMEvent, ChatEvent, Account } from '../../../../common/interfaces/dbInterfaces';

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
	@Input() events!: NMMEvent[];
	@Input() noBadge!: boolean;
	@Input() sourceAccountTableName = 'Source account';
	@Output() showChat = new EventEmitter<ChatEvent>();
	@Output() addChat = new EventEmitter<ChatEvent>();
	@Output() removedEvent = new EventEmitter<NMMEvent>();
	@Output() clickDate = new EventEmitter<{created: boolean, date: Date | undefined }>();
	constructor(private model: AdminModel, private router: Router, private storage: StorageService) {
	}
	serverLabel(e: NMMEvent) {
		return SERVER_LABELS[e.server] || 'badge-none';
	}
	remove(e: NMMEvent) {
		this.model.removeEvent(e._id);
		this.removedEvent.emit(e);
	}
	removeAll(e: NMMEvent) {
		this.model.events
			.filter(x => x.message === e.message)
			.forEach(x => this.model.removeEvent(x._id));
	}
	copyToNotes(e: NMMEvent, account: Account | undefined) {
		if (account) {
			const desc = e.desc ? `: ${e.desc}` : '';
			const count = e.count > 1 ? `[${e.count}] ` : '';
			const note = `${(account.note || '')}\r\n[${e.server}]${count}${e.message}${desc}`;
			this.model.setNote(account._id, note.trim());
		}
	}
	translateUrl(e: NMMEvent) {
		return getTranslationUrl(e.desc);
	}
	onShowChat(e: MouseEvent, event: NMMEvent, account: Account | undefined) {
		if (e.shiftKey) {
			this.addChat.emit({ event, account });
		} else {
			this.showChat.emit({ event, account });
		}
	}
	shouldShowChatActions(event: NMMEvent) {
		return event.type === 'Mod-Suspicious';
	}
	get shouldShowActions()	{
		return (this.events.length || this.events.find(e => e.type === 'Mod-Suspicious'));
	}
	onAddChat(event: NMMEvent, account: Account | undefined) {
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
	dateClick(created: boolean, event: NMMEvent) {
		const date = created ? event.createdAt : event.updatedAt;
		this.clickDate.next({created, date});
	}
}
