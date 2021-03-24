import { Component, OnInit, OnDestroy, ViewChild, TemplateRef } from '@angular/core';
import { debounce } from 'lodash';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { SECOND } from '../../../common/constants';
import { TradeData } from '../../../common/interfaces';

@Component({
	selector: 'trade-box',
	templateUrl: 'trade-box.pug',
})
export class TradeBox implements OnInit, OnDestroy {
	modalRef?: BsModalRef;
	private lastOpened = 0;
	private openModelDelay = debounce((tradeItemsData: TradeData) => {
		this.openModal(tradeItemsData);
	}, SECOND);
	@ViewChild('tradeModal', { static: true }) tradeModal!: TemplateRef<any>;
	private subscription?: Subscription;
	constructor(
		private modalService: BsModalService,
		private game: PonyTownGame,
	) {
	}
	ngOnInit() {
		this.subscription = this.game.onTradeInterface.subscribe(tradeItemsData => {
			if (!tradeItemsData) {
				this.hide();
				return;
			}

			const now = Date.now();
			if (this.lastOpened + SECOND  < now) {
				this.openModal(tradeItemsData);
				this.lastOpened = now;
			} else {
				this.openModelDelay(tradeItemsData);
			}
		});
	}
	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
	}
	hide() {
		if (this.modalRef) {
			this.modalRef.hide();
		}
		this.modalRef = undefined;
	}
	openModal(tradeItemsData: TradeData) {
		this.hide();
		this.modalRef = this.modalService.show(this.tradeModal, { ignoreBackdropClick: true, initialState: tradeItemsData });
	}
}
