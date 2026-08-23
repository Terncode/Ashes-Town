import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { definedLocalization } from '../../../client/gameUtils';
import {
	faCheck, faChevronLeft, faChevronRight, faLock, faLockOpen, faPaintbrush, faRedo, faTimes
} from '../../../client/icons';
import * as lang from '../../../client/localization/langMapTools';
import { MapToolItem } from '../../../client/mapTools/mapTools';
import { MapTool } from '../../../client/mapTools/mapToolItems';
import { colorToCSS } from '../../../common/color';
import { getTileColor } from '../../../common/colors';

const PAGE_SIZE = 12;

@Component({
	selector: 'map-tools-box',
	templateUrl: 'map-tools-box.pug',
	styleUrls: ['map-tools-box.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class MapToolsBox {
	readonly lang = lang;
	readonly previousIcon = faChevronLeft;
	readonly nextIcon = faChevronRight;
	readonly variantIcon = faPaintbrush;
	readonly historyIcon = faRedo;
	readonly lockIcon = faLock;
	readonly unlockIcon = faLockOpen;
	readonly confirmIcon = faCheck;
	readonly cancelIcon = faTimes;
	pageItems: MapToolItem[] = [];
	page = 0;
	pages = 0;
	private openedFor = MapTool.None;

	constructor(private game: PonyTownGame) {
	}
	get state() {
		return this.game.mapTools.state;
	}
	get isOpen() {
		return this.openedFor !== MapTool.None && this.openedFor === this.state?.tool;
	}
	get name() {
		switch (this.state?.tool) {
			case MapTool.Move:
				return this.getLang(lang.lMoveHint);
			case MapTool.Clone:
				return this.getLang(lang.lCloneHint);
			case MapTool.Remove:
				return this.getLang(lang.lRemoveHint);
			case MapTool.Recolor:
				return this.getLang(lang.lRecolorHint);
			default:
				return this.state?.item?.name || '';
		}
	}
	get firstIndex() {
		return this.page * PAGE_SIZE;
	}
	get selectedIndex() {
		return this.game.mapTools.selectedIndex;
	}
	toggleList() {
		if (this.isOpen) {
			this.openedFor = MapTool.None;
		} else if (this.state?.hasItems) {
			this.openedFor = this.state.tool;
			this.showPage(Math.floor(this.selectedIndex / PAGE_SIZE));
		}
	}
	showPage(page: number) {
		const items = this.game.mapTools.items;
		this.pages = Math.ceil(items.length / PAGE_SIZE);
		this.page = this.pages ? (page + this.pages) % this.pages : 0;
		this.pageItems = items.slice(this.firstIndex, this.firstIndex + PAGE_SIZE);
	}
	select(index: number) {
		this.game.mapTools.selectItem(index);
		this.openedFor = MapTool.None;
	}
	nextItem(reverse: boolean) {
		this.game.mapTools.nextItem(reverse);
	}
	nextVariant() {
		this.game.mapTools.nextVariant();
	}
	undoRedo(isRedo: boolean) {
		this.game.mapTools.undoRedo(isRedo);
	}
	toggleMovementLock() {
		this.game.mapTools.toggleMovementLock();
	}
	confirm() {
		this.game.mapTools.confirm();
	}
	cancel() {
		this.game.mapTools.cancel();
	}
	getTileStyle({ tileType }: MapToolItem) {
		return { background: colorToCSS(getTileColor(tileType!, this.game.season)) };
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
