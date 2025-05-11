import { Controller, IClient, ServerMap } from '../serverInterfaces';
import { timingEnd, timingStart } from '../timing';
import { pushUniq, removeItem } from '../../common/utils';
import { MINUTE, SECOND } from '../../common/constants';
import { World } from '../world';

const updatePlayerCountRate = MINUTE;

export interface AI {
	tick: (delta: number, now: number) => void,
	running: boolean;
	activate: (clientCount: (serverMap: ServerMap) => number) => void;
	deactivate: () => void;
}


export class AIcontroller extends Controller {
	name = 'ai-controller';
	private initialized = false;
	private AIs: AI[] = [];
	private cache = new Map<ServerMap, number>();

	initialize() {
		if (this.initialized) {
			return;
		}
		setTimeout(() => {
			for (const ai of this.AIs) {
				ai.activate(this.getPlayerCountMap);
			}
			this.initialized = true;
		}, SECOND * 5); // We have to wait for map colliders to get initialized

		if (DEVELOPMENT) {
			console.log(`Active ${this.AIs.length} AI entities`);
		}
	}
	static deserialize(_value: string, _world: World): Controller {
		throw new AIcontroller();
	}
	serialize (): string {
		return '';
	}
	private getActualPlayerCount(map: ServerMap) {
		const clients = new Set<IClient>();
		for (const region of map.__regions) {
			for (const client of region.subClients) {
				clients.add(client);
			}
		}
		return clients.size;
	}
	private getPlayerCountMap = (map: ServerMap) => { // Caching client count due to map.clientCount still being broken
		let count = this.cache.get(map);
		if (count === undefined) {
			count = this.getActualPlayerCount(map);
			this.cache.set(map, count);
			setTimeout(() => {
				this.cache.delete(map);
			}, updatePlayerCountRate);
		}
		return count;
	};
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
			ai.activate(this.getPlayerCountMap);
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
