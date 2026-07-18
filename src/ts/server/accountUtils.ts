import moment from 'moment';
import { Types } from 'mongoose';
import { uniq, truncate } from 'lodash';
import { AccountState, AccountFlags, } from '../common/interfaces/adminInterfaces';
import { Profile, ModInfo, AccountDataFlags, RoleState } from '../common/interfaces/interfaces';
import { ACCOUNT_NAME_MAX_LENGTH, DAY } from '../common/constants';
import { fromNow, includes, hasFlag, isErrorAlike } from '../common/utils';
import {
	isAdmin, getCharacterLimit as getCharacterLimitInternal, getSupporterInviteLimit as getSupporterInviteLimitInternal, hasRole
} from '../common/accountUtils';
import {
	Account, ID, characterCount as getCharacterCount, findAccount, queryAccount, updateAccount,
	FriendRequest, findAuthByOpenId
} from './db';
import { assignAuth } from './authUtils';
import { UserError } from './userError';
import { logSystem, logger } from './logger';
import { isActive, supporterData, isPastSupporter } from '../common/admin/adminUtils';
import { IClient } from './serverInterfaces';
import { providers } from './oauth';
import { taskQueue } from './utils/taskQueue';
import { FreezeService } from './services/freezeService';
import { createReporter } from './reporter';
import { cleanName } from '../common/stringUtils';
import { AuthBase, IAccount, IAuth, IFriendRequest } from '../common/interfaces/dbInterfaces';
import { ServerConfig } from '../common/interfaces/settingsInterfaces';

export interface SuspiciousCheckers {
	isSuspiciousName(name: string): boolean;
	isSuspiciousAuth(auth: AuthBase<any>): boolean;
}

export interface CreateAccountOptions extends SuspiciousCheckers {
	userAgent: string | undefined;
	browserId: string | undefined;
	connectOnly: boolean;
	creationLocked: boolean;
	canCreateAccounts: boolean;
	reportPotentialDuplicates: boolean;
	ip: string;
	warn: (accountId: string | Types.ObjectId, message: string, desc?: string) => void;
	mod: (accountId: string | Types.ObjectId, message: string, desc?: string) => void;
}

function getBanInfo(value: number | undefined): string | undefined {
	return isActive(value) ? (value === -1 ? 'perma' : moment(value).fromNow(true)) : undefined;
}

export function getModInfo(client: IClient, modClient: IClient, freezeService: FreezeService): ModInfo {
	const includeCountryAndLang = modClient.mod >= RoleState.Mod;
	const includeId = hasRole(modClient.account, 'admin') || hasRole(modClient.account, 'superadmin');
	const country = includeCountryAndLang ? client.country : undefined;
	const language = includeCountryAndLang && client.language ? client.language.lang : undefined;
	const age = (client.account.birthdate && moment().diff(client.account.birthdate, 'years'));
	const ageLocked = client.account.birthyear && (new Date().getFullYear() - client.account.birthyear);

	return {
		extra: includeId ? { button: 'Open on NMM', url: `/nmm/mods/accounts/${client.accountId}` } : undefined,
		shadow: getBanInfo(client.account.shadow),
		mute: getBanInfo(client.account.mute),
		note: client.account.note,
		alert: client.account.alert && {
			expires: client.account.alert.expires.toISOString(),
			message: client.account.alert.message,
		},
		frozen: freezeService.frozenBy(client),
		counters: client.account.counters || {},
		country,
		age: age,
		ageLock: ageLocked,
		language: (client.account.settings && client.account.settings.language) ||  language,
		id: client.accountId,
		account: `${client.account.name}`,
	};
}

function findAccountByEmail(emails?: string[]) {
	return emails && emails.length ? queryAccount({ emails: { $in: emails } }) : Promise.resolve(undefined);
}

const availableProviders = providers.filter(a => !a.connectOnly).map(a => a.name).join(', ');

export const connectOnlySocialError =
	`Cannot create new account using this social site, new accounts can only be created using: ${availableProviders}`;

function createNewAccount(profile: Profile, options: CreateAccountOptions) {
	if (!options.canCreateAccounts) {
		throw new UserError(
			'Creating accounts is temporarily disabled, try again later');
	} else if (options.connectOnly) {
		throw new UserError(connectOnlySocialError);
	} else if (options.creationLocked) {
		throw new UserError(
			'Could not create account, try again later', { log: `account creation blocked by ACL (${options.ip})` });
	} else if (profile.suspended) {
		throw new UserError(
			'Cannot create new account using suspended social site account', { log: 'account creation blocked by suspended' });
	} else {
		const days = isDiscordAccountNew(profile);
		if (profile.provider === 'discord' && days) {
			const left = days < 7 ? `Please wait ${days} more day${days === 1 ? '' : 's'}` : '';
			throw new UserError(
				`Unable to create a new account. Your Discord account is too new. ${left}`, { log: 'Account creation because discord is too new' });
		}
		return new Account();
	}
}

async function hasDuplicatesAtOrigin(account: IAccount, ip: string) {
	const now = Date.now();
	const query = { origins: { $elemMatch: { ip } } };
	const duplicates = await Account.find(query, '_id ban mute shadow flags name').lean().exec() as IAccount[];

	return duplicates.some(({ _id, ban = 0, mute = 0, shadow = 0, flags = 0, name }) => {
		if (_id.toString() === account._id.toString())
			return false;

		if (ban === -1 || ban > now || mute === -1 || mute > now || shadow === -1 || shadow > now)
			return true;

		if (hasFlag(flags, AccountFlags.CreatingDuplicates))
			return true;

		if (name === account.name)
			return true;

		return false;
	});
}

const newAccountCheckQueue = taskQueue();

async function checkNewAccount(account: IAccount, options: CreateAccountOptions) {
	newAccountCheckQueue.push(async () => {
		try {
			if (options.reportPotentialDuplicates) {
				const duplicate = await hasDuplicatesAtOrigin(account, options.ip);

				if (duplicate) {
					options.mod(account._id, `Potential duplicate`);
				}
			}
		} catch (error) {
			if (isErrorAlike(error)) {
				options.warn(account._id, `Error when checking new account`, error.message);
			} else {
				options.warn(account._id, `Error when checking new account`, JSON.stringify(error)); // ?
			}
		}
	});
}

export async function findOrCreateAccount(auth: IAuth, profile: Profile, options: CreateAccountOptions): Promise<IAccount> {
	let account: IAccount | undefined = undefined;
	let isNew = false;

	if (auth.account) {
		account = await findAccount(auth.account);
	}

	if (!account) {
		account = await findAccountByEmail(profile.emails);
	}

	if (!account) {
		account = createNewAccount(profile, options);
		isNew = true;
	}

	const assigned = await assignAuth(auth, account);

	if (assigned && options.isSuspiciousAuth(auth)) {
		options.warn(account._id, 'Suspicious auth');
	}

	// fix accounts fields

	account.name = account.name || truncate(cleanName(profile.name) || 'Anonymous', { length: ACCOUNT_NAME_MAX_LENGTH });
	account.emails = account.emails || [];

	if (profile.emails.some(e => !includes(account!.emails, e))) {
		const suspiciousEmails = profile.emails.filter(options.isSuspiciousName);

		if (suspiciousEmails.length) {
			options.warn(account._id, 'Suspicious email', suspiciousEmails.join(', '));
		}

		account.emails = uniq([...account.emails, ...profile.emails]);
	}

	account.lastVisit = new Date();
	account.lastUserAgent = options.userAgent || account.lastUserAgent;
	account.lastBrowserId = options.browserId || account.lastBrowserId;

	// save account

	if (isNew) {
		await account.save();
		logSystem(account._id, `created account "${account.name}"`);
		checkNewAccount(account, options);
	} else {
		const { name, emails, lastVisit, lastUserAgent, lastBrowserId } = account;
		await Account.updateOne({ _id: account._id }, { name, emails, lastVisit, lastUserAgent, lastBrowserId }).exec();
	}

	return account;
}

export function isNew(account: IAccount): boolean {
	return !account.createdAt || account.createdAt.getTime() > fromNow(-DAY).getTime();
}

export function checkIfNotAdmin(account: IAccount, message: string) {
	if (isAdmin(account)) {
		logger.warn(`Cannot perform this action on admin user (${message})`);
		throw new Error('Cannot perform this action on admin user');
	} else {
		return account;
	}
}

export async function updateCharacterCount(account: ID) {
	const characterCount = await getCharacterCount(account);
	await updateAccount(account, { characterCount });
}

export function updateAccountState(account: IAccount, update: (state: AccountState) => void) {
	const state = account.state || {};
	update(state);
	account.state = state;
	updateAccount(account._id, { state: account.state })
		.catch(e => logger.error(e));
}

export function getAccountAlertMessage(account: IAccount) {
	return (account.alert && account.alert.expires.getTime() > Date.now()) ? account.alert.message : undefined;
}

async function findFriendRequest(accountId: string, friendId: string): Promise<IFriendRequest | undefined> {
	const requests = await FriendRequest.find({
		$or: [
			{ source: accountId, target: friendId },
			{ source: friendId, target: accountId },
		]
	}).exec();

	return requests[0];
}

export async function addFriend(accountId: string, friendId: string) {
	const existing = await findFriendRequest(accountId, friendId);

	if (existing) {
		throw new Error(`Friend request already exists`);
	}

	await FriendRequest.create({ source: accountId, target: friendId });
}

export async function removeFriend(accountId: string, friendId: string) {
	const existing = await findFriendRequest(accountId, friendId);

	if (existing) {
		await existing.deleteOne();
	}
}

export function getCharacterLimit(account: IAccount) {
	return getCharacterLimitInternal({
		flags: isPastSupporter(account) ? AccountDataFlags.PastSupporter : 0,
		supporter: supporterData(account),
	});
}

export function getSupporterInviteLimit(account: IAccount) {
	return getSupporterInviteLimitInternal({
		roles: account.roles,
		flags: isPastSupporter(account) ? AccountDataFlags.PastSupporter : 0,
		supporter: supporterData(account),
	});
}

export function isDiscordAccountNew(profile: Profile) {
	const toNewDays = 14;
	if (profile.provider === 'discord') {
		const now = moment();
		const creation = moment(discordSnowflakeToDate(profile.id).toISOString());
		const duration = moment.duration(now.diff(creation));
		const days = duration.asDays();
		if (days < toNewDays) {
			return (Math.floor(toNewDays - days)) || 1;
		}
	}
	return 0;
}

// https://discord.com/developers/docs/reference#snowflakes
export function discordSnowflakeToDate(snowflake: string) {
	const EPOCH = 1420070400000;
	return new Date(parseInt(snowflake, 10) / 0x400000 + EPOCH);
}

export async function logYoungDiscordAccount(server: ServerConfig, profile: Profile, user: IAccount| undefined) {
	let auth = await findAuthByOpenId(profile.id, profile.provider);
	const details = [
		`ID: ${profile.id}`,
		`username: ${[profile.username]}`,
		`emails: ${[profile.emails]}`,
	].join('\n');

	const userID = (auth && auth.account) || (user && user._id.toString());
	const message = userID ? 'Signin with too discord new' : 'Tried to create an account with too discord new';
	if (userID) {
		createReporter(server, userID, undefined, undefined).mod.other('Discord signin',  `${message}:\n${details}`);
	}
}
