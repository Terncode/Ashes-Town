import { Component, Input, OnDestroy, ElementRef, ViewChild, TemplateRef, OnInit, ChangeDetectionStrategy } from '@angular/core';
import moment from 'moment';
import { AdminModel } from '../../../services/adminModel';
import { ChatDate, createChatDate, isAccountId } from '../../../../common/admin/adminUtils';
import { faSearch, faSpinner, faSync, faFileAlt, faTimes, faChevronLeft, faChevronRight, faPlus } from '../../../../client/icons';
import { removeAllNodes, appendAllNodes, showTextInNewTab } from '../../../../client/htmlUtils';
import { pushUniq, removeItem, times } from '../../../../common/utils';
import { debounce } from 'lodash';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import Bluebird from 'bluebird';
import { replaceSwears } from '../../../../client/adminHtmlUtils';
import { saveAs } from '../../../../client/saveAs';
import { Account } from '../../../../common/interfaces/dbInterfaces';
import { ChatLogSearchQuery, MapId, mapsIdAll, mapsIdParty, mapsIdPublic } from '../../../../common/interfaces/adminInterfaces';

let fetchingLog = false;
const mapsIdPublicSet = new Set<MapId>(mapsIdPublic);
const mapsIdPartySet = new Set<MapId>(mapsIdParty);

@Component({
	selector: 'admin-chat-log',
	templateUrl: 'admin-chat-log.pug',
	styleUrls: ['admin-chat-log.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminChatLog implements OnDestroy, OnInit {
	private _account!: Account;
	readonly searchIcon = faSearch;
	readonly spinnerIcon = faSpinner;
	readonly syncIcon = faSync;
	readonly fileIcon = faFileAlt;
	readonly filesIcon = faFileAlt;
	readonly closeIcon = faTimes;
	readonly chevronLeftIcon = faChevronLeft;
	readonly chevronRightIcon = faChevronRight;
	readonly plusIcon = faPlus;
	readonly datePickerTogglerShown = false;
	chatlogModal?: BsModalRef;
	addAccountModal?: BsModalRef;

	@ViewChild('addAccount', { static: true }) addAccount!: TemplateRef<any>;
	@ViewChild('chatlogExport', { static: true }) chatlogExport!: TemplateRef<any>;
	@Input() canClose = true;
	accounts: Account[] = [];
	search?: string;
	open = false;
	date?: ChatDate = createChatDate(moment());
	datePicker = moment().format('YYYY-MM-DD');
	exportTotal = 0;
	exported = 0;
	exportedData = '';
	exportError?: string;
	addAccountError = '';
	datePickerFrom = moment().subtract(10, 'days').format('YYYY-MM-DD');
	chatRaw?: string;
	loading = false;
	readonly maps = mapsIdAll;
	selectedServers: string[] = [];
	selectedMaps: MapId[] = [];

	private refreshInterval?: any;
	private requestId = 0;
	constructor(private model: AdminModel, private element: ElementRef, private modalService: BsModalService) {}
	ngOnInit(): void {
		if (this.account) {
			pushUniq(this.accounts, this.account);
			//this.show();
		}
	}
	@Input() set account(value) {
		const theSame = this._account === value || (value && this._account && value._id === this._account._id);
		this._account = value;

		if (!theSame) {
			this.show(value);
		}
	}
	get account() {
		return this._account;
	}
	get today(): ChatDate {
		return createChatDate(moment());
	}
	get autoRefresh() {
		return !!this.refreshInterval;
	}
	set autoRefresh(value: boolean) {
		if (value) {
			this.refreshInterval = this.refreshInterval || setInterval(() => this.refresh(), 10 * 1000);
		} else {
			this.stopInterval();
		}
	}
	get title() {
		return this.search || (this.account && this.account.name) || 'Chat';
	}
	isMapSelected(map: MapId) {
		return this.selectedMaps.includes(map);
	}
	toggleMap(map: MapId) {
		if (this.isMapSelected(map)) {
			removeItem(this.selectedMaps, map);
		} else {
			this.selectedMaps.push(map);
		}
		this.refresh();
	}
	isServerSelected(id: string) {
		return this.selectedServers.includes(id);
	}
	toggleServer(id: string) {
		if (this.isServerSelected(id)) {
			removeItem(this.selectedServers, id);
		} else {
			this.selectedServers.push(id);
		}
		this.refresh();
	}
	ngOnDestroy() {
		this.onDateChange.cancel();
		this.close();
	}
	show(account?: Account, date?: ChatDate) {
		this.search = undefined;
		//this.account = account;
		this.date = date || this.today;
		this.open = true;
		if (account) {
			this.accounts = [account];
		}
		this.refresh();
	}
	add(account: Account) {
		if (account && !this.accounts.some(a => a._id === account._id)) {
			this.date = this.date || this.today;
			this.accounts.push(account);
			this.open = true;
			this.refresh();
		}
	}
	removeAccount(index: number) {
		if (this.account && this.accounts[index]._id === this.account._id) {
			return;
		}
		this.accounts.splice(index, 1);
		this.refresh();
	}
	showDate(date: ChatDate) {
		this.date = date;
		this.refresh();
	}
	prev() {
		this.switchDate(-1);
	}
	next() {
		this.switchDate(1);
	}
	all() {
		this.date = { value: 'all', label: 'all' };
		this.refresh();
	}
	close() {
		this.requestId++;
		this.loading = false;
		this.date = undefined;
		this.open = false;
		this.setChatlogElements([]);
		this.stopInterval();
	}
	searchChat(search: string | undefined) {
		this.search = search;
		this.refresh();
	}
	refresh() {
		const result = this.getChat(this.date && this.date.value);

		if (result) {
			this.handleChat(result);
		} else {
			this.requestId++;
			this.loading = false;
			this.chatRaw = undefined;
			this.setChatlogElements([]);
		}
	}
	getChat(date?: string) {
		const searchQuery: ChatLogSearchQuery = {
			date,
			maps: this.selectedMaps,
			servers: this.selectedServers,
			search: this.search
		};
		if (this.accounts.length) {
			const accounts = this.accounts.map(a => a._id);
			return this.model.accountsFormattedChat(accounts, searchQuery);
		} else if (this.search) {
			return this.model.searchFormattedChat(searchQuery);
		}
		return undefined;
	}

	openLog() {
		showTextInNewTab(`${this.date ? this.date.label : 'none'}\n\n${(this.chatRaw || '').replace(/\t/g, ' ')}`);
	}
	async openLogs() {
		if (fetchingLog || this.chatlogModal) {
			return;
		}

		this.chatlogModal = this.modalService.show(this.chatlogExport, { ignoreBackdropClick: true, keyboard: false });
	}
	async exportMultiple() {
		const DATE_FORMAT = 'YYYY-MM-DD';
		const from = moment(this.datePickerFrom, DATE_FORMAT);
		const to = moment(this.datePicker, DATE_FORMAT);
		this.exportError = undefined;
		if (!from.isValid() || !to.isValid() || from.isAfter(to)) {
			this.exportError = 'Malformed dates';
			return;
		}
		const totalDays = Math.round(to.diff(from, 'days', true)) + 1;
		const cap = 364;
		if (totalDays > cap) {
			this.exportError = `Cannot export more than ${cap} days`;
			return;
		}
		const buffer = times(totalDays, i => ({ date: moment(from).add(i, 'days'), log: '' }));
		this.exportTotal = totalDays;
		this.exported = 0;
		fetchingLog = true;
		try {
			await Bluebird.map(buffer, async item => {
				const result = await this.getChat(item.date.format(DATE_FORMAT));
				if (result) {
					item.log = `${item.date.toDate().toDateString()}\n${result.raw ? result.raw : 'No messages'}`;
				}
				this.exported++;
			}, { concurrency: 16 });
		} catch (error) {
			console.error(error);
			this.exportError = 'Failed to export chat log';
			return;
		} finally {
			fetchingLog = false;
			this.exportTotal = 0;
		}
		this.exportedData = buffer.map(i => i.log.trim()).reverse().join('\n\n');
	}
	exportData(type:'console' | 'tab' | 'download') {
		switch (type) {
			case 'console':
				console.log(this.exportedData);
				break;
			case 'tab':
				try {
					showTextInNewTab(this.exportedData);
				} catch (error) {
					this.exportError = 'Unable to open in new tab!';
				}
				break;
			case 'download':
				const data = this.exportedData;
				saveAs(new Blob([data], { type: 'text/plain;charset=utf-8' }), `chatlog-export.txt`);
				break;
			default:
				break;
		}
	}
	get progressBarStyle() {
		return {
			width: `${this.exportPercentage * 100}%`,
		};
	}
	get roundExportPercentage() {
		return Math.floor(this.exported / this.exportTotal * 100);
	}
	get exportPercentage() {
		return this.exported / this.exportTotal;
	}
	closeAdvancedChatLogExport() {
		if (this.chatlogModal && !fetchingLog) {
			this.exportedData = '';
			this.exportTotal = 0;
			this.chatlogModal.hide();
			this.chatlogModal = undefined;
		}
	}
	get fetchingLog() {
		return fetchingLog;
	}

	onDateChange = debounce(() => {
		const chatDate = createChatDate(moment(this.datePicker));
		this.showDate(chatDate);
	}, 500);
	openAddAccount() {
		this.addAccountModal = this.modalService.show(this.addAccount, { ignoreBackdropClick: true, keyboard: false });
	}
	closeAddAccount() {
		if (this.addAccountModal) {
			this.addAccountModal.hide();
			this.addAccountModal = undefined;
			this.addAccountError = '';
		}
	}
	private handleChat(promise: Promise<{ raw: string; html: HTMLElement[]; }>) {
		const id = ++this.requestId;
		this.loading = true;

		promise
			.then(({ raw, html }) => {
				if (id !== this.requestId)
					return;

				this.chatRaw = raw;
				this.setChatlogElements(html);
			})
			.finally(() => {
				if (id === this.requestId) {
					this.loading = false;
				}
			});
	}
	private switchDate(days: number) {
		const validDate = this.date && this.date.value !== 'all';
		this.date = validDate ? createChatDate(moment(this.date!.value).add(days, 'days')) : this.today;
		this.refresh();
	}
	private stopInterval() {
		clearInterval(this.refreshInterval);
		this.refreshInterval = undefined;
	}
	private getChatlogElement() {
		return (this.element.nativeElement as HTMLElement).querySelector('.chatlog');
	}
	private setChatlogElements(elements: HTMLElement[]) {
		const element = this.getChatlogElement();

		if (element) {
			removeAllNodes(element);
			appendAllNodes(element, elements);
			this.nodesToProcess = [
				...Array.from(element.getElementsByClassName('name')),
				...Array.from(element.getElementsByClassName('message')),
			] as HTMLElement[];
			this.atNode = 0;
			this.processNodes();
		}
	}
	addAccountFromAddAccountModal(input: HTMLInputElement) {
		if (isAccountId(input.value)) {
			this.model.getAccount(input.value).then(account => {
				if (account) {
					if (this.accounts.some(e => e._id === account._id)) {
						this.addAccountError = 'This account is already on list';
					} else {
						this.add(account);
						this.addAccountError = '';
						input.value = '';
					}
				} else {
					this.addAccountError = 'This account does not exist';
				}
			}).catch(() => {
				this.addAccountError = 'An error occurred';
			});
		} else {
			this.addAccountError = 'This does not look like account ID';
		}
	}
	private processNodes() {
		const processStep = 50;
		const nodes = this.nodesToProcess;

		cancelIdleCallback(this.processIdle);

		if (nodes && this.atNode < nodes.length) {
			let i = 0;

			while (i < processStep && (i + this.atNode) < nodes.length) {
				replaceSwears(nodes[i + this.atNode]);
				i++;
			}

			this.atNode += i;
			this.processIdle = requestIdleCallback(() => this.processNodes());
		} else {
			this.nodesToProcess = undefined;
		}
	}
	get serverIds() {
		return this.model.state.gameServers.map(e => e.id);
	}
	areAllMapsInSetSelected(maps: Set<MapId>) {
		return this.selectedMaps.filter(e => maps.has(e)).length >= maps.size;
	}
	toggleMapsFromSet(maps: readonly string[], add: boolean) {
		if (add) {
			for (const map of maps) {
				if (!this.selectedMaps.includes(map as MapId)) {
					this.selectedMaps.push(map as MapId);
				}
			}
		} else {
			for (const map of maps) {
				removeItem(this.selectedMaps, map);
			}
		}
	}
	toggleAllPublicMaps() {
		this.toggleMapsFromSet(mapsIdPublic, !this.allPublicMapsSelected);
		this.refresh();
	}
	toggleAllPartyMaps() {
		this.toggleMapsFromSet(mapsIdParty, !this.allPartyMapsSelected);
		this.refresh();
	}
	get allPartyMapsSelected() {
		return this.areAllMapsInSetSelected(mapsIdPartySet);
	}
	get allPublicMapsSelected() {
		return this.areAllMapsInSetSelected(mapsIdPublicSet);
	}
	private nodesToProcess?: HTMLElement[];
	private atNode = 0;
	private processIdle = 0;
}
