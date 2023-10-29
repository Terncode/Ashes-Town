import { Component, Output, EventEmitter, OnInit, OnDestroy, HostListener } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { IntractableInterfaceType, WarpData, WarpPoint } from '../../../common/interfaces/interfaces';
import { definedLocalization } from '../../../client/gameUtils';
import * as lang from '../../../client/localization/langTradeModal';
import { symGameSocket } from '../../../common/symbols';
import { UserInput } from '../../../client/input/input';
@Component({
	selector: 'warp-modal',
	styleUrls: ['warp-modal.scss'],
	templateUrl: 'warp-modal.pug',
})
export class WarpModal implements OnInit, OnDestroy {
	readonly lang = lang;
	private highlightedWarp?: WarpPoint;
	warpData?: WarpData;
	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	private readonly confirmKeys = ['Space', 'Enter'];
	private activate = false;
	private subscriptions: Subscription[] = [];

	constructor(private game: PonyTownGame, public modalService: BsModalService) { }
	ngOnInit() {
		this.warpData = (this.modalService.config as ModalOptions<WarpData>).initialState as WarpData;
		this.subscriptions.push(this.game.onLeft.subscribe(() => this.close.emit()));

		this.subscriptions.push(this.game.onInterface.subscribe(data => {
			if (data && data.type === 'warp') {
				this.warpData = data.data;
			}
		}));
		this.game.input.onPressed(UserInput.DOWN, this.next);
		this.game.input.onPressed(UserInput.UP, this.previous);
		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
		setTimeout(() => this.activate = true, 500);
	}

	ngOnDestroy() {
		for (const sub of this.subscriptions) {
			sub.unsubscribe();
		}

		this.game.input.offPressed(UserInput.DOWN, this.next);
		this.game.input.offPressed(UserInput.UP, this.previous);
		this.notify.emit();
	}
	next = () => {
		this.highlightedWarp = this.selectNext(false);
	};
	previous = () => {
		this.highlightedWarp = this.selectNext(true);
	};
	selectNext(up: boolean) {
		const warpData = this.warpData!;
		const index = this.highlightedWarp === undefined ? 0 : warpData.warps.indexOf(this.highlightedWarp);
		const len = warpData.warps.length;
		const isOk = (warpPoint: WarpPoint) => !warpPoint.selected && !warpPoint.disabled;
		if (up) {
			for (let i = 0; i < len; i++) {
				let nextIndex = (index - 1 - i) % len;
				if (nextIndex < 0) {
					nextIndex = len - 1 + nextIndex;
				}
				const next = this.warpData!.warps[nextIndex];
				if (isOk(next)) {
					return next;
				}
			}
		} else {
			for (let i = 0; i < len; i++) {
				const nextIndex = (index + 1 + i) % len;
				const next = this.warpData!.warps[nextIndex];
				if (isOk(next)) {
					return next;
				}
			}
		}
		return this.warpData!.warps[index];
	}

	@HostListener('window:keyup', ['$event'])
	onKeyDown(event: KeyboardEvent) {
		if (!this.activate)
			return;

		if (this.warpData?.warps?.length) {
			const code = event.code;
			event.preventDefault();
			event.stopPropagation();
			if (this.confirmKeys.includes(code)) {
				if (!this.highlightedWarp) {
					this.highlightedWarp = this.warpData.warps[0];
				} else {
					this.close.emit();
					this.game.onToggleChat.next(false);
					this.action(this.highlightedWarp);
				}
			}
		}
	}

	// getLang(index: number) {
	// 	return definedLocalization.get(index);
	// }
	async action(warp: WarpPoint) {
		if ((!this.game[symGameSocket] || !this.game[symGameSocket]!.isConnected)) {
			return this.close.emit();
		}
		try {
			await this.game[symGameSocket]!.server.interactInterface(IntractableInterfaceType.Warp, this.warpData!.id, warp.id);
		} catch (error) {
			DEVELOPMENT && console.error(error);

		}
		this.close.emit();
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
	getWarpClass(warp: WarpPoint) {
		if (this.highlightedWarp === warp) {
			return 'warp highlighted';
		} else {
			return 'warp';
		}
	}
}

