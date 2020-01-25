import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createstableKitty, pickConfetti, createstableKittyXmas } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, ServerFlags, Holiday } from '../../common/interfaces';
import { rect } from '../../common/rect';
import { stableDoorAnimation } from '../../common/entities';
import { give } from '../controllerUtils';
import { holdItem } from '../playerUtils';
import { setEntityAnimation } from '../entityUtils';
import * as entities from '../../common/entities';
import * as ctrl from '../controllers';
import { point, hasFlag } from '../../common/utils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable2new.json'), 'utf8'));

export function createStable2Map(world: World): ServerMap {
	const map = createServerMap('stable2', MapType.Stable, 7, 7, TileType.None, MapUsage.Public);

	function addEntities(entities: ServerEntity[]) {
		return entities.map(add);
	}

	map.spawnArea = rect(25, 23, 5, 4);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor2', rect(27, 32.5, 1, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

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

	function addSeasonalObjects(holiday: Holiday) {
		const isNewYears = holiday === Holiday.NewYears;
		const isChristmas = holiday === Holiday.Christmas;
	
		if (isChristmas) {
			//stableKittyxmas
			addEntities(createstableKittyXmas([
				point(4.75, 12),
				point(4.75, 17),
				point(7.375, 15.7),
				point(8.5, 15),
				point(12.59, 10.5),
				point(22.75, 10.5),
				point(23, 14.75),
				point(18, 14.75),
				point(16.5, 21),
				point(16.5, 24),
				point(32, 27),
				point(21, 26),
				point(12, 27),
				point(10, 34),
				point(11.5, 36.5),
				point(18.25, 33),
				point(31, 33),
				point(34, 30),
				point(34.5, 34),
				point(42, 33),
				point(44, 36.5),
				point(51, 33),
				point(44, 33),
				point(42, 25),
				point(39.5, 22.25),
				point(33, 26),
				point(25, 22.25),
				point(16.5, 22.25),
				point(16, 20),
				point(4, 18.5),
				point(4.5, 17),
				point(4.75, 12),
			]));
			//left column
			add(entities.meshura2left (13.71875, 32.416666666666664));
			add(entities.meshura1 (13.96875, 32.083333333333336));
			add(entities.meshura1 (15, 32.083333333333336));
			add(entities.meshura1 (16, 32.083333333333336));
			add(entities.meshura1 (17, 32.083333333333336));
			add(entities.meshura1 (18, 32.083333333333336));
			add(entities.meshura1 (19, 32.083333333333336));
			add(entities.meshura2right (20.03125, 32.416666666666664));
	
			//right column
			add(entities.meshura2left (34.71875, 32.416666666666664));
			add(entities.meshura1 (34.96875, 32.083333333333336));
			add(entities.meshura1 (36, 32.083333333333336));
			add(entities.meshura1 (37, 32.083333333333336));
			add(entities.meshura1 (38, 32.083333333333336));
			add(entities.meshura1 (39, 32.083333333333336));
			add(entities.meshura1 (40, 32.083333333333336));
			add(entities.meshura2right (41.03125, 32.416666666666664));
		
			//kitchen
			add(entities.stableWallSide (3, 10.25));
			add(entities.stableWallSide (26, 10.25));
			add(entities.meshura1kitchen (3, 10.083333333333334));
			add(entities.meshura1kitchen (4, 10.083333333333334));
			add(entities.meshura1kitchen (5, 10.083333333333334));
			add(entities.meshura1kitchen (6, 10.083333333333334));
			add(entities.meshura1kitchen (7, 10.083333333333334));
			add(entities.meshura1kitchen (8, 10.083333333333334));
			add(entities.meshura1kitchen (9, 10.083333333333334));
			add(entities.meshura1kitchen (10, 10.083333333333334));
			add(entities.meshura1kitchen (11, 10.083333333333334));
			add(entities.meshura1kitchen (12, 10.083333333333334));
			add(entities.meshura1kitchen (13, 10.083333333333334));
			add(entities.meshura1kitchen (14, 10.083333333333334));
			add(entities.meshura1kitchen (15, 10.083333333333334));
			add(entities.meshura1kitchen (16, 10.083333333333334));
			add(entities.meshura1kitchen (17, 10.083333333333334));
			add(entities.meshura1kitchen (18, 10.083333333333334));
			add(entities.meshura1kitchen (19, 10.083333333333334));
			add(entities.meshura1kitchen (20, 10.083333333333334));
			add(entities.meshura1kitchen (21, 10.083333333333334));
			add(entities.meshura1kitchen (22, 10.083333333333334));
			add(entities.meshura1kitchen (23, 10.083333333333334));
			add(entities.meshura1kitchen (24, 10.083333333333334));
			add(entities.meshura1kitchen (25, 10.083333333333334));
			add(entities.stablexmastree2 (24.5, 11.25));
			add(entities.stablexmastreestump (24.5, 11.208333333333334));
			//add(entities.nameeeeeeeeee (aaaaaa, bbbbbb));

			add(entities.gingerbreadhouseTall (23.75, 14.5));
			add(entities.table1metal (23.75, 14.25));

			add(entities.neonOff (23, 10.125));
			add(entities.neonOff3 (25.1875, 16));
			add(entities.neonOff (29, 10.125));
			add(entities.neonOff (34, 10.125));
		} else {
			//stableKitty
			addEntities(createstableKitty([
				point(4.75, 12),
				point(4.75, 17),
				point(7.375, 15.7),
				point(8.5, 15),
				point(12.59, 10.5),
				point(22.75, 10.5),
				point(23, 14.75),
				point(18, 14.75),
				point(16.5, 21),
				point(16.5, 24),
				point(32, 27),
				point(21, 26),
				point(12, 27),
				point(10, 34),
				point(11.5, 36.5),
				point(18.25, 33),
				point(31, 33),
				point(34, 30),
				point(34.5, 34),
				point(42, 33),
				point(44, 36.5),
				point(51, 33),
				point(44, 33),
				point(42, 25),
				point(39.5, 22.25),
				point(33, 26),
				point(25, 22.25),
				point(16.5, 22.25),
				point(16, 20),
				point(4, 18.5),
				point(4.5, 17),
				point(4.75, 12),
			]));
			add(entities.neon1 (23, 10.125));
			add(entities.neon3 (24.78125, 16));
			add(entities.neon1 (29, 10.125));
			add(entities.neon1 (34, 10.125));
		}

		if (isNewYears) {
			add(entities.newYearBanner (16.5, 23));

			add(entities.confetti4 (5.28125, 15.666666666666666));
			add(entities.confetti4 (5.15625, 12));
			add(entities.confettiPile3 (5.46875, 11.75));
			add(entities.confetti2 (10.84375, 13.666666666666666));
			add(entities.confetti4 (11.28125, 14.125));
			add(entities.confetti4 (14.46875, 13.916666666666666));
			add(entities.confettiPile1 (8.34375, 10.5));
			add(entities.confetti2 (18.0625, 12.708333333333334));
			add(entities.confetti4 (20.4375, 14.875));
			add(entities.confetti1 (30.71875, 15.125));
			add(entities.confetti3 (30.75, 12.583333333333334));
			add(entities.confettiPile3 (28.84375, 13.458333333333334));
			add(entities.confetti4 (33.6875, 13.875));
			add(entities.confetti4 (48.125, 11.958333333333334));
			add(entities.confetti4 (4.75, 23.416666666666668));
			add(entities.confettiPile3 (5.5, 17.166666666666668));
			add(entities.confetti1 (9.5625, 23.375));
			add(entities.confetti4 (9.28125, 18.208333333333332));
			add(entities.confetti4 (14.8125, 18.5));
			add(entities.confetti1 (16.21875, 22.333333333333332));
			add(entities.confetti3 (30.4375, 16.583333333333332));
			add(entities.confetti5 (27.46875, 17.5));
			add(entities.confetti1 (36.03125, 23.208333333333332));
			add(entities.confetti2 (32.625, 23.791666666666668));
			add(entities.confetti3 (38.46875, 22.958333333333332));
			add(entities.confettiPile2 (33.21875, 17.75));
			add(entities.confettiPile2 (38.21875, 16.375));
			add(entities.confetti1 (42.625, 23.125));
			add(entities.confetti1 (47.71875, 17.916666666666668));
			add(entities.confetti4 (47.375, 23));
			add(entities.confettiPile3 (44.90625, 23.083333333333332));
			add(entities.confetti2 (11.28125, 27.583333333333332));
			add(entities.confetti3 (12.25, 24.583333333333332));
			add(entities.confetti1 (23.78125, 24.458333333333332));
			add(entities.confetti2 (22.46875, 27.5));
			add(entities.confetti3 (21.875, 24.416666666666668));
			add(entities.confetti1 (32.78125, 27.375));
			add(entities.confetti2 (44.875, 28.083333333333332));
			add(entities.confetti4 (43.96875, 25.541666666666668));
			add(entities.confetti1 (7.53125, 33));
			add(entities.confettiPile2 (6.6875, 32.333333333333336));
			add(entities.confetti3 (12.65625, 32.833333333333336));
			add(entities.confetti3 (11.1875, 33.791666666666664));
			add(entities.confetti3 (10.90625, 32.791666666666664));
			add(entities.confetti5 (8.28125, 39.458333333333336));
			add(entities.confetti1 (21.40625, 33));
			add(entities.confetti3 (23.40625, 33.333333333333336));
			add(entities.confetti3 (22.8125, 39.416666666666664));
			add(entities.confetti1 (28.125, 39.666666666666664));
			add(entities.confettiPile1 (25.40625, 32.083333333333336));
			add(entities.confetti2 (33.15625, 32.791666666666664));
			add(entities.confetti3 (39.78125, 33.583333333333336));
			add(entities.confetti1 (44.5625, 32.75));
			add(entities.confetti4 (47.90625, 39.75));
			add(entities.confetti4 (40.21875, 39.791666666666664));
			add(entities.confetti4 (48.71875, 33.291666666666664));
			add(entities.confettiPile3 (50.1875, 32.75));
			add(entities.confetti1 (5.125, 42.625));
			add(entities.confetti3 (7.4375, 40.75));
			add(entities.confetti3 (4.5625, 41.875));
			add(entities.confettiPile2 (4.40625, 40.375));
			add(entities.confetti1 (9.96875, 40.958333333333336));
			add(entities.confetti3 (17.1875, 41));
			add(entities.confetti3 (16.28125, 40.166666666666664));
			add(entities.confettiPile2 (21.65625, 41.208333333333336));
			add(entities.confetti3 (31.53125, 40.25));
			add(entities.confetti3 (30.21875, 41.541666666666664));
			add(entities.confetti3 (30.5625, 42.791666666666664));
			add(entities.confetti5 (30.65625, 40.583333333333336));
			add(entities.confetti1 (38.84375, 40.583333333333336));
			add(entities.confetti3 (35.59375, 42.166666666666664));
			add(entities.confetti3 (32.34375, 42.125));
			add(entities.confetti1 (46.71875, 40.666666666666664));
			add(entities.confetti3 (45.0625, 41.5));
		}
	};

		function updateMainMapSeason(holiday: Holiday) {
			removeSeasonalObjects(world, map);
			addSeasonalObjects(holiday);
		
			for (const controller of map.controllers) {
				controller.initialize(world.now / 1000);
			}
		}

	//stable door
	const addStableDoor = (x: number, y: number) => {
		const entity = add(entities.stableDoor(x, y));
		const collider = add(entities.colliderStableDoor(x-0.875, y-0.15));
		const trigger1 = add(entities.triggerStableDoorTall(x-1, y-0.15));
		const trigger2 = add(entities.triggerStableDoor(x+1, y-0.15));
		const light = add(entities.stableDoorLight(x+1.25, y-2.5));
		const terminalOn = add(entities.terminalDoorOn(x-1.1875, y+.041666666666668));
	
		let boopDelay = 5;
		let closeDelay = 3;
		let lightDelay = 0;
		let closed = true;
	
		entity.boopY = 0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5;
		entity.boopX = -1.25 | -1.26 | -1.27 | -1.28 | -1.29;
		entity.boop = () => {
			if (closed && boopDelay < 0) {
				setTimeout(() => setEntityAnimation(entity, stableDoorAnimation.Opening), 500);
				remove(trigger1);
				remove(trigger2);
				remove(collider);
				add(light);
				add(terminalOn);
				lightDelay = 4;
				closeDelay = 3;
				closed = false;
				boopDelay = 5;
			}
		};
	
		entity.serverUpdate = delta => {
			closeDelay -= delta;
			boopDelay -= delta;
			lightDelay -= delta;
	
			if (!closed && closeDelay < 0) {
				closed = true;
				add(trigger1).trigger = (_, client) => world.kick(client, 'unstuck');
				add(trigger2).trigger = (_, client) => world.kick(client, 'unstuck');
				add(collider);
				setEntityAnimation(entity, stableDoorAnimation.Closing);
				closeDelay = 5;
			}
			if (lightDelay < 0) {
				remove(light);
				remove(terminalOn);
				setEntityAnimation(entity, stableDoorAnimation.Closed);
				lightDelay = 9999;
			}
		}
	}
	addStableDoor(29.5, 22);
	addStableDoor(39.5, 22);
	addStableDoor(8.5, 38);
	addStableDoor(27.5, 38);
	addStableDoor(38.5, 38);
	addStableDoor(47.5, 38);
	addStableDoor(39.5, 15);
	addStableDoor(49.5, 17);

	//extra triggers
	const addExtraTrigger = (x: number, y: number) => {
		const trigger = add(entities.triggerStableDoorTall(x, y));
		add(trigger).trigger = (_, client) => world.kick(client, 'unstuck');
	}
	addExtraTrigger(9.4375, 37.85);
	addExtraTrigger(40.4375, 14.85);

	//const addStableDoorOpen = (x: number, y: number) => {
	//	const entity = add(entities.stableDoor(x, y));
	//	setEntityAnimation(entity, stableDoorAnimation.Open);
	//};
	//addStableDoorOpen(16.5, 22);

	//walls
	add(entities.stableWallSecurityNoCover (38.625, 10));
	add(entities.stableWallSecurityNoCover (41.59375, 10));
	add(entities.stableWallSecurityNoCover (44.59375, 10));
	add(entities.stableWallSecurityNoCover (47.59375, 10));
	add(entities.stableWallSecurityNoCover (50.5625, 10));

	//kitty doors
	add(entities.stableWallKitty (27.5, 22));
	add(entities.stableKittyDoor1 (27.5, 22.0416666666667));
	add(entities.stableKittyDoor2 (27.65625, 21.7916666666667));
	add(entities.stableWallKitty (29.5, 38));
	add(entities.stableKittyDoor1 (29.5, 38.0416666666667));
	add(entities.stableKittyDoor2 (29.65625, 37.7916666666667));
	//add(entities.stableKittyDoor1 (16.5, 22));
	//add(entities.stableKittyDoor2 (16.5, 22));


	add(entities.stableWallArc (16.5, 22));
	add(entities.stableWallNoCover (4.5, 10));
	add(entities.stableWallNoCover (7.5, 10));
	add(entities.stableWallNoCover (10.5, 10));
	add(entities.stableWallNoCover (13.5, 10));
	add(entities.stableWallNoCover (16.5, 10));
	add(entities.stableWallNoCover (19.5, 10));
	add(entities.stableWallNoCover (22.5, 10));
	add(entities.stableWallNoCover (25.5, 10));
	add(entities.stableWallNoCover (28.5, 10));
	add(entities.stableWallNoCover (31.5, 10));
	add(entities.stableWallNoCover (34.5, 10));
	add(entities.stableWallSingleNoCover (36.5, 10));
	add(entities.stableWallSingle (14.5, 22));
	add(entities.stableWallSingle (7.5, 22));
	add(entities.stableWallSingle (6.5, 22));
	add(entities.stableWindowBig (11, 22));
	add(entities.stableWall (4.5, 22));
	add(entities.stableWindowBig (22, 22));
	add(entities.stableWallSingle (18.5, 22));
	//add(entities.stableWall (26.5, 22));
	add(entities.stableWallSingle (25.5, 22));
	add(entities.stableWallSingle (26.5, 22));
	add(entities.stableWall (35.5, 22));
	add(entities.stableWallSingle (37.5, 22));
	add(entities.stableWall (32.5, 22));
	add(entities.stableWall (44.5, 22));
	add(entities.stableWall (47.5, 22));
	add(entities.stableWallSingle (41.5, 22));
	add(entities.stableWallSingle (42.5, 22));
	add(entities.stableWall (50.5, 22));
	add(entities.stableWall (4.5, 28));
	add(entities.stableWall (7.5, 28));
	add(entities.stableWall (15.5, 28));
	add(entities.stableWall (18.5, 28));
	add(entities.stableWall (27.5, 28));
	add(entities.stableWallSingle (25.5, 28));
	add(entities.stableWallSingle (29.5, 28));
	add(entities.stableWall (36.5, 28));
	add(entities.stableWall (39.5, 28));
	add(entities.stableWall (47.5, 28));
	add(entities.stableWall (50.5, 28));
	add(entities.stableWallNoCover (7.5, 32));
	add(entities.stableWallNoCover (4.5, 32));
	add(entities.stableWallSingle (3.5, 38));
	add(entities.stableWall (5.5, 38));
	add(entities.stableWallNoCover (15.5, 32));
	add(entities.stableWindow (11.5, 38));
	add(entities.stableWallNoCover (18.5, 32));
	add(entities.stableWallSingle (13.5, 38));
	add(entities.stableWall (15.5, 38));
	add(entities.stableWall (18.5, 38));
	add(entities.stableWallSingle (20.5, 38));
	add(entities.stableWall (22.5, 38));
	add(entities.stableWallSingleNoCover (25.5, 32));
	add(entities.stableWallSingleNoCover (29.5, 32));
	add(entities.stableWallSingle (30.5, 38));
	add(entities.stableWallSingle (24.5, 38));
	add(entities.stableWallSingle (25.5, 38));
	add(entities.stableWallNoCover (36.5, 32));
	add(entities.stableWallNoCover (39.5, 32));
	add(entities.stableWindow (35.5, 38));
	add(entities.stableWall (32.5, 38));
	add(entities.stableWallNoCover (47.5, 32));
	add(entities.stableWindow (44.5, 38));
	add(entities.stableWall (41.5, 38));
	add(entities.stableWallNoCover (50.5, 32));
	add(entities.stableWall (50.5, 38));
	add(entities.stableWall (4.5, 47));
	add(entities.stableWall (7.5, 47));
	add(entities.stableWall (10.5, 47));
	add(entities.stableWall (13.5, 47));
	add(entities.stableWall (16.5, 47));
	add(entities.stableWall (19.5, 47));
	add(entities.stableWall (22.5, 47));
	add(entities.stableWall (25.5, 47));
	add(entities.stableWall (28.5, 47));
	add(entities.stableWall (31.5, 47));
	add(entities.stableWall (34.5, 47));
	add(entities.stableWall (37.5, 47));
	add(entities.stableWall (40.5, 47));
	add(entities.stableWall (43.5, 47));
	add(entities.stableWall (46.5, 47));
	add(entities.stableWall (49.5, 47));
	add(entities.stableWallSingle (51.5, 47));

	add(entities.stableWallSide (3, 13.041666666666666));
	add(entities.stableWallSide (3, 10.041666666666666));
	add(entities.stableWallTopLeft (3, 10));
	add(entities.stableWallTop (5, 10));
	add(entities.stableWallTop (8, 10));
	add(entities.stableWallTop (11, 10));
	add(entities.stableWallTop (14, 10));
	add(entities.stableWallTop (17, 10));
	add(entities.stableWallTop (20, 10));
	add(entities.stableWallTop (23, 10));
	add(entities.stableWallSide (26, 10.041666666666666));
	add(entities.stableWallSide (26, 13.041666666666666));
	add(entities.stableWallTopShort (25, 10));
	add(entities.stableWallMiddleTop (26, 10));
	add(entities.stableWallTop (28, 10));
	add(entities.stableWallTop (31, 10));
	add(entities.stableWallSide (37, 10.041666666666666));
	add(entities.stableWallSide (37, 13.041666666666666));
	add(entities.stableWallTop (34, 10));
	add(entities.stableWallTop (39, 10));
	add(entities.stableWallTopShort (36, 10));
	add(entities.stableWallMiddleTop (37, 10));
	add(entities.stableWallSide (45, 10.041666666666666));
	add(entities.stableWallSide (45, 13.041666666666666));
	add(entities.stableWallTop (42, 10));
	add(entities.stableWallMiddleTop (45, 10));
	add(entities.stableWallTopShort (44, 10));
	add(entities.stableWallTop (47, 10));
	add(entities.stableWallSide (52, 13.041666666666666));
	add(entities.stableWallSide (52, 10.041666666666666));
	add(entities.stableWallTop (50, 10));
	add(entities.stableWallTopRight (52, 10));
	add(entities.stableWallSide (3, 22.041666666666668));
	add(entities.stableWallSide (3, 19.041666666666668));
	add(entities.stableWallSide (3, 16.041666666666668));
	add(entities.stableWallMiddleSideLeft (3, 22));
	add(entities.stableWallTop (6, 22));
	add(entities.stableWallTopShort (4, 22));
	add(entities.stableWallTop (12, 22));
	add(entities.stableWallTop (9, 22));
	add(entities.stableWallTop (15, 22));
	add(entities.stableWallTop (21, 22));
	add(entities.stableWallTop (18, 22));
	add(entities.stableWallSide (26, 19.041666666666668));
	add(entities.stableWallSide (26, 21.958333333333332));
	add(entities.stableWallSide (26, 16.041666666666668));
	add(entities.stableWallTop (29, 22));
	add(entities.stableWallTopShort (27, 22));
	add(entities.stableWallMiddleBottom (26, 22));
	add(entities.stableWallTop (24, 22));
	add(entities.stableWallSide (37, 21.958333333333332));
	add(entities.stableWallSide (37, 16.041666666666668));
	add(entities.stableWallSide (37, 19));
	add(entities.stableWallTop (35, 22));
	add(entities.stableWallTopShort (38, 22));
	add(entities.stableWallMiddleBottom (37, 22));
	add(entities.stableWallTop (32, 22));
	add(entities.stableWallTop (47, 22));
	add(entities.stableWallTop (43, 22));
	add(entities.stableWallTopShort (45, 22));
	add(entities.stableWallTop (40, 22));
	add(entities.stableWallSide (52, 22.041666666666668));
	add(entities.stableWallSide (52, 19.041666666666668));
	add(entities.stableWallSide (52, 16.041666666666668));
	add(entities.stableWallMiddleSideRight (52, 22));
	add(entities.stableWallTop (50, 22));
	add(entities.stableWallSide (3, 28.041666666666668));
	add(entities.stableWallSideShort (3, 29));
	add(entities.stableWallSide (3, 25.041666666666668));
	add(entities.stableWallTop (5, 28));
	add(entities.stableWallTopShort (7, 28));
	add(entities.stableWallMiddleSideLeft (3, 28));
	add(entities.stableWallSideShort (14, 29));
	add(entities.stableWallTopShort (8, 28));
	add(entities.stableWallTopRight (9, 28));
	add(entities.stableWallSideNoCollider (9, 28.08));
	add(entities.stableWallSideShort (9, 29));
	add(entities.stableWallTopLeft (14, 28));
	add(entities.stableWallSideNoCollider (14, 28.08));
	add(entities.stableWallSideShort (20, 29));
	add(entities.stableWallTop (16, 28));
	add(entities.stableWallTopShort (18, 28));
	add(entities.stableWallTopShort (19, 28));
	add(entities.stableWallTopRight (20, 28));
	add(entities.stableWallSideNoCollider (20, 28.041666666666668));
	add(entities.stableWallTop (27, 28));
	add(entities.stableWallTopShort (29, 28));
	add(entities.stableWallTopLeft (25, 28));
	add(entities.stableWallTopRight (30, 28));
	add(entities.stableWallSideNoCollider (25, 28.041666666666668));
	add(entities.stableWallSideNoCollider (30, 28.041666666666668));
	add(entities.stableWallSideShort (25, 29));
	add(entities.stableWallSideShort (30, 29));
	add(entities.stableWallSideShort (35, 29));
	add(entities.stableWallTop (37, 28));
	add(entities.stableWallTopShort (39, 28));
	add(entities.stableWallTopLeft (35, 28));
	add(entities.stableWallSideNoCollider (35, 28.08));
	add(entities.stableWallSideShort (41, 29));
	add(entities.stableWallSideShort (46, 29));
	add(entities.stableWallTopShort (40, 28));
	add(entities.stableWallTopLeft (46, 28));
	add(entities.stableWallTopRight (41, 28));
	add(entities.stableWallSideNoCollider (41, 28.08));
	add(entities.stableWallSideNoCollider (46, 28.08));
	add(entities.stableWallSide (52, 28.041666666666668));
	add(entities.stableWallSideShort (52, 29));
	add(entities.stableWallSide (52, 25.041666666666668));
	add(entities.stableWallTop (48, 28));
	add(entities.stableWallTopShort (50, 28));
	add(entities.stableWallTopShort (51, 28));
	add(entities.stableWallMiddleSideRight (52, 28));
	add(entities.stableWallSide (3, 32.041666666666664));
	add(entities.stableWallSide (3, 35.041666666666664));
	add(entities.stableWallSide (3, 38.041666666666664));
	add(entities.stableWallTop (5, 32));
	add(entities.stableWallTopShort (7, 32));
	add(entities.stableWallMiddleSideLeft (3, 32));
	add(entities.stableWallMiddleSideLeft (3, 38));
	add(entities.stableWallTop (5, 38));
	add(entities.stableWallSide (14, 32.041666666666664));
	add(entities.stableWallSide (9, 32.08));
	add(entities.stableWallTopShort (8, 32));
	add(entities.stableWallMiddleSideRight (9, 32));
	add(entities.stableWallMiddleSideLeft (14, 32));
	add(entities.stableWallTop (8, 38));
	add(entities.stableWallTop (15, 38));
	add(entities.stableWallTop (11, 38));
	add(entities.stableWallMiddleTop (13, 38));
	add(entities.stableWallSideNoCollider (13, 38.08));
	add(entities.stableWallSide (20, 32.041666666666664));
	add(entities.stableWallTop (16, 32));
	add(entities.stableWallTopShort (18, 32));
	add(entities.stableWallTopShort (19, 32));
	add(entities.stableWallMiddleSideRight (20, 32));
	add(entities.stableWallTop (17, 38));
	add(entities.stableWallTop (23, 38));
	add(entities.stableWallTopShort (19, 38));
	add(entities.stableWallTopShort (20, 38));
	add(entities.stableWallMiddleTop (21, 38));
	add(entities.stableWallSideNoCollider (21, 38.041666666666664));
	add(entities.stableWallTop (27, 32));
	add(entities.stableWallTopShort (29, 32));
	add(entities.stableWallSide (25, 32.08));
	add(entities.stableWallSide (30, 32.08));
	add(entities.stableWallMiddleSideLeft (25, 32));
	add(entities.stableWallMiddleSideRight (30, 32));
	add(entities.stableWallTop (26, 38));
	add(entities.stableWallTop (29, 38));
	add(entities.stableWallSide (35, 32.041666666666664));
	add(entities.stableWallTop (37, 32));
	add(entities.stableWallTopShort (39, 32));
	add(entities.stableWallMiddleSideLeft (35, 32));
	add(entities.stableWallTop (32, 38));
	add(entities.stableWallTop (36, 38));
	add(entities.stableWallTop (39, 38));
	add(entities.stableWallMiddleTop (34, 38));
	add(entities.stableWallSideNoCollider (34, 38.041666666666664));
	add(entities.stableWallSide (41, 32.041666666666664));
	add(entities.stableWallSide (46, 32.08));
	add(entities.stableWallTopShort (40, 32));
	add(entities.stableWallMiddleSideRight (41, 32));
	add(entities.stableWallMiddleSideLeft (46, 32));
	add(entities.stableWallTop (45, 38));
	add(entities.stableWallTopShort (41, 38));
	add(entities.stableWallTopShort (42, 38));
	add(entities.stableWallMiddleTop (43, 38));
	add(entities.stableWallSideNoCollider (43, 38.041666666666664));
	add(entities.stableWallSide (52, 32.041666666666664));
	add(entities.stableWallSide (52, 35.041666666666664));
	add(entities.stableWallSide (52, 38.041666666666664));
	add(entities.stableWallTop (48, 32));
	add(entities.stableWallTopShort (50, 32));
	add(entities.stableWallTopShort (51, 32));
	add(entities.stableWallMiddleSideRight (52, 32));
	add(entities.stableWallTop (48, 38));
	add(entities.stableWallTopShort (50, 38));
	add(entities.stableWallTopShort (51, 38));
	add(entities.stableWallMiddleSideRight (52, 38));
	add(entities.stableWallSide (3, 41.041666666666664));
	add(entities.stableWallSide (3, 44.041666666666664));
	add(entities.stableWallSide (3, 47.041666666666664));
	add(entities.stableWallTop (5, 47));
	add(entities.stableWallMiddleSideLeft (3, 47));
	add(entities.stableWallSide (13, 41.041666666666664));
	//add(entities.stableWallSide (13, 47));
	add(entities.stableWallSide (13, 42.7));
	add(entities.stableWallTop (14, 47));
	add(entities.stableWallTop (8, 47));
	add(entities.stableWallTop (11, 47));
	add(entities.stableWallSide (21, 41.041666666666664));
	add(entities.stableWallSide (21, 44.041666666666664));
	add(entities.stableWallSide (21, 46.95));
	add(entities.stableWallMiddleBottom (21, 47));
	add(entities.stableWallTop (17, 47));
	add(entities.stableWallTop (23, 47));
	add(entities.stableWallTopShort (19, 47));
	add(entities.stableWallTopShort (20, 47));
	add(entities.stableWallTop (26, 47));
	add(entities.stableWallTop (29, 47));
	add(entities.stableWallSide (34, 41.041666666666664));
	add(entities.stableWallSide (34, 44.041666666666664));
	add(entities.stableWallSide (34, 46.95));
	add(entities.stableWallMiddleBottom (34, 47));
	add(entities.stableWallTop (36, 47));
	add(entities.stableWallTop (39, 47));
	add(entities.stableWallTop (32, 47));
	add(entities.stableWallSide (43, 41.041666666666664));
	add(entities.stableWallSide (43, 44.041666666666664));
	add(entities.stableWallSide (43, 46.95));
	add(entities.stableWallMiddleBottom (43, 47));
	add(entities.stableWallTop (45, 47));
	add(entities.stableWallTopShort (41, 47));
	add(entities.stableWallTopShort (42, 47));
	add(entities.stableWallSide (52, 41.041666666666664));
	add(entities.stableWallSide (52, 44.041666666666664));
	add(entities.stableWallTop (48, 47));
	add(entities.stableWallTopShort (50, 47));
	add(entities.stableWallTopShort (51, 47));
	add(entities.stableWallMiddleSideRight (52, 47));
	add(entities.stableWallSide (52, 47.08));

	//doorbotoms
	add(entities.stableDoorBottom (29.5, 21.5));
	add(entities.stableDoorBottom (39.5, 21.5));
	add(entities.stableDoorBottom (39.5, 14.5));
	add(entities.stableDoorBottom (49.5, 16.5));
	add(entities.stableDoorBottom (8.5, 37.5));
	add(entities.stableDoorBottom (27.5, 37.5));
	add(entities.stableDoorBottom (38.5, 37.5));
	add(entities.stableDoorBottom (47.5, 37.5));

	//things
	//add(entities.stablecafestand1 (5.625, 14.0416666666667));


	const types = entities.edibles.map(e => e.type);
	const cafefoodgive = add(entities.stablecafestand1(5.625, 14.0416666666667));
	cafefoodgive.interact = (_, client) => {
		const index = types.indexOf(client.pony.options!.hold || 0);
		holdItem(client.pony, types[(index + 1) % types.length]);
	};
	add(entities.stablecafestand2 (7.1875, 10.125));
	add(entities.stablecafestand3 (3.125, 14.0416666666667));

	add(entities.oven (4.2, 10.2));
	add(entities.ovenside (4.15625, 10.1666666666667));
	add(entities.pan1 (4.0625, 10.6666666666667));
	add(entities.pan2 (3.3125, 10.2916666666667));
	add(entities.table1metalstableonly (4.8125, 10.375));
	add(entities.table1metalstableonly (5.78125, 10.375));
	add(entities.cookieTable2 (3.625, 13.5));
	add(entities.microwaveTall (5.28125, 10.916666666666666));
	add(entities.table2metal (15, 11));
	add(entities.benchMetal (13.5, 11.125));
	add(entities.benchMetal (19.5, 11.125));
	add(entities.benchMetal (22.5, 11.125));
	add(entities.table2metal (21, 11));
	add(entities.benchMetal (16.5, 11.125));
	add(entities.benchMetal (7.5, 16.125));
	add(entities.table2metal (9, 16));
	add(entities.benchMetal (10.5, 16.125));
	add(entities.table2metal (15, 16));
	add(entities.benchMetal (13.5, 16.125));
	add(entities.benchMetal (16.5, 16.125));
	add(entities.table2metal (21, 16));
	add(entities.benchMetal (19.5, 16.125));
	add(entities.benchMetal (22.5, 16.125));
	add(entities.table1metal (35.5, 39));
	add(entities.table1metal (43.625, 38.958333333333336));
	add(entities.table1metal (14.625, 45.5));
	add(entities.benchMetal (23.5, 41.125));
	add(entities.table2metal (25, 41));
	add(entities.benchMetal (26.5, 41.125));
	add(entities.bedRight (41, 45));
	add(entities.bedUp (50.5, 41));
	add(entities.table1metal (49.25, 43.5));
	add(entities.table1metal (23.75, 14.25));

	//terminals
	add(entities.terminal (5.34375, 22.041666666666668));
	add(entities.terminalScan (5.4375, 22.09));
	add(entities.terminalButtons (5.46875, 22.09));
	add(entities.terminalOff (41.5, 38.08));
	add(entities.terminalOff (50.5, 38.041666666666664));
	add(entities.terminalOn (30.8125, 38.0416666666667));
	add(entities.terminalScan (30.90625, 38.09));
	add(entities.terminalButtons (30.93755, 38.09));

	//crates
	add(entities.crate1A (34.71875, 11.791666666666666));
	add(entities.crate1A (35.625, 11.416666666666666));
	add(entities.crate1AHigh (34.9375, 11.833333333333334));
	add(entities.crate1B (34.84375, 11.125));
	add(entities.crate1BHigh (35.34375, 11.458333333333334));
	//add(entities.crate1A (47.78125, 11.166666666666666));
	//add(entities.crate1A (46.90625, 11.416666666666666));
	//add(entities.crate1AHigh (47.15625, 11.458333333333334));
	//add(entities.crate1B (46.4375, 11));
	//add(entities.crate1A (51.1875, 17.25));
	//add(entities.crate1AHigh (50.96875, 17.333333333333332));
	//add(entities.crate1B (50.65625, 16.583333333333332));

	//lockers
	add(entities.locker1metal (21.625, 38.5));
	add(entities.locker1metal (22.28125, 38.5));
	add(entities.locker1metal (22.9375, 38.5));
	add(entities.locker1metal (23.59375, 38.5));
	add(entities.locker2metal (24.25, 38.5));
	add(entities.locker2metal (24.90625, 38.5));

	add(entities.locker2metal (32.03125, 38.5));
	add(entities.locker1metal (32.6875, 38.5));
	add(entities.locker1metal (33.34375, 38.5));

	//security room
	add(entities.cagebig1 (37.71875, 10));
	add(entities.cagebig1 (39.75, 10));
	add(entities.cagebig1 (41.78125, 10));
	add(entities.cagebig1top (37.125, 11.2083333333333));
	add(entities.cagebig1top (39.15625, 11.2083333333333));
	add(entities.cagebig1top (41.1875, 11.2083333333333));
	add(entities.wallsweapons2 (48.40625, 10.083333333333334)).interact = give(entities.baton.type);
	add(entities.stableWallSide (37, 15.0416666666667));
	add(entities.stableWallSide (45, 15.0416666666667));
	add(entities.stableWallMiddleSideRight (45, 15));
	add(entities.stableWallMiddleSideLeft (37, 15));
	add(entities.stableWallTopShort (38, 15));
	add(entities.stableWallTop (40, 15));
	add(entities.stableWallTop (43, 15));
	add(entities.stableWallSingle (37.5, 15));
	add(entities.stableWallSingle (44.5, 15));
	add(entities.stableWall (42.5, 15));
	add(entities.mane6shelf (42.65625, 15.041666666666666));
	add(entities.posterWoodenboardTallSecurity (42.9375, 15.041666666666666));
	add(entities.cabinetoffice1tall (44.53125, 15.041666666666666));
	add(entities.stableWallMiddleCenterBottom (44.875, 17.75));
	add(entities.stableWallMiddleCenterBottom (12.875, 42.75));
	add(entities.stableWallSide (45, 17.041666666666668));
	add(entities.stableWallSide (52, 17.041666666666668));
	add(entities.cctvscreen (46.0625, 10.041666666666666));
	add(entities.cctvscreenscan (46.15625, 10.083333333333334));
		
	add(entities.stableWallMiddleSideRight (52, 17));
	add(entities.stableWallMiddleSideLeft (45, 17));
	add(entities.stableWallTop (47, 17));
	add(entities.stableWallTop (50, 17));
	
	add(entities.stableWall (46.5, 17));
	add(entities.stableWallSingle (51.5, 17));
	add(entities.stableWallSingle (37.5, 15));
	
	add(entities.stablesecuritystand1 (41.78125, 16.666666666666668));
	add(entities.stablesecuritystand2 (40.78125, 15.083333333333334));
	add(entities.stablesecuritystand3 (44.40625, 16.666666666666668));
	
	add(entities.locker2metal (50.21875, 10.416666666666666));
	add(entities.locker2metal (50.875, 10.416666666666666));
	add(entities.locker2metal (51.53125, 10.416666666666666));


	add(entities.locker1metalside (51.53125, 10.958333333333334));
	add(entities.locker1metalside (51.53125, 11.833333333333334));
	add(entities.locker1metalside (51.53125, 12.708333333333334));
	add(entities.locker1metalside (51.53125, 13.583333333333334));
	add(entities.locker1metalside (51.53125, 14.458333333333334));
	add(entities.locker1metalside (51.53125, 15.333333333333334));

	add(entities.locker1metalside (45.4375, 12.708333333333334));
	add(entities.locker1metalside (45.4375, 13.583333333333334));
	add(entities.locker1metalside (45.4375, 14.458333333333334));
	add(entities.locker1metalside (45.4375, 15.333333333333334));

	add(entities.muffin1tall (51.34375, 10.458333333333334));
	add(entities.tablefan1tall (41.46875, 15.166666666666666));
	
	//add(entities.cccccccccccccccccccccc (aaaaaaaaa, bbbbbbbbbbbbb));

	//hospital room
	add(entities.hopitalbedRight (14.28125, 38.6666666666667));
	add(entities.hopitalbedRight (14.28125, 41));
	add(entities.hopitalbedLeft (19.75, 38.0833333333333));
	add(entities.hopitalbedLeft (19.75, 40.2916666666667));
	add(entities.hopitalbedLeft (19.75, 42.5416666666667));
	add(entities.ivstand1 (13.40625, 40.125));
	add(entities.ivstand1 (20.15625, 42.4166666666667));
	add(entities.ivstand2nocollider (13.9375, 38.4166666666667));
	add(entities.posterHospitalxray (18.625, 38.0416666666667));
	add(entities.stablemedicalsofa1 (11.75, 38.0416666666667));
	add(entities.stablemedicalsofa2 (12.28125, 39.9166666666667));
	add(entities.posterWoodenboardTall (5.09375, 38.0416666666667));
	add(entities.cabinetoffice1tall (3.4375, 38.0416666666667));
	add(entities.cabinetoffice1tall (4.09375, 38.0416666666667));
	add(entities.stablemedicalstand1 (6, 39.25));
	add(entities.stablemedicalstand2 (6.03125, 38.0416666666667));
	add(entities.stablemedicalstand3 (3.125, 39.25));
	add(entities.medicalCabinet (16.625, 38.125));
	//add(entities.cccccccccccccccccccccc (aaaaaaaaa, bbbbbbbbbbbbb));
	//add(entities.cccccccccccccccccccccc (aaaaaaaaa, bbbbbbbbbbbbb));
	//add(entities.cccccccccccccccccccccc (aaaaaaaaa, bbbbbbbbbbbbb));

	
	//intercoms
	add(entities.intercom (6.46875, 32.041666666666664));
	add(entities.intercom (48.5, 22.0833333333333));
	add(entities.intercom (22.5, 10.041666666666666));
	add(entities.intercom (49.5, 38.0416666666667));
	add(entities.intercom (15.4375, 38.0416666666667));

	//cctvs
	add(entities.cctv1 (10.25, 10.083333333333334));
	add(entities.cctv1 (18.28125, 22.041666666666668));
	add(entities.cctv1 (31.28125, 22.041666666666668));
	add(entities.cctv1 (41.28125, 22.083333333333332));
	add(entities.cctv1 (28.34375, 32.041666666666664));
	add(entities.cctv1 (32.28125, 10.041666666666666));
	add(entities.cctv2 (17.28125, 10.083333333333334));
	add(entities.cctv2 (3.3125, 22.041666666666668));
	add(entities.cctv2 (5.25, 32.1));
	add(entities.cctv2 (26.1875, 38.1));

	//fans
	add(entities.ventFanOn (4.5, 32.041666666666664));
	add(entities.ventFanOn (7.5, 32.041666666666664));
	add(entities.ventFanOn (15.5, 32.041666666666664));
	add(entities.ventFanOn (39.5, 32.041666666666664));
	add(entities.ventFanOn (47.5, 32.041666666666664));
	add(entities.ventFanOff (18.5, 32.041666666666664));
	add(entities.ventFanOff (36.5, 32.041666666666664));
	add(entities.ventFanOff (50.5, 32.041666666666664));

	//pipe
	add(entities.pipe (11.625, 10.125));
	add(entities.pipe (34.3125, 10.125));
	add(entities.pipe (29.34375, 32.041666666666664));
	add(entities.pipe (3.4375, 32.041666666666664));
	add(entities.pipe (25.78125, 38.208333333333336));

	//cages
	add(entities.cage1 (27, 11));
	add(entities.cage1top (27, 11.416666666666666));
	add(entities.cage1 (28, 10.25));
	add(entities.cage1top (28, 10.666666666666666));
	add(entities.cage1 (35, 16));
	add(entities.cage1top (35, 16.416666666666668));
	add(entities.cage2new (27.625, 14.75));
	add(entities.cage2newtop (27.625, 15.6666666666667));

	//lights
	add(entities.neon1 (6, 10.125));
	add(entities.neon1 (15, 10.125));
	add(entities.neon1 (16.5, 38.125));
	add(entities.neon1 (17, 32.041666666666664));
	add(entities.neon1 (23.5, 38.125));
	add(entities.neon1 (26, 22.125));
	add(entities.neon1 (27.5, 32.041666666666664));
	add(entities.neon1 (31.5, 38.125));
	add(entities.neon1 (37, 22.125));
	add(entities.neon1 (38, 32.041666666666664));
	add(entities.neon1 (38.5, 38.125));
	add(entities.neon1 (41, 10.125));
	add(entities.neon1 (44, 22.125));
	add(entities.neon1 (47.5, 38.125));
	add(entities.neon1 (49, 32.041666666666664));
	add(entities.neon1 (48.5625, 10.125));
	add(entities.neon1 (6, 32.041666666666664));
	add(entities.neon1 (7, 22.125));
	add(entities.neon1 (7.5, 38.125));
	add(entities.neon1 (16.5, 22.125));
	add(entities.neon2 (14.0625, 43));
	add(entities.neon2 (35.0625, 43));
	add(entities.neon2 (38.0625, 16));
	add(entities.neon2 (4.0625, 16));
	add(entities.neon2 (4.0625, 43));
	add(entities.neon2 (44.0625, 43));
	add(entities.neon3 (11.78125, 43));
	add(entities.neon3 (19.78125, 43));
	add(entities.neon3 (41.78125, 43));
	add(entities.neon3 (50.78125, 43));

	//food
	add(entities.vendingSparkle (12.46875, 10.5));
	add(entities.vendingSparkle (50.96875, 22.458333333333332));
	add(entities.bowl1 (8.25, 16.25));
	add(entities.bowl2 (14.25, 12.375));
	add(entities.soup1 (9.375, 16.75));
	add(entities.muffin1 (15.40625, 16.333333333333332)).interact = give(entities.muffin1.type);
	add(entities.muffin1 (6.875, 14.083333333333334)).interact = give(entities.muffin1.type);
	add(entities.lemonade1 (15.59375, 16.125));
	add(entities.bowl4 (14.25, 17.25));
	add(entities.pie1 (20.25, 12));
	add(entities.salad1 (21.46875, 11.083333333333334));
	add(entities.banana (9.53125, 16.625)).interact = give(entities.banana.type);
	add(entities.chickenplate1 (21.40625, 16.1666666666667));
	add(entities.mug1 (21.625, 11.6666666666667));
	add(entities.mug1tall (6.03125, 10.5));
	add(entities.teapot1tall (6.375, 10.4166666666667));
	add(entities.cookies1 (15.5625, 11.25)).interact = give(entities.cookie.type);
	add(entities.sparklecola1 (8.375, 16.375)).interact = give(entities.sparklecola1.type);
	add(entities.sparklecola1 (14.375, 16.75)).interact = give(entities.sparklecola1.type);
	add(entities.sparklecola1 (15.28125, 11.4583333333333)).interact = give(entities.sparklecola1.type);
	add(entities.whiskey1 (20.625, 12.0416666666667)).interact = give(entities.whiskey1.type);
	add(entities.bottle1 (14.75, 11.875)).interact = give(entities.bottle1.type);
	add(entities.bottle2 (21.1875, 16.708333333333332)).interact = give(entities.bottle2.type);
	add(entities.apple (21.21875, 11.0416666666667)).interact = give(entities.apple.type);
	add(entities.orange (20.6875, 17.25)).interact = give(entities.orange.type);
	add(entities.croissant1Tall (6.5, 14.125));
	add(entities.croissant1 (20.53125, 16.7083333333333));

	//posters
	add(entities.posterPeaceTall (9, 10.0416666666667));
	add(entities.posterPeaceTall (38, 32.0416666666667));
	add(entities.posterVictoryTall (31, 10.0416666666667));
	add(entities.posterPinkieTall (17, 32.0416666666667));
	add(entities.posterHardworkTall (14, 10.0416666666667));
	add(entities.posterHardworkTall (26, 22.0416666666667));
	add(entities.posterVictory2Tall (44, 10.0833333333333));
	add(entities.posterTwilightTall (49, 32.0416666666667));
	add(entities.posterSafeTall (44, 22.041666666666668));
	//add(entities.nameeeeeeeeee (aaaaaa, bbbbbb));
	//add(entities.nameeeeeeeeee (aaaaaa, bbbbbb));
	//add(entities.nameeeeeeeeee (aaaaaa, bbbbbb));
	//add(entities.nameeeeeeeeee (aaaaaa, bbbbbb));
	//add(entities.nameeeeeeeeee (aaaaaa, bbbbbb));

	//signs
	add(entities.stabletec (19, 10.041666666666666));
	add(entities.stabletec (34, 22.041666666666668));

	//trash bin
	add(entities.trashbin1 (3.75, 32.125));
	add(entities.trashbin1 (13.1875, 10.125));
	add(entities.trashbin1 (33.8125, 10.125));

	//elevator
	add(entities.elevatorFloor (27.5, 29.75));
	add(entities.elevatorTop (27.5, 31.75));

	//door
	const stableElevator = add(entities.stableElevatorOpen(27.5, 32));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
	add(entities.triggerHouseDoor(27.5, 30.8)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');

	const ctrls = map.controllers;

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.confettiGun], 10, pickConfetti, undefined, undefined, undefined,
		() => world.holiday === Holiday.NewYears));

	updateMainMapSeason(world.holiday);

	ctrls.push(new ctrl.UpdateController(map));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
