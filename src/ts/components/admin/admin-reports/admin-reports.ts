import { Component, ChangeDetectionStrategy } from '@angular/core';
import { faCertificate, faHdd, faMemory, faMicrochip } from '../../../client/icons';
import { AdminModel } from '../../services/adminModel';

@Component({
	selector: 'admin-reports',
	templateUrl: 'admin-reports.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminReports {
	readonly hddIcon = faHdd;
	readonly ramIcon = faMemory;
	readonly cpuIcon = faMicrochip ;
	readonly certificateIcon = faCertificate;

	constructor(private model: AdminModel) {}

	get status() {
		return this.model.state.status;
	}
	get isLowDiskSpace() {
		return this.model.isLowDiskSpace;
	}
	get isLowMemory() {
		return this.model.isLowMemory;
	}
	get isOldCertificate() {
		return this.model.isOldCertificate;
	}
}
