import { Injectable } from '@angular/core';
import { TabCommunicator } from '../../client/tabCommunicator';
import { deserializeNMMEvent, serializeNMMEvent } from '../../common/admin/adminUtils';
import { NMMEvent } from '../../common/interfaces/dbInterfaces';
import { pushUniq, removeItem } from '../../common/utils';
import { AdminUserSettingsEnum } from '../admin/admin-user-settings/admin-user-settings';
import { StorageService } from './storageService';

type Type = 'unknown' | 'master' | 'dummy';
type TypeChangeFn = (type: Type) => void;

export interface NMMEventsUpdate<E> {
	added: E,
	all: E
}


@Injectable({ providedIn: 'root' })
export class AdminTabCommunicatorService {
	private readonly EVENTS = {
		QUERY_MASTER: 'query-master',
		PROMOTE_MASTER: 'promote-master',
		DEMOTE_MASTER: 'demote-master',
		FIND_MASTER: 'find-master',
		GET_EVENTS: 'get-events',
		EVENT_UPDATE: 'events-update',
		EVENT_DELETE: 'events-delete',
	};
	private tabCom?: TabCommunicator;
	private _type: Type = 'unknown';
	private masterTabId?: number;
	private typeChangeListeners: TypeChangeFn[] = [];
	private onReadyListeners: (() => void)[] = [];
	private _destroyed = false;
	constructor(storage: StorageService) {
		if (storage.getBoolean(AdminUserSettingsEnum.TabAwareness) && TabCommunicator.available) {
			this.init();
		}
	}

	private async init() {
		this.tabCom = new TabCommunicator('admin');
		await this.tabCom.onReady();
		this.tabCom.on(this.EVENTS.FIND_MASTER, () => {
			this.discoverMaster(false);
		});
		this.tabCom.on(this.EVENTS.PROMOTE_MASTER, (_, tabId) => {
			this.masterTabId = tabId;
		});
		this.tabCom.on(this.EVENTS.DEMOTE_MASTER, (_, tabId) => {
			if (this.masterTabId === tabId) {
				this.masterTabId = undefined;
			}
		});
		this.tabCom.on(TabCommunicator.EVENTS.TAB_DESTROY, (_, tabId) => {
			if (this.masterTabId === tabId) {
				this.masterTabId = undefined;
				this.discoverMaster(false);
			}
		});

		if (this.tabCom.tabs.length) {
			const data = await this.tabCom.emitPromise<any, any>(this.EVENTS.QUERY_MASTER, undefined);
			if (data.results.length === 1) {
				this.masterTabId = data.results[0].tabId;
				this.type = 'dummy';
			} else {
				this.discoverMaster(true);
			}
		} else {
			this.promoteSelfToMaster();
		}
	}

	destroy = () => {
		this._destroyed = true;
		if (this.tabCom) {
			this.tabCom.destroy();
		}
		this.tabCom = undefined;
		DEVELOPMENT && console.warn('tab communicator destroyed');
		this.type = 'unknown';
	};

	onReady(callback?: () => void) {
		if (this.ready) {
			if (callback) {
				callback();
			}
			return Promise.resolve();
		}
		if (callback) {
			pushUniq(this.onReadyListeners, callback);
		}
		return new Promise<void>(r => {
			this.onReadyListeners.push(r);
		});
	}

	get ready() {
		return this._type !== 'unknown' || !this.tabCom || this._destroyed;
	}

	onStateSwitch(callback: TypeChangeFn) {
		pushUniq(this.typeChangeListeners, callback);
	}

	offStateSwitch(callback: TypeChangeFn) {
		removeItem(this.typeChangeListeners, callback);
	}

	private promoteSelfToMaster() {
		if (this.type !== 'master') {
			this.type = 'master';
			this.tabCom!.onPromise(this.EVENTS.QUERY_MASTER, async () => {});
			this.tabCom!.emit<any>(this.EVENTS.PROMOTE_MASTER, undefined);
		}
	}

	private demoteSelfFromMaster() {
		const wasMaster = this.type === 'master';
		this.type = 'dummy';
		this.tabCom!.offPromise(this.EVENTS.QUERY_MASTER);
		if (wasMaster) {
			this.tabCom!.emit<any>(this.EVENTS.DEMOTE_MASTER, undefined);
		}
	}

	discoverMaster(chain: boolean) {
		const tabCom =this.tabCom!;
		const sortedTabs = [tabCom.self, ...tabCom.tabs].sort((a, b) => {
			if (a.created === b.created) {
				return a.id > b.id ? 1 : -1;
			}
			return a.created > b.created ? 1 : -1;
		});
		const shouldBeMasterTab = sortedTabs[0];
		if (!shouldBeMasterTab || shouldBeMasterTab.id === tabCom.self.id) {
			this.promoteSelfToMaster();
		} else {
			this.demoteSelfFromMaster();
			if (chain) {
				this.tabCom?.emit(this.EVENTS.FIND_MASTER, undefined);
			}
		}
	}

	get type() {
		return this._type;
	}

	set type(value: Type) {
		const prvValue = this._type;
		const diff = value !== prvValue;
		this._type = value;
		if (diff) {
			if (prvValue === 'unknown') {
				for (const fn of this.onReadyListeners) {
					fn();
				}
				this.onReadyListeners.length = 0;
			}
			for (const fn of this.typeChangeListeners) {
				fn(this._type);
			}
		}
	}

	async fetchEventsFromMaster(): Promise<NMMEvent[] | undefined> {
		await this.onReady();
		if (this.tabCom && this._type === 'dummy' && this.masterTabId) {
			const events = await this.tabCom.emitPromiseToTab<string[], any>(this.EVENTS.GET_EVENTS, this.masterTabId, undefined);
			if (events) {
				return events.map(deserializeNMMEvent);
			}
		}
		return undefined;
	}

	returnEvents(fn: (mod: boolean, tabId: number) => NMMEvent[]) {
		if (this.tabCom) {
			this.tabCom.onPromise(this.EVENTS.GET_EVENTS, async (_, tabId, url) => {
				if (this.type === 'master') {
					const urlObj = new URL(url);
					const mods = urlObj.pathname.split('/').filter(e => e)[1];
					const events = fn(mods === 'mods', tabId);
					return events.map(serializeNMMEvent);
				} else {
					return undefined;
				}
			});
		}
	}

	returnUpdated(callback: (event: NMMEventsUpdate<NMMEvent[]>) => void) {
		if (this.tabCom) {
			this.tabCom.on<NMMEventsUpdate<string[]>>(this.EVENTS.EVENT_UPDATE, (events) => {
				const added = events.added.map(deserializeNMMEvent);
				const all = events.all.map(deserializeNMMEvent);
				callback({ all, added });
			});
		}
	}

	onUpdated(added: NMMEvent[], all: NMMEvent[]) {
		if (this.tabCom && this.type === 'master') {
			const addedEvents = added.map(serializeNMMEvent);
			const allEvents = all.map(serializeNMMEvent);
			this.tabCom.emit(this.EVENTS.EVENT_UPDATE, { added: addedEvents, all: allEvents });
		}
	}

	returnDelete(callback: (event: NMMEvent) => void) {
		if (this.tabCom) {
			this.tabCom.on<string>(this.EVENTS.EVENT_DELETE, (event) => {
				callback(deserializeNMMEvent(event));
			});
		}
	}

	onDelete(event: NMMEvent) {
		if (this.tabCom) {
			const deletedEvent = serializeNMMEvent(event);
			this.tabCom.emit(this.EVENTS.EVENT_DELETE, deletedEvent);
		}
	}

	get active() {
		return this.tabCom;
	}
	get isMaster() {
		return this.type === 'master';
	}
	get isDummy() {
		return this.type === 'dummy';
	}
}
