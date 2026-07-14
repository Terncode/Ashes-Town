import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { faCaretSquareUp } from '../../../generated/fa-icons';

@Component({
	selector: 'spoiler',
	templateUrl: 'spoiler.pug',
	styleUrls: ['spoiler.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class Spoiler {
	spoilerIcon = faCaretSquareUp;
	@Input() clickToShow = 'Spoilered message: click to show';
	@Input() clickToHide = 'Spoilered message: click to hide';
	open = false;

	get msg() {
		return this.open ? this.clickToHide : this.clickToShow;
	}
}

