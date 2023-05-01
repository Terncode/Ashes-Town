import { SECOND } from '../common/constants';
import { delay, isErrorAlike, pushUniq, removeItem } from '../common/utils';
import { random } from '../lodash';

type CallbackFunction<E> = (event: E, tagId: number, url: string, created: number) => void;
type CallbackFunctionPromise<E, R> = (event: E, tagId: number, url: string, created: number) => Promise<R>;

interface TabPayload<D> extends TabBaseData {
    data: D,
    type: string;
}

interface TabPayloadPromise<D> extends TabPayload<D>, TabBaseData {
    data: D,
    type: string;
	for?: number;
    promiseId: number;
}

interface PromiseResolveSerialized<D> {
    status: 'resolved';
    data: D
}

interface PromiseRejectSerialized {
    status: 'rejected';
    error: {
        message: string;
        stack?: string;
    }
}

interface TabBaseData {
	tabId: number;
	created: number;
    url: string;
}

interface PromiseTabResult<D> extends TabBaseData {
	data: D;
}

interface PromiseTabError extends TabBaseData {
	error: Error;
}


interface MultiplePromiseResponse<R> {
	results: PromiseTabResult<R>[];
	errors: PromiseTabError[];
}

type PromiseSerialized<D> = PromiseResolveSerialized<D> | PromiseRejectSerialized;

export interface Tab {
    id: number;
	created: number;
    registeredPromises: string[];
}

export class TabCommunicator {
    readonly PROMISE_TIMEOUT = SECOND * 2;
	private created = Date.now();
	readonly TAB_POLL = SECOND * 5;
    static readonly EVENTS = {
    	TAB_INIT: '_tab_init',
    	TAB_DESTROY: '_tab_destroy',
    	PROMISE_EVENT: '_promise_event',
    	PROMISE_ID: '_promise_id',
    	TAB_DISCOVER: '_discover_tabs',
    }
	private EVENTS = TabCommunicator.EVENTS;
    private readonly EVENTS_STRING = Object.values(this.EVENTS);
	private _destroyed = false;
    private _id = this.generateId();
    private _tabs: {[key: number]: Tab} = {};
	private _ready = false;
	private timeout?: NodeJS.Timeout;
    private channel?: BroadcastChannel;
    private listeners = new Map<string, CallbackFunction<any>[]>();
    private promiseListeners = new Map<string, CallbackFunctionPromise<any, any>>();
	private onReadyListeners: (() => void)[] = [];
	private _self: Tab = {
		id: this.id,
		created: this.created,
		registeredPromises: []
	}

	constructor (name: string) {
    	if (TabCommunicator.available) {
    		this.channel = new BroadcastChannel(name);
    		this.channel.addEventListener('message', async (event: MessageEvent<TabPayload<any> | TabPayloadPromise<any> | undefined>) => {
    			const eventData = this.getEventData(event.data);
    			if (eventData) {
    				const listeners = this.listeners.get(eventData.type);
    				const promiseEvent = eventData as TabPayloadPromise<any>;
    				if (this.isPromiseEvent(eventData)) {
						if (eventData.for && eventData.for !== this.id) {
							// not our message
							return;
						}
    					const promiseFunction = this.promiseListeners.get(promiseEvent.type);
						if (promiseFunction) {
    						try {
    							const data = await Promise.race([
    								delay(this.PROMISE_TIMEOUT).then(() => { throw new Error('Promise took to long to resolve'); }),
    								promiseFunction(promiseEvent.data, promiseEvent.tabId, promiseEvent.url, promiseEvent.created),
    							]);
								const returnable: PromiseResolveSerialized<any> = {
    								status: 'resolved', data
    							};
    							this.emitInternal(this.generatePromiseKey(promiseEvent.promiseId), returnable);
    						} catch (error) {
    							if (isErrorAlike(error)) {
    								const errorRes: PromiseRejectSerialized = {
    									status: 'rejected',
    									error: {
    										message: error.message,
    										stack: error.stack,
    									}
    								};
    								this.emitInternal(this.generatePromiseKey(promiseEvent.promiseId), errorRes);
    							} else {
    								const errorRes: PromiseRejectSerialized = {
    									status: 'rejected',
    									error: { message: 'Unknown error' }
    								};
    								this.emitInternal(this.generatePromiseKey(promiseEvent.promiseId), errorRes);
    							}
    						}
    					}
    				} else {
    					if (listeners) {
    						for (const listener of listeners) {
    							listener(eventData.data, eventData.tabId, eventData.url, eventData.created);
    						}
    					}
    				}
    			}
    		});
    		this.onPromise(this.EVENTS.TAB_DISCOVER, async () => {
    			return this.getTabGlobalPromiseListeners();
    		});
    		this.emitInternal(this.EVENTS.TAB_INIT, undefined);
    		this.on(this.EVENTS.TAB_INIT, (_, id, __, created) => {
    			this._tabs[id] = {
    				id,
					created,
    				registeredPromises: [],
    			};
    		});
    		this.on(this.EVENTS.TAB_DESTROY, (_, id) => {
    			delete this._tabs[id];
    		});

    		this.pollTabs().finally(() => {
				for (const listener of this.onReadyListeners) {
					listener();
				}
				this._ready = true;
				this.onReadyListeners.length = 0;
			});
    		window.addEventListener('beforeunload', () => {
    			this.destroy();
    		}, { once: true });
    	}
	}

	onReady(callback?: () => void) {
		if (this._ready) {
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

	private clearTimeout() {
    	if (this.timeout) {
    		clearInterval(this.timeout);
    		this.timeout = undefined;
    	}
	}

    private pollTabs = async () => {
    	this.clearTimeout();
    	await this.emitPromiseInternal<string[], undefined>(this.EVENTS.TAB_DISCOVER, undefined).then(data => {
    		for (const result of data.results) {
    			this._tabs[result.tabId] = {
    				id: result.tabId,
    				created: result.created,
    				registeredPromises: result.data
    			};
    		}
    	});
    	if (!this._destroyed) {
    		this.timeout = setTimeout(this.pollTabs, this.TAB_POLL);
    	}
    }

    destroy() {
    	this._destroyed = true;
    	this.clearTimeout();
    	this.emitInternal(this.EVENTS.TAB_DESTROY, undefined);
    	this.listeners.clear();
    	this.promiseListeners.clear();
    	if (this.channel) {
    		this.channel?.close();
    	}
    }

    on<T>(event: string, listener: CallbackFunction<T>) {
    	const listeners = this.listeners.get(event) || [];
    	pushUniq(listeners, listener);
    	this.listeners.set(event, listeners);
    }

    off<T>(event: string, listener: CallbackFunction<T>) {
    	const listeners = this.listeners.get(event) || [];
    	removeItem(listeners, listener);
    	if (listeners.length) {
    		this.listeners.set(event, listeners);
    	} else {
    		this.listeners.delete(event);
    	}
    }

    onPromise<T, R>(event: string, listener: CallbackFunctionPromise<T, R>) {
    	this.promiseListeners.set(event, listener);
    	this._self.registeredPromises = this.getTabGlobalPromiseListeners();
    }

    offPromise(event: string) {
    	this.promiseListeners.delete(event);
    }

    emitPromise<R, D>(event: string, data: D, timeout = this.PROMISE_TIMEOUT): Promise<MultiplePromiseResponse<R>> {
    	if (this.EVENTS_STRING.includes(event) || event.startsWith(this.EVENTS.PROMISE_ID)) {
    		throw new Error(`Cannot send messages with build-in event ${event}`);
    	}
    	return this.emitPromiseInternal(event, data, timeout);
    }

    async emitPromiseToTab<R, D>(event: string, tabId: number, data: D, timeout = this.PROMISE_TIMEOUT): Promise<R> {
    	if (this.EVENTS_STRING.includes(event) || event.startsWith(this.EVENTS.PROMISE_ID)) {
    		throw new Error(`Cannot send messages with build-in event ${event}`);
    	}
    	const results = await this.emitPromiseInternal<R, D>(event, data, timeout, tabId);

    	const error = results.errors[0];
    	if (error) {
    		throw error;
    	}
    	const receivedData = results.results[0];
    	if (receivedData) {
    		return receivedData.data;
    	} else {
    		throw new Error(`Tab did not respond`);
    	}
    }

    private async emitPromiseInternal<R, D>(event: string, data: D, timeout = this.PROMISE_TIMEOUT, tabId?: number): Promise<MultiplePromiseResponse<R>> {
    	const payload: TabPayloadPromise<D> = {
    		data,
    		for: tabId,
    		created: this.created,
    		promiseId: this.generateId(),
    		tabId: this.id,
    		type: event,
    		url: location.href
    	};
    	const eventKey = this.generatePromiseKey(payload.promiseId);
    	const returnable: MultiplePromiseResponse<R> = {
    		errors: [],
    		results: []
    	};
    	const callback = (event: PromiseSerialized<R>, tabId: number, url: string, created: number) => {
    		if (event.status === 'resolved') {
    			returnable.results.push({
    				tabId,url, created, data: event.data
    			});
    		} else {
    			const error = new Error(event.error.message);
    			error.stack = event.error.stack;
    			returnable.errors.push({
    				tabId,url, created, error
    			});
    		}
    	};
    	this.on(eventKey, callback);
    	if (this.channel) {
    		this.channel.postMessage(payload);
    	}
    	await delay(timeout);
    	this.off(eventKey, callback);
    	return returnable;
    }

    emit<T>(event: string, data: T): boolean {
    	if (this.EVENTS_STRING.includes(event) || event.startsWith(this.EVENTS.PROMISE_ID)) {
    		throw new Error(`Cannot send messages with build-in event ${event}`);
    	}
    	return this.emitInternal(event, data);
    }

    private emitInternal<T>(event: string, data: T): boolean {
    	if (this.channel) {
    		this.channel.postMessage({ type: event, data, tabId: this._id, url: location.href, created: this.created } as TabPayload<T>);
    		return true;
    	}
    	return false;
    }

    private getEventData<T>(data: any): TabPayload<T> | TabPayloadPromise<T> | undefined {
    	if (data && typeof data === 'object') {
    		const d = data as TabPayload<T> | TabPayloadPromise<T>;
    		if (typeof d.type === 'string') {
    			return d;
    		}
    	}
    	return undefined;
    }

    static get available() {
    	return 'BroadcastChannel' in window;
    }

    private generatePromiseKey(id: number) {
    	return `${this.EVENTS.PROMISE_ID}${id}`;
    }

    get id() {
    	return this._id;
    }

    private isPromiseEvent<T>(event: TabPayload<T> | TabPayloadPromise<T>): event is TabPayloadPromise<T> {
    	return 'promiseId' in event;
    }

    private generateId() {
    	//return Date.now();
    	return random(Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
    }

    private getTabGlobalPromiseListeners() {
    	return Array.from(this.promiseListeners).map(e => e[0]).filter(e => !this.EVENTS_STRING.includes(e) && !e.startsWith(this.EVENTS.PROMISE_ID));
    }

    get tabs() {
    	return Object.values(this._tabs);
    }

    get self() {
    	return this._self;
    }
}
