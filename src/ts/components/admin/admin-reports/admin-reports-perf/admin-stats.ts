import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { BsModalService } from 'ngx-bootstrap/modal';
import { customConfirm } from '../../../../client/popups/confirm';
import { saveAs } from '../../../../client/saveAs';
import { SECOND } from '../../../../common/constants';
import { AdminModel } from '../../../services/adminModel';

const frameTime = SECOND; //1000 / SERVER_FPS;

@Component({
	selector: 'admin-stats',
	templateUrl: 'admin-stats.pug',
	styleUrls: ['admin-stats.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminStats implements OnInit, OnDestroy {
	adminStatsEntries: [string, any][] = [];
	adminStatusEntries: [string, any][] = [];
	frame?: NodeJS.Timeout;
	constructor(private model: AdminModel, private modalService: BsModalService) {}

	async ngOnInit() {
    	this.frame = setInterval(this.update, frameTime);
    	this.update();
	}
	async ngOnDestroy() {
    	if (this.frame) {
    		clearInterval(this.frame);
    	}
	}

	private update = async () => {
    	if (this.model.connected) {
    		const obj = await this.model.getAdminStats();
    		if (obj) {
    			this.updateEntries(this.adminStatsEntries, Object.entries(obj.adminStats));
    			this.updateEntries(this.adminStatusEntries, Object.entries(obj.adminStatus));
    		}
    	}
	};
	private updateEntries(old: [string, any][], newObj: [string, any][]) {
    	for (const [key, value] of newObj) {
    		const obj = old.find(e => e[0] === key);
    		if (obj) {
    			if (obj[1] !== value) {
    				obj[1] = value;
    			}
    		} else {
    			old.push([key, value]);
    		}
    	}
	}

	download() {
    	const date = new Date().toLocaleString();
    	const data = `AdminStats export ${date}\n${this.adminStatsEntries.map(e => e.join(' : ')).join('\n')}`;
    	saveAs(new Blob([data], { type: 'text/plain;charset=utf-8' }), `adminStats-${date}.txt`);
	}

	async reset() {
    	if (await customConfirm(this.modalService, 'Are you sure you want to reset starts?')) {
    		if (this.model.connected) {
    			this.model.resetAdminStats();
    		}
    	}
	}
}
