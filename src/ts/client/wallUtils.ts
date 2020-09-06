import { WorldMap, Entity } from '../common/interfaces';
import { walls, wallTypesEntities } from '../common/entities';
import { findEntitiesByCords } from '../common/worldMap';

export function getWallAt(map: WorldMap, x: number, y: number, _isXAxis: boolean) { // TODO: Improve wall checker
	const entities = findEntitiesByCords(map, x, y);
	const wallEntity = entities.find(e => isWall(e.type));
	if (wallEntity) {
		const wallObject = walls.find(e => e && e.containsWallType(wallEntity.type));
		if (wallObject) {
			return wallObject.type;
		}
	}
	return undefined;
}

export function isWall(type: Entity['type']) {
	return wallTypesEntities.includes(type);
}
