import {
	SerializableTriggerData, SerializableStableDoor, TriggerType
} from '../../common/editorInterfaces';
import { toWorldX, toWorldY } from '../../common/positionUtils';
import { rect } from '../../common/rect';
import { UpdateController } from '../controllers';
import { createStableDoor2 } from '../maps/utils/mapUtils';
import { teleportTo } from '../playerUtils';
import { goToMapByCords } from '../world';
import { RegisterSerializer } from './entitySerializer';

RegisterSerializer.register<SerializableTriggerData>('trigger')
	.onCreate((data, serverEntity, world) => {

		const x = toWorldX(data.bounds?.x || 1);
		const y = toWorldY(data.bounds?.y || 1);
		const w = toWorldX(data.bounds?.w || 1);
		const h = toWorldY(data.bounds?.h || 1);
		const bounds = rect(x, y, w, h);
		serverEntity.bounds.triggerBounds = bounds;
		serverEntity.triggerTall = data.tall;
		serverEntity.options ||= {};
		serverEntity.options.overrideBounds ||= {};
		serverEntity.options.overrideBounds.triggerBounds = data.bounds;

		switch (data.type) {
			case TriggerType.Goto:
				const r = rect(data.x || 0, data.y || 0, 1, 1);
				serverEntity.trigger = (_, client) => {
					const map = world.maps.find(e => e.id === (data.map || 'main') && !e.instance);
					if (map) {
						goToMapByCords(world, map, client, r);
					}
				};

				break;
			case TriggerType.Teleport: {
				serverEntity.trigger = (_, client) => teleportTo(client, data.x || 0, data.y || 0);
				break;
			}

			default:
				break;
		}
	}).onDestroy((_,entity) => {
		if (entity.options?.overrideBounds) {
			entity.options.overrideBounds = undefined;
		}
		entity.trigger = undefined;
	}).build();

RegisterSerializer.register<SerializableStableDoor, {remove: () => void}>('stableDoor')
	.onCreate((data, entity, world, context) => {
		context.data?.remove();
		context.data = null;
		const map = world.maps.find(m => m.__regions.some(r => r.entities.includes(entity)));

		if (map) {
			const updateController = map.controllers.find(e => e instanceof UpdateController) as UpdateController;
			const remove = createStableDoor2(entity, data.type ?? '', world, map);
			context.data = {
				remove: () => {
					remove();
					updateController?.removeEntity(entity);
				},
			};
			updateController?.addEntity(entity);
		} else {
			console.log('map does not exists');
		}
	}).onDestroy((_, __, ___, context) => {
		context.data?.remove();
		context.data = null;
	}).build();
