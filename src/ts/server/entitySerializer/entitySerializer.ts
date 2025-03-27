import { ServerEntity } from '../serverInterfaces';
import { World } from '../world';

const serializeMap = new Map<string, RegisterSerializer<any>>();

type OnEntitySerializeEvent<T> = (data: Partial<T>, entity: ServerEntity, world: World) => void
export class RegisterSerializer<T> {
	_onCreate?: OnEntitySerializeEvent<T>;
	_onDestroy?: OnEntitySerializeEvent<T>;

	private constructor(private id: string) {}

	static register<T>(id: string) {
		return new RegisterSerializer<T>(id);
	}

	onCreate(onCreate: OnEntitySerializeEvent<T>) {
		this._onCreate = onCreate;
		return this;
	}
	onDestroy(onDestroy: OnEntitySerializeEvent<T>) {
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
