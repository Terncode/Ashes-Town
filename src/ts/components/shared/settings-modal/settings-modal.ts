import { Component, Output, Input, EventEmitter, OnInit, OnDestroy, TemplateRef, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { AccountSettings, AudioOnFocusLoss, AudioStereoMode, BrowserSettings,
	GraphicsQuality, LocaleIndex, WeatherDetails } from '../../../common/interfaces/interfaces';
import { SettingsService } from '../../services/settingsService';
import {
	DEFAULT_CHATLOG_OPACITY, MAX_CHATLOG_RANGE, MIN_CHATLOG_RANGE, isChatlogRangeUnlimited, MAX_FILTER_WORDS_LENGTH
} from '../../../common/constants';
import { StorageService } from '../../services/storageService';
import { cloneDeep } from '../../../common/utils';
import { PonyTownGame } from '../../../client/game';
import { updateRangeIndicator, readFileAsText } from '../../../client/clientUtils';
import { faSlidersH, faCommentSlash, faGamepad, faImage, faDownload, faUpload, faComment,
	faInfoCircle, faKeyboard, faVolumeDown, faVolumeOff, faVolumeUp } from '../../../client/icons';
import * as lang from '../../../client/localization/langSettingsModal';
import * as lang2 from '../../../client/localization/langMisc';
import { definedLocalization } from '../../../client/gameUtils';
import { Lang, languages } from '../../../client/localization/langApp';
import { failsafeMode, isAudioDisabledByUser, isUsingKeyboard, isUsingTouch } from '../../../client/data';
import { BsModalRef, BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { UserInput } from '../../../client/input/input';
import { saveAs } from '../../../client/saveAs';
import { Tabset } from '../tabset/tabset';
import { AudioChannelType } from '../../../client/interfaces';
import { getDefaultAudioSettings, VolumeManager } from '../../../client/audio/volumeManager';
import { customConfirm } from '../../../client/popups/confirm';
import { lDisableSafeModeWarning } from '../../../client/localization/langMisc';
import { STORAGE_KEY_AUDIO_DISABLE_LOADING, STORAGE_KEY_FAILSAFE_STATUS } from '../../../client/constantsStorage';
import { setMusicVolume } from '../../../client/audio/audioUtils';
import { AudioEngine } from '../../../client/audio/audioEngine';
import { compact } from 'lodash';

class ObservableVolumeControl {
	constructor(
		private _type: AudioChannelType | 'master', private index: number,
		private _get: () => number, private _set: (value: number) => void,
		private isPlaying: () => boolean, private toggleValue: number
	) {}
	get type() {
		return this._type;
	}
	get name() {
		return definedLocalization.get(this.index);
	}
	get playing() {
		return this.isPlaying();
	}
	get value() {
		return this._get();
	}
	set value(value: number) {
		this._set(value);
	}
	toggle() {
		if (this.value) {
			this.value = 0;
		} else {
			this.value = this.toggleValue;
		}
	}
}

function createAudioObservers(vm: VolumeManager, audioEngine: AudioEngine) {
	const channelType: [AudioChannelType, LocaleIndex][] = compact([
		['music', lang.lMusicVolume],
		['ambient', lang.lAmbientVolume],
		['entities', lang.lEntitiesVolume],
		['notification', lang.lNotificationVolume],
		['ui', lang.lUIVolume]
	]);
	const defaultAudioSettings = getDefaultAudioSettings();

	const channels = channelType.map(([s, index]) =>
		new ObservableVolumeControl(s, index,
				 () => vm.getVolume(s), v =>
					s === 'music'? setMusicVolume(audioEngine, v) : vm.setVolume(s, v), () =>
				false, defaultAudioSettings[s]));

	return [
		new ObservableVolumeControl('master', lang.lMasterVolume,
			() => vm.getVolume('master'),  value => vm.setVolume('master', value),
			() => false, defaultAudioSettings.master),
		...channels,
	];
}

@Component({
	selector: 'settings-modal',
	templateUrl: 'settings-modal.pug',
	styleUrls: ['settings-modal.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class SettingsModal implements OnInit, OnDestroy {
	@ViewChild('keybindingModal', { static: true }) keybindingModal!: TemplateRef<any>;
	@ViewChild('tabset', { static: true }) tabset!: Tabset;
	readonly eventIgnoreChat = UserInput.IGNORE_ALL_CHAT;
	readonly eventIgnorePublicChat = UserInput.IGNORE_PUBLIC_CHAT;
	readonly eventDisableTapToLook = UserInput.DISABLE_TAP_TO_LOOK;
	readonly lang = lang;
	readonly lang2 = lang2;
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
	readonly infoIcon = faInfoCircle;
	readonly importIcon = faUpload;
	readonly keybindsIcon = faKeyboard;
	readonly audioIcon = faVolumeDown;
	readonly languages = languages;
	volumeControls: ObservableVolumeControl[] = [];
	modalRef?: BsModalRef;
	language: Lang = this.languages[0];
	@Output() close = new EventEmitter();
	@Input() hideGraphicSettings = false;
	account: AccountSettings = {};
	browser: BrowserSettings = {};
	accountBackup: AccountSettings = {};
	browserBackup: BrowserSettings = {};
	private isAudioDisabledByUser = isAudioDisabledByUser;
	private _gpu = '';
	private done = false;
	private subscription?: Subscription;
	constructor(
		private settingsService: SettingsService,
		private storage: StorageService,
		private game: PonyTownGame,
		private modalService: BsModalService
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
	get musicTrack() {
		return this.game.audioEngine?.music.trackName;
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
		return this.browser.screenEffects!;
	}
	set screenEffects(value: boolean) {
		this.browser.screenEffects = value;
		this.game.screenEffects.onOptionsUpdate(true);
	}
	get audio() {
		return this.game.audioEngine;
	}
	get vh() {
		return this.game.audioEngine?.volumeManager;
	}
	getToggleTitle(type: AudioChannelType) {
		return `Toggle ${type}`;
	}
	getSpeakerIcon(volume: number) {
		if (volume === 0) {
			return faVolumeOff;
		} else if (volume <= 50) {
			return faVolumeDown;
		} else {
			return faVolumeUp;
		}
	}
	ngOnInit() {
		const data = (this.modalService.config as ModalOptions<string>).initialState as string;
		if (data === 'audio') {
			this.tabset.select(5);
		}
		if (this.game.audioEngine && this.vh) {
			this.volumeControls = createAudioObservers(this.vh, this.game.audioEngine);
		}

		this.accountBackup = cloneDeep(this.settingsService.account);
		this.browserBackup = cloneDeep(this.settingsService.browser);
		this.account = this.settingsService.account;
		this.browser = this.settingsService.browser;
		this.language = this.languages.find(l => l.short === this.account.language) || this.languages[0];
		this.setupDefaults();
		this.subscription = this.game.onLeft.subscribe(() => this.cancel());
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
		if (this.vh) {
			// need to manually set it here to apply changes to audio engine
			this.vh.setVolume('master', this.browserBackup.audio?.master || 0);
			this.vh.setVolume('ambient', this.browserBackup.audio?.ambient || 0);
			this.vh.setVolume('music', this.browserBackup.audio?.music || 0);
			this.vh.setVolume('entities', this.browserBackup.audio?.entities || 0);
			this.vh.setVolume('ui', this.browser.audio?.ui || 0);
			this.vh.setVolume('notification', this.browser.audio?.notification || 0);
		}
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
		this.settingsService.sync();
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
	getAudioStereoLang(type: AudioStereoMode) {
		switch (type) {
			case AudioStereoMode.OnCamera: return this.getLang(lang.lAudioStereoOnCamera);
			case AudioStereoMode.OnPlayer: return this.getLang(lang.lAudioStereoOnPlayer);
		}
		return this.getLang(lang.lNone);
	}
	audioStereoDropdown = this.genAudioStereoDropdown();
	private genAudioStereoDropdown(): {text: string, type: AudioStereoMode} [] {
		return [
			{ text: this.getLang(lang.lNone), type: AudioStereoMode.None },
			{ text: this.getLang(lang.lAudioStereoOnPlayer), type: AudioStereoMode.OnPlayer },
			{ text: this.getLang(lang.lAudioStereoOnCamera), type: AudioStereoMode.OnCamera },
		];
	}
	get audioStereo() {
		return this.settingsService.browser.audio!.stereoMode;
	}
	set audioStereo(value: AudioStereoMode) {
		this.settingsService.browser.audio!.stereoMode = value;
	}
	audioFocusLossDropdown = this.genAudioFocusLossDropdown();
	private genAudioFocusLossDropdown(): {text: string, type: AudioOnFocusLoss} [] {
		return [
			{ text: this.getLang(lang.lNone), type: AudioOnFocusLoss.None },
			{ text: this.getLang(lang.lMuteAll), type: AudioOnFocusLoss.MuteAll },
			{ text: this.getLang(lang.lMuteAllKeepMusic), type: AudioOnFocusLoss.MuteAllKeepMusic },
			{ text: this.getLang(lang.lMuteAllKeepNotifications), type: AudioOnFocusLoss.MuteAllKeepNotifications },
			{ text: this.getLang(lang.lMuteAllKeepNotificationsAndMusic),
				type: AudioOnFocusLoss.MuteAllKeepNotificationsAndMusic },
		];
	}
	get audioFocus() {
		return this.settingsService.browser.audio!.onFocusLoss || AudioOnFocusLoss.None;
	}
	set audioFocus(value: AudioOnFocusLoss) {
		this.settingsService.browser.audio!.onFocusLoss = value;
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
			this.browser.hideHud = isUsingTouch ? true : false;
		}

		if (this.browser.disableDoublePressSprint === undefined) {
			this.browser.disableDoublePressSprint = true;
		}

		if (this.browser.vibrate === undefined) {
			this.browser.vibrate = true;
		}

		if (this.browser.vibrateIntensity === undefined) {
			this.browser.vibrateIntensity = 50;
		}

		this.browser.audio = getDefaultAudioSettings();
	}
	export() {
		const account = { ...this.account, actions: undefined };
		const browser = this.browser;
		const data = JSON.stringify({ account, browser });
		saveAs(new Blob([data], { type: 'text/plain;charset=utf-8' }), `ashes-town-settings.json`);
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
	get gpu(): string {
		if (this._gpu) {
			return this._gpu;
		}
		if (this.game.webgl) {
			const gl = this.game.webgl!.gl;
			const debugInfo = gl.getExtension('webgl_debug_renderer_info');
			const data = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
			if (typeof data === 'string') {
				this._gpu = data;
			}
			return this._gpu;
		}
		return '';
	}
	get smoothCamera() {
		return !!this.browser.smoothCamera;
	}
	set smoothCamera(value: boolean) {
		this.browser.smoothCamera = value;
		this.game.animateCamera();
	}
	openKeybinds() {
		this.modalRef = this.modalService.show(this.keybindingModal, { ignoreBackdropClick: false });
	}
	langChange() {
		this.account.language = this.language.short;
		this.audioStereoDropdown = this.genAudioStereoDropdown();
		this.audioFocusLossDropdown = this.genAudioFocusLossDropdown();
		definedLocalization.setLang(this.language.short);
	}
	async disableSafeMode() {
		if (await customConfirm(this.modalService, this.getLang(lDisableSafeModeWarning))) {
			this.storage.setBoolean(STORAGE_KEY_FAILSAFE_STATUS, false);
			location.reload();
		}
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
	get isUsingTouch() {
		return isUsingTouch;
	}
	get showKeybinderButton() {
		if (isUsingTouch) {
			return (isUsingKeyboard || this.game.input.hasGamepadConnected);
		}
		return true;
	}
	get hasWorkingAudio() {
		return !!this.game.audioEngine;
	}
	get hasAudioError() {
		return !!this.game.audioEngine;
	}
	get audioLoading() {
		return (!this.game.audioEngine || !this.volumeControls.length) && !this.isAudioDisabledByUserExternal && !failsafeMode;
	}
	get safeMode() {
		return failsafeMode;
	}
	get disableInvItemPickups() {
		return this.account.disableInvItemPickups && !this.account.disableInvItemRendering;
	}
	get audioError() {
		const err = this.game.audioEngine;
		if (err) {
			return typeof err === 'number' ?
			this.getLang(err) : err;
		}
		if (failsafeMode) {
			return this.getLang(this.lang2.lSafeModeAudio);
		}

		return undefined;
	}
	get offerAudioEnableButton() {
		return !failsafeMode;
	}
	get isAudioDisabledByUserExternal() {
		return isAudioDisabledByUser;
	}
	get failsafeMode() {
		return failsafeMode;
	}
	get audioEnabled() {
		return !this.isAudioDisabledByUser;
	}
	set audioEnabled(value: boolean) {
		this.isAudioDisabledByUser = !value;
		customConfirm(this.modalService, this.getLang(this.lang2.lEnableDisableWarn)).then(result => {
			if (result) {
				this.storage.setBoolean(STORAGE_KEY_AUDIO_DISABLE_LOADING, !value);
				location.reload();
			} else {
				this.isAudioDisabledByUser = false;
			}
		});
	}
	enableAudio() {
		//this.audio.init(this.game, this.storageService);
	}
}
