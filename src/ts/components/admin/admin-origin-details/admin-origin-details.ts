import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NMMEvent } from '../../../common/interfaces/dbInterfaces';
import { AdminModel } from '../../services/adminModel';

@Component({
	selector: 'admin-origin-details',
	templateUrl: 'admin-origin-details.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminOriginDetails implements OnInit {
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
			this.update();
		});
	}
	private update() {
		this.accounts = [];

		if (this.model.connected && this.ip) {
			this.model.getAccountsByOrigin(this.ip)
				.then(accounts => this.accounts = accounts || []);
			this.events = this.model.events
				.filter(e => e.origin && e.origin.ip === this.ip)
				.slice(0, 20);
		}
	}
}
