import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { MAX_HEALTH } from '../../../common/constants';
import { FiringMode, ShootType } from '../../../common/interfaces';
import { attachDebugMethod, hasFlag } from '../../../common/utils';

@Component({
	selector: 'player-hud',
	templateUrl: 'player-hud.pug',
	styleUrls: ['player-hud.scss'],
})
export class PlayerHud implements OnInit, OnDestroy {
	private shake = false;
	private shakeTimeout?: NodeJS.Timeout;
	private subscription?: Subscription;
	private _currentHealth = 100;
	readonly firingModes = [
		{name: 'Safe', value: FiringMode.Safe},
		{name: 'Auto', value: FiringMode.Automatic},
		{name: 'Burst', value: FiringMode.Burst},
		{name: 'SingleShot', value: FiringMode.SingleShot},
		{name: 'DoubleShot', value: FiringMode.DoubleShot},
		{name: 'Laser', value: FiringMode.Laser},
		{name: 'Torch', value: FiringMode.Torch},
	];
	constructor(private game: PonyTownGame) {
		attachDebugMethod('playerHud', this);

	}
	ngOnInit() {
		this._currentHealth = (this.game.player && this.game.player.health) || 100;
		this.subscription = this.game.onHealthUpdate.subscribe(value => {
			this.currentHealth = value;
		});
	}
	ngOnDestroy() {
		if (this.subscription) {
			this.subscription.unsubscribe();
		}
	}

	// debugAnimate = () => {
	// 	const decrease = random(4, 20);
	// 	let value = this.health.current - decrease;
	// 	if (value < 0) {
	// 		value = 0;
	// 		setTimeout(() => {
	// 			this.debugAnimate();
	// 			this.currentHealth = 100;
	// 		}, 5000);
	// 		return;
	// 	} else {
	// 		this.currentHealth = value;
	// 	}
	// 	setTimeout(this.debugAnimate, random(1000, 2000));
	// }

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
		return this.game.player && this.game.player.health || 100;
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
			if (!(this.game.selected && window.innerWidth < 800)) {
				marginTop = 25;
			}
		}
		if (marginTop) {
			return { 'margin-top': `${marginTop}px`};
		}
		return {};
	}
	get isHoldingAnyWeapon() {
		this.weaponHandler.correctShootingType();
		return !!(this.heldGun || this.battleSaddleGun);
	}
	get heldGun() {
		return this.weaponHandler.mouthGun;
	}
	get battleSaddleGun() {
		return this.weaponHandler.battleSaddleGun;
	}
	shoot(value: boolean) {
		if (this.weaponHandler.selectedShootType === ShootType.Mouth && this.weaponHandler.mouthFiringMode === FiringMode.Safe)
			return;
		if (this.weaponHandler.selectedShootType === ShootType.BattleSaddle && this.weaponHandler.battleSaddleFiringMode === FiringMode.Safe)
			return;

		this.game.weaponHandler.shootClient(value);
	}
	hasMode(firingMode: FiringMode) {
		const shootType = this.game.weaponHandler.selectedShootType;
		if (shootType === ShootType.None)
			return false;

		const weapon = shootType === ShootType.Mouth ? this.heldGun : this.battleSaddleGun;

		return weapon ? hasFlag(weapon.firingModes, firingMode) : false;
	}


	get weaponHandler() {
		return this.game.weaponHandler;
	}
	modeButtonClass(firingMode: FiringMode) {
		const shootType = this.game.weaponHandler.selectedShootType;
		if (shootType === ShootType.None) {
			return 'mode-button';
		} else if (shootType === ShootType.Mouth && this.weaponHandler.mouthFiringMode === firingMode) {
			return 'mode-button mode-button-selected';
		} else if (shootType === ShootType.BattleSaddle && this.weaponHandler.battleSaddleFiringMode === firingMode) {
			return 'mode-button mode-button-selected';
		}
		return 'mode-button';
	}
	selectFiringMode(firingMode: FiringMode) {
		const shootType = this.game.weaponHandler.selectedShootType;
		if (shootType === ShootType.Mouth) {
			this.weaponHandler.mouthFiringMode = firingMode;
		} else if (shootType === ShootType.BattleSaddle) {
			this.weaponHandler.battleSaddleFiringMode = firingMode;
		}
	}
	getTabClass(mouth: boolean) {
		if (mouth && this.game.weaponHandler.selectedShootType === ShootType.Mouth) {
			return 'mode-button mode-button-selected';
		} else if (!mouth && this.game.weaponHandler.selectedShootType === ShootType.BattleSaddle) {
			return 'mode-button mode-button-selected';
		}
		return 'mode-button';
	}
	setShootType(mouth: boolean) {
		this.game.weaponHandler.selectedShootType = mouth ? ShootType.Mouth : ShootType.BattleSaddle;
	}
	getButtonFiringState() {
		return this.weaponHandler.active ? 'shoot-button shoot-active' : 'shoot-button';
	}
	get ammoStatus() {
		if (this.game.weaponHandler.selectedShootType === ShootType.Mouth) {
			return this.weaponHandler.holdGunAmmoStatus;
		} else if (this.game.weaponHandler.selectedShootType === ShootType.BattleSaddle) {
			return this.weaponHandler.battleSaddleAmmoStatus;
		}
		return undefined;
	}
	get canReload() {
		if (this.weaponHandler.reloading) {
			return false;
		}
		const ammoStatus = this.ammoStatus;
		if (ammoStatus) {
			return ammoStatus.max > 0 && ammoStatus.current < ammoStatus.maxHold;
		}
		return false;
	}
	reload() {
		if (this.canReload) {
			this.weaponHandler.reload();
		}
	}
}
