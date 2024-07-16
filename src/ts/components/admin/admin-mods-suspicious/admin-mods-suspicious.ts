import { Component, Input, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { AdminModel, EventTypes } from '../../services/adminModel';
import { AdminChatLog } from '../shared/admin-chat-log/admin-chat-log';
import { faBell, faClone, faFilter, faSync } from '../../../client/icons';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import { NMMEvent, ChatEvent, SuspiciousMessage, IAccount } from '../../../common/interfaces/dbInterfaces';
import { debounce, escapeRegExp } from 'lodash';
import { Pagination, SERVER_LABELS } from '../../../common/interfaces/adminInterfaces';
import { Subscription } from '../../../common/interfaces/interfaces';
import { removeItem } from '../../../common/utils';
import { fetchSusMessage } from '../../../common/admin/adminUtils';

let search = '';
const itemsPerPage = 20;
const itemsPerPageWhenAcc = 5;


@Component({
	selector: 'admin-mods-suspicious',
	templateUrl: 'admin-mods-suspicious.pug',
})
export class AdminModsSuspicious implements OnInit, OnDestroy {
	readonly bellIcon = faBell;
	readonly filterIcon = faFilter;
	readonly duplicateIcon = faClone;
	readonly refreshIcon = faSync;
	private _currentPage = 1;
	private refreshing = false;
	private _account: IAccount | undefined;
	private response: Pagination<string> & { search: string, account: string } = {
		items: [],
		page: 0,
		total: 0,
		search: '',
		account: ''
	};
	suspiciousMessages: SuspiciousMessage[] = [];
	private subscription?: Subscription;
	@ViewChild('chatLog', { static: true }) chatLog!: AdminChatLog;
	private chatEvent?: NMMEvent;

	@ViewChild('eventClearModal', { static: true }) eventModal!: TemplateRef<any>;
	private eventModalRef?: BsModalRef;
	constructor(private model: AdminModel, private modalService: BsModalService) {}

	onMessage = (message: SuspiciousMessage | undefined) => {
		if (!message) return;
		let canAdd = false;
		const s = this.response.search;

		const subSrtPrefExist = (prefix: string, action: (content: string) => void) => {
			if (this.response.search.startsWith(prefix)) {
				action(this.response.search.substring(prefix.length));
				return true;
			}
			return false;
		};

		if (s) {
			subSrtPrefExist('account:', account => {
				canAdd = message.account === account;
			}) || subSrtPrefExist('pony:', pony => {
				canAdd = message.pony === pony;
			}) || subSrtPrefExist('server:', server => {
				canAdd = message.server === server;
			}) || subSrtPrefExist('map:', map => {
				canAdd = message.map === map;
			}) || (() => {
				const reg = new RegExp(escapeRegExp(s), 'i');
				canAdd = reg.test(message.message);
			})();
		} else {
			canAdd = true;
		}
		if (canAdd) {
			message.createdAt = new Date(message.createdAt!);
			message.updatedAt = new Date(message.updatedAt!);
			if (this.response.items.length <= this.itemsPerPage) {
				const item = this.response.items.pop()!;
				const msg = this.suspiciousMessages.find(e => e._id === item);
				removeItem(this.suspiciousMessages, msg);
			}
			this.response.total++;
			this.suspiciousMessages.unshift(message);
			this.sort();
		}
	};
	private sort() {
		this.suspiciousMessages.sort((a,b) => a.createdAt! > b.createdAt! ? -1 : 1);
	}
	@Input() set account(value) {
		const theSame = this._account === value || (value && this._account && value._id === this._account._id);
		this._account = value;

		if (!theSame) {
			this.refresh();
		}
	}
	get account() {
		return this._account;
	}
	ngOnDestroy () {
		this.subscription?.unsubscribe();
	}
	ngOnInit() {
		this.model.accountPromise
			.then(() => {
				this.refresh();
				this.subscription = this.model.newSuspicious.subscribe('', this.onMessage);
			});
	}
	serverLabel(e: NMMEvent) {
		return SERVER_LABELS[e.server] || 'badge-none';
	}
	showChat(e?: ChatEvent) {
		this.chatEvent = e && e.event;
		if (e && e.account) {
			this.chatLog.show(e.account);
		}
	}
	addChat(e: ChatEvent) {
		if (e.account) {
			this.chatLog.add(e.account);
		}
	}
	removedEvent(e: NMMEvent) {
		if (this.chatEvent === e) {
			this.chatLog.close();
		}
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
	get search() {
		return search;
	}
	set search(value) {
		if (search !== value) {
			search = value;
			this.execSearch();
		}
	}
	get totalItems() {
		return this.response.total;
	}
	get itemsPerPage() {
		return this.account ? itemsPerPageWhenAcc : itemsPerPage;
	}
	toggleNotifications() {
		this.model.toggleNotifications('sus-message');
	}
	get notifications() {
		return this.model.getNotifications('sus-message');
	}

	private execSearch = debounce(() => this.refresh(), 500);

	refresh(force = false) {
		if (!force && (this.refreshing || (this.response.page - 1 === this._currentPage && this.response.search === search))) {
			return;
		}
		const actualSearch = search;
		this.refreshing = true;
		const accountId = this.account ? this.account._id : '';
		this.model.findSuspicious({
			itemsPerPage: this.itemsPerPage,
			account: accountId,
			page: this._currentPage - 1,
			search: actualSearch,
		}).then(async e => {
			// TODO: Maybe just give sus message as return instead of id since those are not updated
			if (e) {
				const messages: SuspiciousMessage[] = [];
				const promises: Promise<unknown>[] = [];
				for (const item of e.items) {
					promises.push(fetchSusMessage(item, this.model.suspicious).then(message => {
						if (message) {
							messages.push(message);
						}
					}));
				}
				await Promise.all(promises);
				this.response = {...e, search: actualSearch, account: accountId };
				this.suspiciousMessages = messages;
				this.sort();
			}
		}).finally(() => {
			this.refreshing = false;
		});
	}

	set currentPage(value: number) {
		if (this._currentPage !== value) {
			this._currentPage = value;
			this.refresh();
		}
	}
	get currentPage() {
		return this._currentPage;
	}
}
