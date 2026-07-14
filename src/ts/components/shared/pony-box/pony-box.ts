import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { PlayerAction, Pony, EntityPlayerState, Entity, EntityFlags } from '../../../common/interfaces/interfaces';
import { getPaletteInfo } from '../../../client/pony';
import { Model } from '../../services/model';
import { PonyTownGame } from '../../../client/game';
import {
	partyLeaderIcon, faUserPlus, faUserTimes, faCheck, faMicrophoneSlash, faEyeSlash, faStar, faUserMinus,
	faUserCog, faComment,
	faExchangeAlt,
	faMoneyBillWave,
	faShoppingBasket
} from '../../../client/icons';
import { DAY, MAX_HEALTH, MAX_MONEY_TRANSFER } from '../../../common/constants';
import { isPonyInParty, isPartyLeader } from '../../../client/partyUtils';
import { getTag } from '../../../common/tags';
import { isIgnored, isHidden, isFriend, isNpc, getInteractBounds, entityInRange } from '../../../common/entities/entityUtils';
import { setFlag, clamp, missingFunction } from '../../../common/utils';
import { definedLocalization } from '../../../client/gameUtils';
import { pickEntitiesByRect } from '../../../common/bounds';
import * as lang from '../../../client/localization/langPonyBox';

@Component({
	selector: 'pony-box',
	templateUrl: 'pony-box.pug',
	styleUrls: ['pony-box.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class PonyBox {
	readonly lang = lang;
	readonly leaderIcon = partyLeaderIcon;
	readonly inviteIcon = faUserPlus;
	readonly removeIcon = faUserTimes;
	readonly cogIcon = faUserCog;
	readonly checkIcon = faCheck;
	readonly ignoreIcon = faMicrophoneSlash;
	readonly hideIcon = faEyeSlash;
	readonly starIcon = faStar;
	readonly addFriendIcon = faUserPlus;
	readonly removeFriendIcon = faUserMinus;
	readonly messageIcon = faComment;
	readonly tradeIcon = faExchangeAlt;
	readonly shopIcon = faShoppingBasket;
	readonly capsIcon = faMoneyBillWave;
	readonly npcFlag = EntityFlags.NPC;
	isIgnored = isIgnored;
	isFriend = isFriend;
	isNpc = isNpc;
	removingFriend = false;
	moneyCount = 1;
	private dateNow = Date.now();
	private lastCheck = false;
	sendingMoney = false;
	sendingConfirmTransaction = false;
	playerLastPos: {x: number, y: number, canShow: boolean} = {x: -1, y: -1, canShow: false};
	@Input() pony?: Pony;
	@Output() sendMessage = new EventEmitter<Entity>();
	constructor(private model: Model, private game: PonyTownGame) {
	}
	get ignoredOrHidden() {
		return this.pony && (isIgnored(this.pony) || isHidden(this.pony));
	}
	get money() {
		return this.game.__money;
	}
	get mod() {
		return this.model.mod;
	}
	get canInviteToParty() {
		return this.pony && (!this.game.__party || (isPartyLeader(this.game) && !isPonyInParty(this.game.__party, this.pony, true)));
	}
	get canRemoveFromParty() {
		return this.pony && isPartyLeader(this.game) && isPonyInParty(this.game.__party, this.pony, true);
	}
	get canPromoteToLeader() {
		return this.pony && isPartyLeader(this.game) && isPonyInParty(this.game.__party, this.pony, false);
	}
	get special() {
		const tag = getTag(this.pony && this.pony.tag);
		return tag && tag.name;
	}
	get specialClass() {
		const tag = getTag(this.pony && this.pony.tag);
		return tag && tag.tagClass;
	}
	get paletteInfo() {
		return this.pony && getPaletteInfo(this.pony);
	}
	inviteToParty() {
		this.playerAction(PlayerAction.InviteToParty);
	}
	removeFromParty() {
		this.playerAction(PlayerAction.RemoveFromParty);
	}
	promoteToLeader() {
		this.playerAction(PlayerAction.PromotePartyLeader);
	}
	toggleIgnore() {
		if (this.game.frozen)
			return;
		if (this.pony) {
			const ignored = isIgnored(this.pony);
			this.playerAction(ignored ? PlayerAction.Unignore : PlayerAction.Ignore);
			this.pony.playerState = setFlag(this.pony.playerState, EntityPlayerState.Ignored, !ignored);
		}
	}
	hidePlayer(days: number) {
		if (this.game.frozen)
			return;
		this.playerAction(PlayerAction.HidePlayer, days * DAY);
	}
	addFriend() {
		this.playerAction(PlayerAction.AddFriend);
	}
	removeFriend() {
		this.playerAction(PlayerAction.RemoveFriend);
	}
	private playerAction(type: PlayerAction, param: any = undefined) {
		const ponyId = this.pony && this.pony.id;

		if (ponyId) {
			this.game.send(server => server.playerAction(ponyId, type, param));
		}
	}
	sendMessageTo() {
		if (this.pony) {
			this.sendMessage.emit(this.pony);
		}
	}
	// supporter servers
	get canInviteToSupporterServers() {
		return false; // DEVELOPMENT; // TODO: check if ignored or hidden
	}
	get isInvitedToSupporterServers() {
		return false;
	}
	inviteToSupporterServers() {
		this.playerAction(PlayerAction.InviteToSupporterServers);
	}
	get canShowShopIcon() {
		const player = this.game.__player;
		if (!player) return false;
		const now = Date.now();

		if (this.dateNow + 500 < now) {
			const bounds = getInteractBounds(player);
			const npc = pickEntitiesByRect(this.game.__map, bounds, false, false).find(e => e === this.pony);

			this.dateNow = now;
			this.lastCheck = !!npc && entityInRange(npc, player);
		}
		return this.lastCheck;
	}
	interact() {
		if (this.canShowShopIcon && this.game.__selected) {
			const selected = this.game.__selected!;
			this.game.send(server => server.interact(selected.id, false));
		} else {
			this.game.sysMsg('NPC is out of range');
		}
	}
	incrementDecrementMoney(value: number) {
		const maxTransaction = this.game.__money < MAX_MONEY_TRANSFER ? this.game.__money : MAX_MONEY_TRANSFER;
		this.moneyCount = clamp(this.moneyCount + value, 1, maxTransaction);
	}
	trade() {
		this.playerAction(PlayerAction.Trade);
	}
	pay() {
		if (this.moneyCount <= 0) {
			return;
		}
		if (!this.sendingConfirmTransaction) {
			this.sendingConfirmTransaction = true;
			return;
		}

		this.game.select(undefined);
		const ponyId = this.pony && this.pony.id;
		if (ponyId) {
			this.game.send(server => {
				server.playerAction(ponyId, PlayerAction.TransferMoney, this.moneyCount);
			});
		}
	}
	get ignoredText() {
		return isIgnored(this.pony!) ? this.getLang(this.lang.lUnignorePlayer) : this.getLang(this.lang.lIgnorePlayer);
	}
	get giveItemText() {
		return `${this.getLang(this.lang.lGiveItem)} ${missingFunction(true) && !missingFunction(false) ? ` (${this.getLang(this.lang.lTooFarAway)})` : ''}`;
	}
	get tradeText() {
		return `${this.getLang(this.lang.lTrade)} ${!missingFunction(true) ? ` (${this.getLang(this.lang.lTooFarAway)})` : ''}`;
	}
	get transferMoneyText() {
		return `${this.getLang(this.lang.lTransferCaps)} ${!missingFunction(true) ? ` (${this.getLang(this.lang.lTooFarAway)})` : ''}`;
	}
	get renderHealthBar() {
		return this.game.drawHealthBars && this.pony && this.pony.healthBar !== undefined;
	}
	get healthBarStyle() {
		return {
			width: this.pony ? `${Math.round((this.pony.healthBar?.health || 0) / (this.pony.maxHealth || MAX_HEALTH) * 100)}%` : '100%'
		};
	}
	get healthText() {
		return this.pony ? `${this.pony.healthBar?.health} / ${this.pony.maxHealth	|| MAX_HEALTH}` : '';
	}
	get alignButtons() {
		if (this.renderHealthBar) {
			return {
				top: '80px',
			};
		}
		return {};
	}
	missingFunction() {
		return missingFunction(true);
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
