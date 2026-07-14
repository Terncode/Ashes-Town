import { Component, Input, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Character } from '../../../../common/interfaces/dbInterfaces';
import { Subscription } from '../../../../common/interfaces/interfaces';
import { AdminModel } from '../../../services/adminModel';

@Component({
	selector: 'pony-info-remote',
	templateUrl: 'pony-info-remote.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class PonyInfoRemote implements OnDestroy {
	@Input() highlight = false;
	@Input() showName = false;
	@Input() popoverPlacement?: string;
	@Input() adaptivePosition?: boolean;
	pony?: Character;
	private _ponyId?: string;
	private subscription?: Subscription;
	constructor(private model: AdminModel) {
	}
	get ponyId() {
		return this._ponyId;
	}
	@Input() set ponyId(value: string | undefined) {
		if (this.ponyId !== value) {
			this._ponyId = value;
			this.pony = undefined;
			this.subscription && this.subscription.unsubscribe();
			this.subscription = value ? this.model.ponies.subscribe(value, pony => this.pony = pony) : undefined;
		}
	}
	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
	}
}
