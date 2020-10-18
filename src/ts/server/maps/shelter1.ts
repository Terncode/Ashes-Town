import * as fs from 'fs';
import { pathTo } from '../paths';
//import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { placeInRow, placeInColumn } from '../mapBuildings';
import { createHoverVoid } from '../controllerUtils';
//import { give } from '../controllerUtils';
//import { give, createSign } from '../controllerUtils';
//import { holdItem, unholdItem } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'shelter1.json'), 'utf8'));

export function createShelter1(world: World): ServerMap {
	const map = createServerMap('shelter1', MapType.Sewers, 3, 2, TileType.None, MapUsage.Public);

	map.spawnArea = rect(6, 5, 2, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('shelter1', rect(6, 5, 2, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);


//aaaaaaaaaaaaaaaaa
add(entities.shelterLadder(7, 4));

const stellar1 = (x: number, y: number) => {
	add(entities.shelterStellar	(x, y));
	add(entities.shelterCans1A(x, y));
	add(entities.shelterCans2A(x, y));
	add(entities.shelterCans3A(x, y));
}
const stellar2 = (x: number, y: number) => {
	add(entities.shelterStellar	(x, y));
	add(entities.shelterCans1B(x, y));
	add(entities.shelterCans2A(x, y));
	add(entities.shelterCans3B(x, y));
}
const stellar3 = (x: number, y: number) => {
	add(entities.shelterStellar	(x, y));
	add(entities.shelterCans4A(x, y));
	add(entities.shelterCans2B(x, y));
	add(entities.shelterCans3A(x, y));
}
const stellar4 = (x: number, y: number) => {
	add(entities.shelterStellar	(x, y));
	add(entities.shelterBooks1(x, y));
	add(entities.shelterBooks2(x, y));
	add(entities.shelterBooks3(x, y));
}



stellar1(11, 4.625);
stellar2(13, 4.625);
stellar3(15, 4.625);
stellar4(17, 4.625);




add(entities.shelterTable(12, 12));

add(entities.shelterBunkBed2(19, 4));

add(entities.shelterNeon(9, 4));
add(entities.shelterNeon(16, 4));



add(entities.tvSmallBack(12.0625, 12.5));




placeInRow(3, 4, 18, 1, entities.shelterWallTop, world, map);
placeInRow(3, 4, 18, 1, entities.shelterWallSingle, world, map);

add(entities.shelterWallHalfLeft(3, 14));
placeInRow(4, 14, 16, 1, entities.shelterWallHalf, world, map);
add(entities.shelterWallHalfRight(20, 14));


add(entities.shelterWallCornerRight(3, 5));
add(entities.shelterWallCornerLeft(21, 5));
placeInColumn(3, 6, 10, 1, entities.shelterWallSide, world, map);
placeInColumn(21, 6, 10, 1, entities.shelterWallSide, world, map);
add(entities.shelterWallSideLeft(21, 16));
add(entities.shelterWallSideRight(3, 16));
add(entities.shelterWallSide(21, 17));
add(entities.shelterWallSide(3, 17));


if (false) {
placeInRow(3, 3, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 4, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 5, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 6, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 7, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 8, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 9, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 10, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 11, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 12, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 13, 18, 1, entities.shelterTile, world, map);
placeInRow(3, 14, 18, 1, entities.shelterTile, world, map);
}

const hvoid = createHoverVoid(world, map);
//false = V, true = H
hvoid(2, 5, 15, false);

	add(entities.triggerLadder(7, 4)).trigger = (_, client) => goToMap(world, client, '', 'boats');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
