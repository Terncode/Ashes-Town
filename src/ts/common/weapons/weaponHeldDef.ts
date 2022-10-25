import * as entities from '../entities';
import { point } from '../utils';


import { WeaponBuilder } from './weaponCommon';

export function registerHeldWeapons() {
	new WeaponBuilder(entities.combatKnife)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray], point(27, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(17)
		.specification.setFireRate(1200)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.combatKnifeBlood)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_white], point(27, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(17)
		.specification.setFireRate(1200)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.razor)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray], point(26, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(10)
		.specification.setFireRate(750)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.cleaver)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray], point(26, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(17)
		.specification.setFireRate(1750)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.knife) //kitchen knife
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_white], point(24, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(15)
		.specification.setFireRate(1100)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.sickle)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray2], point(22, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(20)
		.specification.setFireRate(1300)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.katana)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_white], point(12, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(20)
		.specification.setFireRate(1500)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.hatchet1)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray], point(30, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(24)
		.specification.setFireRate(1700)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.hatchet2)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray], point(30, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(24)
		.specification.setFireRate(1700)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.machetev1)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_white], point(20, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(24)
		.specification.setFireRate(1700)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.machetev2)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_white], point(20, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(24)
		.specification.setFireRate(1700)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.spear)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_brown], point(3, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(24)
		.specification.setFireRate(2700)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.scythe)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray], point(16, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(26)
		.specification.setFireRate(2700)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.pickaxe)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray], point(28, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(27)
		.specification.setFireRate(2100)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.xmasknifeSpear)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_white], point(0, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(27)
		.specification.setFireRate(2700)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.knifeSpear)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_white], point(0, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(27)
		.specification.setFireRate(2700)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.fireaxe)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_red], point(24, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(30)
		.specification.setFireRate(2200)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.wrench)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray2], point(27, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(10)
		.specification.setFireRate(1700)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.pan)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray3], point(24, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(7)
		.specification.setFireRate(1900)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.pan2)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray3], point(25, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(7)
		.specification.setFireRate(1900)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.golfclub)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray], point(19, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(16)
		.specification.setFireRate(1500)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.xmasgolfclub)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_red], point(19, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(18)
		.specification.setFireRate(1500)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.board1)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_wood], point(21, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(10)
		.specification.setFireRate(2200)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.board2) //with nails
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_wood], point(21, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(14)
		.specification.setFireRate(2200)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.poolcueheld)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_wood], point(-3, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(4)
		.specification.setFireRate(1500)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.baseballbat)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_wood], point(23, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(18)
		.specification.setFireRate(2200)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.baseballbat1)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_wood], point(23, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(18)
		.specification.setFireRate(2200)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.baseballbat2)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_wood], point(23, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(24)
		.specification.setFireRate(2200)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.baton)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray3], point(23, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(7)
		.specification.setFireRate(1500)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.hockeystick)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_wood], point(18, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(25)
		.specification.setFireRate(2700)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.xmashockeystick)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_wood], point(18, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(27)
		.specification.setFireRate(2700)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.baseballbatxmas)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_red], point(23, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(20)
		.specification.setFireRate(2200)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.xmascandystick1)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_red], point(26, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(14)
		.specification.setFireRate(2000)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.xmascandystick2)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_red], point(26, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(14)
		.specification.setFireRate(2000)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.sledgehammer)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray], point(24, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(40)
		.specification.setFireRate(3200)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.stopsign)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_red], point(-1, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(24)
		.specification.setFireRate(2600)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.nukaSign)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_redLight], point(-1, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(24)
		.specification.setFireRate(2600)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.sparkleSign)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_purpleLight], point(-1, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(24)
		.specification.setFireRate(2600)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.xmasstopsign)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_red], point(-1, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(26)
		.specification.setFireRate(2600)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.electroProd)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_blueLight], point(21, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(5)
		.specification.setFireRate(2200)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.ripper)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_gray3], point(20, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(25)
		.specification.setFireRate(1800)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.stick1empty)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_brown], point(20, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(2)
		.specification.setFireRate(1800)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.stick2empty)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_brown], point(20, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(2)
		.specification.setFireRate(1800)
		.registerAsHeldWeapon();

	//npc
	new WeaponBuilder(entities.wpn_melee_npc_grippa)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_greenLight], point(27, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(25)
		.specification.setFireRate(1500)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.wpn_melee_npc_ghoulbite)
		.setMuzzleFlash([entities.wpn_mouth_meleeGhoulBite], point(14, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(15)
		.specification.setFireRate(2500)
		.registerAsHeldWeapon();

	//unique
	new WeaponBuilder(entities.wpn_melee_unique_krivbekhavi)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_greenLight], point(27, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(25)
		.specification.setFireRate(1500)
		.registerAsHeldWeapon();

	//other
	new WeaponBuilder(entities.banhammer)
		.setMuzzleFlash([entities.wpn_mouth_meleeSwing1_redLight], point(14, 70))
		.setBarrel(0.71875, 0)
		.specification.setDamage(150)
		.specification.setFireRate(500)
		.registerAsHeldWeapon();
}


//blades
//small ========================================================================
//knife - combat knife
//knife2 - combat knife blood -  - shorter blade by 1 px; longer grip by 3 px
//razor
//cleaver
//kitchen knife
//sickle
//medium ========================================================================
//hatchet
//hatchet2
//machete
//machete2
//katana
//huge ========================================================================
//knife spear
//spear
//scythe - not on guns2
//pickaxe??? - is in inv.ts but is it even available?
//xmas knife spear
//fireaxe




//blunt
//small ========================================================================
//wrench
//pan
//pan2
//golf club
//xmas golf club
//medium ========================================================================
//board - normal
//board2 - with nails
//poolcue
//bat - old, huge
//bat2 - normal
//bat3 - normal with nails
//baton
//hockey stick
//xmas hockey stick
//xmas baseball bat
//xmas candy cane 1 and 2
//huge ========================================================================
//sledgehammer
//nuka sign
//sparkle sign
//stop sign
//xmas stop sign




//other
//ripper
//blowtorch !custom
//electroprod - not on guns2
