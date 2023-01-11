import { Component, OnDestroy, OnInit } from '@angular/core';
import { SECOND } from '../../../../common/constants';
import { AdminModel } from '../../../services/adminModel';

const frameTime = SECOND; //1000 / SERVER_FPS;

@Component({
	selector: 'admin-stats',
	templateUrl: 'admin-stats.pug',
	styleUrls: ['admin-stats.scss'],
})
export class AdminStats implements OnInit, OnDestroy {
    adminStatsEntries: [string, any][] = [];
    adminStatusEntries: [string, any][] = [];
    frame?: NodeJS.Timeout;
    constructor(private model: AdminModel) {}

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
    			this.adminStatsEntries = Object.entries(obj.adminStats);
    			this.adminStatusEntries =  Object.entries(obj.adminStatus);
    		}
    	}
    }

    download() {
    	const date = new Date().toLocaleString();
    	const data = `AdminStats export ${date}\n${this.adminStatsEntries.map(e => e.join(' : ')).join('\n')}`;
    	saveAs(new Blob([data], { type: 'text/plain;charset=utf-8' }), `adminStats-${date}.txt`);
    }

    reset() {
    	if (confirm('Are you sure you want to reset starts?')) {
    		if (this.model.connected) {
    			this.model.resetAdminStats();
    		}
    	}
    }
}
