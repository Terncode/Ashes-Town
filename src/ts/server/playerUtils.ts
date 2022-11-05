import { sample } from 'lodash';
import { createBinaryWriter, resetWriter } from 'ag-sockets';
import { IClient, ServerEntity, Reporter, TokenData, ServerMap, HistoryAction, HealthHandler } from './serverInterfaces';
import { IAccount, ICharacter, UpdateAccount, IOriginInfo, findFriendIds } from './db';
import * as entities from '../common/entities';
import { isShadowed, isMuted, supporterData } from '../common/adminUtils';
import { getCapsCounterClient, handlePromiseDefault, setCapsCounterClient } from './serverUtils';
import {
	removeItem, hasFlag, distance, toInt, includes, containsPointWitBorder, distanceXY, setFlag, invalidEnum, SelfCleaningStringSet
} from '../common/utils';
import { CharacterState, ServerConfig, AccountState, CharacterStateFlags, GameServerSettings } from '../common/adminInterfaces';
import {
	EntityState, Expression, PonyOptions, Action, ExpressionExtra, Eye, Muzzle, getMuzzleOpenness,
	isExpressionAction, EntityPlayerState, UpdateFlags, InteractAction, Rect, HistoryActionResult, MapFlags, MapLimits, MessageType, InventoryObject, WeaponDescription
} from '../common/interfaces';
import { encodeExpression, EMPTY_EXPRESSION, decodeExpression } from '../common/encoders/expressionEncoder';
import { EXPRESSION_TIMEOUT, DAY, FLY_DELAY, SECOND, PONY_TYPE, MAX_DRUNK, MAP_LOAD_SAVE_TIMEOUT, PARTY_MAP_HOUSE_LIMITS, FREE_ITEMS_COOLDOWN, MAX_HEALTH, KILL_DISTANCE } from '../common/constants';
import { World } from './world';
import { centerCameraOn, createCamera } from '../common/camera';
import { findEntitiesInBounds, isMapEditCooled, addMapEditCooldown } from './serverMap';
import { createReporter } from './reporter';
import { getModState } from '../common/accountUtils';
import { getOriginFromHTTP } from './originUtils';
import { createPony, getAndFixCharacterState, updateCharacterState } from './characterUtils';
import {
	updateEntityOptions, canBoopEntity, findPlayersThetCanBeSitOn, updateEntityState, updateEntityExpression,
	sendAction, pushUpdateEntityToClient, fixPosition, isHoldingGrapes, stopMoving, updateEntityHealth
} from './entityUtils';
import { replaceEmojis } from '../client/emoji';
import { expression, parseExpression } from '../common/expressionUtils';
import {
	canBoopOrKiss, isPonySitting, isPonyStanding, getBoopRect, canStand, isPonyFlying, setPonyState, canSit,
	canLie, getKissRect, getSneezeRect, isPonyDrunkStanding, isPonyDrunkSitting, isDrunk, canLand, isFacingRight, hasHeadTurned
} from '../common/entityUtils';
import { withBorder } from '../common/rect';
import { isOnlineFriend } from './services/friends';
import { grapePurple, grapeGreen, tools /*, melee, misc, explosives, edibles*/ } from '../common/entities';
import { saySystem, sayTo } from './chat';
import { clamp, random } from '../lodash';
import { WallController } from './controllers/wallController';
import { Language, DefinedLocalization } from '../common/localization';
import { InventoriesHandler } from './inventoriesHandler';
import { getTradeEntity } from './tradeItems';
import { getInventorySlotsCount, holdableMap } from '../common/inventory';
import { handleItemDrop } from './inventoryServerUtils';
import { lPickupCoolDownMessage, lYouHaveToDropItemBefAction, lYouHaveToDropItemBefPick } from './langServer';
import { validateItem } from './controllerUtils';
import { lDeathAlcoholOverdose, lDeathMintAlsOverdose, lDeathOutOfHealth, lNotFeelingGood } from './localization/langMisc';
import { encodeInventory } from '../common/encoders/inventoryEncoder';
import { removeFromRegion } from './regionUtils';

export function isMutedOrShadowed(client: IClient) {
	return client.shadowed || isMuted(client.account);
}

export function isIgnored(ignoring: IClient, target: IClient): boolean {
	return target.ignores.has(ignoring.accountId);
}

export function kickClient(client: IClient, reason = 'kicked') {
	client.leaveReason = reason;
	client.disconnect(true, true);
}

export function getCounter(client: IClient, key: keyof AccountState) {
	return toInt(client.account.state && client.account.state[key]);
}

export function createClientAndPony(
	client: IClient, friends: string[], hides: string[], server: ServerConfig, world: World
) {
	const { account, character } = client.tokenData as TokenData;
	const origin = client.originalRequest && getOriginFromHTTP(client.originalRequest);
	const reporter = createReporter(server, account._id, character._id, origin);
	const state = getAndFixCharacterState(server, character, account, world);

	client.characterState = state;
	const pony = createPony(account, character, state);
	pony.client = createClient(client, account, friends, hides, character, pony, world.getMainMap(), reporter, origin, world.inventories as any);
	centerCameraOn(client.camera, pony);
}

export function updateClientCharacter(client: IClient, character: ICharacter) {
	client.character = character;
	client.characterId = client.character._id.toString();
	client.characterName = replaceEmojis(client.character.name);
	if (client.reporter) {
		client.reporter.setPony(client.characterId);
	}
}

function isMobileUserAgent(userAgent?: string) {
	if (!userAgent) {
		return false;
	}
	return userAgent.includes('Android') ||
		userAgent.includes('iPhone') ||
		userAgent.includes('iPad') ||
		userAgent.includes('iPod') ||
		userAgent.includes('Windows Phone');
}

export function createClient(
	client: IClient, account: IAccount, friends: string[], hides: string[], character: ICharacter, pony: ServerEntity,
	defaultMap: ServerMap, reporter: Reporter, origin: IOriginInfo | undefined, inventoriesHandler: InventoriesHandler,
): IClient {
	updateClientCharacter(client, character);

	client.ip = origin && origin.ip || '';
	client.country = origin && origin.country || '??';
	client.userAgent = client.originalRequest && client.originalRequest.headers['user-agent'];
	client.language = parseLanguage(client.originalRequest);

	client.isMobile = isMobileUserAgent(client.userAgent);
	client.accountId = account._id.toString();
	client.accountName = account.name;
	client.ignores = new Set(account.ignores);
	client.hides = new Set();
	client.permaHides = new Set(hides);
	client.friends = new Set(friends);
	client.friendsCRC = undefined;
	client.accountSettings = { ...account.settings };
	client.supporterData = supporterData(account);
	client.mod = getModState(account);
	client.localization = new DefinedLocalization(client.accountSettings.language || client);

	client.reporter = reporter;
	client.account = account;
	client.character = character;
	client.pony = pony;
	client.map = defaultMap;
	client.isSwitchingMap = false;
	client.inventory = createClientInventory(client, inventoriesHandler);
	client.money = createMoneyHandler(client);
	client.health = createHealthHandler(client, client.characterState.health || MAX_HEALTH);
	client.lastWaterDamage = 0;
	client.lastShot = 0;

	client.notifications = [];
	client.regions = [];

	client.frozen = false;
	client.shadowed = isShadowed(account);
	client.country = origin && origin.country || '??';

	client.camera = createCamera();
	client.camera.w = 800;
	client.camera.h = 600;

	client.safeX = pony.x;
	client.safeY = pony.y;

	client.lastPacket = Date.now();
	client.lastBoopOrKissAction = 0;
	client.lastExpressionAction = 0;
	client.lastSays = [];
	client.lastX = pony.x;
	client.lastY = pony.y;
	client.lastTime = 0;
	client.lastVX = 0;
	client.lastVY = 0;
	client.lastMapSwitch = 0;

	client.lastSitX = 0;
	client.lastSitY = 0;
	client.lastSitTime = 0;
	client.sitCount = 0;

	client.lastSwap = 0;
	client.lastMapLoadOrSave = 0;

	client.lastCameraX = 0;
	client.lastCameraY = 0;
	client.lastCameraW = 0;
	client.lastCameraH = 0;

	client.updateQueue = createBinaryWriter(128);
	client.regionUpdates = [];
	client.saysQueue = [];
	client.unsubscribes = [];
	client.subscribes = [];

	client.positions = [];

	return client;
}
export type MapUndo = ReturnType<typeof createMapUndoRedo>;

export function createMapUndoRedo() {
	const limit = 50;
	const undoHistory: HistoryAction[] = [];
	const redoHistory: HistoryAction[] = [];

	const redo = (): boolean => {
		if (redoHistory.length) {
			const redo = redoHistory.pop()!;
			const result = redo.undoRedo(false);
			if (result === HistoryActionResult.Success) {
				undoHistory.push(redo);
			} else if (result === HistoryActionResult.Cooled) {
				redoHistory.push(redo);
			}

			return true;
		}
		return false;
	};

	const undo = (): boolean => {
		if (undoHistory.length) {
			const undo = undoHistory.pop()!;
			const result = undo.undoRedo(true);
			if (result === HistoryActionResult.Success) {
				redoHistory.push(undo);
			} else if (result === HistoryActionResult.Cooled) {
				undoHistory.push(undo);
			}
			return true;
		}
		return false;
	};

	const addActionToHistory = (historyAction: HistoryAction) => {
		undoHistory.push(historyAction);
		redoHistory.length = 0;
		if (undoHistory.length >= limit) {
			undoHistory.shift();
		}
	};

	return {
		redo,
		undo,
		addActionToHistory
	};
}

export function bindMapUndoRedo(client: IClient, map: ServerMap, editor: boolean) {
	if (client.party) {
		const undoRedoClient = client.party.clients.find(c => c.map === map && c.mapUndo);
		if (undoRedoClient) {
			client.mapUndo = undoRedoClient.mapUndo;
		}
	}
	if (!client.mapUndo) {
		if ((hasFlag(map.flags, MapFlags.EditableEntities) && hasFlag(map.flags, MapFlags.EditableTiles) && hasFlag(map.flags, MapFlags.EditableWalls) || (client.mod && editor))) {
			client.mapUndo = createMapUndoRedo();
		}
	}

}

export function resetClientUpdates(client: IClient) {
	resetWriter(client.updateQueue);
	client.regionUpdates.length = 0;
	client.saysQueue.length = 0;
	client.unsubscribes.length = 0;
	client.subscribes.length = 0;
}

export function createCharacterState(entity: ServerEntity, map: ServerMap, health: number): CharacterState {
	const options = entity.options as PonyOptions;
	const flags: CharacterStateFlags =
		(hasFlag(entity.state, EntityState.FacingRight) ? CharacterStateFlags.Right : 0) |
		(options.extra ? CharacterStateFlags.Extra : 0);
	const state: CharacterState = { x: entity.x, y: entity.y };

	if (flags) {
		state.flags = flags;
	}

	if (map.id) {
		state.map = map.id;
	}

	if (options.hold) {
		state.hold = entities.getEntityTypeName(options.hold);
	}

	if (options.toy) {
		state.toy = options.toy;
	}

	if (options.drunk) {
		state.drunk = options.drunk;
	}

	if (options.mintAls) {
		state.mintAls = options.mintAls;
	}
	state.health = health;

	return state;
}

export async function createAndUpdateCharacterState(client: IClient, server: ServerConfig) {
	const state = createCharacterState(client.pony, client.map, client.health.current);
	await updateCharacterState(client.characterId, server.id, state);
}

// utils

export function addIgnore(target: IClient, accountId: string) {
	target.account.ignores = target.account.ignores || [];
	target.account.ignores.push(accountId);
	target.ignores.add(accountId);
}

export function removeIgnore(target: IClient, accountId: string) {
	if (target.account.ignores) {
		removeItem(target.account.ignores, accountId);
	}

	target.ignores.delete(accountId);
}

export const createIgnorePlayer =
	(updateAccount: UpdateAccount, handlePromise = handlePromiseDefault) =>
		(client: IClient, target: IClient, ignored: boolean) => {
			if (target.accountId === client.accountId)
				return;

			const id = client.accountId;
			const is = isIgnored(client, target);

			if (ignored === is)
				return;

			if (ignored) {
				addIgnore(target, id);
			} else {
				removeIgnore(target, id);
			}

			handlePromise(updateAccount(target.accountId, { [ignored ? '$push' : '$pull']: { ignores: id } })
				.then(() => updateEntityPlayerState(client, target.pony))
				.then(() => {
					const { accountId, account, character } = target;
					const message = `${ignored ? 'ignored' : 'unignored'} ${character.name} (${account.name}) [${accountId}]`;
					client.reporter.systemLog(message);
				}), client.reporter.error);
		};

export function findClientByEntityId(self: IClient, entityId: number): IClient | undefined {
	const selected = self.selected;

	if (selected && selected.id === entityId && selected.client) {
		return selected.client;
	}

	if (self.party) { // TODO: remove ?
		const client = self.party.clients.find(c => c.pony.id === entityId);

		if (client) {
			//this.logger.log('client from party');
			return client;
		}

		const pending = self.party.pending.find(c => c.client.pony.id === entityId);

		if (pending) {
			//this.logger.log('pending from party');
			return pending.client;
		}
	}

	const notification = self.notifications.find(c => c.entityId === entityId);

	if (notification) {
		//this.logger.log('sender from notification');
		return notification.sender;
	}

	return undefined;
}

export function cancelEntityExpression(entity: ServerEntity) {
	if (entity.exprCancellable) {
		setEntityExpression(entity, undefined);
	}
}

export function setEntityExpression(
	entity: ServerEntity, expression: Expression | undefined, timeout = EXPRESSION_TIMEOUT, cancellable = false
) {
	expression = expression || entity.exprPermanent;
	const expr = encodeExpression(expression);

	(entity.options as PonyOptions).expr = expr;

	if (expression && timeout) {
		entity.exprTimeout = Date.now() + timeout;
	} else {
		entity.exprTimeout = undefined;
	}

	const sleeping = expression !== undefined && hasFlag(expression.extra, ExpressionExtra.Zzz);
	entity.exprCancellable = cancellable || sleeping;

	updateEntityExpression(entity);
}

export function playerBlush(pony: ServerEntity, args = '') {
	if (pony.options && isDrunk(pony.options.drunk)) return;
	const expr = parseOrCurrentExpression(pony, args) || expression(Eye.Neutral, Eye.Neutral, Muzzle.Neutral);
	expr.extra |= ExpressionExtra.Blush;
	setEntityExpression(pony, expr, DAY, !!pony.exprCancellable);
}

export function parseOrCurrentExpression(pony: ServerEntity, message: string) {
	return parseExpression(message)
		|| decodeExpression((!pony.options || pony.options.expr == null) ? EMPTY_EXPRESSION : pony.options.expr);
}

export function playerSleep(pony: ServerEntity, args = '') {
	if (pony.vx === 0 && pony.vy === 0) {
		const base = parseOrCurrentExpression(pony, args) || expression(Eye.Closed, Eye.Closed, Muzzle.Neutral);
		const muzzle = getMuzzleOpenness(base.muzzle) === 0 ? base.muzzle : Muzzle.Neutral;
		const expr = { ...base, muzzle, left: Eye.Closed, right: Eye.Closed, extra: ExpressionExtra.Zzz };
		setEntityExpression(pony, expr, 0, true);
	}
}

export function togglePlayerSleep(client: IClient, args = '') {
	const expr = parseOrCurrentExpression(client.pony, args) || expression(Eye.Neutral, Eye.Neutral, Muzzle.Smile);
	if (hasFlag(expr.extra, ExpressionExtra.Zzz)) {
		expr.extra &= ~ExpressionExtra.Zzz;
	} else {
		expr.extra |= ExpressionExtra.Zzz;
	}
	applyDrunkExpression(client);

	setEntityExpression(client.pony, expr, DAY, !!client.pony.exprCancellable);
}


export function togglePlayerLove(client: IClient, args = '') {
	const expr = parseOrCurrentExpression(client.pony, args) || expression(Eye.Neutral, Eye.Neutral, Muzzle.Smile);
	if (hasFlag(expr.extra, ExpressionExtra.Hearts)) {
		expr.extra &= ~ExpressionExtra.Hearts;
	} else {
		expr.extra |= ExpressionExtra.Hearts;
	}
	applyDrunkExpression(client);
	setEntityExpression(client.pony, expr, DAY, !!client.pony.exprCancellable);
}

export function playerLove(pony: ServerEntity, args = '') {
	const expr = parseOrCurrentExpression(pony, args) || expression(Eye.Neutral, Eye.Neutral, Muzzle.Smile);
	expr.extra |= ExpressionExtra.Hearts;
	setEntityExpression(pony, expr, DAY, !!pony.exprCancellable);
}

export function playerDrunk(pony: ServerEntity, args = '') {
	const expr = parseOrCurrentExpression(pony, args) || expression(Eye.Neutral, Eye.Neutral, Muzzle.Smile);
	expr.extra |= ExpressionExtra.Drunk;
	setEntityExpression(pony, expr, DAY, !!pony.exprCancellable);
}

export function togglePlayerDrunk(client: IClient, args = '') {
	const expr = parseOrCurrentExpression(client.pony, args) || expression(Eye.Neutral, Eye.Neutral, Muzzle.Neutral);
	if (hasFlag(expr.extra, ExpressionExtra.Drunk)) {
		expr.extra &= ~ExpressionExtra.Drunk;
	} else {
		expr.extra |= ExpressionExtra.Drunk;
	}
	applyDrunkExpression(client);
	setEntityExpression(client.pony, expr, DAY, !!client.pony.exprCancellable);
}

export function playerCry(pony: ServerEntity, args = '') {
	const expr = parseExpression(args) || expression(Eye.Sad, Eye.Sad, Muzzle.Frown);
	expr.extra = expr.extra | ExpressionExtra.Cry;
	setEntityExpression(pony, expr, 0);
}

export function togglePlayerCry(client: IClient, args = '') {
	const expr = parseOrCurrentExpression(client.pony, args) || expression(Eye.Sad, Eye.Sad, Muzzle.Frown);
	if (hasFlag(expr.extra, ExpressionExtra.Cry)) {
		expr.extra &= ~ExpressionExtra.Cry;
	} else {
		expr.extra |= ExpressionExtra.Cry;

	}
	applyDrunkExpression(client);
	setEntityExpression(client.pony, expr, DAY, !!client.pony.exprCancellable);
}

export function playerTears(pony: ServerEntity, args = '') {
	const expr = parseExpression(args) || expression(Eye.Sad, Eye.Sad, Muzzle.Neutral);
	expr.extra = expr.extra | ExpressionExtra.Tears;
	setEntityExpression(pony, expr, 0);
}

export function togglePlayerTears(client: IClient, args = '') {
	const expr = parseOrCurrentExpression(client.pony, args) || expression(Eye.Sad, Eye.Sad, Muzzle.Neutral);
	if (hasFlag(expr.extra, ExpressionExtra.Tears)) {
		expr.extra &= ~ExpressionExtra.Tears;
	} else {
		expr.extra |= ExpressionExtra.Tears;

	}
	applyDrunkExpression(client);
	setEntityExpression(client.pony, expr, DAY, !!client.pony.exprCancellable);
}

export function exprLock(client: IClient) {
	const lock = client.accountSettings.expressionLock;
	if (lock === undefined) return true;
	return !!lock;
}

function filterTradeItems(type: number, name: string ) {
	const tradeEntity = getTradeEntity(type);
	if (tradeEntity) {
		throw new Error(`Trade item appeared in array ${entities.getEntityTypeName(type)}:${type} ${name}`);
		return false;
	}
	return true;
}

//const fruitTypes = entities.fruits.map(f => f.type).filter(e => filterTradeItems(e, 'fruitTypes'));
//const vendingTypes = entities.vendingItems.map(f => f.type).filter(e => filterTradeItems(e, 'vendingTypes'));
//const ediblesTypes = entities.edibles.map(f => f.type).filter(e => filterTradeItems(e, 'ediblesTypes'));
const candies1TypesFiltered = entities.candies1Types.filter(e => filterTradeItems(e, 'candy types'));
const candies2TypesFiltered = entities.candies2Types.filter(e => filterTradeItems(e, 'candy 2 types'));
const bookHeldTypesFiltered = entities.bookHeldTypes.filter(e => filterTradeItems(e, 'book types'));

function createFreeItemGive() {
	const users = new SelfCleaningStringSet(FREE_ITEMS_COOLDOWN);
	return (client: IClient, hold: boolean, callback: (hold: boolean) => void) => {
		const clientHolding = (client.pony.options &&  client.pony.options.hold);
		if (hold) {
			users.delete(client.accountId);
			callback(hold);
		} else {
			if (users.has(client.accountId)) {
				saySystem(client, client.localization.get(lPickupCoolDownMessage));
				return;
			}
			if (!hold) {
				if (clientHolding) {
					const createInventoryItem = holdableMap.get(clientHolding);
					if (createInventoryItem) {
						saySystem(client, client.localization.get(lYouHaveToDropItemBefPick));
						return;
					}
				}
			}

			users.add(client.accountId);
			callback(hold);
		}
	};
}
function createFreeItemGiveRotating() {
	const users = new SelfCleaningStringSet(FREE_ITEMS_COOLDOWN);
	return (client: IClient, hold: boolean, callback: (hold: boolean) => void) => {
		const shouldReturn = () => {
			if (users.has(client.accountId)) {
				saySystem(client, client.localization.get(lPickupCoolDownMessage));
				return true;
			}
			return false;
		};
		const exeCallback = () => {
			users.add(client.accountId);
			callback(hold);
		};

		const clientHolding = (client.pony.options &&  client.pony.options.hold);
		if (clientHolding) {
			if (clientHolding && !hold) {
				if (shouldReturn())
					return;
			}
			if (!hold) {
				const createInventoryItem = holdableMap.get(clientHolding);
				if (createInventoryItem) {
					saySystem(client, client.localization.get(lYouHaveToDropItemBefPick));
					return;
				}
			}

			exeCallback();
		} else {
			if (shouldReturn())
				return;

			exeCallback();
		}
	};
}


const giveSpoiledPizza = createFreeItemGive();
const giveCookie1 = createFreeItemGiveRotating();
const giveCookie2 = createFreeItemGiveRotating();
const giveMedkit1 = createFreeItemGive();
const giveMedkit2 = createFreeItemGive();
const giveBook = createFreeItemGiveRotating();


const medkit1 = validateItem(entities.heldMedkit1.type);
const medkit2 = validateItem(entities.heldMedkit2.type);
const pizzaSpoiled = validateItem(entities.pizzaHeld3.type);


export function interactWith(client: IClient, target: ServerEntity | undefined) {
	if (target) {
		const pony = client.pony;

		if (target.interact && (!target.interactRange || distance(pony, target) < target.interactRange)) {
			target.interact(target, client);
		} else if (target.triggerBounds && target.trigger) {
			if (containsPointWitBorder(target.x, target.y, target.triggerBounds, pony.x, pony.y, 3)) {
				target.trigger(target, client);
			} else {
				DEVELOPMENT && console.warn(`outside trigger bounds ` +
					`(bounds: ${target.x} ${target.y} ${JSON.stringify(target.triggerBounds)} point: ${pony.x} ${pony.y})`);
			}
		} else if (target.interactAction) {

			const hold = client.pony.options && client.pony.options.hold;
			switch (target.interactAction) {
				case InteractAction.Toolbox: {
					const hold = client.pony.options && client.pony.options.hold || 0;
					const invItem = holdableMap.get(hold);
					if (invItem) {
						return saySystem(client, client.localization.get(lYouHaveToDropItemBefAction));
					} else {
						switchTool(client, false);
					}
					break;
				}
				case InteractAction.GiveSpoiledPizza: {
					giveSpoiledPizza(client, hold === pizzaSpoiled, (isHolding) => {
						if (isHolding) {
							unholdItem(pony);
						} else {
							holdItem(pony, pizzaSpoiled);
						}
					});
					break;
				}
				case InteractAction.GiveCookie1: {
					const isHoldingCookie = !!candies1TypesFiltered.find(e => e === hold);
					giveCookie1(client, isHoldingCookie, () => {
						const hold = client.pony.options!.hold;
						let cookie = hold;

						while (hold === cookie) {
							cookie = sample(candies1TypesFiltered)!;
						}
						holdItem(client.pony, cookie!);
					});
					break;
				}
				case InteractAction.GiveCookie2: {
					const isHoldingCookie = !!candies2TypesFiltered.find(e => e === hold);
					giveCookie2(client, isHoldingCookie, () => {
						const hold = client.pony.options!.hold;
						let cookie = hold;

						while (hold === cookie) {
							cookie = sample(candies2TypesFiltered)!;
						}

						holdItem(client.pony, cookie!);
					});
					break;
				}
				case InteractAction.GiveMedkit1: {
					giveMedkit1(client, hold === medkit1, (isHolding) => {
						if (isHolding) {
							unholdItem(pony);
						} else {
							holdItem(pony, medkit1);
						}
					});
					break;
				}
				case InteractAction.GiveMedkit2: {
					giveMedkit2(client, hold === medkit2, (isHolding) => {
						if (isHolding) {
							unholdItem(pony);
						} else {
							holdItem(pony, medkit2);
						}
					});
					break;
				}
				case InteractAction.GiveBook: {
					const isHoldingBook = !!bookHeldTypesFiltered.find(e => e === hold);
					giveBook(client, isHoldingBook, () => {
						const hold = client.pony.options!.hold;
						let book = hold;

						while (hold === book) {
							book = sample(bookHeldTypesFiltered)!;
						}
						holdItem(client.pony, book!);
					});
					break;
				}
				default:
					invalidEnum(target.interactAction);
			}
		}
	}
}

export function useHeldItem(client: IClient) {
	const hold = client.pony.options!.hold || 0;

	// if (isGift(hold)) {
	// 	openGift(client);
	// }

	if (isConfettiGun(hold)) {
		shootConfetti(client);
	}

	if (isDrink(hold)) {
		drinkBeverage(client);
	}

	if (isEatable(hold)) {
		eatHeldItem(client);
	}
}

export function canPerformAction(client: IClient, now?: number) {
	if (!now) {
		now = Date.now();
	}
	return client.lastExpressionAction < now && client.lastBoopOrKissAction < now;
}

export function updateEntityPlayerState(client: IClient, entity: ServerEntity) {
	const playerState = getPlayerState(client, entity);
	pushUpdateEntityToClient(client, { entity, flags: UpdateFlags.PlayerState, playerState });
}

// actions

export function turnHead(client: IClient) {
	updateEntityState(client.pony, client.pony.state ^ EntityState.HeadTurned);
}

const purpleGrapeTypes = entities.grapesPurple.map(x => x.type);
const greenGrapeTypes = entities.grapesGreen.map(x => x.type);

function boopEntity(client: IClient, rect: Rect, isOnlyBooping: boolean) {
	if (!client.shadowed && (isPonySitting(client.pony) || isPonyStanding(client.pony) || isPonyDrunkSitting(client.pony) || isPonyDrunkStanding(client.pony))) {
		const boopBounds = withBorder(rect, 1);
		const entities = findEntitiesInBounds(client.map, boopBounds);
		const entity = entities.find(e => canBoopEntity(e, rect));

		if (entity) {
			if (entity.boop) {
				entity.boop(client);
			} else if (!isOnlyBooping && entity.type === PONY_TYPE) {
				const clientHold = client.pony.options!.hold || 0;

				if (isHoldingGrapes(entity) && clientHold !== grapeGreen.type && clientHold !== grapePurple.type) {
					let index = purpleGrapeTypes.indexOf(entity.options!.hold || 0);

					if (index !== -1) {
						holdItem(client.pony, grapePurple.type);

						if (index === (purpleGrapeTypes.length - 1)) {
							unholdItem(entity);
						} else {
							holdItem(entity, purpleGrapeTypes[index + 1]);
						}
					} else {
						let index = greenGrapeTypes.indexOf(entity.options!.hold || 0);

						if (index !== -1) {
							holdItem(client.pony, grapeGreen.type);

							if (index === (greenGrapeTypes.length - 1)) {
								unholdItem(entity);
							} else {
								holdItem(entity, greenGrapeTypes[index + 1]);
							}
						}
					}
				}
			}
		}
	}
}

export function boop(client: IClient, now: number) {
	if (canPerformAction(client, now) && canBoopOrKiss(client.pony)) {
		cancelEntityExpression(client.pony);
		sendAction(client.pony, Action.Boop);
		boopEntity(client, getBoopRect(client.pony), false);
		client.lastBoopOrKissAction = now + 850;
	}
}


export function kiss(client: IClient, now: number) {
	if (canPerformAction(client, now) && canBoopOrKiss(client.pony)) {
		cancelEntityExpression(client.pony);
		sendAction(client.pony, Action.Kiss);
		boopEntity(client, getKissRect(client.pony), false);
		client.lastBoopOrKissAction = now + 3400;
	}
}

export function sneeze(client: IClient) {
	const now = Date.now();
	if (canPerformAction(client, now)) {
		cancelEntityExpression(client.pony);
		sendAction(client.pony, Action.Sneeze);
		boopEntity(client, getSneezeRect(client.pony), true);
		client.lastExpressionAction = now + 750;
		applyDrunkExpression(client);
	}
}

export function stand(client: IClient) {
	if (canPerformAction(client) && canStand(client.pony, client.map)) {
		if (!isPonyFlying(client.pony)) {
			cancelEntityExpression(client.pony);
		}

		if (isDrunk(getDrunkenness(client))) {
			updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonyDrunkStanding));
		} else {
			updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonyStanding));
		}
	}
}


const SIT_MAX_TIME = 2 * SECOND;
const SIT_MAX_DIST = 1;
const SIT_MAX_COUNT = 5;

function checkSuspiciousSitting(client: IClient) {
	const now = Date.now();
	const { x, y } = client.pony;
	const dist = distanceXY(x, y, client.lastSitX, client.lastSitY);

	if ((now - client.lastSitTime) < SIT_MAX_TIME && dist < SIT_MAX_DIST && findPlayersThetCanBeSitOn(client.map, client.pony)) {
		client.sitCount++;

		if (client.sitCount > SIT_MAX_COUNT) {
			client.reporter.mod.other(`Suspicious sitting`);
			client.sitCount = 0;
		}
	} else {
		client.sitCount = 1;
	}

	client.lastSitX = x;
	client.lastSitY = y;
	client.lastSitTime = now;
}

export function sit(client: IClient, settings: GameServerSettings) {
	if (canPerformAction(client) && canSit(client.pony, client.map)) {
		if (isDrunk(getDrunkenness(client))) {
			updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonyDrunkSitting));
		} else {
			updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonySitting));
		}

		if (settings.reportSitting) {
			checkSuspiciousSitting(client);
		}
	}
}

export function lie(client: IClient) {
	if (canPerformAction(client) && canLie(client.pony, client.map)) {
		updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonyLying));
	}
}

export function fly(client: IClient) {
	if (canPerformAction(client) && !isDrunk(getDrunkenness(client)) && !hasFlag(client.map.flags, MapFlags.NoFly) && client.pony.canFly && !isPonyFlying(client.pony)) {
		cancelEntityExpression(client.pony);
		updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonyFlying));
		client.pony.inTheAirDelay = FLY_DELAY;
		applyDrunkExpression(client);
	}
}

export function expressionAction(client: IClient, action: Action) {
	const now = Date.now();
	if (canPerformAction(client, now) && isExpressionAction(action)) {
		cancelEntityExpression(client.pony);
		sendAction(client.pony, action);
		client.lastExpressionAction = now + 750;
		applyDrunkExpression(client);
	}
}

// hold

export function holdItem(entity: ServerEntity, hold: number) {
	if (entity.options && entity.options.hold !== hold) {
		updateEntityOptions(entity, { hold });
	}
}

export function unholdItem(entity: ServerEntity) {
	if (entity.options && entity.options.hold) {
		updateEntityOptions(entity, { hold: 0 });
		delete entity.options.hold;
	}
}

export function holdUnholdItem(entity: ServerEntity, hold: number) {
	validateItem(hold);
	if (entity.options && entity.options.hold === hold) {
		unholdItem(entity);
	} else if (entity.options && !entity.options.hold) {
		holdItem(entity, hold);
	}
}

export function getDrunkenness({ pony }: IClient) {
	return pony.options ? pony.options.drunk || 0 : 0;
}

export function setDrunk(entity: ServerEntity, drunk: number) {
	updateEntityOptions(entity, { drunk });
}

export function makeSober(entity: ServerEntity) {
	if (entity.options && entity.options.drunk) {
		updateEntityOptions(entity, { drunk: undefined });
		delete entity.options.drunk;
	}
}

// toy

export function holdToy(entity: ServerEntity, toy: number) {
	if (entity.options && entity.options.toy !== toy) {
		updateEntityOptions(entity, { toy });
	}
}

export function unholdToy(entity: ServerEntity) {
	if (entity.options && entity.options.toy) {
		updateEntityOptions(entity, { toy: 0 });
		delete entity.options.toy;
	}
}

// gifts and toys

const giftTypes = [entities.gift2.type];

export const toys = [
	// hat
	{ type: 0, multiplier: 20 }, //20, on NMN: 20, on Xmas: 20
	{ type: 0, multiplier: 16 }, //15, on NMN: 16, on Xmas: 19
	{ type: 0, multiplier: 16 }, //15, on NMN: 16, on Xmas: 19
	{ type: 0, multiplier: 16 }, // 15, on NMN: 16, on Xmas: 19
	// snowpony
	{ type: 0, multiplier: 16 }, //15, on NMN: 16, on Xmas: 17
	{ type: 0, multiplier: 11 }, // clothes 10, on NMN: 11, on Xmas: 15
	{ type: 0, multiplier: 7 }, // evil 3, on NMN: 7, on Xmas: 8
	// gift
	{ type: 0, multiplier: 11 }, //10, on NMN: 11, on Xmas: 16
	{ type: 0, multiplier: 11 }, //10, on NMN: 11, on Xmas: 16
	{ type: 0, multiplier: 11 }, //10, on NMN: 11, on Xmas: 16
	{ type: 0, multiplier: 11 }, //10, on NMN: 11, on Xmas: 16
	{ type: 0, multiplier: 7 }, //stable gift 5, on NMN: 7, on Xmas: 12
	// hanging thing
	{ type: 0, multiplier: 16 }, // bell 15, on NMN: 16, on Xmas: 17
	{ type: 0, multiplier: 16 }, // mistletoe 15 , on NMN: 16, on Xmas: 17
	{ type: 0, multiplier: 12 }, // cookie 10, on NMN: 12, on Xmas: 14
	{ type: 0, multiplier: 14 }, // spider 6, on NMN: 14, on Xmas: 7
	// teddy
	{ type: 0, multiplier: 13 }, // brown 12, on NMN: 13, on Xmas: 13
	{ type: 0, multiplier: 13 }, // brown angel 12, on NMN: 13, on Xmas: 13
	{ type: 0, multiplier: 13 }, // black 12, on NMN: 13, on Xmas: 13
	{ type: 0, multiplier: 13 }, // black angel 12, on NMN: 13, on Xmas: 13
	{ type: 0, multiplier: 13 }, // brown clothes 10, on NMN: 13, on Xmas: 15
	{ type: 0, multiplier: 13 }, // black clothes 10, on NMN: 13, on Xmas: 15
	{ type: 0, multiplier: 8 }, // white santa 7, on NMN: 8, on Xmas: 14
	// xmas tree
	{ type: 0, multiplier: 11 }, //10, on NMN: 11, on Xmas: 14
	{ type: 0, multiplier: 11 }, //10, on NMN: 11, on Xmas: 14
	// deer
	{ type: 0, multiplier: 11 }, //10, on NMN: 11, on Xmas: 14
	{ type: 0, multiplier: 6 }, // with clothes 5, on NMN: 6, on Xmas: 12
	// candy horns
	{ type: 0, multiplier: 16 }, // one 15, on NMN: 16, on Xmas: 17
	{ type: 0, multiplier: 11 }, // two 10, on NMN: 11, on Xmas: 13
	{ type: 0, multiplier: 6 }, // two (alt) 5, on NMN: 6, on Xmas: 10
	// star
	{ type: 0, multiplier: 14 }, //10, on NMN: 14, on Xmas: 14
	// halo
	{ type: 0, multiplier: 14 }, //10, on NMN: 14, on Xmas: 12
	//kepler
	{ type: 0, multiplier: 4 }, //stablekitty 2, on NMN: 4, on Xmas: 4
	{ type: 0, multiplier: 8 }, //stablekitty halloween 1, on NMN: 8, on Xmas: 2
	{ type: 0, multiplier: 2 }, //stablekitty xmas 1, on NMN: 2, on Xmas: 8
	// hanging stuff
	{ type: 0, multiplier: 18 }, //cap 15, on NMN: 18, on Xmas: 16
	{ type: 0, multiplier: 14 }, //landmine 10, on NMN: 14, on Xmas: 14
	{ type: 0, multiplier: 14 }, //grenade 10, on NMN: 14, on Xmas: 14
	{ type: 0, multiplier: 4 }, //raven 1, on NMN: 4, on Xmas: 3
	{ type: 0, multiplier: 4 }, //radroach 1, on NMN: 4, on Xmas: 3

	{ type: 0, multiplier: 8 }, //pumpkin 7, on NMN: 8, on Xmas: 7
	{ type: 0, multiplier: 5 }, //jacko 3, on NMN: 5, on Xmas: 4
	{ type: 0, multiplier: 4 }, //bloodwing 1, on NMN: 4, on Xmas: 2
];
//rare (3-6): black snowpony, stable gift, spider, deer clothes, colored candycanes
//super rare (1-2): all 3 keplers, raven

toys.forEach((toy, i) => toy.type = i + 1);

// const toyTypes = flatten(toys.map(x => array(x.multiplier, x.type)));

const CHUNK_SIZE = 31;
export function convertToysToNewFormat(value: number[] | number | undefined): number[] {
	if (!Array.isArray(value)) {
		// If value is negative it means that number exceeded int32 limit.
		// In this case we unlock first 32 toys for player.
		if (value && value < 0) {
			value = [2147483647, 1]; // Max int32 === 2147483647 ;
		} else {
			value = [toInt(value)];
		}
	}
	return value;
}

function getToyChunk(type: number, chunks: number[]) {
	const index = toys.findIndex(t => t.type === type);
	const chunkIndex = Math.floor(index / CHUNK_SIZE);
	const chunk = toInt(chunks[chunkIndex] || 0);
	return {index, chunkIndex, chunk };
}

function hasToyUnlockedChunk(index: number, chunk: number) {
	index = index % CHUNK_SIZE;
	return hasFlag(chunk, 1 << index);
}

export function hasToyUnlocked(type: number, collectedToys: number[] | number | undefined) {
	collectedToys = convertToysToNewFormat(collectedToys);
	const { index, chunk } = getToyChunk(type, collectedToys);
	return hasToyUnlockedChunk(index, chunk);
}

function unlockToyChunk(index: number, chunk: number) {
	index = index % CHUNK_SIZE;
	return chunk | (1 << index);
}

export function unlockToy(type: number, collectedToys: number[] | number | undefined): number[] {
	collectedToys = convertToysToNewFormat(collectedToys);
	const { index, chunk, chunkIndex } = getToyChunk(type, collectedToys);
	collectedToys[chunkIndex] = unlockToyChunk(index, chunk);
	return collectedToys;
}

function getCollectedToysCountChunk(chunk: number, max: number) {
	let collected = 0;

	for (let i = 0, bit = 1; i < max; i++ , bit <<= 1) {
		if (chunk & bit) {
			collected++;
		}
	}
	return collected;
}

export function getCollectedToysCount(client: IClient) {
	const stateToys = convertToysToNewFormat(client.account.state && client.account.state.toys);
	const total = toys.length;
	let len = total;
	let collected = 0;
	for (let i = 0; i < stateToys.length; i++) {
		len -= CHUNK_SIZE;
		const totalChunk = len < 0 ? CHUNK_SIZE + len : CHUNK_SIZE;
		collected += getCollectedToysCountChunk(stateToys[i], totalChunk);
	}

	return { collected, total };
}

export function getNextToyOrExtra(client: IClient) {
	const collectedToys = client.account.state && client.account.state.toys;
	const options = client.pony.options || {};
	const extra = !!options.extra;
	const toy = toInt(options.toy);

	if (extra) {
		return { extra: false, toy: 0 };
	} else {
		for (let i = toys.findIndex(t => t.type === toy) + 1; i < toys.length; i++) {
			const type = toys[i].type;
			if (hasToyUnlocked(type, collectedToys)) {
				return { extra: false, toy: type };
			}
		}

		return { extra: true, toy: 0 };
	}
}

export function openGift(_client: IClient) {
	//const options = client.pony.options || {};

	// if (isGift(options.hold)) {
	// 	let toyType = 0;

	// 	do {
	// 		toyType = sample(toyTypes)!;
	// 	} while (toyType === options.toy);

	// 	sendAction(client.pony, Action.PresentPoof);
	// 	unholdItem(client.pony);
	// 	setTimeout(() => holdToy(client.pony, toyType), 200);

	// 	const state = client.account.state || {};

	// 	if (!hasToyUnlocked(toyType, state.toys)) {
	// 		updateAccountState(client.account, state => {
	// 			state.toys = unlockToy(toyType, state.toys);
	// 		});
	// 	}
	// }

	//if (client.account.state && client.account.state.gifts !== undefined && client.account.state.gifts > 1) {
	//	holdItem(client.pony, entities.gift2.type);
	//}

	// if (client.account.state && client.account.state.gifts) {
	// 	let count = 0;
	// 	const { collected, total } = getCollectedToysCount(client);
		
	// 	updateAccountState(client.account, state => state.gifts = count = Math.max(0, toInt(state.gifts) - 1));
	// 	saySystem(client, `${count} 🎁 | ${collected}/${total} toys`);
	// }
}

export function isGift(type: number | undefined) {
	return type !== undefined && includes(giftTypes, type);
}

// confetti guna

const confettiGun = [entities.confettiGun.type];

// export function getCollectedConfettiCount(client: IClient) {
// 	const stateConfetti = toInt((client.account.state || {}).confetti);
// 	let collected = 0;

// 	for (let i = 0, bit = 1; i < collected; i++ , bit <<= 1) {
// 		if (stateConfetti & bit) {
// 			collected++;
// 		}
// 	}

// 	return { collected };
// }

export function shootConfetti(client: IClient) {
	const options = client.pony.options || {};

	if (isConfettiGun(options.hold)) {
		sendAction(client.pony, Action.ConfettiShoot);
		unholdItem(client.pony);
	}
}

export function isConfettiGun(type: number | undefined) {
	return type !== undefined && includes(confettiGun, type);
}

const drinkType = [
	entities.water1.type,
	entities.waterInv.type,
	entities.sparklecola1Inv.type,
	entities.drapis1Inv.type,
	entities.lemonade2Inv.type,
	entities.drinkpink1Inv.type,
	entities.bottle1.type,
	entities.bottle2.type,
	entities.vodka1.type,
	entities.evergrain1.type,
	entities.whiskey1.type,
	entities.bottle1Inv.type,
	entities.bottle2Inv.type,
	entities.vodka1Inv.type,
	entities.evergrain1Inv.type,
	entities.whiskey1Inv.type,
	entities.beermug3.type,
	entities.beermug2.type,
	entities.lemonade2.type,
	entities.sparklecola1.type,
	entities.drinkpink1.type,
	entities.drapis1.type,
	entities.lemonade1held.type,
	entities.water2held.type
];

export function isDrink(type: number|undefined) {
	return type !== undefined && includes(drinkType, type);
}

export function drinkBeverage(client: IClient) {
	const options = client.pony.options || {};
	if (!isDrink(options.hold)) {
		return saySystem(client, 'You cannot drink this item');
	}
	if (/*hasFlag(client.map.flags, MapFlags.EnableMelee) &&*/ options.hold) {
		const n = healthFood.get(options.hold);
		if (n) {
			const current = client.health.current + n;
			client.health.set(current);
		}
	}

	sendAction(client.pony, Action.HoldPoof); //TODO: replace with something else
	switch (options.hold) {
		case entities.evergrain1.type:
		case entities.evergrain1Inv.type: // "fake" inventory
			increaseDrunk(client, 5);
			return unholdItem(client.pony);
		case entities.vodka1.type:
		case entities.vodka1Inv.type: // "fake" inventory
		case entities.vodkaTall2.type:
		case entities.whiskey1.type:
		case entities.whiskey1Inv.type: // "fake" inventory
		case entities.whiskey1Tall2.type:
		case entities.whiskey1Tall.type:
			increaseDrunk(client, 3);
			return unholdItem(client.pony);
		case entities.bottle2Tall.type:
		case entities.bottle2Tall2.type:
		case entities.bottle2.type:
		case entities.bottle2Inv.type:
		case entities.bottle1.type:
		case entities.bottle1Inv.type:
			increaseDrunk(client, 1);
			return unholdItem(client.pony);
		case entities.water1.type:
		case entities.waterInv.type: // "fake" inventory
			decreasesDrunk(client, 3);
			return unholdItem(client.pony);

		case entities.water2held.type:
		case entities.lemonade1held.type:
			decreasesDrunk(client, 1);
			return holdItem(client.pony, entities.emptyglassHeld.type);
		case entities.lemonade2.type:
		case entities.sparklecola1.type:
		case entities.drinkpink1.type:
		case entities.drapis1.type:
		case entities.lemonade2Inv.type:
		case entities.lemonade1heldInv.type:
		case entities.sparklecola1Inv.type:
		case entities.drinkpink1Inv.type:
		case entities.drapis1Inv.type:
			decreasesDrunk(client, 1);
			return unholdItem(client.pony);
		case entities.beermug2.type:
			increaseDrunk(client, 1);
			return holdItem(client.pony, entities.beermug1.type);
		case entities.beermug3.type:
			increaseDrunk(client, 1);
			return holdItem(client.pony, entities.beermug2.type);
		default:
			let drunkLevel = getDrunkenness(client);
			if (drunkLevel >= 1) {
				--drunkLevel;
				decreasesDrunk(client, drunkLevel);
				drunkAnimation(client);
			}
			return unholdItem(client.pony);
	}
}


export function drunkAnimation(client: IClient) {
	const drunkLevel = getDrunkenness(client);
	if (isDrunk(drunkLevel) && isPonyStanding(client.pony)) {
		updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonyDrunkStanding));
	} else if (!isDrunk(drunkLevel) && isPonyDrunkStanding(client.pony)) {
		updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonyStanding));
	} else if (isDrunk(drunkLevel) && isPonyFlying(client.pony) && canLand(client.pony, client.map)) {
		updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonyDrunkStanding));
	}

	if (isDrunk(drunkLevel) && isPonySitting(client.pony)) {
		updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonyDrunkSitting));
	} else if (!isDrunk(drunkLevel) && isPonyDrunkSitting(client.pony)) {
		updateEntityState(client.pony, setPonyState(client.pony.state, EntityState.PonySitting));
	}
}

const DRUNK_MIN_TIME = 200; // 20 seconds
const DRUNK_MAX_TIME = 400; // 40 seconds

function getDrunkennessTime(drunkLevel: number): number {
	const ran = random(DRUNK_MIN_TIME, DRUNK_MAX_TIME);
	return ran + ((ran * drunkLevel - 1) * 0.2);
}


export function decreasesDrunk(client: IClient, level = 1) {
	if (level <= 0) return makeSober(client.pony);
	delete client.drunkDeathIncoming;

	let drunkLevel = getDrunkenness(client);
	drunkLevel -= level;
	if (drunkLevel <= 0) {
		if (client.pony.options) {
			makeSober(client.pony);
			setDrunk(client.pony, 0);
		}
		client.drunkTimeout = undefined;
	} else if (client.pony.options) {
		setDrunk(client.pony, drunkLevel);
		client.drunkTimeout = getDrunkennessTime(drunkLevel);
	}

	applyDrunkExpression(client);
	drunkAnimation(client);
}

export function increaseDrunk(client: IClient, level?: number) {
	if (level === undefined || level <= 0) return makeSober(client.pony);
	let drunkLevel = getDrunkenness(client);
	drunkLevel += level;
	if (drunkLevel >= MAX_DRUNK) {
		drunkLevel = MAX_DRUNK;
		if (client.drunkDeathIncoming) {
			killPlayer(client, lDeathAlcoholOverdose);
			return;
		} else {
			client.drunkDeathIncoming = true;
			sayTo(client, client.pony, client.localization.get(lNotFeelingGood), MessageType.Thinking);
		}
	}

	setDrunk(client.pony, drunkLevel);
	applyDrunkExpression(client);
	drunkAnimation(client);
	client.drunkTimeout = getDrunkennessTime(drunkLevel);
}

export function setDrunkAndState(client: IClient, drunkLevel: number) {
	setDrunk(client.pony, drunkLevel);
	applyDrunkExpression(client);
	client.drunkTimeout = getDrunkennessTime(drunkLevel);
	drunkAnimation(client);
}

export function applyDrunkExpression(client: IClient) {
	const drunkLevel = getDrunkenness(client);
	if (drunkLevel < 3) {
		setEntityExpression(client.pony, undefined);
	} else if (drunkLevel >= 3 && drunkLevel < 5) {
		const expr = parseOrCurrentExpression(client.pony, '') || expression(Eye.Neutral3, Eye.Neutral3, Muzzle.Smile);
		expr.extra |= ExpressionExtra.Blush;
		setEntityExpression(client.pony, expr, 0, !!client.pony.exprCancellable);
	} else if (drunkLevel >= 5 && drunkLevel < 9) {
		const expr = expression(Eye.Neutral4, Eye.Neutral5, Muzzle.SmileOpen);
		expr.extra |= ExpressionExtra.Blush;
		expr.extra |= ExpressionExtra.Drunk;
		setEntityExpression(client.pony, expr, 0, !!client.pony.exprCancellable);
	} else if (drunkLevel >= 9) {
		const expr = expression(Eye.X2, Eye.Neutral5, Muzzle.Oh);
		if (!hasFlag(expr.extra, ExpressionExtra.Blush)) {
			expr.extra |= ExpressionExtra.Blush;
		}
		if (!hasFlag(expr.extra, ExpressionExtra.Drunk)) {
			expr.extra |= ExpressionExtra.Drunk;
		}
		setEntityExpression(client.pony, expr, 0, !!client.pony.exprCancellable);
	}
}


const MINT_ALS_MIN_TIME = 400 * 5; // 100 seconds
const MINT_ALS_MAX_TIME = 600 * 5; // 200 seconds

const eatableType = [
	entities.pizzaHeld0.type,
	entities.pizzaHeld1.type,
	entities.pizzaHeld2.type,
	entities.pizzaHeld3.type,
	entities.candy1.type,
	entities.candyCane1.type,
	entities.candyCane2.type,
	entities.carrotHeld.type,
	entities.apple.type,
	entities.apple2.type,
	entities.appleGreen.type,
	entities.appleGreen2.type,
	entities.lime.type,
	entities.lemon.type,
	entities.mango.type,
	entities.muffin1.type,
	entities.mre1.type,
	entities.orange.type,
	entities.orange2.type,
	entities.pear.type,
	entities.banana.type,
	entities.cookie.type,
	entities.chicken1held.type,
	entities.chicken1held2.type,
	entities.chicken1held3.type,
	entities.cigar1.type,
	entities.cigar2.type,
	entities.cookiePony.type,
	entities.stick1meat1.type,
	entities.stick2meat1.type,
	entities.stick1meat2.type,
	entities.stick2meat2.type,
	entities.grapeGreen.type,
	entities.grapePurple.type,
	entities.flareOff1.type,
	entities.flareOff2.type,
	...entities.grapesGreen.map(g => g.type),
	...entities.grapesPurple.map(g => g.type),
	entities.medicine_carex.type,
];

export function isEatable(type: number|undefined) {
	return type !== undefined && includes(eatableType, type);
}

const healthFood = new Map<number, number>();
healthFood.set(entities.pizzaHeld0.type, 5);
healthFood.set(entities.pizzaHeld1.type, 5);
healthFood.set(entities.pizzaHeld2.type, 5);
healthFood.set(entities.carrotHeld.type, 2); //free, spawns
healthFood.set(entities.apple.type, 2); //free, spawns
healthFood.set(entities.apple2.type, 2); //free, spawns
healthFood.set(entities.appleGreen.type, 2); //free, spawns
healthFood.set(entities.appleGreen2.type, 2); //free, spawns
healthFood.set(entities.lime.type, 2);
healthFood.set(entities.lemon.type, 2);
healthFood.set(entities.mango.type, 2);
healthFood.set(entities.muffin1.type, 3);
healthFood.set(entities.mre1.type, 5);
healthFood.set(entities.orange.type, 2); //free, spawns
healthFood.set(entities.orange2.type, 2); //free, spawns
healthFood.set(entities.pear.type, 2); //free, spawns
healthFood.set(entities.banana.type, 2); //free, spawns
healthFood.set(entities.candyCane1.type, 2); //free, storeable
healthFood.set(entities.candyCane2.type, 2); //free, storeable
healthFood.set(entities.cookie.type, 1); //free, storeable
healthFood.set(entities.cookiePony.type, 1); //free, storeable
healthFood.set(entities.chicken1held.type, 2);
healthFood.set(entities.chicken1held2.type, 2);
healthFood.set(entities.chicken1held3.type, 2);
healthFood.set(entities.stick1meat2.type, 2); //free, requires free stick, requires "cooking"
healthFood.set(entities.stick2meat2.type, 2); //free, requires free stick, requires "cooking"
healthFood.set(entities.grapeGreen.type, 1);
healthFood.set(entities.grapePurple.type, 1);
entities.grapesGreen.forEach(g => healthFood.set(g.type, 1));
entities.grapesPurple.forEach(g => healthFood.set(g.type, 1));
healthFood.set(entities.water1.type, 1);
healthFood.set(entities.waterInv.type, 1);
healthFood.set(entities.sparklecola1Inv.type, 1);
healthFood.set(entities.drapis1Inv.type, 1);
healthFood.set(entities.lemonade2Inv.type, 1);
healthFood.set(entities.drinkpink1Inv.type, 1);
healthFood.set(entities.lemonade2.type, 2);
healthFood.set(entities.sparklecola1.type, 2);
healthFood.set(entities.drinkpink1.type, 1);
healthFood.set(entities.drapis1.type, 1);
healthFood.set(entities.lemonade1held.type, 1);
healthFood.set(entities.water2held.type, 1); //free, non-storeable
healthFood.set(entities.medicine_carex.type, 33); //loot only FOR NOW

// reduce health
healthFood.set(entities.stick1meat1.type, -15); //raw meat, free, requires free stick
healthFood.set(entities.stick2meat1.type, -15); //raw meat, free, requires free stick
healthFood.set(entities.pizzaHeld3.type, -25); //spoiled pizza, free
healthFood.set(entities.candy1.type, -5); //mintals
healthFood.set(entities.cigar1.type, -1);
healthFood.set(entities.cigar2.type, -1);
healthFood.set(entities.cigar3.type, -1);
healthFood.set(entities.bottle1.type, -1);
healthFood.set(entities.bottle2.type, -1);
healthFood.set(entities.vodka1.type, -5);
healthFood.set(entities.evergrain1.type, -20);
healthFood.set(entities.whiskey1.type, -5);
healthFood.set(entities.bottle1Inv.type, -1);
healthFood.set(entities.bottle2Inv.type, -1);
healthFood.set(entities.vodka1Inv.type, -1);
healthFood.set(entities.evergrain1Inv.type, -20);
healthFood.set(entities.whiskey1Inv.type, -5);
healthFood.set(entities.beermug3.type, -1);
healthFood.set(entities.beermug2.type, -1);


export function eatHeldItem(client: IClient) {
	const options = client.pony.options || {};
	if (!isEatable(options.hold)) {
		return saySystem(client, 'You cannot eat this item');
	}

	if (/*hasFlag(client.map.flags, MapFlags.EnableMelee) && */options.hold) {
		const n = healthFood.get(options.hold);
		if (n) {
			const current = client.health.current + n;
			client.health.set(current);
		}
	}

	sendAction(client.pony, Action.HoldPoof);
	switch (options.hold) {
		case entities.cigar1.type:
			return holdItem(client.pony, entities.cigar2.type);
		case entities.cigar2.type:
			return holdItem(client.pony, entities.cigar3.type);
		case entities.chicken1held.type:
			return holdItem(client.pony, entities.chicken1held2.type);
		case entities.chicken1held2.type:
			return holdItem(client.pony, entities.chicken1held3.type);
		case entities.chicken1held3.type:
			return holdItem(client.pony, entities.chicken1eaten.type);
		case entities.stick1meat1.type:
		case entities.stick1meat2.type:
			holdItem(client.pony, entities.stick1empty.type);
			break;
		case entities.stick2meat1.type:
		case entities.stick2meat2.type:
			holdItem(client.pony, entities.stick2empty.type);
			break;
		case entities.candy1.type:
			addMintAltEffect(client);
			unholdItem(client.pony);
			break;
		case entities.flareOff1.type:
			holdItem(client.pony, entities.flare1.type);
			break;
		case entities.flareOff2.type:
			holdItem(client.pony, entities.flare2.type);
			break;
		case entities.grapesGreen[0].type:
		case entities.grapesGreen[1].type:
		case entities.grapesGreen[2].type:
		case entities.grapesGreen[3].type:
		case entities.grapesGreen[4].type:
		case entities.grapesGreen[5].type:
			holdItem(client.pony, greenGrapeTypes[greenGrapeTypes.indexOf(client.pony.options!.hold || 0) + 1]);
			break;
		case entities.grapesPurple[0].type:
		case entities.grapesPurple[1].type:
		case entities.grapesPurple[2].type:
		case entities.grapesPurple[3].type:
		case entities.grapesPurple[4].type:
		case entities.grapesPurple[5].type:
			holdItem(client.pony, purpleGrapeTypes[purpleGrapeTypes.indexOf(client.pony.options!.hold || 0) + 1]);
			break;
		case entities.grapesGreen[6].type:
		case entities.grapesPurple[6].type:
			unholdItem(client.pony);
			break;
		default:
			return unholdItem(client.pony);
	}
}

export function addMintAltEffect(client: IClient) {
	const MAX_MINT_ALS_LEVEL = 3;
	let mintAls = client.pony.options ? client.pony.options.mintAls || 0 : 0;
	mintAls++;
	if (mintAls > MAX_MINT_ALS_LEVEL) {
		if (client.mintAlsDeathIncoming) {
			killPlayer(client, lDeathMintAlsOverdose);
			return;
		} else {
			client.mintAlsDeathIncoming = true;
			sayTo(client, client.pony, client.localization.get(lNotFeelingGood), MessageType.Thinking);
		}
		mintAls = MAX_MINT_ALS_LEVEL;
	}
	updateEntityOptions(client.pony, { mintAls });
	client.mintAlsTimeout = random(MINT_ALS_MIN_TIME, MINT_ALS_MAX_TIME);
}

export function removeMintAltEffect(client: IClient) {
	const pony = client.pony;
	const options = client.pony.options || {};
	if (client.mintAlsDeathIncoming) {
		delete client.mintAlsDeathIncoming;
	}
	if (options.mintAls) {
		updateEntityOptions(pony, { mintAls: 0 });
		delete options.mintAls;
		delete client.mintAlsTimeout;
	}
}

export function isHiddenBy(a: IClient, b: IClient) {
	return a.hides.has(b.accountId) || b.hides.has(a.accountId) ||
		a.permaHides.has(b.accountId) || b.permaHides.has(a.accountId);
}
export function isHiddenByClient(a: IClient, b: IClient) {
	return a.hides.has(b.accountId) || a.permaHides.has(b.accountId);
}

export function getPlayerState(client: IClient, entity: ServerEntity): EntityPlayerState {
	let state = EntityPlayerState.None;

	if (entity.client !== undefined) {
		if (isIgnored(client, entity.client)) {
			state |= EntityPlayerState.Ignored;
		}

		if (isHiddenByClient(entity.client, client)) {
			if (client.mod) {
				state |= EntityPlayerState.HiddenThem;
			} else {
				state |= EntityPlayerState.HiddenYou;
			}
		} else if (isHiddenByClient(client, entity.client)) {
			state |= EntityPlayerState.HiddenYou;
		}

		if (isOnlineFriend(client, entity.client)) {
			state |= EntityPlayerState.Friend;
		}
	}

	return state;
}

export async function reloadFriends(client: IClient) {
	const friends = await findFriendIds(client.accountId);
	client.friends = new Set(friends);
	client.friendsCRC = undefined;
	client.actionParam(0, Action.FriendsCRC, undefined);
}

export function execAction(client: IClient, action: Action, settings: GameServerSettings, world?: World) {
	switch (action) {
		case Action.Boop:
			boop(client, Date.now());
			break;
		case Action.TurnHead:
			turnHead(client);
			break;
		case Action.Sneeze:
			sneeze(client);
			break;
		case Action.Stand:
			if (client.frozen)
				return;
			stand(client);
			break;
		case Action.Sit:
			sit(client, settings);
			break;
		case Action.Lie:
			if (client.frozen)
				return;
			lie(client);
			break;
		case Action.Fly:
			if (client.frozen)
				return;
			fly(client);
			break;
		case Action.Drop:
			if (!world)
				return;
			if (client.pony.options && client.pony.options.hold) {
				const inv = holdableMap.get(client.pony.options.hold);
				if (inv) {
					if (client.accountSettings.disableInvItemPickups || client.accountSettings.disableInvItemRendering) {
						saySystem(client, 'You need to enabled item drops to execute this action');
					} else {
						const result = handleItemDrop(client, inv(1), world);
						if (result) {
							client.reporter.systemLog(`Dropped item from mouth ${inv.id} ${client.pony.x} ${client.pony.y}`);
							unholdItem(client.pony);
						}
					}
				} else {
					saySystem(client, 'You cannot drop this item. Use /remove if you want to remove it');
				}
			} else {
				saySystem(client, 'You are not holding anything');
			}
			break;
		case Action.Remove:
			unholdItem(client.pony);
			break;
		case Action.Sleep:
			togglePlayerSleep(client);
			break;
		case Action.Blush:
			playerBlush(client.pony);
			break;
		case Action.Cry:
			playerCry(client.pony);
			break;
		case Action.Tears:
			playerTears(client.pony);
			break;
		case Action.Love:
			togglePlayerLove(client);
			break;
		case Action.DropToy:
			unholdToy(client.pony);
			updateEntityOptions(client.pony, { extra: false });
			break;
		case Action.Magic:
			if (client.pony.canMagic) {
				const has = hasFlag(client.pony.state, EntityState.Magic);
				updateEntityState(client.pony, setFlag(client.pony.state, EntityState.Magic, !has));
			}
			break;
		case Action.Kiss:
			kiss(client, Date.now());
			break;
		case Action.SwitchTool:
			switchTool(client, false);
			break;
		case Action.SwitchToolRev:
			switchTool(client, true);
			break;
		case Action.SwitchToPlaceTool:
			holdItem(client.pony, entities.placeEntitiesTool.type);
			break;
		case Action.SwitchToColorEntitiesTool:
			holdItem(client.pony, entities.colorEntitiesTool.type);
			break;
		case Action.SwitchToMoveEntitiesTool:
			holdItem(client.pony, entities.moveEntitiesTool.type);
			break;
		case Action.SwitchToCloneEntitiesTool:
			holdItem(client.pony, entities.cloneEntitiesTool.type);
			break;
		case Action.SwitchToTileTool:
			holdItem(client.pony, entities.changeTileTool.type);
			break;
		case Action.SwitchToRemoveEntitiesTool:
			holdItem(client.pony, entities.removeEntitiesTool.type);
			break;
		case Action.SwitchToChangeWallsTool:
			holdItem(client.pony, entities.changeWallsTool.type);
			break;
		case Action.ToggleTallWalls:
			toggleWallMode(client);
			break;
		default:
			if (isExpressionAction(action)) {
				expressionAction(client, action);
			} else {
				throw new Error(`Invalid action (${action})`);
			}
			break;
	}
}

export function switchTool(client: IClient, reverse: boolean) {
	const hold = client.pony.options!.hold || 0;
	const index = tools.findIndex(t => t.type === hold);
	const unholdIndex = reverse ? 0 : tools.length - 1;

	if (index === unholdIndex) {
		unholdItem(client.pony);
	} else {
		const newIndex = reverse ? (index === -1 ? tools.length - 1 : index - 1) : ((index + 1) % tools.length);
		const tool = tools[newIndex];
		holdItem(client.pony, tool.type);
		const text = (client.isMobile && tool.textMobile) ? tool.textMobile : tool.text;
		saySystem(client, client.localization.get(text));
	}
}

export function attack(client: IClient, weapon: WeaponDescription) {
	if (Date.now() - client.lastShot > weapon.specifications.fireRate) {
		if (client.map.killable.length) {
			client.lastShot = Date.now();
			const pony = client.pony;
			const right = isFacingRight(pony);
			const map = client.map;
			const offset = 1;
			const xOff = right ? -offset : offset;
			const x = pony.x - xOff;
			const y = pony.y;
			const closest = [...map.killable].sort((a,b) => distanceXY(a.x, a.y, x, y) > distanceXY(b.x, b.y, x, y) ? 1 : -1)[0];
			const dist = distance(closest, client.pony);
			if (right && x < closest.x || !right && x > closest.x || dist < 1 ) {
				if (dist < KILL_DISTANCE) {
					const health = closest.healthHandler.current;
					const maxDamage = weapon.specifications.damage;
					const damage =  random(maxDamage * 0.75, maxDamage || 1);
					closest.healthHandler.set(Math.round(health - damage), client);
				}
			}
		}
		if (hasHeadTurned(client.pony)) {
			client.pony.state ^ EntityState.HeadTurned;
		}
		sendAction(client.pony, Action.MeleeAttack);
	}
}


/*export function switchMisc(client: IClient, reverse: boolean) {
	const hold = client.pony.options!.hold || 0;
	const index = misc.findIndex(t => t.type === hold);
	const unholdIndex = reverse ? 0 : misc.length - 1;

	if (index === unholdIndex) {
		unholdItem(client.pony);
	} else {
		const newIndex = reverse ? (index === -1 ? misc.length - 1 : index - 1) : ((index + 1) % misc.length);
		const wepMisc = misc[newIndex];
		holdItem(client.pony, wepMisc.type);
		const text = (client.isMobile && wepMisc.textMobile) ? wepMisc.textMobile : wepMisc.text;
		saySystem(client, text);
	}
}*/

// function canGetItem({ pony, account }: IClient, counterType: keyof AccountState, entityType: number) {
// 	return (pony.options!.hold !== entityType || pony.options!.hold === undefined)  && getStateCounter(account, counterType);
// }



export function teleportTo(client: IClient, x: number, y: number) {
	fixPosition(client.pony, client.map, x, y, true);
	client.safeX = client.pony.x;
	client.safeY = client.pony.y;
	client.lastTime = 0;
}

export function toggleWallMode(client: IClient) {
	if (!isValidMapForEditing(client.map, client, false, true))
		return;

	const now = Date.now();
	if (isMapEditCooled(client, now)) {
		saySystem(client, `You need to wait after previous edits`);
		return;
	}

	const wallController = client.map.controllers.find(c => c instanceof WallController) as WallController | undefined;
	if (wallController) {
		const coolDown = 20 * wallController.count;
		addMapEditCooldown(client, coolDown, now);
		wallController.toggleTall();
	}
}

export function isValidMapForEditing(map: ServerMap, client: IClient, checkTimeout: boolean, onlyLeader: boolean) {
	if (map.id === 'house' || map.id === 'house2') {
		null;
	} else {
		saySystem(client, 'Can only be done inside the house');
		return false;
	}

	if (checkTimeout && ((Date.now() - client.lastMapLoadOrSave) < MAP_LOAD_SAVE_TIMEOUT)) {
		saySystem(client, `You need to wait ${Math.floor(MAP_LOAD_SAVE_TIMEOUT / 1000)} seconds before modifying the house`);
		return false;
	}

	if (onlyLeader && client.party && client.party.leader !== client) {
		saySystem(client, 'Only the party leader can do this');
		return false;
	}

	return true;
}

export function generateLimitMessage(client: IClient, { base, supporter1, supporter2, supporter3 }: MapLimits ) {
	const sup = client.supporterData?.actualLevel || 0;
	return [
		`-------------------`,
		`base: ${base}${!sup ? ' (*)' : ''}`,
		`supporter 1: ${supporter1}${sup === 1 ? ' (*)' : ''}`,
		`supporter 2: ${supporter2}${sup === 2 ? ' (*)' : ''}`,
		`supporter 3: ${supporter3}${sup === 3 ? ' (*)' : ''}`,
	].join('\n');
}


export function mapEditableObjectLimit(map: ServerMap, client: IClient) {
	const sup = client.supporterData?.actualLevel || 0;

	const limits = getMapObjectLimit(map.id);
	if (!limits) return undefined;

	switch (sup) {
		case 1:
			return limits.supporter1;
		case 2:
			return limits.supporter2;
		case 3:
			return limits.supporter3;
	}

	return limits.base;
}

export function mapEditableWallLimit(map: ServerMap, client: IClient) {
	const sup = client.supporterData?.actualLevel || 0;

	const limits = getMapWallLimit(map.id);
	if (!limits) return undefined;

	switch (sup) {
		case 1:
			return limits.supporter1;
		case 2:
			return limits.supporter2;
		case 3:
			return limits.supporter3;
	}

	return limits.base;
}


export function getMapObjectLimit(mapId: string): MapLimits | undefined {
	if (mapId === 'house' || mapId === 'house2') {
		return PARTY_MAP_HOUSE_LIMITS;
	}
	return undefined;
}

export function getMapWallLimit(_mapId: string): MapLimits | undefined {
	// if (mapId === 'island') {
	// 	return PARTY_MAP_ISLAND_LIMITS;
	// }
	return undefined;
}


export function killPlayer(client: IClient, localizationIndex: string | number) {
	if (client.dead) {
		return;
	}

	client.dead = Date.now();
	makeSober(client.pony);
	removeMintAltEffect(client);
	clearEffects(client);
	const id = client.pony.id;
	stopMoving(client.pony, Date.now());
	client.reporter.systemLog(`Killed`);
	client.announceDeath(id,  typeof localizationIndex === 'string' ? localizationIndex : client.localization.get(localizationIndex));

	removeFromRegion(client.pony, client.pony.region!, client.map);
}


interface AcceptLanguageHeaders {
	headers: {
		'accept-language'?: string;
	};
}

export function parseLanguage(req?: AcceptLanguageHeaders): Language | undefined {
	if (!req || !req.headers['accept-language'] || typeof req.headers['accept-language'] !== 'string') {
		return undefined;
	}
	const raw = req.headers['accept-language']; // eg: en-US,en;q=0.5
	if (!raw) {
		return undefined;
	}
	const lang = (raw.split(',')[0] || '');
	const iso = lang.split('-')[0];
	return { iso: iso.toUpperCase() , lang };
}

export function clearEffects(client: IClient) {
	makeSober(client.pony);
	client.mintAlsTimeout = undefined;
	client.drunkTimeout = undefined;

	if (client.pony.options && client.pony.options.ghosting) {
		updateEntityOptions(client.pony, { ghosting: undefined });
		delete client.pony.options.ghosting;
	}
	if (client.pony.options && client.pony.options.shaking) {
		updateEntityOptions(client.pony, { shaking: undefined });
		delete client.pony.options.shaking;
	}
	if (client.pony.options && client.pony.options.hueRotating) {
		updateEntityOptions(client.pony, { hueRotating: undefined });
		delete client.pony.options.hueRotating;
	}
	if (client.pony.options && client.pony.options.blur) {
		updateEntityOptions(client.pony, { blur: undefined });
		delete client.pony.options.blur;
	}
	if (client.pony.options && client.pony.options.vignette) {
		updateEntityOptions(client.pony, { vignette: undefined });
		delete client.pony.options.vignette;
	}
	drunkAnimation(client);
	applyDrunkExpression(client);
}

export function getOriginFromClient(client: IClient) {
	return client.originalRequest && getOriginFromHTTP(client.originalRequest);
}

export function createClientInventory(client: IClient, inventoriesHandler: InventoriesHandler): IClient['inventory'] {
	return {
		get: () => inventoriesHandler.getClientInventory(client),
		save: (inv: InventoryObject) => inventoriesHandler.storeInventoryClient(client, inv),
		sync: () => {
			const inv = inventoriesHandler.getClientInventory(client);
			client.syncInventory(encodeInventory(inv));
		},
		size: () => getInventorySlotsCount(client.supporterData),
	};
}

export function createMoneyHandler(client: IClient): IClient['money'] {
	return {
		get: () => getCapsCounterClient(client),
		set: (value: number) => {
			setCapsCounterClient(client, value);
			client.actionParam(-1, Action.MoneyUpdate, value);
		},
	};
}

export function createHealthHandler(client: IClient, currentHealth: number): HealthHandler {
	const ref: HealthHandler = {
		current: currentHealth,
		set: (value: number) => {
			if (client.dead && value !== 100)
				return 0;

			if (ref.current === value)
				return ref.current;

			const now = Date.now();
			if (ref.current > value) {
				ref.lastTakenDamage = now;
			}
			ref.lastUpdate = now;

			const newHealth = clamp(value, 0, MAX_HEALTH);
			if (newHealth === ref.current) {
				return ref.current;
			}

			ref.current = newHealth;
			if (ref.current <= 0) {
				killPlayer(client, lDeathOutOfHealth);
				return 0;
			} else {
				updateEntityHealth(client.pony, ref.current);
			}
			return ref.current;
		},
		lastTakenDamage: 0,
		lastUpdate: 0,
	};
	return ref;
}
export function removeTheFence(client: IClient, refund = false) {
	const fenceRefundPrice = 10;
	const hold = client.pony.options && client.pony.options.hold;
	if (client.pony.options && client.pony.options.hold && hold === entities.fence1.type) {
		delete client.pony.options.hold;
		if (refund) {
			const caps = client.money.get();
			client.money.set(caps + fenceRefundPrice);
		}
	}
}


export function getHoldItemName(serverEntity: ServerEntity) {
	const n = serverEntity.options?.hold;
	return n ? entities.getEntityTypeName(n) : 'none';
}
