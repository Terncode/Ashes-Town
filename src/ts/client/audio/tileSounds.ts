import { Holiday, MapType, Season, Weather } from '../../common/interfaces/commonInterfaces';
import { Playable, TileType } from '../../common/interfaces/interfaces';

const map = new Map<string, Playable[]>();

export const SOUNDS_GRASS: Playable[] = [
	'walkingMoving_playerWalkingGrassClip',
	'walkingMoving_playerWalkingGrassClop',
];
export const SOUNDS_DIRT: Playable[] = [
	'walkingMoving_playerWalkingDirt1',
	'walkingMoving_playerWalkingDirt2',
	'walkingMoving_playerWalkingDirt3',
	'walkingMoving_playerWalkingDirt4',
];
export const SOUNDS_SAND: Playable[] =  [
	'walkingMoving_playerWalkingSandClip',
	'walkingMoving_playerWalkingSandClop',
];
export const SOUNDS_SNOW: Playable[] =  [
	'walkingMoving_playerWalkingSnow1',
	'walkingMoving_playerWalkingSnow2',
	'walkingMoving_playerWalkingSnow3',
	'walkingMoving_playerWalkingSnow4',
];
export const SOUNDS_HARD_SURFACE: Playable[] = [
	'walkingMoving_playerWalkingHardSurface1',
	'walkingMoving_playerWalkingHardSurface2',
	'walkingMoving_playerWalkingHardSurface3',
	'walkingMoving_playerWalkingHardSurface4',
];
export const SOUNDS_WOOD: Playable[] =  [
	'walkingMoving_playerWalkingWoodSoft1',
	'walkingMoving_playerWalkingWoodSoft2',
	'walkingMoving_playerWalkingWoodSoft3',
	'walkingMoving_playerWalkingWoodSoft4',
];

export const SOUNDS_WOOD_SOFT: Playable[] =  [
	'walkingMoving_playerWalkingWoodSoft1',
	'walkingMoving_playerWalkingWoodSoft2',
	'walkingMoving_playerWalkingWoodSoft3',
	'walkingMoving_playerWalkingWoodSoft4'
];

export const SOUNDS_METAL: Playable[] =  [
	'walkingMoving_playerWalkingMetal1',
	'walkingMoving_playerWalkingMetal2',
	'walkingMoving_playerWalkingMetal3',
	'walkingMoving_playerWalkingMetal4',
];

export const SOUNDS_METAL_SOFT: Playable[] =  [
	'walkingMoving_playerWalkingMetalSoft1',
	'walkingMoving_playerWalkingMetalSoft2',
	'walkingMoving_playerWalkingMetalSoft3',
	'walkingMoving_playerWalkingMetalSoft4',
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

registerSoundForTile(SOUNDS_GRASS, TileType.Grass);
registerSoundForTile(SOUNDS_DIRT, TileType.Grass2);
registerSoundForTile(SOUNDS_DIRT, TileType.Dirt);
registerSoundForTile(SOUNDS_SAND, TileType.DeepDirt);
registerSoundForTile(SOUNDS_DIRT, TileType.ElevatedDirt);

registerSoundForTile(SOUNDS_WOOD, TileType.Wood);
registerSoundForTile(SOUNDS_WOOD, TileType.SaloonWood);
registerSoundForTile(SOUNDS_WOOD, TileType.ElevatedSaloonWood);

registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Stone);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Stone2);

registerSoundForTile(SOUNDS_METAL, TileType.Grate);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Stable);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.StableDark);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Concrete);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.ConcreteStable);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Asphalt);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Asphalt2);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Road);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.RoadSeamlessTiles);

registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.TiledFloor2Green);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.TiledFloor2Yellow);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.TiledFloorBlack);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.TiledFloorBlue);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.TiledFloorRed);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.TiledFloor);

registerSoundForTile(SOUNDS_DIRT, TileType.Dirt, MapType.Cave);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Grass, MapType.Cave);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Grass2, MapType.Cave);

registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Dirt, MapType.Sewers);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Grass, MapType.Sewers);
registerSoundForTile(SOUNDS_HARD_SURFACE, TileType.Grass2, MapType.Sewers);

registerSoundForTile(SOUNDS_GRASS, TileType.Dirt, MapType.Stable);

registerSoundForTile(SOUNDS_SNOW, TileType.Grass, MapType.None, Holiday.None, Season.Winter);
registerSoundForTile(SOUNDS_SNOW, TileType.Grass, MapType.None, Holiday.Christmas, Season.Winter);
