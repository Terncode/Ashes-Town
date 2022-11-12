import { setPonyState } from '../../common/entityUtils';
import { EntityState, Holiday, MessageType, UpdateFlags } from '../../common/interfaces';
import { encryptInfo } from '../characterUtils';
import { createRandomDialogue, Dialogue, DialogueDesc } from '../dialogues';
import { pushUpdateEntityToClient } from '../entityUtils';
import { EntityUpdateBase } from '../serverInterfaces';
import { World } from '../world';
import { createNpc } from './npcUtils/npcUtils';

const NPC_NAME = 'Overmare';
const NPC_INFO_DEFAULT = 'IBH08/SEymvxs8+4kL80TGM2W36KpMZsaGa/s043LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYCcACwiisBjoSn+AVFCuCEFgtjW/MDnvgB0YwA6MYAA6AA==';
const NPC_INFO_HALLOWEEN = 'IBX08/SEymvxs8+4kL9JSEnhYh70uCY7OztAVXVGU3SKpMZsaGa/s043LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYQgsCmOjycAEwiioClsa1X8AqCmO4IQWD4Rj8wSnOgJVrQEq1oAEqA==';
const NPC_INFO_XMAS_NEWYEAR = 'IBP08/SEymvxs8+4kL/l5eWpDg40TGM2W36KpMZsaGa/s043LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYRwwBTGMX5OAB4RRWBCVLX/AKipnBCCwa57/mCEYyBCc5AhOcgAhIA==';


const overmareDialogue: Dialogue[] = [
	{ message: 'Don\'t step on the landmines, or you might regret it...', type: MessageType.NPC },
	{ message: 'Hello there, welcome to Stable 49!', type: MessageType.NPC },
	{ message: 'Check our Help page to see all available commands!', type: MessageType.NPC }
];

const overmareDialogueChristmas: Dialogue[] = [
	...overmareDialogue,
	{ message: 'Have a nice Hearth\'s Warming!', type: MessageType.NPC },
	{ message: 'Happy holidays!', type: MessageType.NPC },
];
const overmareDialogueNewYear: Dialogue[] = [
	...overmareDialogue,
	{ message: 'Happy New Year!', type: MessageType.NPC },
];
const overmareDialogueHalloween: Dialogue[] = [
	...overmareDialogue,
	{ message: 'Have some fun on Nightmare Night!', type: MessageType.NPC },
];

export const overmareDialogueFull: DialogueDesc = {
	dialogs: overmareDialogue,
	//boop: overmareBoop,
	minTime: 12,
	maxTime: 16,
};
export const overmareDialogueFullChristmas: DialogueDesc = {
	...overmareDialogueFull,
	dialogs: overmareDialogueChristmas,
};
export const overmareDialogueFullNewYear: DialogueDesc = {
	...overmareDialogueFull,
	dialogs: overmareDialogueNewYear,
};
export const overmareDialogueFullHalloween: DialogueDesc = {
	...overmareDialogueFull,
	dialogs: overmareDialogueHalloween,
};


// const overmareBoop: Dialogue[] = [
// 	{ message: '>c<', type: MessageType.NPCThinking }
// ];


export function createNPCOvermare(x: number, y: number, world: World) {
	const getInfo = (holiday: Holiday) => {
		if (holiday === Holiday.Halloween) {
			return NPC_INFO_HALLOWEEN;
		} else if (holiday === Holiday.Christmas || holiday === Holiday.NewYears) {
			return NPC_INFO_XMAS_NEWYEAR;
		}

		return NPC_INFO_DEFAULT;
	};
	const getDialogue = (holiday: Holiday) => {
		if (holiday === Holiday.Halloween) {
			return createRandomDialogue({...overmareDialogueFullHalloween, entity: npc});
		}
		if (holiday === Holiday.Christmas) {
			return createRandomDialogue({...overmareDialogueFullChristmas, entity: npc});
		}
		if (holiday === Holiday.NewYears) {
			return createRandomDialogue({...overmareDialogueFullNewYear, entity: npc});
		}
		return createRandomDialogue({...overmareDialogueFull, entity: npc});
	};

	const npc = createNpc(x, y, NPC_NAME, getInfo(world.holiday));
	npc.state = setPonyState(npc.state, EntityState.PonySitting);
	npc.state |=  EntityState.FacingRight;

	let dialogues = getDialogue(world.holiday);
	npc.serverUpdate = (delta) => dialogues.update(delta);
	npc.onWorldStateChange = (_, __, ___, holiday) => {
		dialogues = getDialogue(holiday);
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
