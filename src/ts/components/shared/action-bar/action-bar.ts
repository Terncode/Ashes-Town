import { Component, Input, ViewChild, ElementRef, TemplateRef, ChangeDetectionStrategy } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { ButtonAction } from '../../../common/interfaces/interfaces';
import { PonyTownGame } from '../../../client/game';
import { isUsingTouch } from '../../../client/data';
import { useAction, serializeActions } from '../../../client/buttonActions';
import { SettingsService } from '../../services/settingsService';
import { ACTIONS_LIMIT } from '../../../common/constants';
import { last } from '../../../common/utils';
import { faCog } from '../../../client/icons';
import { CdkDragDrop, CdkDragMove } from '@angular/cdk/drag-drop';
import { ActionsCommon } from '../actions-dragdrop/actions-dragdrop';
import { UserInput } from '../../../client/input/input';
import { localizeKeyMap } from '../../../client/localization/langInput';
import { definedLocalization } from '../../../client/gameUtils';

@Component({
	selector: 'action-bar',
	templateUrl: 'action-bar.pug',
	styleUrls: ['action-bar.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ActionBar {
	@ViewChild('scroller', { static: true }) scroller!: ElementRef;
	@ViewChild('actionsModal', { static: true }) actionsModal!: TemplateRef<any>;
	@Input() blurred = false;
	@Input() isHidden = false;
	readonly cogIcon = faCog;
	activeAction: ButtonAction | undefined = undefined;
	shortcuts = [
		UserInput.ACTION_0,
		UserInput.ACTION_1,
		UserInput.ACTION_2,
		UserInput.ACTION_3,
		UserInput.ACTION_4,
		UserInput.ACTION_5,
		UserInput.ACTION_6,
		UserInput.ACTION_7,
		UserInput.ACTION_8,
		UserInput.ACTION_9,
		UserInput.ACTION_10,
		UserInput.ACTION_11,
	];
	private modalRef?: BsModalRef;
	private _editable = false;
	private isWaitingForActionsModal = false;
	constructor(private game: PonyTownGame, private settings: SettingsService, private modalService: BsModalService, private transferActions: ActionsCommon) {
	}
	@Input() get editable() {
		return this._editable;
	}
	set editable(value) {
		if (this._editable !== value) {
			this._editable = value;
			this.updateFreeSlots();

			if (!value) {
				this.save();
			}
		}
	}
	get actions() {
		return this.game.actions;
	}
	get isUsingTouch() {
		return isUsingTouch;
	}
	get hasScroller() {
		return this.editable && isUsingTouch;
	}
	get blurCount() {
		const boxWidth = isUsingTouch ? 50 : 40;
		const width = 400 + this.scroller.nativeElement.scrollLeft;
		return Math.floor(width / boxWidth);
	}
	use(action: ButtonAction | undefined) {
		useAction(this.game, action);
	}
	drag(index: number) {
		this.actions[index].action = undefined;
		this.updateFreeSlots();
	}
	drop(action: ButtonAction | undefined, index: number) {
		if (this.actions[index].action !== undefined) {
			this.actions.splice(index, 0, {action: action});
		} else {
			this.actions[index].action = action;
		}
		this.updateFreeSlots();
	}

	// When drop the item in the actionbar
	dropListDropped(event: CdkDragDrop<any[]>) {
		this.transferActions.actionsDropListDropped(event); // change array order and add new object
		if (event.previousContainer !== event.container) { // if it was placed from another container (edit panel)
			event.container.data[event.currentIndex] = {action: event.container.data[event.currentIndex]}; // Set the structure of JSON to go in the right way
		}
		this.updateFreeSlots();
	}

	// Colored red if in a high enough position
	actionOutside = false;
	dragMoved(event: CdkDragMove<string[]>) {
		if (event.distance.y <= -50) { // It was over 50px up?
				document.querySelector('action-button.cdk-drag-preview .cover')!.classList.add('handleExclusion'); // Add red style (to show that it will be deleted)
				this.actionOutside = true; // Save result outside
		} else {
				document.querySelector('action-button.cdk-drag-preview .cover')!.classList.remove('handleExclusion'); // remove red style
				this.actionOutside = false; // Save result outside
		}
	}

	// Exclude if dropped outside
	dragDropped(event: CdkDragDrop<string[]>) {
		if (this.actionOutside) { // Item was dropped outside?
			if (this.actions[event.currentIndex].action !== undefined) { // action is not "undefined"?
				this.actions[event.currentIndex].action = undefined; // put "undefined"
			} else {
				this.actions.splice(event.currentIndex, 1); // delete if already was undefined
			}
		}
	}

	// Remove back animation to actionBar if dropped outside
	dragReleased() {
		if (this.actionOutside) { // Item was dropped outside?
			document.querySelector('.cdk-drag-preview')!.classList.add('cdk-drag-animating-excluded'); // Remove back animation to actionBar
		}
	}


	save() {
		const settings = { ...this.settings.account, actions: serializeActions(this.actions) };
		this.settings.saveAccountSettings(settings);
	}
	scroll(e: WheelEvent) {
		if (e.deltaY) {
			const delta = e.deltaY > 0 ? 1 : -1;
			this.scroller.nativeElement.scrollLeft += delta * 20;
		}
	}
	openActions() {
		if (this.isWaitingForActionsModal) {
			return;
		}

		if (this.modalRef) {
			this.closeActions();
		}
		else {
			// if the action menu was opened from the settings dropdown, just do nothing
			// it means you can't close that menu by clicking on this button, but it's
			// a minor issue
			if (document.body.classList.contains('actions-modal-opened')) {
				return;
			}

			this.isWaitingForActionsModal = true;
			this.modalRef = this.modalService.show(this.actionsModal, { ignoreBackdropClick: true });
		}
	}
	closeActions() {
		if (this.isWaitingForActionsModal) {
			return;
		}

		if (this.modalRef) {
			this.isWaitingForActionsModal = true;
			this.modalRef.hide();
			this.modalRef = undefined;
		}
	}
	actionsModalNotify() {
		this.isWaitingForActionsModal = false;
	}
	private updateFreeSlots() {
		const actions = this.actions;

		if (this.editable) {
			while (actions.length < 5 || (last(actions)!.action !== undefined && actions.length < ACTIONS_LIMIT)) {
				actions.push({ action: undefined });
			}

			// Filters to leave a maximum of 1 element empty
			this.game.actions = actions.filter((element, index, array) => {
				if (!index) return true; // Never remove first element (to always compare with the previous one [code below])
				else if (element.action === undefined) { // If actual it is empty
					if (array[index - 1].action === element.action) { // If the previous one is also empty
						return false; // remove
					}
				}
				if (index >= ACTIONS_LIMIT) { // Remove last items if actions number is larger than allowed
					return false; // remove
				}
				return true; // If not leave the action without deleting
			});
		} else {
			while (actions.length > 0 && last(actions)!.action === undefined) {
				actions.pop();
			}
		}
	}
	getShortcut(index: number) {
		const action = this.shortcuts[index];
		if (action) {
			const keys = this.game.input.keyMapper.getAssignedAll(action).find(a => a);
			if (keys) {
				return keys.map(key => {
					const k = localizeKeyMap.get(key);
					return k ? typeof k === 'string' ? k : definedLocalization.get(k) : k;
				}).join(' + ');
			}
		}
		return '';
	}
}
