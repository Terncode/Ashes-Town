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
	readonly enableVisitPTButton = true;
	constructor() {
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
	get event() {
		return EVENT;
	}
	get icon() {
		return EVENT ? 'images/logo-small.png' : 'images/logo-pt-small.png';
	}
	get title() {
		return EVENT ? 'Visit Ashes town main server' : this.getLang(lang.lVisitPT);
	}
	get link() {
		return EVENT ? 'https://ashes.town' : 'http://pony.town';
	}
}
