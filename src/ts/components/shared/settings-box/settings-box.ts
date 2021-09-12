import { Component, OnInit, OnDestroy, NgZone, ViewChild, TemplateRef } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { distinctUntilChanged } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { Action } from '../../../common/interfaces';
import { GameService } from '../../services/gameService';
import { Model } from '../../services/model';
import { PonyTownGame } from '../../../client/game';
import { Dropdown } from '../directives/dropdown';
import {
	emptyIcon, faCog, faSearch, faSignOutAlt, faStepForward, faVolumeOff, faVolumeUp, faVolumeDown, faPlus, faMinus
} from '../../../client/icons';
import * as lang from '../../../client/localizationStrings/langSettingsBox';
import { definedLocalization } from '../../../client/gameUtils';
import { AudioEngine } from '../../../client/Audio/audioEngine';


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
	audio: AudioEngine;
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
		private gameService: GameService,
		private game: PonyTownGame,
		private zone: NgZone,
	) {
		this.audio = this.game.audioEngine;
	}
	get scale() {
		return this.game.scale;
	}
	get masterVolume() {
		return this.audio.volumeHandler.getMasterVolume();
	}
	set masterVolume(value: number) {
		this.audio.volumeHandler.setMasterVolume(value);
	}
	get server() {
		return this.gameService.server && this.gameService.server.name || '';
	}
	get settings() {
		return this.model.account && this.model.account.settings || {};
	}
	get musicTrack() {
		return this.game.audioEngine.soundMixer.musicPlayer.trackName;
	}
	get musicVolumeIcon() {
		return this.masterVolume === 0 ? faVolumeOff : (this.masterVolume < 50 ? faVolumeDown : faVolumeUp);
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
	toggleMusicVolume() {
		this.masterVolume = this.masterVolume === 0 ? 50 : 0;
	}
	musicVolumeStarted() {
		this.game.audioEngine.soundMixer.musicPlayer.forcePlay();
	}
	ambientVolumeStarted() {
		this.game.audioEngine.soundMixer.ambientPlayer.forcePlay();
	}
	nextMusicTrack() {
		this.game.audioEngine.soundMixer.musicPlayer.playRandomTrack();
	}
	nextAmbientTrack() {
		this.game.audioEngine.soundMixer.ambientPlayer.playRandomTrack();
	}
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
	openModal(template: TemplateRef<any>, tab?: string) {
		this.modalRef = this.modalService.show(template, { ignoreBackdropClick: true, initialState: tab });
	}
	openSettings(tab: string) {
		this.openModal(this.settingsModal, tab);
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
