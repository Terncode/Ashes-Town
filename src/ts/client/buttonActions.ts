import { compact } from 'lodash';
import {
	Expression, ExpressionButtonAction, CommandButtonAction, ActionButtonAction, ItemButtonAction,
	Eye, Muzzle, Iris, ButtonActionSlot, ExpressionExtra, ButtonAction, ChatType, BodyAnimation,
	Action, isPartyChat, EntityButtonAction, defaultDrawOptions, HeadAnimationProperties, DrawableInstructions, InventoryItem, ToyButtonAction, LocaleIndex
} from '../common/interfaces';
import * as sprites from '../generated/sprites';
import { createExpression } from './clientUtils';
import { encodeExpression, decodeExpression } from '../common/encoders/expressionEncoder';
import { PonyTownGame } from './game';
import { boopAction, upAction, downAction, turnHeadAction, interact } from './playerActions';
import { ACTIONS_LIMIT, COMMAND_ACTION_TIME_DELAY } from '../common/constants';
import { cloneDeep, hasFlag, pushUniq } from '../common/utils';
import { boop, defaultHeadFrame, stand, sneeze, yawn, lie, sit, fly, laugh, kiss, excite, nod } from '../common/ponyAnimations';
import { createDefaultPony, syncLockedPonyInfo, toPalette, mockPaletteManager } from '../common/ponyInfo';
import {
	ACTION_EXPRESSION_EYE_COLOR, ACTION_EXPRESSION_BG, ACTION_ACTION_COAT_COLOR, WHITE, HEARTS_COLOR,
	ACTION_COMMAND_BG, BLACK, ACTION_ACTION_BG, blushColor, ENTITY_ITEM_BG, TRANSPARENT, RED
} from '../common/colors';
import { resizeCanvasWithRatio, getPixelRatio, disableImageSmoothing } from '../common/canvasUtils';
import { drawCanvas, ContextSpriteBatch } from '../graphics/contextSpriteBatch';
import { defaultPonyState, defaultDrawPonyOptions } from '../common/ponyHelpers';
import { drawHead, drawPony, drawToy } from './ponyDraw';
import { parseColor, toGrayscale, colorToHexRGB } from '../common/color';
import { rect, centerPoint, addRects } from '../common/rect';
import { drawTextAligned, HAlign, VAlign } from '../graphics/spriteFont';
import { fontPal } from '../common/fonts';
import { isPonyLying, isPonySitting, isPonyStanding, isPonyFlying, isPonyDrunkStanding, isPonyDrunkSitting, isPonyDrunk } from '../common/entityUtils';
import { canPonyFly } from './pony';
import { apple2, createAnEntity, placeEntitiesTool, changeTileTool, changeWallsTool, } from '../common/entities';
import { createPalette, fakePaletteManager } from '../common/mixins';
import { getEntityTypesFromName } from '../components/services/model';
import { toWorldY, toWorldX } from '../common/positionUtils';
import { getInventoryIcon, getInventoryItemById, holdableMap } from '../common/inventory';
import { symGameMap } from '../common/symbols';
import { UserInput } from './input/input';
import { DefinedLocalization } from '../common/localization';
import { spriteSheetsLoaded } from './loadSprites';

const CANVAS_SIZE = 29;
const ICON_SIZE = 16;

const headX = -26;
const headY = -30;
const headlessBoopFrame = { ...cloneDeep(boop.frames[7]), head: 0 };
const headlessBoop: BodyAnimation = { name: '', loop: false, fps: 1, frames: [headlessBoopFrame], disableHeadTurnFrames: 0 };
const itemCache: string[] = [];

function createPony(coatColor: string, wings = false, horn = false) {
	const info = createDefaultPony();
	info.coatFill = coatColor;
	info.mane!.type = 0;
	info.backMane!.type = 0;
	info.tail!.type = 0;
	info.eyeColorRight = ACTION_EXPRESSION_EYE_COLOR;

	if (wings) {
		info.wings!.type = 1;
	}

	if (horn) {
		info.horn!.type = 1;
	}

	syncLockedPonyInfo(info);
	return toPalette(info, mockPaletteManager);
}

function createState() {
	const state = defaultPonyState();
	state.blushColor = blushColor(parseColor(ACTION_ACTION_COAT_COLOR));
	return state;
}

function colorToGrayscale(value: string) {
	return colorToHexRGB(toGrayscale(parseColor(value)));
}

const ACTION_ACTION_BG_DISABLED = toGrayscale(parseColor(ACTION_ACTION_BG));
const expressionPony = createPony(ACTION_EXPRESSION_BG);
const actionPony = createPony(ACTION_ACTION_COAT_COLOR);
const actionPonyWithHorn = createPony(ACTION_ACTION_COAT_COLOR, false, true);
const actionPonyWithWings = createPony(ACTION_ACTION_COAT_COLOR, true);
const actionPonyDisabled = createPony(colorToGrayscale(ACTION_ACTION_COAT_COLOR));
const actionPonyWithWingsDisabled = createPony(colorToGrayscale(ACTION_ACTION_COAT_COLOR), true);
const defaultPalette = mockPaletteManager.addArray(sprites.defaultPalette);
export const actionExpressionDefaultPalette = mockPaletteManager.add(Array.from(sprites.defaultPalette));
expressionPony.defaultPalette = actionExpressionDefaultPalette;
expressionPony.defaultPalette.colors[4] = 0xe16200ff; // tongue color

const resetExpression = DefinedLocalization.define({ default: 'Reset expression', ru: 'Сбросить эмоцию' });
export function expressionButtonAction(expression: Expression | undefined): ExpressionButtonAction {
	return { type: 'expression', expression, title: expression ? '' : resetExpression };
}

export function commandButtonAction(command: string, icon: string, title?: LocaleIndex | string): CommandButtonAction {
	return { type: 'command', command, title: title || command, icon,  };
}

export function actionButtonAction(action: string, title: LocaleIndex | string, sendAction = Action.None, key?: UserInput): ActionButtonAction {
	return { type: 'action', action, title, sendAction, key };
}

export function itemButtonAction(icon: DrawableInstructions, id: string, count?: number, title?: string): ItemButtonAction {
	return { type: 'item', icon, count, title, id};
}

export function entityButtonAction(entity: string | number, title?: string): EntityButtonAction {
	if (!title && typeof entity === 'string') {
		title = entity;
	}
	return { type: 'entity', entity, title };
}

export function toyButtonAction(name: string, index: number): ToyButtonAction {
	return { type : 'toy', index, name};
}

const actionActions = [
	//TODO localize
	actionButtonAction('down', DefinedLocalization.define({default: 'Sit down / Land', ru: 'Сесть / Приземлиться' }), 0, UserInput.ACTION_DOWN),
	actionButtonAction('up', DefinedLocalization.define({default: 'Stand up / Fly up', ru: 'Встать / Взлететь ' }), 0, UserInput.UP),
	actionButtonAction('boop', DefinedLocalization.define({default: 'Boop', ru: 'Буп' }), 0, UserInput.BOOP),
	actionButtonAction('turn-head', DefinedLocalization.define({default: 'Turn head', ru: 'Повернуть голову' }), 0, UserInput.TURN_HEAD),
	actionButtonAction('sneeze', DefinedLocalization.define({default: 'Sneeze', ru: 'Чих' }), Action.Sneeze),
	actionButtonAction('sleep', DefinedLocalization.define({default: 'Sleep', ru: 'Сон' }), Action.Sleep),
	actionButtonAction('yawn', DefinedLocalization.define({default: 'Yawn', ru: 'Зевок' }), Action.Yawn),
	actionButtonAction('love', DefinedLocalization.define({default: 'Love', ru: 'Сердечки' }), Action.Love),
	actionButtonAction('laugh', DefinedLocalization.define({default: 'Laugh', ru: 'Смех' }), Action.Laugh),
	actionButtonAction('excite', DefinedLocalization.define({default: 'Excite', ru: 'Восторг' }), Action.Excite),
	actionButtonAction('nod', DefinedLocalization.define({default: 'Nod', ru: 'Кивок' }), Action.Nod),
	actionButtonAction('blush', DefinedLocalization.define({default: 'Blush', ru: 'Румянец' }), Action.Blush),
	actionButtonAction('cry', DefinedLocalization.define({default: 'Cry', ru: 'Плач'  }), Action.Cry),
	actionButtonAction('tears', DefinedLocalization.define({default: 'Tears', ru: 'Слёзы' }), Action.Tears),
	actionButtonAction('kiss', DefinedLocalization.define({default: 'Kiss', ru: 'Поцелуй' }), Action.Kiss),
	actionButtonAction('drop', DefinedLocalization.define({default: 'Drop item', ru: 'Выбросить предмет' }), Action.Drop),
	actionButtonAction('drop-toy', DefinedLocalization.define({default: 'Drop toy', ru: 'Снять игрушку' }), Action.DropToy),
	actionButtonAction('magic', DefinedLocalization.define({default: 'Magic', ru: 'Магия' }), Action.Magic),

	actionButtonAction('open-wings', DefinedLocalization.define({default: 'Open wings',/* ru: '' */}), Action.OpenWings),

	actionButtonAction('interact', DefinedLocalization.define({default: 'Use item / Interact', ru: 'Взаимодействие' }), 0, UserInput.INTERACT),
];
if (DEVELOPMENT) {
	actionActions.push(
		actionButtonAction('shoot', DefinedLocalization.define({default: 'Shoot', ru: 'Стрелять' }), Action.Shoot),
	);
}

const actionCommandActions = [
	commandButtonAction('/consume', '🥣', DefinedLocalization.define({ default: 'Consume item', ru: 'Съесть предмет' })),
	commandButtonAction('/store', '📦',   DefinedLocalization.define({ default: 'Store item', ru: 'Убрать предмет' })),
];

const houseActions = [
	actionButtonAction('undo', DefinedLocalization.define({default: 'Undo', ru: 'Отмена' }), 0, UserInput.UNDO),
	actionButtonAction('redo', DefinedLocalization.define({default: 'Redo', ru: 'Повтор' }), 0, UserInput.REDO),
	actionButtonAction('next-tool', DefinedLocalization.define({default: 'Next tool', ru: 'След. инструмент' })),
	actionButtonAction('next-object', DefinedLocalization.define({default: 'Next object', ru: 'След. объект' }), 0, UserInput.TOOL_PLACE_ENTITIES),
	actionButtonAction('previous-object', DefinedLocalization.define({default: 'Previous object', ru: 'Пред. объект' })),
	actionButtonAction('paint-object', DefinedLocalization.define({default: 'Switch object type', ru: 'Сменить тип объекта' }), 0, UserInput.TOOL_SWITCH_OBJECT_TYPE),
	actionButtonAction('move-object', DefinedLocalization.define({default: 'Move object', ru: 'Двигать объект' }), 0, UserInput.TOOL_MOVE_ENTITIES),
	actionButtonAction('clone-object', DefinedLocalization.define({default: 'Clone object', ru: 'Клонировать объект' }), 0, UserInput.TOOL_MOVE_ENTITIES),
	actionButtonAction('remove-object', DefinedLocalization.define({default: 'Remove object', ru: 'Удалить объект' }), 0, UserInput.TOOL_REMOVE_ENTITIES),
	actionButtonAction('next-tile', DefinedLocalization.define({default: 'Next tile', ru: 'След. пол' }), 0, UserInput.TOOL_TILE),
	actionButtonAction('previous-tile', DefinedLocalization.define({default: 'Previous tile', ru: 'Пред. пол' })),
	actionButtonAction('next-wall', DefinedLocalization.define({default: 'Next wall', ru: 'След. стена' }), 0, UserInput.TOOL_CHANGE_WALLS),
	actionButtonAction('previous-wall', DefinedLocalization.define({default: 'Previous wall', ru: 'Пред. стена' })),
	actionButtonAction('change-wall', DefinedLocalization.define({default: 'Change wall mode', ru: 'Сменить режим стен' })),


	// actionButtonAction('save-house', 'Save house'),
	// actionButtonAction('load-house', 'Load house'),
	// actionButtonAction('reset-house', 'Reset house'),
	// actionButtonAction('lock-house', 'Lock house'),
	// actionButtonAction('unlock-house', 'Unlock house'),
	// actionButtonAction('remove-tool-box', 'Remove tool box'),
	// actionButtonAction('restore-tool-box', 'Restore tool box'),


];

const houseCommands = [
	commandButtonAction('/savehouse', '🏠', DefinedLocalization.define({default:'Save house', ru: 'Сохранить дом' })),
	commandButtonAction('/loadhouse', '🏘️', DefinedLocalization.define({default:'Load house', ru: 'Загрузить дом' })),
	commandButtonAction('/clearhouse', '🧹', DefinedLocalization.define({default:'Clear house', ru: 'Очистить дом' })),
	commandButtonAction('/resethouse', '🔄', DefinedLocalization.define({default:'Reset house', ru: 'Сбросить дом' })),
	commandButtonAction('/lockhouse', '🔒', DefinedLocalization.define({default:'Lock house', ru: 'Закрыть дом' })),
	commandButtonAction('/unlockhouse', '🔓', DefinedLocalization.define({default:'Unlock house', ru: 'Открыть дом' })),
	commandButtonAction('/removetoolbox', '❌', DefinedLocalization.define({default:'Remove tool box', ru: 'Удалить ящик с инструментами' })),
	commandButtonAction('/restoretoolbox', '🧰', DefinedLocalization.define({default:'Restore tool box', ru: 'Восстановить ящик с инструментами' })),
];

const commandActions = [
	commandButtonAction('/roll', '🎲'),
	commandButtonAction('/caps', '🍀'),
	commandButtonAction('/pop', '🎊'),
	commandButtonAction('/drink', '🍺'),
	commandButtonAction('/removecampfire', '🔥'),
];

const additionalActionsActions = [
	expressionButtonAction(undefined),
];

function getActionAction(action: string) {
	return actionActions.find(a => a.action === action);
}

function getHouseAction(action: string) {
	return houseActions.find(a => a.action === action);
}

function getActionCommandAction(command: string) {
	return actionCommandActions.find(a => a.command === command);
}

function getHouseCommands(command: string) {
	return houseCommands.find(a => a.command === command);
}

function getCommandAction(command: string) {
	return commandActions.find(a => a.command === command);
}

export function createButtionActionActions() {
	return [...actionActions, ...additionalActionsActions, ...actionCommandActions];
}

export function createButtionHouseActions() {
	return [...houseActions, ...houseCommands];
}

export function createButtonCommandActions() {
	return [...commandActions];
}

export function createDefaultButtonActions(): ButtonActionSlot[] {
	return DEVELOPMENT ? [
		{ action: getActionAction('boop') },
		{ action: getActionAction('down') },
		{ action: getActionAction('up') },
		{ action: getActionAction('turn-head') },
		{ action: expressionButtonAction(createExpression(Eye.Closed, Eye.Closed, Muzzle.Smile)) },
		{ action: expressionButtonAction(createExpression(Eye.Neutral, Eye.Neutral3, Muzzle.Smile)) },
		{ action: expressionButtonAction(createExpression(Eye.Neutral, Eye.Neutral, Muzzle.Scrunch, Iris.Forward, Iris.Up)) },
		{ action: expressionButtonAction(createExpression(Eye.Angry, Eye.Angry, Muzzle.Scrunch)) },
		{ action: expressionButtonAction(createExpression(Eye.Neutral3, Eye.Neutral3, Muzzle.Flat, Iris.Left, Iris.Left)) },
		{ action: expressionButtonAction(createExpression(Eye.X, Eye.X, Muzzle.Flat)) },
		{ action: expressionButtonAction(createExpression(Eye.Neutral4, Eye.Neutral4, Muzzle.Flat)) },
		{ action: undefined },
		{ action: expressionButtonAction(createExpression(Eye.Neutral, Eye.Neutral, Muzzle.Flat, Iris.Shocked, Iris.Shocked)) },
		{ action: expressionButtonAction(createExpression(Eye.Neutral2, Eye.Neutral2, Muzzle.Flat, Iris.Right, Iris.Left)) },
		{ action: getCommandAction('/roll') },
		//{ action: itemButtonAction(sprites.flower_2, 14) },
		{
			action: expressionButtonAction(
				createExpression(Eye.Neutral, Eye.Neutral, Muzzle.Flat, Iris.Shocked, Iris.Shocked, ExpressionExtra.Tears))
		},
		{
			action: expressionButtonAction(
				createExpression(Eye.Neutral2, Eye.Neutral2, Muzzle.Flat, Iris.Right, Iris.Left, ExpressionExtra.Cry))
		},
		{
			action: expressionButtonAction(
				createExpression(Eye.Neutral2, Eye.Neutral2, Muzzle.Flat, Iris.Right, Iris.Left, ExpressionExtra.Hearts))
		},
		{
			action: expressionButtonAction(
				createExpression(Eye.Neutral2, Eye.Neutral2, Muzzle.Flat, Iris.Right, Iris.Left, ExpressionExtra.Zzz))
		},
		{
			action: expressionButtonAction(
				createExpression(
					Eye.Neutral2, Eye.Neutral2, Muzzle.Flat, Iris.Right, Iris.Left,
					ExpressionExtra.Zzz | ExpressionExtra.Cry | ExpressionExtra.Hearts | ExpressionExtra.Blush))
		},
		{
			action: expressionButtonAction(
				createExpression(Eye.Neutral2, Eye.Neutral2, Muzzle.Flat, Iris.Right, Iris.Left, ExpressionExtra.Drunk))
		},
	] : [
		{ action: getActionAction('boop') },
		{ action: getActionAction('down') },
		{ action: getActionAction('up') },
		{ action: getActionAction('turn-head') },
		{ action: getActionAction('magic') },
		{ action: expressionButtonAction(undefined) },
		{ action: expressionButtonAction(createExpression(Eye.Closed, Eye.Closed, Muzzle.Smile)) },
		{ action: expressionButtonAction(createExpression(Eye.Neutral, Eye.Neutral3, Muzzle.Smile)) },
		{ action: expressionButtonAction(createExpression(Eye.Neutral, Eye.Neutral, Muzzle.Scrunch, Iris.Forward, Iris.Up)) },
		{ action: expressionButtonAction(createExpression(Eye.Angry, Eye.Angry, Muzzle.Scrunch)) },
	];
}

export function serializeActions(slots: ButtonActionSlot[]): string {
	const serialized = slots.slice(0, ACTIONS_LIMIT).map(serializeAction);

	while (serialized.length && !serialized[serialized.length - 1]) {
		serialized.pop();
	}

	return JSON.stringify(serialized);
}

export function deserializeActions(data: string): ButtonActionSlot[] {
	try {
		const json = JSON.parse(data);
		return json.slice(0, ACTIONS_LIMIT).map(deserializeAction);
	} catch (e) {
		DEVELOPMENT && console.error(e);
		return [];
	}
}

function serializeAction({ action }: ButtonActionSlot): any {
	if (action) {
		switch (action.type) {
			case 'action':
				return { act: action.action };
			case 'command':
				return { cmd: action.command };
			case 'expression':
				return { exp: encodeExpression(action.expression) };
			case 'entity':
				return { ent: action.entity };
			default:
				DEVELOPMENT && console.warn(`Missing serialization for ${JSON.stringify(action)}`);
				return null;
		}
	} else {
		return null;
	}
}

function deserializeAction(data: any): ButtonActionSlot {
	if (data) {
		if ('act' in data || 'action' in data) {
			return { action: getActionAction(data.act || data.action) || getHouseAction(data.act || data.action)};
		} else if ('cmd' in data || 'command' in data) {
			return { action: getCommandAction(data.cmd || data.command) || getHouseCommands(data.cmd || data.command)  || getActionCommandAction(data.cmd || data.command)};
		} else if ('exp' in data || 'expression' in data) {
			const expression = decodeExpression(data.exp || data.expression | 0);
			return { action: expressionButtonAction(expression) };
		} else if ('ent' in data || 'entity' in data) {
			return { action: entityButtonAction(data.ent || data.entity) };
		} else {
			DEVELOPMENT && console.warn(`Missing deserialization for ${JSON.stringify(data)}`);
		}
	}

	return { action: undefined };
}

const lastCommandCalls: { [key: string]: number; } = {};

export function useAction(game: PonyTownGame, action: ButtonAction | undefined) {
	const isHoldingInv = () => {
		const holding = !!holdableMap.has(game.player!.hold);
		if (holding) {
			game.showSystemMessage('You have to remove item from your mouth to use this action');
		}
		return holding;
	};

	if (action) {
		switch (action.type) {
			case 'expression':
				game.send(server => server.expression(encodeExpression(action.expression)));
				break;
			case 'action':
				if (action.sendAction) {
					game.send(server => server.action(action.sendAction));
				} else {
					switch (action.action) {
						case 'boop':
							boopAction(game);
							break;
						case 'up':
							upAction(game);
							break;
						case 'down':
							downAction(game);
							break;
						case 'turn-head':
							turnHeadAction(game);
							break;
						case 'undo': {
							game.mapEditing.undo();
							break;
						}
						case 'redo': {
							game.mapEditing.redo();
							break;
						}
						case 'next-tool': {
							if	(!isHoldingInv())
								game.send(s => s.action(Action.SwitchTool));
							break;
						}
						case 'next-object': {
							if (!isHoldingInv()) {
								if (game.player && game.player.hold !== placeEntitiesTool.type) {
									game.send(s => s.action(Action.SwitchToPlaceTool));
								}
								game.mapEditing.changePlaceEntity(false);
							}
							break;
						}
						case 'previous-object': {
							if (!isHoldingInv()) {
								if (game.player && game.player.hold !== placeEntitiesTool.type) {
									game.send(s => s.action(Action.SwitchToPlaceTool));
								}
								game.mapEditing.changePlaceEntity(true);
							}
							break;
						}
						case 'paint-object': {
							if (!isHoldingInv())
								game.send(s => s.action(Action.SwitchToColorEntitiesTool));
							break;
						}
						case 'move-object': {
							if (!isHoldingInv())
								game.send(s => s.action(Action.SwitchToMoveEntitiesTool));
							break;
						}
						case 'clone-object': {
							if (!isHoldingInv())
								game.send(s => s.action(Action.SwitchToCloneEntitiesTool));
							break;
						}
						case 'remove-object': {
							if (!isHoldingInv())
								game.send(s => s.action(Action.SwitchToRemoveEntitiesTool));
							break;
						}
						case 'next-tile': {
							if (!isHoldingInv()) {
								if (game.player && game.player.hold !== changeTileTool.type) {
									game.send(s => s.action(Action.SwitchToTileTool));
								}
								game.mapEditing.changePlaceTile(false);
							}
							break;
						}
						case 'previous-tile': {
							if (game.player && game.player.hold !== changeTileTool.type && !isHoldingInv()) {
								game.send(s => s.action(Action.SwitchToTileTool));
							}
							game.mapEditing.changePlaceTile(true);
							break;
						}
						case 'next-wall': {
							if (game.player && game.player.hold !== changeWallsTool.type && !isHoldingInv()) {
								game.send(s => s.action(Action.SwitchToChangeWallsTool));
							}
							game.mapEditing.changePlaceWall(true);
							break;
						}
						case 'previous-wall': {
							if (game.player && game.player.hold !== changeWallsTool.type && !isHoldingInv()) {
								game.send(s => s.action(Action.SwitchToChangeWallsTool));
							}
							game.mapEditing.changePlaceWall(false);
							break;
						}
						case 'change-wall': {
							if (!isHoldingInv())
								game.send(s => s.action(Action.ToggleTallWalls));
							break;
						}
						case 'interact': {
							interact(game, false);
							break;
						}
						default:
							console.log('Action not supported: ', action.action);
					}
				}
				break;
			case 'command':
				const now = performance.now();
				const lastCall = lastCommandCalls[action.command] | 0;

				if ((now - lastCall) > COMMAND_ACTION_TIME_DELAY) {
					lastCommandCalls[action.command] = now;
					const chatType = isPartyChat(game.lastChatMessageType) ? ChatType.Party : ChatType.Say;
					game.send(server => server.say(0, action.command, chatType));
				}
				break;
			case 'entity':
				if (BETA && typeof action.entity === 'string') {
					game.editor.type = action.entity;
				}
				break;
			default:
				console.log('Action type not supported: ', action.type);
		}
	}
}

function shouldRedrawAction(action: ButtonAction | undefined, state: any, game: PonyTownGame) {
	if (action !== state.action) {
		return true;
	} else if (action) {
		switch (action.type) {
			case 'action': {
				switch (action.action) {
					case 'up':
						return state.draw !== getUpDrawFunc(game);
					case 'down':
						return state.draw !== getDownDrawFunc(game);
					// case 'turn-head':
					// 	return state.right !== (game.player && isHeadFacingRight(game.player));
					default:
						return false;
				}
			}
			default:
				return false;
		}
	} else {
		return false;
	}
}

const canvasCache = new Map<string, HTMLCanvasElement>();
const palette = mockPaletteManager.addArray(sprites.fontPalette);
const emojiPalette = mockPaletteManager.addArray(sprites.emojiPalette);

function drawCanvasCached(key: string, action: (batch: ContextSpriteBatch) => void) {
	const canvas = canvasCache.get(key) || drawCanvas(ICON_SIZE, ICON_SIZE, sprites.paletteSpriteSheet, undefined, action);
	canvasCache.set(key, canvas);
	return canvas;
}

export function clearItemCache() {
	for (const string of itemCache) {
		canvasCache.delete(string);
	}
	itemCache.length = 0;
}

export function drawAction(canvas: HTMLCanvasElement, action: ButtonAction | undefined, state: any, game: PonyTownGame) {
	if (resizeCanvasWithRatio(canvas, CANVAS_SIZE, CANVAS_SIZE)) {
		state.action = 0;
	}

	if (!spriteSheetsLoaded || !shouldRedrawAction(action, state, game))
		return;

	const context = canvas.getContext('2d');

	if (!context)
		return;

	state.action = action;

	context.save();
	context.clearRect(0, 0, canvas.width, canvas.height);
	disableImageSmoothing(context);

	const scale = 2 * getPixelRatio();
	const bufferSize = ICON_SIZE;

	if (action) {
		switch (action.type) {
			case 'expression': {
				const buffer = drawCanvas(bufferSize, bufferSize, sprites.paletteSpriteSheet, undefined, batch => {
					const state = { ...createState(), expression: action.expression };
					const options = { ...defaultDrawPonyOptions(), noEars: true };
					drawHead(batch, expressionPony, headX, headY, undefined,
						defaultHeadFrame, HeadAnimationProperties.None, state, options, false, 0, 0, 0, false);

					if (action.expression) {
						const extra = action.expression.extra;

						if (hasFlag(extra, ExpressionExtra.Zzz)) {
							batch.drawSprite(sprites.emote_sleep1.frames[13], WHITE, defaultPalette, headX + 15, headY + 3);
						}

						if (hasFlag(extra, ExpressionExtra.Hearts)) {
							batch.drawSprite(sprites.emote_hearts.frames[41], HEARTS_COLOR, defaultPalette, headX + 8, headY + 22);
						}

						if (hasFlag(extra, ExpressionExtra.Drunk)) {
							batch.drawSprite(sprites.emote_drunk.frames[41], WHITE, defaultPalette, headX + 3, headY + 21);
						}

						if (hasFlag(extra, ExpressionExtra.Cry)) {
							batch.drawSprite(sprites.emote_cry2.frames[4], WHITE, defaultPalette, headX, headY);
						} else if (hasFlag(extra, ExpressionExtra.Tears)) {
							batch.drawSprite(sprites.emote_tears.frames[0], WHITE, defaultPalette, headX, headY);
						}
					} else {
						const color = parseColor(ACTION_EXPRESSION_BG);
						batch.drawRect(color, 0, 3, 15, 5);
						batch.drawRect(color, 0, 8, 3, 1);
						batch.drawRect(color, 8, 8, 4, 1);
					}
				});

				context.fillStyle = ACTION_EXPRESSION_BG;
				context.fillRect(0, 0, canvas.width, canvas.height);
				context.scale(scale, scale);
				context.drawImage(buffer, 0, 0);
				break;
			}
			case 'command': {
				if (action.icon === '🍺') {
					const palette = mockPaletteManager.addArray(sprites.drinks_whiskey1.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.drinks_whiskey1.color, WHITE, palette, 4, 2);
					});
					context.fillStyle = ACTION_COMMAND_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else if (action.icon === '🥣') {
					const palette = mockPaletteManager.addArray(sprites.icons_nom.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.icons_nom.color, WHITE, palette, 0, 0);
					});
					context.fillStyle = ACTION_ACTION_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else if (action.icon === '📦') {
					const palette = mockPaletteManager.addArray(sprites.icons_store.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.icons_store.color, WHITE, palette, 1, 1);
					});
					context.fillStyle = ACTION_ACTION_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else if (action.icon === '🏠') {
					const palette = mockPaletteManager.addArray(sprites.icons_house.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.icons_house.color, WHITE, palette, 4, 3);
						batch.drawSprite(sprites.arrow_down, BLACK, defaultPalette, 1, 1);
					});
					context.fillStyle = ACTION_ACTION_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else if (action.icon === '🏘️') {
					const palette = mockPaletteManager.addArray(sprites.icons_house.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.icons_house.color, WHITE, palette, 4, 3);
						batch.drawSprite(sprites.arrow_up, BLACK, defaultPalette, 1, 1);
					});
					context.fillStyle = ACTION_ACTION_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else if (action.icon === '🔄') {
					const palette = mockPaletteManager.addArray(sprites.icons_house.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.icons_house.color, WHITE, palette, 4, 3);
						batch.drawSprite(sprites.reset_icon, BLACK, defaultPalette, 1, 1);
					});
					context.fillStyle = ACTION_ACTION_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else if (action.icon === '🧹') {
					const palette = mockPaletteManager.addArray(sprites.icons_house.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.delete_icon, RED, defaultPalette, 1, 1);
						batch.drawSprite(sprites.icons_house.color, WHITE, palette, 4, 3);
					});
					context.fillStyle = ACTION_ACTION_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else if (action.icon === '🔒') {
					const palette = mockPaletteManager.addArray(sprites.icons_house.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.icons_house.color, WHITE, palette, 4, 3);
						batch.drawSprite(sprites.lock_icon, BLACK, defaultPalette, 1, 1);
					});
					context.fillStyle = ACTION_ACTION_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else if (action.icon === '🔓') {
					const palette = mockPaletteManager.addArray(sprites.icons_house.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.icons_house.color, WHITE, palette, 4, 3);
						batch.drawSprite(sprites.unlock_icon, BLACK, defaultPalette, 1, 1);
					});
					context.fillStyle = ACTION_ACTION_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else if (action.icon === '❌') {
					const palette = mockPaletteManager.addArray(sprites.icons_toolbox.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.icons_toolbox.color, WHITE, palette, 4, 6);
						batch.drawSprite(sprites.delete_icon, RED, defaultPalette, 1, 1);
					});
					context.fillStyle = ACTION_ACTION_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else if (action.icon === '🧰') {
					const palette = mockPaletteManager.addArray(sprites.icons_toolbox.palettes![0]);
					const buffer = drawCanvasCached(`icon:${action.icon}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
						batch.drawSprite(sprites.icons_toolbox.color, WHITE, palette, 4, 6);
						batch.drawSprite(sprites.reset_icon, BLACK, defaultPalette, 1, 1);
					});
					context.fillStyle = ACTION_ACTION_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, 0, 0);
					break;
				} else {
					const buffer = drawCanvasCached(`command:${action.icon}`, batch => {
						const bounds = rect(0, 0, 15, 15);
						const options = { palette, emojiPalette };
						drawTextAligned(batch, action.icon, fontPal, BLACK, bounds, HAlign.Center, VAlign.Middle, options);
					});

					context.fillStyle = ACTION_COMMAND_BG;
					context.fillRect(0, 0, canvas.width, canvas.height);
					context.scale(scale, scale);
					context.drawImage(buffer, -0.5, 0.5);
					break;
				}
			}
			case 'action': {
				let buffer: HTMLCanvasElement;

				if (action.action === 'up' || action.action === 'down') {
					state.draw = action.action === 'up' ? getUpDrawFunc(game) : getDownDrawFunc(game);

					buffer = drawCanvasCached(`action:${action.action}:${state.draw}`, batch => {
						state.draw && getDrawFuncByName(state.draw)(batch);
					});
				} else {
					buffer = drawCanvasCached(`action:${action.action}`, batch => {
						switch (action.action) {
							case 'boop': {
								const state = { ...createState(), animation: headlessBoop, animationFrame: 0 };
								drawPony(batch, actionPony, state, 25, 32, defaultDrawPonyOptions());
								break;
							}
							case 'turn-head': {
								// state.right = game.player && isHeadFacingRight(game.player);
								const ponyState = { ...createState(), animation: stand };
								drawPony(batch, actionPony, ponyState, 15, 40, defaultDrawPonyOptions());

								// if (!state.right) {
								// 	context.translate(context.canvas.width, 0);
								// 	context.scale(-1, 1);
								// }
								break;
							}
							case 'sneeze': {
								const state = { ...createState(), headAnimation: sneeze, headAnimationFrame: 3 };
								drawPony(batch, actionPony, state, 17, 40, defaultDrawPonyOptions());
								break;
							}
							case 'excite': {
								const state = { ...createState(), headAnimation: excite, headAnimationFrame: 3 };
								drawPony(batch, actionPony, state, 17, 40, defaultDrawPonyOptions());
								break;
							}
							case 'nod': {
								const state = { ...createState(), headAnimation: nod, headAnimationFrame: 3 };
								drawPony(batch, actionPony, state, 17, 40, defaultDrawPonyOptions());
								break;
							}
							case 'sleep': {
								const state = { ...createState(), expression: createExpression(Eye.Closed, Eye.Closed, Muzzle.Neutral) };
								drawPony(batch, actionPony, state, 18, 40, defaultDrawPonyOptions());
								batch.drawSprite(sprites.emote_sleep1.frames[13], WHITE, defaultPalette, headX + 15, headY + 3);
								break;
							}
							case 'drop': {
								const state = { ...createState(), holding: fakePaletteManager(() => apple2(0, 0)) };
								drawPony(batch, actionPony, state, 20, 40, defaultDrawPonyOptions());
								batch.drawSprite(sprites.arrow_down, BLACK, defaultPalette, 1, 3);
								break;
							}
							case 'drop-toy': {
								const state = { ...createState() };
								const options = { ...defaultDrawPonyOptions(), toy: 17 };
								drawPony(batch, actionPony, state, 18, 52, options);
								batch.drawSprite(sprites.arrow_down, BLACK, defaultPalette, 1, 3);
								break;
							}
							case 'yawn': {
								const state = { ...createState(), headAnimation: yawn, headAnimationFrame: 3 };
								drawPony(batch, actionPony, state, 17, 40, defaultDrawPonyOptions());
								break;
							}
							case 'laugh': {
								const state = { ...createState(), headAnimation: laugh, headAnimationFrame: 3 };
								drawPony(batch, actionPony, state, 17, 38, defaultDrawPonyOptions());
								break;
							}
							case 'blush': {
								const state = {
									...createState(), expression: createExpression(
										Eye.Neutral, Eye.Neutral, Muzzle.Smile, Iris.Forward, Iris.Forward, ExpressionExtra.Blush)
								};
								drawPony(batch, actionPony, state, 17, 40, defaultDrawPonyOptions());
								break;
							}
							case 'cry': {
								const state = {
									...createState(), expression: createExpression(
										Eye.Sad, Eye.Sad, Muzzle.Frown, Iris.Forward, Iris.Forward, ExpressionExtra.Cry)
								};
								drawPony(batch, actionPony, state, 17, 40, defaultDrawPonyOptions());
								batch.drawSprite(sprites.emote_cry2.frames[4], WHITE, defaultPalette, headX + 3, headY + 1);
								break;
							}
							case 'tears': {
								const state = {
									...createState(), expression: createExpression(
										Eye.Sad, Eye.Sad, Muzzle.Neutral, Iris.Forward, Iris.Forward, ExpressionExtra.Tears)
								};
								drawPony(batch, actionPony, state, 17, 40, defaultDrawPonyOptions());
								batch.drawSprite(sprites.emote_tears.frames[0], WHITE, defaultPalette, headX + 3, headY);
								break;
							}
							case 'love': {
								batch.drawSprite(sprites.emote_hearts.frames[10], 0xbc414fff, defaultPalette, headX + 2, headY + 18);
								break;
							}
							case 'bubbles': {
								batch.drawSprite(sprites.emote_drunk.frames[10], WHITE, defaultPalette, headX + 2, headY + 18);
								break;
							}
							case 'magic': {
								const state = { ...createState(), headAnimation: laugh, headAnimationFrame: 3 };
								drawPony(batch, actionPonyWithHorn, state, 17, 48, defaultDrawPonyOptions());
								batch.drawSprite(sprites.magic_icon, WHITE, defaultPalette, 4, 2);
								break;
							}
							case 'open-wings': {
								const state = { ...createState(), animation: fly, frame: 5 };
								drawPony(batch, actionPonyWithWings, state, 1, 50, defaultDrawPonyOptions());
								break;
							}
							case 'shoot': {
								const state = { ...createState(), headAnimation: laugh, headAnimationFrame: 3 };
								drawPony(batch, actionPonyWithHorn, state, 17, 48, defaultDrawPonyOptions());
								batch.drawSprite(sprites.magic_icon, RED, defaultPalette, 4, 2);
								break;
							}
							case 'kiss': {
								const state = { ...createState(), headAnimation: kiss, headAnimationFrame: 9 };
								drawPony(batch, actionPony, state, 17, 40, defaultDrawPonyOptions());
								break;
							}
							case 'switch-entity': {
								const palette = mockPaletteManager.addArray(sprites.hammer.palettes![0]);
								batch.drawSprite(sprites.hammer.color, WHITE, palette, 2, 2);
								break;
							}
							case 'switch-entity-rev': {
								const palette = mockPaletteManager.addArray(sprites.hammer.palettes![0]);
								batch.drawSprite(sprites.hammer.color, WHITE, palette, 2, 3);
								batch.drawSprite(sprites.arrow_left, BLACK, defaultPalette, 1, 1);
								break;
							}
							case 'switch-tile': {
								const palette = mockPaletteManager.addArray(sprites.shovel.palettes![0]);
								batch.drawSprite(sprites.shovel.color, WHITE, palette, 2, 2);
								break;
							}
							case 'switch-melee': {
								const palette = mockPaletteManager.addArray(sprites.wepmel$sharp_knife.palettes![0]);
								batch.drawSprite(sprites.wepmel$sharp_knife.color, WHITE, palette, 2, 4);
								break;
							}
							case 'switch-gun': {
								const palette = mockPaletteManager.addArray(sprites.weprang_10mm.palettes![0]);
								batch.drawSprite(sprites.weprang_10mm.color, WHITE, palette, 0, 3);
								break;
							}
							case 'switch-misc': {
								const palette = mockPaletteManager.addArray(sprites.mischeld1_heldMedkit.palettes![0]);
								batch.drawSprite(sprites.mischeld1_heldMedkit.color, WHITE, palette, 3, 3);
								break;
							}
							case 'switch-edibles': {
								const palette = mockPaletteManager.addArray(sprites.drinks_sparklecola1.palettes![0]);
								batch.drawSprite(sprites.drinks_sparklecola1.color, WHITE, palette, 4, 2);
								break;
							}
							case 'switch-inventory': {
								const palette = mockPaletteManager.addArray(sprites.crate_2.palettes![0]);
								batch.drawSprite(sprites.crate_2.color, WHITE, palette, -8, -6);
								break;
							}
							case 'interact': {
								const palette = mockPaletteManager.addArray(sprites.icons_interact.palettes![0]);
								batch.drawSprite(sprites.icons_interact.color, WHITE, palette, 1, 1);
								break;
							}
							case 'switch-campfire': {
								const palette = mockPaletteManager.addArray(sprites.campfire_campfire.palettes![0]);
								batch.drawSprite(sprites.campfire_campfire.color, WHITE, palette, 2, 2);
								break;
							}
							case 'undo': {
								const palette = mockPaletteManager.addArray(sprites.icons_undo.palettes![0]);
								batch.drawSprite(sprites.icons_undo.color, WHITE, palette, 1, 2);
								break;
							}
							case 'redo': {
								const palette = mockPaletteManager.addArray(sprites.icons_redo.palettes![0]);
								batch.drawSprite(sprites.icons_redo.color, WHITE, palette, 2, 2);
								break;
							}
							case 'next-tool': {
								const palette = mockPaletteManager.addArray(sprites.tools_icon.palettes![0]);
								batch.drawSprite(sprites.tools_icon.color, WHITE, palette, 0, 3);
								break;
							}
							case 'next-object': {
								const palette = mockPaletteManager.addArray(sprites.hammer.palettes![0]);
								batch.drawSprite(sprites.hammer.color, WHITE, palette, 2, 2);
								break;
							}
							case 'previous-object': {
								const palette = mockPaletteManager.addArray(sprites.hammer.palettes![0]);
								batch.drawSprite(sprites.hammer.color, WHITE, palette, 2, 3);
								batch.drawSprite(sprites.arrow_left, BLACK, defaultPalette, 1, 1);
								break;
							}
							case 'paint-object': {
								const palette = mockPaletteManager.addArray(sprites.wepmel$sharp_screwdriver.palettes![0]);
								batch.drawSprite(sprites.wepmel$sharp_screwdriver.color, WHITE, palette, 2, 6);
								break;
							}
							case 'move-object': {
								const palette = mockPaletteManager.addArray(sprites.crowbar.palettes![0]);
								batch.drawSprite(sprites.crowbar.color, WHITE, palette, 2, 3);
								break;
							}
							case 'clone-object': {
								const palette = mockPaletteManager.addArray(sprites.wand.palettes![0]);
								batch.drawSprite(sprites.wand.color, WHITE, palette, 2, 4);
								break;
							}
							case 'remove-object': {
								const palette = mockPaletteManager.addArray(sprites.broom.palettes![0]);
								batch.drawSprite(sprites.broom.color, WHITE, palette, 2, 3);
								break;
							}
							case 'next-tile': {
								const palette = mockPaletteManager.addArray(sprites.shovel.palettes![0]);
								batch.drawSprite(sprites.shovel.color, WHITE, palette, 2, 2);
								break;
							}
							case 'previous-tile': {
								const palette = mockPaletteManager.addArray(sprites.shovel.palettes![0]);
								batch.drawSprite(sprites.shovel.color, WHITE, palette, 2, 3);
								batch.drawSprite(sprites.arrow_left, BLACK, defaultPalette, 1, 0);
								break;
							}
							case 'next-wall': {
								const palette = mockPaletteManager.addArray(sprites.saw.palettes![0]);
								batch.drawSprite(sprites.saw.color, WHITE, palette, 2, 4);
								break;
							}
							case 'previous-wall': {
								const palette = mockPaletteManager.addArray(sprites.saw.palettes![0]);
								batch.drawSprite(sprites.saw.color, WHITE, palette, 2, 5);
								batch.drawSprite(sprites.arrow_left, BLACK, defaultPalette, 1, 0);
								break;
							}
							case 'change-wall': {
								const palette = mockPaletteManager.addArray(sprites.icons_wall.palettes![0]);
								batch.drawSprite(sprites.icons_wall.color, WHITE, palette, 2, 1);
								break;
							}

							// case 'manage-maps':
							// case 'change-wall':
							// case 'save-map':
							// case 'load-map':
							// case 'reset-map':
							// case 'clear-map':
							// case 'remove-toolbox':
							// case 'restore-toolbox': {
							// 	break;
							// }

							default:
								throw new Error(`Invalid action: ${action.action}`);
						}
					});
				}

				context.fillStyle = ACTION_ACTION_BG;
				context.fillRect(0, 0, canvas.width, canvas.height);
				context.scale(scale, scale);
				context.drawImage(buffer, 0, 0);
				break;
			}

			case 'toy': {
				const buffer = drawCanvasCached(`toy:${action.index}`, batch => {
					drawToy(batch, action.index, bufferSize);
				});
				context.scale(scale, scale);
				context.drawImage(buffer, 0, 0);
				break;
			}
			case 'item': {
				const itemCacheString = `item:${action.id}`;
				const buffer = drawCanvasCached(itemCacheString, batch => {
					pushUniq(itemCache, itemCacheString);
					if (action.icon) {
						const getX = (sprite: sprites.Sprite, offset = 0) => Math.round((15 -  ((sprite && sprite.w) || 0)) / 2) + offset;
						const getY = (sprite: sprites.Sprite, offset = 0) => Math.round((15 -  ((sprite && sprite.h) || 0)) / 2) + offset;

						if (action.icon.spriteAnimated) {
							const animated = action.icon.spriteAnimated;
							const palette = createPalette(animated.palette);
							const sprite = animated.frames[0];
							const x = getX(sprite, action.icon.offset && action.icon.offset.x);
							const y = getY(sprite, action.icon.offset && action.icon.offset.y);
							batch.drawSprite(action.icon.spriteAnimated.frames[0], WHITE, palette, x, y);
						} if (action.icon.sprite) {
							const sprite = action.icon.sprite.color || sprites.missing_texture.color;
							const x = getX(sprite, action.icon.offset && action.icon.offset.x);
							const y = getY(sprite, action.icon.offset && action.icon.offset.y);
							const palettes = action.icon.sprite.palettes!;
							const selectedPalette = action.icon.palletIndex ? palettes[action.icon.palletIndex] : palettes[0];
							const palette = mockPaletteManager.addArray(selectedPalette || palettes![0]);
							batch.drawSprite(sprite, WHITE, palette, x, y);
						}
					}
				});

				//context.fillStyle = ACTION_ITEM_BG;
				//context.fillRect(0, 0, canvas.width, canvas.height);
				context.scale(scale, scale);
				context.drawImage(buffer, -0.5, -0.5);
				break;
			}
			case 'entity': {

				let types: number[] = [];
				if (BETA && typeof action.entity === 'string') {
					types = getEntityTypesFromName(action.entity) || [];
				} else if (typeof action.entity === 'number') {
					types = [action.entity];
				}
				if (!types.length)
					break;

				const size = bufferSize * scale;
				const entities = types.map(type => createAnEntity(type, 0, 0, 0, {}, mockPaletteManager, game));
				// createAnEntity(type, 0, toWorldX(size / 2 - 2), toWorldY(size * 0.75), {}, mockPaletteManager));

				const bounds = compact(entities.map(e => e.bounds)).reduce(addRects, rect(0, 0, 0, 0));
				const center = centerPoint(bounds);
				const buffer = drawCanvas(size, size, sprites.paletteSpriteSheet, undefined, batch => {
					//const buffer = drawCanvasCached(`entity:${types.join('|')}`, batch => {
					for (const entity of entities) {
						if (entity.draw) {
							entity.x += toWorldX(size / 2 - 2 - center.x);
							entity.y += toWorldY(size / 2 - center.y);
							entity.draw(batch, { ...defaultDrawOptions, shadowColor: TRANSPARENT });
						}
					}
				});

				context.fillStyle = ENTITY_ITEM_BG;
				context.fillRect(0, 0, canvas.width, canvas.height);
				context.drawImage(buffer, 0, 0);

				break;
			}
		}
	}

	context.restore();
}

function drawLie(batch: ContextSpriteBatch) {
	const state = { ...createState(), animation: lie };
	drawPony(batch, actionPony, state, -6, 15, defaultDrawPonyOptions());
}

function drawLieDisabled(batch: ContextSpriteBatch) {
	const state = { ...createState(), animation: lie };
	batch.drawRect(ACTION_ACTION_BG_DISABLED, 0, 0, 50, 50);
	drawPony(batch, actionPonyDisabled, state, -6, 15, defaultDrawPonyOptions());
}

function drawSit(batch: ContextSpriteBatch) {
	const state = { ...createState(), animation: sit };
	drawPony(batch, actionPony, state, -6, 15, defaultDrawPonyOptions());
}

function drawStand(batch: ContextSpriteBatch) {
	const state = { ...createState(), animation: stand };
	drawPony(batch, actionPony, state, -1, 15, defaultDrawPonyOptions());
}

function drawFly(batch: ContextSpriteBatch) {
	const state = { ...createState(), animation: fly };
	drawPony(batch, actionPonyWithWings, state, 0, 30, defaultDrawPonyOptions());
}

function drawFlyDisabled(batch: ContextSpriteBatch) {
	const state = { ...createState(), animation: fly };
	batch.drawRect(ACTION_ACTION_BG_DISABLED, 0, 0, 50, 50);
	drawPony(batch, actionPonyWithWingsDisabled, state, 0, 30, defaultDrawPonyOptions());
}

function getDrawFuncByName(name: string) {
	switch (name) {
		case 'lie': return drawLie;
		case 'sit': return drawSit;
		case 'stand': return drawStand;
		case 'fly': return drawFly;
		case 'flyDisabled': return drawFlyDisabled;
		case 'lieDisabled': return drawLieDisabled;
		default:
			throw new Error(`Invalid name: ${name}`);
	}
}

function getUpDrawFunc(game: PonyTownGame) {
	const player = game.player;

	if (player) {
		if (isPonyLying(player)) {
			return 'sit';
		} else if (isPonySitting(player) || isPonyDrunkSitting(player)) {
			return 'stand';
		} else if (isPonyStanding(player) && canPonyFly(player, game[symGameMap]) && !isPonyDrunk(player)) {
			return 'fly';
		}
	}

	return 'flyDisabled';
}

function getDownDrawFunc(game: PonyTownGame) {
	const player = game.player;

	if (player) {
		if (isPonySitting(player) || isPonyDrunkSitting(player)) {
			return 'lie';
		} else if (isPonyStanding(player) || isPonyDrunkStanding(player)) {
			return 'sit';
		} else if (isPonyFlying(player)) {
			return 'stand';
		}
	}

	return 'lieDisabled';
}

export function getItemButton(inventoryItem?: InventoryItem): ItemButtonAction {
	if (!inventoryItem) return { type: 'item', id: 'none' };
	const icon = getInventoryIcon(inventoryItem);
	if (icon) return itemButtonAction(icon, inventoryItem.id, inventoryItem.quantity);

	return itemButtonAction({sprite: sprites.missing_texture}, 'missing_texture', inventoryItem.quantity);
}
export function getMaxDurability(inventoryItem?: InventoryItem) {
	if (!inventoryItem) return undefined;
	const item = getInventoryItemById(inventoryItem.id);
	if (!item) return undefined;
	return item.maxDurability;
}
