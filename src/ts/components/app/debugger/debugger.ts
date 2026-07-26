import { Component, OnDestroy, ElementRef, HostListener, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { /*faBugSlash*/ faBug, faTimes } from '../../../client/icons';
import { ChatType, Engine, GraphicsQuality, Point, PonyStateFlags } from '../../../common/interfaces/interfaces';
import { boundsIntersect, clamp, hasFlag, point, sample, setFlag } from '../../../common/utils';
import { Model } from '../../services/model';
import { StorageService } from '../../services/storageService';
import { DebugFlags } from '../../../common/interfaces/interfaces';
import { toggleWalls } from '../../../common/entities/mixins';
import { updateRangeIndicator } from '../../../client/clientUtils';
import { getInteractBounds } from '../../../common/entities/entityUtils';
import { getEntityTypeName } from '../../../common/entities';
import { setHeadAnimation } from '../../../client/pony';
import { nom } from '../../../common/ponyAnimations';
import { REGION_SIZE } from '../../../common/constants';
import { UserInput } from '../../../client/input/input';

interface DebugDef {
	name: string;
	fn: () => void;
	active?: boolean
}

@Component({
	selector: 'debugger',
	templateUrl: 'debugger.pug',
	styleUrls: ['debugger.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class Debugger implements OnInit, OnDestroy {
	private joinSubscription?: Subscription;
	private keyHandlers: [UserInput, () => void][] = [];
	@ViewChild('wnd', { static: true }) wnd!: ElementRef<HTMLDivElement>;
	debuggerIcon = faBug;
	exitIcon = faTimes;
	private _enabled = false;
	x = 0;
	y = 0;
	runtimeDebugger: DebugDef[] = [];
	booleanDebugFlag: {name: string, flag: keyof DebugFlags, userInput?: UserInput }[] = [];
	actionDebugFlags: DebugDef[] = [];

	//engine?: number;


	private point?: Point;
	constructor(
		public model: Model,
		private game: PonyTownGame,
		private storage: StorageService,
	) {
		if (BETA || MAPDEV) {
			this.booleanDebugFlag = [
				{name: 'Show helpers', flag: 'showHelpers', userInput: UserInput.DEBUGGER_SHOW_HELPERS},
				{name: 'Show collider map', flag: 'showColliderMap', userInput: UserInput.DEBUGGER_SHOW_COLLIDERS_MAP},
				{name: 'Show interact bounds', flag: 'interact', userInput: UserInput.DEBUGGER_SHOW_INTERACT_BOUNDS},
				{name: 'Show triggers', flag: 'trigger', userInput: UserInput.DEBUGGER_SHOW_TRIGGERS},
				{name: 'Show detailed info', flag: 'detailedInfo', userInput: UserInput.DEBUGGER_SHOW_DETAILS_INFO},
				{name: 'Show audio info', flag: 'audioEngineInfo', userInput: UserInput.DEBUGGER_SHOW_AUDIO_ENGINE_INFO},
				{name: 'Show palette', flag: 'showPalette', userInput: UserInput.DEBUGGER_SHOW_PALETTE},
				{name: 'Show regions', flag: 'showRegions', userInput: UserInput.DEBUGGER_SHOW_REGION},
				{name: 'Show info', flag: 'showInfo', userInput: UserInput.DEBUGGER_SHOW_INFO},
				{name: 'Toggle grayscale', flag: 'grayscale', userInput: UserInput.DEBUGGER_TOGGLE_GRAYSCALE},
				// {name: 'Debug camera', flag: 'debugCamera'}, // not implemented
				{name: 'Show bounds', flag: 'bounds', userInput: UserInput.DEBUGGER_SHOW_BOUNDS},
				{name: 'Show colliders', flag: 'collider', userInput: UserInput.DEBUGGER_SHOW_COLLIDERS},
				{name: 'Show entities ids', flag: 'id', userInput: UserInput.DEBUGGER_SHOW_ENTITIES_IDS},
				{name: 'Show cover bounds', flag: 'cover', userInput: UserInput.DEBUGGER_SHOW_COVER_BOUNDS},
				{name: 'Show debug graph', flag: 'showGraph', userInput: UserInput.DEBUGGER_SHOW_DEBUG_GRAPH},
				{name: 'Show highlight map', flag: 'showHeightmap', userInput: UserInput.DEBUGGER_SHOW_HIGHLIGHT_MAP},
				{name: 'Show walkable map', flag: 'showWalkableMap', userInput: UserInput.DEBUGGER_SHOW_SHOW_WALKABLE_MAP},
				{name: 'Show tile grid', flag: 'tileGrid', userInput: UserInput.DEBUGGER_SHOW_TILE_GRID},
				{name: 'Show tile indices', flag: 'tileIndices', userInput: UserInput.DEBUGGER_SHOW_TILE_INDICES},
				{name: 'Show path finder grid', flag: 'pathFinderGrid',},
				// {name: 'Show grid lines', flag: 'gridLines'}, // Layered tiles
			];
			for (const flag of this.booleanDebugFlag) {
				if (flag.userInput) {
					this.onPressed(flag.userInput, () => this.toggleBooleanOption(flag.flag));
				}
			}

			if ((window as any).runtimeDebugger) {
				this.runtimeDebugger = (window as any).runtimeDebugger;
			} else {
				(window as any).runtimeDebugger = this.runtimeDebugger;
			}

			if (DEVELOPMENT) {
				let godMode = this.storage.getBoolean('godmode');
				this.joinSubscription = game.onJoined.subscribe(() => {
					if (godMode) {
						game.send(s => s.say(0, '/godmode', ChatType.Say));
					}
				});
				if (game.__model.__account?.roles?.includes('admin') || game.__model.__account?.roles?.includes('superadmin')) {
					const godModeDebug: DebugDef = { name: 'Godmode', fn: () => {
						godMode = !godMode;
						this.storage.setBoolean('godmode', godMode);
						game.send(s => s.say(0, `/godmode ${godMode ? '' : 'disable'}`, ChatType.Say));
						godModeDebug.active = this.storage.getBoolean('godmode');
					}};
					godModeDebug.active = godMode;
					this.actionDebugFlags.push(godModeDebug);
				}
			}
			const weatherDebug: DebugDef = { name: 'Enable weather in dev', fn: () => {
				this.game.__debug.enableWeatherInDev = !this.game.__debug.enableWeatherInDev;
				weatherDebug.active = this.game.__debug.enableWeatherInDev;
				this.game.weatherHandler.updateWeather(true);
			}, active: this.game.__debug.enableWeatherInDev};
			this.actionDebugFlags.push(weatherDebug);

			const minimapDebug: DebugDef = { name: 'Show Minimap', fn: () => {
				this.game.showMinimap = !this.game.showMinimap;

				minimapDebug.active = this.game.showMinimap;
			}};
			this.actionDebugFlags.push(minimapDebug);

			this.actionDebugFlags.push({name: 'Clear weather', fn: () => {
				game.send(s => s.say(0, '/gw none', ChatType.Say));
			}});
			this.actionDebugFlags.push({name: 'Time midday', fn: () => {
				game.send(s => s.say(0, '/time 12', ChatType.Say));
			}});
			this.actionDebugFlags.push({name: 'Time midnight', fn: () => {
				game.send(s => s.say(0, '/time 23', ChatType.Say));
			}});

			this.actionDebugFlags.push({name: 'Hold snowball', fn: () => {
				game.send(s => s.say(0, `/hold ${sample(['snowballHeld', 'snowballHeld2'])!}`, ChatType.Say));
			}});

			// eslint-disable-next-line camelcase
			let loseContext: WEBGL_lose_context | null = null;
			const loseContextObj: DebugDef = {name: 'Lose context', fn: () => {
				if (loseContext) {
					loseContext.restoreContext();
					loseContext = null;
					loseContextObj.name = 'Lose context';
					loseContextObj.active = false;
				} else {
					loseContext = this.game.webgl!.gl.getExtension('WEBGL_lose_context')!;
					loseContext.loseContext();
					loseContextObj.name = 'Restore context';
					loseContextObj.active = true;
				}
			}};
			let showingRange = false;

			this.actionDebugFlags.push(loseContextObj);
			const wallsDebug: DebugDef = { name: 'Toggle walls', fn: () => {
				wallsDebug.active = !toggleWalls();
			}};
			this.actionDebugFlags.push(wallsDebug);
			const chatLogRangeDebug: DebugDef = {name: 'Toggle chatlog range preview', fn: () => {
				showingRange = !showingRange;
				 updateRangeIndicator(showingRange ? this.game.settings.account.chatlogRange : undefined, this.game);
				chatLogRangeDebug.active = showingRange;
			}};
			this.actionDebugFlags.push(chatLogRangeDebug);
			const r: DebugDef = {name: 'Toggle cam shift', fn: () => {
				r.active = this.game.cameraShiftOn = !this.game.cameraShiftOn;
				this.game.cameraShiftTarget = 400;
			}};
			this.actionDebugFlags.push(r);
			this.actionDebugFlags.push({name: 'What am I looking at?', fn: () => {
				if (this.game.__player) {
					const bounds = getInteractBounds(this.game.__player);
					const entities = this.game.__map.__entities.filter(e =>
						e !== this.game.__player && boundsIntersect(e.x, e.y, e.rtBounds.bounds, 0, 0, bounds));

					if (entities.length) {
						const entity = entities[0];
						const typeName = getEntityTypeName(entity.type);
						this.game.announce(`${typeName}${entities.length > 1 ? ` (1 of ${entities.length})` : ''}`);
					} else {
						this.game.announce('nothing');
					}
				}
			}});
			this.actionDebugFlags.push({name: 'Splash test', fn: () => {
				if (this.game.__player) {
					this.game.__player.swimming = !this.game.__player.swimming;
				}
				//this.game.editorElevation = '';
				//this.game.editorSpecial = this.game.editorSpecial ? '' : 'ramp-e';
			}});

			this.actionDebugFlags.push({name: 'Head tilt +', fn: () => {
				if (this.game.__player) {
					this.game.__player.ponyState.headTilt = (this.game.__player.ponyState.headTilt || 0) + 0.5;
				}
			}});
			this.actionDebugFlags.push({name: 'Head tilt -', fn: () => {
				if (this.game.__player) {
					this.game.__player.ponyState.headTilt = (this.game.__player.ponyState.headTilt || 0) - 0.5;
				}
			}});
			const nomDebug: DebugDef = {name: 'Toggle nom animation', fn: () => {
				nomDebug.active = true;
				this.game.__player && setHeadAnimation(this.game.__player, nom);
			}};
			this.actionDebugFlags.push(nomDebug);
			const light: DebugDef = {name: 'Toggle disable lightning', fn: () => {
				if (!this.game.webgl) {
					return;
				}
				if (!this.game.webgl.failedFBO) {
					if (this.game.settings.browser.graphicsQuality === GraphicsQuality.Low) {
						light.active = false;
						this.game.settings.browser.graphicsQuality = GraphicsQuality.High;
					}
					else {
						light.active = true;
						this.game.settings.browser.graphicsQuality = GraphicsQuality.Low;
					}
					this.game.settings.saveBrowserSettings();
				}
			}};
			this.actionDebugFlags.push(light);

			this.actionDebugFlags.push({name: 'log position (console)', fn: () => {
				if (this.game.__player) {
					const msg = `position: ${this.game.__player.x.toFixed(2)}, ${this.game.__player.y.toFixed(2)} ` +
					`region: ${Math.floor(this.game.__player.x / REGION_SIZE)}, ${Math.floor(this.game.__player.y / REGION_SIZE)}`;
					console.log(msg);
				}
			}});
			const curlTail: DebugDef = {name: 'Toggle curl tail', fn: () => {
				if (this.game.__player) {
					const state = this.game.__player!.ponyState;
					 state.flags = setFlag(state.flags, PonyStateFlags.CurlTail, !hasFlag(state.flags, PonyStateFlags.CurlTail));
					 curlTail.active = hasFlag(state.flags, PonyStateFlags.CurlTail);
				}
			}};
			this.actionDebugFlags.push(curlTail);

			const tileEngine: DebugDef = {name: 'Change tile engine', fn: () => {
				this.game.engine = (this.game.engine + 1) % Engine.Total;
				tileEngine.active = this.game.engine !== 0;
			}};
			this.actionDebugFlags.push(tileEngine);

			// this.actionDebugFlags.push({name: 'Party', fn: () => {
			// 	this.game.send(server => server.editorAction({ type: 'party' }));
		   	// }});

			this.actionDebugFlags.push({name: 'Delta multiplayer x0.5', fn: () => {
				this.game.deltaMultiplier = 0.5;
		   	}});

			this.actionDebugFlags.push({name: 'Delta multiplayer  1x', fn: () => {
				this.game.deltaMultiplier = 1;
		   	}});

			this.actionDebugFlags.push({name: 'Delta multiplayer 2x', fn: () => {
				this.game.deltaMultiplier = 2;
		   	}});
			this.onPressed(UserInput.DEBUGGER, () => {
				this.enabled = true;
			});
		}
	}
	private onPressed(input: UserInput, handler: () => void) {
		this.keyHandlers.push([input, handler]);
		this.game.input.onPressed(input, handler);
	}
	ngOnDestroy() {
		this.joinSubscription?.unsubscribe();

		for (const [input, handler] of this.keyHandlers) {
			this.game.input.offPressed(input, handler);
		}
	}
	ngOnInit(): void {
		if (BETA || MAPDEV) {
			this._enabled = this.storage.getBoolean('debugger-ui-enabled');
			this.x = this.storage.getInt('debugger-ui-x');
			this.y = this.storage.getInt('debugger-ui-y');
			this.correctWindow();
			this.applySettings();
		}
	}
	get style() {
		return {
			left: `${this.x}px`,
			top: `${this.y}px`,
		};
	}

	get enabled(): boolean {
		return (BETA || MAPDEV) && this._enabled;
	}
	set enabled(value: boolean) {
		if (BETA || MAPDEV) {
			this._enabled = value;
			this.storage.setBoolean('debugger-ui-enabled', value);
		}
	}
	disable() {
		this._enabled = false;
	}
	down(event: MouseEvent) {
		if (BETA || MAPDEV) {
			if (!this.enabled) return;
			event.preventDefault();
			event.stopPropagation();
			const target = event.target as HTMLDivElement;
			const bounds = target.getBoundingClientRect();
			this.point = point(event.clientX - bounds.left, event.clientY - bounds.top);
		}
	}
	touchDown(event: TouchEvent) {
		if (BETA || MAPDEV) {
			if (!this.enabled) return;
			event.preventDefault();
			event.stopPropagation();
			const target = event.target as HTMLDivElement;
			const bounds = target.getBoundingClientRect();
			this.point = point(event.touches[0].clientX - bounds.left, event.touches[0].clientY - bounds.top);
		}
	}
	@HostListener('window:mousemove', ['$event'])
	move(event: MouseEvent) {
		if (!this.enabled || !this.point) return;

		this.x = event.clientX - this.point.x;
		this.y = event.clientY - this.point.y;
	}
	@HostListener('window:touchmove', ['$event'])
	touchMove(event: TouchEvent) {
		if (!this.enabled || !this.point) return;

		this.x = event.touches[0].clientX - this.point.x;
		this.y = event.touches[0].clientY - this.point.y;
	}
	@HostListener('window:mouseup')
	@HostListener('window:touchend')
	@HostListener('window:resize')
	cancel() {
		this.correctWindow();
		this.point = undefined;
	}
	correctWindow = () => {
		if (BETA || MAPDEV) {
			if (!this.wnd) {
				return;
			}
			const rect = this.wnd.nativeElement.getBoundingClientRect();
			const ww = Math.round(window.innerWidth - rect.width);
			const hh = Math.round(window.innerHeight - rect.height);
			if (this.x > ww) {
				this.x = clamp(ww, 0, ww);
			}
			if (this.y > hh) {
				this.y = clamp(hh, 0, hh);
			}
			if (this.x < 0) {
				this.x = 0;
			}
			if (this.y < 0) {
				this.y = 0;
			}
			this.storage.setInt('debugger-ui-x', this.x);
			this.storage.setInt('debugger-ui-y', this.y);
		}
	};
	getBooleanOption(booleanFlag: keyof DebugFlags) {
		return this.game.__debug[booleanFlag] ? 'active' : '';
	}
	getBooleanOption2(booleanFlag: boolean) {
		return booleanFlag ? 'active' : '';
	}
	toggleBooleanOption(booleanFlag: keyof DebugFlags) {
		if (BETA || MAPDEV) {
			const requiresShowHelpers: (keyof DebugFlags)[] = ['id', 'interact', 'trigger', 'collider', 'bounds', 'cover'];

			(this.game.__debug[booleanFlag] as any) = !this.game.__debug[booleanFlag];
			if (requiresShowHelpers.includes(booleanFlag) && (this.game.__debug[booleanFlag] as any)) {
				this.game.__debug.showHelpers = true;
			}
			// if (booleanFlag === 'showHelpers' && !(this.game.debug[booleanFlag] as any)) {
			// 	for (const helper of requiresShowHelpers) {
			// 		(this.game.debug[helper] as any) = false;
			// 	}
			// }
			this.applySettings();
			this.game.saveDebug();
		}
	}
	applySettings() {
		if (BETA || MAPDEV) {
			document.documentElement.style.filter = this.game.__debug.grayscale ? 'grayscale(100%)' : '';
		}
	}
}
