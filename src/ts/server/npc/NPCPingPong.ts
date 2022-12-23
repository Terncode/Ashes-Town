import { encodeIntractableInterface, INTERACTION_CLOSE } from '../../common/encoders/interactableEncoder';
import { setPonyState } from '../../common/entityUtils';
import { EntityState, Holiday, MessageType, Trade, TradeData, TradeIntractableInterface, TradeType } from '../../common/interfaces';
import { DefinedLocalization } from '../../common/localization';
import { distance } from '../../common/utils';
import { updateAccountState } from '../accountUtils';
import { saySystem } from '../chat';
import { createSpeechDialogue, Dialogue, SpeechDialogueDesc } from '../dialogues';
import { updateEntityOptions } from '../entityUtils';
import { lToyTraderMessage, lToyTraderMessageHolidaySale } from '../localization/langMaps';
import { lToFarAwayFromTheTrader } from '../localization/langTrade';
import { IClient, ServerMap } from '../serverInterfaces';
import { hasToyUnlocked, toysCount, unlockToy } from '../toys';
import { createTrade, removeTrader } from '../trade';
import { World } from '../world';
import { createNpc } from './npcUtils/npcUtils';

interface ToyDef {
    id: string;
    locale: number;
    prices: Pricing;
}
interface Pricing {
    default: number;
    halloween?: number;
    christmas?: number;
}

const NPC_NAME = 'Ping-Pong';
const NPC_INFO = 'IBTXqeMApf9wZc2novU3meSYV7UAZt//pQBWSW6hQ5DohNf////+4mhXRm2dOI/25m9PO2UnLV66h8fLacvDAJIKhEAACGEAsIAJ+AAYABulIMkchCDlhgSEGOaFApjoAAQaQwCVLY0IwUHPhCFQIwVGMEMUAmUIQiAGA2NnMABCCSkAAigGAAEA';
const prices: ToyDef[] = [];

const lAllUnlocked = DefinedLocalization.define({
	default: 'You have unlocked all the toys',
	ru: 'У вас есть все игрушки'
});

const lAlreadyUnlocked = DefinedLocalization.define({
	default: 'You already have this toy unlocked',
	ru: 'У вас уже куплена эта игрушка'
});

const lBought = DefinedLocalization.define({
	default: `Bought $TOY`,
	ru: 'Куплено $TOY'
});


const pingPongDialoguesFull: SpeechDialogueDesc = {
	speech: [
		/*[
			{ message: 'Brought some new toys!!! Come get some!', type: MessageType.NPCRed },
		],*/
		[
			{ message: 'muny', type: MessageType.NPC, rare: 75 },
		],
		[
			{ message: 'heh', type: MessageType.NPC, rare: 100 },
		],
		[
			{ message: 'Have you seen that funny cap that no one can reach?', type: MessageType.NPC, rare: 100 },
		],
		/*[
			{ message: 'You don\'t have to buy all forty four, you know.', type: MessageType.NPC },
			{ message: 'Oh no, did I say forty four?', type: MessageType.NPCThinking },
			{ message: 'You can\'t get forty four because there is no forty four.', type: MessageType.NPC },
			{ message: 'I assure you.', type: MessageType.NPC },
		],
		[
			{ message: 'The raven and the kittens are the most wanted ones.', type: MessageType.NPC},
		],*/
		[
			{ message: 'Rats, they\'re rats...', type: MessageType.NPCThinking },
			{ message: 'they are the rats...', type: MessageType.NPCThinking },
		],
		[
			{ message: 'The landmine and the grenade are just props. You can\'t "use" them.', type: MessageType.NPC },
			{ message: 'They used to work in the past, but I pulled out all the explosives.', type: MessageType.NPC },
			{ message: 'I mean, I may have forgotten to do so once...', type: MessageType.NPC },
			{ message: 'Or twice... or...', type: MessageType.NPC },
		],
		[
			{ message: 'Once I had a dream about a pink pony with a puffy mane.', type: MessageType.NPC },
			{ message: 'She said that you can say "slash toy number" outloud and a toy would appear on your head!', type: MessageType.NPC },
			{ message: 'Don\'t ask me, I dunno what that means.', type: MessageType.NPC },
		],
		[
			{ message: 'No refunds.', type: MessageType.NPC },
		],
		[
			{ message: 'I had a dream about a draconequus today.', type: MessageType.NPC },
			{ message: 'He snapped his... fingers, that\'s how he called them?', type: MessageType.NPC },
			{ message: 'Anyway, he snapped his fingers and the Stable went upside-down!', type: MessageType.NPC },
		],
	],
	minTime: 40,
	maxTime: 60
};
const pingpongDialogueHalloween: Dialogue[] = [
	{ message: 'Nightmare Night!', type: MessageType.NPC },
	{ message: 'What a fright!', type: MessageType.NPC },
	{ message: 'Give me something sweet to bite!', type: MessageType.NPC },
	{ message: 'Come get some toys, they\'re on sale!', type: MessageType.NPCRed }
];
const pingpongDialogueChristmas: Dialogue[] = [
	{ message: 'Come get some toys, they\'re on sale!', type: MessageType.NPCRed },
	{ message: 'Happy Hearth\'s Warming!', type: MessageType.NPC },
];

const pingpongDialogueFullHalloween: SpeechDialogueDesc = {
	speech: [...pingPongDialoguesFull.speech, ...(pingpongDialogueHalloween.map(e => [e]))],
	maxTime: pingPongDialoguesFull.maxTime,
	minTime: pingPongDialoguesFull.minTime,
};
const pingpongDialogueFullChristmas: SpeechDialogueDesc = {
	speech: [...pingPongDialoguesFull.speech, ...(pingpongDialogueChristmas.map(e => [e]))],
	maxTime: pingPongDialoguesFull.maxTime,
	minTime: pingPongDialoguesFull.minTime,
};


createPrice('hat0',     { default: 2, halloween: 2, christmas: 2 }, DefinedLocalization.define({default: 'Hearth\'s Warming hat (red)'  , ru: 'Шапка Согревающего Очага (красная)'}));
createPrice('hat1',     { default: 62, halloween: 50, christmas: 14 }, DefinedLocalization.define({default: 'Hearth\'s Warming hat (green)', ru: 'Шапка Согревающего Очага (зелёная)'}));
createPrice('hat2',     { default: 62, halloween: 50, christmas: 14 }, DefinedLocalization.define({default: 'Hearth\'s Warming hat (blue)' , ru: 'Шапка Согревающего Очага (синяя)'}));
createPrice('hat3',     { default: 62, halloween: 50, christmas: 14 }, DefinedLocalization.define({default: 'Hearth\'s Warming hat (pink)' , ru: 'Шапка Согревающего Очага (розовая)'}));

// snowpony
createPrice('snow_pony0', { default: 62, halloween: 50, christmas: 38 }, DefinedLocalization.define({default: 'Snowpony', ru: 'Снегопони'}));
createPrice('snow_pony1', { default: 122, halloween: 110, christmas: 62 }, DefinedLocalization.define({default: 'Snowpony (clothes)', ru: 'Снегопони (одежда)'})); // clothes
createPrice('snow_pony3', { default: 206, halloween: 158, christmas: 146 }, DefinedLocalization.define({default: 'Snowpony (evil)', ru: 'Снегопони (злой)'})); // evil
// gift
const lGift = DefinedLocalization.define({default: 'Gift', ru: 'Подарок'}); // Merging in to single variable since it is mentioned more times
createPrice('stable_gift0', { default: 122, halloween: 110, christmas: 50 }, lGift);
createPrice('stable_gift1', { default: 122, halloween: 110, christmas: 50 }, lGift);
createPrice('stable_gift2', { default: 122, halloween: 110, christmas: 50 }, lGift);
createPrice('stable_gift3', { default: 122, halloween: 110, christmas: 50 }, lGift);
createPrice('stable_gift4', { default: 182, halloween: 158, christmas: 98 }, DefinedLocalization.define({default: 'Gift (Stable-Tec)', ru: 'Подарок (Стойл-Тек)'}));

// hanging thing
createPrice('bell',      { default: 62, halloween: 50, christmas: 38 }, DefinedLocalization.define({default: 'Bell', ru: 'Колокольчик'}));
createPrice('mistletoe', { default: 62, halloween: 62, christmas: 38 }, DefinedLocalization.define({default: 'Mistletoe', ru: 'Омела'}));
createPrice('cookie',    { default: 122, halloween: 98, christmas: 74 }, DefinedLocalization.define({default: 'Cookie', 'en-gb': 'Biscuit',  ru: 'Печенька'}));
createPrice('spider',    { default: 170, halloween: 74, christmas: 158 }, DefinedLocalization.define({default: 'Spider', ru: 'Паук'}));

createPrice('teddy0',    { default: 98, halloween: 86, christmas: 86 }, DefinedLocalization.define({default: 'Teddy (brown)', ru: 'Мишка (коричневый)'}));
createPrice('teddy1',    { default: 98, halloween: 86, christmas: 86 }, DefinedLocalization.define({default: 'Teddy (brown, angel)', ru: 'Мишка (коричневый, ангел)'}));
createPrice('teddy2',    { default: 98, halloween: 86, christmas: 86 }, DefinedLocalization.define({default: 'Teddy (black)', ru: 'Мишка (чёрный)'}));
createPrice('teddy3',    { default: 98, halloween: 98, christmas: 86 }, DefinedLocalization.define({default: 'Teddy (black, angel)', ru: 'Мишка (чёрный, ангел)'}));
createPrice('teddy4',    { default: 122, halloween: 86, christmas: 62 }, DefinedLocalization.define({default: 'Teddy (brown, clothes)', ru: 'Мишка (коричневый, одежда)'}));
createPrice('teddy5',    { default: 122, halloween: 86, christmas: 62 }, DefinedLocalization.define({default: 'Teddy (black, clothes)', ru: 'Мишка (чёрный, одежда)'}));
createPrice('teddy6',    { default: 158, halloween: 146, christmas: 74 }, DefinedLocalization.define({default: 'Teddy (white, clothes)', ru: 'Мишка (белый, одежда)'}));

const lHearthsWarmingTree = DefinedLocalization.define({ default: 'Hearth\'s Warming tree', ru: 'Древо Согревающего Очага' });
createPrice('xmas_tree0', { default: 122, halloween: 110, christmas: 74 }, lHearthsWarmingTree);
createPrice('xmas_tree1', { default: 122, halloween: 110, christmas: 74 }, lHearthsWarmingTree);

createPrice('deer0',     { default: 122, halloween: 98, christmas: 74 }, DefinedLocalization.define({ default: 'Deer', ru: 'Олень' }));
createPrice('deer1',     { default: 182, halloween: 170, christmas: 98 }, DefinedLocalization.define({ default: 'Deer (clothes)', ru: 'Олень (одежда)' }));

const lCandyCanes = DefinedLocalization.define({default: 'Candy canes', ru: 'Леденцы'});
createPrice('candy_horns0', { default: 62, halloween: 50, christmas: 38 }, DefinedLocalization.define({default: 'Candy cane', ru: 'Леденец'}));
createPrice('candy_horns1', { default: 122, halloween: 110, christmas: 86 }, lCandyCanes);
createPrice('candy_horns2', { default: 182, halloween: 170, christmas: 122 }, lCandyCanes);

createPrice('star',      { default: 122, halloween: 74, christmas: 74 },  DefinedLocalization.define({default: 'Star', ru: 'Звезда'}));

createPrice('halo',      { default: 122, halloween: 74, christmas: 98 },  DefinedLocalization.define({default: 'Halo', ru: 'Нимб'}));

createPrice('kepler0',   { default: 218, halloween: 194, christmas: 194 },  DefinedLocalization.define({default: 'Stable Kitty', ru: 'Стойло-котик'}));
createPrice('kepler1',   { default: 230, halloween: 230, christmas: 218 },  DefinedLocalization.define({default: 'Stable Kitty (Nightmare Night)', ru: 'Стойло-котик (Ночь Кошмаров)'}));
createPrice('kepler2',   { default: 230, halloween: 230, christmas: 146 },  DefinedLocalization.define({default: 'Stable Kitty (Hearth\'s Warming)', ru: 'Стойло-котик (Согревающий Очаг)'}));

createPrice('cap',       { default: 62, halloween: 26, christmas: 50 },  DefinedLocalization.define({default: 'Cap', ru: 'Крышка'}));
createPrice('landmine',  { default: 122, halloween: 74, christmas: 74 },  DefinedLocalization.define({default: 'Landmine', ru: 'Мина'}));
createPrice('grenade',   { default: 122, halloween: 74, christmas: 74 },  DefinedLocalization.define({default: 'Grenade', ru: 'Граната'}));
createPrice('raven',     { default: 230, halloween: 194, christmas: 206 },  DefinedLocalization.define({default: 'Raven', ru: 'Ворон'}));
createPrice('radroach',  { default: 230, halloween: 194, christmas: 206 },  DefinedLocalization.define({default: 'Radroach', ru: 'Радтаракан'}));

createPrice('pumpkin',   { default: 158, halloween: 146, christmas: 158 },  DefinedLocalization.define({default: 'Pumpkin', ru: 'Тыква'}));
createPrice('jacko',     { default: 206, halloween: 182, christmas: 206 },  DefinedLocalization.define({default: 'Jacko', ru: 'Тыква-светильник'}));
createPrice('bloodwing', { default: 230, halloween: 194, christmas: 230 },  DefinedLocalization.define({default: 'Bloodwing', ru: 'Кровокрыл'}));

createPrice('rat0',		 { default: 206, halloween: 182, christmas: 182 },  DefinedLocalization.define({default: 'Rat (gray)', ru: 'Крыса (серая)'}));
createPrice('rat1',		 { default: 206, halloween: 182, christmas: 182 },  DefinedLocalization.define({default: 'Rat (brown)', ru: 'Крыса (коричневая)'}));
createPrice('rat2',		 { default: 218, halloween: 194, christmas: 194 },  DefinedLocalization.define({default: 'Rat (albino)', ru: 'Крыса (альбинос)'}));

function createPrice(id: string, pricing: Pricing, name: number) {
	return prices.push({ id, prices: pricing, locale: name });
}

export function createNPCPingPong(x: number, y: number, world: World, map: ServerMap) {
	if (prices.length !== toysCount) {
		throw new Error('Incorrectly specified toys');
	}

	const getPrice = (price: Pricing, holiday: Holiday) => {
		let currentPrice = price.default;
		if (holiday === Holiday.Halloween && price.halloween) {
			currentPrice = price.halloween;
		} else if (holiday === Holiday.Christmas && price.christmas) {
			currentPrice = price.christmas;
		}
		return currentPrice;
	};

	const getTraderMessage = (holiday: Holiday) => {
		if (holiday === Holiday.Halloween || holiday === Holiday.Christmas) {
			return lToyTraderMessageHolidaySale;
		}
		return lToyTraderMessage;
	};

	const createTrades = (holiday: Holiday) => {
		const trades: Trade[] = [];
		const l = new DefinedLocalization();
		for (let i = 0; i < prices.length; i++) {
			trades.push({
				id: i,
				buyPrice: getPrice(prices[i].prices, holiday),
				type: TradeType.Toy,
				entity: i + 1,
				name: l.get(prices[i].locale)
			});
		}
		return trades;
	};

	const getDialogues = (holiday: Holiday) => {
		if (holiday === Holiday.Halloween) {
			return createSpeechDialogue({ ...pingpongDialogueFullHalloween, entity: npc});
		}
		if (holiday === Holiday.Christmas) {
			return createSpeechDialogue({ ...pingpongDialogueFullChristmas, entity: npc});
		}
		return createSpeechDialogue({ ...pingPongDialoguesFull, entity: npc});
	};

	const traderMethods = createTrade(x, y, map);
	traderMethods.trader.trades = createTrades(world.holiday);
	traderMethods.trader.message = getTraderMessage(world.holiday);

	const interact = (client: IClient) => {
		if (client.map !== map || distance(client.pony, traderMethods.trader) > 5) {
			saySystem(client, client.localization.get(lToFarAwayFromTheTrader));
			return;
		}
		const collectedToys = client.account.state && client.account.state.toys;
		const clientAvailableTrades: Trade[] = [];

		const trades = traderMethods.trader.trades;
		for (let i = 0; i < trades.length; i++) {
			if (!hasToyUnlocked(i + 1, collectedToys)) {
				clientAvailableTrades.push({
					id: trades[i].id,
					buyPrice: trades[i].buyPrice,
					type: TradeType.Toy,
					entity: i + 1,
					name: client.localization.get(prices[i].locale)
				});
			}
		}

		if (!clientAvailableTrades.length) {
			client.interactableInterface(INTERACTION_CLOSE);
			return saySystem(client, client.localization.get(lAllUnlocked));
		}

		const tradeData: TradeData = {
			id: traderMethods.trader.id,
			trades: clientAvailableTrades,
		};
		tradeData.message = client.localization.get(getTraderMessage(world.holiday));
		const interactableData: TradeIntractableInterface = {
			type: 'trade',
			data: tradeData
		};

		client.interactableInterface(encodeIntractableInterface(interactableData));
	};

	traderMethods.trader.onTrade = (event) => {
		if (event.sell)
			return;
		const client = event.client;

		const collectedToys = client.account.state && client.account.state.toys;
		const index = traderMethods.trader.trades.indexOf(event.trade);
		const toyType = index + 1;
		if (hasToyUnlocked(toyType, collectedToys)) {
			event.preventDefault();
			saySystem(client, client.localization.get(lAlreadyUnlocked));
			interact(client);
			return;
		} else {
			updateAccountState(client.account, state => {
				state.toys = unlockToy(toyType, state.toys);
			});
			const toyName = client.localization.get(prices[index].locale);
			saySystem(client, client.localization.get(lBought).replace('$TOY', toyName));
			updateEntityOptions(client.pony, { extra: false, toy: toyType });
			interact(client);
		}
	};

	const npc = createNpc(x, y, NPC_NAME, NPC_INFO, {
		interact: {
			fn: interact,
			interactType: 'down',
		},
		toy: 40,
	});

	npc.state = setPonyState(npc.state, EntityState.PonySitting);
	let dialogue = getDialogues(world.holiday);

	npc.destroy = () => {
		removeTrader(traderMethods.trader);
	};
	npc.onWorldStateChange = (_, __, ___, holiday) => {
		traderMethods.trader.message = getTraderMessage(holiday);
		dialogue = getDialogues(holiday);
		traderMethods.trader.trades = createTrades(holiday);
		traderMethods.trader.message = getTraderMessage(holiday);
	};

	npc.serverUpdate = (delta) => {
		dialogue.update(delta);
	};

	return npc;
}
