import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { emptyIcon } from '../../../client/icons';

@Component({
	selector: 'menu-item',
	templateUrl: 'menu-item.pug',
	styleUrls: ['menu-item.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class MenuItem {
	@Input() route: any;
	@Input() name?: string;
	@Input() count?: number;
	@Input() icon = emptyIcon;
}
