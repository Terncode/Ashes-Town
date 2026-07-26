import { pushUniq, removeItem, shuffleSafe } from './utils';

export class FixLengthArray<I = any> {
	protected array: I[] = [];
	constructor(private _length: number, preFill?: I) {
		if (preFill !== undefined) {
			for (let i = 0; i < _length; i++) {
				this.push(preFill);
			}
		}
	}
	at(i: number) {
		return this.array[i];
	}
	push(...items: I[]) {
		this.array.push(...items);
		while (this.array.length > this._length) {
			this.array.shift();
		}

		return this.array.length - 1;
	}
	unshift(...items: I[]) {
		this.array.unshift(...items);
		while (this.array.length > this._length) {
			this.array.pop();
		}
		return this.array.length - 1;
	}
	index(i: number) {
		return this.array[i];
	}
	get length() {
		return this.array.length;
	}
	set length(value: number) {
		this.array.length = value;
	}
	setMaxLength(value: number) {
		this._length = value;
	}
}

export class DebugArray extends FixLengthArray<number> {
	private _max = 0;
	constructor(size: number, preFill = 0) {
		super(size, preFill);
	}

	getAvg(): number {
		return this.array.reduce((a, b) => a + b, 0) / this.length;
	}
	push(...items: number[]) {
		items.forEach(e => {
			if (this._max < e) {
				this._max = e;
			}
		});
		return super.push.apply(this, items);
	}
	resetMax() {
		this._max = Math.max.apply(null, this.array);
	}
	get max() {
		return this._max;
	}
}

export class SelfCleaningMap<K, V> extends Map<K, V> {
	private timeCleaners = new Map<K, NodeJS.Timeout>();

	constructor(private timeout: number, private onCleanup?: (key: K, value: V) => void) {
	  super();
	}

	set(key: K, value: V): this {
	  this.clearTimeout(key);
	  this.timeCleaners.set(
			key,
			setTimeout(() => {
		  const value = this.get(key);
		  super.delete(key);
		  this.timeCleaners.delete(key);
		  if (value !== undefined) {
					if (this.onCleanup) {
			  			this.onCleanup(key, value);
					}
		  		}
			}, this.timeout),
	  );
	  super.set(key, value);
	  return this;
	}
	delete(value: K): boolean {
	  this.clearTimeout(value);
	  return super.delete(value);
	}
	clear(): void {
	  this.timeCleaners.forEach((_, timeout) => {
			this.clearTimeout(timeout);
	  });
	  super.clear();
	}
	private clearTimeout(key: K) {
	  const timeout = this.timeCleaners.get(key);
	  if (timeout) {
			clearTimeout(timeout);
	  }
	  this.timeCleaners.delete(key);
	}
}


export class SelfCleaningSet<V> {
	private map = new Map<V, NodeJS.Timeout>();
	constructor(private time = 1000) {}

	add(value: V) {
		this.delete(value);
		this.map.set(value,setTimeout(() => {
			this.delete(value);
		}, this.time));
		return this;
	}

	has(value: V) {
		return !!this.map.has(value);
	}

	clear() {
		this.map.forEach((value) => {
			clearTimeout(value);
		});
		this.map.clear();
	}

	delete(value: V) {
		const timeout = this.map.get(value);
		if (timeout) {
			clearTimeout(timeout);
			this.map.delete(value);
		}
	}

	get size() {
		return this.map.size;
	}
}

export class DedupedQueue<Item = any> {
	private queue: Item[] = [];
	constructor(private isSame: (a: Item, b:Item) => boolean) {}

	private removeSame(item: Item) {
		const found = this.queue.filter(i => this.isSame(i, item));
		for (const obj of found) {
			removeItem(this.queue, obj);
		}
	}

	push(item: Item) {
		this.removeSame(item);
		this.queue.push(item);
	}

	unshift(item: Item) {
		this.removeSame(item);
		this.queue.unshift(item);
	}

	remove(item: Item){
		return removeItem(this.queue, item);
	}

	clear() {
		this.queue.length = 0;
	}

	pop() {
		return this.queue.pop();
	}

	shift() {
		return this.queue.shift();
	}

	get ref() {
		return this.queue;
	}

	get length() {
		return this.queue.length;
	}
}


export interface OptimizedCacheObject<T> {
	item: T;
	lastAccessed: number;
	access: number;
	lock: number;
}


// Cache that keep commonly used item in front of the array and less use at the back of the array
export class OptimizedCache<B = any, A = any> {
	private _items: OptimizedCacheObject<B>[] = [];
	private map = new Map<A, number>;

	private intervals: NodeJS.Timeout;
	constructor(private getId: (obj: B) => A, private objectLifetime: number, private unCncached?: (item: B) => void) {
		this.intervals = setInterval(this.clean, objectLifetime);
		//this.intervals = setInterval(this.optimize, optimizationTime);
	}

	destroy() {
		clearInterval(this.intervals);
	}

	get(identity: A, accessed = Date.now()) {
		const index = this.map.get(identity);
		if (index !== undefined) {
			const object = this._items[index]!;
			if (object) {
				object.lastAccessed = accessed;
				object.access++;
				this.swapIfNeeded(index);
				return object.item;
			}
		}
		return undefined;
	}
	lock(identity: A) {
		const index = this.map.get(identity);
		if (index !== undefined) {
			const object = this._items[index]!;
			if (object) {
				object.lock++;
				this.swapIfNeeded(index);
			}
		}
	}
	unlock(identity: A) {
		const index = this.map.get(identity);
		if (index !== undefined) {
			const object = this._items[index]!;
			if (object) {
				object.lock = Math.max(0, object.lock - 1);
				this.swapIfNeeded(index);
			}
		}
	}

	add(object: B, lastAccessed = Date.now()) {
		const id = this.getId(object);
		const exist = this.map.has(id);
		if (!exist) {
			const index = this._items.length;
			this._items.push({ item: object, lastAccessed, access: 0, lock: 0 });
			this.map.set(id, index);
		}
	}

	replace(identity: A, item: B) {
		const index = this.map.get(identity);
		if (index === undefined) {
			this.add(item);
			return;
		}
		const id = this.getId(item);
		this._items[index].item = item;
		if (id !== identity) {
			this.map.delete(identity);
			this.map.set(id, index);
		}
	}

	remove(identity: A) {
		const index = this.map.get(identity);
		if (index !== undefined) {
			this._remove(index);
		}
	}
	private _remove(index: number) {
		const object = this._items[index];
		const lastItem = this._items.pop()!;
		this.map.delete(this.getId(object.item));
		if (lastItem !== object) {
			this._items[index] = lastItem;
			this.map.set(this.getId(lastItem.item), index);
		}
	}
	removeIfInvalid(identity: A, now = Date.now()) {
		const index = this.map.get(identity)!;
		const item = this._items[index];
		if (item) {
			if (item.lock <= 0 && item.lastAccessed < now) {
				this._remove(index);
				this.unCncached?.(item.item);
			}
		}
	}
	private swapIfNeeded(index: number) {
		const a = this._items[index];
		const b = this._items[index - 1];
		if (a && b) {
			if (a.access > b.access) {
				this._items[index] = b;
				this._items[index - 1] = a;
				this.map.set(this.getId(a.item), index - 1);
				this.map.set(this.getId(b.item), index);
			}
		}
	}
	private clean = () => {
		const threshold = Date.now() - this.objectLifetime;

		for (let i = this._items.length - 1; i >= 0; i--) {
			const object = this._items[i];

			if (object && object.lock <= 0 && object.lastAccessed < threshold) {
				this._remove(i);
				this.unCncached?.(object.item);
			}
		}
	};

	get items(): Readonly<Readonly<OptimizedCacheObject<B>>[]> {
		return this._items;
	}
}

export class PromiseQueue<T> {
	private map = new Map<string, Promise<T>>();

	enqueue(id: string, fn: () => Promise<T>) {
		const existing = this.map.get(id);
		if (existing)
			return existing;

		const promise = new Promise<T>((resolve, reject) => {
			fn().then(data => {
				resolve(data);
			}).catch(error => {
				reject(error);
			}).finally(() => {
				this.map.delete(id);
			});
		});
		this.map.set(id, promise);
		return promise;
	}
}

export class ShuffleAvoidLastItem<T> {
	private lastItem?: T;
	private _next?: T;

	constructor(public ref: T[]) {
		if (!ref.length) throw new Error('Array cannot be empty');
	}

	get length() {
		return this.ref.length;
	}

	next(): T {
		if (this._next) {
			this.lastItem = this._next;
			this._next = undefined;
			return this.lastItem;
		}
		let shuffled = shuffleSafe(this.ref);

		if (this.lastItem) {
			let filtered = shuffled.filter(e => e !== this.lastItem);
			if (filtered.length) {
				shuffled = filtered;
			}
		}
		this.lastItem = shuffled[0];
		return this.lastItem;
	}

	setNext(obj: T) {
		this._next = obj;
	}

	get hasLast() {
		return !!this._next;
	}
}


export interface ResetObject<A extends Array<any>> {
	reset: (...any: A) => void
}

export class Pool<T extends ResetObject<A>, A extends Array<any>> {
	private freeObject: T[] = [];
	constructor(preallocate: number, private limit = false, private create: () => T) {
		for (let i = 0; i < preallocate; i++) {
			this.freeObject.push(create());
		}
	}

	get(...args: A): T | undefined {
		let object = this.freeObject.shift();
		if (!object && !this.limit) {
			object = this.create();
		}
		object?.reset(...args);
		return object;
	}
	free(object: T) {
		pushUniq(this.freeObject, object);
	}
}
