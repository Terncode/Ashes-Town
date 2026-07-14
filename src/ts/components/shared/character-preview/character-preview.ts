import {
	Component, Input, ElementRef, AfterViewInit, OnDestroy, NgZone, ViewChild, OnChanges, HostListener, ChangeDetectionStrategy
} from '@angular/core';
import { PonyInfo } from '../../../common/interfaces/interfaces';
import { toPalette } from '../../../common/ponyInfo';
import { GRASS_COLOR, TRANSPARENT } from '../../../common/colors';
import {
	createCanvas, disableImageSmoothing, getPixelRatio, resizeCanvas, resizeCanvasWithRatio
} from '../../../common/canvasUtils';
import { BLINK_FRAMES } from '../../../client/ponyUtils';
import { ContextSpriteBatch } from '../../../graphics/contextSpriteBatch';
import { colorToCSS } from '../../../common/color';
import { drawNamePlate, commonPalettes, DrawNameFlags, drawCM } from '../../../graphics/graphicsUtils';
import { drawPony } from '../../../client/ponyDraw';
import { paletteSpriteSheet } from '../../../generated/sprites';
import { replaceEmojis } from '../../../common/emoji';
import { clamp } from '../../../common/utils';
import { longHoldItems, minLongSize } from '../../../common/entities';
import { defaultDrawPonyOptions, PonyState } from '../../../common/ponyHelpers';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';

const DEFAULT_STATE = new PonyState();
const DEFAULT_OPTIONS = defaultDrawPonyOptions();

@Component({
	selector: 'character-preview',
	template: '<canvas class="rounded" #canvas></canvas>',
	styles: [`:host { display: block; } canvas { width: 100%; height: 100%; }`],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class CharacterPreview implements OnDestroy, OnChanges, AfterViewInit {
	@Input() scale = 3;
	@Input() name?: string;
	@Input() tag?: string;
	@Input() pony?: PonyInfo;
	@Input() state? = new PonyState();
	@Input() noBackground = false;
	@Input() noOutline = false;
	@Input() noShadow = false;
	@Input() extra = false;
	@Input() passive = false;
	@Input() blinks = true;
	@Input() renderCm = false;
	@Input() options = DEFAULT_OPTIONS;
	@ViewChild('canvas', { static: true }) canvas!: ElementRef;
	private batch?: ContextSpriteBatch;
	private nameBatch?: ContextSpriteBatch;
	private frame = 0;
	private lastFrame = 0;
	private initialized = false;
	private nextBlink = performance.now() + 2000;
	private blinkFrame = -1;
	constructor(private zone: NgZone) {
	}
	ngAfterViewInit() {
		return loadAndInitSpriteSheets()
			.then(() => this.initialized = true)
			.then(() => this.ngOnChanges());
	}
	ngOnDestroy() {
		cancelAnimationFrame(this.frame);
	}
	ngOnChanges() {
		if (!this.frame) {
			this.zone.runOutsideAngular(() => this.frame = requestAnimationFrame(this.onFrame));
		}
	}
	@HostListener('window:resize')
	redraw() {
		this.tryDraw();
	}
	blink() {
		this.nextBlink = performance.now();
	}
	private onFrame = () => {
		if (this.passive && this.initialized) {
			this.frame = 0;
			this.tryDraw();
			return;
		}

		this.frame = requestAnimationFrame(this.onFrame);

		const now = performance.now();

		if ((now - this.lastFrame) > (1000 / 24)) {
			if (this.blinks) {
				if (this.blinkFrame === -1) {
					if (this.nextBlink < now) {
						this.blinkFrame = 0;
					}
				} else {
					this.blinkFrame++;

					if (this.blinkFrame >= BLINK_FRAMES.length) {
						this.nextBlink = now + Math.random() * 2000 + 3000;
						this.blinkFrame = -1;
					}
				}

				if (this.state) {
					this.state.blinkFrame = this.blinkFrame === -1 ? 1 : BLINK_FRAMES[this.blinkFrame];
				}
			}

			this.lastFrame = now;
			this.tryDraw();
		}
	};
	private tryDraw() {
		try {
			this.draw();
		} catch { }
	}
	private draw() {
		if (!this.initialized)
			return;

		const canvas = this.canvas.nativeElement as HTMLCanvasElement;

		const state = this.state || DEFAULT_STATE;
		const { width, height } = canvas.getBoundingClientRect();
		const c = (size: number) => state.holding && longHoldItems.has(state.holding.type) ? clamp(width, minLongSize, Number.MAX_SAFE_INTEGER) : size;
		resizeCanvasWithRatio(canvas, c(width), c(height), false);

		const scale = this.scale * getPixelRatio();
		const bufferWidth = Math.round(canvas.width / scale);
		const bufferHeight = Math.round(canvas.height / scale);

		if (!bufferWidth || !bufferHeight)
			return;

		this.batch = this.batch || new ContextSpriteBatch(createCanvas(bufferWidth, bufferHeight));
		resizeCanvas(this.batch.canvas, bufferWidth, bufferHeight);

		const x = Math.round(bufferWidth / 2);
		const y = Math.round(bufferHeight / 2 + 28);

		if (this.pony) {
			this.batch.start(paletteSpriteSheet, this.noBackground ? TRANSPARENT : GRASS_COLOR);

			try {
				const options = { ...this.options, shadow: !this.noShadow, extra: !!this.extra };
				drawPony(this.batch, toPalette(this.pony), this.state || DEFAULT_STATE, x, y, options);
			} catch (e) {
				console.error(e);
			}

			this.batch.end();
		}

		const viewContext = canvas.getContext('2d');

		if (!viewContext)
			return;

		disableImageSmoothing(viewContext);

		if (this.noBackground) {
			viewContext.clearRect(0, 0, canvas.width, canvas.height);
		}

		viewContext.save();
		viewContext.scale(scale, scale);

		// draw outline
		if (this.pony && this.noShadow && this.noBackground && !this.noOutline) {
			for (let x = -1; x <= 1; x++) {
				for (let y = -1; y <= 1; y++) {
					viewContext.drawImage(this.batch.canvas, x, y);
				}
			}

			viewContext.globalCompositeOperation = 'source-in';
			viewContext.fillStyle = colorToCSS(GRASS_COLOR);
			viewContext.fillRect(0, 0, viewContext.canvas.width, viewContext.canvas.height);
			viewContext.globalCompositeOperation = 'source-over';
		}

		viewContext.drawImage(this.batch.canvas, 0, 0);
		viewContext.restore();

		if (this.renderCm && this.pony?.cm) {
			drawCM(viewContext, 53 * scale, 2 * scale, 2 * scale, this.pony?.cm);
		}
		// draw name plate
		if (!this.noShadow && this.name) {
			const name = replaceEmojis(this.name);
			const scale = 2 * getPixelRatio();
			const nameBufferWidth = Math.round(canvas.width / scale);
			const a = 100;
			this.nameBatch = this.nameBatch || new ContextSpriteBatch(createCanvas(nameBufferWidth, a));
			resizeCanvas(this.nameBatch.canvas, nameBufferWidth, a);
			this.nameBatch.start(paletteSpriteSheet, TRANSPARENT);
			drawNamePlate(this.nameBatch, name, nameBufferWidth / 2, 11, DrawNameFlags.None, commonPalettes, this.tag);

			// if (this.state?.health && this.state?.health !== -1) {
			// 	const h = nameBufferWidth / 2;
			// 	const [ax, ay, bx, by] = getHealthBarRect(h, 25);
			// 	drawHealthBar(this.nameBatch, false, this.state?.health, ax - 12, ay, bx, by);
			// }
			this.nameBatch.end();
			viewContext.save();
			viewContext.scale(scale, scale);
			viewContext.drawImage(this.nameBatch.canvas, 0, 10);
			viewContext.restore();

		}
	}
}
