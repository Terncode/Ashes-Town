import { Action, EntityState, MessageType, Point } from '../../common/interfaces/interfaces';
import { DefinedLocalization } from '../../common/localization';
import { random } from '../../lodash';
import { createRandomDialogue, Dialogue, DialogueDesc } from '../dialogues';
import { sendAction, setEntityAnimation, updateEntityState, updateEntityVelocity } from '../entityUtils';
import { createNpc } from './npcUtils/npcUtils';
import { World } from '../world';
import { cigar2, crowbar, machetev1 } from '../../common/entities';
import { Season } from '../../common/interfaces/commonInterfaces';

const NPC_NAME_SIHAYHAMO = 'Sihayhamo';
const NPC_NAME_BROWN = 'Gunsling';
const NPC_NAME_PINK = 'Sugar Daze';
const NPC_NAME_ZEB = 'Gromowiek';
const NPC_NAME_BATTY = 'Lavender Bloom';
const NPC_NAME_GREEN = 'Plasma Surge';
const NPC_INFO_SIHAYHAMO = 'ICFHPjimTU3/AADnsln44eHkn5+NTEz24eHlvb+vZmmNTVDMqqpkKSnekpK0a2tANS5CNSNmV0MtJiZQRzxAOC0yMCYjHxnr0dHFk5MjICCRXQBEODRPT08iIiKKPTSVhW9nS0N+gJIAdAQAg5oAJ/8EACYgUBRh/kGwIJKL/GQhhvREwBFOP9DCQFDhgIIJwgADCwEiKWRQAnohIorywuklvgABfAbAMMsMM/EEKKbXIAABlsFAbcddef/ggJBDkEJFVNBCRVTA';
const NPC_INFO_BROWN = 'JCSMbk3/AH31/wBzCv9OODD/YUA0/3dOQP+YYU3//6UA/zUsLP8tKCj/Ih4e/4CAgP9RRET/DIyo/xRvlv/cFDz/f//U////AP9TOS//OiQc/ygZGf84JSX/aVw8/0AjIf9pSjz/VTAn/ysjI/9FRUX/OzIy/x0UFP8gGRn/Y0ox/0ApKf8zHh7/g2RD/////wDuhbsASACQEAIPKABP/gADiADig0AQUYcUT+NDACCjCifgg0AUYcYUT9AgHAAAihAoCCjeFCgSUX4EAGZYOAGnHnoIpf4UZE1OFEwVBWV+DDQF12GWgf4UALY4CDbivjEMHXn3/gwlV4BhAYNDBQVhi6BAMBAAGQYAVgBAAAigDMI45JDkkAA=';
//ARMORED const NPC_INFO_PINK = 'JCP/pPv/T238/7nDz/+p3/z/2/P///+lAP9BSVz/HyQu/ywxPv9IUJD/UkBA/zY2Nv9GU3T/NThL/1RphP81Pkv/P01v/7nFbf86PVP/Ki5D/ylLUv8wMTT/76Ak/2xoZv83LUn/t4C1/99pAP//rhL//8cA///DAP8wKir/uwCv/5QAu/90ALv/TQC7/6+Eo9QQgAA1BACADygAT/4AA4AA5gN6EF/mAzov4kM6L+BANAAAaTA2A5BJXpEAF44JDDdDBQOPQ8EFRFLxgGCahivw4kDVl/AFQNYZ8AZi0CD4QQWDbjr3gEEAH8GAH6DAD+EAD9CAB/BgB+EAABqAAPIEEEMIEIAEIEQAEUMQEMUUYEUY';
const NPC_INFO_PINK = 'JCD/pPv/T238/7nDz/+p3/z/2/P///+lAP9SQED/QFV1/zU4S/9UaYT/NT5L/z9Nb/+5xW3/V0gz/0A3Kv82MCf/Zj8Y/0ZTdP8wMTT/76Ak/2xoZv83LUn/t4C1/99pAP//rhL//8cA///DAP8wKir/uwCv/5QAu/90ALv/TQC7/5+Eo1BCAADUEAIAPKABP/gADgADmA3oQX+YDOi/iQzov4EA0AABoSIAHxwAIoYKBJRfggqGG+MAwOPQR+HEgkmp4AqCSq3gDMVwQfCCCwYZab8AggA5gwA5QYAcgEAABqAAPIDrrzwDwADwD4AD7z4Dz78AD8A=';
//ARMORED const NPC_INFO_ZEB = 'JBartrL/XwAA/zc5O/9OTk7/c3Nz//+lAP8iJCj/NDU4/1VCJP80OEH/QkRR/yQoMP8bHSP/Pj4+/5FdAP9EODT/T09P/yotNP8lJC7/////AFUYGGxVGBjC6wCQAEgAzCAWUACfgAAOAAKiDQCEKUhYsMAQpSEIAAGKcMAc50JJgJDoggAiGCgpbIUANkQkQeLC6QeCAMAhiMYxBAEgAt3QAcVGMY0qBg+EYwICSmQQSHQgwkOgAQAAMgIwFKVpYAA=';
const NPC_INFO_ZEB = 'JBartrL/XwAA/zc5O/9OTk7/c3Nz//+lAP8iJCj/NDU4/1VCJP80OEH/QkRR/yQoMP8bHSP/Pj4+/5FdAP9EODT/T09P/yotNP8lJC7/////AFUYGGxVGBjC6wCQAEgAzCAWUACfgAAOAAKiDQCEKUhYsMAQpSEIAAGKcMAc50JEEAEQwUFLZCgBqDCkg8EAYBDEYxiCAJABbugA4qMYxpUDB8IxgQElMAAgAAZARgKUrSwA';
const NPC_INFO_BATTY = 'JBlVWmn/e0S3/9/E//9fLy//sLD6/7C2+v+wzPr/sOT6/046nv9ARlj/JCo4//+lAP+PTJz/HhY+/0dKNP8kKSH/Qko0/+Pjlv8UMxX/q129/2d2RP8vMxT/UV08/6OlXP+MXZf/wwCbCoQQAI6hAIA8oAE/AAGBFIhCS5CwKY6KgMAVKDliwwBToOVBAIpcAAGCCADYwAOjgA9BACEKAIwwEJTpChQra0AaDe94QAaDGN7xAQIBQQSYyAEIaDe98AAGIAAg';
//ARMORED const NPC_INFO_GREEN = 'JCCmm3P/WU0//0Y7Lv/+x8f/c2xV/1GYSv86ezT//6UA/zZLOv9UbFT/KTws/xctF/8zPjH/MUAu/1NuU/83QDT/OUM1//KLAf84ODT/8tYB/yk4KP8ZVgD/P1Y//0pSR/9gWkb/YTk5/1s8Jv9xVjv/IjMl/////wBKKCi6cz09uuoIgsRIAJQQAgxMoAE/AAGACgKCDPiIMPLCKPNiKOQAAIJMUASUSUSkQATKhIWZBBISDDBQNOPhQAhJAoCKSaiq0WFwWYZBhIuxAGYMiggiAAJAGm2oAcS2C4BAgB0gwA6gwA6QABIAAEICFAeefgggAA==';
const NPC_INFO_GREEN = 'JB2mm3P/WU0//0Y7Lv/+x8f/c2xV/1GYSv86ezT//6UA/zZLOv9UbFT/SlJH/zM+Mf8xQC7/U25T/zdANP85QzX/8osB/zg4NP/y1gH/KTgo/xlWAP9gWkb/YTk5/1s8Jv9xVjv/IjMl/////wBKKCi6cz09uuoIgsRIAJQgEMmUACfgADABQKEM+IhjywinmxFOQAAQSYoBKkqSkQAmOAC4IJEhhgoMa6FAD5IFAhGU6ViAkUmDCVcAZhYoQiAAJAGm7wA4nAcgQIA0QYA0gwBogACQAAQgIUDe+d70AA==';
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

export const greenDialogue: Dialogue[] = [
	{ message: DefinedLocalization.define({ default : 'Come on...', ru: 'Ну давай...'}), type: MessageType.NPCThinking },
	{ message: DefinedLocalization.define({ default : 'Open up...', ru: 'Открывайся...'}), type: MessageType.NPCThinking },
	{ message: DefinedLocalization.define({ default : 'I hope there\'s something left...', ru: 'Надеюсь, там что-то осталось...'}), type: MessageType.NPCThinking },
	{ message: DefinedLocalization.define({ default : 'If only I knew how to lockpick...', ru: 'Вот бы научиться взламывать замки...'}), type: MessageType.NPCThinking },
	{ message: DefinedLocalization.define({ default : 'Can\'t make it, can\'t make it, the thing\'s stuck!'}), type: MessageType.NPCThinking },
	{ message: DefinedLocalization.define({ default : '[429]'}), type: MessageType.NPCThinking, rare: 50 },
];

export const pinkDialogue: Dialogue[] = [
	{ message: DefinedLocalization.define({ default : 'Things never turn out the way you expect them to.', ru: 'Никогда ничего не выходит так, как ты ожидаешь.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Phew.', ru: 'Фух.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Can\'t believe no one got hurt!', ru: 'Неверится, что никто не пострадал!'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'At least we got lucky with the barricades.', ru: 'Ну, хотя бы нам повезло с баррикадами.'}), type: MessageType.NPCThinking},
];
export const brownDialogue: Dialogue[] = [
	{ message: DefinedLocalization.define({ default : 'Keep your eyes open, there might be more of them.', ru: 'Смотрите в оба, могут ещё нагрянуть.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Keep an eye out.', ru: 'Держите ухо востро.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Stay alert.', ru: 'Будьте бдительны.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'They tracked us all the way, bastards.', ru: 'Твари, они следили за нами с самого начала.'}), type: MessageType.NPC},
];
export const zebDialogue: Dialogue[] = [
	{ message: DefinedLocalization.define({ default : '...'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Mda.', ru: 'Мда.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Zat waz quick, wish derr werr morr tarrgetz.', ru: 'И всё? Хотелось бы побольше мишеней.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Boom boom boom boom, I want to brring zem doom.', ru: 'Бум бум бум бум, ай вант ту бринг зем дум.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Vot ono e vylecheno nna, treebyu zvanie doktorra. Hahahaha!', ru: 'Вот оно и вылечено нна, требую звание доктора. Хахахаха!'}), type: MessageType.NPC},
];

export const battyDialogue: Dialogue[] = [
	{ message: DefinedLocalization.define({ default : 'Seems safe.', ru: 'Вроде, безопасно.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Someone used to live here.', ru: 'Кто-то здесь жил.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Looks like a good place to set up a new base.', ru: 'Выглядит как хорошее место для новой базы.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Eerie place.', ru: 'Жуткое место.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Smells awful.', ru: 'Ну и вонь.'}), type: MessageType.NPC},
	{ message: DefinedLocalization.define({ default : 'Hope they deserved to be left there.', ru: 'Надеюсь они заслужили то, что их там оставили.'}), type: MessageType.NPCThinking},
];

export const brownDialogueFull: DialogueDesc = {
	dialogs: brownDialogue,
	minTime: 30,
	maxTime: 100,
};
export const greenDialogueFull: DialogueDesc = {
	dialogs: greenDialogue,
	minTime: 30,
	maxTime: 75,
};
export const zebDialogueFull: DialogueDesc = {
	dialogs: zebDialogue,
	minTime: 60,
	maxTime: 180,
};
export const pinkDialogueFull: DialogueDesc = {
	dialogs: pinkDialogue,
	minTime: 50,
	maxTime: 100,
};
export const battyDialogueFull: DialogueDesc = {
	dialogs: battyDialogue,
	minTime: 30,
	maxTime: 75,
};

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
	type === 'brown' ? createNpc(x, y, NPC_NAME_BROWN, NPC_INFO_BROWN, {hold: cigar2.type}) :
	type === 'pink' ? createNpc(x, y, NPC_NAME_PINK, NPC_INFO_PINK, {hold: machetev1.type}) :
	type === 'zeb' ? createNpc(x, y, NPC_NAME_ZEB, NPC_INFO_ZEB, {hold: cigar2.type}) :
	type === 'batty' ? createNpc(x, y, NPC_NAME_BATTY, NPC_INFO_BATTY ) :
	createNpc(x, y, NPC_NAME_GREEN, NPC_INFO_GREEN, {hold: crowbar.type}); //green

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
			return createRandomDialogue({...brownDialogueFull, entity: npc});
		} else if (type === 'pink') {
			return createRandomDialogue({...pinkDialogueFull, entity: npc});
		} else if (type === 'zeb') {
			return createRandomDialogue({...zebDialogueFull, entity: npc});
		} else if (type === 'batty') {
			return createRandomDialogue({...battyDialogueFull, entity: npc});
		} else { //green
			return createRandomDialogue({...greenDialogueFull, entity: npc});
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
				headTurned = 0.1;
			} else {
				headTurned = random(1, 4);
			}
		}
		if (headTurned < 0) {
			updateEntityState(npc, npc.state ^ EntityState.HeadTurned);
			if (type === 'green') {
				headTurn = random(5, 30);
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

