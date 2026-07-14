import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
	selector: 'confirm-modal',
	template: `
    <div class="modal-header">
      <h4 class="modal-title pull-left">{{title}}</h4>
    </div>
    <div class="modal-body line-break popup-text">{{message}}</div>
    <div class="modal-footer">
      <button type="button" class="btn btn-default" (click)="cancel()">Cancel</button>
      <button type="button" class="btn btn-primary" (click)="ok()">OK</button>
    </div>
  `,
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ConfirmModalComponent {
	title = `${origin} says`;
	message = '';

	onOk = () => {};
	onCancel = () => {};

	constructor(public bsModalRef: BsModalRef) {}

	ok() {
		this.onOk();
		this.bsModalRef.hide();
	}

	cancel() {
		this.onCancel();
		this.bsModalRef.hide();
	}
}

export function customConfirm(modalService: BsModalService, message: string) {
	return new Promise<boolean>(r => {
		const initialState = {
			title: 'Confirm',
			message,
			onOk: () => {
				r(true);
			},
			onCancel: () => {
				r(false);
			}
		};
		modalService.show(ConfirmModalComponent, { initialState });
	});
}
