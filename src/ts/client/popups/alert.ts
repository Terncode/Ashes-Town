import { Component, ChangeDetectionStrategy } from '@angular/core';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';

@Component({
	selector: 'alert-modal',
	template: `
  <div class="modal-header">
    <h4 class="modal-title pull-left">{{title}}</h4>
  </div>
  <div class="modal-body line-break popup-text">{{message}}</div>
  <div class="modal-footer">
    <button type="button" class="btn btn-primary" (click)="close()">OK</button>
  </div>`,
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AlertModalComponent {
	public title = `${origin} says`;
	public message = '';
	public onClick = () => {};
	constructor(public bsModalRef: BsModalRef) {}
	close() {
    	this.bsModalRef.hide();
    	this.onClick();
	}
}


export function customAlert(modalService: BsModalService, message: string) {
	return new Promise<void>(r => {
		const initialState = {
			title: 'Alert',
			message,
			onClick: () => {
				r();
			}
		};
		modalService.show(AlertModalComponent, { initialState });
	});
}

