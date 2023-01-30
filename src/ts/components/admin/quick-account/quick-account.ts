import { Component } from '@angular/core';

import { isAccountId, isModTab } from '../../adminUtils';
import { Router } from '@angular/router';

@Component({
	selector: 'quick-account',
	templateUrl: 'quick-account.pug',
	styleUrls: ['quick-account.scss'],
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
