import { Component } from '@angular/core';
import { emojis } from '../../../client/emoji';
import { getUrl } from '../../../client/rev';
import { CREDITS, GAMESTAFF, OGCONTRIBUTORS, Credit, GameStaff, GAMEOPERATOR, GAMEMODERATOR, PASTSTAFFGROUP } from '../../../client/credits';
import { CHANGELOG } from '../../../generated/changelog';
import { SUPPORTER_REWARDS_LIST } from '../../../common/constants';
import { discordLink, contactEmail } from '../../../client/data';
import { ActivatedRoute } from '@angular/router';

function toCredit(credit: Credit) {
	return {
		...credit,
		background: `url(${getUrl('images/avatars.jpg')})`,
		position: `${(credit.avatarIndex % 4) * -82}px ${Math.floor(credit.avatarIndex / 4) * -82}px`,
	};
}

function toGameStaff(gamestaff: GameStaff) {
	return {
		...gamestaff,
		background: `url(${getUrl('images/avatars.jpg')})`,
		position: `${(gamestaff.avatarIndex % 4) * -82}px ${Math.floor(gamestaff.avatarIndex / 4) * -82}px`,
	};
}

@Component({
	selector: 'about',
	templateUrl: 'about.pug',
	styleUrls: ['about.scss'],
})
export class About {
	readonly title = document.title;
	readonly emotes = emojis;
	readonly credits = CREDITS.map(toCredit);
	readonly gamestaff = GAMESTAFF.map(toGameStaff);
	readonly gamemoderator = GAMEMODERATOR;
	readonly gameoperator = GAMEOPERATOR;
	readonly paststaffgroup = PASTSTAFFGROUP;
	readonly OGcontributors = OGCONTRIBUTORS;
	readonly changelog = CHANGELOG;
	readonly rewards = SUPPORTER_REWARDS_LIST;
	readonly discordLink = discordLink;
	readonly contactEmail = contactEmail;

	// allow scrolling to #changelog fragmentw

	constructor(private route: ActivatedRoute) {}

	ngAfterViewInit() {
		this.route.fragment.subscribe(f => {
			const element = document.querySelector('#' + f);
			if (element) setTimeout(() => element.scrollIntoView(), 10);
		});
	}
}
