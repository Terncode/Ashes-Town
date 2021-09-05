import { random, sample } from 'lodash';
import { clearInterval } from 'timers';
import { isEntityColliding } from '../common/collision';
import { hasHeadTurned, isFacingRight, isFlying, isLyingState, isMoving, isPonyLying, isPonySitting, isSittingState } from '../common/entityUtils';
import { holdWeapons, battleSaddleWeapons } from '../common/gunsDefinitions';
import { FiringMode, WeaponDescription } from '../common/interfaces';
import { getInventoryItemById, getItemFromHoldable } from '../common/inventory';
import { distance } from '../common/utils';
import { getDestFromVelocity } from './entityUtils';
import { removeNegativeItem } from './inventoryServerUtils';
import { unholdItem, holdItem, unholdGun, holdGun } from './playerUtils';
import { getExpectedRegion, transferToRegion } from './regionUtils';
import { IClient, ServerEntity, ServerMap } from './serverInterfaces';
import { addTempEntity } from './serverMap';
import { World } from './world';

export class WeaponService {
	private shooting = new Map<IClient, NodeJS.Timeout>();

	ponyShoot(client: IClient, world: World, invIndex: number, mouth: boolean, firingMode: FiringMode, value: boolean): boolean {
		const pony = client.pony;
		const map = client.map;
		const inventory = client.inventory.get();
		const item = inventory.items[invIndex];
		if (!item) {
			client.inventory.sync();
			return false;
		}
		if (!pony.options)
			return false;

		const hold = mouth ? pony.options.hold : pony.options.gun;
		const weaponDefinitions = mouth ? holdWeapons : battleSaddleWeapons;
		if (!hold || !weaponDefinitions[hold.type])
			return false;


		const weaponDef = weaponDefinitions[hold.type];

		if (item.id !== weaponDef.magazine.id) {
			return false;
		}

		if (firingMode === FiringMode.Automatic) {
			const timeOutValue = this.shooting.get(client);
			if (value) {

				if (!timeOutValue) {

					const looper = setInterval(() => {

						this.ponyShoot(client, world, invIndex, mouth, FiringMode.SingleShot, value);
					}, weaponDef.specifications.fireRate);
					this.shooting.set(client, looper);
				}
			} else {
				if (timeOutValue) {
					clearInterval(timeOutValue);
					this.shooting.delete(client);
				}
			}
		}

		const createItem = getInventoryItemById(item.id);
		if (createItem && createItem.maxDurability) {
			item.damage!--;
			if (item.damage! <= 0) {
				item.quantity = 0;
				const clearThingy  =  this.shooting.get(client);
				if (clearThingy) {
					clearInterval(clearThingy);
					this.shooting.delete(client);
				}
			}
			removeNegativeItem(inventory, item);
		}

		if (weaponDef.gunDamage) {
			const inv = getItemFromHoldable(hold.type);
			if (inv) {
				if (hold.damage === undefined) {
					hold.damage = inv.maxDurability;
				} else if (DEVELOPMENT) {
					console.warn(`Gun type does not have durability`);
				}
				hold.damage! -= this.calculateRandomDamage(holdWeapons[hold.type]);
				if (hold.damage! <= 0) {
					const unhold = mouth ? unholdItem : unholdGun;
					unhold(pony);
				} else {
					const holdItm = mouth ? holdItem : holdGun;
					holdItm(pony, hold.type, hold.damage);
				}
			}
		}
		this.summonBullet(client, world, weaponDef, mouth);

		this.processPushBack(weaponDef, client.pony, map);
		this.updateObservableClients(pony, hold.type, mouth, hold.damage);
		client.inventory.sync();
		return true;
	}

	clientDisconnected(client: IClient) {
		const interval = this.shooting.get(client);
		if (interval) {
			clearInterval(interval);
			this.shooting.delete(client);
		}
	}

	private processPushBack(weaponDef: WeaponDescription, pony: ServerEntity, map: ServerMap) {
		if (pony.vx)
			return;

		if (isFlying(pony)) {
			const pushBack = weaponDef.specifications.force / 100;
			if (isFacingRight(pony)) {
				if (!isEntityColliding(pony.x - pushBack, pony.y, map, true)) {
					pony.x -= pushBack;
				}
			} else {
				if (!isEntityColliding(pony.x + pushBack, pony.y, map, true)) {
					pony.x += pushBack;
				}
			}
		} else if (!isPonyLying(pony) && !isPonySitting(pony)) {
			const pushBack = weaponDef.specifications.force / 300;
			if (isFacingRight(pony)) {
				if (!isEntityColliding(pony.x - pushBack, pony.y, map, false)) {
					pony.x -= pushBack;
				}
			} else {
				if (!isEntityColliding(pony.x + pushBack, pony.y, map, false)) {
					pony.x += pushBack;
				}
			}
		}
	}
	private updateObservableClients(pony: ServerEntity, type: number, mouth: boolean, damage = 0) {
		if (pony.region) {
			for (const client of pony.region.clients) {
				client.entityShoot(pony.id, type, damage, mouth, pony.x);
			}
		}
	}
	private calculateRandomDamage(desc: WeaponDescription) {
		if (desc.gunDamage) {
			random(desc.gunDamage.min || desc.gunDamage.max, desc.gunDamage.max);
		}
		return 0;
	}

	private summonBullet(client: IClient, world: World, desc: WeaponDescription, isMouth: boolean) {
		const map = client.map;
		const pony = client.pony;
		const flipped = isFacingRight(pony);
		const isHeadTurned = isMouth && hasHeadTurned(pony);
		const bulletEntity = this.createBullet(desc, flipped, isHeadTurned);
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
		const x = bulletEntity.x += flipped ? pony.x : pony.x - ponyWith;
		const y = bulletEntity.y += pony.y + offset;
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
					const bulletDistance = distance({x, y}, targetRegion.clients[i].pony);
					const distanceDamage = 1 - (bulletDistance / 20);
					const bulletDamage = Math.floor(desc.specifications.damage * distanceDamage);
					if (bulletDamage) {
						const health = targetRegion.clients[i].health.get();
						targetRegion.clients[i].health.set(health - bulletDamage);
					}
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
			return false;
		});
	}
	private createBullet(weapon: WeaponDescription, flipped: boolean, headFlipped: boolean) {
		flipped = headFlipped ? !flipped : flipped;
		const bulletEntityRan = sample(weapon.bullet.entity)!;
		const bulletEntityMethod = flipped ? bulletEntityRan.mirrored : bulletEntityRan;
		const bullet = bulletEntityMethod(weapon.barrel.x, weapon.barrel.y);
		return bullet;
	}
}
