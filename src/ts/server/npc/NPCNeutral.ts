import { EntityState, MessageType, Point, Season } from '../../common/interfaces';
import { DefinedLocalization } from '../../common/localization';
import { random } from '../../lodash';
import { createRandomDialogue, Dialogue, DialogueDesc } from '../dialogues';
import { setEntityAnimation, updateEntityState, updateEntityVelocity } from '../entityUtils';
import { createNpc } from './npcUtils/npcUtils';
import { World } from '../world';

const NPC_NAME_SIHAYHAMO = 'Sihayhamo';
const NPC_NAME_AAA1 = 'NAME 111';
const NPC_NAME_AAA2 = 'NAME 222';
const NPC_INFO_SIHAYHAMO = 'ICFHPjimTU3/AADnsln44eHkn5+NTEz24eHlvb+vZmmNTVDMqqpkKSnekpK0a2tANS5CNSNmV0MtJiZQRzxAOC0yMCYjHxnr0dHFk5MjICCRXQBEODRPT08iIiKKPTSVhW9nS0N+gJIAdAQAg5oAJ/8EACYgUBRh/kGwIJKL/GQhhvREwBFOP9DCQFDhgIIJwgADCwEiKWRQAnohIorywuklvgABfAbAMMsMM/EEKKbXIAABlsFAbcddef/ggJBDkEJFVNBCRVTA';
const NPC_INFO_BBB1 = 'JAzN0c7/0X0a/1ZbXv9DSk7/hZaM/y5Qcf+5t1P/Okti/0BZff+JgV3/Hycw/2toZv97IJUEIAAdhAgA8oAE/AAA4ATEzOXDKIqzgWqrEhgUVFIUAHCAFJilmcjgBBDACUOOgVcROQYSS8AhiZmIEAkAFucAJiZmAACFABwgBgACAA==';
const NPC_INFO_BBB2 = 'IA9hSmyaRaT/rq5CeUdrWU87MCW+sqKxoKNANSovLy8lJSUbIxUwJBlNO1ZYTDyXhLKgqAADqIEByQAT/4ABwAD3gBOIA5IBg0igFZ4j5OAE0YKFVfigDKOEk7wADgGYdwj4hAGAIIAd4A==';
// Memorial
// here lies Death Grip 2020-2020 A9hSmyaRaT/rq5CeUdrWU87MCW+sqKxoKNANSovLy8lJSUbIxUwJBlNO1ZYTDyXhLKgqAADqIEByQAT/4ABwAD3gBOIA5IBg0igFZ4j5OAE0YKFVfigDKOEk7wADgGYdwj4hAGAIIAd4A=='
// May she haunt players


export const sihayhamoDialogue: Dialogue[] = [
	{ message: DefinedLocalization.define({ default : 'You talk the talk. Do you walk the walk?', ru: 'Я не имею права выносить решения, руководствуясь душевными порывами. Я не поэт.'}), type: MessageType.NPC },
	{ message: DefinedLocalization.define({ default : 'If we\'re lucky, we do what\'s necessary, then we die.', ru: 'Если повезёт, мы перед смертью выполним свой долг.'}), type: MessageType.NPC },
	{ message: DefinedLocalization.define({ default : 'I\'m not stuck down here with you. You\'re stuck down here with me.', ru: 'За меня не волнуйся, я свою работу знаю.'}), type: MessageType.NPC },
	{ message: DefinedLocalization.define({ default : 'When you dream about bad things happening, it means you\'re still fighting and you\'re still alive.\nIt\'s when you start to dream about good things that you should start to worry.', ru: 'С Пустошами ведь так: с хабаром вернулся — чудо, живой вернулся — удача,\nпатрульная пуля — везенье, а всё остальное — судьба...'}), type: MessageType.NPC, rare: 50 },
	{ message: DefinedLocalization.define({ default : 'When she says jump, I jump! When she says fight, I fight!\nIf she tells me to die for my contract, then I will certainly die!', ru: 'Если она скажет прыгать, буду прыгать! Скажет драться, буду драться!\nСкажет умереть за мой контракт, умру без разговоров!'}), type: MessageType.NPC, rare: 50 },
];
const sihayhamoDialogueWinter: Dialogue[] = [
	...sihayhamoDialogue,
	{ message: DefinedLocalization.define({ default : 'Patrolling the Equestria almost makes you wish for nuclear summer.', ru: 'Походишь патрулём по Эквестрии, поневоле затоскуешь о ядерном лете.'}), type: MessageType.NPC },
];
const sihayhamoDialogueSummer: Dialogue[] = [
	...sihayhamoDialogue,
	{ message: DefinedLocalization.define({ default : 'Patrolling the Equestria almost makes you wish for nuclear summer.', ru: 'Походишь патрулём по Эквестрии, поневоле затоскуешь о ядерной зиме.'}), type: MessageType.NPC },
];


export const sihayhamoDialogueFull: DialogueDesc = {
	dialogs: sihayhamoDialogue,
	minTime: 30,
	maxTime: 60,
};
export const sihayhamoDialogueFullWinter: DialogueDesc = {
	...sihayhamoDialogueFull,
	dialogs: sihayhamoDialogueWinter,
};
export const sihayhamoDialogueFullSummer: DialogueDesc = {
	...sihayhamoDialogueFull,
	dialogs: sihayhamoDialogueSummer,
};

export function createNPCNeutral(waypoints: Point[], type: 'sihayhamo' | '2' | '3', world: World) {
	const { x, y } = waypoints[0];
	const npc = type === 'sihayhamo' ? createNpc(x, y, NPC_NAME_SIHAYHAMO, NPC_INFO_SIHAYHAMO) : type === '2' ? createNpc(x, y, NPC_NAME_AAA1, NPC_INFO_BBB1) :  createNpc(x, y, NPC_NAME_AAA2, NPC_INFO_BBB2);

	npc.wayPoints = waypoints;
	const npcSpeed = 1.75;
	let waypoint = 0;
	let sleepUntil = 0;
	let headTurn = 5;
	let headTurned = 666;

	const getDialogues = (season: Season) => {
		if (type === 'sihayhamo') {
			if (season === Season.Winter) {
				return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
			}
			if (season === Season.Spring) {
				return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
			}
			return createRandomDialogue({...sihayhamoDialogueFullSummer, entity: npc});
		} else if (type === '2') {
			if (season === Season.Winter) {
				return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
			}
			if (season === Season.Spring) {
				return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
			}
			return createRandomDialogue({...sihayhamoDialogueFullSummer, entity: npc});
		} else { //3
			if (season === Season.Winter) {
				return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
			}
			if (season === Season.Spring) {
				return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
			}
			return createRandomDialogue({...sihayhamoDialogueFullSummer, entity: npc});
		}
	};
	let dialogue = getDialogues(world.season);


	npc.onWorldStateChange = () => {
		dialogue = getDialogues(world.season);
	};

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

