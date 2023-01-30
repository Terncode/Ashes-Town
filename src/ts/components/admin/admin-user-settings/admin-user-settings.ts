import { Component } from '@angular/core';
import { StorageService } from '../../services/storageService';

export enum AdminUserSettingsEnum {
	AnimatedCounters = 'nmm-animated-counters',
}

@Component({
	selector: 'admin-user-settings-cheat',
	templateUrl: 'admin-user-settings.pug',
	styleUrls: ['admin-user-settings.scss'],
})
export class AdminUserSettings {
	constructor(private storage: StorageService) {}

	get animatedCounter() {
		return !!this.storage.getBoolean(AdminUserSettingsEnum.AnimatedCounters);
	}
	set animatedCounter(value: boolean) {
		this.storage.setBoolean(AdminUserSettingsEnum.AnimatedCounters, value);
	}
}
