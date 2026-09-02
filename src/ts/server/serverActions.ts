import { Socket, Method, SocketServer, Bin, getMethods } from 'ag-sockets';
import {
	PlayerAction, ModAction, ChatType, PonyData, IServerActions, TileType, Action, EditorAction,
	EntityOrPonyOptions, LeaveReason, SupporterInvite, InfoFlags, AccountSettings, FriendStatusFlags,
	SelectFlags, UpdateFlags, isValidModTile, isValidTile, MapFlags, EntityState, IntractableInterfaceType, FiringMode,
} from '../common/interfaces/interfaces';
import { ServerConfig } from '../common/adminInterfaces';
import { OFFLINE_PONY, MIN_HIDE_TIME, MAX_HIDE_TIME, PONY_TYPE, DAY, MAX_HEALTH, RESPAWN_DANGER, RESPAWN_TIME, SECOND, YEAR } from '../common/constants';
import * as entities from '../common/entities';
import {
	toInt, formatDuration, includes, clamp, hasFlag, distanceXY, computeFriendsCRC, removeItem,
	fromNow, distance, randomPoint, sample, empty
} from '../common/utils';
import { IClient, IgnorePlayer, FindClientByEntityId, AccountService,
	GetSettings, PartyPVPState } from './serverInterfaces';
import { getModInfo } from './accountUtils';
import { PartyService } from './services/party';
import { World, findClientByAccountId, findAllOnlineFriends, goToMap } from './world';
import { createCharacterState, interactWith, useHeldItem, setEntityExpression,
	getPlayerState, execAction,
	updateEntityPlayerState, exprLock, getDrunkenness, getOriginFromClient,
	teleportTo, isHiddenBy, getHoldItemName, meleeAttack } from './playerUtils';
import { allEntities } from './api/account';
import { decodeExpression, isCancellableExpression } from '../common/encoders/expressionEncoder';
import { updateEntity, pushUpdateEntityToClient, pushUpdateTileToClient, getWayPoints, fixPosition, pushRemoveEntityToClient, updateEntityOptions } from './entityUtils';
import { Move } from './move';
import { logger } from './logger';
import { findFriends } from './db';
import { Say, saySystem } from './chat';
import { updateRegion, getExpectedRegion } from './regionUtils';
import { findEntities, addMapEditCooldown,
	clearCoolDown } from './serverMap';
import { toFriendOnline } from './services/friends';
import { setupCamera } from '../common/camera';
import { swapCharacter } from './characterUtils';
import { createAnEntity } from '../common/entities';
import * as moment from  'moment';
import { isDrunk } from '../common/entities/entityUtils';
import { WallType, ServerFlags, RoleState, QueryObject } from '../common/interfaces/interfaces';
import { toScreenX, toScreenY } from '../common/positionUtils';
import { getTile } from '../common/tileUtils';
import { holdWeapons, isMeleeWeapon } from '../common/weapons';
import { entitySerialization } from './entitySerializer/entitySerialization';
import { lBanMessageText } from './localization/langServerActions';
import { ServerServices } from './services/clientServices';
import { WeaponService } from './weaponService';
import { inventoryItemUse, inventoryItemRemove as invItemRemove, dropItemFromInventory as invItemDrop,
	inventoryStoreHoldableItem, moveItemInInventoryClient, inventoryStoreGunItem } from './inventoryServerUtils';
import { decodeTradeHash, decodePlayerTradeDeal } from '../common/encoders/userInteractable';
import { AuditLogAction } from '../common/interfaces/adminInterfaces';
import { mockPaletteManager } from '../common/paletteManager';
import { warpInteraction } from '../common/warp';
import { pickableInteraction } from './pickableIntractable';
import { trade } from './trade';
import { banMessage } from '../common/admin/adminUtils';
import {
	changeTiles, changeWall, changeWalls, holdTool, moveObject, placeObject, removeObject, replaceObject, shouldEditTiles, undoRedo
} from './mapEditing';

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
	clientPingInterval: 3000,
	clientConnectionTimeout: 10000,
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
		private readonly serverServices: ServerServices,
		private readonly getSettings: GetSettings,
		private readonly server: ServerConfig,
		private readonly chatSay: Say,
		private readonly moveFunc: Move,
		private readonly accountService: AccountService,
		private readonly ignorePlayer: IgnorePlayer,
		private readonly findClientByEntityId: FindClientByEntityId,
		private readonly weaponService: WeaponService,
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
	async connected() {
		this.client.connectedTime = Date.now();
		this.client.lastPacket = Date.now();
		this.client.loading = true;
		const disconnectSave = this.world.disconnectSaving.get(this.client.accountId);
		if (disconnectSave) {
			await disconnectSave;
		}
		if (this.client.offline) {
			return;
		}
		const state = getHoldItemName(this.client.pony);
		this.client.reporter.systemLog(`joined [${this.server.id}] as "${this.client.characterName}" (h:${state}) [${this.client.ip}]`);

		if (DEVELOPMENT && /slow/.test(this.client.characterName)) {
			setTimeout(() => {
				if (!this.client.offline) {
					this.world.joinClientToQueue(this.client);
				}
			}, 5000);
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
		clearCoolDown(this.client);
		this.client.offline = true;
		this.client.offlineAt = new Date();
		this.client.characterState = state;
		this.weaponService.clientDisconnected(this.client);
		const name = this.client.characterName;
		const heldItem = getHoldItemName(this.client.pony);
		this.client.reporter.systemLog(`left [${this.server.id}] (${leaveReason}) "${name}" (h:${heldItem}) cid: ${this.client.characterId}  (${formatDuration(duration)})`);
		this.world.leaveClient(this.client);
		//this.client.reporter.systemLog(`Left inventory: ${JSON.stringify(this.client.inventory.get())}`);
		const promises: Promise<any>[] = [
			this.serverServices.clientDisconnected(this.client),
			this.accountService.updateAccount(this.client.accountId, { lastVisit: new Date(), state: this.account.state }),
		];
		if (hasBeenInGame) {
			promises.push(this.accountService.updateCharacterState(this.client.characterId, state));
		}
		const saving = Promise.allSettled(promises);

		this.world.disconnectSaving.set(this.client.accountId, saving);
		const results = await saving;

		if (this.world.disconnectSaving.get(this.client.accountId) === saving) {
			this.world.disconnectSaving.delete(this.client.accountId);
		}

		for (const result of results) {
			if (result.status === 'rejected') {
				this.client.reporter.error(result.reason);
			}
		}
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
				const baseOptions: Partial<EntityOrPonyOptions> = mod ? { modInfo: getModInfo(entity.client, this.client, this.serverServices.services.freeze) } : {};
				const options = { ...baseOptions, ...entity.extraOptions };

				const health = entity.client.health.current;
				if (hasFlag(flags, SelectFlags.FetchInfo)) {
					const playerState = getPlayerState(this.client, entity);
					const flags = UpdateFlags.Options | UpdateFlags.Name | UpdateFlags.Info | UpdateFlags.PlayerState | UpdateFlags.Health;
					pushUpdateEntityToClient(this.client, { entity, flags, options, playerState, health });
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
				this.serverServices.services.hiding.requestUnhideAll(this.client);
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
			case Action.PartyLeave: {
				if (this.client.party) {
					this.serverServices.services.party.remove(this.client.party.leader, this.client);
				}
				break;
			}
			case Action.PartyPvp: {
				if (this.client.party) {
					validateBoolean(param, 'param');
					this.serverServices.services.party.setPvp(this.client, param);
				}
				break;
			}
			case Action.PartyResetScore: {
				if (this.client.party) {
					this.serverServices.services.party.resetScore(this.client);
				}
				break;
			}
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
					this.serverServices.services.friends.remove(this.client, target);
				} else {
					this.serverServices.services.friends.removeByAccountId(this.client, param);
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
					if (entity && entity.options && entity.options.ownershipCRC) {
						this.serverServices.services.temporaryEntities.removeFireEntity(this.client, entity);
					}
					return;
				}

				this.removeEntity(param);
				break;
			}
			case Action.PlaceEntity: {
				this.placeEntity(param);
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
				this.serverServices.services.temporaryEntities.placeFireEntity(this.client, type, x, y);
				const now = Date.now();

				addMapEditCooldown(this.client, SECOND * 2, now);
				break;
			}
			case Action.Shoot: {
				if (param) {
					if (!Array.isArray(param)) {
						throw new Error('Not an array');
					}
					if (param.some(e => typeof e !== 'number')) {
						throw new Error('Array does not contain numbers');
					}
				}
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
	// @Method({ binary: [Bin.U8, Bin.U8, Bin.U8] })
	@Method({ binary: [Bin.Bool, Bin.I16, Bin.Bool], promise: true })
	async shoot(mouth: boolean, firingMode: FiringMode, keyDown: boolean): Promise<boolean> {
		if (BETA) {
			validateBoolean(mouth, 'mouth');
			validateNumber(firingMode, 'firingMode');
			validateBoolean(keyDown, 'value');
			this.updateLastAction();
			return this.weaponService.ponyShoot(this.client, mouth, keyDown, firingMode);
		}
		return false;
	}
	// @Method({ binary: [Bin.U8, Bin.U8] })
	@Method({ binary: [Bin.Bool], promise: true })
	async reload(mouth: boolean): Promise<boolean> {
		if (BETA) {
			validateBoolean(mouth, 'mouth');
			this.updateLastAction();
			return this.weaponService.reload(this.client, mouth);
		}
		return false;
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
					this.client.entityInfo(entity.id, entity.name || '', entity.__crc || 0, !!entity.nameBad);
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
				this.removeEntity(param);
				break;
			}
			case Action.PlaceEntity: {
				this.placeEntity(param);
				break;
			}
			case Action.MoveEntity: {
				if (!areNumbers(param?.entityId, param?.x, param?.y))
					return this.client.reporter.danger('Invalid parameters in Action.MoveEntity');

				if (!this.client.isSwitchingMap && this.map.flags & MapFlags.EditableEntitiesFire) {
					const entity = this.world.getEntityById(param.entityId | 0);
					if (entity && entity.options && entity.options.ownershipCRC) {
						this.serverServices.services.temporaryEntities.moveFireEntity(this.client, entity, param.x, param.y);
					}
					return;
				}

				moveObject(this.client, param.entityId, param.x, param.y);
				break;
			}
			case Action.HoldTool: {
				holdTool(this.client, param);
				break;
			}
			default:
				throw new Error(`Invalid Action (${action})`);
		}
	}
	@Method({ rateLimit: '6/s', serverRateLimit: '15/s', binary: [Bin.Bool] })
	undoRedo(isRedo: boolean) {
		validateBoolean(isRedo, 'isRedo');
		this.updateLastAction();
		undoRedo(this.client, isRedo);
	}
	@Method({ rateLimit: '10/s', serverRateLimit: '20/s',
		binary: [Bin.U32, Bin.U16, Bin.U32] })
	replaceEntity(entityId: number, type: number, flags: ServerFlags) {
		validateNumber(entityId, 'entityId');
		validateNumber(type, 'type');
		validateNumber(flags, 'flags');
		this.updateLastAction();
		replaceObject(this.client, entityId, type, flags);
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

		if (shouldEditTiles(this.client)) {
			changeTiles(this.client, x, y, 1, 1, type);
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
		} else if (this.client.pony.options && this.client.pony.options.gun) {
			inventoryStoreGunItem(this.client, inventoryItemPos);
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
	@Method({ promise: true, binary: [Bin.I8, Bin.I32, Bin.I32, Bin.U8Array] })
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
						this.serverServices.services.playerTrade.cancelTrade(this.client);
						break;
					}
					case 'confirm': {
						validateBoolean(data.value, 'data.value');
						if (data.value) {
							validateNumber(data.hash!, 'data.hash');
						}
						this.serverServices.services.playerTrade.confirmTrade(this.client, data.value, data.hash!);
						break;
					}
					case 'price': {
						validateNumber(data.value, 'data.value');
						this.serverServices.services.playerTrade.updateTradePrice(this.client, data.value);
						break;
					}
					case 'inventory': {
						validateObject(data.value, 'data.value');
						this.serverServices.services.playerTrade.updateTradePointers(this.client, data.value);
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
				this.serverServices.services.party.invite(this.client, target);
				break;
			case PlayerAction.RemoveFromParty:
				this.serverServices.services.party.remove(this.client, target);
				break;
			case PlayerAction.PromotePartyLeader:
				this.serverServices.services.party.promoteLeader(this.client, target);
				break;
			case PlayerAction.HidePlayer:
				if (this.client.frozen)
					return;

				const hideFor = toInt(param);
				if (hideFor === 0) {
					this.serverServices.services.hiding.requestHide(this.client, target, 0);
				} else {
					this.serverServices.services.hiding.requestHide(this.client, target, clamp(hideFor, MIN_HIDE_TIME, MAX_HIDE_TIME));
				}
				break;
			case PlayerAction.InviteToSupporterServers:
				this.serverServices.services.supporterInvites.requestInvite(this.client, target);
				break;
			case PlayerAction.AddFriend:
				this.serverServices.services.friends.add(this.client, target);
				break;
			case PlayerAction.RemoveFriend:
				this.serverServices.services.friends.remove(this.client, target);
				break;
				break;
			case PlayerAction.TransferMoney:
				validateNumber(param as number, 'param');
				this.serverServices.services.money.moneyTransferMoney(this.client, target, param as number);
				break;
			case PlayerAction.Trade:
				this.serverServices.services.playerTrade.requestTrade(this.client, target);
				break;
			default:
				throw new Error(`Invalid player action (${playerActionNames[action]}) [${action}]`);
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
						this.serverServices.services.freeze.freezeMove(this.client, target);
					} else {
						this.serverServices.services.freeze.unFreeze(this.client, target);
						this.logModAction(target, 'Unfreeze', reason);
					}
				} else {
					this.serverServices.services.freeze.freeze(this.client, target, param === 1);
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
		this.serverServices.services.notifications.acceptNotification(this.client, id);
	}
	@Method({ binary: [Bin.U16] })
	rejectNotification(id: number) {
		validateNumber(id, 'id');
		this.updateLastAction();
		this.serverServices.services.notifications.rejectNotification(this.client, id);
	}
	@Method({ binary: [[Bin.U32]] })
	getPonies(ids: number[]) {
		const party = this.client.party;

		const createPonyData = ({ client }: { client: IClient }): PonyData => {
			const pony = client.pony;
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
			const ponies = [...party.members, ...party.pending]
				.filter(c => includes(ids, c.client.pony.id))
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
							const entity = createAnEntity(
								type, 0, action.x, action.y, empty, mockPaletteManager, this.world
							);
							this.world.addEntity(entity, this.map);
							added.push({ name: entity.name!, entities: [entity] });
						}
					}
					break;
				case 'clone':
					let entity = createAnEntity(
						action.typeNumber, 0, action.x, action.y, empty, mockPaletteManager, this.world
					);
					Object.assign(entity, action.props);
					entity.id = 0;
					this.world.addEntity(entity, this.map);
					added.push({ name: entity.name!, entities: [entity] });
					break;
				case 'move':
					for (const { id, x, y, z } of action.entities) {
						const entity = this.world.getEntityById(id);

						if (entity && entity.type !== PONY_TYPE) {
							entity.x = x;
							entity.y = y;
							entity.z = z;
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
					const screen = action.screen;
					const existingEntities = added
						.filter(({ entities }) => entities.some(e => !!this.world.getEntityById(e.id)))
						.map(({ name, entities: [{ x, y, z, state }] }) => ({ name, x: screen ? toScreenX(x) : x, y: screen ? toScreenY(y) : y, z, state }));
					this.client.entityList(existingEntities, screen);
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
						this.serverServices.services.party.invite(this.client, e.client!);
					}

					break;
				}
				case 'state': {
					const entity = this.world.getEntityById(action.id);
					if (entity) {
						const right = hasFlag(entity.state, EntityState.FacingRight);
						entity.state = action.state;

						if (hasFlag(entity.state, EntityState.FacingRight) !== right) {
							if (entity.region) {
								entity.region.colliderDirty = true;
							}
						}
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
	changeTileRegion(startX: number, startY: number, numX: number, numY: number, type: TileType) {
		validateNumber(startX, 'startX');
		validateNumber(startY, 'startY');
		validateNumber(numX, 'numX');
		validateNumber(numY, 'numY');
		validateNumber(type, 'type');
		this.updateLastAction();
		changeTiles(this.client, startX, startY, numX, numY, type);
	}
	@Method({ rateLimit: debugRate || '5/s', serverRateLimit: debugRate || '10/s', binary: [Bin.U16, Bin.U16, Bin.Bool, Bin.U8] })
	setWall(x: number, y: number, isXAxis: boolean, type: WallType) {
		validateNumber(x, 'x');
		validateNumber(y, 'y');
		validateBoolean(isXAxis, 'isXAxis');
		validateNumber(type, 'type');
		this.updateLastAction();
		changeWall(this.client, x, y, isXAxis, type);
	}
	@Method({serverRateLimit: '1/s', binary: [], promise: true})
	async respawn() {
		if (this.client.dead && Date.now() - this.client.dead > RESPAWN_TIME) {
			this.client.health.set(100);
			this.client.dead = undefined;
			this.client.reporter.systemLog(`Respawned`);
			if (this.map.respawns.length) {
				if (this.client.party && this.client.party.pvp === PartyPVPState.Active) {
					const closest = [...this.map.respawns].sort((a,b) => distance(this.client.pony, a) > distance(this.client.pony, b) ? 1 : -1);
					for (const member of this.client.party.members) {
						if (!member.client.offline && !member.client.dead) {
							const invalids = closest.filter(e => distance(member.client.pony, e) < RESPAWN_DANGER);
							for (const invalid of invalids) {
								removeItem(closest, invalid);
							}
						}
					}
					if (!closest[0]) {
						closest[0] = sample(this.map.respawns)!;
					}
					Object.assign(this.client.pony, randomPoint(closest[0]));
				} else {
					Object.assign(this.client.pony, this.map.spawnArea);
				}
				this.world.addEntity(this.client.pony, this.client.map, true);
				this.client.lastX = this.client.pony.x;
				this.client.lastY = this.client.pony.y;
			} else if (this.client.map !== this.world.publicMaps.main) {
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
	setWalls(startX: number, startY: number, endX: number, endY: number, type: WallType) {
		validateNumber(startX, 'startX');
		validateNumber(startY, 'startY');
		validateNumber(endX, 'endX');
		validateNumber(endY, 'endY');
		validateNumber(type, 'type');
		this.updateLastAction();
		changeWalls(this.client, startX, startY, endX, endY, type);
	}
	@Method({ promise: true, binary: [Bin.I32] })
	async getEditorEntityData<T>(id: number): Promise<T | undefined> {
		if (this.client.mod <= 1)
			throw new Error('Unauthorized');
		const entity = this.world.getEntityById(id);
		return entity?.data as T;
	}
	@Method({ promise: true, binary: [Bin.I32, Bin.Obj] })
	async setEditorEntityData<T>(id: number, obj: T): Promise<T | undefined> {
		if (this.client.mod <= 1)
			throw new Error('Unauthorized');
		const entity = this.world.getEntityById(id);
		if (entity) {
			if (entitySerialization(entity, this.world, obj as any) && entity.options) {
				updateEntityOptions(entity, entity.options);
			}
		}
		return entity?.data as T;
	}
	@Method({ promise: true, binary: [Bin.Obj] })
	async acquireAdditionalInfo<T>(obj: QueryObject): Promise<T> {
		if (this.client.mod <= 1)
			throw new Error('Unauthorized');

		switch (obj.type) {
			case 'public-maps': return {
				maps: this.world.maps.filter(e => !e.instance).map(e => e.id)
			} as any;
		}
		return {} as any;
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
			saySystem(this.client, 'Player has been offline for too long!');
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
	private placeEntity(param: any) {
		this.updateLastAction();

		if (!areNumbers(param?.x, param?.y, param?.type))
			return this.client.reporter.danger('Invalid parameters in Action.PlaceEntity');

		placeObject(this.client, param.x, param.y, param.type, areNumbers(param.flags) ? param.flags : ServerFlags.None);
	}
	private removeEntity(entityId: any) {
		this.updateLastAction();

		if (!areNumbers(entityId))
			return this.client.reporter.danger('Invalid parameters in Action.RemoveEntity');

		removeObject(this.client, entityId);
	}
	private updateLastAction() {
		this.client.lastPacket = Date.now();
	}
}

function areNumbers(...values: any[]) {
	return values.every(Number.isFinite);
}

function validateNumber(value: number, fieldName: string, allowNull = false): value is number {
	if ((typeof value !== 'number' || isNaN(value) || !isFinite(value)) && !(allowNull && value === null)) {
		throw new Error(`Not a number (${fieldName})`);
	}
	return true;
}

function validateString(value: string | null, fieldName: string, allowNull?: true): value is (string | null);
function validateString(value: string | null, fieldName: string, allowNull?: false): value is string ;
function validateString(value: string | null, fieldName: string, allowNull = false): value is (string | null) {
	if (typeof value !== 'string' && !(allowNull && value === null)) {
		throw new Error(`Not a string (${fieldName})`);
	}
	return true;
}

function validateBoolean(value: boolean, fieldName: string): value is boolean  {
	if (typeof value !== 'boolean') {
		throw new Error(`Not a boolean (${fieldName})`);
	}
	return true;
}

function validateObject<T>(value: T, fieldName: string): value is T {
	if (typeof value !== 'object') {
		throw new Error(`Not an object (${fieldName})`);
	}
	return true;
}

if (DEVELOPMENT) {
	getMethods(ServerActions)
		.forEach(m => m.options.binary || console.error(`Missing binary encoding for ServerActions.${m.name}()`));
}
