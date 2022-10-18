import { InvAction, InventoryItem, CreateEntityMethod, CreateInventoryItem, InventoryItemFlags, InvItemDes, DrawableInstructions, InventoryObject, WeaponData, InventoryAdditionalData, FiringMode } from './interfaces';
import * as sprites from '../generated/sprites';
import * as entities from '../common/entities';
import { getEntityTypeName } from '../common/entities';
import { INVENTORY_ROW_SIZE, INV_DEFAULT_STACK, SUPPORTED_INV_ROWS } from './constants';
import { definedLocalization } from '../client/gameUtils';
import { LocalizedText } from './localization';

export const inventoryItems = new Map<string, CreateInventoryItem>();
export const holdableMap = new Map<number, CreateInventoryItem>();

// Function return function for creating an inventory item and binds inventory item properties to function
function describeInventoryItem<T = undefined>(id: string, locale: LocalizedText, invItem: Omit<InvItemDes, 'displayedName' | 'id' | 'additionalData'>,
												additionalData = InventoryAdditionalData.None): CreateInventoryItem<T> {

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
			if (damaged !== undefined) {
				if (invItem.maxDurability < damaged) {
					DEVELOPMENT && console.warn(`Create inventory item: Damage too high "${damaged}" allowed "${invItem.maxDurability}"`);
					damaged	= invItem.maxDurability;
				} else if (damaged <= 0) {
					DEVELOPMENT && console.warn(`Create inventory item: Damage too low "${damaged}"`);
					damaged	= 1;
				}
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

	// binds maxQuantity to function if is not provided the default value is used. if maxDurability exist item is not stackable
	const maxQuantity = method.maxQuantity = invItem.maxQuantity || (invItem.maxDurability ? 1 : INV_DEFAULT_STACK);

	// binds inventory action to function if doesn't exist it binds None
	method.invAction = invItem.invAction || InvAction.None;

	// binds inventory flags to function if doesn't exist it binds None
	method.flags = invItem.flags || InventoryItemFlags.None;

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
		method.displayedName = definedLocalization.define(locale);
	}

	inventoryItems.set(id, method as CreateInventoryItem);
	return method as CreateInventoryItem<T>;
}

export function appendEmptyWeaponData(inv: InventoryItem<WeaponData>) {
	inv.data = {
		damage: 0,
		magazine: null,
		mode: FiringMode.Safe,
	};
}

export function getInventoryItemById(id: string): CreateInventoryItem | undefined {
	return inventoryItems.get(id);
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
	return !!inventory.items.find(i => i && i.id === item.id && i.damage === i.damage);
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

export function getInventorySlotsCount(supporterLevel: number) {
	switch (supporterLevel) {
		case 1: return INVENTORY_ROW_SIZE + (INVENTORY_ROW_SIZE * SUPPORTED_INV_ROWS.supporter1);
		case 2: return INVENTORY_ROW_SIZE + (INVENTORY_ROW_SIZE * SUPPORTED_INV_ROWS.supporter2);
		case 3: return INVENTORY_ROW_SIZE + (INVENTORY_ROW_SIZE * SUPPORTED_INV_ROWS.supporter3);
		default:
			break;
	}
	return INVENTORY_ROW_SIZE + (INVENTORY_ROW_SIZE * SUPPORTED_INV_ROWS.default);
}

export function getItemFromHoldable<T = undefined>(entityType: CreateEntityMethod['type']): CreateInventoryItem<T> | undefined {
	return holdableMap.get(entityType) as CreateInventoryItem<T> | undefined;
}
// Food
export const invApple = describeInventoryItem('apple', { default: 'Apple', ru: 'Яблоко' }, {
	holdableType: [entities.apple.type, entities.apple2.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.apple_1,
	}
});
export const invAppleGreen = describeInventoryItem('apple_green', { default: 'Apple', ru: 'Яблоко'}, {
	holdableType: [entities.appleGreen.type, entities.appleGreen2.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.apple_1,
		palletIndex: 1,
	}
});
export const invOrange = describeInventoryItem('orange', { default: 'Orange', ru: 'Апельсин'}, {
	holdableType: [entities.orange.type, entities.orange2.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.orange_2,
	}
});
export const invBanana = describeInventoryItem('banana', { default: 'Banana', ru: 'Банан'}, {
	holdableType: [entities.banana.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.banana,
	}
});
export const invPear = describeInventoryItem('pear', { default: 'Pear', ru: 'Груша'}, {
	holdableType: [entities.pear.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.pear,
	}
});
export const invMango = describeInventoryItem('mango', { default: 'Mango', ru: 'Манго'}, {
	holdableType: [entities.mango.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.mango,
	}
});
export const invLemon = describeInventoryItem('lemon', { default: 'Lemon', ru: 'Лимон'}, {
	holdableType: [entities.lemon.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.lemon_1,
	}
});
export const invLime = describeInventoryItem('lime', { default: 'Lime', ru: 'Лайм'}, {
	holdableType: [entities.lime.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.lemon_1,
		palletIndex: 1,
	}
});
export const invCarrot = describeInventoryItem('carrot', { default: 'Carrot', ru: 'Морковь'}, {
	holdableType: [entities.carrotHeld.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.carrot_hold,
		palletIndex: 1,
	}
});
export const invCookie = describeInventoryItem('cookie', { default: 'Cookie', ru: 'Печенье'}, {
	holdableType: [entities.cookie.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.cookie,
	}
});
export const invCookie2 = describeInventoryItem('cookie2', { default: 'Cookie pony', ru: 'Печенюшечная пони'}, {
	holdableType: [entities.cookiePony.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.cookie_pony,
	}
});
export const invCandyCane = describeInventoryItem('candy_cane', { default: 'Candy cane', ru: 'Леденец'}, {
	holdableType: [entities.candyCane1.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.candy_cane_1,
	}
});
export const invCandyCane2 = describeInventoryItem('candy_cane2', { default: 'Candy cane', ru: 'Леденец'}, {
	holdableType: [entities.candyCane2.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.candy_cane_2,
	}
});
export const invPizza1 = describeInventoryItem('pizza1', { default: 'Pizza', ru: 'Пицца'}, {
	holdableType: [entities.pizzaHeld1.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food3_pizza1,
	}
});
export const invPizza2 = describeInventoryItem('pizza2', { default: 'Pizza', ru: 'Пицца'}, {
	holdableType: [entities.pizzaHeld2.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food3_pizza2,
	}
});
export const invPizzaSpoiled = describeInventoryItem('pizza_spoiled', { default: 'Pizza (spoiled)', ru: 'Пицца (тухлая)'}, {
	holdableType: [entities.pizzaHeld3.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.food3_pizza3,
	}
});
export const invMuffin = describeInventoryItem('muffin', { default: 'Muffin', ru: 'Маффин'}, {
	holdableType: [entities.muffin1.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food_muffin1,
	}
});
export const invGrapes = describeInventoryItem('grapes_green', { default: 'Grapes (green)', ru: 'Виноград (зелёный)'}, {
	holdableType: [entities.grapesGreen[0].type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_1,
		palletIndex: 1,
	}
});
export const invGrape = describeInventoryItem('grape_green', { default: 'Grape (green)', ru: 'Виноград (зелёный)'}, {
	holdableType: [entities.grapeGreen.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_one,
		palletIndex: 1,
	}
});
export const invGrapes2 = describeInventoryItem('grapes_purple', { default: 'Grapes (purple)', ru: 'Виноград (фиолетовый)'}, {
	holdableType: [entities.grapesPurple[0].type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_1,
	}
});
export const invGrape2 = describeInventoryItem('grape_purple', { default: 'Grape (purple)', ru: 'Виноград (фиолетовый)'}, {
	holdableType: [entities.grapePurple.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.grapes_one,
	}
});
export const invChicken = describeInventoryItem('chicken', { default: 'Chicken', ru: 'Курица'}, {
	holdableType: [entities.chicken1held.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food2_chicken1held,
	}
});
export const invChicken2 = describeInventoryItem('chicken2', { default: 'Chicken', ru: 'Курица'}, {
	holdableType: [entities.chicken1held2.type],
	maxQuantity: 16,
	invAction: InvAction.Hold,
	icon: {
		sprite: sprites.food2_chicken1held2,
	}
});
export const invChicken3 = describeInventoryItem('chicken3', { default: 'Chicken', ru: 'Курица'}, {
	holdableType: [entities.chicken1held3.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food2_chicken1held3,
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
	holdableType: [entities.mug1.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.food2_mug1,
	}
});
export const invMRE = describeInventoryItem('mre', { default: 'MRE', ru: 'ИРП'}, {
	holdableType: [entities.mre1.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.food3_mreheld,
	}
});

// melee items
export const invKnife = describeInventoryItem('knife', { default: 'Knife', ru: 'Нож'}, {
	holdableType: [entities.combatKnife.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_combat_knife,
		offset: {	x: 2 }
	}
});
export const invKnife2 = describeInventoryItem('knife2', { default: 'Knife', ru: 'Нож'}, {
	holdableType: [entities.combatKnifeBlood.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_combatknifeblood,
		offset: {	x: 2 }
	}
});
export const invRazor = describeInventoryItem('razor', { default: 'Razor', ru: 'Лезвие'}, {
	holdableType: [entities.razor.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_razor,
		offset: {	x: 2 }
	}
}, InventoryAdditionalData.WeaponData);
export const invCleaver = describeInventoryItem('cleaver', { default: 'Cleaver', ru: 'Тесак'}, {
	holdableType: [entities.cleaver.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_cleaver,
		offset: {	x: 5 }
	}
});
export const invBoard = describeInventoryItem('board', { default: 'Board', ru: 'Доска'}, {
	holdableType: [entities.board1.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_board1,
		offset: {	x: 7 }
	}
});
export const invBoard2 = describeInventoryItem('board2', { default: 'Board (nails)', ru: 'Доска (гвозди)'}, {
	holdableType: [entities.board2.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_board2,
		offset: {	x: 7 }
	}
});
export const invWrench = describeInventoryItem('wrench', { default: 'Wrench', ru: 'Разводной ключ'}, {
	holdableType: [entities.wrench.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_wrench,
		offset: { x: 5 }
	}
});
export const invPoolcue = describeInventoryItem('poolcue', { default: 'Poolcue', ru: 'Кий'}, {
	holdableType: [entities.poolcueheld.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.saloon_poolcueheld,
	}
});
export const invBat = describeInventoryItem('bat', { default: 'Bat', ru: 'Бита'}, {
	holdableType: [entities.baseballbat.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_baseballbat,
		offset: {	x: 4 },
	}
});
export const invBat2 = describeInventoryItem('bat2', { default: 'Bat', ru: 'Бита'}, {
	holdableType: [entities.baseballbat1.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_baseballbat1,
		offset: {	x: 4 },
	}
});
export const invBat3 = describeInventoryItem('bat3', { default: 'Bat (nails)', ru: 'Бита (гвозди)'}, {
	holdableType: [entities.baseballbat2.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_baseballbat2,
		offset: {	x: 4 },
	}
});
export const invBaton = describeInventoryItem('baton', { default: 'Baton', ru: 'Дубинка'}, {
	holdableType: [entities.baton.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_baton,
	}
});
export const invKitchenKnife = describeInventoryItem('kitchen_knife', { default: 'Kitchen knife', ru: 'Кухонный нож'}, {
	holdableType: [entities.knife.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_knife,
		offset: {	x: 3 }
	}
}, InventoryAdditionalData.WeaponData);
export const invHatchet = describeInventoryItem('hatchet', { default: 'Hatchet', ru: 'Топор'}, {
	holdableType: [entities.hatchet1.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_hatchet1,
		offset: {	x: 5 }
	}
});
export const invHatchet2 = describeInventoryItem('hatchet2', { default: 'Hatchet', ru: 'Топор'}, {
	holdableType: [entities.hatchet2.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_hatchet2,
		offset: {	x: 5 }
	}
});
export const invMachete = describeInventoryItem('machete', { default: 'Machete', ru: 'Мачете'}, {
	holdableType: [entities.machetev1.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_machetev1,
		offset: {	x: 5 }
	}
});
export const invMachete2 = describeInventoryItem('machete2', { default: 'Machete', ru: 'Мачете'}, {
	holdableType: [entities.machetev2.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_machetev2,
		offset: {	x: 5 }
	}
});
export const invPan = describeInventoryItem('pan', { default: 'Pan', ru: 'Сковорода'}, {
	holdableType: [entities.pan.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_pan,
		offset: {	x: 4 }
	}
});
export const invPan2 = describeInventoryItem('pan2', { default: 'Pan', ru: 'Сковорода'}, {
	holdableType: [entities.pan2.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.kitchenstuff_pan2,
		offset: {	x: 3 }
	}
});
export const invSledgeHammer = describeInventoryItem('sledge_hammer', { default: 'Sledge hammer', ru: 'Кувалда'}, {
	holdableType: [entities.sledgehammer.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_sledgehammer,
		offset: {	x: 8 }
	}
});
export const invFireAxe = describeInventoryItem('fire_axe', { default: 'Fire axe', ru: 'Пожарный топор'}, {
	holdableType: [entities.fireaxe.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_fireaxe,
		offset: {	x: 8 }
	}
}, InventoryAdditionalData.WeaponData);
export const invGolfclub = describeInventoryItem('gold_club', { default: 'Golf club', ru: 'Клюшка для гольфа'}, {
	holdableType: [entities.golfclub.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_golfclub,
		offset: {	x: 8 }
	}
}, InventoryAdditionalData.WeaponData);
export const invHockeyStick = describeInventoryItem('hockey_stick', { default: 'Hockey stick', ru: 'Клюшка'}, {
	holdableType: [entities.hockeystick.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_hockeystick,
		offset: {	x: 8 }
	}
});
export const invKatana = describeInventoryItem('katana', { default: 'Katana', ru: 'Катана'}, {
	holdableType: [entities.katana.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_katana,
		offset: {	x: 6 }
	}
});
export const invRipper = describeInventoryItem('ripper', { default: 'Ripper', ru: 'Риппер'}, {
	holdableType: [entities.ripper.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		spriteAnimated: {
			frames: sprites.wepmel_ripper.frames.slice(0),
			palette: sprites.wepmel_ripper.palette,
		},
	}
});
export const invNukaSign = describeInventoryItem('nuka_sign', { default: 'Nuka sign', ru: 'Ядер-дробилка'}, {
	holdableType: [entities.nukaSign.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_nukasignSmall,
		offset: {	x: 11 }
	}
});
export const invSparkleSign = describeInventoryItem('sparkle_sign', { default: 'Sparkle sign', ru: 'Спаркл-дробилка'}, {
	holdableType: [entities.sparkleSign.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_sparklesignSmall,
		offset: {	x: 11 }
	}
});
export const invStopSign = describeInventoryItem('stop_sign', { default: 'Stop sign', ru: 'Знак стоп'}, {
	holdableType: [entities.stopsign.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_stopsignSmall,
		offset: {	x: 10 }
	}
});
export const invSickle = describeInventoryItem('sickle', { default: 'Sickle', ru: 'Серп'}, {
	holdableType: [entities.sickle.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel2_serp,
		offset: {	x: 1 }
	}
});
export const invKnifeSpear = describeInventoryItem('knifespear', { default: 'Knife spear', ru: 'Нож-копьё'}, {
	holdableType: [entities.knifeSpear.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_knifespearSmall,
		offset: {	x: 3 }
	}
});
export const invSpear = describeInventoryItem('spear', { default: 'Spear', ru: 'Копьё'}, {
	holdableType: [entities.spear.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_spearSmall,
		offset: {	x: 3 }
	}
});
/*export const invMeleeBotVod = describeInventoryItem('meleebotvod', { default: 'Empty bottle', ru: 'Пустая бутылка'}, {
	holdableType: [entities.meleeBotVod.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_bottle_vodka,
		offset: {	x: 4 }
	}
});
export const invMeleeBotVodSh = describeInventoryItem('meleebotvodsh', { default: 'Shattered bottle', ru: 'Разбитая бутылка'}, {
	holdableType: [entities.meleeBotVodSh.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.wepmel_bottle_vodkashattered,
		offset: {	x: 5 }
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
	}
}, InventoryAdditionalData.WeaponData);
export const invPlasmaPistol = describeInventoryItem<WeaponData>('plasma_pistol', { default: 'Plasma blaster', ru: 'Плазменный бластер'}, {
	holdableType: [entities.plasmapistol.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weprang_plasma,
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
	}
});
// Misc items
export const invCigar1 = describeInventoryItem('cigar1', { default: 'Cigar', ru: 'Сигарета'}, {
	holdableType: [entities.cigar1.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.cigar1,
	}
});
export const invCigar2 = describeInventoryItem('cigar2', { default: 'Cigar', ru: 'Сигарета'}, {
	holdableType: [entities.cigar2.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		spriteAnimated: {
			frames: sprites.cigar2.frames.slice(0),
			palette: sprites.cigar2.palette,
		},
	}
});
export const invCigar3 = describeInventoryItem('cigar3', { default: 'Cigar', ru: 'Окурок'}, {
	holdableType: [entities.cigar3.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.cigar3,
	}
});
export const invDuctTape = describeInventoryItem('duct_tape', { default: 'Duct tape', ru: 'Изолента'}, {
	holdableType: [entities.ducttape.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.misc3_ducttape,
	}
});
export const invBlowtorch = describeInventoryItem('blowtorch', { default: 'Blowtorch', ru: 'Паяльник'}, {
	holdableType: [entities.blowtorch.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.misc3_blowtorch,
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
export const invLetter = describeInventoryItem('letter', { default: 'Letter', ru: 'Письмо'}, {
	holdableType: [entities.letter.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.letter,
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
	maxQuantity: 63,
	icon: {
		spriteAnimated: {
			frames: sprites.lantern.frames.slice(0),
			palette: sprites.lantern.palette,
		},
	}
});
export const invCrystal = describeInventoryItem('crystal', { default: 'Crystal', ru: 'Кристалл'}, {
	holdableType: [entities.crystalHeld.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.crystals_held,
	}
});
export const invCrystalLantern = describeInventoryItem('crystal_lantern', { default: 'Crystal lantern', ru: 'Кристальный фонарь'}, {
	holdableType: [entities.crystalLantern.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.crystal_lantern,
	}
});
export const invPickaxe = describeInventoryItem('pickaxe', { default: 'Pickaxe', ru: 'Кирка'}, {
	holdableType: [entities.pickaxe.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.pickaxe,
		offset: {
			x: 3,
		}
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
export const invFlare = describeInventoryItem('flare', { default: 'Flare (burning)', ru: 'Файер (горящий)'}, {
	holdableType: [entities.flare1.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		spriteAnimated: {
			frames: sprites.flare1.frames.slice(0),
			palette: sprites.flare1.palette,
		},
	}
});
export const invFlare2 = describeInventoryItem('flare2', { default: 'Flare (burning)', ru: 'Файер (горящий)'}, {
	holdableType: [entities.flare2.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		spriteAnimated: {
			frames: sprites.flare2.frames.slice(0),
			palette: sprites.flare2.palette,
		},
	}
});
export const invFlareOff = describeInventoryItem('flareoff1', { default: 'Flare', ru: 'Файер'}, {
	holdableType: [entities.flareOff1.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.flareoff1,
	}
});
export const invFlareOff2 = describeInventoryItem('flareoff2', { default: 'Flare', ru: 'Файер'}, {
	holdableType: [entities.flareOff2.type],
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
		sprite: sprites.heldmisc1_extinguisherheld,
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
	}
});
export const invSyringeOrange = describeInventoryItem('syringe_orange', { default: 'Syringe (orange)', ru: 'Шприц (оранжевый)'}, {
	holdableType: [entities.syringeorange.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.syringe_orange,
	}
});
export const invSyringeBlue = describeInventoryItem('syringe_blue', { default: 'Syringe (blue)', ru: 'Шприц (синий)'}, {
	holdableType: [entities.syringeblue.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.syringe_blue,
	}
});
export const invSyringeGreen = describeInventoryItem('syringe_green', { default: 'Syringe (green)', ru: 'Шприц (зелёный)'}, {
	holdableType: [entities.syringegreen.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.syringe_green,
	}
});
export const invChemRed = describeInventoryItem('chem_red', { default: 'Chemlight (red)', ru: 'Химсвет (красный)'}, {
	holdableType: [entities.chemlightRed.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.chemlight_red,
	}
});
export const invChemGreen = describeInventoryItem('chem_green', { default: 'Chemlight (green)', ru: 'Химсвет (зелёный)'}, {
	holdableType: [entities.chemlightGreen.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.chemlight_green,
	}
});
export const invChemYellow = describeInventoryItem('chem_yellow', { default: 'Chemlight (yellow)', ru: 'Химсвет (жёлтый)'}, {
	holdableType: [entities.chemlightYellow.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.chemlight_yellow,
	}
});
export const invChemBlue = describeInventoryItem('chem_blue', { default: 'Chemlight (blue)', ru: 'Химсвет (синий)'}, {
	holdableType: [entities.chemlightBlue.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.chemlight_blue,
	}
});
export const invPotionRed = describeInventoryItem('potion_red', { default: 'Potion (red)', ru: 'Зелье (красное)'}, {
	holdableType: [entities.potionred.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.potions_red,
	}
});
export const invPotionPurple = describeInventoryItem('potion_purple', { default: 'Potion (purple)', ru: 'Зелье (фиолетовое)'}, {
	holdableType: [entities.potionpurple.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.potions_purple,
	}
});
export const invPotionMagenta = describeInventoryItem('potion_magenta', { default: 'Potion (magenta)', ru: 'Зелье (магентовое)'}, {
	holdableType: [entities.potionmagenta.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.potions_magenta,
	}
});
export const invPotionOrange = describeInventoryItem('potion_orange', { default: 'Potion (orange)', ru: 'Зелье (оранжевое)'}, {
	holdableType: [entities.potionorange.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.potions_orange,
	}
});
export const invPotionGreen = describeInventoryItem('potion_green', { default: 'Potion (green)', ru: 'Зелье (зелёное)'}, {
	holdableType: [entities.potiongreen.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.potions_green,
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
export const invGift = describeInventoryItem('gift', { default: 'Gift', ru: 'Подарок'}, {
	holdableType: [entities.gift2.type, entities.gift1.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.gift_1,
	}
});
export const invConfetti = describeInventoryItem('confetti', { default: 'Confetti', ru: 'Конфетти'}, {
	holdableType: [entities.confettiGun.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.gun_confetti,
	}
});
export const invMintAlts = describeInventoryItem('mint_als', { default: 'Mint-als', ru: 'Минт-алки'}, {
	holdableType: [entities.candy1.type, entities.candy2.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.candy1,
	}
});
export const invWater = describeInventoryItem('water', { default: 'Water', ru: 'Вода'}, {
	holdableType: [entities.waterInv.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.drinks2_water,
	}
});
export const invBeer = describeInventoryItem('beer', { default: 'Beer', ru: 'Пиво'}, {
	holdableType: [entities.bottle1Inv.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.drinks_green1,
	}
});
export const invBeer2 = describeInventoryItem('beer2', { default: 'Beer', ru: 'Пиво'}, {
	holdableType: [entities.bottle2Inv.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.drinks_brown1,
	}
});
export const invWhiskey = describeInventoryItem('whiskey', { default: 'Whiskey', ru: 'Виски'}, {
	holdableType: [entities.whiskey1Inv.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.drinks_whiskey1,
	}
});
export const invVodka = describeInventoryItem('vodka', { default: 'Vodka', ru: 'Водка'}, {
	holdableType: [entities.vodka1Inv.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.drinks_vodka1,
	}
});
export const invEvergrain = describeInventoryItem('evergrain', { default: 'Evergrain', ru: 'Эвергрейн'}, {
	holdableType: [entities.evergrain1Inv.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.drinks2_everclear,
	}
});

export const invMeatStickEmpty = describeInventoryItem('meat_stick_empty_1', { default: 'Stick', ru: 'Палка'}, {
	holdableType: [entities.stick1empty.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.meat_stick1empty,
		offset: {
			x: 5,
		}
	}
});
export const invMeatStick2Empty = describeInventoryItem('meat_stick_empty_2', { default: 'Stick', ru: 'Палка'}, {
	holdableType: [entities.stick2empty.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.meat_stick2empty,
		offset: {
			x: 5,
		}
	}
});

export const invMeatStick1Meat = describeInventoryItem('meat_on_stick_1_1', { default: 'Meat on stick', ru: 'Шашлык'}, {
	holdableType: [entities.stick1meat1.type],
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.meat_stick1meat1,
		offset: {
			x: 5,
		}
	}
});
export const invMeatStick1Meat2 = describeInventoryItem('meat_on_stick_1_2', { default: 'Meat on stick', ru: 'Шашлык'}, {
	holdableType: [entities.stick1meat2.type],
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
	invAction: InvAction.Hold,
	maxQuantity: 16,
	icon: {
		sprite: sprites.meat_stick2meat1,
		offset: {
			x: 5,
		}
	}
});
export const invMeatStick2Meat2 = describeInventoryItem('meat_on_stick_2_2', { default: 'Meat on stick', ru: 'Шашлык'}, {
	holdableType: [entities.stick2meat2.type],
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
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.drinks_sparklecola1,
	}
});
export const invDrinkPink = describeInventoryItem('drinkpink1', { default: 'Sugar Bomb', ru: 'Сахарная Бомба'}, {
	holdableType: [entities.drinkpink1Inv.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.drinks_pink1,
	}
});
export const invLemonade = describeInventoryItem('lemonade2', { default: 'Lemonade', ru: 'Лимонад'}, {
	holdableType: [entities.lemonade2Inv.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.drinks_lemonade2,
	}
});
export const invDrapis = describeInventoryItem('drapis', { default: 'Drapis', ru: 'Драпис'}, {
	holdableType: [entities.drapis1Inv.type],
	invAction: InvAction.Hold,
	maxQuantity: 63,
	icon: {
		sprite: sprites.drinks_beer1,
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

// Battle saddle guns
export const invRifleFal = describeInventoryItem<WeaponData>('rifle-fal', { default: 'Assault rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun, // add this item in file `src\ts\common\battleSaddleMap.ts` for this to work
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_riflefal,
	}
}, InventoryAdditionalData.WeaponData);

export const invIf9 = describeInventoryItem<WeaponData>('if-9', { default: 'IF-9',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_if9,
	}
}, InventoryAdditionalData.WeaponData);

export const invRifle1 = describeInventoryItem<WeaponData>('rifle-1', { default: 'Rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle1,
	}
}, InventoryAdditionalData.WeaponData);

export const invRifle2 = describeInventoryItem<WeaponData>('rifle-2', { default: 'Rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle2,
	}
}, InventoryAdditionalData.WeaponData);

export const invSniper1 = describeInventoryItem<WeaponData>('sniper-1', { default: 'Snipe',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_sniper1,
	}
}, InventoryAdditionalData.WeaponData);

export const invGauss1 = describeInventoryItem<WeaponData>('gauss-1', { default: 'Gauss',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_gauss1,
	}
}, InventoryAdditionalData.WeaponData);

export const invMachineGun = describeInventoryItem<WeaponData>('machine-gun', { default: 'Machine gun',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_machinegun1,
	}
}, InventoryAdditionalData.WeaponData);

export const invMiniGun = describeInventoryItem<WeaponData>('mini-gun', { default: 'Mini gun',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_mini_gun,
	}
}, InventoryAdditionalData.WeaponData);

export const invMissileLuncher = describeInventoryItem<WeaponData>('missile-launcer', { default: 'Missile launcher',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_missilelauncher1,
	}
}, InventoryAdditionalData.WeaponData);
export const invIncinirator1 = describeInventoryItem<WeaponData>('inciniratori', { default: 'Incinirator',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_incinirator1,
	}
}, InventoryAdditionalData.WeaponData);
export const invPlasmaGun1 = describeInventoryItem<WeaponData>('plasma-gun1', { default: 'Plasma gun',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_plasmagun1,
	}
}, InventoryAdditionalData.WeaponData);
export const invGauss2 = describeInventoryItem<WeaponData>('gauss2', { default: 'Gauss',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_gauss2,
	}
}, InventoryAdditionalData.WeaponData);
export const invAssaultRifle1 = describeInventoryItem<WeaponData>('assault-rifle1', { default: 'Assault rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_assaultrifle1,
	}
}, InventoryAdditionalData.WeaponData);

export const invGrenadeLauncher = describeInventoryItem<WeaponData>('grenade-launcher', { default: 'Grenade Launcher',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_grenadelauncher,
	}
}, InventoryAdditionalData.WeaponData);

export const invAlienGun = describeInventoryItem<WeaponData>('alien-gun', { default: 'Alien gun',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_aliengun1,
	}
}, InventoryAdditionalData.WeaponData);

export const invAssaultRifleZebra1 = describeInventoryItem<WeaponData>('aassault-rifle-zebra1', { default: 'Assault rifle zebra',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_assaultriflezebra1,
	}
}, InventoryAdditionalData.WeaponData);

export const invAssaultRifleZebra2 = describeInventoryItem<WeaponData>('assault-rifle-zebra2', { default: 'Assault rifle zebra',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_assaultriflezebra2,
	}
}, InventoryAdditionalData.WeaponData);

export const invRifle3 = describeInventoryItem<WeaponData>('rifle3', { default: 'Rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle3,
	}
}, InventoryAdditionalData.WeaponData);

export const invAssaultRifle2 = describeInventoryItem<WeaponData>('assault-rifle', { default: 'Assault rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_assaultrifle2,
	}
}, InventoryAdditionalData.WeaponData);

export const invShotGun1 = describeInventoryItem<WeaponData>('shot-gun1', { default: 'Shotgun',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_shotgun1,
	}
}, InventoryAdditionalData.WeaponData);
export const invThompson = describeInventoryItem<WeaponData>('thompson', { default: 'Thompson',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_thompson,
	}
}, InventoryAdditionalData.WeaponData);
export const invInfiltrator = describeInventoryItem<WeaponData>('infiltrator', { default: 'Infiltrator',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_infiltrator,
	}
}, InventoryAdditionalData.WeaponData);
export const invGauss3 = describeInventoryItem<WeaponData>('gauss3', { default: 'Gauss',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_gauss3,
	}
}, InventoryAdditionalData.WeaponData);
export const invLaser1 = describeInventoryItem<WeaponData>('laser1', { default: 'Laser',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_laser1,
	}
}, InventoryAdditionalData.WeaponData);

export const invShotGun2 = describeInventoryItem<WeaponData>('shot-gun2', { default: 'Shotgun',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_shotgun2,
	}
}, InventoryAdditionalData.WeaponData);

export const invAntimaterielSniperRifle = describeInventoryItem<WeaponData>('antimateriel-sniper-rifle', { default: 'Antimateriel-sniper rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_antimaterielsniperrifle,
	}
}, InventoryAdditionalData.WeaponData);

export const invRifle4 = describeInventoryItem<WeaponData>('rifle4', { default: 'Rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle4,
	}
}, InventoryAdditionalData.WeaponData);

export const invRifle5 = describeInventoryItem<WeaponData>('rifle5', { default: 'Rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle5,
	}
}, InventoryAdditionalData.WeaponData);

export const invSniper2 = describeInventoryItem<WeaponData>('sniper-2', { default: 'Snipe',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_sniper2,
	}
}, InventoryAdditionalData.WeaponData);

export const invPpsh = describeInventoryItem<WeaponData>('ppsh', { default: 'ppsh',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_ppsh,
	}
}, InventoryAdditionalData.WeaponData);

export const invRifle6 = describeInventoryItem<WeaponData>('rifle6', { default: 'Rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle6,
	}
}, InventoryAdditionalData.WeaponData);

export const invShotGun3 = describeInventoryItem<WeaponData>('shot-gun3', { default: 'Shotgun',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_shotgun3,
	}
}, InventoryAdditionalData.WeaponData);


export const invBozar = describeInventoryItem<WeaponData>('bozar', { default: 'Bozar',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_bozar,
	}
}, InventoryAdditionalData.WeaponData);

export const invScrap = describeInventoryItem<WeaponData>('scrap', { default: 'Scrap',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_scrap1,
	}
}, InventoryAdditionalData.WeaponData);

export const invRifle7 = describeInventoryItem<WeaponData>('rifle7', { default: 'Rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_rifle7,
	}
}, InventoryAdditionalData.WeaponData);

export const invMachineGun2 = describeInventoryItem<WeaponData>('machine-gun2', { default: 'Machine gun',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_machinegun2,
	}
}, InventoryAdditionalData.WeaponData);

export const invPaciencia = describeInventoryItem<WeaponData>('paciencia', { default: 'Paciencia',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weapons_paciencia,
	}
}, InventoryAdditionalData.WeaponData);


export const invMcclean = describeInventoryItem<WeaponData>('mcclean', { default: 'rifle',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_unnamed18,
	}
}, InventoryAdditionalData.WeaponData);

export const invKrylorez = describeInventoryItem<WeaponData>('krylorez', { default: 'PPP-15 "Krylorez"',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_z_krylorez,
	}
}, InventoryAdditionalData.WeaponData);

export const invCheeselegs = describeInventoryItem<WeaponData>('cheeselegs', { default: 'M-26 "Cheeselegs"',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_g_cheeselegs,
	}
}, InventoryAdditionalData.WeaponData);

export const invVdokh = describeInventoryItem<WeaponData>('vdokh', { default: 'VZ-22 "Vdokh"',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_z_vdokh,
	}
}, InventoryAdditionalData.WeaponData);
export const invZdrada = describeInventoryItem<WeaponData>('zdrada', { default: 'Z-43 "Zdrada"',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_z_zdrada,
	}
}, InventoryAdditionalData.WeaponData);
export const invWonderthunder = describeInventoryItem<WeaponData>('wonderthunder', { default: 'W-7 "Wonderthunder"',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_p_wonderthunder,
	}
}, InventoryAdditionalData.WeaponData);
export const invScavvy = describeInventoryItem<WeaponData>('scavvy', { default: '"Scavvy"',  /* ru: '' */}, {
	invAction: InvAction.Gun,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNew_no_scavvy,
	}
}, InventoryAdditionalData.WeaponData);
export const invKlykys = describeInventoryItem<WeaponData>('klykys', { default: 'NM-33 "Klykys"', /*ru: '' */}, {
	holdableType: [entities.wpn_mouth_Klykys.type],
	invAction: InvAction.Hold,
	maxQuantity: 1,
	icon: {
		sprite: sprites.weaponsNewMouth_b_klykys,
	}
}, InventoryAdditionalData.WeaponData);


if (DEVELOPMENT) {
	// test item with durability, only appears in development...
	describeInventoryItem('leaf-with-durability', { default: 'Leaf', ru: 'Листочек'}, {
		invAction: InvAction.Hold,
		holdableType: [entities.leaves1.type],
		icon: {
			sprite: sprites.leaf_1,
		},
		maxDurability: 200,
	});
}
