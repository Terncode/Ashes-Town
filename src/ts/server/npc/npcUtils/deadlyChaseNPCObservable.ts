import { stopMoving } from '../../entityUtils';
import { IClient, KillableServerEntity, NPC, ServerMap } from '../../serverInterfaces';

import { World } from '../../world';
import { ChaserBehavior, DeadlyChaseNPCCore, Spawnable } from './deadlyChaseNPCCore';


export interface IDeadlyChaseNPCObservable {
	onDeath?: () => void;
	onHurt?: (chaser?: KillableServerEntity) => void;
	onDespawn?: () => void;
}

export class DeadlyChaseNPCObservable extends DeadlyChaseNPCCore {
	private suspended = false;

	constructor(spawnable: Spawnable, serverMap: ServerMap, world: World, behavior: ChaserBehavior, private NPCObservable: IDeadlyChaseNPCObservable) {
		super(spawnable, serverMap, world, behavior);
	}
	protected onDeath(client?: IClient | undefined): void {
		super.onDeath(client);
		if (this.NPCObservable.onDeath) {
			this.NPCObservable.onDeath();
		}
	}

	protected onHurt(client?: IClient | undefined): void {
		super.onHurt(client);
		if (this.NPCObservable.onHurt) {
			this.NPCObservable.onHurt(this.entity);
		}
	}

	despawn(): void {
		super.despawn();
		if (this.NPCObservable.onDespawn) {
			this.NPCObservable.onDespawn();
		}
	}

	tick(delta: number, now: number) {
		if (!this.suspended) {
			super.tick(delta, now);
		}
	}

	suspend() {
		if (this.entity) {
			stopMoving(this.entity, Date.now());
		}
		this.suspended = true;
	}
	resume() {
		this.suspended = false;
	}

	get npc() {
		return this.entity! as unknown as NPC;
	}
}
