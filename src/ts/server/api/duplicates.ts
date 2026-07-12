import { groupBy, uniq, compact } from 'lodash';
import {
	emailName, compareDuplicates, getIdsFromNote, createDuplicateResult
} from '../../common/admin/adminUtils';
import { DuplicatesInfo, DuplicateResult, DuplicateInfoEntry, DuplicateObjectEmail, DuplicateObject, DuplicateObjectAuth } from '../../common/interfaces/adminInterfaces';
import { HOUR } from '../../common/constants';
import { Account as DBAccount, Character, Auth, dbCatch, getAccountsFromOrigin } from '../db';
import { removeItem, flatten, uniqById } from '../../common/utils';
import { AdminService } from '../services/adminService';
import { Account, ICharacter, IAccount, OriginInfoBase } from '../../common/interfaces/dbInterfaces';
import { Types } from 'mongoose';
import { globalReporter } from '../reporter';
import { getAccountsByBrowserId, getAccountsByEmailName } from './admin-accounts';

// get duplicate entries

const DUPLICATE_TIMEOUT = 1 * HOUR;

let duplicateEntries: Promise<DuplicateObject> | DuplicateObject | undefined = undefined;
let duplicateTimestamp = 0;

export async function getDuplicateEmails(): Promise<DuplicateObjectEmail> {
	const result = await DBAccount.aggregate([
		{ $unwind: '$emails' },
		{
			$group: {
				_id: '$emails',
				accounts: { $push: '$_id' },
				count: { $sum: 1 }
			}
		},
		{ $match: { count: { $gt: 1 }} },
		{
			$project: {
				_id: 0,
				email: '$_id',
				accounts: 1
			}
		}]) as { accounts: Types.ObjectId[], email: string }[];
	return {
		type: 'email',
		duplicates: result.map(a => {
			return {
				accounts: a.accounts.map(acc => acc.toString()),
				email: a.email,
			};
		})
	};
}
export async function getDuplicateAuths(): Promise<DuplicateObjectAuth> {

	const result = await Auth.aggregate([
		{ $match: { url: { $ne: null }}},
		{
			$group: {
				_id: '$url',
				accounts: { $push: '$_id' },
				count: { $sum: 1 }
			}
		}, {$match: {count: { $gt: 1 }}},
		{
			$project: {
				_id: 0,
				url: '$_id',
				accounts: 1
			}}
	]) as { accounts: Types.ObjectId[], url: string }[];

	return {
		type: 'auth',
		duplicates: result.map(a => {
			return {
				accounts: a.accounts.map(acc => acc.toString()),
				auth: a.url,
			};
		})
	};
}

export async function getDuplicateEntries(force: boolean) {
	if (!duplicateEntries || force || (Date.now() - duplicateTimestamp) > DUPLICATE_TIMEOUT) {
		if (duplicateEntries instanceof Promise) {
			return await duplicateEntries;
		}
		let duplicateEntriesClone = duplicateEntries;
		const promise = new Promise<DuplicateObject>(r => {
			Promise.all([
				getDuplicateEmails(),
				getDuplicateAuths()
			]).then(result => {
				duplicateTimestamp = Date.now();
				duplicateEntries = {
					date: new Date().toISOString(),
					data: result,
				};
				r(duplicateEntries);
			}).catch(error => {
				duplicateEntries = duplicateEntriesClone;
				globalReporter.error(error, 'Failed to get duplicate entries');
			});
		});

		duplicateEntries = promise;
	}

	return duplicateEntries;
}


// get duplicate info

export async function getDuplicateInfo(accountId: string, otherAccounts: string[]): Promise<DuplicateInfoEntry[]> {
	const ids = [accountId, ...otherAccounts];
	const [chars, accounts] = await Promise.all([
		Character.find({ account: ids }, 'account name').lean().exec() as Promise<ICharacter[]>,
		DBAccount.find({ _id: ids }, '_id lastUserAgent').lean().exec() as Promise<IAccount[]>,
	]);

	chars.forEach(c => c.name = c.name.toLowerCase());
	const groups = groupBy(chars, c => c.account);
	const account = accounts.find(a => a._id.toString() === accountId);
	const userAgent = account && account.lastUserAgent || '';

	return otherAccounts.map(id => {
		const account = accounts.find(a => a._id.toString() === id);

		return {
			account: id,
			userAgent: (account && userAgent && account.lastUserAgent === userAgent) ? userAgent : '',
			ponies: getDuplicateNames(groups[accountId], groups[id]),
		};
	});
}

function getDuplicateNames(mine: ICharacter[] = [], others: ICharacter[] = []): string[] {
	return uniq(mine.filter(a => others.some(b => a.name === b.name)).map(c => c.name));
}

// get all duplicates

export async function getAllDuplicatesQuickInfo(service: AdminService, accountId: string): Promise<DuplicatesInfo> {
	const duplicates = await getAllDuplicates(service, accountId);

	return {
		generatedAt: Date.now(),
		count: duplicates.length,
		name: duplicates.some(d => !!d.name),
		emails: duplicates.some(d => !!d.emails),
		browserId: duplicates.some(d => !!d.browserId),
		perma: duplicates.some(d => !!d.perma),
	};
}

export async function getAllDuplicatesWithInfo(service: AdminService, accountId: string) {
	const duplicates = await getAllDuplicates(service, accountId);
	const accountIds = duplicates.map(x => x.account);
	const duplicatesInfo = await getDuplicateInfo(accountId, accountIds);

	duplicatesInfo.forEach(({ account, ponies, userAgent }) => {
		const duplicate = duplicates.find(d => d.account === account);

		if (duplicate) {
			duplicate.ponies = ponies;
			duplicate.userAgent = userAgent;
		}
	});

	duplicates.forEach(d => d.ponies = d.ponies || []);

	return duplicates;
}

async function getAllDuplicates(service: AdminService, accountId: string): Promise<DuplicateResult[]> {
	const account = await service.accounts.get(accountId);

	if (!account) {
		return [];
	} else {
		const items = uniqById([
			...await Promise.all([
				getDuplicatesByNote(account),
				getDuplicatesByEmail(account),
				getDuplicatesByBrowserId(account),
				getDuplicatesOrigins(account),
			]).then(e => e.flat()),
		], acc => acc._id.toString())
			.filter(a => a._id.toString() !== account._id.toString())
			.map(a => createDuplicateResult(a, account))
			.sort(compareDuplicates)
			.slice(0, 50);

		return items;
	}
}

async function getDuplicatesOrigins(account: Account) {
	const accounts: Account[] = [];
	removeItem(accounts, account);
	await collectDuplicatesOrigins(accounts, [], account, 3, new Map());
	return accounts;
}

async function getDuplicatesByNote(account: Account) {
	const linkedTo = compact(await Promise.all(getIdsFromNote(account.note).map(id => DBAccount.findById(id)))) as unknown as Account[];
	let linkedFrom: Account[] = [];
	try {
		const regex = new RegExp(account._id, 'i');
		linkedFrom = await DBAccount.find({ note: { $regex: regex } });
	  } catch (error) {
		dbCatch()(error);
		return [];
	  }
	return uniqueOtherAccounts([...linkedTo, ...linkedFrom], account);
}

async function getDuplicatesByEmail(account: Account) {
	const accounts = await Promise.all((account.emails || [])
		.map(emailName)
		.map(name => getAccountsByEmailName(name)));
	return uniqueOtherAccounts(flatten(accounts), account);
}

async function getDuplicatesByBrowserId(account: Account) {
	const browserId = account.lastBrowserId;
	const accounts = browserId && await getAccountsByBrowserId(browserId) || [];
	return uniqueOtherAccounts(accounts, account);
}

function uniqueOtherAccounts(accounts: Account[], exclude: Account) {
	return uniq(accounts.filter(a => a !== exclude));
}

async function collectDuplicatesOrigins(accounts: Account[], origins: OriginInfoBase[], account: Account, level: number, map: Map<string, Account[]> ) {
	if (level > 0 && !accounts.some(e => e._id.toString() === account._id.toString())) {
		accounts.push(account);
		for (const origin of (account.origins || [])) {
			if (!origins.some(o => o.ip === origin.ip)) {
				origins.push(origin);
				let accountsOnOrigin = map.get(origin.ip);
				if (!accountsOnOrigin) {
					accountsOnOrigin = await getAccountsFromOrigin(origin) as unknown as Account[];
					map.set(origin.ip, accountsOnOrigin);
				}
				accountsOnOrigin.forEach(a => collectDuplicatesOrigins(accounts, origins, a, level - 1, map));
			}
		}
	}
}

// unused

export function getDuplicateEmailNames(accounts: Account[]) {
	const set = new Set();

	return uniq(accounts.reduce<string[]>((duplicates, a) => {
		if (a.emails !== undefined && a.emails.length > 0) {
			const names = a.emails.map(e => e.replace(/@.+$/, ''));
			duplicates.push(...names.filter(name => set.has(name)));
			names.forEach(name => set.add(name));
		}

		return duplicates;
	}, []));
}
