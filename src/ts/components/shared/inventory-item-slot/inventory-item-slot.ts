import { Component, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { SECOND } from '../../../common/constants';
import { InventoryItem, Point } from '../../../common/interfaces/interfaces';
import { getInventoryItemById } from '../../../common/inventory';
import { distance, distanceXY, getXandYFromDegrees, point, pushUniq, removeItem } from '../../../common/utils';

interface TouchMenu {
	tooltip: Point;
	options: TouchOption[];
}
interface TouchOption {
	text: string;
	style: {
		top: string;
		left: string;
	};
}


interface PointTouch extends Point {
	touch: boolean;
	hoverItem: InventoryItem;
}
const refs: InventoryItemSlot[] = [];
let loaded = 0;
let activeHover: InventoryItemSlot | undefined;
let lastHighlight: InventoryItemSlot | undefined;
let clearHighLight = true;
const hoverOffsets = {
	mouse: {
		x: 0,
		y: -32,
	},
	touch: {
		x: 0,
		y: -48,
	}
};

enum Action {
	None,
	Use,
	TakeAll,
	TakeOne,
	TakeHalf,
}


export interface ReleaseMove {
	from: ItemLocationPlusCount;
	to?: ItemLocationPlusCount;
}
interface ItemLocation {
	index: number;
	item?: InventoryItem;
}
interface ItemLocationPlusCount extends ItemLocation {
	count: number;
}

@Component({
	selector: 'inventory-item-slot',
	templateUrl: 'inventory-item-slot.pug',
	styleUrls: ['inventory-item-slot.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})

// TODO: add adding animation!
export class InventoryItemSlot implements OnInit, OnDestroy  {
	//private readonly SECOND_ACTION= SECOND;
	private readonly cancelDistance = 10;
	@Input() item?: InventoryItem;
	@Input() index = -1;
	@Input() advancedTooltip = false;
	@Input() canMove = true;
	@Output() released = new EventEmitter<ReleaseMove>();
	@Output() use = new EventEmitter();
	@Output() canceledMove = new EventEmitter<Point>();
	@Input() selectiveUse = false;
	@Output() onSelectiveUse = new EventEmitter<number>();
	@ViewChild('ref', { static: true }) ref!: ElementRef<HTMLDivElement>;
	private action = Action.None;
	@ViewChild('mobileControl', { static: true }) mobileControl!: ElementRef<HTMLDivElement>;
	hidden = false;

	touchMenu?: TouchMenu;
	hovering?: PointTouch;
	firstClick?: Point;

	private canceledHold?: Point;
	hold?: {
		timeout: NodeJS.Timeout,
		x: number,
		y: number,
		style: {
			top: string,
			left: string,
		}
	};
	private holdDelay =  SECOND;

	//getXandYFromDegrees


	ngOnInit(): void {
		pushUniq(refs, this);
		loaded++;
		handleObservers();
	}
	ngOnDestroy(): void {
		removeItem(refs, this);
		this.releaseHover();
		loaded--;
		handleObservers();
	}
	clearHoldTimeout() {
		if (this.hold) {
			clearTimeout(this.hold.timeout);
			this.hold = undefined;
		}
	}

	releaseHover(): boolean {
		if (this.canceledHold) {
			this.canceledHold = undefined;
			this.action = Action.None;
			return false;
		}
		if (this.touchMenu) { // on cancel
			this.action = Action.None;
			this.clearHoldTimeout();
			this.touchMenu = undefined;
			return false;
		}

		if (this.action === Action.Use) {
			this.action = Action.None;
			this.use.emit();
			this.clearHoldTimeout();
			return false;
		}
		this.hidden = false;
		this.touchMenu = undefined;

		if (activeHover === this) {
			const quantity = [0, this.hovering!.hoverItem.quantity];
			if (this.item) {
				this.item.quantity += this.hovering!.hoverItem.quantity;
			} else {
				this.item = this.hovering!.hoverItem;
			}
			if (lastHighlight) {
				if (lastHighlight.index === this.itemLocation.index) {
					this.hovering = undefined;
					activeHover = undefined;
					return false;
				}
				if (lastHighlight.item && (typeof lastHighlight.item.damage === 'number' || lastHighlight.item.id !== this.hovering!.hoverItem.id) ) {
					this.hovering = undefined;
					activeHover = undefined;
					return false;
				}
			}
			if (lastHighlight) {
				quantity[0] = this.item ? this.item.quantity - quantity[1] : 0;
				if (lastHighlight.item) {
					quantity[1] += lastHighlight.item.quantity;
				}
			}
			const releaseMove: ReleaseMove = {
				from: {
					...this.itemLocation,
					count: quantity[0],
				},
			};
			if (lastHighlight) {
				releaseMove.to = {
					...lastHighlight.itemLocation,
					count: quantity[1],
				};
			}
			this.released.emit(releaseMove);
			this.hovering = undefined;
			activeHover = undefined;
		}
		this.highlight(false);
		return false;
	}

	private isInElement(x: number, y: number, element: HTMLDivElement) {
		const { left, top, width, height } = element.getBoundingClientRect();
		return (left + width) > x && (top + height) > y && left < x && top < y;
	}

	onMove(x: number, y: number, touch: boolean, index: number, length: number): boolean {
		if (this.canceledHold) {
			const xOffset = this.canceledHold.x - x;
			const yOffset = this.canceledHold.y - y;
			this.canceledHold.x = x;
			this.canceledHold.y = y;
			this.canceledMove.emit(point(xOffset, yOffset));
			return true;
		}
		if (!this.touchMenu && this.hold) {
			const dist = distanceXY(this.hold.x, this.hold.y, x, y);
			if (dist > this.cancelDistance) {
				this.clearHoldTimeout();
				this.canceledHold = point(x, y);
				return true;
			}
		}
		if (!this.touchMenu && !touch && this.action === Action.Use && this.firstClick && distance(point(x, y), this.firstClick) > 10) {
			this.startHover(x, y, false, Action.TakeAll);
			this.action = Action.None;
			return false;
		}

		if (touch && this.touchMenu) {
			this.touchMenu.tooltip.x = x;
			this.touchMenu.tooltip.y = y - 45;
			let define = false;
			const className = 'inv-touch-hovering';
			let selected = false;
			for (let i = 0; i < this.mobileControl.nativeElement.children.length; i++) {
				const child = this.mobileControl.nativeElement.children[i] as HTMLDivElement;
				if (this.isInElement(x, y, this.mobileControl.nativeElement.children[i] as HTMLDivElement)) {
					const a = this.action;
					if (!selected) {
						child.classList.add(className);
					} else {
						child.classList.remove(className);
					}

					switch (i) {
						case 0:
							this.action = Action.TakeAll;
							selected = true;
							break;
						case 1:
							this.action = Action.TakeHalf;
							selected = true;
							break;
						case 2:
							this.action = Action.TakeOne;
							selected = true;
							break;
					}
					if (a !== this.action) {
						define = true;
					}
				} else {
					child.classList.remove(className);
				}
			}
			if (!selected) {
				this.clearHoldTimeout();
				this.action = Action.None;
			}

			if (define) {
				this.clearHoldTimeout();
				requestAnimationFrame(() => {
					this.definedLongClick(x, y, () => {
						this.touchMenu = undefined;
						if (this.action === Action.Use) {
							this.releaseHover();
							return;
						}

						this.startHover(x, y, true, this.action);
					});
				});
			}
			return true;
		}

		if (index === 0) {
			clearHighLight = true;
		}
		if (this.isInElement(x, y, this.ref.nativeElement)) {
			this.highlight(true);
			clearHighLight = false;
		} else {
			this.highlight(false);
		}

		if (index === length - 1 && clearHighLight) {
			lastHighlight = undefined;
		}

		if (this.hovering) {
			this.hovering.x = touch ? x + hoverOffsets.touch.x : x + hoverOffsets.mouse.x;
			this.hovering.y = touch ? y + hoverOffsets.touch.y : y + hoverOffsets.mouse.y;
		}
		return false;
	}

	private startHover(x: number, y: number, touch: boolean, action: Action) {
		if (!this.canMove && !this.selectiveUse) {
			return;
		}
		if (activeHover) {
			activeHover.releaseHover();
		}

		x = touch ? x + hoverOffsets.touch.x : x + hoverOffsets.mouse.x;
		y = touch ? y + hoverOffsets.touch.y : y + hoverOffsets.mouse.y;
		const thatItem = this.item!;
		const item = getInventoryItemById(thatItem.id)!;
		let quantity = [0, thatItem.quantity];

		if (this.selectiveUse && !touch) {
			if (action === Action.TakeHalf) {
				action = Action.TakeOne;
			} else if (action === Action.TakeOne) {
				action = Action.TakeHalf;
			}
		}

		if (thatItem.quantity > 1 && !thatItem.damage && action === Action.TakeHalf) {
			quantity = this.split(thatItem.quantity);
		} else if (!thatItem.damage && action === Action.TakeOne) {
			if (thatItem.quantity > 1) {
				quantity = [thatItem.quantity - 1, 1];
				thatItem.quantity--;
			} else {
				quantity = [0, 1];
			}
		}
		if (this.selectiveUse) {
			const value = quantity[1];
			thatItem.quantity = quantity[0] + quantity[1];
			this.onSelectiveUse.emit(value);
			return;
		}

		this.hovering = {
			...point(x, y),
			touch,
			hoverItem: item(quantity[1], thatItem.damage),
		};
		if (quantity[0] === 0) {
			// cannot get rid of the item as mouse down stops working!
			// this.item = undefined;
			this.hidden = true;
		}
		thatItem.quantity = quantity[0];
		// eslint-disable-next-line @typescript-eslint/no-this-alias
		activeHover = this;
	}
	onTouchStart = (touchEvent: TouchEvent) => {
		touchEvent.preventDefault();
		if (activeHover)
			return;
		this.action = Action.Use;
		const x = touchEvent.touches[0].clientX;
		const y = touchEvent.touches[0].clientY;
		this.firstClick = point(x, y);

		if (!this.canMove && !this.selectiveUse)
			return;
		this.definedLongClick(x, y, () => {
			this.action = Action.None;
			if (activeHover)
				return;

			if (this.item?.quantity === 1) {
				this.startHover(x, y, true, Action.TakeOne);
				return;
			}
			this.touchMenu = this.getTouchMenuSettings(x, y);
		});
	};
	onMouseDown = (mouseEvent: MouseEvent) => {
		mouseEvent.preventDefault();
		if (activeHover) {
			return;
		}
		if (!this.item) {
			this.use.emit();
			return;
		}

		this.firstClick = point(mouseEvent.x, mouseEvent.y);
		const leftClick = mouseEvent.button === 0;
		const rightClick = mouseEvent.button === 2 ;
		const middleClick = mouseEvent.button === 1 ;
		this.clearHoldTimeout();
		if (this.action === Action.None) {
			if (leftClick) {
				this.action = Action.Use;
			} else {
				const { x, y } = mouseEvent;
				if ((mouseEvent.altKey && rightClick) || middleClick) {
					this.startHover(x, y, false, Action.TakeOne);
				} else {
					this.startHover(x, y, false, Action.TakeHalf);
				}
			}
		}
	};
	private definedLongClick(x: number, y: number, fn: () => void) {
		this.clearHoldTimeout();
		this.hold = {
			timeout: setTimeout(() => {
				this.clearHoldTimeout();
				fn();
			}, this.holdDelay),
			x,
			y,
			style: {
				top: `${y - 50}px`,
				left: `${x - 18}px`
			}
		};
	}

	private highlight(value: boolean) {
		if (value) {
			// eslint-disable-next-line @typescript-eslint/no-this-alias
			lastHighlight = this;
			this.ref.nativeElement.classList.add('item-slot-selected');
		} else {
			this.ref.nativeElement.classList.remove('item-slot-selected');
		}
	}
	private split(value: number) {
		const even = value % 2 === 0;
		const half = Math.floor(value * 0.5);
		if (even) {
			return [half, half];
		} else {
			return [half + 1, half];
		}
	}

	get invItemStyle() {
		if (this.hovering) {
			const yOffset = this.hovering.touch ? 20 : 0;
			return {
				position: 'fixed',
				left: `${this.hovering.x - 16}px`,
				top: `${this.hovering.y - yOffset}px`,
				'user-select': 'none',
				'pointer-events': 'none',
				'touch-action': 'none',
			};
		}
		return {};
	}
	get xOffset() {
		return this.hovering!.x;
	}
	get yOffset() {
		return this.hovering!.y;
	}
	get showTooltip() {
		return !activeHover && this.action === Action.None;
	}
	get itemLocation(): ItemLocation {
		return {
			index: this.index,
			item: this.item,
		};
	}

	getTouchMenuSettings(x: number, y: number): TouchMenu {
		const options: TouchOption[] = [];
		let degrees = 220;
		let radius = 60;
		const degreeMultiplayer = 50;
		const circleSize = 100;
		const tooltip = point(x, y);

		const shiftX = 25;
		if (window.innerWidth < x + shiftX) {
			x -= shiftX;
		} else if (0 < x - shiftX) {
			x += shiftX;
		}

		if (x > window.innerWidth - circleSize) {
			degrees -= 30;
			tooltip.x -= 80;
		} else if (x < circleSize) {
			degrees += 50;
			tooltip.x += 80;
		}


		if (y < circleSize) {
			degrees += 180;
			tooltip.y += 80;
		} else {
			tooltip.y -= 130;
		}


		const getNextStyle = (): TouchOption['style'] => {
			const point = getXandYFromDegrees(degrees, radius);
			degrees = (degrees + degreeMultiplayer) % 360;
			return {
				left: `${point.x + x - 32}px`,
				top: `${point.y + y - 32}px`
			};
		};

		if (this.item) {
			if (this.item.quantity <= 1) {
				getNextStyle();
			}

			options.push({
				text: `${this.item.quantity}+`,
				style: getNextStyle(),
			});
			if (this.item.quantity > 1) {
				options.push({
					text: `${this.split(this.item.quantity)[1]}+`,
					style: getNextStyle(),
				});
			}
			if (this.item.quantity > 2) {
				options.push({
					text: '+1',
					style: getNextStyle(),
				});
			}
		}
		return {
			tooltip,
			options
		};
	}
}
/*
	Adding event listeners on every single slots creates lag.
	We are creating event listener outside the components and then
	handling single event listener for all components
*/
const alwaysOnEvents: [type: keyof WindowEventMap, fn: (event: any) => void][] = [
	['mouseup', onMouseUp],
	['mousemove', mouseMove],
	['touchmove', touchMove],
	['touchend', onTouchEnd]
];
function onMouseUp() {
	forEachItemSlot(inventoryItemSlot => {
		return inventoryItemSlot.releaseHover();
	});
}
function onTouchEnd(event: TouchEvent) {
	if (!event.touches.length) {
		forEachItemSlot(inventoryItemSlot => {
			return inventoryItemSlot.releaseHover();
		});
	}
}

function mouseMove(event: MouseEvent) {
	const { x, y} =  event;
	forEachItemSlot((inventoryItemSlot, index, items) => {
		return inventoryItemSlot.onMove(x, y, false, index, items.length);
	});
}
function touchMove(event: TouchEvent) {
	const { clientX, clientY } =  event.touches[0];
	forEachItemSlot((inventoryItemSlot, index, items) => {
		return inventoryItemSlot.onMove(clientX, clientY, true, index, items.length);
	});
}
function forEachItemSlot(action: (item: InventoryItemSlot, index: number, items: InventoryItemSlot[]) => boolean) {
	for (let i = 0; i < refs.length; i++) {
		if (action(refs[i], i, refs)) {
			return;
		}
	}
}

function handleObservers() {
	if (loaded > 1) {
		return;
	}
	for (const [key, fn] of alwaysOnEvents) {
		window.removeEventListener(key, fn);
		if (loaded) {
			window.addEventListener(key, fn);
		}
	}
}

export function isHoveringInventorySlot() {
	return !!activeHover;
}
