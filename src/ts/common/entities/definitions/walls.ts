import * as sprites from '../../../generated/sprites';
import { Entity, WallType, MixinEntity, EntityFlags, ServerFlags } from '../../interfaces/interfaces';
import { rect } from '../../rect';
import { mixDrawWall, mixMinimap, mixFlags, mixServerFlags, mixColliderRect, mixDrawSeasonal, mixOrder } from '../mixins';
import { registerMix, doodad, n } from '../register';

// walls

export type Walls = ReturnType<typeof createWalls>;

export const walls: (Walls | undefined)[] = [];
export const wallThickness = 5;
export const wallTypesEntities: Entity['type'][] = [];


function createWalls(baseName: string, spriteFull: sprites.ColorExtra[], spritesHalf: sprites.ColorExtra[], type: WallType) {
	function wall(name: string, index: number, ox: number, oy: number, oy2: number, ...other: MixinEntity[]) {
		return registerMix(name,
			mixDrawWall(spriteFull[index], spritesHalf[index], ox, oy, oy2),
			mixMinimap(0x503d45ff, rect(0, 0, 1, 1)),
			mixFlags(EntityFlags.StaticY | EntityFlags.SeeThrough),
			mixServerFlags(ServerFlags.DoNotSave),
			...other);
	}

	function wallShort(name: string, index: number, ox: number, _oy: number, oy2: number, ...other: MixinEntity[]) {
		return doodad(name, spritesHalf[index], ox, oy2, 0,
			mixMinimap(0x503d45ff, rect(0, 0, 1, 1)),
			mixFlags(EntityFlags.StaticY),
			mixServerFlags(ServerFlags.DoNotSave),
			...other);
	}

	const wallThickness = 8;
	const wallOffsetX = wallThickness / 2;
	const wallOffsetY = 18;
	const wallOffsetFullY = 81;
	const wallHCollider = mixColliderRect(-16, -6, 32, 6);
	const wallVCollider = mixColliderRect(-10, -15, 20, 30);

	const wallH = wall(
		n(`${baseName}-h`), 16, (32 - wallThickness) / 2, wallOffsetFullY, wallOffsetY, wallHCollider);

	const wallHShort = wallShort(
		n(`${baseName}-h-short`), 16, (32 - wallThickness) / 2, wallOffsetFullY, wallOffsetY, wallHCollider);

	const wallV = wall(
		n(`${baseName}-v`), 17, wallOffsetX, wallOffsetFullY + 3, wallOffsetY + 3, wallVCollider);

	const wallVShort = wallShort(
		n(`${baseName}-v-short`), 17, wallOffsetX, wallOffsetFullY + 3, wallOffsetY + 3, wallVCollider);

	const wallCutL = doodad(
		n(`${baseName}-cut-l`), spriteFull[18], (32 - wallThickness) / 2, wallOffsetFullY, 0,
		wallHCollider,
		mixFlags(EntityFlags.StaticY),
		mixServerFlags(ServerFlags.DoNotSave));

	const wallCutR = doodad(
		n(`${baseName}-cut-r`), spriteFull[19], (32 - wallThickness) / 2, wallOffsetFullY, 0,
		wallHCollider,
		mixFlags(EntityFlags.StaticY),
		mixServerFlags(ServerFlags.DoNotSave));

	const wallCorners = [
		// top right bottom left
		wall(n(`${baseName}-00`), 0, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 0 0
		wall(n(`${baseName}-01`), 1, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 0 1
		wall(n(`${baseName}-02`), 2, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 1 0
		wall(n(`${baseName}-03`), 3, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 1 1
		wall(n(`${baseName}-04`), 4, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 0 0
		wall(n(`${baseName}-05`), 5, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 0 1
		wall(n(`${baseName}-06`), 6, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 1 0
		wall(n(`${baseName}-07`), 7, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 1 1
		wall(n(`${baseName}-08`), 8, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 0 0
		wall(n(`${baseName}-09`), 9, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 0 1
		wall(n(`${baseName}-10`), 10, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 1 0
		wall(n(`${baseName}-11`), 11, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 1 1
		wall(n(`${baseName}-12`), 12, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 0 0
		wall(n(`${baseName}-13`), 13, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 0 1
		wall(n(`${baseName}-14`), 14, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 1 0
		wall(n(`${baseName}-15`), 15, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 1 1
	];

	const wallCornersShort = [
		// top right bottom left
		wallShort(n(`${baseName}-00-short`), 0, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 0 0
		wallShort(n(`${baseName}-01-short`), 1, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 0 1
		wallShort(n(`${baseName}-02-short`), 2, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 1 0
		wallShort(n(`${baseName}-03-short`), 3, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 0 1 1
		wallShort(n(`${baseName}-04-short`), 4, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 0 0
		wallShort(n(`${baseName}-05-short`), 5, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 0 1
		wallShort(n(`${baseName}-06-short`), 6, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 1 0
		wallShort(n(`${baseName}-07-short`), 7, wallOffsetX, wallOffsetFullY, wallOffsetY), // 0 1 1 1
		wallShort(n(`${baseName}-08-short`), 8, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 0 0
		wallShort(n(`${baseName}-09-short`), 9, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 0 1
		wallShort(n(`${baseName}-10-short`), 10, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 1 0
		wallShort(n(`${baseName}-11-short`), 11, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 0 1 1
		wallShort(n(`${baseName}-12-short`), 12, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 0 0
		wallShort(n(`${baseName}-13-short`), 13, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 0 1
		wallShort(n(`${baseName}-14-short`), 14, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 1 0
		wallShort(n(`${baseName}-15-short`), 15, wallOffsetX, wallOffsetFullY, wallOffsetY), // 1 1 1 1
	];
	const wallTypes: Entity['type'][] = [];

	const containsWallType = (wallType: Entity['type']): boolean => {
		return wallTypes.includes(wallType);
	};
	const isXAxis = (wallType: Entity['type']): boolean => {
		const hWalls = [wallH.type, wallHShort.type, wallCutL.type, wallCutR.type];
		return hWalls.includes(wallType);
	};
	const isYAxis = (wallType: Entity['type']): boolean => {
		const vWalls = [wallV.type, wallVShort.type];
		return vWalls.includes(wallType);
	};


	const addWallType = (type: Entity['type']) => {
		wallTypes.push(type);

		if (!wallTypesEntities.includes(type)) {
			wallTypesEntities.push(type);
		} else {
			DEVELOPMENT && console.error(`Wall type ${type} has already been added to other Wall object this can cause issues!`);
		}
	};
	addWallType(wallVShort.type);
	addWallType(wallHShort.type);
	addWallType(wallCutL.type);
	addWallType(wallCutR.type);
	addWallType(wallH.type);
	addWallType(wallV.type);
	for (const corner of wallCorners) {
		addWallType(corner.type);
	}
	for (const cornerShort of wallCornersShort) {
		addWallType(cornerShort.type);

	}

	const that = {
		wallH, wallHShort, wallV, wallVShort,
		wallCutL, wallCutR, wallCorners, wallCornersShort,
		spriteFull, spritesHalf, containsWallType, type, isXAxis, isYAxis, name: baseName };

	if (walls[type]) {
		DEVELOPMENT && console.error('Trying to add already existing wall!');
	} else {
		walls[type] = that;
	}

	return that;
}

export const woodenWalls = createWalls('wall', sprites.wall_wood_full, sprites.wall_wood_half, WallType.Wood);
export const stoneWalls = createWalls('wall-stone', sprites.wall_stone_full, sprites.wall_stone_half, WallType.Stone);
export const saloonWalls = createWalls('wall-saloon', sprites.wall_saloon_full, sprites.wall_saloon_half, WallType.Saloon);
//export const metalWalls = createWalls('wall-metal', sprites.wall_metal_full, sprites.wall_metal_half, WallType.Metal);
export const interiorWalls = createWalls('wall-interior', sprites.wall_interior_full, sprites.wall_interior_half, WallType.Interior);
export const interiorWalls2 = createWalls('wall-interior2', sprites.wall_interior2_full, sprites.wall_interior2_half, WallType.Interior2);
export const woodboardWalls = createWalls('wall-woodboards1', sprites.wall_woodboards1_full, sprites.wall_woodboards1_half, WallType.Woodboard);
export const woodboard2Walls = createWalls('wall-woodboards2', sprites.wall_woodboards2_full, sprites.wall_woodboards2_half, WallType.Woodboard2);
export const stableWalls = createWalls('wall-stable', sprites.wall_stable_full, sprites.wall_stable_half, WallType.Stable);
export const interiorWalls3 = createWalls('wall-interior3', sprites.wall_interior3_full, sprites.wall_interior3_half, WallType.Interior3);
export const rustyWalls = createWalls('wall-rusty', sprites.wall_rusty_full, sprites.wall_rusty_half, WallType.Rusty);
export const shelterWalls = createWalls('wall-shelter', sprites.wall_shelter_full, sprites.wall_shelter_half, WallType.Shelter);


// stone wall (old)

export const stoneWallFull = doodad(n('stone-wall-full'), sprites.stone_wall_full, 38, 22, 0,
	mixColliderRect(-38, -4, 76, 6));

// stone wall

const stoneWallMinimapColor = 0x9b9977ff;
const stoneWallMinimapColorGray = 0x7f8886ff;

export const stoneWallPole1 = registerMix(n('stone-wall-pole-1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_pole1, dx: 7, dy: 20, palette: 0 },
		winter: { sprite: sprites.stone_wall_winter_pole1, dx: 8, dy: 21, palette: 0 },
	}),
	mixColliderRect(-7, -6, 14, 12, false),
	mixMinimap(stoneWallMinimapColor, rect(0, 0, 1, 1)),
	mixOrder(1));

export const stoneWallBeamH1 = registerMix(n('stone-wall-beam-h-1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_horizontal1, dx: 25, dy: 17, palette: 0 },
		winter: { sprite: sprites.stone_wall_winter_horizontal1, dx: 25, dy: 20, palette: 0 },
	}),
	mixColliderRect(-25, -6, 50, 12, false),
	mixMinimap(stoneWallMinimapColor, rect(0, 0, 2, 1)));

export const stoneWallBeamV1 = registerMix(n('stone-wall-beam-v-1'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_vertical1, dx: 5, dy: 8, palette: 0 },
		winter: { sprite: sprites.stone_wall_winter_vertical1, dx: 5, dy: 8, palette: 0 },
	}),
	mixColliderRect(-7, 0, 14, 48, false),
	mixMinimap(stoneWallMinimapColor, rect(0, 0, 1, 2)),
	mixOrder(2));

export const stoneWallPole1gray = registerMix(n('stone-wall-pole-1gray'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_pole1, dx: 7, dy: 20, palette: 1 },
		winter: { sprite: sprites.stone_wall_winter_pole1, dx: 8, dy: 21, palette: 0 },
	}),
	mixColliderRect(-7, -6, 14, 12, false),
	mixMinimap(stoneWallMinimapColorGray, rect(0, 0, 1, 1)),
	mixOrder(1));

export const stoneWallBeamH1gray = registerMix(n('stone-wall-beam-h-1gray'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_horizontal1, dx: 25, dy: 17, palette: 1 },
		winter: { sprite: sprites.stone_wall_winter_horizontal1, dx: 25, dy: 20, palette: 0 },
	}),
	mixColliderRect(-25, -6, 50, 12, false),
	mixMinimap(stoneWallMinimapColorGray, rect(0, 0, 2, 1)));

export const stoneWallBeamH1gray2 = doodad(n('stone-wall-beam-h-1gray2'), sprites.stone_wall_horizontal2, 25, 17, 1,
	mixColliderRect(-25, -6, 50, 12, false));

export const stoneWallBeamV1gray = registerMix(n('stone-wall-beam-v-1gray'),
	mixDrawSeasonal({
		summer: { sprite: sprites.stone_wall_vertical1, dx: 5, dy: 8, palette: 1 },
		winter: { sprite: sprites.stone_wall_winter_vertical1, dx: 5, dy: 8, palette: 0 },
	}),
	mixColliderRect(-7, 0, 14, 48, false),
	mixMinimap(stoneWallMinimapColorGray, rect(0, 0, 1, 2)),
	mixOrder(2));
