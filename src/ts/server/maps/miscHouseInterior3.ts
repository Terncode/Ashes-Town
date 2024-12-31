import * as fs from 'fs';
import { pathTo } from '../paths';
//import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from './utils/mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, WallType, ServerFlags } from '../../common/interfaces/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { LightController, UpdateController } from '../controllers';
//import { give, createSign } from '../controllerUtils';
//import { holdItem, unholdItem } from '../playerUtils';
import { hasFlag, random } from '../../common/utils';
import { Holiday, MapType, Season } from '../../common/interfaces/commonInterfaces';
import { createCoolDownGive } from '../controllerUtils';
import { setFacingRight, setOverrideZ } from '../../common/entities/entityUtils';
import { mainMinimapMap } from './utils/minimap';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'mischouseinterior3.json'), 'utf8'));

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
		add(entities.bloodSink(11.25, 5.25));
		add(setOverrideZ(entities.jackoOnNoCollider(14.094, 12.75), 37));
	}
}

function updateMisc3MapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createHouseInterior3(world: World): ServerMap {
	const map = createServerMap(
		'mischouseinterior3', MapType.House, 2, 2, mainMinimapMap(91, 109, world.holiday),
		TileType.None, MapUsage.Public, world
	);

	map.spawnArea = rect(4.25, 11, 1.5, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('mischouseinterior3', rect(4.25, 11, 1.5, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	map.controllers.push(new LightController(world, map));
	map.controllers.push(new UpdateController(map));

	const topWall = 5;
	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	wallController.top = 5;

	if (wallController.toggleWall) {
		for (let x = 1; x < 15; x++) {
			wallController.toggleWall(x, topWall, true, WallType.Woodboard2);
			if (x !== 4 && x !== 5) {
				wallController.toggleWall(x, 13, true, WallType.Woodboard2);
			}
			//bedroom kitchen doors
			if (x !== 4 &&  x !== 5 &&  x !== 11 &&  x !== 12) {
				wallController.toggleWall(x, 9, true, WallType.Woodboard2);
			}
		}
		//kitchen wall
		for (let y = topWall; y < 13; y++) {
			if (y !== 10 && y !== 11) {
				wallController.toggleWall(10, y, false, WallType.Woodboard2);
			}
			//toilet wall
			for (let y = topWall; y < 6; y++) {
				wallController.toggleWall(6, y, false, WallType.Woodboard2);
			}
			for (let y = 7; y < 13; y++) {
				if (y !== 10 && y !== 11 && y !== 12) {
					wallController.toggleWall(6, y, false, WallType.Woodboard2);
				}
			}

			for (let y = topWall; y < 13; y++) {
				wallController.toggleWall(1, y,  false, WallType.Woodboard2);
				wallController.toggleWall(15, y, false, WallType.Woodboard2);
			}
		}
	}

	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

	add(entities.fridgeHugeOldFront(13.969, 6.25));
	add(setFacingRight(setOverrideZ(entities.drinkWorldMug(12.344, 12.792), 48))).interact = createCoolDownGive(entities.mug1Inv.type);
	add(entities.benchtableTableRuinedSmaller(13.15625, 12.75));
	add(entities.benchtableTaburet (11.59375, 10.625));
	add(entities.benchtableTaburet (14.09375, 10.375));
	add(entities.window8broken(2.40625, 5.125));
	add(entities.toilet1ruined(8.53125, 5.25));
	add(entities.sink1ruined(7.15625, 5.375));
	add(entities.bathRuinedSide(6.625, 8.5));
	add(setOverrideZ(entities.radio1(12.688, 5.292), 22));
	add(setOverrideZ(entities.plateGray(12.344, 5.292), 17));
	add(setOverrideZ(entities.plateGray(12.688, 12.792), 47));

	add(entities.floorhanger(3.4375, 12.25));
	add(entities.floorlamp(9.46875, 5.375));
	add(setOverrideZ(entities.tablefan1(14.344, 9.792), 22));
	add(entities.tumbaB(13.5, 9.75));
	add(entities.benchtableBench(7.78125, 11.625));

	add(entities.painting2 (7.375, 5.125));
	//add(entities.clock1(6.40625, 3.125));

	add(entities.saloonCabinet2(4.9375, 5.625));
	add(entities.cabinetGlass2ruined1(4.9375, 5.625));

	add(entities.bedDoubleLeft(2.21875, 5.25));
	add(entities.shelf1(11.28125, 5.167));
	add(entities.oven(10.6875, 5.25));
	add(entities.kitchensink1(11.625, 5.25));
	add(entities.kitchencabinet2(12.5625, 5.25));
	add(entities.pan2(11.063, 5.375));

	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

	const addSpookyWindow = (x: number, y: number) => {
		const spook = add(entities.halloweenWindow(x, y));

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
	addSpookyWindow(2.40625, 5.125);

	wallController.lockOuterWalls = true;

	add(entities.trigger3x1(5, 12.75)).trigger = (_, client) => goToMap(world, client, 'main', 'mischouseinterior3exit');

	if (DEVELOPMENT || MAPDEV) {
		addSpawnPointIndicators(world, map);
	}

	updateMisc3MapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateMisc3MapSeason;

	return map;
}
