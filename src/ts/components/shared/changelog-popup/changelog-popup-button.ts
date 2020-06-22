import { Component, OnDestroy, ViewChild, TemplateRef, OnInit } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { Subscription } from 'rxjs';
import { SECOND } from '../../../common/constants';
import { StorageService } from '../../services/storageService';
import { CHANGELOG } from '../../../generated/changelog';

@Component({
	selector: 'changelog-popup-button',
	templateUrl: 'changelog-popup-button.pug',
})
export class ChangelogPopupButton implements OnDestroy, OnInit {
	modalRef?: BsModalRef;
	private lastOpened = 0;
	@ViewChild('changelogModal', { static: true }) changelogModal!: TemplateRef<any>;
	private subscription?: Subscription;
	constructor(private modalService: BsModalService, private storageService: StorageService) {}

	ngOnInit() {
		const changelogVersion = this.storageService.getItem('lastChangelog');
		if (changelogVersion !== CHANGELOG[0].version) {
			this.openModal();
		}
	}

	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
	}
	openModal() {
		const now = Date.now();
		if (this.lastOpened + SECOND * 5 < now) {
			this.modalRef = this.modalService.show(this.changelogModal, { ignoreBackdropClick: true });
			this.lastOpened = now;
		}
	}
}
