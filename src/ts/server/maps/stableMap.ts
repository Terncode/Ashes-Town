import * as fs from 'fs';
import { pathTo } from '../paths';
import { random } from 'lodash';
import { ServerMap, MapUsage, ServerEntity, NPC } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators, pickConfetti } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, Holiday, ServerFlags, Season } from '../../common/interfaces';
import { hasFlag } from '../../common/utils';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { OvermareAnimation, stableDoorAnimation, stableDoorAlarmAnimation } from '../../common/entities';
import { setEntityName, setEntityAnimation } from '../entityUtils';
import { createHoverVoid } from '../controllerUtils';
import { teleportTo } from '../playerUtils';
//import { holdItem } from '../playerUtils';

import * as ctrl from '../controllers';
import { encryptInfo } from '../characterUtils';
import { placeInRow, placeInColumn } from '../mapBuildings';
import { overmareDialogueFull, createRandomDialogue, overmareDialogueFullChristmas, overmareDialogueFullHalloween } from '../dialogues';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable1.json'), 'utf8'));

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
		if (entity.serverUpdate) {
			delete entity.serverUpdate;
		}
	}
}

function addSeasonalObjects(world: World, map: ServerMap, _season: Season, holiday: Holiday) {
	const isHalloween = holiday === Holiday.Halloween;
	const isNewYears = holiday === Holiday.NewYears;
	const isChristmas = holiday === Holiday.Christmas;

	function add(entity: ServerEntity) {
		entity.serverFlags! |= ServerFlags.Seasonal;
		return world.addEntity(entity, map);
	}

	if (isHalloween) {
		add(entities.bloodwall2(29.3, 35.05));
		add(entities.bloodfloor2(38.75, 38));
		add(entities.bloodfloor3(29.4375, 28.2083));

		add(entities.jackoOn(25.3125, 34.042));
		add(entities.jackoStable1(31.15625, 28.67));

		//Overmare
		const addOvermare = (x: number, y: number) => {
			const entity = add(entities.npcOvermare(x, y) as NPC);
			setEntityName(entity, 'Overmare');
			entity.encryptedInfoSafe = encryptInfo('IBX08/SEymvxs8+4kL9JSEnhYh70uCY7OztAVXVGU3SKpMZsaGazwWo3LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYQgsCmOjycAEwiioClsa1X8AqCmO4IQWD4Rj8wSnOgJVrQEq1oAEqA==');
			entity.options = { npc : true };
			const entityBlink = add(entities.npcOvermareBlink(x, y));
			add(entities.npcShadow(x, y));
			let blinkDelay = 5;
			const dialogues = createRandomDialogue({...overmareDialogueFullHalloween, entity});

			entity.boopX = 0.25;

			entity.serverUpdate = delta => {
				blinkDelay -= delta;

				const said = dialogues.update(delta);
				if (said) {
					setEntityAnimation(entityBlink, OvermareAnimation.Stand);
				}

				if (blinkDelay < 0) {
					setEntityAnimation(entityBlink, OvermareAnimation.Blink);
					blinkDelay = random(4, 6, true);
				}
			};
		};
		addOvermare(30.125, 31);
		add(entities.npcOvermareHalloweenHat(30.125, 31));
	} else {
		//Overmare
		const addOvermare = (x: number, y: number) => {
			const entity = add(entities.npcOvermare(x, y) as NPC);
			setEntityName(entity, 'Overmare');
			if (isChristmas || isNewYears) {
				entity.encryptedInfoSafe = encryptInfo('IBH08/SEymvxs8+4kL9AVXVGU3SKpMZsaGazwWo3LUlhYWEb/xI+xgDkKmPtqse2SpeMJ493hKQIRhAJuACf/AAOAAdMLgZCfPFRyEJ/WDMkJ+CAYCcACwiioBjoSk38AqBkK4IQWC2Nb8wOe+AHRjADoxgADoA=');
			} else {
				entity.encryptedInfoSafe = encryptInfo('DAv08/SEyWzxs9C3kMBAVXazwWqSkpLkKmTtqsi2SpeMJ482QIRiBVgCfgAYAHMXBol5UEzRE2GANEM4QEBcAKEQoKzwDQFd3VZhEzQRd0EXdAEU');
			}
			entity.options = { npc : true };
			const entityBlink = add(entities.npcOvermareBlink(x, y));
			add(entities.npcShadow(x, y));

			let blinkDelay = 5;

			entity.boopX = 0.25;

			const dialogues = createRandomDialogue(isChristmas ? {...overmareDialogueFullChristmas, entity} : {...overmareDialogueFull, entity});

			entity.serverUpdate = delta => {
				blinkDelay -= delta;

				const said = dialogues.update(delta);
				if (said) {
					setEntityAnimation(entityBlink, OvermareAnimation.Stand);
				}

				if (blinkDelay < 0) {
					setEntityAnimation(entityBlink, OvermareAnimation.Blink);
					blinkDelay = random(4, 6, true);
				}
			};
		};
		addOvermare(30.125, 31);
		if (isChristmas || isNewYears) {
			add(entities.npcOvermareChristmasHat(30.125, 31));
		}
	}

	if (isChristmas || isNewYears) {
		const boxOfXmas = add(entities.crateXmasWeapons(29.75, 36));
		setEntityName(boxOfXmas, 'Box of holiday weapons!');

		add(entities.stablexmastree2(36.3125, 38.375));
		add(entities.stablexmastreestump(36.34375, 38.25));
		add(entities.giftPilePine(36.25, 39.25));
	}

	if (isNewYears) {
		add(entities.confetti1(32.65625, 29.083333333333332));
		add(entities.confetti1(35.6875, 30.166666666666668));
		add(entities.confetti1(19.59375, 37.833333333333336));
		add(entities.confetti2(17, 38.125));
		add(entities.confetti2(18.875, 35.833333333333336));
		add(entities.confetti1(24.875, 35.541666666666664));
		add(entities.confetti1(27.0625, 37.791666666666664));
		add(entities.confetti1(35.375, 38.541666666666664));
		add(entities.confetti1(33.28125, 37.166666666666664));
		add(entities.confetti1(37.65625, 36.541666666666664));
	}
}

export function updateStableMapSeason(world: World, map: ServerMap, season: Season, holiday: Holiday) {
	removeSeasonalObjects(world, map);
	addSeasonalObjects(world, map, season, holiday);

	for (const controller of map.controllers) {
		controller.initialize(world.now / 1000);
	}
}

export function createStableMap(world: World): ServerMap {
	const map = createServerMap('stable', MapType.Stable, 7, 7, TileType.None, MapUsage.Public);

	map.spawnArea = rect(24.75, 53, 2.15, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);
	map.spawns.set('stableFloor1', rect(19, 34.5, 1, 1));

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

//stable door
const addStableDoor = (x: number, y: number) => {
	const door = add(entities.stableDoor(x, y));
	const collider = add(entities.colliderStableDoor(x - 0.875, y - 0.125));
	const light = add(entities.stableDoorLight(x - 1.1875, y - 1.25));
	const light2 = add(entities.stableDoorLightRed(x + 1.25, y - 2.625));
	const terminalOn = add(entities.terminalDoorOn(x - 1.1875, y));
	const terminalOff = add(entities.terminalDoorOff(x - 1.1875, y));
	const alarm = add(entities.stableDoorAlarm(x, y));
	const bottom = add(entities.stableDoorBottom(x, y - 0.5));
	const bottomTransp = add(entities.stableDoorBottomTransp(x, y - 0.5));
	const wall = add(entities.stableWallDoor(x, y));
	const triggermove1 = add(entities.triggerStableDoorDoor1(x, y));
	const triggermove2 = add(entities.triggerStableDoorDoor2(x, y));
	add(entities.stableWallDoorArc(x, y));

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
			remove(triggermove1);
			remove(triggermove2);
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
			remove(triggermove1);
			remove(triggermove2);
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
			add(triggermove1).trigger = (_, client) => teleportTo(client, x, y - 0.35);
			add(triggermove2).trigger = (_, client) => teleportTo(client, x, y + 0.25);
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

	//stable door open
	add(entities.stableWallDoor(27.5, 43));
	add(entities.stableWallDoorArc(27.5, 43));
	add(entities.stableDoorBottom(27.5, 42.5));
	add(entities.terminalDoorOff(26.3125, 43));

	//stable entrace stabledoor room vault

	add(entities.terminalStableOnline(29.09375, 43));

	add(entities.benchMetal(21.5, 43.5));
	add(entities.benchMetal(21.5, 46.5));
	add(entities.benchMetal(31.5, 43.5));
	add(entities.benchMetal(31.5, 46.5));

	add(entities.erTopTop(24.53125, 48.92));
	add(entities.erTopTop(27, 48.92));
	add(entities.erDerp1 (21.125, 50.375));
	add(entities.erDerp2 (31.78125, 50.375));
	add(entities.erWallLeft(24.53125, 51.125));
	add(entities.erWallRight(26.96875, 51.125));
	add(entities.erStairs (24.6875, 48.875));
	add(entities.erTop(21.125, 50.25));
	add(entities.erTop(21.625, 50.25));
	add(entities.erTop(22.125, 50.25));
	add(entities.erTop(22.625, 50.25));
	add(entities.erTop(23.125, 50.25));
	add(entities.erTop(23.625, 50.25));
	add(entities.erTop(24.125, 50.25));
	add(entities.erTop(27.125, 50.25));
	add(entities.erTop(27.625, 50.25));
	add(entities.erTop(28.125, 50.25));
	add(entities.erTop(28.625, 50.25));
	add(entities.erTop(29.125, 50.25));
	add(entities.erTop(29.625, 50.25));
	add(entities.erTop(30.125, 50.25));
	add(entities.erTop(30.625, 50.25));
	add(entities.erTop(31.125, 50.25));
	add(entities.erTop(31.625, 50.25));
	add(entities.erWallMiddle(21.125, 51.125));
	add(entities.erWallMiddle(21.625, 51.125));
	add(entities.erWallMiddle(22.125, 51.125));
	add(entities.erWallMiddle(22.625, 51.125));
	add(entities.erWallMiddle(23.125, 51.125));
	add(entities.erWallMiddle(23.625, 51.125));
	add(entities.erWallMiddle(24.125, 51.125));
	add(entities.erWallMiddle(27.125, 51.125));
	add(entities.erWallMiddle(27.625, 51.125));
	add(entities.erWallMiddle(28.125, 51.125));
	add(entities.erWallMiddle(28.625, 51.125));
	add(entities.erWallMiddle(29.125, 51.125));
	add(entities.erWallMiddle(29.625, 51.125));
	add(entities.erWallMiddle(30.125, 51.125));
	add(entities.erWallMiddle(30.625, 51.125));
	add(entities.erWallMiddle(31.125, 51.125));
	add(entities.erWallMiddle(31.625, 51.125));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));


	add(entities.vaultdoorInside (24.4375, 59));
	add(entities.stableWallMiddleSideLeft(21, 58.125));
	add(entities.stableWallMiddleSideRight(32, 58.125));
	add(entities.neonStable3(31.75, 47));
	add(entities.neonStable2(21.21875, 47));
	add(entities.neonStable3(31.75, 54));
	add(entities.neonStable2(21.21875, 54));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));
	//add(entities.aaaaaaaaaaa (wwwwwwwwwwwwwww));

	add(entities.stableWallMiddleTop(21, 43));
	add(entities.stableWallNoCover(30.5, 28));
	add(entities.stableWallNoCover(36.5, 28));
	add(entities.stableWallNoCover(33.5, 28));
	add(entities.stableWallSingleNoCover(39.5, 31));
	add(entities.stableWallSingleNoCover(38.5, 31));
	add(entities.stableWallMiddleSideLeft(38, 31));
	add(entities.stableWallSingleNoCover(40.5, 31));
	add(entities.stableWallSingleNoCover(15.5, 36));
	add(entities.stableWallSingleNoCover(22.5, 34));
	add(entities.stableWallSingleNoCover(17.5, 34));
	add(entities.stableWallSingleNoCover(18.5, 34));
	add(entities.stableWallSingleNoCover(16.5, 36));
	add(entities.stableWallMiddleSideRight(17, 36));
	add(entities.stableWallNoCover(24.5, 34));
	add(entities.stableWallSingleNoCover(26.5, 34));
	add(entities.stableWallSingleNoCover(27.5, 34));
	add(entities.stableWallSingleNoCover(28.5, 34));
	add(entities.stableWallSingle (29.5, 35));
	add(entities.stableWallMiddleCenterBottom (28.875, 36.5));
	add(entities.stableWallMiddleSideLeft(29, 35));
	add(entities.stableWallMiddleSideRight(29, 34));
	add(entities.stableWallSingle (39.5, 35));
	add(entities.stableWindowBig (33, 35));
	add(entities.stableWallSingle (40.5, 35));
	add(entities.stableWallMiddleSideRight(41, 35));
	add(entities.stableWallMiddleSideLeft(15, 43));

	add(entities.stableWallHalf(34.5, 45));
	add(entities.stableWallHalf(37.5, 45));
	add(entities.stableWallHalf(38.5, 45));
	add(entities.stableWallHalfLeft(32.5, 45));

	add(entities.stableWallMiddleSideLeft(32, 45));
	add(entities.stableWallHalfRight(40.5, 45));
	add(entities.stableWallMiddleSideRight(41, 45));


	//add(entities.stableDoorBottom (37.5, 34.5));

	add(entities.posterSafeTall(24.96875, 43));
	add(entities.posterholderSafe(24.96875, 43));

	add(entities.posterHardworkTall(22.5, 34));
	add(entities.posterholderwork(22.5, 34));
	add(entities.trashbin2b(40.46875, 35.625));

	const boxOfGuns = add(entities.boxGuns(33.25, 44.5));
		setEntityName(boxOfGuns, 'Box of guns!');

	const boxOfMelee = add(entities.boxMelee(34.75, 44.5));
		setEntityName(boxOfMelee, 'Box of melee weapons!');

	const boxOfExplosives = add(entities.boxExplosives(36.25, 44.5));
		setEntityName(boxOfExplosives, 'Box of explosives!');

	const boxOfMisc = add(entities.boxMisc(37.75, 44.5));
		setEntityName(boxOfMisc, 'Box of items!');

	add(entities.neonStable1(30.5, 28));
	add(entities.neonStable1(33.5, 28));
	add(entities.neonStable1(36.5, 28));
	add(entities.neonStable1(24.5, 34));
	add(entities.neonStable1(31.5, 35));
	add(entities.neonStable1(34.5, 35));
	add(entities.neonStable2(15.21875, 39));

	add(entities.neonStable2(32.21875, 43.625));
	add(entities.neonStable3(40.75, 39.25));

	add(entities.cctv1(39.28125, 35));
	add(entities.cctvMoving(26.03125, 43.042));
	add(entities.cctv2(15.34375, 36));

	add(entities.locker1metal(28.375, 34.5));
	add(entities.locker1metal(26.84375, 34.5));
	add(entities.locker2metal(27.59375, 34.5));

	add(entities.benchMetal2(24.46875, 34));


	add(entities.ventFanOn(39.5, 31.042));

	add(entities.trigger3x1(26, 55)).trigger = (_, client) => goToMap(world, client, 'cave', 'stableEntrance');

	//signs
	add(entities.stabletec(24.5, 34));
	add(entities.stabletec(33.5, 28));

	//neon lights

	//elevator
	add(entities.elevatorFloor(20.5, 31.75));
	add(entities.elevatorTop(20.5, 33.6666666666667));

	//door
	const stableElevator = add(entities.stableElevatorOpen(20.5, 34));
	add(entities.stableElevatorShadow(19.96875, 33.875));
	add(entities.elevatorlamp(20.5, 34));
	stableElevator.interact = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2');
	add(entities.triggerHouseDoor(20.5, 32.8)).trigger = (_, client) => goToMap(world, client, 'stable2', 'stableFloor2');

	//pipes
	add(entities.pipe(17.4375, 34.125));
	add(entities.pipe(40.4375, 31.125));

	//vending

	//xmas pile
	//const boxOfXmasWeapons = add(entities.boxXmasWeapons(30.125, 35.5));
		//setEntityName(boxOfXmasWeapons, 'Box of xmas weapons!');
//overmare room
add(entities.overmareWorkplaceStatuette(33.4375, 30.375));
add(entities.overmareWorkplace(33.4375, 30.375));
add(entities.stellar1metal(29.875, 28.625));
add(entities.extinguisher1wallmount (31.5, 28));
add(entities.extinguisher1wallmountGlass (31.5, 28));

add(entities.cabinetoffice1tall(36.21875, 28.209));
add(entities.locker1metal(36.84375, 28.625));
add(entities.locker2metal(37.46875, 28.625));
add(entities.benchMetal(40.53125, 31.75));

add(entities.table1metal(29.625, 29.625));
add(entities.table1metal(29.625, 30.625));
add(entities.terminal1right(29.625, 29.67));
add(entities.terminal1right(29.625, 30.67));




add(entities.extinguisher1wallmount (16.4375, 36));
add(entities.extinguisher1wallmountGlass (16.4375, 36));



	updateStableMapSeason(world, map, world.season, world.holiday);
	map.updateMap = updateStableMapSeason;

	const hvoid = createHoverVoid(world, map);
		//false = V, true = H
	hvoid(15.875, 35.5, 1, false);
	hvoid(13.875, 36.5, 11, false);
	hvoid(19.875, 46.75, 13, false);
	hvoid(32.125, 48.75, 11, false);
	hvoid(38.125, 28.5, 3, false);
	hvoid(27.875, 28.875, 6, false);
	hvoid(41.125, 31.25, 18, false);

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

	placeInRow(18.5, 34, 4, 3, entities.stableWallTop, world, map);
	placeInRow(16.5, 43, 5, 3, entities.stableWallTop, world, map);
	placeInRow(31, 35, 4, 3, entities.stableWallTop, world, map);
	placeInRow(30.5, 28, 3, 3, entities.stableWallTop, world, map);
	placeInRow(16.5, 43, 3, 3, entities.stableWall, world, map);
	placeInColumn(41, 31, 14, 1, entities.stableWallSideShort, world, map);
	placeInColumn(29, 28, 9, 1, entities.stableWallSideShort, world, map);
	placeInColumn(15, 36, 10, 1, entities.stableWallSideShort, world, map);
	placeInColumn(21, 46, 13, 1, entities.stableWallSideShort, world, map);
	placeInColumn(32, 46, 13, 1, entities.stableWallSideShort, world, map);
	placeInColumn(38, 28, 3, 1, entities.stableWallSideShort, world, map);
	placeInColumn(17, 34, 2, 1, entities.stableWallSideShort, world, map);

	add(entities.stableWallTopRight(38, 28));
	add(entities.stableWallTopRight(41, 31));
	add(entities.stableWallTopRight(32, 43));
	add(entities.stableWallTopLeft(15, 36));
	add(entities.stableWallTopLeft(17, 34));
	add(entities.stableWallTopLeft(29, 28));
	add(entities.stableWallTop(39.500, 31));
	add(entities.stableWallTop(30, 43));
	add(entities.stableWallTopShort(16, 36));
	add(entities.stableWallSideShort(17, 34));
	add(entities.stableWallSide(41, 47));
	add(entities.stableWallTopShortRight(32.125, 45));
	add(entities.stableWallTopShortLeft(40.500, 45));
	add(entities.stableWallSideBehind(38, 31));
	add(entities.stableWallSideBehind(17, 36));
	add(entities.stableWall(22.5, 43));
	add(entities.stableWall(30.5, 43));
	add(entities.stableWallSingle(24.5, 43));
	add(entities.stableWallSingle(25.5, 43));
	add(entities.stableWallSingle(21.5, 58));
	add(entities.stableWallSingle(22.5, 58));
	add(entities.stableWallSingle(30.5, 58));
	add(entities.stableWallSingle(31.5, 58));
	add(entities.stableWallTopShort(22, 58.125));
	add(entities.stableWallTopShort(22.46875, 58.125));
	add(entities.stableWallTopShort(30.53125, 58.125));
	add(entities.stableWallTopShort(31, 58.125));
	add(entities.stableWallSideNoCollider(21, 45.5));
	add(entities.stableWallSideNoCollider(32, 45));
	add(entities.stableWallSideNoCollider(32, 47));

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
