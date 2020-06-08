import { Component, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { TradeItemsData, TradeItem } from '../../../common/interfaces';
import { BsModalService } from 'ngx-bootstrap/modal';
import { createHtmlNodes, removeAllNodes, element, textNode } from '../../../client/htmlUtils';

@Component({
	selector: 'trade-modal',
	templateUrl: 'trade-modal.pug',
})
export class TradeModal implements OnInit, OnDestroy {

	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	@ViewChild('caps', { static: true }) caps!: ElementRef<HTMLHeadElement>;
	@ViewChild('tradeItems', { static: true }) tradeItemsList!: ElementRef<HTMLDivElement>;
	public error = '';
	public tradeItemsData: TradeItemsData = { tradeItems: [], caps: 0 };
	private subscription?: Subscription;
	constructor(private game: PonyTownGame, public modalService: BsModalService) { }
	ngOnInit() {
		this.tradeItemsData = this.modalService.config.initialState as TradeItemsData;
		this.subscription = this.game.onLeft.subscribe(() => this.close.emit());
		this.generateList();

		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
	}

	generateList() {
		const nodes = element('div', 'trade-modal', createHtmlNodes(`${this.tradeItemsData.caps}🍀 `, 2));
		removeAllNodes(this.capsText);
		this.capsText.appendChild(nodes);

		removeAllNodes(this.tradeList);
		for (const tradeItem of this.tradeItemsData.tradeItems) {
			const tradeButton = this.generateButton(tradeItem);
			this.tradeList.appendChild(tradeButton);
		}
	}

	generateButton(tradeItem: TradeItem) {
		const canTrade = this.tradeItemsData.caps >= tradeItem.price;
		const haveText = tradeItem.have !== undefined ? textNode(`(have: ${tradeItem.have})`) : undefined;

		const buttonElements: (HTMLElement | Text)[] = [
			element('div', 'd-flex align-items-center', [
				element('b', undefined, createHtmlNodes(this.getName(tradeItem), 2)),
				element('span', 'text-muted-t ml-1', createHtmlNodes(`(${tradeItem.price}🍀)`, 1.5)),
			])
		];
		if (haveText) {
			buttonElements.push(haveText);
		}

		return element('div', `trade-modal list-group-item ${canTrade ? 'can-trade' : 'cannot-trade'}`, [
			element('div', 'd-flex justify-content-between', buttonElements)
		], undefined, canTrade ? { click: () => this.buy(tradeItem) } : undefined);
	}

	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
		this.notify.emit();
	}
	getColor(tradeItem: TradeItem) {
		return tradeItem.price > this.tradeItemsData.caps ? 'cannot-trade' : 'can-trade';
	}
	getName(tradeItem: TradeItem) {
		return tradeItem.amount === 1 ? tradeItem.name : `${tradeItem.name} ${tradeItem.amount}x`;
	}
	get tradeMessage() {
		return this.tradeItemsData.message || 'Trade';
	}

	get capsText() {
		return this.caps.nativeElement;
	}

	get tradeList() {
		return this.tradeItemsList.nativeElement;
	}


	buy(tradeItem: TradeItem) {
		if ((!this.game.socket || !this.game.socket.isConnected)) {
			return this.close.emit();
		}

		if (this.tradeItemsData.caps >= tradeItem.price) {
			this.game.send(async server => {
				try {
					const result = await server.tradeItem(tradeItem.id);
					this.error = '';
					if (result.tradeItem && result.tradeItem.have) {
						const foundItem = this.tradeItemsData.tradeItems.find(i => i.id === tradeItem.id);
						if (foundItem) {
							foundItem.have = result.tradeItem.have;
						}
					}
					this.tradeItemsData.caps = result.caps;
					this.generateList();
				} catch (error) {
					DEVELOPMENT && console.error(error);
					this.error = 'Trade failed';
				}
			});
		}
	}
}
