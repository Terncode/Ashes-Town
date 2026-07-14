import { Component, ElementRef, EventEmitter, HostListener, OnInit, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { isUsingTouch } from '../../../client/data';
import { UserInput, KeyString } from '../../../client/input/input';
import * as lang from '../../../client/localization/langKeybinds';
import { faDownload, faUpload } from '../../../generated/fa-icons';
import { readFileAsText } from '../../../client/clientUtils';
import { includes, last, pushUniq, removeItem } from '../../../common/utils';
import { localizeInputs, localizeKeyMap } from '../../../client/localization/langInput';
import { definedLocalization } from '../../../client/gameUtils';
import { saveAs } from '../../../client/saveAs';

type KeySelector = {
	userInput: UserInput;
	pos: number;
	keys: string[];
	callback: (event: string, value: number) => void
};

@Component({
	selector: 'keybinding-modal',
	templateUrl: 'keybinding-modal.pug',
	styleUrls: ['keybinding-modal.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class KeybindingModal implements OnInit {
	lang = lang;
	@ViewChild('ref', { static: true }) ref!: ElementRef<HTMLDivElement>;
	@Output() close = new EventEmitter();
	availableKeyBinds: [UserInput, string | number][] = localizeInputs;
	selected?: KeySelector;
	modifiersKeys = [
		KeyString.ALT_LEFT,
		KeyString.ALT_RIGHT,
		KeyString.SHIFT_LEFT,
		KeyString.SHIFT_RIGHT,
		KeyString.CONTROL_LEFT,
		KeyString.CONTROL_RIGHT,
	];
	private mappingCopy = '';
	readonly exportIcon = faDownload;
	readonly importIcon = faUpload;
	dupes: Set<string>;
	constructor(
		private game: PonyTownGame,
	) {
		this.dupes = this.game.input.keyMapper.getDuplicates();
	}
	ngOnInit() {
		this.adjustModal();
		this.mappingCopy = this.game.input.keyMapper.stringify();
	}
	@HostListener('window:resize')
	adjustModal() {
		const modal = this.ref.nativeElement.parentElement!.parentElement!.parentElement!; // TODO: Find better solution
		const s = modal.style;
		if (window.innerWidth > 750) {
			s.minWidth = '750px';
			s.marginLeft = `-125px`;
			s.width = '100%';
		} else {
			s.minWidth = s.marginLeft = s.width = '';
		}
	}

	private localizeMap(keys: string[]) {
		return keys.map(key => {
			const k = localizeKeyMap.get(key);
			return k ? typeof k === 'string' ? k : definedLocalization.get(k) || key : key;
		}).join(' + ');
	}
	getKey(event: UserInput, pos: number) {
		if	(this.selected && this.selected.userInput === event && this.selected.pos === pos) {
			return this.localizeMap(this.selected.keys);
		}
		const keys = this.game.input.keyMapper.getAssigned(event, pos);
		if (keys.length) {
			return this.localizeMap(keys);
		}
		return `[ ${this.getLang(lang.lNotAssigned)} ]`;
	}
	setKey(userInput: UserInput, pos: number) {
		if (this.selected) {
			return;
		}
		const pressed: KeyString[] = [];
		this.game.input.keyMapper.unassign(userInput,  pos);
		const keys: string[] = [];
		const confirm = () => {
			if (keys.length === 1) {
				this.game.input.keyMapper.assign(keys[0], userInput,  pos);
			} else {
				this.game.input.keyMapper.assignCombo(keys, userInput,  pos);
			}
			this.selected = undefined;
			this.dupes = this.game.input.keyMapper.getDuplicates();
		};

		const keyMapper = (key: string, value: number): boolean => {
			if (value) {
				pushUniq(pressed, key);
			}  else {
				removeItem(pressed, key);
			}
			if (!this.selected) {
				if (!pressed.length) {
					this.game.input.keyBind();
				}
				return false;
			}

			if (key === KeyString.ESCAPE || key === KeyString.GAMEPAD_BUTTON_BACK) {
				this.selected = undefined;
				return false;
			}
			if (value) {
				pushUniq(keys, key);
				if (!includes(this.modifiersKeys, key)) {
					confirm();
				}
			} else {
				if (last(keys) === key) {
					if (keys.length === 1) {
						confirm();
						return false;
					}
					removeItem(keys, key);
				} else {
					confirm();
				}
			}
			return true;
		};
		this.game.input.keyBind(keyMapper);
		this.selected = {
			callback: keyMapper,
			keys,
			pos,
			userInput
		};
	}
	reset() {
		this.game.input.keyMapper.resetDefaults();
		this.dupes = this.game.input.keyMapper.getDuplicates();
	}
	cancel() {
		this.game.input.keyMapper.parse(this.mappingCopy);
		this.selected = undefined;
		this.game.input.keyBind();
		this.close.emit();
	}
	ok() {
		this.selected = undefined;
		this.game.input.keyBind();
		this.close.emit();
	}
	get input() {
		return this.game.input;
	}
	getKeyBidingClass(event: UserInput, pos: number) {
		if (this.selected && this.selected.userInput === event && this.selected.pos === pos) {
			return 'binding';
		} else {
			const key = this.game.input.keyMapper.getAssigned(event, pos).join('');
			if (this.dupes.has(key)) {
				return 'dupe';
			} else if (!key) {
				return 'not-assigned';
			}
			return '';
		}
	}
	get isUsingTouch() {
		return isUsingTouch;
	}
	get hasGamepadConnected() {
		return this.game.input.hasGamepadConnected;
	}
	export() {
		const data = JSON.stringify(this.game.input.keyMapper.stringify());
		saveAs(new Blob([data], { type: 'text/plain;charset=utf-8' }), `ashes-town-keymappings.json`);
	}
	async import(file: File | undefined) {
		if (file) {
			const text = await readFileAsText(file);
			const data = JSON.parse(text) as any;
			this.game.input.keyMapper.parse(data);
		}
	}
	getLang(index: number | string) {
		return typeof index === 'string' ? index : definedLocalization.get(index);
	}
}
