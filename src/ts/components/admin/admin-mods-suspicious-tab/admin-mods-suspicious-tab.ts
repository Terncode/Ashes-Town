import { Component, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { AdminChatLog } from '../shared/admin-chat-log/admin-chat-log';
import { ChatEvent, SuspiciousMessage } from '../../../common/interfaces/dbInterfaces';

@Component({
	selector: 'admin-mods-suspicious-tab',
	templateUrl: 'admin-mods-suspicious-tab.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminModsSuspiciousTab {
	@ViewChild('chatLog', { static: true }) chatLog!: AdminChatLog;

	showChat(e: ChatEvent<SuspiciousMessage>) {
		if (e.account) {
			this.chatLog.show(e.account);
		}
	}
	addChat(e: ChatEvent<SuspiciousMessage>) {
		if (e.account) {
			this.chatLog.add(e.account);
		}
	}
}
