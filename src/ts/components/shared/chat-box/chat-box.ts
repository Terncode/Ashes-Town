import { Component, ElementRef, NgZone, AfterViewInit, ViewChild, OnDestroy, Input, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { ChatType, isPartyChat, Entity, FakeEntity } from '../../../common/interfaces/interfaces';
import { SAY_MAX_LENGTH, MAX_DRUNK, SECOND } from '../../../common/constants';
import { KeyString } from '../../../client/input/input';
import { PonyTownGame } from '../../../client/game';
import { faComment, faAngleDoubleRight } from '../../../client/icons';
import { isInParty } from '../../../client/partyUtils';
import { handleActionCommand } from '../../../client/playerActions';
import { hasHeadAnimation } from '../../../client/pony';
import { AutocompleteState, autocompleteMesssage, replaceEmojis, emojis } from '../../../common/emoji';
import { replaceNodes } from '../../../client/htmlUtils';
import { invalidEnumReturn, isNullUndefined, random, sample } from '../../../common/utils';
import { findMatchingEntityNames, findEntityOrMockByAnyMeans, findBestEntityByName } from '../../../client/handlers';
import { cleanMessage, isSpamMessage } from '../../../common/stringUtils';

const chatTypeNames: string[] = [];
const chatTypeClasses: string[] = [];

function setupChatType(type: ChatType, name: string) {
	chatTypeNames[type] = name;
	chatTypeClasses[type] = `chat-${name.replace(/ /, '-')}`;
}

setupChatType(ChatType.Say, 'say');
setupChatType(ChatType.Party, 'party');
setupChatType(ChatType.Supporter, 'sup');
setupChatType(ChatType.Supporter1, 'sup1');
setupChatType(ChatType.Supporter2, 'sup2');
setupChatType(ChatType.Supporter3, 'sup3');
setupChatType(ChatType.Whisper, 'whisper');
setupChatType(ChatType.Think, 'think');
setupChatType(ChatType.PartyThink, 'party think');
setupChatType(ChatType.OutOfCharacter, 'ooc');

function isActionCommand(message: string) {
	return /^\/(yawn|sneeze|excite|tada|achoo|laugh|lol|haha|хаха|jaja|nod)/i.test(message);
}

@Component({
	selector: 'chat-box',
	templateUrl: 'chat-box.pug',
	styleUrls: ['chat-box.scss'],
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class ChatBox implements AfterViewInit, OnDestroy {
	readonly maxSayLength = SAY_MAX_LENGTH;
	readonly commentIcon = faComment;
	readonly sendIcon = faAngleDoubleRight;
	readonly emotes = emojis;
	emojiBoxState = 'none';
	@ViewChild('inputElement', { static: true }) inputElement!: ElementRef;
	@ViewChild('typeBox', { static: true }) typeBox!: ElementRef;
	@ViewChild('typePrefix', { static: true }) typePrefix!: ElementRef;
	@ViewChild('typeName', { static: true }) typeName!: ElementRef;
	@ViewChild('chatBox', { static: true }) chatBox!: ElementRef;
	@ViewChild('chatBoxInput', { static: true }) chatBoxInput!: ElementRef;
	isOpen = false;
	emojiLoaded = false;
	message: string | undefined = '';
	chatType = ChatType.Say;
	chatTypeTyping = ChatType.StartTyping;
	btnEmoji = emojis[0].names[0];
	private readonly TYPING_DELAY = SECOND * 2;
	private lastTypeSent = 0;
	private justSent = false;
	private pasted = false;
	private lastMessages: string[] = [];
	private state: AutocompleteState = {};
	private subscriptions: Subscription[];
	private _disabled = false;
	@Input() isHidden = false;

	constructor(private game: PonyTownGame, zone: NgZone) {
		this.subscriptions = [
			this.game.onChat.subscribe(() => zone.run(() => this.chat(undefined))),
			this.game.onToggleChat.subscribe((toggle) => zone.run(() => this.toggle(toggle as any))),
			this.game.onCommand.subscribe(() => zone.run(() => this.command())),
			this.game.onLeft.subscribe(() => {
				this.chatType = ChatType.Say;
				this.close();
			}),
		];
		this.game.onCancel = () => this.isOpen ? (zone.run(() => this.close()), true) : false;
	}
	@Input() get disabled() {
		return this._disabled;
	}
	set disabled(value) {
		this._disabled = value;

		if (value) {
			this.close();
		}
	}
	get input() {
		return this.inputElement.nativeElement as HTMLInputElement;
	}
	ngAfterViewInit() {
		this.chatBox.nativeElement.hidden = true;
		this.input.addEventListener('paste', () => this.pasted = true);
	}
	ngOnDestroy() {
		this.subscriptions.forEach(s => s.unsubscribe());
	}
	addEmoji(event: PointerEvent, emoji: string) {
		if (!event.shiftKey) {
			this.toggleEmojiBox();
		}
		if (!this.message) {
			this.message = emoji;
		} else if (this.input.maxLength > this.message.length) {
			this.message += emoji;
		}
	}
	toggleEmojiBox() {
		if (this.emojiBoxState === 'none') {
			this.emojiBoxState = 'inline-block';
			this.emojiLoaded = true;
		} else {
			this.emojiBoxState = 'none';
		}
	}
	send(_event: Event | undefined) {
		let chatType = this.chatType;
		let message = replaceEmojis(cleanMessage(this.message || '')).substr(0, SAY_MAX_LENGTH);
		const handled = handleActionCommand(message, this.game);
		const spam = this.pasted && chatType !== ChatType.Party && isSpamMessage(message, this.lastMessages);
		const empty = !this.game.__player || !message;
		const ignoreAction = isActionCommand(message) && this.game.__player && hasHeadAnimation(this.game.__player);
		const whisperTo = this.game.whisperTo;
		let entityId = whisperTo && whisperTo.id || 0;

		if (/^\/(w|whisper) .+$/i.test(message)) {
			chatType = ChatType.Whisper;
			message = message.substr(/^\/w /i.test(message) ? 3 : 9);

			let offset = 0;
			let entity: Entity | FakeEntity | undefined = undefined;

			do {
				offset = message.indexOf(' ', offset);

				if (offset === -1)
					break;

				const name = message.substr(0, offset);
				entity = findBestEntityByName(this.game, name);
				offset++;
			} while (!entity);

			if (entity) {
				message = message.substr(offset);
				entityId = entity.id;
			} else {
				entityId = 0;
			}
		}

		if (handled || spam || empty || ignoreAction || this.say(message, chatType, entityId)) {
			if (message) {
				this.lastMessages.push(message);

				while (this.lastMessages.length > 5) {
					this.lastMessages.shift();
				}
			}

			this.close();
		}
	}
	keydown(e: KeyboardEvent) {
		if (e.code !== KeyString.TAB && e.code !== KeyString.SHIFT_LEFT && e.code !== KeyString.SHIFT_RIGHT) {
			this.state.lastEmoji = undefined;
		}

		if (e.code === KeyString.TAB) {
			if (this.message) {
				if (/^\/(w|whisper) .+$/i.test(this.message)) {
					const space = this.message.indexOf(' ');
					const names = findMatchingEntityNames(this.game, this.message.substr(space + 1));

					if (names.length === 1) {
						this.message = `${this.message.substring(0, space)} ${names[0]}`;
					}
				} else {
					this.message = autocompleteMesssage(this.message, e.shiftKey, this.state);
				}
			}

			e.preventDefault();
		} else if ((e.code === KeyString.ENTER || e.code === KeyString.NUMPAD_ENTER || e.key === KeyString.ENTER || e.key === KeyString.NUMPAD_ENTER) && this.isOpen) {
			this.send(e);
		} else if (e.code === KeyString.ESCAPE) {
			this.close();
			e.preventDefault();
		} else if (e.code === KeyString.SPACE) {
			if (!this.message)
				return;

			const isParty = /^\/(p|party)$/i.test(this.message);
			const isSay = /^\/(s|say)$/i.test(this.message);
			const isSup = /^\/(ss)$/i.test(this.message);
			const isSup1 = /^\/(s1)$/i.test(this.message);
			const isSup2 = /^\/(s2)$/i.test(this.message);
			const isSup3 = /^\/(s3)$/i.test(this.message);
			const isOoc = /^\/(c|ooc)$/i.test(this.message);

			const supporter = this.game.__model.supporter ?? -0xF;
			const isSayOrInvalid = isSay
				|| (isParty && !isInParty(this.game))
				|| (isSup && supporter === 0)
				|| (isSup1 && supporter < 1)
				|| (isSup2 && supporter < 2)
				|| (isSup3 && supporter < 3);

			if (isSayOrInvalid) {
				this.changeChatType(e, ChatType.Say);
			} else if (isParty) {
				this.changeChatType(e, ChatType.Party);
			} else if (isSup) {
				this.changeChatType(e, ChatType.Supporter);
			} else if (isSup1) {
				this.changeChatType(e, ChatType.Supporter1);
			} else if (isSup2) {
				this.changeChatType(e, ChatType.Supporter2);
			} else if (isSup3) {
				this.changeChatType(e, ChatType.Supporter3);
			} else if (isOoc) {
				this.changeChatType(e, ChatType.OutOfCharacter);
			} else if (/^\/(t|think)$/i.test(this.message)) {
				if (isPartyChat(this.chatType)) {
					this.changeChatType(e, ChatType.PartyThink);
				} else {
					this.changeChatType(e, ChatType.Think);
				}
			} else if (/^\/(r|reply)$/i.test(this.message)) {
				const lastWhisperFrom = this.game.lastWhisperFrom;
				const entity = lastWhisperFrom && findEntityOrMockByAnyMeans(this.game, lastWhisperFrom.entityId);

				if (entity) {
					this.game.whisperTo = entity;
					this.changeChatType(e, ChatType.Whisper);
				} else {
					this.changeChatType(e, ChatType.Say);
				}
			} else if (/^\/(w|whisper) .+$/i.test(this.message) && !e.shiftKey) {
				const name = this.message.substr(/^\/w /i.test(this.message) ? 3 : 9);
				const entity = findBestEntityByName(this.game, name);

				if (entity) {
					this.game.whisperTo = entity;
					this.changeChatType(e, ChatType.Whisper);
				}
			}
		} else if (this.message && !this.message.startsWith('/')) {
			const now = Date.now();
			this.justSent = false;
			if (this.lastTypeSent + this.TYPING_DELAY < now) {
				if (this.chatTypeTyping === ChatType.StartTypingWhisper) {
					if (this.game.whisperTo) {
						const entityId = this.game.whisperTo && this.game.whisperTo.id;
						if (entityId) {
							this.game.send(server => server.say(entityId, '', this.chatTypeTyping));
						}
					}
				} else {
					this.game.send(server => server.say(0, '', this.chatTypeTyping));
				}
				this.lastTypeSent = now;
			}
		}
	}
	private say(message: string, chatType: ChatType, entityId: number): boolean {
		this.game.lastChatMessageType = chatType;

		let shouldSlur = false;

		switch (chatType) {
			case ChatType.Say:
			case ChatType.Think:
			case ChatType.Supporter:
			case ChatType.Supporter1:
			case ChatType.Supporter2:
			case ChatType.Supporter3:
				shouldSlur = true;
				break;
		}

		if (shouldSlur && this.game.__player && this.game.__player.drunk && !message.startsWith('/') &&
			this.game.settings.browser.talkManipulation) {
			const drunkLevel = this.game.__player.drunk;
			const array = message.split('');
			for (let i = 0; i < array.length; i++) {
				if (random(0, MAX_DRUNK * 2 - drunkLevel) < drunkLevel) {
					const char = array[i];
					switch (char) {
						case 'c':
							array[i] = char === char.toLowerCase() ? 'kk' : 'KK';
							break;
						case 's':
							array[i] = char === char.toLowerCase() ? 'ch' : 'CH';
							break;
						case 'a':
							array[i] = char === char.toLowerCase() ? 'ah' : 'AH';
							break;
						case 'u':
							array[i] = char === char.toLowerCase() ? 'oo' : 'OO';
							break;
						case 'o':
							array[i] = char === char.toLowerCase() ? 'u' : 'U';
							break;
						case 'я':
							array[i] = char === char.toLowerCase() ? 'йаа' : 'ЙАА';
							break;
						case 'г':
							array[i] = char === char.toLowerCase() ? 'х' : 'Х';
							break;
						case 'ь':
							array[i] = char === char.toLowerCase() ? '' : '';
							break;
						case 'и':
							array[i] = char === char.toLowerCase() ? 'е' : 'Е';
							break;
						default:
							break;
					}
				}
			}
			message = array.join('');

			if (message.length < SAY_MAX_LENGTH * 0.75) {
				const rand = random(0, 20);
				if (!rand) message += ' ...huuuhhh...';
				if (rand === 10 || (drunkLevel > 5 && random(0, 1))) message += ' *BURP*';
			}
		}

		if (message.toLowerCase().startsWith('/shrug')) {
			let rawMessage = message.substring(6);
			return !!this.game.send(server => {
				this.justSent = true;
				this.lastTypeSent = 0;
				return server.say(entityId, ((rawMessage !== '') ? rawMessage + ' ' : '') + `¯\\_(ツ)_/¯`,
					chatType);
			});
		} else {
			return !!this.game.send(server => {
				this.justSent = true;
				this.lastTypeSent = 0;
				return server.say(entityId, message, chatType);
			});
		}
	}
	private changeChatType(e: KeyboardEvent, chatType: ChatType) {
		this.chatType = chatType;
		this.message = '';
		this.updateChatType();
		e.preventDefault();
	}
	private chat(event: Event | undefined) {
		if (this.isOpen) {
			this.send(event);
		} else {
			this.open();
		}
	}
	private command() {
		if (!this.isOpen) {
			this.chat(undefined);
			this.message = '/';
			this.input.selectionStart = this.input.selectionEnd = 10000;
		}
	}
	private open() {
		if (!this.isOpen && !this.game.__player?.dead) {
			this.isOpen = true;
			this.chatBox.nativeElement.hidden = false;
		}

		const validChat = isValidChatType(this.chatType, this.game) ;
		this.chatType = validChat ? this.chatType : ChatType.Say;
		this.updateChatType();
		this.input.focus();
	}
	private close() {
		if (this.isOpen) {
			this.emojiBoxState = 'none';
			this.input.blur();
			this.isOpen = false;
			this.chatBox.nativeElement.hidden = true;
			this.message = '';
			this.pasted = false;
			const now = Date.now();
			if (!this.justSent && this.lastTypeSent + this.TYPING_DELAY > now) {
				this.game.send(server => server.say(0, '', ChatType.StopTyping));
			}
		}
	}
	toggle(openClose?: boolean) {
		if (typeof openClose === 'boolean') {
			if (!openClose && this.isOpen) {
				this.close();
			} else if (openClose && !this.isOpen) {
				this.open();
			}
		} else {
			if (this.isOpen) {
				this.close();
			} else {
				this.open();
			}
		}

	}
	onMouseEnterEmojiButton(event: MouseEvent) {
		if (!event.target) return;
		const emoji = sample(emojis)!;
		this.btnEmoji = emoji.names[0];
	}
	toggleChatType() {
		const chatTypes = getChatTypes(this.game);
		this.chatType = chatTypes[(chatTypes.indexOf(this.chatType) + 1) % chatTypes.length];
		this.updateChatType();
		this.input.focus();
	}
	setChatType(type: 'say' | 'party' | 'whisper' | 'ooc') {
		if (type === 'say') {
			this.chatType = ChatType.Say;
			this.open();
		} else if (type === 'party' && isInParty(this.game)) {
			this.chatType = ChatType.Party;
			this.open();
		} else if (type === 'whisper') {
			this.chatType = ChatType.Whisper;
			this.open();
		} else if (type === 'ooc') {
			this.chatType = ChatType.OutOfCharacter;
			this.open();
		}
		this.chatTypeTyping = chatTypeToTyping(this.chatType, this.game);
	}
	private currentTypeClass = '';
	private currentTypePrefix = '';
	private currentTypeName = '';
	private updateChatType() {
		let typeName: string;
		let typePrefix: string;
		let changed = false;

		const typeClass = chatTypeClass(this.chatType, this.game.__model.supporter);

		if (this.currentTypeClass !== typeClass) {
			this.currentTypeClass = typeClass;
			(this.chatBoxInput.nativeElement as HTMLElement).className = typeClass;
		}

		if (this.chatType === ChatType.Whisper) {
			typePrefix = 'To ';
			typeName = this.game.whisperTo && this.game.whisperTo.name || 'unknown';
		} else {
			typePrefix = '';
			typeName = chatTypeNames[this.chatType];
		}

		if (this.currentTypePrefix !== typePrefix) {
			changed = true;
			this.currentTypePrefix = typePrefix;
			(this.typePrefix.nativeElement as HTMLElement).textContent = typePrefix;
		}

		if (this.currentTypeName !== typeName) {
			changed = true;
			this.currentTypeName = typeName;
			replaceNodes(this.typeName.nativeElement, typeName);
		}

		if (changed) {
			const { width } = (this.typeBox.nativeElement as HTMLElement).getBoundingClientRect();
			const padding = 35 + 13 + Math.ceil(width);
			(this.inputElement.nativeElement as HTMLElement).style.paddingLeft = `${padding}px`;
		}
		this.chatTypeTyping = chatTypeToTyping(this.chatType, this.game);
	}
	get buttonHidden() {
		if (this.isOpen)
			return false;
		if (this.isHidden)
			return true;
		return false;
	}
}

function chatTypeClass(chatType: ChatType, supporter?: number) {
	if (supporter && chatType === ChatType.Supporter) {
		switch (supporter) {
			case 1: return 'chat-sup chat-sup1';
			case 2: return 'chat-sup chat-sup2';
			case 3: return 'chat-sup chat-sup3';
		}
	}

	return chatTypeClasses[chatType];
}

function isValidChatType(type: ChatType, game: PonyTownGame) {
	const supporter = game.__model.supporter;
	const supLevel = supporter ?? -0xF;

	switch (type) {
		case ChatType.Say:
		case ChatType.Think:
		case ChatType.Whisper:
		case ChatType.OutOfCharacter:
			return true;
		case ChatType.Party:
		case ChatType.PartyThink:
			return isInParty(game);
		case ChatType.Supporter:
			return supLevel > 0;
		case ChatType.Supporter1:
			return supLevel >= 1;
		case ChatType.Supporter2:
			return supLevel >= 2;
		case ChatType.Supporter3:
			return supLevel >= 3;
		case ChatType.Dismiss:
		case ChatType.StartTyping:
		case ChatType.StartTypingThink:
		case ChatType.StartTypingParty:
		case ChatType.StartTypingPartyThinking:
		case ChatType.StartTypingWhisper:
		case ChatType.StartTypingOutOfCharacter:
		case ChatType.StopTyping:
		case ChatType.StartTypingSupporter:
		case ChatType.StartTypingSupporter1:
		case ChatType.StartTypingSupporter2:
		case ChatType.StartTypingSupporter3:
			return false;
		default:
			return invalidEnumReturn(type, false);
	}
}

function chatTypeToTyping(type: ChatType, game: PonyTownGame): ChatType {
	switch (type) {
		case ChatType.Think:
			return ChatType.StartTypingThink;
		case ChatType.Whisper:
			return ChatType.StartTypingWhisper;
		case ChatType.OutOfCharacter:
			return ChatType.StartTypingOutOfCharacter;
		case ChatType.Party:
			return ChatType.StartTypingParty;
		case ChatType.PartyThink:
			return ChatType.StartTypingPartyThinking;
		case ChatType.Supporter: {
			switch (game.__model.supporter) {
				case 1:
					return ChatType.StartTypingSupporter1;
				case 2:
					return ChatType.StartTypingSupporter2;
				case 3:
					return ChatType.StartTypingSupporter3;
				default:
					break;
			}
			return ChatType.StartTyping;
		}
		case ChatType.Supporter1:
			return ChatType.StartTypingSupporter1;
		case ChatType.Supporter2:
			return ChatType.StartTypingSupporter2;
		case ChatType.Supporter3:
			return ChatType.StartTypingSupporter3;
	}
	return ChatType.StartTyping;
}

function getChatTypes(game: PonyTownGame) {
	const chatTypes = [ChatType.Say, ChatType.OutOfCharacter];
	const supporter = game.__model.supporter;

	if (isInParty(game)) {
		chatTypes.push(ChatType.Party);
	}

	if (!isNullUndefined(supporter)) {
		chatTypes.push(ChatType.Supporter);
	}

	return chatTypes;
}
