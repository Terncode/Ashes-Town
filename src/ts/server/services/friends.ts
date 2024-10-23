import { NotificationFlags, FriendStatusFlags, FriendStatusData } from '../../common/interfaces/interfaces';
import { HOUR, FRIENDS_LIMIT } from '../../common/constants';
import { AccountFlags } from '../../common/interfaces/adminInterfaces';
import { getSupData, hasFlag } from '../../common/utils';
import { IClient, IClientService } from '../serverInterfaces';
import { addFriend, removeFriend } from '../accountUtils';
import { saySystem } from '../chat';
import { logger } from '../logger';
import { NotificationService } from './notification';
import { ActionLimiter, LimiterResult } from './actionLimiter';
import { isHiddenBy, updateEntityPlayerState } from '../playerUtils';
import { getEntityName } from '../entityUtils';
import { lRejectionLimitReached, lCannotSendRequest, lAlreadySentRequest, lAlreadyOnFriendsList, lYourFriendListIsFull, lTargetPlayerFriendListIsFull, lTooManyPendingRequests, lFriendRequestSentTo, lFriendRequestRejectedBy, lFriendRequestAcceptedBy, lFriendRequestNotification } from '../localization/langFriends';
import { AudioSprite } from '../../generated/audioFiles';

export const PENDING_LIMIT = 2;
export const REJECTED_LIMIT = 5;
export const REJECTED_TIMEOUT = 2 * HOUR;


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
		__crc: client.pony.__crc,
		name: client.pony.name,
		nameBad: client.pony.nameBad,
		info: client.pony.infoSafe,
	};
}

export function toFriendOffline(client: IClient, mod: boolean): FriendStatusData {
	return {
		accountId: client.accountId,
		accountName: client.accountName,
		status: FriendStatusFlags.None,
		entityId: mod ? 0 : client.pony.id,
	};
}

export function toFriendRemove(client: IClient): FriendStatusData {
	return {
		accountId: client.accountId,
		status: FriendStatusFlags.Remove,
	};
}

export function toFriend(client: IClient, mod: boolean): FriendStatusData {
	if (client.isConnected()) {
		return toFriendOnline(client);
	} else {
		return toFriendOffline(client, mod);
	}
}

export class FriendsService implements IClientService {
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
		return getSupData(FRIENDS_LIMIT, client.supporter);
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
		client.updateFriends([toFriend(friend, !!client.mod)], false);
		friend.updateFriends([toFriend(client, !!friend.mod)], false);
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
		friend.playSound.notification(AudioSprite.EventNotificationPingFriendrequest);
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
