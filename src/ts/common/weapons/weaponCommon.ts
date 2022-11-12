// NOTE: This is heavily striped logic from guns branch to make it work on master

import { CreateMirrorEntity, Point, WeaponDescription, WeaponSpeciation } from '../interfaces';
import { point } from '../utils';
import { CreateEntityMethod } from '../interfaces';
import { registerHeldWeapons } from './weaponHeldDef';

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
		holdWeapons.set(this.type, this.build());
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

registerHeldWeapons();
