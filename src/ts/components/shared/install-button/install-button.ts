import { Component, ChangeDetectionStrategy } from '@angular/core';
import { faTimes } from '../../../client/icons';
import { InstallService } from '../../services/installService';
import { isUsingTouch } from '../../../client/data';

@Component({
	selector: 'install-button',
	templateUrl: 'install-button.pug',
	styleUrls: ['install-button.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class InstallButton {
	readonly closeIcon = faTimes;
	constructor(private installService: InstallService) {
	}
	get canInstall() {
		return false;
	}
	get isMobile() {
		return isUsingTouch;
	}
	install() {
		this.installService.install();
	}
	dismiss() {
		this.installService.dismiss();
	}
}
