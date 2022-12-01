import { Component, Output, EventEmitter } from '@angular/core';
import { faCog, faUserFriends, faUserPlus, faUserCog, faCircle } from '../../../client/icons';
import { Model, Friend } from '../../services/model';
import { PonyTownGame } from '../../../client/game';
import { PlayerAction, Action, Pony, FakeEntity } from '../../../common/interfaces';
import { removeItem } from '../../../common/utils';
import { SettingsService } from '../../services/settingsService';
import * as lang from './../../../client/localization/langFriendsBox';
import { definedLocalization } from '../../../client/gameUtils';
import { symGameMap, symModelFriends, symPonyInfo } from '../../../common/symbols';
import { PONY_TYPE } from '../../../common/constants';

@Component({
	selector: 'friends-box',
	templateUrl: 'friends-box.pug',
	styleUrls: ['friends-box.scss'],
})
export class FriendsBox {
	readonly lang = lang;
	readonly friendsIcon = faUserFriends;
	readonly cogIcon = faCog;
	readonly addToPartyIcon = faUserPlus;
	readonly userOptionsIcon = faUserCog;
	readonly statusIcon = faCircle;
	private lastClick?: { friend: Friend, time: number };
	@Output() sendMessage = new EventEmitter<Friend>();
	removing?: Friend;
	constructor(private settings: SettingsService, private model: Model, private game: PonyTownGame) {
	}
	get friends() {
		return this.model[symModelFriends];
	}
	get hidden() {
		return !!this.settings.account.hidden;
	}
	toggleHidden() {
		this.settings.account.hidden = !this.settings.account.hidden;
		this.settings.saveAccountSettings(this.settings.account);
	}
	toggle() {
		this.removing = undefined;
	}
	sendMessageTo(friend: Friend) {
		this.sendMessage.emit(friend);
	}
	inviteToParty(friend: Friend) {
		this.game.send(server => server.playerAction(friend.entityId, PlayerAction.InviteToParty, undefined));
	}
	remove(friend: Friend) {
		this.removing = friend;
	}
	cancelRemove() {
		this.removing = undefined;
	}
	confirmRemove() {
		if (this.removing && this.model[symModelFriends]) {
			const { accountId } = this.removing;
			this.game.send(server => server.actionParam(Action.RemoveFriend, accountId));
			removeItem(this.model[symModelFriends]!, this.removing);
			this.removing = undefined;
		}
	}
	setStatus(status: string) {
		this.settings.account.hidden = status === 'invisible';
		this.settings.saveAccountSettings(this.settings.account);
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
	getPonyInfo(friend: Friend) {
		return friend[symPonyInfo];
	}
	friendClick(friend: Friend) {
		if (friend.online && this.lastClick && this.lastClick.friend === friend) {
			if (friend.entityId && Date.now() - this.lastClick.time < 250) {
				const pony = this.game[symGameMap].entitiesById.get(friend.entityId) as Pony;
				if (pony) {
					this.game.select(pony);
				} else {
					const pony = { fake: true, type: PONY_TYPE, id: friend.entityId, name: friend.name } as FakeEntity as any;
					this.game.select(pony);
				}
			}
			this.lastClick = undefined;
		} else {
			this.lastClick = { friend, time: Date.now()};
		}
	}
}
