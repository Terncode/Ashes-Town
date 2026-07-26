import { Component, OnInit, OnDestroy, HostListener, ViewChild, ElementRef, TemplateRef, ChangeDetectionStrategy } from '@angular/core';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { TooltipConfig } from 'ngx-bootstrap/tooltip';
import { PopoverConfig } from 'ngx-bootstrap/popover';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import { Subscription } from 'rxjs';
import { GameService } from '../services/gameService';
import { Model, Friend } from '../services/model';
import {
	version, host, contactEmail, twitterLink, discordInviteLinkGlobal, copyrightName
} from '../../client/data';
import { PonyTownGame } from '../../client/game';
import {
	faTwitter, faDiscord, faSteam, faEnvelope, faCog, faHome,
	faInfoCircle, faHorseHead, faQuestionCircle
} from '../../client/icons';
import { OAuthProvider, Entity, FakeEntity, Pony } from '../../common/interfaces/interfaces';
import { registerServiceWorker, isBrowserOutdated, checkIframeKey } from '../../client/clientUtils';
import { ErrorReporter } from '../services/errorReporter';
import { SECOND, PONY_TYPE, TOSDate } from '../../common/constants';
import { ChatBox } from '../shared/chat-box/chat-box';
import { ChatLogMessage } from '../shared/chat-log/chat-log';
import { findEntityById } from '../../client/worldMap';
import { isSelected } from '../../client/gameUtils';
import { SettingsService } from '../services/settingsService';
import * as lang from '../../client/localization/langApp';
import { definedLocalization } from '../../client/gameUtils';
import { isPony } from '../../common/entities/entityUtils';

export function tooltipConfig() {
	return Object.assign(new TooltipConfig(), { container: 'body' });
}

export function popoverConfig() {
	return Object.assign(new PopoverConfig(), { container: 'body' });
}

@Component({
	selector: 'pony-town-app',
	templateUrl: 'app.pug',
	styleUrls: ['app.scss'],
	providers: [
		{ provide: TooltipConfig, useFactory: tooltipConfig },
		{ provide: PopoverConfig, useFactory: popoverConfig },
	],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class App implements OnInit, OnDestroy {
	@ViewChild('announcer', { static: true }) announcer!: ElementRef;
	@ViewChild('announcerText', { static: true }) announcerText!: ElementRef;
	@ViewChild('reloadModal', { static: true }) reloadModal!: TemplateRef<any>;
	@ViewChild('signInModal', { static: true }) signInModal!: TemplateRef<any>;
	@ViewChild('tosModal', { static: true }) tosModal!: TemplateRef<any>;
	readonly lang = lang;
	readonly version = version;
	readonly date = new Date();
	readonly emailIcon = faEnvelope;
	readonly twitterIcon = faTwitter;
	readonly discordIcon = faDiscord;
	readonly steamIcon = faSteam;
	readonly cogIcon = faCog;
	readonly homeIcon = faHome;
	readonly helpIcon = faQuestionCircle;
	readonly aboutIcon = faInfoCircle;
	readonly charactersIcon = faHorseHead;
	readonly contactEmail = contactEmail;
	readonly discordLink = discordInviteLinkGlobal;
	readonly twitterLink = twitterLink;
	readonly copyright = copyrightName;
	private url = location.pathname;
	private reloadModalRef?: BsModalRef;
	private reloadInterval?: any;
	private subscriptions: Subscription[] = [];
	tosModalRef?: BsModalRef;
	constructor(
		private modalService: BsModalService,
		private gameService: GameService,
		private model: Model,
		private game: PonyTownGame,
		private settingsService: SettingsService,
		private router: Router,
		private activatedRoute: ActivatedRoute,
		private errorReporter: ErrorReporter,
	) {}
	get canInstall() {
		return false;
	}
	get loading() {
		return this.model.loading;
	}
	get account() {
		return this.model.__account;
	}
	get isMod() {
		return !!this.model.mod;
	}
	get showEditor() {
		const mod =  this.model.mod || 0;
		return mod > 1;
	}
	get notifications() {
		return this.game.notifications;
	}
	get selected() {
		return this.gameService.__selected;
	}
	get playing() {
		return this.gameService.playing;
	}
	get showActionBar() {
		return this.playing;
	}
	get editingActions() {
		return this.game.editingActions;
	}
	get beta() {
		return BETA;
	}
	get event() {
		return EVENT;
	}
	get showDebugger() {
		return (DEVELOPMENT || BETA || MAPDEV) && (this.isMod || this.account?.roles?.includes('qa'));
	}
	ngOnInit() {
		if (typeof ga !== 'undefined') {
			this.subscriptions.push(this.router.events.subscribe(event => {
				if (event instanceof NavigationEnd && this.url !== event.url) {
					ga('set', 'page', this.url = event.url);
					ga('send', 'pageview');
				}
			}));

		}

		if (isBrowserOutdated) {
			this.errorReporter.disable();
		}

		if (!DEVELOPMENT) {
			registerServiceWorker(`${host}sw.js`, () => {
				this.model.updating = true;
				setTimeout(() => {
					this.model.updatingTakesLongTime = true;
				}, 20 * SECOND);
			});
		}

		if (DEVELOPMENT) {
			this.subscriptions.push(this.game.announcements.subscribe(message => {
				(this.announcer.nativeElement as HTMLElement).style.display = 'flex';
				const announcerText = this.announcerText.nativeElement as HTMLElement;
				announcerText.textContent = '';
				setTimeout(() => announcerText.textContent = message, 100);
			}));
		}

		this.subscriptions.push(this.model.accountChanged.subscribe(() => {
			if (this.model.__account && this.game.settings.account.tos !== TOSDate) {
				this.tosModalRef = this.modalService.show(this.tosModal, { ignoreBackdropClick: true });
			}
		}));
		this.subscriptions.push(this.activatedRoute.queryParams.subscribe(({ error, merged, alert, banTimer }) => {
			this.model.authError = error;
			this.model.accountAlert = alert;
			this.model.mergedAccount = !!merged;
			if (banTimer) {
				this.model.banTimer = banTimer;
			}
		}));

		this.subscriptions.push(this.model.protectionErrors.subscribe(() => {
			this.openReloadModal();
		}));
	}
	ngOnDestroy() {
		this.subscriptions.forEach(s => s.unsubscribe());
		clearInterval(this.reloadInterval);
	}
	@HostListener('window:focus')
	focus() {
		this.model.verifyAccount();
	}
	signIn(provider: OAuthProvider) {
		this.model.signIn(provider);
	}
	signOut() {
		this.model.signOut();
	}
	openReloadModal() {
		if (!this.reloadModalRef) {
			this.reloadModalRef = this.modalService.show(
				this.reloadModal, { class: 'modal-lg', ignoreBackdropClick: true, keyboard: false });

			this.reloadInterval = setInterval(() => {
				if (checkIframeKey('reload-frame', 'gep84r9jshge4g')) {
					this.cancelReloadModal();
				}
			}, 500);
		}
	}
	get supportWall() {
		return this.model.supportWall;
	}
	cancelReloadModal() {
		if (this.reloadModalRef) {
			this.reloadModalRef.hide();
			this.reloadModalRef = undefined;
		}

		clearInterval(this.reloadInterval);
	}
	chatLogNameClick(chatBox: ChatBox, message: ChatLogMessage) {
		if (!message.entityId) {
			return;
		}

		let entity = findEntityById(this.game.__map, message.entityId);

		if (entity && (!isPony(entity) || entity === this.game.__player)) {
			return;
		}

		if (!entity) {
			entity = { fake: true, type: PONY_TYPE, id: message.entityId, name: message.name } as FakeEntity as any;
		}

		if (isSelected(this.game, message.entityId)) {
			this.game.whisperTo = entity;
			chatBox.setChatType('whisper');
		} else {
			this.game.select(entity as Pony);
		}
	}
	messageToFriend(chatBox: ChatBox, friend: Friend) {
		if (friend.entityId) {
			const entity: any = { id: friend.entityId, name: friend.actualName || 'unknown' };
			this.messageToPony(chatBox, entity);
		}
	}
	messageToPony(chatBox: ChatBox, pony: Entity) {
		setTimeout(() => {
			this.game.whisperTo = pony;
			chatBox.setChatType('whisper');
		});
	}
	get disabledUI() {
		return this.settingsService.browser.disableUI;
	}
	get dead() {
		return this.game.__player && this.game.__player.dead;
	}
	getLang(index: number) {
		return definedLocalization.get(index);
	}
}
