import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
	selector: 'kbd-key',
	templateUrl: 'kbd-key.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class KbdKey {
	@Input() title?: string;
}
