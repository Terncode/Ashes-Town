import { Socket, Method, SocketServer, Bin, getMethods } from 'ag-sockets';
import {
	PlayerAction, ModAction, ChatType, PonyData, IServerActions, TileType, Action, EditorAction, Entity,
	EntityOrPonyOptions, LeaveReason, SupporterInvite, InfoFlags, AccountSettings, FriendStatusFlags,
	SelectFlags, UpdateFlags, isValidModTile, isValidTile, MapFlags, EntityState, WallType, ServerFlags, RoleState, IntractableInterfaceType,
} from '../common/interfaces';
import { ServerConfig } from '../common/adminInterfaces';
import { OFFLINE_PONY, MIN_HIDE_TIME, MAX_HIDE_TIME, PONY_TYPE, KEEP_ALIVE_SECURITY_DELAY, SECOND, DAY, YEAR, RESPAWN_TIME, MAX_HEALTH } from '../common/constants';
import { toInt, formatDuration, includes, clamp, hasFlag, distanceXY, computeFriendsCRC, removeItem, flatten, point, fromNow } from '../common/utils';
import * as entities from '../common/entities';
import { IClient, IgnorePlayer, FindClientByEntityId, AccountService, GetSettings, AuditLogAction } from './serverInterfaces';
import { getModInfo } from './accountUtils';
import { NotificationService } from './services/notification';
import { PartyService } from './services/party';
import { World, findClientByAccountId, findAllOnlineFriends, goToMap } from './world';
import { HidingService } from './services/hiding';
import { createCharacterState, interactWith, useHeldItem, setEntityExpression, getPlayerState, execAction,
	updateEntityPlayerState, exprLock, getDrunkenness, getOriginFromClient, teleportTo, isHiddenBy, getHoldItemName, meleeAttack } from './playerUtils';
import { allEntities } from './api/account';
import { decodeExpression, isCancellableExpression } from '../common/encoders/expressionEncoder';
import { updateEntity, pushUpdateEntityToClient, pushUpdateTileToClient, getWayPoints, fixPosition, pushRemoveEntityToClient } from './entityUtils';
import { SupporterInvitesService } from './services/supporterInvites';
import { Move } from './move';
import { logger } from './logger';
import { findFriends } from './db';
import { Say, saySystem } from './chat';
import { updateRegion, getExpectedRegion } from './regionUtils';
import { findEntities, isMapEditCooled, addMapEditCooldown, clearCoolDown, moveEntity } from './serverMap';
import { FriendsService, toFriendOnline } from './services/friends';
import { setupCamera } from '../common/camera';
import { swapCharacter } from './characterUtils';
import { createAnEntity, emptyOptions } from '../common/entities';
import { mockPaletteManager } from '../common/ponyInfo';
import { MoneyTransferService } from './services/moneyTransferService';
import { trade } from './trade';
import { isDrunk, canPlaceFireEntity, isMoving } from '../common/entityUtils';
import { banMessage } from '../common/adminUtils';
import { FreezeService } from './services/freezeService';
import * as moment from 'moment';
import { pickableInteraction } from './pickableIntractable';
import { inventoryItemUse, inventoryItemRemove as invItemRemove, dropItemFromInventory as invItemDrop, inventoryStoreHoldableItem, moveItemInInventoryClient } from './inventoryServerUtils';
import { warpInteraction } from '../common/warp';
import { lBanMessageText, lCannotPlaceWhileMoving, lYouNeedToWait, lCannotPlaceFireEntity } from './localization/langServerActions';
import { PlayerTradeService } from './services/playerTradeService';
import { decodePlayerTradeDeal, decodeTradeHash } from '../common/encoders/userInteractable';
import { holdWeapons, isMeleeWeapon } from '../common/weapons';
import { getTile } from '../common/tileUtils';

const enum ObjectPermission {
	Allowed,
	Forbidden,
}

const modActionNames = ['None', 'Report', 'Mute', 'Shadow', 'Kick', 'Ban'];
const playerActionNames = [
	'None',
	'Ignore',
	'Unignore',
	'InviteToParty',
	'RemoveFromParty',
	'PromotePartyLeader',
	'HidePlayer',
	'InviteToSupporterServers',
	'AddFriend',
	'RemoveFriend',
];

const debugRate = DEVELOPMENT ? '1000/s' : '';

@Socket({
	id: 'game',
	debug: false,
	connectionTokens: true,
	pingInterval: 3000,
	connectionTimeout: 10000,
	reconnectTimeout: 500,
	transferLimit: 4000,
	perMessageDeflate: false,
	keepOriginalRequest: true,
})
export class ServerActions implements IServerActions, SocketServer {
	constructor(
		private readonly client: IClient,
		private readonly world: World,
		private readonly notificationService: NotificationService,
		private readonly partyService: PartyService,
		private readonly supporterInvites: SupporterInvitesService,
		private readonly playerTradeService: PlayerTradeService,
		private readonly moneyTransferService: MoneyTransferService,
		private readonly freezeService: FreezeService,
		private readonly getSettings: GetSettings,
		private readonly server: ServerConfig,
		private readonly chatSay: Say,
		private readonly moveFunc: Move,
		private readonly hiding: HidingService,
		private readonly accountService: AccountService,
		private readonly ignorePlayer: IgnorePlayer,
		private readonly findClientByEntityId: FindClientByEntityId,
		private readonly friends: FriendsService,
	) {
	}
	private get account() {
		return this.client.account;
	}
	private get pony() {
		return this.client.pony;
	}
	private get map() {
		return this.client.map;
	}
	connected() {
		this.client.connectedTime = Date.now();
		this.client.lastPacket = Date.now();
		this.client.loading = true;
		this.client.placedEntities = [];

		const state = getHoldItemName(this.client.pony);
		this.client.reporter.systemLog(`joined [${this.server.id}] as "${this.client.characterName}" (h:${state}) [${this.client.ip}]`);

		if (DEVELOPMENT && /slow/.test(this.client.characterName)) {
			setTimeout(() => this.world.joinClientToQueue(this.client), 5000);
		} else {
			this.world.joinClientToQueue(this.client);
		}
	}
	async disconnected() {
		if (this.client.dead) {
			this.client.map.clientCount--;
			this.client.map = this.world.publicMaps.main;
			this.client.map.clientCount++;
			this.client.health.set(MAX_HEALTH);
			this.world.resetToSpawn(this.client);
		}
		this.client.map.clientCount--;
		const hasBeenInGame = this.client.pony.id !== 0;

		const state = createCharacterState(this.pony, this.client.map, this.client.health.current);

		const duration = Date.now() - this.client.connectedTime;
		const leaveReason = this.client.leaveReason || 'disconnected';

		if (this.client.logDisconnect) {
			logger.warn(`disconnected (${leaveReason}) account: ${this.client.account.name} [${this.client.accountId}]`);
		}
		if (this.client.placedEntities) {
			for (const placedEntity of this.client.placedEntities) {
				this.world.removeEntityFromSomeMap(placedEntity);
			}
		}
		clearCoolDown(this.client);
		this.client.placedEntities = [];
		this.client.offline = true;
		this.client.offlineAt = new Date();
		this.client.characterState = state;
		const name = this.client.characterName;
		const heldItem = getHoldItemName(this.client.pony);
		this.client.reporter.systemLog(`left [${this.server.id}] (${leaveReason}) "${name}" (h:${heldItem}) cid: ${this.client.characterId}  (${formatDuration(duration)})`);
		this.world.leaveClient(this.client);
		this.partyService.clientDisconnected(this.client);
		this.friends.clientDisconnected(this.client);
		this.freezeService.clientDisconnected(this.client);
		this.playerTradeService.clientDisconnected(this.client);
		//this.client.reporter.systemLog(`Left inventory: ${JSON.stringify(this.client.inventory.get())}`);
		const promises: Promise<any>[] = [
			this.accountService.updateAccount(this.client.accountId, { lastVisit: new Date(), state: this.account.state }),
			this.world.inventories.clientLeave(this.client)
		];
		if (hasBeenInGame) {
			promises.push(this.accountService.updateCharacterState(this.client.characterId, state));
		}

		await Promise.all(promises);
	}
	@Method({ rateLimit: '1/s', binary: [], promise: true })
	async ping() {}
	@Method({ rateLimit: '3/s', binary: [Bin.U32, Bin.Str, Bin.U8] })
	say(entityId: number, text: string, chatType: ChatType) {
		validateNumber(entityId, 'entityId');
		validateString(text, 'text');
		validateNumber(chatType, 'chatType');
		this.updateLastAction();

		if (this.client.isSwitchingMap || this.client.dead)
			return;

		const target = entityId ? this.world.getEntityById(entityId) : undefined;
		this.chatSay(this.client, text, chatType, target && target.client, this.getSettings());
	}
	@Method({ rateLimit: '3/s', binary: [Bin.U32, Bin.U8] })
	select(entityId: number, flags: SelectFlags) {
		validateNumber(entityId, 'entityId');
		this.updateLastAction();

		if (this.client.isSwitchingMap)
			return;

		const entity = entityId === 0 ? undefined : (this.world.getEntityById(entityId) || this.getEntityFromClients(entityId));

		// Client should no be able to select npc but in case if they are not on map we send full npc info back
		if (entity && entity.options && entity.options.npc) {
			const baseOptions = entity.options;
			const options = { ...baseOptions, ...entity.extraOptions };
			const flags = UpdateFlags.Options | UpdateFlags.Name | UpdateFlags.Info | UpdateFlags.PlayerState;
			pushUpdateEntityToClient(this.client, { entity, flags, options });
			return;
		}

		const mod = this.client.mod;
		this.client.selected = entity;

		if (entity && entity.client && entity !== this.client.pony) {
			if (flags) {
				if (!mod && isHiddenBy(this.client, entity.client)) {
					pushRemoveEntityToClient(this.client, entity);
					this.client.updateSelection(entityId, 0);
					return;
				}
				const baseOptions: Partial<EntityOrPonyOptions> = mod ? { modInfo: getModInfo(entity.client, this.client, this.freezeService) } : {};
				const options = { ...baseOptions, ...entity.extraOptions };

				if (hasFlag(flags, SelectFlags.FetchInfo)) {
					const playerState = getPlayerState(this.client, entity);
					const flags = UpdateFlags.Options | UpdateFlags.Name | UpdateFlags.Info | UpdateFlags.PlayerState;
					pushUpdateEntityToClient(this.client, { entity, flags, options, playerState });
				} else if (hasFlag(flags, SelectFlags.FetchEx) || mod) {
					pushUpdateEntityToClient(this.client, { entity, flags: UpdateFlags.Options, options });
				}
			}
		} else if (entityId) {
			this.client.updateSelection(entityId, 0);
		}
	}
	@Method({ rateLimit: '2/s', serverRateLimit: '4/s', binary: [Bin.U32, Bin.Bool] })
	interact(entityId: number) {
		validateNumber(entityId, 'entityId');
		//validateBoolean(shift, 'shift');

		this.updateLastAction();

		if (this.client.isSwitchingMap || this.client.dead)
			return;

		interactWith(this.client, this.world.getEntityById(entityId));
	}
	@Method({ rateLimit: '2/s', binary: [] })
	use() {
		this.updateLastAction();

		if (this.client.isSwitchingMap)
			return;

		useHeldItem(this.client);
	}
	@Method({ rateLimit: '3/s', serverRateLimit: '8/s', binary: [Bin.U8] })
	action(action: Action) {
		validateNumber(action, 'action');
		this.updateLastAction();

		switch (action) {
			case Action.KeepAlive:
				break;
			case Action.UnhideAllHiddenPlayers:
				if (this.client.frozen)
					return;
				this.hiding.requestUnhideAll(this.client);
				break;
			default:
				if (this.client.isSwitchingMap)
					return;

				execAction(this.client, action, this.getSettings(), this.world);
				break;
		}
	}
	@Method({ rateLimit: '2/s', serverRateLimit: '4/s', binary: [Bin.U8, Bin.Obj] })
	actionParam(action: Action, param: any) {
		validateNumber(action, 'action');

		if (this.client.dead)
			return;

		switch (action) {
			case Action.CancelSupporterInvite:
				validateString(param, 'param');
				// TODO: ...
				break;
			case Action.SwapCharacter: {
				validateString(param, 'param');
				this.updateLastAction();

				if (param !== this.client.characterId) {
					swapCharacter(this.client, this.world, { account: this.client.account._id, _id: param })
						.catch(e => this.client.reporter.error(e));
				}

				break;
			}
			case Action.RemoveFriend: {
				validateString(param, 'param');
				this.updateLastAction();
				const target = findClientByAccountId(this.world, param);

				if (target) {
					this.friends.remove(this.client, target);
				} else {
					this.friends.removeByAccountId(this.client, param);
				}

				break;
			}
			case Action.FriendsCRC: {
				validateNumber(param, 'param');
				const crc = param >>> 0;

				if (this.client.friendsCRC === undefined) {
					this.client.friendsCRC = computeFriendsCRC(Array.from(this.client.friends.values()));
				}

				if (this.client.friendsCRC !== crc) {
					findFriends(this.client.accountId, true)
						.then(friends => {
							this.client.updateFriends(friends.map(f => {
								const client = findClientByAccountId(this.world, f.accountId);

								return {
									accountId: f.accountId,
									accountName: f.accountName,
									entityId: client && client.pony.id,
									status: client ? FriendStatusFlags.Online : FriendStatusFlags.None,
									name: f.name,
									nameBad: f.nameBad,
									info: f.pony,
								};
							}), true);
						})
						.catch(e => logger.error(e));
				}

				break;
			}
			case Action.RemoveEntity: {
				validateNumber(param, 'param');

				if (!this.client.isSwitchingMap && this.map.flags & MapFlags.EditableEntitiesFire) {
					const entity = this.world.getEntityById(param | 0);
					if (entity && entity.options && entity.options.ownership) {
						if (this.client.placedEntities.includes(entity)) {
							removeItem(this.client.placedEntities, entity);
							this.world.removeEntityFromSomeMap(entity);
						} else if (this.client.mod) {
							const ownership = entity.options.ownership;
							const target = this.world.activeClients.getClientByAccountId(ownership);
							if (target) {
								removeItem(target.placedEntities, entity);
								this.world.removeEntityFromSomeMap(entity);
							}
						} else {
							this.client.reporter.danger('Tried to remove fire entity that client does not own!');
						}
					}
					return;
				}

				this.mapEditingStub();
				break;
			}
			case Action.PlaceEntity: {
				this.mapEditingStub();
				break;
			}
			case Action.PlaceFireEntity: {
				if (
					!param || typeof param !== 'object' || typeof param.x !== 'number' || typeof param.y !== 'number' ||
					typeof param.type !== 'number'
				) {
					return this.client.reporter.danger('Invalid parameters in Action.PlaceFireEntity');
				}
				this.updateLastAction();
				const { x, y, type } = param as { x: number; y: number; type: number; };

				const now = Date.now();

				if (isMapEditCooled(this.client, now)) {
					saySystem(this.client, this.client.localization.get(lYouNeedToWait));
					return;
				}

				if (isMoving(this.client.pony)) {
					saySystem(this.client, this.client.localization.get(lCannotPlaceWhileMoving));
					return;
				}

				const entities = flatten(this.map.regions.map(r => r.entities));
				if (canPlaceFireEntity(point(x, y), this.pony, this.client.accountId, this.map, entities)) {
					this.placeFireEntity(x, y, type);
				} else {
					saySystem(this.client, this.client.localization.get(lCannotPlaceFireEntity));
					//this.client.reporter.danger('Tried to place entity on not allowed spot');
				}
				addMapEditCooldown(this.client, SECOND * 2, now);
				break;
			}
			case Action.Shoot: {
				validateNumber(param, 'param', true);
				const pony = this.client.pony;
				if (pony.options && pony.options.hold) {
					const weapon = holdWeapons.get(pony.options.hold);
					if (weapon) {
						if (isMeleeWeapon(weapon)) {
							meleeAttack(this.client, weapon, this.world, param);
						}
					}
				}
				break;
			}
			default:
				throw new Error(`Invalid Action (${action})`);
		}
	}
	@Method({ rateLimit: '10/s', serverRateLimit: '20/s', binary: [Bin.U8, Bin.Obj] })
	actionParam2(action: Action, param: any) {
		validateNumber(action, 'action');

		switch (action) {
			case Action.Info:
				validateNumber(param, 'param');
				this.client.incognito = hasFlag(param, InfoFlags.Incognito);
				this.client.supportsWasm = hasFlag(param, InfoFlags.SupportsWASM);
				this.client.supportsLetAndConst = hasFlag(param, InfoFlags.SupportsLetAndConst);

				break;
			case Action.RequestEntityInfo: {
				validateNumber(param, 'param');

				const entity = this.world.getEntityById(param | 0);

				if (entity && entity.client) {
					this.client.entityInfo(entity.id, entity.name || '', entity.crc || 0, !!entity.nameBad);
				}

				break;
			}
			default:
				throw new Error(`Invalid Action (${action})`);
		}
	}
	@Method({ rateLimit: '4/s', serverRateLimit: '10/s', binary: [Bin.U8, Bin.Obj] })
	actionParam3(action: Action, param: any) {
		validateNumber(action, 'action');
		this.updateLastAction();

		switch (action) {
			case Action.RemoveEntity: {
				this.mapEditingStub();
				break;
			}
			case Action.PlaceEntity: {
				this.mapEditingStub();
				break;
			}
			case Action.MoveEntity: {
				validateNumber(param.entityId, 'entityId');
				validateNumber(param.x, 'x');
				validateNumber(param.y, 'y');

				if (!this.client.isSwitchingMap && this.map.flags & MapFlags.EditableEntitiesFire) {
					const now = Date.now();
					const entity = this.world.getEntityById(param.entityId | 0);
					if (entity && entity.options && entity.options.ownership) {
						if (isMapEditCooled(this.client, now)) {
							saySystem(this.client, `You need to wait after previous action`);
							return;
						}
						if (this.client.placedEntities.includes(entity)) {
							const entities = flatten(this.map.regions.map(r => r.entities));
							if (canPlaceFireEntity(point(param.x, param.y), this.pony, this.client.accountId, this.map, entities)) {
								moveEntity(entity, param.x, param.y, this.map);
							} else {
								saySystem(this.client, 'Unable to move fire');
								//this.client.reporter.danger('Tried to move entity on not allowed spot');
							}
							addMapEditCooldown(this.client, SECOND * 2, now);
						} else if (this.client.mod) {
							const ownership = entity.options.ownership;
							const target = this.world.activeClients.getClientByAccountId(ownership);
							const entities = flatten(this.map.regions.map(r => r.entities));
							if (target) {
								if (canPlaceFireEntity(point(param.x, param.y), this.pony, this.client.accountId, this.map, entities)) {
									moveEntity(entity, param.x, param.y, this.map);
								} else {
									saySystem(this.client, 'Unable to move fire');
									//this.client.reporter.danger('Tried to move entity on not allowed spot');
								}
								addMapEditCooldown(this.client, SECOND * 2, now);
							}


						} else {
							this.client.reporter.danger('Tried to move fire entity that client does not own!');
						}
					}
					return;
				}

				this.mapEditingStub();
				break;
			}
			case Action.HoldTool: {
				this.mapEditingStub();
				break;
			}
			default:
				throw new Error(`Invalid Action (${action})`);
		}
	}
	@Method({ rateLimit: '6/s', serverRateLimit: '15/s', binary: [Bin.Bool] })
	undoRedo(_isRedo: boolean) {
		this.mapEditingStub();
	}
	@Method({ rateLimit: '10/s', serverRateLimit: '20/s',
		binary: [Bin.U32, Bin.U16, Bin.U32] })
	replaceEntity(_entityId: number, _type: number, _flags: ServerFlags) {
		this.mapEditingStub();
	}
	@Method({ rateLimit: debugRate || '5/s',
		serverRateLimit: debugRate || '10/s', binary: [Bin.U16, Bin.U16, Bin.U8] })
	changeTile(x: number, y: number, type: TileType) {
		validateNumber(x, 'x');
		validateNumber(y, 'y');
		validateNumber(type, 'type');
		this.updateLastAction();

		if (this.client.isSwitchingMap)
			return;

		if (this.map.flags & MapFlags.EditableTiles) {
			this.mapEditingStub();
		} else if (isValidTile(type) && distanceXY(x, y, this.pony.x, this.pony.y) < this.map.tileChangeRange) {
			const tile = getTile(this.map, x, y);

			if (tile === TileType.Dirt || tile === TileType.Grass) {
				if (this.client.shadowed) {
					pushUpdateTileToClient(this.client, x, y, type);
				} else {
					this.world.setTile(this.map, x, y, type);
				}
			}
		}
	}
	@Method({ rateLimit: '2/s', binary: [Bin.U16] })
	inventoryItemUse(inventoryItemPos: number) {
		validateNumber(inventoryItemPos, 'InventoryItemPos');
		if (this.client.isSwitchingMap || this.client.dead) {
			return;
		}

		if (this.client.inventory.get().items[inventoryItemPos]) {
			inventoryItemUse(this.client, inventoryItemPos);
		} else if (this.client.pony.options && this.client.pony.options.hold) {
			inventoryStoreHoldableItem(this.client, inventoryItemPos);
		}

	}
	@Method({ promise: true, rateLimit: '10/s',  binary: [Bin.U16, Bin.U8, Bin.Bool] })
	async inventoryItemRemove(inventoryItemPos: number, amount: number, drop: boolean) {
		validateNumber(inventoryItemPos, 'InventoryItemPos');
		validateNumber(amount, 'amount');
		validateBoolean(drop, 'drop');
		if (this.client.isSwitchingMap || this.client.dead) {
			return false;
		}
		if (drop) {
			return invItemDrop(this.client, inventoryItemPos, this.world, amount);
		} else {
			return invItemRemove(this.client, inventoryItemPos, amount);
		}
	}
	@Method({ rateLimit: '2/s', binary: [Bin.U8, Bin.U8, Bin.U8] })
	inventoryItemMove(moveItemIndex: number, toMoveItemIndex: number, amount: number) {
		validateNumber(moveItemIndex, 'moveItemIndex');
		validateNumber(toMoveItemIndex, 'toMoveItemIndex');
		validateNumber(amount, 'amount');
		if (this.client.isSwitchingMap || this.client.dead) {
			return;
		}
		moveItemInInventoryClient(this.client, moveItemIndex, toMoveItemIndex, amount);
	}
	@Method({ promise: true, rateLimit: '1/s', binary: [] })
	async getInvites(): Promise<SupporterInvite[]> {
		return [
			{ id: 'a', info: OFFLINE_PONY, name: 'Offline Pony', active: true },
			{ id: 'b', info: OFFLINE_PONY, name: 'Fuzzy', active: true },
			{ id: 'c', info: OFFLINE_PONY, name: 'Molly', active: false },
		];
	}
	@Method({ promise: true, binary: [Bin.I8, Bin.I8, Bin.I32, Bin.U8Array] })
	async interactInterface(type: IntractableInterfaceType, intractableId: number, id: number, dataBuffer: Uint8Array): Promise<void> {
		validateNumber(type, 'type');
		validateNumber(intractableId, 'intractableId');
		validateNumber(id, 'id');
		if (this.client.isSwitchingMap || this.client.dead) {
			return;
		}
		switch (type) {
			case IntractableInterfaceType.Trade: {
				validateObject(dataBuffer, 'obj');
				const data = decodeTradeHash(dataBuffer);
				return trade(this.client, intractableId, id, data.price, data.sell);
			}
			case IntractableInterfaceType.Pickable: {
				pickableInteraction(this.client, intractableId, id);
				return;
			}
			case IntractableInterfaceType.Warp: {
				warpInteraction(this.client,intractableId, id);
				return;
			}
			case IntractableInterfaceType.PlayerTrade: {
				validateObject(dataBuffer, 'obj');
				const data = decodePlayerTradeDeal(dataBuffer);
				validateString(data.type, 'data.type');
				switch (data.type) {
					case 'cancel': {
						this.playerTradeService.cancelTrade(this.client);
						break;
					}
					case 'confirm': {
						validateBoolean(data.value, 'data.value');
						if (data.value) {
							validateNumber(data.hash!, 'data.hash');
						}
						this.playerTradeService.confirmTrade(this.client, data.value, data.hash!);
						break;
					}
					case 'price': {
						validateNumber(data.value, 'data.value');
						this.playerTradeService.updateTradePrice(this.client, data.value);
						break;
					}
					case 'inventory': {
						validateObject(data.value, 'data.value');
						this.playerTradeService.updateTradePointers(this.client, data.value);
						break;
					}
					default: {
						throw new Error('Invalid player trade');
					}
				}
				break;
			}
			default:
				throw new Error('Invalid interaction interface');
		}

	}

	@Method({ rateLimit: '2/s', serverRateLimit: '4/s', binary: [Bin.U32] })
	expression(expression: number) {
		validateNumber(expression, 'expression');
		this.updateLastAction();

		if (this.client.isSwitchingMap || this.client.dead) {
			return;
		}
		const drunk = exprLock(this.client) ? isDrunk(getDrunkenness(this.client)) : false;
		if (drunk) return;

		const expr = decodeExpression(expression);
		const cancellable = !!expr && isCancellableExpression(expr);

		if (cancellable) {
			setEntityExpression(this.pony, expr, 0, true);
		} else {
			this.pony.exprPermanent = expr;
			setEntityExpression(this.pony, undefined, 0);
		}
	}
	@Method({ rateLimit: '3/s', binary: [Bin.U32, Bin.U8, Bin.Obj] })
	playerAction(entityId: number, action: PlayerAction, param: unknown) {
		validateNumber(entityId, 'entityId');
		validateNumber(action, 'action');
		this.updateLastAction();

		if (this.client.isSwitchingMap || this.client.dead) {
			return;
		}

		const target = this.getClientByEntityId(entityId);

		if (!target) {
			this.client.reporter.warnLog(`No client for: ${playerActionNames[action]} [${action}], id: ${entityId}`);
			return;
		}

		switch (action) {
			case PlayerAction.Ignore:
			case PlayerAction.Unignore:
				if (this.client.frozen)
					return;
				this.ignorePlayer(this.client, target, action === PlayerAction.Ignore);
				break;
			case PlayerAction.InviteToParty:
				this.partyService.invite(this.client, target);
				break;
			case PlayerAction.RemoveFromParty:
				this.partyService.remove(this.client, target);
				break;
			case PlayerAction.PromotePartyLeader:
				this.partyService.promoteLeader(this.client, target);
				break;
			case PlayerAction.HidePlayer:
				if (this.client.frozen)
					return;

				const hideFor = toInt(param);
				if (hideFor === 0) {
					this.hiding.requestHide(this.client, target, 0);
				} else {
					this.hiding.requestHide(this.client, target, clamp(hideFor, MIN_HIDE_TIME, MAX_HIDE_TIME));
				}
				break;
			case PlayerAction.InviteToSupporterServers:
				this.supporterInvites.requestInvite(this.client, target);
				break;
			case PlayerAction.AddFriend:
				this.friends.add(this.client, target);
				break;
			case PlayerAction.RemoveFriend:
				this.friends.remove(this.client, target);
				break;
			case PlayerAction.TransferMoney:
				validateNumber(param as number, 'param');
				this.moneyTransferService.moneyTransferMoney(this.client, target, param as number);
				break;
			case PlayerAction.Trade:
				this.playerTradeService.requestTrade(this.client, target);
				break;
			default:
				throw new Error(`Invalid player action (${playerActionNames[action]}) [${action}]`);
		}
	}
	@Method({ rateLimit: '1/s', binary: [] })
	leaveParty() {
		this.updateLastAction();

		if (this.client.isSwitchingMap)
			return;

		if (this.client.party) {
			this.partyService.remove(this.client.party.leader, this.client);
		}
	}
	@Method({ promise: true, rateLimit: '10/s', binary: [Bin.U32, Bin.U8, Bin.I32, Bin.I32, Bin.Str] })
	async otherAction(entityId: number, action: ModAction, param: number, param2: number, reason: string) {
		validateNumber(entityId, 'entityId');
		validateNumber(action, 'action');
		validateNumber(param, 'param');
		validateNumber(param2, 'param2');
		validateString(reason, 'reason');
		this.updateLastAction();
		param += param2;

		const target = this.getClientForModAction(entityId, modActionNames[action]);
		const isSwitchingMap = () => {
			if (target.isSwitchingMap) {
				saySystem(this.client, 'Target is switching map!');
				return true;
			}

			if (this.client.isSwitchingMap) {
				saySystem(this.client, 'You are switching map!');
				return true;
			}
			return false;
		};

		switch (action) {
			case ModAction.Report:
				target.reporter.mod.report(this.client.account, reason);
				saySystem(this.client, 'Reported');
				break;
			case ModAction.Mute:
				await this.setBan(target, 'mute', param, reason);
				break;
			case ModAction.Shadow:
				await this.setBan(target, 'shadow', param, reason);
				break;
			case ModAction.Ban:
				await this.setBan(target, 'ban', param, reason);
				break;
			case ModAction.Kick:
				await this.world.kick(target, 'mod kick', LeaveReason.Custom, undefined, reason);
				this.logModAction(target, 'Kick', reason);
				break;
			case ModAction.Freeze:
				if (target.mod > this.client.mod) {
					return saySystem(this.client, 'Cannot perform action on user with higher role');
				}
				if (target.frozen) {
					if (param === 1) {
						this.freezeService.freezeMove(this.client, target);
					} else {
						this.freezeService.unFreeze(this.client, target);
						this.logModAction(target, 'Unfreeze', reason);
					}
				} else {
					this.freezeService.freeze(this.client, target, param === 1);
					this.logModAction(target, 'Freeze', reason);
				}

				break;
			case ModAction.tpMe:
				if (this.client.mod <= RoleState.Op) {
					throw new Error('Missing permissions');
				}
				if (this.client.frozen)
					return saySystem(this.client, 'You are frozen!');

				if (target.offline) {
					return saySystem(this.client, 'Target is offline!');
				}

				if (isSwitchingMap())
					return;

				if (this.client.map === target.map) {
					teleportTo(this.client, target.pony.x, target.pony.y);
				} else {
					this.world.switchToMap(this.client, target.map, target.pony.x, target.pony.y);
				}
				break;
			case ModAction.tpThem:
				if (this.client.mod <= RoleState.Op) {
					throw new Error('Missing permissions');
				}
				if (target.frozen)
					return saySystem(this.client, 'Cannot move frozen target!');

				if (target.offline) {
					return saySystem(this.client, 'Target is offline!');
				}

				if (isSwitchingMap())
					return;

				if (this.client.map === target.map) {
					teleportTo(target, this.client.pony.x, this.client.pony.y);
				} else {
					this.world.switchToMap(target, this.client.map, this.client.pony.x, this.client.pony.y);
				}
				break;
			default:
				throw new Error(`Invalid mod action (${action})`);
		}
	}
	private async setBan(target: IClient, field: 'mute' | 'shadow' | 'ban', value: number, reason?: string) {
		if (this.client.mod === RoleState.Op && value === -1) {
			throw new Error('Cannot set perma with op role');
		}
		if (this.client.mod === RoleState.Op && value > DAY) {
			throw new Error('Cannot set more than one day with op role');
		}
		if (field === 'ban' && reason && value) {
			await this.accountService.update(target.accountId, { alert: {
				message: target.localization.get(lBanMessageText).replace('%r', reason),
				expires: value === -1 ? fromNow(YEAR * 10) : fromNow(value),
			}});
		}

		const timeout = value > 0 ? Date.now() + value : value;
		if (field === 'ban') {
			if (value === -1) {
				this.logModAction(target, 'Ban', `Perma ${reason}`);
			} else if (!value) {
				if (target.account.ban) {
					this.logModAction(target, 'UnBan', reason);
				}
			} else {
				this.logModAction(target, 'Ban', `${banMessage(field, timeout)} ${reason}`);
			}
		} else {
			const time = () => moment.duration(timeout - Date.now()).humanize();
			switch (field) {
				case 'mute':
					if (value === -1) {
						this.logModAction(target, 'Mute', `Perma`);
					} else if (!value) {
						if (target.account.mute) {
							this.logModAction(target, 'Unmute');
						}
					} else {
						this.logModAction(target, 'Mute', `Duration: ${time()}`);
					}
					break;
				case 'shadow':
					if (value === -1) {
						this.logModAction(target, 'Shadow', `Perma`);
					} else if (!value) {
						if (target.account.shadow) {
							this.logModAction(target, 'Unshadow');
						}
					} else {
						this.logModAction(target, 'Shadow', `Duration: ${time()}`);
					}
					break;
				default:
					break;
			}
		}
		return this.accountService.update(target.accountId, { [field]: timeout });
	}
	@Method({ promise: true, binary: [Bin.U32, Bin.Str] })
	async setNote(entityId: number, text: string) {
		validateNumber(entityId, 'entityId');
		validateString(text, 'text', true);
		this.updateLastAction();

		const client = this.getClientForModAction(entityId, 'setNote');
		if (client.account.note !== text) {
			const changes = `OLD:\n${client.account.note ||  ''}\nNEW:\n${text || ''}`;
			await this.accountService.update(client.accountId, { note: text });
			this.client.reporter.mod.auditLog('Set note', changes, client.account, client.characterId, getOriginFromClient(client));
		}
	}
	@Method({ promise: true, binary: [Bin.U32, Bin.Str, Bin.I32] })
	async setAlert(entityId: number, message: string, expiresIn: number): Promise<void> {
		validateNumber(entityId, 'entityId');
		validateString(message, 'message', true);
		validateNumber(expiresIn, 'expiresIn');
		this.updateLastAction();
		const hundredYears = 3155760000000;
		const client = this.getClientForModAction(entityId, 'setAlert');
		if (!message) {
			this.client.reporter.mod.auditLog('Set alert', 'Alert clear', client.account, client.characterId, getOriginFromClient(client));
			await this.accountService.update(client.accountId, { alert: undefined});
		} else {
			const timeout = expiresIn === -1 ? Date.now() + 3155760000000 : expiresIn > 0 ? Date.now() + expiresIn : expiresIn;
			this.client.reporter.mod.auditLog('Set alert',
				`message: ${message}\nexpires: ${moment.duration(timeout - Date.now()).humanize()}`,
				client.account, client.characterId, getOriginFromClient(client));
			await this.accountService.update(client.accountId, { alert: {
				message,
				expires: fromNow(expiresIn === -1 ? hundredYears : expiresIn),
			}});
		}

	}
	@Method({ rateLimit: '5/s', binary: [Bin.Obj] })
	async saveSettings(settings: AccountSettings) {
		this.updateLastAction();

		const wasHidden = !!this.client.accountSettings.hidden;
		await this.accountService.updateSettings(this.account, settings);
		const lang = this.account.settings && this.account.settings.language;
		if (this.client.accountSettings.language !== lang) {
			this.client.localization.setupLanguage(lang || this.client);
		}

		this.client.accountSettings = { ...this.account.settings };
		this.client.reporter.systemLog(`Saved settings`);
		const isHidden = !!this.client.accountSettings.hidden;

		if (wasHidden !== isHidden) {
			for (const friend of findAllOnlineFriends(this.world, this.client)) {
				if (isHidden) {
					friend.updateFriends([{ accountId: this.client.accountId, status: FriendStatusFlags.None }], false);
				} else {
					friend.updateFriends([toFriendOnline(this.client)], false);
				}

				updateEntityPlayerState(friend, this.client.pony);
			}
		}
	}
	@Method({ promise: true, binary: [Bin.Obj] })
	async changeWayPoints() {
		if (!this.client.mod) {
			this.client.reporter.danger('Client tried to obtain waypoints with lack of permissions');
			return [[]];
		}
		return getWayPoints(this.map);
	}
	@Method({ binary: [Bin.U16] })
	acceptNotification(id: number) {
		validateNumber(id, 'id');
		this.updateLastAction();
		this.notificationService.acceptNotification(this.client, id);
	}
	@Method({ binary: [Bin.U16] })
	rejectNotification(id: number) {
		validateNumber(id, 'id');
		this.updateLastAction();
		this.notificationService.rejectNotification(this.client, id);
	}
	@Method({ binary: [[Bin.U32]] })
	getPonies(ids: number[]) {
		const party = this.client.party;

		const createPonyData = ({ pony }: IClient): PonyData => {
			return [
				pony.id,
				pony.options,
				pony.encodedName,
				pony.encryptedInfoSafe,
				getPlayerState(this.client, pony),
				!!pony.nameBad,
			];
		};

		if (party && ids && ids.length && ids.length <= PartyService.getPartyLimit(party.leader)) {
			const ponies = party.clients
				.filter(c => includes(ids, c.pony.id))
				.map(createPonyData);
			this.client.updatePonies(ponies);
		}
	}
	@Method({ binary: [] })
	loaded() {
		this.client.loading = false;
	}
	@Method({ binary: [] })
	fixedPosition() {
		this.client.fixingPosition = false;
	}
	@Method({ binary: [Bin.U32, Bin.U32, Bin.U16, Bin.U16] })
	updateCamera(x: number, y: number, width: number, height: number) {
		validateNumber(x, 'x');
		validateNumber(y, 'y');
		validateNumber(width, 'width');
		validateNumber(height, 'height');
		this.updateLastAction();

		setupCamera(this.client.camera, x, y, width, height, this.client.map);
	}
	@Method({ binary: [Bin.U32, Bin.U32, Bin.U32, Bin.U32, Bin.U16] })
	move(a: number, b: number, c: number, d: number, e: number) {
		validateNumber(a, 'a');
		validateNumber(b, 'b');
		validateNumber(c, 'c');
		validateNumber(d, 'd');
		validateNumber(e, 'e');
		this.updateLastAction();
		if (this.client.dead) {
			return;
		}

		if (this.client.frozen) {
			return fixPosition(this.client.pony, this.map, this.client.pony.x, this.client.pony.y, false, true);
		}

		this.moveFunc(this.client, Date.now(), a, b, c, d, e, this.getSettings());
	}
	@Method({ rateLimit: '1/s', binary: [] })
	leave() {
		this.client.leaveReason = 'leave';
		this.client.left(LeaveReason.None);
	}
	@Method({ binary: [Bin.Obj] })
	editorAction(action: EditorAction) {
		if (this.server.flags.editor && this.client.mod > 1) {
			const added = this.world.editorAdded.get(this.client.accountId) || [];
			this.world.editorAdded.set(this.client.accountId, added);

			switch (action.type) {
				case 'place':
					if (includes(allEntities, action.entity)) {
						const name = action.entity;
						const entity = (entities as any)[name](action.x, action.y);
						const toAdd = Array.isArray(entity) ? entity : [entity];
						toAdd.forEach(e => this.world.addEntity(e, this.map));
						added.push({ name, entities: toAdd });
					} else {
						const type = entities.getEntityType(action.entity);
						if (type === 0) {
							saySystem(this.client, 'Invalid entity');
						} else {
							const entity = createAnEntity(type, 0, action.x, action.y, emptyOptions, mockPaletteManager, this.world);
							this.world.addEntity(entity, this.map);
							added.push({ name: entity.name!, entities: [entity] });
						}
					}
					break;
				case 'clone':
					let entity = createAnEntity(action.typeNumber, 0, action.x, action.y, emptyOptions, mockPaletteManager, this.world);
					Object.assign(entity, action.props);
					entity.id = 0;
					this.world.addEntity(entity, this.map);
					added.push({ name: entity.name!, entities: [entity] });
					break;
				case 'move':
					for (const { id, x, y } of action.entities) {
						const entity = this.world.getEntityById(id);

						if (entity && entity.type !== PONY_TYPE) {
							entity.x = x;
							entity.y = y;
							updateEntity(entity, false);
							updateRegion(entity, this.client.map);
							getExpectedRegion(entity, this.client.map).colliderDirty = true;
						}
					}
					break;
				case 'undo':
					const remove = added.pop();
					remove && remove.entities.forEach(e => this.world.removeEntityFromSomeMap(e));
					break;
				case 'clear':
					added.forEach(x => x.entities.forEach(e => this.world.removeEntityFromSomeMap(e)));
					added.length = 0;
					break;
				case 'list':
					const existingEntities = added
						.filter(({ entities }) => entities.some(e => !!this.world.getEntityById(e.id)))
						.map(({ name, entities: [{ x, y }] }) => ({ name, x, y }));
					this.client.entityList(existingEntities);
					break;
				case 'remove':
					for (const id of action.entities) {
						const entity = this.world.getEntityById(id);

						if (entity && entity.type !== PONY_TYPE) {
							this.world.removeEntityFromSomeMap(entity);
							added.find(e => e.entities.forEach(ent => {
								if (ent === entity) {
									removeItem(e.entities, ent);
								}
							}));
						}
					}
					break;
				case 'tile': {
					const { x, y, tile, size } = action;

					if (isValidModTile(tile)) {
						for (let iy = 0; iy < size; iy++) {
							for (let ix = 0; ix < size; ix++) {
								this.world.setTile(this.map, x + ix, y + iy, tile);
							}
						}
					}

					break;
				}
				case 'party': {
					const entities = findEntities(this.map, e => !!e.client && /^debug/.test(e.name || ''));

					for (const e of entities.slice(0, PartyService.getPartyLimit(this.client) - 1)) {
						this.partyService.invite(this.client, e.client!);
					}

					break;
				}
				case 'state': {
					const entity = this.world.getEntityById(action.id);
					if (entity) {
						entity.state = action.state;
						updateEntity(entity, false);
					}
					break;
				}
				case 'flags': {
					const entity = this.world.getEntityById(action.id);
					if (entity) {
						entity.flags = action.flags;
						updateEntity(entity, false);
						// flags update are not emitted to client!
					}
					break;
				}
				default:
					throw new Error(`Invalid editor action (${action})`);
			}
		}
	}
	@Method({ rateLimit: debugRate || '3/s', serverRateLimit: debugRate || '6/s', binary: [Bin.U16, Bin.U16, Bin.U16, Bin.U16, Bin.U8] })
	changeTileRegion(_startX: number, _startY: number, _numX: number, _numY: number, _type: TileType) {
		this.mapEditingStub();
	}
	@Method({ rateLimit: debugRate || '5/s', serverRateLimit: debugRate || '10/s', binary: [Bin.U16, Bin.U16, Bin.Bool, Bin.U8] })
	setWall(_x: number, _y: number, _isXAxis: boolean, _type: WallType) {
		this.mapEditingStub();
	}
	@Method({serverRateLimit: '1/s', binary: [], promise: true})
	async respawn() {
		if (this.client.dead && Date.now() - this.client.dead > RESPAWN_TIME) {
			this.client.health.set(100);
			this.client.dead = undefined;
			this.client.reporter.systemLog(`Respawned`);
			if (this.client.map !== this.world.publicMaps.main) {
				goToMap(this.world, this.client, 'main');
			} else {
				this.world.resetToSpawn(this.client);
				this.world.addEntity(this.client.pony, this.client.map, true);
				this.client.lastX = this.client.pony.x;
				this.client.lastY = this.client.pony.y;
			}

			return true;
		}
		return false;
	}

	@Method({ rateLimit: debugRate || '3/s', serverRateLimit: debugRate || '6/s',	binary: [Bin.U16, Bin.U16, Bin.U16, Bin.U16, Bin.U8] })
	setWalls(_startX: number, _startY: number, _endX: number, _endY: number, _type: WallType) {
		this.mapEditingStub();
	}

	private placeFireEntity(x: number, y: number, type: Entity['type']) {
		if (!hasFlag(this.map.flags, MapFlags.EditableEntitiesFire)) {
			return this.client.reporter.danger('Called placeFireEntity on map that does not have EditableEntitiesFire flag');
		}

		const permission = this.isAllowedType(type);
		if (permission === ObjectPermission.Forbidden) {
			const description = `ID: ${this.map.id}\nInstance: ${this.map.instance || 'none'}\nstack: ${new Error().stack}`;
			return this.client.reporter.danger('Entity cannot be placed ' +
				entities.getEntityTypeName(type), description);
		}

		const tile = getTile(this.map, x, y);
		const ignoreTile = [TileType.Water, TileType.None];
		if (ignoreTile.includes(tile)) {
			return this.client.reporter.danger('Tired to place entity on non-allowed tile');
		}


		const placementRange = 11;
		if (this.pony.x + placementRange < x || this.pony.x - placementRange > x ||
			this.pony.y + placementRange < y || this.pony.y - placementRange > y)
			return this.client.reporter.danger('Client tried to placed fire entity outside placement area');
		if (this.pony.options!.hold === entities.placeEntitiesTool.type) {

			const permission = this.isAllowedType(type);
			if (permission === ObjectPermission.Forbidden) {
				const description = `ID: ${this.map.id}\nInstance: ${this.map.instance || 'none'}\nstack: ${new Error().stack}`;
				return this.client.reporter.danger('Entity cannot be placed ' +
					entities.getEntityTypeName(type), description);
			}

			if (permission === ObjectPermission.Allowed) {
				const maxFireEntities = 1;
				if (this.client.placedEntities.length > maxFireEntities - 1) {
					const entity = this.client.placedEntities.shift();
					if (entity) {
						this.world.removeEntityFromSomeMap(entity);
					}
				}
				const entityRaw = createAnEntity(type, 0, x, y, emptyOptions, mockPaletteManager, this.world);
				entityRaw.state |= EntityState.Editable;
				if (!entityRaw.options) {
					entityRaw.options = {};
				}
				entityRaw.options.ownership = this.client.accountId;
				const entity = this.world.addEntity(entityRaw, this.client.map);
				this.client.placedEntities.push(entity);
			}
		}
	}
	private isAllowedType(type: number): ObjectPermission {
		return entities.placeableFireEntitiesMap.get(type) ? ObjectPermission.Allowed : ObjectPermission.Forbidden;
	}
	private logModAction(client: IClient, action: AuditLogAction, reason?: string) {
		const details = reason ? `Reason: ${reason.slice(0, 129)}` : '';
		this.client.reporter.mod.auditLog(action, details, client.account, client.characterId, getOriginFromClient(client));
	}
	private getClientForModAction(entityId: number, action: string) {
		if (!this.client.mod) {
			this.client.disconnect(true, true);
			throw new Error(`Action not allowed (${action})`);
		}
		if (action === 'setNote' || action === 'Shadow' || action === 'setAlert') {
			if (this.client.mod >= RoleState.Mod) {
				// do nothing
			} else {
				throw new Error(`Missing permission to set ${action}`);
			}
		}

		const client = this.world.getClientByEntityId(entityId);

		if (!client) {
			throw new Error(`Client does not exist (${action})`);
		}

		if (client.accountId === this.client.accountId) {
			throw new Error(`Cannot perform action on self (${action})`);
		}

		return client;
	}
	private getEntityFromClients(entityId: number) {
		const client = this.getClientByEntityId(entityId);
		return client && client.pony;
	}
	private getClientByEntityId(entityId: number) {
		return this.world.getClientByEntityId(entityId) || this.findClientByEntityId(this.client, entityId);
	}
	private mapEditingStub() {
		this.updateLastAction();
		saySystem(this.client, 'Map editing is not available');
	}
	private updateLastAction() {
		this.client.lastPacket = Date.now();
	}
}

function validateNumber(value: number, fieldName: string, allowNull = false) {
	if ((typeof value !== 'number' || isNaN(value) || !isFinite(value)) && !(allowNull && value === null)) {
		throw new Error(`Not a number (${fieldName})`);
	}
}

function validateString(value: string, fieldName: string, allowNull = false) {
	if (typeof value !== 'string' && !(allowNull && value === null)) {
		throw new Error(`Not a string (${fieldName})`);
	}
}

function validateBoolean(value: boolean, fieldName: string) {
	if (typeof value !== 'boolean') {
		throw new Error(`Not a boolean (${fieldName})`);
	}
}

function validateObject(value: any, fieldName: string) {
	if (typeof value !== 'object') {
		throw new Error(`Not an object (${fieldName})`);
	}
}

if (DEVELOPMENT) {
	/* istanbul ignore next */
	getMethods(ServerActions)
		.forEach(m => m.options.binary || console.error(`Missing binary encoding for ServerActions.${m.name}()`));
}
