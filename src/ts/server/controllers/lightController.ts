import { isNight } from '../../common/timeUtils';
import { Controller, ServerEntity, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import { timingStart, timingEnd } from '../timing';
import { updateLights } from '../controllerUtils';
import { hasFlag, pushUniq, removeItem } from '../../common/utils';
import { EntityFlags } from '../../common/interfaces/interfaces';

export class LightController implements Controller {
	private lights: ServerEntity[] = [];
	constructor(private world: World, private map: ServerMap) {
	}
	initialize() {
		this.lights = [];

		for (const region of this.map.__regions) {
			for (const entity of region.entities) {
				if (hasFlag(entity.flags, EntityFlags.OnOff)) {
					entity.deLoad = () => removeItem(this.lights, entity);
					this.lights.push(entity);
				}
			}
		}
	}
	update() {
		timingStart('LightController.update()');
		timingEnd();
	}
	sparseUpdate() {
		timingStart('LightController.sparseUpdate()');
		updateLights(this.lights, isNight(this.world.time));
		timingEnd();
	}
	addLightEntity(entity: ServerEntity) {
		if (hasFlag(entity.flags, EntityFlags.OnOff)) {
			pushUniq(this.lights, entity);
		}
	}
	removeLightEntity(entity: ServerEntity) {
		removeItem(this.lights, entity);
	}

}
