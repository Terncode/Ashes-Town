import { Component, OnInit, OnDestroy, EventEmitter, Output, ViewChild, ElementRef } from '@angular/core';
import { CHANGELOG } from '../../../generated/changelog';
import { StorageService } from '../../services/storageService';
import { getUrl } from '../../../client/rev';
import { SECOND } from '../../../common/constants';

interface ChangeLog {
	version: string;
	changes: string[];
}

@Component({
	selector: 'changelog-modal',
	templateUrl: 'changelog-modal.pug',
})
export class ChangelogModal implements OnInit, OnDestroy {
	@Output() notify = new EventEmitter();
	@Output() close = new EventEmitter();
	version = CHANGELOG[0].version;
	changelogs: ChangeLog[] = [];
	@ViewChild('image', { static: true }) image!: ElementRef<HTMLDivElement>;
	constructor(private storageService: StorageService) {}
	ngOnInit() {
		const v = this.version.split('.');
		const versionSeek = `${v[0]}.${v[1]}`;
		this.changelogs = CHANGELOG.filter(c => c.version.includes(versionSeek)) as ChangeLog[];

		//Fix changelog being automatically scrolled at the bottom
		setTimeout(() => {
			const modal = document.querySelector('modal-container');
			if (modal) {
				modal.scroll(0, 0);
			}
		}, SECOND);

		try {
			const gif = getUrl('images/update.gif');
			const png = getUrl('images/update.png');
			this.image.nativeElement.style.background = `url('${gif}'),url('${png}'), #333`;
		} catch (_) { // Will throw error in production if image is missing
			this.image.nativeElement.style.display = 'inline';
		}

		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
	}
	ngOnDestroy() {
		this.notify.emit();
	}
	continue() {
		this.close.emit();
		this.storageService.setItem('lastChangelog', CHANGELOG[0].version);
	}

}
