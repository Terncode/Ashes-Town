import { AdminModel } from '../../../services/adminModel';
import { Component, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from '../../../../common/interfaces/interfaces';
import { debounce } from 'lodash';
import { DebugArray } from '../../../../common/utilClasses';

@Component({
	selector: 'admin-reports-perf-graphs',
	templateUrl: 'admin-reports-perf-graphs.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminReportsPerfGraphs implements OnDestroy {
	private sub?: Subscription;
	private actualSamples = 500;
	samples = this.actualSamples;
	private cr = (old?: DebugArray) => {
		const arr = new DebugArray(this.actualSamples, 0);
		if (old) {
			for (let i = 0; i < old.length; i++) {
				arr.push(old.index(i));
			}
		}
		return arr;
	};
	lastUpdateTime = this.cr();
	maxUpdateTime = this.cr();
	minUpdateTime = this.cr();
	avgUpdateTime = this.cr();
	clients = this.cr();
	movingEntities = this.cr();
	regionsCount = this.cr();
	mapsCount = this.cr();
	clientQueue = this.cr();
	controllersCount = this.cr();
	clientsWithAdds = this.cr();
	clientsWithUpdates = this.cr();
	clientsWithSays = this.cr();
	totalSays = this.cr();
	sent = this.cr();
	received = this.cr();
	sentPackets = this.cr();
	receivedPackets = this.cr();
	entities = this.cr();

	constructor(private model: AdminModel) {}
	enableDisable() {
		if (this.sub) {
			this.sub.unsubscribe();
			this.sub = undefined;
		} else {
			this.sub = this.model.eventPrefUpdate.subscribe(e => {
				this.lastUpdateTime.push(e.lastUpdateTime);
				this.maxUpdateTime.push(e.maxUpdateTime);
				this.minUpdateTime.push(e.minUpdateTime);
				this.avgUpdateTime.push(e.avgUpdateTime);
				this.clients.push(e.clients);
				this.movingEntities.push(e.movingEntities);
				this.regionsCount.push(e.regionsCount);
				this.mapsCount.push(e.mapsCount);
				this.clientQueue.push(e.clientQueue);
				this.controllersCount.push(e.controllersCount);
				this.clientsWithAdds.push(e.clientsWithAdds);
				this.clientsWithUpdates.push(e.clientsWithUpdates);
				this.clientsWithSays.push(e.clientsWithSays);
				this.totalSays.push(e.totalSays);
				this.sent.push(e.sent);
				this.received.push(e.received);
				this.sentPackets.push(e.sentPackets);
				this.receivedPackets.push(e.receivedPackets);
				this.entities.push(e.entities);
			});
		}
	}
	get btnText() {
		return this.sub ? 'Disable' : 'Enable';
	}
	get enabled() {
		return !!this.sub;
	}
	get samplesInput() {
		return this.samples.toString();
	}
	set samplesInput(value: string) {
		const int = parseInt(value, 10);
		if (isNaN(int)) {
			return;
		}
		if (int > 10 && int < 10000 ) {
			this.samples = int;
			this.updateArrays();
		}
	}
	private updateArrays = debounce(() => {
		this.actualSamples = this.samples;
		this.lastUpdateTime = this.cr(this.lastUpdateTime);
		this.maxUpdateTime = this.cr(this.maxUpdateTime);
		this.minUpdateTime = this.cr(this.minUpdateTime);
		this.avgUpdateTime = this.cr(this.avgUpdateTime);
		this.clients = this.cr(this.clients);
		this.movingEntities = this.cr(this.movingEntities);
		this.regionsCount = this.cr(this.regionsCount);
		this.mapsCount = this.cr(this.mapsCount);
		this.clientQueue = this.cr(this.clientQueue);
		this.controllersCount = this.cr(this.controllersCount);
		this.clientsWithAdds = this.cr(this.clientsWithAdds);
		this.clientsWithUpdates = this.cr(this.clientsWithUpdates);
		this.clientsWithSays = this.cr(this.clientsWithSays);
		this.totalSays = this.cr(this.totalSays);
		this.sent = this.cr(this.sent);
		this.received = this.cr(this.received);
		this.sentPackets = this.cr(this.sentPackets);
		this.receivedPackets = this.cr(this.receivedPackets);
		this.entities = this.cr(this.entities);
	}, 500);

	ngOnDestroy(): void {
		if (this.sub) {
			this.sub.unsubscribe();
		}
	}

}
