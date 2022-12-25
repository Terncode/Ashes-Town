import { Holiday, MessageType, UpdateFlags } from '../../common/interfaces';
import { encryptInfo } from '../characterUtils';
import { createSpeechDialogue, SpeechDialogueDesc } from '../dialogues';
import { pushUpdateEntityToClient } from '../entityUtils';
import { lMechanicTraderMessage } from '../localization/langMaps';
import { EntityUpdateBase, ServerMap } from '../serverInterfaces';
import { createTrade, openClientTrade } from '../trade';
import  * as inv from '../../common/inventory';
import { World } from '../world';
import { createNpc } from './npcUtils/npcUtils';
import { addTrades, TradeDescription } from '../tradeItems';

const NPC_NAME = 'Mehanika';
const NPC_INFO_DEFAULT = 'IBrN0c7RfRpWW15DSk6FlpQuUHG0pFqajE05SV8yNUg0PEgqLkA2S2lraGZVUk+JgV0fJzA4RVdAVHKZkUxVSkNXW15GOjJXSzfIfihWTC+bIpNQQgAB2CAQADxgAn4AAHAExGMdcMoQpbgWpSyQxZSkUADiAFTFAGOZBicAEowUFLZGCg1z0cdAhGUpuhhJOkBDEYxxROK2uQQo0bCCwxnGEALccATEYxgiADCIANACKABxACA=';
const NPC_INFO_XMAS_NEWYEAR = 'IBrN0c7RfRpWW15DSk6FlpSTCQny8vLZ2dn///8yNUg0PEgqLkA2S2lraGZVUk+JgV0fJzA4RVdAVHKZkUxVSkNXW15GOjJXSzfIfihWTC+bIpNQQgAB2CAQADxgAn4AAHAExGMdcMoQpbgWpSyQxZSkUADiAFTFAGOZBiUMhkowUFLZGCg1z0cdAhGUpuhhJOkBDEYxxROK2uQQo0bCCwxnGEALccATEYxgiADCIANACKABxACA'; //currently same as normal outfit

export const mehanikaDialogues: SpeechDialogueDesc = {
	speech: [
		[
			{ message: 'Hmm.', type: MessageType.NPC},
		],
		[
			{ message: 'Arr zerr fings you kan\'t fiks viva duck teip?', type: MessageType.NPC},
			{ message: 'O\' a blu toch?', type: MessageType.NPC},
		],
		[
			{ message: 'Saved my drroog viva duck teip once,', type: MessageType.NPC},
			{ message: 'One piz as a bandaj,', type: MessageType.NPC},
			{ message: 'One piz as a turrnicket.', type: MessageType.NPC},
		],
		[
			{ message: 'Up grraid o\' rrepairr?', type: MessageType.NPC},
			{ message: 'Vsyo zaherrachim...', type: MessageType.NPC},
			{ message: 'Viva blu duck teip!', type: MessageType.NPC},
			{ message: 'Hahahahah', type: MessageType.NPC},
		],
		[
			{ message: 'Trrast me, amma enginea!', type: MessageType.NPC, rare: 100}, // super rare
		],
	],
	maxTime: 360, // seconds
	minTime: 180, //
};

export const mechanixItemTrade: TradeDescription[] = [
	{ id: inv.invWrench.hash,  sellPrice: { percentage: 0.3 }, buyPrice: {min: 5, max: 10} },
	{ id: inv.invDuctTape.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { min: 5, max: 10} },
	{ id: inv.invBlowtorch.hash,         sellPrice: { percentage: 0.3 }, buyPrice: { min: 3, max: 5} },
];
addTrades(...mechanixItemTrade);

export function createNPCMehanika(x: number, y: number, map: ServerMap, world: World) {
	const getInfo = (holiday: Holiday) => (holiday === Holiday.Christmas || holiday === Holiday.NewYears) ? NPC_INFO_XMAS_NEWYEAR : NPC_INFO_DEFAULT;
	const trader = createTrade(x, y, map);
	trader.updateTrades(mechanixItemTrade, lMechanicTraderMessage);

	const npc  = createNpc(x, y, NPC_NAME, getInfo(world.holiday), {
		interact: {
			fn: client => openClientTrade(client, trader.trader),
			interactType: 'left',
		}
	});

	const dialogue = createSpeechDialogue({
		...mehanikaDialogues,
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
