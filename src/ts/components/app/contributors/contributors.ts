import { Component } from '@angular/core';
import { ARTISTS } from '../../../client/credits';
import { PROGRAMMERS } from '../../../client/credits';

@Component({
	selector: 'contributors',
	templateUrl: 'contributors.pug',
	styleUrls: ['contributors.scss'],
})
export class Contributors {
	readonly title = document.title;
	readonly artists = ARTISTS;
	readonly programmers = PROGRAMMERS;
}
