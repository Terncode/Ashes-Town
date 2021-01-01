import { Component, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { TradeItemsData, TradeItem } from '../../../common/interfaces';
import { BsModalService } from 'ngx-bootstrap/modal';
import { createHtmlNodes, removeAllNodes, element, textNode } from '../../../client/htmlUtils';

@Component({
	selector: 'trade-modal',
	styleUrls: ['trade-modal.scss'],
	templateUrl: 'trade-modal.pug',
})
export class TradeModal implements OnInit, OnDestroy {

	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	@ViewChild('caps', { static: true }) caps!: ElementRef<HTMLHeadElement>;
	@ViewChild('buyButton', { static: true }) buyButton!: ElementRef<HTMLHeadElement>;
	@ViewChild('sellButton', { static: true }) sellButton!: ElementRef<HTMLHeadElement>;
	@ViewChild('tradeItems', { static: true }) tradeItemsList!: ElementRef<HTMLDivElement>;
	public selected?: TradeItem;
	public error = '';
	public tradeItemsData: TradeItemsData = { tradeItems: [], caps: 0 };
	private subscription?: Subscription;
	constructor(private game: PonyTownGame, public modalService: BsModalService) { }
	ngOnInit() {
		this.tradeItemsData = this.modalService.config.initialState as TradeItemsData;
		this.subscription = this.game.onLeft.subscribe(() => this.close.emit());
		this.selectFirstAvailableTrade();

		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
	}

	generateList() {
		const nodes = element('div', 'trade-modal', createHtmlNodes(`${this.tradeItemsData.caps}🍀 `, 2));
		removeAllNodes(this.capsText);
		this.capsText.appendChild(nodes);

		removeAllNodes(this.sellBtn);
		removeAllNodes(this.buyBtn);

		const buttonEmojiSize = 2;

		const buyText = this.selected ? `Buy (-${this.selected.buyPrice}🍀)` : 'Buy';
		this.buyBtn.appendChild(element('div', `trade-modal`, createHtmlNodes(buyText, buttonEmojiSize)));

		const sellText = this.selected ? `Sell (+${this.selected.sellPrice}🍀)` : 'Sell';
		this.sellBtn.appendChild(element('div', `trade-modal`, createHtmlNodes(sellText, buttonEmojiSize)));


		removeAllNodes(this.tradeList);
		for (const tradeItem of this.tradeItemsData.tradeItems) {
			const tradeButton = this.generateButton(tradeItem);
			this.tradeList.appendChild(tradeButton);
		}
	}
	generateButton(tradeItem: TradeItem) {
		const canTrade = this.canTrade(tradeItem);
		const haveText = tradeItem.have !== undefined ? textNode(`(have: ${tradeItem.have})`) : undefined;
		const selected = tradeItem === this.selected ? 'trade-selected ' : '';

		const buttonElements: (HTMLElement | Text)[] = [
			element('div', 'd-flex align-items-center', [
				element('b', undefined, createHtmlNodes(tradeItem.name, 2)),
				element('span', 'text-muted-t ml-1', createHtmlNodes(`(${tradeItem.buyPrice}🍀)`, 1.5)),
			])
		];
		if (haveText) {
			buttonElements.push(haveText);
		}

		return element('div', `trade-modal list-group-item ${selected}${canTrade ? 'can-trade' : 'cannot-trade'}`, [
			element('div', 'd-flex justify-content-between', buttonElements)
		], undefined, { click: () => this.selectItem(tradeItem) });
	}
	canTrade(tradeItem: TradeItem) {
		return this.tradeItemsData.caps >= tradeItem.buyPrice || tradeItem.have;
	}
	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
		this.notify.emit();
	}
	getColor(tradeItem: TradeItem) {
		return tradeItem.buyPrice > this.tradeItemsData.caps ? 'cannot-trade' : 'can-trade';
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
	get sellBtn() {
		return this.sellButton.nativeElement;
	}
	get buyBtn() {
		return this.buyButton.nativeElement;
	}
	get canBuy() {
		if (!this.selected) return false;
		return this.tradeItemsData.caps >= this.selected.buyPrice;
	}
	get canSell() {
		if (!this.selected) return false;
		return this.selected.have;
	}
	get isSellPriceZero() {
		return this.selected && this.selected.sellPrice <= 0 ? true : false;
	}
	get isBuyPriceZero() {
		return this.selected && this.selected.buyPrice <= 0 ? true : false;
	}
	get buyClass() {
		return this.canBuy && !this.isBuyPriceZero ? 'btn-can-trade' : 'btn-cannot-trade';
	}
	get sellClass() {
		return this.canSell && !this.isSellPriceZero ? 'btn-can-trade' : 'btn-cannot-trade';
	}
	selectFirstAvailableTrade() {
		for (const trade of this.tradeItemsData.tradeItems) {
			if (this.canTrade(trade)) {
				return this.selectItem(trade);
			}
		}
		this.selected = undefined;
		this.generateList();
	}
	selectItem (tradeItem: TradeItem) {
		if (!this.canTrade(tradeItem)) return;
		this.selected = tradeItem;
		this.generateList();
	}
	buy() {
		if (!this.selected) return;
		const tradeItem = this.selected;

		if (this.tradeItemsData.caps >= tradeItem.buyPrice) {
			this.trade(tradeItem, false);
		}
	}
	sell() {
		if (!this.selected) return;
		const tradeItem = this.selected;

		if (tradeItem.have) {
			this.trade(tradeItem, true);
		}
	}
	trade(tradeItem: TradeItem, sell: boolean) {
		if ((!this.game.socket || !this.game.socket.isConnected)) {
			return this.close.emit();
		}
		this.game.send(async server => {
			try {
				const result = await server.tradeItem(tradeItem.id, sell);
				this.error = '';
				this.game.money = this.tradeItemsData.caps = result.caps;
				if (result.tradeItem && result.tradeItem.have !== undefined) {
					const foundItem = this.tradeItemsData.tradeItems.find(i => i.id === tradeItem.id);
					if (foundItem) {
						foundItem.have = result.tradeItem.have;
						if (!this.canTrade(foundItem)) {
							this.selectFirstAvailableTrade();
						} else {
							this.generateList();
						}
					}
				}
			} catch (error) {
				DEVELOPMENT && console.error(error);
				this.error = 'Trade failed';
			}
		});
	}
}
