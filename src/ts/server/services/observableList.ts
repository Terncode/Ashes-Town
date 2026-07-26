import { removeItem } from '../../common/utils';
import { ListListener, IObservableList } from '../../common/interfaces/adminInterfaces';
import { pushOrdered } from '../../common/admin/adminUtils';

export class ObservableList<T, V> implements IObservableList<T, V> {
	private listeners: ListListener<V>[] = [];
	constructor(private list: T[], private map: (item: T) => V) {
	}
	hasSubscribers() {
		return this.listeners.length > 0;
	}
	trigger() {
		if (this.listeners.length) {
			const items = this.list.map(this.map);

			for (const listener of this.listeners) {
				listener(items);
			}
		}
	}
	push(item: T) {
		this.list.push(item);
		this.trigger();
	}
	pushOrdered(item: T, compare: (a: T, b: T) => number) {
		pushOrdered(this.list, item, compare);
		this.trigger();
	}
	upsertOrdered(item: T, compare: (a: T, b: T) => number, isSame: (item: T) => boolean) {
		const index = this.list.findIndex(isSame);

		if (index !== -1) {
			this.list.splice(index, 1);
		}

		this.pushOrdered(item, compare);
	}
	remove(item: T) {
		const removed = removeItem(this.list, item);
		this.trigger();
		return removed;
	}
	removeWhere(isSame: (item: T) => boolean) {
		const item = this.list.find(isSame);
		return item !== undefined && this.remove(item);
	}
	replace(list: T[]) {
		this.list = list;
		this.trigger();
	}
	subscribe(listener: ListListener<V>) {
		this.listeners.push(listener);
		this.trigger();

		return {
			unsubscribe: () => {
				removeItem(this.listeners, listener);
			}
		};
	}
}
