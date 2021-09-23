import { Component, Output, Input, EventEmitter, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { AccountSettings, BrowserSettings, GraphicsQuality, StereoMode, WeatherDetails } from '../../../common/interfaces';
import { SettingsService } from '../../services/settingsService';
import {
	DEFAULT_CHATLOG_OPACITY, MAX_CHATLOG_RANGE, MIN_CHATLOG_RANGE, isChatlogRangeUnlimited, MAX_FILTER_WORDS_LENGTH
} from '../../../common/constants';
import { StorageService } from '../../services/storageService';
import { cloneDeep } from '../../../common/utils';
import { PonyTownGame } from '../../../client/game';
import { updateRangeIndicator, readFileAsText } from '../../../client/clientUtils';
import { faSlidersH, faCommentSlash, faGamepad, faImage, faDownload, faUpload, faComment, faVolumeDown } from '../../../client/icons';
import { isMobile } from '../../../client/data';
import * as lang from '../../../client/localizationStrings/langSettingsModal';
import { definedLocalization } from '../../../client/gameUtils';
import { Lang, languages } from '../../../client/localizationStrings/langApp';
import { BsModalService } from 'ngx-bootstrap/modal';
import { Tabset } from '../tabset/tabset';

@Component({
	selector: 'settings-modal',
	templateUrl: 'settings-modal.pug',
	styleUrls: ['settings-modal.scss'],
})
export class SettingsModal implements OnInit, OnDestroy {
	readonly lang = lang;
	readonly maxChatlogRange = MAX_CHATLOG_RANGE;
	readonly minChatlogRange = MIN_CHATLOG_RANGE;
	readonly maxGraphicsQuality: number;
	readonly maxGraphicsQualityValue: GraphicsQuality;
	readonly maxWeatherDetails = WeatherDetails.High;
	readonly gameIcon = faSlidersH;
	readonly chatIcon = faComment;
	readonly filtersIcon = faCommentSlash;
	readonly controlsIcon = faGamepad;
	readonly graphicsIcon = faImage;
	readonly exportIcon = faDownload;
	readonly importIcon = faUpload;
	readonly volumeIcon = faVolumeDown;
	readonly languages = languages;
	language: Lang = this.languages[0];
	readonly stereoOptions: {type: StereoMode, langKey: number}[] = [
		{ type: StereoMode.None, langKey: lang.lStereoNone },
		{ type: StereoMode.OnPlayer, langKey: lang.lStereoOnPlayer },
		{ type: StereoMode.OnCamera, langKey: lang.lStereoOnCamera },
	];
	stereoOption = this.stereoOptions[0];
	@ViewChild('tabset', { static: false }) tabset!: Tabset;
	@Output() close = new EventEmitter();
	@Input() hideGraphicSettings = false;
	account: AccountSettings = {};
	browser: BrowserSettings = {};
	accountBackup: AccountSettings = {};
	browserBackup: BrowserSettings = {};
	private done = false;
	private subscription?: Subscription;
	constructor(
		private settingsService: SettingsService,
		private storage: StorageService,
		private game: PonyTownGame,
		public modalService: BsModalService
	) {
		if (game.webgl) {
			if (game.webgl.failedFBO) {
				this.maxGraphicsQuality = 0;
				this.maxGraphicsQualityValue = GraphicsQuality.Low;
			}
			else if (game.webgl.failedDepthBuffer) {
				this.maxGraphicsQuality = 1;
				this.maxGraphicsQualityValue = GraphicsQuality.Medium;
			}
			else {
				this.maxGraphicsQuality = 2;
				this.maxGraphicsQualityValue = GraphicsQuality.High;
			}
		}
		else {
			this.maxGraphicsQuality = 2;
			this.maxGraphicsQualityValue = GraphicsQuality.High;
		}
	}
	get pane() {
		return this.storage.getItem('settings-modal-pane') || 'game';
	}
	set pane(value: string) {
		this.storage.setItem('settings-modal-pane', value);
	}
	get chatlogRangeText() {
		const range = this.account.chatlogRange;
		return isChatlogRangeUnlimited(range) ? this.getLang(lang.lEntireScreen) : `${range} ${this.getLang(lang.lTiles)}`;
	}
	get graphicsQualityText() {
		if (!this.game.webgl || (this.browser.graphicsQuality === undefined)) {
			return this.getLang(lang.lUndefined);
		}

		if (this.game.webgl.failedFBO || (this.browser.graphicsQuality === GraphicsQuality.Low)) {
			return this.getLang(lang.lLow);
		}
		else if (this.game.webgl.failedDepthBuffer || (this.browser.graphicsQuality === GraphicsQuality.Medium)) {
			return this.getLang(lang.lMedium);
		}
		else {
			return this.getLang(lang.lHight);
		}
	}
	get weatherDetailsText() {
		switch (this.browser.weatherDetails) {
			case WeatherDetails.High:
				return this.getLang(lang.lHight);
			case WeatherDetails.Medium:
				return this.getLang(lang.lMedium);
			case WeatherDetails.Minimal:
				return this.getLang(lang.lMinimal);
			default:
				return this.getLang(lang.lNone);
		}
	}

	get screenEffects() {
		return this.browser.screenEffects!!;
	}
	set screenEffects(value: boolean) {
		this.browser.screenEffects = value;
		this.game.screenEffects.onOptionsUpdate(true);
	}
	ngOnInit() {
		this.accountBackup = cloneDeep(this.settingsService.account);
		this.browserBackup = cloneDeep(this.settingsService.browser);
		this.account = this.settingsService.account;
		this.browser = this.settingsService.browser;
		this.language = this.languages.find(l => l.short === this.account.language) || this.languages[0];
		this.updateStereoSettings();
		this.setupDefaults();
		this.subscription = this.game.onLeft.subscribe(() => this.cancel());

		const tab = this.modalService.config.initialState as string;
		if (tab === 'audio') {
			requestAnimationFrame(() => {
				this.tabset.activeIndex = 5;
			});
		}

	}
	ngOnDestroy() {
		this.finishChatlogRange();

		if (!this.done) {
			this.cancel();
		}

		this.subscription && this.subscription.unsubscribe();
	}
	reset() {
		this.account = this.settingsService.account = {};
		this.browser = this.settingsService.browser = {};
		this.setupDefaults();
	}
	cancel() {
		this.done = true;
		this.settingsService.account = this.accountBackup;
		this.settingsService.browser = this.browserBackup;
		this.close.emit();
	}
	ok() {
		if (this.account.filterWords) {
			let filter = this.account.filterWords;

			while (filter.length > MAX_FILTER_WORDS_LENGTH && /\s/.test(filter)) {
				filter = filter.trim().replace(/\s+\S+$/, '');
			}

			if (filter.length > MAX_FILTER_WORDS_LENGTH) {
				this.account.filterWords = '';
			} else {
				this.account.filterWords = filter;
			}
		}
		this.done = true;
		this.settingsService.saveAccountSettings(this.account);
		this.settingsService.saveBrowserSettings(this.browser);
		this.close.emit();
	}
	switchTimestamp(state?: string) {
		if (!state) this.browser.timestamp = undefined;
		else if (state === '12') this.browser.timestamp = '12';
		else if (state === '24') this.browser.timestamp = '24';
	}
	updateChatlogRange(range: number | undefined) {
		document.body.classList.add('translucent-modals');
		updateRangeIndicator(range, this.game);
	}
	finishChatlogRange() {
		document.body.classList.remove('translucent-modals');
		updateRangeIndicator(undefined, this.game);
	}
	private setupDefaults() {
		if (this.account.chatlogOpacity === undefined) {
			this.account.chatlogOpacity = DEFAULT_CHATLOG_OPACITY;
		}

		if (this.account.chatlogRange === undefined) {
			this.account.chatlogRange = MAX_CHATLOG_RANGE;
		}

		if (this.account.filterWords === undefined) {
			this.account.filterWords = '';
		}
		if (this.account.language === undefined) {
			this.language = this.languages[0];
		}
		if (this.browser.graphicsQuality === undefined) {
			this.browser.graphicsQuality = this.maxGraphicsQualityValue;
		}

		if (this.browser.weatherDetails === undefined) {
			this.browser.weatherDetails = WeatherDetails.Medium;
		}

		if (this.browser.talkManipulation === undefined) {
			this.browser.talkManipulation = true;
		}

		if (this.browser.screenEffects === undefined) {
			this.browser.screenEffects = true;
		}
		if (this.browser.ignoreUnsupported === undefined) {
			this.browser.ignoreUnsupported = false;
		}
		if (this.browser.showTypingBubble === undefined) {
			this.browser.showTypingBubble = true;
		}
		if (this.browser.hideHud === undefined) {
			this.browser.hideHud = isMobile ? true : false;
		}
		if (this.browser.vibrate === undefined) {
			this.browser.vibrate = true;
		}
	}
	export() {
		const account = { ...this.account, actions: undefined };
		const browser = this.browser;
		const data = JSON.stringify({ account, browser });
		saveAs(new Blob([data], { type: 'text/plain;charset=utf-8' }), `pony-town-settings.json`);
	}
	async import(file: File | undefined) {
		if (file) {
			const text = await readFileAsText(file);
			const { account, browser } = JSON.parse(text);
			const actions = this.account.actions;
			Object.assign(this.account, { ...account, actions });
			Object.assign(this.browser, browser);
		}
	}
	private get volumeHandler() {
		return this.game.audioEngine.volumeHandler;
	}
	set masterVolume(value: number) {
		this.volumeHandler.setMasterVolume(value);
	}
	get masterVolume() {
		return this.volumeHandler.getMasterVolume();
	}
	set musicVolume(value: number) {
		this.volumeHandler.setMusicVolume(value);
	}
	get musicVolume() {
		return this.volumeHandler.getMusicVolume();
	}
	set ambientVolume(value: number) {
		this.volumeHandler.setAmbientVolume(value);
	}
	get ambientVolume() {
		return this.volumeHandler.getAmbientVolume();
	}
	set spritesVolume(value: number) {
		this.volumeHandler.setSpriteVolume(value);
	}
	get spritesVolume() {
		return this.volumeHandler.getSpriteVolume();
	}
	get ambientLoadingMessage() {
		const sp = this.game.audioEngine.spritePlayer;
		const status = sp.status;
		switch (status) {
			case 'None':
				return 'Audio not loaded';
			case 'Failed':
				return typeof sp.errorMessage! === 'number' ? this.getLang(sp.errorMessage!) : sp.errorMessage!;
			case 'Loading':
				const percentage = sp.loadingPercentage;
				if (percentage === -1) {
					return sp.fallbackMessage;
				} else {
					return this.getLang(this.lang.lAudioLoading).replace('${percentage}', percentage.toString());
				}
		}
		return '';
	}
	stereoChange() {
		this.game.audioEngine.volumeHandler.setStereoMode(this.stereoOption.type);
	}
	updateStereoSettings() {
		this.stereoOption = this.stereoOptions[this.game.audioEngine.volumeHandler.getStereoMode()] || this.stereoOptions[0];
	}
	langChange() {
		this.account.language = this.language.short;
		definedLocalization.setLang(this.language.short);
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
