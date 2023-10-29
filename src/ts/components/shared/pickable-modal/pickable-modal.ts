import { Component, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { IntractableInterfaceType, ItemPickableData } from '../../../common/interfaces/interfaces';
import * as lang from '../../../client/localization/langTradeModal';
import { definedLocalization } from '../../../client/gameUtils';
import { attachDebugMethod } from '../../../common/utils';
import { getLocalizedEntityName } from '../../../common/entityNamers';
import { symGameSocket } from '../../../common/symbols';

@Component({
	selector: 'pickable-modal',
	styleUrls: ['pickable-modal.scss'],
	templateUrl: 'pickable-modal.pug',
})
export class PickableModal implements OnInit, OnDestroy {
	readonly lang = lang;
	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	@ViewChild('list', { static: true }) list!: ElementRef<HTMLDivElement>;
	itemPickableData: ItemPickableData = { items: [], id: -1 };
	private subscriptions: Subscription[] = [];
	private disableWalker = () => true;

	constructor(private game: PonyTownGame, public modalService: BsModalService) { }
	ngOnInit() {
		attachDebugMethod('PickableModal', this);
		this.itemPickableData = (this.modalService.config as ModalOptions<ItemPickableData>).initialState as ItemPickableData;
		this.subscriptions.push(this.game.onLeft.subscribe(() => this.close.emit()));


		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
		this.game.input.addWalkDisabler(this.disableWalker);
	}
	ngOnDestroy() {
		this.game.input.removeWalkDisabler(this.disableWalker);
		for (const sub of this.subscriptions) {
			sub.unsubscribe();
		}
		this.game.onInterface.next(undefined);
		this.notify.emit();
	}
	getEntityName(entity: number) {
		return getLocalizedEntityName(entity, definedLocalization);
	}
	async itemClick(item: number) {
		if (this.game[symGameSocket]) {
			try {
				await this.game[symGameSocket]!.server.interactInterface(IntractableInterfaceType.Pickable, this.itemPickableData.id, item);
			} catch (error) {
				if (DEVELOPMENT) {
					console.error(error);
				}
			}
		}
		this.close.emit();
	}

	get message() {
		return this.itemPickableData.message || '';
	}

	getLang(index: number) {
		return definedLocalization.get(index);
	}
}

