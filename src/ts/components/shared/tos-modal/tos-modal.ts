
import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { PonyTownGame } from '../../../client/game';
import { definedLocalization } from '../../../client/gameUtils';
import { Lang, languages, lTermsOfService, lTermsOfServiceUrl } from '../../../client/localizationStrings/langApp';
import * as lang from '../../../client/localizationStrings/langSettingsBox';
import { lPreferredLanguage } from '../../../client/localizationStrings/langSettingsModal';
import { TOSDate } from '../../../common/constants';

@Component({
	selector: 'tos-modal',
	templateUrl: 'tos-modal.pug',
	styleUrls: ['tos-modal.scss'],
})
export class TOSModal implements OnInit, OnDestroy {
	readonly lang = lang;
	readonly preferredLanguage = lPreferredLanguage;
	readonly termsOfService = lTermsOfService;
	@Output() notify = new EventEmitter();
	@Output() close = new EventEmitter();

	agreed = false;
	readonly languages = languages;
	language: Lang = this.languages[0];
	iframeUrl?: SafeUrl;
	constructor(
		private game: PonyTownGame,
		private sanitizer: DomSanitizer,
	) {}
	ngOnInit() {
		if (this.game.model.account) {
			this.language = this.languages.find(l => l.short === this.game.settings.account.language) || this.languages[0];
		}
		this.updateIFrameUrl();
		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
	}
	langChange() {
		this.game.settings.account.language = this.language.short;
		definedLocalization.setLang(this.language.short);
		this.updateIFrameUrl();
	}
	updateIFrameUrl() {
		const getUrl = definedLocalization.get(lTermsOfServiceUrl);
		const url = this.sanitizer.bypassSecurityTrustResourceUrl(getUrl);
		this.iframeUrl = url;
	}
	ngOnDestroy() {
		this.notify.emit();
	}
	accept() {
		this.game.settings.account.tos = TOSDate;
		this.game.settings.saveAccountSettings(this.game.settings.account);
		this.close.emit();
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
	get termsOfServiceUrl() {
		return this.iframeUrl;
	}
}
