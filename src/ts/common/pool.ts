import { pushUniq } from './utils';

export abstract class Pool<T, A extends any[] = any[]> {
	constructor(private limit: number) {}
	private freeObject: T[] = [];
	protected reset(_object: T, _args: A) {}
	protected new(): T {
		throw new Error('Not implemented');
	}
	get(..._args: A) {
		const object = this.freeObject.shift() || this.new();
		this.reset(object, _args);
		return object;
	}
	free(object: T) {
		if (this.freeObject.length < this.limit) {
			pushUniq(this.freeObject, object);
		}
	}
}
