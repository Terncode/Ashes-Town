import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { Model } from '../../services/model';
import { isNullUndefined } from '../../../common/utils';
import * as lang from '../../../client/localization/langSupporter';
import { definedLocalization } from '../../../client/gameUtils';
import { faHeart } from '../../../generated/fa-icons';

@Component({
	selector: 'support-button',
	templateUrl: 'support-button.pug',
	styleUrls: ['support-button.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class SupportButton {
	@Input() readonly forceDropdown = false;
	readonly iconHeart = faHeart;
	readonly lang = lang;

	constructor(private model: Model) {	}

	get supporter() {
		return !isNullUndefined(this.model.supporter);
	}
	get supportName() {
		return '?';
	}
	get link() {
		return '?';
	}

	get localize() {
		if (this.supporter) {
			return this.getLang(this.lang.lSupporterSuggestingSupporting);
		}
		return this.getLang(this.lang.lSupporterThanks);
	}

	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
