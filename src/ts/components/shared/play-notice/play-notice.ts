import { Component, ChangeDetectionStrategy } from '@angular/core';
import { discordInviteLinkGlobal } from '../../../client/data';
import { definedLocalization } from '../../../client/gameUtils';
import { GENERAL_RULES, RU_GENERAL_RULES } from '../../../common/constants';
import { Model } from '../../services/model';
import { DefinedLocalization } from '../../../common/localization';

const generalRules = DefinedLocalization.define({
	default: 'General rules',
	ru: 'Основные правила',
});

const rules = DefinedLocalization.define({
	default: GENERAL_RULES.join('\n'),
	ru: RU_GENERAL_RULES.join('\n'),
});

@Component({
	selector: 'play-notice',
	templateUrl: 'play-notice.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class PlayNotice {
	readonly discordLink = discordInviteLinkGlobal;
	constructor(private model: Model) {	}
	get generalRules() {
		return definedLocalization.get(generalRules);
	}
	get renderSupNotice() {
		return this.model.supportWall;
	}
	get supporterLevel() {
		return this.model.__account?.supporterAccessOnly;
	}
	get rules() {
		return definedLocalization.get(rules).split('\n');
	}
}
