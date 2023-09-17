import { Action, EntityState, MessageType, Point, Season } from '../../common/interfaces';
import { DefinedLocalization } from '../../common/localization';
import { random } from '../../lodash';
import { createRandomDialogue, Dialogue, DialogueDesc } from '../dialogues';
import { sendAction, setEntityAnimation, updateEntityState, updateEntityVelocity } from '../entityUtils';
import { createNpc } from './npcUtils/npcUtils';
import { World } from '../world';
import { cigar2, crowbar, machetev1 } from '../../common/entities';

const NPC_NAME_SIHAYHAMO = 'Sihayhamo';
const NPC_NAME_AAA1 = 'NAME BROWN';
const NPC_NAME_AAA2 = 'NAME PINK';
const NPC_NAME_AAA3 = 'NAME Z';
const NPC_NAME_AAA4 = 'NAME BATTY';
const NPC_NAME_AAA5 = 'NAME GREEN';
const NPC_INFO_SIHAYHAMO = 'ICFHPjimTU3/AADnsln44eHkn5+NTEz24eHlvb+vZmmNTVDMqqpkKSnekpK0a2tANS5CNSNmV0MtJiZQRzxAOC0yMCYjHxnr0dHFk5MjICCRXQBEODRPT08iIiKKPTSVhW9nS0N+gJIAdAQAg5oAJ/8EACYgUBRh/kGwIJKL/GQhhvREwBFOP9DCQFDhgIIJwgADCwEiKWRQAnohIorywuklvgABfAbAMMsMM/EEKKbXIAABlsFAbcddef/ggJBDkEJFVNBCRVTA';
const NPC_INFO_BBB1 = 'JBaMbk3/AHMK/044MP9hQDT/d05A/5hhTf//pQD/OCUl/ygZGf9TOS//OiQc/2lcPP9AIyH/aUo8/1UwJ/9FRUX/RTIy/2NKMf9AKSn/Mx4e/4NkQ/////8A74W7AEgAjCAWUACf/AAHEAHFBoAyFMQf8aGAGQpB/gg0AhTFIP9AgHAAA9CBQGQvhQoISnkKMil8KJgkKE/BhoDGNc8P8KAEY4CCIJ8YhhFKU/BhKngGEDLQwUEzp0CAYCAAMgwAmAEAAD0AZhWtrHawAA==';
const NPC_INFO_BBB2 = 'JCD/pPv/T238/7nDz/+p3/z/2/P///+lAP9SQED/QFV1/zU4S/9UaYT/NT5L/z9Nb/+5xW3/V0gz/0A3Kv82MCf/Zj8Y/0ZTdP8wMTT/76Ak/2xoZv83LUn/t4C1/99pAP//rhL//8cA///DAP8wKir/uwCv/5QAu/90ALv/TQC7/5+Eo1BCAADUEAIAPKABP/gADgADmA3oQX+YDOi/iQzov4EA0AABoSIAHxwAIoYKBJRfggqGG+MAwOPQR+HEgkmp4AqCSq3gDMVwQfCCCwYZab8AggA5gwA5QYAcgEAABqAAPIDrrzwDwADwD4AD7z4Dz78AD8A=';
const NPC_INFO_BBB3 = 'JBartrL/XwAA/zc5O/9OTk7/c3Nz//+lAP8iJCj/NDU4/1VCJP80OEH/QkRR/yQoMP8bHSP/Pj4+/5FdAP9EODT/T09P/yotNP8lJC7/////AFUYGGxVGBjC6wCQAEgAzCAWUACfgAAOAAKiDQCEKUhYsMAQpSEIAAGKcMAc50JJgJDoggAiGCgpbIUANkQkQeLC6QeCAMAhiMYxBAEgAt3QAcVGMY0qBg+EYwICSmQQSHQgwkOgAQAAMgIwFKVpYAA=';
const NPC_INFO_BBB4 = 'JBhVWmn/e0S3/9/E//9fLy//sLD6/7C2+v+wzPr/sOT6/046nv8sMDv//6UA/49MnP8eFj7/R0o0/yQpIf9CSjT/4+OW/xQzFf+rXb3/Z3ZE/y8zFP9RXTz/o6Vc/4xdl//DAJsKhBAAjqEAgDygAT8AAYEUiEJLkLApjoqAwBUoOWLDAFOg5UEAqoAALEEAGRgAbHAByCAD4UAQhgIRlOFChStYA0G5zggA0GELWgAgQCggkvgAIQ0G5zoAALQABAA=';
const NPC_INFO_BBB5 = 'JB2mm3P/WU0//0Y7Lv/+x8f/c2xV/1GYSv86ezT//6UA/zZLOv9UbFT/SlJH/zM+Mf8xQC7/U25T/zdANP85QzX/8osB/zg4NP/y1gH/KTgo/xlWAP9gWkb/YTk5/1s8Jv9xVjv/IjMl/////wBKKCi6cz09uuoIgsRIAJQgEMmUACfgADABQKEM+IhjywinmxFOQAAQSYoBKkqSkQAmOAC4IJEhhgoMa6FAD5IFAhGU6ViAkUmDCVcAZhYoQiAAJAGm7wA4nAcgQIA0QYA0gwBogACQAAQgIUDe+d70AA==';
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

export function createNPCNeutral(waypoints: Point[], type: 'sihayhamo' | 'brown' | 'pink' | 'zeb' | 'batty' | 'green', world: World) {
	const { x, y } = waypoints[0];
	const npc =
	type === 'sihayhamo' ? createNpc(x, y, NPC_NAME_SIHAYHAMO, NPC_INFO_SIHAYHAMO) :
	type === 'brown' ? createNpc(x, y, NPC_NAME_AAA1, NPC_INFO_BBB1, {hold: cigar2.type}) :
	type === 'pink' ? createNpc(x, y, NPC_NAME_AAA2, NPC_INFO_BBB2, {hold: machetev1.type}) :
	type === 'zeb' ? createNpc(x, y, NPC_NAME_AAA3, NPC_INFO_BBB3, {hold: cigar2.type}) :
	type === 'batty' ? createNpc(x, y, NPC_NAME_AAA4, NPC_INFO_BBB4 ) :
	createNpc(x, y, NPC_NAME_AAA5, NPC_INFO_BBB5, {hold: crowbar.type}); //green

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
		} else if (type === 'brown') {
			return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
		} else if (type === 'pink') {
			return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
		} else if (type === 'zeb') {
			return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
		} else if (type === 'batty') {
			return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
		} else { //green
			return createRandomDialogue({...sihayhamoDialogueFullWinter, entity: npc});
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
			if (type === 'green') {
				headTurned = random(0.1, 0.5);
			} else {
				headTurned = random(1, 4);
			}
		}
		if (headTurned < 0) {
			updateEntityState(npc, npc.state ^ EntityState.HeadTurned);
			if (type === 'green') {
				headTurn = random(5, 20);
			} else {
				headTurn = random(40, 160);
			}
			headTurned = 666;
		}

		if (type === 'brown' || type === 'zeb') {
			let sleepUntil1 = 0;
			let yawn = 5;

			yawn -= delta;

			if (yawn < 0) {
				sendAction(npc, Action.Yawn);
				yawn = random(20, 80);
			}

			if (sleepUntil1 > now)
				return;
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

		if (type === 'zeb') {
			npc.state |=  EntityState.FacingRight;
		}
	};
	return npc;
}

