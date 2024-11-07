import { AccountCounters, AccountData, Dict, InventoryObject, PonyObject, ServerFeatureFlags, TimestampData } from './interfaces';
import { InternalCommonApi, StatsTable,
	AccountStatus, AroundEntry, AccountParty, HidingStats,
	ClientsMapperData, Stats, CharacterStateEx, AccountDetails,
	AccountState, AuthDetails,
	ClearOrignsOptions, DuplicateResult, DuplicatesInfo, EndPointEvents,
	FindAccountQuery,
	IAdminStats, IAdminStatus, MergeAccountData,
	ModelTypes, OriginStats, OtherStats, ClientData,
	Pagination,
	SearchQuery,
	DuplicateObject,
	ChatLogSearchQuery,
	SearchQueryWithAccount,  } from './adminInterfaces';
import { Character, Account, AccountOrigins, AccountUpdate,
	AuthUpdate, ItemCounts, LiveResponse, LoginStats, OriginInfo, PonyCreator, UpdateOrigin, Auth } from './dbInterfaces';
import { GameServerSettings, GeneralSettings, ServerLiveSettings, Settings } from './settingsInterfaces';

export interface InternalApi extends InternalCommonApi {
	state(): Promise<GameServerState>;
	stats(): Promise<ServerStats>;
	statsTable(stats: Stats): Promise<StatsTable>;
	action(action: string, accountId: string): Promise<void>;
	join(accountId: string, ponyId: string): Promise<string>;
	kick(accountId: string | undefined, characterId: string | undefined, string?: string): Promise<boolean>;
	kickAll(): Promise<void>;
	accountChanged(accountId: string): Promise<void>;
	accountHidesChanged(accountId: string, hideId: string): Promise<void>;
	accountMerged(accountId: string, mergeId: string): Promise<void>;
	accountStatus(accountId: string): Promise<AccountStatus>;
	accountAround(accountId: string): Promise<AroundEntry[]>;
	accountParty(accountId: string): Promise<AccountParty | null>;
	accountHidden(accountId: string): Promise<HidingStats>;
	characterStateUpdate(accountId: string, characterId: string, state: Partial<CharacterStateEx>): Promise<void>;
	getClientData(accountId: string): Promise<Partial<ClientData>>;
	notifyUpdate(): Promise<void>;
	cancelUpdate(): Promise<void>;
	shutdownServer(value: boolean): Promise<void>;
	getTimings(): Promise<any[]>;
	setTimingEnabled(isEnabled: boolean): Promise<void>;
	getWorldPerfStats(): Promise<any>;
	inventoryModifier(accountId: string, modify: boolean, inventory?: InventoryObject): Promise<InventoryObject | undefined>;
	teleportTo(adminAccountId: string, targetAccountId: string, them: boolean): Promise<void>;

	// debug
	internalsExpose(selfCorrectActive: boolean,selfCorrectOffline: boolean, selfJoinQueue: boolean): Promise<{
		active: ClientsMapperData;
		offline: ClientsMapperData;
		joinQueue: ClientsMapperData;
	}>;
}

export interface IAdminServerActions {
	// subscribing
	subscribe(model: ModelTypes, id: string): void;
	unsubscribe(model: ModelTypes, id: string): void;
	// other
	getSignedAccount(): Promise<AccountData>;
	getCounts(): Promise<ItemCounts>;
	getState(): Promise<AdminState>;
	updateSettings(update: Partial<Settings>): Promise<void>;
	updateGameServerSettings(serverId: string, update: Partial<GameServerSettings>): Promise<void>;
	fetchServerStats(serverId: string): Promise<ServerStats>;
	fetchServerStatsTable(serverId: string, stats: Stats): Promise<StatsTable>;
	notifyUpdate(serverId: string): Promise<void>;
	shutdownServers(serverId: string): Promise<void>;
	resetUpdating(serverId: string): Promise<void>;
	report(accountId: string, reason: string): Promise<void>;
	action(action: string, accountId: string): Promise<void>;
	kick(accountId: string, reason: string): Promise<void>;
	kickAll(serverId: string): Promise<void>;
	getAuditLog(dateString: string): Promise<{[key: string]: string}>;
	getChat(search: ChatLogSearchQuery, caseInsensitive: boolean): Promise<string>;
	getChatForAccounts(accountIds: string[], search: ChatLogSearchQuery): Promise<string>;
	getRequestStats(): Promise<LoginStats>;
	resetSupporter(accountId: string): Promise<void>;
	// live
	get(endPoint: EndPointEvents, id: string): Promise<any>;
	getAll(endPoint: EndPointEvents, timestamp?: string): Promise<LiveResponse>;
	assignAccount(endPoint: EndPointEvents, id: string, account: string): Promise<void>;
	removeItem(endPoint: EndPointEvents | 'suspicious', id: string): Promise<void>;
	// events
	removeEvent(id: string): Promise<void>;
	// origins
	updateOrigin(origin: UpdateOrigin): Promise<void>;
	getOriginStats(): Promise<TimestampData<OriginStats> | undefined>;
	getOtherStats(): Promise<TimestampData<OtherStats> | undefined>;
	clearOrigins(count: number, andHigher: boolean, options: ClearOrignsOptions): Promise<void>;
	clearOriginsForAccounts(accounts: string[], options: ClearOrignsOptions): Promise<void>;
	// characters
	getPony(id: string): Promise<Character | undefined>;
	getPonyInfo(id: string): Promise<PonyObject | null>;
	getPoniesCreators(accountId: string): Promise<PonyCreator[]>;
	getPoniesForAccount(accountId: string): Promise<Character[]>;
	getDetailsForAccount(accountId: string): Promise<AccountDetails>;
	findPonies(query: SearchQuery): Promise<Pagination<string>>;
	findSuspicious(query: SearchQueryWithAccount<string>): Promise<Pagination<string>>;
	createPony(account: string, name: string, info: string): Promise<void>;
	assignPony(ponyId: string, accountId: string): Promise<void>;
	removePony(id: string): Promise<void>;
	removePoniesAboveLimit(accountId: string): Promise<void>;
	removeAllPonies(accountId: string): Promise<void>;
	updateCharacterState(characterId: string, accountId: string, state: Partial<CharacterStateEx>): Promise<void>;
	// auths
	getAuth(id: string): Promise<Auth | undefined>;
	getAuthsForAccount(accountId: string): Promise<Auth[]>;
	fetchAuthDetails(auths: string[]): Promise<AuthDetails[]>;
	updateAuth(id: string, update: AuthUpdate): Promise<void>;
	assignAuth(authId: string, accountId: string): Promise<void>;
	removeAuth(id: string): Promise<void>;
	// accounts
	getAccount(id: string): Promise<Account | undefined>;
	findAccounts(query: FindAccountQuery): Promise<Pagination<string>>;
	createAccount(name: string): Promise<string>;
	getAccountsByEmails(emails: string[]): Promise<Dict<string[]>>;
	getAccountsByOrigin(ip: string): Promise<string[]>;
	setName(accountId: string, name: string): Promise<void>;
	setAge(accountId: string, age: number): Promise<void>;
	setRole(accountId: string, role: string, set: boolean): Promise<void>;
	updateAccount(accountId: string, update: AccountUpdate, message?: string): Promise<void>;
	timeoutAccount(accountId: string, timeout: number): Promise<void>;
	updateAccountCounter(accountId: string, name: keyof AccountCounters, value: number): Promise<void>;
	updateCounter(accountId: string, name: string, value: number | number[]): Promise<void>;
	removeAllOrigins(accountId: string): Promise<void>;
	removeOriginsForAccount(accountId: string, ips: string[]): Promise<void>;
	removeOriginsForAccounts(origins: AccountOrigins[]): Promise<void>;
	addOriginToAccount(accountId: string, origin: OriginInfo): Promise<void>;
	mergeAccounts(accountId: string, withId: string): Promise<void>;
	unmergeAccounts(accountId: string, mergeId: string | undefined, split: MergeAccountData, keep: MergeAccountData): Promise<void>;
	addEmail(accountId: string, email: string): Promise<void>;
	removeEmail(accountId: string, email: string): Promise<void>;
	removeIgnore(accountId: string, ignore: string): Promise<void>;
	addIgnores(accountId: string, ignores: string[]): Promise<void>;
	removeFriend(accountId: string, friendId: string): Promise<void>;
	addFriend(accountId: string, friendId: string): Promise<void>;
	setAccountState(accountId: string, state: AccountState): Promise<void>;
	getAccountStatus(accountId: string): Promise<AccountStatus[]>;
	getAccountAround(accountId: string): Promise<AroundEntry[]>;
	getAccountParty(accountId: string): Promise<AccountParty[]>;
	getAccountHidden(accountId: string): Promise<HidingStats>;
	getAccountFriends(accountId: string): Promise<string[]>;
	removeHide(accountId: string, playerId: string): Promise<void>;
	removeAccount(accountId: string): Promise<void>;
	setAlert(accountId: string, message: string, expiresIn: number): Promise<void>;
	getIgnoresAndIgnoredBy(accountId: string): Promise<{ ignores: string[]; ignoredBy: string[]; }>;
	getAllDuplicatesQuickInfo(accountId: string): Promise<DuplicatesInfo>;
	getAllDuplicates(accountId: string): Promise<DuplicateResult[]>;
	getDuplicateEntries(force: boolean): Promise<DuplicateObject>;
	getAccountInventory(accountId: string): Promise<InventoryObject>;
	updateInventory(accountId: string, inventory: InventoryObject): Promise<InventoryObject>;
	clearSessions(accountId: string): Promise<void>;
	getClientData(accountId: string): Promise<Partial<ClientData>>;
	// other
	getTimings(serverId: string): Promise<any[]>;
	setTimingEnabled(serverId: string, isEnabled: boolean): Promise<void>;
	getWorldPerfStats(serverId: string): Promise<any>;
	teleportTo(accountId: string, them: boolean): Promise<void>;
	getServerTime(): Promise<{time: string, formatString: string }>;
	getEntitiesMapping(): Promise<{ name: string, type: number }[]>

	getAdminStats(): Promise<{adminStats: IAdminStats, adminStatus: IAdminStatus}>;
	resetAdminStats(): Promise<void>;
}


export interface InternalServerState {
	id: string;
	api: InternalCommonApi;
}

export interface InternalLoginServerState extends InternalServerState {
	api: InternalLoginApi;
	state: LoginServerStatus;
}

export interface InternalGameServerState extends InternalServerState {
	api: InternalApi;
	state: GameServerState;
}

export interface LoginServerStatus extends GeneralSettings {
	updating: boolean;
	dead: boolean;
}

export interface AdminState {
	status: ServerStatus;
	loginServers: LoginServerStatus[];
	gameServers: GameServerState[];
}

export interface ServerStatus {
	diskSpace: string;
	memoryUsage: string;
	cpuUsage: string;
	certificateExpiration: string;
}


export interface InternalLoginApi extends InternalCommonApi {
	state(): Promise<LoginServerStatus>;
	loginServerStats(): Promise<RequestStats[]>;
	updateLiveSettings(update: Partial<ServerLiveSettings>): Promise<void>;
	mergeAccounts(id: string, withId: string, reason: string, allowAdmin: boolean, creatingDuplicates: boolean): Promise<void>;
}

export interface RequestStats {
	path: string;
	count: number;
	average: string;
	total: string;
	order: string;
	totalCount: number;
}

export interface GameServerState {
	id: string;
	path: string;
	name: string;
	desc: string;
	flag: string;
	host?: string;
	alert?: string;
	require?: string;
	world?: {
		mapSize: number;
		regionSize: number;
	};
	flags: ServerFeatureFlags;

	dead: boolean;
	maps: number;
	online: number;
	onMain: number;
	queued: number;
	shutdown: boolean;
	settings: GameServerSettings;
}

export interface ServerStats {
	actions: {
		id: number;
		name: string;
		type: string;
		countBin: number;
		countStr: number;
		average: string;
		total: string;
	}[];
}
