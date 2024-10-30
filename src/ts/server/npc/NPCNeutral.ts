import { Action, EntityState, MessageType, Point } from '../../common/interfaces/interfaces';
import { DefinedLocalization } from '../../common/localization';
import { random } from '../../lodash';
import { createRandomDialogue, createSpeechDialogue, Dialogue, DialogueDesc, SpeechDialogueDesc } from '../dialogues';
import { sendAction, setEntityAnimation, updateEntityState, updateEntityVelocity } from '../entityUtils';
import { createNpc } from './npcUtils/npcUtils';
import { World } from '../world';
import { cigar2 } from '../../common/entities';
import { Season } from '../../common/interfaces/commonInterfaces';

const NPC_NAME_SIHAYHAMO = 'Sihayhamo';
const NPC_NAME_BROWN = 'Gunsling';
const NPC_NAME_PINK = 'Sugar Daze';
const NPC_NAME_ZEB = 'Gromowiek';
const NPC_NAME_BATTY = 'Lavender Bloom';
const NPC_NAME_GREEN = 'Plasma Surge';
const NPC_INFO_SIHAYHAMO = 'KCNHPjj/pk1N//8AAP/nsln/58DA/9Oalv+NSkj/qVxg/9SXmP/oxMT/0aqm//jh4f/ekpL/tGtr/0A1Lv9CNSP/ZldD/y0mJv9QRzz/QDgt/yMfGf/r0dH/xZOT/yMgIP+RXQD/RDg0/09PT/8iIiL/ij00/5WFb/9nS0P/NjAq/3xsWf9HPjgAfUhI/+6AkABIAdAQAg8oACf/AgEEE4QFAUYf5YVAIJKHHH/oxGBY44/yITAEw070GCQE/gwCCCcEAAMJgEiCOQoAJZEEianFAkRU4AAFcAbALLrLL/EADQUmGGGPyAAAGTYFAZabbcd/gQCPP5AgkUT0CCRRPQYJIIdBABBBBgEEE4IAAcAGhFFHwA==';
const NPC_INFO_BROWN = 'JCSMbk3/AH31/wBzCv9OODD/YUA0/3dOQP+YYU3//6UA/zUsLP8tKCj/Ih4e/4CAgP9RRET/DIyo/xRvlv/cFDz/f//U////AP9TOS//OiQc/ygZGf84JSX/aVw8/0AjIf9pSjz/VTAn/ysjI/9FRUX/OzIy/x0UFP8gGRn/Y0ox/0ApKf8zHh7/g2RD/////wDuhbsASACQEAIPKABP/gADiADig0AQUYcUT+NDACCjCifgg0AUYcYUT9AgHAAAihAoCCjeFCgSUX4EAGZYOAGnHnoIpf4UZE1OFEwVBWV+DDQF12GWgf4UALY4CDbivjEMHXn3/gwlV4BhAYNDBQVhi6BAMBAAGQYAVgBAAAigDMI45JDkkAA=';
const NPC_INFO_PINK = 'KCr/pPv/T238/7nDz/+p3/z/2/P///+lAP9GU3T/LDdU/9mcGv8bIC7/UkBA/zY2Nv81OEv/VGmE/zU+S/8/TW//ucVt/1dIM/9ANyr/NjAn/2Y/GP8wMTT/76Ak/2xoZv83LUn/t4C1/99pAP//rhL//8cA///DAP+RXQD/RDg0/09PT/8iIiL/ij00/5WFb/9nS0P/MCoq/7sAr/+UALv/dAC7/00Au/+vhKPUEIAANQQAgA8oACf/AADgABzAN6EF/mAZ0X8SDOi/gQBoAABpGgsByCSvSIAF44Ehg+hwUDTj/BAqII+MAYJJqK/DhIDrL+AFQHYZ8AMxaBB8IIFg24694UwFAfghhij/gQCSS5BABNgwAmoMAJsIAE1CABNgwAmhAAANQAA8gTz0UAUAAUAUgAU0UgUU01AU1A==';
//UNARMORED const NPC_INFO_PINK = 'JCD/pPv/T238/7nDz/+p3/z/2/P///+lAP9SQED/QFV1/zU4S/9UaYT/NT5L/z9Nb/+5xW3/V0gz/0A3Kv82MCf/Zj8Y/0ZTdP8wMTT/76Ak/2xoZv83LUn/t4C1/99pAP//rhL//8cA///DAP8wKir/uwCv/5QAu/90ALv/TQC7/5+Eo1BCAADUEAIAPKABP/gADgADmA3oQX+YDOi/iQzov4EA0AABoSIAHxwAIoYKBJRfggqGG+MAwOPQR+HEgkmp4AqCSq3gDMVwQfCCCwYZab8AggA5gwA5QYAcgEAABqAAPIDrrzwDwADwD4AD7z4Dz78AD8A=';
const NPC_INFO_ZEB = 'KBartrL/XwAA/zc5O/8+Pj7/Tk5O/3Nzc///pQD/IiQo/zQ1OP9VQiT/NDhB/0JEUf8kKDD/Gx0j/5FdAP9EODT/T09P/yotNP8lJC7/////AFUYGGxVGBjC6wCQAEgAzCAWUABPwAADgAmJCEUQMAUpjFiwYApjFKQAAHKcGAQhCVEwCRCYIAEw4KC2NhQAdIgkSiLBdJRBADAEMRjGIIASABbkgAcVGMY0qAwfCMYEAkpkECRCUGCRCQBAAAdAIwFKVpYA';
//UNARMORED const NPC_INFO_ZEB = 'JBartrL/XwAA/zc5O/9OTk7/c3Nz//+lAP8iJCj/NDU4/1VCJP80OEH/QkRR/yQoMP8bHSP/Pj4+/5FdAP9EODT/T09P/yotNP8lJC7/////AFUYGGxVGBjC6wCQAEgAzCAWUACfgAAOAAKiDQCEKUhYsMAQpSEIAAGKcMAc50JEEAEQwUFLZCgBqDCkg8EAYBDEYxiCAJABbugA4qMYxpUDB8IxgQElMAAgAAZARgKUrSwA';
const NPC_INFO_BATTY = 'JBlVWmn/e0S3/9/E//9fLy//sLD6/7C2+v+wzPr/sOT6/046nv9ARlj/JCo4//+lAP+PTJz/HhY+/0dKNP8kKSH/Qko0/+Pjlv8UMxX/q129/2d2RP8vMxT/UV08/6OlXP+MXZf/wwCbCoQQAI6hAIA8oAE/AAGBFIhCS5CwKY6KgMAVKDliwwBToOVBAIpcAAGCCADYwAOjgA9BACEKAIwwEJTpChQra0AaDe94QAaDGN7xAQIBQQSYyAEIaDe98AAGIAAg';
const NPC_INFO_GREEN = 'JCCmm3P/WU0//0Y7Lv/+x8f/c2xV/1GYSv86ezT//6UA/zZLOv9UbFT/KTws/xctF/8zPjH/MUAu/1NuU/83QDT/OUM1//KLAf84ODT/8tYB/yk4KP8ZVgD/IjMl/z9WP/9KUkf/YFpG/2E5Of9bPCb/cVY7/////wBKKCi6cz09uuoIgsRIAJQQAgxMoAE/AAGACgKCDPiIMPLCKPNiKOQAAIJMUASUSUSkQATKhIWZBBISDDBQNOPhQAhJAoCKSaiq0WFgWYYvBhIwzAGYNCggiAAJAGm24AcS4C6BAgBcgwAugwAuQABIAAEICFAeefgggAA=';
//UNARMORED const NPC_INFO_GREEN = 'JB2mm3P/WU0//0Y7Lv/+x8f/c2xV/1GYSv86ezT//6UA/zZLOv9UbFT/SlJH/zM+Mf8xQC7/U25T/zdANP85QzX/8osB/zg4NP/y1gH/KTgo/xlWAP9gWkb/YTk5/1s8Jv9xVjv/IjMl/////wBKKCi6cz09uuoIgsRIAJQgEMmUACfgADABQKEM+IhjywinmxFOQAAQSYoBKkqSkQAmOAC4IJEhhgoMa6FAD5IFAhGU6ViAkUmDCVcAZhYoQiAAJAGm7wA4nAcgQIA0QYA0gwBogACQAAQgIUDe+d70AA==';
// Memorial
// here lies Death Grip 2020-2020 A9hSmyaRaT/rq5CeUdrWU87MCW+sqKxoKNANSovLy8lJSUbIxUwJBlNO1ZYTDyXhLKgqAADqIEByQAT/4ABwAD3gBOIA5IBg0igFZ4j5OAE0YKFVfigDKOEk7wADgGYdwj4hAGAIIAd4A=='
// Death Grip 2024 KCtnOCj//wAA/9AHB/96AgL/lkpK/9gAAP9CeUf/YHlC/2RGJ/9hSx7/X3lC/3Z0QP98bTb/YHZA//+lAP9rWU//OzAl/48cHP+xoKP/PicW/zYnJ/83JSX/JhgY/xsjFf9ANSr/MCQZ/0AzJv85LSH/MSUa/1cJCf9yICD/SgAA/2sAAP+MWEb/WwIA/4sAAP//QgD/a0do/2FHa/+ZXUv/eEdB/0QhIP+aLQf/z4SiBUBQAAeQQAgAwAABMoACf/BAEFG4AAdeAA+iBgCCSiB/xIMAWYacP8gAAPlSEwQRST8jgAUocFBVZfwoAMUOHQGWmW3Hf4QAcAbAPPwAQ/EEAMgBaDFHHFF/AA4DFJLFNP/BAgkopqgCABwGeeeKKv+QAAH0AAMA
// May she haunt players


export const sihayhamoDialogue: Dialogue[] = [
	{ message: DefinedLocalization.define({
		default: 'You talk the talk. Do you walk the walk?',
		ru: 'Я не имею права выносить решения, руководствуясь душевными порывами. Я не поэт.'
	}),	type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default: 'If we\'re lucky, we do what\'s necessary, then we die.',
		ru: 'Если повезёт, мы перед смертью выполним свой долг.'
	}),	type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default: 'I\'m not stuck down here with you. You\'re stuck down here with me.',
		ru: 'За меня не волнуйся, я свою работу знаю.'
	}),	type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default: 'When you dream about bad things happening, it means you\'re still fighting and you\'re still alive.\nIt\'s when you start to dream about good things that you should start to worry.',
		ru: 'С Пустошами ведь так: с хабаром вернулся — чудо, живой вернулся — удача,\nпатрульная пуля — везенье, а всё остальное — судьба...'
	}),	type: MessageType.NPC, rare: 50 },
	{ message: DefinedLocalization.define({
		default: 'When she says jump, I jump! When she says fight, I fight!\nIf she tells me to die for my contract, then I will certainly die!',
		ru: 'Если она скажет прыгать, буду прыгать! Скажет драться, буду драться!\nСкажет умереть за мой контракт, умру без разговоров!'
	}),	type: MessageType.NPC, rare: 50 },
];
const sihayhamoDialogueWinter: Dialogue[] = [
	...sihayhamoDialogue,
	{ message: DefinedLocalization.define({
		default: 'Patrolling the Wastequestria almost makes you wish for balefire summer.',
		ru: 'Походишь патрулём по Пустошьквестрии, поневоле затоскуешь о жар-бомбовом лете.'
	}), type: MessageType.NPC },
];
const sihayhamoDialogueSummer: Dialogue[] = [
	...sihayhamoDialogue,
	{ message: DefinedLocalization.define({
		default: 'Patrolling the Wastequestria almost makes you wish for balefire summer.',
		ru: 'Походишь патрулём по Пустошьквестрии, поневоле затоскуешь о жар-бомбовой зиме.'
	}), type: MessageType.NPC },
];

const greenDialogue: Dialogue[][] = [
	[
		{ message: DefinedLocalization.define({
			default: 'I\'m tired fiddling with this rifle!',
			ru: 'Как же мне надоело возиться с этой винтовкой!'
		}), type: MessageType.NPC },
		{ message: DefinedLocalization.define({
			default: 'If only my old friend Nitro was around...',
			ru: 'Вот если бы моя старая подруга Нитро была рядом...'
		}), type: MessageType.NPC },
		{ message: DefinedLocalization.define({
			default: 'She is the best in gun repairs.',
			ru: 'Она-то профи по ремонту пушек.'
		}), type: MessageType.NPC },
	],
	[
		{ message: DefinedLocalization.define({
			default: 'I love the smell of burning plasma in the morning.',
			ru: 'Люблю запах горячей плазмы поутру.'
		}), type: MessageType.NPC },
	],
	[
		{ message: DefinedLocalization.define({
			default: 'I miss my brother...',
			ru: 'Скучаю по своему брату...'
		}), type: MessageType.NPCThinking },
	],
	[
		{ message: DefinedLocalization.define({
			default: '[radio, female voice:]',
			ru: '[радио, женский голос:]'
		}), type: MessageType.NPCYellow },
		{ message: DefinedLocalization.define({
			default: '["Just a word to my wasteland friends out there:"]',
			ru: '["Я хочу сказать пару слов моим друзьям с пустошей:"]'
		}), type: MessageType.NPC },
		{ message: DefinedLocalization.define({
			default: '["stay safe, stay healthy,"]',
			ru: '["Берегите себя, будьте здоровы,"]'
		}), type: MessageType.NPC },
		{ message: DefinedLocalization.define({
			default: '["and above all, stay happy!"]',
			ru: '["и прежде всего — счастливы!"]'
		}), type: MessageType.NPC },
		{ message: DefinedLocalization.define({
			default: '[violin music starts playing]',
			ru: '[начинает играть скрипка]'
		}), type: MessageType.NPCYellow },
	],
];


export const pinkDialogue: Dialogue[] = [
	{ message: DefinedLocalization.define({
		default: 'I\'d be lost if it weren\'nt for my companions...',
		ru: 'Если бы не мои напарники, я бы наверняка пропала...'
	}), type: MessageType.NPCThinking },
	{ message: DefinedLocalization.define({
		default: 'I hope someday nature would restore, and I\'d see it as the same as I\'ve read about it in the books.',
		ru: 'Надеюсь когда-нибудь природа восстановится, и я увижу её такой, о какой читала в книгах.'
	}), type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default: 'I miss comfy stable beds...',
		ru: 'Скучаю о удобных, стойловских кроватях...'
	}),	type: MessageType.NPC }, { message: DefinedLocalization.define({
		default: 'I never appreciated the peaceful, comfortable life of the stable before...',
		ru: 'Раньше я не понимала, насколько спокойна и комфортна жизнь в стойле...'
	}),	type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default: 'I want to open my own cafe someday and call it Sugar-Tec.',
		ru: 'Когда-нибудь я открою своё кафе и назову его Sugar-Tec.'
	}),	type: MessageType.NPC },
];
const brownDialogue: Dialogue[][] = [
	[
		{ message: DefinedLocalization.define({
			default: 'So, I got a question for you guys,',
			ru: 'Ответьте на вопрос, ребятки.'
		}), type: MessageType.NPC },
		{ message: DefinedLocalization.define({
			default: 'what are the eight scariest words in the equestrian language?',
			ru: 'Какие семь слов — самые страшные на этом свете?'
		}), type: MessageType.NPC },
		{ message: DefinedLocalization.define({
			default: '"We\'re Pegasus Enclave, and we\'re here to save you!"',
			ru: '"Мы — бойцы "Анклава". Мы пришли спасти вас."'
		}), type: MessageType.NPC },
	],
	[
		{ message: DefinedLocalization.define({
			default: 'There are no innocents in the Wastes, and it will find its punishment for everyone.',
			ru: 'В Пустоши нет невиновных, и каждому она найдет свое наказание.'
		}), type: MessageType.NPC },
	],
	[
		{ message: DefinedLocalization.define({
			default: 'The world has fallen, but we must fight in order to make it better.',
			ru: 'Весь мир рухнул, но мы должны сражаться за то, чтобы он стал лучше.'
		}), type: MessageType.NPC },
	],
	[
		{ message: DefinedLocalization.define({
			default: 'Have you done anything purposeful in your life?',
			ru: 'Сделали вы в своей жизни что-нибудь полезное?'
		}), type: MessageType.NPC },
	],
	[
		{ message: DefinedLocalization.define({
			default: 'I would gladly listen to the tales of your feats.',
			ru: 'Я с удовольствием послушаю о ваших подвигах.'
		}), type: MessageType.NPC },
	],
];
const zebDialogue: Dialogue[][] = [
	[
		{ message: DefinedLocalization.define({
			default: 'I wonda if rrochas arr teimabl...',
			ru: 'Можно ли приручить таракана..?'
		}),	type: MessageType.NPCThinking }
	],
	[
		{ message: DefinedLocalization.define({
			default: 'Don\'t distrract me from patrollin\'.',
			ru: 'Не отвлекай меня от патрулирования.'
		}),	type: MessageType.NPC }
	],
	[
		{ message: DefinedLocalization.define({
			default: 'Zerr\'s an endlez amount of ta\'getz. Bat neva enoff ammo...',
			ru: 'Мишеней всегда предостаточно. А вот патронов...'
		}),	type: MessageType.NPC }
	],
	[
		{ message: DefinedLocalization.define({
			default: 'Stvol y teb\'a — govno! Da ee sam ty — cheepooha!',
			ru: 'Ствол у тебя — говно! Да и сам ты — чепуха!'
		}),	type: MessageType.NPC }
	],
	[
		{ message: DefinedLocalization.define({
			default: 'You kno\', ammo iznt chip.',
			ru: 'Слушай, мне патроны тратить жалко.'
		}), type: MessageType.NPC },
		{ message: DefinedLocalization.define({
			default: 'Kan we jast pay you to pley ded?',
			ru: 'Давай я тебе заплачу, а ты притворишься мёртвым.'
		}), type: MessageType.NPC }
	],
];

export const battyDialogue: Dialogue[] = [
	{ message: DefinedLocalization.define({
		default: 'In the Wastes, first aid kit is your best friend.',
		ru: 'Комплект первой помощи — ваш лучший друг в Пустоши.'
	}), type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default: 'Psychological health is as important as physical.',
		ru: 'Психологическое здоровье также важно, как и физическое.'
	}), type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default: 'In an ideal world, medicine should be accessible to anyone.',
		ru: 'В идеальном мире медицина должна быть доступна для каждого.'
	}), type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default: 'Emergency aid in any circumstance is my calling.',
		ru: 'Неотложная помощь в любых условиях — моё призвание.'
	}), type: MessageType.NPC },
];

const brownDialogueFull: SpeechDialogueDesc = {
	speech: brownDialogue,
	minTime: 30,
	maxTime: 100,
};
const greenDialogueFull: SpeechDialogueDesc = {
	speech: greenDialogue,
	maxTime: 30,
	minTime: 75,
};
export const zebDialogueFull: SpeechDialogueDesc = {
	speech: zebDialogue,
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

// TODO: Rewrite this mess
export function createNPCNeutral(waypoints: Point[], type: 'sihayhamo' | 'brown' | 'pink' | 'zeb' | 'batty' | 'green', world: World) {
	const { x, y } = waypoints[0];
	const npc =
	type === 'sihayhamo' ? createNpc(x, y, NPC_NAME_SIHAYHAMO, NPC_INFO_SIHAYHAMO) :
	type === 'brown' ? createNpc(x, y, NPC_NAME_BROWN, NPC_INFO_BROWN, {hold: cigar2.type}) :
	type === 'pink' ? createNpc(x, y, NPC_NAME_PINK, NPC_INFO_PINK) :
	type === 'zeb' ? createNpc(x, y, NPC_NAME_ZEB, NPC_INFO_ZEB, {hold: cigar2.type}) :
	type === 'batty' ? createNpc(x, y, NPC_NAME_BATTY, NPC_INFO_BATTY ) :
	createNpc(x, y, NPC_NAME_GREEN, NPC_INFO_GREEN); //green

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
			return createSpeechDialogue({...brownDialogueFull, entity: npc});
		} else if (type === 'pink') {
			return createRandomDialogue({...pinkDialogueFull, entity: npc});
		} else if (type === 'zeb') {
			return createSpeechDialogue({...zebDialogueFull, entity: npc});
		} else if (type === 'batty') {
			return createRandomDialogue({...battyDialogueFull, entity: npc});
		} else { //green
			return createSpeechDialogue({...greenDialogueFull, entity: npc});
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
			{
				headTurned = random(1, 4);
			}
		}
		if (headTurned < 0) {
			updateEntityState(npc, npc.state ^ EntityState.HeadTurned);
			{
				headTurn = random(40, 160);
			}
			headTurned = 666;
		}

		if (type === 'zeb' || type === 'pink') {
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

		if (type === 'brown' || type === 'batty') {
			npc.state |=  EntityState.PonySitting;
		}


		//brown.state = setPonyState(npc.state, EntityState.PonySitting);
	};
	return npc;
}

