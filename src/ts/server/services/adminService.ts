import { remove } from 'lodash';
import { Subject } from 'rxjs';
import * as db from '../db';
import { LiveList } from './liveList';
import { removeItem, includes, toInt, fromNow, attachDebugMethod } from '../../common/utils';
import { ListListener, eventFields, PonyIdDateName, Listener } from '../../common/interfaces/adminInterfaces';
import {
	compareByName,
	compareAuths, createIdStore, getPotentialDuplicates,
	ADMIN_ACCOUNT_FIELDS,
	compareOrigins
} from '../../common/admin/adminUtils';
import { logger, logPerformance } from '../logger';
import { ObservableList } from './observableList';
import { HOUR } from '../../common/constants';
import { getLoginServer } from '../internal';
import { createReporter } from '../reporter';
import { ServerConfig } from '../../common/interfaces/settingsInterfaces';
import { NMMEvent, Account, Auth, Character, ItemCounts,
	Origin, OriginInfoBase,
	SuspiciousMessage} from '../../common/interfaces/dbInterfaces';
import { PromiseQueue } from '../../common/utilClasses';
import { pushUniq } from '../../common/utils';
import { Subscription } from '../../common/interfaces/interfaces';
import { getAccountsByBrowserId } from '../api/admin-accounts';
import { getAccountsFromOrigin } from '../db';

function addAuthToAccount(account: Account, auth: Auth, log: string) {
	if (account.auths) {
		const existingAuth = account.auths!.find(a => a._id === auth._id);

		if (existingAuth) { // TODO: remove
			if (DEVELOPMENT) { // TOFIX: check what is up with this
				console.log('duplicate auth', auth._id, 'to', account._id, log);
			}
		} else {
			account.authsList!.pushOrdered(auth, compareAuths);
		}
	}
}

function removeAuthFromAccount(account: Account, auth: Auth) {
	if (account.authsList) {
		return account.authsList!.removeWhere(a => a._id === auth._id);
	}
	return false;
}

function addPonyToAccount(account: Account, pony: Character) {
	if (account.poniesList) {
		account.poniesList.upsertOrdered(pony, compareByName, p => p._id === pony._id);
	}
}

function removePonyFromAccount(account: Account, pony: Character) {
	if (account.poniesList) {
		return account.poniesList.removeWhere(p => p._id === pony._id);
	} else {
		return false;
	}
}

function addOrignToAccount(account: Account, origin: Origin) {
	if (account.originsList) {
		account.originsList.upsertOrdered(origin, compareOrigins, o => o.ip === origin.ip);
	}
}

function removeOriginFromAccount(account: Account, origin: Origin) {
	if (account.originsList) {
		return account.originsList.removeWhere(o => o.ip === origin.ip);
	} else {
		return false;
	}
}

export class AdminService {
	readonly accounts: LiveList<Account>;
	readonly origins: LiveList<Origin>;
	readonly auths: LiveList<Auth>;
	readonly ponies: LiveList<Character>;
	readonly events: LiveList<NMMEvent>;
	readonly suspicious: LiveList<SuspiciousMessage>;
	readonly accountDeleted = new Subject<Account>();
	private unassignedAuths: Auth[] = [];
	private unassignedPonies: Character[] = [];
	private susSubscriptions: Listener<SuspiciousMessage>[] = [];

	constructor() {
		const accountId = createIdStore();
		attachDebugMethod('adminService', this);

		this.accounts = new LiveList<Account>(db.Account, {
			fields: ADMIN_ACCOUNT_FIELDS as any,
			clean: ({
				_id, createdAt, updatedAt, lastVisit, name, birthdate, origins, ignoresCount, emails, note, counters, mute,
				shadow, ban, flags, roles, characterCount, supporterLevel, supporterFlags, supporterDeclinedSince, noteUpdated,
				alert, birthyear
			}) =>
				({
					_id, createdAt, updatedAt, lastVisit, name, birthdate, origins, ignoresCount: toInt(ignoresCount),
					emails, note, counters, mute, shadow, ban, flags: toInt(flags), roles, birthyear,
					characterCount: toInt(characterCount), supporterLevel, supporterFlags: toInt(supporterFlags),
					supporterDeclinedSince, noteUpdated, alert
				}),
			fix: account => {
				account._id = accountId(account._id);
				account.nameLower = account.name.toLowerCase();
				account.ignoresCount = account.ignores ? account.ignores.length : 0;
				account.ignores = undefined;
				account.origins = (account.origins || []).map(o => ({ ip: o.ip, country: o.country, last: o.last }));
			},
			onAdd: account => {
				// account.ponies = [];

				this.auths.fetch({account: account._id }).then(auths => {
					for (const auth of auths) {
						account.auths!.push(auth);
					}
				}).catch(db.dbCatch);

				this.accountsForPotentialDuplicatesCheck.add(account._id);
			},
			onUncache: this.cleanAccountUpLocks,
			onUpdate: (oldAccount, newAccount) => {
				Object.assign(oldAccount, newAccount);

				if (newAccount.birthyear === undefined) {
					oldAccount.birthyear = undefined;
				}

				if (newAccount.alert === undefined) {
					oldAccount.alert = undefined;
				}

				if (newAccount.supporterLevel === undefined) {
					oldAccount.supporterLevel = undefined;
				}

				if (newAccount.supporterFlags === undefined) {
					oldAccount.supporterFlags = undefined;
				}

				newAccount.auths = oldAccount.auths;
				newAccount.authsList = oldAccount.authsList;
				newAccount.ponies = oldAccount.ponies;
				newAccount.poniesList = oldAccount.poniesList;
				newAccount.originsList = oldAccount.originsList;

				this.accountsForPotentialDuplicatesCheck.add(oldAccount._id);
			},
			onAddedOrUpdated: () => {
				this.assignItems(this.unassignedAuths, (account, auth) => addAuthToAccount(account, auth, 'onAddedOrUpdated'));
				this.assignItems(this.unassignedPonies, addPonyToAccount);
			},
			onDelete: account => {
				this.cleanAccountUpLocks(account);
				account.origins = [];
				this.accountDeleted.next(account);
			},
			onFinished: () => {
				//sort(this.accounts.cache, compareAccounts);
				this.auths.start();
			},
		});

		const promiseQueue = new PromiseQueue<Origin>();
		this.origins = new LiveList<Origin>(db.Origin, {
			fields: ['_id', 'updatedAt', 'ip', 'country', 'mute', 'shadow', 'ban'],
			clean: ({ _id, updatedAt, ip, country, mute, shadow, ban, accounts }) =>
				({ _id, updatedAt, ip, country, mute, shadow, ban, accountsCount: accounts ? accounts.length : 0 }),
			onAdd: origin => {
				origin.accounts = [];
				getAccountsFromOrigin(origin).then(accounts => {
					origin.accounts = accounts as unknown as Account[];
					for (const account of accounts) {
						addOrignToAccount(account as unknown as Account, origin);
					}
				});
			},
			onUpdate: (_origin, newOrigin) => {
				newOrigin.accounts = [];
				getAccountsFromOrigin(newOrigin).then(acc => {
					newOrigin.accounts = acc as unknown as Account[];
				});
			},
			onDelete: origin => {
				if (origin.accounts) {
					for (const account of origin.accounts) {
						removeOriginFromAccount(account as unknown as Account, origin);
					}
				}
			},
			onSubscribeToMissing: ip => ({ ip, country: '??' }) as any,
		}, origin => origin.ip, undefined, (ip: string, fieldsString: string) => {
			return promiseQueue.enqueue(ip, () => db.Origin.findOne({ ip }, fieldsString).lean() as any);
		});

		this.auths = new LiveList<Auth>(db.Auth, {
			fields: ['_id', 'updatedAt', 'account', 'provider', 'name', 'url', 'disabled', 'banned', 'lastUsed'],
			clean: ({ _id, updatedAt, account, provider, name, url, disabled, banned, lastUsed }) =>
				({ _id, updatedAt, account, provider, name, url, disabled, banned, lastUsed }),
			fix: auth => {
				if (auth.account) {
					auth.account = accountId(auth.account.toString());
				}
			},
			onAdd: auth => {
				// FIX: duplicate
				this.assignAccount(auth, this.unassignedAuths, account => addAuthToAccount(account, auth, 'onAdd'));
			},
			onUpdate: this.createUpdater<Auth>({
				remove: (account, auth) => removeAuthFromAccount(account, auth) || removeItem(this.unassignedAuths, auth),
				add: (account, auth) =>
					account ? addAuthToAccount(account, auth, 'onUpdate') : pushUniq(this.unassignedAuths, auth),
			}),
			onDelete: auth => {
				removeItem(this.unassignedAuths, auth);
				this.accounts.for(auth.account, account => removeAuthFromAccount(account, auth));
			},
			onDeleteUncached: id => {
				this.accounts.forEachCached(account => account.authsList?.removeWhere(a => a._id === id));
			},
			onFinished: () => {
				logger.info('Admin service loaded');
			},
		});

		this.ponies = new LiveList<Character>(db.Character, {
			fields: ['_id', 'createdAt', 'updatedAt', 'lastUsed', 'account', 'name', 'flags', 'state'],
			noStore: true,
			clean: ({ _id, createdAt, updatedAt, account, name, flags, lastUsed, state }) =>
				({ _id, createdAt, updatedAt, account, name, flags, lastUsed, state }),
			fix: pony => {
				if (pony.account) {
					pony.account = accountId(pony.account.toString());
				}
			},
			// ignore: async pony => {
			// 	const account = await this.accounts.get(pony.account);
			// 	return account === undefined || account.ponies === undefined ? false : true;
			// },
			onAdd: pony => {
				this.assignAccount(pony, this.unassignedPonies, account => addPonyToAccount(account, pony));
			},
			onUpdate: this.createUpdater<Character>({
				remove: (account, pony) => removePonyFromAccount(account, pony) || removeItem(this.unassignedPonies, pony),
				add: (account, pony) => account ? addPonyToAccount(account, pony) : pushUniq(this.unassignedPonies, pony),
			}),
			onDelete: pony => {
				removeItem(this.unassignedPonies, pony);
				this.accounts.for(pony.account, account => removePonyFromAccount(account, pony));
			},
			onDeleteUncached: id => {
				this.accounts.forEachCached(account => account.poniesList?.removeWhere(p => p._id === id));
			},
			// afterAssign: (from, to) => Promise.all([updateCharacterCount(from), updateCharacterCount(to)]),
		});

		this.events = new LiveList<NMMEvent>(db.Event, {
			fields: eventFields,
			clean: ({ _id, createdAt, updatedAt, message, desc, account, pony, origin }) =>
				({ _id, createdAt, updatedAt, message, desc, account, pony, origin }),
		});

		this.suspicious = new LiveList<SuspiciousMessage>(db.SuspiciousMessage, {
			fields: ['_id', 'createdAt', 'updatedAt', 'account', 'pony', 'type', 'server', 'map', 'message', 'origin'],
			clean: ({ _id, createdAt, updatedAt, account, pony, type, server, map, message, origin }) =>
				({ _id, createdAt, updatedAt, message, type, server, map, account, pony, origin }),
			onAdd: item => {
				for (const subscription of this.susSubscriptions) {
					subscription(item);
				}
			}
		});

		setTimeout(() => this.events.start(), 100);
		setTimeout(() => this.ponies.start(), 200);
		setTimeout(() => this.origins.start(), 300);
		setTimeout(() => this.accounts.start(), 400);
		setTimeout(() => this.suspicious.start(), 500);
	}
	get loaded() {
		return this.accounts.loaded && this.origins.loaded && this.auths.loaded;
	}
	cleanAccountUpLocks = (account: Account) => {
		const keys = ['auths', 'ponies', 'origins'] as const;
		for (const key of keys) {
			if (account[key]) {
				for (const obj of account[key]!) {
					const { _id } = obj as { _id: string };
					this[key].suggestCacheRemove(_id);
				}
			}
		}
	};
	async getEventsCounts() {
		const counts: ItemCounts['events'] = { 'Mod-Other': 0, 'Mod-Report': 0, events: 0 };
		const groups: { _id: string; count: number; }[] = await db.Event.aggregate([
			{ $group: { _id: '$type', count: { $sum: 1 } } },
		]).exec();

		for (const { _id, count } of groups) {
			const key = _id === 'Mod-Other' || _id === 'Mod-Report' ? _id : 'events';
			counts[key] += count;
		}

		return counts;
	}
	private lockAccount(accountId: string, subscription: Subscription): Subscription {
		this.accounts.lock(accountId);

		return {
			unsubscribe: () => {
				subscription.unsubscribe();
				this.accounts.unlock(accountId);
			}
		};
	}
	removedItem(type: 'events' | 'ponies' | 'accounts' | 'auths' | 'origins', id: string) {
		if (type === 'accounts') {
			this.accounts.removed(id);
		} else if (type === 'origins') {
			this.origins.removed(id);
		} else if (type === 'auths') {
			this.auths.removed(id);
		} else if (type === 'ponies') {
			this.ponies.removed(id);
		} else {
			console.warn(`Unhandled removedItem for type: ${type}`);
		}
	}
	async removeOriginsFromAccount(accountId: string, ips?: string[]) {
		const account = await this.accounts.get(accountId);

		if (account) {
			if (ips) {
				remove(account.origins, o => includes(ips, o.ip));
			} else if (account.origins.length) {
				account.origins = [];
			}
		}
	}
	async subscribeToAccountAuths(accountId: string, listener: ListListener<string>) {
		const account = await this.accounts.get(accountId);

		if (account) {
			if (!account.auths) {
				const auths = await this.auths.fetch({ account: account._id });
				account.auths = auths;
			}
			if (!account.authsList) {
				account.authsList = new ObservableList(account.auths, a => a._id);
			}
			return this.lockAccount(accountId, account.authsList!.subscribe(listener));
		} else {
			return undefined;
		}
	}
	async subscribeToAccountOrigins(accountId: string, listener: ListListener<OriginInfoBase>) {
		const account = await this.accounts.get(accountId);

		if (account) {
			if (!account.originsList) {
				account.originsList = new ObservableList<OriginInfoBase, OriginInfoBase>(account.origins, ({country,ip,last}) => ({ country, ip, last }));
			}

			return this.lockAccount(accountId, account.originsList.subscribe(listener));
		}

		return undefined;
	}
	async subscribeToAccountPonies(accountId: string, listener: ListListener<PonyIdDateName>) {
		const account = await this.accounts.get(accountId);

		if (account) {
			if (!account.ponies) {
				const ponies = await this.ponies.fetch({ account: account._id });
				account.ponies = ponies;
			}

			if (!account.poniesList) {
				account.poniesList = new ObservableList(
					account.ponies!, p => ({ id: p._id, name: p.name, date: p.lastUsed ? p.lastUsed.getTime() : 0 }));
			}

			return this.lockAccount(accountId, account.poniesList.subscribe(listener));
		}

		return undefined;
	}
	subscribeToSuspicious(listener: Listener<SuspiciousMessage>): Subscription {
		this.susSubscriptions.push(listener);
		return {
			unsubscribe: () => {
				removeItem(this.susSubscriptions, listener);
			}
		};
	}
	cleanupAuth(accountId: string) {
		const account = this.accounts.getFromCache(accountId);

		if (account && account.auths && !account.authsList?.hasSubscribers()) {
			const auths = account.auths;
			account.auths = undefined;
			account.authsList = undefined;
			for (const auth of auths) {
				this.auths.suggestCacheRemove(auth._id);
			}
		}
	}
	cleanupOriginsList(accountId: string) {
		const account = this.accounts.getFromCache(accountId);

		if (account && account.originsList && !account.originsList.hasSubscribers()) {
			account.originsList = undefined;
		}
	}
	cleanupPoniesList(accountId: string) {
		const account = this.accounts.getFromCache(accountId);

		if (account && account.ponies && account.poniesList && !account.poniesList.hasSubscribers()) {
			const ponies = account.ponies;
			account.ponies = undefined;
			account.poniesList = undefined;

			for (const pony of ponies) {
				this.cleanupPony(pony._id);
			}
		}
	}
	async cleanupPony(ponyId: string) {
		const pony = await this.ponies.get(ponyId);

		if (pony && !this.ponies.hasSubscriptions(ponyId)) {
			const account = await this.accounts.get(pony.account);

			if (!account || !account.ponies) {
				this.ponies.discard(ponyId);
			}
		}
	}
	//private duplicateFilter = createPotentialDuplicatesFilter(id => this.browserIdMap.get(id));
	private accountsForPotentialDuplicatesCheck = new Set<string>();
	clearPotentialDuplicates() {
		this.accountsForPotentialDuplicatesCheck.clear();
	}
	async mergePotentialDuplicates() {
		const start = Date.now();
		//const duplicateFilter = this.duplicateFilter;
		const reporter = createReporter({ id: 'login' } as ServerConfig).mod;

		for (const id of this.accountsForPotentialDuplicatesCheck) {
			this.accountsForPotentialDuplicatesCheck.delete(id);
			const account = await this.getAccount(id);

			if (account) {
				const threshold = fromNow(-1 * HOUR).getTime();
				const duplicates = (await getPotentialDuplicates(account, async id => getAccountsByBrowserId(id)))
					.filter(a => a.createdAt && a.createdAt.getTime() < threshold);

				if (duplicates.length) {
					const server = getLoginServer('login');
					const duplicate = duplicates[0];
					const accountIsOlder = account.lastVisit && duplicate.lastVisit
						&& account.lastVisit.getTime() < duplicate.lastVisit.getTime();
					const accountId = accountIsOlder ? duplicate._id : account._id;
					const withId = accountIsOlder ? account._id : duplicate._id;
					logPerformance(`mergePotentialDuplicates (${Date.now() - start}ms) [yes]`);
					await server.api.mergeAccounts(accountId, withId, `by server`, false, true);
					reporter.other('Auto Merge', `${accountId} merged with ${withId}`, false);
					return accountId;
				}
			}
		}

		logPerformance(`mergePotentialDuplicates (${Date.now() - start}ms) [no]`);
		return undefined;
	}
	private getAccount(id: string | undefined) {
		return id ? this.accounts.get(id) : undefined;
	}
	private async assignAccount<T extends { account?: string; }>(item: T, unassigned: T[], action: (account: Account) => void) {
		const account = await this.getAccount(item.account);

		if (account) {
			action(account);
		} else {
			pushUniq(unassigned, item);
		}
	}
	private assignItems<T extends { account?: string; }>(unassigned: T[], push: (account: Account, item: T) => void) {
		remove(unassigned, async item => {
			const account = item.account && await this.getAccount(item.account);

			if (account) {
				push(account, item);
				return true;
			} else {
				return false;
			}
		});
	}
	private createUpdater<T extends { account?: string; }>(
		{ add, remove }: {
			remove: (account: Account, item: T) => void;
			add: (account: Account | undefined, item: T) => void;
		}
	) {
		return async (oldItem: T, newItem: T) => {
			const oldAccountId = oldItem.account;
			const newAccountId = newItem.account;

			Object.assign(oldItem, newItem);

			if (oldAccountId !== newAccountId) {
				const oldAccount = await this.getAccount(oldAccountId);
				const newAccount = await this.getAccount(newAccountId);

				if (oldAccount) {
					remove(oldAccount, oldItem);
				}

				add(newAccount, oldItem);
			}
		};
	}
}
