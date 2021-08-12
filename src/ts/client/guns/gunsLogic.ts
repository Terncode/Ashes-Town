import { random, sample } from 'lodash';
import { isEntityColliding } from '../../common/collision';
import { SECOND } from '../../common/constants';
import { createAnEntity, poof } from '../../common/entities';
import { hasHeadTurned, isFacingRight } from '../../common/entityUtils';
import { Casing, Entity, HoldingGunState, MuzzleFlash, Point, Pony, Shoot, ShootDes, ShootEntity, ShootType, WeaponDescription, WorldMap } from '../../common/interfaces';
import { point, removeItem } from '../../common/utils';
import { addEntity, removeEntity } from '../../common/worldMap';
import { PonyTownGame } from '../game';
import { battleSaddleWeapons, holdWeapons } from '../../common/gunsDefinitions';
import { vibrate } from '../vibrate';

const bullets: Shoot[] = [];
const ponyRestoreGun = new Map<Pony, HoldingGunState>();

export function shoot(game: PonyTownGame, pony: Pony, shootDes: ShootDes) {
	if (game.player === pony) {
		vibrate(game, 100);
	}

	const map = game.map;
	const isMouth = shootDes.shootType === ShootType.Mouth;
	const weapon = isMouth ? holdWeapons[shootDes.type] : battleSaddleWeapons[shootDes.type] ;
	if (!weapon) {
		DEVELOPMENT && console.warn(`Missing gun definition for entity type ${shootDes.type}` +
									`on ${shootDes.shootType === ShootType.BattleSaddle ? 'battle saddle' : 'mouth'}`);
		return;
	}

	if (weapon.shootingGun) {
		let holding = pony.ponyState.holding;
		const entity = createAnEntity(weapon.shootingGun, 0, 0, 0, {}, pony.paletteManager, game);
		const timeout = setTimeout(() => {
			const holdingThing = ponyRestoreGun.get(pony);
			if (holdingThing) {
				pony.ponyState.holding = holdingThing.holding;
				ponyRestoreGun.delete(pony);

				// if (pony.palettes) { // TOCHECK: is releasing a palette is even needed here?
				// 	for (const palette of pony.palettes) {
				// 		releasePalette(palette);
				// 	}
				// }
			}
		}, entity.animationTime || SECOND);

		const holdingThing = ponyRestoreGun.get(pony);
		if (holdingThing) {
			clearTimeout(holdingThing.timeout);
			holding = holdingThing.holding;
		}
		ponyRestoreGun.set(pony, { holding, timeout});
		pony.ponyState.holding = entity;
	}

	const flipped = isFacingRight(pony);
	const isHeadTurned = isMouth && hasHeadTurned(pony);
	const flipWidth = 0.03125;

	const barrelMethod = getBarrel(weapon, pony, isMouth);
	const barrel = barrelMethod();
	const bullet = createBullet(weapon, map, barrel, flipped, isHeadTurned);

	const casing = createCasing(weapon, map, pony, flipped, isHeadTurned, flipWidth);
	createFlash(weapon, pony);

	if (shootDes.damage && shootDes.damage <= 0) {
		const breakEntity = poof(barrel.x, barrel.y); // TODO: replace with something else
		addEntity(game.map, breakEntity);
		setTimeout(() => {
			removeEntity(game.map, breakEntity);
		}, 1000);
	}

	const shoot = createGunShoot(weapon, bullet, flipped, isHeadTurned, barrelMethod, pony, casing);
	bullets.push(shoot);
}

function createGunShoot(weapon: WeaponDescription, bulletEntity: Entity, flipped: boolean, isHeadTurned: boolean, barrel: () => Point, pony: Pony, casing?: Casing): Shoot {
	flipped = isHeadTurned ? !flipped : flipped;
	const bullet: Shoot = {
		bullet: {
			entity: bulletEntity,
			speed: weapon.bullet.speed === -1 ? weapon.bullet.speed : flipped ? weapon.bullet.speed : -weapon.bullet.speed,
			lifeTime: weapon.bullet.lifeTime,
			time: 0,
		},
		barrel,
		pony,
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

function getBarrel(weapon: WeaponDescription, pony: Pony, isMouth: boolean) {
	const barrelOffsetX = weapon.barrel.x;
	const barrelOffsetY = weapon.barrel.y;
	const getXoffset = () => {
		const facingRight = isFacingRight(pony);
		let x = facingRight ? pony.x + barrelOffsetX : pony.x - barrelOffsetX;
		if (isMouth && hasHeadTurned(pony)) {
			const headWidth = 2;
			const headOffset = headWidth - weapon.barrel.x;
			if (facingRight) {
				x -= headOffset;
			} else {
				x += headOffset;
			}
		}
		return x;
	};
	return () => point(getXoffset(), pony.y + barrelOffsetY);
}

function createBullet(weapon: WeaponDescription, map: WorldMap, barrel: Point, flipped: boolean, headFlipped: boolean) {
	flipped = headFlipped ? !flipped : flipped;
	const bulletEntityRan = sample(weapon.bullet.entity)!;
	const bulletEntityMethod = flipped ? bulletEntityRan.mirrored : bulletEntityRan;
	const bullet = bulletEntityMethod(barrel.x, barrel.y);

	addEntity(map, bullet);
	return bullet;
}

function createCasing(weapon: WeaponDescription, map: WorldMap, pony: Pony, flipped: boolean, isHeadTurned: boolean, flipWidth: number): Casing | undefined {
	flipped = isHeadTurned ? !flipped : flipped;
	if (weapon.casing) {
		const casingOffsetX = weapon.casing.offset.x;
		const casingOffsetY = weapon.casing.offset.y;
		const casing = point(flipped ? pony.x + casingOffsetX : pony.x - casingOffsetX - flipWidth, pony.y);
		const ground = pony.y + casingOffsetY;
		const trajectory: Point[] = [];
		const circleSize = random(1.25, 1.75, true); // TODO: different randomize?
		const circles = 2;
		let x = casing.x;
		for (let i = 0; i < circles; i++) {
			const percent = 1 - (i / circles);
			const actualSize = circleSize * percent;
			x = flipped ?  x - actualSize : x  + actualSize;
			genHalfCircle(x, ground, actualSize, trajectory, flipped, i === 0 ? (flipped ? 135 : 45) : 0);
			x = flipped ?  x - actualSize : x  + actualSize;
		}
		const casingEntity = flipped ? sample(weapon.casing.entity)!.mirrored : sample(weapon.casing.entity)!;
		const entity = casingEntity(trajectory[0].x, trajectory[0].y);
		addEntity(map, entity);
		// DEBUG uncomment to see trajectory of the casing
		// for (let i = 0; i < trajectory.length; i += 2) {
		// 	const x = trajectory[i].x;
		// 	const y = trajectory[i].y;
		// 	const shell = entities.canada(x, y);
		// 	addEntity(map, shell);
		// }
		return { trajectory, entity };
	}
	return undefined;
}

function createFlash(weapon: WeaponDescription, pony: Pony) {
	if (weapon.muzzleFlash) {
		const flashEntityRan = sample(weapon.muzzleFlash.entities)!;
		const flashEntity = flashEntityRan(weapon.barrel.x, weapon.barrel.y);
		flashEntity.pickableX = weapon.muzzleFlash.offset.x;
		flashEntity.pickableY = weapon.muzzleFlash.offset.y;
		const flashObject: MuzzleFlash = {
			entity: flashEntity,
			lastTime: performance.now(),
		};
		pony.ponyState.muzzleFlashes.push(flashObject);
		setTimeout(() => {
			removeItem(pony.ponyState.muzzleFlashes, flashObject);
		}, flashEntity.animationTime ||  SECOND);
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

		const barrel = shoot.barrel();
		if (!shoot.bullet.entity && !(shoot.casing && shoot.casing.entity)) {
			removes.push(shoot);
		} else {
			if (shoot.bullet.entity) {
				if (shoot.bullet.speed === -1) {
					shoot.bullet.entity.y = barrel.y;
					shoot.bullet.entity.x = barrel.x;
				} else {
					shoot.bullet.entity.x += shoot.bullet.speed * (delta * 0.5);

					if (isEntityColliding(shoot.bullet.entity.x, shoot.bullet.entity.y, map, false)) { // TODO: Rename isPonyColliding function
						removeEntity(map, shoot.bullet.entity);
						shoot.bullet.entity = undefined;
					}
				}
			}

			if (shoot.casing && shoot.casing.entity) {
				const index = Math.floor(shoot.casing.time / shoot.casing.lifeTime * shoot.casing.trajectory.length);
				const trajectoryPoint = shoot.casing.trajectory[index];
				shoot.casing.entity.x = trajectoryPoint.x;
				shoot.casing.entity.y = trajectoryPoint.y;
				if (isEntityColliding(shoot.casing.entity.x, shoot.casing.entity.y, map, false)) { // TODO: Rename isPonyColliding function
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

export function updateGunHold(pony: Pony, hold: Entity | undefined) {
	const ref = ponyRestoreGun.get(pony);
	if (ref) {
		ref.holding = hold;
	}
}
