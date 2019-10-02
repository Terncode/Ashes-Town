import * as fs from 'fs';
import { pathTo } from '../paths';
//import { random } from 'lodash';
import { ServerMap, MapUsage, ServerEntity } from '../serverInterfaces';
import { World, goToMap } from '../world';
import { addSpawnPointIndicators } from '../mapUtils';
import { createServerMap, deserializeMap } from '../serverMap';
import { TileType, MapType } from '../../common/interfaces';
import { rect } from '../../common/rect';
import * as entities from '../../common/entities';
//import { OvermareAnimation } from '../../common/entities';
//import { setEntityAnimation } from '../entityUtils';
//import { holdItem } from '../playerUtils';
//import { sayToAll } from '../chat';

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
/*
//Overmare
const addOvermare = (x: number, y: number) => {
		const entity = add(entities.overmare(x, y));
		let delay = 1;
		let boopDelay = 5;

		entity.boopY = -0.1;
		entity.boop = () => {
			if (boopDelay < 0) {
				setTimeout(() => sayToAll(entity, 'ðŸ˜ ', 'ðŸ˜ ', MessageType.Thinking, {}), 500);
				boopDelay = random(5, 10, true);
			}
		};

		entity.serverUpdate = delta => {
			delay -= delta;
			boopDelay -= delta;

			if (delay < 0) {
				sayToAll(entity, 'meow', 'meow', MessageType.System, {});
				const rand = Math.random();

				if (rand < 0.1) {
					sayToAll(entity, 'meow', 'meow', MessageType.System, {});
					delay = random(2, 4, true);
				} else if (rand < 0.5) {
					sayToAll(entity, 'meow', 'meow', MessageType.System, {});
					setEntityAnimation(entity, OvermareAnimation.Blink);
					delay = random(2, 4, true);
				}
			}
		};
	};
	addOvermare(6.5, 27);
*/
	add(entities.stableWall (30.5, 28));
	add(entities.stableWallBottom (29, 30));
	add(entities.stableWallBottom (29, 29));
	add(entities.stableWallBottom (29, 31));
	add(entities.stableWall (36.5, 28));
	add(entities.stableWall (33.5, 28));
	add(entities.stableWallLeft (38.5, 31));
	add(entities.stableWallBottom (38, 27));
	add(entities.stableWallBottom (38, 26));
	add(entities.stableWallSingle (39.5, 31));
	
	add(entities.stableWallSingle (40.5, 31));
	add(entities.stableWallTop (41, 29));
	add(entities.stableWallBottom (41, 30));
	add(entities.stableWallBottom (41, 31));
	add(entities.stableWallSingle (22.5, 34));
	add(entities.stableWall (24.5, 34));
	add(entities.stableWallSingle (26.5, 34));
	add(entities.stableWallSingle (27.5, 34));
	add(entities.stableWindow (31.5, 35));
	add(entities.stableWallBottom (29, 36));
	add(entities.stableWallBottom (29, 39));
	add(entities.stableWallSingle (29.5, 35));
	add(entities.stableWallBottom (29, 32));
	add(entities.stableWallSingle (28.5, 34));
	add(entities.stableDoorOpen (37.5, 35));
	add(entities.stableWindow (34.5, 35));
	add(entities.stableWallSingle (39.5, 35));
	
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
	add(entities.stableWallBottom (15, 39));
	add(entities.stableWallBottom (15, 38));
	add(entities.stableWallBottom (15, 37));
	add(entities.stableWallSingle (15.5, 36));
	add(entities.stableWallRight (16.5, 36));
	add(entities.stableWallTop (16.90625, 32));
	add(entities.stableWallSingle (17.5, 34));
	add(entities.stableWallSingle (21.5, 34));
	add(entities.stableWallBottom (29, 40));
	add(entities.stableDoorOpen (27.5, 43));
	
	add(entities.stableWall (34.5, 45));
	add(entities.stableWallLeft (32.5, 45));
	add(entities.stableWallBottom (32, 41));
	add(entities.stableWall (37.5, 45));
	add(entities.stableWallSingle (39.5, 45));
	
	add(entities.stableWallBottom (41, 41));
	add(entities.stableWallBottom (41, 40));
	add(entities.stableWallSingle (40.5, 45));
	add(entities.stableWallBottom (41, 42));
	add(entities.stableWallBottom (41, 43));
	add(entities.stableWallBottom (41, 44));
	add(entities.stableWallBottom (41, 45));

	add(entities.trigger3x1(27.5, 55)).trigger = (_, client) => goToMap(world, client, 'cave', 'stable');

	//signs
	//add(entities.stabletec(34.53, 37.33));
	//add(entities.stabletec(32, 0.333));
	//add(createSignWithText(11.65, 21.12, 'Coming Soon', '      Floor 2\n[under construction]', entities.sign));
	add(createSignWithText(27.47, 48.83, 'NOT FINAL', '      Stable is\n[under construction]', entities.sign));

	//neon lights
	
	//door
	add(entities.stableElevatorClosed(18, 31));

	//pipes
	//add(entities.pipe(6.406, 3.291));
	
	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
