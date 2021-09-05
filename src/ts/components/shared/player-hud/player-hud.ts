import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { MAX_HEALTH } from '../../../common/constants';
import { attachDebugMethod } from '../../../common/utils';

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
}
