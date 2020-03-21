import { Component } from '@angular/core';
import { CONTRIBUTORS } from '../../../client/credits';

@Component({
	selector: 'contributors',
	templateUrl: 'contributors.pug',
	styleUrls: ['contributors.scss'],
})
export class Contributors {
	readonly title = document.title;
	readonly contributors = CONTRIBUTORS;
}
