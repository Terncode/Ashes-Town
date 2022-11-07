import { MessageType } from '../common/interfaces';
import { IClient } from '../server/serverInterfaces';
import { getSaysTime, getSaysTimeNumber } from '../common/entityUtils';
import { random, sample } from 'lodash';
import { sayToAll, sayToAllInLocale } from './chat';
import { ServerEntity } from './serverInterfaces';
import { DefinedLocalization } from '../common/localization';

export interface Dialogue {
	message: string | number;
	safeMessage?: string;
	type: MessageType;
	rare?: number;
}

export interface DialogueOptions {
	minTime: number;
	maxTime: number;
	entity: ServerEntity;
	boop?: Dialogue[];
	boopDelay?: number;
	onBoop?: (client: IClient) => void;
}

type DialogueDesc = Omit<RandomDialogueOptions, 'entity'>;
type SpeechDialogueDesc = Omit<SpeechDialogOptions, 'entity'>;
export interface RandomDialogueOptions extends DialogueOptions {
	dialogs: Dialogue[];
}
export interface SpeechDialogOptions extends DialogueOptions {
	speech: Dialogue[][];
}

// Trader
const traderDialogue: Dialogue[] = [
	// { message: DefinedLocalization.define({ default : 'Hey you! Come over here!', ru: 'Эй, ты! Иди сюда!', de: 'Hallo du! Komm her!' }), type: MessageType.NPC },
	{ message: 'Hey you! Come over here!', type: MessageType.NPC },
	{ message: 'What ya lookin\' to buy?', type: MessageType.NPC },
	//{ message: '🎃', type: MessageType.NPC },
	//{ message: 'Scythes! Limited time offer!', type: MessageType.NPCRed },
	//{ message: 'Heard Ping-Pong updated her toy stash, go take a look!', type: MessageType.NPCRed },
	//{ message: '🎄', type: MessageType.NPC },
	//{ message: 'Happy holidays!', type: MessageType.NPC },
	//{ message: 'Holiday-themed weapons! Limited time offer!', type: MessageType.NPCRed },
	//{ message: 'Heard Ping-Pong has a holiday sale!', type: MessageType.NPCRed },
];
const traderDialogueWinter: Dialogue[] = [
	// { message: DefinedLocalization.define({ default : 'Hey you! Come over here!', ru: 'Эй, ты! Иди сюда!', de: 'Hallo du! Komm her!' }), type: MessageType.NPC },
	{ message: 'Hey you! Come over here!', type: MessageType.NPC },
	{ message: 'What ya lookin\' to buy?', type: MessageType.NPC },
	{ message: 'A nuclear winter, wonderland... 🎶', type: MessageType.NPC },
	{ message: 'Brrrr...', type: MessageType.NPCThinking },
];
const traderBoop: Dialogue[] = [
	{ message: 'Excuse you?', type: MessageType.NPC}
];

export const traderDialogueFull: DialogueDesc = {
	dialogs: traderDialogue,
	boop: traderBoop,
	minTime: 12,
	maxTime: 16,
};
export const traderDialogueFullWinter: DialogueDesc = {
	...traderDialogueFull,
	dialogs: traderDialogueWinter,
};

const dogDialogue: Dialogue[] = [
	{ message: 'Bark!', type: MessageType.NPCThinking },
];
const dogBoop: Dialogue[] = [
	{ message: '😵', type: MessageType.NPCThinking },
];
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

/*const overmareBoop: Dialogue[] = [
	{ message: '>c<', type: MessageType.NPCThinking }
];*/

const bartenderDialogue: Dialogue[] = [
	{ message: 'Welcome to the Chipped Hoof!', type: MessageType.NPC },
	{ message: 'What can I get for you?', type: MessageType.NPC },
];

export const tinyDialogue: Dialogue[] = [
	{ message: '>c<', type: MessageType.NPCThinking },
	{ message: 'OcO', type: MessageType.NPCThinking },
];

export const dogDialogueFull: DialogueDesc = {
	dialogs: dogDialogue,
	boop: dogBoop,
	minTime: 12,
	maxTime: 16,
};
export const bartenderDialogueFull: DialogueDesc = {
	dialogs: bartenderDialogue,
	minTime: 12,
	maxTime: 16,
};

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


export const nitroExpressDialogues: SpeechDialogueDesc = {
	speech: [
		[
			{ message: 'If I\'ll hear you calling cartridges "bullets", I\'ll give you one for free, right between your eyes.', type: MessageType.NPC},
			{ message: 'Shell is something you load inside a shotgun.', type: MessageType.NPC},
			{ message: 'Slug is what\'s sometimes loaded inside that shell. A bullet, so to say.', type: MessageType.NPC},
		],
		[	{ message: 'Revolvers aren\'t pistols.', type: MessageType.NPC},
			{ message: 'Magazines and clips are two different things, too.', type: MessageType.NPC},
		],
		[
			{ message: 'Semi-auto means one shot per one pull.', type: MessageType.NPC },
			{ message: 'Doesn\'t matter how long you pull it, it will only shoot once until the next pull.', type: MessageType.NPC },
			{ message: 'Full-auto means it shoots as long as you pull. Fun, but mostly inconvenient.', type: MessageType.NPC},
		],
		[
			{ message: 'Gas masks don\'t protect you from smoke.', type: MessageType.NPC },
		],
		[
			{ message: 'You can\'t expect Lightbringer to do all the work.', type: MessageType.NPC, rare: 50},
		],
		[
			{ message: 'An armed society is a polite society.', type: MessageType.NPC, rare: 75},
		],
	],
};
const nitroexpressDialogueChristmas: Dialogue[] = [
	{ message: 'Happy Hearth\'s Warming.', type: MessageType.NPC, rare: 75},
];
export const nitroexpressDialogueFull: DialogueDesc = {
	dialogs: nitroExpressDialogues,
	minTime: 50,
	maxTime: 20,
};
export const nitroexpressDialogueFullChristmas: DialogueDesc = {
	...nitroexpressDialogueFull,
	dialogs: nitroexpressDialogueChristmas,
};
export const pingPongDialogues: SpeechDialogueDesc = {
	speech: [
		/*[
			{ message: 'Brought some new toys!!! Come get some!', type: MessageType.NPCRed },
		],*/
		[
			{ message: 'Nightmare Night toys discounts!', type: MessageType.NPCRed },
		],
		[
			{ message: 'Come get some toys, they\'re on sale!', type: MessageType.NPCRed },
			{ message: 'Happy Nightmare Night!', type: MessageType.NPC },
		],
		[
			{ message: 'muny', type: MessageType.NPC, rare: 75 },
		],
		[
			{ message: 'heh', type: MessageType.NPC, rare: 100 },
		],
		[
			{ message: 'Have you seen that funny cap that no one can reach?', type: MessageType.NPC, rare: 100 },
		],
		[
			{ message: 'You don\'t have to buy all forty four, you know.', type: MessageType.NPC},
			{ message: 'Oh no, did I say forty four?', type: MessageType.NPCThinking},
			{ message: 'You can\'t get forty four because there is no forty four.', type: MessageType.NPC},
			{ message: 'I assure you.', type: MessageType.NPC},
		],
		//[
		//	{ message: 'The raven and the kittens are the most wanted ones.', type: MessageType.NPC},
		//],
		[
			{ message: 'The landmine and the grenade are just props. You can\'t "use" them.', type: MessageType.NPC},
			{ message: 'They used to work in the past, but I pulled out all the explosives.', type: MessageType.NPC},
			{ message: 'I mean, I may have forgotten to do so once...', type: MessageType.NPC},
			{ message: 'Or twice... or...', type: MessageType.NPC},
		],
		[
			{ message: 'Once I had a dream about a pink pony with a puffy mane.', type: MessageType.NPC},
			{ message: 'She said that you can say "slash toy number" outloud and a toy would appear on your head!', type: MessageType.NPC},
			{ message: 'Don\'t ask me, I dunno what that means.', type: MessageType.NPC},
		],
		[
			{ message: 'No refunds.', type: MessageType.NPC},
		],
		[
			{ message: 'I had a dream about a draconequus today.', type: MessageType.NPC},
			{ message: 'He snapped his... fingers, that\'s how he called them?', type: MessageType.NPC},
			{ message: 'Anyway, he snapped his fingers and the Stable went upside-down!', type: MessageType.NPC},
		],
	],
};
const pingpongDialogueHalloween: Dialogue[] = [
	{ message: 'Nightmare Night!', type: MessageType.NPC },
	{ message: 'What a fright!', type: MessageType.NPC },
	{ message: 'Give me something sweet to bite!', type: MessageType.NPC },
	{ message: 'Come get some toys, they\'re on sale!', type: MessageType.NPCRed }
];
const pingpongDialogueChristmas: Dialogue[] = [
	{ message: 'Come get some toys, they\'re on sale!', type: MessageType.NPCRed },
	{ message: 'Happy Hearth\'s Warming!', type: MessageType.NPC },
];
export const pingpongDialogueFull: DialogueDesc = {
	dialogs: pingPongDialogues,
	minTime: 45,
	maxTime: 20,
};
export const pingpongDialogueFullHalloween: DialogueDesc = {
	...pingpongDialogueFull,
	dialogs: pingpongDialogueHalloween,
};
export const pingpongDialogueFullChristmas: DialogueDesc = {
	...pingpongDialogueFull,
	dialogs: pingpongDialogueChristmas,
};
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
	],
	maxTime: 50, // seconds
	minTime: 20, //
};

interface DialogHandler {
	update: (delta: number) => boolean;
	reset: () => void;
}

export function createRandomDialogue(options: RandomDialogueOptions): DialogHandler {
	let nextTime = random(options.minTime, options.maxTime);
	let boopDelay = 0;
	let rareDialogueCooldown = 0;
	const reset = () => {
		nextTime = random(options.minTime, options.maxTime);
	};

	const boopFunction = (client: IClient) => {
		if (boopDelay > 0) return;
		boopDelay = options.boopDelay || 0;
		let dialog = sample(options.boop!)!;
		reset();
		if (typeof dialog.message === 'number') {
			const safeMessage = (dialog.safeMessage || dialog.message) as number;
			sayToAllInLocale(options.entity, dialog.message, safeMessage , dialog.type, {});
		} else {
			const safeMessage = (dialog.safeMessage || dialog.message) as string;
			sayToAll(options.entity, dialog.message, safeMessage , dialog.type, {});
		}


		if (options.onBoop) {
			options.onBoop(client);
		}
	};

	if (options.boop) {
		options.entity.boop = boopFunction;
	}
	if (options.onBoop && !options.boop) {
		DEVELOPMENT && console.warn('option.onBoop is never going to be called because options.boop does not contain dialogs');
	}

	const update = (delta: number) => {
		if (DEVELOPMENT && options.boop) {
			if (options.entity.boop !== boopFunction) {
				DEVELOPMENT && console.error(`entity.boop has been overwrriten. Use { options.onBoop = () => {} }`);
			}
		}

		boopDelay -= delta;
		boopDelay = boopDelay < 0 ? 0 : boopDelay;
		nextTime -= delta;
		if (!options.dialogs.length) return false;
		if (nextTime < 0) {
			let dialog = sample(options.dialogs.filter(e => !e.rare)) || sample(options.dialogs)!;
			const rareDialogs = options.dialogs.filter(e => e.rare);
			if (rareDialogs.length && --rareDialogueCooldown < 0) {
				const rareDialog = sample(rareDialogs)!;
				const selectedRateDialog = rareDialog.rare! === random(0, rareDialog.rare!) ? rareDialog : undefined;
				if (selectedRateDialog) {
					dialog = selectedRateDialog;
					rareDialogueCooldown = random(2, 10);
				}
			}

			if (typeof dialog.message === 'number') {
				const safeMessage = (dialog.safeMessage || dialog.message) as number;
				sayToAllInLocale(options.entity, dialog.message, safeMessage , dialog.type, {});
			} else {
				const safeMessage = (dialog.safeMessage || dialog.message) as string;
				sayToAll(options.entity, dialog.message, safeMessage , dialog.type, {});
			}

			nextTime = random(options.minTime, options.maxTime);
			return true;
		}
		return false;
	};
	return { update, reset };
}

export function createSpeechDialogue(options: SpeechDialogOptions): DialogHandler {
	let nextTime = random(options.minTime, options.maxTime);
	let activeSpeech: Dialogue[] = [...sample(options.speech)!];
	let lastSpeech: (Dialogue[] | undefined) = undefined;
	let rareDialogueCooldown = 0;

	const getActiveSpeech = () => {
		if (activeSpeech && activeSpeech.length) return activeSpeech;

		const rareDialogs = options.speech.filter(e => !!e.find(d => d.rare));
		const noneRareDialogues = options.speech.filter(e => e.find(d => d.rare === undefined));
		let dialogue = sample(noneRareDialogues)!;
		while (options.speech.length > 1 && dialogue === lastSpeech) {
			dialogue = sample(options.speech)!;
		}
		if (rareDialogs.length && --rareDialogueCooldown < 0) {
			const rareDialog = sample(rareDialogs)!;
			const oneRareDialog = rareDialog.find(d => d.rare);
			const	selectedRateDialog = oneRareDialog && oneRareDialog.rare! === random(0, oneRareDialog.rare!) ? rareDialog : undefined;

			if (selectedRateDialog) {
				dialogue = rareDialog;
				rareDialogueCooldown = random(2, 10);
			}
		}
		lastSpeech = dialogue;

		activeSpeech = [...dialogue];
		return activeSpeech;
	};

	const update = (delta: number) => {
		nextTime -= delta;
		if (nextTime < 0) {
			const dialogue = getActiveSpeech();
			const say = dialogue.shift()!;

			if (typeof say.message === 'number') {
				const safeMessage = (say.safeMessage || say.message) as number;
				sayToAllInLocale(options.entity, say.message, safeMessage , say.type, {});
			} else {
				const safeMessage = say.safeMessage || say.message;
				sayToAll(options.entity, say.message, safeMessage , say.type, {});
			}

			if (dialogue.length) {
				if (typeof say.message === 'number') {
					const longestMessage = DefinedLocalization.getDefinitions(say.message).sort((a, b) => a.length < b.length ? 1 : -1)[0];
					nextTime = getSaysTimeNumber(longestMessage.length);
				} else {
					nextTime = getSaysTime(say.message);
				}
			} else {
				nextTime = random(options.minTime, options.maxTime);
				return true;
			}
		}
		return false;
	};

	const reset = () => {
		activeSpeech.length = 0;
		getActiveSpeech();
		nextTime = random(options.minTime, options.maxTime);
	};

	return { update, reset };
}
