import { Types, Document as MongoDoc } from 'mongoose';
import { AccountAlert, AccountFlags, AccountState, BannedMuted, CharacterFlags,
	CharacterState, IObservableList, LogEntry, MergeInfo, PonyIdDateName, SupporterFlags } from './adminInterfaces';
import { AccountSettings, InventoryObject, AccountCounters, SupporterLevel, PonyInfo, PonyObjectState } from './interfaces';
import { RequestStats } from './apisInterfaces';

export type Document = MongoDoc;

export interface AccountBase<ID> extends TimestampsBase, BannedMuted {
	name: string;
	birthdate?: Date;
	birthyear?: number;
	emails?: string[];
	roles: string[];
	origins: OriginInfoBase[];
	settings?: AccountSettings;
	inventory?: InventoryObject;
	note: string;
	noteUpdated?: Date;
	lastVisit: Date;
	lastUserAgent?: string;
	lastBrowserId?: string;
	lastOnline?: Date;
	lastCharacter?: ID;
	ignores?: string[];
	flags: AccountFlags;
	counters?: AccountCounters;
	characterCount: number;

	supporterSince?: Date;
	supporterLevel?: SupporterLevel;
	supporterFlags?: SupporterFlags

	supporterLog?: LogEntry[];
	supporterTotal?: number;
	supporterDeclinedSince?: Date;
	merges?: MergeInfo[];
	banLog?: LogEntry[];
	state?: AccountState;
	alert?: AccountAlert;
	savedMap?: string;
}


export interface Account extends AccountBase<string>, CustomDocument {
	nameLower?: string;
	auths?: Auth[];
	originsRefs?: OriginRef[];
	ignoredByLimit?: number;
	ignoresLimit?: number;
	ignoresCount?: number;
	duplicatesLimit?: number;

	ponies?: Character[];
	invitesReceived?: SupporterInvite[];
	invitesSent?: SupporterInvite[];

	authsList?: IObservableList<Auth, string>;
	poniesList?: IObservableList<Character, PonyIdDateName>;
	originsList?: IObservableList<OriginRef, OriginInfoBase>;
}

export interface Auth extends AuthBase<string>, CustomDocument {
}

export interface Character extends CharacterBase<string>, CustomDocument {
	ponyInfo?: PonyInfo;
	states: {
		[state: string]: PonyObjectState;
	}
	deleted?: boolean;
}

export interface SuspiciousMessage extends SuspiciousMessageBase<string>, CustomDocument {}


export interface Origin extends OriginBase, CustomDocument {
	accounts?: Account[];
	accountsCount?: number;
}

export interface OriginRef {
	origin: Origin;
	last: Date;
}

export interface NMMEvent extends NMMEventBase<string>, CustomDocument {
	deleted?: boolean;
	descHTML?: any;
}

export interface ChatEvent {
	event: NMMEvent;
	account: Account | undefined;
}

export interface SupporterInvite extends SupporterInviteBase<string>, CustomDocument {
}

export interface FriendRequest extends FriendRequestBase<string>, MongoDoc {
}
export interface AuthBase<ID> extends TimestampsBase {
	account?: ID;
	openId?: string;
	provider: string;
	name: string;
	url: string;
	emails?: string[];
	disabled?: boolean;
	banned?: boolean;
	lastUsed?: Date;
}

export interface OriginBase extends TimestampsBase, OriginInfoBase, BannedMuted {
}

export interface SuspiciousMessageBase<ID> extends TimestampsBase {
	account: ID;
	type: string;
	pony: ID;
	server: string;
	map: string;
	message: string;
	origin: OriginInfo;
}

export interface TimestampsBase {
	createdAt?: Date;
	updatedAt: Date;
}

export interface OriginInfoBase {
	ip: string;
	country: string;
	last?: Date;
}

export interface CharacterBase<ID> extends TimestampsBase {
	account: ID;
	site?: ID;
	tag?: string;
	name: string;
	desc?: string;
	info?: string;
	flags: CharacterFlags;
	lastUsed?: Date;
	creator?: string;
	lastEdited?: Date;
	state?: { [key: string]: CharacterState | undefined; };
}

export interface NMMEventBase<ID> extends TimestampsBase {
	sourceAccount?: ID;
	account?: ID;
	pony?: ID;
	type: string;
	server: string;
	message: string;
	desc: string;
	origin?: OriginInfoBase;
	count: number;
}

export interface SupporterInviteBase<ID> extends TimestampsBase {
	source: ID;
	target: ID;
	name: string;
	info: string;
	active: boolean;
}

export interface FriendRequestBase<ID> {
	source: ID;
	target: ID;
}

export interface HideRequestBase<ID> {
	source: ID;
	target: ID;
	name: string;
	date: Date;
}

export interface Doc extends MongoDoc {
	updatedAt: Date;
}

export interface IOriginInfo extends OriginInfoBase { }
export interface ITimestamps extends TimestampsBase { }
export interface IAuth extends AuthBase<Types.ObjectId>, Doc { }
export interface IOrigin extends OriginBase, Doc { }
export interface ISuspiciousMessage extends SuspiciousMessageBase<Types.ObjectId>, Doc { }

export interface IEvent extends NMMEventBase<Types.ObjectId>, Doc { }
export interface ISupporterInvite extends SupporterInviteBase<Types.ObjectId>, Doc { }
export interface IFriendRequest extends FriendRequestBase<Types.ObjectId>, Doc { }
export interface IHideRequest extends HideRequestBase<Types.ObjectId>, Doc { }

export interface ICharacter extends CharacterBase<Types.ObjectId>, Doc {
	auth?: IAuth;
}

export interface IAccount extends AccountBase<Types.ObjectId>, Doc {
	auths?: IAuth[];
	characters?: ICharacter[];
}

export interface ISession extends Doc {
	session: string;
}

export interface CustomDocument extends Timestamps {
	_id: string;
	deleted?: boolean;
}

export interface OriginInfo extends OriginInfoBase {
}

export interface Timestamps extends TimestampsBase {
}


export interface UpdateOrigin extends OriginInfo, BannedMuted {
}

export interface AccountUpdate extends BannedMuted {
	age?: number;
	name?: string;
	note?: string;
	alert?: AccountAlert;
	flags?: number;
	supporterFlags?: number;
}

export interface BaseValues {
	updatedAt?: string;
	createdAt?: string;
	lastVisit?: string;
}

export interface LiveResponse {
	updates: any[][];
	deletes: string[];
	base: BaseValues;
	more: boolean;
}


export interface UserCountStats {
	count: number;
	date: string;
}

export interface LoginStats {
	requests: RequestStats[];
	userCounts: UserCountStats[];
}

export interface ItemCounts {
	accounts: number;
	characters: number;
	suspiciousMessages: number;
	auths: number;
	origins: number;
	events: {
		'Mod-Other': number,
		'Mod-Report': number,
		events: number
	}
}

export interface AuthUpdate {
	disabled?: boolean;
	banned?: boolean;
}

export interface AccountPonies {
	account: string;
	count: number;
	ponies: any[][];
}

export interface AccountPoniesResponse {
	base: BaseValues;
	accounts: AccountPonies[];
}

export interface PoniesResponse {
	base: BaseValues;
	ponies: any[][];
}

export interface PonyCreator {
	_id: string;
	name: string;
	creator: string;
}

export interface AccountOrigins {
	accountId: string;
	ips: string[];
}
