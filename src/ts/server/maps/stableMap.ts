import * as fs from 'fs';
import { pathTo } from '../paths';
import { random } from 'lodash';
import { ServerMap, MapUsage, ServerEntity, NPC } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, pickConfetti } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, MessageType, Holiday, ServerFlags } from '../../common/interfaces';
import { hasFlag } from '../../common/utils';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { OvermareAnimation, stableDoorAnimation, stableDoorAlarmAnimation } from '../../common/entities';
import { setEntityName, setEntityAnimation } from '../entityUtils';
import { createHoverVoid } from '../controllerUtils';
//import { holdItem } from '../playerUtils';
import { sayToAll } from '../chat';
import * as ctrl from '../controllers';
import { encryptInfo } from '../characterUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable1.json'), 'utf8'));

export function createStableMap(world: World): ServerMap {
	const map = createServerMap('stable', MapType.Stable, 7, 7, TileType.None, MapUsage.Public);

	map.spawnArea = rect(24.75, 53, 2.15, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor1', rect(19, 34.5, 1, 1));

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
	const isHalloween = holiday === Holiday.Halloween;
	const isNewYears = holiday === Holiday.NewYears;

	if (isHalloween) {
		//doorseye
	//	const addDoorseye = (x: number, y: number) => {
	//		const entity = add(entities.halo_doorseye(x, y));
	//		let delay = 30;

	//		entity.serverUpdate = delta => {
		//		delay -= delta;

		//		if (delay < 0) {
		//			const rand = Math.random();

		//			if (rand < 0.1) {
		//				setEntityAnimation(entity, doorseyeAnimation.Closed);
			//			delay = random(30, 80, true);
		//			} else {
			//			setEntityAnimation(entity, doorseyeAnimation.Opening);
		//				delay = random(5, 10, true);
			//		}
			//	}
			//};
		//};
		//addDoorseye(36.5, 28);

		add(entities.halo_stableElevatorBroken(19.5, 34));
		add(entities.halo_stableElevatorBlood (19.03125, 33.61));
		add(entities.halo_stableWindowBlood (22.5, 34));
		add(entities.stableWallSingleNoCover (24.5, 34));
		add(entities.stableWallSingleNoCover (25.5, 34));
		add(entities.skull2(28.375, 35.75));
		add(entities.deadPony(35.4375, 35.25));
		add(entities.bloodfloor1(35.25, 35));
		add(entities.bloodwall2(29.3, 35.05));
		add(entities.bloodfloor2(39.1875, 38));
		add(entities.bloodfloor3(29.4375, 28.2083));
		add(entities.deadPony(24.8125, 34.2));
		add(entities.bloodwall3(24.90625, 34.0416666666667));
		add(entities.bloodfloor3(23.6875, 33.875));
		add(entities.bloodwall1(24.0625, 34.0416666666667));
		add(entities.pistol10mm(24.375, 34.5));

		add(entities.shells1(18.625, 38));
		add(entities.shells4(30.4, 35));
		add(entities.smg10mm(32, 35.1));
		add(entities.shells6(19.1875, 34));
		add(entities.shells7(24.71875, 34.5833333333333));
	}

	if (isNewYears) {
		add(entities.confetti1 (32.65625, 29.083333333333332));
		add(entities.confetti1 (35.6875, 30.166666666666668));
		add(entities.confetti1 (19.59375, 37.833333333333336));
		add(entities.confetti2 (17, 38.125));
		add(entities.confetti2 (18.875, 35.833333333333336));
		add(entities.confetti1 (24.875, 35.541666666666664));
		add(entities.confetti1 (27.0625, 37.791666666666664));
		add(entities.confetti1 (35.375, 38.541666666666664));
		add(entities.confetti1 (33.28125, 37.166666666666664));
		add(entities.confetti1 (37.65625, 36.541666666666664));
	}
}

function updateMainMapSeason(holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

add(entities.stableWallTopShortRight (32.125, 45));
add(entities.stableWallTopShortLeft (40.5, 45));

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
addStableDoor(37.5, 35);

//Overmare
	const addOvermare = (x: number, y: number) => {
		const entity = add(entities.npcOvermare(x, y) as NPC);
		setEntityName(entity, 'Overmare');
		entity.encryptedInfoSafe = encryptInfo('DAv08/SEyWzxs9C3kMBAVXazwWqSkpLkKmTtqsi2SpeMJ482QIRiBVgCfgAYAHMXBol5UEzRE2GANEM4QEBcAKEQoKzwDQFd3VZhEzQRd0EXdAEU');
		entity.options = { npc : true };
		const entityBlink = add(entities.npcOvermareBlink(x, y));
		add(entities.npcShadow(x, y));

		let delay = 5;
		let blinkDelay = 5;
		let boopDelay = 5;

		entity.boopX = 0.25;
		entity.boop = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(entity, 'OcO', 'oco', MessageType.Thinking, {}), 500);
				boopDelay = 5;
			}
		};

		entity.serverUpdate = delta => {
			delay -= delta;
			boopDelay -= delta;
			blinkDelay -= delta;

			if (delay < 0) {
				const rand = Math.random();

				if (rand < 0.5) {
					sayToAll(entity, 'Hello there, welcome to Stable 49!', 'hello', MessageType.System, {});
					setEntityAnimation(entityBlink, OvermareAnimation.Stand);
					delay = random(12, 16, true);
				} else {
					sayToAll(entity, 'Check our Help page to see all available commands!', 'help', MessageType.System, {});
					setEntityAnimation(entityBlink, OvermareAnimation.Stand);
					delay = random(12, 16, true);
				}
			}

			if (blinkDelay < 0) {
				setEntityAnimation(entityBlink, OvermareAnimation.Blink);
				blinkDelay = random(4, 6, true);
			}
		};
	};
	addOvermare(30.125, 31);

	//stable door open
	add(entities.stableWallDoor (27.5, 43));
	add(entities.stableDoorBottom(27.5, 42.5));
	add(entities.terminalDoorOff (26.3125, 43.042));

	//stable entrace stabledoor room vault

	add(entities.terminalOn (29.5, 43.042));
	add(entities.terminalScan (29.59375, 43.084));
	add(entities.terminalButtons (29.625, 43.084));

	add(entities.benchMetal (21.5, 43.5));
	add(entities.benchMetal (21.5, 46.5));
	add(entities.benchMetal (31.5, 43.5));
	add(entities.benchMetal (31.5, 46.5));

	add(entities.erTopTop (24.53125, 48.92));
	add(entities.erTopTop (27, 48.92));
	add(entities.erDerp1 (21.125, 50.375));
	add(entities.erDerp2 (31.78125, 50.375));
	add(entities.erWallLeft (24.53125, 51.125));
	add(entities.erWallRight (26.96875, 51.125));
	add(entities.erStairs (24.6875, 48.875));
	add(entities.erTop (21.125, 50.25));
	add(entities.erTop (21.625, 50.25));
	add(entities.erTop (22.125, 50.25));
	add(entities.erTop (22.625, 50.25));
	add(entities.erTop (23.125, 50.25));
	add(entities.erTop (23.625, 50.25));
	add(entities.erTop (24.125, 50.25));
	add(entities.erTop (27.125, 50.25));
	add(entities.erTop (27.625, 50.25));
	add(entities.erTop (28.125, 50.25));
	add(entities.erTop (28.625, 50.25));
	add(entities.erTop (29.125, 50.25));
	add(entities.erTop (29.625, 50.25));
	add(entities.erTop (30.125, 50.25));
	add(entities.erTop (30.625, 50.25));
	add(entities.erTop (31.125, 50.25));
	add(entities.erTop (31.625, 50.25));
	add(entities.erWallMiddle (21.125, 51.125));
	add(entities.erWallMiddle (21.625, 51.125));
	add(entities.erWallMiddle (22.125, 51.125));
	add(entities.erWallMiddle (22.625, 51.125));
	add(entities.erWallMiddle (23.125, 51.125));
	add(entities.erWallMiddle (23.625, 51.125));
	add(entities.erWallMiddle (24.125, 51.125));
	add(entities.erWallMiddle (27.125, 51.125));
	add(entities.erWallMiddle (27.625, 51.125));
	add(entities.erWallMiddle (28.125, 51.125));
	add(entities.erWallMiddle (28.625, 51.125));
	add(entities.erWallMiddle (29.125, 51.125));
	add(entities.erWallMiddle (29.625, 51.125));
	add(entities.erWallMiddle (30.125, 51.125));
	add(entities.erWallMiddle (30.625, 51.125));
	add(entities.erWallMiddle (31.125, 51.125));
	add(entities.erWallMiddle (31.625, 51.125));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));


	add(entities.vaultdoorInside (24.4375, 59));
	add(entities.stableWallSideNoCollider (21, 43.5));
	add(entities.stableWallSide (21, 46));
	add(entities.stableWallSide (21, 49));
	add(entities.stableWallSide (21, 51.5));
	add(entities.stableWallSide (32, 45));
	add(entities.stableWallSide (32, 45.5));
	add(entities.stableWallSide (32, 48.5));
	add(entities.stableWallSide (32, 51.5));
	add(entities.stableWallSide (21, 54.5));
	add(entities.stableWallSide (32, 54.5));
	add(entities.stableWallSide (21, 55.625));
	add(entities.stableWallSide (32, 55.625));
	add(entities.stableWallSide (21, 58.125));
	add(entities.stableWallSide (32, 58.125));
	add(entities.stableWallMiddleSideLeft (21, 58.125));
	add(entities.stableWallMiddleSideRight (32, 58.125));
	add(entities.stableWall (22.5, 58.125));
	add(entities.stableWall (30.5, 58.125));
	add(entities.stableWallSideShort (32, 45));
	add(entities.stableWallTop (22.5, 58.125));
	add(entities.stableWallTop (30.5, 58.125));
	add(entities.neon3 (30.8125, 47));
	add(entities.neon2 (22.0625, 47));
	add(entities.neon3 (30.8125, 54));
	add(entities.neon2 (22.0625, 54));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));

	add(entities.stableWallMiddleTop (21, 43));
	add(entities.stableWallMiddleTop (21, 43));
	add(entities.stableWallSideNoCollider (32, 43.0416666666667));
	add(entities.stableWallNoCover (30.5, 28));
	add(entities.stableWallSide (29, 28.08));
	add(entities.stableWallSide (29, 31.08));
	add(entities.stableWallTop (31, 28));
	add(entities.stableWallTopLeft (29, 28));
	add(entities.stableWallNoCover (36.5, 28));
	add(entities.stableWallNoCover (33.5, 28));
	add(entities.stableWallSingleNoCover (39.5, 31));
	add(entities.stableWallSingleNoCover (38.5, 31));
	add(entities.stableWallSide (38, 31.041666666666668));
	add(entities.stableWallSide (38, 28.041666666666668));
	add(entities.stableWallTop (34, 28));
	add(entities.stableWallTopShort (36, 28));
	add(entities.stableWallTopShort (37, 28));
	add(entities.stableWallMiddleSideLeft (38, 31));
	add(entities.stableWallTopShort (39, 31));
	add(entities.stableWallTopRight (38, 28));
	add(entities.stableWallSingleNoCover (40.5, 31));
	add(entities.stableWallSide (41, 31.08));
	add(entities.stableWallTopShort (40, 31));
	add(entities.stableWallTopRight (41, 31));
	add(entities.stableWallSingleNoCover (15.5, 36));
	add(entities.stableWallSide (15, 36.08));
	add(entities.stableWallTopLeft (15, 36));
	add(entities.stableWallSideShort (15, 37));
	add(entities.stableWallSingleNoCover (22.5, 34));
	add(entities.stableWallTop (19, 34));
	add(entities.stableWallSingleNoCover (17.5, 34));
	add(entities.stableWallSingleNoCover (21.5, 34));
	add(entities.stableWallTop (22, 34));
	add(entities.stableWallSingleNoCover (16.5, 36));
	add(entities.stableWallSide (17, 34.08));
	add(entities.stableWallSide (17, 36.08));
	add(entities.stableWallTopShort (16, 36));
	add(entities.stableWallTopLeft (17, 34));
	add(entities.stableWallMiddleSideRight (17, 36));
	add(entities.stableWallNoCover (24.5, 34));
	add(entities.stableWallSingleNoCover (26.5, 34));
	add(entities.stableWallSingleNoCover (27.5, 34));
	add(entities.stableWallSideShort (29, 33));
	add(entities.stableWallSingleNoCover (28.5, 34));
	add(entities.stableWallTop (25, 34));
	add(entities.stableWallSingle (29.5, 35));
	add(entities.stableWallSide (29, 35.041666666666664));
	add(entities.stableWallMiddleCenterBottom (28.875, 36.5));
	add(entities.stableWallSide (29, 34.08));
	add(entities.stableWallTopShort (27, 34));
	add(entities.stableWallTopShort (28, 34));
	add(entities.stableWallTop (31, 35));
	add(entities.stableWallMiddleSideLeft (29, 35));
	add(entities.stableWallMiddleSideRight (29, 34));
	add(entities.stableWallSingle (39.5, 35));
	add(entities.stableWindowBig (33, 35));
	add(entities.stableWallTop (34, 35));
	add(entities.stableWallTop (37, 35));
	add(entities.stableWallTopShort (39, 35));
	add(entities.stableWallSingle (40.5, 35));
	add(entities.stableWallSide (41, 39.041666666666664));
	add(entities.stableWallSide (41, 35.08));
	add(entities.stableWallSideShort (41, 36));
	add(entities.stableWallSideShort (41, 32));
	add(entities.stableWallTopShort (40, 35));
	add(entities.stableWallMiddleSideRight (41, 35));
	add(entities.stableWallSingle (15.5, 43));
	add(entities.stableWallSide (15, 43.08));
	add(entities.stableWallSide (15, 40.08));
	add(entities.stableWallMiddleSideLeft (15, 43));
	add(entities.stableWall (21.5, 43));
	add(entities.stableWall (18.5, 43));
	add(entities.stableWallSingle (16.5, 43));
	add(entities.stableWallTop (17, 43));
	add(entities.stableWallTop (19, 43));
	add(entities.stableWallTop (23, 43));
	add(entities.stableWall (24.5, 43));
	add(entities.stableWall (30.5, 43));
	add(entities.stableWall (30.5, 43));
	add(entities.stableWallTop (30, 43));
	add(entities.stableWallTopShort (25, 43));
	add(entities.stableWallTop (27, 43));

	add(entities.stableWallHalf (34.5, 45));
	add(entities.stableWallHalf (37.5, 45));
	add(entities.stableWallHalf (38.5, 45));
	add(entities.stableWallHalfLeft (32.5, 45));
	add(entities.stableWallSideShort (32, 44));

	add(entities.stableWallMiddleSideLeft (32, 45));
	add(entities.stableWallTopRight (32, 43));
	add(entities.stableWallHalfRight (40.5, 45));
	add(entities.stableWallSide (41, 45.041666666666664));
	add(entities.stableWallSide (41, 42.041666666666664));
	add(entities.stableWallMiddleSideRight (41, 45));


	//add(entities.stableDoorBottom (37.5, 34.5));

	add(entities.posterSafeTall (24.96875, 43));
	add(entities.posterholderSafe (24.96875, 43));

	add(entities.posterHardworkTall (22, 34.041666666666664));
	add(entities.posterholderwork (22, 34.041666666666664));
	add(entities.trashbin2b (29.625, 35.625));

	const boxOfGuns = add(entities.boxGuns(40, 37));
		setEntityName(boxOfGuns, 'Box of guns!');

	const boxOfMelee = add(entities.boxMelee(40, 38.5));
		setEntityName(boxOfMelee, 'Box of melee weapons!');

	const boxOfExplosives = add(entities.boxExplosives(40, 40));
		setEntityName(boxOfExplosives, 'Box of explosives!');

	const boxOfMisc = add(entities.boxMisc(40, 41.5));
		setEntityName(boxOfMisc, 'Box of items!');

	add(entities.neon1 (30.5, 28.125));
	add(entities.neon1 (33.5, 28.125));
	add(entities.neon1 (36.5, 28.125));
	add(entities.neon1 (16, 36.125));
	add(entities.neon1 (24.5, 34.125));
	add(entities.neon1 (33, 35.041666666666664));
	add(entities.neon2 (16.0625, 41.041666666666664));

	add(entities.neon2 (33.0625, 43.625));
	add(entities.neon3 (39.78125, 39.25));

	add(entities.cctv1 (39.28125, 35.083333333333336));
	add(entities.cctvMoving (26.03125, 43.042));
	add(entities.cctv2 (15.34375, 36.041666666666664));

	add(entities.locker1metal (28.375, 34.5));
	add(entities.locker1metal (26.84375, 34.5));
	add(entities.locker2metal (27.59375, 34.5));

	add(entities.benchMetal2 (24.46875, 34));
	add(entities.benchMetal2 (33.46875, 28));

	add(entities.ventFanOn (39.5, 31.042));

	add(entities.terminal1left (37.03125, 28.25));
	add(entities.terminal1left (37.03125, 29.2917));
	add(entities.table1metal (37.375, 28.25));
	add(entities.table1metal (37.375, 29.25));

	add(entities.trigger3x1(26, 55)).trigger = (_, client) => goToMap(world, client, 'cave', 'stableEntrance');

	//signs
	add(entities.stabletec(24.5, 34.083333333333336));
	add(entities.stabletec(33.5, 28.083333333333332));

	//neon lights

	//elevator
	add(entities.elevatorFloor (19.5, 31.75));
	add(entities.elevatorTop (19.5, 33.6666666666667));

	//door
	const stableElevator = add(entities.stableElevatorOpen(19.5, 34));
	add(entities.stableElevatorShadow(18.96875, 33.875));
	add(entities.elevatorlamp(19.5, 34));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2');
	add(entities.triggerHouseDoor(19.5, 32.8)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2');

	//pipes
	add(entities.pipe(17.4375, 34.125));
	add(entities.pipe(40.4375, 31.125));

	//vending

	//xmas pile
	//const boxOfXmasWeapons = add(entities.boxXmasWeapons(30.125, 35.5));
		//setEntityName(boxOfXmasWeapons, 'Box of xmas weapons!');


		add(entities.extinguisher1wallmount (16.4375, 36));
		add(entities.extinguisher1wallmount (29.53125, 28));
		add(entities.extinguisher1wallmountGlass (16.4375, 36));
		add(entities.extinguisher1wallmountGlass (29.53125, 28));


	updateMainMapSeason(world.holiday);

	const hvoid = createHoverVoid(world, map);
		//false = V, true = H
	hvoid(15.875, 35.5, 1, false);
	hvoid(13.875, 36.5, 11, false);
	hvoid(19.875, 46.75, 13, false);
	hvoid(32.125, 48.75, 11, false);
	hvoid(38.125, 28.5, 3, false);
	hvoid(27.875, 28.875, 6, false);
	hvoid(41.125, 31.25, 18, false);

	add(entities.stellar1metal(30.96875, 28.67));

	add(entities.vending1(22.21875, 43.125));
	add(entities.vendingGlass(22.21875, 43.125));

	add(entities.vendingEmpty1(22.4375, 43.125));
	add(entities.vendingEmpty1(22.6875, 43.125));
	add(entities.vendingCola(22.9375, 43.125));
	add(entities.vendingEmpty2(22.4375, 43.125));
	add(entities.vendingEmpty2(22.6875, 43.125));
	add(entities.vendingEmpty2(22.9375, 43.125));
	add(entities.vendingLemon(22.4375, 43.125));
	add(entities.vendingEmpty3(22.6875, 43.125));
	add(entities.vendingLemon(22.9375, 43.125));


	const ctrls = map.controllers;

	ctrls.push(new ctrl.CollectableController(
		world, map, [entities.confettiGun], 3, pickConfetti, undefined, undefined, undefined,
		() => world.holiday === Holiday.NewYears));

	ctrls.push(new ctrl.UpdateController(map));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
