import * as entities from '../entities';
import { point } from '../utils';
import { FiringMode } from '../interfaces';
import { invMagazine } from '../inventory';
import { WeaponBuilder } from './weaponCommon';

export function registerHeldWeapons() {

	new WeaponBuilder(entities.smg9mm, entities.wpn_mouth_smg9mmFiring)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.5, 0.9))
		.setBarrel(0.75, 0)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 70))
		.setWeaponDamage(20, 10)
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(100)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(30)
		.sounds.addFire('9mmSmg_wpn9mm')
		.sounds.addReload('9mmSmg_wpn9mmReload')
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.smg10mm)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.5, 0.9))
		.setBarrel(0.75, 0)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 70))
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(100)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(25)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.pistol9mm)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.5, 0.9))
		.setBarrel(0.6875, 0)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 70))
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(1000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(12)
		.sounds.addFire('pistol9mm_wpn9mmFire2D')
		.sounds.addReload('pistol9mm_wpn9mmReload')
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.magnum44, entities.wpn_mouth_magnum44Firing)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.5, 0.9))
		.setBarrel(0.8125, 0)
		.setMuzzleFlash([entities.wpn_effect_animshot2], point(15, 70))
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(1000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(6)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.mmpistol127)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.5, 0.9))
		.setBarrel(0.75, 0)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 70))
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(1000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(8)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.diypistol)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.5, 0.9))
		.setBarrel(0.71875, 0)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 70))
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(1000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(9)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.diyrevolver)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.5, 0.9))
		.setBarrel(0.75, 0)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 70))
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(1000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(7)
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.diyscrap)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.5, 0.9))
		.setBarrel(0.8125, 0.0416666666667)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 70))
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(1000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(12)
		.registerAsHeldWeapon();


	new WeaponBuilder(entities.pistol10mm, entities.wpn_mouth_pistol10mmFiring)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.5, 0.9))
		.setBarrel(0.6875, 0)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 70))
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(1000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(10)
		.sounds.addFire('pistol10mm_wpnPistol10mmFire2D')
		.sounds.addReload('pistol10mm_wpnPistol10mmReload')
		.sounds.addEmpty('pistol10mm_wpnPistol10mmFiredry')
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.wpn_mouth_Klykys, /*entities.pistol10mmFiring*/)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.5, 0.9))
		.setBarrel(0.75, 0)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 70))
		.setFireModeFlag(FiringMode.Burst | FiringMode.Automatic)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(1000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(10)
		.registerAsHeldWeapon();


	new WeaponBuilder(entities.plasmapistol, entities.wpn_mouth_plasmapistolFiring)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_Plasma1, entities.wpn_bullet_Plasma2, entities.wpn_bullet_Plasma3], 8, 1.2)
		.setBarrel(0.75, 0)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 70))
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(1000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(15)
		.sounds.addFire('plasmapistol_pistolplasmaFire3D')
		.registerAsHeldWeapon();

	new WeaponBuilder(entities.laserpistol)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_Laser], 0, 250, point(20, 71))
		.setBarrel(0.71875, 0)
		.setFireModeFlag(FiringMode.Laser)
		.specification.setForce(1)
		.specification.setDamage(10)
		.specification.setFireRate(200)
		.specification.setReloadTime(1000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(35)
		.sounds.addFire('laserRcw_wpnLaserrcwFire2D')
		.sounds.addReload('laserRcw_wpnLaserrcwReload')
		.registerAsHeldWeapon();
//meleeeeeeeeeeeeeeeeeeeeeee
	new WeaponBuilder(entities.fireaxe)
		.setBullet([entities.wpn_mouth_meleeSwingTest], 0, 0) // TODO: remove as it not needed for melee
		.setMuzzleFlash([entities.wpn_mouth_meleeSwingTest], point(15, 70))
		.setBarrel(0.71875, 0)
		.setFireModeFlag(FiringMode.Melee)
		.specification.setDamage(30)
		.specification.setFireRate(2000)
		.sounds.addFire('propsDane_generic_large_swing0')
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.knife)
		.setBullet([entities.wpn_mouth_meleeSwingTest], 0, 0) // TODO: remove as it not needed for melee
		.setMuzzleFlash([entities.wpn_mouth_meleeSwingTest], point(15, 70))
		.setBarrel(0.71875, 0)
		.setFireModeFlag(FiringMode.Melee)
		.specification.setDamage(15)
		.specification.setFireRate(750)
		.sounds.addFire('propsDane_combatknife_slash2')
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.razor)
		.setBullet([entities.wpn_mouth_meleeSwingTest], 0, 0) // TODO: remove as it not needed for melee
		.setMuzzleFlash([entities.wpn_mouth_meleeSwingTest], point(15, 70))
		.setBarrel(0.71875, 0)
		.setFireModeFlag(FiringMode.Melee)
		.specification.setDamage(10)
		.specification.setFireRate(2000)
		.sounds.addFire('propsDane_generic_small_swing0'/*, 'propsDane_generic_small_swing2', 'propsDane_generic_small_swing3'*/)
		.registerAsHeldWeapon();
	new WeaponBuilder(entities.golfclub)
		.setBullet([entities.wpn_mouth_meleeSwingTest], 0, 0) // TODO: remove as it not needed for melee
		.setMuzzleFlash([entities.wpn_mouth_meleeSwingTest], point(15, 70))
		.setBarrel(0.71875, 0)
		.setFireModeFlag(FiringMode.Melee)
		.specification.setDamage(10)
		.specification.setFireRate(2000)
		.sounds.addFire('propsDane_generic_medium_swing0')
		.registerAsHeldWeapon();
}

//blades
//small ========================================================================
//knife - combat knife
//knife2 - combat knife blood -  - shorter blade by 1 px; longer grip by 3 px
//razor +
//cleaver
//kitchen knife +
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
//fireaxe +




//blunt
//small ========================================================================
//wrench
//pan
//pan2
//golf club +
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