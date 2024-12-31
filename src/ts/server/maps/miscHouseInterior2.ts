import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController, LightController, UpdateController } from '../controllers';
import { TileType, WallType, ServerFlags } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { hasFlag, random } from '../../common/utils';
import { Season, Holiday, MapType } from '../../common/interfaces/commonInterfaces';
import { setFacingRight, setOverrideZ } from '../../common/entities/entityUtils';
import { createCoolDownGive } from '../controllerUtils';
import { mainMinimapMap } from './utils/minimap';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'mischouse1.json'), 'utf8'));

function removeSeasonalObjects(world: World, map: ServerMap) {
	const remove: ServerEntity[] = [];

	for (const region of map.__regions) {
		for (const entity of region.entities) {
			if (hasFlag(entity.serverFlags, ServerFlags.Seasonal)) {
				remove.push(entity);
			}
		}
	}

	for (const entity of remove) {
		world.removeEntity(entity, map);
	}
}

function addSeasonalObjects(world: World, map: ServerMap, _season: Season, holiday: Holiday) {
	const isHalloween = holiday === Holiday.Halloween;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	if (isHalloween) {
		add(entities.bloodSink(9.96875, 3.375));
		add(entities.jackoOn(2.125, 9.625));
	}
}

export function updateMisc2MapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createHouseInterior2(world: World): ServerMap {
	const map = createServerMap(
		'mischouseinterior2', MapType.House, 2, 2, mainMinimapMap(345, 174, world.holiday),
		TileType.None, MapUsage.Public, world
	);

	map.spawnArea = rect(7.25, 12, 1.5, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('mischouseinterior2', rect(7.25, 12, 1.5, 1));

	map.controllers.push(new LightController(world, map));
	map.controllers.push(new UpdateController(map));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	add(entities.fridgeHugeOldFront(7, 4.25));
	add(setOverrideZ(entities.teapot1(9.188, 3.417), 19)).interact = createCoolDownGive(entities.teapot1heldFree.type);
	add(entities.benchtableTableRuinedSmallerB(3.4375, 13.292));
	add(entities.benchtableTaburetB (4.8125, 7.375));
	add(entities.benchtableTaburetB (2.4375, 5.625));
	//add(entities.window8broken(4.15625, 3.125));

	add(setOverrideZ(entities.drinkWorldSparkleCola(4.188, 13.375), 41));
	add(setFacingRight(setOverrideZ(entities.drinkWorldMug(9.469, 3.417), 6))).interact = createCoolDownGive(entities.mug1Inv.type);
	add(setOverrideZ(entities.drinkWorldMug(9.563, 3.458), 18)).interact = createCoolDownGive(entities.mug1Inv.type);

	add(entities.bathRuined(15.25, 3.625));
	add(entities.toiletRuinedSide2(15.1875, 5));
	add(entities.sink1ruined(13.09375, 3.25));
	add(setOverrideZ(entities.radio1(3.531, 3.917), 21));
	add(entities.tumba(2.84375, 3.875));
	add(entities.benchtableTableRuinedB(2.75, 8.375));
	add(setOverrideZ(entities.plateGray(3.813, 8.417), 35));
	add(setOverrideZ(entities.plateGray(2.688, 8.417), 51));

	add(entities.floorhanger(9.4375, 13.125));
	add(entities.sofa3(3.5, 9.375));
	add(setOverrideZ(entities.tvSmallBackNoCollider(3.469, 13.334), 26));
	add(entities.floorlamp(6.5, 9.5));
	add(entities.nightstand2(12.09375, 9.542));
	add(entities.collider1x1nofly(10.46875, 8.875));

	add(entities.painting2 (12.4375, 3.125));
	//add(entities.clock1(6.40625, 3.125));

	add(entities.saloonCabinet2(4.9375, 3.875));
	add(entities.cabinetGlass2ruined1(4.9375, 3.875));

	add(entities.bed2Up(10.813, 9.25));
	add(entities.bed2Up(15.188, 9.25));
	add(entities.alarmclock(11.625, 9.75));
	add(entities.clock2(8.438, 3.125));
	add(entities.shelf1(2.3125, 3.125));
	add(entities.oven(11.28125, 3.375));
	add(entities.kitchensink1(10.34375, 3.375));
	add(entities.kitchencabinet1(8.46875, 3.375));
	add(entities.kitchencabinet1(9.40625, 3.375));

	add(entities.wallhole1(1.75, 3.125));
	add(entities.wallhole2(15.4375, 3.125));

	const topWall = 3;
	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.top = 3;

	if (wallController.toggleWall) {
		for (let x = 1; x < 16; x++) {
			wallController.toggleWall(x, topWall, true, WallType.Interior);
			//entrance
			if (x !== 7 && x !== 8) {
				wallController.toggleWall(x, 14, true, WallType.Interior);
			}
			//bedroom kitchen doors
			for (let x = 1; x < 16; x++) {
				if (x !== 1 &&  x !== 2 &&  x !== 3 &&  x !== 4 &&  x !== 5 &&  x !== 7 &&  x !== 8 && x !== 13) {
					wallController.toggleWall(x, 7, true, WallType.Interior);
				}
			}
			//bedroom doors
			if (x !== 7 &&  x !== 8 && x !== 13) {
				wallController.toggleWall(x, 9, true, WallType.Interior);
			}
		}
		//toilet wall
		for (let y = topWall; y < 7; y++) {
			wallController.toggleWall(12, y, false, WallType.Interior);
		}
		//bedroom wall
		for (let y = 9; y < 14; y++) {
			wallController.toggleWall(10, y, false, WallType.Interior);
		}
		//living room wall
		for (let y = topWall; y < 9; y++) {
			if (y !== 5 && y !== 10 && y !== 11) {
				wallController.toggleWall(6, y, false, WallType.Interior);
			}
		}
		//entrance room
		for (let y = 9; y < 14; y++) {
			if (y !== 10 && y !== 11 && y !== 12) {
				wallController.toggleWall(6, y, false, WallType.Interior);
			}
		}

		for (let y = topWall; y < 14; y++) {
			wallController.toggleWall(1, y, false, WallType.Interior);
			wallController.toggleWall(map.width, y, false, WallType.Interior);
		}
	}

	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

	add(entities.trigger3x1(8, 13.25)).trigger = (_, client) => goToMap(world, client, 'main', 'mischouseinterior2exit');

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	const addSpookyWindow = (x: number, y: number) => {
		const spook = add(entities.halloweenWindow2(x, y));

		let timer = 5;
		let removetimer = -1;

		spook.serverUpdate = delta => {
			timer -= delta;
			removetimer -= delta;

			if (timer < 0) {
				add(spook);
				removetimer = 1;
				timer = 999;
			}

			if (removetimer < 0) {
				remove(spook);
				removetimer = 999;
				timer = random(1200, 1500, true);
			}
		};

	};
	addSpookyWindow(10.3125, 3.125);

	updateMisc2MapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateMisc2MapSeason;
	return map;
}
