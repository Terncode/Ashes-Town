import { HttpClient } from '@angular/common/http';
import { Component, Output, EventEmitter, OnInit } from '@angular/core';
import { signUpProviders, signInProviders, local } from '../../../client/data';
import { emptyIcon, oauthIcons } from '../../../client/icons';
import { OAuthProvider } from '../../../common/interfaces';
import { observableToPromise } from '../../../common/utils';
import { noop } from '../../../lodash';

export function getProviderIcon(id: string) {
	return oauthIcons[id] || emptyIcon;
}

@Component({
	selector: 'sign-in-box',
	templateUrl: 'sign-in-box.pug',
	styleUrls: ['sign-in-box.scss'],
})
export class SignInBox implements OnInit {
	readonly signUpProviders = signUpProviders;
	readonly signInProviders = signInProviders;
	readonly local = local || DEVELOPMENT;
	@Output() signIn = new EventEmitter<OAuthProvider>();
	m: string[][] = [];
	constructor(private http: HttpClient) {}
	icon(id: string) {
		return getProviderIcon(id);
	}
	async ngOnInit() {
		if (DEVELOPMENT && this.local) {
			observableToPromise(this.http.post<string[][]>('/auth/mocks', undefined, undefined))
			.then(data => {
				this.m = data;
			})
			.catch(noop);
		}
	}
	signInTo(provider: OAuthProvider) {
		this.signIn.emit(provider);
	}
}
