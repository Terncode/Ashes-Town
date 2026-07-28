import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NMMEvent } from '../../../common/interfaces/dbInterfaces';
import { AdminModel } from '../../services/adminModel';

@Component({
	selector: 'admin-origin-details',
	templateUrl: 'admin-origin-details.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminOriginDetails implements OnInit, OnDestroy {
	events?: NMMEvent[];
	accounts: string[] = [];
	ip?: string;
	constructor(private route: ActivatedRoute, private model: AdminModel) {
	}
	get whoisHref() {
		return `http://whois.urih.com/record/${this.ip}/`;
	}
	get iplookupHref() {
		return `https://whatismyipaddress.com/ip/${this.ip}/`;
	}
	ngOnInit() {
		this.route.params.forEach(p => {
			this.ip = p['ip'];
			this.accounts = [];
			this.updateEvents();
			this.model.accountPromise.then(() => this.updateAccounts());
		});
		this.model.updated = () => this.updateEvents();
	}
	ngOnDestroy() {
		this.model.updated = () => { };
	}
	private updateAccounts() {
		const ip = this.ip;

		if (ip) {
			this.model.getAccountsByOrigin(ip).then(accounts => {
				if (this.ip === ip) {
					this.accounts = accounts || [];
				}
			});
		}
	}
	private updateEvents() {
		this.events = this.model.allEvents
			.filter(e => e.origin && e.origin.ip === this.ip)
			.slice(0, 20);
	}
}
