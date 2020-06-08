import { TradeItem } from '../common/interfaces';
import { IClient } from './serverInterfaces';
import { toInt } from '../common/utils';
import { updateAccountState } from './accountUtils';
import { saySystem } from './chat';
import { holdItem } from './playerUtils';
import * as entities from '../common/entities';

type TradeItems = {
	[P in TradeItemNames]: TradeItem;
};

type TradeItemNames =
	'confettiGun' |
	'otherItem' |
	'otherItem2';

export const TRADE_ITEMS: TradeItems = {
	confettiGun: { id: 'confetti-gun', name: '🎉 Confetti Gun', price: 30, amount: 1 },
	otherItem: { id: 'other-item-1', name: '⚡ Other Item 1', price: 50, amount: 1 },
	otherItem2: { id: 'other-item-2', name: '👻 Other Item 2', price: 10, amount: 1 },
};

Object.freeze(TRADE_ITEMS);

export function trade(itemId: string, client: IClient) {
	let tradeItem: TradeItem | undefined;
	for (const [, ti] of Object.entries(TRADE_ITEMS)) {
		if (ti.id === itemId) {
			tradeItem = ti;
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
	const currentCaps = account.state ? account.state.caps || 0 : 0;
	switch (tradeItem) {
		case TRADE_ITEMS.confettiGun:
			if (currentCaps >= TRADE_ITEMS.confettiGun.price) {
				let count1 = 0;
				let count2 = 0;
				updateAccountState(account, state => state.caps = count1 = Math.max(0, toInt(state.caps) - TRADE_ITEMS.confettiGun.price));
				updateAccountState(account, state => state.confetti = count2 = toInt(state.confetti) + TRADE_ITEMS.confettiGun.amount);
				saySystem(client, generateMessage(TRADE_ITEMS.confettiGun, count1, `🎉 Total: ${count2}`));
				holdItem(pony, entities.confettiGun.type);
				return { caps: count1, tradeItem: { ...tradeItem, have: count2 } };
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
