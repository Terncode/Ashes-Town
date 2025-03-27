import { TriggerData, TriggerType } from '../../common/editorInterfaces';
import { toWorldX, toWorldY } from '../../common/positionUtils';
import { rect } from '../../common/rect';
import { teleportTo } from '../playerUtils';
import { goToMapByCords } from '../world';
import { RegisterSerializer } from './entitySerializer';

RegisterSerializer.register<TriggerData>('trigger')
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

