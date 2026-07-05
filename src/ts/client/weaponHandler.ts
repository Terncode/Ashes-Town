import { random, sample } from 'lodash';
import { isEntityColliding } from '../common/collision';
import { SECOND } from '../common/constants';
import { createAnEntity, poof } from '../common/entities';
import { hasHeadTurned, isFacingRight, isFlying, isLyingState, isSittingState } from '../common/entities/entityUtils';
import {
	AdditionalHoldData, Casing, Entity, EntityState, FiringMode,
	HoldingGunState, InventoryItem, MuzzleFlash, Point, Pony, Shoot,
	ShootDes, ShootType, WeaponData, FirearmWeaponDescription, AUTOMATIC_MODES
} from '../common/interfaces/interfaces';
import { point, removeItem, last, clamp, hasFlag, setFlag, getXandYFromDegrees } from '../common/utils';
import { addEntity, removeEntity } from './worldMap';
import { PonyTownGame } from './game';
import { battleSaddleWeapons, gunHoldWeapons } from '../common/weapons/weaponCommon';
import { vibrate } from './vibrate';
import { savePlayerPosition } from './sec';
import { toWorldX, toWorldY } from '../common/positionUtils';
import { getBattleSaddleEntity } from '../common/battleSaddleMap';

export class WeaponHandler {
	private bullets: Shoot[] = [];
	private ponyRestoreGun = new Map<Pony, HoldingGunState>();
	private _selectedShootType = ShootType.None;
	private _active = false;
	private _reloading = false;
	private activeTimeout: NodeJS.Timeout | undefined;
	private startReload = 0;
	private endReload = 0;


	constructor(private game: PonyTownGame) {}

	resetActiveStatus() {
		this._active = false;
		this._reloading = false;
	}
	setReload(value: boolean) {
		this._reloading = value;
	}

	shoot(pony: Pony, shootDes: ShootDes) {
		const isMouth = shootDes.shootType === ShootType.Mouth;
		const weapon = isMouth ? gunHoldWeapons.get(shootDes.type)! : battleSaddleWeapons.get(shootDes.type)!;

		if (!weapon) {
			DEVELOPMENT && console.warn(`Missing weapon definition for entity type ${shootDes.type}` +
										` on ${isMouth ? 'mouth' : 'battle saddle'}`);
			return;
		}

		if (shootDes.laserType === -1) {
			this.removeLaserMuzzleFlashes(pony, isMouth, weapon);
			return;
		}

		const map = this.game.__map;

		if (!pony.vx) {
			const distance = Math.abs(pony.x - shootDes.newX);
			if (distance > 0.02) {
				pony.posAnimator = {
					x: {
						value: pony.x,
						originalValue: pony.x,
						easeFn: 'easeInCirc',
						startTime: performance.now(),
						duration: 200,
					},
				};
			}
			pony.x = shootDes.newX;
			if (this.game.__player === pony) {
				savePlayerPosition();
			}
		}

		if (this.game.__player === pony) {
			vibrate(this.game, clamp(weapon.specifications.force * 20, 2, 100));
		}

		// if (isMouth) {
		// 	pony.ponyState.headX = clamp(pony.ponyState.headX + (weapon.specifications.force), 0, 3);
		// }

		if (weapon.sounds && weapon.sounds.fire) {
			const fireSound = sample(weapon.sounds.fire)!;
			if (this.game.__player === pony) {
				this.game.audioEngine?.playStatic(fireSound);
			} else {
				const cam = this.game.camera.current;
				this.game.audioEngine?.playOnPos(fireSound, pony.x, pony.y, Math.max(toWorldX(cam.w), toWorldY(cam.h)) * 0.5);
			}
		}

		if (weapon.shootingGun) {
			const key = isMouth ? 'holding' : 'holdingGun';
			let holding = pony.ponyState[key];
			const entityType = isMouth ? weapon.shootingGun : getBattleSaddleEntity(weapon.shootingGun)!.type;
			const entity = createAnEntity(entityType, 0, 0, 0, {}, pony.paletteManager, this.game);

			const timeout = setTimeout(() => {
				const holdingThing = this.ponyRestoreGun.get(pony);
				if (holdingThing) {
					pony.ponyState[key] = holdingThing.holding;
					this.ponyRestoreGun.delete(pony);
					// if (pony.palettes) { // TOCHECK: is releasing a palette is even needed here?
					// 	for (const palette of pony.palettes) {
					// 		releasePalette(palette);
					// 	}
					// }
				}
			}, entity.animationTime || SECOND);

			const holdingThing = this.ponyRestoreGun.get(pony);
			if (holdingThing) {
				clearTimeout(holdingThing.timeout);
				holding = holdingThing.holding;
			}
			this.ponyRestoreGun.set(pony, { holding, timeout});
			pony.ponyState[key] = entity;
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

		const barrel = this.getBarrel(weapon, pony, isMouth);
		//const bullet = createBullet(weapon, map, barrel, flipped, isHeadTurned);

		const casing = this.createCasing(weapon, pony, flipped, isHeadTurned, flipWidth, offset);
		this.createFlash(weapon, pony, isMouth, shootDes.laserType);

		if (shootDes.break) {
			const breakEntity = poof(barrel.x, barrel.y); // TODO: replace with something else
			addEntity(map, breakEntity);
			setTimeout(() => {
				removeEntity(map, breakEntity);
			}, 1000);
		}

		if (casing) {
			const shoot = this.createGunCasingAnimation(weapon,  flipped, isHeadTurned, pony, casing);
			this.bullets.push(shoot);
		}
	}
	updateBullets(delta: number) {
		const removes: Shoot[] = [];
		const update = (shoot: Shoot) => {
			const shootEntity = shoot.casing;
			if (shootEntity && shootEntity.entity) {
				shootEntity.time += delta;
				if (shootEntity.time > shootEntity.lifeTime) {
					removeEntity(this.game.__map, shootEntity.entity);
					shootEntity.entity = undefined;
				}
			}
		};

		for (const shoot of this.bullets) {
			update(shoot);

			if (!(shoot.casing && shoot.casing.entity)) {
				removes.push(shoot);
			} else {
					if (shoot.casing && shoot.casing.entity) {
					const index = Math.floor(shoot.casing.time / shoot.casing.lifeTime * shoot.casing.trajectory.length);
					const trajectoryPoint = shoot.casing.trajectory[index];
					shoot.casing.entity.x = trajectoryPoint.x;
					shoot.casing.entity.y = trajectoryPoint.y;
					if (isEntityColliding(shoot.casing.entity.x, shoot.casing.entity.y, this.game.__map, false)) { // TODO: Rename isPonyColliding function
						removeEntity(this.game.__map, shoot.casing.entity);
						shoot.casing.entity = undefined;
					}
				}
			}
		}
		for (const remove of removes) {
			removeItem(this.bullets, remove);
		}
	}
	updateGunHold(pony: Pony, hold: Entity | undefined) {
		const ref = this.ponyRestoreGun.get(pony);
		if (ref) {
			ref.holding = hold;
		}
	}
	shootClient(pressedDown: boolean) {
		if (this.selectedShootType === ShootType.Mouth) {
			return this.shootMouth(pressedDown);
		} else if (this.selectedShootType === ShootType.BattleSaddle) {
			return this.shootBattleSaddle(pressedDown);
		}
		return false;
	}
	async shootMouth(pressedDown: boolean): Promise<boolean> {
		const player = this.game.__player;
		if (!player)
			return false;


		const actualHold = this.ponyRestoreGun.has(player) ? this.ponyRestoreGun.get(player)!.holding : {type: player.hold};
		if (!actualHold)
			return false;

		const def = gunHoldWeapons.get(actualHold.type || 0);
		if (!def)
			return false;

		return this.sendShoot(true, def, this.mouthFiringMode, pressedDown);
	}
	async shootBattleSaddle(pressedDown: boolean): Promise<boolean> {
		const player = this.game.__player;
		if (!player)
			return false;

		const actualHold = player.gun;
		if (!actualHold)
			return false;

		const def = battleSaddleWeapons.get(actualHold);
		if (!def)
			return false;

		return this.sendShoot(false, def, this.battleSaddleFiringMode, pressedDown);
	}
	correctShootingType() {
		const gun = this.mouthWeapon || this.battleSaddleWeapon;
		if (!gun) {
			this.selectedShootType = ShootType.None;
		} else if (this.selectedShootType === ShootType.None) {
			if (this.mouthWeapon) {
				this.selectedShootType = ShootType.Mouth;
			} else if (this.battleSaddleWeapon) {
				if (this.game.weaponHandler) {
					this.game.weaponHandler.selectedShootType = ShootType.BattleSaddle;
				}
			}
		}
	}

	get battleSaddleWeapon() {
		return !this.game.__player || !this.game.__player.gun ? undefined : battleSaddleWeapons.get(this.game.__player.gun);
	}
	get mouthWeapon() {
		return !this.game.__player || !this.game.__player.hold ? undefined : gunHoldWeapons.get(this.game.__player.hold);
	}
	get selectedShootType(): ShootType {
		if (this._selectedShootType === ShootType.Mouth && this.mouthWeapon) {
			return ShootType.Mouth;
		} else if (this._selectedShootType === ShootType.BattleSaddle && this.battleSaddleWeapon) {
			return ShootType.BattleSaddle;
		} else if (this.mouthWeapon) {
			this._selectedShootType = ShootType.Mouth;
		} else if (this.battleSaddleFiringMode) {
			this._selectedShootType = ShootType.BattleSaddle;
		} else {
			this._selectedShootType = ShootType.None;
		}
		return this._selectedShootType;
	}
	set selectedShootType(value: ShootType) {
		if (this.mouthWeapon && value === ShootType.Mouth) {
			this._selectedShootType = value;
		} else if (this.battleSaddleWeapon && value === ShootType.BattleSaddle) {
			this._selectedShootType = value;
		} else {
			this._selectedShootType = ShootType.None;
		}
	}
	get firingMode() {
		const s = this.selectedShootType;
		if (s === ShootType.Mouth) {
			return this.mouthFiringMode;
		} else if (s === ShootType.BattleSaddle) {
			return this.battleSaddleFiringMode;
		}
		return FiringMode.Safe;
	}
	get battleSaddleAmmoStatus() {
		if (!this.game.gunData) {
			return undefined;
		}
		const gun = this.battleSaddleWeapon;
		return this.getAmmoStatus(this.game.gunData, gun);
	}
	get holdGunAmmoStatus() {
		if (!this.game.holdData) {
			return undefined;
		}
		const gun = this.mouthWeapon;
		return this.getAmmoStatus(this.game.holdData, gun);
	}

	private getAmmoStatus(holdData: AdditionalHoldData, weapon?: FirearmWeaponDescription) {
		if (!weapon || !this.game.__player || !holdData)
			return undefined;
		const items = this.game.__inventory.items
																.filter(e => e && e.id === weapon.magazine.id) as InventoryItem<WeaponData>[];

		const max = items.length ? items.reduce((a, b) => a + (b.damage || 0), 0) : 0;

		const maxHold = weapon.magazine.maxDurability!;
		return { current: holdData.magazine || 0, max, maxHold };
	}
	get reloading() {
		return this._reloading;
	}
	set reloading(value: boolean) {
		if (value === false) {
			this.startReload = 0;
			this.endReload = 0;
		}
		this._reloading = value;
	}


	async reload() {
		if (this._reloading) {
			return false;
		}

		let gunDesc: FirearmWeaponDescription | undefined;
		let mouth: boolean | null = null;

		if (this.selectedShootType === ShootType.Mouth) {
			mouth = true;
			if (this.game.__player && this.game.holdData) {
				const mouthGun = this.mouthWeapon;
				if (mouthGun) {
					gunDesc = mouthGun;
				}
			}
		} else if (this.selectedShootType === ShootType.BattleSaddle) {
			mouth = false;
			if (this.game.__player && this.game.gunData) {
				const battleSaddleGun = this.battleSaddleWeapon;
				if (battleSaddleGun) {
					gunDesc = battleSaddleGun;
				}
			}
		}
		if (mouth === null)
			return false;

		if (gunDesc) {
			if (gunDesc.sounds && gunDesc.sounds.reload) {
				const reloadSound = sample(gunDesc.sounds.reload)!;
				this.game.audioEngine?.playStatic(reloadSound);
			}

			const inv = this.game.__inventory.items.find(i => i && i.id === gunDesc!.magazine.id);
			if (inv) {
				if (this.game.__socket && this.game.__socket.isConnected) {
					this._reloading = true;
					const reloading = await this.game.__socket.server.reload(mouth);
					if (reloading) {
						this.startReload = Date.now();
						this.endReload = this.startReload + gunDesc.specifications.reloadTime;
						return true;
					} else {
						this._reloading = false;
						return false;
					}
				}
			}
		}
		return false;
	}

	get reloadingProgress() {
		if (this.endReload <= this.startReload) return 0;
		const res = (Date.now() - this.startReload) / (this.endReload - this.startReload);
		if (res > 1) {
			this.endReload = 0;
			this.startReload = 0;
			return 0;
		}
		return res;
	}

	private getFiringMode(mouth: boolean) {
		if (!this.game.__player)
			return FiringMode.Safe;

		const weapon = mouth ? this.mouthWeapon : this.battleSaddleWeapon;

		const mode = mouth ? this.game.holdData && this.game.holdData.mode || FiringMode.Safe : this.game.gunData && this.game.gunData.mode || FiringMode.Safe;
		if (weapon) {
			if (mouth && weapon.firingModes === FiringMode.Melee) {
				return FiringMode.Melee;
			} else  if (hasFlag(weapon.firingModes, mode)) {
				return mode;
			} else {
				if (mouth) {
					if (this.game.holdData) {
						this.game.holdData.mode = FiringMode.Safe;
					}
				} else {
					if (this.game.gunData) {
						this.game.gunData.mode = FiringMode.Safe;
					}
				}
			}
		}
		return FiringMode.Safe;
	}
	setFiringMode(mouth: boolean, firingMode: FiringMode) {
		const player = this.game.__player;
		if (!player)
			return;

		const gun = mouth ? this.mouthWeapon : this.battleSaddleWeapon;
		if (gun) {
			if (hasFlag(gun.firingModes, firingMode)) {
				if (mouth) {
					if (this.game.holdData) {
						if (this.game.holdData.mode !== firingMode && gun.sounds && gun.sounds.modeSwitch) {
							const modeSwitchSound = sample(gun.sounds.modeSwitch)!;
							this.game.audioEngine?.playStatic(modeSwitchSound);
						}

						this.game.holdData.mode = firingMode;
					}
				} else {
					if (this.game.gunData) {
						if (this.game.gunData.mode !== firingMode && gun.sounds && gun.sounds.modeSwitch) {
							const modeSwitchSound = sample(gun.sounds.modeSwitch)!;
							this.game.audioEngine?.playStatic(modeSwitchSound);
						}
						this.game.gunData.mode = firingMode;
					}
				}
				return;
			}
		}
		if (mouth) {
			if (this.game.holdData) {
				this.game.holdData.mode = FiringMode.Safe;
			}
		} else {
			if (this.game.gunData) {
				this.game.gunData.mode = FiringMode.Safe;
			}
		}
	}
	set battleSaddleFiringMode(firingMode: FiringMode) {
		this.setFiringMode(false, firingMode);
	}
	get battleSaddleFiringMode() {
		return this.getFiringMode(false);
	}
	get mouthFiringMode() {
		return this.getFiringMode(true);
	}
	set mouthFiringMode(firingMode: FiringMode) {
		this.setFiringMode(true, firingMode);
	}
	get active() {
		return this._active;
	}
	set active(value: boolean) {
		this.clearActiveTimeout();
		this._active = value;
	}
	private clearActiveTimeout() {
		if (this.activeTimeout) {
			clearTimeout(this.activeTimeout);
			this.activeTimeout = undefined;
		}
	}

	private removeLaserMuzzleFlashes(pony: Pony, isMouth: boolean, weaponDef: FirearmWeaponDescription) {
		const muzzleFlashes = isMouth ? pony.ponyState.muzzleFlashesMouth : pony.ponyState.muzzleFlashesBattleSaddle;
		while (true) {
			for (const { type } of weaponDef.bullet.entity) {
				const found = muzzleFlashes.find(e => e.entity.type === type);
				if (!found) {
					// release palette?
					return;
				} else {
					removeItem(muzzleFlashes, found);
				}
			}
		}
	}
	private createGunCasingAnimation(weapon: FirearmWeaponDescription, flipped: boolean, isHeadTurned: boolean, pony: Pony, casing: Casing): Shoot {
		flipped = isHeadTurned ? !flipped : flipped;
		const bullet: Shoot = {
			pony,
			casing: {
				entity: casing.entity,
				trajectory: casing.trajectory,
				lifeTime: weapon.casing!.lifeTime,
				time: 0,
			}
		};
		return bullet;
	}
	private getBarrel(weapon: FirearmWeaponDescription, pony: Pony, isMouth: boolean) {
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
		return point(getXoffset(), pony.y + barrelOffsetY);
	}
	private createCasing(weapon: FirearmWeaponDescription, pony: Point, flipped: boolean, isHeadTurned: boolean, flipWidth: number, offset: Point): Casing | undefined {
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
					this.genHalfCircle(i0x, i0y, radius, trajectory, flipped, degrees, ground);
				} else {
					const percent = 1 - (i / circles);
					const actualRadius = radius * percent;
					const pos = last(trajectory)!;
					const x = flipped ? pos.x - actualRadius : pos.x + actualRadius;
					this.genHalfCircle(x, pos.y, actualRadius, trajectory, flipped, 0, ground);
				}
			}
		const casingEntity = sample(weapon.casing.entity)!;
		const entity = casingEntity(trajectory[0].x, trajectory[0].y);
		if (flipped) {
			entity.state = setFlag(entity.state, EntityState.FacingRight, true);
		}
		addEntity(this.game.__map, entity);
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
	private createFlash(weapon: FirearmWeaponDescription, pony: Pony, isMouth: boolean, laser: number) {
		if (laser) {
			const entity = sample(weapon.bullet.entity)!;
			const bullet = entity(weapon.barrel.x, weapon.barrel.y);
			bullet.pickableX = weapon.bullet.offset ? weapon.bullet.offset.x : 0;
			bullet.pickableY = weapon.bullet.offset ? weapon.bullet.offset.y : 0;

			const bulletEntity: MuzzleFlash = {
				entity: bullet,
				lastTime: performance.now(),
			};
			const muzzleFlashes = isMouth ? pony.ponyState.muzzleFlashesMouth : pony.ponyState.muzzleFlashesBattleSaddle;
			muzzleFlashes.push(bulletEntity);
			if (laser === FiringMode.Laser) {
				setTimeout(() => {
					removeItem(muzzleFlashes, bulletEntity);
				}, weapon.specifications.fireRate);
			}
		}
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
	private genHalfCircle(x: number, y: number, radius: number, points: Point[], reverse = false, offset = 0, ground = 0) {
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
	private async sendShoot(mouth: boolean, weaponDef: FirearmWeaponDescription, firingMode = FiringMode.Safe, value = false): Promise<boolean> {
		if (firingMode === FiringMode.Safe)
			return false;

		if (this._reloading) {
			return false;
		}
		if (this._active && value) {
			return false;
		}

		const data = mouth ? this.game.holdData : this.game.gunData;
		if (firingMode !== FiringMode.Melee && (!data || !data.magazine)) {
			if (weaponDef.sounds && weaponDef.sounds.empty) {
				const emptySound = sample(weaponDef.sounds.empty)!;
				this.game.audioEngine?.playStatic(emptySound);
			}

			return false;
		}

		if (this.game.__socket && this.game.__socket.isConnected) {
			if (!value && (firingMode !== FiringMode.Automatic && firingMode !== FiringMode.Torch)) {
				return true;
			}
			this._active = true;
			const result = await this.game.__socket.server.shoot(mouth, firingMode, value);
			if (result && value) {
				this._active = true;
				if (!hasFlag(AUTOMATIC_MODES, firingMode)) {
					this.clearActiveTimeout();
					this.activeTimeout =  setTimeout(() => {
						this._active = false;
					}, weaponDef.specifications.fireRate);
				}
			} else {
				this._active = false;
			}
			return result;
		}
		return false;
	}
}
