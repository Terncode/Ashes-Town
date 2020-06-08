import { Component, OnInit, OnDestroy, ViewChild, TemplateRef } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { TradeItemsData } from '../../../common/interfaces';

@Component({
	selector: 'trade-box',
	templateUrl: 'trade-box.pug',
})
export class TradeBox implements OnInit, OnDestroy {
	modalRef?: BsModalRef;
	@ViewChild('tradeModal', { static: true }) tradeModal!: TemplateRef<any>;
	private subscription?: Subscription;
	constructor(
		private modalService: BsModalService,
		private game: PonyTownGame,
	) {
	}
	ngOnInit() {
		this.subscription = this.game.onTradeInterface.subscribe(tradeItemsData => {
			this.openModal(tradeItemsData);
		});
	}
	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
	}
	openModal(tradeItemsData: TradeItemsData) {
		this.modalRef = this.modalService.show(this.tradeModal, { ignoreBackdropClick: true, initialState: tradeItemsData });
	}
}
