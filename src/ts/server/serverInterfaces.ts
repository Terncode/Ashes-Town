import { ClientExtensions } from 'ag-sockets';

import {
	Entity, ServerFlags, AccountSettings, NotificationFlags, Expression, Camera, SayData, Region,
	TileUpdate,	Rect, IMap, TileType, MapState, UpdateFlags, Action, EntityOrPonyOptions,
	EntityPlayerState, MapFlags, HistoryActionResult, WallType, Point, Pony, CreateEntityMethod,
	RoleState, Trade, InventoryObject, PonyOptions, NPCOptions,	MinimapDetailsServer,
	ObjectData, AdditionalHoldData, MapFirearmUsage, FirearmStateServer, FirearmWeaponDescription
} from '../common/interfaces/interfaces';
import { ID, UpdateAccount } from './db';
import {
	AuditLogAction, CharacterState, MapId, Suspicious
} from '../common/interfaces/adminInterfaces';
import { MapUndo } from './playerUtils';
import { World } from './world';
import { DefinedLocalization, Language } from '../common/localization';
import { ClientActionsTemplate } from '../common/clientActionsTemplate';
import { BinaryWriter } from '../common/binary/binaryWriter';
import { MapType, Season, Holiday } from '../common/interfaces/commonInterfaces';
import { IAccount, OriginInfo, ICharacter, AccountUpdate } from '../common/interfaces/dbInterfaces';
import { GameServerSettings } from '../common/interfaces/settingsInterfaces';
import { AudioSprite } from '../generated/audioFiles';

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
	z: number;

	action: Action;
	playerState: EntityPlayerState;
	options: EntityOrPonyOptions | undefined;
	health: number;
}

export type EntityUpdateBase = Partial<EntityUpdate> & { entity: ServerEntity; flags: UpdateFlags; };

export interface Reporter {
	info(message: string, desc?: string): void;
	warn(message: string, desc?: string, truncate?: boolean): void;
	warnLog(message: string): void;
	danger(message: string, desc?: string): void;
	error(error: Error, desc?: string): void;
	system(message: string, desc?: string, logEvent?: boolean): void;
	systemLog(message: string): void;
	mod: {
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
	note?: string;
	flags?: NotificationFlags;
	entityId?: number;
	accept?(): void;
	reject?(): void;
	sender?: IClient;
	sound: AudioSprite;
}

export enum PartyPVPState {
	None,
	Activating,
	Active,
}


export interface ServerPartyMember {
	deaths: number;
	kills: number;
	client: IClient;
}

export interface ServerParty {
	id: string;
	pvp: PartyPVPState;
	onDeath: (killed: IClient, by?: IClient) => void;
	onHealthUpdate: (update: IClient) => void;
	leader: IClient;
	leaderTimeout?: any;
	members: ServerPartyMember[];
	pending: { client: IClient; notificationId: number; }[];
	cleanup?: number;
}

export interface TokenData {
	accountId: string;
	account: IAccount;
	character: ICharacter;
	loadedAt?: number;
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
	tiles: Uint8Array;
	entities: ServerEntity[];
	movables: ServerEntity[];
	colliders: ServerEntity[];
	clientPonies: IClient[]; // client pony in region
	// entityAdds: any[];
	reusedUpdates: number;
	entityUpdates: EntityUpdate[];
	entityRemoves: number[];
	tileUpdates: TileUpdate[];
	subClients: IClient[]; // subscribed clients
	killables: KillableServerEntity[];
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
	id: MapId;
	minimap: MinimapDetailsServer;
	usage: MapUsage;
	flags: MapFlags;
	readonly world: World;
	type: MapType;
	readonly width: number;
	readonly height: number;
	readonly regionsX: number;
	readonly regionsY: number;
	instance: string | undefined;
	defaultTile: TileType;
	state: MapState;
	__regions: ServerRegion[];
	spawnArea: Rect;
	spawns: Map<string, Rect>;
	respawns: Rect[];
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

	regionOptChecks: ServerRegion[][];
	firearmUsage: MapFirearmUsage;

	updateMap?: (world: World, map: ServerMap, season: Season, holiday: Holiday) => void;
}

export interface HistoryAction {
	undoRedo: (isUndo: boolean, client: IClient) => HistoryActionResult;
}


export interface WallsHistory {
	x: number;
	y: number;
	isXAxis: boolean;
	type: WallType;
}

export interface IClient extends ClientActionsTemplate, ClientExtensions {
	// origin info
	ip: string;
	country: string;
	language?: Language;
	userAgent?: string;
	origin?: OriginInfo;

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
	supporter?: number;
	pony: KillableServerEntity;
	regions: ServerRegion[];
	map: ServerMap;
	isSwitchingMap: boolean;
	camera: Camera;
	characterState: CharacterState;
	offline?: boolean;
	offlineAt?: Date;
	selected?: ServerEntity;
	inventory: {
		get: () => InventoryObject,
		save: (inventory: InventoryObject) => boolean,
		sync: () => void,
		size: () => number;
	};
	health: HealthHandler;
	money: {
		get: () => number,
		set: (value: number, client?: IClient) => void,
	};
	firearmState: {
		sync: () => void;
		state: FirearmStateServer;
	};
	shooting: boolean;
	playSound: {
		notification: (sprite: AudioSprite) => void;
		ui: (sprite: AudioSprite) => void;
		static: (sprite: AudioSprite, volume?: number) => void;
		pos: (sprite: AudioSprite, x: number, y: number, distance?: number, volume?: number) => void;
	},
	reporter: Reporter;
	notifications: ServerNotification[];
	party?: ServerParty;
	ignores: Set<string>;
	hides: Set<string>;
	permaHides: Set<string>;
	lastSwap: number;
	lastMapLoadOrSave: number;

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

	// debug
	positions: { frame: number; x: number; y: number; moved: boolean; }[];

	// effect timeouts
	drunkTimeout?: number;
	drunkDeathIncoming?: boolean;
	mintAlsTimeout?: number;
	mintAlsDeathIncoming?: boolean;

	lastWaterDamage: number;
	dead?: number;
	mapUndo?: MapUndo;


	lastShot: number;
}

export interface HealthHandler  {
	set: (value: number, localizationIndex?: string | number | undefined, client?: IClient) => number;
	damage: (value: number, localizationIndex?: string | number | undefined, client?: IClient) => number;
	heal: (value: number) => number;
	immortal?: boolean;
	current: number;
	lastUpdate: number;
	lastTakenDamage: number;
}

export type Interact = (target: ServerEntity, client: IClient) => void;

export interface KillableServerEntity extends ServerEntity {
	health: HealthHandler;
	hitboxRadius?: number;
	landmineImmunity?: boolean;
	holdData?: AdditionalHoldData;
	gunData?: AdditionalHoldData;
}

export interface ServerEntity<D = any> extends Entity {
	// flags
	serverFlags?: ServerFlags;
	canFly?: boolean;
	canExtendWings?: boolean;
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

	deLoad?: () => void;
	doNotDeload?: boolean;
	data?: ObjectData<D>;
	preventSave?: boolean;

	gunData?: AdditionalHoldData;
	holdData?: AdditionalHoldData;

	// update
	serverUpdate?: (delta: number, now: number) => void;
	reset?: () => void;
}

export interface NPC extends Omit<(ServerEntity & Pony), 'client'> {
	options: PonyOptions & NPCOptions;
	destroy?: (world: World) => void;
	onWorldStateChange: (world: World, map: ServerMap, season: Season, holiday: Holiday) => void;
}

export interface ServerEntityWithClient extends ServerEntity {
	client: IClient;
}

export interface BulletServerEntity extends ServerEntity {
	weaponDef: FirearmWeaponDescription;
	map: ServerMap;
	owner: ServerEntity;
	initialPos: Point;
	lifeTime: number;
	party?: ServerParty;
}

export abstract class Controller {
	name = '';
	static deserialize(_value: string, _world: World): Controller {
		throw new Error('deserialize must be implemented in subclasses');
	}
	abstract serialize(): string;
	abstract initialize(_now: number): void;
	abstract update(_delta: number, _now: number): void;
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

export interface ActiveIntractableInterface extends Point {
	id: number;
}

export interface ActiveTrader extends ActiveIntractableInterface {
	trades: Trade[];
	map: ServerMap;
	message?: number | string;
	onTrade?: (event: ITradeEvent) => void;
}


export interface ActivePickable extends ActiveIntractableInterface {
	data: number[];
	message?: number | string;
	onInteract?: (event: ITradeEvent) => void;
}

export interface IClientService {
    clientDisconnected?(client: IClient): void | Promise<void>;
    clientConnected?(client: IClient): void | Promise<void>;
	clientOnMapChange?(client: IClient): void | Promise<void>;
}
