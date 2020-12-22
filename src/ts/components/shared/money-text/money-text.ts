import { Component, ElementRef, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { createHtmlNodes, removeAllNodes, element } from '../../../client/htmlUtils';
import { Subscription } from 'rxjs';

@Component({
	selector: 'money-text',
	templateUrl: 'money-text.pug',
	styleUrls: ['money-text.scss'],
})
export class MoneyText implements OnInit, OnDestroy{
	@ViewChild('moneyEmoji', { static: true }) moneyText!: ElementRef<HTMLHeadElement>;
 
	constructor(public game: PonyTownGame) {
	}
	private onJoin?: Subscription;;
	updateText() {
		removeAllNodes(this.element);
		this.element.appendChild(element('div', undefined, createHtmlNodes(`🍀`, 2)));
	}


	ngOnInit() {
		this.onJoin = this.game.onJoined.subscribe(() => this.updateText());
	}

	ngOnDestroy() {
		this.onJoin!.unsubscribe();
	}
	get element() {
		return this.moneyText.nativeElement
	}

	get style() {
		return this.game.socket && this.game.socket.isConnected  ? "" : { display: "none" };
	}

}
