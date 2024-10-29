import { IClient, IClientService, IgnorePlayer, ServerEntity, ServerMap } from '../serverInterfaces';

import { saySystem } from '../chat';
import { NotificationService } from './notification';
import { Action, NotificationFlags, UpdateFlags } from '../../common/interfaces/interfaces';
import { clearEffects, sit, teleportTo, updateEntityPlayerState } from '../playerUtils';
import { findClientByAccountId, World } from '../world';
import { cage2newtop, cage2new } from '../../common/entities';
import { pushUpdateEntityToClient, setEntityName } from '../entityUtils';
import { MINUTE, SECOND } from '../../common/constants';
import { distance, pushUniq, removeItem } from '../../common/utils';
import { getModInfo } from '../accountUtils';
import { HidingService } from './hiding';
import { HideRequest } from '../db';
import { isFacingRight } from '../../common/entities/entityUtils';
import { hasRole } from '../../common/accountUtils';
import { AudioSprite } from '../../generated/audioFiles';

interface FrozeState {
	id: string;
	name: string;
	map: {
		id: string;
		instance?: string;
	};
	x: number;
	y: number;
	frozenBy: {
		id: string,
		name: string,
		notificationID?: number;
	};
	entities?: ServerEntity[];
}

const enum MapStatus {
	ClientNotExist = 0,
	WrongMap,
	CorrectMap,
	MissingMap
}

const CAGE_ENTITIES: ((x: number, y: number) => ServerEntity)[] = [
	(x, y) => cage2newtop(x, y + 0.3),
	(x, y) => cage2new(x, y - 0.6),
];
const OFFSET = 0.25;
const AUTO_UNFREEZE_TIMEOUT = 10 * MINUTE;
const MOD_OFFLINE_UNFREEZE_TIMEOUT = 1 * MINUTE;
const TEMP_MESSAGE_TIMEOUT = 20 * SECOND;
const USER_APPEARED_ON_DIFFERENT_MAP = 'Frozen user %name has appeared on different map! Would you like to teleport to them?';
const USER_APPEARED_ON_THIS_MAP = 'Frozen user %name has appeared! Would you like to teleport to them?';
const UNABLE_TO_UNFREEZE = 'Unable to unfreeze because it was not frozen by you!';
const UNABLE_TO_MOVE = 'Unable to move because user was not frozen by you!';
const AUTO_UNFREEZE = 'Auto unfroze user %name due to being offline.';
const TARGET_NOT_FROZEN = 'Target is not frozen';
const ALREADY_FROZEN = 'Target is already frozen.';
const YOU_HAVE_BEEN_FROZEN = 'You\'ve been frozen by <b>%name</b>. Your controls have been limited!';
const ACTIVE_FREEZE = 'You have %number active freezes! Use command "/unfreezeall" to unfreeze all';
const CAGE_MESSAGE = `Encaged by %name`;
const TARGET_SHADOWED = 'Target is shadowed!';
const CLIENT_OFFLINE = 'Target is offline!';
const SWITCHING_MAP = 'Client is switching map!';
const VICTIM_UNHIDDEN = 'Victim has been unhidden';
const UNHIDE_FIRST = 'You have to unhide victim before you can execute this action!';
const MAX_DISTANCE = 15;


export class FreezeService implements IClientService {
	private frozenClients = new Map<string, FrozeState>();
	private possessors = new Map<string, string[]>();
	private timeouts = new Map<string, NodeJS.Timeout>();

	constructor(
		private notificationService: NotificationService,
		private hidingService: HidingService,
		private ignorePlayer: IgnorePlayer,
		private getWorld: () => World
	) { }

	clientConnectOrMapChange(client: IClient, connect = false) {
		const frozen = this.frozenClients.get(client.accountId);
		if (frozen) {
			const mapResult = this.validateMap(frozen, client);
			switch (mapResult) {
				case MapStatus.ClientNotExist:
				case MapStatus.MissingMap:
					return this._unfreeze(frozen, client);
				case MapStatus.WrongMap:
					return;
			}
			this.clearTimeout(client.accountId);
			this.freezeClient(client);
			const possessor = this.getClient(frozen.frozenBy.id);
			if (possessor) {
				const message = YOU_HAVE_BEEN_FROZEN.replace('%name', possessor.accountName);
				this.tempNotification(possessor, client, message);

				const differentMap = possessor.map !== client.map;
				const dis = distance(client.pony, possessor.pony) > MAX_DISTANCE;

				if (differentMap || dis) {
					const message = differentMap ? USER_APPEARED_ON_DIFFERENT_MAP : USER_APPEARED_ON_THIS_MAP;
					const removeNotification = (id: number) => {
						this.notificationService.removeNotification(possessor, id);
						frozen.frozenBy.notificationID = undefined;
					};
					if (frozen.frozenBy.notificationID) {
						removeNotification(frozen.frozenBy.notificationID);
					}
					frozen.frozenBy.notificationID = this.notificationService.addNotification(possessor, {
						id: 0,
						sender: client,
						sound: AudioSprite.EventNotificationPingAdminnotification,
						name: '',
						entityId: client.pony.id,
						message: `<div class="text-item"><b>${message.replace('%name', client.accountName)}</b></div><b>#NAME#</b>`,
						flags: NotificationFlags.Yes | NotificationFlags.No,
						accept : () => {
							const yOffset = 1;
							if (client.map !== possessor.map) {
								this.getWorld().switchToMap(possessor, client.map, client.pony.x, client.pony.y + yOffset);
							} else {
								teleportTo(possessor, client.pony.x, client.pony.y + yOffset);
							}
							if (frozen.frozenBy.notificationID) {
								removeNotification(frozen.frozenBy.notificationID);
							}
						},
						reject : () => {
							if (frozen.frozenBy.notificationID) {
								removeNotification(frozen.frozenBy.notificationID);
							}
						}
					});
				}
			}
			this.spawnCage(frozen, client.map, isFacingRight(client.pony));
		}
		if (connect) {
			const mod = this.possessors.get(client.accountId);
			if (mod) {
				this.clearTimeout(client.accountId);
				saySystem(client, ACTIVE_FREEZE.replace('%number', `${mod.length}`));
			}
		}
	}
	clientDisconnected(client: IClient) {
		const frozen = this.frozenClients.get(client.accountId);
		if (frozen) {
			this.deSpawnCage(frozen);
			this.setTimeout(client.accountId, () => {
				this._unfreeze(frozen);
				const possessor =  this.getClient(frozen.frozenBy.id);
				if (possessor) {
					saySystem(possessor, AUTO_UNFREEZE.replace('%name', frozen.name));
				}
				this.clearTimeout(client.accountId);
			});
			if (frozen.frozenBy.notificationID) {
				const possessor =  this.getClient(frozen.frozenBy.id);
				if (possessor) {
					this.notificationService.removeNotification(possessor, frozen.frozenBy.notificationID);
					frozen.frozenBy.notificationID = undefined;
				}
			}

		}
		const mod = this.possessors.has(client.accountId);
		if (mod) {
			this.setTimeout(client.accountId, () => {
				const clientsID = this.possessors.get(client.accountId);
				if (clientsID) {
					const ids = [...clientsID];
					for (const id of ids) {
						const f = this.frozenClients.get(id);
						if (f) {
							this._unfreeze(f);
						}
					}
				}
				this.clearTimeout(client.accountId);
				this.possessors.delete(client.accountId);
			}, MOD_OFFLINE_UNFREEZE_TIMEOUT);
		}
	}
	clientConnected(client: IClient) {
	 	this.clientConnectOrMapChange(client, true);
	}
	clientOnMapChange(client: IClient) {
		this.clientConnectOrMapChange(client, false);
	}
	async freeze(modClient: IClient, target: IClient, useModCords = false): Promise<boolean> {
		if (!modClient.mod)
			throw new Error('Missing permissions');

		if (target.frozen) {
			saySystem(modClient, ALREADY_FROZEN);
			return false;
		}
		if (target.isSwitchingMap) {
			saySystem(modClient, SWITCHING_MAP);
			return false;
		}
		if (target.shadowed) {
			saySystem(modClient, TARGET_SHADOWED);
			return false;
		}
		if (target.offline) {
			saySystem(modClient, CLIENT_OFFLINE);
			return false;
		}
		const frozen: FrozeState = {
			id: target.accountId,
			name: target.accountName,
			frozenBy: {
				id: modClient.accountId,
				name: modClient.accountName,
			},
			map: {
				id: target.map.id,
				instance: target.map.instance,
			},
			x: target.pony.x,
			y: target.pony.y,
		};
		const hiddenByMod = modClient.permaHides.has(target.accountId);
		if (hiddenByMod || this.hidingService.isHiddenInner(modClient.accountId, target.accountId)) {
			saySystem(modClient, UNHIDE_FIRST);
			return false;
		}

		const hideDB = target.permaHides.has(modClient.accountId) && await HideRequest.findOne({ source: target.account._id, target: modClient.accountId });
		const hideS = this.hidingService.isHiddenInner(target.accountId, modClient.accountId);
		if (hideDB) {
			await HideRequest.deleteOne({ source: target.account._id, _id: hideDB._id.toString() }).exec();
			target.permaHides.delete(modClient.accountId);
		}
		if (hideDB || hideS) {
			this.hidingService.unhide(target, modClient);
			if (!hideS && hideDB) {
				updateEntityPlayerState(modClient, target.pony);
				updateEntityPlayerState(target, modClient.pony);
			}
			saySystem(modClient, VICTIM_UNHIDDEN);
		}
		this.ignorePlayer(target, modClient, false);


		clearEffects(target);
		if (!useModCords) {
			this.spawnCage(frozen, target.map, isFacingRight(target.pony));
		}
		this.frozenClients.set(target.accountId, frozen);
		this.frozenClients.set(target.accountId, frozen);
		const clientsArray = this.possessors.get(modClient.accountId) || [];
		pushUniq(clientsArray, target.accountId);
		this.possessors.set(modClient.accountId, clientsArray);
		this.freezeClient(target);
		const message = YOU_HAVE_BEEN_FROZEN.replace('%name', modClient.accountName);
		this.tempNotification(modClient, target, message);
		this.pushModInfoUpdate(target);
		if (useModCords) {
			this.moveToMod(frozen, modClient, target);
		}
		return true;
	}
	freezeMove(modClient: IClient, target: IClient) {
		if (!modClient.mod)
			throw new Error('Missing permissions');

		if (!target.frozen) {
			saySystem(modClient, TARGET_NOT_FROZEN);
			return false;
		}
		if (target.isSwitchingMap) {
			saySystem(modClient, SWITCHING_MAP);
			return false;
		}
		if (target.shadowed) {
			saySystem(modClient, TARGET_SHADOWED);
			return false;
		}
		if (target.offline) {
			saySystem(modClient, CLIENT_OFFLINE);
			return false;
		}

		const frozen = this.frozenClients.get(target.accountId);
		if (!frozen)
			return false;

		if (frozen.frozenBy.id !== modClient.accountId) {
			saySystem(modClient, UNABLE_TO_MOVE);
			return false;
		}

		this.moveToMod(frozen, modClient, target);
		return true;
	}

	unFreeze(modClient: IClient, target: IClient): boolean {
		if (!modClient.mod) {
			throw new Error('Missing permissions');
		}
		const froze = this.frozenClients.get(target.accountId);
		if (!froze) {
			saySystem(modClient, TARGET_NOT_FROZEN);
			return false;
		}

		if (froze.frozenBy.id !== modClient.accountId && !hasRole(modClient.account, 'superadmin')) {
			saySystem(modClient, UNABLE_TO_UNFREEZE);
			return false;
		}
		this._unfreeze(froze, target);
		return true;
	}

	frozenBy(target: IClient) {
		const frozen = this.frozenClients.get(target.accountId);
		if (frozen) {
			const { id, name } = frozen.frozenBy;
			return { id, name };
		}
		return undefined;
	}
	unfreezeAll(modClient: IClient) {
		const clientsID = this.possessors.get(modClient.accountId);
		const len = clientsID ? clientsID.length : 0;
		if (clientsID) {
			const ids = [...clientsID];
			for (const id of ids) {
				const f = this.frozenClients.get(id);
				if (f) {
					this._unfreeze(f);
				}
			}
		}
		this.clearTimeout(modClient.accountId);
		this.possessors.delete(modClient.accountId);
		return len;
	}
	private moveToMod(frozen: FrozeState, modClient: IClient, target: IClient) {
		frozen.y = modClient.pony.y;
		frozen.x = modClient.pony.x;
		frozen.map.id = modClient.map.id;
		frozen.map.instance = modClient.map.instance;
		if (modClient.map === target.map) {
			teleportTo(target, modClient.pony.x, modClient.pony.y);
			this.spawnCage(frozen, target.map, isFacingRight(target.pony));
		} else {
			this.getWorld().switchToMap(target, modClient.map, modClient.pony.x, modClient.pony.y);
		}
	}

	private validateMap(frozen: FrozeState, clientFast?: IClient): MapStatus {
		const world = this.getWorld();
		const client = clientFast ? clientFast : world.activeClients.getClientByAccountId(frozen.id);
		if (!client)
			return MapStatus.ClientNotExist;

		const map = world.maps.find(map => map.id === frozen.map.id && map.instance === frozen.map.instance);
		if (map) {
			if (map !== client.map) {
				world.switchToMap(client, map, frozen.x, frozen.y);
				return MapStatus.WrongMap;
			} else {
				teleportTo(client, frozen.x, frozen.y);
				return MapStatus.CorrectMap;
			}
		}
		return MapStatus.MissingMap;
	}
	private freezeClient(client: IClient) {
		client.frozen = true;
		client.pony.vx = 0;
		client.pony.vy = 0;
		teleportTo(client, client.pony.x, client.pony.y);
		sit(client, {});
		client.actionParam(-1, Action.Freeze, true);
	}

	private spawnCage(frozeState: FrozeState, map: ServerMap, right: boolean) {
		const entities: ServerEntity[] = [];
		const world = this.getWorld();
		this.deSpawnCage(frozeState);
		let offset = right ? -OFFSET : OFFSET;
		for (let i = 0; i < CAGE_ENTITIES.length; i++) {
			let serverEntity: ServerEntity;
			if (i === 0) {
				serverEntity = setEntityName(CAGE_ENTITIES[i](offset + frozeState.x, frozeState.y), CAGE_MESSAGE.replace('%name', frozeState.frozenBy.name));
			} else {
				serverEntity = CAGE_ENTITIES[i](offset + frozeState.x, frozeState.y);
			}
			entities.push(world.addEntity(serverEntity, map));
		}

		frozeState.entities = entities;
	}
	private deSpawnCage(frozeState: FrozeState) {
		if (frozeState.entities) {
			const world = this.getWorld();
			for (const entity of frozeState.entities) {
				world.removeEntityFromSomeMap(entity);
			}
			frozeState.entities = undefined;
		}
	}
	private pushModInfoUpdate(client: IClient) {
		const world = this.getWorld();
		for (const c of world.activeClients.clients) {
			if (c.mod && c.selected === client.pony) {
				pushUpdateEntityToClient(c, { entity: client.pony, flags: UpdateFlags.Options, options: { modInfo: getModInfo(client, c, this) } });
			}
		}
	}

	private tempNotification(sender: IClient, target: IClient, message: string, time = TEMP_MESSAGE_TIMEOUT) {
		const id = this.notificationService.addNotification(target, {
			id: 0,
			sender,
			name: '',
			sound: AudioSprite.EventNotificationPingAdminnotification,
			entityId: sender.pony.id,
			message,
		});
		setTimeout(() => {
			this.notificationService.removeNotification(target, id);
		}, time);
	}

	private _unfreeze(frozen: FrozeState, clientFast?: IClient) {
		const client = clientFast ? clientFast : this.getClient(frozen.id);
		this.deSpawnCage(frozen);
		this.frozenClients.delete(frozen.id);
		if (client) {
			client.actionParam(-1, Action.Freeze, false);
			client.frozen = false;
			this.pushModInfoUpdate(client);
		}
		const clientsID = this.possessors.get(frozen.frozenBy.id);
		if (clientsID) {
			removeItem(clientsID, frozen.id);
			if (!clientsID.length) {
				this.possessors.delete(frozen.frozenBy.id);
			}
		}
	}
	private setTimeout(accountId: string, fun: () => void, timeout = AUTO_UNFREEZE_TIMEOUT) {
		this.clearTimeout(accountId);
		const n = setTimeout(fun, timeout);
		this.timeouts.set(accountId, n);
	}

	private clearTimeout(accountId: string) {
		const timeout = this.timeouts.get(accountId);
		if (timeout) {
			clearTimeout(timeout);
			this.timeouts.delete(accountId);
		}
	}
	private getClient(accountId: string) {
		return findClientByAccountId(this.getWorld(), accountId);
	}
}
