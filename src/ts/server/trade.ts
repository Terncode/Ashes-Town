import {  Trade, TradeData, TradeIntractableInterface, TradeType } from '../common/interfaces';
import { ActiveTrader, IClient, ITradeEvent } from './serverInterfaces';
import { distance } from '../common/utils';

import { saySystem } from './chat';
import { TradeDescription } from './tradeItems';
import { addItemToInventoryClient, removeOneFromInventoryByBehind } from './inventoryServerUtils';
import { getInventoryItemById } from '../common/inventory';
import { DEFINED_RANDOM_SEED5 } from '../generated/seededRandom';
import { SeededMath } from './seededMath';
import { DefinedLocalization } from '../common/localization';

let tradeId = 0;
export interface TraderMethods {
	trade: ActiveTrader;
	updateTrades: (tradeItems: TradeDescription[], message?: number | string) => void;
}

const traders: ActiveTrader[] = [];

export function createTrade(x: number, y: number) {
	const trader: ActiveTrader = {
		id: ++tradeId,
		x,
		y,
		trades: [],
	};
	traders.push(trader);
	return {
		trader,
		updateTrades: (tradeItems: TradeDescription[], message?: number | string, seededMath?: SeededMath) => updateTradersTrades(trader, tradeItems, message, seededMath),
	};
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

const notExisting = DefinedLocalization.define({
	default: 'Trader no longer exist',
	ru : 'Торговца более не существует'
});
const tooFarAway = DefinedLocalization.define({
	default: 'You are too far away from trader',
	ru : 'Вы находитесь слишком далеко от торговца'
});
const tradeDoesNotExist = DefinedLocalization.define({
	default: 'Trade does not exist anymore',
	ru : 'Список товаров был обновлён'
});
const itemCannotBeSold = DefinedLocalization.define({
	default: 'You cannot sell this item',
	ru : 'Вы не можете продать данный предмет'
});
const itemCannotBeBought = DefinedLocalization.define({
	default: 'You cannot buy this item',
	ru : 'Вы не можете купить данный предмет'
});
const notEnoughCaps = DefinedLocalization.define({
	default: 'You don\'t have enough caps',
	ru : 'У вас недостаточно крышек'
});
// const doesNotHaveItem = DefinedLocalization.define({
// 	default: 'You don\'t have this item',
// 	ru : 'У вас нет этого предмета'
// });

export function openClientTrade(client: IClient, trader: ActiveTrader) {
	let message: string | undefined;
	if (trader.message) {
		if (typeof trader.message === 'number') {
			message = client.localization.get(trader.message);
		} else if (typeof trader.message === 'string') {
			message = trader.message;
		}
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

	client.interactableInterface(interactableData);
}

export async function trade(client: IClient, tradeID: number, id: string, price: number, sell: boolean) {
	if (client.isSwitchingMap || client.frozen) {
		return;
	}

	const trader =  traders.find(t => t.id === tradeID);
	if (!trader) {
		client.interactableInterface(undefined);
		return saySystem(client, client.localization.get(notExisting));
	}

	const maxDistance = 7;
	const tooFar = distance(client.pony, trader) > maxDistance;
	if (tooFar) {
		client.interactableInterface(undefined);
		return saySystem(client, client.localization.get(tooFarAway));
	}

	const trade = trader.trades.find(t => t.id === id);
	if (!trade) {
		openClientTrade(client, trader);
		return saySystem(client, client.localization.get(tradeDoesNotExist));
	}
	const caps = client.money.get();
	if (sell) {
		if (trade.sellPrice === 0) {
			return saySystem(client, client.localization.get(itemCannotBeSold));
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
				const removed = removeOneFromInventoryByBehind(client, trade.id);
				if (removed) {
					client.inventory.sync();
					const newCapsValue = client.money.get() + trade.sellPrice;
					client.money.set(newCapsValue);
					client.reporter.systemLog(`Sold item "${trade.id}" for ${trade.sellPrice}. Caps ${caps} -> ${newCapsValue}`);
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
			return saySystem(client, client.localization.get(itemCannotBeBought));
		} else if (trade.buyPrice !== price) {
			openClientTrade(client, trader);
		} else {
			if (trade.buyPrice > caps) {
				return saySystem(client, client.localization.get(notEnoughCaps));
			}
			if (trader.onTrade) {
				const event = new TradeEvent(trade, client, sell);
				trader.onTrade(event);
				if (event.preventedDefault) {
					return;
				}
			}
			if (trade.type === TradeType.Inventory) {
				const createItem = getInventoryItemById(trade.id);
				if (!createItem) {
					throw new Error(`Item ${trade.id} does not exist!`);
				}
				const item = createItem(1);
				const added = addItemToInventoryClient(client, item);
				if (added) {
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
