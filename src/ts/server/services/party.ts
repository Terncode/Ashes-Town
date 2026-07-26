import { Subject } from 'rxjs';
import { remove } from 'lodash';
import { PartyFlags, NotificationFlags } from '../../common/interfaces/interfaces';
import { AccountFlags } from '../../common/interfaces/adminInterfaces';
import { removeItem, hasFlag, includes, isNullUndefined, getSupData, delay } from '../../common/utils';
import { PARTY_LIMIT, HOUR, SECOND, PARTY_LEADER_TIMEOUT } from '../../common/constants';
import { ServerParty, IClient, MapUsage, IClientService, PartyPVPState, ServerPartyMember } from '../serverInterfaces';
import { NotificationService } from './notification';
import { ActionLimiter, LimiterResult } from './actionLimiter';
import { saySystem } from '../chat';
import { isFriend } from './friends';
import { setMapLimits } from '../serverMap';
import { lReachedInviteRejectionLimit, lCannotInvite, lYouNeedToBePartyLeader, lPartyIsFull,
	lAlreadyInAParty, lAlreadyInvited, lTooManyPendingInvites, lPartyNotification, lNotInTheParty,
	lCannotInviteToPvpWhileInvites, lPVPActivationIn, lPVPEnabled, lPVPDisabled, lPartyNotificationPvp,
	lAllPartyMembersMustHaveAtLeastSupporter,
	lCannotInviteWhenPvpIsActive,
	lInviteRejectedBecauseOfPVP} from '../../common/localization/langParty';
import { lPlayerIsOffline } from '../localization/langMisc';
import { isHiddenBy } from '../playerUtils';
import { encodeAnnouncement, encodePartyHealthUpdate, encodePartyNormal, encodePartyPvp, encodePartyPvpUpdate } from '../../common/encoders/partyEncoder';
import { AudioSprite } from '../../generated/audioFiles';

export const INVITE_LIMIT = 5;
export const INVITE_REJECTED_LIMIT = 5;
export const INVITE_REJECTED_TIMEOUT = 1 * HOUR;


function toPartyMember(client: IClient, pending: boolean, leader: boolean): [number, PartyFlags] {
	const flags = (pending ? PartyFlags.Pending : 0)
		| (leader ? PartyFlags.Leader : 0)
		| (client.offline ? PartyFlags.Offline : 0);

	return [client.pony.id, flags];
}

function findClientInParties(parties: ServerParty[], accountId: string) {
	for (const party of parties) {
		for (let index = 0; index < party.members.length; index++) {
			if (party.members[index].client.accountId === accountId) {
				return { party, index };
			}
		}
	}

	return { party: undefined, index: 0 };
}

export class PartyService implements IClientService {
	parties: ServerParty[] = [];
	partyChanged = new Subject<IClient>();
	private id = 0;
	private limiter = new ActionLimiter(INVITE_REJECTED_TIMEOUT, INVITE_REJECTED_LIMIT);
	constructor(
		private notificationService: NotificationService,
		private reportInviteLimit: (client: IClient) => void,
	) {
	}
	dispose() {
		this.limiter.dispose();
	}
	clientConnected(client: IClient) {
		const { party, index } = findClientInParties(this.parties, client.accountId);

		if (party) {
			const existing = party.members[index];
			party.members[index].client = client;

			if (party.leader.accountId === existing.client.accountId) {
				party.leader = client;
				this.clearLeaderTimeout(party);
			}

			existing.client.party = undefined;
			existing.client.offlineAt = new Date();

			client.party = party;
			this.sendPartyUpdateToAll(party);
		}
	}
	clientDisconnected(client: IClient) {
		const party = client.party;

		if (party) {
			this.sendPartyUpdateToAll(party);

			if (party.leader !== client)
				return;

			this.clearLeaderTimeout(party);
			party.leaderTimeout = setTimeout(() => {
				const newLeader = party.members.find(c => c.client !== client && !c.client.offline);

				if (newLeader) {
					this.promoteLeader(client, newLeader.client);
				} else {
					const sortedClients = party.members.sort((c1, c2) => (c1.client.supporter ?? -0xf) < (c2.client.supporter ?? -0xf) ? 1 : -1);
					const highSupport = sortedClients[0];
					if (highSupport && !isNullUndefined(highSupport.client.supporter)) {
						party.leaderTimeout = setTimeout(() => {
							const online = party.members.find(c => !c.client.offline);
							if (online) {
								this.promoteLeader(party.leader, online.client);
								return;
							}
							this.destroyParty(party);
						}, this.getLeaderTimeout(highSupport.client));
					} else {
						this.destroyParty(party);
					}
				}
			}, this.getLeaderTimeout(party.leader));
		} else {
			const pendingParty = this.parties.find(p => p.pending.some(x => x.client === client));

			if (pendingParty) {
				remove(pendingParty.pending, x => x.client === client);
				this.sendPartyUpdateToAll(pendingParty);
			}
		}
	}
	resetScore(client: IClient) {
		const party = client.party;

		if (!party || party.leader !== client)
			return;

		if (party.pvp !== PartyPVPState.Active)
			return;

		for (const member of party.members) {
			member.deaths = 0;
			member.kills = 0;
		}
		this.sendPartyUpdateToAll(party);
	}

	async setPvp(client: IClient, state: boolean) {
		const party = client.party;

		if (!party || party.leader !== client)
			return;

		if ((party.pvp === PartyPVPState.Active && state) || (party.pvp === PartyPVPState.None && !state))
			return;

		if (party.pvp === PartyPVPState.Activating)
			return;

		if (party.pending.length && state) {
			return saySystem(client, client.localization.get(lCannotInviteToPvpWhileInvites));
		}

		if (state && party.members.some(m => (m.client.supporter ?? -0xF) < 2 )) {
			return saySystem(client, client.localization.get(lAllPartyMembersMustHaveAtLeastSupporter));
		}

		if (state) {
			party.pvp = PartyPVPState.Activating;
			this.announcePvp(party, true);
			let countDown = 3;

			const update = async () => {
				if (countDown > 0 && includes(this.parties, party)) {
					for (const { client } of party.members) {
						if (!client.offline) {
							const msg = client.localization.get(lPVPActivationIn).replace('$SECONDS', countDown.toString());
							saySystem(client, msg);
						}
					}
					countDown--;
					await delay(SECOND);
					return true;
				}
				return false;
			};
			while (await update()) {}
			for (const { client } of party.members) {
				if (!client.offline) {
					const msg = client.localization.get(lPVPEnabled);
					saySystem(client, msg);
				}
			}
			party.pvp = PartyPVPState.Active;
			this.sendPartyUpdateToAll(party);
		} else {
			party.pvp = PartyPVPState.None;
			for (const { client } of party.members) {
				if (!client.offline) {
					const msg = client.localization.get(lPVPDisabled);
					saySystem(client, msg);
				}
			}

			this.announcePvp(party, false);
		}
	}

	announcePvp(party: ServerParty, on: boolean) {
		const buffer = encodeAnnouncement(on);
		for (const { client } of party.members) {
			client.updateParty(buffer);
		}
	}
	remove(leader: IClient, client: IClient) {
		const party = leader.party;

		if (!party || party.leader !== leader)
			return;

		const existing = party.members.find(c => c.client === client);
		if (existing) {
			removeItem(party.members, existing);
			client.party = undefined;

			const newLeader = party.members.find(c => c.client !== client && !c.client.offline) || party.members[0];
			if (party.leader === client && newLeader) {
				party.leader = newLeader.client;
				this.clearLeaderTimeout(party);
			}

			client.updateParty(undefined);
			this.sendPartyUpdateToAll(party);
			this.partyChanged.next(client);
		} else {
			const pending = party.pending.find(p => p.client === client);

			if (pending) {
				leader.reporter.systemLog(`Invite cancelled for [${client.accountId}]`);
				removeItem(party.pending, pending);
				this.notificationService.removeNotification(pending.client, pending.notificationId);
				this.sendPartyUpdateToAll(party);
				this.countReject(leader);
			}
		}

		this.cleanupParty(party);
	}
	invite(leader: IClient, client: IClient) {
		let party = leader.party;

		const can = this.limiter.canExecute(leader, client);

		if (can === LimiterResult.LimitReached) {
			return saySystem(leader, leader.localization.get(lReachedInviteRejectionLimit));
		} else if (can !== LimiterResult.Yes) {
			return saySystem(leader, leader.localization.get(lCannotInvite));
		}

		if (client.shadowed)
			return saySystem(leader, leader.localization.get(lCannotInvite));

		if (hasFlag(leader.account.flags, AccountFlags.BlockPartyInvites))
			return saySystem(leader, leader.localization.get(lCannotInvite));

		if (party && party.leader !== leader)
			return saySystem(leader, leader.localization.get(lYouNeedToBePartyLeader));

		if (party && (party.members.length + party.pending.length) >= PartyService.getPartyLimit(leader))
			return saySystem(leader, leader.localization.get(lPartyIsFull));

		if (client.party)
			return saySystem(leader, leader.localization.get(lAlreadyInAParty));

		if (party && party.pvp !== PartyPVPState.None) {
			return saySystem(leader, leader.localization.get(lCannotInviteWhenPvpIsActive));
		}
		if (party && party.pending.some(p => p.client === client))
			return saySystem(leader, leader.localization.get(lAlreadyInvited));

		if (client.accountSettings.ignorePartyInvites && !isFriend(client, leader))
			return saySystem(leader, leader.localization.get(lCannotInvite));

		if (this.parties.reduce((sum, p) => sum + p.pending.filter(x => x.client === client).length, 0) >= INVITE_LIMIT)
			return saySystem(leader, leader.localization.get(lTooManyPendingInvites));

		const partyExisted = !!leader.party;

		if (!partyExisted) {
			party = this.createParty(leader);
		}

		if (!party)
			throw new Error(`Party not created`);

		const notificationId = this.addInviteNotification(client, leader, party);

		if (!notificationId) {
			if (!partyExisted) {
				leader.party = undefined;
				removeItem(this.parties, party);
			}

			return saySystem(leader, leader.localization.get(lCannotInvite));
		}

		party.pending.push({ client, notificationId });
		this.sendPartyUpdateToAll(party);
		leader.reporter.systemLog(`Invite to party [${client.accountId}]`);

		if (!partyExisted) {
			this.partyChanged.next(leader);
		}
	}
	leave(client: IClient) {
		if (client.party) {
			this.remove(client.party.leader, client);
		}
	}
	promoteLeader(leader: IClient, client: IClient) {
		const party = leader.party;

		if (!party)
			return;

		if (leader === client)
			return;

		if (client.offline)
			return saySystem(leader, leader.localization.get(lPlayerIsOffline));

		if (party.leader !== leader)
			return saySystem(leader, leader.localization.get(lYouNeedToBePartyLeader));

		if (!party.members.some(e => e.client === client))
			return saySystem(leader, leader.localization.get(lNotInTheParty));

		party.leader = client;
		this.clearLeaderTimeout(party);
		if (client.map.usage === MapUsage.Party) {
			setMapLimits(client.map, client);
		}
		this.sendPartyUpdateToAll(party);
	}
	cleanupParties() {
		const now = Date.now();
		const dateValidate = (c: IClient) => {
			if (isNullUndefined(c.supporter)) return true;
			if (c.offline && c.offlineAt) {
				return now > c.offlineAt.getTime() + this.getLeaderTimeout(c);
			}
			return true;
		};

		for (let i = this.parties.length - 1; i >= 0; i--) {
			const party = this.parties[i];
			if (party.members.every(c => c.client.offline && dateValidate(c.client))) {
				party.cleanup = party.cleanup || now;

				if ((now - party.cleanup) > (10 * SECOND)) {
					this.destroyParty(party);
				}
			} else if (party.cleanup !== undefined) {
				party.cleanup = undefined;
			}
		}
	}
	private getLeaderTimeout(leader: IClient) {
		return getSupData(PARTY_LEADER_TIMEOUT, leader.supporter);
	}
	static getPartyLimit(leader: IClient) {
		return getSupData(PARTY_LIMIT, leader.supporter);
	}

	private createPartyMember(client: IClient): ServerPartyMember {
		return {
			client,
			deaths: 0,
			kills: 0,
		};
	}

	private sendPvpUpdate(party: ServerParty, partyMember: ServerPartyMember, killedBy?: IClient) {
		const update = encodePartyPvpUpdate(partyMember.client.pony.id, partyMember.deaths, partyMember.kills, killedBy?.pony.id);
		for (const { client } of party.members) {
			if (!client.offline) {
				client.updateParty(update);
			}
		}
	}

	private sendHealthUpdate(party: ServerParty, partyMember: ServerPartyMember) {
		const update = encodePartyHealthUpdate(partyMember.client.pony.id, partyMember.client.health.current);
		for (const { client } of party.members) {
			if (!client.offline && !client.pony.region?.subClients.includes(partyMember.client)) {
				client.updateParty(update);
			}
		}
	}

	private createParty(leader: IClient) {
		const party: ServerParty = {
			id: `party-${this.id++}`,
			pvp: PartyPVPState.None,
			onDeath: (killed, by) => {
				if (party.pvp !== PartyPVPState.Active)
					return;

				const killedMember = party.members.find(c => c.client === killed);
				if (killedMember) {
					killedMember.deaths++;
					this.sendPvpUpdate(party, killedMember);
					if (by) {
						const killer = party.members.find(c => c.client === by);
						if (killer) {
							killer.kills++;
							this.sendPvpUpdate(party, killedMember, killer.client);
							this.sendPvpUpdate(party, killer);
						} else {
							this.sendPvpUpdate(party, killedMember);
						}
					} else {
						this.sendPvpUpdate(party, killedMember);
					}
				}
			},
			onHealthUpdate: client => {
				const healthUpdate = party.members.find(c => c.client === client);
				if (healthUpdate) {
					this.sendHealthUpdate(party, healthUpdate);
				}
			},
			leader,
			members: [this.createPartyMember(leader)],
			pending: [],
		};
		leader.party = party;
		this.parties.push(party);
		return party;
	}
	private clearLeaderTimeout(party: ServerParty) {
		clearTimeout(party.leaderTimeout);
		party.leaderTimeout = undefined;
	}
	private destroyParty(party: ServerParty) {
		this.clearLeaderTimeout(party);
		const clients = party.members;
		clients.forEach(c => c.client.party = undefined);
		clients.forEach(c => c.client.updateParty(undefined));
		party.pending.forEach(p => this.notificationService.removeNotification(p.client, p.notificationId));
		party.members = [];
		party.pending = [];
		removeItem(this.parties, party);
		clients.forEach(c => this.partyChanged.next(c.client));
	}
	private sendPartyUpdate(client: IClient, party: ServerParty) {
		if (party.pvp === PartyPVPState.None) {
			const clients = party.members.map(c => toPartyMember(c.client, false, c.client === party.leader));
			const pending = party.pending.map(c => toPartyMember(c.client, true, false));
			client.updateParty(encodePartyNormal(clients, pending));
		} else {
			const clients = party.members.map(c => [...toPartyMember(c.client, false, c.client === party.leader), c.deaths, c.kills, c.client.health.current]) as [number, PartyFlags, number, number, number][];
			const pending = party.pending.map(c => toPartyMember(c.client, true, false));
			client.updateParty(encodePartyPvp(clients, pending));
		}

	}
	private sendPartyUpdateToAll(party: ServerParty) {
		party.members
			.filter(c => !c.client.offline)
			.forEach(c => this.sendPartyUpdate(c.client, party));
	}
	private cleanupParty(party: ServerParty) {
		if (party.members.length === 0 || (party.members.length + party.pending.length) <= 1) {
			this.destroyParty(party);
		}
	}
	private acceptInvitation(party: ServerParty, client: IClient, invitedBy: IClient) {
		const removed = remove(party.pending, p => p.client === client)[0];

		if (party && party.pvp !== PartyPVPState.None) {
			return saySystem(client, client.localization.get(lInviteRejectedBecauseOfPVP));
		}

		if (!client.party && removed) {
			if (isHiddenBy(client, party.leader)) {
				party.leader.reporter.systemLog(`Party join failed because leader is hiding invited player`);
				return;
			}

			party.leader.reporter.systemLog(`Invite accepted by [${client.accountId}]`);
			party.members.push(this.createPartyMember(client));
			client.party = party;
			this.notificationService.removeNotification(client, removed.notificationId);
			this.sendPartyUpdateToAll(party);

			this.parties
				.filter(p => p.pending.some(x => x.client === client))
				.forEach(p => this.rejectInvitation(p, client, invitedBy));

			this.partyChanged.next(client);
		}
	}
	private rejectInvitation(party: ServerParty, client: IClient, invitedBy: IClient) {
		const removed = remove(party.pending, p => p.client === client)[0];

		if (removed) {
			party.leader.reporter.systemLog(`Invite rejected by [${client.accountId}]`);
			this.notificationService.removeNotification(client, removed.notificationId);
			this.sendPartyUpdateToAll(party);
			this.cleanupParty(party);
			this.countReject(invitedBy);
		}
	}
	private countReject(invitedBy: IClient) {
		const count = this.limiter.count(invitedBy);

		if (count >= INVITE_REJECTED_LIMIT) {
			this.reportInviteLimit(invitedBy);
		}
	}
	private addInviteNotification(client: IClient, leader: IClient, party: ServerParty) {
		return this.notificationService.addNotification(client, {
			id: 0,
			sender: leader,
			name: leader.pony.name || '',
			entityId: leader.pony.id,
			sound: AudioSprite.EventNotificationPingAdminnotification,
			message: party.pvp === PartyPVPState.Active ? client.localization.get(lPartyNotificationPvp) : client.localization.get(lPartyNotification),
			flags: NotificationFlags.Accept | NotificationFlags.Reject | NotificationFlags.Ignore |
				(client.pony.nameBad ? NotificationFlags.NameBad : 0),
			accept: () => this.acceptInvitation(party, client, leader),
			reject: () => this.rejectInvitation(party, client, leader),
		});
	}
}
