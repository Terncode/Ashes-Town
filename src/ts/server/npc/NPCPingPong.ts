import { encodeIntractableInterface, INTERACTION_CLOSE } from '../../common/encoders/interactableEncoder';
import { setPonyState } from '../../common/entities/entityUtils';
import { EntityState, MessageType, Trade, TradeData, TradeIntractableInterface, TradeType } from '../../common/interfaces/interfaces';
import { DefinedLocalization } from '../../common/localization';
import { distance } from '../../common/utils';
import { updateAccountState } from '../accountUtils';
import { saySystem } from '../chat';
import { createSpeechDialogue, Dialogue, SpeechDialogueDesc } from '../dialogues';
import { updateEntityOptions } from '../entityUtils';
import { lToyTraderMessage, lToyTraderMessageHolidaySale } from '../localization/langMaps';
import { lToFarAwayFromTheTrader } from '../localization/langTrade';
import { IClient, ServerMap } from '../serverInterfaces';
import { createTrade, removeTrader } from '../trade';
import { World } from '../world';
import { createNpc } from './npcUtils/npcUtils';
import { Toy } from '../../common/toys';
import * as toys from '../../common/toys';
import { Holiday } from '../../common/interfaces/commonInterfaces';

interface ToyDef {
    toy: Toy;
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
			{ message: DefinedLocalization.define({
				default : 'muny',
				ru: 'клыски'}),
			type: MessageType.NPC, rare: 75 },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'heh',
				ru: 'хех'}),
			type: MessageType.NPC, rare: 100 },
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
			{ message: DefinedLocalization.define({
				default : 'The landmine and the grenade are just props. You can\'t "use" them.',
				ru: 'Гранаты и мины это просто муляж. Их нельзя "использовать".'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'They used to work in the past, but I pulled out all the explosives.',
				ru: 'Когда-то они были боеспособны, но я убрала из них всю взрывчатку.'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'I mean, I may have forgotten to do so once...',
				ru: 'Ну, я могла забыть сделать это один раз...'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Or twice... or...',
				ru: 'Или два... или...'}),
			type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'Once I had a dream about a pink pony with a puffy mane.',
				ru: 'Однажды мне приснилась розовая пони с пышной гривой.'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'She said that you can say "slash toy number" outloud and a toy would appear on your head!',
				ru: 'Она сказала что если громко сказать "той слэш намба", то на моей голове появится игрушка!'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Don\'t ask me, I dunno what that means.',
				ru: 'Не спрашивай меня что это значило, я и сама не знаю.'}),
			type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'No refunds.',
				ru: 'Деньги не возвращаем.'}),
			type: MessageType.NPC },
		],
		/*[
			{ message: DefinedLocalization.define({ default : 'I had a dream about a draconequus today.', ru: 'xxxxxxxx'}), type: MessageType.NPC },
			{ message: DefinedLocalization.define({ default : 'He snapped his... fingers, that\'s how he called them?', ru: 'xxxxxxxx'}), type: MessageType.NPC },
			{ message: DefinedLocalization.define({ default : 'Anyway, he snapped his fingers and the Stable went upside-down!', ru: 'xxxxxxxx'}), type: MessageType.NPC },
		],*/
		//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
		/*[
			{ message: DefinedLocalization.define({
				default : 'Come get some toys, they\'re on sale!',
				ru: 'Залетай-покупай, скидки на игрушки!'}),
			type: MessageType.NPCRed },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'Happy Hearth\'s Warming!',
				ru: 'С Огревающим Очагом!'}),
			type: MessageType.NPC },
		],*/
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


createPrice(toys.toyHat, { default: 2, halloween: 2, christmas: 2 });
createPrice(toys.toyHat2, { default: 62, halloween: 50, christmas: 14 });
createPrice(toys.toyHat3, { default: 62, halloween: 50, christmas: 14 });
createPrice(toys.toyHat4, { default: 62, halloween: 50, christmas: 14 });

createPrice(toys.toySnowPony0, { default: 62, halloween: 50, christmas: 38 });
createPrice(toys.toySnowPony1, { default: 122, halloween: 110, christmas: 62 });
createPrice(toys.toySnowPony2, { default: 206, halloween: 158, christmas: 146 });

createPrice(toys.toyStableGift0, { default: 122, halloween: 110, christmas: 50 });
createPrice(toys.toyStableGift1, { default: 122, halloween: 110, christmas: 50 });
createPrice(toys.toyStableGift2, { default: 122, halloween: 110, christmas: 50 });
createPrice(toys.toyStableGift3, { default: 122, halloween: 110, christmas: 50 });
createPrice(toys.toyStableGift4, { default: 182, halloween: 158, christmas: 98 });

createPrice(toys.toyBell, { default: 62, halloween: 50, christmas: 38 });
createPrice(toys.toyMistleToe, { default: 62, halloween: 62, christmas: 38 });
createPrice(toys.toyCookie, { default: 122, halloween: 98, christmas: 74 });
createPrice(toys.toySpider, { default: 170, halloween: 74, christmas: 158 });

createPrice(toys.toyTeddy0, { default: 98, halloween: 86, christmas: 86 });
createPrice(toys.toyTeddy1, { default: 98, halloween: 86, christmas: 86 });
createPrice(toys.toyTeddy2, { default: 98, halloween: 86, christmas: 86 });
createPrice(toys.toyTeddy3, { default: 98, halloween: 98, christmas: 86 });
createPrice(toys.toyTeddy4, { default: 122, halloween: 86, christmas: 62 });
createPrice(toys.toyTeddy5, { default: 122, halloween: 86, christmas: 62 });
createPrice(toys.toyTeddy6, { default: 158, halloween: 146, christmas: 74 });

createPrice(toys.toyXmasTree0, { default: 122, halloween: 110, christmas: 74 });
createPrice(toys.toyXmasTree1, { default: 122, halloween: 110, christmas: 74 });

createPrice(toys.toyDeer0, { default: 122, halloween: 98, christmas: 74 } );
createPrice(toys.toyDeer1, { default: 182, halloween: 170, christmas: 98 });

createPrice(toys.toyCandyHorns0, { default: 62, halloween: 50, christmas: 38 });
createPrice(toys.toyCandyHorns1, { default: 122, halloween: 110, christmas: 86 });
createPrice(toys.toyCandyHorns2, { default: 182, halloween: 170, christmas: 122 });

createPrice(toys.toyStar, { default: 122, halloween: 74, christmas: 74 });

createPrice(toys.toyHalo, { default: 122, halloween: 74, christmas: 98 });

createPrice(toys.toyKepler0, { default: 218, halloween: 194, christmas: 194 });
createPrice(toys.toyKepler1, { default: 230, halloween: 230, christmas: 218 });
createPrice(toys.toyKepler2, { default: 230, halloween: 230, christmas: 146 });

createPrice(toys.toyCap, { default: 62, halloween: 26, christmas: 50 });
createPrice(toys.toyLandmine, { default: 122, halloween: 74, christmas: 74 });
createPrice(toys.toyGrenade, { default: 122, halloween: 74, christmas: 74 });
createPrice(toys.toyRaven, { default: 230, halloween: 194, christmas: 206 });
createPrice(toys.toyRadroach, { default: 230, halloween: 194, christmas: 206 });

createPrice(toys.toyPumpkin, { default: 158, halloween: 146, christmas: 158 });
createPrice(toys.toyJacko, { default: 206, halloween: 182, christmas: 206 });
createPrice(toys.toyBloodwing, { default: 230, halloween: 194, christmas: 230 });

createPrice(toys.toyRat0, { default: 206, halloween: 182, christmas: 182 });
createPrice(toys.toyRat1, { default: 206, halloween: 182, christmas: 182 });
createPrice(toys.toyRat2, { default: 218, halloween: 194, christmas: 194 });

createPrice(toys.toyFirePhoenix, { default: 218, halloween: 194, christmas: 194 });
createPrice(toys.toyBalefirePhoenix, { default: 218, halloween: 194, christmas: 194 });

function createPrice(toy: Toy, pricing: Pricing) {
	return prices.push({ prices: pricing, toy });
}

export function createNPCPingPong(x: number, y: number, world: World, map: ServerMap) {
	if (prices.length !== toys.toysCount) {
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
		for (let i = 0; i < prices.length; i++) {
			trades.push({
				id: prices[i].toy.index,
				buyPrice: getPrice(prices[i].prices, holiday),
				type: TradeType.Toy,
				entity: i + 1,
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
			if (!toys.hasToyUnlocked(i + 1, collectedToys)) {
				clientAvailableTrades.push({
					id: trades[i].id,
					buyPrice: trades[i].buyPrice,
					type: TradeType.Toy,
					entity: i + 1,
					// name: client.localization.get(prices[i].toy.localized)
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
		const toyType = event.trade.id;
		if (toys.hasToyUnlocked(toyType, collectedToys)) {
			event.preventDefault();
			saySystem(client, client.localization.get(lAlreadyUnlocked));
			interact(client);
			return;
		} else {
			updateAccountState(client.account, state => {
				state.toys = toys.unlockToy(toyType, state.toys);
			});
			const price = prices.find(p => p.toy.index === toyType);
			const toyName = `(${toyType}) ${client.localization.get(price!.toy.localized)}`;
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
