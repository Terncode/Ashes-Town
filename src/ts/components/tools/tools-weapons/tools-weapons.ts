import { Component, ElementRef, HostListener, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { createCanvas } from 'canvas';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';
import { createPony, ensurePonyInfoDecoded } from '../../../client/pony';
import { drawPony } from '../../../client/ponyDraw';
import { resizeCanvasWithRatio, getPixelRatio, resizeCanvas, disableImageSmoothing } from '../../../common/canvasUtils';
import { GRASS_COLOR, GREEN, RED } from '../../../common/colors';
//import { OFFLINE_PONY } from '../../../common/constants';
import { createAnEntity, getEntityTypeName } from '../../../common/entities';
import { getHitboxBounds } from '../../../common/entities/entityUtils';
import { defaultWorldState, DrawPonyOptions, Point, WeaponDescriptionMelee } from '../../../common/interfaces/interfaces';
import { defaultDrawPonyOptions, PonyState } from '../../../common/ponyHelpers';
import { holdWeapons } from '../../../common/weapons';
import { faHome } from '../../../client/icons';
import { paletteSpriteSheet } from '../../../generated/sprites';
import { ContextSpriteBatch } from '../../../graphics/contextSpriteBatch';
import * as sprites from '../../../generated/sprites';
import { drawOutlineRect } from '../../../graphics/graphicsUtils';
import { toScreenX, toScreenY, toWorldX, toWorldY } from '../../../common/positionUtils';
import { clamp, point } from '../../../common/utils';
import { mockPaletteManager } from '../../../common/paletteManager';

const DEFAULT_STATE = new PonyState();
const DEFAULT_OPTIONS = defaultDrawPonyOptions();

@Component({
	selector: 'tools-weapons',
	templateUrl: 'tools-weapons.pug',
	styles: [`:host { display: block; } canvas { width: 100%; height: 400px; }`],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ToolsWeapons implements OnInit {
	@ViewChild('canvas', { static: true }) canvas!: ElementRef;
	readonly homeIcon = faHome;
	heldWeapons = Array.from(holdWeapons).map(e => e[1])
	_scale = 5;
	private batch?: ContextSpriteBatch;
	ponyWeapon = createPony(0, 0, "JAzO5f//AQC//93u//+zmW3/1ryR//Plq/+3w9H//6UA/yc4X///////Blur/3io3v97ApUAcAAIxAsoAEAZmZwABgADLhgEVWaMCVokMAiMiIEJXgABBJigJqqABBigLqruAGWgAAACAAEIAA5AAAADMwADAAAwADMw", mockPaletteManager.addArray(sprites.defaultPalette), mockPaletteManager);
	ponyEnemy = createPony(0, 0, "JBTPz8///7UA/3d3g/9kZGT/l5eX/3l5ef85LSL/9Lgm/1hHOf/f39//Tk5O/62trf9PT0//UFBQ/zVzLv/Mr2//dHJW/31kUP94doP/aWt0/3+wlQhwAAmCAQADygAT/4AADwAAHqw1QhSm/mAypS/iQwpSk+QABlmIh0ZHABOBDQBqGEY/4UTBbGu+FAB6JCgl6fAigEnOmH4BDEYx+IEA4EKEYy5ABwGYZhnP+AACAANAAHgFAApQAKApQFKAoAFKABQ=", mockPaletteManager.addArray(sprites.defaultPalette), mockPaletteManager);
	initialized = false;
	hovering = -1;
	_selected = -1;
	moving?: Point;
	private offset = point(-40, 0); 
	ngOnInit () {
		loadAndInitSpriteSheets().then(() => {
			ensurePonyInfoDecoded(this.ponyEnemy);
			ensurePonyInfoDecoded(this.ponyWeapon);

			this.ponyEnemy.ponyState = {...DEFAULT_STATE };
			this.ponyWeapon.drawingOptions = { ...DEFAULT_OPTIONS, flipped: true };
			this.initialized = true;
			this.draw();
		});
	}
	set scale(value: number) {
		this._scale = value;
		this.draw();
	}
	get scale() {
		return this._scale;
	}

	@HostListener('window:mousemove', ['$event'])
	mouseMove(event: MouseEvent) {
		if (this.moving) {
			const xx = this.moving.x - event.x;
			const yy = this.moving.y - event.y;
			this.moving.x = event.x;
			this.moving.y = event.y;
			this.offset.x -= xx / this._scale;
			this.offset.y -= yy / this._scale;
			this.draw();
		}
	}
	@HostListener('window:mouseup')
	mouseUp() {
		this.moving = undefined;
	}
	mouseDown(event: MouseEvent) {
		this.moving = point(event.x, event.y)
	}

	@HostListener('window:resize')
	resize() {
		this.draw();
	}
	getName(type: number) {
		return getEntityTypeName(type)
	}
	private draw() {
		if (!this.initialized)
			return;

		const canvas = this.canvas.nativeElement as HTMLCanvasElement;

		const state: PonyState = {...DEFAULT_STATE, holding: this.selected === -1 ? undefined : createAnEntity(this.heldWeapons[this.selected].entityType, 0, 0,0,{}, mockPaletteManager, defaultWorldState) };
		const { width, height } = canvas.getBoundingClientRect();
		resizeCanvasWithRatio(canvas, width, height, false);

		const scale = this._scale * getPixelRatio();
		const bufferWidth = Math.round(canvas.width / scale);
		const bufferHeight = Math.round(canvas.height / scale);

		if (!bufferWidth || !bufferHeight)
			return;

		this.batch = this.batch || new ContextSpriteBatch(createCanvas(bufferWidth, bufferHeight));
		resizeCanvas(this.batch.canvas, bufferWidth, bufferHeight);

		const x = Math.round(bufferWidth / 2);
		const y = Math.round(bufferHeight / 2 + 28);

		this.batch.start(paletteSpriteSheet, GRASS_COLOR);

		if (this.ponyWeapon.__palettePonyInfo) {
			const options: DrawPonyOptions = { ...DEFAULT_OPTIONS };
			drawPony(this.batch, this.ponyWeapon.__palettePonyInfo!, state, x, y, options);
		}

		this.ponyWeapon.x = toWorldX(x);
		this.ponyWeapon.y = toWorldY(y);
		const hitBox = getHitboxBounds(this.ponyWeapon.x, this.ponyWeapon.y, this.ponyWeapon.state, this.heldWeapons[this.selected] && this.heldWeapons[this.selected].entityType);
		if (hitBox) {
			drawOutlineRect(this.batch, GREEN, hitBox.hitbox);
			this.batch.drawRect(RED, hitBox.anchor.x - 2, hitBox.anchor.y - 2, 4, 4);
		}

		if (this.ponyWeapon.__palettePonyInfo) {
			this.batch.save();
			const xx = (x + this.offset.x) * -1;
			const yy = y + this.offset.y;
			this.batch.scale(-1, 1);

		 	drawPony(this.batch, this.ponyEnemy.__palettePonyInfo!, this.ponyEnemy.ponyState, xx, yy, this.ponyEnemy.drawingOptions);
			this.batch.restore();
		}
	
		this.batch.end();

		const viewContext = canvas.getContext('2d');

		if (!viewContext)
			return;

		disableImageSmoothing(viewContext);

		
		viewContext.save();
		viewContext.scale(scale, scale);
		
		viewContext.drawImage(this.batch.canvas, 0, 0);
		viewContext.restore();
		

	}
	get selected() {
		return this._selected;
	}
	set selected(value: number) {
		this._selected = value;
		this.draw();
	}
	get currentWeapon()  {
		return this.heldWeapons[this.selected] as (WeaponDescriptionMelee | undefined);
	}

	get x() {
		return toScreenX(this.currentWeapon!.hitBox.rect.x);
	}
	set x(value: number) {
		this.currentWeapon!.hitBox.rect.x = toWorldX(value);
		this.draw();
	}

	get y() {
		return toScreenY(this.currentWeapon!.hitBox.rect.y);
	}
	set y(value: number) {
		this.currentWeapon!.hitBox.rect.y = toWorldY(value);
		this.draw();
	}

	get w() {
		return toScreenX(this.currentWeapon!.hitBox.rect.w);
	}
	set w(value: number) {
		this.currentWeapon!.hitBox.rect.w = toWorldX(value);
		this.draw();
	}

	get h() {
		return toScreenY(this.currentWeapon!.hitBox.rect.h);
	}
	set h(value: number) {
		this.currentWeapon!.hitBox.rect.h = toWorldY(value);
		this.draw();
	}

	get ax() {
		return toScreenX(this.currentWeapon!.hitBox.anchor.x);
	}
	set ax(value: number) {
		this.currentWeapon!.hitBox.anchor.x = toWorldX(value);
		this.draw();
	}

	get ay() {
		return toScreenY(this.currentWeapon!.hitBox.anchor.y);
	}
	set ay(value: number) {
		this.currentWeapon!.hitBox.anchor.y = toWorldY(value);
		this.draw();
	}
	cycleWeapon(cycle: number) {
		let selected = this.selected + cycle;
		if (selected < 0) {
			selected = this.heldWeapons.length - 1;
		}
		this.selected = clamp(selected, 0, this.heldWeapons.length - 1);
	}

	getHitBox() {
		const hitBox = this.currentWeapon!.hitBox;
		const x = toScreenX(hitBox.rect.x);
		const y = toScreenY(hitBox.rect.y);
		const w = toScreenX(hitBox.rect.w);
		const h = toScreenY(hitBox.rect.h);
		const ax = toScreenX(hitBox.anchor.x);
		const ay = toScreenY(hitBox.anchor.y);

		return `.setHitBox(${x}, ${y}, ${w}, ${h}, point(${ax}, ${ay}))`;
	}
}
