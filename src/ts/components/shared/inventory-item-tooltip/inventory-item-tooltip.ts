import { Component, ElementRef, Input, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { InventoryItem as InvItem } from '../../../common/interfaces/interfaces';
import { definedLocalization } from '../../../client/gameUtils';
import { getInventoryItemById } from '../../../common/inventory';

@Component({
	selector: 'inventory-item-tooltip',
	templateUrl: 'inventory-item-tooltip.pug',
	styleUrls: ['inventory-item-tooltip.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class InventoryItemTooltip {
	@Input() item: InvItem = {} as any;
	@Input() advancedTooltip = DEVELOPMENT;
	@Input() x = 0;
	@Input() y = 0;
	@ViewChild('tooltip', { static: true }) tooltipDiv!: ElementRef<HTMLDivElement>;

	get xOffset() {
		const w = window.innerWidth;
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
		const h = window.innerHeight;
		const offset = this.advancedTooltip ? 40 : 20;
		const height = this.tooltipDiv.nativeElement.getBoundingClientRect().height;
		const safe = offset + height;
		const y = this.y || 0;
		if (y + safe > h ) {
			return this.tooltipDiv.nativeElement.getBoundingClientRect().height;
		} else {
			return offset;
		}
	}
	get tooltipStyle() {
		const xOffset = this.xOffset;
		const yOffset = this.yOffset;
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
	get description() {
		const des = this.itemDef!.description;
		return des ? definedLocalization.get(des) : undefined;
	}
	get additionalInfo() {
		if (this.item!.damage) {
			return `Durability: ${this.item!.damage} / ${this.itemDef!.maxDurability}`;
		}
		return '';
	}
}
