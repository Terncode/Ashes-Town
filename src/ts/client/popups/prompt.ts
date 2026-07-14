import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
	selector: 'prompt-modal',
	template: `
    <div class="modal-header">
      <h4 class="modal-title pull-left">{{ title }}</h4>
    </div>
    <div class="modal-body">
        <div class="line-break popup-text">{{ message }}</div>
        <input type="text" [(ngModel)]="inputValue" class="form-control" />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-default" (click)="cancel()">Cancel</button>
      <button type="button" class="btn btn-primary" (click)="ok()">OK</button>
    </div>
  `,
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class PromptModalComponent {
	title = `${origin} says`;
	message = '';
	inputValue = '';

	onOk = (_value: string) => {};
	onCancel = () => {};

	constructor(public bsModalRef: BsModalRef) {}

	ok() {
  	this.onOk(this.inputValue);
  	this.bsModalRef.hide();
	}

	cancel() {
  	this.onCancel();
  	this.bsModalRef.hide();
	}
}

export function customPrompt(modalService: BsModalService, message: string, _default = '') {
	return new Promise<string | null>(r => {
		const initialState = {
			title: 'Prompt',
			message,
			inputValue: _default,
			onOk: (value: string) => {
				r(value);
			},
			onCancel: () => {
				r(null);
			}
		};
		modalService.show(PromptModalComponent, { initialState });
	});
}
