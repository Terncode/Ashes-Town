import { TradeItem, ServerTradeItem } from '../common/interfaces';
import { IClient } from './serverInterfaces';
import { toInt } from '../common/utils';
import { updateAccountState } from './accountUtils';
import { saySystem } from './chat';
import { holdItem, unholdItem } from './playerUtils';
import * as entities from '../common/entities';
import { IAccount } from './db';
import { AccountState } from '../common/adminInterfaces';

type ServerTradeItems = {
	[P in TradeItemNames]: ServerTradeItem;
};

type TradeInformation = {
	caps: number;
	tradeItem: TradeItem;
};

type TradeItemNames =
	'confettiGun' | 'gift' | 'mintals' |
	'water' | 'beer1' | 'whiskey' | 'vodka' | 'evergrain';


export const tradeItems: number[] = [];

// NOTE: Do not uncomment anything form TRADE_ITEMS unless you
// know what you are doing because it will how counters are updated.
export const TRADE_ITEMS: Readonly<ServerTradeItems> = {
	// Shop NPC
	confettiGun: { id: 'confetti-gun', name: '🎉 Confetti Gun', buyPrice: 1, sellPrice: 0, counterType: 'confetti', entityType: entities.confettiGun.type, emoji: '🎉' },
	gift: { id: 'gift-2', name: '🎁 Gift', buyPrice: 5, sellPrice: 0, counterType: 'gifts', entityType: entities.gift2.type, emoji: '🎁' },
	mintals: { id: 'candy1', name: '🍬 Mint-Als', buyPrice: 15, sellPrice: 1, counterType: 'mintals', entityType: entities.candy1.type, emoji: '🍬' },

	// Bar NPC
	water: { id: 'water', name: '🚰 Purified Water', buyPrice: 7, sellPrice: 3, counterType: 'water', entityType: entities.waterInv.type, emoji: '🚰'  },
	beer1: { id: 'bottle1', name: '🍺 Beer', buyPrice: 5, sellPrice: 2, counterType: 'beer1', entityType: entities.bottle1Inv.type, emoji: '🍺'  },
	whiskey: { id: 'whiskey1', name: '🥃 Whiskey', buyPrice: 15, sellPrice: 6, counterType: 'whiskey', entityType: entities.whiskey1Inv.type, emoji: '🥃'  },
	vodka: { id: 'vodka1', name: '🍶 Vodka', buyPrice: 15, sellPrice: 6, counterType: 'vodka', entityType: entities.vodka1Inv.type, emoji: '🍶'  },
	evergrain: { id: 'evergrain1', name: '⚗️ Evergrain', buyPrice: 25, sellPrice: 10, counterType: 'evergrain', entityType: entities.evergrain1Inv.type, emoji: '⚗️'  },
};

export function convertToClientTrade(serverTradeItem: ServerTradeItem, have: number): TradeItem {
	const tradeItem: TradeItem = {
		id: serverTradeItem.id,
		buyPrice: serverTradeItem.buyPrice,
		name: serverTradeItem.name,
		sellPrice: serverTradeItem.sellPrice,
	};
	if (have !== undefined) {
		tradeItem.have = have;
	}
	return tradeItem;
}

export function trade(itemId: string, client: IClient, sell: boolean) {
	let item: ServerTradeItem | undefined;
	for (const [, ti] of Object.entries(TRADE_ITEMS)) {
		if (ti.id === itemId) {
			item = ti;
			break;
		}
	}
	const account = client.account;
	const pony = client.pony;

	const notEnoughCaps = () => {
		saySystem(client, `I don't have enough caps for this...`);
	};

	const doesNotHaveItem = () => {
		saySystem(client, `I don't have this item...`);
	};
	const generateBuyMessage = (ti: TradeItem, capsLeft: number, otherMessage: string) => {
		const caps = ti.buyPrice === 1 ? 'cap' : 'caps';
		return `Bought ${ti.name} for ${ti.buyPrice} ${caps}\n 🍀 Caps left: ${capsLeft} | ${otherMessage}`;
	};
	const generateSellMessage = (ti: TradeItem, capsLeft: number, otherMessage: string) => {
		const caps = ti.buyPrice === 1 ? 'cap' : 'caps';
		return `Sold ${ti.name} for ${ti.sellPrice} ${caps}\n 🍀 Caps have: ${capsLeft} | ${otherMessage}`;
	};
	if (!item) {
		throw new Error(`Trade item was not found (${itemId})`);
	}
	if (sell && item.sellPrice <= 0) {
		saySystem(client, `They are not accepting any trades for ${item.emoji} right now`);
		return { caps: getStateCounter(account, 'caps') };
	}
	if (!sell && item.buyPrice <= 0) {
		saySystem(client, `They don't have any ${item.emoji} right now`);
		return { caps: getStateCounter(account, 'caps') };
	}

	const emoji = item.emoji ? `${item.emoji} ` : '';

	let traded = sell ? reverseTradeItem(account, item) : tradeItem(account, item);
	if (traded) {
		if (sell) {
			saySystem(client, generateSellMessage(item, traded.caps, `${emoji} Total: ${traded.tradeItem.have}`));
			if (!getStateCounter(account, item.counterType) && client.pony.options && client.pony.options.hold === item.entityType) {
				unholdItem(pony);
			}
		} else {
			saySystem(client, generateBuyMessage(item, traded.caps, `${emoji} Total: ${traded.tradeItem.have}`));
			holdItem(pony, item.entityType);
		}
		return { caps: traded.caps, tradeItem: { ...item, have: traded.tradeItem.have } };
	} else {
		sell ? doesNotHaveItem() : notEnoughCaps();
	}

	const capsLeft = account.state ? account.state.caps || 0 : 0;
	return { caps: capsLeft };
}

export function getStateCounter(account: IAccount, counterType: keyof AccountState) {
	if (account.state && account.state[counterType]) {
		const value = account.state[counterType];
		if (Array.isArray(value)) {
			return value.reduce((p, c) => p + c, 0);
		}
		return value || 0;
	}
	return 0;
}

export function tradeItem(account: IAccount, item: ServerTradeItem): TradeInformation | undefined {
	const counterType = item.counterType;
	if (!counterType) return undefined;
	let caps = getStateCounter(account, 'caps');
	if (caps >= item.buyPrice) {
		let itemCount = 0;
		updateAccountState(account, state => state.caps = caps = Math.max(0, toInt(state.caps) - item.buyPrice));
		updateAccountState(account, state => state[counterType] = itemCount = toInt(state[counterType]) + 1);
		return { caps, tradeItem: { ...item, have: itemCount } };
	}
	return undefined;
}

export function reverseTradeItem(account: IAccount, item: ServerTradeItem): TradeInformation | undefined {
	const counterType = item.counterType;
	if (!counterType) return undefined;
	let counter = getStateCounter(account, counterType);
	let caps = getStateCounter(account, 'caps');
	if (counter > 0) {
		let itemCount = 0;
		updateAccountState(account, state => state.caps = caps = Math.max(0, toInt(state.caps) + item.sellPrice));
		updateAccountState(account, state => state[counterType] = itemCount = toInt(state[counterType]) - 1);
		return { caps, tradeItem: { ...item, have: itemCount } };
	}
	return undefined;
}

for (const [, ti] of Object.entries(TRADE_ITEMS)) {
	tradeItems.push(ti.entityType);
}
