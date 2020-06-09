import { TradeItem } from '../common/interfaces';
import { IClient } from './serverInterfaces';
import { toInt } from '../common/utils';
import { updateAccountState } from './accountUtils';
import { saySystem } from './chat';
import { holdItem } from './playerUtils';
import * as entities from '../common/entities';
import { IAccount } from './db';
import { AccountState } from '../common/adminInterfaces';

type TradeItems = {
	[P in TradeItemNames]: TradeItem;
};

type TradeItemNames =
	'confettiGun' |
	'gift';

export const TRADE_ITEMS: TradeItems = {
	confettiGun: { id: 'confetti-gun', name: '🎉 Confetti Gun', price: 30, amount: 1 },
	gift: { id: 'gift-2', name: '🎁 Gift', price: 50, amount: 1 },
};

Object.freeze(TRADE_ITEMS);

export function trade(itemId: string, client: IClient) {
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
	const generateMessage = (ti: TradeItem, capsLeft: number, otherMessage: string) => {
		const caps = ti.price === 1 ? 'cap' : 'caps';
		return `Bought ${ti.name} for ${ti.price} ${caps}\n 🍀 Caps left: ${capsLeft} | ${otherMessage}`;
	};
	switch (item) {
		case TRADE_ITEMS.confettiGun:
			const traded = tradeItem(account, TRADE_ITEMS.confettiGun, 'confetti');
			console.log(traded);
			if (traded) {
				saySystem(client, generateMessage(TRADE_ITEMS.confettiGun, traded.caps, `🎉 Total: ${traded.tradeItem.have}`));
				holdItem(pony, entities.confettiGun.type);
				return { caps: traded.caps, tradeItem: { ...item, have: traded.tradeItem.have } };
			} else {
				notEnoughCaps();
			}
			break;
		case TRADE_ITEMS.gift:
			const traded2 = tradeItem(account, TRADE_ITEMS.gift, 'gifts');
			if (traded2) {
				saySystem(client, generateMessage(TRADE_ITEMS.gift, traded2.caps, `🎁 Total: ${traded2.tradeItem.have}`));
				holdItem(pony, entities.gift2.type);
				return { caps: traded2.caps, tradeItem: { ...item, have: traded2.tradeItem.have } };
			} else {
				notEnoughCaps();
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

export function tradeItem(account: IAccount, item: TradeItem, counterType: keyof AccountState) {
	let caps = getStateCounter(account, 'caps');
	if (caps >= item.price) {
		let itemCount = 0;
		updateAccountState(account, state => state.caps = caps = Math.max(0, toInt(state.caps) - item.price));
		updateAccountState(account, state => state[counterType] = itemCount = toInt(state[counterType]) + item.amount);
		return { caps, tradeItem: { ...item, have: itemCount } };
	}
	return undefined;
}
