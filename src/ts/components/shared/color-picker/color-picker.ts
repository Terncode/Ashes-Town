import { AgDragEvent } from '../directives/agDrag';
import { clamp } from '../../../common/utils';
import { colorFromHSVA, colorToCSS, colorToHexRGB, colorToHSVA, parseColor, parseColorFast } from '../../../common/color';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { faChevronDown } from '../../../client/icons';

const SIZE = 175;

@Component({
	selector: 'color-picker',
	templateUrl: 'color-picker.pug',
	styleUrls: ['color-picker.scss'],
})
export class ColorPicker {
	readonly chevronIcon = faChevronDown;
	@Input() isOpen = false;
	@Input() isDisabled = false;
	@Input() allowTransparent = false;
	@Input() disabledColor = '';
	@Input() color = '';
	@Input() indicatorColor = '';
	@Input() label?: string = undefined;
	@Input() labelledBy?: string = undefined;
	@Output() colorChange = new EventEmitter<string>();
	s = 0;
	v = 0;
	h = 0;
	t = 0;
	private showTransparent = false;
	private lastColor = '';
	private hex = 'ffffff';
	private closeHandler = () => this.close();
	get transparentHex() {
		if (this.t && this.color.length === 6) {
			const max = 255;
			let tHex = (max - Math.round(this.t * max)).toString(16);
			if	(tHex.length === 1)
				tHex = `0${tHex}`;
			return `${this.color}${tHex}`;
		} else {
			return this.color;
		}
	}
	get inputColor() {
		return this.isDisabled && this.disabledColor ? this.disabledColor : this.allowTransparent && this.showTransparent ? this.transparentHex : this.color;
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
		return this.t * 100;
	}
	get transparentGradient() {
		return `linear-gradient(#${this.hex}, transparent)`;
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
		this.t = clamp(y / SIZE, 0, 1);
		this.updateColor(true);
	}
	updateRenderer() {
		if (this.lastColor !== this.color) {
			const { h, s, v } = colorToHSVA(parseColor(this.color), this.h);
			this.h = h;
			this.s = s;
			this.v = v;
			this.lastColor = this.color;
			this.showTransparent = true;
		}
		if (this.allowTransparent) {
			this.hex = colorToHexRGB(colorFromHSVA(this.h, this.s, this.v, 1));
		}
	}
	updateColor(changed = false) {
		const color = colorToHexRGB(colorFromHSVA(this.h, this.s, this.v, 1));
		changed = changed || this.color !== color;
		this.lastColor = this.hex = this.color = color;
		if (changed) {
			this.colorChange.emit(this.allowTransparent ? this.transparentHex : color);
		}
	}
	inputChanged(value: string) {
		this.color = value;
		this.t = 0;
		if (value.length === 8) {
			const a = parseInt(value.slice(6, 8), 16);
			this.t = Math.abs(clamp(a, 0, 255) / 255);
		}
		this.colorChange.emit(this.color);
	}
	stopEvent(e: Event) {
		e.stopPropagation();
		e.preventDefault();
	}
	open() {
		if (!this.isOpen) {
			this.isOpen = true;

			setTimeout(() => {
				document.addEventListener('mousedown', this.closeHandler);
				document.addEventListener('touchstart', this.closeHandler);
			});
		}
	}
	close() {
		this.isOpen = false;
		document.removeEventListener('mousedown', this.closeHandler);
		document.removeEventListener('touchstart', this.closeHandler);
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
