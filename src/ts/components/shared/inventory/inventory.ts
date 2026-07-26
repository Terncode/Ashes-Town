import { Component, ViewChild, ElementRef, OnDestroy, OnInit, Input, HostListener, ChangeDetectionStrategy } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { clearItemCache } from '../../../client/buttonActions';
import { InventoryItem, InventoryObject, Point, Subscription } from '../../../common/interfaces/interfaces';
import { attachDebugMethod } from '../../../common/utils';
import { getInventoryItemById, getItemFromHoldable, isOverStack } from '../../../common/inventory';
import { isUsingTouch } from '../../../client/data';
import { INVENTORY_ROW_SIZE, SECOND } from '../../../common/constants';
import { debounce, chunk } from 'lodash';
import { faTrash, faBoxOpen, faArrowUp } from '../../../client/icons';
import { getPonyGunType, getPonyHoldType } from '../../../client/ponyUtils';
import { isHoveringInventorySlot, ReleaseMove } from '../inventory-item-slot/inventory-item-slot';
import { getBattleSaddleInvItem } from '../../../common/battleSaddleMap';


enum AutoScroll {
	None,
	Left,
	Right
}

interface AutoScrollType {
	scrollType: AutoScroll;
	hotBar: boolean;
}

interface InventoryItemDraggable {
	item: InventoryItem;
	index: number;
	row: number;
	offset: Point;
	initialY: number;
	lastPos: Point;
	style: {
		left: string,
		top: string,
		opacity: string,
	};
}
@Component({
	selector: 'inventory',
	templateUrl: 'inventory.pug',
	styleUrls: ['inventory.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class Inventory implements OnInit, OnDestroy {
	@ViewChild('scroller', { static: true }) scroller!: ElementRef<HTMLDivElement>;
	@ViewChild('inventoryIconElement', { static: true }) inventoryIconElement!: ElementRef<HTMLDivElement>;
	@ViewChild('fullInventory', { static: true }) fullInventory!: ElementRef<HTMLDivElement>;
	@ViewChild('fullInner', { static: true }) fullInner!: ElementRef<HTMLDivElement>;
	@ViewChild('trashIconRef', { static: true }) trashIconScroller!: ElementRef<HTMLDivElement>;
	@Input() isHidden = false;
	readonly trashIcon = faTrash;
	readonly dropIcon = faArrowUp;
	readonly inventoryIcon = faBoxOpen;
	readonly inventoryRowSize = INVENTORY_ROW_SIZE;
	private diff = new Set();
	private subs: Subscription[] = [];
	private autoScroll: AutoScrollType = {
		hotBar: true,
		scrollType: AutoScroll.None,
	};
	trashIndex = -2;
	dropIndex = -3;

	private clickTimeout: NodeJS.Timeout | undefined;
	private clearItemCache = debounce(() => {
		clearItemCache();
	}, SECOND * 5);
	private lastSend = Date.now();
	drag: InventoryItemDraggable | undefined;
	inventory: InventoryObject;
	rowItems: (InventoryItem | null)[][] = [];
	rowHeight = 250;
	showFullInventoryAnimation = false;
	showInvAnimation: undefined | NodeJS.Timeout;
	constructor(private game: PonyTownGame) {
		DEVELOPMENT && attachDebugMethod('inventory', this); //TODO: remove this when inventory component is finished
		this.inventory = game.__inventory;
	}
	ngOnInit() {
		this.inventory = this.game.__inventory;
		this.generateInventoryRows();
		this.subs.push(this.game.onInventoryUpdate.subscribe(inv => {
			this.generateInventoryRows();
			this.clearItemCache();
			for (let i = 0; i < inv.items.length; i++) {
				const check1 = inv.items[i] && !this.inventory.items[i];
				const check2 = inv.items[i] && this.inventory.items[i] && this.inventory.items[i]!.quantity < inv.items[i]!.quantity;
				if (check1 || check2) {
					this.diff.add(i);
				}
			}
			this.inventory = inv;
			this.generateInventoryRows();
			if (this.drag) {
				if (inv.items[this.drag.index] &&
					inv.items[this.drag.index]!.id === this.drag.item.id &&
					inv.items[this.drag.index]!.quantity === this.drag.item.quantity) {
					inv.items[this.drag.index] = null;
					this.diff.delete(this.drag.index);
				}
			}

		}), this.game.onFrame.subscribe(() => {
			if (this.autoScroll.scrollType !== AutoScroll.None) {
				const scrollSpeed = 2;
				if (this.autoScroll.scrollType === AutoScroll.Left) {
					this.handleScroll(-scrollSpeed, this.autoScroll.hotBar);
				} else {
					this.handleScroll(scrollSpeed, this.autoScroll.hotBar);
				}
			}
		}), this.game.onToggleInv.subscribe((right) => {
			if (right) {
				const { left } = this.fullInner.nativeElement.getBoundingClientRect();
				if (left < right) {
					this.toggleShowFullInventory();
				}
			} else {
				this.toggleShowFullInventory();
			}

		}));
	}
	ngOnDestroy() {
		for (const sub of this.subs) {
			sub.unsubscribe();
		}
		this.subs.length = 0;
		clearTimeout(this.clickTimeout);
	}
	@HostListener('window:touchmove', ['$event'])
	touchStart(event: TouchEvent) {
		if (!isHoveringInventorySlot())
			return;
		const touch = event.touches[0];
		const scroll = this.shouldScroll(touch.clientX, touch.clientY, this.scroller.nativeElement, true);
		if (!scroll) {
			if (this.showFullInventory) {
				const set = this.shouldScroll(touch.clientX, touch.clientY, this.fullInner.nativeElement, false);
				if (!set) {
					this.autoScroll.scrollType = AutoScroll.None;
				}
			} else {
				this.autoScroll.scrollType = AutoScroll.None;
			}
		}
	}
	@HostListener('window:touchend')
	touchEnd() {
		this.autoScroll.scrollType = AutoScroll.None;
	}
	shouldScroll(x: number, y: number, element: HTMLDivElement, hotBar: boolean): boolean {
		const margin = 20;
		const bounds = element.getBoundingClientRect();
		if (bounds.top < y && bounds.bottom > y) {
			if (bounds.left + margin > x) {
				this.autoScroll.scrollType = AutoScroll.Left;
				this.autoScroll.hotBar = hotBar;
				return true;
			} else if (bounds.right - margin < x) {
				this.autoScroll.scrollType = AutoScroll.Right;
				this.autoScroll.hotBar = hotBar;
				return true;
			} else {
				return false;
			}
		}
		return false;
	}

	async dropAction(drop: boolean, pos: number, amount = 1) {
		const socket = this.game.__socket;
		if (socket) {
			try {
				const result = await socket.server.inventoryItemRemove(pos, amount, drop);
				return result;
			} catch (error) {
				DEVELOPMENT && console.error(error);
			}
		}
		return false;
	}
	clearClickTimeout() {
		if (this.clickTimeout) {
			clearTimeout(this.clickTimeout);
			this.clickTimeout = undefined;
		}
	}
	moveItem(start: number, end: number, amount: number) {
		this.game.send(s => s.inventoryItemMove(start, end, amount));
	}
	useAction(index: number) {
		if (this.isHidden)
			return;
		this.clearClickTimeout();
		this.clickTimeout = setTimeout(() => {
			const now = Date.now();
			const delay = 500;
			if (!this.items[index]) {
				if (this.lastSend + delay > now)
					return;
				this.lastSend = now;
				if (this.game.__player) {
					const storable = this.game.__player && (getItemFromHoldable(getPonyHoldType(this.game.__player)) || getBattleSaddleInvItem(getPonyGunType(this.game.__player)));
					if (storable) {
						this.game.send(s => s.inventoryItemUse(index));
					}
				}
			} else if (this.items[index]) {
				if (this.lastSend + delay > now)
					return;
				this.lastSend = now;
				this.game.send(s => s.inventoryItemUse(index));
			}
		}, 0);
	}
	scroll(event: WheelEvent, hotBar: boolean) {
		if (event.deltaY) {
			const delta = event.deltaY > 0 ? 1 : -1;
			if (hotBar) {
				this.scroller.nativeElement.scrollLeft += delta * 20;
			} else {
				event.preventDefault();
				const inv = this.fullInner.nativeElement;
				if (inv) {
					inv.scrollLeft += delta * 20;
				}
			}
		}
	}
	generateInventoryRows() {
		const excludedHotbarItems = this.inventory.items.slice(INVENTORY_ROW_SIZE);
		const rowItems = chunk(excludedHotbarItems, INVENTORY_ROW_SIZE);
		this.rowItems = rowItems;
		const { height } = this.scroller.nativeElement.getBoundingClientRect();
		this.rowHeight = height * this.rowItems.length;
	}
	toggleShowFullInventory() {
		this.showFullInventory = !this.showFullInventory;
	}
	fakeArray(count: number) {
		return Array(count);
	}
	get fullInventoryHidden() {
		return !this.showFullInventory;
	}
	get rowStyle() {
		if (this.showFullInventory) {
			return { bottom: '50px', opacity: 1 };
		} else {
			const { height } = this.fullInventory.nativeElement.getBoundingClientRect();
			return { bottom: `-${height}px`, opacity: 0 };
		}
	}
	get hotbarItems() {
		return this.inventory.items.slice(0, INVENTORY_ROW_SIZE);
	}
	get items() {
		return this.inventory.items;
	}
	get isUsingTouch() {
		return isUsingTouch;
	}

	get showFullInventory() {
		return this.game.uiState.fullInvOpen;
	}
	set showFullInventory(value: boolean) {
		this.game.uiState.fullInvOpen = value;
	}
	scrollTouch(slide: Point, hotBar: boolean) {
		this.handleScroll(slide.x, hotBar);
	}
	private handleScroll(slide: number, hotBar: boolean) {
		const multiply = 1;
		if (hotBar) {
			this.scroller.nativeElement.scrollLeft += slide * multiply;
		} else {
			const inv = this.fullInner.nativeElement;
			if (inv) {
				inv.scrollLeft += slide * multiply;
			}
		}
	}

	private correctAfterMove(releaseMove: ReleaseMove) {
		if (this.inventory.items[releaseMove.from.index]?.quantity === 0) {
			this.inventory.items[releaseMove.from.index] = null;
		}
		if (releaseMove.to && this.inventory.items[releaseMove.to.index]?.quantity === 0) {
			this.inventory.items[releaseMove.to.index] = null;
		}
	}

	onMove(releaseMove: ReleaseMove) {
		if (releaseMove.to) {
			if (releaseMove.to.index === this.trashIndex) {
				if (this.inventory.items[releaseMove.from.index]) {
					this.inventory.items[releaseMove.from.index]!.quantity -= releaseMove.to.count;
				}
				this.dropAction(false, releaseMove.from.index, releaseMove.to.count);
			} else if (releaseMove.to.index === this.dropIndex) {
				this.correctAfterMove(releaseMove);
				this.dropAction(true, releaseMove.from.index, releaseMove.to.count);
			} else {
				if (releaseMove.from.item && isOverStack(releaseMove.from.item, releaseMove.from.count)) return;
				if (releaseMove.to.item && isOverStack(releaseMove.to.item, releaseMove.to.count)) return;
				const firstItem = this.inventory.items[releaseMove.from.index]?.quantity || 0;
				const movedItem = this.inventory.items[releaseMove.from.index]!;
				const createInventoryItem = getInventoryItemById(movedItem.id)!;
				movedItem.quantity = releaseMove.from.count;
				this.inventory.items[releaseMove.to.index] = createInventoryItem(releaseMove.to.count, movedItem.damage);

				this.correctAfterMove(releaseMove);

				const diff = firstItem - releaseMove.from.count;
				this.generateInventoryRows();
				this.moveItem(releaseMove.from.index, releaseMove.to.index, diff);

			}
		}
	}
}
