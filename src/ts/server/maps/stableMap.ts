import * as fs from 'fs';
import { pathTo } from '../paths';
import { random } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType, MessageType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
import { OvermareAnimation, doorseyeAnimation } from '../../common/entities';
import { setEntityName, setEntityAnimation } from '../entityUtils';
//import { holdItem } from '../playerUtils';
import { sayToAll } from '../chat';
import * as ctrl from '../controllers';

import {
	createSignWithText
} from '../controllerUtils';

const mapData = JSON.parse(fs.readFileSync(pathTo('src', 'maps', 'stable.json'), 'utf8'));

export function createStableMap(world: World): ServerMap {
	const map = createServerMap('stable', MapType.Stable, 7, 7, TileType.None, MapUsage.Public);

	map.spawnArea = rect(27, 52, 1, 2);
	map.tilesLocked = true;

	deserializeMap(map, mapData);

	const add = (entity: ServerEntity) => world.addEntity(entity, map);
	const remove = (entity: ServerEntity) => world.removeEntity(entity, map);

//Overmare
const addOvermare = (x: number, y: number) => {
		const entity = add(entities.overmare(x, y));
		let delay = 5;
		let boopDelay = 5;

		entity.boopY = -0.1;
		entity.boop = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(entity, 'oco', 'oco', MessageType.Thinking, {}), 500);
				boopDelay = random(5, 10, true);
			}
		};

		entity.serverUpdate = delta => {
			delay -= delta;
			boopDelay -= delta;

			if (delay < 0) {
				const rand = Math.random();

				if (rand < 0.1) {
					sayToAll(entity, 'Hello there, welcome to stable 49!', 'hello', MessageType.System, {});
					setEntityAnimation(entity, OvermareAnimation.Stand);
					delay = random(2, 4, true);
				} else if (rand < 0.2) {
					sayToAll(entity, 'We are still under construction, thanks for understanding!', 'construction', MessageType.System, {});
					setEntityAnimation(entity, OvermareAnimation.Stand);
					delay = random(2, 4, true);
				} else {
					setEntityAnimation(entity, OvermareAnimation.Blink);
					delay = random(2, 4, true);
				}
			}
		};
	};
	addOvermare(30.125, 31);

//doorseye
const addDoorseye = (x: number, y: number) => {
	const entity = add(entities.halo_doorseye(x, y));
	const collider = add(entities.collider2x1(36.625, 34.125));
	let delay = 5;
	let closedDelay = 5;
	let closed = false;

	entity.serverUpdate = delta => {
		delay -= delta;
		closedDelay -= delta;

		if (closedDelay < 0 && delay < 0) {
			if (closed) {
				closed = false;
				remove(collider);
				setEntityAnimation(entity, doorseyeAnimation.Opening);
				closedDelay = random(30, 60, true);
				delay = random(2, 4, true);
			} else {
				closed = true;
				add(collider);
				setEntityAnimation(entity, doorseyeAnimation.Closing);
				closedDelay = random(15, 30, true);
				delay = random(2, 4, true);
			}
		} else if (!closed && delay < 0) {
			setEntityAnimation(entity, doorseyeAnimation.Open);
			remove(collider);
		}
	}
};
addDoorseye(37.5, 35);

	add(entities.stableWallBottom (29, 44));
	add(entities.stableWallBottom (29, 45));
	add(entities.stableWallBottom (29, 46));
	add(entities.stableWallBottom (29, 47));
	add(entities.stableWallBottom (29, 48));
	add(entities.stableWallBottom (29, 49));
	add(entities.stableWallBottom (29, 50));
	add(entities.stableWallBottom (29, 51));
	add(entities.stableWallBottom (29, 52));
	add(entities.stableWallBottom (29, 53));
	add(entities.stableWallBottom (29, 54));
	add(entities.stableWallBottom (29, 55));
	add(entities.stableWallBottom (29, 56));
	add(entities.stableWallBottom (25.90625, 44));
	add(entities.stableWallBottom (25.90625, 45));
	add(entities.stableWallBottom (25.90625, 46));
	add(entities.stableWallBottom (25.90625, 47));
	add(entities.stableWallBottom (25.90625, 48));
	add(entities.stableWallBottom (25.90625, 49));
	add(entities.stableWallBottom (25.90625, 50));
	add(entities.stableWallBottom (25.90625, 51));
	add(entities.stableWallBottom (25.90625, 52));
	add(entities.stableWallBottom (25.90625, 53));
	add(entities.stableWallBottom (25.90625, 54));
	add(entities.stableWallBottom (25.90625, 55));
	add(entities.stableWallBottom (25.90625, 56));

	add(entities.stableWallNoCover (30.5, 28));
	add(entities.stableWallBottom (29, 30));
	add(entities.stableWallBottom (29, 29));
	add(entities.stableWallBottom (29, 31));
	add(entities.stableWallNoCover (36.5, 28));
	add(entities.stableWallNoCover (33.5, 28));
	add(entities.stableWallLeftNoCover (38.5, 31));
	add(entities.stableWallBottom (38, 27));
	add(entities.stableWallBottom (38, 26));
	add(entities.stableWallSingleNoCover (39.5, 31));

	add(entities.stableWallSingleNoCover (40.5, 31));
	add(entities.stableWallTop (41, 29));
	add(entities.stableWallBottom (41, 30));
	add(entities.stableWallBottom (41, 31));
	add(entities.stableWall (24.5, 43));
	add(entities.stableWallSingleNoCover (26.5, 34));
	add(entities.stableWallSingleNoCover (27.5, 34));
	add(entities.stableWallBottom (29, 36));
	add(entities.stableWallLeft (29.5, 35));
	add(entities.stableWallBottom (29, 32));
	add(entities.stableWallBottom (29, 33));
	add(entities.stableWallSingleNoCover (28.5, 34));
	add(entities.stableDoorOpen (37.5, 35));
	add(entities.stableWallSingle (39.5, 35));

	add(entities.stableWindowBig (33, 35));

	add(entities.stableWallBottom (41, 39));
	add(entities.stableWallBottom (41, 38));
	add(entities.stableWallBottom (41, 37));
	add(entities.stableWallBottom (41, 36));
	add(entities.stableWallBottom (41, 35));
	add(entities.stableWallBottom (41, 34));
	add(entities.stableWallBottom (41, 33));
	add(entities.stableWallBottom (41, 32));
	add(entities.stableWallSingle (40.5, 35));

	add(entities.stableWall (30.5, 43));
	add(entities.stableWall (21.5, 43));
	add(entities.stableWall (18.5, 43));
	add(entities.stableWall (30.5, 43));
	add(entities.stableWallSingle (16.5, 43));
	add(entities.stableWallLeft (15.5, 43));
	add(entities.stableWallBottom (15, 41));
	add(entities.stableWallBottom (15, 40));
	add(entities.stableWallBottom (15, 39));
	add(entities.stableWallBottom (15, 38));
	add(entities.stableWallBottom (15, 37));
	add(entities.stableWallSingleNoCover (15.5, 36));
	add(entities.stableWallRightNoCover (16.5, 36));
	add(entities.stableWallTop (16.90625, 32));
	add(entities.stableWallSingleNoCover (17.5, 34));
	add(entities.stableWallBottom (29, 40));
	add(entities.stableWallBottom (29, 41));
	add(entities.stableWallBottom (29, 42));
	add(entities.stableWallBottom (29, 43));
	add(entities.stableWallBottom (29, 44));
	add(entities.stableDoorOpen (27.5, 43));

	add(entities.stableWall (34.5, 45));
	add(entities.stableWallLeft (32.5, 45));
	add(entities.stableWall (37.5, 45));
	add(entities.stableWallSingle (39.5, 45));

	add(entities.stableWallBottom (41, 41));
	add(entities.stableWallBottom (41, 40));
	add(entities.stableWallSingle (40.5, 45));
	add(entities.stableWallBottom (41, 42));
	add(entities.stableWallBottom (41, 43));
	add(entities.stableWallBottom (41, 44));
	add(entities.stableWallBottom (41, 45));

	const boxOfGuns = add(entities.boxGuns(40, 37));
		setEntityName(boxOfGuns, 'Box of guns!');

		const boxOfMelee = add(entities.boxMelee(40, 38.5));
		setEntityName(boxOfMelee, 'Box of melee weapons!');

		const boxOfExplosives = add(entities.boxExplosives(40, 40));
		setEntityName(boxOfExplosives, 'Box of explosives!');

	add(entities.neon1 (30.5, 28.125));
	add(entities.neon1 (33.5, 28.125));
	add(entities.neon1 (36.5, 28.125));
	add(entities.neon1 (39.5, 31.125));
	add(entities.neon1 (21.5, 34.125));
	add(entities.neon1 (16, 36.125));
	add(entities.neon1 (24.5, 34.125));
	add(entities.neon1 (27.5, 34.125));
	add(entities.neon1 (40, 35.125));
	add(entities.neon2 (16.03125, 40.5833));
	add(entities.neon2 (26.9375, 48));
	add(entities.neon2 (26.9375, 53));
	add(entities.neon2 (33.03125, 43.75));
	add(entities.neon3 (27.90625, 48));
	add(entities.neon3 (27.90625, 53));
	add(entities.neon3 (39.90625, 41.75));
	add(entities.xmasLight (36.3125, 33.5));
	add(entities.xmasLight (38.75, 32.3333));
	add(entities.xmasLight (28.75, 40.41666));
	add(entities.xmasLight (26.3125, 41.5));

	add(entities.trigger3x1(27.5, 55)).trigger = (_, client) => goToMap(world, client, 'cave', 'stable');

	//signs
	add(entities.stabletec(24.5, 34.083333333333336));
	add(entities.stabletec(33.5, 28.083333333333332));
	add(createSignWithText(20.125, 34.125, 'Coming Soon', '      Floor 2\n[under construction]', entities.sign));
	add(createSignWithText(27.47, 48.83, 'NOT FINAL', '      Stable is\n[under construction]', entities.sign));

	//neon lights

	//halloween
	add(entities.halo_stableElevatorBroken(19.5, 34));
	add(entities.halo_stableElevatorBlood (19.03125, 33.5833333333333));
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
	add(entities.tenMm(24.375, 34.5));

	add(entities.shells1(18.625, 38));
	add(entities.shells4(30.4, 35));
	add(entities.assaultRifle(32, 35.1));
	add(entities.shells6(19.1875, 34));
	add(entities.shells7(24.71875, 34.5833333333333));

	//door
	add(entities.stableElevatorClosed(19.5, 34));

	//pipes
	add(entities.pipe(17.4375, 34.125));
	add(entities.pipe(40.4375, 31.125));

	//vending
	add(entities.vendingSparkle(30.46875, 28.5));

	const ctrls = map.controllers;

	ctrls.push(new ctrl.UpdateController(map));

	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
