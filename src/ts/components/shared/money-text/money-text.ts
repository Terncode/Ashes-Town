import { Component, ElementRef, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { SECOND } from '../../../common/constants';
import { createHtmlNodes, removeAllNodes, element } from '../../../client/htmlUtils';
import { Subscription } from 'rxjs';
import { SettingsService } from '../../../components/services/settingsService';
import { symGameSocket } from '../../../common/symbols';
@Component({
	selector: 'money-text',
	templateUrl: 'money-text.pug',
	styleUrls: ['money-text.scss'],
})
export class MoneyText implements OnInit, OnDestroy {
	@ViewChild('moneyEmoji', { static: true }) moneyText!: ElementRef<HTMLHeadElement>;
	private SHOW_TIME = SECOND * 5;
	private onJoin?: Subscription;
	private onMoney?: Subscription;
	private lastUpdated = Date.now();

	constructor(public game: PonyTownGame, private browser: SettingsService) {
	}
	updateText() {
		removeAllNodes(this.element);
		this.element.appendChild(element('div', undefined, createHtmlNodes(`🍀`, 2)));
	}
	ngOnInit() {
		this.onJoin = this.game.onJoined.subscribe(() => this.updateText());
		this.onMoney = this.game.onMoneyUpdate.subscribe(() => this.lastUpdated = Date.now());
	}
	ngOnDestroy() {
		this.onJoin!.unsubscribe();
		this.onMoney!.unsubscribe();
	}
	get element() {
		return this.moneyText.nativeElement;
	}
	get style() {
		if (!(this.game[symGameSocket] && this.game[symGameSocket]!.isConnected)) {
			return { opacity: 0 };
		}
		if (this.lastUpdated + this.SHOW_TIME > Date.now()) {
			return { opacity: 1 };
		}
		if (this.browser.browser.hideHud) {
			return { opacity: 0 };
		}

		return { opacity: 0.5 };
	}
}
