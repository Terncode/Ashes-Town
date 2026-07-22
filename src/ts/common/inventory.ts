import { InvAction, InventoryItem, CreateEntityMethod, CreateInventoryItem,
	InventoryItemFlags, InvItemDes, DrawableInstructions, InventoryObject,
	WeaponData, InventoryAdditionalData, FiringMode } from './interfaces/interfaces';
import * as sprites from '../generated/sprites';
import * as entities from './entities';
import { getEntityTypeName } from './entities';
import { INVENTORY_ROW_SIZE, INV_DEFAULT_STACK, SUPPORTED_INV_ROWS } from './constants';
import { LocalizedText, DefinedLocalization } from './localization';
import { getSupData, repeat } from './utils';

export const inventoryItems = new Map<string, CreateInventoryItem>();
export const inventoryItemsHash = new Map<number, CreateInventoryItem>();
export const holdableMap = new Map<number, CreateInventoryItem>();

let hash = 0;

interface InvItem extends Omit<InvItemDes, 'displayedName' | 'id' | 'hash' | 'description'> {
	description?: LocalizedText;
}

// Function return function for creating an inventory item and binds inventory item properties to function
function describeInventoryItem<T = undefined>(id: string, locale: LocalizedText, invItem: InvItem,
	additionalData = InventoryAdditionalData.None): CreateInventoryItem<T> {
	const itemHash = ++hash;
	// checks if id is lowercase other wise it will convert
	if (id.toLowerCase() !== id) {
		id = id.toLowerCase();
		if (DEVELOPMENT) {
			console.warn(`Inventory id: "${id}" should only contain lowercase letters!`);
		}
	}

	// Check if name contains spaces and replaces them with underscores
	if (id.indexOf(' ') !== -1) {
		id = id.replace(/ /, '_');
		if (DEVELOPMENT) {
			console.warn(`Inventory id: "${id}" should only not contain spaces!`);
		}
	}

	// throws error if item already exist!
	if (inventoryItems.has(id)) {
		throw new Error(`Inventory item "${id}" already exist`);
	}

	// create method for creating inventory item that return id and quantity.
	// It will also return damage if item has maxDurability property on it
	const method = (quantity: number, damaged?: number) => {
		const item: InventoryItem = {
			id,
			quantity,
		};
		if (invItem.maxDurability) {
			if (invItem.maxDurability > 0xFF) {
				// update inventory encoder src/ts/common/encoders/inventoryEncoder.ts
				console.error(`Exceeded durability for item ${locale.default}`);
			}
			if (damaged) {
				item.damage = damaged;
			} else {
				item.damage = invItem.maxDurability;
			}
		}
		if (additionalData && maxQuantity > 1) {
			throw new Error(`Inv item description error: ${id} quantity cannot be more than 1 with property additionalData`);
		}

		switch (additionalData) {
			case InventoryAdditionalData.WeaponData:
				appendEmptyWeaponData(item);
				break;
			default:
				break;
		}

		return item;
	};

	// binds id to function
	method.id = id;

	if (invItem.description) {
		method.description = DefinedLocalization.define(invItem.description);
	}

	// binds maxQuantity to function if is not provided the default value is used. if maxDurability exist item is not stackable
	const maxQuantity = method.maxQuantity = invItem.maxQuantity || (invItem.maxDurability ? 1 : INV_DEFAULT_STACK);
	if (maxQuantity > 0xFF) {
		// update inventory encoder src/ts/common/encoders/inventoryEncoder.ts
		throw new Error(`Exceeded max stack to high for item ${locale.default}`);
	}
	// binds inventory action to function if doesn't exist it binds None
	method.invAction = invItem.invAction || InvAction.None;

	// binds inventory flags to function if doesn't exist it binds None
	method.flags = invItem.flags || InventoryItemFlags.None;

	// hash
	method.hash = itemHash;
	// binds max durability if it exist to function
	if (invItem.maxDurability) {
		if (maxQuantity > 1) {
			throw new Error(`Item with durability cannot be stackable. Item "${id}"`);
		}
		method.maxDurability = invItem.maxDurability;
	}

	// binds holdableType if it exist to function
	if (invItem.holdableType) {
		method.holdableType = invItem.holdableType;

		// Add holdable items to holdable map for easier access
		for (const type of invItem.holdableType) {
			if (DEVELOPMENT && holdableMap.has(type)) {
				const name = getEntityTypeName(type);
				console.error(`Entity ${name} already has holdable type of ${id}`);
			}
			holdableMap.set(type, method as CreateInventoryItem);
		}
	}
	if (additionalData) {
		method.additionalData = additionalData;
	}

	// If client we bind icons to function it is not needed on server as that is visual representation of the item
	if (!SERVER) {
		if (!invItem.icon! && DEVELOPMENT) {
			console.error(`Inventory icon for ${id} does not exist!`);
		}
		method.icon = invItem.icon;
		method.displayedName = DefinedLocalization.define(locale);
	}

	inventoryItems.set(id, method as CreateInventoryItem);
	inventoryItemsHash.set(itemHash, method as CreateInventoryItem);
	return method as unknown as CreateInventoryItem<T>;
}

export function appendEmptyWeaponData(inv: InventoryItem<WeaponData>) {
	inv.data = {
		damage: 0,
		magazine: null,
		mode: FiringMode.Safe,
	};
}

export function sortInventory(inventory: InventoryObject) {
	const inv = cloneInventory(inventory);
	for (let i = 0; i < inventory.items.length; i++) {
		inventory.items[i] = null;
	}
	for (let i = 0; i < inv.items.length; i++) {
		if (inv.items[i]) {
			const def = getInventoryItemById(inv.items[i]!.id);
			if (def && def.maxDurability) {
				let added = false;
				for (let j = 0; j < inventory.items.length; j++) {
					if (!inventory.items[j]) {
						inventory.items[j] = inv.items[i];
						added = true;
						break;
					}
				}
				if (!added) {
					inventory.items.push(inv.items[i]);
				}
				inv.items[i] = null;
			} else {
				const stack = def && def.maxQuantity || INV_DEFAULT_STACK;
				for (let j = 0; j < inventory.items.length; j++) {
					const slot = inventory.items[j];
					if (!slot && def) {
						inventory.items[j] = inv.items[i];
						inv.items[i] = null;
						break;
					} else if (inv.items[i] && slot && slot.id === inv.items[i]!.id && slot.quantity < stack) {
						const howMuchCanAdd = stack - slot.quantity;
						const toAdd = Math.min(howMuchCanAdd, inv.items[i]!.quantity);
						slot.quantity += toAdd;
						inv.items[i]!.quantity -= toAdd;
						if (inv.items[i] && inv.items[i]!.quantity <= 0) {
							inv.items[i] = null;
							break;
						}
					}
				}
				if (inv.items[i] && inv.items[i]!.quantity && def) {
					inventory.items.push(inv.items[i]);
				}
			}
		}
	}
	return inventory;
}

export function getInventoryItemById(id: string): CreateInventoryItem | undefined {
	return inventoryItems.get(id);
}
export function getInventoryItemByHash(hash: number): CreateInventoryItem | undefined {
	return inventoryItemsHash.get(hash);
}

export function isOverStack(item: InventoryItem, count?: number) {
	if (count === undefined) {
		count = item.quantity;
	}
	return count > getMaxQuantity(item);
}

export function getMaxQuantity(item: InventoryItem): number {
	const createItemMethod = getInventoryItemById(item.id);
	return (createItemMethod && createItemMethod.maxQuantity) || INV_DEFAULT_STACK;
}

export function getInventoryIcon(item: InventoryItem): DrawableInstructions {
	const createItemMethod = inventoryItems.get(item.id);
	if (!createItemMethod) {
		if (DEVELOPMENT) {
			console.error(`Item ${item.id} does not exist!`);
		}
		return {
			sprite: sprites.missing_texture,
		};
	}
	return createItemMethod.icon as DrawableInstructions;
}

export function hasItemInInventory(item: InventoryItem, inventory: InventoryObject) {
	return !!inventory.items.find(i => i && i.id === item.id && i.damage === item.damage);
}
export function countItemInInventory(id: InventoryItem['id'], inventory: InventoryObject) {
	let count = 0;
	for (let i = 0; i < inventory.items.length; i++) {
		if (inventory.items[i] && inventory.items[i]!.id === id) {
			count += inventory.items[i]!.quantity;
		}
	}
	return count;
}

export function countItemsInInventoryByHash(hash: number, inventory: InventoryObject) {
	return countItemInInventory(inventoryItemsHash.get(hash)!.id, inventory);
}


export function canAddItemToInventory(inventoryItem: InventoryItem, inventory: InventoryObject, inventorySize: number) {
	const item = getInventoryItemById(inventoryItem.id);
	if (!item) {
		return false;
	}

	if (inventory.items.length < inventorySize) {
		return true;
	}
	let count = inventoryItem.quantity;
	for (let i = 0; i < inventorySize; i++) {
		if (!inventory.items[i]) {
			return true;
		} else if (inventory.items[i]!.id === inventoryItem.id) {
			const availableSpaces = item.maxQuantity! - inventory.items[i]!.quantity;
			count -= availableSpaces;
			if (count <= 0) {
				return true;
			}
		}
	}

	return false;
}

export function getInventorySlotsCount(level?: number) {
	return INVENTORY_ROW_SIZE + (INVENTORY_ROW_SIZE * getSupData(SUPPORTED_INV_ROWS, level));
}

export function getItemFromHoldable<T = undefined>(entityType: CreateEntityMethod['type']): CreateInventoryItem<T> | undefined {
	return holdableMap.get(entityType) as CreateInventoryItem<T> | undefined;
}

export function emptyInventory(size = getInventorySlotsCount()): InventoryObject {
	return {
		items: repeat(size, null)
	};
}

export function stringifyItems(items: (InventoryItem | null)[]) {
	const itemStrings: string[] = [];
	for (let i = 0; i < items.length; i++) {
		if (items[i]) {
			itemStrings.push(`[${items[i]!.id}(${items[i]!.quantity}${items[i]!.damage ? `:${items[i]!.damage}` : ''})]`);
		} else {
			itemStrings.push(`[]`);
		}
	}
	return `[${itemStrings.join(',')}]`;
}

export function stringifyInventory(inventory: InventoryObject) {
	return stringifyItems(inventory.items);
}


//Returns true if item has been added to inventory otherwise it returns false becurse inventory it's full
export function addOneItemToInventory(inventoryItem: InventoryItem, inventory: InventoryObject, inventorySize: number): boolean {
	const createInventoryItem = getInventoryItemById(inventoryItem.id);
	if (!createInventoryItem) {
		throw new Error(`Inventory item "${inventoryItem.id}" does not exist!`);
	}
	const maxQuantity = createInventoryItem.maxQuantity!;

	if (inventoryItem.damage) {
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

// Gets client inventory clone
export function cloneInventory(inventory: InventoryObject) {
	const inv = emptyInventory(inventory.items.length);
	for (let i = 0; i < inventory.items.length; i++) {
		const item = inventory.items[i];
		if (item) {
			const createItem = getInventoryItemById(item.id)!;
			if (createItem) {
				const clone = createItem(item.quantity, item.damage);
				if (item.data) {
					clone.data = { ...item.data };
				}
				inv.items[i] = clone;
			}
		} else {
			inv.items [i] = null;
		}
	}
	return inv;
}

//descriptions
const localeConsumable = 'Consumable item';
const localeConsumableRU = 'Употребляемый предмет';
const localeMelee = 'Melee weapon';
const localeMeleeRU = 'Ближний бой';
const localeInteractive = 'Interactive item';
const localeInteractiveRU = 'Интерактивный предмет';
const localeMedicine = 'Medicine';
const localeMedicineRU = 'Медицина';
const localeUnique = 'Unique item';
const localeUniqueRU = 'Уникальный предмет';
const newline = ', \n';

// Food
export const invApple = describeInventoryItem('apple', { default: 'Apple', ru: 'Яблоко' }, {
	holdableType: [entities.apple.type, entities.apple2.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.foodFruit_appleleaf,
		offset: { x: 1 }
	}
});
export const invAppleGreen = describeInventoryItem('apple_green', { default: 'Apple', ru: 'Яблоко'}, {
	holdableType: [entities.appleGreen.type, entities.appleGreen2.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.foodFruit_appleleaf,
		palletIndex: 1,
		offset: { x: 1 }
	}
});
export const invOrange = describeInventoryItem('orange', { default: 'Orange', ru: 'Апельсин'}, {
	holdableType: [entities.orange.type, entities.orange2.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.foodFruit_orange,
	}
});
export const invBanana = describeInventoryItem('banana', { default: 'Banana', ru: 'Банан'}, {
	holdableType: [entities.banana.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.foodFruit_banana,
		offset: { x: 1 }
	}
});
export const invPear = describeInventoryItem('pear', { default: 'Pear', ru: 'Груша'}, {
	holdableType: [entities.pear.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.foodFruit_pear,
	}
});
export const invMango = describeInventoryItem('mango', { default: 'Mango', ru: 'Манго'}, {
	holdableType: [entities.mango.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.foodFruit_mango,
	}
});
export const invLemon = describeInventoryItem('lemon', { default: 'Lemon', ru: 'Лимон'}, {
	holdableType: [entities.lemon.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.foodFruit_lemon,
	}
});
export const invLime = describeInventoryItem('lime', { default: 'Lime', ru: 'Лайм'}, {
	holdableType: [entities.lime.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.foodFruit_lemon,
		palletIndex: 1,
	}
});
export const invCarrot = describeInventoryItem('carrot', { default: 'Carrot', ru: 'Морковь'}, {
	holdableType: [entities.carrotHeld.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.carrot_hold,
		palletIndex: 1,
		offset: { x: 1, y: 1 }
	}
});
export const invCookie = describeInventoryItem('cookie', { default: 'Cookie', ru: 'Печенье'}, {
	holdableType: [entities.cookie.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.candy_cookie,
	}
});
export const invCookie2 = describeInventoryItem('cookie2', { default: 'Cookie pony', ru: 'Печенюшечная пони'}, {
	holdableType: [entities.cookiePony.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.candy_cookiePony,
	}
});
export const invCandyCane = describeInventoryItem('candy_cane', { default: 'Candy cane', ru: 'Леденец'}, {
	holdableType: [entities.candyCane1.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.candy_candyCane1,
	}
});
export const invCandyCane2 = describeInventoryItem('candy_cane2', { default: 'Candy cane', ru: 'Леденец'}, {
	holdableType: [entities.candyCane2.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.candy_candyCane2,
	}
});
export const invPizza1 = describeInventoryItem('pizza1', { default: 'Pizza', ru: 'Пицца'}, {
	holdableType: [entities.pizzaHeld1.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.pizza_pizzaMeat,
		offset: { x: 1 }
	}
});
export const invPizza2 = describeInventoryItem('pizza2', { default: 'Pizza', ru: 'Пицца'}, {
	holdableType: [entities.pizzaHeld2.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.pizza_pizzaPineapple,
		offset: { x: 1 }
	}
});
export const invPizzaSpoiled = describeInventoryItem('pizza_spoiled', { default: 'Pizza (spoiled)', ru: 'Пицца (тухлая)'}, {
	holdableType: [entities.pizzaHeld3.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.pizza_pizzaSpoiled,
		offset: { x: 1 }
	}
});
export const invBurger = describeInventoryItem('burger', { default: 'Burger', ru: 'Бургер'}, {
	holdableType: [entities.burgerHeld.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food_burgerWorld,
		offset: { x: 1 }
	}
});
export const invMuffin = describeInventoryItem('muffin', { default: 'Muffin', ru: 'Маффин'}, {
	holdableType: [entities.muffin1.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food_muffin1,
	}
});
export const invGrapes = describeInventoryItem('grapes_green', { default: 'Grapes (green)', ru: 'Виноград (зелёный)'}, {
	holdableType: [entities.grapesGreen[0].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_1,
		palletIndex: 1,
	}
});
export const invGrape = describeInventoryItem('grape_green', { default: 'Grape (green)', ru: 'Виноград (зелёный)'}, {
	holdableType: [entities.grapeGreen.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_one,
		palletIndex: 1,
	}
});
export const invGrapes2 = describeInventoryItem('grapes_purple', { default: 'Grapes (purple)', ru: 'Виноград (фиолетовый)'}, {
	holdableType: [entities.grapesPurple[0].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_1,
	}
});
export const invGrape2 = describeInventoryItem('grape_purple', { default: 'Grape (purple)', ru: 'Виноград (фиолетовый)'}, {
	holdableType: [entities.grapePurple.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_one,
	}
});

export const invGrapesGreenEaten1 = describeInventoryItem('grapes_green_eaten1', { default: 'Grapes (green)', ru: 'Виноград (зелёный)'}, {
	holdableType: [entities.grapesGreen[1].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_2,
		palletIndex: 1,
	}
});
export const invGrapesGreenEaten2 = describeInventoryItem('grapes_green_eaten2', { default: 'Grapes (green)', ru: 'Виноград (зелёный)'}, {
	holdableType: [entities.grapesGreen[2].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_3,
		palletIndex: 1,
		offset: { x: -1 }
	}
});
export const invGrapesGreenEaten3 = describeInventoryItem('grapes_green_eaten3', { default: 'Grapes (green)', ru: 'Виноград (зелёный)'}, {
	holdableType: [entities.grapesGreen[3].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_4,
		palletIndex: 1,
		offset: { x: -1 }
	}
});
export const invGrapesGreenEaten4 = describeInventoryItem('grapes_green_eaten4', { default: 'Grapes (green)', ru: 'Виноград (зелёный)'}, {
	holdableType: [entities.grapesGreen[4].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_5,
		palletIndex: 1,
		offset: { x: -1 }
	}
});
export const invGrapesGreenEaten5 = describeInventoryItem('grapes_green_eaten5', { default: 'Grapes (green)', ru: 'Виноград (зелёный)'}, {
	holdableType: [entities.grapesGreen[5].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_6,
		palletIndex: 1,
		offset: { x: -1 }
	}
});
export const invGrapesGreenEaten6 = describeInventoryItem('grapes_green_eaten6', { default: 'Grapes (green)', ru: 'Виноград (зелёный)'}, {
	holdableType: [entities.grapesGreen[6].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_7,
		palletIndex: 1,
		offset: { x: -1 }
	}
});
export const invGrapesPurpleEaten1 = describeInventoryItem('grapes_purple_eaten1', { default: 'Grapes (purple)', ru: 'Виноград (фиолетовый)'}, {
	holdableType: [entities.grapesPurple[1].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_2,
	}
});
export const invGrapesPurpleEaten2 = describeInventoryItem('grapes_purple_eaten2', { default: 'Grapes (purple)', ru: 'Виноград (фиолетовый)'}, {
	holdableType: [entities.grapesPurple[2].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_3,
		offset: { x: -1 }
	}
});
export const invGrapesPurpleEaten3 = describeInventoryItem('grapes_purple_eaten3', { default: 'Grapes (purple)', ru: 'Виноград (фиолетовый)'}, {
	holdableType: [entities.grapesPurple[3].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_4,
		offset: { x: -1 }
	}
});
export const invGrapesPurpleEaten4 = describeInventoryItem('grapes_purple_eaten4', { default: 'Grapes (purple)', ru: 'Виноград (фиолетовый)'}, {
	holdableType: [entities.grapesPurple[4].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_5,
		offset: { x: -1 }
	}
});
export const invGrapesPurpleEaten5 = describeInventoryItem('grapes_purple_eaten5', { default: 'Grapes (purple)', ru: 'Виноград (фиолетовый)'}, {
	holdableType: [entities.grapesPurple[5].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_6,
		offset: { x: -1 }
	}
});
export const invGrapesPurpleEaten6 = describeInventoryItem('grapes_purple_eaten6', { default: 'Grapes (purple)', ru: 'Виноград (фиолетовый)'}, {
	holdableType: [entities.grapesPurple[6].type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_7,
		offset: { x: -1 }
	}
});
export const invChicken = describeInventoryItem('chicken', { default: 'Chicken', ru: 'Курица'}, {
	holdableType: [entities.chicken1held.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food2_chicken1held,
	}
});
export const invChicken2 = describeInventoryItem('chicken2', { default: 'Chicken', ru: 'Курица'}, {
	holdableType: [entities.chicken1held2.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	maxQuantity: 16,
	invAction: InvAction.Hold,
	icon: {
		sprite: sprites.food2_chicken1held2,
	}
});
export const invChicken3 = describeInventoryItem('chicken3', { default: 'Chicken', ru: 'Курица'}, {
	holdableType: [entities.chicken1held3.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food2_chicken1held3,
	}
});
export const invPotato = describeInventoryItem('potato', { default: 'Potato', ru: 'Картофель'}, {
	holdableType: [entities.potato.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food3_potato,
	}
});
export const invRadish = describeInventoryItem('radish', { default: 'Radish', ru: 'Редис'}, {
	holdableType: [entities.radish.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food3_radish,
		offset: { y: 1 }
	}
});
export const invPumpkinSlice = describeInventoryItem('pumpkinslice', { default: 'Pumpkin', ru: 'Тыква'}, {
	holdableType: [entities.pumpkinSlice.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food3_pumpkin,
		//offset: { x: 1 }
	}
});
export const invTeapot = describeInventoryItem('teapot', { default: 'Teapot', ru: 'Чайник'}, {
	holdableType: [entities.teapot1held.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food_teapot1,
	}
});
export const invCondensedMilk = describeInventoryItem('condensed_milk', { default: 'Condensed milk', ru: 'Сгущёнка'}, {
	holdableType: [entities.sgushenka.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food3_sgushenka,
	}
});
export const invMug = describeInventoryItem('mug', { default: 'Mug', ru: 'Чашка'}, {
	holdableType: [entities.mug1Inv.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.drinksNew1_mug,
		offset: { x: 1, y: 1 }
	}
});
export const invMRE = describeInventoryItem('mre', { default: 'MRE', ru: 'ИРП'}, {
	holdableType: [entities.mre1.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food3_mreheld,
	}
});

// melee items
export const invKnife = describeInventoryItem('knife', { default: 'Knife', ru: 'Нож'}, {
	holdableType: [entities.combatKnife.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_combat_knife,
		offset: { x: 2 }
	}
});
export const invKnife2 = describeInventoryItem('knife2', { default: 'Knife', ru: 'Нож'}, {
	holdableType: [entities.combatKnifeBlood.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_combatknifeblood,
		offset: { x: 2 }
	}
});
export const invRazor = describeInventoryItem('razor', { default: 'Razor', ru: 'Лезвие'}, {
	holdableType: [entities.razor.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_razor,
		offset: { x: 2 }
	}
});
export const invCleaver = describeInventoryItem('cleaver', { default: 'Cleaver', ru: 'Тесак'}, {
	holdableType: [entities.cleaver.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_cleaver,
		offset: { x: 3, y: 1 }
	}
});
export const invBoard = describeInventoryItem('board', { default: 'Board', ru: 'Доска'}, {
	holdableType: [entities.board1.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_board1,
		offset: { x: 6 }
	}
});
export const invBoard2 = describeInventoryItem('board2', { default: 'Board (nails)', ru: 'Доска (гвозди)'}, {
	holdableType: [entities.board2.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_board2,
		offset: { x: 6 }
	}
});
export const invWrench = describeInventoryItem('wrench', { default: 'Wrench', ru: 'Разводной ключ'}, {
	holdableType: [entities.wrench.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_wrench,
		offset: { x: 3 }
	}
});
export const invPoolcue = describeInventoryItem('poolcue', { default: 'Poolcue', ru: 'Кий'}, {
	holdableType: [entities.poolcueheld.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.saloon_poolcueheld,
		offset: { x: -8 }
	}
});
export const invBat = describeInventoryItem('bat', { default: 'Bat', ru: 'Бита'}, {
	holdableType: [entities.baseballbat.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_baseballbat,
		offset: { x: 4 },
	}
});
export const invBat2 = describeInventoryItem('bat2', { default: 'Bat', ru: 'Бита'}, {
	holdableType: [entities.baseballbat1.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_baseballbat1,
		offset: { x: -4 },
	}
});
export const invBat3 = describeInventoryItem('bat3', { default: 'Bat (nails)', ru: 'Бита (гвозди)'}, {
	holdableType: [entities.baseballbat2.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_baseballbat2,
		offset: { x: -4 },
	}
});
export const invBaton = describeInventoryItem('baton', { default: 'Baton', ru: 'Дубинка'}, {
	holdableType: [entities.baton.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_baton,
	}
});
export const invHatchet = describeInventoryItem('hatchet', { default: 'Hatchet', ru: 'Топор'}, {
	holdableType: [entities.hatchet1.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_hatchet1,
		offset: { x: 2, y: 1 }
	}
});
export const invHatchet2 = describeInventoryItem('hatchet2', { default: 'Hatchet', ru: 'Топор'}, {
	holdableType: [entities.hatchet2.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_hatchet2,
		offset: { x: 3 }
	}
});
export const invMachete = describeInventoryItem('machete', { default: 'Machete', ru: 'Мачете'}, {
	holdableType: [entities.machetev1.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_machetev1,
		offset: { x: 5 }
	}
});
export const invMachete2 = describeInventoryItem('machete2', { default: 'Machete', ru: 'Мачете'}, {
	holdableType: [entities.machetev2.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_machetev2,
		offset: { x: 5 }
	}
});
export const invPan2 = describeInventoryItem('pan2', { default: 'Pan', ru: 'Сковорода'}, {
	holdableType: [entities.pan2.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_pan2,
		offset: {	x: 3 }
	}
});
export const invSledgeHammer = describeInventoryItem('sledge_hammer', { default: 'Sledge hammer', ru: 'Кувалда'}, {
	holdableType: [entities.sledgehammer.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_sledgehammer,
		offset: { x: 8 }
	}
});
export const invFireAxe = describeInventoryItem('fire_axe', { default: 'Fire axe', ru: 'Пожарный топор'}, {
	holdableType: [entities.fireaxe.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_fireaxe,
		offset: { x: 7 }
	}
});
export const invGolfclub = describeInventoryItem('gold_club', { default: 'Golf club', ru: 'Клюшка для гольфа'}, {
	holdableType: [entities.golfclub.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_golfclub,
		offset: { x: 6 }
	}
});
export const invHockeyStick = describeInventoryItem('hockey_stick', { default: 'Hockey stick', ru: 'Клюшка'}, {
	holdableType: [entities.hockeystick.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_hockeystick,
		offset: { x: 8 }
	}
});
export const invKatana = describeInventoryItem('katana', { default: 'Katana', ru: 'Катана'}, {
	holdableType: [entities.katana.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_katana,
		offset: { x: -1 }
	}
});
export const invRipper = describeInventoryItem('ripper', { default: 'Ripper', ru: 'Риппер'}, {
	holdableType: [entities.ripper.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.inventoryAnimated_ripper,
		offset: { x: 6 }
	}
});
export const invNukaSign = describeInventoryItem('nuka_sign', { default: 'Nuka sign', ru: 'Ядер-дробилка'}, {
	holdableType: [entities.nukaSign.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$icons_nukasignSmall,
		offset: {x: 11 },
		lightSprite: {
			color: 0xff401dff,
			sprite: sprites.light_inv_nukaSign,
			dx: 0,
			dy: 0,
	   }
	}
});
export const invSparkleSign = describeInventoryItem('sparkle_sign', { default: 'Sparkle sign', ru: 'Спаркл-дробилка'}, {
	holdableType: [entities.sparkleSign.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$icons_sparklesignSmall,
		offset: { x: 11 },
		lightSprite: {
			color: 0x8d2fadff,
			sprite: sprites.light_inv_sparkleSign,
			dx: 0,
			dy: 0,
	   }
	}
});
export const invStopSign = describeInventoryItem('stop_sign', { default: 'Stop sign', ru: 'Знак стоп'}, {
	holdableType: [entities.stopsign.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$icons_stopsignSmall,
		offset: { x: 10 }
	}
});
export const invSickle = describeInventoryItem('sickle', { default: 'Sickle', ru: 'Серп'}, {
	holdableType: [entities.sickle.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_serp,
		offset: { x: 1 }
	}
});
export const invKnifeSpear = describeInventoryItem('knifespear', { default: 'Knife spear', ru: 'Нож-копьё'}, {
	holdableType: [entities.knifeSpear.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$icons_knifespearSmall,
		offset: { x: 3 }
	}
});
export const invSpear = describeInventoryItem('spear', { default: 'Spear', ru: 'Копьё'}, {
	holdableType: [entities.spear.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$icons_spearSmall,
		offset: { x: 3 }
	}
});
export const invElectroProd = describeInventoryItem('electroprod', { default: 'Electric prod', ru: 'Электрическая погонялка'}, {
	holdableType: [entities.electroProd.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.inventoryAnimated_electroprod,
	}
});
export const invScythe = describeInventoryItem('scythe', { default: '🎃 Scythe', ru: '🎃 Коса'}, {
	holdableType: [entities.scythe.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$icons_scytheSmall,
		offset: { x: 3 }
	}
});
/*export const invMeleeBotVod = describeInventoryItem('meleebotvod', { default: 'Empty bottle', ru: 'Пустая бутылка'}, {
	holdableType: [entities.meleeBotVod.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_bottle_vodka,
		offset: { x: 4 }
	}
});
export const invMeleeBotVodSh = describeInventoryItem('meleebotvodsh', { default: 'Shattered bottle', ru: 'Разбитая бутылка'}, {
	holdableType: [entities.meleeBotVodSh.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_bottle_vodkashattered,
		offset: { x: 5 }
	}
});*/
// Ranged weapons
 export const invDiyPistol = describeInventoryItem<WeaponData>('diy_pistol', { default: 'Scrap pistol', ru: 'Самодельный пистолет'}, {
	holdableType: [entities.diypistol.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_diygun,
	}
}, InventoryAdditionalData.WeaponData);
export const invDiyRevolver = describeInventoryItem<WeaponData>('diy_revolver', { default: 'Scrap revolver', ru: 'Самодельный револьвер'}, {
	holdableType: [entities.diyrevolver.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_diyrevolver,
	}
}, InventoryAdditionalData.WeaponData);
export const invDiySmg = describeInventoryItem<WeaponData>('diy_smg', { default: 'Scrap SMG', ru: 'Самодельный ПП'}, {
	holdableType: [entities.diyscrap.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_scrap,
	}
}, InventoryAdditionalData.WeaponData);
export const inv10mmPistol = describeInventoryItem<WeaponData>('10mm_pistol', { default: '10mm pistol', ru: '10мм пистолет'}, {
	holdableType: [entities.pistol10mm.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_10mm,
	}
}, InventoryAdditionalData.WeaponData);
export const inv10mmSmg = describeInventoryItem<WeaponData>('10mm_smg', { default: '10mm SMG', ru: '10мм ПП'}, {
	holdableType: [entities.smg10mm.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_10mmsmg,
	}
}, InventoryAdditionalData.WeaponData);
export const inv127mmPistol = describeInventoryItem<WeaponData>('127mm_pistol', { default: '12.7mm pistol', ru: '12.7мм пистолет'}, {
	holdableType: [entities.mmpistol127.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_127mm,
	}
}, InventoryAdditionalData.WeaponData);
export const inv9mmPistol = describeInventoryItem<WeaponData>('9mm_pistol', { default: '9mm pistol', ru: '9мм пистолет'}, {
	holdableType: [entities.pistol9mm.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_9mm,
	}
}, InventoryAdditionalData.WeaponData);
export const inv9mmSmg = describeInventoryItem<WeaponData>('9mm_smg', { default: '9mm SMG', ru: '9мм ПП'}, {
	holdableType: [entities.smg9mm.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	maxDurability: 200,
	icon: {
		sprite: sprites.weprang_9mmsmg,
	}
}, InventoryAdditionalData.WeaponData);
export const inv44magnum = describeInventoryItem<WeaponData>('magnum44', { default: 'Magnum', ru: 'Магнум'}, {
	holdableType: [entities.magnum44.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_44magnum,
	}
}, InventoryAdditionalData.WeaponData);
export const invLaserPistol = describeInventoryItem<WeaponData>('laser_pistol', { default: 'Laser raygun', ru: 'Лазерный излучатель'}, {
	holdableType: [entities.laserpistol.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_laser,
		offset: { x: 1 }
	}
}, InventoryAdditionalData.WeaponData);
export const invPlasmaPistol = describeInventoryItem<WeaponData>('plasma_pistol', { default: 'Plasma blaster', ru: 'Плазменный бластер'}, {
	holdableType: [entities.plasmapistol.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_plasma,
		lightSprite: {
			color: 0x5cb14820,
			sprite: sprites.light_plasmagun,
			dx: 0,
			dy: 0,
	   }
	}
}, InventoryAdditionalData.WeaponData);
export const invFlareGun = describeInventoryItem('flare_gun', { default: 'Flare gun', ru: 'Сигнальный пистолет'}, {
	holdableType: [entities.flaregun.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_flaregun,
	}
});
// magazines
export const invMagazine /* TOFIX: RENAME THE VARIABLE */ = describeInventoryItem('magazine_1', { default: 'Ammo', ru: 'Патроны' }, {
	//holdableType: [entities.dummy.type],
	invAction: InvAction.None,
	maxQuantity: 1,
	maxDurability: 40,
	icon: {
		sprite: sprites.misc2_ammobox1,
	}
});

export const invKlykys = describeInventoryItem<WeaponData>('klykys', { default: 'NM-33 "Klykys"' }, {
	holdableType: [entities.wpn_mouth_Klykys.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNewMouth_b_klykys,
	}
}, InventoryAdditionalData.WeaponData);

// Battle saddle guns
export const invRifleFal = describeInventoryItem<WeaponData>('rifle-fal', { default: 'Assault rifle' }, {
	invAction: InvAction.Gun, // add this item in file `src\ts\common\battleSaddleMap.ts` for this to work
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_riflefal,
	}
}, InventoryAdditionalData.WeaponData);
export const invIf9 = describeInventoryItem<WeaponData>('if-9', { default: 'IF-9' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_if9,
	}
}, InventoryAdditionalData.WeaponData);
export const invRifle1 = describeInventoryItem<WeaponData>('rifle-1', { default: 'Rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle1,
	}
}, InventoryAdditionalData.WeaponData);
export const invRifle2 = describeInventoryItem<WeaponData>('rifle-2', { default: 'Rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle2,
	}
}, InventoryAdditionalData.WeaponData);
export const invSniper1 = describeInventoryItem<WeaponData>('sniper-1', { default: 'Snipe' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_sniper1,
	}
}, InventoryAdditionalData.WeaponData);
export const invGauss1 = describeInventoryItem<WeaponData>('gauss-1', { default: 'Gauss' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_gauss1,
	}
}, InventoryAdditionalData.WeaponData);
export const invMachineGun = describeInventoryItem<WeaponData>('machine-gun', { default: 'Machine gun' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_machinegun1,
	}
}, InventoryAdditionalData.WeaponData);
export const invMiniGun = describeInventoryItem<WeaponData>('mini-gun', { default: 'Mini gun' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_mini_gun,
	}
}, InventoryAdditionalData.WeaponData);
export const invMissileLuncher = describeInventoryItem<WeaponData>('missile-launcer', { default: 'Missile launcher' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_missilelauncher1,
	}
}, InventoryAdditionalData.WeaponData);
export const invIncinirator1 = describeInventoryItem<WeaponData>('inciniratori', { default: 'Incinirator' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_incinirator1,
	}
}, InventoryAdditionalData.WeaponData);
export const invPlasmaGun1 = describeInventoryItem<WeaponData>('plasma-gun1', { default: 'Plasma gun' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_plasmagun1,
	}
}, InventoryAdditionalData.WeaponData);
export const invGauss2 = describeInventoryItem<WeaponData>('gauss2', { default: 'Gauss' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_gauss2,
	}
}, InventoryAdditionalData.WeaponData);
export const invAssaultRifle1 = describeInventoryItem<WeaponData>('assault-rifle1', { default: 'Assault rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_assaultrifle1,
	}
}, InventoryAdditionalData.WeaponData);
export const invGrenadeLauncher = describeInventoryItem<WeaponData>('grenade-launcher', { default: 'Grenade Launcher' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_grenadelauncher,
	}
}, InventoryAdditionalData.WeaponData);
export const invAlienGun = describeInventoryItem<WeaponData>('alien-gun', { default: 'Alien gun' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_aliengun1,
	}
}, InventoryAdditionalData.WeaponData);
export const invAssaultRifleZebra1 = describeInventoryItem<WeaponData>('aassault-rifle-zebra1', { default: 'Assault rifle zebra' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_assaultriflezebra1,
	}
}, InventoryAdditionalData.WeaponData);
export const invAssaultRifleZebra2 = describeInventoryItem<WeaponData>('assault-rifle-zebra2', { default: 'Assault rifle zebra' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_assaultriflezebra2,
	}
}, InventoryAdditionalData.WeaponData);
export const invRifle3 = describeInventoryItem<WeaponData>('rifle3', { default: 'Rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle3,
	}
}, InventoryAdditionalData.WeaponData);
export const invAssaultRifle2 = describeInventoryItem<WeaponData>('assault-rifle', { default: 'Assault rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_assaultrifle2,
	}
}, InventoryAdditionalData.WeaponData);
export const invShotGun1 = describeInventoryItem<WeaponData>('shot-gun1', { default: 'Shotgun' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_shotgun1,
	}
}, InventoryAdditionalData.WeaponData);
export const invThompson = describeInventoryItem<WeaponData>('thompson', { default: 'Thompson' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_thompson,
	}
}, InventoryAdditionalData.WeaponData);
export const invInfiltrator = describeInventoryItem<WeaponData>('infiltrator', { default: 'Infiltrator' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_infiltrator,
	}
}, InventoryAdditionalData.WeaponData);
export const invGauss3 = describeInventoryItem<WeaponData>('gauss3', { default: 'Gauss' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_gauss3,
	}
}, InventoryAdditionalData.WeaponData);
export const invLaser1 = describeInventoryItem<WeaponData>('laser1', { default: 'Laser' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_laser1,
	}
}, InventoryAdditionalData.WeaponData);
export const invShotGun2 = describeInventoryItem<WeaponData>('shot-gun2', { default: 'Shotgun' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_shotgun2,
	}
}, InventoryAdditionalData.WeaponData);
export const invAntimaterielSniperRifle = describeInventoryItem<WeaponData>('antimateriel-sniper-rifle', { default: 'Antimateriel-sniper rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_antimaterielsniperrifle,
	}
}, InventoryAdditionalData.WeaponData);
export const invRifle4 = describeInventoryItem<WeaponData>('rifle4', { default: 'Rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle4,
	}
}, InventoryAdditionalData.WeaponData);
export const invRifle5 = describeInventoryItem<WeaponData>('rifle5', { default: 'Rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle5,
	}
}, InventoryAdditionalData.WeaponData);
export const invSniper2 = describeInventoryItem<WeaponData>('sniper-2', { default: 'Snipe' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_sniper2,
	}
}, InventoryAdditionalData.WeaponData);
export const invPpsh = describeInventoryItem<WeaponData>('ppsh', { default: 'ppsh' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_ppsh,
	}
}, InventoryAdditionalData.WeaponData);
export const invRifle6 = describeInventoryItem<WeaponData>('rifle6', { default: 'Rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle6,
	}
}, InventoryAdditionalData.WeaponData);
export const invShotGun3 = describeInventoryItem<WeaponData>('shot-gun3', { default: 'Shotgun' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_shotgun3,
	}
}, InventoryAdditionalData.WeaponData);
export const invBozar = describeInventoryItem<WeaponData>('bozar', { default: 'Bozar' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_bozar,
	}
}, InventoryAdditionalData.WeaponData);
export const invScrap = describeInventoryItem<WeaponData>('scrap', { default: 'Scrap' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_scrap1,
	}
}, InventoryAdditionalData.WeaponData);
export const invRifle7 = describeInventoryItem<WeaponData>('rifle7', { default: 'Rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle7,
	}
}, InventoryAdditionalData.WeaponData);
export const invMachineGun2 = describeInventoryItem<WeaponData>('machine-gun2', { default: 'Machine gun' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_machinegun2,
	}
}, InventoryAdditionalData.WeaponData);
export const invPaciencia = describeInventoryItem<WeaponData>('paciencia', { default: 'Paciencia' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_paciencia,
	}
}, InventoryAdditionalData.WeaponData);
export const invMcclean = describeInventoryItem<WeaponData>('mcclean', { default: 'rifle' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_unnamed18,
	}
}, InventoryAdditionalData.WeaponData);
export const invKrylorez = describeInventoryItem<WeaponData>('krylorez', { default: 'PPP-15 "Krylorez"' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_z_krylorez,
	}
}, InventoryAdditionalData.WeaponData);
export const invCheeselegs = describeInventoryItem<WeaponData>('cheeselegs', { default: 'M-26 "Cheeselegs"' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_g_cheeselegs,
	}
}, InventoryAdditionalData.WeaponData);
export const invVdokh = describeInventoryItem<WeaponData>('vdokh', { default: 'VZ-22 "Vdokh"' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_z_vdokh,
	}
}, InventoryAdditionalData.WeaponData);
export const invZdrada = describeInventoryItem<WeaponData>('zdrada', { default: 'Z-43 "Zdrada"' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_z_zdrada,
	}
}, InventoryAdditionalData.WeaponData);
export const invWonderthunder = describeInventoryItem<WeaponData>('wonderthunder', { default: 'W-7 "Wonderthunder"' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_p_wonderthunder,
	}
}, InventoryAdditionalData.WeaponData);
export const invScavvy = describeInventoryItem<WeaponData>('scavvy', { default: '"Scavvy"' }, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_no_scavvy,
	}
}, InventoryAdditionalData.WeaponData);
// Explosive weapons
export const invMolotov = describeInventoryItem('molotov', { default: 'Molotov', ru: 'Молотов'}, {
	holdableType: [entities.molotov.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepexp_molotov,
		offset: { x: 2 }
	}
});
export const invDynamite = describeInventoryItem('dynamite', { default: 'Dynamite', ru: 'Динамит'}, {
	holdableType: [entities.dynamite.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepexp_dynamite,
	}
});
export const invGrenade = describeInventoryItem('grenade', { default: 'Grenade', ru: 'Граната'}, {
	holdableType: [entities.grenade.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepexp_grenade2,
		offset: { x: -2 }
	}
});
// Misc items
export const invCigar1 = describeInventoryItem('cigar1', { default: 'Cigarette', ru: 'Сигарета'}, {
	holdableType: [entities.cigar1.type],
	description: { default: localeInteractive, ru: localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.cigar1,
	}
});
export const invCigar2 = describeInventoryItem('cigar2', { default: 'Cigarette', ru: 'Сигарета'}, {
	holdableType: [entities.cigar2.type],
	description: { default: localeInteractive, ru: localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.inventoryAnimated_cigar2,
		lightSprite: {
			color: 0xffc000fa,
			sprite: sprites.light_inv_cigar2,
			dx: 2,
			dy: 20,
	   }
	}
});
export const invCigar3 = describeInventoryItem('cigar3', { default: 'Cigarette butt', 'en-gb': 'Cigarette end', ru: 'Окурок'}, {
	holdableType: [entities.cigar3.type],
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.cigar3,
	}
});
export const invDuctTape = describeInventoryItem('duct_tape', { default: 'Duct tape', ru: 'Изолента'}, {
	holdableType: [entities.ducttape.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.mischeld1_ducttape,
		//offset: { x: 1 }
	}
});
export const invBlowtorch = describeInventoryItem('blowtorch', { default: 'Blowtorch', ru: 'Паяльник'}, {
	holdableType: [entities.blowtorch.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.mischeld1_blowtorch,
	}
});
export const invRose = describeInventoryItem('rose', { default: 'Rose', ru: 'Роза'}, {
	holdableType: [entities.rose.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.rose,
	}
});
export const invRope = describeInventoryItem('rope', { default: 'Rope', ru: 'Верёвка'}, {
	holdableType: [entities.rope.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.boat_rope,
	}
});


export const invLantern = describeInventoryItem('lantern', { default: 'Lantern', ru: 'Фонарь'}, {
	holdableType: [entities.lanternOn.type],
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.inventoryAnimated_lantern,
		lightSprite: {
			color: 0xffc000fa,
			sprite: sprites.light_inv_lantern,
			dx: 0,
			dy: 0,
	   }
	}
});

export const invCrystal = describeInventoryItem('crystal', { default: 'Crystal', ru: 'Кристалл'}, {
	holdableType: [entities.crystalHeld.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.crystals_held,
		lightSprite: {
			color: 0xdf6c5efa,
			sprite: sprites.light_crystals_held,
			dx: 7,
			dy: 4,
	   }
	}
});
export const invPickaxe = describeInventoryItem('pickaxe', { default: 'Pickaxe', ru: 'Кирка'}, {
	holdableType: [entities.pickaxe.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.pickaxe,
		offset: { x: 3 }
	}
});
export const invMedkit = describeInventoryItem('medkit', { default: 'Medkit', ru: 'Аптечка'}, {
	holdableType: [entities.heldMedkit1.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.misc6_medkitHeld1,
	}
});
export const invMedkit2 = describeInventoryItem('medkit2', { default: 'Medkit', ru: 'Medkit'}, {
	holdableType: [entities.heldMedkit2.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.misc6_medkitHeld2,
	}
});
export const invBookRed = describeInventoryItem('book_red', { default: 'Book', ru: 'Книга'}, {
	holdableType: [entities.bookHeldRed.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.books_held,
		palletIndex: 4,
	}
});
export const invBookBrown = describeInventoryItem('book_brown', { default: 'Book', ru: 'Книга'}, {
	holdableType: [entities.bookHeldBrown.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.books_held,
		palletIndex: 3,
	}
});
export const bookHeldGreen = describeInventoryItem('book_green', { default: 'Book', ru: 'Книга'}, {
	holdableType: [entities.bookHeldGreen.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.books_held,
		palletIndex: 1,
	}
});
export const invBookBlue = describeInventoryItem('book_blue', { default: 'Book', ru: 'Книга'}, {
	holdableType: [entities.bookHeldBlue.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.books_held,
		palletIndex: 0,
	}
});
export const invBookPurple = describeInventoryItem('book_purple', { default: 'Book', ru: 'Книга'}, {
	holdableType: [entities.bookHeldPurple.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.books_held,
		palletIndex: 2,
	}
});
export const invFlare = describeInventoryItem('flare', { default: 'Flare (burning)', ru: 'Файер (горящий)'}, {
	holdableType: [entities.flare1.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.inventoryAnimated_flare1,
		offset: { x: 3 },
		/*lightSprite: {
			color: 0xff0000ff,
			sprite: sprites.light_inv_flare,
			dx: 0,
			dy: 0,
	   }*/
	}
});
export const invFlare2 = describeInventoryItem('flare2', { default: 'Flare (burning)', ru: 'Файер (горящий)'}, {
	holdableType: [entities.flare2.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.inventoryAnimated_flare2,
		offset: { x: 3 },
		/*lightSprite: {
			color: 0xff0000ff,
			sprite: sprites.light_inv_flare,
			dx: 0,
			dy: 0,
	   }*/
	}
});
export const invFlareOff = describeInventoryItem('flareoff1', { default: 'Flare', ru: 'Файер'}, {
	holdableType: [entities.flareOff1.type],
	description: { default: localeInteractive, ru: localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.flareoff1,
	}
});
export const invFlareOff2 = describeInventoryItem('flareoff2', { default: 'Flare', ru: 'Файер'}, {
	holdableType: [entities.flareOff2.type],
	description: { default: localeInteractive, ru: localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.flareoff2,
	}
});
export const invExtinguisher = describeInventoryItem('extinguisher', { default: 'Extinguisher', ru: 'Огнетушитель'}, {
	holdableType: [entities.extinguisher1held.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.mischeld1_extinguisherheld,
	}
});
export const invClipboard = describeInventoryItem('clipboard', { default: 'Clipboard', ru: 'Планшет'}, {
	holdableType: [entities.clipboardheld.type],
	invAction: InvAction.Hold,
	maxQuantity: 8,
	icon: {
		sprite: sprites.clipboardheld,
	}
});
export const invSyringeRed = describeInventoryItem('syringe_red', { default: 'Syringe (red)', ru: 'Шприц (красный)'}, {
	holdableType: [entities.syringered.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.syringe_red,
		offset: { y: 1 }
	}
});
export const invSyringeOrange = describeInventoryItem('syringe_orange', { default: 'Syringe (orange)', ru: 'Шприц (оранжевый)'}, {
	holdableType: [entities.syringeorange.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.syringe_orange,
		offset: { y: 1 }
	}
});
export const invSyringeBlue = describeInventoryItem('syringe_blue', { default: 'Syringe (blue)', ru: 'Шприц (синий)'}, {
	holdableType: [entities.syringeblue.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.syringe_blue,
		offset: { y: 1 }
	}
});
export const invSyringeGreen = describeInventoryItem('syringe_green', { default: 'Syringe (green)', ru: 'Шприц (зелёный)'}, {
	holdableType: [entities.syringegreen.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.syringe_green,
		offset: { y: 1 }
	}
});
export const invChemRed = describeInventoryItem('chem_red', { default: 'Chemlight (red)', ru: 'Химсвет (красный)'}, {
	holdableType: [entities.chemlightRed.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.chemlight_red,
		lightSprite: {
			color: 0xff2e00fa,
			sprite: sprites.light_inv_chemlight,
			dx: -7,
			dy: 0,
	   }
	}
});
export const invChemGreen = describeInventoryItem('chem_green', { default: 'Chemlight (green)', ru: 'Химсвет (зелёный)'}, {
	holdableType: [entities.chemlightGreen.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.chemlight_green,
		lightSprite: {
			color: 0x01f118fa,
			sprite: sprites.light_inv_chemlight,
			dx: -7,
			dy: 0,
	   }
	}
});
export const invChemYellow = describeInventoryItem('chem_yellow', { default: 'Chemlight (yellow)', ru: 'Химсвет (жёлтый)'}, {
	holdableType: [entities.chemlightYellow.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.chemlight_yellow,
		lightSprite: {
			color: 0xffd700fa,
			sprite: sprites.light_inv_chemlight,
			dx: -7,
			dy: 0,
	   }
	}
});
export const invChemBlue = describeInventoryItem('chem_blue', { default: 'Chemlight (blue)', ru: 'Химсвет (синий)'}, {
	holdableType: [entities.chemlightBlue.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.chemlight_blue,
		lightSprite: {
			color: 0x0062fffa,
			sprite: sprites.light_inv_chemlight,
			dx: -7,
			dy: 0,
	   }
	}
});
export const invPotionRed = describeInventoryItem('potion_red', { default: 'Potion (red)', ru: 'Зелье (красное)'}, {
	holdableType: [entities.potionred.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		palletIndex: 1,
		sprite: sprites.potions_potion,
		offset: { x: 1 }
	}
});
export const invPotionPurple = describeInventoryItem('potion_purple', { default: 'Potion (purple)', ru: 'Зелье (фиолетовое)'}, {
	holdableType: [entities.potionpurple.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		palletIndex: 4,
		sprite: sprites.potions_potion,
		offset: { x: 1 }
	}
});
export const invPotionMagenta = describeInventoryItem('potion_magenta', { default: 'Potion (magenta)', ru: 'Зелье (магентовое)'}, {
	holdableType: [entities.potionmagenta.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		palletIndex: 3,
		sprite: sprites.potions_potion,
		offset: { x: 1 }
	}
});
export const invPotionOrange = describeInventoryItem('potion_orange', { default: 'Potion (orange)', ru: 'Зелье (оранжевое)'}, {
	holdableType: [entities.potionorange.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		palletIndex: 2,
		sprite: sprites.potions_potion,
		offset: { x: 1 }
	}
});
export const invPotionGreen = describeInventoryItem('potion_green', { default: 'Potion (green)', ru: 'Зелье (зелёное)'}, {
	holdableType: [entities.potiongreen.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.potions_potion,
		offset: { x: 1 }
	}
});

export const invBandagesClean = describeInventoryItem('bandages_clean', { default: 'Bandages (clean)', ru: 'Бинт (чистый)'}, {
	holdableType: [entities.bandagesHeldClean.type],
	invAction: InvAction.Hold,
	maxQuantity: 8,
	icon: {
		sprite: sprites.misc7_bandages_clean,
	}
});
export const invBandagesDirty = describeInventoryItem('bandages_dirty', { default: 'Bandages (dirty)', ru: 'Бинт (грязный)'}, {
	holdableType: [entities.bandagesHeldDirty.type],
	invAction: InvAction.Hold,
	maxQuantity: 8,
	icon: {
		sprite: sprites.misc7_bandages_dirty,
	}
});

// previous state counters
//toys
export const invGift = describeInventoryItem('gift', { default: '🎄 Gift (Toy)', ru: '🎄 Подарок (игрушка)'}, {
	holdableType: [entities.gift1Held.type],
	description: { default: 'Toy accessory' + newline +  localeInteractive, ru: 'Игрушка на голову' + newline +  localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 8,
	icon: {
		sprite: sprites.gift_small,
		palletIndex: 0
	}
});
//weapons
export const invGiftWeapons = describeInventoryItem('gift-weapons', { default: '🎄 Gift (Weapon)', ru: '🎄 Подарок (оружие)'}, {
	holdableType: [entities.gift3Held.type],
	description: { default: 'Festive weapon' + newline +  localeInteractive, ru: 'Праздничное оружие' + newline +  localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 8,
	icon: {
		sprite: sprites.gift_small,
		palletIndex: 3
	}
});
//random
export const invGiftRandomItem = describeInventoryItem('gift-random-item', { default: '🎄 Gift (Item)', ru: '🎄 Подарок (предмет)'}, {
	holdableType: [entities.gift2Held.type],
	description: { default: 'Random item' + newline + localeInteractive, ru: 'Случайный предмет' + newline +  localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 8,
	icon: {
		sprite: sprites.gift_small,
		palletIndex: 1
	}
});
//legacy
export const invGiftLegacy = describeInventoryItem('gift-legacy', { default: '⭐ Gift (Legacy)', ru: '⭐ Подарок'}, {
	holdableType: [entities.gift5Held.type, entities.gift6.type], //gift6 is only a temp placeholder to fix old pony saves
	description: { default: 'Legacy Gift' + newline +  localeInteractive, ru: 'Наследственный подарок' + newline +  localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 8,
	icon: {
		sprite: sprites.gift_smallAlt,
	}
});
export const invCandyCorn = describeInventoryItem('candy-corn', { default: '🎃 Candy Corn', ru: '🎃 Кукурузная Конфета'}, {
	holdableType: [entities.candyCorn.type],
	description: { default: 'Toy accessory' + newline +  localeInteractive, ru: 'Игрушка на голову' + newline +  localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 8,
	icon: {
		sprite: sprites.halloween2024_candycorn
	}
});
export const invConfetti = describeInventoryItem('confetti', { default: '🎄 Confetti', ru: '🎄 Конфетти'}, {
	holdableType: [entities.confettiGun.type],
	description: { default: localeInteractive, ru: localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.gun_confetti,
	}
});
export const invMintAlts = describeInventoryItem('mint_als', { default: 'Mint-als', ru: 'Минт-алки'}, {
	holdableType: [entities.candy1.type, entities.candy2.type],
	description: { default: localeInteractive, ru: localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.mintal1,
	}
});
export const invWater = describeInventoryItem('water', { default: 'Water', ru: 'Вода'}, {
	holdableType: [entities.waterInv.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.drinksNew1_water,
		offset: { y: 1 }
	}
});
export const invBeer = describeInventoryItem('beer', { default: 'Beer', ru: 'Пиво'}, {
	holdableType: [entities.bottle1Inv.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.drinksNew1_beer,
		offset: { y: 1 }
	}
});
export const invBeer2 = describeInventoryItem('beer2', { default: 'Beer', ru: 'Пиво'}, {
	holdableType: [entities.bottle2Inv.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.drinksNew1_beer,
		palletIndex: 1,
		offset: { y: 1 }
	}
});
export const invWhiskey = describeInventoryItem('whiskey', { default: 'Whiskey', ru: 'Виски'}, {
	holdableType: [entities.whiskey1Inv.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.drinksNew1_whiskey,
	}
});
export const invVodka = describeInventoryItem('vodka', { default: 'Vodka', ru: 'Водка'}, {
	holdableType: [entities.vodka1Inv.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.drinksNew1_vodka,
	}
});
export const invEvergrain = describeInventoryItem('evergrain', { default: 'Evergrain', ru: 'Эвергрейн'}, {
	holdableType: [entities.evergrain1Inv.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.drinksNew1_evergrain,
	}
});

export const invMeatStickEmpty = describeInventoryItem('meat_stick_empty_1', { default: 'Stick', ru: 'Палка'}, {
	holdableType: [entities.stick1empty.type],
	description: { default: localeMelee + newline + localeInteractive, ru: localeMeleeRU + newline + localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.meat_stick1empty,
		offset: {
			x: 5,
		}
	}
});
export const invMeatStick2Empty = describeInventoryItem('meat_stick_empty_2', { default: 'Stick', ru: 'Палка'}, {
	holdableType: [entities.stick2empty.type],
	description: { default: localeMelee + newline + localeInteractive, ru: localeMeleeRU + newline + localeInteractiveRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.meat_stick2empty,
		offset: {
			x: 5,
		}
	}
});

export const invMeatStick1Meat = describeInventoryItem('meat_on_stick_1_1', { default: 'Meat on stick', ru: 'Шашлык'}, {
	holdableType: [entities.stick1meat1.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.meat_stick1meat1,
		offset: {
			x: 5,
		}
	}
});
export const invMeatStick1Meat2 = describeInventoryItem('meat_on_stick_1_2', { default: 'Meat on stick (Cooked)', ru: 'Шашлык'}, {
	holdableType: [entities.stick1meat2.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.meat_stick1meat1,
		palletIndex: 1,
		offset: {
			x: 5,
		}
	}
});

export const invMeatStick2Meat = describeInventoryItem('meat_on_stick_2_1', { default: 'Meat on stick', ru: 'Шашлык'}, {
	holdableType: [entities.stick2meat1.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.meat_stick2meat1,
		offset: {
			x: 5,
		}
	}
});
export const invMeatStick2Meat2 = describeInventoryItem('meat_on_stick_2_2', { default: 'Meat on stick (Cooked)', ru: 'Шашлык'}, {
	holdableType: [entities.stick2meat2.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.meat_stick2meat1,
		palletIndex: 1,
		offset: {
			x: 5,
		}
	}
});
export const invSparkleCola = describeInventoryItem('sparklecola1', { default: 'Sparkle-Cola', ru: 'Спаркл-Кола'}, {
	holdableType: [entities.sparklecola1Inv.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.drinksNew1_sparklecola,
		offset: { y: 1 }
	}
});
export const invDrinkPink = describeInventoryItem('drinkpink1', { default: 'Sugar Bomb', ru: 'Сахарная Бомба'}, {
	holdableType: [entities.drinkpink1Inv.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.drinksNew1_sugarbombs,
	}
});
export const invLemonade = describeInventoryItem('lemonade2', { default: 'Lemonade', ru: 'Лимонад'}, {
	holdableType: [entities.lemonade2Inv.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.drinksNew1_lemonade,
	}
});
export const invDrapis = describeInventoryItem('drapis', { default: 'Drapis', ru: 'Драпис'}, {
	holdableType: [entities.drapis1Inv.type],
	description: { default: localeConsumable, ru: localeConsumableRU },
	invAction: InvAction.Hold,
	maxQuantity: 64,
	icon: {
		sprite: sprites.drinksNew1_drapis,
		offset: { y: 1 }
	}
});

//holidays special
export const invXmasHockeyStick = describeInventoryItem('xmas_hockey_stick', { default: '🎄 Hockey stick', ru: '🎄 Клюшка'}, {
	holdableType: [entities.xmashockeystick.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmelxmas_hockeystick,
		offset: { x: 8 },
		lightSprite: {
			color: 0xf5e065ff,
			sprite: sprites.light_xmas_hockeystick,
			dx: 9,
			dy: 2,
	   }
	},
});
export const invXmasBaseballBat = describeInventoryItem('xmas_baseball_bat', { default: '🎄 Bat', ru: '🎄 Бита'}, {
	holdableType: [entities.baseballbatxmas.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmelxmas_baseballbat1,
		offset: { x: -4 }
	}
});
export const invXmasCandyCane1 = describeInventoryItem('xmas_candy_cane_1', { default: '🎄 Candy cane', ru: '🎄 Леденец'}, {
	holdableType: [entities.xmascandystick1.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmelxmas_candystick1,
		offset: { x: 4, y: 1 }
	}
});
export const invXmasCandyCane2 = describeInventoryItem('xmas_candy_cane_2', { default: '🎄 Candy cane', ru: '🎄 Леденец'}, {
	holdableType: [entities.xmascandystick2.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmelxmas_candystick2,
		offset: { x: 4, y: 1 }
	}
});
export const invXmasGolfClub = describeInventoryItem('xmas_golf_club', { default: '🎄 Golf Club', ru: '🎄 Клюшка для гольфа'}, {
	holdableType: [entities.xmasgolfclub.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmelxmas_golfclub,
		offset: { x: 6 }
	}
});
export const invXmasKnifeSpear = describeInventoryItem('xmas_knifespear', { default: '🎄 Knife spear', ru: '🎄 Нож-копьё'}, {
	holdableType: [entities.xmasknifeSpear.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmelxmas_knifespearSmall,
		offset: { x: 3 }
	}
});
export const invXmasStopSign = describeInventoryItem('xmas_stop_sign', { default: '🎄 Stop sign', ru: '🎄 Знак стоп'}, {
	holdableType: [entities.xmasstopsign.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmelxmas_stopsignSmall,
		offset: { x: 10 },
		lightSprite: {
			color: 0xffffffff,
			sprite: sprites.light_xmas_stopsignSmall,
			dx: 0,
			dy: 0,
	   }
	}
});
//unique loot
export const invWpnMeleeUniqueKrivbekhavi = describeInventoryItem('wpn_melee_unique_krivbekhavi', { default: '🎃 Krivbekhavi', ru: '🎃 Кривбекчави'}, {
	holdableType: [entities.wpnMeleeUniqueKrivbekhavi.type],
	description: { default: localeMelee + newline + localeUnique, ru: localeMeleeRU + newline + localeUniqueRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_grippa_looted,
		offset: { x: 2 },
		light: {
 			color: 0x3cfe43ff,
 			dx: -8,
 			dy: -3,
 			h: 20,
 			w: 40
 		},
 		lightSprite: {
 			color: 0x3cfe43ff,
 			sprite: sprites.light_grippa_looted,
 			dx: 9,
 			dy: 2,
		}
	}
});
export const invWpnMeleeUniqueXmasTree = describeInventoryItem('wpn_melee_unique_xmas_tree', { default: '🎃 Spruce', ru: '🎃 Ёлка'}, {
	holdableType: [entities.wpnMeleeUniqueXmasTree.type],
	description: { default: localeMelee + newline + localeUnique, ru: localeMeleeRU + newline + localeUniqueRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.xmasTreeTiny_weapon,
		offset: { x: 2 },
		light: {
 			color: 0xe6d33afa,
 			dx: -20,
 			dy: -12,
 			h: 60,
 			w: 140
 		},
 		lightSprite: {
 			color: 0xe6d33afa,
 			sprite: sprites.light_xmasTreeTiny_weapon,
 			dx: 9,
 			dy: 2,
		}
	}
});
//new
export const invMedicineCarex = describeInventoryItem('medicine_carex', { default: '⚕ CareX', ru: '⚕ CareX'}, {
	holdableType: [entities.medicineCarex.type],
	description: { default: localeMedicine, ru: localeMedicineRU },
	invAction: InvAction.Hold,
	maxQuantity: 8,
	icon: {
		sprite: sprites.carex_icon,
		light: {
 			color: 0xc5003aff,
 			dx: -6,
 			dy: -5,
 			h: 54,
 			w: 50
 		},
 		lightSprite: {
 			color: 0xc5003aff,
 			sprite: sprites.light_carex_icon,
 			dx: 5,
 			dy: 2,
		}
	}
});
//legacy
export const invLetter = describeInventoryItem('letter', { default: '⭐ Legacy Letter', ru: '⭐ Письмо'}, {
	holdableType: [entities.letter.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.letter,
	}
});
export const invPan = describeInventoryItem('pan', { default: '⭐ Legacy Pan', ru: '⭐ Сковорода'}, {
	holdableType: [entities.pan.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$blunt_pan,
		offset: { x: 4 }
	}
});
export const invCapPick = describeInventoryItem('cap_pick', { default: '⭐ Legacy Cap', ru: '⭐ Устаревшая крышка'}, {
	holdableType: [entities.capPick.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.cap_pick
	}
});
export const invCrystalLantern = describeInventoryItem('crystal_lantern', { default: '⭐ Legacy Crystal lantern', ru: '⭐ Кристальный фонарь'}, {
	holdableType: [entities.crystalLantern.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.crystal_lantern,
		lightSprite: {
			color: 0xdf6c5efa,
			sprite: sprites.light_crystal_lantern,
			dx: 4,
			dy: 15,
	   },
	   offset: { x: 1 }
	}
});
export const invSkullLantern = describeInventoryItem('skull_lantern', { default: '⭐ Legacy Skull Lantern', ru: '⭐ Наследие любовного письма'}, {
	holdableType: [entities.jackoLanternOn.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.halloween_skeleon,
		light: {
 			color: 0x80281eff,
 			dx: 0,
 			dy: 0,
 			h: 192,
 			w: 144
 		},
 		lightSprite: {
 			color: 0xff7373ff,
 			sprite: sprites.light_skeleon,
 			dx: 6,
 			dy: 10,
		}
	}
});
export const invPizza = describeInventoryItem('pizza', { default: '⭐ Legacy Pizza', ru: '⭐ Традиционная пицца'}, {
	holdableType: [entities.pizzaHeld0.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.pizza_pizza
	}
});
export const invKitchenKnife = describeInventoryItem('kitchen_knife', { default: '⭐ Legacy Kitchen knife', ru: '⭐ Кухонный нож'}, {
	holdableType: [entities.knife.type],
	description: { default: localeMelee, ru: localeMeleeRU },
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel$sharp_knife,
		offset: { x: 3 }
	}
});
export const invAlienBlaster = describeInventoryItem('alien_blaster', { default: '⭐ Legacy Blaster', ru: '⭐ Устаревший бластер'}, {
	holdableType: [entities.alienBlaster.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_alienblaster,
		offset: { x: -2 }
	}
});
export const invEnegryRifle = describeInventoryItem('energy_rifle', { default: '⭐ Legacy Energy Rifle', ru: '⭐ Устаревшая энергетическая винтовка'}, {
	holdableType: [entities.enegryRifle.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_energyrifle,
		offset: { x: 2 }
	}
});

if (DEVELOPMENT) {
	describeInventoryItem('op_ban_hammer', { default: 'Ban hammer' }, {
		holdableType: [entities.wpn999.type],
		invAction: InvAction.Hold,
		flags: InventoryItemFlags.CannotDropOnPublicMap | InventoryItemFlags.CannotDropOnPrivateMap | InventoryItemFlags.ForbidSelling,
		maxQuantity: 1,
		icon: {
			offset: {
				x: 7
			},
			sprite: sprites.admin_banhammer,
			light: {
				 color: 0xef0000fa,
				 dx: -17,
				 dy: -13,
				 h: 100,
				 w: 130
			 },
		}
	});
}


if (DEVELOPMENT) {
	// test item with durability, only appears in development...
	describeInventoryItem('leaf-with-durability', { default: 'Leaf', ru: 'Листочек'}, { // DEVNOTE: You do not need to translte dev items
		invAction: InvAction.Hold,
		holdableType: [entities.leaves1.type],
		icon: {
			sprite: sprites.leaf_1,
		},
		maxDurability: 200,
	});
	describeInventoryItem('test-description', { default: 'Description tester'}, {
		description: { default: 'aaaaaaa', ru: 'aaaaa' },
		invAction: InvAction.None,
		icon: {
			sprite: sprites.leaf_1,
		},
	});

	describeInventoryItem('test-description-new-lines', { default: 'Description tester'}, {
		description: { default: 'Lorem ipsum dolor sit amet,\nconsectetur adipiscing elit,\nsed do eiusmod tempor\nincididunt\nut\nlabore\net\ndolore\nmagna\naliqua.' },
		invAction: InvAction.None,
		icon: {
			sprite: sprites.leaf_1,
		},
	});

}
