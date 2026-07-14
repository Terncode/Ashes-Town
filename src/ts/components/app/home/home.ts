import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Model, getPonyTag } from '../../services/model';
import { GameService } from '../../services/gameService';
import { OAuthProvider, PonyObject } from '../../../common/interfaces/interfaces';
import { urlRegexTexts } from '../../../common/filterUtils';
import { getTimer } from '../../../common/utils';
import { Subscription } from 'rxjs';
import { SettingsService } from '../../services/settingsService';
import { updateStateHeld } from '../../../client/ponyUtils';
import { stand } from '../../../common/ponyAnimations';
import { PonyState } from '../../../common/ponyHelpers';

@Component({
	selector: 'home',
	templateUrl: 'home.pug',
	styleUrls: ['home.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class Home implements  OnDestroy, OnInit {
	state = new PonyState();
	previewPony: PonyObject | undefined = undefined;
	error?: string;
	private animationTime = 0;
	private interval?: any;
	private regExp = new RegExp(urlRegexTexts.join('|'), 'ui');
	private lastReg: string[] = [];
	private gameServiceSub?: Subscription;
	constructor(
		private gameService: GameService,
		private model: Model,
		private settings: SettingsService
	) {
	}
	get authError() {
		const string = this.model.authError;
		if (string) {
			let timer = '';
			if (this.model.banTimer !== undefined) {
				const r = getTimer(this.model.banTimer);
				timer += r ? `\n${getTimer(this.model.banTimer)}` : '';
			}
			if (this.lastReg[0] === string) {
				return this.lastReg[1] + timer;
			}
			const matches = string.match(this.regExp);
			if (matches) {
				let newString = string;
				for (const match of matches) {
					newString = newString .replace(match, `<a target="_blank" href="${match}">${match}</a>`);
				}
				this.lastReg = [string, newString];
				return newString + timer;
			}
		}
		return string;
	}
	get accountAlert() {
		return this.model.accountAlert;
	}
	get canInstall() {
		return false;
	}
	get playing() {
		return this.gameService.playing;
	}
	get loading() {
		return this.model.loading || this.model.updating;
	}
	get account() {
		return this.model.__account;
	}
	get pony() {
		return this.model.pony;
	}
	get previewInfo() {
		return this.previewPony ? this.previewPony.__ponyInfo : this.pony.__ponyInfo;
	}
	get previewName() {
		return this.previewPony ? this.previewPony.name : this.pony.name;
	}
	get previewTag() {
		return getPonyTag(this.previewPony || this.pony, this.account);
	}
	get supportWall() {
		return this.model.supportWall;
	}
	private updateHeld() {
		if (!this.gameService.playing) {
			updateStateHeld(this.state, this.settings.browser, this.previewPony || this.pony, this.gameService.server?.id);
		}
	}
	signIn(provider: OAuthProvider) {
		this.model.signIn(provider);
	}
	ngOnInit() {
		let last = Date.now();
		this.gameServiceSub = this.gameService.onSelected.subscribe(() => this.updateHeld());
		this.interval = setInterval(() => {
			const now = Date.now();
			this.update((now - last) / 1000);
			last = now;
		}, 1000 / 24);
	}
	ngOnDestroy() {
		if (this.gameServiceSub) {
			this.gameServiceSub.unsubscribe();
		}
		clearInterval(this.interval);
	}
	update(delta: number) {
		this.animationTime += delta;
		const animation = stand;
		this.state.animation = animation;
		this.state.animationFrame = Math.floor(this.animationTime * animation.fps) % animation.frames.length;
		this.updateHeld();
	}
}
