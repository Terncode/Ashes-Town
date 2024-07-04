import * as Bluebird from 'bluebird';
import { difference } from 'lodash';
import { DAY, MINUTE } from '../../common/constants';
import { fromNow } from '../../common/utils';
import { OriginStats, ClearOrignsOptions } from '../../common/interfaces/adminInterfaces';
import { Account as dbAccount, iterate, updateAccount } from '../db';
import { AdminService } from '../services/adminService';
import { Account, OriginInfo, Origin, AccountOrigins } from '../../common/interfaces/dbInterfaces';
import { Query } from 'mongoose';
import { TimestampData } from '../../common/interfaces/interfaces';

let cachedOriginStats: TimestampData<OriginStats> = {
	date: new Date(),
	data: {
		uniqueOrigins: 0,
		duplicateOrigins: 0,
		singleOrigins: 0,
		totalOrigins: 0,
		totalOriginsIP4: 0,
		totalOriginsIP6: 0,
		distribution: [],
	}
};

export async function collectOriginStats() {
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
		date: new Date(0),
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
	return cachedOriginStats;
}

export async function getOriginStats(): Promise<OriginStats> {
	if (cachedOriginStats.date.getDate() > (Date.now() + MINUTE * 5)) {
		return cachedOriginStats.data;
	}
	return (await collectOriginStats()).data;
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
	const origins = service.accounts.cache.items
		.filter(a => a.item.originsRefs && (andHigher ? a.item.originsRefs.length >= count : a.item.originsRefs.length === count))
		.map(a => getOriginsToRemove(a.item, options))
		.filter(({ ips }) => !!ips.length);

	await Bluebird.map(origins, o => removeOrigins(service, o.accountId, o.ips), { concurrency: 4 });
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
