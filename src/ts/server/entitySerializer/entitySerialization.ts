import { ObjectData } from '../../common/interfaces/interfaces';
import { ServerEntity } from '../serverInterfaces';
import { World } from '../world';
import { getSerializer } from './entitySerializer';
import './serializers';

export function entitySerialization(
	entity: ServerEntity, world: World, data: ObjectData<any> | undefined
) {

	if (data) {
		const serializer = getSerializer(data?.type);
		if (serializer) {
			const context = serializer.context.get(entity.id);
			if (entity.data) {
				serializer._onDestroy?.(entity.data.data, entity, world, context);
			}
			serializer.context.delete(entity.id);
			entity.data = data;
			let newContext = { data: null };
			serializer._onCreate?.(data.data, entity, world, newContext);
			serializer.context.set(entity.id, newContext);
			return true;
		} else {
			entity.data = data;
		}
	}
	return false;
}
