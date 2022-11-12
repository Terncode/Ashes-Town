import  * as inv from '../common/inventory';
import { removeItem } from '../common/utils';

const tradeItems = new Map<string, TradeDescription>();

export interface TradeDescription {
		id:	string;	//	inventory	id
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
	{ id: inv.invWater.id, sellPrice: { max: 0 }, buyPrice: { max: 5} },
	{ id: inv.invSparkleCola.id, sellPrice: { max: 0 }, buyPrice: { max: 3} },
	{ id: inv.invLemonade.id, sellPrice: { max: 0 }, buyPrice: { max: 3} },
	{ id: inv.invDrinkPink.id, sellPrice: { max: 0 }, buyPrice: { max: 5} },
	{ id: inv.invDrapis.id, sellPrice: { max: 0 }, buyPrice: { max: 5} },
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
	return invItem && tradeItems.get(invItem.id);
}
