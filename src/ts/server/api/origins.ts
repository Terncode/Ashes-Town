import Bluebird from 'bluebird';
import { DAY } from '../../common/constants';
import { fromNow } from '../../common/utils';
import { OriginStats, ClearOrignsOptions, BannedMuted } from '../../common/interfaces/adminInterfaces';
import { Account as dbAccount, Origin as dbOrigin, iterateThrottle, updateAccount } from '../db';
import { AdminService } from '../services/adminService';
import { Account, OriginInfo, OriginInfoBase } from '../../common/interfaces/dbInterfaces';
import { Query, Types } from 'mongoose';
import { TimestampData } from '../../common/interfaces/interfaces';
import { logServer } from '../logger';

let cachedOriginStats: TimestampData<OriginStats> | undefined = undefined;

export async function taskCollectOriginStats() {
	const start = Date.now();
	let allAccounts = await dbAccount.countDocuments({});
	let totalOrigins = 0;
	let totalOriginsIP4 = 0;
	let totalOriginsIP6 = 0;

	const distribution: number[] = [];
	const uniques = new Set<string>();
	const duplicates = new Set<string>();

	await iterateThrottle(() => dbAccount
		.find({ 'origins.0': { $exists: true } }, 'origins')
		.lean() as unknown as Query<Account, Account>, 512, ({ origins }) => {

		for (const origin of origins) {
			totalOrigins++;

			if (uniques.has(origin.ip)) {
				duplicates.add(origin.ip);
			} else {
				uniques.add(origin.ip);
			}

			if (origin.ip.indexOf(':') !== -1) {
				totalOriginsIP6++;
			} else {
				totalOriginsIP4++;
			}
		}
		allAccounts--;

		const count = origins.length;

		while (distribution.length <= count) {
			distribution.push(0);
		}

		distribution[count]++;
	});

	distribution[0] = allAccounts;

	const uniqueOrigins = uniques.size;
	const duplicateOrigins = duplicates.size;
	const singleOrigins = uniqueOrigins - duplicateOrigins;

	cachedOriginStats = {
		date: new Date().toISOString(),
		data: {
			uniqueOrigins,
			duplicateOrigins,
			singleOrigins,
			totalOrigins,
			totalOriginsIP4,
			totalOriginsIP6,
			distribution
		}
	};

	logServer(`[task] collectOriginStats (${Date.now() - start}ms)`);
	return cachedOriginStats;
}

export function getOriginStats(): TimestampData<OriginStats> | undefined {
	return cachedOriginStats;
}

export function removeAllOrigins(service: AdminService, accountId: string) {
	service.removeOriginsFromAccount(accountId);
	return updateAccount(accountId, { origins: [] });
}

export function removeOrigins(service: AdminService, accountId: string, ips: string[]) {
	service.removeOriginsFromAccount(accountId, ips);
	return updateAccount(accountId, { $pull: { origins: { ip: { $in: ips } } } });
}

export function addOrigin(accountId: string, { ip, country }: OriginInfo) {
	return updateAccount(accountId, { $push: { origins: { ip, country, last: new Date() } } });
}

export async function clearOriginsForAccount(service: AdminService, accountId: string, options: ClearOrignsOptions) {
	const account = await dbAccount.findById(accountId, 'origins').lean().exec();

	if (account) {
		const ips = await getOriginsToRemove(account.origins || [], options);

		if (ips.length) {
			await removeOrigins(service, accountId, ips);
		}
	}
}

export async function clearOriginsForAccounts(service: AdminService, accounts: string[], options: ClearOrignsOptions) {
	await Bluebird.map(accounts, id => clearOriginsForAccount(service, id, options), { concurrency: 4 });
}

export async function clearOrigins(
	service: AdminService, count: number, andHigher: boolean, options: ClearOrignsOptions
) {
	if (count === 0 && !andHigher) {
		return;
	}

	const searchKey = andHigher ? '$gte' : '$eq';
	const accounts = await dbAccount.aggregate<{ _id: Types.ObjectId; }>([
		{ $match: { $expr: { [searchKey]: [{ $size: { $ifNull: ['$origins', []] } }, count] } } },
		{ $project: { _id: 1 } },
	]).exec();

	await clearOriginsForAccounts(service, accounts.map(a => a._id.toString()), options);
}

const isBanned = (origin: BannedMuted) => !!(origin.ban || origin.mute || origin.shadow);

async function isSingle(ip: string) {
	const accounts = await dbAccount.find({ 'origins.ip': ip }, '_id').limit(2).lean().exec();
	return accounts.length < 2;
}

async function getOriginsToRemove(origins: OriginInfoBase[], { old, singles, trim, veryOld, country }: ClearOrignsOptions) {
	if (country) {
		return origins.filter(o => o.country === country).map(o => o.ip);
	}

	const details = await dbOrigin.find({ ip: { $in: origins.map(o => o.ip) } }, 'ip ban mute shadow').lean().exec();
	const bannedIps = new Set(details.filter(isBanned).map(o => o.ip));
	const removable = origins.filter(o => !bannedIps.has(o.ip));
	const threshold = fromNow((veryOld ? -90 : -14) * DAY).getTime();
	const time = (origin: OriginInfoBase) => origin.last ? origin.last.getTime() : 0;
	const ips = new Set<string>();

	if (old || singles || !trim) {
		for (const origin of removable) {
			if ((!old || time(origin) < threshold) && (!singles || await isSingle(origin.ip))) {
				ips.add(origin.ip);
			}
		}
	}

	if (trim) {
		removable
			.filter(o => !ips.has(o.ip))
			.sort((a, b) => time(b) - time(a))
			.slice(10)
			.forEach(o => ips.add(o.ip));
	}

	return Array.from(ips);
}
