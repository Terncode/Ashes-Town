import { random, sample } from 'lodash';
import { isEntityColliding } from '../common/collision';
import { SECOND } from '../common/constants';
import { createAnEntity, poof } from '../common/entities';
import { hasHeadTurned, isFacingRight, isFlying, isLyingState, isSittingState } from '../common/entityUtils';
import { Casing, Entity, FiringMode, HoldingGunState, InventoryItem, MuzzleFlash, Point, Pony, Shoot, ShootDes, ShootType, WeaponDescription } from '../common/interfaces';
import { point, removeItem, last, clamp, hasFlag } from '../common/utils';
import { addEntity, removeEntity } from '../common/worldMap';
import { PonyTownGame } from './game';
import { battleSaddleWeapons, holdWeapons } from '../common/gunsDefinitions';
import { vibrate } from './vibrate';
import { savePlayerPosition } from './sec';

export class WeaponHandler {
	private bullets: Shoot[] = [];
	private ponyRestoreGun = new Map<Pony, HoldingGunState>();
	private _mouthFiringMode = FiringMode.Safe;
	private _battleSaddleFiringMode=  FiringMode.Safe;
	private _selectedShootType= ShootType.None; 
	private _active = false;

	constructor(private game: PonyTownGame) {}

	resetActiveStatus() {
		this._active = false;
	}

	shoot(pony: Pony, shootDes: ShootDes) {
		const isMouth = shootDes.shootType === ShootType.Mouth;
		const weapon = isMouth ? holdWeapons[shootDes.type] : battleSaddleWeapons[shootDes.type] ;
	
		if (!weapon) {
			DEVELOPMENT && console.warn(`Missing gun definition for entity type ${shootDes.type}` +
										`on ${isMouth ? 'mouth' : 'battle saddle'}`);
			return;
		}
	
		if (shootDes.laserType === -1) {
			this.removeLaserMuzzleFlashes(pony, isMouth, weapon);
			return;
		}

		const map = this.game.map;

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
			if (this.game.player === pony) {
				savePlayerPosition();
			}
		}
	
		if (this.game.player === pony) {
			vibrate(this.game, clamp(weapon.specifications.force * 20, 2, 100));
		}

		if (isMouth) {
			pony.ponyState.headX = clamp(pony.ponyState.headX + (weapon.specifications.force), 0, 3);
		}

		if (weapon.shootingGun) {
			let holding = pony.ponyState.holding;
			const entity = createAnEntity(weapon.shootingGun, 0, 0, 0, {}, pony.paletteManager, this.game);
			const timeout = setTimeout(() => {
				const holdingThing = this.ponyRestoreGun.get(pony);
				if (holdingThing) {
					pony.ponyState.holding = holdingThing.holding;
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

		const barrel = this.getBarrel(weapon, pony, isMouth);
		//const bullet = createBullet(weapon, map, barrel, flipped, isHeadTurned);

		const casing = this.createCasing(weapon, pony, flipped, isHeadTurned, flipWidth, offset);
		this.createFlash(weapon, pony, isMouth, shootDes.laserType);

		if (shootDes.damage && shootDes.damage <= 0) {
			const breakEntity = poof(barrel.x, barrel.y); // TODO: replace with something else
			addEntity(map, breakEntity);
			setTimeout(() => {
				removeEntity(map, breakEntity);
			}, 1000);
		}

		if(casing) {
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
					removeEntity(this.game.map, shootEntity.entity);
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
					if (isEntityColliding(shoot.casing.entity.x, shoot.casing.entity.y, this.game.map, false)) { // TODO: Rename isPonyColliding function
						removeEntity(this.game.map, shoot.casing.entity);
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
		const player = this.game.player;
		if (!player)
			return false;

		const actualHold = this.ponyRestoreGun.has(player) ? this.ponyRestoreGun.get(player)!.holding : player.hold;
		if (!actualHold)
			return false;
		const def = holdWeapons[actualHold.type];
		if (!def)
			return false;
		const mag = this.game.inventory.items.find(e => e && e.id === def.magazine.id);

		if (!mag)
			return false;

		return this.sendShoot(mag, true, this.mouthFiringMode, pressedDown);
	}
	async shootBattleSaddle(pressedDown: boolean): Promise<boolean> {
		const player = this.game.player;
		if (!player)
			return false;

		const actualHold = player.gun;
		if (!actualHold)
			return false;

		const def = battleSaddleWeapons[actualHold.type];
		if (!def)
			return false;

		const mag = this.game.inventory.items.find(e => e && e.id === def.magazine.id);
		if (!mag)
			return false;

		return this.sendShoot(mag, false, this.battleSaddleFiringMode, pressedDown);
	}
	correctShootingType() {
		const gun = this.mouthGun || this.battleSaddleGun;
		if (!gun) {
			this.selectedShootType = ShootType.None
		} else if(this.selectedShootType === ShootType.None) {
			if (this.mouthGun) {
				this.selectedShootType = ShootType.Mouth;
			} else if (this.battleSaddleGun) {
				this.game.weaponHandler.selectedShootType = ShootType.BattleSaddle;
			}
		}
	}

	get battleSaddleGun() {
		return !this.game.player || !this.game.player.gun ? undefined : battleSaddleWeapons[this.game.player.gun.type]
	}
	get mouthGun() {
		return !this.game.player || !this.game.player.hold ? undefined : holdWeapons[this.game.player.hold.type]
	}
	get selectedShootType(): ShootType {
		if (this._selectedShootType === ShootType.Mouth && this.mouthGun) {
			return ShootType.Mouth;
		} else if (this._selectedShootType === ShootType.BattleSaddle && this.battleSaddleGun) {
			return ShootType.BattleSaddle;
		} else if (this.mouthGun) {
			this._selectedShootType = ShootType.Mouth;
		} else if(this.battleSaddleFiringMode) {
			this._selectedShootType = ShootType.BattleSaddle;
		} else {
			this._selectedShootType = ShootType.None;
		}
		return this._selectedShootType;
	}
	set selectedShootType(value: ShootType) {
		if (this.mouthGun && value === ShootType.Mouth) {
			this._selectedShootType = value;
		} else if (this.battleSaddleGun && value === ShootType.BattleSaddle) {
			this._selectedShootType = value;
		} else {
			this._selectedShootType = ShootType.None;
		}
	}

	private getFiringMode(mouth: boolean) {
		const gun = mouth ? this.mouthGun : this.battleSaddleGun;
		const mode = mouth ? this._mouthFiringMode : this._battleSaddleFiringMode
		if (gun) {
			if (hasFlag(gun.firingModes, mode)) {
				return mode;
			} else {
				if (mouth) {
					this._battleSaddleFiringMode = FiringMode.Safe;
				} else {
					this._mouthFiringMode = FiringMode.Safe;
				}
			}
		}
		return FiringMode.Safe;
	}
	setFiringMode(mouth: boolean, firingMode: FiringMode) {
		const gun = mouth ? this.mouthGun : this.battleSaddleGun;
		if (gun) {
			if (hasFlag(gun.firingModes, firingMode)) {
				if (mouth) {
					this._mouthFiringMode = firingMode;
				} else {
					this._battleSaddleFiringMode = firingMode;
				}
				return;
			}
		}
		if (mouth) {
			this._mouthFiringMode = FiringMode.Safe;
		} else {
			this._battleSaddleFiringMode = FiringMode.Safe;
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
	private removeLaserMuzzleFlashes(pony:Pony, isMouth: boolean, weaponDef: WeaponDescription) {
		const muzzleFlashes = isMouth ? pony.ponyState.muzzleFlashesMouth : pony.ponyState.muzzleFlashesBattleSaddle;
		while(true) {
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

	private createGunCasingAnimation(weapon: WeaponDescription, flipped: boolean, isHeadTurned: boolean, pony: Pony, casing: Casing): Shoot {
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
	private getBarrel(weapon: WeaponDescription, pony: Pony, isMouth: boolean) {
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
	private createCasing(weapon: WeaponDescription, pony: Point, flipped: boolean, isHeadTurned: boolean, flipWidth: number, offset: Point): Casing | undefined {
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
			const pos = this.getXandYFromDegrees(degrees + 180, radius);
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
			const casingEntity = flipped ? sample(weapon.casing.entity)!.mirrored : sample(weapon.casing.entity)!;
			const entity = casingEntity(trajectory[0].x, trajectory[0].y);
			addEntity(this.game.map, entity);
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
	private createFlash(weapon: WeaponDescription, pony: Pony, isMouth: boolean, laser: number) {
		if (laser) {
			const entity =sample(weapon.bullet.entity)!;
			const bullet = entity(weapon.barrel.x, weapon.barrel.y);
			bullet.pickableX = weapon.bullet.offset ? weapon.bullet.offset.x : 0;
			bullet.pickableY = weapon.bullet.offset ? weapon.bullet.offset.y : 0;

			const bulletEntity: MuzzleFlash = {
				entity: bullet,
				lastTime: performance.now(),
			};
			const muzzleFlashes = isMouth ? pony.ponyState.muzzleFlashesMouth : pony.ponyState.muzzleFlashesBattleSaddle;
			muzzleFlashes.push(bulletEntity);
			if(laser === FiringMode.Laser) {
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
	private getXandYFromDegrees(degrees: number, radius: number) {
		const radians = degrees * (Math.PI / 180);
		const x = Math.cos(radians) * radius;
		const y = Math.sin(radians) * radius;
		return point(x, y);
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
			const pos = this.getXandYFromDegrees(i + half, radius);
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
	private async sendShoot(magazine: InventoryItem, mouth: boolean, firingMode = FiringMode.Safe, value = false): Promise<boolean> {
		if (firingMode === FiringMode.Safe)
			return false;

		if (this._active && value) {
			return false
		}

		const magIndex = this.game.inventory.items.indexOf(magazine);
		if (magIndex === -1)
			return false;

		if (!this.game.socket)
			return false;

		if (this.game.socket && this.game.socket.isConnected) {
			if(!value && (firingMode !== FiringMode.Automatic && firingMode !== FiringMode.Torch)) {
				return true;
			}

			if (value) {
				this._active = true;
			}
			const result = await this.game.socket.server.shoot(magIndex, mouth, firingMode, value);
			if (value) {
				this._active = false;
			}
			return result;
		}
		return false;
	}
}
