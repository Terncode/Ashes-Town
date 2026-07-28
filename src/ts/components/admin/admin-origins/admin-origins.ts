import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ClearOrignsOptions, OriginStats, OtherStats } from '../../../common/interfaces/adminInterfaces';
import { faSync, faEraser, faClock, faUser, faChevronDown, faSpinner } from '../../../client/icons';
import { AdminModel } from '../../services/adminModel';
import { RequestStats } from '../../../common/interfaces/apisInterfaces';
import { TimestampData } from '../../../common/interfaces/interfaces';

@Component({
	selector: 'admin-origins',
	templateUrl: 'admin-origins.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminOrigins implements OnInit {
	readonly syncIcon = faSync;
	readonly eraserIcon = faEraser;
	readonly clockIcon = faClock;
	readonly userIcon = faUser;
	readonly chevronDownIcon = faChevronDown;
	readonly spinnerIcon = faSpinner;
	stats?: TimestampData<OriginStats> | undefined;
	other?: TimestampData<OtherStats> | undefined;
	ready = false;
	requestStats: RequestStats[] = [];
	pending = false;
	constructor(public model: AdminModel) {
	}
	ngOnInit() {
		this.model.accountPromise.then(() => {
			this.update();
		});
	}
	update() {
		this.model.getOriginStats().then(stats => this.stats = stats);
		this.model.getOtherStats().then(stats => this.other = stats);
		this.ready = true;
	}
	clear(count: number, andHigher = false) {
		this.clearAll(count, andHigher, { old: true, singles: true });
	}
	clearOld(count: number) {
		this.clearAll(count, true, { old: true, veryOld: true });
	}
	clearSingles(count: number) {
		this.clearAll(count, true, { singles: true });
	}
	clearTo10(count: number) {
		this.clearAll(count, true, { trim: true });
	}
	clearAll(count: number, andHigher: boolean, options: ClearOrignsOptions) {
		this.pending = true;

		return this.model.clearOrigins(count, andHigher, options)
			.finally(() => {
				this.pending = false;
				this.update();
			});
	}
}
