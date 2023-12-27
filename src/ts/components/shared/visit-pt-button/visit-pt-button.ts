import { Component } from '@angular/core';
import * as lang from '../../../client/localization/langApp';
import { definedLocalization } from '../../../client/gameUtils';

@Component({
	selector: 'visit-pt-button',
	templateUrl: 'visit-pt-button.pug',
	styleUrls: ['visit-pt-button.scss'],
})
export class VisitPTButton {
	readonly lang = lang;
	readonly ptLink = 'http://pony.town';
	readonly enableVisitPTButton = true;
	constructor() {
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
