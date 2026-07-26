import moment from 'moment';
import { isEqual, pick } from 'lodash';
import { Socket, SocketServer, Method, ClientExtensions } from 'ag-sockets';
import { AccountCounters, InventoryItem, InventoryObject, Subscription } from '../common/interfaces/interfaces';
import { HOUR, INVENTORY_ROW_SIZE, SUPPORTED_INV_ROWS, SupporterTier } from '../common/constants';
import { fromNow, formatDuration, pushUniq, isErrorAlike, getSupData, clamp } from '../common/utils';
import { hasRole } from '../common/accountUtils';
import {
	AccountState, AuthDetails, MergeAccountData,
	FindAccountQuery, ClearOrignsOptions, ModelTypes, Stats,
	CharacterState, CharacterStateEx, AuditLogAction,
	SearchQuery,
	ChatLogSearchQuery,
	SearchQueryWithAccount
} from '../common/interfaces/adminInterfaces';
import { TokenData } from './serverInterfaces';
import { createDeferSubscription, toAccountData, toPonyObjectAdmin } from './serverUtils';
import {
	 Account, Character, Auth, checkIfAdmin, ID, findCharacterById, updateAuth, queryAuths,
	nullToUndefined, findAccount, findFriendIds, findCharacter, removeHides, updateCharacterState,
	Origin,
	SuspiciousMessage
} from './db';
import {
	updateAccountSafe, setRole, addEmail, removeEmail, removeIgnore, updateAccountCounter, timeoutAccount,
	addIgnores, setAccountState, findAccounts, getAccountsByEmails, getAccountsByOrigin,
	removeAccount, setAccountAlert, updateCounter
} from './api/admin-accounts';
import {
	getAdminState, kickFromAllServers, notifyUpdate, clearSessions, actionForAllServers, updateOrigin,
	getChatForAccounts, shutdownServers, resetUpdating, getUserCounts, getAccountDetails,
	EndPoints, getOtherStats, updateGameServerSettings, updateServerSettings, forAllGameServers, forAllLoginServers,
	getChatlog,
	findSuspicious,
} from './api/admin';
import {
	findPonies, removeCharactersAboveLimit, createCharacter, removeCharacter, assignCharacter, removeAllCharacters
} from './api/ponies';
import { 
	accountStatus, accountAround, getServer, getLoginServer, RemovedDocument, accountHidden,
	getAccountInventory, getClientData, accountChanged, setAccountInventory, accountHidesChanged,
	accountParty, characterStateChanged
} from './internal';
import { readAuditLog, logSystem } from './logger';
import { AdminService } from './services/adminService';
import { getOriginStats, clearOrigins, removeAllOrigins, removeOrigins, addOrigin, clearOriginsForAccounts } from './api/origins';
import { getDuplicateEntries, getAllDuplicatesQuickInfo, getAllDuplicatesWithInfo } from './api/duplicates';
import { splitAccounts } from './api/merge';
import { removeAuth, assignAuth } from './api/admin-auths';
import { removeFriend, addFriend } from './accountUtils';
import { createReporter } from './reporter';
import { getInventoryItemById } from '../common/inventory';
import { adminServerStatus, adminStats, resetAdminStats } from './adminStats';
import { getEntityTypesAndNames } from '../common/entities';
import { DefinedLocalization } from '../common/localization';
import { convertToysToNewFormat, Toy, toys, hasToyUnlocked2 } from '../common/toys';
import { ClientAdminActionsTemplate, ClientUpdate } from '../common/clientAdminActionsTemplate';
import { IAdminServerActions } from '../common/interfaces/apisInterfaces';
import {
	IAccount, UpdateOrigin, ICharacter, PonyCreator, AuthUpdate, AccountUpdate, AccountOrigins,
	OriginInfo
} from '../common/interfaces/dbInterfaces';
import { ServerConfig, Settings, GameServerSettings } from '../common/interfaces/settingsInterfaces';
import { SubscriptionLike } from 'rxjs';
import { Types } from 'mongoose';

const ACCOUNT_UPDATE_FIELDS: (keyof AccountUpdate)[] = [
	'name', 'note', 'alert', 'flags', 'supporterFlags', 'mute', 'shadow', 'ban',
];

@Socket({
	id: 'admin',
	path: '/ws-admin',
	connectionTokens: true,
	tokenLifetime: 12 * HOUR,
	perMessageDeflate: false,
})
export class AdminServerActions implements IAdminServerActions, SocketServer {
	private account: IAccount;
	private subscriptions = new Map<string, Subscription>();
	private closed = false;

	constructor(
		private client: ClientAdminActionsTemplate & ClientExtensions,
		private server: ServerConfig,
		private settings: Settings,
		private adminService: AdminService,
		private endPoints: EndPoints,
		private removedDocument: RemovedDocument,
	) {
		this.account = (client.tokenData as TokenData).account;
	}
	disconnected() {
		this.closed = true;
		this.subscriptions.forEach(subscription => subscription.unsubscribe());
		this.subscriptions.clear();
		clearTimeout(this.updatesTimeout);
		this.updates = [];
	}
	// other
	@Method({ promise: true })
	async getSignedAccount() {
		return toAccountData(this.account);
	}
	@Method({ promise: true })
	async getCounts() {
		const characters = await Promise.resolve(Character.estimatedDocumentCount() as any);
		const accounts = await Promise.resolve(Account.estimatedDocumentCount() as any);
		const auths = await Promise.resolve(Auth.estimatedDocumentCount() as any);
		const origins = await Promise.resolve(Origin.estimatedDocumentCount() as any);
		const suspiciousMessages = await Promise.resolve(SuspiciousMessage.estimatedDocumentCount() as any);
		return {
			characters,
			accounts,
			auths,
			origins,
			suspiciousMessages,
			events: await this.adminService.getEventsCounts()
		};
	}
	@Method({ promise: true })
	async getOtherStats() {
		return await getOtherStats();
	}
	// subscribing
	private updates: ClientUpdate[] = [];
	private updatesTimeout: any;
	private pushUpdate(type: ModelTypes, id: string, update: any) {
		if (this.closed)
			return;

		const index = type === 'newSuspicious' ? -1 : this.updates.findIndex(u => u.type === type && u.id === id);

		if (index !== -1) {
			this.updates[index].update = update;
		} else {
			this.updates.push({ type, id, update });
		}

		if (!this.updatesTimeout) {
			this.updatesTimeout = setTimeout(() => {
				this.client.updates(this.updates);
				this.updates = [];
				this.updatesTimeout = 0;
			}, 50);
		}
	}
	@Method()
	async subscribe(type: ModelTypes, id: string) {
		const key = `${type}:${id}`;

		if (this.closed || this.subscriptions.has(key))
			return;

		let subscription: Subscription | undefined;

		if (type === 'accountAuths') {
			subscription = createDeferSubscription(() => this.adminService.subscribeToAccountAuths(id, update => this.pushUpdate(type, id, update)) as Promise<SubscriptionLike>);
		} else if (type === 'accountOrigins') {
			subscription = createDeferSubscription(() => this.adminService.subscribeToAccountOrigins(id, update => this.pushUpdate(type, id, update)) as Promise<SubscriptionLike>);
		} else if (type === 'accountPonies') {
			subscription = createDeferSubscription(() => this.adminService.subscribeToAccountPonies(id, update => this.pushUpdate(type, id, update)) as Promise<SubscriptionLike>);
		} else if (type === 'newSuspicious') {
			subscription = this.adminService.subscribeToSuspicious(update => this.pushUpdate(type, id, update));
		}
		 else if (type in this.adminService) {
			subscription = createDeferSubscription(() => this.adminService[type].subscribe(id, (id, update) => this.pushUpdate(type, id, update)) as Promise<SubscriptionLike>);
		} else {
			throw new Error(`Invalid model type (${type})`);
		}

		if (subscription) {
			this.subscriptions.set(key, subscription);
		}
	}
	@Method()
	unsubscribe(type: ModelTypes, id: string) {
		const key = `${type}:${id}`;
		const subscription = this.subscriptions.get(key);

		if (subscription) {
			subscription.unsubscribe();
			this.subscriptions.delete(key);

			if (type === 'ponies') {
				this.adminService.cleanupPony(id);
			} else if (type === 'accountPonies') {
				this.adminService.cleanupPoniesList(id);
			}
		}
	}
	// state
	@Method({ promise: true })
	async clearSessions(accountId: string) {
		await clearSessions(accountId);
		this.auditLog('sign-out', undefined, accountId);
		await kickFromAllServers(accountId);
	}
	@Method({ promise: true })
	async getClientData(accountId: string) {
		return getClientData(accountId);
	}
	@Method({ promise: true })
	async getState() {
		return getAdminState();
	}
	@Method({ promise: true })
	async updateSettings(update: Partial<Settings>) {
		await updateServerSettings(this.settings, update);
	}
	@Method({ promise: true })
	async updateGameServerSettings(serverId: string, update: Partial<GameServerSettings>) {
		await updateGameServerSettings(this.settings, serverId, update);
	}
	@Method({ promise: true })
	async fetchServerStats(serverId: string) {
		const server = getServer(serverId);
		return await server.api.stats();
	}
	@Method({ promise: true })
	async fetchServerStatsTable(serverId: string, stats: Stats) {
		const server = getServer(serverId);
		return await server.api.statsTable(stats);
	}
	@Method({ promise: true })
	async report(accountId: string, reason: string) {
		const account = await findAccount(accountId);
		if (account) {
			createReporter(this.server, account.id).mod.report(this.account, reason);
		}
	}
	@Method({ promise: true })
	async notifyUpdate(server: string) {
		await notifyUpdate(server);
	}
	@Method({ promise: true })
	async shutdownServers(server: string) {
		await shutdownServers(server, true);
	}
	@Method({ promise: true })
	async resetUpdating(server: string) {
		await resetUpdating(server);
	}
	@Method({ promise: true })
	async action(action: string, accountId: string) {
		await actionForAllServers(action, accountId);
	}
	@Method({ promise: true })
	async kick(accountId: string, reason: string) {
		await kickFromAllServers(accountId, reason);
		this.auditLog('Kick', `Reason: ${reason}`, accountId);
	}
	@Method({ promise: true })
	async kickAll(serverId: string) {
		const server = getServer(serverId);
		await server.api.kickAll();
		this.auditLog('KickAll');
	}
	@Method({ promise: true })
	async getAuditLog(dateString: string) {
		const ids: string[] = [];
		let data: {[key: string]: string} = {};
		forAllLoginServers(action => pushUniq(ids, action.id));
		forAllGameServers(action => pushUniq(ids, action.id));
		for (const id of ids) {
			try {
				const d = await readAuditLog(id, dateString);
				data[id] = d;
			} catch (error) {
				if (error && (error as any).code !== 'ENOENT') {
					console.error(error);
				}
			}
		}
		return data;
	}
	@Method({ promise: true })
	async getChat(search: ChatLogSearchQuery, caseInsensitive: boolean) {
		return await getChatlog(search, caseInsensitive);
	}
	@Method({ promise: true })
	async getChatForAccounts(accountIds: string[], search: ChatLogSearchQuery) {
		return await getChatForAccounts(accountIds, search);
	}
	@Method({ promise: true })
	async getRequestStats() {
		const loginServer = getLoginServer('login');
		const requests = await loginServer.api.loginServerStats();
		const userCounts = await getUserCounts();
		return { requests, userCounts };
	}
	// live (remove)
	@Method({ promise: true })
	async get(endPoint: keyof EndPoints, id: string) {
		// console.log('get', endPoint);
		// return this.adminService[endPoint].get(id);
		return await this.endPoints[endPoint].get(id) as any;
	}
	@Method({ promise: true })
	async getAll(endPoint: keyof EndPoints, timestamp?: string) {
		return await this.endPoints[endPoint].getAll(timestamp) as any;
	}
	@Method({ promise: true })
	async assignAccount(endPoint: keyof EndPoints, id: string, account: string) {
		const result = await this.endPoints[endPoint].assignAccount(id, account) as any;
		this.auditLog('Assign account', `EndPoint: ${endPoint}, id:${id}`, account);
		return result;
	}
	@Method({ promise: true })
	async removeItem(endPoint: keyof EndPoints | 'suspicious', id: string) {
		if (endPoint === 'suspicious') {
			const msg = await this.adminService.suspicious.get(id);
			if (msg) {
				await SuspiciousMessage.deleteOne({ _id: id});
				this.adminService.suspicious.discard(id);
				this.auditLog('Remove suspicious message', `[${msg.account}][${msg.server}][${msg.map}]: ${msg.message}`);
			}
		} else {
			return await this.endPoints[endPoint].removeItem(id) as any;
		}
	}
	// events
	@Method({ promise: true })
	async removeEvent(id: string) { // unused
		if (hasRole(this.account, 'superadmin')) {
			await this.adminService.events.remove(id);
			await this.endPoints.events.removedItem(id);
		}
	}
	// origins
	@Method({ promise: true })
	async updateOrigin(origin: UpdateOrigin) {
		await updateOrigin(origin);
	}
	@Method({ promise: true })
	async getOriginStats() {
		return getOriginStats();
	}
	@Method({ promise: true })
	async clearOrigins(count: number, andHigher: boolean, options: ClearOrignsOptions) {
		await clearOrigins(this.adminService, count, andHigher, options);
		this.auditLog('Clear origins', `count: ${count}\nandHigher:${andHigher}\noptions:${JSON.stringify(options, undefined, 2)}`);
	}
	@Method({ promise: true })
	async clearOriginsForAccounts(accounts: string[], options: ClearOrignsOptions) {
		await clearOriginsForAccounts(this.adminService, accounts, options);
		this.auditLog('Clear origins for account', `accounts:\n${accounts.join('\n')}\noptions:${JSON.stringify(options, undefined, 2)}`);
	}
	// ponies
	@Method({ promise: true })
	async getPony(id: string) {
		return await Character.findById(id).exec().then(nullToUndefined) as any;
	}
	@Method({ promise: true })
	async getPonyInfo(id: string) {
		const character = await findCharacterById(id);
		return toPonyObjectAdmin(character);
	}
	@Method({ promise: true })
	async getPoniesCreators(account: string) {
		const items = await Character.find({ account }, '_id name creator').lean().exec() as ICharacter[];
		return items.map(({ _id, name, creator }) => <PonyCreator>{ _id: _id.toString(), name, creator });
	}
	@Method({ promise: true })
	async getPoniesForAccount(account: string) {
		return await Character.find({ account }).lean().exec() as any /* Character[]*/;
	}
	@Method({ promise: true })
	async getDetailsForAccount(accountId: string) {
		return await getAccountDetails(accountId);
	}
	@Method({ promise: true })
	async findPonies(query: SearchQuery) {
		return await findPonies(query);
	}
	@Method({ promise: true })
	async findSuspicious(query: SearchQueryWithAccount<string>) {
		const queryObjectAccount:SearchQueryWithAccount<Types.ObjectId> = {
			search: query.search,
			page: query.page,
			itemsPerPage: query.itemsPerPage,
			sort: query.sort,
			account: query.account ? new Types.ObjectId(query.account) : undefined,
		};
		return await findSuspicious(queryObjectAccount);
	}
	@Method({ promise: true })
	async createPony(account: string, name: string, info: string) {
		await createCharacter(account, name, info);
		logSystem(account, `Created character (${name}) ${this.by()}`);
		this.auditLog('Create pony', `Name: ${name}\nInfo:\n${info}`, account);
	}
	@Method({ promise: true })
	async assignPony(ponyId: string, accountId: string) {
		await assignCharacter(ponyId, accountId);
		this.auditLog('Assign character', `ponyID: ${ponyId}\nAccountsId: ${accountId}`, accountId, ponyId);
	}
	@Method({ promise: true })
	async removePony(id: string) {
		const result = await removeCharacter(this.adminService, id);
		if (result) {
			this.auditLog('Remove pony',
				`Name: ${result ? result.name || '' : ''}\nInfo: ${result ? result.info || '' : ''}`,
				result && result.account.toString());
		}
	}
	@Method({ promise: true })
	async removePoniesAboveLimit(account: string) {
		await removeCharactersAboveLimit(this.removedDocument, account);
		logSystem(account, `Removed ponies above limit ${this.by()}`);
		this.auditLog('Remove ponies above limit', '', account);
	}
	@Method({ promise: true })
	async removeAllPonies(account: string) {
		await removeAllCharacters(this.removedDocument, account);
		logSystem(account, `Removed all ponies ${this.by()}`);
		this.auditLog('Remove all ponies', '', account);
	}
	@Method({promise: true})
	async updateCharacterState(characterId: string, accountId: string, state: Partial<CharacterStateEx>) {
		const character = await findCharacter(characterId, accountId);
		if (character) {
			const serverState = state.server ? character.state?.[state.server] : undefined;

			if (!state.server || !serverState) {
				throw new Error(`updateCharacterState() Failed! Unable to modify state for server ${state.server}`);
			}

			const allowedModifiers: (keyof CharacterState)[] = ['toy', 'hold', 'drunk', 'mintAls'];
			const changes: string[] = [];
			const stateChanges: Partial<CharacterStateEx> = { server: state.server };

			for (const key of allowedModifiers) {
				if (key in state) {
					const oldValue = serverState[key] ?? undefined;
					const newValue = state[key] ?? undefined;

					if (newValue !== oldValue) {
						changes.push(`[${key}] ${oldValue} -> ${newValue}`);
						(stateChanges[key] as any) = newValue ?? null;

						if (newValue === undefined) {
							delete serverState[key];
						} else {
							(serverState[key] as any) = newValue;
						}
					}
				}
			}

			if (changes.length) {
				await updateCharacterState(characterId, state.server, serverState);
				await characterStateChanged(accountId, characterId, stateChanges);
				this.auditLog('Character state update', changes.join('\n'), accountId, characterId);
			}
		}
	}
	// auths
	@Method({ promise: true })
	async getAuth(id: string) {
		return await Auth.findById(id).exec().then(nullToUndefined) as any;
	}
	@Method({ promise: true })
	async getAuthsForAccount(accountId: string) {
		return await Auth.find({ account: accountId }).exec() as any;
	}
	@Method({ promise: true })
	async fetchAuthDetails(auths: string[]): Promise<AuthDetails[]> {
		const items = await queryAuths({ _id: { $in: auths } }, '_id lastUsed');

		return items.map(a => ({
			id: a._id.toString(),
			lastUsed: a.lastUsed && a.lastUsed.toISOString(),
		}));
	}
	@Method({ promise: true })
	async updateAuth(id: string, update: AuthUpdate) {
		const auth = await Auth.findById(id).exec();
		await throwOnAdmin(auth && auth.account);
		await updateAuth(id, update);
	}
	@Method({ promise: true })
	async assignAuth(authId: string, accountId: string) {
		const auth = await assignAuth(authId, accountId);
		if (auth) {
			this.auditLog('Assign auth', `Provider: ${auth.provider}\nName: ${auth.name} Url: ${auth.url || 'None'}`, accountId);
		}
	}
	@Method({ promise: true })
	async removeAuth(id: string) {
		const auth = await removeAuth(this.adminService, id);
		if (auth) {
			this.auditLog('Remove auth', `Provider: ${auth.provider}\nName: ${auth.name} Url: ${auth.url || 'None'}`, auth.account && auth.account.toString());
		}
	}
	// accounts
	@Method({ promise: true })
	async getAccount(id: string) {
		return await findAccount(id) as any;
	}
	@Method({ promise: true })
	async findAccounts(query: FindAccountQuery) {
		query.page = clamp(query.page, 0, Number.MAX_SAFE_INTEGER);
		return await findAccounts(this.adminService, query);
	}
	@Method({ promise: true })
	async createAccount(name: string): Promise<string> {
		const account = await Account.create({ name });
		logSystem(account._id.toString(), `Created account ${this.by()}`);
		this.auditLog('Create account', `Name: ${name}`, account._id.toString());
		return account._id.toString();
	}
	@Method({ promise: true })
	async getAccountsByEmails(emails: string[]) {
		return getAccountsByEmails(emails);
	}
	@Method({ promise: true })
	async getAccountsByOrigin(ip: string) {
		return getAccountsByOrigin(ip);
	}
	@Method({ promise: true })
	async setName(accountId: string, name: string) {
		const account =  await findAccount(accountId);
		const oldName = (account && account.name) || '';
		await updateAccountSafe(accountId, { name });
		logSystem(accountId, `Updated name (${name}) ${this.by()}`);
		this.auditLog('Set name', `${oldName} -> ${name}`, accountId);
	}
	@Method({ promise: true })
	async setAge(accountId: string, age: number) {
		if (age === -1) {
			await Account.updateOne({ _id: accountId }, { $unset: { birthyear: 1 } }).exec();
		} else {
			const birthyear = (new Date()).getFullYear() - age;
			await Account.updateOne({ _id: accountId }, { birthyear }).exec();
		}

		logSystem(accountId, `Updated birth year (${age}) ${this.by()}`);
		this.auditLog('Set age', `Updated birth year (${age})`, accountId);
	}
	@Method({ promise: true })
	async setRole(accountId: string, role: string, set: boolean) {
		await setRole(accountId, role, set, hasRole(this.account, 'superadmin'));
		logSystem(accountId, `${set ? 'Added' : 'Removed'} role (${role}) ${this.by()}`);
		this.auditLog('Set role', `${set ? 'Added' : 'Removed'}: ${role}`, accountId);
	}
	@Method({ promise: true })
	async updateAccount(accountId: string, update: AccountUpdate, message?: string) {
		const account = await findAccount(accountId);
		const note = account ? account.note : '';
		const name = account ? account.name : '';
		const shadow = account && account.shadow;
		const ban = account && account.ban;
		const mute = account && account.mute;
		const flags = account && account.flags;
		await updateAccountSafe(accountId, pick(update, ACCOUNT_UPDATE_FIELDS));

		if (message) {
			logSystem(accountId, `${message} ${this.by()}`);
		}
		if (update.note !== undefined && (note || '') !== update.note) {
			const changes = `OLD:\n${note || ''}\nNEW:\n${update.note || ''}`;
			this.auditLog('Set note', changes, accountId);
		}
		if (update.alert !== undefined) {
			this.auditLog('Set alert', `${JSON.stringify(update.alert, undefined, 2)}`, accountId);
		}
		if (update.ban !== undefined) {
			if (update.ban === -1) {
				this.auditLog('Ban', 'Perma', accountId);
			} else if (update.ban) {
				this.auditLog('Ban', moment.duration(update.ban - Date.now()).humanize(), accountId);
			} else if (ban) {
				this.auditLog('UnBan', undefined, accountId);
			}
		}
		if (update.shadow !== undefined) {
			if (update.shadow === -1) {
				this.auditLog('Shadow', 'Perma', accountId);
			} else if (update.shadow) {
				this.auditLog('Shadow', moment.duration(update.shadow - Date.now()).humanize(), accountId);
			} else if (shadow) {
				this.auditLog('Unshadow', undefined, accountId);
			}
		}
		if (update.mute !== undefined) {
			if (update.mute === -1) {
				this.auditLog('Mute', 'Perma', accountId);
			} else if (update.mute) {
				this.auditLog('Mute', moment.duration(update.mute - Date.now()).humanize(), accountId);
			} else if (mute) {
				this.auditLog('Unmute', undefined, accountId);
			}
		}
		if (update.supporterFlags !== undefined) {
			this.auditLog('Supporter update', update.supporterFlags.toString(), accountId);
		}
		if (update.name !== undefined) {
			this.auditLog('Set name', `${name} -> ${update.name}`, accountId);
		}
		if (update.flags !== undefined) {
			this.auditLog('Flags', `Old: ${flags || 'None'} New: ${update.flags}`, accountId);
		}
		if (update.age !== undefined) {
			await this.setAge(accountId, update.age);
		}

	}
	@Method({ promise: true })
	async timeoutAccount(accountId: string, timeout: number) {
		const message = timeout ? `Timed out ${moment.duration(timeout).humanize()}` : 'Unmuted';
		logSystem(accountId, `${message} ${this.by()}`);
		await timeoutAccount(accountId, fromNow(timeout | 0));
		this.auditLog('Timeout account', message === 'Unmuted' ? undefined : message, accountId);
	}
	@Method({ promise: true })
	async updateAccountCounter(accountId: string, name: keyof AccountCounters, value: number) {
		const account = await findAccount(accountId);
		const oldValue = (account && account.counters && account.counters[name]) || 0;
		await updateAccountCounter(accountId, name, value);
		this.auditLog('Counter update', `${name} ${oldValue} -> ${value}`, accountId);
	}
	@Method({ promise: true })
	async updateCounter(accountId: string, name: keyof AccountState, value: number | number[]) {
		const account = await findAccount(accountId);
		if (Array.isArray(value)) {
			if (name === 'toys') {
				const accountToys = convertToysToNewFormat((account && account.state && account.state[name]) || 0);
				const unlockedToys: Toy[] = [];
				const lockedToys: Toy[] = [];
				for (const toy of toys) {
					const unlocked = hasToyUnlocked2(toy, value);
					if (hasToyUnlocked2(toy, accountToys) !== unlocked) {
						if (unlocked) {
							unlockedToys.push(toy);
						} else {
							lockedToys.push(toy);
						}
					}
				}
				const stringBuilder: string[] = [];
				for (const toy of unlockedToys) {
					stringBuilder.push(`[UNLOCKED] [${toy.index}] ${DefinedLocalization.getDefault(toy.localized)}`);
				}
				for (const toy of lockedToys) {
					stringBuilder.push(`[LOCKED] [${toy.index}] ${DefinedLocalization.getDefault(toy.localized)}`);
				}
				await updateCounter(accountId, name, value);
				this.auditLog('Toy unlocks', `${stringBuilder.join('\n')}`, accountId);
			} else {
				throw new Error(`Provided array object ${name}`);
			}
		} else {
			if (name === 'toys') {
				throw new Error('provided toy number');
			}
			const oldValue = (account && account.state && account.state[name]) || 0;
			await updateCounter(accountId, name, value);
			this.auditLog('State counter update', `${name} ${oldValue} -> ${value}`, accountId);
		}
	}
	@Method({ promise: true })
	async mergeAccounts(accountId: string, withId: string) {
		const server = getLoginServer('login');
		await server.api.mergeAccounts(accountId, withId, this.by(), hasRole(this.account, 'superadmin'), true);
		this.auditLog('Merge accounts', `${accountId} merged with ${withId}`, withId);
	}
	@Method({ promise: true })
	async unmergeAccounts(accountId: string, mergeId: string | undefined, split: MergeAccountData, keep: MergeAccountData) {
		await splitAccounts(accountId, mergeId, split, keep, this.by());
		this.auditLog('Unmerge accounts', `${accountId} unmerged with ${mergeId}`, accountId);
	}
	@Method({ promise: true })
	async getAccountStatus(accountId: string) {
		return await accountStatus(accountId);
	}
	@Method({ promise: true })
	async getAccountAround(accountId: string) {
		return await accountAround(accountId);
	}
	@Method({ promise: true })
	async getAccountParty(accountId: string) {
		return await accountParty(accountId);
	}
	@Method({ promise: true })
	async getAccountHidden(accountId: string) {
		return await accountHidden(accountId);
	}
	@Method({ promise: true })
	async getAccountFriends(accountId: string) {
		return findFriendIds(accountId);
	}
	@Method({ promise: true })
	async removeAccount(accountId: string) {
		await removeAccount(this.adminService, accountId);
		this.auditLog('Remove Account', `accountId: ${accountId}`);
	}
	@Method({ promise: true })
	async setAlert(accountId: string, message: string, expiresIn: number) {
		await setAccountAlert(accountId, message, fromNow(expiresIn === -1 ? 3155760000000 : expiresIn));
		const setType = message && expiresIn ? 'Set' : 'Unset';
		const duration = expiresIn === -1 ? 'ever' : formatDuration(expiresIn);
		logSystem(accountId, `${setType} alert for ${duration} "${message}" ${this.by()}`);
		if (setType === 'Set') {
			this.auditLog('Set alert', `message: ${message}\nexpires: ${expiresIn === -1 ? 'never' : duration}`, accountId);
		} else {
			this.auditLog('Clear alert', undefined, accountId);
		}
		accountChanged(accountId);
	}
	// accounts - origins
	@Method({ promise: true })
	async removeAllOrigins(accountId: string) {
		await removeAllOrigins(this.adminService, accountId);
		this.auditLog('Remove all origins', undefined, accountId);
	}
	@Method({ promise: true })
	async removeOriginsForAccount(accountId: string, ips: string[]) {
		await removeOrigins(this.adminService, accountId, ips);
		this.auditLog('Remove origins for account', `ips:\n${ips.join('\n')}`, accountId);
	}
	@Method({ promise: true })
	async removeOriginsForAccounts(origins: AccountOrigins[]) {
		await Promise.all(origins.map(o => removeOrigins(this.adminService, o.accountId, o.ips)));
		this.auditLog('Remove all origins for accounts', `origins:\n${JSON.stringify(origins, undefined, 2)}`);
	}
	@Method({ promise: true })
	async addOriginToAccount(accountId: string, origin: OriginInfo) {
		if (origin && origin.ip && origin.country) {
			await addOrigin(accountId, origin);
			logSystem(accountId, `Added origin (${JSON.stringify(origin)}) ${this.by()}`);
			this.auditLog('Add origin', `Added origin (${JSON.stringify(origin, undefined, 2)}`, accountId);
		} else {
			throw new Error('Invalid origin');
		}
	}
	// accounts - emails
	@Method({ promise: true })
	async addEmail(accountId: string, email: string) {
		await addEmail(accountId, email);
		logSystem(accountId, `Added email (${email}) ${this.by()}`);
		this.auditLog('Add email', email, accountId);
	}
	@Method({ promise: true })
	async removeEmail(accountId: string, email: string) {
		await removeEmail(accountId, email);
		logSystem(accountId, `Removed email (${email}) ${this.by()}`);
		this.auditLog('Remove email', email, accountId);
	}
	// accounts - ignores
	@Method({ promise: true })
	async removeIgnore(accountId: string, ignore: string) {
		await removeIgnore(accountId, ignore);
		this.auditLog('Remove ignore', `ignoreId: ${ignore}`, accountId);
	}
	@Method({ promise: true })
	async addIgnores(accountId: string, ignores: string[]) {
		await addIgnores(accountId, ignores);
		this.auditLog('Add ignore', `ignores:\n${ignores.join('\n')}`, accountId);
	}
	@Method({ promise: true })
	async setAccountState(accountId: string, state: AccountState) {
		await setAccountState(accountId, state);
		this.auditLog('Set state', `state:\n${JSON.stringify(state, undefined, 2)}`, accountId);
	}
	@Method({ promise: true })
	async getIgnoresAndIgnoredBy(accountId: string): Promise<{ ignores: string[]; ignoredBy: string[]; }> {
		const [ignores, ignoredBy] = await Promise.all([
			Account
				.find({ ignores: { $in: [accountId] } }, '_id')
				.lean()
				.exec()
				.then(accounts => accounts.map(a => a._id.toString())),
			Account
				.findOne({ _id: accountId }, 'ignores')
				.lean()
				.exec()
				.then(account => account && account.ignores || []),
		]);

		return { ignores, ignoredBy };
	}

	// accounts - friends
	@Method({ promise: true })
	async removeFriend(accountId: string, friendId: string) {
		await removeFriend(accountId, friendId);
		this.auditLog('Remove friend', `friendID: ${friendId}`, accountId);
	}
	@Method({ promise: true })
	async removeHide(accountId: string, unhideId: string) {
		await removeHides(accountId, unhideId);
		accountHidesChanged(accountId, unhideId);
		this.auditLog('Unhide', `unhide player ID: ${unhideId}`, accountId);
	}
	@Method({ promise: true })
	async addFriend(accountId: string, friendId: string) {
		await addFriend(accountId, friendId);
		this.auditLog('Add friend', `friendID: ${friendId}`, accountId);
	}
	// accounts - duplicates
	@Method({ promise: true })
	async getAllDuplicatesQuickInfo(accountId: string) {
		return await getAllDuplicatesQuickInfo(this.adminService, accountId);
	}
	@Method({ promise: true })
	async getAllDuplicates(accountId: string) {
		return await getAllDuplicatesWithInfo(this.adminService, accountId);
	}
	@Method({ promise: true })
	async getDuplicateEntries(force: boolean) {
		return await getDuplicateEntries(force);
	}
	@Method({ promise: true })
	async resetSupporter(accountId: string) {
		await Account.updateOne(
			{ _id: accountId },
			{ $unset: { supporter: 1, supporterTier: 1, supporterDeclinedSince: 1 } }).exec();
		this.auditLog('Reset supporter', undefined, accountId);
	}
	@Method({ promise: true })
	async getAccountInventory(accountId: string) {
		const inv = await getAccountInventory(accountId);
		return inv;
	}
	@Method({ promise: true })
	async updateInventory(accountId: string, inventoryObject: InventoryObject): Promise<InventoryObject> {
		const inv = await getAccountInventory(accountId);
		const account = await findAccount(accountId);
		if (!account) {
			throw new Error(`Account does not exist!`);
		}
		const slots = INVENTORY_ROW_SIZE + (INVENTORY_ROW_SIZE * getSupData(SUPPORTED_INV_ROWS, SupporterTier.SupporterTier3));

		if (inventoryObject.items.length > slots) throw new Error(`Got inventory too many inventory slots`);

		const strItem = (inv?: InventoryItem | null) => inv ? `${inv.id}(${(inv.quantity)})${inv.damage && inv.damage > 0 ? `[${inv.damage}]` : ''}` : 'empty';

		const oldItems = inv.items;
		const newItems = inventoryObject.items.map(item => item || null);
		let createLog = '';
		for (let i = 0; i < Math.max(oldItems.length, newItems.length); i++) {
			const oldItem = oldItems[i];
			const newItem = newItems[i];
			const sameSlot = i < oldItems.length && i < newItems.length;

			if (sameSlot && oldItem?.id === newItem?.id && oldItem?.quantity === newItem?.quantity &&
				oldItem?.damage === newItem?.damage && isEqual(oldItem?.data ?? null, newItem?.data ?? null)) {
				continue;
			}

			const before = i < oldItems.length ? strItem(oldItem) : 'no slot';
			const after = i < newItems.length ? strItem(newItem) : 'no slot';
			createLog += `[${i}] ${before} -> ${after}\n`;

			if (newItem) {
				const item = getInventoryItemById(newItem.id);
				if (!item) {
					throw new Error(`Item "${newItem.id}" does not exist!`);
				}
				if (!(newItem.quantity > 0 && newItem.quantity <= item.maxQuantity!)) {
					throw new Error(`Item "${newItem.id}" invalid item quantity!`);
				}
				if (item.maxDurability && !(newItem.damage! > 0 && newItem.damage! <= item.maxDurability)) {
					throw new Error(`Item "${newItem.id}" invalid item durability!`);
				}
			}
		}
		if (!createLog)
			return inv;
		inv.items = newItems;
		await setAccountInventory(accountId, inv);
		this.auditLog('Inventory update', createLog, accountId);
		return inv;
	}
	@Method({ promise: true })
	async getTimings(serverId: string) {
		const server = getServer(serverId);
		return server.api.getTimings();
	}
	@Method({ promise: true })
	async setTimingEnabled(serverId: string, isEnabled: boolean) {
		const server = getServer(serverId);
		server.api.setTimingEnabled(isEnabled);
	}
	@Method({ promise: true })
	async getWorldPerfStats(serverId: string) {
		const server = getServer(serverId);
		return server.api.getWorldPerfStats();
	}
	@Method({ promise: true })
	async teleportTo(accountId: string, them: boolean) {
		const adminAccountId = this.account._id.toString();
		await forAllGameServers(server => server.api.teleportTo(adminAccountId, accountId, them));
	}
	@Method({ promise: true })
	async getServerTime() {
		const formatString = 'HH:mm:ss DD:MM:YY';
		return {
			time: moment().format(formatString),
			formatString,
		};
	}
	@Method({promise: true})
	async internalsExpose(serverId: string, selfCorrectActive: boolean, selfCorrectOffline: boolean, selfJoinQueue: boolean) {
		const server = getServer(serverId);
		return server.api.internalsExpose(selfCorrectActive, selfCorrectOffline, selfJoinQueue);
	}
	@Method({promise: true})
	async getEntitiesMapping() {
		return getEntityTypesAndNames();
	}
	@Method({promise: true})
	async getAdminStats() {
		return { adminStats, adminStatus: adminServerStatus };
	}
	@Method({promise: true})
	async resetAdminStats(): Promise<void> {
		this.auditLog('Reset admin stats');
		return resetAdminStats();
	}
	private async auditLog(action: AuditLogAction, desc?: string, accountId?: string, pony?: string) {
		let account: IAccount | undefined = undefined;
		if (accountId) {
			try {
				account = await findAccount(accountId);
			} catch (error) {
				if (isErrorAlike(error)) {
					createReporter(this.server, this.account.id).error(error as Error, `Unable get account ${accountId}`);
				} else {
					console.error(error);
				}
			}
		}
		createReporter(this.server, this.account.id).mod.auditLog(action, desc, account, pony);
	}
	// utils
	private by() {
		return `by ${this.account.name} [${this.account._id}]`;
	}
}

async function throwOnAdmin(account: ID | null | undefined) {
	if (account) {
		const isAdmin = await checkIfAdmin(account);

		if (isAdmin) {
			throw new Error('Cannot change for admin user');
		}
	}
}
