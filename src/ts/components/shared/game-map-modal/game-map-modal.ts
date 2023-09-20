import { Component, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef, HostListener } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { BsModalService } from 'ngx-bootstrap/modal';
import * as lang from '../../../client/localization/langTradeModal';
import { definedLocalization } from '../../../client/gameUtils';
import { MINIMAP_SCALE, REGION_HEIGHT, REGION_WIDTH, SECOND, tileHeight, tileWidth } from '../../../common/constants';
import { worldToMiniMapX, worldToMiniMapY } from '../../../common/positionUtils';
import { createCanvas } from 'canvas';
import { attachDebugMethod, clamp, distance, point } from '../../../common/utils';
import { Point } from '../../../common/interfaces';
import { symGameMap } from '../../../common/symbols';
import { faMinus, faPlus } from '../../../generated/fa-icons';
import { disableImageSmoothing } from '../../../common/canvasUtils';
//import { FixLengthArray } from '../../../common/utilClasses';

@Component({
	selector: 'game-map-modal',
	styleUrls: ['game-map-modal.scss'],
	templateUrl: 'game-map-modal.pug',
})
export class gameMapModal implements OnInit, OnDestroy {
	@ViewChild('ref', { static: true }) ref!: ElementRef<HTMLDivElement>;
	@ViewChild('canvas', { static: true }) canvasEl!: ElementRef<HTMLCanvasElement>;
	private ZOOMS = [1, 2, 4, 8, 16];
	readonly iconPlus = faPlus;
	readonly iconMinus = faMinus;
	private _scale = 8;
	readonly lang = lang;
	private readonly imageMap = new Map<string, HTMLImageElement | null | HTMLCanvasElement>();
	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	private subscriptions: Subscription[] = [];
	private loadingCanvas: HTMLCanvasElement;
	private point = point(0, 0);
	lastMouseDown?: Point;
	private lastDistance?: number;
	private disableWalker = () => true;
	//private ghosting = new FixLengthArray<HTMLCanvasElement>(5);

	constructor(private game: PonyTownGame, public modalService: BsModalService) {
		this.loadingCanvas = createCanvas(REGION_WIDTH, REGION_HEIGHT);
		attachDebugMethod('gameMap', this);
	}
	ngOnInit() {
		this.game.input.addWalkDisabler(this.disableWalker);
		const ctx = this.loadingCanvas.getContext('2d')!;
		ctx.fillStyle = '#000000';
		ctx.fillRect(0, 0, this.loadingCanvas.width, this.loadingCanvas.height);
		ctx.fillStyle = ctx.strokeStyle = '#54bb2d';
		ctx.strokeRect(0, 0, this.loadingCanvas.width, this.loadingCanvas.height);
		ctx.fillText('Loading', 10, 10);
		ctx.fillStyle = ctx.strokeStyle = '#FFFFFF';
		ctx.strokeRect(this.loadingCanvas.width, 0, this.loadingCanvas.width, this.loadingCanvas.height);
		ctx.strokeRect(0, this.loadingCanvas.height, this.loadingCanvas.width, this.loadingCanvas.height);

		this.subscriptions.push(this.game.onLeft.subscribe(() => this.close.emit()));
		this.subscriptions.push(this.game.onFrame.subscribe(() => this.draw()));
		this.point.x = (((this.location.x * this.scale) * ((tileWidth / this.scale) / 4)) - ((window.innerWidth / this.scale) * 0.9) / 2);
		this.point.y = (((this.location.y * this.scale) * ((tileHeight / this.scale) / 4)) - ((window.innerHeight / this.scale) * 0.9) / 2);
		this.draw();
		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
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

		const regionHeight = REGION_HEIGHT * this.scale;
		const regionWidth = REGION_WIDTH * this.scale;
		const minimapScale = MINIMAP_SCALE * this.scale;

		const wMax = (((this.game[symGameMap].minimap.regionsX * regionWidth) / minimapScale) - (width / this.scale));
		const hMax = (((this.game[symGameMap].minimap.regionsY * regionHeight) / minimapScale) - (height / this.scale));
		const xOff = this.point.x = clamp(this.point.x, 0, wMax);
		const yOff = this.point.y = clamp(this.point.y, 0, hMax);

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
	private drawPoint(ctx: CanvasRenderingContext2D, x: number, y: number) {
		ctx.fillStyle = '#54bb2d';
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
			const X0 = x - event.touches[0].clientX;
			const Y0 = y - event.touches[0].clientY;
			const X1 = x - event.touches[1].clientX;
			const Y1 = y - event.touches[1].clientY;

			const dist = distance(point(X0, Y0), point(X1, Y1));

			const minX = Math.min(X0, X1);
			const maxX = Math.max(X0, X1);

			const minY = Math.min(Y0, Y1);
			const maxY = Math.max(Y0, Y1);

			const xx = minX + ((maxX - minX) / 2);
			const yy = minY + ((maxY - minY) / 2);
			if (typeof this.lastDistance === 'number') {
				const currentScale = this.scale;
				const zooming = dist > this.lastDistance;
				const scale = dist / this.lastDistance / 16;
				this.scale += (zooming ? scale : -scale);

				const changed = this.scale / currentScale;
				const c = Math.abs(changed - 1);
				if (scale < 0) {
					this.point.x += (xx / this.scale) * c;
					this.point.y += (yy / this.scale) * c;
				} else {
					this.point.x -= (xx / this.scale) * c;
					this.point.y -= (yy / this.scale) * c;
				}
			}
			this.lastDistance = dist;
		} else {
			this.lastDistance = undefined;
		}

		if (this.lastMouseDown) {
			this.point.x -= (event.touches[0].clientX - this.lastMouseDown.x) / this.scale;
			this.point.y -= (event.touches[0].clientY - this.lastMouseDown.y) / this.scale;
			this.lastMouseDown.x = event.touches[0].clientX;
			this.lastMouseDown.y = event.touches[0].clientY;
		}
	}
	getChunkX(x: number) {
		return Math.floor(Math.round(x) / REGION_WIDTH) * REGION_WIDTH;
	}
	getChunkY(y: number) {
		return Math.floor(Math.round(y) / REGION_HEIGHT) * REGION_HEIGHT;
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
			if (DEVELOPMENT) {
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
	moveMouse(mouseEvent: MouseEvent) {
		if (this.lastMouseDown) {
			const { x, y } = this.lastMouseDown;
			const xx = mouseEvent.pageX - x;
			const yy = mouseEvent.pageY - y;
			this.lastMouseDown.x = mouseEvent.pageX;
			this.lastMouseDown.y = mouseEvent.pageY;
			this.point.x -= (xx / this.scale);
			this.point.y -= (yy / this.scale);
		}
	}
	scroll(event: WheelEvent) {
		const { x, y } = this.canvas.getBoundingClientRect();
		const currentScale = this.scale;
		const s = event.deltaY / 512;
		const xx = (event.pageX - x);
		const yy = (event.pageY - y);
		this.scale -= s;
		const changed = this.scale / currentScale;
		const c = Math.abs(changed - 1);
		if (s < 0) {
			this.point.x += (xx / this.scale) * c;
			this.point.y += (yy / this.scale) * c;
		} else {
			this.point.x -= (xx / this.scale) * c;
			this.point.y -= (yy / this.scale) * c;
		}
	}
	set scale(value: number) {
		this._scale = clamp(value, this.ZOOMS[0], this.ZOOMS[this.ZOOMS.length - 1]);
	}
	get scale() {
		return this._scale;
	}
	nextZoom(scale: number) {
		const currentScale = this.scale;
		this.scale = scale;
		const { width, height } = this.canvas.getBoundingClientRect();

		const changed = this.scale / currentScale;
		const c = Math.abs(changed - 1);
		if (this.scale > currentScale) {
			this.point.x += (width / 2 / this.scale) * c;
			this.point.y += (height / 2 / this.scale) * c;
		} else {
			this.point.x -= (width / 2 / this.scale) * c;
			this.point.y -= (height / 2 / this.scale) * c;
		}
	}
	zoomIn() {
		const index = this.findClosesZoomIndex(this.scale);
		const value = this.ZOOMS[index + 1];
		if (value) {
			this.nextZoom(value);
		}
	}
	zoomOut() {
		const index = this.findClosesZoomIndex(this.scale);
		const value = this.ZOOMS[index - 1];
		if (value) {
			this.nextZoom(value);
		}
	}
}

