import { Component } from '@angular/core';
import { Model } from '../../services/model';
import * as lang from '../../../client/localization/langSupporter';
import { definedLocalization } from '../../../client/gameUtils';

@Component({
	selector: 'support-button',
	templateUrl: 'support-button.pug',
	styleUrls: ['support-button.scss'],
})
export class SupportButton {
	readonly lang = lang;

	constructor(private model: Model) {	}

	get supporter() {
		return this.model.supporter;
	}
	get supportUrl() {
		return '';
	}
	get locale() {
		
		return '';
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
