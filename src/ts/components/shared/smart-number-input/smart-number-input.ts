import { Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { createMeasureText } from '../../../client/htmlUtils';
import { fixStringForCalculation, calculateMathExpression, canEvaluateMathExpression } from '../../../common/mathExpressionProcessor';
import { clamp, toFixed } from '../../../common/utils';
import { faArrowDown, faArrowUp } from '../../../generated/fa-icons';

enum InputStatus {
	OK,
	NeedsUpdating,
	Errored
}

@Component({
	selector: 'smart-number-input',
	templateUrl: 'smart-number-input.pug',
	styleUrls: ['smart-number-input.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class SmartNumberInput implements OnInit {
	upIcon = faArrowUp;
	downIcon = faArrowDown;

	readonly fontSize = 16;
	@ViewChild('input', { static: true }) input!: ElementRef<HTMLInputElement>;
	status = InputStatus.OK;
	_value = 0;
	valueStr = '';
	private minInputSize = 75;
	width = this.minInputSize;
	hasError = false;
	colors = {
		[InputStatus.OK]: '',
		[InputStatus.NeedsUpdating]: '#cee5ff',
		[InputStatus.Errored]: '#ff0000',
	};

	measureText: (value: string) => number = (value) =>  value.length * this.fontSize;

	@Input() min = Number.MIN_SAFE_INTEGER;
	@Input() max = Number.MAX_SAFE_INTEGER;
	@Input() integer: string | boolean = true;
	@Input() renderArrows: string | boolean = true;
	@Input() step = 1;
	@Input() toFixed = 2;
	@Output() valueChange = new EventEmitter<number>();


	@Input() set value(value: number) {
		this.inputChanged(typeof value === 'number' ? value.toString() : value);
		this.input.nativeElement.value = this.valueStr = this.valueToString(this.actualValue);
	}
	get value() {
		return this._value;
	}


	ngOnInit(): void {
		this.measureText = createMeasureText(this.input.nativeElement);
		this.input.nativeElement.value = this.valueStr = this.value.toString();
		this.resizeInput();
	}

	get renderButtons() {
		return typeof this.renderArrows === 'boolean' ? this.renderArrows : this.renderArrows === 'true';
	}

	get actualValue() {
		return this._value;
	}
	set actualValue(value: number) {
		value = clamp(value, Number(this.min), Number(this.max));
		if (!this.floats) {
			value = Math.round(value);
		}
		const diff = this._value !== value;
		this._value = value;
		if (diff) {
			this.valueChange.emit(value);
		}
	}

	get floats() {
		return typeof this.integer === 'boolean' ? !this.integer : this.integer !== 'true';
	}

	onBlur() {
		this.trigger();
	}

	onKeyDown(event: KeyboardEvent) {
		switch (event.key.toLowerCase()) {
			case 'arrowup':
			case 'arrowdown':
				event.preventDefault();
				break;
			default:
				break;
		}
	}

	onKeyUp(key: string) {
		this.hasError = false;
		switch (key.toLowerCase()) {
			case 'enter':
				this.trigger();
				break;
			case 'arrowup':
				this.trigger();
				this.incrementDecrement(true);
				break;
			case 'arrowdown':
				this.trigger();
				this.incrementDecrement(false);
				break;
			default:
				break;
		}
	}

	incrementDecrement(increment: boolean) {
		if (this.status === InputStatus.OK) {
			if (increment) {
				this.actualValue = this.actualValue + this.step;
			} else {
				this.actualValue = this.actualValue - this.step;
			}
			this.input.nativeElement.value = this.valueStr = this.valueToString(this.actualValue);
		}
	}

	valueToString(value: number) {
		return this.floats ? toFixed(value, this.toFixed).toString() : Math.floor(value).toString();
	}

	trigger() {
		try {
			const number = calculateMathExpression(this.valueStr);
			this.actualValue = number;
			this.valueStr = this.valueToString(this.actualValue);
			this.status = InputStatus.OK;
			this.input.nativeElement.value = this.valueStr;
		} catch (error) {
			this.hasError = true;
			this.status = InputStatus.Errored;
		}
	}

	inputChanged(value: string) {
		value = value || '0';
		this.valueStr = fixStringForCalculation(value);
		if (!canEvaluateMathExpression(this.valueStr)) {
			this.actualValue = parseFloat(this.valueStr);
		}
		this.updateStatus();
		this.resizeInput();
		return this.valueStr;
	}

	resizeInput() {
		const padding = this.fontSize;
		const size = this.measureText(this.valueStr) + padding;
		this.width = clamp(size, this.minInputSize, padding * 0xFF );
	}

	getStyle() {
		const color = this.colors[this.status];
		return {
			width: `${this.width}px`,
			border: color ? `3px solid ${color}` : '',
			outlineColor: color,
		};
	}

	private updateStatus() {
		if (!this.hasError) {
			if (this.valueStr.length !== 0 && canEvaluateMathExpression(this.valueStr)) {
				this.status = InputStatus.NeedsUpdating;
			} else {
				this.status = InputStatus.OK;
			}
		}
	}
}
