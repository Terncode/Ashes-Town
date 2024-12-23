import { IMap, Region, Entity, WalkableState } from './interfaces/interfaces';
import { tileWidth, tileHeight, REGION_WIDTH, REGION_SIZE, REGION_HEIGHT } from './constants';
import { isOutsideMap } from './collision';
import { clamp, hasFlag } from './utils';
import { getRegionGlobal } from './region';
import { isInWaterAt } from './tileUtils';

export function getWalkablePixel<T extends Region | undefined>(x: number, y: number, map: IMap<T>): WalkableState  {
	if (isOutsideMap(x, y, map)) {
		return WalkableState.Unset;
	}

	const region = getRegionGlobal(map, x, y);

	if (region === undefined) {
		return WalkableState.Unset;
	}
	const rx = clamp(Math.floor((x - region.x * REGION_SIZE) * tileWidth), 0, REGION_WIDTH);
	const ry = clamp(Math.floor((y - region.y * REGION_SIZE) * tileHeight), 0, REGION_HEIGHT);
	return region.walkableMap[rx + ry * REGION_WIDTH];
}

export function getWalkableState<T extends Region | undefined>(
	x: number, y: number, map: IMap<T>, depth: number, checkWater = true): WalkableState {
	const pixel = getWalkablePixel(x, y, map);
	if (hasFlag(pixel, WalkableState.Bobbing)) {
		return checkWater ? (
			isInWaterAt(map, x, y, depth) ? WalkableState.Bobbing : WalkableState.Unset
		) : WalkableState.Bobbing;
	}
	return pixel ? WalkableState.Walkable : WalkableState.Unset;
}

export function hasWalkableFlag({ walkableFlags }: Entity) {
	return walkableFlags != null;
}
