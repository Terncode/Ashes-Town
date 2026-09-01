import { ServerEntity, ServerRegion, EntityUpdateBase, ServerMap } from './serverInterfaces';
import { TileType, EntityFlags, UpdateFlags, canWalk } from '../common/interfaces/interfaces';
import { compressTiles } from '../common/compress';
import { rect, withBorder, withPadding } from '../common/rect';
import {
	REGION_BORDER, tileHeight, tileWidth, REGION_SIZE, TILES_RESTORE_MIN_SEC, TILES_RESTORE_MAX_SEC, PATH_FINDER_NODES
} from '../common/constants';
import { rectToScreen } from '../common/positionUtils';
import { removeItem, hasFlag, random } from '../common/utils';
import { canCollideWith } from '../common/collision';
import { invalidateRegionsCollider, getRegionTile, invalidateRegionsWalkable, setColliderDirty, setTilesDirty } from '../common/region';
import { hasWalkableFlag } from '../common/walkable';
import { isKillable } from './entityUtils';
import { PONY_TYPE } from '../common/constants';
import { createAnEntity } from '../common/entities';
import { mockPaletteManager } from '../common/paletteManager';

const subscribeBoundsBottomPad = 3;

const randoms = new Uint8Array(REGION_SIZE * REGION_SIZE);

export function createServerRegion(x: number, y: number, defaultTile = TileType.Dirt): ServerRegion {
	const bounds = rect(x * REGION_SIZE, y * REGION_SIZE, REGION_SIZE, REGION_SIZE);
	const tiles = new Uint8Array(REGION_SIZE * REGION_SIZE);
	const tileIndices = new Int16Array(REGION_SIZE * REGION_SIZE);
	const collider = new Uint8Array(REGION_SIZE * REGION_SIZE * tileWidth * tileHeight);
	const waterMap = new Uint16Array(REGION_SIZE * REGION_SIZE * tileWidth * tileHeight);
	const pathFinderNodes = new Uint8Array(REGION_SIZE * REGION_SIZE * PATH_FINDER_NODES * PATH_FINDER_NODES);

	tileIndices.fill(-1);

	if (defaultTile !== 0) {
		for (let i = 0; i < tiles.length; i++) {
			tiles[i] = defaultTile;
		}
	}

	return {
		x, y,
		entityUpdates: [],
		entityRemoves: [],
		tileUpdates: [],
		subClients: [],
		killables: [],
		clientPonies: [],
		entities: [],
		movables: [],
		colliders: [],
		collider,
		colliderDirty: true,
		randoms,
		tiles,
		tileIndices,
		tilesDirty: true,
		tilesSnapshot: undefined,
		tilesTimeouts: undefined,
		encodedTiles: undefined,
		reusedUpdates: 0,
		bounds,
		pathFinderNodes,
		boundsWithBorder: withBorder(bounds, REGION_BORDER),
		subscribeBounds: rectToScreen(withPadding(
			bounds, REGION_SIZE, REGION_SIZE, REGION_SIZE + subscribeBoundsBottomPad, REGION_SIZE)),
		unsubscribeBounds: rectToScreen(withPadding(
			bounds, REGION_SIZE + 1, REGION_SIZE + 1, REGION_SIZE + subscribeBoundsBottomPad + 1, REGION_SIZE + 1)),

		// map editing keys
		tileFilled: false,
		walkableMap: waterMap,
		walkableMaps: [],
		walkableMapDirty: false,
		lastTileUpdate: 0,
	};
}

export function cloneServerRegion(region: ServerRegion): ServerRegion {
	const tiles = new Uint8Array(REGION_SIZE * REGION_SIZE);
	tiles.set(region.tiles);

	return {
		x: region.x,
		y: region.y,
		entityUpdates: [],
		entityRemoves: [],
		tileUpdates: [],
		subClients: [],
		killables: [],
		clientPonies: [],
		entities: [],
		movables: [],
		colliders: [],
		pathFinderNodes: region.pathFinderNodes,
		collider: region.collider,
		colliderDirty: false,
		randoms,
		tiles,
		tileIndices: region.tileIndices,
		tilesDirty: false,
		tilesSnapshot: undefined,
		tilesTimeouts: undefined,
		encodedTiles: region.encodedTiles,
		reusedUpdates: 0,
		bounds: region.bounds,
		boundsWithBorder: region.boundsWithBorder,
		subscribeBounds: region.subscribeBounds,
		unsubscribeBounds: region.unsubscribeBounds,


		// map editing keys
		tileFilled: false,
		walkableMap: region.walkableMap,
		walkableMaps: [],
		walkableMapDirty: false,
		lastTileUpdate: 0,
	};
}

export function getSizeOfRegion(region: ServerRegion) {
	let size = region.tiles.byteLength;
	size += region.tileIndices.byteLength;
	size += region.tilesSnapshot ? region.tilesSnapshot.byteLength : 0;
	size += region.tilesTimeouts ? region.tilesTimeouts.byteLength : 0;
	size += region.encodedTiles ? region.encodedTiles.byteLength : 0;
	size += region.collider ? region.collider.byteLength : 0;
	return size;
}

export function addEntityToRegion(region: ServerRegion, entity: ServerEntity, map: ServerMap) {
	region.entities.push(entity);
	if (isKillable(entity)) {
		region.killables.push(entity);
	}

	if (canCollideWith(entity)) {
		region.colliders.push(entity);
		invalidateRegionsCollider(region, map);
	}

	if (hasWalkableFlag(entity)) {
		region.walkableMaps.push(entity);
		invalidateRegionsWalkable(region, map);
	}

	if (hasFlag(entity.flags, EntityFlags.Movable)) {
		region.movables.push(entity);
	}
	if (entity.type === PONY_TYPE && entity.client) {
		region.clientPonies.push(entity.client);
	}
}

export function removeEntityFromRegion(region: ServerRegion, entity: ServerEntity, map: ServerMap) {
	const removed = removeItem(region.entities, entity);
	if (isKillable(entity)) {
		removeItem(region.killables, entity);
	}

	if (canCollideWith(entity)) {
		removeItem(region.colliders, entity);
		invalidateRegionsCollider(region, map);
	}
	if (hasWalkableFlag(entity)) {
		removeItem(region.walkableMaps, entity);
		invalidateRegionsWalkable(region, map);
	}

	removeItem(region.movables, entity);
	if (entity.type === PONY_TYPE && entity.client) {
		removeItem(region.clientPonies, entity.client);
	}
	return removed;
}

export function replaceEntityInRegion(region: ServerRegion, oldEntity: ServerEntity, newEntity: ServerEntity, map: ServerMap) {
	let invalidateColliders = false;
	let invalidateWalkable = false;

	if (isKillable(oldEntity)) {
		removeItem(region.killables, oldEntity);
	}
	if (canCollideWith(oldEntity)) {
		removeItem(region.colliders, oldEntity);
		invalidateColliders = true;
	}
	if (hasWalkableFlag(oldEntity)) {
		removeItem(region.walkableMaps, oldEntity);
		invalidateWalkable = true;
	}
	removeItem(region.movables, oldEntity);

	const { vx, vy, x, y, z, id} = oldEntity;
	const originalKeys = Object.keys(createAnEntity(oldEntity.type, 0, x, y, {}, mockPaletteManager, map.world));
	for (const key of originalKeys) {
		if (!(key in newEntity)) {
			delete (oldEntity as any)[key];
		}
	}
	Object.assign(oldEntity, newEntity);
	Object.assign(oldEntity, { vx, vy, x, y, z, id});

	if (isKillable(oldEntity)) {
		region.killables.push(oldEntity);
	}
	if (hasFlag(oldEntity.flags, EntityFlags.Movable)) {
		region.movables.push(oldEntity);
	}

	if (canCollideWith(oldEntity)) {
		region.colliders.push(oldEntity);
		invalidateColliders = true;
	}
	if (hasWalkableFlag(oldEntity)) {
		region.walkableMaps.push(oldEntity);
		invalidateWalkable = true;
	}

	if (invalidateColliders) {
		invalidateRegionsCollider(region, map);
	}
	if (invalidateWalkable) {
		invalidateRegionsWalkable(region, map);
	}
}

export function pushUpdateEntityToRegion(region: ServerRegion, update: EntityUpdateBase) {
	const index = findUpdate(region, update.entity);

	if (index === -1) {
		region.entityUpdates.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, action: 0, playerState: 0, health: 0, options: undefined, ...update });
	} else {
		region.reusedUpdates++;
		const existing = region.entityUpdates[index];
		existing.flags |= update.flags;

		if (hasFlag(update.flags, UpdateFlags.Position)) {
			const { x = 0, y = 0, vx = 0, vy = 0 } = update;
			existing.x = x;
			existing.y = y;
			existing.vx = vx;
			existing.vy = vy;
		}

		if (hasFlag(update.flags, UpdateFlags.PositionZ)) {
			existing.z = update.z ?? 0;
		}

		if (hasFlag(update.flags, UpdateFlags.Options)) {
			existing.options = { ...existing.options, ...update.options };
		}

		if (hasFlag(update.flags, UpdateFlags.PlayerState)) {
			existing.playerState = update.playerState!;
		}

		if (hasFlag(update.flags, UpdateFlags.Action)) {
			existing.action = update.action!;
		}

		if (hasFlag(update.flags, UpdateFlags.Health)) {
			existing.health = update.health!;
		}
	}
}

export function pushRemoveEntityToRegion(region: ServerRegion, entity: ServerEntity) {
	region.entityRemoves.push(entity.id);
}

export function setRegionTile(map: ServerMap, region: ServerRegion, x: number, y: number, type: TileType, skipRestore = false) {
	const old = getRegionTile(region, x, y);

	if (type === old)
		return;

	const index = x | (y << 3);
	region.tiles[index] = type;
	region.tileUpdates.push({ x, y, type: type });
	region.encodedTiles = undefined;

	if (region.tilesTimeouts && !skipRestore) {
		region.tilesTimeouts[index] = random(TILES_RESTORE_MIN_SEC, TILES_RESTORE_MAX_SEC);
	}

	if (canWalk(old) !== canWalk(type)) {
		setTilesDirty(map, region.x * REGION_SIZE + x - 1, region.y * REGION_SIZE + y - 1, 3, 3);
		setColliderDirty(map, region, x, y);
	}
}

export function resetRegionUpdates(region: ServerRegion) {
	region.entityUpdates.length = 0;
	region.entityRemoves.length = 0;
	region.tileUpdates.length = 0;
	region.reusedUpdates = 0;
}

export function snapshotRegionTiles(region: ServerRegion) {
	region.tilesSnapshot = region.tiles.slice();
	region.tilesTimeouts = new Uint8Array(region.tiles.length);
}

export function getRegionTiles(region: ServerRegion) {
	if (region.encodedTiles === undefined) {
		region.encodedTiles = compressTiles(region.tiles);
	}

	return region.encodedTiles;
}

export function resetTiles(map: ServerMap, region: ServerRegion) {
	if (region.tilesSnapshot && region.tilesTimeouts) {
		for (let i = 0; i < region.tilesTimeouts.length; i++) {
			region.tilesTimeouts[i] = 0;

			if (region.tiles[i] !== region.tilesSnapshot[i]) {
				const x = i % REGION_SIZE;
				const y = Math.floor(i / REGION_SIZE);
				setRegionTile(map, region, x, y, region.tilesSnapshot[i], true);
			}
		}
	}
}

export function tickTilesRestoration(map: ServerMap, region: ServerRegion) {
	if (region.tilesSnapshot && region.tilesTimeouts) {
		for (let i = 0; i < region.tilesTimeouts.length; i++) {
			if (region.tilesTimeouts[i] > 0) {
				region.tilesTimeouts[i]--;

				if (region.tilesTimeouts[i] === 0 && region.tiles[i] !== region.tilesSnapshot[i]) {
					const x = i % REGION_SIZE;
					const y = Math.floor(i / REGION_SIZE);
					setRegionTile(map, region, x, y, region.tilesSnapshot[i], true);
				}
			}
		}
	}
}

function findUpdate({ entityUpdates }: ServerRegion, entity: ServerEntity) {
	for (let i = 0; i < entityUpdates.length; i++) {
		if (entityUpdates[i].entity === entity) {
			return i;
		}
	}

	return -1;
}
