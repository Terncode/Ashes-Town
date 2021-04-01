import { MessageType } from '../common/interfaces';
import { IClient } from '../server/serverInterfaces';
import { getSaysTime } from '../common/entityUtils';
import { random, sample } from 'lodash';
import { sayToAll } from './chat';
import { ServerEntity } from './serverInterfaces';

export interface Dialogue {
	message: string;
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
export interface RandomDialogueOptions extends DialogueOptions {
	dialogs: Dialogue[];
}
export interface SpeechDialogOptions extends DialogueOptions {
	speech: Dialogue[][];
}

// Trader
const traderDialogue: Dialogue[] = [
	{ message: 'Hey you! Come over here!', type: MessageType.NPC },
	{ message: 'What ya lookin\' to buy?', type: MessageType.NPC },
	{ message: 'A nuclear winter, wonderland... 🎶', type: MessageType.NPC },
	{ message: 'Brrrr...', type: MessageType.Thinking },
];
const traderBoop: Dialogue[] = [
	{message: 'Excuse you?', type: MessageType.NPC}
];

export const traderDialogueFull: DialogueDesc = {
	dialogs: traderDialogue,
	boop: traderBoop,
	minTime: 12,
	maxTime: 16,
};

const dogDialogue: Dialogue[] = [
	{ message: 'Bark!', type: MessageType.NPCThinking },
];
const dogBoop: Dialogue[] = [
	{ message: '😵', type: MessageType.Thinking },
];
const overmareDialogue: Dialogue[] = [
	{ message: 'Don\'t step on the landmines, or you might regret it...', type: MessageType.NPC },
	{ message: 'Hello there, welcome to Stable 49!', type: MessageType.NPC },
	{ message: 'Check our Help page to see all available commands!', type: MessageType.NPC }
];

const overmareDialogueChristmas: Dialogue[] = [
	...overmareDialogue,
	{ message: 'Have a nice Hearths Warming Eve!', type: MessageType.NPC },
];
const overmareDialogueHalloween: Dialogue[] = [
	...overmareDialogue,
	{ message: 'Have a happy Halloween!', type: MessageType.NPC },
];

/*const overmareBoop: Dialogue[] = [
	{ message: '>c<', type: MessageType.Thinking }
];*/

const bartenderDialogue: Dialogue[] = [
	{ message: 'Welcome to the Chipped Hoof!', type: MessageType.NPC },
	{ message: 'What can I get for you?', type: MessageType.NPC },
];

export const tinyDialogue: Dialogue[] = [
	{ message: '>c<', type: MessageType.Thinking },
	{ message: 'OcO', type: MessageType.Thinking },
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
export const overmareDialogueFullHalloween: DialogueDesc = {
	...overmareDialogueFull,
	dialogs: overmareDialogueHalloween,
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
		const safeMessage = dialog.safeMessage || dialog.message;
		sayToAll(options.entity, dialog.message, safeMessage , MessageType.NPC, {});

		if (options.onBoop) {
			options.onBoop(client);
		}
	};

	if (options.boop) {
		options.entity.boop = boopFunction;
	} else if (options.onBoop && options.boop) {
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

			const safeMessage = dialog.safeMessage || dialog.message;
			sayToAll(options.entity, dialog.message, safeMessage , MessageType.NPC, {});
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

			const safeMessage = say.safeMessage || say.message;
			sayToAll(options.entity, say.message, safeMessage , say.type, {});
			if (dialogue.length) {
				nextTime = getSaysTime(say.message);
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
