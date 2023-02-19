import { OnInit, OnDestroy } from '@angular/core';
import { NMMEvent } from '../../common/adminInterfaces';
import { AdminModel, EventTypes } from '../services/adminModel';
import { BaseTable, BaseTableState } from './base-table';
import { faClock, faTrash, faComments, faSync, faBell } from '../../client/icons';
import { fromNow } from '../../common/utils';

type BaseTableStateDesc = {
	[key in EventTypes]?: BaseTableState;
};

let state: BaseTableStateDesc = {};

export class BaseEventTable extends BaseTable<NMMEvent> implements OnInit, OnDestroy {
	readonly bellIcon = faBell;
	readonly clockIcon = faClock;
	readonly trashIcon = faTrash;
	readonly commentsIcon = faComments;
	readonly syncIcon = faSync;
	constructor(private eventType: EventTypes, public model: AdminModel) {
		super();
	}
	get status() {
		return this.model.state.status;
	}
	get notifications() {
		return this.model.getNotifications(this.eventType);
	}
	set notifications(value: boolean) {
		this.model.setNotification(this.eventType, value);
	}
	ngOnInit() {
		this.model.updated = () => this.updateItems();
		this.setState(state[this.eventType]);
		this.updateItems();
	}
	ngOnDestroy() {
		this.model.updated = () => { };
	}
	cleanupDeleted() {
		this.model.cleanupDeleteEvents(this.eventType);
	}
	removeEvents(olderThan: number) {
		this.model.removeEvents(this.eventType, olderThan);
	}
	eventCounts(olderThan: number) {
		const date = fromNow(-olderThan);
		return this.items.filter(e => e.updatedAt.getTime() < date.getTime()).length;
	}

	toggleNotifications() {
		this.model.toggleNotifications(this.eventType);
	}
	get items() {
		return this.model.getEvent(this.eventType).events;
	}
	protected onChange() {
		state[this.eventType] = this.getState();
	}
	protected updatePage() {
		super.updatePage();
	}
}
