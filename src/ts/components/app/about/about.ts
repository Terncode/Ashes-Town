import { Component, ChangeDetectionStrategy } from '@angular/core';
import { emojis } from '../../../common/emoji';
import { getUrl } from '../../../client/rev';
import { CREDITS, GAMESTAFF, OGCONTRIBUTORS, Credit, GameStaff, GAMEOPERATOR, GAMEMODERATOR, PASTSTAFFGROUP, QUALITYASSURANCE, MAPDEVELOPER } from '../../../client/credits';
import { CHANGELOG } from '../../../generated/changelog/changelog';
import { discordInviteLinkGlobal, contactEmail } from '../../../client/data';
import { ActivatedRoute } from '@angular/router';
import { definedLocalization } from '../../../client/gameUtils';
import { Model } from '../../services/model';
import { attachDebugMethod } from '../../../common/utils';
import * as lang2 from '../../../client/localization/langSupporter';
import * as lang from '../../../client/localization/langApp';
import { faList, faSpinner } from '../../../generated/fa-icons';
import moment from 'moment';

function toCredit(credit: Credit) {
	return {
		...credit,
		background: `url(${getUrl('images/avatars.jpg')})`,
		position: `${(credit.avatarIndex % 4) * -86}px ${Math.floor(credit.avatarIndex / 4) * -86}px`,
	};
}

function toGameStaff(gamestaff: GameStaff) {
	return {
		...gamestaff,
		background: `url(${getUrl('images/avatars.jpg')})`,
		position: `${(gamestaff.avatarIndex % 4) * -86}px ${Math.floor(gamestaff.avatarIndex / 4) * -86}px`,
	};
}

@Component({
	selector: 'about',
	templateUrl: 'about.pug',
	styleUrls: ['about.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class About {
	readonly lang = lang;
	readonly title = document.title;
	readonly emotes = emojis;
	readonly credits = CREDITS.map(toCredit);
	readonly gamestaff = GAMESTAFF.map(toGameStaff);
	readonly gamemoderator = GAMEMODERATOR;
	readonly gameoperator = GAMEOPERATOR;
	readonly qualityassurance = QUALITYASSURANCE;
	readonly mapdeveloper = MAPDEVELOPER;
	readonly paststaffgroup = PASTSTAFFGROUP;
	readonly OGcontributors = OGCONTRIBUTORS;
	readonly rewards = lang2.lSupporterRewardsList;
	readonly discordLink = discordInviteLinkGlobal;
	readonly contactEmail = contactEmail;
	readonly changelogIcon = faList;
	readonly spinnerIcon = faSpinner;
	fetchingChangelog = false;

	// allow scrolling to #changelog fragmentw

	constructor(private route: ActivatedRoute, private model: Model) {
		attachDebugMethod('about', this);
	}

	ngAfterViewInit() {
		this.route.fragment.subscribe(f => {
			const element = document.querySelector('#' + f);
			if (element) setTimeout(() => element.scrollIntoView(), 10);
		});
	}
	get changelog() {
		if (this.model.changelog) {
			return this.model.changelog.changelog;
		} else {
			const keys = definedLocalization.getLangKeys();
			for (const key of keys) {
				if (CHANGELOG[key]) {
					return CHANGELOG[key];
				}
			}
		}
		return [];
	}
	parseDate(date: string) {
		const momentDate = moment(date, 'MM-DD-YYYY');
		moment.locale(window.navigator?.language);
		return momentDate.format('l');
	}

	async loadMoreChangelog() {
		if (!this.fetchingChangelog) {
			this.fetchingChangelog = true;
			try {
				await this.model.fetchChangelog();
			} catch (error) {
				DEVELOPMENT && console.error(error);
			}
			this.fetchingChangelog = false;
		}
	}
	get changelogExist() {
		return !!CHANGELOG[Object.keys(CHANGELOG)[0]];
	}

	get canShowLoadMoreChangelogButton() {
		const lang = definedLocalization.getLangKeys()[0];
		if (this.model.changelog && this.model.changelog.lang && this.model.changelog.lang !== lang) {
			this.loadMoreChangelog();
		}
		return !this.model.changelog || this.fetchingChangelog;
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
