import { pushUniq, removeItem } from '../../common/utils';
import { Controller, ServerEntity, ServerMap } from '../serverInterfaces';
import { timingStart, timingEnd } from '../timing';

export class UpdateController implements Controller {
	private updatables: ServerEntity[] = [];
	constructor(private map: ServerMap) {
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
