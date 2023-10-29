import { IAdminStats, IAdminStatus } from '../common/interfaces/adminInterfaces';
import { attachDebugMethod } from '../common/utils';

export const adminStats: IAdminStats = {
	updates: 0,
};

export const adminServerStatus: IAdminStatus = {
	update: false,
};

export function resetAdminStats() {
	for (const [key, value] of Object.entries(adminStats)) {
		if (typeof value === 'number') {
			adminStats[key as keyof typeof adminStats] = 0;
		}
	}
}

attachDebugMethod('adminStats', adminStats);
