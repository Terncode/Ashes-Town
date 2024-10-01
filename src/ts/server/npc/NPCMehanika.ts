import { MessageType, UpdateFlags } from '../../common/interfaces/interfaces';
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
import { DefinedLocalization } from '../../common/localization';
import { Holiday } from '../../common/interfaces/commonInterfaces';

const NPC_NAME = 'Mehanika';
const NPC_INFO_DEFAULT = 'KBrN0c7/0X0a/1ZbXv9DSk7/hZaU/y5Qcf+0pFr/moxN/zlJX/8yNUj/NDxI/youQP82S2n/a2hm/1VST/+JgV3/Hycw/zhFV/9AVHL/mZFM/1VKQ/9XW17/Rjoy/1dLN//Ifij/Vkwv/5sik1BCAAHYIBAAPKAAn4AABwATEYxy4MoQpZwFqUsSDFlKQoADhABSYUAY5kGI4AEocFBS2QwKDXPQ4dAhGUpugwSTpAEMRjHChOK2uQIKNGwQLDGcYQALccAExGMYIQAMIQANACFAAcIAMAAIAA==';
const NPC_INFO_HALLOWEEN = 'KBjN0c7/0X0a/1ZbXv9DSk7/hZaU/0pJSv/fYiP/MjVI/zQ8SP8qLkD/Nktp/2toZv9VUk//iYFd/x8nMP84RVf/QFRy/5mRTP9VSkP/V1te/0Y6Mv9XSzf/yH4o/1ZML/+bIpNQQgAB2CAQADygAJ+AAAcAExGMcuDKEKWcBalLEgxZSkKAA4QAUmFAGOY5iKDIY6HBQQlUMCgtjUOHQHPhCLIMEkZQBDEYxwoTidKkCCjJcECwte1kAC3HABMRjGCEACyEADAAhQAHCADAACA=';
const NPC_INFO_XMAS_NEWYEAR = 'KBrN0c7/0X0a/1ZbXv9DSk7/hZaU/5MJCf/y8vL/2dnZ//////8yNUj/NDxI/youQP82S2n/a2hm/1VST/+JgV3/Hycw/zhFV/9AVHL/mZFM/1VKQ/9XW17/Rjoy/1dLN//Ifij/Vkwv/5sik1BCAAHYIBAAPKAAn4AABwATEYxy4MoQpZwFqUsSDFlKQoADhABSYUAY5kGIoMhkocFBS2QwKDXPQ4dAhGUpugwSTpAEMRjHChOK2uQIKNGwQLDGcYQALccAExGMYIQAMIQANACFAAcIAMAAIA=='; //currently same as normal outfit

export const mehanikaDialogues: SpeechDialogueDesc = {
	speech: [
		[
			{ message: DefinedLocalization.define({
				default : 'Hmm.',
				ru: 'Хмм.'}),
			type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'Arr zerr fings you kan\'t fiks viva duck teip?',
				ru: 'Есть ли что-то, что нельзя починить синей изолентой?'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'O\' a blu toch?',
				ru: 'Или паяльником?'}),
			type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'Saved my drroog viva duck teip once,',
				ru: 'Однажды спасла жизнь своего друга с помощью изоленты.'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'One piz as a bandaj,',
				ru: 'Один кусок вместо бинта,'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'One piz as a turrnicket.',
				ru: 'Один кусок вместо турникета.'}),
			type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'Up grraid o\' rrepairr?',
				ru: 'Апгрейд или ремонт?'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Vsyo zaherrachim...',
				ru: 'Всё захерачим...'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Viva blu duck teip!',
				ru: 'Синей изолентой!'}),
			type: MessageType.NPC },
			{ message: DefinedLocalization.define({
				default : 'Hahahahah',
				ru: 'Хахахахах'}),
			type: MessageType.NPC },
		],
		[
			{ message: DefinedLocalization.define({
				default : 'Trrast me, amma enginea!',
				ru: 'Трраст ми, амма энжинеа!'}),
			type: MessageType.NPC, rare: 100 },
		],

		//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
		/*[
			{ message: DefinedLocalization.define({
				default : 'Happy holidays.',
				ru: 'С наступающим.'}),
			type: MessageType.NPC, rare: 100 },
		],*/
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
	const getInfo = (holiday: Holiday) => (holiday === Holiday.Christmas || holiday === Holiday.NewYears) ? NPC_INFO_XMAS_NEWYEAR : holiday === Holiday.Halloween ? NPC_INFO_HALLOWEEN : NPC_INFO_DEFAULT;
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
			for (let i = 0; i < region.subClients.length; i++) {
				pushUpdateEntityToClient(region.subClients[i], update);
			}
		}
	};

	return npc;
}
