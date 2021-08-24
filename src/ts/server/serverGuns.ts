import { random } from 'lodash';
import { isEntityColliding } from '../common/collision';
import { hasHeadTurned, isFacingRight, isFlying, isLyingState, isMoving, isSittingState } from '../common/entityUtils';
import { holdWeapons, battleSaddleWeapons } from '../common/gunsDefinitions';
import { createBullet } from '../common/gunsLogic';
import { getGunInvItem } from '../common/gunsMap';
import { Action, LeaveReason, ShootDes, ShootType, WeaponDescription } from '../common/interfaces';
import { getItemFromHoldable } from '../common/inventory';
import { distance } from '../common/utils';
import { getDestFromVelocity } from './entityUtils';
import { unholdItem, holdItem, killPlayer } from './playerUtils';
import { getExpectedRegion, transferToRegion } from './regionUtils';
import { ServerEntity, ServerMap } from './serverInterfaces';
import { addTempEntity } from './serverMap';
import { World } from './world';

export function ponyShoot(pony: ServerEntity, map: ServerMap, world: World) {
	const updateObservableClients = (type: number, shootType: ShootType, damage?: number) => {
		if (pony.region) {
			const shootDes: ShootDes = { type, shootType };
			if (damage) {
				shootDes.damage = damage;
			}
			for (const client of pony.region.clients) {
				client.actionParam(pony.id, Action.Shoot, shootDes);
			}
		}
	};
	const getRandomDamage = (desc: WeaponDescription) => {
		if (desc.gunDamage) {
			random(desc.gunDamage.min || desc.gunDamage.max, desc.gunDamage.max);
		}
		return 0;
	};


	const bullet = (desc: WeaponDescription, isMouth: boolean) => {
		const flipped = isFacingRight(pony);
		const isHeadTurned = isMouth && hasHeadTurned(pony);
		const bulletEntity = createBullet(desc, flipped, isHeadTurned);
		const ponyWith = 1.5;
		let offset = 0;

		if (isFlying(pony)) {
			offset = random(-0.6, -0.7, true);
		} else if (isSittingState(pony.state)) {
			offset = 0.25;
		} else if (isLyingState(pony.state)) {
			offset = 0.5;
		} else if (isMoving(pony)) {
			offset = random(-0.1, 0.1, true);
		}
		bulletEntity.x += flipped ? pony.x : pony.x - ponyWith;
		bulletEntity.y += pony.y + offset;
		bulletEntity.vx = flipped ? desc.bullet.speed : -desc.bullet.speed;
		addTempEntity(world, map, bulletEntity, desc.bullet.lifeTime, (delta, __now, entity) => {
			const currentRegion = getExpectedRegion(entity, map);
			getDestFromVelocity(entity, delta, map); // forces entity x and y according to velocity
			//console.log(entity.x, entity.y);
			if (isEntityColliding(entity.x, entity.y, map, false)) {
				return true;
			}
			const targetRegion = getExpectedRegion(entity, map);
			const len = targetRegion.clients.length;
			const killDistance = 0.5;
			for (let i = 0; i < len; i++) {
				if (targetRegion.clients[i].pony === pony) continue;
				const dis = distance(targetRegion.clients[i].pony, entity);
				if (dis < killDistance) {
					killPlayer(targetRegion.clients[i], LeaveReason.Custom, true, `Killed by ${pony.name}`);
					return true;
				}
			}

			const regionChanged = currentRegion !== targetRegion;

			if (regionChanged) {
				transferToRegion(entity, targetRegion, map);
			} else {
				//updateEntity(entity, regionChanged);
				//updateRegion(entity, map);
			}

			//console.log(entity.x, entity.y);
			return false;
		});
	};

	const hold = pony.options && pony.options.hold;
	const gun = pony.options && pony.options.gun;
	if (hold && holdWeapons[hold.type]) {
		if (holdWeapons[hold.type].gunDamage) {
			const inv = getItemFromHoldable(hold.type);
			if (inv) {
				if (hold.damage === undefined) {
					hold.damage = inv.maxDurability;
				}
				hold.damage! -= getRandomDamage(holdWeapons[hold.type]);
				if (hold.damage! <= 0) {
					unholdItem(pony);
				} else {
					holdItem(pony, hold.type, hold.damage);
				}
			}
		}
		bullet(holdWeapons[hold.type], true);
		updateObservableClients(hold.type, ShootType.Mouth, hold.damage);
	} else if (gun && battleSaddleWeapons[gun.type]) {

		if (battleSaddleWeapons[gun.type].gunDamage) {
			const inv = getGunInvItem(gun.type);
			if (inv) {
				if (gun.damage === undefined) {
					gun.damage = inv.maxDurability;
				}
				gun.damage! -= getRandomDamage(holdWeapons[gun.type]);
				if (gun.damage! <= 0) {
					unholdItem(pony);
				} else {
					holdItem(pony, gun.type, gun.damage);
				}
			}
		}
		bullet(battleSaddleWeapons[gun.type], false);
		updateObservableClients(gun.type, ShootType.BattleSaddle, gun.damage);
	}
}
