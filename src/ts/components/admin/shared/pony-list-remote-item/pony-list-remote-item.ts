import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { AdminModel } from '../../../services/adminModel';
import { faTrash, faArrowRight } from '../../../../client/icons';
import { DuplicateResult } from '../../../../common/interfaces/adminInterfaces';
import { BsModalService } from 'ngx-bootstrap/modal';
import { customConfirm } from '../../../../client/popups/confirm';
import { Character } from '../../../../common/interfaces/dbInterfaces';

@Component({
	selector: 'pony-list-remote-item',
	templateUrl: 'pony-list-remote-item.pug',
	styleUrls: ['pony-list-remote-item.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class PonyListRemoteItem {
	readonly trashIcon = faTrash;
	readonly assignIcon = faArrowRight;
	@Input() deletable = false;
	@Input() ponyId?: string;
	@Input() highlight: (pony: Character) => boolean = () => false;
	@Input() duplicates?: DuplicateResult[];
	@Input() popoverPlacement?: string;
	@Input() adaptivePosition?: boolean;
	constructor(private model: AdminModel, private modalService: BsModalService) {}
	async remove(characterId?: string) {
		if (characterId && await customConfirm(this.modalService, 'Are you sure that you want to remove this pony?')) {
			this.model.removePony(characterId);
		}
	}
	async assignTo(pony: string | undefined, account: string) {
		if (pony && await customConfirm(this.modalService, 'Are you sure that you want to assign this pony to another account?')) {
			this.model.assignPony(pony, account);
		}
	}
}

export function compareNames(a: { name: string }, b: { name: string }) {
	return a.name.localeCompare(b.name);
}

export function compareDates(a: { date: number }, b: { date: number }) {
	return b.date - a.date;
}
