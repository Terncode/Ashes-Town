import * as fs from 'fs';
import { pathTo } from '../paths';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, createstableKitty, pickConfetti, createstableKittyXmas } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, ServerFlags, Holiday, MessageType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import { stableDoorAnimation, stableDoorAlarmAnimation } from '../../common/entities';
import { createHoverVoid, give } from '../controllerUtils';
import { teleportTo } from '../playerUtils';
import { setEntityAnimation } from '../entityUtils';
import * as entities from '../../common/entities';
import * as ctrl from '../controllers';
import { point, hasFlag } from '../../common/utils';
import { sayToAll } from '../chat';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable2.json'), 'utf8'));
//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
//const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable2floor3.json'), 'utf8'));
//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!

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
				point(13, 11),
				point(22.75, 10.5),
				point(25.3125, 12),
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
				point(9.5, 18.5),
				point(7.125, 14.5),
				point(12.5, 14),
			]));
			//left column
			add(entities.meshura2left(13.71875, 32.416666666666664));
			add(entities.meshura1(13.96875, 32.083333333333336));
			add(entities.meshura1(15, 32.083333333333336));
			add(entities.meshura1(16, 32.083333333333336));
			add(entities.meshura1(17, 32.083333333333336));
			add(entities.meshura1(18, 32.083333333333336));
			add(entities.meshura1(19, 32.083333333333336));
			add(entities.meshura2right(20.03125, 32.416666666666664));

			//right column
			add(entities.meshura2left(34.71875, 32.416666666666664));
			add(entities.meshura1(34.96875, 32.083333333333336));
			add(entities.meshura1(36, 32.083333333333336));
			add(entities.meshura1(37, 32.083333333333336));
			add(entities.meshura1(38, 32.083333333333336));
			add(entities.meshura1(39, 32.083333333333336));
			add(entities.meshura1(40, 32.083333333333336));
			add(entities.meshura2right(41.03125, 32.416666666666664));

			//kitchen
			add(entities.stableWallSide(3, 10.25));
			add(entities.stableWallSide(26, 10.25));
			add(entities.meshura1kitchen(3, 10.083333333333334));
			add(entities.meshura1kitchen(4, 10.083333333333334));
			add(entities.meshura1kitchen(5, 10.083333333333334));
			add(entities.meshura1kitchen(6, 10.083333333333334));
			add(entities.meshura1kitchen(7, 10.083333333333334));
			add(entities.meshura1kitchen(8, 10.083333333333334));
			add(entities.meshura1kitchen(9, 10.083333333333334));
			add(entities.meshura1kitchen(10, 10.083333333333334));
			add(entities.meshura1kitchen(11, 10.083333333333334));
			add(entities.meshura1kitchen(12, 10.083333333333334));
			add(entities.meshura1kitchen(13, 10.083333333333334));
			add(entities.meshura1kitchen(14, 10.083333333333334));
			add(entities.meshura1kitchen(15, 10.083333333333334));
			add(entities.meshura1kitchen(16, 10.083333333333334));
			add(entities.meshura1kitchen(17, 10.083333333333334));
			add(entities.meshura1kitchen(18, 10.083333333333334));
			add(entities.meshura1kitchen(19, 10.083333333333334));
			add(entities.meshura1kitchen(20, 10.083333333333334));
			add(entities.meshura1kitchen(21, 10.083333333333334));
			add(entities.meshura1kitchen(22, 10.083333333333334));
			add(entities.meshura1kitchen(23, 10.083333333333334));
			add(entities.meshura1kitchen(24, 10.083333333333334));
			add(entities.meshura1kitchen(25, 10.083333333333334));
			add(entities.stablexmastree2(24.5, 11.25));
			add(entities.stablexmastreestump(24.5, 11.208333333333334));

			add(entities.gingerbreadhouseTall(23.75, 14.5));
			add(entities.table1metal(23.75, 14.25));

			add(entities.neonOff(23, 10.125));
			add(entities.neonOff3(25.1875, 16));
			add(entities.neonOff(27.5, 10.125));
			add(entities.neonOff(34, 10.125));
		} else {
			//stableKitty
			addEntities(createstableKitty([
				point(4.75, 14.5),
				point(12.5, 14.125),
				point(22, 14.75),
				point(18.5, 14.75),
				point(16.5, 21),
				point(16.5, 24),

				point(26.5, 24),
				point(27.5, 17),

				point(29, 24),

				point(32, 27),
				point(21, 26),
				point(12, 27),
				point(10, 34),
				point(11.5, 36.5),
				point(18.25, 33),

				point(28, 34),
				point(29.75, 38.5),
				point(25, 40.25),
				point(27.5, 40.5),
				point(28, 47),
				point(33, 44.25),
				point(32.75, 40),
				point(29.75, 39),
				point(29.25, 37.5),

				point(34, 30),
				point(34.5, 34),
				point(42, 33),
				point(44, 36.5),
				point(51, 33),
				point(44, 33),
				point(42, 25),
				point(39.5, 22.25),

				point(34.40625, 22.25),
				point(35, 13.25),
				point(32, 15.25),
				point(34.5, 21.75),

				point(34, 26),
				point(25, 22.25),
				point(16.5, 22.5),
				point(16, 20),
				point(9, 18.5),
				point(8.5, 14),
			]));
			add(entities.neon1(23, 10.125));
			add(entities.neon3(23.78125, 16));
			add(entities.neon1(27.5, 10.125));
			add(entities.neon2(31.0625, 16));
		}

		if (isNewYears) {
			add(entities.newYearBanner(16.5, 23));

			add(entities.confetti4(5.28125, 15.666666666666666));
			add(entities.confetti4(5.15625, 12));
			add(entities.confettiPile3(5.46875, 11.75));
			add(entities.confetti2(10.84375, 13.666666666666666));
			add(entities.confetti4(11.28125, 14.125));
			add(entities.confetti4(14.46875, 13.916666666666666));
			add(entities.confettiPile1(8.34375, 10.5));
			add(entities.confetti2(18.0625, 12.708333333333334));
			add(entities.confetti4(20.4375, 14.875));
			add(entities.confetti1(30.71875, 15.125));
			add(entities.confetti3(30.75, 12.583333333333334));
			add(entities.confettiPile3(28.84375, 13.458333333333334));
			add(entities.confetti4(33.6875, 13.875));
			add(entities.confetti4(48.125, 11.958333333333334));
			add(entities.confetti4(4.75, 23.416666666666668));
			add(entities.confettiPile3(5.5, 17.166666666666668));
			add(entities.confetti1(9.5625, 23.375));
			add(entities.confetti4(9.28125, 18.208333333333332));
			add(entities.confetti4(14.8125, 18.5));
			add(entities.confetti1(16.21875, 22.333333333333332));
			add(entities.confetti3(30.4375, 16.583333333333332));
			add(entities.confetti5(27.46875, 17.5));
			add(entities.confetti1(36.03125, 23.208333333333332));
			add(entities.confetti2(32.625, 23.791666666666668));
			add(entities.confetti3(38.46875, 22.958333333333332));
			add(entities.confettiPile2(33.21875, 17.75));
			add(entities.confettiPile2(38.21875, 16.375));
			add(entities.confetti1(42.625, 23.125));
			add(entities.confetti1(47.71875, 17.916666666666668));
			add(entities.confetti4(47.375, 23));
			add(entities.confettiPile3(44.90625, 23.083333333333332));
			add(entities.confetti2(11.28125, 27.583333333333332));
			add(entities.confetti3(12.25, 24.583333333333332));
			add(entities.confetti1(23.78125, 24.458333333333332));
			add(entities.confetti2(22.46875, 27.5));
			add(entities.confetti3(21.875, 24.416666666666668));
			add(entities.confetti1(32.78125, 27.375));
			add(entities.confetti2(44.875, 28.083333333333332));
			add(entities.confetti4(43.96875, 25.541666666666668));
			add(entities.confetti1(7.53125, 33));
			add(entities.confettiPile2(6.6875, 32.333333333333336));
			add(entities.confetti3(12.65625, 32.833333333333336));
			add(entities.confetti3(11.1875, 33.791666666666664));
			add(entities.confetti3(10.90625, 32.791666666666664));
			add(entities.confetti5(8.28125, 39.458333333333336));
			add(entities.confetti1(21.40625, 33));
			add(entities.confetti3(23.40625, 33.333333333333336));
			add(entities.confetti3(22.8125, 39.416666666666664));
			add(entities.confetti1(28.125, 39.666666666666664));
			add(entities.confettiPile1(25.40625, 32.083333333333336));
			add(entities.confetti2(33.15625, 32.791666666666664));
			add(entities.confetti3(39.78125, 33.583333333333336));
			add(entities.confetti1(44.5625, 32.75));
			add(entities.confetti4(47.90625, 39.75));
			add(entities.confetti4(40.21875, 39.791666666666664));
			add(entities.confetti4(48.71875, 33.291666666666664));
			add(entities.confettiPile3(50.1875, 32.75));
			add(entities.confetti1(5.125, 42.625));
			add(entities.confetti3(7.4375, 40.75));
			add(entities.confetti3(4.5625, 41.875));
			add(entities.confettiPile2(4.40625, 40.375));
			add(entities.confetti1(9.96875, 40.958333333333336));
			add(entities.confetti3(17.1875, 41));
			add(entities.confetti3(16.28125, 40.166666666666664));
			add(entities.confettiPile2(21.65625, 41.208333333333336));
			add(entities.confetti3(31.53125, 40.25));
			add(entities.confetti3(30.21875, 41.541666666666664));
			add(entities.confetti3(30.5625, 42.791666666666664));
			add(entities.confetti5(30.65625, 40.583333333333336));
			add(entities.confetti1(38.84375, 40.583333333333336));
			add(entities.confetti3(35.59375, 42.166666666666664));
			add(entities.confetti3(32.34375, 42.125));
			add(entities.confetti1(46.71875, 40.666666666666664));
			add(entities.confetti3(45.0625, 41.5));
		}
	}

		function updateMainMapSeason(holiday: Holiday) {
			removeSeasonalObjects(world, map);
			addSeasonalObjects(holiday);

			for (const controller of map.controllers) {
				controller.initialize(world.now / 1000);
			}
		}

//stable door
const addStableDoor = (x: number, y: number) => {
	const door = add(entities.stableDoor(x, y));
	const collider = add(entities.colliderStableDoor(x - 0.875, y - 0.15));
	const light = add(entities.stableDoorLight(x - 1.1875, y - 1.25));
	const light2 = add(entities.stableDoorLightRed(x + 1.25, y - 2.625));
	const terminalOn = add(entities.terminalDoorOn(x - 1.1875, y));
	const terminalOff = add(entities.terminalDoorOff(x - 1.1875, y));
	const alarm = add(entities.stableDoorAlarm(x, y));
	const bottom = add(entities.stableDoorBottom(x, y - 0.5));
	const bottomTransp = add(entities.stableDoorBottomTransp(x, y - 0.5));
	const wall = add(entities.stableWallDoor(x, y));
	remove(bottom);
	remove(bottomTransp);
	remove(terminalOff);
	remove(terminalOn);


	add(entities.triggerStableDoorTall(x - 1.0625, y - 0.18)).trigger = (_, client) => world.kick(client, 'unstuck');
	add(entities.triggerStableDoor(x + 1.15, y - 0.15)).trigger = (_, client) => world.kick(client, 'unstuck');
	add(entities.triggerStableDoor(x - 2.15, y - 0.15)).trigger = (_, client) => world.kick(client, 'unstuck');

	let boopDelay = 5;
	let closeDelay = 3;
	let lightDelay = 0;
	let closed = true;

	wall.boopY = 0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5;
	wall.boopX = -1.25 | -1.26 | -1.27 | -1.28 | -1.29;
	wall.boop = () => {
		if (closed && boopDelay < 0) {
			setEntityAnimation(door, stableDoorAnimation.Opening);
			remove(collider);
			add(terminalOn);
			remove(terminalOff);
			add(light);
			add(light2);
			add(bottom);
			remove(bottomTransp);
			setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAon);
			lightDelay = 4;
			closeDelay = 3;
			closed = false;
			boopDelay = 5;
		}
	};
	wall.interact = () => {
		if (closed && boopDelay < 0) {
			setEntityAnimation(door, stableDoorAnimation.Opening);
			remove(collider);
			add(terminalOn);
			remove(terminalOff);
			add(light);
			add(light2);
			add(bottom);
			remove(bottomTransp);
			setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAon);
			lightDelay = 4;
			closeDelay = 3;
			closed = false;
			boopDelay = 5;
		}
	};

	door.serverUpdate = delta => {
		closeDelay -= delta;
		boopDelay -= delta;
		lightDelay -= delta;

		if (!closed && closeDelay < 0) {
			closed = true;
			add(collider);
			setEntityAnimation(door, stableDoorAnimation.Closing);
			closeDelay = 5;
		}
		if (lightDelay < 0) {
			remove(light);
			remove(light2);
			remove(bottom);
			add(bottomTransp);
			setEntityAnimation(alarm, stableDoorAlarmAnimation.sDoorAblank);
			add(terminalOff);
			remove(terminalOn);
			setEntityAnimation(door, stableDoorAnimation.Closed);
			lightDelay = 9999;
		}
	};
};
	addStableDoor(32.5, 22);
	addStableDoor(39.5, 22);
	addStableDoor(8.5, 38);
	addStableDoor(27.5, 38);
	addStableDoor(38.5, 38);
	addStableDoor(47.5, 38);
	addStableDoor(39.5, 16);
	addStableDoor(49.5, 17);

	add(entities.collider3x1nofly(26.03125, 9.125));

	//stable door NO ACCESS
	const addNOACCESS = (x: number, y: number) => {
		const door = add(entities.stableDoor(x, y));
		setEntityAnimation(door, stableDoorAnimation.Closed);
		const terminalOn = add(entities.terminalDoorDenied(x - 1.1875, y));
		const terminalOff = add(entities.terminalDoorOff(x - 1.1875, y));
		add(entities.stableDoorAlarm(x, y));
		const wall = add(entities.stableWallDoor(x, y));
		const light = add(entities.stableDoorLightRed(x - 1.1875, y - 1.25));
		remove(terminalOn);
		remove(light);

		let boopDelay = 5;
		let activated = false;

		wall.boopY = 0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5;
		wall.boopX = -1.25 | -1.26 | -1.27 | -1.28 | -1.29;
		wall.boop = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(terminalOff, 'ACCESS DENIED', 'ACCESS DENIED', MessageType.Supporter1, {}), 15);
				add(terminalOn);
				add(light);
				boopDelay = 5;
				activated = true;
			}
		};

		door.serverUpdate = delta => {
			boopDelay -= delta;

			if (boopDelay < 0 && activated) {
					remove(terminalOn);
					remove(light);
					activated = false;
				}
			};
		};
		addNOACCESS(27.5, 10);

	//extra triggers
	const addExtraTrigger = (x: number, y: number) => {
		const trigger = add(entities.triggerStableDoorTall(x, y));
		trigger .trigger = (_, client) => world.kick(client, 'unstuck');
	};
	addExtraTrigger(9.53125, 37.85);
	addExtraTrigger(40.53125, 15.85);

	//const addStableDoorOpen = (x: number, y: number) => {
	//	const entity = add(entities.stableDoor(x, y));
	//	setEntityAnimation(entity, stableDoorAnimation.Open);
	//};
	//addStableDoorOpen(16.5, 22);

	//walls
	add(entities.stableWallSecurityNoCover(38.625, 10));
	add(entities.stableWallSecurityNoCover(41.59375, 10));
	add(entities.stableWallSecurityNoCover(44.59375, 10));
	add(entities.stableWallSecurityNoCover(47.59375, 10));
	add(entities.stableWallSecurityNoCover(50.5625, 10));

	//kitty doors
	add(entities.stableWallKitty(34.5, 22));
	add(entities.stableKittyDoor1(34.5, 22.0416666666667));
	add(entities.stableKittyDoor2(34.65625, 21.7916666666667));
	add(entities.stableWallKitty(29.5, 38));
	add(entities.stableKittyDoor1(29.5, 38.0416666666667));
	add(entities.stableKittyDoor2(29.65625, 37.7916666666667));


	add(entities.stableWallArc(16.5, 22));

	add(entities.stableWallSide(30, 22.042));
	add(entities.stableWallSingle(30.5, 22));

	add(entities.stableWallNoCover(16.5, 10));
	add(entities.stableWallNoCover(19.5, 10));
	add(entities.stableWallNoCover(22.5, 10));
	add(entities.stableWallSingleNoCover(24.5, 10));
	add(entities.stableWallSingleNoCover(25.5, 10));
	add(entities.stableWallSingleNoCover(29.5, 10));
	add(entities.stableWallNoCover(31.5, 10));
	add(entities.stableWallNoCover(34.5, 10));
	add(entities.stableWallSingleNoCover(36.5, 10));
	add(entities.stableWallSingle(14.5, 22));
	add(entities.stableWallSingle(7.5, 22));
	add(entities.stableWallSingle(6.5, 22));
	add(entities.stableWallSide(25, 21.96));
	add(entities.stableWallSide(25, 22.042));
	add(entities.stableWindowBig(11, 22));
	add(entities.stableWall(4.5, 22));
	add(entities.stableWindowBig(22, 22));
	add(entities.stableWallSingle(18.5, 22));
	add(entities.stableWallSingle(35.5, 22));
	add(entities.stableWallSingle(36.5, 22));
	add(entities.stableWallSingle(37.5, 22));

	add(entities.stableWall(44.5, 22));
	add(entities.stableWall(47.5, 22));
	add(entities.stableWallSingle(41.5, 22));
	add(entities.stableWallSingle(42.5, 22));
	add(entities.stableWall(50.5, 22));
	add(entities.stableWall(4.5, 28));
	add(entities.stableWall(7.5, 28));
	add(entities.stableWall(15.5, 28));
	add(entities.stableWall(18.5, 28));
	add(entities.stableWall(27.5, 28));
	add(entities.stableWallSingle(25.5, 28));
	add(entities.stableWallSingle(29.5, 28));
	add(entities.stableWall(36.5, 28));
	add(entities.stableWall(39.5, 28));
	add(entities.stableWall(47.5, 28));
	add(entities.stableWall(50.5, 28));
	add(entities.stableWallNoCover(7.5, 32));
	add(entities.stableWallNoCover(4.5, 32));
	add(entities.stableWallSingle(3.5, 38));
	add(entities.stableWall(5.5, 38));
	add(entities.stableWallNoCover(15.5, 32));
	add(entities.stableWindow(11.5, 38));
	add(entities.stableWallNoCover(18.5, 32));
	add(entities.stableWallSingle(13.5, 38));
	add(entities.stableWall(15.5, 38));
	add(entities.stableWall(18.5, 38));
	add(entities.stableWallSingle(20.5, 38));
	add(entities.stableWall(22.5, 38));
	add(entities.stableWallSingleNoCover(25.5, 32));
	add(entities.stableWallSingleNoCover(29.5, 32));
	add(entities.stableWallSingle(30.5, 38));
	add(entities.stableWallSingle(24.5, 38));
	add(entities.stableWallSingle(25.5, 38));
	add(entities.stableWallNoCover(36.5, 32));
	add(entities.stableWallNoCover(39.5, 32));
	add(entities.stableWindow(35.5, 38));
	add(entities.stableWall(32.5, 38));
	add(entities.stableWallNoCover(47.5, 32));
	add(entities.stableWindow(44.5, 38));
	add(entities.stableWall(41.5, 38));
	add(entities.stableWall(50.5, 38));
	add(entities.stableWallNoCover(50.5, 32));

	add(entities.stableWallHalf(5.5, 47));
	add(entities.stableWallHalf(8.5, 47));
	add(entities.stableWallHalf(10.5, 47));

	add(entities.stableWallHalf(15.5, 47));
	add(entities.stableWallHalf(18.5, 47));
	add(entities.stableWallHalf(23.5, 47));
	add(entities.stableWallHalf(26.5, 47));
	add(entities.stableWallHalf(29.5, 47));
	add(entities.stableWallHalf(31.5, 47));
	add(entities.stableWallHalf(36.5, 47));
	add(entities.stableWallHalf(39.5, 47));
	add(entities.stableWallHalf(40.5, 47));
	add(entities.stableWallHalf(45.5, 47));
	add(entities.stableWallHalf(48.5, 47));
	add(entities.stableWallHalf(49.5, 47));

	add(entities.stableWallTopShortRight(3.125, 47));
	add(entities.stableWallTopShortLeft(12.5, 47));
	add(entities.stableWallTopShortRight(13.125, 47));
	add(entities.stableWallTopShortLeft(20.5, 47));
	add(entities.stableWallTopShortRight(21.125, 47));
	add(entities.stableWallTopShortLeft(33.5, 47));
	add(entities.stableWallTopShortRight(34.125, 47));
	add(entities.stableWallTopShortLeft(42.5, 47));
	add(entities.stableWallTopShortRight(43.125, 47));
	add(entities.stableWallTopShortLeft(51.5, 47));

	add(entities.stableWallHalfLeft(3.5, 47));
	add(entities.stableWallHalfRight(12.5, 47));
	add(entities.stableWallHalfLeft(13.5, 47));
	add(entities.stableWallSideShort(13, 46.875));
	add(entities.stableWallMiddleCenterTop(13.375, 46.209));
	add(entities.stableWallMiddleBottomNoCollision(13, 47));
	add(entities.stableWallSideNoCollider(13, 46));
	add(entities.stableWallHalfRight(33.5, 47));
	add(entities.stableWallHalfLeft(21.5, 47));
	add(entities.stableWallHalfRight(20.5, 47));
	add(entities.stableWallHalfRight(33.5, 47));
	add(entities.stableWallMiddleBottom(34, 47));
	add(entities.stableWallHalfLeft(34.5, 47));
	add(entities.stableWallHalfRight(42.5, 47));
	add(entities.stableWallHalfLeft(43.5, 47));
	add(entities.stableWallHalfRight(51.5, 47));

	add(entities.stableWallSide(3, 13.041666666666666));
	add(entities.stableWallSide(3, 10.041666666666666));
	add(entities.stableWallMiddleSideLeft(3, 10));
	add(entities.stableWallMiddleBottom(15, 10));
	add(entities.stableWallTop(5, 10));
	add(entities.stableWallTop(8, 10));
	add(entities.stableWallTop(11, 10));
	add(entities.stableWallTop(13, 10));
	add(entities.stableWallTop(17, 10));
	add(entities.stableWallTop(20, 10));
	add(entities.stableWallTop(23, 10));
	add(entities.stableWallSide(25, 10.041666666666666));
	add(entities.stableWallSide(25, 13.041666666666666));
	add(entities.stableWallMiddleTop(25, 10));
	add(entities.stableWallMiddleTop(30, 10));
	add(entities.stableWallTopShort(25, 10));
	add(entities.stableWallMiddleTop(25, 10));
	add(entities.stableWallTop(27, 10));
	add(entities.stableWallTop(28, 10));
	add(entities.stableWallTop(31, 10));
	add(entities.stableWallSide(37, 10.041666666666666));
	add(entities.stableWallSide(37, 13.041666666666666));
	add(entities.stableWallTop(34, 10));
	add(entities.stableWallTopShort(36, 10));
	add(entities.stableWallMiddleTop(37, 10));
	add(entities.stableWallSide(45, 10.041666666666666));
	add(entities.stableWallSide(45, 13.041666666666666));

	add(entities.stableWallMiddleTop(45, 10));
	add(entities.stableWallTop(47, 10));
	add(entities.stableWallSide(52, 13.041666666666666));
	add(entities.stableWallSide(52, 10.041666666666666));
	add(entities.stableWallTop(50, 10));
	add(entities.stableWallTopRight(52, 10));
	add(entities.stableWallSide(3, 22.041666666666668));
	add(entities.stableWallSide(3, 19.041666666666668));
	add(entities.stableWallSide(3, 16.041666666666668));
	add(entities.stableWallMiddleSideLeft(3, 22));
	add(entities.stableWallTop(6, 22));
	add(entities.stableWallTopShort(4, 22));
	add(entities.stableWallTop(12, 22));
	add(entities.stableWallTop(9, 22));
	add(entities.stableWallTop(15, 22));
	add(entities.stableWallTop(21, 22));
	add(entities.stableWallTop(18, 22));
	add(entities.stableWallSide(25, 19.041666666666668));
	add(entities.stableWallSide(25, 16.041666666666668));

	add(entities.stableWallMiddleSideRight(25, 22));
	add(entities.stableWallMiddleSideLeft(30, 22));
	add(entities.stableWallSide(30, 19.042));
	add(entities.stableWallSide(30, 16.042));
	add(entities.stableWallSide(30, 13.042));
	add(entities.stableWallSide(30, 10.042));
	add(entities.stableWallTopShort(30, 10));


	add(entities.stableWallTop(23, 22));
	add(entities.stableWallSide(37, 21.958333333333332));
	add(entities.stableWallSide(37, 16.041666666666668));
	add(entities.stableWallSide(37, 19));
	add(entities.stableWallTop(35, 22));
	add(entities.stableWallTopShort(38, 22));
	add(entities.stableWallMiddleBottom(37, 22));
	add(entities.stableWallTop(32, 22));
	add(entities.stableWallTop(47, 22));
	add(entities.stableWallTop(43, 22));
	add(entities.stableWallTopShort(45, 22));
	add(entities.stableWallTop(40, 22));
	add(entities.stableWallSide(52, 22.041666666666668));
	add(entities.stableWallSide(52, 19.041666666666668));
	add(entities.stableWallSide(52, 16.041666666666668));
	add(entities.stableWallMiddleSideRight(52, 22));
	add(entities.stableWallTop(50, 22));
	add(entities.stableWallSide(3, 28.041666666666668));
	add(entities.stableWallSideShort(3, 29));
	add(entities.stableWallSide(3, 25.041666666666668));
	add(entities.stableWallTop(5, 28));
	add(entities.stableWallTopShort(7, 28));
	add(entities.stableWallMiddleSideLeft(3, 28));
	add(entities.stableWallSideShort(14, 29));
	add(entities.stableWallTopShort(8, 28));
	add(entities.stableWallTopRight(9, 28));
	add(entities.stableWallSideNoCollider(9, 28.08));
	add(entities.stableWallSideShort(9, 29));
	add(entities.stableWallTopLeft(14, 28));
	add(entities.stableWallSideNoCollider(14, 28.08));
	add(entities.stableWallSideShort(20, 29));
	add(entities.stableWallTop(16, 28));
	add(entities.stableWallTopShort(18, 28));
	add(entities.stableWallTopShort(19, 28));
	add(entities.stableWallTopRight(20, 28));
	add(entities.stableWallSideNoCollider(20, 28.041666666666668));
	add(entities.stableWallTop(27, 28));
	add(entities.stableWallTopShort(29, 28));
	add(entities.stableWallTopLeft(25, 28));
	add(entities.stableWallTopRight(30, 28));
	add(entities.stableWallSideNoCollider(25, 28.041666666666668));
	add(entities.stableWallSideNoCollider(30, 28.041666666666668));
	add(entities.stableWallSideShort(25, 29));
	add(entities.stableWallSideShort(30, 29));
	add(entities.stableWallSideShort(35, 29));
	add(entities.stableWallTop(37, 28));
	add(entities.stableWallTopShort(39, 28));
	add(entities.stableWallTopLeft(35, 28));
	add(entities.stableWallSideNoCollider(35, 28.08));
	add(entities.stableWallSideShort(41, 29));
	add(entities.stableWallSideShort(46, 29));
	add(entities.stableWallTopShort(40, 28));
	add(entities.stableWallTopLeft(46, 28));
	add(entities.stableWallTopRight(41, 28));
	add(entities.stableWallSideNoCollider(41, 28.08));
	add(entities.stableWallSideNoCollider(46, 28.08));
	add(entities.stableWallSide(52, 28.041666666666668));
	add(entities.stableWallSideShort(52, 29));
	add(entities.stableWallSide(52, 25.041666666666668));
	add(entities.stableWallTop(48, 28));
	add(entities.stableWallTopShort(50, 28));
	add(entities.stableWallTopShort(51, 28));
	add(entities.stableWallMiddleSideRight(52, 28));
	add(entities.stableWallSide(3, 32.041666666666664));
	add(entities.stableWallSide(3, 35.041666666666664));
	add(entities.stableWallSide(3, 38.041666666666664));
	add(entities.stableWallTop(5, 32));
	add(entities.stableWallTopShort(7, 32));
	add(entities.stableWallMiddleSideLeft(3, 32));
	add(entities.stableWallMiddleSideLeft(3, 38));
	add(entities.stableWallTop(5, 38));
	add(entities.stableWallSide(14, 32.041666666666664));
	add(entities.stableWallSide(9, 32.08));
	add(entities.stableWallTopShort(8, 32));
	add(entities.stableWallMiddleSideRight(9, 32));
	add(entities.stableWallMiddleSideLeft(14, 32));
	add(entities.stableWallTop(8, 38));
	add(entities.stableWallTop(15, 38));
	add(entities.stableWallTop(11, 38));
	add(entities.stableWallMiddleTop(13, 38));
	add(entities.stableWallSideNoCollider(13, 38.08));
	add(entities.stableWallSide(20, 32.041666666666664));
	add(entities.stableWallTop(16, 32));
	add(entities.stableWallTopShort(18, 32));
	add(entities.stableWallTopShort(19, 32));
	add(entities.stableWallMiddleSideRight(20, 32));
	add(entities.stableWallTop(17, 38));
	add(entities.stableWallTop(23, 38));
	add(entities.stableWallTopShort(19, 38));
	add(entities.stableWallTopShort(20, 38));
	add(entities.stableWallMiddleTop(21, 38));
	add(entities.stableWallSideNoCollider(21, 38.041666666666664));
	add(entities.stableWallTop(27, 32));
	add(entities.stableWallTopShort(29, 32));
	add(entities.stableWallSide(25, 32.08));
	add(entities.stableWallSide(30, 32.08));
	add(entities.stableWallMiddleSideLeft(25, 32));
	add(entities.stableWallMiddleSideRight(30, 32));
	add(entities.stableWallTop(26, 38));
	add(entities.stableWallTop(29, 38));
	add(entities.stableWallSide(35, 32.041666666666664));
	add(entities.stableWallTop(37, 32));
	add(entities.stableWallTopShort(39, 32));
	add(entities.stableWallMiddleSideLeft(35, 32));
	add(entities.stableWallTop(32, 38));
	add(entities.stableWallTop(36, 38));
	add(entities.stableWallTop(39, 38));
	add(entities.stableWallMiddleTop(34, 38));
	add(entities.stableWallSideNoCollider(34, 38.041666666666664));
	add(entities.stableWallSide(41, 32.041666666666664));
	add(entities.stableWallSide(46, 32.08));
	add(entities.stableWallTopShort(40, 32));
	add(entities.stableWallMiddleSideRight(41, 32));
	add(entities.stableWallMiddleSideLeft(46, 32));
	add(entities.stableWallTop(45, 38));
	add(entities.stableWallTopShort(41, 38));
	add(entities.stableWallTopShort(42, 38));
	add(entities.stableWallMiddleTop(43, 38));
	add(entities.stableWallSideNoCollider(43, 38.041666666666664));
	add(entities.stableWallSide(52, 32.041666666666664));
	add(entities.stableWallSide(52, 35.041666666666664));
	add(entities.stableWallSide(52, 38.041666666666664));
	add(entities.stableWallTop(48, 32));
	add(entities.stableWallTopShort(50, 32));
	add(entities.stableWallTopShort(51, 32));
	add(entities.stableWallMiddleSideRight(52, 32));
	add(entities.stableWallTop(48, 38));
	add(entities.stableWallTopShort(50, 38));
	add(entities.stableWallTopShort(51, 38));
	add(entities.stableWallMiddleSideRight(52, 38));
	add(entities.stableWallSide(3, 41.041666666666664));
	add(entities.stableWallSide(3, 44.041666666666664));
	add(entities.stableWallSide(3, 47.041666666666664));

	add(entities.stableWallMiddleSideLeft(3, 47));
	//add(entities.stableWallSide(13, 40.041666666666664));
	add(entities.stableWallSide(13, 41.041666666666664));
	add(entities.stableWallSide(13, 42.7));
	add(entities.stableWallSide(21, 41.041666666666664));
	add(entities.stableWallSide(21, 44.041666666666664));
	add(entities.stableWallSide(21, 46.95));
	add(entities.stableWallMiddleBottom(21, 47));
	add(entities.stableWallSide(34, 41.041666666666664));
	add(entities.stableWallSide(34, 44.041666666666664));
	add(entities.stableWallSide(34, 46.95));
	add(entities.stableWallMiddleBottom(34, 47));
	add(entities.stableWallSide(43, 41.041666666666664));
	add(entities.stableWallSide(43, 44.041666666666664));
	add(entities.stableWallSide(43, 46.95));
	add(entities.stableWallMiddleBottom(43, 47));
	add(entities.stableWallSide(52, 41.041666666666664));
	add(entities.stableWallSide(52, 44.041666666666664));
	add(entities.stableWallMiddleSideRight(52, 47));
	add(entities.stableWallSide(52, 47.08));

										  
										  
										  
										  
										  
										   
																							 
										  
											
										   
										   
											
											  
										  
										  
										  
										  
										  
										  
										  
										  
										  
											   
										
										  
										 
												   
								 
									   
									   
																																										  

	//doorbotoms
	add(entities.stableDoorBottom(32.5, 21.5));
	add(entities.stableDoorBottom(39.5, 21.5));
	add(entities.stableDoorBottom(39.5, 15.5));
	add(entities.stableDoorBottom(49.5, 16.5));
	add(entities.stableDoorBottom(8.5, 37.5));
	add(entities.stableDoorBottom(27.5, 37.5));
	add(entities.stableDoorBottom(38.5, 37.5));
	add(entities.stableDoorBottom(47.5, 37.5));

	//corridor benches
	add(entities.benchMetal2(48.9375, 32));
	add(entities.benchMetal2(5.9375, 32));
	add(entities.benchMetal2(43.9375, 22));
	add(entities.benchMetal2(48.9375, 22));

	//things
	add(entities.stablecafestand1(6.3125, 12.42));
	add(entities.stablecafestand2(11.125, 10.042));
	add(entities.stablecafestand3(3.125, 12.25));
	add(entities.cafestandglass1(6.3125, 12.42));
	add(entities.cafestandglass2(11.125, 10.084));
	add(entities.radio1tall(6.3125, 12.46));

	add(entities.collider3x1nofly(5.40625, 12.375));
	add(entities.collider3x1nofly(7.875, 12.375));
	add(entities.collider3x1nofly(9.125, 12.375));
	add(entities.collider3x1nofly(5.40625, 12.125));
	add(entities.collider3x1nofly(7.875, 12.125));
	add(entities.collider1x3nofly(10.34375, 9.84));
	add(entities.collider1x3nofly(11.125, 9.84));

	//kitchen
	add(entities.mug1tall(13.21875, 9.21)).interact = give(entities.mug1.type);
	add(entities.mug1tall(13.34375, 9.375)).interact = give(entities.mug1.type);
	add(entities.mug1tall(13.75, 9.46)).interact = give(entities.mug1.type);
	add(entities.mug1tall(13.53125, 9.55)).interact = give(entities.mug1.type);
	add(entities.mug1tall(13.25, 9.71)).interact = give(entities.mug1.type);
	add(entities.mug1tall(13.65625, 9.8)).interact = give(entities.mug1.type);
	add(entities.teapot1tall(13.65625, 9.09)).interact = give(entities.teapot1held.type);

	add(entities.radio1tall(8.75, 4.25));
	add(entities.stableWallSide(3, 4));
	add(entities.stableWallSide(3, 7));
	add(entities.stableWallSide(15, 4));
	add(entities.stableWallSide(15, 7));
	add(entities.stableWallNoCover(4.5, 4));
	add(entities.stableWallNoCover(7.5, 4));
	add(entities.stableWallNoCover(10.5, 4));
	add(entities.stableWallNoCover(13.5, 4));
	add(entities.stableWallTopLeft(3, 4));
	add(entities.stableWallTop(4.5, 4));
	add(entities.stableWallTop(7.5, 4));
	add(entities.stableWallTop(10.5, 4));
	add(entities.stableWallTop(13.5, 4));
	add(entities.stableWallTopRight(15, 4));
	add(entities.stableWallSide(15, 9.75));
	add(entities.stableWallSingle(3.5, 10));
	add(entities.stableWallArcKitchen(5.5, 10));
	add(entities.stableWallArcKitchenDoors(5.5, 10));
	add(entities.stableWallSingle(6.5, 10));
	add(entities.stableWindowKitchen(8.5, 10));
	add(entities.stableWall(11.5, 10));
	add(entities.stableWall(14.5, 10));

	add(entities.stellar1metal(3.875, 4.542));
	add(entities.fridge2clean(5.15625, 4.375));
	add(entities.fridge2clean(6.375, 4.375));
	add(entities.fridge2clean(7.59375, 4.375));
	add(entities.table1metalstableonly(8.4375, 4.25));
	add(entities.microwaveTall(14.375, 4.5));
	add(entities.oven(10.40625, 4.09));
	add(entities.oven(11.40625, 4.09));
	add(entities.oven(12.40625, 4.09));
	add(entities.ovenside(10.375, 4.2));
	add(entities.pan1(9.75, 4.125)).interact = give(entities.pan2.type);
	add(entities.pan1(12.28125, 4.17)).interact = give(entities.pan2.type);
	add(entities.pan2(10.96875, 4.542)).interact = give(entities.pan2.type);
	add(entities.benchMetal(14.5, 5.375));

	add(entities.kitchencabinet1(13.40625, 4.09));
	add(entities.kitchencabinet2(14.375, 4.09));
	add(entities.bowl2Tall(13.15625, 4.25));
	add(entities.knifeTall(4, 4.583333333333333)).interact = give(entities.knife.type);

	add(entities.table1metal(11.65625, 8.75));
	add(entities.table1metal(12.5625, 8.75));
	add(entities.table1metal(13.46875, 8.75));
	add(entities.table1metal(14.375, 8.75));

	add(entities.teapot1tall(9.03125, 4.375)).interact = give(entities.teapot1held.type);
	add(entities.mug1tall(8.6875, 4.5)).interact = give(entities.mug1.type);

	add(entities.neon1(5, 4.125));
	add(entities.neon1(9, 4.125));
	add(entities.neon1(13, 4.125));

	add(entities.metalshelf1(3.125, 12.625));
	add(entities.lemonade2Tall2(3.28125, 12.625)).interact = give(entities.lemonade2.type);
	add(entities.drapis1Tall2(3.25, 12.625)).interact = give(entities.drapis1.type);
	add(entities.sparkleCola1Tall2(3.28125, 12.625)).interact = give(entities.sparklecola1.type);
	add(entities.evergrain1Tall2(3.25, 12.625)).interact = give(entities.evergrain1.type);
	add(entities.collider1x3nofly(3, 10));
	add(entities.benchMetal(14.5, 11.125));
	add(entities.table2metal(16, 11));
	add(entities.benchMetal(17.5, 11.125));

	add(entities.benchMetal(20.5, 11.125));
	add(entities.table2metal(22, 11));
	add(entities.benchMetal(23.5, 11.125));


	add(entities.benchMetal(4, 16.125));
	add(entities.table2metal(5.5, 16));
	add(entities.benchMetal(7, 16.125));

	add(entities.benchMetal(10.5, 16.125));
	add(entities.table2metal(12, 16));
	add(entities.benchMetal(13.5, 16.125));


	add(entities.benchMetal(20.5, 16.125));
	add(entities.table2metal(22, 16));
	add(entities.benchMetal(23.5, 16.125));

	add(entities.table1metal(12.25, 45.5));
	add(entities.benchMetal(23, 41.125));
	add(entities.table2metal(24.5, 41));
	add(entities.benchMetal(26, 41.125));
	add(entities.benchMetal2(24.5, 40.25));
	add(entities.benchMetal2(24.5, 43.625));

	add(entities.benchMetal(29, 41.125));
	add(entities.table2metal(30.5, 41));
	add(entities.benchMetal(32, 41.125));
	add(entities.benchMetal2(30.5, 43.625));
	add(entities.retrotvsquare(30.5, 41.125));
	add(entities.retrotvsquarenoise(30.5, 41.125));

	//living quarters
	//left room
	add(entities.benchMetal2(35.40625, 38));
	add(entities.bedLeft(35.34375, 39.5));
	add(entities.bedLeft(35.34375, 41.5));
	add(entities.bedLeft(35.34375, 43.5));
	add(entities.bedLeft(35.34375, 45.5));
	add(entities.bedRight(41.6875, 39.5));
	add(entities.bedRight(41.6875, 41.5));
	add(entities.bedRight(41.6875, 43.5));
	add(entities.bedRight(41.6875, 45.5));
//right room
	add(entities.benchMetal2(44.40625, 38));
	add(entities.bedLeft(44.34375, 39.5));
	add(entities.bedLeft(44.34375, 41.5));
	add(entities.bedLeft(44.34375, 43.5));
	add(entities.bedLeft(44.34375, 45.5));
	add(entities.bedRight(50.6875, 39.5));
	add(entities.bedRight(50.6875, 41.5));
	add(entities.bedRight(50.6875, 43.5));
	add(entities.bedRight(50.6875, 45.5));

	//kitchen tables for gingerbreadhouse or pizzabox
	//add(entities.table1metal(23.75, 14.25));
	add(entities.table1metal(23.5, 14.25));

	//terminals
	add(entities.terminal(5.34375, 22.042));
	add(entities.terminalScan(5.4375, 22.042));
	add(entities.terminalButtons(5.46875, 22.042));
	add(entities.terminalOn(30.8125, 38.0416666666667));
	add(entities.terminalScan(30.90625, 38.0416666666667));
	add(entities.terminalButtons(30.93755, 38.0416666666667));


	add(entities.terminal1left(42.03125, 38.042));
	add(entities.table1metal(42.375, 38));
	add(entities.terminal1left(51.03125, 38.042));
	add(entities.table1metal(51.375, 38));

	//crates
	add(entities.crate1A(36.1875, 12.042));
	add(entities.crate1AHigh(35.875, 12.125));
	add(entities.crate1B(36.34375, 10.92));
	add(entities.crate1B(35.25, 11.084));

	add(entities.collider1x1nofly(34.40625, 10.709));
	add(entities.collider2x1nofly(34.875, 11.209));
	//add(entities.crate1A(47.78125, 11.166666666666666));
	//add(entities.crate1A(46.90625, 11.416666666666666));
	//add(entities.crate1AHigh(47.15625, 11.458333333333334));
	//add(entities.crate1B(46.4375, 11));
	//add(entities.crate1A(51.1875, 17.25));
	//add(entities.crate1AHigh(50.96875, 17.333333333333332));
	//add(entities.crate1B(50.65625, 16.583333333333332));

	//lockers
	add(entities.locker1metal(21.625, 38.5));
	add(entities.locker1metal(22.28125, 38.5));
	add(entities.locker1metal(22.9375, 38.5));
	add(entities.locker1metal(23.59375, 38.5));
	add(entities.locker2metal(24.25, 38.5));
	add(entities.locker2metal(24.90625, 38.5));

	add(entities.locker2metal(32.03125, 38.5));
	add(entities.locker1metal(32.6875, 38.5));
	add(entities.locker1metal(33.34375, 38.5));

	//security room
	//add(entities.cagebig1(37.71875, 10));
	//add(entities.cagebig1(39.75, 10));
	//add(entities.cagebig1(41.78125, 10));
	//add(entities.cagebig1top(37.125, 11.2083333333333));
	//add(entities.cagebig1top(39.15625, 11.2083333333333));
	//add(entities.cagebig1top(41.1875, 11.2083333333333));

	add(entities.stablecagenew1(38.625, 12));
	add(entities.stablecagenew1(40.97, 12));
	add(entities.stablecagenew1(43.3125, 12));

	add(entities.stableWallMiddleCenterBottomNoColliderSecurity(39.21875, 12));
	add(entities.stableWallMiddleCenterBottomNoColliderSecurity(41.5625, 12));
	add(entities.stableWallMiddleCenterBottomNoColliderSecurity(43.90625, 12));

	add(entities.stableWallMiddleTop(39.34375, 10));
	add(entities.stableWallMiddleTop(41.6875, 10));
	add(entities.stableWallMiddleTop(44.03125, 10));

	add(entities.stableWallSideNoCollider(39.34375, 10.042));
	add(entities.stableWallSideNoCollider(41.6875, 10.042));
	add(entities.stableWallSideNoCollider(44.03125, 10.042));
	add(entities.stableWallSideNoCollider(39.34375, 10.59));
	add(entities.stableWallSideNoCollider(41.6875, 10.59));
	add(entities.stableWallSideNoCollider(44.03125, 10.59));
	add(entities.stableWallSideNoCollider(39.34375, 11));
	add(entities.stableWallSideNoCollider(39.34375, 11.625));
	add(entities.stableWallSideNoCollider(41.6875, 11));
	add(entities.stableWallSideNoCollider(41.6875, 11.625));
	add(entities.stableWallSideNoCollider(44.03125, 11));
	add(entities.stableWallSideNoCollider(44.03125, 11.625));

	add(entities.wallsweapons2(48.40625, 10.083333333333334)).interact = give(entities.baton.type);
	add(entities.stableWallSide(37, 15.042));
	add(entities.stableWallSide(45, 15.042));
	add(entities.stableWallMiddleSideRight(45, 16));
	add(entities.stableWallMiddleSideLeft(37, 16));
	add(entities.stableWallTopShort(38, 16));
	add(entities.stableWallTop(40, 16));
	add(entities.stableWallTop(43, 16));
	add(entities.stableWallSingle(37.5, 16));
	add(entities.stableWallSingle(44.5, 16));
	add(entities.stableWall(42.5, 16));
	add(entities.mane6shelf(42.65625, 16.042));
	add(entities.radio1tall(41.3125, 16.125));
	add(entities.posterWoodenboardTallSecurity(42.9375, 16.042));
	add(entities.cabinetoffice1tall(44.53125, 16.042));
	add(entities.stableWallMiddleCenterBottom(44.875, 18.75));
	add(entities.stableWallMiddleCenterBottom(12.875, 42.75));
	add(entities.stableWallSide(45, 17.042));
	add(entities.stableWallSide(52, 17.042));

	add(entities.cctvscreen(46.0625, 10.042));
	add(entities.cctvscreenscan(46.15625, 10.084));

	add(entities.benchMetal(48, 11.25));
	add(entities.benchMetal(49, 11.25));

	add(entities.stableWallMiddleSideRight(52, 17));
	add(entities.stableWallMiddleSideLeft(45, 17));
	add(entities.stableWallTop(47, 17));
	add(entities.stableWallTop(50, 17));

	add(entities.stableWall(46.5, 17));
	add(entities.stableWallSingle(51.5, 17));
	add(entities.stableWallSingle(37.5, 16));
	add(entities.stableWallTop(39, 10));
	add(entities.stableWallTop(42, 10));
	add(entities.stableWallTop(44, 10));

	add(entities.stablesecuritystand1(41.78125, 17.67));
	add(entities.stablesecuritystand2(40.78125, 16.084));
	add(entities.stablesecuritystand3(44.40625, 17.67));


	add(entities.terminal1rightTall(40.90625, 17.709));
	add(entities.retrochairrightA(42.5, 16.34));

	add(entities.locker2metal(50.21875, 10.42));
	add(entities.locker2metal(50.875, 10.42));
	add(entities.locker2metal(51.53125, 10.42));


	add(entities.locker1metalside(51.53125, 10.958333333333334));
	add(entities.locker1metalside(51.53125, 11.833333333333334));
	add(entities.locker1metalside(51.53125, 12.708333333333334));
	add(entities.locker1metalside(51.53125, 13.583333333333334));
	add(entities.locker1metalside(51.53125, 14.458333333333334));
	add(entities.locker1metalside(51.53125, 15.333333333333334));

	add(entities.locker1metalside(45.4375, 12.708333333333334));
	add(entities.locker1metalside(45.4375, 13.583333333333334));
	add(entities.locker1metalside(45.4375, 14.458333333333334));
	add(entities.locker1metalside(45.4375, 15.333333333333334));

	add(entities.muffin1tall(51.34375, 10.458333333333334));
	add(entities.tablefan1tall(42.875, 18));

	//add(entities.cccccccccccccccccccccc(aaaaaaaaa, bbbbbbbbbbbbb));

	//hospital room
	add(entities.hospitalbedRight(14.28125, 38.6666666666667));
	add(entities.hospitalbedRight(14.28125, 41));
	add(entities.hospitalbedRight(14.28125, 45.375));
	add(entities.hospitalbedLeft(19.75, 38.0833333333333));
	add(entities.hospitalbedLeft(19.75, 40.2916666666667));
	add(entities.hospitalbedLeft(19.75, 42.5416666666667));
	add(entities.hospitalbedLeft(19.75, 45.375));
	add(entities.ivstand1(13.40625, 40.125));
	add(entities.ivstand1(20.15625, 42.4166666666667));
	add(entities.ivstand2nocollider(13.9375, 38.4166666666667));
	add(entities.posterHospitalxray(18.625, 38.0416666666667));
	add(entities.stablemedicalsofa1(11.75, 38.0416666666667));
	add(entities.stablemedicalsofa2(12.28125, 41.75));
	add(entities.posterWoodenboardTall(5.09375, 38.0416666666667));
	add(entities.cabinetoffice1tall(3.4375, 38.0416666666667));
	add(entities.cabinetoffice1tall(4.09375, 38.0416666666667));
	add(entities.stablemedicalstand1(5.71875, 40.084));
	add(entities.stablemedicalstand2(6.03125, 38.0417));
	add(entities.stablemedicalstand3(3.125, 40.084));
	add(entities.medicalCabinet(16.625, 38.125));
	add(entities.cabinetglass1(16.625, 38.17));
	add(entities.radio1tall(6.3125, 38.125));
	add(entities.terminal1leftTall(6.15625, 38.125));
	add(entities.retrochairleftA(5.1875, 38.084));


	//extinguishers
	add(entities.extinguisher1wallmount(7.46875, 22)).interact = give(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmount(37.5625, 16)).interact = give(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmount(12.46875, 10)).interact = give(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmount(6.46875, 10)).interact = give(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmount(35.53125, 32)).interact = give(entities.extinguisher1held.type);
	add(entities.extinguisher1wallmountGlass(7.46875, 22));
	add(entities.extinguisher1wallmountGlass(37.5625, 16));
	add(entities.extinguisher1wallmountGlass(12.46875, 10));
	add(entities.extinguisher1wallmountGlass(6.46875, 10));
	add(entities.extinguisher1wallmountGlass(35.53125, 32));

	//intercoms
	add(entities.intercom(17.46875, 32.042));
	add(entities.intercom(46.5, 22.084));
	add(entities.intercom(22.5, 10.042));
	add(entities.intercom(40.5, 38.042));
	add(entities.intercom(49.5, 38.042));

	//cctvs
	add(entities.cctv2(7.125, 10.084));
	add(entities.cctvMoving(14.21875, 22.042));
	add(entities.cctvMoving(34.21875, 22.042));
	add(entities.cctv1(41.28125, 22.084));
	add(entities.cctv1(28.34375, 32.042));
	add(entities.cctv1(20.21875, 38.042));
	add(entities.cctvMoving(17.1875, 10.084));
	add(entities.cctv2(3.3125, 22.042));
	add(entities.cctvMoving(16.1875, 32.1));
	add(entities.cctv2(26.1875, 38.1));
	add(entities.cctv2(37.34375, 16.042));
	add(entities.cctv1(43.75, 12.042));

	add(entities.cctv2(45.40625, 17.042));
	add(entities.cctv1(51.15625, 17.042));

	//fans
	add(entities.ventFanOn(4.5, 32.042));
	add(entities.ventFanOn(7.5, 32.042));
	add(entities.ventFanOn(15.5, 32.042));
	add(entities.ventFanOn(39.5, 32.042));
	add(entities.ventFanOn(47.5, 32.042));
	add(entities.ventFanOff(18.5, 32.042));
	add(entities.ventFanOff(36.5, 32.042));
	add(entities.ventFanOff(50.5, 32.042));

	//pipe
	add(entities.pipe(16.625, 10.125));
	add(entities.pipe(34.3125, 10.125));
	add(entities.pipe(29.34375, 32.041666666666664));
	add(entities.pipe(3.4375, 32.041666666666664));
	add(entities.pipe(25.78125, 38.208333333333336));

	add(entities.stellar1metal(31.0625, 10.625));
	add(entities.ducttapeTall1 (30.59375, 10.625)).interact = give(entities.ducttape.type);
	add(entities.blowtorchTall (31.375, 10.75)).interact = give(entities.blowtorch.type);
	add(entities.bucketwater (32.5625, 10.5));
	add(entities.broomstanding (32.28125, 10.125));
	//cages
	add(entities.cage1(34.4375, 11.25));
	add(entities.cage1top(34.4375, 11.875));
	add(entities.cage1(36, 16));
	add(entities.cage1top(36, 16.625));
	add(entities.cage2new(30.75, 14.75));
	add(entities.cage2newtop(30.75, 15.6666666666667));

	//lights
	add(entities.neon1(6, 10.125));
	//add(entities.neon1(15, 10.125));
	add(entities.neon1(16.5, 38.125));
	add(entities.neon1(17, 32.041666666666664));
	add(entities.neon1(23.5, 38.125));
	add(entities.neon1(31.5, 38.125));
	add(entities.neon1(37, 22.125));
	//add(entities.neon1(38, 32.041666666666664));
	add(entities.neon1(38.5, 38.125));

	add(entities.neon2(38.0625, 11.042));
	add(entities.neon3(42.8125, 11.042));

	//add(entities.neon1(44, 22.125));
	add(entities.neon1(47.5, 38.125));
	//add(entities.neon1(49, 32.041666666666664));
	add(entities.neon1(48.5625, 10.125));
	//add(entities.neon1(6, 32.041666666666664));
	add(entities.neon1(7, 22.125));
	add(entities.neon1(7.5, 38.125));
	add(entities.neon1(16.5, 22.125));
	add(entities.neon2(14.0625, 42));
	add(entities.neon2(35.0625, 43));
	add(entities.neon2(38.0625, 16));
	add(entities.neon2(4.0625, 16));
	add(entities.neon2(4.0625, 43));
	add(entities.neon2(44.0625, 43));
	add(entities.neon3(11.78125, 42));
	add(entities.neon3(19.78125, 43));
	add(entities.neon3(41.78125, 43));
	add(entities.neon3(50.78125, 43));

	//food
	add(entities.bowl1(4.8125, 16.75));
	add(entities.bowl2(15.3125, 12.375));
	add(entities.soup1(5.9375, 16.875));
	add(entities.muffin1(12.34375, 16.25)).interact = give(entities.muffin1.type);
	add(entities.muffin1(3.875, 12.2917)).interact = give(entities.muffin1.type);
	add(entities.lemonade1(12.5, 16.042));
	add(entities.bowl4(12.03125, 17.25));
	add(entities.pie1(21.25, 12));
	add(entities.salad1(22.46875, 11.1));
	add(entities.banana(11.5, 16.625)).interact = give(entities.banana.type);
	add(entities.chickenplate1(22.40625, 16.17)).interact = give(entities.chicken1held.type);
	add(entities.mug1(22.625, 11.67)).interact = give(entities.mug1.type);
	add(entities.cookies1(16.5, 11.25)).interact = give(entities.cookie.type);
	add(entities.sparklecola1(5.34375, 16.25)).interact = give(entities.sparklecola1.type);
	add(entities.sparklecola1(5.625, 16.875)).interact = give(entities.sparklecola1.type);
	add(entities.sparklecola1(16.25, 11.46)).interact = give(entities.sparklecola1.type);
	add(entities.whiskey1(21.625, 12.042)).interact = give(entities.whiskey1.type);
	add(entities.bottle1(15.875, 11.875)).interact = give(entities.bottle1.type);
	add(entities.bottle2(22.1875, 16.71)).interact = give(entities.bottle2.type);
	add(entities.apple(22.21875, 11.042)).interact = give(entities.apple.type);
	add(entities.orange(21.6875, 17.25)).interact = give(entities.orange.type);
	add(entities.croissant1Tall(10.375, 12.459));
	add(entities.croissant1(21.53125, 16.71));
	add(entities.whiskey1(43.5, 46.75)).interact = give(entities.whiskey1.type);

	add(entities.pizzabox1(23.5, 14.3));

	//posters
	add(entities.posterPeaceTall(38, 32.042));
	add(entities.posterholder(38, 32.042));

	add(entities.posterVictoryTall(32.78125, 10.042));


	add(entities.posterPinkieTall(6, 32.042));
	add(entities.posterholder(6, 32.042));

	add(entities.posterHardworkTall(18.5, 22.042));
	add(entities.posterholderwork(18.5, 22.042));

	add(entities.posterHardworkTall(15, 10.042));
	add(entities.posterholderwork(15, 10.042));

	add(entities.posterVictory2Tall(46.90625, 17.084));


	add(entities.posterTwilightTall(49, 32.042));
	add(entities.posterholder(49, 32.042));

	add(entities.posterSafeTall(44, 22));
	add(entities.posterholderSafe(44, 22));

	//signs
	add(entities.stabletec(19.5, 10.041666666666666));
	add(entities.stabletec(36, 22.041666666666666));


	//trash bin
	add(entities.trashbin2b(4.3125, 32.5));
	add(entities.trashbin2b(51.40625, 32.5));
	add(entities.trashbin2b(24.53125, 10.375));

	//elevator
	add(entities.elevatorFloor(27.5, 29.75));
	add(entities.elevatorTop(27.5, 31.75));

	//door
	const stableElevator = add(entities.stableElevatorOpen(27.5, 32));
																								
	add(entities.elevatorlamp(27.5, 32));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
	add(entities.triggerHouseDoor(27.5, 30.8)).trigger = (_, client) => goToMap(world, client, 'stable', 'stableFloor1');
	//trigger = (_, client) => world.kick(client, 'unstuck');

	const hvoid = createHoverVoid(world, map);
	//false = V, true = H
	hvoid(1.875, 5, 46, false);
	hvoid(15.125, 5, 6, false);
	hvoid(52.125, 11, 40, false);
	hvoid(3.125, 31.75, 5, true);
	add(entities.sewersVoid(7.875, 31.75));
	hvoid(14.125, 31.75, 5, true);
	add(entities.sewersVoid(18.875, 31.75));
	hvoid(35.125, 31.75, 5, true);
	add(entities.sewersVoid(39.875, 31.75));
	hvoid(46.125, 31.75, 5, true);
	add(entities.sewersVoid(50.875, 31.75));
	add(entities.sewersVoid(25.125, 31.75));
	add(entities.sewersVoid(28.875, 31.75));

	add(entities.kuler(46.03125, 17.625));
	add(entities.kuler(18.6875, 10.625));

	add(entities.vending1(50.21875, 22.125));
	add(entities.vendingGlass(50.21875, 22.125));
	add(entities.vendingCola(50.4375, 22.125));
	add(entities.vendingCola(50.6875, 22.125));
	add(entities.vendingEmpty1(50.9375, 22.125));
	add(entities.vendingPink(50.4375, 22.125));
	add(entities.vendingPink(50.6875, 22.125));
	add(entities.vendingPink(50.9375, 22.125));
	add(entities.vendingEmpty3(50.4375, 22.125));
	add(entities.vendingLemon(50.6875, 22.125));
	add(entities.vendingLemon(50.9375, 22.125));

	if (BETA) {
	add(entities.triggerHouseDoor(27.5, 10.625)).trigger = (_, client) => teleportTo(client, 27.46875, 6.25);
	add(entities.routePole(26.53125, 10.5));
	add(entities.routePole(28.46875, 10.875));
	add(entities.routePole(26.53125, 10.875));
	add(entities.routePole(28.46875, 10.5));
	add(entities.triggerManhole(25.625, 8.5)).trigger = (_, client) => teleportTo(client, 27.46875, 6.25);

	map.spawns.set('stable3Exit', rect(41, 5, 1, 1));
	
	add(entities.stableWallNoCover(26.5, 4));
	add(entities.stableWallNoCover(29.5, 4));
	add(entities.stableWallNoCover(32.5, 4));
	add(entities.stableWallNoCover(35.5, 4));
	add(entities.stableWallNoCover(38.5, 4));
	add(entities.stableElevatorOpen(41.5, 4));
	add(entities.stableElevatorShadow(40.96875, 3.875));
	add(entities.stableWallNoCover(43.5, 4));
	add(entities.stableWallSide(25.00, 4.042));
	add(entities.stableWallSide(25.00, 6.75));
	add(entities.stableWallSide(45.00, 6.50));
	add(entities.stableWallSide(45.00, 4.042));
	add(entities.stableWallTopLeft(25.00, 4.00));
	add(entities.stableWallTop(27.00, 4.00));
	add(entities.stableWallTop(30.00, 4.00));
	add(entities.stableWallTop(33.38, 3.00));
	add(entities.stableWallTop(33.00, 4.00));
	add(entities.stableWallTop(36.00, 4.00));
	add(entities.stableWallTop(38.69, 2.29));
	add(entities.stableWallTop(39.00, 4.00));
	add(entities.stableWallTop(42.00, 4.00));
	add(entities.stableWallTop(43.00, 4.00));
	add(entities.stableWallTopRight(45.00, 4.00));
	add(entities.elevatorTop(41.50, 4.00));
	add(entities.elevatorFloor(41.50, 1.75));
	add(entities.elevatorlamp(41.50, 4.00));
	add(entities.cctv1(39.25, 4.08));
	add(entities.pipe(27.00, 4.08));
	add(entities.ventFanOff(31.50, 4.08));
	add(entities.ventFanOff(34.50, 4.08));
	add(entities.triggerHouseDoor(41.5, 2.75)).trigger = (_, client) => goToMap(world, client, 'stable3', 'stableFloor3');
	}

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
