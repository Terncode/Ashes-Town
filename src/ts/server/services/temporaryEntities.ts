import { HOUR, MINUTE, SECOND } from '../../common/constants';
import {
	createAnEntity, moveEntitiesTool, placeableFireEntitiesMap,
	placeEntitiesTool, removeEntitiesTool
} from '../../common/entities';
import { canPlaceFireEntity, getCampfireBoundary, isMoving } from '../../common/entities/entityUtils';
import { Entity, EntityState, MapFlags, RoleState } from '../../common/interfaces/interfaces';
import { mockPaletteManager } from '../../common/paletteManager';
import { empty, entityCRC, hasFlag, point, removeItemFast } from '../../common/utils';
import { saySystem } from '../chat';
import { findEntitiesAt } from '../entityUtils';
import {
	lCannotMoveFireEntity, lCannotPlaceFireEntity, lCannotPlaceWhileMoving, lYouNeedToWait
} from '../localization/langServerActions';
import { IClient, IClientService, ServerEntity, ServerMap } from '../serverInterfaces';
import { addMapEditCooldown, isMapEditCooled, moveEntity } from '../serverMap';

enum TimeoutType {
	Lifetime = 1,
	Half,
	Quick,
}

interface TempEntityTimeout {
	serverMap: ServerMap;
	entity: ServerEntity;
	created: number;
	timeout: {
		type: TimeoutType;
		ref: NodeJS.Timeout;
	};
}

interface TimeoutData {
	type: TimeoutType;
	ref: NodeJS.Timeout;
 }

export class TemporaryEntities implements IClientService {
	private clientTempEntities = new Map<string, TempEntityTimeout[]>;
	private readonly TIMEOUTS: {[ key in TimeoutType]: number} = {
		[TimeoutType.Lifetime]: HOUR * 3,
		[TimeoutType.Half]: MINUTE * 5,
		[TimeoutType.Quick]: SECOND * 15,
	};

	clientConnected(client: IClient) {
		this.rescheduleDeletion(client);
	}
	clientDisconnected(client: IClient) {
		this.rescheduleDeletion(client);
	}
	clientOnMapChange(client: IClient) {
		this.rescheduleDeletion(client);
	}
	private rescheduleDeletion(client: IClient) {
		const accountId = client.accountId;
		const timeouts = this.clientTempEntities.get(accountId);
		if (timeouts) {
			for (const ref of timeouts) {
				if (client.offline) {
					this.recreateTimeoutIfNeeded(client, ref, TimeoutType.Quick);
				} else {
					if (client.map === ref.serverMap) {
						this.recreateTimeoutIfNeeded(client, ref, TimeoutType.Lifetime);
					} else {
						this.recreateTimeoutIfNeeded(client, ref, TimeoutType.Half);
					}
				}
			}
		}
	}
	private recreateTimeoutIfNeeded(client: IClient, ref: TempEntityTimeout, expected: TimeoutType) {
		if (ref.timeout.type !== expected) {
			clearTimeout(ref.timeout.ref);
			ref.timeout = this.createTimeout(client, ref.entity, ref.created, expected);
		}
	}
	private createTimeout(client: IClient, entity: ServerEntity, creation: number, type: TimeoutType): TimeoutData  {
		let timeout = this.TIMEOUTS[type];
		if (type === TimeoutType.Lifetime) {
			const lifeTime = Date.now() - creation;
			timeout = timeout - lifeTime;
		}
		const ref = setTimeout(() => {
			this.disposeOneCampfire(client.accountId, entity);
		}, timeout);
		return { ref, type };
	}
	private checkIfValidOrDisplayError(client: IClient, now = Date.now()) {
		if (client.isSwitchingMap) {
			return false;
		}

		if (!hasFlag(client.map.flags, MapFlags.EditableEntitiesFire)) {
			saySystem(client, client.localization.get(lCannotPlaceFireEntity));
			return false;
		}

		if (isMapEditCooled(client, now)) {
			saySystem(client, client.localization.get(lYouNeedToWait));
			return false;
		}

		if (isMoving(client.pony)) {
			saySystem(client, client.localization.get(lCannotPlaceWhileMoving));
			return false;
		}
		return true;
	}
	placeFireEntity(client: IClient, type: number, x: number, y: number) {
		if (client.pony.options?.hold !== placeEntitiesTool.type) {
			return;
		}
		if (!placeableFireEntitiesMap.has(type)) {
			saySystem(client, client.localization.get(lCannotPlaceFireEntity));
			return;
		}
		const now = Date.now();
		if (!this.checkIfValidOrDisplayError(client, now)) {
			return;
		}

		const entityRaw = createAnEntity(type, 0, x, y, empty, mockPaletteManager, client.map.world);
		entityRaw.state |= EntityState.Editable;
		const bounds = getCampfireBoundary(entityRaw);
		const generator = findEntitiesAt(client.map, x, y, bounds, false);
		const accountId = client.accountId;
		if (canPlaceFireEntity(entityRaw, client.pony, bounds, client.map, () => generator.next().value)) {
			const entities = this.clientTempEntities.get(accountId) || [];
			for (const ref of [...entities]) {
				clearTimeout(ref.timeout.ref);
				ref.serverMap.world.removeEntity(ref.entity, ref.serverMap);
				removeItemFast(entities, ref);
			}
			entities.length = 0;
			const id = client.map.world.getNewEntityId();
			entityRaw.id = id;
			entityRaw.options = {
				ownershipCRC: entityCRC(id, entityRaw.type, accountId)
			};
			const entity = client.map.world.addEntity(entityRaw, client.map);

			entities.push({
				entity,
				serverMap: client.map,
				created: now,
				timeout: this.createTimeout(client, entity, now, TimeoutType.Lifetime)
			});
			this.clientTempEntities.set(accountId, entities);
			this.rescheduleDeletion(client);
			addMapEditCooldown(client, SECOND * 2, now);
		} else {
			saySystem(client, client.localization.get(lCannotPlaceFireEntity));
		}
	}
	removeFireEntity(client: IClient, entity: Entity) {
		if (client.pony.options?.hold === removeEntitiesTool.type && entity.options?.ownershipCRC) {
			const result = this.disposeOneCampfire(client.accountId, entity);
			if (client.mod > RoleState.Op && !result) {
				const obj = this.findObjectByEntity(entity);
				if (obj) {
					if (this.disposeOneCampfire(obj.accountId, entity)) {
						client.reporter.systemLog(`Removed fire entity from [${obj.accountId}]`);
					}
				}
			}
		}
	}
	moveFireEntity(client: IClient, entity: Entity, x: number, y: number) {
		if (client.pony.options?.hold === moveEntitiesTool.type && entity.options?.ownershipCRC) {
			const moved = this.handleMovement(client.accountId, client, entity, x, y);
			if (!moved && client.mod > RoleState.Op) {
				const obj = this.findObjectByEntity(entity);
				if (obj) {
					if (this.handleMovement(obj.accountId, client, entity, x, y)) {
						client.reporter.systemLog(`Moved fire entity from [${obj.accountId}]`);
					}
				}
			}
		}
	}
	removeAllFireEntity(client: IClient) {
		const entities = this.clientTempEntities.get(client.accountId);
		let i = 0;
		if (entities) {
			for (const { entity } of [...entities] ) {
				if (this.disposeOneCampfire(client.accountId, entity)) {
					i++;
				}
			}
		}
		return i;
	}
	disposeOneCampfire(accountId: string, entity: ServerEntity) {
		const arr = this.clientTempEntities.get(accountId);
		let result = false;
		if (arr) {
			const obj = arr.find(e => e.entity === entity);
			if (obj) {
				clearTimeout(obj.timeout.ref);
				obj.serverMap.world.removeEntity(obj.entity, obj.serverMap);
				removeItemFast(arr, obj);
				result = true;
			}

			if (!arr.length) {
				this.clientTempEntities.delete(accountId);
			}
		}
		return result;
	}
	private handleMovement(accountId: string, client: IClient, entity: Entity, x: number, y: number) {
		const entities = this.clientTempEntities.get(accountId);
		if (entities) {
			const campFire = entities.find(e => e.entity === entity);
			if (campFire && campFire.serverMap === client.map) {
				const bounds = getCampfireBoundary(campFire.entity);
				const generator = findEntitiesAt(campFire.serverMap, x, y, bounds, false);
				if (canPlaceFireEntity(point(x, y), client.pony, bounds, campFire.serverMap, () => {
					while (true) {
						const ent = generator.next().value;
						if (!ent)
							return undefined;
						if (ent !== entity)
							return ent;
					}
				})) {
					moveEntity(campFire.entity, x, y, campFire.serverMap);
					return true;
				} else {
					saySystem(client, client.localization.get(lCannotMoveFireEntity));
				}
			}
		}
		return false;
	}
	private findObjectByEntity(entity: Entity) {
		let found: {ref: TempEntityTimeout, accountId: string} | undefined;
		this.clientTempEntities.forEach((ref, accountId) => {
			if (!found) {
				const obj = ref.find(e => e.entity === entity);
				if (obj) {
					found = {
						accountId,
						ref: obj
					};
				}
			}
		});
		return found;
	}
}
