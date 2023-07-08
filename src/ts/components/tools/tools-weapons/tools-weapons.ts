import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { createCanvas } from 'canvas';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';
import { createPony } from '../../../client/pony';
import { drawPony } from '../../../client/ponyDraw';
import { resizeCanvasWithRatio, getPixelRatio, resizeCanvas, disableImageSmoothing } from '../../../common/canvasUtils';
import { GRASS_COLOR, GREEN, RED } from '../../../common/colors';
import { OFFLINE_PONY } from '../../../common/constants';
import { createAnEntity, getEntityTypeName } from '../../../common/entities';
import { getHitboxBounds } from '../../../common/entityUtils';
import { defaultWorldState, DrawPonyOptions, PonyState, WeaponDescriptionMelee } from '../../../common/interfaces';
import { defaultPonyState, defaultDrawPonyOptions } from '../../../common/ponyHelpers';
import { createDefaultPony, mockPaletteManager, toPalette } from '../../../common/ponyInfo';
import { holdWeapons } from '../../../common/weapons';
import { faHome } from '../../../generated/fa-icons';
import { paletteSpriteSheet } from '../../../generated/sprites';
import { ContextSpriteBatch } from '../../../graphics/contextSpriteBatch';
import * as sprites from '../../../generated/sprites';
import { drawOutlineRect } from '../../../graphics/graphicsUtils';
import { toScreenX, toScreenY, toWorldX, toWorldY } from '../../../common/positionUtils';
import { clamp } from '../../../common/utils';

const DEFAULT_STATE = defaultPonyState();
const DEFAULT_OPTIONS = defaultDrawPonyOptions();

@Component({
	selector: 'tools-weapons',
	templateUrl: 'tools-weapons.pug',
	styles: [`:host { display: block; } canvas { width: 100%; height: 400px; }`],
})
export class ToolsWeapons implements OnInit {
	@ViewChild('canvas', { static: true }) canvas!: ElementRef;
	readonly homeIcon = faHome;
	heldWeapons = Array.from(holdWeapons).map(e => e[1])
	scale = 3;
	private batch?: ContextSpriteBatch;
	ponyInfo = createDefaultPony();
	ponyObj = createPony(0, 0, OFFLINE_PONY, mockPaletteManager.addArray(sprites.defaultPalette), mockPaletteManager);
	initialized = false;
	hovering = -1;
	_selected = -1;
	ngOnInit () {
		loadAndInitSpriteSheets().then(() => {
			this.initialized = true;
			this.draw();
		});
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

		const scale = this.scale * getPixelRatio();
		const bufferWidth = Math.round(canvas.width / scale);
		const bufferHeight = Math.round(canvas.height / scale);

		if (!bufferWidth || !bufferHeight)
			return;

		this.batch = this.batch || new ContextSpriteBatch(createCanvas(bufferWidth, bufferHeight));
		resizeCanvas(this.batch.canvas, bufferWidth, bufferHeight);

		const x = Math.round(bufferWidth / 2);
		const y = Math.round(bufferHeight / 2 + 28);

		if (this.ponyInfo) {
			this.batch.start(paletteSpriteSheet,  GRASS_COLOR);

			try {
				const options: DrawPonyOptions = { ...DEFAULT_OPTIONS};
				drawPony(this.batch, toPalette(this.ponyInfo), state, x, y, options);
			} catch (e) {
				console.error(e);
			}

			this.ponyObj.x = toWorldX(x);
			this.ponyObj.y = toWorldY(y);
			const hitBox = getHitboxBounds(this.ponyObj, this.heldWeapons[this.selected] && this.heldWeapons[this.selected].entityType);
			if (hitBox) {
				drawOutlineRect(this.batch, GREEN, hitBox[0]);
				this.batch.drawRect(RED, hitBox[1].x - 2, hitBox[1].y - 2, 4, 4);
			}

			this.batch.end();
		}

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
