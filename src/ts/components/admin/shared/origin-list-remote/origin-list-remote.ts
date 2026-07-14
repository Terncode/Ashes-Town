import { Component, Input, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { OriginInfoBase } from '../../../../common/interfaces/dbInterfaces';
import { Subscription } from '../../../../common/interfaces/interfaces';
import { AdminModel } from '../../../services/adminModel';

@Component({
	selector: 'origin-list-remote',
	templateUrl: 'origin-list-remote.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class OriginListRemote implements OnDestroy {
	@Input() limit = 2;
	@Input() extended = false;
	origins: OriginInfoBase[] = [];
	private _accountId?: string;
	private subscription?: Subscription;
	constructor(private model: AdminModel) {
	}
	get accountId() {
		return this._accountId;
	}
	@Input() set accountId(value: string | undefined) {
		if (this.accountId !== value) {
			this._accountId = value;
			this.origins = [];
			this.subscription && this.subscription.unsubscribe();
			this.subscription = value ? this.model.accountOrigins.subscribe(value, x => this.origins = x || []) : undefined;
		}
	}
	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
	}
}
