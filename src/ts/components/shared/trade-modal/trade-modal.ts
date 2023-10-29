import { Component, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { DetailedTrade, EntityButtonAction, IntractableInterfaceType, ItemButtonAction,  ToyButtonAction,  TradeData, TradeType } from '../../../common/interfaces/interfaces';
import { canAddItemToInventory, countItemsInInventoryByHash, getInventoryItemByHash, getInventorySlotsCount } from '../../../common/inventory';
import * as lang from '../../../client/localization/langTradeModal';
import { definedLocalization } from '../../../client/gameUtils';
import { entityButtonAction, getItemButton, toyButtonAction } from '../../../client/buttonActions';
import { symGameSocket } from '../../../common/symbols';
import { encodeTradeHash } from '../../../common/encoders/userInteractable';
import { toys } from '../../../common/toys';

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
	private haveCache = new Map<number, number>();
	private canAdd = new Map<number, boolean>();
	selected?: DetailedTrade;
	error = '';
	tradeData: TradeData = { trades: [], id: -1 };
	private fullInv: boolean | undefined;
	private subscriptions: Subscription[] = [];

	constructor(private game: PonyTownGame, public modalService: BsModalService) { }
	ngOnInit() {
		this.tradeData = (this.modalService.config as ModalOptions<TradeData>).initialState as TradeData;
		this.subscriptions.push(this.game.onInterface.subscribe(data => {
			if (data && data.type === 'trade') {
				this.tradeData = data.data;
				this.clearCache();
				//this.selectFirstAvailableTrade();
			}
		}));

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
		return this.canBuyTrade(trade) || this.canSellTrade(trade);
	}
	ngOnDestroy() {
		for (const sub of this.subscriptions) {
			sub.unsubscribe();
		}
		this.game.onInterface.next(undefined);
		this.notify.emit();
	}
	getColor(trade: DetailedTrade) {
		return this.canTrade(trade) ? 'can-trade' : 'cannot-trade';
	}
	tradeClass(trade: DetailedTrade) {
		return this.selected === trade ? 'trade-selected' : this.getColor(trade);
	}
	have(trade: DetailedTrade) {
		if (trade.type === TradeType.Inventory) {
			const c = this.haveCache.get(trade.id);
			if (c === undefined) {
				const count = countItemsInInventoryByHash(trade.id, this.game.inventory);
				this.haveCache.set(trade.id, count);
				return count;
			} else {
				return c;
			}
		}
		return trade.have || 0;
	}
	get tradeMessage() {
		return this.tradeData.message || 'Trade';
	}
	canBuyTrade(trade: DetailedTrade) {
		if (!trade.buyPrice)
			return false;

		if (this.game.money < trade.buyPrice) {
			return false;
		}
		if (this.isInventoryTrade(trade)) {
			const exist = this.canAdd.get(trade.id);
			if (exist === undefined) {
				const emptySpace = this.game.inventory.items.filter(i => !i).length;
				if (emptySpace) {
					this.canAdd.set(trade.id, true);
					return true;
				}
				const item = getInventoryItemByHash(trade.id)!;
				const value = canAddItemToInventory(item(1)!, this.game.inventory, getInventorySlotsCount(this.game.model.supporter));
				this.canAdd.set(trade.id, value);
			}
			return exist;
		}

		return this.money >= trade.buyPrice;
	}
	canSellTrade(trade: DetailedTrade) {
		return !!this.have(trade);
	}
	isInventoryFull() {
		if (this.fullInv !== undefined) {
			return this.fullInv;
		}

		if (this.fullInv === undefined) {
			for (const trade of this.tradeData.trades) {
				if (this.isInventoryTrade(trade)) {
					const emptySpace = this.game.inventory.items.filter(i => !i).length;
					if (emptySpace) {
						this.fullInv = false;
						return false;
					}
					const item = getInventoryItemByHash(trade.id)!;
					const value = canAddItemToInventory(item(1)!, this.game.inventory, getInventorySlotsCount(this.game.model.supporter));

					const result = value || this.canSellTrade(trade);
					if (result) {
						this.fullInv = false;
						return false;
					}
				} else {
					this.fullInv = false;
					return false;
				}
			}
		}
		this.fullInv = true;
		return true;
	}
	get canBuy() {
		if (!this.selected) return false;
		return this.canBuyTrade(this.selected);
	}
	get canSell() {
		if (!this.selected) return false;
		return this.canSellTrade(this.selected);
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
	selectItem(trade: DetailedTrade) {
		if (!this.canTrade(trade)) return;
		this.selected = trade;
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
		if ((!this.game[symGameSocket] || !this.game[symGameSocket]!.isConnected)) {
			return this.close.emit();
		}
		try {
			const price = (sell ? trade.sellPrice : trade.buyPrice) || 0;
			await this.game[symGameSocket]!.server.interactInterface(IntractableInterfaceType.Trade, this.tradeData.id, trade.id, encodeTradeHash(price, sell));
			this.haveCache.clear();
			this.canAdd.clear();
			if (this.selected && !this.canTrade(this.selected)) {
				this.selectFirstAvailableTrade();
			}
		} catch (error) {
			DEVELOPMENT && console.error(error);
			this.error = 'Trade failed';
		}
	}
	getInvButton(trade: DetailedTrade): ItemButtonAction {
		const inv = getInventoryItemByHash(trade.id)!;
		return getItemButton(inv(1));
	}
	getName(trade: DetailedTrade) {
		if (this.isInventoryTrade(trade)) {
			const item = getInventoryItemByHash(trade.id);
			if (!item)
				return 'Unknown';
			return definedLocalization.get(item.displayedName!);
		}
		if (trade.type === TradeType.Toy) {
			const toyId = trade.id - 1;
			const toy = toys[toyId];
			let textName = 'Unknown toy';
			if (toy) {
				textName = definedLocalization.get(toy.localized) || 'Unknown toy';
			}
			return `(${trade.id}) ${textName}`;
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
		this.fullInv = undefined;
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

