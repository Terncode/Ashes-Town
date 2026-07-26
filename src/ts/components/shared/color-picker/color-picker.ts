import { Component, OnDestroy, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { clamp } from '../../../common/utils';
import { AgDragEvent } from '../directives/agDrag';
import { colorFromHSVA, colorNames, colorToCSS, colorToHexRGB, colorToHSVA, getAlpha, parseColor, parseColorFast } from '../../../common/color';


import { faChevronDown } from '../../../client/icons';

const SIZE = 175;

@Component({
	selector: 'color-picker',
	templateUrl: 'color-picker.pug',
	styleUrls: ['color-picker.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ColorPicker implements OnDestroy {
	readonly chevronIcon = faChevronDown;
	@Input() isOpen = false;
	@Input() isDisabled = false;
	@Input() disabledColor = '';
	@Input() color = '';
	@Input() indicatorColor = '';
	@Input() label?: string = undefined;
	@Input() labelledBy?: string = undefined;
	@Input() allowTransparent?: boolean = false;
	@Output() colorChange = new EventEmitter<string>();
	s = 0;
	v = 0;
	h = 0;
	t = 0;
	private lastColor = '';
	private hexNoTransparent = 'ffffff';
	private closeHandler = () => this.close();
	get inputColor() {
		return this.isDisabled && this.disabledColor ? this.disabledColor : this.color;
	}
	set inputColor(value) {
		if (!this.isDisabled) {
			this.color = value;
		}
	}
	get bg() {
		return colorToCSS(this.allowTransparent ? parseColor(this.inputColor) : parseColorFast(this.inputColor));
	}
	get svLeft() {
		this.updateRenderer();
		return this.s * 100;
	}
	get svTop() {
		this.updateRenderer();
		return (1 - this.v) * 100;
	}
	get hueTop() {
		this.updateRenderer();
		return this.h * 100 / 360;
	}
	get hue() {
		this.updateRenderer();
		return colorToCSS(colorFromHSVA(this.h, 1, 1, 1));
	}
	get transparent() {
		this.updateRenderer();
		return 100 - (this.t * 100);
	}
	get transparentGradient() {
		return `linear-gradient(#${this.hexNoTransparent}, transparent)`;
	}
	focus(e: Event) {
		this.isOpen = true;
		(e.target as HTMLInputElement).select();
	}
	dragSV({ event, x, y }: AgDragEvent) {
		event.preventDefault();

		this.updateRenderer();
		this.s = clamp(x / SIZE, 0, 1);
		this.v = 1 - clamp(y / SIZE, 0, 1);
		this.updateColor();
	}
	dragHue({ event, y }: AgDragEvent) {
		event.preventDefault();

		this.updateRenderer();
		this.h = clamp(360 * y / SIZE, 0, 360);
		this.updateColor();
	}
	dragTran({ event, y }: AgDragEvent) {
		event.preventDefault();

		this.updateRenderer();
		this.t = 1 - clamp(y / SIZE, 0, 1);
		this.updateColor(true);
	}
	updateRenderer() {
		if (this.lastColor !== this.color) {
			const parsedColor = this.allowTransparent ? parseColor(this.color) : parseColorFast(this.color);
			const { h, s, v } = colorToHSVA(parsedColor, this.h);
			this.h = h;
			this.s = s;
			this.v = v;
			if (this.allowTransparent) {
				this.t = getAlpha(parsedColor) / 255;
				this.hexNoTransparent = colorToHexRGB(parseColor(this.color));
			}
			this.lastColor = this.color;
		}
	}
	updateColor(changed = false) {
		const colorHSVA = colorFromHSVA(this.h, this.s, this.v, this.allowTransparent ? this.t : 1);
		const color = colorToHexRGB(colorHSVA, this.allowTransparent);
		changed = changed || this.color !== color;
		this.lastColor = this.color = color;
		if (this.allowTransparent) {
			this.hexNoTransparent = colorToHexRGB(colorHSVA, false);
		}
		if (changed) {
			this.colorChange.emit(this.color);
		}
	}
	inputChanged(value: string) {
		this.color = value;
		let color = this.color;
		if (this.color.length >= 6 && this.color.length <= 8  && !this.allowTransparent && !colorNames[color]) {
			color = colorToHexRGB(parseColorFast(this.color));
		}
		this.colorChange.emit(color);
	}
	stopEvent(e: Event) {
		e.stopPropagation();
		e.preventDefault();
	}
	open() {
		if (!this.isOpen) {
			this.isOpen = true;

			setTimeout(() => {
				if (this.isOpen) {
					document.addEventListener('mousedown', this.closeHandler);
					document.addEventListener('touchstart', this.closeHandler);
				}
			});
		}
	}
	close() {
		this.isOpen = false;
		document.removeEventListener('mousedown', this.closeHandler);
		document.removeEventListener('touchstart', this.closeHandler);
	}
	ngOnDestroy() {
		this.close();
	}
	toggleOpen() {
		if (!this.isDisabled) {
			if (this.isOpen) {
				this.close();
			} else {
				this.open();
			}
		}
	}
}
