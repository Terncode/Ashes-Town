import { Component, ElementRef, EventEmitter, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { SettingsService } from '../../services/settingsService';
import { StorageService } from '../../services/storageService';
import { PonyTownGame } from '../../../client/game';
import { definedLocalization } from '../../../client/gameUtils';
import { isUsingTouch } from '../../../client/data';
import { InputUserEvent, KeyString } from '../../../client/input/input';
import { localizeInputs, localizeKeyMap } from '../../../client/localization/langInput';
import * as lang from '../../../client/localization/langKeybinds';
import { faDownload, faUpload } from '../../../generated/fa-icons';
import { attachDebugMethod } from '../../../common/utils';

@Component({
	selector: 'keybinding-modal',
	templateUrl: 'keybinding-modal.pug',
	styleUrls: ['keybinding-modal.scss'],
})
export class KeybindingModal implements  OnDestroy, OnInit {
	@ViewChild('ref', { static: true }) ref!: ElementRef<HTMLDivElement>;
	@Output() close = new EventEmitter();
	lang = lang
	availableKeyBinds: [InputUserEvent, string | number][] = localizeInputs;
	selected?: [InputUserEvent, string | number, (event: string) => void];
	private mappingCopy: string = '';
	readonly exportIcon = faDownload;
	readonly importIcon = faUpload;
	constructor(
		private settingsService: SettingsService,
		private storage: StorageService,
		private game: PonyTownGame,
	) {
		this.settingsService;
		this.storage;
		attachDebugMethod('key', this);
	}
	ngOnInit() {
		const modal = this.ref.nativeElement.parentElement!.parentElement!.parentElement!; // TODO: Find better solution
		const s = modal.style;
		s.width = s.maxWidth = s.minWidth = '600px';

		this.mappingCopy = this.game.input.keyMapper.stringify();
	}
	ngOnDestroy() {
		document.body.classList.remove('keybind-modal-opened');
	}

	getKey(event: InputUserEvent, pos: number) {
		const key = this.game.input.keyMapper.getAssigned(event, pos);
		if (key) {
			const locale = localizeKeyMap.get(key as any);
			return locale ? this.getLang(locale) : key;
		}
		return `[ ${this.getLang(lang.lNotAssigned)} ]`;
	}
	setKey(event: InputUserEvent, pos: number) {
		if (this.selected) {
			return;
		}
		const keyMapper = (key: string) => {
			this.game.input.keyMapper.unassign(event,  pos);
			if (key !== KeyString.ESCAPE) {
				this.game.input.keyMapper.assign(key as KeyString, event,  pos);
			}
			this.selected = undefined;
			setTimeout(() => {
				this.game.input.keyBind();
			}, 250);
			//if (event.code === KeyString.ESCAPE) {}
		};
		this.game.input.keyBind(keyMapper);
		this.selected = [event, pos, keyMapper];
	}
	reset() {
		this.game.input.keyMapper.resetDefaults();
	}
	cancel() {
		this.game.input.keyMapper.parse(this.mappingCopy);
		this.close.emit();
	}
	ok() {
		this.close.emit();
	}
	get input() {
		return this.game.input;
	}
	getKeyBidingClass(event: InputUserEvent, pos: number) {
		return this.selected && this.selected[0] === event && this.selected[1] === pos ? 'binding' : '';
	}
	getLang(index: number | string) {
		return typeof index === 'string' ? index : definedLocalization.get(index);
	}
	get isUsingTouch() {
		return isUsingTouch;
	}
	get hasGamepadConnected() {
		return this.game.input.hasGamepadConnected;
	}
}
