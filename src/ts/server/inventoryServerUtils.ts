import { IClient, MapUsage, ServerEntity, ServerMap } from './serverInterfaces';
import { InventoryItem, InvAction, InventoryObject, InventoryItemFlags, ItemsOptions, Flying } from '../common/interfaces';
import { getInventoryItemById, getItemFromHoldable } from '../common/inventory';
import { logger } from './logger';
import { INVENTORY_SIZE, INV_DESPAWN_TIME } from '../common/constants';
import { saySystem } from './chat';
import { World } from './world';
import { holdItem, unholdItem } from './playerUtils';
import { distance, hasFlag, point } from '../common/utils';
import { item } from '../common/entities';
import { isFacingRight } from '../common/entityUtils';
import { getRegionGlobal } from '../common/worldMap';
import { isPonyColliding } from '../common/collision';

export function removeNegativeItem(inventoryObject: InventoryObject, inventoryItem: InventoryItem) {
	if (inventoryItem.quantity <= 0) {
		const indexOf = inventoryObject.items.indexOf(inventoryItem);
		if (indexOf !== -1) {
			inventoryObject.items[indexOf] = null;
		}
	}
}

//Returns true if item has been added to inventory otherwise it returns false becurse inventory it's full
export function addItemToInventory(inventoryItem: InventoryItem, inventory: InventoryObject): boolean {
	const createInventoryItem = getInventoryItemById(inventoryItem.id);
	if (!createInventoryItem) {
		throw new Error(`Inventory item "${inventoryItem.id}" does not exist!`);
	}
	const maxQuantity = createInventoryItem.maxQuantity!;

	if (inventoryItem.damage) {
		for (let i = 0; (INVENTORY_SIZE - 1) < inventory.items.length; i++) {
			if (!inventory.items[i]) {
				inventory.items[i] = createInventoryItem(1, inventoryItem.damage);
				inventoryItem.quantity -= 1;
				return true;
			}
		}
	}

	// find existing item that its quantity is below max allowed quantity
	const existingItem = inventory.items.filter(i => i && i.id === inventoryItem.id)
																							.find(i => i && i.quantity < maxQuantity && !i.damage);

	// If existing item it increment the number;
	if (existingItem) {
		inventoryItem.quantity--;
		existingItem.quantity++;
		return true;
	} else {
		// finds first empty space in inventory and adds item
		for (let i = 0; i < INVENTORY_SIZE; i++) {
			if (!inventory.items[i]) {
				inventory.items[i] = createInventoryItem(1, inventoryItem.damage);
				inventoryItem.quantity -= 1;
				return true;
			}
		}

	}
	return false;
}
export function addItemToInventoryClient(client: IClient, inventoryItem: InventoryItem) {
	const inv = client.inventoriesHandler.getClientInventory(client);
	const added = addItemToInventory(inventoryItem, inv);
	if (added) {
		return client.inventoriesHandler.storeInventoryClient(client, inv);
	}
	return added;
}

export function removeOneFromInventoryByPosition(client: IClient, position: number): boolean  {
	const inventory = client.inventoriesHandler.getClientInventory(client);

	const existingItem = inventory.items[position];
	if (!existingItem) return false;

	existingItem.quantity--;
	removeNegativeItem(inventory, existingItem);
	client.inventoriesHandler.storeInventoryClient(client, inventory);
	return true;
}
export function removeOneFromInventoryByBehind(client: IClient, itemId: string): boolean {
	const inventory = client.inventoriesHandler.getClientInventory(client);
	for (let i = inventory.items.length; i >= 0; i--) {
		if (inventory.items[i] && inventory.items[i]!.id === itemId && !inventory.items[i]!.damage) {
			inventory.items[i]!.quantity--;
			removeNegativeItem(inventory, inventory.items[i]!);
			const stored = client.inventoriesHandler.storeInventoryClient(client, inventory);
			return stored;
		}
	}

	return false;
}

// Remove none existing items from inventory
export function getCorrectedClientInventory(client: IClient) {
	const inventory = client.inventoriesHandler.getClientInventory(client);
	if (inventory) {
		let corrected = false;
		for (let i = 0; i < inventory.items.length; i++) {
			if (inventory.items[i] && !getInventoryItemById(inventory.items[i]!.id)) {
				inventory.items[i] = null;
				corrected = true;
			}
		}
		if (corrected) {
			client.inventoriesHandler.storeInventoryClient(client, inventory);
		}
	}
	return inventory;
}


export function inventoryItemUse(client: IClient, inventoryItemPos: number) {
	const inventory = client.inventoriesHandler.getClientInventory(client);
	const item = inventory.items[inventoryItemPos];
	if (!item) {
		return revertInventoryAndReport(client, `ID: ${client.accountId} tried to use missing inv item on pos ${inventoryItemPos}`);
	}
	const createItemMethod = getInventoryItemById(item.id);
	if (!createItemMethod) {
		return revertInventoryAndReport(client, `Cannot get definition for item ${item.id}`);
	}

	switch (createItemMethod.invAction) {
		case  InvAction.Hold:
			const holdable = createItemMethod.holdableType;
			if (client.pony.options && client.pony.options.hold) {

				const createItem = getItemFromHoldable(client.pony.options.hold);
				const mouthNotEmpty = 'Your mouth is not empty';
				if (!createItem) {
					return saySystem(client, mouthNotEmpty);
				}
				if (holdable && holdable[0] && holdable[0]  === client.pony.options.hold)
					return;

				const added = addItemToInventory(createItem(1), inventory);
				if (!added) {
					return saySystem(client, mouthNotEmpty);
				}
				client.inventoriesHandler.storeInventoryClient(client, inventory);
			}

			if (!holdable || !holdable[0]) {
				logger.error(`Unknown holdable item ID:${createItemMethod.id}`);
			} else {
				removeOneFromInventoryByPosition(client, inventoryItemPos);
				client.inventoriesHandler.storeInventoryClient(client, inventory);
				holdItem(client.pony, holdable[0]);
			}

			break;
		default:
			DEVELOPMENT && console.error('Unknown action for inventory');
			break;
	}
	client.updateInventory(client.inventoriesHandler.getClientInventory(client));
}

export async function inventoryStoreHoldableItem(client: IClient) {
	if (client.pony.options && client.pony.options.hold !== undefined) {
		const createItem = getItemFromHoldable(client.pony.options.hold);
		if (createItem === undefined) {
			return saySystem(client, 'You cannot store this item');
		}
		const item = createItem(1);
		const inv = client.inventoriesHandler.getClientInventory(client);
		if (addItemToInventory(item, inv)) {
			unholdItem(client.pony);
			client.inventoriesHandler.storeInventoryClient(client, inv);
			client.updateInventory(inv);
		} else {
			return saySystem(client, 'Inventory full');
		}
	} else {
		return saySystem(client, 'You are not holding anything');
	}
}

export function inventoryItemRemove(client: IClient, inventoryItemPos: number, amount = 1) {
	const inventoryItems = client.inventoriesHandler.getClientInventory(client);
	const item = inventoryItems.items[inventoryItemPos];
	if (!item) {
		revertInventoryAndReport(client, `Tried to remove none existing inv item on pos ${inventoryItemPos}`);
		return false;
	}
	const object = getInventoryItemById(item.id);
	if (!object) {
		inventoryItems.items[inventoryItemPos] = null;
		client.reporter.error(new Error(`Declaration for item ID: ${item.id} does not exist`));
		client.inventoriesHandler.storeInventoryClient(client, inventoryItems);
		const newInv = client.inventoriesHandler.getClientInventory(client);
		client.updateInventory(newInv);
		return false;
	}
	if (item.quantity < amount) {
		client.reporter.warn('Tried to remove more items that exist in inventory');
		return false;
	}
	item.quantity -= amount;

	removeNegativeItem(inventoryItems, item);
	client.inventoriesHandler.storeInventoryClient(client, inventoryItems);
	client.updateInventory(client.inventoriesHandler.getClientInventory(client));
	return true;
}

export function dropItemFromInventory(client: IClient, inventoryItemPos: number, world: World, amount = 1): boolean {
	if (client.shadowed) {
		saySystem(client, 'You can might not drop this item right now');
		return false;
	}

	const inventoryItems = client.inventoriesHandler.getClientInventory(client);
	const invItem = inventoryItems.items[inventoryItemPos];
	if (!invItem) {
		revertInventoryAndReport(client, `Tried to remove none existing inv item on pos ${inventoryItemPos}`);
		return false;
	}

	// just for checking if item actually exist
	const createItemMethod = getInventoryItemById(invItem.id);
	if (!createItemMethod) {
		inventoryItems.items[inventoryItemPos] = null;
		client.reporter.error(new Error(`Declaration for item ID: ${invItem.id} does not exist`));
		client.inventoriesHandler.storeInventoryClient(client, inventoryItems);
		client.updateInventory(inventoryItems);
		return false;
	}
	if (hasFlag(createItemMethod.flags, InventoryItemFlags.CannotDropOnPublicMap) && client.map.usage === MapUsage.Public) {
		saySystem(client, 'You can only drop this item in party house');
		return false;
	}

	if (invItem.quantity < amount) {
		client.reporter.warn('Tried to drop more items that exist in inventory');
		return false;
	}
	const result = handleItemDrop(client, invItem, world, amount);
	if (result) {
		removeNegativeItem(inventoryItems, invItem);
		client.inventoriesHandler.storeInventoryClient(client, inventoryItems);
		return true;
	}
	return false;
}

export function handleItemDrop(client: IClient, invItem: InventoryItem, world: World, amount = 1) {
	const { x, y } = client.pony;
	const offset = 1;
	const facingRight = isFacingRight(client.pony);
	let xx = facingRight ? x + offset : x - offset;
	const maxIteration = 5;
	for (let i = 0; i < maxIteration; i++) {
		const colliding = isPonyColliding(xx, y, client.map, false);
		if (colliding) {
			if (facingRight) {
				xx -= 0.1;
			} else {
				xx += 0.1;
			}
			if (maxIteration - 1 === i)	{
				saySystem(client, 'You cannot drop this item here');
				return false;
			}
		}
	}

	invItem.quantity -= amount;

	const flying: Flying = {
		start: point(facingRight ? x + 0.75 : x - 0.75, y - 0.75),
		end: point(xx, y),
	};
	const createItemMethod = getInventoryItemById(invItem.id)!;
	dropInventoryItem(createItemMethod(amount, invItem.damage), xx , y, world, client.map, flying);
	return true;
}

export function dropInventoryItem(invItem: InventoryItem, x: number, y: number, world: World, map: ServerMap, flying?: Flying) {
	const p = point(x, y);
	const region = getRegionGlobal(map, x, y);
	const existingItem = region.entities.find(e => e.type === item.type ? distance(p, e) < 1 : false);
	let items: InventoryItem[] = [];
	if (existingItem) {
		clearTimeout(existingItem.despawnTimeout!);
		x = existingItem.x;
		y = existingItem.y;
		const existingItems = (existingItem.options as ItemsOptions).items;
		items = existingItems;
		const item = existingItems.find(i => i.id === invItem.id);
		if (item && !item.damage) {
			item.quantity += invItem.quantity;
		} else {
			items.push(invItem);
		}
		world.removeEntity(existingItem, map);
	} else {
		items.push(invItem);
	}
	const addMethodToEntity = (serverEntity: ServerEntity) => {
		serverEntity.despawnTimeout = setTimeout(() => {
			world.removeEntity(serverEntity, map);
		}, INV_DESPAWN_TIME);
		serverEntity.trigger = (_: any, clientInteract: IClient) => {
			if (clientInteract.shadowed) {
				return;
			}
			const clientInteractInventory = world.inventories.getClientInventory(clientInteract);
			const itemOptions = serverEntity.options as ItemsOptions;
			let items = itemOptions.items! as (InventoryItem | undefined)[];
			let breakOutsideLoop = false;
			for (let i = 0; i < items.length; i++) {
				if (breakOutsideLoop) {
					break;
				}
				while (items[i]!.quantity >= 0) {
					const added = addItemToInventory(items[i]!, clientInteractInventory);
					if (added) {
						if (items[i]!.quantity <= 0) {
								items[i] = undefined;
								break;
						}
					} else {
						breakOutsideLoop = true;
						break;
					}
				}
			}
			if (entity.despawnTimeout) {
				clearTimeout(entity.despawnTimeout);
				entity.despawnTimeout = undefined;
			}
			world.removeEntity(serverEntity, map);
			items = items.filter(e => e);
			if (items.length) {

				const entity = item(x, y) as ServerEntity;
				const options = (entity.options || {}) as ItemsOptions;
				options.items = items as InventoryItem[];
				entity.options = options;
				addMethodToEntity(entity);
				world.addEntity(entity, map);
			}
			world.inventories.storeInventoryClient(clientInteract, clientInteractInventory);
			const inventory = world.inventories.getClientInventory(clientInteract);
			clientInteract.updateInventory(inventory);
		};
	};

	const entity = item(x, y) as ServerEntity;
	entity.options = { items };
	if (flying) {
		entity.options.flying = flying;
	}
	addMethodToEntity(entity);
	world.addEntity(entity, map);
	entity.options.flying = undefined;
}


type Counter = {id: string, quantity: number };
// should prevent item duplications or loss items

// TODO: check inventory properties in case a client would send some unknown properties
export function verifyAndUpdateInventory(client: IClient, inventoryObjectNew: InventoryObject) {
	const inventoryObjectOld = client.inventoriesHandler.getClientInventory(client);
	const counterOldItems: Counter[] = [];
	const counterNewItems: Counter[] = [];

	const negativeItem = inventoryObjectNew.items.find(i => i && i.quantity <= 0);
	if (negativeItem) {
		return revertInventoryAndReport(client, `ID: ${client.accountId} has item value less than 0. Inventory item ID: ${negativeItem.id}`);
	}
	let error: string | undefined = undefined;
	const counter = (counter: Counter[], inventoryObject: InventoryObject) => {
		for (let i = 0; i < inventoryObject.items.length; i++) {
			if (!inventoryObject.items[i]) continue;
			if (counter.find(j => j && j.id === inventoryObject.items[i]!.id)) continue;
			const items = inventoryObject.items.filter(j => j && j.id === inventoryObject.items[i]!.id);
			let count = 0;
			for (let j = 0; j < items.length; j++) {
				if (!items[j])
					continue;

				if (items[j]!.damage) {
					if (items[j]!.quantity !== 1) {
						error = `Had more than one damaged inventory type of same kind ID: ${items[j]!.id}.`;
						return;
					} else {
						items[j]!.damage = Math.floor(items[j]!.damage!);
					}
				}

					// In case someone would send float number we always round it down!
					items[j]!.quantity = Math.floor(items[j]!.quantity);
					count += items[j]!.quantity;

			}
			counter.push({id: inventoryObject.items[i]!.id, quantity: count});
		}
	};

	counter(counterOldItems, inventoryObjectOld);
	counter(counterNewItems, inventoryObjectNew);
	if (error) {
		return revertInventoryAndReport(client, error);
	}

	for (const oldCounterEntry of counterOldItems) {
		const newCounterEntry = counterNewItems.find(i => i.id === oldCounterEntry.id);

		if (!newCounterEntry) {
			return revertInventoryAndReport(client, `had missing item in inventory. Inventory item ID: ${oldCounterEntry.id}`);
		}
		if (oldCounterEntry.quantity > newCounterEntry.quantity) {
			return revertInventoryAndReport(client, `had decreased amount of items in inventory. Inventory item ID: ${oldCounterEntry.id}`);
		}

		if (oldCounterEntry.quantity < newCounterEntry.quantity) {
			return revertInventoryAndReport(client, `had increased amount of items in inventory. Inventory item ID: ${oldCounterEntry.id}`);
		}
	}
	client.inventoriesHandler.storeInventoryClient(client, inventoryObjectNew);
	//client.updateInventory(client.inventoriesHandler.getClientInventory(client));
}

function revertInventoryAndReport(client: IClient, errorMessage: string) {
	client.reporter.danger(errorMessage);
	const actualInv = client.inventoriesHandler.getClientInventory(client);
	client.updateInventory(actualInv);
}
