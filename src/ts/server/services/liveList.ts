import { Model } from 'mongoose';
import { removeItem, maxDate } from '../../common/utils';
import { logger as defaultLogger } from '../logger';
import { CustomDocument } from '../../common/interfaces/dbInterfaces';
import { dbCatch, iterate } from '../db';
import { OptimizedCache, PromiseQueue } from '../../common/utilClasses';
import { DAY, MINUTE } from '../../common/constants';

const tickInterval = 1000;

type Listener = (id: string, item: any) => void;

export interface LiveListConfig<T> {
	fields: (keyof T)[];
	noStore?: boolean;
	ignore?: (item: T) => boolean | Promise<boolean>;
	clean: (item: T) => Partial<T>; // clean before sending to client
	fix?: (item: T) => void; // fix after getting from DB
	onSubscribeToMissing?: (id: string) => T;
	// events
	onAdd?: (item: T) => void;
	onUpdate?: (oldItem: T, newItem: T) => void;
	onDelete?: (item: T) => void;
	onDeleteUncached?: (id: string) => void;
	onFinished?: () => void;
	onAddedOrUpdated?: () => void;
	onUncache?: (item: T) => void;
}

function fixDocumentId<T extends CustomDocument>(item: T) {
	item._id = item._id.toString();
	return item;
}

type FetchNext<T> = (id: string, fieldsString: string) => Promise<T> | Promise<undefined> | Promise<null>;
export class LiveList<T extends CustomDocument> {
	private cache: OptimizedCache<T, string>;

	private listeners = new Map<string, Listener[]>();
	private timestamp = new Date(Date.now() - (DAY * 3));
	private finished = false;
	private running = false;
	private timeout: any;
	private fieldsString: string;
	private fetchNext: FetchNext<T>;
	private promiseQueue = new PromiseQueue<T>();
	constructor(
		private model: Model<any>,
		private config: LiveListConfig<T>,
		private getId = (item: T) => item._id,
		private logger = defaultLogger,
		fetchNext?: FetchNext<T>,
	) {
		this.cache = new OptimizedCache<T, string>(this.getId, MINUTE * 5, this.config.onUncache);
		this.fieldsString = config.fields.join(' ');
		if (BETA) {
			(global as any).liveList ||= [];
			(global as any).liveList.push(this);
		}
		this.fetchNext = fetchNext || (async (id: string) => {
			return await this.promiseQueue.enqueue(id, () => this.model.findById(id, this.fieldsString).lean().exec() as any);
		});
	}
	get loaded() {
		return this.finished;
	}
	start() {
		if (this.config.noStore) {
			this.timestamp = new Date();
		}

		this.running = true;
		this.tick();
	}
	stop() {
		this.running = false;
		clearTimeout(this.timeout);
	}
	getFromCache(id: string) {
		return this.cache.get(id);
	}
	lock(id: string) {
		this.cache.lock(id);
	}
	unlock(id: string) {
		this.cache.unlock(id);
	}
	suggestCacheRemove(id: string) {
		this.cache.removeIfInvalid(id);
	}
	async get(id: string): Promise<T | undefined> {
		const object = this.getFromCache(id);
		if (object) {
			return object;
		} else {
			const found = await this.fetchNext(id, this.fieldsString);
			if (found) {
				this.onUpdate(found, false);
			}
			return this.getFromCache(id);
		}
	}
	async for(id: string | undefined, callback: (item: T) => void) {
		const item = id ? await this.get(id) : undefined;
		item && callback(item);
	}
	add(item: T) {
		const id = this.getId(item);
		this.cache.add(item);

		if (this.config.onAdd) {
			this.config.onAdd(item);
		}

		this.trigger(id, item);
		return item;
	}
	// NOTE: only _id
	async remove(id: string) {
		await this.model.deleteOne({ _id: id }).exec();
		this.removed(id);
	}
	removed(id: string) {
		const item = this.getFromCache(id);

		if (item) {
			this.trigger(id, undefined);
			this.cache.remove(id);
			this.config.onDelete && this.config.onDelete(item);
		} else if (this.config.onDeleteUncached) {
			this.config.onDeleteUncached(id);
		}
	}
	forEachCached(callback: (item: T) => void) {
		this.cache.items.forEach(({ item }) => callback(item));
	}
	discard(id: string) {
		const item = this.getFromCache(id);

		if (item) {
			this.cache.remove(id);
		}
	}
	trigger(id: string, item: T | undefined) {
		const listeners = this.listeners.get(id);

		if (listeners) {
			const cleaned = item ? this.config.clean(item) : item;
			listeners.forEach(listener => listener(id, cleaned as any));
		}
	}
	async subscribe(id: string, listener: Listener) {
		const listeners = this.listeners.get(id) || [];
		listeners.push(listener);
		this.listeners.set(id, listeners);

		let item: T | undefined;

		try {
			item = await this.get(id);
		} catch (e) {
			this.removeListener(id, listener);
			throw e;
		}

		if (item) {
			listener(id, this.config.clean(item));
			this.cache.lock(id);
		} else if (this.config.onSubscribeToMissing) {
			this.add(this.config.onSubscribeToMissing(id));
		}

		return {
			unsubscribe: () => {
				this.removeListener(id, listener);
				if (item) {
					this.cache.unlock(id);
				}
			}
		};
	}
	private removeListener(id: string, listener: Listener) {
		const listeners = this.listeners.get(id) || [];
		removeItem(listeners, listener);

		if (listeners.length === 0) {
			this.listeners.delete(id);
		}
	}
	hasSubscriptions(id: string) {
		return !!this.listeners.get(id);
	}
	async tick() {
		if (this.running) {
			clearTimeout(this.timeout);

			try {
				await this.update();
			} catch (e) {
				this.logger.error(e);
			} finally {
				this.timeout = setTimeout(() => this.tick(), tickInterval);
			}
		}
	}
	async fetch(search: any): Promise<T[]> {
		const items = await this.model.find(search, this.fieldsString).lean().exec();
		for (const item of items) {
			if (!this.getFromCache(item._id as string)) {
				this.onUpdate(item, false);
			}
		}
		return items;
	}
	async update() {
		await this.internalUpdate({ updatedAt: { $gt: this.timestamp } }, false);
	}
	onUpdate(update: any, fetching: boolean, onAdded?: () => void) {
		const applyUpdate = this.config.onUpdate || Object.assign;
		try {
			fixDocumentId(update);

			if (this.config.fix) {
				this.config.fix(update);
			}

			if (!fetching) {
				this.timestamp = maxDate(this.timestamp, update.updatedAt)!;
			}

			const doc = this.getFromCache(this.getId(update));

			if (doc !== undefined) {
				applyUpdate(doc, update);
				const id = this.getId(doc);
				this.cache.replace(id, update);
				this.trigger(id, update);
			} else if (fetching || !(this.config.ignore && Promise.resolve(this.config.ignore(update)))) {
				this.add(update);
			}
			onAdded?.();
		} catch (e) {
			dbCatch()(e);
		}
	}

	private async internalUpdate(search: any, fetching: boolean,) {
		const query = this.model.find(search, this.fieldsString);
		let addedOrUpdated = false;
		await iterate(query.lean(), update => this.onUpdate(update, fetching, () => addedOrUpdated = true));

		if (addedOrUpdated && this.config.onAddedOrUpdated) {
			this.config.onAddedOrUpdated();
		}

		if (!this.finished) {
			this.finished = true;
			this.config.onFinished && this.config.onFinished();
		}
	}
}
