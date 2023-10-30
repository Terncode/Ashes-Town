import * as moment from 'moment';
import { ACCOUNT_NAME_MAX_LENGTH, ACCOUNT_NAME_MIN_LENGTH, MIN_CHATLOG_RANGE, MAX_CHATLOG_RANGE,
	HIDES_PER_PAGE } from '../../common/constants';
import {
	UpdateAccountData, AccountSettings, AccountData, ModAction, EntityNameTypes, EntitiesEditorInfo
} from '../../common/interfaces/interfaces';
import { getModState } from '../../common/accountUtils';
import { toAccountData, toPonyObject, toSocialSite, toPonyObjectFields, toSocialSiteFields } from '../serverUtils';
import {
	FindAccountSafe, FindAuth, FindAuths, FindCharacters, CountAuths, Auth,
	ID, findFriends, Account, HideRequest
} from '../db';
import { UserError } from '../userError';
import * as entities from '../../common/entities';
import { includes, clamp, createValidBirthDate, parseISODate, formatISODate, isNullUndefined } from '../../common/utils';
import { getAccountAlertMessage } from '../accountUtils';
import { getAge } from '../../common/admin/adminUtils';
//import { UpdateQuery } from 'mongoose';
import { getOriginFromHTTP } from '../originUtils';
import { Request } from 'express';
import { config } from '../config';
import { cleanName } from '../../common/stringUtils';
import { UpdateQuery } from 'mongoose';
import { IAccount } from '../../common/interfaces/dbInterfaces';

export type GetAccountCharacters = ReturnType<typeof createGetAccountCharacters>;
export type UpdateAccount = ReturnType<typeof createUpdateAccount>;
export type UpdateSettings = ReturnType<typeof createUpdateSettings>;
export type RemoveSite = ReturnType<typeof createRemoveSite>;
export type GetAccountData = ReturnType<typeof createGetAccountData>;

type LogAccount = (accountId: ID, message: string) => void;

const exclude = [
	'getEntityType', 'getEntityTypeName', 'createAnEntity', 'createEntity', 'pony',
	'createBaseEntity', 'getEntityTypesAndNames',
];

export const allEntities = Object.keys(entities)
	.filter(key => typeof (entities as any)[key] === 'function' && (entities as any)[key].type)
	.filter(key => !includes(exclude, key))
	.filter(key => !key || (entities as any)[key].type !== entities.item.type);


interface ModActions {
	name: string;
	action: ModAction;
	includeTimeouts?: {
		perma: boolean;
	};
}

const actions: ModActions[] = [
	{
		name: 'kick',
		action: ModAction.Kick,
	},
	{ 	name: 'ban',
		action: ModAction.Ban,
		includeTimeouts: {
			perma: true,
		}
	},
];

export const modCheck = { hgf: { bvc: { wer: { ngf: {} } } }, actions };

function fixUpdateAccountData(update: UpdateAccountData | undefined) {
	const fixed: UpdateAccountData = {} as any;

	if (update) {
		if (update.name && typeof update.name === 'string') {
			const name = cleanName(update.name);

			if (name.length >= ACCOUNT_NAME_MIN_LENGTH && name.length <= ACCOUNT_NAME_MAX_LENGTH) {
				fixed.name = name;
			}
		}

		if (update.birthdate && typeof update.birthdate === 'string') {
			fixed.birthdate = update.birthdate;
		}
	}

	return fixed;
}

function fixAccountSettings(settings: AccountSettings | undefined) {
	const fixed: Partial<AccountSettings> = {};

	if (settings) {
		if (settings.defaultServer !== undefined) {
			fixed.defaultServer = `${settings.defaultServer}`;
		}

		if (settings.filterCyrillic !== undefined) {
			fixed.filterCyrillic = !!settings.filterCyrillic;
		}

		if (settings.filterSwearWords !== undefined) {
			fixed.filterSwearWords = !!settings.filterSwearWords;
		}

		if (settings.ignorePartyInvites !== undefined) {
			fixed.ignorePartyInvites = !!settings.ignorePartyInvites;
		}

		if (settings.ignoreFriendInvites !== undefined) {
			fixed.ignoreFriendInvites = !!settings.ignoreFriendInvites;
		}

		if (settings.ignorePublicChat !== undefined) {
			fixed.ignorePublicChat = !!settings.ignorePublicChat;
		}

		if (settings.ignoreNonFriendWhispers !== undefined) {
			fixed.ignoreNonFriendWhispers = !!settings.ignoreNonFriendWhispers;
		}

		if (settings.chatlogOpacity !== undefined) {
			fixed.chatlogOpacity = clamp(settings.chatlogOpacity | 0, 0, 100);
		}

		if (settings.chatlogRange !== undefined) {
			fixed.chatlogRange = clamp(settings.chatlogRange | 0, MIN_CHATLOG_RANGE, MAX_CHATLOG_RANGE);
		}

		if (settings.seeThroughObjects !== undefined) {
			fixed.seeThroughObjects = !!settings.seeThroughObjects;
		}

		if (settings.filterWords !== undefined) {
			fixed.filterWords = `${settings.filterWords}`;
		}

		if (settings.actions !== undefined) {
			fixed.actions = `${settings.actions}`;
		}

		if (settings.hidden !== undefined) {
			fixed.hidden = !!settings.hidden;
		}

		if (settings.expressionLock !== undefined) {
			fixed.expressionLock = !!settings.expressionLock;
		}

		if (settings.language !== undefined) {
			fixed.language = settings.language;
		}
		if (settings.disableInvItemPickups !== undefined) {
			fixed.disableInvItemPickups = !!settings.disableInvItemPickups;
		}
		if (settings.disableInvItemRendering !== undefined) {
			fixed.disableInvItemRendering = !!settings.disableInvItemRendering;
		}
		if (settings.tos !== undefined) {
			fixed.tos = settings.tos;
		}
		if (settings.changelogVersion !== undefined) {
			fixed.changelogVersion = settings.changelogVersion;
		}
	}

	return fixed;
}

export const createGetAccountData =
	(findCharacters: FindCharacters, findAuths: FindAuths) =>
		async (req: Request, account: IAccount): Promise<AccountData> => {
			const [ponies, auths] = await Promise.all([
				findCharacters(account._id, toPonyObjectFields),
				findAuths(account._id, toSocialSiteFields),
			]);

			const data = toAccountData(account);
			data.ponies = ponies.map(toPonyObject) as any;
			data.sites = auths.map(toSocialSite);
			data.alert = getAccountAlertMessage(account);
			const origin = getOriginFromHTTP(req);
			const country = origin.country.toUpperCase();
			if (!isNullUndefined(config.supporterAccessOnly)) {
				data.supporterAccessOnly = config.supporterAccessOnly;
			}

			const mod = getModState(account);
			if (mod) {
				if (mod > 1) {
					for (let i = 0; i < modCheck.actions.length; i++) {
						if (modCheck.actions[i].includeTimeouts) {
							modCheck.actions[i].includeTimeouts!.perma = true;
						}
					}
				} else {
					for (let i = 0; i < modCheck.actions.length; i++) {
						if (modCheck.actions[i].includeTimeouts) {
							modCheck.actions[i].includeTimeouts!.perma = false;
						}
					}
				}
				data.check = modCheck;
			}
			return data;
		};


export function createEntityMapper(): EntitiesEditorInfo {
	const  getEntityNamesToTypes = () => {
		const result: EntityNameTypes[] = [];
		for (const name of allEntities) {
			const created = (entities as any)[name](0, 0);
			const array = Array.isArray(created) ? created : [created];
			const types = array.map(e => e.type);
			result.push({ name, types });
		}

		return result;
	};

	return {
		typeToName: entities.getEntityTypesAndNames(),
		nameToTypes: getEntityNamesToTypes(),
		names: allEntities,
	};
}

export async function getFriends(account: IAccount) {
	return findFriends(account._id, true);
}

export async function getHides(account: IAccount, page: number) {
	const hideRequests = await HideRequest
		.find({ source: account._id }, '_id name date')
		.sort({ date: -1 })
		.skip(page * HIDES_PER_PAGE)
		.limit(HIDES_PER_PAGE)
		.lean()
		.exec();

	return hideRequests.map((f: any) => ({
		id: f._id.toString(),
		name: f.name,
		date: moment(f.date).fromNow(),
	}));
}

export const createGetAccountCharacters =
	(findCharacters: FindCharacters) =>
		async (account: IAccount) => {
			const ponies = await findCharacters(account._id);
			return ponies.map(toPonyObject);
		};

export const createUpdateAccount =
	(findAccount: FindAccountSafe, log: LogAccount) =>
		async (account: IAccount, update: UpdateAccountData | undefined) => {
			const a = await findAccount(account._id);

			if (update) {
				const fixed = fixUpdateAccountData(update);
				const up: UpdateQuery<IAccount> = {};

				if (fixed.name && fixed.name !== a.name) {
					up.name = fixed.name;
					log(a._id, `Renamed "${a.name}" => "${fixed.name}"`);
				}

				if (fixed.birthdate) {
					const { day, month, year } = parseISODate(fixed.birthdate);
					const date = createValidBirthDate(day, month, year);

					if ((date && a.birthdate && date.getTime() !== a.birthdate.getTime()) || !a.birthdate) {
						up.birthdate = date;

						const from = a.birthdate ? `${formatISODate(a.birthdate)} (${getAge(a.birthdate)}yo)` : `undefined`;
						const to = up.birthdate ? `${formatISODate(up.birthdate as Date)} (${getAge(up.birthdate as Date)}yo)` : `undefined`;
						log(a._id, `Changed birthdate ${from} => ${to}`);
					}
				}

				Object.assign(a, up);
				await Account.updateOne({ _id: a._id }, up).exec();
			}

			return toAccountData(a);
		};

export const createUpdateSettings =
	(findAccount: FindAccountSafe) =>
		async (account: IAccount, settings: AccountSettings | undefined) => {
			const a = await findAccount(account._id);
			account.settings = a.settings = { ...a.settings, ...fixAccountSettings(settings) };
			await Account.updateOne({ _id: account._id }, { settings: account.settings }).exec();
			return toAccountData(a);
		};

export const createRemoveSite =
	(findAuth: FindAuth, countAllVisibleAuths: CountAuths, log: LogAccount) =>
		async (account: IAccount, siteId: unknown) => {
			const [auth, auths] = await Promise.all([
				siteId && typeof siteId === 'string' ? findAuth(siteId, account._id) : Promise.resolve(undefined),
				countAllVisibleAuths(account._id),
			]);

			if (!auth || auth.disabled) {
				throw new UserError('Social account not found');
			} else if (auths === 1) {
				throw new UserError('Cannot remove your only one social account');
			} else {
				log(account._id, `removed auth: ${auth.name} [${auth._id}]`);
				await Auth.updateOne({ _id: auth._id }, { disabled: true }).exec();
			}

			return {};
		};
