import { noop, flatMap, uniq } from 'lodash';
import { HidingStats, CharacterStateEx, AccountParty } from '../common/interfaces/adminInterfaces';
import { isMod } from '../common/accountUtils';
import { findById, flatten, delay } from '../common/utils';
import { config, args, gameServers } from './config';
import { logger } from './logger';
import { findAccountSafe, findHideIds, findHideIdsRev, Account, updateAccount } from './db';
import { createAccountChanged } from './api/internal';
import { TokenService } from './serverInterfaces';
import { World } from './world';
import { InternalAdminApi } from './api/internal-admin';
import { EndPoints } from './api/admin';
import { UserError } from './userError';
import { AdminService } from './services/adminService';
import { InventoryObject } from '../common/interfaces/interfaces';
import { InventoriesService } from './services/inventoriesService';
import { ServerStatus, InternalLoginServerState, InternalLoginApi, InternalGameServerState, InternalApi } from '../common/interfaces/apisInterfaces';
import { IAccount, ICharacter } from '../common/interfaces/dbInterfaces';
// import { taskQueue } from './utils/taskQueue';

export const serverStatus: ServerStatus = {
	diskSpace: '',
	memoryUsage: '',
	cpuUsage: '',
	certificateExpiration: '',
};

export const loginServers: InternalLoginServerState[] = [
	{
		id: 'login',
		state: {
			updating: false,
			dead: true,
		},
		api: createApi<InternalLoginApi>(config.local, 'api-internal-login', config.token),
	},
];

export const adminServer = config.adminLocal && !args.admin ? {
	id: 'admin',
	api: createApi<InternalAdminApi>(config.adminLocal, 'api-internal-admin', config.token),
} : undefined;

export const servers: InternalGameServerState[] = [];

if (args.login || args.admin) {
	servers.push(...gameServers.map(s => ({
		id: s.id,
		state: {
			...s,
			offline: true,
			dead: true,
			maps: 0,
			online: 0,
			onMain: 0,
			queued: 0,
			shutdown: false,
			filter: false,
			settings: {},
		},
		api: createApi<InternalApi>(s.local, 'api-internal', config.token),
	})));
}

export function findServer(id: string) {
	return findById(servers, id);
}

export function getLoginServer(_id: string) {
	return loginServers[0];
}

export function getServer(id: string) {
	const server = findServer(id);

	if (!server) {
		throw new Error(`Invalid server ID (${id})`);
	}

	return server;
}

export function createApi<T extends {}>(host: string, url: string, apiToken: string): T {
	return new Proxy<T>({} as any, {
		get: (_, key) =>
			(...args: any[]) =>
				Promise.resolve<T>(fetch(`http://${host}/${url}/api`, {
					method: 'POST',
					body: JSON.stringify({ method: key, args }),
					headers: { 'api-token': apiToken, 'Content-Type': 'application/json' },
				}).then(async res => {
					const contentType = res.headers.get('content-type') || '';
					const text = await res.text();
					let data: any = text;

					if (contentType.includes('application/json')) {
						try {
							data = JSON.parse(text);
						} catch {
							data = text || null;
						}
					}

					if (!res.ok) {
						const message = data?.error || `${String(key)} failed (${res.status})`;
						throw Object.assign(new Error(message), { statusCode: res.status, error: data });
					}

					return data;
				})),
	});
}

function mapGameServers<T>(action: (server: InternalGameServerState) => Promise<T> | T) {
	return Promise.all(servers.filter(s => !s.state.dead).map(action));
}

export function createJoin(): typeof join {
	return join;
}

async function join(joinServer: InternalGameServerState, account: IAccount, character: ICharacter): Promise<string> {
	try {
		const kicked = await mapGameServers(s => {
			if (isMod(account) && s !== joinServer) {
				return false;
			} else {
				return s.api.kick(account._id.toString(), undefined).catch(e => (logger.error(e), false));
			}
		});

		if (kicked.some(x => x)) {
			await delay(2000);
		}

		return await joinServer.api.join(account._id.toString(), character._id.toString());
	} catch (e) {
		const error = e as any;
		if (error && error.error && error.error.userError) {
			throw new UserError(error.error.error);
		} else {
			logger.error(error);
			throw new Error('Internal error');
		}
	}
}

let accountChangedHandler = (_accountId: string) => Promise.resolve();

export function init(world: World, tokens: TokenService) {
	accountChangedHandler = createAccountChanged(world, tokens, findAccountSafe);
}

export async function accountChanged(accountId: string) {
	if (args.login || args.admin) {
		await mapGameServers(s => {
			s.api.accountChanged(accountId).catch(noop);
		});
	}
}

export async function characterStateChanged(accountId: string, characterId: string, state: Partial<CharacterStateEx>) {
	if (args.login || args.admin) {
		await mapGameServers(s => {
			s.api.characterStateUpdate(accountId, characterId, state).catch(noop);
		});
	} else {
		await accountChangedHandler(accountId);
	}
}


export async function accountHidesChanged(accountId: string, hideId: string) {
	if (args.login || args.admin) {
		await mapGameServers(s => {
			s.api.accountHidesChanged(accountId, hideId).catch(noop);
		});
	}
}

export async function accountMerged(accountId: string, mergedId: string) {
	await mapGameServers(s => { s.api.accountMerged(accountId, mergedId).catch(noop); });
}

export async function accountStatus(accountId: string) {
	const statuses = await mapGameServers(s => s.api.accountStatus(accountId).catch(() => ({ online: false })));
	return statuses.filter(s => !!s.online);
}

export async function getClientData(accountId: string) {
	return mapGameServers(s => s.api.getClientData(accountId));
}

export async function accountAround(accountId: string) {
	const users = await mapGameServers(s => s.api.accountAround(accountId).catch(() => []));
	return flatten(users).sort((a, b) => a.distance - b.distance).slice(0, 10);
}

export async function accountParty(accountId: string) {
	const parties = await mapGameServers(s => s.api.accountParty(accountId).catch(() => []));
	return parties.filter(p => p) as AccountParty[];
}

export async function accountHidden(accountId: string): Promise<HidingStats> {
	const [users, permaHidden, permaHiddenBy] = await Promise.all([
		mapGameServers(s => s.api.accountHidden(accountId).catch(() => ({ account: '', hidden: [], hiddenBy: [] }))),
		findHideIds(accountId),
		findHideIdsRev(accountId),
	]);

	return {
		account: accountId,
		hidden: uniq(flatMap(users, u => u.hidden)) as unknown as any, // TODO: check what is going with type here!
		hiddenBy: uniq(flatMap(users, u => u.hiddenBy)) as unknown as any,
		permaHidden,
		permaHiddenBy,
	};
}
export async function getAccountInventory(accountId: string): Promise<InventoryObject> {
	const onlineServers = servers.filter(s => !s.state.dead);
	for (const server of onlineServers) {
		try {
			const accountStatus = await server.api.accountStatus(accountId);
			if (accountStatus.online) {
				const inv = await server.api.inventoryModifier(accountId, false) as InventoryObject;
				return inv;
			}
		} catch (error) {
			// ignored
		}
	}
	const account = await Account.findById(accountId);
	return account && account.inventory ? account.inventory : InventoriesService.emptyInventoryObject();
}
export async function setAccountInventory(accountId: string, inventoryObject: InventoryObject): Promise<void> {
	const onlineServers = servers.filter(s => !s.state.dead);
	let wasModified = false;
	for (const server of onlineServers) {
		try {
			const accountStatus = await server.api.accountStatus(accountId);
			if (accountStatus.online) {
				await server.api.inventoryModifier(accountId, true, inventoryObject) as InventoryObject;
				wasModified = true;
			}
		} catch (error) {
			// ignored
		}
	}
	if (!wasModified) {
		await updateAccount(accountId, { inventory: inventoryObject});
	}
}

export type RemovedDocument = ReturnType<typeof createRemovedDocument>;

export const createRemovedDocument =
	(endPoints: EndPoints | undefined, adminService: AdminService | undefined) =>
		(model: 'events' | 'ponies' | 'accounts' | 'auths' | 'origins', id: string) => {
			endPoints && model in endPoints && (endPoints as any)[model].removedItem(id);
			adminService && adminService.removedItem(model, id);
			return adminServer ? adminServer.api.removedDocument(model, id).catch(noop) : Promise.resolve();
		};
