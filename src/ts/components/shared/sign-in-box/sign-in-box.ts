import { Component, Output, EventEmitter, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { signUpProviders, signInProviders, local } from '../../../client/data';
import { emptyIcon, faSpinner, oauthIcons } from '../../../client/icons';
import { OAuthProvider } from '../../../common/interfaces/interfaces';
import { HttpClient } from '@angular/common/http';
import { noop } from 'rxjs';
import { observableToPromise } from '../../../common/utils';

export function getProviderIcon(id: string) {
	return oauthIcons[id] || emptyIcon;
}

@Component({
	selector: 'sign-in-box',
	templateUrl: 'sign-in-box.pug',
	styleUrls: ['sign-in-box.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class SignInBox implements OnInit {
	readonly spinnerIcon = faSpinner;
	readonly signUpProviders = signUpProviders;
	readonly signInProviders = signInProviders;
	readonly local = local || DEVELOPMENT;
	mocks?: string[][] = undefined;
	constructor(private http: HttpClient) {}

	async ngOnInit() {
		if (DEVELOPMENT && this.local) {
			observableToPromise(this.http.get<string[][]>('/auth/mocks', undefined))
				.then(data => {
					this.mocks = data;
				})
				.catch(noop);
		}
	}


	@Output() signIn = new EventEmitter<OAuthProvider>();
	icon(id: string) {
		return getProviderIcon(id);
	}
	signInTo(provider: OAuthProvider) {
		this.signIn.emit(provider);
	}
}
