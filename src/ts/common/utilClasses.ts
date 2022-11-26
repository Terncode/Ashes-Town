import { removeItem } from './utils';

export class FixLengthArray<I = any> {
	protected array: I[] = [];
	constructor(private _length: number, preFill?: I) {
		if (preFill !== undefined) {
			for (let i = 0; i < _length; i++) {
				this.push(preFill);
			}
		}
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

export class SelfCleaningStringSet {
	private object: {[key: string]: NodeJS.Timeout} = {};
	constructor(private time = 1000) {}

	add(value: string) {
		this.delete(value);
		this.object[value] = setTimeout(() => {
			this.delete(value);
		}, this.time);

		return this;
	}

	has(value: string) {
		return !!this.object[value];
	}

	clear() {
		const keys = Object.keys(this.object);
		for (let i = 0; i < keys.length; i++) {
			clearTimeout(this.object[keys[i]]);
			delete this.object[keys[i]];
		}
	}

	delete(value: string) {
		if (this.object[value]) {
			clearTimeout(this.object[value]);
			delete this.object[value];
		}
	}

	get size() {
		return Object.keys(this.object).length;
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
