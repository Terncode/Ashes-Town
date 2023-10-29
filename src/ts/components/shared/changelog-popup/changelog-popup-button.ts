import { Component, OnDestroy, ViewChild, TemplateRef, OnInit } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { Subscription } from 'rxjs';
import { SECOND } from '../../../common/constants';
import { CHANGELOG } from '../../../generated/changelog/changelog';
import { PonyTownGame } from '../../../client/game';

@Component({
	selector: 'changelog-popup-button',
	templateUrl: 'changelog-popup-button.pug',
})
export class ChangelogPopupButton implements OnDestroy, OnInit {
	modalRef?: BsModalRef;
	private lastOpened = 0;
	@ViewChild('changelogModal', { static: true }) changelogModal!: TemplateRef<any>;
	private subscription?: Subscription;
	constructor(private modalService: BsModalService, private game: PonyTownGame) {}

	ngOnInit() {
		this.subscription = this.game.__model.accountChanged.subscribe(() => {
			this.openIfShouldOpen();
		});
		this.openIfShouldOpen();
	}

	openIfShouldOpen() {
		if (!this.game.__model.__account)
			return;

		const changelogVersion = this.game.settings.account?.changelogVersion;
		if (this.changelogExist && changelogVersion !== CHANGELOG.default[0].version) {
			this.openModal();
		}
	}
	get changelogExist() {
		return !!CHANGELOG.default[0];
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
