import { pushUniq, removeItem } from '../../common/utils';
import { Controller, ServerEntity, ServerMap } from '../serverInterfaces';
import { timingStart, timingEnd } from '../timing';
import { World } from '../world';
import { findPublicMapForController, IMapConfig } from './controllerUtils';


export class UpdateController extends Controller {
	name = 'update-controller';
	private updatables: ServerEntity[] = [];
	constructor(private map: ServerMap) {
		super();
	}
	static deserialize(value: string, world: World): UpdateController {
		const data = JSON.parse(value) as IMapConfig;
		const map = findPublicMapForController(world, data);
		return new UpdateController(map);
	}
	serialize(): string {
		return JSON.stringify({ map: this.map.id } as IMapConfig);
	}
	initialize() {
		this.updatables = [];

		for (const region of this.map.__regions) {
			for (const entity of region.entities) {
				if (entity.serverUpdate) {
					this.updatables.push(entity);
				}
			}
		}
	}
	update(delta: number, now: number) {
		timingStart('UpdateController.update()');

		for (const entity of this.updatables) {
			entity.serverUpdate!(delta, now);
		}

		timingEnd();
	}
	removeEntity(entity: ServerEntity) {
		removeItem(this.updatables, entity);
	}
	addEntity(entity: ServerEntity) {
		pushUniq(this.updatables, entity);
	}
}
