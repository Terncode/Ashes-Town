import { Component, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef, HostListener } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { BsModalService } from 'ngx-bootstrap/modal';
import * as lang from '../../../client/localization/langTradeModal';
import { definedLocalization } from '../../../client/gameUtils';
import { MINIMAP_SCALE, REGION_HEIGHT, REGION_WIDTH, SECOND, tileHeight, tileWidth } from '../../../common/constants';
import { worldToMiniMapX, worldToMiniMapY } from '../../../common/positionUtils';
import { createCanvas } from 'canvas';
import { attachDebugMethod, clamp, point } from '../../../common/utils';
import { Point } from '../../../common/interfaces';
import { symGameMap } from '../../../common/symbols';
//import { FixLengthArray } from '../../../common/utilClasses';

@Component({
	selector: 'game-map-modal',
	styleUrls: ['game-map-modal.scss'],
	templateUrl: 'game-map-modal.pug',
})
export class gameMapModal implements OnInit, OnDestroy {
	@ViewChild('ref', { static: true }) ref!: ElementRef<HTMLDivElement>;
	@ViewChild('canvas', { static: true }) canvasEl!: ElementRef<HTMLCanvasElement>;
	readonly lang = lang;
	private readonly imageMap = new Map<string, HTMLImageElement | null>();
	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	private subscriptions: Subscription[] = [];
	private loadingCanvas: HTMLCanvasElement;
	private point = point(0, 0);
	lastMouseDown?: Point;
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

		this.subscriptions.push(this.game.onLeft.subscribe(() => this.close.emit()));
		this.subscriptions.push(this.game.onFrame.subscribe(() => this.draw()));
		this.point.x = (this.location.x * (tileWidth / 4)) - (window.innerWidth * 0.9) / 2;
		this.point.y = (this.location.y * (tileHeight / 4) - (window.innerHeight * 0.9) / 2);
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

	get location() {
		return this.game[symGameMap].minimap.enforcePoint || this.game.player || point(0, 0);
	}
	draw = () => {
		const rect = this.r.getBoundingClientRect();
		const canvas = this.canvas;
		const width = canvas.width = rect.width - 2;
		const height = canvas.height = rect.height - 2;
		const xOff = this.point.x = clamp(this.point.x, 0, ((this.game[symGameMap].minimap.regionsX * REGION_WIDTH) / MINIMAP_SCALE) - width);
		const yOff = this.point.y = clamp(this.point.y, 0, ((this.game[symGameMap].minimap.regionsY * REGION_HEIGHT) / MINIMAP_SCALE) - height);

		const player = this.game.player;

		const ctx = canvas.getContext('2d')!;
		if (!player) {
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			return;
		}

		const point = this.location;

		const sx = worldToMiniMapX(point.x);
		const sy = worldToMiniMapY(point.y);

		const xOffC = xOff % REGION_WIDTH;
		const yOffC = yOff % REGION_HEIGHT;

		for (let y = 0; y < height + yOff; y += REGION_HEIGHT) {
			for (let x = 0; x < width + xOff; x += REGION_WIDTH) {
				const cmx = this.getChunkX(x + xOff);
				const cmy = this.getChunkY(y + yOff);

				const data = this.getChunk(cmx, cmy);
				if (data) {
					ctx.drawImage(data, x - xOffC, y - yOffC);
				} else {
					ctx.drawImage(this.loadingCanvas, x - xOffC, y - yOffC);
				}
			}
		}

		ctx.fillStyle = '#54bb2d';
		ctx.fillRect(sx - xOff - 5, sy - yOff - 5, 10, 10);
		ctx.fillStyle = '#000000';
		ctx.fillRect(sx - xOff - 2, sy - yOff - 2, 4, 4);
		ctx.fillStyle = '#FFFFFF';
		ctx.strokeRect(sx - xOff - 6, sy - yOff - 6, 12, 12);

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
	touchDown(event: TouchEvent) {
		event.preventDefault();
		event.stopPropagation();
		this.lastMouseDown = point(event.touches[0].clientX, event.touches[0].clientY);
	}
	@HostListener('window:touchmove', ['$event'])
	touchMove(event: TouchEvent) {

		if (this.lastMouseDown) {
			this.point.x -= event.touches[0].clientX - this.lastMouseDown.x;
			this.point.y -= event.touches[0].clientY - this.lastMouseDown.y;
			this.lastMouseDown.x = event.touches[0].clientX;
			this.lastMouseDown.y = event.touches[0].clientY;
		}
	}
	getChunkX(x: number) {
		return Math.floor(x / REGION_WIDTH) * REGION_WIDTH;
	}
	getChunkY(y: number) {
		return Math.floor(y / REGION_HEIGHT) * REGION_HEIGHT;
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
			this.imageMap.set(key, img);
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
			this.point.x -= xx;
			this.point.y -= yy;
		}
	}
}

