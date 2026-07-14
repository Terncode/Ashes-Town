import { Component, Input, ViewChild, ElementRef, ChangeDetectionStrategy, Output, EventEmitter } from '@angular/core';
import { ButtonAction, LocaleIndex } from '../../../common/interfaces/interfaces';
import { PonyTownGame, actionButtons } from '../../../client/game';
import { drawAction } from '../../../client/buttonActions';
import { removeItem } from '../../../common/utils';
import { definedLocalization } from '../../../client/gameUtils';
import { useLocale } from '../../../common/localization';
@Component({
	selector: 'action-button',
	templateUrl: 'action-button.pug',
	styleUrls: ['action-button.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[class.empty]': '!editable && !action',
	},
	standalone: false,
})
export class ActionButton {
	@Input() action?: ButtonAction;
	@Input() editable = false;
	@Input() active = false;
	@Input() shadow = true;
	@Input() shortcut = '';
	@Input() damage = 0;
	@Input() maxDurability = 0;
	@Output() use = new EventEmitter<ButtonAction>();

	@ViewChild('canvas', { static: true }) canvas!: ElementRef;
	dirty = true;
	private state: any = {};
	constructor(private game: PonyTownGame) {
	}
	ngOnInit() {
		actionButtons.push(this);
	}
	ngOnDestroy() {
		removeItem(actionButtons, this);
	}
	ngOnChanges() {
		this.dirty = true;
	}
	click() {
		if (this.action) {
			this.use.emit(this.action);
		}
	}
	draw() {
		drawAction(this.canvas.nativeElement, this.action, this.state, this.game);
		this.dirty = false;
	}
	isRightClick(event: MouseEvent) {
		return event.button === 2;
	}
	get renderDamage() {
		return !!(this.damage && this.maxDurability);
	}
	get damagePercentage() {
		return (this.damage / this.maxDurability);
	}
	get damageStyle() {
		const percentage = this.damagePercentage;
		const r = Math.round(255 - percentage * 255);
		const g = Math.round(percentage * 255);

		return {
			width: `${Math.round(percentage * 100)}%`,
			backgroundColor: `rgb(${r}, ${g}, 64)`,
		};
	}
	getLang(index: LocaleIndex | string) {
		return useLocale(index, definedLocalization);
	}
}
