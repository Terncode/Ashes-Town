import { remove } from 'lodash';
import { Entity, CreateEntityMethod } from '../../common/interfaces/interfaces';
import { IClient, Controller, ServerEntity, ServerMap } from '../serverInterfaces';
import { World } from '../world';
import { timingEnd, timingStart } from '../timing';
import { canPlaceItem, canBePickedByPlayer, pushRemoveEntityToClient } from '../entityUtils';
import { removeItem, sample } from '../../common/utils';

export function randomPosition(map: ServerMap) {
	const x = Math.random() * map.width;
	const y = Math.random() * map.height;
	return { x, y };
}

export class CollectableController extends Controller {
	name = 'collectable-controller';
	private items: Entity[] = [];
	constructor(
		private world: World,
		private map: ServerMap,
		private ctors: CreateEntityMethod[],
		public limit: number,
		private pick: (client: IClient, entity: ServerEntity) => boolean,
		private check: (client: IClient) => boolean = () => true,
		private tries = 1,
		private position = randomPosition,
		private active = () => true,
		private scaleFactor? : number
	) {
		super();
	}
	static deserialize(_value: string, _world: World): CollectableController {
		throw new Error('Collectable controller not supported to be created from serialization');
	}
	serialize(): string {
		return '';
	}
	initialize() {
	}
	update() {
		timingStart('CollectableController.update()');
		if (this.active()) {
			let limit = this.limit;
			if (this.scaleFactor !== undefined) {
				const clientsOnMap = this.world.activeClients.clients.filter(c => c.map === this.map);
				limit = Math.floor(clientsOnMap.length * this.scaleFactor + this.limit);
			}
			for (let i = 0; i < this.tries; i++) {
				if (this.items.length < limit) {
					this.generateItem();
				}
			}
		}
		timingEnd();
	}
	private generateItem() {
		const { world, map } = this;
		const { x, y } = this.position(map);
		const ctor = sample(this.ctors)!;
		const entity = ctor(x, y) as ServerEntity;
		entity.deLoad = () => removeItem(this.items, entity);

		if (!entity.interactRange) {
			entity.interactRange = 1.5;
		}

		if (
			x > 0 && y > 0 && x < map.width && y < map.height && canPlaceItem(map, entity) && !canBePickedByPlayer(map, entity)
		) {
			entity.interact = this.interact;
			this.items.push(world.addEntity(entity, map));
		}
	}
	private interact = (entity: Entity, client: IClient) => {
		if (this.check(client)) {
			if (client.shadowed) {
				pushRemoveEntityToClient(client, entity);
			} else {
				const result = this.pick(client, entity);
				if (result) {
					remove(this.items, e => e === entity);
					this.world.removeEntity(entity, this.map);
					this.generateItem();
				}
			}
		}
	};
}
