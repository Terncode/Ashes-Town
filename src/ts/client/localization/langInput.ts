import { LocaleIndex, LocalizedText } from '../../common/localization';
import { definedLocalization } from '../gameUtils';
import { UserInput, KeyString } from '../input/input';

export const localizeInputs: [UserInput, LocaleIndex | string][] = [];
export const localizeKeyMap = new Map<string, LocaleIndex>();

function localizeInput(inputUserEvent: UserInput, text: LocalizedText | string) {
	if (typeof text === 'string') {
		localizeInputs.push([inputUserEvent, text]);
	} else {
		localizeInputs.push([inputUserEvent,  definedLocalization.define(text)]);
	}
}

function localizeKey(definedKey: KeyString, text: LocalizedText) {
	localizeKeyMap.set(definedKey, definedLocalization.define(text));
}

localizeInput(UserInput.UP, { default: 'Up', /*ru: ''*/ });
localizeInput(UserInput.DOWN, { default: 'Down', /*ru: ''*/ });
localizeInput(UserInput.LEFT, { default: 'Left', /*ru: ''*/ });
localizeInput(UserInput.RIGHT, { default: 'Right', /*ru: ''*/ });

localizeInput(UserInput.BOOP, { default: 'Boop', /*ru: ''*/ });
localizeInput(UserInput.ZOOM_IN, { default: 'Zoom in', /*ru: ''*/ });
localizeInput(UserInput.ZOOM_OUT, { default: 'Zoom out', /*ru: ''*/ });
localizeInput(UserInput.ZOOM_CYCLE, { default: 'Cycle zoom', /*ru: ''*/ });

localizeInput(UserInput.INTERACT, { default: 'Interact', /*ru: ''*/ });

localizeInput(UserInput.SPRINT, { default: 'Sprint', /*ru: ''*/ });
localizeInput(UserInput.TROT_OR_WALK, { default: 'Trot or walk', /*ru: ''*/ });

localizeInput(UserInput.CRY, { default: 'Cry', /*ru: ''*/ });
localizeInput(UserInput.TEARS, { default: 'Tears', /*ru: ''*/ });
localizeInput(UserInput.HEARTS, { default: 'Hears', /*ru: ''*/ });
localizeInput(UserInput.BLUSH, { default: 'Blush', /*ru: ''*/ });
localizeInput(UserInput.SLEEP, { default: 'Sleep', /*ru: ''*/ });
localizeInput(UserInput.TURN_HEAD, { default: 'Turn head', /*ru: ''*/ });

localizeInput(UserInput.ACTION_DOWN, { default: 'Lay / Sit', /*ru: ''*/ });
localizeInput(UserInput.ACTION_UP, { default: 'Stand / Fly', /*ru: ''*/ });
localizeInput(UserInput.SWITCH_BARS, { default: 'Switch actions', /*ru: ''*/ });

localizeInput(UserInput.OPEN_CHAT, { default: 'Open chat', /*ru: ''*/ });
localizeInput(UserInput.TOGGLE_CHAT, { default: 'Toggle chat', /*ru: ''*/ });

localizeInput(UserInput.TOOL_TILE, { default: 'Hold Change tile tool', /*ru: ''*/ });
localizeInput(UserInput.TOOL_ENTITIES, { default: 'Hold object placement tool', /*ru: ''*/ });
localizeInput(UserInput.TOOL_CHANGE_WALLS, { default: 'Hold Change wall tool', /*ru: ''*/ });
localizeInput(UserInput.TOOL_MOVE_ENTITIES, { default: 'Hold move entity tool', /*ru: ''*/ });
localizeInput(UserInput.TOOL_REMOVE_ENTITIES, { default: 'Hold remove entity tool', /*ru: ''*/ });
localizeInput(UserInput.NEXT_ENTITY_TYPE, { default: 'Change entity type', /*ru: ''*/ });

localizeInput(UserInput.IGNORE_ALL_CHAT, { default: 'Toggle ignore all chat', /*ru: ''*/ });
localizeInput(UserInput.IGNORE_PUBLIC_CHAT, { default: 'Toggle ignore public chat', /*ru: ''*/ });
localizeInput(UserInput.SEE_THROUGH_OBJECTS, { default: 'Toggle see though objects', /*ru: ''*/ });
localizeInput(UserInput.DISABLE_UI, { default: 'Toggle Disable UI', /*ru: ''*/ });
localizeInput(UserInput.DISABLE_TAP_TO_LOOK, { default: 'Toggle tap to look', /*ru: ''*/ });
localizeInput(UserInput.BRIGHT_NIGHT, { default: 'Toggle bright night', /*ru: ''*/ });

localizeInput(UserInput.LOOK_UP_LEFT, { default: 'Look up left', /*ru: ''*/ });
localizeInput(UserInput.LOOK_UP, { default: 'Look up', /*ru: ''*/ });
localizeInput(UserInput.LOOK_UP_RIGHT, { default: 'Look up right', /*ru: ''*/ });
localizeInput(UserInput.LOOK_LEFT, { default: 'Look left', /*ru: ''*/ });
localizeInput(UserInput.LOOK_MIDDLE, { default: 'Look middle', /*ru: ''*/ });
localizeInput(UserInput.LOOK_RIGHT, { default: 'Look right', /*ru: ''*/ });
localizeInput(UserInput.LOOK_DOWN_LEFT, { default: 'Look down left', /*ru: ''*/ });
localizeInput(UserInput.LOOK_DOWN, { default: 'Look down', /*ru: ''*/ });
localizeInput(UserInput.LOOK_DOWN_RIGHT, { default: 'Look down right', /*ru: ''*/ });

localizeInput(UserInput.ACTION_0, { default: 'Action shortcut 1', /*ru: ''*/ });
localizeInput(UserInput.ACTION_1, { default: 'Action shortcut 2', /*ru: ''*/ });
localizeInput(UserInput.ACTION_2, { default: 'Action shortcut 3', /*ru: ''*/ });
localizeInput(UserInput.ACTION_3, { default: 'Action shortcut 4', /*ru: ''*/ });
localizeInput(UserInput.ACTION_4, { default: 'Action shortcut 5', /*ru: ''*/ });
localizeInput(UserInput.ACTION_5, { default: 'Action shortcut 6', /*ru: ''*/ });
localizeInput(UserInput.ACTION_6, { default: 'Action shortcut 7', /*ru: ''*/ });
localizeInput(UserInput.ACTION_7, { default: 'Action shortcut 8', /*ru: ''*/ });
localizeInput(UserInput.ACTION_8, { default: 'Action shortcut 9', /*ru: ''*/ });
localizeInput(UserInput.ACTION_10, { default: 'Action shortcut 10', /*ru: ''*/ });
localizeInput(UserInput.ACTION_11, { default: 'Action shortcut 11', /*ru: ''*/ });
localizeInput(UserInput.ACTION_12, { default: 'Action shortcut 12', /*ru: ''*/ });

localizeInput(UserInput.UNDO, { default: 'Undo', /*ru: ''*/ });
localizeInput(UserInput.REDO, { default: 'Redo', /*ru: ''*/ });

if (DEVELOPMENT) {
	localizeInput(UserInput.EDITOR_UNDO, 'Editor undo');
	localizeInput(UserInput.EDITOR_DELETE, 'Editor delete');
	localizeInput(UserInput.EDITOR_BRUSH_INCREASE, 'Editor brush increase');
	localizeInput(UserInput.EDITOR_BRUSH_DECREASE, 'Editor brush decrease');
	localizeInput(UserInput.DEBUGGER, 'Debugger');
}


localizeKey(KeyString.BACKSPACE, { default: 'Backspace' });
localizeKey(KeyString.TAB, { default: 'tab' /*ru: ''*/});
localizeKey(KeyString.ENTER, { default: 'Enter' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_ENTER, { default: 'Num	 enter' /*ru: ''*/});
localizeKey(KeyString.SHIFT_RIGHT, { default: 'Shift right' /*ru: ''*/});
localizeKey(KeyString.SHIFT_LEFT, { default: 'Shift left' /*ru: ''*/});
localizeKey(KeyString.CONTROL_LEFT, { default: 'Ctrl left' /*ru: ''*/});
localizeKey(KeyString.CONTROL_RIGHT, { default: 'CTRL right' /*ru: ''*/});
localizeKey(KeyString.ALT_LEFT, { default: 'Alt left' /*ru: ''*/});
localizeKey(KeyString.ALT_RIGHT, { default: 'Alt right' /*ru: ''*/});
localizeKey(KeyString.CAPS_LOCK, { default: 'Caps lock' /*ru: ''*/});
localizeKey(KeyString.PAGE_DOWN, { default: 'Page down' /*ru: ''*/});
localizeKey(KeyString.PAGE_UP, { default: 'Page up' /*ru: ''*/});
localizeKey(KeyString.HOME, { default: 'Home' /*ru: ''*/});
localizeKey(KeyString.ARROW_LEFT, { default: 'Arrow left' /*ru: ''*/});
localizeKey(KeyString.END, { default: 'End' /*ru: ''*/});
localizeKey(KeyString.ARROW_RIGHT, { default: 'Arrow right' /*ru: ''*/});
localizeKey(KeyString.ARROW_DOWN, { default: 'Arrow down' /*ru: ''*/});
localizeKey(KeyString.DELETE, { default: 'Delete' /*ru: ''*/});
localizeKey(KeyString.INSERT, { default: 'Insert' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_DECIMAL, { default: 'Num decimal' /*ru: ''*/}); // . or , depends on region

localizeKey(KeyString.METALEFT, { default: 'Meta' /*ru: ''*/}); // Windows key
localizeKey(KeyString.ARROW_UP, { default: 'Arrow up' /*ru: ''*/});
localizeKey(KeyString.SPACE, { default: 'Space bar' /*ru: ''*/});
localizeKey(KeyString.DIGIT_1, { default: '1' /*ru: ''*/});
localizeKey(KeyString.DIGIT_0, { default: '0' /*ru: ''*/});
localizeKey(KeyString.DIGIT_2, { default: '2' /*ru: ''*/});
localizeKey(KeyString.DIGIT_3, { default: '3' /*ru: ''*/});
localizeKey(KeyString.DIGIT_4, { default: '4' /*ru: ''*/});
localizeKey(KeyString.DIGIT_5, { default: '5' /*ru: ''*/});
localizeKey(KeyString.DIGIT_6, { default: '6' /*ru: ''*/});
localizeKey(KeyString.DIGIT_7, { default: '7' /*ru: ''*/});
localizeKey(KeyString.DIGIT_8, { default: '8' /*ru: ''*/});
localizeKey(KeyString.DIGIT_9, { default: '9' /*ru: ''*/});
localizeKey(KeyString.KEY_A, { default: 'A' /*ru: ''*/});
localizeKey(KeyString.KEY_B, { default: 'B' /*ru: ''*/});
localizeKey(KeyString.KEY_C, { default: 'C' /*ru: ''*/});
localizeKey(KeyString.KEY_D, { default: 'D' /*ru: ''*/});
localizeKey(KeyString.KEY_E, { default: 'E' /*ru: ''*/});
localizeKey(KeyString.KEY_F, { default: 'F' /*ru: ''*/});
localizeKey(KeyString.KEY_G, { default: 'G' /*ru: ''*/});
localizeKey(KeyString.KEY_H, { default: 'H' /*ru: ''*/});
localizeKey(KeyString.KEY_I, { default: 'I' /*ru: ''*/});
localizeKey(KeyString.KEY_J, { default: 'J' /*ru: ''*/});
localizeKey(KeyString.KEY_K, { default: 'K' /*ru: ''*/});
localizeKey(KeyString.KEY_L, { default: 'L' /*ru: ''*/});
localizeKey(KeyString.KEY_M, { default: 'M' /*ru: ''*/});
localizeKey(KeyString.KEY_N, { default: 'N' /*ru: ''*/});
localizeKey(KeyString.KEY_O, { default: 'O' /*ru: ''*/});
localizeKey(KeyString.KEY_P, { default: 'P' /*ru: ''*/});
localizeKey(KeyString.KEY_Q, { default: 'Q' /*ru: ''*/});
localizeKey(KeyString.KEY_R, { default: 'R' /*ru: ''*/});
localizeKey(KeyString.KEY_S, { default: 'S' /*ru: ''*/});
localizeKey(KeyString.KEY_U, { default: 'U' /*ru: ''*/});
localizeKey(KeyString.KEY_X, { default: 'X' /*ru: ''*/});
localizeKey(KeyString.KEY_Z, { default: 'Z' /*ru: ''*/});
localizeKey(KeyString.KEY_V, { default: 'V' /*ru: ''*/});
localizeKey(KeyString.KEY_Y, { default: 'Y' /*ru: ''*/});
localizeKey(KeyString.KEY_T, { default: 'T' /*ru: ''*/});
localizeKey(KeyString.KEY_W, { default: 'W' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_0, { default: 'Num 0' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_1, { default: 'Num 1' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_2, { default: 'Num 2' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_3, { default: 'Num 3' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_4, { default: 'Num 4' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_5, { default: 'Num 5' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_6, { default: 'Num 6' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_7, { default: 'Num 7' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_8, { default: 'Num 8' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_9, { default: 'Num 9' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_MULTIPLY, { default: 'Num *' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_ADD, { default: 'Num +' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_SUBTRACT, { default: 'Num -' /*ru: ''*/});
localizeKey(KeyString.NUMPAD_DIVIDE, { default: 'Num /' /*ru: ''*/});
localizeKey(KeyString.F1, { default: 'F1' /*ru: ''*/});
localizeKey(KeyString.F2, { default: 'F2' /*ru: ''*/});
localizeKey(KeyString.F3, { default: 'F3' /*ru: ''*/});
localizeKey(KeyString.F4, { default: 'F4' /*ru: ''*/});
localizeKey(KeyString.F5, { default: 'F5' /*ru: ''*/});
localizeKey(KeyString.F6, { default: 'F6' /*ru: ''*/});
localizeKey(KeyString.F7, { default: 'F7' /*ru: ''*/});
localizeKey(KeyString.F8, { default: 'F8' /*ru: ''*/});
localizeKey(KeyString.F9, { default: 'F9' /*ru: ''*/});
localizeKey(KeyString.F10, { default: 'F10' /*ru: ''*/});
localizeKey(KeyString.F11, { default: 'F11' /*ru: ''*/});
localizeKey(KeyString.F12, { default: 'F12' /*ru: ''*/});
localizeKey(KeyString.MINUS, { default: '-' /*ru: ''*/});
localizeKey(KeyString.EQUAL, { default: '=' /*ru: ''*/});
localizeKey(KeyString.SEMICOLON, { default: ';' /*ru: ''*/});
localizeKey(KeyString.COMMA, { default: ',' /*ru: ''*/});
localizeKey(KeyString.BACK_QUOTE, { default: '`' /*ru: ''*/});
localizeKey(KeyString.SLASH, { default: '/' /*ru: ''*/});
localizeKey(KeyString.PERIOD, { default: '.', 'en-gb': 'Full stop' /*ru: ''*/});
localizeKey(KeyString.BACK_SLASH, { default: '\\' /*ru: ''*/});
localizeKey(KeyString.QUOTE, { default: '"' /*ru: ''*/});

localizeKey(KeyString.GAMEPAD_BUTTON_A, { default:  'Gamepad A' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_B, { default:  'Gamepad B' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_X, { default:  'Gamepad X' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_Y, { default:  'Gamepad Y' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_L1, { default: 'Gamepad L1' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_R1, { default: 'Gamepad R1' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_L2, { default: 'Gamepad L2' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_R2, { default: 'Gamepad R2' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_START, { default: 'Gamepad start' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_SELECT, { default: 'Gamepad select' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_ANALOG1, { default: 'Gamepad analog1' /*ru: ''*/}); // ?
localizeKey(KeyString.GAMEPAD_BUTTON_ANALOG2, { default: 'Gamepad analog2' /*ru: ''*/}); // ?
localizeKey(KeyString.GAMEPAD_BUTTON_UP, { default: 'Gamepad up' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_DOWN, { default: 'Gamepad down' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_LEFT, { default: 'Gamepad left' /*ru: ''*/});
localizeKey(KeyString.GAMEPAD_BUTTON_RIGHT, { default: 'Gamepad right' /*ru: ''*/});
