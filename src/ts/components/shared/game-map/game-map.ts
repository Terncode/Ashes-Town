import { Component, OnInit, OnDestroy, ViewChild, TemplateRef, ChangeDetectionStrategy } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { Subscription } from 'rxjs';
import { faPipbuck } from '../../../client/custom-icons';
import { PonyTownGame } from '../../../client/game';

@Component({
	selector: 'game-map',
	styleUrls: ['game-map.scss'],
	templateUrl: 'game-map.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class GameMap implements OnInit, OnDestroy {
	@ViewChild('gameMapModal', { static: true }) gameMapModal!: TemplateRef<any>;
	modalRef?: BsModalRef;
	mapIcon = faPipbuck;
	private subscription?: Subscription;

	constructor(
		private modalService: BsModalService,
		private game: PonyTownGame,
	) {
	}
	ngOnInit() {
		this.subscription = this.game.onMap.subscribe(() => {
			if (!this.modalRef) {
				if (this.game.__player) {
					this.modalRef = this.modalService.show(this.gameMapModal, {
						ignoreBackdropClick: true, animated: false
					});
				}
			} else {
				this.hide();
			}
		});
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
			this.modalRef = undefined;
		}
	}
}
