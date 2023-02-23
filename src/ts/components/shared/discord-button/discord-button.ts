import { Component } from '@angular/core';
import { discordInviteLinkGlobal, discordInviteLinkRu } from '../../../client/data';
import { faGlobe } from '../../../generated/fa-icons';

@Component({
	selector: 'discord-button',
	templateUrl: 'discord-button.pug',
	styleUrls: ['discord-button.scss'],
})
export class DiscordButton {
	readonly discordInviteLink = discordInviteLinkGlobal;
	readonly discordInviteLinkRu = discordInviteLinkRu;
	readonly globe = faGlobe;
	constructor() {}
}
