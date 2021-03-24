import { Component, OnInit, ElementRef, ViewChild, OnDestroy } from '@angular/core';
import { faHome } from '../../../client/icons';
import { inventoryItems } from '../../../common/inventory';
import { getItemButton } from '../../../client/buttonActions';
import { CreateInventoryItem, InventoryItem } from '../../../common/interfaces';
import { loadAndInitSpriteSheets } from '../../../client/spriteUtils';
import { actionButtons } from '../../../client/game';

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
})
export class ToolsInventory implements OnInit, OnDestroy {
	readonly homeIcon = faHome;
	readonly inventoryItems: Item[] = [];
	private frame: NodeJS.Timeout | undefined;
	ready = false;
	@ViewChild('canvas', { static: true }) canvas!: ElementRef;
	constructor() {
		inventoryItems.forEach(createInventoryItem => {
			const item: Item = {
				quantity: createInventoryItem.maxQuantity!,
				icon: createInventoryItem.icon,
				id: createInventoryItem.id
			};
			if (createInventoryItem.maxDurability) {
				item.damage = createInventoryItem.maxDurability;
				item.maxDurability = createInventoryItem.maxDurability;
			}
			this.inventoryItems.push(item);
		});
	}
	ngOnDestroy(): void {
		if (this.frame) {
			clearTimeout(this.frame);
		}
	}
	ngOnInit() {
		loadAndInitSpriteSheets().then(() => {
				this.ready = true;
				setTimeout(() => {
					actionButtons.forEach((a) => {
						a.draw();
					});
				}, 1);
		});
		this.frame = setInterval(this.animateDamage, 10);
	}

	animateDamage = () => {
		const items = this.inventoryItems.filter(e => e.maxDurability);
		for (const item of items) {
			const calculated = Math.round(item.damage! - (item.maxDurability! / 100));
			item.damage = calculated > 0 ? calculated : item.maxDurability!;
		}
	}

	getItemButton(inventoryItem?: InventoryItem) {
		return getItemButton(inventoryItem);
	}
}
