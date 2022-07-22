import { NotificationFlags, FriendStatusFlags, FriendStatusData } from '../../common/interfaces';
import { HOUR, FRIENDS_LIMIT } from '../../common/constants';
import { AccountFlags } from '../../common/adminInterfaces';
import { hasFlag } from '../../common/utils';
import { IClient } from '../serverInterfaces';
import { addFriend, removeFriend } from '../accountUtils';
import { saySystem } from '../chat';
import { logger } from '../logger';
import { NotificationService } from './notification';
import { ActionLimiter, LimiterResult } from './actionLimiter';
import { isHiddenBy, updateEntityPlayerState } from '../playerUtils';
import { getEntityName } from '../entityUtils';
import { DefinedLocalization } from '../../common/localization';

export const PENDING_LIMIT = 2;
export const REJECTED_LIMIT = 5;
export const REJECTED_TIMEOUT = 2 * HOUR;

const lRejectionLimitReached = DefinedLocalization.define({
	default: 'Reached request rejection limit',
	// ru: ''
});
const lCannotSendRequest = DefinedLocalization.define({
	default: 'Cannot send request',
	// ru: ''
});

const lAlreadySentRequest = DefinedLocalization.define({
	default: 'Already sent request',
	// ru: ''
});

const lTooManyPendingRequests = DefinedLocalization.define({
	default: 'Too many pending requests',
	// ru: ''
});


const lTargetPlayerFriendListIsFull = DefinedLocalization.define({
	default: 'Target player friend list is full',
	// ru: ''
});

const lYourFriendListIsFull = DefinedLocalization.define({
	default: 'Your friend list is full',
	// ru: ''
});

const lAlreadyOnFriendsList = DefinedLocalization.define({
	default: 'Already on friends list',
	// ru: ''
});

const lFriendRequestSentTo = DefinedLocalization.define({
	default: 'Friend request sent to $NAME',
	// ru: ''
});

const lFriendRequestAcceptedBy = DefinedLocalization.define({
	default: 'Friend request accepted by $NAME',
	// ru: ''
});

const lFriendRequestRejectedBy = DefinedLocalization.define({
	default: 'Friend request rejected by $NAME',
	// ru: ''
});

const lFriendRequestNotification = DefinedLocalization.define({
	default: `<div class="text-friends"><b>Friend request</b></div><b>#NAME#</b> wants to add you to their friends`,
	//ru: `<div class="text-friends"><b> RUSSIAN TEXT </b></div><b>#NAME#</b> RUSSIAN TEXT` // Keep formatting
});

export function isFriend(client: IClient, friend: IClient) {
	return client.friends.has(friend.accountId);
}

export function isOnlineFriend(client: IClient, friend: IClient) {
	return client.friends.has(friend.accountId) && !friend.accountSettings.hidden;
}

export function toFriendOnline(client: IClient): FriendStatusData {
	return {
		accountId: client.accountId,
		accountName: client.accountName,
		status: FriendStatusFlags.Online,
		entityId: client.pony.id,
		crc: client.pony.crc,
		name: client.pony.name,
		nameBad: client.pony.nameBad,
		info: client.pony.infoSafe,
	};
}

export function toFriendOffline(client: IClient): FriendStatusData {
	return {
		accountId: client.accountId,
		accountName: client.accountName,
		status: FriendStatusFlags.None,
		entityId: 0,
	};
}

export function toFriendRemove(client: IClient): FriendStatusData {
	return {
		accountId: client.accountId,
		status: FriendStatusFlags.Remove,
	};
}

export function toFriend(client: IClient): FriendStatusData {
	if (client.isConnected) {
		return toFriendOnline(client);
	} else {
		return toFriendOffline(client);
	}
}

export class FriendsService {
	private limiter = new ActionLimiter(REJECTED_TIMEOUT, REJECTED_LIMIT);
	private pending = new Map<string, Set<string>>();
	constructor(
		private notificationService: NotificationService,
		private reportInviteLimit: (client: IClient) => void
	) {
	}
	dispose() {
		this.limiter.dispose();
	}
	clientDisconnected(client: IClient) {
		for (const key of Array.from(this.pending.keys())) {
			const pending = this.pending.get(key)!;
			pending.delete(client.accountId);

			if (!pending.size) {
				this.pending.delete(key);
			}
		}
	}
	remove(client: IClient, friend: IClient) {
		removeFriend(client.accountId, friend.accountId).catch(e => logger.error(e));
		client.friends.delete(friend.accountId);
		client.friendsCRC = undefined;
		friend.friends.delete(client.accountId);
		friend.friendsCRC = undefined;
		client.reporter.systemLog(`Removed friend [${friend.accountId}]`);
		client.updateFriends([{ accountId: friend.accountId, status: FriendStatusFlags.Remove }], false);
		friend.updateFriends([{ accountId: client.accountId, status: FriendStatusFlags.Remove }], false);
		updateEntityPlayerState(client, friend.pony);
		updateEntityPlayerState(friend, client.pony);
	}
	removeByAccountId(client: IClient, friendAccountId: string) {
		removeFriend(client.accountId, friendAccountId).catch(e => logger.error(e));
		client.friends.delete(friendAccountId);
		client.friendsCRC = undefined;
		client.reporter.systemLog(`Removed friend [${friendAccountId}]`);
		client.updateFriends([{ accountId: friendAccountId, status: FriendStatusFlags.Remove }], false);
	}
	add(client: IClient, target: IClient) {
		const can = this.limiter.canExecute(client, target);

		if (can === LimiterResult.LimitReached) {
			return saySystem(client, client.localization.get(lRejectionLimitReached));
		} else if (can !== LimiterResult.Yes) {
			return saySystem(client, client.localization.get(lCannotSendRequest));
		}

		const pending = this.pending.get(client.accountId) || new Set();

		if (pending.has(target.accountId))
			return saySystem(client, client.localization.get(lAlreadySentRequest));

		if (isFriend(client, target))
			return saySystem(client, client.localization.get(lAlreadyOnFriendsList));

		if (client.friends.size >= this.getFriendsListLimit(client))
			return saySystem(client, client.localization.get(lYourFriendListIsFull));

		if (target.friends.size >= this.getFriendsListLimit(target))
			return saySystem(client, client.localization.get(lTargetPlayerFriendListIsFull));

		if (hasFlag(client.account.flags, AccountFlags.BlockFriendRequests))
			return saySystem(client, client.localization.get(lCannotSendRequest));

		if (target.accountSettings.ignoreFriendInvites)
			return saySystem(client, client.localization.get(lCannotSendRequest));

		if (pending.size >= PENDING_LIMIT)
			return saySystem(client, client.localization.get(lTooManyPendingRequests));

		const notificationId = this.addInviteNotification(client, target);

		if (!notificationId) {
			return saySystem(client, client.localization.get(lCannotSendRequest));
		}

		pending.add(target.accountId);
		this.pending.set(client.accountId, pending);
		client.reporter.systemLog(`Friend request [${target.accountId}]`);

		saySystem(client, client.localization.get(lFriendRequestSentTo).replace(/\$NAME/g, getEntityName(target.pony, client) || ''));
	}
	private getFriendsListLimit(client: IClient) {
		if (client.supporterData) {
			switch (client.supporterData.actualLevel) {
				//case 1:
				//	return FRIENDS_LIMIT.sup1;
				case 3:
					return FRIENDS_LIMIT.sup2;
				case 4:
					return FRIENDS_LIMIT.sup3;
			}
		}
		return FRIENDS_LIMIT.default;
	}

	private acceptInvitation(client: IClient, friend: IClient, notificationId: number) {
		if (isHiddenBy(client, friend)) {
			this.removePending(client, friend);
			client.reporter.systemLog(`Friend request failed due to being hidden`);
			saySystem(client, client.localization.get(lFriendRequestRejectedBy).replace(/\$NAME/g, getEntityName(friend.pony, client) || ''));
			return;
		}

		client.reporter.systemLog(`Friend request accepted by [${friend.accountId}]`);
		saySystem(client, client.localization.get(lFriendRequestAcceptedBy).replace(/\$NAME/g, getEntityName(friend.pony, client) || ''));

		addFriend(client.accountId, friend.accountId)
			.catch(e => {
				if (e.message !== `Friend request already exists`) {
					logger.error(e);
				}
			});

		client.friends.add(friend.accountId);
		client.friendsCRC = undefined;
		friend.friends.add(client.accountId);
		friend.friendsCRC = undefined;
		this.removePending(client, friend);
		this.notificationService.removeNotification(friend, notificationId);
		client.updateFriends([toFriend(friend)], false);
		friend.updateFriends([toFriend(client)], false);
		updateEntityPlayerState(client, friend.pony);
		updateEntityPlayerState(friend, client.pony);
	}
	private rejectInvitation(client: IClient, friend: IClient, notificationId: number) {
		client.reporter.systemLog(`Friend request rejected by [${friend.accountId}]`);

		saySystem(client, client.localization.get(lFriendRequestRejectedBy).replace(/\$NAME/g, getEntityName(friend.pony, client) || ''));
		this.removePending(client, friend);
		this.notificationService.removeNotification(friend, notificationId);
		this.countReject(client);
	}
	private removePending(client: IClient, friend: IClient) {
		const pending = this.pending.get(client.accountId);

		if (pending) {
			pending.delete(friend.accountId);

			if (pending.size === 0) {
				this.pending.delete(client.accountId);
			}
		}
	}
	private countReject(invitedBy: IClient) {
		const count = this.limiter.count(invitedBy);

		if (count >= REJECTED_LIMIT) {
			this.reportInviteLimit(invitedBy);
		}
	}
	private addInviteNotification(client: IClient, friend: IClient) {
		const notificationId = this.notificationService.addNotification(friend, {
			id: 0,
			sender: client,
			name: client.pony.name || '',
			entityId: client.pony.id,
			message: friend.localization.get(lFriendRequestNotification),
			flags: NotificationFlags.Accept | NotificationFlags.Reject | NotificationFlags.Ignore |
				(client.pony.nameBad ? NotificationFlags.NameBad : 0),
			accept: () => this.acceptInvitation(client, friend, notificationId),
			reject: () => this.rejectInvitation(client, friend, notificationId),
		});

		return notificationId;
	}
}
