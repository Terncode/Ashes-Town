import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { Entity, ObjectData } from '../../../../../common/interfaces/interfaces';
import { PonyTownGame } from '../../../../../client/game';
import {
	SerializableStableDoor
} from '../../../../../common/editorInterfaces';

function createTemplateDoor(): ObjectData<SerializableStableDoor> {
	return {
		type: 'stableDoor',
		data: {
			type: ''
		}
	};
}

@Component({
	selector: 'edit-stable-door',
	styleUrls: ['edit-stable-door.scss'],
	templateUrl: 'edit-stable-door.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class EditStableDoor {
	@Input() _door?: Entity;
	doorTypes: SerializableStableDoor['type'][] = [
		'',
		'medical',
		'security'
	];

	_data?: ObjectData<SerializableStableDoor> = createTemplateDoor();
	constructor(private game: PonyTownGame) {}
	async updateValues() {
		if (this._door?.id) {
			this._data = await this.game.__socket?.server
				.getEditorEntityData(this._door?.id) || {
				type: 'stableDoor',
				data: {
					type: ''
				}
			};
		}
	}

	get door() {
		return this._door;
	}
	@Input() set trigger(entity: Entity | undefined) {
		this._door = entity;
		this.updateValues();
	}
	updateData() {
		if (this._door?.id) {
			this.game.__socket?.server.setEditorEntityData(this._door?.id, this._data as any);
		}
	}
	get type() {
		return this._data?.data.type || '';
	}
	set type(value: string) {
		this._data ||= createTemplateDoor();
		this._data.data.type = value as any;
		this.updateData();
	}
}
