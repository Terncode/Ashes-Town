import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable3.json'), 'utf8'));

export function createStable3Map(world: World): ServerMap {
	const map = createServerMap('stable3', MapType.Stable, 10, 4, TileType.None, MapUsage.Public);

	//function addEntities(entities: ServerEntity[]) {
		//return entities.map(add);
	//}

	map.spawnArea = rect(map.height / 2, map.width / 2, 2, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor3', rect(40, 1, 1, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	//walls
	add(entities.stableWallHalfLeft(0.50, 32.00));
	add(entities.stableWallHalf(2.50, 32.00));
	add(entities.stableWallHalf(5.50, 32.00));
	add(entities.stableWallHalf(8.50, 32.00));
	add(entities.stableWallHalf(11.50, 32.00));
	add(entities.stableWallHalf(14.50, 32.00));
	add(entities.stableWallHalf(17.50, 32.00));
	add(entities.stableWallHalf(20.50, 32.00));
	add(entities.stableWallHalf(23.50, 32.00));
	add(entities.stableWallHalf(26.50, 32.00));
	add(entities.stableWallHalf(29.50, 32.00));
	add(entities.stableWallHalf(32.50, 32.00));
	add(entities.stableWallHalf(35.50, 32.00));
	add(entities.stableWallHalf(38.50, 32.00));
	add(entities.stableWallHalf(41.50, 32.00));
	add(entities.stableWallHalf(44.50, 32.00));
	add(entities.stableWallHalfRight(47.50, 32.00));
	add(entities.stableWallHalf(45.50, 32.00));
	add(entities.stableWallMiddleSideLeft(0.00, 16.13));
	add(entities.stableWallSide(0.00, 16.041666666666668));
	add(entities.stableWallSide(0.00, 9.75));
	add(entities.stableWallSide(0.00, 12.75));
	add(entities.stableWallSide(0.00, 6.75));
	add(entities.stableWallSide(0.00, 3.75));
	add(entities.stableWallTopLeft(0.00, 0.13));
	add(entities.stableWallSide(0.00, 0.75));
	add(entities.stableWall(1.50, 0.00));
	add(entities.stableWall(4.50, 0.00));
	add(entities.stableWall(7.50, 0.00));
	add(entities.stableWall(10.50, 0.00));
	add(entities.stableWall(13.50, 0.00));
	add(entities.stableWall(16.50, 0.00));
	add(entities.stableWall(19.50, 0.00));
	add(entities.stableWall(22.50, 0.00));
	add(entities.stableWall(25.50, 0.00));
	add(entities.stableWall(28.50, 0.00));
	add(entities.stableWall(31.50, 0.00));
	add(entities.stableWall(34.50, 0.00));
	add(entities.stableWall(37.50, 0.00));
	//add(entities.stableWall(40.50, 0.00));
	add(entities.stableWall(43.50, 0.00));
	add(entities.stableWall(46.50, 0.00));
	add(entities.stableWallMiddleSideRight(48.00, 16.13));
	add(entities.stableWallSide(48.00, 16.041666666666668));
	add(entities.stableWallSide(48.00, 9.75));
	add(entities.stableWallSide(48.00, 12.75));
	add(entities.stableWallSide(48.00, 6.75));
	add(entities.stableWallSide(48.00, 3.75));
	add(entities.stableWallTopRight(48.00, 0.13));
	add(entities.stableWallSide(48.00, 0.75));
	add(entities.stableWallTop(2.00, 0.13));
	add(entities.stableWallTop(5.00, 0.13));
	add(entities.stableWallTop(8.00, 0.13));
	add(entities.stableWallTop(11.00, 0.13));
	add(entities.stableWallTop(14.00, 0.13));
	add(entities.stableWallTop(17.00, 0.13));
	add(entities.stableWallTop(20.00, 0.13));
	add(entities.stableWallTop(23.00, 0.13));
	add(entities.stableWallTop(26.00, 0.13));
	add(entities.stableWallTop(29.00, 0.13));
	add(entities.stableWallTop(32.00, 0.13));
	add(entities.stableWallTop(35.00, 0.13));
	add(entities.stableWallTop(38.00, 0.13));
	add(entities.stableWallTop(41.00, 0.13));
	add(entities.stableWallTop(44.00, 0.13));
	add(entities.stableWallTop(46.00, 0.13));

	//elevator
	add(entities.elevatorFloor(40.5, -2.25));
	add(entities.elevatorTop(40.5, 0));

	//door
	const stableElevator = add(entities.stableElevatorOpen(40.5, 0));
	add(entities.elevatorlamp(40.5, 0));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable2', 'stable3Exit');
	add(entities.triggerHouseDoor(40.5, -0.20833333333333334)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stable3Exit');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
