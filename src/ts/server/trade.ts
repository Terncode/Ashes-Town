import {  Trade, TradeData, TradeType } from '../common/interfaces';
import { ActiveTrader, IClient, ITradeEvent } from './serverInterfaces';
import { distance } from '../common/utils';
//import { updateAccountState } from './accountUtils';
import { saySystem } from './chat';
//import { holdItem, unholdItem } from './playerUtils';

//import { IAccount } from './db';
//import { AccountState } from '../common/adminInterfaces';
import { TradeDescription } from './tradeItems';
import { random } from 'lodash';
import { definedLocalization } from '../client/gameUtils';
import { getCapsCounter, getCapsCounterClient, setCapsCounterClient } from './serverUtils';
import { addItemToInventoryClient, removeOneFromInventoryByBehind } from './inventoryServerUtils';
import { getInventoryItemById } from '../common/inventory';

// // NOTE: Do not uncomment anything form TRADE_ITEMS unless you
// // know what you are doing because it will how counters are updated.
// export const TRADE_ITEMS: Readonly<ServerTradeItems> = {
// 	// Shop NPC
// 	confettiGun: { id: 'confetti-gun', name: '🎉 Confetti Gun', buyPrice: 1, sellPrice: 0, counterType: 'confetti', entityType: entities.confettiGun.type, emoji: '🎉' },
// 	gift: { id: 'gift-2', name: '🎁 Gift', buyPrice: 5, sellPrice: 0, counterType: 'gifts', entityType: entities.gift2.type, emoji: '🎁' },
// 	mintals: { id: 'candy1', name: '🍬 Mint-Als', buyPrice: 15, sellPrice: 1, counterType: 'mintals', entityType: entities.candy1.type, emoji: '🍬' },

// 	// Bar NPC
// 	water: { id: 'water', name: '🚰 Purified Water', buyPrice: 7, sellPrice: 3, counterType: 'water', entityType: entities.waterInv.type, emoji: '🚰'  },
// 	beer1: { id: 'bottle1', name: '🍺 Beer', buyPrice: 5, sellPrice: 2, counterType: 'beer1', entityType: entities.bottle1Inv.type, emoji: '🍺'  },
// 	whiskey: { id: 'whiskey1', name: '🥃 Whiskey', buyPrice: 15, sellPrice: 6, counterType: 'whiskey', entityType: entities.whiskey1Inv.type, emoji: '🥃'  },
// 	vodka: { id: 'vodka1', name: '🍶 Vodka', buyPrice: 15, sellPrice: 6, counterType: 'vodka', entityType: entities.vodka1Inv.type, emoji: '🍶'  },
// 	evergrain: { id: 'evergrain1', name: '⚗️ Evergrain', buyPrice: 25, sellPrice: 10, counterType: 'evergrain', entityType: entities.evergrain1Inv.type, emoji: '⚗️'  },
// };

// export function convertToClientTrade(serverTradeItem: ServerTradeItem, have: number): TradeItem {
// 	const tradeItem: TradeItem = {
// 		id: serverTradeItem.id,
// 		buyPrice: serverTradeItem.buyPrice,
// 		name: serverTradeItem.name,
// 		sellPrice: serverTradeItem.sellPrice,
// 	};
// 	if (have !== undefined) {
// 		tradeItem.have = have;
// 	}
// 	return tradeItem;
// }

// export function trade(itemId: string, client: IClient, sell: boolean) {
// 	let item: ServerTradeItem | undefined;
// 	for (const [, ti] of Object.entries(TRADE_ITEMS)) {
// 		if (ti.id === itemId) {
// 			item = ti;
// 			break;
// 		}
// 	}
// 	const account = client.account;
// 	const pony = client.pony;

// 	const notEnoughCaps = () => {
// 		saySystem(client, `I don't have enough caps for this...`);
// 	};

// 	const doesNotHaveItem = () => {
// 		saySystem(client, `I don't have this item...`);
// 	};
// 	const generateBuyMessage = (ti: TradeItem, capsLeft: number, otherMessage: string) => {
// 		const caps = ti.buyPrice === 1 ? 'cap' : 'caps';
// 		return `Bought ${ti.name} for ${ti.buyPrice} ${caps}\n 🍀 Caps left: ${capsLeft} | ${otherMessage}`;
// 	};
// 	const generateSellMessage = (ti: TradeItem, capsLeft: number, otherMessage: string) => {
// 		const caps = ti.buyPrice === 1 ? 'cap' : 'caps';
// 		return `Sold ${ti.name} for ${ti.sellPrice} ${caps}\n 🍀 Caps have: ${capsLeft} | ${otherMessage}`;
// 	};
// 	if (!item) {
// 		throw new Error(`Trade item was not found (${itemId})`);
// 	}
// 	if (sell && item.sellPrice <= 0) {
// 		saySystem(client, `They are not accepting any trades for ${item.emoji} right now`);
// 		return { caps: getStateCounter(account, 'caps') };
// 	}
// 	if (!sell && item.buyPrice <= 0) {
// 		saySystem(client, `They don't have any ${item.emoji} right now`);
// 		return { caps: getStateCounter(account, 'caps') };
// 	}

// 	const emoji = item.emoji ? `${item.emoji} ` : '';

// 	let traded = sell ? reverseTradeItem(account, item) : tradeItem(account, item);
// 	if (traded) {
// 		if (sell) {
// 			saySystem(client, generateSellMessage(item, traded.caps, `${emoji} Total: ${traded.tradeItem.have}`));
// 			if (!getStateCounter(account, item.counterType) && client.pony.options && client.pony.options.hold === item.entityType) {
// 				unholdItem(pony);
// 			}
// 		} else {
// 			saySystem(client, generateBuyMessage(item, traded.caps, `${emoji} Total: ${traded.tradeItem.have}`));
// 			holdItem(pony, item.entityType);
// 		}
// 		return { caps: traded.caps, tradeItem: { ...item, have: traded.tradeItem.have } };
// 	} else {
// 		sell ? doesNotHaveItem() : notEnoughCaps();
// 	}

// 	const capsLeft = account.state ? account.state.caps || 0 : 0;
// 	return { caps: capsLeft };
// }

// export function tradeItem(account: IAccount, item: ServerTradeItem): TradeInformation | undefined {
// 	const counterType = item.counterType;
// 	if (!counterType) return undefined;
// 	let caps = getStateCounter(account, 'caps');
// 	if (caps >= item.buyPrice) {
// 		let itemCount = 0;
// 		updateAccountState(account, state => state.caps = caps = Math.max(0, toInt(state.caps) - item.buyPrice));
// 		updateAccountState(account, state => state[counterType] = itemCount = toInt(state[counterType]) + 1);
// 		return { caps, tradeItem: { ...item, have: itemCount } };
// 	}
// 	return undefined;
// }

// export function reverseTradeItem(account: IAccount, item: ServerTradeItem): TradeInformation | undefined {
// 	const counterType = item.counterType;
// 	if (!counterType) return undefined;
// 	let counter = getStateCounter(account, counterType);
// 	let caps = getStateCounter(account, 'caps');
// 	if (counter > 0) {
// 		let itemCount = 0;
// 		updateAccountState(account, state => state.caps = caps = Math.max(0, toInt(state.caps) + item.sellPrice));
// 		updateAccountState(account, state => state[counterType] = itemCount = toInt(state[counterType]) - 1);
// 		return { caps, tradeItem: { ...item, have: itemCount } };
// 	}
// 	return undefined;
// }

// for (const [, ti] of Object.entries(TRADE_ITEMS)) {
// 	tradeItems.push(ti.entityType);
// }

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
		updateTrades: (tradeItems: TradeDescription[], message?: number | string) => updateTradersTrades(trader, tradeItems, message),
	};
}

function updateTradersTrades(trader: ActiveTrader, tradeItems: TradeDescription[], message?: number | string) {
	const trades: Trade[] = [];
	for (let i = 0; i < tradeItems.length; i++) {
		const sellPriceDes = tradeItems[i].sellPrice;
		const buyPriceDes = tradeItems[i].buyPrice;
		const buyPrice = buyPriceDes.min ? random(buyPriceDes.min, buyPriceDes.max) : buyPriceDes.max;
		let sellPrice = Math.round(
			(sellPriceDes.percentage ? buyPrice * sellPriceDes.percentage : sellPriceDes.min ? random(sellPriceDes.min, sellPriceDes.max || 0) : sellPriceDes.max) || 0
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

const notExisting = definedLocalization.define({
	default: 'Trader no longer exist',
	//ru : ''
});
const tooFarAway = definedLocalization.define({
	default: 'You are too far away from trader',
	//ru : ''
});
const tradeDoesNotExist = definedLocalization.define({
	default: 'Trade does not exist anymore',
	//ru : ''
});
const itemCannotBeSold = definedLocalization.define({
	default: 'You cannot sell this item',
	//ru : ''
});
const itemCannotBeBought = definedLocalization.define({
	default: 'You cannot buy this item',
	//ru : ''
});
const notEnoughCaps = definedLocalization.define({
	default: 'You don\'t have enough caps',
	//ru : ''
});
// const doesNotHaveItem = definedLocalization.define({
// 	default: 'You don\'t have this item',
// 	//ru : ''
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

	client.openTradeInterface(tradeData);
}

export async function trade(client: IClient, tradeID: number, id: string, price: number, sell: boolean) {
	const trader =  traders.find(t => t.id === tradeID);
	if (!trader) {
		client.openTradeInterface(undefined);
		return saySystem(client, client.localization.get(notExisting));
	}

	const maxDistance = 7;
	const tooFar = distance(client.pony, trader) > maxDistance;
	if (tooFar) {
		client.openTradeInterface(undefined);
		return saySystem(client, client.localization.get(tooFarAway));
	}

	const trade = trader.trades.find(t => t.id === id);
	if (!trade) {
		openClientTrade(client, trader);
		return saySystem(client, client.localization.get(tradeDoesNotExist));
	}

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
					client.updateInventory(client.inventoriesHandler.getClientInventory(client));
					const newCapsValue = getCapsCounterClient(client) + trade.sellPrice;
					setCapsCounterClient(client, newCapsValue);
				}
			} else if (!trader.onTrade) {
				client.reporter.error(new Error, 'Custom trade was not handled!');
			} else {
				const newCapsValue = getCapsCounterClient(client) + trade.sellPrice;
				setCapsCounterClient(client, newCapsValue);
			}
		}
	} else {
		if (trade.buyPrice === 0) {
			return saySystem(client, client.localization.get(itemCannotBeBought));
		} else if (trade.buyPrice !== price) {
			openClientTrade(client, trader);
		} else {
			if (trader.onTrade) {
				const event = new TradeEvent(trade, client, sell);
				trader.onTrade(event);
				if (event.preventedDefault) {
					return;
				}
			}
			const caps = getCapsCounter(client.account);
			if (trade.buyPrice > caps) {
				return saySystem(client, client.localization.get(notEnoughCaps));
			}
			if (trade.type === TradeType.Inventory) {
				const createItem = getInventoryItemById(trade.id);
				if (!createItem) {
					throw new Error(`Item ${trade.id} does not exist!`);
				}
				const item = createItem(1);
				const added = addItemToInventoryClient(client, item);
				if (added) {
					client.updateInventory(client.inventoriesHandler.getClientInventory(client));
					setCapsCounterClient(client, getCapsCounterClient(client) - trade.buyPrice);
				}
			} else if (!trader.onTrade) {
				client.reporter.error(new Error, 'Custom trade was not handled!');
			} else {
				setCapsCounterClient(client, getCapsCounterClient(client) - trade.buyPrice);
			}
		}
	}
}

class TradeEvent implements ITradeEvent {
	private prevented = false;
	constructor(public trade: Trade, public client: IClient, private _sell: boolean) {}

	preventDefault() {
		this.prevented = false;
	}
	get preventedDefault() {
		return this.prevented;
	}
	get sell() {
		return this._sell;
	}
}
