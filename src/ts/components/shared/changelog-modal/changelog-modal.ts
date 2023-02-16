import { Component, OnInit, OnDestroy, EventEmitter, Output, ViewChild, ElementRef } from '@angular/core';
import { CHANGELOG } from '../../../generated/changelog/changelog';
import { getUrl } from '../../../client/rev';
import { PonyTownGame } from '../../../client/game';
import { definedLocalization } from '../../../client/gameUtils';

interface ChangeLog {
	version: string;
	changes: string[];
}

@Component({
	selector: 'changelog-modal',
	templateUrl: 'changelog-modal.pug',
})
export class ChangelogModal implements OnInit, OnDestroy {
	private readonly MAX_LINES = 60;
	@Output() notify = new EventEmitter();
	@Output() close = new EventEmitter();
	version = CHANGELOG.default[0].version;
	changelogs: ChangeLog[] = [];
	@ViewChild('image', { static: true }) image!: ElementRef<HTMLDivElement>;
	constructor(private game: PonyTownGame) {}
	ngOnInit() {
		const v = this.version.split('.');
		const versionSeek = `${v[0]}.${v[1]}`;
		const keys = definedLocalization.getLangKeys();
		let lines = 0;
		for (const key of keys) {
			if (CHANGELOG[key]) {
				this.changelogs = CHANGELOG[key].filter(c => c.version.includes(versionSeek)) as ChangeLog[];
				break;
			}
		}
		lines += this.changelogs.length * 2;
		for (const {changes} of this.changelogs) {
			lines += changes.length;
		}
		while (this.changelogs.length > 1 && lines > this.MAX_LINES) {
			const log = this.changelogs.pop();
			if (!log)
				break;
			lines -= 2;
			lines -= log.changes.length;
		}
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
		if (this.game.settings.account.changelogVersion !== CHANGELOG.default[0].version) {
			this.game.settings.account.changelogVersion = CHANGELOG.default[0].version;
			this.game.settings.saveAccountSettings(this.game.settings.account);
		}
		this.close.emit();
	}

}
