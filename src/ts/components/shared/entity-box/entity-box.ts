import {	AfterViewInit, Component, ElementRef, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { disableImageSmoothing } from '../../../client/canvasUtils';
import { PonyTownGame } from '../../../client/game';
import { createAnEntity, item } from '../../../common/entities';
import { mockPaletteManager } from '../../../common/ponyInfo';
import { centerPoint, rect } from '../../../common/rect';
import { drawCanvas } from '../../../graphics/contextSpriteBatch';
import * as sprites from '../../../generated/sprites';
import { toWorldX, toWorldY } from '../../../common/positionUtils';
import { defaultDrawOptions } from '../../../common/interfaces';
import { TRANSPARENT } from '../../../common/colors';
import { PONY_TYPE } from '../../../common/constants';

@Component({
	selector: 'entity-box',
	templateUrl: 'entity-box.pug',
	styleUrls: ['entity-box.scss'],
})
export class EntityBox implements AfterViewInit, OnChanges {
	@ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
	@Input() type = 0;
	@Input() size = 128;
	@Input() resize = 1;
	@Input() background: string | undefined;
	private _type = -1;
	constructor(private game: PonyTownGame) {}
	ngOnChanges(_changes: SimpleChanges): void {
		if (this._type !== -1) {
			this.drawAuto();
		}
	}
	ngAfterViewInit() {
		this.drawAuto();
	}
	drawAuto() {
		if (this.type !== this._type && this.type !== 0 && this.type !== item.type && this.type !== PONY_TYPE) {
			this._type = this.type;
			if (!this.resize || this.resize === 1) {
				this.draw();
			} else {
				this.drawUpscaled();
			}
		}
	}
	draw(canvas?: HTMLCanvasElement, drawBackground = true) {
		canvas = canvas || this.canvas;
		const context = canvas.getContext('2d');
		if (!context)
			return;

		context.save();
		context.clearRect(0, 0, canvas.width, canvas.height);
		disableImageSmoothing(context);
		const entity = createAnEntity(this.type, 0, 0, 0, {}, mockPaletteManager, this.game);
		const bounds = entity.bounds || rect(0, 0, 0, 0);
		const center = centerPoint(bounds);
		const buffer = drawCanvas(this.size, this.size, sprites.paletteSpriteSheet, undefined, batch => {
			if (entity.draw) {
				entity.x += toWorldX(canvas!.width / 2 - 2 - center.x);
				entity.y += toWorldY(canvas!.height / 2 - center.y);
				entity.draw(batch, { ...defaultDrawOptions, shadowColor: TRANSPARENT });
			}
		});
		if (drawBackground && this.background) {
			context.fillStyle = this.background;
			context.fillRect(0, 0, canvas.width, canvas.height);
		}

		context.drawImage(buffer, 0, 0);
		context.restore();
	}
	drawUpscaled() {
		const context = this.canvas.getContext('2d');
		if (!context)
			return;

		disableImageSmoothing(context);

		const canvas = document.createElement('canvas');
		canvas.width = this.size / this.resize;
		canvas.height = this.size / this.resize;
		this.draw(canvas, false);
		if (this.background) {
			context.fillStyle = this.background;
			context.fillRect(0, 0, this.canvas.width, this.canvas.height);
		}
		context.drawImage(canvas, this.resize, this.resize, this.size, this.size);
	}
	get style() {
		return {width: `${this.size}px`, height: `${this.size}px`};
	}
	get canvas() {
		return this.canvasRef.nativeElement;
	}
}
