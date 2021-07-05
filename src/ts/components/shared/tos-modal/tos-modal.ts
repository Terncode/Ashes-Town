
import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { definedLocalization } from '../../../client/gameUtils';
import * as lang from '../../../client/localizationStrings/langSettingsBox';
import { TOSDate } from '../../../common/constants';

@Component({
	selector: 'tos-modal',
	templateUrl: 'tos-modal.pug',
	styleUrls: ['tos-modal.scss'],
})
export class TOSModal implements OnInit, OnDestroy {
	readonly lang = lang;
	@Output() notify = new EventEmitter();
	@Output() close = new EventEmitter();

	agreed = false;

	constructor(
		private game: PonyTownGame,
	) {}
	ngOnInit() {


		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
	}
	ngOnDestroy() {
		this.notify.emit();
	}
	accept() {
		this.game.settings.account.tos = TOSDate;
		this.game.settings.saveAccountSettings(this.game.settings.account);
		this.close.emit();
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
