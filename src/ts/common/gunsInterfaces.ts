import { Point, Entity, Pony, CreateEntityMethod } from './interfaces/interfaces';

export interface WeaponDescriptions {
	[type: number]: WeaponDescription;
}
export interface WeaponBulletBase {
	entity: CreateEntityMethod[];
	lifeTime: number;
}
export interface WeaponBullet extends WeaponBulletBase {
	speed: number;
}
export interface WeaponCasing extends WeaponBulletBase {
	offset: Point;
}
export interface WeaponDescription {
	shootingGun?: number;
	bullet: WeaponBullet;
	casing?: WeaponCasing;
	barrel: Point;
	muzzleFlash?: CreateEntityMethod[];
}
export interface ShootEntity {
	entity?: Entity;
	speed: number;
	time: number;
	lifeTime: number;
}
export interface ShootCasingEntity extends Omit<ShootEntity, 'speed'> {
	trajectory: Point[];
}
export interface Shoot {
	pony: Pony;
	flash?: Entity;
	casing?: ShootCasingEntity;
	bullet: ShootEntity;
	barrel: () => Point;
}
export interface Casing {
	trajectory: Point[];
	entity: Entity;
}

export interface HoldingGunState {
	holding: Entity | undefined;
	timeout: NodeJS.Timeout;
}
