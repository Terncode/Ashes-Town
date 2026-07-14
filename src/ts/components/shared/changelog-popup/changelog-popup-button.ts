import { Component, OnDestroy, ViewChild, TemplateRef, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { Subscription } from 'rxjs';
import { SECOND } from '../../../common/constants';
import { CHANGELOG } from '../../../generated/changelog/changelog';
import { PonyTownGame } from '../../../client/game';
import * as lang from '../../../client/localization/langApp';
import { definedLocalization } from '../../../client/gameUtils';

@Component({
	selector: 'changelog-popup-button',
	templateUrl: 'changelog-popup-button.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ChangelogPopupButton implements OnDestroy, OnInit {
	readonly lang = lang;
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
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
