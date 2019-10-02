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

	const stableDecals = [entities.stableDecal1, entities.stableDecal3, entities.stableDecal2];

	function cracksS(x: number, y: number) {
		const code = (Math.random() * 1000) % 4;
		const index1 = code & 0b11;
		const index2 = (code >> 2) & 0b11;
		const index3 = (code >> 4) & 0b11;
		index1 && index1 !== 3 && add(stableDecals[index1 - 1](x + 0.5, y - 1)); // no decal 2 here
		index2 && add(stableDecals[index2 - 1](x + 0.5, y));
		index3 && add(stableDecals[index3 - 1](x + 0.5, y + 1));
	}

	function stableS(x: number, y: number) {
		add(entities.stableS2(x + 0.5, y - 1));
		cracksS(x, y);
	}

	function stableSStart(x: number, y: number) {
		add(entities.stableS1(x + 0.5, y - 1));
		cracksS(x, y);
	}

	function nd(x: number, y: number) {
		add(entities.stableS3(x + 0.5, y - 1));
		cracksS(x, y);
	}

	function stableN(x: number, y: number) {
		add(entities.stableTopN(x + 0.5, y));
	}

	function stableRightWithTrimNoEdge(x: number, y: number, h: number) {
		stableRight(x, y, h);
		stableTrimRight(x + 1, y, h, false);
	}

	function stableLeftWithTrimNoEdge(x: number, y: number, h: number) {
		stableLeft(x, y, h);
		stableTrimLeft(x, y, h, false);
	}

	function stableRightWithTrim(x: number, y: number, h: number) {
		stableRight(x, y - 3, h - 3);
		stableTrimRight(x + 1, y, h);
	}

	function stableLeftWithTrim(x: number, y: number, h: number) {
		stableLeft(x, y - 3, h - 3);
		stableTrimLeft(x, y, h);
	}

	function stableLeft(x: number, y: number, h: number) {
		for (let i = 0; i < h; i++) {
			add(entities.stableTopW(x + 0.5, y - i));
		}
	}

	function stableRight(x: number, y: number, h: number) {
		for (let i = 0; i < h; i++) {
			add(entities.stableTopE(x + 0.5, y - i));
		}
	}

	function stableTrimLeft(x: number, y: number, h: number, botTrim = true) {
		if (botTrim) {
			add(entities.stableBotTrimLeft(x - 0.5, y));
		} else {
			add(entities.stableMidTrimLeft(x - 0.5, y));
		}

		for (let i = 0; i < (h - 2); i++) {
			add(entities.stableMidTrimLeft(x - 0.5, y - 1 - i));
		}

		if (h > 1) {
			add(entities.stableTopTrimLeft(x - 0.5, y - h + 1));
		}
	}

	function stableTrimRight(x: number, y: number, h: number, botTrim = true) {
		if (botTrim) {
			add(entities.stableBotTrimRight(x + 0.5, y));
		} else {
			add(entities.stableMidTrimRight(x + 0.5, y));
		}

		for (let i = 0; i < (h - 2); i++) {
			add(entities.stableMidTrimRight(x + 0.5, y - 1 - i));
		}

		if (h > 1) {
			add(entities.stableTopTrimRight(x + 0.5, y - h + 1));
		}
	}

	function stableSSection(x: number, y: number, w: number) {
		stableSStart(x, y);

		for (let i = 1; i < (w - 1); i++) {
			stableS(x + i, y);
		}

		nd(x + w - 1, y);
	}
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
	add(entities.stableWallBottom (29.03125, 30));
	add(entities.stableWallBottom (29.03125, 29));
	add(entities.stableWallBottom (29.03125, 31));
	add(entities.stableWall (36.5, 28));
	add(entities.stableWall (33.5, 28));
	add(entities.stableWallLeft (38.5, 31));
	add(entities.stableWallBottom (38.03125, 27));
	add(entities.stableWallBottom (38.03125, 26));
	add(entities.stableWallSingle (39.5, 31));
	
	add(entities.stableWallSingle (40.5, 31));
	add(entities.stableWallBottom (41.03125, 29));
	add(entities.stableWallBottom (41.03125, 30));
	add(entities.stableWallBottom (41.03125, 31));
	add(entities.stableWallLeft (21.5, 34));
	add(entities.stableWallSingle (22.5, 34));
	add(entities.stableWallRight (17.5, 34));
	add(entities.stableWall (24.5, 34));
	add(entities.stableWallSingle (26.5, 34));
	add(entities.stableWallSingle (27.5, 34));
	add(entities.stableWindow (31.5, 35));
	add(entities.stableWallBottom (29.03125, 36));
	add(entities.stableWallBottom (29.03125, 39));
	add(entities.stableWallSingle (29.5, 35));
	add(entities.stableWallBottom (29.03125, 32));
	add(entities.stableWallSingle (28.5, 34));
	add(entities.stableDoorOpen (37.5, 35));
	add(entities.stableWindow (34.5, 35));
	add(entities.stableWallSingle (39.5, 35));
	
	add(entities.stableWallBottom (41.03125, 39));
	add(entities.stableWallBottom (41.03125, 38));
	add(entities.stableWallBottom (41.03125, 37));
	add(entities.stableWallBottom (41.03125, 36));
	add(entities.stableWallBottom (41.03125, 35));
	add(entities.stableWallBottom (41.03125, 34));
	add(entities.stableWallBottom (41.03125, 33));
	add(entities.stableWallTop (41.03125, 32));
	add(entities.stableWallSingle (40.5, 35));
	
	add(entities.stableWall (30.5, 43));
	add(entities.stableWallBottom (29.03125, 40));
	add(entities.stableDoorOpen (27.5, 43));
	
	add(entities.stableWall (34.5, 45));
	add(entities.stableWallLeft (32.5, 45));
	add(entities.stableWallBottom (32.03125, 41));
	add(entities.stableWall (37.5, 45));
	add(entities.stableWallSingle (39.5, 45));
	
	add(entities.stableWallBottom (41.03125, 41));
	add(entities.stableWallBottom (41.03125, 40));
	add(entities.stableWallSingle (40.5, 45));
	add(entities.stableWallBottom (41.03125, 42));
	add(entities.stableWallBottom (41.03125, 43));
	
	stableRightWithTrim(5, 22, 4);
	stableRightWithTrimNoEdge(14, 42, 7);
	stableN(15, 43);
	//stableN(16, 43);
	//stableN(17, 43);
	//stableN(18, 43);
	//stableN(19, 43);
	//stableN(20, 43);
	//stableN(21, 43);
	//stableN(22, 43);
	//stableN(23, 43);
	//stableN(24, 43);
	//stableN(25, 43);
	
	//stableN(29, 43);
	//stableN(30, 43);
	//stableN(31, 43);
	stableLeftWithTrimNoEdge(41, 44, 14);
	stableLeftWithTrim(2, 43, 4);
	stableSSection(5, 43, 2);

	add(entities.trigger3x1(27.5, 55)).trigger = (_, client) => goToMap(world, client, 'cave', 'stable');

	//signs
	//add(entities.stabletec(34.53, 37.33));
	//add(entities.stabletec(32, 0.333));
	//add(createSignWithText(11.65, 21.12, 'Coming Soon', '      Floor 2\n[under construction]', entities.sign));
	add(createSignWithText(27.47, 48.83, 'NOT FINAL', '      Stable is\n[under construction]', entities.sign));

	//neon lights
	
	//door
	add(entities.elevatorClosed(18, 31));

	//pipes
	//add(entities.pipe(6.406, 3.291));
	
	if (DEVELOPMENT) {
		addSpawnPointIndicators(world, map);
	}

	return map;
}
