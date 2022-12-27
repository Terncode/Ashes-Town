// NOTE: This is heavily striped logic from guns branch to make it work on master

import { CreateMirrorEntity, Point, WeaponDescription, WeaponSpeciation } from './interfaces';
import { point } from './utils';
import { CreateEntityMethod } from './interfaces';
import * as entities from './entities';

export const holdWeapons = new Map<number, WeaponDescription>();

class WeaponSpecificatorBuilder {
	private base: Partial<WeaponSpeciation> = {};
	constructor(private weaponCreator: WeaponBuilder) {}

	setDamage(damage: number) {
		if (damage < 0) throw Error(`Damage not in rage got ${damage} allowed 0-100`);
		this.base.damage = damage;
		return this.weaponCreator;
	}

	setAccuracy(accuracy: number) {
		if (accuracy >= 100 && accuracy < 0) throw Error(`Accuracy not in rage got ${accuracy} allowed 0-100`);
		this.base.accuracy = accuracy;
		return this.weaponCreator;
	}

	setFireRate(fireRate: number) {
		if (fireRate < 0) throw Error(`Firerate cannot be less than 0 get ${fireRate}`);
		this.base.fireRate = fireRate;
		return this.weaponCreator;
	}

	build() {
		//if (this.base.accuracy === undefined) throw new Error('"accuracy" is missing in specification');
		if (this.base.damage === undefined) throw new Error('"damage" is missing in specification');
		if (this.base.fireRate === undefined) throw new Error('"fireRate" is missing in specification');
		return this.base as WeaponSpeciation;
	}
}

export class WeaponBuilder {
	private base: Partial<WeaponDescription> = {};
	private _specification = new WeaponSpecificatorBuilder(this);
	private type: number;
	constructor(entity: CreateEntityMethod) {
		this.type = entity.type;
	}

	setBarrel(x: number, y: number) {
		this.base.barrel = point(x, y);
		return this;
	}
	setMuzzleFlash(entities: CreateMirrorEntity[], offset: Point) {
		this.base.muzzleFlash = {
			entities,
			offset
		};
		return this;
	}
	setWeaponDamage(max: number, min: number) {

		this.base.weaponDamage = {
			max,
			min
		};
		return this;
	}
	get specification() {
		return this._specification;
	}

	registerAsHeldWeapon() {
		this.base.type = this.type;
		if (holdWeapons.has(this.type))
			throw new Error(`Weapon holdWeapons[${this.type}] is already registered!`);
		const weapon = this.build();
		holdWeapons.set(this.type, weapon);
		return weapon;
	}

	private build(): WeaponDescription {
		const requiredProperties: (keyof WeaponDescription)[] = ['barrel'];
		this.base.specifications = this._specification.build();
		requiredProperties.forEach(p => {
			if (this.base[p] === undefined) {
				throw new Error(`Property "${p}" was never set but it is required`);
			}
		});
		return this.base as WeaponDescription;
	}
}


type TypeWeaponDefIterator = (weaponDescription: WeaponDescription, type: number, battleSaddle: boolean, index: number) => void;
export function weaponDefIterator(callback: TypeWeaponDefIterator) {
	Array.from(holdWeapons).forEach(([type, weapon], i) => callback(weapon, type, false, i));
	Array.from(holdWeapons).forEach(([type, weapon], i) => callback(weapon, type, true, i));
}


export const wpnMeleeCombatKnife = new WeaponBuilder(entities.combatKnife)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray], point(27, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(17)
	.specification.setFireRate(1200)
	.registerAsHeldWeapon();

export const wpnMeleeCombatKnifeBlood = new WeaponBuilder(entities.combatKnifeBlood)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1White], point(27, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(17)
	.specification.setFireRate(1200)
	.registerAsHeldWeapon();

export const wpnMeleeRazor = new WeaponBuilder(entities.razor)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray], point(26, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(10)
	.specification.setFireRate(750)
	.registerAsHeldWeapon();

export const wpnMeleeCleaver = new WeaponBuilder(entities.cleaver)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray], point(26, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(17)
	.specification.setFireRate(1750)
	.registerAsHeldWeapon();

export const wpnMeleeKnife = new WeaponBuilder(entities.knife) //kitchen knife
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1White], point(24, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(15)
	.specification.setFireRate(1100)
	.registerAsHeldWeapon();

export const wpnMeleeSickle = new WeaponBuilder(entities.sickle)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray2], point(22, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(20)
	.specification.setFireRate(1300)
	.registerAsHeldWeapon();

export const wpnMeleeKatana = new WeaponBuilder(entities.katana)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1White], point(12, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(20)
	.specification.setFireRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeHatchet1 = new WeaponBuilder(entities.hatchet1)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray], point(30, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(24)
	.specification.setFireRate(1700)
	.registerAsHeldWeapon();

export const wpnMeleeHatchet2 = new WeaponBuilder(entities.hatchet2)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray], point(30, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(24)
	.specification.setFireRate(1700)
	.registerAsHeldWeapon();

export const wpnMeleeMachetev1 = new WeaponBuilder(entities.machetev1)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1White], point(20, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(24)
	.specification.setFireRate(1700)
	.registerAsHeldWeapon();

export const wpnMeleeMachetev2 = new WeaponBuilder(entities.machetev2)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1White], point(20, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(24)
	.specification.setFireRate(1700)
	.registerAsHeldWeapon();

export const wpnMeleeSpear = new WeaponBuilder(entities.spear)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Brown], point(3, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(24)
	.specification.setFireRate(2700)
	.registerAsHeldWeapon();

export const wpnMeleeScythe = new WeaponBuilder(entities.scythe)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray], point(16, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(26)
	.specification.setFireRate(2700)
	.registerAsHeldWeapon();

export const wpnMeleePickaxe = new WeaponBuilder(entities.pickaxe)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray], point(28, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(27)
	.specification.setFireRate(2100)
	.registerAsHeldWeapon();

export const wpnMeleeXmasknifeSpear = new WeaponBuilder(entities.xmasknifeSpear)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1White], point(0, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(27)
	.specification.setFireRate(2700)
	.registerAsHeldWeapon();

export const wpnMeleeKnifeSpear = new WeaponBuilder(entities.knifeSpear)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1White], point(0, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(27)
	.specification.setFireRate(2700)
	.registerAsHeldWeapon();

export const wpnMeleeFireaxe = new WeaponBuilder(entities.fireaxe)
	.setMuzzleFlash([entities.wpnWouthMeleeSwing1Red], point(24, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(30)
	.specification.setFireRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeWrench = new WeaponBuilder(entities.wrench)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray2], point(27, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(10)
	.specification.setFireRate(1700)
	.registerAsHeldWeapon();

export const wpnMeleePan = new WeaponBuilder(entities.pan)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray3], point(24, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(7)
	.specification.setFireRate(1900)
	.registerAsHeldWeapon();

export const wpnMeleePan2 = new WeaponBuilder(entities.pan2)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray3], point(25, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(7)
	.specification.setFireRate(1900)
	.registerAsHeldWeapon();

export const wpnMeleeGolfclub = new WeaponBuilder(entities.golfclub)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray], point(19, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(16)
	.specification.setFireRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeXmasgolfclub = new WeaponBuilder(entities.xmasgolfclub)
	.setMuzzleFlash([entities.wpnWouthMeleeSwing1Red], point(19, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(18)
	.specification.setFireRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeBoard1 = new WeaponBuilder(entities.board1)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Wood], point(21, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(10)
	.specification.setFireRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeBoard2 = new WeaponBuilder(entities.board2) //with nails
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Wood], point(21, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(14)
	.specification.setFireRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleePoolcueheld = new WeaponBuilder(entities.poolcueheld)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Wood], point(-3, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(4)
	.specification.setFireRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeBaseballbat = new WeaponBuilder(entities.baseballbat)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Wood], point(23, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(18)
	.specification.setFireRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeBaseballbat1 = new WeaponBuilder(entities.baseballbat1)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Wood], point(23, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(18)
	.specification.setFireRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeBaseballbat2 = new WeaponBuilder(entities.baseballbat2)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Wood], point(23, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(24)
	.specification.setFireRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeBaton = new WeaponBuilder(entities.baton)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray3], point(23, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(7)
	.specification.setFireRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeHockeystick = new WeaponBuilder(entities.hockeystick)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Wood], point(18, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(25)
	.specification.setFireRate(2700)
	.registerAsHeldWeapon();

export const wpnXmashockeystick = new WeaponBuilder(entities.xmashockeystick)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Wood], point(18, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(27)
	.specification.setFireRate(2700)
	.registerAsHeldWeapon();

export const wpnMeleeBaseballbatxmas = new WeaponBuilder(entities.baseballbatxmas)
	.setMuzzleFlash([entities.wpnWouthMeleeSwing1Red], point(23, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(20)
	.specification.setFireRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeXmascandystick1 = new WeaponBuilder(entities.xmascandystick1)
	.setMuzzleFlash([entities.wpnWouthMeleeSwing1Red], point(26, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(14)
	.specification.setFireRate(2000)
	.registerAsHeldWeapon();

export const wpnMeleeXmascandystick2 = new WeaponBuilder(entities.xmascandystick2)
	.setMuzzleFlash([entities.wpnWouthMeleeSwing1Red], point(26, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(14)
	.specification.setFireRate(2000)
	.registerAsHeldWeapon();

export const wpnMeleeSledgehammer = new WeaponBuilder(entities.sledgehammer)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray], point(24, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(40)
	.specification.setFireRate(3200)
	.registerAsHeldWeapon();

export const wpnMeleeStopsign = new WeaponBuilder(entities.stopsign)
	.setMuzzleFlash([entities.wpnWouthMeleeSwing1Red], point(-1, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(24)
	.specification.setFireRate(2600)
	.registerAsHeldWeapon();

export const wpnMeleeNukaSign = new WeaponBuilder(entities.nukaSign)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1RedLight], point(-1, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(24)
	.specification.setFireRate(2600)
	.registerAsHeldWeapon();

export const wpnMeleeSparkleSign = new WeaponBuilder(entities.sparkleSign)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1PurpleLight], point(-1, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(24)
	.specification.setFireRate(2600)
	.registerAsHeldWeapon();

export const wpnMeleeXmasstopsign = new WeaponBuilder(entities.xmasstopsign)
	.setMuzzleFlash([entities.wpnWouthMeleeSwing1Red], point(-1, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(26)
	.specification.setFireRate(2600)
	.registerAsHeldWeapon();

export const wpnMeleeElectroProd = new WeaponBuilder(entities.electroProd)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1BlueLight], point(21, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(5)
	.specification.setFireRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeRipper = new WeaponBuilder(entities.ripper)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Gray3], point(20, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(25)
	.specification.setFireRate(1800)
	.registerAsHeldWeapon();

export const wpnMeleeStick1empty = new WeaponBuilder(entities.stick1empty)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Brown], point(20, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(2)
	.specification.setFireRate(1800)
	.registerAsHeldWeapon();

export const wpnMeleeStick2empty = new WeaponBuilder(entities.stick2empty)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1Brown], point(20, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(2)
	.specification.setFireRate(1800)
	.registerAsHeldWeapon();

//npc
export const wpnMeleeNPCGrippa = new WeaponBuilder(entities.wpnNPCGrippa)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1GreenLight], point(27, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(25)
	.specification.setFireRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeNPCGhoulbite = new WeaponBuilder(entities.wpnNPCGhoulbite)
	.setMuzzleFlash([entities.wpnMouthMeleeGhoulBite], point(14, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(15)
	.specification.setFireRate(2500)
	.registerAsHeldWeapon();

export const wpnMeleeNPCXmasTree = new WeaponBuilder(entities.wpnNPCXmasTree)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1GreenLight], point(4, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(45)
	.specification.setFireRate(3333)
	.registerAsHeldWeapon();
export const wpnMeleeNPCXmasTreeBig = new WeaponBuilder(entities.wpnNPCXmasTreeBig)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1GreenLight], point(4, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(67)
	.specification.setFireRate(5555)
	.registerAsHeldWeapon();

//unique
export const wpnMeleeUniqueKrivbekhavi = new WeaponBuilder(entities.wpnMeleeUniqueKrivbekhavi)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1GreenLight], point(27, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(25)
	.specification.setFireRate(1500)
	.registerAsHeldWeapon();

//other
export const wpnBanhammer = new WeaponBuilder(entities.banhammer)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1RedLight], point(14, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(150)
	.specification.setFireRate(500)
	.registerAsHeldWeapon();

export const wpn999 = new WeaponBuilder(entities.wpn999)
	.setMuzzleFlash([entities.wpnMouthMeleeSwing1RedLight], point(14, 70))
	.setBarrel(0.71875, 0)
	.specification.setDamage(1337)
	.specification.setFireRate(500)
	.registerAsHeldWeapon();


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
//pickaxe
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
