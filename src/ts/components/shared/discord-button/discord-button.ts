import { Component, ChangeDetectionStrategy } from '@angular/core';
import { discordInviteLinkGlobal, discordInviteLinkRu } from '../../../client/data';
import { definedLocalization } from '../../../client/gameUtils';
import * as lang from '../../../client/localization/langApp';
import { faGlobe } from '../../../generated/fa-icons';

@Component({
	selector: 'discord-button',
	templateUrl: 'discord-button.pug',
	styleUrls: ['discord-button.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class DiscordButton {
	readonly lang = lang;
	readonly discordInviteLink = discordInviteLinkGlobal;
	readonly discordInviteLinkRu = discordInviteLinkRu;
	readonly globe = faGlobe;
	constructor() {}

	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
