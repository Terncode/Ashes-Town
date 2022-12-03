import { Component } from '@angular/core';
import { emojis } from '../../../client/emoji';
import { faArrowLeft, faArrowRight, faArrowUp, faArrowDown } from '../../../client/icons';
import { contactEmail } from '../../../client/data';
import { ActivatedRoute } from '@angular/router';
import { InputUserEvent, KeyString } from '../../../client/input/input';
import { PonyTownGame } from '../../../client/game';

@Component({
	selector: 'help',
	templateUrl: 'help.pug',
	styleUrls: ['help.scss'],
})
export class Help {
	readonly eventInteract = InputUserEvent.INTERACT;
	readonly eventSwitchBars = InputUserEvent.SWITCH_BARS;
	readonly eventSwitchMove = [
		InputUserEvent.UP,
		InputUserEvent.LEFT,
		InputUserEvent.DOWN,
		InputUserEvent.RIGHT
	]
	readonly eventEyeDirection = [
		InputUserEvent.LOOK_DOWN_LEFT,
		InputUserEvent.LOOK_DOWN,
		InputUserEvent.LOOK_DOWN_RIGHT,
		InputUserEvent.LOOK_LEFT,
		InputUserEvent.LOOK_MIDDLE,
		InputUserEvent.LOOK_RIGHT,
		InputUserEvent.LOOK_UP_LEFT,
		InputUserEvent.LOOK_UP,
		InputUserEvent.LOOK_UP_RIGHT,
	]

	readonly eventTears = InputUserEvent.TEARS;
	readonly eventCry = InputUserEvent.CRY;
	readonly eventSleep = InputUserEvent.SLEEP;
	readonly eventBlush = InputUserEvent.BLUSH;
	readonly eventHearts = InputUserEvent.HEARTS;
	readonly eventWalkOrTrot = InputUserEvent.TROT_OR_WALK;
	readonly eventSprint = InputUserEvent.SPRINT;

	readonly eventBoop = InputUserEvent.BOOP;
	readonly eventActionUp = InputUserEvent.ACTION_UP;
	readonly eventActionDown = InputUserEvent.ACTION_DOWN;

	readonly eventTurnHead = InputUserEvent.TURN_HEAD;

	readonly eventZoomIn = InputUserEvent.ZOOM_IN;
	readonly eventZoomOut = InputUserEvent.ZOOM_OUT;
	readonly eventZoomCycle = InputUserEvent.ZOOM_CYCLE;

	readonly eventUndo = InputUserEvent.UNDO;
	readonly eventRedo = InputUserEvent.REDO;


	readonly eventToolTile = InputUserEvent.TOOL_TILE
	readonly eventPlaceEntities = InputUserEvent.TOOL_PLACE_ENTITIES
	readonly eventToolRemove = InputUserEvent.TOOL_REMOVE_ENTITIES;
	readonly eventToolMove = InputUserEvent.TOOL_MOVE_ENTITIES;
	readonly eventToolWall = InputUserEvent.TOOL_CHANGE_WALLS;
	readonly eventHideAllText = InputUserEvent.IGNORE_ALL_CHAT;
	readonly eventHidePublicChat = InputUserEvent.IGNORE_PUBLIC_CHAT;
	readonly eventSeeThroughObject = InputUserEvent.SEE_THROUGH_OBJECTS;
	readonly eventDisableUI = InputUserEvent.DISABLE_UI;
	readonly eventDisableTapToLook = InputUserEvent.DISABLE_TAP_TO_LOOK;
	readonly eventBrightnessNight = InputUserEvent.BRIGHT_NIGHT;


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
		this.route.fragment.subscribe(f => {
			const element = document.querySelector('#' + f);
			if (element) setTimeout(() => element.scrollIntoView(), 10);
		});
	}

	get isDefaultEyeDirections() {
		return this.eventEyeDirection.map(e => this.game.input.keyMapper.getAssigned(e, 0)).join('') === this.defaultEyes;
	}
}
