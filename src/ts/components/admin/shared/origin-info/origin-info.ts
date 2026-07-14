import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { BannedMuted } from '../../../../common/interfaces/adminInterfaces';
import { AdminModel } from '../../../services/adminModel';
import { countryCodeToName } from '../../../../common/countries';
import { isModTab } from '../../../../common/admin/adminUtils';
import { Router } from '@angular/router';
import { Origin } from '../../../../common/interfaces/dbInterfaces';

@Component({
	selector: 'origin-info',
	templateUrl: 'origin-info.pug',
	styleUrls: ['origin-info.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class OriginInfo {
	@Input() origin?: Origin;
	constructor(private model: AdminModel, private router: Router) {
	}
	get countryName() {
		return countryCodeToName[this.origin && this.origin.country || '??'] || 'Unknown';
	}
	toggleBan(field: keyof BannedMuted, value: number) {
		if (this.origin) {
			this.model.updateOrigin({ ip: this.origin.ip, country: this.origin.country, [field]: value });
		}
	}
	get routerLink() {
		return [isModTab(this.router) ? '/mods' : '/admin', 'origins', this.origin!.ip, this.origin!.country];
	}
}
