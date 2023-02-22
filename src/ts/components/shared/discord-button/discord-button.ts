import { Component } from '@angular/core';
import { discordLink } from '../../../client/data';
import { Model } from '../../services/model';

@Component({
	selector: 'discord-button',
	templateUrl: 'discord-button.pug',
	styleUrls: ['discord-button.scss'],
})
export class DiscordButton {
	readonly discordLink = discordLink;
	constructor(private model: Model) {
	}
	get show() {
		return true;
	}

}
