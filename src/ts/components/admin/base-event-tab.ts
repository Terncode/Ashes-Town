import { AdminModel, EventTypes } from '../services/adminModel';
import { BaseTable, BaseTableState } from './base-table';
import { faClock, faTrash, faComments, faSync, faBell } from '../../client/icons';
import { fromNow } from '../../common/utils';
import { OnDestroy, OnInit, Component, ChangeDetectionStrategy } from '@angular/core';
import { NMMEvent } from '../../common/interfaces/dbInterfaces';

type BaseTableStateDesc = {
	[key in EventTypes]?: BaseTableState;
};

let state: BaseTableStateDesc = {};

@Component({
	template: '',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export abstract class BaseEventTable extends BaseTable<NMMEvent> implements OnInit, OnDestroy {
	readonly bellIcon = faBell;
	readonly clockIcon = faClock;
	readonly trashIcon = faTrash;
	readonly commentsIcon = faComments;
	readonly syncIcon = faSync;
	private _eventType: EventTypes = 'events';
	constructor(public model: AdminModel) {
		super();
	}
	set eventType(eventType: EventTypes) {
		this._eventType = eventType;
	}

	get status() {
		return this.model.state.status;
	}
	get notifications() {
		return this.model.getNotifications(this._eventType);
	}
	set notifications(value: boolean) {
		this.model.setNotification(this._eventType, value);
	}
	ngOnInit() {
		this.model.updated = () => this.updateItems();
		this.setState(state[this._eventType]);
		this.updateItems();
	}
	ngOnDestroy() {
		this.model.updated = () => { };
	}
	cleanupDeleted() {
		this.model.cleanupDeleteEvents(this._eventType);
	}
	removeEvents(olderThan: number) {
		this.model.removeEvents(this._eventType, olderThan);
	}
	eventCounts(olderThan: number) {
		const date = fromNow(-olderThan);
		return this.items.filter(e => e.updatedAt.getTime() < date.getTime()).length;
	}

	toggleNotifications() {
		this.model.toggleNotifications(this._eventType);
	}
	get items() {
		return this.model.getEvent(this._eventType).events;
	}
	protected onChange() {
		state[this._eventType] = this.getState();
	}
	protected updatePage() {
		super.updatePage();
	}
}
