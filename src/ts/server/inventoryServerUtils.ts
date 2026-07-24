import { IClient, MapUsage, ServerEntity, ServerMap } from './serverInterfaces';
import { InventoryItem, InvAction, InventoryObject, InventoryItemFlags, ItemsOptions, Flying, TileType,
	WeaponData, InventoryAdditionalData, AdditionalHoldData, CreateInventoryItem } from '../common/interfaces/interfaces';
import { addOneItemToInventory, getInventoryItemById, getInventorySlotsCount, getItemFromHoldable, appendEmptyWeaponData } from '../common/inventory';
import { logger } from './logger';
import { INV_DESPAWN_TIME, SWAP_TIMEOUT } from '../common/constants';
import { saySystem } from './chat';
import { World } from './world';
import { holdItem, holdGun, unholdItem, unholdGun } from './playerUtils';
import { distance, hasFlag, point } from '../common/utils';
import { item } from '../common/entities';
import { isFacingRight } from '../common/entities/entityUtils';
import { isEntityColliding } from '../common/collision';
import { lYourMouthNotEmpty } from './localization/langMisc';
import { getRegionGlobal } from '../common/region';
import { getTile } from '../common/tileUtils';
import { getBattleSaddleFromInvId, getBattleSaddleInvItem } from '../common/battleSaddleMap';

export function removeNegativeItem(inventoryObject: InventoryObject, inventoryItem: InventoryItem) {
	if (inventoryItem.quantity <= 0) {
		const indexOf = inventoryObject.items.indexOf(inventoryItem);
		if (indexOf !== -1) {
			inventoryObject.items[indexOf] = null;
		}
	}
}

export function addItemToInventoryClient(client: IClient, inventoryItem: InventoryItem) {
	const inv = client.inventory.get();
	const added = addOneItemToInventory(inventoryItem, inv, client.inventory.size());
	if (added) {
		return client.inventory.save(inv);
	}
	return added;
}

export function removeOneFromInventoryByPosition(client: IClient, position: number): boolean  {
	const inventory = client.inventory.get();

	const existingItem = inventory.items[position];
	if (!existingItem) return false;

	existingItem.quantity--;
	removeNegativeItem(inventory, existingItem);
	client.inventory.save(inventory);
	return true;
}
export function removeOneFromInventoryByBehind(client: IClient, itemId: string): boolean {
	const inventory = client.inventory.get();
	for (let i = inventory.items.length; i >= 0; i--) {
		if (inventory.items[i] && inventory.items[i]!.id === itemId && !inventory.items[i]!.damage) {
			inventory.items[i]!.quantity--;
			removeNegativeItem(inventory, inventory.items[i]!);
			const stored = client.inventory.save(inventory);
			return stored;
		}
	}

	return false;
}

function removeExtraSlots(inventory: InventoryObject, length: number) {
	if (length < inventory.items.length) {
		let index = inventory.items.indexOf(null);
		while (index !== -1 && length < inventory.items.length) {
			inventory.items.splice(index, 1);
			index = inventory.items.indexOf(null);
		}
		return true;
	}
	return false;
}

// Remove none existing items from inventory
export function correctedClientInventory(client: IClient) {
	const inventory = client.inventory.get();

	if (inventory) {
		for (let i = 0; i < inventory.items.length; i++) {
			if (inventory.items[i]) {
				const item = getInventoryItemById(inventory.items[i]!.id);
				if (!item) {
					inventory.items[i] = null;
				} else if (item.additionalData === InventoryAdditionalData.WeaponData && !inventory.items[i]!.data) {
					appendEmptyWeaponData(inventory.items[i]!);
				}
			}
		}
		client.inventory.save(inventory);
		const len = getInventorySlotsCount(client.supporter);
		if (len > inventory.items.length) {
			const pushCount = len - inventory.items.length;
			for (let i = 0; i < pushCount; i++) {
				inventory.items.push(null);
			}
			client.inventory.save(inventory);
		}
		removeExtraSlots(inventory, client.inventory.size());
	}
	return inventory;
}


export function createHeldInventoryItem(client: IClient, createItem: CreateInventoryItem): InventoryItem {
	const holdData = client.pony.holdData;
	const damage = createItem.maxDurability && holdData ? Math.max(1, createItem.maxDurability - holdData.damage) : undefined;
	const item = createItem(1, damage);
	if (holdData) {
		appendWeaponAdditionData(item, holdData);
	}
	return item;
}

function isValidSlot(client: IClient, index: number) {
	return Number.isInteger(index) && index >= 0 && index < client.inventory.size();
}

export function inventoryItemUse(client: IClient, inventoryItemPos: number) {
	if (client.isSwitchingMap) {
		return;
	}
	const inventory = client.inventory.get();
	const item = inventory.items[inventoryItemPos];
	if (!item) {
		return revertInventoryAndLog(client, `ID: ${client.accountId} tried to use missing inv item on pos ${inventoryItemPos}`);
	}
	const createItemMethod = getInventoryItemById(item.id);
	if (!createItemMethod) {
		return revertInventoryAndLog(client, `Cannot get definition for item ${item.id}`);
	}

	switch (createItemMethod.invAction) {
		case  InvAction.Hold:
			if (Date.now() - client.lastSwap < SWAP_TIMEOUT) {
				return;
			}
			const holdable = createItemMethod.holdableType;
			if (client.pony.options && client.pony.options.hold) {

				const createItem = getItemFromHoldable(client.pony.options.hold);
				if (!createItem) {
					return saySystem(client, client.localization.get(lYourMouthNotEmpty));
				}
				if (item.id === createItem.id && createItem.maxQuantity! > 1) {
					if (item.quantity < createItem.maxQuantity!) {
						unholdItem(client.pony);
						item.quantity++;
						client.inventory.save(inventory);
						client.inventory.sync();
					}
					return;
				}

				const added = addOneItemToInventory(createHeldInventoryItem(client, createItem), inventory, client.inventory.size());
				if (!added) {
					return saySystem(client, client.localization.get(lYourMouthNotEmpty));
				}
				client.inventory.save(inventory);
			}

			if (!holdable || !holdable[0]) {
				logger.error(`Unknown holdable item ID:${createItemMethod.id}`);
			} else {
				removeOneFromInventoryByPosition(client, inventoryItemPos);
				removeExtraSlots(inventory, client.inventory.size());
				client.inventory.save(inventory);
				holdItem(client.pony, holdable[0], item.data);
			}

			break;
		case InvAction.Gun:
			if (Date.now() - client.lastSwap < SWAP_TIMEOUT) {
				return;
			}
			const gunDef = getBattleSaddleFromInvId(createItemMethod.id);
			if (client.pony.options && client.pony.options.gun) {
				const mouthNotEmpty = 'You are already carrying a gun';
				return saySystem(client, mouthNotEmpty);
			} else if (gunDef) {
				removeOneFromInventoryByPosition(client, inventoryItemPos);
				removeExtraSlots(inventory, client.inventory.size());
				client.inventory.save(inventory);
				holdGun(client.pony, gunDef.type, item.data);
			} else {
				const notStorable = 'Cannot store this gun';
				return saySystem(client, notStorable);
			}
			break;
		default:
			DEVELOPMENT && console.error('Unknown action for inventory');
			break;
	}
	client.inventory.sync();
}

export function inventoryStoreHoldableItem(client: IClient, index?: number) {
	if (client.isSwitchingMap) {
		return;
	}

	if (client.pony.options && client.pony.options.hold !== undefined) {
		const hold = client.pony.options.hold;
		const createItem = getItemFromHoldable(hold);
		if (createItem === undefined) {
			return saySystem(client, 'You cannot store this item');
		}
		const item = createHeldInventoryItem(client, createItem);

		const inv = client.inventory.get();
		if (index !== undefined) {
			if (inv.items[index] || !isValidSlot(client, index)) {
				client.inventory.sync();
				return;
			}
			unholdItem(client.pony);
			inv.items[index] = item;
			client.inventory.save(inv);
			client.inventory.sync();
			client.reporter.systemLog(`Stored ${item.id}(${item.quantity})${item.damage ? `(${item.damage})` : ''}`);
			return;
		}

		if (addOneItemToInventory(item, inv, client.inventory.size())) {
			unholdItem(client.pony);
			client.inventory.save(inv);
			client.inventory.sync();
		} else {
			return saySystem(client, 'Inventory full');
		}
	} else {
		return saySystem(client, 'You are not holding anything');
	}
}

export function inventoryStoreGunItem(client: IClient, index?: number) {
	if (client.isSwitchingMap) {
		return;
	}

	if (client.pony.options && client.pony.options.gun !== undefined) {
		const gun = client.pony.options.gun;
		const gunData = client.pony.gunData;
		const createItem = getBattleSaddleInvItem(gun);
		if (createItem === undefined) {
			return saySystem(client, 'You cannot store this gun');
		}
		const item = createItem(1);
		if (gunData) {
			appendWeaponAdditionData(item, gunData);
		}
		const inv = client.inventory.get();
		if (index !== undefined) {
			if (inv.items[index] || !isValidSlot(client, index)) {
				client.inventory.sync();
				return;
			}
			unholdGun(client.pony);
			inv.items[index] = item;
			client.inventory.save(inv);
			client.inventory.sync();
			client.reporter.systemLog(`Stored ${item.id}(${item.quantity})${item.damage ? `(${item.damage})` : ''}`);
			return;
		}

		if (addOneItemToInventory(item, inv, client.inventory.size())) {
			unholdGun(client.pony);
			client.inventory.save(inv);
			client.inventory.sync();
		} else {
			return saySystem(client, 'Inventory full');
		}
	} else {
		return saySystem(client, 'You are not holding anything');
	}
}

export function inventoryItemRemove(client: IClient, inventoryItemPos: number, amount = 1) {
	if (client.isSwitchingMap) {
		return false;
	}

	const inventoryItems = client.inventory.get();
	const item = inventoryItems.items[inventoryItemPos];
	if (!item) {
		revertInventoryAndLog(client, `Tried to remove none existing inv item on pos ${inventoryItemPos}`);
		return false;
	}
	const object = getInventoryItemById(item.id);
	if (!object) {
		inventoryItems.items[inventoryItemPos] = null;
		client.reporter.error(new Error(`Declaration for item ID: ${item.id} does not exist`));
		client.inventory.save(inventoryItems);
		client.inventory.sync();
		return false;
	}
	if (item.quantity < amount) {
		client.reporter.systemLog('Tried to remove more items that exist in inventory');
		client.inventory.sync();
		return false;
	}
	item.quantity -= amount;

	removeNegativeItem(inventoryItems, item);
	removeExtraSlots(inventoryItems, client.inventory.size());
	client.inventory.save(inventoryItems);
	client.inventory.sync();
	client.reporter.systemLog(`removed ${item.id}(${amount})${item.damage ? `(${item.damage})` : ''}`);
	return true;
}

export function canDropItem(client: IClient, createItem: CreateInventoryItem) {
	if (client.shadowed) {
		saySystem(client, 'You cannot drop this item right now');
		return false;
	}
	if (hasFlag(createItem.flags, InventoryItemFlags.CannotDropOnPublicMap) && client.map.usage === MapUsage.Public) {
		if (hasFlag(createItem.flags, InventoryItemFlags.CannotDropOnPrivateMap)) {
			saySystem(client, 'You cannot drop this item');
		} else {
			saySystem(client, 'You can only drop this item in party house');
		}
		return false;
	}
	return true;
}

export function dropItemFromInventory(client: IClient, inventoryItemPos: number, world: World, amount = 1): boolean {
	if (client.isSwitchingMap) {
		return false;
	}

	const inventoryItems = client.inventory.get();
	const invItem = inventoryItems.items[inventoryItemPos];
	if (!invItem) {
		revertInventoryAndLog(client, `Tried to remove none existing inv item on pos ${inventoryItemPos}`);
		return false;
	}

	// just for checking if item actually exist
	const createItemMethod = getInventoryItemById(invItem.id);
	if (!createItemMethod) {
		inventoryItems.items[inventoryItemPos] = null;
		client.reporter.error(new Error(`Declaration for item ID: ${invItem.id} does not exist`));
		client.inventory.save(inventoryItems);
		client.inventory.sync();
		return false;
	}
	if (!canDropItem(client, createItemMethod)) {
		return false;
	}

	if (invItem.quantity < amount) {
		client.reporter.systemLog('Tried to drop more items that exist in inventory');
		client.inventory.sync();
		return false;
	}
	const result = handleItemDrop(client, invItem, world, amount);
	if (result) {
		client.reporter.systemLog(`Dropped item from inv ${invItem.id}(${amount})${invItem.damage ? `(${invItem.damage})` : ''} ${client.pony.x} ${client.pony.y}`);
		removeNegativeItem(inventoryItems, invItem);
		removeExtraSlots(inventoryItems, client.inventory.size());
		client.inventory.save(inventoryItems);
		client.inventory.sync();
		return true;
	}
	return false;
}

function isWaterTile(tile: TileType) {
	return tile === TileType.SewerWater || tile === TileType.SwampWater || tile === TileType.Water || tile === TileType.StableWater;
}

export function handleItemDrop(client: IClient, invItem: InventoryItem, world: World, amount = 1, additionalData?: AdditionalHoldData) {
	const { x, y } = client.pony;
	const offset = 1;
	const facingRight = isFacingRight(client.pony);
	let xx = facingRight ? x + offset : x - offset;
	const maxIteration = 5;
	for (let i = 0; i < maxIteration; i++) {
		const colliding = isEntityColliding(xx, y, client.map, false) || isWaterTile(getTile(client.map, xx, y));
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
	if (additionalData && amount > 1) {
		saySystem(client, 'You cannot drop this item here');
		client.reporter.danger('Tried to drop multiple of the same item with property additionalData');
		return false;
	}

	invItem.quantity -= amount;

	const flying: Flying = {
		start: point(facingRight ? x + 0.75 : x - 0.75, y - 0.75),
		end: point(xx, y),
	};
	const createItemMethod = getInventoryItemById(invItem.id)!;
	const item = createItemMethod(amount, invItem.damage);
	if (createItemMethod.additionalData === InventoryAdditionalData.WeaponData) {
		if (additionalData) {
			const result = appendWeaponAdditionData(item, additionalData);
			if (!result) {
				saySystem(client, 'You cannot drop this item here');
				client.reporter.danger(`Unable to append additional data to inventory item json dump:` +
				` ${JSON.stringify(item, undefined, 2)} ${JSON.stringify(additionalData, undefined, 2)}`);
				return false;
			}
		} else {
			if (invItem.data) {
				appendWeaponAdditionData(item, invItem.data);
			} else {
				appendEmptyWeaponData(item as any/*as InventoryItem<WeaponData>*/);
			}
		}
	}
	dropInventoryItem(item, xx , y, world, client.map, flying);
	return true;
}

export function dropInventoryItem(invItem: InventoryItem, x: number, y: number, world: World, map: ServerMap, flying?: Flying, merge = true) {
	const p = point(x, y);
	const region = getRegionGlobal(map, x, y);
	const existingItem = merge ? region.entities.find(e => e.type === item.type ? distance(p, e) < 1 : false) : undefined;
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
			const clientInteractInventory = clientInteract.inventory.get();
			const clientInteractInvSize = clientInteract.inventory.size();
			const itemOptions = serverEntity.options as ItemsOptions;
			let items = itemOptions.items! as (InventoryItem | undefined)[];
			let breakOutsideLoop = false;
			let itemsAdded: {[key: string]: number} = {};
			for (let i = 0; i < items.length; i++) {
				if (breakOutsideLoop) {
					break;
				}
				while (items[i]!.quantity >= 0) {
					const added = addOneItemToInventory(items[i]!, clientInteractInventory, clientInteractInvSize);
					if (added) {
						const itemID = items[i]!.damage ? `${items[i]!.id}:${items[i]!.damage}` : items[i]!.id;
						if (itemsAdded[itemID] === undefined) {
							itemsAdded[itemID] = 0;
						}
						itemsAdded[itemID]++;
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
			clientInteract.reporter.systemLog(`Picked up ${JSON.stringify(itemsAdded)} ${serverEntity.x} ${serverEntity.y}`);
			if (serverEntity.despawnTimeout) {
				clearTimeout(serverEntity.despawnTimeout);
				serverEntity.despawnTimeout = undefined;
			}
			// invalidating inventory item
			serverEntity.trigger = (_, client) => {
				// Should not be possible
				client.reporter.systemLog('Attempted to pickup destroyed dropped inventory item');
			};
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
			clientInteract.inventory.save(clientInteractInventory);
			clientInteract.inventory.sync();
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

export function moveItemInInventoryClient(client: IClient, firstInvIndex: number, secondInvIndex: number, amount: number) {
	if (firstInvIndex === secondInvIndex || amount <= 0) {
		DEVELOPMENT && console.warn('Tried to move same or 0 items');
		client.inventory.sync();
		return;
	}

	const inventoryObject = client.inventory.get();
	const firstItem = inventoryObject.items[firstInvIndex];
	const secondItem = inventoryObject.items[secondInvIndex];

	if (!firstItem) { // first item always have to be presented!
		return revertInventoryAndLog(client, 'Missing first item');
	}

	const createInvItem =  getInventoryItemById(firstItem.id);
	if (!createInvItem) { // Should not happen but if it does
		return revertInventoryAndLog(client, `MoveItemValidator: Has ${firstItem.id} item that is not available in player inventory!`);
	}

	if (firstItem && secondItem) {
		if (firstItem.id !== secondItem.id) { // item merging has to have same id
			return revertInventoryAndLog(client, `MoveItemValidator: Tried to merge item ${firstItem.id} to ${secondItem.id}`);
		}
	}

	if (firstItem.quantity < amount) {
		return revertInventoryAndLog(client, 'MoveItemValidator: Tried to move more item that are in inventory');
	}
	const secondItemQuantity = (secondItem && secondItem.quantity) || 0;

	const endQuantity = secondItemQuantity + amount;

	if (!secondItem && !isValidSlot(client, secondInvIndex)) {
		return revertInventoryAndLog(client, `MoveItemValidator: Tried to move item to invalid slot ${secondInvIndex}`);
	}

	if (endQuantity > createInvItem.maxQuantity!) {
		return revertInventoryAndLog(client, 'MoveItemValidator: Exceeded stack limit');
	}
	firstItem.quantity -= amount;

	if (secondItem) {
		secondItem.quantity += amount;
	} else {
		const movedItem = createInvItem(amount, firstItem.damage);
		if (firstItem.data) {
			movedItem.data = firstItem.data;
		}
		inventoryObject.items[secondInvIndex] = movedItem;
	}
	removeNegativeItem(inventoryObject, firstItem);
	client.inventory.save(inventoryObject);
	client.inventory.sync();
}

function revertInventoryAndLog(client: IClient, errorMessage: string) {
	client.reporter.systemLog(errorMessage);
	client.inventory.sync();
}

export function shouldHaveAdditionalData(inv: InventoryItem) {
	const item = getInventoryItemById(inv.id);
	return item ? !!item.additionalData : false;
}

export function isWeaponDataItem(inv: InventoryItem<any>): inv is InventoryItem<WeaponData> {
	return getInventoryItemById(inv.id)!.additionalData === InventoryAdditionalData.WeaponData;
}

export function isEqualWeaponData(a1?: WeaponData, a2?: WeaponData) {
	return (!a1 || !a2) ? a1 === a2 : a1.damage === a2.damage && a1.magazine === a2.magazine && a1.mode === a2.mode;
}

export function appendWeaponAdditionData(inv: InventoryItem, data: WeaponData) {
	if (isWeaponDataItem(inv)) {
		inv.data = data;
		return true;
	}
	return false;
}
