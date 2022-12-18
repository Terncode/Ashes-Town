import { EntityState, Holiday, MessageType, UpdateFlags } from '../../common/interfaces';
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

const NPC_NAME = 'Muffin Time';
const NPC_INFO_DEFAULT = 'IBS0h2KeQBdRMCTnyI48HA3///86RmJNVHtHV3ySYTrMhhf/rhLGawDGaACIb0U5HA+EcEd1m83M4/1LY4F7IJUEEAAVggEAA24AJ+AAYAB0FIQsEpSwilKCkADE4AHIQqAhCEGQjhIk0AAwAoBUoIQWC2NdgBXvBAhCviQpCglOQAUlQA==';
const NPC_INFO_HALLOWEEN = 'IBK0h2KeQBdRMCTnyI48HA1KSUrfYiOSYTrMhhf/rhLGawDGaACIb0U5HA+EcEd1m83M4/1LY4F7IJUEEAAVggEAA24AJ+AAYAB0FIQsEpSwilKCkMhjk4AGIQqAYxjHMjhIY8AAwAoBQgIQWCVLZgBWtA4hCteQpCghGAAShIA=';
const NPC_INFO_XMAS_NEWYEAR = 'IBS0h2KeQBdRMCTnyI48HA3l5eWgABl4ABP///+SYTrMhhf/rhLGawDGaACIb0U5HA+EcEd1m83M4/1LY4F7IJUEEAAVggEAA24AJ+AAYAB0FIQsEpSwilKCOGAMc5zE4AIIQrcdKOEh0wADACgFSghBYLY12AFe8ECEK+JCkKCU5ABSVA==';

export const muffinTimeDialogues: SpeechDialogueDesc = {
	speech: [
		[
			{ message: 'Who wants a muffin?', type: MessageType.NPC},
		],
		[
			{ message: 'I baked you a pie. Oh colt, what flavour? Pie, pie, pie! 🎵', type: MessageType.NPC, rare: 50},
		],
		[
			{ message: 'We have pineapple pizza!', type: MessageType.NPC, rare: 10},
		],
		[
			{ message: 'Wheat, cocoa beans, wheat. Bam, a cookie!', type: MessageType.NPC, rare: 75},
		],
		[
			{ message: '"MRE" stands for "Meal Ready-to-Eat".', type: MessageType.NPC, rare: 10},
		],
		[
			{ message: 'We have a contest on who can eat the most cookies.', type: MessageType.NPC, rare: 75},
			{ message: 'For a long time, the record was 36.', type: MessageType.NPC},
			{ message: 'But since recently, the record is now 37.', type: MessageType.NPC},
		],
		[
			{ message: 'You wouldn\'t sell me food from these walkin\' stinky zombies, would you?', type: MessageType.NPC, rare: 100}, // super rare
		],
	],
	maxTime: 50, // seconds
	minTime: 20, //
};

export const foodItemTrade: TradeDescription[] = [
	{ id: inv.invApple.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invAppleGreen.hash,    sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invLemon.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invLime.hash,  	       sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invCarrot.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCookie.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCookie2.hash,       sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCandyCane.hash,     sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	// { id: inv.invCandyCane2.hash,    sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	//{ id: inv.invPizzaSpoiled.hash,  sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invOrange.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invBanana.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invPear.hash,          sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invMango.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invGrapes.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 8} },
	{ id: inv.invGrapes2.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 8} },
	{ id: inv.invMuffin.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 3} },
	{ id: inv.invChicken.hash,       sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invTeapot.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invCondensedMilk.hash, sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	//{ id: inv.invMug.hash,           sellPrice: { percentage: 0.3 }, buyPrice: { max: 5} },
	{ id: inv.invMRE.hash,           sellPrice: { percentage: 0.3 }, buyPrice: { max: 10} },
	{ id: inv.invPizza1.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { max: 10} },
	{ id: inv.invPizza2.hash,        sellPrice: { percentage: 0.3 }, buyPrice: { max: 10} },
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
			for (let i = 0; i < region.clients.length; i++) {
				pushUpdateEntityToClient(region.clients[i], update);
			}
		}
	};

	return npc;
}
