import * as Bluebird from 'bluebird';
import { difference } from 'lodash';
import { DAY, SECOND } from '../../common/constants';
import { delay, fromNow } from '../../common/utils';
import { OriginStats, ClearOrignsOptions } from '../../common/interfaces/adminInterfaces';
import { Account as dbAccount, iterate, iterateThrottle, updateAccount } from '../db';
import { AdminService } from '../services/adminService';
import { Account, OriginInfo, Origin, AccountOrigins } from '../../common/interfaces/dbInterfaces';
import { Query } from 'mongoose';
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

	const origins = dbAccount.find({origins: { $elemMatch: { $exists: true } }}, 'origins').lean() as Query<Account, Account>;

	await iterate(origins, ({ origins }) => {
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

	logServer(`[task] updatePastSupporters (${Date.now() - start}ms)`);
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
	const account = await service.accounts.get(accountId);

	if (account) {
		const { ips } = getOriginsToRemove(account, options);
		await removeOrigins(service, accountId, ips);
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

	const searchKey = `${andHigher ? '$gte' : '$eq'}`;
	const originsToRemoveArr: AccountOrigins[] = [];
	const limit = 512;

	await iterateThrottle<Account>(() => dbAccount.aggregate([
		{ $match: { $expr: { [searchKey]: [{ $size: '$origins' }, count] } }},
		{ $project: { _id: 1 } }
	]) as any, limit, async acc => {
		const accountId = acc._id.toString();
		const account = await service.accounts.get(accountId);
		if (account) {
			const originsToRemove = getOriginsToRemove(account, options);
			if (originsToRemove.ips.length) {
				originsToRemoveArr.push(originsToRemove);
				if (originsToRemoveArr.length >= limit) {
					await Bluebird.map(originsToRemoveArr, o => removeOrigins(service, o.accountId, o.ips), { concurrency: 4 });
					originsToRemoveArr.length = 0;
				}
			}
		}
	});
}

const isBanned = (origin: Origin) => origin.ban || origin.mute || origin.shadow;

function getOriginsToRemove(account: Account, { old, singles, trim, veryOld, country }: ClearOrignsOptions): AccountOrigins {
	const date = fromNow((veryOld ? -90 : -14) * DAY).getTime();
	const originsRefs = account.originsRefs || [];
	const filtered = country ?
		originsRefs.filter(({ origin }) => origin.country === country) :
		originsRefs.filter(({ last, origin }) => {
			return (!old || (!last || last.getTime() < date))
				&& (!singles || origin.accounts!.length === 1)
				&& !isBanned(origin);
		});

	const ips = filtered.map(({ origin }) => origin.ip);

	if (trim) {
		ips.push(...difference(originsRefs.map(({ origin }) => origin.ip), ips).slice(10));
	}

	return { accountId: account._id, ips };
}
