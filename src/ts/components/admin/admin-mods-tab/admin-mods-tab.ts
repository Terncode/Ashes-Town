import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AdminModel } from '../../services/adminModel';
import { StorageService } from '../../services/storageService';
import { AdminUserSettingsEnum } from '../admin-user-settings/admin-user-settings';


@Component({
	selector: 'admin-mods-tab',
	templateUrl: 'admin-mods-tab.pug',
	styleUrls: ['admin-mods-tab.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminModsTab {
	private _search = '';
	constructor(public model: AdminModel, private storage: StorageService, private router: Router) {}

	get suspiciousCount() {
		return this.model.counts.suspiciousMessages;
	}
	get reportsCount() {
		return this.model.modEvents['Mod-Report'].length;
	}
	get othersCount() {
		return this.model.modEvents['Mod-Other'].length;
	}
	get animatedCounters() {
		return !this.storage.getBoolean(AdminUserSettingsEnum.AnimatedCounters);
	}
	set search(value: string) {
		if (this._search !== value) {
			this._search = value;
			if (this._search.length === 24 && /[0-9A-Fa-f]{6}/g.test(this._search)) {
				this.router.navigate(['accounts', this._search]);
			}
		}
	}
	get search() {
		return this._search;
	}
}
