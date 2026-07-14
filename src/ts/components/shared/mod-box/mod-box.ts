import { Component, HostListener, Input, OnDestroy, TemplateRef, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { ModAction, Pony, RoleState } from '../../../common/interfaces/interfaces';
import { TIMEOUTS, ALERT_EXPIRES, SECOND, DAY } from '../../../common/constants';
import { Model } from '../../services/model';
import { PonyTownGame } from '../../../client/game';
import { faFlag, faStickyNote, faMicrophoneSlash, faEyeSlash,
	faUserCog, faExclamationCircle, faLink, faCommentDots, faAlignJustify } from '../../../client/icons';
import { StorageService } from '../../../components/services/storageService';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import moment from 'moment';
import { isHidden } from '../../../common/entities/entityUtils';
import { getSignature, writeClipboard } from '../../../common/utils';

@Component({
	selector: 'mod-box',
	templateUrl: 'mod-box.pug',
	styleUrls: ['mod-box.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ModBox implements OnDestroy {
	private alertModalRef?: BsModalRef;
	@ViewChild('alertModal', { static: true }) alertModal!: TemplateRef<any>;
	readonly flagIcon = faFlag;
	readonly noteIcon = faStickyNote;
	readonly muteIcon = faMicrophoneSlash;
	readonly hideIcon = faEyeSlash;
	readonly moreIcon = faUserCog;
	readonly linkIcon = faLink;
	readonly alertIcon = faCommentDots;
	readonly dangerIcon = faExclamationCircle;
	readonly freezeIcon = faAlignJustify;
	readonly timeoutsMod = TIMEOUTS;
	readonly timeoutsOp = TIMEOUTS.filter(e => e.value <= DAY);
	readonly alertExpires = ALERT_EXPIRES;
	alertExpiresSelected = ALERT_EXPIRES[2];
	alertMessage = '';
	reportMessage: string | undefined = undefined;
	actionReason = new Map<string, string>();
	@Input() pony!: Pony;
	isNoteOpen = false;
	accountIdHover = false;
	copiedText =  '';
	shift = false;
	constructor(
		private model: Model,
		private game: PonyTownGame,
		private storage: StorageService,
		private modalService: BsModalService
	) { }

	@HostListener('window:keydown', ['$event'])
	keydown(event: KeyboardEvent) {
		if (event && event.key.toLowerCase() === 'shift') {
			this.shift = true;
		}
	}
	@HostListener('window:keyup', ['$event'])
	keyup(event: KeyboardEvent) {
		if (event && event.key.toLowerCase() === 'shift') {
			this.shift = false;
		}
	}
	get age() {
		return (this.modInfo && this.modInfo.age);
	}
	get ageLock() {
		return (this.modInfo && this.modInfo.ageLock);
	}
	get modInfo() {
		return this.pony.modInfo;
	}
	get account() {
		return this.modInfo && this.modInfo.account;
	}
	get accountID() {
		return this.modInfo && this.modInfo.id;
	}
	get country() {
		const country = this.modInfo && this.modInfo.country;
		if (!country) {
			if (this.hasModPermission) {
				return '[??]';
			} else {
				return '';
			}
		}
		return `[${country}]`;
	}
	get lang() {
		const lang = this.modInfo && this.modInfo.language;
		return lang ? `[${lang}]` : '';
	}
	get mute() {
		return this.modInfo && this.modInfo.mute;
	}
	get muteTooltip() {
		return this.mute ? (this.mute === 'perma' ? 'Permanently Muted' : `Muted for ${this.mute}`) : 'Mute';
	}
	get shadow() {
		return this.modInfo && this.modInfo.shadow;
	}
	get shadowTooltip() {
		return this.shadow ? (this.shadow === 'perma' ? 'Permanently Shadowed' : `Shadowed for ${this.shadow}`) : 'Shadow';
	}
	get counters() {
		return this.modInfo && this.modInfo.counters;
	}
	get hasCounters() {
		const counters = this.counters;
		return counters && (counters.spam || counters.swears || counters.timeouts);
	}
	get check() {
		return this.model.modCheck;
	}
	get note() {
		return this.modInfo && this.modInfo.note;
	}
	set note(value) {
		if (this.modInfo) {
			this.modInfo.note = value;
		}
	}
	get extra() {
		if (this.storage.getBoolean('4th-wall')) {
			return this.modInfo && this.modInfo.extra;
		}
		return undefined;
	}
	ngOnDestroy() {
		if (this.isNoteOpen) {
			this.blur();
		}
	}
	className(value: string) {
		return value ? (value === 'perma' ? 'btn-danger' : 'btn-warning') : 'btn-default';
	}
	openReportInput(event: MouseEvent) {
		event.stopPropagation();
		if (this.reportMessage === undefined) {
			this.reportMessage = '';
		}
	}
	report() {
		if (this.reportMessage) {
			this.modAction(ModAction.Report, 0, this.reportMessage);
			this.reportMessage = undefined;
			this.game.select(undefined);
		}
	}
	setMute(value: number) {
		this.modAction(ModAction.Mute, value);
	}
	setShadow(value: number) {
		if (this.hasModPermission) {
			this.modAction(ModAction.Shadow, value);
		}
	}
	freezeUnfreeze(move: boolean) {
		this.modAction(ModAction.Freeze, move ? 1 : 0);
	}
	blur() {
		if (!this.hasModPermission) {
			this.isNoteOpen = false;
			return;
		}
		this.game.send(server => server.setNote(this.pony.id, this.modInfo && this.modInfo.note || ''));
		this.isNoteOpen = false;
	}
	modActionButton(action: ModAction, param = 0) {
		const act = this.check.actions.find((a: {action: ModAction}) => a.action === action);
		const reason = this.getModActionReason(act.name);
		this.modAction(act.action, param, reason);
		this.actionReason.delete(act.name);
		this.game.select(undefined);
	}
	modAction(type: ModAction, param = 0, reason = '') {
		const maxI32 = 2147483647;
		let param2 = 0;
		if (param > maxI32) {
			param2 = param - maxI32;
			param = maxI32;
		}
		return this.game.send(server => server.otherAction(this.pony.id, type, param, param2, reason));
	}
	get hasModPermission() {
		return this.game.__mod >= RoleState.Mod;
	}
	getModActionReason(action: string) {
		return this.actionReason.get(action);
	}
	setModActionReason(action: string, reason: string) {
		this.actionReason.set(action, reason);
	}
	actionInputUpdate(action: string, event: KeyboardEvent) {
		const input = event.target as HTMLInputElement;
		if (!input)
			return;
		this.setModActionReason(action, input.value);
	}
	setModActionInput(action: string) {
		if (this.shift) {
			const foundAction = (this.check.actions as any).find((a: any) => a.name === action);
			if (foundAction && !foundAction.includeTimeouts && this.game.__mod > RoleState.Op) {
				this.modAction(foundAction.action);
				return;
			}
		}

		if (!this.actionReason.has(action)) {
			this.actionReason.set(action, '');
		}
	}
	removeAlert() {
		this.game.send(server => server.setAlert(this.pony.id, '', 0));
		this.cancelAlert();
	}
	get alert() {
		const alert = this.modInfo && this.modInfo.alert;
		return (alert && new Date(alert.expires).getTime() > Date.now()) ? alert : undefined;
	}
	setAlert() {
		if (!this.modInfo)
			return;
		if (!this.modInfo.alert) {
			this.modInfo.alert = {
				expires: new Date().toISOString(),
				message: '',
			};
		}

		this.alertMessage = this.alertMessageRaw;
		this.alertModalRef = this.modalService.show(this.alertModal, { ignoreBackdropClick: true });
	}
	cancelAlert() {
		this.alertModalRef && this.alertModalRef.hide();
		this.alertModalRef = undefined;
	}
	confirmAlert() {
		if (!this.alertMessage) {
			this.cancelAlert();
			return;
		}
		this.game.send(server => server.setAlert(this.pony.id, this.alertMessage, this.alertExpiresSelected.length));
		this.cancelAlert();
	}
	get alertTimeMessage() {
		return moment(this.alertMessageExpires).fromNow(true).replace('seconds', 'secs') || '';
	}
	get alertMessageRaw() {
		return (this.modInfo && this.modInfo.alert && this.modInfo.alert.message) || '';
	}
	get alertMessageExpires() {
		return (this.modInfo && this.modInfo.alert && this.modInfo.alert.expires) || '';
	}
	get frozen() {
		return !!(this.modInfo && this.modInfo.frozen);
	}
	get freezeToolTipInfo() {
		if (isHidden(this.pony)) {
			return 'This action will unhide the player!';
		}
		if (this.modInfo && this.model && this.model.__account && this.modInfo.frozen && this.modInfo.frozen.id !== this.model.__account.id) {
			return 'The player is not frozen by you!';
		}
		return '';
	}
	copyAccountID(text: string) {
		if (this.copiedText)
			return;
		if (writeClipboard(text)) {
			this.copiedText = 'Copied to clipboard';
		} else {
			this.copiedText = 'Failed to copy';
		}
		setTimeout(() => {
			this.copiedText = '';
		}, SECOND * 2);
	}
	get timeouts() {
		if (this.mod) {
			return this.timeoutsMod;
		}
		return this.timeoutsOp;
	}
	get mod() {
		return this.game.__mod > RoleState.Op;
	}
	quickActionStyle(action: any) {
		if (this.shift && action && !action.includeTimeouts && this.game.__mod > RoleState.Op) {
			return { 'background-color' : 'rgba(255, 0, 0, 0.25)', color: 'white'};
		}
		return {};
	}
	tpMe() {
		this.modAction(ModAction.tpMe);
	}
	tpThem() {
		this.modAction(ModAction.tpThem);
	}
	sign() {
		if (this.model.__account && this.note) {
			const sign = `\n${getSignature(this.model.__account)}`;
			if (!this.note.endsWith(sign)) {
				this.note += sign;
			}
		}
	}
}
