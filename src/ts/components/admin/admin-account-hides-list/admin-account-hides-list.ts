import { Component, EventEmitter, Input, Output } from '@angular/core';
import { BsModalService } from 'ngx-bootstrap/modal';
import { customConfirm } from '../../../client/popups/confirm';
import { faEyeSlash } from '../../../generated/fa-icons';
import { IAccount } from '../../../server/db';
import { AdminModel } from '../../services/adminModel';


@Component({
	selector: 'admin-account-hides-list',
	templateUrl: 'admin-account-hides-list.pug',
	styleUrls: ['admin-account-hides-list.scss'],
})
export class AdminAccountHidesList {
	readonly unhideIcon = faEyeSlash;
	@Input() account?: IAccount;
	@Input() list: string[] = [];
	@Output() update = new EventEmitter();

	constructor(private model: AdminModel, private modalService: BsModalService) {}

	async unhide(accountId: string) {
		if(this.account && await customConfirm(this.modalService, 'Are you sure that you want to unhide this player?')) {
			await this.model.removeHide(this.account._id, accountId);
			this.update.emit();
		}
	}
}

