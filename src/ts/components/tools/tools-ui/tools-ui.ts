import { Component, OnInit, NgZone, TemplateRef, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { OFFLINE_PONY, CM_SIZE, SUPPORTER_PONY, DEFAULT_CHATLOG_OPACITY, WEEK, MAX_HEALTH } from '../../../common/constants';
import { toPalette, getBaseFill, syncLockedPonyInfo } from '../../../common/ponyInfo';
import * as sprites from '../../../generated/sprites';
import { PonyTownGame, redrawActionButtons } from '../../../client/game';
import { fromNow, random, setFlag, times } from '../../../common/utils';
import { ChatLog } from '../../shared/chat-log/chat-log';
import { randomString } from '../../../common/stringUtils';
import { MessageType, Entity, EntityPlayerState, RoleState, ModAction } from '../../../common/interfaces/interfaces';
import { SettingsService } from '../../services/settingsService';
import { faHome, faStar, faLock, faHeart } from '../../../client/icons';
import { decompressPonyString } from '../../../common/compressPony';
import { getAllTags } from '../../../common/tags';
import { Model } from '../../services/model';
import { isPartyLeader } from '../../../client/partyUtils';
import { createPony } from '../../../client/pony';
import { serializeActions, deserializeActions } from '../../../client/buttonActions';
import { initializeToys, initializeGuns } from '../../../client/ponyDraw';
import { ACTION_EXPRESSION_BG, updateActionColor } from '../../../common/colors';
import { parseColor, colorToCSS, colorNames } from '../../../common/color';
import { isHidden, isIgnored, isFriend } from '../../../common/entities/entityUtils';
import { initFeatureFlags } from '../../../client/clientUtils';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';
import { mockPaletteManager } from '../../../common/paletteManager';

const offlinePonyInfo = decompressPonyString(OFFLINE_PONY, true);
const offlinePonyPal = toPalette(offlinePonyInfo);
const defaultPalette = mockPaletteManager.addArray(sprites.defaultPalette);

const offlinePony = createPony(1, 0, OFFLINE_PONY, defaultPalette, mockPaletteManager);
offlinePony.name = 'Offline pony';

const supporterPony = createPony(2, 0, SUPPORTER_PONY, defaultPalette, mockPaletteManager);
supporterPony.name = 'Supporter pony';

const pendingPony = createPony(3, 0, SUPPORTER_PONY, defaultPalette, mockPaletteManager);
pendingPony.name = 'Pending pony';

const tails = sprites.tails[0]!.slice();
const labels = ['none', 'Long tail', 'Short tail', 'Short smooth tail', 'Long puffy tail', 'Long wavy tail'];
tails.forEach((t, i) => t ? t[0].label = labels[i] : undefined);
const colors = Object.values(colorNames);

interface RoleDesc {
	id: RoleState;
	name: string;
}

@Component({
	selector: 'tools-ui',
	templateUrl: 'tools-ui.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ToolsUI implements OnInit, OnDestroy {
	readonly homeIcon = faHome;
	readonly starIcon = faStar;
	readonly heartIcon = faHeart;
	readonly lockIcon = faLock;
	isHidden = isHidden;
	isIgnored = isIgnored;
	healthBar = false;
	focusTrap = true;
	tails = tails;
	cmSize = CM_SIZE;
	pony = offlinePonyInfo;
	customOutlines = false;
	pal = offlinePonyPal;
	color = 'cornflowerblue';
	checked = true;
	radio = 'a';
	slider = 50;
	sprite = sprites.tails[0]![1]![0];
	fills = ['ff0000', '00ff00'];
	outlines = ['990000', '009900'];
	spriteActive = false;
	selected = offlinePony;
	timeout = fromNow(1000 * 3600 * 10).toISOString();
	autoCloseDropdown: any = true;
	spamChatInterval: any;
	initialized = false;
	customChecked = false;
	actionBarEditable = true;
	tags = ['', ...getAllTags().map(t => t.id)];
	animationFrame: any;
	virtualItems = times(1000, i => ({ value: i, name: `This is item ${i}`, color: colors[i % colors.length] }));
	virtualItems2 = [{ name: 'An item 0' }];
	mod = RoleState.None;
	smartInputValue1 = 50;
	smartInputValue2 = 50;

	constructor(
		private game: PonyTownGame,
		private zone: NgZone,
		public settings: SettingsService,
		private modalService: BsModalService,
		private model: Model,
	) {
		const m = () => {
			return this.mod;
		};
		Object.defineProperty(this.game.__model, 'mod' , {get() { return m(); }});
		Object.defineProperty(this.game, 'mod' , {get() { return m(); }});
		this.selected.modInfo = {};

		this.selected.name = 'Offline Pony';
		this.selected.site = {
			id: '',
			name: 'Offline Pony (official)',
			provider: 'twitter',
			url: 'https://twitter.com/offlinepony',
		};
		game.__player = {
			id: 123,
			name: 'Player pony',
		} as any;
		game.__party = {
			leaderId: 0,
			pvp: false,
			members: [
				{ id: 1, leader: true, offline: false, pending: false, pony: offlinePony, self: false, deaths: 0, kills: 0 },
				{ id: 2, leader: false, offline: true, pending: false, pony: supporterPony, self: false, deaths: 90000, kills: 9000 },
				{ id: 3, leader: false, offline: false, pending: true, pony: pendingPony, self: false, deaths: 5, kills: 25 },
			],
		};
		game.onClock.next('00:00');
		game.send = <T>(action: (server: any) => T) => action({
			action() { },
			select() { },
			say() { },
			expression() { },
			getInvites: () => Promise.resolve([
				{ id: 'a', info: OFFLINE_PONY, name: 'Offline Pony', active: true },
				{ id: 'b', info: OFFLINE_PONY, name: 'Fuzzy', active: true },
				{ id: 'c', info: OFFLINE_PONY, name: 'Meno', active: true },
				{ id: 'd', info: OFFLINE_PONY, name: 'Offline Pony', active: true },
				{ id: 'e', info: OFFLINE_PONY, name: 'Fuzzy', active: true },
				{ id: 'f', info: OFFLINE_PONY, name: 'Meno', active: false },
				{ id: 'g', info: OFFLINE_PONY, name: 'Offline Pony', active: false },
				{ id: 'h', info: OFFLINE_PONY, name: 'Fuzzy', active: false },
				{ id: 'i', info: OFFLINE_PONY, name: 'Meno', active: false },
				{ id: 'j', info: OFFLINE_PONY, name: 'Meno', active: false },
			]),
		} as any);
	}
	get modInfo() {
		return this.selected.modInfo;
	}
	ngOnInit() {
		initFeatureFlags({});

		return loadAndInitSpriteSheets()
			.then(() => {
				initializeToys(mockPaletteManager);
				initializeGuns(mockPaletteManager);
				this.initialized = true;
				this.model.loading = true;
				this.zone.runOutsideAngular(() => this.update());
			});
	}
	ngOnDestroy() {
		cancelAnimationFrame(this.animationFrame);
		clearInterval(this.spamChatInterval);
	}
	get baseHairColor() {
		return getBaseFill(this.pony.mane);
	}
	get isFriend() {
		return isFriend(this.selected);
	}
	set isFriend(value) {
		this.selected.playerState = setFlag(this.selected.playerState, EntityPlayerState.Friend, value);
	}
	update() {
		this.game.onPartyUpdate.next();
		this.animationFrame = requestAnimationFrame(() => this.update());
		redrawActionButtons(this.game.actionsChanged);
		this.game.actionsChanged = false;
		this.game.onFrame.next();
	}
	changed() {
		syncLockedPonyInfo(this.pony);
	}
	toggleIgnored(entity: Entity) {
		entity.playerState = setFlag(entity.playerState, EntityPlayerState.Ignored, !isIgnored(entity));
	}
	toggleHidden(entity: Entity) {
		entity.playerState = setFlag(entity.playerState, EntityPlayerState.HiddenYou, !isHidden(entity));
	}
	spamChat(chatlog: ChatLog) {
		if (this.spamChatInterval) {
			clearInterval(this.spamChatInterval);
			this.spamChatInterval = 0;
		} else {
			this.spamChatInterval = 1;
			this.zone.runOutsideAngular(() => this.spamChatInterval = setInterval(() => {
				chatlog.addMessage({
					timestamp: new Date(),
					id: 0,
					crc: undefined,
					name: randomString(random(1, 20)),
					message: randomString(random(1, 40)),
					type: MessageType.Chat,
					isFromFriend: false,
				});
			}, 50));
		}
	}
	get isPartyLeader() {
		return isPartyLeader(this.game);
	}
	set isPartyLeader(value: boolean) {
		if (value) {
			this.game.__party!.leaderId = this.game.__player!.id;
		} else {
			this.game.__party!.leaderId = 1;
		}
	}
	get isPvp() {
		return !!this.game.__party?.pvp;
	}
	set isPvp(value: boolean) {
		this.game.__party!.pvp = value;
	}
	get chatlogOpacity() {
		return this.settings.account.chatlogOpacity || DEFAULT_CHATLOG_OPACITY;
	}
	set chatlogOpacity(value: number) {
		this.settings.account.chatlogOpacity = value;
	}
	addMessage(chatlog: ChatLog, message: string) {
		chatlog.addMessage({  
			timestamp: new Date(), name: 'test name', id: 123,
			crc: undefined, message, type: MessageType.Chat, isFromFriend: false
		});
	}
	addWhisper(chatlog: ChatLog, message: string) {
		chatlog.addMessage({
			timestamp: new Date(), name: 'test name', id: 123,
			crc: undefined, message, type: MessageType.Whisper, isFromFriend: true
		});
	}
	angle = 45;
	get angleInRad() {
		return (this.angle / 180) * Math.PI;
	}
	get horizontalTileHeight() {
		return 32 * Math.sin(this.angleInRad);
	}
	get verticalTileHeight() {
		return 32 * Math.cos(this.angleInRad);
	}
	// angle = Math.asin(expectedHorizontalTileHeight / 32) // 0.848062078981481
	modalRef?: BsModalRef;
	showModal(template: TemplateRef<any>) {
		this.modalRef = this.modalService.show(template, {});
	}
	saveActions() {
		if (DEVELOPMENT) {
			const serialized = serializeActions(this.game.actions);
			this.game.actions = deserializeActions(serialized);
			console.log(serialized);
		}
	}
	// actions
	get expressionActionsColor() {
		return ACTION_EXPRESSION_BG;
	}
	set expressionActionsColor(value) {
		updateActionColor(colorToCSS(parseColor(value)));
		this.game.actionsChanged = true;
	}
	get roles() {
		return [
			{ id: RoleState.None, name: 'None' },
			{ id: RoleState.Op, name: 'Op' },
			{ id: RoleState.Mod, name: 'Mod' },
			{ id: RoleState.Admin, name: 'Admin' },
		];
	}
	get selectedRole() {
		switch (this.game.__mod) {
			case RoleState.None:
				return 'None';
			case RoleState.Op:
				return 'Op';
			case RoleState.Mod:
				return 'Mod';
			case RoleState.Admin:
				return 'Admin';
			default:
				return 'Unknown';
		}
	}
	toggleHealthBar() {
		this.healthBar = !this.healthBar;
		if (this.healthBar) {
			this.selected.maxHealth = MAX_HEALTH;
			//this.selected.health = 25;
		} else {
			this.selected.maxHealth = undefined;
			//this.selected.health = undefined;
		}
	}
	toggleAlert() {
		if (this.selected.modInfo) {
			if (this.selected.modInfo.alert) {
				this.selected.modInfo.alert = undefined;
			} else {
				this.selected.modInfo.alert = {
					message: 'test',
					expires: new Date(Date.now() + WEEK).toISOString(),
				};
			}
		}
	}

	setRole(value: RoleDesc) {
		this.mod = value.id;
		if (this.mod === 0) {
			this.selected.modInfo = {};
		} else {
			const ban = this.model.modCheck.actions.find((a: any) => a.action === ModAction.Ban);
			ban.includeTimeouts = {
				perma: true,
			};
			this.selected.modInfo = {
				account: 'offline-pony [abc]',
				country: 'PL',
				language: 'pl',
				counters: { swears: 5 },
				age: 12,
			};
			if (this.mod <= 1) {
				this.selected.modInfo.country = undefined;
				this.selected.modInfo.language = undefined;
				ban.includeTimeouts = {
					perma: false,
				};
			}
			if (this.mod > 2) {
				this.selected.modInfo.extra = {
					button: 'Open in new tab',
					url: '',
				};
			}
		}
	}
}
