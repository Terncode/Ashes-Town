import {	AfterViewInit, Component, ElementRef, Input, ViewChild } from '@angular/core';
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
export class EntityBox implements AfterViewInit {
	@ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
	@Input() type = 0;
	@Input() size = 128;
	@Input() background: string | undefined;

	constructor(private game: PonyTownGame) {}
	ngAfterViewInit() {
		if (this.type !== 0 && this.type !== item.type && this.type !== PONY_TYPE) {
			this.draw();
		}
	}
	draw() {
		const canvas = this.canvas;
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
				entity.x += toWorldX(this.size / 2 - 2 - center.x);
				entity.y += toWorldY(this.size / 2 - center.y);
				entity.draw(batch, { ...defaultDrawOptions, shadowColor: TRANSPARENT });
			}
		});
		if (this.background) {
			context.fillStyle = this.background;
			context.fillRect(0, 0, canvas.width, canvas.height);
		}
		context.drawImage(buffer, 0, 0);
	}
	get style() {
		return {width: `${this.size}px`, height: `${this.size}px`};
	}
	get canvas() {
		return this.canvasRef.nativeElement;
	}
}
