import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IAccount } from '../../../server/db';


@Component({
	selector: 'admin-account-list',
	templateUrl: 'admin-account-list.pug',
	styleUrls: ['admin-account-list.scss'],
})
export class AdminAccountsList {

	@Input() icon: string[] = [];
	@Input() account?: IAccount;
	@Input() list: string[] = [];
	@Input() btnTitle?: string;
	@Output() btnClick = new EventEmitter<string>();


	async click(accountId: string) {
		this.btnClick.emit(accountId);
	}
}

