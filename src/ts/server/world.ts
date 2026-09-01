import { compact } from 'lodash';
import {
	TileType, WorldState, WorldStateFlags, LeaveReason, NotificationFlags, UpdateFlags, Action, counterNow, WallType, Rect, Entity,
	RoleState
} from '../common/interfaces/interfaces';
import { distance, clamp, randomPoint, includes, fromNow, attachDebugMethod, isNullUndefined } from '../common/utils';
import { HOUR_LENGTH, DAY_LENGTH } from '../common/timeUtils';
import {
	AFK_TIMEOUT, MAP_DISCARD_TIMEOUT, JOINS_PER_UPDATE, REMOVE_INTERVAL, REMOVE_TIMEOUT,
	MAP_SWITCHES_PER_UPDATE, MINUTE, SERVER_FPS, HOUR, HEALTH_DAMAGE_COOLDOWN, HEALTH_HEAL_TIMER,
	MAX_HEALTH, HEALTH_HEAL_RANDOM, AFK_DEAD_TIMEOUT, PONY_IN_WATER_HEIGHT,
	NEXT_WATER_DAMAGE
} from '../common/constants';
import {
	IClient, ServerEntity, Controller, GetSettings, ServerNotification, SocketStats,
	ServerMap, MapUsage, PartyPVPState
} from './serverInterfaces';
import { isTileLocked, getMapInfo, setTile, hasAnyClients, createMinimap, loadMap,
	setMapLimits, addLightToLightController, removeLightFromLightController } from './serverMap';
import { getModInfo } from './accountUtils';
import { AroundEntry, AccountParty, MapId, MapIdPublic } from '../common/interfaces/adminInterfaces';
import { fixPosition, updateEntity, pushRemoveEntityToClient, pushUpdateEntityToClient, pushUpdateEntity } from './entityUtils';
import { isBanned, isShadowed, supporterData } from '../common/admin/adminUtils';
import {
	createAndUpdateCharacterState, setEntityExpression,
	reloadFriends, updateEntityPlayerState, resetClientUpdates,
	isMutedOrShadowed, decreasesDrunk, applyDrunkExpression,
	bindMapUndoRedo, setDrunkAndState, removeMintAltEffect, addMintAltEffect, killPlayer
} from './playerUtils';
import {
	sparseRegionUpdate, addToRegion, removeFromRegion,
	unsubscribeFromOutOfRangeRegions,
	subscribeToRegionsInRange, unsubscribeFromAllRegions,
	commitRegionUpdates, updateRegion, updateRegions, setupTiming,
	clearTiming, resetEncodeUpdate
} from './regionUtils';
import { roundPosition,
	roundPositionXMidPixel, roundPositionYMidPixel } from '../common/positionUtils';
import { logger } from './logger';
import { updateCamera, centerCameraOn } from '../common/camera';
import { timingStart, timingEnd, timingUpdate } from './timing';
import { getEntityTypeName } from '../common/entities';
import { toFriendOnline, toFriendOffline } from './services/friends';
// import { Pool, createPool } from './pool';
import { isStaticCollision, fixCollision, updatePosition } from '../common/collision';
import { generateRegionCollider, generateRegionWalkableMap, getEntityCorrectedRegion, getRegionGlobal } from '../common/region';
import { getTile, updateTileIndices } from '../common/tileUtils';
import { removeEntityFromRegion, replaceEntityInRegion } from './serverRegion';
import { createIslandMap } from './maps/islandMap';
import { createHouseMap } from './maps/houseMap';
import { createStableMap } from './maps/stableMap';
import { createCopyMainMap } from './maps/copyMainMap';
import { createSaloonMap } from './maps/saloonMap';
import { updateWorldPerfStats } from './worldPerfStats';
import { createSewersMap } from './maps/sewersMap';
import { createBoatRentalsMap } from './maps/boatrentals';
import { createHouse2Map } from './maps/house2Map';
import { WallController } from './controllers/wallController';
import { correctedClientInventory } from './inventoryServerUtils';
import { lDeathDrowned, lDeathRadioActive, lShrunkInventory } from './localization/langMisc';
import { isFlying } from '../common/entities/entityUtils';
import { random } from '../lodash';
import { getWalkableState } from '../common/walkable';
import { AIcontroller } from './controllers/aiController';
import { ClientsMapper } from './serverUtils';
import { saySystem } from './chat';
import { lUpdateNotif1 } from '../common/localization/langCommon';
import { stringifyInventory } from '../common/inventory';
import { getWriterBuffer } from '../common/binary/binaryWriter';
import { ServerServices } from './services/clientServices';
import { IAccount } from '../common/interfaces/dbInterfaces';
import { ServerConfig, ServerLiveSettings } from '../common/interfaces/settingsInterfaces';
import { Season, Holiday, Weather } from '../common/interfaces/commonInterfaces';
import { getAndFixCharacterState, updatePonyFromState } from './characterUtils';
import { AudioSprite } from '../generated/audioFiles';
import { createJailMap } from './maps/jailMap';
import { createHouseInterior1 } from './maps/miscHouseInterior1';
import { createHouseInterior2 } from './maps/miscHouseInterior2';
import { createHouseInterior3 } from './maps/miscHouseInterior3';
import { createMotelRoom1Map } from './maps/motelRoom1Map';
import { createMotelRoom2Map } from './maps/motelRoom2Map';
import { createMotelRoom3Map } from './maps/motelRoom3Map';
import { createShelter1 } from './maps/shelter1';
import { CloudController, WeatherController } from './controllers';
import { BulletController } from './controllers/bulletController';
import { WeaponService } from './weaponService';

interface AddedEntity {
	name: string;
	entities: Entity[];
}

interface MapSwitch {
	map: ServerMap;
	x: number;
	y: number;
	client: IClient;
}

interface ReservedID {
	id: number;
	time: number;
}

const MAP_SOFT_LIMIT = 10000;


type MapDef = {
	[key in Exclude<MapIdPublic, ''>]: ServerMap;
};


export class World {
	season = Season.Summer;
	holiday = Holiday.None;
	maps: ServerMap[] = [];
	controllers: Controller[] = [];
	publicMaps: MapDef = {} as MapDef;
	options = {
		restoreTerrain: !DEVELOPMENT && !MAPDEV,
	};
	activeClients = new ClientsMapper();
	joinQueue = new ClientsMapper();
	disconnectSaving = new Map<string, Promise<any>>();
	mapSwitchQueue: MapSwitch[] = [];
	now = 0;
	start = 0;
	// mapPools = new Map<string, Pool<ServerMap>>();
	private maxId = 0 >>> 0;
	offlineClients = new ClientsMapper(true);
	baseTime = 0;
	aiController = new AIcontroller();
	bulletController = new BulletController(this);
	weaponService = new WeaponService(this);
	editorAdded = new Map<string, AddedEntity[]>();
	private entityById = new Map<number, ServerEntity>();
	private reservedIds = new Map<number, string>();
	private reservedIdsByKey = new Map<string, ReservedID>();
	constructor(
		public readonly server: ServerConfig,
		public readonly serverServices: ServerServices,
		private readonly getSettings: GetSettings,
		private readonly liveSettings: ServerLiveSettings,
		private readonly socketStats: SocketStats,
	) {
		// this.mapPools.set('island', createPool(10, () => createIslandMap(this, true), resetIslandMap));
		// this.mapPools.set('house', createPool(10, () => createHouseMap(this, true), resetHouseMap));

		this.controllers.push(this.bulletController);

		attachDebugMethod('world', this);

		this.serverServices.services.party.partyChanged.subscribe(client => {
			if (client.isConnected() && client.map.usage === MapUsage.Party) {
				if (
					client.party && client.party.leader === client && client.map.instance === client.accountId &&
					!this.maps.some(m => m.id === client.map.id && m.instance === client.party!.id)
				) {
					client.map.instance = client.party.id;
				} else {
					refreshMap(this, client);
				}
			}
		});
	}
	get featureFlags() {
		return this.server.flags;
	}
	// entities
	get time() {
		return this.baseTime + Date.now();
	}
	setTime(hour: number) {
		let newBaseTime = hour * HOUR_LENGTH - (Date.now() % DAY_LENGTH);

		while (newBaseTime < 0) {
			newBaseTime += DAY_LENGTH;
		}

		this.baseTime = newBaseTime;
		this.updateWorldState();
	}
	setTile(map: ServerMap, x: number, y: number, type: TileType) {
		if (!BETA && map.tilesLocked)
			return;

		if (x >= 0 && y >= 0 && x < map.width && y < map.height && !isTileLocked(map, x, y) && type !== getTile(map, x, y)) {
			setTile(map, x, y, type);
		}
	}
	toggleWall(map: ServerMap, x: number, y: number, xAxis: boolean, type: WallType) {
		const wallController = map.controllers.find(c => c instanceof WallController) as WallController | undefined;
		if (!wallController) return false;
		wallController.toggleWall(x, y, xAxis, type);
		return true;
	}
	removeWalls(map: ServerMap) {
		const wallController = map.controllers.find(c => c instanceof WallController) as WallController | undefined;
		if (!wallController) return false;
		wallController.removeWalls();
		return true;
	}
	getState(): WorldState {
		return {
			time: this.time,
			season: this.season,
			holiday: this.holiday,
			flags: this.getSettings().filterSwears ? WorldStateFlags.Safe : WorldStateFlags.None,
			featureFlags: this.featureFlags,
		};
	}
	setSeason(season: Season, holiday: Holiday) {
		this.season = season;
		this.holiday = holiday;
		this.updateWorldState();
		for (let i = 0; i < this.maps.length; i++) {
			const map = this.maps[i];
			if (map.updateMap) {
				map.updateMap(this, map, season, holiday);
			}
			map.minimap = map.minimap.reGen(
				map.minimap.details.enforcePoint?.x, map.minimap.details.enforcePoint?.y, holiday
			);
		}
	}
	private updateWorldState(instant = false) {
		const state = this.getState();

		for (const client of this.activeClients.clients) {
			client.worldState(state, instant);
		}
	}
	getEntityById(id: number) {
		return this.entityById.get(id);
	}
	getNewEntityId() {
		do {
			this.maxId = (this.maxId + 1) >>> 0;
		} while (this.maxId === 0 || this.entityById.has(this.maxId) || this.reservedIds.has(this.maxId));

		return this.maxId;
	}
	addEntity(entity: ServerEntity, map: ServerMap, deadClient = false) {
		if (DEVELOPMENT) {
			if (entity.update) {
				console.error('Entity update() method is only for client-side use');
			}

			if (entity.id && this.entityById.has(entity.id) && !deadClient) {
				console.error(`Entity already added to the world ${getEntityTypeName(entity.type)} [${entity.id}]`);
			}
		}

		entity.id = entity.id || this.getNewEntityId();
		entity.timestamp = this.now / 1000;
		this.entityById.set(entity.id, entity);
		roundPosition(entity);
		const [x, y] = getEntityCorrectedRegion(entity);
		const region = getRegionGlobal(map, x, y) || getRegionGlobal(map, entity.x, entity.y);
		if (region) {
			addToRegion(entity, region, map);
			addLightToLightController(map, entity);
		}
		return entity;
	}
	removeEntity(entity: ServerEntity, map: ServerMap) {
		let removed = false;

		if (entity.region) {
			removed = removeFromRegion(entity, entity.region, map);
		}

		if (entity.despawnTimeout) {
			clearTimeout(entity.despawnTimeout);
			entity.despawnTimeout = undefined;
		}

		this.entityById.delete(entity.id);
		removeLightFromLightController(map, entity);
		return removed;
	}
	replaceEntity(oldEntity: ServerEntity, newEntity: ServerEntity, map: ServerMap) {
		removeLightFromLightController(map, oldEntity);
		const region = oldEntity.region || getRegionGlobal(map, oldEntity.x, oldEntity.y);
		replaceEntityInRegion(region, oldEntity, newEntity, map);
		addLightToLightController(map, oldEntity);

		pushUpdateEntity({
			entity: oldEntity,
			flags:  UpdateFlags.Type | UpdateFlags.State
		});
		updateRegion(oldEntity, map);
	}
	removeEntityFromSomeMap(entity: ServerEntity) {
		const map = this.maps.find(m => m.__regions.some(r => includes(r.entities, entity)));

		if (map) {
			this.removeEntity(entity, map);
		} else {
			DEVELOPMENT && logger.error(`Missing map for entity`);
		}
	}
	// map
	getMainMap() {
		return this.maps[0];
	}
	getPublicMap(mapType:MapIdPublic) {
		return this.publicMaps[mapType];
	}
	setWeather(weather: Weather, lock = false) {
		this.maps.forEach(map => {
			const cloudControllers = map.controllers.filter(c => c instanceof CloudController) as CloudController[];
			cloudControllers.forEach(cloudController => {
				switch (weather) {
					case Weather.Rain:
					case Weather.RadStorm:
						cloudController.setClouds(0);
						break;
					default:
						cloudController.setClouds(5);
						break;
				}
			});
			Object.assign(map.state, { weather });
			map.__regions.forEach(region => {
				region.subClients.forEach(client => {
					client.mapUpdate(map.state);
				});
			});
		});
		const weatherController = this.controllers.find(c => c instanceof WeatherController) as WeatherController;
		if (weatherController) {
			if (lock) {
				weatherController.suspend();
			} else {
				weatherController.resume();
			}
		}
	}
	switchToMap(client: IClient, map: ServerMap, x: number, y: number) {
		if (client.map === map) {
			DEVELOPMENT && logger.error(`Switching to the same map`);
			return;
		}

		if (this.mapSwitchQueue.some(x => x.client === client)) {
			DEVELOPMENT && logger.error(`Already in map switch queue`);
			return;
		}

		this.mapSwitchQueue.push({ client, map, x, y });
		client.isSwitchingMap = true;
		client.mapUndo = undefined;
		client.pony.vx = 0;
		client.pony.vy = 0;
		updateEntity(client.pony, false);
		client.mapSwitching();
	}
	actualSwitchToMap(client: IClient, map: ServerMap, x: number, y: number) {
		unsubscribeFromAllRegions(client, false);

		if (client.pony.region) {
			removeFromRegion(client.pony, client.pony.region, client.map);
		}

		x = clamp(x, 0, map.width);
		y = clamp(y, 0, map.height);

		resetClientUpdates(client);

		client.mapState(getMapInfo(map), map.state);
		client.map.clientCount--;
		client.map = map;
		client.map.clientCount++;
		client.pony.x = x;
		client.pony.y = y;
		client.safeX = x;
		client.safeY = y;
		client.lastTime = 0;
		client.lastMapSwitch = Date.now();
		client.loading = true;
		client.lastCameraX = 0;
		client.lastCameraY = 0;
		client.lastCameraW = 0;
		client.lastCameraH = 0;
		client.isSwitchingMap = false;
		bindMapUndoRedo(client, map, !!this.server.flags.editor);

		addToRegion(client.pony, getRegionGlobal(map, x, y), map);
		fixPosition(client.pony, map, x, y, true, true);
		this.serverServices.clientOnMapChange(client);
		client.reporter.systemLog(`Switched map to [${client.map.id}]`);
	}
	// main
	initialize(now: number) {
		this.start = now;
		this.now = now;
		const nowSeconds = now / 1000;

		for (const controller of this.controllers) {
			controller.initialize(nowSeconds);
		}

		for (const map of this.maps) {
			for (const controller of map.controllers) {
				controller.initialize(nowSeconds);
			}
		}
	}
	update(delta: number, now: number) {
		const statsStart = counterNow();
		let movingEntities = 0;
		let regionsCount = 0;
		let mapsCount = 0;
		let controllersCount = 0;

		const started = Date.now();

		timingUpdate();

		timingStart('world.update()');

		resetEncodeUpdate();

		this.now = now;

		const nowSeconds = now / 1000;
		const deltaSeconds = delta / 1000;

		timingStart('update tiles and colliders');
		for (const map of this.maps) {
			if (!map.dontUpdateTilesAndColliders) {
				for (const region of map.__regions) {
					if (region.tilesDirty) {
						updateTileIndices(region, map);
					}
					if (region.colliderDirty) {
						generateRegionCollider(region, map);
					}
					if (region.walkableMapDirty) {
						generateRegionWalkableMap(region, map);
					}
				}
			}
		}
		timingEnd();

		timingStart('update positions');
		for (const map of this.maps) {
			++mapsCount;
			for (const region of map.__regions) {
				++regionsCount;

				// TODO: update only moving entities, separate list of movingEntities
				for (const entity of region.movables) {
					// TODO: make sure timestamp is initialized if entity is moving
					const delta = nowSeconds - entity.timestamp;

					if (delta > 0) {
						if (entity.vx !== 0 || entity.vy !== 0) {
							++movingEntities;
							updatePosition(entity, delta, map);
						}

						entity.timestamp = nowSeconds;
					}
				}
			}
		}
		timingEnd();

		timingStart('updateCamera + updateSubscriptions');
		for (const client of this.activeClients.clients) {
			if (updateClientCamera(client)) {
				unsubscribeFromOutOfRangeRegions(client);
				subscribeToRegionsInRange(client);
			}
		}
		timingEnd();

		timingStart('update controllers');
		for (const controller of this.controllers) {
			controller.update(deltaSeconds, nowSeconds);
		}

		for (const map of this.maps) {
			for (const controller of map.controllers) {
				++controllersCount;
				controller.update(deltaSeconds, nowSeconds);
			}
		}
		timingEnd();

		timingStart('actualSwitchToMap');
		for (let i = 0; i < MAP_SWITCHES_PER_UPDATE && this.mapSwitchQueue.length; i++) {
			const { client, map, x, y } = this.mapSwitchQueue.shift()!;
			this.actualSwitchToMap(client, map, x, y);
		}
		timingEnd();

		timingStart('updateRegions');
		updateRegions(this.maps); // NOTE: creates transfers
		timingEnd();

		timingStart('timeoutEntityExpression + inTheAirDelay');
		for (const client of this.activeClients.clients) {
			// timeout expressions
			if (client.pony.exprTimeout && client.pony.exprTimeout < now) {
				setEntityExpression(client.pony, undefined); // NOTE: creates updates
				applyDrunkExpression(client);
			}

			// count down in-the-air delay
			if (client.pony.inTheAirDelay !== undefined && client.pony.inTheAirDelay > 0) {
				client.pony.inTheAirDelay -= deltaSeconds;
			}

			if (client.drunkTimeout !== undefined && client.drunkTimeout  <= 0) {
				decreasesDrunk(client);
			} else if (client.drunkTimeout !== undefined) {
				client.drunkTimeout--;
			}
			if (client.mintAlsTimeout !== undefined && client.mintAlsTimeout <= 0) {
				removeMintAltEffect(client);
			} else if (client.mintAlsTimeout !== undefined) {
				client.mintAlsTimeout--;
			}

			if (!client.dead) {
				const h = client.health.current;
				if ((client.map === this.publicMaps.cave || client.map === this.publicMaps.sewers) && client.lastWaterDamage < now) {
					const tile = getTile(client.map, client.pony.x, client.pony.y);
					const inWater = tile === TileType.SewerWater || tile === TileType.SwampWater;
					const inRadioActive = tile === TileType.SwampWater;
					const inWalkable = getWalkableState(client.pony.x, client.pony.y, client.map, PONY_IN_WATER_HEIGHT);
					if (inWater && !inWalkable && !isFlying(client.pony)) {
						client.lastWaterDamage = now + NEXT_WATER_DAMAGE;
						const newHealth = h - 1;
						if (newHealth <= 0) {
							killPlayer(client, inRadioActive ? lDeathRadioActive : lDeathDrowned);
						} else {
							client.health.set(newHealth);
						}
					}
				}
				if (h < MAX_HEALTH && ((now - client.health.lastTakenDamage) > HEALTH_DAMAGE_COOLDOWN) && ((now - client.health.lastUpdate) > HEALTH_HEAL_TIMER)) {
					client.health.set(h + random(HEALTH_HEAL_RANDOM[0], HEALTH_HEAL_RANDOM[1]));
				}

			}
		}
		timingEnd();

		// const { totalUpdates, reusedUpdates } = this.updatesStats();

		timingStart(`commitRegionUpdates`); // [${totalUpdates} / ${reusedUpdates}]`);
		for (const map of this.maps) {
			commitRegionUpdates(map.__regions);
		}
		timingEnd();

		let clientsWithAdds = 0;
		let clientsWithUpdates = 0;
		let clientsWithSays = 0;
		let totalSays = 0;

		timingStart(`send updates`);
		for (const client of this.activeClients.clients) {
			const { updateQueue, regionUpdates, saysQueue, unsubscribes, subscribes } = client;
			const updateBuffer = updateQueue.offset ? getWriterBuffer(updateQueue) : null;
			const total = updateQueue.offset + regionUpdates.length + saysQueue.length + unsubscribes.length + subscribes.length;

			if (total !== 0) {
				if (updateQueue.offset > 0)
					clientsWithAdds++;
				if (regionUpdates.length > 0)
					clientsWithUpdates++;
				if (saysQueue.length > 0)
					clientsWithSays++;
				totalSays += saysQueue.length;

				setupTiming(client);
				client.update(unsubscribes, subscribes, updateBuffer, regionUpdates, saysQueue);
				clearTiming(client);

				resetClientUpdates(client);
			}
		}
		timingEnd();

		timingStart('joinQueuedClients');
		if (Date.now() < (started + (1000 / SERVER_FPS))) {
			for (let i = 0; i < JOINS_PER_UPDATE && this.joinQueue.clients.length > 0; i++) {
				this.joinClientToWorld(this.joinQueue.shift()!); // NOTE: creates adds
			}
		}
		timingEnd();

		timingStart(`cleanupOfflineClients`);
		this.cleanupOfflineClients(now);
		timingEnd();

		timingEnd();

		const { sent, received, sentPackets, receivedPackets } = this.socketStats.stats();
		updateWorldPerfStats(statsStart, this.activeClients.clients.length, movingEntities, regionsCount, mapsCount, this.joinQueue.clients.length,
			controllersCount, clientsWithAdds, clientsWithUpdates, clientsWithSays, totalSays,
			sent, received, sentPackets, receivedPackets);
	}
	sparseUpdate(now: number) {
		timingStart('world.sparseUpdate()');

		timingStart('sparse update controllers');
		for (const controller of this.controllers) {
			if (controller.sparseUpdate !== undefined) {
				controller.sparseUpdate();
			}
		}

		for (const map of this.maps) {
			for (const controller of map.controllers) {
				if (controller.sparseUpdate !== undefined) {
					controller.sparseUpdate();
				}
			}
		}
		timingEnd();

		timingStart('sparseRegionUpdate');
		for (const map of this.maps) {
			for (const region of map.__regions) {
				sparseRegionUpdate(map, region, this.options);
			}
		}
		timingEnd();

		timingStart('kick afk clients');
		for (const client of this.activeClients.clients) {
			if (client.dead && now - client.dead > AFK_DEAD_TIMEOUT) {
				client.map.clientCount--;
				client.map = this.publicMaps.main;
				client.map.clientCount++;
				this.resetToSpawn(client);
				this.kick(client, 'afk on death screen');
			} else 	if (
				(now - client.lastPacket) > this.getClientAfkTimeout(client) &&
				client.mod < RoleState.Op) {
				this.kick(client, 'afk');
			}
		}
		timingEnd();

		timingStart('send queue status (join)');
		for (let i = 0; i < this.joinQueue.clients.length; i++) {
			this.joinQueue.clients[i].queue(i + 1);
		}
		timingEnd();

		timingStart('send queue status (map)');
		for (let i = 0; i < this.mapSwitchQueue.length; i++) {
			this.mapSwitchQueue[i].client.queue(i + 1);
		}
		timingEnd();

		timingStart('cleanup unused maps');
		const discardTimeout = this.maps.length > MAP_SOFT_LIMIT ? 5 * MINUTE : MAP_DISCARD_TIMEOUT;
		const mapDiscardThreshold = now - discardTimeout;

		for (const map of this.maps) {
			if (map.instance && (hasAnyClients(map) || this.mapSwitchQueue.some(q => q.map === map))) {
				map.lastUsed = now;
			}
		}

		for (let i = this.maps.length - 1; i > 0; i--) {
			const map = this.maps[i];

			if (map.instance && map.lastUsed < mapDiscardThreshold) {
				this.maps.splice(i, 1);
				// const pool = this.mapPools.get(map.id);

				// if (pool && pool.dispose(map)) {
				// 	for (const region of map.regions) {
				// 		resetRegionUpdates(region);
				// 	}
				// } else {
				for (const region of map.__regions) {
					for (const entity of region.entities) {
						clearTimeout(entity.despawnTimeout);
						this.entityById.delete(entity.id);
					}
				}
				// }
			}
		}
		timingEnd();

		timingStart('cleanup reserved ids');
		const threshold = Date.now() - 5 * MINUTE;

		for (const key of Array.from(this.reservedIdsByKey.keys())) { // TODO: avoid doing this to save gc
			const { id, time } = this.reservedIdsByKey.get(key)!;

			if (time < threshold) {
				this.reservedIdsByKey.delete(key);
				this.reservedIds.delete(id);
			}
		}
		timingEnd();

		timingStart('cleanup parties');
		this.serverServices.services.party.cleanupParties();
		timingEnd();

		timingEnd();
	}
	updatesStats() {
		timingStart('updatesStats()');

		let totalUpdates = 0, reusedUpdates = 0;

		for (const map of this.maps) {
			for (const region of map.__regions) {
				totalUpdates += region.entityUpdates.length;
				reusedUpdates += region.reusedUpdates;
			}
		}

		timingEnd();

		return { totalUpdates, reusedUpdates };
	}
	private getClientAfkTimeout(client: IClient) {
		if (client.supporter !== undefined) {
			return AFK_TIMEOUT[client.supporter] || AFK_TIMEOUT.default;
		}
		return AFK_TIMEOUT.default;
	}
	// clients
	private lastOfflineCleanup = 0;
	private cleanupOfflineClients(now: number) {
		if ((now - this.lastOfflineCleanup) > REMOVE_INTERVAL) {

			this.lastOfflineCleanup = now;
			const removeFrom = now - REMOVE_TIMEOUT;
			const removes: IClient[] = [];
			for (let i = 0; i < this.offlineClients.clients.length; i++) {
				const c = this.offlineClients.clients[i];
				if (c.offline && !c.party && c.offlineAt && c.offlineAt.getTime() < removeFrom) {
					removes.push(c);
				}
			}
			for (let i = 0; i < removes.length; i++) {
				this.offlineClients.removeClient(removes[i]);
				for (let j = 0; j < this.activeClients.clients.length; j++) {
					const client = this.activeClients.clients[j];
					const id = removes[i].pony.id;
					if (client.selected && client.selected.id === id && !this.activeClients.getClientByPonyId(id)) {
						client.selected = undefined;
						client.updateSelection(id, 0);
					}
				}
			}
		}
	}
	joinClientToQueue(client: IClient) {
		if (this.liveSettings.shutdown) {
			client.leaveReason = 'shutdown';
			client.disconnect(false, true);
			return;
		}
		const tokenId = client.tokenId;
		const accountId = client.accountId;

		const clientsToKick = [
			this.activeClients.getClientByTokenId(tokenId!), this.activeClients.getClientByAccountId(accountId),
			this.joinQueue.getClientByTokenId(tokenId!), this.joinQueue.getClientByAccountId(accountId)
		];

		for (const client of clientsToKick) {
			if (client) {
				const reason = client.tokenId === tokenId ? 'kicked [joining again]' : 'kicked [alone on ip]';
				this.kick(client, reason, LeaveReason.None, true);
			}
		}

		// TODO: wait for all clients to be kicked before adding to the queue
		//       another queue before joinQueue
		this.joinQueue.pushClient(client);
	}
	joinClientToWorld(client: IClient) {
		if (this.disconnectSaving.has(client.accountId)) {
			this.joinQueue.pushClient(client);
			return;
		}

		timingStart('joinClientToWorld()');

		const key = this.getReserveKey(client);
		const reserved = this.reservedIdsByKey.get(key);

		if (reserved) {
			client.pony.id = reserved.id;
			this.reservedIdsByKey.delete(key);
			this.reservedIds.delete(reserved.id);
		} else {
			client.pony.id = this.getNewEntityId();
		}

		// TODO: Fully move previous state update here?
		const state = getAndFixCharacterState(this.server, client.character, client.account, this);
		updatePonyFromState(client.pony, state);
		client.characterState = state;

		client.myEntity(client.pony.id, client.characterName, client.character.info!, client.characterId, client.pony.__crc || 0);

		this.activeClients.pushClient(client);
		const connected = this.serverServices.clientConnected(client);

		let map = findOrCreateMapForClient(this, (client.characterState.map as MapId) || 'main', client);
		if (!map) {
			map = this.getMainMap();
			const { x, y } = randomPoint(map.spawnArea);
			client.pony.x = x;
			client.pony.y = y;
		}

		bindMapUndoRedo(client, map, !!this.server.flags.editor);

		if (isStaticCollision(client.pony, map)) {
			if (!fixCollision(client.pony, map)) {
				const { x, y } = randomPoint(map.spawnArea);
				client.pony.x = x;
				client.pony.y = y;
			}
		}

		client.pony.x = roundPositionXMidPixel(client.pony.x);
		client.pony.y = roundPositionYMidPixel(client.pony.y);
		client.map.clientCount--;
		client.map = map;
		client.map.clientCount++;
		centerCameraOn(client.camera, client.pony);

		client.worldState(this.getState(), true);
		client.mapState(getMapInfo(client.map), client.map.state);

		client.actionParam(-1, Action.MoneyUpdate, client.money.get());
		if (client.pony.holdData) {
			client.actionParam(-1, Action.HoldUpdate, client.pony.holdData);
		}
		if (client.pony.gunData) {
			client.actionParam(-1, Action.GunHoldUpdate, client.pony.gunData);
		}

		if (this.getSettings().verboseLogging) {
			client.reporter.systemLog(`Join inventory: ${stringifyInventory(client.inventory.get())}`);
		}

		if (BETA) {
			timingStart('minimap');
			client.mapTest(client.map.width, client.map.height, createMinimap(this, client.map));
			timingEnd();
		}

		updateCamera(client.camera, client.pony, map);
		const options = client.pony.options || {};
		const drunkLevel = options.drunk || 0;
		const mintAls = options.mintAls || 0;
		if (drunkLevel) {
			setDrunkAndState(client, drunkLevel);
		}
		if (mintAls) {
			addMintAltEffect(client);
		}

		this.addEntity(client.pony, client.map);

		const visibleOnlineFriends: IClient[] = [];

		for (const c of this.activeClients.clients) {
			if (c.selected && c.selected.client && c.selected.client.accountId === client.accountId) {
				c.updateSelection(c.selected.id, client.pony.id);
			}

			if (client.friends.has(c.accountId)) {
				if (!c.accountSettings.hidden && !c.shadowed) {
					visibleOnlineFriends.push(c);
				}

				if (!client.accountSettings.hidden) {
					c.updateFriends([toFriendOnline(client)], false);
				}

				if (!c.friends.has(client.accountId)) {
					reloadFriends(c).catch(e => logger.error(e));
				}
			} else if (c.friends.has(client.accountId)) {
				reloadFriends(c).catch(e => logger.error(e));
			}
		}

		if (visibleOnlineFriends.length) {
			client.updateFriends(visibleOnlineFriends.map(toFriendOnline), false);
		}

		if (this.liveSettings.updating) {
			this.serverServices.services.notifications.addNotification(client, updateNotification(client));
		}

		// TEMP: duplicate pony bug
		// Should be fixed?
		if (client.map.instance) {
			for (const region of client.map.__regions) {
				for (const entity of region.entities) {
					if (entity.client !== undefined && entity !== client.pony && entity.client.accountId === client.accountId) {
						const sameClients = this.activeClients.clients.filter(c => c.accountId === client.accountId).length;

						client.reporter.systemLog(`Client pony already on map ` +
							`(old: ${entity.id}, new: ${client.pony.id}, sameClients: ${sameClients})`);
					}
				}
			}
		}
		connected.then(() => {
			if (client.offline) return;
			correctedClientInventory(client);
			if (client.inventory.get().items.length > client.inventory.size()) {
				const id = this.serverServices.services.notifications.addNotification(client, {
					id: 0,
					sender: client,
					sound: AudioSprite.EventNotificationPingAdminnotification,
					name: '',
					entityId: client.pony.id,
					message: client.localization.get(lShrunkInventory),
					flags: NotificationFlags.Accept,
					accept : () => {
						this.serverServices.services.notifications.removeNotification(client, id);
					},
				});
			}
			client.inventory.sync();
		});


		timingEnd();
	}
	getClientByEntityId(entityId: number) {
		if (entityId === 0) {
			return undefined;
		} else {
			return this.activeClients.getClientByPonyId(entityId) || this.offlineClients.getClientByPonyId(entityId);
		}
	}
	private removeEntityFromAnyMap(entity: ServerEntity) {
		for (const map of this.maps) {
			for (const region of map.__regions) {
				const index = region.entities.indexOf(entity);

				if (index !== - 1) {
					removeEntityFromRegion(region, entity, map);
					return map;
				}
			}
		}

		return undefined;
	}
	leaveClient(client: IClient) {
		const friends = findAllOnlineFriends(this, client);

		if (this.getSettings().verboseLogging) {
			client.reporter.systemLog(`Leave inventory: ${stringifyInventory(client.inventory.get())}`);
		}

		if (!client.accountSettings.hidden) {
			for (const friend of friends) {
				friend.updateFriends([toFriendOffline(client, !!client.mod)], false);
			}
		}

		const hasBeenInGame = client.pony.id !== 0;
		if (hasBeenInGame) {
			this.reservedIds.set(client.pony.id, client.accountId);
			this.reservedIdsByKey.set(this.getReserveKey(client), { id: client.pony.id, time: Date.now() });
		}

		if (!this.removeEntity(client.pony, client.map)) {
			const map = this.removeEntityFromAnyMap(client.pony);
			const expected = client.map && client.map.id;
			const expectedInstance = `${client.map && client.map.instance || 'None'}`;
			const actual = map && map.id || 'None';
			const actualInstance = map && map.id || 'None';

			client.reporter.systemLog(`Removing from any map (expected: ${expected} [${expectedInstance}], actual: ${actual} [${actualInstance}])`);
		}

		unsubscribeFromAllRegions(client, true);
		this.joinQueue.removeClient(client);
		this.activeClients.removeClient(client);
		const existing = this.offlineClients.getClientByCharacterId(client.accountId, client.characterId);
		if (existing) {
			this.offlineClients.removeClient(existing);
		}
		if (hasBeenInGame) {
			this.offlineClients.pushClient(client);
		}

		const index = this.mapSwitchQueue.findIndex(x => x.client === client);

		if (index !== -1) {
			this.mapSwitchQueue.splice(index, 1);
		}
	}

	getReserveKey(client: IClient) {
		return `${client.accountId}:${client.characterId}`;
	}
	notifyHidden(by: string, who: string) {
		const byClient = findClientByAccountId(this, by);
		const whoClient = findClientByAccountId(this, who);

		if (byClient && whoClient) {
			updateEntityPlayerState(byClient, whoClient.pony);
			updateEntityPlayerState(whoClient, byClient.pony);
		}
	}
	resetToSpawn(client: IClient) {
		Object.assign(client.pony, randomPoint(client.map.spawnArea));
	}
	kick(client: IClient | undefined, leaveReason = 'kicked', reason = LeaveReason.None, force = false, reasonString?: string) {
		if (client) {
			if (!this.joinQueue.has(client)) {
				client.actionParam(-1, Action.KickReason, undefined, reasonString);
			}
			this.joinQueue.removeClient(client);
			this.serverServices.services.notifications.rejectAll(client);
			this.leaveClient(client);
			client.leaveReason = leaveReason;
			client.left(reason);

			if (force) {
				client.disconnect(true);
			} else {
				setTimeout(() => {
					if (client.isConnected()) {
						client.disconnect(true);
					}
				}, 200);
			}
		}

		return !!client;
	}
	kickAll() {
		for (const client of [...this.activeClients.clients]) {
			this.kick(client, 'kickAll');
		}
		for (const client of [...this.joinQueue.clients]) {
			client.disconnect();
			this.joinQueue.removeClient(client);
		}
	}
	kickByAccount(accountId: string, reason?: string) {
		const action = reason ? LeaveReason.Custom : undefined;
		return this.kick(findClientByAccountId(this, accountId), 'kickByAccount', action, undefined, reason);
	}
	kickByCharacter(characterId: string, reason?: string) {
		const action = reason ? LeaveReason.Custom : undefined;
		return this.kick(findClientByCharacterId(this, characterId), 'kickByCharacter', action, undefined, reason);
	}
	accountUpdated(account: IAccount) {
		const accountId = account._id.toString();
		const clients = [findClientByAccountId(this, accountId), this.offlineClients.getClientByAccountId(accountId)];
		for (const client of clients) {
			if (client) {
				this.updateClientAccount(client, account);
				for (const c of this.activeClients.clients) {
					if (c.mod && c.selected === client.pony) {
						pushUpdateEntityToClient(c, { entity: client.pony, flags: UpdateFlags.Options, options: { modInfo: getModInfo(client, c, this.serverServices.services.freeze) } });
					}
				}
			}
		}
	}
	private updateClientAccount(client: IClient, newAccount: IAccount) {
		const oldAccount = client.account;
		client.account = newAccount;

		if (oldAccount.ban !== newAccount.ban && isBanned(newAccount)) {
			sendAcl(client);
			this.kick(client, 'kick (ban)');
			return;
		}

		if (oldAccount.shadow !== newAccount.shadow) {
			if (isShadowed(newAccount)) {
				this.shadow(client);
			} else if (isShadowed(oldAccount)) {
				sendAcl(client);
				this.kick(client, 'kick (unshadow)');
				return;
			}
		}

		const shouldSendAcl = oldAccount.mute !== newAccount.mute
			|| oldAccount.ban !== newAccount.ban
			|| oldAccount.shadow !== newAccount.shadow;

		const money = client.account && client.account.state && client.account.state.caps ? client.account.state.caps : 0;
		client.actionParam(-1, Action.MoneyUpdate, money);
		const sup = supporterData(newAccount);
		if (client.account && sup !== client.supporter) {
			const prev = client.supporter;
			client.supporter = sup;
			if (isNullUndefined(prev)) {
				saySystem(client, `Supporter has been given to your account. Level ${sup}`);
			} else if (isNullUndefined(sup)) {
				saySystem(client, `Supporter has been removed from your account`);
			} else if (prev > sup) {
				saySystem(client, `Your supporter has been lowered from tier ${prev} to tier ${sup}`);
			} else if (prev < sup) {
				saySystem(client, `Your supporter has been increased from tier ${prev} to tier ${sup}`);
			}
			if (client.party && client.party.pvp !== PartyPVPState.None && (client.supporter ?? -0xF) < 3) {
				this.serverServices.services.party.leave(client);
			}

			client.actionParam(-1, Action.SupportUpdate, sup);
		}

		if (shouldSendAcl) {
			sendAcl(client);
		}
	}
	private shadow(client: IClient) {
		client.shadowed = true;
		this.serverServices.clientDisconnected(client);
		this.serverServices.services.notifications.dismissAll(client);

		if (client.pony.region) {
			for (const c of client.pony.region.subClients) {
				if (c !== client) {
					pushRemoveEntityToClient(c, client.pony);
				}
			}
		}
	}
	// update notification
	notifyUpdate() {
		for (const client of this.activeClients.clients) {
			this.serverServices.services.notifications.addNotification(client, updateNotification(client));
		}
	}
	saveClientStates() {
		for (const client of this.activeClients.clients) {
			createAndUpdateCharacterState(client, this.server);
		}
	}
}

// account creation lock
function sendAcl(client: IClient) {
	const acl = isMutedOrShadowed(client) ? fromNow(12 * HOUR) : new Date(0);
	const alert = client.account.alert;
	const banTimer = client.account.ban ? client.account.ban === -1 ? undefined : (new Date(client.account.ban)).toISOString() : '';
	client.actionParam(client.pony.id, Action.ACL, acl.toISOString(), alert && alert.message, banTimer);
}

function updateNotification(client: IClient): ServerNotification {
	return {
		id: 0,
		name: '',
		sound: AudioSprite.EventNotificationPlayerGameover,
		message: client.localization.get(lUpdateNotif1),
		flags: NotificationFlags.Ok,
	};
}

export function refreshMap(world: World, client: IClient) {
	const map = findOrCreateMapForClient(world, client.map.id, client);

	if (map) {
		world.switchToMap(client, map, client.pony.x, client.pony.y);
	} else {
		logger.warn(`Missing map: ${client.map.id}`);
	}
}

export function goToMap(world: World, client: IClient, id: MapId, spawn?: string) {
	const map = findOrCreateMapForClient(world, id, client);

	if (map) {
		const area = spawn && map.spawns.get(spawn) || map.spawnArea;
		goToMapByCords(world, map, client, area);
	} else {
		logger.warn(`Missing map: ${id}`);
	}
}
export function goToMapByCords(world: World, map: ServerMap, client: IClient, area: Rect) {
	const { x, y } = randomPoint(area);
	world.switchToMap(client, map, x, y);
}

function findOrCreateMapInstance(world: World, id: MapId, instance: string) {
	let map = world.maps.find(m => m.id === id && m.instance === instance);

	if (!map) {
		// const pool = world.mapPools.get(id);

		// if (!pool) {
		// 	throw new Error(`Invalid map id: ${id}`);
		// }

		// NOTE: Check if this giant switch statement is really needed

		switch (id) {
			case 'house':
				map = createHouseMap(world, true);
				break;
			case 'house2':
				map = createHouse2Map(world);
				break;
			case 'island':
				map = createIslandMap(world, true);
				break;
			case 'stable':
				map = createStableMap(world);
				break;
			case 'stable2':
				map = createStableMap(world);
				break;
			case 'stable3':
				map = createStableMap(world);
				break;
			case 'secondmap':
				map = createCopyMainMap(world);
				break;
			case 'saloon':
				map = createSaloonMap(world);
				break;
				// case 'saloonSpawn':
				// 	map = createSaloonMap(world);
				break;
			case 'sewers':
				map = createSewersMap(world);
				break;
			case 'mischouseinterior1':
				map = createHouseInterior1(world);
				break;
			case 'mischouseinterior2':
				map = createHouseInterior2(world);
				break;
			case 'mischouseinterior3':
				map = createHouseInterior3(world);
				break;
			case 'boatrentals':
				map = createBoatRentalsMap(world);
				break;
			case 'shelter1':
				map = createShelter1(world);
				break;
			case 'jailMap':
				map = createJailMap(world);
				break;
			case 'motelRoom1':
				map = createMotelRoom1Map(world);
				break;
			case 'motelRoom2':
				map = createMotelRoom2Map(world);
				break;
			case 'motelRoom3':
				map = createMotelRoom3Map(world);
				break;
			default:
				throw new Error(`Invalid map id: ${id}`);
		}

		if (map.usage === MapUsage.Party) {
			const existingPartyMap = world.maps.find(m => m.instance === instance);
			if (existingPartyMap) {
				map.state.weather = existingPartyMap.state.weather;
			} else {
				map.state.weather = world.getMainMap().state.weather;
			}
		} else {
			map.state.weather = world.getMainMap().state.weather;
		}

		// map = pool.create();
		map.instance = instance;
		map.lastUsed = Date.now();
		map.controllers.forEach(c => c.initialize(world.now / 1000));
		world.maps.push(map);
	}


	return map;
}

function findOrCreateMapForClient(world: World, id: MapId, client: IClient) {
	const map = world.maps.find(m => !m.instance && m.id === id);

	if (map) {
		return map;
	} else {
		if (EVENT) {
			const defaultMap = world.maps[0];
			if (defaultMap) {
				return defaultMap;
			}
			const newMap = createShelter1(world);
			world.maps.push(newMap);
			return newMap;
		}
		if (client.party) {
			const foundOrCreatedMap = findOrCreateMapInstance(world, id, client.party.id);
			const leader = client.party.leader;
			if ((foundOrCreatedMap.id === 'house' || foundOrCreatedMap.id === 'house2') && foundOrCreatedMap.usage === MapUsage.Party) {
				if (leader.account.savedMap && !foundOrCreatedMap.editableObjectLimits) {
					foundOrCreatedMap.editingLocked = true;
					loadMap(world, foundOrCreatedMap, JSON.parse(leader.account.savedMap),
						{ loadEntities: true, loadWalls: true, loadEntitiesAsEditable: true });
					//console.log('should auto load the map2');
				}
				setMapLimits(foundOrCreatedMap, leader);
			}

			return foundOrCreatedMap;
		} else {
			const foundOrCreatedMap = findOrCreateMapInstance(world, id, client.accountId);
			if ((foundOrCreatedMap.id === 'house' || foundOrCreatedMap.id === 'house2') && foundOrCreatedMap.usage === MapUsage.Party) {
				if (client.account.savedMap && !foundOrCreatedMap.editableObjectLimits) {
					loadMap(world, foundOrCreatedMap, JSON.parse( client.account.savedMap),
						{ loadEntities: true, loadWalls: true, loadEntitiesAsEditable: true });
				}
				setMapLimits(foundOrCreatedMap, client);
			}
			return foundOrCreatedMap;
		}
	}
}

function updateClientCamera(client: IClient) {
	const camera = client.camera;

	updateCamera(camera, client.pony, client.map);

	if (
		client.lastCameraX !== camera.x || client.lastCameraY !== camera.y ||
		client.lastCameraW !== camera.w || client.lastCameraH !== camera.h
	) {
		client.lastCameraX = camera.x;
		client.lastCameraY = camera.y;
		client.lastCameraW = camera.w;
		client.lastCameraH = camera.h;
		return true;
	} else {
		return false;
	}
}

export function findAllOnlineFriends(world: World, client: IClient) {
	return compact(Array.from(client.friends.keys())
		.map(account => findClientByAccountId(world, account)));
}

export function findClientByAccountId(world: World, accountId: string) {
	return world.activeClients.getClientByAccountId(accountId);
}

export function findClientByCharacterId(world: World, characterId: string) {
	return world.activeClients.clients.find(c => c.characterId === characterId);
}

export function findClientsAroundAccountId(world: World, accountId: string): AroundEntry[] {
	const client = findClientByAccountId(world, accountId);

	return client ? world.activeClients.clients
		.filter(c => c !== client && c.map === client.map)
		.map(c => ({
			account: c.accountId,
			distance: distance(client.pony, c.pony),
			party: !!(c.party && c.party === client.party),
		}))
		.filter(x => x.distance < 5 || x.party)
		.sort((a, b) => a.distance - b.distance)
		.slice(0, 12) : [];
}

export function getClientPartyMembers(world: World, accountId: string): AccountParty | null {
	const client = findClientByAccountId(world, accountId);
	if (client && client.party) {
		return {
			leader: client.party.leader.accountId,
			members: client.party.members.map(c => c.client.accountId),
			partyId: client.party.id,
		};
	}
	return null;
}
