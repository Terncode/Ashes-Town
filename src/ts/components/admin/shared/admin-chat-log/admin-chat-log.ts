import { Component, Input, OnDestroy, ElementRef } from '@angular/core';
import * as moment from 'moment';
import { AdminModel } from '../../../services/adminModel';
import { Account } from '../../../../common/adminInterfaces';
import { ChatDate, createChatDate, replaceSwears } from '../../../../common/adminUtils';
import { faSearch, faSpinner, faSync, faFileAlt, faTimes, faChevronLeft, faChevronRight } from '../../../../client/icons';
import { removeAllNodes, appendAllNodes, showTextInNewTab } from '../../../../client/htmlUtils';
import { clamp, includes } from '../../../../common/utils';
import { debounce } from 'lodash';

let fetchingLog = false;
@Component({
	selector: 'admin-chat-log',
	templateUrl: 'admin-chat-log.pug',
	styleUrls: ['admin-chat-log.scss'],
})
export class AdminChatLog implements OnDestroy {
	readonly searchIcon = faSearch;
	readonly spinnerIcon = faSpinner;
	readonly syncIcon = faSync;
	readonly fileIcon = faFileAlt;
	readonly filesIcon = faFileAlt;
	readonly closeIcon = faTimes;
	readonly chevronLeftIcon = faChevronLeft;
	readonly chevronRightIcon = faChevronRight;
	readonly datePickerTogglerShown = false;
	@Input() canClose = true;
	accounts: Account[] = [];
	search?: string;
	open = false;
	today: ChatDate = createChatDate(moment());
	date?: ChatDate = createChatDate(moment());
	datePicker = moment().format('YYYY-MM-DD');
	chatRaw?: string;
	loading = false;
	private _account?: Account;
	private refreshInterval?: any;
	constructor(private model: AdminModel, private element: ElementRef) {
		this.parseDate(new Date());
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
	get account() {
		return this._account;
	}
	@Input() set account(value) {
		const theSame = this._account === value || (value && this._account && value._id === this._account._id);
		this._account = value;

		if (!theSame) {
			this.date = undefined;
			this.setChatlogElements([]);
		}
	}
	ngOnDestroy() {
		this.close();
	}
	show(account?: Account, date?: ChatDate) {
		this.search = undefined;
		this.account = account;
		this.date = date || this.today;
		this.open = true;
		this.accounts = [];
		this.refresh();
	}
	add(account: Account) {
		if (!this.account) {
			this.show(account);
		} else if (account !== this.account && !includes(this.accounts, account)) {
			this.date = this.date || this.today;
			this.accounts.push(account);
			this.refresh();
		}
	}
	removeAccount(index: number) {
		this.accounts.splice(index, 1);
		this.refresh();
	}
	showDate(date: ChatDate) {
		this.date = date;
		this.parseDate(new Date(date.value));
		this.refresh();
	}
	prev() {
		this.switchDate(-1);
	}
	next() {
		this.switchDate(1);
	}
	all() {
		this.date = createChatDate(moment());
		this.refresh();
	}
	close() {
		this.account = undefined;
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
		const date = this.date && this.date.value;

		if (this.account) {
			const accounts = [this.account._id, ...this.accounts.map(a => a._id)];
			this.handleChat(this.model.accountsFormattedChat(accounts, date));
		} else if (this.search) {
			this.handleChat(this.model.searchFormattedChat(this.search, date));
		}
	}
	openLog() {
		showTextInNewTab(`${this.date ? this.date.label : 'none'}\n\n${(this.chatRaw || '').replace(/\t/g, ' ')}`);
	}
	async openLogs() {
		if (fetchingLog) {
			return;
		}
		const MAX_DAYS = 364;
		const DATE_FORMAT = 'MMMM Do YYYY';
		const range = prompt(`How many days? (max ${MAX_DAYS}). Fetching large data can take a bit of time.`);
		if (!range) {
			return this.openLog();
		}
		const number = parseInt(range, 10);
		if (isNaN(number)) {
			return this.openLog();
		}
		const clampedNumber = clamp(number, 1, MAX_DAYS);
		const date = this.date ? moment(this.date.label, DATE_FORMAT).toDate() : new Date();
		let log = '';

		const temp = document.title;
		fetchingLog = true;
		let accounts: string[] =  [];
		if (this.account) {
			accounts = [this.account._id, ...this.accounts.map(a => a._id)];
		}

		try {
			for (let i = clampedNumber; i >= 0; i--) {
				document.title = `${Math.round(100 - ((i / clampedNumber) * 100))}%`;
				const targetDate = new Date(date);
				targetDate.setDate(targetDate.getDate() - i);
				const stringDate = moment(targetDate).format(DATE_FORMAT);
				const isoDate = moment(targetDate).toISOString();
				log += `${stringDate}\n\n`;
				let result = { raw: ''};
				if (this.account) {
					result = await this.model.accountsFormattedChat(accounts, isoDate);
				} else if (this.search) {
					result = await this.model.searchFormattedChat(this.search, isoDate);
				}
				log += `${result.raw || 'No messages'}\n\n`;
			}
		} catch (error) {
			console.error(error);
			alert('Something went wrong!');
		}
		fetchingLog = false;
		document.title = temp;
		const text = (log || 'none').replace(/\t/g, ' ');
		try { // Browser can prevent opening new tab if the text is too large in that case we output in console
			showTextInNewTab(text);
		} catch (error) {
			alert('Unable to open in new tab! Data is available in console!');
			console.log(text);
		}
	}
	onDateChange = debounce(() => {
		const date = new Date(this.datePicker);
		const chatDate = createChatDate(moment(date));
		this.showDate(chatDate);
	}, 500);
	private handleChat(promise: Promise<{ raw: string; html: HTMLElement[]; }>) {
		this.loading = true;

		promise
			.then(({ raw, html }) => {
				this.chatRaw = raw;
				this.setChatlogElements(html);
			})
			.finally(() => this.loading = false);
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
	private parseDate(date: Date) {
		this.datePicker = moment(date).format('YYYY-MM-DD');
	}
	private nodesToProcess?: HTMLElement[];
	private atNode = 0;
	private processIdle = 0;
}
