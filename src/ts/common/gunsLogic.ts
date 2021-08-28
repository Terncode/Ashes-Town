import {  random, sample } from 'lodash';
import { isEntityColliding } from './collision';
import { SECOND } from './constants';
import { createAnEntity, poof } from './entities';
import { hasHeadTurned, isFacingRight, isFlying, isLyingState, isSittingState } from './entityUtils';
import { Casing, Entity, HoldingGunState, InventoryItem, MuzzleFlash, Point, Pony, Shoot, ShootDes, ShootType, WeaponDescription, WorldMap } from './interfaces';
import { point, removeItem, last, clamp } from './utils';
import { addEntity, removeEntity } from './worldMap';
import { PonyTownGame } from '../client/game';
import { battleSaddleWeapons, holdWeapons } from './gunsDefinitions';
import { vibrate } from '../client/vibrate';
import { savePlayerPosition } from '../client/sec';
//import { savePlayerPosition } from '../client/sec';
const bullets: Shoot[] = [];
const ponyRestoreGun = new Map<Pony, HoldingGunState>();

export function shoot(game: PonyTownGame, pony: Pony, shootDes: ShootDes) {
	const map = game.map;

	if (!pony.vx) {
		const distance = Math.abs(pony.x - shootDes.newX);
		if (distance > 0.02) {
			pony.tempCords = {
				distanceX: -distance,
				currentX: distance,
				duration: 0.05,
				time: 0,
			};
		}
		pony.x = shootDes.newX;
		if (game.player === pony) {
			savePlayerPosition();
		}
	}

	const isMouth = shootDes.shootType === ShootType.Mouth;
	const weapon = isMouth ? holdWeapons[shootDes.type] : battleSaddleWeapons[shootDes.type] ;


	if (!weapon) {
		DEVELOPMENT && console.warn(`Missing gun definition for entity type ${shootDes.type}` +
									`on ${isMouth ? 'mouth' : 'battle saddle'}`);
		return;
	}

	if (game.player === pony) {
		vibrate(game, clamp(weapon.specifications.force * 20, 2, 100));
	}

	if (isMouth) {
		pony.ponyState.headX = clamp(pony.ponyState.headX + (weapon.specifications.force), 0, 3);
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
	const offset = point(0, 0);
	if (isFlying(pony)) {
		offset.y = 0.7;
	} else if (isSittingState(pony.state)) {
		if (isMouth) {
			offset.y = -0.25;
			offset.x = 0.27;
		} else {
			offset.y = -0.35;
			offset.x = 0.275;
		}
	} else if (isLyingState(pony.state)) {
		if (isMouth) {
			offset.y = -0.47;
		} else {
			offset.y = -0.45;
		}
		offset.x = 0.21;
	}
	const isHeadTurned = isMouth && hasHeadTurned(pony);
	const flipWidth = 0.03125;

	const barrelMethod = getBarrel(weapon, pony, isMouth);
	const barrel = barrelMethod();
	//const bullet = createBullet(weapon, map, barrel, flipped, isHeadTurned);

	const casing = createCasing(weapon, map, pony, flipped, isHeadTurned, flipWidth, offset);
	createFlash(weapon, pony, isMouth);

	if (shootDes.damage && shootDes.damage <= 0) {
		const breakEntity = poof(barrel.x, barrel.y); // TODO: replace with something else
		addEntity(game.map, breakEntity);
		setTimeout(() => {
			removeEntity(game.map, breakEntity);
		}, 1000);
	}

	const shoot = createGunShoot(weapon,  flipped, isHeadTurned, barrelMethod, pony, casing);
	bullets.push(shoot);
}

function createGunShoot(weapon: WeaponDescription, flipped: boolean, isHeadTurned: boolean, barrel: () => Point, pony: Pony, casing?: Casing): Shoot {
	flipped = isHeadTurned ? !flipped : flipped;
	const bullet: Shoot = {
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

export function createBullet(weapon: WeaponDescription, flipped: boolean, headFlipped: boolean) {
	flipped = headFlipped ? !flipped : flipped;
	const bulletEntityRan = sample(weapon.bullet.entity)!;
	const bulletEntityMethod = flipped ? bulletEntityRan.mirrored : bulletEntityRan;
	const bullet = bulletEntityMethod(weapon.barrel.x, weapon.barrel.y);
	return bullet;
}

function createCasing(weapon: WeaponDescription, map: WorldMap, pony: Point, flipped: boolean, isHeadTurned: boolean, flipWidth: number, offset: Point): Casing | undefined {
	flipped = isHeadTurned ? !flipped : flipped;
	if (weapon.casing) {
		const casingOffsetX = weapon.casing.offset.x;
		const casingOffsetY = weapon.casing.offset.y;
		const casing = point(flipped ? pony.x + casingOffsetX : pony.x - casingOffsetX - flipWidth, pony.y + casingOffsetY);
		const trajectory: Point[] = [];
		const radiusX = weapon.casing.trajectoryCircle ? weapon.casing.trajectoryCircle.x : 1.25;
		const radiusY = weapon.casing.trajectoryCircle ? weapon.casing.trajectoryCircle.y : 1.75;
		const radius = random(radiusX, radiusY, true); // TODO: different randomize?
		const circles = 2;
		let x = flipped ? casing.x - offset.x : casing.x + offset.x;
		const y = casing.y - offset.y;
		const ground = pony.y + 2.25;
		const degrees = flipped ? 135 : 45;
		const pos = getXandYFromDegrees(degrees + 180, radius);
		const i0x = x - pos.x ;
		const i0y = y - pos.y;
		for (let i = 0; i < circles; i++) {
			if (i === 0) {
				genHalfCircle(i0x, i0y, radius, trajectory, flipped, degrees, ground);
			} else {
				const percent = 1 - (i / circles);
				const actualRadius = radius * percent;
				const pos = last(trajectory)!;
				const x = flipped ? pos.x - actualRadius : pos.x + actualRadius;
				genHalfCircle(x, pos.y, actualRadius, trajectory, flipped, 0, ground);
			}
		}
		const casingEntity = flipped ? sample(weapon.casing.entity)!.mirrored : sample(weapon.casing.entity)!;
		const entity = casingEntity(trajectory[0].x, trajectory[0].y);
		addEntity(map, entity);
		// // DEBUG uncomment to see trajectory of the casing
		// if (DEVELOPMENT) {
		// 	const o: Entity[] = [];
		// 	for (let i = 0; i < trajectory.length; i += 2) {
		// 		const x = trajectory[i].x;
		// 		const y = trajectory[i].y;
		// 		const shell = casingEntity(x, y);
		// 		addEntity(map, shell);
		// 		o.push(shell);
		// 	}
		// 	setTimeout(() => {
		// 		o.forEach(e => removeEntity(map, e));
		// 	}, 1000 * 5);
		// }

		return { trajectory, entity };
	}
	return undefined;
}

function createFlash(weapon: WeaponDescription, pony: Pony, isMouth: boolean) {
	if (weapon.muzzleFlash) {
		const flashEntityRan = sample(weapon.muzzleFlash.entities)!;
		const flashEntity = flashEntityRan(weapon.barrel.x, weapon.barrel.y);
		flashEntity.pickableX = weapon.muzzleFlash.offset.x;
		flashEntity.pickableY = weapon.muzzleFlash.offset.y;
		const flashObject: MuzzleFlash = {
			entity: flashEntity,
			lastTime: performance.now(),
		};
		const muzzleFlashes = isMouth ? pony.ponyState.muzzleFlashesMouth : pony.ponyState.muzzleFlashesBattleSaddle;
		muzzleFlashes.push(flashObject);
		setTimeout(() => {
			removeItem(muzzleFlashes, flashObject);
		}, flashEntity.animationTime ||  SECOND);

		return flashEntity;
	}
	return undefined;
}

function getXandYFromDegrees(degrees: number, radius: number) {
	const radians = degrees * (Math.PI / 180);
	const x = Math.cos(radians) * radius;
	const y = Math.sin(radians) * radius;
	return point(x, y);
}

function genHalfCircle(x: number, y: number, radius: number, points: Point[], reverse = false, offset = 0, ground = 0) {
	const half = 180;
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
		const pos = getXandYFromDegrees(i + half, radius);
		pos.x += x;
		pos.y += y;
		if (pos.y > ground) {
			return true;
		}
		points.push(pos);
		return false;
	};

	if (reverse) {
		for (let i = half; i >= 0; i--) {
			if (inFor(i)) {
				continue;
			}
		}
	} else {
		for (let i = 0; i < half; i++) {
			if (inFor(i)) {
				continue;
			}
		}
	}

	while (true) {
		const a = last(points);
		if (!a || a.y > ground)
			return;
		const cor = {...points[points.length - 1]};
		cor.y += 0.025;
		points.push(cor);
	}
}

export function updateBullets(map: WorldMap, delta: number) {
	const removes: Shoot[] = [];
	const update = (shoot: Shoot) => {
		const shootEntity = shoot.casing;
		if (shootEntity && shootEntity.entity) {
			shootEntity.time += delta;
			if (shootEntity.time > shootEntity.lifeTime) {
				removeEntity(map, shootEntity.entity);
				shootEntity.entity = undefined;
			}
		}
	};

	for (const shoot of bullets) {
		update(shoot);

		if (!(shoot.casing && shoot.casing.entity)) {
			removes.push(shoot);
		} else {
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

export function shootClient(game: PonyTownGame) {
	const player = game.player;
	if (!player)
		return false;

	if (player.gun && shootBattleSaddle(game)) {
		return true;
	} else if (player.hold && shootMouth(game)) {
		return true;
	}
	return false;
}


export function shootMouth(game: PonyTownGame): boolean {
	const player = game.player;
	if (!player)
		return false;

	const actualHold = ponyRestoreGun.has(player) ? ponyRestoreGun.get(player)!.holding : player.hold;
	if (!actualHold)
		return false;
	const def = holdWeapons[actualHold.type];
	if (!def)
		return false;
	const mag = game.inventory.items.find(e => e && e.id === def.magazine.id);

	if (!mag)
		return false;

	return sendShoot(game, mag, true);
}

export function shootBattleSaddle(game: PonyTownGame): boolean {
	const player = game.player;
	if (!player)
		return false;

	const actualHold = player.gun;
	if (!actualHold)
		return false;

	const def = battleSaddleWeapons[actualHold.type];
	if (!def)
		return false;

	const mag = game.inventory.items.find(e => e && e.id === def.magazine.id);
	if (!mag)
		return false;

	return sendShoot(game, mag, false);
}


function sendShoot(game: PonyTownGame, magazine: InventoryItem, mouth: boolean): boolean {
	const magIndex = game.inventory.items.indexOf(magazine);
	if (magIndex === -1)
		return false;

	if (!game.socket)
		return false;

	if (game.socket && game.socket.isConnected) {
		game.socket.server.shoot(magIndex, mouth);
		return true;
	}
	return false;
}
