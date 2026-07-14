import { Component, OnDestroy, Input, ChangeDetectionStrategy } from '@angular/core';
import { DuplicateResult } from '../../../../common/interfaces/adminInterfaces';
import { Subscription } from '../../../../common/interfaces/interfaces';
import { AdminModel } from '../../../services/adminModel';
import { faInfo, faLock, faTrash, faEyeSlash, faArrowRight } from '../../../../client/icons';
import { customConfirm } from '../../../../client/popups/confirm';
import { BsModalService } from 'ngx-bootstrap/modal';
import { Auth } from '../../../../common/interfaces/dbInterfaces';

@Component({
	selector: 'auth-info-edit',
	templateUrl: 'auth-info-edit.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AuthInfoEdit implements OnDestroy {
	readonly assignIcon = faArrowRight;
	readonly infoIcon = faInfo;
	readonly lockIcon = faLock;
	readonly trashIcon = faTrash;
	readonly eyeSlashIcon = faEyeSlash;
	@Input() duplicates?: DuplicateResult[];
	@Input() showName = false;
	auth?: Auth;
	private _authId?: string;
	private subscription?: Subscription;
	constructor(private model: AdminModel, private modalService: BsModalService) {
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
	async removeAuth(auth: Auth | undefined) {
		if (auth && await customConfirm(this.modalService, `Are you sure that you want to remove auth\n${auth.provider}: ${auth.name}?`)) {
			this.model.removeAuth(auth._id);
		}
	}
	showAuthData(auth: Auth | undefined) {
		if (auth) {
			this.model.getAuth(auth._id)
				.then(x => console.log(x));
		}
	}
	toggleAuthDisabled(auth: Auth | undefined) {
		if (auth) {
			this.model.updateAuth(auth._id, { disabled: !auth.disabled });
		}
	}
	toggleAuthBanned(auth: Auth | undefined) {
		if (auth) {
			this.model.updateAuth(auth._id, { banned: !auth.banned });
		}
	}
	assignTo(accountId: string) {
		if (this.authId) {
			this.model.assignAuth(this.authId, accountId);
		}
	}
}
