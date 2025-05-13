import { ServerEntity } from '../serverInterfaces';
import { World } from '../world';

const serializeMap = new Map<string, RegisterSerializer<any, any>>();

type OnEntitySerializeEvent<T, C> = (data: Partial<T>, entity: ServerEntity, world: World, context: { data: C | null }) => void
export class RegisterSerializer<T, C = null> {
	_onCreate?: OnEntitySerializeEvent<T, C>;
	_onDestroy?: OnEntitySerializeEvent<T, C>;
	public context = new Map<number, C>;
	private constructor(private id: string) {}

	static register<T, C = null>(id: string) {
		return new RegisterSerializer<T, C>(id);
	}

	onCreate(onCreate: OnEntitySerializeEvent<T, C>) {
		this._onCreate = onCreate;
		return this;
	}
	onDestroy(onDestroy: OnEntitySerializeEvent<T, C>) {
		this._onDestroy = onDestroy;
		return this;
	}
	build() {
		serializeMap.set(this.id, this);
	}
}

export function getSerializer(id: string) {
	return serializeMap.get(id);
}
