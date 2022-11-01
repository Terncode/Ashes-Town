import { Injectable, NgZone } from '@angular/core';
import { Subject, BehaviorSubject } from 'rxjs';
import { debounce } from 'lodash';
import {
	EntityState, Pony, Notification, IServerActions, Season, WorldState, Holiday,
	TileSets, ChatMessage, PartyInfo, Entity, DrawOptions, Engine, defaultDrawOptions, PonyStateFlags,
	/*DoAction,*/ ChatType, WorldStateFlags, DebugFlags, MessageType, AccountSettings, Matrix4,
	FakeEntity, SelectFlags, WorldMap, MapType, MapFlags, GraphicsQuality, WeatherDetails, Expression, Iris, ExpressionExtra, Point, ServerFlags, Action, RoleState, InventoryObject, LeftToggleSubscription, IntractableInterface, DeathScreen
} from '../common/interfaces';
import {
	clamp, lengthOfXY, setFlag, hasFlag, boundsIntersect, point, toInt, lerpColor, distance, removeItem, attachDebugMethod, DebugArray
} from '../common/utils';
import {
	OFFLINE_PONY, MAX_SCALE, SUPPORTER_PONY, DISCORD_PONY, HOUR, MIN_SCALE, CAMERA_WIDTH_MIN, CAMERA_WIDTH_MAX,
	CAMERA_HEIGHT_MIN, CAMERA_HEIGHT_MAX, SECOND,  MINUTE, PONY_TYPE,
	REGION_SIZE, tileWidth, tileHeight, DOUBLE_TAP_SPEED, DOUBLE_TAP_DISTANCE, KEEP_ALIVE_DELAY, MAX_GHOSTING, MOVING, MAX_HEALTH, PING
} from '../common/constants';
import {
	ensureAllVisiblePoniesAreDecoded, invalidatePalettes, updateMap, updateEntities,
	getMapHeightAt, updateEntitiesWithNames, updateEntitiesCoverLifted, updateEntitiesTriggers, createWorldMap } from '../common/worldMap';
import { updateCamera, centerCameraOn, screenToWorld, createCamera } from '../common/camera';
import { WHITE, BLACK, SHADOW_COLOR, getTileColor, RED, CAVE_LIGHT, CAVE_SHADOW, STABLE_LIGHT, STABLE_SHADOW, SEWERS_LIGHT, SEWERS_SHADOW } from '../common/colors';
import { formatHourMinutes, getLightColor, getShadowColor, createLightData } from '../common/timeUtils';
import { toggleWalls } from '../common/mixins';
import { getEntityTypeName, changeTileTool, placeEntitiesTool, colorEntitiesTool, changeWallsTool, cloneEntitiesTool, moveEntitiesTool, removeEntitiesTool } from '../common/entities';
import { hasExtendedInfo, setHeadAnimation, createPony, isPony } from '../common/pony';
import { PaletteManager } from '../graphics/paletteManager';
import { isWebGL2 } from '../graphics/webgl/webglUtils';
import { drawFullScreenMessage, drawNames, drawChat, drawHealthBars, drawNPCtags as drawAlwaysVisibleTags } from '../graphics/graphicsUtils';
import { Key } from './input/input';
import { loadAndInitSpriteSheets } from './spriteUtils';
import { version, isUsingTouch } from './data';
import { Game } from './gameLoop';
import { Audio } from '../components/services/audio';
import { getPixelRatio } from './canvasUtils';
import { colorToFloatArray, parseColor, colorToExistingFloatArray, makeTransparent, colorToHSVA, colorFromHSVA } from '../common/color';
import { nom } from './ponyAnimations';
import { InputManager } from './input/inputManager';
import { roundPositionX, roundPositionY, toScreenX, toScreenY, toScreenYWithZ } from '../common/positionUtils';
import { StorageService } from '../components/services/storageService';
import { SettingsService } from '../components/services/settingsService';
import {
	isPonyLying, isPonySitting, setPonyState, getInteractBounds, isFacingRight,
	isHidden, updateEntityVelocity, addChatBubble, isPonyDrunkSitting, isPonyDrunk,
	isNpc, getSaysTime, hasHeadTurned
} from '../common/entityUtils';
import { vectorToDir, dirToVector, flagsToSpeed, encodeMovement, isMovingRight } from '../common/movementUtils';
import { createDefaultButtonActions, useAction, deserializeActions, clearItemCache } from './buttonActions';
import { ClientSocketService } from '../components/services/gameService';
import { initFeatureFlags, updateRangeIndicator, initLogger, log, createExpression, lookTowardPoint, createTargetedIrisesWithAdjustedEyelids, createExpressionForIrises, hasFeatureFlag, createFlash } from './clientUtils';
import { restorePlayerPosition, savePlayerPosition } from './sec';
import { drawEntityLights, drawEntityLightSprites, drawMap, drawDebugRegions, drawDebugGraph } from './draw';
import { updateTileSets, initializeTileHeightmaps } from './tileUtils';
import {
	downAction, upAction, turnHeadAction, boopAction, interact,
} from './playerActions';
import { fontSmallPal, fontSmall, font, fontMono } from './fonts';
import { drawText, drawOutlinedText, measureText } from '../graphics/spriteFont';
import { initializeToys, initializeGuns } from './ponyDraw';
import { ErrorReporter } from '../components/services/errorReporter';
import { mockPaletteManager } from '../common/ponyInfo';
import { timeStart, timeEnd, timingCollate, timeReset } from './timing';
import { createFrameBuffer, bindFrameBuffer, unbindFrameBuffer, disposeFrameBuffer } from '../graphics/webgl/frameBuffer';
import { WebGL, initWebGL, disposeWebGL, initWebGLResources } from './webgl';
import { bindTexture } from '../graphics/webgl/texture2d';
import {
	normalSpriteSheet, paletteSpriteSheet, defaultPalette, wall_h_placeholder, wall_v_placeholder
} from '../generated/sprites';
import { createMat4, ortho } from '../common/mat4';
import { Model } from '../components/services/model';
import { filterEntityName } from './handlers';
import { WeatherHandler } from './weather/weatherHandler';
import { MapEditing } from './mapEditing';
import { holdableMap } from '../common/inventory';
import { definedLocalization } from './gameUtils';
import * as lang from './localization/langIngameNotifications';
import { ScreenEffects } from './screenEffects';
import { DrunkInput } from './input/drinkInput';
import { symGameMap, symGameSelected, symModelFriends, symPalettePonyInfo, symGameSocket } from '../common/symbols';
import { holdWeapons } from '../common/weapons/weaponCommon';

interface Minimap {
	width: number;
	height: number;
	data: Uint32Array;
}

interface IncompleteSay {
	id: number;
	message: string;
	type: MessageType;
	time: number;
}

interface PointDrag extends Point {
	draggingStart?: Point;
}

interface SprintActivator {
	wasWaking: boolean;
	doublePressToSprint?: NodeJS.Timeout;
	presses: number;
	sprintActivated: boolean;
}

interface PlayEffectOptions {
	duration: number;
	strongMagnitude: number;
	weakMagnitude: number;
}
interface GamepadVibrate extends Gamepad {
	vibrationActuator?: {
		playEffect: (effect: 'dual-rumble', options: PlayEffectOptions) => Promise<void>;
	};
}

const HEARTBEATS: {time: number, d: number}[] = [
	{time: 0, d: 100},
	{time: 0.2,  d: 0},
	{time: 0, d: 50},
	{time: 0.4, d: 0},
];

const LOG_POSITION = false;
const CONNECTION_ISSUE_TIMEOUT = 10 * SECOND;
const white = colorToFloatArray(WHITE);
const light = colorToFloatArray(WHITE);

const numpad = [
	Key.NUMPAD_0,
	Key.NUMPAD_1,
	Key.NUMPAD_2,
	Key.NUMPAD_3,
	Key.NUMPAD_4,
	Key.NUMPAD_5,
	Key.NUMPAD_6,
	Key.NUMPAD_7,
	Key.NUMPAD_8,
	Key.NUMPAD_9,
];

export const engines = [
	{ name: 'Default', engine: Engine.Default },
	{ name: 'LayeredTiles', engine: Engine.LayeredTiles },
	{ name: 'Whiteness', engine: Engine.Whiteness },
	// { name: 'NewLighting', engine: Engines.NewLighting },
];

let pixelRatioEnabled = true;
let pixelRatioCache = 1;

function pixelRatio() {
	return pixelRatioEnabled ? pixelRatioCache : 1;
}

function integerPixelRatio() {
	return Math.max(1, Math.floor(pixelRatio()));
}

function getMovementFlag(x: number, y: number, walkKey: boolean, sprintKey: boolean, isWalkingWithKeyboard: boolean) {
	if (x || y) {
		const len = lengthOfXY(x, y);
		if (sprintKey || (!isWalkingWithKeyboard && len > MOVING.sprint)) {
			return EntityState.PonySprinting;
		} else if (walkKey || (!isWalkingWithKeyboard && len > MOVING.trot)) {
			return EntityState.PonyTrotting;
		}
		return EntityState.PonyWalking;
	} else {
		return EntityState.None;
	}
}

		if (pony[symPalettePonyInfo]!) {
			const ponyInfo = pony[symPalettePonyInfo]!;
export const actionButtons: { dirty: boolean; draw(): void; }[] = [];

export function redrawActionButtons(force: boolean) {
	for (const button of actionButtons) {
		if (force || button.dirty) {
			button.draw();
		}
	}
}

@Injectable({ providedIn: 'root' })
export class PonyTownGame implements Game {
	readonly lang = lang;
	frozen = false;
	hasDevEditing = DEVELOPMENT;
	fallbackPonies = new Map<number, Pony>();
	positions: { x: number; y: number; moved: boolean; }[] = [];
	lastChatMessageType = ChatType.Say;
	nextFriendsCRC = 0;
	editingActions = false;
	placeInQueue = 0;
	time = performance.now();
	[symGameMap] = createWorldMap();
	lightData = createLightData(Season.Summer, Holiday.None);
	season = Season.Summer;
	holiday = Holiday.None;
	worldFlags = WorldStateFlags.None;
	showMinimap = false;
	minimap: Minimap | undefined = undefined;
	editor = {
		active: false,
		type: 'stoneWall',
		brushSize: 1,
		tile: -1,
		elevation: '',
		special: '',
		draggingEntities: false,
		draggingStart: point(0, 0),
		selectingEntities: false,
		selectedEntities: [] as Entity[],
		customLight: false,
		lightColor: 'ffffff',
		selectedPoints: [] as PointDrag[],
		wayPoints: [[]] as PointDrag[][],
		editingWayPoints: false,
		flags: 0 as ServerFlags,
	};
	incompleteSays: IncompleteSay[] = [];
	shadowColor = SHADOW_COLOR;
	uiState = {
		barsPos: 0,
		chatlogClosed: false,
		fullInvOpen: false,
	};
	onChat = new Subject<void>();
	onToggleChat = new Subject<void | boolean>();
	onToggleOverrideChatLog = new Subject<LeftToggleSubscription | undefined>();
	onToggleInv = new Subject<number | undefined>();
	onToggleBars = new Subject<{relative?: boolean, number: number}>();
	onSearch = new Subject<void>();
	onCommand = new Subject<void>();
	onCancel = () => false;
	onClock = new BehaviorSubject<string>('');
	onJoined = new Subject<void>();
	onLeft = new Subject<void>();
	onFrame = new Subject<void>();
	onMoneyUpdate = new Subject<number>();
	onInterface = new Subject<IntractableInterface | undefined>();
	onMessage = new Subject<ChatMessage>();
	messageQueue: ChatMessage[] = [];
	lastWhisperFrom: { entityId: number; accountId?: string; } | undefined = undefined;
	onPonyAddOrUpdate = new Subject<Pony>();
	onActionsUpdate = new Subject<void>();
	onInventoryUpdate = new Subject<InventoryObject>();

	onPartyUpdate = new Subject<void>();
	announcements = new Subject<string>();
	onEntityIdUpdate = new Subject<{ old: number; new: number; }>();
	loaded = false;
	fullyLoaded = false;
	fps = 0;
	player: Pony | undefined = undefined;
	playerId: number | undefined = undefined;
	playerName: string | undefined = undefined;
	playerInfo: string | undefined = undefined;
	playerCRC: number | undefined = undefined;
	[symGameSelected]: Pony | undefined = undefined;
	party: PartyInfo | undefined = undefined;
	notifications: Notification[] = [];
	camera = createCamera();
	paletteManager = new PaletteManager();
	tileSets?: TileSets;
	offlinePony = createPony(0, 0, OFFLINE_PONY, mockPaletteManager.addArray(defaultPalette), mockPaletteManager);
	supporterPony = createPony(0, 0, SUPPORTER_PONY, mockPaletteManager.addArray(defaultPalette), mockPaletteManager);
	discordPony = createPony(0, 0, DISCORD_PONY, mockPaletteManager.addArray(defaultPalette), mockPaletteManager);
	scale: number;
	rightOverride?: boolean;
	headTurnedOverride?: boolean;
	stateOverride?: EntityState;
	actions = createDefaultButtonActions();
	mod: RoleState = RoleState.None;
	webgl?: WebGL;
	actionsChanged = true;
	debug: DebugFlags = {};
	debugObj = BETA ? {
		fpsHistory: new DebugArray(64),
		entities: new DebugArray(64),
		lightEntities: new DebugArray(64),
		drawEntities: new DebugArray(64),
	} : undefined;
	weatherHandler = new WeatherHandler(this);
	whisperTo: Entity | FakeEntity | undefined = undefined;
	findEntityFromChatLog: (id: number) => FakeEntity | undefined = () => undefined;
	findEntityFromChatLogByName: (name: string) => FakeEntity | undefined = () => undefined;
	private drawOptions: DrawOptions = {
		...defaultDrawOptions,
	};
	input = new InputManager(() => !this.settings.browser.disableAdvancedMobileHud);
	drunkInput = new DrunkInput(this.input);
	[symGameSocket]?: ClientSocketService;
	canvas?: HTMLCanvasElement;
	hover = point(0, 0);
	drawHealthBars = true;
	screenEffects = new ScreenEffects(this);
	private statsText?: Text;
	private timeSize = 0;
	private lastStats = 0;
	private sent = 0;
	private recv = 0;
	private hideText = false;
	private hidePublicChat = false;
	private viewMatrix = createMat4();
	private fboMatrix = createMat4();
	private initialized = false;
	private changedScale = false;
	private baseTime = 0;
	private targetBaseTime = 0;
	private connectedTime = 0;
	private lastPixelRatio = pixelRatio();
	private resized = true;
	private resizedCamera = true;
	private bg = colorToFloatArray(BLACK);
	private deltaMultiplier = 1;
	private lastDraw = 0;
	private entitiesDrawn = 0;
	private lightEntitiesDrawn = 0;
	private lightSpriteEntitiesDrawn = 0;
	private lastFps = performance.now();
	private frames = 0;
	private drawFps = 0;
	private clearCanvas = false;
	private lastCanvasRatio = 0;
	private extraStats = '';
	private timingsText = '';
	private statsTextValue = '';
	private windowWidth = 0;
	private windowHeight = 0;
	private debugShortcuts: string[] = [];
	private cameraShiftOn = false;
	private cameraShiftTarget = 0;
	private lastIsKeyboardOpen = false;
	private element?: HTMLElement;
	private showWallPlaceholder = false;
	private heartBeatIndex = 0;
	private nextHartBeat = 0;
	private pingTimeout?: NodeJS.Timeout;
	private lastPing = 0;
	onDeath = new Subject<DeathScreen | undefined>();
	lastShoot = 0;
	onHealthUpdate = new Subject<number[]>();
	private sprintActivator: SprintActivator = {
		wasWaking: false,
		presses: 0,
		sprintActivated: false,
	}

	inventory: InventoryObject = {
		items: [],
	};
	money = 0;
	mapEditing: MapEditing;
	placeEntity = 0;
	placeTile = 0;
	constructor(
		public audio: Audio,
		private storage: StorageService,
		public settings: SettingsService,
		public model: Model,
		private errorReporter: ErrorReporter,
		private zone: NgZone,
	) {
		this.mapEditing = new MapEditing(this, storage);
		this.input.addWalkDisabler(this.mapEditing.isDisableWalking);
		if (settings.browser.lowGraphicsMode !== undefined) {
			settings.browser.graphicsQuality = (settings.browser.lowGraphicsMode === true ? GraphicsQuality.Low : GraphicsQuality.High);
			settings.browser.lowGraphicsMode = undefined;
			settings.saveBrowserSettings();
		}
		if (settings.browser.graphicsQuality === undefined) {
			settings.browser.graphicsQuality = GraphicsQuality.High;
			settings.saveBrowserSettings();
		}
		if (settings.browser.weatherDetails === undefined) {
			settings.browser.weatherDetails = WeatherDetails.Medium;
			settings.saveBrowserSettings();
		}

		if (settings.browser.screenEffects === undefined) {
			settings.browser.screenEffects = true;
		}

		if (settings.browser.talkManipulation === undefined) {
			settings.browser.talkManipulation = true;
		}

		if (settings.browser.disableDoublePressSprint === undefined) {
			settings.browser.disableDoublePressSprint = true;
		}

		if (settings.browser.vibrate === undefined) {
			settings.browser.vibrate = true;
		}

		if (settings.browser.vibrateIntensity === undefined) {
			settings.browser.vibrateIntensity = 50;
		}

		this.scale = this.getScale();
		//this.audio.initTracks(this.season, this.holiday, this[symGameMap].type, this[symGameMap].state.weather);
		this.audio.musicPlayer.setVolume(this.musicVolume);
		this.audio.ambientPlayer.setVolume(this.ambientVolume);
		this.debug = storage.getJSON('debug', {});
		this.drawOptions.error = message => errorReporter.reportError(message);
		this.onActionsUpdate.subscribe(() => this.actionsChanged = true);

		if (DEVELOPMENT) {
			attachDebugMethod('setScale', (x: number) => this.setScale(x));
			attachDebugMethod('game', this);

		}
	}
	get isConnected() {
		return !(!this[symGameSocket] || !this[symGameSocket]!.isConnected);
	}
	get musicVolume() {
		return this.settings.browser.musicVolume === undefined ? 50 : this.settings.browser.musicVolume;
	}
	get ambientVolume() {
		return this.settings.browser.ambientVolume === undefined ? 50 : this.settings.browser.ambientVolume;
	}
	get disableLighting() {
		if (this.settings.browser.graphicsQuality === GraphicsQuality.Low) {
			return true;
		}
		if (this.webgl) {
			return this.webgl.failedFBO;
		}
		return false;
	}
	get disableLightMasksFixing() {
		if (this.settings.browser.graphicsQuality !== GraphicsQuality.High) {
			return true;
		}
		if (this.webgl) {
			return this.webgl.failedDepthBuffer;
		}
		return false;
	}
	get frameDelay() {
		return (this.settings.browser.powerSaving || this.editingActions) ? (1000 / 45) : 0;
	}
	get engine() {
		return BETA ? (this.debug.engine || Engine.Default) : Engine.Default;
	}
	set engine(value: Engine) {
		if (BETA) {
			this.debug.engine = value;
			this.saveDebug();
		}
	}
	private applied(func: () => void) {
		return () => this.apply(func);
	}
	apply = (func: () => void) => {
		return this.zone.run(func);
	}
	applyChanges = () => this.zone.run(() => { });
	private getScale() {
		const defaultScale = pixelRatio() > 1 ? 3 : 2;
		const scale = toInt(this.settings.browser.scale) || defaultScale;
		return clamp(scale, MIN_SCALE, MAX_SCALE);
	}
	private setScale(scale: number) {
		if (this.scale !== scale) {
			this.scale = scale;
			this.settings.browser.scale = this.scale;
			this.settings.saveBrowserSettings();
			this.changedScale = true;
		}
	}
	/*	private toggleDisableLighting() {
		if (!this.webgl) {
			return;
		}
		if (!this.webgl.failedFBO) {
			if (this.settings.browser.graphicsQuality === GraphicsQuality.Low) {
				this.settings.browser.graphicsQuality = GraphicsQuality.High;
			}
			else {
				this.settings.browser.graphicsQuality = GraphicsQuality.Low;
			}
			this.settings.saveBrowserSettings();
		}
	}*/
	send<T>(action: (server: IServerActions) => T) {
		if (this[symGameSocket] && this[symGameSocket]!.isConnected) {
			return action(this[symGameSocket]!.server);
		} else {
			return undefined;
		}
	}
	changeScale() {
		this.setScale((this.scale % MAX_SCALE) + 1);
		this.changedScale = true;
	}
	zoomIn() {
		let scale = Math.min(MAX_SCALE, this.scale + 1);
		this.setScale(scale === 5 || scale === 7 ? ++scale : scale);
	}
	zoomOut() {
		let scale = Math.max(1, this.scale - 1);
		this.setScale(scale === 5 || scale === 7 ? --scale : scale);
	}
	select(pony: Pony | undefined) {
		if (this[symGameSelected] === pony)
			return;

		if (pony && isHidden(pony) && !this.mod)
			return;

		this.zone.run(() => {
			if (this[symGameSelected]) {
				this[symGameSelected]!.selected = false;
				if (!this[symGameMap].entitiesById.has(this[symGameSelected]!.id)) {
					this[symGameSelected]![symPalettePonyInfo] = undefined;
				}
			}
			if (this.mod && this[symGameSelected]) {
				this[symGameSelected]!.ex = false;
			}

			this[symGameSelected] = pony;

			if (pony && !pony.info && !pony[symPalettePonyInfo] && !isNpc(pony as Pony)) {
				this.send(server => server.select(pony.id, SelectFlags.FetchEx | SelectFlags.FetchInfo));
			} else {
				this.sendSelected();
			}
			if (this[symGameSelected]) {
				this[symGameSelected]!.selected = true;
			}
		});
	}
	private sendSelected = debounce(() => {
		const pony = this[symGameSelected];
		const id = pony ? pony.id : 0;
		if (pony && isNpc(pony))
			return;
		const fetchEx = !!pony && !hasExtendedInfo(pony);
		this.send(server => server.select(id, fetchEx ? SelectFlags.FetchEx : SelectFlags.None));
	}, 300);
	load() {
		return loadAndInitSpriteSheets()
			.then(initializeTileHeightmaps);
	}
	init() {
		this.canvas = document.getElementById('canvas') as HTMLCanvasElement;
		this.updateTileSets();
		this.input.initialize(this.canvas);

		if (!this.initialized) {
			this.canvas.addEventListener('webglcontextlost', e => {
				e.preventDefault();
				DEVELOPMENT && console.warn('Context lost');
				this.errorReporter.captureEvent({ name: 'Context lost' });
			});

			this.canvas.addEventListener('webglcontextrestored', () => {
				DEVELOPMENT && console.warn('Context restored');
				this.errorReporter.captureEvent({ name: 'Context restored' });

				if (this.webgl) {
					this.webgl = initWebGLResources(this.webgl.gl, this.paletteManager, this.camera);
				}
			});

			this.initialized = true;

			const stats = document.getElementById('stats') as HTMLElement;
			this.statsText = document.createTextNode('');
			stats.appendChild(this.statsText);

			this.input.onReleased(Key.KEY_O, () => this.zoomOut());
			this.input.onReleased(Key.KEY_P, () => this.zoomIn());
			this.input.onReleased(Key.KEY_Q, () => {
				if (DEVELOPMENT && this.input.isPressed(Key.CTRL)) {
					return this.send(server => server.leave());
				}

				const value = this.input.isPressed(Key.SHIFT) ? { relative: true, number: 1}  : { relative: true, number: -1 };
				this.onToggleBars.next(value);
			});
			this.input.onReleased(Key.GAMEPAD_BUTTON_Y, () => this.changeScale());

			this.input.onPressed(Key.ENTER, () => this.onChat.next());
			this.input.onPressed(Key.ESCAPE, () => this.escape());
			this.input.onPressed(Key.GAMEPAD_BUTTON_X, () => this.onToggleChat.next());
			// this.input.onPressed(Key.BACKSPACE, () => this.backspace());
			this.input.onPressed(Key.KEY_H, () => turnHeadAction(this));
			this.input.onPressed(Key.FORWARD_SLASH, () => this.onCommand.next());
			this.input.onPressed([Key.KEY_B], () => boopAction(this));
			//	forbids booping on gamepad and mobiles when holding hammer
			this.input.onPressed([Key.GAMEPAD_BUTTON_B, Key.TOUCH_SECOND_CLICK], () => {
				const holdingPlaceTool = this.player && this.player.hold === placeEntitiesTool.type;
				if (!holdingPlaceTool) {
					boopAction(this);
				}
			});
			this.input.onPressed([Key.KEY_E, Key.GAMEPAD_BUTTON_A], () => {
				if (!this.attack()) {
					const holdingPlaceTool = this.player && this.player.hold === placeEntitiesTool.type && this.canEditMap;
					const holdingToggleWallsTool = this.player && this.player.hold === changeWallsTool.type && this.canEditMap;
					const holdingTileChangeTool = this.player && this.player.hold === changeTileTool.type && this.canEditMap;
					if (holdingPlaceTool) {
						this.mapEditing.changePlaceEntity(false);
					} else if (holdingToggleWallsTool) {
						this.mapEditing.changePlaceWall(false);
					} else if (holdingTileChangeTool) {
						this.mapEditing.changePlaceTile(false);
					} else {
						interact(this, this.input.isPressed(Key.SHIFT));
					}
				}
			});
			this.input.onPressed([Key.KEY_X, Key.GAMEPAD_BUTTON_DOWN], () => downAction(this));
			this.input.onPressed([Key.KEY_C, Key.GAMEPAD_BUTTON_UP], () => {
				if (!this.input.isPressed(Key.CTRL)) {
					upAction(this);
				}
			});
			this.input.onPressed(Key.KEY_F, () => {
				if (this.input.isPressed(Key.CTRL)) {
					this.onSearch.next();
				}
			});
			this.input.onPressed(Key.F2, () => {
				if (!this.settings.browser.disableFKeys) {
					this.hideText = !this.hideText;
					this.hidePublicChat = false;
					this.showSystemMessage((this.settings.account.ignoreAllChats ? definedLocalization.get(lang.lDisabled4) : definedLocalization.get(lang.lEnabled4)) + definedLocalization.get(lang.lAllChat));
				}
			});
			this.input.onPressed(Key.F3, () => {
				if (!this.settings.browser.disableFKeys) {
					this.hideText = false;
					this.hidePublicChat = !this.hidePublicChat;
					this.showSystemMessage((this.settings.account.ignorePublicChat ? definedLocalization.get(lang.lDisabled4) : definedLocalization.get(lang.lEnabled4)) + definedLocalization.get(lang.lPublicChat));
				}
			});

			this.input.onPressed(Key.F4, () => {
				if (!this.settings.browser.disableFKeys) {
					this.settings.account.seeThroughObjects = !this.settings.account.seeThroughObjects;
					this.settings.saveAccountSettings(this.settings.account);
				}
			});
			this.input.onPressed(Key.F6, () => {
				this.enableDisableUI();
			});

					this.showSystemMessage((this.settings.browser.disableTapToLook ? definedLocalization.get(lang.lDisabled3) : definedLocalization.get(lang.lEnabled3)) + definedLocalization.get(lang.lDoubleLook));
				}
			});
			this.input.onPressed(Key.F10, () => {
				if (!this.settings.browser.disableFKeys) {
					this.settings.browser.brightNight = !this.settings.browser.brightNight;
					this.settings.saveBrowserSettings(this.settings.browser);
					this.showSystemMessage((this.settings.browser.brightNight ? definedLocalization.get(lang.lEnabled2) : definedLocalization.get(lang.lDisabled2)) + definedLocalization.get(lang.lBrightDarkness));
				}
			});
			// building tools
			this.input.onReleased(Key.KEY_J, () => {
				if (holdableMap.has(this.player!.hold) || this.settings.browser.disableHouseToolsShortcuts)
					return;

				if (this.player!.hold !== changeTileTool.type) {
					this.send(server => server.action(Action.SwitchToTileTool));
					this.showSystemMessage(definedLocalization.get(lang.lShovel));
				} else {
					this.send(server => server.action(Action.Remove));
				}
			});
			this.input.onReleased(Key.KEY_F, () => {
				if (holdableMap.has(this.player!.hold) || this.settings.browser.disableHouseToolsShortcuts)
					return;
				if (this.player!.hold !== placeEntitiesTool.type) {
					if (this.player!.hold !== colorEntitiesTool.type) {
						this.send(server => server.action(Action.SwitchToPlaceTool));
						this.showSystemMessage(definedLocalization.get(lang.lHammer));
					} else {
						this.send(server => server.action(Action.Remove));
					}
				}
				if (this.player!.hold === placeEntitiesTool.type) {
					this.send(server => server.action(Action.SwitchToColorEntitiesTool));
					this.showSystemMessage(definedLocalization.get(lang.lScrewdriver));
				}
			});
			this.input.onReleased(Key.KEY_T, () => {
				if (holdableMap.has(this.player!.hold) || this.settings.browser.disableHouseToolsShortcuts)
					return;
				if (this.player!.hold !== changeWallsTool.type) {
					this.send(server => server.action(Action.SwitchToChangeWallsTool));
					this.showSystemMessage(definedLocalization.get(lang.lSaw));
				} else {
					this.send(server => server.action(Action.Remove));
				}
			});
			this.input.onReleased(Key.KEY_V, () => {
				if (holdableMap.has(this.player!.hold) || this.settings.browser.disableHouseToolsShortcuts)
					return;
				if (this.player!.hold !== moveEntitiesTool.type) {
					if (this.player!.hold !== cloneEntitiesTool.type) {
						this.send(server => server.action(Action.SwitchToMoveEntitiesTool));
						this.showSystemMessage(definedLocalization.get(lang.lCrowbar));
					} else {
						this.send(server => server.action(Action.Remove));
					}
				}
				if (this.player!.hold === moveEntitiesTool.type) {
					if (holdableMap.has(this.player!.hold) || this.settings.browser.disableHouseToolsShortcuts)
						return;
					this.send(server => server.action(Action.SwitchToCloneEntitiesTool));
					this.showSystemMessage(definedLocalization.get(lang.lWand));
				}
			});
			this.input.onReleased(Key.KEY_G, () => {
				if (holdableMap.has(this.player!.hold) || this.settings.browser.disableHouseToolsShortcuts)
					return;
				if (this.player!.hold !== removeEntitiesTool.type) {
					this.send(server => server.action(Action.SwitchToRemoveEntitiesTool));
					this.showSystemMessage(definedLocalization.get(lang.lBroom));
				} else {
					this.send(server => server.action(Action.Remove));
			[
				Key.KEY_1, Key.KEY_2, Key.KEY_3, Key.KEY_4, Key.KEY_5, Key.KEY_6,
				Key.KEY_7, Key.KEY_8, Key.KEY_9, Key.KEY_0, Key.DASH, Key.EQUALS,
			].forEach((key, index) => this.input.onPressed(key, () => {
				if (this.actions[index]) {
					this.zone.run(() => useAction(this, this.actions[index].action));
				}
			}));

			const addDebugShortcut = (num: number, name: string, action: () => void) => {
				this.input.onPressed(numpad[num], () => {
					if (!this.input.isPressed(Key.SHIFT)) {
						this.apply(action);
					}
				});
				this.debugShortcuts.push(`${num} - ${name}`);
				this.debugShortcuts.sort();
			};

			// const addDebugShortcutShift = (num: number, name: string, action: () => void) => {
			// 	this.input.onPressed(numpad[num], () => {
			// 		if (this.input.isPressed(Key.SHIFT)) {
			// 			this.apply(action);
			// 		}
			// 	});
			// 	this.debugShortcuts.push(`${num} (shift) - ${name}`);
			// 	this.debugShortcuts.sort();
			// };

			if (BETA || hasFeatureFlag('editor')) {
				// editor
				this.input.onPressed(Key.BACKSPACE, () => {
					if (this.mod) {
						this.send(server => server.editorAction({ type: 'undo' }));
					}
				});
				this.input.onPressed(Key.DELETE, this.applied(() => {
					if (this.editor.editingWayPoints && this.editor.selectedPoints.length) {
						const wayPointsToRemove: {path: PointDrag[], selected: PointDrag}[] = [];
						for (const path of this.editor.wayPoints) {
							for (const selected of this.editor.selectedPoints) {
								wayPointsToRemove.push({path, selected});
							}
						}
						for (const remove of wayPointsToRemove) {
							removeItem(remove.path, remove.selected);
						}
						const emptyPaths = this.editor.wayPoints.filter(w => !w.length);
						for (const emptyPath of emptyPaths) {
							removeItem(this.editor.wayPoints, emptyPath);
						}
						this.editor.selectedPoints = [];
					} else {
						const entities = this.editor.selectedEntities.map(e => e.id);
						this.send(server => server.editorAction({ type: 'remove', entities }));
						this.editor.selectedEntities.length = 0;
					}
				}));

				[
					{ key: Key.LEFT, dx: -1 / tileWidth, dy: 0 },
					{ key: Key.RIGHT, dx: 1 / tileWidth, dy: 0 },
					{ key: Key.UP, dx: 0, dy: -1 / tileHeight },
					{ key: Key.DOWN, dx: 0, dy: 1 / tileHeight },
				].forEach(({ key, dx, dy }) => this.input.onPressed(key, () => {
					this.editor.selectedEntities.forEach(({ id, x, y }) => {
						this.send(server => server.editorAction({
							type: 'move',
							entities: [{ id, x: x + dx, y: y + dy }],
						}));
					});
				}));

				// debug
				this.input.onReleased(Key.KEY_M, () => this.showMinimap = !this.showMinimap);
				/*	this.input.onPressed(Key.KEY_G, () => {
					if (this.input.isPressed(Key.SHIFT)) {
						let faceDir = 0;
						let dir = 1;
						this.player!.doAction = DoAction.Swing;
						const state = this.player!.ponyState;

						const interval = setInterval(() => {
							faceDir += dir;

							if (faceDir < 0) {
								clearInterval(interval);
								return;
							}

							state.headTurn = faceDir;

							if (faceDir === 3) {
								turnHeadAction(this);
							}

							if (faceDir >= 6) {
								dir = -1;
							}
						}, 1000 / 24);
					} else {
						let faceDir = 0;
						const state = this.player!.ponyState;

						const interval = setInterval(() => {
							faceDir++;
							state.headTurn = faceDir;

							if (faceDir === 3) {
								turnHeadAction(this);
							}

							if (faceDir >= 7) {
								clearInterval(interval);
							}
						}, 1000 / 24);
					}
				});*/
				addDebugShortcut(1, 'show info at cursor', () => {
					this.debug.showInfo = !this.debug.showInfo;
					this.saveDebug();
				});
				addDebugShortcut(2, 'show water and walkable bounds', () => {
					if (this.drawOptions.showHeightmap && this.drawOptions.showWalkableMap) {
						this.drawOptions.showHeightmap = false;
						this.drawOptions.showWalkableMap = false;
						this.showSystemMessage('Disabled showing water and walkable bounds');
					} else if (this.drawOptions.showHeightmap && !this.drawOptions.showWalkableMap) {
						this.drawOptions.showWalkableMap = true;
						this.showSystemMessage('Showing water and walkable bounds');
					} else {
						this.drawOptions.showHeightmap = true;
						this.showSystemMessage('Showing water bounds and rain droplets unspwanable area');
					}
				});
				addDebugShortcut(3, 'show collision map', () => {
					this.drawOptions.showColliderMap = !this.drawOptions.showColliderMap;
				});
					this.saveDebug();
				});
				addDebugShortcut(4, 'show tile indices', () => {
					this.drawOptions.tileIndices = !this.drawOptions.tileIndices;
				});
				addDebugShortcut(5, 'show tile grid', () => {
					this.drawOptions.tileGrid = !this.drawOptions.tileGrid;
				});
				addDebugShortcut(6, 'grayscale', () => {
					document.documentElement.style.filter = document.documentElement.style.filter ? '' : 'grayscale(100%)';
				});
				addDebugShortcut(7, 'show regions', () => {
					this.debug.showRegions = !this.debug.showRegions;
					this.saveDebug();
				});
			}

			if (DEVELOPMENT) {
				let showingRange = false;
				addDebugShortcut(9, 'show chatlog range', () => {
					showingRange = !showingRange;
					updateRangeIndicator(showingRange ? this.settings.account.chatlogRange : undefined, this);
				});
				// this.input.onPressed(Key.F6, () => {
				// 	this.cameraShiftOn = !this.cameraShiftOn;
				// 	this.cameraShiftTarget = 400;
				// });
				this.input.onPressed(Key.F7, () => {
					this.debug.showPalette = !this.debug.showPalette;
					this.saveDebug();
				});

				let loseContext: WEBGL_lose_context | null = null;

				this.input.onPressed(Key.F8, () => toggleWalls());
				this.input.onPressed(Key.KEY_N, () => {
					this.debug.showGraph = !this.debug.showGraph;
				});

				this.input.onPressed(Key.F9, () => {
					if (loseContext) {
						loseContext.restoreContext();
						loseContext = null;
					} else {
						loseContext = this.webgl!.gl.getExtension('WEBGL_lose_context')!;
						loseContext.loseContext();
					}
				});
				this.input.onPressed(Key.KEY_R, this.applied(() => {
					if (!Date.now() && this.player) {
						const bounds = getInteractBounds(this.player);
						const entities = this[symGameMap].entities.filter(e =>
							e !== this.player && boundsIntersect(e.x, e.y, e.bounds, 0, 0, bounds));

						if (entities.length) {
							const entity = entities[0];
							const typeName = getEntityTypeName(entity.type);
							this.announce(`${typeName}${entities.length > 1 ? ` (1 of ${entities.length})` : ''}`);
						} else {
							this.announce('nothing');
						}
					}

					// if (this.player) this.player.swimming = !this.player.swimming;
					// this.editorElevation = '';
					// this.editorSpecial = this.editorSpecial ? '' : 'ramp-e';
				}));
				this.input.onPressed(Key.KEY_J, () => {
					if (this.player) {
						this.player.ponyState.headTilt = (this.player.ponyState.headTilt || 0) + 0.5;
					}
				});
				this.input.onPressed(Key.KEY_K, () => {
					if (this.player) {
						this.player.ponyState.headTilt = (this.player.ponyState.headTilt || 0) - 0.5;
					}
				});
				this.input.onPressed(Key.KEY_L, () => this.player && setHeadAnimation(this.player, nom));
				//this.input.onReleased(Key.KEY_Q, () => this.send(server => server.leave()));
				//this.input.onReleased(Key.KEY_T, () => this.toggleDisableLighting());
				this.input.onReleased(Key.KEY_U, () => {
					if (this.player) {
						console.log(
							`position: ${this.player.x.toFixed(2)}, ${this.player.y.toFixed(2)} ` +
							`region: ${Math.floor(this.player.x / REGION_SIZE)}, ${Math.floor(this.player.y / REGION_SIZE)}`);
					}
				});
				this.input.onReleased(Key.KEY_I, () => {
					const state = this.player!.ponyState;
					state.flags = setFlag(state.flags, PonyStateFlags.CurlTail, !hasFlag(state.flags, PonyStateFlags.CurlTail));
				});
				// this.input.onReleased(Key.KEY_N, () => this.engine = (this.engine + 1) % Engine.Total);
				this.input.onPressed(Key.KEY_N, () => {
					this.audio.initMusicTrack(this.season, this.holiday, this[symGameMap].type, this[symGameMap].state.weather);
					this.audio.musicPlayer.playRandomTrack();
				});
				this.input.onPressed(Key.KEY_Y, () => {
					this.audio.initAmbientTrack(this.season, this.holiday, this[symGameMap].type, this[symGameMap].state.weather);
					this.audio.ambientPlayer.playRandomTrack();
				});
				// this.input.onPressed(Key.KEY_G, () => this.wind = Math.max(0, this.wind - 1));
				// this.input.onReleased(Key.KEY_M, () => this.send(server => server.editorAction({ type: 'party' })));
				this.input.onPressed(Key.COMMA, () => this.deltaMultiplier = 0.5);
				this.input.onPressed(Key.BACK_SLASH, () => this.deltaMultiplier = 1);
				this.input.onPressed(Key.PERIOD, () => this.deltaMultiplier = 2);
			} 
			
			window.addEventListener('resize', () => {
				this.resized = true;
				DEVELOPMENT && log(`resized ${window.innerHeight} (${window.scrollY})`);
			});

			this.canvas.addEventListener('touchstart', () => this.audio.touchAll());
		}

		this.resized = true;

		if (!this.webgl) {
			this.initWebGL();
		}
		this.mapEditing.setupDraw();
	}
	leave() {
		if (this[symGameSocket]) {
			if (this[symGameSocket]!.isConnected) {
				this[symGameSocket]!.server.leave();
			} else {
				this[symGameSocket]!.disconnect();
			}
		}
		this.clearPingTimeout();
	}
	joined() {
		if (this.settings.browser.showTypingBubble === undefined) {
			// disabling default on mobile because balloons  could cause performance decrease on mobile
			this.settings.browser.showTypingBubble = !isUsingTouch;
			this.settings.saveBrowserSettings();
		}
		this.lastPing = 0;
		this.ping();
		this.connectedTime = Math.round(performance.now());
		this.onJoined.next();
		//this.audio.initMusicTrack(this.season, this.holiday, this[symGameMap].type, this[symGameMap].state.weather);
		//this.audio.playOrSwitchToRandomTrackAll();
		clearItemCache();
	}
	togglePixelRatio() {
		pixelRatioEnabled = !pixelRatioEnabled;
	}
	releaseKeys() {
		this.input.clear();
	}
	private escape() {
		if (this[symGameSocket] && !this.onCancel()) {
			this.select(undefined);
		}
	}
	backspace() {
		if (this.player && this.player.says !== undefined) {
			this.send(server => server.say(0, '.', ChatType.Dismiss));
		}
	}
	private initWebGL() {
		this.errorReporter.captureEvent({ name: 'game.initWebGL' });

		if (!this.canvas) {
			throw new Error('Missing canvas');
		}

		try {
			this.resizeCamera();
			this.webgl = initWebGL(this.canvas, this.paletteManager, this.camera);
			const { failedFBO, palettes, renderer } = this.webgl;

			if (renderer) {
				this.errorReporter.configureData({ renderer });
			}

			if (failedFBO) {
				this.errorReporter.captureEvent({ name: 'game.initWebGL failed FBO' });
			}

			this.offlinePony = createPony(0, 0, OFFLINE_PONY, palettes.defaultPalette, this.paletteManager);
			this.supporterPony = createPony(0, 0, SUPPORTER_PONY, palettes.defaultPalette, this.paletteManager);
			this.discordPony = createPony(0, 0, DISCORD_PONY, palettes.defaultPalette, this.paletteManager);
			initializeToys(this.paletteManager);
			initializeGuns(this.paletteManager);
		} catch (e) {
			this.errorReporter.captureEvent({ name: 'failed game.initWebGL', error: e.message, stack: e.stack });
			this.releaseWebGL();
			DEVELOPMENT && console.error(e);
			throw new Error(`Failed to initialize graphics device (${e.message})`);
		}
	}
	private releaseWebGL() {
		this.errorReporter.captureEvent({ name: 'game.releaseWebGL' });

		if (this.webgl) {
			try {
				this.paletteManager.dispose(this.webgl.gl);
				disposeWebGL(this.webgl);
			} catch (e) {
				DEVELOPMENT && console.error(e);
			}

			this.webgl = undefined;
		}
	}
	private resizeCamera() {
		if (this.canvas) {
			const actualScale = this.scale * integerPixelRatio();
			const w = clamp(Math.ceil(this.canvas.width / actualScale), CAMERA_WIDTH_MIN, CAMERA_WIDTH_MAX);
			const h = clamp(Math.ceil(this.canvas.height / actualScale), CAMERA_HEIGHT_MIN, CAMERA_HEIGHT_MAX);

			if (this.camera.w !== w || this.camera.h !== h) {
				this.camera.w = w;
				this.camera.h = h;
				this.resizedCamera = true;
			}
		}
	}
	release() {
		this.settings.saving(() => false);
		this.loaded = false;
		this.fullyLoaded = false;
		this.player = undefined;
		this[symGameSelected] = undefined;
		this.party = undefined;
		this.headTurnedOverride = undefined;
		this.stateOverride = undefined;
		this.notifications = [];
		this[symGameMap] = createWorldMap();
		this.camera = createCamera();
		this.frozen = false;
		this.triggerDeadScreen();

		if (this[symGameSocket]) {
			this[symGameSocket]!.disconnect();
			this[symGameSocket] = undefined;
		}

		this.audio.stopAll();
		this.input.release();
		this.releaseWebGL();
	}
	startup(socket: ClientSocketService, mod: RoleState) {
		if (this.settings.account.actions) {
			this.actions = deserializeActions(this.settings.account.actions);
		} else {
			this.actions = createDefaultButtonActions();
		}

		const saveSettings = (settings: AccountSettings) => this.send(server => server.saveSettings(settings));
		const saveSettingsDebounced = debounce(saveSettings, 1500);

		this.element = document.getElementById('app-game')!;
		this.settings.saving(settings => (saveSettingsDebounced(settings), true));
		this.lastChatMessageType = ChatType.Say;
		this[symGameSelected] = undefined;
		this.party = undefined;
		this[symGameSocket] = socket;
		this.audio.musicPlayer.setVolume(this.musicVolume);
		this.audio.ambientPlayer.setVolume(this.ambientVolume);
		// this.audio.play();
		this.mod = mod;
		this.nextFriendsCRC = performance.now() + 5 * SECOND;

		if (DEVELOPMENT) {
			initLogger(message => this.onMessage.next({
				id: 1, crc: 1, name: 'log', type: MessageType.System, isFromFriend: false,
				message: `[${((performance.now() | 0) % 10000)}] ${message}`
			}));
		}

		if (DEVELOPMENT && LOG_POSITION) {
			this.positions.length = 0;
		}
	}
	private getPixelScale() {
		return this.scale * (integerPixelRatio() / pixelRatio());
	}
	update(delta: number, now: number, last: number) {
		TIMING && timeStart('update');
		delta *= this.deltaMultiplier;

		this.nextHartBeat += delta;
		// emulate heart beat when player health is under 10
		if (this.player && !this.player.dead && this.player.healthBar && this.player.healthBar.health < 10) {
			if (this.nextHartBeat > HEARTBEATS[this.heartBeatIndex].time) {
				const d = HEARTBEATS[this.heartBeatIndex].d;
				if (d) {
					this.vibrate(d);
				}
				this.nextHartBeat = 0;
				this.heartBeatIndex = (this.heartBeatIndex + 1) % HEARTBEATS.length;
			}
		}

		const shiftSpeed = delta * 10;

		if (this.cameraShiftOn && this.camera.shiftRatio !== 1) {
			this.camera.shiftRatio = Math.min(1, this.camera.shiftRatio + shiftSpeed);
		} else if (!this.cameraShiftOn && this.camera.shiftRatio !== 0) {
			this.camera.shiftRatio = Math.max(0, this.camera.shiftRatio - shiftSpeed);
		}

		updateMap(this[symGameMap], delta);

		if (!this[symGameSocket] || !this[symGameSocket]!.isConnected || !this.element)
			return;

		this.updateGameTime(delta);

		if (this.lastPixelRatio !== pixelRatio()) {
			this.lastPixelRatio = pixelRatio();
			this.resized = true;
		}

		if (this.resized) {
			this.resizeCanvas();
		}

		const player = this.player;
		const camera = this.camera;
		const input = this.input;
		const server = this[symGameSocket]!.server;

		restorePlayerPosition();

		input.disabledGamepad = !!this.settings.browser.disableGamepad;
		input.update();

		if ((!this.settings.browser.screenEffects || this.settings.browser.graphicsQuality === GraphicsQuality.Low) && player) {
			this.drunkInput.enabled = (!!((player.drunk || 0) >= 5));
		}


		this.resizeCamera();
		this.updateCameraShift();

		const actualScale = this.scale * integerPixelRatio();
		this.camera.offset = this.cameraShiftTarget / actualScale;

		let moved = false;

		if (player && this.loaded) {
			if (BETA && this.editor.selectedEntities.length) {
				input.disableArrows = true;
			}


			if (input.isMovementFromButtons) {
				if (!this.sprintActivator.wasWaking) {
					if(this.sprintActivator.doublePressToSprint) {
						clearTimeout(this.sprintActivator.doublePressToSprint);
					}
					this.sprintActivator.presses++;
					if(this.sprintActivator.presses > 1) {
						this.sprintActivator.sprintActivated = true;
					}
					this.sprintActivator.doublePressToSprint = setTimeout(() => {
						this.sprintActivator.presses = 0;
					}, 250);
				}
				this.sprintActivator.wasWaking = true;

			} else if (this.sprintActivator.wasWaking) {
				this.sprintActivator.wasWaking = false;
				this.sprintActivator.sprintActivated = false;
			}

			const canWalk = this.frozen || this.player?.dead ? false : !this.input.isDisableWalking;
			const space = input.isPressed(Key.KEY_R) || input.isPressed(Key.SPACE);
			const shift = input.isPressed(Key.SHIFT);
			this.drunkInput.run();
			const x = this.fullyLoaded && canWalk ? this.drunkInput.enabled ? this.drunkInput.axisX : input.axisX : 0;
			const y = this.fullyLoaded && canWalk ? this.drunkInput.enabled ? this.drunkInput.axisY : input.axisY : 0;
			const dir = vectorToDir(x, y);
			const vec = (x || y) ? dirToVector(dir) : { x: 0, y: 0 };
			const walk = input.isMovementFromButtons ? (this.settings.browser.walkByDefault ? shift : !shift) : false;
			const scriptActSet = !this.settings.browser.disableDoublePressSprint && this.sprintActivator.sprintActivated;
			const sprint = scriptActSet || (input.isMovementFromButtons ? space : false);
			const flags = getMovementFlag(x, y, walk, sprint, input.isMovementFromButtons);
			const speed = flagsToSpeed(flags);
			const vx = vec.x * speed;
			const vy = vec.y * speed;

			if (BETA) {
				input.disableArrows = false;
			}

			if (player.vx !== vx || player.vy !== vy) {
				if (vx === 0) {
					player.x = roundPositionX(player.x) + 0.5 / tileWidth;
				}

				if (vy === 0) {
					player.y = roundPositionY(player.y) + 0.5 / tileHeight;
				}

				const time = (last - this.connectedTime) >>> 0;
				const [a, b, c, d, e] = encodeMovement(player.x, player.y, dir, flags, time, camera);
				server.move(a, b, c, d, e);
				moved = true;
				this.resizedCamera = false;
			}

			if ((vx || vy) && (isPonySitting(player) || isPonyDrunkSitting(player) || isPonyLying(player))) {
				if (this.player && isPonyDrunk(this.player)) {
					player.state = setPonyState(player.state, EntityState.PonyDrunkStanding);
				} else {
					player.state = setPonyState(player.state, EntityState.PonyStanding);
				}
			}

			updateEntityVelocity(this[symGameMap], player, vx, vy);

			const facingRight = isFacingRight(player);
			const right = isMovingRight(vx, facingRight);

			if (facingRight !== right) {
				player.state = setFlag(player.state, EntityState.FacingRight, right);
				player.state = setFlag(player.state, EntityState.HeadTurned, false);
				this.rightOverride = right;
			}

			updateCamera(camera, player, this[symGameMap]);

			const scale = this.getPixelScale();
			const clicked = screenToWorld(camera, point(input.pointerX / scale, input.pointerY / scale));
			let hover: Point | undefined = clicked;

			if (input.usingTouch &&
				((!input.wasPressed(Key.TOUCH_CLICK) && !input.isPressed(Key.TOUCH_START)) || input.isPressed(Key.TOUCH_LONG_TAP))
			) {
				hover = undefined;
				this.hover.x = -1;
				this.hover.y = -1;
			}
			else {
				this.hover = hover;
			}

			this.mapEditing.update(now, clicked);

			if (input.wasPressed(Key.SPACE) && !this.mapEditing.isFireEntityMap) {
				this.mapEditing.nextColor();
			}


			if (this.fullyLoaded) {
				const isHeadTurned = hasFlag(player.state, EntityState.HeadTurned);
				const isHeadFacingRight = right ? !isHeadTurned : isHeadTurned;

				if (((input.axis2X < 0 && isHeadFacingRight) || (input.axis2X > 0 && !isHeadFacingRight))) {
					if (server.action(Action.TurnHead) as any) {
						player.state = (player.state) ^ EntityState.HeadTurned;
					}
				}
			}
		}

		if (player) {
			const safe = hasFlag(this.worldFlags, WorldStateFlags.Safe);
			updateEntities(this, this.time, delta, safe);
			savePlayerPosition();
		}

		if (this.changedScale) {
			this.changedScale = false;
			this.resizedCamera = true;

			if (player) {
				centerCameraOn(camera, player);
			}
			this.forceClear();
		}

		if (player) {
			updateCamera(camera, player, this[symGameMap]);
		}

		if (this.resizedCamera) {
			server.updateCamera(camera.x, camera.y, camera.w, camera.h);
			this.resizedCamera = false;
		}

		if (player && !player.dead) {
			updateEntitiesCoverLifted(this[symGameMap], player, !!this.settings.account.seeThroughObjects, delta);
			updateEntitiesWithNames(this[symGameMap], this.hover, player);
			updateEntitiesTriggers(this[symGameMap], player, this);
		}

		input.end();

		if (this.nextFriendsCRC < now) {
			this.send(server => server.actionParam(Action.FriendsCRC, this.model.computeFriendsCRC()));
			this.nextFriendsCRC = now + 15 * MINUTE;
		}

		const threshold = Date.now() - 10 * SECOND;

		for (let i = this.incompleteSays.length - 1; i >= 0; i--) {
			if (this.incompleteSays[i].time < threshold) {
				this.incompleteSays.splice(i, 1);
			}
		}

		this.updateSocketStats(delta);
		TIMING && timeEnd();

		if (DEVELOPMENT && LOG_POSITION) {
			if (this.player) {
				this.positions.push({ x: this.player.x, y: this.player.y, moved });
			}
		}
	}
	private updateGameTime(delta: number) {
		if (this.baseTime !== this.targetBaseTime) {
			const timeDelta = Math.floor(delta * 0.2 * HOUR);
			const baseTime = this.baseTime + timeDelta * (this.baseTime > this.targetBaseTime ? -1 : 1);

			if (Math.abs(this.targetBaseTime - baseTime) < timeDelta) {
				this.baseTime = this.targetBaseTime;
			} else {
				this.baseTime = baseTime;
			}
		}

		this.time = this.baseTime + performance.now();
	}
	private updateSocketStats(delta: number) {
		this.timeSize += delta;

		if (this.timeSize > 1) {
			this.sent = 8 * this[symGameSocket]!.sentSize / this.timeSize / 1024;
			this.recv = 8 * this[symGameSocket]!.receivedSize / this.timeSize / 1024;
			this[symGameSocket]!.sentSize = 0;
			this[symGameSocket]!.receivedSize = 0;
			this.timeSize = 0;
		}
	}
	setWorldState(state: WorldState, initial: boolean) {
		this.season = state.season;
		this.holiday = state.holiday;
		this.worldFlags = state.flags;
		this.lightData = createLightData(this.season, this.holiday);
		this.weatherHandler.updateLight(this.lightData);
		initFeatureFlags(state.featureFlags);

		const baseTime = state.time - performance.now();

		if (initial) {
			this.baseTime = this.targetBaseTime = this.time = this.frozenTime;
			this.baseTime = this.targetBaseTime = baseTime;
			if (isUnfreezingTime) {
				this.time = baseTime;
			}
		} else {
			this.targetBaseTime = baseTime;
		}

		this.updateTileSets();

		if (this.model[symModelFriends]) {
			for (const friend of this.model[symModelFriends]!) {
				friend.actualName = filterEntityName(this, friend.name, friend.nameBad) || '';
			}
		}
		this.forceClear();
	}
	setPlayer(player: Pony) {
		this.player = player;
		centerCameraOn(this.camera, player);
		this.screenEffects.onOptionsUpdate(true);
		this.send(server => server.loaded());
		this.triggerDeadScreen();
	}
	setupMap() {
		this.bg = colorToFloatArray(getTileColor(this[symGameMap].defaultTile, this.season));
		this.updateTileSets();
		this.forceClear();


		/*
		NOTE:
			Unable to load track error won't appear in development and in production it will break the map.
			This error capturing will raise error alert message to player with developer role...

			TODO: find a way to validate tracks?
		*/
		try {
			this.audio.initTracks(this.season, this.holiday, this[symGameMap].type, this[symGameMap].state.weather);
			this.audio.playOrSwitchToRandomTrackAll();
		} catch (error) {
			if (this.model.account && this.model.account.roles && this.model.account.roles.includes('dev')) {
				console.error(error);
				alert('Unable to load one of the audio files!');
			}
		}
	}
	private updateTileSets() {
		this.tileSets = updateTileSets(this.paletteManager, this.tileSets, this.season, this[symGameMap].type);
	}
	draw() {
		redrawActionButtons(this.actionsChanged);
		this.actionsChanged = false;

		if (!this.webgl)
			return;

		if (this.webgl.gl.isContextLost()) {
			DEVELOPMENT && console.warn('Context is lost');
			return;
		}

		// start frame
		const now = performance.now();

		if ((now - this.lastDraw) < this.frameDelay) {
			return;
		}

		this.frames++;

		if ((now - this.lastFps) > 1000) {
			this.drawFps = this.frames * 1000 / (now - this.lastFps);
			this.frames = 0;
			this.lastFps = now;
			if (BETA) {
				this.debugObj!.fpsHistory.push(this.drawFps);
				this.debugObj!.drawEntities.push(this.entitiesDrawn);
				this.debugObj!.entities.push(this[symGameMap].entities.length);
				this.debugObj!.lightEntities.push(this[symGameMap].entitiesLight.length);
			}
		}


		let ghosting: number | undefined = undefined;
		if (this.isConnected && this.settings.browser.screenEffects && this.settings.browser.graphicsQuality !== GraphicsQuality.Low && this.player && this.player.ghosting && this.player.ghosting > 0) {
			const minTransparency = 0.05;
			const maxTransparency = 0.20;
			ghosting = maxTransparency + minTransparency - (((this.player.ghosting - 1) * (maxTransparency - minTransparency) / (MAX_GHOSTING - 1)) + minTransparency);
			const expectedFps = 60;
			const clampedFps = clamp(this.drawFps, 5 , 240);
			ghosting = clamp(0 + (ghosting / (clampedFps / expectedFps)), 0.045, maxTransparency );
		}

		const delta = now - this.lastDraw;
		this.lastDraw = now;
		this.weatherHandler.tick(delta);
		// draw
		const { gl, frameBuffer, frameBuffer2, spriteBatch, paletteBatch, palettes, failedFBO,
			paletteShader, spriteShader, spriteShaderWithColor, lightShader } = this.webgl;

		TIMING && timeStart('draw');

		TIMING && timeStart('draw init');
		let lightColor = WHITE;
		let shadowColor = 0;

		switch (this[symGameMap].type) {
			case MapType.Cave:
				lightColor = CAVE_LIGHT;
				shadowColor = CAVE_SHADOW;
				break;
			case MapType.Stable:
				lightColor = STABLE_LIGHT;
				shadowColor = STABLE_SHADOW;
				break;
			case MapType.Sewers:
				lightColor = SEWERS_LIGHT;
				shadowColor = SEWERS_SHADOW;
				break;
			default:
				lightColor = getLightColor(this.lightData, this.time);
				shadowColor = getShadowColor(this.lightData, this.time);
		}

		if (ghosting) {
			const hsva = colorToHSVA(shadowColor);
			hsva.a *= 0.10;
			shadowColor = colorFromHSVA(hsva.h, hsva.s, hsva.v, hsva.a);
		}

		if (BETA && this.editor.customLight) {
			lightColor = parseColor(this.editor.lightColor);
			shadowColor = this.shadowColor;
		}

		const camera = this.camera;
		const width = camera.w;
		const height = camera.h;
		const ratio = integerPixelRatio();
		const actualScale = this.scale * ratio;
		const bg = this.bg;

		colorToExistingFloatArray(light, lightColor);

		const drawOptions = this.drawOptions;
		drawOptions.gameTime = this.time;
		drawOptions.lightColor = lightColor;
		drawOptions.shadowColor = shadowColor;
		drawOptions.drawHidden = !!this.mod;
		drawOptions.season = this.season;
		drawOptions.holiday = this.holiday;
		drawOptions.renderItems = !this.settings.account.disableInvItemRendering;
		drawOptions.ghosting = ghosting || undefined;

		if (DEVELOPMENT) {
			drawOptions.debug = this.debug;
		}

		if (DEVELOPMENT || BETA) {
			drawOptions.engine = this.engine;
		}

		ortho(this.fboMatrix, 0, gl.drawingBufferWidth / actualScale, gl.drawingBufferHeight / actualScale, 0, 0, 1000, false);
		TIMING && timeEnd();

		TIMING && timeStart('ensureAllVisiblePon...');
		ensureAllVisiblePoniesAreDecoded(this[symGameMap], camera, this.paletteManager);
		TIMING && timeEnd();

		TIMING && timeStart('commit+invalidatePalettes');
		if (this.paletteManager.commit(gl)) {
			invalidatePalettes(this[symGameMap].entitiesDrawable);
		}
		TIMING && timeEnd();

		if (this.settings.browser.brightNight) {
			lerpColor(light, white, 0.3);
		}

		// you'd draw directly onto the screen only when there's no framebuffer
		// or the graphics is low and framebuffer size matches screen size

		TIMING && timeStart('initializeFrameBuffers');
		this.initializeFrameBuffers(this.webgl, width, height, this.settings.browser.graphicsQuality === GraphicsQuality.High);
		TIMING && timeEnd();
		const useDepthBuffer =
			!failedFBO && (this.settings.browser.graphicsQuality === GraphicsQuality.High) && !!frameBuffer!.depthStencilRenderbuffer;
		const useLighting = !failedFBO && (this.settings.browser.graphicsQuality !== GraphicsQuality.Low);
		const drawSceneDirectlyOntoScreen =
			failedFBO || (useLighting === false);

		drawOptions.useDepthBuffer = useDepthBuffer;

		let matrixTop = camera.actualY;
		let matrixBottom = camera.actualY + camera.h;
		if (!drawSceneDirectlyOntoScreen) {
			[matrixTop, matrixBottom] = [matrixBottom, matrixTop];
		}

		ortho(this.viewMatrix, camera.x, camera.x + camera.w, matrixBottom, matrixTop, 0, 1000, false);

		let mapDrawingColor = white;
		if (!useLighting) {
			mapDrawingColor = light;
			lerpColor(mapDrawingColor, white, 0.1); // adjust lighting for missing lights
		}

		gl.clearColor(bg[0], bg[1], bg[2], bg[3]);
		gl.enable(gl.BLEND);
		gl.blendEquation(gl.FUNC_ADD);
		gl.depthFunc(gl.ALWAYS);

		if (drawSceneDirectlyOntoScreen) {
			TIMING && timeStart('color -> screen');
			gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
			this.drawMap(this.webgl, this[symGameMap], this.viewMatrix, mapDrawingColor, drawOptions);
			TIMING && timeEnd();
		}
		else {
			// if (!isWebGL2(gl)) {
			// 	gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
			// 	gl.clear(gl.COLOR_BUFFER_BIT); // hack, doing this clear fixes black screen issues for some older devices
			// }

			let clearMask = gl.COLOR_BUFFER_BIT;
			if (useDepthBuffer) {
				gl.depthMask(true);
				clearMask |= gl.DEPTH_BUFFER_BIT;
			}

			TIMING && timeStart('color -> framebuffer');
			bindFrameBuffer(gl, frameBuffer!);
			gl.viewport(0, 0, frameBuffer!.width, frameBuffer!.height); // clearing the whole surface is preferable for most GPUs
			if (!ghosting || this.clearCanvas || !this.isConnected) {
				gl.clear(clearMask);
			}
			gl.viewport(0, 0, width, height);
			this.drawMap(this.webgl, this[symGameMap], this.viewMatrix, mapDrawingColor, drawOptions);

			gl.depthMask(false);
			TIMING && timeEnd();

			if (useLighting) {
				TIMING && timeStart('light -> fbo');
				bindFrameBuffer(gl, frameBuffer2!);
				gl.viewport(0, 0, frameBuffer2!.width, frameBuffer2!.height); // clearing the whole surface is preferable for most GPUs
				gl.clearColor(light[0], light[1], light[2], light[3]);
				gl.clear(gl.COLOR_BUFFER_BIT);
				gl.viewport(0, 0, width, height);
				gl.blendFunc(gl.ONE, gl.ONE);

				gl.useProgram(lightShader.program);
				gl.uniformMatrix4fv(lightShader.uniforms.transform, false, this.viewMatrix);
				gl.uniform4fv(lightShader.uniforms.lighting, white);
				spriteBatch.begin();
				this.lightEntitiesDrawn = drawEntityLights(spriteBatch, this[symGameMap].entitiesLight, this.camera, drawOptions);
				spriteBatch.end();

				if (useDepthBuffer) {
					gl.depthFunc(gl.GEQUAL);
				}
				gl.useProgram(spriteShaderWithColor.program);
				gl.uniformMatrix4fv(spriteShaderWithColor.uniforms.transform, false, this.viewMatrix);
				gl.uniform4fv(spriteShaderWithColor.uniforms.lighting, white);
				gl.uniform2f(spriteShaderWithColor.uniforms.textureSize,
					normalSpriteSheet.texture!.width, normalSpriteSheet.texture!.height);
				bindTexture(gl, 0, normalSpriteSheet.texture);
				spriteBatch.begin();
				this.lightSpriteEntitiesDrawn = drawEntityLightSprites(spriteBatch, this[symGameMap].entitiesLightSprite, this.camera, drawOptions);
				spriteBatch.end();
				gl.depthFunc(gl.ALWAYS);
				if (isWebGL2(gl)) {
					(gl as WebGL2RenderingContext).invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
				}
				TIMING && timeEnd();

				TIMING && timeStart('color + lights -> screen');
				unbindFrameBuffer(gl);
				gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
				gl.disable(gl.BLEND);

				const mergeShader = this.screenEffects.mergeShader;

				gl.useProgram(mergeShader.program);
				gl.uniformMatrix4fv(mergeShader.uniforms.transform, false, this.fboMatrix);
				gl.uniform2f(mergeShader.uniforms.textureSize, frameBuffer!.colorTexture.width, frameBuffer!.colorTexture.height);
				this.screenEffects.update(delta);
				bindTexture(gl, 0, frameBuffer!.colorTexture);
				bindTexture(gl, 1, frameBuffer2!.colorTexture);
				spriteBatch.begin();
				spriteBatch.drawImage(WHITE, 0, 0, width, height, 0, 0, width, height);
				spriteBatch.end();
				TIMING && timeEnd();
			}
			else {
				TIMING && timeStart('color framebuffer -> screen');
				unbindFrameBuffer(gl);
				gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
				gl.disable(gl.BLEND);

				gl.useProgram(spriteShader.program);
				gl.uniformMatrix4fv(spriteShader.uniforms.transform, false, this.fboMatrix);
				gl.uniform4fv(spriteShader.uniforms.lighting, white);
				gl.uniform2f(spriteShader.uniforms.textureSize, frameBuffer!.colorTexture.width, frameBuffer!.colorTexture.height);
				bindTexture(gl, 0, frameBuffer!.colorTexture);
				spriteBatch.begin();
				spriteBatch.drawImage(WHITE, 0, 0, width, height, 0, 0, width, height);
				spriteBatch.end();
				TIMING && timeEnd();
			}
			// const { effectShaderTest } = this.webgl!;
			// //unbindFrameBuffer(gl);
			// //gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
			// //gl.disable(gl.BLEND);
			// gl.useProgram(effectShaderTest.program);
			// gl.uniformMatrix4fv(effectShaderTest.uniforms.transform, false, this.fboMatrix);
			// //gl.uniform2f(effectShaderTest.uniforms.textureSize, frameBuffer!.colorTexture.width, frameBuffer!.colorTexture.height);
			// //bindTexture(gl, 0, frameBuffer!.colorTexture);
			// //bindTexture(gl, 1, frameBuffer2!.colorTexture);
			// spriteBatch.begin();
			// spriteBatch.drawImage(WHITE, 0, 0, width, height, 0, 0, width, height);
			// spriteBatch.end();
		}

		// ui -> screen
		gl.enable(gl.BLEND);
		gl.blendEquation(gl.FUNC_ADD);
		gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

		TIMING && timeStart('drawNames+drawChat');
		gl.useProgram(paletteShader.program);
		gl.uniformMatrix4fv(paletteShader.uniforms.transform, false, this.fboMatrix);
		gl.uniform4fv(paletteShader.uniforms.lighting, white);
		gl.uniform3f(paletteShader.uniforms.pixelSize_scale,
			this.paletteManager.pixelSize, 1.0, 1.0);
		gl.uniform1f(paletteShader.uniforms.textureSize, 1.0 / paletteSpriteSheet.texture!.width);
		bindTexture(gl, 0, paletteSpriteSheet.texture);
		bindTexture(gl, 1, this.paletteManager.texture);
		paletteBatch.begin();

		if (this.drawHealthBars) {
			drawHealthBars(paletteBatch, this[symGameMap].entitiesWithHealth, this.player, this.camera, palettes, !!this.mod);
		}
		if (!this.hideText) {
			drawNames(
				paletteBatch, this[symGameMap].entitiesWithNames, this.player, this.party, this.camera, this.hover, !!this.mod, palettes, this.drawHealthBars);
			drawAlwaysVisibleTags(paletteBatch, this[symGameMap].entitiesWithAlwaysVisibleTags, this[symGameMap].entitiesWithHealth,camera, palettes, this.hover, this.drawHealthBars);
			drawChat(
				paletteBatch, this[symGameMap].entitiesWithChat, this.camera, !!this.mod, palettes, !!this.settings.account.ignorePublicChat,
			drawAlwaysVisibleTags(paletteBatch, this[symGameMap].entitiesWithAlwaysVisibleTags, this[symGameMap].entitiesWithHealth, camera, palettes, this.hover, this.drawHealthBars);
				paletteBatch, [this.player], this.camera, !!this.mod, palettes, !!this.settings.account.ignorePublicChat,
		}

		if (!this.isConnected) {
			this.drawMessage(this.webgl, 'Connecting...');
		} else if (!this.loaded) {
			if (this.placeInQueue) {
				this.drawMessage(this.webgl, `Waiting in queue (${this.placeInQueue})`);
			} else {
				this.drawMessage(this.webgl, 'Loading...');
			}
		} else if (this[symGameSocket] && (performance.now() - this[symGameSocket]!.lastPacket) > CONNECTION_ISSUE_TIMEOUT) {
			// this.drawMessage('Connection issues...');
		}

		if (BETA && this.debug.showInfo) {
			try {
				const scale = this.getPixelScale();
				const x = this.input.pointerX / scale + 5;
				const y = this.input.pointerY / scale;
				const height = getMapHeightAt(this[symGameMap], this.hover.x, this.hover.y, this.time);
				drawText(paletteBatch, `${height.toFixed(2)}`, fontSmallPal, BLACK, x, y);
			} catch (e) {
				console.warn(e.message);
			}
		}

		if (this.showWallPlaceholder) {
			const x = this.hover.x | 0;
			const y = this.hover.y | 0;
			const dx = this.hover.x - x;
			const dy = this.hover.y - y;
			const palette = this.webgl.palettes.defaultPalette;
			const color = makeTransparent(WHITE, 0.6);
			const screenX = toScreenX(x) - this.camera.x;
			const screenY = toScreenY(y) - this.camera.actualY;

			if (x >= 0 && y >= 0 && x < this[symGameMap].width && y < this[symGameMap].height) {
				if (dx > dy) {
					if ((dx + dy) < 1) {
						paletteBatch.drawSprite(wall_h_placeholder.color, color, palette, screenX, screenY - 15);
					} else {
						paletteBatch.drawSprite(wall_v_placeholder.color, color, palette, screenX + tileWidth - 4, screenY - 12);
					}
				} else {
					if ((dx + dy) < 1) {
						paletteBatch.drawSprite(wall_v_placeholder.color, color, palette, screenX - 4, screenY - 12);
					} else {
						paletteBatch.drawSprite(wall_h_placeholder.color, color, palette, screenX, screenY + tileHeight - 15);
					}
				}
			}
		}

		paletteBatch.end();
		TIMING && timeEnd();

		gl.useProgram(spriteShaderWithColor.program);
		gl.uniformMatrix4fv(spriteShaderWithColor.uniforms.transform, false, this.fboMatrix);
		gl.uniform4fv(spriteShaderWithColor.uniforms.lighting, white);

		if (BETA && this.showMinimap && this.minimap) {
			gl.uniform2f(spriteShaderWithColor.uniforms.textureSize,
				normalSpriteSheet.texture!.width, normalSpriteSheet.texture!.height);
			bindTexture(gl, 0, normalSpriteSheet.texture);
			spriteBatch.begin();
			spriteBatch.save();

			const { width, height, data } = this.minimap;
			const scale = 4 / this.scale;

			spriteBatch.translate(100, 100);
			spriteBatch.scale(scale, scale);

			spriteBatch.drawRect(BLACK, -1, -1, width + 2, height + 2);

			for (let y = 0; y < height; y++) {
				for (let x = 0; x < width; x++) {
					spriteBatch.drawRect(data[x + y * width], x, y, 1, 1);
				}
			}

			if (this.player) {
				spriteBatch.drawRect(RED, Math.floor(this.player.x), Math.floor(this.player.y), 1, 1);
			}

			spriteBatch.restore();
			spriteBatch.end();
		}

		if (BETA && this.debug.showRegions && this.player) {
			gl.uniform2f(spriteShaderWithColor.uniforms.textureSize,
				normalSpriteSheet.texture!.width, normalSpriteSheet.texture!.height);
			bindTexture(gl, 0, normalSpriteSheet.texture);
			spriteBatch.begin();
			drawDebugRegions(spriteBatch, this[symGameMap], this.player, this.camera);
			spriteBatch.end();
		}

		const showFPS = !!this.settings.browser.showFps;
		const showHelp = BETA && this.input.isPressed(Key.F1);
		const showPalette = DEVELOPMENT && this.debug.showPalette;
		const showGraph = DEVELOPMENT && this.debug.showGraph;
		const showAdditionalStats = false;

		if (showFPS || showHelp || showPalette || showAdditionalStats || showGraph) {
			// 1 to 1 pixel scale drawing
			TIMING && timeStart('showFps');
			const scale = 2;
			ortho(this.fboMatrix, 0, gl.drawingBufferWidth / ratio, gl.drawingBufferHeight / ratio, 0, 0, 1000, false);
			gl.uniformMatrix4fv(spriteShaderWithColor.uniforms.transform, false, this.fboMatrix);
			gl.uniform2f(spriteShaderWithColor.uniforms.textureSize,
				normalSpriteSheet.texture!.width, normalSpriteSheet.texture!.height);
			bindTexture(gl, 0, normalSpriteSheet.texture);
			spriteBatch.begin();
			spriteBatch.save();
			spriteBatch.scale(scale, scale);

			if (showFPS) {
				drawOutlinedText(spriteBatch, this.drawFps.toFixed(), fontSmall, WHITE, BLACK, 2, 2);

				if (this.timingsText) {
					const size = measureText(this.timingsText, fontMono);
					spriteBatch.drawRect(0x000000aa, 2, 26, 220, size.h + 8);
					drawText(spriteBatch, this.timingsText, fontMono, WHITE, 2, 30);
				}
			}
			if (BETA && showHelp) {
				let y = 25;

				for (const shortcut of this.debugShortcuts) {
					drawOutlinedText(spriteBatch, shortcut, font, WHITE, BLACK, 5, y);
					y += 10;
				}
			}

			if (showAdditionalStats) {
				const width = gl.drawingBufferWidth / (ratio * scale);
				const text =
					`entities ${this.entitiesDrawn}/${this[symGameMap].entitiesDrawable.length}\n` +
					`light enitities ${this.lightEntitiesDrawn}/${this[symGameMap].entitiesLight.length}\n` +
					`light sprite entities ${this.lightSpriteEntitiesDrawn}/${this[symGameMap].entitiesLightSprite.length}`;
				const size = measureText(text, fontMono);
				const x = width - Math.max(160, size.w);
				const y = 26;
				spriteBatch.drawRect(0x000000aa, x, y, 150, size.h + 10);
				drawText(spriteBatch, text, fontMono, WHITE, x + 5, y + 5);
			}

			spriteBatch.restore();
			spriteBatch.end();

			if ((DEVELOPMENT || BETA) && this.debug.showGraph) {
				drawDebugGraph(this);
			}

			if ((DEVELOPMENT || BETA) && showPalette) {
				const paletteTexture = this.paletteManager.texture!;
				const { width, height } = paletteTexture;

				gl.uniform2f(spriteShaderWithColor.uniforms.textureSize,
					normalSpriteSheet.texture!.width, normalSpriteSheet.texture!.height);
				bindTexture(gl, 0, normalSpriteSheet.texture);
				spriteBatch.begin();
				spriteBatch.drawRect(0x00000066, 20, 20, width, height);
				spriteBatch.end();

				gl.uniform2f(spriteShaderWithColor.uniforms.textureSize, width, height);
				bindTexture(gl, 0, paletteTexture);
				spriteBatch.begin();
				spriteBatch.drawImage(WHITE, 0, 0, width, height, 20, 20, width, height);
				spriteBatch.end();
			}

			TIMING && timeEnd();
		}

		bindTexture(gl, 0, undefined);
		bindTexture(gl, 1, undefined);
		gl.useProgram(null);

		TIMING && timeEnd();
		this.updateStatsText();

		TIMING && timeStart('messageQueue');
		while (this.messageQueue.length) {
			this.onMessage.next(this.messageQueue.shift()!);
		}
		TIMING && timeEnd();
		TIMING && timeStart('onFrame');
		this.onFrame.next();
		TIMING && timeEnd();
	}
	private drawMessage({ paletteBatch, palettes }: WebGL, message: string) {
		drawFullScreenMessage(paletteBatch, this.camera, message, palettes.mainFont.white);
	}
	private drawMap(webgl: WebGL, map: WorldMap, viewMatrix: Matrix4, lighting: Float32Array, options: DrawOptions) {
		const { gl, paletteBatch, paletteShader, paletteShaderWithDepth } = webgl;

		const mapPaletteShader = options.useDepthBuffer ? paletteShaderWithDepth : paletteShader;

		TIMING && timeStart('drawMap');
		if (this.tileSets && this.player) {
			const playerScreenX = toScreenX(this.player.x);
			const playerScreenY = toScreenYWithZ(this.player.y - 0.85, this.player.z);
			const playerX = playerScreenX * viewMatrix[0] + playerScreenY * viewMatrix[4] + viewMatrix[12];
			const playerY = playerScreenX * viewMatrix[1] + playerScreenY * viewMatrix[5] + viewMatrix[13];
			const actualScale = this.scale * integerPixelRatio();

			gl.useProgram(mapPaletteShader.program);
			gl.uniformMatrix4fv(mapPaletteShader.uniforms.transform, false, viewMatrix);
			gl.uniform4fv(mapPaletteShader.uniforms.lighting, lighting);
			gl.uniform3f(mapPaletteShader.uniforms.pixelSize_scale,
				this.paletteManager.pixelSize,
				this.camera.w / this.camera.h / actualScale,
				1.0 / actualScale);
			gl.uniform1f(mapPaletteShader.uniforms.textureSize, 1.0 / paletteSpriteSheet.texture!.width);
			gl.uniform2f(mapPaletteShader.uniforms.playerPos, playerX, playerY);
			bindTexture(gl, 0, paletteSpriteSheet.texture);
			bindTexture(gl, 1, this.paletteManager.texture);
			paletteBatch.begin();
			this.entitiesDrawn = drawMap(
				paletteBatch, map, this.camera, this.player, options, this.tileSets, this.editor.selectedEntities);
			if (DEVELOPMENT && this.drawOptions.showHeightmap) {
				(this.weatherHandler as any).rainHandler.drawDebug(paletteBatch, this[symGameMap], this.camera);
			}
			paletteBatch.end();

			this.mapEditing.draw(mapPaletteShader, this.webgl!, this.drawOptions, this.time);
			this.mapEditing.drawOverlays(this.webgl!.paletteBatch);
			// if (this.highlightEntity && this.highlightEntity.draw) {
			// 	if (this.highlightEntity.unavailable) {
			// 		gl.uniform4fv(mapPaletteShader.uniforms.lighting, highlightColorUnavailable);
			// 	} else {
			// 		gl.uniform4fv(mapPaletteShader.uniforms.lighting, highlightColor);
			// 	}
			// 	paletteBatch.begin();
			// 	this.highlightEntity.draw(paletteBatch, this.drawOptions);
			// 	paletteBatch.end();
			// }
		}
		this.clearCanvas = false;
		TIMING && timeEnd();
	}
	private updateCameraShift() {
		if (isUsingTouch) {
			const isKeyboardOpen = !!document.activeElement && /input/i.test(document.activeElement.tagName);

			if (this.lastIsKeyboardOpen !== isKeyboardOpen) {
				DEVELOPMENT && log(`keyboard open ${isKeyboardOpen}`);
				this.lastIsKeyboardOpen = isKeyboardOpen;
			}

			if (isKeyboardOpen) {
				if (!this.cameraShiftOn && window.scrollY > 100) {
					this.cameraShiftOn = true;
					this.cameraShiftTarget = window.scrollY;

					if (DEVELOPMENT) {
						log(`shift camera ${this.cameraShiftTarget} (${this.windowHeight} - ${window.innerHeight}, ${window.scrollY})`);
					}
				}
			} else {
				if (this.cameraShiftOn && window.scrollY < 100) {
					this.cameraShiftOn = false;
					DEVELOPMENT && log(`unshift camera`);
				}
			}
		}
	}
	private resizeCanvas() {
		pixelRatioCache = getPixelRatio();
		const canvas = this.canvas;
		const ratio = pixelRatio();
		const rect = this.element!.getBoundingClientRect();
		this.windowWidth = rect.width;
		this.windowHeight = rect.height;
		let w = Math.ceil(this.windowWidth * ratio);
		let h = Math.ceil(this.windowHeight * ratio);

		while ((w % 12) !== 0) {
			w++;
		}

		while ((h % 12) !== 0) {
			h++;
		}

		if (canvas && w && h && (canvas.width !== w || canvas.height !== h || this.lastCanvasRatio !== ratio)) {
			canvas.width = w;
			canvas.height = h;
			canvas.style.width = `${w / ratio}px`;
			canvas.style.height = `${h / ratio}px`;
			this.lastCanvasRatio = ratio;
			this.resized = false;
			DEVELOPMENT && log(`scrollY: ${window.scrollY}`);
		}
	}
	private initializeFrameBuffers(
		{ gl, frameBuffer, frameBuffer2 }: WebGL, width: number, height: number, useDepthBuffer: boolean
	) {
		if (!frameBuffer || !frameBuffer2) {
			return;
		}

		const hasDepth = frameBuffer.depthStencilRenderbuffer !== null;
		const isSizeChanged = width !== frameBuffer.width || height !== frameBuffer.height;
		const isDepthChanged = hasDepth !== useDepthBuffer;

		if (isSizeChanged || isDepthChanged) {
			const maxSize = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
			const isSizeTooBig = maxSize != null && (width > maxSize || height > maxSize);

			if (isSizeTooBig) {
				this.setScale(this.scale + 1); // should not happen, useDepthBuffer is also ignored if it does
				DEVELOPMENT && console.warn('Cannot resize framebuffer');
			} else {
				disposeFrameBuffer(gl, frameBuffer);
				disposeFrameBuffer(gl, frameBuffer2);
				createFrameBuffer(gl, frameBuffer, width, height, useDepthBuffer, null);
				createFrameBuffer(gl, frameBuffer2, width, height, false, frameBuffer.depthStencilRenderbuffer);
			}
		}
	}
	private announce(announcement: string) {
		this.announcements.next(announcement);
	}
		if (this.player?.dead)
			return;
	saveDebug() {
		this.storage.setJSON('debug', this.debug);
	}
	forceClear() {
		this.clearCanvas = true;
	}

	enableDisableUI() {
		this.settings.browser.disableUI = !this.settings.browser.disableUI ;
		if (this.settings.browser.disableUI) {
			this.showSystemMessage(definedLocalization.get(lang.lDisabledUI));
		} else {
			this.showSystemMessage(definedLocalization.get(lang.lEnabledUI));
		}
	}

	get canEditMap() {
		if (hasFeatureFlag('editor') && this.mod) {
			return true;
		}
		if (hasFlag(this[symGameMap].flags, MapFlags.EditableEntitiesFire)) {
			return true;
		}
		if (hasFlag(this[symGameMap].flags, MapFlags.EditableEntities)) {
			return true;
		}
		if (hasFlag(this[symGameMap].flags, MapFlags.EditableTiles)) {
			return true;
		}
		if (hasFlag(this[symGameMap].flags, MapFlags.EditableWalls)) {
			return true;
		}
		return false;
	}

	hasEditableFlag(mapFlags: MapFlags) {
		return hasFlag(this[symGameMap].flags, mapFlags);
	}

	private updateStatsText() {
		const { gl, spriteBatch, paletteBatch } = this.webgl!;

		if ((performance.now() - this.lastStats) > SECOND) {
			TIMING && timingCollate();

			if (TIMING) {
				const timings = timingCollate();
				this.timingsText = timings
					.map(({ selfTime, selfPercent, totalPercent, count, name }) =>
						`${selfTime.toFixed(2).padStart(6)}ms` +
						`${selfPercent.toFixed(2).padStart(6)}%` +
						`${totalPercent.toFixed(2).padStart(6)}%` +
						`${count.toString().padStart(6)} ${name}`)
					.join('\n');
			}

			if (this.statsText) {
				let value = '';

				if (this.settings.browser.showStats) {
					const tris = spriteBatch.drawnTrisStats + paletteBatch.drawnTrisStats;
					const flush = paletteBatch.flushes;
					const sent = this.sent.toFixed();
					const recv = this.recv.toFixed();
					const drawn = this.entitiesDrawn;
					const total = this[symGameMap].entities.length;
					const ponies = this[symGameMap].entities.reduce((sum, e) => sum + (e.type === PONY_TYPE ? 1 : 0), 0);
					const extra = DEVELOPMENT ? `(${drawn}/${total}) ${tris} tris, ${flush} flush, ${this.audio.musicPlayer.trackName} ${this.audio.ambientPlayer.trackName}` : version;
					const gl2 = isWebGL2(gl) ? ' WebGL2' : '';
					const engine = this.engine === Engine.Default ? '' : Engine[this.engine].toUpperCase();
					const fps = this.drawFps.toFixed(0);
					const low = this.disableLighting ? ' LOW' : '';
					const extraStats = this.extraStats;
					const palSize = ` pal ${this.paletteManager.textureSize}`;
					const x = this.player && Math.round(this.player.x) || 0;
					const y = this.player && Math.round(this.player.y) || 0;
					value = `${extraStats}${engine} ${fps} fps ping ${this.lastPing} ms ${sent}/${recv} kb/s ${ponies} ` +
						`ponies ${extra}${gl2}${low}${palSize}, cords: (x:${x} y:${y})`.trim();
				}

				if (value !== this.statsTextValue) {
					this.statsText.nodeValue = value;
					this.statsTextValue = value;
				}
			}

			this.lastStats = performance.now();
			this.onClock.next(formatHourMinutes(this.time));
		}

		TIMING && timeReset();

		spriteBatch!.drawnTrisStats = 0;
		spriteBatch!.flushes = 0;
		paletteBatch!.drawnTrisStats = 0;
		paletteBatch!.flushes = 0;
	}
	attack(): boolean {
		if (hasFlag(this[symGameMap].flags, MapFlags.EnableMelee)) {
			if (this.player && !this.player.dead && this.player.hold) {
				const weapon = holdWeapons.get(this.player.hold);
				if (weapon) {
					const now = Date.now();
					if (now - this.lastShoot > weapon.specifications.fireRate) {
						this.animateSwing(this.player.id, weapon.type, true);
						this.lastShoot = now;
						this.send(s => s.action(Action.Shoot));
						return true;
					}
				}
			}
		}
		return false;
	}
	vibrate(duration: number) {
		if (!this.settings.browser.vibrate)
			return;
		const d  = duration * ((this.settings.browser.vibrateIntensity || 100) / 100);

		if (DEVELOPMENT) {
			console.log(`Vibrate ${d}`);
		}
		if (navigator.vibrate) {
			navigator.vibrate(d);
		}
		if (this.settings.browser.disableGamepad)
			return;
		for (const gamepad of navigator.getGamepads()) {
			if (gamepad) {
				this.playEffect(gamepad, d);
			}
		}
	}
	private async playEffect(gamepad: GamepadVibrate, duration: number) {
		return new Promise<void>(resolve => {
			if (!gamepad.vibrationActuator)
				return;

			gamepad.vibrationActuator.playEffect('dual-rumble', {
				duration,
				strongMagnitude: 1,
				weakMagnitude: 1
			}).catch((err: any) => console.log(err))
				.finally(() => resolve());
		});
	}
	animateSwingHead(pony: Pony) {
		const swingTime = SECOND / 24 * 3;
		const animateOnce = hasHeadTurned(pony);
		pony.discardBatch = true;
		if (animateOnce) {
			setTimeout(() => {
				pony.state = pony.state ^ EntityState.HeadTurned;
				pony.discardBatch = true;
			}, swingTime);
		} else {
			pony.state = pony.state ^ EntityState.HeadTurned;
			setTimeout(() => {
				pony.state = pony.state ^ EntityState.HeadTurned;
				pony.discardBatch = true;
			}, swingTime);
		}
	}
	animateSwing(entityId: number, weaponId: number, inner = false) {
		const entity = this[symGameMap].entitiesById.get(entityId);
		if (!inner && entity === this.player)
			return;
		if (entity && isPony(entity)) {
			this.animateSwingHead(entity);
			if (entity === this.player) {
				this.vibrate(100);
			}
			const weapon = holdWeapons.get(weaponId);
			if (weapon) {
				createFlash(weapon, entity);
			}
		}
	}
	triggerDeadScreen(reason?: string) {
		if (this.player) {
			if (reason) {
				this.vibrate(SECOND);
				this.onDeath.next({ message: reason });
				this.player.drunk = 0;
				this.player.mintAls = 0;
				this.player.vignette = 0;
				this.player.dead = true;
				this.screenEffects.onOptionsUpdate(true);
				this.onToggleChat.next(false);
				if (this.player.healthBar) {
					this.player.healthBar.health = 0;
				}
				this.onHealthUpdate.next([this.player.healthBar?.health || MAX_HEALTH, 0]);

			} else {
				this.screenEffects.onOptionsUpdate(true);
				this.player.dead = false;
				this.onDeath.next(undefined);
				this.frozen = false;
				this.player.dead = false;
				if (this.player.healthBar) {
					this.player.healthBar.health = MAX_HEALTH;
				}

			}
			this.screenEffects.onOptionsUpdate(false);
		}
	}
	ping = async () => {
		if (this[symGameSocket]) {
			this.clearPingTimeout();
			if (this[symGameSocket]!.isConnected) {
				const before = Date.now();
				await this[symGameSocket]!.server.ping();
				const after = Date.now();
				this.lastPing = clamp(Math.round(after - before), 0, 999);
				this.pingTimeout = setTimeout(this.ping, PING);
			}
		}
	}
	private clearPingTimeout() {
		if(this.pingTimeout) {
			clearTimeout(this.pingTimeout);
			this.pingTimeout = undefined;
		}
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
