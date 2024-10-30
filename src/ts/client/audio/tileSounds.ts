import { Holiday, MapType, Season, Weather } from '../../common/interfaces/commonInterfaces';
import { Playable, TileType } from '../../common/interfaces/interfaces';

const map = new Map<string, Playable[]>();

const GRASS: Playable[] = [
	'walkingMoving_playerWalkingGrassClip',
	'walkingMoving_playerWalkingGrassClop',
];
const DIRT: Playable[] = [
	'walkingMoving_playerWalkingDirt1',
	'walkingMoving_playerWalkingDirt2',
	'walkingMoving_playerWalkingDirt3',
	'walkingMoving_playerWalkingDirt4',
];
//const SAND: Playable[] =  [
//	'walkingMoving_playerWalkingSandClip',
//	'walkingMoving_playerWalkingSandClop',
//];
const HARD_SURFACE: Playable[] = [
	'walkingMoving_playerWalkingHardSurface1',
	'walkingMoving_playerWalkingHardSurface2',
	'walkingMoving_playerWalkingHardSurface3',
	'walkingMoving_playerWalkingHardSurface4',
];
const WOOD: Playable[] =  [
	'walkingMoving_playerWalkingWoodSoft1',
	'walkingMoving_playerWalkingWoodSoft2',
	'walkingMoving_playerWalkingWoodSoft3',
	'walkingMoving_playerWalkingWoodSoft4',
];
const METAL: Playable[] =  [
	'walkingMoving_playerWalkingMetal1',
	'walkingMoving_playerWalkingMetal2',
	'walkingMoving_playerWalkingMetal3',
	'walkingMoving_playerWalkingMetal4',
];

function key(tile: TileType, mapType?: MapType, holiday?: Holiday, season?: Season, weather?: Weather) {
	const m = mapType ? `m${mapType}` : '';
	const h = holiday ? `h${holiday}` : '';
	const s = season ? `s${season}` : '';
	const w = weather ? `s${weather}` : '';
	return `${tile}${m}${h}${s}${w}`;
}

export function registerSoundForTile(
	playable: Playable[], tile: TileType, mapType?: MapType,
	holiday?: Holiday, season?: Season, weather?: Weather) {
	map.set(key(tile, mapType, holiday, season, weather), playable);
}

// not the best way to handle but it should be good enough
export function getSound(tile: TileType, mapType?: MapType, holiday?: Holiday, season?: Season, weather?: Weather) {
	return (
		map.get(key(tile, mapType, holiday, season, weather)) ||
        map.get(key(tile, mapType, holiday, season)) ||
        map.get(key(tile, mapType, undefined, season)) ||
        map.get(key(tile, mapType, undefined, season, weather)) ||
        map.get(key(tile, mapType, holiday, undefined, weather)) ||
        map.get(key(tile, mapType, undefined, undefined, weather)) ||
        map.get(key(tile, mapType, undefined, undefined, undefined)) ||
        map.get(key(tile, undefined, holiday, season, weather)) ||
        map.get(key(tile, undefined, holiday, season)) ||
        map.get(key(tile, undefined, undefined, season)) ||
        map.get(key(tile, undefined, undefined, season, weather)) ||
        map.get(key(tile, undefined, holiday, undefined, weather)) ||
        map.get(key(tile, undefined, undefined, undefined, weather)) ||
        map.get(key(tile, undefined, undefined, undefined, undefined))
	);
}

registerSoundForTile(GRASS, TileType.Grass);
registerSoundForTile(DIRT, TileType.Grass2);
registerSoundForTile(DIRT, TileType.Dirt);
registerSoundForTile(DIRT, TileType.DeepDirt);
registerSoundForTile(DIRT, TileType.ElevatedDirt);

registerSoundForTile(WOOD, TileType.Wood);
registerSoundForTile(WOOD, TileType.SaloonWood);
registerSoundForTile(WOOD, TileType.ElevatedSaloonWood);

registerSoundForTile(HARD_SURFACE, TileType.Stone);
registerSoundForTile(HARD_SURFACE, TileType.Stone2);

registerSoundForTile(METAL, TileType.Grate);
registerSoundForTile(HARD_SURFACE, TileType.Stable);
registerSoundForTile(HARD_SURFACE, TileType.StableDark);
registerSoundForTile(HARD_SURFACE, TileType.Concrete);
registerSoundForTile(HARD_SURFACE, TileType.ConcreteStable);
registerSoundForTile(HARD_SURFACE, TileType.Asphalt);
registerSoundForTile(HARD_SURFACE, TileType.Asphalt2);
registerSoundForTile(HARD_SURFACE, TileType.Road);
registerSoundForTile(HARD_SURFACE, TileType.RoadSeamlessTiles);

registerSoundForTile(HARD_SURFACE, TileType.TiledFloor2Green);
registerSoundForTile(HARD_SURFACE, TileType.TiledFloor2Yellow);
registerSoundForTile(HARD_SURFACE, TileType.TiledFloorBlack);
registerSoundForTile(HARD_SURFACE, TileType.TiledFloorBlue);
registerSoundForTile(HARD_SURFACE, TileType.TiledFloorRed);
registerSoundForTile(HARD_SURFACE, TileType.TiledFloor);

registerSoundForTile(DIRT, TileType.Dirt, MapType.Cave);
registerSoundForTile(HARD_SURFACE, TileType.Grass, MapType.Cave);
registerSoundForTile(HARD_SURFACE, TileType.Grass2, MapType.Cave);

registerSoundForTile(HARD_SURFACE, TileType.Dirt, MapType.Sewers);
registerSoundForTile(HARD_SURFACE, TileType.Grass, MapType.Sewers);
registerSoundForTile(HARD_SURFACE, TileType.Grass2, MapType.Sewers);

registerSoundForTile(GRASS, TileType.Dirt, MapType.Stable);
