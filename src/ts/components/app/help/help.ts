import { Component, OnInit, OnDestroy } from '@angular/core';
import { emojis } from '../../../common/emoji';
import { faArrowLeft, faArrowRight, faArrowUp, faArrowDown } from '../../../client/icons';
import { contactEmail } from '../../../client/data';
import { ActivatedRoute } from '@angular/router';
import { UserInput, KeyString } from '../../../client/input/input';
import { PonyTownGame } from '../../../client/game';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';
import { faGamepad, faKeyboard  } from '../../../client/icons';

@Component({
	selector: 'help',
	templateUrl: 'help.pug',
	styleUrls: ['help.scss'],
})
export class Help implements OnInit, OnDestroy {
	ngOnInit() {
	}
	ngOnDestroy() {
	}
	readonly controlsIcon = faGamepad;
	readonly keybindsIcon = faKeyboard;

	initialized = false;
	readonly eventInteract = UserInput.INTERACT;
	readonly eventSwitchBars = UserInput.SWITCH_BARS;
	readonly eventSwitchMove = [
		UserInput.UP,
		UserInput.LEFT,
		UserInput.DOWN,
		UserInput.RIGHT
	];
	readonly eventEyeDirection = [
		UserInput.LOOK_DOWN_LEFT,
		UserInput.LOOK_DOWN,
		UserInput.LOOK_DOWN_RIGHT,
		UserInput.LOOK_LEFT,
		UserInput.LOOK_MIDDLE,
		UserInput.LOOK_RIGHT,
		UserInput.LOOK_UP_LEFT,
		UserInput.LOOK_UP,
		UserInput.LOOK_UP_RIGHT,
	];
	readonly eventElevator = [UserInput.UP, UserInput.DOWN];
	readonly eventTears = UserInput.TEARS;
	readonly eventCry = UserInput.CRY;
	readonly eventSleep = UserInput.SLEEP;
	readonly eventBlush = UserInput.BLUSH;
	readonly eventHearts = UserInput.HEARTS;
	readonly eventWalkOrTrot = UserInput.TROT_OR_WALK;
	readonly eventSprint = UserInput.SPRINT;

	readonly eventBoop = UserInput.BOOP;
	readonly eventActionUp = UserInput.ACTION_UP;
	readonly eventActionDown = UserInput.ACTION_DOWN;

	readonly eventTurnHead = UserInput.TURN_HEAD;

	readonly eventZoomIn = UserInput.ZOOM_IN;
	readonly eventZoomOut = UserInput.ZOOM_OUT;
	readonly eventZoomCycle = UserInput.ZOOM_CYCLE;

	readonly eventUndo = UserInput.UNDO;
	readonly eventRedo = UserInput.REDO;


	readonly eventToolTile = UserInput.TOOL_TILE;
	readonly eventPlaceEntities = UserInput.TOOL_PLACE_ENTITIES;
	readonly eventToolRemove = UserInput.TOOL_REMOVE_ENTITIES;
	readonly eventToolMove = UserInput.TOOL_MOVE_ENTITIES;
	readonly eventToolWall = UserInput.TOOL_CHANGE_WALLS;
	readonly eventHideAllText = UserInput.IGNORE_ALL_CHAT;
	readonly eventHidePublicChat = UserInput.IGNORE_PUBLIC_CHAT;
	readonly eventSeeThroughObject = UserInput.SEE_THROUGH_OBJECTS;
	readonly eventDisableUI = UserInput.DISABLE_UI;
	readonly eventDisableTapToLook = UserInput.DISABLE_TAP_TO_LOOK;
	readonly eventBrightnessNight = UserInput.BRIGHT_NIGHT;


	readonly defaultEyes = [
		KeyString.NUMPAD_1,
		KeyString.NUMPAD_2,
		KeyString.NUMPAD_3,
		KeyString.NUMPAD_4,
		KeyString.NUMPAD_5,
		KeyString.NUMPAD_6,
		KeyString.NUMPAD_7,
		KeyString.NUMPAD_8,
		KeyString.NUMPAD_9,
	].join('');


	readonly leftIcon = faArrowLeft;
	readonly rightIcon = faArrowRight;
	readonly upIcon = faArrowUp;
	readonly downIcon = faArrowDown;
	readonly emotes = emojis.map(e => e.names[0]);
	readonly mac = /Macintosh/.test(navigator.userAgent);
	readonly contactEmail = contactEmail;

	// allow scrolling to #issues and #rules fragments

	constructor(private route: ActivatedRoute, private game: PonyTownGame) {}

	ngAfterViewInit() {
		loadAndInitSpriteSheets()
			.then(() => {
				this.initialized = true;
			});
		this.route.fragment.subscribe(f => {
			const element = document.querySelector('#' + f);
			if (element) setTimeout(() => element.scrollIntoView(), 10);
		});
	}

	get isDefaultEyeDirections() {
		return this.eventEyeDirection.map(e => this.game.input.keyMapper.getAssigned(e, 0)).join('') === this.defaultEyes;
	}
}
