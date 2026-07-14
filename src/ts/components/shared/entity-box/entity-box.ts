import { AfterViewInit, Component, ElementRef, Input, OnDestroy, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { disableImageSmoothing } from '../../../common/canvasUtils';
import { item } from '../../../common/entities';
import { PONY_TYPE } from '../../../common/constants';
import { AnimationCache, createAnimationCache } from '../../../client/draw';

const animatorCache = new Map<string, AnimationCache>();

@Component({
	selector: 'entity-box',
	templateUrl: 'entity-box.pug',
	styleUrls: ['entity-box.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class EntityBox implements AfterViewInit, OnDestroy {
	@ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
	_type = 0;
	@Input() resize = 1;
	@Input() background: string | undefined;
	@Input() _animate = false;
	_size = 128;
	private time = 0;
	private frame = 0;
	private animationCache: AnimationCache = { fps: 0, drawnFrames: []};
	now = performance.now();
	private ready = false;
	@Input() get type() {
		return this._type;
	}
	set type(value) {
		const oldValue = this._type;
		this._type = value;
		if (oldValue !== value) {
			this.createOrLoadFromCache();
		}
	}
	@Input() get size() {
		return this._size;
	}
	set size(value) {
		const oldValue = this._size;
		this._size = value;
		if (oldValue !== value) {
			this.createOrLoadFromCache();
		}
	}
	@Input() get animate() {
		return this._animate;
	}
	set animate(value) {
		this._animate = value;
		this.cancelFrame();
		if (value) {
			this.frame = requestAnimationFrame(this.drawAuto);
		}
	}
	private createOrLoadFromCache() {
		if (!this.type || !this.ready) return;
		const key = `${this.type}:${this.size}`;
		const cache = animatorCache.get(key);
		if (cache) {
			this.animationCache = cache;
		} else {
			this.animationCache = createAnimationCache(this.type, this.actualSize, this.actualSize, this.background);
			animatorCache.set(key, this.animationCache);
		}
		this.drawAuto();
	}

	ngAfterViewInit() {
		this.ready = true;
		this.createOrLoadFromCache();
		this.drawAuto();
	}
	ngOnDestroy () {
		this.cancelFrame();
	}
	drawAuto = () => {
		if (
			( this.type !== 0 && this.type !== item.type && this.type !== PONY_TYPE) || (this.type && this._animate)) {
			const now = performance.now();
			const delta = (now - this.now) / 1000;
			this.now = now;
			if (!this.resize || this.resize === 1) {
				this.draw(delta);
			} else {
				this.drawUpscaled(delta);
			}
		}
		this.cancelFrame();
		if (this._animate) {
			this.frame = requestAnimationFrame(this.drawAuto);
		}
	};
	private cancelFrame() {
		if (this.frame) {
			cancelAnimationFrame(this.frame);
			this.frame = 0;
		}
	}
	draw(delta: number, canvas?: HTMLCanvasElement) {
		if (!this.animationCache.drawnFrames[0]) return;
		canvas = canvas || this.canvas;
		const context = canvas.getContext('2d');
		if (!context)
			return;
		//disableImageSmoothing(context);
		this.time += delta;

		const frameNumber = Math.floor(this.time * this.animationCache.fps) % this.animationCache.drawnFrames.length;

		const img = this.animationCache.drawnFrames[frameNumber];
		if (img) {
			context.clearRect(0, 0, canvas.width, canvas.height);
			const min = Math.min(canvas.height, canvas.width);
			context.drawImage(img, 0, 0, min, min);
		}
	}
	drawUpscaled(delta: number) {
		const context = this.canvas.getContext('2d');
		if (!context)
			return;

		disableImageSmoothing(context);

		const canvas = document.createElement('canvas');
		canvas.width = this.actualSize;
		canvas.height = this.actualSize;

		this.draw(delta, canvas);
		if (this.background) {
			context.fillStyle = this.background;
			context.fillRect(0, 0, this.canvas.width, this.canvas.height);
		}
		context.drawImage(canvas, 0, 0, this.canvas.width, this.canvas.height);
	}
	get actualSize() {
		return this.size / this.resize;
	}
	get style() {
		return {width: `${this.size}px`, height: `${this.size}px`};
	}
	get canvas() {
		return this.canvasRef.nativeElement;
	}
}
