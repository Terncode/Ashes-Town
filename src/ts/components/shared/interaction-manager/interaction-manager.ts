import { Component, OnInit, OnDestroy, ViewChild, TemplateRef, ChangeDetectionStrategy } from '@angular/core';
import { debounce } from 'lodash';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { SECOND } from '../../../common/constants';
import { IntractableInterface } from '../../../common/interfaces/interfaces';
import { attachDebugMethod } from '../../../common/utils';

type ModalsRef = {
	[key in IntractableInterface['type']]: BsModalRef | undefined;
};

type ModalsKeyRef = {
	[key in IntractableInterface['type']]: () => TemplateRef<any>;
};

@Component({
	selector: 'interaction-manager',
	templateUrl: 'interaction-manager.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class InteractionManager implements OnInit, OnDestroy {
	@ViewChild('tradeModal', { static: true }) tradeModal!: TemplateRef<any>;
	@ViewChild('userTradeModal', { static: true }) playerTradeModal!: TemplateRef<any>;
	@ViewChild('warpModal', { static: true }) warpModal!: TemplateRef<any>;
	@ViewChild('pickableModal', { static: true }) pickableModel!: TemplateRef<any>;
	private readonly OPEN_DELAY = SECOND * 2.5;
	private modals: ModalsRef = {
		pickable: undefined,
		trade: undefined,
		warp: undefined,
		playerTrade: undefined,
	};
	private modalMap: ModalsKeyRef = {
		pickable: () => this.pickableModel,
		trade: () => this.tradeModal,
		warp: () => this.warpModal,
		playerTrade: () => this.playerTradeModal,
	};
	private lastOpened = 0;
	private subscriptions: Subscription[] = [];
	private disableWalker = () => true;

	constructor(
		private modalService: BsModalService,
		private game: PonyTownGame,
	) {
		attachDebugMethod('interaction-manager', this);
	}
	ngOnInit() {
		this.subscriptions.push(this.game.onInterface.subscribe(interactionData => {
			if (!interactionData) {
				this.hide();
				return;
			}
			const ref = this.modalMap[interactionData.type];
			const modal = this.modals[interactionData.type];
			if (!modal) {
				this.openModel(() => {
					if (!this.modals[interactionData.type]) {
						this.game.input.addWalkDisabler(this.disableWalker);
						const keyboard = interactionData.type !== 'playerTrade';
						this.modals[interactionData.type] = this.modalService.show(ref(), {
							ignoreBackdropClick: true,
							initialState: interactionData.data,
							keyboard
						});
					}
				});
			}

		}));
		this.subscriptions.push(this.modalService.onHide.subscribe(() => {
			this.game.input.removeWalkDisabler(this.disableWalker);
		}));
	}
	ngOnDestroy() {
		this.openModelDelay.cancel();
		this.hide();
		for (const sub of this.subscriptions) {
			sub.unsubscribe();
		}
	}
	hide() {
		for (const key of Object.keys(this.modals)) {
			const type = key as IntractableInterface['type'];
			if (this.modals[type]) {
				this.modals[type]!.hide();
				this.modals[type] = undefined;
			}
		}
		this.game.input.removeWalkDisabler(this.disableWalker);
	}
	openModel(fn: () => void) {
		const now = Date.now();
		this.hide();
		if (this.lastOpened + this.OPEN_DELAY < now) {
			fn();
			this.lastOpened = now;
		} else {
			this.openModelDelay(fn);
		}
	}
	private openModelDelay = debounce((fn: () => void) => {
		fn();
		this.lastOpened = Date.now();
	}, this.OPEN_DELAY);
}
