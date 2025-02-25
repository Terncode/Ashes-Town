import { compact } from 'lodash';
import {
	ChatType} from '../../common/interfaces/interfaces';
import { IClient } from '../serverInterfaces';
import { World } from '../world';
import { NotificationService } from '../services/notification';
import { isUserError } from '../userError';
import {
	isCommand, processCommand, flatten, isErrorAlike} from '../../common/utils';
import { saySystem } from '../chat';
import { PartyService } from '../services/party';
// import { removeCampfire } from './mapUtils';
import { ServerLiveSettings, GameServerSettings } from '../../common/interfaces/settingsInterfaces';
import { Command, hasRoleNull } from './commandUtils';
import { createShouldNotBeCalledCommands } from './shouldNotBeCalled';
import { createActionCommands } from './commandActions';
import { createHouseCommands } from './commandHouse';
import { createPrivilegedCommands } from './commandPrivleged';
import { createDevelopmentCommands } from './commandsDevelopment';
import { createUserCommands } from './commandsUser';
import { createExpressionCommands } from './commandExpression';
import { createHighPrivilegedCommands } from './commandHighPrivalaged';
import { createMapCommands } from './commandMap';
import { createBetaCommands } from './createBetaCommands';
import { createEditorCommands } from './commandEditor';
import { createDevEditorCommands } from './createDevEditorCommands';

export interface CommandContext {
	world: World;
	notifications: NotificationService;
	liveSettings: ServerLiveSettings;
	party: PartyService;
	random: (min: number, max: number, floating?: boolean) => number;
}


export function createCommands(world: World): Command[] {
	const commands: Command[] = [];
	commands.push(...compact([
		...createActionCommands(world),
		...createEditorCommands(),
		...createExpressionCommands(),
		...createHighPrivilegedCommands(),
		...createHouseCommands(world),
		...createMapCommands(),
		...createPrivilegedCommands(world),
		...createDevelopmentCommands(),
		...createUserCommands(commands),
		...createBetaCommands(),
		...createDevEditorCommands(world),
		...createShouldNotBeCalledCommands(),
	]));
	return commands;
}


export function getSpamCommandNames(commands: Command[]): string[] {
	return flatten(commands.filter(c => c.spam).map(c => c.names));
}

export type RunCommand = ReturnType<typeof createRunCommand>;

export const createRunCommand =
	(context: CommandContext, commands: Command[]) =>
		(client: IClient, command: string, args: string, type: ChatType, target: IClient | undefined, settings: GameServerSettings) => {
			command = command.toLowerCase().trim();
			const func = commands.find(c => c.names.indexOf(command) !== -1);

			try {
				if (func && hasRoleNull(client, func.role)) {
					func.handler(context, client, args, type, target, settings);
				} else {
					return false;
				}
			} catch (e) {
				if (isErrorAlike(e) && isUserError(e as Error)) {
					saySystem(client, e.message);
				} else {
					throw e;
				}
			}

			return true;
		};

const chatTypes = new Map<string, ChatType>();
chatTypes.set('p', ChatType.Party);
chatTypes.set('party', ChatType.Party);
chatTypes.set('s', ChatType.Say);
chatTypes.set('say', ChatType.Say);
chatTypes.set('t', ChatType.Think);
chatTypes.set('think', ChatType.Think);
chatTypes.set('ss', ChatType.Supporter);
chatTypes.set('s1', ChatType.Supporter1);
chatTypes.set('s2', ChatType.Supporter2);
chatTypes.set('s3', ChatType.Supporter3);
chatTypes.set('c', ChatType.OutOfCharacter);
chatTypes.set('ooc', ChatType.OutOfCharacter);
chatTypes.set('r', ChatType.Whisper);
chatTypes.set('reply', ChatType.Whisper);
chatTypes.set('w', ChatType.Whisper);
chatTypes.set('whisper', ChatType.Whisper);

export function parseCommand(text: string, type: ChatType): { command?: string; args: string; type: ChatType; } {
	if (!isCommand(text) || text.toLowerCase().startsWith('/shrug')) {
		return { args: text, type };
	}

	const { command, args } = processCommand(text);

	if (command) {
		const chatType = chatTypes.get(command.toLowerCase());

		if (chatType !== undefined) {
			if (chatType === ChatType.Think) {
				type = type === ChatType.Party ? ChatType.PartyThink : ChatType.Think;
			} else {
				type = chatType;
			}

			return { args, type };
		}
	}

	return { command, args, type };
}

export function getChatPrefix(type: ChatType) {
	switch (type) {
		case ChatType.Party:
		case ChatType.PartyThink:
			return '/p ';
		case ChatType.Supporter:
			return '/ss ';
		case ChatType.Dismiss:
			return '/dismiss ';
		case ChatType.Whisper:
			return '/w ';
		default:
			return '';
	}
}

