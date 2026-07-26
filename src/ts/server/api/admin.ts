import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { escapeRegExp } from 'lodash';
import moment from 'moment';
import {
	eventFields, AccountDetails, OtherStats,  EndPointEvents, ChatLogSearchQuery, MapId,
	DBQueryResults, SearchQueryWithAccount
} from '../../common/interfaces/adminInterfaces';
import { Account, Origin, Event, iterate, Session, SupporterInvite as DBSupporterInvite,
	findAccount, ID, Auth, iterateThrottle } from '../db';
import { servers, serverStatus, loginServers } from '../internal';
import { encodeEvent, BaseTimes, getBaseDate, getBaseTimes } from '../adminEncoders';
import { createLiveEndPoint, LiveEndPoint, LiveEndPointConfig } from '../liveEndPoint';
import * as paths from '../paths';
import { logger, logServer } from '../logger';
import { loadSettings, saveSettings } from '../settings';
import { empty, removeItemFast } from '../../common/utils';
import { AdminState, InternalLoginServerState,
	InternalGameServerState } from '../../common/interfaces/apisInterfaces';
import { BaseValues, IAccount, IAuth, IEvent, ISession, ISupporterInvite,
	SupporterInvite, UpdateOrigin, UserCountStats } from '../../common/interfaces/dbInterfaces';

import { Settings, GameServerSettings } from '../../common/interfaces/settingsInterfaces';
import { Query } from 'mongoose';
import { TimestampData } from '../../common/interfaces/interfaces';
import { SuspiciousSearcher } from '../dbSearcher/suspiciousSearcher';
import { Types } from 'mongoose';

let cacheOtherStats: TimestampData<OtherStats> | undefined = undefined;


export async function taskCollectOtherStats(): Promise<TimestampData<OtherStats>> {
	const start = Date.now();
	let totalIgnores = 0;
	let authsWithEmptyAccount = 0;
	let authsWithMissingAccount = 0;
	const accounts = Account.find({ 'ignores.0': { $exists: true } }, 'ignores').lean() as unknown as Query<IAccount, IAccount>;
	await iterate(accounts, ({ ignores }) => {
		totalIgnores += ignores!.length;
	});
	const promises: Promise<number>[] = [];
	await iterateThrottle(() => Auth.find(empty, 'account').lean() as unknown as Query<IAuth, IAuth>, 512, async({ account }) => {
		if (!account) {
			authsWithEmptyAccount++;
		} else {
			const promise = Account.countDocuments({_id: account._id}).exec();
			promises.push(promise);
			const count = await promise;
			removeItemFast(promises, promise);
			if (!count) {
				authsWithMissingAccount++;
			}
		}
	});
	await Promise.all(promises);
	cacheOtherStats = {
		date: new Date().toISOString(),
		data: {
			authsWithEmptyAccount,
			authsWithMissingAccount,
			totalIgnores,
		}
	};
	logServer(`[task] collectOtherStats (${Date.now() - start}ms)`);
	return cacheOtherStats;
}


function encodeItems<T>(items: T[], base: BaseValues, encode: (items: T, base: BaseTimes) => any[]): any[][] {
	const baseValues = getBaseTimes(base);
	return items.map(i => encode(i, baseValues));
}

const eventTemplate: LiveEndPointConfig<IEvent> = {
	model: Event,
	fields: eventFields,
	encode(items, base) {
		base.createdAt = getBaseDate(items, i => i.createdAt!);
		base.updatedAt = getBaseDate(items, i => i.updatedAt);
		return encodeItems(items, base, encodeEvent);
	},
};

const events = createLiveEndPoint({
	...eventTemplate,
	query: {
		type: {
			$nin: ['Mod-Other', 'Mod-Report'],
		}
	},
});

const mods = createLiveEndPoint({
	...eventTemplate,
	query: {
		type: {
			$in: ['Mod-Other', 'Mod-Report'],
		}
	},
});

export async function findSuspicious(query: SearchQueryWithAccount<Types.ObjectId>): Promise<DBQueryResults<string>> {
	const searcher = await new SuspiciousSearcher('_id', query).find();

	return {
		items: searcher.items.map(e => e._id.toString()),
		itemsPerPage: searcher.itemsPerPage,
		page: searcher.page,
		total: searcher.total,
	};
}

export type EndPoints = {
	[key in EndPointEvents]: LiveEndPoint;
}

export function createEndPoints(): EndPoints {
	return { events, mods };
}

export function getAdminState(): AdminState {
	return {
		status: serverStatus,
		loginServers: loginServers.map(s => s.state),
		gameServers: servers.map(s => s.state),
	};
}

export async function forAllLoginServers(
	action: (server: InternalLoginServerState) => any, filter = (_: InternalLoginServerState) => true
) {
	await Promise.all(loginServers.filter(filter).map(action));
}

export async function forAllGameServers(
	action: (server: InternalGameServerState) => any, filter = (_: InternalGameServerState) => true
) {
	const liveServers = servers.filter(s => !s.state.dead);
	await Promise.all(liveServers.filter(filter).map(action));
}

export function actionForAllServers(action: string, accountId: string) {
	return forAllGameServers(s => s.api.action(action, accountId));
}

export function kickFromAllServers(accountId: string, reason?: string) {
	return forAllGameServers(s => s.api.kick(accountId, undefined, reason));
}

export function kickFromAllServersByCharacter(characterId: string, reason?: string) {
	return forAllGameServers(s => s.api.kick(undefined, characterId, reason));
}

function createFilter(id: string) {
	return (server: { id: string; }) => id === '*' || server.id === id;
}

export async function notifyUpdate(server: string) {
	await Promise.all([
		forAllLoginServers(s => s.api.updateLiveSettings({ updating: true }), createFilter(server)),
		forAllGameServers(s => s.api.notifyUpdate(), createFilter(server)),
	]);
}

export function shutdownServers(server: string, value: boolean) {
	return forAllGameServers(s => s.api.shutdownServer(value), createFilter(server));
}

export async function resetUpdating(server: string) {
	await Promise.all([
		forAllLoginServers(s => s.api.updateLiveSettings({ updating: false }), createFilter(server)),
		forAllGameServers(s => s.api.cancelUpdate(), createFilter(server)),
		shutdownServers(server, false),
	]);
}

export async function reloadSettingsOnAllServers() {
	await Promise.all([
		forAllLoginServers(s => s.api.reloadSettings()),
		forAllGameServers(s => s.api.reloadSettings()),
	]);
}

const MAX_CHAT_SIZE = 1024 * 1024;
const MAX_CHAT_LINES = 8192;

function createSearchPattern(value: string) {
	const phrases = value.split('|').filter(Boolean);
	return phrases.length ? `(${phrases.map(escapeRegExp).join('|')})` : escapeRegExp(value);
}

function createTagPattern(values: string[]) {
	return values.length ? `.*\\[(${values.map(escapeRegExp).join('|')})\\]` : '';
}

function includeServersAndMaps(search: string, servers: string[], maps: string[]) {
	return `${createTagPattern(servers)}${createTagPattern(maps)}.*${createSearchPattern(search)}`;
}

function grepFile(pattern: string, file: string, caseInsensitive: boolean, maxSize: number) {
	return new Promise<{ text: string; truncated: boolean; }>((resolve, reject) => {
		const args = ['-a', '-E', ...(caseInsensitive ? ['-i'] : []), '-e', pattern, '--', file];
		const child = spawn('grep', args, { stdio: ['ignore', 'pipe', 'pipe'] });
		const chunks: Buffer[] = [];
		let size = 0;
		let truncated = false;
		let errors = '';

		child.stdout.on('data', (chunk: Buffer) => {
			chunks.push(chunk);
			size += chunk.length;

			while (chunks.length > 1 && (size - chunks[0].length) >= maxSize) {
				size -= chunks.shift()!.length;
				truncated = true;
			}
		});
		child.stderr.on('data', chunk => errors += chunk);
		child.on('error', reject);
		child.on('close', code => {
			if (code !== 0 && code !== 1) {
				reject(new Error(errors || `grep exited with ${code}`));
				return;
			}

			let text = Buffer.concat(chunks).toString('utf8');

			if (truncated) {
				text = text.substring(text.indexOf('\n') + 1);
			}

			resolve({ text, truncated });
		});
	});
}

async function grepLog(pattern: string, date: string, caseInsensitive: boolean) {
	const file = paths.pathTo('logs', `info.${moment(date).format('YYYYMMDD')}.log`);

	if (!fs.existsSync(file))
		return '';

	const { text, truncated } = await grepFile(pattern, file, caseInsensitive, MAX_CHAT_SIZE);
	const lines = text.split('\n');
	const cut = lines.length > (MAX_CHAT_LINES + 1);
	const log = cut ? lines.slice(-(MAX_CHAT_LINES + 1)).join('\n') : text;
	return truncated || cut ? `... more lines ...\n${log}` : log;
}

async function grepAllLogs(pattern: string, caseInsensitive: boolean) {
	const directory = paths.pathTo('logs');
	const files = fs.readdirSync(directory).filter(file => /^info\.\d+\.log$/.test(file)).sort().reverse();
	const results: string[] = [];
	let remaining = MAX_CHAT_SIZE;

	for (const file of files) {
		const { text, truncated } = await grepFile(pattern, path.join(directory, file), caseInsensitive, remaining);

		if (text) {
			results.push(`${/\d+/.exec(file)![0]}\n${truncated ? '... more lines ...\n' : ''}${text}`);
			remaining -= Buffer.byteLength(text);
		}

		if (truncated || remaining <= 0) {
			results.push('... more lines ...\n');
			break;
		}
	}

	return results.reverse().join('');
}

function postChatFilter(string: string, query: ChatLogSearchQuery) {
	const lines = string.split('\n');
	return lines.filter(e => {
		const afterAccountIdIndex = e.indexOf(']') + 1;
		const afterServerIndex = e.indexOf(']', afterAccountIdIndex) + 1;
		const afterMapIndex = e.indexOf(']', afterServerIndex) + 1;
		const server = e.substring(afterAccountIdIndex + 1, afterServerIndex - 1);
		const map = e.substring(afterServerIndex + 1, afterMapIndex - 1) as MapId;
		return (query.maps.length ? query.maps.includes(map) : true) && (query.servers.length ? query.servers.includes(server) : true);
	}).join('\n');
}

export async function getChatlog(query: ChatLogSearchQuery, caseInsensitive: boolean) {
	const search = query.search || '';

	if (query.servers.length || query.maps.length) {
		const pattern = includeServersAndMaps(search, query.servers, query.maps);
		return postChatFilter(await getChat(pattern, query.date || '', caseInsensitive), query);
	} else {
		return getChat(search && createSearchPattern(search), query.date || '', caseInsensitive);
	}
}

async function getChat(pattern: string, date: string, caseInsensitive: boolean) {
	try {
		if (!pattern) {
			return '';
		} else if (date === 'all') {
			return await grepAllLogs(pattern, caseInsensitive);
		} else {
			return await grepLog(pattern, date, caseInsensitive);
		}
	} catch (e) {
		console.error('Failed to fetch chatlog: ', e);
		return '<error>';
	}
}

export async function getChatForAccounts(accountIds: string[], chatlogQuery: ChatLogSearchQuery) {
	const accounts = await Account.find({ _id: { $in: accountIds } }, '_id merges').lean().exec();

	if (!accounts.length)
		return '';

	const map = new Map<string, string>();
	const multiple = accountIds.length > 1;

	for (const a of accounts) {
		const id = a._id.toString();
		const index = accountIds.indexOf(id) + 1;
		map.set(id, multiple ? `[${index}]` : '');

		for (const merge of (a.merges || [])) {
			if (merge.id && !accountIds.includes(merge.id)) {
				map.set(merge.id, multiple ? `[${index}:merged]` : '[merged]');
			}
		}
	}

	const { servers, maps, search = '', date = '' } = chatlogQuery;
	const ids = `\\[(${Array.from(map.keys()).map(escapeRegExp).join('|')})\\]`;
	const hasMapsOrServers = servers.length || maps.length;
	let query = ids;

	if (hasMapsOrServers) {
		query += includeServersAndMaps(search, servers, maps);
	} else if (search) {
		query += `.*${createSearchPattern(search)}`;
	}

	let chat = await getChat(query, date, false);

	if (hasMapsOrServers) {
		chat = postChatFilter(chat, chatlogQuery);
	}

	return chat.replace(/^([0-9:]+) \[([a-f0-9]{24})\]/gmu, (_, date, id) =>
		`${date} ${map.has(id) ? map.get(id) : `[${id}]`}`);
}

export async function clearSessions(accountId: string) {
	const clearIds: string[] = [];

	await iterate<ISession>(Session.find({ session: { $exists: true } }).lean() as any, session => {
		try {
			if (session.session) {
				const data = JSON.parse(session.session);
				const user = data && data.passport && data.passport.user;

				if (user === accountId) {
					clearIds.push(session._id.toString());
				}
			}
		} catch (e) {
			logger.error('Error when claring session', e, session._id, session.session);
		}
	});

	await Session.deleteMany({ _id: { $in: clearIds } }).exec();
}

export async function updateOrigin(update: UpdateOrigin) {
	await Origin.updateOne({ ip: update.ip }, update, { upsert: true }).exec();
}

export async function getUserCounts(): Promise<UserCountStats[]> {
	const statsFile = paths.pathTo('settings', `user-counts.log`);

	try {
		const content = await fs.readFileAsync(statsFile, 'utf8');
		const lines = content.trim().split(/\n/);
		return lines.map(line => JSON.parse(line));
	} catch {
		return [];
	}
}

function convertInvite(invite: ISupporterInvite): SupporterInvite {
	return {
		_id: invite._id.toString(),
		name: invite.name,
		info: invite.info,
		source: invite.source.toHexString(),
		target: invite.target.toHexString(),
		active: invite.active,
		updatedAt: invite.updatedAt,
		createdAt: invite.createdAt,
	};
}

export async function getAccountDetails(accountId: ID): Promise<AccountDetails> {
	const [account, invitesReceived, invitesSent] = await Promise.all([
		findAccount(accountId, 'merges supporterLog banLog state'),
		DBSupporterInvite.find({ target: accountId }).exec(),
		DBSupporterInvite.find({ source: accountId }).exec(),
	]);

	return account ? {
		merges: account.merges || [],
		banLog: account.banLog || [],
		supporterLog: account.supporterLog || [],
		invitesReceived: invitesReceived.map(convertInvite),
		invitesSent: invitesSent.map(convertInvite),
		state: account.state || {},
	} : {
		merges: [],
		banLog: [],
		supporterLog: [],
		invitesReceived: [],
		invitesSent: [],
		state: {},
	};
}

export function getOtherStats(): TimestampData<OtherStats> | undefined {
	return cacheOtherStats;
}

export async function updateServerSettings(currentSettings: Settings, update: Partial<Settings>) {
	const settings = await Promise.resolve(loadSettings());
	Object.assign(currentSettings, settings, update);

	await saveSettings(currentSettings);
	await reloadSettingsOnAllServers();
}

export async function updateGameServerSettings(
	currentSettings: Settings, serverId: string, update: Partial<GameServerSettings>
) {
	const settings = await Promise.resolve(loadSettings());
	Object.assign(currentSettings, settings);

	const serverSettings = currentSettings.servers[serverId] = currentSettings.servers[serverId] || {};
	Object.assign(serverSettings, update);

	await saveSettings(currentSettings);
	await reloadSettingsOnAllServers();
}
