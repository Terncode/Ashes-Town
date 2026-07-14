import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { isAccountId, isModTab } from '../../../common/admin/adminUtils';

@Component({
	selector: 'quick-account',
	templateUrl: 'quick-account.pug',
	styleUrls: ['quick-account.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class QuickAccount {
	constructor(private router: Router) {}
	onAccountIdChange(input: InputEvent) {
		const value = (input.target as HTMLInputElement).value;
		if (value) {
			const path = isModTab(this.router) ? 'mods' : 'admin';
			if (isAccountId(value)) {
				(input.target as HTMLInputElement).value = '';
				this.router.navigate([path, 'accounts', value]);
			}
		}
	}
}
