import { sample } from 'lodash';
import { ServerEntity, IClient, ServerMap, Interact } from './serverInterfaces';
import { unholdItem, holdItem } from './playerUtils';
import { saySystem, sayTo } from './chat';
import { MessageType, CreateEntityMethod, EntityState, setAnimationToEntityState } from '../common/interfaces';
import { World } from './world';
import * as entities from '../common/entities';
import { setEntityName, updateEntityState } from './entityUtils';
import { hasFlag, repeat } from '../common/utils';
import { getTradeEntity } from './tradeItems';
import { holdableMap } from '../common/inventory';
import { lPickupCoolDownMessage, lYouHaveToDropItemBefPick } from './langServer';
import { FREE_ITEMS_COOLDOWN } from '../common/constants';
import { SelfCleaningStringSet } from '../common/utilClasses';

export function validateItem(type: number) {
	const trade = getTradeEntity(type);
	const createInventoryItem = holdableMap.get(type);
	if (createInventoryItem && createInventoryItem.maxQuantity! > 1) {
		const errorMessage = `Cannot create give on inv item "${createInventoryItem.id}" because it is stackable.`;
		if (DEVELOPMENT) {
			throw new Error(errorMessage);
		} else {
			console.error(errorMessage);
			return -1;
		}
	}
	if (trade) {
		const name = entities.getEntityTypeName(type) || type;
		if (DEVELOPMENT) {
			throw new Error(`Entity "${name}" cannot be added to interact because it is listed in trade "${trade.id}"!`);
		} else {
			const errorMessage = `Cannot create give on inv item "${name}" because it is stackable.`;
			console.error(errorMessage);
			return -1;
		}
	}
	return type;
}

export function give(type: number, message?: string) {
	const isInvalid = validateItem(type) === -1;
	if (isInvalid) {
		return () => {};
	}

	return giveBypassTrade(type, message);
}

const coolDownCache = new Map<number, (serverEntity: ServerEntity, client: IClient) => void>();
export function createCoolDownGive(type: number, message?: string) {
	const fn = coolDownCache.get(type);
	if (fn)
		return fn;

	const users = new SelfCleaningStringSet(FREE_ITEMS_COOLDOWN);
	validateItem(type);

	const method = (e: ServerEntity, client: IClient) => {
		if (client.pony.options && client.pony.options.hold === type) {
			unholdItem(client.pony);
			users.delete(client.accountId);
		} else {
			if (users.has(client.accountId)) {
				saySystem(client, client.localization.get(lPickupCoolDownMessage));
				return;
			}
			if (client.pony.options && client.pony.options.hold) {
				const createInventoryItem = holdableMap.get(client.pony.options.hold);
				if (createInventoryItem) {
					saySystem(client, client.localization.get(lYouHaveToDropItemBefPick));
					return;
				}
			}

			if (message) {
				sayTo(client, e, message, MessageType.Announcement);
			}
			users.add(client.accountId);
			holdItem(client.pony, type);
		}
	};

	coolDownCache.set(type, method);
	return method;
}

export function giveBypassTrade(type: number, message?: string) {
	return (e: ServerEntity, client: IClient) => {
		if (client.pony.options && client.pony.options.hold) {
			const createInventoryItem = holdableMap.get(client.pony.options.hold);
			if (createInventoryItem) {
				saySystem(client, client.localization.get(lYouHaveToDropItemBefPick));
				return;
			}
		}

		if (client.pony.options && client.pony.options.hold === type) {
			unholdItem(client.pony);
		} else {
			if (message) {
				sayTo(client, e, message, MessageType.Announcement);
			}
			holdItem(client.pony, type);
		}
	};
}

// export function createBoxOfLanterns(x: number, y: number) {
// 	const boxOfLanterns = entities.boxLanterns(x, y) as ServerEntity;
// 	boxOfLanterns.interact = createCoolDownGive(entities.lanternOn.type, MINUTE * 2);
// 	setEntityName(boxOfLanterns, 'Box of lanterns');
// 	return boxOfLanterns;
// }

export function createSign(x: number, y: number, name: string, interact: Interact, create = entities.sign) {
	const entity = create(x, y) as ServerEntity;
	setEntityName(entity, name);
	entity.interact = interact;
	return entity;
}

export function createLadder(x: number, y: number, name: string, interact: Interact, create = entities.ladderInteractible) {
	const entity = create(x, y) as ServerEntity;
	setEntityName(entity, name);
	entity.interact = interact;
	return entity;
}

export function createSignWithText(x: number, y: number, name: string, text: string, create = entities.sign) {
	return createSign(x, y, name, (entity, client) => sayTo(client, entity, text, MessageType.System), create);
}

export function boopLight(this: ServerEntity) {
	setTimeout(() => {
		if (hasFlag(this.state, EntityState.On)) {
			turnOff(this);
			this.lightDelay = Date.now() + 3000;
		}
	}, 300);
}

export function createAddLight(world: World, map: ServerMap, createEntity: CreateEntityMethod) {
	return (x: number, y: number) => {
		const entity = world.addEntity(createEntity(x, y), map);
		entity.boop = boopLight;
		return entity;
	};
}

export function turnOff(entity: ServerEntity) {
	updateEntityState(entity, EntityState.None);
}

export function turnOn(entity: ServerEntity) {
	updateEntityState(entity, setAnimationToEntityState(EntityState.On, 1));
}

export function updateLights(entities: ServerEntity[], on: boolean) {
	for (const entity of entities) {
		if (hasFlag(entity.state, EntityState.On) !== on && Math.random() < 0.2) {
			if (entity.lightDelay === undefined || entity.lightDelay < Date.now()) {
				const hasEditable = hasFlag(entity.state, EntityState.Editable);
				if (on) {
					turnOn(entity);
				} else {
					turnOff(entity);
				}
				if (hasEditable) {
					entity.state |= EntityState.Editable;
				}
			}
		}
	}
}

export function createFenceMaker(
	world: World, map: ServerMap,
	size: number, poles: CreateEntityMethod[], beamsH: CreateEntityMethod[], beamsV: CreateEntityMethod[]
) {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	return (x: number, y: number, length: number, horizontal = true, skipStart = false, skipEnd = false) => {
		const dx = horizontal ? size : 0;
		const dy = horizontal ? 0 : size;

		for (let i = 0; i < length; i++) {
			if (i || !skipStart) {
				add(sample(poles)!(x + dx * i, y + dy * i));
			}

			if (horizontal) {
				add(sample(beamsH)!(x + dx * i + (size / 2), y));
			} else {
				add(sample(beamsV)!(x, y + dy * i));
			}
		}

		if (!skipEnd) {
			add(sample(poles)!(x + dx * length, y + dy * length));
		}
	};
}

export function createWoodenFenceMaker(world: World, map: ServerMap) {
	return createFenceMaker(world, map, 1, [
		...repeat(2, entities.woodenFencePole1),
		...repeat(2, entities.woodenFencePole2),
		...repeat(2, entities.woodenFencePole3),
		...repeat(2, entities.woodenFencePole4),
		entities.woodenFencePole5,
	], [
		...repeat(5, entities.woodenFenceBeamH1),
		...repeat(5, entities.woodenFenceBeamH2),
		...repeat(5, entities.woodenFenceBeamH3),
		entities.woodenFenceBeamH4,
		entities.woodenFenceBeamH5,
		entities.woodenFenceBeamH6,
	], [
		entities.woodenFenceBeamV1,
		entities.woodenFenceBeamV2,
		entities.woodenFenceBeamV3,
	]);
}

export function createStoneWallFenceMaker(world: World, map: ServerMap) {
	return createFenceMaker(world, map, 2, [
		entities.stoneWallPole1,
	], [
		entities.stoneWallBeamH1,
	], [
		entities.stoneWallBeamV1,
	]);
}

export function createWallMaker(
	world: World, map: ServerMap, size: number, wallsH: CreateEntityMethod[], wallsV: CreateEntityMethod[],
) {
	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	return (x: number, y: number, length: number, horizontal = true) => {
		const dx = horizontal ? size : 0;
		const dy = horizontal ? 0 : size;

		for (let i = 0; i < length; i++) {
			if (horizontal) {
				add(sample(wallsH)!(x + dx * i, y));
			} else {
				add(sample(wallsV)!(x, y + dy * i));
			}
		}
	};
}


export function createHoverVoid(world: World, map: ServerMap) {
	if(DEVELOPMENT) {
		return createWallMaker(world, map, 1, [
			entities.sewersVoidDev,
		], [
			entities.sewersVoidDev,
		]);
	} else {
		return createWallMaker(world, map, 1, [
			entities.sewersVoid,
		], [
			entities.sewersVoid,
		]);
	}
}


export function createParkFenceMaker(world: World, map: ServerMap) {
	return createFenceMaker(world, map, 1, [
		//		...repeat(2, entities.woodenFencePole1),
		//		...repeat(2, entities.woodenFencePole2),
		//		...repeat(2, entities.woodenFencePole3),
		//		...repeat(2, entities.woodenFencePole4),
		entities.parkFencePole1,
	], [
		...repeat(1, entities.parkFenceBeamH2),
		...repeat(1, entities.parkFenceBeamH3),
		//		...repeat(5, entities.woodenFenceBeamH3),
		//		entities.woodenFenceBeamH4,
		//		entities.woodenFenceBeamH5,
		entities.parkFenceBeamH1,
	], [
		//	entities.woodenFenceBeamV1,
		//	entities.woodenFenceBeamV2,
		entities.parkFenceBeamV1,
	]);
}

export function createBarberedFence(world: World, map: ServerMap) {
	return createFenceMaker(world, map, 3, [
		entities.barberPole,
	], [
		entities.barberWireH,
	], [
		entities.barberWireV,
	]);
}

export function createWhiteFence(world: World, map: ServerMap) {
	return createFenceMaker(world, map, 0.25, [
		...repeat(2, entities.woodenfence2),
		...repeat(2, entities.woodenfence3),
		...repeat(2, entities.woodenfence4),
		...repeat(2, entities.woodenfencebroken1),
		...repeat(2, entities.woodenfencebroken2),
		entities.woodenfence1,
	], [
		entities.woodenfencegap,
	], [
		entities.woodenfence1,
	]);
}
