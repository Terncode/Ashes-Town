import { Component, ElementRef, Input, OnDestroy, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { disableImageSmoothing } from '../../../common/canvasUtils';
import { CreateInventoryItem, InventoryItem as InvItem, Point } from '../../../common/interfaces/interfaces';
import * as sprites from '../../../generated/sprites';
import { ContextSpriteBatch } from '../../../graphics/contextSpriteBatch';
import { TRANSPARENT, WHITE } from '../../../common/colors';
import { createPalette } from '../../../graphics/paletteManager';
import { createCanvas } from '../../../common/canvasUtils';
import { getInventoryItemById } from '../../../common/inventory';
import { point } from '../../../common/utils';
import { mockPaletteManager } from '../../../common/paletteManager';

const missingTexture = sprites.missing_texture;

const cache = new Map<String, HTMLCanvasElement>();
@Component({
	selector: 'inventory-item',
	templateUrl: 'inventory-item.pug',
	styleUrls: ['inventory-item.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class InventoryItem implements  OnInit, OnDestroy {
	private ICON_SIZE = 16;
	@Input() item?: InvItem;
	@Input() advancedTooltip = false;
	@Input() showTooltip = true;
	@ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;
	@ViewChild('tooltip', { static: true }) tooltipDiv!: ElementRef<HTMLDivElement>;
	tooltip?: Point;

	private drawableItem: Pick<CreateInventoryItem, 'icon'> = {
		icon: {
			sprite: missingTexture,
		}
	};
	private itemRef: CreateInventoryItem | undefined;

	constructor() {
	}
	ngOnInit(): void {
		this.draw();
		if (this.item) {
			this.itemRef  = getInventoryItemById(this.item.id);
		}
	}
	ngOnDestroy(): void {
		//throw new Error('Method not implemented.');
	}
	draw() {
		const canvas = this.canvas.nativeElement;
		const context = canvas.getContext('2d');
		if (!context)
			return;

		this.ensureDrawable();
		disableImageSmoothing(context!);
		const { width, height } = canvas;

		context.save();


		context.clearRect(0, 0, width, height);

		const id = this.item?.id || '<unknown>';
		let buffer = cache.get(id);
		if (!buffer) {
			buffer =  createCanvas(this.ICON_SIZE, this.ICON_SIZE);

			const batch = new ContextSpriteBatch(buffer);
			batch.start(sprites.paletteSpriteSheet, TRANSPARENT);

			const icon = this.drawableItem.icon!;
			const getX = (sprite: sprites.Sprite, offset = 0) => Math.round((15 -  ((sprite && sprite.w) || 0)) / 2) + offset;
			const getY = (sprite: sprites.Sprite, offset = 0) => Math.round((15 -  ((sprite && sprite.h) || 0)) / 2) + offset;
			if (icon.spriteAnimated) {
				const animated = icon.spriteAnimated;
				const palette = createPalette(animated.palette);
				const sprite = animated.frames[0];
				const x = getX(sprite, icon.offset && icon.offset.x);
				const y = getY(sprite, icon.offset && icon.offset.y);
				batch.drawSprite(icon.spriteAnimated.frames[0], WHITE, palette, x, y);
			} if (icon.sprite) {
				const sprite = icon.sprite.color || sprites.missing_texture.color;
				const x = getX(sprite, icon.offset && icon.offset.x);
				const y = getY(sprite, icon.offset && icon.offset.y);
				const palettes = icon.sprite.palettes!;
				const selectedPalette = icon.palletIndex ? palettes[icon.palletIndex] : palettes[0];
				const palette = mockPaletteManager.addArray(selectedPalette || palettes![0]);
				batch.drawSprite(sprite, WHITE, palette, x, y);
			}
			batch.end();
			cache.set(id, buffer);
		}

		context.drawImage(buffer, 0, 0, width, height);
	}

	private ensureDrawable() {
		if (this.item) {
			const invItem = getInventoryItemById(this.item.id);
			if (invItem) {
				this.drawableItem.icon = invItem.icon;
			}
		}
	}
	get quantity() {
		return (this.item && this.item.quantity) || 1;
	}
	mouseOver(mouseEvent: MouseEvent) {
		this.tooltip = point(mouseEvent.x, mouseEvent.y);
	}
	mouseLeave() {
		this.tooltip = undefined;
	}
	get renderDamage() {
		return this.itemRef && this.item && this.itemRef.maxDurability && this.item.damage;
	}
	get damagePercentage() {
		return (this.item!.damage! / this.itemRef!.maxDurability!);
	}
	get damageStyle() {
		const percentage = this.damagePercentage;
		const r = Math.round(255 - percentage * 255);
		const g = Math.round(percentage * 255);

		return {
			width: `${Math.round(percentage * 100)}%`,
			backgroundColor: `rgb(${r}, ${g}, 64)`,
		};
	}

	get additionalInfo() {
		if (this.renderDamage) {
			return `Durability: ${this.item!.damage} / ${this.itemRef!.maxDurability}`;
		}
		return '';
	}
}
