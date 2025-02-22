
import { console, dailyfile } from 'tracer';
import * as chalk from 'chalk';
import { ChatType, isPublicChat } from '../common/interfaces/interfaces';
import { IClient } from './serverInterfaces';
import { getChatPrefix } from './commands/commands';
import { isMutedOrShadowed } from './playerUtils';
import { pathTo } from './paths';
import { ID } from './db';
import { appendFile, existsSync, mkdirSync, readFile } from 'fs';
import * as moment from 'moment';
import { OriginInfo } from '../common/interfaces/dbInterfaces';
import { ServerConfig } from '../common/interfaces/settingsInterfaces';
import { AuditLogAction } from '../common/interfaces/adminInterfaces';

//create audit-logs folder
const auditLogsDirectory = 'audit-logs';
const directoryPath = pathTo(auditLogsDirectory);
if (!existsSync(directoryPath)) {
	mkdirSync(directoryPath);
}


const { reset, gray, magenta, cyan, green, yellow, red } = chalk;

function format(color: (text: string) => string) {
	//'[{{timestamp}}] [{{title}}] {{message}} ({{file}}:{{line}})',
	return [
		reset('['),
		gray('{{timestamp}}'),
		reset('] ['),
		color('{{title}}'),
		reset('] {{message}} '),
		gray('({{file}}:{{line}})'),
	].join('');
}

export const logger = console({
	level: 0,
	dateformat: 'mmm dd HH:MM:ss',
	format: [
		format(reset),
		{
			trace: format(cyan),
			debug: format(magenta),
			info: format(green),
			warn: format(yellow),
			error: format(red),
		}
	],
} as any);

const daily = dailyfile({
	root: pathTo('logs'),
	maxLogFiles: Number.MAX_SAFE_INTEGER,
	dateformat: 'HH:MM:ss',
	format: '{{timestamp}} {{message}}', // ({{file}}:{{line}})
} as any);

export function log(message: string) {
	daily.info(message);
}

export function formatMessage(accountId: ID, type: string, message: string) {
	return `[${accountId}]${type}\t${message}`;
}

export function systemMessage(accountId: ID, message: string) {
	return formatMessage(accountId, '[system]', message);
}

function adminMessage(accountId: ID, message: string) {
	return formatMessage(accountId, '[admin]', message);
}

export function logSystem(accountId: ID, message: string) {
	log(systemMessage(accountId, message));
}

export function logAdmin(accountId: ID, message: string) {
	log(adminMessage(accountId, message));
}

export function logServer(message: string) {
	log(formatMessage('server', '', message));
}

export function logPerformance(message: string) {
	log(formatMessage('performance', '', message));
}

export function chat(
	server: ServerConfig, client: IClient, text: string, type: ChatType, ignored: boolean, target: IClient | undefined
) {
	let prefix = getChatPrefix(type);
	let mod = '';

	if (ignored) {
		mod = '[ignored]';
	} else if (isMutedOrShadowed(client)) {
		mod = '[muted]';
	} else if (client.accountSettings.ignorePublicChat && isPublicChat(type)) {
		mod = '[ignorepub]';
	}

	if (type === ChatType.Whisper) {
		prefix += `[${target ? `${target.accountId}${target.shadowed ? '][shadowed' : ''}` : 'undefined'}] `;
	}

	const message = formatMessage(
		client.accountId, `[${server.id}][${client.map.id}][${client.characterName}]${mod}`, `${prefix}${text}`);

	log(message);
}


export function writeAuditLog(
	server: ServerConfig,
	action: AuditLogAction,
	executerAccountId: string,
	actionAccountId?: string,
	ponyId?: string,
	originInfo?: OriginInfo,
	desc?: string) {
	const date = new Date();
	const fileName = getFileName(server, new Date);
	const file = pathTo(auditLogsDirectory, fileName);
	appendAuditLog(`Action: ${action}`, file);
	appendAuditLog(`Time: ${date.toISOString()}`, file);
	appendAuditLog(`Executer: ${executerAccountId}`, file);
	appendAuditLog(`Account: ${actionAccountId || ''}`, file);
	appendAuditLog(`Pony: ${ponyId || ''}`, file);
	const origin = originInfo ? `${originInfo.ip} | ${originInfo.country} | ${(originInfo.last && originInfo.last.toISOString()) || ''}` : '';
	appendAuditLog(`OriginInfo: ${origin}`, file);
	appendAuditLog(`Description: ${desc || ''}`, file);
	appendAuditLog(``, file);
	return `[${server.id}] [${action}] [by ${executerAccountId}] ${desc}`;
}

export function readAuditLog(serverID: string, date: string) {
	return new Promise<string>((resolve, reject) => {
		const fileName = getFileName({ id: serverID}, date);
		const file = pathTo(auditLogsDirectory, fileName);
		readFile(file, 'utf-8', (error, data) => {
			if (error) {
				reject(error);
			} else {
				resolve(data);
			}
		});
	});
}

function getFileName(server: { id: string }, date: Date | string) {
	return `${server.id}.${moment(date).format('YYYYMMDD')}.txt`;
}

let queue: string[][] = [];
let writing = false;
//lag free writer
async function appendAuditLog(entry: string, file: string) {
	entry = `${entry.replace(/\n/g, '\\n')}\n`;
	queue.push([file, entry]);

	if (writing)
		return;

	writing = true;
	while (queue.length) {
		const data = queue.shift()!;
		await appendFilePromise(data[0], data[1]);
	}
	writing = false;
}

function appendFilePromise(file: string, entry: string) {
	return new Promise<void>(resolve => {
		appendFile(file, entry, (error) => {
			if (error) {
				log(error.message);
			}
			resolve();
		});
	});
}
