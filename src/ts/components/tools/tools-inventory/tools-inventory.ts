import { Component, OnInit, ElementRef, ViewChild, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { faHome } from '../../../client/icons';
import { getInventoryItemById, inventoryItems } from '../../../common/inventory';
import { getItemButton } from '../../../client/buttonActions';
import { CreateInventoryItem, InventoryItem } from '../../../common/interfaces/interfaces';
import { shuffle, times } from '../../../common/utils';
import { ReleaseMove } from '../../shared/inventory-item-slot/inventory-item-slot';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';

interface Item {
	id: string;
	quantity: number;
	icon: CreateInventoryItem['icon'];
	damage?: number;
	maxDurability?: number;
}

@Component({
	selector: 'tools-inventory',
	styleUrls: ['tools-inventory.scss'],
	templateUrl: 'tools-inventory.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ToolsInventory implements OnInit, OnDestroy {
	readonly homeIcon = faHome;
	readonly inventoryItems: (Item | undefined)[] = [];
	private frame: NodeJS.Timeout | undefined;
	hideName = true;
	ready = false;
	@ViewChild('canvas', { static: true }) canvas!: ElementRef;
	constructor() {
		inventoryItems.forEach(createInventoryItem => {
			this.inventoryItems.push(this.createSpecialItem(createInventoryItem, createInventoryItem.maxQuantity!));
		});
		times(32, () => this.inventoryItems.push(undefined));

		for (const item of [...this.inventoryItems].sort(() => Math.random() > 0.5 ? 1 : -1)) {
			if (item && item.quantity === 64) {
				const createInventoryItem = getInventoryItemById(item.id)!;

				for (const count of [64, 32, 16, 8, 4, 2, 1]) {
					this.inventoryItems.push(this.createSpecialItem(createInventoryItem, count));
				}
				break;
			}
		}
	}
	ngOnDestroy(): void {
		if (this.frame) {
			clearTimeout(this.frame);
		}
	}
	ngOnInit() {
		loadAndInitSpriteSheets().then(() => {
				this.ready = true;
		});
		this.frame = setInterval(this.animateDamage, 100);
	}

	animateDamage = () => {
		const items = this.inventoryItems.filter(e => e && e.maxDurability) as Item[];
		for (const item of items) {
			const calculated = Math.round(item.damage! - (item.maxDurability! / 100));
			item.damage = calculated > 0 ? calculated : item.maxDurability!;
		}
	}
	private isOverStack(item: Item | InventoryItem | undefined, count: number) {
		if (item) {
			return count > getInventoryItemById(item.id)!.maxQuantity!;
		}
		return false;
	}

	onMove(releaseMove: ReleaseMove) {
		if (releaseMove.to) {
			if (this.isOverStack(releaseMove.from.item, releaseMove.from.count)) return;
			if (this.isOverStack(releaseMove.to.item, releaseMove.to.count)) return;


			const createInventoryItem = getInventoryItemById(this.inventoryItems[releaseMove.from.index]!.id)!;
			this.inventoryItems[releaseMove.from.index]!.quantity = releaseMove.from.count;
			this.inventoryItems[releaseMove.to.index] = this.createSpecialItem(createInventoryItem, releaseMove.to.count);

			if (this.inventoryItems[releaseMove.from.index]?.quantity === 0) {
				this.inventoryItems[releaseMove.from.index] = undefined;
			}
			if (this.inventoryItems[releaseMove.to.index]?.quantity === 0) {
				this.inventoryItems[releaseMove.to.index] = undefined;
			}
		}
	}
	itemUse(item: Item) {
		console.log('use', item);
	}

	getItemButton(inventoryItem?: InventoryItem) {
		return getItemButton(inventoryItem);
	}
	shuffle() {
		shuffle(this.inventoryItems);
	}
	selectiveUse(any: any) {
		console.log(any);
	}

	private createSpecialItem(createInventoryItem: CreateInventoryItem, quantity: number): Item {
		const item: Item = {
			quantity,
			icon: createInventoryItem.icon,
			id: createInventoryItem.id
		};
		if (createInventoryItem.maxDurability) {
			item.damage = createInventoryItem.maxDurability;
			item.maxDurability = createInventoryItem.maxDurability;
		}
		return item;
	}
}
