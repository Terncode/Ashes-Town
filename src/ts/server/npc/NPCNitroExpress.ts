import { cigar2 } from '../../common/entities';
import { Action, EntityState, MessageType, UpdateFlags } from '../../common/interfaces/interfaces';
import { createSpeechDialogue, Dialogue, SpeechDialogueDesc } from '../dialogues';
import { pushUpdateEntityToClient, sendAction } from '../entityUtils';
import { lGunsTraderMessage } from '../localization/langMaps';
import { SeededMath } from '../seededMath';
import { EntityUpdateBase, ServerMap } from '../serverInterfaces';
import { createTrade, getDaySeed, openClientTrade, removeTrader } from '../trade';
import  * as inv from '../../common/inventory';
import { addTrades, TradeDescription } from '../tradeItems';
import { World } from '../world';
import { createNpc } from './npcUtils/npcUtils';
import { setPonyState } from '../../common/entities/entityUtils';
import { DefinedLocalization } from '../../common/localization';
import { onEveryHour } from '../utils/timeSync';
import { random } from '../../common/utils';
import { Season, Holiday } from '../../common/interfaces/commonInterfaces';

const NPC_NAME = 'Nitro Express';
const DEFAULT_INFO = 'IBJ3aE+Iq1JlU0GjgmJIPDFRQDA9PT2eg2QnPRs3VkElQy8qOiY1Rje4n3gnPihMZ04cOR49XkB7AJUEIAAcwgE1ABPwADAAPIMAMhTEyBgTkGOSGdRBAIAjBQSpcUAMRRUBrnwjKGAHBBAIAA==';
const WINTER_SPRING_INFO = 'IBN3aE+Iq1JlU0GjgmJIPDFRQDA9PT2eg2TGsXInPRs3VkElQy8qOiY1Rje4n3gnPihMZ04cOR49XkB7AJUEIAAIwgE1ABPwADAAPIMAMhTEyBgTkGOSGdRBAICmAEowUFLZFADUUVAc+EZTgigHRc5IQQCA';


const nitroExpressDialogues: SpeechDialogueDesc = {
	speech: [
		[
			{ message: DefinedLocalization.define({
				default : 'If I\'ll hear you calling cartridges "bullets", I\'ll give you one for free, right between your eyes.',
				ru: 'Если я услышу как ты назовёшь "патрон" "пулей", я всажу тебе одну прямо промеж твоих глаз.' }),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Shell is something you load inside a shotgun.',
				ru: '"ПП" означает пистолет-пулемёт. И в них используются патроны пистолетного калибра.' }),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Slug is what\'s sometimes loaded inside that shell. A bullet, so to say.',
				ru: 'Отсюда и название. Ну и стреляет быстро.' }),
			type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'Revolvers aren\'t pistols.',
				ru: 'Магазины и обоймы это совершенно разные вещи.' }),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Magazines and clips are two different things, too.',
				ru: 'Винтовка, ружьё, карабин — тоже.' }),
			type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'Semi-auto means one shot per one pull.',
				ru: 'Полуавтомат означает один выстрел за нажатие.' }),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Doesn\'t matter how long you pull it, it will only shoot once until the next pull.',
				ru: 'Неважно, как долго ты будешь держать спуск — оружие выстрелит только при следующем нажатии.' }),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Full-auto means it shoots as long as you pull. Fun, but mostly inconvenient.',
				ru: 'Автоматический — стреляет, пока спуск удерживают. Весело, но не очень полезно.' }),
			type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'Gas masks don\'t protect you from smoke.',
				ru: 'Противогазы не защищают от дыма.' }),
			type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'You can\'t expect Lightbringer to do all the work.',
				ru: 'Нельзя же рассчитывать, что Дарительница Света сделает все за нас.' }),
			type: MessageType.NPC, rare: 50 },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'An armed society is a polite society.',
				ru: 'Вооружённое общество — вежливое общество.' }),
			type: MessageType.NPC, rare: 75 },
		],


		//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
		/*[
			{ message: DefinedLocalization.define({
				default : 'Happy Hearth\'s Warming.',
				ru: 'С наступающими праздниками.' }),
			type: MessageType.NPC, rare: 75 },
		],*/
	],
	maxTime: 50,
	minTime: 20,
};
const nitroExpressDialogueChristmas: Dialogue[] = [
	{ message: 'Happy Hearth\'s Warming.', type: MessageType.NPC, rare: 75},
];

const nitroExpressDialogueFullChristmas: SpeechDialogueDesc = {
	speech: [...nitroExpressDialogues.speech, ...(nitroExpressDialogueChristmas.map(e => [e]))],
	maxTime: nitroExpressDialogues.maxTime,
	minTime: nitroExpressDialogues.minTime,
};

export const meleeWeaponsTrade: TradeDescription[] = [
	{ id: inv.invKnife.hash,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} },
	{ id: inv.invKnife2.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} },
	{ id: inv.invRazor.hash,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} },
	{ id: inv.invCleaver.hash, sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} },
	{ id: inv.invBoard.hash,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} },

	// { id: inv.invPoolcue.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 1, max: 5} }, // available in saloon

	{ id: inv.invBat.hash,           sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invBat2.hash,          sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invBat3.hash,          sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },
	{ id: inv.invBoard2.hash,        sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 8} },

	//{ id: inv.invWrench.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	// { id: inv.invBaton.hash,         sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	// { id: inv.invKitchenKnife.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invHatchet.hash,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invHatchet2.hash,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invMachete2.hash,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invSickle.hash,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invKnifeSpear.hash,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invSpear.hash,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	// { id: inv.invPan.hash,           sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	// { id: inv.invPan2.hash,          sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },

	{ id: inv.invSledgeHammer.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invFireAxe.hash,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invGolfclub.hash,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invHockeyStick.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invKatana.hash,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invMachete.hash,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },

	{ id: inv.invElectroProd.hash,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 25, max: 35} },

	{ id: inv.invRipper.hash,       sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },
	{ id: inv.invNukaSign.hash,    sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },
	{ id: inv.invSparkleSign.hash, sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },
	{ id: inv.invStopSign.hash,    sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },

	//{ id: inv.invScythe.id,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 60, max: 90} },
];

addTrades(...meleeWeaponsTrade);

export const rangedWeaponsTrade: TradeDescription[] = [
	{ id: inv.invFlareGun.hash,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 5} },
	{ id: inv.invDiyPistol.hash,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 5} },
	{ id: inv.invDiyRevolver.hash, sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 5} },
	{ id: inv.invDiySmg.hash,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 3, max: 5} },
	{ id: inv.inv10mmPistol.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.inv10mmSmg.hash,     sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 8} },
	{ id: inv.inv127mmPistol.hash, sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.inv9mmPistol.hash,   sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 8} },
	{ id: inv.inv9mmSmg.hash,      sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 8} },
	{ id: inv.inv44magnum.hash,    sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 8} },

	{ id: inv.invLaserPistol.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },
	{ id: inv.invPlasmaPistol.hash, sellPrice: { percentage: 0.3 }, buyPrice: {min: 30, max: 50} },
];

addTrades(...rangedWeaponsTrade);

export const explosiveWeapons: TradeDescription[] = [
	{ id: inv.invMolotov.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invDynamite.hash, sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
	{ id: inv.invGrenade.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 10, max: 20} },
];

addTrades(...explosiveWeapons);

export function createNPCNitroExpress(x: number, y : number, map: ServerMap, world: World) {
	const getInfo = (season: Season) => {
		if (season === Season.Winter || season === Season.Spring) {
			return WINTER_SPRING_INFO;
		}
		return DEFAULT_INFO;
	};
	const traderMethods = createTrade(x, y, map);

	const updateTrades = () => {
		const seededRandomizer = new SeededMath(getDaySeed());
		const trades = traderMethods.trader.trades;
		const melee = meleeWeaponsTrade.filter(e => !trades.find(t => t.id === e.id)).sort(() => seededRandomizer.random() > 0.5 ? 1 : -1);
		const ranged = rangedWeaponsTrade.filter(e => !trades.find(t => t.id === e.id)).sort(() => seededRandomizer.random() > 0.5 ? 1 : -1);
		const explosive = explosiveWeapons
			.filter(e => /*!trades.find(t => t.id === e.id) */ e) // need to have more than 3 explosive items;
			.sort(() => seededRandomizer.random() > 0.5 ? 1 : -1);
		melee.length = 2;
		ranged.length = 4;
		explosive.length = 2;

		traderMethods.updateTrades([...melee, ...ranged, ...explosive], lGunsTraderMessage, seededRandomizer);
	};

	updateTrades();

	const getDialogues = (holiday: Holiday) => {
		if (holiday === Holiday.Christmas) {
			return createSpeechDialogue({...nitroExpressDialogueFullChristmas, entity: npc});
		}
		return createSpeechDialogue({...nitroExpressDialogues, entity: npc});
	};

	const timer = onEveryHour(() => updateTrades());

	const npc = createNpc(x, y, NPC_NAME, getInfo(world.season), {
		interact: {
			fn: client => openClientTrade(client, traderMethods.trader),
			interactType: 'down',
		},
		hold: cigar2.type,
	});
	npc.state = setPonyState(npc.state, EntityState.PonySitting);
	let dialogue = getDialogues(world.holiday);

	npc.onWorldStateChange = () => {
		dialogue = getDialogues(world.holiday);
		const region = npc.region;
		if (region) {
		    const update: EntityUpdateBase ={
		        entity: npc,
		        flags: UpdateFlags.State
		    };
		    for (let i = 0; i < region.subClients.length; i++) {
		        pushUpdateEntityToClient(region.subClients[i], update);
		    }
		}
	};

	npc.destroy = () => {
		timer.destroy();
		removeTrader(traderMethods.trader);
	};


	let sleepUntil = 0;
	let yawn = 5;

	npc.serverUpdate = (delta, now) => {
		dialogue.update(delta);
		yawn -= delta;

		if (yawn < 0) {
			sendAction(npc, Action.Yawn);
			yawn = random(40, 180);
		}

		if (sleepUntil > now)
			return;
	};
	return npc;
}
