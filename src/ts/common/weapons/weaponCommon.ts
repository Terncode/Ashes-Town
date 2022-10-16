import { getBattleSaddleInvItem } from '../battleSaddleMap';
import { BattleSaddleGun, CreateInventoryItem, CreateMirrorEntity, FiringMode, InventoryAdditionalData, Playable, Point, WeaponData, WeaponDescription, WeaponSound, WeaponSpeciation } from '../interfaces';
import { getItemFromHoldable } from '../inventory';
import { point } from '../utils';
import { CreateEntityMethod } from '../interfaces';
import { registerBattleSaddleWeapons } from './weaponBattleSaddleDef';
import { registerHeldWeapons } from './weaponHeldDef';

export const bulletEntities = new Set<number>();
export const holdWeapons = new Map<number, WeaponDescription>();
export const battleSaddleWeapons = new Map<number, WeaponDescription>();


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

	setForce(force: number) {
		if (force > 20 && force < 0) throw Error(`Force not in rage got ${force} allowed 0-20`);
		this.base.force = force;
		return this.weaponCreator;
	}

	setReloadTime(reloadTime: number) {
		if (reloadTime < 0) throw Error(`Reload time cannot be less than 0`);
		this.base.reloadTime = reloadTime;
		return this.weaponCreator;
	}

	setMagAmmo(magAmmo: number) {
		if (magAmmo < 1) throw Error(`magAmmo time cannot be less than 1`);
		this.base.magAmmo = magAmmo;
		return this.weaponCreator;
	}

	build(melee: boolean) {
		if (!melee && this.base.accuracy === undefined) throw new Error('"accuracy" is missing in specification');
		if (this.base.damage === undefined) throw new Error('"damage" is missing in specification');
		if (this.base.fireRate === undefined) throw new Error('"fireRate" is missing in specification');
		if (!melee && this.base.force === undefined) throw new Error('"force" is missing in specification');
		if (!melee && this.base.magAmmo === undefined) throw new Error('"magAmmo" is missing in specification');
		if (!melee && this.base.reloadTime === undefined) throw new Error('"reloadTime" is missing in specification');
		return this.base as WeaponSpeciation;
	}
}

export class WeaponSoundBuilder {
	private sound: WeaponSound = {};

	constructor(private weaponCreator: WeaponBuilder) {}

	setEmpty(playable: Playable[]) {
		this.sound.empty = playable;
		return this.weaponCreator;
	}

	setFire(playable: Playable[]) {
		this.sound.fire = playable;
		return this.weaponCreator;
	}

	setModeSwitch(playable: Playable[]) {
		this.sound.modeSwitch = playable;
		return this.weaponCreator;
	}

	setReload(playable: Playable[]) {
		this.sound.reload = playable;
		return this.weaponCreator;
	}

	addEmpty(playable: Playable) {
		if (!this.sound.empty)
			this.sound.empty = [];
		this.sound.empty!.push(playable);
		return this.weaponCreator;
	}

	addFire(playable: Playable) {
		if (!this.sound.fire)
			this.sound.fire = [];
		this.sound.fire!.push(playable);
		return this.weaponCreator;
	}

	addReload(playable: Playable) {
		if (!this.sound.reload)
			this.sound.reload = [];
		this.sound.reload!.push(playable);
		return this.weaponCreator;
	}

	addModeSwitch(playable: Playable) {
		if (!this.sound.modeSwitch)
			this.sound.modeSwitch = [];
		this.sound.modeSwitch!.push(playable);
		return this.weaponCreator;
	}

	build() {
		return this.sound;
	}
}

export class WeaponBuilder {
	private base: Partial<WeaponDescription> = {};
	private _specification = new WeaponSpecificatorBuilder(this);
	private _sounds = new WeaponSoundBuilder(this);
	private type: number;
	constructor(entity: CreateEntityMethod | BattleSaddleGun, shooting?: CreateEntityMethod) {
		this.type = entity.type;
		if (shooting) {
			this.base.shootingGun = shooting.type;
		}
	}

	setMagazine(magazine: CreateInventoryItem) {
		this.base.magazine = magazine;
		return this;
	}

	setBarrel(x: number, y: number) {
		this.base.barrel = point(x, y);
		return this;
	}
	setWeaponDamage(max: number, min: number) {

		this.base.weaponDamage = {
			max,
			min
		};
		return this;
	}

	setCasing(entities: CreateMirrorEntity[], lifeTime: number, offset: Point, trajectoryCircle?: Point) {
		this.base.casing = {
			entity: entities,
			lifeTime,
			offset,
			trajectoryCircle
		};
		return this;
	}
	setMuzzleFlash(entities: CreateMirrorEntity[], offset: Point) {
		this.base.muzzleFlash = {
			entities,
			offset,
		};
		return this;
	}

	setFireModeFlag(fireingMode: FiringMode) {
		this.base.firingModes = fireingMode;
		return this;
	}

	setBullet(entity: CreateMirrorEntity[], speed: number, lifeTime: number, offset?: Point) {
		this.base.bullet = {
			entity,
			lifeTime,
			speed,
			offset
		};
		return this;
	}
	get specification() {
		return this._specification;
	}
	get sounds() {
		return this._sounds;
	}
	registerAsBattleSaddleWeapon() {
		if (battleSaddleWeapons.has(this.type))
			throw new Error(`Weapon battleSaddleWeapons[${this.type}] is already registered!`);
		battleSaddleWeapons.set(this.type, this.build());
	}
	registerAsHeldWeapon() {
		if (holdWeapons.has(this.type))
			throw new Error(`Weapon holdWeapons[${this.type}] is already registered!`);
		holdWeapons.set(this.type, this.build());
	}

	private build(): WeaponDescription {
		this.base.specifications = this._specification.build(this.base.firingModes === FiringMode.Melee);
		this.base.sounds = this._sounds.build();
		const requiredProperties: (keyof WeaponDescription)[] = ['barrel', 'firingModes'];
		if (this.base.firingModes !== FiringMode.Melee) {
			requiredProperties.push('bullet');
			requiredProperties.push('magazine');
		}
		requiredProperties.forEach(p => {
			if (this.base[p] === undefined) {
				throw new Error(`Property "${p}" was never set but it is required`);
			}
		});
		return this.base as WeaponDescription;
	}
}


function funCreateRef(weaponDescription: WeaponDescription, _type: number, battleSaddle: boolean, _index: number) {
	const descriptor = battleSaddle ? battleSaddleWeapons : holdWeapons;
	const shootingGun = weaponDescription.shootingGun;

	for (const bulletEntity of weaponDescription.bullet.entity) {
		bulletEntities.add(bulletEntity.type);
		bulletEntities.add(bulletEntity.mirrored.type);
	}
	if (shootingGun) {
		if (!descriptor.get(shootingGun)) {
			descriptor.set(shootingGun, weaponDescription);
		} else if (DEVELOPMENT) {
			console.error(`Shooting gun already referenced`);
		}
	}
}


type TypeWeaponDefIterator = (weaponDescription: WeaponDescription, type: number, battleSaddle: boolean, index: number) => void;
export function weaponDefIterator(callback: TypeWeaponDefIterator) {
	Array.from(holdWeapons).forEach(([type, weapon], i) => callback(weapon, type, false, i));
	Array.from(holdWeapons).forEach(([type, weapon], i) => callback(weapon, type, true, i));
}

registerHeldWeapons();
registerBattleSaddleWeapons();

weaponDefIterator(SERVER ? (weaponDescription: WeaponDescription, type: number, isBattleSaddle: boolean) => {
	const dam = weaponDescription.weaponDamage;

	const item = getItemFromHoldable<WeaponData>(type);
	if (item && item.additionalData !== InventoryAdditionalData.WeaponData) {
		throw new Error(`Invalid additionalData on inv weapon "${item.id}" is required for magazines to work`);
	}
	for (const bulletEntity of weaponDescription.bullet.entity) {
		bulletEntities.add(bulletEntity.type);
		bulletEntities.add(bulletEntity.mirrored.type);
	}
	let damage = dam ? [dam.max, dam.min].filter(e => e) as number[] : null;
	if (DEVELOPMENT && damage) {
		const inv = isBattleSaddle ? getBattleSaddleInvItem(type) : getItemFromHoldable(type);
		if (inv && !inv.maxDurability) {
			console.error(`Missing durability on inv item "${inv.id}"`);
		}
	}
} : funCreateRef);
