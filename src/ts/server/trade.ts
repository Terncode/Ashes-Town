import {  Trade, TradeData, TradeIntractableInterface, TradeType } from '../common/interfaces/interfaces';
import { ActiveTrader, IClient, ITradeEvent, ServerMap } from './serverInterfaces';
import { distance, removeItem } from '../common/utils';

import { saySystem } from './chat';
import { TradeDescription } from './tradeItems';
import { addItemToInventoryClient, removeOneFromInventoryByBehind } from './inventoryServerUtils';
import { getInventoryItemByHash } from '../common/inventory';
import { DEFINED_RANDOM_SEED5 } from '../generated/seededRandom';
import { SeededMath } from './seededMath';
import { lItemCannotBeBought, lItemCannotBeSold, lTraderNoLongerExist, lToFarAwayFromTheTrader, lTradeDoesNotExist, lTradeYouDoNotEnoughSpaceInInventory } from './localization/langTrade';
import { lYouDonNotHaveEnoughMoney } from './localization/langMisc';
import { encodeIntractableInterface, INTERACTION_CLOSE } from '../common/encoders/interactableEncoder';
import { useLocale } from '../common/localization';

let tradeId = 0;
export interface TraderMethods {
	trader: ActiveTrader;
	updateTrades: (tradeItems: TradeDescription[], message?: number | string, seededMath?: SeededMath) => void;
}

const traders: ActiveTrader[] = [];

export function createTrade(x: number, y: number, map: ServerMap): TraderMethods {
	const trader: ActiveTrader = {
		id: ++tradeId,
		x,
		y,
		map,
		trades: [],
	};
	traders.push(trader);
	return {
		trader,
		updateTrades: (tradeItems: TradeDescription[], message?: number | string, seededMath?: SeededMath) => updateTradersTrades(trader, tradeItems, message, seededMath),
	};
}

export function removeTrader(trader: ActiveTrader) {
	removeItem(traders, trader);
	trader.id = 0;
	trader.trades = [];
}

export function getDaySeed() {
	const date = new Date();

	date.setMilliseconds(0);
	date.setSeconds(0);
	date.setMinutes(0);
	date.setHours(0);
	return date.getTime();
}

const seededRandomizer = new SeededMath(DEFINED_RANDOM_SEED5);
function updateTradersTrades(trader: ActiveTrader, tradeItems: TradeDescription[], message?: number | string, seededMath?: SeededMath) {
	const math = seededMath || seededRandomizer;
	const trades: Trade[] = [];
	for (let i = 0; i < tradeItems.length; i++) {
		const sellPriceDes = tradeItems[i].sellPrice;
		const buyPriceDes = tradeItems[i].buyPrice;
		const buyPrice = buyPriceDes.min ? math.randomInteger(buyPriceDes.min, buyPriceDes.max) : buyPriceDes.max;
		let sellPrice = Math.round(
			(sellPriceDes.percentage ? buyPrice * sellPriceDes.percentage : sellPriceDes.min ? math.randomInteger(sellPriceDes.min, sellPriceDes.max || 0) : sellPriceDes.max) || 0
		);
		if (sellPrice > buyPrice) {
			sellPrice = buyPrice;
		}
		trades.push({
			type: TradeType.Inventory,
			buyPrice,
			sellPrice,
			id: tradeItems[i].id,
		});
	}
	trader.trades = trades;
	trader.message = message;
}

export function openClientTrade(client: IClient, trader: ActiveTrader) {


	if (client.map !== trader.map || distance(trader, client.pony) > 5) {
		return saySystem(client, client.localization.get(lToFarAwayFromTheTrader));
	}

	let message: string | undefined;
	if (trader.message) {
		message = useLocale(trader.message, client.localization);
	}

	const tradeData: TradeData = {
		id: trader.id,
		trades: trader.trades
	};
	if (message) {
		tradeData.message = message;
	}
	const interactableData: TradeIntractableInterface = {
		type: 'trade',
		data: tradeData
	};

	client.interactableInterface(encodeIntractableInterface(interactableData));
}

export async function trade(client: IClient, tradeID: number, id: number, price: number, sell: boolean) {
	if (client.isSwitchingMap || client.frozen) {
		return;
	}

	const trader =  traders.find(t => t.id === tradeID);
	if (!trader) {
		client.interactableInterface(INTERACTION_CLOSE);
		return saySystem(client, client.localization.get(lTraderNoLongerExist));
	}

	const maxDistance = 7;
	const tooFar = client.map !== trader.map || distance(client.pony, trader) > maxDistance;
	if (tooFar) {
		client.interactableInterface(INTERACTION_CLOSE);
		return saySystem(client, client.localization.get(lToFarAwayFromTheTrader));
	}

	const trade = trader.trades.find(t => t.id === id);
	if (!trade) {
		openClientTrade(client, trader);
		return saySystem(client, client.localization.get(lTradeDoesNotExist));
	}
	const caps = client.money.get();
	if (sell) {
		if (trade.sellPrice === 0) {
			return saySystem(client, client.localization.get(lItemCannotBeSold));
		} else if (trade.sellPrice !== price) {
			openClientTrade(client, trader);
		} else {
			if (trader.onTrade) {
				const event = new TradeEvent(trade, client, sell);
				trader.onTrade(event);
				if (event.preventedDefault) {
					return;
				}
			}

			if (trade.type === TradeType.Inventory) {
				const createItem = getInventoryItemByHash(trade.id)!;
				const removed = removeOneFromInventoryByBehind(client, createItem.id);
				if (removed) {
					client.inventory.sync();
					const newCapsValue = client.money.get() + trade.sellPrice;
					client.money.set(newCapsValue);
					client.reporter.systemLog(`Sold item "${createItem.id}" for ${trade.sellPrice}. Caps ${caps} -> ${newCapsValue}`);
				}
			} else if (!trader.onTrade) {
				client.reporter.error(new Error, 'Custom trade was not handled!');
			} else {
				const newCapsValue = client.money.get() + trade.sellPrice;
				client.money.set(newCapsValue);
				client.reporter.systemLog(`Custom sell trade "${trade.id}" sold for ${trade.sellPrice}. Caps ${caps} -> ${newCapsValue}`);
			}
		}
	} else {
		if (trade.buyPrice === 0) {
			return saySystem(client, client.localization.get(lItemCannotBeBought));
		} else if (trade.buyPrice !== price) {
			openClientTrade(client, trader);
		} else {
			if (trade.buyPrice > caps) {
				return saySystem(client, client.localization.get(lYouDonNotHaveEnoughMoney));
			}
			if (trader.onTrade) {
				const event = new TradeEvent(trade, client, sell);
				trader.onTrade(event);
				if (event.preventedDefault) {
					return;
				}
			}
			if (trade.type === TradeType.Inventory) {
				const createItem = getInventoryItemByHash(trade.id);
				if (!createItem) {
					throw new Error(`Item ${trade.id} does not exist!`);
				}
				const item = createItem(1);
				const added = addItemToInventoryClient(client, item);
				if (!added) {
					saySystem(client, client.localization.get(lTradeYouDoNotEnoughSpaceInInventory));
				} else {
					client.inventory.sync();
					const newCapsValue = client.money.get() - trade.buyPrice;
					client.money.set(newCapsValue);
					client.reporter.systemLog(`Bought item "${item.id}" for ${trade.buyPrice}. Caps ${caps} -> ${newCapsValue}`);
				}
			} else if (!trader.onTrade) {
				client.reporter.error(new Error, 'Custom trade was not handled!');
			} else {
				const newCapsValue = client.money.get() - trade.buyPrice;
				client.money.set(newCapsValue);
				client.reporter.systemLog(`Custom buy trade "${trade.id}" for ${trade.buyPrice}. Caps ${caps} -> ${newCapsValue}`);
			}
		}
	}
}

class TradeEvent implements ITradeEvent {
	private prevented = false;
	constructor(public trade: Trade, public client: IClient, private _sell: boolean) {}

	preventDefault() {
		this.prevented = true;
	}
	get preventedDefault() {
		return this.prevented;
	}
	get sell() {
		return this._sell;
	}
}
