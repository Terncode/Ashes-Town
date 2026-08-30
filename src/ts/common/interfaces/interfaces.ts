import { Texture2D } from '../../graphics/webgl/texture2d';
import { WHITE, SHADOW_COLOR } from '../colors';
import { Animator } from '../animator';
import { AudioFile } from '../../generated/audioFiles';
import { Language } from '../localization';
import { Season, Holiday, Weather, MapType } from './commonInterfaces';
import { AudioChannelType } from '../../client/interfaces';
import { PonyState } from '../ponyHelpers';

export type Log = (...args: any[]) => void;
export type Apply = (func: () => void) => void;
export type Matrix4 = Float32Array;
export type Matrix2D = Float32Array;

export interface Dict<T> {
	[key: string]: T;
}


export const enum MapFlags {
	None = 0,
	EditableWalls = 1,
	EditableEntities = 2,
	EditableTiles = 4,
	EdibleGrass = 8,
	EditableEntitiesFire = 16,
	EnableAttack = 32,
	NoFly = 64,
}

export const enum NotificationFlags {
	None = 0,
	Ok = 1,
	Yes = 2,
	No = 4,
	Accept = 8,
	Reject = 16,
	Supporter = 32,
	Ignore = 64,
	NameBad = 128,
}

export interface Notification {
	id: number;
	message: string;
	note?: string;
	flags: NotificationFlags;
	pony: Pony;
	open: boolean;
	fresh: boolean;
}

export interface Palette {
	x: number;
	y: number;
	u: number;
	v: number;
	refs: number;
	colors: Uint32Array;
}

export interface JoinResponse {
	token?: string;
	alert?: string;
}

export interface PaletteManager {
	add(colors: number[]): Palette;
	addArray(colors: Uint32Array): Palette;
	init(gl: WebGLRenderingContext): void;
}

export type Batch = Float32Array;

export interface SpriteBatchBase {
	globalAlpha: number;
	depth: number;
	crop(x: number, y: number, w: number, h: number): void;
	clearCrop(): void;
	save(): void;
	restore(): void;
	translate(x: number, y: number): void;
	scale(x: number, y: number): void;
	rotate(angle: number): void;
	multiplyTransform(mat: Matrix2D): void;
	drawBatch(batch: Batch): void;
	startBatch(): void;
	finishBatch(): Batch | undefined;
	releaseBatch(batch: Batch): void;
	flush(): void;
}

export interface SpriteBatchCommons extends SpriteBatchBase {
	palette: boolean;
	drawRect(color: number, x: number, y: number, w: number, h: number): void;
}

export interface SpriteBatch extends SpriteBatchCommons {
	drawImage(
		color: number,
		sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number
	): void;
	drawSprite(sprite: Sprite | undefined, color: number, x: number, y: number): void;
}

export interface PaletteSpriteBatch extends SpriteBatchCommons {
	drawImage(
		type: number, color: number, palette: Palette | undefined,
		sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number
	): void;
	drawSprite(sprite: Sprite, color: number, palette: Palette | undefined, x: number, y: number, isFlipped?: boolean, alpha?: number): void;
	patchBatchDepth(batch: Batch): void;
}

export function isPaletteSpriteBatch(batch: SpriteBatch | PaletteSpriteBatch): batch is PaletteSpriteBatch {
	return batch.palette;
}

export interface ServerFeatureFlags {
	test?: boolean; // test server
	editor?: boolean; // editor
	// more flags here ...
}

export const enum ServerFlags {
	None = 0,
	TreeCrown = 1,
	DoNotSave = 2,
	Seasonal = 4,
}

export const enum EntityFlags {
	None = 0,
	Movable = 1,
	Decal = 2,
	Critter = 4,
	Usable = 8,
	Debug = 16,
	StaticY = 32, // ignore ground Y
	CanCollide = 64, // can this object collide with other objects
	CanCollideWith = 128, // can other objects collide with this one
	Interactive = 256,
	Light = 512,
	OnOff = 1024,
	Bobbing = 2048,
	IgnoreTool = 4096,
	HasVariants = 8192,
	SeeThrough = 16384,
	Temporary = 32768,
	HasColorVariants = 65536,
	DoNotSave = 131072,
	//BobbingWater = 262144, Removing due to having separate property for walkable
	//WalkableWater = 524288,
	NPC = 1048576,
	HouseRemovable = 2097152,
}

export enum WalkableState {
	// walkable state
	Unset = 0,
	Walkable = 1 << 0,
	Bobbing = 1 << 1,

	// surface
	Grass = 1 << 2,
	Stone = 1 << 3,
	Dirt = 1 << 4,
	Wood = 1 << 5,
	WoodSoft = 1 << 6,
	Metal = 1 << 7,
	MetalSoft = 1 << 8,
	Sand = 1 << 9,
	Snow = 1 << 10,

	// max 16
}

export const enum EntityState {
	None = 0,

	// general
	Flying = 1,
	FacingRight = 2,

	// lights
	On = 4,

	// other
	Editable = 8,
    OverrideZ = 16,

	// pony
	HeadTurned = 4,
	Magic = 8,
	// CanFly ?, // Or in flags ?
	OpenedWings = 16,

	// pony state
	PonyStanding = 0 << 5,
	PonyWalking = 1 << 5,
	PonyTrotting = 2 << 5,
	PonySitting = 3 << 5,
	PonyLying = 4 << 5,
	PonyFlying = 5 << 5,
	PonySprinting = 6 << 5,
	PonyDrunkStanding = 7 << 5,
	PonyDrunkSitting = 8 << 5,
	PonyJumping = 9 << 5,
	PonyStateMask = 0xf << 5,

	// animated entities
	AnimationMask = 0xf << 5,

	// max 0xfff
}

export const enum Variant {
	Normal = 0,
	Static = 1,
	StaticIce = 2,
}

export const enum EntityPlayerState {
	None = 0,
	Ignored = 1,
	HiddenThem = 2,
	HiddenYou = 4,
	Friend = 8,

	// max 0xff
}

export function getAnimationFromEntityState(state: EntityState) {
	return (state & EntityState.AnimationMask) >> 5;
}

export function setAnimationToEntityState(state: EntityState, animation: number) {
	return (state & ~EntityState.AnimationMask) | (animation << 5);
}

export const enum MessageType {
	Chat = 0,
	System = 1,
	Admin = 2,
	Mod = 3,
	Party = 4,
	Thinking = 5,
	PartyThinking = 6,
	Announcement = 7,
	PartyAnnouncement = 8,
	Supporter1 = 9,
	Supporter2 = 10,
	Supporter3 = 11,
	Dismiss = 12,
	Whisper = 13,
	WhisperTo = 14,
	WhisperAnnouncement = 15,
	WhisperToAnnouncement = 16,
	OutOfCharacter = 17,
	NPC = 18,
	NPCThinking = 19,
	NPCRed = 20,
	NPCYellow = 21,

	StartTyping = 22,
	StartTypingThink = 23,
	StartTypingParty = 24,
	StartTypingSupporter1 = 25,
	StartTypingSupporter2 = 26,
	StartTypingSupporter3 = 27,
	StartTypingPartyThinking = 28,
	StartTypingWhisper = 29,
	StartTypingOutOfCharacter = 30,
	StopTyping = 31,
}

export function toMessageType(type: MessageType) {
	if (type === MessageType.WhisperAnnouncement) {
		return MessageType.WhisperToAnnouncement;
	} else {
		return MessageType.WhisperTo;
	}
}

export function toAnnouncementMessageType(type: ChatType) {
	switch (type) {
		case ChatType.Party: return MessageType.PartyAnnouncement;
		case ChatType.Whisper: return MessageType.WhisperAnnouncement;
		default: return MessageType.Announcement;
	}
}

export function isWhisper(type: MessageType) {
	return type === MessageType.Whisper ||
		type === MessageType.WhisperAnnouncement;
}

export function isWhisperTo(type: MessageType) {
	return type === MessageType.WhisperTo ||
		type === MessageType.WhisperToAnnouncement;
}

export function isThinking(type: MessageType) {
	return type === MessageType.Thinking ||
		type === MessageType.PartyThinking ||
		type === MessageType.NPCThinking;
}

export function isModOrAdminMessage(type: MessageType) {
	return type === MessageType.Mod ||
		type === MessageType.Admin;
}

export function isPartyMessage(type: MessageType) {
	return type === MessageType.Party ||
		type === MessageType.PartyThinking ||
		type === MessageType.PartyAnnouncement;
}

export function isPublicMessage(type: MessageType) {
	return type === MessageType.Chat ||
		type === MessageType.Thinking ||
		type === MessageType.Announcement ||
		type === MessageType.Admin ||
		type === MessageType.Mod ||
		type === MessageType.Supporter1 ||
		type === MessageType.Supporter2 ||
		type === MessageType.Supporter3 ||
		type === MessageType.OutOfCharacter;
}

export function isTypingMessage(type: MessageType) {
	switch (type) {
		case MessageType.StartTyping:
		case MessageType.StartTypingThink:
		case MessageType.StartTypingParty:
		case MessageType.StartTypingPartyThinking:
		case MessageType.StartTypingSupporter1:
		case MessageType.StartTypingSupporter2:
		case MessageType.StartTypingSupporter3:
		case MessageType.StartTypingWhisper:
		case MessageType.StartTypingOutOfCharacter:
			return true;
	}
	return false;
}


export function isNonIgnorableMessage(type: MessageType) {
	return isModOrAdminMessage(type) ||
		isPartyMessage(type) ||
		type === MessageType.System ||
		type === MessageType.Dismiss ||
		type === MessageType.Announcement;
}

export function isOutOfCharacterMessage(type: MessageType) {
	return type === MessageType.OutOfCharacter;
}

export const enum ChatType {
	Say = 0,
	Party = 1,
	Think = 2,
	PartyThink = 3,
	Supporter = 4,
	Supporter1 = 5,
	Supporter2 = 6,
	Supporter3 = 7,
	Dismiss = 8,
	Whisper = 9,
	OutOfCharacter = 10,

	StartTyping = 11,
	StartTypingThink = 12,
	StartTypingParty = 13,
	StartTypingSupporter = 14,
	StartTypingSupporter1 = 15,
	StartTypingSupporter2 = 16,
	StartTypingSupporter3 = 17,
	StartTypingPartyThinking = 18,
	StartTypingWhisper = 19,
	StartTypingOutOfCharacter = 20,
	StopTyping = 21,
}

export function isPartyChat(type: ChatType | undefined) {
	return type === ChatType.Party || type === ChatType.PartyThink;
}

export function isPublicChat(type: ChatType) {
	return type !== ChatType.Party &&
		type !== ChatType.PartyThink &&
		type !== ChatType.Dismiss &&
		type !== ChatType.Whisper;
}

export function isPartyTyping(type: ChatType) {
	switch (type) {
		case ChatType.StartTypingParty:
		case ChatType.StartTypingPartyThinking:
			return true;
	}
	return false;
}
export function isWhisperTyping(type: ChatType) {
	return type === ChatType.StartTypingWhisper;
}

export function isPublicTyping(type: ChatType) {
	switch (type) {
		case ChatType.StartTyping:
		case ChatType.StartTypingThink:
		case ChatType.StartTypingSupporter:
		case ChatType.StartTypingSupporter1:
		case ChatType.StartTypingSupporter2:
		case ChatType.StartTypingSupporter3:
		case ChatType.StartTypingOutOfCharacter:
		case ChatType.StopTyping:
			return true;
	}
	return false;
}

export function isTyping(type: ChatType) {
	switch (type) {
		case ChatType.StartTyping:
		case ChatType.StartTypingThink:
		case ChatType.StartTypingParty:
		case ChatType.StartTypingPartyThinking:
		case ChatType.StartTypingSupporter:
		case ChatType.StartTypingSupporter1:
		case ChatType.StartTypingSupporter2:
		case ChatType.StartTypingSupporter3:
		case ChatType.StartTypingWhisper:
		case ChatType.StartTypingOutOfCharacter:
		case ChatType.StopTyping:
			return true;
	}
	return false;
}
export interface Point {
	x: number;
	y: number;
}

export interface Size {
	width: number;
	height: number;
}

export interface Rect {
	x: number;
	y: number;
	w: number;
	h: number;
}

export interface WeaponHitbox {
	hitbox: Rect,
	anchor: Point,
}

export interface Camera extends Rect {
	offset: number;
	shift: number;
	shiftTarget: number;
	shiftRatio: number;
	actualY: number;
}

export interface SmoothCamera {
	current: Camera;
	calc: Camera;
	animator: Camera;
}

export interface Sprite {
	x: number;
	y: number;
	w: number;
	h: number;
	ox: number;
	oy: number;
	type: number;
}

export interface SpriteSheet {
	src?: string;
	srcA?: string;
	data?: ImageData;
	texture: Texture2D | undefined;
	sprites: (Sprite | undefined)[];
	palette: boolean;
	isSingleChannel: boolean;
}

export interface SpriteBorder {
	border: number;
	topLeft: Sprite;
	top: Sprite;
	topRight: Sprite;
	left: Sprite;
	bg: Sprite;
	right: Sprite;
	bottomLeft: Sprite;
	bottom: Sprite;
	bottomRight: Sprite;
	palette?: number[];
}

export interface SpritePalette {
	sprite: Sprite;
	palette: number[];
}

export interface SpriteMap {
	[key: string]: Sprite;
}

export interface PonyEye {
	base?: Sprite;
	irises: (Sprite | undefined)[];
	shadow?: Sprite;
	shine?: Sprite;
}

export interface PonyNose extends ColorExtra {
	mouth?: Sprite;
	fangs?: Sprite;
}

export interface FillOutline {
	fill: Sprite;
	outline?: Sprite;
	extra?: Sprite;
}

export interface Says {
	created: number;
	message: string;
	type?: MessageType;
	timer?: number;
	total?: number;
	typingTime?: number;
}

export interface PaletteRenderable {
	color?: Sprite;
	shadow?: Sprite;
	palettes?: Uint32Array[];
}

export interface Collider {
	x: number;
	y: number;
	w: number;
	h: number;
	tall: boolean;
	exact: boolean;
	blockFlying?: boolean;
}

export interface Walkable {
	x: number;
	y: number;
	w: number;
	h: number;
	exact: boolean;
}

export const enum InteractAction {
	None,
	Toolbox,
	GiveSpoiledPizza,
	GiveCookie1,
	GiveCookie2,
	GiveMedkit1,
	GiveMedkit2,
	GiveBook,
}

export interface EntityPart {
	// info
	name?: string;
	__crc?: number;
	tag?: string;
	fake?: boolean;

	// chat
	says?: Says;
	chatX?: number;
	chatY?: number;

	// interaction
	interactRange?: number;

	// collisions
	colliders?: Collider[];

	// walkable map
	walkable?: Walkable[];

	// cover
	coverLifted?: boolean;
	coverLifting?: number;

	// pickable
	pickableX?: number;
	pickableY?: number;

	rtBounds: EntityBounds;
	bounds: EntityBounds;

	// update
	update?(delta: number, gameTime: number): void | boolean;

	// draw
	ox?: number;
	oy?: number;
	oz?: number;
	drawableX?: number;
	drawableY?: number;
	draw?(batch: PaletteSpriteBatch, options: DrawOptions): void;

	// light
	lightOn?: boolean;
	lightScale?: number;
	lightTarget?: number;
	lightColor?: number;
	lightScaleAdjust?: number;
	drawLight?(batch: SpriteBatch, options: DrawOptions): void;

	// light sprite
	lightSpriteOn?: boolean;
	lightSpriteX?: number;
	lightSpriteY?: number;
	lightSpriteColor?: number;
	drawLightSprite?(batch: SpriteBatch, options: DrawOptions): void;

	// trigger
	triggerTall?: boolean;
	triggerOn?: boolean;

	// bobbing
	bobsFps?: number;
	bobs?: number[];

	// resources to release
	palettes?: (Palette | undefined)[];

	// server
	// expr?: number;
	serverFlags?: ServerFlags;

	// other
	text?: string;
	inTheAirDelay?: number;
	options?: EntityOrPonyOptions;
	extraOptions?: any;
	selected?: boolean;

	// for setting entity fields
	order?: number;
	flags?: EntityFlags;
	state?: EntityState;
	vx?: number;
	vy?: number;

	// minimap
	minimap?: { color: number; rect: Rect; order: number; };

	// interact
	interactAction?: InteractAction;

	//animation duration
	animationTime?: number;
	totalFrames?: number;
	fps?: number;
	lastFrame?: number;

	maxHealth?: number;
	healthBar?: HealthBar;
	nameVisible?: boolean;
}

export interface EntityBounds {
	interactBounds?: Rect;
	bounds?: Rect;
	lightBounds?: Rect;
	lightSpriteBounds?: Rect;
	triggerBounds?: Rect;
	collidersBounds?: Rect;
	coverBounds?: Rect;
	chatBounds?: Rect;
}

export interface HealthBar {
	numbers: HealthBarFloatingNumber[];
	health: number;
	time: number;
	diff: number;
}

export interface HealthBarFloatingNumber {
	time: number;
	color: number;
	value: string;
	offset: number;
}

export interface ObjectData<D> {
	type: string;
	data: D;
}
export interface Entity extends EntityPart {
	id: number;
	type: number;
	flags: EntityFlags;
	walkableFlags: WalkableState;
	state: EntityState;
	playerState: EntityPlayerState;
	order: number;
	x: number;
	y: number;
	z: number;
	vx: number;
	vy: number;
	depth: number;
	// frame: number; // last update frame
	timestamp: number;

	// editor / debug
	movedOnFrame?: number;
	draggingStart?: Point;

	children?: Entity[];
	parent?: Entity;
	spawn?: Rect;
	npc?: boolean;
	items?: InventoryItem[];

	posAnimator?: {
		x?: PosAnimator;
		y?: PosAnimator;
	};

	bindChildren?: (entityPart: Entity) => void;
}

export interface PosAnimator {
	easeFn?: string;
	startTime: number;
	duration: number;
	originalValue: number;
	value: number;
}

export interface FakeEntity {
	fake: true;
	id: number;
	type: number;
	name?: string;
	__crc?: number;
}

export const enum DoAction {
	None,
	Boop,
	Swing,
	HoldPoof,
	PresentPoof,
	Kiss,
	ConfettiShoot,
}

export interface Pony extends Entity {
	info: string | Uint8Array | undefined | null;
	expr: number;
	currentExpression: number;
	extra: boolean;
	toy: number;
	size?: number;
	swimming: boolean;
	inTheAirDelay: number;
	hold: number;
	gun: number;
	holdData?: AdditionalHoldData;
	gunData?: AdditionalHoldData;
	attackAnimation: number;
	__palettePonyInfo: PalettePonyInfo | undefined;
	headAnimation: HeadAnimation | undefined;
	batch: Batch | undefined;
	discardBatch: boolean;
	headTime: number;
	blinkTime: number;
	breathTime: number;
	wingOverrideTime: number;
	nextBlink: number;
	ponyState: PonyState;
	drawingOptions: DrawPonyOptions;
	animator: Animator<BodyAnimation>;
	initialized: boolean;
	doAction: DoAction;
	paletteManager: PaletteManager;
	magicColor: number;
	footstepFrame: number;

	// player info
	name: string | undefined;
	tag: string | undefined;
	site: SocialSite | undefined;
	modInfo: ModInfo | undefined;
	ex: boolean; // extended data indicator, sent in extended options

	// effect animations
	zzzEffect: AnimationPlayer;
	cryEffect: AnimationPlayer;
	sneezeEffect: AnimationPlayer;
	holdPoofEffect: AnimationPlayer;
	confettiShootEffect: AnimationPlayer;
	heartsEffect: AnimationPlayer;
	drunkEffect: AnimationPlayer;
	magicEffect: AnimationPlayer;

	// last state
	lastX: number;
	lastY: number;
	lastRight: boolean;
	lastState: PonyState;

	lastBoopSplash: number;

	drunk?: number;
	mintAls?: number;

	ghosting?: number;
	shaking?: number;
	hueRotating?: number;
	vignette?: number;
	dead?: boolean;
	blur?: number;
	unknownEffect? : number;

	//npc
	npc?: boolean;
	npcInteract?: boolean;
}

export interface Region {
	x: number; // region number in X axis
	y: number; // region number in Y axis
	tiles: Uint8Array;
	tileIndices: Int16Array;
	tilesDirty: boolean;
	lastTileUpdate?: number;
	randoms: Uint8Array;
	entities: Entity[];
	colliders: Entity[];
	collider: Uint8Array;
	colliderDirty: boolean;
	walkableMap: Uint16Array;
	walkableMaps: Entity[];
	walkableMapDirty: boolean;
	pathFinderNodes: Uint8Array;
}

export enum PathColliderNode {
	Empty,
	CollisionFull,
	CollisionAllowFlying,
	CollisionNoFlying,
	NonCollision,
}

export interface CharacterTag {
	id: string;
	name: string;
	label: string;
	className: string;
	tagClass: string;
	color: number;
}

export interface SocialSite {
	id: string;
	name: string;
	provider: string;
	url: string;
}

export interface SocialSiteInfo {
	id: string;
	name: string;
	url: string;
	icon?: string;
	color?: string;
}

// NOTE: also modify fixAccountSettings
export interface AccountSettings {
	defaultServer?: string;
	filterSwearWords?: boolean;
	filterCyrillic?: boolean;
	filterWords?: string;
	ignorePartyInvites?: boolean;
	ignoreFriendInvites?: boolean;
	ignorePublicChat?: boolean;
	ignoreNonFriendWhispers?: boolean;
	chatlogOpacity?: number;
	seeThroughObjects?: boolean;
	chatlogRange?: number;
	actions?: string;
	hidden?: boolean;
	language?: string | null;
	disableInvItemPickups?: boolean;
	disableInvItemRendering?: boolean;
	tos?: string;
	changelogVersion?: string;
	exprLock?: boolean;
	ignoreItmGifts?: boolean;
}

export const enum GraphicsQuality {
	Low,
	Medium,
	High
}

export const enum WeatherDetails {
	None,
	Minimal,
	Medium,
	High
}

export const enum AudioStereoMode {
	None,
	OnPlayer,
	OnCamera,
}


export const enum AudioOnFocusLoss {
	None,
	MuteAll,
	MuteAllKeepNotifications,
	MuteAllKeepNotificationsAndMusic,
	MuteAllKeepMusic,
}


export interface BrowserSettings {
	lowGraphicsMode?: boolean;
	graphicsQuality?: GraphicsQuality;
	weatherDetails?: WeatherDetails;
	chatlogClosed?: boolean;
	screenEffects?: boolean;
	ignoreUnsupported?: boolean;
	talkManipulation?: boolean;
	chatlogTab?: string;
	chatlogWidth?: number;
	chatlogHeight?: number;
	musicVolume?: number;
	ambientVolume?: number;
	disableGamepad?: boolean;
	disableFKeys?: boolean;
	disableTapToLook?: boolean;
	showStats?: boolean;
	showFps?: boolean;
	hideHud?: boolean;
	powerSaving?: boolean;
	scale?: number;
	walkByDefault?: boolean;
	brightNight?: boolean;
	disableFlashes?: boolean;
	disableUI?: boolean;
	showTypingBubble?: boolean;
	disableDoublePressSprint?: boolean;
	disableAdvancedMobileHud?: boolean;
	disableHouseToolsShortcuts?: boolean;


	charRenderHeld?: boolean;

	vibrate?: boolean;
	vibrateIntensity?: number;
	smoothCamera?: boolean;
	timestamp?: '24' | '12';
	audio?: AudioSettings;
}

export type AudioSettings =
	{[key in AudioChannelType]: number} & {
		master: number;
		stereoMode: AudioStereoMode;
		onFocusLoss: AudioOnFocusLoss;
}

export interface EntityTypeName {
	type: number;
	name: string;
}

export interface EntityNameTypes {
	name: string;
	types: number[];
}

export interface EntitiesEditorInfo {
	names: string[];
	typeToName: EntityTypeName[];
	nameToTypes: EntityNameTypes[];
}

export interface HiddenPlayer {
	id: string;
	name: string;
	date: string;
}

export interface AccountDataExtra {
	sites?: SocialSite[];
	ponies?: PonyObject[];
	supporterInvited?: boolean;
}

//	editor?: EntitiesEditorInfo;

export const enum AccountDataFlags {
	None = 0,
	Duplicates = 1,
	PastSupporter = 4,
}

export interface FriendData {
	accountId: string;
	accountName: string;
	name: string | undefined;
	pony: string | undefined;
	nameBad: boolean;
}

export const enum FriendStatusFlags {
	None = 0,
	Online = 1,
	Remove = 2,
}

export interface FriendStatusData {
	accountId: string;
	accountName?: string;
	status: FriendStatusFlags;
	entityId?: number;
	name?: string;
	info?: string;
	__crc?: number;
	nameBad?: boolean;
}

export enum TradeType {
	None,
	Inventory,
	Toy,
	Custom,
}

export interface DetailedTrade extends Trade {
	have?: number;
}

export interface Trade {
	type: TradeType;
	buyPrice?: number;
	sellPrice?: number;
	id: number;
	entity?: number;
	name?: string;
}

export interface IntractableInterfaceBase<T = any> {
	type: string;
	data: T;
}
export interface TradeData {
	id: number;
	trades: DetailedTrade[];
	message?: string;
}

export interface ItemPickableData {
	id: number;
	items: number[];
	message?: string;
}

export interface WarpData {
	id: number;
	name: string;
	warps: WarpPoint[];
}
export interface WarpPoint {
	id: number;
	name: string;
	selected: boolean;
	disabled?: string;
}

export interface PlayerTrade {
	items: (InventoryItem | null)[];
	price: number;
	confirmed: boolean;
}

export interface UserTrades {
	sender: PlayerTrade;
	receiver: PlayerTrade;
	message?: string;
	invalid?: boolean;
	pointers: ItemPointerSlot[];
	name: string;
}

export enum IntractableInterfaceType {
	None,
	Trade,
	Pickable,
	Warp,
	PlayerTrade,
}

export interface TradeIntractableInterface extends IntractableInterfaceBase<TradeData> {
	type: 'trade';
}

export interface PickableIntractableInterface extends IntractableInterfaceBase<ItemPickableData> {
	type: 'pickable';
}

export interface WarpIntractableInterface extends IntractableInterfaceBase<WarpData> {
	type: 'warp';
}

export interface PlayerTradeIntractableInterface extends IntractableInterfaceBase<UserTrades> {
	type: 'playerTrade';
}


export type IntractableInterface = TradeIntractableInterface | PickableIntractableInterface | WarpIntractableInterface | PlayerTradeIntractableInterface;

export interface AccountData extends AccountDataExtra {
	id: string;
	name: string;
	birthdate: string;
	birthyear?: number;
	settings: AccountSettings;
	characterCount: number;
	supporter?: number;
	supporterAccessOnly?: number;
	roles?: string[] | undefined;
	check?: any;
	flags: AccountDataFlags;
	alert?: string;
	warningAlert?: string;
}

export interface InventoryObject {
	items: (InventoryItem | null)[];
}

export interface ItemPointerSlot extends ItemPointer {
	selfIndex: number;
}

export interface ItemPointer {
	index: number;
	count: number;
}

export interface UpdateAccountData {
	name: string;
	birthdate: string;
}

export interface AccountCounters {
	spam?: number;
	swears?: number;
	timeouts?: number;
	inviteLimit?: number;
	friendLimit?: number;
}

export interface ModInfo {
	extra?: { button: string, url: string };
	id?: string;
	age?: number;
	ageLock?: number;
	note?: string;
	mute?: string;
	shadow?: string;
	account?: string;
	country?: string;
	alert?: {
		expires: string;
		message: string;
	};
	frozen?: {
		id: string,
		name: string,
	};
	language?: Language['lang'];
	counters?: AccountCounters;
}

export interface PonyOptions {
	expr?: number; // TODO: move to dedicated field
	tag?: string; // TODO: move to flags ?
	extra?: boolean; // TODO: move to flags ?
	hold?: number;
	gun?: number;
	toy?: number;
	//effect
	drunk?: number;
	mintAls?: number;

	ghosting?: number;
	shaking?: number;
	hueRotating?: number;
	blur?: number;
	vignette?: number;
	dead?: boolean;

	size?: number
	// mod/extra info
	site?: SocialSite;
	modInfo?: ModInfo;
	maxHealth?: number;
}

export interface NPCOptions {
	npc?: boolean;
	npcInteract?: boolean;
	npcInteractBounds?: Rect;
}

// id, options, name, info, playerState, badName
export type PonyData = [number, PonyOptions | undefined, Uint8Array | undefined, Uint8Array | undefined, number, boolean];

// NOTE: also update in serverActions.ts
export const enum PlayerAction {
	None,
	Ignore,
	Unignore,
	InviteToParty,
	RemoveFromParty,
	PromotePartyLeader,
	HidePlayer,
	InviteToSupporterServers,
	AddFriend,
	RemoveFriend,
	TransferMoney,
	Trade,
}

export const enum ModAction {
	None,
	Report,
	Mute,
	Shadow,
	Kick,
	Ban,
	Freeze,
	tpThem,
	tpMe,
}

export const enum LeaveReason {
	None,
	Swearing,
	LandMine,
	AlcoholOverdose,
	MintAlsOverdose,
	Outbounds,
	OutOfHealth,
	Custom,
}

export interface TileUpdate {
	x: number;
	y: number;
	type: TileType;
}

// [id, message, type]
export type SayData = [number, string, MessageType];

export const enum UpdateType {
	None = 0,
	AddEntity = 1,
	UpdateEntity = 2,
	RemoveEntity = 3,
	UpdateTile = 4,
}

export interface DecodedUpdate {
	id: number;
	type: number | undefined;
	state: EntityState | undefined;
	x: number | undefined;
	y: number | undefined;
	z: number | undefined;
	vx: number;
	vy: number;
	expression: number | undefined;
	options: EntityOrPonyOptions | undefined;
	crc: number | undefined;
	name: string | undefined;
	filterName: boolean;
	info: Uint8Array | undefined;
	action: Action | undefined;
	switchRegion: boolean;
	playerState: EntityPlayerState | undefined;
	health: number;
}

export interface DecodedRegionUpdate {
	x: number;
	y: number;
	updates: DecodedUpdate[];
	removes: number[];
	tiles: TileUpdate[];
	tileData: Uint8Array | null;
}

export const enum WorldStateFlags {
	None = 0,
	Safe = 1,
}

export interface WorldState {
	time: number;
	season: Season;
	holiday: Holiday;
	flags: WorldStateFlags;
	featureFlags: ServerFeatureFlags;
}

export interface MapState {
	weather: Weather;
}

export const defaultMapState: MapState = {
	weather: Weather.None,
};

export const enum WallType {
	None = 0,
	Wood = 1,
	Stone = 2,
	Saloon = 3,
	Metal = 4,
	Interior = 5,
	Interior2 = 6,
	Woodboard = 7,
	Woodboard2 = 8,
	Stable = 9,
	Interior3 = 10,
	Rusty = 11,
	Shelter = 12,
}

export const enum TileType {
	None = 0,
	Dirt = 1,
	Grass = 2,
	Water = 3,
	Wood = 4,
	Ice = 5,
	SnowOnIce = 6,

	// Replace with something else
	//WalkableWater = 7,
	//Boat = 8,
	//WalkableIce = 9,

	Stone = 10,
	Stone2 = 11,
	ElevatedDirt = 12,
	Grate = 13,
	Road = 14,
	Concrete = 15,
	SewerWater = 16,
	SaloonWood = 17,
	ElevatedSaloonWood = 18,
	Grass2 = 19,
	TiledFloor = 20,
	TiledFloorRed = 21,
	TiledFloorBlue = 22,
	TiledFloorBlack = 23,
	Asphalt = 24,
	Asphalt2 = 25,
	SwampWater = 26,
	TiledFloor2Green = 27,
	TiledFloor2Yellow = 28,
	RoadSeamlessTiles = 29,
	Stable = 30,
	StableWater = 31,
	StableDark = 32,
	ConcreteStable = 33,
	DeepDirt = 34,
	DeepRoad = 35,
	// special TODO: completely remove WallH and WallV because walls now have new structure
	WallH = 100,
	WallV = 101,
}

export const tileTypeNames = [
	'none', 'dirt', 'grass', 'water', 'wood', 'ice', 'snow-on-ice', 'null', 'null', 'null',
	'stone', 'stone-2', 'elevated-dirt', 'grate', 'road', 'concrete', 'sewer-water', 'rustic-wood', 'elevated-rustic-wood', 'grass2',
	'tiledfloorWhite', 'tiledfloorRed', 'tiledfloorBlue', 'tiledfloorBlack', 'asphalt', 'asphalt2', 'swamp-water', 'tiled2-green',
	'tiled2-yellow', 'seamlessroad', 'stable', 'stable-water', 'stable-dark', 'concrete-stable', 'deep-dirt', 'deep-road',
];

export interface PlaceableTiles {
	type: number;
	name: string;
}

export const houseTiles: PlaceableTiles[] = [
	{ type: TileType.Dirt, name: 'Dirt' },
	{ type: TileType.Grass2, name: 'Darker dirt' },
	{ type: TileType.DeepDirt, name: 'Deep dirt'},
	{ type: TileType.Stable, name: 'Stable' },
	{ type: TileType.Wood, name: 'Wood' },
	{ type: TileType.SaloonWood, name: 'Rustic wood' },
	{ type: TileType.Grass, name: 'Grass' },
	{ type: TileType.Water, name: 'Water' },
	{ type: TileType.Ice, name: 'Ice' },
	{ type: TileType.Stone, name: 'Stone' },
	{ type: TileType.Stone2, name: 'Brick' },
	{ type: TileType.Grate, name: 'Grate' },
	{ type: TileType.Road, name: 'Road' },
	//{ type: TileType.DeepRoad, name: 'Deep road'},
	{ type: TileType.Concrete, name: 'Concrete' },
	{ type: TileType.Asphalt, name: 'Asphalt' },
	{ type: TileType.TiledFloorRed, name: 'Red tiles' },
	{ type: TileType.TiledFloorBlue, name: 'Blue tiles' },
	{ type: TileType.TiledFloor, name: 'White tiles' },
	{ type: TileType.TiledFloorBlack, name: 'Black tiles' },
];

export const editorTiles: PlaceableTiles[] = [
	{ type: TileType.Dirt, name: 'Dirt tiles' },
	{ type: TileType.Grass2, name: 'Darker dirt tiles' },
	{ type: TileType.DeepDirt, name: 'Deep dirt tiles'},
	{ type: TileType.Grass, name: 'Grass tiles' },
	{ type: TileType.Water, name: 'Water tiles' },
	{ type: TileType.Wood, name: 'Wood tiles' },
	{ type: TileType.Ice, name: 'Ice tiles' },
	{ type: TileType.SnowOnIce, name: 'SnowOnIce tiles' },
	//{ type: TileType.WalkableWater, name: 'WalkableWater tiles' },
	//{ type: TileType.Boat, name: 'Boat tiles' },
	//{ type: TileType.WalkableIce, name: 'WalkableIce tiles' },
	{ type: TileType.Stone, name: 'Stone tiles' },
	{ type: TileType.Stone2, name: 'Stone2 tiles' },
	{ type: TileType.ElevatedDirt, name: 'ElevatedDirt tiles' },
	{ type: TileType.Grate, name: 'Grate tiles' },
	{ type: TileType.Road, name: 'Road tiles' },
	{ type: TileType.DeepRoad, name: 'Deep Road tiles'},
	{ type: TileType.Concrete, name: 'Concrete tiles' },
	{ type: TileType.SewerWater, name: 'SewerWater tiles' },
	{ type: TileType.SaloonWood, name: 'SaloonWood tiles' },
	{ type: TileType.ElevatedSaloonWood, name: 'ElevatedSaloonWood tiles' },
	{ type: TileType.TiledFloor, name: 'TiledFloor tiles' },
	{ type: TileType.TiledFloorRed, name: 'TiledFloorRed tiles' },
	{ type: TileType.TiledFloorBlue, name: 'TiledFloorBlue tiles' },
	{ type: TileType.TiledFloorBlack, name: 'TiledFloorBlack tiles' },
	{ type: TileType.Asphalt, name: 'Asphalt tiles' },
	{ type: TileType.Asphalt2, name: 'Asphalt2 tiles' },
	{ type: TileType.StableWater, name: 'StableWater tiles' },
	{ type: TileType.StableDark, name: 'Stable dark tiles' },
	{ type: TileType.ConcreteStable, name: 'Concrete stable tiles' },
];

export interface PlaceableWalls {
	type: number;
	name: string;
}

export const editableWallsHouse: PlaceableWalls[] = [
	{ type: WallType.Wood, name: 'Wood', },
	// { type: WallType.Metal, name: 'Metal' }, // unfinished
	{ type: WallType.Saloon, name: 'Saloon' },
	{ type: WallType.Stone, name: 'Stone' },
	{ type: WallType.Interior, name: 'Plain' },
	{ type: WallType.Interior2, name: 'Plain and red' },
	{ type: WallType.Interior3, name: 'Plain and tiled' },
	{ type: WallType.Woodboard, name: 'Wood (dark)' },
	{ type: WallType.Woodboard2, name: 'Wood (light)' },
	{ type: WallType.Stable, name: 'Stable' },
	{ type: WallType.Shelter, name: 'Shelter' },
];


export function canWalk(tile: TileType): boolean {
	return tile !== TileType.None;
}

export function isValidTile(tile: TileType): boolean {
	return tile === TileType.Dirt || tile === TileType.Grass;
}

export function isValidModTile(tile: TileType): boolean {
	return tile >= TileType.None && tile < TileType.WallH;
}

export interface MapInfo {
	type: MapType;
	flags: MapFlags;
	regionsX: number;
	regionsY: number;
	defaultTile: TileType;
	tileChangeRange: number;
	editableArea?: Rect;
	minimap: MinimapDetails;
}

export interface MinimapPoint {
	name?: string;
	type: MapPoint;
	x: number;
	y: number;
}

export interface MinimapDetails {
	name: string;
	enforcePoint?: Point | undefined;
	regionsX: number;
	regionsY: number;
	points?: MinimapPoint[]
}

export interface MinimapDetailsServer {
	details: MinimapDetails,
	reGen: (x: number | undefined, y: number | undefined, holiday: Holiday) => MinimapDetailsServer;
}

export interface WorldMap extends IMap<Region | undefined> {
	type: MapType;
	flags: MapFlags;
	tileTime: number;
	__entities: Entity[];
	__entitiesDrawable: Entity[];
	__entitiesWithNames: Entity[];
	__entitiesWithAlwaysVisibleTags: Entity[];
	__entitiesWithChat: Entity[];
	__entitiesMoving: Entity[];
	__entitiesTriggers: Entity[];
	__entitiesLight: Entity[];
	__entitiesLightSprite: Entity[];
	__entitiesWithHealth: Entity[];
	__entitiesById: Map<number, Entity>;
	__poniesToDecode: Pony[];
	width: number;
	height: number;
	regionsX: number;
	regionsY: number;
	defaultTile: TileType;
	__regions: (Region | undefined)[];
	minRegionX: number;
	minRegionY: number;
	maxRegionX: number;
	maxRegionY: number;
	state: MapState;
	tileChangeRange: number;
	minimap: MinimapDetails;
	editableArea?: Rect;
}

export interface Path {
	wasModified: boolean;
	name: string;
	x: number;
	y: number;
}

export interface TileSet {
	sprites: Sprite[];
	palette: Palette;
}

export type TileSets = TileSet[];

export const enum PartyFlags {
	None = 0,
	Leader = 1,
	Pending = 2,
	Offline = 4,
}

export interface PartyMember {
	id: number;
	pony: Pony | undefined;
	self: boolean;
	leader: boolean;
	pending: boolean;
	offline: boolean;

	kills: number;
	deaths: number;
}

export interface PartyInfo {
	leaderId: number;
	pvp: boolean;
	members: PartyMember[];
}

export interface ChatMessage {
	id: number;
	crc: number | undefined;
	name: string;
	message: string;
	type: MessageType;
	isFromFriend: boolean;
	timestamp: Date;
	isBroadcast?: boolean;
}

export interface CommonButtonAction {
	title?: LocaleIndex |string;
}

export interface ExpressionButtonAction {
	type: 'expression';
	expression: Expression | undefined;
	title?: LocaleIndex |string;
}

export interface CommandButtonAction {
	type: 'command';
	title: LocaleIndex |string;
	icon: string;
	command: string;
}

export interface ActionButtonAction {
	type: 'action';
	title: LocaleIndex | string;
	action: string;
	sendAction: Action;
	key?: number;
}

export interface HouseButtonAction {
	type: 'house';
	title: LocaleIndex |string;
	action: string;
	sendAction: Action;
}

export interface ItemButtonAction {
	type: 'item';
	id: string;
	icon?: DrawableInstructions;
	count?: number;
	title?: LocaleIndex | string;
}

export interface DrawableInstructions {
	sprite?: PaletteRenderable;
	spriteAnimated?: AnimatedRenderable;
	palletIndex?: number;
	offset?: {
		x?: number,
		y?: number,
	};
	light?: {
		color: number;
		dx: number;
		dy: number;
		w: number;
		h: number;
	}
	lightSprite?: {
		sprite: Sprite;
		color: number;
		dx: number;
		dy: number;
	}
}

export interface InventoryItemServer extends InventoryItem {
	entityMethod?: CreateEntityMethod;
	holdableType?: number[];
	canDropOnPublicMap: boolean;
}

export const enum InvAction {
	None = 0,
	Hold,
	Drop,
	Gun,
	//Heal,
	//Quest,
	//IDK,
}

export interface EntityButtonAction {
	type: 'entity';
	entity: string | number;
	title?: string;
}
export interface ToyButtonAction {
	type: 'toy';
	index: number;
	name: string;
}

export type ButtonAction = CommonButtonAction &
	(ExpressionButtonAction | CommandButtonAction | ActionButtonAction | HouseButtonAction | ItemButtonAction | EntityButtonAction | ToyButtonAction);

export interface ActionDrag {
	x: number;
	y: number;
	done: boolean;
	rightClick: boolean;
	wasRightClick: boolean;
}

export interface ButtonActionSlot {
	action: ButtonAction | undefined;
}

export interface CreateInventoryItem<T = undefined> extends InvItemDes {
	(quantity: number, damaged?: number): InventoryItem<T>;
}

export interface InvItemDes {
	id: string;
	description?: LocaleIndex;
	invAction: InvAction;
	hash: number;
	flags?: InventoryItemFlags;
	maxQuantity?: number;
	holdableType?: number[];
	maxDurability?: number;
	displayedName?: number;
	icon?: DrawableInstructions;
	additionalData?: InventoryAdditionalData;
}

export interface InventoryItem<T = any> {
	id: string;
	quantity: number;
	damage?: number;
	data?: T;
}

export enum InventoryItemFlags {
	None = 0,
	CannotDropOnPublicMap = 1,
	CannotDropOnPrivateMap = 2,
	ForbidSelling = 4,
}

export enum InventoryAdditionalData {
	None = 0,
	WeaponData = 1,
}


export const enum Action {
	None = 0,
	Boop,
	TurnHead,
	Yawn,
	Laugh,
	Sneeze,
	Sit,
	Lie,
	Fly,
	UnhideAllHiddenPlayers,
	Stand,
	SwapCharacter,
	HoldPoof,
	PresentPoof,
	ConfettiShoot,
	ThrowItem,
	Sleep,
	Drop,
	Remove,
	DropToy,
	Blush,
	Cry,
	Tears,
	Love,
	CancelSupporterInvite,
	Info,
	KeepAlive,
	RemoveFriend,
	FriendsCRC,
	RequestEntityInfo,
	ACL,
	Magic,
	Kiss,
	RemoveEntity,
	PlaceEntity,
	PlaceFireEntity,
	SwitchTool,
	SwitchToolRev,
	SwitchToPlaceTool,
	SwitchToColorEntitiesTool,
	SwitchToMoveEntitiesTool,
	SwitchToCloneEntitiesTool,
	SwitchToRemoveEntitiesTool,
	SwitchToChangeWallsTool,
	SwitchToTileTool,
	Excite,
	Nod,
	ToggleTallWalls,
	Shoot,
	MeleeAttack,
	OpenWings,

	HoldTool,
	MoveEntity,
	MoneyUpdate,
	Freeze,
	SupportUpdate,
	KickReason,

	PartyLeave,
	PartyPvp,
	PartyResetScore,
	HoldUpdate,
	GunHoldUpdate,
}
export enum HistoryActionResult {
	Fail,
	Success,
	Cooled,
}

export const enum InfoFlags {
	None = 0,
	Incognito = 1,
	SupportsWASM = 2,
	SupportsLetAndConst = 4,
}

export function isExpressionAction(action: Action) {
	return action === Action.Yawn || action === Action.Laugh || action === Action.Sneeze || action === Action.Excite || action === Action.Nod;
}

export interface EditorPlaceAction {
	type: 'place';
	entity: string;
	x: number;
	y: number;
}

export interface EditorMoveAction {
	type: 'move';
	entities: { id: number; x: number; y: number; z: number }[];
}


export interface EditorRemoveAction {
	type: 'remove';
	entities: number[];
}

export interface EditorListEntities {
	type: 'list',
	screen: boolean,
}

export interface EditorOtherAction {
	type: 'undo' | 'clear';
}

export interface EditorTileAction {
	type: 'tile';
	x: number;
	y: number;
	tile: TileType;
	size: number;
}

export interface EditorCloneAction {
	type: 'clone';
	x: number;
	y: number;
	typeNumber: number;
	props: any;
}

export interface EditorEntityFlagAction {
	type: 'flags';
	id: number;
	flags: EntityFlags;
}

export interface EditorEntityStateAction {
	type: 'state';
	id: number;
	state: EntityState;
}


export interface EditorPartyAction {
	type: 'party';
}

export type EditorAction =
	EditorListEntities |
	EditorPlaceAction |
	EditorMoveAction |
	EditorRemoveAction |
	EditorOtherAction |
	EditorTileAction |
	EditorCloneAction |
	EditorPartyAction |
	EditorEntityStateAction |
	EditorEntityFlagAction;

export const enum SelectFlags {
	None = 0,
	FetchEx = 1,
	FetchInfo = 2,
}

export interface IServerActions {
	ping(): Promise<void>;
	say(entityId: number, text: string, type: ChatType): void;
	select(entityId: number, flags: SelectFlags): void;
	interact(entityId: number, shift: boolean): void;
	use(): void;
	action(action: Action): void;
	actionParam(action: Action, param: any): void;
	actionParam2(action: Action, param: any): void;
	actionParam3(action: Action, param: any): void;
	shoot(mouth: boolean, firingMode: FiringMode, value: boolean): Promise<boolean>;
	reload(mouth: boolean): Promise<boolean>;
	undoRedo(isRedo: boolean): void;
	replaceEntity(entityId: number, type: number, flags: ServerFlags): void;
	inventoryItemUse(inventoryItemPos: number): void;
	inventoryItemRemove(inventoryItemPos: number, amount: number, drop: boolean): Promise<boolean>;
	inventoryItemMove(moveItemIndex: number, toMoveItemIndex: number, amount: number): void;
	getInvites(): Promise<SupporterInvite[]>;
	expression(expression: number): void;
	playerAction(entityId: number, action: PlayerAction, param: any): void;
	otherAction(entityId: number, action: ModAction, param: number, param2: number, reason: string): Promise<void>;
	setNote(entityId: number, text: string): Promise<void>;
	setAlert(entityId: number, message: string, expiresIn: number): Promise<void>;
	saveSettings(settings: AccountSettings): void;
	changeWayPoints(): Promise<Point[][]>;
	acceptNotification(id: number): void;
	rejectNotification(id: number): void;
	getPonies(ids: number[]): void;
	loaded(): void;
	fixedPosition(): void;
	updateCamera(x: number, y: number, w: number, h: number): void;
	move(a: number, b: number, c: number, d: number, e: number): void;
	changeTile(x: number, y: number, type: TileType): void;
	changeTileRegion(startX: number, startY: number, numX: number, numY: number, type: TileType): void;
	setWall(x: number, y: number, isXAxis: boolean, type: WallType): void;
	setWalls(startX: number, startY: number, endX: number, endY: number, type: WallType): void;
	leave(): void;
	editorAction(action: EditorAction): void;
	interactInterface(type: IntractableInterfaceType, intractableId: number, id: number, dataBuffer?: Uint8Array): Promise<void>;
	respawn(): Promise<boolean>;
	getEditorEntityData<T>(id: number): Promise<T | undefined>;
	setEditorEntityData<T>(id: number, obj: T): Promise<T | undefined>;
	acquireAdditionalInfo<T>(obj: QueryObject): Promise<T>;
}

export interface QueryObject {
	type: string;
	param?: any[];
}

// Pony

export interface PonyObject {
	id: string;
	name: string;
	info: string;
	tag?: string;
	site?: string;
	desc?: string;
	states?: {
		[state: string]: PonyObjectState;
	}
	lastUsed?: string;
	creator?: string;
	__ponyInfo?: PonyInfo;
	hideSupport?: boolean;
	respawnAtSpawn?: boolean;
}

export interface PonyObjectState {
	hold: number;
}

export interface SpriteSetBase {
	type?: number;
	pattern?: number;
}

export interface SpriteSet<T> extends SpriteSetBase {
	fills?: (T | undefined)[];
	outlines?: (T | undefined)[];
	lockFills?: boolean[];
	lockOutlines?: boolean[];
}

export interface PonyInfoBase<T, SET> {
	head: SET | undefined;
	extraFaceMarkings: SET | undefined;
	nose: SET | undefined;
	ears: SET | undefined;
	horn: SET | undefined;
	wings: SET | undefined;
	frontHooves: SET | undefined;
	frontHoovesRight: SET | undefined;
	unlockFrontHooves: boolean | undefined;
	backHooves: SET | undefined;

	mane: SET | undefined;
	backMane: SET | undefined;
	tail: SET | undefined;
	facialHair: SET | undefined;
	masks: SET | undefined;

	headAccessory: SET | undefined;
	earAccessory: SET | undefined;
	faceAccessory: SET | undefined;
	neckAccessory: SET | undefined;
	frontLegAccessory: SET | undefined;
	backLegAccessory: SET | undefined;
	frontLegExtraAccessory: SET | undefined;
	frontLegArmorAccessory: SET | undefined;
	bottomFrontLegArmorAccessory: SET | undefined;
	frontLegAccessoryRight: SET | undefined;
	backLegAccessoryRight: SET | undefined;
	backLegArmorAccessoryRight: SET | undefined;
	bottomBackLegArmorAccessoryRight: SET | undefined;
	backLegArmorAccessory: SET | undefined;
	bottomBackLegArmorAccessory: SET | undefined;
	frontLegExtraAccessoryRight: SET | undefined;
	frontLegArmorAccessoryRight: SET | undefined;
	bottomFrontLegArmorAccessoryRight: SET | undefined;
	lockBackLegAccessory: boolean | undefined;
	unlockFrontLegAccessory: boolean | undefined;
	unlockBackLegAccessory: boolean | undefined;
	unlockFrontLegExtraAccessory: boolean | undefined;
	unlockFrontLegArmorAccessory: boolean | undefined;
	unlockBottomFrontLegArmorAccessory: boolean | undefined;
	unlockBackLegArmorAccessory: boolean | undefined;
	unlockBottomBackLegArmorAccessory: boolean | undefined;
	backAccessory: SET | undefined;
	waistAccessory: SET | undefined;

	matchWaistAccessories: boolean | undefined;
	waistAccessoryRight: SET | undefined;

	waistBattleAccessory: SET | undefined;
	waistGunAccessory: SET | undefined;
	chestAccessory: SET | undefined;
	sleeveAccessory: SET | undefined;
	sleeveAccessoryRight: SET | undefined;
	backLegSleeves: SET | undefined;
	extraAccessory: SET | undefined;
	bodyExtras: SET | undefined;

	coatFill: T | undefined;
	coatOutline: T | undefined;
	lockCoatOutline: boolean | undefined;

	eyelashes: number | undefined;
	eyeColorLeft: T | undefined;
	eyeColorRight: T | undefined;
	eyeWhitesLeft: T | undefined;
	eyeWhites: T | undefined;
	eyeOpennessLeft: number | undefined;
	eyeOpennessRight: number | undefined;
	eyeshadow: boolean | undefined;
	eyeshadowColor: T | undefined;
	lockEyes: boolean | undefined;
	lockEyeColor: boolean | undefined;
	unlockEyeWhites: boolean | undefined;
	unlockEyelashColor: boolean | undefined;
	eyelashColor: T | undefined;
	eyelashColorLeft: T | undefined;
	faceAccAboveMask: boolean | undefined;
	hasExtraFaceMarkings: boolean | undefined;
	showEarsWithHat: boolean | undefined;

	fangs: number | undefined;
	muzzle: number | undefined;
	freckles: number | undefined; // TODO: remove
	frecklesColor: T | undefined; // TODO: remove
	magicColor: T | undefined;

	cm: T[] | undefined;
	cmFlip: boolean | undefined;

	customOutlines: boolean | undefined;
	freeOutlines: boolean | undefined;
	darkenLockedOutlines: boolean | undefined;

	separateEars: boolean | undefined;
	separateWings: boolean | undefined;

	unlockSleeves: boolean | undefined;
	matchFrontLegsPatterns: boolean | undefined;
	sameLegPatterns: boolean | undefined;
	matchBackLegsPatterns: boolean | undefined;
	melaninHemoglobinBlend: T | undefined;
	unlockBackHooves: boolean | undefined,
	unlockMelaninHemoglobinBlend: boolean | undefined,
	frontLegRight: SET | undefined;
	backLegRight: SET | undefined;
	backHoovesRight: SET | undefined;
	
	rightAuricularRegion: SET | undefined;
	rightAlarAppendage: SET | undefined;
	posteriorLocomotorAppendages: SET | undefined;
	anteriorLocomotorAppendages: SET | undefined;
	primaryTorsoRegion: SET | undefined;
}

export interface PaletteSpriteSet extends SpriteSetBase {
	type: number;
	pattern: number;
	palette: Palette;
	extraPalette?: Palette;
}

export interface PalettePonyInfo extends PonyInfoBase<Palette, PaletteSpriteSet> {
	coatPalette: Palette;
	eyePaletteLeft: Palette;
	eyePalette: Palette;
	cmPalette?: Palette;
	defaultPalette: Palette;
	waterPalette: Palette;
	// faceAccessoryExtraPalette: Palette | undefined;
	primaryTorsoRegion: PaletteSpriteSet | undefined;
	magicColorValue: number;
}

export interface PonyInfo extends PonyInfoBase<string, SpriteSet<string>> {
}

export interface PonyInfoNumber extends PonyInfoBase<number, SpriteSet<number>> {
}

export interface ColorExtra {
	color: Sprite;
	colors?: number;
	extra?: Sprite;
	palettes?: Uint32Array[];
	title?: string;
	label?: string;
	timestamp?: any;
	colorMany?: Sprite[];
}

export interface TileSprites {
	sprites: Sprite[];
	palettes: Uint32Array[];
}

export interface ColorShadow {
	color: Sprite;
	shadow: Sprite;
	palettes?: Uint32Array[];
}

export interface Shadow {
	shadow: Sprite;
}

export type ColorExtraSet = (ColorExtra | undefined)[] | undefined;
export type ColorExtraSets = ColorExtraSet[] | undefined;

export interface BodyAnimationFrame {
	body: number;
	head: number;
	wing: number;
	tail: number;

	frontLeg: number;
	frontFarLeg: number;
	backLeg: number;
	backFarLeg: number;

	bodyX: number;
	bodyY: number;
	headX: number;
	headY: number;
	frontLegX: number;
	frontLegY: number;
	frontFarLegX: number;
	frontFarLegY: number;
	backLegX: number;
	backLegY: number;
	backFarLegX: number;
	backFarLegY: number;
}

export interface BodyShadow {
	frame: number;
	offset: number;
}

export interface BodyAnimation {
	name: string;
	loop: boolean;
	fps: number;
	frames: BodyAnimationFrame[];
	shadow?: BodyShadow[];
	disableHeadTurnFrames: number;
}

export interface HeadAnimationFrame {
	headX: number;
	headY: number;
	left: Eye;
	right: Eye;
	mouth: Muzzle;
}

export const enum HeadAnimationProperties {
	None = 0,
	DontIncreaseEyeOpenness = 1,
	DontDecreaseMouthOpenness = 2,
	DontChangeMouth = 4
}

export interface HeadAnimation {
	name: string;
	loop: boolean;
	fps: number;
	properties: HeadAnimationProperties;
	frames: HeadAnimationFrame[];
}

export const enum PonyStateFlags {
	None = 0,
	CurlTail = 1,
	FaceForward = 2,
}

export interface EntityEffectLifetime {
	entity: Entity;
	lifetime: number;
}

export interface EntityEffect {
	hash: number;
	effects: EntityEffectLifetime[];
}

export const enum NoDraw {
	None = 0x0,
	Front = 0x1,
	Front2 = 0x2,
	BehindLeg = 0x4,
	BehindBody = 0x8,
	Behind = 0x10,
	Body = 0x20,
	BodyOnly = 0x40,
	FarEar = 0x80,
	CloseEar = 0x100,
	FaceAccessory1 = 0x200,
	FaceAccessory2 = 0x400,
	TopMane = 0x800,
	FrontMane = 0x1000,
	Nose = 0x2000,
	Head = 0x4000,
	Eyes = 0x8000,
	BackAccessory = 0x10000,
	BackLeg = 0x20000,
	BackFarLeg = 0x40000,
	FrontLeg = 0x80000,
	FrontFarLeg = 0x100000,
	FarSleeves = 0x200000,
	CloseSleeves = 0x400000,
	FarEarShade = 0x800000,
	Ears = NoDraw.FarEar | NoDraw.CloseEar,
	WholeHead = NoDraw.Head | NoDraw.Nose | NoDraw.Ears,
	FarLegs = NoDraw.BackFarLeg | NoDraw.FrontFarLeg,
	CloseLegs = NoDraw.BackLeg | NoDraw.FrontLeg,
	AllLegs = NoDraw.FarLegs | NoDraw.CloseLegs,
	Sleeves = NoDraw.FarSleeves | NoDraw.CloseSleeves,
}

export interface DrawPonyOptions {
	flipped: boolean;
	selected: boolean;
	shadow: boolean;
	extra: boolean;
	toy: number;
	gun: number;
	swimming: SwimType;
	bounce: boolean;
	shadowColor: number;
	noEars: boolean;
	gameTime: number;
	size?: number;

	// sheet generation switches
	no: NoDraw;
	useAllHooves: boolean;
}
export enum SwimType {
	None,
	Normal,
	Radioactive,
	Sewer,
	Swamp,
}


// other

export interface OAuthProvider {
	id: string;
	name: string;
	color: string;
	url?: string;
	disabled?: boolean;
	connectOnly?: boolean;
	faIcon?: any;
}

export interface Profile {
	id: string;
	provider: string;
	emails: string[];
	name: string | undefined;
	username: string | undefined;
	url: string | undefined;
	createdAt: Date | undefined;
	suspended: boolean | undefined;
}

export interface GameStatus {
	version: string;
	update?: boolean;
	servers: (ServerInfo | ServerInfoShort)[];
}

export interface ServerInfoShort {
	id: string;
	offline: boolean;
	online: number;
}

export interface ServerInfo extends ServerInfoShort {
	name: string;
	path: string;
	desc: string;
	host?: string;
	flag?: string;
	alert?: string;
	dead: boolean;
	filter: boolean;
	require?: string;
	flags?: ServerFeatureFlags;
	countryFlags?: string[];
}

// expression

export const enum Muzzle {
	Smile = 0,
	Frown = 1,
	Neutral = 2,
	Scrunch = 3, //
	Blep = 4,
	SmileOpen = 5,
	Flat = 6,
	Concerned = 7,
	ConcernedOpen = 8,
	SmileOpen2 = 9,
	FrownOpen = 10,
	NeutralOpen2 = 11,
	ConcernedOpen2 = 12,
	Kiss = 13,
	SmileOpen3 = 14,
	NeutralOpen3 = 15,
	ConcernedOpen3 = 16,
	Kiss2 = 17,
	SmileTeeth = 18,
	FrownTeeth = 19,
	NeutralTeeth = 20,
	ConcernedTeeth = 21,
	SmilePant = 22,
	NeutralPant = 23,
	Oh = 24,
	FlatBlep = 25,
	// max: 31
}

export function getMuzzleOpenness(muzzle: Muzzle) {
	switch (muzzle) {
		case Muzzle.Smile:
		case Muzzle.Frown:
		case Muzzle.Neutral:
		case Muzzle.Scrunch:
		case Muzzle.Blep:
		case Muzzle.Flat:
		case Muzzle.Concerned:
		case Muzzle.Kiss:
		case Muzzle.Kiss2:
		case Muzzle.FlatBlep:
			return 0;
		case Muzzle.SmileOpen:
		case Muzzle.ConcernedOpen:
		case Muzzle.FrownOpen:
		case Muzzle.NeutralOpen2:
		case Muzzle.SmileTeeth:
		case Muzzle.FrownTeeth:
		case Muzzle.NeutralTeeth:
		case Muzzle.ConcernedTeeth:
		case Muzzle.Oh:
			return 1;
		case Muzzle.SmileOpen2:
			return 2;
		case Muzzle.ConcernedOpen2:
		case Muzzle.SmileOpen3:
		case Muzzle.NeutralOpen3:
		case Muzzle.SmilePant:
		case Muzzle.NeutralPant:
			return 3;
		case Muzzle.ConcernedOpen3:
			return 4;
		default:
			console.error('unregistered muzzle in getMuzzleOpenness');
			return 0;
	}
}

export function getClosedMouth(muzzle: Muzzle) {
	switch (muzzle) {
		case Muzzle.Smile: //0
		case Muzzle.Scrunch: //3
		case Muzzle.Blep: //4
		case Muzzle.SmileOpen: //5
		case Muzzle.SmileTeeth: //18
		case Muzzle.SmileOpen2: //9
		case Muzzle.SmileOpen3: //14
		case Muzzle.SmilePant: //22
			return 0;
		//neutrals
		case Muzzle.Frown: //1
		case Muzzle.Neutral: //2
		case Muzzle.FrownOpen: //10
		case Muzzle.NeutralOpen2: //11
		case Muzzle.Oh: //24
		case Muzzle.NeutralOpen3: //15
		case Muzzle.NeutralPant: //23
			return 2;
		case Muzzle.Flat: //6
		case Muzzle.FlatBlep: //25
			return 6;
		case Muzzle.Concerned: //7
		case Muzzle.ConcernedOpen: //8
		case Muzzle.ConcernedTeeth: //21
		case Muzzle.ConcernedOpen2: //12
		case Muzzle.ConcernedOpen3: //16
		case Muzzle.FrownTeeth: //19
		case Muzzle.NeutralTeeth: //20
			return 7;
		case Muzzle.Kiss: //13
			return 13;
		case Muzzle.Kiss2: //17
			return 17;
		default:
			DEVELOPMENT && console.error(`Missing closed muzzle ${muzzle} (getClosedMouth)`);
			return Muzzle.Neutral;
	}
}

export const enum Eye {
	None = 0,
	Neutral = 1,
	Neutral2 = 2,
	Neutral3 = 3,
	Neutral4 = 4,
	Neutral5 = 5,
	Closed = 6,
	Frown = 7,
	Frown2 = 8,
	Frown3 = 9,
	Frown4 = 10,
	Lines = 11,
	ClosedHappy3 = 12,
	ClosedHappy2 = 13,
	ClosedHappy = 14,
	Sad = 15,
	Sad2 = 16,
	Sad3 = 17,
	Sad4 = 18,
	Angry = 19,
	Angry2 = 20,
	Peaceful = 21,
	Peaceful2 = 22,
	X = 23,
	X2 = 24,
	// max: 31
}

export function getEyeOpenness(eye: Eye) {
	switch (eye) {
		case Eye.None:
		case Eye.Closed:
		case Eye.ClosedHappy:
		case Eye.ClosedHappy2:
		case Eye.ClosedHappy3:
		case Eye.Lines:
		case Eye.Peaceful:
		case Eye.Peaceful2:
		case Eye.X:
		case Eye.X2:
			return 0;
		case Eye.Neutral5:
		case Eye.Frown4:
			return 1;
		case Eye.Neutral4:
		case Eye.Frown3:
		case Eye.Sad4:
			return 2;
		case Eye.Neutral3:
		case Eye.Frown2:
		case Eye.Sad3:
		case Eye.Angry2:
			return 3;
		case Eye.Neutral2:
		case Eye.Sad2:
		case Eye.Angry:
		case Eye.Frown:
			return 4;
		case Eye.Neutral:
		case Eye.Sad:
			return 5;
		default:
			console.error('unregistered eye in getEyeOpenness');
			return 5;
	}
}

export const enum Iris {
	Forward = 0,
	Up = 1,
	Left = 2,
	Right = 3,
	UpLeft = 4,
	UpRight = 5,
	Shocked = 6,
	Down = 7,
	// max: 15
	COUNT,
}

export const enum ExpressionExtra {
	None = 0,
	Blush = 1,
	Zzz = 2,
	Cry = 4, // overrides tears
	Tears = 8,
	Hearts = 16,
	Drunk = 32,
	//max: 63
}

export interface Expression {
	left: Eye;
	leftIris: Iris;
	right: Eye;
	rightIris: Iris;
	muzzle: Muzzle;
	extra: ExpressionExtra;
}

export interface SupporterInvite {
	id: string;
	active: boolean;
	name: string;
	info: string;
}

export interface Subscription {
	unsubscribe(): void;
}

export enum Engine {
	Default,
	LayeredTiles,
	Whiteness,
	NewLighting,
	Total,
}

export interface DrawOptions {
	gameTime: number;
	lightColor: number;
	shadowColor: number;
	__drawHidden: boolean;
	__debug: DebugFlags;
	engine: Engine;
	season: Season;
	holiday: Holiday;
	useDepthBuffer: boolean;
	variant: Variant;
	ghosting?: number;
	renderItems: boolean;
	error: (message: string) => void;
}

export const defaultDrawOptions: DrawOptions = {
	gameTime: 0,
	lightColor: WHITE,
	shadowColor: SHADOW_COLOR,
	__drawHidden: false,
	__debug: {},
	engine: Engine.Default,
	season: Season.Summer,
	holiday: Holiday.None,
	useDepthBuffer: true,
	variant: Variant.Normal,
	renderItems: true,
	error: () => { },
};

export interface PonyEntityOptions {
	hold?: number;
	extra?: boolean;
}

export interface OwnableEntity {
	ownershipCRC?: number;
}

export interface SpiderEntityOptions {
	height: number;
	time: number;
}

export interface SignEntityOptions {
	sign: {
		r?: number;
		n?: number[];
		w?: number[];
		s?: number[];
		e?: number[];
	};
}

export interface EntityDescriptor {
	type: number;
	typeName: string;
	create: CreateEntity;
}

export interface Flying {
	start: Point;
	end: Point;
}

export interface ItemsOptions {
	items: InventoryItem[];
	flying?: Flying;
}

export interface EntityOpts {
	editable?: boolean;
	nameVisible?: boolean;
}

export interface OverrideBounds {
	overrideBounds?: EntityBounds;
}

export interface GenericEntityOptions {
	flipped?: boolean;
}

export type EntityOptions = PonyEntityOptions | SpiderEntityOptions |
	SignEntityOptions | ItemsOptions | GenericEntityOptions | {};
export type EntityOrPonyOptions = Partial<PonyOptions> & Partial<NPCOptions> &
	EntityOptions & EntityOptions & OwnableEntity & EntityOpts & OverrideBounds;

export interface EntityWorldState {
	season: Season;
	holiday: Holiday;
}

export const defaultWorldState = {
	season: Season.Summer,
	holiday: Holiday.None,
};

export type CreateEntity = (base: Entity, options: EntityOptions, worldState: EntityWorldState) => Entity;
export type MixinEntity = (base: Entity, options: EntityOptions, worldState: EntityWorldState) => void;


export interface CreateEntityMethod {
	type: number;
	typeName: string;
	(x: number, y: number, options?: EntityOptions): Entity;
}

export interface IMap<TRegion> {
	width: number;
	height: number;
	regionsX: number;
	regionsY: number;
	__regions: TRegion[];
}

export interface FontPalettes {
	emoji: Palette;
	white: Palette;
	supporter1: Palette;
	supporter2: Palette;
	supporter3: Palette;
}

export interface CommonPalettes {
	defaultPalette: Palette;
	mainFont: FontPalettes;
	smallFont: FontPalettes;
}

export interface EngineInfo {
	name: string;
	engine: Engine;
}

export interface DebugFlags {
	showHelpers?: boolean;
	enableWeatherInDev?: boolean;
	showPalette?: boolean;
	showRegions?: boolean;
	showInfo?: boolean;
	engine?: number;
	debugCamera?: boolean;
	// entity helpers
	bounds?: boolean;
	collider?: boolean;
	id?: boolean;
	grayscale?: boolean;
	cover?: boolean;
	interact?: boolean;
	trigger?: boolean;
	showGraph?: boolean;
	showColliderMap?: boolean;
	showHeightmap?: boolean;
	showWalkableMap?: boolean;
	pathFinderGrid?: boolean;
	tileIndices?: boolean;
	gridLines?: boolean;
	tileGrid?: boolean;
	detailedInfo?: boolean;
	audioEngineInfo?: boolean;
}

export const enum UpdateFlags {
	None = 0,
	Position = 1,
	PositionZ = 2,
	Velocity = 4,
	State = 8,
	Expression = 16,
	Type = 32,
	Options = 64,
	Info = 128,
	Action = 256,
	Name = 512,
	NameBad = 1024,
	Health = 2048,
	PlayerState = 4096,
	SwitchRegion = 8192,
	// max 32768
}

export let counterNow: () => number;

if (typeof window !== 'undefined') {
	counterNow = performance.now;
} else {
	const hrtime = process.hrtime;
	const getNanoSeconds = () => {
		const hr = hrtime();
		return hr[0] * 1e9 + hr[1];
	};
	const nodeLoadTime = getNanoSeconds() - process.uptime() * 1e9;
	counterNow = () => (getNanoSeconds() - nodeLoadTime) / 1e6;
}
export interface WeatherHandler {
	update(delta: number, canDoTransition: boolean): void;
	remove?(): void;
	create?(): void;
	transition?: number;
}

export enum RoleState {
	None = 0,
	Op,
	Mod,
	Admin,
	SuperAdmin
}

export interface InventoryItemDB {
	id: number;
	quantity: number;
	damage?: number;
}

export interface LeftToggleSubscription {
	left: number;
	toggled: boolean;
}

export const enum SupporterLevel {
	None = 0,
	Supporter0 = 1,
	Supporter1 = 2,
	Supporter2 = 3,
	Supporter3 = 4,
}

export enum PlayerTradeType {
	Cancel,
	Price,
	Confirm,
	Inventory,
}

export interface PlayerTradePrice {
	type: 'price';
	value: number;
}

export interface PlayerTradeConfirmation {
	type: 'confirm';
	value: boolean;
	hash?: number; // hash to ensure player confirmed what they see
}

export interface PlayerTradeCancel {
	type: 'cancel';
}

export interface PlayerTradeInventoryPointers {
	type: 'inventory',
	value: ItemPointerSlot[]
}
export type PlayerTradeDeal = PlayerTradePrice | PlayerTradeConfirmation | PlayerTradeInventoryPointers | PlayerTradeCancel;

export interface TradeDeal {
	price: number;
	sell: boolean;
}

export interface PicableDeal {
	price: number;
	sell: boolean;
}

export type IntractableParam = TradeDeal | PlayerTradeDeal;

export enum AudioType {
	None,
	Static,
	Position,
	Entity,
	UI,
	Notification,
	Ambient,
	Music
}
export interface AudioPoint extends Point {
	distance: number;
}

export type Playable = keyof AudioFile['sprite'];
export type MusicSource = keyof AudioFile['music'];

export const enum AnimationPhase {
	Starting,
	Playing,
	Ending,
}

export interface SpriteAnimation {
	loop: boolean;
	start: number;
	middle: number;
	end: number;
	fps: number;
	palette: Uint32Array;
	frames: Sprite[];
	flipFrames?: Sprite[];
}

export interface AnimationPlayer {
	nextAnimation: SpriteAnimation | undefined;
	currentAnimation: SpriteAnimation | undefined;
	time: number;
	frame: number;
	phase: AnimationPhase;
	dirty: boolean;
	palette: Palette;
}

export interface AnimatedRenderable {
	frames: Sprite[];
	shadow?: Sprite;
	palette: Uint32Array;
}

export enum WeaponType{
	Melee = 1,
	Firearm
}

export interface WeaponDescriptionBase<WS extends WeaponSpeciationBase> {
	type: WeaponType;
	entityType: number;
	weaponDamage?: WeaponDamage;
	specifications: WS;
}

export interface WeaponDescriptionMelee extends WeaponDescriptionBase<WeaponSpeciationMelee> {
	type: WeaponType.Melee;
	specifications: WeaponSpeciationMelee;
	hitBox: {
		rect: Rect;
		anchor: Point;
	};
	swingEffect?: {
		entities: CreateEntityMethod[];
		offset: Point;
	}
}

export interface WeaponDescriptionFirearm extends WeaponDescriptionBase<WeaponSpeciationFirearm> {
	type: WeaponType.Melee;
	specifications: WeaponSpeciationFirearm;
	barrel: Point;
	muzzleFlash?: {
		entities: CreateEntityMethod[];
		offset: Point;
	}
}

export type WeaponDescription = WeaponDescriptionFirearm | WeaponDescriptionMelee;

export interface WeaponSpeciationFirearm extends WeaponSpeciationBase {
	accuracy: number;
}

export interface WeaponSpeciationMelee extends WeaponSpeciationBase {
	range: number;
}

export interface WeaponSpeciationBase {
	damage: number;
	rate: number;
}

export interface WeaponDamage {
	min?: number;
	max: number;
}

export interface DeathScreen {
	message: string;
}

export const enum MapFirearmUsage {
	Forbidden = 0,
	PartyOnly = 1,
	Allowed = 2,
}

export const enum FiringMode {
	Safe = 0,
	Automatic = 1,
	Burst = 2,
	SingleShot = 4,
	DoubleShot = 8,
	Laser = 16,
	Torch = 32,
	Melee = 64,
}

export const AUTOMATIC_MODES: FiringMode = FiringMode.Automatic | FiringMode.Burst | FiringMode.DoubleShot | FiringMode.Torch;

export interface WeaponData {
	magazine: number | null; // bullets
	mode: FiringMode; // firingMode
	damage: number; // damage
}

export type AdditionalHoldData = undefined | WeaponData;

export interface MuzzleFlash {
	entity: Entity;
	lastTime: number;
}

// Firearms (ported from guns2)
export interface FirearmWeaponDescriptions {
	[type: number]: FirearmWeaponDescription;
}

export interface WeaponBulletBase {
	entity: CreateEntityMethod[];
	lifeTime: number;
}
export interface WeaponBullet extends WeaponBulletBase {
	speed: number;
	offset?: Point;
}
export interface WeaponCasing extends WeaponBulletBase {
	offset: Point;
	trajectoryCircle?: Point;
}
export interface WeaponSound {
	fire?: Playable[];
	reload?: Playable[];
	modeSwitch?: Playable[];
	empty?: Playable[];
}
export interface MuzzleFlashDef {
	entities: CreateEntityMethod[];
	offset: Point;
}
export interface WeaponSpeciation {
	damage: number;
	force: number;
	fireRate: number;
	reloadTime: number;
	accuracy: number;
	magAmmo: number;
}
export interface FirearmWeaponDescription {
	type: number;
	magazine: CreateInventoryItem<undefined>;
	firingModes: FiringMode;
	specifications: WeaponSpeciation;
	barrel: Point;
	bullet: WeaponBullet;
	shootingGun?: number;
	casing?: WeaponCasing;
	muzzleFlash?: MuzzleFlashDef;
	weaponDamage?: WeaponDamage;
	sounds?: WeaponSound;
}
export interface ShootEntity {
	entity?: Entity;
	speed: number;
	time: number;
	lifeTime: number;
}
export interface ShootCasingEntity extends Omit<ShootEntity, 'speed'> {
	trajectory: Point[];
}
export interface Shoot {
	pony: Pony;
	casing?: ShootCasingEntity;
}
export interface Casing {
	trajectory: Point[];
	entity: Entity;
}

export interface HoldingGunState {
	holding: Entity | undefined;
	timeout: NodeJS.Timeout;
}

export const enum ShootType {
	None = 0,
	Mouth = 1,
	BattleSaddle,
}

export interface ShootDes {
	shootType: ShootType;
	newX: number;
	laserType: number;
	break: boolean;
	type: number;
}

export interface FirearmState {
	type: ShootType;
	reloading: boolean;
	rapidShooting: boolean;
}

export interface FirearmStateServer extends FirearmState {
	lastShot: number;
}

export interface BattleSaddleGun {
	type: number;
	name: string;
	entity: CreateEntityMethod;
	invItem?: CreateInventoryItem<WeaponData>;
}

export type LocaleIndex = number;
export type LocaleIndexOrString = LocaleIndex | string;

export interface WorldMapFileData {
	date: string;
	fileName: string;
	accountName: string;
	mapName: string;
}

export enum MapPoint {
	Stable,
	Saloon,
	PartyHouse,
	PartyIsland,
	Spawn,
	Docks,
	GraveyardSaloon,
	GraveyardPark,
	Park,
	Jail,
	Nitro,
	Caps,
	Camp,
	Sewers,
	HouseInterior, //one of the random wasteland enterable houses
	MilitaryBase,
	Raiders,
	Ghouls,
	Bridge,
	Farm,
	ElectroStation,
	TrainStation,
	Special,
	Motel
}

export interface TimestampData<T> {
	date: string;
	data: T;
}

export type PrimitiveValues = string | number | symbol | boolean;
