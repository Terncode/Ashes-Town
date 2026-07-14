import { Subscription } from 'rxjs';
import { Component, ViewChild, ElementRef, OnInit, OnDestroy, Input, ChangeDetectionStrategy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { faSortUp } from '../../../client/icons';
import { StorageService } from '../../services/storageService';

@Component({
	selector: 'all-bars',
	templateUrl: 'all-bars.pug',
	styleUrls: ['all-bars.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AllBars implements OnInit, OnDestroy  {
	@ViewChild('barsContainer', { static: true }) barsContainer!: ElementRef;
	readonly upIcon = faSortUp; // other possible buttons: faSort faSortUp faSortDown
	private storageKey = 'last-bar-pos';
	private subscriptions: Subscription[];
	private ready = false;
	private frame: number | undefined;
	@Input() blurred = false;
	@Input() isHidden = false;
	barsHeights: number[] = [];
	barsHeightsSum: number[] = [];
	barsNumber = 1;

	constructor(private game: PonyTownGame, private storage: StorageService) {
		const lastPos = this.storage.getInt(this.storageKey);
		if (lastPos !== undefined) {
			this.actualBar = lastPos;
		}
		this.subscriptions = [
			this.game.onToggleBars.subscribe(next => {
				if (next.relative) {
					this.incrementPositionIn(next.number);
				} else {
					this.storage.setInt(this.storageKey, next.number);
					return this.goToPositionAbsolute(next.number);
				}
			}),
		];
	}
	ngOnInit() {
		this.barsContainer.nativeElement.disabled = true;

		this.frame = requestAnimationFrame(() => {
			this.updateSizes();
			this.barsContainer.nativeElement.disabled = false;
			this.frame = requestAnimationFrame(() => {
				this.frame = undefined;
				this.ready = true;
			});
		}); // Need to wait for all bars to appear before updating all sizes
	}
	ngOnDestroy() {
		if (this.frame) {
			cancelAnimationFrame(this.frame);
		}
		this.subscriptions.forEach(s => s.unsubscribe());
	}

	get editingActions() {
		let editingActions = this.game.editingActions;
		if (editingActions) this.goToPositionAbsolute(0);
		return editingActions;
	}
	get rotateButton() {
		return this.actualBar === 0;
	}
	updateSizes() {
		let thisEl = this.barsContainer.nativeElement;
		let sumSize = 0;

		// takes the amount of bars
		this.barsNumber = thisEl.childElementCount;

		// goes through all the bars
		for (let i = 0; i < this.barsNumber; i++) {
			// get height of current bar
			let currentHeight =  thisEl.children[i].offsetHeight;

			// store the current height : to use in the container size
			this.barsHeights[i] = currentHeight;

			// store the current sum height : to use for margin-top sliding
			this.barsHeightsSum[i] = sumSize;

			// update sumSize for next bar
			sumSize += currentHeight;
		}
		this.goToPositionAbsolute(this.actualBar);
	}

	goToPositionAbsolute(position: number) {
		let thisEl = this.barsContainer.nativeElement;
		this.actualBar = position;
		if (position === 0 && this.game.uiState.fullInvOpen) {
			this.game.onToggleInv.next(undefined);
		}

		// match height of the next bar
		thisEl.style.height = `${this.barsHeights[position]}px`;

		// go up enough to reach the next bar
		thisEl.children[0].style.marginTop = `-${this.barsHeightsSum[position]}px`;
	}

	incrementPositionIn(relativePosition: number) {
		if (!relativePosition)
			return;

		let absolutePosition = this.actualBar + relativePosition;
		let sendPosition: number;

		if (absolutePosition >= this.barsNumber) { // if the position is after the bars are finished
			sendPosition = 0; // return to the beginning
		}
		else if (absolutePosition < 0) { // if the position is before the bars start
			sendPosition = this.barsNumber - 1; // go to the end
		}
		else { // else just increase
			sendPosition = absolutePosition;
		}
		this.storage.setInt(this.storageKey, sendPosition);
		return this.goToPositionAbsolute(sendPosition);
	}
	get barsStyle() {
		return this.ready ? 'all-bars-animated' : '';
	}
	get actualBar() {
		return this.game.uiState.barsPos;
	}
	set actualBar(value: number) {
		this.game.uiState.barsPos = value;
	}
}
