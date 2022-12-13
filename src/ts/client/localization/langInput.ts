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

localizeInput(UserInput.TOOL_TILE, { default: 'Hold Change tile tool', ru: 'Инструмент для редактирования земли' });
localizeInput(UserInput.TOOL_ENTITIES, { default: 'Hold object placement tool', ru: 'Инструмент для установки объектов' });
localizeInput(UserInput.TOOL_CHANGE_WALLS, { default: 'Hold Change wall tool', ru: 'Инструмент для редактирования стен' });
localizeInput(UserInput.TOOL_MOVE_ENTITIES, { default: 'Hold move entity tool', ru: 'Инструмент для передвижения объектов' });
localizeInput(UserInput.TOOL_REMOVE_ENTITIES, { default: 'Hold remove entity tool', ru: 'Инструмент для удаления объектов' });
localizeInput(UserInput.NEXT_ENTITY_TYPE, { default: 'Change entity type', ru: 'Инструмент для смены типа объектов' });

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

if (DEVELOPMENT) {
	localizeInput(UserInput.EDITOR_UNDO, 'Editor undo');
	localizeInput(UserInput.EDITOR_DELETE, 'Editor delete');
	localizeInput(UserInput.EDITOR_BRUSH_INCREASE, 'Editor brush increase');
	localizeInput(UserInput.EDITOR_BRUSH_DECREASE, 'Editor brush decrease');
	localizeInput(UserInput.DEBUGGER, 'Debugger');
}


localizeKey(KeyString.BACKSPACE, { default: 'Backspace' });
localizeKey(KeyString.TAB, { default: 'Tab'});
localizeKey(KeyString.ENTER, { default: 'Enter'});

localizeKey(KeyString.SHIFT_RIGHT, { default: 'Shift right', ru: 'Правый Shift'});
localizeKey(KeyString.SHIFT_LEFT, { default: 'Shift left', ru: 'Левый Shift'});
localizeKey(KeyString.CONTROL_RIGHT, { default: 'Ctrl right', ru: 'Правый Ctrl'});
localizeKey(KeyString.CONTROL_LEFT, { default: 'Ctrl left', ru: 'Левый Ctrl'});
localizeKey(KeyString.ALT_RIGHT, { default: 'Alt right', ru: 'Правый Alt'});
localizeKey(KeyString.ALT_LEFT, { default: 'Alt left', ru: 'Левый Alt'});
localizeKey(KeyString.CAPS_LOCK, { default: 'Caps Lock'});

localizeKey(KeyString.PAGE_DOWN, { default: 'Page Down'});
localizeKey(KeyString.PAGE_UP, { default: 'Page Up'});
localizeKey(KeyString.HOME, { default: 'Home'});
localizeKey(KeyString.END, { default: 'End'});
localizeKey(KeyString.DELETE, { default: 'Delete'});
localizeKey(KeyString.INSERT, { default: 'Insert'});

localizeKey(KeyString.ARROW_UP, { default: 'Arrow Up', ru: 'Стрелка Вверх'});
localizeKey(KeyString.ARROW_LEFT, { default: 'Arrow Left', ru: 'Стрелка Влево'});
localizeKey(KeyString.ARROW_RIGHT, { default: 'Arrow Right', ru: 'Стрелка Вправо'});
localizeKey(KeyString.ARROW_DOWN, { default: 'Arrow Down', ru: 'Стрелка Вниз'});

localizeKey(KeyString.METALEFT, { default: 'Meta'}); // Windows key
localizeKey(KeyString.SPACE, { default: 'Space bar', ru: 'Пробел'});
localizeKey(KeyString.DIGIT_1, { default: '1'});
localizeKey(KeyString.DIGIT_0, { default: '0'});
localizeKey(KeyString.DIGIT_2, { default: '2'});
localizeKey(KeyString.DIGIT_3, { default: '3'});
localizeKey(KeyString.DIGIT_4, { default: '4'});
localizeKey(KeyString.DIGIT_5, { default: '5'});
localizeKey(KeyString.DIGIT_6, { default: '6'});
localizeKey(KeyString.DIGIT_7, { default: '7'});
localizeKey(KeyString.DIGIT_8, { default: '8'});
localizeKey(KeyString.DIGIT_9, { default: '9'});
localizeKey(KeyString.KEY_A, { default: 'A'});
localizeKey(KeyString.KEY_B, { default: 'B'});
localizeKey(KeyString.KEY_C, { default: 'C'});
localizeKey(KeyString.KEY_D, { default: 'D'});
localizeKey(KeyString.KEY_E, { default: 'E'});
localizeKey(KeyString.KEY_F, { default: 'F'});
localizeKey(KeyString.KEY_G, { default: 'G'});
localizeKey(KeyString.KEY_H, { default: 'H'});
localizeKey(KeyString.KEY_I, { default: 'I'});
localizeKey(KeyString.KEY_J, { default: 'J'});
localizeKey(KeyString.KEY_K, { default: 'K'});
localizeKey(KeyString.KEY_L, { default: 'L'});
localizeKey(KeyString.KEY_M, { default: 'M'});
localizeKey(KeyString.KEY_N, { default: 'N'});
localizeKey(KeyString.KEY_O, { default: 'O'});
localizeKey(KeyString.KEY_P, { default: 'P'});
localizeKey(KeyString.KEY_Q, { default: 'Q'});
localizeKey(KeyString.KEY_R, { default: 'R'});
localizeKey(KeyString.KEY_S, { default: 'S'});
localizeKey(KeyString.KEY_U, { default: 'U'});
localizeKey(KeyString.KEY_X, { default: 'X'});
localizeKey(KeyString.KEY_Z, { default: 'Z'});
localizeKey(KeyString.KEY_V, { default: 'V'});
localizeKey(KeyString.KEY_Y, { default: 'Y'});
localizeKey(KeyString.KEY_T, { default: 'T'});
localizeKey(KeyString.KEY_W, { default: 'W'});
localizeKey(KeyString.NUMPAD_0, { default: 'Num 0'});
localizeKey(KeyString.NUMPAD_1, { default: 'Num 1'});
localizeKey(KeyString.NUMPAD_2, { default: 'Num 2'});
localizeKey(KeyString.NUMPAD_3, { default: 'Num 3'});
localizeKey(KeyString.NUMPAD_4, { default: 'Num 4'});
localizeKey(KeyString.NUMPAD_5, { default: 'Num 5'});
localizeKey(KeyString.NUMPAD_6, { default: 'Num 6'});
localizeKey(KeyString.NUMPAD_7, { default: 'Num 7'});
localizeKey(KeyString.NUMPAD_8, { default: 'Num 8'});
localizeKey(KeyString.NUMPAD_9, { default: 'Num 9'});
localizeKey(KeyString.NUMPAD_MULTIPLY, { default: 'Num *'});
localizeKey(KeyString.NUMPAD_ADD, { default: 'Num +'});
localizeKey(KeyString.NUMPAD_SUBTRACT, { default: 'Num -'});
localizeKey(KeyString.NUMPAD_DIVIDE, { default: 'Num /'});
localizeKey(KeyString.NUMPAD_ENTER, { default: 'Num	Enter'});
localizeKey(KeyString.NUMPAD_DECIMAL, { default: 'Num .', ru: 'Num .'}); // . or , depends on region
localizeKey(KeyString.F1, { default: 'F1'});
localizeKey(KeyString.F2, { default: 'F2'});
localizeKey(KeyString.F3, { default: 'F3'});
localizeKey(KeyString.F4, { default: 'F4'});
localizeKey(KeyString.F5, { default: 'F5'});
localizeKey(KeyString.F6, { default: 'F6'});
localizeKey(KeyString.F7, { default: 'F7'});
localizeKey(KeyString.F8, { default: 'F8'});
localizeKey(KeyString.F9, { default: 'F9'});
localizeKey(KeyString.F10, { default: 'F10'});
localizeKey(KeyString.F11, { default: 'F11'});
localizeKey(KeyString.F12, { default: 'F12'});
localizeKey(KeyString.MINUS, { default: '-'});
localizeKey(KeyString.EQUAL, { default: '='});
localizeKey(KeyString.SEMICOLON, { default: ';'});
localizeKey(KeyString.COMMA, { default: ','});
localizeKey(KeyString.BACK_QUOTE, { default: '`'});
localizeKey(KeyString.SLASH, { default: '/'});
localizeKey(KeyString.PERIOD, { default: '.'});
localizeKey(KeyString.BACK_SLASH, { default: '\\'});
localizeKey(KeyString.QUOTE, { default: '"'});

localizeKey(KeyString.GAMEPAD_BUTTON_A, { default:  'Gamepad A'});
localizeKey(KeyString.GAMEPAD_BUTTON_B, { default:  'Gamepad B'});
localizeKey(KeyString.GAMEPAD_BUTTON_X, { default:  'Gamepad X'});
localizeKey(KeyString.GAMEPAD_BUTTON_Y, { default:  'Gamepad Y'});
localizeKey(KeyString.GAMEPAD_BUTTON_L1, { default: 'Gamepad L1'});
localizeKey(KeyString.GAMEPAD_BUTTON_R1, { default: 'Gamepad R1'});
localizeKey(KeyString.GAMEPAD_BUTTON_L2, { default: 'Gamepad L2'});
localizeKey(KeyString.GAMEPAD_BUTTON_R2, { default: 'Gamepad R2'});
localizeKey(KeyString.GAMEPAD_BUTTON_START, { default: 'Gamepad start'});
localizeKey(KeyString.GAMEPAD_BUTTON_SELECT, { default: 'Gamepad select'});
localizeKey(KeyString.GAMEPAD_BUTTON_ANALOG1, { default: 'Gamepad analog1'}); // ?
localizeKey(KeyString.GAMEPAD_BUTTON_ANALOG2, { default: 'Gamepad analog2'}); // ?
localizeKey(KeyString.GAMEPAD_BUTTON_UP, { default: 'Gamepad up'});
localizeKey(KeyString.GAMEPAD_BUTTON_DOWN, { default: 'Gamepad down'});
localizeKey(KeyString.GAMEPAD_BUTTON_LEFT, { default: 'Gamepad left'});
localizeKey(KeyString.GAMEPAD_BUTTON_RIGHT, { default: 'Gamepad right'});

