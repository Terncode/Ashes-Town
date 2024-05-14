import { IMap, Region, Entity, EntityFlags } from './interfaces/interfaces';
import { tileWidth, tileHeight, REGION_WIDTH, REGION_SIZE, REGION_HEIGHT } from './constants';
import { isOutsideMap } from './collision';
import { clamp, hasFlag } from './utils';
import { getRegionGlobal } from './region';
import { isInWaterAt } from './tileUtils';

export enum WalkableState {
	Unset = 0,
	Walkable,
	Bobbing,
}

export function getWalkableState<T extends Region | undefined>(x: number, y: number, map: IMap<T>, depth: number): WalkableState {
	if (isOutsideMap(x, y, map)) {
		return WalkableState.Unset;
	}

	const region = getRegionGlobal(map, x, y);

	if (region === undefined) {
		return WalkableState.Unset;
	}
	// if (!isInWaterAt(map, x, y, depth)) {
	// 	return WalkableState.Unset;
	// }

	const rx = clamp(Math.floor((x - region.x * REGION_SIZE) * tileWidth), 0, REGION_WIDTH);
	const ry = clamp(Math.floor((y - region.y * REGION_SIZE) * tileHeight), 0, REGION_HEIGHT);
	const pixel = region.walkableMap[rx + ry * REGION_WIDTH];
	switch (pixel) {
		case 2:
			return isInWaterAt(map, x, y, depth) ? WalkableState.Bobbing : WalkableState.Unset;
		default: {
			return pixel ? WalkableState.Walkable : WalkableState.Unset;
		}
	}
}


export function hasWalkableFlag({ flags }: Entity) {
	return hasFlag(flags, EntityFlags.WalkableWater) || hasFlag(flags, EntityFlags.BobbingWater);
}
