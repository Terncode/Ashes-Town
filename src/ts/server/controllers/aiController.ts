import { Controller } from '../serverInterfaces';
import { timingEnd, timingStart } from '../timing';
import { pushUniq, removeItem } from '../../common/utils';
import { SECOND } from '../../common/constants';

export interface AI {
	tick: (delta: number, now: number) => void,
	running: boolean;
	activate: () => void;
	deactivate: () => void;
}


export class AIcontroller implements Controller {
	private initialized = false;
	private AIs: AI[] = [];

	initialize() {
		if (this.initialized) {
			return;
		}
		setTimeout(() => {
			for (const ai of this.AIs) {
				ai.activate();
			}
			this.initialized = true;
		}, SECOND * 5); // We have to wait for map colliders to get initialized

		if (DEVELOPMENT) {
			console.log(`Active ${this.AIs.length} AI entities`);
		}
	}
	update(delta: number, now: number) {
		timingStart('AIcontroller.update()');

		for (let i = 0; i < this.AIs.length; i++) {
			if (this.AIs[i].running) {
				this.AIs[i].tick(delta, now);
			}
		}
		timingEnd();
	}
	add(ai: AI) {
		pushUniq(this.AIs, ai);
		if (this.initialized) {
			ai.activate();
		}
	}
	remove(ai: AI) {
		ai.deactivate();
		removeItem(this.AIs, ai);
	}
	destroy() {
		for (let i = 0; i < this.AIs.length; i++) {
			this.AIs[i].deactivate();
		}
		this.AIs = [];
	}
}
