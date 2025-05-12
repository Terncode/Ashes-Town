import { isNight } from '../../common/timeUtils';
import { Controller, ServerEntity, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import { timingStart, timingEnd } from '../timing';
import { updateLights } from '../controllerUtils';
import { hasFlag, pushUniq, removeItem } from '../../common/utils';
import { EntityFlags } from '../../common/interfaces/interfaces';

export interface LightControllerConfig {
	id: string;
}

export class LightController extends Controller {
	name = 'light-controller';
	private lights: ServerEntity[] = [];
	constructor(private world: World, private map: ServerMap) {
		super();
	}
	static deserialize(value: string, world: World): LightController {
		const data = JSON.parse(value) as LightControllerConfig;
		const map = world.maps.find(e => e.id === data.id);
		if (map) {
			return new LightController(world, map);
		} else {
			throw new Error(`Map does not exist ${data.id}`);
		}
	}
	serialize(): string {
		return JSON.stringify({ id: this.map.id } as LightControllerConfig);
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
