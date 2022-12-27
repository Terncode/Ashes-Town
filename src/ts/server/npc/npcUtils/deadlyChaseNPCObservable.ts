import { InventoryItem } from '../../../common/interfaces';
import { stopMoving } from '../../entityUtils';
import { IClient, KillableServerEntity, NPC, ServerMap } from '../../serverInterfaces';

import { World } from '../../world';
import { ChaserBehavior, DeadlyChaseNPCCore, DropItem, Spawnable } from './deadlyChaseNPCCore';


export interface IDeadlyChaseNPCObservable {
	onDeath?: () => void;
	onHurt?: (damage: number, client?: IClient | undefined, chaser?: KillableServerEntity) => void;
	onDespawn?: () => void;
	dropItemsOnDeath?: (x: number, y: number, client: IClient | undefined, items: DropItem[] | undefined, internalRandomizerArr: (() => InventoryItem)[] ) => void;
}

export class DeadlyChaseNPCObservable extends DeadlyChaseNPCCore {
	private suspended = false;

	constructor(spawnable: Spawnable, serverMap: ServerMap, world: World, behavior: ChaserBehavior, private NPCObservable: IDeadlyChaseNPCObservable) {
		super(spawnable, serverMap, world, behavior);
	}

	// override
	protected onDeath(client?: IClient | undefined): void {
		super.onDeath(client);
		if (this.NPCObservable.onDeath) {
			this.NPCObservable.onDeath();
		}
	}

	// override
	protected onHurt(damage: number, client?: IClient | undefined): void {
		super.onHurt(damage, client);
		if (this.NPCObservable.onHurt) {
			this.NPCObservable.onHurt(damage, client, this.entity);
		}
	}

	// override
	despawn(): void {
		super.despawn();
		if (this.NPCObservable.onDespawn) {
			this.NPCObservable.onDespawn();
		}
	}

	// override
	tick(delta: number, now: number) {
		if (!this.suspended) {
			super.tick(delta, now);
		}
	}

	// override
	protected dropItemsOnDeath(x: number, y: number, client?: IClient | undefined): void {
		if(this.NPCObservable.dropItemsOnDeath) {
			this.NPCObservable.dropItemsOnDeath(x, y, client, this.behavior.dropItems, this.generatedDropItems);
		} else {
			super.dropItemsOnDeath(x, y, client);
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
