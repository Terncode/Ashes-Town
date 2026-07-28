import { Component, Input, OnChanges, SimpleChanges, TemplateRef, ViewChild, HostListener, ChangeDetectionStrategy } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { compact } from 'lodash';
import { DAY, MINUTE, ALERT_EXPIRES } from '../../../../common/constants';
import { hasFlag, fromNow, toInt, setFlag, isNullUndefined, getSignature } from '../../../../common/utils';
import {
	AccountFlags, accountCounters, accountFlags, supporterFlags, BannedMuted, DuplicatesInfo, SupporterFlags
} from '../../../../common/interfaces/adminInterfaces';
import { supporterData, getAccSupporterLevel as getSupporterLevel, getAge, isPastSupporter, isModTab } from '../../../../common/admin/adminUtils';
import { AdminModel } from '../../../services/adminModel';
import { AccountCounters } from '../../../../common/interfaces/interfaces';
import {
	faCog, faMinus, faPlus, faCheck, faFlag, faStickyNote, faCertificate, faIdBadge, faEnvelope, faFont,
	faClock, faBan, faMapMarkerAlt, faLocationArrow, faQuestionCircle
} from '../../../../client/icons';
import { Router } from '@angular/router';
import { customConfirm } from '../../../../client/popups/confirm';
import { Account } from '../../../../common/interfaces/dbInterfaces';

const EMPTY_ROLES: string[] = [];
const oldTime = fromNow(-14 * DAY).getTime();
const newTime = fromNow(-DAY).getTime();

const accountDuplicatesIntervalTime = 10 * MINUTE;
const accountDuplicates = new Map<string, DuplicatesInfo>();

const predefinedAlerts = [
	{
		name: 'swearing',
		message: `Your account has been flagged for inappropriate language. `
			+ `Continuing that behavior may result in a permanent ban.`
	},
	{
		name: 'behaviour',
		message: `Your account has been timed out for inappropriate language and behavior. `
			+ `Continuing that behavior may result in a permanent ban.`
	},
	{
		name: 'erp:ban1',
		message: `Your access to Ashes.Town has been terminated for ERPing below the minimum required age of eighteen. `
	},
	{
		name: 'erp:ban2',
		message: `Your access to Ashes.Town has been permanently terminated for ERP with pedophilic elements.  `
	},
	{
		name: 'under',
		message: `Your account has been reported for being underage, this game is recommended for those over the age of 16. `
			+ `Continuing that may result in a permanent ban.`
	},
	{
		name: 'ерп1',
		message: `Доступ к игре заблокирован по причине ERP будучи несовершеннолетним.`
	},
	{
		name: 'ерп2',
		message: `Доступ к игре заблокирован навсегда по причине ERP с элементами педофилии.`
	},
	{
		name: 'спам1',
		message: `Вам выдано предупреждение за спам. При продолжении такого поведения доступ к чату может быть ограничен.`
	},
	{
		name: 'спам2',
		message: `Доступ к чату ограничен по причине спама. При продолжении такого поведения доступ к игре может быть заблокирован.`
	},
	{
		name: 'оск',
		message: `Доступ к чату ограничен по причине оскорбления других игроков. При продолжении такого поведения доступ к игре может быть заблокирован.`
	},
];

@Component({
	selector: 'account-info',
	templateUrl: 'account-info.pug',
	styleUrls: ['account-info.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AccountInfo implements OnChanges {
	readonly counters = accountCounters;
	readonly flags = accountFlags;
	readonly supporterFlags = supporterFlags;
	readonly cogIcon = faCog;
	readonly minusIcon = faMinus;
	readonly plusIcon = faPlus;
	readonly checkIcon = faCheck;
	readonly flagIcon = faFlag;
	readonly noteIcon = faStickyNote;
	readonly newIcon = faCertificate;
	readonly duplicateBrowserIdIcon = faIdBadge;
	readonly duplicateEmailIcon = faEnvelope;
	readonly duplicateNameIcon = faFont;
	readonly duplicatePermaIcon = faBan;
	readonly teleportIcon = faMapMarkerAlt;
	readonly teleportIcon2 = faLocationArrow;
	predefinedAlerts = predefinedAlerts;
	alertExpires = ALERT_EXPIRES;
	alertExpire = ALERT_EXPIRES[3];
	alertMessage = '';
	reportMessage: string | undefined = undefined;
	kickMessage: string | undefined = undefined;
	@Input() account!: Account;
	@Input() extendedAuths = false;
	@Input() popoverPlacement?: string;
	@Input() adaptivePosition?: boolean;
	@Input() showDuplicates = false;
	@ViewChild('alertModal', { static: true }) alertModal!: TemplateRef<any>;
	note?: string;
	duplicates?: DuplicatesInfo;
	private alertModalRef?: BsModalRef;
	private _isNoteOpen = false;
	constructor(private model: AdminModel, private modalService: BsModalService, private router: Router) {
	}
	ngOnChanges(changes: SimpleChanges) {
		if (changes.account || changes.showDuplicates) {
			if (changes.account?.previousValue?._id !== this.account?._id) {
				this.duplicates = undefined;
			}
			this.updateDuplicates();
		}
	}
	get age() {
		return this.account.birthdate ? getAge(this.account.birthdate) : '-';
	}
	get alert() {
		const alert = this.account.alert;
		return (alert && alert.expires.getTime() > Date.now()) ? alert : undefined;
	}
	get isNew() {
		return this.account.createdAt && this.account.createdAt.getTime() > newTime;
	}
	get isNoteOpen() {
		return this._isNoteOpen;
	}
	set isNoteOpen(value: boolean) {
		if (this._isNoteOpen !== value) {
			this._isNoteOpen = value;

			if (value) {
				this.note = this.account.note;
			}
		}
	}
	get isInactive() {
		return this.account && this.account.lastVisit && this.account.lastVisit.getTime() < oldTime;
	}
	get roles() {
		return this.account.roles ? this.account.roles.filter(r => r !== 'superadmin') : EMPTY_ROLES;
	}
	get flagClass() {
		const counters = this.account.counters;

		if (this.account.flags) {
			return 'text-banned';
		} else if (!counters && !this.account.supporterFlags) {
			return 'text-muted';
		} else if (counters && ((counters.spam || 0) > 100 || (counters.swears || 0) > 10)) {
			return 'text-alert';
		} else {
			return 'text-present';
		}
	}
	get hasDuplicateNote() {
		return this.account.note && /duplicate/i.test(this.account.note);
	}
	hasFlag(value: AccountFlags) {
		return hasFlag(this.account.flags, value);
	}
	toggleFlag(value: AccountFlags) {
		this.model.setAccountFlags(this.account._id, this.account.flags ^ value);
	}
	toggleBan(field: keyof BannedMuted, value: number) {
		this.model.setAccountBanField(this.account._id, field, value);
	}
	kick() {
		this.model.kick(this.account._id, this.kickMessage || '');
		this.kickMessage = undefined;
	}
	async report() {
		if (this.reportMessage) {
			await this.model.report(this.account._id, this.reportMessage);
			this.reportMessage = undefined;
		}
	}
	blur() {
		this.model.setNote(this.account._id, this.note || '');
		this.isNoteOpen = false;
	}
	decrementCounter(name: keyof AccountCounters) {
		if (this.getCounter(name) > 0) {
			this.setCounter(name, this.getCounter(name) - 1);
		}
	}
	incrementCounter(name: keyof AccountCounters) {
		this.setCounter(name, this.getCounter(name) + 1);
	}
	getCounter(name: keyof AccountCounters) {
		const counters = this.account.counters;
		return toInt(counters && counters[name]);
	}
	setCounter(name: keyof AccountCounters, value: number) {
		const counters = this.account.counters || (this.account.counters = {});
		counters[name] = value;
		this.model.setAccountCounter(this.account._id, name, value);
	}
	removeAlert() {
		this.model.setAlert(this.account._id, '', 0);
	}
	setAlert() {
		this.alertMessage = this.alert ? this.alert.message : '';
		this.alertExpire = this.alertExpires[2];
		this.alertModalRef = this.modalService.show(this.alertModal, { ignoreBackdropClick: true });
	}
	cancelAlert() {
		this.alertModalRef && this.alertModalRef.hide();
		this.alertModalRef = undefined;
	}
	confirmAlert() {
		this.model.setAlert(this.account._id, this.alertMessage, this.alertExpire.length);
		this.cancelAlert();
	}
	private updateDuplicates() {
		const account = this.account;

		if (this.showDuplicates && account) {
			const cached = accountDuplicates.get(account._id);
			const threshold = fromNow(-accountDuplicatesIntervalTime);

			if (cached && cached.generatedAt > threshold.getTime()) {
				this.duplicates = cached;
			} else {
				this.model.getAllDuplicatesQuickInfo(account._id)
					.then(duplicates => {
						if (duplicates) {
							accountDuplicates.set(account._id, duplicates);
							if (this.account?._id === account._id) {
								this.duplicates = duplicates;
							}
						}
					});
			}
		}
	}
	teleportTo() {
		this.model.teleportTo(this.account._id);
	}
	teleportThem() {
		this.model.teleportThem(this.account._id);
	}
	// supporters
	get hasSupporterInfo() {
		return !!(!isNullUndefined(this.account.supporterLevel) || this.account.supporterFlags || this.account.supporterDeclinedSince);
	}
	get supporterClass() {
		return !isNullUndefined(supporterData(this.account)) ? 'badge-success' : 'badge-warning';
	}
	get supporterTitle() {
		const supporter = this.account.supporterFlags!;
		const flagSupporter = (supporter & SupporterFlags.SupporterMask) !== 0;
		const levelSupporter = getSupporterLevel(this.account);
		const ignoreLevel = hasFlag(supporter, SupporterFlags.IgnoreSupporterLevel);
		const pastSupporter = hasFlag(supporter, SupporterFlags.PastSupporter);

		const source = 'Manual';

		return compact([
			flagSupporter && 'flags',
			!isNullUndefined(levelSupporter) && source,
			ignoreLevel && 'ignore',
			!levelSupporter && this.account.supporterDeclinedSince && 'declined',
			pastSupporter && 'past',
		]).join(', ');
	}
	get supporterIcon() {
		const hasSupport = getSupporterLevel(this.account);
		const hasIgnoreFlag = hasFlag(this.account.supporterFlags, SupporterFlags.IgnoreSupporterLevel);
		const hasDeclined = !!this.account.supporterDeclinedSince;
		if (!isNullUndefined(hasSupport)) {
			return faQuestionCircle;
		}

		return ((hasIgnoreFlag || !hasDeclined) ? faFlag : faClock);
	}
	get hasAnySupporter() {
		return (this.account.supporterFlags! & SupporterFlags.SupporterMask) !== 0;
	}
	get hasPastSupporter() {
		return hasFlag(this.account.supporterFlags, SupporterFlags.PastSupporter);
	}
	get supporterLevel() {
		return supporterData(this.account);
	}
	get supporterLevelString() {
		const level = supporterData(this.account);
		return isNullUndefined(level) ? (isPastSupporter(this.account) ? 'P' : '') : level;
	}
	isSupporter(level: number) {
		return (this.account.supporterFlags! & SupporterFlags.SupporterMask) === level;
	}
	setSupporter(level: number) {
		const supporter = (this.account.supporterFlags! & ~SupporterFlags.SupporterMask) | level;
		this.model.setSupporterFlags(this.account._id, supporter);
	}
	hasSupporterFlag(value: SupporterFlags) {
		return hasFlag(this.account.supporterFlags, value);
	}
	toggleSupporterFlag(value: SupporterFlags) {
		this.model.setSupporterFlags(this.account._id, this.account.supporterFlags! ^ value);
	}
	async resetSupporterFlags() {
		if (await customConfirm( this.modalService, 'Are you sure you want to reset supporter flags?\nThis action is irreversible')) {
			this.model.setSupporterFlags(this.account._id, 0);
		}
	}
	// past supporter
	get isForcePastSupporter() {
		return hasFlag(this.account.supporterFlags, SupporterFlags.ForcePastSupporter);
	}
	get isIgnorePastSupporter() {
		return hasFlag(this.account.supporterFlags, SupporterFlags.IgnorePastSupporter);
	}
	toggleForcePastSupporter() {
		const has = hasFlag(this.account.supporterFlags, SupporterFlags.ForcePastSupporter);
		const supporter = setFlag(this.account.supporterFlags, SupporterFlags.ForcePastSupporter, !has);
		this.model.setSupporterFlags(this.account._id, supporter);
	}
	toggleIgnorePastSupporter() {
		const has = hasFlag(this.account.supporterFlags, SupporterFlags.IgnorePastSupporter);
		const supporter = setFlag(this.account.supporterFlags, SupporterFlags.IgnorePastSupporter, !has);
		this.model.setSupporterFlags(this.account._id, supporter);
	}
	get routerLink() {
		return [isModTab(this.router) ? '/mods' : '/admin', 'accounts', this.account._id];
	}
	sign() {
		if (this.model.account && this.note) {
			const sign = `\n${getSignature(this.model.account)}`;
			if (!this.note.endsWith(sign)) {
				this.note += sign;
			}
		}
	}
	@HostListener('window:click', ['$event'])
	blurClick(event: PointerEvent) {
		const ev = event.target as HTMLElement;
		if (this.isNoteOpen && event.target && ev.tagName === 'DIV') {
			this.blur();
		}
	}
}
