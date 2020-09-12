import { WorldMap, Entity } from '../common/interfaces';
import { walls, wallTypesEntities } from '../common/entities';

export function getWallAt(map: WorldMap, x: number, y: number, isXAxis: boolean) {
	const wallsMap = getWallGrid(map, isXAxis);
	const wallObject = wallsMap.find(w => w.x === x && w.y === y);
	if (wallObject && wallObject.wall) {
		return wallObject.wall.type;
	}
	return undefined;
}

export function isWall(type: Entity['type']) {
	return wallTypesEntities.includes(type);
}

function getWallGrid(map: WorldMap, isXAxis: boolean) {
	const wallsEntitites = map.entities.filter(e => isWall(e.type))
										.map(e => ({wall: isFullWall(e, isXAxis), entity: e}))
										.filter(w => w.wall);

	return wallsEntitites.map(w => ({wall: w.wall, x: Math.floor(w.entity.x), y: Math.floor(w.entity.y)}));
}

function isFullWall(entity: Entity, isXAxis: boolean) {
	const wall = walls.find(w =>  w && w.containsWallType(entity.type));
	if (wall) {
		let result = false;
		if (isXAxis) {
			result = wall.isXAxis(entity.type);
		} else {
			result = wall.isYAxis(entity.type);
		}
		if (result) {
			return wall;
		}
	}
	return undefined;
}
