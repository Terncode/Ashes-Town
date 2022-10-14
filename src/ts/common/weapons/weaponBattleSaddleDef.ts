import * as entities from '../entities';
import { point } from '../utils';
import { FiringMode } from '../interfaces';
import { invMagazine } from '../inventory';
import * as battleSaddles from '../battleSaddleMap';
import { WeaponBuilder } from './weaponCommon';


export function registerBattleSaddleWeapons() {

	new WeaponBuilder(battleSaddles.battleSaddleAssaultRifle)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.03, 1.25))
		.setBarrel(0.75, 0.4)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 80))
		.setWeaponDamage(20, 10)
		.setFireModeFlag(FiringMode.SingleShot | FiringMode.Burst | FiringMode.Automatic)
		.specification.setForce(3)
		.specification.setDamage(10)
		.specification.setFireRate(250)
		.specification.setReloadTime(1500)
		.specification.setAccuracy(60)
		.specification.setMagAmmo(30)
		.sounds.addFire('rifleassaultcarbine_wpnAssaultcarbine')
		.registerAsBattleSaddleWeapon();

	new WeaponBuilder(battleSaddles.battleSaddleZdrada)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1.2, point(0.03, 1.25))
		.setBarrel(0.78125, 0.4)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 80))
		.setWeaponDamage(20, 10)
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(3)
		.specification.setDamage(40)
		.specification.setFireRate(650)
		.specification.setReloadTime(2300)
		.specification.setAccuracy(85)
		.specification.setMagAmmo(7)
		.registerAsBattleSaddleWeapon();

	new WeaponBuilder(battleSaddles.battleSaddleVdokh)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 15, 3)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.03, 1.25))
		.setBarrel(0.75, 0.4)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 80))
		.setWeaponDamage(20, 10)
		.setFireModeFlag(FiringMode.SingleShot)
		.specification.setForce(3)
		.specification.setDamage(120)
		.specification.setFireRate(1700)
		.specification.setReloadTime(7000)
		.specification.setAccuracy(100)
		.specification.setMagAmmo(1)
		.registerAsBattleSaddleWeapon();

	new WeaponBuilder(battleSaddles.battleSaddleScavvy)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 0.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.03, 1.25))
		.setBarrel(0.75, 0.4)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 80))
		.setWeaponDamage(20, 10)
		.setFireModeFlag(FiringMode.SingleShot | FiringMode.Automatic)
		.specification.setForce(3)
		.specification.setDamage(25)
		.specification.setFireRate(500)
		.specification.setReloadTime(2000)
		.specification.setAccuracy(75)
		.specification.setMagAmmo(15)
		.registerAsBattleSaddleWeapon();

	new WeaponBuilder(battleSaddles.battleSaddleKrylorez)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.5)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.03, 1.25))
		.setBarrel(0.6875, 0.4)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 80))
		.setWeaponDamage(20, 10)
		.setFireModeFlag(FiringMode.SingleShot | FiringMode.Automatic)
		.specification.setForce(5)
		.specification.setDamage(5)
		.specification.setFireRate(80)
		.specification.setReloadTime(2000)
		.specification.setAccuracy(65)
		.specification.setMagAmmo(60)
		.registerAsBattleSaddleWeapon();

	new WeaponBuilder(battleSaddles.battleSaddleMcclean)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1.2)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.03, 1.25))
		.setBarrel(0.75, 0.4)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 80))
		.setWeaponDamage(20, 10)
		.setFireModeFlag(FiringMode.SingleShot | FiringMode.Automatic)
		.specification.setForce(4)
		.specification.setDamage(25)
		.specification.setFireRate(500)
		.specification.setReloadTime(1500)
		.specification.setAccuracy(85)
		.specification.setMagAmmo(5)
		.registerAsBattleSaddleWeapon();

	new WeaponBuilder(battleSaddles.battleSaddleCheeselegs)
		.setMagazine(invMagazine)
		.setBullet([entities.wpn_bullet_bullet5], 10, 1)
		.setCasing([entities.wpn_effect_caseAnim], 1, point(0.03, 1.25))
		.setBarrel(0.75, 0.4)
		.setMuzzleFlash([entities.wpn_effect_animshot3], point(15, 80))
		.setWeaponDamage(20, 10)
		.setFireModeFlag(FiringMode.SingleShot | FiringMode.Automatic)
		.specification.setForce(3)
		.specification.setDamage(7)
		.specification.setFireRate(140)
		.specification.setReloadTime(200)
		.specification.setAccuracy(75)
		.specification.setMagAmmo(50)
		.registerAsBattleSaddleWeapon();
}
