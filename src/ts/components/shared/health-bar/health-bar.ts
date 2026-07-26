import { Component, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { MAX_HEALTH, SECOND } from '../../../common/constants';
import { SettingsService } from '../../services/settingsService';

@Component({
	selector: 'health-bar',
	templateUrl: 'health-bar.pug',
	styleUrls: ['health-bar.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class HealthBar implements OnDestroy {
	private subscription: Subscription;
	private timeout?: NodeJS.Timeout;
	private shakeActive = false;
	lastUpdated = Date.now();
	private SHOW_TIME = SECOND * 15;

	constructor(public game: PonyTownGame, private browser: SettingsService) {
		this.subscription = game.onHealthUpdate.subscribe((health) => {
			const [oldHealth, newHealth] = health;
			this.lastUpdated = Date.now();
			if (oldHealth > newHealth) {
				this.shakeActive = true;
				this.clearTimeout();
				this.timeout = setTimeout(() => {
					this.shakeActive = false;
				}, 500);
			}
		});

	}
	ngOnDestroy() {
		this.subscription.unsubscribe();
		this.clearTimeout();
	}
	get shake() {
		return (this.currentHealth < 10 && this.currentHealth > 0 || this.shakeActive) ? 'shake' : 'none';
	}
	private clearTimeout() {
		if (this.timeout) {
			clearTimeout(this.timeout);
			this.timeout = undefined;
		}
	}

	get render() {
		return !this.game.editor.active && this.game.drawHealthBars && this.game.__player;
	}

	get mainStyle() {
		let marginTop = 0;
		if (this.game.settings.browser.showStats) {
			if (!(this.game.__selected && window.innerWidth < 800)) {
				marginTop = 25;
			}
		}
		if (marginTop) {
			return { 'margin-top': `${marginTop}px`, ...this.style};
		}
		return this.style;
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
	get currentHealth() {
		return (this.game.__player && this.game.__player.healthBar && this.game.__player.healthBar.health) ?? MAX_HEALTH;
	}
	get maxHealth() {
		return (this.game.__player && this.game.__player.maxHealth) ?? MAX_HEALTH;
	}
	get healthText() {
		if (this.currentHealth === 0) {
			return 'XcX';
		}
		return `${this.currentHealth} / ${this.maxHealth}`;
	}
	get style() {
		if (!(this.game.__socket && this.game.__socket!.isConnected)) {
			return { opacity: 0 };
		}
		if (this.lastUpdated + this.SHOW_TIME > Date.now()) {
			return { opacity: 1 };
		}
		if (this.browser.browser.hideHud) {
			return { opacity: 0 };
		}

		return { opacity: 1 };
	}

}
