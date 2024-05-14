import { TileType, Region, IMap, EntityFlags, PathColliderNode, Entity, EntityState } from './interfaces/interfaces';
import { clamp, hasFlag } from './utils';
import { tileWidth, tileHeight, REGION_SIZE, REGION_WIDTH, REGION_HEIGHT, PATH_FINDER_NODES, PATH_FINDER_NODES_STEP, PONY_TYPE, } from './constants';
import { rectToWorld, toScreenX, toScreenY, toWorldX, toWorldY } from './positionUtils';
import { ponyColliders, ponyCollidersBounds } from './entities/mixins';
import { decompressTiles } from './compress';
import { getAnyBounds } from './bounds';
import { rect } from './rect';

const { min, max, floor } = Math;

export function createRegion(x: number, y: number, tileData?: Uint8Array): Region {
	const size = REGION_SIZE;
	const tiles = tileData ? decompressTiles(tileData) : new Uint8Array(size * size);
	const tileIndices = new Int16Array(size * size);
	const randoms = new Uint8Array(size * size);
	// const elevation = new Uint8Array(size * size);
	const collider = new Uint8Array(size * size * tileWidth * tileHeight);
	const waterMap = new Uint8Array(size * size * tileWidth * tileHeight);
	const pathFinderNodes = new Uint8Array(REGION_SIZE * REGION_SIZE * PATH_FINDER_NODES * PATH_FINDER_NODES);

	if (!tileData) {
		tiles.fill(TileType.Dirt);
	}

	tileIndices.fill(-1);

	for (let i = 0; i < randoms.length; i++) {
		randoms[i] = (Math.random() * 256) | 0;
	}

	return {
		x, y, tiles, tileIndices,
		randoms,
		// elevation,
		entities: [],
		colliders: [],
		collider,
		colliderDirty: true,
		tilesDirty: true,
		pathFinderNodes,
		walkableMap: waterMap,
		walkableMaps: [],
		walkableMapDirty: true,
	};
}

export function getRegionTile(region: Region, x: number, y: number): TileType {
	return region.tiles[x | (y << 3)];
}

export function setRegionTile(region: Region, x: number, y: number, type: TileType) {
	region.tiles[x | (y << 3)] = type;
}

export function getRegionTileIndex(region: Region, x: number, y: number) {
	return region.tileIndices[x | (y << 3)];
}

export function setRegionTileDirty(region: Region, x: number, y: number) {
	region.tileIndices[x | (y << 3)] = -1;
	region.tilesDirty = true;
}

export function getRegionElevation(_region: Region, _x: number, _y: number) {
	return 0; // region.elevation[x | (y << 3)];
}

export function setRegionElevation(_region: Region, _x: number, _y: number, _value: number) {
	// region.elevation[x | (y << 3)] = value;
}

export function worldToRegionX<T>(x: number, map: IMap<T>) {
	return clamp(floor(x / REGION_SIZE), 0, map.regionsX - 1);
}

export function worldToRegionY<T>(y: number, map: IMap<T>) {
	return clamp(floor(y / REGION_SIZE), 0, map.regionsY - 1);
}

export function getRegionBounds(x: number, y: number, map: IMap<Region | undefined>) {
	const regionX = (x / REGION_WIDTH) | 0;
	const regionY = (y / REGION_HEIGHT) | 0;
	const insideX = (x % REGION_WIDTH) | 0;
	const insideY = (y % REGION_HEIGHT) | 0;

	const region = map.__regions[regionX + regionY * map.regionsX];
	return  {regionX, regionY, region, insideX, insideY };
}

export function getRegionPathFinderNode(x: number, y: number, map: IMap<Region | undefined>, generate = true) {
	const regionX = (x / REGION_SIZE) | 0;
	const regionY = (y / REGION_SIZE) | 0;

	const region = map.__regions[regionX + regionY * map.regionsX];
	if (region) {
		const index = getPathFinderNodeIndex(x, y);
		const value = region!.pathFinderNodes[index];
		if (value === PathColliderNode.Empty && generate) {
			generateRegionPathNode(index, region);
		}
		return region!.pathFinderNodes[index];
	}
	return 0;
}

export function isCollidingPathFinder(x: number, y: number, map: IMap<Region | undefined>, flying = false) {
	const value = getRegionPathFinderNode(x, y, map, true);
	if (flying && value === PathColliderNode.CollisionAllowFlying) {
		return false;
	} else if (!flying && value === PathColliderNode.CollisionNoFlying) {
		return false;
	}
	return value !== PathColliderNode.NonCollision;
}

export function overrideFinderNode(x: number, y: number, map: IMap<Region | undefined>, node: PathColliderNode) {
	const regionX = (x / REGION_SIZE) | 0;
	const regionY = (y / REGION_SIZE) | 0;

	const region = map.__regions[regionX + regionY * map.regionsX];
	if (region) {
		const index = getPathFinderNodeIndex(x, y);
		const value = region!.pathFinderNodes[index];
		if (value === PathColliderNode.Empty) {
			generateRegionPathNode(index, region);
		}
		region!.pathFinderNodes[index] = node;
	}
}


export function isEntityCollidingPathFinderNode(entity: Entity, map: IMap<Region | undefined>, flying = false) {
	const bounds = rectToWorld(getAnyBounds(entity) || rect(-1,-1, 2, 2));
	const xx = entity.x + bounds.x;
	const yy = entity.y + bounds.y;

	const xw = entity.x + bounds.x + bounds.w;
	const yh = entity.y + bounds.y + bounds.h;

	for (let x = xx; x < xw; x += PATH_FINDER_NODES_STEP) {
		for (let y = yy; y < yh; y += PATH_FINDER_NODES_STEP) {
			if (isCollidingPathFinder(x, y, map, flying)) {
				return true;
			}
		}
	}
	return false;
}

export function getCollisionScore(x: number, y: number, map: IMap<Region | undefined>, isColliding: (x: number, y: number) => boolean = () => false, r = 1) {
	let score = 0;
	const offset = PATH_FINDER_NODES_STEP * r;
	for (let xx = x - offset; xx <= x + offset; xx += PATH_FINDER_NODES_STEP) {
		for (let yy = y - offset; yy <= y + offset; yy += PATH_FINDER_NODES_STEP) {
			if (!isCollidingPathFinder(xx, yy, map, false) && !isColliding(xx, yy)) {
				if (xx === yy)
					score++;
				score++;
			}
		}
	}
	return score;
}

export function getPathFinderNodeIndex(ix: number, iy: number) {
	const xx = ((ix % REGION_SIZE) * PATH_FINDER_NODES) | 0;
	const yy = ((iy % REGION_SIZE) * PATH_FINDER_NODES) | 0;
	return xx + yy * (REGION_SIZE * PATH_FINDER_NODES);
}

export function getEntityCorrectedRegion(entity: Entity) {
	if (entity.type === PONY_TYPE) // ignore ponies
		return [entity.x, entity.y];


	let x = entity.x;
	let y = entity.y;
	const drawX = toWorldX(entity.drawableX || 0);
	const drawY = toWorldY(entity.drawableY || 0);
	if (hasFlag(entity.state, EntityState.FacingRight)) {
		x += drawX;
	} else {
		x -= drawX;
	}

	if (hasFlag(entity.state, EntityState.OverrideZ)) {
		y += toWorldY(entity.z);
	}
	y -= drawY;

	return [x, y];
}

export function getRegionGlobal<T>(map: IMap<T>, x: number, y: number): T {
	const rx = worldToRegionX(x, map);
	const ry = worldToRegionY(y, map);
	return getRegion(map, rx, ry);
}

export function getRegion<T>(map: IMap<T>, x: number, y: number): T {
	if (x < 0 || y < 0 || x >= map.regionsX || y >= map.regionsY) {
		throw new Error(`Invalid region coords (${x}, ${y})`);
	} else {
		return map.__regions[((x | 0) + (y | 0) * map.regionsX) | 0];
	}
}

export function invalidateRegionsCollider<T extends Region | undefined>(region: Region, map: IMap<T>) {
	const minY = max(0, region.y - 1);
	const maxY = min(map.regionsY - 1, region.y + 1);
	const minX = max(0, region.x - 1);
	const maxX = min(map.regionsX - 1, region.x + 1);

	for (let ry = minY; ry <= maxY; ry++) {
		for (let rx = minX; rx <= maxX; rx++) {
			const r = getRegion(map, rx, ry);

			if (r) {
				r.colliderDirty = true;
			}
		}
	}
}

export function getRegionUnsafe<T>(map: IMap<T>, x: number, y: number): T | undefined {
	if (x < 0 || y < 0 || x >= map.regionsX || y >= map.regionsY) {
		return undefined;
	} else {
		return map.__regions[((x | 0) + (y | 0) * map.regionsX) | 0];
	}
}

export function setTilesDirty(map: IMap<Region | undefined>, ox: number, oy: number, w: number, h: number) {
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			doRelativeToRegion(map, x + ox, y + oy, (region, x, y) => setRegionTileDirty(region, x, y));
		}
	}
}

export function doRelativeToRegion(
	map: IMap<Region | undefined>, x: number, y: number, action: (region: Region, x: number, y: number) => void
) {
	const region = getRegionGlobal(map, x, y);

	if (region) {
		const regionX = Math.floor(x - region.x * REGION_SIZE);
		const regionY = Math.floor(y - region.y * REGION_SIZE);
		action(region, regionX, regionY);
	}
}

export function getRegionsAroundRegion<R>(region: Region, map: IMap<R> ) {
	const regions = [];
	for (let x = -1; x < 2; x++) {
		for (let y = -1; y < 2; y++) {
			const xr = region.x + x;
			const yr = region.y + y;
			const foundRegion = map.__regions[((xr | 0) + (yr | 0) * map.regionsX) | 0];
			if (foundRegion) {
				regions.push(foundRegion);
			}
		}
	}
	return regions;
}

export function setColliderDirty(map: IMap<Region | undefined>, region: Region, x: number, y: number) {
	region.colliderDirty = true;

	if (x === 0) {
		const r = getRegionUnsafe(map, region.x - 1, region.y);
		r && (r.colliderDirty = true);
	} else if (x === (REGION_SIZE - 1)) {
		const r = getRegionUnsafe(map, region.x + 1, region.y);
		r && (r.colliderDirty = true);
	}

	if (y === 0) {
		const r = getRegionUnsafe(map, region.x, region.y - 1);
		r && (r.colliderDirty = true);
	} else if (y === (REGION_SIZE - 1)) {
		const r = getRegionUnsafe(map, region.x, region.y + 1);
		r && (r.colliderDirty = true);
	}
}

export function generateRegionPathNode(index: number, region: Region) {
	let value = PathColliderNode.NonCollision;
	const size = REGION_SIZE * PATH_FINDER_NODES;
	const ph = (tileHeight / PATH_FINDER_NODES);
	const pw = (tileWidth / PATH_FINDER_NODES);
	const yMin = ((index / size) | 0) * ph;
	const xMin = ((index % size) | 0) * pw;
	const xx = xMin + pw;
	const yy = yMin + ph;
	leg: for (let y = yMin; y < yy; y++) {
		for (let x = xMin; x < xx; x++) {
			const pixel = region.collider[x + y * REGION_WIDTH];
			/*
			if (pixel === 4 && flying) return true;
			const mask = flying ? 2 : 1;
			return (pixel & mask) !== 0;
			*/

			switch (pixel) {
				case 0: {
					value = PathColliderNode.NonCollision;
					break;
				}
				case 3: {
					value = PathColliderNode.CollisionFull;
					break leg;
				}
				case 4: {
					value = PathColliderNode.CollisionNoFlying;
					break;
				}
				default: {
					value = PathColliderNode.CollisionAllowFlying;
				}
			}
		}
	}
	region.pathFinderNodes[index] = value;
}

export function generateRegionCollider<T extends Region | undefined>(region: Region, map: IMap<T>) {
	const regionCollider = region.collider;
	const tileTypes = region.tiles;

	region.colliderDirty = false;
	region.pathFinderNodes.fill(0);
	regionCollider.fill(0);

	for (let ty = 0, i = 0; ty < REGION_SIZE; ty++) {
		for (let tx = 0; tx < REGION_SIZE; tx++ , i++) {
			const type = tileTypes[i];

			if (type === TileType.None) {
				const x0 = (tx * tileWidth) | 0;
				const y0 = (ty * tileHeight) | 0;
				const x1 = (x0 + tileWidth) | 0;
				const y1 = (y0 + tileHeight) | 0;

				for (let y = y0; y < y1; y++) {
					for (let x = x0; x < x1; x++) {
						regionCollider[(x + ((y * REGION_WIDTH) | 0)) | 0] = 3;
					}
				}
			}
		}
	}

	const minY = max(0, region.y - 1);
	const maxY = min(map.regionsY - 1, region.y + 1);
	const minX = max(0, region.x - 1);
	const maxX = min(map.regionsX - 1, region.x + 1);

	const pBounds = ponyCollidersBounds;
	const pbX0 = pBounds.x | 0;
	const pbY0 = pBounds.y | 0;
	const pbX1 = (pbX0 + pBounds.w) | 0;
	const pbY1 = (pbY0 + pBounds.h) | 0;

	const baseX = region.x * REGION_SIZE;
	const baseY = region.y * REGION_SIZE;

	for (let ry = minY; ry <= maxY; ry++) {
		for (let rx = minX; rx <= maxX; rx++) {
			const r = getRegion(map, rx, ry);

			if (r === undefined)
				continue;

			for (const entity of r.colliders) {
				const entityX = toScreenX(entity.x - baseX) | 0;
				const entityY = toScreenY(entity.y - baseY) | 0;

				const cBounds = entity.rtBounds.collidersBounds || entity.bounds.collidersBounds;
				if (!cBounds) // TODO: Check where why there are missing bounds
					continue;

				const ecbX = entityX + cBounds.x;
				const ecbY = entityY + cBounds.y;

				if (
					(ecbX + pbX0) > REGION_WIDTH || (ecbY + pbY0) > REGION_HEIGHT ||
					(ecbX + cBounds.w + pbX1) < 0 || (ecbY + cBounds.h + pbY1) < 0
				) {
					continue;
				}
				const right = hasFlag(entity.state, EntityState.FacingRight);
				for (const c of entity.colliders!) {
					const value = (c.blockFlying ? 4 : c.tall ? 3 : 1) | 0;
					const baseX0 = (entityX + (right ? -c.x - c.w : c.x)) | 0;
					const baseY0 = (entityY + c.y) | 0;
					const baseX1 = (baseX0 + c.w) | 0;
					const baseY1 = (baseY0 + c.h) | 0;

					if (c.exact) {
						const x0 = (baseX0 < 0 ? 0 : baseX0) | 0;
						const y0 = (baseY0 < 0 ? 0 : baseY0) | 0;
						const x1 = (baseX1 > REGION_WIDTH ? REGION_WIDTH : baseX1) | 0;
						const y1 = (baseY1 > REGION_HEIGHT ? REGION_HEIGHT : baseY1) | 0;

						if (x1 > x0 && y1 > y0) {
							for (let y = y0 | 0; y < y1; y = (y + 1) | 0) {
								const oy = (y * REGION_WIDTH) | 0;

								for (let x = x0 | 0; x < x1; x = (x + 1) | 0) {
									regionCollider[(x + oy) | 0] |= value;
								}
							}
						}
					} else {
						for (const pc of ponyColliders) {
							const tx0 = (baseX0 + pc.x) | 0;
							const ty0 = (baseY0 + pc.y) | 0;
							const tx1 = (baseX1 + ((pc.x + pc.w) | 0)) | 0;
							const ty1 = (baseY1 + ((pc.y + pc.h) | 0)) | 0;

							const x0 = (tx0 < 0 ? 0 : tx0) | 0;
							const y0 = (ty0 < 0 ? 0 : ty0) | 0;
							const x1 = (tx1 > REGION_WIDTH ? REGION_WIDTH : tx1) | 0;
							const y1 = (ty1 > REGION_HEIGHT ? REGION_HEIGHT : ty1) | 0;

							if (x1 > x0 && y1 > y0) {
								for (let y = y0 | 0; y < y1; y = (y + 1) | 0) {
									const oy = (y * REGION_WIDTH) | 0;

									for (let x = x0 | 0; x < x1; x = (x + 1) | 0) {
										regionCollider[(x + oy) | 0] |= value;
									}
								}
							}
						}
					}
				}
			}
		}
	}
}

export function invalidateRegionsWalkable<T extends Region | undefined>(region: Region, map: IMap<T>) {
	const minY = max(0, region.y - 1);
	const maxY = min(map.regionsY - 1, region.y + 1);
	const minX = max(0, region.x - 1);
	const maxX = min(map.regionsX - 1, region.x + 1);

	for (let ry = minY; ry <= maxY; ry++) {
		for (let rx = minX; rx <= maxX; rx++) {
			const r = getRegion(map, rx, ry);

			if (r) {
				r.walkableMapDirty = true;
			}
		}
	}
}

export function generateRegionWalkableMap<T extends Region | undefined>(region: Region, map: IMap<T>) {
	const regionWaterMap = region.walkableMap;

	region.walkableMapDirty = false;
	regionWaterMap.fill(0);

	const minY = max(0, region.y - 1);
	const maxY = min(map.regionsY - 1, region.y + 1);
	const minX = max(0, region.x - 1);
	const maxX = min(map.regionsX - 1, region.x + 1);

	const baseX = region.x * REGION_SIZE;
	const baseY = region.y * REGION_SIZE;

	for (let ry = minY; ry <= maxY; ry++) {
		for (let rx = minX; rx <= maxX; rx++) {
			const r = getRegion(map, rx, ry);

			if (r === undefined)
				continue;

			for (const entity of r.walkableMaps) {
				const entityX = toScreenX(entity.x - baseX) | 0;
				const entityY = toScreenY(entity.y - baseY) | 0;

				let value = 0;
				if (hasFlag(entity.flags, EntityFlags.WalkableWater)) {
					value = 1;
				}
				if (hasFlag(entity.flags, EntityFlags.BobbingWater)) {
					value = 2;
				}

				if (!value) continue;
				const right = hasFlag(entity.state, EntityState.FacingRight);
				if (entity.walkable) {
					for (const w of entity.walkable) {
						const baseX0 = (entityX + (right ? -w.x - w.w : w.x)) | 0;
						const baseY0 = (entityY + w.y) | 0;
						const baseX1 = (baseX0 + w.w) | 0;
						const baseY1 = (baseY0 + w.h) | 0;


						if (w.exact) {
							const x0 = (baseX0 < 0 ? 0 : baseX0) | 0;
							const y0 = (baseY0 < 0 ? 0 : baseY0) | 0;
							const x1 = (baseX1 > REGION_WIDTH ? REGION_WIDTH : baseX1) | 0;
							const y1 = (baseY1 > REGION_HEIGHT ? REGION_HEIGHT : baseY1) | 0;

							if (x1 > x0 && y1 > y0) {
								for (let y = y0 | 0; y < y1; y = (y + 1) | 0) {
									const oy = (y * REGION_WIDTH) | 0;

									for (let x = x0 | 0; x < x1; x = (x + 1) | 0) {
										regionWaterMap[(x + oy) | 0] |= value;
									}
								}
							}
						} else {
							for (const pc of ponyColliders) {
								const tx0 = (baseX0 + pc.x) | 0;
								const ty0 = (baseY0 + pc.y) | 0;
								const tx1 = (baseX1 + ((pc.x + pc.w) | 0)) | 0;
								const ty1 = (baseY1 + ((pc.y + pc.h) | 0)) | 0;

								const x0 = (tx0 < 0 ? 0 : tx0) | 0;
								const y0 = (ty0 < 0 ? 0 : ty0) | 0;
								const x1 = (tx1 > REGION_WIDTH ? REGION_WIDTH : tx1) | 0;
								const y1 = (ty1 > REGION_HEIGHT ? REGION_HEIGHT : ty1) | 0;

								if (x1 > x0 && y1 > y0) {
									for (let y = y0 | 0; y < y1; y = (y + 1) | 0) {
										const oy = (y * REGION_WIDTH) | 0;

										for (let x = x0 | 0; x < x1; x = (x + 1) | 0) {
											regionWaterMap[(x + oy) | 0] |= value;
										}
									}
								}
							}
						}
					}
					continue;
				}

				const b = getAnyBounds(entity);
				if (!b) continue;

				const baseX0 = (entityX + b.x) | 0;
				const baseY0 = (entityY + b.y) | 0;
				const baseX1 = (baseX0 + b.w) | 0;
				const baseY1 = (baseY0 + b.h) | 0;

				const tx0 = (baseX0) | 0;
				const ty0 = (baseY0) | 0;
				const tx1 = (baseX1 | 0) | 0;
				const ty1 = (baseY1 | 0) | 0;

				const x0 = (tx0 < 0 ? 0 : tx0) | 0;
				const y0 = (ty0 < 0 ? 0 : ty0) | 0;
				const x1 = (tx1 > REGION_WIDTH ? REGION_WIDTH : tx1) | 0;
				const y1 = (ty1 > REGION_HEIGHT ? REGION_HEIGHT : ty1) | 0;

				if (x1 > x0 && y1 > y0) {
					for (let y = y0 | 0; y < y1; y = (y + 1) | 0) {
						const oy = (y * REGION_WIDTH) | 0;

						for (let x = x0 | 0; x < x1; x = (x + 1) | 0) {
							regionWaterMap[(x + oy) | 0] |= value;
						}
					}
				}
			}
		}
	}
}
