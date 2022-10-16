import { random, sample } from 'lodash';
import { isEntityColliding } from '../common/collision';
import { hasHeadTurned, isFacingRight, isFlying, isLyingState, isMoving, isPonyLying, isPonySitting, isSittingState } from '../common/entityUtils';
import { holdWeapons, battleSaddleWeapons } from '../common/weapons/weaponCommon';
import { Action, AUTOMATIC_MODES, FiringMode, MapFirearmUsage, WeaponDescription } from '../common/interfaces';
import { getItemFromHoldable } from '../common/inventory';
import { DefinedLocalization } from '../common/localization';
import { attachDebugMethod, delay, distanceXY, hasFlag, point } from '../common/utils';
import { saySystem } from './chat';
import { LaserWeapon } from './controllers';
import { addItemToInventoryClient, dropInventoryItem } from './inventoryServerUtils';
import { turnHead, unholdGun, unholdItem } from './playerUtils';
import { IClient, ServerEntity, ServerMap } from './serverInterfaces';
import { World } from './world';
import { SECOND } from '../common/constants';


const forbiddenMapUsage  = DefinedLocalization.define({
	default: 'You cannot use firearms on this map'
});

const partyMapUsage  = DefinedLocalization.define({
	default: 'You need to be in party to use firearms!'
});

enum TickProgress {
	None = 0,
	EmptyMag,
	Break,
}

interface ShootingRoller {
	timeout: NodeJS.Timeout;
	fireRate: number;
	fire: () => void;
	repeat?: number;
	laserKey?: LaserWeapon;
	hold?: number;
}

export class WeaponService {
	private readonly rollerModes: FiringMode = AUTOMATIC_MODES;
	private readonly mapping: {[key in FiringMode]?: number} = {
		[FiringMode.Burst]: 3,
		[FiringMode.DoubleShot]: 2,
	};
	private shooting = new Map<IClient, ShootingRoller>();

	constructor(private world: World) {
		attachDebugMethod('WeaponService', this);
	}

	ponyShoot(client: IClient, mouth: boolean, keyDown: boolean, firingMode: FiringMode) {
		if (client.isSwitchingMap || client.offline || client.firearmState.state.reloading) {
			return false;
		}

		const shootingRoller = this.shooting.get(client);
		if (shootingRoller) {
			if (!keyDown) {
				this.clearTimeout(client);
				// release
			} else {
				return false;
			}
		}

		const map = client.map;
		switch (map.firearmUsage) {
			case MapFirearmUsage.Forbidden:
				saySystem(client, client.localization.get(forbiddenMapUsage));
				return false;
			case MapFirearmUsage.PartyOnly:
				if (!client.party) { // TODO: add battle party
					saySystem(client, client.localization.get(partyMapUsage));
					return false;
				}
			default:
				break;
		}

		// Client should never send safe firing mode to server
		if (firingMode === FiringMode.Safe) {
			client.firearmState.sync();
			return false;
		}

		// Only automatic and torch can have negative value to cancel firing
		if ((firingMode !== FiringMode.Automatic && firingMode !== FiringMode.Torch) && !keyDown) {
			client.firearmState.sync();
			return false;
			//return new Error('Client sent not automatic firing mode with false value');
		}

		// If value is negate it means its mode is automatic and we have to cancel it
		if (!keyDown) {
			const timeOutValue = this.shooting.get(client);
			if (timeOutValue && timeOutValue.repeat === undefined) {
				this.clearTimeout(client);
			}
			return true;
		}
		if (keyDown && firingMode !== undefined && client.shooting) {
			return false;
		}

		const pony = client.pony;
		// This should not be possible but if they are using pony without option they cannot hold any gun
		if (!pony.options)
			return false;

		const hold = mouth ? pony.options.hold : pony.options.gun;
		const data = mouth ? pony.holdData : pony.gunData;
		const updateType = mouth ? Action.HoldUpdate : Action.GunHoldUpdate;
		if (!data) {
			return false;
		}

		if (firingMode) {
			data.mode = firingMode;
		}

		let broke = false;
		const weaponDefinitions = mouth ? holdWeapons : battleSaddleWeapons;
		// If gun does not exist client is probably out of sync
		if (!hold || !weaponDefinitions.get(hold)) {
			client.firearmState.sync();
			client.reporter.warn('Weapon service',
			`Trying to shot with none existing gun type ${mouth ? '"mouth"' : '"battle saddle"' } (${(hold) || 'empty'})`);
			return true;
		}
		// get weapon definition
		const weaponDef = weaponDefinitions.get(hold)!;

		// Check if weapon has firing mode. firing mode is undefined on recursion and cannot be sent by client
		if (firingMode !== undefined && !hasFlag(weaponDef.firingModes, firingMode)) {
			client.firearmState.sync();
			throw new Error(`wea[pm] does not have firing mode type ${firingMode}`);
		}

		const last = client.firearmState.state.lastShot;
		const now = Date.now();
		const delta = now - last;
		if (delta < weaponDef.specifications.fireRate) {
			return false;
		}

		if (firingMode === FiringMode.Melee) {
			this.swingMelee(weaponDef, hold, client, mouth, firingMode);
			return true;
		}

		//TODO: Make torch reducing the value
		if (firingMode !== FiringMode.Automatic && firingMode !== FiringMode.Torch) {
			this.wearOff(weaponDef, mouth, client, firingMode);
		}
		// handles gun bullet roller
		if (firingMode && hasFlag(this.rollerModes, firingMode)) {
			let timeOutValue = this.shooting.get(client);
			if (!timeOutValue) {
				client.firearmState.state.rapidShooting = true;
				client.firearmState.sync();
				const shooterRoller = {fireRate: weaponDef.specifications.fireRate } as Partial<ShootingRoller>;
				timeOutValue = this.createTimeoutFn(shooterRoller as ShootingRoller, client, weaponDef.specifications.fireRate, true, () => {
					const result = this.wearOff(weaponDef, mouth, client, firingMode);
					if (result === TickProgress.None) {
						this.fire(mouth, firingMode, isLaser, map, client, weaponDef);
						client.actionParam(-1, updateType, data);
						this.updateObservableClients(pony, hold, mouth, broke, laserType);
						return true;
					} else {
						client.firearmState.state.rapidShooting = false;
						client.firearmState.sync();
					}
					return false;
				})!;
				const r = this.mapping[firingMode];
				if (r) {
					timeOutValue.repeat = r;
				} else if (firingMode === FiringMode.Torch) {
					timeOutValue.laserKey = this.world.bulletController.addLasterBullet(client, weaponDef);
					timeOutValue.hold = hold;
				}
			}
			this.shooting.set(client, timeOutValue);
			// if (firingMode !== FiringMode.Torch)
			// 	return false;
		}

		const isLaser = firingMode === FiringMode.Laser || firingMode === FiringMode.Torch;
		let laserType = isLaser ? firingMode : 0;

		this.fire(mouth, firingMode!, isLaser, map, client, weaponDef);
		client.actionParam(-1, updateType, data);

		this.updateObservableClients(pony, hold, mouth, broke, laserType);

		return true;

	}
	private wearOff(weaponDef: WeaponDescription, mouth: boolean, client: IClient, firingMode: FiringMode): TickProgress {
		const pony = client.pony;
		if (!pony.options)
			return TickProgress.EmptyMag;
		const hold = mouth ? pony.options.hold : pony.options.gun;
		const holdData = mouth ? pony.holdData : pony.gunData;
		if (!holdData)
			return TickProgress.EmptyMag;

		if (!holdData.magazine) {
			return TickProgress.EmptyMag;
		}

		if (!hold) {
			return TickProgress.EmptyMag;
		}

		if (holdData.magazine && firingMode !== FiringMode.Melee) {
			holdData.magazine--;

			if (holdData.magazine < 0) {
				return TickProgress.EmptyMag;
			}
		}
		if (weaponDef.weaponDamage) {
			const inv = getItemFromHoldable(hold);
			if (inv && inv.maxDurability) {
				holdData!!.damage += this.calculateRandomDamage(holdWeapons.get(hold)!);
				if (holdData!!.damage > inv.maxDurability ) {
					const unhold = mouth ? unholdItem : unholdGun;
					const item = weaponDef.magazine(1, weaponDef.magazine.maxDurability! - holdData.magazine);
					const added = addItemToInventoryClient(client, item);
					if (!added) {
						dropInventoryItem(item, client.pony.x, client.pony.y, this.world, client.map);
					} else {
						client.inventory.sync();
					}
					unhold(pony);
					this.clearTimeout(client);
					return TickProgress.Break;
				}
			} else if (DEVELOPMENT) {
				if (inv) {
					if (!inv.maxDurability) {
						console.warn('Missing durability');
					} else if (holdData) {
						console.warn('Missing weapon data');
					}
				}
			}
		}
		return TickProgress.None;
	}

	private fire(mouth: boolean, firingMode: FiringMode, isLaser: boolean, map: ServerMap, client: IClient, weaponDef: WeaponDescription) {
		if (firingMode === FiringMode.Laser) {
			this.world.bulletController.updateLaser(client, weaponDef);
		} else if (!isLaser) {
			this.summonBullet(client, weaponDef, mouth);
			this.processPushBack(weaponDef, client.pony, map, mouth);
		}
	}

	clientDisconnected(client: IClient) {
		this.clearTimeout(client);
		client.shooting = false;
	}
	private createTimeoutFn(shootingRoller: ShootingRoller, client: IClient, fireRate: number, ignoreClient: boolean, fire: () => boolean) {
		if (!ignoreClient && !this.shooting.has(client))
			return;

		const fireFn = () => {
			if (shootingRoller.repeat === undefined || shootingRoller.repeat > 0) {
				if (!fire()) {
					this.clearTimeout(client);
					return;
				}
				if (shootingRoller.repeat !== undefined) {
					shootingRoller.repeat--;
					if (shootingRoller.repeat <= 0) {
						this.clearTimeout(client);
					}
				}
			}
			// if (shootingRoller.repeat === undefined || shootingRoller.repeat > 0) {
			// 	if (!shootingRoller.laserKey) {
			// 		console.log('a?');
			// 		try {
			// 			console.log('aa???', shootingRoller)
			// 			this.fire(mouth, firingMode!, isLaser, world, map, client, weaponDef);

			// 			const result = this.ponyShoot(client, world, mouth, true, true);
			// 			if (!result) {
			// 				this.clearTimeout(client, world);
			// 			}
			// 		} catch (error) {
			// 			console.log('aa?');
			// 			client.reporter.error(error as Error);
			// 			this.clearTimeout(client, world);
			// 		}
			// 	}
			// 	if (shootingRoller.repeat !== undefined) {
			// 		shootingRoller.repeat--;
			// 		if (shootingRoller.repeat <= 0) {
			// 			this.clearTimeout(client, world);
			// 		} else {
			// 			this.createTimeoutFn(shootingRoller, client, world, mouth, fireRate);
			// 		}
			// 	} else {
			// 		this.createTimeoutFn(shootingRoller, client, world, mouth, fireRate);
			// 	}
			// } else {
			// 	this.clearTimeout(client, world);
			// }
		};
		shootingRoller.timeout = setInterval(fireFn, fireRate);
		return shootingRoller;
	}
	async reload(client: IClient, mouth: boolean): Promise<boolean> {
		if (client.isSwitchingMap)
			return false;

		if (client.firearmState.state.reloading)
			return true;

		const pony = client.pony;
		if (!pony.options)
			return false;

		client.firearmState.state.reloading = true;
		client.firearmState.sync();

		const hold = mouth ? pony.options.hold : pony.options.gun;
		const rawData = mouth ? pony.holdData : pony.gunData;
		const updateType = mouth ? Action.HoldUpdate : Action.GunHoldUpdate;
		const weaponDefinitionType = mouth ? holdWeapons : battleSaddleWeapons;
		const weaponDef = hold ? weaponDefinitionType.get(hold) : undefined;
		if (!hold || !weaponDef || !rawData) {
			client.reporter.warn('Missing data');
			return false;
		}
		if (weaponDef?.firingModes === FiringMode.Melee)
			return false;
		const data = { ...rawData };
		const mag = weaponDef.magazine;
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
		setTimeout(() => {
			client.firearmState.state.reloading = false;
			if (mouth) {
				client.pony.holdData = data;
			} else {
				client.pony.gunData = data;
			}
			if (!client.offline) {
				client.firearmState.sync();
				client.actionParam(-1, updateType, data);
			}
		}, weaponDef.specifications.reloadTime);
		return true;
	}

	private clearTimeout(client: IClient) {
		const value = this.shooting.get(client);
		if (value) {
			this.actualTimeoutClear(value, client);
		}
	}
	private actualTimeoutClear(shootingRoller: ShootingRoller, client: IClient) {

		if (shootingRoller.laserKey) {
			this.world.bulletController.removeLaserBullet(shootingRoller.laserKey);
			if (!client.offline) {
				this.updateObservableClients(client.pony, shootingRoller.hold || 0, true, false, -1);
			}
		}

		clearInterval(shootingRoller.timeout);
		// resolves the promise a bit later to give cooldown or reload time;
		// setTimeout(() => {
		// 	value.resolve(true);
		// }, value.fireRate);
		this.shooting.delete(client);
		if (!client.offline) {
			client.firearmState.state.rapidShooting = false;
			client.firearmState.sync();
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
		if (desc.weaponDamage) {
			return random(desc.weaponDamage.min || desc.weaponDamage.max, desc.weaponDamage.max);
		}
		return 0;
	}

	private summonBullet(client: IClient, desc: WeaponDescription, isMouth: boolean) {
		const map = client.map;
		const pony = client.pony;
		let flipped = isFacingRight(pony);
		const isHeadTurned = isMouth && hasHeadTurned(pony);
		client.firearmState.state.lastShot = Date.now();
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

		this.world.bulletController.addMovingBullet(bulletEntity, point(x, y), desc, map, pony, client.party);
	}
	private createBullet(weapon: WeaponDescription, flipped: boolean, headFlipped: boolean) {
		flipped = headFlipped ? !flipped : flipped;

		const bulletEntityRan = sample(weapon.bullet.entity)!;
		const bulletEntityMethod = flipped ? bulletEntityRan.mirrored : bulletEntityRan;
		const bullet = bulletEntityMethod(weapon.barrel.x, weapon.barrel.y);
		return bullet;
	}
	private async animateSwingHead(client: IClient) {
		const pony = client.pony;
		if (hasHeadTurned(pony)) {
			turnHead(client);
		} else {
			turnHead(client);
			await delay(SECOND  * 0.1);
			if (client.offline)
				return;

			turnHead(client);
		}
		await delay(SECOND  * 0.1);
	}
	private swingMelee(weaponDef: WeaponDescription, hold: number, client: IClient, mouth: boolean, firingMode: FiringMode) {
		const minSwingDistance = 0.5;
		const pony = client.pony;
		const right = isFacingRight(pony);
		this.animateSwingHead(client);
		if (client.offline)
			return false;

		const map = client.map;
		const offset = 1;
		const xOff = right ? -offset : offset;
		const x = pony.x - xOff;
		const y = pony.y;
		const targetRegion = client.pony.region!;
		const index = right ? map.regions.length + targetRegion.arrayIndex : targetRegion.arrayIndex;
		const checkers = client.map.regionOptChecks[index];

		for (let i = 0; i < checkers.length; i++) {
			const clientLen = checkers[i].clientPonies.length;
				for (let j = 0; j < clientLen; j++) {
					let offset = random(0, clientLen);
					const jj = (offset + j) % clientLen;
					if (checkers[i].clientPonies[jj] === client)
						continue;
					const dist = distanceXY(checkers[i].clientPonies[jj].pony.x , checkers[i].clientPonies[jj].pony.y, x, y);
					if (dist < minSwingDistance) {
					const damage = this.world.bulletController.getRandomDamage(weaponDef.specifications.damage);
					this.world.bulletController.damageClient(checkers[i].clientPonies[jj], damage);
					const wear = this.wearOff(weaponDef, mouth, client, firingMode);
					this.updateObservableClients(client.pony, hold, mouth, wear === TickProgress.Break);
					return true;
				}
			}
		}
		this.updateObservableClients(client.pony, hold, mouth, false);
		return false;
	}
}
