import { WorldMap, Entity } from '../common/interfaces';
import { walls, wallTypesEntities } from '../common/entities';
import { pickAnyEntities } from '../common/worldMap';
import { point } from '../common/utils';

export function getWallAt(map: WorldMap, x: number, y: number, isXAxis: boolean) { // TODO: Improve wall checker
	if (isXAxis) {
		x += 0.5;
	} else {
		y += 0.5;
	}

	const entities = pickAnyEntities(map, point(x, y));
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
