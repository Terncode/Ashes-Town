import { includes, random, sample } from 'lodash';
import { isEntityColliding } from '../common/collision';
import { hasHeadTurned, isFacingRight, isFlying, isLyingState, isMoving, isPonyLying, isPonySitting, isSittingState } from '../common/entityUtils';
import { holdWeapons, battleSaddleWeapons } from '../common/gunsDefinitions';
import { FiringMode, WeaponDescription } from '../common/interfaces';
import { getInventoryItemById, getItemFromHoldable } from '../common/inventory';
import { attachDebugMethod, delay, distance, hasFlag } from '../common/utils';
import { getDestFromVelocity } from './entityUtils';
import { removeNegativeItem } from './inventoryServerUtils';
import { unholdItem, holdItem, unholdGun, holdGun } from './playerUtils';
import { getExpectedRegion, transferToRegion } from './regionUtils';
import { IClient, ServerEntity, ServerMap } from './serverInterfaces';
import { addTempEntity } from './serverMap';
import { World } from './world';

interface ShootingRoller {
	timeout: NodeJS.Timeout;
	fireRate: number;
	repeat?: number;
	resolve: (value: boolean) => void;
}

export class WeaponService {
	readonly rollerModes: FiringMode[] = [FiringMode.Automatic, FiringMode.Burst, FiringMode.DoubleShot];
	private shooting = new Map<IClient, ShootingRoller>();

	constructor() {
		attachDebugMethod('WeaponService', this);
	}

	ponyShoot(client: IClient, world: World, invIndex: number, mouth: boolean, firingMode: FiringMode | undefined, value: boolean) {
		// Everything needs to be resolved to prevent memory leakage on server
		return new Promise<boolean>((resolve, reject) => {
			// Client should never send safe firing mode to server
			if (firingMode === FiringMode.Safe) {
				return reject(new Error('Client sent firing mode Safe'));
			}

			// Only automatic can have negative value to cancel firing
			if (firingMode !== FiringMode.Automatic && !value) {
				return reject(new Error('Client sent not automatic firing more with false value'));
			}

			// If value is negate it means its mode is automatic and we have to cancel it
			if (!value) {
				const timeOutValue = this.shooting.get(client);
				if (timeOutValue && timeOutValue.repeat === undefined) {
					this.clearTimeout(client);
				}
				return resolve(true);
			}
			if (value && firingMode !== undefined && client.shooting) {
				return reject(false);
			}

			const pony = client.pony;

			// This should not be possible but if they are using pony without option they cannot hold any gun
			if (!pony.options)
				return resolve(false);

			const inventory = client.inventory.get();
			const item = inventory.items[invIndex];
			if (!item) { // If item does not exist it means client inventory is probably out of sync
				client.inventory.sync();
				return resolve(false);
			}

			const hold = mouth ? pony.options.hold : pony.options.gun;
			const weaponDefinitions = mouth ? holdWeapons : battleSaddleWeapons;
			// If gun does not exist client is probably out of sync
			if (!hold || !weaponDefinitions[hold.type]) {
				client.reporter.warn('Weapon service',
				`Trying to shot with none existing gun type ${mouth ? '"mouth"' : '"battle saddle"' } (${(hold && hold.type) || 'empty'})`);
				return resolve(true);
			}
			// get weapon definition
			const weaponDef = weaponDefinitions[hold.type];
			// check inventory magazine
			if (item.id !== weaponDef.magazine.id) {
				return resolve(false);
			}

			// Check if weapon has firing mode. firing mode is undefined on recursion and cannot be sent by client
			if (firingMode !== undefined && !hasFlag(weaponDef.firingModes, firingMode)) {
				throw new Error(`Gun does not have firing mode type ${firingMode}`);
			}
			if (firingMode !== FiringMode.Automatic) {
				// check inventory item and decrease magazine value
				const createItem = getInventoryItemById(item.id);
				if (createItem && createItem.maxDurability) {
					item.damage!--;
					if (item.damage! <= 0) {
						item.quantity = 0;
						this.clearTimeout(client, weaponDef.specifications.reloadTime);
					}
					removeNegativeItem(inventory, item);
				}

				// destroying gun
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
							this.clearTimeout(client);
						} else {
							const holdItm = mouth ? holdItem : holdGun;
							holdItm(pony, hold.type, hold.damage);
						}
					}
				}
			}
			let doNotResolve =  false;
			// handles gun bullet roller
			if (includes(this.rollerModes, firingMode)) {
				doNotResolve = true; // do not resolve this promise while shooting is in progress
				let timeOutValue = this.shooting.get(client);
				if (!timeOutValue) {
					const shooterRoller = { resolve, fireRate: weaponDef.specifications.fireRate } as Partial<ShootingRoller>;
					timeOutValue = this.createTimeoutFn(shooterRoller as ShootingRoller, client, world, invIndex, mouth, weaponDef.specifications.fireRate, true)!;

					switch (firingMode) {
						case FiringMode.Burst:
							timeOutValue.repeat = 3;
						break;
							case FiringMode.DoubleShot:
							timeOutValue.repeat = 2;
						break;
					}
				}
				this.shooting.set(client, timeOutValue);
				return;
			}

			const map = client.map;
			const isLaser = firingMode === FiringMode.Laser;
			// no bullets on lasers or push backs
			if (isLaser) {
				// code for laser;
				// TODO: Create bullet controller
				for (const victim of client.pony.region!.clients) {
						if (victim === client)
							continue;
						const dist = distance(victim.pony, pony);
						if (dist < 2) {
							const randomValue = random(1, weaponDef.specifications.damage);
							const damageHealth = victim.health.get() - randomValue;
							victim.health.set(damageHealth);
						}
				}


				// // code that could be used for blowtorch, ripper or flamethrower
				// // Needs to be put in separate function
				// let time = 0;
				// let lastTime = Date.now();
				// const interval = setInterval(() => {
				// 	const now = Date.now();
				// 	const delta = now - lastTime;
				// 	lastTime = now;
				// 	time += delta;
				// 	if (client.offline) {
				// 		clearInterval(interval);
				// 	}
				// 	const pony = client.pony;
				// 	const region = client.pony.region!;
				// 	for (const victim of region.clients) {
				// 		if (victim === client)
				// 			continue;
				// 		const dist = distance(victim.pony, pony);
				// 		if (dist < 2) {
				// 			const randomValue = random(1, weaponDef.specifications.damage);
				// 			const damageHealth = victim.health.get() - randomValue;
				// 			victim.health.set(damageHealth);
				// 		}
				// 	}
				// 	if (time > weaponDef.specifications.fireRate) {
				// 		clearInterval(interval);
				// 	}
				// }, SECOND * 0.5);
			} else {
				this.summonBullet(client, world, weaponDef, mouth);
				this.processPushBack(weaponDef, client.pony, map);
			}

			this.updateObservableClients(pony, hold.type, mouth, hold.damage, isLaser);
			client.inventory.sync();
			delay(weaponDef.specifications.fireRate).then(() => {
				if (!doNotResolve) {
					resolve(true);
				}
			});
		});
	}
	clientDisconnected(client: IClient) {
		this.clearTimeout(client);
		client.shooting = false;
	}
	private createTimeoutFn(shootingRoller: ShootingRoller, client: IClient, world: World, invIndex: number, mouth: boolean, fireRate: number, ignoreClient = false) {
		if (!ignoreClient && !this.shooting.has(client))
			return;

		shootingRoller.timeout = setTimeout(async() => {
			if (shootingRoller.repeat === undefined || shootingRoller.repeat > 0) {
				await this.ponyShoot(client, world, invIndex, mouth, undefined, true);
				if (shootingRoller.repeat !== undefined) {
					shootingRoller.repeat--;
					if (shootingRoller.repeat <= 0) {
						this.clearTimeout(client);
					} else {
						this.createTimeoutFn(shootingRoller, client, world, invIndex, mouth, fireRate);
					}
				} else {
					this.createTimeoutFn(shootingRoller, client, world, invIndex, mouth, fireRate);
				}
			} else {
				this.clearTimeout(client);
			}
		}, fireRate);
		return shootingRoller;
	}
	private clearTimeout(client: IClient, customTimer?: number) {
		const value = this.shooting.get(client);
		if (value) {
			clearTimeout(value.timeout);
			// resolves the promise a bit later to give cooldown or reload time;
			setTimeout(() => {
				value.resolve(true);
			}, customTimer || value.fireRate);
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
	private updateObservableClients(pony: ServerEntity, type: number, mouth: boolean, damage = 0, laser = false) {
		if (pony.region) {
			for (const client of pony.region.clients) {
				client.entityShoot(pony.id, type, damage, mouth, pony.x, laser);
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
