import { random, sample } from 'lodash';
import { isPonyColliding } from '../common/collision';
import * as entities from '../common/entities';
import { isFacingRight } from '../common/entityUtils';
import { CreateMirrorEntity, Entity, Point, Pony, WorldMap } from '../common/interfaces';
import { point, removeItem } from '../common/utils';
import { addEntity, removeEntity } from '../common/worldMap';

interface WeaponDescriptions {
	[type: number]: WeaponDescription;
}

interface WeaponBulletBase {
	entity: CreateMirrorEntity[];
	lifeTime: number;
}

interface WeaponBullet extends WeaponBulletBase {
	speed: number;
}
interface WeaponCasing extends WeaponBulletBase {
	offset: Point;
}

interface WeaponDescription {
	bullet: WeaponBullet;
	casing?: WeaponCasing;
	barrel: Point;
	muzzleFlash?: CreateMirrorEntity[];
}

interface ShootEntity {
	entity?: Entity;
	speed: number;
	time: number;
	lifeTime: number;
}
interface ShootCasingEntity extends Omit<ShootEntity, 'speed'> {
	trajectory: Point[];
}
interface Shoot {
	pony: Pony;
	flash?: Entity;
	casing?: ShootCasingEntity;
	bullet: ShootEntity;
	barrel: () => Point;
}

interface Casing {
	trajectory: Point[];
	entity: Entity;
}

const weaponDescriptions: WeaponDescriptions = {
	[entities.smg9mm.type] : {
		bullet: {
			entity: [entities.bullet5], // array of entities
			speed: 20, // The speed that bullet travel
			lifeTime: 2, // The time that bullet should disappear
		},
		casing: {
			entity: [entities.caseAnim],
			offset: point(0.875, 1.15625),
			lifeTime: 1,
		},
		barrel: point(0.71875, 0),
		muzzleFlash: [entities.shot1, entities.shot2, entities.shot3]
	},
	[entities.plasmapistol.type] : {
		bullet: {
			entity: [entities.plasma],
			speed: 20,
			lifeTime: 2,
		},
		barrel: point(0.71875, 0),
	},
	[entities.laserpistol.type] : {
		bullet: {
			entity: [entities.laser1],
			speed: -1,
			lifeTime: 2,
		},
		barrel: point(0.71875, 0),
	}
};

const bullets: Shoot[] = [];

export function shoot(map: WorldMap, pony: Pony, weaponType: number) {
	const weapon = weaponDescriptions[weaponType];
	if (!weapon) {
		DEVELOPMENT && console.warn(`Missing gun definition for entity type ${weaponType}`);
		return;
	}

	const flipped = isFacingRight(pony);
	const flipWidth = 0.03125;

	const barrelMethod = getBarrel(weapon, pony, flipWidth);
	const barrel = barrelMethod();
	const bullet = createBullet(weapon, map, barrel, flipped);

	const casing = createCasing(weapon, map, pony, flipped, flipWidth);
	const flash = createFlash(weapon, map, barrel, flipped, flipWidth);

	const shoot = createGunShoot(weapon, bullet, flipped, barrelMethod, pony, flash, casing);
	bullets.push(shoot);
}

function createGunShoot(weapon: WeaponDescription, bulletEntity: Entity, flipped: boolean, barrel: () => Point, pony: Pony, flash?: Entity, casing?: Casing): Shoot {
	const bullet: Shoot = {
		bullet: {
			entity: bulletEntity,
			speed: weapon.bullet.speed === -1 ? weapon.bullet.speed : flipped ? weapon.bullet.speed : -weapon.bullet.speed,
			lifeTime: weapon.bullet.lifeTime,
			time: 0,
		},
		barrel,
		pony,
		flash,
	};
	if (casing) {
		bullet.casing = {
			entity: casing.entity,
			trajectory: casing.trajectory,
			lifeTime: weapon.casing!.lifeTime,
			time: 0,
		};
	}
	return bullet;
}

function getBarrel(weapon: WeaponDescription, pony: Pony, flipWidth: number) {
	const barrelOffsetX = weapon.barrel.x;
	const barrelOffsetY = weapon.barrel.y;
	return () => point(isFacingRight(pony) ? pony.x + barrelOffsetX : pony.x - barrelOffsetX - flipWidth, pony.y + barrelOffsetY);
}

function createBullet(weapon: WeaponDescription, map: WorldMap, barrel: Point, flipped: boolean) {
	const bulletCreateEntity = flipped ? sample(weapon.bullet.entity)!.mirrored : sample(weapon.bullet.entity)!;
	const bullet = bulletCreateEntity(barrel.x, barrel.y);
	addEntity(map, bullet);
	return bullet;
}

function createCasing(weapon: WeaponDescription, map: WorldMap, pony: Pony, flipped: boolean, flipWidth: number): Casing | undefined {
	if (weapon.casing) {
		const casingOffsetX = weapon.casing.offset.x;
		const casingOffsetY = weapon.casing.offset.y;
		const chamber = point(flipped ? pony.x + casingOffsetX : pony.x - casingOffsetX - flipWidth, pony.y);
		const ground = pony.y + casingOffsetY;
		const trajectory: Point[] = [];
		const circleSize = random(1.25, 1.75, true); // TODO: different randomize?
		const circles = 2;
		let x = chamber.x;
		for (let i = 0; i < circles; i++) {
			const percent = 1 - (i / circles);
			const actualSize = circleSize * percent;
			x = flipped ?  x - actualSize : x  + actualSize;
			genHalfCircle(x, ground, actualSize, trajectory, flipped, i === 0 ? (flipped ? 135 : 45) : 0);
			x = flipped ?  x - actualSize : x  + actualSize;
			const casingEntity = flipped ? sample(weapon.casing.entity)!.mirrored : sample(weapon.casing.entity)!;
			const entity = casingEntity(trajectory[0].x, trajectory[0].y);
			addEntity(map, entity);

			return { trajectory, entity };
		}
		// // DEBUG uncomment to see trajectory of the casing
		// for (let i = 0; i < trajectory.length; i += 2) {
		// 	const x = trajectory[i].x;
		// 	const y = trajectory[i].y;
		// 	const shell = entities.canada(x, y);
		// 	addEntity(map, shell);
		// }
	}
	return undefined;
}

function createFlash(weapon: WeaponDescription, map: WorldMap, barrel: Point, flipped: boolean, flipWidth: number) {
	if (weapon.muzzleFlash) {
		const flashEntityRan = sample(weapon.muzzleFlash)!;
		const flashEntityMethod = flipped ? flashEntityRan.mirrored : flashEntityRan;
		const flashEntity = flashEntityMethod(flipped ? barrel.x : barrel.x - flipWidth, barrel.y);
		addEntity(map, flashEntity);
		setTimeout(() => {
			removeEntity(map, flashEntity);
		}, random(50, 150));
		return flashEntity;
	}
	return undefined;
}

function genHalfCircle(x: number, y: number, radius: number, points: Point[], reverse = false, offset = 0) {
	const inFor = (i: number) => {
		if (reverse && offset) {
			if (i > offset) {
				return true;
			}
		} else {
			if (i < offset) {
				return true;
			}
		}
		const degrees = i + 180; // 360
		const radians = degrees * (Math.PI / 180);
		const xx = Math.cos(radians) * radius;
		const yy = Math.sin(radians) * radius;
		points.push(point(x + xx, y + yy));
		return false;
	};

	if (reverse) {
		for (let i = 180; i >= 0; i--) {
			if (inFor(i)) {
				continue;
			}
		}
	} else {
		for (let i = 0; i < 180; i++) {
			if (inFor(i)) {
				continue;
			}
		}
	}
}

export function updateBullets(map: WorldMap, delta: number) {
	const removes: Shoot[] = [];

	const update = (shoot: Shoot, key: keyof Shoot) => {
		const shootEntity = shoot[key] as ShootEntity;
		if (shootEntity && shootEntity.entity) {
			shootEntity.time += delta;
			if (shootEntity.time > shootEntity.lifeTime) {
				removeEntity(map, shootEntity.entity);
				shootEntity.entity = undefined;
			}
		}
	};

	for (const shoot of bullets) {
		update(shoot, 'bullet');
		update(shoot, 'casing');
		if (!shoot.bullet.entity && !(shoot.casing && shoot.casing.entity)) {
			removes.push(shoot);
		} else {
			if (shoot.flash) {
				shoot.flash.y = shoot.pony.y;
				shoot.flash.x = shoot.pony.x;
			}


			if (shoot.bullet.entity) {
				if (shoot.bullet.speed === -1) {
					const barrel = shoot.barrel();
					shoot.bullet.entity.y = barrel.y;
					shoot.bullet.entity.x = barrel.x;
				} else {
					shoot.bullet.entity.x += shoot.bullet.speed * (delta * 0.5);
				}
			}

			if (shoot.casing && shoot.casing.entity) {
				const index = Math.floor(shoot.casing.time / shoot.casing.lifeTime * shoot.casing.trajectory.length);
				const trajectoryPoint = shoot.casing.trajectory[index];
				shoot.casing.entity.x = trajectoryPoint.x;
				shoot.casing.entity.y = trajectoryPoint.y;
				if (isPonyColliding(shoot.casing.entity.x, shoot.casing.entity.y, map, false)) { // TODO: Rename isPonyColliding function
					removeEntity(map, shoot.casing.entity);
					shoot.casing.entity = undefined;
				}
			}
		}
	}
	for (const remove of removes) {
		removeItem(bullets, remove);
	}
}
