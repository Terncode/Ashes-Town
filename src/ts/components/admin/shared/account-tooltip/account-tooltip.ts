import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { getAge } from '../../../../common/admin/adminUtils';
import { Account } from '../../../../common/interfaces/dbInterfaces';

const year = (new Date()).getFullYear();

@Component({
	selector: 'account-tooltip',
	templateUrl: 'account-tooltip.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AccountTooltip {
	@Input() account!: Account;
	@Input() extendedAuths = false;
	get age() {
		return this.account.birthdate ? getAge(this.account.birthdate) : '-';
	}
	get forceAge() {
		return this.account.birthyear ? (year - this.account.birthyear) : '';
	}
}
