import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { oauthIcons, faGlobe } from '../../../../client/icons';
import { Auth } from '../../../../common/interfaces/dbInterfaces';

@Component({
	selector: 'auth-info',
	templateUrl: 'auth-info.pug',
	styleUrls: ['auth-info.scss'],
	host: {
		'[class.deleted]': 'deleted',
	},
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AuthInfo {
	@Input() auth?: Auth;
	@Input() showName = false;
	get deleted(): boolean {
		return !!(this.auth && (this.auth.disabled || this.auth.banned));
	}
	get name(): string {
		return this.auth && this.auth.name || '';
	}
	get icon() {
		return oauthIcons[this.auth && this.auth.provider || ''] || faGlobe;
	}
}
