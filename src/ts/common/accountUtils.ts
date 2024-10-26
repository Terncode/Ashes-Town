import {
	BASE_CHARACTER_LIMIT, ADDITIONAL_CHARACTERS_PAST_SUPPORTER, ADDITIONAL_CHARACTERS, SupporterTier
} from './constants';
import { AccountDataFlags, RoleState } from './interfaces/interfaces';
import { getSupData, hasFlag } from './utils';

export interface AccountRoles {
	roles?: string[] | undefined;
}

export interface AccountSupporter extends AccountRoles {
	supporter?: number;
	supporterInvited?: boolean;
	flags?: AccountDataFlags;
}

export function hasRole(account: AccountRoles | undefined, role: string): boolean {
	return !!(account && account.roles && account.roles.indexOf(role) !== -1);
}

export function isAdmin(account: AccountRoles): boolean {
	return hasRole(account, 'admin') || hasRole(account, 'superadmin');
}

export function isMod(account: AccountRoles): boolean {
	return hasRole(account, 'mod') || isAdmin(account);
}

export function isDev(account: AccountRoles): boolean {
	return hasRole(account, 'dev');
}

export function isDevRU(account: AccountRoles): boolean {
	return hasRole(account, 'devRU');
}

export function isQA(account: AccountRoles): boolean {
	return hasRole(account, 'qa');
}

export function getModState(account: AccountRoles): RoleState {
	if (hasRole(account, 'superadmin')) {
		return RoleState.SuperAdmin;
	} else if (hasRole(account, 'admin')) {
		return RoleState.Admin;
	} else if (hasRole(account, 'mod')) {
		return RoleState.Mod;
	} else if (hasRole(account, 'op')) {
		return RoleState.Op;
	}
	return RoleState.None;
}


export function meetsRequirement(account: AccountSupporter, req: string | undefined): boolean {
	return !req || hasRole(account, req) || meetsSupporterRequirement(account, req);
}

function meetsSupporterRequirement(account: AccountSupporter, req: string): boolean {
	const level = account.supporter || -0xF;
	const modOrDev = isMod(account) || isDev(account) || isDevRU(account);

	if (req === 'inv') {
		return modOrDev || level >= 1 || !!account.supporterInvited;
	} else if (req === 'sup1') {
		return modOrDev || level >= 1;
	} else if (req === 'sup2') {
		return modOrDev || level >= 2;
	} else if (req === 'sup3') {
		return modOrDev || level >= 3;
	} else {
		return false;
	}
}

export function getCharacterLimit(account: AccountSupporter) {
	getSupData(ADDITIONAL_CHARACTERS, account.supporter);
	switch (account.supporter ?? -0xFF) {
		case SupporterTier.SupporterTier0:
		case SupporterTier.SupporterTier1:
		case SupporterTier.SupporterTier2:
		case SupporterTier.SupporterTier3: {
			return BASE_CHARACTER_LIMIT + getSupData(ADDITIONAL_CHARACTERS, account.supporter);
		}
		default:
			if (hasFlag(account.flags, AccountDataFlags.PastSupporter)) {
				return BASE_CHARACTER_LIMIT + ADDITIONAL_CHARACTERS_PAST_SUPPORTER;
			} else {
				return BASE_CHARACTER_LIMIT;
			}
	}
}

export function getSupporterInviteLimit(account: AccountSupporter) {
	if (isMod(account) || isDev(account) || isDevRU(account)) {
		return 100;
	} else {
		switch (account.supporter) {
			case 1: return 1;
			case 2: return 5;
			case 3: return 10;
			default: return 0;
		}
	}
}
