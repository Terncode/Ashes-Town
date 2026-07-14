import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { definedLocalization } from '../../../client/gameUtils';
import { lSecondShort } from '../../../client/localization/langApp';
import * as lang from '../../../client/localization/langCommon';
import { AFK_DEAD_TIMEOUT, RESPAWN_TIME } from '../../../common/constants';
import { DeathScreen as IDeathScreen } from '../../../common/interfaces/interfaces';

@Component({
	selector: 'death-screen',
	templateUrl: 'death-screen.pug',
	styleUrls: ['death-screen.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class DeathScreen implements OnInit, OnDestroy {
	private details?: IDeathScreen;
	private deathSubscription?: Subscription;
	private kickTimeout = 0;
	private buttonEnable = 0;
	lang = lang;
	constructor(private game: PonyTownGame) {}
	ngOnInit(): void {
		this.deathSubscription = this.game.onDeath.subscribe((details) => {
			this.details = details;
			if (details) {
				this.kickTimeout = Date.now();
				this.buttonEnable = Date.now();
			}
		});
	}
	ngOnDestroy(): void {
		if (this.deathSubscription) {
			this.deathSubscription.unsubscribe();
		}
	}
	get render() {
		return this.details;
	}
	get deathMessage() {
		return this.details?.message || '';
	}
	get canRespawn() {
		return Date.now() - this.buttonEnable > RESPAWN_TIME;
	}
	get respawnTime() {
		const res = RESPAWN_TIME - (Date.now() - this.buttonEnable);
		if (res <= 0) return '';
		return ` (${Math.round(res / 1000)}${this.getLang(lSecondShort)})`;
	}
	get quitTimer() {
		const res = AFK_DEAD_TIMEOUT - (Date.now() - this.kickTimeout);
		if (res <= 0) return '';
		return ` (${Math.round(res / 1000)}${this.getLang(lSecondShort)})`;
	}

	async respawn() {
		const socket = this.game.__socket;
		if (socket && socket.isConnected) {
			const res = await socket.server.respawn();
			if (res) {
				this.game.triggerDeadScreen();
			}
		}
	}
	quit() {
		return this.game.send(server => server.leave());
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
