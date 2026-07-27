import { NgZone, Injectable } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { merge, remove, repeat, noop, flatten } from 'lodash';
import { SocketService, createClientSocket } from 'ag-sockets/dist/browser';
import { clamp, fromNow, includes, pushUniq, removeItem } from '../../common/utils';
import { DAY, MINUTE, SECOND } from '../../common/constants';
import { AccountData, AccountCounters, InventoryObject, Subscription } from '../../common/interfaces/interfaces';
import {
	AccountFlags,
	AccountState, MergeAccountData, FindAccountQuery, ClearOrignsOptions, PonyIdDateName, Stats,
	ModsEventTypes as ModEventTypes, WorldPerfStats, SupporterFlags, CharacterStateEx,
	Pagination,
	SearchQuery,
	DuplicateObject,
	ChatLogSearchQuery,
	SearchQueryWithAccount,
} from '../../common/interfaces/adminInterfaces';
import { ClientAdminActions } from '../../client/clientAdminActions';
import { LiveCollection, Options as LiveCollectionOptions } from './liveCollection';
import { socketOptions, token } from '../../client/data';
import { getUrl } from '../../client/rev';
import {
	getId, banMessage, parsePonies, isModTab, isModEvent, reReferenceAndUpdateNMMEvent, modEventTypes
} from '../../common/admin/adminUtils';
import { StorageService } from './storageService';
import { decompressPonyString } from '../../common/compressPony';
import { ModelSubscriber } from './modelSubscriber';
import { hasRole } from '../../common/accountUtils';
import moment from 'moment';
import { formatChat, formatEventDesc } from '../../client/adminHtmlUtils';
import { loadAndInitSpriteSheets } from '../../client/loadSprites';
import { filter, Subject } from 'rxjs';
import { NavigationEnd, Router } from '@angular/router';
import { AdminTabCommunicatorService } from './adminTabCommunicator';
import { customConfirm } from '../../client/popups/confirm';
import { BsModalService } from 'ngx-bootstrap/modal';
import { AdminState, IAdminServerActions } from '../../common/interfaces/apisInterfaces';
import { NMMEvent, ItemCounts, Origin, OriginInfoBase, AuthUpdate, UpdateOrigin, OriginInfo, BaseValues, Auth, Account, Character, SuspiciousMessage } from '../../common/interfaces/dbInterfaces';
import { Settings, GameServerSettings } from '../../common/interfaces/settingsInterfaces';

let initializedSprites = false;

interface ModEvents {
	'Mod-Report': NMMEvent[];
	'Mod-Other': NMMEvent[];
}

const notification = window.Notification;

// function shouldNotify(e: Event) {
// 	return !/^(Spam|Suspicious message|Invalid account|Invite limit reached|Timed out for (swearing|spamming))$/i
// 		.test(e.message);
//}
export type EventTypes = 'events' | 'audit-log' | 'sus-message' | ModEventTypes;

export interface EntitiesMapping {
	entities: { type: number, name: string }[];
	entitiesMap: Map<string, number>;
}

interface AuditLog {
	lastLoaded?: Date;
	loadedDate?: Date;
	events: NMMEvent[];
}

@Injectable({ providedIn: 'root' })
export class AdminModel {
	private entities?: EntitiesMapping;
	serverTime?: moment.Moment;
	account?: AccountData;
	counts: ItemCounts = {
		accounts: 0,
		suspiciousMessages: 0,
		characters: 0,
		auths: 0,
		origins: 0,
		events: {
			'Mod-Other': 0,
			'Mod-Report': 0,
			events: 0
		}
	};
	initialized = false;
	state: AdminState = {
		status: {
			diskSpace: '',
			memoryUsage: '',
			cpuUsage: '',
			certificateExpiration: '',
		},
		loginServers: [
			{
				updating: false,
				dead: false,
			},
		],
		gameServers: [],
	};
	updated?: (list: string, added: boolean) => void; // TODO: remove this
	duplicateEntries?: DuplicateObject;
	error?: string;
	log = (..._: any[]) => { };
	get loading(): boolean {
		return !this.account;
	}
	canSendNotifications = false;
	accountPromise!: Promise<AccountData>;
	private resolveState!: () => void;
	readonly statePromise = new Promise<void>(resolve => this.resolveState = resolve);
	accounts: ModelSubscriber<Account>;
	origins: ModelSubscriber<Origin>;
	auths: ModelSubscriber<Auth>;
	ponies: ModelSubscriber<Character>;
	accountAuths: ModelSubscriber<string[]>;
	accountPonies: ModelSubscriber<PonyIdDateName[]>;
	accountOrigins: ModelSubscriber<OriginInfoBase[]>;
	suspicious: ModelSubscriber<SuspiciousMessage>;
	newSuspicious: ModelSubscriber<SuspiciousMessage>;
	events: NMMEvent[] = [];
	eventPrefUpdate = new Subject<WorldPerfStats>();
	auditLog: AuditLog = {
		events: []
	};
	modEvents: ModEvents =  {
		'Mod-Report': [],
		'Mod-Other': [],
	};
	private susNotificationSub?: Subscription;
	private theBeginningRef = (new Date(0)).toISOString();
	private liveCollectionTimeStamp = (new Date(0)).toISOString();
	private liveEvents: LiveCollection<NMMEvent>;
	private liveModEvents: LiveCollection<NMMEvent>;
	private handleError = (error: Error) => {
		console.error(error);
		this.error = error.message;
		return undefined;
	};
	private checkError = <T>(promise: Promise<T>) => promise.catch(this.handleError) as Promise<T | undefined>;
	private running = true;
	private initializedLive = false;
	private socket: SocketService<ClientAdminActions, IAdminServerActions>;
	private resolveAccount!: (account: AccountData) => void;
	private initAccountPromise() {
		this.accountPromise = new Promise(resolve => {
			this.resolveAccount = resolve;
		});
	}
	private _isModTab = false;
	private liveCollectionOptions: LiveCollectionOptions<NMMEvent>;
	private fetchBoth = new Set<number>();
	private fetchingEntities?: (() => void);
	private pendingEntitiesFetches: ((entities: EntitiesMapping) => void)[] = [];

	constructor(private sanitizer: DomSanitizer,
		private storage: StorageService,
		private router: Router,
		private tabCom: AdminTabCommunicatorService,
		private modalService: BsModalService, zone: NgZone) {

		this.tabCom.onStateSwitch((type) => {
			if (type === 'dummy') {
				this.liveEvents.stop();
				this.liveModEvents.stop();
			} else if (type === 'unknown') {
				this.clearEvents();
				this.setStateOfLiveCollections(true);
			} else {
				this.setStateOfLiveCollections();
			}
		});

		this.tabCom.returnEvents((mod, tab) => {
			if (isModTab(this.router) !== mod) {
				this.fetchBoth.add(tab);
				this.setStateOfLiveCollections(true);
			}
			return this.allEvents;
		});

		this.tabCom.returnDelete(event => {
			this.findAndDeleteEvent(this.events, event);
			this.findAndDeleteEvent(this.modEvents['Mod-Other'], event);
			this.findAndDeleteEvent(this.modEvents['Mod-Report'], event);
		});

		const search = new URLSearchParams(location.search);
		this._isModTab = isModTab(this.router);
		if (search.has('now')) {
			this.tabCom.destroy();
			this.liveCollectionTimeStamp = (new Date()).toISOString();
		}
		this.initAccountPromise();
		this.socket = createClientSocket<ClientAdminActions, IAdminServerActions>(
			{ ...socketOptions() }, token, undefined, zone.run.bind(zone));

		(window as any).model = this;

		if (this.socket) {
			this.socket.client = new ClientAdminActions(this);
			this.socket.connect();
		}

		this.accounts = new ModelSubscriber<Account>('accounts', this.socket, {
			fix: account => {
				account.createdAt = new Date(account.createdAt!);
				account.updatedAt = new Date(account.updatedAt!);
				account.lastVisit = account.lastVisit && new Date(account.lastVisit);

				if (account.alert) {
					account.alert.expires = new Date(account.alert.expires);
				}
			},
		});

		this.auths = new ModelSubscriber<Auth>('auths', this.socket, {
			fix: account => {
				account.updatedAt = new Date(account.updatedAt!);
				account.lastUsed = account.lastUsed && new Date(account.lastUsed);
			},
		});

		this.ponies = new ModelSubscriber<Character>('ponies', this.socket, {
			fix: character => {
				character.createdAt = new Date(character.createdAt!);
				character.updatedAt = new Date(character.updatedAt!);
				character.lastUsed = character.lastUsed && new Date(character.lastUsed);
			},
		});

		this.origins = new ModelSubscriber<Origin>('origins', this.socket, {});

		this.accountAuths = new ModelSubscriber<string[]>('accountAuths', this.socket, {}, []);
		this.accountPonies = new ModelSubscriber<PonyIdDateName[]>('accountPonies', this.socket, {}, []);
		this.accountOrigins = new ModelSubscriber<OriginInfoBase[]>('accountOrigins', this.socket, {}, []);
		const fixSus = (message: SuspiciousMessage) => {
			message.createdAt = new Date(message.createdAt!);
			message.updatedAt = new Date(message.updatedAt!);
		};
		this.suspicious = new ModelSubscriber<SuspiciousMessage>('suspicious', this.socket, {
			fix: fixSus,
		});
		this.newSuspicious = new ModelSubscriber<SuspiciousMessage>('newSuspicious', this.socket, {
			fix: fixSus,
		});
		this.liveCollectionOptions = {
			decode: decodeEvent,
			onUpdated: (added, all) => {
				if (all.length) {
					this.log(`events ${all.length}`);
				}
				all.forEach(e => {
					e.descHTML = this.sanitizer.bypassSecurityTrustHtml(formatEventDesc(e.desc));
				});
				const notify: {message: string, desc: string}[] = [];
				for (const event of added) {
					switch (event.type) {
						case 'Mod-Report':
						case 'Mod-Other':
							this.modEvents[event.type].unshift(event);
							if (this.getNotifications(event.type) && !this.tabCom.isDummy) {
								notify.push({message: event.message, desc: event.desc});
							}
							break;
						default:
							this.events.unshift(event);
							if (this.getNotifications('events') && !this.tabCom.isDummy) {
								notify.push({message: event.message, desc: event.desc});
							}
							break;
					}
				}
				if (this.tabCom.isMaster) {
					this.tabCom.onUpdated(added, all);
				}
				this.callUpdated('events', !!added);
				this.updateTitle();
				notify.forEach(e => {
					this.notify(e.message, e.desc);
				});
				all.filter(e => e.count === 10).forEach(e => {
					if (isModEvent(e)) {
						if (this.getNotifications(e.type as ModEventTypes)) {
							this.notify(e.message, e.desc);
						}
					} else {
						if (this.getNotifications('events')) {
							this.notify(e.message, e.desc);
						}
					}
				});
			},
			onDelete: () => this.updateTitle()
		};

		this.liveEvents = new LiveCollection<NMMEvent>('events', 1000, getId, this.liveCollectionOptions, this.socket, this.liveCollectionTimeStamp);
		this.liveModEvents = new LiveCollection<NMMEvent>('mods', 1000, getId, this.liveCollectionOptions, this.socket, this.liveCollectionTimeStamp);
		if (!this.socket) {
			this.initialize(true);
		}
	}

	setStateOfLiveCollections(init = false) {
		const currentTab = isModTab(this.router);
		const update = init || currentTab !== this._isModTab;
		this._isModTab = currentTab;
		if (update) {
			if (this.fetchBoth.size && !this.tabCom.isDummy) {
				this.liveEvents.start();
				this.liveModEvents.start();

			} else {
				if (isModTab(this.router)) {
					if (this.tabCom.isDummy) {
						this.fetchEventsFromMaster(true);
					} else {
						this.liveEvents.stop();
						this.liveModEvents.start();
					}
				} else {
					if (this.tabCom.isDummy) {
						this.fetchEventsFromMaster(true);
					} else {
						this.liveEvents.start();
						this.liveModEvents.stop();
					}
				}
			}

			this.updateTitle();
		}
	}
	get timeOffset() {
		return this.liveCollectionTimeStamp;
	}
	resetOffsets() {
		this.liveCollectionTimeStamp = new Date(0).toISOString();
		this.liveEvents.timestamp = this.liveCollectionTimeStamp;
		this.liveModEvents.timestamp = this.liveCollectionTimeStamp;
	}
	get modEventsCount() {
		return this.getCountsByType('Mod-Report') + this.getCountsByType('Mod-Other');
	}
	get server() {
		return this.socket.server;
	}
	get isSuperAdmin() {
		return hasRole(this.account, 'superadmin');
	}
	getNotifications(type: Omit<EventTypes, 'audit-log'>) {
		const array = this.storage.getJSON<EventTypes[]>('admin-notifications', []);
		return includes(array, type);
	}
	async setNotification(type: Omit<EventTypes, 'audit-log'>, value: boolean) {
		const array = this.storage.getJSON<EventTypes[]>('admin-notifications', []);
		if (value) {
			pushUniq(array, type);
		} else {
			removeItem(array, type);
		}
		this.storage.setJSON('admin-notifications', array);
		this.updateSusNotification();
	}
	updateSusNotification() {
		if (this.getNotifications('sus-message')) {
			if (!this.susNotificationSub) {
				this.susNotificationSub = this.newSuspicious.subscribe('', (message) => {
					if (message) {
						this.notify('Suspicious message', `[${message.server}][${message.map}]: ${message.message}`);
					}
				});
			}
		} else {
			if (this.susNotificationSub) {
				this.susNotificationSub.unsubscribe();
				this.susNotificationSub = undefined;
			}
		}
	}
	get connected() {
		return this.socket.isConnected;
	}
	get loaded() {
		if (this.tabCom.isDummy) {
			return true;
		}
		if (this._isModTab) {
			return this.liveModEvents.finished;
		} else {
			return this.liveEvents.finished;
		}
	}
	get modEventsLoaded() {
		return this.liveModEvents.finished;
	}
	get eventsLoaded() {
		return this.liveEvents.finished;
	}
	initialize(live: boolean) {
		if (this.initializedLive)
			return;

		notification.requestPermission();

		this.initializedLive = true;
		this.server.getSignedAccount()
			.then(account => {
				this.account = account;
				this.updateState();
				this.resolveAccount(account);
				if (this.fetchingEntities) {
					this.fetchingEntities();
				}
				this.updateSusNotification();
				this.tabCom.onReady(() => {
					this.tabCom.returnUpdated(({added, all}) => {
						this.manuallyAddToCollection(added, all);
					});
					if (live) {
						setTimeout(() => {
							this.router.events.pipe(filter((event => event instanceof NavigationEnd))).subscribe(() => {
								this.setStateOfLiveCollections();
							});
							this.setStateOfLiveCollections(true);
						}, 100);
						setInterval(() => this.checkDuplicateEntries(), 60 * MINUTE);
						setInterval(() => {
							if (this.connected) {
								this.getCounts().then(counts => this.counts = counts || this.counts);
							}
						}, 5 * 1000);
						if (this.connected) {
							this.getCounts().then(counts => this.counts = counts || this.counts);
						}
					}
					setTimeout(() => {
						this.canSendNotifications = true;
					}, SECOND * 5);

					const checkDate = async  () => {
						await this.setServerDate();
						setTimeout(checkDate, MINUTE);
					};
					checkDate();
				});
			});

	}
	private fetchEventsFromMaster(check = false) {
		if (this.tabCom.isDummy) {
			if (check) {
				if (this.events.length && (this.modEvents['Mod-Other'].length || this.modEvents['Mod-Report'].length)) {
					return;
				}
			}
			this.tabCom.fetchEventsFromMaster().then(events => {
				if (events) {
					this.clearEvents();
					events.sort((a,b) => a.updatedAt > b.updatedAt ? 1 : -1);
					this.manuallyAddToCollection(events, events);
				} else {
					this.tabCom.destroy();
				}
			}).catch(this.tabCom.destroy);
		}
	}

	connectedToSocket() {
		this.accounts.connected();
		this.origins.connected();
		this.auths.connected();
		this.ponies.connected();
		this.suspicious.connected();
		this.newSuspicious.connected();
		this.accountAuths.connected();
		this.accountPonies.connected();
		this.accountOrigins.connected();
		this.updateTitle();
	}
	checkDuplicateEntries(force = false) {
		return this.server.getDuplicateEntries(force)
			.then(entries => { this.duplicateEntries = entries; })
			.catch(noop);
	}
	stop() {
		this.running = false;
		this.liveEvents.stop();
		this.liveModEvents.stop();
	}
	toggleNotifications(type: EventTypes) {
		const notification = this.getNotifications(type);
		let state = !notification;
		this.setNotification(type, state);
	}
	getCountsByType(type: 'Mod-Other' | 'Mod-Report' | 'events') {
		const returnReal = this.tabCom.isDummy || this.liveCollectionTimeStamp !== this.theBeginningRef;
		if (type === 'events') {
			if (this.liveEvents.finished || returnReal) {
				return this.events.length;
			} else {
				return Math.max(this.events.length, this.counts.events.events);
			}
		} else {
			if (this.liveModEvents.finished || returnReal) {
				return this.modEvents[type].length;
			} else {
				return Math.max(this.modEvents[type].length, this.counts.events[type]);
			}
		}
	}
	getModEventsProgress() {
		const total = this.getCountsByType('Mod-Other') + this.getCountsByType('Mod-Report');
		const current = this.modEvents['Mod-Other'].length + this.modEvents['Mod-Report'].length;
		if (current === total && total === 0 ) {
			return '';
		}
		if (current >= total) {
			return `${Math.max(current, total)}`;
		}
		const percent = Math.floor(current / total * 100);
		return `${current}/${total} ${percent}%`;
	}
	getEventsProgress() {
		const total = this.getCountsByType('events');
		const current = this.events.length;
		if (current === total && total === 0 ) {
			return '';
		}
		if (current >= total) {
			return `${Math.max(current, total)}`;
		}
		const percent = Math.floor(current / total * 100);
		return `${current}/${total} ${percent}%`;
	}

	// other
	getCounts() {
		return this.checkError(this.server.getCounts());
	}
	getRequestStats() {
		return this.checkError(this.server.getRequestStats());
	}
	getOtherStats() {
		return this.checkError(this.server.getOtherStats());
	}
	// auths
	getAuth(id: string) {
		return this.checkError(this.server.getAuth(id));
	}
	getAuthsForAccount(accountId: string) {
		return this.checkError(this.server.getAuthsForAccount(accountId));
	}
	removeAuth(id: string) {
		return this.checkError(this.server.removeAuth(id));
	}
	assignAuth(authId: string, accountId: string) {
		return this.checkError(this.server.assignAuth(authId, accountId));
	}
	updateAuth(id: string, update: AuthUpdate) {
		return this.checkError(this.server.updateAuth(id, update));
	}
	// ponies
	getPoniesCreators(accountId: string) {
		return this.checkError(this.server.getPoniesCreators(accountId));
	}
	getPoniesForAccount(accountId: string) {
		return this.checkError(this.server.getPoniesForAccount(accountId));
	}
	getPonyInfo(pony: Character) {
		return this.server.getPonyInfo(pony._id)
			.then(data => {
				if (data) {
					pony.info = data.info;
					pony.ponyInfo = decompressPonyString(data.info, false);
					pony.lastUsed = data.lastUsed ? new Date(data.lastUsed) : undefined;
					pony.creator = data.creator;
				}
			});
	}
	removePony(id: string) {
		return this.checkError(this.server.removePony(id));
	}
	assignPony(ponyId: string, accountId: string) {
		return this.checkError(this.server.assignPony(ponyId, accountId));
	}
	findPonies(query: SearchQuery): Promise<Pagination<string> | undefined> {
		return this.checkError(this.server.findPonies(query));
	}
	findSuspicious(query: SearchQueryWithAccount<string>): Promise<Pagination<string> | undefined> {
		return this.checkError(this.server.findSuspicious(query));
	}
	removePoniesAboveLimit(account: string) {
		return this.checkError(this.server.removePoniesAboveLimit(account));
	}
	removeAllPonies(account: string) {
		return this.checkError(this.server.removeAllPonies(account));
	}
	createPony(accountId: string, name: string, info: string) {
		return this.checkError(this.server.createPony(accountId, name, info));
	}
	restorePonies(accountId: string, chatlog: string, onlyIds?: string[]) {
		const ponies = parsePonies(chatlog, onlyIds);
		return Promise.all(ponies.map(({ name, info }) => this.createPony(accountId, name, info)));
	}
	// origins
	updateOrigin(origin: UpdateOrigin) {
		return this.checkError(this.server.updateOrigin(origin));
	}
	removeOriginsForAccount(accountId: string, ips: string[]) {
		return this.checkError(this.server.removeOriginsForAccount(accountId, ips));
	}
	clearOriginsForAccount(accountId: string, options: ClearOrignsOptions) {
		return this.clearOriginsForAccounts([accountId], options);
	}
	clearOriginsForAccounts(accounts: string[], options: ClearOrignsOptions) {
		return this.checkError(this.server.clearOriginsForAccounts(accounts, options));
	}
	clearOrigins(count: number, andHigher: boolean, options: ClearOrignsOptions) {
		return this.checkError(this.server.clearOrigins(count, andHigher, options));
	}
	addOriginToAccount(accountId: string, origin: OriginInfo) {
		return this.checkError(this.server.addOriginToAccount(accountId, origin));
	}
	getOriginStats() {
		return this.checkError(this.server.getOriginStats());
	}
	// accounts
	getAccount(id: string) {
		return this.checkError(this.server.getAccount(id));
	}
	getDetailsForAccount(account: Account) {
		return this.checkError(this.server.getDetailsForAccount(account._id));
	}
	findAccounts(query: FindAccountQuery) {
		return this.checkError(this.server.findAccounts(query));
	}
	createAccount(name = '') {
		return this.checkError(this.server.createAccount(name)
			.then(id => (console.log(`created account: [${id}]`), id)));
	}
	getAccountStatus(accountId: string) {
		return this.checkError(this.server.getAccountStatus(accountId));
	}
	getAccountAround(accountId: string) {
		return this.checkError(this.server.getAccountAround(accountId));
	}
	getAccountParty(accountId: string) {
		return this.checkError(this.server.getAccountParty(accountId));
	}
	getAccountInventory(accountId: string) {
		return this.checkError(this.server.getAccountInventory(accountId));
	}
	updateInventory(accountId: string, inventory: InventoryObject) {
		return this.checkError(this.server.updateInventory(accountId, inventory));
	}
	getAccountHidden(accountId: string) {
		return this.checkError(this.server.getAccountHidden(accountId));
	}
	getAccountFriends(accountId: string) {
		return this.checkError(this.server.getAccountFriends(accountId));
	}
	getAllDuplicatesQuickInfo(accountId: string) {
		return this.checkError(this.server.getAllDuplicatesQuickInfo(accountId));
	}
	getAllDuplicates(accountId: string) {
		return this.checkError(this.server.getAllDuplicates(accountId));
	}
	getAccountsByEmails(emails: string[]) {
		return this.checkError(this.server.getAccountsByEmails(emails));
	}
	getAccountsByOrigin(ip: string) {
		return this.checkError(this.server.getAccountsByOrigin(ip));
	}
	removeAccount(accountId: string) {
		return this.checkError(this.server.removeAccount(accountId));
	}
	setAlert(accountId: string, message: string, expiresIn: number) {
		return this.checkError(this.server.setAlert(accountId, message, expiresIn));
	}
	setName(accountId: string, name: string) {
		return this.checkError(this.server.setName(accountId, name));
	}
	setAge(accountId: string, age: number) {
		return this.checkError(this.server.setAge(accountId, age));
	}
	setRole(accountId: string, role: string, set: boolean) {
		return this.checkError(this.server.setRole(accountId, role, set));
	}
	setNote(accountId: string, note: string) {
		const account = this.accounts.get(accountId);

		if (account && account.note !== note) {
			account.note = note;
			account.noteUpdated = new Date();
		}

		return this.checkError(this.server.updateAccount(accountId, { note }));
	}
	setAccountFlags(accountId: string, flags: AccountFlags) {
		return this.checkError(this.server.updateAccount(accountId, { flags }));
	}
	setSupporterFlags(accountId: string, supporterFlags: SupporterFlags) {
		return this.checkError(this.server.updateAccount(accountId, { supporterFlags }));
	}
	setAccountBanField(accountId: string, field: string, value: number) {
		return this.checkError(this.server.updateAccount(accountId, { [field]: value }, banMessage(field, value)));
	}
	setAccountTimeout(accountId: string, timeout: number) {
		return this.checkError(this.server.timeoutAccount(accountId, timeout));
	}
	setAccountCounter(accountId: string, name: keyof AccountCounters, value: number) {
		return this.checkError(this.server.updateAccountCounter(accountId, name, value));
	}
	setCounter(accountId: string, name: string, value: number | number[]) {
		return this.checkError(this.server.updateCounter(accountId, name, value));
	}
	updateAccount(accountId: string, update: Partial<Account>) {
		return this.checkError(this.server.updateAccount(accountId, update));
	}
	mergeAccounts(accountId: string, withId: string) {
		return this.checkError(this.server.mergeAccounts(accountId, withId));
	}
	unmergeAccounts(accountId: string, mergeId: string | undefined, split: MergeAccountData, keep: MergeAccountData) {
		return this.checkError(this.server.unmergeAccounts(accountId, mergeId, split, keep));
	}
	addEmail(accountId: string, email: string) {
		return this.checkError(this.server.addEmail(accountId, email));
	}
	removeEmail(accountId: string, email: string) {
		return this.checkError(this.server.removeEmail(accountId, email));
	}
	removeIgnore(accountId: string, ignore: string) {
		return this.checkError(this.server.removeIgnore(accountId, ignore));
	}
	addIgnores(accountId: string, ignores: string[]) {
		return this.checkError(this.server.addIgnores(accountId, ignores));
	}
	removeHide(accountId: string, friendId: string) {
		return this.checkError(this.server.removeHide(accountId, friendId));
	}
	removeFriend(accountId: string, friendId: string) {
		return this.checkError(this.server.removeFriend(accountId, friendId));
	}
	addFriend(accountId: string, friendId: string) {
		return this.checkError(this.server.addFriend(accountId, friendId));
	}
	setAccountState(accountId: string, state: AccountState) {
		return this.checkError(this.server.setAccountState(accountId, state));
	}
	getIgnoresAndIgnoredBy(accountId: string) {
		return this.checkError(this.server.getIgnoresAndIgnoredBy(accountId));
	}
	clearSessions(accountId: string) {
		return this.checkError(this.server.clearSessions(accountId));
	}
	getClientData(accountId: string) {
		return this.checkError(this.server.getClientData(accountId));
	}
	getServerTime() {
		return this.checkError(this.server.getServerTime());
	}
	updateCharacterState(characterId: string, accountId: string, state: Partial<CharacterStateEx>) {
		return this.checkError(this.server.updateCharacterState(characterId, accountId, state));
	}

	private async getEntityData(): Promise<EntitiesMapping> {
		const data = await this.checkError(this.server.getEntitiesMapping());
		if (data) {
			const entitiesMapping: EntitiesMapping = {
				entities: data,
				entitiesMap: new Map<string, number>(),
			};
			for (const { type, name } of data) {
				entitiesMapping.entitiesMap.set(name, type);
			}
			return entitiesMapping;
		}
		throw new Error('Data not received');
	}

	private updatePendingEntitiesFetches(data: EntitiesMapping) {
		for (const fn of this.pendingEntitiesFetches) {
			fn(data);
		}
		this.pendingEntitiesFetches.length = 0;
	}

	async getEntityMapping() {
		if (!this.entities) {

			if (this.fetchingEntities) {
				return new Promise<EntitiesMapping>(r => {
					this.pendingEntitiesFetches.push(r);
				});
			} else {
				if (this.account) {
					this.entities = await this.getEntityData();
					this.updatePendingEntitiesFetches(this.entities);
				} else {
					return new Promise<EntitiesMapping>(r => {
						this.fetchingEntities = async () => {
							this.entities = await this.getEntityData();
							r(this.entities);
							this.updatePendingEntitiesFetches(this.entities);
						};
					});
				}
			}
		}
		return this.entities;
	}
	private async setServerDate() {
		if (this.socket.isConnected) {
			const date = await this.getServerTime();
			if (date) {
				this.serverTime = moment(date.time, date.formatString);
			}
		}
	}
	// events
	removeEvent(eventId: string) {
		// return this.checkError(this.server.removeEvent(eventId))
		const event = this.allEvents.find(e => e._id === eventId);
		const eventType = event && event.type;

		const promise = event && isModEvent(event) ? this.liveModEvents.remove(eventId) : this.liveEvents.remove(eventId);
		return promise.then(() => {
			if (event) {
				this.tabCom.onDelete(event);
			}
			if (includes(modEventTypes, eventType)) {
				const event = this.modEvents[eventType as ModEventTypes].find(e => e._id === eventId);
				if (event) {
					removeItem(this.modEvents[eventType as ModEventTypes], event);
				}
			} else {
				const event = this.events.find(e => e._id === eventId);
				if (event) {
					removeItem(this.events, event);
				}
			}
		})
			.then(() => this.callUpdated('events', false))
			.then(() => this.updateTitle())
			.catch(this.handleError);
	}
	cleanupDeleteEvents(type: EventTypes) {
		const { events } = this.getEvent(type);

		if (!events.length)
			return;

		if (remove(events, e => e.deleted).length) {
			this.callUpdated('events', false);
			this.updateTitle();
		}
	}
	async removeEvents(type: EventTypes, olderThan: number) {
		const date = fromNow(-olderThan);
		const { events, name } = this.getEvent(type);
		const oldEvents = events.filter(e => e.updatedAt.getTime() < date.getTime());
		if (!oldEvents.length)
			return;

		const result = await customConfirm(this.modalService,`Are you sure you want to delete ${oldEvents.length} ${name} events.`);
		if (!result)
			return;

		return Promise.all(oldEvents.map(e => this.removeEvent(e._id)));
	}
	getEvent(type: EventTypes) {
		let events: NMMEvent[] = [];
		let name = '';
		switch (type) {
			case 'Mod-Other':
				events = this.modEvents['Mod-Other'];
				name = 'Other';
				break;
			case 'Mod-Report':
				events = this.modEvents['Mod-Report'];
				name = 'Report';
				break;
			case 'audit-log':
				events = this.auditLog.events;
				name = 'AuditLog';
				break;
			default:
				events = this.events;
				name = 'Server';
				break;
		}
		return { name, events };
	}

	async getAuditLog(date?: string) {
		const dateString = date || moment().toISOString();
		const dataRaw = await this.checkError(this.server.getAuditLog(dateString));
		const entries = Object.entries(dataRaw || {});
		const events: Partial<NMMEvent>[] = [];
		let event: Partial<NMMEvent> = {};

		for (const [id, entry] of entries) {
			const dataSplit = entry.split('\n');
			for (const value of dataSplit) {
				if (value.startsWith('Action:')) {
					event.message = value.substr(7).trim();
				} else if (value.startsWith('Time:')) {
					const val = value.substr(5).trim();
					event.createdAt = new Date(val);
					event.updatedAt = new Date(val);
				} else if (value.startsWith('Executer:')) {
					event.sourceAccount = value.substr(9).trim();
				} else if (value.startsWith('Account:')) {
					event.account = value.substr(8).trim();
				} else if (value.startsWith('Pony:')) {
					event.pony = value.substr(5).trim();
				} else if (value.startsWith('OriginInfo:')) {
					const country = value.substr(11).trim();
					if (country) {
						const p = country.split('|');
						const date = p[2].trim();
						event.origin = {ip: p[0].trim(), country: p[1].trim(), last: date ? new Date(date) : undefined };
					}
				} else if (value.startsWith('Description:')) {
					event.desc = value.substr(12).trim().replace(/\\n/g, '\n');
					event.descHTML = this.sanitizer.bypassSecurityTrustHtml(formatEventDesc(event.desc));
				} else {
					if (JSON.stringify(event) !== '{}') {
						event.server = id;
						events.push(event);
						event = {};
					}
				}
			}
		}
		this.auditLog.lastLoaded = moment().toDate();
		this.auditLog.loadedDate = moment(date).toDate();
		this.auditLog.events = events.sort((a, b) => {
			const dateFirst = (a.createdAt && a.createdAt.getTime()) || 0;
			const dateSecond = (b.createdAt && b.createdAt.getTime()) || 0;
			return dateFirst < dateSecond ? 1 : -1;
		}) as NMMEvent[];
		return events;
	}
	// state
	updateSettings(settings: Partial<Settings>) {
		return this.server.updateSettings(settings)
			.then(() => this.updateState())
			.catch(this.handleError);
	}
	updateGameServerSettings(serverId: string, settings: Partial<GameServerSettings>) {
		return this.server.updateGameServerSettings(serverId, settings)
			.then(() => this.updateState())
			.catch(this.handleError);
	}
	report(accountId: string, reason: string) {
		return this.checkError(this.server.report(accountId, reason));
	}
	action(action: string, accountId: string) {
		return this.checkError(this.server.action(action, accountId));
	}
	kick(accountId: string, reason: string) {
		return this.checkError(this.server.kick(accountId, reason));
	}
	kickAll(serverId: string) {
		return this.server.kickAll(serverId)
			.then(() => this.updateState())
			.catch(this.handleError);
	}
	getChat(search: ChatLogSearchQuery, caseInsensitive = false) {
		search.date = search.date || (new Date()).toISOString();
		return search ? this.server.getChat(search, caseInsensitive) : Promise.resolve('');
	}
	getChatForAccounts(accountIds: string[], search: ChatLogSearchQuery) {
		search.date = search.date || moment(search.date).toISOString();
		return accountIds.length ? this.server.getChatForAccounts(accountIds, search) : Promise.resolve('');
	}
	searchFormattedChat(search: ChatLogSearchQuery) {
		return this.formatChat(this.getChat(search, true));
	}
	accountsFormattedChat(accountIds: string[], search: ChatLogSearchQuery) {
		return this.formatChat(this.getChatForAccounts(accountIds, search));
	}
	private formatChat(promise: Promise<string>) {
		return this.checkError(promise)
			.then(chat => chat === undefined ? 'ERROR' : chat)
			.then(raw => ({ raw, html: formatChat(raw) }));
	}
	fetchServerStats(serverId: string) {
		return this.checkError(this.server.fetchServerStats(serverId));
	}
	fetchServerStatsTable(serverId: string, stats: Stats) {
		return this.checkError(this.server.fetchServerStatsTable(serverId, stats));
	}
	notifyUpdate(server: string) {
		return this.server.notifyUpdate(server)
			.then(() => this.updateState())
			.catch(this.handleError);
	}
	shutdownServers(server: string) {
		return this.server.shutdownServers(server)
			.then(() => this.updateState())
			.catch(this.handleError);
	}
	resetUpdating(server: string) {
		return this.server.resetUpdating(server)
			.then(() => this.updateState())
			.catch(this.handleError);
	}
	// other
	getTimings(server: string) {
		return this.server.getTimings(server)
			.catch(this.handleError);
	}
	resetSupporter(accountId: string) {
		return this.server.resetSupporter(accountId)
			.catch(this.handleError);
	}
	setTimingEnabled(server: string, isEnabled: boolean) {
		return this.server.setTimingEnabled(server, isEnabled)
			.catch(this.handleError);
	}
	getWorldPerfStats(server: string) {
		return this.server.getWorldPerfStats(server)
			.catch(this.handleError);
	}
	getAdminStats() {
		return this.server.getAdminStats()
			.catch(this.handleError);
	}
	resetAdminStats() {
		return this.server.resetAdminStats()
			.catch(this.handleError);
	}
	teleportTo(accountId: string) {
		return this.server.teleportTo(accountId, false)
			.catch(this.handleError);
	}
	teleportThem(accountId: string) {
		return this.server.teleportTo(accountId, true)
			.catch(this.handleError);
	}
	async loadAndInitSpriteSheets() {
		return new Promise<void>(resolve => {
			if (initializedSprites) {
				resolve();
			}
			loadAndInitSpriteSheets().then(() => {
				initializedSprites = true;
				resolve();
			});
		});
	}
	get allEvents() {
		return [
			...this.events,
			...this.modEvents['Mod-Report'],
			...this.modEvents['Mod-Other'],
		];
	}
	// helpers
	get isLowDiskSpace() {
		return parseInt(this.state.status.diskSpace || '0', 10) > 95;
	}
	get isLowMemory() {
		return parseInt(this.state.status.memoryUsage || '0', 10) > 90;
	}
	get isCpuUsageHeigh() {
		return parseInt(this.state.status.cpuUsage || '0', 10) > 90;
	}
	get isOldCertificate() {
		const date = this.state.status.certificateExpiration;
		return date && (new Date(date)).getTime() < fromNow(7 * DAY).getTime();
	}
	private requestState() {
		return this.socket.isConnected ? this.server.getState().then(s => this.readState(s)) : Promise.resolve();
	}
	private readState(state: AdminState) {
		merge(this.state, state);
		this.initialized = true;
		this.resolveState();
		this.updateTitle();
	}
	private updateStateTimeout: any;
	private updateState(): void {
		if (!this.running)
			return;

		clearTimeout(this.updateStateTimeout);

		this.requestState()
			.catch((e: Error) => console.error(e.stack))
			.then(() => {
				this.updateStateTimeout = setTimeout(() => this.updateState(), 1000);
			});
	}
	private callUpdated(list: string, added: boolean) {
		if (this.updated) {
			this.updated(list, added);
		}
	}
	updateTitle() {
		const ponies = this.state.gameServers.reduce((sum, s) => sum + s.online, 0);
		const modEvents = flatten([this.modEvents['Mod-Report'], this.modEvents['Mod-Other']]);
		const prefix = this._isModTab ? '[M]' : '[A]';
		let count = 0;
		let inred = 0;
		if (this._isModTab) {
			count = modEvents.reduce((sum, e) => sum + (e.deleted ? 0 : 1), 0);
			inred = modEvents.reduce((sum, e) => sum + ((!e.deleted && e.count > 9) ? 1 : 0), 0);
		} else {
			count = this.events.reduce((sum, e) => sum + (e.deleted ? 0 : 1), 0);
			inred = this.events.reduce((sum, e) => sum + ((!e.deleted && e.count > 9) ? 1 : 0), 0);
		}

		const flag = this._isModTab ? 0 : this.isLowDiskSpace || this.isCpuUsageHeigh || this.isLowMemory || this.isOldCertificate;
		const title = `${prefix} ${ponies} | ${count}${repeat('!', clamp(inred, 0, 16))}${flag ? ' 🚩' : ''}${!this.connected ? ' ⚠' : ''} | Ashes Town`;
		if (document.title !== title) {
			document.title = title;
		}
	}
	private notify(title: string, body: string) {
		if (this.canSendNotifications && notification.permission === 'granted' && this.loaded && document.visibilityState === 'hidden') {
			const n = new notification(title, {
				body: body || '',
				icon: getUrl('images/logo-120.png'),
			});

			n.onclick = () => {
				window.focus();
				n.close();
			};

			n.onshow = () => {
				setTimeout(() => n.close(), 4000);
			};
		}
	}
	private manuallyAddToCollection(added: NMMEvent[], all: NMMEvent[]) {
		added = reReferenceAndUpdateNMMEvent(all, added);
		all = reReferenceAndUpdateNMMEvent(this.allEvents, all);
		added = reReferenceAndUpdateNMMEvent(this.allEvents, added);
		// for (const event of all) {
		// 	if (!(this.liveCollectionOptions.ignore && this.liveCollectionOptions.ignore(event))) {
		// 		this.liveEvents.push(event);
		// 	}
		// }
		this.liveCollectionOptions.onUpdated!(added, all);
	}


	private findAndDeleteEvent(events: NMMEvent[], event: NMMEvent) {
		const foundEvent = events.find(e => e._id === event._id);
		if (foundEvent) {
			removeItem(events, foundEvent);
			this.callUpdated('events', false);
		}
	}
	clearEvents() {
		this.events.length = 0;
		this.modEvents['Mod-Other'].length = 0;
		this.modEvents['Mod-Report'].length = 0;
	}
	get modTab() {
		return this._isModTab;
	}
}

function decodeDate(value: number | undefined, base: string | undefined): Date {
	if (value == null || base == null) {
		return new Date(0);
	} else {
		const d = new Date(base);
		d.setTime(d.getTime() + value);
		return d;
	}
}

export function decodeEvent(values: any[], base: BaseValues): NMMEvent {
	return {
		_id: values[0],
		updatedAt: decodeDate(values[1], base.updatedAt!),
		createdAt: decodeDate(values[2], base.createdAt!),
		type: values[3],
		server: values[4],
		message: values[5],
		desc: values[6],
		count: values[7] | 0,
		origin: values[8],
		account: values[9],
		pony: values[10],
		sourceAccount: values[11],
	};
}
