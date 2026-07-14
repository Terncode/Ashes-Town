import { Component, NgZone, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { PonyObject, Action } from '../../../common/interfaces/interfaces';
import { Dropdown } from '../directives/dropdown';
import { faClock, faExchangeAlt } from '../../../client/icons';
import { toPalette } from '../../../common/ponyInfo';
import { Model } from '../../services/model';
// import { SWAP_TIMEOUT, SECOND } from '../../../common/constants';
import * as lang from '../../../client/localization/langCommon';
import { definedLocalization } from '../../../client/gameUtils';
import { mockPaletteManager } from '../../../common/paletteManager';

@Component({
	selector: 'swap-box',
	templateUrl: 'swap-box.pug',
	styleUrls: ['swap-box.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class SwapBox {
	readonly lang = lang;
	readonly swapIcon = faExchangeAlt;
	readonly timerIcon = faClock;
	previewInfo: any;
	@ViewChild('dropdown', { static: true }) dropdown!: Dropdown;
	timeout = false;
	constructor(private game: PonyTownGame, private zone: NgZone, private model: Model) {
	}
	toggleSwapDropdown() {
		this.zone.run(() => setTimeout(() => { }, 10));
	}
	swapPony(pony: PonyObject) {
		this.game.send(server => server.actionParam(Action.SwapCharacter, pony.id));
		setTimeout(() => {
			this.dropdown && this.dropdown.close();
			pony.lastUsed = (new Date()).toISOString();
			this.model.sortPonies();
		});

		// if (!this.timeout) {
		// 	this.timeout = true;
		// 	setTimeout(() => this.timeout = false, SWAP_TIMEOUT + SECOND);
		// }
	}
	preview(pony: PonyObject | undefined) {
		const info = pony && pony.__ponyInfo;
		this.previewInfo = info && toPalette(info, mockPaletteManager);
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
