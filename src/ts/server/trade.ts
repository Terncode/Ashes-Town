import { TradeItem } from '../common/interfaces';
import { IClient } from './serverInterfaces';
import { toInt } from '../common/utils';
import { updateAccountState } from './accountUtils';
import { saySystem } from './chat';
import { holdItem, unholdItem } from './playerUtils';
import * as entities from '../common/entities';
import { IAccount } from './db';
import { AccountState } from '../common/adminInterfaces';

type TradeItems = {
	[P in TradeItemNames]: TradeItem;
};

type TradeInformation = {
	caps: number;
	tradeItem: TradeItem;
};

type TradeItemNames =
	'confettiGun' |
	'gift' |
	'mintals' |
	'beer1' | 'beer2' | 'whiskey' | 'vodka' | 'evergrain';

export const TRADE_ITEMS: Readonly<TradeItems> = {
	// Shop NPC
	confettiGun: { id: 'confetti-gun', name: '🎉 Confetti Gun', buyPrice: 5, sellPrice: 2 },
	gift: { id: 'gift-2', name: '🎁 Gift', buyPrice: 25, sellPrice: 10 },
	mintals: { id: 'candy1', name: '🍬 Mint-Als', buyPrice: 15, sellPrice: 1 },

	// Bar NPC
	beer1: { id: 'bottle1', name: '🍺 Beer 1', buyPrice: 50, sellPrice: 5 },
	beer2: { id: 'bottle2', name: '🍺 Beer 2', buyPrice: 50, sellPrice: 5 },
	whiskey: { id: 'whiskey1', name: '🥃 Whiskey1', buyPrice: 70, sellPrice: 7 },
	vodka: { id: 'vodka1', name: '🍶 Vodka', buyPrice: 70, sellPrice: 7 },
	evergrain: { id: 'evergrain1', name: '⚗️ Evergrain', buyPrice: 100, sellPrice: 10 },
};

export function trade(itemId: string, client: IClient, sell: boolean) {
	sell;
	let item: TradeItem | undefined;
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
	switch (item) {
		case TRADE_ITEMS.confettiGun:
			let traded = sell ? reverseTradeItem(account, TRADE_ITEMS.confettiGun, 'confetti') : tradeItem(account, TRADE_ITEMS.confettiGun, 'confetti');
			if (traded) {
				if (sell) {
					saySystem(client, generateSellMessage(TRADE_ITEMS.confettiGun, traded.caps, `🎉 Total: ${traded.tradeItem.have}`));
					if (!getStateCounter(account, 'confetti') && client.pony.options && client.pony.options.hold === entities.confettiGun.type) {
						unholdItem(client.pony);
					}
				} else {
					saySystem(client, generateBuyMessage(TRADE_ITEMS.confettiGun, traded.caps, `🎉 Total: ${traded.tradeItem.have}`));
					holdItem(client.pony, entities.confettiGun.type);
				}
				return { caps: traded.caps, tradeItem: { ...item, have: traded.tradeItem.have } };
			} else {
				sell ? doesNotHaveItem() : notEnoughCaps();
			}
			break;
		case TRADE_ITEMS.gift:
			const traded2 = sell ? reverseTradeItem(account, TRADE_ITEMS.gift, 'gifts') : tradeItem(account, TRADE_ITEMS.gift, 'gifts');
			if (traded2) {
				if (sell) {
					saySystem(client, generateSellMessage(TRADE_ITEMS.gift, traded2.caps, `🎁 Total: ${traded2.tradeItem.have}`));
					if (!getStateCounter(account, 'gifts') && client.pony.options && client.pony.options.hold === entities.gift2.type) {
						unholdItem(client.pony);
					}
				} else {
					saySystem(client, generateBuyMessage(TRADE_ITEMS.gift, traded2.caps, `🎁 Total: ${traded2.tradeItem.have}`));
					holdItem(pony, entities.gift2.type);
				}
				return { caps: traded2.caps, tradeItem: { ...item, have: traded2.tradeItem.have } };
			} else {
				sell ? doesNotHaveItem() : notEnoughCaps();
			}
			break;
		case TRADE_ITEMS.mintals:
			const traded3 = sell ? reverseTradeItem(account, TRADE_ITEMS.mintals, 'mintals') : tradeItem(account, TRADE_ITEMS.mintals, 'mintals');
			if (traded3) {
				if (sell) {
					saySystem(client, generateSellMessage(TRADE_ITEMS.mintals, traded3.caps, `🍬 Total: ${traded3.tradeItem.have}`));
					if (!getStateCounter(account, 'mintals') && client.pony.options && client.pony.options.hold === entities.candy1.type) {
						unholdItem(client.pony);
					}
				} else {
					saySystem(client, generateBuyMessage(TRADE_ITEMS.mintals, traded3.caps, `🍬 Total: ${traded3.tradeItem.have}`));
					holdItem(pony, entities.candy1.type);

				}
				return { caps: traded3.caps, tradeItem: { ...item, have: traded3.tradeItem.have } };
			} else {
				sell ? doesNotHaveItem() : notEnoughCaps();
			}
			break;
		case TRADE_ITEMS.beer1:
			const traded4 = sell ? reverseTradeItem(account, TRADE_ITEMS.beer1, 'beer1') : tradeItem(account, TRADE_ITEMS.beer1, 'beer1');
			if (traded4) {
				if (sell) {
					saySystem(client, generateSellMessage(TRADE_ITEMS.beer1, traded4.caps, `🍺 Total: ${traded4.tradeItem.have}`));
					if (!getStateCounter(account, 'beer1') && client.pony.options && client.pony.options.hold === entities.bottle1.type) {
						unholdItem(client.pony);
					}
				} else {
					saySystem(client, generateBuyMessage(TRADE_ITEMS.beer1, traded4.caps, `🍺 Total: ${traded4.tradeItem.have}`));
					holdItem(pony, entities.bottle1.type);

				}
				return { caps: traded4.caps, tradeItem: { ...item, have: traded4.tradeItem.have } };
			} else {
				sell ? doesNotHaveItem() : notEnoughCaps();
			}
			break;
		case TRADE_ITEMS.beer2:
			const traded5 = sell ? reverseTradeItem(account, TRADE_ITEMS.beer2, 'beer2') : tradeItem(account, TRADE_ITEMS.beer2, 'beer2');
			if (traded5) {
				if (sell) {
					saySystem(client, generateSellMessage(TRADE_ITEMS.beer2, traded5.caps, `🍺 Total: ${traded5.tradeItem.have}`));
					if (!getStateCounter(account, 'beer2') && client.pony.options && client.pony.options.hold === entities.bottle2.type) {
						unholdItem(client.pony);
					}
				} else {
					saySystem(client, generateBuyMessage(TRADE_ITEMS.beer1, traded5.caps, `🍺 Total: ${traded5.tradeItem.have}`));
					holdItem(pony, entities.bottle2.type);

				}
				return { caps: traded5.caps, tradeItem: { ...item, have: traded5.tradeItem.have } };
			} else {
				sell ? doesNotHaveItem() : notEnoughCaps();
			}
			break;
		case TRADE_ITEMS.whiskey:
			const traded6 = sell ? reverseTradeItem(account, TRADE_ITEMS.whiskey, 'whiskey') : tradeItem(account, TRADE_ITEMS.whiskey, 'whiskey');
			if (traded6) {
				if (sell) {
					saySystem(client, generateSellMessage(TRADE_ITEMS.whiskey, traded6.caps, `🥃 Total: ${traded6.tradeItem.have}`));
					if (!getStateCounter(account, 'whiskey') && client.pony.options && client.pony.options.hold === entities.whiskey1.type) {
						unholdItem(client.pony);
					}
				} else {
					saySystem(client, generateBuyMessage(TRADE_ITEMS.whiskey, traded6.caps, `🥃 Total: ${traded6.tradeItem.have}`));
					holdItem(pony, entities.whiskey1.type);

				}
				return { caps: traded6.caps, tradeItem: { ...item, have: traded6.tradeItem.have } };
			} else {
				sell ? doesNotHaveItem() : notEnoughCaps();
			}
			break;
		case TRADE_ITEMS.vodka:
			const traded7 = sell ? reverseTradeItem(account, TRADE_ITEMS.vodka, 'vodka') : tradeItem(account, TRADE_ITEMS.vodka, 'vodka');
			if (traded7) {
				if (sell) {
					saySystem(client, generateSellMessage(TRADE_ITEMS.vodka, traded7.caps, `🍶 Total: ${traded7.tradeItem.have}`));
					if (!getStateCounter(account, 'vodka') && client.pony.options && client.pony.options.hold === entities.vodka1.type) {
						unholdItem(client.pony);
					}
				} else {
					saySystem(client, generateBuyMessage(TRADE_ITEMS.vodka, traded7.caps, `🍶 Total: ${traded7.tradeItem.have}`));
					holdItem(pony, entities.vodka1.type);

				}
				return { caps: traded7.caps, tradeItem: { ...item, have: traded7.tradeItem.have } };
			} else {
				sell ? doesNotHaveItem() : notEnoughCaps();
			}
			break;
		case TRADE_ITEMS.evergrain:
			const traded8 = sell ? reverseTradeItem(account, TRADE_ITEMS.evergrain, 'evergrain') : tradeItem(account, TRADE_ITEMS.evergrain, 'evergrain');
			if (traded8) {
				if (sell) {
					saySystem(client, generateSellMessage(TRADE_ITEMS.evergrain, traded8.caps, `⚗️ Total: ${traded8.tradeItem.have}`));
					if (!getStateCounter(account, 'evergrain') && client.pony.options && client.pony.options.hold === entities.evergrain1.type) {
						unholdItem(client.pony);
					}
				} else {
					saySystem(client, generateBuyMessage(TRADE_ITEMS.evergrain, traded8.caps, `⚗️ Total: ${traded8.tradeItem.have}`));
					holdItem(pony, entities.evergrain1.type);

				}
				return { caps: traded8.caps, tradeItem: { ...item, have: traded8.tradeItem.have } };
			} else {
				sell ? doesNotHaveItem() : notEnoughCaps();
			}
			break;
		default:
			throw new Error(`Trade item was not found (${itemId})`);
	}
	const capsLeft = account.state ? account.state.caps || 0 : 0;
	return { caps: capsLeft };
}

export function getStateCounter(account: IAccount, counterType: keyof AccountState) {
	return account.state ? account.state[counterType] || 0 : 0;
}

export function tradeItem(account: IAccount, item: TradeItem, counterType: keyof AccountState): TradeInformation | undefined {
	let caps = getStateCounter(account, 'caps');
	if (caps >= item.buyPrice) {
		let itemCount = 0;
		updateAccountState(account, state => state.caps = caps = Math.max(0, toInt(state.caps) - item.buyPrice));
		updateAccountState(account, state => state[counterType] = itemCount = toInt(state[counterType]) + 1);
		return { caps, tradeItem: { ...item, have: itemCount } };
	}
	return undefined;
}

export function reverseTradeItem(account: IAccount, item: TradeItem, counterType: keyof AccountState): TradeInformation | undefined {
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
