import { ClientExtensions, BinaryWriter } from 'ag-sockets';
import { ClientActions } from '../client/clientActions';
import {
	Entity, ServerFlags, AccountSettings, NotificationFlags, Expression, Camera, SayData, Region, TileUpdate,
	Rect, IMap, MapType, TileType, MapState, UpdateFlags, Action, EntityOrPonyOptions, EntityPlayerState, MapFlags,
	HistoryActionResult, WallType, Point, Pony, LeaveReason, Holiday, Season, CreateEntityMethod, RoleState, Trade, InventoryObject, WeaponDescription, AdditionalHoldData, MapFirearmUsage as MapFirearmFirearmUsage, FirearmState
} from '../common/interfaces';
import { IAccount, ICharacter, ID, UpdateAccount } from './db';
import { AccountUpdate, CharacterState, GameServerSettings, OriginInfo, Suspicious } from '../common/adminInterfaces';
import { MapUndo } from './playerUtils';
import { World } from './world';
import { DefinedLocalization, Language } from '../common/localization';

export interface EntityUpdate {
	entity: Entity;
	flags: UpdateFlags;

	// NOTE: need to use different position than current entity.x/y
	//       otherwise we get jump at the start of movement due to
	//       updated position after the frame
	x: number;
	y: number;
	vx: number;
	vy: number;

	action: Action;
	playerState: EntityPlayerState;
	options: EntityOrPonyOptions | undefined;
}

export type EntityUpdateBase = Partial<EntityUpdate> & { entity: ServerEntity; flags: UpdateFlags; };
export type AuditLogAction = 'Ban' | 'UnBan' | 'Kick' | 'KickAll' | 'Inventory update' | 'Shadow' |
	'Unshadow' | 'Freeze' | 'Unfreeze' | 'Mute' | 'Assign account' | 'Clear origins' | 'Clear origins for account' |
	'Create pony' | 'Assign character' | 'Remove pony' | 'Remove ponies above limit' | 'Remove all ponies' | 'Assign auth' |
	'Remove auth' | 'Create account' | 'Set name' | 'Set age' | 'Set role' | 'Update account' | 'State counter update' |
	'Remove Account' | 'Set alert' | 'Clear alert' | 'Remove all origins' | 'Remove all origins for account' |
	'Remove all origins for accounts' | 'Add origin' | 'Add email' | 'Remove email' |
	'Remove ignore' | 'Add ignore' | 'Set state' | 'Add friend' | 'Remove friend' | 'Reset supporter' | 'Supporter update' |
	'Flags' | 'Mute' | 'Unmute' | 'Merge accounts' | 'Unmerge accounts' | 'Counter update' | 'Set note' | 'Set alert' |
	'Timeout account' | 'sign-out';

export interface Reporter {
	info(message: string, desc?: string): void;
	warn(message: string, desc?: string, truncate?: boolean): void;
	warnLog(message: string): void;
	danger(message: string, desc?: string): void;
	error(error: Error, desc?: string): void;
	system(message: string, desc?: string, logEvent?: boolean): void;
	systemLog(message: string): void;
	mod: {
		suspicious(message: string, desc?: string): void;
		report(reporter: IAccount, desc?: string): void;
		other(message: string, desc?: string, truncate?: boolean): void;
		auditLog(type: AuditLogAction, desc?: string, account?: IAccount, pony?: ID, originInfo?: OriginInfo): void;
	};
	setPony(pony: any): void;
}

export interface ServerNotification {
	id: number;
	name: string;
	message: string;
	ponyInfo?: string;
	note?: string;
	flags?: NotificationFlags;
	entityId?: number;
	accept?(): void;
	reject?(): void;
	sender?: IClient;
}

export interface ServerParty {
	id: string;
	leader: IClient;
	leaderTimeout?: any;
	clients: IClient[];
	pending: { client: IClient; notificationId: number; }[];
	cleanup?: number;
}

export interface TokenData {
	accountId: string;
	account: IAccount;
	character: ICharacter;
}

export interface TokenService {
	clearTokensForAccount(accountId: string): void;
	clearTokensAll(): void;
	createToken(token: TokenData): string;
}

export interface LastSay {
	message: string;
	count: number;
	age: number;
}

export interface QueuedSay {
	id: number;
	type: number;
	message: string;
}

export interface ServerRegion extends Region {
	arrayIndex: number;
	tiles: Uint8Array;
	entities: ServerEntity[];
	movables: ServerEntity[];
	colliders: ServerEntity[];
	// entityAdds: any[];
	reusedUpdates: number;
	entityUpdates: EntityUpdate[];
	entityRemoves: number[];
	tileUpdates: TileUpdate[];
	clients: IClient[]; // subscribed clients
	clientPonies: IClient[]; // client pony in region
	bounds: Readonly<Rect>;
	boundsWithBorder: Readonly<Rect>;
	subscribeBounds: Readonly<Rect>; // screen space
	unsubscribeBounds: Readonly<Rect>; // screen space
	tilesSnapshot: Uint8Array | undefined;
	tilesTimeouts: Uint8Array | undefined;
	encodedTiles: Uint8Array | undefined;
	tileFilled: boolean;
	//map: ServerMap;
}

export const enum MapUsage {
	Public,
	Party,
}

export const enum MapEditedState {
	Dirty,
}

export interface ServerMap extends IMap<ServerRegion> {
	id: string;
	usage: MapUsage;
	flags: MapFlags;
	regionOptChecks: ServerRegion[][];
	firearmUsage: MapFirearmFirearmUsage;
	readonly type: MapType;
	readonly width: number;
	readonly height: number;
	readonly regionsX: number;
	readonly regionsY: number;
	instance: string | undefined;
	defaultTile: TileType;
	state: MapState;
	regions: ServerRegion[];
	spawnArea: Rect;
	spawns: Map<string, Rect>;
	lockedTiles: Set<number>;
	lastUsed: number;
	controllers: Controller[];
	dontUpdateTilesAndColliders: boolean;
	tilesLocked: boolean;
	editableArea?: Rect;
	editingLocked: boolean;
	editableEntitiesCount: number;

	hasHouse: boolean;

	clientCount: number; // TODO: make it work
	editableWallLimits?: number;
	editableObjectLimits: number;
	tileChangeRange: number;

	updateMap?: (world: World, map: ServerMap, season: Season, holiday: Holiday) => void;
}

export interface HistoryAction {
	undoRedo: (isUndo: boolean) => HistoryActionResult;
}
export interface WallsHistory {
	x: number;
	y: number;
	isXAxis: boolean;
	type: WallType;
}

export interface IClient extends ClientActions, ClientExtensions {
	// origin info
	ip: string;
	country: string;
	language?: Language;
	userAgent?: string;

	// browser info
	incognito?: boolean;
	supportsWasm?: boolean;
	supportsLetAndConst?: boolean;

	// quick access account fields
	accountId: string;
	accountName: string;
	accountSettings: AccountSettings;
	account: IAccount;
	friends: Set<string>;
	friendsCRC: number | undefined;

	// quick access character fields
	characterId: string;
	characterName: string;
	character: ICharacter;

	localization: DefinedLocalization;
	isMobile: boolean;
	mod: RoleState;
	shadowed: boolean;
	frozen: boolean;
	supporterLevel: number;
	pony: ServerEntity;
	regions: ServerRegion[];
	map: ServerMap;
	isSwitchingMap: boolean;
	camera: Camera;
	characterState: CharacterState;
	offline?: boolean;
	offlineAt?: Date;
	selected?: ServerEntity;
	inventory: {
		get: () => InventoryObject;
		save: (inventory: InventoryObject) => boolean;
		sync: () => void;
		size: () => number;
	};
	money: {
		get: () => number;
		set: (value: number) => void;
	};
	health: {
		get: () => number;
		set: (value: number) => number;
		lastUpdate: number;
		lastTakenDamage: number;
	};
	firearmState: {
		sync: () => void;
		state: FirearmStateServer;
	};
	shooting: boolean;
	reporter: Reporter;
	notifications: ServerNotification[];
	party?: ServerParty;
	ignores: Set<string>;
	hides: Set<string>;
	permaHides: Set<string>;
	lastSwap: number;
	lastMapLoadOrSave: number;
	cancelTransfer?: () => void;

	// last state
	safeX: number;
	safeY: number;
	lastPacket: number;
	lastBoopOrKissAction: number;
	lastExpressionAction: number;
	lastSays: LastSay[];
	lastX: number;
	lastY: number;
	lastTime: number;
	lastVX: number;
	lastVY: number;

	// sitting reporting
	lastSitX: number;
	lastSitY: number;
	lastSitTime: number;
	sitCount: number;

	// subscription checking
	lastCameraX: number;
	lastCameraY: number;
	lastCameraW: number;
	lastCameraH: number;

	// flags
	lastMapSwitch: number;
	// queuedMapSwitch?: { map: ServerMap; x: number; y: number; };
	logDisconnect?: boolean;
	loading?: boolean;
	fixingPosition?: boolean;
	connectedTime: number;
	leaveReason?: string;

	// pending data
	updateQueue: BinaryWriter;
	regionUpdates: Uint8Array[];
	saysQueue: SayData[];
	unsubscribes: number[];
	subscribes: Uint8Array[];

	// error reporting
	rateLimitMessage?: string;
	rateLimitCount?: number;

	// map data
	placedEntities : ServerEntity[];

	// debug
	positions: { frame: number; x: number; y: number; moved: boolean; }[];

	// effect timeouts
	drunkTimeout?: number;
	drunkDeathIncoming?: boolean;
	mintAlsTimeout?: number;
	mintAlsDeathIncoming?: boolean;

	death?: {leaveReason: LeaveReason, reason: string, time: number };

	mapUndo?: MapUndo;
}

export type Interact = (target: ServerEntity, client: IClient) => void;

export interface ServerEntity extends Entity {
	// flags
	serverFlags?: ServerFlags;
	canFly?: boolean;
	canMagic?: boolean;

	// state
	region?: ServerRegion;
	client?: IClient;

	// interaction
	interact?: Interact;

	// trigger
	trigger?: Interact;

	// boop
	boop?(client: IClient): void;
	boopX?: number;
	boopY?: number;

	// expression
	exprTimeout?: number;
	exprCancellable?: boolean;
	exprPermanent?: Expression;

	// other
	lightDelay?: number;

	// cached info & name
	nameBad?: boolean;
	encodedName?: Uint8Array;
	info?: string;
	infoSafe?: string;
	encryptedInfoSafe?: Uint8Array;

	spawn?: Rect;
	wayPoints?: Point[];

	despawnTimeout?: NodeJS.Timeout;

	gunData?: AdditionalHoldData;
	holdData?: AdditionalHoldData;

	// update
	serverUpdate?: (delte: number, now: number) => void;
}

export interface BulletServerEntity extends ServerEntity {
	weaponDef: WeaponDescription;
	map: ServerMap;
	owner: ServerEntity;
	initialPos: Point;
	lifeTime: number;
	party?: ServerParty;
}

export type NPC = Omit<(ServerEntity & Pony), 'client'>;

export interface ServerEntityWithClient extends ServerEntity {
	client: IClient;
}

export interface Controller {
	initialize(now: number): void;
	update(delta: number, now: number): void;
	sparseUpdate?(): void;
	//toggleWall?(x: number, y: number, type: TileType): void;
	//removeWalls?(): void; ??
}

export interface AccountService {
	update(accountId: string, update: AccountUpdate): Promise<void>;
	updateSettings(account: IAccount, settings: AccountSettings): Promise<void>;
	refreshSettings(account: IAccount): Promise<void>;
	updateAccount: UpdateAccount;
	updateCharacterState(characterId: string, state: CharacterState): Promise<void>;
}

export interface SocketStats {
	stats(): { sent: number; sentPackets: number; received: number; receivedPackets: number; };
}

export type OnMessage = (client: IClient, message: string) => void;
export type OnMessageSettings = (client: IClient, message: string, settings: GameServerSettings) => void;
export type OnSuspiciousMessage = (client: IClient, message: string, suspicious: Suspicious) => void;
export type IgnorePlayer = (client: IClient, target: IClient, ignored: boolean) => void;
export type FindClientByEntityId = (client: IClient, entityId: number) => IClient | undefined;
export type ReportAccount = (accountId: string) => Promise<void>;
export type TimeoutAccount = (accountId: string, timeout: Date, message?: string) => Promise<void>;
export type ReportInviteLimit = (client: IClient) => void;
export type ReportError = (message: string, data: any) => void;

export type LogAccountMessage = (accountId: string, message: string) => void;
export type LogMessage = (message: string) => void;

export type GetSettings = () => GameServerSettings;

export interface ObjectLimits {
	base: number;
	supporter1: number;
	supporter2: number;
	supporter3: number;
}

export interface CreateEntityDescription {
	entity: CreateEntityMethod;
	x: number;
	y: number;
}

export interface ITradeEvent {
	trade: Trade;
	client: IClient;
	preventDefault: () => void;
	preventedDefault: boolean;
	sell: boolean;
}

export interface ActiveTrader {
	id: number;
	x: number;
	y: number;
	trades: Trade[];
	message?: number | string;
	onTrade?: (event: ITradeEvent) => void;
}

export interface FirearmStateServer extends FirearmState {
	lastShot: number;
}
