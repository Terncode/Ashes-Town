import { Component } from '@angular/core';
import { discordInviteLinkGlobal } from '../../../client/data';
import { definedLocalization } from '../../../client/gameUtils';
import { GENERAL_RULES, RU_GENERAL_RULES } from '../../../common/constants';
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
})
export class PlayNotice {
	readonly discordLink = discordInviteLinkGlobal;
	get generalRules() {
		return definedLocalization.get(generalRules);
	}
	get rules() {
		return definedLocalization.get(rules).split('\n');
	}
}
