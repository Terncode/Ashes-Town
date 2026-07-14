import { Component, HostListener, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { Action, PartyMember } from '../../../common/interfaces/interfaces';
import { PARTY_LIMIT, SupporterTier } from '../../../common/constants';
import { PonyTownGame } from '../../../client/game';
import { partyLeaderIcon, faCog, faEllipsisV, faSkull } from '../../../client/icons';
import { clamp } from '../../../common/utils';
import { isPartyLeader } from '../../../client/partyUtils';
import * as lang from '../../../common/localization/langParty';
import { definedLocalization } from '../../../client/gameUtils';

function visibleMembers(members: PartyMember[], max: number, start: number) {
	return members.length > max ? Math.max(max - (start > 0 ? 2 : 1), 1) : max;
}

const maxMembers = PARTY_LIMIT[SupporterTier.SupporterTier3] ?? 300;

@Component({
	selector: 'party-list',
	templateUrl: 'party-list.pug',
	styleUrls: ['party-list.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class PartyList implements OnInit, OnDestroy {
	readonly lang = lang;
	readonly ellipsisIcon = faEllipsisV;
	readonly leaderIcon = partyLeaderIcon;
	readonly cogIcon = faCog;
	readonly pvpIcon = faSkull;
	hidden = false;
	start = 0;
	maxMembers = maxMembers - 1;
	members: PartyMember[] = [];
	private subscription?: Subscription;
	constructor(private game: PonyTownGame) {

	}
	get pvp() {
		return !!this.game.__party?.pvp;
	}
	get hasParty() {
		return this.game.__party !== undefined;
	}
	get isLeader() {
		return isPartyLeader(this.game);
	}
	get hasMore() {
		return this.members.length > (this.start + this.visible);
	}
	get visible() {
		return visibleMembers(this.members, this.maxMembers, this.start);
	}
	get limit() {
		return this.start + this.visible;
	}
	ngOnInit() {
		this.subscription = this.game.onPartyUpdate.subscribe(() => this.update());
		this.resized();
	}
	ngOnDestroy() {
		this.subscription && this.subscription.unsubscribe();
	}
	isMe(member: PartyMember) {
		return this.game.__player && this.game.__player.id === member.id;
	}
	leave() {
		this.game.send(server => server.actionParam(Action.PartyLeave, null));
	}
	setPvp(value: boolean) {
		this.game.send(server => server.actionParam(Action.PartyPvp, value));
	}
	resetScore() {
		this.game.send(server => server.actionParam(Action.PartyResetScore, null));
	}
	update() {
		if (this.hasParty) {
			this.members = this.game.__party ? this.game.__party.members.filter(m => this.game.__party?.pvp ? true : !m.self) : [];
			while (this.start > 0 && this.members.length <= this.start) {
				this.start = 0;
			}
			const self = this.members.find(m => m.self);
			if (self) {
				const index = this.members.indexOf(self);
				if (index !== -1) {
					if (index !== 0) {
						this.members.splice(index, 1);
						this.members.unshift(self);
					}
				}

			}
		} else {
			this.members = [];
			this.start = 0;
		}
	}
	@HostListener('window:resize')
	resized() {
		const padding = 140 + 110;
		const max = clamp(Math.floor((window.innerHeight - padding) / 43), 0, maxMembers - 1);

		if (this.maxMembers !== max) {
			this.start = 0;
			this.maxMembers = max;
		}
	}
	next() {
		this.start += this.visible;
	}
	prev() {
		const max = this.members.length - 1;
		let start = 0;

		while (start < max && (start + visibleMembers(this.members, this.maxMembers, start)) !== this.start) {
			start++;
		}

		this.start = start;
	}

	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
