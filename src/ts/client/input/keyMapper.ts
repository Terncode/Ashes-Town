import { SECOND } from '../../common/constants';
import { last, pushUniq, removeItem } from '../../common/utils';
import { StorageService } from '../../components/services/storageService';
import { debounce } from '../../lodash';
import { UserInput, KeyString } from './input';


enum KeyType {
	Reserved = -1,
	FirstKey = 0,
	SecondKey,
	GamePadKey,
}
enum KeyInterface {
	Single = 1,
	Combo
}
type KeyPress = Single | Combo;
interface Single {
	type: KeyInterface.Single;
	key: string;
}

interface Combo {
	type: KeyInterface.Combo;
	keys: string[];
}
export class KeyMapper {
	private readonly storageKey = 'keybindder';
	private map = new Map<string, UserInput[]>();
	private mapCombo = new Map<string, UserInput[]>();
	private mapKeys = new Map<UserInput, (KeyPress | undefined)[]>();

	private stack: string[] = [];

	constructor(private storageService: StorageService) {
		const data = this.storageService.getItem(this.storageKey);
		if (data) {
			this.parse(data);
			this.assignReserved();
		} else {
			this.resetDefaults();
		}
	}
	resetDefaults() {
		this.mapKeys.clear();
		this.map.clear();
		this.assign(KeyString.KEY_W, UserInput.UP, KeyType.FirstKey);
		this.assign(KeyString.ARROW_UP, UserInput.UP, KeyType.SecondKey);

		this.assign(KeyString.KEY_S, UserInput.DOWN, KeyType.FirstKey);
		this.assign(KeyString.ARROW_DOWN, UserInput.DOWN, KeyType.SecondKey);

		this.assign(KeyString.KEY_D, UserInput.RIGHT, KeyType.FirstKey);
		this.assign(KeyString.ARROW_RIGHT, UserInput.RIGHT, KeyType.SecondKey);

		this.assign(KeyString.KEY_A, UserInput.LEFT, KeyType.FirstKey);
		this.assign(KeyString.ARROW_LEFT, UserInput.LEFT, KeyType.SecondKey);

		this.assign(KeyString.NUMPAD_DIVIDE, UserInput.CRY, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_MULTIPLY, UserInput.TEARS, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_0, UserInput.SLEEP, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_DECIMAL, UserInput.HEARTS, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_ENTER, UserInput.BLUSH, KeyType.FirstKey);


		this.assign(KeyString.DIGIT_1, UserInput.ACTION_0, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_2, UserInput.ACTION_1, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_3, UserInput.ACTION_2, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_4, UserInput.ACTION_3, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_5, UserInput.ACTION_4, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_6, UserInput.ACTION_5, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_7, UserInput.ACTION_6, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_8, UserInput.ACTION_7, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_9, UserInput.ACTION_8, KeyType.FirstKey);
		this.assign(KeyString.DIGIT_0, UserInput.ACTION_9, KeyType.FirstKey);
		this.assign(KeyString.MINUS, UserInput.ACTION_10, KeyType.FirstKey);
		this.assign(KeyString.EQUAL, UserInput.ACTION_11, KeyType.FirstKey);

		this.assign(KeyString.NUMPAD_1, UserInput.LOOK_DOWN_LEFT, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_2, UserInput.LOOK_DOWN, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_3, UserInput.LOOK_DOWN_RIGHT, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_4, UserInput.LOOK_LEFT, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_5, UserInput.LOOK_MIDDLE, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_6, UserInput.LOOK_RIGHT, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_7, UserInput.LOOK_UP_LEFT, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_8, UserInput.LOOK_UP, KeyType.FirstKey);
		this.assign(KeyString.NUMPAD_9, UserInput.LOOK_UP_RIGHT, KeyType.FirstKey);

		this.assign(KeyString.KEY_Q, UserInput.SWITCH_BARS, KeyType.FirstKey);

		this.assign(KeyString.KEY_P, UserInput.ZOOM_IN, KeyType.FirstKey);
		this.assign(KeyString.KEY_O, UserInput.ZOOM_OUT, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_Y, UserInput.ZOOM_CYCLE, KeyType.GamePadKey);

		this.assign(KeyString.ENTER, UserInput.OPEN_CHAT, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_X, UserInput.TOGGLE_CHAT, KeyType.GamePadKey);

		this.assign(KeyString.KEY_H, UserInput.TURN_HEAD, KeyType.FirstKey);
		this.assign(KeyString.SLASH, UserInput.COMMAND, KeyType.FirstKey);

		this.assign(KeyString.KEY_B, 	UserInput.BOOP, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_B, UserInput.BOOP, KeyType.GamePadKey);

		this.assign(KeyString.KEY_E, UserInput.INTERACT, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_A, UserInput.INTERACT, KeyType.GamePadKey);

		this.assign(KeyString.KEY_X, UserInput.ACTION_DOWN, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_DOWN, UserInput.ACTION_DOWN, KeyType.GamePadKey);

		this.assign(KeyString.KEY_C, UserInput.ACTION_UP, KeyType.FirstKey);
		this.assign(KeyString.GAMEPAD_BUTTON_UP, UserInput.ACTION_UP, KeyType.GamePadKey);


		this.assign(KeyString.F2, UserInput.IGNORE_ALL_CHAT, KeyType.FirstKey);
		this.assign(KeyString.F3, UserInput.IGNORE_PUBLIC_CHAT, KeyType.FirstKey);
		this.assign(KeyString.F4, UserInput.SEE_THROUGH_OBJECTS, KeyType.FirstKey);
		this.assign(KeyString.F6, UserInput.DISABLE_UI, KeyType.FirstKey);
		this.assign(KeyString.F9, UserInput.DISABLE_TAP_TO_LOOK, KeyType.FirstKey);
		this.assign(KeyString.F10, UserInput.BRIGHT_NIGHT, KeyType.FirstKey);


		this.assign(KeyString.KEY_J, UserInput.TOOL_TILE, KeyType.FirstKey);
		this.assign(KeyString.KEY_F, UserInput.TOOL_PLACE_ENTITIES, KeyType.FirstKey);
		this.assign(KeyString.KEY_T, UserInput.TOOL_CHANGE_WALLS, KeyType.FirstKey);
		this.assign(KeyString.KEY_V, UserInput.TOOL_MOVE_ENTITIES, KeyType.FirstKey);
		this.assign(KeyString.KEY_G, UserInput.TOOL_REMOVE_ENTITIES, KeyType.FirstKey);
		this.assign(KeyString.SPACE, UserInput.NEXT_ENTITY_TYPE, KeyType.FirstKey);
		this.assign(KeyString.KEY_N, UserInput.TOOL_SWITCH_OBJECT_TYPE, KeyType.FirstKey);


		this.assign(KeyString.SPACE, UserInput.SPRINT, KeyType.FirstKey);
		this.assign(KeyString.KEY_R, UserInput.SPRINT, KeyType.SecondKey);

		this.assign(KeyString.SHIFT_LEFT, UserInput.TROT_OR_WALK, KeyType.FirstKey);

		this.assignCombo([KeyString.CONTROL_LEFT, KeyString.KEY_Z], UserInput.UNDO, KeyType.FirstKey);
		this.assignCombo([KeyString.CONTROL_LEFT, KeyString.KEY_Y], UserInput.REDO, KeyType.FirstKey);
		this.assignCombo([KeyString.CONTROL_RIGHT, KeyString.KEY_Z], UserInput.UNDO, KeyType.SecondKey);
		this.assignCombo([KeyString.CONTROL_RIGHT, KeyString.KEY_Y], UserInput.REDO, KeyType.SecondKey);

		this.assign(KeyString.BACKSPACE, UserInput.EDITOR_UNDO, KeyType.FirstKey);
		this.assign(KeyString.DELETE, UserInput.EDITOR_DELETE, KeyType.FirstKey);

		this.assign(KeyString.KEY_M, UserInput.OPEN_MAP, KeyType.FirstKey);

		if (BETA) {
			this.assign(KeyString.BRACKET_RIGHT, UserInput.EDITOR_BRUSH_INCREASE, KeyType.FirstKey);
			this.assign(KeyString.BRACKET_LEFT, UserInput.EDITOR_BRUSH_DECREASE, KeyType.FirstKey);

			this.unassign(UserInput.UP, KeyType.SecondKey);
			this.unassign(UserInput.DOWN, KeyType.SecondKey);
			this.unassign(UserInput.RIGHT, KeyType.SecondKey);
			this.unassign(UserInput.LEFT, KeyType.SecondKey);

			this.assign(KeyString.ARROW_UP, UserInput.EDITOR_UP, KeyType.FirstKey);
			this.assign(KeyString.ARROW_DOWN, UserInput.EDITOR_DOWN, KeyType.FirstKey);
			this.assign(KeyString.ARROW_RIGHT, UserInput.EDITOR_RIGHT, KeyType.FirstKey);
			this.assign(KeyString.ARROW_LEFT, UserInput.EDITOR_LEFT, KeyType.FirstKey);
		}
		if (DEVELOPMENT) {
			this.assign(KeyString.F12, UserInput.DEBUGGER, KeyType.FirstKey);

		}
		this.assignReserved();

		// reset settings
		this.save.cancel();
		this.storageService.removeItem(this.storageKey);
	}

	private assignReserved() {
		this.assign(KeyString.TOUCH_SECOND_CLICK, UserInput.TOUCH_SECOND_CLICK, KeyType.Reserved);
	}

	assign(key: string, event: UserInput, pos: KeyType) {
		const keys = this.mapKeys.get(event) || [undefined, undefined, undefined];
		if (pos !== KeyType.Reserved) {
			keys[pos] = {
				type: KeyInterface.Single,
				key,
			};
		}
		const events = this.map.get(key) || [];
		pushUniq(events, event);
		this.map.set(key, events);
		this.mapKeys.set(event, keys);
		this.save();
	}
	assignCombo(keys: string[], event: UserInput, pos: KeyType) {
		const keysArray = this.mapKeys.get(event) || [undefined, undefined, undefined];
		if (pos !== KeyType.Reserved) {
			keysArray[pos] = {
				type: KeyInterface.Combo,
				keys,
			};
		}
		const key = keys.join('');
		const events = this.mapCombo.get(key) || [];
		pushUniq(events, event);
		this.mapCombo.set(key, events);
		this.mapKeys.set(event, keysArray);
		this.save();
	}
	unassign(event: UserInput, pos: KeyType) {
		const keys = this.mapKeys.get(event);
		if (keys) {
			const keyPress = keys[pos];
			if (keyPress) {
				if (keyPress.type === KeyInterface.Single) {
					const array = this.map.get(keyPress.key) || [];
					removeItem(array, event);
					if (!array.length) {
						this.map.delete(keyPress.key);
					}
					keys[pos] = undefined;
					if (!keys.length) {
						this.mapKeys.delete(event);
					}
				} else {
					const key = keyPress.keys.join('');
					const array = this.mapCombo.get(key) || [];
					removeItem(array, event);
					if (!array.length) {
						this.mapCombo.delete(key);
					}
					keys[pos] = undefined;
					if (!keys.length) {
						this.mapKeys.delete(event);
					}
				}
			}
		}
		this.save();
	}
	getAssignedAll(event: UserInput) {
		return [
			this.getAssigned(event, 0),
			this.getAssigned(event, 1),
			this.getAssigned(event, 2),
		];
	}
	getAssigned(event: UserInput, pos: KeyType)  {
		const keys = this.mapKeys.get(event);
		if (keys) {
			const keyDef = keys[pos];
			if (keyDef) {
				if (keyDef.type === KeyInterface.Single) {
					return [keyDef.key];
				} else {
					return keyDef.keys;
				}
			}
		}
		return [];
	}
	getDuplicates() {
		const mapKeys = Array.from(this.mapKeys).map(e => e[1] as (KeyPress | undefined)[]);
		const checker = new Set<string>();
		const duplicates = new Set<string>();
		for (const keys of mapKeys) {
			for (const key of keys) {
				if (key) {
					const s = key.type === KeyInterface.Single ? key.key : key.keys.join('');
					if (s) {
						if (checker.has(s)) {
							duplicates.add(s);
						}
						checker.add(s);
					}
				}
			}
		}
		return duplicates;
	}
	get(key: string) {
		return this.map.get(key);
	}
	getUserInput(key: string, value: boolean): (UserInput)[] {
		const inputs = this.map.get(key);
		const rtnV: UserInput[] = [];
		if (inputs) {
			for (const input of inputs) {
				rtnV.push(input);
			}
		}
		if (value) {
			pushUniq(this.stack, key);

			const c = this.stack.join('');
			const values = this.mapCombo.get(c);
			if (values) {
				for (const value of values) {
					pushUniq(rtnV, value);
				}
			}
		} else {
			const c = this.stack.join('');
			const values = this.mapCombo.get(c);
			if (last(this.stack) === key) {
				this.stack.pop();
				if (!this.stack.length) {
					if (values) {
						for (const value of values) {
							pushUniq(rtnV, value);
						}
					}
				}
			} else {
				this.stack.length = 0;
			}
			if (values) {
				for (const value of values) {
					pushUniq(rtnV, value);
				}
			}
		}
		return rtnV;
	}
	stringify() {
		const iterator = Array.from(this.mapKeys).filter(i => i[1]);
		return JSON.stringify(iterator);
	}
	parse(raw: string) {
		try {
			const data = JSON.parse(raw) as [UserInput, (KeyPress | undefined)[]][];

			// validate data
			for (const [, defs] of data) {
				for (const def of defs) {
					if (def) {
						if ('type' in def && typeof def.type === 'number') {
							if (def.type === KeyInterface.Single) {
								if (!('key' in def && typeof def.key === 'string')) {
									DEVELOPMENT && console.log(def);
									throw new Error('Malformed object');
								}
							}
							if (def.type === KeyInterface.Combo) {
								if (!('keys' in def && Array.isArray(def.keys) && !def.keys.find(e => typeof e !== 'string'))) {
									DEVELOPMENT && console.log(def);
									throw new Error('Malformed object');
								}
							}
						} else {
							DEVELOPMENT && console.log('malformed object');
						}
					}
				}
			}
			this.mapKeys.clear();
			this.map.clear();
			this.mapCombo.clear();
			for (const obj of data) {
				const type = obj[0];
				const defs = obj[1];
				for (let i = 0; i < defs.length; i++) {
					const def = defs[i];
					if (def) {
						if (def.type === KeyInterface.Single) {
							this.assign(def.key, type, i);
						} else if (def.type === KeyInterface.Combo) {
							this.assignCombo(def.keys, type, i);
						}
					}
				}
			}
			return true;
		} catch (error) {
			DEVELOPMENT && console.error(error);
			return false;
		}
	}
	save = debounce(() => {
		this.storageService.setItem(this.storageKey, this.stringify());
	}, SECOND);
}
