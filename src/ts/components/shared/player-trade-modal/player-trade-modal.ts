import { Component, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PonyTownGame } from '../../../client/game';
import { BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { CreateInventoryItem, DetailedTrade, IntractableInterfaceType, InventoryItem, InventoryItemFlags, ItemPointerSlot, PlayerTrade, PlayerTradeDeal, PlayerTradePrice, Point, UserTrades} from '../../../common/interfaces/interfaces';
import * as lang from '../../../client/localization/langTradeModal';
import { definedLocalization } from '../../../client/gameUtils';
import { faCheck, faTimes, faDoorOpen } from '../../../client/icons';
import { attachDebugMethod, hasFlag, pushUniq, removeItem, times } from '../../../common/utils';
import { addOneItemToInventory, cloneInventory, emptyInventory, getInventoryItemById } from '../../../common/inventory';
import { SECOND, TRADE_SLOTS } from '../../../common/constants';
import { calculateTradeHash, calculateTradesHash } from '../../../common/hash';
import { encodePlayerDeal } from '../../../common/encoders/userInteractable';
import { lSecondShort } from '../../../client/localization/langApp';
import { DedupedQueue } from '../../../common/utilClasses';

@Component({
	selector: 'player-trade-modal',
	styleUrls: ['player-trade-modal.scss'],
	templateUrl: 'player-trade-modal.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class PlayerTradeModal implements OnInit, OnDestroy {
	@ViewChild('inv', { static: true }) inv!: ElementRef<HTMLDivElement>;
	private readonly COOLDOWN = SECOND * 3;
	private readonly CHANGE_BLINK = SECOND * 0.75;
	private readonly UPDATE = SECOND * 0.5;
	readonly lang = lang;
	readonly moneyEmoji = '🍀';
	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	confirmIcon = faCheck;
	rejectIcon = faTimes;
	closeIcon = faDoorOpen;
	phantomInventory = emptyInventory();
	inventoryCopy = emptyInventory();
	changes = new Map<number, NodeJS.Timeout>();
	selected?: DetailedTrade;
	error = '';
	tradeData: UserTrades = {
		receiver: {
			confirmed: false,
			items: times(TRADE_SLOTS, () => null),
			price: 0
		},
		sender: {
			confirmed: false,
			items: times(TRADE_SLOTS, () => null),
			price: 0,
		},
		name: '',
		pointers: [],
	};
	private sendQueue = new DedupedQueue<PlayerTradeDeal>((a, b) => a.type === b.type);
	private subscriptions: Subscription[] = [];
	private pointers: ItemPointerSlot[] = [];
	private queueTicker?: NodeJS.Timeout;
	offset = 1000;
	private lastUpdate = 0;

	constructor(private game: PonyTownGame, public modalService: BsModalService) {
		attachDebugMethod('playerTrade', this);
	 }
	ngOnInit() {
		this.tradeData = (this.modalService.config as ModalOptions<UserTrades>).initialState as UserTrades;

		this.subscriptions.push(this.game.onLeft.subscribe(() => this.close.emit()));
		this.subscriptions.push(this.game.onInterface.subscribe(data => {
			if (data && data.type === 'playerTrade') {
				this.addCoolDownIfNeeded(data.data.receiver);
				const diffs: number[] = [];
				for (let i = 0; i < data.data.receiver.items.length; i++) {
					const c1 = data.data.receiver.items[i];
					const c2 = this.tradeData.receiver.items[i];
					if (!!c1 && !!c2) {
						if (c1.id !== c2.id || c1.damage !== c2.damage || c1.quantity !== c2.quantity) {
							diffs.push(i);
						}
					} else if (!!c1 !== !!c2) {
						diffs.push(i);
					}
				}
				if (this.tradeData.receiver.price !== data.data.receiver.price) {
					diffs.push(-1);
				}
				for (const diff of diffs) {
					const change = this.changes.get(diff);
					if (change) {
						clearTimeout(change);
					}
					this.changes.set(diff, setTimeout(() => {
						this.changes.delete(diff);
					}, this.CHANGE_BLINK));
				}

				const constOutgoingPointers = this.sendQueue.ref.some(e => e.type === 'inventory');
				if (!constOutgoingPointers) {
					this.parsePointers(data.data.pointers);
				}

				this.tradeData = data.data;
				if (!this.tradeData.invalid) {
					if (!this.canAddToInv()) {
						this.tradeData.invalid = true;
						this.tradeData.message = this.getLang(this.lang.lNotEnoughInventorySpace);
					}
				}
			}
		}));
		this.subscriptions.push(this.game.onInventoryUpdate.subscribe(() => {
			const pointerLen = this.pointers.length;
			for (let i = 0; i < this.game.__inventory.items.length; i++) {
				if (!this.game.__inventory.items[i]) {
					this.invalidatePointersAtIndex(i);
				} else {
					if (!this.inventoryCopy.items[i]) {
						this.invalidatePointersAtIndex(i);
					} else {
						const inRef = this.game.__inventory.items[i]!;
						const inCop = this.inventoryCopy.items[i]!;
						if (!(inRef.id === inCop.id && inRef.quantity === inCop.quantity && inRef.damage === inCop.damage)) {
							this.invalidatePointersAtIndex(i);
						}
					}
				}
			}

			this.phantomInventory = cloneInventory(this.game.__inventory);
			this.inventoryCopy = cloneInventory(this.game.__inventory);

			const items: (InventoryItem | null)[] = this.tradeData.sender.items = times(TRADE_SLOTS, () => null);
			const inv = this.sendQueue.ref.find(e => e.type === 'inventory');
			if (inv) {
				this.sendQueue.remove(inv);
			}
			for (const { index, selfIndex, count } of this.pointers) {
				if (this.phantomInventory.items[index]) {
					if (items[selfIndex]) {
					items[selfIndex]!.quantity += count;
					} else {
						items[selfIndex] = getInventoryItemById(this.phantomInventory.items[index]!.id)!(count, this.phantomInventory.items[index]!.damage);
					}
					this.phantomInventory.items[index]!.quantity -= count;
					if (this.phantomInventory.items[index]!.quantity <= 0) {
						this.phantomInventory.items[index] = null;
					}
				}
			}
			if (pointerLen !== this.pointers.length) {
				this.updatePointers();
			}
		}));

		this.game.onToggleBars.next({relative: false, number: 1});
		document.body.classList.add('user-trade-modal-opened');
		this.phantomInventory = cloneInventory(this.game.__inventory);
		this.inventoryCopy = cloneInventory(this.game.__inventory);
		// not using timeout here causes some event ordering issues on mobile devices, and the modal stucks being open
		// in case it still happens on some devices (unlikely), would make sense to increse the delay
		setTimeout(() => this.notify.emit(), 250);
		this.queueTicker = setInterval(this.tick, this.UPDATE);
	}
	ngOnDestroy(): void {
		for (const sub of this.subscriptions) {
			sub.unsubscribe();
		}
		if (this.queueTicker) {
			clearTimeout(this.queueTicker);
		}
		this.changes.forEach(value => clearTimeout(value));
	}
	private parsePointers(pointers: ItemPointerSlot[]) {
		this.phantomInventory = cloneInventory(this.game.__inventory);
		this.inventoryCopy = cloneInventory(this.game.__inventory);
		this.pointers = [];

		const inv = this.phantomInventory;
		const items: (InventoryItem | null)[] = times(TRADE_SLOTS, () => null);
		for (const { index, selfIndex, count } of pointers) {
			if (inv.items[index]) {
				if (items[selfIndex]) {
					items[selfIndex]!.quantity += count;
				} else {
					items[selfIndex] = getInventoryItemById(inv.items[index]!.id)!(count, inv.items[index]!.damage);
				}

				this.phantomInventory.items[index]!.quantity -= count;
				if (this.phantomInventory.items[index]!.quantity <= 0) {
					this.phantomInventory.items[index] = null;
				}
			} else {
				throw new Error('Invalid inventory pointer');
			}
		}
		while (items.length < TRADE_SLOTS) {
			items.push(null);
		}
		this.pointers = pointers;
	}
	addCoolDownIfNeeded(playerTrade: PlayerTrade) {
		if (calculateTradeHash(this.tradeData.receiver, true) !== calculateTradeHash(playerTrade, true)) {
			this.lastUpdate = Date.now();
		}
	}
	tick = () => {
		const item = this.sendQueue.pop();
		if (item) {
			this.sendInteract(item);
		}
	};
	private invalidatePointersAtIndex(index: number) {
		const invalidPointer = this.pointers.filter(p => p.index === index);
		for (const pointer of invalidPointer) {
			removeItem(this.pointers, pointer);
		}
	}

	canAddToInv() {
		const invClone = cloneInventory(this.phantomInventory);
		for (const item of this.tradeData.receiver.items) {
			if (item) {
				const newItem = getInventoryItemById(item.id)!(item.quantity, item.damage);
				while (newItem.quantity) {
					const res = addOneItemToInventory(newItem, invClone, invClone.items.length);
					if (!res) {
						return false;
					}
				}
			}
		}
		return true;
	}
	sendInteract(deal: PlayerTradeDeal) {
		this.game.send(s => s.interactInterface(IntractableInterfaceType.PlayerTrade, 0, 0, encodePlayerDeal(deal)));
	}

	get money() {
		return this.game.__money;
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
	get inventory() {
		return this.phantomInventory.items;
	}
	get sendPrice() {
		return this.tradeData.sender.price;
	}
	set sendPrice(value: number) {
		this.tradeData.sender.price = value;
		const payload: PlayerTradePrice = {
			type: 'price',
			value: value
		};

		this.sendQueue.push(payload);
	}
	get tradeText() {
		return this.tradeData.name ?  this.getLang(lang.lTradeWith).replace('$NAME', this.tradeData.name) : this.getLang(lang.lTradeWithBadName);
	}
	confirm() {
		if (!this.canConfirm)
			return;
		const hash = calculateTradesHash(this.tradeData.receiver, this.tradeData.sender);
		this.sendInteract({ type: 'confirm', value: true, hash });
	}
	reject() {
		this.sendInteract({ type: 'confirm', value: false });
	}
	closeFn() {
		this.sendQueue.clear();
		this.sendInteract({ type: 'cancel' });
	}
	updatePointers() {
		this.sendQueue.push({
			type:'inventory',
			value: this.pointers,
		});
	}
	getConfirmationClass(value: boolean) {
		return value ? 'confirmed' : 'pending';
	}
	get confirmationText() {
		return this.tradeData.receiver.confirmed ? '' : this.getLang(lang.lAwaitingConfirmation);
	}
	get selfMessageText() {
		return this.tradeData.sender.confirmed ? '' : this.getLang(lang.lConfirmationRequired);
	}

	useItem(i: number, count?: number) {
		if (this.sendQueue.length) return;
		const item = this.inventory[i];
		let invDes: CreateInventoryItem | undefined = undefined;
		if (item) {
			invDes = getInventoryItemById(item.id)!;
			if (invDes && hasFlag(invDes.flags, InventoryItemFlags.ForbidSelling)) {
				return;
			}
		}

		if (i >= this.offset) {
			const actualIndex = i - this.offset;
			const pointers = this.pointers.filter(a => a.selfIndex === actualIndex).reverse();
			const pointer = pointers[0];
			if (pointer) {
				if (count === undefined) {
					count = pointer.count;
				}
				pointer.count -= count;
				if (pointer.count <= 0) {
					removeItem(this.pointers, pointer);
				}
				const selfItem = this.tradeData.sender.items[pointer.selfIndex]!;
				this.tradeData.sender.items[pointer.selfIndex]!.quantity -= count;
				if (this.inventory[pointer.index]) {
					this.inventory[pointer.index]!.quantity += count;
				} else if (invDes) {
					this.inventory[pointer.index] = invDes!(count, selfItem.damage);
				}
				if (this.tradeData.sender.items[pointer.selfIndex]!.quantity <= 0) {
					this.tradeData.sender.items[pointer.selfIndex] = null;
				}
				this.updatePointers();
			}
		} else {
			if (item) {
				const found = this.tradeData.sender.items.find(slot => slot && slot.id === item.id && !slot.damage &&
					getInventoryItemById(item.id)!.maxQuantity! > slot.quantity);
				let index = -1;
				if (found) {
					index = this.tradeData.sender.items.indexOf(found);
				}
				if (index === -1) {
					index = this.tradeData.sender.items.indexOf(null);
				}
				if (index !== -1) {
					const itemDes = getInventoryItemById(item.id)!;
					const maxQuantity = itemDes.maxQuantity!;
					let c = 1;
					if (count === undefined) {
						c = item.quantity;
					} else {
						c = count;
					}
					if (found) {
						const sum = found.quantity + c;
						if (maxQuantity < sum) {
							c = maxQuantity - found.quantity;
						}
					}

					const pointer = this.pointers.find(p => p.selfIndex === index && p.index === i) || {selfIndex: index, index: i, count: 0 };
					item.quantity -= c;
					pointer.count += c;
					pushUniq(this.pointers, pointer);
					this.updatePointers();
					if (found) {
						found.quantity += c;
					} else {
						this.tradeData.sender.items[index] = itemDes(c, item.damage);
					}
					if (item.quantity === 0) {
						this.inventory[i] = null;
					}
				}
			}
		}
	}
	invChangeClass(number: number) {
		return this.changes.get(number) ? 'change' : '';
	}
	unavailable(item: InventoryItem | null) {
		if (!item) return false;
		const itemDes = getInventoryItemById(item.id)!;
		return !itemDes || hasFlag(itemDes.flags, InventoryItemFlags.ForbidSelling);
	}

	get valid() {
		return !(this.tradeData.invalid || this.isHot);
	}

	get confirmClass() {
		return this.valid ? 'text-success' : 'text-danger unavailable';
	}

	get isHot() {
		return Date.now() - this.lastUpdate < this.COOLDOWN;
	}
	get coolDownTime() {
		if (this.tradeData.invalid)
			return '';
		const time = Date.now() - this.lastUpdate;
		if (time > this.COOLDOWN) {
			return '';
		}
		return `(${Math.round((this.COOLDOWN - time) / 1000)}${this.getLang(lSecondShort)})`;
	}

	get showAlter() {
		return this.tradeData.message ? '' : 'display-none';
	}

	get canConfirm() {
		return !(this.tradeData.invalid || this.sendQueue.length || this.isHot);
	}

	scrollTouch(slide: Point) {
		const multiply = 1;
		const inv = this.inv.nativeElement;
		if (inv) {
			inv.scrollLeft += slide.x * multiply;
		}
	}
}
