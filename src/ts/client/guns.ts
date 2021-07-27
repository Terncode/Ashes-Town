import { random } from 'lodash';
import { isPonyColliding } from '../common/collision';
import * as entities from '../common/entities';
import { isFacingRight } from '../common/entityUtils';
import { CreateEntityMethod, Entity, Point, Pony, WorldMap } from '../common/interfaces';
import { point, removeItem } from '../common/utils';
import { addEntity, removeEntity } from '../common/worldMap';

interface WeaponDescription {
	[type: number] : {
		bullet: CreateEntityMethod;
		shell: CreateEntityMethod;
		bulletOffsets: Point;
		shellOffsets: Point;
		//mouthOffsets: Point;
		speed: number
	};
}

interface Bullets {
	trajectory: Point[];
	time: number;
	shell?: Entity;
	bullet?: Entity;
	speed: number;
}

const weaponDescriptions: WeaponDescription = {
	[entities.smg9mm.type] : {
		bullet: entities.bullet5,
		shell: entities.caseAnim,
		//mouthOffsets: point(1, 1.5),
		bulletOffsets: point(0.71875, 0),
		shellOffsets: point(0.875, 1.15625),
		speed: 0.1,
	},
	[entities.plasmapistol.type] : {
		bullet: entities.plasma,
		shell: entities.dummy,
		//mouthOffsets: point(1, 1.5),
		bulletOffsets: point(0.71875, 0),
		shellOffsets: point(0.875, 1.15625),
		speed: 0.1,
	},
	[entities.laserpistol.type] : {
		bullet: entities.laser1,
		shell: entities.dummy,
		//mouthOffsets: point(1, 1.5),
		bulletOffsets: point(0.71875, 0),
		shellOffsets: point(0.875, 1.15625),
		speed: 0.1,
	}
};

const muzzleFlash = [entities.shot1, entities.shot2, entities.shot3][Math.floor(Math.random() * 3)]; //this did not work

const bullets: Bullets[] = [];

export function shoot(map: WorldMap, entity: Pony, weaponType: number) {
	const weapon = weaponDescriptions[weaponType];
	if (!weapon) {
		DEVELOPMENT && console.warn(`Missing gun definition for entity type ${weaponType}`);
		return;
	}


	const facingRight = isFacingRight(entity);
	//const offset = facingRight ? weapon.mouthOffsets.x : -weapon.mouthOffsets.x;
	//const mouth = point(entity.x + offset, entity.y + weapon.mouthOffsets.y);
	const barrel = point(facingRight ? entity.x + weapon.bulletOffsets.x : entity.x - weapon.bulletOffsets.x - 0.03125, entity.y + weapon.bulletOffsets.y);
	const chamber = point(facingRight ? entity.x + weapon.shellOffsets.x : entity.x - weapon.shellOffsets.x - 0.03125, entity.y);
	const ground = entity.y + weapon.shellOffsets.y;

	const bullet = weapon.bullet(barrel.x, barrel.y);
	const trajectory:	Point[] = [];
	const circleSize = random(1.25, 1.75, true); // TODO: different randomize?
	const circles = 2;
//	let x = mouth.x;
	let x = chamber.x;
	for (let i = 0; i < circles; i++) {
		const percent = 1 - (i / circles);
		const actualSize = circleSize * percent;
		x = facingRight ?  x - actualSize : x  + actualSize;
		genHalfCircle(x, ground, actualSize, trajectory, facingRight, i === 0 ? (facingRight ? 135 : 45) : 0);
		x = facingRight ?  x - actualSize : x  + actualSize;
	}

	const shell = weapon.shell(trajectory[0].x, trajectory[0].y);
	const shellObj: Bullets = {
		trajectory,
		time: 0,
		shell: shell,
		bullet,
		speed: facingRight ? weapon.speed : -weapon.speed
	};
	bullets.push(shellObj);


	// TODO: Test flash code change to proper entity
	const flash = entities.saloonLogoLightYellow(barrel.x, barrel.y);
	const flash2 = muzzleFlash(barrel.x , barrel.y);
	addEntity(map, flash);
	addEntity(map, flash2);
	setTimeout(() => {
		removeEntity(map, flash);
		removeEntity(map, flash2);
	}, 100);

	// // DEBUG uncomment to see trajectory of the shell
	// for (let i = 0; i < bulletTrajectory.length; i += 2) {
	// 	const x = bulletTrajectory[i].x;
	// 	const y = bulletTrajectory[i].y;
	// 	const shell = entities.canada(x, y);
	// 	addEntity(map, shell);
	// }

	//testing stuff if pony is facing right
	if(!isFacingRight(entity)) {
		addEntity(map, bullet);
		addEntity(map, shell);
	} else {
		addEntity(map, shell);	
	}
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
	const removes: Bullets[] = [];
	for (const bullet of bullets) {
		bullet.time += delta;

		if (bullet.time > 1) {
			if (bullet.shell) {
				removeEntity(map, bullet.shell);
			}
			if (bullet.bullet) {
				removeEntity(map, bullet.bullet);
			}
			removes.push(bullet);
		} else if (bullet.shell) {
			const index = Math.floor(bullet.time / 1 * bullet.trajectory.length);
			bullet.shell.x = bullet.trajectory[index].x;
			bullet.shell.y = bullet.trajectory[index].y;
			if (isPonyColliding(bullet.shell.x, bullet.shell.y, map, false)) { // TODO: Rename isPonyColliding function
				removeEntity(map, bullet.shell);
				bullet.shell = undefined;
			}
		}
		if (bullet.bullet) {
			bullet.bullet.x += bullet.speed;
			if (isPonyColliding(bullet.bullet.x, bullet.bullet.y, map, true)) { // TODO: Rename isPonyColliding function
				removeEntity(map, bullet.bullet);
				bullet.bullet = undefined;
			}

		}
	}
	for (const remove of removes) {
		removeItem(bullets, remove);
	}
}
