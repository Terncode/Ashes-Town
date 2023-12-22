import {
	Point, WeaponDescriptionBase,
	WeaponDescriptionMelee, WeaponSpeciationBase, WeaponSpeciationMelee, WeaponType
} from './interfaces/interfaces';
import { point } from './utils';
import { CreateEntityMethod } from './interfaces/interfaces';
import * as entities from './entities';
import { rect } from './rect';
import { toWorldX, toWorldY } from './positionUtils';

export const holdWeapons = new Map<number, WeaponDescriptionBase<any>>();


export class WeaponBuilderBase<WS extends WeaponSpeciationBase, WD extends WeaponDescriptionBase<WS>> {
	protected base: Partial<WD> = {};
	protected _specification = new WeaponSpecificatorBuilder<WS, WD>(this);
	protected entityType: number;
	constructor(entity: CreateEntityMethod) {
		this.entityType = entity.type;
	}

	setWeaponDamage(max: number, min: number) {
		this.base.weaponDamage = {
			max,
			min
		};
		return this;
	}

	registerAsHeldWeapon() {
		this.base.entityType = this.entityType;
		if (holdWeapons.has(this.entityType))
			throw new Error(`Weapon holdWeapons[${this.entityType}] is already registered!`);
		const weapon = this.build();
		holdWeapons.set(this.entityType, weapon);
		return weapon;
	}

	protected build() {
		this.base.specifications = this._specification.build();
		// requiredProperties.forEach(p => {
		// 	if (this.base[p] === undefined) {
		// 		throw new Error(`Property "${p}" was never set but it is required`);
		// 	}
		// });
		return this.base as WD;
	}

	get specification() {
		return this._specification;
	}
}

class WeaponSpecificatorBuilder<WS extends WeaponSpeciationBase, WD extends WeaponDescriptionBase<WS>> {
	private base: Partial<WS> = {};
	constructor(private weaponCreator: WeaponBuilderBase<WS, WD>) {}

	setDamage(damage: number) {
		if (damage < 0) throw Error(`Damage not in rage got ${damage} allowed 0-100`);
		this.base.damage = damage;
		return this.weaponCreator;
	}

	setRate(rate: number) {
		if (rate < 0) throw Error(`Rate cannot be less than 0 get ${rate}`);
		this.base.rate = rate;
		return this.weaponCreator;
	}

	build() {
		if (this.base.damage === undefined) throw new Error('"damage" is missing in specification');
		if (this.base.rate === undefined) throw new Error('"rate" is missing in specification');
		return this.base as WS;
	}
}

// class WeaponBuilderFirearm extends WeaponBuilderBase<WeaponSpeciationFirearm, WeaponDescriptionFirearm> {
// 	private base: Partial<WeaponDescriptionFirearm> = {};
//	constructor(entity: CreateEntityMethod) {
//		super(entity);
//		this.base.type = WeaponType.Firearm;
//	}
// setAccuracy(accuracy: number) {
// 	if (accuracy >= 100 && accuracy < 0) throw Error(`Accuracy not in rage got ${accuracy} allowed 0-100`);
// 	this.base.accuracy = accuracy;
// 	return this.weaponCreator;
// }
//if (this.base.accuracy === undefined) throw new Error('"accuracy" is missing in specification');
// 	setBarrel(x: number, y: number) {
// 		this.base.barrel = point(x, y);
// 		return this;
// 	}
// 	setMuzzleFlash(entities: CreateMirrorEntity[], offset: Point) {
// 		this.base.muzzleFlash = {
// 			entities,
// 			offset
// 		};
// 		return this;
// 	}
// }

class WeaponBuilderMelee extends WeaponBuilderBase<WeaponSpeciationMelee, WeaponDescriptionMelee>{
	constructor(entity: CreateEntityMethod) {
		super(entity);
		this.base.type = WeaponType.Melee;
	}

	setHitBox(x: number, y: number, w: number, h: number, anchor?: Point) {
		x = toWorldX(x);
		y = toWorldY(y);
		w = toWorldX(w);
		h = toWorldY(h);
		if (anchor) {
			anchor.x = toWorldX(anchor.x);
			anchor.y = toWorldY(anchor.y);
		}
		const added = 0.15;
		const sm = SERVER ? 1 + (added * 2): 1;
		const sm2 = SERVER ? 1 + (added * 2) : 1;
		const rectBox = rect(x * sm2, y * sm2, w * sm, h * sm);
		anchor = anchor || point(rectBox.x + (rectBox.w / 2) + 0.5, rectBox.y);
		this.base.hitBox = {
			rect: rectBox,
			anchor
		};
		// if (!SERVER) {
		// 	this.base.hitBox.x = 0;
		// }
		return this;
	}

	setSwingEffect(entities: CreateEntityMethod[], offset: Point) {
		this.base.swingEffect = {
			entities,
			offset,
		};
		return this;
	}

	build() {
		if (!('hitBox' in this.base))
			throw new Error('hitBox is missing');
		return super.build();
	}
}

type TypeWeaponDefIterator = (weaponDescription: WeaponDescriptionBase<any>, type: number, battleSaddle: boolean, index: number) => void;
export function weaponDefIterator(callback: TypeWeaponDefIterator) {
	Array.from(holdWeapons).forEach(([type, weapon], i) => callback(weapon, type, false, i));
	Array.from(holdWeapons).forEach(([type, weapon], i) => callback(weapon, type, true, i));
}

export function isMeleeWeapon(weaponDes: WeaponDescriptionBase<any>): weaponDes is WeaponDescriptionMelee {
	return weaponDes.type === WeaponType.Melee;
}

export function isFirearmWeapon(weaponDes: WeaponDescriptionBase<any>): weaponDes is WeaponDescriptionMelee {
	return weaponDes.type === WeaponType.Firearm;
}
const extraRange = 10;
const extraRangeAnchor = 5;

export const wpnMeleeCombatKnife = new WeaponBuilderMelee(entities.combatKnife)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray], point(27, 70))
	.setHitBox(-10, 0, 32 + extraRange, 26, point(30 + extraRangeAnchor, 0))
	.specification.setDamage(17)
	.specification.setRate(1200)
	.registerAsHeldWeapon();

export const wpnMeleeCombatKnifeBlood = new WeaponBuilderMelee(entities.combatKnifeBlood)
	.setSwingEffect([entities.wpnMouthMeleeSwing1White], point(27, 70))
	.setHitBox(-10, 0, 32 + extraRange, 26, point(30 + extraRangeAnchor, 0))
	.specification.setDamage(17)
	.specification.setRate(1200)
	.registerAsHeldWeapon();

export const wpnMeleeRazor = new WeaponBuilderMelee(entities.razor)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray], point(26, 70))
	.setHitBox(-10, 0, 33 + extraRange, 26, point(31 + extraRangeAnchor, 0))
	.specification.setDamage(10)
	.specification.setRate(750)
	.registerAsHeldWeapon();

export const wpnMeleeCleaver = new WeaponBuilderMelee(entities.cleaver)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray], point(26, 70))
	.setHitBox(-10, 0, 33 + extraRange, 26, point(31 + extraRangeAnchor, 0))
	.specification.setDamage(17)
	.specification.setRate(1750)
	.registerAsHeldWeapon();

export const wpnMeleeKnife = new WeaponBuilderMelee(entities.knife) //kitchen knife
	.setSwingEffect([entities.wpnMouthMeleeSwing1White], point(24, 70))
	.setHitBox(-10, 0, 35 + extraRange, 26, point(33 + extraRangeAnchor, 0))
	.specification.setDamage(15)
	.specification.setRate(1100)
	.registerAsHeldWeapon();

export const wpnMeleeSickle = new WeaponBuilderMelee(entities.sickle)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray2], point(22, 70))
	.setHitBox(-10, 0, 37 + extraRange, 26, point(35 + extraRangeAnchor, 0))
	.specification.setDamage(20)
	.specification.setRate(1300)
	.registerAsHeldWeapon();

export const wpnMeleeKatana = new WeaponBuilderMelee(entities.katana)
	.setSwingEffect([entities.wpnMouthMeleeSwing1White], point(12, 70))
	.setHitBox(-10, 0, 47 + extraRange, 26, point(45 + extraRangeAnchor, 0))
	.specification.setDamage(20)
	.specification.setRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeHatchet1 = new WeaponBuilderMelee(entities.hatchet1)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray], point(30, 70))
	.setHitBox(-10, 0, 29 + extraRange, 26, point(27 + extraRangeAnchor, 0))
	.specification.setDamage(24)
	.specification.setRate(1700)
	.registerAsHeldWeapon();

export const wpnMeleeHatchet2 = new WeaponBuilderMelee(entities.hatchet2)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray], point(30, 70))
	.setHitBox(-10, 0, 29 + extraRange, 26, point(27 + extraRangeAnchor, 0))
	.specification.setDamage(24)
	.specification.setRate(1700)
	.registerAsHeldWeapon();

export const wpnMeleeMachetev1 = new WeaponBuilderMelee(entities.machetev1)
	.setSwingEffect([entities.wpnMouthMeleeSwing1White], point(20, 70))
	.setHitBox(-10, 0, 39 + extraRange, 26, point(37 + extraRangeAnchor, 0))
	.specification.setDamage(24)
	.specification.setRate(1700)
	.registerAsHeldWeapon();

export const wpnMeleeMachetev2 = new WeaponBuilderMelee(entities.machetev2)
	.setSwingEffect([entities.wpnMouthMeleeSwing1White], point(20, 70))
	.setHitBox(-10, 0, 39 + extraRange, 26, point(37 + extraRangeAnchor, 0))
	.specification.setDamage(24)
	.specification.setRate(1700)
	.registerAsHeldWeapon();

export const wpnMeleeSpear = new WeaponBuilderMelee(entities.spear)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Brown], point(3, 70))
	.setHitBox(-10, 0, 56 + extraRange, 26, point(50 + extraRangeAnchor, 0))
	.specification.setDamage(24)
	.specification.setRate(2700)
	.registerAsHeldWeapon();

export const wpnMeleeScythe = new WeaponBuilderMelee(entities.scythe)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray], point(16, 70))
	.setHitBox(-10, 0, 43 + extraRange, 26, point(41 + extraRangeAnchor, 0))
	.specification.setDamage(26)
	.specification.setRate(2700)
	.registerAsHeldWeapon();

export const wpnMeleePickaxe = new WeaponBuilderMelee(entities.pickaxe)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray], point(28, 70))
	.setHitBox(-10, 0, 31 + extraRange, 26, point(29 + extraRangeAnchor, 0))
	.specification.setDamage(27)
	.specification.setRate(2100)
	.registerAsHeldWeapon();

export const wpnMeleeXmasknifeSpear = new WeaponBuilderMelee(entities.xmasknifeSpear)
	.setSwingEffect([entities.wpnMouthMeleeSwing1White], point(0, 70))
	.setHitBox(-10, 0, 59 + extraRange, 26, point(53 + extraRangeAnchor, 0))
	.specification.setDamage(29)
	.specification.setRate(2700)
	.registerAsHeldWeapon();

export const wpnMeleeKnifeSpear = new WeaponBuilderMelee(entities.knifeSpear)
	.setSwingEffect([entities.wpnMouthMeleeSwing1White], point(0, 70))
	.setHitBox(-10, 0, 59 + extraRange, 26, point(53 + extraRangeAnchor, 0))
	.specification.setDamage(27)
	.specification.setRate(2700)
	.registerAsHeldWeapon();

export const wpnMeleeFireaxe = new WeaponBuilderMelee(entities.fireaxe)
	.setSwingEffect([entities.wpnWouthMeleeSwing1Red], point(24, 70))
	.setHitBox(-10, 0, 35 + extraRange, 26, point(33 + extraRangeAnchor, 0))
	.specification.setDamage(30)
	.specification.setRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeWrench = new WeaponBuilderMelee(entities.wrench)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray2], point(27, 70))
	.setHitBox(-10, 0, 32 + extraRange, 26, point(30 + extraRangeAnchor, 0))
	.specification.setDamage(10)
	.specification.setRate(1700)
	.registerAsHeldWeapon();

export const wpnMeleePan = new WeaponBuilderMelee(entities.pan)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray3], point(24, 70))
	.setHitBox(-10, 0, 35 + extraRange, 26, point(33 + extraRangeAnchor, 0))
	.specification.setDamage(7)
	.specification.setRate(1900)
	.registerAsHeldWeapon();

export const wpnMeleePan2 = new WeaponBuilderMelee(entities.pan2)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray3], point(25, 70))
	.setHitBox(-10, 0, 34 + extraRange, 26, point(32 + extraRangeAnchor, 0))
	.specification.setDamage(7)
	.specification.setRate(1900)
	.registerAsHeldWeapon();

export const wpnMeleeGolfclub = new WeaponBuilderMelee(entities.golfclub)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray], point(19, 70))
	.setHitBox(-10, 0, 40 + extraRange, 26, point(38 + extraRangeAnchor, 0))
	.specification.setDamage(16)
	.specification.setRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeXmasgolfclub = new WeaponBuilderMelee(entities.xmasgolfclub)
	.setSwingEffect([entities.wpnWouthMeleeSwing1Red], point(19, 70))
	.setHitBox(-10, 0, 40 + extraRange, 26, point(38 + extraRangeAnchor, 0))
	.specification.setDamage(18)
	.specification.setRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeBoard1 = new WeaponBuilderMelee(entities.board1)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Wood], point(21, 70))
	.setHitBox(-10, 0, 38 + extraRange, 26, point(36 + extraRangeAnchor, 0))
	.specification.setDamage(10)
	.specification.setRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeBoard2 = new WeaponBuilderMelee(entities.board2) //with nails
	.setSwingEffect([entities.wpnMouthMeleeSwing1Wood], point(21, 70))
	.setHitBox(-10, 0, 38 + extraRange, 26, point(36 + extraRangeAnchor, 0))
	.specification.setDamage(14)
	.specification.setRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleePoolcueheld = new WeaponBuilderMelee(entities.poolcueheld)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Wood], point(-3, 70))
	.setHitBox(-10, 0, 62 + extraRange, 26, point(60 + extraRangeAnchor, 0))
	.specification.setDamage(4)
	.specification.setRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeBaseballbat = new WeaponBuilderMelee(entities.baseballbat)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Wood], point(23, 70))
	.setHitBox(-10, 0, 36 + extraRange, 26, point(34 + extraRangeAnchor, 0))
	.specification.setDamage(18)
	.specification.setRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeBaseballbat1 = new WeaponBuilderMelee(entities.baseballbat1)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Wood], point(23, 70))
	.setHitBox(-10, 0, 36 + extraRange, 26, point(34 + extraRangeAnchor, 0))
	.specification.setDamage(18)
	.specification.setRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeBaseballbat2 = new WeaponBuilderMelee(entities.baseballbat2)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Wood], point(23, 70))
	.setHitBox(-10, 0, 36 + extraRange, 26, point(34 + extraRangeAnchor, 0))
	.specification.setDamage(24)
	.specification.setRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeBaton = new WeaponBuilderMelee(entities.baton)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray3], point(23, 70))
	.setHitBox(-10, 0, 36 + extraRange, 26, point(34 + extraRangeAnchor, 0))
	.specification.setDamage(7)
	.specification.setRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeHockeystick = new WeaponBuilderMelee(entities.hockeystick)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Wood], point(18, 70))
	.setHitBox(-10, 0, 41 + extraRange, 26, point(39 + extraRangeAnchor, 0))
	.specification.setDamage(25)
	.specification.setRate(2700)
	.registerAsHeldWeapon();

export const wpnXmashockeystick = new WeaponBuilderMelee(entities.xmashockeystick)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Wood], point(18, 70))
	.setHitBox(-10, 0, 41 + extraRange, 26, point(39 + extraRangeAnchor, 0))
	.specification.setDamage(27)
	.specification.setRate(2700)
	.registerAsHeldWeapon();

export const wpnMeleeBaseballbatxmas = new WeaponBuilderMelee(entities.baseballbatxmas)
	.setSwingEffect([entities.wpnWouthMeleeSwing1Red], point(23, 70))
	.setHitBox(-10, 0, 36 + extraRange, 26, point(34 + extraRangeAnchor, 0))
	.specification.setDamage(20)
	.specification.setRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeXmascandystick1 = new WeaponBuilderMelee(entities.xmascandystick1)
	.setSwingEffect([entities.wpnWouthMeleeSwing1Red], point(26, 70))
	.setHitBox(-10, 0, 33 + extraRange, 26, point(31 + extraRangeAnchor, 0))
	.specification.setDamage(14)
	.specification.setRate(2000)
	.registerAsHeldWeapon();

export const wpnMeleeXmascandystick2 = new WeaponBuilderMelee(entities.xmascandystick2)
	.setSwingEffect([entities.wpnWouthMeleeSwing1Red], point(26, 70))
	.setHitBox(-10, 0, 33 + extraRange, 26, point(31 + extraRangeAnchor, 0))
	.specification.setDamage(14)
	.specification.setRate(2000)
	.registerAsHeldWeapon();

export const wpnMeleeSledgehammer = new WeaponBuilderMelee(entities.sledgehammer)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray], point(24, 70))
	.setHitBox(-10, 0, 35 + extraRange, 26, point(33 + extraRangeAnchor, 0))
	.specification.setDamage(40)
	.specification.setRate(4500)
	.registerAsHeldWeapon();

export const wpnMeleeStopsign = new WeaponBuilderMelee(entities.stopsign)
	.setSwingEffect([entities.wpnWouthMeleeSwing1Red], point(-1, 70))
	.setHitBox(-10, 0, 55 + extraRange, 26, point(53 + extraRangeAnchor, 0))
	.specification.setDamage(24)
	.specification.setRate(2600)
	.registerAsHeldWeapon();

export const wpnMeleeNukaSign = new WeaponBuilderMelee(entities.nukaSign)
	.setSwingEffect([entities.wpnMouthMeleeSwing1RedLight], point(-1, 70))
	.setHitBox(-10, 0, 55 + extraRange, 26, point(53 + extraRangeAnchor, 0))
	.specification.setDamage(24)
	.specification.setRate(2600)
	.registerAsHeldWeapon();

export const wpnMeleeSparkleSign = new WeaponBuilderMelee(entities.sparkleSign)
	.setSwingEffect([entities.wpnMouthMeleeSwing1PurpleLight], point(-1, 70))
	.setHitBox(-10, 0, 55 + extraRange, 26, point(53 + extraRangeAnchor, 0))
	.specification.setDamage(24)
	.specification.setRate(2600)
	.registerAsHeldWeapon();

export const wpnMeleeXmasstopsign = new WeaponBuilderMelee(entities.xmasstopsign)
	.setSwingEffect([entities.wpnWouthMeleeSwing1Red], point(-1, 70))
	.setHitBox(-10, 0, 55 + extraRange, 26, point(53 + extraRangeAnchor, 0))
	.specification.setDamage(26)
	.specification.setRate(2600)
	.registerAsHeldWeapon();

export const wpnMeleeElectroProd = new WeaponBuilderMelee(entities.electroProd)
	.setSwingEffect([entities.wpnMouthMeleeSwing1BlueLight], point(21, 70))
	.setHitBox(-10, 0, 38 + extraRange, 26, point(36 + extraRangeAnchor, 0))
	.specification.setDamage(5)
	.specification.setRate(2200)
	.registerAsHeldWeapon();

export const wpnMeleeRipper = new WeaponBuilderMelee(entities.ripper)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Gray3], point(20, 70))
	.setHitBox(-10, 0, 39 + extraRange, 26, point(37 + extraRangeAnchor, 0))
	.specification.setDamage(25)
	.specification.setRate(1800)
	.registerAsHeldWeapon();

export const wpnMeleeStick1empty = new WeaponBuilderMelee(entities.stick1empty)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Brown], point(20, 70))
	.setHitBox(-10, 0, 39 + extraRange, 26, point(37 + extraRangeAnchor, 0))
	.specification.setDamage(2)
	.specification.setRate(1800)
	.registerAsHeldWeapon();

export const wpnMeleeStick2empty = new WeaponBuilderMelee(entities.stick2empty)
	.setSwingEffect([entities.wpnMouthMeleeSwing1Brown], point(20, 70))
	.setHitBox(-10, 0, 39 + extraRange, 26, point(37 + extraRangeAnchor, 0))
	.specification.setDamage(2)
	.specification.setRate(1800)
	.registerAsHeldWeapon();

//npc
export const wpnMeleeNPCGrippa = new WeaponBuilderMelee(entities.wpnNPCGrippa)
	.setSwingEffect([entities.wpnMouthMeleeSwing1GreenLight], point(27, 70))
	.setHitBox(-10, 0, 32, 26, point(30, 0))
	.specification.setDamage(25)
	.specification.setRate(1500)
	.registerAsHeldWeapon();

export const wpnMeleeNPCGhoulbite = new WeaponBuilderMelee(entities.wpnNPCGhoulbite)
	.setSwingEffect([entities.wpnMouthMeleeGhoulBite], point(14, 70))
	.setHitBox(-10, 0, 31, 26, point(26, 0))
	.specification.setDamage(15)
	.specification.setRate(2500)
	.registerAsHeldWeapon();

export const wpnMeleeNPCBite = new WeaponBuilderMelee(entities.wpnNPCBite)
	.setSwingEffect([entities.wpnMouthMeleeBite], point(14, 70))
	.setHitBox(-10, 0, 31, 26, point(26, 0))
	.specification.setDamage(15)
	.specification.setRate(2500)
	.registerAsHeldWeapon();

export const wpnMeleeNPCXmasTree = new WeaponBuilderMelee(entities.wpnNPCXmasTree)
	.setSwingEffect([entities.wpnMouthMeleeSwing1GreenLight], point(4, 70))
	.setHitBox(-14, 0, 60, 26, point(46, 0))
	.specification.setDamage(45)
	.specification.setRate(2222)
	.registerAsHeldWeapon();
export const wpnMeleeNPCXmasTreeBig = new WeaponBuilderMelee(entities.wpnNPCXmasTreeBig)
	.setSwingEffect([entities.wpnMouthMeleeSwing1GreenLight], point(4, 70))
	.setHitBox(-10, 0, 80, 26, point(53, 0))
	.specification.setDamage(67)
	.specification.setRate(3333)
	.registerAsHeldWeapon();

//unique
export const wpnMeleeUniqueKrivbekhavi = new WeaponBuilderMelee(entities.wpnMeleeUniqueKrivbekhavi)
	.setSwingEffect([entities.wpnMouthMeleeSwing1GreenLight], point(27, 70))
	.setHitBox(-10, 0, 32 + extraRange + extraRange, 26, point(30 + extraRangeAnchor, 0))
	.specification.setDamage(25)
	.specification.setRate(1500)
	.registerAsHeldWeapon();
export const wpnMeleeUniqueXmasTree = new WeaponBuilderMelee(entities.wpnMeleeUniqueXmasTree)
	.setSwingEffect([entities.wpnMouthMeleeSwing1GreenLight], point(4, 70))
	.setHitBox(-10, 0, 60, 26, point(52, 0))
	.specification.setDamage(40)
	.specification.setRate(4000)
	.registerAsHeldWeapon();

//other
export const wpnBanhammer = new WeaponBuilderMelee(entities.banhammer)
	.setSwingEffect([entities.wpnMouthMeleeSwing1RedLight], point(14 + extraRangeAnchor, 70))
	.setHitBox(-10, 0, 45, 26, point(43, 0))
	.specification.setDamage(150)
	.specification.setRate(500)
	.registerAsHeldWeapon();

export const wpn999 = new WeaponBuilderMelee(entities.wpn999)
	.setSwingEffect([entities.wpnMouthMeleeSwing1RedLight], point(14 + extraRangeAnchor, 70))
	.setHitBox(-10, 0, 45 + extraRange, 26, point(43, 0))
	.specification.setDamage(1337)
	.specification.setRate(333)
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
