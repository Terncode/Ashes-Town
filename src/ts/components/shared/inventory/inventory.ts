import { Component, ViewChild, ElementRef, OnDestroy, OnInit, Input } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { clearItemCache, getItemButton, getMaxDurability } from '../../../client/buttonActions';
import { InventoryItem, InventoryObject, ItemButtonAction, LeftToggleSubscription, Point, Subscription } from '../../../common/interfaces';
import { attachDebugMethod } from '../../../common/utils';
import { getInventoryItemById, getItemFromHoldable, isOverStack  } from '../../../common/inventory';
import { faTrash, faBoxOpen, faArrowUp } from '../../../client/icons';
import { INVENTORY_ROW_SIZE, SECOND } from '../../../common/constants';
import { definedLocalization } from '../../../client/gameUtils';
import { chunk, debounce } from 'lodash';
import { isUsingTouch } from '../../../client/data';
import { getPonyHoldType} from '../../../client/ponyUtils';
import { ReleaseMove } from '../inventory-item-slot/inventory-item-slot';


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

})
export class Inventory implements OnInit, OnDestroy {
	@ViewChild('scroller', { static: true }) scroller!: ElementRef<HTMLDivElement>;
	@ViewChild('inventoryIconElement', { static: true }) inventoryIconElement!: ElementRef<HTMLDivElement>;
	@ViewChild('fullInventory', { static: false }) fullInventory!: ElementRef<HTMLDivElement>;
	@ViewChild('trashIconRef', { static: true }) trashIconScroller!: ElementRef<HTMLDivElement>;
	@Input() isHidden = false;
	readonly trashIcon = faTrash;
	readonly dropIcon = faArrowUp;
	readonly inventoryIcon = faBoxOpen;
	readonly inventoryRowSize = INVENTORY_ROW_SIZE;
	private diff = new Set();
	private inventorySubscription?: Subscription;
	private fullInventoryToggle?: Subscription;
	private chatOpened: undefined | boolean;
	trashIndex = -2;
	dropIndex = -3;
	private scrollerTimeout:  NodeJS.Timeout | undefined;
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
		this.inventory = game.inventory;
	}
	ngOnInit() {
		this.inventory = this.game.inventory;
		this.inventorySubscription = this.game.onInventoryUpdate.subscribe(inv => {
			this.clearItemCache();
			for (let i = 0; i < inv.items.length; i++) {
				const check1 = inv.items[i] && !this.inventory.items[i];
				const check2 = inv.items[i] && this.inventory.items[i] && this.inventory.items[i]!.quantity < inv.items[i]!.quantity;
				if (check1 || check2) {
					this.diff.add(i);
				}
			}
			setTimeout(() => {
				this.diff.clear();
			}, 100);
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

		});
		this.fullInventoryToggle = this.game.onToggleInv.subscribe((right) => {
			this.chatOpened = false;
			if (right) {
				const inv = this.fullInventoryContainer;
				if (inv) {
					const { left } = inv.getBoundingClientRect();
					if (left < right) {
						this.toggleShowFullInventory();
					}
				}
			} else {
				this.toggleShowFullInventory();
			}

		});
	}
	ngOnDestroy() {
		if (this.inventorySubscription) {
			this.inventorySubscription.unsubscribe();
		}
		if (this.fullInventoryToggle) {
			this.fullInventoryToggle.unsubscribe();
		}
	}
	getItemButton(index: number, inventoryItem?: InventoryItem): ItemButtonAction {
		if (this.drag && this.items[index] && !this.items[index]!.quantity) {
			const id = this.drag && this.items[this.drag.index] && this.items[this.drag.index]!.id === this.drag.item.id ? 'none' : (inventoryItem && inventoryItem.id) || 'none';
			return { type: 'item', id };
		}
		return getItemButton(inventoryItem);
	}
	getMaxDurability(inventoryItem?: InventoryItem) {
		return getMaxDurability(inventoryItem);
	}
	async dropAction(drop: boolean, pos: number, amount = 1) {
		const socket = this.game.socket;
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
	getItemName(item?: InventoryItem) {
		if (this.drag || !item || !item.quantity)  {
			return undefined;
		}
		const createItem = getInventoryItemById(item.id);
		return createItem ? definedLocalization.get(createItem.displayedName!) : undefined;
	}
	sendChange() {
		this.game.send(s => s.inventoryChange(this.inventory));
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

				if (this.game.player) {
					// spoilers
					// const storable = this.game.player && (getItemFromHoldable(getPonyHoldType(this.game.player)) || getBattleSaddleInvItem(getPonyGunType(this.game.player)));
					const storable = this.game.player && (getItemFromHoldable(getPonyHoldType(this.game.player)));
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
				const inv = this.fullInventoryContainer;
				if (inv) {
					inv.scrollLeft += delta * 20;
				}
			}
		}
	}
	generateStyle(x: number, y: number, offset: Point, drop: boolean): InventoryItemDraggable['style'] {
		return {
			left: `${x - offset.x}px`,
			top: `${y - offset.y}px`,
			opacity: drop ? '0.5' : '1',
		};
	}
	clearScroller = () => {
		if (this.scrollerTimeout) {
			clearInterval(this.scrollerTimeout);
			this.scrollerTimeout = undefined;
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
		this.generateInventoryRows();
		if (this.showInvAnimation) {
			clearTimeout(this.showInvAnimation);
			this.showInvAnimation = undefined;
		}

		if (this.showFullInventory) {
			this.showFullInventoryAnimation = false;

			if (this.chatOpened) {
				this.chatOpened = false;
				this.game.onToggleOverrideChatLog.next(undefined);
			}

			this.showInvAnimation = setTimeout(() => {
				this.showFullInventory = false;
				this.showInvAnimation = undefined;
			}, 500);

		} else {
			if (!this.rowItems.length) {
				this.generateInventoryRows();
			}
			this.showFullInventory = true;
			this.showInvAnimation = setTimeout(() => {
				this.showFullInventoryAnimation = true;
				if (this.game.uiState.chatlogClosed) {
					const bounds = this.scroller.nativeElement.getBoundingClientRect();
					const obj: LeftToggleSubscription = {left: bounds.left, toggled: false};
					this.game.onToggleOverrideChatLog.next(obj);
					if (obj.toggled) {
						this.chatOpened = true;
					}
				}

				this.showInvAnimation = undefined;
			}, 0);
		}
	}
	getRow(y: number) {
		if (this.fullInventory) {
			const elements = this.fullInventory.nativeElement.children as HTMLCollectionOf<HTMLDivElement>;
			const rows = elements[1].children as HTMLCollectionOf<HTMLDivElement>;
			const len = rows.length;
			for (let i = 0; i < len; i++) {
				const row = rows[i];
				const bounce = row.getBoundingClientRect();
				if (bounce.top < y && bounce.bottom > y) {
					return i + 1;
				}
			}
		}
		return 0;
	}
	fakeArray(count: number) {
		return Array(count);
	}
	get fullInventoryContainer() {
		if (this.fullInventory) {
			const container = this.fullInventory.nativeElement.children[1];
			return container;
		}
		return undefined;
	}
	get rowStyle() {
		return this.showFullInventoryAnimation ? { bottom: '50px' } : { bottom: `-${this.rowHeight}px` };
	}
	get removePosStyle() {
		const react = this.scroller.nativeElement.getBoundingClientRect();
		const width = 25;
		const isOutSide = react.right + (width * 3) > window.innerWidth;
		if (!isOutSide) {
			return {
				left: `${react.right + width}px`,
			};
		} else {
			const right = '5px';
			if (this.fullInventory) {
				const b = this.fullInventory.nativeElement.getBoundingClientRect();
				return {
					right,
					bottom: `${b.height + 50}px`,
				};
			} else {
				return {
					right: '5px',
					bottom: '95px',
				};

			}

		}
	}
	get hotbarItems() {
		return this.inventory.items.slice(0, INVENTORY_ROW_SIZE);
	}
	get items () {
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
	moveItem(_start: number, _end: number, _amount: number) {
		//this.game.send(s => s.inventoryItemMove(start, end, amount));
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
				const createInventoryItem = getInventoryItemById(this.inventory.items[releaseMove.from.index]!.id)!;
				this.inventory.items[releaseMove.from.index]!.quantity = releaseMove.from.count;
				this.inventory.items[releaseMove.to.index] = createInventoryItem(releaseMove.to.count);

				if (this.inventory.items[releaseMove.from.index]?.quantity === 0) {
					this.inventory.items[releaseMove.from.index] = null;
				}
				if (this.inventory.items[releaseMove.to.index]?.quantity === 0) {
					this.inventory.items[releaseMove.to.index] = null;
				}
				this.generateInventoryRows();
				this.moveItem(releaseMove.from.index, releaseMove.to.index, releaseMove.to.count);
				this.correctAfterMove(releaseMove);

				const diff = firstItem - releaseMove.from.count;
				this.generateInventoryRows();
				this.moveItem(releaseMove.from.index, releaseMove.to.index, diff);

			}
		}
	}
}
