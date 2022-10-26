import { Controller } from '../serverInterfaces';
import { timingEnd, timingStart } from '../timing';
import { pushUniq, removeItem } from '../../common/utils';

export interface AI {
	tick: (delta: number, now: number) => void,
	running: boolean;
	activate: () => void;
	deactivate: () => void;
}


export class AIcontroller implements Controller {
	private AIs: AI[] = [];

	initialize() {
		if (DEVELOPMENT) {
			console.log(`Active ${this.AIs.length} entities`);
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
		ai.activate();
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
