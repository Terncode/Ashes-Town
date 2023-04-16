import { IMap, Region, Entity, EntityFlags } from './interfaces';
import { tileWidth, tileHeight, REGION_WIDTH, REGION_SIZE, REGION_HEIGHT } from './constants';
import { isOutsideMap } from './collision';
import { clamp, hasFlag } from './utils';
import { ColliderWalkableEnum, getRegionGlobal } from './region';


export function isWalkable<T extends Region | undefined>(x: number, y: number, map: IMap<T>): ColliderWalkableEnum {
	if (isOutsideMap(x, y, map)) {
		return ColliderWalkableEnum.None;
	}

	const region = getRegionGlobal(map, x, y);

	if (region === undefined) {
		return ColliderWalkableEnum.None;
	}

	const rx = clamp(Math.floor((x - region.x * REGION_SIZE) * tileWidth), 0, REGION_WIDTH);
	const ry = clamp(Math.floor((y - region.y * REGION_SIZE) * tileHeight), 0, REGION_HEIGHT);
	return region.colliderWalkables[rx + ry * REGION_WIDTH];
}


export function hasWalkableFlag({ flags }: Entity) {
	return hasFlag(flags, EntityFlags.WalkableWater) || hasFlag(flags, EntityFlags.BobbingWater);
}
