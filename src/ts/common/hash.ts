import { InventoryItem, PlayerTrade } from './interfaces/interfaces';
import { getInventoryItemById } from './inventory';

export function calculateTradeHash(trade: PlayerTrade, ignoreConfirm = false) {
	return calculateItemsHash(trade.items) + trade.price + (ignoreConfirm ? 0 : (trade.confirmed ? 1 : 2));
}

export function calculateTradesHash(trade1: PlayerTrade, trade2: PlayerTrade) {
	return calculateTradeHash(trade1) + calculateTradeHash(trade2);
}

export function calculateItemsHash(items: (InventoryItem | null)[]) {
	let hash = 0;
	for (let i = 0; i < items.length; i++) {
		const item = items[i];
		if (item) {
			const itemHash = getInventoryItemById(item.id)!.hash;
			hash += itemHash + item.quantity + (item.damage || 0) + 2;
		} else {
			hash += 1;
		}
	}
	return hash;
}
