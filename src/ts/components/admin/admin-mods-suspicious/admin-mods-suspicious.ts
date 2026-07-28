import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { AdminModel } from '../../services/adminModel';
import { faBell, faClone, faComment, faFilter, faMagnifyingGlass, faSpinner, faSync, faTrash } from '../../../client/icons';
import { NMMEvent, ChatEvent, SuspiciousMessage,
	Account } from '../../../common/interfaces/dbInterfaces';
import { escapeRegExp } from 'lodash';
import { Pagination, SERVER_LABELS } from '../../../common/interfaces/adminInterfaces';
import { Subscription } from '../../../common/interfaces/interfaces';
import { fetchSusMessage } from '../../../common/admin/adminUtils';
import { BsModalService } from 'ngx-bootstrap/modal';
import { customConfirm } from '../../../client/popups/confirm';

let search = '';
const itemsPerPage = 20;
const itemsPerPageWhenAcc = 5;
let globalLoading = false;
let globalCurrentPage = 1;

@Component({
	selector: 'admin-mods-suspicious',
	templateUrl: 'admin-mods-suspicious.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminModsSuspicious implements OnInit, OnDestroy {
	@Output() addChatOut = new EventEmitter<ChatEvent<SuspiciousMessage>>();
	@Output() showChat = new EventEmitter<ChatEvent<SuspiciousMessage>>();
	@Output() addChat = new EventEmitter<ChatEvent<SuspiciousMessage>>();
	@Input() showChatActions!: boolean;
	readonly bellIcon = faBell;
	readonly filterIcon = faFilter;
	readonly spinnerIcon = faSpinner;
	readonly searchIcon = faMagnifyingGlass;
	readonly duplicateIcon = faClone;
	readonly refreshIcon = faSync;
	readonly trashIcon = faTrash;
	readonly commentIcon = faComment;
	_loading = false;
	_search = '';
	private _currentPage = 1;
	private _account: Account | undefined;
	private response: Pagination<string> & { search: string, account: string } = {
		items: [],
		page: 0,
		total: 0,
		search: '',
		account: ''
	};
	suspiciousMessages: SuspiciousMessage[] = [];
	private subscription?: Subscription;
	private requestId = 0;
	constructor(private model: AdminModel, private modalService: BsModalService) {}
	ngOnInit() {
		this.subscription = this.model.newSuspicious.subscribe('', this.onMessage);

		if (!this.account) {
			this.model.accountPromise.then(() => this.refresh(true));
		}
	}

	onMessage = (message: SuspiciousMessage | undefined) => {
		if (!message || this.suspiciousMessages.some(e => e._id === message._id)) return;
		if (this.account) {
			if (this._account?._id !== message.account) {
				return;
			}
		}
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
			this.response.total++;

			if (this.currentPage === 1) {
				this.suspiciousMessages.unshift(message);
				this.sort();
				this.suspiciousMessages.length = Math.min(this.suspiciousMessages.length, this.itemsPerPage);
			}
		}
	};
	private sort() {
		this.suspiciousMessages.sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime());
	}
	@Input() set account(value) {
		const theSame = this._account === value || (value && this._account && value._id === this._account._id);
		this._account = value;

		if (!theSame) {
			this._currentPage = 1;
			this.suspiciousMessages = [];
			this.refresh(true);
		}
	}
	get account() {
		return this._account;
	}
	ngOnDestroy () {
		this.subscription?.unsubscribe();
	}
	serverLabel(e: NMMEvent) {
		return SERVER_LABELS[e.server] || 'badge-none';
	}
	async remove(e: SuspiciousMessage) {
		if (await customConfirm(this.modalService, `Are you sure that you want to remove suspicious message\n"${e.message}"?`)) {
			try {
				await this.model.server.removeItem('suspicious', e._id);
				this.refresh(true);
			} catch (error) {
				console.error(error);
			}
		}
	}
	onShowChat(e: MouseEvent, event: SuspiciousMessage, account: Account) {
		if (e.shiftKey) {
			this.addChat.emit({ event, account });
		} else {
			this.showChat.emit({ event, account });
		}
	}
	onAddChat(event: SuspiciousMessage, account: Account | undefined) {
		this.addChat.emit({ event, account });
	}
	get loading() {
		return this.account ? this._loading : globalLoading;
	}
	get search() {
		return search;
	}
	set search(value) {
		if (search !== value) {
			search = value;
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
	get currentPage() {
		return this.account ? this._currentPage : globalCurrentPage;
	}
	set currentPage(value: number) {
		if (this.currentPage !== value) {
			this.setPage(value);
			this.refresh(true);
		}
	}
	private setPage(value: number) {
		if (this.account) {
			this._currentPage = value;
		} else {
			globalCurrentPage = value;
		}
	}
	refresh(force = false) {
		if (!force && this.loading) {
			return;
		}
		if (this.response.search !== search) {
			this.setPage(1);
		}
		const id = ++this.requestId;
		const actualSearch = search;
		if (this._account) {
			this._loading = true;
		} else {
			globalLoading = true;
		}
		const accountId = this.account ? this.account._id : '';
		let local = !!this.account;

		this.model.findSuspicious({
			itemsPerPage: this.itemsPerPage,
			account: accountId,
			page: this.currentPage - 1,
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

				if (id !== this.requestId)
					return;

				this.response = {...e, search: actualSearch, account: accountId };
				this.suspiciousMessages = messages;
				this.sort();
			}
		}).finally(() => {
			if (id !== this.requestId) {
				return;
			}
			if (local) {
				this._loading = false;
			} else {
				globalLoading = false;
			}
		});
	}
}
