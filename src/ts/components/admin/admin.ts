import { Component, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { TooltipConfig } from 'ngx-bootstrap/tooltip';
import { PopoverConfig } from 'ngx-bootstrap/popover';
import { hasRole } from '../../common/accountUtils';
import { AdminModel} from '../services/adminModel';
import {
	faSpinner, faSlidersH, faExclamationCircle, faUsers, faHorseHead, faMapMarkerAlt, faChartPie, faCog, faComment, faStickyNote, faComments, faFlag
} from '../../client/icons';
import { StorageService } from '../../components/services/storageService';
import * as moment from 'moment';import { isModTab } from '../../common/adminUtils';
import { AdminTabCommunicatorService } from '../services/adminTabCommunicator';
import { AdminUserSettingsEnum } from './admin-user-settings/admin-user-settings';


export function tooltipConfig() {
	return Object.assign(new TooltipConfig(), { container: 'body' });
}

export function popoverConfig() {
	return Object.assign(new PopoverConfig(), { container: 'body' });
}

@Component({
	selector: 'pony-town-app',
	templateUrl: 'admin.pug',
	styleUrls: ['admin.scss'],
	providers: [
		{ provide: TooltipConfig, useFactory: tooltipConfig },
		{ provide: PopoverConfig, useFactory: popoverConfig },
	]
})
export class AdminApp {
	readonly spinnerIcon = faSpinner;
	readonly stateIcon = faSlidersH;
	readonly eventsIcon = faExclamationCircle;
	readonly modsIcon = faComment;
	readonly accountsIcon = faUsers;
	readonly poniesIcon = faHorseHead;
	readonly originsIcon = faMapMarkerAlt;
	readonly reportsIcon = faChartPie;
	readonly otherIcon = faCog;
	readonly modsSuspiciousIcon = faComments;
	readonly modsReportsIcon = faFlag;
	readonly modsChatlog = faComment;
	readonly auditLogIcon = faStickyNote;

	readonly startOffset = (new Date(0)).toISOString();

	constructor(public model: AdminModel, private router: Router, private storage: StorageService, private tabCom: AdminTabCommunicatorService) {
		storage.setBoolean('4th-wall', true);
	}
	get timeOffset() {
		if (this.model.timeOffset === this.startOffset) {
			return undefined;
		} else {
			const momentDate = moment(new Date(this.model.timeOffset));
			moment.locale(window.navigator?.language);
			return momentDate.format('lll');
		}
	}
	resetOffset() {
		this.model.resetOffsets();
		this.router.navigate([], { queryParams: {'now': null}});
	}

	@HostListener('window:keyup', ['$event'])
	changeSettings(ev: KeyboardEvent) {
		if (ev.key === 'F4') {
			this.storage.setBoolean('animated-counters', !this.storage.getBoolean('animated-counters'));
		}
	}

	get loading() {
		if (!this.model.initialized) {
			return 'Initializing';
		} else if (!this.model.connected) {
			return 'Connecting';
		} else if (!this.model.loaded) {
			if (this.model.modTab) {
				if (!this.model.modEventsLoaded) {
					return `Fetching mods events ${this.model.getModEventsProgress()}`;
				}
			} else if (!this.model.eventsLoaded) {
				return `Fetching events ${this.model.getEventsProgress()}`;
			}
			return 'Loading';
		} else {
			return '';
		}
	}
	get clients() {
		return this.model.state.gameServers.reduce((sum, s) => sum + s.online, 0);
	}
	get eventsCount() {
		return this.model.events.length;
	}
	get modEventsCount() {
		return this.model.modEventsCount;
	}
	get accounts() {
		return this.model.counts.accounts;
	}
	get ponies() {
		return this.model.counts.characters;
	}
	get origins() {
		return this.model.counts.origins;
	}
	get modsSuspiciousCount() {
		return this.model.getCountsByType('Mod-Suspicious');
	}
	get modsReportsCount() {
		return this.model.getCountsByType('Mod-Report');
	}
	get modsOthersCount() {
		return this.model.getCountsByType('Mod-Other');
	}
	get isSuperadmin() {
		return hasRole(this.model.account, 'superadmin');
	}
	get isAdminDev() {
		return (hasRole(this.model.account, 'admin') && hasRole(this.model.account, 'dev')) || this.isSuperadmin;
	}
	@HostListener('window:go-to-account', ['$event'])
	goToAccount({ detail }: CustomEvent) {
		this.router.navigate(['/accounts', detail]);
	}
	signOut() {
		window.location.href = '/';
	}
	get animatedCounter() {
		return !!this.storage.getBoolean(AdminUserSettingsEnum.AnimatedCounters);
	}
	getCounter(counter: number) {
		return this.animatedCounter ? counter : undefined;
	}
	getName(name: string, counter: number) {
		const num = (counter || 0).toString().replace(/(\d+?)(?=(\d{3})+$)/g, '$1,');
		return this.animatedCounter ? name : `${name} (${num})`;
	}
	get serverTime() {
		if (this.model.serverTime) {
			return this.model.serverTime.format('MMMM Do YYYY HH:mm');
		}
		return '';
	}
	get renderModUI() {
		return isModTab(this.router);
	}
	get switchBtnText() {
		return this.renderModUI ? 'Mods' : 'Admin';
	}
	get switchNavigate() {
		return this.renderModUI ? 'admin' : 'mods';
	}
	goToSettings() {
		this.router.navigate(['admin', 'user-settings']);
	}

	get tabComActive () {
		return this.tabCom.type !== 'unknown';
	}
	get tabComType() {
		return this.tabCom.type;
	}
	destroyTabAware() {
		this.tabCom.destroy();
	}
}
