import { MessageType } from '../common/interfaces/interfaces';
import { IClient } from '../server/serverInterfaces';
import { getSaysTime, getSaysTimeNumber } from '../common/entities/entityUtils';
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

export type DialogueDesc = Omit<RandomDialogueOptions, 'entity'>;
export type SpeechDialogueDesc = Omit<SpeechDialogOptions, 'entity'>;
export interface RandomDialogueOptions extends DialogueOptions {
	dialogs: Dialogue[];
}
export interface SpeechDialogOptions extends DialogueOptions {
	speech: Dialogue[][];
}

// Trader
//TODO move to NPCCopperCaps
const traderDialogue: Dialogue[] = [
	{ message: DefinedLocalization.define({
		default : 'Hey you! Come over here!',
		ru: 'Эй, ты! Иди сюда!' }),
	type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default : 'What ya lookin\' to buy?',
		ru: 'Чё хошь прикупить?' }),
	type: MessageType.NPC },

	//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
	//{ message: '🎃', type: MessageType.NPC },
	//{ message: 'Scythes! Limited time offer!', type: MessageType.NPCRed },
	//{ message: 'Heard Ping-Pong updated her toy stash, go take a look!', type: MessageType.NPCRed },

	/*{ message: DefinedLocalization.define({
		default : '🎄',
		ru: '🎄' }),
	type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default : 'Happy holidays!',
		ru: 'С наступающими праздниками!' }),
	type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default : 'Holiday-themed weapons! Limited time offer!',
		ru: 'Праздничное оружие! Ограниченное предложение!' }),
	type: MessageType.NPCRed },
	{ message: DefinedLocalization.define({
		default : 'Heard Ping-Pong has a holiday sale!',
		ru: 'Слыхал, что Пинг-Понг продаёт игрушки по скидкам!' }),
	type: MessageType.NPCRed },*/
];
const traderDialogueWinter: Dialogue[] = [
	...traderDialogue,
	{ message: 'A nuclear winter, wonderland... 🎶', type: MessageType.NPC },
	{ message: DefinedLocalization.define({
		default : 'Brrrr...',
		ru: 'Брррр...' }),
	type: MessageType.NPCThinking },
];
const traderBoop: Dialogue[] = [
	{ message: DefinedLocalization.define({
		default : 'Excuse you?',
		ru: 'Чёйта ты творишь?' }),
	type: MessageType.NPC },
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

export interface DialogHandler {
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
			const selectedRateDialog = oneRareDialog && oneRareDialog.rare! === random(0, oneRareDialog.rare!) ? rareDialog : undefined;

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
