import { Component, Input, OnChanges, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { AdminModel, EntitiesMapping } from '../../../services/adminModel';
import { AccountStatus as IAccountStatus } from '../../../../common/interfaces/adminInterfaces';
import { faUserSecret } from '../../../../client/icons';
import { Language } from '../../../../common/localization';
import { Account } from '../../../../common/interfaces/dbInterfaces';


@Component({
	selector: 'account-status',
	templateUrl: 'account-status.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AccountStatus implements OnChanges {
	readonly incognitoIcon = faUserSecret;
	@Input() account!: Account;
	@Input() verbose = false;
	status: IAccountStatus[] | undefined = undefined;
	private mapping?: EntitiesMapping;
	constructor(private model: AdminModel) {}
	ngOnChanges(changes: SimpleChanges) {
		if (changes.account) {
			if (changes.account.previousValue?._id !== this.account._id) {
				this.status = undefined;
			}
			this.refresh();
		}
	}
	refresh() {
		const id = this.account._id;
		this.model.getAccountStatus(id)
			.then(status => {
				if (this.account._id !== id)
					return;

				this.status = status;
				if (this.status && this.status.some(s => s.characterHold)) {
					this.model.getEntityMapping().then(map => {
						this.mapping = map;
					});
				}
			});
	}
	getLang(lang?: Language) {
		return lang ? `[${lang.lang}]` : '';
	}
	hold(s: IAccountStatus) {
		return s.characterHold ? `(${this.mapping ? `${this.mapping!.entities.find(e => e.type === s.characterHold)?.name || 'Unknown'}` : ''})` : '';
	}
}
