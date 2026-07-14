import { Component, EventEmitter, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { fromNow, pushUniq } from '../../../../common/utils';
import { AdminModel, EventTypes } from '../../../services/adminModel';
import { BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { includes } from 'lodash';
import { NMMEvent } from '../../../../common/interfaces/dbInterfaces';

interface Time {
	time: number;
	name: string;
}

@Component({
	selector: 'event-clear-modal',
	templateUrl: 'event-clear-modal.pug',
	styleUrls: ['event-clear-modal.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class EventClearModal implements OnInit {
	eventTypes: (EventTypes | 'all' )[] = ['all', 'events', 'Mod-Report', 'Mod-Other'];
	eventType = this.eventTypes[0];
	servers = ['all'];
	selectedServer = this.servers[0];
	clearing = false;
	clearTimes: Time[] = [
		{
			time: 1000 * 3,
			name: '3 seconds',
		},
		{
			time: 1000 * 60 * 60 * 24,
			name: '1 day',
		},
		{
			time: 1000 * 60 * 60 * 24 * 7,
			name: '7 days',
		},
		{
			time: 1000 * 60 * 60 * 24 * 30.5,
			name: '1 month',
		},
		{
			time: 1000 * 60 * 60 * 24 * 30.5 * 3,
			name: '3 months',
		},

	];
	selectedClearTime = this.clearTimes[0];
	events: NMMEvent[] = [];
	promisedEvents: Promise<void | undefined>[] = [];

	@Output() close = new EventEmitter();
	@Output() notify = new EventEmitter();
	constructor(private model: AdminModel, public modalService: BsModalService) {}
	ngOnInit() {
		for (let i = 0; i < this.model.events.length; i++) {
			const event = this.model.events[i];
			if (!event.deleted && event.server) {
				pushUniq(this.servers, event.server);
			}
		}
		setTimeout(() => this.notify.emit(), 250);

		const type = (this.modalService.config as ModalOptions<EventTypes>).initialState as EventTypes;
		if (includes(this.eventTypes, type)) {
			this.eventType = type;
		}
		this.updateEventFilter();
	}
	updateEventFilter() {
		if (this.clearing) {
			this.clearing = false;
		}

		this.events = [];
		const events = this.eventType === 'all' ? this.model.events : this.model.getEvent(this.eventType).events;
		for (let i = 0; i < events.length; i++) {
			const event = events[i];
			const date = fromNow(-this.selectedClearTime.time);

			if (event.updatedAt.getTime() > date.getTime()) {
				continue;
			}
			if (this.selectedServer !== 'all' && event.server !== this.selectedServer) {
				continue;
			}
			pushUniq(this.events, event);
		}
	}
	get count () {
		return this.events.length + this.promisedEvents.length;
	}
	get modalClass() {
		return this.clearing ?  'shake' : '';
	}
	async clear(instant = false) {
		if (instant) {
			while (this.events.length) {
				const event = this.events.shift()!;
				this.model.removeEvent(event._id);
			}
			return;
		}

		if (this.clearing) {
			this.clearing = false;
			this.updateEventFilter();
			return;
		}

		this.clearing = true;
		while (this.clearing && this.events.length) {
			const event = this.events.shift()!;
			try {
				await this.model.removeEvent(event._id);
			} catch (error) {
				console.error(error);
				this.clearing = false;
			}
		}
		this.clearing = false;
	}

}
