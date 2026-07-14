import { Component, Input, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { isModTab } from '../../../../common/admin/adminUtils';
import { Account } from '../../../../common/interfaces/dbInterfaces';
import { Subscription } from '../../../../common/interfaces/interfaces';
import { AdminModel } from '../../../services/adminModel';

@Component({
	selector: 'account-info-remote',
	templateUrl: 'account-info-remote.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AccountInfoRemote implements OnDestroy {
	@Input() extendedAuths = false;
	@Input() popoverPlacement?: string;
	@Input() adaptivePosition?: boolean;
	@Input() showDuplicates = false;
	@Input() basic = false;
	@Input() basicClickable = false;
	account?: Account;
	private _accountId?: string;
	private subscription?: Subscription;
	constructor(private model: AdminModel, private router: Router) {
	}
	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
	}
	get accountId() {
		return this._accountId;
	}
	@Input() set accountId(value) {
		if (this._accountId !== value) {
			this._accountId = value;
			this.account = undefined;
			this.updateSubscription();
		}
	}
	private updateSubscription() {
		if (this.subscription) {
			this.subscription.unsubscribe();
			this.subscription = undefined;
		}

		if (this.accountId) {
			this.subscription = this.model.accounts
				.subscribe(this.accountId, account => this.account = account);
		}
	}
	get routerLink() {
		return [isModTab(this.router) ? '/mods' : '/admin', 'accounts', this.accountId];
	}
}
