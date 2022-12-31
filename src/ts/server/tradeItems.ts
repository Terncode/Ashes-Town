import  * as inv from '../common/inventory';
import { removeItem } from '../common/utils';

const tradeItems = new Map<number, TradeDescription>();

export interface TradeDescription {
		id:	number;	//	inventory	id
		sellPrice:	{
			percentage?:	number;
			min?:	number;
			max?:	number;
		};
		buyPrice: {
			min?:	number;
			max:	number;
		};
}

export const vendingMachineTradeItems: TradeDescription[] = [
	{ id: inv.invWater.hash, sellPrice: { max: 0 }, buyPrice: { max: 5} },
	{ id: inv.invSparkleCola.hash, sellPrice: { max: 0 }, buyPrice: { max: 3} },
	{ id: inv.invLemonade.hash, sellPrice: { max: 0 }, buyPrice: { max: 3} },
	{ id: inv.invDrinkPink.hash, sellPrice: { max: 0 }, buyPrice: { max: 5} },
	{ id: inv.invDrapis.hash, sellPrice: { max: 0 }, buyPrice: { max: 5} },
];

export const pingPongGiftsTradeItems: TradeDescription[] = [
	{ id: inv.invGift.hash, sellPrice: { max: 0 }, buyPrice: { max: 300} },
	{ id: inv.invGiftWeapons.hash, sellPrice: { max: 0 }, buyPrice: { max: 50} },
];


export const allTrades: TradeDescription[] = [
	...vendingMachineTradeItems,
	//...fixPriceTradeItemsHoliday
];


function validateTrades() {
	for (const tradeDescription of allTrades) {
		const existingTrade = tradeItems.get(tradeDescription.id);
		if (existingTrade && existingTrade !== tradeDescription) {
			if (DEVELOPMENT) {
				console.warn(`already existing trade item ${tradeDescription.id}!`);
			}
		} else {
			tradeItems.set(tradeDescription.id, tradeDescription);
		}
	}
}
validateTrades();

export function addTrades(...trades: TradeDescription[]) {
	allTrades.push(...trades);
	validateTrades();
}
export function removeTrades(...trades: TradeDescription[]) {
	for (const trade of trades) {
		removeItem(allTrades, trade);
	}
	validateTrades();
}

export function getTradeEntity(type: number): TradeDescription | undefined {
	const invItem = inv.holdableMap.get(type);
	return invItem && tradeItems.get(invItem.hash);
}
