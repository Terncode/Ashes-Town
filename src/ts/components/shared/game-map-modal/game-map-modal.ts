import { Component, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef, HostListener } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { BsModalService } from 'ngx-bootstrap/modal';
import * as lang from '../../../client/localization/langTradeModal';
import { definedLocalization } from '../../../client/gameUtils';
import { MINIMAP_SCALE, REGION_HEIGHT, REGION_WIDTH, SECOND, tileHeight, tileWidth } from '../../../common/constants';
import { toWorldX, toWorldY, worldToMiniMapX, worldToMiniMapY } from '../../../common/positionUtils';
import { createCanvas } from 'canvas';
import { attachDebugMethod, clamp,  distance,  point } from '../../../common/utils';
import { Point } from '../../../common/interfaces/interfaces';
import { symGameMap } from '../../../common/symbols';
import { faMagnifyingGlassMinus, faMagnifyingGlassPlus, faTimes } from '../../../generated/fa-icons';
import { disableImageSmoothing } from '../../../common/canvasUtils';
//import { FixLengthArray } from '../../../common/utilClasses';

const DEV = DEVELOPMENT && false;

@Component({
	selector: 'game-map-modal',
	styleUrls: ['game-map-modal.scss'],
	templateUrl: 'game-map-modal.pug',
})
export class gameMapModal implements OnInit, OnDestroy {
	@ViewChild('ref', { static: true }) ref!: ElementRef<HTMLDivElement>;
	@ViewChild('canvas', { static: true }) canvasEl!: ElementRef<HTMLCanvasElement>;
	private ZOOMS = [1, 2, 4, 6];
	readonly iconPlus = faMagnifyingGlassPlus;
	readonly iconMinus = faMagnifyingGlassMinus;
	readonly iconClose = faTimes;
	private _scale = 4;
	readonly lang = lang;
	private readonly imageMap = new Map<string, HTMLImageElement | null | HTMLCanvasElement>();
	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	private subscriptions: Subscription[] = [];
	private loadingCanvas: HTMLCanvasElement;
	private failedCanvas!: HTMLCanvasElement;
	private offset = point(0, 0);
	lastMouseDown?: Point;
	hover = point(0, 0);
	private lastDistance?: number;
	private disableWalker = () => true;
	private lastTouchScale?: number;
	private points: Point[] = [];

	//private ghosting = new FixLengthArray<HTMLCanvasElement>(5);

	constructor(private game: PonyTownGame, public modalService: BsModalService) {
		this.loadingCanvas = this.drawTemplate('Loading...');
		this.failedCanvas = this.drawTemplate('Failed');
		attachDebugMethod('gameMap', this);
	}
	ngOnInit() {
		this.game.input.addWalkDisabler(this.disableWalker);
		this.subscriptions.push(this.game.onFrame.subscribe(() => this.draw()));
		this.offset.x = (((this.location.x * this.scale) * ((tileWidth / this.scale) / 4)) - ((window.innerWidth / this.scale) * 0.9) / 2);
		this.offset.y = (((this.location.y * this.scale) * ((tileHeight / this.scale) / 4)) - ((window.innerHeight / this.scale) * 0.9) / 2);
		this.draw();
		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => {
			this.notify.emit();
		}, 250);
	}
	drawTemplate(text: string) {
		const canvas = createCanvas(REGION_WIDTH, REGION_HEIGHT);
		const ctx = canvas.getContext('2d')!;
		ctx.fillStyle = '#0f240e';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = ctx.strokeStyle = '#29ad26';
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
		return this.game[symGameMap].minimap.enforcePoint || this.game.player || point(0, 0);
	}
	draw = () => {
		const rect = this.r.getBoundingClientRect();
		const canvas = this.canvas;
		const width = canvas.width = rect.width - 2;
		const height = canvas.height = rect.height - 2;

		const { wMax, hMax, regionHeight, regionWidth, regionsX, regionsY } = this.getAndCorrectValues(width, height);
		const xOff = this.offset.x = clamp(this.offset.x, 0, wMax);
		const yOff = this.offset.y = clamp(this.offset.y, 0, hMax);

		const rx = regionsX * REGION_WIDTH / MINIMAP_SCALE;
		const ry = regionsY * REGION_HEIGHT / MINIMAP_SCALE;

		const player = this.game.player;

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
	getAndCorrectValues(width: number, height: number): {wMax: number, hMax: number, regionHeight: number, regionWidth: number, regionsX: number, regionsY: number} {
		const regionHeight = REGION_HEIGHT * this.scale;
		const regionWidth = REGION_WIDTH * this.scale;
		const minimapScale = MINIMAP_SCALE * this.scale;

		const regionsX = this.game[symGameMap].minimap.regionsX;
		const regionsY = this.game[symGameMap].minimap.regionsY;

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
		ctx.fillStyle = '#29ad26';
		ctx.fillRect(x - 5, y - 5, 10, 10);
		ctx.fillStyle = '#000000';

		ctx.fillRect(x - 2, y - 2, 4, 4);
		ctx.fillStyle = '#FFFFFF';
		ctx.strokeRect(x - 6, y - 6, 12, 12);
	}

	touchDown(event: TouchEvent) {
		event.preventDefault();
		event.stopPropagation();
		this.lastMouseDown = point(event.touches[0].clientX, event.touches[0].clientY);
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
		}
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
		this.game.model.getMapTile(this.game[symGameMap].minimap.name, x, y).then(img => {
			if (DEV) {
				const image = createCanvas(REGION_WIDTH, REGION_HEIGHT);
				const ctx = image.getContext('2d')!;
				ctx.drawImage(img, 0, 0, image.width, image.height);
				ctx.fillStyle = ctx.strokeStyle = '#54bb2d';
				ctx.strokeRect(0, 0, image.width, image.height);

				ctx.font = '30px Arial';
				ctx.fillText(`${x} ${y}`, 10, 25);
				ctx.strokeStyle = '#000000';
				ctx.strokeText(`${x} ${y}`, 10, 25);
				ctx.fillStyle = ctx.strokeStyle = '#FFFFFF';
				ctx.strokeRect(image.width, 0, image.width, image.height);
				ctx.strokeRect(0, image.height, image.width, image.height);
				this.imageMap.set(key, image);
			} else {
				this.imageMap.set(key, img);
			}

		}).catch(() => {
			this.imageMap.set(key, this.failedCanvas);
			setTimeout(() => {
				this.imageMap.delete(key);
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
		return toWorldX((x / this.scale) + this.offset.x) * MINIMAP_SCALE ;
	}
	screenToWorldY(y: number) {
		return toWorldY((y / this.scale) + this.offset.y) * MINIMAP_SCALE ;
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
		}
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
}

