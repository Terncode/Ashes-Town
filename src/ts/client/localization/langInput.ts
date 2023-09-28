import { LocaleIndex } from '../../common/interfaces';
import { DefinedLocalization, LocalizedText } from '../../common/localization';
import { UserInput, KeyString } from '../input/input';

export const localizeInputs: [UserInput, LocaleIndex | string][] = [];
export const localizeKeyMap = new Map<string, LocaleIndex | string>();

function localizeInput(inputUserEvent: UserInput, text: LocalizedText | string) {
	if (typeof text === 'string') {
		localizeInputs.push([inputUserEvent, text]);
	} else {
		localizeInputs.push([inputUserEvent,  DefinedLocalization.define(text)]);
	}
}

function localizeKey(definedKey: KeyString, text: LocalizedText | string) {
	if (typeof text === 'string') {
		localizeKeyMap.set(definedKey, text);
	} else {
		localizeKeyMap.set(definedKey, DefinedLocalization.define(text));
	}
}

localizeInput(UserInput.UP, { default: 'Up', ru: 'Вверх' });
localizeInput(UserInput.DOWN, { default: 'Down', ru: 'Вниз' });
localizeInput(UserInput.LEFT, { default: 'Left', ru: 'Влево' });
localizeInput(UserInput.RIGHT, { default: 'Right', ru: 'Вправо' });

localizeInput(UserInput.BOOP, { default: 'Boop', ru: 'Буп' });
localizeInput(UserInput.ZOOM_IN, { default: 'Zoom in', ru: 'Приблизить' });
localizeInput(UserInput.ZOOM_OUT, { default: 'Zoom out', ru: 'Отдалить' });
localizeInput(UserInput.ZOOM_CYCLE, { default: 'Cycle zoom', ru: 'Зацикленное приближение' });

localizeInput(UserInput.INTERACT, { default: 'Interact', ru: 'Взаимодействие' });

localizeInput(UserInput.SPRINT, { default: 'Sprint', ru: 'Спринт' });
localizeInput(UserInput.TROT_OR_WALK, { default: 'Trot or walk', ru: 'Бег или ходьба' });

localizeInput(UserInput.CRY, { default: 'Cry', ru: 'Плач' });
localizeInput(UserInput.TEARS, { default: 'Tears', ru: 'Слёзы' });
localizeInput(UserInput.HEARTS, { default: 'Hearts', ru: 'Сердечки' });
localizeInput(UserInput.BLUSH, { default: 'Blush', ru: 'Румянец' });
localizeInput(UserInput.SLEEP, { default: 'Sleep', ru: 'Сон' });
localizeInput(UserInput.TURN_HEAD, { default: 'Turn head', ru: 'Поворот головы' });

localizeInput(UserInput.ACTION_DOWN, { default: 'Sit / Lie', ru: 'Сесть / Лечь' });
localizeInput(UserInput.ACTION_UP, { default: 'Stand / Fly', ru: 'Встать / Взлететь' });
localizeInput(UserInput.SWITCH_BARS, { default: 'Switch actions', ru: 'Инвентарь / Действия' });

localizeInput(UserInput.OPEN_CHAT, { default: 'Open chat', ru: 'Открыть чат' });
localizeInput(UserInput.TOGGLE_CHAT, { default: 'Toggle chat', ru: 'Переключить чат' });

localizeInput(UserInput.TOOL_TILE, { default: 'Hold Change tile tool', ru: 'Инструмент для редактирования пола' });
localizeInput(UserInput.TOOL_CHANGE_WALLS, { default: 'Hold change wall tool', ru: 'Инструмент для редактирования стен' });
localizeInput(UserInput.TOOL_MOVE_ENTITIES, { default: 'Hold move/clone entity tool', ru: 'Инструмент для передвижения/клонирования объектов' });
localizeInput(UserInput.TOOL_REMOVE_ENTITIES, { default: 'Hold remove entity tool', ru: 'Инструмент для удаления объектов' });
localizeInput(UserInput.TOOL_SWITCH_OBJECT_TYPE, { default: 'Hold change object type', ru: 'Инструмент для смены типа объекта' });
localizeInput(UserInput.NEXT_ENTITY_TYPE, { default: 'Change entity type', ru: 'Сменить тип объекта' });

localizeInput(UserInput.IGNORE_ALL_CHAT, { default: 'Toggle ignore all chat', ru: 'Переключить игнор. всего чата' });
localizeInput(UserInput.IGNORE_PUBLIC_CHAT, { default: 'Toggle ignore public chat', ru: 'Переключить игнор. публичного чата' });
localizeInput(UserInput.SEE_THROUGH_OBJECTS, { default: 'Toggle see though objects', ru: 'Переключить прозрачные препятствия' });
localizeInput(UserInput.DISABLE_UI, { default: 'Toggle Disable UI', ru: 'Переключить интерфейс' });
localizeInput(UserInput.DISABLE_TAP_TO_LOOK, { default: 'Toggle tap to look', ru: 'Переключить клик-для-изм.-глаз' });
localizeInput(UserInput.BRIGHT_NIGHT, { default: 'Toggle bright night', ru: 'Переключить яркость тьмы' });

localizeInput(UserInput.LOOK_UP_LEFT, { default: 'Look up left', ru: 'Смотреть вверх-влево' });
localizeInput(UserInput.LOOK_UP, { default: 'Look up', ru: 'Смотреть вверх' });
localizeInput(UserInput.LOOK_UP_RIGHT, { default: 'Look up right', ru: 'Смотреть вверх-вправо' });
localizeInput(UserInput.LOOK_LEFT, { default: 'Look left', ru: 'Смотреть влево' });
localizeInput(UserInput.LOOK_MIDDLE, { default: 'Look middle', ru: 'Смотреть по центру' });
localizeInput(UserInput.LOOK_RIGHT, { default: 'Look right', ru: 'Смотреть вправо' });
localizeInput(UserInput.LOOK_DOWN_LEFT, { default: 'Look down left', ru: 'Смотреть вниз-влево' });
localizeInput(UserInput.LOOK_DOWN, { default: 'Look down', ru: 'Смотреть вниз' });
localizeInput(UserInput.LOOK_DOWN_RIGHT, { default: 'Look down right', ru: 'Смотреть вниз-вправо' });

if (BETA) {
	localizeInput(UserInput.OPEN_MAP, { default: 'Open map', ru: 'Открыть карту' });
}

localizeInput(UserInput.ACTION_0, { default: 'Action shortcut 1', ru: 'Действие 1' });
localizeInput(UserInput.ACTION_1, { default: 'Action shortcut 2', ru: 'Действие 2' });
localizeInput(UserInput.ACTION_2, { default: 'Action shortcut 3', ru: 'Действие 3' });
localizeInput(UserInput.ACTION_3, { default: 'Action shortcut 4', ru: 'Действие 4' });
localizeInput(UserInput.ACTION_4, { default: 'Action shortcut 5', ru: 'Действие 5' });
localizeInput(UserInput.ACTION_5, { default: 'Action shortcut 6', ru: 'Действие 6' });
localizeInput(UserInput.ACTION_6, { default: 'Action shortcut 7', ru: 'Действие 7' });
localizeInput(UserInput.ACTION_7, { default: 'Action shortcut 8', ru: 'Действие 8' });
localizeInput(UserInput.ACTION_8, { default: 'Action shortcut 9', ru: 'Действие 9' });
localizeInput(UserInput.ACTION_10, { default: 'Action shortcut 10', ru: 'Действие 10' });
localizeInput(UserInput.ACTION_11, { default: 'Action shortcut 11', ru: 'Действие 11' });

localizeInput(UserInput.UNDO, { default: 'Undo', ru: 'Отмена' });
localizeInput(UserInput.REDO, { default: 'Redo', ru: 'Повтор' });

if (BETA) {
	localizeInput(UserInput.EDITOR_UNDO, 'Editor undo');
	localizeInput(UserInput.EDITOR_DELETE, 'Editor delete');
	localizeInput(UserInput.EDITOR_BRUSH_INCREASE, 'Editor brush increase');
	localizeInput(UserInput.EDITOR_BRUSH_DECREASE, 'Editor brush decrease');
	localizeInput(UserInput.EDITOR_LEFT, 'Editor left');
	localizeInput(UserInput.EDITOR_RIGHT, 'Editor right');
	localizeInput(UserInput.EDITOR_UP, 'Editor up');
	localizeInput(UserInput.EDITOR_DOWN, 'Editor down');
}

if (DEVELOPMENT) {
	localizeInput(UserInput.DEBUGGER, 'Debugger');

	localizeInput(UserInput.DEBUGGER_SHOW_HELPERS, 'DEV show helpers');
	localizeInput(UserInput.DEBUGGER_SHOW_COLLIDERS_MAP, 'DEV show colliders map');
	localizeInput(UserInput.DEBUGGER_SHOW_INTERACT_BOUNDS, 'DEV show interact bounds');
	localizeInput(UserInput.DEBUGGER_SHOW_TRIGGERS, 'DEV show triggers');
	localizeInput(UserInput.DEBUGGER_SHOW_DETAILS_INFO, 'DEV show details info');
	localizeInput(UserInput.DEBUGGER_SHOW_PALETTE, 'DEV show palette');
	localizeInput(UserInput.DEBUGGER_SHOW_REGION, 'DEV show region');
	localizeInput(UserInput.DEBUGGER_SHOW_INFO, 'DEV show info');
	localizeInput(UserInput.DEBUGGER_TOGGLE_GRAYSCALE, 'DEV toggle grayscale');
	localizeInput(UserInput.DEBUGGER_SHOW_BOUNDS, 'DEV show bounds');
	localizeInput(UserInput.DEBUGGER_SHOW_COLLIDERS, 'DEV show colliders');
	localizeInput(UserInput.DEBUGGER_SHOW_ENTITIES_IDS, 'DEV show entities ids');
	localizeInput(UserInput.DEBUGGER_SHOW_COVER_BOUNDS, 'DEV show cover bounds');
	localizeInput(UserInput.DEBUGGER_SHOW_TAP_TO_LOOK, 'DEV show tap to look');
	localizeInput(UserInput.DEBUGGER_SHOW_DEBUG_GRAPH, 'DEV show debug graph');
	localizeInput(UserInput.DEBUGGER_SHOW_HIGHLIGHT_MAP, 'DEV show highlight map');
	localizeInput(UserInput.DEBUGGER_SHOW_SHOW_WALKABLE_MAP, 'DEV show show walkable map');
	localizeInput(UserInput.DEBUGGER_SHOW_TILE_GRID, 'DEV show tile grid');
	localizeInput(UserInput.DEBUGGER_SHOW_TILE_INDICES, 'DEV show tile indices');
}


localizeKey(KeyString.BACKSPACE, 'Backspace');
localizeKey(KeyString.TAB, 'Tab');
localizeKey(KeyString.ENTER, 'Enter');

localizeKey(KeyString.SHIFT_RIGHT, { default: 'Shift right', ru: 'Правый Shift'});
localizeKey(KeyString.SHIFT_LEFT, { default: 'Shift left', ru: 'Левый Shift'});
localizeKey(KeyString.CONTROL_RIGHT, { default: 'Ctrl right', ru: 'Правый Ctrl'});
localizeKey(KeyString.CONTROL_LEFT, { default: 'Ctrl left', ru: 'Левый Ctrl'});
localizeKey(KeyString.ALT_RIGHT, { default: 'Alt right', ru: 'Правый Alt'});
localizeKey(KeyString.ALT_LEFT, { default: 'Alt left', ru: 'Левый Alt'});
localizeKey(KeyString.CAPS_LOCK, 'Caps Lock');

localizeKey(KeyString.PAGE_DOWN, 'Page Down');
localizeKey(KeyString.PAGE_UP, 'Page Up');
localizeKey(KeyString.HOME, 'Home');
localizeKey(KeyString.END, 'End');
localizeKey(KeyString.DELETE, 'Delete');
localizeKey(KeyString.INSERT, 'Insert');

localizeKey(KeyString.ARROW_UP, { default: 'Arrow Up', ru: 'Стрелка Вверх'});
localizeKey(KeyString.ARROW_LEFT, { default: 'Arrow Left', ru: 'Стрелка Влево'});
localizeKey(KeyString.ARROW_RIGHT, { default: 'Arrow Right', ru: 'Стрелка Вправо'});
localizeKey(KeyString.ARROW_DOWN, { default: 'Arrow Down', ru: 'Стрелка Вниз'});

localizeKey(KeyString.METALEFT, 'Meta'); // Windows key
localizeKey(KeyString.SPACE, { default: 'Space bar', ru: 'Пробел'});
localizeKey(KeyString.DIGIT_1, '1');
localizeKey(KeyString.DIGIT_0, '0');
localizeKey(KeyString.DIGIT_2, '2');
localizeKey(KeyString.DIGIT_3, '3');
localizeKey(KeyString.DIGIT_4, '4');
localizeKey(KeyString.DIGIT_5, '5');
localizeKey(KeyString.DIGIT_6, '6');
localizeKey(KeyString.DIGIT_7, '7');
localizeKey(KeyString.DIGIT_8, '8');
localizeKey(KeyString.DIGIT_9, '9');
localizeKey(KeyString.KEY_A, 'A');
localizeKey(KeyString.KEY_B, 'B');
localizeKey(KeyString.KEY_C, 'C');
localizeKey(KeyString.KEY_D, 'D');
localizeKey(KeyString.KEY_E, 'E');
localizeKey(KeyString.KEY_F, 'F');
localizeKey(KeyString.KEY_G, 'G');
localizeKey(KeyString.KEY_H, 'H');
localizeKey(KeyString.KEY_I, 'I');
localizeKey(KeyString.KEY_J, 'J');
localizeKey(KeyString.KEY_K, 'K');
localizeKey(KeyString.KEY_L, 'L');
localizeKey(KeyString.KEY_M, 'M');
localizeKey(KeyString.KEY_N, 'N');
localizeKey(KeyString.KEY_O, 'O');
localizeKey(KeyString.KEY_P, 'P');
localizeKey(KeyString.KEY_Q, 'Q');
localizeKey(KeyString.KEY_R, 'R');
localizeKey(KeyString.KEY_S, 'S');
localizeKey(KeyString.KEY_U, 'U');
localizeKey(KeyString.KEY_X, 'X');
localizeKey(KeyString.KEY_Z, 'Z');
localizeKey(KeyString.KEY_V, 'V');
localizeKey(KeyString.KEY_Y, 'Y');
localizeKey(KeyString.KEY_T, 'T');
localizeKey(KeyString.KEY_W, 'W');
localizeKey(KeyString.NUMPAD_0, 'Num 0');
localizeKey(KeyString.NUMPAD_1, 'Num 1');
localizeKey(KeyString.NUMPAD_2, 'Num 2');
localizeKey(KeyString.NUMPAD_3, 'Num 3');
localizeKey(KeyString.NUMPAD_4, 'Num 4');
localizeKey(KeyString.NUMPAD_5, 'Num 5');
localizeKey(KeyString.NUMPAD_6, 'Num 6');
localizeKey(KeyString.NUMPAD_7, 'Num 7');
localizeKey(KeyString.NUMPAD_8, 'Num 8');
localizeKey(KeyString.NUMPAD_9, 'Num 9');
localizeKey(KeyString.NUMPAD_MULTIPLY, { default: 'Num *'});
localizeKey(KeyString.NUMPAD_ADD, { default: 'Num +'});
localizeKey(KeyString.NUMPAD_SUBTRACT, { default: 'Num -'});
localizeKey(KeyString.NUMPAD_DIVIDE, { default: 'Num /'});
localizeKey(KeyString.NUMPAD_ENTER, { default: 'Num	Enter'});
localizeKey(KeyString.NUMPAD_DECIMAL, { default: 'Num .', ru: 'Num .'}); // . or , depends on region
localizeKey(KeyString.F1, 'F1');
localizeKey(KeyString.F2, 'F2');
localizeKey(KeyString.F3, 'F3');
localizeKey(KeyString.F4, 'F4');
localizeKey(KeyString.F5, 'F5');
localizeKey(KeyString.F6, 'F6');
localizeKey(KeyString.F7, 'F7');
localizeKey(KeyString.F8, 'F8');
localizeKey(KeyString.F9, 'F9');
localizeKey(KeyString.F10, 'F10');
localizeKey(KeyString.F11, 'F11');
localizeKey(KeyString.F12, 'F12');
localizeKey(KeyString.MINUS, '-');
localizeKey(KeyString.EQUAL, '=');
localizeKey(KeyString.SEMICOLON, ';');
localizeKey(KeyString.COMMA, ',');
localizeKey(KeyString.BACK_QUOTE, '`');
localizeKey(KeyString.SLASH, '/');
localizeKey(KeyString.PERIOD, '.');
localizeKey(KeyString.BACK_SLASH, '\\');
localizeKey(KeyString.QUOTE, '"');

localizeKey(KeyString.GAMEPAD_BUTTON_A, 'Gamepad A');
localizeKey(KeyString.GAMEPAD_BUTTON_B, 'Gamepad B');
localizeKey(KeyString.GAMEPAD_BUTTON_X, 'Gamepad X');
localizeKey(KeyString.GAMEPAD_BUTTON_Y, 'Gamepad Y');
localizeKey(KeyString.GAMEPAD_BUTTON_L1, 'Gamepad L1');
localizeKey(KeyString.GAMEPAD_BUTTON_R1, 'Gamepad R1');
localizeKey(KeyString.GAMEPAD_BUTTON_L2, 'Gamepad L2');
localizeKey(KeyString.GAMEPAD_BUTTON_R2, 'Gamepad R2');
localizeKey(KeyString.GAMEPAD_BUTTON_START, 'Gamepad start');
localizeKey(KeyString.GAMEPAD_BUTTON_SELECT, 'Gamepad select');
localizeKey(KeyString.GAMEPAD_BUTTON_ANALOG1, 'Gamepad analog1'); // ?
localizeKey(KeyString.GAMEPAD_BUTTON_ANALOG2, 'Gamepad analog2'); // ?
localizeKey(KeyString.GAMEPAD_BUTTON_UP,    'Gamepad up');
localizeKey(KeyString.GAMEPAD_BUTTON_DOWN,  'Gamepad down');
localizeKey(KeyString.GAMEPAD_BUTTON_LEFT,  'Gamepad left');
localizeKey(KeyString.GAMEPAD_BUTTON_RIGHT, 'Gamepad right');

