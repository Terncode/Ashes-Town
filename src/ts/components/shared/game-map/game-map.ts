import { Component, OnInit, OnDestroy, ViewChild, TemplateRef } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { faMapLocation } from '../../../generated/fa-icons';

@Component({
	selector: 'game-map',
	templateUrl: 'game-map.pug',
})
export class GameMap implements OnInit, OnDestroy {
	@ViewChild('gameMapModal', { static: true }) gameMapModal!: TemplateRef<any>;
	modalRef?: BsModalRef;
	mapIcon = faMapLocation;
	private subscription?: Subscription;

	constructor(
		private modalService: BsModalService,
		private game: PonyTownGame,
	) {
	}
	ngOnInit() {
		if (BETA) {
			this.subscription = this.game.onMap.subscribe(() => {
				if (!this.modalRef) {
					this.modalRef = this.modalService.show(this.gameMapModal, { ignoreBackdropClick: true, animated: false });
				} else {
					this.hide();
				}
			});
		}
	}
	open() {
		this.game.onMap.next();
	}
	ngOnDestroy() {
		this.hide();
		if (this.subscription) {
			this.subscription.unsubscribe();
		}
	}
	hide() {
		if (this.modalRef) {
			this.modalRef.hide();
			this.modalRef= undefined;
		}
	}
}
