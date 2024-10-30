import { EntityState, MessageType, UpdateFlags } from '../../common/interfaces/interfaces';
import { encryptInfo } from '../characterUtils';
import { createSpeechDialogue, SpeechDialogueDesc } from '../dialogues';
import { pushUpdateEntityToClient } from '../entityUtils';
import { lFoodTraderMessage } from '../localization/langMaps';
import { EntityUpdateBase, ServerMap } from '../serverInterfaces';
import { createTrade, openClientTrade } from '../trade';
import  * as inv from '../../common/inventory';
import { World } from '../world';
import { createNpc } from './npcUtils/npcUtils';
import { addTrades, TradeDescription } from '../tradeItems';
import { DefinedLocalization } from '../../common/localization';
import { Holiday } from '../../common/interfaces/commonInterfaces';

const NPC_NAME = 'Muffin Time';
const NPC_INFO_DEFAULT = 'KBW0h2L/nkAX/1EwJP/nyI7/PBwN//+lAP//////OkZi/01Ue/9HV3z/kmE6/8yGF///rhL/xmsA/8ZoAP+Ib0X/ORwP/4RwR/91m83/zOP9/0tjgf97IJUEEAAVggEAA8oACfgABgABqBWBClLAilLBClKQAAGJIADkcACCCCoCUpSdKHBIo8AAMACgFawggWDGueAAAQAAGQAA4AWEARIQsJEKQoJ0mAFZ1A==';
const NPC_INFO_HALLOWEEN = 'KBO0h2L/nkAX/1EwJP/nyI7/PBwN//+lAP9KSUr/32Ij/5JhOv/Mhhf//64S/8ZrAP/GaAD/iG9F/zkcD/+EcEf/dZvN/8zj/f9LY4H/eyCVBBAAFYIBAAPKAAn4AAYAAagVgQpSwIpSwQpSkAABiSDIdBHAAcggqAc5zoOhwSHRAADAAoBSkIIFgpbGgAAEAABkAAOAFc4DyEK6BCkKCMogBOMw';
const NPC_INFO_XMAS_NEWYEAR = 'KBW0h2L/nkAX/1EwJP/nyI7/PBwN//+lAP/l5eX/oAAZ/3gAE///////kmE6/8yGF///rhL/xmsA/8ZoAP+Ib0X/ORwP/4RwR/91m83/zOP9/0tjgf97IJUEEAAVggEAA8oACfgABgABqBWBClLAilLBClKQAAGIcGAOhCDkcACSCCtyFIcEiFQAAwAKAVrCCBYMa54AABAAAZAADgBYQBEhCwkQpCgnSYAVnUA=';

export const muffinTimeDialogues: SpeechDialogueDesc = {
	speech: [
		[
			{ message: DefinedLocalization.define({ default : 'Who wants a muffin?', ru: 'Кто хочет маффин?' }), type: MessageType.NPC },
		],
		[
			{ message: 'I baked you a pie. Oh colt, what flavour? Pie, pie, pie! 🎵', type: MessageType.NPC, rare: 50 },
		],
		[
			{ message: DefinedLocalization.define({ default : 'We have pineapple pizza!', ru: 'У нас есть пицца с ананасами!' }), type: MessageType.NPC, rare: 10 },
		],
		[
			{ message: DefinedLocalization.define({ default : 'Wheat, cocoa beans, wheat. Bam, a cookie!', ru: 'Пшеница, какао бобы, пшеница. Бум, печенька!' }), type: MessageType.NPC, rare: 75 },
		],
		[
			{ message: DefinedLocalization.define({ default : '"MRE" stands for "Meal Ready-to-Eat".', ru: '"ИРП" означает "Индивидуальный Рацион Питания".' }), type: MessageType.NPC, rare: 10 },
		],
		[
			{ message: DefinedLocalization.define({ default : 'We have a contest on who can eat the most cookies.', ru: 'У нас конкурс - кто сможет съесть больше печенья.' }), type: MessageType.NPC, rare: 75 },
			{ message: DefinedLocalization.define({ default : 'For a long time, the record was 36.', ru: 'Долгое время рекордом было 36 печенюх.' }), type: MessageType.NPC },
			{ message: DefinedLocalization.define({ default : 'But since recently, the record is now 37.', ru: 'Но недавно его побили, новый рекорд - 37.' }), type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({ default : 'You wouldn\'t sell me food from these walkin\' stinky zombies, would you?', ru: 'Надеюсь мне не продают еду с грязных ходячих полутрупов...' }), type: MessageType.NPC, rare: 100 },
		],
	],
	maxTime: 50, // seconds
	minTime: 20, //
};

export const foodItemTrade: TradeDescription[] = [
	{ id: inv.invApple.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invAppleGreen.hash,    sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invLemon.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invLime.hash,  	     sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invCarrot.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invPotato.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invRadish.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invPumpkinSlice.hash,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	// { id: inv.invCookie.hash,     sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCookie2.hash,    sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCandyCane.hash,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCandyCane2.hash, sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	//{ id: inv.invPizzaSpoiled.hash,sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invOrange.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invBanana.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invPear.hash,          sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invMango.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invGrapes.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 8} },
	{ id: inv.invGrapes2.hash,       sellPrice: { percentage: 0.3 }, buyPrice: { max: 8} },
	{ id: inv.invMuffin.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invChicken.hash,       sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invTeapot.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invCondensedMilk.hash, sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	//{ id: inv.invMug.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invMRE.hash,           sellPrice: { percentage: 0.3 }, buyPrice: { max: 10} },
	{ id: inv.invPizza1.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 10} },
	{ id: inv.invPizza2.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 10} },
	{ id: inv.invBurger.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 10} },
];
addTrades(...foodItemTrade);

export function createNPCMuffinTime(x: number, y: number, map: ServerMap, world: World) {
	const getInfo = (holiday: Holiday) => (holiday === Holiday.Christmas || holiday === Holiday.NewYears) ? NPC_INFO_XMAS_NEWYEAR : holiday === Holiday.Halloween ? NPC_INFO_HALLOWEEN : NPC_INFO_DEFAULT;
	const trader = createTrade(x, y, map);
	trader.updateTrades(foodItemTrade, lFoodTraderMessage);

	const npc  = createNpc(x, y, NPC_NAME, getInfo(world.holiday), {
		interact: {
			fn: client => openClientTrade(client, trader.trader),
			interactType: 'right',
		}
	});

	npc.state |=  EntityState.FacingRight;

	const dialogue = createSpeechDialogue({
		...muffinTimeDialogues,
		entity: npc,
	});

	npc.serverUpdate = delta => dialogue.update(delta);

	npc.onWorldStateChange = (_, __, ___, holiday) => {
		npc.encryptedInfoSafe = encryptInfo(getInfo(holiday));
		const region = npc.region;
		if (region) {
			const update: EntityUpdateBase ={
				entity: npc,
				flags: UpdateFlags.State | UpdateFlags.Info
			};
			for (let i = 0; i < region.subClients.length; i++) {
				pushUpdateEntityToClient(region.subClients[i], update);
			}
		}
	};

	return npc;
}
