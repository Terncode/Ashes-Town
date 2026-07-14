import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { Entity } from '../../../../../common/interfaces/interfaces';
import { trigger } from '../../../../../common/entities/definitions/triggers';
import { stableDoor } from '../../../../../common/entities';

@Component({
	selector: 'edit-special',
	styleUrls: ['edit-special.scss'],
	templateUrl: 'edit-special.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class EditSpecial {
	@Input() entity?: Entity;

	get isTrigger() {
		return this.entity?.type === trigger.type;
	}

	get isStableDoor() {
		return this.entity?.type === stableDoor.type;
	}
}
