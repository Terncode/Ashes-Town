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
			if (entity.data) {
				serializer._onDestroy?.(entity.data.data, entity, world);
			}
			entity.data = data;
			serializer._onCreate?.(data.data, entity, world);
			return true;
		} else {
			entity.data = data;
		}
	}
	return false;
}
