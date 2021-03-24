import { Component, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { BsModalService } from 'ngx-bootstrap/modal';
import { DetailedTrade, EntityButtonAction, ItemButtonAction,  ToyButtonAction,  TradeData, TradeType } from '../../../common/interfaces';
import { canAddItemToInventory, countItemInInventory, getInventoryItemById } from '../../../common/inventory';
import * as lang from '../../../client/localizationStrings/langTradeModal';
import { definedLocalization } from '../../../client/gameUtils';
import { entityButtonAction, getItemButton, toyButtonAction } from '../../../client/buttonActions';

@Component({
	selector: 'trade-modal',
	styleUrls: ['trade-modal.scss'],
	templateUrl: 'trade-modal.pug',
})
export class TradeModal implements OnInit, OnDestroy {
	readonly lang = lang;
	readonly moneyEmoji = '🍀';
	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	@ViewChild('list', { static: true }) list!: ElementRef<HTMLDivElement>;
	private haveCache = new Map<string, number>();
	private canAdd = new Map<string, boolean>();
	selected?: DetailedTrade;
	error = '';
	tradeData: TradeData = { trades: [], id: -1 };
	private subscriptions: Subscription[] = [];
	constructor(private game: PonyTownGame, public modalService: BsModalService) { }
	ngOnInit() {
		this.tradeData = this.modalService.config.initialState as TradeData;
		const hasInventoryItem = !!this.tradeData.trades.find(t => this.isInventoryTrade(t));
		if (hasInventoryItem) {
			this.game.onToggleBars.next({relative: false, number: 1});
		}
		//console.log(this.tradeData.trades[0].type)
		this.subscriptions.push(this.game.onLeft.subscribe(() => this.close.emit()));
		this.subscriptions.push(this.game.onInventoryUpdate.subscribe(() => {
			this.clearCache();
		}));
		this.selectFirstAvailableTrade();

		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
	}
	canTrade(trade: DetailedTrade) {
		const ok = trade.buyPrice && trade.buyPrice < this.game.money;
		const ok2 = trade.sellPrice && this.have(trade);
		return ok || ok2;
	}
	ngOnDestroy() {
		for (const sub of this.subscriptions) {
			sub.unsubscribe();
		}
		this.notify.emit();
	}
	getColor(tradeItem: DetailedTrade) {
		if (!tradeItem.buyPrice) return 'cannot-trade';
		return tradeItem.buyPrice > this.money ? 'cannot-trade' : 'can-trade';
	}
	tradeClass(trade: DetailedTrade) {
		return this.selected === trade ? 'trade-selected' : this.getColor(trade);
	}
	have(trade: DetailedTrade) {
		if (trade.type === TradeType.Inventory) {
			const c = this.haveCache.get(trade.id);
			if (c === undefined) {
				const count = countItemInInventory(trade.id, this.game.inventory);
				this.haveCache.set(trade.id, count);
			} else {
				return c;
			}
		}
		return trade.have || 0;
	}
	get tradeMessage() {
		return this.tradeData.message || 'Trade';
	}
	get canBuy() {
		if (!this.selected || !this.selected.buyPrice) return false;
		if (this.game.money < this.selected.buyPrice) {
			return false;
		}
		if (this.isInventoryTrade(this.selected)) {
			const exist = this.canAdd.get(this.selected.id);
			if (exist === undefined) {
				const emptySpace = this.game.inventory.items.filter(i => !i).length;
				if (emptySpace) {
					this.canAdd.set(this.selected.id, true);
					return true;
				}
				const item = getInventoryItemById(this.selected.id)!;
				const value = canAddItemToInventory(item(1)!, this.game.inventory);
				this.canAdd.set(this.selected.id, value);
			}
			return exist;
		}

		return this.money >= this.selected.buyPrice;
	}
	get canSell() {
		if (!this.selected) return false;
		if (this.isInventoryTrade(this.selected)) {
			return !!this.have(this.selected);
		}

		if (!this.selected.sellPrice)
			return false;
		return !!this.have(this.selected);
	}
	get isSellPriceZero() {
		return this.selected && (this.selected.sellPrice || 0) <= 0 ? true : false;
	}
	get isBuyPriceZero() {
		return this.selected && (this.selected.buyPrice || 0) <= 0 ? true : false;
	}
	get buyClass() {
		return this.canBuy && !this.isBuyPriceZero ? 'btn-can-trade' : 'btn-cannot-trade';
	}
	get sellClass() {
		return this.canSell && !this.isSellPriceZero ? 'btn-can-trade' : 'btn-cannot-trade';
	}
	selectFirstAvailableTrade() {
		for (const trade of this.tradeData.trades) {
			if (this.canTrade(trade)) {
				return this.selectItem(trade);
			}
		}
		this.selected = undefined;
	}
	selectItem (tradeItem: DetailedTrade) {
		if (!this.canTrade(tradeItem)) return;
		this.selected = tradeItem;
	}
	buy() {
		if (!this.selected) return;
		if (this.canBuy) {
			this.trade(this.selected, false);
		}
	}
	sell() {
		if (!this.selected) return;

		if (this.canSell) {
			this.trade(this.selected, true);
		}
	}
	async trade(trade: DetailedTrade, sell: boolean) {
		if ((!this.game.socket || !this.game.socket.isConnected)) {
			return this.close.emit();
		}
		try {
			const price = (sell ? trade.sellPrice : trade.buyPrice) || 0;
			await this.game.socket.server.tradeItem({
				tradeId: this.tradeData.id,
				id: trade.id,
				price,
				sell
			});
				this.haveCache.clear();
				this.canAdd.clear();
			} catch (error) {
				DEVELOPMENT && console.error(error);
				this.error = 'Trade failed';
			}
	}
	getInvButton(trade: DetailedTrade): ItemButtonAction {
		const inv = getInventoryItemById(trade.id)!;
		return getItemButton(inv(1));
	}
	getName(trade: DetailedTrade) {
		if (this.isInventoryTrade(trade)) {
			const item = getInventoryItemById(trade.id);
			if (!item)
				return 'Unknown';
			return definedLocalization.get(item.displayedName!);
		}
		return trade.name || 'Unknown';
	}
	getToyButton(trade: DetailedTrade): ToyButtonAction {
		return toyButtonAction(trade.name!, trade.entity!);
	}
	getEntityButton(trade: DetailedTrade): EntityButtonAction {
		return entityButtonAction(trade.entity!, trade.name);
	}
	isInventoryTrade(trade: DetailedTrade) {
		return trade.type === TradeType.Inventory;
	}
	isToyTrade(trade: DetailedTrade) {
		return trade.type === TradeType.Toy;
	}
	clearCache() {
		this.canAdd.clear();
		this.haveCache.clear();
	}
	get selectedBuyPrice() {
		return this.selected ? this.selected.buyPrice : 0;
	}
	get selectedSellPrice() {
		return this.selected ? this.selected.sellPrice : 0;
	}
	get money() {
		return this.game.money;
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}

