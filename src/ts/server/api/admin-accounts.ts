import { noop, uniq, fromPairs, escapeRegExp } from 'lodash';
import { AccountCounters } from '../../common/interfaces/interfaces';
import { AccountState, FindAccountQuery, DBQueryResults, Pagination } from '../../common/interfaces/adminInterfaces';
import {
	Account,
	AccountUpdate, IAccount
} from '../../common/interfaces/dbInterfaces';

import { checkIfNotAdmin } from '../accountUtils';
import { updateAccount, findAccountSafe, findAccount, Account as dbAccount, dbCatch } from '../db';
import { accountChanged } from '../internal';
import { MINUTE } from '../../common/constants';
import { includes, arraysEqual } from '../../common/utils';
import { isMuted, isShadowed, emailName, ADMIN_ACCOUNT_FIELDS } from '../../common/admin/adminUtils';
import { AdminService } from '../services/adminService';
import { UpdateQuery } from 'mongoose';
import { AccountsSearcher } from '../dbSearcher/accountsSearcher';
import { SelfCleaningMap } from '../../common/utilClasses';

const CACHE_TIMEOUT = MINUTE * 2;
const accountCache = new SelfCleaningMap<string, DBQueryResults<Account>>(CACHE_TIMEOUT);

const banLogLimit = 10;

async function updateAccountAndNotify(accountId: string, update: UpdateQuery<IAccount>) {
	await updateAccount(accountId, update);
	await accountChanged(accountId);
}

export async function timeoutAccount(accountId: string, timeout: Date, message?: string) {
	const account = await findAccountSafe(accountId, 'roles mute shadow');

	checkIfNotAdmin(account, `timeout account: ${accountId}`);

	const update: UpdateQuery<IAccount> = { mute: timeout.getTime() };

	if (!isMuted(account) && !isShadowed(account)) {
		update.$inc = { 'counters.timeouts': 1 };

		if (message) {
			update.$push = {
				banLog: {
					$each: [{ message, date: new Date() }],
					$slice: -banLogLimit,
				},
			};
		}
	}

	await updateAccountAndNotify(accountId, update);
}

function incrementAccountCounter(accountId: string, counter: keyof AccountCounters) {
	return updateAccountAndNotify(accountId, { $inc: { [`counters.${counter}`]: 1 } });
}

export function updateAccountCounter(accountId: string, counter: keyof AccountCounters, value: number) {
	return updateAccountAndNotify(accountId, { [`counters.${counter}`]: value });
}

export async function updateCounter(accountId: string, name: string, value: number | number[]) {
	const account = await findAccount(accountId);
	if (account) {
		const state = account?.state || {};
		const key = name as keyof AccountState;
		state[key] = value as any;
		await updateAccount(accountId, { state });
		await accountChanged(accountId);
	}
}

let logSwearing: () => void = noop;
let logSpamming: () => void = noop;

export function initLogSwearingAndSpamming(swearing: typeof logSwearing, spamming: typeof logSpamming) {
	logSwearing = swearing;
	logSpamming = spamming;
}

export function reportSwearingAccount(accountId: string) {
	logSwearing();
	return incrementAccountCounter(accountId, 'swears');
}

export function reportSpammingAccount(accountId: string) {
	logSpamming();
	return incrementAccountCounter(accountId, 'spam');
}

export async function reportInviteLimitAccount(accountId: string) {
	await incrementAccountCounter(accountId, 'inviteLimit');
	const account = await findAccountSafe(accountId, 'counters');
	return account.counters && account.counters.inviteLimit || 0;
}

export async function reportFriendLimitAccount(accountId: string) {
	await incrementAccountCounter(accountId, 'friendLimit');
	const account = await findAccountSafe(accountId, 'counters');
	return account.counters && account.counters.friendLimit || 0;
}

export async function updateAccountSafe(accountId: string, update: AccountUpdate) {
	const keys = Object.keys(update);
	const allowAdmin = arraysEqual(keys, ['note']) || arraysEqual(keys, ['supporterFlags']);
	const account = await findAccountSafe(accountId);

	if (!allowAdmin) {
		checkIfNotAdmin(account, `update account: ${accountId}`);
	}

	const isNoteUpdate = 'note' in update && (update.note || '') !== (account.note || '');
	const accountUpdate = isNoteUpdate ? { ...update, noteUpdated: new Date() } : update;

	await updateAccountAndNotify(accountId, accountUpdate);
}

export async function setRole(accountId: string, role: string, set: boolean, isSuperadmin: boolean) {
	if (role === 'superadmin' || !isSuperadmin) {
		throw new Error('Not allowed');
	} else {
		await updateAccountAndNotify(accountId, set ? { $addToSet: { roles: [role] } } : { $pull: { roles: role } });
	}
}

export function addEmail(accountId: string, email: string) {
	return updateAccount(accountId, { $addToSet: { emails: [email.trim().toLowerCase()] } });
}

export function removeEmail(accountId: string, email: string) {
	return updateAccount(accountId, { $pull: { emails: email } });
}

export function removeIgnore(accountId: string, ignoredAccount: string) {
	return updateAccountAndNotify(ignoredAccount, { $pull: { ignores: accountId } });
}

export function addIgnores(accountId: string, ignores: string[]) {
	return updateAccountAndNotify(accountId, { $addToSet: { ignores } });
}

export function setAccountState(accountId: string, state: AccountState) {
	return updateAccountAndNotify(accountId, { state });
}

export async function findAccounts(
	service: AdminService, { search, showOnly, not, page, itemsPerPage, force }: FindAccountQuery
): Promise<Pagination<string>> {
	const query = JSON.stringify({ search, showOnly, not });

	const key = `${query}:${page}|${itemsPerPage}`;
	if (force) {
		accountCache.delete(key);
	}

	let queryResult = accountCache.get(key);

	if (!queryResult) {
		queryResult = await searchAccounts(acc => {
			service.accounts.onUpdate(acc, true);
			return acc;
		}, search, page, itemsPerPage, showOnly, not);
		accountCache.set(key, queryResult);
	}
	return {
		items: queryResult.items.map(e => e._id.toString()),
		page: queryResult.page,
		total: queryResult.total,
	};
}

export async function getAccountsByBrowserId(lastBrowserId: string): Promise<Account[]>  {
	try {
		return await dbAccount.find({ lastBrowserId });
	  } catch (error) {
		dbCatch()(error);
		return [];
	}
}

export async function getAccountsByEmailName(name: string): Promise<Account[]> {
	try {
	  const regex = new RegExp(`^${escapeRegExp(name)}@`, 'i');
	  return await dbAccount.find({ emails: { $regex: regex } });
	} catch (error) {
	  dbCatch()(error);
	  return [];
	}
}

export async function getAccountsByEmail(email: string): Promise<string[]> {
	email = email.toLowerCase();
	const name = emailName(email);

	const accounts = await getAccountsByEmailName(name) || [];
	return accounts.filter(a => includes(a.emails, email)).map(a => a._id.toString());
}

export async function getAccountsByEmails(emails: string[]) {
	const pairs = await Promise.all(uniq(emails)
		.map(email => {
			return new Promise<[string, string[]]>( response =>
			{
				getAccountsByEmail(email).then(emails =>{
					response([email, emails]);
				}).catch( err => {
					dbCatch()(err);
					response([email, []] );
				});
			});

		}));
	return fromPairs(pairs.filter(([_, accounts]) => accounts.length > 0));
}

export async function getAccountsByOrigin(ip: string): Promise<string[]> {
	const accounts = await dbAccount.find({ 'origins.ip': ip }, '_id').lean().exec();
	return accounts.map(a => a._id.toString());
}

export async function removeAccount(service: AdminService, accountId: string) {
	const account = await findAccount(accountId);

	if (account) {
		checkIfNotAdmin(account, `remove account: ${accountId}`);

		await account.deleteOne();

		service.removedItem('accounts', accountId);
	}
}

export async function setAccountAlert(accountId: string, message: string, expires: Date) {
	const update = message ? { alert: { message, expires } } : { $unset: { alert: 1 } };
	await dbAccount.updateOne({ _id: accountId }, update).exec();
}


export async function searchAccounts(accountCache: (acc: Account) => Account, search: string, page: number, itemsPerPage: number, showOnly: string, not: boolean) {
	const searcher = new AccountsSearcher(ADMIN_ACCOUNT_FIELDS.join(' '), {
		search, itemsPerPage, page,
		not, showOnly,
	}, accountCache);
	return searcher.find();
}
