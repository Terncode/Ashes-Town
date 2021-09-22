import { Component, ViewChild, ElementRef, OnDestroy, OnInit, HostListener, Input } from '@angular/core';
import { PonyTownGame } from '../../../client/game';
import { clearItemCache, getItemButton, getMaxDurability } from '../../../client/buttonActions';
import { InventoryItem, InventoryObject, ItemButtonAction, LeftToggleSubscription, Point, Subscription } from '../../../common/interfaces';
import { attachDebugMethod, clamp, point } from '../../../common/utils';
import { getInventoryItemById, getItemFromHoldable, getMaxQuantity } from '../../../common/inventory';
import { isMobile } from '../../../client/data';
import { INVENTORY_ROW_SIZE, SECOND } from '../../../common/constants';
import { SettingsService } from '../../services/settingsService';
import { canPickup } from '../../../client/clientUtils';
import { definedLocalization } from '../../../client/gameUtils';
import { chunk, debounce } from 'lodash';
import { faTrash, faBoxOpen } from '../../../client/icons';
import { getPonyHoldType, getPonyGunType } from '../../../client/ponyUtils';
import { getBattleSaddleInvItem } from '../../../common/battleSaddleMap';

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
	readonly inventoryIcon = faBoxOpen;
	readonly inventoryRowSize = INVENTORY_ROW_SIZE;
	private readonly dropDistance = 100;
	private readonly rightClickEmulateTime = SECOND * 1.5;
	private readonly moveDelay = 150;
	private diff = new Set();
	private inventorySubscription?: Subscription;
	private fullInventoryToggle?: Subscription;
	private chatOpened: undefined | boolean;
	private touchZero: Point = {
		x: 0,
		y: 0,
	};
	private lastTouchStart?: {
		initStart: Point,
		touch: Point,
		offset: Point,
		start: number,
		index: number,
		rightClickEmulate: NodeJS.Timeout,
	};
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
	private dropping = false;
	showInvAnimation: undefined | NodeJS.Timeout;
	private lastIndex: undefined | {
		index: number,
		date: number
	};
	constructor(private game: PonyTownGame, private settings: SettingsService) {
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
				} else {
					this.removeDrag();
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
		if (this.game.canvas) {
			this.game.canvas.addEventListener('touchmove', this.touchMove);
			this.game.canvas.addEventListener('touchend', this.touchEnd);
		} else {
			DEVELOPMENT && console.error('Missing canvas!');
		}
	}
	ngOnDestroy() {
		if (this.inventorySubscription) {
			this.inventorySubscription.unsubscribe();
		}
		if (this.fullInventoryToggle) {
			this.fullInventoryToggle.unsubscribe();
		}
		if (this.game.canvas) {
			this.game.canvas.removeEventListener('touchmove', this.touchMove);
			this.game.canvas.removeEventListener('touchend', this.touchEnd);
		}
	}
	@HostListener('window:keydown.escape')
	cancelDrag() {
		if (this.drag) {
			if (this.items[this.drag.index]) {
				this.items[this.drag.index]!.quantity += this.drag.item.quantity;
			} else {
				this.items[this.drag.index] = this.drag.item;
			}
			this.removeDrag();
		}
	}
	@HostListener('window:mousemove', ['$event'])
	mouseMove(event: MouseEvent) {
		this.dragMove(event.clientX, event.clientY);
	}
	@HostListener('window:mouseup', ['$event'])
	mouseUp(event: MouseEvent) {
		this.stopDrag(-1, event.clientY, event.button === 2);
	}
	mouseDown(event: MouseEvent, index: number) {
		this.clearClickTimeout();

		// Do not drag if player is only going to click on item
		this.clickTimeout = setTimeout(() => {
			const rightClick = event.button === 2;
			const rect = (event.target! as HTMLButtonElement).getBoundingClientRect()!;
			const x = event.clientX - rect.left;
			const y = event.clientY - rect.top;
			const offset = point(x, y);
			this.startDrag(event.clientX, event.clientY, offset, index, rightClick);
		}, this.moveDelay);
	}
	touchStart(event: TouchEvent, index: number) {
		//event.preventDefault();
		if (event.touches.length !== 1 || !event.touches[0] || this.lastTouchStart)
			return;
		this.clearClickTimeout();
		this.clickTimeout = setTimeout(() => {
			const rect = (event.target! as HTMLButtonElement).getBoundingClientRect()!;
			const x = event.touches[0].clientX - rect.left;
			const y = event.touches[0].clientY - rect.top;
			this.touchZero.y = event.touches[0].clientY;
			this.touchZero.x = event.touches[0].clientX;
			const rightClickEmulate = setTimeout(() => {
				if (this.lastTouchStart) {
					this.startDrag(this.touchZero.x, this.touchZero.y, this.lastTouchStart.offset, index, true);
				}
				this.removeTouchStart();
			}, this.rightClickEmulateTime);
			this.lastTouchStart = {
				initStart: point(event.touches[0].clientX, event.touches[0].clientY),
				touch: point(event.touches[0].clientX, event.touches[0].clientY),
				offset: point(x, y + 10),
				start: Date.now(),
				index,
				rightClickEmulate,
			};
		}, this.moveDelay);
	}
	@HostListener('window:touchmove', ['$event'])
	touchMove = (event: TouchEvent) => {
		if (!event.touches[0])
			return;
		this.touchZero.x = event.touches[0].clientX;
		this.touchZero.y = event.touches[0].clientY;

		const offset = 30;
		this.clearScroller();

		const dis = this.fullInventory ? this.rowHeight : this.dropDistance; // TODO: something else
		if	(this.touchZero.y > window.innerHeight - dis && this.drag) {
			const scrollRate = 2;
			const inv = this.fullInventoryContainer;
			if (this.touchZero.x > window.innerWidth - offset) {
				this.scrollerTimeout = setInterval(() => {
					this.scroller.nativeElement.scrollLeft += scrollRate;
					if (inv) {
						event.preventDefault();
						inv.scrollLeft += scrollRate;
					}

				}, 1);
			} else if (this.touchZero.x < (offset + 100)) {
				this.scrollerTimeout = setInterval(() => {
					this.scroller.nativeElement.scrollLeft -= scrollRate;
					if (inv) {
						event.preventDefault();
						inv.scrollLeft -= scrollRate;
					}
				}, 1);
			}
		}

		if (this.lastTouchStart) {
			this.lastTouchStart.touch.x = event.touches[0].clientX;
			this.lastTouchStart.touch.y = event.touches[0].clientY;
			const dis = Math.abs(event.touches[0].clientY - this.lastTouchStart.initStart.y);
			const disScroll = Math.abs(event.touches[0].clientX - this.lastTouchStart.initStart.x);
			if (disScroll > 20) {
				this.removeTouchStart();
			} else if (dis > 50) {
				const x = event.touches[0].clientX;
				const y = event.touches[0].clientY;
				const offset = this.lastTouchStart.offset;
				const index = this.lastTouchStart.index;
				this.removeTouchStart();
				this.startDrag(x, y, offset, index, false);
			}
		} else if (this.drag) {
			this.drag.lastPos.x = this.touchZero.x;
			this.drag.lastPos.y = this.touchZero.y;
			this.drag.row = this.getRow(this.touchZero.y);
			const shouldDrop = this.canDrop && this.shouldDrop(this.drag.initialY, event.touches[0].clientY);
			this.drag.style = this.generateStyle(event.touches[0].clientX, event.touches[0].clientY, this.drag.offset, shouldDrop);
		}
	}
	@HostListener('window:touchend', ['$event'])
	touchEnd = (_event: TouchEvent) => {
		this.clearScroller();
		if (this.drag) {
			const index = this.getIndex();
			this.stopDrag(index, this.touchZero.y, false);
		}
	}
	removeTouchStart() {
		if (this.lastTouchStart) {
			clearTimeout(this.lastTouchStart.rightClickEmulate);
			this.lastTouchStart = undefined;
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
	dragMove(x: number, y: number) {
		if (!this.drag)
			return;
		const drop = this.canDrop && this.shouldDrop(this.drag.initialY, y);
		this.drag.lastPos.x = x;
		this.drag.lastPos.y = y;
		this.drag.row = this.getRow(y);
		this.drag.style = this.generateStyle(x, y, this.drag.offset, drop);
	}
	startDrag(x: number, y: number, offset: Point, index: number, split: boolean) {
		const item = this.items[index];
		if (!item || this.drag)
			return;

		const clonedItem = getInventoryItemById(item.id)!(item.quantity, item.damage);
		item.quantity = 0;
		if (split) {
			const even = clonedItem.quantity % 2 === 0;
			const half = Math.floor(clonedItem.quantity * 0.5);
			if (even) {
				clonedItem.quantity = half;
				item.quantity = half;
			} else {
				clonedItem.quantity = half + 1;
				item.quantity = half;
			}
		}
		this.scroller.nativeElement.style.overflowX = 'hidden';

		this.drag = {
			item: clonedItem,
			initialY: y,
			lastPos: point(x, y),
			row: this.getRow(y),
			index,
			offset,
			style: this.generateStyle(x, y, offset, false),
		};
	}
	async stopDrag(index: number, y?: number, oneDrop?: boolean) {
		if (this.drag) {
			const item = this.items[index];
			if (y) {
			const drop = this.canDrop && this.shouldDrop(this.drag.initialY, y);
				if (drop) {
						if (this.dropping)
							return;
						const droppingAmount = this.drag.item.quantity;
						this.dropping = true;
						const result = await this.dropAction(!this.isInTrash, this.drag.index, oneDrop ? 1 : droppingAmount);
						this.dropping = false;

						if (!result || !this.drag)
							return;
						if (oneDrop) {
							this.drag.item.quantity -= 1;
							if (this.drag.item.quantity <= 0) {
								this.items[this.drag.index] = null;
								this.generateInventoryRows();
								this.removeDrag();
							}
						} else {
							if (this.items[this.drag.index] && this.items[this.drag.index]!.quantity <= 0) {
								this.items[this.drag.index] = null;
								this.generateInventoryRows();
							}

							this.removeDrag();
						}
						return;
				} else {
					if (index === -1)
						return;
				}
			}
			if (!item || !item.quantity) {
				if (index === this.drag.index) {
					this.items[index] = this.drag.item;
					this.moveItem(this.drag.index, index, this.drag.item.quantity);
				} else if (item) {
					item.quantity += this.drag.item.quantity;
					this.removeDrag();
				} else if (!item) {
					this.items[index] = this.drag.item;
					if (this.items[this.drag.index] && !this.items[this.drag.index]!.quantity) {
						this.items[this.drag.index] = null;
					}
					this.generateInventoryRows();
					this.moveItem(this.drag.index, index, this.drag.item.quantity);
				}
				/* else if () {
					this.items[this.drag.index] = undefined;
					this.items[index] = this.drag.item;
					this.change();
				}*/
				this.removeDrag();
			} else if (item.id === this.drag.item.id) {
					const maxQuantity = getMaxQuantity(item);
					const available = maxQuantity - item.quantity;
				if (this.drag.item.quantity < available) {
					item.quantity += this.drag.item.quantity;
					if (this.items[this.drag.index] && this.items[this.drag.index]!.quantity <= 0) {
						this.items[this.drag.index] = null;
					}
					const q = this.drag.item.quantity;
					const i = this.drag.index;
					this.removeDrag();
					this.moveItem(i, index, q);
				} else {
					this.drag.item.quantity -= available;
					item.quantity += available;
					if (!this.drag.item.quantity) {
						this.items[this.drag.index] = null;
						const i = this.drag.index;
						this.removeDrag();
						this.moveItem(i, index, available);
					} else {
						this.moveItem(this.drag.index, index, available);
					}
				}
				this.generateInventoryRows();
			}
		}
	}
	removeDrag() {
		this.drag = undefined;
		this.scroller.nativeElement.style.overflow = '';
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
	getIndex() {
		const row = this.drag && this.drag.row || 0;
		const itemLen = row === 0 ? this.inventoryRowSize : this.rowItems[row - 1].length;
		let scroller = this.scroller.nativeElement;
		if (row !== 0) {
			const inv = this.fullInventoryContainer;
			if (inv) {
				const divs = inv.children;
				const div = divs[row - 1];
				if (div) {
					scroller = div as HTMLDivElement;
				}

			}
		}

		const bounds = scroller.getBoundingClientRect();

		let invIcon = 0;
		if (row === 0 && this.inventoryIconElement) {
			const { width } = this.inventoryIconElement.nativeElement.getBoundingClientRect();
			invIcon = width;
		}
		const xScrollerPos = this.touchZero.x - bounds.left + scroller.scrollLeft;
		const indexRaw = Math.round(xScrollerPos / (scroller.scrollWidth - invIcon) * (itemLen - 1));
		if (row) {
			const min = this.inventoryRowSize * row;
			return clamp(row * itemLen + indexRaw, min, min + itemLen - 1);
		} else {
			return clamp(indexRaw, 0, itemLen - 1);
		}

	}
	getStyle(index: number) {
		if (this.diff.has(index)) {
			return { transform: 'scale(2, 0.5)' };
		}
		if (this.drag && !(this.canDrop && this.shouldDrop(this.drag.initialY, this.touchZero.y))) {
			let dropIndex = -1;
			const now = Date.now();

			// getIndex could be expensive function because there can be 50+ calls per image rendering
			// implementing short live caching should fix it and it won't be noticeable to user

			if (this.lastIndex && this.lastIndex.date + 100 > now) {
				dropIndex = this.lastIndex.index;
			} else {
				dropIndex = this.getIndex();
				this.lastIndex = {
					date: now,
					index: dropIndex,
				};
			}
		if (index === dropIndex) {
				return {
					'box-shadow': '0px 0px 2px 2px rgba(255, 255, 0, 0.25)',
					'background-color': 'rgba(255, 255, 255, 1)',
					'border-radius': '5px'
				};
			}
		}

		return {};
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
			if (this.drag) {
				this.stopDrag(index);
			} else if (!this.items[index]) {
				if (this.lastSend + delay > now)
					return;
				this.lastSend = now;
				const storable = this.game.player && (getItemFromHoldable(getPonyHoldType(this.game.player)) || getBattleSaddleInvItem(getPonyGunType(this.game.player)));
				if (storable) {
					this.game.send(s => s.inventoryItemUse(index));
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
	shouldDrop(y1: number, y2: number) {
		if (this.isInTrash) {
			return true;
		}
		if (this.fullInventory) {
			const { top } = this.fullInventory.nativeElement.getBoundingClientRect();
			return y2 < top;
		}

		return  Math.abs(y1 - y2) > this.dropDistance;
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
	get fullInventoryContainer() {
		if (this.fullInventory) {
			const container = this.fullInventory.nativeElement.children[1];
			return container;
		}
		return undefined;
	}

	get isInTrash() {
		if (this.drag && this.trashIconScroller && this.trashIconScroller.nativeElement) {
			const div = this.trashIconScroller.nativeElement;
			const rect = div.getBoundingClientRect();
			const a = this.drag.lastPos.x > rect.left;
			const b = this.drag.lastPos.x < rect.right;
			const c = this.drag.lastPos.y > rect.top;
			const d = this.drag.lastPos.y < rect.bottom;
			return a && b && c && d;
		}
		return false;
	}
	get rowStyle() {
		return this.showFullInventoryAnimation ? { bottom: '50px' } : { bottom: `-${this.rowHeight}px` };
	}
	get removeStyle() {
		return this.isInTrash ? {
			'background-color': 'red',
			color: 'black',
		} : {};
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
	get canDrop() {
		return canPickup(this.settings) || this.isInTrash;
	}
	get hotbarItems() {
		return this.inventory.items.slice(0, INVENTORY_ROW_SIZE);
	}
	get items () {
		return this.inventory.items;
	}
	get mobile() {
		return isMobile;
	}

	get showFullInventory() {
		return this.game.uiState.fullInvOpen;
	}
	set showFullInventory(value: boolean) {
		this.game.uiState.fullInvOpen = value;
	}
}
