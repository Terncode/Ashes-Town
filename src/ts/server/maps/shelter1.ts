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
//import { give } from '../controllerUtils';
//import { give, createSign } from '../controllerUtils';
//import { holdItem, unholdItem } from '../playerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'boatrentals.json'), 'utf8'));

export function createShelter1(world: World): ServerMap {
	const map = createServerMap('shelter1', MapType.Sewers, 1, 1, TileType.None, MapUsage.Public);

	map.spawnArea = rect(3, 6, 2, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('shelter1', rect(3, 6, 2, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);


//aaaaaaaaaaaaaaaaa

add(entities.shelterTile(1, 1));
add(entities.shelterStellar	(1, 1));
add(entities.shelterTable(1, 1));
add(entities.shelterLadder(1, 1));
add(entities.shelterBedback(1, 1));
add(entities.shelterBedbox(1, 1));
add(entities.shelterBed(1, 1));
add(entities.shelterWallTop(1, 1));
add(entities.shelterWallSideLong(1, 1));
add(entities.shelterWallSingle(1, 1));

add(entities.shelterCans1A(1, 1));
add(entities.shelterCans2A(1, 1));
add(entities.shelterCans3A(1, 1));

add(entities.shelterCans1B(1, 1));
add(entities.shelterCans2A(1, 1));
add(entities.shelterCans3A(1, 1));

add(entities.shelterCans4A(1, 1));
add(entities.shelterCans2B(1, 1));
add(entities.shelterCans3A(1, 1));

	add(entities.collider3x1nofly(4.5, 3.5));


	add(entities.trigger3x1(4, 7.75)).trigger = (_, client) => goToMap(world, client, '', 'boats');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
