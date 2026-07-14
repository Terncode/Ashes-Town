import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import * as lang from '../../../client/localization/langApp';
import { definedLocalization } from '../../../client/gameUtils';

@Component({
	selector: 'visit-pt-button',
	templateUrl: 'visit-pt-button.pug',
	styleUrls: ['visit-pt-button.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class VisitPTButton {
	readonly lang = lang;
	@Input() title = EVENT ? 'Visit Ashes town main server' : this.getLang(lang.lVisitPT);
	@Input() icon = EVENT ? 'logo-small.png' : 'images/logo-pt-small.png';
	@Input() link = EVENT ? 'https://ashes.town' : 'http://pony.town';
	@Input() ponyInfo = '';
	readonly enableVisitPTButton = true;
	constructor() {
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
	get event() {
		return EVENT;
	}
}
