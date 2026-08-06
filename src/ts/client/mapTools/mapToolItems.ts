import {
	changeTileTool, changeWallsTool, cloneEntitiesTool, colorEntitiesTool, moveEntitiesTool,
	placeEntitiesTool, removeEntitiesTool, walls
} from '../../common/entities';
import {
	colorableEntities, moveOnlyEntities, Placable, placeableFireEntities, placeableHouseEntities
} from '../../common/entities/entitiesCategories';
import {
	editableWallsHouse, editorTiles, houseTiles, PlaceableTiles, PlaceableWalls
} from '../../common/interfaces/interfaces';
import { includes, sample } from '../../common/utils';

export const enum MapTool {
	None,
	Tile,
	Wall,
	Place,
	Move,
	Clone,
	Remove,
	Recolor,
}

export const enum MapToolScope {
	None,
	House,
	Fire,
	Editor,
}

const heldTools = new Map<number, MapTool>([
	[changeTileTool.type, MapTool.Tile],
	[changeWallsTool.type, MapTool.Wall],
	[placeEntitiesTool.type, MapTool.Place],
	[moveEntitiesTool.type, MapTool.Move],
	[cloneEntitiesTool.type, MapTool.Clone],
	[removeEntitiesTool.type, MapTool.Remove],
	[colorEntitiesTool.type, MapTool.Recolor],
]);

interface VariantPosition {
	group: number;
	variant: number;
}

const variantPositions = new Map<number, VariantPosition>();
const houseTypes = new Set<number>();

placeableHouseEntities.forEach(({ types }) => types.forEach(type => houseTypes.add(type)));
colorableEntities.forEach(({ variants }, group) => variants.forEach(({ randoms }, variant) => randoms.forEach(type => {
	houseTypes.add(type);
	if (!variantPositions.has(type)) {
		variantPositions.set(type, { group, variant });
	}
})));

const byName = (a: Placable, b: Placable) => a.name.localeCompare(b.name);

export const houseObjects = [...placeableHouseEntities].sort(byName);
export const fireObjects = placeableFireEntities;
const editorWalls: PlaceableWalls[] = walls.filter(w => !!w).map(w => ({ type: w!.type, name: w!.name }));

export function getHeldMapTool(hold: number | undefined) {
	return hold && heldTools.get(hold) || MapTool.None;
}

export function getToolTiles(scope: MapToolScope): PlaceableTiles[] {
	return scope === MapToolScope.Editor ? editorTiles : houseTiles;
}

export function getToolWalls(scope: MapToolScope): PlaceableWalls[] {
	return scope === MapToolScope.Editor ? editorWalls : editableWallsHouse;
}

export function isHouseObject(type: number) {
	return houseTypes.has(type);
}

export function isMoveOnlyObject(type: number) {
	return includes(moveOnlyEntities, type);
}

export function hasVariants(type: number) {
	const position = variantPositions.get(type);
	return !!position && colorableEntities[position.group].variants.length > 1;
}

export function getNextVariant(type: number, reverse: boolean) {
	const position = variantPositions.get(type);

	if (!position)
		return type;

	const { variants } = colorableEntities[position.group];
	const index = (position.variant + (reverse ? variants.length - 1 : 1)) % variants.length;
	return sample(variants[index].randoms);
}

export function rerollVariant(type: number) {
	const position = variantPositions.get(type);
	return position ? sample(colorableEntities[position.group].variants[position.variant].randoms) : type;
}
