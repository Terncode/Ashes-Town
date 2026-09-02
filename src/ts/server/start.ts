import { readFileSync } from 'fs';
import * as ctrl from './controllers';
import { World } from './world';
//import { goToMap } from './world';
import { createReporter } from './reporter';
import { logger } from './logger';
import { SERVER_FPS } from '../common/constants';
import { timingReset, timingStart, timingEnd } from './timing';
import { initializeTileHeightmaps } from '../common/tileUtils';
import { normalSpriteSheet } from '../generated/sprites';
import { pathTo } from './paths';
import { createCopyMainMap } from './maps/copyMainMap';
import { createIslandMap } from './maps/islandMap';
import { createHouseMap } from './maps/houseMap';
import { createPaletteMap } from './maps/paletteMap';
import { createCaveMap } from './maps/caveMap';
import { createStableElevators, createStableMap } from './maps/stableMap';
import { createStable2Map } from './maps/stable2Map';
import { createStable3Map } from './maps/stable3Map';
import { createMainMap } from './maps/mainMap';
import { createSaloonMap } from './maps/saloonMap';
import { createBoatRentalsMap } from './maps/boatrentals';
import { createHouseInterior1 } from './maps/miscHouseInterior1';
import { createHouseInterior2 } from './maps/miscHouseInterior2';
import { createHouseInterior3 } from './maps/miscHouseInterior3';
import { createJailMap } from './maps/jailMap';
import { createShelter1 } from './maps/shelter1';
import { createMotelRoom1Map } from './maps/motelRoom1Map';
import { createMotelRoom2Map } from './maps/motelRoom2Map';
import { createMotelRoom3Map } from './maps/motelRoom3Map';
//import { createCustomMap } from './maps/customMap';
//import { createSign } from './controllerUtils';
//import { signQuestion } from '../common/entities';
import { createSewersMap } from './maps/sewersMap';
import { createHouse2Map } from './maps/house2Map';
import { ServerMap } from './serverInterfaces';
import { isErrorAlike } from '../common/utils';
import { ServerConfig } from '../common/interfaces/settingsInterfaces';
import { MapIdPublic } from '../common/interfaces/adminInterfaces';
import { createTemplateMainMap } from './maps/templateMap';
import { prepareEvent } from './maps/utils/editor';
import { compact } from 'lodash';

export function start(world: World, server: ServerConfig) {
	const data = readFileSync(pathTo('src', 'ts', 'generated', 'pony.bin'));
	// TOFIX: It looks like that width and height are hardcoded meaning whenever the sprite
	// image changes the server hight maps will use garbage data!
	normalSpriteSheet.data = {
		width: 2048,
		height: 2048,
		data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
	} as any;

	initializeTileHeightmaps();
	if (EVENT) {
		if (!prepareEvent(world)) {
			pushPublicMap(createTemplateMainMap(world), world);
		}
		const stables = compact([
			world.maps.find(e => e.id === 'stable'),
			world.maps.find(e => e.id === 'stable2'),
			world.maps.find(e => e.id === 'stable3'),
		]);
		if (stables.length === 3) {
			createStableElevators(world, stables[0], stables[1], stables[2]);
		}
	} else {
		pushPublicMap(createMainMap(world), world);
		pushPublicMap(createCaveMap(world), world);
		const stables = [createStableMap(world), createStable2Map(world), createStable3Map(world)];
		createStableElevators(world, stables[0], stables[1], stables[2]);
		for (const stable of stables) {
			pushPublicMap(stable, world);
		}

		pushPublicMap(createSaloonMap(world), world);
		pushPublicMap(createBoatRentalsMap(world), world);
		pushPublicMap(createSewersMap(world), world);
		pushPublicMap(createHouseInterior1(world), world);
		pushPublicMap(createHouseInterior2(world), world);
		pushPublicMap(createHouseInterior3(world), world);
		pushPublicMap(createJailMap(world), world);
		pushPublicMap(createShelter1(world), world);
		pushPublicMap(createMotelRoom1Map(world), world);
		pushPublicMap(createMotelRoom2Map(world), world);
		pushPublicMap(createMotelRoom3Map(world), world);
	}


	//	// custom map
	//	if (DEVELOPMENT) { // remove `if` when you're ready to publish your map
	//		// place sign that will teleport the player to your custom map
	//		world.addEntity(createSign(
	//			75, 69, 'Go to custom map', (_, client) => goToMap(world, client, 'custom'), signQuestion), world.getMainMap());
	//
	//		// add map to the world, go to `/src/ts/server/maps/customMap.ts` to customize your map
	//		world.maps.push(createCustomMap(world));
	//	}

	if (world.featureFlags.test) {
		const island = createIslandMap(world, false);
		island.id = 'public-island';
		world.maps.push(island);

		const house = createHouseMap(world, false);
		house.id = 'public-house';
		world.maps.push(house);

		const house2 = createHouse2Map(world, false);
		house2.id = 'public-house2';
		world.maps.push(house2);
	}

	if ((BETA || DEVELOPMENT) && !EVENT) {
		world.maps.push(createPaletteMap(world));
		world.maps.push(createCopyMainMap(world));
	}

	if (DEVELOPMENT) {
		world.controllers.push(new ctrl.TestController(world, world.getMainMap()));

		// world.controllers.push(new ctrl.PerfController(world, {
		// 	count: 2000, moving: 1000, unique: true, spread: false, saying: false, x: 20, y: 20
		// }));

		// world.controllers.push(new ctrl.FakeClientsController(world, server, {
		// 	count: 1000,
		// }));

		world.setTime(12);
	}

	world.controllers.push(new ctrl.WeatherController(world, world.getMainMap()));
	world.controllers.push(world.aiController);
	let last = Date.now();
	let frames = 0;

	world.initialize(last);

	if (!DEVELOPMENT) {
		createReporter(server).info(`Server started`);
	}

	setInterval(() => {
		timingReset();
		timingStart('frame');

		try {
			const now = Date.now();
			world.update(now - last, now);
			last = now;
			frames++;

			if (frames >= SERVER_FPS) {
				frames = 0;
				world.sparseUpdate(now);
			}
		} catch (e) {
			if (isErrorAlike(e)) {
				createReporter(server).danger(e.message);
			}
			logger.error(e);
		}
		timingEnd();
	}, 1000 / SERVER_FPS);

	return world;
}

function pushPublicMap(map: ServerMap, world: World) {
	world.publicMaps[map.id as MapIdPublic] = map;
	world.maps.push(map);
}
