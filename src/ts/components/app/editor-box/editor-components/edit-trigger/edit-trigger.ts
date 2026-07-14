import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { Entity, ObjectData } from '../../../../../common/interfaces/interfaces';
import { PonyTownGame } from '../../../../../client/game';
import { SerializableTriggerData, TriggerGoto, TriggerType } from '../../../../../common/editorInterfaces';
import { rect } from '../../../../../common/rect';

function createTemplateTrigger() {
	return {
		type: 'trigger',
		data: {}
	};
}

@Component({
	selector: 'edit-trigger',
	styleUrls: ['edit-trigger.scss'],
	templateUrl: 'edit-trigger.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class EditTrigger {
	@Input() _trigger?: Entity;
	maps: string[] = [];
	triggerModes = [
		TriggerType.Goto,
		TriggerType.Teleport
	];

	_data?: ObjectData<Partial<SerializableTriggerData>> = createTemplateTrigger();
	constructor(private game: PonyTownGame) {}
	async updateValues() {
		if (this._trigger?.id) {
			this._data = await this.game.__socket?.server
				.getEditorEntityData(this._trigger?.id) || {
				type: 'trigger',
				data: {}
			};
			if (!this._data.data.bounds) {
				this._data.data.bounds = rect(0, 0, 10, 10);
			}
			this.maps = (await this.game.__socket?.server
				.acquireAdditionalInfo<{maps: string[]}>({ type: 'public-maps' }))?.maps || [];
		}
	}

	get trigger() {
		return this._trigger;
	}
	@Input() set trigger(entity: Entity | undefined) {
		this._trigger = entity;
		this.updateValues();
	}
	updateData() {
		if (this._trigger?.id) {
			this.game.__socket?.server.setEditorEntityData(this._trigger?.id, this._data as any);
			console.log(this._data);
		}
	}
	get type() {
		return this._data?.data.type || '';
	}
	set type(value: string) {
		this._data ||= createTemplateTrigger();
		this._data.data.type = value as any;
		this.updateData();
	}
	get map() {
		return (this._data?.data as TriggerGoto)?.map || '';
	}
	set map(value: string) {
		this._data ||= createTemplateTrigger();
		(this._data.data as TriggerGoto).map = value;
		this.updateData();
	}
	get x() {
		return this._data?.data.x || 0;
	}
	set x(value: number) {
		this._data ||= createTemplateTrigger();
		this._data.data.x  = value;
		this.updateData();
	}
	get y() {
		return this._data?.data.y || 0;
	}
	set y(value: number) {
		this._data ||= createTemplateTrigger();
		this._data.data.y = value;
		this.updateData();
	}
	get width() {
		return this._data?.data.bounds?.w || 1;
	}
	set width(value: number) {
		this._data ||= createTemplateTrigger();
		this._data.data.bounds ||= rect(0, 0, 10, 10);
		this._data.data.bounds.w = value;
		this.updateData();
	}
	get height() {
		return this._data?.data.bounds?.h || 1;
	}
	set height(value: number) {
		this._data ||= createTemplateTrigger();
		this._data.data.bounds ||= rect(0, 0, 10, 10);
		this._data.data.bounds.h = value;
		this.updateData();
	}
}
