import { Component, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { BsModalService } from 'ngx-bootstrap/modal';
import { WarpData, WarpPoint } from '../../../common/interfaces';
import { definedLocalization } from '../../../client/gameUtils';
import * as lang from '../../../client/localizationStrings/langTradeModal';

@Component({
	selector: 'warp-modal',
	styleUrls: ['warp-modal.scss'],
	templateUrl: 'warp-modal.pug',
})
export class WarpModal implements OnInit, OnDestroy {
	readonly lang = lang;
	warpData?:WarpData;
	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	private subscriptions: Subscription[] = [];

	constructor(private game: PonyTownGame, public modalService: BsModalService) { }
	ngOnInit() {
		this.warpData = this.modalService.config.initialState as WarpData;
		this.subscriptions.push(this.game.onLeft.subscribe(() => this.close.emit()));
		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
	}

	ngOnDestroy() {
		for (const sub of this.subscriptions) {
			sub.unsubscribe();
		}
		this.notify.emit();
	}
	// getLang(index: number) {
	// 	return definedLocalization.get(index);
	// }
	async action(warp: WarpPoint) {
		if ((!this.game.socket || !this.game.socket.isConnected)) {
			return this.close.emit();
		}
		try {
			await this.game.socket.server.interactInterface('warp', this.warpData!.id, warp.id.toString());
		} catch (error) {
			DEVELOPMENT && console.error(error);

		}
		this.close.emit();
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}

