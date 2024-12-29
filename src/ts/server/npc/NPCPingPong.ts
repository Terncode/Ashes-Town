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
const NPC_INFO = 'KBLXqeP/AKX//3Blzf+novX/N5nk/5hXtf8AZt///6UA/1ZJbv+hQ5D/6ITX//bmb/9XRm3/nTiP/087Zf8nLV7/uofH/8tpy//DAJIKhEAACGEAsoACfgABgABnRSDJDiEIOLBgSEGONBQKY6AABBUgsEqWwIcFBrmQQVAexT3sQYUAmDGMhABgDY2MQAEECSTAAhQBgAAQgABA';
const prices: ToyDef[] = [];

const lAllUnlocked = DefinedLocalization.define({
	default: 'There are no more toys to buy',
	ru: 'Больше нет доступных для покупки игрушек'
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
				default : 'I heard there are some toys I don\'t even have...',
				ru: 'Я слышала о игрушках, которых нет даже в моих запасах...'}),
			type: MessageType.NPCThinking },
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
		//!TEMPORARY FIX FOR HALLOWEEN !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
		[
			{ message: DefinedLocalization.define({
				default : 'Nightmare Night!',
				ru: 'Найтмер Найт!'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'What a fright!',
				ru: 'Какая жуть!'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Give me something sweet to bite!',
				ru: 'Дай мне что-нибудь куснуть!'}),
			type: MessageType.NPC },
		],
	],
	minTime: 40,
	maxTime: 60
};
const pingpongDialogueHalloween: Dialogue[] = [
	//put Nightmare Night what a fright lines here when it is fixed
	{ message: DefinedLocalization.define({ default : 'Too lazy to collect the toys? Well they\'re on sale!', ru: 'Лень собирать все игрушки? Объявляю время скидок!' }), type: MessageType.NPCRed },

];
const pingpongDialogueChristmas: Dialogue[] = [
	{ message: DefinedLocalization.define({ default : 'Want some cheap toys and don\'t feel like collecting? They\'re on sale!', ru: 'Хотите затариться дешёвыми игрушками, но вам лень их собирать? Скидки, скидки, скидки!' }), type: MessageType.NPCRed },
	{ message: DefinedLocalization.define({ default : 'Happy Hearth\'s Warming!', ru: 'С Огревающим Очагом!' }), type: MessageType.NPC },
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


createPrice(toys.toyHat, { default: 50, christmas: 25 }); //Red hat
createPrice(toys.toyHat2, { default: 500, christmas: 250 }); //Green hat
createPrice(toys.toyHat3, { default: 500, christmas: 250 }); // Blue hat
createPrice(toys.toyHat4, { default: 500, christmas: 250 }); // Pink hat

createPrice(toys.toySnowPony0, { default: 70, christmas: 35 }); //Default
createPrice(toys.toySnowPony1, { default: 700, christmas: 350 }); //Snowpony with clothes
createPrice(toys.toySnowPony2, { default: 700, halloween: 350 }); // Evil snowpony

createPrice(toys.toyStableGift0, { default: 100, christmas: 50 });
createPrice(toys.toyStableGift1, { default: 1000, christmas: 500 });
createPrice(toys.toyStableGift2, { default: 1000, christmas: 500 });
createPrice(toys.toyStableGift3, { default: 1000, christmas: 500 });
//createPrice(toys.toyStableGift4, { default: 2000, christmas: 1000 }); //Stable-tec gift

createPrice(toys.toyBell, { default: 800, christmas: 400 });
createPrice(toys.toyMistleToe, { default: 800, christmas: 400 });
createPrice(toys.toyCookie, { default: 800, christmas: 400 });
createPrice(toys.toySpider, { default: 800, halloween: 400 });
createPrice(toys.toyCap, { default: 800, halloween: 600, christmas: 600 });
createPrice(toys.toyLandmine, { default: 800, halloween: 600, christmas: 600 });
createPrice(toys.toyGrenade, { default: 800, halloween: 600, christmas: 600 });

createPrice(toys.toyTeddy0, { default: 150, christmas: 75 }); //Teddy brown
createPrice(toys.toyTeddy1, { default: 1500, christmas: 750 }); //Teddy brown (angel)
createPrice(toys.toyTeddy2, { default: 1500, christmas: 750 }); //Teddy black
createPrice(toys.toyTeddy3, { default: 1500, christmas: 750 }); //Teddy black (angel)
createPrice(toys.toyTeddy4, { default: 2200, christmas: 1100 }); //Teddy brown (clothes)
createPrice(toys.toyTeddy5, { default: 2200, christmas: 1100 }); //Teddy black (clothes)
//createPrice(toys.toyTeddy6, { default: 3000, christmas: 1500 }); //Teddy white (clothes)

createPrice(toys.toyXmasTree0, { default: 1200, christmas: 600 });
createPrice(toys.toyXmasTree1, { default: 1200, christmas: 600 });

createPrice(toys.toyDeer0, { default: 1200, halloween: 800, christmas: 800 } );
createPrice(toys.toyDeer1, { default: 1800, christmas: 900 }); //Deer clothes

createPrice(toys.toyCandyHorns0, { default: 70, christmas: 35 }); //Single
createPrice(toys.toyCandyHorns1, { default: 700, christmas: 350 }); //Double
//createPrice(toys.toyCandyHorns2, { default: 1400, christmas: 700 }); //Multi colored

createPrice(toys.toyStar, { default: 1200, halloween: 800, christmas: 800 });

createPrice(toys.toyHalo, { default: 1200, halloween: 800, christmas: 800 });

createPrice(toys.toyKepler0, { default: 2100, halloween: 1400, christmas: 1400 });
createPrice(toys.toyKepler1, { default: 3800, halloween: 1900 }); //Halloween variant
createPrice(toys.toyKepler2, { default: 3800, christmas: 1900 }); //Xmas variant

createPrice(toys.toyPumpkin, { default: 1500, halloween: 750 });
//createPrice(toys.toyJacko, { default: 2500, halloween: 1250 });

createPrice(toys.toyBloodwing, { default: 3000, halloween: 1500 });

createPrice(toys.toySkull0, { default: 500, halloween: 250 });
//createPrice(toys.toySkull1, { default: 5000, halloween: 2500 }); //Glowing variant

createPrice(toys.toyUnicornSkull0, { default: 500, halloween: 250 });
//createPrice(toys.toyunicornSkull1, { default: 5000, halloween: 2500 }); //Glowing variant

createPrice(toys.toyBigSpider, { default: 4500, halloween: 2250 });

createPrice(toys.toyRat0, { default: 2000, halloween: 1300, christmas: 1300 }); //Gray rat
createPrice(toys.toyRat1, { default: 2500, halloween: 1650, christmas: 1650 }); //Brown rat
//createPrice(toys.toyRat2, { default: 4000, halloween: 2650, christmas: 2650 }); //Albino rat

createPrice(toys.toyRaven, { default: 2300, halloween: 1500, christmas: 1500 });
createPrice(toys.toyRadroach, { default: 2300, halloween: 1500, christmas: 1500 });
createPrice(toys.toyFirePhoenix, { default: 4000, halloween: 2650, christmas: 2650 });
//createPrice(toys.toyBalefirePhoenix, { default: 6000, halloween: 4000, christmas: 4000 });

createPrice(toys.toyCockatrice0, { default: 3000, halloween: 2000, christmas: 2000 });
//createPrice(toys.toyCockatrice1, { default: 4000, halloween: 2650, christmas: 2650 });

createPrice(toys.toyCandle0, { default: 100, halloween: 75, christmas: 75 });
createPrice(toys.toyCandle1, { default: 150, halloween: 100, christmas: 100 });
createPrice(toys.toyCandle2, { default: 150, halloween: 100, christmas: 100 });

createPrice(toys.toyStringLight0, { default: 300, christmas: 150 });
createPrice(toys.toyStringLight1, { default: 300, christmas: 150 });
createPrice(toys.toyStringLight2, { default: 300, christmas: 150 });

createPrice(toys.toySnowpile, { default: 50, christmas: 25 });
createPrice(toys.toyStarTopper, { default: 500, christmas: 250 });
createPrice(toys.toyBomb, { default: 800, halloween: 600, christmas: 600 });
createPrice(toys.toyMeat, { default: 800, halloween: 600, christmas: 600 });
createPrice(toys.toyBloatsprite0, { default: 2000, halloween: 1500, christmas: 1500 });

function createPrice(toy: Toy, pricing: Pricing) {
	return prices.push({ prices: pricing, toy });
}

prices.sort((a,b) => a.toy.index > b.toy.index ? 1 : -1);

export function createNPCPingPong(x: number, y: number, world: World, map: ServerMap) {
	//Removed since now some toys are unlock only
	//if (prices.length !== toys.toysCount) {
	//	throw new Error('Incorrectly specified toys');
	//}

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
				entity: prices[i].toy.index,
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
			if (!toys.hasToyUnlocked(trades[i].id, collectedToys)) {
				clientAvailableTrades.push({
					id: trades[i].id,
					buyPrice: trades[i].buyPrice,
					type: TradeType.Toy,
					entity: trades[i].entity,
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
