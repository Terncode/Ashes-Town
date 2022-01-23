import { includes, random, sample } from 'lodash';
import { isEntityColliding } from '../common/collision';
import { hasHeadTurned, isFacingRight, isFlying, isLyingState, isMoving, isPonyLying, isPonySitting, isSittingState } from '../common/entityUtils';
import { holdWeapons, battleSaddleWeapons } from '../common/gunsDefinitions';
import { Action, FiringMode, MapFirearmUsage, WeaponDescription } from '../common/interfaces';
import { getItemFromHoldable } from '../common/inventory';
import { DefinedLocalization } from '../common/localization';
import { attachDebugMethod, delay, hasFlag, point } from '../common/utils';
import { saySystem } from './chat';
import { LaserWeapon } from './controllers';
import { addItemToInventoryClient, dropInventoryItem } from './inventoryServerUtils';
import { unholdGun, unholdItem } from './playerUtils';
import { IClient, ServerEntity, ServerMap } from './serverInterfaces';
import { World } from './world';

const forbiddenMapUsage  = DefinedLocalization.define({
	default: 'You cannot use firearms on this map'
});

const partyMapUsage  = DefinedLocalization.define({
	default: 'You need to be in party to use firearms!'
});


interface ShootingRoller {
	timeout: NodeJS.Timeout;
	fireRate: number;
	repeat?: number;
	laserKey?: LaserWeapon;
	hold?: number;
	resolve: (value: boolean) => void;
}

export class WeaponService {
	readonly rollerModes: FiringMode[] = [FiringMode.Automatic, FiringMode.Burst, FiringMode.DoubleShot, FiringMode.Torch];
	private shooting = new Map<IClient, ShootingRoller>();

	constructor() {
		attachDebugMethod('WeaponService', this);
	}

	ponyShoot(client: IClient, world: World, mouth: boolean, firingMode: FiringMode | undefined, value: boolean) {
		// Everything needs to be resolved to prevent memory leakage on server
		return new Promise<boolean>((resolve, reject) => {
			if (client.isSwitchingMap || client.offline || client.reloading) {
				resolve(false);
				return;
			}

			switch (client.map.firearmUsage) {
				case MapFirearmUsage.Forbidden:
					saySystem(client, client.localization.get(forbiddenMapUsage));
					resolve(false);
					return;
				case MapFirearmUsage.PartyOnly:
					if (!client.party) { // TODO: add battle party
						saySystem(client, client.localization.get(partyMapUsage));
						resolve(false);
						return;
					}
				default:
					break;
			}

			// Client should never send safe firing mode to server
			if (firingMode === FiringMode.Safe) {
				return reject(new Error('Client sent firing mode Safe'));
			}

			// Only automatic and torch can have negative value to cancel firing
			if ((firingMode !== FiringMode.Automatic && firingMode !== FiringMode.Torch) && !value) {
				return reject(new Error('Client sent not automatic firing mode with false value'));
			}

			// If value is negate it means its mode is automatic and we have to cancel it
			if (!value) {
				const timeOutValue = this.shooting.get(client);
				if (timeOutValue && timeOutValue.repeat === undefined) {
					this.clearTimeout(client, world);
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

			const hold = mouth ? pony.options.hold : pony.options.gun;
			const data = mouth ? pony.holdData : pony.gunData;
			if (!data) {
				return resolve(false);
			}

			if (firingMode !== undefined) {
				data.mode = firingMode;
			}

			let broke = false;
			const weaponDefinitions = mouth ? holdWeapons : battleSaddleWeapons;
			// If gun does not exist client is probably out of sync
			if (!hold || !weaponDefinitions[hold]) {
				client.reporter.warn('Weapon service',
				`Trying to shot with none existing gun type ${mouth ? '"mouth"' : '"battle saddle"' } (${(hold) || 'empty'})`);
				return resolve(true);
			}
			// get weapon definition
			const weaponDef = weaponDefinitions[hold];

			// Check if weapon has firing mode. firing mode is undefined on recursion and cannot be sent by client
			if (firingMode !== undefined && !hasFlag(weaponDef.firingModes, firingMode)) {
				reject(new Error(`Gun does not have firing mode type ${firingMode}`));
			}
			//TODO: Make torch reducing the value
			if (firingMode !== FiringMode.Automatic && firingMode !== FiringMode.Torch) {
				if (!data.magazine) {
					return resolve(false);
				}

				if (data.magazine) {
					data.magazine--;

					if (data.magazine < 0) {
						return resolve(false);
					}
				}

				// destroying gun
				if (weaponDef.gunDamage) {
					const inv = getItemFromHoldable(hold);
					if (inv && inv.maxDurability) {
						data.damage += this.calculateRandomDamage(holdWeapons[hold]);
						if (data.damage > inv.maxDurability ) {
							const unhold = mouth ? unholdItem : unholdGun;
							const item = weaponDef.magazine(1, weaponDef.magazine.maxDurability! - data.magazine);
							const added = addItemToInventoryClient(client, item);
							if (!added) {
								dropInventoryItem(item, client.pony.x, client.pony.y, world, client.map);
							} else {
								client.inventory.sync();
							}
							unhold(pony);
							broke = true;
							this.clearTimeout(client, world);
						}
					} else if (DEVELOPMENT) {
						if (inv) {
							if (!inv.maxDurability) {
								console.warn('Missing durability');
							} else if (data) {
								console.warn('Missing weapon data');
							}
						}
					}
				}
				const updateType = mouth ? Action.HoldUpdate : Action.GunHoldUpdate;
				if (!broke) {
					client.actionParam(-1, updateType, data);
				}
			}
			let doNotResolve =  false;
			// handles gun bullet roller
			if (includes(this.rollerModes, firingMode)) {
				doNotResolve = true; // do not resolve this promise while shooting is in progress
				let timeOutValue = this.shooting.get(client);
				if (!timeOutValue) {
					const shooterRoller = { resolve, fireRate: weaponDef.specifications.fireRate } as Partial<ShootingRoller>;
					timeOutValue = this.createTimeoutFn(shooterRoller as ShootingRoller, client, world, mouth, weaponDef.specifications.fireRate, true)!;

					switch (firingMode) {
						case FiringMode.Burst:
							timeOutValue.repeat = 3;
						break;
						case FiringMode.DoubleShot:
							timeOutValue.repeat = 2;
						break;
						case FiringMode.Torch:
							timeOutValue.laserKey = world.bulletController.addLasterBullet(client, weaponDef);
							timeOutValue.hold = hold;
						break;
					}
				}
				this.shooting.set(client, timeOutValue);
				// if (firingMode !== FiringMode.Torch)
				// 	return resolve(false);
			}

			const map = client.map;
			const isLaser = firingMode === FiringMode.Laser || firingMode === FiringMode.Torch;
			let laserType = isLaser ? firingMode : 0;

			// no bullets on lasers or push backs
			if (firingMode === FiringMode.Laser) {
				world.bulletController.updateLaser(client, weaponDef);
			} else if (!isLaser) {
				this.summonBullet(client, world, weaponDef, mouth);
				this.processPushBack(weaponDef, client.pony, map, mouth);
			}
			if (!doNotResolve) {
				this.updateObservableClients(pony, hold, mouth, broke, laserType);
			}

			delay(weaponDef.specifications.fireRate).then(() => {
				if (!doNotResolve) {
					resolve(true);
				}
			});
		});
	}
	clientDisconnected(client: IClient, world: World) {
		this.clearTimeout(client, world);
		client.shooting = false;
	}
	private createTimeoutFn(shootingRoller: ShootingRoller, client: IClient, world: World, mouth: boolean, fireRate: number, ignoreClient = false) {
		if (!ignoreClient && !this.shooting.has(client))
			return;

		shootingRoller.timeout = setTimeout(async() => {
			if (shootingRoller.repeat === undefined || shootingRoller.repeat > 0) {
				if (!shootingRoller.laserKey) {
					try {
						const result = await this.ponyShoot(client, world, mouth, undefined, true);
						if (!result) {
							this.clearTimeout(client, world);
						}
					} catch (error) {
						client.reporter.error(error as Error);
						this.clearTimeout(client, world);
					}
				}
				if (shootingRoller.repeat !== undefined) {
					shootingRoller.repeat--;
					if (shootingRoller.repeat <= 0) {
						this.clearTimeout(client, world);
					} else {
						this.createTimeoutFn(shootingRoller, client, world, mouth, fireRate);
					}
				} else {
					this.createTimeoutFn(shootingRoller, client, world, mouth, fireRate);
				}
			} else {
				this.clearTimeout(client, world);
			}
		}, fireRate);
		return shootingRoller;
	}
	async reload(client: IClient, mouth: boolean): Promise<boolean> {
		if (client.isSwitchingMap || client.reloading)
			return false;

		const pony = client.pony;
		if (!pony.options)
			return false;

		client.reloading = true;
		client.actionParam(-1, Action.Reload, true);

		const hold = mouth ? pony.options.hold : pony.options.gun;
		const rawData = mouth ? pony.holdData : pony.gunData;
		const updateType = mouth ? Action.HoldUpdate : Action.GunHoldUpdate;
		const weaponDefinition = mouth ? holdWeapons : battleSaddleWeapons;
		if (!hold || !weaponDefinition[hold] || !rawData) {
			client.reporter.warn('Missing data');
			return false;
		}
		const data = { ...rawData };
		const mag = weaponDefinition[hold].magazine;
		if (!mag.maxDurability) {
			if (DEVELOPMENT) {
				console.warn('Magazine does not have max durability');
			}
			return false;
		}
		const inventory = client.inventory.get();
		for (let i = 0; i < inventory.items.length; i++) {
			if (!inventory.items[i]) continue;

			if (inventory.items[i]!.id === mag.id) {
				while (inventory.items[i] && inventory.items[i]!.damage! > 0) {
					if ((data.magazine || 0) < mag.maxDurability) {
						inventory.items[i]!.damage!--;
						data.magazine = (data.magazine || 0) + 1;
						if (inventory.items[i]!.damage! <= 0) {
							inventory.items[i] = null;
						}
					} else {
						break;
					}
				}
			}
		}
		client.inventory.save(inventory);
		client.inventory.sync();
		await delay(weaponDefinition[hold].specifications.reloadTime);
		client.reloading = false;
		if (mouth) {
			client.pony.holdData = data;
		} else {
			client.pony.gunData = data;
		}
		if (!client.offline) {
			client.actionParam(-1, Action.Reload, false);
			client.actionParam(-1, updateType, data);
		}
		return true;
	}

	private clearTimeout(client: IClient, world: World) {
		const value = this.shooting.get(client);
		if (value) {
			if (value.laserKey) {
				world.bulletController.removeLaserBullet(value.laserKey);
				if (!client.offline) {
					this.updateObservableClients(client.pony, value.hold || 0, true, false, -1);
				}
			}

			clearTimeout(value.timeout);
			// resolves the promise a bit later to give cooldown or reload time;
			setTimeout(() => {
				value.resolve(true);
			}, value.fireRate);
			this.shooting.delete(client);
		}
	}

	private processPushBack(weaponDef: WeaponDescription, pony: ServerEntity, map: ServerMap, mouth: boolean) {
		if (pony.vx)
			return;

		let right = isFacingRight(pony);
		if (mouth && hasHeadTurned(pony)) {
			right = !right;
		}

		if (isFlying(pony)) {
			const pushBack = weaponDef.specifications.force / 100;
			if (right) {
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
			if (right) {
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
	private updateObservableClients(pony: ServerEntity, type: number, mouth: boolean, broke = false, laserType = 0) {
		if (pony.region) {
			for (const client of pony.region.clients) {
				client.entityShoot(pony.id, type, broke, mouth, pony.x, laserType);
			}
		}
	}
	private calculateRandomDamage(desc: WeaponDescription) {
		if (desc.gunDamage) {
			return random(desc.gunDamage.min || desc.gunDamage.max, desc.gunDamage.max);
		}
		return 0;
	}

	private summonBullet(client: IClient, world: World, desc: WeaponDescription, isMouth: boolean) {
		const map = client.map;
		const pony = client.pony;
		let flipped = isFacingRight(pony);
		const isHeadTurned = isMouth && hasHeadTurned(pony);
		const bulletEntity = this.createBullet(desc, flipped, isHeadTurned);
		const ponyWidth = 1.5;
		let offset = 0;

		if (isMouth && isHeadTurned) {
			flipped = !flipped;
		}

		if (isFlying(pony)) {
			offset = random(-0.6, -0.7, true);
		} else if (isSittingState(pony.state)) {
			offset = 0.25;
		} else if (isLyingState(pony.state)) {
			offset = 0.5;
		} else if (isMoving(pony)) {
			offset = random(-0.1, 0.1, true);
		}
		let x = bulletEntity.x += flipped ? pony.x : pony.x - ponyWidth;
		const y = bulletEntity.y += pony.y + offset;
		bulletEntity.vx = flipped ? desc.bullet.speed : -desc.bullet.speed;

		world.bulletController.addMovingBullet(bulletEntity, point(x, y), desc, map, pony, client.party);
	}
	private createBullet(weapon: WeaponDescription, flipped: boolean, headFlipped: boolean) {
		flipped = headFlipped ? !flipped : flipped;

		const bulletEntityRan = sample(weapon.bullet.entity)!;
		const bulletEntityMethod = flipped ? bulletEntityRan.mirrored : bulletEntityRan;
		const bullet = bulletEntityMethod(weapon.barrel.x, weapon.barrel.y);
		return bullet;
	}
}
