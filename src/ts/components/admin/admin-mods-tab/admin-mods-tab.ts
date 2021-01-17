import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { debounce } from 'lodash';
import { AdminModel } from '../../services/adminModel';
import { StorageService } from '../../services/storageService';

@Component({
	selector: 'admin-mods-tab',
	templateUrl: 'admin-mods-tab.pug',
	styleUrls: ['admin-mods-tab.scss'],
})
export class AdminModsTap {
	private _search = '';
	private searchStatus: 'searching' | 'none' | 'notFound' = 'none';
	private execSearch = debounce(async () => {
		if (this._search.length !== 24) {
			this.searchStatus = 'notFound';
			return;
		}
		this.router.navigate(['accounts', this._search]);
	}, 500);

	constructor(public model: AdminModel, private storage: StorageService, private router: Router) {}

	get suspiciousCount() {
		return this.model.modEvents['Mod-Suspicious'].length;
	}
	get reportsCount() {
		return this.model.modEvents['Mod-Report'].length;
	}
	get othersCount() {
		return this.model.modEvents['Mod-Other'].length;
	}
	get animatedCounters() {
		return !this.storage.getBoolean('animated-counters');
	}
	get showInput() {
		return window.innerWidth > window.innerHeight;
	}
	set search(value: string) {
		if (this._search !== value) {
			this._search = value;
			this.execSearch();
		}
	}

	get search() {
		return this._search;
	}
	get inputStyle() {
		let defaultStyle: any = { width: 'auto'};
		switch (this.searchStatus) {
			case 'notFound':
				defaultStyle.border = 'border: 1px solid red';
			case 'searching':
				defaultStyle.border = 'border: 1px solid white';
		}
		return defaultStyle;
	}

}
