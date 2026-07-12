import Bluebird from 'bluebird';
import { compact, difference } from 'lodash';
import { DAY } from '../../common/constants';
import { fromNow } from '../../common/utils';
import { OriginStats, ClearOrignsOptions } from '../../common/interfaces/adminInterfaces';
import { Account as dbAccount, Origin as dbOrigin, dbCatch, iterateThrottle, updateAccount } from '../db';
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
		const { ips } = await getOriginsToRemove(account, options);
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
			const originsToRemove = await getOriginsToRemove(account, options);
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

async function getOriginsToRemove(account: Account, { old, singles, trim, veryOld, country }: ClearOrignsOptions): Promise<AccountOrigins> {
	const date = fromNow((veryOld ? -90 : -14) * DAY).getTime();
	const origins = account.origins || [];
	const originsWithAccount = compact(await Promise.all(origins.map(async originBaseInfo => {
		try {
			const origin = await dbOrigin.findOne({ id: originBaseInfo.ip });
			if (!origin) return undefined;
			const accounts = await dbAccount.find({ origins: { $elemMatch: originBaseInfo } });
			return {origin, accounts};
		} catch (error) {
			dbCatch()(error);
		}
		return undefined;
	})));


	const filtered = country ?
		originsWithAccount.filter(({origin}) => origin.country === country) :
		originsWithAccount.filter(({ accounts, origin }) => {
			return (!old || (!origin.last || origin.last.getTime() < date))
				&& (!singles || accounts!.length === 1)
				&& !isBanned(origin as unknown as Origin);
		});

	const ips = filtered.map(({ origin }) => origin.ip);

	if (trim) {
		ips.push(...difference(origins.map(({ ip }) => ip), ips).slice(10));
	}

	return { accountId: account._id, ips };
}
