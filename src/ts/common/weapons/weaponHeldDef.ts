import * as entities from '../entities';


import { WeaponBuilder } from './weaponCommon';

export function registerHeldWeapons() {

	new WeaponBuilder(entities.fireaxe)
		//.setMuzzleFlash([entities.wpn_mouth_meleeSwingTest], point(15, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(20)
		.specification.setFireRate(2000)
		.registerAsHeldWeapon();
}
