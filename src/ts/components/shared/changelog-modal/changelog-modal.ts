import { Component, OnInit, OnDestroy, EventEmitter, Output, } from '@angular/core';
import { CHANGELOG } from '../../../generated/changelog';
import { StorageService } from '../../services/storageService';
import { version } from '../../../client/data';


@Component({
	selector: 'changelog-modal',
	templateUrl: 'changelog-modal.pug',
})
export class ChangelogModal implements OnInit, OnDestroy {
	@Output() notify = new EventEmitter();
	@Output() close = new EventEmitter();
	readonly version = version;
	readonly changelog = CHANGELOG;
	constructor(private storageService: StorageService) {}
	ngOnInit() {

		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
	}
	ngOnDestroy() {
		this.notify.emit();
	}
	get lastChangelog() {
		return this.changelog[0];
	}

	continue() {
		this.close.emit();
		this.storageService.setItem('lastChangelog', CHANGELOG[0].version);
	}

}
