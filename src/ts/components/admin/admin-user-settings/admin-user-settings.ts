import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TabCommunicator } from '../../../client/tabCommunicator';
import { StorageService } from '../../services/storageService';

export enum AdminUserSettingsEnum {
	AnimatedCounters = 'nmm-animated-counters',
	TabAwareness = 'nmm-tab-awareness',
	backgroundAdjust = 'nmm-background-adjust',
}

@Component({
	selector: 'admin-user-settings-cheat',
	templateUrl: 'admin-user-settings.pug',
	styleUrls: ['admin-user-settings.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminUserSettings {
	constructor(private storage: StorageService) {
		this.updateBackground();
	}
	updateBackground() {
		if (this.backgroundAdjust) {
			document.body.classList.add('bg-fix');
		} else {
			document.body.classList.remove('bg-fix');
		}
	}
	get animatedCounter() {
		return !!this.storage.getBoolean(AdminUserSettingsEnum.AnimatedCounters);
	}
	set animatedCounter(value: boolean) {
		this.storage.setBoolean(AdminUserSettingsEnum.AnimatedCounters, value);
	}
	get backgroundAdjust() {
		return !!this.storage.getBoolean(AdminUserSettingsEnum.backgroundAdjust);
	}
	set backgroundAdjust(value: boolean) {
		this.storage.setBoolean(AdminUserSettingsEnum.backgroundAdjust, value);
		this.updateBackground();
	}
	get tabAwareness() {
		return !!this.storage.getBoolean(AdminUserSettingsEnum.TabAwareness);
	}
	set tabAwareness(value: boolean) {
		this.storage.setBoolean(AdminUserSettingsEnum.TabAwareness, value);
	}
	get tabAwarenessSupport() {
		return TabCommunicator.available;
	}
}
