import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
	selector: 'support-logos',
	templateUrl: 'support-logos.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class SupportLogos {
	@Input() logoName = '';
}
