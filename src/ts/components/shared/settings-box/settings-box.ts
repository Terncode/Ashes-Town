import { Component, OnInit, OnDestroy, NgZone, ViewChild, TemplateRef } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { distinctUntilChanged } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { Action } from '../../../common/interfaces/interfaces';
import { GameService } from '../../services/gameService';
import { Model } from '../../services/model';
import { PonyTownGame } from '../../../client/game';
import { Dropdown } from '../directives/dropdown';
import {
	emptyIcon, faCog, faSearch, faSignOutAlt, faStepForward, faVolumeOff, faVolumeUp, faVolumeDown, faPlus, faMinus
} from '../../../client/icons';
import { SettingsService } from '../../services/settingsService';
import { Audio } from '../../services/audio';
import * as lang from '../../../client/localization/langSettingsBox';
import { definedLocalization } from '../../../client/gameUtils';


@Component({
	selector: 'settings-box',
	templateUrl: 'settings-box.pug',
	styleUrls: ['settings-box.scss'],
})
export class SettingsBox implements OnInit, OnDestroy {
	readonly lang = lang;
	readonly cogIcon = faCog;
	readonly searchIcon = faSearch;
	readonly signOutIcon = faSignOutAlt;
	readonly forwardIcon = faStepForward;
	readonly emptyIcon = emptyIcon;
	readonly plusIcon = faPlus;
	readonly minusIcon = faMinus;
	modalRef?: BsModalRef;
	time?: string;
	@ViewChild('dropdown', { static: true }) dropdown!: Dropdown;
	@ViewChild('actionsModal', { static: true }) actionsModal!: TemplateRef<any>;
	@ViewChild('settingsModal', { static: true }) settingsModal!: TemplateRef<any>;
	@ViewChild('invitesModal', { static: true }) invitesModal!: TemplateRef<any>;
	private subscription?: Subscription;
	constructor(
		private model: Model,
		private modalService: BsModalService,
		private settingsService: SettingsService,
		private gameService: GameService,
		private game: PonyTownGame,
		private audio: Audio,
		private zone: NgZone,
	) {
	}
	get scale() {
		return this.game.zoom;
	}
	get musicVolume() {
		return this.game.musicVolume;
	}
	set musicVolume(value: number) {
		this.settingsService.browser.musicVolume = value;
		this.settingsService.saveBrowserSettings();
		this.audio.musicPlayer.setVolume(value);
	}
	get ambientVolume() {
		return this.game.ambientVolume;
	}
	set ambientVolume(value: number) {
		this.settingsService.browser.ambientVolume = value;
		this.settingsService.saveBrowserSettings();
		this.audio.ambientPlayer.setVolume(value);
	}
	get server() {
		return this.gameService.server && this.gameService.server.name || '';
	}
	get settings() {
		return this.model.__account && this.model.__account.settings || {};
	}
	get musicTrack() {
		return this.game.audio.musicPlayer.trackName;
	}
	get ambientTrack() {
		return this.game.audio.ambientPlayer.trackName;
	}
	get musicVolumeIcon() {
		return this.musicVolume === 0 ? faVolumeOff : (this.musicVolume < 50 ? faVolumeDown : faVolumeUp);
	}
	get ambientVolumeIcon() {
		return this.ambientVolume === 0 ? faVolumeOff : (this.ambientVolume < 50 ? faVolumeDown : faVolumeUp);
	}
	get mod() {
		return this.model.mod;
	}
	get hasInvites() {
		return this.mod; // TEMP
	}
	ngOnInit() {
		this.game.onClock
			.pipe(
				distinctUntilChanged(),
			)
			.subscribe(text => {
				if (this.dropdown.isOpen) {
					this.zone.run(() => this.time = text);
				} else {
					this.time = text;
				}
			});
	}
	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
	}
	toggleMusicVolume(event: Event) {
		event.stopPropagation();
		this.musicVolume = this.musicVolume === 0 ? 50 : 0;
	}
	toggleAmbientVolume(event: Event) {
		event.stopPropagation();
		this.ambientVolume = this.ambientVolume === 0 ? 50 : 0;
	}
	musicVolumeStarted() {
		this.game.audio.musicPlayer.playNext();
	}
	// ambientVolumeStarted() {
	// 	this.game.audio.ambientPlayer.forcePlay();
	// }
	nextMusicTrack() {
		this.game.audio.musicPlayer.playNext();
	}
	// nextAmbientTrack() {
	// 	this.game.audio.ambientPlayer.playRandomTrack();
	// }
	leave() {
		if (this.game.frozen)
			return;
		this.gameService.leave('From settings dropdown');
		this.dropdown.close();
	}
	zoomOut() {
		this.game.zoomOut();
	}
	zoomIn() {
		this.game.zoomIn();
	}
	unhideAllHiddenPlayers() {
		if (this.game.frozen)
			return;
		this.game.send(server => server.action(Action.UnhideAllHiddenPlayers));
		this.dropdown.close();
	}
	openModal(template: TemplateRef<any>) {
		this.modalRef = this.modalService.show(template, { ignoreBackdropClick: true });
	}
	openSettings() {
		this.openModal(this.settingsModal);
		this.dropdown.close();
	}
	openActions() {
		this.openModal(this.actionsModal);
		this.dropdown.close();
	}
	disableUI() {
		this.game.enableDisableUI();
	}
	openInvites() {
		if (BETA) {
			this.openModal(this.invitesModal);
			this.dropdown.close();
		}
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
