import { Component, Input } from '@angular/core';

@Component({
	selector: 'support-logos',
	templateUrl: 'support-logos.pug',
})
export class SupportLogos {
	@Input() logoName = '';
}
