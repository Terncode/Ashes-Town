import { MapType } from '../../common/interfaces/commonInterfaces';
import { TileType } from '../../common/interfaces/interfaces';
import { ServerMap, MapUsage } from '../serverInterfaces';
import { createServerMap } from '../serverMap';
import { World } from '../world';
import { mainMinimapMap } from './utils/minimap';

export function createTemplateMainMap(world: World): ServerMap {
	const map = createServerMap(
		'main', MapType.None, 44, 36, mainMinimapMap(undefined, undefined, world.holiday),
		TileType.Grass, MapUsage.Public, world
	);


	return map;
}
