import fs from 'fs';
import moment from 'moment';
import {
	eventFields, AccountDetails, OtherStats,  EndPointEvents, ChatLogSearchQuery, MapId,
	DBQueryResults, SearchQueryWithAccount
} from '../../common/interfaces/adminInterfaces';
import { execAsync } from '../serverUtils';
import { Account, Origin, Event, iterate, Session, SupporterInvite as DBSupporterInvite,
	findAccount, ID, Auth, iterateThrottle } from '../db';
import { servers, serverStatus, loginServers } from '../internal';
import { encodeEvent, BaseTimes, getBaseDate, getBaseTimes } from '../adminEncoders';
import { createLiveEndPoint, LiveEndPoint, LiveEndPointConfig } from '../liveEndPoint';
import * as paths from '../paths';
import { logger, logServer } from '../logger';
import { loadSettings, saveSettings } from '../settings';
import { empty, flatten, isErrorAlike, removeItemFast } from '../../common/utils';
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
	logServer(`[task] updatePastSupporters (${Date.now() - start}ms)`);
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

function sanitizeValue(value: string) {
	return value
		.replace(/\\/g, '\\\\')
		.replace(/"/g, '\\"')
		.replace(/\./g, '\\.')
		.replace(/\*/g, '\\*')
		.replace(/\$/g, '\\*')
		.replace(/\^/g, '\\*');
}

function includeServersAndMaps(search: string, servers: string[], maps: string[]) {
	const serversStr = servers.join('|');
	const mapsStr = maps.join('|');
	return `${serversStr ? `.*\\[${serversStr}\\].*` : ''}${mapsStr ? `.*\\[${mapsStr}\\].*` : ''}.*${sanitizeValue(search || '')}.*`;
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
	if (query.servers.length || query.maps.length) {
		const search = includeServersAndMaps(query.search || '', query.servers , query.maps);
		return postChatFilter(await getChat(search, query.date || '', caseInsensitive, false), query);
	} else {
		return getChat(query.search || '', query.date || '', caseInsensitive, true);
	}
}

export async function getChat(search: string, date: string, caseInsensitive: boolean, sanitizeQuery = true) {
	const query = sanitizeQuery ? sanitizeValue(search) : search;
	const flags = caseInsensitive ? '-i -E ' : '-E ';
	const options = { maxBuffer: 1 * 1024 * 1024 }; // 1MB

	async function fetchChatlog(lines: number) {
		const logFile = paths.pathTo('logs', `info.${moment(date).format('YYYYMMDD')}.log`);
		const { stdout } = await execAsync(`grep ${flags}"${query}" "${logFile}" | tail -n ${lines}`, options);
		return stdout;
	}

	try {
		if (!search) {
			return '';
		} else if (date === 'all') {
			const { stdout } = await execAsync(`for f in ${paths.pathTo('logs')}/*.log; do `
				+ `echo "$f" | grep -o '[0-9]*';`
				+ `cat "$f" | grep ${flags}"${query}";`
				+ `done`, options);
			return stdout;
		} else {
			let lines = 8192;
			let more = '';

			do {
				try {
					const log = await fetchChatlog(lines);
					return more + log;
				} catch (e) {
					if (isErrorAlike(e) && e.message !== 'stdout maxBuffer exceeded') {
						throw e;
					}
				}

				lines /= 2;
				more = '... more lines ...\n';
			} while (lines > 1);

			return '<error size exceeded>';
		}
	} catch (e) {
		console.error('Failed to fetch chatlog: ', e);
		return '<error>';
	}
}

export async function getChatForAccounts(accountIds: string[], chatlogQuery: ChatLogSearchQuery) {
	const accounts = await Account.find({ _id: { $in: accountIds } }, '_id merges').lean().exec();
	const map = new Map<string, string>();
	const ids = flatten(accounts.map(a => [a._id.toString(), ...(a.merges || []).map(a => a.id)]));

	const offset = accountIds.length > 1 ? 1 : 0;
	for (const a of accounts) {
		const index = accountIds.indexOf(a._id.toString());
		map.set(a._id.toString(), (offset ? index !== undefined : index) ? `[${index + offset}]` : ``);

		(a.merges || []).forEach(({ id }) => {
			map.set(id, index ? `[${index}:merged]` : `[merged]`);
		});
	}
	let query = '';
	let sanitize = true;
	const hasMapsAndServers = chatlogQuery.servers.length || chatlogQuery.maps.length ;
	const search = hasMapsAndServers ? includeServersAndMaps(chatlogQuery.search || '', chatlogQuery.servers , chatlogQuery.maps) : chatlogQuery.search;
	if (search) {
		const idsQ = `(${ids.map(v => sanitizeValue(v)).join('|')})`;
		query = `${idsQ}.*${hasMapsAndServers ? search : sanitizeValue(chatlogQuery.search || '')}.*`;
		sanitize = false;
	} else {
		query = ids.join('|');
	}
	let chat = await getChat(query, chatlogQuery.date || '', false, sanitize);
	if (hasMapsAndServers) {
		chat = postChatFilter(chat, chatlogQuery);
	}

	const fixed = chat.replace(/^([0-9:]+) \[([a-f0-9]{24})\]/gmu, (_, date, id) =>
		`${date} ${map.has(id) ? map.get(id) : `[${id}]`}`);

	return fixed;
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
