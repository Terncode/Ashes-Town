import { InputUserEvent, KeyString } from './input';

enum KeyType {
	Reserved = -1,
	FirstKey = 0,
	SecondKey,
	GamePadKey,
}

export class KeyMapper {
	private map = new Map<string, InputUserEvent>();
	private mapKeys = new Map<InputUserEvent, (string | undefined)[]>();

	constructor() {
		this.resetDefaults();
	}
	resetDefaults() {
		this.mapKeys.clear();
		this.map.clear();
		this.assign(KeyString.KEY_W, InputUserEvent.UP, KeyType.FirstKey);
		this.assign(KeyString.ARROW_UP, InputUserEvent.UP, KeyType.SecondKey);

		this.assign(KeyString.KEY_S, InputUserEvent.DOWN, KeyType.FirstKey);
		this.assign(KeyString.ARROW_DOWN, InputUserEvent.DOWN, KeyType.SecondKey);

		this.assign(KeyString.KEY_D, InputUserEvent.RIGHT, KeyType.FirstKey);
		this.assign(KeyString.ARROW_RIGHT, InputUserEvent.RIGHT, KeyType.SecondKey);

		this.assign(KeyString.KEY_A, InputUserEvent.LEFT, KeyType.FirstKey);
		this.assign(KeyString.ARROW_LEFT, InputUserEvent.LEFT, KeyType.SecondKey);

		this.assign(KeyString.NUMPAD_DIVIDE, InputUserEvent.CRY, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_MULTIPLY, InputUserEvent.TEARS, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_0, InputUserEvent.SLEEP, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_DECIMAL, InputUserEvent.HEARTS, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_ENTER, InputUserEvent.BLUSH, KeyType.FirstKey);


		this.assign(KeyString.DIGIT_1, InputUserEvent.ACTION_1, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_2, InputUserEvent.ACTION_2, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_3, InputUserEvent.ACTION_3, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_4, InputUserEvent.ACTION_4, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_5, InputUserEvent.ACTION_5, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_6, InputUserEvent.ACTION_6, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_7, InputUserEvent.ACTION_7, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_8, InputUserEvent.ACTION_8, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_9, InputUserEvent.ACTION_9, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_0, InputUserEvent.ACTION_10, KeyType.FirstKey);
		this.assign(KeyString.MINUS, InputUserEvent.ACTION_11, KeyType.FirstKey);
		this.assign(KeyString.EQUAL, InputUserEvent.ACTION_12, KeyType.FirstKey);

		this.assign(KeyString.NUMPAD_1, InputUserEvent.LOOK_DOWN_LEFT, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_2, InputUserEvent.LOOK_DOWN, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_3, InputUserEvent.LOOK_DOWN_RIGHT, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_4, InputUserEvent.LOOK_LEFT, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_5, InputUserEvent.LOOK_MIDDLE, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_6, InputUserEvent.LOOK_RIGHT, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_7, InputUserEvent.LOOK_UP_LEFT, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_8, InputUserEvent.LOOK_UP, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_9, InputUserEvent.LOOK_UP_RIGHT, KeyType.FirstKey);

		this.assign(KeyString.KEY_Q, InputUserEvent.SWITCH_BARS, KeyType.FirstKey);

		this.assign(KeyString.KEY_P, InputUserEvent.ZOOM_IN, KeyType.FirstKey);
		this.assign(KeyString.KEY_O, InputUserEvent.ZOOM_OUT, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_Y, InputUserEvent.ZOOM_CYCLE, KeyType.GamePadKey);

		this.assign(KeyString.ENTER, InputUserEvent.OPEN_CHAT, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_X, InputUserEvent.TOGGLE_CHAT, KeyType.GamePadKey);

		this.assign(KeyString.KEY_H, InputUserEvent.TURN_HEAD, KeyType.FirstKey);
		this.assign(KeyString.SLASH, InputUserEvent.COMMAND, KeyType.FirstKey);

		this.assign(KeyString.KEY_B, 	InputUserEvent.BOOP, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_B, InputUserEvent.BOOP, KeyType.GamePadKey);

		this.assign(KeyString.KEY_E, InputUserEvent.INTERACT, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_A, InputUserEvent.INTERACT, KeyType.GamePadKey);

		this.assign(KeyString.KEY_X, InputUserEvent.ACTION_DOWN, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_DOWN, InputUserEvent.ACTION_DOWN, KeyType.GamePadKey);

		this.assign(KeyString.KEY_C, InputUserEvent.ACTION_UP, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_UP, InputUserEvent.ACTION_UP, KeyType.GamePadKey);


		this.assign(KeyString.F2, InputUserEvent.IGNORE_ALL_CHAT, KeyType.FirstKey);
		this.assign(KeyString.F3, InputUserEvent.IGNORE_PUBLIC_CHAT, KeyType.FirstKey);
		this.assign(KeyString.F4, InputUserEvent.SEE_THROUGH_OBJECTS, KeyType.FirstKey);
		this.assign(KeyString.F6, InputUserEvent.DISABLE_UI, KeyType.FirstKey);
		this.assign(KeyString.F9, InputUserEvent.DISABLE_TAP_TO_LOOK, KeyType.FirstKey);
		this.assign(KeyString.F10, InputUserEvent.BRIGHT_NIGHT, KeyType.FirstKey);


		this.assign(KeyString.KEY_J, InputUserEvent.TOOL_TILE, KeyType.FirstKey);
		this.assign(KeyString.KEY_F, InputUserEvent.TOOL_PLACE_ENTITIES, KeyType.FirstKey);
		this.assign(KeyString.KEY_T, InputUserEvent.TOOL_CHANGE_WALLS, KeyType.FirstKey);
		this.assign(KeyString.KEY_V, InputUserEvent.TOOL_MOVE_ENTITIES, KeyType.FirstKey);
		this.assign(KeyString.KEY_G, InputUserEvent.TOOL_REMOVE_ENTITIES, KeyType.FirstKey);
		this.assign(KeyString.SPACE, InputUserEvent.NEXT_ENTITY_TYPE, KeyType.FirstKey);


		this.assign(KeyString.SPACE, InputUserEvent.SPRINT, KeyType.FirstKey);
		this.assign(KeyString.KEY_R, InputUserEvent.SPRINT, KeyType.SecondKey);

		this.assign(KeyString.SHIFT_LEFT, InputUserEvent.TROT_OR_WALK, KeyType.FirstKey);


		this.assign(KeyString.KEY_Z, InputUserEvent.UNDO, KeyType.FirstKey);
		this.assign(KeyString.KEY_Y, InputUserEvent.REDO, KeyType.FirstKey);

		if (DEVELOPMENT) {
			this.assign(KeyString.BACKSPACE, InputUserEvent.EDITOR_UNDO, KeyType.FirstKey);
			this.assign(KeyString.DELETE, InputUserEvent.EDITOR_DELETE, KeyType.FirstKey);
			this.assign(KeyString.F12, InputUserEvent.DEBUGGER, KeyType.FirstKey);

			this.assign(KeyString.BRACKET_RIGHT, InputUserEvent.EDITOR_BRUSH_INCREASE, KeyType.FirstKey);
			this.assign(KeyString.BRACKET_LEFT, InputUserEvent.EDITOR_BRUSH_DECREASE, KeyType.FirstKey);
		}

		this.assignReserved();
	}
	private assignReserved() {
		this.assign(KeyString.GAMEPAD_AXIS1_X, InputUserEvent.GAMEPAD_AXIS1_X, KeyType.Reserved);
		this.assign(KeyString.GAMEPAD_AXIS1_Y, InputUserEvent.GAMEPAD_AXIS1_Y, KeyType.Reserved);
		this.assign(KeyString.GAMEPAD_AXIS2_X, InputUserEvent.GAMEPAD_AXIS2_X, KeyType.Reserved);
		this.assign(KeyString.GAMEPAD_AXIS2_Y, InputUserEvent.GAMEPAD_AXIS2_Y, KeyType.Reserved);

		this.assign(KeyString.MOUSE_BUTTON1, InputUserEvent.MOUSE_BUTTON_1, KeyType.Reserved);
		this.assign(KeyString.MOUSE_BUTTON2, InputUserEvent.MOUSE_BUTTON_2, KeyType.Reserved);
		this.assign(KeyString.MOUSE_BUTTON3, InputUserEvent.MOUSE_BUTTON_3, KeyType.Reserved);

		this.assign(KeyString.MOUSE_BUTTON1, InputUserEvent.MOUSE_BUTTON_1, KeyType.Reserved);
		this.assign(KeyString.MOUSE_BUTTON2, InputUserEvent.MOUSE_BUTTON_2, KeyType.Reserved);
		this.assign(KeyString.MOUSE_BUTTON3, InputUserEvent.MOUSE_BUTTON_3, KeyType.Reserved);

		this.assign(KeyString.TOUCH_START, InputUserEvent.TOUCH_START, KeyType.Reserved);
		this.assign(KeyString.TOUCH_CLICK, InputUserEvent.TOUCH_CLICK, KeyType.Reserved);
		this.assign(KeyString.TOUCH_SECOND_CLICK, InputUserEvent.TOUCH_SECOND_CLICK, KeyType.Reserved);
		this.assign(KeyString.TOUCH_LONG_TAP, InputUserEvent.TOUCH_LONG_TAP, KeyType.Reserved);
		this.assign(KeyString.TOUCH_MOVE, InputUserEvent.TOUCH_MOVE, KeyType.Reserved);
		this.assign(KeyString.TOUCH_END, InputUserEvent.TOUCH_END, KeyType.Reserved);

		this.assign(KeyString.MOUSE_X, InputUserEvent.MOUSE_X, KeyType.Reserved);
		this.assign(KeyString.MOUSE_Y, InputUserEvent.MOUSE_Y, KeyType.Reserved);
		this.assign(KeyString.MOUSE_WHEEL_X, InputUserEvent.MOUSE_WHEEL_X, KeyType.Reserved);
		this.assign(KeyString.MOUSE_WHEEL_Y, InputUserEvent.MOUSE_WHEEL_Y, KeyType.Reserved);

		this.assign(KeyString.GAMEPAD_BUTTON_B,	InputUserEvent.TOOL_PLACE_ENTITIES, KeyType.Reserved);
		this.assign(KeyString.TOUCH_SECOND_CLICK, InputUserEvent.TOOL_PLACE_ENTITIES, KeyType.Reserved);

		this.assign(KeyString.TOUCH_SECOND_CLICK, InputUserEvent.BOOP, KeyType.Reserved);
	}

	assign(key: KeyString, event: InputUserEvent, pos: KeyType) {
		const keys = this.mapKeys.get(event) || [undefined, undefined, undefined];
		if (key === KeyString.ESCAPE) {
			if (pos !== KeyType.Reserved) {
				keys[pos] = undefined;
			}
			this.map.delete(key);
		} else {
			this.map.set(key, event);
			if (pos !== KeyType.Reserved) {
				keys[pos] = key;
			}
		}
		this.mapKeys.set(event, keys);
	}
	unassign(event: InputUserEvent, pos: KeyType) {
		const keys = this.mapKeys.get(event);
		if (keys) {
			const key = keys[pos];
			if (key) {
				this.map.delete(key);
				keys[pos] = undefined;
				if (!keys.length) {
					this.mapKeys.delete(event);
				}
			}

		}
	}
	getAssigned(event: InputUserEvent, pos: KeyType) {
		const keys = this.mapKeys.get(event);
		if (keys) {
			return keys[pos];
		}
		return undefined;
	}
	get(key: string) {
		return this.map.get(key);
	}
	stringify() {
		const iterator = Array.from(this.mapKeys).filter(i => i[1]);
		return JSON.stringify(iterator);
	}
	parse(raw: string) {
		try {
			const data:[InputUserEvent, (string | undefined)[]][] = JSON.parse(raw);

			// TODO add validator
			// if (!Array.isArray(data))
			// 	throw new Error('Invalid object not an array');
			// for (let i = 0; i < data.length; i++) {
			// 	if (i % 2 === 0) {
			// 		if (typeof data !== 'number') {
			// 			throw new Error(`Invalid object not an number, ${data}`);
			// 		}
			// 	} else {
			// 		if (!Array.isArray(data)) {
			// 			throw new Error('Invalid object not an array');
			// 		}
			// 	}
			// }
			this.mapKeys.clear();
			this.map.clear();
			for (let i = 0; i < data.length; i++) {
				const key = data[i][0];
				const value = data[i][1];
				for (let j = 0; j < value.length; j++) {
					const v = value[j] as KeyString;
					if (v) {
						console.log(v, key ,j);
						this.assign(v, key, j);
					 }
				}
			}
			this.assignReserved();
			return true;
		} catch (error) {
			DEVELOPMENT && console.error(error);
			return false;
		}
	}
}
