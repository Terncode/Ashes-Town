import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { InventoryItem as InvItem } from '../../../common/interfaces';
import { definedLocalization } from '../../../client/gameUtils';
import { getInventoryItemById } from '../../../common/inventory';

@Component({
	selector: 'inventory-item-tooltip',
	templateUrl: 'inventory-item-tooltip.pug',
	styleUrls: ['inventory-item-tooltip.scss'],
})
export class InventoryItemTooltip {
	@Input() item: InvItem = {} as any;
	@Input() advancedTooltip = DEVELOPMENT;
	@Input() fixed = false;
	@Input() x = 0;
	@Input() y = 0;
	@ViewChild('tooltip', { static: true }) tooltipDiv!: ElementRef<HTMLDivElement>;

	get xOffset() {
		const w  = window.innerWidth;
		const offset = 20;
		const safe = offset + (this.tooltipDiv.nativeElement.getBoundingClientRect().width + 5);
		const x = this.x || 0;
		if (x + safe > w ) {
			return -safe;
		} else {
			return offset;
		}
	}
	get yOffset() {
		return this.advancedTooltip ? 40 : 20;
	}
	get tooltipStyle() {
		const xOffset = this.fixed ? 0 : this.xOffset;
		const yOffset = this.fixed ? 0 : this.yOffset;

		return {
			left: `${this.x + xOffset}px`,
			top: `${this.y - yOffset}px`,
		};
	}
	get itemDef() {
		return getInventoryItemById(this.item.id)!;
	}
	get tooltipName() {
		return definedLocalization.get(this.itemDef!.displayedName!);
	}
	get tooltipId() {
		return this.item.id;
	}
	get additionalInfo() {
		if (this.item!.damage) {
			return `Durability: ${this.item!.damage} / ${this.itemDef!.maxDurability}`;
		}
		return '';
	}
}
