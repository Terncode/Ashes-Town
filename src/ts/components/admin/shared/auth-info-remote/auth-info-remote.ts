import { Component, Input, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Auth } from '../../../../common/interfaces/dbInterfaces';
import { Subscription } from '../../../../common/interfaces/interfaces';
import { AdminModel } from '../../../services/adminModel';

@Component({
	selector: 'auth-info-remote',
	templateUrl: 'auth-info-remote.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AuthInfoRemote implements OnDestroy {
	@Input() showName = false;
	auth?: Auth;
	private _authId?: string;
	private subscription?: Subscription;
	constructor(private model: AdminModel) {
	}
	get authId() {
		return this._authId;
	}
	@Input() set authId(value: string | undefined) {
		if (this.authId !== value) {
			this._authId = value;
			this.auth = undefined;
			this.subscription && this.subscription.unsubscribe();
			this.subscription = value ? this.model.auths.subscribe(value, auth => this.auth = auth) : undefined;
		}
	}
	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
	}
}
