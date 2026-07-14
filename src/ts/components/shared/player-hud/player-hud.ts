import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { MAX_HEALTH } from '../../../common/constants';
import { weaponDefIterator } from '../../../common/weapons/weaponCommon';
import { FiringMode, ShootType, FirearmWeaponDescription } from '../../../common/interfaces/interfaces';
import { attachDebugMethod, hasFlag } from '../../../common/utils';


let maxAccuracy = 0;
let maxDamage = 0;
let maxFireRate = 0;
let maxForce = 0;
let maxMagAmmo = 0;
let maxReloadTime = 0;

weaponDefIterator((weaponDescription: FirearmWeaponDescription) => {
	const max = (...args: any[]) => Math.max(...args.filter(n => typeof n === 'number' && !isNaN(n)));
	maxAccuracy = max(maxAccuracy,	weaponDescription.specifications.accuracy);
	maxDamage = max(maxDamage,	weaponDescription.specifications.damage);
	maxFireRate = max(maxFireRate,	weaponDescription.specifications.fireRate);
	maxForce = max(maxForce,	weaponDescription.specifications.force);
	maxMagAmmo = max(maxMagAmmo,	weaponDescription.specifications.magAmmo);
	maxReloadTime = max(maxReloadTime,	weaponDescription.specifications.reloadTime);
});

interface SpecShow {
	name: string;
	value: number;
	max: number;
	percentage: number;
}

@Component({
	selector: 'player-hud',
	templateUrl: 'player-hud.pug',
	styleUrls: ['player-hud.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class PlayerHud implements OnInit, OnDestroy {
	private shake = false;
	private shakeTimeout?: NodeJS.Timeout;
	private subscription?: Subscription;
	private _currentHealth = 100;
	showDetails = false;
	readonly firingModes = [
		{name: 'Safe', value: FiringMode.Safe},
		{name: 'Auto', value: FiringMode.Automatic},
		{name: 'Burst', value: FiringMode.Burst},
		{name: 'SingleShot', value: FiringMode.SingleShot},
		{name: 'DoubleShot', value: FiringMode.DoubleShot},
		{name: 'Laser', value: FiringMode.Laser},
		{name: 'Torch', value: FiringMode.Torch},
		{name: 'Melee', value: FiringMode.Melee},
	];
	constructor(private game: PonyTownGame) {
		attachDebugMethod('playerHud', this);

	}
	ngOnInit() {
		this._currentHealth = this.currentHealth;
		this.subscription = this.game.onHealthUpdate.subscribe(value => {
			this.currentHealth = value[0] ?? value;
		});
	}
	ngOnDestroy() {
		if (this.subscription) {
			this.subscription.unsubscribe();
		}
	}

	get maxHealth() {
		return MAX_HEALTH;
	}
	set currentHealth(value: number) {
		const isEqual = this._currentHealth === value;
		this._currentHealth = value;
		if (this.shakeTimeout) {
			clearTimeout(this.shakeTimeout);
		}

		if (!isEqual) {
			this.shake = true;
			this.shakeTimeout = setTimeout(() => {
				this.shake = false;
			}, 100);
		}

	}
	get currentHealth() {
		const h = this.game.__player?.healthBar?.health;
		return h === undefined ? 100 : h || 0;
	}
	get percentageHealth() {
		return this.currentHealth / this.maxHealth;
	}
	get barStyle() {
		const r = Math.round(255 - this.percentageHealth * 255);
		const g = Math.round(this.percentageHealth * 255);

		const style: any =  {
			width: `${this.percentageHealth * 100}%`,
			background: `rgb(${r}, ${g}, 64)`,
		};

		if (this.currentHealth !== 100) {
			style['border-right'] = `1px solid black`;
		}

		return style;
	}
	get testClass() {
		return this.percentageHealth < 0.1 || this.shake ? 'shake' : '';
	}
	get mainStyle() {
		let marginTop = 0;
		if (this.game.settings.browser.showStats) {
			if (!(this.game.__selected && window.innerWidth < 800)) {
				marginTop = 25;
			}
		}
		if (marginTop) {
			return { 'margin-top': `${marginTop}px`};
		}
		return {};
	}
	get isHoldingAnyWeapon() {
		this.weaponHandler?.correctShootingType();
		return !!(this.heldGun || this.battleSaddleGun);
	}
	get heldGun() {
		return this.weaponHandler?.mouthWeapon;
	}
	get battleSaddleGun() {
		return this.weaponHandler?.battleSaddleWeapon;
	}
	shoot(value: boolean) {
		const wh = this.weaponHandler;
		if (!wh) return;
		if (wh.selectedShootType === ShootType.Mouth && wh.mouthFiringMode === FiringMode.Safe)
			return;
		if (wh.selectedShootType === ShootType.BattleSaddle && wh.battleSaddleFiringMode === FiringMode.Safe)
			return;

		this.game.weaponHandler?.shootClient(value);
	}
	hasMode(firingMode: FiringMode) {
		const wh = this.weaponHandler;
		if (!wh) return false;
		const shootType = wh.selectedShootType;
		if (shootType === ShootType.None)
			return false;

		const weapon = shootType === ShootType.Mouth ? this.heldGun : this.battleSaddleGun;
		if (weapon) {
			if (weapon.firingModes === FiringMode.Melee) {
				if (firingMode === FiringMode.Melee) {
					return true;
				} else {
					return false;
				}
			}
			return hasFlag(weapon.firingModes, firingMode);
		}
		return false;
	}
	get weaponHandler() {
		return this.game.weaponHandler;
	}
	get renderReload() {
		return this.weaponHandler?.firingMode !== FiringMode.Melee;
	}
	modeButtonClass(firingMode: FiringMode) {
		const wh = this.weaponHandler;
		if (!wh) return 'mode-button';
		return wh.firingMode === firingMode ? 'mode-button mode-button-selected' : 'mode-button';
	}
	selectFiringMode(firingMode: FiringMode) {
		const wh = this.weaponHandler;
		if (!wh) return;
		if (!wh.reloading) {
			const shootType = wh.selectedShootType;
			if (shootType === ShootType.Mouth) {
				wh.mouthFiringMode = firingMode;
			} else if (shootType === ShootType.BattleSaddle) {
				wh.battleSaddleFiringMode = firingMode;
			}
		}
	}
	getTabClass(mouth: boolean) {
		const wh = this.weaponHandler;
		if (!wh) return 'mode-button';
		if (mouth && wh.selectedShootType === ShootType.Mouth) {
			return 'mode-button mode-button-selected';
		} else if (!mouth && wh.selectedShootType === ShootType.BattleSaddle) {
			return 'mode-button mode-button-selected';
		}
		return 'mode-button';
	}
	setShootType(mouth: boolean) {
		this.game.weaponHandler!.selectedShootType = mouth ? ShootType.Mouth : ShootType.BattleSaddle;
	}
	getButtonFiringState() {
		const wh = this.weaponHandler;
		if (!wh) return 'shoot-button';
		return wh.active ? 'shoot-button shoot-active' : 'shoot-button';
	}
	get ammoStatus() {
		const wh = this.weaponHandler;
		if (!wh) return undefined;
		if (wh.selectedShootType === ShootType.Mouth) {
			return wh.holdGunAmmoStatus;
		} else if (wh.selectedShootType === ShootType.BattleSaddle) {
			return wh.battleSaddleAmmoStatus;
		}
		return undefined;
	}
	get canReload() {
		const wh = this.weaponHandler;
		if (!wh) return false;
		if (wh.reloading) {
			return false;
		}
		const ammoStatus = this.ammoStatus;
		if (ammoStatus) {
			return ammoStatus.max > 0 && ammoStatus.current < ammoStatus.maxHold;
		}
		return false;
	}
	get reloadingProgress() {
		const wh = this.weaponHandler;
		if (!wh) return '';
		const reloading = wh.reloadingProgress;
		if (reloading) {
			return `width: ${wh.reloadingProgress * 100}%`;
		}
		return '';
	}
	reload() {
		const wh = this.weaponHandler;
		if (wh && this.canReload) {
			wh.reload();
		}
	}
	private cache = new Map<FirearmWeaponDescription, SpecShow[]>();
	get specs(): SpecShow[] {
		const wh = this.weaponHandler;
		if (!wh) return [];
		let weaponDef: FirearmWeaponDescription | undefined;
		if (wh.selectedShootType === ShootType.Mouth) {
			weaponDef = this.heldGun;
		} else if (wh.selectedShootType === ShootType.BattleSaddle) {
			weaponDef = this.battleSaddleGun;
		}
		if (weaponDef) {
			const c = this.cache.get(weaponDef);
			if (c) {
				return c;
			}
			const specs = weaponDef.specifications;
			const cache: SpecShow[] = [
				{ name: 'Accuracy',    value: specs.accuracy,   max: maxAccuracy, 	percentage: specs.accuracy / maxAccuracy 		},
				{ name: 'Damage',      value: specs.damage,     max: maxDamage, 	percentage: specs.damage / maxDamage 			},
				{ name: 'Fire rate',   value: specs.fireRate,   max: maxFireRate, 	percentage: specs.fireRate / maxFireRate 		},
				{ name: 'Push force',  value: specs.force,      max: maxForce, 		percentage: specs.force / maxForce 				},
				{ name: 'Ammo',        value: specs.magAmmo,    max: maxMagAmmo, 	percentage: specs.magAmmo / maxMagAmmo 			},
				{ name: 'Reload time', value: specs.reloadTime, max: maxReloadTime, percentage: specs.reloadTime / maxReloadTime 	},
			];
			this.cache.set(weaponDef, cache);
		}
		return [];
	}
	getFill(spec: SpecShow) {
		return `width: ${isNaN(spec.percentage) ? 0 : spec.percentage * 100}%`;
	}
}
