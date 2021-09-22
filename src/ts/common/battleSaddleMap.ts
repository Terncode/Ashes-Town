import { invAssaultRifle } from './inventory';
import * as entities from './entities';
import { n } from './entities';
import { BattleSaddleGun, CreateEntityMethod, CreateInventoryItem, WeaponData } from './interfaces';
const battleSaddleWeapons: BattleSaddleGun[] = [undefined as any];

const gunNameMap = new Map<string, BattleSaddleGun>();
const invGunMap = new Map<string, BattleSaddleGun>();

export const battleSaddleAssaultRifle = createBattleSaddleGun(n('riflefal'), entities.riflefal, invAssaultRifle);
export const battleSaddleMiniGun = createBattleSaddleGun(n('minigun'), entities.miniGun);


export const battleSaddleMiniGunSpinning = createBattleSaddleGun(n('minigunSpinning'), entities.miniGunSpinning);


export function createBattleSaddleGun(name: string, entity: CreateEntityMethod, invItem?: CreateInventoryItem<WeaponData>): BattleSaddleGun {
	const type = battleSaddleWeapons.length;
	const weapon: BattleSaddleGun =  {
		name,
		entity,
		type,
		invItem
	};
	if (invItem) {
		if (invGunMap.has(invItem.id)) {
			throw new Error(`Weapon under name ${name} is trying to reference already referenced inventory item!`);
		}
		invGunMap.set(invItem.id, weapon);
	}
	if (name) {
		if (gunNameMap.has(name)) {
			throw new Error(`Weapon under name ${name} already registered!`);
		}
		gunNameMap.set(name, weapon);
	}

	battleSaddleWeapons.push(weapon);
	return weapon;
}

export function getBattleSaddleFromType(type: number) {
	return battleSaddleWeapons[type];
}
export function getBattleSaddleFromName(name: string) {
	return gunNameMap.get(name);
}
export function getBattleSaddleInvItem(type: number) {
	return battleSaddleWeapons[type] && battleSaddleWeapons[type].invItem;
}
export function getBattleSaddleEntity(type: number) {
	return battleSaddleWeapons[type].entity;
}
export function getBattleSaddleFromInvId(invId: string) {
	return invGunMap.get(invId);
}
