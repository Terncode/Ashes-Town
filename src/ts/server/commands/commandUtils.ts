import { hasRole } from '../../common/accountUtils';
import { ChatType } from '../../common/interfaces/interfaces';
import { GameServerSettings } from '../../common/interfaces/settingsInterfaces';
import { saySystem } from '../chat';
import { logger } from '../logger';
import { IClient } from '../serverInterfaces';
import { UserError } from '../userError';
import { CommandContext } from './commands';

export type CommandHandler = (
    context: CommandContext, client: IClient, message: string, type: ChatType,
    target: IClient | undefined, settings: GameServerSettings
) => any;

export interface Command {
    names: string[];
    help: string;
    role: string;
    spam?: boolean;
    handler: CommandHandler;
}

export type CommandFn = typeof command;

export function command(
	names: string[], help: string, role: string, handler: CommandHandler, spam = false
): Command {
	return { names, help, role, handler, spam };
}


export function hasRoleNull(client: IClient, role: string) {
	if (!role || hasRole(client.account, role))
		return true;
	const supporterLevel = client.supporter ?? -0xF;

	return (role === 'sup1' && (supporterLevel >= 1 || client.mod)) ||
		(role === 'sup2' && (supporterLevel >= 2 || client.mod)) ||
		(role === 'sup3' && (supporterLevel >= 3 || client.mod));
}

export function execWithFileName(client: IClient, message: string, action: (fileName: string) => Promise<any>) {
	const fileName = message.replace(/[^a-zA-Z0-9_-]/g, '');

	if (!fileName) {
		throw new UserError('invalid file name');
	}

	action(fileName)
		.catch(e => (logger.error(e), e.message))
		.then(error => saySystem(client, error || 'saved'));
}


