import { WorldMap, WallType, editableWallsHouse } from '../common/interfaces';
import { walls, wallTypesEntities } from '../common/entities';
import { findEntitiesByCords } from '../common/worldMap';

export function getWallAt(map: WorldMap, x: number, y: number, isXAxis: boolean) {
	const entities = findEntitiesByCords(map, x, y);
	const wallEntity = entities.find(e => wallTypesEntities.includes(e.type));
	if (wallEntity) {
		const wallObject = walls.find(e => e && e.containsWallType(wallEntity.type));
		if (wallObject) {
			return wallObject.type;
		}
	}
	return undefined;
}

export function isTall(x: number, y: number, idk: boolean, map: WorldMap, wallMode: 'tall' | 'not-tall' = 'not-tall') {
	return false;
}

export function isFence(wallType: WallType) {
	return false;
}

