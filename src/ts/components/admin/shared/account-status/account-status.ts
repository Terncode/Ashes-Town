import { Component, OnInit, Input, OnChanges } from '@angular/core';
import { AdminModel, EntitiesMapping } from '../../../services/adminModel';
import { Account, AccountStatus as IAccountStatus } from '../../../../common/adminInterfaces';
import { faUserSecret } from '../../../../client/icons';
import { Language } from '../../../../common/localization';


@Component({
	selector: 'account-status',
	templateUrl: 'account-status.pug',
})
export class AccountStatus implements OnInit, OnChanges {
	readonly incognitoIcon = faUserSecret;
	@Input() account!: Account;
	@Input() verbose = false;
	status: IAccountStatus[] | undefined = undefined;
	private mapping?: EntitiesMapping;
	constructor(private model: AdminModel) {}
	ngOnInit() {
		this.refresh();
	}
	ngOnChanges() {
		this.model.eventsLoaded
		this.status = undefined;
		this.refresh();
	}
	refresh() {
		this.model.getAccountStatus(this.account._id)
			.then(status => {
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
