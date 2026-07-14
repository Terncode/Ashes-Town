import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { MAX_MONEY_TRANSFER } from '../../../common/constants';
import { clamp } from '../../../common/utils';

@Component({
	selector: 'money-buttons',
	styleUrls: ['money-buttons.scss'],
	templateUrl: 'money-buttons.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class MoneyButtons {
	@Input() value = 0;
	@Output() valueChange = new EventEmitter<number>();

	constructor(private game: PonyTownGame) { }

	incrementDecrementMoney(value: number) {
		const maxTransaction = this.game.__money < MAX_MONEY_TRANSFER ? this.game.__money : MAX_MONEY_TRANSFER;
		const newValue = clamp(this.value + value, 0, maxTransaction);
		this.valueChange.emit(newValue);
		this.value = newValue;
	}

	get render100() {
		return this.game.__money > 150;
	}
}

