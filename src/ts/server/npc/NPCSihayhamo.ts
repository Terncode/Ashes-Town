import { EntityState, MessageType, Point } from '../../common/interfaces';
import { random } from '../../lodash';
import { createRandomDialogue, DialogueDesc } from '../dialogues';
import { setEntityAnimation, updateEntityState, updateEntityVelocity } from '../entityUtils';
import { createNpc } from './npcUtils/npcUtils';

const NPC_NAME = 'Sihayhamo';
const NPC_INFO = 'ICFHPjimTU3/AADnsln44eHkn5+NTEz24eHlvb+vZmmNTVDMqqpkKSnekpK0a2tANS5CNSNmV0MtJiZQRzxAOC0yMCYjHxnr0dHFk5MjICCRXQBEODRPT08iIiKKPTSVhW9nS0N+gJIAdAQAg5oAJ/8EACYgUBRh/kGwIJKL/GQhhvREwBFOP9DCQFDhgIIJwgADCwEiKWRQAnohIorywuklvgABfAbAMMsMM/EEKKbXIAABlsFAbcddef/ggJBDkEJFVNBCRVTA';
// Memorial
// here lies Death Grip 2020-2020 A9hSmyaRaT/rq5CeUdrWU87MCW+sqKxoKNANSovLy8lJSUbIxUwJBlNO1ZYTDyXhLKgqAADqIEByQAT/4ABwAD3gBOIA5IBg0igFZ4j5OAE0YKFVfigDKOEk7wADgGYdwj4hAGAIIAd4A=='
// May she haunt players


export const sihayhamoDialogues: DialogueDesc = {
	dialogs: [
		{ message: 'Patrolling the Equestria almost makes you wish for nuclear summer.', type: MessageType.NPC},
		{ message: 'You talk the talk. Do you walk the walk?', type: MessageType.NPC},
		{ message: 'If we\'re lucky, we do what\'s necessary, then we die.', type: MessageType.NPC},
		{ message: 'I\'m not stuck down here with you. You\'re stuck down here with me.', type: MessageType.NPC},
		{ message: 'When you dream about bad things happening, it means you\'re still fighting and you\'re still alive.\nIt\'s when you start to dream about good things that you should start to worry.', type: MessageType.NPC, rare: 50},
		{ message: 'When she says jump, I jump! When she says fight, I fight!\nIf she tells me to die for my contract, then I will certainly die!', type: MessageType.NPC, rare: 50},
	],
	minTime: 30,
	maxTime: 60,
};

export function createNPCSihayhamo(waypoints: Point[]) {
	const { x, y } = waypoints[0];
	const npc = createNpc(x, y, NPC_NAME, NPC_INFO);
	npc.wayPoints = waypoints;
	const npcSpeed = 1.75;
	let waypoint = 0;
	let sleepUntil = 0;
	let headTurn = 5;
	let headTurned = 666;

	const dialogue = createRandomDialogue({
		...sihayhamoDialogues,
		entity: npc,
	});


	npc.serverUpdate = (delta, now) => {
		dialogue.update(delta);
		headTurn -= delta;
		headTurned -= delta;

		if (headTurn < 0) {
			updateEntityState(npc, npc.state ^ EntityState.HeadTurned);
			headTurn = 666;
			headTurned = random(1, 4);
		}
		if (headTurned < 0) {
			updateEntityState(npc, npc.state ^ EntityState.HeadTurned);
			headTurn = random(10, 30);
			headTurned = 666;
		}

		if (sleepUntil > now)
			return;

		let { x, y } = waypoints[waypoint];

		const reachedX = Math.abs(npc.x - x) < 0.2;
		const reachedY = Math.abs(npc.y - y) < 0.2;

		if (reachedX && reachedY) {
			const rand = Math.random();
			updateEntityVelocity(npc, 0, 0, now);

			if (rand < 0.9) {
				//updateEntityState(entity, EntityState.PonyLying);
				sleepUntil = now + 2;
			} else {
				waypoint = (waypoint + 1) % waypoints.length;
				sleepUntil = now + random(4, 6, true);
			}
		} else {
			const vx = reachedX ? 0 : (x < npc.x ? -npcSpeed : npcSpeed);
			const vy = reachedY ? 0 : (y < npc.y ? -npcSpeed : npcSpeed);

			if (npc.vx !== vx || npc.vy !== vy) {
				updateEntityVelocity(npc, vx, vy, now);
				setEntityAnimation(npc, EntityState.PonyWalking, vx === 0 ? undefined : vx > 0);
			}
		}
	};
	return npc;
}

