import { Component, Input, OnChanges } from '@angular/core';
import { hasFlag } from '../../../../common/utils';
import { Character, CharacterFlags } from '../../../../common/adminInterfaces';
import { isForbiddenName } from '../../../../common/security';
import { AdminModel } from '../../../services/adminModel';
import { symPonyInfo } from '../../../../common/symbols';
import { isModTab } from '../../../../common/adminUtils';
import { Router } from '@angular/router';

@Component({
	selector: 'pony-info',
	templateUrl: 'pony-info.pug',
	styleUrls: ['pony-info.scss'],
})
export class PonyInfo implements OnChanges {
	@Input() pony?: Character;
	@Input() highlight = false;
	labelClass = 'badge-none';
	private promise?: Promise<void>;
	constructor(private model: AdminModel, private router: Router) {
	}
	get isBadCM() {
		return !!this.pony && hasFlag(this.pony.flags, CharacterFlags.BadCM);
	}
	ngOnChanges() {
		if (this.pony) {
			if (isForbiddenName(this.pony.name)) {
				this.labelClass = 'badge-forbidden';
			} else if (hasFlag(this.pony.flags, CharacterFlags.BadCM)) {
				this.labelClass = 'badge-danger';
			} else {
				this.labelClass = 'badge-none';
			}
		}
	}
	onShown() {
		if (this.pony && !this.pony[symPonyInfo] && !this.promise) {
			this.promise = this.model.getPonyInfo(this.pony)
				.finally(() => this.promise = undefined);
		}
	}
	get ponyInfo() {
		return this.pony?.[symPonyInfo];
	}
	// click() {
	// 	//console.log(this.pony);
	// }
	get state() {
		return this.pony?.state;
	}
	get stateData() {
		return Object.entries(this.pony!.state!).map(e=> {
			return {
				server: e[0],
				hold: e[1]?.hold,
			};
		});
	}
	get routerLink() {
		if(this.pony) {
			return [isModTab(this.router) ? '/mods' : '/admin', 'characters', this.pony!._id];
		} else {
			return false;
		}
	}
}
