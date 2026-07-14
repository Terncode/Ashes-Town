import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { ACCOUNT_NAME_MAX_LENGTH, ACCOUNT_NAME_MIN_LENGTH, HIDES_PER_PAGE } from '../../../common/constants';
import { UpdateAccountData, SocialSiteInfo, OAuthProvider, HiddenPlayer } from '../../../common/interfaces/interfaces';
import {
	toSocialSiteInfo, supporterTitle, supporterClass, isSupporterOrPastSupporter, supporterRewards
} from '../../../client/clientUtils';
import { oauthProviders } from '../../../client/data';
import { Model } from '../../services/model';
import { getProviderIcon } from '../../shared/sign-in-box/sign-in-box';
import { faStar, faExclamationCircle, faSync, faInfoCircle } from '../../../client/icons';
import { definedLocalization } from '../../../client/gameUtils';
import { cleanName } from '../../../common/stringUtils';
import * as langApp from '../../../client/localization/langApp';
import * as lang from '../../../client/localization/langSupporter';
import { customConfirm } from '../../../client/popups/confirm';
import { BsModalService } from 'ngx-bootstrap/modal';
import { attachDebugMethod } from '../../../common/utils';
import { urlRegexTexts } from '../../../common/filterUtils';

@Component({
	selector: 'account',
	templateUrl: 'account.pug',
	styleUrls: ['account.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class Account implements OnInit, OnDestroy {
	readonly lang = lang;
	readonly langApp = langApp;
	readonly refreshIcon = faSync;
	readonly starIcon = faStar;
	readonly alertIcon = faExclamationCircle;
	readonly infoIcon = faInfoCircle;
	readonly providers = oauthProviders.filter(p => !p.disabled);
	readonly nameMinLength = ACCOUNT_NAME_MIN_LENGTH;
	readonly nameMaxLength = ACCOUNT_NAME_MAX_LENGTH;
	readonly hidesPerPage = HIDES_PER_PAGE;
	private lastReg: string[] = [];
	private regExp = new RegExp(urlRegexTexts.join('|'), 'ui');
	data: UpdateAccountData = {
		name: '',
		birthdate: '',
	};
	sites?: SocialSiteInfo[];
	password?: string;
	removingSite?: boolean;
	mergeError?: string;
	removedAccount?: boolean;
	accountError?: string;
	accountSaved = false;
	hides: HiddenPlayer[] | undefined = undefined;
	page = 0;
	constructor(private model: Model, private modalService: BsModalService) {
		attachDebugMethod('tes', this);
	}

	ngOnInit() {
		const account = this.account!;
		this.sites = account.sites && account.sites.map(toSocialSiteInfo);
		this.data = {
			name: account.name,
			birthdate: account.birthdate,
		};

		this.pageChanged();
	}
	ngOnDestroy() {
		this.model.mergedAccount = false;
	}
	pageChanged() {
		this.model.getHides(this.page)
			.then(result => this.hides = result);
	}
	get authError() {
		return this.model.authError;
	}
	get mergedAccount() {
		return this.model.mergedAccount;
	}
	get account() {
		return this.model.__account;
	}
	get supporter() {
		return this.model.supporter;
	}
	get showSupporter() {
		return isSupporterOrPastSupporter(this.account);
	}
	get canSubmit() {
		return this.account && this.data.name && !!cleanName(this.data.name).length;
	}
	get supporterTitle() {
		return supporterTitle(this.account);
	}
	get supporterClass() {
		return supporterClass(this.account);
	}
	get supporterRewards() {
		return supporterRewards(this.account);
	}
	get showAccountAlert() {
		return this.model.missingBirthdate;
	}
	get isUnder13() {
		return this.model.isUnder13;
	}
	icon(id: string) {
		return getProviderIcon(id);
	}
	submit() {
		if (this.canSubmit) {
			this.resetAllMessages();
			this.data.name = cleanName(this.data.name).substr(0, ACCOUNT_NAME_MAX_LENGTH);
			this.model.updateAccount(this.data)
				.catch((e: Error) => this.accountError = e.message)
				.then(() => this.accountSaved = true);
		}
	}
	async removeSite(site: SocialSiteInfo) {
		if (await customConfirm(this.modalService, 'Are you sure you want to remove this social account?')) {
			this.removingSite = true;
			this.resetAllMessages();
			this.model.removeSite(site.id)
				.then(() => this.sites = this.account!.sites!.map(toSocialSiteInfo))
				.then(() => this.removedAccount = true)
				.catch((e: Error) => this.mergeError = e.message)
				.then(() => this.removingSite = false);
		}
	}
	connectSite(provider: OAuthProvider) {
		this.model.connectSite(provider);
	}
	private resetAllMessages() {
		this.accountSaved = false;
		this.mergeError = undefined;
		this.accountError = undefined;
		this.removedAccount = false;
		this.model.authError = undefined;
		this.model.mergedAccount = false;
	}
	unhidePlayer(player: HiddenPlayer) {
		this.model.unhidePlayer(player.id)
			.then(() => this.pageChanged())
			.catch((e: Error) => console.error(e));
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}

	url(string: string) {
		if (this.lastReg[0] === string) {
			return this.lastReg[1];
		}
		const matches = string.match(this.regExp);
		if (matches) {
			let newString = string;
			for (const match of matches) {
				newString = newString.replace(match, `<a class="underline" target="_blank" href="${match}">${match}</a>`);
			}
			this.lastReg = [string, newString];
			return newString;
		}
		return string;
	}
}
