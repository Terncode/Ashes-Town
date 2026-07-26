import { Types } from 'mongoose';
import {
	AccountSettings, AccountCounters,
	Subscription, InventoryObject, InventoryItem,
	TimestampData,
	AdditionalHoldData
} from './interfaces';
import { Language } from '../localization';
import { Account, NMMEvent, SupporterInvite } from './dbInterfaces';

export const ITEM_LIMIT = 1000;

export const ROLES = ['superadmin', 'admin', 'mod', 'dev', 'devRU', 'op', 'qa', 'eventee'];

export const SERVER_LABELS: { [key: string]: string; } = {
	'dev': 'badge-test',
	'test': 'badge-test',
	'main': 'badge-none',
	'main-ru': 'badge-none',
	'safe': 'badge-success',
	'safe-ru': 'badge-success',
	'safe-pr': 'badge-success',
	'safe-sp': 'badge-success',
};

export const mapsIdPublic = ['main', 'secondmap', 'cave', 'sewers', 'shelter1',
	'stable', 'saloon', 'stable2', 'stable3', 'boatrentals',
	'mischouseinterior1', 'mischouseinterior2', 'mischouseinterior3',
	'cave2021', 'swamp', 'market',
	'jail', 'jailMap', 'motel', 'motelRoom1', 'motelRoom2', 'motelRoom3'] as const;
export const mapsIdTest = ['public-island', 'public-house2', 'public-house'] as const;
export const mapsIdParty = ['house', 'house2', 'island'] as const;
export const mapsIdDev = ['palette', 'custom'] as const;
export const mapsIdAll = [...mapsIdPublic, ...mapsIdTest, ...mapsIdParty, ...(BETA ? mapsIdDev : [])];

export type MapIdPublic = (typeof mapsIdPublic)[number];
export type MapIdTest = (typeof mapsIdTest)[number];
export type MapIdParty = (typeof mapsIdParty)[number];
export type MapIdDev = (typeof mapsIdDev)[number];
export type MapId = MapIdPublic | MapIdParty | MapIdTest | MapIdDev;

export const enum Suspicious {
	No,
	Yes,
	Very,
}

export const enum CharacterFlags {
	None = 0,
	BadCM = 1,
	HideSupport = 4,
	RespawnAtSpawn = 8,
	ForbiddenName = 16,
}

export interface CharacterState {
	x: number;
	y: number;
	map?: string;
	toy?: number;
	confetti?: number;
	flags?: CharacterStateFlags;
	hold?: string;
	gun?: string;
	holdData?: AdditionalHoldData;
	gunData?: AdditionalHoldData;

	// move TODO: move to separate object?
	drunk?: number;
	mintAls?: number;

	health?: number; // fake
}

export interface CharacterStateEx extends CharacterState {
	server: string;
	effects: { name: string, level: number }[]
}

export interface InternalCommonApi {
	reloadSettings(): Promise<void>;
}


export interface MemoryStatus {
	total: number;
	used: number;
	free: number;
}


export interface MergeItemData {
	id: string;
	name: string;
}

export interface MergeHideData {
	id: string;
	name: string;
	date: string;
}

export interface MergeAccountData {
	name: string;
	note: string;
	flags: AccountFlags;
	emails: string[];
	ignores: string[];
	counters: AccountCounters;
	auths: MergeItemData[];
	characters: MergeItemData[];
	state: AccountState;
	birthdate?: Date;
	settings?: AccountSettings;
	friends?: string[];
	hides?: MergeHideData[];
	inventory?: InventoryObject;
}

export interface MergeData {
	account: MergeAccountData;
	merge: MergeAccountData;
	unableToAddItems?: InventoryItem[];
}

export interface MergeInfo {
	_id?: string;
	id: string;
	name: string;
	//code: number;
	date: Date;
	reason?: string;
	data?: MergeData;
	split?: boolean;
}

export interface LogEntry {
	message: string;
	date: Date;
}

export interface AccountDetails {
	merges: MergeInfo[];
	supporterLog: LogEntry[];
	banLog: LogEntry[];
	invitesReceived: SupporterInvite[];
	invitesSent: SupporterInvite[];
	state: AccountState;
}

export interface AuthDetails {
	id: string;
	lastUsed: string | undefined;
}

export interface BannedMuted {
	mute?: number;
	shadow?: number;
	ban?: number;
}


// bases

export interface ChatMessageBase {
	createdAt: Date;
	message: string;
}

export const accountCounters = [
	{ name: 'spam', label: 'spam' },
	{ name: 'swears', label: 'swearing' },
	{ name: 'timeouts', label: 'timeouts' },
	{ name: 'inviteLimit', label: 'party limits' },
	{ name: 'friendLimit', label: 'friend limits' },
];

export const enum AccountFlags {
	None = 0,
	BlockPartyInvites = 1,
	CreatingDuplicates = 2,
	DuplicatesNotification = 4,
	BlockMerging = 16,
	BlockFriendRequests = 256,
}

export const accountFlags = [
	{ value: AccountFlags.BlockPartyInvites, name: 'BlockPartyInvites', label: 'block party invites' },
	{ value: AccountFlags.CreatingDuplicates, name: 'CreatingDuplicates', label: 'creating duplicates' },
	{ value: AccountFlags.DuplicatesNotification, name: 'DuplicatesNotification', label: 'duplicates notification' },
	{ value: AccountFlags.BlockMerging, name: 'BlockMerging', label: 'block merging' },
	{ value: AccountFlags.BlockFriendRequests, name: 'BlockFriendRequests', label: 'block friend requests' },
];

export const enum SupporterFlags {
	None = 0, // 0                            0000000000000
	Supporter0 = 1, // 01                     0000000000001
	Supporter1 = 2, // 10                     0000000000010
	Supporter2 = 3, // 11                     0000000000011
	Supporter3 = 4, // 100                    0000000000100
	SupporterMask = 0x0007, // 7              0000000000111
	IgnoreSupporterLevel = 0x0080, // 128            0000001000000
	PastSupporter = 0x0100, // 265            0000010000000
	ForcePastSupporter = 0x0200, // 512       0000100000000
	IgnorePastSupporter = 0x0400, // 1024     0001000000000
}

export const supporterFlags = [
	{ value: SupporterFlags.IgnoreSupporterLevel, label: 'ignore supporter level' },
];

// NOTE: also update mergeStates (merge.ts)
export interface AccountState {
	caps?: number;
	toys?: number | number[];
}

export interface AccountAlert {
	expires: Date;
	message: string;
}

export const enum CharacterStateFlags {
	None = 0,
	Right = 1,
	Extra = 2,
}

export const eventFields: (keyof NMMEvent)[] = [
	'_id', 'updatedAt', 'createdAt', 'type', 'server', 'message', 'desc', 'count', 'origin', 'account', 'pony', 'sourceAccount'
];

// models

export interface AccountStatus {
	online: boolean;
	server?: string;
	map?: string;
	incognito?: boolean;
	supportsLetAndConst?: boolean;
	character?: string;
	characterHold?: number
	characterId?: string;
	x?: number;
	y?: number;
	userAgent?: string;
	language?: Language;
	duration?: string;
}

export interface DuplicatesInfo {
	count: number;
	name: boolean;
	emails: boolean;
	browserId: boolean;
	generatedAt: number;
	perma: boolean;
}

export type Listener<T> = (items: T) => void;

export type ListListener<T> = (items: T[]) => void;

export interface IObservableList<T, V> {
	hasSubscribers(): boolean;
	trigger(): void;
	push(item: T): void;
	pushOrdered(item: T, compare: (a: T, b: T) => number): void;
	upsertOrdered(item: T, compare: (a: T, b: T) => number, isSame: (item: T) => boolean): void;
	removeWhere(isSame: (item: T) => boolean): boolean;
	remove(item: T): boolean;
	replace(list: T[]): void;
	subscribe(listener: ListListener<V>): Subscription;
}

export interface PonyIdDateName {
	id: string;
	date: number;
	name: string;
}


// temps

export interface TruncatedClient {
	accountId: string;
	characterId: string;
	tokenId: string;
	ponyId: number;
}

export interface ClientsMapperData {
	clients: TruncatedClient[];
	mappedByAccountId: [string, TruncatedClient][];
	mappedByTokenId: [string, TruncatedClient][];
	mappedByCharacterId: [string, TruncatedClient][];
	mappedByPonyId: [number, TruncatedClient][];
	clientSet: TruncatedClient[];
}
// temps end

export interface AccountParty {
	partyId: string;
	leader: string;
	members: string[]
}

export interface AroundEntry {
	account: string;
	distance: number;
	party: boolean;
}

export const enum Stats {
	Country,
	Support,
	Maps,
}

export type StatsTable = string[][];

export interface OriginStats {
	uniqueOrigins: number;
	duplicateOrigins: number;
	singleOrigins: number;
	totalOrigins: number;
	totalOriginsIP4: number;
	totalOriginsIP6: number;
	distribution: number[];
}

export interface OtherStats {
	totalIgnores: number;
	authsWithEmptyAccount: number;
	authsWithMissingAccount: number;
}

export interface Around {
	account: Account;
	distance: number;
	party: boolean;
}

export interface DuplicateBase {
	indenticalEmail: boolean;
	emails: number;
	origins: number;
	ponies?: string[];
	userAgent?: string;
	browserId?: boolean;
	birthdate: boolean;
	perma: boolean;
	name: number;
	note: number;
	lastVisit: Date;
}

export interface DuplicateResult extends DuplicateBase {
	account: string;
}

export interface Duplicate extends DuplicateBase {
	account: Account;
}

export interface FindAccountQuery extends SearchQuery {
	showOnly: string;
	force?: boolean;
	not: boolean;
}

export interface SearchQueryWithAccount<ID> extends SearchQuery {
	account?: ID;
}


export interface SearchQuery {
	search: string;
	page: number;
	itemsPerPage: number;
	sort?: string;
}

export interface AdminCacheEntry<T> {
	query: string;
	result: T;
	timestamp: Date;
}

export interface ClearOrignsOptions {
	old?: boolean;
	singles?: boolean;
	trim?: boolean;
	veryOld?: boolean;
	country?: string;
}

export interface HidingStats {
	account: string;
	hidden: string[];
	hiddenBy: string[];
	permaHidden: string[];
	permaHiddenBy: string[];
}

export const enum TimingEntryType {
	Start,
	End,
}

export interface TimingEntry {
	type: TimingEntryType;
	time: number;
	name?: string;
}

export interface WorldPerfStats {
	lastUpdateTime: number;
	maxUpdateTime: number;
	minUpdateTime: number;
	avgUpdateTime: number;
	isSamplingEnabled: boolean;
	clients: number;
	movingEntities: number;
	regionsCount: number;
	mapsCount: number;
	clientQueue: number;
	controllersCount: number;
	clientsWithAdds: number;
	clientsWithUpdates: number;
	clientsWithSays: number;
	totalSays: number;
	sent: number;
	received: number;
	sentPackets: number;
	receivedPackets: number;
	entities: number;
}

export function defaultWorldPerfStats() {
	return { lastUpdateTime: 0, maxUpdateTime: 0, minUpdateTime: 0, avgUpdateTime: 0, isSamplingEnabled: false,
		clients: 0, movingEntities: 0, regionsCount: 0, mapsCount: 0, clientQueue: 0, controllersCount: 0,
		clientsWithAdds: 0, clientsWithUpdates: 0, clientsWithSays: 0, totalSays: 0, sent: 0, received: 0,
		sentPackets: 0, receivedPackets: 0, entities: 0 };
}

export type ModelTypes =
	'accounts' | 'auths' | 'suspicious' | 'origins' | 'ponies' | 'accountAuths' | 'accountOrigins' | 'accountPonies' | 'newSuspicious';

export type ModsEventTypes = 'Mod-Report' | 'Mod-Other';

export type EndPointEvents = 'events' | 'mods';

export interface IAdminStats {
	updates: number;
}

export interface DuplicateInfoEntry {
	account: string;
	userAgent: string;
	ponies: string[];
}

export interface ClientData {
	[key: string]: any;
}


export interface IAdminStatus {
	update: boolean;
}


export interface DBQueryResults<T> extends Pagination<T> {
	itemsPerPage: number;
}
export interface Pagination<T> {
	page: number;
	total: number;
	items: T[];
}

export type DuplicateObject = TimestampData<(DuplicateObjectEmail | DuplicateObjectAuth)[]>;

export interface DuplicateObjectEmail {
	type: 'email',
	duplicates: DuplicateTypeEmail[]
}

export interface DuplicateObjectAuth {
	type: 'auth',
	duplicates: DuplicateTypeAuth[]
}

export interface DuplicateTypeAuth extends DuplicateAccountIdBase {
	auth: string;
}
export interface DuplicateTypeEmail extends DuplicateAccountIdBase {
	email: string;
}
export interface DuplicateAccountIdBase {
	accounts: string[];
}

export interface ChatLogSearchQuery {
	search?: string;
	date?: string;
	maps: MapId[];
	servers: string[];
}

/*
	Polyfilled mongoose types.
	Remove them on update mongoose update

	https://github.com/Automattic/mongoose/blob/master/types/index.d.ts
*/

declare class NativeDate extends Date { }

export type _LeanDocument<T> = {
    [K in keyof T]: LeanDocumentElement<T[K]>;
  };
export type LeanDocument<T> = Omit<_LeanDocument<T>, Exclude<keyof Document, '_id' | 'id' | '__v'> | '$isSingleNested'>;

export type LeanDocumentElement<T> =
T extends unknown[] ? LeanArray<T> : // Array
  T extends Document ? LeanDocument<T> : // Subdocument
	T;
export type LeanArray<T extends unknown[]> = T extends unknown[][] ? LeanArray<T[number]>[] : LeanType<T[number]>[];

export type LeanType<T> =
0 extends (1 & T) ? T : // any
  T extends TreatAsPrimitives ? T : // primitives
	T extends Types.Subdocument ? Omit<LeanDocument<T>, '$isSingleNested' | 'ownerDocument' | 'parent'> :
	  LeanDocument<T>; // Documents and everything else

export type actualPrimitives = string | boolean | number | bigint | symbol | null | undefined;
export type TreatAsPrimitives = actualPrimitives | NativeDate | RegExp | symbol | Error | BigInt | Types.ObjectId;

export type AuditLogAction = 'Ban' | 'UnBan' | 'Kick' | 'KickAll' | 'Inventory update' | 'Shadow' |
	'Unshadow' | 'Freeze' | 'Unfreeze' | 'Mute' | 'Assign account' | 'Clear origins' | 'Clear origins for account' |
	'Create pony' | 'Assign character' | 'Remove pony' | 'Remove ponies above limit' | 'Remove all ponies' | 'Assign auth' |
	'Remove auth' | 'Create account' | 'Set name' | 'Set age' | 'Set role' | 'Update account' | 'State counter update' |
	'Remove Account' | 'Set alert' | 'Clear alert' | 'Remove all origins' | 'Remove origins for account' | 'Remove all origins for accounts'
	| 'Add origin' | 'Add email' | 'Remove email' |
	'Remove ignore' | 'Remove suspicious message' | 'Add ignore' | 'Set state' | 'Add friend' | 'Remove friend' | 'Reset supporter' | 'Supporter update' |
	'Flags' | 'Mute' | 'Unmute' | 'Merge accounts' | 'Unmerge accounts' | 'Counter update' | 'Set note' | 'Set alert' |
	'Unhide' | 'Toy unlocks' | 'Character state update' |
	'Timeout account' | 'sign-out' | 'Reset admin stats';
