import {
	Component, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef, HostListener, ChangeDetectionStrategy
} from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { BsModalService } from 'ngx-bootstrap/modal';
import * as lang from '../../../client/localization/langTradeModal';
import { definedLocalization } from '../../../client/gameUtils';
import {
	MINIMAP_SCALE, REGION_HEIGHT, REGION_WIDTH, SECOND, tileHeight, tileWidth
} from '../../../common/constants';
import {
	toWorldX, toWorldY, worldToMiniMapX, worldToMiniMapY
} from '../../../common/positionUtils';
import { createCanvas } from 'canvas';
import { attachDebugMethod, clamp,  distance, point } from '../../../common/utils';
import { MapPoint, MinimapPoint, Point } from '../../../common/interfaces/interfaces';
import {
	faCrosshairs, faMagnifyingGlassMinus, faMagnifyingGlassPlus, faTimes
} from '../../../generated/fa-icons';
import { disableImageSmoothing, drawScaled } from '../../../common/canvasUtils';
import { mockPaletteManager } from '../../../common/paletteManager';
import { Rect } from '../../../tools/types';
import { rect } from '../../../common/rect';
import * as sprites from '../../../generated/sprites';
import { ContextSpriteBatch } from '../../../graphics/contextSpriteBatch';
import { TRANSPARENT, WHITE } from '../../../common/colors';
import { drawText, measureText } from '../../../graphics/spriteFont';
import { fontPal } from '../../../common/fonts';
import { commonPalettes } from '../../../graphics/graphicsUtils';
import { modalMobileFix } from '../../../client/clientUtils';
//import { FixLengthArray } from '../../../common/utilClasses';

const DEV = DEVELOPMENT && false;
interface MinimapStore {
	x: number;
	y: number;
	s: number;
}

const cache = new Map<MapPoint, HTMLCanvasElement>();
const textCache = new Map<string, HTMLCanvasElement>();
const cordsCache = new Map<string, MinimapStore>();

const MAP_ICONS = new Map<MapPoint, [sprites.ColorExtra, number]>([
	[MapPoint.Saloon, [sprites.icons$map_saloon, 0/* palette index */] ],
	[MapPoint.PartyHouse, [sprites.icons$map_partyHouse, 0] ],
	[MapPoint.Jail, [sprites.icons$map_jail, 0] ],
	[MapPoint.Nitro, [sprites.icons$map_npcNitro, 0] ],
	[MapPoint.Caps, [sprites.icons$map_npcCaps, 0] ],
	[MapPoint.PartyIsland, [sprites.icons$map_partyIsland, 0] ],
	[MapPoint.Bridge, [sprites.icons$map_bridge, 0] ],
	[MapPoint.Park, [sprites.icons$map_park, 0] ],
	[MapPoint.Spawn, [sprites.icons$map_spawn, 0] ],
	[MapPoint.Docks, [sprites.icons$map_docks, 0] ],
	[MapPoint.MilitaryBase, [sprites.icons$map_militarybase, 0] ],
	[MapPoint.GraveyardSaloon, [sprites.icons$map_graveyard2, 0] ],
	[MapPoint.Raiders, [sprites.icons$map_raiders, 0] ],
	[MapPoint.Ghouls, [sprites.icons$map_ghouls, 0] ],
	[MapPoint.Farm, [sprites.icons$map_farm, 0] ],
	[MapPoint.ElectroStation, [sprites.icons$map_electrostation, 0] ],
	[MapPoint.GraveyardPark, [sprites.icons$map_graveyard, 0] ],
	[MapPoint.HouseInterior, [sprites.icons$map_randomHouse, 0] ],
	[MapPoint.Sewers, [sprites.icons$map_sewers, 0] ],
	[MapPoint.Camp, [sprites.icons$map_camp, 0] ],
	[MapPoint.Stable, [sprites.icons$map_stable, 0] ],
	[MapPoint.TrainStation, [sprites.icons$map_trainstation, 0] ],
	[MapPoint.Special, [sprites.icons$map_raiders, 0] ],
	[MapPoint.Motel, [sprites.icons$map_partyHouse, 0] ],
]);

@Component({
	selector: 'game-map-modal',
	styleUrls: ['game-map-modal.scss'],
	templateUrl: 'game-map-modal.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class GameMapModal implements OnInit, OnDestroy {
	@ViewChild('ref', { static: true }) ref!: ElementRef<HTMLDivElement>;
	@ViewChild('canvas', { static: true }) canvasEl!: ElementRef<HTMLCanvasElement>;
	private ZOOMS = [1, 2, 4, 6];
	readonly iconPlus = faMagnifyingGlassPlus;
	readonly iconMinus = faMagnifyingGlassMinus;
	readonly iconClose = faTimes;
	readonly iconCenter = faCrosshairs;
	private _scale = 4;
	readonly lang = lang;
	private readonly imageMap = new Map<string, HTMLImageElement | null | HTMLCanvasElement>();
	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	private subscriptions: Subscription[] = [];
	private loadingCanvas: HTMLCanvasElement;
	private failedCanvas!: HTMLCanvasElement;
	private offset = point(0, 0);
	private readonly ICON_SIZE = 64;
	lastMouseDown?: Point;
	hover = point(0, 0);
	private lastDistance?: number;
	private disableWalker = () => true;
	private lastTouchScale?: number;
	private points: Point[] = [];
	private redraw = true;
	private readonly theme = {
		colorHex: {
			main: '#33d72f',
			background: '#0f240e',
			black: '#000000',
			white: '#ffffff',
		},
		color: {
			main: 0x33d72fff,
		}
	};

	private pointsCache: {
		ref: MinimapPoint[] | undefined;
		rects: Rect[];
		active: boolean[];
	} = {
			ref: undefined,
			active: [],
			rects: []
		};
	//private ghosting = new FixLengthArray<HTMLCanvasElement>(5);

	constructor(private game: PonyTownGame, public modalService: BsModalService) {
		this.loadingCanvas = this.drawTemplate('Loading...');
		this.failedCanvas = this.drawTemplate('Failed');
		attachDebugMethod('gameMap', this);

	}
	ngOnInit() {
		this.game.input.addWalkDisabler(this.disableWalker);
		this.subscriptions.push(this.game.onFrame.subscribe(() => this.draw()));
		this.center();
		const data = cordsCache.get(this.game.__map.minimap.name);
		if (data) {
			this.offset.x = data.x;
			this.offset.y = data.y;
			this.scale = data.s;
		}
		this.draw();
		modalMobileFix(this);
	}
	drawTemplate(text: string) {
		const canvas = createCanvas(REGION_WIDTH, REGION_HEIGHT);
		const ctx = canvas.getContext('2d')!;
		ctx.fillStyle = this.theme.colorHex.background;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = ctx.strokeStyle = this.theme.colorHex.main;
		ctx.strokeRect(0, 0, canvas.width, canvas.height);
		ctx.fillText(text, 32, 32);
		return canvas;
	}


	ngOnDestroy() {
		this.game.input.removeWalkDisabler(this.disableWalker);
		for (const sub of this.subscriptions) {
			sub.unsubscribe();
		}
		this.game.onInterface.next(undefined);
		this.notify.emit();
		this.close.emit();
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
	findClosesZoomIndex(number: number) {
		const indexOf = this.ZOOMS.indexOf(number);
		if (indexOf === -1) {
			for (let i = this.ZOOMS.length; i >= 0; i--) {
				const prev = this.ZOOMS[i];
				if (number >= prev) {
					return i;
				}
			}
		}
		return indexOf;
	}
	get location() {
		return this.game.__map.minimap.enforcePoint || this.game.__player || point(0, 0);
	}
	draw = () => {
    	if (!this.redraw && !DEVELOPMENT)
       	  return;
		this.redraw = false;
		const rect = this.r.getBoundingClientRect();
		const canvas = this.canvas;
		const width = canvas.width = rect.width - 2;
		const height = canvas.height = rect.height - 2;

		const {
			wMax, hMax, regionHeight, regionWidth, regionsX, regionsY
		} = this.getAndCorrectValues(width, height);
		const xOff = this.offset.x = clamp(this.offset.x, 0, wMax);
		const yOff = this.offset.y = clamp(this.offset.y, 0, hMax);

		const rx = regionsX * REGION_WIDTH / MINIMAP_SCALE;
		const ry = regionsY * REGION_HEIGHT / MINIMAP_SCALE;

		const player = this.game.__player;

		const ctx = canvas.getContext('2d')!;
		disableImageSmoothing(ctx);
		if (!player) {
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			return;
		}

		const point = this.location;

		const sx = worldToMiniMapX(point.x);
		const sy = worldToMiniMapY(point.y);

		const xOffC = xOff % REGION_WIDTH;
		const yOffC = yOff % REGION_HEIGHT;
		const xOffs = xOff * this.scale;
		const yOffs = yOff * this.scale;
		for (let y = 0; y < height + yOffs; y += regionHeight) {
			for (let x = 0; x < width + xOffs; x += regionWidth) {
				const xo = x + xOffs;
				const yo = y + yOffs;
				const cmx = this.getChunkX(xo / this.scale);
				const cmy = this.getChunkY(yo / this.scale);
				if (cmx < 0 || cmy < 0 || cmx >= rx || cmy >= ry)
					continue;

				const xoc = (x - (xOffC * this.scale));
				const yoc = (y - (yOffC * this.scale));
				const data = this.getChunk(cmx, cmy);
				if (data) {
					ctx.drawImage(data, xoc, yoc, regionWidth, regionHeight);
				} else {
					ctx.drawImage(this.loadingCanvas, xoc, yoc, regionWidth, regionHeight);
				}
			}
		}
		this.drawPoint(ctx, (sx - xOff) * this.scale, (sy - yOff) * this.scale);
		for (const { x, y } of this.points) {
			const xx = (worldToMiniMapX(x) - xOff) * this.scale;
			const yy = (worldToMiniMapY(y) - yOff) * this.scale;
			this.drawPoint(ctx, xx, yy);
		}
		const b = this.getPointsBounds();
		if (b.ref) {
			for (let i = 0; i < b.ref.length; i++) {
				const point = b.ref[i];
				const iconScale = (this.ICON_SIZE * 0.5) / this.scale;
				const xx = ((worldToMiniMapX(point.x) - xOff) * this.scale) - iconScale;
				const yy = ((worldToMiniMapY(point.y) - yOff) * this.scale) - iconScale;
				this.drawIcon(ctx, xx, yy, point.type, b.active[i], point.name);
			}
		}

		// for (let i = 0; i < this.ghosting.length; i++) {
		// 	ctx.drawImage(this.ghosting.at(i), 0, 0);
		// }
		// const canvasFade = createCanvas(this.canvas.width, this.canvas.height);
		// const ctxFade = canvasFade.getContext('2d')!;
		// const imageData = ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
		// for (let i = 0; i < imageData.data.length; i+= 4) {
		// 	imageData.data[i + 3] = 32;
		// }
		// ctxFade.putImageData(imageData, 0, 0);
		// this.ghosting.push(canvasFade);
	};
	fromCacheIcon(type: MapPoint) {
		let canvas = cache.get(type);
		if (canvas) {
			return canvas;
		}
		const icon = MAP_ICONS.get(type) || [];
		const sprite = icon[0] ? icon[0] : sprites.missing_texture;
		const spriteRenderable = sprite.color!;

		canvas = createCanvas(spriteRenderable?.w || 16, spriteRenderable?.h || 16);

		const batch = new ContextSpriteBatch(canvas);
		batch.start(sprites.paletteSpriteSheet, TRANSPARENT);

		const palettes = sprite!.palettes!;
		const selectedPalette = palettes[icon[1] ?? 0];
		const palette = mockPaletteManager.addArray(selectedPalette || palettes![0]);
		batch.drawSprite(spriteRenderable, WHITE, palette, 0, 0);
		batch.end();
		cache.set(type, canvas);
		return canvas;
	}

	getAndCorrectValues(
		width: number, height: number): {wMax: number, hMax: number, regionHeight: number,
			regionWidth: number, regionsX: number, regionsY: number
		} {
		const regionHeight = REGION_HEIGHT * this.scale;
		const regionWidth = REGION_WIDTH * this.scale;
		const minimapScale = MINIMAP_SCALE * this.scale;

		const regionsX = this.game.__map.minimap.regionsX;
		const regionsY = this.game.__map.minimap.regionsY;

		const wMax = (((regionsX * regionWidth) / minimapScale) - (width / this.scale));
		const hMax = (((regionsY * regionHeight) / minimapScale) - (height / this.scale));
		if (wMax < 0) {
			const v = 1.01 + (Math.abs(wMax) / width);
			this._scale *= v;
			return this.getAndCorrectValues(width, height);
		}
		if (hMax < 0) {
			const v = 1.01 + (Math.abs(hMax) / height);
			this._scale *= v;
			return this.getAndCorrectValues(width, height);
		}

		return { wMax, hMax, regionHeight, regionWidth, regionsX, regionsY };
	}

	private drawPoint(ctx: CanvasRenderingContext2D, x: number, y: number) {
		ctx.fillStyle = this.theme.colorHex.main;
		ctx.fillRect(x - 12.5, y - 12.5, 25, 25);

		ctx.fillStyle = this.theme.colorHex.background;
		ctx.fillRect(x - 5, y - 5, 10, 10);

		ctx.fillStyle = this.theme.colorHex.white;
		ctx.strokeRect(x - 13, y - 13, 26, 26);
	}

	private drawIcon(
		ctx: CanvasRenderingContext2D, x: number, y: number, type: MapPoint, active: boolean,
		name?: string
	) {
		const buffer = this.fromCacheIcon(type);
		const size = active ? this.ICON_SIZE * 1.1 : this.ICON_SIZE;
		const offset = active ? this.ICON_SIZE * 0.05 : 0;
		// ctx.fillStyle = '#29ad26';
		// ctx.fillRect(x - offset - 1, y - offset - 1, size + 1, size + 1);
		// ctx.fillStyle = '#000000ff';
		// ctx.fillRect(x - offset, y - offset, size, size);
		ctx.drawImage(buffer, x - offset, y - offset, size, size);
		if (active && name) {
			const textCanvas = this.getText(name);
			ctx.fillStyle = this.theme.colorHex.main;
			const xx = (x + size / 2) - (textCanvas.width / 2) - 4;
			const yy = y - textCanvas.height + 10;
			const textOffset = 25;


			ctx.fillRect(
				xx - 4, yy - offset - 4 - textOffset, textCanvas.width + 8, textCanvas.height + 8
			);
			ctx.fillStyle = this.theme.colorHex.background;
			ctx.fillRect(
				xx - 2, yy - offset - 2 - textOffset, textCanvas.width + 4, textCanvas.height + 4
			);

			ctx.drawImage(textCanvas, xx, yy - offset - textOffset);
		}
	}

	getText(text: string) {
		let canvas = textCache.get(text);
		if (canvas) {
			return canvas;
		}
		const font = fontPal;
		const { h, w } = measureText(text, font);
		const textCanvas = createCanvas(w, h);
		const batch = new ContextSpriteBatch(textCanvas);
		batch.start(sprites.paletteSpriteSheet, TRANSPARENT);
		drawText(batch, text, font, this.theme.color.main, 0, 0, {
			palette: commonPalettes.mainFont.white
		});
		batch.end();

		canvas = drawScaled(textCanvas, 2);
		textCache.set(text, canvas);
		return canvas;
	}

	touchDown(event: TouchEvent) {
		event.preventDefault();
		event.stopPropagation();
		this.lastMouseDown = point(event.touches[0].clientX, event.touches[0].clientY);
		const xx = this.screenToWorldX(event.touches[0].clientX);
		const yy = this.screenToWorldY(event.touches[0].clientY);
		this.checkHovers(xx, yy);
	}

	@HostListener('window:resize')
	resize() {
		this.redraw = true;
	}
	@HostListener('window:touchmove', ['$event'])
	touchMove(event: TouchEvent) {
		if (event.touches[0] && event.touches[1]) {
			const { x, y } = this.canvas.getBoundingClientRect();
			const X0 = event.touches[0].pageX - x;
			const Y0 = event.touches[0].pageY - y;
			const X1 = event.touches[1].pageX - x;
			const Y1 = event.touches[1].pageY - y;
			const X0w = toWorldX(X0);
			const Y0w = toWorldY(Y0);
			const X1w = toWorldX(X1);
			const Y1w = toWorldY(Y1);

			const dist = distance(point(X0w, Y0w), point(X1w, Y1w));

			const minX = Math.min(X0, X1);
			const maxX = Math.max(X0, X1);

			const minY = Math.min(Y0, Y1);
			const maxY = Math.max(Y0, Y1);

			const cx = minX + ((maxX - minX) / 2);
			const cy = minY + ((maxY - minY) / 2);

			if (this.lastDistance) {
				const scale = dist / this.lastDistance * 10;
				if (this.lastTouchScale && Math.abs(scale - this.lastTouchScale) > 0.1) {
					const s = scale - this.lastTouchScale;
					this.lastTouchScale = scale;
					this.setZoom(this.scale + s, cx, cy);
				} else if (!this.lastTouchScale) {
					this.lastTouchScale = scale;
				}
			} else {
				this.lastDistance = dist;
			}
		} else {
			this.lastTouchScale = undefined;
		 	this.lastDistance = undefined;
		}

		if (this.lastMouseDown) {
			this.offset.x -= (event.touches[0].clientX - this.lastMouseDown.x) / this.scale;
			this.offset.y -= (event.touches[0].clientY - this.lastMouseDown.y) / this.scale;
			this.lastMouseDown.x = event.touches[0].clientX;
			this.lastMouseDown.y = event.touches[0].clientY;
			this.saveCache();
		}
		this.redraw = true;
	}
	getChunkX(x: number) {
		return Math.floor(Math.floor(x) / REGION_WIDTH) * REGION_WIDTH;
	}
	getChunkY(y: number) {
		return Math.floor(Math.floor(y) / REGION_HEIGHT) * REGION_HEIGHT;
	}
	getChunk(x: number, y: number) {
		const key = `${x}-${y}`;
		const obj = this.imageMap.get(key);
		if (obj) {
			return obj;
		}
		if (obj === null) {
			return undefined;
		}
		this.imageMap.set(key, null);
		this.game.__model.getMapTile(this.game.__map.minimap.name, x, y).then(img => {
			this.redraw = true;
			if (DEV) {
				const image = createCanvas(REGION_WIDTH, REGION_HEIGHT);
				const ctx = image.getContext('2d')!;
				ctx.drawImage(img, 0, 0, image.width, image.height);
				ctx.fillStyle = ctx.strokeStyle = '#54bb2d';
				ctx.strokeRect(0, 0, image.width, image.height);

				ctx.font = '30px Arial';
				ctx.fillText(`${x} ${y}`, 10, 25);
				ctx.strokeStyle = this.theme.colorHex.black;
				ctx.strokeText(`${x} ${y}`, 10, 25);
				ctx.fillStyle = ctx.strokeStyle = this.theme.colorHex.white;
				ctx.strokeRect(image.width, 0, image.width, image.height);
				ctx.strokeRect(0, image.height, image.width, image.height);
				this.imageMap.set(key, image);
			} else {
				this.imageMap.set(key, img);
			}

		}).catch(() => {
			this.imageMap.set(key, this.failedCanvas);
			this.redraw = true;
			setTimeout(() => {
				this.imageMap.delete(key);
				this.redraw = true;
			}, SECOND * 10);
		});
		return undefined;
	}
	get canvas(){
		return this.canvasEl.nativeElement;
	}
	get r() {
		return this.ref.nativeElement;
	}
	@HostListener('window:touchup')
	@HostListener('window:mouseup')
	mouseUp() {
		this.lastMouseDown = undefined;
	}
	mouseDown(mouseEvent: MouseEvent) {
		this.lastMouseDown = point(mouseEvent.pageX, mouseEvent.pageY);
	}
	screenToWorldX(x: number) {
		return toWorldX((x / this.scale) + this.offset.x) * MINIMAP_SCALE;
	}
	screenToWorldY(y: number) {
		return toWorldY((y / this.scale) + this.offset.y) * MINIMAP_SCALE;
	}
	moveMouse(mouseEvent: MouseEvent) {
		const { x, y } = this.canvas.getBoundingClientRect();
		this.hover.x = this.screenToWorldX(mouseEvent.pageX - x);
		this.hover.y = this.screenToWorldY(mouseEvent.pageY - y);
		// this.points[0] = this.hover;
		if (this.lastMouseDown) {
			const { x, y } = this.lastMouseDown;
			const xx = mouseEvent.pageX - x;
			const yy = mouseEvent.pageY - y;
			this.lastMouseDown.x = mouseEvent.pageX;
			this.lastMouseDown.y = mouseEvent.pageY;
			this.offset.x -= (xx / this.scale);
			this.offset.y -= (yy / this.scale);
			this.saveCache();
			this.redraw = true;
		}
		this.checkHovers(this.hover.x, this.hover.y);
	}
	checkHovers(x: number, y: number) {
		const b = this.getPointsBounds();
		if (b.ref) {
			for (let i = 0; i < b.rects.length; i++) {
				const rect = b.rects[i];
				const temp = b.active[i];
				b.active[i] = this.pointInRect(x, y, rect);
				if (b.active[i] !== temp) {
					this.redraw = true;
				}
			}
		}
	}
	pointInRect(x: number, y: number, rect: Rect) {
		const scale = (this.ICON_SIZE * 0.01) / (this.scale / MINIMAP_SCALE);
		const value =  x > (rect.x - scale * 2) && x < (rect.x + rect.w + scale) &&
			y > (rect.y - scale * 2) && y < (rect.y + rect.h + scale);
		return value;
	}
	scroll(event: WheelEvent) {
		const { x, y } = this.canvas.getBoundingClientRect();
		const s = event.deltaY / (512 / this.scale);
		const xx = (event.pageX - x);
		const yy = (event.pageY - y);
		this.setZoom(this.scale - s, xx, yy);
	}
	set scale(value: number) {
		this._scale = clamp(value, this.ZOOMS[0], this.ZOOMS[this.ZOOMS.length - 1]);
	}
	get scale() {
		return this._scale;
	}
	get flicker() {
		return !this.game.settings.browser.disableFlashes;
	}
	getPointsBounds() {
		if (this.game.__map.minimap.points) {
			if (this.game.__map.minimap.points !== this.pointsCache.ref) {
				this.pointsCache.ref = this.game.__map.minimap.points;
				const sizeX = toWorldX(this.ICON_SIZE);
				const sizeY = toWorldY(this.ICON_SIZE);
				this.pointsCache.rects = this.game.__map.minimap.points
					.map(e => rect(e.x, e.y, sizeX, sizeY));
				this.pointsCache.active = this.game.__map.minimap.points.map(() => false);
			}


		} else {
			if (this.pointsCache.ref) {
				this.pointsCache.ref = undefined;
				this.pointsCache.rects.length = 0;
				this.pointsCache.active.length = 0;
			}
		}
		return this.pointsCache;
	}
	center() {
		this.offset.x = (((this.location.x * this.scale) * ((tileWidth / this.scale) / 4)) -
			((window.innerWidth / this.scale) * 0.9) / 2);
		this.offset.y = (((this.location.y * this.scale) * ((tileHeight / this.scale) / 4)) -
			((window.innerHeight / this.scale) * 0.9) / 2);
		this.redraw = true;
	}
	setZoom(scale: number, x?: number, y?: number) {
		const currentScale = this.scale;
		this.scale = scale;
		const { width, height } = this.canvas.getBoundingClientRect();

		const changed = this.scale / currentScale;
		const c = Math.abs(changed - 1);
		x = x ?? width / 2;
		y = y ?? height / 2;
		if (this.scale > currentScale) {
			this.offset.x += (x / this.scale) * c;
			this.offset.y += (y / this.scale) * c;
		} else {
			this.offset.x -= (x / this.scale) * c;
			this.offset.y -= (y / this.scale) * c;
		}
		this.redraw = true;
		this.saveCache();
	}
	zoomIn() {
		const index = this.findClosesZoomIndex(this.scale);
		const value = this.ZOOMS[index + 1];
		if (value) {
			this.setZoom(value);
		}
	}
	zoomOut() {
		const index = this.findClosesZoomIndex(this.scale);
		const value = this.ZOOMS[index - 1];
		if (value) {
			this.setZoom(value);
		}
	}
	saveCache() {
		cordsCache.set(this.game.__map.minimap.name, {
			x: this.offset.x,
			y: this.offset.y,
			s: this.scale,
		});
	}
}

