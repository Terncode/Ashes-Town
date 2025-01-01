import { addOneItemToInventory, invGift, invGiftLegacy, invGiftRandomItem, invGiftWeapons } from '../../../common/inventory';
import { DefinedLocalization } from '../../../common/localization';
import { hasToyUnlocked2, toys } from '../../../common/toys';
import { randomBoolean } from '../../../common/utils';
import { saySystem } from '../../chat';
import { dropInventoryItem } from '../../inventoryServerUtils';
import { IClient, ServerMap } from '../../serverInterfaces';
import { World } from '../../world';
import { GiantProperties } from './giantAI';


export const lGiftToyGiven = DefinedLocalization.define({
	default: 'You\'ve managed to snatch 🎄 Gift (toy)!',
	ru: 'Вам получилось урвать 🎄 Подарок (игрушка)!'
});

export const lGiftWeaponGiven = DefinedLocalization.define({
	default: 'You\'ve managed to snatch 🎄 Gift (weapon)!',
	ru: 'Вам получилось урвать 🎄 Подарок (оружие)!'
});

export const lGiftRandomItemGiven = DefinedLocalization.define({
	default: 'You\'ve managed to snatch 🎄 Gift (item)!',
	ru: 'Вам получилось урвать 🎄 Подарок (предмет)!'
});

export const lGiftLegacyGiven = DefinedLocalization.define({
	default: 'You\'ve managed to snatch ⭐ Gift (legacy)!',
	ru: 'Вам получилось урвать ⭐ Подарок!'
});

export const lGiftDroppedOnGround = DefinedLocalization.define({
	default: 'Failed to add into inventory. Gift was dropped on ground.',
	ru: 'Не вышло добавить в инвентарь. Подарок упал на землю.'
});

function giveToyGift(client: IClient, damage: number, world: World, map: ServerMap) {
	const inv = client.inventory.get();
	if (addOneItemToInventory(invGift(1), inv, client.inventory.size())) {
		const giftMessage = client.localization.get(lGiftToyGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, giftMessage);
		client.inventory.save(inv);
		client.inventory.sync();
	} else {
		const fallback = client.localization.get(lGiftDroppedOnGround);
		const giftMessage = client.localization.get(lGiftToyGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, `${giftMessage}\n${fallback}`);
		dropInventoryItem(invGift(1), client.pony.x, client.pony.y, world, map);
	}
}

function giveWeaponGift(client: IClient, damage: number, world: World, map: ServerMap) {
	const inv = client.inventory.get();
	if (addOneItemToInventory(invGiftWeapons(1), inv, client.inventory.size())) {
		const giftMessage = client.localization.get(lGiftWeaponGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, giftMessage);
		client.inventory.save(inv);
		client.inventory.sync();
	} else {
		const fallback = client.localization.get(lGiftDroppedOnGround);
		const weaponMessage = client.localization.get(lGiftWeaponGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, `${weaponMessage}\n${fallback}`);
		dropInventoryItem(invGiftWeapons(1), client.pony.x, client.pony.y, world, map);
	}
}

function giveRandomItemGift(client: IClient, damage: number, world: World, map: ServerMap) {
	const inv = client.inventory.get();
	if (addOneItemToInventory(invGiftRandomItem(1), inv, client.inventory.size())) {
		const giftMessage = client.localization.get(lGiftWeaponGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, giftMessage);
		client.inventory.save(inv);
		client.inventory.sync();
	} else {
		const fallback = client.localization.get(lGiftDroppedOnGround);
		const weaponMessage = client.localization.get(lGiftRandomItemGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, `${weaponMessage}\n${fallback}`);
		dropInventoryItem(invGiftWeapons(1), client.pony.x, client.pony.y, world, map);
	}
}

function giveLegacyItemGift(client: IClient, damage: number, world: World, map: ServerMap) {
	const inv = client.inventory.get();
	if (addOneItemToInventory(invGiftLegacy(1), inv, client.inventory.size())) {
		const giftMessage = client.localization.get(lGiftLegacyGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, giftMessage);
		client.inventory.save(inv);
		client.inventory.sync();
	} else {
		const fallback = client.localization.get(lGiftDroppedOnGround);
		const weaponMessage = client.localization.get(lGiftLegacyGiven).replace('$DAMAGE', damage.toString());
		saySystem(client, `${weaponMessage}\n${fallback}`);
		dropInventoryItem(invGiftWeapons(1), client.pony.x, client.pony.y, world, map);
	}
}

export function createRewardWithGifts(onDamageDealt: number, world: World, map: ServerMap): GiantProperties['rewardOnDamage'] {
	const fn = (client: IClient) => {
		let canHaveToys = false;
		for (const toy of toys) {
			if (!hasToyUnlocked2(toy, client.account.state?.toys)) {
				canHaveToys = true;
				break;
			}
		}
		if (canHaveToys) {
			const toyGift = randomBoolean();
			const randomItem = randomBoolean();
			const legacyItem = randomBoolean();

			if (toyGift) {
				giveToyGift(client, onDamageDealt, world, map);
			} else if (randomItem) {
				giveRandomItemGift(client, onDamageDealt, world, map);
			} else if (legacyItem) {
				giveLegacyItemGift(client, onDamageDealt, world, map);
			} else {
				giveWeaponGift(client, onDamageDealt, world, map);
			}
		}
	};

	return {
		damage: onDamageDealt,
		fn,
	};
}
