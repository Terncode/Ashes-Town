import { Component, OnInit, OnDestroy, NgZone, ViewChild, TemplateRef, ChangeDetectionStrategy } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { distinctUntilChanged } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { Action } from '../../../common/interfaces/interfaces';
import { GameService } from '../../services/gameService';
import { Model } from '../../services/model';
import { PonyTownGame } from '../../../client/game';
import { Dropdown } from '../directives/dropdown';
import {
	emptyIcon, faCog, faSearch, faSignOutAlt, faStepForward, faPlus, faMinus,
	faVolumeDown,
	faVolumeOff,
	faVolumeUp
} from '../../../client/icons';
import * as lang from '../../../client/localization/langSettingsBox';
import * as lang2 from '../../../client/localization/langSettingsModal';
import { definedLocalization } from '../../../client/gameUtils';
import { setMusicVolume } from '../../../client/audio/audioUtils';
import { getDefaultAudioSettings } from '../../../client/audio/volumeManager';

@Component({
	selector: 'settings-box',
	templateUrl: 'settings-box.pug',
	styleUrls: ['settings-box.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class SettingsBox implements OnInit, OnDestroy {
	readonly lang = lang;
	readonly lang2 = lang2;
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
		private gameService: GameService,
		private game: PonyTownGame,
		private zone: NgZone,
	) {
	}
	get scale() {
		return this.game.zoom;
	}
	get server() {
		return this.gameService.server && this.gameService.server.name || '';
	}
	get settings() {
		return this.model.__account && this.model.__account.settings || {};
	}
	get mod() {
		return this.model.mod;
	}
	get hasInvites() {
		return this.mod; // TEMP
	}
	get masterVolume() {
		return this.game.audioEngine?.volumeManager?.getVolume('master') ?? 0;
	}
	set masterVolume(value: number) {
		if (this.game.audioEngine?.volumeManager) {
			this.game.audioEngine.volumeManager.setVolume('master', value);
		}
	}
	get musicVolume() {
		return this.game.audioEngine?.volumeManager?.getVolume('music') ?? 0;
	}
	set musicVolume(value: number) {
		if (this.game.audioEngine) {
			setMusicVolume(this.game.audioEngine, value);
		}
	}
	get musicLocale() {
		return this.getLang(lang2.lMusicVolume);
	}
	get masterVolumeIcon() {
		return this.masterVolume === 0 ? faVolumeOff : (this.masterVolume < 50 ? faVolumeDown : faVolumeUp);
	}
	get musicVolumeIcon() {
		return this.musicVolume === 0 ? faVolumeOff : (this.musicVolume < 50 ? faVolumeDown : faVolumeUp);
	}
	ngOnInit() {
		this.subscription = this.game.onClock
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
	toggleMasterVolume() {
		if (this.masterVolume) {
			this.masterVolume = 0;
		} else {
			this.masterVolume = getDefaultAudioSettings().master;
		}
	}
	toggleMusicVolume() {
		if (this.musicVolume) {
			this.musicVolume = 0;
		} else {
			this.musicVolume = getDefaultAudioSettings().music;
		}
	}
	openAudioSettings() {
		this.modalRef = this.modalService.show(this.settingsModal, { ignoreBackdropClick: true, initialState: 'audio' });
		this.dropdown.close();
	}
	get musicTrack() {
		return this.game.audioEngine?.music.playing && this.game.audioEngine?.music.trackName;
	}
	nextMusicTrack() {
		this.game.audioEngine?.nextMusicTrack();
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
	get hasWorkingAudio() {
		return !!this.game.audioEngine;
	}
}

