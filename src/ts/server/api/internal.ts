import {
	AccountStatus, Stats, StatsTable, TruncatedClient, ClientsMapperData, CharacterStateEx, ClientData
} from '../../common/interfaces/adminInterfaces';
import { isBanned, supporterData } from '../../common/admin/adminUtils';
import { IClient, TokenService, GetSettings } from '../serverInterfaces';
import {
	FindAccountSafe, FindAuth, FindCharacterSafe, findAccountSafe, findCharacterSafe,
	findAuth, HasActiveSupporterInvites, hasActiveSupporterInvites
} from '../db';
import { World, findClientsAroundAccountId, findClientByAccountId, getClientPartyMembers } from '../world';
import { HidingService, saveHidingData } from '../services/hiding';
import { meetsRequirement } from '../../common/accountUtils';
import { StatsTracker } from '../stats';
import { createReloadSettings } from './internal-common';
import { UserError } from '../userError';
import { liveSettings } from '../liveSettings';
import { formatDuration, invalidEnum, isServerActuallyOffline } from '../../common/utils';
import { timingEntries, setTimingEnabled } from '../timing';
import { toPairs, groupBy } from 'lodash';
import { getSizeOfMap } from '../serverMap';
import { holdItem, teleportTo, unholdItem } from '../playerUtils';
import { getWorldPerfStats } from '../worldPerfStats';
import { InventoryObject } from '../../common/interfaces/interfaces';
import { encodeInventory } from '../../common/encoders/inventoryEncoder';
import { ClientsMapper } from '../serverUtils';
import { entityNameMap } from '../../common/entities';
import { holdToy, unholdToy } from '../toysServer';
import { GameServerState, InternalApi } from '../../common/interfaces/apisInterfaces';
import { ICharacter, IAccount } from '../../common/interfaces/dbInterfaces';
import { ServerConfig, ServerLiveSettings } from '../../common/interfaces/settingsInterfaces';

export const createAccountChanged =
	(world: World, tokens: TokenService, findAccount: FindAccountSafe) =>
		async (accountId: string) => {
			const account = await findAccount(accountId);
			world.accountUpdated(account);

			if (isBanned(account)) {
				tokens.clearTokensForAccount(accountId);
			}
		};


export const createAccountHidesChanged =
		(world: World, hideService: HidingService) =>
			async (accountId: string, hideId: string) => {
				const accountClient = world.activeClients.getClientByAccountId(accountId);
				const hideClient = world.activeClients.getClientByAccountId(hideId);
				if (accountClient && hideClient) {
					hideService.unhide(accountClient, hideClient);
					hideService.unhide(hideClient, accountClient);
				}
			};

export const createAccountMerged =
	(hiding: HidingService) =>
		async (accountId: string, mergedId: string) =>
			await hiding.merged(accountId, mergedId);

function toAccountStatus(client: IClient | undefined, server: ServerConfig): AccountStatus {
	return client ? {
		online: true,
		character: client.characterName,
		characterId: client.characterId,
		characterHold: client.pony.options?.hold,
		server: server.id,
		supportsLetAndConst: client.supportsLetAndConst,
		map: client.map.id || '-',
		x: Math.round(client.pony.x),
		y: Math.round(client.pony.y),
		userAgent: client.userAgent,
		incognito: client.incognito,
		language: client.language,
		duration: formatDuration(Date.now() - client.connectedTime),
	} : { online: false };
}

export const createAccountStatus =
	(world: World, server: ServerConfig) =>
		async (accountId: string) =>
			toAccountStatus(findClientByAccountId(world, accountId), server);

export const createAccountAround =
	(world: World) =>
		async (accountId: string) =>
			findClientsAroundAccountId(world, accountId);

export const createAccountParty =
	(world: World) =>
		async (accountId: string) =>
			getClientPartyMembers(world, accountId);

export const createCharacterStateUpdate =
 (world: World) =>
 	async (accountId: string, characterId: string, state: Partial<CharacterStateEx>) => {
 		const serverId = state.server;
 		if (!serverId) {
 			return;
 		}
 		const updateClientCharacter = (client: IClient) => {
 			if (client.characterId === characterId) {
 				const characterState = client.character.state;
 				if (characterState) {
 					const serverState = characterState![serverId];
 					if (serverState) {
 						if ('toy' in state) {
 							serverState.toy = state.toy;
 						}
 						if ('hold' in state) {
 							serverState.hold = state.hold;
 						}
 					}
 				}
 			}
 		};
 		if (world.server.id === serverId) {
 			const onlineClient = world.activeClients.getClientByCharacterId(accountId, characterId);
 			const clientOffline = world.offlineClients.getClientByCharacterId(accountId, characterId);
 			const queueClient = world.joinQueue.getClientByCharacterId(accountId, characterId);
 			if (clientOffline) {
 				updateClientCharacter(clientOffline);
 			}
 			if (queueClient) {
 				updateClientCharacter(queueClient);
 			}

 			if (onlineClient) {
 				updateClientCharacter(onlineClient);
 				const pony = onlineClient.pony;
 				if ('hold' in state) {
 					if (state.hold) {
 						const entity = entityNameMap.get(state.hold);
 						if (entity) {
 							holdItem(pony, entity);
 						}
 					} else {
 						unholdItem(pony);
 					}
 				}
 				if ('toy' in state) {
 					if (state.toy) {
 						holdToy(pony,state.toy);
 					} else {
 						unholdToy(pony);
 					}
 				}
 			}
 		}
 	};


export const createHiddenStats =
	(hiding: HidingService) =>
		async (accountId: string) =>
			hiding.getStatsFor(accountId);

export const createGetClientData =
	(world: World) =>
		async (accountId: string): Promise<Partial<ClientData>> => {
			const client = findClientByAccountId(world, accountId);
			if (client) {
				return {
					camera: client.camera,
					party: client.party ? client.party.id : null,
					userAgent: client.userAgent,
					originalRequest: client.originalRequest,
					regionsCount: client.regions.length,
					isMobile: client.isMobile,
					language: client.language,
					connectedTime: client.connectedTime,
					accountSettings: client.accountSettings,
					selected: client.selected ? (world.getEntityById(client.selected.id)?.client?.accountId) : null,
					offlineClientsCount: world.offlineClients.clients.filter(e => e.accountId === accountId).length,
				};
			}
			return {};
		};

export const createTeleportTo =
	(world: World) =>
		async (adminAccountId: string, targetAccountId: string, them: boolean) => {
			const admin = findClientByAccountId(world, adminAccountId);
			const target = findClientByAccountId(world, targetAccountId);
			if (them && target && target.frozen)
				return;
			if (!them && admin && admin.frozen)
				return;
			if (admin && target && admin.map === target.map) {
				if (target.offline || admin.offline)
					return;

				if (them) {
					if (target.frozen)
						return;

					teleportTo(target, admin.pony.x, admin.pony.y);
				} else {
					if (admin.frozen)
						return;

					teleportTo(admin, target.pony.x, target.pony.y);
				}
			} else if (admin && target) {
				if (them) {
					if (target.frozen)
						return;

					world.switchToMap(target, admin.map, admin.pony.x, admin.pony.y);
				} else {
					if (admin.frozen)
						return;

					world.switchToMap(admin, target.map, target.pony.x, target.pony.y);
				}
			}
		};

async function setupPonyAuth(character: ICharacter, account: IAccount, findAuth: FindAuth) {
	if (character.site) {
		const auth = await findAuth(character.site, account._id);

		if (auth && !auth.disabled && !auth.banned) {
			character.auth = auth;
		}
	}
}

export const createJoin =
	(
		world: World, getSettings: GetSettings, server: ServerConfig,
		{ clearTokensForAccount, createToken }: TokenService, findAccount: FindAccountSafe,
		findCharacter: FindCharacterSafe, findAuth: FindAuth, live: ServerLiveSettings,
		hasInvite: HasActiveSupporterInvites
	) =>
		async (accountId: string, characterId: string) => {
			const offline = getSettings().isServerOffline;
			const loadedAt = Date.now();
			const account = await findAccount(accountId);
			if (offline || live.shutdown) {
				if (isServerActuallyOffline(!offline, account.roles)) {
					throw new UserError('Server is offline');
				}
			}
			const [character, supporterInvited] = await Promise.all([
				findCharacter(characterId, accountId),
				hasInvite(accountId),
			]);

			if (!meetsRequirement({ roles: account.roles, supporter: supporterData(account), supporterInvited }, server.require)) {
				throw new UserError('Server is restricted');
			}

			await setupPonyAuth(character, account, findAuth);

			character.lastUsed = new Date();
			account.settings = { ...account.settings, defaultServer: server.id };
			account.lastVisit = new Date();

			if (!account.settings.hidden) {
				account.lastOnline = new Date();
				account.lastCharacter = character._id;
			}

			await Promise.all([character.save(), account.save()]);

			world.kickByAccount(accountId);
			clearTokensForAccount(accountId);

			return createToken({ accountId, account, character, loadedAt });
		};

function getClientCountOnMainMap(world: World) {
	let count = 0;
	const map = world.getMainMap();

	for (const client of world.activeClients.clients) {
		if (client.map === map) {
			count++;
		}
	}

	return count;
}

export const createGetServerState =
	(server: ServerConfig, getSettings: GetSettings, world: World, live: ServerLiveSettings) =>
		async (): Promise<GameServerState> =>
			({
				id: server.id,
				name: server.name,
				path: server.path,
				desc: server.desc,
				flag: server.flag,
				host: server.host,
				alert: server.alert,
				flags: server.flags,
				require: server.require,
				dead: false,
				shutdown: live.shutdown,
				maps: world.maps.length,
				online: world.activeClients.clients.length,
				onMain: getClientCountOnMainMap(world),
				queued: world.joinQueue.clients.length,
				settings: getSettings(),
			});

export const createGetServerStats =
	(statsTracker: StatsTracker) =>
		async () =>
			statsTracker.getSocketStats();

export const createGetStatsTable =
	(world: World) =>
		async (stats: Stats) => {
			switch (stats) {
				case Stats.Country:
					return getCountryStats(world);
				case Stats.Support:
					return getSupportStats(world);
				case Stats.Maps:
					return getMapStats(world);
				default:
					invalidEnum(stats);
					return [];
			}
		};

export const createAction =
	(world: World) =>
		async (action: string, accountId: string) => {
			switch (action) {
				case 'unstuck':
					const client = findClientByAccountId(world, accountId);

					if (client) {
						world.resetToSpawn(client);
						world.kick(client, 'unstuck');
					}
					break;
				default:
					throw new Error(`Invalid action (${action})`);
			}
		};

export const createKick =
	(world: World, { clearTokensForAccount }: TokenService) =>
		async (accountId: string | undefined, characterId: string | undefined, reason?: string) => {
			if (accountId) {
				if (reason) {
					setTimeout(() => {
						clearTokensForAccount(accountId);
					});
				} else {
					clearTokensForAccount(accountId);
				}
				return world.kickByAccount(accountId, reason);
			} else if (characterId) {
				return world.kickByCharacter(characterId, reason);
			} else {
				return false;
			}
		};

export const createKickAll =
	(world: World, { clearTokensAll }: TokenService) =>
		async () => {
			world.kickAll();
			clearTokensAll();
		};

export const createNotifyUpdate =
	(world: World, live: ServerLiveSettings) =>
		async () => {
			live.updating = true;
			world.notifyUpdate();
			world.saveClientStates();
		};

export const createCancelUpdate =
	(live: ServerLiveSettings) =>
		async () => {
			live.updating = false;
		};

export const createShutdownServer =
	(world: World, live: ServerLiveSettings) =>
		async (value: boolean) => {
			live.shutdown = value;

			if (live.shutdown) {
				world.kickAll();
				saveHidingData(world.serverServices.services.hiding, world.server.id);
			}
		};

export const createInventoryModifier =
		(world: World) =>
			async (accountId: string, modify: boolean, inventory?: InventoryObject) => {
				if (modify) {
					if (inventory) {
						world.serverServices.services.inventory.storeInventory(accountId, inventory);
						const client = findClientByAccountId(world, accountId);
						if (client) {
							const updateInv = world.serverServices.services.inventory.getClientInventory(client);
							client.syncInventory(encodeInventory(updateInv));
						}
					}
					return undefined;
				} else {
					return world.serverServices.services.inventory.getAccountInventory(accountId);
				}
			};

export function createInternalApi(
	world: World, server: ServerConfig, reloadSettings: () => Promise<void>, getSettings: GetSettings,
	tokens: TokenService, hiding: HidingService, statsTracker: StatsTracker, live: ServerLiveSettings,
): InternalApi {
	return {
		reloadSettings: createReloadSettings(reloadSettings),
		state: createGetServerState(server, getSettings, world, live),
		stats: createGetServerStats(statsTracker),
		statsTable: createGetStatsTable(world),
		action: createAction(world),
		join: createJoin(
			world, getSettings, server, tokens, findAccountSafe, findCharacterSafe, findAuth, live, hasActiveSupporterInvites),
		kick: createKick(world, tokens),
		kickAll: createKickAll(world, tokens),
		accountChanged: createAccountChanged(world, tokens, findAccountSafe),
		accountMerged: createAccountMerged(hiding),
		accountStatus: createAccountStatus(world, server),
		accountAround: createAccountAround(world),
		accountParty: createAccountParty(world),
		characterStateUpdate: createCharacterStateUpdate(world),
		getClientData: createGetClientData(world),
		notifyUpdate: createNotifyUpdate(world, liveSettings),
		cancelUpdate: createCancelUpdate(liveSettings),
		shutdownServer: createShutdownServer(world, live),
		accountHidden: createHiddenStats(hiding),
		inventoryModifier: createInventoryModifier(world),
		getTimings: async () => timingEntries(),
		setTimingEnabled: async (isEnabled: boolean) => setTimingEnabled(isEnabled),
		getWorldPerfStats: async () => getWorldPerfStats(),
		teleportTo: createTeleportTo(world),
		accountHidesChanged: createAccountHidesChanged(world, hiding),
		// temporarily
		internalsExpose: async (selfCorrectActive, selfCorrectOffline, selfJoinQueue) => {
			const truncateClient = (client: IClient): TruncatedClient => {
				return {
					accountId: client.accountId,
					characterId: client.characterId,
					ponyId: client.pony.id,
					tokenId: client.tokenId || '',
				};
			};
			const mapClientData = (clients: ClientsMapper): ClientsMapperData => {
				return {
					clients: clients.clients.map(truncateClient),
					clientSet: Array.from(clients['clientSet']).map(truncateClient),
					mappedByAccountId: Array.from(clients['mappedByAccountId']).map(c => [c[0], truncateClient(c[1])]),
					mappedByPonyId: Array.from(clients['mappedByPonyId']).map(c => [c[0], truncateClient(c[1])]),
					mappedByCharacterId: Array.from(clients['mappedByCharacterId']).map(c => [c[0], truncateClient(c[1])]),
					mappedByTokenId: Array.from(clients['mappedByTokenId']).map(c => [c[0], truncateClient(c[1])]),
				};
			};

			const reMap = (clients: ClientsMapper) => {
				clients['mappedByAccountId'].clear();
				clients['mappedByCharacterId'].clear();
				clients['mappedByPonyId'].clear();
				clients['mappedByTokenId'].clear();
				for (const client of clients.clients) {
					clients['mappedByAccountId'].set(client.accountId, client);
					clients['mappedByCharacterId'].set(client.characterId, client);
					clients['mappedByPonyId'].set(client.pony.id, client);
					if (client.tokenId) {
						clients['mappedByTokenId'].set(client.tokenId, client);
					}
				}
			};
			if (selfCorrectActive) {
				reMap(world.activeClients);
			}
			if (selfCorrectOffline) {
				reMap(world.offlineClients);
			}
			if (selfJoinQueue) {
				reMap(world.joinQueue);
			}
			return {
				active: mapClientData(world.activeClients),
				joinQueue: mapClientData(world.joinQueue),
				offline: mapClientData(world.offlineClients)
			};
		},
	};
}


function getCountryStats(world: World): StatsTable {
	return [
		['country', 'users'],
		...toPairs(groupBy(world.activeClients.clients, c => c.country))
			.map(([key, value]) => ({ key, count: value.length }))
			.sort((a, b) => b.count - a.count)
			.map(({ key, count }) => [key, count.toString()]),
	];
}

function getSupportStats(world: World): StatsTable {
	let wasmYes = 0;
	let wasmNo = 0;
	let letAndConstYes = 0;
	let letAndConstNo = 0;

	for (const client of world.activeClients.clients) {
		if (client.supportsWasm) {
			wasmYes++;
		} else {
			wasmNo++;
		}

		if (client.supportsLetAndConst) {
			letAndConstYes++;
		} else {
			letAndConstNo++;
		}
	}

	function percent(yes: number, no: number) {
		return (yes * 100 / ((yes + no) || 1)).toFixed(0) + '%';
	}

	return [
		['supports', 'yes', 'no', ''],
		['wasm', wasmYes.toString(), wasmNo.toString(), percent(wasmYes, wasmNo)],
		['let & const', letAndConstYes.toString(), letAndConstNo.toString(), percent(letAndConstYes, letAndConstNo)],
	];
}

function getMapStats(world: World): StatsTable {
	return [
		['id', 'instance', 'entities', 'players', 'memory'],
		...world.maps.map(map => {
			const { entities, memory } = getSizeOfMap(map);

			return [
				map.id,
				map.instance || '',
				entities.toString(),
				`${world.activeClients.clients.reduce((sum, c) => sum + (c.map === map ? 1 : 0), 0).toString()} (d${map.clientCount})`,
				`${(memory / 1024).toFixed()} kb`,
			];
		}),
	];
}
