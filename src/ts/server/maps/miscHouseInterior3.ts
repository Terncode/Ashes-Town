import * as fs from 'fs';
import { pathTo } from '../paths';
//import { sample } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { WallController } from '../controllers';
import { TileType, MapType, WallType, ServerFlags, Holiday } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { give } from '../controllerUtils';
import { LightController, UpdateController } from '../controllers';
//import { give, createSign } from '../controllerUtils';
//import { holdItem, unholdItem } from '../playerUtils';
import { random } from 'lodash';
import { hasFlag } from '../../common/utils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'boatrentals.json'), 'utf8'));

function removeSeasonalObjects(world: World, map: ServerMap) {
	const remove: ServerEntity[] = [];

	for (const region of map.regions) {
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

function addSeasonalObjects(world: World, map: ServerMap, holiday: Holiday) {
	const isHalloween = holiday === Holiday.Halloween;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	if (isHalloween) {
		add(entities.bloodSink(11.28125, 0.25));
		add(entities.jackoStable3(14.09375, 8.417));
	}
}

export function updateMisc3MapSeason(world: World, map: ServerMap, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createHouseInterior3(world: World): ServerMap {
	const map = createServerMap('mischouseinterior3', MapType.House, 2, 1, TileType.None, MapUsage.Public);

	map.spawnArea = rect(4.25, 6, 1.5, 1);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('mischouseiniterior3', rect(4.25, 6, 1.5, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);

	map.controllers.push(new LightController(world, map));
	map.controllers.push(new UpdateController(map));

	const topWall = 0;
	const wallController = new WallController(world, map);
	map.controllers.push(wallController);
	//wallController.top = 3;

	if (wallController.toggleWall) {
		for (let x = 1; x < 15; x++) {
			wallController.toggleWall(x, topWall, true, WallType.Woodboard2);
			//entrance
			if (x === 6 || x === 9) {
				wallController.toggleWall(x, 2, true, WallType.Woodboard2);
			}
			if (x !== 4 && x !== 5) {
				wallController.toggleWall(x, 8, true, WallType.Woodboard2);
			}
			//bedroom kitchen doors
			if (x !== 4 &&  x !== 5 &&  x !== 11 &&  x !== 12) {
				wallController.toggleWall(x, 4, true, WallType.Woodboard2);
			}
		}
			//kitchen wall
			for (let y = topWall; y < 8; y++) {
				if (y !== 5 && y !== 6) {
				wallController.toggleWall(10, y, false, WallType.Woodboard2);
			}
			//toilet wall
			for (let y = topWall; y < 2; y++) {
					wallController.toggleWall(6, y, false, WallType.Woodboard2);
			}
			for (let y = 8; y < 14; y++) {
				if (y !== 10 && y !== 11 && y !== 12) {
					wallController.toggleWall(6, y, false, WallType.Woodboard2);
				}
			}

			for (let y = topWall; y < 14; y++) {
				wallController.toggleWall(1, y,  false, WallType.Woodboard2);
				wallController.toggleWall(15, y, false, WallType.Woodboard2);
			}
		}
	}

	wallController.lockOuterWalls = true;
	wallController.lockAllWalls = true;

	add(entities.fridge2(13.969, 0.75));
	add(entities.mug1Tall1(12.375, 8.5));
	add(entities.benchtableTableRuinedSmaller(13.15625, 7.75));
	add(entities.benchtableTaburet (11.59375, 6));
	add(entities.benchtableTaburet (14.09375, 5.375));
	add(entities.window8broken(2.40625, 0.125));
	add(entities.toilet1ruined(8.53125, 0.25));
	add(entities.sink1ruined(7.15625, 0.375));
	add(entities.radio1tall2(12.6875, 1.125));
	add(entities.bowlplacedTall1(12.03125, 1));
	add(entities.bowlplacedTall2(12.375, 7.875));

	add(entities.floorhanger(3.4375, 7.25));
	add(entities.floorlamp(9.46875, 0.375));
	add(entities.tablefan1tall(14.34375, 4.834));
	add(entities.tumbaB(13.5, 4.75));
	add(entities.benchtableBench(7.78125, 6.625));

	add(entities.painting2 (7.375, 0.125));
	//add(entities.clock1(6.40625, 3.125));

	add(entities.salooncabinet2(4.9375, 0.625));
	add(entities.cabinetglass2ruined1(4.9375, 0.625));

	add(entities.bed3Left(2.21875, 0.25));
	add(entities.shelf1(11.28125, 0.167));
	add(entities.oven(10.6875, 0.25));
	add(entities.kitchensink1(11.65625, 0.25));
	add(entities.kitchencabinet2(12.59375, 0.25));
	add(entities.pan2(11.063, 0.375)).interact = give(entities.pan2.type);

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
	addSpookyWindow(2.40625, 0.125);

	wallController.lockOuterWalls = true;

	add(entities.trigger3x1(5, 7.75)).trigger = (_, client) => goToMap(world, client, '', 'mischouseinterior3exit');

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	updateMisc3MapSeason(world, map, world.holiday);

	return map;
}
