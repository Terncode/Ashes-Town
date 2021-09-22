import { IClient, MapUsage, ServerEntity, ServerMap } from './serverInterfaces';
import { InventoryItem, InvAction, InventoryObject, InventoryItemFlags,
		ItemsOptions, Flying, TileType, WeaponData, InventoryAdditionalData, AdditionalHoldData } from '../common/interfaces';
import { appendEmptyWeaponData, getInventoryItemById, getInventorySlotsCount, getItemFromHoldable } from '../common/inventory';
import { logger } from './logger';
import { INV_DESPAWN_TIME } from '../common/constants';
import { saySystem } from './chat';
import { World } from './world';
import { holdGun, holdItem, unholdGun, unholdItem } from './playerUtils';
import { distance, hasFlag, point } from '../common/utils';
import { item } from '../common/entities';
import { isFacingRight } from '../common/entityUtils';
import { getRegionGlobal, getTile } from '../common/worldMap';
import { isEntityColliding } from '../common/collision';
import { getBattleSaddleFromInvId, getBattleSaddleInvItem } from '../common/battleSaddleMap';
export function removeNegativeItem(inventoryObject: InventoryObject, inventoryItem: InventoryItem) {
	if (inventoryItem.quantity <= 0) {
		const indexOf = inventoryObject.items.indexOf(inventoryItem);
		if (indexOf !== -1) {
			inventoryObject.items[indexOf] = null;
		}
	}
}

//Returns true if item has been added to inventory otherwise it returns false becurse inventory it's full
export function addItemToInventory(inventoryItem: InventoryItem, inventory: InventoryObject, inventorySize: number): boolean {
	const createInventoryItem = getInventoryItemById(inventoryItem.id);
	if (!createInventoryItem) {
		throw new Error(`Inventory item "${inventoryItem.id}" does not exist!`);
	}
	const maxQuantity = createInventoryItem.maxQuantity!;

	if (inventoryItem.damage) {
		for (let i = 0; (inventorySize - 1) < inventory.items.length; i++) {
			if (!inventory.items[i]) {
				inventory.items[i] = createInventoryItem(1, inventoryItem.damage);
				if (inventoryItem.data) {
					inventory.items[i]!.data = inventoryItem.data;
				}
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
		for (let i = 0; i < inventorySize; i++) {
			if (!inventory.items[i]) {
				inventory.items[i] = createInventoryItem(1, inventoryItem.damage);
				if (inventoryItem.data) {
					inventory.items[i]!.data = inventoryItem.data;
				}

				inventoryItem.quantity -= 1;
				return true;
			}
		}

	}
	return false;
}
export function addItemToInventoryClient(client: IClient, inventoryItem: InventoryItem) {
	const inv = client.inventory.get();
	const added = addItemToInventory(inventoryItem, inv, client.inventory.size());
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
		const len = getInventorySlotsCount(client.supporterLevel);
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
		case InvAction.Hold:
			const holdable = createItemMethod.holdableType;
			if (client.pony.options && client.pony.options.hold) {
				const hold = client.pony.options.hold;
				const createItem = getItemFromHoldable(hold);
				const mouthNotEmpty = 'Your mouth is not empty';
				if (!createItem) {
					return saySystem(client, mouthNotEmpty);
				}
				if (holdable && holdable[0] && holdable[0] === client.pony.options.hold) {
					if (item.id === createItem.id && item.quantity < createItem.maxQuantity!) {
						unholdItem(client.pony);
						if (isWeaponDataItem(item)) {
							appendWeaponAdditionData(item, client.pony.holdData as WeaponData);
							if (item.damage) {
								item.damage =  item.damage - (client.pony.holdData as WeaponData).damage;
							}
						}
						item.quantity++;
						client.inventory.save(inventory);
						client.inventory.sync();
					}
					return;
				}
				const added = addItemToInventory(createItem(1, item.damage), inventory, client.inventory.size());
				if (!added) {
					return saySystem(client, mouthNotEmpty);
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
			const gunDef = getBattleSaddleFromInvId(createItemMethod.id);
			if (client.pony.options && client.pony.options.gun) {
				const mouthNotEmpty = 'Your are already carrying a gun';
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

		case InvAction.None:
			// do nothing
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
		const holdData = client.pony.holdData;
		const createItem = getItemFromHoldable(hold);
		if (createItem === undefined) {
			return saySystem(client, 'You cannot store this item');
		}
		const damage = createItem.maxDurability && holdData ? createItem.maxDurability - holdData.damage : undefined;

		const item = createItem(1, damage);
		if (holdData) {
			appendWeaponAdditionData(item, holdData);
		}

		const inv = client.inventory.get();
		if (index !== undefined) {
			if (inv.items[index]) {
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

		if (addItemToInventory(item, inv, client.inventory.size())) {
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
		const item = createItem(1, gun);
		const inv = client.inventory.get();
		if (index !== undefined) {
			if (inv.items[index]) {
				client.inventory.sync();
				return;
			}
			unholdGun(client.pony);
			appendWeaponAdditionData(item, gunData as any);
			inv.items[index] = item;
			client.inventory.save(inv);
			client.inventory.sync();
			client.reporter.systemLog(`Stored ${item.id}(${item.quantity})${item.damage ? `(${item.damage})` : ''}`);
			return;
		}

		if (addItemToInventory(item, inv, client.inventory.size())) {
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
	const corrected = removeExtraSlots(inventoryItems, client.inventory.size());
	client.inventory.save(inventoryItems);
	if (corrected) {
		client.inventory.sync();
	}
	client.reporter.systemLog(`removed ${item.id}(${amount})${item.damage ? `(${item.damage})` : ''}`);
	return true;
}

export function dropItemFromInventory(client: IClient, inventoryItemPos: number, world: World, amount = 1): boolean {
	if (client.isSwitchingMap) {
		return false;
	}

	if (client.shadowed) {
		saySystem(client, 'You can might not drop this item right now');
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
	if (hasFlag(createItemMethod.flags, InventoryItemFlags.CannotDropOnPublicMap) && client.map.usage === MapUsage.Public) {
		saySystem(client, 'You can only drop this item in party house');
		return false;
	}

	if (invItem.quantity < amount) {
		client.reporter.systemLog('Tried to drop more items that exist in inventory');
		client.inventory.sync();
		return false;
	}
	const result = handleItemDrop(client, invItem, world, amount, );
	if (result) {
		client.reporter.systemLog(`dropped item ${invItem.id}(${amount})${invItem.damage ? `(${invItem.damage})` : ''}`);
		removeNegativeItem(inventoryItems, invItem);
		const corrected = removeExtraSlots(inventoryItems, client.inventory.size());
		client.inventory.save(inventoryItems);
		if (corrected) {
			client.inventory.sync();
		}
		return true;
	}
	return false;
}

export function handleItemDrop(client: IClient, invItem: InventoryItem, world: World, amount = 1, additionalData?: AdditionalHoldData) {
	const { x, y } = client.pony;
	const offset = 1;
	const facingRight = isFacingRight(client.pony);
	let xx = facingRight ? x + offset : x - offset;
	const maxIteration = 5;
	for (let i = 0; i < maxIteration; i++) {
		const tile = getTile(client.map, x, y);
		const isDisallowedTile = tile === TileType.WalkableWater || tile === TileType.SewerWater || tile === TileType.SwampWater || tile === TileType.Water;
		const colliding = isDisallowedTile || isEntityColliding(xx, y, client.map, false);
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
		client.reporter.danger('Tried to multiple of the same item with property additionalData');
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
					const added = addItemToInventory(items[i]!, clientInteractInventory, clientInteractInvSize);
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
			clientInteract.reporter.systemLog(`picked up ${JSON.stringify(itemsAdded)}`);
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
	if (firstInvIndex === secondInvIndex) {
		DEVELOPMENT && console.warn('Well that\'s stupid');
		return;
	}

	const inventoryObject = client.inventory.get();
	const firstItem = inventoryObject.items[firstInvIndex];
	const secondItem = inventoryObject.items[secondInvIndex];

	if (!firstItem) { // first item always have to be presented!
		DEVELOPMENT && console.log('Missing first item');
		client.inventory.sync();
		return;
	}

	const createInvItem =  getInventoryItemById(firstItem.id);
	if (!createInvItem) {
		client.reporter.warn(`MoveItemValidator: Has ${firstItem.id} item that is not available in player inventory!`);
		client.inventory.sync();
		return;
	}

	if (firstItem && secondItem) {
		if (firstItem.id !== secondItem.id) { // item merging has to have same id
			client.reporter.systemLog(`MoveItemValidator: Tried to merge item ${firstItem.id} to ${secondItem.id}`);
			client.inventory.sync();
			return;
		}
	}
	if (createInvItem.additionalData && firstItem.data && secondItem) {
		client.reporter.systemLog(`MoveItemValidator: Tried to merge item with data already existing item!`);
		client.inventory.sync();
		return;
	}
	if (createInvItem.maxDurability && firstItem.data && secondItem) {
		client.reporter.systemLog(`MoveItemValidator: Tried to merge item with damage already existing item!`);
		client.inventory.sync();
		return;
	}
	if (firstItem.quantity < amount) {
		client.reporter.systemLog('MoveItemValidator: Tried to move more item that are in inventory');
		client.inventory.sync();
		return;
	}
	const secondItemQuantity = (secondItem && secondItem.quantity) || 0;
	const endQuantity = secondItemQuantity + amount;

	if (endQuantity > createInvItem.maxQuantity!) {
		client.reporter.systemLog('MoveItemValidator: Exceeded stack limit');
		client.inventory.sync();
		return;
	}
	firstItem.quantity -= amount;

	if (secondItem) {
		secondItem.quantity += amount;
	} else {
		inventoryObject.items[secondInvIndex] = createInvItem(amount);
	}

	removeNegativeItem(inventoryObject, firstItem);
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
	return (!a1 || !a2) ? a1 === a2 :  a1.damage === a2.damage && a1.magazine === a2.magazine && a1.mode === a2.mode;
}

export function appendWeaponAdditionData(inv: InventoryItem, data: WeaponData) {
	if (isWeaponDataItem(inv)) {
		inv.data = data;
		return true;
	}
	return false;
}
